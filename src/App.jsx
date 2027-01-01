/* App.jsx — app root: routing, session state, scoring, saving answers.
   Screens and content are read off `window` (populated by the side-effect imports
   in main.jsx). A round belongs to a student, or to a guest whose answers aren't kept. */
import React from 'react';

const { useState, useEffect, useRef } = React;
const NOTHING = [];
const shuffled = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

export default function App() {
  const F = window.Family; // opened from a child's page in FamilyOS: only their games, and leaving goes back there
  const [screen, setScreen] = useState(F ? 'hello' : 'who'); // who | hello | games | lessons | lesson | shop | edit | progress | records | setup | cards | voicelab | costs | play | summary
  const [students, setStudents] = useState(null); // null = not loaded yet
  const [error, setError] = useState('');
  const [hello, setHello] = useState(null); // FamilyOS sent a child we don't know yet: who they could be
  const [testing, setTesting] = useState(false); // guest area: shows the testing panel
  const [student, setStudent] = useState(null); // who is playing; null = guest
  const [subject, setSubject] = useState(null); // who the edit/progress screen is about
  const [starting, setStarting] = useState(false);
  const [guest, setGuest] = useState({ mode: 'spelling', listId: 'pictures', mathLevel: 3, phoneticCoach: true, sensitivity: 'forgiving', length: 6, theme: window.THEMES.WEEKLY });
  const [mode, setMode] = useState(null); // the student's last pick on their own page; null = their usual round
  const [lesson, setLesson] = useState({ id: null, page: 0 }); // the lesson that is open
  const [drill, setDrill] = useState(null); // a guest's round is this lesson's exercise
  const [queue, setQueue] = useState([]);
  const [round, setRound] = useState(0);
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState([]); // every answer that earns stars, this round's included
  const [before, setBefore] = useState({ stars: 0, answers: 0 }); // what they had when the round started
  const [results, setResults] = useState([]);
  const [unsaved, setUnsaved] = useState([]); // [{ id, attempt }] or [{ id, lesson }] the server didn't take
  const saving = useRef([]);
  const lateTime = useRef([]); // practice time the server didn't take, sent again with the next
  const S = window.Students;

  const withScore = async (s) => {
    const [attempts, bought, lessons] = await Promise.all([S.api.attempts(s.id), S.api.purchases(s.id), S.api.lessons(s.id)]);
    return { ...s, attempts, lessons, score: S.score(attempts), spent: S.spent(bought), own: bought.map((p) => p.item) };
  };
  const loadStudents = async () => {
    setError('');
    await window.BOOKS.load();
    try {
      if (F) { const who = await F.who(); if (who.student) await enter(who.student); else setHello(who); return; }
      const list = await S.api.list();
      setStudents(await Promise.all(list.map(withScore)));
    } catch (e) { setError(`Couldn’t load the students. ${e.message}`); }
  };
  useEffect(() => { window.BOOKS.use((students || []).map((s) => s.settings.book)); window.linesFor(students || []); }, [students]);
  async function enter(s) { const full = await withScore(s); setStudents([full]); setStudent(full); setScreen('games'); }
  async function choose(pick) {
    unlockAudio(); setStarting(true); setError('');
    try { await enter(await F.choose(pick)); } catch (e) { setError(e.message); }
    setStarting(false);
  }
  useEffect(() => { loadStudents(); }, []);

  // The testing panel sits beside the page, so the page makes room for it. A conversation
  // ends when the guest area is left: students' screens never share a mic with an AI.
  useEffect(() => {
    document.body.classList.toggle('testing', testing);
    window.dispatchEvent(new Event('resize'));
    if (!testing) window.Live.stop();
    window.PageTools.setApp(testing ? { page_voice: ({ on }) => window.setSound(on), end_conversation: () => ({ note: 'Say a short goodbye. The conversation then ends.' }) } : {});
  }, [testing]);

  function save(id, attempt) {
    saving.current.push(S.api.record(id, attempt).catch(() => setUnsaved((u) => [...u, { id, attempt }])));
  }
  // What was done in a lesson or its exercise, beside the answers.
  function saveLesson(id, entry) {
    saving.current.push(S.api.addLesson(id, entry).catch(() => setUnsaved((u) => [...u, { id, lesson: entry }])));
  }
  function noteLesson(entry) {
    if (!student) return;
    saveLesson(student.id, entry);
    setStudent((s) => s && { ...s, lessons: [...(s.lessons || []), { at: Date.now(), ...entry }] });
  }
  const tookLesson = (id) => noteLesson({ lesson: id, part: 'lesson' });
  function saveTime(id, skill, seconds) {
    for (const t of [...lateTime.current.splice(0), ...(id ? [{ id, skill, seconds }] : [])]) {
      saving.current.push(S.api.addTime(t.id, { skill: t.skill, seconds: t.seconds }).catch(() => { lateTime.current.push(t); }));
    }
  }
  const practising = screen === 'play' && queue[index] ? { skill: queue[index].mode === 'sort' ? 'spelling' : queue[index].mode, step: index } : screen === 'lesson' ? { skill: 'spelling', step: `page ${lesson.page}` } : null;
  window.usePlayTime(practising && student ? { id: student.id, ...practising } : null, saveTime);
  async function finishSaving() {
    saveTime(); // anything still waiting
    const retry = unsaved;
    setUnsaved([]);
    retry.forEach((u) => (u.lesson ? saveLesson(u.id, u.lesson) : save(u.id, u.attempt)));
    const pending = saving.current;
    saving.current = [];
    await Promise.all(pending);
  }

  // Runs inside the click that starts a round: prime audio so the browser doesn't block
  // Bolt's first line.
  const unlockAudio = () => window.VoiceEngine.unlock();
  function begin(q, attempts) {
    setQueue(q); setRound((r) => r + 1); setIndex(0); setResults([]); setHistory(attempts); setBefore({ stars: S.score(attempts).stars, answers: attempts.length }); setScreen('play');
  }

  // A student's own page. Runs inside a click, so Bolt may speak from here on.
  function openStudent(s) { unlockAudio(); setTesting(false); setStudent(s); setError(''); setScreen('games'); }

  // `pick` is one game; without it, the usual round a grown-up chose.
  async function playAs(s, pick = null) {
    if (starting) return;
    unlockAudio(); setStarting(true); setError('');
    try {
      await finishSaving(); // the next round depends on the last one's answers
      const attempts = await S.api.attempts(s.id);
      setTesting(false); setStudent(s); setMode(pick);
      begin(S.buildRound({ student: s, attempts, mode: pick || s.settings.mode, length: s.settings.length, now: Date.now(), first: window.THEMES.for(s.settings.theme).words, book: window.BOOKS.words(s.settings.book) }), attempts);
    } catch (e) {
      setError(`Couldn’t start the round. ${e.message}`); setScreen(F ? 'games' : 'who');
    }
    setStarting(false);
  }

  function playGuest() {
    unlockAudio(); setStudent(null); setDrill(null);
    if (window.MATH.GAMES.some((g) => g.id === guest.mode) || guest.mode === 'math') {
      // Their level first, then the ones next door if a long round needs more.
      const far = (l) => Math.abs(l.level - guest.mathLevel);
      const all = [...window.MATH.levels].sort((a, b) => far(a) - far(b)).flatMap((l) => shuffled(l.words)), games = guest.mode === 'math' ? window.MATH.GAMES.map((g) => g.id) : [guest.mode];
      const each = games.map((id) => all.filter((q) => q.game === id));
      begin(each[0].flatMap((_, i) => each.map((list) => list[i])).filter(Boolean).slice(0, guest.length).map((data) => ({ data, mode: 'math' })), []);
      return;
    }
    begin(shuffled(window.WORDS.list(guest.listId).words).slice(0, guest.length).map((w, i) => ({
      data: w,
      mode: guest.mode === 'mixed' ? (i % 2 === 0 ? 'reading' : 'spelling') : guest.mode,
    })), []);
  }

  // A lesson's exercise is a round of its own, with the lesson's words.
  function exercise(id) {
    if (student) { playAs(student, `lesson:${id}`); return; }
    unlockAudio(); setDrill(id); begin(window.LESSONS.practice({ id }), []);
  }
  const openLesson = (id) => { unlockAudio(); setLesson({ id, page: 0 }); setScreen('lesson'); };

  const nextLesson = () => (student ? window.LESSONS.suggested({ attempts: student.attempts, done: student.lessons, book: window.BOOKS.find(student.settings.book)?.lessons, level: student.levels.spelling }) : null);

  const asAttempt = (r) => ({ at: Date.now(), word: r.word, skill: r.skill, outcome: r.outcome, misses: r.misses, hinted: r.hinted, ...(r.slip && { slip: r.slip }) });
  function handleResult(r) {
    const skipped = r.outcome === 'skipped';
    if (r.sort) { // sorting isn't spelling: it goes with the lesson, and earns no stars
      if (!r.demo) noteLesson({ lesson: r.lesson, part: 'sort', word: r.word, misses: r.misses });
    } else if (!skipped) {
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
    if (next?.mode === 'sort') window.ttsPrepare(window.LESSONS.find(next.data.lesson).lines.ask(next.data).aloud);
    if (next?.mode === 'math') window.ttsPrepare(window.MATH.aloud(window.MATH.opening(next.data)));
  }, [screen, round, index]);

  const goHome = () => { if (F) { finishSaving().then(F.leave); return; } setSubject(null); setTesting(false); setStudent(null); setScreen('who'); finishSaving().then(loadStudents); };
  const goSetup = () => { setStudent(null); setTesting(true); setScreen('setup'); };
  const show = (name) => (s) => { setSubject(s || null); setScreen(name); };
  const earnedEver = S.score(history).stars, total = earnedEver - (student?.spent || 0); // total: what they have left to spend
  const newSteps = () => { const had = new Set(S.stepsLearned(history.slice(0, before.answers)).map((x) => x.key)); return S.stepsLearned(history).filter((x) => !had.has(x.key)); };
  // Back to the student's page, or on to the shop, with this round's stars counted. The shop
  // checks the balance on the server, so the answers have to be there first.
  const leaveRound = (to, id = null) => { setLesson({ id, page: 0 }); const score = S.score(history); setStudent((s) => ({ ...s, score, attempts: history })); setError(''); finishSaving().then(() => setScreen(to)); };
  const own = student?.score ? student.score.stars - student.spent : 0;
  async function buy(item) {
    const { purchase, student: saved } = await S.api.buy(student.id, item);
    setStudent((s) => ({ ...s, ...saved, spent: s.spent + purchase.cost, own: [...s.own, purchase.item] }));
  }
  async function pickTheme(theme) {
    setError('');
    try { const { settings } = await S.api.update(student.id, { settings: { theme } }); setStudent((s) => s && { ...s, settings }); } catch (e) { setError(`Couldn’t change the theme. ${e.message}`); }
  }
  async function wear(wearing) { const saved = await S.api.update(student.id, { wearing }); setStudent((s) => ({ ...s, ...saved })); }

  // Where Back goes from here, and how many pages are above this one. In a round it does what
  // the End round button does, so a right answer still counts.
  const guests = testing ? [2, goSetup] : [1, goHome], top = F ? 0 : 1; // top: where a student's own page is
  const above = {
    games: [top, goHome], shop: [top + 1, () => setScreen('games')], lessons: testing ? guests : [top + 1, () => setScreen('games')], lesson: [top + 2, () => setScreen('lessons')], play: [top + 2, () => window.PageTools.run('end_round')], summary: [top + 1, student ? () => leaveRound('games') : goSetup],
    edit: [1, goHome], progress: [1, goHome], records: [2, () => setScreen('progress')],
    setup: [1, goHome], cards: guests, voicelab: guests, costs: guests,
  }[screen] || [0];
  window.useBack(...above);
  window.useRemote();

  const page = () => {
    if (screen === 'hello') return <window.HelloScreen info={hello} error={error} busy={starting} onRetry={loadStudents} onChoose={choose} onLeave={goHome} />;
    if (screen === 'who') {
      return <window.StudentsScreen students={students} error={error} busy={starting} onRetry={loadStudents} onPlay={openStudent}
        onAdd={() => show('edit')()} onEdit={show('edit')} onProgress={show('progress')} onGuest={goSetup} onCards={() => setScreen('cards')} />;
    }
    if (screen === 'games') return <window.PlayScreen student={student} stars={own} busy={starting} error={error} lesson={nextLesson()} onPlay={playAs} onTheme={pickTheme} onShop={() => setScreen('shop')} onLessons={() => { setError(''); setScreen('lessons'); }} onSwitch={goHome} />;
    if (screen === 'lessons') return <window.LessonsScreen progress={student ? window.LESSONS.progress({ attempts: student.attempts, done: student.lessons }) : []} next={nextLesson()?.id} from={(window.LESSONS.find(lesson.id) || nextLesson())?.level ?? student?.levels.spelling} busy={starting} error={error} onLesson={openLesson} onExercise={exercise} onBack={student ? () => setScreen('games') : goSetup} />;
    if (screen === 'lesson') return <window.LessonScreen lesson={window.LESSONS.find(lesson.id)} onPage={(page) => setLesson((l) => ({ ...l, page }))} onTaken={() => tookLesson(lesson.id)} onExercise={exercise} onClose={() => setScreen('lessons')} />;
    if (screen === 'shop') return <window.StarShopScreen student={student} stars={own} onBuy={buy} onWear={wear} onBack={() => setScreen('games')} />;
    if (screen === 'edit') return <window.StudentForm student={subject} onSaved={goHome} onArchived={goHome} onCancel={goHome} />;
    if (screen === 'progress') return <window.ProgressScreen student={subject} onChanged={(s) => setSubject((old) => ({ ...old, ...s }))} onPlay={playAs} onRecords={() => setScreen('records')} onBack={goHome} />;
    if (screen === 'records') return <window.RecordsScreen student={subject} onBack={() => setScreen('progress')} />;
    if (screen === 'setup') return <window.SetupScreen config={guest} setConfig={setGuest} onStart={playGuest} onOpen={setScreen} onBack={goHome} />;
    if (screen === 'cards') return <window.CardsScreen onBack={testing ? goSetup : goHome} onRound={testing ? goSetup : null} />;
    if (screen === 'voicelab') return <window.VoiceLabScreen onBack={goSetup} />;
    if (screen === 'costs') return <window.CostsScreen onBack={goSetup} />;
    if (screen === 'summary') {
      return <window.SummaryScreen results={results} student={student} total={total} earned={earnedEver - before.stars} steps={student ? newSteps() : []} unsaved={unsaved.length} onRetrySave={finishSaving}
        onReplay={student ? () => playAs(student, mode) : drill ? () => exercise(drill) : playGuest} onLesson={(id) => (student ? leaveRound('lesson', id) : openLesson(id))} onShop={() => leaveRound('shop')} onExit={student ? () => leaveRound('games') : goSetup} />;
    }
    const cur = queue[index];
    if (!cur) return null;
    const hud = {
      index, stars: total, onExit: () => setScreen('summary'), onSwitch: goHome,
      player: student && { name: student.name, avatar: student.avatar, words: S.score(history).words.length, colour: window.STUDENT_COLOURS[Math.max(0, (students || []).findIndex((s) => s.id === student.id)) % window.STUDENT_COLOURS.length] },
      words: queue.map((q, i) => ({ data: q.data, won: results[i] && ['correct', 'close'].includes(results[i].outcome) })),
      onLesson: tookLesson, // taken from inside a question
      worth: (r) => S.score([...history, asAttempt(r)]).last, // stars this answer would earn
    };
    const Screen = cur.mode === 'math' ? { tray: window.TrayScreen, frog: window.FrogScreen, shop: window.ShopScreen }[cur.data.game] : cur.mode === 'sort' ? window.SortScreen : cur.mode === 'spelling' ? window.SpellingScreen : window.ReadingScreen;
    return <Screen key={`${round}-${index}`} word={cur.data} config={student ? { ...student.settings, student: true } : guest} hud={hud} onResult={handleResult} />;
  };
  // Themes are for playing. Grown-ups' pages have none.
  const playing = ['games', 'lessons', 'lesson', 'shop', 'play', 'summary'].includes(screen), look = window.THEMES.for(playing ? (student ? student.settings : guest).theme : 'comic');
  return <window.Theme.Provider value={look}><window.Wearing.Provider value={student?.wearing || NOTHING}>{page()}{testing && <window.LivePanel onCosts={() => setScreen('costs')} />}</window.Wearing.Provider></window.Theme.Provider>;
}
