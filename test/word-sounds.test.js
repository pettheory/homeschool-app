import { describe, it, expect } from 'vitest';
import '../src/lib/words.js';
import { WordSounds as S } from '../src/lib/word-sounds.js';
import { LESSONS } from '../src/lib/lessons.js';
import { known } from '../src/lib/exact-sounds.js';

const words = [...new Set([...window.WORDS.levels, ...window.WORDS.all()].flatMap((l) => l.words).map((w) => w.word).concat(LESSONS.all.flatMap((l) => l.ways.flatMap((w) => w.words))))];
const text = (p) => p.runs.map((r) => r.text).join(''), said = (s, word) => new RegExp(`\\b${word}\\b`, 'i').test(s);

describe('the reading clues', () => {
  it('cover every word, and no others', () => { expect([...S.words].sort()).toEqual([...words].sort()); });
  it.each(words)('%s', (word) => {
    const s = S.of(word);
    expect(s.parts.map(text).join('')).toBe(word);
    expect(s.parts.length).toBeGreaterThan(1);
    expect(s.parts.every((p) => p.says && p.aloud)).toBe(true);
    expect(s.parts.some((p) => p.runs.some((r) => r.tricky))).toBe(true);
    // The letters the clue is about are the ones in red, side by side or either side of another.
    const red = s.parts.flatMap((p) => p.runs.filter((r) => r.tricky).map((r) => r.text)).join('');
    for (const [, t] of s.clue.matchAll(/“(\w+)” (?:makes|is|says|sounds|at the end is|at the end makes|in the middle|near the end)/g)) expect(red).toContain(t);
    // Reading the word is the player's part.
    for (const line of [s.clue, s.clueAloud, s.aloud]) expect(said(line, word)).toBe(false);
    if (s.parts[0].like) expect(s.parts).toHaveLength(2);
    else for (const p of s.parts) expect(known(p.aloud), p.aloud).toBeTruthy(); // so no voice has to guess
  });
  it('spells letters out and says words', () => {
    expect(S.of('elephant')).toMatchObject({ clue: '“ph” makes the sound at the start of “fun”.', clueAloud: 'The P, H makes the sound at the start of fun.', aloud: 'el… uh… funt.' });
    expect(S.of('train').aloud).toBe('It starts like tree, and it rhymes with rain.');
    expect(S.of('island').parts[1]).toMatchObject({ says: 'lund', aloud: 'lunned' });
  });
});
