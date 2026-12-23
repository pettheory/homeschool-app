// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import { studentStore, BadInput, NotFound } from '../server/student-store.js';
import { studentRoutes } from '../server/student-routes.js';

let root, dir;
beforeEach(() => { root = fs.mkdtempSync(path.join(os.tmpdir(), 'wl-')); dir = path.join(root, 'students'); });
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

describe('student store', () => {
  it('creates, updates and lists students with sensible defaults', () => {
    const s = studentStore(dir);
    const a = s.create({ name: '  Ada ', age: 7, levels: { reading: 3, spelling: 2 } });
    expect(a).toMatchObject({ name: 'Ada', age: 7, settings: { mode: 'mixed', length: 6 } });
    s.update(a.id, { settings: { length: 8 } });
    expect(s.list()).toHaveLength(1);
    expect(s.list()[0]).toMatchObject({ name: 'Ada', levels: { reading: 3, spelling: 2 }, settings: { length: 8, mode: 'mixed' } });
  });
  it('rejects bad input', () => {
    const s = studentStore(dir);
    for (const bad of [{}, { name: ' ' }, { name: 'x'.repeat(25) }, { name: 'A', age: 200 }, { name: 'A', levels: { reading: 9 } }, { name: 'A', settings: { mode: 'chaos' } }]) {
      expect(() => s.create(bad)).toThrow(BadInput);
    }
    const { id } = s.create({ name: 'A' });
    for (const bad of [{}, { word: '../x', skill: 'reading', outcome: 'correct' }, { word: 'cat', skill: 'maths', outcome: 'correct' }, { word: 'cat', skill: 'reading', outcome: 'won' }]) {
      expect(() => s.record(id, bad)).toThrow(BadInput);
    }
  });
  it('refuses ids that try to leave the directory', () => {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(root, 'profile.json'), '{"secret":true}');
    const s = studentStore(dir);
    for (const id of ['..', '../', '..\\', '_archived', '.', '', 'zzzzzzzzzzzz']) {
      expect(() => s.update(id, { name: 'x' })).toThrow(NotFound);
      expect(() => s.archive(id)).toThrow(NotFound);
    }
  });
  it('appends attempts and survives a torn last line', () => {
    const s = studentStore(dir, () => 123);
    const { id } = s.create({ name: 'A' });
    s.record(id, { word: 'Cat', skill: 'spelling', outcome: 'correct', name: 'not stored' });
    fs.appendFileSync(path.join(dir, id, 'attempts.jsonl'), '{"word":"do');
    expect(s.attempts(id)).toEqual([{ at: 123, word: 'cat', skill: 'spelling', outcome: 'correct', misses: 0, hinted: false, level: 1 }]);
  });
  it('keeps time beside the answers, and refuses anything odd', () => {
    const s = studentStore(dir, () => 123);
    const { id } = s.create({ name: 'A' });
    expect(s.time(id)).toEqual([]);
    s.addTime(id, { skill: 'reading', seconds: 30, name: 'not stored' });
    expect(s.time(id)).toEqual([{ at: 123, skill: 'reading', seconds: 30 }]);
    for (const bad of [{}, { skill: 'maths', seconds: 30 }, { skill: 'reading', seconds: 0 }, { skill: 'reading', seconds: 1.5 }, { skill: 'reading', seconds: 99999 }, { skill: 'reading', seconds: '30' }]) expect(() => s.addTime(id, bad)).toThrow(BadInput);
    expect(() => s.addTime('..', { skill: 'reading', seconds: 30 })).toThrow(NotFound);
  });
  it('notes the level each answer was given at, whatever the browser says', () => {
    const s = studentStore(dir);
    const { id } = s.create({ name: 'A', levels: { reading: 4, spelling: 2 } });
    s.record(id, { word: 'cat', skill: 'reading', outcome: 'correct', level: 6 });
    s.update(id, { levels: { reading: 5 } });
    s.record(id, { word: 'cat', skill: 'reading', outcome: 'correct' });
    expect(s.attempts(id).map((a) => a.level)).toEqual([4, 5]);
  });
  it('has room for four, and removing one makes room again', () => {
    const s = studentStore(dir);
    const ids = ['A', 'B', 'C', 'D'].map((name) => s.create({ name }).id);
    expect(() => s.create({ name: 'E' })).toThrow(/room for 4/);
    s.archive(ids[1]);
    expect(s.create({ name: 'E' }).name).toBe('E');
    expect(s.list()).toHaveLength(4);
  });
  it('archives instead of deleting', () => {
    const s = studentStore(dir);
    const { id } = s.create({ name: 'A' });
    s.record(id, { word: 'cat', skill: 'spelling', outcome: 'correct' });
    s.addTime(id, { skill: 'spelling', seconds: 30 });
    s.archive(id);
    expect(s.list()).toEqual([]);
    const [kept] = fs.readdirSync(path.join(dir, '_archived'));
    expect(fs.readdirSync(path.join(dir, '_archived', kept)).sort()).toEqual(['attempts.jsonl', 'profile.json', 'time.jsonl']);
  });
});

describe('student routes', () => {
  it('work over HTTP and are never readable by another website', async () => {
    const app = express().use(express.json()).use('/api/students', studentRoutes(dir));
    const server = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
    const url = `http://127.0.0.1:${server.address().port}/api/students`;
    const post = (u, body) => fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' }, body: JSON.stringify(body) });
    try {
      const { student } = await (await post(url, { name: 'Ada' })).json();
      expect((await post(`${url}/${student.id}/attempts`, { word: 'cat', skill: 'reading', outcome: 'close' })).status).toBe(200);
      expect((await post(`${url}/${student.id}/time`, { skill: 'reading', seconds: 30 })).status).toBe(200);
      expect((await (await fetch(`${url}/${student.id}/time`)).json()).time).toMatchObject([{ skill: 'reading', seconds: 30 }]);
      expect((await post(url, { name: '' })).status).toBe(400);
      expect((await fetch(`${url}/000000000000/attempts`)).status).toBe(404);
      const list = await fetch(url, { headers: { Origin: 'https://evil.example' } });
      expect((await list.json()).students).toHaveLength(1);
      expect(list.headers.get('access-control-allow-origin')).toBeNull();
    } finally { server.close(); }
  });
});

describe('privacy guardrails', () => {
  const src = (p) => fs.readFileSync(path.join(import.meta.dirname, '..', p), 'utf8');
  it('student data is gitignored', () => {
    expect(src('.gitignore').split(/\r?\n/)).toContain('.data');
  });
  it('the API has no CORS and only listens on this computer', () => {
    expect(src('server/index.js')).not.toMatch(/\bcors\b\(/);
    expect(src('server/index.js')).toMatch(/listen\(PORT, '127\.0\.0\.1'/);
  });
  it('no student name is ever spoken, which would send it to the voice provider', () => {
    for (const f of ['src/App.jsx', 'src/screens/students.jsx', 'src/screens/spelling.jsx', 'src/screens/reading.jsx', 'src/screens/finish.jsx', 'src/screens/records.jsx']) {
      expect(src(f)).not.toMatch(/(ttsSay|say|speak)\([^)]*student/);
    }
  });
});
