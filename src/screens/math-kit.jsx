/* math-kit.jsx — what the three math games share: the answer boxes, the number blocks, the mic,
   checking, help and stars. The games are math-tray.jsx, math-frog.jsx and math-shop.jsx.
   The answer is always worked out by window.MATH, never by an AI. A spoken number that sounds
   like the right one gets a question ("19 or 90?"), never a wrong mark.
   Exports useMath and the pieces the games draw with. */
import React from 'react';

/* One question. The game brings its own lines and moves:
     grade(put)  → { unfinished: line } or { right, says }
     hint(), show() → the line to say, after changing the picture
     heard(text) → what to do with speech; leave out to take it as the answer
     typing      → can the number boxes be filled now? */
function useMath({ q, hud, onResult, grade, hint, show, heard, typing = true, listening }) {
  const M = window.MATH;
  const [phase, setPhase] = React.useState('play'); // play | ask | won
  const [put, setPut] = React.useState(''); // the digits in the boxes
  const [choices, setChoices] = React.useState([]);
  const [says, setSays] = React.useState(() => M.opening(q));
  const [missed, setMissed] = React.useState(false);
  const [shown, setShown] = React.useState(false);
  const [win, setWin] = React.useState(0);
  const [micOn, setMicOn] = React.useState(false);
  const live = window.useLiveOn(), micReady = window.useMicReady();
  const facts = React.useRef({ misses: 0, hinted: false, gated: false, demo: false });
  const stuck = window.useStuck(phase === 'play' && !missed, put + says);
  const tell = (text) => { setSays(text); window.ttsSay(M.aloud(text)); };

  const now = React.useRef({}); // the latest render's functions, for the mic, keys and timers
  const stopMic = () => { if (window.__micCtl) window.__micCtl.stop(); setMicOn(false); };
  const startMic = () => setMicOn(!!window.startRealMic((text) => now.current.hear(text), false, { toast: listening || 'Listening… say the number' }));
  React.useEffect(() => { window.ttsSay(M.aloud(M.opening(q))); return stopMic; }, []);
  React.useEffect(() => { // the mic is one-shot and ends by itself
    const on = () => { if (!window.__micCtl) setMicOn(false); };
    window.addEventListener('miclog', on);
    return () => window.removeEventListener('miclog', on);
  }, []);
  React.useEffect(() => { if (live && micOn) stopMic(); }, [live]); // the conversation has the mic now

  // ── The number boxes ───────────────────────────────────────────────────────
  const size = String(q.answer).length;
  const type = (d) => { if (phase === 'play' && typing && put.length < size) { setPut(put + d); setSays('Tap Done when it looks right.'); } };
  const takeBack = (i) => { if (phase === 'play') setPut(put.slice(0, i) + put.slice(i + 1)); };
  function hearNumber(text) {
    if (phase !== 'play') return { result: 'already finished' };
    const h = M.hear(text, q.answer);
    if (h.choices) {
      facts.current.gated = true;
      setChoices(h.choices); setPhase('ask');
      tell('Those two sound alike. Which did you mean?');
      return { result: 'which number?', choices: h.choices };
    }
    if (h.number === undefined) { tell('I didn’t catch a number. Try again, or tap it.'); return { result: 'no number heard' }; }
    setPut(String(h.number).slice(0, 4));
    tell(`I heard ${h.number}. Tap Done if that’s right.`);
    return { result: 'in the boxes, not checked yet' };
  }
  const choose = (n) => { setPut(String(n)); setPhase('play'); tell('Got it. Tap Done when you’re ready.'); return { result: 'in the boxes, not checked yet' }; };

  // ── Checking ───────────────────────────────────────────────────────────────
  function check() {
    if (phase !== 'play') return { result: phase === 'won' ? 'already finished' : 'ask which number first' };
    const g = grade(put);
    if (g.unfinished) { tell(g.unfinished); return { result: 'not finished' }; }
    stopMic();
    const { misses, hinted, gated } = facts.current;
    if (g.right) {
      const earned = hud.worth({ word: q.word, skill: 'math', outcome: gated ? 'close' : 'correct', misses, hinted });
      setPhase('won'); setWin(earned); tell(g.says);
      return { result: 'right', stars_earned: earned };
    }
    facts.current.misses++; setMissed(true); tell(g.says);
    return { result: 'not yet' };
  }
  const help = (fn) => { facts.current.hinted = true; const line = fn(); tell(line); return { bolt_said: line }; };
  const giveHint = () => help(hint);
  const showMe = () => { setShown(true); setPut(''); return help(show); };
  const finish = (outcome) => { const { misses, hinted, demo } = facts.current; onResult({ word: q.word, skill: 'math', outcome, misses, hinted, demo }); };
  const next = () => finish(facts.current.gated ? 'close' : 'correct');
  const skip = () => finish('incorrect');
  const repeat = () => tell(M.opening(q));

  now.current = { type, check, next, phase, takeBack: () => takeBack(put.length - 1), hear: (text) => (window.PHON.asksHelp(text) ? giveHint() : heard ? heard(text) : hearNumber(text)) };
  React.useEffect(() => {
    const onKey = (e) => {
      const h = now.current, el = document.activeElement;
      if (e.ctrlKey || e.metaKey || e.altKey || window.PageTools.spot.step >= 0) return;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      if (/^\d$/.test(e.key)) h.type(e.key);
      else if (e.key === 'Backspace') { e.preventDefault(); h.takeBack(); }
      else if (e.key === 'Enter' && !(el && el.tagName === 'BUTTON')) { e.preventDefault(); if (h.phase === 'won') h.next(); else h.check(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const won = phase === 'won', leave = window.counted(hud, won, next);
  // A pretend spoken answer, for the testing panel: said, then checked. Never saved.
  const standIn = (text) => { facts.current.demo = true; setPhase('play'); hearNumber(text); setTimeout(() => { if (now.current.phase === 'play') now.current.check(); }, 700); };
  return {
    q, hud: leave, phase, won, put, setPut, size, choices, says, setSays, tell, missed, stuck, shown, win, micOn, micReady, live, typing, facts,
    startMic, stopMic, type, takeBack, hearNumber, choose, check, giveHint, showMe, next, skip, repeat, standIn, now,
    mood: won ? 'cheer' : (micOn && micReady) || live ? 'listen' : 'happy',
    // What Bolt can do in every math game. The answer itself is never in \`state\`.
    state: () => ({ question: q.label, bolt_said: says, finished: won, question_number: hud.index + 1, questions_in_round: hud.words.length, stars: hud.stars, ...(phase === 'ask' ? { choices } : {}) }),
    actions: {
      hear_word: () => { if (!live) repeat(); return { question: M.aloud(M.opening(q)) }; },
      end_round: leave.onExit,
      ...(won ? { next_word: next } : { give_hint: giveHint, show_answer: showMe, skip_word: skip }),
      ...(phase === 'play' ? { check_answer: check } : {}),
      ...(phase === 'play' && typing ? { enter_number: ({ number }) => hearNumber(String(number)), clear_answer: () => setPut('') } : {}),
      ...(phase === 'ask' ? { choose_number: ({ number }) => { if (!choices.includes(number)) throw new Error(`Choose one of: ${choices.join(', ')}.`); return choose(number); } } : {}),
    },
  };
}

// ── Pieces ───────────────────────────────────────────────────────────────────
function MathBolt({ m, size = 104, text = 23 }) {
  const { Bolt, Part, WinBadge } = window;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, minWidth: 0 }}>
      <Part id="bolt" style={{ position: 'relative' }}><Bolt size={size} mood={m.mood} /><WinBadge win={m.win} style={{ right: -10, top: -12, fontSize: 22, padding: '4px 10px' }} /></Part>
      <div aria-live="polite" style={{ fontWeight: 700, fontSize: text, lineHeight: 1.28 }}>{m.says}</div>
    </div>
  );
}
function AnswerBoxes({ m, w = 74, h = 84 }) {
  const { CK, Part } = window, n = Math.max(m.size, m.put.length);
  return (
    <Part id="answer" style={{ display: 'flex', gap: 10 }}>
      {Array.from({ length: n }, (_, i) => {
        const d = m.put[i];
        return (
          <button type="button" key={i} data-tool="clear_answer" disabled={!d || m.phase !== 'play'} onClick={() => m.takeBack(i)} aria-label={d ? `Box ${i + 1}: ${d}. Tap to take it back` : `Box ${i + 1}, empty`}
            style={{ width: w, height: h, padding: 0, border: `6px ${d ? 'solid' : 'dashed'} ${CK.ink}`, background: m.won ? '#c9f2d3' : d ? CK.yellow : CK.paper, font: `700 ${Math.round(w * .7)}px/1 ${CK.letters}` }}>{d}</button>
        );
      })}
    </Part>
  );
}
function MicButton({ m, label = 'Say it' }) {
  const { CK, Btn, Icon, Part } = window;
  if (m.live) return null;
  return <Part id="mic"><Btn h={80} pad={18} size={20} bg={!m.micOn ? CK.paper : m.micReady ? CK.red : CK.yellow} fg={m.micOn && m.micReady ? '#fff' : CK.ink} aria-pressed={m.micOn} onClick={m.micOn ? m.stopMic : m.startMic}><Icon name="mic" />{!m.micOn ? label : m.micReady ? 'Stop' : 'Wait…'}</Btn></Part>;
}
// The row under the picture: the mic and the numbers, or the sound-alike question.
function NumberRow({ m }) {
  const { CK, Btn, Part } = window;
  if (m.won) return null;
  if (m.phase === 'ask') {
    return (
      <Part id="choices" style={{ ...window.ROUND_ROW, left: 32, width: 940, display: 'flex', alignItems: 'center', gap: 26 }}>
        <span style={{ fontWeight: 800, fontSize: 26 }}>Which did you mean?</span>
        {m.choices.map((n) => <Btn key={n} tool="choose_number" bg={CK.yellow} h={96} pad={26} aria-label={`I meant ${n}`} onClick={() => m.choose(n)} style={{ font: `700 54px/1 ${CK.letters}` }}>{n}</Btn>)}
      </Part>
    );
  }
  return (
    <div style={{ ...window.ROUND_ROW, left: 32, width: 950, display: 'flex', alignItems: 'center', gap: 22 }}>
      <MicButton m={m} />
      <Part id="numbers" style={{ display: 'flex', gap: 10 }}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => <Btn key={d} tool="enter_number" h={80} pad={0} aria-label={`Number ${d}`} onClick={() => m.type(String(d))} style={{ width: 65, minWidth: 0, font: `700 44px/1 ${CK.letters}` }}>{d}</Btn>)}
      </Part>
    </div>
  );
}
// `full`: nothing left to put in, so a remote's selection moves here.
function DoneButton({ m, ready, full = m.put.length >= m.size }) {
  const { Btn, Part } = window;
  return (<>
    {m.won && <window.Party n={m.hud.index} />}
    <Part id="done" style={{ ...window.ROUND_ROW, left: 994, width: 248, display: 'grid', placeItems: 'center' }}>
      {m.won ? <window.NextBtn onNext={m.next} />
        : <Btn main h={92} size={28} tool="check_answer" data-ready={full ? '' : undefined} disabled={!ready || m.phase !== 'play'} onClick={m.check}>Done</Btn>}
    </Part>
  </>);
}
// Hear it again is always there; the rest waits for a miss, one thing at a time. A hint also comes after a while.
function HelpLinks({ m, hint, style }) {
  const { Btn, Icon, LinkBtn, Part } = window;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 2, height: 52, ...style }}>
      <Part id="hear"><Btn h={48} pad={0} tool="hear_word" aria-label="Hear the question again" onClick={m.repeat} style={{ borderWidth: 5, boxShadow: 'none' }}><Icon name="hear" size={24} /></Btn></Part>
      {(hint || m.missed || m.stuck) && !m.won && <LinkBtn tool="give_hint" onClick={m.giveHint}>Hint</LinkBtn>}
      {m.missed && !m.won && (m.shown ? <LinkBtn tool="skip_word" onClick={m.skip}>Skip it</LinkBtn> : <LinkBtn tool="show_answer" onClick={m.showMe}>Show me</LinkBtn>)}
    </div>
  );
}
const Sum = ({ children, size = 42 }) => <span style={{ font: `700 ${size}px/1 ${window.CK.letters}`, whiteSpace: 'nowrap' }}>{children}</span>;
// Stand-ins for the testing panel.
function numberTests(m) {
  if (m.phase !== 'play') return [];
  const { answer } = m.q, twin = window.MATH.twin(answer);
  return [['Gets it right', () => m.standIn(String(answer))], ...(twin ? [['Sound-alike slip', () => m.standIn(String(twin))]] : []), ['A real mistake', () => m.standIn(String(answer + 1))]];
}

Object.assign(window, { useMath, MathBolt, AnswerBoxes, MicButton, NumberRow, DoneButton, HelpLinks, Sum, numberTests });
