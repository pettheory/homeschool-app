import { describe, it, expect } from 'vitest';
import '../src/lib/words.js';
import '../src/lib/math.js';
import '../src/lib/students.js';

const S = window.Students;
const DAY = 86400000;
const T0 = Date.UTC(2026, 0, 5);
const at = (day, word, outcome = 'correct', extra = {}) => ({ at: T0 + day * DAY, word, skill: 'spelling', outcome, misses: 0, hinted: false, ...extra });
const box = (...attempts) => S.wordStates(attempts, 'spelling')[attempts[0].word].box;
const student = { levels: { reading: 5, spelling: 2 } };

describe('starting levels', () => {
  it('guesses from age, with spelling and math a level below reading', () => {
    expect(S.suggestLevels(5)).toEqual({ reading: 1, spelling: 1, math: 1 });
    expect(S.suggestLevels(9)).toEqual({ reading: 5, spelling: 4, math: 4 });
    expect(S.suggestLevels(16)).toEqual({ reading: 6, spelling: 5, math: 5 });
  });
});

describe('review schedule', () => {
  it('starts a cleanly known word at box 2 and climbs only when due', () => {
    expect(box(at(0, 'fish'))).toBe(2);
    expect(box(at(0, 'fish'), at(3, 'fish'))).toBe(3);
    expect(box(at(0, 'fish'), at(3, 'fish'), at(10, 'fish'))).toBe(S.LEARNED_BOX);
  });
  it('replaying the same day cannot fake mastery', () => {
    expect(box(at(0, 'fish'), at(0.01, 'fish'), at(0.02, 'fish'), at(0.03, 'fish'))).toBe(2);
  });
  it('a miss, a hint, or a wrong answer brings the word back soon', () => {
    expect(box(at(0, 'fish'), at(3, 'fish', 'correct', { misses: 1 }))).toBe(1);
    expect(box(at(0, 'fish'), at(3, 'fish', 'correct', { hinted: true }))).toBe(1);
    expect(box(at(0, 'fish'), at(3, 'fish', 'incorrect'))).toBe(0);
  });
  it('keeps reading and spelling separate', () => {
    expect(S.wordStates([at(0, 'fish')], 'reading')).toEqual({});
  });
});

describe('building a round', () => {
  const round = (o) => S.buildRound({ student, attempts: [], mode: 'mixed', length: 6, now: T0, ...o });
  it('draws each skill from its own level, alternating', () => {
    const q = round();
    expect(q.map((x) => x.mode)).toEqual(['reading', 'spelling', 'reading', 'spelling', 'reading', 'spelling']);
    expect(q.every((x) => x.data.level === (x.mode === 'reading' ? 5 : 2))).toBe(true);
  });
  it('puts missed words first but still leaves room for new ones', () => {
    const missed = ['fish', 'ship', 'frog', 'duck', 'milk', 'tree'].map((w) => at(0, w, 'incorrect'));
    const words = round({ mode: 'spelling', length: 5, attempts: missed, now: T0 + DAY }).map((x) => x.data.word);
    expect(words.filter((w) => missed.some((m) => m.word === w))).toHaveLength(3);
    expect(words.slice(0, 3).every((w) => missed.some((m) => m.word === w))).toBe(true);
  });
  it('brings the theme’s words forward, but only new ones, after reviews and at the right level', () => {
    const first = ['moon', 'snow', 'planet', 'fish'], missed = [at(0, 'duck', 'incorrect'), at(0, 'fish', 'incorrect')];
    const words = round({ mode: 'spelling', length: 5, attempts: missed, now: T0 + DAY, first }).map((x) => x.data.word);
    expect(words.slice(0, 4).sort()).toEqual(['duck', 'fish', 'moon', 'snow']);
    expect(words).not.toContain('planet'); // that's two levels up
    expect(words.slice(2, 4)).toEqual(['moon', 'snow']);
  });
  it('never asks a child to spell a word they just read in the same round', () => {
    const same = { levels: { reading: 4, spelling: 4 } };
    for (let n = 3; n <= 12; n++) {
      const words = round({ student: same, length: n }).map((x) => x.data.word);
      expect(words).toHaveLength(n);
      expect(new Set(words).size).toBe(n);
    }
  });
  it('shares a mixed-up round between all three subjects', () => {
    const three = { levels: { reading: 5, spelling: 2, math: 4 } };
    for (let n = 3; n <= 12; n++) {
      const q = round({ student: three, mode: 'all', length: n });
      expect(q).toHaveLength(n);
      expect(new Set(q.map((x) => `${x.mode} ${x.data.word}`)).size).toBe(n);
      expect(q.slice(0, 3).map((x) => x.mode)).toEqual(['reading', 'spelling', 'math']);
    }
  });
  it('mixes the math games, and a round of one game is only that game', () => {
    const six = round({ student: { levels: { math: 3 } }, mode: 'math', length: 6 });
    expect(six.map((x) => x.data.game).sort()).toEqual(['frog', 'frog', 'shop', 'shop', 'tray', 'tray']);
    for (const game of ['tray', 'frog', 'shop']) {
      const q = round({ student: { levels: { math: 1 } }, mode: game, length: 12 });
      expect(q).toHaveLength(12);
      expect(new Set(q.map((x) => x.data.word)).size).toBe(12);
      expect(q.every((x) => x.mode === 'math' && x.data.game === game)).toBe(true);
    }
  });
  it('starts with the math game they have played least', () => {
    const attempts = ['6x15', '47+28'].map((w) => at(0, w, 'correct', { skill: 'math' }));
    expect(round({ student: { levels: { math: 4 } }, mode: 'math', length: 3, attempts })[0].data.game).toBe('shop');
  });
  it('still fills a round when every word at the level is known and not due', () => {
    const known = window.WORDS.level(2).words.map((w) => at(0, w.word));
    expect(round({ mode: 'spelling', length: 8, attempts: known, now: T0 + 1000 })).toHaveLength(8);
  });
});

