/* voice.js — Bolt's voice: a line of text in, audio out. The model's name says who speaks it:
   Google (gemini-…-tts, the default) or ElevenLabs (eleven_…). With neither, or when one
   fails, the browser's own voice takes over (src/lib/voice.js). Only the page's own lines come
   through here: never a student's name, and nothing a student said. */

export function voiceSettings(env = process.env) {
  const eleven = { provider: 'elevenlabs', model: env.ELEVENLABS_MODEL || 'eleven_v3', voice: env.ELEVENLABS_VOICE_ID || 'cgSgspJ2msm6clMCkdW9', ready: !!env.ELEVENLABS_API_KEY };
  const gemini = { provider: 'gemini', model: env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-lite-tts', voice: env.GEMINI_TTS_VOICE || 'Puck', ready: !!env.GEMINI_API_KEY };
  return { gemini, elevenlabs: eleven, chosen: env.BOLT_VOICE === 'elevenlabs' ? eleven : gemini };
}

// Screens write pauses as `<break time="0.6s" />`. Each model has its own way to say that.
export function markup(text, model) {
  const pause = (short, mid, long) => String(text).replace(/\s*<break(?:\s+time="([\d.]+)s?")?\s*\/>\s*/gi, (_, s = '0.7') => (s >= 1 ? long : s >= 0.7 ? mid : short));
  if (model.startsWith('gemini')) return pause(' <short pause> ', ' <long pause> ', ' <long pause> ');
  if (model.startsWith('eleven_v3')) return pause(' [short pause] ', ' [pause] ', ' [long pause] ');
  return String(text);
}

// Gemini has no speed setting, so pace is part of the direction. It goes in `style`, never in
// the text: words in the text are read out.
export const styleFor = (speed) => `warm and cheerful, talking to a child${speed == null || speed >= 1 ? '' : speed >= 0.8 ? ', slow and very clear' : ', very slow and very clear'}`;

const friendly = (reason) => (/billing|free tier/i.test(reason) ? 'Google needs billing set up on the project this Gemini key belongs to.' : reason);

// → { audio, type, model, voice, text, usage } or throws an Error with a `status`.
export async function speak({ text, model_id, voice_id, speed, voice_settings }, env = process.env, fetcher = fetch) {
  const settings = voiceSettings(env);
  const model = model_id || settings.chosen.model;
  const mine = model.startsWith('gemini') ? settings.gemini : settings.elevenlabs;
  const voice = voice_id || mine.voice, say = markup(text, model);
  const fail = (status, message) => Object.assign(new Error(message), { status });
  if (!mine.ready) throw fail(400, `There is no ${mine.provider === 'gemini' ? 'Gemini' : 'ElevenLabs'} key in .env.`);
  const send = (url, headers, body) => fetcher(url, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });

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

  // eleven_v3 gets a small settings object: it rejects some of the older fields.
  const how = { stability: 0.5, ...(model.startsWith('eleven_v3') ? {} : { similarity_boost: 0.8, style: 0, use_speaker_boost: true }), ...voice_settings };
  if (speed != null) how.speed = Math.max(0.7, Math.min(1.2, speed));
  const r = await send(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}`, { 'xi-api-key': env.ELEVENLABS_API_KEY }, { text: say, model_id: model, voice_settings: how });
  if (!r.ok) {
    const { detail } = await r.json().catch(() => ({}));
    throw fail(r.status, String(detail?.message || `ElevenLabs answered ${r.status}.`).slice(0, 300));
  }
  return { audio: Buffer.from(await r.arrayBuffer()), type: 'audio/mpeg', model, voice, text: say, chars: say.length };
}
