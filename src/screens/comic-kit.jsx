/* comic-kit.jsx — the comic look: colours, buttons, Bolt, pictures, page parts and the
   spotlight. Thick black lines, flat colour, printed dots. Exports to window.
   Usage: wrap a screen in <ComicPage>, call usePage() to tell Bolt what can be done on it,
   and wrap anything Bolt should be able to point at in <Part id="…">. */
import React from 'react';

const CK = {
  ink: '#111111', paper: '#ffffff', red: '#e5261f', blue: '#1f8fff', yellow: '#ffd400', green: '#35b85a', sky: '#cfe8ff', soft: '#555555',
  head: '"Lexend", system-ui, sans-serif', letters: '"Andika", "Comic Sans MS", sans-serif', // Andika: made for new readers
};
window.CK = CK;

if (!document.getElementById('ck-css')) {
  const s = document.createElement('style');
  s.id = 'ck-css';
  s.textContent = `
    .ck, .ck *{box-sizing:border-box}
    .ck{position:relative;width:100%;height:100%;overflow:hidden;background:${CK.paper};color:${CK.ink};font-family:${CK.head}}
    .ck button{font-family:${CK.head};color:${CK.ink};cursor:pointer}
    .ck button:disabled{cursor:default}
    .ck-btn{border:6px solid ${CK.ink};box-shadow:6px 6px 0 ${CK.ink};display:inline-flex;align-items:center;justify-content:center;gap:10px;font-weight:800;line-height:1;white-space:nowrap;transition:transform .08s,box-shadow .08s}
    .ck-btn:active:not(:disabled){transform:translate(4px,4px);box-shadow:2px 2px 0 ${CK.ink}}
    .ck-btn:disabled{opacity:.35}
    .ck-link{border:0;background:transparent;font-weight:700;text-decoration:underline;text-underline-offset:4px;padding:10px 12px;line-height:1.1}
    .ck button:focus-visible,.ck input:focus-visible,.ck select:focus-visible,.ck a:focus-visible{outline:5px solid ${CK.blue};outline-offset:3px}
    .remote .ck button:focus{outline:9px solid ${CK.blue};outline-offset:4px}
    .ck h1,.ck h2,.ck p{margin:0}
    @keyframes ckPop{0%{transform:scale(.4)}70%{transform:scale(1.12)}100%{transform:scale(1)}}
    @keyframes ckNod{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}
    @keyframes ckListen{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
    @media (prefers-reduced-motion:reduce){.ck *{animation:none!important;transition:none!important}}
  `;
  document.head.appendChild(s);
}

// How the pages look now (lib/themes.js). App provides the player's; grown-ups' pages stay plain.
const Theme = React.createContext(window.THEMES.for('comic'));
const useTheme = () => React.useContext(Theme);
// The colours behind words, for anything that isn't a drawing's own scene.
const useBackdrop = () => useTheme().scene || SCENES.sky;

// ── Bolt. moods: happy | cheer | listen ─────────────────────────────────────
const star = (cx, cy, R, r) => Array.from({ length: 10 }, (_, i) => {
  const a = (Math.PI / 5) * i - Math.PI / 2, d = i % 2 ? r : R;
  return `${(cx + d * Math.cos(a)).toFixed(1)},${(cy + d * Math.sin(a)).toFixed(1)}`;
}).join(' ');
// What Bolt has on, from the Star shop. App provides the current student's.
const Wearing = React.createContext([]);
function Bolt({ size = 120, mood = 'happy', a = CK.yellow, b = '#f0a81f', wearing }) {
  const own = React.useContext(Wearing), on = wearing || own;
  const wear = (...ids) => <g dangerouslySetInnerHTML={{ __html: ids.filter((id) => on.includes(id)).map((id) => window.WordArt.pic(id)[1]).join('') }} />;
  return (
    <svg width={size} height={size} viewBox="0 0 140 140" role="img" aria-label="Bolt the star"
      style={{ display: 'block', flex: 'none', overflow: 'visible', animation: mood === 'cheer' ? 'ckNod .5s ease-in-out 4' : mood === 'listen' ? 'ckListen 1.4s ease-in-out infinite' : 'none' }}>
      {wear('cape')}
      <polygon points={star(70, 74, 62, 32)} fill={b} stroke={CK.ink} strokeWidth="7" strokeLinejoin="round" />
      <polygon points={star(68, 70, 53, 27)} fill={a} stroke={a} strokeWidth="5" strokeLinejoin="round" />
      <circle cx="57" cy="66" r="6" fill={CK.ink} /><circle cx="83" cy="66" r="6" fill={CK.ink} />
      <circle cx="59" cy="64" r="2" fill="#fff" /><circle cx="85" cy="64" r="2" fill="#fff" />
      {mood === 'cheer' ? <path d="M57 79 Q70 100 83 79 Z" fill={CK.ink} /> : <path d="M58 80 Q70 91 82 80" fill="none" stroke={CK.ink} strokeWidth="5" strokeLinecap="round" />}
      {wear('shades', 'bow', 'hat', 'crown')}
    </svg>
  );
}