describe('progress summary', () => {
  it('suggests the next level only once most words are solid', () => {
    const words = window.WORDS.level(2).words;
    const solid = (n) => words.slice(0, n).flatMap((w) => [at(0, w.word), at(3, w.word)]);
    const sum = (attempts) => S.summarize({ student, attempts, skill: 'spelling', now: T0 + 4 * DAY });
    expect(sum(solid(6)).readyForNext).toBe(false);
    expect(sum(solid(words.length)).readyForNext).toBe(true);
  });
  it('or once enough words are solid and nearly everything is right first time', () => {
    const words = window.WORDS.level(2).words, solid = (n) => words.slice(0, n).flatMap((w) => [at(0, w.word), at(3, w.word)]);
    const ready = (attempts) => S.summarize({ student, attempts, skill: 'spelling', now: T0 + 5 * DAY }).readyForNext, hard = words.slice(20, 26).map((w) => at(4, w.word, 'correct', { misses: 2 }));
    expect(ready(solid(12))).toBe(false);
    expect(ready(solid(20))).toBe(true);
    expect(ready([...solid(20), ...hard])).toBe(false); // the new ones are still hard work
  });
  it('lists trouble words and forgets them once they are solid', () => {
    const miss = at(0, 'duck', 'incorrect');
    const sum = (attempts) => S.summarize({ student, attempts, skill: 'spelling', now: T0 + 60 * DAY }).trouble.map((t) => t.word);
    expect(sum([miss])).toEqual(['duck']);
    expect(sum([miss, at(1, 'duck'), at(2, 'duck'), at(5, 'duck')])).toEqual([]);
  });
});

describe('stars', () => {
  const stars = (...a) => S.score(a).stars;
  it('pays most for right first time, less with help, nothing for a miss', () => {
    expect(stars(at(0, 'fish'))).toBe(3);
    expect(stars(at(0, 'fish', 'close'))).toBe(3);
    expect(stars(at(0, 'fish', 'correct', { hinted: true }))).toBe(1);
    expect(stars(at(0, 'fish', 'correct', { misses: 2 }))).toBe(1);
    expect(stars(at(0, 'fish', 'incorrect'))).toBe(0);
  });
  it('pays a word once a day, so replaying earns nothing', () => {
    expect(stars(at(0, 'fish'), at(0.01, 'fish'), at(0.02, 'fish'))).toBe(3);
  });
  it('pays a bonus once, when the word is learned', () => {
    const learned = [at(0, 'fish'), at(3, 'fish'), at(10, 'fish')];
    expect(S.score(learned)).toMatchObject({ stars: 3 * 3 + 5, last: 8 });
    expect(S.score([...learned, at(24, 'fish')]).last).toBe(3);
  });
  it('never takes stars away', () => {
    let before = 0;
    const list = [];
    for (let d = 0; d < 40; d++) { list.push(at(d, d % 2 ? 'fish' : 'ship', d % 3 ? 'correct' : 'incorrect')); const n = S.score(list).stars; expect(n).toBeGreaterThanOrEqual(before); before = n; }
  });
  it('collects each word once, newest last', () => {
    expect(S.score([at(0, 'fish'), at(1, 'ship'), at(2, 'fish'), at(3, 'duck', 'incorrect')]).words).toEqual(['ship', 'fish']);
  });
  it('pays for math the same way, but keeps it out of the word collection', () => {
    expect(S.score([at(0, '6x15', 'correct', { skill: 'math' }), at(0, 'fish')])).toMatchObject({ stars: 6, words: ['fish'] });
  });
  it('gives answers saved before the shop and math exactly the stars they had', () => {
    const old = [at(0, 'fish'), at(0, 'ship', 'close', { skill: 'reading' }), at(0, 'frog', 'correct', { misses: 2 }), at(1, 'duck', 'incorrect'), at(3, 'fish'), at(10, 'fish')];
    expect(S.score(old)).toMatchObject({ stars: 3 + 3 + 1 + 0 + 3 + 3 + 5, words: ['ship', 'frog', 'fish'] });
  });
  it('has room for four', () => { expect(S.MAX_STUDENTS).toBe(4); });
});
