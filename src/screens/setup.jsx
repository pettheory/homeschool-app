/* setup.jsx — choices for a guest round, for a grown-up. Nothing in a guest round is saved
   to a student. Exports SetupScreen. */
import React from 'react';

function SetupScreen({ config, setConfig, onStart, onOpen, onBack }) {
  const { CK, Btn, LinkBtn, Part, Field, Segmented, Toggle, PageHead, TourBtn } = window;
  const set = (k, v) => setConfig((c) => ({ ...c, [k]: v }));
  const KEYS = { game: 'mode', words: 'listId', length: 'length', forgiveness: 'sensitivity' };
  window.usePage({
    title: 'round choices',
    parts: [
      { id: 'game', about: 'Pick a game here: spell it, read it, or a mix of both.' },
      { id: 'words', about: 'These are the word lists. Picture words all have a drawing.' },
      { id: 'listening', about: 'This is how forgiving the game is when it listens to you read.' },
      { id: 'start', about: 'When you’re ready, start the round here.' },
    ],
    state: () => ({ game: config.mode, words: config.listId, length: config.length, forgiveness: config.sensitivity }),
    actions: {
      start_round: onStart,
      change_round: (given) => {
        if (given.length != null && (given.length < 3 || given.length > 12)) throw new Error('A round has 3 to 12 words.');
        setConfig((c) => ({ ...c, ...Object.fromEntries(Object.entries(given).map(([k, v]) => [KEYS[k], v])) }));
      },
      open_page: ({ page }) => { if (page === 'word_cards') onOpen('cards'); },
    },
  });
  return (
    <window.ComicPage style={{ padding: '26px 38px' }}>
      <PageHead title="Guest round" sub="For trying things out. Nothing here is saved to a student."><TourBtn /><Btn h={56} size={19} pad={20} onClick={onBack}>Who’s playing?</Btn></PageHead>
      <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 28, marginTop: 24, height: 540 }}>
        <div style={{ ...window.COMIC_PANEL, padding: '24px 26px' }}>
          <Part id="game" style={{ marginBottom: 22 }}><Field label="Game" style={{ marginBottom: 0 }}>
            <Segmented label="Game" tool="change_round" value={config.mode} onChange={(v) => set('mode', v)} options={[{ value: 'spelling', label: 'Spell it' }, { value: 'reading', label: 'Read it' }, { value: 'mixed', label: 'Mix' }]} />
          </Field></Part>
          <Part id="words" style={{ marginBottom: 22 }}><Field label="Words" style={{ marginBottom: 0 }}>
            <div role="group" aria-label="Words" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {window.WORDS.all().map((l) => (
                <button type="button" key={l.id} data-tool="change_round" aria-pressed={config.listId === l.id} onClick={() => set('listId', l.id)}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: `5px solid ${CK.ink}`, background: config.listId === l.id ? CK.yellow : CK.paper, padding: '11px 16px', textAlign: 'left' }}>
                  <span><span style={{ display: 'block', fontWeight: 700, fontSize: 19 }}>{l.name}</span><span style={{ fontSize: 16 }}>{l.level}</span></span>
                  <span style={{ fontWeight: 700, fontSize: 16 }}>{l.words.length} words</span>
                </button>
              ))}
            </div>
          </Field></Part>
          <Field label={`Round length: ${config.length} words`} style={{ marginBottom: 0 }}>
            <input type="range" min="3" max="12" value={config.length} aria-label="Round length" data-tool="change_round" onChange={(e) => set('length', +e.target.value)} style={{ width: '100%', accentColor: CK.ink }} />
          </Field>
        </div>
        <div style={{ ...window.COMIC_PANEL, padding: '24px 26px', display: 'flex', flexDirection: 'column', gap: 24 }}>
          <Part id="listening"><Field label="Forgiveness when reading" style={{ marginBottom: 0 }}>
            <Segmented label="Forgiveness when reading" size={17} tool="change_round" value={config.sensitivity} onChange={(v) => set('sensitivity', v)} options={[{ value: 'forgiving', label: 'Most' }, { value: 'balanced', label: 'Balanced' }, { value: 'strict', label: 'Strict' }]} />
          </Field></Part>
          <Toggle label="Suggest “B for ball”" hint="Helps the mic tell sound-alike letters apart." value={config.phoneticCoach} onChange={(v) => set('phoneticCoach', v)} />
          <p style={{ fontSize: 17, lineHeight: 1.45 }}>Spelling is always checked by the game’s own rules, never by an AI. Live conversation can talk about spelling, but it has to ask the game whether an answer is right.</p>
          <div style={{ marginTop: 'auto', display: 'flex', flexWrap: 'wrap', gap: 14 }}>
            <Btn h={56} size={18} pad={18} tool="open_page" onClick={() => onOpen('cards')}>Word cards</Btn>
            <Btn h={56} size={18} pad={18} onClick={() => onOpen('voicelab')}>Bolt’s voice</Btn>
            <Btn h={56} size={18} pad={18} onClick={() => onOpen('costs')}>AI costs</Btn>
          </div>
        </div>
      </div>
      <div style={{ marginTop: 22 }}><Part id="start" style={{ display: 'inline-block' }}><Btn bg={CK.red} fg="#fff" h={78} size={26} pad={34} tool="start_round" onClick={onStart}>Start the round</Btn></Part></div>
    </window.ComicPage>
  );
}

Object.assign(window, { SetupScreen });
