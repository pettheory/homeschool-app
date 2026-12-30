import { describe, it, expect, vi, beforeEach } from 'vitest';

// The browser half of Bolt's voice, with a server that answers when it's told to.
let asks;
const tick = () => new Promise((r) => setTimeout(r, 0));
beforeEach(async () => {
  asks = [];
  vi.resetModules();
  window.__soundOn = true;
  window.fetch = globalThis.fetch = (url, o) => (url === 'api/config'
    ? Promise.resolve({ ok: true, json: async () => ({ voice: { provider: 'gemini' } }) })
    : new Promise((answer, refuse) => asks.push({ ...JSON.parse(o.body), answer: () => answer({ ok: true, headers: new Headers(), blob: async () => new Blob(['x']) }), refuse })));
  URL.createObjectURL = () => 'blob:x'; URL.revokeObjectURL = () => {};
  globalThis.Audio = window.Audio = class { play() { return Promise.resolve(); } pause() {} };
  await import('../src/lib/voice.js');
  await tick();
});

describe('whether Bolt is talking', () => {
  const talking = () => window.VoiceEngine.talking();
  let sound;
  beforeEach(() => { sound = null; globalThis.Audio = window.Audio = class { constructor() { sound = this; } play() { return Promise.resolve(); } pause() {} }; });
  it('counts from when a line is asked for to when it has been said', async () => {
    expect(talking()).toBe(false);
    window.VoiceEngine.speak('Yes!'); expect(talking()).toBe(true);
    await tick(); asks[0].answer(); await tick(); expect(talking()).toBe(true);
    sound.onended(); expect(talking()).toBe(false);
  });
  it('stops when he is told to, and when the browser won’t play it', async () => {
    window.VoiceEngine.speak('Yes!'); window.VoiceEngine.cancel(); expect(talking()).toBe(false);
    window.Audio.prototype.play = () => Promise.reject(Object.assign(new Error('no'), { name: 'NotAllowedError' }));
    window.VoiceEngine.speak('Yes!'); await tick(); asks.at(-1).answer(); await tick();
    expect(talking()).toBe(false);
  });
});

describe('a line made ahead of time', () => {
  it('waits for the line being said, then asks without a sound', async () => {
    window.VoiceEngine.speak('Now.'); window.VoiceEngine.prepare('Next.', { speed: 0.9 });
    await tick();
    expect(asks.map((a) => a.text)).toEqual(['Now.']);
    asks[0].answer(); await tick();
    expect(asks[1]).toMatchObject({ text: 'Next.', speed: 0.9, prepare: true, stand_in: true });
    expect(asks[0].prepare).toBeUndefined();
  });
  it('is still made when the line before it failed', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    window.VoiceEngine.speak('Now.'); window.VoiceEngine.prepare('Next.');
    await tick(); asks[0].refuse(new TypeError('offline')); await tick();
    expect(asks[1]).toMatchObject({ text: 'Next.' });
  });
  it('isn’t asked for while Bolt’s voice is off', async () => {
    window.__soundOn = false;
    await window.VoiceEngine.prepare('Next.');
    expect(asks).toEqual([]);
  });
});