const ICONS = {
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>,
  hear: <><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" /><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11" /></>,
  mute: <><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" /><path d="M17 9.5l5 5M22 9.5l-5 5" /></>,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  person: <><circle cx="12" cy="7.6" r="4.4" fill="#fff" /><path d="M3.6 21.4c0-4.6 3.6-7.4 8.4-7.4s8.4 2.8 8.4 7.4z" fill="#fff" /></>,
  back: <path d="M14 5l-7 7 7 7" />,
};
function Icon({ name, size = 26 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>{ICONS[name]}</svg>;
}
function StarIcon({ size = 30 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ flex: 'none', overflow: 'visible' }}><polygon points={star(12, 12.5, 11, 5.2)} fill={CK.yellow} stroke={CK.ink} strokeWidth="2.4" strokeLinejoin="round" /></svg>;
}

// ── Controls. `tool` names the PageTools tool that does the same thing. `main`: the one to press
// next, in the theme's colour. ────────────────────────────────────────────────
function Btn({ children, main, bg = CK.paper, fg = CK.ink, h = 64, size = 22, pad = 26, tool, style, type = 'button', ...rest }) {
  const theme = useTheme();
  return <button type={type} className="ck-btn" data-tool={tool} {...rest} style={{ height: h, minWidth: h, padding: `0 ${pad}px`, background: main ? theme.main : bg, color: main ? '#fff' : fg, fontSize: size, ...style }}>{children}</button>;
}
function LinkBtn({ children, tool, size = 19, style, ...rest }) {
  return <button type="button" className="ck-link" data-tool={tool} {...rest} style={{ fontSize: size, ...style }}>{children}</button>;
}
// `fill`: right across the page, so a remote's Up finds it from anywhere below.
function Segmented({ options, value, onChange, tool, label, size = 18, h = 52, disabled, fill }) {
  return (
    <div role="group" aria-label={label} style={{ display: fill ? 'flex' : 'inline-flex', border: `5px solid ${CK.ink}` }}>
      {options.map((o, i) => (
        <button type="button" key={o.value} data-tool={tool} aria-pressed={value === o.value} disabled={disabled} onClick={() => onChange(o.value)}
          style={{ flex: fill ? 1 : undefined, height: h, padding: '0 18px', border: 0, borderLeft: i ? `5px solid ${CK.ink}` : 0, background: value === o.value ? CK.yellow : CK.paper, fontWeight: 700, fontSize: size, whiteSpace: 'nowrap' }}>{o.label}</button>
      ))}
    </div>
  );
}
function Field({ label, hint, children, style }) {
  return (
    <div style={{ marginBottom: 22, ...style }}>
      <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 9 }}>{label}</div>
      {children}
      {hint && <div style={{ fontSize: 16, marginTop: 8, lineHeight: 1.4 }}>{hint}</div>}
    </div>
  );
}
function Toggle({ label, hint, value, onChange, tool }) {
  return (
    <button type="button" role="switch" aria-checked={value} data-tool={tool} onClick={() => onChange(!value)}
      style={{ display: 'flex', alignItems: 'flex-start', gap: 14, border: 0, background: 'transparent', padding: 0, textAlign: 'left' }}>
      <span style={{ flex: 'none', width: 60, height: 34, border: `5px solid ${CK.ink}`, background: value ? CK.green : CK.paper, position: 'relative' }}>
        <span style={{ position: 'absolute', top: 0, left: value ? 26 : 0, width: 24, height: 24, background: CK.ink, transition: 'left .12s' }} />
      </span>
      <span><span style={{ display: 'block', fontWeight: 700, fontSize: 18, paddingTop: 5 }}>{label}</span>{hint && <span style={{ display: 'block', fontSize: 16, lineHeight: 1.4, marginTop: 4 }}>{hint}</span>}</span>
    </button>
  );
}
function Notice({ children, action }) {
  if (!children) return null;
  return <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: 18, fontSize: 18, fontWeight: 700, lineHeight: 1.35, background: '#ffe1df', border: `5px solid ${CK.red}`, padding: '12px 18px' }}>{children}{action}</div>;
}

