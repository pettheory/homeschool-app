# Word Lab — Reading, Spelling & Math

A browser-based, voice-driven AI tutor that helps a 9–10 year old practise
**reading fluency**, **spelling** and **math**. A parent/dev configures a session; the
child plays mostly hands-free using their voice.

The look is a comic: every word a player gets puts its picture in the bar at the top.

---

## What it does

- **Spell it** and **Read it** rounds, and three math games (**Cut the tray**, **Frog jumps**, **Corner
  shop**), for up to four students, each with their own levels, stars and word collection. Or a **guest
  round** for trying things out.
- **The Star shop:** stars buy hats, scenery and friends for Bolt. They never turn into money.
- **Forgiving checks.** The tolerance engine (`src/lib/phonetics.js`) decides. When spoken letters
  (B/P/D/E) or numbers (15/50) sound alike it asks which was meant instead of marking it wrong.
- **Bolt's voice** is Gemini, or ElevenLabs with `BOLT_VOICE=elevenlabs`. If that fails, the browser's
  voice speaks and the page says why. Compare voices under *Guest round → Bolt's voice*.
- **The reading judge** (`/api/judge`) is a cheap AI that can only make a reading verdict kinder.
  Spelling and math are never checked by an AI.
- **Talk to Bolt** (guest rounds, for grown-ups): a live conversation through OpenAI or Gemini that
  can explain the page, light up parts of it and press its buttons.
- **AI costs** compares the two and shows what every conversation did and cost.
- Keys stay in `.env` on the server. `/api/config` reports only whether each one is present.

> **Browser:** use **Google Chrome**. The Web Speech API (mic) only works in a
> secure context — that means **HTTPS or `localhost`**. A dev server reached over
> the LAN (`http://192.168.…`) will not get mic permission.

---

## Run locally

```bash
npm install
npm run dev        # Vite (5173) + Express (3001) together
```

Open **http://localhost:5173** in Chrome. `localhost` is a secure context, so the
mic works. No API keys are needed: a voice on this computer speaks and the built-in rules check.

Frontend only (no server): `npm run dev:client` (Bolt uses the browser voice; the
`/api` engines are unavailable without the server).

---

## Configure API keys

All keys live in a single **`.env`** file at the project root (gitignored; never
committed). Copy the template and fill in only the engine(s) you want to turn on:

```bash
cp .env.example .env   # already done if .env exists
```

| Key | Turns on | Used by |
|-----|----------|---------|
| `ELEVENLABS_API_KEY` | Bolt's voice, if you choose it over Gemini | `/api/tts` when `BOLT_VOICE=elevenlabs` |
| `OPENAI_API_KEY` | *Lab testing only:* the other side of Talk to Bolt, the voice test below, and the reading judge if you choose it | `/api/live` (`gpt-live-1.2` with `gpt-6-luna`), `/api/transcribe`, `/api/judge` when `TEXT_PROCESSING_MODEL=gpt-5.4-nano` |
| `GEMINI_API_KEY` | **Bolt's voice**, Talk to Bolt, reading judge (guest rounds). **Needs billing on its Google project** | `/api/tts` (`gemini-3.8-flash-lite-tts`); `/api/live` (`gemini-4-live`); `/api/judge` (`gemini-3.5-flash-lite`) |
| `GOOGLE_STT_API_KEY` | *(optional, unused)* Google Cloud Speech-to-Text | not wired — STT is the browser Web Speech API today |

Model names, Bolt's voice, and the backend port are also set in `.env`
(`TEXT_PROCESSING_MODEL`, `OPENAI_LIVE_*`, `GEMINI_LIVE_*`, `BOLT_VOICE`, `GEMINI_TTS_*`, `ELEVENLABS_*`,
`LOCAL_VOICE*`, `SERVER_PORT`). After editing `.env`, **restart `npm run dev`** — the Express server
reads it at boot. The active config is visible at `http://localhost:3001/api/config`.

---

## Testing & CI

- **Unit tests** (`npm test`, vitest): cover the tolerance engine, students and stars, the words, the math, the shop, Bolt's page tools, and the
  cost log. Fast, offline, no keys. `npm run test:watch` for TDD.
