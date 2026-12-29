/* lessons.js — short spelling lessons, and the exercise that goes with each (window.LESSONS).
   A lesson explains and never marks; an exercise asks and never explains at length. They are
   opened separately, and point at each other: a lesson ends with its exercise, and a mistake its
   rule would have prevented points back at the lesson. See docs/specs/spelling-lessons.md.
   Everything here is fixed rules and fixed lines: no AI decides what a mistake was. */
import './words.js';

const W = window.WORDS;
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

/* Each lesson: the pages (what Bolt says, and the words shown with it), the words for its exercise,
   and any other words it explains. A word's \`mark\` is what is coloured in: its vowel, the letters
   after it, or both. */
const TEXT = [{
  id: 'double', name: 'Double letters', about: 'Why does rabbit have two B’s?', art: ['rabbit', 'paper'],
  two: ['rabbit', 'happy', 'apple', 'kitten', 'puppy', 'dinner', 'hammer', 'button', 'summer', 'ladder', 'muffin', 'penny'],
  one: ['paper', 'tiger', 'baby', 'robot', 'music', 'pilot', 'spider', 'pony'],
  also: ['butterfly'],
  pages: [
    { words: [{ word: 'rabbit', mark: 'letters' }], says: 'Rabbit has two B’s, but you only hear one. Let’s find out why.' },
    { words: [{ word: 'rabbit', mark: 'vowel' }], says: 'Listen to the A in rabbit. It’s a short A, like the one in cat.' },
    { words: [{ word: 'paper', mark: 'vowel' }], says: 'Now listen to the A in paper. This one says its own name. That’s a long A.' },
    { words: [{ word: 'rabbit', mark: 'both' }, { word: 'paper', mark: 'both' }], says: 'Here’s the rule for the middle of a word. After a short vowel, two letters. After a long vowel, just one.' },
    { words: [{ word: 'dinner', mark: 'both' }, { word: 'diner', emoji: '🍔', at: 2, long: true, mark: 'both' }], says: 'It really matters! With two N’s, it’s dinner. With just one, it’s diner.' },
    { words: [{ word: 'lemon', emoji: '🍋', at: 2, long: false, mark: 'both' }], says: 'Most words follow the rule. A few, like lemon, don’t, so we just remember those.' },
  ],
}];

const LIKE = { a: 'cat', e: 'bed', i: 'pig', o: 'dog', u: 'cup' };
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// Where the rule shows in a word: the vowel of the first part, and the letter after it, doubled or not.
export function look({ word, syllables, at, long }) {
  const end = at ?? syllables[0].length, two = word[end - 1] === word[end], i = two ? end - 1 : end, sound = word[i - 1].toUpperCase();
  return { two, at: i, vowel: i - 1, long: long ?? !two, letter: word[i].toUpperCase(), sound, which: `${word.split(word[i - 1]).length > 2 ? 'first ' : ''}${sound}`, before: word.slice(0, i), after: word.slice(i + (two ? 2 : 1)) };
}

// ── What Bolt says in the exercise. `aloud` adds the word, which is only half shown on the page. ──
const pause = '<break time="0.6s" />';
const say = (text, aloud = text) => ({ text, aloud });
export const lines = {
  ask(w) { const q = `One ${look(w).letter}, or two?`; return say(q, `${cap(w.word)}. ${pause} ${q}`); },
  yes(w) { const { two, which, letter } = look(w); return say(two ? `Yes! The ${which} is short, so two ${letter}’s.` : `Yes! The ${which} says its name, so just one ${letter}.`); },
  notYet(w) {
    const { two, sound, which } = look(w), why = two ? `The ${which} is short, like in ${LIKE[sound.toLowerCase()]}.` : `The ${which} says its own name.`;
    return say(`Not yet. ${why}`, `Not yet. Listen: ${w.word}. ${pause} ${why}`);
  },
  // The mic can miss a letter said twice, or hear one twice, so what it heard is asked about first.
  heard(w, typed) { const { at, letter } = look(w), n = typed[at]?.toUpperCase() === letter && typed[at + 1]?.toUpperCase() === letter ? 'two' : 'just one'; return say(`I heard ${n} ${letter}${n === 'two' ? '’s' : ''}. Press Done again if that’s right.`); },
  // Only the doubling is wrong, in any spelling round. The question is the one the lesson teaches.
  // (Not "is the A short": a voice reads that A as the word "a".)
  nearly(w) { const { which } = look(w), q = 'Is it short, or does it say its name?'; return say(`So close! Listen to the ${which}. ${q}`, `So close! Listen to the ${which} in ${w.word}. ${pause} ${q}`); },
};