// ── Pictures ─────────────────────────────────────────────────────────────────
const SCENES = {
  sky: { bg: CK.sky, dot: '#a9d6ff' }, splash: { bg: CK.sky, dot: '#a9d6ff' }, sea: { bg: CK.sky, dot: '#a9d6ff' },
  grass: { bg: '#e2f6d3', dot: '#c3e9a8' }, room: { bg: '#fff0c9', dot: '#ffe08f' }, night: { bg: '#2a3180', dot: '#3b44a6' },
};
function Dots({ color, size = 18 }) {
  const id = React.useId().replace(/:/g, '');
  return (
    <svg aria-hidden="true" width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
      <defs><pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx={size / 2} cy={size / 2} r={size * .22} fill={color} /></pattern></defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
function Waves() {
  const ink = { stroke: CK.ink, strokeWidth: 7 };
  return (
    <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 580 426" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0 }}>
      <path d="M-10 350 Q50 312 110 350 T230 350 T350 350 T470 350 T590 350 V440 H-10Z" fill={CK.blue} {...ink} />
      <path d="M-10 396 Q50 368 110 396 T230 396 T350 396 T470 396 T590 396 V440 H-10Z" fill="#0f6fd6" {...ink} />
    </svg>
  );
}
// Any drawing by name, for decoration.
function Pic({ name, w, h = w * .9, style }) {
  const [box, svg] = window.WordArt.pic(name);
  return <svg width={w} height={h} viewBox={box} aria-hidden="true" style={{ display: 'block', flex: 'none', overflow: 'visible', ...style }} dangerouslySetInnerHTML={{ __html: svg }} />;
}
// Never labelled with the word: when spelling, that's the answer. Math questions bring their own `art`.
function Art({ word, size }) {
  if (word.art) return <Pic name={word.art} w={size} />;
  if (window.WordArt.has(word.word)) {
    return <svg width={size} height={size * .9} viewBox="0 0 200 180" role="img" aria-label="Picture clue" style={{ display: 'block', flex: 'none', overflow: 'visible' }} dangerouslySetInnerHTML={{ __html: window.WordArt.svg(word.word) }} />;
  }
  return <span role="img" aria-label="Picture clue" style={{ display: 'grid', placeItems: 'center', width: size, height: size * .9, fontSize: size * .68, lineHeight: 1, flex: 'none' }}>{word.emoji}</span>;
}
// The big picture: the drawing in its scene, filling its box.
function Scene({ word, size = 300, children }) {
  const theme = useTheme(), kind = window.WordArt.scene(word.word), own = ['night', 'splash', 'sea'].includes(kind);
  const { bg, dot } = (!own && theme.scene) || SCENES[kind];
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: bg }}>
      <Dots color={dot} />
      {kind === 'splash' && <Waves />}
      <div style={{ position: 'absolute', inset: '70px 0 0', display: 'grid', placeItems: 'center' }}><Art word={word} size={size} /></div>
      {kind === 'sea' && <Waves />}
      {children}
    </div>
  );
}
// A small finished panel: the picture and its word.
function WordPanel({ word, w = 128, h = 92, size = 21, art = 52 }) {
  const { bg } = SCENES[window.WordArt.scene(word.art || word.word)], text = word.done || word.word;
  const night = bg === SCENES.night.bg;
  return (
    <div style={{ width: w, height: h, border: `5px solid ${CK.ink}`, background: bg, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3, overflow: 'hidden', flex: 'none' }}>
      <Art word={word} size={art} />
      <span style={{ font: `700 ${text.length > 13 ? size - 7 : text.length > 9 ? size - 5 : size}px/1.1 ${CK.letters}`, color: night ? '#fff' : CK.ink, whiteSpace: 'nowrap' }}>{text}</span>
    </div>
  );
}
function Stars({ n, size = 26, label = 'stars' }) {
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: size, lineHeight: 1 }} aria-label={`${n} ${label}`}><StarIcon size={size * 1.25} />{n}</span>;
}

