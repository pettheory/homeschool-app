import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createEars } from '../src/lib/ears.js';

const tick = () => new Promise((r) => setTimeout(r, 0));
let hear, opened, stopped, ears, tracks, ended;
// A 100 ms piece of sound. Its number says which piece it is; 0 is dead silence.
const piece = (n) => ({ n, duration: 100_000, numberOfFrames: 1, copyTo(d) { d[0] = n; }, clone() { return piece(n); }, close() {} });

beforeEach(() => {
  opened = 0; stopped = 0; tracks = [];
  const waiting = [], ready = [];
  hear = async (...ns) => { for (const n of ns) { const v = { value: piece(n) }; if (waiting.length) waiting.shift()(v); else ready.push(v); await tick(); } };
  ended = async () => { waiting.shift()?.({ done: true }); await tick(); };
  const media = { getUserMedia: async () => { opened++; return { getAudioTracks: () => [{ stop() { stopped++; } }] }; } };
  class Reader { readable = { getReader: () => ({ read: () => (ready.length ? Promise.resolve(ready.shift()) : new Promise((r) => waiting.push(r))) }) }; }
  class Writer { got = []; constructor() { tracks.push(this); this.writable = { getWriter: () => ({ write: async (f) => { this.got.push(f.n); } }) }; } }
  ears = createEars({ media, Reader, Writer });
});
afterEach(() => { ears.close(); vi.useRealTimers(); });

describe('the page keeps the microphone', () => {
  it('is open once there is sound, not just silence from a mic waking up', async () => {
    let on = false; ears.open().then(() => { on = true; }); await tick();
    await hear(0, 0); expect(on).toBe(false);
    await hear(5); expect(on).toBe(true);
  });
  it('gives the recognizer what was said before it was listening', async () => {
    ears.open(); await tick(); await hear(1, 2, 3);
    ears.feed(); await hear(4);
    expect(tracks[0].got).toEqual([1, 2, 3, 4]);
  });
  it('loses nothing between two sessions', async () => {
    ears.open(); await tick(); ears.feed(); await hear(1, 2);
    ears.between(false); await hear(3, 4); ears.feed(); await hear(5);
    expect(tracks[1].got).toEqual([3, 4, 5]);
  });
  it('plays the last second again after a silence, in case a letter had begun', async () => {
    ears.open(); await tick(); ears.feed(); await hear(...Array.from({ length: 15 }, (_, i) => i + 1));
    ears.between(true); await hear(16); ears.feed();
    expect(tracks[1].got).toEqual([6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
  });
  it('forgets everything between words, and keeps the mic open for the next one', async () => {
    ears.open(); await tick(); ears.feed(); await hear(1);
    ears.rest(); await hear(2, 3);
    await ears.open(); await hear(4); ears.feed();
    expect(tracks[1].got).toEqual([4]);
    expect([opened, stopped]).toEqual([1, 0]);
  });
  it('turns the mic off when nobody has used it for a while', async () => {
    ears.open(); await tick(); await hear(1);
    vi.useFakeTimers(); ears.rest(); vi.advanceTimersByTime(29_000); expect(ears.on).toBe(true);
    vi.advanceTimersByTime(2_000); expect([ears.on, stopped]).toEqual([false, 1]);
  });
  it('can be opened again after the mic was unplugged', async () => {
    ears.open(); await tick(); await hear(1); await ended();
    expect(ears.on).toBe(false);
    ears.open(); await tick(); expect(opened).toBe(2);
  });
});
