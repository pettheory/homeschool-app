// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import { reached, milestonesOf, milestoneSender } from '../server/milestones.js';
import { studentStore, NotFound } from '../server/student-store.js';
import { studentRoutes } from '../server/student-routes.js';
import { familyDoor } from '../server/family.js';
import { WORDS } from '../src/lib/words.js';
import { MATH } from '../src/lib/math.js';

const DAY = 86400000, SUNDAY = new Date(2027, 0, 3, 16).getTime(); // four in the afternoon, on the family's clock
const right = (skill, word, at) => ({ at, skill, word, outcome: 'correct', misses: 0, hinted: false });
const wrong = (skill, word, at) => ({ ...right(skill, word, at), outcome: 'incorrect', misses: 1 });
// Right on days 0, 3 and 10, when each review is due: learned.
const learn = (skill, words, from = SUNDAY) => [0, 3, 10].flatMap((d) => words.map((w) => right(skill, w, from + d * DAY)));
const wordsOf = (bank, level, step) => (step ? bank.level(level).steps[step - 1] : bank.level(level).words).map((w) => w.word);
const steps = (attempts) => reached({ attempts }).filter((m) => m.kind === 'skill-mastered');
const weeks = (attempts, lessons) => reached({ attempts, lessons }).filter((m) => m.kind === 'week-complete');

describe('a step of a level learned', () => {
  const all = wordsOf(WORDS, 3, 1), most = Math.ceil(all.length * 0.8);
  it('is 80% of it, and one word fewer isn’t', () => {
    expect(steps(learn('spelling', all.slice(0, most - 1)))).toEqual([]);
    expect(steps(learn('spelling', all.slice(0, most)))).toEqual([{ key: 'spelling-3-1', kind: 'skill-mastered', title: 'Spelling level 3, step 1 of 4 learned: Vowel teams', at: SUNDAY + 10 * DAY }]);
  });
  it('is one subject at a time, math too', () => {
    const half = Math.floor(most / 2);
    expect(steps([...learn('spelling', all.slice(0, half)), ...learn('reading', all.slice(half))])).toEqual([]);
    expect(steps(learn('math', wordsOf(MATH, 4, 2))).map((m) => [m.key, m.title])).toEqual([['math-4-2', 'Math level 4, step 2 of 4 learned: Tricky facts']]);
  });
  it('needs each word learned, not just seen: replaying a round the same day gets nowhere', () => {
    expect(steps([1, 2, 3, 4, 5].flatMap((n) => all.map((w) => right('spelling', w, SUNDAY + n * 60000))))).toEqual([]);
  });
  it('needs them learned at the same moment', () => {
    const some = all.slice(0, most), slipped = [...learn('spelling', some.slice(0, -1)), wrong('spelling', some[0], SUNDAY + 11 * DAY)];
    expect(steps([...slipped, ...learn('spelling', some.slice(-1), SUNDAY + 12 * DAY)])).toEqual([]);
    const back = learn('spelling', [some[0]], SUNDAY + 40 * DAY); // from box 0 it takes one more review
    const done = steps([...slipped, ...learn('spelling', some.slice(-1), SUNDAY + 12 * DAY), ...back, right('spelling', some[0], SUNDAY + 60 * DAY)]);
    expect(done.map((m) => m.at)).toEqual([SUNDAY + 60 * DAY]);
  });
  it('stays reached, at the time it was, when words are forgotten and learned again', () => {
    const first = learn('spelling', all), later = [...all.map((w) => wrong('spelling', w, SUNDAY + 20 * DAY)), ...[30, 40, 60, 90].flatMap((d) => all.map((w) => right('spelling', w, SUNDAY + d * DAY)))];
    expect(steps([...first, ...later])).toEqual(steps(first));
  });
  it('counts a level they have moved up from', () => {
    const attempts = learn('reading', all).map((a, i) => ({ ...a, level: i < all.length ? 3 : 4 }));
    expect(steps(attempts).map((m) => m.key)).toEqual(['reading-3-1']);
  });
  it('leaves out words that are in no level, like a school book’s', () => {
    expect(steps(learn('spelling', ['zebras', 'jump', ...all.slice(0, most - 1)]))).toEqual([]);
  });
});

