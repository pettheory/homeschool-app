/* star-shop.jsx — the Star shop: try things on Bolt, and buy them with stars. What's for sale is
   in lib/shop-items.js; the server checks the price and the balance. Stars never turn into
   money. See docs/specs/star-shop.md. Exports StarShopScreen. */
import React from 'react';
import { ITEMS, putOn } from '../lib/shop-items.js';

function StarShopScreen({ student, stars, onBuy, onWear, onBack }) {
  const { CK, Btn, Pic, Stars, Notice, BoltScene } = window;
  const [picked, setPicked] = React.useState(null); // the thing being tried on
  const [says, setSays] = React.useState('Tap something to try it on me!');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const [cheer, setCheer] = React.useState(false);
  const mine = (id) => student.own.includes(id), on = (id) => student.wearing.includes(id);
  const item = ITEMS.find((i) => i.id === picked), short = item ? item.cost - stars : 0;
  window.usePage({ title: 'star shop' });
  const tell = (text) => { setSays(text); window.ttsSay(text); };
  React.useEffect(() => { window.ttsSay(says); }, []);

  const pick = (i) => {
    setPicked(i.id); setCheer(false); setError('');
    const more = i.cost - stars;
    setSays(mine(i.id) ? (on(i.id) ? 'I’m wearing this one!' : 'This one’s yours. Shall I put it on?') : more > 0 ? `${more} more ${more === 1 ? 'star' : 'stars'} and it’s yours.` : 'I like it! Do you want it?');
  };
  async function act(fn, line) {
    setBusy(true); setError('');
    try { await fn(); setCheer(true); tell(line); } catch (e) { setError(e.message); }
    setBusy(false);
  }
  const scenery = item && ['sky', 'air', 'land', 'friend'].includes(item.place);
  const button = !item ? null
    : !mine(item.id) ? (short > 0 ? null : [`Get it for ${item.cost}`, () => act(() => onBuy(item.id), 'It’s yours! Thank you!')])
      : on(item.id) ? ['Put it away', () => act(() => onWear(student.wearing.filter((w) => w !== item.id)), 'Safe and sound. It’s still yours.')]
        : ['Use it', () => act(() => onWear(putOn(student.wearing, item.id)), scenery ? 'That looks great!' : 'How do I look?')];
  const trying = item && !on(item.id) && !(cheer && mine(item.id)) ? putOn(student.wearing, item.id) : student.wearing;

  return (
    <window.ComicPage>
      <div style={{ position: 'absolute', left: 38, right: 38, top: 26, height: 84, display: 'flex', alignItems: 'center', gap: 24 }}>
        <h1 style={{ fontWeight: 800, fontSize: 38 }}>Star shop</h1>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 26 }}><Stars n={stars} size={34} /><Btn h={56} size={19} pad={20} onClick={onBack}>Back</Btn></div>
      </div>
      <div style={{ position: 'absolute', left: 38, top: 128, width: 440, height: 640, ...window.COMIC_PANEL }}><BoltScene wearing={trying} size={270} mood={cheer ? 'cheer' : 'happy'} /></div>
      <div role="group" aria-label="For sale" style={{ position: 'absolute', left: 508, top: 128, width: 734, height: 500, display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gridTemplateRows: 'repeat(3, minmax(0, 1fr))', gap: 16 }}>
        {ITEMS.map((i, n) => {
          const [box] = window.WordArt.pic(i.id), [, , bw, bh] = box.split(' ').map(Number), k = Math.min(96 / bw, 66 / bh);
          return (
            <button type="button" key={i.id} data-first={n === 0 ? '' : undefined} aria-pressed={i.id === picked} onClick={() => pick(i)} aria-label={`${i.name}, ${on(i.id) ? 'in use' : mine(i.id) ? 'yours' : `${i.cost} stars`}`}
              style={{ padding: '8px 4px 10px', border: `${i.id === picked ? 9 : 6}px solid ${CK.ink}`, background: i.id === picked ? CK.yellow : mine(i.id) ? '#a8e6b8' : CK.paper, display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1.2 }}>
              <span style={{ flex: 1, display: 'grid', placeItems: 'center' }}><Pic name={i.id} w={bw * k} h={bh * k} /></span>
              <span style={{ fontWeight: 800, fontSize: 19 }}>{i.name}</span>
              <span style={{ fontWeight: 700, fontSize: 17, marginTop: 3 }}>{on(i.id) ? 'In use' : mine(i.id) ? 'Yours' : `${i.cost} stars`}</span>
            </button>
          );
        })}
      </div>
      <div style={{ position: 'absolute', left: 508, top: 654, width: 734, height: 114, display: 'flex', alignItems: 'center', gap: 22 }}>
        {error ? <Notice>{error}</Notice> : <div aria-live="polite" style={{ flex: 1, border: `6px solid ${CK.ink}`, borderRadius: 30, padding: '20px 26px', fontWeight: 700, fontSize: 24, lineHeight: 1.3 }}>{says}</div>}
        {button && <Btn bg={CK.red} fg="#fff" h={84} size={23} disabled={busy} onClick={button[1]}>{button[0]}</Btn>}
      </div>
    </window.ComicPage>
  );
}

Object.assign(window, { StarShopScreen });
