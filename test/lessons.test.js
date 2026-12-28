import { describe, it, expect } from 'vitest';
import '../src/lib/phonetics.js';
import '../src/lib/words.js';
import '../src/lib/math.js';
import '../src/lib/students.js';
import '../src/lib/records.js';
import { LESSONS as L } from '../src/lib/lessons.js';

const W = window.WORDS, S = window.Students, DAY = 86400000, T0 = new Date(2026, 0, 5, 10).getTime();
const double = L.find('double');
const spelled = (day, word, more = {}) => ({ at: T0 + day * DAY, word, skill: 'spelling', outcome: 'correct', misses: 0, hinted: false, ...more });

describe('the words of a lesson', () => {
  const every = L.all.flatMap((l) => [...l.two.map((w) => [w, true]), ...l.one.map((w) => [w, false])]);
  it.each(every)('%s is complete, and shows the rule', (word, two) => {
    const w = W.find(word), at = L.look(w);
    expect(w.syllables.join('')).toBe(word);
    expect(w.emoji && w.tip).toBeTruthy();
    expect(w.sentence.match(new RegExp(`\\b${word}\\b`, 'gi'))).toHaveLength(1);
    expect(at.two).toBe(two);
    expect('AEIOU').toContain(at.sound);
    expect('AEIOU').not.toContain(at.letter);
    expect(at.before + at.letter.toLowerCase().repeat(two ? 2 : 1) + at.after).toBe(word);
    expect(w.tip.toLowerCase()).not.toContain(word);
  });
  it('are in no level, so they only come up once a child has spelled them', () => {
    const levels = new Set(W.levels.flatMap((l) => l.words).map((w) => w.word));
    expect(levels.has('kitten')).toBe(false);
    const student = { levels: { reading: 3, spelling: 3, math: 3 } }, round = (attempts) => S.buildRound({ student, attempts, mode: 'spelling', length: 6, now: T0 + 9 * DAY }).map((q) => q.data.word);
    expect(round([])).not.toContain('kitten');
    expect(round([spelled(0, 'kitten', { misses: 1 })])).toContain('kitten');
  });
  it('the pages show what they talk about', () => {
    for (const p of double.pages) for (const w of p.words) { expect(p.says.toLowerCase()).toMatch(p.words.length > 1 && w.mark === 'both' && !/dinner/.test(p.says) ? /rule/ : new RegExp(w.word)); expect(w.emoji).toBeTruthy(); }
    const [dinner, diner] = double.pages[4].words, [lemon] = double.pages[5].words;
    expect([dinner.two, dinner.long, diner.two, diner.long, diner.letter]).toEqual([true, false, false, true, 'N']);
    expect([lemon.two, lemon.long, lemon.sound, lemon.letter]).toEqual([false, false, 'E', 'M']); // the one that breaks the rule
  });
});

describe('what Bolt says', () => {
  const rabbit = W.find('rabbit'), paper = W.find('paper');
  it('asks, says why, and never gives the answer away after a miss', () => {
    expect(L.lines.ask(rabbit).text).toBe('One B, or two?');
    expect(L.lines.yes(rabbit).text).toBe('Yes! The A is short, so two B’s.');
    expect(L.lines.yes(paper).text).toBe('Yes! The A says its name, so just one P.');
    expect(L.lines.notYet(rabbit)).toEqual({ text: 'Not yet. The A is short, like in cat.', aloud: 'Not yet. Listen: rabbit. <break time="0.6s" /> The A is short, like in cat.' });
    for (const w of [...double.two, ...double.one].map(W.find)) for (const line of [L.lines.notYet(w), L.lines.nearly(w)]) expect(line.text).not.toMatch(/\b(one|two|double)\b/i);
  });
  it('says which vowel, when a word has it twice', () => {
    expect(L.lines.yes(W.find('robot')).text).toBe('Yes! The first O says its name, so just one B.');
    expect(L.lines.nearly(rabbit).text).toBe('So close! Listen to the A. Is it short, or does it say its name?');
  });
  it('asks if the mic heard right', () => {
    expect(L.lines.heard(rabbit, 'RABIT').text).toBe('I heard just one B. Press Done again if that’s right.');
    expect(L.lines.heard(paper, 'PAPPER').text).toBe('I heard two P’s. Press Done again if that’s right.');
  });
});

describe('hearing one or two', () => {
  it.each([['two', 2], ['Two.', 2], ['to', 2], ['2', 2], ['T T', 2], ['pp', 2], ['one', 1], ['just one', 1], ['1', 1], ['won', 1], ['one or two', null], ['tea', null], ['', null], ['rabbit', null]])('%j', (text, n) => { expect(L.hearCount(text)).toBe(n); });
});

describe('spotting a mistake the lesson explains', () => {
  it.each([['rabbit', 'RABIT'], ['rabbit', 'rabitt'], ['paper', 'papper'], ['happy', 'hapy'], ['butterfly', 'buterfly'], ['apple', 'aple']])('%s as %s', (word, typed) => { expect(L.slip(word, typed)).toBe(double); });
  it.each([['rabbit', 'rabbit'], ['rabbit', 'robbit'], ['rabbit', 'rabbitt'], ['rabbit', 'ra_bit'], ['happy', 'hapi'], ['necessary', 'necesary'], ['fish', 'fishh'], ['rabbit', '']])('but not %s as %j', (word, typed) => { expect(L.slip(word, typed)).toBeNull(); });
});

