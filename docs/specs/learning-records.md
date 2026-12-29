# Learning records — what each student did, and for how long

- **Slug:** learning-records
- **Status:** building   <!-- draft → ready → building → done -->
- **Owner:** dnichol

## Problem / why
A family may need to look back on what each child practised, when, and for how long. Every answer was
already saved, but not the time spent, and there was no way to see one day or keep a copy.

## Outcome
**Progress → Time and records** shows a student's days, time, words and newly learned words for this
week, month, year, or everything, and saves them as spreadsheets.

## Scope
- **In:** time per student and subject (reading, spelling, math); the level each answer was given at; a day-by-day page; two CSV
  files (day by day, every answer); `service.json`, so FamilyOS's home server can back up the records.
- **Out:** time in guest rounds; editing the record by hand; printing; making the backups (FamilyOS's job); showing a
  removed student's record in the app (their folder is kept in `.data/students/_archived/`).

## Rules
- **Time means practice.** It counts only while a student's round is on the visible page and something
  is happening: a touch, a key, a new word, or the mic hearing words. After a quiet minute it stops
  until the next sign of life. Sleep and hidden tabs are left out (`src/lib/play-time.js`).
- Saved every half minute and whenever the round, subject or page changes. A stretch the server didn't
  take is sent again with the next one, as long as the page stays open.
- The record is append-only: `time.jsonl` beside `attempts.jsonl` (and `purchases.jsonl`, for the Star shop, `lessons.jsonl`, for lessons taken and words sorted, and `milestones.jsonl`, for what FamilyOS was told). Totals are worked out when the page
  is read (`src/lib/records.js`), never stored, so they can't drift from what happened.
- The server stamps the time and the student's level, not the browser.
- No time saved is shown as "–" and left blank in the file. It isn't the same as zero.
- A day counts as practised with at least one answer or a full minute.
- Children's records: local and gitignored, and never sent to an AI or voice provider.

## Acceptance criteria (verifiable)
- [x] Unit tests: idle, hidden and sleeping time; saving on skill change, round end and page close;
      day rows, totals, ranges; files, including names a spreadsheet would run as a formula.
- [x] Store and HTTP tests: bad time refused, level stamped by the server, archive keeps the time.
- [x] In the browser with a made-up student: time adds up, a failed save is sent again, both files.
- [x] The FamilyOS home server's backup of `service.json`'s folders restores the records byte for byte.
- [ ] A real child's round with the mic, checked against a clock.
