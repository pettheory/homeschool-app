/* records.js — a student's learning record (window.Records): what they did each day and how
   long it took, worked out from the saved answers and time. See docs/specs/learning-records.md. */
(function () {
  const two = (n) => String(n).padStart(2, '0');
  const dayOf = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
  const clockOf = (ms) => { const d = new Date(ms); return `${two(d.getHours())}:${two(d.getMinutes())}`; };

  // One row per day on which something happened, newest first.
  function days({ attempts, time, lessons = [] }) {
    const S = window.Students, rows = new Map();
    const on = (ms) => {
      const day = dayOf(ms);
      if (!rows.has(day)) rows.set(day, { day, seconds: { reading: 0, spelling: 0, math: 0 }, answers: { reading: 0, spelling: 0, math: 0 }, firstTry: 0, learned: [], levels: {}, lessons: [], sorted: 0 });
      return rows.get(day);
    };
    for (const t of time) on(t.at).seconds[t.skill] += t.seconds;
    for (const a of attempts) {
      const row = on(a.at);
      row.answers[a.skill]++;
      if (S.clean(a)) row.firstTry++;
      if (a.level) row.levels[a.skill] = a.level; // the level they ended the day on
    }
    for (const l of S.score(attempts).learned) on(l.at).learned.push(l);
    for (const l of lessons) {
      const row = on(l.at), name = window.LESSONS.find(l.lesson)?.name || l.lesson;
      if (l.part === 'sort') row.sorted++; else if (!row.lessons.includes(name)) row.lessons.push(name);
    }
    return [...rows.values()].sort((a, b) => (a.day < b.day ? 1 : -1));
  }

  const all = (x) => x.reading + x.spelling + x.math;
  function totals(rows) {
    const sum = (f) => rows.reduce((n, r) => n + f(r), 0);
    return {
      days: rows.filter((r) => all(r.answers) || r.sorted || r.lessons.length || all(r.seconds) >= 60).length, // a round opened and closed isn't a day's practice
      seconds: sum((r) => all(r.seconds)), reading: sum((r) => r.seconds.reading), spelling: sum((r) => r.seconds.spelling), math: sum((r) => r.seconds.math),
      answers: sum((r) => all(r.answers)), firstTry: sum((r) => r.firstTry), learned: sum((r) => r.learned.length),
    };
  }

  // The first day of a range, as YYYY-MM-DD; '' means from the beginning. Weeks start on Sunday.
  const RANGES = [{ value: 'week', label: 'This week' }, { value: 'month', label: 'This month' }, { value: 'year', label: 'This year' }, { value: 'all', label: 'Everything' }];
  function startOf(range, now) {
    const d = new Date(now);
    if (range === 'week') return dayOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay()));
    if (range === 'month') return dayOf(new Date(d.getFullYear(), d.getMonth(), 1));
    if (range === 'year') return `${d.getFullYear()}-01-01`;
    return '';
  }

  // "–" when no time was saved, which isn't the same as no time spent.
  function spell(seconds) {
    if (!seconds) return '–';
    const m = Math.round(seconds / 60);
    if (m < 1) return 'under 1 min';
    return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
  }

  // ── Files for a spreadsheet ──
  const cell = (v) => {
    let s = v == null ? '' : String(v);
    if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`; // a spreadsheet would run it as a formula
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const table = (rows) => rows.map((r) => r.map(cell).join(',')).join('\r\n');
  const minutes = (s) => (s ? Math.round(s / 6) / 10 : null); // blank when none was saved
  const SUBJECT = { reading: 'Reading', spelling: 'Spelling', math: 'Math' };

  function daysFile(name, rows) {
    return table([
      ['Student', 'Date', 'Minutes', 'Reading minutes', 'Spelling minutes', 'Math minutes', 'Questions answered', 'Reading words', 'Spelling words', 'Math questions', 'Right first time', 'Newly learned', 'Which ones', 'Reading level', 'Spelling level', 'Math level', 'Lessons', 'Words sorted in lesson exercises'],
      ...[...rows].reverse().map((r) => [name, r.day, minutes(all(r.seconds)), minutes(r.seconds.reading), minutes(r.seconds.spelling), minutes(r.seconds.math), all(r.answers), r.answers.reading, r.answers.spelling, r.answers.math, r.firstTry,
        r.learned.length, r.learned.map((l) => `${window.Students.label(l.skill, l.word)} (${l.skill})`).join('; '), r.levels.reading, r.levels.spelling, r.levels.math, r.lessons.join('; '), r.sorted]),
    ]);
  }
  function answersFile(name, attempts) {
    const S = window.Students;
    const result = (a) => (S.clean(a) ? 'Right first time' : a.outcome === 'incorrect' ? 'Not yet' : 'Right with help');
    return table([
      ['Student', 'Date', 'Time', 'Subject', 'Question', 'Result', 'Misses first', 'Used a hint', 'Level'],
      ...attempts.map((a) => [name, dayOf(a.at), clockOf(a.at), SUBJECT[a.skill], S.label(a.skill, a.word), result(a), a.misses, a.hinted ? 'Yes' : 'No', a.level]),
    ]);
  }

  window.Records = { RANGES, dayOf, days, totals, startOf, spell, daysFile, answersFile };
})();
