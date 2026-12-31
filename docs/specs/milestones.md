# Milestones: tell FamilyOS when something has been learned

- **Slug:** milestones
- **Status:** building   <!-- draft → ready → building → done -->
- **Owner:** dnichol

## Problem / why
School is a kid's job, and hard work can pay (owner's decision, 2026-12-24). FamilyOS holds the money and
pays only for milestones a parent approves. Word Lab knows when one is reached, but doesn't say so.

## Outcome
A student learns most of a level, or practises for a full week. FamilyOS hears about it once, and a parent
decides there whether it earns anything. The student sees nothing new in Word Lab. A grown-up can see what
was sent.

## Scope
- **In:** noticing a milestone, sending it once, a switch per student, a record of what was sent.
- **Out:** money of any kind; approving (FamilyOS does that); the day's school work, goals and summaries;
  milestones for lessons, school books or stars; telling the student.

## What counts (owner's decision, 2026-12-29)
- **A level learned:** at least 80% of a reading, spelling or math level is learned at the same moment. That is
  the green bar on Progress at 80%. "Learned" is `LEARNED_BOX` in `stars.js`: right first time at each review,
  over ten days or more. Not 100%: words slip and come back, so many students would never get there.
- **Any level counts, not only the one they are on.** After moving up, the old level's words keep coming back
  for review, but the ones never seen stop coming as new (see the open question). While a student is on a school
  book its new words come first, so their levels take longer.
- **A full week of practice:** 4 days in one week, Sunday to Saturday like "This week" in Time and records. A
  day counts once 6 questions have been answered (a usual round), right or wrong, any subject, the words sorted
  in a lesson's exercise included. It counts as soon as the fourth day does.

## Rules
- **Once each.** One milestone per child for each level of a subject and for each week, for good. Forgetting
  words later takes nothing back.
- **Worked out from the saved answers,** on the server, never by the browser and never by an AI.
- **Off until a grown-up turns it on** for that student, on the Edit page. Turning it on also sends what was
  reached before, and the page says how many that is. Disconnecting a student from FamilyOS turns it off.
- **Who it's about** is the child's FamilyOS id (`familyId`, such as `P2`), from the link made on the first
  visit ([familyos.md](familyos.md)). A child may have made that link, so the switch shows the id for a grown-up
  to check. No link, nothing sent.
- **What is sent:** that id, what was reached (the subject with the level's number and name, or that it was a
  week), and when. Never a name, an answer, a score or an amount. It goes to FamilyOS at home and nowhere else.
- **Never money.** Word Lab doesn't show, suggest or know an amount. Every milestone is sent as
  `approvedBy: "app"`, which FamilyOS holds for a parent. Word Lab never sends `"parent"`.
- **FamilyOS off, slow or refusing changes nothing here.** Sending is apart from saving answers. What wasn't
  taken is tried again later, also after a restart.

## Approach
- `server/milestones.js`: `reached({ attempts, lessons })`, plain and tested on its own, and the sender. A minute
  after starting and every five minutes, for each student who is linked and switched on, it posts what was
  reached and not sent yet, one at a time. An answer of `{ ok: true }` is written down. Anything else waits for
  the next time, and doesn't hold up another student.
- `words.js` and `math.js` export what they attach to `window`, so the server can read the levels.
- `POST {FAMILYOS_URL}/api/learning/:kid/milestones` with `Authorization: Bearer {FAMILYOS_KEY}`:
  ```json
  { "milestoneId": "P2:word-lab:spelling-3", "kind": "skill-mastered", "title": "Spelling level 3 learned: Vowel teams",
    "approvedBy": "app", "at": "2027-02-11T16:20:00.000Z" }
  { "milestoneId": "P2:word-lab:week-2027-02-07", "kind": "week-complete", "title": "A full week of practice",
    "approvedBy": "app", "at": "2027-02-11T16:20:00.000Z" }
  ```
  `milestoneId` is the same however often it is sent, and FamilyOS counts it once. It uses the child's id, not
  the player's, so removing a player and starting again can't earn a level twice.
- `server/student-store.js`: `milestones.jsonl` beside the answers, append-only, one line per milestone FamilyOS
  took. `settings.milestones` is the switch: false by default, and only kept while linked.
- `GET /api/students/:id/milestones` → what was reached, and when each was sent. Not reachable from a child's
  address.
- `src/screens/students.jsx`: the switch, and what was sent or is waiting, beside "Opens from FamilyOS".
- `.env`: `FAMILYOS_KEY` and `FAMILYOS_URL`, already there for [familyos.md](familyos.md). In FamilyOS the key
  needs `learning:write`.

## Acceptance criteria (verifiable)
- [x] `npm test`: 80% and just under; an earlier level finished after moving up; words that slip; when it was
      reached; each subject apart; 3 and 4 days, short days, and a week that ends on Saturday.
- [x] `npm test`, against a fake FamilyOS the test starts: the exact request; sent once, also after a restart and
      when the answer got lost; waiting while it is off, refuses or answers nonsense; off by default; nothing
      without a link; no name, answer or amount in anything sent.
- [x] A child's address can't switch it on or read it.
- [x] Saving an answer is the same with FamilyOS off (tried in the browser run below).
- [x] `npm run build` passes. In the browser, with a made-up student and a fake FamilyOS: switch on, see it sent.

## Notes / open questions
- **Open, for the owner: does 80% of a level still fit?** It was agreed when a level had about 16 words, and took
  about 5 to 11 weeks in simulated school-day practice. Levels now have 50 to 72 words or questions. Simulated
  again on level 3, 5 days a week, 85% right first time: with 12 questions a day it takes about 3 to 10 months a
  subject, and with 6 a day more than a year. A student who moves up as soon as it's offered (from 20 words known
  well) almost never got there in a year, however good, because the rest of the old level stops coming. The full
  week doesn't depend on any of this.
- FamilyOS records milestones already, but a parent can't approve or pay one there yet. Until then they wait.
- Later, if wanted: a part of a school book as a milestone.
