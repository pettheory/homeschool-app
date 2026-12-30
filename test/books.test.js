import { describe, it, expect, vi, afterEach } from 'vitest';
import '../src/lib/words.js';
import '../src/lib/math.js';
import '../src/lib/students.js';
import '../src/lib/lessons.js';
import { WordSounds } from '../src/lib/word-sounds.js';
import { readBooks, createBooks } from '../src/lib/books.js';
import { commonLines } from '../src/lib/lines.js';

// Made up for these tests: a real book's list stays at home (docs/specs/school-books.md).
const FILE = `
# aa | Blue Book | 6
## Week 1
= {oo} makes the sound in “zoo”.
bloop | 🫧 | bl-[oo]p | like black, hoop | The fish said bloop.
rabbit
## Week 2 | double
zibble | 🦓 | zi[bb]-le | zib ull | A zibble has stripes. | {bb} is just one sound, like the start of “bus”.
wun | 🥇 | w-[u]n | like web, sun | I have wun hat. | {u} makes the sound at the start of “up”. | say
# bb | Green Book | 9
## Week 1
bloop
`;
const load = async (text = FILE) => { const b = createBooks({ get: async () => text }); await b.load(); return b; };
afterEach(() => vi.restoreAllMocks());

describe('school books', () => {
  it('reads books, their parts, and the lessons that go with them', async () => {
    const b = await load();
    expect(b.all.map((x) => [x.id, x.name, x.units.length])).toEqual([['aa', 'Blue Book', 2], ['bb', 'Green Book', 1]]);
    expect(b.words('aa:1').map((w) => w.word)).toEqual(['bloop', 'rabbit']);
    expect(b.find('aa:2')).toMatchObject({ name: 'Blue Book, week 2', lessons: ['double'] });
  });
  it('gives a new word everything a question needs', async () => {
    await load();
    expect(window.WORDS.find('zibble')).toMatchObject({ emoji: '🦓', syllables: ['zibb', 'le'], tip: '“bb” is just one sound, like the start of “bus”.', sentence: 'A zibble has stripes.' });
    expect(window.WORDS.find('bloop').syllables).toEqual(['bloop']); // one beat
    expect(window.WORDS.find('wun').saySentence).toBeTruthy();
    expect(WordSounds.of('bloop')).toMatchObject({ clue: '“oo” makes the sound in “zoo”.', aloud: 'It starts like black, and it rhymes with hoop.' });
  });
  it('leaves a word Word Lab has as it was', async () => {
    const before = { ...window.WORDS.find('rabbit') }, sounds = WordSounds.of('rabbit');
    await load('# aa | Blue Book\n## Week 1\nrabbit | 🐇 | r-[abbit] | like red, habit | My rabbit hops. | A clue.');
    expect(window.WORDS.find('rabbit')).toEqual(before);
    expect(WordSounds.of('rabbit')).toBe(sounds);
  });
  it('skips a line it can’t use, says which, and keeps the rest', () => {
    const { books, problems } = readBooks('# aa | Blue Book\n## Week 1\nblorp\nflarn | 🎈 | fl-[ar]m | like fly, barn | A flarn. | {ar} is here.\nglim | 🎈 | gl-[i]m | like glad, him | No such word here. | {i} is here.\nrabbit');
    expect(books[0].units[0].words.map((w) => w.word)).toEqual(['rabbit']);
    expect(problems.map((p) => p.slice(0, 6))).toEqual(['Line 3', 'Line 4', 'Line 5']);
    expect(window.WORDS.find('glim')).toBeFalsy();
  });
  it('changes nothing when there is no list, or it can’t be fetched', async () => {
    const none = await load('');
    expect([none.all, none.find('aa:1'), none.words('aa:1'), none.guess(9), none.inUse]).toEqual([[], null, [], '', []]);
    let n = 0;
    const b = createBooks({ get: async () => { if (!n++) throw new Error('offline'); return FILE; } });
    await b.load(); expect(b.all).toEqual([]);
    await b.load(); expect(b.all).toHaveLength(2); // asked again next time
  });
  it('guesses a book from an age: the last one that isn’t too old', async () => {
    const b = await load();
    expect([4, 6, 8, 9, 12, 0].map((a) => b.guess(a))).toEqual(['', 'aa:1', 'aa:1', 'bb:1', 'bb:1', '']);
  });
  it('answers an unknown book, or a part that has gone, with nothing', async () => {
    const b = await load();
    for (const ref of ['zz:1', 'aa:9', 'aa', '', null, 'aa:0']) expect(b.find(ref)).toBe(null);
  });
  it('has Bolt’s voice ready for the words in use, and no others', async () => {
    const b = await load(), has = (list, w) => list.some((l) => l.text.includes(w));
    b.use(['aa:2', '', undefined]);
    expect(b.inUse.map((w) => w.word)).toEqual(['zibble', 'wun']);
    const lines = commonLines(window.WORDS, window.MATH, { levels: { spelling: [1] }, more: b.inUse });
    expect(has(lines, 'zibble')).toBe(true);
    expect(has(lines, 'bloop')).toBe(false);
  });
});

describe('a round for a student with a school book', () => {
  const S = window.Students, now = Date.UTC(2026, 11, 1, 12), day = 86400000;
  const student = { levels: { reading: 3, spelling: 3, math: 3 } };
  const round = (book, attempts = [], more = {}) => S.buildRound({ student, attempts, mode: 'spelling', length: 4, now, book, ...more }).map((q) => q.data.word);
  it('brings the book’s new words first, ahead of the theme’s', async () => {
    const book = (await load()).words('aa:2').concat((await load()).words('aa:1'));
    expect(round(book, [], { first: ['cat'] }).sort()).toEqual(['bloop', 'rabbit', 'wun', 'zibble']);
  });
  it('still brings back words that are due, and fills up from the level when the book runs out', async () => {
    const book = (await load()).words('aa:1');
    const attempts = [{ at: now - 9 * day, skill: 'spelling', word: 'zibble', outcome: 'incorrect', firstTry: false }];
    const words = round(book, attempts);
    expect(words).toHaveLength(4);
    expect(words).toEqual(expect.arrayContaining(['zibble', 'bloop', 'rabbit']));
  });
  it('points at the lesson that goes with it, until that has been taken', async () => {
    const book = (await load()).find('aa:2').lessons, L = window.LESSONS;
    expect(L.suggested({ attempts: [], done: [], book })?.id).toBe('double');
    expect(L.suggested({ attempts: [], done: [{ at: now, lesson: 'double', part: 'lesson' }], book })).toBe(null);
    expect(L.suggested({ attempts: [], done: [] })).toBe(null);
  });
  it('counts how much of it is learned', async () => {
    const book = (await load()).words('aa:1');
    const attempts = [{ at: now, skill: 'spelling', word: 'bloop', outcome: 'correct', firstTry: true }];
    expect(S.summarize({ student, attempts, skill: 'spelling', now, book }).book).toMatchObject({ total: 2, started: 1 });
    expect(S.summarize({ student, attempts, skill: 'spelling', now }).book.total).toBe(0);
  });
});