// ── Page: registers with PageTools, and shows the spotlight ─────────────────
/* Tell Bolt what this screen is and what can be done on it. `actions` are keyed by tool
   name and run with the values from the latest render. */
function usePage({ title, word, parts = [], state = () => ({}), actions = {}, onSpelledAloud }) {
  const now = React.useRef();
  now.current = { title, word, parts, state, actions, onSpelledAloud };
  const [page] = React.useState(() => ({
    get title() { return now.current.title; }, get word() { return now.current.word; }, get parts() { return now.current.parts; },
    get actions() { return now.current.actions; }, get onSpelledAloud() { return now.current.onSpelledAloud; },
    state: () => now.current.state(),
  }));
  // Layout effect: the page must be registered before any child effect speaks.
  React.useLayoutEffect(() => { window.PageTools.setPage(page); return () => window.PageTools.clearPage(page); }, []);
}

function Part({ id, style, children, ...rest }) { return <div data-part={id} style={style} {...rest}>{children}</div>; }

const FRAME = { w: 1280, h: 800 };
// Where the tour bubble goes: whichever side of the part has room for it.
function placeBubble(r, w = 560, h = 240) {
  const midX = Math.max(24, Math.min(FRAME.w - w - 24, r.x + r.w / 2 - w / 2)), midY = Math.max(24, Math.min(FRAME.h - h - 24, r.y + r.h / 2 - h / 2));
  const gap = 30;
  if (r.y + r.h + gap + h <= FRAME.h - 10) return { left: midX, top: r.y + r.h + gap };
  if (r.y - gap - h >= 10) return { left: midX, top: r.y - gap - h };
  if (r.x + r.w + gap + w <= FRAME.w - 10) return { left: r.x + r.w + gap, top: midY };
  if (r.x - gap - w >= 10) return { left: r.x - gap - w, top: midY };
  return { left: FRAME.w - w - 24, top: FRAME.h - h - 24 };
}

