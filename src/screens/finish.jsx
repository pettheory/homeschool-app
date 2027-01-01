/* finish.jsx — the end of a round: what they got, the stars earned, and anything
   worth another go. Exports SummaryScreen. */
import React from 'react';

// `steps`: steps of a level that were learned in this round.
function SummaryScreen({ results: all, steps = [], student, total, earned, unsaved, onRetrySave, onReplay, onShop, onExit, onLesson }) {
  const { CK, Btn, LinkBtn, Bolt, Part, Dots, WordPanel, Stars, StarIcon, Notice } = window, theme = window.useTheme();
  const results = all.filter((r) => r.outcome !== 'skipped'); // the mic's trouble, not the child's
  const won = results.filter((r) => r.outcome !== 'incorrect');
  const again = results.filter((r) => r.outcome === 'incorrect' || r.misses > 0).map((r) => window.Students.label(r.skill, r.word));
  const lesson = window.LESSONS.afterRound(results); // one that would have helped
  const math = all.some((r) => r.skill === 'math'), one = math ? 'answer' : 'word';
  const title = !results.length ? 'See you next time!' : won.length === all.length ? `You got every ${math ? 'one' : 'word'}!` : won.length ? `You got ${won.length} ${won.length === 1 ? one : `${one}s`}!` : 'Good practice today!';
  const step = steps.at(-1);
  React.useEffect(() => { window.ttsSay(step ? 'You learned a whole step! High five!' : won.length ? 'Great round! Look what you made.' : 'Good practice today. Want another go?'); }, []);
  window.usePage({
    title: 'end of round',
    parts: [{ id: 'results', about: 'This is what you got this time.' }, { id: 'stars', about: 'Stars come from getting things right. Right first time earns the most.' }, { id: 'start', about: 'Ready for more? Start another round here.' }],
    state: () => ({ got: won.map((r) => window.Students.label(r.skill, r.word)), worth_another_go: again, stars_earned: earned, stars: total, ...(step ? { step_learned: `${step.skill} level ${step.level}, step ${step.step} of ${step.of}` } : {}), ...(lesson ? { lesson_that_would_help: lesson.id } : {}) }),
    actions: { start_round: onReplay, ...(lesson ? { open_lesson: () => onLesson(lesson.id) } : {}), open_page: ({ page }) => { if (page !== 'round_choices') throw new Error('From here you can only go to round_choices.'); onExit(); } },
  });
  return (
    <window.ComicPage>
      <div style={{ position: 'absolute', inset: 28, ...window.COMIC_PANEL, background: theme.now, overflow: 'hidden' }}>
        <Dots color={theme.nowDot} />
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
          {won.length > 0 && <Part id="results" style={{ display: 'flex', flexWrap: 'wrap', gap: 14, justifyContent: 'center' }}>{won.map((r, i) => <WordPanel key={i} word={window.Students.bank(r.skill).find(r.word)} w={150} h={118} art={70} size={23} />)}</Part>}
          {step && <p style={{ display: 'flex', alignItems: 'center', gap: 18, fontSize: 26, fontWeight: 800, background: CK.green, border: `7px solid ${CK.ink}`, padding: '12px 24px', animation: 'ckPop .5s ease both' }}><StarIcon size={36} />{steps.length > 1 ? `You learned ${steps.length} whole steps!` : `You learned step ${step.step} of ${step.of}: ${step.name}!`}</p>}
          {(again.length > 0 || lesson) && <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20, flex: 'none' }}>
            {again.length > 0 && <p style={{ fontSize: 21, fontWeight: 700, background: CK.paper, border: `5px solid ${CK.ink}`, padding: '10px 18px' }}>Worth another go: <span style={{ font: `700 23px/1.4 ${CK.letters}` }}>{again.join(', ')}</span></p>}
            {lesson && <Btn h={62} size={20} pad={20} tool="open_lesson" onClick={() => onLesson(lesson.id)}>Lesson: {lesson.name}</Btn>}
          </div>}
          <Notice action={<Btn h={50} size={18} onClick={onRetrySave}>Save again</Btn>}>{unsaved > 0 && (unsaved === 1 ? 'One answer wasn’t saved.' : `${unsaved} answers weren’t saved.`)}</Notice>
          <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
            <Part id="start"><Btn main h={80} size={26} tool="start_round" autoFocus onClick={onReplay}>{student ? 'Next round' : 'Play again'}</Btn></Part>
            {student && <Btn h={80} size={24} onClick={onShop}>Star shop</Btn>}
            <LinkBtn tool="open_page" size={21} onClick={onExit}>{student ? 'Choose a game' : 'Change the round'}</LinkBtn>
          </div>
        </div>
      </div>
      {won.length > 0 && <window.Party big />}
    </window.ComicPage>
  );
}

Object.assign(window, { SummaryScreen });
