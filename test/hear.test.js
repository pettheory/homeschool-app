// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import { hearing } from '../server/hear.js';

let dir, server, base, asked, reader;
const start = async (opts = {}) => {
  asked = [];
  const fetcher = async (url, o = {}) => { asked.push([String(url), o.body?.length]); return reader(String(url), o); };
  const h = hearing({ url: 'http://127.0.0.1:9', compare: true, notes: path.join(dir, 'hear', 'compare.jsonl'), fetcher, ...opts });
  const app = express(); app.use(express.json()); app.use('/api/hear', h.router);
  server = app.listen(0, '127.0.0.1'); await new Promise((r) => server.once('listening', r)); base = `http://127.0.0.1:${server.address().port}/api/hear`;
  return h;
};
beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wl-hear-')); reader = async () => ({ ok: true, json: async () => ({ heard: 'K', sure: 0.91, extra: 1 }) }); vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => { server?.close(); server = null; fs.rmSync(dir, { recursive: true, force: true }); vi.restoreAllMocks(); });
const clip = (n = 3200) => fetch(base, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: new Uint8Array(n) });
const note = (body) => fetch(`${base}/notes`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

describe('spelling heard by this computer', () => {
  it('passes a clip to the letter reader and says which letter it was', async () => {
    await start(); const r = await clip();
    expect([r.status, await r.json(), asked]).toEqual([200, { heard: 'K', sure: 0.91 }, [['http://127.0.0.1:9/', 3200]]]);
  });
  it('only uses a letter reader on this computer', async () => {
    const h = await start({ url: 'http://example.com:9' });
    expect([await h.ready(), h.compare, (await clip()).status, asked]).toEqual([false, false, 503, []]);
  });
  it('takes sound clips only, and short ones', async () => {
    await start();
    expect([(await clip(3)).status, (await clip(3201)).status, (await clip(400_000)).status, (await fetch(base, { method: 'POST', body: 'hi' })).status]).toEqual([400, 400, 413, 400]);
    expect(asked).toEqual([]);
  });
  it('says when the letter reader is off, and doesn’t keep asking whether it is on', async () => {
    reader = async () => { throw new Error('refused'); };
    const h = await start(); expect((await clip()).status).toBe(503);
    expect([await h.ready(), await h.ready(), asked.length]).toEqual([false, false, 2]);
  });
  it('writes down tries while comparing: the word and the letters, nothing else', async () => {
    await start(); expect((await note({ way: 'home', word: 'Kitchen', heard: ['K', 'i', 'long text', 7], missed: 1, waits: [410.4, 'x'], name: 'Ada' })).status).toBe(200);
    expect((await note({ way: 'other', word: 'cat' })).status).toBe(400); expect((await note({ way: 'own', word: 'a b' })).status).toBe(400);
    const { at, ...row } = JSON.parse(fs.readFileSync(path.join(dir, 'hear', 'compare.jsonl'), 'utf8'));
    expect(row).toEqual({ way: 'home', word: 'kitchen', heard: 'KIL', missed: 1, waits: [410, 0] });
  });
  it('writes nothing down otherwise', async () => { await start({ compare: false }); expect((await note({ way: 'own', word: 'cat', heard: ['C'] })).status).toBe(404); expect(fs.readdirSync(dir)).toEqual([]); });
});
