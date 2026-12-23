/* students.js — student profiles (window.Students): the review schedule, round
   building and progress maths as pure functions, plus a small client for
   /api/students. The rules are described in docs/specs/student-profiles.md. */
(function () {
  const DAY = 86400000;
  const INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];
  const LEARNED_BOX = 4;
  const SKILLS = ['reading', 'spelling'];
  const AVATARS = ['🦊', '🐼', '🦉', '🐙', '🦖', '🐢', '🦄', '🐝', '🐳', '🦁', '🐸', '🚀'];

  const clampLevel = (n) => Math.max(1, Math.min(window.WORDS.levels.length, Math.round(n) || 1));

  // A starting guess from age. Spelling starts one level below reading.
  function suggestLevels(age) {
    if (!age) return { reading: 3, spelling: 2 };
    const reading = clampLevel(age - 4);
    return { reading, spelling: clampLevel(reading - 1) };
  }

  const succeeded = (a) => a.outcome === 'correct' || a.outcome === 'close';
  const clean = (a) => succeeded(a) && !a.misses && !a.hinted;

  // Move one word's record forward by one attempt.
  function step(s, a) {
    if (clean(a)) {
      s.clean++;
      // Early practice never promotes: only a word that was due can move up.
      if (s.seen === 0 || a.at >= s.dueAt) {
        s.box = s.seen === 0 ? 2 : Math.min(s.box + 1, INTERVAL_DAYS.length - 1);
        s.dueAt = a.at + INTERVAL_DAYS[s.box] * DAY;
      }
    } else {
      s.trouble++;
      s.box = succeeded(a) ? 1 : 0;
      s.dueAt = a.at + INTERVAL_DAYS[s.box] * DAY;
    }
    s.seen++;
    s.lastAt = a.at;
    return s;
  }
  const newWord = () => ({ box: 0, dueAt: 0, seen: 0, clean: 0, trouble: 0, lastAt: 0 });

  // Replay attempts (oldest first) into { word: { box, dueAt, seen, clean, trouble, lastAt } }.
  function wordStates(attempts, skill) {
    const states = {};
    for (const a of attempts) if (a.skill === skill) step(states[a.word] || (states[a.word] = newWord()), a);
    return states;
  }

  // Stars, the currency. Always worked out from the saved answers, never stored, so the
  // total can't drift from what the child did. A word pays once a day per skill, so there is
  // nothing to gain by replaying it, and a wrong answer never takes stars away.
  const STARS = { first: 3, helped: 1, learned: 5 };
  function score(attempts) {
    const states = {}, paid = new Set(), won = new Map(), learned = [];
    let stars = 0, last = 0;
    for (const a of attempts) {
      const key = `${a.skill} ${a.word}`;
      const s = states[key] || (states[key] = newWord());
      const due = s.seen === 0 || a.at >= s.dueAt;
      step(s, a);
      last = 0;
      if (succeeded(a)) {
        const today = `${key} ${new Date(a.at).toDateString()}`;
        if (!paid.has(today)) last = clean(a) && due ? STARS.first : STARS.helped;
        if (s.box >= LEARNED_BOX && !s.learned) { s.learned = true; last += STARS.learned; learned.push({ word: a.word, skill: a.skill, at: a.at }); }
        paid.add(today);
        won.delete(a.word); won.set(a.word, a.at); // newest last
      }
      stars += last;
    }
    return { stars, last, words: [...won.keys()], learned };
  }

  // Choose `count` words for one skill: due reviews (weakest first, up to 60% so there is
  // always something new), then new words at the child's level, then whatever is weakest.
  function pickWords({ attempts, skill, level, count, now, exclude = [] }) {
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
    const seen = Object.keys(states).map((w) => window.WORDS.find(w)).filter(Boolean);
    const due = seen.filter((w) => states[w.word].dueAt <= now).sort(weakest);
    const fresh = window.WORDS.level(level).words.filter((w) => !states[w.word]);

    take(due, Math.ceil(count * 0.6));
    take(fresh, count);
    take(due, count);
    take(seen.filter((w) => states[w.word].dueAt > now).sort(weakest), count);
    take(window.WORDS.level(level).words, count);
    return picked;
  }

  // The words for a round. In a mix, reading and spelling draw from their own levels and
  // never share a word: reading it first would give the spelling away.
  function buildRound({ student, attempts, mode, length, now }) {
    const pick = (skill, count, exclude) => pickWords({ attempts, skill, level: student.levels[skill], count, now, exclude })
      .map((data) => ({ data, mode: skill }));
    if (mode !== 'mixed') return pick(mode, length);
    const spelling = pick('spelling', Math.floor(length / 2));
    const reading = pick('reading', Math.ceil(length / 2), spelling.map((q) => q.data.word));
    return reading.flatMap((r, i) => (spelling[i] ? [r, spelling[i]] : [r]));
  }

  function summarize({ student, attempts, skill, now }) {
    const states = wordStates(attempts, skill);
    const level = student.levels[skill];
    const words = window.WORDS.level(level).words;
    const boxOf = (w) => (states[w.word] ? states[w.word].box : -1);
    const learned = words.filter((w) => boxOf(w) >= LEARNED_BOX).length;
    const strong = words.filter((w) => boxOf(w) >= 3).length;
    const mine = attempts.filter((a) => a.skill === skill);
    const recent = mine.slice(-20);
    return {
      level, total: words.length, learned,
      started: words.filter((w) => states[w.word]).length,
      learnedEver: Object.values(states).filter((s) => s.box >= LEARNED_BOX).length,
      due: Object.values(states).filter((s) => s.dueAt <= now).length,
      attempts: mine.length,
      firstTry: recent.length ? Math.round((recent.filter(clean).length / recent.length) * 100) : null,
      trouble: Object.entries(states).filter(([, s]) => s.trouble > 0 && s.box < 3)
        .sort(([, a], [, b]) => b.trouble - a.trouble).slice(0, 8).map(([word, s]) => ({ word, ...s })),
      readyForNext: level < window.WORDS.levels.length && strong >= Math.ceil(words.length * 0.8),
    };
  }

  async function call(path, method = 'GET', body, more) {
    const r = await fetch(`/api/students${path}`, {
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
    clampLevel, suggestLevels, clean, wordStates, score, pickWords, buildRound, summarize,
    api: {
      list: () => call('').then((d) => d.students),
      create: (s) => call('', 'POST', s).then((d) => d.student),
      update: (id, s) => call(`/${id}`, 'PUT', s).then((d) => d.student),
      archive: (id) => call(`/${id}`, 'DELETE'),
      attempts: (id) => call(`/${id}/attempts`).then((d) => d.attempts),
      record: (id, a) => call(`/${id}/attempts`, 'POST', a).then((d) => d.attempt),
      time: (id) => call(`/${id}/time`).then((d) => d.time),
      addTime: (id, t) => call(`/${id}/time`, 'POST', t, { keepalive: true }), // still sent if the page is closing
    },
  };
})();
