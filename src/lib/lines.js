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

// Every line as { text, speed }, the most useful first. `more`: the words students' school books are on.
export function commonLines(WORDS, MATH, more = []) {
  const words = [...new Map([...WORDS.levels, ...WORDS.all()].flatMap((l) => l.words).map((w) => [w.word, w])).values()], sums = MATH.levels.flatMap((l) => l.words);
  const right = (q) => (q.game === 'shop' ? `Yes! The change is ${MATH.money(q.answer)}.` : `Yes! ${q.label} is ${q.answer}.`);
  const lessons = LESSONS.all, sorts = lessons.flatMap((l) => [...l.two, ...l.one]).map(WORDS.find), { ask, yes, notYet, nearly } = LESSONS.lines;
  const extra = [...new Set([...sorts, ...more])].filter((w) => !words.includes(w)); // words that are only in a lesson, or a book
  const all = [
    ...ALWAYS.map((t) => [t]),
    ...lessons.flatMap((l) => l.pages.map((p) => [p.says])), ...sorts.map((w) => [ask(w).aloud]), ...[yes, notYet].flatMap((f) => sorts.map((w) => [f(w).aloud])),
    ...words.map((w) => spellLine(w, true)), ...sums.map((q) => [MATH.aloud(MATH.opening(q))]),
    ...words.map((w) => [`Yes! That’s ${w.word}.`]), ...sums.map((q) => [MATH.aloud(right(q))]),
    ...[...new Set([...WordSounds.words, ...more.map((w) => w.word)])].flatMap((w) => [[WordSounds.of(w).clueAloud], [WordSounds.of(w).aloud, { speed: 0.85 }]]),
    ...extra.flatMap((w) => [spellLine(w, true), [`Yes! That’s ${w.word}.`]]), ...lessons.flatMap((l) => [...l.two, ...l.one, ...l.also]).map((w) => [nearly(WORDS.find(w)).aloud]),
    ...[...words, ...extra].map((w) => spellLine(w, false)), ...[...words, ...extra].map((w) => [w.tip]),
  ].map(([text, opts]) => ({ text, speed: opts?.speed }));
  return [...new Map(all.map((l) => [JSON.stringify(l), l])).values()];
}

if (typeof window !== 'undefined') Object.assign(window, { spellLine, commonLines: () => commonLines(window.WORDS, window.MATH, window.BOOKS?.inUse) });
