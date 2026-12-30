/* party.jsx — the celebration when an answer is right: shapes fly out, and someone from the theme
   turns up in the row under the picture, which is empty by then. It only moves and fades things, so a
   TV can keep up, and it never holds up Next. With reduced motion the visitor is simply there.
   Exports Party and ThemePicker. See docs/specs/themes.md. */
import React from 'react';

if (!document.getElementById('party-css')) {
  const s = document.createElement('style');
  s.id = 'party-css';
  s.textContent = `
    @keyframes pyBit{0%{opacity:0;transform:translate(0,0) scale(.3)}10%{opacity:1}65%{opacity:1;transform:translate(var(--x),var(--y)) scale(1) rotate(var(--r))}100%{opacity:0;transform:translate(var(--x),calc(var(--y) + 70px)) scale(.8) rotate(calc(var(--r) * 1.4))}}
    @keyframes pyHop{0%{transform:translate(-620px,0)}25%{transform:translate(-420px,-88px)}50%{transform:translate(-215px,0)}72%{transform:translate(-90px,-62px)}100%{transform:none}}
    @keyframes pyFly{0%{transform:translate(-640px,-40px) rotate(14deg)}45%{transform:translate(80px,-300px) rotate(-12deg)}75%{transform:translate(120px,-90px) rotate(8deg)}100%{transform:none}}
    @keyframes pyRise{0%{transform:translateY(230px)}65%{transform:translateY(-26px)}100%{transform:none}}
    @keyframes pyLand{0%{transform:translateY(-800px)}70%{transform:translateY(-30px)}100%{transform:none}}
    @keyframes pyJig{0%,100%{transform:none}50%{transform:translateY(-16px) rotate(4deg)}}
  `;
  document.head.appendChild(s);
}
const COMES = { hop: 'pyHop 1.3s ease-in-out both', fly: 'pyFly 1.5s ease-in-out both', rise: 'pyRise .8s ease-out both', land: 'pyLand 1.1s cubic-bezier(.2,.7,.3,1) both' };

const SHAPES = {
  star: 'M12 1.5 L15 8.4 L22.5 9.1 L16.8 14 L18.5 21.4 L12 17.5 L5.5 21.4 L7.2 14 L1.5 9.1 L9 8.4Z',
  spark: 'M12 1 Q13.4 10.6 23 12 Q13.4 13.4 12 23 Q10.6 13.4 1 12 Q10.6 10.6 12 1Z',
  heart: 'M12 21 C2 14 1.5 9 3.4 5.8 C5.8 2 10.4 3 12 7 C13.6 3 18.2 2 20.6 5.8 C22.5 9 22 14 12 21Z',
  crown: 'M3 19 V6 L8 11 L12 4 L16 11 L21 6 V19Z',
  ring: 'M12 2 A10 10 0 1 1 11.99 2Z',
};
// Where each shape goes: evenly round, and the same every time.
const flight = (i, n, wide, high) => {
  const a = i * 2.39996, far = .5 + .5 * Math.sqrt((i + 1) / n);
  return { x: Math.round(Math.cos(a) * far * wide), y: Math.round(Math.sin(a) * far * high), r: (i % 2 ? 1 : -1) * (40 + (i * 37) % 80) };
};

function Bits({ theme, at, n = 18, wide = 330, high = 230 }) {
  return Array.from({ length: n }, (_, i) => {
    const { x, y, r } = flight(i, n, wide, high), size = 30 + (i * 11) % 24;
    return (
      <svg key={i} width={size} height={size} viewBox="0 0 24 24" style={{ position: 'absolute', left: at.x - size / 2, top: at.y - size / 2, overflow: 'visible', opacity: 0, '--x': `${x}px`, '--y': `${y}px`, '--r': `${r}deg`, animation: `pyBit ${1.3 + (i % 4) * .12}s ease-out ${(i % 5) * .04}s both` }}>
        <path d={SHAPES[theme.bits[i % theme.bits.length]]} fill={theme.colours[i % theme.colours.length]} stroke={window.CK.ink} strokeWidth="2.4" strokeLinejoin="round" />
      </svg>
    );
  });
}
function Guest({ who: [name, comes], left, top, w = 168 }) {
  return (
    <div data-guest={name} style={{ position: 'absolute', left, top, animation: COMES[comes] }}>
      <div style={{ animation: 'pyJig .5s ease-in-out 1.6s 3' }}><window.Pic name={name} w={w} /></div>
    </div>
  );
}