- **CI** (`.github/workflows/ci.yml`): runs `npm run build` + `npm test` on every push/PR —
  the gate a routine's PR must pass before a human merges.
- A local **Stop hook** (`.claude/settings.json`) re-runs unit tests when you've changed
  `src/`, `server/`, or `index.html` this turn. Remove that hook block to disable.

### The synthetic speaker (integration)

`scripts/synthetic-speaker.mjs` tests the reading pipeline with **generated speech
instead of a human**: it synthesizes each "child" utterance with Bolt's voice, sends
the audio through real STT (`/api/transcribe` → OpenAI), and judges the result —
asserting the verdict end-to-end.

```bash
npm run dev        # in one terminal (needs an OpenAI key and one for Bolt's voice)
npm run test:voice # in another → prints a PASS/FAIL table, exits non-zero on failure
```

Each row shows what was spoken, what STT heard, and the verdict — so you can spot
where speech→text→judge drifts. Edit the `CASES` array to add words/utterances.
(The live game still hears the child via the browser Web Speech API; this harness
uses a server STT so it can run headless, validating the judge + speech realism.)

### Bolt's voice

Gemini speaks by default. If it can't (no billing, no internet, too slow), a voice model on this computer
takes over for a minute, then Gemini is tried again. The home page says why. If the local model isn't
running either, the browser's own voice speaks.

