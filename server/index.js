/* server/index.js — Express backend. Holds the API keys and talks to the AI providers:
   Bolt's voice (/api/tts), the reading judge (/api/judge), live conversation (/api/live),
   plus this computer's own records (students, mic captures). Keys are never sent to the
   browser, only whether each one is present. */
import express from 'express';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { writeCapture, listCaptures } from './capture-store.js';
import { studentRoutes } from './student-routes.js';
import { liveRoutes } from './live-routes.js';
import { familyDoor } from './family.js';
import { milestoneSender } from './milestones.js';
import { hearing } from './hear.js';
import { speak, speakOrLocal, remember, resting, lineKey, recordingKey, voiceSettings } from './voice.js';
import { keptLines, makeAhead } from './voice-store.js';

dotenv.config();

const app = express();
app.use(express.json({ limit: '25mb' }));

// ── Talking with Bolt (OpenAI or Gemini) + the log of AI use and its cost ────
const live = liveRoutes(path.join(process.cwd(), '.data', 'live'));
app.use('/api/live', live.router);
// ── Spelling heard by this computer instead of the TV's recognizer ───────────
const hear = hearing({ url: process.env.HEAR_URL, compare: process.env.HEAR_COMPARE === '1', notes: path.join(process.cwd(), '.data', 'hear', 'compare.jsonl') });
app.use('/api/hear', hear.router);
// Logging must never break the thing it measures.
const logCall = (call) => { try { live.store.call(call); } catch (e) { console.error('[live] could not log a call:', e.message); } };

// Gemini judges reading; OpenAI is kept for lab testing (owner's decision, 2026-12-23).
const judgeModel = () => process.env.TEXT_PROCESSING_MODEL || 'gemini-3.5-flash-lite';

// For FamilyOS's home server (service.json): is Word Lab up?
app.get('/api/health', (_req, res) => res.json({ ok: true, time: new Date().toISOString(), service: 'word-lab' }));

// ── Config: which engine is active + which keys are present (never the keys) ──
app.get('/api/config', async (_req, res) => {
  const { chosen, local } = voiceSettings();
  res.json({
    textProcessingModel: judgeModel(),
    hear: { ready: await hear.ready(), compare: hear.compare }, // can this computer listen to spelling?
    voice: chosen, // who speaks for Bolt: { provider, model, voice, ready }
    keys: {
      openai: !!process.env.OPENAI_API_KEY,
      gemini: !!process.env.GEMINI_API_KEY,
      elevenlabs: !!process.env.ELEVENLABS_API_KEY,
      local: local.ready, // needs no key
      googleStt: !!process.env.GOOGLE_STT_API_KEY,
    },
  });
});

