/* spelling.jsx — the spelling game. Bolt says the word; the clue is a picture and a
   sentence with the word blanked. Letters come from the mic, the letter blocks, the
   keyboard or a live conversation, and all land in the same boxes, each remembering its
   source (see src/lib/letter-bank.js).
   The tolerant core: when SPOKEN letters only differ by ones that sound alike (B/P/D/E…)
   we don't fail, we ask which was meant. Grading is always the deterministic tolerance
   engine (PHON.evalSpelling, through LetterBank.grade). Exports SpellingScreen. */
import React from 'react';

// ── Letter block: tap it, or drag it onto the boxes ─────────────────────────
function LetterBlock({ letter, used, onPick, w, h }) {
  const { CK } = window;
  const [drag, setDrag] = React.useState(null); // {x, y} offset in stage pixels
  const start = React.useRef(null);
  const dragged = React.useRef(false);
  const down = (e) => {
    if (used) return;
    dragged.current = false;
    const el = e.currentTarget;
    start.current = { x: e.clientX, y: e.clientY, scale: el.getBoundingClientRect().width / el.offsetWidth || 1 };
    el.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    const s = start.current;
    if (!s) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (!dragged.current && Math.hypot(dx, dy) < 8) return; // a wobbly tap is still a tap
    dragged.current = true;
    setDrag({ x: dx / s.scale, y: dy / s.scale });
  };
  const up = (e) => {
    const s = start.current;
    start.current = null; setDrag(null);
    if (!s || !dragged.current) return;
    const r = document.querySelector('[data-part="boxes"]').getBoundingClientRect(), pad = 30;
    if (e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad && e.clientY < r.bottom + pad) onPick();
  };
  return (
    <button type="button" className="ck-btn" data-tool="add_letters" disabled={used} aria-label={`Letter ${letter.toLowerCase()}`}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { start.current = null; setDrag(null); }}
      onClick={() => { if (dragged.current) { dragged.current = false; return; } onPick(); }}
      style={{ width: w, height: h, padding: 0, background: CK.paper, font: `700 ${Math.round(h * .58)}px/1 ${CK.letters}`, touchAction: 'none', cursor: used ? 'default' : 'grab', opacity: used ? .2 : 1,
        ...(drag ? { transform: `translate(${drag.x}px, ${drag.y}px) scale(1.1)`, transition: 'none', zIndex: 30, position: 'relative' } : {}) }}>{letter.toLowerCase()}</button>
  );
}

const ASK = 'What word did I say?';
const WAIT = 'Get ready…';
const MISSED = 'I missed the start! What’s the first letter?';
const OFFER = 'Want a hint? Tap Hint.';
const QUIET = 'I stopped listening. Tap “Say it” when you’re ready.';