const flat = (s) => s.toLowerCase().replace(/([b-df-hj-np-tv-z])\1+/g, '$1');
const mixed = (list, rng = Math.random) => list.map((v) => [rng(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const ALL = TEXT.map((l) => {
  const its = new Set([...l.two, ...l.one, ...l.also]);
  const pages = l.pages.map((p) => ({ ...p, words: p.words.map((w) => { const full = { ...W.find(w.word), ...w }; return { ...full, ...look(full) }; }) }));
  return { ...l, pages, covers: (word) => its.has(word) };
});
const find = (id) => ALL.find((l) => l.id === id) || null;
const forWord = (word) => ALL.find((l) => l.covers(word)) || null;

// The lesson for a spelling that is right except for a letter doubled or not: "rabit", "papper".
function slip(word, typed) {
  const l = forWord(word), t = typed.toLowerCase();
  if (!l || flat(t) !== flat(word)) return null;
  const { two, at } = look(W.find(word)); // "rabbitt" has the B's right, so it's some other mistake
  return (t[at] === t[at + 1]) === two ? null : l;
}

// "two", "just one", "tt". Null when it was neither, or both.
function hearCount(text) {
  const t = String(text).toLowerCase();
  const two = /\b(two|to|too|2|double)\b/.test(t) || /^\s*([a-z])\W*\1\s*$/.test(t), one = /\b(one|won|1|single)\b/.test(t);
  return two === one ? null : two ? 2 : 1;
}

// The exercise: four words to sort by ear, then four others to spell, half of each kind. Words that
// are due or went wrong come first in the spelling, then ones never spelled.
function practice({ id, attempts = [], now = Date.now(), rng }) {
  const l = find(id), states = window.Students.wordStates(attempts, 'spelling');
  const rank = (w) => { const s = states[w]; return !s ? 1 : s.dueAt <= now ? 0 : 2; };
  const deal = [l.two, l.one].map((list) => mixed(list, rng).sort((a, b) => rank(a) - rank(b)));
  const pick = (from, to, mode) => mixed(deal.flatMap((list) => list.slice(from, to)), rng).map((w) => ({ data: W.find(w), mode }));
  return [...pick(2, 4, 'sort'), ...pick(0, 2, 'spelling')];
}

// How a student is getting on with each lesson, from their saved answers and lesson records.
// Suggested: of the last six answers it covers since they last took it, two went wrong its way.
const RECENT = 6, ENOUGH = 2;
const wrongWay = (a, l) => a.slip === l.id || (a.outcome === 'incorrect' && l.covers(a.word));
function progress({ attempts = [], done = [] }) {
  return ALL.map((l) => {
    const mine = done.filter((d) => d.lesson === l.id), last = (part) => mine.filter((d) => d.part === part).at(-1)?.at || null, taken = last('lesson');
    const since = attempts.filter((a) => a.skill === 'spelling' && l.covers(a.word) && a.at > (taken || 0)).slice(-RECENT);
    return { id: l.id, taken, practised: last('sort'), suggested: since.filter((a) => wrongWay(a, l)).length >= ENOUGH };
  });
}
// Worth trying next: one their spelling needs, or else one that goes with their school book (`book`) and is new to them.
const suggested = ({ book = [], ...record }) => {
  const all = progress(record), p = all.find((x) => x.suggested) || all.find((x) => book.includes(x.id) && !x.taken);
  return p ? find(p.id) : null;
};
// The lesson that would have helped most in the round just played, or null.
function afterRound(results) {
  const count = (l) => results.filter((r) => r.skill === 'spelling' && (wrongWay(r, l) || (r.sort && r.misses > 0 && l.covers(r.word)))).length;
  return ALL.map((l) => [count(l), l]).filter(([n]) => n).sort((a, b) => b[0] - a[0])[0]?.[1] || null;
}

export const LESSONS = { all: ALL, find, forWord, look, lines, slip, hearCount, practice, progress, suggested, afterRound };
window.LESSONS = LESSONS;
