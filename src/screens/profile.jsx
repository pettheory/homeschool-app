/* profile.jsx — the profile icon in the corner of a round. A guest gets a plain figure; a
   student's opens their card. Student rounds have no live AI, so its buttons need no tools. */
import React from 'react';

function Profile({ player, stars, onSwitch }) {
  const { CK, Btn, Icon, Stars } = window;
  const [open, setOpen] = React.useState(false);
  const box = React.useRef(null);
  React.useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (e.key === 'Escape' || (e.type === 'pointerdown' && !box.current.contains(e.target))) setOpen(false); };
    window.addEventListener('keydown', close); window.addEventListener('pointerdown', close);
    return () => { window.removeEventListener('keydown', close); window.removeEventListener('pointerdown', close); };
  }, [open]);
  const tile = { width: 92, height: 92, border: `6px solid ${CK.ink}`, display: 'grid', placeItems: 'center', padding: 0, fontSize: 56, lineHeight: 1 };
  if (!player) return <div role="img" aria-label="Guest" style={{ ...tile, background: CK.sky }}><Icon name="person" size={58} /></div>;
  return (
    <div ref={box} style={{ position: 'relative' }}>
      <button type="button" aria-label={`${player.name}’s card`} aria-expanded={open} onClick={() => setOpen(!open)} style={{ ...tile, background: player.colour }}>{player.avatar}</button>
      {open && (
        <div role="dialog" aria-label={`${player.name}’s card`} style={{ ...window.COMIC_PANEL, position: 'absolute', left: 0, top: 106, zIndex: 40, width: 400, padding: '20px 24px 24px', boxShadow: `8px 8px 0 ${CK.ink}` }}>
          <h2 style={{ fontWeight: 800, fontSize: 30, lineHeight: 1.2, overflowWrap: 'anywhere' }}>{player.name}</h2>
          <p style={{ display: 'flex', alignItems: 'center', gap: 20, fontSize: 21, fontWeight: 700, margin: '14px 0 20px' }}><Stars n={stars} size={24} />{player.words} {player.words === 1 ? 'word' : 'words'} collected</p>
          <div style={{ display: 'flex', gap: 16 }}>
            <Btn bg={CK.yellow} h={56} size={19} pad={18} autoFocus onClick={() => setOpen(false)}>Keep playing</Btn>
            <Btn h={56} size={19} pad={18} onClick={onSwitch}>{window.Family ? 'Back to my page' : 'Switch player'}</Btn>
          </div>
        </div>
      )}
    </div>
  );
}

Object.assign(window, { Profile });