// `n`: which answer this is, so visitors take turns. `big`: the end of a round, in both corners.
function Party({ n = 0, big }) {
  const theme = window.useTheme(), who = (i) => window.THEMES.guest(theme, i);
  return (
    <div aria-hidden="true" data-party style={{ position: 'absolute', inset: 0, overflow: 'hidden', zIndex: 20, pointerEvents: 'none' }}>
      <Bits theme={theme} at={big ? { x: 640, y: 250 } : { x: 329, y: 380 }} {...(big ? { n: 26, wide: 580, high: 260 } : {})} />
      {big ? <><Guest who={who(0)} left={62} top={584} /><Guest who={who(1)} left={1050} top={584} /></> : <Guest who={who(n)} left={410} top={604} />}
    </div>
  );
}

// The button on a student's page that shows the themes, and the card it opens.
function ThemePicker({ value = window.THEMES.WEEKLY, busy, onPick }) {
  const { CK, Btn, Pic } = window, { all, WEEKLY, ofWeek } = window.THEMES, now = window.useTheme();
  const [open, setOpen] = React.useState(false);
  const box = React.useRef(null);
  React.useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (e.key === 'Escape' || (e.type === 'pointerdown' && !box.current.contains(e.target))) setOpen(false); };
    window.addEventListener('keydown', close); window.addEventListener('pointerdown', close);
    return () => { window.removeEventListener('keydown', close); window.removeEventListener('pointerdown', close); };
  }, [open]);
  const week = ofWeek(), choices = [{ ...week, id: WEEKLY, name: 'New every week', about: `This week: ${week.name}`, wide: true }, ...all];
  return (
    <div ref={box} style={{ position: 'relative' }}>
      <Btn h={56} size={19} pad={16} aria-expanded={open} disabled={busy} onClick={() => setOpen(!open)}><Pic name={now.guests[0][0]} w={40} />Theme: {now.name}</Btn>
      {open && (
        <div role="dialog" aria-label="Pick a theme" style={{ ...window.COMIC_PANEL, position: 'absolute', right: 0, top: 70, zIndex: 40, width: 640, padding: '20px 24px 24px', boxShadow: `8px 8px 0 ${CK.ink}` }}>
          <h2 style={{ fontWeight: 800, fontSize: 28, lineHeight: 1.2, marginBottom: 14 }}>Pick a theme</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {choices.map((t) => (
              <button type="button" key={t.id} aria-pressed={t.id === value} autoFocus={t.id === value} onClick={() => { setOpen(false); if (t.id !== value) onPick(t.id); }}
                style={{ gridColumn: t.wide ? '1 / -1' : undefined, display: 'flex', alignItems: 'center', gap: 16, height: 108, padding: '0 16px', textAlign: 'left', border: `${t.id === value ? 9 : 5}px solid ${CK.ink}`, background: t.scene?.bg || CK.sky }}>
                {(t.wide ? all.map((o) => o.guests[0][0]) : [t.guests[0][0]]).map((name) => <Pic key={name} name={name} w={t.wide ? 56 : 82} />)}
                <span><span style={{ display: 'block', fontWeight: 800, fontSize: 22, lineHeight: 1.2 }}>{t.name}</span><span style={{ fontSize: 17 }}>{t.about}</span></span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

Object.assign(window, { Party, ThemePicker });
