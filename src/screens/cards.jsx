/* cards.jsx — every word that has its own drawing, as cards to open. Exports CardsScreen. */
import React from 'react';

function CardsScreen({ onBack, onRound }) {
  const { CK, Btn, Icon, Part, Scene, WordPanel, PageHead } = window;
  const words = window.WordArt.words.map(window.WORDS.find);
  const [open, setOpen] = React.useState(null);
  const say = (w) => window.ttsSay(`${w.word}. <break time="0.6s" /> ${w.sentence}`, { speed: 0.9 });
  const show = (w) => { setOpen(w); say(w); };
  React.useEffect(() => {
    if (!open) return undefined;
    const key = (e) => e.key === 'Escape' && setOpen(null);
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open]);
  window.usePage({
    title: 'word cards',
    parts: open ? [{ id: 'clue' }, { id: 'hear' }] : [{ id: 'cards' }],
    state: () => (open ? { open_card: open.word, sentence: open.sentence, tip: open.tip } : { cards: words.map((w) => w.word) }),
    actions: {
      open_card: ({ word }) => { const w = words.find((x) => x.word === word.trim().toLowerCase()); if (!w) throw new Error(`There is no card for "${word}".`); show(w); },
      ...(open ? { close_card: () => setOpen(null), hear_word: () => { say(open); return { word: open.word, sentence: open.sentence }; } } : {}),
      ...(onRound ? { open_page: ({ page }) => { if (page === 'round_choices') onRound(); } } : {}),
    },
  });
  return (
    <window.ComicPage style={{ padding: '26px 38px' }}>
      <PageHead title="Word cards" sub={`${words.length} words with their own drawing. Tap one to hear it.`}><Btn h={56} size={19} pad={20} tool={onRound ? 'open_page' : undefined} onClick={onBack}>Back</Btn></PageHead>
      <Part id="cards" style={{ marginTop: 26, display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 16 }}>
        {words.map((w) => (
          <button type="button" key={w.word} data-tool="open_card" onClick={() => show(w)} aria-label={`Open the card for ${w.word}`} style={{ border: 0, padding: 0, background: 'transparent' }}><WordPanel word={w} w="100%" h={146} art={96} size={25} /></button>
        ))}
      </Part>
      {open && (
        <div role="dialog" aria-label={open.word} onClick={(e) => e.target === e.currentTarget && setOpen(null)} style={{ position: 'absolute', inset: 0, background: 'rgba(17,17,17,.7)', display: 'grid', placeItems: 'center', zIndex: 20 }}>
          <div style={{ ...window.COMIC_PANEL, width: 860, height: 640, display: 'flex', flexDirection: 'column' }}>
            <Part id="clue" style={{ position: 'relative', flex: 1, borderBottom: `7px solid ${CK.ink}` }}><Scene word={open} size={360}><div style={{ position: 'absolute', left: 18, top: 18, background: CK.yellow, border: `5px solid ${CK.ink}`, padding: '4px 20px 8px', font: `700 46px/1.25 ${CK.letters}` }}>{open.word}</div></Scene></Part>
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, padding: '20px 26px 26px' }}>
              <p style={{ font: `700 25px/1.4 ${CK.letters}`, flex: 1 }}>{open.sentence}</p>
              <Part id="hear"><Btn bg={CK.blue} tool="hear_word" onClick={() => say(open)}><Icon name="hear" />Hear it</Btn></Part>
              <Btn tool="close_card" pad={0} aria-label="Close" autoFocus onClick={() => setOpen(null)}><Icon name="close" /></Btn>
            </div>
          </div>
        </div>
      )}
    </window.ComicPage>
  );
}

Object.assign(window, { CardsScreen });
