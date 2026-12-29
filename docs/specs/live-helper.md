# Talk to Bolt — a live helper, with OpenAI and Gemini side by side

- **Slug:** live-helper
- **Status:** building   <!-- draft → ready → building → done -->
- **Owner:** dnichol

## Problem / why
A player should be able to ask Bolt out loud how a word works or how the app works, and have Bolt
show them on the page. Two providers can do this. We want to try both on the same page and see
which answers better and which costs less.

## Outcome
In a guest round a grown-up can press **Start talking**, speak with Bolt, and watch Bolt light up
parts of the page and press its buttons. It starts on Gemini; a switch changes to OpenAI, even mid-talk.
**AI costs** compares the two and shows what happened in every conversation.

## Scope
- **In:** one tool list for both providers; a tool for everything a player can do in a guest round;
  a guided tour paced to Bolt's voice; time, cost and wait shown live; a log; a comparison page.
- **Out:** live talk in students' rounds (see *Who may use it*); recording audio; cameras.

## Rules
- **The AI never grades spelling.** It passes on the letters it heard, unchanged, and
  `check_answer` returns what the tolerance engine decided. Letters from the AI count as *spoken*,
  so the sound-alike question still applies.
- Bolt may explain spelling, give the hint, or show the answer. All of these mark the word as
  helped, including Bolt spelling it out unasked (`spelledOut` in `src/lib/live.js`).
- Buttons and tools call the same functions. A new button on a guest page needs a tool
  (`test/page-tools.test.js` checks). That covers the round choices, every game, the results, the word
  cards, the page's own voice, and opening Bolt's voice, AI costs or Who's playing. On Bolt's voice and
  AI costs, which are for grown-ups, Bolt can only go back. The mic button has no tool: the conversation
  is the mic.
- Keys stay on the server. The browser can't choose the prompt, tools or model.
- A conversation ends after 10 minutes, after 2 minutes of nobody speaking, on leaving the guest
  area, or by saying goodbye. Nothing new starts once the day's estimated AI cost reaches
  `LIVE_DAILY_LIMIT_USD` (default $2).

## Which one is the default
Gemini, everywhere: Bolt's voice, live talk and the reading judge. OpenAI stays available for lab testing
only (owner's decision, 2026-12-23), so the switch goes back to Gemini on every visit.

## Who may use it
Grown-ups testing, in guest rounds only. Checked 2026-12-23:
- **Google** bars the Gemini API from apps directed at, or likely to be used by, under-18s.
- **OpenAI** wants a parent's consent and zero data retention before under-13s' personal data.
- **ElevenLabs** bars "apps, products, or experiences" for under-18s without its written approval (checked again
  2026-12-29; it makes no exception for sound recorded ahead of time). It is no longer Bolt's normal voice: Gemini is, by the
  owner's decision, with a grown-up present the whole time. Recording lessons with it is built and off (`LESSON_VOICE`).

Opening this to students is the owner's decision, and needs those settled first.

## What is logged (`.data/live/events-YYYY-MM-DD.jsonl`)
*What to measure* comes from Word Lab's first plan (2026-04-10, and the issue "Test and evaluate voice
AI approaches"): letters on screen within 500 ms, at least 80% accuracy, how it feels, and the cost of a
session. *How to log it* follows an earlier voice project's rules.
- One line per event, versioned: start, ready, turn, interrupted, tool, usage, error, misheard, end,
  rating, plus every call to Bolt's voice and the reading judge.
- Provider usage is kept **exactly as received**. Costs are worked out when the page is read, from
  the dated price list in `src/lib/live-cost.js`.
- OpenAI's voice count is a running total (take the highest). Gemini's is per turn (add up).
- Unknown is shown as unknown, never as zero. The estimate, a second estimate from minutes of
  sound (Gemini), and the real bill are three separate numbers, never added.
- The wait is measured from the sound itself, the same way for both: from when the player stops to
  when Bolt starts. Under 150 ms is Bolt talking over a pause, and isn't counted.
- Accuracy needs a listener: the tester presses **It misheard me**, and rates each conversation.
- **Never stored:** audio, keys, student names. What was said is stored only when "Keep the words
  in the log" is on, for that conversation.
- Kept for 90 days or 50 MB. (That project used 14 days and 20 MB; this is a PC, and comparing
  costs needs history.)

## Acceptance criteria (verifiable)
- [x] Unit tests: costs from real usage reports, the log's allow-list, daily limit, no key in any
      reply, tool checking, event handling for both providers, wait timing, tour pacing.
- [x] In the browser with OpenAI: greets, highlights, hints, changes the game, starts a round,
      gives a paced tour, relays "not yet" for a wrong spelling, hangs up at goodbye.
- [ ] The same with Gemini. Tested only against a stand-in: the key's project needs billing.
- [ ] A person with a real microphone and speakers (echo, a child-like voice, room noise).
