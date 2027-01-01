# Student profiles — each child gets their own levels, words and progress

- **Slug:** student-profiles
- **Status:** building   <!-- draft → ready → building → done -->
- **Owner:** dnichol

## Problem / why
Every round is the same 14 words for "a 9–10 year old", in the same order, and nothing is
remembered. Children of different ages need different words, and a child reads at a different
level than they spell. Without a record we can't bring back the words a child missed.

## Outcome
The app opens on "Who's playing?". Picking a child opens their own page: Bolt in what they've bought,
their stars, a big button for their usual round, and each game by name. Rounds are at *their* reading,
spelling and math levels, mixing what's due for review with what's new. A parent can see what each child
has learned and which words are giving them trouble.

## Scope
- **In:** create / edit / archive up to four students; separate reading, spelling and math levels (1–6);
  leveled words with a picture and a sentence; saved attempts; spaced review; a progress view;
  a guest mode that saves nothing.
- **Out:** live conversation with an AI ([live-helper.md](live-helper.md)); accounts or passwords; syncing off this computer; parent-authored word lists;
  automatic level changes (we suggest, a parent decides); links to other systems.

## Rules
- **This repo is public. Student data never enters it.** Records live in `.data/` (gitignored,
  test-guarded). A child's name, age and history are never sent to an AI or voice provider.
- The API is same-origin only (no CORS) and listens on 127.0.0.1.
- Removing a student archives the folder; nothing is destroyed from the UI.
- Test-bar answers ("stand-in for the child's voice") are never saved, and the test bar is
  hidden while a student is playing.
- Spelling must not show its answer: the clue is a picture plus a sentence with the word blanked.
- Grading is unchanged: PHON for spelling, PHON + optional judge for reading. Math: [math-game.md](math-game.md).
- An answer that was right counts even if the child closes the round before pressing Next.

## The usual round
A grown-up picks it: everything (reading, spelling and math in turn), words, or one subject. New students get
everything; students made before math keep what they had.

## How review works (`src/lib/stars.js`)
Each word+skill (or math question) sits in a box 0–5, due again after 0, 1, 3, 7, 14, 30 days.
- Right first time, no hint: up one box (a brand-new word starts at box 2).
- Right after a miss or hint: box 1. Not right: box 0.
- Practising again before a word is due never promotes it, so replaying a round can't fake mastery.
- Learned = box 4 or higher.
- Each level is cut into steps of about 16 ([level-steps.md](level-steps.md)).
- Ready for the next level: 80% of the level solid, or 20 words solid with nine in ten lately right first time.

## Acceptance criteria (verifiable)
- [x] Unit tests: store validation, path-traversal ids, archive, review scheduling, round building.
- [x] Data tests: syllables join to the word; each sentence contains its word once; no repeats.
- [x] HTTP test: no `Access-Control-Allow-Origin` header on student routes.
- [x] `npm test` and `npm run build` pass; the flow works in the browser end to end.
