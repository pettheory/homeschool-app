import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import '../src/lib/phonetics.js';
import '../src/lib/words.js';
import '../src/lib/math.js';
import { LESSONS } from '../src/lib/lessons.js';
import { WordSounds } from '../src/lib/word-sounds.js';
import { ALWAYS, commonLines, spellLine } from '../src/lib/lines.js';

const dir = path.join(import.meta.dirname, '../src/screens');
const screens = fs.readdirSync(dir).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
const lines = commonLines(window.WORDS, window.MATH), has = (text) => lines.some((l) => l.text === text);

describe('the lines made ahead of time', () => {
  it.each(ALWAYS)('%s is still said by a screen', (line) => { expect(screens).toContain(line); });
  it('are worded like the screens word them', () => {
    for (const part of ['`Yes! That’s ${word.word}.`', '`Yes! ${q.label} is ${q.answer}.`', '`Yes! The change is ${M.money(q.answer)}.`', 'tell(word.tip)']) expect(screens).toContain(part);
  });
  it('cover every word and every math question', () => {
    const words = window.WORDS.levels.flatMap((l) => l.words), sums = window.MATH.levels.flatMap((l) => l.words);
    for (const w of words) for (const text of [spellLine(w, true)[0], spellLine(w, false)[0], `Yes! That’s ${w.word}.`, w.tip, WordSounds.of(w.word).clueAloud, WordSounds.of(w.word).aloud]) expect(has(text)).toBe(true);
    for (const q of sums) expect(has(window.MATH.aloud(window.MATH.opening(q)))).toBe(true);
  });
  it('cover the lessons, and the exercise that goes with each', () => {
    for (const l of LESSONS.all) {
      for (const p of l.pages) expect(has(p.says)).toBe(true);
      for (const w of [...l.two, ...l.one].map(window.WORDS.find)) for (const text of [...['ask', 'yes', 'notYet', 'nearly'].map((k) => LESSONS.lines[k](w).aloud), spellLine(w, true)[0], `Yes! That’s ${w.word}.`, w.tip]) expect(has(text)).toBe(true);
    }
  });
  it('start with what is heard first, once each', () => {
    expect(lines[0].text).toBe('What shall we play?');
    expect(new Set(lines.map((l) => JSON.stringify(l))).size).toBe(lines.length);
    expect(lines.length).toBeLessThan(1500);
  });
});