function SpellingScreen({ word, config, hud, onResult }) {
  const { CK, Btn, LinkBtn, Icon, Part, Scene, LetterBank: Bank } = window;
  const target = word.word.toUpperCase();
  const [phase, setPhase] = React.useState('spell'); // spell | confirm | won
  const [entries, setEntries] = React.useState([]); // see LetterBank; null is a gap
  const [bank] = React.useState(() => Bank.buildBank(word.word)); // App remounts per word
  const [marks, setMarks] = React.useState([]); // per box after a check: normal | wrong | suspect
  const [suspects, setSuspects] = React.useState([]); // [{ i, target, heard, options }] still to ask about
  const [says, setSays] = React.useState(ASK);
  const [missed, setMissed] = React.useState(false);
  const [shown, setShown] = React.useState(false);
  const [win, setWin] = React.useState(0);
  const [micOn, setMicOn] = React.useState(false);
  const micReady = window.useMicReady();
  const [micDebug, setMicDebug] = React.useState(false);
  const live = window.useLiveOn();
  const timers = React.useRef([]);
  const misses = React.useRef(0);
  const hinted = React.useRef(false);
  const [hints, setHints] = React.useState(0); // the first is about the word; after that, the next letter
  const gated = React.useRef(false); // the sound-alike question was needed
  const [lesson, setLesson] = React.useState(() => window.LESSONS.find(word.lesson) || window.LESSONS.forWord(word.word)); // the one to offer
  const [offer, setOffer] = React.useState(false); // the lesson is worth a look now
  const [open, setOpen] = React.useState(false); // the lesson, on top of this word
  const slip = React.useRef(null); // the lesson whose rule they missed
  const sure = React.useRef(false); // they've been asked if the mic heard that right
  const micSession = React.useRef(0);
  const [way, setWay] = React.useState(window.HomeEars.way); // who listens: the home computer, or this device
  const attempt = React.useRef({ heard: [], waits: [], missed: 0 }); // for comparing the two
  // Refs are the source of truth so back-to-back letters and "done" never see a stale row.
  const entriesRef = React.useRef([]), phaseRef = React.useRef('spell');
  const [spoken] = React.useState(() => Bank.listener(bank, target)); // tells carrying on from saying it again
  const go = (p) => { phaseRef.current = p; setPhase(p); };
  const update = (next, said) => { if (!said) spoken.at(next); entriesRef.current = next; setEntries(next); setMarks([]); sure.current = false; };
  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const tell = (text, spoken = text) => { setSays(text); window.ttsSay(spoken); };

  const sayWord = (intro) => window.ttsSay(...window.spellLine(word, intro));
  React.useEffect(() => { sayWord(true); return () => { stopMic(); noteTry(); clearTimers(); }; }, []);

  // ── Letters. Every source ends up here. ────────────────────────────────────
  const addLetter = (L, source, block) => {
    if (phaseRef.current !== 'spell') return; // a late mic result, or a key pressed too early
    const row = entriesRef.current, said = source === 'voice';
    if (!said && row.filter(Boolean).length >= target.length + 3) return;
    const next = said ? spoken.add(row, L) : Bank.push(bank, row, L, source, block);
    update(next, said);
    setSays(next[0] === null && said ? MISSED : ASK);
  };
  const takeBack = (i) => { if (phaseRef.current === 'spell') { update(Bank.remove(entriesRef.current, i)); setSays(ASK); } };
  const noteTry = () => {
    const t = attempt.current; attempt.current = { heard: [], waits: [], missed: 0 };
    if (t.heard.length || t.missed) window.HomeEars.note({ way: t.way, word: word.word, ...t });
  };
  const switchWay = () => { stopMic(); noteTry(); window.HomeEars.way = way === 'home' ? 'own' : 'home'; setWay(window.HomeEars.way); };
  const startOver = () => { noteTry(); clearTimers(); micSession.current++; if (micOn) startMic(); update([]); setSuspects([]); go('spell'); setSays(ASK); };

  // Real mic: stays continuously hot (see window.startRealMic in index.html). Each start is
  // its own session, so words still in the recognizer when a child starts over are dropped.
  // With the mic console open, startRealMic also records this session's audio for replay.
  const handlers = React.useRef({});
  function startMic(quietly) {
    const session = ++micSession.current;
    spoken.at(entriesRef.current, true);
    attempt.current.way = window.HomeEars.way;
    const cap = { armed: micDebug, word: word.word, getTiles: () => entriesRef.current.filter(Boolean).map((e) => e.letter),
      // One letter on its own can sound like a word (F like "laugh"). Say so, rather than leave it out in silence.
      onUnclear: (text) => { if (session === micSession.current && window.PHON.asksHelp(text) && window.PHON.norm(text) !== window.PHON.norm(word.word)) { if (phaseRef.current === 'spell') handlers.current.hint(); return; }
        if (session === micSession.current) attempt.current.missed++; if (session === micSession.current && phaseRef.current === 'spell' && text.split(' ').length < 3 && window.PHON.norm(text) !== window.PHON.norm(word.word)) setSays('I missed that one. Say it again, or tap it.'); },
      isFull: () => Bank.isFull(target, entriesRef.current),
      // On a TV the mic turns itself off when nobody is talking.
      onQuiet: () => { const now = entriesRef.current; if (session === micSession.current && phaseRef.current === 'spell') setSays(Bank.isFull(target, now) ? 'Tap Done when it looks right.' : now[0] === null ? 'I missed the first letter. Tap “Say it” and tell me, or pick it below.' : QUIET); } };
    const ctl = window.startRealMic((L) => {
      if (session !== micSession.current) return;
      attempt.current.heard.push(L); attempt.current.waits.push(window.HomeEars.way === 'home' ? window.HomeEars.wait : 0);
      handlers.current.addLetter(L, 'voice');
    }, true, cap);
    setMicOn(!!ctl);
    if (ctl && quietly !== true) setSays(WAIT);
  }
  function stopMic() { if (window.__micCtl) window.__micCtl.stop(); setMicOn(false); }
  React.useEffect(() => { // letters said before the mic opens are lost, so Bolt says when it has
    if (micReady) setSays((s) => (s === WAIT ? (config.phoneticCoach ? 'I’m listening. You can say “B for ball” too.' : 'I’m listening.') : s));
  }, [micReady]);
  React.useEffect(() => { if (live && micOn) stopMic(); }, [live]); // the conversation has the mic now
  React.useEffect(() => { // the recognizer can also give up by itself
    const on = () => { if (!window.__micCtl) setMicOn(false); setWay(window.HomeEars.way); };
    window.addEventListener('miclog', on);
    return () => window.removeEventListener('miclog', on);
  }, []);

  // ── Checking ───────────────────────────────────────────────────────────────
  function check() {
    if (phaseRef.current !== 'spell') return { result: 'already finished' };
    spoken.at(entriesRef.current, true);
    const answer = entriesRef.current, near = window.LESSONS.slip(word.word, answer.map((e) => (e ? e.letter : '_')).join(''));
    if (near && !sure.current && answer.some((e) => e.source === 'voice')) {
      const { text, aloud } = near.lines.heard(word, answer.map((e) => e.letter).join(''));
      sure.current = true; tell(text, aloud);
      return { result: 'is that what they meant?', bolt_said: text };
    }
    if (near) { slip.current = near.id; setLesson(near); setMissed(true); setOffer(true); }
    if (!Bank.isFull(target, answer)) {
      const n = target.length;
      if (near) { misses.current++; const { text, aloud } = near.lines.nearly(word); tell(text, aloud); return { result: 'not yet', boxes: n, bolt_said: text }; }
      tell(`Not yet. There are ${n} boxes to fill.`);
      return { result: 'not finished', boxes: n };
    }
    stopMic(); noteTry();
    return settle(Bank.grade(target, answer), near && near.lines.nearly(word));
  }
  function settle(d, near) {
    if (d.verdict === 'correct') {
      const r = { outcome: gated.current ? 'close' : 'correct', misses: misses.current, hinted: hinted.current };
      const earned = hud.worth({ word: word.word, skill: 'spelling', ...r });
      go('won'); setWin(earned); setMarks([]);
      tell(gated.current ? `Yes! You meant ${word.word} all along.` : `Yes! That’s ${word.word}.`);
      return { result: 'right', stars_earned: earned };
    }
    setMarks(d.states);
    if (d.verdict === 'confirm') {
      gated.current = true;
      setSuspects(d.suspects.map((s) => ({ ...s, options: options(s) }))); go('confirm');
      tell('Some of those letters sound the same. Which one did you mean?');
      return { result: 'which letter?', ask: d.suspects.map((s) => ({ box: s.i + 1, heard: s.heard.toLowerCase(), could_be: options(s).map((o) => o.toLowerCase()) })) };
    }
    misses.current++; setMissed(true); go('spell');
    const extra = entriesRef.current.length > target.length;
    if (near) tell(near.text, near.aloud);
    else tell(extra ? 'Not yet. There’s a letter too many.' : 'Not yet. Tap a red box to change it.', 'Not yet. Have another look at the red boxes.');
    return { result: 'not yet', boxes_to_change: d.states.flatMap((s, i) => (s === 'wrong' ? [i + 1] : [])) };
  }
  function options({ target: t, heard }) {
    const set = new Set([t, heard]);
    for (const p of window.PHON.partners(t)) { if (set.size >= 3) break; set.add(p); }
    return [...set].sort(); // alphabetical, so the order gives nothing away
  }
  // Answering is a hand-entered letter, so it is never asked about again.
  function choose(letter) {
    const [now, ...rest] = suspects;
    const next = Bank.replace(bank, entriesRef.current, now.i, letter, 'hand');
    entriesRef.current = next; setEntries(next); spoken.at(next, true);
    setSuspects(rest);
    if (rest.length) return { result: 'one more to choose', box: rest[0].i + 1 };
    return settle(Bank.grade(target, next));
  }

  // ── Help ───────────────────────────────────────────────────────────────────
  const stuck = window.useStuck(phase === 'spell' && !missed && !hints && !open && !Bank.isFull(target, entries), entries);
  React.useEffect(() => { // said aloud only when the mic is off, or it hears him
    if (!stuck || missed || hints) return;
    if (micOn) setSays(way === 'home' ? OFFER : 'Want a hint? Just say “hint”.'); else tell(OFFER);
  }, [stuck]);
  // First the tip. After that the next letter, so there is always a way on.
  function hint() {
    const listening = micOn;
    if (listening) stopMic(); // or the letters in the hint land in the boxes
    hinted.current = true; setHints(hints + 1); if (lesson) setOffer(true);
    let line = word.tip;
    if (hints) {
      const row = entriesRef.current, i = target.split('').findIndex((l, n) => row[n]?.letter !== l);
      line = i < 0 ? (row.length > target.length ? 'There’s a letter too many at the end.' : 'Tap Done, and let’s see!') : window.hintLine(target[i], row.length > i);
      if (row.length > i) setMarks(row.map((_, n) => (n === i ? 'wrong' : 'normal')));
    }
    tell(line, hints ? line : window.tipLine(word));
    if (listening) carryOn();
    return { hint: line };
  }
  // They were spelling out loud, so the mic opens again once Bolt has finished.
  const carryOn = () => { timers.current.push(setTimeout(() => {
    if (phaseRef.current !== 'spell' || handlers.current.open || window.__micCtl || window.Live?.on) return;
    if (window.VoiceEngine.talking()) carryOn(); else startMic(true);
  }, 400)); };
  const openLesson = () => { hinted.current = true; clearTimers(); stopMic(); setOpen(true); };
  const show = () => {
    hinted.current = true; setShown(true); stopMic(); update([]); setSuspects([]); go('spell');
    tell(`It’s spelled ${word.word.split('').join(' ')}. Now you try!`, `${word.word.split('').join(', ')}. Now you try!`);
    return { spelled: word.word.split('').join(' ') };
  };
  const finish = (outcome) => onResult({
    word: word.word, skill: 'spelling', outcome, misses: misses.current, hinted: hinted.current,
    demo: entriesRef.current.some((e) => e && e.source === 'demo'), ...(slip.current && { slip: slip.current }),
  });
  const next = () => finish(gated.current ? 'close' : 'correct');

  handlers.current = { addLetter, takeBack, check, next, hint, phase, open };
  React.useEffect(() => {
    const onKey = (e) => {
      const h = handlers.current, el = document.activeElement;
      if (h.open || e.ctrlKey || e.metaKey || e.altKey || window.PageTools.spot.step >= 0) return;
      if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)) return;
      if (/^[a-z]$/i.test(e.key)) { if (!e.repeat) h.addLetter(e.key, 'hand'); }
      else if (e.key === 'Backspace') { e.preventDefault(); h.takeBack(entriesRef.current.length - 1); }
      else if (e.key === 'Enter' && !(el && el.tagName === 'BUTTON')) { e.preventDefault(); if (h.phase === 'won') h.next(); else h.check(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ── What Bolt can do here ──────────────────────────────────────────────────
  const letters = Array.from({ length: Math.max(target.length, entries.length) }, (_, i) => (entries[i] ? entries[i].letter.toLowerCase() : ''));
  const placed = entries.filter(Boolean).length;
  const spelling = phase === 'spell', won = phase === 'won', helping = !won && (missed || stuck || hints > 0), crowded = helping && missed && offer && !!lesson, leave = window.counted(hud, won, next);
  window.usePage({
    title: 'spelling', word: word.word,
    parts: [
      { id: 'clue', about: 'Here’s your clue. The picture and the sentence both go with the word.' },
      { id: 'hear', about: 'Tap here and I’ll say the word again. Ask as many times as you like.' },
      { id: 'boxes', about: 'The word goes in these boxes. Tap a box to take a letter back.' },
      ...(spelling ? [{ id: 'letters', about: 'Pick letters here, or say them out loud. Careful, some don’t belong!' }] : []),
      { id: 'done', about: won ? 'The next word comes by itself. Tap Next to go now.' : 'Tap Done when it looks right to you. There’s no timer.' },
      ...window.headerParts(hud, false),
      ...(spelling && !live ? [{ id: 'mic' }] : []), ...(phase === 'confirm' ? [{ id: 'choices' }] : []),
    ],
    state: () => ({
      word_to_spell: word.word, sentence: word.sentence, boxes: letters.length, letters_in_boxes: letters.map((l) => l || '_').join(' '),
      bolt_said: says, finished: won, word_number: hud.index + 1, words_in_round: hud.words.length, stars: hud.stars,
      ...(phase === 'confirm' ? { asking_about_box: suspects[0].i + 1, choices: suspects[0].options.map((o) => o.toLowerCase()) } : {}), ...(lesson && !won ? { lesson_for_this_word: lesson.id } : {}),
    }),
    onSpelledAloud: () => { if (phaseRef.current !== 'won') hinted.current = true; },
    actions: {
      hear_word: () => { if (!live) sayWord(false); return { word: word.word, sentence: word.sentence }; },
      end_round: leave.onExit,
      ...(won ? { next_word: next } : { give_hint: hint, show_spelling: show, skip_word: () => finish('incorrect'), ...(lesson ? { open_lesson: openLesson } : {}) }),
      ...(spelling ? {
        add_letters: ({ letters: s }) => {
          const list = s.toUpperCase().match(/[A-Z]/g) || [];
          if (!list.length) throw new Error('No letters in that.');
          list.forEach((l) => addLetter(l, 'voice'));
        },
        remove_letter: ({ position }) => {
          const i = position === 0 ? entriesRef.current.length - 1 : position - 1;
          if (!entriesRef.current[i]) throw new Error('That box is empty.');
          takeBack(i);
        },
        clear_letters: startOver, check_answer: check,
      } : {}),
      ...(phase === 'confirm' ? { choose_letter: ({ letter }) => {
        const L = letter.trim().toUpperCase();
        if (!suspects[0].options.includes(L)) throw new Error(`Choose one of: ${suspects[0].options.join(', ').toLowerCase()}.`);
        return choose(L);
      } } : {}),
    },
  });

  // The question waits underneath, letters and all.
  if (open) return <window.LessonScreen lesson={lesson} inRound onTaken={() => hud.onLesson(lesson.id)} onClose={() => { setOpen(false); setSays(ASK); sayWord(false); }} />;

  // ── Draw ───────────────────────────────────────────────────────────────────
  const n = letters.length, gap = n > 7 ? 6 : 12, box = Math.min(118, Math.floor((580 - gap * (n - 1)) / n));
  const twoRows = bank.length > 8, usedBlocks = new Set(entries.filter(Boolean).map((e) => e.block));
  const [before, after] = window.WORDS.blanked(word).split('_____');

  return (
    <window.ComicPage>
      <window.RoundHeader title="Spell it" hud={leave} />
      <window.RoundPanel says={says} mood={won ? 'cheer' : (micOn && micReady) || live ? 'listen' : 'happy'} win={win}
        left={(
          <Part id="clue" style={{ position: 'absolute', left: 39, top: 149, width: 580, height: 426 }}>
            <Scene word={word}>
              <div style={{ position: 'absolute', left: 18, top: 18, maxWidth: 540, background: CK.yellow, border: `5px solid ${CK.ink}`, padding: '8px 16px', font: `700 25px/1.35 ${CK.letters}` }}>
                {before}{won ? <b>{word.word}</b> : <span aria-label="blank" style={{ display: 'inline-block', width: 84, borderBottom: `5px solid ${CK.ink}` }}>&nbsp;</span>}{after}
              </div>
            </Scene>
          </Part>
        )}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
          <Part id="hear"><Btn bg={CK.blue} tool="hear_word" h={62} size={21} pad={crowded ? 0 : 20} aria-label="Hear it again" onClick={() => sayWord(false)}><Icon name="hear" />{crowded ? '' : helping ? 'Hear it' : 'Hear it again'}</Btn></Part>
          {helping && <LinkBtn tool="give_hint" onClick={hint}>{hints ? 'Next letter' : 'Hint'}</LinkBtn>}
          {helping && offer && lesson && <LinkBtn tool="open_lesson" onClick={openLesson}>Lesson</LinkBtn>}
          {missed && !won && (shown ? <LinkBtn tool="skip_word" onClick={() => finish('incorrect')}>Skip it</LinkBtn> : <LinkBtn tool="show_spelling" onClick={show}>Show me</LinkBtn>)}
        </div>
      </window.RoundPanel>

      <Part id="boxes" style={{ position: 'absolute', left: 640, top: 384, width: 588, height: 178, display: 'flex', alignItems: 'center', justifyContent: 'center', gap }}>
        {letters.map((l, i) => {
          const mark = marks[i], asking = phase === 'confirm' && suspects[0].i === i;
          return (
            <button type="button" key={i} data-tool="remove_letter" disabled={!l || !spelling} onClick={() => takeBack(i)} aria-label={l ? `Box ${i + 1}: ${l}${mark === 'wrong' ? ', change this one' : ''}. Tap to take it back` : `Box ${i + 1}, empty`}
              style={{ width: box, height: Math.max(box, 64), padding: 0, border: `6px ${l ? 'solid' : 'dashed'} ${mark === 'wrong' ? CK.red : CK.ink}`, background: won ? '#c9f2d3' : mark === 'wrong' ? '#ffe1df' : asking ? CK.sky : l ? CK.yellow : CK.paper, font: `700 ${Math.round(box * .6)}px/1 ${CK.letters}` }}>{l}</button>
          );
        })}
      </Part>

      {phase === 'confirm' ? (
        <Part id="choices" style={{ ...window.ROUND_ROW, left: 32, width: 930, display: 'flex', alignItems: 'center', gap: 22 }}>
          <span style={{ fontWeight: 700, fontSize: 24 }}>Box {suspects[0].i + 1}: which letter did you mean?</span>
          {suspects[0].options.map((o) => <Btn key={o} tool="choose_letter" h={88} pad={0} aria-label={`I meant ${o.toLowerCase()}`} onClick={() => choose(o)} style={{ width: 88, font: `700 52px/1 ${CK.letters}` }}>{o.toLowerCase()}</Btn>)}
        </Part>
      ) : !won && (
        <div style={{ ...window.ROUND_ROW, left: 32, width: 940, display: 'flex', alignItems: 'center', gap: 26 }}>
          {!live && <Part id="mic"><Btn h={84} pad={18} size={20} bg={!micOn ? CK.paper : micReady ? CK.red : CK.yellow} fg={micOn && micReady ? '#fff' : CK.ink} aria-pressed={micOn} onClick={micOn ? stopMic : startMic}><Icon name="mic" />{!micOn ? 'Say it' : micReady ? 'Stop' : 'Wait…'}</Btn>
            {window.HomeEars.comparing && <div style={{ textAlign: 'center' }}><LinkBtn size={16} style={{ marginTop: 6, marginBottom: -14 }} onClick={switchWay}>{way === 'home' ? 'Ears: home computer' : window.FamilyOSEars ? 'Ears: this TV' : 'Ears: this browser'}</LinkBtn></div>}</Part>}
          <Part id="letters" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px 14px', maxWidth: 760, padding: 4 }}>
            {bank.map((b) => <LetterBlock key={b.id} letter={b.letter} used={usedBlocks.has(b.id)} w={twoRows ? 70 : 76} h={twoRows ? 62 : 84} onPick={() => addLetter(b.letter, 'hand', b.id)} />)}
          </Part>
        </div>
      )}
      <Part id="done" style={{ ...window.ROUND_ROW, left: 994, width: 248, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        {won ? <window.NextBtn onNext={next} />
          : <Btn main h={92} size={28} tool="check_answer" data-ready={placed === target.length ? '' : undefined} disabled={!spelling || !placed} onClick={check}>Done</Btn>}
        {spelling && placed > 1 && <LinkBtn tool="clear_letters" size={18} style={{ marginTop: 6, marginBottom: -14 }} onClick={startOver}>Start over</LinkBtn>}
      </Part>

      {won && <window.Party n={hud.index} />}

      {!config.student && (
        <window.SideTests mic={{ open: micDebug, set: setMicDebug }} buttons={won || phase === 'confirm' ? [] : [
          ['Spells it right', () => standIn(target)],
          ['Sound-alike slip', () => standIn(window.PHON.makeConfusableSpelling(target))],
          ['A real mistake', () => standIn(window.PHON.makeWrongSpelling(target))],
          ['One more letter', () => addLetter(target[placed] || 'A', 'demo')],
        ]} />
      )}
    </window.ComicPage>
  );

  // Stand-in for a spoken answer: letters arrive one by one, then it is checked.
  function standIn(word_) {
    startOver();
    const list = Array.isArray(word_) ? word_ : word_.split('');
    list.forEach((l, i) => timers.current.push(setTimeout(() => handlers.current.addLetter(l, 'demo'), 150 + i * 130)));
    timers.current.push(setTimeout(() => handlers.current.check(), 500 + list.length * 130));
  }
}

Object.assign(window, { SpellingScreen });
