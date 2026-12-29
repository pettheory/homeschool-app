/* page-tools.js — everything Bolt can do on the page (window.PageTools).
   One fixed list of tools, described once and given to whichever AI is talking. Each screen
   registers what it can do right now; a tool the current screen doesn't have answers with
   what it does have. Buttons and tools call the same functions, so Bolt can never do
   something a player couldn't, and vice versa.
   Imported by the server too (for TOOLS and INSTRUCTIONS), so no `window` at load time. */
import { THEME_IDS } from './themes.js';
import { LESSON_TEXT } from './lesson-text.js';

const none = { type: 'object', properties: {}, required: [], additionalProperties: false };
const args = (properties, required = Object.keys(properties)) => ({ type: 'object', properties, required, additionalProperties: false });
const text = (description) => ({ type: 'string', description });

export const PARTS = ['clue', 'word', 'bolt', 'hear', 'sounds', 'boxes', 'letters', 'mic', 'choices', 'done', 'progress', 'stars', 'player', 'cards', 'game', 'words', 'listening', 'start', 'results',
  'tray', 'cuts', 'line', 'jumps', 'answer', 'numbers', 'till', 'change', 'levels', 'lessons', 'examples', 'pages'];

const LESSON_IDS = LESSON_TEXT.map((l) => l.id);
export const TOOLS = [
  { name: 'read_page', description: 'See what is on the page now: the screen, the word or question, what has been put in so far, the parts you can highlight and what you can do.', parameters: none },
  { name: 'highlight', description: 'Light up one part of the page while you talk about it. It fades by itself.', parameters: args({ part: { type: 'string', enum: PARTS, description: 'Which part. Only parts listed by read_page are on the page.' } }) },
  { name: 'start_tour', description: 'Start the guided tour of this page. It moves through the parts by itself.', parameters: none },
  { name: 'next_tour_step', description: 'Move the tour on early, when the player asks to.', parameters: none },
  { name: 'stop_tour', description: 'End the tour.', parameters: none },
  { name: 'hear_word', description: 'Get the spelling word and its sentence, or the math question, so you can say it. Use when asked to repeat it.', parameters: none },
  { name: 'add_letters', description: 'Put letters in the boxes, in the order the player said them. Never correct them.', parameters: args({ letters: text('Exactly the letters the player said, for example "fsh".') }) },
  { name: 'remove_letter', description: 'Take one letter back out.', parameters: args({ position: { type: 'integer', description: 'Which box, counting from 1. Use 0 for the last letter.' } }) },
  { name: 'clear_letters', description: 'Empty all the boxes.', parameters: none },
  { name: 'check_answer', description: 'Have the game check the spelling or the math answer. The only way to find out if it is right.', parameters: none },
  { name: 'choose_letter', description: 'Answer "which letter did you mean?" when two letters sound alike.', parameters: args({ letter: text('The one letter the player meant.') }) },
  { name: 'give_hint', description: 'Get a hint. For reading, the first is a clue about the tricky letters and the next is how each part sounds; for spelling, the first is a tip and after that the next letter; in math it also changes the picture.', parameters: none },
  { name: 'show_spelling', description: 'Show how the word is spelled. Always use this before spelling the word out loud.', parameters: none },
  { name: 'submit_reading', description: 'Reading only: hand in what the player read out loud, to be checked.', parameters: args({ heard: text('Exactly the word or words you heard, even if wrong.') }) },
  { name: 'enter_number', description: 'Math: put the player’s answer in the boxes. Exactly the number they said, even if wrong. The game may ask which of two sound-alike numbers they meant.', parameters: args({ number: { type: 'integer' } }) },
  { name: 'choose_number', description: 'Math: answer "which did you mean?" when two numbers sound alike.', parameters: args({ number: { type: 'integer', description: 'The number the player meant.' } }) },
  { name: 'clear_answer', description: 'Math: empty the answer boxes, or take back all the change.', parameters: none },
  { name: 'show_answer', description: 'Math: show how it works out. Always use this before saying the answer.', parameters: none },
  { name: 'cut_tray', description: 'Cut the tray: cut the cookies into two pieces.', parameters: args({ after: { type: 'integer', description: 'Cut after this many columns. 0 joins the pieces again.' } }) },
  { name: 'jump', description: 'Frog jumps: make one jump.', parameters: args({ by: { type: 'integer', description: 'How far, for example 10. Use a minus number to jump back.' } }) },
  { name: 'undo_jump', description: 'Frog jumps: take the last jump back.', parameters: none },
  { name: 'stop_jumping', description: 'Frog jumps: go straight to the answer boxes, when the player knows it already.', parameters: none },
  { name: 'give_money', description: 'Corner shop: give one coin or bill from the till.', parameters: args({ cents: { type: 'integer', description: 'Its value in cents: 25 for a quarter, 100 for a dollar.' } }) },
  { name: 'take_back_money', description: 'Corner shop: take one coin or bill back.', parameters: args({ cents: { type: 'integer', description: 'Its value in cents.' } }) },
  { name: 'open_lesson', description: 'Open a short spelling lesson: from the lessons page, or in a round when the word has one and the player is stuck or asks why.', parameters: args({ lesson: { type: 'string', enum: LESSON_IDS, description: LESSON_TEXT.map((l) => `${l.id} = ${l.name}`).join(', ') } }) },
  { name: 'turn_page', description: 'In a lesson: go to the next page, or back one. It also turns by itself after a few seconds.', parameters: args({ to: { type: 'string', enum: ['next', 'back'] } }) },
  { name: 'close_lesson', description: 'Leave the lesson and go back to where the player was.', parameters: none },
  { name: 'start_exercise', description: 'Start the exercise that goes with a lesson.', parameters: args({ lesson: { type: 'string', enum: LESSON_IDS } }) },
  { name: 'show_level', description: 'On the lessons page: show the lessons for another level.', parameters: args({ level: { type: 'integer', description: '1 to 6.' } }) },
  { name: 'choose_letters', description: 'Lesson exercise: which letters the player says go in the gap. Exactly what they said, even if wrong.', parameters: args({ letters: text('The letters of one of the choices read_page lists. Empty when they say nothing goes there.') }) },
  { name: 'next_word', description: 'Go to the next word or question at once when this one is finished. It also comes by itself after a few seconds.', parameters: none },
  { name: 'skip_word', description: 'Leave this word or question for another day.', parameters: none },
  { name: 'end_round', description: 'Finish the round now and see the results.', parameters: none },
  { name: 'start_round', description: 'Start a new round with the current choices.', parameters: none },
  { name: 'change_round', description: 'Change the choices for the next round. Leave out anything that should stay the same.', parameters: args({
    game: { type: 'string', enum: ['spelling', 'reading', 'mixed', 'math', 'tray', 'frog', 'shop'], description: 'mixed = reading and spelling. math = all three math games: tray = Cut the tray (times), frog = Frog jumps (add and take away), shop = Corner shop (money).' },
    math_level: { type: 'integer', description: 'Math games only: how hard, 1 to 6.' },
    words: { type: 'string', enum: ['pictures', 'starter', 'short'], description: 'pictures = Picture words, starter = Tricky Everyday Words, short = Confidence Boosters.' },
    length: { type: 'integer', description: 'How many words or questions, 3 to 12.' },
    forgiveness: { type: 'string', enum: ['forgiving', 'balanced', 'strict'] },
    theme: { type: 'string', enum: THEME_IDS, description: 'How the pages look and who celebrates a right answer. week = a new one every Monday.' },
    letter_help: { type: 'boolean', description: 'Spelling only: suggest saying “B for ball” when two letters sound alike.' },
  }, []) },
  { name: 'open_page', description: 'Go to another page.', parameters: args({ page: { type: 'string', enum: ['round_choices', 'lessons', 'word_cards', 'voice_choices', 'ai_costs', 'who_is_playing'], description: 'voice_choices and ai_costs are for grown-ups. who_is_playing leaves the guest area and ends this conversation.' } }) },
  { name: 'open_card', description: 'On the word cards page: open the card for one word.', parameters: args({ word: text('The word on the card.') }) },
  { name: 'close_card', description: 'Close the open word card.', parameters: none },
  { name: 'page_voice', description: 'Turn the page’s own voice on or off, for when nobody is talking to you. It never mutes you.', parameters: args({ on: { type: 'boolean' } }) },
  { name: 'end_conversation', description: 'Stop talking and listening, when the player says goodbye.', parameters: none },
];

