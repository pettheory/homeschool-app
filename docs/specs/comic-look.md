# The comic look, stars and drawings

- **Slug:** comic-look
- **Status:** building   <!-- draft → ready → building → done -->
- **Owner:** dnichol

## Outcome
Every page is a comic: thick black lines, flat colour, printed dots. Each word a player gets
puts its picture in the progress bar at the top and joins their collection for good.

## Rules
- Everything shared is in `src/screens/comic-kit.jsx`. A page is `<ComicPage>`, calls `usePage()`,
  and wraps what Bolt can point at in `<Part id>`.
- Letters are lowercase Andika, a typeface made for new readers.
- Reading never shows the picture before the word is read. Spelling never shows the word, and no
  hint may contain it (`test/words.test.js` checks).
- One thing at a time: a hint, "Show me" and "Skip it" appear only after a miss.

## The top of a round
- **Profile icon:** the student's picture on their seat's colour. Tapping it opens their card: name,
  stars, words collected, and "Switch player". A guest gets a plain figure.
- **Progress bar:** one box per word. Yellow (or the [theme](themes.md)'s colour) is now, green with a picture is a word they got, grey is
  one to come back to. Grey is never called wrong.

## Stars
Worked out from saved answers, never stored, so they can't drift (`score` in `src/lib/stars.js`). They are
spent in the [Star shop](star-shop.md).
- 3 for right first time, 1 with help, 5 more when a word or math question is learned.
- Each pays once a day in each skill, so replaying earns nothing. A wrong answer never takes stars away.

## Drawings
`src/lib/word-art.js` has 22 word drawings, written as code by Claude: no image files and no cost
to show. Other words fall back to an emoji. To add one, draw it on a 200×180 canvas and give it a scene.

## Up to four students
One card per seat. Removing a student keeps their progress on disk and frees the seat.
