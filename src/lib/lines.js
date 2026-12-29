/* lines.js — what Bolt says most (window.commonLines), so it can be made before it's needed:
   the server keeps the sounds (server/voice-store.js). A line that isn't here still works, and is
   kept once it has been said. test/lines.test.js checks these against the screens. */
import { WordSounds } from './word-sounds.js';
import { LESSONS } from './lessons.js';

export const ALWAYS = [
  'What shall we play?', 'Can you read this word for me?',
  'Yes! You read it.', 'That counts! Nicely done.', 'I didn’t quite catch that. Try once more?', 'Not yet. Want a clue?', 'Not yet. Try it once more.',
  'Not yet. Have another look at the red boxes.', 'Some of those letters sound the same. Which one did you mean?',
  'Great round! Look what you made.', 'Good practice today. Want another go?', 'Tap something to try it on me!',
  'Those two sound alike. Which did you mean?', 'I didn’t catch a number. Try again, or tap it.', 'Got it. Tap Done when you’re ready.',
  'Not yet. Count one piece, then the other.', 'Not yet. Try cutting the tray.', 'Not yet. Let’s jump it.', 'Not yet. Look which lily pad is closest.',
  'Keep jumping. Then tell me where the frog lands.', 'That’s too much. Tap one to take it back.', 'That’s it! Tap Done.', 'Give some change first.',
];

// Spelling-bee style prompt: ONE utterance with <break> markup so nothing gets
// cancelled mid-play (each ttsSay cancels the previous clip), the word is repeated,
// and pacing comes from pauses — not from an extreme speed value, which degrades
// ElevenLabs quality near the 0.7 floor. server/voice.js puts the markup in each model's words.
export function spellLine(word, intro) {
  const w = word.word;
  const syl = word.syllables.length > 1 ? ` <break time="0.6s" /> ${word.syllables.join(' — ')}.` : '';
  // "night" and "knight" sound the same, so for those the sentence is part of the question.
  const sentence = word.saySentence ? ` <break time="0.6s" /> ${word.sentence}` : '';
  return [`${intro ? 'Spell the word… <break time="0.6s" /> ' : ''}${w}.${syl}${sentence} <break time="0.8s" /> ${w}.`, { speed: 0.9 }];
}

// Every line as { text, speed }, the most useful first. `levels`: the ones wanted for each skill, or all of
// them. `more`: the words students' school books are on.
export function commonLines(WORDS, MATH, { levels = {}, more = [] } = {}) {
  const at = (bank, skill) => bank.levels.filter((l) => !levels[skill] || levels[skill].includes(l.level)), wordsAt = (skill) => at(WORDS, skill).flatMap((l) => l.words);
  const guests = WORDS.all().flatMap((l) => l.words), sums = at(MATH, 'math').flatMap((l) => l.words), lessons = LESSONS.all.filter((l) => !levels.spelling || levels.spelling.includes(l.level));
  const once = (list) => [...new Map(list.map((w) => [w.word, w])).values()], inLessons = (l) => l.ways.flatMap((w) => w.words).map(WORDS.find);
  const spelling = once([...wordsAt('spelling'), ...more, ...guests, ...lessons.flatMap(inLessons)]), reading = once([...wordsAt('reading'), ...more, ...guests]).filter((w) => WordSounds.of(w.word));
  const right = (q) => (q.game === 'shop' ? `Yes! The change is ${MATH.money(q.answer)}.` : `Yes! ${q.label} is ${q.answer}.`);
  const all = [
    ...ALWAYS.map((t) => [t]),
    ...spelling.map((w) => spellLine(w, true)), ...sums.map((q) => [MATH.aloud(MATH.opening(q))]),
    ...lessons.flatMap((l) => l.pages.map((p) => [p.says])), ...lessons.flatMap((l) => inLessons(l).flatMap((w) => [[l.lines.ask(w).aloud], [l.lines.yes(w).aloud]])),
    ...spelling.map((w) => [`Yes! That’s ${w.word}.`]), ...sums.map((q) => [MATH.aloud(right(q))]),
    ...reading.flatMap((w) => [[WordSounds.of(w.word).clueAloud], [WordSounds.of(w.word).aloud, { speed: 0.85 }]]),
    ...lessons.flatMap((l) => inLessons(l).flatMap((w) => [[l.lines.notYet(w).aloud], [l.lines.nearly(w).aloud]])),
    ...spelling.flatMap((w) => [spellLine(w, false), [w.tip]]),
  ].map(([text, opts]) => ({ text, speed: opts?.speed }));
  return [...new Map(all.map((l) => [JSON.stringify(l), l])).values()];
}

// Only what the students here will meet: six levels of everything would take hours to make. A line
// that isn't ready is made when it's first needed, and kept.
let levels = { reading: [], spelling: [], math: [3] };
export function linesFor(students) {
  if (students.length) levels = Object.fromEntries(['reading', 'spelling', 'math'].map((skill) => [skill, [...new Set(students.map((s) => s.levels[skill]))]]));
}

if (typeof window !== 'undefined') Object.assign(window, { spellLine, linesFor, commonLines: () => commonLines(window.WORDS, window.MATH, { levels, more: window.BOOKS?.inUse }) });
