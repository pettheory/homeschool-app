# A math game — the third game

- **Slug:** math-game
- **Status:** draft   <!-- draft → ready → building → done -->
- **Owner:** dnichol

## Problem / why
Word Lab has two games, both about words. The owner wants a third, and math fits what the app already does
well: hearing an answer, being kind about slips, and bringing back what a child missed.

## Outcome
A student can play a math round that shows *why* an answer works, and it counts toward the same stars,
review and records as reading and spelling.

## Concepts (the owner picks one to build first)
1. **Cut the tray:** multiplication. 6 × 15 is a tray of cookies; cutting it at 10 makes 60 and 30.
2. **Frog jumps:** adding and taking away on a number line, in any jumps the child likes.
3. **Corner shop:** money. Give change by counting up from the price to what was paid.

Suggested first: **Cut the tray.** The answer is one spoken number, and it grows from 2 × 3 to two-digit numbers.

## Rules (whichever is picked)
- **An AI never grades math.** The answer is worked out in code, like spelling.
- **Number words that sound alike get a question, never a wrong mark.** 13 and 30, 15 and 50, 19 and 90: when
  one of a pair is heard and the other would fit, Bolt asks "Which did you mean?" (as with B and P).
- Every answer can be spoken or tapped. No timer.
- A wrong answer shows where to look, not the answer. "Show me" and "Skip it" appear only after a miss.
- Math has its own level, 1 to 6, set by a grown-up. Levels are suggested, never changed by themselves.
- Facts come back on the review schedule words use. 6 × 15 and 15 × 6 are one fact.
- Stars, practice time and the day-by-day record work as they do for words. Old records stay readable.

## Scope
- **In:** one game, its levels and questions, a guest round, review, stars, records.
- **Out:** the other two games; fractions; word problems; spending stars (its own spec); live conversation in
  students' rounds.

## Acceptance criteria (verifiable)
- [ ] Unit tests: every question's answer; each sound-alike pair asks; review and stars for facts.
- [ ] Student records made before math existed still load, with the same stars and history.
- [ ] `npm test` and `npm run build` pass.
- [ ] In the browser: a full round by tapping, with answers and time saved.
- [ ] A person plays a round by voice.
