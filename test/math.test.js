import { describe, it, expect } from 'vitest';
import '../src/lib/words.js';
import '../src/lib/math.js';
import '../src/lib/students.js';
import '../src/lib/word-art.js';
import { cleanAttempt, startMath } from '../server/student-store.js';

const M = window.MATH;
const all = M.levels.flatMap((l) => l.words);
const sum = (list) => list.reduce((n, x) => n + x, 0);

describe('the questions', () => {
  it('there are enough for a round of each game at every level, and none twice', () => {
    for (const l of M.levels) for (const { id } of M.GAMES) expect(l.words.filter((w) => w.game === id).length).toBeGreaterThanOrEqual(10);
    expect(new Set(all.map((q) => q.word)).size).toBe(all.length);
  });
  it('every answer is right, worked out a second way', () => {
    for (const q of all) {
      if (q.game === 'tray') expect(sum(Array(q.a).fill(q.b))).toBe(q.answer);
      if (q.game === 'frog') expect(q.answer - q.sign * q.b).toBe(q.a);
      if (q.game === 'shop') expect((q.price + q.answer) / 100).toBeCloseTo(Number(q.word.split('-')[0]), 5);
      expect(Number.isInteger(q.answer) && q.answer > 0).toBe(true);
    }
  });
  it('the server saves every one of them, and it reads back the same', () => {
    for (const q of all) {
      const saved = cleanAttempt({ word: q.word, skill: 'math', outcome: 'correct' }).word;
      expect(M.find(saved)).toMatchObject({ label: q.label, answer: q.answer, game: q.game });
    }
  });
  it('turns away what isn’t a question', () => {
    for (const bad of ['', 'fish', '6x', '0x5', '3-9', '1.00-5.00', '6x15x2', null]) expect(M.find(bad)).toBeNull();
  });
  it('every one has a drawing', () => { for (const q of all) expect(window.WordArt.pic(q.art)).toHaveLength(2); });
  it('a student from before math starts where a new one of that age would', () => {
    for (const age of [null, 3, 5, 7, 9, 10, 11, 14, 18]) expect(startMath(age)).toBe(window.Students.suggestLevels(age).math);
  });
  it('the question never gives the answer away', () => {
    for (const q of all.filter((x) => x.game !== 'tray')) expect(M.numbers(M.opening(q).replace(/[$¢.]/g, ' '))).not.toContain(q.answer === q.a || q.answer === q.b || q.game === 'shop' ? -1 : q.answer);
  });
});

describe('working it out', () => {
  it('cuts a tray at the easiest place', () => { expect([15, 13, 9, 5, 2].map(M.bestCut)).toEqual([10, 10, 5, 2, 1]); });
  it('jumps add up', () => { for (let n = 1; n < 400; n++) expect(sum(M.jumps(n))).toBe(n); expect(M.jumps(28)).toEqual([10, 10, 5, 1, 1, 1]); });
  it('the till can always give the change, counting up from the price', () => {
    for (const q of all.filter((x) => x.game === 'shop')) {
      const coins = M.countUp(q);
      expect(sum(coins)).toBe(q.answer);
      expect(coins.length).toBeLessThanOrEqual(10); // more would take too long to say or tap
      expect(coins.every((c) => M.till(q).includes(c))).toBe(true);
      expect(coins).toEqual([...coins].sort((a, b) => a - b));
    }
    expect(M.coinWords(M.countUp(M.find('5.00-3.35')))).toBe('a nickel, a dime, 2 quarters and a dollar');
  });
  it('is said the way people say it', () => {
    expect(M.aloud(M.opening(M.find('6x15')))).toMatch(/^What’s 6 times 15\?/);
    expect(M.aloud(M.opening(M.find('52-17')))).toMatch(/52 take away 17/);
    expect(M.aloud(M.opening(M.find('0.10-0.02')))).toMatch(/costs 2 cents.*gave you 10 cents/);
  });
});

describe('listening', () => {
  it.each([['ninety', 90], ['90', 90], ['one hundred and twenty five', 125], ['one twenty five', 125], ['a hundred', 100], ['two hundred five', 205], ['1,000', 1000], ['forty two', 42], ['forty-two', 42], ['um it’s seven', 7], ['six times fifteen is ninety', 90], ['ate', 8], ['for', 4]])('“%s” is %i', (text, n) => {
    expect(M.hear(text, -1)).toEqual({ number: n });
  });
  it('hears no number in words', () => { expect(M.hear('I don’t know', 90)).toEqual({}); expect(M.hear('', 90)).toEqual({}); });
  it('asks when the number sounds like the right one, and never says which is right', () => {
    expect(M.hear('nineteen', 90)).toEqual({ choices: [19, 90] });
    expect(M.hear('ninety', 19)).toEqual({ choices: [19, 90] });
    expect(M.hear('one fifteen', 150)).toEqual({ choices: [115, 150] });
  });
  it('writes down any other number just as it was said, right or wrong', () => {
    expect(M.hear('nineteen', 85)).toEqual({ number: 19 });
    expect(M.hear('eighty nine', 90)).toEqual({ number: 89 });
  });
  it('twins go both ways', () => { for (let n = 0; n < 400; n++) { const t = M.twin(n); if (t !== null) expect(M.twin(t)).toBe(n); } });
  it('hears jumps, forward unless they say back', () => {
    expect(M.hearJumps('ten', 1)).toEqual([10]);
    expect(M.hearJumps('ten', -1)).toEqual([-10]);
    expect(M.hearJumps('go back five', 1)).toEqual([-5]);
    expect(M.hearJumps('ten and ten and five', 1)).toEqual([10, 10, 5]);
  });
  it('hears coins', () => {
    const till = [100, 25, 10, 5, 1];
    expect(M.hearCoins('two quarters and a dime', till)).toEqual([25, 25, 10]);
    expect(M.hearCoins('ten cents', till)).toEqual([10]);
    expect(M.hearCoins('$1', till)).toEqual([100]);
    expect(M.hearCoins('a banana', till)).toEqual([]);
  });
});