describe('the exercise', () => {
  const words = (qs, mode) => qs.filter((q) => q.mode === mode).map((q) => q.data.word), twos = (list) => list.filter((w) => double.two.includes(w)).length;
  it('is four words to sort, then four others to spell, half of each kind', () => {
    for (let i = 0; i < 30; i++) {
      const qs = S.buildRound({ student: {}, attempts: [], mode: 'lesson:double', length: 6, now: T0 });
      expect(qs.map((q) => q.mode)).toEqual([...Array(4).fill('sort'), ...Array(4).fill('spelling')]);
      expect(new Set(qs.map((q) => q.data.word)).size).toBe(8);
      expect([twos(words(qs, 'sort')), twos(words(qs, 'spelling'))]).toEqual([2, 2]);
    }
  });
  it('spells what went wrong or is due first, then what is new', () => {
    const attempts = [spelled(0, 'rabbit', { misses: 2 }), spelled(0, 'tiger', { outcome: 'incorrect' }), spelled(4, 'kitten')];
    for (let i = 0; i < 30; i++) {
      const got = words(L.practice({ id: 'double', attempts, now: T0 + 5 * DAY }), 'spelling');
      expect(got).toEqual(expect.arrayContaining(['rabbit', 'tiger']));
      expect(got).not.toContain('kitten');
    }
  });
});

describe('pointing back at the lesson', () => {
  const state = (attempts, done = []) => L.progress({ attempts, done })[0];
  it('after two mistakes of its kind, and not for other mistakes', () => {
    expect(state([]).suggested).toBe(false);
    expect(state([spelled(0, 'rabbit', { slip: 'double' })]).suggested).toBe(false);
    expect(state([spelled(0, 'rabbit', { slip: 'double' }), spelled(1, 'paper', { outcome: 'incorrect' })]).suggested).toBe(true);
    expect(state([spelled(0, 'rabbit', { misses: 3 }), spelled(1, 'paper', { misses: 1 })]).suggested).toBe(false); // some other letter
    expect(state([spelled(0, 'fish', { outcome: 'incorrect' }), spelled(1, 'night', { outcome: 'incorrect' })]).suggested).toBe(false);
  });
  it('until it has been taken, or things go better', () => {
    const bad = [spelled(0, 'rabbit', { slip: 'double' }), spelled(1, 'happy', { slip: 'double' })];
    expect(L.suggested({ attempts: bad, done: [] })).toBe(double);
    expect(L.suggested({ attempts: bad, done: [{ at: T0 + 2 * DAY, lesson: 'double', part: 'sort', word: 'kitten', misses: 0 }] })).toBe(double);
    const taken = [{ at: T0 + 2 * DAY, lesson: 'double', part: 'lesson' }];
    expect(state(bad, taken)).toMatchObject({ taken: T0 + 2 * DAY, practised: null, suggested: false });
    expect(state([...bad, spelled(3, 'rabbit', { slip: 'double' }), spelled(4, 'happy', { slip: 'double' })], taken).suggested).toBe(true);
    expect(state([...bad, ...['rabbit', 'happy', 'apple', 'paper', 'kitten'].map((w, i) => spelled(i + 5, w))]).suggested).toBe(false);
  });
  it('at the end of a round, only for a round it would have helped', () => {
    const r = (word, more) => ({ word, skill: 'spelling', outcome: 'correct', misses: 0, ...more });
    expect(L.afterRound([r('rabbit'), r('fish', { misses: 2 })])).toBeNull();
    expect(L.afterRound([r('rabbit', { misses: 1, slip: 'double' })])).toBe(double);
    expect(L.afterRound([r('kitten', { sort: true, misses: 1 })])).toBe(double);
    expect(L.afterRound([{ word: 'rabbit', skill: 'reading', outcome: 'incorrect', misses: 1 }])).toBeNull();
  });
});

describe('the record', () => {
  it('shows lessons and sorted words on their day, apart from the answers', () => {
    const [row] = window.Records.days({ attempts: [], time: [], lessons: [{ at: T0, lesson: 'double', part: 'lesson' }, { at: T0, lesson: 'double', part: 'lesson' }, { at: T0, lesson: 'double', part: 'sort', word: 'kitten', misses: 0 }] });
    expect(row).toMatchObject({ lessons: ['Double letters'], sorted: 1, answers: { reading: 0, spelling: 0, math: 0 } });
    expect(window.Records.totals([row]).days).toBe(1);
    expect(window.Records.daysFile('A', [row]).split('\r\n').map((l) => l.split(',').slice(-2))).toEqual([['Lessons', 'Words sorted in lesson exercises'], ['Double letters', '1']]);
  });
  it('and a mistake of its kind earns what any helped answer does', () => { expect(S.score([spelled(0, 'rabbit', { misses: 1, slip: 'double' })]).stars).toBe(S.STARS.helped); });
});
