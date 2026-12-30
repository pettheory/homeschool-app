// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import { familyDoor } from '../server/family.js';
import { studentRoutes } from '../server/student-routes.js';
import { studentStore, BadInput } from '../server/student-store.js';

const KEY = 'test-key';
let root, students, pages, server, base, hub, asked;
beforeEach(async () => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'wl-family-')); students = path.join(root, 'students'); pages = path.join(root, 'dist');
  fs.mkdirSync(path.join(pages, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(pages, 'index.html'), '<h1>Word Lab</h1>'); fs.writeFileSync(path.join(pages, 'assets', 'a.js'), '1');
  const app = express(); app.use(express.json());
  app.use('/api/students', studentRoutes(students));
  app.get('/api/config', (_q, r) => r.json({ voice: 1 })); app.post('/api/tts', (q, r) => r.send(`said ${q.body.text}`)); app.post('/api/tts/ahead', (q, r) => r.json(q.body));
  app.all('/api/live/open', (_q, r) => r.json({ secret: 1 })); app.all('/api/capture', (_q, r) => r.json({ saved: 1 }));
  asked = []; hub = { kids: [{ id: 'P1', displayName: 'Ada' }, { id: 'P2', name: 'Ben' }] };
  const fetcher = async (url, o) => { asked.push([url, o.headers.authorization]); if (!hub) throw new Error('down'); return { ok: true, json: async () => hub }; };
  server = familyDoor({ key: KEY, hub: 'http://hub', app, students, pages, fetcher }).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r)); base = `http://127.0.0.1:${server.address().port}`;
});
afterEach(() => { server.close(); fs.rmSync(root, { recursive: true, force: true }); });
const call = async (method, at, body, key = KEY) => {
  const r = await fetch(base + at, { method, headers: { ...(key && { authorization: `Bearer ${key}` }), ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body) });
  const text = await r.text(); let json; try { json = JSON.parse(text); } catch { /* a page */ }
  return { status: r.status, text, json, headers: r.headers };
};

describe('the door FamilyOS uses', () => {
  it('opens only with its key, but says it is up', async () => {
    for (const key of [null, 'wrong', '']) expect((await call('GET', '/learn/P1/', null, key)).status).toBe(401);
    expect((await call('GET', '/health', null, null)).json.ok).toBe(true);
    const page = await call('GET', '/learn/P1/');
    expect([page.status, page.text, page.headers.get('cache-control')]).toEqual([200, '<h1>Word Lab</h1>', 'no-cache']);
    expect((await call('GET', '/learn/P1/assets/a.js')).headers.get('cache-control')).toMatch(/immutable/);
    for (const at of ['/', '/api/students', '/learn/', '/learn/nobody/']) expect((await call('GET', at)).status).toBe(404);
  });
  it('says so when the pages were never built', async () => {
    fs.rmSync(path.join(pages, 'index.html'));
    const r = await call('GET', '/learn/P1/');
    expect([r.status, r.text]).toEqual([503, expect.stringMatching(/npm run build/)]);
  });
});

describe('the first visit', () => {
  it('offers the players who are here, the likeliest first, and keeps their progress', async () => {
    const s = studentStore(students), zed = s.create({ name: 'Zed' }), ben = s.create({ name: 'ben', age: 8 });
    s.record(ben.id, { word: 'cat', skill: 'reading', outcome: 'correct' });
    const who = (await call('GET', '/learn/P2/api/family')).json;
    expect(who).toMatchObject({ student: null, name: 'Ben', room: true });
    expect(who.choices).toEqual([{ id: ben.id, name: 'ben', avatar: ben.avatar }, { id: zed.id, name: 'Zed', avatar: zed.avatar }]);
    expect(asked).toEqual([['http://hub/api/kids', `Bearer ${KEY}`]]);
    expect((await call('POST', '/learn/P2/api/family', { student: ben.id })).json.student).toMatchObject({ id: ben.id, familyId: 'P2', age: 8 });
    expect((await call('GET', '/learn/P2/api/family')).json.student.id).toBe(ben.id);
    expect((await call('GET', `/learn/P2/api/students/${ben.id}/attempts`)).json.attempts).toHaveLength(1);
    expect((await call('GET', '/learn/P1/api/family')).json.choices.map((c) => c.name)).toEqual(['Zed']); // Ben is taken
    expect((await call('POST', '/learn/P1/api/family', { student: ben.id })).status).toBe(400);
    expect((await call('POST', '/learn/P2/api/family', { student: zed.id })).status).toBe(400);
  });
  it('starts a new player with FamilyOS’s name, whatever the page sends', async () => {
    const made = (await call('POST', '/learn/P1/api/family', { name: 'Hacker', age: 7, levels: { reading: 2 }, settings: { book: 'aa:1', length: 12 } })).json.student;
    expect(made).toMatchObject({ name: 'Ada', age: 7, familyId: 'P1', levels: { reading: 2 }, settings: { book: 'aa:1', length: 6 } }); // the book is all a child's page can set
  });
  it('needs FamilyOS for a new name, but not to carry on', async () => {
    const s = studentStore(students), zed = s.create({ name: 'Zed' }); hub = null;
    expect((await call('GET', '/learn/P1/api/family')).json).toMatchObject({ name: null, choices: [{ id: zed.id }] });
    expect((await call('POST', '/learn/P1/api/family', { age: 7 })).status).toBe(400);
    expect((await call('POST', '/learn/P1/api/family', { student: zed.id })).status).toBe(200);
    expect((await call('GET', '/learn/P1/api/family')).json.student.id).toBe(zed.id);
  });
});

