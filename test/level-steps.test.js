import { describe, it, expect } from 'vitest';
import '../src/lib/words.js';
import '../src/lib/math.js';
import '../src/lib/students.js';

const S = window.Students, DAY = 86400000, T0 = Date.UTC(2027, 0, 4, 15);
const at = (day, skill, word, more = {}) => ({ at: T0 + day * DAY, skill, word, outcome: 'correct', misses: 0, hinted: false, ...more });
const learn = (skill, words, from = 0) => [0, 3, 10].flatMap((d) => words.map((w) => at(from + d, skill, w.word))); // right at each review: learned
const see = (skill, words, day = 0) => words.map((w) => at(day, skill, w.word));
const most = (words) => words.slice(0, Math.ceil(words.length * 0.8));

describe('the steps of a level', () => {
  it.each([...window.WORDS.levels.map((l) => ['words', l]), ...window.MATH.levels.map((l) => ['math', l])])('%s: all of it, in order, in steps of about 16', (_, l) => {
    expect(l.steps.flat().map((w) => w.word).sort()).toEqual(l.words.map((w) => w.word).sort());
    expect(l.steps.length).toBeGreaterThanOrEqual(3);
    for (const s of l.steps) { expect(s.length).toBeGreaterThanOrEqual(13); expect(s.length).toBeLessThanOrEqual(20); }
    const games = [...new Set(l.words.map((w) => w.game))], order = (list, g) => list.filter((w) => w.game === g).map((w) => w.word);
    for (const g of games) { expect(order(l.steps.flat(), g)).toEqual(order(l.words, g)); for (const s of l.steps) expect(order(s, g).length).toBeGreaterThan(0); } // some of every game in each
  });
});

describe('learning a step', () => {
  const level = window.WORDS.level(3), [one, two] = level.steps;
  it('takes 80% of it at the same moment, and then it stays learned', () => {
    expect(S.stepsLearned(learn('spelling', most(one).slice(1)))).toEqual([]);
    const done = learn('spelling', most(one)), slipped = [...done, ...one.map((w) => at(20, 'spelling', w.word, { outcome: 'incorrect' }))];
    expect(S.stepsLearned(done)).toEqual([{ key: 'spelling-3-1', skill: 'spelling', level: 3, name: 'Vowel teams', step: 1, of: 4, at: T0 + 10 * DAY }]);
    expect(S.stepsLearned(slipped)).toEqual(S.stepsLearned(done));
  });
  it('is for one subject, and lists steps as they happen', () => {
    const both = [...learn('spelling', two), ...learn('reading', one, 20)].sort((a, b) => a.at - b.at);
    expect(S.stepsLearned(both).map((s) => s.key)).toEqual(['spelling-3-2', 'reading-3-1']);
  });
  it('ignores words in no level', () => { expect(S.stepsLearned([at(0, 'spelling', 'jump'), at(0, 'spelling', 'zzz'), at(0, 'other', 'cat')])).toEqual([]); });
});

describe('the bars', () => {
  const level = window.WORDS.level(2), [one] = level.steps, bars = (attempts) => S.stepProgress({ attempts, skill: 'reading', level: 2 });
  it('fill a little with every word, and are only full once the step is learned', () => {
    expect(bars([]).map((b) => [b.full, b.done])).toEqual(level.steps.map(() => [0, false]));
    const [some] = bars(see('reading', one.slice(0, 4))), [more] = bars(see('reading', one)), [nearly] = bars(learn('reading', most(one).slice(1)).concat(see('reading', one.slice(-4)))), [all] = bars(learn('reading', one));
    expect([some.full > 0, more.full > some.full, nearly.full < 1, nearly.done, all.full, all.done, all.learned]).toEqual([true, true, true, false, 1, true, one.length]);
  });
  it('stay full when words slip', () => { expect(bars([...learn('reading', one), ...one.map((w) => at(20, 'reading', w.word, { outcome: 'incorrect' }))])[0]).toMatchObject({ full: 1, done: true, learned: 0 }); });
  it('are part of the progress summary', () => { expect(S.summarize({ student: { levels: { reading: 2 } }, attempts: learn('reading', one), skill: 'reading', now: T0 + 11 * DAY }).steps.map((s) => s.done)).toEqual([true, false, false, false]); });
});

describe('new words', () => {
  const round = (level, attempts, length = 4) => S.buildRound({ student: { levels: { reading: level, spelling: level, math: level } }, attempts, mode: 'spelling', length, now: T0 + 1000 }).map((q) => q.data.word);
  const [one, two] = window.WORDS.level(2).steps, names = (list) => list.map((w) => w.word);
  it('come a step at a time', () => { expect(round(2, see('spelling', one), 5)).toEqual(names(two.slice(0, 5))); });
  it('finish a step that moving up left half done, and then go on', () => {
    expect(round(3, see('spelling', [...one, ...two.slice(0, 13)]), 5)).toEqual(names([...two.slice(13), ...window.WORDS.level(3).steps[0]].slice(0, 5)));
  });
  it('but not one that was hardly begun', () => { expect(round(3, see('spelling', [...one, ...two.slice(0, 3)]))).toEqual(names(window.WORDS.level(3).steps[0].slice(0, 4))); });
});
