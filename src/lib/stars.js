/* stars.js — the review schedule and the stars, worked out from saved answers. Used by the
   browser (through students.js) and by the server, which checks the balance before anything
   is bought. Plain functions: no `window` here. Rules: docs/specs/student-profiles.md (review),
   comic-look.md (earning), star-shop.md (spending). */

const DAY = 86400000;
export const INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];
export const LEARNED_BOX = 4;
export const STARS = { first: 3, helped: 1, learned: 5 };

export const succeeded = (a) => a.outcome === 'correct' || a.outcome === 'close';
export const clean = (a) => succeeded(a) && !a.misses && !a.hinted;

export const newWord = () => ({ box: 0, dueAt: 0, seen: 0, clean: 0, trouble: 0, lastAt: 0 });
// Move one word's record forward by one attempt.
export function step(s, a) {
  if (clean(a)) {
    s.clean++;
    // Early practice never promotes: only a word that was due can move up.
    if (s.seen === 0 || a.at >= s.dueAt) {
      s.box = s.seen === 0 ? 2 : Math.min(s.box + 1, INTERVAL_DAYS.length - 1);
      s.dueAt = a.at + INTERVAL_DAYS[s.box] * DAY;
    }
  } else {
    s.trouble++;
    s.box = succeeded(a) ? 1 : 0;
    s.dueAt = a.at + INTERVAL_DAYS[s.box] * DAY;
  }
  s.seen++;
  s.lastAt = a.at;
  return s;
}

// Stars earned. Always worked out from the saved answers, never stored, so the total can't
// drift from what the child did. A word (or a math fact) pays once a day per skill, so there
// is nothing to gain by replaying it, and a wrong answer never takes stars away.
export function score(attempts) {
  const states = {}, paid = new Set(), won = new Map(), learned = [];
  let stars = 0, last = 0;
  for (const a of attempts) {
    const key = `${a.skill} ${a.word}`;
    const s = states[key] || (states[key] = newWord());
    const due = s.seen === 0 || a.at >= s.dueAt;
    step(s, a);
    last = 0;
    if (succeeded(a)) {
      const today = `${key} ${new Date(a.at).toDateString()}`;
      if (!paid.has(today)) last = clean(a) && due ? STARS.first : STARS.helped;
      if (s.box >= LEARNED_BOX && !s.learned) { s.learned = true; last += STARS.learned; learned.push({ word: a.word, skill: a.skill, at: a.at }); }
      paid.add(today);
      if (a.skill !== 'math') { won.delete(a.word); won.set(a.word, a.at); } // the word collection, newest last
    }
    stars += last;
  }
  return { stars, last, words: [...won.keys()], learned };
}

export const spent = (purchases) => purchases.reduce((n, p) => n + p.cost, 0);