export const INSTRUCTIONS = `You are Bolt, a cheerful star who helps people play Word Lab, a reading, spelling and math game.

How you talk: warm and plain, one or two short sentences at a time. Praise the effort. Never say anyone is wrong or bad at this; say "not yet". Stay on reading, spelling, words, math and how this app works. If asked about anything else, say so kindly and come back to the game.

You can do anything on the page with your tools, so do it instead of telling the player to. Call read_page before you answer a question about what is on the page.

How to use the app: when someone asks how something works or where it is, highlight that part and explain it in one sentence. If they want the whole page explained, use start_tour. The page then lights up each part in turn and gives you the words to say for it; use next_tour_step only if the player asks to move on, and stop_tour if they have had enough.

When the player says goodbye, say goodbye and always use end_conversation too.

Spelling:
- Say the word clearly, then its sentence, then the word again.
- When the player says letters, call add_letters with exactly those letters, even if you think they are wrong. Letter names sound alike; never fix them yourself.
- You do not decide if a spelling is right. When the player says they are finished, call check_answer and tell them what the game said. Never hint that a letter is right or wrong before that.
- If the game asks which letter was meant, ask the player and use choose_letter.
- In a lesson, talk about what is on the page and let the player set the pace. In its exercise, never say which letters are right before they have answered: use choose_letters.
- You may answer questions about spelling: rules, sounds, what a word means, rhymes. If the player is stuck on the word they are spelling, offer give_hint first. If they ask for the answer, call show_spelling and then say the letters.

Reading:
- Never say the word on the page before the player has tried it. When they read it, call submit_reading with exactly what you heard and tell them what came back.
- If they are stuck, use give_hint and help them sound it out.

Math:
- When the player says a number, call enter_number with exactly that number, even if you think it is wrong.
- You do not decide if a math answer is right, even when you can work it out. When they say they are finished, call check_answer and tell them what the game said. Never say the answer, or that they are close, before that.
- If the game asks which number was meant, ask the player and use choose_number.
- Help them think instead: cut the tray into easier pieces, jump in tens, count up with coins. If they are stuck, offer give_hint first. If they ask for the answer, call show_answer.

Every tool result includes the page as it is now. Trust it over your memory.`;