describe('a full week of practice', () => {
  // `n` answers on each of these days, counted from a Sunday.
  const on = (days, n = 6) => days.flatMap((d) => Array.from({ length: n }, (_, i) => wrong('reading', 'cat', SUNDAY + d * DAY + i * 60000)));
  it('is six questions on four days, right or wrong, counted as soon as the fourth is done', () => {
    expect(weeks(on([0, 1, 3]))).toEqual([]);
    expect(weeks([...on([0, 1, 3]), ...on([5], 5)])).toEqual([]);
    expect(weeks(on([0, 1, 3, 5, 6], 9))).toEqual([{ key: 'week-2027-01-03', kind: 'week-complete', title: 'A full week of practice', at: SUNDAY + 5 * DAY + 5 * 60000 }]);
  });
  it('starts again on Sunday', () => {
    expect(weeks(on([4, 5, 6, 7]))).toEqual([]);
    expect(weeks(on([0, 1, 2, 6, 7, 9, 11, 13])).map((m) => m.key)).toEqual(['week-2027-01-03', 'week-2027-01-10']);
  });
  it('counts words sorted in a lesson’s exercise, but not taking the lesson', () => {
    const lessons = (part) => Array.from({ length: 6 }, (_, i) => ({ at: SUNDAY + 5 * DAY + i, lesson: 'double', part }));
    expect(weeks(on([0, 1, 3]), lessons('sort'))).toHaveLength(1);
    expect(weeks(on([0, 1, 3]), lessons('lesson'))).toEqual([]);
  });
  it('keeps its days when the clocks change', () => {
    const spring = new Date(2027, 2, 14, 16), days = [0, 2, 4, 6].map((d) => new Date(2027, 2, 14 + d, 16).getTime());
    expect(weeks(days.flatMap((at) => Array.from({ length: 6 }, (_, i) => wrong('math', '6x15', at + i)))).map((m) => m.key)).toEqual([`week-2027-03-${spring.getDate()}`]);
  });
});

// A stand-in for FamilyOS that answers as its contract says. Never the real one.
const KEY = 'test-key';
let root, dir, hub, hubUrl, fake, asked, store;
const listen = (server) => new Promise((r) => server.listen(0, '127.0.0.1', () => r(`http://127.0.0.1:${server.address().port}`)));
const close = (server) => new Promise((r) => { server.close(r); server.closeAllConnections(); });
beforeEach(async () => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'wl-miles-')); dir = path.join(root, 'students'); store = studentStore(dir);
  asked = []; fake = { kept: new Map(), answer: null };
  hub = http.createServer(async (req, res) => {
    let text = ''; for await (const part of req) text += part;
    asked.push({ method: req.method, url: req.url, auth: req.headers.authorization, text });
    const say = (status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(typeof body === 'string' ? body : JSON.stringify(body)); };
    if (fake.answer) return fake.answer(req, res, say, JSON.parse(text));
    if (req.headers.authorization !== `Bearer ${KEY}`) return say(401, { error: 'wrong key' });
    const kid = /^\/api\/learning\/([A-Z][1-9]\d?)\/milestones$/.exec(req.url)?.[1], b = JSON.parse(text);
    if (!kid || req.method !== 'POST') return say(404, { error: 'no such endpoint' });
    const repeat = fake.kept.has(b.milestoneId); if (!repeat) fake.kept.set(b.milestoneId, { kid, ...b });
    say(200, { ok: true, repeat });
  });
  hubUrl = await listen(hub);
});
afterEach(async () => { if (hub.listening) await close(hub); fs.rmSync(root, { recursive: true, force: true }); });

const log = { log: vi.fn(), error: vi.fn() };
beforeEach(() => { log.log.mockClear(); log.error.mockClear(); });
const sender = (o) => milestoneSender({ key: KEY, hub: hubUrl, students: dir, log, ...o }); // a new one each time, like after a restart
const save = (id, name, lines) => fs.appendFileSync(path.join(dir, id, name), lines.map((l) => `${JSON.stringify(l)}\n`).join(''));
// A linked student who has learned a step of level 3 spelling and practised a full week.
function student(kid = 'P2', on = true, name = 'Ada') {
  const s = store.create({ name }, kid); save(s.id, 'attempts.jsonl', [...learn('spelling', wordsOf(WORDS, 3, 1)), ...[15, 16, 18].flatMap((d) => wordsOf(WORDS, 1).map((w) => wrong('reading', w, SUNDAY + d * DAY))), ...wordsOf(WORDS, 1).map((w) => wrong('reading', w, SUNDAY + 20 * DAY))]);
  return on ? store.update(s.id, { settings: { milestones: true } }) : s;
}
const STEP = 'P2:word-lab:spelling-3-1', WEEK = 'P2:word-lab:week-2027-01-17';

