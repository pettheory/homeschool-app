/* round.jsx — what every word in a round shares: the header (who's playing,
   how far they are), the big two-part panel, and the row underneath. Used by spelling.jsx, reading.jsx
   and math-kit.jsx. */
import React from 'react';

// One box per word: a picture for each word they got, yellow for the one they're on.
function Progress({ index, words }) {
  const { CK, Art } = window;
  return (
    <div role="progressbar" aria-label="Done this round" aria-valuemin={0} aria-valuemax={words.length} aria-valuenow={index} aria-valuetext={`${index + 1} of ${words.length}`}
      style={{ display: 'flex', height: 54, border: `6px solid ${CK.ink}`, background: CK.paper }}>
      {words.map(({ data, won }, i) => (
        <div key={i} style={{ flex: 1, minWidth: 0, display: 'grid', placeItems: 'center', borderLeft: i ? `4px solid ${CK.ink}` : 0, background: i === index ? CK.yellow : i > index ? CK.paper : won ? '#a8e6b8' : '#dedede' }}>
          {won && <span style={{ animation: i === index - 1 ? 'ckPop .35s ease both' : 'none' }}><Art word={data} size={40} /></span>}
        </div>
      ))}
    </div>
  );
}

function RoundHeader({ title, hud }) {
  const { CK, Btn, Icon, Part, Profile, Stars, TourBtn, SoundButton } = window;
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

const ROW = { position: 'absolute', top: 614, height: 150 };
// The header's buttons once an answer is right: leaving then still counts it, as Next would.
const counted = (hud, won, next) => (won ? { ...hud, onExit: () => { next(); hud.onExit(); }, onSwitch: () => { next(); hud.onSwitch(); } } : hud);

Object.assign(window, { counted, RoundHeader, headerParts, RoundPanel, WinBadge, ROUND_ROW: ROW });