describe('a child’s address', () => {
  let mine, other;
  beforeEach(() => { const s = studentStore(students); mine = s.create({ name: 'Ada', age: 8 }, 'P1'); other = s.create({ name: 'Ben' }, 'P2'); });
  it('reaches their own records and Bolt’s voice', async () => {
    const at = `/learn/P1/api/students/${mine.id}`;
    expect((await call('POST', `${at}/attempts`, { word: 'cat', skill: 'reading', outcome: 'correct' })).json.attempt.word).toBe('cat');
    expect((await call('POST', `${at}/time`, { skill: 'reading', seconds: 30 })).status).toBe(200);
    expect((await call('GET', `${at}/purchases`)).json.purchases).toEqual([]);
    expect((await call('GET', '/learn/P1/api/config')).json.voice).toBe(1);
    expect((await call('POST', '/learn/P1/api/tts', { text: 'hi' })).text).toBe('said hi');
  });
  it('gets the voice chosen for this home, whatever it asks for', async () => {
    const other = { model_id: 'eleven_v4', voice_id: 'x', voice_settings: {} };
    const { text } = await call('POST', '/learn/P1/api/tts/ahead', { lines: [{ text: 'hi', speed: 0.9, ...other }, null, 'x'], ...other });
    expect(JSON.parse(text)).toEqual({ lines: [{ text: 'hi', speed: 0.9 }, null, 'x'], stand_in: true });
  });
  it('changes what Bolt wears, never a name, a level or the link', async () => {
    const r = await call('PUT', `/learn/P1/api/students/${mine.id}`, { name: 'X', levels: { reading: 6 }, familyId: null, wearing: [] });
    expect(r.json.student).toMatchObject({ name: 'Ada', levels: { reading: 1 }, familyId: 'P1' });
  });
  it.each([
    ['GET', '/api/students'], ['POST', '/api/students'], ['GET', '/api/students/OTHER/attempts'], ['POST', '/api/students/OTHER/time'], ['PUT', '/api/students/OTHER'],
    ['DELETE', '/api/students/MINE'], ['POST', '/api/live/open'], ['POST', '/API/live/open'], ['POST', '/api/capture'], ['POST', '/api//capture'], ['POST', '/x/..%2fapi/capture'],
  ])('can’t reach %s %s', async (method, at) => {
    const r = await call(method, `/learn/P1${at.replace('OTHER', other.id).replace('MINE', mine.id)}`, method === 'GET' ? null : {});
    expect(r.status).toBe(404);
    expect(studentStore(students).list()).toHaveLength(2);
  });
});

describe('the link', () => {
  it('stays through a grown-up’s edits, until they disconnect it', () => {
    const s = studentStore(students), a = s.create({ name: 'Ada' }, 'P1');
    expect(s.update(a.id, { name: 'Ada B' }).familyId).toBe('P1');
    expect(s.update(a.id, { familyId: 'P2' }).familyId).toBe('P1'); // only the first visit links
    expect('familyId' in s.update(a.id, { familyId: null })).toBe(false);
    expect(s.ofFamily('P1')).toBeNull();
    expect(s.link(a.id, 'P2').familyId).toBe('P2');
    expect(() => s.link(s.create({ name: 'B' }).id, '../x')).toThrow(BadInput);
  });
});

it('no page asks for an address from the root, which in FamilyOS is FamilyOS’s own', () => {
  const at = path.join(import.meta.dirname, '..'), files = fs.readdirSync(path.join(at, 'src'), { recursive: true }).filter((f) => /\.jsx?$/.test(f)).map((f) => path.join(at, 'src', f));
  for (const f of [...files, path.join(at, 'index.html')]) expect(fs.readFileSync(f, 'utf8').match(/['"`]\/api\//g), f).toBeNull();
  expect(fs.readFileSync(path.join(at, 'vite.config.js'), 'utf8')).toContain("base: './'");
});