// ── Bolt's voice (server/voice.js) ───────────────────────────────────────────
// Body: { text, speed?, model_id?, voice_id?, stand_in? }. Without a model, the one chosen in .env
// speaks. With stand_in, the voice on this computer takes over if that one fails, and
// X-Voice-Problem says why; the Voice Lab leaves it out, so it hears what it asked for, made fresh.
// With prepare, the line is made and kept for when it's needed, and no sound comes back.
const kept = keptLines(process.env.VOICE_CACHE || path.join(process.cwd(), '.cache', 'voice'));
const sayKept = remember(speak, 200, kept);
// What teaches can have a voice of its own (LESSON_VOICE in .env), made once and kept for good.
const recorded = keptLines(process.env.VOICE_RECORDINGS || path.join(process.cwd(), '.data', 'voice'), Infinity);
const recording = (line) => (voiceSettings().lesson ? recorded.get(recordingKey(line)) : null);
const logVoice = (said, ms) => { if (!said.again) logCall({ service: 'voice', model: said.model, ok: true, ms, ...(said.chars == null ? { usage: said.usage } : { chars: said.chars }) }); };
const ahead = makeAhead({
  // While the chosen voice isn't working, having the stand-in's version is enough.
  ready: (line) => {
    const { chosen, local, lesson } = voiceSettings();
    if (line.teaches && lesson && (recorded.has(recordingKey(line)) || !resting(lesson.model))) return recorded.has(recordingKey(line));
    return kept.has(lineKey(line)) || (resting(line.model_id || chosen.model) && kept.has(lineKey({ ...line, model_id: local.model, voice_id: local.voice })));
  },
  make: async (line) => {
    const began = Date.now(), { lesson } = voiceSettings(), own = line.teaches && lesson;
    const said = await speakOrLocal(own ? { ...line, model_id: lesson.model, voice_id: lesson.voice } : line, process.env, fetch, Date.now, sayKept);
    if (own && !said.problem) recorded.set(recordingKey(line), said);
    logVoice(said, Date.now() - began);
    return said;
  },
  pause: (said) => (said.again || said.model === voiceSettings().local.model ? 0 : said.model.startsWith('gemini') ? 7000 : 1000),
});
// Body: { lines: [{ text, speed?, teaches?, model_id?, voice_id? }] }: what the page will want soon. They are made
// while nobody is playing. Asking again replaces the list; lines already made are skipped.
app.post('/api/tts/ahead', (req, res) => {
  const lines = (Array.isArray(req.body?.lines) ? req.body.lines : []).filter((l) => typeof l?.text === 'string' && l.text && l.text.length <= 1000).slice(0, 5000)
    .map(({ text, speed, teaches, model_id, voice_id }) => ({ text, speed, teaches: !!teaches, model_id, voice_id }));
  ahead.ask(lines);
  res.status(202).json({ asked: lines.length });
});
app.post('/api/tts', async (req, res) => {
  const began = Date.now(), text = String(req.body?.text || '').slice(0, 1000);
  if (!text) return res.status(400).json({ error: 'There was nothing to say.' });
  try {
    const ask = { ...req.body, text };
    const own = req.body.stand_in && recording(ask);
    const said = own ? { ...own, again: true } : await ahead.first(() => (req.body.stand_in ? speakOrLocal(ask, process.env, fetch, Date.now, sayKept) : speak(ask)));
    const ms = Date.now() - began;
    // What was really spoken, by which model, so that is never a guess.
    console.log(`[tts] model=${said.model} voice=${said.voice} ${ms}ms text="${said.text.slice(0, 60)}"${said.again ? ' (kept)' : req.body.prepare ? ' (ahead of time)' : ''}${said.problem ? ` (standing in: ${said.problem})` : ''}`);
    if (said.problem) res.set('X-Voice-Problem', encodeURIComponent(said.problem));
    logVoice(said, ms);
    if (req.body.prepare) return res.status(204).end();
    res.set('Content-Type', said.type).send(said.audio);
  } catch (e) {
    console.error('[tts] failed:', e.message);
    res.status(e.status || 502).json({ error: e.message });
  }
});

// ── Speech-to-text (for the synthetic-speaker test harness) ──────────────────
// Accepts raw audio bytes and transcribes them via OpenAI. Used by
// scripts/synthetic-speaker.mjs to "hear" generated speech as text —
// automated end-to-end testing of the reading pipeline with no human at the mic.
// (The live game still hears the child via the browser Web Speech API.)
app.post('/api/transcribe', express.raw({ type: ['audio/*', 'application/octet-stream'], limit: '25mb' }), async (req, res) => {
  if (!process.env.OPENAI_API_KEY) return res.status(400).json({ error: 'OPENAI_API_KEY not configured' });
  try {
    const model = req.query.model || process.env.STT_MODEL || 'gpt-4o-transcribe';
    const form = new FormData();
    form.append('file', new Blob([req.body], { type: req.headers['content-type'] || 'audio/mpeg' }), /wav/.test(req.headers['content-type']) ? 'audio.wav' : 'audio.mp3');
    form.append('model', model);
    const r = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, // fetch sets multipart boundary
      body: form,
    });
    if (!r.ok) return res.status(r.status).json({ error: await r.text() });
    res.json(await r.json());
  } catch (e) {
    console.error('[transcribe] error:', e);
    res.status(500).json({ error: 'transcription failed' });
  }
});

// ── Session capture: record a real-mic spelling attempt for later replay ──────
// The browser (only when the Mic Console is armed — see docs/specs/
// session-capture-replay.md) POSTs the recorded audio + the mic-event slice +
// context. We land each session in `.captures/<ISO>-<word>/` (gitignored: a
// child's voice stays on this machine). The replay CLI (scripts/replay-capture.mjs)
// reads those folders back. JSON+base64 keeps it on the existing express.json
// middleware — no multipart parser / new dep.
const CAPTURES_DIR = path.join(process.cwd(), '.captures');
app.post('/api/capture', (req, res) => {
  try {
    const folder = writeCapture(CAPTURES_DIR, req.body || {}, Date.now());
    const bytes = req.body && req.body.audio ? Buffer.from(req.body.audio, 'base64').length : 0;
    const events = (req.body && req.body.events) || [];
    console.log(`[capture] wrote .captures/${folder} (${events.length} events, ${bytes} audio bytes)`);
    res.json({ ok: true, folder });
  } catch (e) {
    console.error('[capture] error:', e);
    res.status(500).json({ error: 'capture failed' });
  }
});
app.get('/api/captures', (_req, res) => {
  try {
    res.json({ captures: listCaptures(CAPTURES_DIR) });
  } catch (e) {
    console.error('[captures] error:', e);
    res.status(500).json({ error: 'list failed' });
  }
});

