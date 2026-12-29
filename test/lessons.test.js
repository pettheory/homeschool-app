import { describe, it, expect } from 'vitest';
import '../src/lib/phonetics.js';
import '../src/lib/words.js';
import '../src/lib/math.js';
import '../src/lib/students.js';
import '../src/lib/records.js';
import { LESSONS as L, look } from '../src/lib/lessons.js';

const W = window.WORDS, S = window.Students, DAY = 86400000, T0 = new Date(2026, 0, 5, 10).getTime();
const double = L.find('double');
const spelled = (day, word, more = {}) => ({ at: T0 + day * DAY, word, skill: 'spelling', outcome: 'correct', misses: 0, hinted: false, ...more });

const every = L.all.flatMap((l) => l.ways.flatMap((w, way) => w.words.map((word) => [l.id, word, way])));

describe('the words of a lesson', () => {
  it.each(every)('%s: %s is complete, and has one right way', (id, word, way) => {
    const w = W.find(word), l = L.find(id), e = l.at(word), other = e.before + e.wrong + e.after;
    expect(w.syllables.join('')).toBe(word);
    expect(w.emoji && w.tip).toBeTruthy();
    expect(w.sentence.match(new RegExp(`\\b${word}\\b`, 'gi'))).toHaveLength(1);
    expect(w.tip.toLowerCase()).not.toContain(word);
    expect(e.way).toBe(way);
    expect(e.before + e.right + e.after).toBe(word);
    expect(L.choices(e)[way]).toBe(e.right);
    expect(L.choices(e)[1 - way]).toBe(e.wrong);
    expect(other).not.toBe(word);
    expect(l.slip(word, other)).toBe(true); // the mistake the lesson is about
    expect(l.slip(word, word)).toBe(false);
  });
  it.each(double.ways.flatMap((w) => w.words))('%s shows the double letters rule', (word) => {
    const { sound, right, two } = { ...look(W.find(word)), ...double.at(word) };
    expect(two).toBe(double.ways[1].words.includes(word));
    expect('AEIOU').toContain(sound);
    expect(right).toMatch(two ? /^([^aeiou])\1$/ : /^[^aeiou]$/);
  });
  it('are enough for the exercise, on both sides, and in no lesson twice', () => {
    for (const l of L.all) { for (const w of l.ways) expect(w.words.length).toBeGreaterThanOrEqual(5); const all = l.ways.flatMap((w) => w.words); expect(new Set(all).size).toBe(all.length); }
  });
  it('of the double letters lesson are in no level, so they only come up once a child has spelled them', () => {
    const levels = new Set(W.levels.flatMap((l) => l.words).map((w) => w.word));
    expect(levels.has('kitten')).toBe(false);
    const student = { levels: { reading: 3, spelling: 3, math: 3 } }, round = (attempts) => S.buildRound({ student, attempts, mode: 'spelling', length: 6, now: T0 + 9 * DAY }).map((q) => q.data.word);
    expect(round([])).not.toContain('kitten');
    expect(round([spelled(0, 'kitten', { misses: 1 })])).toContain('kitten');
  });
  it('are met at the lesson’s level or before it', () => {
    for (const [id, word] of every) if (id !== 'double') expect(W.find(word).level).toBeLessThanOrEqual(L.find(id).level);
  });
});

