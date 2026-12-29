import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import '../src/lib/phonetics.js';
import '../src/lib/words.js';
import '../src/lib/math.js';
import { LESSONS } from '../src/lib/lessons.js';
import { WordSounds } from '../src/lib/word-sounds.js';
import { plain } from '../src/lib/exact-sounds.js';
import { ALWAYS, commonLines, hintLine, spellLine, tipLine } from '../src/lib/lines.js';

const dir = path.join(import.meta.dirname, '../src/screens');
const screens = fs.readdirSync(dir).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
const lines = commonLines(window.WORDS, window.MATH), all = new Set(lines.map((l) => l.text)), has = (text) => all.has(text);

describe('the lines made ahead of time', () => {
  it.each(ALWAYS)('%s is still said by a screen', (line) => { expect(screens).toContain(line); });
  it('are worded like the screens word them', () => {
    for (const part of ['`Yes! That’s ${word.word}.`', '`Yes! ${q.label} is ${q.answer}.`', '`Yes! The change is ${M.money(q.answer)}.`', 'let line = word.tip;']) expect(screens).toContain(part);
  });
  it('cover every word and every math question', () => {
    const words = window.WORDS.levels.flatMap((l) => l.words), sums = window.MATH.levels.flatMap((l) => l.words);
    for (const w of words) for (const text of [spellLine(w, true)[0], spellLine(w, false)[0], `Yes! That’s ${w.word}.`, w.tip, WordSounds.of(w.word).clueAloud, WordSounds.of(w.word).exact]) expect(has(text)).toBe(true);
    for (const q of sums) expect(has(window.MATH.aloud(window.MATH.opening(q)))).toBe(true);
  });
  it('cover the lessons, and the exercise that goes with each', () => {
    for (const l of LESSONS.all) {
      for (const p of l.pages) expect(has(p.says)).toBe(true);
      for (const w of l.ways.flatMap((x) => x.words).map(window.WORDS.find)) for (const text of [...['ask', 'yes', 'notYet', 'nearly'].map((k) => l.lines[k](w).aloud), spellLine(w, true)[0], `Yes! That’s ${w.word}.`, w.tip]) expect(has(text)).toBe(true);
    }
  });
  it('are only the ones students here will meet, so there’s time to make them', () => {
    const some = commonLines(window.WORDS, window.MATH, { levels: { reading: [5], spelling: [4], math: [4] } }), said = new Set(some.map((l) => l.text));
    const [easy, spelling, reading] = [1, 4, 5].map((n) => window.WORDS.level(n).words.filter((w) => !window.WORDS.all().some((l) => l.words.some((g) => g.word === w.word))).at(-1)); // not in the guests' lists
    expect(said.has(spellLine(spelling, true)[0])).toBe(true);
    expect(said.has(spellLine(reading, true)[0])).toBe(false); // they only read these
    expect(said.has(WordSounds.of(reading.word).clueAloud)).toBe(true);
    expect(said.has(`Yes! That’s ${easy.word}.`)).toBe(false);
    expect(said.has(LESSONS.find('dge').pages[0].says)).toBe(true);
    expect(said.has(LESSONS.find('c-k').pages[0].says)).toBe(false);
    expect(some.length).toBeLessThan(2000); // and three students at levels of their own fit in what the server takes
    expect(commonLines(window.WORDS, window.MATH, { levels: { reading: [2, 4, 6], spelling: [2, 4, 6], math: [2, 4, 6] } }).length).toBeLessThan(5000);
  });
  it('say how each part of a word sounds, not how it is written', () => {
    const say = (word) => plain(spellLine(window.WORDS.find(word), false)[0]).replace(/ ?<break[^>]*>/g, '');
    expect([say('hoping'), say('station'), say('tiger'), say('cat')]).toEqual(['hoping. hope… ing. hoping.', 'station. stay… shun. station.', 'tiger. tie… gur. tiger.', 'cat. cat.']);
    expect(spellLine(window.WORDS.find('station'), false)[0]).toContain('<say as="ʃʌn">shun</say>');
  });
  it('give a school book’s word its reading clue for a hint, letters named', () => {
    const w = { word: 'elephant', tip: WordSounds.of('elephant').clue };
    expect(tipLine(w)).toBe('The P, H makes the sound at the start of fun.');
    expect(tipLine(window.WORDS.find('dolphin'))).toBe('The F sound is spelled P-H.');
  });
  it('mark the ones that teach, which can have a voice of their own', () => {
    const teaches = new Set(lines.filter((l) => l.teaches).map((l) => l.text)), w = window.WORDS.find('dolphin');
    for (const text of [spellLine(w, true)[0], w.tip, WordSounds.of('dolphin').exact, hintLine('P'), LESSONS.find('dge').pages[0].says]) expect(teaches.has(text)).toBe(true);
    for (const text of ['What shall we play?', 'Yes! That’s dolphin.']) expect(teaches.has(text)).toBe(false);
  });
  it('start with what is heard first, once each', () => {
    expect(lines[0].text).toBe('What shall we play?');
    expect(new Set(lines.map((l) => JSON.stringify(l))).size).toBe(lines.length);
  });
});
