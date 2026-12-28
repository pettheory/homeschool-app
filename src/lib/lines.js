/* lines.js — what Bolt says most (window.commonLines), so it can be made before it's needed:
   the server keeps the sounds (server/voice-store.js). A line that isn't here still works, and is
   kept once it has been said. test/lines.test.js checks these against the screens. */
import { WordSounds } from './word-sounds.js';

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

// Every line as { text, speed }, the most useful first.
export function commonLines(WORDS, MATH) {
  const words = [...new Map([...WORDS.levels, ...WORDS.all()].flatMap((l) => l.words).map((w) => [w.word, w])).values()], sums = MATH.levels.flatMap((l) => l.words);
  const right = (q) => (q.game === 'shop' ? `Yes! The change is ${MATH.money(q.answer)}.` : `Yes! ${q.label} is ${q.answer}.`);
  const all = [
    ...ALWAYS.map((t) => [t]),
    ...words.map((w) => spellLine(w, true)), ...sums.map((q) => [MATH.aloud(MATH.opening(q))]),
    ...words.map((w) => [`Yes! That’s ${w.word}.`]), ...sums.map((q) => [MATH.aloud(right(q))]),
    ...WordSounds.words.flatMap((w) => [[WordSounds.of(w).clueAloud], [WordSounds.of(w).aloud, { speed: 0.85 }]]),
    ...words.map((w) => spellLine(w, false)), ...words.map((w) => [w.tip]),
  ].map(([text, opts]) => ({ text, speed: opts?.speed }));
  return [...new Map(all.map((l) => [JSON.stringify(l), l])).values()];
}

if (typeof window !== 'undefined') Object.assign(window, { spellLine, commonLines: () => commonLines(window.WORDS, window.MATH) });
