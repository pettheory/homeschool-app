/* student-store.js — student records on disk, one folder per child:
     <dir>/<id>/profile.json     name, age, avatar, levels, settings
     <dir>/<id>/attempts.jsonl   one line per answered word, append-only
     <dir>/<id>/time.jsonl       one line per stretch of practice, append-only
     <dir>/<id>/purchases.jsonl  one line per thing bought in the Star shop, append-only
     <dir>/<id>/lessons.jsonl    one line per lesson taken and per word sorted in its exercise, append-only
     <dir>/<id>/milestones.jsonl one line per milestone FamilyOS was told about, append-only
   Removing a student moves the folder to <dir>/_archived. The directory is gitignored:
   this repo is public and these are children's records. */
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { score, spent } from '../src/lib/stars.js';
import { ITEMS, findItem, putOn } from '../src/lib/shop-items.js';
import { THEME_IDS, WEEKLY } from '../src/lib/themes.js';

const ID = /^[a-f0-9]{12}$/, FAMILY_ID = /^[A-Z][1-9]\d?$/;
const MAX_LEVEL = 6;
export const MAX_STUDENTS = 4;
const ONE_OF = {
  mode: ['all', 'mixed', 'reading', 'spelling', 'math'], // mixed is reading and spelling
  sensitivity: ['forgiving', 'balanced', 'strict'],
  skill: ['reading', 'spelling', 'math'],
  outcome: ['correct', 'close', 'incorrect'],
  part: ['lesson', 'sort'],
  theme: THEME_IDS,
};
const DEFAULT_SETTINGS = { mode: 'all', length: 6, sensitivity: 'forgiving', phoneticCoach: true, theme: WEEKLY, book: '', milestones: false };

