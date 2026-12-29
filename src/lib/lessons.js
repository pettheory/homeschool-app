/* lessons.js — short spelling lessons, and the exercise that goes with each (window.LESSONS).
   A lesson explains and never marks; an exercise asks and never explains at length. They are
   opened separately, and point at each other: a lesson ends with its exercise, and a mistake its
   rule would have prevented points back at the lesson. See docs/specs/spelling-lessons.md.
   What the lessons say is in lesson-text.js. Everything here is fixed rules: no AI decides what a
   mistake was. */
import './words.js';
import './phonetics.js';
import { LESSON_TEXT } from './lesson-text.js';

const W = window.WORDS;
// Words that are in no level: the double letters lesson's own.
W.add(`kitten | 🐈 | kit-ten | Short “i”, so the T is doubled. | The kitten chased a ball of yarn.
puppy | 🐕 | pup-py | Short “u”, so the P in the middle is doubled. | The puppy wagged its tail.
dinner | 🍽️ | din-ner | Short “i”, so the N is doubled. | We eat dinner at six.
hammer | 🔨 | ham-mer | Short “a”, so the M is doubled. | Dad hit the nail with a hammer.
button | 🔘 | but-ton | Short “u”, so the T is doubled. | A button fell off my coat.
summer | 😎 | sum-mer | Short “u”, so the M is doubled. | We swim a lot in summer.
ladder | 🪜 | lad-der | Short “a”, so the D is doubled. | She climbed up the ladder.
muffin | 🧁 | muf-fin | Short “u”, so the F is doubled. | I ate a blueberry muffin.
penny | 🪙 | pen-ny | Short “e”, so the N is doubled. | I found a penny on the sidewalk.
paper | 📄 | pa-per | The A says its name, so there’s just one P after it. | Draw a star on the paper.
tiger | 🐯 | ti-ger | The I says its name, so there’s just one G. | The tiger has orange and black stripes.
baby | 👶 | ba-by | The A says its name, so there’s just one B after it. | The baby is fast asleep.
robot | 🤖 | ro-bot | The first O says its name, so there’s just one B. | My robot can walk and talk.
music | 🎵 | mu-sic | The U says its name, so there’s just one S. | We danced to the music.
pilot | 🧑‍✈️ | pi-lot | The I says its name, so there’s just one L. | The pilot flew the plane.
spider | 🕷️ | spi-der | The I says its name, so there’s just one D. | The spider spun a web.
pony | 🐴 | po-ny | The O says its name, so there’s just one N. | She rode a pony at the farm.`);


const LIKE = { a: 'cat', e: 'bed', i: 'pig', o: 'dog', u: 'cup' };
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const pause = '<break time="0.6s" />';
const say = (text, aloud = text) => ({ text: shown(text), aloud });
// Letters named one by one are apart, so a voice says them one by one: "T I O N". On the page: "TION".
export const shown = (text) => text.replace(/\b[A-Z](?: [A-Z]\b)+/g, (s) => s.replace(/ /g, ''));
// What to write by some letters. Not the same letters over again.
const named = (letters, name) => (name && name.replace(/ /g, '').toLowerCase() !== letters ? name : undefined);

/* Every lesson's exercise asks which of two ways a word is spelled. A word in it is
   { word, before, right, wrong, after, way }: "du[ck/k]" is du, ck (right), k (the other way). */
const split = (text, way) => { const [, before, right, wrong, after] = /^([a-z]*)\[([a-z]*)\/([a-z]*)\]([a-z]*)$/.exec(text); return { word: before + right + after, before, right, wrong, after, way }; };
// The letters for way 0 and way 1, as the buttons show them.
export const choices = (e) => (e.way ? [e.wrong, e.right] : [e.right, e.wrong]);

