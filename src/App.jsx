/* App.jsx — app root: routing, session state, scoring, saving answers.
   Screens and content are read off `window` (populated by the side-effect imports
   in main.jsx). A round belongs to a student, or to a guest whose answers aren't kept. */
import React from 'react';

const { useState, useEffect, useRef } = React;
const shuffled = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

export default function App() {
  const [screen, setScreen] = useState('who'); // who | edit | progress | records | setup | cards | voicelab | costs | play | summary
  const [students, setStudents] = useState(null); // null = not loaded yet
  const [error, setError] = useState('');
  const [testing, setTesting] = useState(false); // guest area: shows the testing panel
  const [student, setStudent] = useState(null); // who is playing; null = guest
  const [subject, setSubject] = useState(null); // who the edit/progress screen is about
  const [starting, setStarting] = useState(false);
  const [guest, setGuest] = useState({ mode: 'spelling', listId: 'pictures', phoneticCoach: true, sensitivity: 'forgiving', length: 6 });
  const [queue, setQueue] = useState([]);
  const [round, setRound] = useState(0);
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState([]); // every answer that earns stars, this round's included
  const [before, setBefore] = useState(0); // stars when the round started
  const [results, setResults] = useState([]);
  const [unsaved, setUnsaved] = useState([]); // [{ id, attempt }] the server didn't take
  const saving = useRef([]);
  const lateTime = useRef([]); // practice time the server didn't take, sent again with the next
  const S = window.Students;

  const loadStudents = async () => {
    setError('');
    try {
      const list = await S.api.list();
      setStudents(await Promise.all(list.map(async (s) => ({ ...s, score: S.score(await S.api.attempts(s.id)) }))));
    } catch (e) { setError(`Couldn’t load the students. ${e.message}`); }
  };
  useEffect(() => { loadStudents(); }, []);

  // The testing panel sits beside the page, so the page makes room for it. A conversation
  // ends when the guest area is left: students' screens never share a mic with an AI.
  useEffect(() => {
    document.body.classList.toggle('testing', testing);
    window.dispatchEvent(new Event('resize'));
    if (!testing) window.Live.stop();
    window.PageTools.setApp(testing ? { end_conversation: () => ({ note: 'Say a short goodbye. The conversation then ends.' }) } : {});
  }, [testing]);

  function save(id, attempt) {
    saving.current.push(S.api.record(id, attempt).catch(() => setUnsaved((u) => [...u, { id, attempt }])));
  }
  function saveTime(id, skill, seconds) {
    for (const t of [...lateTime.current.splice(0), ...(id ? [{ id, skill, seconds }] : [])]) {
      saving.current.push(S.api.addTime(t.id, { skill: t.skill, seconds: t.seconds }).catch(() => { lateTime.current.push(t); }));
    }
  }
  window.usePlayTime(screen === 'play' && student && queue[index] ? { id: student.id, skill: queue[index].mode, step: index } : null, saveTime);
  async function finishSaving() {
    saveTime(); // anything still waiting
    const retry = unsaved;
    setUnsaved([]);
    retry.forEach((u) => save(u.id, u.attempt));
    const pending = saving.current;
    saving.current = [];
    await Promise.all(pending);
  }

  // Runs inside the click that starts a round: prime audio so the browser doesn't block
  // Bolt's first line.
  const unlockAudio = () => window.VoiceEngine.unlock();
  function begin(q, attempts) {
    setQueue(q); setRound((r) => r + 1); setIndex(0); setResults([]); setHistory(attempts); setBefore(S.score(attempts).stars); setScreen('play');
  }

  async function playAs(s) {
    if (starting) return;
    unlockAudio(); setStarting(true); setError('');
    try {
      await finishSaving(); // the next round depends on the last one's answers
      const attempts = await S.api.attempts(s.id);
      setTesting(false); setStudent(s);
      begin(S.buildRound({ student: s, attempts, mode: s.settings.mode, length: s.settings.length, now: Date.now() }), attempts);
    } catch (e) {
      setError(`Couldn’t start the round. ${e.message}`); setScreen('who');
    }
    setStarting(false);
  }

  function playGuest() {
    unlockAudio(); setStudent(null);
    begin(shuffled(window.WORDS.list(guest.listId).words).slice(0, guest.length).map((w, i) => ({
      data: w,
      mode: guest.mode === 'mixed' ? (i % 2 === 0 ? 'reading' : 'spelling') : guest.mode,
    })), []);
  }

  const asAttempt = (r) => ({ at: Date.now(), word: r.word, skill: r.skill, outcome: r.outcome, misses: r.misses, hinted: r.hinted });
  function handleResult(r) {
    const skipped = r.outcome === 'skipped';
    if (!skipped) {
      setHistory((h) => [...h, asAttempt(r)]);
      if (student && !r.demo) { const { at, ...attempt } = asAttempt(r); save(student.id, attempt); }
    }
    setResults((rs) => [...rs, r]);
    if (index + 1 >= queue.length) setScreen('summary');
    else setIndex((i) => i + 1);
  }

  // Bolt's line for the next word is made while this one is played. (A reading word's line is
  // always the same, so it's kept from the first time.)
  useEffect(() => {
    const next = screen === 'play' && queue[index + 1];
    if (next?.mode === 'spelling') window.ttsPrepare(...window.spellLine(next.data, true));
  }, [screen, round, index]);

  const goHome = () => { setSubject(null); setTesting(false); setStudent(null); setScreen('who'); finishSaving().then(loadStudents); };
  const goSetup = () => { setStudent(null); setTesting(true); setScreen('setup'); };
  const show = (name) => (s) => { setSubject(s || null); setScreen(name); };
  const total = S.score(history).stars;

  const page = () => {
    if (screen === 'who') {
      return <window.StudentsScreen students={students} error={error} busy={starting} onRetry={loadStudents} onPlay={playAs}
        onAdd={() => show('edit')()} onEdit={show('edit')} onProgress={show('progress')} onGuest={goSetup} onCards={() => setScreen('cards')} />;
    }
    if (screen === 'edit') return <window.StudentForm student={subject} onSaved={goHome} onArchived={goHome} onCancel={goHome} />;
    if (screen === 'progress') return <window.ProgressScreen student={subject} onChanged={setSubject} onPlay={playAs} onRecords={() => setScreen('records')} onBack={goHome} />;
    if (screen === 'records') return <window.RecordsScreen student={subject} onBack={() => setScreen('progress')} />;
    if (screen === 'setup') return <window.SetupScreen config={guest} setConfig={setGuest} onStart={playGuest} onOpen={setScreen} onBack={goHome} />;
    if (screen === 'cards') return <window.CardsScreen onBack={testing ? goSetup : goHome} onRound={testing ? goSetup : null} />;
    if (screen === 'voicelab') return <window.VoiceLabScreen onBack={goSetup} />;
    if (screen === 'costs') return <window.CostsScreen onBack={goSetup} />;
    if (screen === 'summary') {
      return <window.SummaryScreen results={results} student={student} total={total} earned={total - before} unsaved={unsaved.length} onRetrySave={finishSaving}
        onReplay={student ? () => playAs(student) : playGuest} onExit={student ? goHome : goSetup} />;
    }
    const cur = queue[index];
    if (!cur) return null;
    const hud = {
      index, stars: total, onExit: () => setScreen('summary'), onSwitch: goHome,
      player: student && { name: student.name, avatar: student.avatar, words: S.score(history).words.length, colour: window.STUDENT_COLOURS[Math.max(0, (students || []).findIndex((s) => s.id === student.id)) % window.STUDENT_COLOURS.length] },
      words: queue.map((q, i) => ({ data: q.data, won: results[i] && ['correct', 'close'].includes(results[i].outcome) })),
      worth: (r) => S.score([...history, asAttempt(r)]).last, // stars this answer would earn
    };
    const Screen = cur.mode === 'spelling' ? window.SpellingScreen : window.ReadingScreen;
    return <Screen key={`${round}-${index}`} word={cur.data} config={student ? { ...student.settings, student: true } : guest} hud={hud} onResult={handleResult} />;
  };
  return <>{page()}{testing && <window.LivePanel onCosts={() => setScreen('costs')} />}</>;
}
