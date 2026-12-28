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
- **In:** the first lesson, double letters (short vowel, two letters: rabbit; long vowel, one: paper); its
  exercise; pointing back at the lesson; a record of both.
- **Out:** more lessons (next: silent E; ck, tch and dge; silent letters); lessons for reading or math; lessons
  written by a grown-up in the app; voice control inside a lesson, where the pages turn by themselves.

## How it works
- **A lesson explains and never marks.** Six short pages, each a word or two with the letters that matter
  coloured in and named. A page turns by itself a few seconds after Bolt finishes; Back, Next and tapping a word
  to hear it are always there. The last page waits.
- **The exercise asks and doesn't lecture.** Four words to sort by ear ("One B, or two?", by voice, tap or
  remote), then four others to spell, half of each kind, so doubling everything doesn't work. A miss brings the
  reason ("The A is short, like in cat"), not the answer. Words that went wrong or are due are spelled first.
- **Pointing back.** In any spelling round, a word that is right except for a doubled letter gets the rule's own
  question ("Is it short, or does it say its name?") and a **Lesson** link; the word waits underneath. The end of
  the round offers the lesson too. After two mistakes of its kind in the last six answers it covers, it is
  suggested on the student's page and to the grown-up on Progress, until it has been taken.

## Rules
- Fixed rules decide what a mistake was (`LESSONS.slip`), never an AI.
- **The mic gets the benefit of the doubt.** It can miss a letter said twice. When letters came from the mic, Bolt
  first says what he heard ("I heard just one B. Press Done again if that's right."); only then does it count.
- Sorting isn't spelling: it earns no stars and never moves a word up. The spelling that follows does both.
- The lesson's own words are in no level. Once spelled, they come back for review like any other word.
- The lesson says honestly that some words, like lemon, break the rule.
- Records are append-only: `lessons.jsonl` beside `attempts.jsonl`. An answer notes the lesson it slipped on (`slip`).

## Adding a lesson
Add it to `TEXT` in `src/lib/lessons.js` with its words, and its id to `LESSON_IDS` in `src/lib/page-tools.js`. A
lesson that isn't about one letter or two needs its own kind of sorting question, and its own `slip`.

## Acceptance criteria (verifiable)
- [x] `npm test`: every word fits the rule and is complete; which mistakes count; when a lesson is suggested; the
      exercise's mix; records; every line made ahead of time; every button has a tool.
- [x] In the browser with a made-up student: lesson, exercise, a lesson opened from a question and back, the end of
      the round, Progress and records; with a remote's keys only as well.
- [ ] On the TV: saying "one" and "two" from the couch.
- [ ] A child takes the lesson and does the exercise, and the grown-up says what to change before the next one.