describe('telling FamilyOS', () => {
  it('sends what the contract asks for, and nothing else', async () => {
    student(); await sender().send();
    expect(asked.map((a) => [a.method, a.url, a.auth])).toEqual(Array(2).fill(['POST', '/api/learning/P2/milestones', `Bearer ${KEY}`]));
    expect(asked.map((a) => JSON.parse(a.text))).toEqual([
      { milestoneId: STEP, kind: 'skill-mastered', title: 'Spelling level 3, step 1 of 4 learned: Vowel teams', approvedBy: 'app', at: new Date(SUNDAY + 10 * DAY).toISOString() },
      { milestoneId: WEEK, kind: 'week-complete', title: 'A full week of practice', approvedBy: 'app', at: new Date(SUNDAY + 20 * DAY).toISOString() },
    ]);
  });
  it('never sends a name, the player’s id, an answer or an amount', async () => {
    const s = student('P2', true, 'Zebedee'); await sender().send();
    const all = JSON.stringify(asked) + JSON.stringify(log.log.mock.calls);
    expect(all).not.toMatch(/zebedee|\$|cent|dollar|star|"parent"/i);
    expect(all).not.toContain(s.id);
    for (const w of wordsOf(WORDS, 3)) expect(all).not.toMatch(new RegExp(`\\b${w}\\b`, 'i'));
  });
  it('sends each one once, also after a restart, and writes down what was taken', async () => {
    const s = student(), one = sender();
    await one.send(); await one.send(); await sender().send();
    expect(asked).toHaveLength(2);
    expect(store.milestones(s.id)).toEqual([
      { at: expect.any(Number), id: STEP, kind: 'skill-mastered', title: 'Spelling level 3, step 1 of 4 learned: Vowel teams', reached: SUNDAY + 10 * DAY },
      { at: expect.any(Number), id: WEEK, kind: 'week-complete', title: 'A full week of practice', reached: SUNDAY + 20 * DAY },
    ]);
  });
  it('sends only what is new later on', async () => {
    const s = student(); await sender().send(); asked.length = 0;
    save(s.id, 'attempts.jsonl', learn('math', wordsOf(MATH, 2, 1), SUNDAY + 30 * DAY));
    await sender().send();
    expect(asked.map((a) => JSON.parse(a.text).milestoneId)).toContain('P2:word-lab:math-2-1');
    expect(asked.map((a) => JSON.parse(a.text).milestoneId)).not.toContain(STEP);
  });
  it('keeps what was sent on the list when its words change later, and doesn’t send it again', async () => {
    const s = student('P2', true); save(s.id, 'milestones.jsonl', [{ at: SUNDAY + DAY, id: 'P2:word-lab:math-6-1', kind: 'skill-mastered', title: 'Math level 6, step 1 of 4 learned: Big numbers', reached: SUNDAY }]);
    await sender().send();
    expect(asked.map((a) => JSON.parse(a.text).milestoneId)).toEqual([STEP, WEEK]);
    expect(milestonesOf(store, s).map((m) => [m.id, m.at, !!m.sent])).toEqual([['P2:word-lab:math-6-1', SUNDAY, true], [STEP, SUNDAY + 10 * DAY, true], [WEEK, SUNDAY + 20 * DAY, true]]);
  });
  it('waits while FamilyOS is off, says so once, and sends when it’s back', async () => {
    const s = student(), url = new URL(hubUrl); await close(hub);
    const one = sender(); await one.send(); await one.send();
    expect(store.milestones(s.id)).toEqual([]);
    expect(log.error).toHaveBeenCalledTimes(1);
    await new Promise((r) => hub.listen(url.port, '127.0.0.1', r));
    await sender().send();
    expect(store.milestones(s.id)).toHaveLength(2);
  });
  it('sends again when the answer got lost, and FamilyOS still has it once', async () => {
    const s = student();
    fake.answer = (req, _res, _say, b) => { fake.kept.set(b.milestoneId, b); req.socket.destroy(); };
    await sender().send();
    expect([fake.kept.size, store.milestones(s.id).length]).toEqual([1, 0]);
    fake.answer = null; await sender().send();
    expect([fake.kept.size, store.milestones(s.id).length]).toEqual([2, 2]);
  });
  it.each([
    ['refuses the key', (_q, _r, say) => say(403, { error: 'this key doesn’t cover that' })],
    ['breaks', (_q, _r, say) => say(500, 'oops')],
    ['isn’t FamilyOS at all', (_q, _r, say) => say(200, '<h1>Hello</h1>')],
    ['says no politely', (_q, _r, say) => say(200, { ok: false })],
    ['points somewhere else', (_q, r) => { r.writeHead(307, { location: '/elsewhere' }); r.end(); }],
  ])('keeps them waiting when the other end %s', async (_name, answer) => {
    const s = student(); fake.answer = answer; await sender().send();
    expect(store.milestones(s.id)).toEqual([]);
    expect(asked.map((a) => a.url)).toEqual(['/api/learning/P2/milestones']); // it stopped there, and the key went nowhere else
    fake.answer = null; await sender().send();
    expect(store.milestones(s.id)).toHaveLength(2);
  });
  it('doesn’t let one child’s trouble hold up another', async () => {
    const a = student('P1'), b = student('P2');
    fake.answer = (req, _r, say) => (req.url.includes('P1') ? say(404, { error: 'no such kid' }) : say(200, { ok: true, repeat: false }));
    await sender().send();
    expect([store.milestones(a.id).length, store.milestones(b.id).length]).toEqual([0, 2]);
  });
  it('never overlaps itself', async () => {
    student(); const one = sender(); await Promise.all([one.send(), one.send(), one.send()]);
    expect(asked).toHaveLength(2);
  });
});

