/* students.js — student profiles (window.Students): the review schedule, round
   building and progress maths as pure functions, plus a small client for
   /api/students. The rules are described in docs/specs/student-profiles.md. */
import { INTERVAL_DAYS, LEARNED_BOX, STARS, clean, newWord, step, score, spent } from './stars.js';
import { needed, stepsLearned } from './level-steps.js';

(function () {
  const ENOUGH = 20, SURE = 90; // words or questions known well, and % right first time lately, that show a level is easy
  const SKILLS = ['reading', 'spelling', 'math'];
  // Where a skill's questions come from. Both have levels, level(n).words and find(key).
  const bank = (skill) => (skill === 'math' ? window.MATH : window.WORDS);
  const AVATARS = ['🦊', '🐼', '🦉', '🐙', '🦖', '🐢', '🦄', '🐝', '🐳', '🦁', '🐸', '🚀'];

  const clampLevel = (n) => Math.max(1, Math.min(window.WORDS.levels.length, Math.round(n) || 1));

  // A starting guess from age. Spelling and math start one level below reading.
  function suggestLevels(age) {
    if (!age) return { reading: 3, spelling: 2, math: 2 };
    const reading = clampLevel(age - 4), below = clampLevel(reading - 1);
    return { reading, spelling: below, math: below };
  }
  // What to call a saved word or math fact: "fish", "6 × 15".
  const label = (skill, key) => (skill === 'math' && window.MATH.find(key)?.label) || key;

  // Replay attempts (oldest first) into { word: { box, dueAt, seen, clean, trouble, lastAt } }.
  function wordStates(attempts, skill) {
    const states = {};
    for (const a of attempts) if (a.skill === skill) step(states[a.word] || (states[a.word] = newWord()), a);
    return states;
  }

  // Choose `count` words for one skill: due reviews (weakest first, up to 60% so there is
  // always something new), then new words at the child's level, then whatever is weakest.
  // `game` keeps to one of the math games; those have fewer questions, so a long round can
  // run on into the levels next door. `first`: new words to bring forward, from the theme.
  // `book`: the words their school book is on, which come before any other new ones.
  function pickWords({ attempts, skill, level, count, now, exclude = [], game, first = [], book = [] }) {
    const { levels, find } = bank(skill), fits = (w) => !game || w.game === game;
    const at = (n) => bank(skill).level(n).words.filter(fits);
    const states = wordStates(attempts, skill);
    const taken = new Set(exclude);
    const picked = [];
    const take = (words, max) => {
      for (const w of words) {
        if (picked.length >= count || max <= 0) return;
        if (taken.has(w.word)) continue;
        taken.add(w.word); picked.push(w); max--;
      }
    };
    const weakest = (a, b) => states[a.word].box - states[b.word].box || states[a.word].dueAt - states[b.word].dueAt;
    const seen = Object.keys(states).map(find).filter((w) => w && fits(w));
    const due = seen.filter((w) => states[w.word].dueAt <= now).sort(weakest);
    // Moving up leaves a step half done? Its last words still come first.
    const leftover = (level > 1 ? bank(skill).level(level - 1).steps : []).filter((words) => words.filter((w) => states[w.word]).length * 2 >= words.length).flat().filter((w) => fits(w) && !states[w.word]);
    const fromBook = book.filter((w) => !states[w.word]), fresh = at(level).filter((w) => !states[w.word]).sort((a, b) => first.includes(b.word) - first.includes(a.word));

    take(due, Math.ceil(count * 0.6));
    take(fromBook, count);
    take(leftover, count);
    take(fresh, count);
    take(due, count);
    take(seen.filter((w) => states[w.word].dueAt > now).sort(weakest), count);
    [...levels].sort((a, b) => Math.abs(a.level - level) - Math.abs(b.level - level)).forEach((l) => take(at(l.level), count));
    return picked;
  }

  // A mix of the math games: turns are shared out, starting with the least played.
  function pickMath({ student, attempts, count, now }) {
    const played = (id) => attempts.filter((a) => a.skill === 'math' && window.MATH.find(a.word)?.game === id).length;
    const order = window.MATH.GAMES.map(({ id }) => ({ id, n: played(id) })).sort((a, b) => a.n - b.n);
    const each = order.map(({ id }, i) => pickWords({ attempts, skill: 'math', level: student.levels.math, count: Math.floor((count + order.length - 1 - i) / order.length), now, game: id }));
    return Array.from({ length: count }, (_, i) => each[i % order.length][Math.floor(i / order.length)]);
  }

  // The questions for a round. `mode` is a skill, one math game (tray, frog, shop), "mixed"
  // (reading and spelling) or "all". In a mix, reading and spelling draw from their own levels
  // and never share a word: reading it first would give the spelling away. "lesson:double" is the
  // exercise that goes with that lesson.
  function buildRound({ student, attempts, mode, length, now, first, book }) {
    const maths = (count) => pickMath({ student, attempts, count, now }).map((data) => ({ data, mode: 'math' }));
    if (mode.startsWith('lesson:')) return window.LESSONS.practice({ id: mode.slice(7), attempts, now });
    if (mode === 'math') return maths(length);
    if (window.MATH.GAMES.some((g) => g.id === mode)) return pickWords({ attempts, skill: 'math', level: student.levels.math, count: length, now, game: mode }).map((data) => ({ data, mode: 'math' }));
    const pick = (skill, count, exclude) => pickWords({ attempts, skill, level: student.levels[skill], count, now, exclude, first, book })
      .map((data) => ({ data, mode: skill }));
    if (mode !== 'mixed' && mode !== 'all') return pick(mode, length);
    const n = mode === 'all' ? 3 : 2, share = (i) => Math.floor((length + n - 1 - i) / n);
    const spelling = pick('spelling', share(1));
    const reading = pick('reading', share(0), spelling.map((q) => q.data.word));
    const math = mode === 'all' ? maths(share(2)) : [];
    return reading.flatMap((r, i) => [r, spelling[i], math[i]].filter(Boolean));
  }

  // How far along each step of a level is. `full`: 0 to 1, growing with every word that is getting stronger,
  // and 1 only once the step is learned. Then it stays so, even if words slip.
  function stepProgress({ attempts, skill, level, done = stepsLearned(attempts, bank) }) {
    const states = wordStates(attempts, skill);
    return bank(skill).level(level).steps.map((words, i) => {
      const boxes = words.map((w) => (states[w.word] ? states[w.word].box : 0)), learned = boxes.filter((b) => b >= LEARNED_BOX).length;
      const isDone = done.some((d) => d.skill === skill && d.level === level && d.step === i + 1);
      const so = boxes.reduce((n, b) => n + Math.min(b, LEARNED_BOX), 0) / (needed(words) * LEARNED_BOX);
      return { step: i + 1, total: words.length, learned, done: isDone, full: isDone ? 1 : Math.min(so, .95) };
    });
  }

  function summarize({ student, attempts, skill, now, book = [] }) {
    const states = wordStates(attempts, skill);
    const level = student.levels[skill];
    const words = bank(skill).level(level).words;
    const boxOf = (w) => (states[w.word] ? states[w.word].box : -1);
    const learned = words.filter((w) => boxOf(w) >= LEARNED_BOX).length;
    const strong = words.filter((w) => boxOf(w) >= 3).length;
    const mine = attempts.filter((a) => a.skill === skill);
    const steps = stepProgress({ attempts, skill, level }), recent = mine.slice(-20), firstTry = recent.length ? Math.round((recent.filter(clean).length / recent.length) * 100) : null;
    return {
      level, total: words.length, learned, steps,
      started: words.filter((w) => states[w.word]).length,
      learnedEver: Object.values(states).filter((s) => s.box >= LEARNED_BOX).length,
      book: { total: book.length, learned: book.filter((w) => boxOf(w) >= LEARNED_BOX).length, started: book.filter((w) => states[w.word]).length },
      due: Object.values(states).filter((s) => s.dueAt <= now).length,
      attempts: mine.length,
      firstTry,
      trouble: Object.entries(states).filter(([, s]) => s.trouble > 0 && s.box < 3)
        .sort(([, a], [, b]) => b.trouble - a.trouble).slice(0, 8).map(([word, s]) => ({ word, ...s })),
      // Nearly all of the level, or enough of it when nearly everything lately was right first time.
      readyForNext: level < bank(skill).levels.length && (strong >= Math.ceil(words.length * 0.8) || (strong >= ENOUGH && firstTry >= SURE)),
    };
  }

  async function call(path, method = 'GET', body, more) {
    const r = await fetch(`api/students${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      ...more,
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || `The server answered ${r.status}`);
    return data;
  }

  window.Students = {
    AVATARS, SKILLS, LEARNED_BOX, INTERVAL_DAYS, STARS, MAX_STUDENTS: 4,
    bank, label, clampLevel, suggestLevels, clean, wordStates, score, spent, pickWords, buildRound, summarize, stepProgress,
    stepsLearned: (attempts) => stepsLearned(attempts, bank),
    api: {
      list: () => call('').then((d) => d.students),
      create: (s) => call('', 'POST', s).then((d) => d.student),
      update: (id, s) => call(`/${id}`, 'PUT', s).then((d) => d.student),
      archive: (id) => call(`/${id}`, 'DELETE'),
      attempts: (id) => call(`/${id}/attempts`).then((d) => d.attempts),
      record: (id, a) => call(`/${id}/attempts`, 'POST', a).then((d) => d.attempt),
      purchases: (id) => call(`/${id}/purchases`).then((d) => d.purchases),
      buy: (id, item) => call(`/${id}/purchases`, 'POST', { item }), // { purchase, student }
      lessons: (id) => call(`/${id}/lessons`).then((d) => d.lessons),
      addLesson: (id, l) => call(`/${id}/lessons`, 'POST', l).then((d) => d.lesson),
      milestones: (id) => call(`/${id}/milestones`).then((d) => d.milestones), // reached, and when FamilyOS was told
      time: (id) => call(`/${id}/time`).then((d) => d.time),
      addTime: (id, t) => call(`/${id}/time`, 'POST', t, { keepalive: true }), // still sent if the page is closing
    },
  };
})();
