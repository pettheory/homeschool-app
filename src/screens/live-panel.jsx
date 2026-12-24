/* live-panel.jsx — the testing panel that sits beside a guest round, outside the child's
   page: talk to Bolt through OpenAI or Gemini, watch what it hears, says and does, and what
   it costs. Also hosts the stand-in answers. Exports LivePanel, SideTests, useLiveOn. */
import React from 'react';
import { createPortal } from 'react-dom';

const NAMES = { gemini: 'Gemini', openai: 'OpenAI' };
const usd = (n) => (n == null ? 'not known yet' : n < 0.995 ? `${(n * 100).toFixed(n < 0.0995 ? 2 : 1)}¢` : `$${n.toFixed(2)}`);
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const middle = (list) => [...list].sort((a, b) => a - b)[Math.ceil(list.length / 2) - 1];

function useLive() {
  const [, redraw] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => window.Live.subscribe(redraw), []);
  return window.Live.state;
}
// Only re-renders when a conversation starts or stops, not on every word.
function useLiveOn() {
  return React.useSyncExternalStore(window.Live.subscribe, () => window.Live.on);
}

function LivePanel({ onCosts }) {
  const { CK, Btn, LinkBtn, Segmented, Toggle } = window, L = window.Live, s = useLive();
  const [grownUp, setGrownUp] = React.useState(() => sessionStorage.getItem('liveGrownUp') === 'yes');
  const list = React.useRef(null), voice = window.useVoiceProblem();
  React.useEffect(() => { L.refresh(); }, []);
  React.useEffect(() => { const b = list.current; if (b) b.scrollTop = b.scrollHeight; }, [s.lines]);
  const info = s.info?.[s.provider], off = s.status === 'off';
  return createPortal(
    <section className="ck" aria-label="Talk to Bolt" style={{ height: 'auto', padding: '20px 20px 16px', borderBottom: `5px solid ${CK.ink}` }}>
      <h2 style={{ fontWeight: 800, fontSize: 22, marginBottom: 12 }}>Talk to Bolt</h2>
      <Segmented label="Which AI" size={17} h={44} value={s.provider} onChange={L.choose} disabled={s.status === 'connecting'} options={Object.entries(NAMES).map(([value, label]) => ({ value, label }))} />
      <p style={{ fontSize: 14, margin: '8px 0 14px', color: CK.soft }}>{info ? (info.ready ? info.model : `No ${NAMES[s.provider]} key in .env`) : ''}{info && s.provider === 'openai' ? ' · lab testing only' : ''}</p>
      {!grownUp ? (
        <div style={{ fontSize: 15, lineHeight: 1.45 }}>
          <p>For grown-ups testing. Google’s terms don’t allow Gemini in apps for under-18s, and OpenAI asks for a parent’s consent and extra data settings first, so students’ rounds don’t have this.</p>
          <Btn h={46} size={16} pad={14} style={{ marginTop: 12 }} onClick={() => { sessionStorage.setItem('liveGrownUp', 'yes'); setGrownUp(true); }}>I’m a grown-up</Btn>
        </div>
      ) : (<>
        <Btn bg={off ? CK.blue : CK.red} fg={off ? CK.ink : '#fff'} h={56} size={19} pad={20} disabled={off && !info?.ready} onClick={off ? L.start : L.stop} style={{ width: 'calc(100% - 6px)' }}>{off ? 'Start talking' : 'Stop'}</Btn>
        <div aria-live="polite" style={{ fontSize: 15, marginTop: 14, minHeight: 20 }}>{s.status === 'connecting' ? `Calling ${NAMES[s.provider]}…` : s.status === 'on' ? (s.speaking ? 'Bolt is talking' : 'Listening') : ''}</div>
        {s.error && <p role="alert" style={{ fontSize: 15, lineHeight: 1.4, fontWeight: 700, background: '#ffe1df', border: `4px solid ${CK.red}`, padding: '9px 11px', marginTop: 8, overflowWrap: 'anywhere' }}>{s.error}</p>}
        {(s.status === 'on' || s.last) && (
          <dl style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '5px 14px', fontSize: 15, margin: '10px 0 0' }}>
            <dt>Time</dt><dd style={{ margin: 0, fontWeight: 700 }}>{clock(s.seconds)}</dd>
            <dt>Cost, about</dt><dd style={{ margin: 0, fontWeight: 700 }}>{usd(s.usd)}</dd>
            <dt>Usual wait</dt><dd style={{ margin: 0, fontWeight: 700 }}>{s.waits.length ? `${(middle(s.waits) / 1000).toFixed(1)} s` : 'no answers yet'}</dd>
          </dl>
        )}
        {s.lines.length > 0 && (
          <div ref={list} tabIndex={0} role="log" aria-label="Conversation" style={{ maxHeight: 230, overflowY: 'auto', marginTop: 12, border: `4px solid ${CK.ink}`, padding: '8px 10px', fontSize: 14.5, lineHeight: 1.4 }}>
            {s.lines.map((l, i) => (l.who === 'did' ? <p key={i} style={{ margin: '3px 0', color: CK.soft }}>→ {l.text}</p> : <p key={i} style={{ margin: '3px 0' }}><b>{l.who === 'you' ? 'You' : 'Bolt'}:</b> {l.text}</p>))}
          </div>
        )}
        {s.status === 'on' && <Btn h={42} size={15} pad={12} style={{ marginTop: 12 }} onClick={L.misheard}>It misheard me</Btn>}
        {s.last && (
          <div style={{ marginTop: 14, fontSize: 15 }}>
            <p style={{ fontWeight: 700, marginBottom: 8 }}>{s.last.rated ? 'Thanks, noted.' : `How was ${NAMES[s.last.provider]}?`}</p>
            {!s.last.rated && <div style={{ display: 'flex', gap: 10 }}>{[['good', 'Good'], ['ok', 'OK'], ['poor', 'Poor']].map(([v, t]) => <Btn key={v} h={42} size={15} pad={12} onClick={() => L.rate(v)}>{t}</Btn>)}</div>}
          </div>
        )}
        <div style={{ marginTop: 16, zoom: .82 }}><Toggle label="Keep the words in the log" hint="Off: only timing, tools and cost are saved." value={s.keepWords} onChange={L.setKeepWords} /></div>
      </>)}
      {voice && <p role="alert" style={{ fontSize: 15, lineHeight: 1.4, border: `4px solid ${CK.ink}`, background: CK.yellow, padding: '9px 11px', marginTop: 14 }}><b>Bolt is using this computer’s own voice.</b> {voice}</p>}
      <LinkBtn size={16} style={{ padding: '14px 0 0' }} onClick={onCosts}>Compare costs</LinkBtn>
    </section>, document.getElementById('side-live'),
  );
}