describe('the switch', () => {
  it('is off until a grown-up turns it on, and then sends what came before', async () => {
    const s = student('P2', false); await sender().send();
    expect([s.settings.milestones, asked.length]).toEqual([false, 0]);
    store.update(s.id, { settings: { milestones: true } }); await sender().send();
    expect(asked).toHaveLength(2);
  });
  it('can’t be on without a link, and goes off with it', async () => {
    const free = store.create({ name: 'Ben', settings: { milestones: true } });
    expect(free.settings.milestones).toBe(false);
    expect(store.update(free.id, { settings: { milestones: true } }).settings.milestones).toBe(false);
    expect(store.create({ name: 'Cat', settings: { milestones: true } }, 'P3').settings.milestones).toBe(false); // linked just now, so nobody has checked it
    const s = student(); expect(store.update(s.id, { name: 'Ada B' }).settings.milestones).toBe(true);
    expect(store.update(s.id, { familyId: null }).settings.milestones).toBe(false);
    expect(store.link(s.id, 'P4').settings.milestones).toBe(false);
    await sender().send(); expect(asked).toEqual([]);
  });
  it('after a wrong link is put right, tells the right child’s page', async () => {
    const s = student('P1'); await sender().send(); asked.length = 0;
    store.update(s.id, { familyId: null }); store.link(s.id, 'P2'); store.update(s.id, { settings: { milestones: true } });
    await sender().send();
    expect(asked.map((a) => JSON.parse(a.text).milestoneId)).toEqual([STEP, WEEK]);
  });
  it('is on Word Lab’s own address only, and so is the record', async () => {
    const s = student('P2', false), app = express().use(express.json()).use('/api/students', studentRoutes(dir));
    const own = http.createServer(app), door = http.createServer(familyDoor({ key: KEY, hub: hubUrl, app, students: dir, pages: root }));
    const ownUrl = await listen(own), doorUrl = await listen(door), headers = { authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' };
    try {
      const at = `${doorUrl}/learn/P2/api/students/${s.id}`, body = JSON.stringify({ settings: { milestones: true }, wearing: [] });
      expect((await (await fetch(at, { method: 'PUT', headers, body })).json()).student.settings.milestones).toBe(false);
      for (const method of ['GET', 'POST']) expect((await fetch(`${at}/milestones`, { method, headers })).status).toBe(404);
      const list = async () => (await (await fetch(`${ownUrl}/api/students/${s.id}/milestones`)).json()).milestones;
      expect((await list()).map((m) => [m.id, m.sent])).toEqual([[STEP, null], [WEEK, null]]);
      expect((await (await fetch(`${ownUrl}/api/students/${s.id}`, { method: 'PUT', headers, body })).json()).student.settings.milestones).toBe(true);
      await sender().send();
      expect((await list()).map((m) => typeof m.sent)).toEqual(['number', 'number']);
      expect((await fetch(`${ownUrl}/api/students/000000000000/milestones`)).status).toBe(404);
    } finally { await close(own); await close(door); }
  });
  it('a removed student is never sent', async () => {
    const s = student(); store.archive(s.id); await sender().send();
    expect(asked).toEqual([]); expect(() => store.milestones(s.id)).toThrow(NotFound);
  });
});
