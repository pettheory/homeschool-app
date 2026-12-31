/* milestones.js — what a student has reached, and telling FamilyOS once, so a parent can decide
   there whether it earns anything. Word Lab never knows an amount. Sent: the child's FamilyOS id,
   what was reached and when. Never a name, an answer or a score. See docs/specs/milestones.md. */
import { studentStore } from './student-store.js';
import { LEARNED_BOX, newWord, step } from '../src/lib/stars.js';
import { WORDS } from '../src/lib/words.js';
import { MATH } from '../src/lib/math.js';

export const MOST = 0.8; // of a level, learned at the same moment
export const DAYS = 4, ANSWERS = 6; // a full week: this many days with at least this many questions

const SUBJECT = { reading: ['Reading', WORDS], spelling: ['Spelling', WORDS], math: ['Math', MATH] };
// "spelling fish" → its level. Words from lessons and school books are in no level.
const LEVEL_OF = new Map(Object.entries(SUBJECT).flatMap(([skill, [, bank]]) => bank.levels.flatMap((l) => l.words.map((w) => [`${skill} ${w.word}`, l]))));

const two = (n) => String(n).padStart(2, '0');
const dayOf = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const sunday = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay());

// Everything reached so far, oldest first: [{ key, kind, title, at }]. Worked out from the saved
// answers like the stars are, never stored, so it can't drift from what the student did.
export function reached({ attempts, lessons = [] }) {
  const found = new Map(), words = {}, learned = {}, answers = {}, days = {};
  const add = (key, kind, title, at) => { if (!found.has(key)) found.set(key, { key, kind, title, at }); };

  for (const a of attempts) {
    const word = `${a.skill} ${a.word}`, level = LEVEL_OF.get(word);
    if (!level) continue;
    const s = words[word] || (words[word] = newWord()), before = s.box >= LEARNED_BOX;
    step(s, a);
    const key = `${a.skill}-${level.level}`;
    learned[key] = (learned[key] || 0) + (s.box >= LEARNED_BOX) - before; // a word that slips counts again once it's back
    if (learned[key] >= Math.ceil(level.words.length * MOST)) add(key, 'skill-mastered', `${SUBJECT[a.skill][0]} level ${level.level} learned: ${level.name}`, a.at);
  }

  for (const { at } of [...attempts, ...lessons.filter((l) => l.part === 'sort')].sort((x, y) => x.at - y.at)) {
    const d = new Date(at), day = dayOf(d), week = dayOf(sunday(d));
    answers[day] = (answers[day] || 0) + 1;
    if (answers[day] === ANSWERS) days[week] = (days[week] || 0) + 1;
    if (days[week] === DAYS) add(`week-${week}`, 'week-complete', 'A full week of practice', at);
  }
  return [...found.values()].sort((x, y) => x.at - y.at);
}

// The same, with when each was sent. The id is the child's, not the player's, so removing a player
// and starting again can't earn anything twice.
export function milestonesOf(store, student) {
  if (!student.familyId) return [];
  const mine = `${student.familyId}:word-lab:`, sent = new Map(store.milestones(student.id).filter((m) => m.id.startsWith(mine)).map((m) => [m.id, m]));
  const now = reached({ attempts: store.attempts(student.id), lessons: store.lessons(student.id) }).map(({ key, ...m }) => ({ id: mine + key, ...m, sent: sent.get(mine + key)?.at || null }));
  // A level can get new words after it was learned. What was sent stays on the list.
  const before = [...sent.values()].filter((m) => !now.some((x) => x.id === m.id)).map((m) => ({ id: m.id, kind: m.kind, title: m.title, at: m.reached, sent: m.at }));
  return [...before, ...now].sort((x, y) => x.at - y.at);
}

// `hub` is FamilyOS's address and `key` the one it made for Word Lab.
export function milestoneSender({ key, hub, students, fetcher = fetch, now = Date.now, log = console }) {
  const store = studentStore(students, now);
  let running = null, trouble = '';

  async function post(kid, m) {
    const r = await fetcher(`${hub}/api/learning/${kid}/milestones`, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10_000),
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      // "app": Word Lab says it was reached, and a parent decides. Never "parent", which would pay at once.
      body: JSON.stringify({ milestoneId: m.id, kind: m.kind, title: m.title, approvedBy: 'app', at: new Date(m.at).toISOString() }),
    });
    const answer = await r.json().catch(() => null);
    if (!r.ok || answer?.ok !== true) throw new Error(`it answered ${r.status}${typeof answer?.error === 'string' ? ` (${answer.error.slice(0, 120)})` : ''}`);
  }

  async function pass() {
    const problems = [];
    for (const s of store.list().filter((x) => x.familyId && x.settings.milestones)) {
      try {
        for (const m of milestonesOf(store, s).filter((x) => !x.sent)) {
          await post(s.familyId, m);
          store.tookMilestone(s.id, { id: m.id, kind: m.kind, title: m.title, reached: m.at });
          log.log(`[milestones] FamilyOS has ${m.id}`);
        }
      } catch (e) { problems.push(e.message); } // what's left waits for the next time
    }
    const last = trouble;
    trouble = problems.join('; ');
    if (trouble && trouble !== last) log.error('[milestones] waiting, FamilyOS didn’t take one:', trouble); // once, not every five minutes
  }
  // One at a time: a slow answer never overlaps the next go. Never throws.
  const send = () => (running ||= pass().catch((e) => log.error('[milestones] error:', e.message)).finally(() => { running = null; }));
  return {
    send,
    start(first = 60_000, every = 5 * 60_000) { setTimeout(send, first).unref(); setInterval(send, every).unref(); },
  };
}
