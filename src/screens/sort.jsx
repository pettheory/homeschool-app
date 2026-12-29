/* sort.jsx — "One or two?", the first half of a lesson's exercise. Bolt says the word, a letter is left
   out, and the player says or taps whether it is there once or twice. A miss brings the reason, never
   the answer. Checked by the rule in src/lib/lessons.js, never by an AI. No stars: those come from
   spelling the words, which follows. Exports SortScreen. */
import React from 'react';

function SortScreen({ word, config, hud, onResult }) {
  const { CK, Btn, LinkBtn, Icon, Part, Scene, LetterRow, LESSONS: L } = window;
  const lesson = L.forWord(word.word), w = React.useMemo(() => ({ ...word, ...L.look(word) }), [word]), { lines } = L;
  const [won, setWon] = React.useState(false);
  const [says, setSays] = React.useState(() => lines.ask(word).text);
  const [missed, setMissed] = React.useState(false);
  const [open, setOpen] = React.useState(false); // the lesson, on top of this question
  const [micOn, setMicOn] = React.useState(false);
  const live = window.useLiveOn(), micReady = window.useMicReady();
  const facts = React.useRef({ misses: 0, demo: false }), now = React.useRef({});
  const tell = ({ text, aloud }) => { setSays(text); window.ttsSay(aloud); };

  const stopMic = () => { if (window.__micCtl) window.__micCtl.stop(); setMicOn(false); };
  const startMic = () => setMicOn(!!window.startRealMic((text) => now.current.hear(text), false, { toast: 'Listening… say “one” or “two”' }));
  const ask = () => tell(won ? lines.yes(word) : lines.ask(word));
  React.useEffect(() => { ask(); return stopMic; }, []);
  React.useEffect(() => { // the mic is one-shot and ends by itself
    const on = () => { if (!window.__micCtl) setMicOn(false); };
    window.addEventListener('miclog', on);
    return () => window.removeEventListener('miclog', on);
  }, []);
  React.useEffect(() => { if (live && micOn) stopMic(); }, [live]);

  function choose(n) {
    if (won) return { result: 'already finished' };
    if ((n === 2) === w.two) { stopMic(); setWon(true); tell(lines.yes(word)); return { result: 'right' }; }
    facts.current.misses++; setMissed(true); tell(lines.notYet(word));
    return { result: 'not yet', bolt_said: lines.notYet(word).text };
  }
  function hear(text) {
    const n = L.hearCount(text);
    if (n) choose(n); else if (!won) { const line = 'I didn’t catch that. Say “one” or “two”, or tap it.'; tell({ text: line, aloud: line }); }
  }
  const finish = (outcome) => onResult({ word: word.word, skill: 'spelling', sort: true, lesson: lesson.id, outcome, misses: outcome === 'incorrect' ? Math.max(1, facts.current.misses) : facts.current.misses, hinted: false, demo: facts.current.demo });
  const next = () => finish('correct'), openLesson = () => { stopMic(); setOpen(true); };
  now.current = { choose, hear, next, won, open };
  React.useEffect(() => {
    const onKey = (e) => {
      const h = now.current, el = document.activeElement;
      if (h.open || e.ctrlKey || e.metaKey || e.altKey || window.PageTools.spot.step >= 0) return;
      if (e.key === '1' || e.key === '2') h.choose(+e.key);
      else if (e.key === 'Enter' && h.won && !(el && el.tagName === 'BUTTON')) { e.preventDefault(); h.next(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const leave = window.counted(hud, won, next);
  window.usePage({
    title: 'spelling exercise: one letter, or two',
    parts: [
      { id: 'clue', about: 'This is the word. I’ll say it for you.' },
      { id: 'hear', about: 'Tap here to hear the word again. Listen to the sound before the gap.' },
      { id: 'boxes', about: 'A letter is missing here. Is it there once, or twice?' },
      ...(won ? [] : [{ id: 'choices', about: 'Tap one or two, or say it out loud.' }]),
      ...(won ? [{ id: 'done', about: 'The next word comes by itself. Tap Next to go now.' }] : []),
      ...window.headerParts(hud, false), ...(!won && !live ? [{ id: 'mic' }] : []),
    ],
    state: () => ({ word: word.word, shown: `${w.before}_${w.after}`, missing_letter: w.letter, bolt_said: says, finished: won, word_number: hud.index + 1, words_in_round: hud.words.length }),
    actions: {
      hear_word: () => { if (!live) ask(); return { word: word.word, question: lines.ask(word).text }; },
      open_lesson: openLesson, end_round: leave.onExit,
      ...(won ? { next_word: next } : { skip_word: () => finish('incorrect'), choose_count: ({ count }) => { if (count !== 1 && count !== 2) throw new Error('It is 1 or 2.'); return choose(count); } }),
    },
  });

  if (open) return <window.LessonScreen lesson={lesson} inRound onTaken={() => hud.onLesson(lesson.id)} onClose={() => { setOpen(false); ask(); }} />;
  const letter = w.letter.toLowerCase(), standIn = (n) => { facts.current.demo = true; choose(n); };
  return (
    <window.ComicPage>
      <window.RoundHeader title="One or two?" hud={leave} />
      <window.RoundPanel says={says} mood={won ? 'cheer' : (micOn && micReady) || live ? 'listen' : 'happy'} win={0}
        left={<Part id="clue" style={{ position: 'absolute', left: 39, top: 149, width: 580, height: 426 }}><Scene word={word} /></Part>}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <Part id="hear"><Btn bg={CK.blue} tool="hear_word" h={62} size={21} pad={20} onClick={ask}><Icon name="hear" />Hear it again</Btn></Part>
          {missed && !won && <LinkBtn tool="open_lesson" onClick={openLesson}>Lesson</LinkBtn>}
        </div>
      </window.RoundPanel>
      <Part id="boxes" style={{ position: 'absolute', left: 640, top: 384, width: 588, height: 178, display: 'grid', placeItems: 'center' }}><LetterRow word={w} mark="both" gap={!won} b={won ? 78 : 88} /></Part>
      {!won && (
        <div style={{ ...window.ROUND_ROW, left: 32, width: 1210, display: 'flex', alignItems: 'center', gap: 34 }}>
          {!live && <Part id="mic"><Btn h={84} pad={18} size={20} bg={!micOn ? CK.paper : micReady ? CK.red : CK.yellow} fg={micOn && micReady ? '#fff' : CK.ink} aria-pressed={micOn} onClick={micOn ? stopMic : startMic}><Icon name="mic" />{!micOn ? 'Say it' : micReady ? 'Stop' : 'Wait…'}</Btn></Part>}
          <Part id="choices" style={{ display: 'flex', gap: 26 }}>
            {[1, 2].map((n) => <Btn key={n} tool="choose_count" bg={CK.yellow} h={116} pad={30} aria-label={n === 1 ? `One ${w.letter}` : `Two ${w.letter}’s`} onClick={() => choose(n)} style={{ minWidth: 210 }}><span style={{ font: `700 64px/1 ${CK.letters}`, paddingBottom: 8 }}>{letter.repeat(n)}</span><span style={{ fontSize: 24 }}>{n === 1 ? 'one' : 'two'}</span></Btn>)}
          </Part>
        </div>
      )}
      {won && <Part id="done" style={{ ...window.ROUND_ROW, left: 994, width: 248, display: 'grid', placeItems: 'center' }}><window.NextBtn onNext={next} /></Part>}
      {won && <window.Party n={hud.index} />}
      {!config.student && <window.SideTests buttons={won ? [] : [['Gets it right', () => standIn(w.two ? 2 : 1)], ['Picks the other one', () => standIn(w.two ? 1 : 2)]]} />}
    </window.ComicPage>
  );
}

Object.assign(window, { SortScreen });
