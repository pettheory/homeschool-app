// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { voiceSettings, markup, styleFor, speak, speakOrLocal, remember } from '../server/voice.js';
import { tokenCost, charCost } from '../src/lib/live-cost.js';

const KEYS = { GEMINI_API_KEY: 'g-key', ELEVENLABS_API_KEY: 'e-key' };
const WAV = Buffer.from('RIFF----WAVE');
// The answer's shape as Google documents it.
const spoken = { steps: [{ type: 'thought' }, { type: 'model_output', content: [{ type: 'audio', mime_type: 'audio/wav', data: WAV.toString('base64') }] }], usage: { total_input_tokens: 12, total_output_tokens: 75 } };
const fake = (body, ok = true, status = 200) => {
  const calls = [];
  const fetcher = async (url, o) => { calls.push({ url, headers: o.headers, body: JSON.parse(o.body) }); return { ok, status, json: async () => body, arrayBuffer: async () => new Uint8Array([1, 2]).buffer }; };
  return { calls, fetcher };
};

describe('who speaks for Bolt', () => {
  it('is Gemini unless another is asked for', () => {
    expect(voiceSettings({ ...KEYS, BOLT_VOICE: 'local' }).chosen).toEqual({ provider: 'local', model: 'kokoro', voice: 'af_heart', ready: true });
    expect(voiceSettings({ ...KEYS, BOLT_VOICE: 'nonsense' }).chosen.provider).toBe('gemini');
    expect(voiceSettings({ LOCAL_VOICE_URL: 'off' }).local.ready).toBe(false);
    expect(voiceSettings(KEYS).chosen).toEqual({ provider: 'gemini', model: 'gemini-3.8-flash-lite-tts', voice: 'Puck', ready: true });
    expect(voiceSettings({ ...KEYS, ELEVENLABS_MODEL: 'eleven_v3' }).chosen.provider).toBe('gemini');
    expect(voiceSettings({ ...KEYS, BOLT_VOICE: 'elevenlabs' }).chosen.provider).toBe('elevenlabs');
  });
  it('is somebody else for what teaches only if that is asked for', () => {
    expect(voiceSettings(KEYS).lesson).toBeUndefined();
    expect(voiceSettings({ ...KEYS, LESSON_VOICE: 'elevenlabs', ELEVENLABS_MODEL: 'eleven_v3' })).toMatchObject({ chosen: { provider: 'gemini' }, lesson: { provider: 'elevenlabs', model: 'eleven_v4', ready: true } });
  });
  it('never carries a key in what the browser is told', () => {
    expect(JSON.stringify(voiceSettings(KEYS))).not.toMatch(/g-key|e-key/);
  });
});

describe('pauses and pace', () => {
  const line = 'because.<break time="0.6s" /> be, cause. <break time="0.8s" /> because. <break />';
  it('are written the way each model reads them', () => {
    expect(markup(line, 'gemini-3.8-flash-lite-tts')).toBe('because. <short pause> be, cause. <long pause> because. <long pause> ');
    expect(markup(line, 'eleven_v3')).toBe('because. [short pause] be, cause. [pause] because. [pause] ');
    expect(markup(line, 'eleven_multilingual_v2')).toBe(line);
    expect(markup(line, 'kokoro')).toBe('because. [pause:0.6s] be, cause. [pause:0.8s] because. [pause:0.7s] ');
  });
  it('and so are exact sounds, for the voices that take them', () => {
    const word = 'station. <say as="ʃʌn">shun</say>.';
    expect(markup(word, 'kokoro')).toBe('station. [shun](/ʃˈʌn/).');
    expect(markup(word, 'eleven_v4')).toBe('station. /ˈʃʌn/.');
    for (const model of ['gemini-3.8-flash-lite-tts', 'eleven_v3', 'eleven_multilingual_v2']) expect(markup(word, model)).toBe('station. shun.');
  });
  it('and the letter A is never read as the word', async () => {
    const { calls, fetcher } = fake({});
    await speak({ text: 'So it’s A-Y.', model_id: 'kokoro' }, KEYS, fetcher);
    expect(calls[0].body.input).toBe('So it’s [ay](/ˈA/) Y.');
  });
  it('go into Gemini’s direction, not the words it reads', () => {
    expect(styleFor()).not.toMatch(/slow/);
    expect(styleFor(0.9)).toMatch(/, slow and/);
    expect(styleFor(0.72)).toMatch(/very slow/);
  });
});

