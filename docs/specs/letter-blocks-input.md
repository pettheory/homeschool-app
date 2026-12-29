# Letter blocks & keyboard input for spelling

- **Slug:** letter-blocks-input
- **Status:** building   <!-- draft → ready → building → done -->
- **Owner:** dnichol

## Problem / why
Spelling currently relies on the voice pipeline (mic → recognizer → letters), which is the
hardest input channel (mishears, latency). Kids should also be able to spell **hands-on**:
tapping/dragging letter blocks or typing on a physical keyboard. Multiple modalities keep a
round moving when the mic struggles and suit different learners.

## Outcome
During a spelling attempt the child sees a bank of letter blocks and can (a) click a block,
(b) drag it onto the answer row, or (c) type letters on the keyboard — all appending to the
same answer tiles the voice path fills. Voice input keeps working alongside. Grading stays
with the deterministic tolerance engine.

## Scope
- **In:**
  1. **Letter bank** (`src/screens/spelling.jsx` + a pure helper in `src/lib/`): blocks for
     each letter of the target word (duplicates included — "because" has two E blocks) plus
     3–5 decoy letters drawn from `PHON.partners` (sound-alike confusables), shuffled.
     A block grays out when used; **undo** re-enables the block it consumed; **start over**
     resets the whole bank. Bank renders during the `spell` and `fix` phases.
  2. **Click + drag:** clicking an available block appends its letter to the answer row;
     dragging a block and dropping it on the tile row does the same (HTML5 drag or pointer
     events — implementer's choice; appending is sufficient, no slot-targeting needed).
  3. **Keyboard:** while in the `spell` phase (and no other element focused), letter keys
     A–Z append, Backspace = undo letter, Enter = "I'm done". In the `fix` phase a letter
     key fills the fix slot (same as the demo chip path).
  4. **Pedagogy — input source matters (non-negotiable):** track how each tile was entered
     (`voice` vs `hand`). The sound-alike **confirm gate exists to forgive the MIC**, so it
     applies **only to voice-entered letters**. A hand-entered (clicked/dragged/typed)
     sound-alike substitution is a genuine mistake → normal incorrect flow, never the
     "the mic couldn't tell B from P" messaging. Extract this as a pure, tested function
     (e.g. deriving per-tile states from `PHON.evalSpelling` ops + a sources array).
  5. **Tests:** unit tests for the pure parts — bank building (duplicates, decoys from
     `PHON.partners`, no target letter dropped), used/available transitions under
     push/undo/reset, and the source-aware confirm-gate derivation (voice slip → confirm;
     hand slip → incorrect).
- **Out:** changing the voice pipeline or grading engine; touch-screen multi-drag polish;
  reading mode; rewarding/penalizing one modality over another.

## Approach
Reuse the existing seams: `pushLetter`/`undoLetter`/`startOver`/`evaluate` in
`src/screens/spelling.jsx` are the single append/remove path — blocks, drag, and keyboard
all call them (with a `source` tag). `deriveTileStates` already maps `PHON.evalSpelling`
ops to tile states; extend it to consider sources. Follow the `window.*` attach pattern for
any new lib (e.g. `window.LetterBank`), match the arcade-kit styling of existing tiles
(`window.Tile`), and keep `PHON` the only grader (see CLAUDE.md "Pedagogy & AI usage").

## Acceptance criteria (verifiable)
- [ ] `npm test` covers: bank contains every target letter occurrence + 3–5 `PHON.partners`
      decoys; click/undo/reset state transitions; source-aware gating (voice B→P slip ⇒
      `confirm`, hand B→P ⇒ `incorrect`). All existing tests still pass.
- [ ] `npm run build` passes.
- [ ] Observable in the app: blocks render in a spelling round; clicking fills tiles and
      grays the block; Backspace/Enter/letter keys work; dragging a block onto the row
      appends its letter; the mic path still works with the confirm gate intact.
- [ ] Voice-entered sound-alike slips still trigger the confirm gate (regression-guarded).

## Notes / open questions
- Keyboard listener must not swallow keys when the Voice Lab/demo inputs are focused —
  gate on `document.activeElement`.
- Keep block size touch-friendly (this runs on tablets).

## Saying the word again (added 2026-12-29)
A child asked for one letter often says the whole word again. After "ridge" (box 1 left open), saying
"bridge" filled the box with B and then hung R, I and D on the end, because every letter was taken as
carrying on. `LetterBank.listener` now decides, only when a letter comes and the boxes are full:
- **They started over** when what they said since matches the start of the row, or when they tapped
  "Say it" (or Done) on a full row and say it differently. The new go takes the old one's place.
- **Otherwise it is a letter too many**, and shows as one, up to three. That stays on purpose: dropping it
  would mark "bridgee" right.

It compares what was said with what was said before, and never fills in a letter nobody said.