// ── Lessons with two ways written out in lesson-text.js ─────────────────────
// "d(u=short U)[ck=C K] 🦆": the letters to colour, what to write under them, and a picture if the word has none here.
function pageWord(text, i, at) {
  const [, spelled, emoji] = text.match(/^(.*?)(?: ([^\x00-\x7F]\S*|\d\S+))?$/), marks = []; // a label can have spaces too
  let word = '';
  for (const [, vowel, vowelTag, letters, tag, plain] of spelled.matchAll(/\(([a-z]+)(?:=([^)]*))?\)|\[([a-z]*)(?:=([^\]]*))?\]|([a-z])/g)) {
    if (plain) { word += plain; continue; }
    const run = vowel || letters || '';
    marks.push({ from: word.length, n: run.length, vowel: !!vowel, tag: named(run, vowel ? vowelTag : tag) });
    word += run;
  }
  return { ...W.find(word), ...(emoji && { emoji }), word, marks, side: at(word)?.way ?? i };
}
function twoWays(l) {
  const words = l.ways.map((w, way) => w.words.trim().split(/\s+/).map((t) => split(t, way))), all = new Map(words.flat().map((e) => [e.word, e])), at = (word) => all.get(word) || null;
  return {
    ...l, at, covers: (word) => all.has(word),
    // Its two buttons, for a word: big letters, with a name when that says more: "e", silent E.
    button: (word, way) => { const letters = choices(at(word))[way], { label } = l.ways[way]; return { letters, name: named(letters, label.replace(/^just (?=[A-Z])/, '')) }; },
    ways: l.ways.map((w, i) => ({ label: w.label, words: words[i].map((e) => e.word) })),
    pages: l.pages.map((p) => ({ ...p, words: p.words.map((t, i) => pageWord(t, i, at)) })),
    marks: (word) => { const { before, right, way } = at(word); return right ? [{ from: before.length, n: right.length, tag: named(right, l.ways[way].label.replace(/^just (?=[A-Z])/, '')) }] : []; },
    // Right except for these letters: "duk".
    slip: (word, typed) => { const e = at(word); return !!e && typed === e.before + e.wrong + e.after; },
    lines: {
      ask: (w) => say(l.ask, `${cap(w.word)}. ${pause} ${l.ask}`),
      yes: (w) => say(`Yes! ${l.ways[at(w.word).way].why}`),
      notYet: (w) => { const { hint } = l.ways[at(w.word).way]; return say(`Not yet. ${hint}`, `Not yet. Listen: ${w.word}. ${pause} ${hint}`); },
      heard: (w, typed) => { const t = typed.split('').join(', '); return say(`I heard ${t.toUpperCase()}. Press Done again if that’s right.`, `I heard ${t.toLowerCase()}. Press Done again if that’s right.`); },
      nearly: (w) => say(`So close! ${l.think}`, `So close! Listen: ${w.word}. ${pause} ${l.think}`),
    },
  };
}