describe('speaking', () => {
  it('sends Gemini the line and gives back its sound and token count', async () => {
    const { calls, fetcher } = fake(spoken);
    const said = await speak({ text: 'Hi!', speed: 0.9 }, KEYS, fetcher);
    expect(calls[0].url).toBe('https://generativelanguage.googleapis.com/v1beta/interactions');
    expect(calls[0].body).toMatchObject({ model: 'gemini-3.8-flash-lite-tts', response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice: 'Puck' }] } });
    expect(calls[0].body.input[0].content[0]).toMatchObject({ text: 'Hi!', annotations: [{ type: 'speech_metadata', style: styleFor(0.9) }] });
    expect(said).toMatchObject({ type: 'audio/wav', usage: { total_output_tokens: 75 } });
    expect(said.audio.equals(WAV)).toBe(true);
  });
  it('uses the model that was picked, whoever makes it', async () => {
    const { calls, fetcher } = fake({});
    const said = await speak({ text: 'Hi!', model_id: 'eleven_v3', voice_id: 'abc', speed: 0.5 }, KEYS, fetcher);
    expect(calls[0].url).toBe('https://api.elevenlabs.io/v1/text-to-speech/abc');
    expect(calls[0].body.voice_settings).toEqual({ stability: 0.5, speed: 0.7 });
    expect(said).toMatchObject({ type: 'audio/mpeg', chars: 3 });
  });
  it('never turns to the other company when one fails, and says why in plain words', async () => {
    const { calls, fetcher } = fake({ error: { message: 'The Gemini API free tier is not available for this project. Set up billing.' } }, false, 403);
    await expect(speak({ text: 'Hi!' }, KEYS, fetcher)).rejects.toMatchObject({ status: 403, message: expect.stringMatching(/^Google needs billing/) });
    expect(calls).toHaveLength(1);
    await expect(speak({ text: 'Hi!' }, { ELEVENLABS_API_KEY: 'e-key' }, fetcher)).rejects.toMatchObject({ status: 400 });
    expect(calls).toHaveLength(1);
  });
  it('treats an answer with no sound as a failure', async () => {
    await expect(speak({ text: 'Hi!' }, KEYS, fake({ steps: [] }).fetcher)).rejects.toThrow(/no sound/);
  });
});

describe('the voice on this computer', () => {
  // Answers per address, so one voice can fail while another works.
  const two = (company, local) => {
    const calls = [];
    const fetcher = async (url, o) => {
      const here = url.startsWith('http://127.0.0.1:8000'); calls.push(here ? 'local' : 'company');
      const a = here ? local : company;
      if (a instanceof Error) throw a;
      fetcher.last = { url, body: JSON.parse(o.body) };
      return { ok: a.status === 200, status: a.status, json: async () => a.body, arrayBuffer: async () => new Uint8Array([1, 2]).buffer };
    };
    return { calls, fetcher };
  };
  const NO_BILLING = { status: 403, body: { error: { message: 'Set up billing.' } } }, OK = { status: 200, body: spoken };
  const DOWN = new TypeError('fetch failed');
  // Each test uses its own model name: a failure is remembered per model.
  const ask = (n) => ({ text: 'Hi!', model_id: `gemini-test-${n}`, voice_id: 'Puck', speed: 0.9 });

  it('is asked for the line itself, with its own pauses and speed', async () => {
    const { fetcher } = two(DOWN, OK);
    const said = await speak({ text: 'Hi! <break time="0.6s" /> Bye.', model_id: 'kokoro', voice_id: 'bf_emma', speed: 0.72 }, KEYS, fetcher);
    expect(fetcher.last).toEqual({ url: 'http://127.0.0.1:8000/v1/audio/speech', body: { model: 'kokoro', voice: 'bf_emma', input: 'Hi! [pause:0.6s] Bye.', response_format: 'wav', speed: 0.72 } });
    expect(said).toMatchObject({ type: 'audio/wav', model: 'kokoro' });
  });
  it('stays quiet while Gemini works', async () => {
    const { calls, fetcher } = two(OK, OK);
    expect((await speakOrLocal(ask(1), KEYS, fetcher)).problem).toBeUndefined();
    expect(calls).toEqual(['company']);
  });
  it('stands in when Gemini fails, in its own voice, and says why', async () => {
    const { calls, fetcher } = two(NO_BILLING, OK);
    const said = await speakOrLocal(ask(2), KEYS, fetcher);
    expect(said).toMatchObject({ model: 'kokoro', voice: 'af_heart', problem: expect.stringMatching(/^Google needs billing/) });
    expect(fetcher.last.body.speed).toBe(0.9);
    expect(calls).toEqual(['company', 'local']);
  });
  it('doesn’t make every line wait for Gemini to fail, but tries it again a minute later', async () => {
    let t = 0; const now = () => t, { calls, fetcher } = two(DOWN, OK);
    await speakOrLocal(ask(3), KEYS, fetcher, now); t = 59000;
    expect((await speakOrLocal(ask(3), KEYS, fetcher, now)).problem).toMatch(/reached/);
    expect(calls).toEqual(['company', 'local', 'local']);
    t = 61000; const back = two(OK, OK);
    expect((await speakOrLocal(ask(3), KEYS, back.fetcher, now)).problem).toBeUndefined();
    expect(back.calls).toEqual(['company']);
  });
  it('asks less often after a refusal, which only a person can fix', async () => {
    let t = 0; const now = () => t, { calls, fetcher } = two(NO_BILLING, OK);
    for (t of [0, 61000, 599000, 601000]) await speakOrLocal(ask(6), KEYS, fetcher, now);
    expect(calls).toEqual(['company', 'local', 'local', 'local', 'company', 'local']);
  });
  it('covers a missing key and no internet too', async () => {
    expect((await speakOrLocal(ask(4), {}, two(OK, OK).fetcher)).problem).toMatch(/no Gemini key/);
    expect((await speakOrLocal(ask(5), KEYS, two(DOWN, OK).fetcher)).problem).toBe('Google couldn’t be reached.');
  });
  it('is never replaced by a company when it was the one chosen', async () => {
    const { calls, fetcher } = two(OK, DOWN);
    await expect(speakOrLocal({ text: 'Hi!' }, { ...KEYS, BOLT_VOICE: 'local' }, fetcher)).rejects.toThrow('The voice on this computer couldn’t be reached.');
    expect(calls).toEqual(['local']);
  });
  it('gives the first reason when both fail, so the browser’s voice can take over', async () => {
    await expect(speakOrLocal(ask(6), KEYS, two(NO_BILLING, DOWN).fetcher)).rejects.toMatchObject({ status: 403, message: expect.stringMatching(/^Google needs billing/) });
    await expect(speakOrLocal(ask(7), { ...KEYS, LOCAL_VOICE_URL: 'off' }, two(NO_BILLING, OK).fetcher)).rejects.toMatchObject({ status: 403 });
  });
});