describe('the pages of a lesson', () => {
  it('there are lessons for every level, in order, each with its own id', () => {
    expect([...new Set(L.all.map((l) => l.level))]).toEqual([1, 2, 3, 4, 5, 6]);
    expect(new Set(L.all.map((l) => l.id)).size).toBe(L.all.length);
    for (const l of L.all) { expect(l.id).toMatch(/^[a-z][a-z-]{0,19}$/); expect(l.name && l.title && l.about).toBeTruthy(); for (const w of l.art) expect(W.find(w)).toBeTruthy(); }
  });
  it.each(L.all.map((l) => [l.id, l]))('%s shows its words, with letters coloured in', (_, l) => {
    expect(l.pages.length).toBeGreaterThanOrEqual(5);
    for (const p of l.pages) {
      expect(p.says.length).toBeLessThan(190);
      expect(p.says).not.toMatch(/[[\](){}"'/]/); // read out loud
      expect([1, 2]).toContain(p.words.length);
      for (const w of p.words) {
        expect(w.word).toMatch(/^[a-z]+$/);
        expect(w.emoji, w.word).toBeTruthy();
        for (const m of w.marks) { expect(m.from).toBeGreaterThanOrEqual(0); expect(m.from + m.n).toBeLessThanOrEqual(w.word.length); expect(m.tag).not.toBe(''); }
      }
      expect(p.words.some((w) => w.marks.length)).toBe(true);
    }
  });
  it('double letters says honestly which word breaks the rule', () => {
    const [dinner, diner] = double.pages[4].words, [lemon] = double.pages[5].words;
    expect(dinner.marks.map((m) => m.tag)).toEqual(['short I', 'two N’s']);
    expect(diner.marks.map((m) => m.tag)).toEqual(['long I', 'one N']);
    expect(lemon.marks.map((m) => m.tag)).toEqual(['short E', 'one M']);
  });
});

describe('what Bolt says', () => {
  const rabbit = W.find('rabbit'), paper = W.find('paper'), { lines } = double;
  it('asks, says why, and never gives the answer away after a miss', () => {
    expect(lines.ask(rabbit).text).toBe('One B, or two?');
    expect(lines.yes(rabbit).text).toBe('Yes! The A is short, so two B’s.');
    expect(lines.yes(paper).text).toBe('Yes! The A says its name, so just one P.');
    expect(lines.notYet(rabbit)).toEqual({ text: 'Not yet. The A is short, like in cat.', aloud: 'Not yet. Listen: rabbit. <break time="0.6s" /> The A is short, like in cat.' });
    for (const w of double.ways.flatMap((x) => x.words).map(W.find)) for (const line of [lines.notYet(w), lines.nearly(w)]) expect(line.text).not.toMatch(/\b(one|two|double)\b/i);
  });
  it.each(L.all.filter((l) => l.id !== 'double').map((l) => [l.id, l]))('%s does too', (_, l) => {
    for (const [way, { label, words }] of l.ways.entries()) {
      const w = W.find(words[0]), [answer, other] = [label, l.ways[1 - way].label].map((s) => new RegExp(`\\b${s}\\b`, 'i')), tells = (s) => answer.test(s) && !other.test(s); // "C or K?" is fine
      expect(l.lines.ask(w).aloud).toMatch(new RegExp(`^${w.word}\\. `, 'i'));
      expect(l.lines.yes(w).text).toMatch(/^Yes! ./);
      expect(l.lines.yes(w).text).not.toBe(l.lines.yes(W.find(l.ways[1 - way].words[0])).text);
      for (const line of [l.lines.notYet(w), l.lines.nearly(w)]) { expect(tells(line.aloud), line.aloud).toBe(false); expect(line.aloud).toContain(` ${w.word}. `); }
    }
  });
  it('names letters one by one aloud, and writes them together', () => {
    const { lines: say, button, marks } = L.find('tion-sion'), nation = W.find('nation');
    expect(say.ask(nation)).toEqual({ text: 'TION, or SION?', aloud: 'Nation. <break time="0.6s" /> T I O N, or S I O N?' });
    expect(L.shown('Most words that end with S, X, Z, S H or C H need E S.')).toBe('Most words that end with S, X, Z, SH or CH need ES.');
    expect(L.shown('Both have an I and an E. C or K?')).toBe('Both have an I and an E. C or K?');
    expect(button('nation', 0)).toEqual({ letters: 'tion', name: undefined }); // the button says it already
    expect(marks('nation')[0].tag).toBeUndefined();
    expect([0, 1].map((way) => L.find('silent-e').button('cake', way))).toEqual([{ letters: 'e', name: 'silent E' }, { letters: '', name: 'no E' }]);
    expect(L.find('double').button('rabbit', 1)).toEqual({ letters: 'bb', name: 'two' });
  });
  it('says which vowel, when a word has it twice', () => {
    expect(lines.yes(W.find('robot')).text).toBe('Yes! The first O says its name, so just one B.');
    expect(lines.nearly(rabbit).text).toBe('So close! Listen to the A. Is it short, or does it say its name?');
  });
  it('asks if the mic heard right', () => {
    expect(lines.heard(rabbit, 'RABIT').text).toBe('I heard just one B. Press Done again if that’s right.');
    expect(lines.heard(paper, 'PAPPER').text).toBe('I heard two P’s. Press Done again if that’s right.');
    expect(L.find('ck').lines.heard(W.find('duck'), 'DUK').text).toBe('I heard D, U, K. Press Done again if that’s right.');
  });
});

describe('hearing which way they mean', () => {
  const way = (id, word, text) => { const e = L.find(id).at(word), n = L.hearWay(e, text); return n === null ? null : L.choices(e)[n]; };
  it.each([
    ['ck', 'duck', 'C K', 'ck'], ['ck', 'duck', 'CK', 'ck'], ['ck', 'milk', 'just K', 'k'], ['ck', 'milk', 'okay', 'k'], ['ck', 'duck', 'see kay', 'ck'], ['ck', 'duck', 'it’s C', 'ck'], ['ck', 'duck', 'duck', null], ['ck', 'duck', '', null],
    ['tch', 'catch', 'T C H', 'tch'], ['tch', 'catch', 'with a T', 'tch'], ['tch', 'catch', 'C H', 'ch'],
    ['silent-e', 'cake', 'silent E', 'e'], ['silent-e', 'cake', 'E', 'e'], ['silent-e', 'cake', 'no E', ''], ['silent-e', 'cake', 'hmm', null],
    ['drop-e', 'baking', 'drop it', ''], ['drop-e', 'baking', 'keep the E', 'e'],
    ['ai-ay', 'play', 'A Y', 'ay'], ['ai-ay', 'play', 'A I', 'ai'], ['ai-ay', 'play', 'why', 'ay'], ['ai-ay', 'play', 'A', null],
    ['s-es', 'foxes', 'E S', 'es'], ['s-es', 'foxes', 'S', 's'], ['s-es', 'foxes', 'es', null],
    ['floss', 'bell', 'double', 'll'], ['floss', 'bell', 'just one', 'l'], ['floss', 'bell', 'two', 'll'],
    ['ie-ei', 'field', 'I E', 'ie'], ['ie-ei', 'field', 'E I', 'ei'], ['ie-ei', 'field', 'E', null],
    ['double', 'rabbit', 'two', 'bb'], ['double', 'paper', 'one', 'p'],
  ])('%s, %s: %j', (id, word, text, letters) => { expect(way(id, word, text)).toBe(letters); });
});

describe('hearing one or two', () => {
  it.each([['two', 2], ['Two.', 2], ['to', 2], ['2', 2], ['T T', 2], ['pp', 2], ['one', 1], ['just one', 1], ['1', 1], ['won', 1], ['one or two', null], ['tea', null], ['', null], ['rabbit', null]])('%j', (text, n) => { expect(L.hearCount(text)).toBe(n); });
});

describe('spotting a mistake the lesson explains', () => {
  it.each([['duck', 'DUK', 'ck'], ['cake', 'CAK', 'silent-e'], ['cake', 'cacke', 'ck'], ['catch', 'cach', 'tch'], ['foxes', 'foxs', 's-es']])('%s as %s', (word, typed, id) => { expect(L.slip(word, typed)?.id).toBe(id); });
  it.each([['rabbit', 'RABIT'], ['rabbit', 'rabitt'], ['paper', 'papper'], ['happy', 'hapy'], ['butterfly', 'buterfly'], ['apple', 'aple']])('%s as %s', (word, typed) => { expect(L.slip(word, typed)).toBe(double); });
  it.each([['rabbit', 'rabbit'], ['rabbit', 'robbit'], ['rabbit', 'rabbitt'], ['rabbit', 'ra_bit'], ['happy', 'hapi'], ['necessary', 'necesary'], ['fish', 'fishh'], ['rabbit', '']])('but not %s as %j', (word, typed) => { expect(L.slip(word, typed)).toBeNull(); });
});

describe('the exercise', () => {
  const words = (qs, mode) => qs.filter((q) => q.mode === mode).map((q) => q.data.word), twos = (list) => list.filter((w) => double.ways[1].words.includes(w)).length;
  it('is four words to sort, then four others to spell, half of each kind', () => {
    for (const { id, ways } of L.all) {
      const qs = L.practice({ id, now: T0 }), first = (mode) => words(qs, mode).filter((w) => ways[0].words.includes(w)).length;
      expect([words(qs, 'sort').length, words(qs, 'spelling').length, first('sort'), first('spelling')]).toEqual([4, 4, 2, 2]);
      expect(qs.every((q) => q.data.lesson === id)).toBe(true);
    }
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
  const state = (attempts, done = []) => L.progress({ attempts, done }).find((p) => p.id === 'double');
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
  it('but not when the mistake was another lesson’s', () => {
    const at = (id, attempts) => L.progress({ attempts }).find((p) => p.id === id).suggested, both = every.filter(([id, w]) => id !== 'ck' && L.find('ck').covers(w));
    expect(both.length).toBeGreaterThan(0); // a word can be in two lessons
    const [id, word] = both[0], bad = [spelled(0, word, { slip: id, outcome: 'incorrect' }), spelled(1, word, { slip: id, outcome: 'incorrect' })];
    expect([at(id, bad), at('ck', bad)]).toEqual([true, false]);
  });
  it('or else the next new one that goes with their book, then with their level', () => {
    const done = (...ids) => ids.map((lesson) => ({ at: T0, lesson, part: 'lesson' })), at = (o) => L.suggested({ attempts: [], done: [], ...o })?.id, mine = L.all.filter((l) => l.level === 2).map((l) => l.id);
    expect(at({})).toBeUndefined();
    expect(at({ level: 2 })).toBe(mine[0]);
    expect(at({ level: 2, done: done(mine[0]) })).toBe(mine[1]);
    expect(at({ level: 2, done: done(...mine) })).toBeUndefined();
    expect(at({ level: 2, book: ['tch'] })).toBe('tch');
    expect(at({ level: 2, book: ['tch'], attempts: [spelled(0, 'rabbit', { slip: 'double' }), spelled(1, 'happy', { slip: 'double' })] })).toBe('double');
  });
  it('at the end of a round, only for a round it would have helped', () => {
    const r = (word, more) => ({ word, skill: 'spelling', outcome: 'correct', misses: 0, ...more });
    expect(L.afterRound([r('rabbit'), r('fish', { misses: 2 })])).toBeNull();
    expect(L.afterRound([r('rabbit', { misses: 1, slip: 'double' })])).toBe(double);
    expect(L.afterRound([r('kitten', { sort: true, misses: 1, lesson: 'double' })])).toBe(double);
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
