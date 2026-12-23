/* student-store.js — student records on disk, one folder per child:
     <dir>/<id>/profile.json     name, age, avatar, levels, settings
     <dir>/<id>/attempts.jsonl   one line per answered word, append-only
     <dir>/<id>/time.jsonl       one line per stretch of practice, append-only
   Removing a student moves the folder to <dir>/_archived. The directory is gitignored:
   this repo is public and these are children's records. */
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

const ID = /^[a-f0-9]{12}$/;
const MAX_LEVEL = 6;
export const MAX_STUDENTS = 4;
const ONE_OF = {
  mode: ['reading', 'spelling', 'mixed'],
  sensitivity: ['forgiving', 'balanced', 'strict'],
  skill: ['reading', 'spelling'],
  outcome: ['correct', 'close', 'incorrect'],
};
const DEFAULT_SETTINGS = { mode: 'mixed', length: 6, sensitivity: 'forgiving', phoneticCoach: true };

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
  const levels = { reading: 1, spelling: 1, ...base.levels, ...src.levels };
  check(isInt(levels.reading, 1, MAX_LEVEL) && isInt(levels.spelling, 1, MAX_LEVEL), `Levels run from 1 to ${MAX_LEVEL}.`);
  const s = { ...DEFAULT_SETTINGS, ...base.settings, ...src.settings };
  check(ONE_OF.mode.includes(s.mode), 'Unknown mode.');
  check(ONE_OF.sensitivity.includes(s.sensitivity), 'Unknown forgiveness setting.');
  check(isInt(s.length, 3, 12), 'Rounds are 3 to 12 words long.');
  return {
    name, age, avatar,
    levels: { reading: levels.reading, spelling: levels.spelling },
    settings: { mode: s.mode, length: s.length, sensitivity: s.sensitivity, phoneticCoach: !!s.phoneticCoach },
  };
}

export function cleanAttempt(input) {
  const a = input || {};
  check(/^[a-z][a-z'-]{0,29}$/i.test(String(a.word || '')), 'Unknown word.');
  check(ONE_OF.skill.includes(a.skill), 'Unknown skill.');
  check(ONE_OF.outcome.includes(a.outcome), 'Unknown outcome.');
  const misses = a.misses ?? 0;
  check(isInt(misses, 0, 99), 'Misses should be a small whole number.');
  return { word: a.word.toLowerCase(), skill: a.skill, outcome: a.outcome, misses, hinted: !!a.hinted };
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
  const read = (id) => JSON.parse(fs.readFileSync(path.join(folder(id), 'profile.json'), 'utf8'));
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

  return {
    list,
    create(input) {
      check(list().length < MAX_STUDENTS, `Word Lab has room for ${MAX_STUDENTS} students. Remove one to add another; their progress is kept.`);
      const profile = { id: randomUUID().replace(/-/g, '').slice(0, 12), ...cleanProfile(input), createdAt: now() };
      fs.mkdirSync(path.join(dir, profile.id), { recursive: true });
      return write(profile);
    },
    update(id, input) {
      const current = read(id);
      return write({ id: current.id, ...cleanProfile(input, current), createdAt: current.createdAt });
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
    time: (id) => lines(id, 'time.jsonl'),
    addTime: (id, input) => append(id, 'time.jsonl', { at: now(), ...cleanTime(input) }),
  };
}