// ── Student profiles and progress ────────────────────────────────────────────
// Children's records: gitignored, never sent to any provider (docs/specs/student-profiles.md).
// The words in the family's own school books: private, so only kept here (src/lib/books.js).
const BOOKS = path.join(process.cwd(), '.data', 'books', 'books.txt');
app.get('/api/books', (_req, res) => res.type('text/plain').send(fs.existsSync(BOOKS) ? fs.readFileSync(BOOKS, 'utf8') : ''));
app.use('/api/students', studentRoutes(path.join(process.cwd(), '.data', 'students')));

// ── Reading judge: a small, cheap model ──────────────────────────────────────
// The verdict shape returned here must match PHON.evalReading / PHON.evalSpelling
// so the UI stays engine-agnostic. The tolerance
// engine remains the authority; an LLM judge is an optional accuracy boost.
app.post('/api/judge', async (req, res) => {
  const model = judgeModel();
  const { messages } = req.body;
  const began = Date.now();
  try {
    if (model.startsWith('gpt')) {
      if (!process.env.OPENAI_API_KEY) return res.status(400).json({ error: 'OPENAI_API_KEY not configured' });
      // NB: GPT-5-series (e.g. gpt-5.4-nano) only accept the default temperature on
      // Chat Completions, so we omit it. Determinism comes from the prompt + json_object.
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages, response_format: { type: 'json_object' } }),
      });
      if (!r.ok) return res.status(r.status).json({ error: await r.text() });
      const data = await r.json();
      logCall({ service: 'reading judge', model, ok: true, ms: Date.now() - began, usage: data.usage });
      return res.json(data);
    }
    if (model.startsWith('gemini')) {
      if (!process.env.GEMINI_API_KEY) return res.status(400).json({ error: 'GEMINI_API_KEY not configured' });
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: messages.filter((m) => m.role !== 'system').map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
            systemInstruction: { parts: [{ text: messages.find((m) => m.role === 'system')?.content || '' }] },
            generationConfig: { responseMimeType: 'application/json' }, // Gemini 3.5 and later take no temperature
          }),
        },
      );
      if (!r.ok) return res.status(r.status).json({ error: await r.text() });
      const data = await r.json();
      const u = data.usageMetadata;
      logCall({ service: 'reading judge', model, ok: true, ms: Date.now() - began, usage: u && { input_tokens: u.promptTokenCount, output_tokens: (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0) } });
      return res.json({ choices: [{ message: { content: data.candidates?.[0]?.content?.parts?.[0]?.text || '{}' } }] });
    }
    res.status(400).json({ error: `Unsupported model: ${model}` });
  } catch (e) {
    console.error('[judge] error:', e);
    res.status(500).json({ error: 'Judge failed' });
  }
});

// Dedicated backend port (NOT the generic PORT): in dev, `npm run dev` runs Vite
// and this server side-by-side, and tooling/hosts often inject PORT for the
// front-end. Using SERVER_PORT keeps the API on a stable port the Vite proxy
// (vite.config.js → localhost:3001) can always reach.
const PORT = process.env.SERVER_PORT || 3001;
// This computer only. The browser reaches it through the Vite proxy, on the same origin.
app.listen(PORT, '127.0.0.1', () => console.log(`[server] Word Lab backend on http://localhost:${PORT}`));

// ── Opened from FamilyOS, only once there is a key (server/family.js) ────────
if (process.env.FAMILYOS_KEY) {
  const port = process.env.FAMILYOS_PORT || 2420;
  const family = { key: process.env.FAMILYOS_KEY, hub: (process.env.FAMILYOS_URL || 'http://127.0.0.1:2415').replace(/\/+$/, ''), students: path.join(process.cwd(), '.data', 'students') };
  milestoneSender(family).start(); // only for students a grown-up switched on
  familyDoor({ ...family, app, pages: path.join(process.cwd(), 'dist') }).listen(port, '127.0.0.1', () => console.log(`[family] open to FamilyOS on port ${port}`))
    .on('error', (e) => console.error('[family] not open to FamilyOS:', e.message)); // Word Lab itself still runs
}
