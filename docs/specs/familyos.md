# Opening Word Lab from FamilyOS

- **Slug:** familyos
- **Status:** building
- **Owner:** dnichol

## Problem / why
FamilyOS gives each child a page of their own on the TV, a tablet or a computer. Word Lab is a separate
app with its own address, so getting to it means leaving that page, typing an address, and picking who's
playing.

## Outcome
A child presses Word Lab on their own page and lands on their own games. Back, or "Back to my page",
returns them there. It feels like one app, and each project keeps its own code and server.

## Scope
- **In:** a door for FamilyOS's home server, a child's address, matching children to players, the way back.
- **Out:** sending the day's school work or goals to FamilyOS (milestones: [milestones.md](milestones.md)); live conversation; typing with a remote.

## Approach
- **The door** (`server/family.js`). The same server also listens on port 2420, on this computer only, once
  `FAMILYOS_KEY` is in `.env`. FamilyOS passes `/learn/:kid/…` on with that key; anything without it is
  refused. It serves the built app from `dist/`, so **`npm run build` is what puts a change on the TV**.
- **What a child's address reaches.** The list is short: that child's own answers, time and purchases, what
  Bolt wears, and Bolt's voice (only the one chosen for this home). Other students, AI
  conversations, costs and recordings are only on Word Lab's own address, and so are names and levels.
- **Who's who.** The first visit asks once which player this is. Picking one keeps their stars and progress;
  "Start new" makes one with the name from FamilyOS and levels from their age. The link is `familyId` in the
  player's profile. A grown-up undoes a wrong choice with Disconnect on the Edit page.
- **In the page** (`src/lib/family.js`). `window.Family` is set only at a child's address: there's no "Who's
  playing?", a student's own page is the first page, and leaving goes back over Word Lab's own steps, so the
  TV's Back button has nothing extra to undo.
- **Addresses** are relative (`api/…`), so the same pages work in both places. A test keeps it that way.

## Switching it on
1. Add the service in FamilyOS, which makes the key. Put it in Word Lab's `.env` as `FAMILYOS_KEY`.
2. `npm run build`, then restart the server.

## Acceptance criteria (verifiable)
- [x] `npm test` covers the key, what each address can and can't reach, linking, and the way back.
- [x] Through FamilyOS's own forwarding: first visit, a returning player, a new player, a round, Back from every
  page, leaving in the middle of a round with the answer saved, and Word Lab being down.
- [ ] On an Android TV box, from a child's page: a round with the remote and the microphone.

## Notes / open questions
- A child's address is not a sign-in: it says whose games to open, not who is playing.
- Word Lab has room for four players, test players included.