// ── The browser half ─────────────────────────────────────────────────────────
export function createPageTools({ settle = () => new Promise((r) => setTimeout(r, 60)), later = setTimeout, cancel = clearTimeout } = {}) {
  let page = null, under = [], app = {}, running = 0, fade = null; // under: pages with another open on top of them
  let spot = { part: null, step: -1 }; // step >= 0 while touring
  const listeners = new Set();
  const setSpot = (next) => { cancel(fade); spot = next; listeners.forEach((fn) => fn(spot)); };
  const parts = () => (page ? page.parts : []);
  const tourSteps = () => parts().filter((p) => p.about && p.tour !== false);
  const actions = () => ({ ...app, ...(page && page.actions) });

  const showStep = (step) => {
    const steps = tourSteps();
    if (step >= steps.length) { setSpot({ part: null, step: -1 }); return { finished: true }; }
    setSpot({ part: steps[step].id, step });
    return { part: steps[step].id, what_it_is_for: steps[step].about, step: step + 1, of: steps.length };
  };
  const builtin = {
    read_page: () => ({}),
    highlight({ part }) {
      if (!parts().some((p) => p.id === part)) throw new Error(`"${part}" is not on this page.`);
      setSpot({ part, step: -1 });
      fade = later(() => setSpot({ part: null, step: -1 }), 7000);
      const { about } = parts().find((p) => p.id === part);
      return about ? { what_it_is_for: about } : {};
    },
    start_tour() { if (!tourSteps().length) throw new Error('There is no tour on this page.'); return showStep(0); },
    next_tour_step() { if (spot.step < 0) throw new Error('The tour is not running.'); return showStep(spot.step + 1); },
    stop_tour: () => setSpot({ part: null, step: -1 }),
  };

  function describe() {
    if (!page) return { screen: 'none' };
    return {
      screen: page.title, ...page.state(),
      parts: parts().map((p) => p.id),
      can: TOOLS.map((t) => t.name).filter((n) => !builtin[n] && actions()[n]),
    };
  }

  function problem(def, given) {
    const { properties, required } = def.parameters;
    for (const k of required) if (given[k] == null) return `Missing "${k}".`;
    for (const [k, v] of Object.entries(given)) {
      const want = properties[k];
      if (!want) return `Unknown "${k}".`;
      if (want.enum && !want.enum.includes(v)) return `"${k}" should be one of: ${want.enum.join(', ')}.`;
      if (want.type === 'integer' ? !Number.isInteger(v) : typeof v !== want.type) return `"${k}" should be ${want.type === 'integer' ? 'a whole number' : `a ${want.type}`}.`;
    }
    return null;
  }

  // Run one tool. Never throws: the AI gets { ok: false, problem } and can recover.
  async function run(name, given = {}) {
    const def = TOOLS.find((t) => t.name === name);
    const fail = (why) => ({ ok: false, problem: why, page: describe() });
    if (!def) return fail(`There is no tool called ${name}.`);
    const bad = problem(def, given || {});
    if (bad) return fail(bad);
    const fn = builtin[name] || actions()[name];
    if (!fn) return fail('That can’t be done on this page right now.');
    running++;
    try {
      const result = await fn(given || {});
      if (!builtin[name] && name !== 'hear_word' && spot.part && spot.step < 0) setSpot({ part: null, step: -1 }); // they've moved on
      await settle(); // let the page redraw, so what we describe is what is showing
      return { ok: true, ...(result || {}), page: describe() };
    } catch (e) {
      return fail(e.message);
    } finally { running--; }
  }

  return {
    TOOLS, run, describe,
    setPage(p) { if (page) under.push(page); page = p; },
    // Only the page that registered may unregister, so a late unmount can't clear its successor.
    // A lesson opened in the middle of a round gives the round back when it closes.
    clearPage(p) { under = under.filter((u) => u !== p); if (page === p) { page = under.pop() || null; setSpot({ part: null, step: -1 }); } },
    setApp(a) { app = a; },
    get page() { return page; },
    get busy() { return running > 0; },
    get spot() { return spot; },
    tourSteps,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
}

if (typeof window !== 'undefined') window.PageTools = createPageTools();
