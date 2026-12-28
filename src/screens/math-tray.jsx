/* math-tray.jsx — Cut the tray: times, as a tray of cookies. Cutting 6 × 15 at ten makes two easy
   pieces, 60 and 30. Cutting is offered, never required. Exports TrayScreen. */
import React from 'react';

const SEA = '#8fd0ff', AREA = { w: 766, h: 426 };

function TrayScreen({ word: q, config, hud, onResult }) {
  const M = window.MATH, { CK, Part, Dots, MathBolt, AnswerBoxes, NumberRow, DoneButton, HelpLinks, Sum } = window;
  const [cut, setCut] = React.useState(0); // how many columns are left of the knife; 0 = whole
  const [totals, setTotals] = React.useState(false); // each piece's number is showing
  const left = q.a * cut, right = q.a * (q.b - cut);
  const slice = (n) => { setCut(n); setTotals(false); };
  const m = window.useMath({
    q, hud, onResult,
    grade: (put) => (put.length < m.size ? { unfinished: `Not yet. There ${m.size === 1 ? 'is 1 box' : `are ${m.size} boxes`} to fill.` }
      : Number(put) === q.answer ? { right: true, says: cut ? `Yes! ${left} and ${right} make ${q.answer}.` : `Yes! ${q.label} is ${q.answer}.` }
        : { says: cut ? 'Not yet. Count one piece, then the other.' : 'Not yet. Try cutting the tray.' }),
    hint: () => {
      if (!cut) { slice(M.bestCut(q.b)); return 'Try it cut here. How many in each piece?'; }
      setTotals(true);
      return 'There’s each piece. Now put them together.';
    },
    show: () => {
      const n = M.bestCut(q.b);
      setCut(n); setTotals(true);
      return `${q.a * n} and ${q.a * (q.b - n)} make ${q.answer}. Now you put it in.`;
    },
  });
  const cutAt = (n) => {
    if (m.phase !== 'play') return;
    if (n === cut) { slice(0); m.setSays('Where will you cut it?'); return; }
    slice(n);
    const easy = [5, 10].some((x) => n === x || q.b - n === x) || n * 2 === q.b || q.b <= 5;
    m.setSays(easy ? 'Nice cut! How many in each piece?' : 'That works. Is there an easier place to cut?');
  };

  // The tray fills its space. Tall trays get cookies set wider apart, so there is room to tap.
  const ch = Math.min(84, Math.floor(272 / q.a)), cw = Math.min(84, Math.floor(690 / q.b), ch * 2);
  const w = cw * q.b, h = ch * q.a, x = Math.round((AREA.w - w) / 2), y = 64 + Math.round((286 - h) / 2), r = Math.min(cw, ch) * .37;
  const id = React.useId().replace(/:/g, '');
  const name = (n) => `${q.a} × ${n}`;
  window.usePage({
    title: 'math: cut the tray', word: null,
    parts: [
      { id: 'tray', about: `Here’s a tray with ${q.a} rows of ${q.b} cookies. How many is that?` },
      ...(m.won ? [] : [{ id: 'cuts', about: 'Tap an arrow to cut the tray into two easier pieces. Tap it again to join them.' }]),
      { id: 'answer', about: 'Your answer goes in these boxes.' },
      ...(m.phase === 'play' ? [{ id: 'numbers', about: 'Tap the numbers here, or say the answer out loud.' }] : []),
      { id: 'done', about: m.won ? 'The next one comes by itself. Tap Next to go now.' : 'Tap Done when it looks right to you. There’s no timer.' },
      { id: 'hear', about: 'Tap here to hear the question again.', tour: false },
      ...window.headerParts(hud, false), ...(m.phase === 'ask' ? [{ id: 'choices' }] : []), ...(m.phase === 'play' && !m.live ? [{ id: 'mic' }] : []),
    ],
    state: () => ({ ...m.state(), rows: q.a, columns: q.b, cut_after_column: cut, ...(cut ? { pieces: [name(cut), name(q.b - cut)] } : {}), number_in_boxes: m.put }),
    actions: { ...m.actions, ...(m.phase === 'play' ? { cut_tray: ({ after }) => {
      if (after < 0 || after >= q.b) throw new Error(`Cut after column 1 to ${q.b - 1}, or 0 to join the pieces.`);
      if (after !== cut) cutAt(after || cut);
    } } : {}) },
  });

  return (
    <window.ComicPage>
      <window.RoundHeader title="Cut the tray" hud={m.hud} />
      <div style={{ position: 'absolute', left: 32, top: 142, width: 1210, height: 440, ...window.COMIC_PANEL }} />
      <div style={{ position: 'absolute', left: 39, top: 149, width: AREA.w, height: AREA.h, overflow: 'hidden', background: '#fff0c9' }}>
        <Dots color="#ffe08f" />
        <Part id="tray" data-tool="cut_tray" style={{ position: 'absolute', left: x - 7, top: y - 7, width: w + 14, height: h + 14, border: `7px solid ${CK.ink}`, cursor: m.phase === 'play' ? 'pointer' : 'default' }}
          onClick={(e) => { const box = e.currentTarget.getBoundingClientRect(); const n = Math.round((e.clientX - box.left) / box.width * (w + 14) / cw - 7 / cw); if (n > 0 && n < q.b && n !== cut) cutAt(n); }}>
          <svg width={w} height={h} role="img" aria-label={`${q.a} rows of ${q.b} cookies`} style={{ display: 'block' }}>
            <defs><pattern id={id} width={cw} height={ch} patternUnits="userSpaceOnUse">
              <circle cx={cw / 2} cy={ch / 2} r={r} fill="#d9964a" stroke={CK.ink} strokeWidth={Math.max(2.5, r * .22)} />
              {[[-.35, -.3], [.3, -.2], [-.1, .4]].map(([dx, dy]) => <circle key={dx} cx={cw / 2 + dx * r} cy={ch / 2 + dy * r} r={r * .2} fill="#5a2f12" />)}
            </pattern></defs>
            <rect width={cut ? cut * cw : w} height={h} fill={CK.yellow} />
            {cut > 0 && <rect x={cut * cw} width={w - cut * cw} height={h} fill={SEA} />}
            <rect width={w} height={h} fill={`url(#${id})`} />
          </svg>
        </Part>
        {cut > 0 && <div aria-hidden="true" style={{ position: 'absolute', left: x + cut * cw - 6, top: y - 20, width: 12, height: h + 40, background: CK.red, border: `4px solid ${CK.ink}` }} />}
        <Part id="cuts" style={{ position: 'absolute', left: x + cw / 2, top: y - 66, display: 'flex' }}>
          {!m.won && Array.from({ length: q.b - 1 }, (_, i) => i + 1).map((n) => (
            <button type="button" key={n} data-tool="cut_tray" aria-pressed={n === cut} aria-label={`Cut after ${n}`} disabled={m.phase !== 'play'} onClick={() => cutAt(n)} style={{ width: cw, height: 50, padding: 0, border: 0, background: 'transparent', display: 'grid', placeItems: 'center' }}>
              <svg width={n === cut ? 34 : 22} height={n === cut ? 34 : 22} viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5 H21 L12 21Z" fill={n === cut ? CK.red : CK.paper} stroke={CK.ink} strokeWidth="3" strokeLinejoin="round" /></svg>
            </button>
          ))}
        </Part>
        {cut > 0 && [[cut, x + cut * cw / 2], [q.b - cut, x + (cut + q.b) * cw / 2]].map(([n, mid], i) => (
          <span key={i} style={{ position: 'absolute', left: mid + (cw * n < 60 ? (i ? 14 : -14) : 0), top: y + h + 24, transform: 'translateX(-50%)', font: `700 25px/1 ${CK.letters}`, whiteSpace: 'nowrap' }}>{name(n)}</span>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 805, top: 149, width: 7, height: 426, background: CK.ink }} />
      <div style={{ position: 'absolute', left: 812, top: 149, width: 423, height: 426, padding: '18px 20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ height: 126, display: 'flex', alignItems: 'center' }}><MathBolt m={m} /></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Sum size={m.size > 2 ? 36 : 42}>{q.label} =</Sum><AnswerBoxes m={m} w={m.size > 2 ? 56 : 74} /></div>
        {cut > 0 ? (
          <div style={{ display: 'flex', gap: 12 }}>{[[cut, CK.yellow], [q.b - cut, SEA]].map(([n, bg], i) => (
            <div key={i} style={{ flex: 1, height: 58, border: `5px solid ${CK.ink}`, background: bg, display: 'grid', placeItems: 'center' }}><Sum size={q.a * n > 99 || n > 9 ? 23 : 25}>{name(n)} = {totals || m.won ? q.a * n : '?'}</Sum></div>
          ))}</div>
        ) : <div style={{ height: 58, border: `5px dashed ${CK.ink}`, display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 20 }}>{m.won ? q.done : 'Tap an arrow to cut'}</div>}
        <HelpLinks m={m} hint={cut > 0 || m.missed} />
      </div>
      <NumberRow m={m} />
      <DoneButton m={m} ready={m.put.length > 0} />
      {!config.student && <window.SideTests buttons={window.numberTests(m)} />}
    </window.ComicPage>
  );
}

Object.assign(window, { TrayScreen });
