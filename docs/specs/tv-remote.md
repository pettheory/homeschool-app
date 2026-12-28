# Playing on a TV with a remote

- **Slug:** tv-remote
- **Status:** building
- **Owner:** dnichol

## Problem / why
Word Lab runs in the FamilyOS app on an Android TV box: the page loads, and that app lends it the box's
speech recognizer. But a TV has no mouse or touch. The browser's arrow keys move between buttons, yet a
new page started with nothing selected, the selection vanished whenever the button just pressed went away
(every used letter block), and Back left Word Lab from any page.

## Outcome
A child plays every game with the arrows, OK and Back, or by voice, without losing their place.

## Scope
- **In:** where the selection starts, where it goes next, a selection you can see from the couch, and Back.
- **Out:** opening Word Lab from a FamilyOS page and knowing which child it is (its own spec, once the
  handoff is agreed); typing a student's name with a remote (use a computer or tablet).

## Approach
`src/lib/remote.js`, used once in `src/App.jsx`.
- **Selection.** On when the device has nothing to point with, or after an arrow key. Off after a tap, a
  click or typing, so nothing changes on a computer or tablet. A new page starts on the mic in a round, on
  the first student on "Who's playing?", and otherwise on the page's main button. When the selected button
  goes away, the nearest one is selected. When an answer is all in, by hand or by voice, **Done** is
  selected, so a spoken answer takes one press to check. While the mic listens the selection waits for it.
- A TV's recognizer gives up after a few seconds of silence, with a sound, and opens again with another. So the
  spelling mic opens again by itself once, not over and over, and not at all once every box is full.
- **Back** goes up one page, using one step of browser history per page, added on the way in (Chrome skips
  steps a page adds after a Back). In a round it does what the End round button does, so a right answer still
  counts. An open card closes first. On the first page Back leaves Word Lab, as before.

## Acceptance criteria (verifiable)
- [x] `npm test` covers starting, moving on, waiting for the mic, staying off for mouse, touch and typing, and Back.
- [x] On an Android TV box: a spelling word and one question of each math game can be finished with the remote's keys only.
- [x] With a mouse, touch or a keyboard, no button is selected by itself.

## Notes / open questions
- Speech on a TV comes from the app showing the page. In a plain Android web view there is none, and Word
  Lab says so.
