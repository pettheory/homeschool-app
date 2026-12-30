/* math-frog.jsx — Frog jumps: adding and taking away on a number line, in any jumps the child
   likes. When the jumps add up, they say where the frog landed. Exports FrogScreen. */
import React from 'react';

const X0 = 58, WIDTH = 1080, LINE = 314;
const down10 = (n) => Math.floor(n / 10) * 10, up10 = (n) => Math.ceil(n / 10) * 10;
// The stretch of line to show, with room to jump a little too far.
function stretch({ a, answer, sign }) {
  const [lo, hi] = sign > 0 ? [down10(Math.max(0, a - 1)), up10(answer + 9)] : [down10(Math.max(0, answer - 9)), up10(a + 1)];
  const unit = WIDTH / (hi - lo);
  return { lo, hi, unit, pads: [10, 20, 50, 100].find((s) => s * unit >= 100) || 100, ticks: unit >= 9 ? 1 : unit >= 3 ? 5 : 10 };
}
const signed = (n) => `${n < 0 ? '−' : '+'}${Math.abs(n)}`;

function FrogScreen({ word: q, config, hud, onResult }) {
  const M = window.MATH, { CK, Btn, LinkBtn, Part, Dots, Pic, MathBolt, AnswerBoxes, MicButton, NumberRow, DoneButton, HelpLinks, Sum } = window;
  const [jumps, setJumps] = React.useState([]); // signed, in order
  const [knows, setKnows] = React.useState(false); // skipped the jumping
  const { lo, hi, unit, pads, ticks } = React.useMemo(() => stretch(q), [q]);
  const sum = jumps.reduce((n, j) => n + j, 0), togo = q.b - sum * q.sign, at = q.a + sum, landed = togo === 0;
  const answering = landed || knows;
  const m = window.useMath({
    q, hud, onResult, typing: answering, listening: answering ? undefined : 'Listening… say a jump, like “ten”',
    grade: (put) => {
      if (!answering) return { unfinished: 'Keep jumping. Then tell me where the frog lands.' };
      if (put.length < m.size) return { unfinished: `Not yet. There ${m.size === 1 ? 'is 1 box' : `are ${m.size} boxes`} to fill.` };
      if (Number(put) === q.answer) return { right: true, says: `Yes! ${q.label} is ${q.answer}.` };
      if (landed) return { says: 'Not yet. Look which lily pad is closest.' };
      setKnows(false); m.setPut('');
      return { says: 'Not yet. Let’s jump it.' };
    },
    hint: () => {
      if (landed) { const ten = down10(q.answer); return q.answer === ten ? 'The frog is sitting right on a ten.' : `Count on from ${ten}.`; }
      if (togo < 0) return `Go ${-togo} the other way.`;
      return `Try a jump of ${M.jumps(togo)[0]}.`;
    },
    show: () => {
      const list = M.jumps(q.b);
      setJumps(list.map((j) => j * q.sign)); setKnows(false);
      return `The frog lands on ${q.answer}. Now you put it in.`;
    },
    // A jump, unless the number is the answer itself: then they know it already.
    heard: (text) => {
      if (answering) return m.hearNumber(text);
      const said = M.numbers(text);
      if (said.length === 1 && M.hear(text, q.answer).number === q.answer) { setKnows(true); return m.hearNumber(text); }
      const list = M.hearJumps(text, q.sign);
      if (!list.length) return m.tell('I didn’t catch a number. Try again, or tap a jump.');
      return jump(...list);
    },
  });
  function jump(...list) {
    if (m.phase !== 'play' || answering) throw new Error('The jumping is done.');
    const to = list.reduce((path, j) => [...path, path[path.length - 1] + j], [at]);
    if (to.some((n) => n < lo || n > hi)) { m.setSays('That’s off the end of the pond! Try a smaller jump.'); return { result: 'too far, off the end' }; }
    if (jumps.length + list.length > 30) { m.setSays('That’s a lot of jumps! Try some bigger ones.'); return { result: 'too many jumps' }; }
    const left = q.b - (to[to.length - 1] - q.a) * q.sign;
    setJumps([...jumps, ...list]);
    if (left === 0) m.tell(`You jumped ${q.b}! Where did you land?`);
    else m.setSays(left > 0 ? `${left} to go.` : `Too far! Go ${-left} the other way.`);
    return { result: left === 0 ? 'all jumped, now ask where the frog landed' : left > 0 ? `${left} to go` : `${-left} too far` };
  }
  const undo = () => { setJumps(jumps.slice(0, -1)); m.setSays('Try a different jump.'); };

  const px = (n) => X0 + (n - lo) * unit;
  let from = q.a;
  const arcs = jumps.map((j) => { const start = Math.min(from, from + j), w = Math.abs(j) * unit; from += j; return { x: px(start), w, h: Math.min(104, 22 + w * .3), j }; });
  const forward = [...(q.b >= 80 ? [100] : []), 10, 5, 1], buttons = [...forward.map((n) => n * q.sign), -1 * q.sign, -5 * q.sign];
  const wave = Array.from({ length: 11 }, (_, i) => ` T${230 + i * 120} ${LINE + 14}`).join('');
  window.usePage({
    title: 'math: frog jumps', word: null,
    parts: [
      { id: 'line', about: `The frog starts at ${q.a}. The lily pads are the ${pads === 10 ? 'tens' : 'big numbers'}.` },
      ...(m.won ? [] : answering ? [{ id: 'numbers', about: 'Tap the number where the frog landed, or say it.' }] : [{ id: 'jumps', about: `Jump ${q.b} in any jumps you like. Too far? Jump the other way.` }]),
      { id: 'answer', about: 'The number where the frog lands goes in these boxes.' },
      ...(answering ? [{ id: 'done', about: m.won ? 'The next one comes by itself. Tap Next to go now.' : 'Tap Done when it looks right to you. There’s no timer.' }] : []),
      { id: 'hear', about: 'Tap here to hear the question again.', tour: false },
      ...window.headerParts(hud, false), ...(m.phase === 'ask' ? [{ id: 'choices' }] : []), ...(m.phase === 'play' && !m.live ? [{ id: 'mic' }] : []),
    ],
    state: () => ({ ...m.state(), frog_started_at: q.a, jumps_so_far: jumps, ...(answering ? { number_in_boxes: m.put, waiting_for: 'where the frog landed' } : { still_to_jump: togo }) }),
    actions: { ...m.actions, ...(m.phase === 'play' && !answering ? { jump: ({ by }) => { if (!by) throw new Error('A jump can’t be 0.'); return jump(by); }, stop_jumping: () => setKnows(true), ...(jumps.length ? { undo_jump: undo } : {}) } : {}) },
  });

  return (
    <window.ComicPage>
      <window.RoundHeader title="Frog jumps" hud={m.hud} />
      <Part id="line" style={{ position: 'absolute', left: 32, top: 142, width: 1210, height: 440, ...window.COMIC_PANEL, background: CK.sky, overflow: 'hidden' }}>
        <Dots color="#a9d6ff" />
        <svg role="img" aria-label={`A number line from ${lo} to ${hi}. The frog is ${jumps.length ? 'jumping' : `at ${q.a}`}.`} width="1196" height="426" viewBox="0 0 1196 426" style={{ position: 'absolute', left: 0, top: 0 }}>
          <path d={`M-10 ${LINE + 14} Q50 ${LINE - 4} 110 ${LINE + 14}${wave} V440 H-10Z`} fill={CK.blue} stroke={CK.ink} strokeWidth="7" />
          {Array.from({ length: Math.floor((hi - lo) / ticks) + 1 }, (_, i) => lo + i * ticks).filter((n) => n % pads).map((n) => { const big = n % (ticks === 1 ? 5 : 10) === 0; return <path key={n} d={`M${px(n)} ${LINE + (big ? 0 : 8)} V${LINE + 26}`} stroke={CK.ink} strokeWidth={big ? 6 : 4} strokeLinecap="round" />; })}
          {Array.from({ length: Math.floor((hi - lo) / 10) + 1 }, (_, i) => lo + i * 10).filter((n) => n % pads === 0).map((n) => <ellipse key={n} cx={px(n)} cy={LINE + 20} rx="42" ry="15" fill={CK.green} stroke={CK.ink} strokeWidth="6" />)}
        </svg>
        {Array.from({ length: Math.floor((hi - lo) / 10) + 1 }, (_, i) => lo + i * 10).filter((n) => n % pads === 0).map((n) => <span key={n} style={{ position: 'absolute', left: px(n), top: LINE + 46, transform: 'translateX(-50%)', font: `700 36px/1 ${CK.letters}`, color: '#fff', WebkitTextStroke: `7px ${CK.ink}`, paintOrder: 'stroke fill' }}>{n}</span>)}
        {arcs.map(({ x, w, h, j }, i) => (
          <div key={i} style={{ position: 'absolute', left: x, top: LINE - h, width: w, height: h }}>
            <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ display: 'block', overflow: 'visible' }}><path d="M2 100 C10 -32 90 -32 98 100" fill="none" stroke={j * q.sign < 0 ? CK.red : CK.ink} strokeWidth="7" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
            {w >= 46 && <span style={{ position: 'absolute', left: '50%', top: i === arcs.length - 1 ? Math.min(-30, h - 104) : -30, transform: 'translateX(-50%)', background: CK.paper, border: `4px solid ${CK.ink}`, padding: '3px 8px', font: `700 ${w < 70 ? 19 : 25}px/1.1 ${CK.letters}`, whiteSpace: 'nowrap' }}>{signed(j)}</span>}
          </div>
        ))}
        <div style={{ position: 'absolute', left: px(at) - 46, top: LINE - 66, transition: 'left .25s' }}><Pic name="frog" w={92} /></div>
        <div style={{ position: 'absolute', left: 20, top: 16, width: 600, height: 108, background: CK.paper, border: `6px solid ${CK.ink}`, padding: '0 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <MathBolt m={m} size={78} text={22} /><HelpLinks m={m} style={{ flex: 'none' }} />
        </div>
        <div style={{ position: 'absolute', right: 20, top: 16, height: 108, background: CK.paper, border: `6px solid ${CK.ink}`, padding: '0 14px 0 18px', display: 'flex', alignItems: 'center', gap: 12 }}><Sum size={40}>{q.label} =</Sum><AnswerBoxes m={m} w={m.size > 2 ? 54 : 64} h={76} /></div>
      </Part>
      {answering ? <NumberRow m={m} /> : (
        <div style={{ ...window.ROUND_ROW, left: 32, width: 1210, display: 'flex', alignItems: 'center', gap: 18 }}>
          <MicButton m={m} />
          <Part id="jumps" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {buttons.map((n) => <Btn key={n} tool="jump" h={88} pad={0} bg={n * q.sign > 0 ? CK.yellow : '#ffb3ae'} aria-label={`Jump ${n > 0 ? 'on' : 'back'} ${Math.abs(n)}`} onClick={() => jump(n)} style={{ width: 104, font: `700 38px/1 ${CK.letters}` }}>{signed(n)}</Btn>)}
          </Part>
          {jumps.length > 0 && <LinkBtn tool="undo_jump" onClick={undo}>Undo</LinkBtn>}
          <LinkBtn tool="stop_jumping" style={{ marginLeft: 'auto' }} onClick={() => { setKnows(true); m.setSays(`What’s ${q.label}?`); }}>I know it!</LinkBtn>
        </div>
      )}
      {answering && <DoneButton m={m} ready={m.put.length > 0} />}
      {!config.student && <window.SideTests buttons={answering ? window.numberTests(m) : [['Jumps it', () => { m.facts.current.demo = true; jump(...M.jumps(togo).map((j) => j * q.sign)); }], ['Jumps too far', () => { m.facts.current.demo = true; jump((togo + 1) * q.sign); }]]} />}
    </window.ComicPage>
  );
}

Object.assign(window, { FrogScreen });
