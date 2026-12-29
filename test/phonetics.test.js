import { describe, it, expect } from 'vitest';

// phonetics.js is an IIFE that attaches window.PHON (no exports) — import for side-effects.
import '../src/lib/phonetics.js';

const PHON = window.PHON;

describe('tolerance engine — letter confusion', () => {
  it('treats same-sound letters as confusable (B/P, B/D)', () => {
    expect(PHON.confusable('B', 'P')).toBe(true);
    expect(PHON.confusable('b', 'd')).toBe(true);
  });
  it('treats clearly different letters as NOT confusable (B/A, T/X)', () => {
    expect(PHON.confusable('B', 'A')).toBe(false);
    expect(PHON.confusable('T', 'X')).toBe(false);
  });
  it('lists confusion partners', () => {
    expect(PHON.partners('B')).toEqual(expect.arrayContaining(['P', 'D', 'E']));
  });
});

describe('tolerance engine — parseLetters', () => {
  it('parses spoken letters, words, and the "X for word" trick', () => {
    expect(PHON.parseLetters('B for ball, U, T')).toEqual(['B', 'U', 'T']);
    expect(PHON.parseLetters('double u, eye, ess')).toEqual(['W', 'I', 'S']);
  });
  it.each(['TR a i n', 'tr a i n', 'TRAIN', 'T-R-A-I-N', 't-r-a-i-n', 'TR for tree A I N', 'OK T R A I N', 'Mr T R A I N'])('takes apart letters written as one word: %s', (heard) => {
    expect(PHON.parseLetters(heard).join('')).toBe('TRAIN');
  });
  it('looks past the best guess for one that is only letters', () => {
    expect(PHON.lettersFrom(['Terrain', 'train', 't r a i n']).join('')).toBe('TRAIN');
    expect(PHON.lettersFrom(['r i e n d', 'are i e n d']).join('')).toBe('RIEND');
    expect(PHON.lettersFrom(['friend', 'a friend', 'the friend'])).toEqual([]);
    expect(PHON.lettersFrom(['laugh', 'enough'])).toEqual([]);
    expect(PHON.lettersFrom(['Mom, can I have a snack?'])).toEqual([]); // talking, not spelling
    expect(PHON.lettersFrom(['b for ball, e for egg, d for dog']).join('')).toBe('BED');
    expect(PHON.lettersFrom(['um, k']).join('')).toBe('K');
  });
  it.each(['train', 'Train', 'hmm', 'because', 'ok'])('but a word that was said is not spelling: %s', (heard) => {
    expect(PHON.parseLetters(heard)).toEqual([]);
  });
});

describe('tolerance engine — NATO phonetic alphabet', () => {
  it('parses a NATO word sequence into letters', () => {
    expect(PHON.parseLetters('alpha bravo charlie')).toEqual(['A', 'B', 'C']);
  });
  it('maps a single NATO word to its letter', () => {
    expect(PHON.spokenToLetter('zulu')).toBe('Z');
  });
  it('covers all 26 NATO words', () => {
    const words = [
      'alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot', 'golf', 'hotel',
      'india', 'juliett', 'kilo', 'lima', 'mike', 'november', 'oscar', 'papa',
      'quebec', 'romeo', 'sierra', 'tango', 'uniform', 'victor', 'whiskey',
      'x-ray', 'yankee', 'zulu',
    ];
    expect(words.map((w) => PHON.spokenToLetter(w)).join('')).toBe(
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    );
  });
  it('mixes NATO words with letter-names and the "X for word" trick', () => {
    expect(PHON.parseLetters('B for ball, charlie, dee')).toEqual(['B', 'C', 'D']);
  });
});

describe('tolerance engine — evalReading', () => {
  it('exact and homophone read as correct', () => {
    expect(PHON.evalReading('cat', 'cat').verdict).toBe('correct');
    expect(PHON.evalReading('night', 'knight').verdict).toBe('correct');
  });
  it('knows a number word when the recognizer writes digits', () => {
    expect(PHON.evalReading('three', '3').verdict).toBe('correct');
    expect(PHON.evalReading('eight', 'ate').verdict).toBe('correct');
    expect(PHON.evalReading('three', '10').verdict).not.toBe('correct');
    expect(PHON.evalReading('three', '300').verdict).toBe('unclear'); // not one of ours: listen again
  });
  it('silence / empty is unclear (never penalised)', () => {
    expect(PHON.evalReading('cat', '').verdict).toBe('unclear');
  });
  it('a plural/ending slip still counts as close', () => {
    expect(PHON.evalReading('cats', 'cat').verdict).toBe('close');
  });
  it('a clearly different word is incorrect', () => {
    expect(PHON.evalReading('cat', 'elephant').verdict).toBe('incorrect');
  });
});

describe('tolerance engine — evalSpelling', () => {
  it('exact letters are correct', () => {
    expect(PHON.evalSpelling('cat', ['C', 'A', 'T']).verdict).toBe('correct');
  });
  it('only sound-alike slips → confirm (benefit of the doubt)', () => {
    // T and D are both in the "ee" confusion set
    expect(PHON.evalSpelling('cat', ['C', 'A', 'D']).verdict).toBe('confirm');
  });
  it('a genuine wrong letter → incorrect', () => {
    // X is not confusable with T
    expect(PHON.evalSpelling('cat', ['C', 'A', 'X']).verdict).toBe('incorrect');
  });
  it('an empty attempt → incorrect', () => {
    expect(PHON.evalSpelling('cat', []).verdict).toBe('incorrect');
  });
});

describe('reading — homophones the recognizer may spell differently', () => {
  it.each([['red', 'read'], ['sun', 'son'], ['rain', 'reign'], ['beach', 'beech'], ['weather', 'whether'], ['light', 'lite'], ['too', 'to']])(
    '"%s" heard as "%s" is correct', (target, heard) => {
      expect(window.PHON.evalReading(target, heard, 0.9).verdict).toBe('correct');
      expect(window.PHON.evalReading(heard, target, 0.9).verdict).toBe('correct');
    });
});

describe('asking for help out loud', () => {
  it.each(['hint', 'Hint.', 'help', 'a clue', 'give me a hint', 'can I have a hint please', 'I need help', 'another hint'])('"%s" is asking', (said) => { expect(window.PHON.asksHelp(said)).toBe(true); });
  it.each(['', 'helping', 'H I N T', 'the hint of mint', 'he', 'I', 'can I have a snack'])('"%s" isn’t', (said) => { expect(window.PHON.asksHelp(said)).toBe(false); });
  it('and is never taken for letters', () => { for (const said of ['hint', 'help', 'give me a hint', 'can I have a clue please']) expect(window.PHON.lettersFrom([said])).toEqual([]); });
});
