import { describe, it, expect, vi } from 'vitest';
import { createCutter, createRecognizer, pack } from '../src/lib/home-ears.js';

// Sound: a quiet room, and tones for letters. Lengths are in ms.
const RATE = 16, room = (ms, a = 0.001) => Float32Array.from({ length: ms * RATE }, (_, i) => (i % 2 ? a : -a)), tone = (ms, a = 0.1) => Float32Array.from({ length: ms * RATE }, (_, i) => a * Math.sin(i / 5));
const join = (...parts) => { const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };
const cut = (sound, step = 320) => { const clips = [], c = createCutter((x) => clips.push(Math.round(x.sound.length / RATE))); for (let i = 0; i < sound.length; i += step) c.push(sound.subarray(i, i + step)); return clips; };

describe('one clip per letter', () => {
  it('cuts letters said slowly, with a little room around each', () => {
    const clips = cut(join(room(500), tone(400), room(900), tone(300), room(900)));
    expect(clips).toHaveLength(2);
    expect(clips[0]).toBeGreaterThan(500); expect(clips[0]).toBeLessThan(720);
  });
  it('hears a letter said the moment the mic opens', () => { expect(cut(join(room(20), tone(400), room(600)))).toHaveLength(1); });
  it('keeps a letter with a short gap inside it in one piece, like X', () => { expect(cut(join(room(500), tone(200), room(120), tone(150), room(600)))).toHaveLength(1); });
  it('leaves out clicks and the hum of a room', () => { expect(cut(join(room(3000, 0.01), tone(40), room(900, 0.01)))).toEqual([]); });
  it('gets used to a room that turns noisy', () => { expect(cut(join(room(300), room(9000, 0.02), tone(400, 0.3), room(600, 0.02))).at(-1)).toBeLessThan(800); });
  it('doesn’t mind how the sound arrives', () => { const s = join(room(500), tone(400), room(600)); expect(cut(s, 77)).toEqual(cut(s, 1280)); });
  it('sends 16-bit sound', () => { expect([...pack(Float32Array.of(0, 1, -1, 2))]).toEqual([0, 32767, -32767, 32767]); });
});

describe('the home computer as a recognizer', () => {
  const tick = () => new Promise((r) => setTimeout(r, 0));
  let sink, mic, answers, downs, rec, got;
  const setup = () => {
    answers = []; downs = 0; got = [];
    mic = { open: vi.fn((fn) => { sink = fn; return Promise.resolve(); }), rest: vi.fn() };
    const R = createRecognizer({ mic, hear: () => new Promise((ok, no) => answers.push({ ok: (heard) => ok({ heard, sure: 0.9 }), no })), now: () => 0, onDown: () => { downs++; } });
    rec = new R();
    rec.onaudiostart = () => got.push('open'); rec.onnomatch = () => got.push('?'); rec.onerror = (e) => got.push(e.error); rec.onend = () => got.push('end');
    rec.onresult = (e) => got.push([...e.results].map((r) => r[0].transcript).join(''));
  };
  const say = () => sink(join(room(300), tone(400), room(500)));
  it('gives letters in the order they were said, whichever answer comes first', async () => {
    setup(); rec.start(); await tick(); say(); say(); say();
    answers[2].ok('T'); answers[1].ok(''); await tick(); expect(got).toEqual(['open']);
    answers[0].ok('K'); await tick();
    expect(got).toEqual(['open', 'K', '?', 'KT']);
  });
  it('still counts a letter being said when it is stopped', async () => {
    setup(); rec.start(); await tick(); sink(join(room(300), tone(400))); rec.stop(); await tick();
    expect(got).toEqual(['open']); answers[0].ok('K'); await tick(); await tick();
    expect(got).toEqual(['open', 'K', 'end']); expect(mic.rest).toHaveBeenCalled();
  });
  it('says so when the home computer doesn’t answer, and stops', async () => {
    setup(); rec.start(); await tick(); say(); answers[0].no(new Error('off')); await tick(); await tick();
    expect([got, downs]).toEqual([['open', 'network', 'end'], 1]);
  });
  it('stops listening when nobody talks', async () => {
    vi.useFakeTimers(); setup(); rec.start(); await vi.advanceTimersByTimeAsync(19_000); expect(got).toEqual(['open']);
    await vi.advanceTimersByTimeAsync(2_000); expect(got).toEqual(['open', 'no-speech', 'end']); vi.useRealTimers();
  });
  it('says when the mic is blocked', async () => {
    setup(); mic.open = () => Promise.reject(Object.assign(new Error('no'), { name: 'NotAllowedError' })); rec.start(); await tick();
    expect(got).toEqual(['not-allowed', 'end']);
  });
});
