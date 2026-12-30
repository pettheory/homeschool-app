/* round.jsx — what every word in a round shares: the header (who's playing,
   how far they are), the big two-part panel, the row underneath, and the Next button. Used by spelling.jsx, reading.jsx
   and math-kit.jsx. */
import React from 'react';

// One box per word: a picture for each word they got, yellow for the one they're on.
function Progress({ index, words }) {
  const { CK, Art } = window, { now } = window.useTheme();
  return (
    <div role="progressbar" aria-label="Done this round" aria-valuemin={0} aria-valuemax={words.length} aria-valuenow={index} aria-valuetext={`${index + 1} of ${words.length}`}
      style={{ display: 'flex', height: 54, border: `6px solid ${CK.ink}`, background: CK.paper }}>
      {words.map(({ data, won }, i) => (
        <div key={i} style={{ flex: 1, minWidth: 0, display: 'grid', placeItems: 'center', borderLeft: i ? `4px solid ${CK.ink}` : 0, background: i === index ? now : i > index ? CK.paper : won ? '#a8e6b8' : '#dedede' }}>
          {won && <span style={{ animation: i === index - 1 ? 'ckPop .35s ease both' : 'none' }}><Art word={data} size={40} /></span>}
        </div>
      ))}
    </div>
  );
}

function RoundHeader({ title, hud }) {
  const { Btn, Icon, Part, Profile, Stars, TourBtn, SoundButton } = window;
  return (
    <div style={{ position: 'absolute', left: 32, right: 38, top: 22, height: 96, display: 'flex', alignItems: 'center', gap: 22 }}>
      <Part id="player"><Profile player={hud.player} stars={hud.stars} onSwitch={hud.onSwitch} /></Part>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, marginBottom: 7 }}><h1 style={{ fontWeight: 800, fontSize: 27, lineHeight: 1.1 }}>{title}</h1><span style={{ fontSize: 18 }}>{hud.index + 1} of {hud.words.length}</span></div>
        <Part id="progress"><Progress index={hud.index} words={hud.words} /></Part>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <Part id="stars" style={{ padding: '10px 6px' }}><Stars n={hud.stars} size={28} /></Part>
        <TourBtn />
        <SoundButton />
        <Btn h={56} pad={0} aria-label="End round" tool="end_round" onClick={hud.onExit}><Icon name="close" /></Btn>
      </div>
    </div>
  );
}
// What Bolt can say about the header. Only the bar is worth a stop on the tour.
const headerParts = (hud, tour) => [
  { id: 'progress', about: 'This bar shows how far you are. Each one you get puts a picture in it.', tour },
  { id: 'stars', about: 'These are your stars. Getting one right first time earns the most.', tour: false },
  { id: 'player', about: hud.player ? 'This is who’s playing. Tap it to see the stars and words so far.' : 'This is who’s playing. You’re a guest, so nothing is saved.', tour: false },
  { id: 'bolt', about: 'That’s me!', tour: false },
];

// The stars just earned, beside Bolt.
function WinBadge({ win, style }) {
  const { CK, StarIcon } = window;
  return win > 0 && <div style={{ position: 'absolute', right: -14, top: -6, display: 'flex', alignItems: 'center', gap: 4, background: CK.paper, border: `5px solid ${CK.ink}`, borderRadius: 40, padding: '6px 14px', font: `800 26px/1 ${CK.head}`, animation: 'ckPop .35s ease both', ...style }}>+{win}<StarIcon size={28} /></div>;
}

// Left picture, right Bolt. `win` shows the stars just earned.
function RoundPanel({ left, says, mood, win, children }) {
  const { CK, Bolt, Part } = window;
  return (
    <>
      <div style={{ position: 'absolute', left: 32, top: 142, width: 1210, height: 440, ...window.COMIC_PANEL }} />
      {left}
      <div style={{ position: 'absolute', left: 619, top: 149, width: 7, height: 426, background: CK.ink }} />
      <Part id="bolt" style={{ position: 'absolute', left: 650, top: 164, width: 170, height: 200, display: 'grid', placeItems: 'center' }}>
        <Bolt size={150} mood={mood} />
        <WinBadge win={win} />
      </Part>
      <div style={{ position: 'absolute', left: 838, top: 164, width: 392, height: 200, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'center', gap: 14 }}>
        <div aria-live="polite" style={{ fontWeight: 700, fontSize: 24, lineHeight: 1.3 }}>{says}</div>
        {children}
      </div>
    </>
  );
}

// After a right answer the next question comes by itself. Next goes there at once, and fills up to
// show how long is left. It waits for Bolt to finish his line, and while a card or the tour is
// open; pressing anything else starts the wait again. `after`: the wait begins once Bolt has finished,
// for a page of a lesson; `first`: where a remote starts.
const WAIT = 5000, MOST = 12000; // ms: the wait, and the longest Bolt can stretch it
const elsewhere = () => document.hidden || window.PageTools.spot.step >= 0 || !!document.querySelector('.ck [role="dialog"]');
const talking = () => (window.Live?.on ? window.Live.state.speaking : window.VoiceEngine.talking());
function NextBtn({ onNext, wait = WAIT, after, first, tool = 'next_word' }) {
  const { CK, Btn } = window;
  const [waited, setWaited] = React.useState(0);
  const now = React.useRef({}).current;
  now.go = () => { if (!now.gone) { now.gone = true; onNext(); } };
  React.useEffect(() => {
    let ms = 0, last = Date.now(), held = 0;
    const again = () => { ms = 0; setWaited(0); };
    const timer = setInterval(() => {
      const step = Date.now() - last; last += step;
      if (elsewhere()) return;
      if (after && talking() && (held += step) < 3 * MOST) return;
      ms += Math.min(step, 500); setWaited(ms); // a TV that was asleep doesn't skip ahead
      if (ms >= wait && (after || ms >= MOST || !talking())) now.go();
    }, 200);
    window.addEventListener('keydown', again); window.addEventListener('pointerdown', again);
    return () => { clearInterval(timer); window.removeEventListener('keydown', again); window.removeEventListener('pointerdown', again); };
  }, []);
  return (
    <Btn main h={92} size={28} tool={tool} data-first={first ? '' : undefined} autoFocus onClick={() => now.go()} style={{ position: 'relative' }}>
      Next<span aria-hidden="true" style={{ position: 'absolute', left: 0, bottom: 0, height: 11, width: `${Math.min(100, waited / wait * 100)}%`, background: CK.yellow, transition: 'width .2s linear' }} />
    </Btn>
  );
}

// True once nothing has happened for a while: time to say there's a hint. Bolt talking, a card or the tour
// don't count. `still`: anything that changes while they are getting on with it.
const PONDER = 20000;
function useStuck(on, still) {
  const [stuck, setStuck] = React.useState(false);
  React.useEffect(() => {
    if (!on || stuck) return undefined;
    let ms = 0, last = Date.now();
    const timer = setInterval(() => {
      const step = Date.now() - last; last += step;
      if (!elsewhere() && !talking() && (ms += Math.min(step, 1000)) >= PONDER) setStuck(true);
    }, 500);
    return () => clearInterval(timer);
  }, [on, still, stuck]);
  return stuck;
}

const ROW = { position: 'absolute', top: 614, height: 150 };
// The header's buttons once an answer is right: leaving then still counts it, as Next would.
const counted = (hud, won, next) => (won ? { ...hud, onExit: () => { next(); hud.onExit(); }, onSwitch: () => { next(); hud.onSwitch(); } } : hud);

Object.assign(window, { counted, useStuck, NextBtn, RoundHeader, headerParts, RoundPanel, WinBadge, ROUND_ROW: ROW });
