# Word Lab — project guide for Claude

Browser voice tutor that helps a 9–10 yo practise **reading**, **spelling** and
**math**. A parent/dev configures a session; the child plays mostly hands-free by voice.

## Stack & run
- **Vite + React** SPA (`src/`) + an **Express** backend seam (`server/`) for the real
  voice/AI engines. ES modules; screens attach to `window` (see `src/main.jsx`).
- `npm run dev` → Vite on **5173** + Express on **3001** (Vite proxies `/api` → 3001).
- `npm run build` (compile gate) · `npm test` (vitest unit tests) · `npm run test:voice`
  (integration harness: Bolt's voice→STT→judge; needs keys + a running dev server).
- Use **Chrome**: the mic (Web Speech API) needs a secure context (localhost/HTTPS).

## Architecture map
- `src/lib/phonetics.js` — **the tolerance engine** (`window.PHON`): the forgiving verdict
  authority for reading & spelling. Pure logic; covered by `test/phonetics.test.js`.
- `src/lib/voice.js` + `server/voice.js` — Bolt's voice (`window.VoiceEngine` → `/api/tts`): Gemini by
  default; Kokoro on this computer when that fails or by choice; then the browser's voice. Per-browser pick
  (the Voice Lab). Never falls back from one company to another.
- `src/lib/lines.js` + `server/voice-store.js` — what Bolt says most, made while nobody is playing and kept in `.cache/voice`
  (safe to delete), so it starts at once. A new fixed line belongs in `lines.js`.
- `src/lib/word-sounds.js` — each word's tricky letters, and its parts written the way Bolt should say them, for reading clues and
  spelling. A new word needs a line there, and a new part its sound in `exact-sounds.js`, so no voice has to guess.
- `src/lib/judge.js` — reading judge (`window.Judge`), guest rounds only: Gemini via `/api/judge`,
  reconciled with PHON (more-forgiving wins; **PHON stays the authority + fallback**).
- `src/lib/page-tools.js` — everything Bolt can do on a page (`window.PageTools`): the one tool list
  and prompt given to both live AIs. Screens register with `usePage()`; buttons and tools share functions.
- `src/lib/live.js` + `live-openai.js` / `live-gemini.js` — live conversation (`window.Live`), guest
  rounds only. `live-cost.js` holds the price list. See `docs/specs/live-helper.md`.
- `src/lib/play-time.js` + `records.js` — practice time and each student's day-by-day record. See
  `docs/specs/learning-records.md`.
- `src/lib/lessons.js` — short spelling lessons, the exercise that goes with each, and when to point back at one (`window.LESSONS`).
  What they say is in `lesson-text.js`.
  Screens: `lesson.jsx`, `sort.jsx`. See `docs/specs/spelling-lessons.md`.
- `src/lib/ears.js` — the page's own microphone (`window.Ears`): records from the tap and hands the sound to
  the recognizer (`startRealMic` in `index.html`), so no letter is lost while it opens or restarts.
- `src/lib/home-ears.js` + `server/hear.js` + `hearing/` — spelling heard by the home computer instead of the device
  (`window.HomeEars`), being compared with the TV’s recognizer. See `docs/specs/home-ears.md`.
- `src/lib/remote.js` — playing on a TV: where the remote's selection goes, and Back (`window.useRemote`,
  `useBack`). See `docs/specs/tv-remote.md`.
- `src/lib/math.js` — the math questions, their answers and how spoken numbers are heard (`window.MATH`).
  The games are `src/screens/math-*.jsx`. See `docs/specs/math-game.md`.
- `src/lib/level-steps.js` — each level in steps of about 16, shared with the server. See `docs/specs/level-steps.md`.
- `src/lib/students.js` — levels and building rounds. `stars.js` (review schedule, stars) and `shop-items.js`
  (prices) are shared with the server. See `docs/specs/star-shop.md`. `word-art.js` — the drawings.
