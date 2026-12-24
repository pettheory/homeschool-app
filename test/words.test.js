import { describe, it, expect } from 'vitest';
import '../src/lib/words.js';
import '../src/lib/word-art.js';

const W = window.WORDS;
const all = W.levels.flatMap((l) => l.words);

describe('leveled words', () => {
  it('has six levels with enough words for several rounds', () => {
    expect(W.levels.map((l) => l.level)).toEqual([1, 2, 3, 4, 5, 6]);
    for (const l of W.levels) expect(l.words.length).toBeGreaterThanOrEqual(12);
  });
  it('never repeats a word', () => {
    expect(new Set(all.map((w) => w.word)).size).toBe(all.length);
  });
  it.each([...all, ...W.all().flatMap((l) => l.words)].map((w) => [w.word, w]))('%s is complete and consistent', (_, w) => {
    expect(w.syllables.join('')).toBe(w.word);
    expect(w.emoji && w.tip && w.sentence).toBeTruthy();
    expect(w.sentence.match(new RegExp(`\\b${w.word}\\b`, 'gi'))).toHaveLength(1);
  });
  it('blanks the answer out of the clue', () => {
    for (const w of all) {
      expect(W.blanked(w)).toContain('_____');
      expect(W.blanked(w).toLowerCase()).not.toMatch(new RegExp(`\\b${w.word}\\b`));
    }
  });
  it('guest lists keep the near-misses the stand-in answers need', () => {
    for (const w of W.all().flatMap((l) => l.words)) {
      expect(w.readWrong).toBeTruthy();
      if (w.word.length > 5) expect(w.readClose).toBeTruthy(); // short words have no near-miss that isn't another word
    }
  });
  it('a hint never gives the whole spelling away', () => {
    const letters = (s) => s.toLowerCase().replace(/[^a-z]/g, '');
    for (const w of [...all, ...W.all().flatMap((l) => l.words)]) {
      expect(letters(w.tip)).not.toContain(w.word);
      expect([...w.tip.matchAll(/“([^”]+)”/g)].map((m) => letters(m[1])).join('')).not.toBe(w.word);
    }
  });
  it('every drawing belongs to a word, and the picture list is exactly the drawn words', () => {
    expect(W.list('pictures').words.map((w) => w.word)).toEqual(window.WordArt.words);
    expect(window.WordArt.words).toHaveLength(20);
    for (const w of window.WordArt.words) { expect(W.find(w)).toBeTruthy(); expect(window.WordArt.svg(w)).toMatch(/^</); expect(window.WordArt.svg(w)).not.toContain('<text'); }
  });
});