function Spotlight() {
  const T = window.PageTools, box = React.useRef(null);
  const [, redraw] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => T.subscribe(redraw), []);
  const { part, step } = T.spot;
  // Follow the part if the page moves underneath it.
  const measure = () => {
    const el = part && box.current?.parentElement.querySelector(`[data-part="${part}"]`);
    if (!el) return null;
    const s = box.current.parentElement.getBoundingClientRect(), r = el.getBoundingClientRect(), k = s.width / FRAME.w;
    return { x: (r.x - s.x) / k, y: (r.y - s.y) / k, w: r.width / k, h: r.height / k };
  };
  const [rect, setRect] = React.useState(null);
  React.useLayoutEffect(() => {
    const look = () => setRect((old) => { const r = measure(); return JSON.stringify(old) === JSON.stringify(r) ? old : r; });
    look();
    if (!part) return undefined;
    const t = setInterval(look, 200);
    return () => clearInterval(t);
  }, [part, step]);
  const steps = T.tourSteps(), touring = step >= 0 && steps[step];
  React.useEffect(() => { if (touring && !window.Live.on) window.ttsSay(steps[step].about); }, [step]);
  React.useEffect(() => {
    if (step < 0) return undefined;
    const key = (e) => { if (e.key === 'Escape') T.run('stop_tour'); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [step < 0]);
  React.useEffect(() => { // a highlight has done its job once the player does something
    if (!part || step >= 0) return undefined;
    const done = () => T.run('stop_tour');
    window.addEventListener('pointerdown', done);
    return () => window.removeEventListener('pointerdown', done);
  }, [part, step]);
  const at = rect && placeBubble(rect);
  return (
    <div ref={box} style={{ position: 'absolute', inset: 0, zIndex: 80, pointerEvents: 'none' }}>
      {rect && <div style={{ position: 'absolute', left: rect.x, top: rect.y, width: rect.w, height: rect.h, boxShadow: `0 0 0 10px ${CK.yellow}, 0 0 0 16px ${CK.ink}, 0 0 0 2400px rgba(17,17,17,${touring ? .7 : .3})` }} />}
      {rect && touring && (
        <div role="dialog" aria-label="How this page works" style={{ position: 'absolute', ...at, width: 560, display: 'flex', alignItems: 'flex-end', gap: 14, pointerEvents: 'auto' }}>
          <Bolt size={136} mood="cheer" />
          <div style={{ flex: 1, background: CK.paper, border: `6px solid ${CK.ink}`, borderRadius: 30, padding: '20px 24px' }}>
            <div aria-live="polite" style={{ fontWeight: 700, fontSize: 23, lineHeight: 1.35, minHeight: 92 }}>{steps[step].about}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 14 }}>
              <Btn bg={CK.yellow} h={56} size={20} tool="next_tour_step" autoFocus onClick={() => T.run('next_tour_step')}>{step === steps.length - 1 ? 'Let’s go' : 'Next'}</Btn>
              <LinkBtn tool="stop_tour" onClick={() => T.run('stop_tour')}>Skip</LinkBtn>
              <span style={{ marginLeft: 'auto', fontWeight: 700, fontSize: 18 }}>{step + 1} of {steps.length}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ComicPage({ children, style }) {
  const { page, dot } = useTheme(), spots = `radial-gradient(${dot} 4px, transparent 4.6px)`;
  return <div className="ck" style={{ background: dot ? `${spots} 0 0/34px 34px, ${spots} 17px 17px/34px 34px, ${page}` : page, ...style }}>{children}<Spotlight /></div>;
}

// Title row for the pages around the game.
function PageHead({ title, sub, children }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 20, height: 84 }}>
      <Bolt size={78} />
      <div><h1 style={{ fontWeight: 800, fontSize: 36, lineHeight: 1.1 }}>{title}</h1>{sub && <p style={{ fontSize: 18, marginTop: 6 }}>{sub}</p>}</div>
      <div style={{ marginLeft: 'auto', display: 'flex', gap: 16, alignItems: 'center' }}>{children}</div>
    </div>
  );
}
// The steps of a level (lib/level-steps.js), one box each, filling up as words get stronger. Green: learned.
function StepBar({ steps, label, h = 24, line = 5 }) {
  const done = steps.filter((s) => s.done).length;
  return (
    <div role="img" aria-label={`${label ? `${label}: ` : ''}${done} of ${steps.length} steps learned`} style={{ display: 'flex', gap: 6 }}>
      {steps.map((s) => <div key={s.step} style={{ flex: 1, height: h, border: `${line}px solid ${CK.ink}`, background: CK.paper }}><div style={{ width: `${s.full * 100}%`, height: '100%', background: s.done ? CK.green : CK.yellow }} /></div>)}
    </div>
  );
}

const TourBtn = () => <Btn bg={CK.yellow} h={56} size={19} pad={20} tool="start_tour" onClick={() => window.PageTools.run('start_tour')}>Show me how</Btn>;

// Is the mic really open yet? It opens a moment after it is asked to.
const useMicReady = () => React.useSyncExternalStore((fn) => { window.addEventListener('miclog', fn); return () => window.removeEventListener('miclog', fn); }, () => !!window.__micCtl?.ready);

function SoundButton() {
  const on = window.useSound();
  return <Btn h={56} pad={0} aria-label={on ? 'Turn Bolt’s voice off' : 'Turn Bolt’s voice on'} aria-pressed={on} tool="page_voice" onClick={() => window.setSound(!on)}><Icon name={on ? 'hear' : 'mute'} /></Btn>;
}

const PANEL = { border: `7px solid ${CK.ink}`, background: CK.paper };
Object.assign(window, { Theme, useTheme, useBackdrop, Wearing, Bolt, Pic, CK_SCENES: SCENES, Icon, StarIcon, Btn, LinkBtn, Segmented, Field, Toggle, Notice, Dots, Art, Scene, WordPanel, Stars, usePage, Part, ComicPage, PageHead, StepBar, TourBtn, SoundButton, useMicReady, placeBubble, COMIC_PANEL: PANEL });
