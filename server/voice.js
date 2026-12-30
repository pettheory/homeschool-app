/* voice.js — Bolt's voice: a line of text in, audio out. The model's name says who speaks it:
   Google (gemini-…-tts, the default), Kokoro on this computer (kokoro) or ElevenLabs
   (eleven_…). When a company's voice fails, Kokoro takes over; when that fails too, the
   browser's own voice does (src/lib/voice.js). Only the page's own lines come through here:
   never a student's name, and nothing a student said. */
import { exact, plain, toKokoro, toIPA } from '../src/lib/exact-sounds.js';

export function voiceSettings(env = process.env) {
  const eleven = { provider: 'elevenlabs', model: env.ELEVENLABS_MODEL || 'eleven_v3', voice: env.ELEVENLABS_VOICE_ID || 'cgSgspJ2msm6clMCkdW9', ready: !!env.ELEVENLABS_API_KEY };
  const gemini = { provider: 'gemini', model: env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-lite-tts', voice: env.GEMINI_TTS_VOICE || 'Puck', ready: !!env.GEMINI_API_KEY };
  // Any speech server that answers like OpenAI's. LOCAL_VOICE_URL=off does without one.
  const url = (env.LOCAL_VOICE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
  const local = { provider: 'local', model: 'kokoro', voice: env.LOCAL_VOICE || 'af_heart', ready: url !== 'off' };
  const all = { gemini, local, elevenlabs: eleven };
  // A voice of its own for what teaches (lessons, word parts, hints), recorded ahead of time. None unless asked for.
  const lesson = all[env.LESSON_VOICE] && { ...all[env.LESSON_VOICE], ...(env.LESSON_VOICE === 'elevenlabs' && { model: env.LESSON_VOICE_MODEL || 'eleven_v4' }) };
  return { ...all, url, chosen: all[env.BOLT_VOICE] || gemini, ...(lesson && { lesson }) };
}

// Screens write pauses as `<break time="0.6s" />`, and exact sounds as in exact-sounds.js. Each model has its own
// way to say those. One that can't be told a sound reads the word it is written as.
export function markup(text, model) {
  const pause = (short, mid, long) => String(text).replace(/\s*<break(?:\s+time="([\d.]+)s?")?\s*\/>\s*/gi, (_, s = '0.7') => (s >= 1 ? long : s >= 0.7 ? mid : short));
  if (model.startsWith('gemini')) return plain(pause(' <short pause> ', ' <long pause> ', ' <long pause> '));
  if (/^eleven_v[34]/.test(model)) { const said = pause(' [short pause] ', ' [pause] ', ' [long pause] '); return model.startsWith('eleven_v4') ? toIPA(said) : plain(said); }
  if (model === 'kokoro') return toKokoro(text).replace(/\s*<break(?:\s+time="([\d.]+)s?")?\s*\/>\s*/gi, (_, s = '0.7') => ` [pause:${s}s] `);
  return plain(text);
}

// Gemini has no speed setting, so pace is part of the direction. It goes in `style`, never in
// the text: words in the text are read out.
export const styleFor = (speed) => `warm and cheerful, talking to a child${speed == null || speed >= 1 ? '' : speed >= 0.8 ? ', slow and very clear' : ', very slow and very clear'}`;

const NAMES = { gemini: 'Google', elevenlabs: 'ElevenLabs', local: 'The voice on this computer' };
const friendly = (reason) => (/billing|free tier/i.test(reason) ? 'Google needs billing set up on the project this Gemini key belongs to.' : reason);

// Speaks a line for the game: the chosen voice, or Kokoro if that one fails. `problem` says
// why it had to. A voice that just failed is left alone for a minute, so every line of a round
// doesn't wait for it to fail again.
const REST = 60000, REFUSED = 600000; // a refusal (no billing, a bad key) needs a person, so it is tried less often
const failed = new Map(); // model → { until, message }
export async function speakOrLocal(ask, env = process.env, fetcher = fetch, now = Date.now, say = speak) {
  const { chosen, local } = voiceSettings(env), model = ask.model_id || chosen.model;
  if (model === local.model || !local.ready) return say(ask, env, fetcher);
  let last = failed.get(model);
  if (!last || now() >= last.until) {
    try {
      const said = await say(ask, env, fetcher, 8000);
      failed.delete(model);
      return said;
    } catch (e) {
      last = { until: now() + ([401, 402, 403].includes(e.status) ? REFUSED : REST), message: e.message, status: e.status };
      failed.set(model, last);
    }
  }
  try {
    return { ...await say({ ...ask, model_id: local.model, voice_id: local.voice }, env, fetcher), problem: last.message };
  } catch (e) {
    console.error('[tts] the local voice failed too:', e.message);
    throw Object.assign(new Error(last.message), { status: last.status });
  }
}

// Which model is being left alone just now, after it failed.
export const resting = (model, now = Date.now) => now() < (failed.get(model)?.until ?? 0);

// What makes two lines the same sound.
export function lineKey(ask, env = process.env) {
  const { chosen, gemini, local, elevenlabs } = voiceSettings(env), model = ask.model_id || chosen.model;
  const mine = model.startsWith('gemini') ? gemini : model === local.model ? local : elevenlabs;
  return JSON.stringify([model, ask.voice_id || mine.voice, ask.speed, ask.voice_settings, exact(ask.text)]);
}
// A recorded line is the same line whichever voice would have said it.
export const recordingKey = ({ text, speed }) => JSON.stringify([speed ?? null, exact(text)]);

// Keeps lines that were spoken, so one that comes round again starts at once and isn't paid for
// twice (`again` marks those): the last ones in memory, and all of them in `store` (voice-store.js)
// if there is one. A line still being made is shared, not made twice.
export function remember(say, keep = 200, store = null) {
  const lines = new Map(); // oldest first
  return async (ask, env, ...rest) => {
    const key = lineKey(ask, env);
    const had = lines.get(key);
    if (had) { lines.delete(key); lines.set(key, had); return { ...await had, again: true }; }
    const kept = store?.get(key);
    if (kept) { lines.set(key, Promise.resolve(kept)); if (lines.size > keep) lines.delete(lines.keys().next().value); return { ...kept, again: true }; }
    const made = say(ask, env, ...rest);
    lines.set(key, made);
    if (lines.size > keep) lines.delete(lines.keys().next().value);
    try { const said = await made; store?.set(key, said); return said; } catch (e) { lines.delete(key); throw e; }
  };
}

// One voice, no stand-in. → { audio, type, model, voice, text, usage } or throws an Error with a `status`.
export async function speak({ text, model_id, voice_id, speed, voice_settings }, env = process.env, fetcher = fetch, wait = 15000) {
  const settings = voiceSettings(env);
  const model = model_id || settings.chosen.model;
  const mine = model.startsWith('gemini') ? settings.gemini : model === settings.local.model ? settings.local : settings.elevenlabs;
  const voice = voice_id || mine.voice, say = markup(exact(text), model);
  const fail = (status, message) => Object.assign(new Error(message), { status });
  if (!mine.ready) throw fail(400, mine.provider === 'local' ? 'The voice on this computer is turned off in .env.' : `There is no ${mine.provider === 'gemini' ? 'Gemini' : 'ElevenLabs'} key in .env.`);
  const send = (url, headers, body) => fetcher(url, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(wait) }).catch((e) => { throw fail(504, e.name === 'TimeoutError' ? `${NAMES[mine.provider]} took too long to answer.` : `${NAMES[mine.provider]} couldn’t be reached.`); });

  if (mine.provider === 'local') {
    const r = await send(`${settings.url}/v1/audio/speech`, {}, { model, voice, input: say, response_format: 'wav', speed: Math.max(0.5, Math.min(1.2, speed ?? 1)) });
    if (!r.ok) {
      const { detail } = await r.json().catch(() => ({}));
      throw fail(r.status, String(detail?.message || `The voice on this computer answered ${r.status}.`).slice(0, 300));
    }
    return { audio: Buffer.from(await r.arrayBuffer()), type: 'audio/wav', model, voice, text: say, chars: say.length };
  }

  if (mine.provider === 'gemini') {
    const r = await send('https://generativelanguage.googleapis.com/v1beta/interactions', { 'x-goog-api-key': env.GEMINI_API_KEY }, {
      model,
      input: [{ type: 'user_input', content: [{ type: 'text', text: say, annotations: [{ type: 'speech_metadata', style: styleFor(speed) }] }] }],
      response_format: { type: 'audio' },
      generation_config: { speech_config: [{ voice }] },
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw fail(r.status, friendly(String(data.error?.message || `Google answered ${r.status}.`)).split(env.GEMINI_API_KEY).join('[key]').slice(0, 300));
    const sound = (data.steps || []).filter((s) => s.type === 'model_output').flatMap((s) => s.content || []).filter((c) => c.type === 'audio').pop();
    if (!sound?.data) throw fail(502, 'Google’s answer had no sound in it.');
    return { audio: Buffer.from(sound.data, 'base64'), type: sound.mime_type || 'audio/wav', model, voice, text: say, usage: data.usage || null };
  }

  // eleven_v3 and v4 get a small settings object: v3 rejects some of the older fields.
  const how = { stability: 0.5, ...(/^eleven_v[34]/.test(model) ? {} : { similarity_boost: 0.8, style: 0, use_speaker_boost: true }), ...voice_settings };
  if (speed != null) how.speed = Math.max(0.7, Math.min(1.2, speed));
  const r = await send(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}`, { 'xi-api-key': env.ELEVENLABS_API_KEY }, { text: say, model_id: model, voice_settings: how });
  if (!r.ok) {
    const { detail } = await r.json().catch(() => ({}));
    throw fail(r.status, String(detail?.message || `ElevenLabs answered ${r.status}.`).slice(0, 300));
  }
  return { audio: Buffer.from(await r.arrayBuffer()), type: 'audio/mpeg', model, voice, text: say, chars: say.length };
}
