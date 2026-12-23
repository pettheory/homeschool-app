// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { voiceSettings, markup, styleFor, speak } from '../server/voice.js';
import { tokenCost } from '../src/lib/live-cost.js';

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
  it('is Gemini unless ElevenLabs is asked for', () => {
    expect(voiceSettings(KEYS).chosen).toEqual({ provider: 'gemini', model: 'gemini-3.8-flash-lite-tts', voice: 'Puck', ready: true });
    expect(voiceSettings({ ...KEYS, ELEVENLABS_MODEL: 'eleven_v3' }).chosen.provider).toBe('gemini');
    expect(voiceSettings({ ...KEYS, BOLT_VOICE: 'elevenlabs' }).chosen.provider).toBe('elevenlabs');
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

describe('what it costs', () => {
  it('follows Google’s price change at the new year', () => {
    const m = 'gemini-3.8-flash-lite-tts';
    expect(tokenCost(m, spoken.usage, Date.parse('2026-12-23'))).toBeCloseTo((12 * 0.5 + 75 * 6) / 1e6, 12);
    expect(tokenCost(m, spoken.usage, Date.parse('2027-01-02'))).toBeCloseTo((12 * 1 + 75 * 12) / 1e6, 12);
    expect(tokenCost(m, null)).toBeNull();
  });
});
