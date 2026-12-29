# The math games

- **Slug:** math-game
- **Status:** building   <!-- draft → ready → building → done -->
- **Owner:** dnichol

## Problem / why
Word Lab had two games, both about words. The owner wanted a third, and math fits what the app already does
well: hearing an answer, being kind about slips, and bringing back what a child missed.

## Outcome
A student can play a math round that shows *why* an answer works, and it counts toward the same stars,
review and records as reading and spelling. All three concepts are built (owner's decision, 2026-12-24).

## The games
1. **Cut the tray:** times. 6 × 15 is a tray of cookies; cutting it at 10 makes 60 and 30. Cutting is
   offered, never required.
2. **Frog jumps:** adding and taking away on a number line, in any jumps the child likes. "I know it!"
   goes straight to the answer.
3. **Corner shop:** give change by counting up from the price to what was paid. Any coins that make the
   right amount are right.

## Rules
- **An AI never grades math.** The answer is worked out in `src/lib/math.js`, like spelling.
- **Number words that sound alike get a question, never a wrong mark.** 13 and 30, 15 and 50, 19 and 90: when
  one of a pair is heard and the other is the answer, Bolt asks "Which did you mean?" (as with B and P).
  Any other number is written down as heard, and nothing is checked until Done.
- Every answer can be spoken, tapped or typed. No timer.
- After a right answer, in every game, the next question comes by itself after 5 seconds. Next goes there at once.
  It waits for Bolt to finish his line and for an open card or the tour, and starts again when anything is pressed.
- A wrong answer shows where to look, not the answer. "Hint", "Show me" and "Skip it" appear only after a miss.
- Math has its own level, 1 to 6, set by a grown-up. Levels are suggested, never changed by themselves.
  A student made before math starts at the level a new student of that age would get.
- Questions come back on the review schedule words use. 6 × 15 and 15 × 6 are one fact.
- Stars, practice time and the day-by-day record work as they do for words. Old records stay readable.
  Math isn't part of the word collection.

## How a question is saved
Its key says it all: `6x15`, `47+28`, `52-17`, `5.00-3.35` (paid, then price). Any well-formed key can be
read back, so a question can leave the list without spoiling old records. Each level has 10 to 20 trays,
24 frog jumps and 16 shop questions, easier ones first. A long round of one game runs on into the levels next door.

## Scope
- **In:** the three games, their levels and questions, guest rounds, review, stars, records, and the tools
  for live conversation in guest rounds.
- **Out:** fractions; word problems; live conversation in students' rounds.

## Acceptance criteria (verifiable)
- [x] Unit tests: every question's answer; sound-alike numbers ask; the till can always make the change.
- [x] The server accepts every question's key. Students saved before math still load, with the same stars.
- [x] No AI in the math code (`test/eval-policy.test.js`).
- [x] `npm test` and `npm run build` pass.
- [x] In the browser: a full mixed round, with answers and time saved; each game by tapping and with a
      stand-in microphone.
- [ ] A person plays a round of each game by voice.
