# Steps: a finish line every few weeks

- **Slug:** level-steps
- **Status:** building   <!-- draft → ready → building → done -->
- **Owner:** dnichol

## Problem / why
Levels grew from about 16 words to 50 to 72 words or questions. In simulated practice, learning most of a level
then took months, and a student who moved up early left the rest behind and never got there. A child needs to see
the end of something sooner than that.

## Outcome
Each level is a row of steps of about 16 words or questions. A student sees their steps fill up, and hears about it
when one is learned. FamilyOS is told about a learned step ([milestones.md](milestones.md)).

## How it works (`src/lib/level-steps.js`)
- A level's words are cut into steps in teaching order. In math, every step has some of all three games.
- **A step is learned** once 80% of it is, at the same moment ("learned" is `LEARNED_BOX` in `stars.js`). Then it stays
  learned, even if words slip later.
- **New words** come a step at a time. Moving up with a step at least half begun? Its last words still come first.
- **The bars** fill a little each time a word gets stronger, so they move from the first day. They are full only when
  the step is learned. They show on the student's page and on Progress.
- Worked out from the saved answers, never stored. If a level's words change, its steps do too.
- "Step", not "part": level 4 is called "Two parts", and school books have parts.

## How long it takes
Simulated, level 3, 5 days a week, 85% right first time, all three subjects in each round:

| A day | First step in each subject | Steps a subject in 30 weeks |
|---|---|---|
| 1 round of 6 | 6 to 11 weeks | 1 or 2 |
| 2 rounds of 6 | 3 to 7 weeks | 2 to 4 |

Moving up as soon as it's offered makes little difference now.

## Acceptance criteria (verifiable)
- [x] `npm test`: every level is cut into steps of 13 to 20, in order; 80% and one fewer; words that slip; what the bars
      show; new words by step; a half-done step finished after moving up, and one hardly begun left alone.
- [x] `npm run build` passes.
- [x] In a browser, with a made-up student: the bars, and the end of a round that finishes a step.