// ── Double letters: one or two after the first vowel ────────────────────────
// Where the rule shows in a word: the vowel of the first part, and the letter after it, doubled or not.
export function look({ word, syllables, at, long }) {
  const end = at ?? syllables[0].length, two = word[end - 1] === word[end], i = two ? end - 1 : end, sound = word[i - 1].toUpperCase();
  return { two, at: i, vowel: i - 1, long: long ?? !two, letter: word[i].toUpperCase(), sound, which: `${word.split(word[i - 1]).length > 2 ? 'first ' : ''}${sound}`, before: word.slice(0, i), after: word.slice(i + (two ? 2 : 1)) };
}
const flat = (s) => s.toLowerCase().replace(/([b-df-hj-np-tv-z])\1+/g, '$1');
function doubled(l) {
  const all = new Map([...l.one, ...l.two].map((word) => { const { before, letter, after, two } = look(W.find(word)), [one, both] = [letter.toLowerCase(), letter.toLowerCase().repeat(2)]; return [word, { word, before, after, right: two ? both : one, wrong: two ? one : both, way: two ? 1 : 0 }]; }));
  const covers = (word) => all.has(word) || l.also.includes(word), is = (w) => look(W.find(w.word) || w);
  const marks = (w, mark = 'both') => { const s = look(w); return [...(mark !== 'letters' ? [{ from: s.vowel, n: 1, vowel: true, tag: `${s.long ? 'long' : 'short'} ${s.sound}` }] : []), ...(mark !== 'vowel' ? [{ from: s.at, n: s.two ? 2 : 1, tag: s.two ? `two ${s.letter}’s` : `one ${s.letter}` }] : [])]; };
  return {
    ...l, covers, at: (word) => all.get(word) || null, title: 'One or two?', button: (word, way) => ({ letters: choices(all.get(word))[way], name: way ? 'two' : 'one' }),
    ways: [{ label: 'one', words: l.one }, { label: 'two', words: l.two }],
    pages: l.pages.map((p) => ({ ...p, words: p.words.map((w) => { const full = { ...W.find(w.word), ...w }; return { ...full, marks: marks(full, w.mark), side: look(full).long ? 1 : 0 }; }) })),
    marks: (word) => marks(W.find(word)),
    // Right except for a letter doubled or not: "rabit", "papper". ("rabbitt" has the B's right, so it's some other mistake.)
    slip: (word, typed) => { if (!covers(word) || flat(typed) !== flat(word)) return false; const { two, at } = look(W.find(word)); return (typed[at] === typed[at + 1]) !== two; },
    lines: {
      ask(w) { const q = `One ${is(w).letter}, or two?`; return say(q, `${cap(w.word)}. ${pause} ${q}`); },
      yes(w) { const { two, which, letter } = is(w); return say(two ? `Yes! The ${which} is short, so two ${letter}’s.` : `Yes! The ${which} says its name, so just one ${letter}.`); },
      notYet(w) {
        const { two, sound, which } = is(w), why = two ? `The ${which} is short, like in ${LIKE[sound.toLowerCase()]}.` : `The ${which} says its own name.`;
        return say(`Not yet. ${why}`, `Not yet. Listen: ${w.word}. ${pause} ${why}`);
      },
      // The mic can miss a letter said twice, or hear one twice, so what it heard is asked about first.
      heard(w, typed) { const { at, letter } = is(w), n = typed[at]?.toUpperCase() === letter && typed[at + 1]?.toUpperCase() === letter ? 'two' : 'just one'; return say(`I heard ${n} ${letter}${n === 'two' ? '’s' : ''}. Press Done again if that’s right.`); },
      // Only the doubling is wrong, in any spelling round. The question is the one the lesson teaches.
      // (Not "is the A short": a voice reads that A as the word "a".)
      nearly(w) { const { which } = is(w), q = 'Is it short, or does it say its name?'; return say(`So close! Listen to the ${which}. ${q}`, `So close! Listen to the ${which} in ${w.word}. ${pause} ${q}`); },
    },
  };
}

