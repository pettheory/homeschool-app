// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { keptLines, makeAhead } from '../server/voice-store.js';
import { remember, lineKey, recordingKey } from '../server/voice.js';

let dir;
beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lines-')); });
afterEach(() => { fs.rmSync(dir, { recursive: true, force: true }); });
const said = (text, model = 'kokoro') => ({ audio: Buffer.from(`sound of ${text}`), type: 'audio/wav', model, voice: 'af_heart', text });

describe('lines kept on this computer', () => {
  it('are still there after a restart', async () => {
    let made = 0; const say = async (a) => { made++; return said(a.text); }, ask = { text: 'Hi!', model_id: 'kokoro' };
    expect((await remember(say, 200, keptLines(dir))(ask, {})).again).toBeUndefined();
    const later = await remember(say, 200, keptLines(dir))(ask, {});
    expect([later.again, later.audio.toString(), later.type, made]).toEqual([true, 'sound of Hi!', 'audio/wav', 1]);
  });
  it('are made again when a file is broken', () => {
    const kept = keptLines(dir); kept.set('a', said('a'));
    fs.writeFileSync(path.join(dir, fs.readdirSync(dir).find((f) => f.endsWith('.sound'))), 'so');
    expect(kept.get('a')).toBeNull();
    expect(kept.get('never')).toBeNull();
  });
  it('make room, the longest unused first', () => {
    const kept = keptLines(dir); ['a', 'b', 'c'].forEach((k) => kept.set(k, said(k)));
    fs.readdirSync(dir).filter((f) => f.endsWith('.json')).forEach((f) => fs.utimesSync(path.join(dir, f), new Date(0), new Date(0)));
    kept.get('b');
    const after = keptLines(dir, 1);
    expect(['a', 'b', 'c'].map(after.has)).toEqual([false, true, false]);
    expect(fs.readdirSync(dir)).toHaveLength(2);
  });
  it('are one line whether the usual voice is named or not, and another for another voice or speed', () => {
    const env = { GEMINI_API_KEY: 'k' }, k = (a) => lineKey({ text: 'Hi!', ...a }, env);
    expect(k({ model_id: 'kokoro', voice_id: 'af_heart' })).toBe(k({ model_id: 'kokoro' }));
    expect(new Set([k({}), k({ model_id: 'kokoro' }), k({ speed: 0.9 }), k({ voice_id: 'Kore' })]).size).toBe(4);
  });
  it('are made again when how they should sound changes, and a recording is the same line in any voice', () => {
    const k = (text) => lineKey({ text, model_id: 'kokoro' }, {});
    expect(k('Hi!')).toBe('["kokoro","af_heart",null,null,"Hi!"]'); // as before, so what is kept stays good
    expect(k('So it’s A Y.')).toContain('<say as=');
    expect(recordingKey({ text: 'Hi!', model_id: 'kokoro' })).toBe(recordingKey({ text: 'Hi!', model_id: 'eleven_v4', voice_id: 'x' }));
    expect(recordingKey({ text: 'Hi!', speed: 0.9 })).not.toBe(recordingKey({ text: 'Hi!' }));
  });
  it('never get in the way when the folder can’t be written', async () => {
    const file = path.join(dir, 'x'); fs.writeFileSync(file, '');
    expect((await remember(async () => said('Hi!'), 200, keptLines(file))({ text: 'Hi!', model_id: 'kokoro' }, {})).text).toBe('Hi!');
  });
});

describe('making lines ahead of time', () => {
  const setup = (o = {}) => {
    let t = 1e6; const made = [], have = new Set(['old']);
    const a = makeAhead({ ready: (l) => have.has(l), make: async (l) => { made.push(l); have.add(l); return l; }, now: () => t, wait: async (ms) => { t += ms; }, ...o });
    return { a, made, at: () => t };
  };
  it('skips what is there, in order', async () => {
    const { a, made } = setup(); await a.ask(['one', 'old', 'two']);
    expect(made).toEqual(['one', 'two']);
  });
  it('waits until it has been quiet for a while', async () => {
    const { a, made, at } = setup(); await a.first(async () => 'a line'); const then = at();
    await a.ask(['one']);
    expect(made).toEqual(['one']); expect(at() - then).toBeGreaterThanOrEqual(20_000);
  });
  it('stays out of the way while a line is being made for a player', async () => {
    let finish; const { a, made } = setup({ wait: () => new Promise((r) => { setTimeout(r, 0); }) });
    const line = a.first(() => new Promise((r) => { finish = r; }));
    a.ask(['one']); await new Promise((r) => setTimeout(r, 20));
    expect(made).toEqual([]); finish(); await line; a.ask([]);
  });
  it('comes back to a line that failed, once the others are made', async () => {
    let slow = true; const made = [], { a, at } = setup({ make: async (l) => { if (l === 'one' && slow) { slow = false; throw new Error('timeout'); } made.push(l); } }), then = at();
    await a.ask(['one', 'two']);
    expect(made).toEqual(['two', 'one']); expect(at() - then).toBeGreaterThanOrEqual(60_000);
  });
  it('gives up when no voice works, until it is asked again', async () => {
    let tries = 0; const { a } = setup({ make: async () => { tries++; throw new Error('down'); } });
    await a.ask(['one', 'two']); expect([tries, a.left]).toEqual([5, 0]);
    await a.ask(['one']); expect(tries).toBe(10);
  });
});
