# Spelling heard by the home computer

- **Slug:** home-ears
- **Status:** building
- **Owner:** dnichol

## Problem / why
On an Android TV box, spelling is heard by the box's own speech recognizer. It is made for sentences: when a
child spells slowly it drops letters, the first one most of all, and plays a sound each time it opens or gives up.
A child at the TV has a remote and nothing else, so a lost letter is hard to put right.

## Outcome
A child spells out loud at the TV, slowly or not, and every letter lands, the first one included. If a letter
wasn't clear, Bolt asks for it again instead of leaving it out.

## Scope
- **In:** spelling only, on any device that opens Word Lab. The two ways to listen side by side, with a switch
  and a record of the letters each one heard, until the owner has picked one.
- **Out:** reading and math, which stay with the device's recognizer. Keeping any sound. Any outside service.

## Approach
- `src/lib/home-ears.js`: the page listens through the device's microphone (on the TV box, the one built into
  it, not the remote), cuts the sound into one clip per letter and sends each one to `/api/hear`. It looks like
  the browser's `SpeechRecognition`, so `startRealMic` and the spelling page work the same either way.
- `server/hear.js`: passes clips to the letter reader, which has to be on this computer. `HEAR_URL` switches it
  on; `HEAR_COMPARE=1` shows the switch and writes `.data/hear/compare.jsonl`: the way, the word, the letters
  heard and how long each took. No name and no sound.
- `hearing/hear.py`: the letter reader. The sound part of Whisper (small) turns a clip into numbers, and
  `letters.npz`, made by `hearing/train.py` from made-up voices, says which of the 26 letters it is, or that it
  isn't one. Whisper's own guess is used only for several letters said quickly in one go.
- It reports letters, never whether they are right: `phonetics.js` still decides that, and still asks about
  letters that sound alike. The letter reader is never told which word is being spelled.
- If the home computer stops answering, the device's own recognizer takes over by itself.

## Acceptance criteria (verifiable)
- [x] `npm test` covers cutting letters apart, order, stopping, silence, a blocked mic, and the letter reader being off.
- [x] The server refuses a letter reader on another computer, and anything that isn't a short clip.
- [ ] On the TV box, with a real voice from the couch: the same words slowly, several times each way. Letters
      right, first letters lost, and the wait per letter, written down here.
- [ ] The owner has picked a way, and the switch is gone.

## Measured so far
With made-up voices it had never heard (33 voices, tested a quarter at a time): grown-ups 91% of letters right,
children 85%, across a room 87% and 81%, in noise too 76%. Most misses are pairs that sound alike (G/J, M/N, C/Z,
F/S). A letter takes 0.3 to 0.7 seconds to land after it is said. Real voices on the TV box are still to come.

## Notes / open questions
- The letter reader starts with `hearing/start.sh`, which also starts it again if it stops. Whatever starts
  the home's other programs can run it.
- Practice voices are made up. If children's letters are heard worse than grown-ups', a few minutes of the
  family's own letters would help most; that means keeping recordings on this computer, which is the owner's call.