// ── Mic console: what the recognizer heard, and which letters came out ──────
function MicConsole() {
  const { CK } = window;
  const [events, setEvents] = React.useState(() => window.__micEvents.slice(-40));
  const box = React.useRef(null);
  React.useEffect(() => {
    const on = (e) => setEvents((old) => [...old.slice(-80), e.detail]);
    window.addEventListener('miclog', on);
    return () => window.removeEventListener('miclog', on);
  }, []);
  React.useEffect(() => { box.current.scrollTop = box.current.scrollHeight; }, [events]);
  return (
    <div ref={box} tabIndex={0} role="log" aria-label="Mic console" style={{ maxHeight: 200, overflowY: 'auto', border: `4px solid ${CK.ink}`, padding: '6px 9px', marginTop: 10, font: '12.5px/1.5 ui-monospace, monospace', wordBreak: 'break-word' }}>
      {!events.length && 'Nothing yet. Tap “Say it” and speak.'}
      {events.map((e, i) => <div key={i}><b>{e.kind}</b> {e.detail}</div>)}
    </div>
  );
}

function SideTests({ buttons, mic }) {
  const { CK, Btn, Toggle } = window;
  if (!buttons.length && !mic) return null;
  return createPortal(
    <section className="ck" aria-label="Stand-in answers" style={{ height: 'auto', padding: '18px 20px 24px' }}>
      <h2 style={{ fontWeight: 800, fontSize: 18, marginBottom: 12 }}>Stand-in answers</h2>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>{buttons.map(([label, run]) => <Btn key={label} h={42} size={15} pad={12} onClick={run}>{label}</Btn>)}</div>
      {mic && <div style={{ marginTop: 18, zoom: .82 }}><Toggle label="Mic console" hint="Shows what the mic heard. While open, it also records spelling to a folder on this computer." value={mic.open} onChange={mic.set} /></div>}
      {mic && mic.open && <MicConsole />}
    </section>, document.getElementById('side-tests'),
  );
}

Object.assign(window, { LivePanel, SideTests, useLiveOn, usd, clock, LIVE_NAMES: NAMES });
