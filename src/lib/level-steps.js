/* level-steps.js — each level in steps of about 16 words or questions, so there is a finish line every
   few weeks instead of every few months. A step is learned once most of it is, at the same moment, and
   stays learned. Plain functions, no `window`: the browser shows the steps, and the server tells
   FamilyOS about them (server/milestones.js). See docs/specs/level-steps.md. */
import { LEARNED_BOX, newWord, step } from './stars.js';

const SIZE = 16;
export const MOST = 0.8; // of a step. Not all of it: words slip and come back
export const needed = (words) => Math.ceil(words.length * MOST);

// `words` are in teaching order, and stay in it. Each `kind` (a math game) is spread over the steps.
export function inSteps(words, kind = () => '') {
  const n = Math.max(1, Math.round(words.length / SIZE)), steps = Array.from({ length: n }, () => []), kinds = {};
  for (const w of words) (kinds[kind(w)] ||= []).push(w);
  for (const list of Object.values(kinds)) list.forEach((w, i) => steps[Math.floor((i * n) / list.length)].push(w));
  return steps;
}

const places = new WeakMap(); // a bank's words → where each one is
function placesIn(bank) {
  if (!places.has(bank)) places.set(bank, new Map(bank.levels.flatMap((l) => l.steps.flatMap((words, i) => words.map((w) => [w.word, { level: l.level, name: l.name, step: i + 1, of: l.steps.length, need: needed(words) }])))));
  return places.get(bank);
}

// Every step learned so far, in the order it happened: [{ key, skill, level, name, step, of, at }].
// `bankOf` gives a skill's words or questions. Ones in no level (a lesson's, a school book's) count for nothing here.
export function stepsLearned(attempts, bankOf) {
  const words = {}, learned = {}, found = new Map();
  for (const a of attempts) {
    const place = bankOf(a.skill) && placesIn(bankOf(a.skill)).get(a.word);
    if (!place) continue;
    const word = `${a.skill} ${a.word}`, s = words[word] || (words[word] = newWord()), before = s.box >= LEARNED_BOX;
    step(s, a);
    const { need, ...where } = place, key = `${a.skill}-${where.level}-${where.step}`;
    learned[key] = (learned[key] || 0) + (s.box >= LEARNED_BOX) - before; // a word that slips counts again once it's back
    if (learned[key] >= need && !found.has(key)) found.set(key, { key, skill: a.skill, ...where, at: a.at });
  }
  return [...found.values()];
}