- `src/screens/comic-kit.jsx` — the look. See `docs/specs/comic-look.md`.
- `src/lib/themes.js` + `src/screens/party.jsx` — themes (a new one each week, or the student's pick) and the celebration for
  a right answer (`window.THEMES`, `window.Party`). See `docs/specs/themes.md`.
- `src/lib/books.js` — the words in the family's own school books (`window.BOOKS`), read from `.data/books/books.txt`. A book's list
  **never** goes in this repo. See `docs/specs/school-books.md`.
- `server/index.js` — `/api/config`, `/api/tts`, `/api/judge`, `/api/transcribe`, `/api/capture`,
  `/api/students`, `/api/live`. Reads keys from `.env`; **never** sends keys to the browser.
- `server/family.js` + `src/lib/family.js` — opened from a child's page in FamilyOS, at `/learn/:kid/` on port 2420 (`window.Family`).
  It serves `dist/`, so `npm run build` is what updates the TV. API addresses in `src/` are relative. See `docs/specs/familyos.md`.
- `server/milestones.js` — what a student has reached, and telling FamilyOS once so a parent can approve it there. Off per student
  until a grown-up turns it on; never a name, an answer or an amount. See `docs/specs/milestones.md`.
- `service.json` — the FamilyOS integration: how its home server runs Word Lab and which folders it backs
  up. Keep it true.
- Config/keys in `.env` (gitignored; template `.env.example`).

## Pedagogy & AI usage (non-negotiable)
- **Realtime/LLM AI grades READING only.** Reading suits conversational coaching and a small
  slip is harmless. **SPELLING is always graded by the deterministic tolerance engine** + the
  sound-alike confirm gate — never by realtime or an LLM. A model that mishears B/P/D and then
  *asserts* right/wrong mis-teaches and can confuse the child; the deterministic engine never
  declares a wrong answer, it asks ("did you mean B or P?").
- **Math is never graded by an AI either**: `math.js` works it out, and numbers that sound alike (15/50) are asked about.
- **Stars never become money** (owner's decision, 2026-12-24). Milestones can earn cash, through FamilyOS and a parent.
- In spelling, AI may **voice Bolt** (TTS) and, in guest rounds, **talk**: explain, hint, press the
  page's buttons. It never evaluates the child's letters: it passes them on unchanged and relays what
  `check_answer` returns. See `docs/specs/realtime-reading-only.md` and `live-helper.md`.
- **Live conversation is off in students' rounds.** Provider terms restrict use by children; don't
  turn it on without the owner deciding. Student names and history never go to any provider.
- **Gemini is the default everywhere; OpenAI is for lab testing only** (owner's decision, 2026-12-23).
- **Bolt's voice is Gemini in every round** (same decision), with a grown-up present the whole time. It is sent only the page's own lines, never a name or anything a student said.

## Conventions
- Match the surrounding style; keep the `window.*` attach pattern. Don't add deps without need.
- Secrets only in `.env`. Never commit keys.
- **This repo is public, on purpose** (owner's decision, 2026-12-24). Features belong here, the FamilyOS
  integration included. Never publish, in files, commits or PRs: keys, a child's name or records, recordings,
  a home's addresses, device names or folder paths, or code from a private repo without the owner's yes.
  Read the whole diff before pushing.
- Verify before finishing: `npm run build` + `npm test`; for previewable UI, run the dev server.

## Autonomous loops (spec → build → review)
This repo is set up for Claude "routines" coordinated through **Git**:
- **Specs** are the source of truth in `docs/specs/*.md` (see `docs/specs/README.md` +
  `TEMPLATE.md`). Author them interactively with **`/spec`**.
- **Flow:** spec PR → *(build routine)* implements on a `feat/<slug>` branch **with tests** →
  feature PR → *(review routine)* reviews → **a human reviews & merges.**
- **Safety (non-negotiable):** loops **propose via PR only**. Never push to or merge the
  default branch. CI (`.github/workflows/ci.yml`) must be green before a human merges.
- Keep branches short-lived and PRs focused on a single spec.
