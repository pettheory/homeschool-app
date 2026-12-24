# The Star shop

- **Slug:** star-shop
- **Status:** building   <!-- draft → ready → building → done -->
- **Owner:** dnichol

## Outcome
Students spend their stars on things for Bolt: hats, a cape, a rocket, a frog who comes along. What Bolt
wears shows in every round.

## Stars never become money
Owner's decision, 2026-12-24. **Milestones** can earn cash, through FamilyOS and a parent's yes; stars
can't. Stars pay for every small step, so a price on them would reward clicking through easy rounds. The cash
side isn't part of Word Lab, and nothing about money appears on a student's pages.

## Rules
- A student has the stars they earned minus the stars they spent. Both are worked out from saved lines
  (`attempts.jsonl`, `purchases.jsonl`), never stored as a total. Nothing takes away what was earned: Progress
  shows both.
- **The server decides.** It knows the price and works out the balance; the browser only names the thing.
- Trying things on is free. Buying puts the thing on. One thing per place: a crown takes the hat's place, and
  the hat is still theirs.
- Nothing runs out, wears off, goes on sale or is left to luck. No timers and no surprise boxes.
- What was paid is saved with each purchase, so changing a price later changes nobody's balance.
- Never remove or reuse an id in `src/lib/shop-items.js`: something a child bought would disappear.

## Prices
10 to 80 stars. A round of six, all right first time, earns 18, so the first round can buy something and the
castle takes about five.

## Out of scope
Sending things back; gifts between students; new things for sale made by a grown-up in the app.

## Acceptance criteria (verifiable)
- [x] Store tests: price and balance checked on the server; no buying twice; wearing only what's theirs.
- [x] Stars earned before the shop are all there to spend (`test/students.test.js`).
- [x] In the browser: try on, buy, too few stars, and what Bolt wears showing in a round.