const QUESTION = {
  word: /^[a-z][a-z'-]{0,29}$/i,
  math: /^(\d{1,2}x\d{1,2}|\d{1,3}[+-]\d{1,3}|\d{1,2}\.\d\d-\d{1,2}\.\d\d)$/, // 6x15, 47+28, 5.00-3.35 (src/lib/math.js)
};
const BOOK = /^([a-z][a-z0-9]{0,7}:\d{1,2})?$/; // src/lib/books.js: which one and which part, or none
const LESSON = /^[a-z][a-z-]{0,19}$/; // src/lib/lessons.js
// Where math starts for a student made before there was math: the same guess as a new student gets.
export const startMath = (age) => (age ? Math.max(1, Math.min(MAX_LEVEL - 1, age - 5)) : 2);

export class BadInput extends Error {}
export class NotFound extends Error {}

const isInt = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
function check(ok, message) { if (!ok) throw new BadInput(message); }

export function cleanProfile(input, base = {}) {
  const src = input || {};
  const name = String(src.name ?? base.name ?? '').trim();
  check(name.length >= 1 && name.length <= 24, 'A name between 1 and 24 characters is needed.');
  const age = src.age === undefined ? (base.age ?? null) : src.age;
  check(age === null || isInt(age, 3, 18), 'Age should be between 3 and 18, or left blank.');
  const avatar = String(src.avatar ?? base.avatar ?? '🦊');
  check(avatar.length >= 1 && avatar.length <= 8, 'Pick one of the pictures.');
  const levels = { reading: 1, spelling: 1, math: 1, ...base.levels, ...src.levels };
  check(ONE_OF.skill.every((k) => isInt(levels[k], 1, MAX_LEVEL)), `Levels run from 1 to ${MAX_LEVEL}.`);
  const s = { ...DEFAULT_SETTINGS, ...base.settings, ...src.settings };
  check(ONE_OF.mode.includes(s.mode), 'Unknown mode.');
  check(ONE_OF.sensitivity.includes(s.sensitivity), 'Unknown forgiveness setting.');
  check(ONE_OF.theme.includes(s.theme), 'Unknown theme.');
  check(BOOK.test(String(s.book)), 'Unknown school book.');
  check(isInt(s.length, 3, 12), 'Rounds are 3 to 12 questions long.');
  const wearing = src.wearing ?? base.wearing ?? [];
  check(Array.isArray(wearing) && wearing.length <= ITEMS.length && wearing.every(findItem), 'That isn’t in the shop.');
  return {
    name, age, avatar,
    levels: { reading: levels.reading, spelling: levels.spelling, math: levels.math },
    settings: { mode: s.mode, length: s.length, sensitivity: s.sensitivity, phoneticCoach: !!s.phoneticCoach, theme: s.theme, book: s.book, milestones: !!s.milestones },
    wearing: wearing.reduce(putOn, []),
  };
}

export function cleanAttempt(input) {
  const a = input || {};
  check(ONE_OF.skill.includes(a.skill), 'Unknown skill.');
  check(QUESTION[a.skill === 'math' ? 'math' : 'word'].test(String(a.word || '')), 'Unknown word.');
  check(ONE_OF.outcome.includes(a.outcome), 'Unknown outcome.');
  const misses = a.misses ?? 0;
  check(isInt(misses, 0, 99), 'Misses should be a small whole number.');
  check(a.slip == null || LESSON.test(a.slip), 'Unknown lesson.');
  return { word: a.word.toLowerCase(), skill: a.skill, outcome: a.outcome, misses, hinted: !!a.hinted, ...(a.slip && { slip: a.slip }) }; // slip: the lesson it was a mistake for
}

// { lesson, part: 'lesson' } once it has been taken to the end; { lesson, part: 'sort', word, misses } for each word sorted.
export function cleanLesson(input) {
  const { lesson, part, word, misses = 0 } = input || {};
  check(LESSON.test(String(lesson || '')), 'Unknown lesson.');
  check(ONE_OF.part.includes(part), 'Unknown part of a lesson.');
  if (part === 'lesson') return { lesson, part };
  check(QUESTION.word.test(String(word || '')), 'Unknown word.');
  check(isInt(misses, 0, 99), 'Misses should be a small whole number.');
  return { lesson, part, word: word.toLowerCase(), misses };
}

export function cleanTime(input) {
  const t = input || {};
  check(ONE_OF.skill.includes(t.skill), 'Unknown skill.');
  check(isInt(t.seconds, 1, 600), 'Time is saved in stretches of up to ten minutes.');
  return { skill: t.skill, seconds: t.seconds };
}

export function studentStore(dir, now = Date.now) {
  // Every path is built here, so a crafted id can never reach outside the directory.
  const folder = (id) => {
    if (!ID.test(String(id)) || !fs.existsSync(path.join(dir, id, 'profile.json'))) throw new NotFound('That student was not found.');
    return path.join(dir, id);
  };
  const read = (id) => {
    const p = JSON.parse(fs.readFileSync(path.join(folder(id), 'profile.json'), 'utf8'));
    return { ...p, levels: { math: startMath(p.age), ...p.levels }, wearing: p.wearing || [] };
  };
  const write = (profile) => {
    const file = path.join(dir, profile.id, 'profile.json');
    fs.writeFileSync(`${file}.tmp`, JSON.stringify(profile, null, 2));
    fs.renameSync(`${file}.tmp`, file); // never leaves a half-written profile behind
    return profile;
  };

  // A torn last line loses one entry, not the history.
  const lines = (id, name) => {
    const file = path.join(folder(id), name);
    if (!fs.existsSync(file)) return [];
    return fs.readFileSync(file, 'utf8').split('\n').flatMap((line) => {
      if (!line.trim()) return [];
      try { return [JSON.parse(line)]; } catch { return []; }
    });
  };
  const append = (id, name, entry) => { fs.appendFileSync(path.join(folder(id), name), `${JSON.stringify(entry)}\n`); return entry; };

  const list = () => (!fs.existsSync(dir) ? [] : fs.readdirSync(dir)
    .filter((d) => ID.test(d) && fs.existsSync(path.join(dir, d, 'profile.json')))
    .map(read).sort((a, b) => a.createdAt - b.createdAt));

  const purchases = (id) => lines(id, 'purchases.jsonl');
  // Whose page in FamilyOS opens this student (server/family.js). One each way.
  const ofFamily = (kid) => list().find((s) => s.familyId === kid) || null;
  const free = (kid) => { check(FAMILY_ID.test(String(kid)), 'Unknown child.'); check(!ofFamily(kid), 'That page already opens a player.'); };

  // Telling FamilyOS about milestones is a grown-up's choice, made once a student is linked, for that link only.
  const quietUnless = (linked, p) => (linked ? p : { ...p, settings: { ...p.settings, milestones: false } });

  return {
    list,
    ofFamily,
    get: read,
    link(id, kid) {
      free(kid);
      const s = read(id);
      check(!s.familyId, 'That player already opens from another page.');
      return write({ ...s, familyId: kid });
    },
    create(input, kid) {
      if (kid) free(kid);
      check(list().length < MAX_STUDENTS, `Word Lab has room for ${MAX_STUDENTS} students. Remove one to add another; their progress is kept.`);
      const profile = { id: randomUUID().replace(/-/g, '').slice(0, 12), ...quietUnless(false, cleanProfile({ ...input, wearing: [] })), createdAt: now(), ...(kid && { familyId: kid }) };
      fs.mkdirSync(path.join(dir, profile.id), { recursive: true });
      return write(profile);
    },
    update(id, input) {
      const current = read(id);
      if (input?.wearing) {
        const mine = purchases(id).map((p) => p.item);
        check(Array.isArray(input.wearing) && input.wearing.every((w) => mine.includes(w)), 'That isn’t yours yet.');
      }
      const linked = current.familyId && input?.familyId !== null; // null: a grown-up disconnected them
      return write({ id: current.id, ...quietUnless(linked, cleanProfile(input, current)), createdAt: current.createdAt, ...(linked && { familyId: current.familyId }) });
    },
    archive(id) {
      const from = folder(id);
      fs.mkdirSync(path.join(dir, '_archived'), { recursive: true });
      fs.renameSync(from, path.join(dir, '_archived', `${id}-${now()}`));
    },
    attempts: (id) => lines(id, 'attempts.jsonl'),
    record(id, input) {
      const a = cleanAttempt(input);
      return append(id, 'attempts.jsonl', { at: now(), ...a, level: read(id).levels[a.skill] }); // the level they were on
    },
    purchases,
    // The price and the balance are worked out here, never taken from the browser.
    buy(id, input) {
      const item = findItem(input?.item), had = purchases(id);
      check(item, 'That isn’t in the shop.');
      check(!had.some((p) => p.item === item.id), 'That’s already yours.');
      const short = item.cost - (score(lines(id, 'attempts.jsonl')).stars - spent(had));
      check(short <= 0, `That takes ${short} more ${short === 1 ? 'star' : 'stars'}.`);
      const purchase = append(id, 'purchases.jsonl', { at: now(), item: item.id, cost: item.cost });
      const current = read(id);
      return { purchase, student: write({ ...current, wearing: putOn(current.wearing, item.id) }) };
    },
    time: (id) => lines(id, 'time.jsonl'),
    addTime: (id, input) => append(id, 'time.jsonl', { at: now(), ...cleanTime(input) }),
    lessons: (id) => lines(id, 'lessons.jsonl'),
    addLesson: (id, input) => append(id, 'lessons.jsonl', { at: now(), ...cleanLesson(input) }),
    milestones: (id) => lines(id, 'milestones.jsonl'),
    tookMilestone: (id, m) => append(id, 'milestones.jsonl', { at: now(), ...m }), // only server/milestones.js writes these
  };
}
