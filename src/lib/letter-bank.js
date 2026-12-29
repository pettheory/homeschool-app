/* letter-bank.js — the letter blocks for spelling (window.LetterBank).
   An answer is a list of entries { letter, source, block }, where source is
   'voice' | 'hand' | 'demo'. A null entry is a gap left by taking a letter back; the
   next letter fills it. The source matters: the sound-alike confirm gate forgives
   the MIC, so it only covers letters that came through the mic. A B/P mix-up the child
   tapped or typed is a real mistake and gets corrected. See docs/specs/letter-blocks-input.md. */
(function () {
  function shuffle(list, rng) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // Every letter of the word (repeats included) plus 3–5 decoys that sound like them.
  function buildBank(word, rng = Math.random) {
    const letters = window.PHON.norm(word).toUpperCase().split('');
    const inWord = new Set(letters);
    const pool = [...new Set(letters.flatMap((l) => window.PHON.partners(l)))].filter((l) => !inWord.has(l));
    const filler = 'RSTLNAEIO'.split('').filter((l) => !inWord.has(l) && !pool.includes(l));
    const want = Math.max(3, Math.min(5, Math.round(letters.length / 2)));
    const decoys = [...shuffle(pool, rng), ...shuffle(filler, rng)].slice(0, want);
    return shuffle([...letters, ...decoys], rng).map((letter, id) => ({ id, letter }));
  }

  // The first unused block showing this letter, or null. Used blocks are read off the
  // entries, so undo and start-over give blocks back without separate bookkeeping.
  function claim(bank, entries, letter) {
    const used = new Set(entries.map((e) => e && e.block));
    const b = bank.find((x) => x.letter === letter && !used.has(x.id));
    return b ? b.id : null;
  }

  // `target` is only needed for letters from the mic. When it missed the start of a word, the
  // rest has already moved along (see `missedStart`): letters that carry on the word go on the
  // end, and only then does the next one fill the empty first box.
  function push(bank, entries, letter, source, block, target) {
    const L = String(letter || '').toUpperCase();
    if (!/^[A-Z]$/.test(L)) return entries;
    if (block != null && entries.some((e) => e && e.block === block)) return entries;
    const entry = { letter: L, source, block: block != null ? block : claim(bank, entries, L) };
    const gap = entries.indexOf(null), carriesOn = gap === 0 && source === 'voice' && target && target[entries.length] === L;
    return gap < 0 || carriesOn ? [...entries, entry] : entries.map((e, i) => (i === gap ? entry : e));
  }

  // The mic can miss the first letter or two. If what it did hear is exactly the word from
  // the second or third letter on, move it along and leave the start empty: "riend" was
  // surely "friend". Only for letters it heard; what a child taps or types stays put.
  function missedStart(target, entries) {
    if (entries.length < 2 || entries.some((e) => !e || e.source !== 'voice')) return entries;
    const said = entries.map((e) => e.letter).join('');
    if (target.startsWith(said)) return entries;
    const by = [1, 2].find((k) => said.length > k && target.startsWith(said, k));
    return by ? [...Array(by).fill(null), ...entries] : entries;
  }

  const isFull = (target, entries) => entries.length >= target.length && !entries.includes(null);

  // Letters from the mic. A child who is asked for one letter often says the whole word again, so
  // when a letter comes and the boxes are full, this looks at whether they started over: then the
  // new go takes the old one's place. Anything else is a letter too many, and is shown (up to three).
  // It only compares what was said with what was said before; it never fills in a letter for them.
  function listener(bank, target) {
    let goes = [], over = null; // the row as it was at each letter, and what has been said since; newest first
    const count = (row) => row.filter(Boolean).length;
    const spoken = (said) => missedStart(target, [...said].reduce((row, l) => push(bank, row, l, 'voice'), []));
    const fits = (row, said) => [...said].every((l, i) => i >= row.length || !row[i] || row[i].letter === l);
    const like = (row, said) => fits(row, said) || fits(row.filter(Boolean), said);

    function startedOver({ row, said, fresh }) {
      if (!count(row) || said.length < 2) return false;
      if ((fresh || row.length >= target.length) && like(row, said)) return true;
      if (fresh) return isFull(target, row) || (count(row) > 1 && spoken(said).length >= target.length);
      return count(row) > 1 && said.length >= target.length && like(row, said);
    }
    // While they say the same again nothing moves. From the first difference on, only the new go counts.
    function newRow({ row, said }) {
      if (row.length > target.length) return spoken(said);
      if (said.length <= row.length && fits(row, said)) return row.reduce((r, e, i) => (e || i >= said.length ? r : push(bank, r, said[i], 'voice')), row);
      return said.length <= count(row) && like(row, said) ? row : spoken(said);
    }
    // The row was changed some other way, or (`fresh`) they are about to have another go at it.
    const at = (row, fresh = false) => { goes = [{ row, said: '', fresh }]; over = null; };
    function add(row, letter) {
      const L = String(letter || '').toUpperCase();
      if (!/^[A-Z]$/.test(L)) return row;
      goes.forEach((g) => { g.said += L; });
      if (!over && isFull(target, row)) over = goes.find(startedOver);
      if (over) {
        const next = newRow(over);
        if (over.said.length >= count(next)) at(next);
        return next;
      }
      const next = count(row) >= target.length + 3 ? row : missedStart(target, push(bank, row, L, 'voice', undefined, target));
      goes.unshift({ row: next, said: '' });
      return next;
    }
    at([]);
    return { at, add };
  }

  // Take one letter back, leaving a gap so the letters after it stay where they are.
  function remove(entries, index) {
    if (!entries[index]) return entries;
    const next = entries.map((e, i) => (i === index ? null : e));
    while (next.length && !next[next.length - 1]) next.pop();
    return next;
  }

  // Swap the letter at one position. Its old block is free again before the new claim.
  function replace(bank, entries, index, letter, source, block) {
    const [entry] = push(bank, [], letter, source, block);
    const others = entries.filter((_, i) => i !== index);
    if (!entry || (block != null && others.some((e) => e && e.block === block))) return entries;
    if (block == null) entry.block = claim(bank, others, entry.letter);
    return entries.map((e, i) => (i === index ? entry : e));
  }

  // PHON's verdict, made aware of where each letter came from. Expects no gaps.
  // suspects: the spoken letters to ask about, each with the letter it may have been.
  function grade(target, entries) {
    const res = window.PHON.evalSpelling(target, entries.map((e) => e.letter));
    const states = entries.map(() => 'normal');
    const suspects = [];
    let i = 0, hasMissing = false, handSlip = false;
    for (const op of res.ops) {
      if (op.type === 'del') { hasMissing = true; continue; }
      if (op.type === 'ins') states[i] = 'wrong';
      else if (op.type === 'sub') {
        const forgivable = window.PHON.confusable(op.target, op.heard) && entries[i].source !== 'hand';
        states[i] = forgivable ? 'suspect' : 'wrong';
        if (forgivable) suspects.push({ i, target: op.target, heard: op.heard }); else handSlip = true;
      }
      i++;
    }
    const verdict = res.verdict === 'confirm' && handSlip ? 'incorrect' : res.verdict;
    return { verdict, states, hasMissing, suspects };
  }

  window.LetterBank = { buildBank, claim, push, missedStart, listener, isFull, remove, replace, grade };
})();
