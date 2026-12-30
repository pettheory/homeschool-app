# Spelling lessons, and the exercises that go with them

- **Slug:** spelling-lessons
- **Status:** building   <!-- draft → ready → building → done -->
- **Owner:** dnichol

## Problem / why
A child can learn "rabbit" letter by letter and still not know why it has two B's. The rule behind it carries
over to hundreds of words, and a round has no room to explain it.

## Outcome
**Lessons** on a student's page has short lessons on how spelling works, each with an exercise beside it. The
two are separate and point at each other: a lesson ends with its exercise, and when a rule keeps being missed,
Word Lab points back at its lesson.

## Scope
- **In:** the lessons below, each with its exercise; pointing back at the lesson; a record of both.
- **Out:** lessons for reading or math; lessons written by a grown-up in the app; voice control inside a lesson,
  where the pages turn by themselves.

| Level | Lessons |
|---|---|
| 1 | C or K at the start · Short E or short I |
| 2 | Silent E · CK or K · Double F, L or S |
| 3 | AI or AY · OI or OY · TCH or CH |
| 4 | Double letters · S or ES · DGE or GE |
| 5 | Drop the E · Double it before ING · Y to IES |
| 6 | IE or EI · TION or SION |

## How it works
- **A lesson explains and never marks.** Six short pages, each a word or two with the letters that matter
  coloured in and named. A page turns by itself 10 seconds after Bolt finishes, so it can sink in; Back, Next and tapping a word
  to hear it are always there. The last page waits.
- **The exercise asks and doesn't lecture.** Four words to sort by ear ("One B, or two?", "CK, or just K?", by
  voice, tap or remote), then four others to spell, half of each kind, so doubling everything doesn't work. A miss brings the
  reason ("The A is short, like in cat"), not the answer. Words that went wrong or are due are spelled first.
- **Which one next.** The lessons page shows one level at a time and opens at the one worth trying: one their
  spelling needs, then one that goes with their school book, then the next new one at their spelling level.
- **Pointing back.** In any spelling round, a word that is right except for what a lesson teaches ("rabit", "duk")
  gets the rule's own question ("Is it short, or does it say its name?") and a **Lesson** link; the word waits underneath. The end of
  the round offers the lesson too. After two mistakes of its kind in the last six answers it covers, it is
  suggested on the student's page and to the grown-up on Progress, until it has been taken.

## Rules
- Fixed rules decide what a mistake was (`LESSONS.slip`), never an AI.
- **The mic gets the benefit of the doubt.** It can miss a letter said twice. When letters came from the mic, Bolt
  first says what he heard ("I heard just one B. Press Done again if that's right."); only then does it count.
- Sorting isn't spelling: it earns no stars and never moves a word up. The spelling that follows does both.
- A lesson's words come from its own level or an earlier one, so they're met in rounds too. Double letters has words
  of its own, in no level. Once spelled, they come back for review like any other word.
- What a lesson says when a spelling is wrong never says which letters are right. **Hints** can: see below.
- Each lesson says honestly that some words, like lemon, yak and toilet, break the rule.
- Records are append-only: `lessons.jsonl` beside `attempts.jsonl`. An answer notes the lesson it slipped on (`slip`).

## Hints while spelling
- **When.** A **Hint** link comes after a miss, or after 20 seconds with no new letter (Bolt offers it once). Saying "hint" or
  "can I have a clue?" to the mic works at any time, in reading and math too, and is never marked as an answer.
- **What.** The first is about the word's tricky part ("The F sound is spelled P-H."). After that the link is **Next letter**: the
  next one, or the one that belongs in the first box that's wrong. So there is always a way on.
- Bolt closes the mic while he gives a hint, or his letters would land in the boxes, and opens it again afterwards.
- A word done with a hint counts, and comes round again sooner (`stars.js`), as before.

## Saying sounds right
A voice handed "sta — tion" says "stah tee-on", and "A Y" comes out as "a Y". So nothing is left to guess:
- `src/lib/exact-sounds.js` has the exact sound of every word part and letter name. Rounds say the parts as they
  sound ("hope… ing"), not as they are written. Kokoro and ElevenLabs v4 are given the sounds; other voices read
  the parts as `word-sounds.js` spells them.
- Tips name letters with hyphens ("P-H") and never write a sound in quotes ("“ai” says “ay”" was read as "A I says eye").
- `LESSON_VOICE=elevenlabs` in `.env` records what teaches (lessons, word parts, tips, clues) in that voice, ahead of time and only
  for the levels in use. Recordings are kept in `.data/voice`, never in this repo. Until a line is recorded, Bolt's
  usual voice says it. **Off** until the owner decides: see ElevenLabs in `live-helper.md`.

## Adding a lesson
Add it to `src/lib/lesson-text.js`, where the format is explained. Everything else follows from it: the buttons, what
Bolt says, what he listens for, and which mistakes point back at it. It suits any rule with two ways to spell one
sound. Each word needs a line in `words.js` and `word-sounds.js`. `test/lessons.test.js` checks the rest.

## Acceptance criteria (verifiable)
- [x] `npm test`: every word fits the rule and is complete; which mistakes count; when a lesson is suggested; the
      exercise's mix; records; every line made ahead of time; every button has a tool.
- [x] In the browser with a made-up student: lesson, exercise, a lesson opened from a question and back, the end of
      the round, Progress and records; with a remote's keys only as well.
- [x] In the browser: all 96 pages fit, with the letters and names in place.
- [x] In the browser, with a pretend mic: a hint offered after a while and asked for out loud, the next letter, and a
      page turning 10 seconds after Bolt. Parts and letters checked in Kokoro's own phonemes, and by Whisper.
- [ ] On the TV: saying "hint" from the couch.
- [ ] On the TV: saying "one" and "two", and letters like "C K", from the couch.
- [ ] A child takes the lesson and does the exercise, and the grown-up says what to change before the next one.
