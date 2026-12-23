/* live-routes.js — /api/live: opens voice sessions with OpenAI or Google and keeps the log.
   The browser never sees an API key and can't choose the prompt, the tools or the model:
   OpenAI gets its session set up from here, Gemini gets a single-use token. */
import express from 'express';
import { createHash } from 'node:crypto';
import { TOOLS, INSTRUCTIONS } from '../src/lib/page-tools.js';
import { RATE_CARD } from '../src/lib/live-cost.js';
import { liveStore, TABLES } from './live-store.js';

export const PROMPT_REVISION = createHash('sha256').update(INSTRUCTIONS + JSON.stringify(TOOLS)).digest('hex').slice(0, 8);
const MAX_MINUTES = 10;
const GREETING = 'The player has just joined. Say hello now in one short sentence and offer to help.';

export function liveSettings(env) {
  return {
    openai: { model: env.OPENAI_LIVE_MODEL || 'gpt-live-1.2', helper: env.OPENAI_LIVE_HELPER || 'gpt-6-luna', voice: env.OPENAI_LIVE_VOICE || 'marin' },
    gemini: { model: env.GEMINI_LIVE_MODEL || 'gemini-4-live', helper: null, voice: env.GEMINI_LIVE_VOICE || 'Puck' },
    dailyLimit: Number(env.LIVE_DAILY_LIMIT_USD) > 0 ? Number(env.LIVE_DAILY_LIMIT_USD) : 2,
  };
}

export function openaiSession({ model, helper, voice }) {
  return {
    model, instructions: INSTRUCTIONS, audio: { output: { voice } },
    // The documented way to have it speak first.
    input: [{ type: 'message', role: 'developer', content: [{ type: 'input_text', text: GREETING }] }],
    // The voice model hands tool work to a small text model, one call at a time so the page
    // is never changed by two at once.
    delegation: { type: 'responses', responses: {
      model: helper, instructions: INSTRUCTIONS, tool_choice: 'auto', parallel_tool_calls: false,
      tools: TOOLS.map((t) => ({ type: 'function', name: t.name, description: t.description, parameters: t.parameters })),
    } },
  };
}

export function geminiSetup({ model, voice }) {
  const plain = ({ additionalProperties, ...schema }) => schema; // not part of Google's schema format
  return {
    model: `models/${model}`,
    generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } },
    systemInstruction: { parts: [{ text: INSTRUCTIONS }] },
    tools: [{ functionDeclarations: TOOLS.map((t) => (Object.keys(t.parameters.properties).length
      ? { name: t.name, description: t.description, parameters: plain(t.parameters) } : { name: t.name, description: t.description })) }],
    contextWindowCompression: { slidingWindow: {} },
    inputAudioTranscription: {}, outputAudioTranscription: {},
  };
}

export function liveRoutes(dir, env = process.env, fetcher = fetch) {
  const store = liveStore(dir);
  const router = express.Router();
  const hide = (s) => [env.OPENAI_API_KEY, env.GEMINI_API_KEY].filter(Boolean).reduce((t, k) => t.split(k).join('[key]'), String(s)).replace(/sk-[\w*-]+/g, '[key]');
  const refuse = (res, status, error) => res.status(status).json({ error });
  store.prune();

  async function ask(url, headers, body) {
    const r = await fetcher(url, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(hide(data.error?.message || `status ${r.status}`).slice(0, 300));
    return data;
  }

  router.get('/status', (_req, res) => {
    const s = liveSettings(env);
    res.json({ openai: { ready: !!env.OPENAI_API_KEY, ...s.openai }, gemini: { ready: !!env.GEMINI_API_KEY, ...s.gemini }, spentToday: store.spentToday(), dailyLimit: s.dailyLimit, prompt: PROMPT_REVISION, rates: RATE_CARD.revision });
  });

  router.post('/open', async (req, res) => {
    const { provider, sdp } = req.body || {};
    const settings = liveSettings(env), mine = settings[provider];
    if (provider !== 'openai' && provider !== 'gemini') return refuse(res, 400, 'Choose OpenAI or Gemini.');
    const spent = store.spentToday();
    if (spent >= settings.dailyLimit) return refuse(res, 429, `Today’s limit of $${settings.dailyLimit.toFixed(2)} has been reached (about $${spent.toFixed(2)} used). Change LIVE_DAILY_LIMIT_USD in .env to raise it.`);
    const about = { ...mine, prompt: PROMPT_REVISION, rates: RATE_CARD.revision, maxMinutes: MAX_MINUTES };
    try {
      if (provider === 'openai') {
        if (!env.OPENAI_API_KEY) return refuse(res, 400, 'There is no OpenAI key in .env.');
        if (typeof sdp !== 'string' || !sdp.startsWith('v=0')) return refuse(res, 400, 'The browser’s call details were missing.');
        const data = await ask('https://api.openai.com/v1/live/sessions', { Authorization: `Bearer ${env.OPENAI_API_KEY}` }, { session: openaiSession(mine), transport: { type: 'webrtc', sdp } });
        return res.json({ ...about, sdp: data.transport.sdp });
      }
      if (!env.GEMINI_API_KEY) return refuse(res, 400, 'There is no Gemini key in .env.');
      const at = (ms) => new Date(Date.now() + ms).toISOString();
      const token = await ask('https://generativelanguage.googleapis.com/v1beta/auth_tokens', { 'x-goog-api-key': env.GEMINI_API_KEY }, { uses: 1, newSessionExpireTime: at(60000), expireTime: at((MAX_MINUTES + 2) * 60000) });
      res.json({ ...about, setup: geminiSetup(mine), url: `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=${encodeURIComponent(token.name)}` });
    } catch (e) {
      console.error(`[live] ${provider} did not open:`, hide(e.message));
      refuse(res, 502, `${provider === 'openai' ? 'OpenAI' : 'Google'} said: ${hide(e.message)}`);
    }
  });

  router.post('/log', (req, res) => res.json({ kept: store.record(req.body?.events) }));
  router.get('/report', (_req, res) => res.json({ ...store.report(), dailyLimit: liveSettings(env).dailyLimit }));
  router.get('/export/:table.csv', (req, res) => {
    if (!TABLES.includes(req.params.table)) return refuse(res, 404, 'No such table.');
    res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="word-lab-${req.params.table}.csv"` }).send(store.csv(req.params.table));
  });
  router.post('/billed', (req, res) => {
    const { provider, month, usd } = req.body || {};
    if (!['openai', 'gemini', 'elevenlabs'].includes(provider) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(String(month)) || typeof usd !== 'number' || !(usd >= 0 && usd < 100000)) return refuse(res, 400, 'Pick a provider and month, and give the amount in dollars.');
    store.bill({ provider, month, usd });
    res.json({ ok: true });
  });
  return { router, store };
}
