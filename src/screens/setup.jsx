/* setup.jsx — choices for a guest round, for a grown-up. Nothing in a guest round is saved
   to a student. Exports SetupScreen. */
import React from 'react';

function SetupScreen({ config, setConfig, onStart, onOpen, onBack }) {
  const { CK, Btn, LinkBtn, Part, Field, Segmented, Toggle, PageHead, TourBtn } = window;
  const set = (k, v) => setConfig((c) => ({ ...c, [k]: v }));
  const KEYS = { game: 'mode', words: 'listId', length: 'length', forgiveness: 'sensitivity', math_level: 'mathLevel', letter_help: 'phoneticCoach', theme: 'theme' };
  const PAGES = { lessons: () => onOpen('lessons'), word_cards: () => onOpen('cards'), voice_choices: () => onOpen('voicelab'), ai_costs: () => onOpen('costs'), who_is_playing: onBack };
  const math = !['spelling', 'reading', 'mixed'].includes(config.mode), level = window.MATH.level(config.mathLevel);
  window.usePage({
    title: 'round choices',
    parts: [
      { id: 'game', about: 'Pick a game here. The top row is words, and the bottom row is math.' },
      { id: 'words', about: math ? 'This is how hard the math is, from 1 to 6.' : 'These are the word lists. Picture words all have a drawing.' },
      { id: 'listening', about: 'This is how forgiving the game is when it listens to you read.' },
      { id: 'start', about: 'When you’re ready, start the round here.' },
    ],
    state: () => ({ game: config.mode, ...(math ? { math_level: config.mathLevel } : { words: config.listId }), length: config.length, forgiveness: config.sensitivity, letter_help: config.phoneticCoach, theme: config.theme }),
    actions: {
      start_round: onStart,
      change_round: (given) => {
        if (given.length != null && (given.length < 3 || given.length > 12)) throw new Error('A round has 3 to 12 questions.');
        if (given.math_level != null && (given.math_level < 1 || given.math_level > 6)) throw new Error('Math levels run from 1 to 6.');
        setConfig((c) => ({ ...c, ...Object.fromEntries(Object.entries(given).map(([k, v]) => [KEYS[k], v])) }));
      },
      open_page: ({ page }) => PAGES[page]?.(),
    },
  });
  return (
    <window.ComicPage style={{ padding: '26px 38px' }}>
      <PageHead title="Guest round" sub="For trying things out. Nothing here is saved to a student."><TourBtn /><Btn h={56} size={19} pad={20} tool="open_page" onClick={onBack}>Who’s playing?</Btn></PageHead>
      <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 28, marginTop: 16, height: 560 }}>
        <div style={{ ...window.COMIC_PANEL, padding: '18px 26px' }}>
          <Part id="game" style={{ marginBottom: 15 }}><Field label="Game" style={{ marginBottom: 0 }}>
            <Segmented label="Game" tool="change_round" value={config.mode} onChange={(v) => set('mode', v)} options={[{ value: 'spelling', label: 'Spell it' }, { value: 'reading', label: 'Read it' }, { value: 'mixed', label: 'Both' }]} />
            <div style={{ marginTop: 10 }}><Segmented label="Math game" tool="change_round" value={config.mode} onChange={(v) => set('mode', v)} options={[...window.MATH.GAMES.map((g) => ({ value: g.id, label: g.name })), { value: 'math', label: 'All' }]} /></div>
          </Field></Part>
          <Part id="words" style={{ marginBottom: 15 }}>{math ? (
            <Field label="Math level" hint={<><b>{level.name}</b>, about age {level.ages}: {['tray', 'frog', 'shop'].map((g) => level.words.find((w) => w.game === g).label).join(', ')}</>} style={{ marginBottom: 0 }}>
              <Segmented label="Math level" tool="change_round" value={level.level} onChange={(v) => set('mathLevel', v)} options={window.MATH.levels.map((l) => ({ value: l.level, label: String(l.level) }))} />
            </Field>
          ) : <Field label="Words" style={{ marginBottom: 0 }}>
            <div role="group" aria-label="Words" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {window.WORDS.all().map((l) => (
                <button type="button" key={l.id} data-tool="change_round" aria-pressed={config.listId === l.id} onClick={() => set('listId', l.id)}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: `5px solid ${CK.ink}`, background: config.listId === l.id ? CK.yellow : CK.paper, padding: '7px 16px', textAlign: 'left' }}>
                  <span><span style={{ display: 'block', fontWeight: 700, fontSize: 19 }}>{l.name}</span><span style={{ fontSize: 16 }}>{l.level}</span></span>
                  <span style={{ fontWeight: 700, fontSize: 16 }}>{l.words.length} words</span>
                </button>
              ))}
            </div>
          </Field>}</Part>
          <Field label={`Round length: ${config.length} ${math ? 'questions' : 'words'}`} style={{ marginBottom: 0 }}>
            <input type="range" min="3" max="12" value={config.length} aria-label="Round length" data-tool="change_round" onChange={(e) => set('length', +e.target.value)} style={{ width: '100%', accentColor: CK.ink }} />
          </Field>
        </div>
        <div style={{ ...window.COMIC_PANEL, padding: '24px 26px', display: 'flex', flexDirection: 'column', gap: 22 }}>
          <Part id="listening"><Field label="Forgiveness when reading" style={{ marginBottom: 0 }}>
            <Segmented label="Forgiveness when reading" size={17} tool="change_round" value={config.sensitivity} onChange={(v) => set('sensitivity', v)} options={[{ value: 'forgiving', label: 'Most' }, { value: 'balanced', label: 'Balanced' }, { value: 'strict', label: 'Strict' }]} />
          </Field></Part>
          <Field label="Theme" style={{ marginBottom: 0 }}>
            <Segmented label="Theme" size={16} tool="change_round" value={config.theme} onChange={(v) => set('theme', v)} options={[{ value: window.THEMES.WEEKLY, label: 'Weekly' }, ...window.THEMES.all.map((t) => ({ value: t.id, label: t.name }))]} />
          </Field>
          <Toggle label="Suggest “B for ball”" hint="Helps the mic tell sound-alike letters apart." tool="change_round" value={config.phoneticCoach} onChange={(v) => set('phoneticCoach', v)} />
          <p style={{ fontSize: 17, lineHeight: 1.45 }}>Spelling is always checked by the game’s own rules, never by an AI. So is math. Live conversation can talk about both, but it has to ask the game whether an answer is right.</p>
          <div style={{ marginTop: 'auto', display: 'flex', gap: 11 }}>
            <Btn h={52} size={16} pad={11} tool="open_page" onClick={() => onOpen('lessons')}>Lessons</Btn>
            <Btn h={52} size={16} pad={11} tool="open_page" onClick={() => onOpen('cards')}>Word cards</Btn>
            <Btn h={52} size={16} pad={11} tool="open_page" onClick={() => onOpen('voicelab')}>Bolt’s voice</Btn>
            <Btn h={52} size={16} pad={11} tool="open_page" onClick={() => onOpen('costs')}>AI costs</Btn>
          </div>
        </div>
      </div>
      <div style={{ marginTop: 20 }}><Part id="start" style={{ display: 'inline-block' }}><Btn bg={CK.red} fg="#fff" h={78} size={26} pad={34} tool="start_round" onClick={onStart}>Start the round</Btn></Part></div>
    </window.ComicPage>
  );
}

Object.assign(window, { SetupScreen });