The local model is any speech server that answers like OpenAI's, at `LOCAL_VOICE_URL`. We use
[Kokoro](https://github.com/remsky/Kokoro-FastAPI) in Docker on port 8000; a new line takes about 1 to 4
seconds on a laptop's processor. Lines already said are kept in memory, and the next spelling word's line is
made early, so most start at once. To switch to it: *Try it as a guest → Bolt's voice → This computer* for one
browser, or `BOLT_VOICE=local` in `.env` for all.

### Student profiles

The app opens on **Who’s playing?**. Each student has a page of their own to pick a game, their own
reading, spelling and math levels and round settings. Every answer is saved so what they missed comes back (the schedule is in
[docs/specs/student-profiles.md](docs/specs/student-profiles.md)). Guest rounds save nothing.

**Progress → Time and records** shows what a student did each day and how long it took, and saves it as
a spreadsheet ([docs/specs/learning-records.md](docs/specs/learning-records.md)).

Records live in `.data/students/` on this computer: `profile.json`, `attempts.jsonl`, `time.jsonl`,
`purchases.jsonl`, `lessons.jsonl` and `milestones.jsonl` per child. The folder is gitignored. FamilyOS can back it up (below); until that is
running, **back it up yourself**. Removing a student moves their folder to
`.data/students/_archived/`. Names and history are never sent to a voice or AI provider. The API
listens on this computer only, but Vite serves the app (and passes `/api` through) on every network
interface, so any device that can open the app can also see student records.

### Works with FamilyOS

FamilyOS is a family hub, a separate project. Word Lab runs fine without it. With it:

- **Backups:** its home server copies the students' records and checks that the copy restores.
- **One voice server:** both can speak through the same local Kokoro.
- **Milestones:** FamilyOS hears once when a student learns a step of a level or practises for a full week, so a parent
  can decide there what it earns. Off until a grown-up turns it on for a student (Edit), and no name or answer is
  sent ([docs/specs/milestones.md](docs/specs/milestones.md)).

`service.json` tells the home server what to copy, how to start Word Lab and how to check it is up
(`/api/health`). To connect them, add Word Lab to `services` in the home server's `homeserver.json`.
`"run": false` means back it up, but don't start it:

```json
{ "root": "<this folder>", "run": false }
```

### Talk to Bolt, and what AI use costs

*Try it as a guest*, then use the panel on the right. It starts on Gemini. For lab testing, switch to
OpenAI at any time, even mid-conversation. *Compare costs* shows both side by side, with CSV downloads.

Every conversation, spoken line and judge call is logged in `.data/live/` (gitignored, kept 90 days):
timing, tools and the provider's own usage counts. No audio, and what was said only if you turn that
on. Costs are **estimates** from the dated price list in `src/lib/live-cost.js`; add the real bill on
the same page to check them. No new conversation starts once the day's estimate reaches
`LIVE_DAILY_LIMIT_USD` (default $2). Rules, and why it is off for students:
[docs/specs/live-helper.md](docs/specs/live-helper.md).

### Spelling input

Letters can be spoken, tapped, dragged or typed. The sound-alike check forgives the mic only: a B/P
mix-up the child tapped or typed counts as a mistake.

### Session capture & replay (real-mic bug reproduction)

Mic bugs (a missed or late letter) vanish the moment they happen — the audio and
recognizer events are gone before you can look. **Session capture** saves them so a
failure can be analysed after the fact, replayed through the server STT, and promoted
into a regression test.

> **Privacy (non-negotiable): a child's voice never leaves this machine.** Capture is
> **OFF by default**. It only records when a parent/dev has **armed the Mic Console**
> (in the panel beside a guest spelling round) *and* starts the real mic. Captures are written
> under **`.captures/` (gitignored)** — audio is **never** committed or uploaded.

**1 · Capture.** In a guest spelling round, turn on the Mic Console and tap **Say it**. Alongside
speech recognition, the browser records the mic audio (`MediaRecorder`, webm/opus). When the
mic stops (you tap stop, or the attempt is evaluated) it POSTs to `/api/capture`, which writes:

```
.captures/<ISO-timestamp>-<word>/
  audio.webm    the recorded mic audio
  events.json   this session's mic-event slice (interim/final/emit/restart/error)
  meta.json     { word, tiles, startedAt, endedAt, userAgent }
```

`GET /api/captures` lists the folders. (The API runs as a Windows service — after deploying
this, restart `word-lab-api` so it serves `/api/capture`.)

**2 · Replay.** Run a capture back through the server STT and compare what each "ear" heard:

```bash
node scripts/replay-capture.mjs .captures/<folder>            # needs the dev server (OPENAI_API_KEY)
node scripts/replay-capture.mjs .captures/<folder> --no-stt   # offline: browser-vs-target only
```

It prints a table — **target word · letters the browser emitted live · letters server STT heard
· match** — and **exits non-zero when the browser-emitted letters ≠ the target** (a reproducible
mic slip), so it can gate automation. The STT column is additive; with no server it degrades
gracefully to the offline browser-vs-target verdict.

**3 · Promote to a test.** For an interesting failure, copy the `final` transcripts from that
capture's `events.json` into `test/phonetics.test.js` as **transcript-level** regression cases —
e.g. `expect(PHON.parseLetters('bee ee see ay ess ee')).toEqual([...])` or an `evalSpelling`
assertion. This keeps the regression in the repo **without** committing any audio; audio-level
replays stay local via the CLI above.

---

## Deploy to Vercel (static)

Vercel can host the pages, but not `server/`: with the pages alone there are no students, no
Gemini or ElevenLabs voice and no Talk to Bolt, only guest rounds with the browser's voice.

```bash
npm i -g vercel      # if needed
vercel               # first run links/creates the project
vercel --prod        # production deploy
```

Or connect the GitHub repo at vercel.com → it auto-detects Vite (`vite build` →
`dist/`). `vercel.json` is already configured.

To host everything, run `server/` somewhere that keeps files (it stores `.data/`) and put a login in
front of it: student records have no password of their own.

---

## Project layout

```
src/lib/         phonetics (tolerance engine) · letter-bank · words · math · word-art · students ·
                 stars + shop-items (also used by the server) · records + play-time ·
                 page-tools · live + live-openai + live-gemini + live-cost · voice · judge · capture
src/screens/     comic-kit (the look) · students · play (a student's page) · star-shop · round ·
                 spelling · reading · math-kit + math-tray + math-frog + math-shop · finish · records ·
                 setup (guest choices) · cards · live-panel · costs · voice-lab
src/App.jsx      which page is showing, the round in progress, saving answers
server/          index (voice, judge, config, captures) · student-* · live-* · capture-store
docs/specs/      the rules, one file per feature
scripts/         synthetic-speaker (reading harness) · replay-capture (capture replay)
```