const mixed = (list, rng = Math.random) => list.map((v) => [rng(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const ALL = LESSON_TEXT.map((l) => ({ title: l.name, ...(l.two ? doubled(l) : twoWays(l)) }));
const find = (id) => ALL.find((l) => l.id === id) || null;
const forWord = (word) => ALL.find((l) => l.covers(word)) || null;
// The lesson for a spelling that is right except for what it teaches, or null.
const slip = (word, typed) => ALL.find((l) => l.slip(word, typed.toLowerCase())) || null;

// ── Hearing which way they mean ─────────────────────────────────────────────
// "two", "just one", "tt". Null when it was neither, or both.
function hearCount(text) {
  const t = String(text).toLowerCase();
  const two = /\b(two|to|too|2|double)\b/.test(t) || /^\s*([a-z])\W*\1\s*$/.test(t), one = /\b(one|won|1|single)\b/.test(t);
  return two === one ? null : two ? 2 : 1;
}
// 0 or 1, or null when it can't be told, and then they are asked again. `e`: a word of the exercise.
function hearWay(e, text) {
  const both = choices(e), t = String(text).toLowerCase(), none = both.indexOf('');
  const one = both.findIndex((s, i) => s && both[1 - i] === s + s);
  if (one >= 0) { const n = hearCount(text); return n && (n === 1 ? one : 1 - one); }
  if (none >= 0 && /\b(no|not|none|nothing|without|drop|drops|goes|off)\b/.test(t)) return none;
  if (none >= 0 && /\b(yes|keep|keeps|with|silent|stay|stays)\b/.test(t)) return 1 - none;
  if (both.includes('es') && /^\W*es\W*$/.test(String(text))) return null; // that could be S or E S
  const said = window.PHON.parseLetters(String(text).replace(/\bwith an?\b/gi, ' ').replace(/\b(just|only|and|the|its|it’s|it's|is)\b/gi, ' ').replace(/\b(ok|okay)\b/gi, ' K ')).join('').toLowerCase();
  if (!said) return null;
  if (both.includes(said)) return both.indexOf(said);
  const fits = both.map((s, i) => [...said].every((c) => s.includes(c)) && [...said].some((c) => !both[1 - i].includes(c))); // just "T", for TCH
  return fits[0] === fits[1] ? null : fits.indexOf(true);
}

// ── The exercise, and how it's going ────────────────────────────────────────
// Four words to sort by ear, then four others to spell, half of each kind. Words that are due or
// went wrong come first in the spelling, then ones never spelled.
function practice({ id, attempts = [], now = Date.now(), rng }) {
  const l = find(id), states = window.Students.wordStates(attempts, 'spelling');
  const rank = (w) => { const s = states[w]; return !s ? 1 : s.dueAt <= now ? 0 : 2; };
  const deal = l.ways.map((w) => mixed(w.words, rng).sort((a, b) => rank(a) - rank(b)));
  const pick = (from, to, mode) => mixed(deal.flatMap((list) => list.slice(from, to)), rng).map((w) => ({ data: { ...W.find(w), lesson: id }, mode }));
  return [...pick(2, 4, 'sort'), ...pick(0, 2, 'spelling')];
}

// How a student is getting on with each lesson, from their saved answers and lesson records.
// Suggested: of the last six answers it covers since they last took it, two went wrong its way.
const RECENT = 6, ENOUGH = 2;
const wrongWay = (a, l) => (a.slip ? a.slip === l.id : a.outcome === 'incorrect' && l.covers(a.word));
function progress({ attempts = [], done = [] }) {
  return ALL.map((l) => {
    const mine = done.filter((d) => d.lesson === l.id), last = (part) => mine.filter((d) => d.part === part).at(-1)?.at || null, taken = last('lesson');
    const since = attempts.filter((a) => a.skill === 'spelling' && l.covers(a.word) && a.at > (taken || 0)).slice(-RECENT);
    return { id: l.id, taken, practised: last('sort'), suggested: since.filter((a) => wrongWay(a, l)).length >= ENOUGH };
  });
}
// Worth trying next: one their spelling needs; or one that goes with their school book (`book`) and is
// new to them; or the next new one at their spelling level.
const suggested = ({ book = [], level, ...record }) => {
  const all = progress(record), fresh = (fits) => all.find((x) => !x.taken && fits(find(x.id)));
  const p = all.find((x) => x.suggested) || fresh((l) => book.includes(l.id)) || fresh((l) => l.level === level);
  return p ? find(p.id) : null;
};
// The lesson that would have helped most in the round just played, or null.
function afterRound(results) {
  const count = (l) => results.filter((r) => r.skill === 'spelling' && (r.sort ? r.misses > 0 && r.lesson === l.id : wrongWay(r, l))).length;
  return ALL.map((l) => [count(l), l]).filter(([n]) => n).sort((a, b) => b[0] - a[0])[0]?.[1] || null;
}

export const LESSONS = { shown, all: ALL, find, forWord, choices, slip, hearCount, hearWay, practice, progress, suggested, afterRound };
window.LESSONS = LESSONS;
