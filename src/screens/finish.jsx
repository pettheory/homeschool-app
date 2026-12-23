/* finish.jsx — the end of a round: the words they got, the stars earned, and any
   words worth another go. Exports SummaryScreen. */
import React from 'react';

function SummaryScreen({ results: all, student, total, earned, unsaved, onRetrySave, onReplay, onExit }) {
  const { CK, Btn, LinkBtn, Bolt, Part, Dots, WordPanel, Stars, StarIcon, Notice } = window;
  const results = all.filter((r) => r.outcome !== 'skipped'); // the mic's trouble, not the child's
  const won = results.filter((r) => r.outcome !== 'incorrect');
  const again = results.filter((r) => r.outcome === 'incorrect' || r.misses > 0).map((r) => r.word);
  const title = !results.length ? 'See you next time!' : won.length === all.length ? 'You got every word!' : won.length ? `You got ${won.length} ${won.length === 1 ? 'word' : 'words'}!` : 'Good practice today!';
  React.useEffect(() => { window.ttsSay(won.length ? 'Great round! Look what you made.' : 'Good practice today. Want another go?'); }, []);
  window.usePage({
    title: 'end of round',
    parts: [{ id: 'results', about: 'These are the words you got this time.' }, { id: 'stars', about: 'Stars come from getting words. Right first time earns the most.' }, { id: 'start', about: 'Ready for more? Start another round here.' }],
    state: () => ({ words_got: won.map((r) => r.word), worth_another_go: again, stars_earned: earned, stars: total }),
    actions: { start_round: onReplay, open_page: ({ page }) => { if (page !== 'round_choices') throw new Error('From here you can only go to round_choices.'); onExit(); } },
  });
  return (
    <window.ComicPage>
      <div style={{ position: 'absolute', inset: 28, ...window.COMIC_PANEL, background: CK.yellow, overflow: 'hidden' }}>
        <Dots color="#ffc000" />
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 28, padding: '0 60px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 34 }}>
            <Bolt size={190} mood="cheer" a="#fff" b="#ffe98a" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'flex-start' }}>
              <h1 style={{ fontWeight: 800, fontSize: 52, lineHeight: 1.1 }}>{title}</h1>
              <Part id="stars" style={{ display: 'flex', alignItems: 'center', gap: 22, background: CK.paper, border: `6px solid ${CK.ink}`, padding: '12px 20px' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 34 }}>+{earned}<StarIcon size={38} /></span>
                {student && <span style={{ fontWeight: 700, fontSize: 20, display: 'flex', alignItems: 'center', gap: 10 }}>You have <Stars n={total} size={24} /></span>}
              </Part>
            </div>
          </div>
          {won.length > 0 && <Part id="results" style={{ display: 'flex', flexWrap: 'wrap', gap: 14, justifyContent: 'center' }}>{won.map((r, i) => <WordPanel key={i} word={window.WORDS.find(r.word)} w={150} h={118} art={70} size={23} />)}</Part>}
          {again.length > 0 && <p style={{ fontSize: 21, fontWeight: 700, background: CK.paper, border: `5px solid ${CK.ink}`, padding: '10px 18px' }}>Worth another go: <span style={{ font: `700 23px/1.4 ${CK.letters}` }}>{again.join(', ')}</span></p>}
          <Notice action={<Btn h={50} size={18} onClick={onRetrySave}>Save again</Btn>}>{unsaved > 0 && (unsaved === 1 ? 'One answer wasn’t saved.' : `${unsaved} answers weren’t saved.`)}</Notice>
          <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
            <Part id="start"><Btn bg={CK.red} fg="#fff" h={80} size={26} tool="start_round" autoFocus onClick={onReplay}>{student ? 'Next round' : 'Play again'}</Btn></Part>
            <LinkBtn tool="open_page" size={21} onClick={onExit}>{student ? 'Switch player' : 'Change the round'}</LinkBtn>
          </div>
        </div>
      </div>
    </window.ComicPage>
  );
}

Object.assign(window, { SummaryScreen });
