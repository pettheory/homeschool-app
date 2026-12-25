/* reading.jsx — the reading game. The word is shown big; the player reads it out loud. The
   tolerance engine (PHON) is the authority, with a cheap AI judge that may only make the
   verdict kinder. The picture is the reward: shown first, it would give the word away.
   Exports ReadingScreen. */
import React from 'react';

const ASK = 'Can you read this word for me?';
// Long words in syllables; short ones as first sound + rest (tr-ain), the way phonics does.
const chunks = (w) => (w.syllables.length > 1 ? w.syllables : w.word.split(/^([^aeiouy]+)/).filter(Boolean));

function ReadingScreen({ word, config, hud, onResult }) {
  const { CK, Btn, LinkBtn, Icon, Part, Scene, Dots } = window;
  const [phase, setPhase] = React.useState('read'); // read | think | won
  const [verdict, setVerdict] = React.useState(null);
  const [says, setSays] = React.useState(ASK);
  const [sounds, setSounds] = React.useState(false);
  const [micOn, setMicOn] = React.useState(false);
  const micReady = window.useMicReady();
  const [tries, setTries] = React.useState(0);
  const [win, setWin] = React.useState(0);
  const live = window.useLiveOn();
  const phaseRef = React.useRef('read');
  const alive = React.useRef(true); // the judge can answer after the word has changed
  const misses = React.useRef(0);
  const hinted = React.useRef(false);
  const demo = React.useRef(false); // any stand-in answer on this word → don't save it
  const go = (p) => { phaseRef.current = p; setPhase(p); };
  const tell = (text) => { setSays(text); window.ttsSay(text); };

  React.useEffect(() => {
    alive.current = true;
    window.ttsSay(ASK);
    return () => { alive.current = false; if (window.__micCtl) window.__micCtl.stop(); };
  }, []);
  // The reading mic is one-shot and ends by itself, so follow its own events.
  React.useEffect(() => {
    const on = () => { if (!window.__micCtl) setMicOn(false); };
    window.addEventListener('miclog', on);
    return () => window.removeEventListener('miclog', on);
  }, []);
  React.useEffect(() => { if (live && window.__micCtl) window.__micCtl.stop(); }, [live]);

  // The forgiveness setting shapes both the engine's verdict and the judge's.
  const shape = (v, heard) => {
    if (config.sensitivity === 'forgiving' && v.verdict === 'incorrect') {
      const alike = 1 - window.PHON.lev(window.PHON.norm(word.word), window.PHON.norm(heard)) / Math.max(word.word.length, 1);
      if (alike >= 0.4) return { verdict: 'unclear' };
    }
    if (config.sensitivity === 'strict' && v.verdict === 'close') return { verdict: 'unclear' };
    return v;
  };

  async function hear(text, confidence = 0.9) {
    if (phaseRef.current !== 'read') return { result: 'already finished' };
    go('think'); setMicOn(false);
    let v = shape(window.PHON.evalReading(word.word, text, confidence), text);
    // Guardrail: the AI judge may only ever grade READING. window.EvalPolicy is the single
    // source of truth for that rule (see src/lib/eval-policy.js).
    if (text && window.EvalPolicy.usesAIJudge('reading', { student: !!config.student }) && window.Judge.state.available) {
      const llm = await window.Judge.evalReading(word.word, text).catch(() => null);
      if (llm) v = window.Judge.moreForgiving(v, shape(llm, text));
    }
    if (!alive.current) return { result: 'the word changed' };
    if (v.verdict === 'correct' || v.verdict === 'close') {
      const earned = hud.worth({ word: word.word, skill: 'reading', outcome: v.verdict, misses: misses.current, hinted: hinted.current });
      setVerdict(v.verdict); go('won'); setWin(earned);
      tell(v.verdict === 'correct' ? 'Yes! You read it.' : 'That counts! Nicely done.');
      return { result: 'right', stars_earned: earned };
    }
    go('read'); setTries((n) => n + 1);
    if (v.verdict === 'unclear') { tell('I didn’t quite catch that. Try once more?'); return { result: 'not sure what I heard, ask them to say it again' }; }
    misses.current++;
    tell('Not yet. Want to sound it out?');
    return { result: 'not yet' };
  }

  const startMic = () => setMicOn(!!window.startRealMic(hear, false));
  const soundOut = () => { hinted.current = true; setSounds(true); setSays(word.tip); window.ttsSay(word.syllables.length > 1 ? word.syllables.join('... ') : word.tip); return { chunks: chunks(word), tip: word.tip }; }; // saying a one-syllable word would read it for them
  const finish = (outcome) => onResult({ word: word.word, skill: 'reading', outcome, misses: misses.current, hinted: hinted.current, demo: demo.current });
  // Never having been heard is the mic's trouble, not a wrong answer.
  const skip = () => finish(misses.current ? 'incorrect' : 'skipped');
  const next = () => finish(verdict);
  const standIn = (text, confidence) => { demo.current = true; hear(text, confidence); };
  const won = phase === 'won', long = word.word.length, leave = window.counted(hud, won, next);

  window.usePage({
    title: 'reading', word: null,
    parts: [
      { id: 'word', about: 'This is the word to read. Take all the time you need.' },
      { id: 'sounds', about: 'Stuck? Tap here to see the word in smaller chunks.' },
      ...(live ? [] : [{ id: 'mic', about: 'Tap here when you’re ready, then read the word out loud.' }]),
      ...window.headerParts(hud, true), ...(won ? [{ id: 'done' }] : []),
    ],
    state: () => ({
      word_to_read: word.word, bolt_said: says, finished: won, chunks_showing: sounds,
      word_number: hud.index + 1, words_in_round: hud.words.length, stars: hud.stars,
    }),
    actions: {
      end_round: leave.onExit,
      ...(won ? { next_word: next } : { submit_reading: ({ heard }) => hear(heard), give_hint: soundOut, skip_word: skip }),
    },
  });

  return (
    <window.ComicPage>
      <window.RoundHeader title="Read it" hud={leave} />
      <window.RoundPanel says={says} mood={won ? 'cheer' : (micOn && micReady) || live ? 'listen' : 'happy'} win={win}
        left={(
          <Part id="word" style={{ position: 'absolute', left: 39, top: 149, width: 580, height: 426, overflow: 'hidden', background: CK.sky }}>
            {won ? (
              <Scene word={word}><div style={{ position: 'absolute', left: 18, top: 18, background: CK.yellow, border: `5px solid ${CK.ink}`, padding: '6px 18px', font: `700 38px/1.3 ${CK.letters}` }}>{word.word}</div></Scene>
            ) : (<>
              <Dots color="#a9d6ff" />
              <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
                <div style={{ background: CK.paper, border: `7px solid ${CK.ink}`, padding: '12px 34px 22px', font: `700 ${Math.min(128, Math.round(820 / Math.max(long, 5)))}px/1.15 ${CK.letters}` }}>{word.word}</div>
              </div>
            </>)}
          </Part>
        )} />

      <Part id="sounds" style={{ position: 'absolute', left: 640, top: 396, width: 588, height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
        {won ? <p style={{ font: `700 25px/1.4 ${CK.letters}`, textAlign: 'center', padding: '0 20px' }}>{word.sentence}</p>
          : sounds ? chunks(word).map((s, i) => <span key={i} style={{ font: `700 ${long > 9 ? 40 : 52}px/1.2 ${CK.letters}`, background: CK.yellow, border: `6px solid ${CK.ink}`, padding: '8px 18px 14px' }}>{s}</span>)
            : <Btn tool="give_hint" onClick={soundOut}>Sound it out</Btn>}
      </Part>

      <div style={{ ...window.ROUND_ROW, left: 32, width: 930, display: 'flex', alignItems: 'center', gap: 28 }}>
        {!won && (live ? <p style={{ fontWeight: 700, fontSize: 24 }}>Read it to Bolt whenever you’re ready.</p> : (<>
          <Part id="mic"><Btn h={92} size={26} pad={32} bg={!micOn ? CK.blue : micReady ? CK.red : CK.yellow} fg={micOn && micReady ? '#fff' : CK.ink} disabled={phase !== 'read' || micOn} onClick={startMic}><Icon name="mic" size={32} />{micOn ? (micReady ? 'Listening…' : 'Wait…') : phase === 'think' ? 'Thinking…' : 'I’m ready to read'}</Btn></Part>
          <p style={{ fontSize: 20 }}>No timer, no rush.</p>
        </>))}
      </div>
      <Part id="done" style={{ ...window.ROUND_ROW, left: 994, width: 248, display: 'grid', placeItems: 'center' }}>
        {won ? <Btn bg={CK.red} fg="#fff" h={92} size={28} tool="next_word" autoFocus onClick={next}>Next</Btn>
          : tries > 0 && <LinkBtn tool="skip_word" size={20} onClick={skip}>Come back to it later</LinkBtn>}
      </Part>

      {!config.student && (
        <window.SideTests buttons={phase !== 'read' ? [] : [
          ['Reads it right', () => standIn(word.word, 0.95)],
          ...(word.readClose ? [['A tiny slip', () => standIn(word.readClose, 0.8)]] : []),
          ['Mumbles', () => standIn(word.word.slice(0, 2), 0.3)],
          ['Reads another word', () => standIn(word.readWrong || 'something', 0.9)],
          ['Stays quiet', () => standIn('', 0)],
        ]} />
      )}
    </window.ComicPage>
  );
}

Object.assign(window, { ReadingScreen });
