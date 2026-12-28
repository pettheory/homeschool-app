import { describe, it, expect } from 'vitest';
import '../src/lib/phonetics.js';
import '../src/lib/words.js';
import '../src/lib/letter-bank.js';

const LB = window.LetterBank;
const sorted = (a) => a.slice().sort().join('');
const typed = (word, source) => word.split('').reduce((e, l) => LB.push([], e, l, source), []);

it('is full when every box has a letter', () => {
  const e = { letter: 'A', source: 'voice' };
  expect([[e, e], [null, e, e], [e, e, e], [e, e, e, e]].map((list) => LB.isFull('CAT', list))).toEqual([false, false, true, true]);
});

describe('letter bank', () => {
  it.each(window.WORDS.levels.flatMap((l) => l.words).map((w) => w.word))('%s can always be spelled, with 3–5 decoys', (word) => {
    const bank = LB.buildBank(word).map((b) => b.letter);
    const letters = word.toUpperCase().split('');
    for (const l of new Set(letters)) expect(bank.filter((x) => x === l)).toHaveLength(letters.filter((x) => x === l).length);
    expect(bank.length - letters.length).toBeGreaterThanOrEqual(3);
    expect(bank.length - letters.length).toBeLessThanOrEqual(5);
  });
  it('gives "because" two E blocks, uses each once, and returns them on undo', () => {
    const bank = LB.buildBank('because');
    let e = LB.push(bank, [], 'e', 'hand');
    e = LB.push(bank, e, 'E', 'voice');
    expect(new Set(e.map((x) => x.block)).size).toBe(2);
    expect(LB.claim(bank, e, 'E')).toBeNull();
    expect(LB.claim(bank, e.slice(0, -1), 'E')).toBe(e[1].block);
    expect(sorted(bank.map((b) => b.letter)).includes('EE')).toBe(true);
  });
  it('ignores a second tap on a used block and anything that is not a letter', () => {
    const bank = LB.buildBank('cat');
    const e = LB.push(bank, [], bank[0].letter, 'hand', bank[0].id);
    expect(LB.push(bank, e, bank[0].letter, 'hand', bank[0].id)).toBe(e);
    expect(LB.push(bank, e, '4', 'hand')).toBe(e);
  });
});

describe('fixing one letter', () => {
  it('swaps in place, frees the old block and claims the new one', () => {
    const bank = LB.buildBank('bed');
    const wrong = 'PED'.split('').reduce((e, l) => LB.push(bank, e, l, 'hand'), []);
    const fixed = LB.replace(bank, wrong, 0, 'B', 'hand');
    expect(fixed.map((e) => e.letter).join('')).toBe('BED');
    expect(fixed[0].block).toBe(bank.find((b) => b.letter === 'B').id);
    expect(fixed.slice(1)).toEqual(wrong.slice(1));
    expect(LB.replace(bank, wrong, 0, 'E', 'hand', wrong[1].block)).toBe(wrong); // block in use elsewhere
  });
});

describe('sound-alike forgiveness depends on where the letter came from', () => {
  it('spoken P for B asks the child; tapped or typed P for B is a mistake', () => {
    expect(LB.grade('bed', typed('PED', 'voice'))).toMatchObject({ verdict: 'confirm', states: ['suspect', 'normal', 'normal'] });
    expect(LB.grade('bed', typed('PED', 'hand'))).toMatchObject({ verdict: 'incorrect', states: ['wrong', 'normal', 'normal'] });
  });
  it('one tapped slip is enough to skip the gate, even beside a spoken one', () => {
    const e = [{ letter: 'P', source: 'voice' }, { letter: 'E', source: 'voice' }, { letter: 'T', source: 'hand' }];
    expect(LB.grade('bed', e).verdict).toBe('incorrect');
  });
  it('correct is correct however it was entered', () => {
    for (const s of ['voice', 'hand', 'demo']) expect(LB.grade('bed', typed('BED', s)).verdict).toBe('correct');
  });
});

describe('taking a letter back', () => {
  it('leaves a gap where it was, which the next letter fills', () => {
    const e = typed('FISH', 'hand');
    const gap = LB.remove(e, 1);
    expect(gap.map((x) => x && x.letter)).toEqual(['F', null, 'S', 'H']);
    expect(LB.push([], gap, 'U', 'hand').map((x) => x.letter).join('')).toBe('FUSH');
    expect(LB.remove(e, 3)).toHaveLength(3);
    expect(LB.remove(LB.remove(e, 2), 3).map((x) => x.letter).join('')).toBe('FI');
    expect(LB.remove(gap, 1)).toBe(gap);
  });
  it('says which box to ask about and what it could have been', () => {
    expect(LB.grade('bed', typed('PED', 'voice')).suspects).toEqual([{ i: 0, target: 'B', heard: 'P' }]);
    expect(LB.grade('bed', typed('PED', 'hand')).suspects).toEqual([]);
  });
});

describe('when the mic missed the start of a word', () => {
  const B = window.LetterBank;
  const say = (word, letters, source = 'voice') => {
    const bank = B.buildBank(word, () => 0.5), T = word.toUpperCase();
    return [...letters.toUpperCase()].reduce((e, l) => B.missedStart(T, B.push(bank, e, l, source, undefined, T)), []).map((e) => (e ? e.letter : '_')).join('');
  };
  it('leaves the first box open, whenever the first letter comes', () => {
    expect(say('friend', 'riend')).toBe('_RIEND');
    expect(say('friend', 'riendf')).toBe('FRIEND');
    expect(say('friend', 'rif')).toBe('FRI');
    expect(say('friend', 'rifend')).toBe('FRIEND');
    expect(say('train', 'ain')).toBe('__AIN');
  });
  it('but not when the word could have started that way, or is just spelled wrong', () => {
    expect(say('eleven', 'ele')).toBe('ELE');
    expect(say('friend', 'frend')).toBe('FREND');
    expect(say('friend', 'rxend')).not.toMatch(/^_R?X/);
  });
  it('nor for letters a child tapped or typed', () => {
    expect(say('friend', 'riend', 'hand')).toBe('RIEND');
  });
});