describe('lines said before', () => {
  const counted = (fail) => { let n = 0; const say = async (ask) => { n++; if (fail?.()) throw new Error('no'); return { model: ask.model_id, text: ask.text }; }; return { say, made: () => n }; };
  const line = { text: 'Not yet.', model_id: 'kokoro', voice_id: 'af_heart' };
  it('are made once, even when asked for twice at the same moment', async () => {
    const c = counted(), say = remember(c.say);
    const [a, b] = await Promise.all([say(line, KEYS), say(line, KEYS)]);
    expect([a.again, b.again, c.made()]).toEqual([undefined, true, 1]);
  });
  it('are made again for another voice, speed or word', async () => {
    const c = counted(), say = remember(c.say);
    for (const ask of [line, { ...line, voice_id: 'bf_emma' }, { ...line, speed: 0.9 }, { ...line, text: 'Yes!' }, { ...line, model_id: undefined }]) await say(ask, KEYS);
    expect(c.made()).toBe(5);
  });
  it('are not kept when making one failed', async () => {
    let bad = true; const c = counted(() => bad), say = remember(c.say);
    await expect(say(line, KEYS)).rejects.toThrow('no'); bad = false;
    expect((await say(line, KEYS)).again).toBeUndefined();
  });
  it('make room for newer ones, the longest unused first', async () => {
    const c = counted(), say = remember(c.say, 2), one = { ...line, text: '1' }, two = { ...line, text: '2' }, three = { ...line, text: '3' };
    await say(one, KEYS); await say(two, KEYS); await say(one, KEYS); await say(three, KEYS);
    expect((await say(one, KEYS)).again).toBe(true);
    expect((await say(two, KEYS)).again).toBeUndefined();
  });
  it('still say why another voice is standing in', async () => {
    const say = remember(async (ask) => { if (ask.model_id !== 'kokoro') throw Object.assign(new Error('billing'), { status: 403 }); return { model: 'kokoro' }; });
    const ask = { text: 'Hi!', model_id: 'gemini-test-kept' };
    await speakOrLocal(ask, KEYS, null, () => 0, say);
    expect(await speakOrLocal(ask, KEYS, null, () => 1, say)).toMatchObject({ model: 'kokoro', again: true, problem: 'billing' });
  });
});

describe('what it costs', () => {
  it('is nothing for the voice on this computer', () => { expect(charCost('kokoro', 500)).toBe(0); });
  it('follows Google’s price change at the new year', () => {
    const m = 'gemini-3.8-flash-lite-tts';
    expect(tokenCost(m, spoken.usage, Date.parse('2026-12-23'))).toBeCloseTo((12 * 0.5 + 75 * 6) / 1e6, 12);
    expect(tokenCost(m, spoken.usage, Date.parse('2027-01-02'))).toBeCloseTo((12 * 1 + 75 * 12) / 1e6, 12);
    expect(tokenCost(m, null)).toBeNull();
  });
});
