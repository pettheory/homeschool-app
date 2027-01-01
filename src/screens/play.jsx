/* play.jsx — a student's own page: Bolt in what they've bought, their stars, and which game to
   play. Their name is shown here and never spoken. Exports PlayScreen, BoltScene and GAME_NAMES. */
import React from 'react';

const GAME_NAMES = { all: 'reading, spelling and math', mixed: 'reading and spelling', reading: 'reading', spelling: 'spelling', math: 'math' };

// Bolt out of doors, with everything he's wearing and whoever has come along.
function BoltScene({ wearing, size = 230, mood }) {
  const { CK, Bolt, Dots, Pic } = window, has = (id) => wearing.includes(id);
  const night = has('night'), { bg, dot } = window.CK_SCENES[night ? 'night' : 'sky'], at = (s) => ({ position: 'absolute', ...s });
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: bg }}>
      <Dots color={dot} />
      {night && <Pic name="moon" w={size * .42} style={at({ right: '5%', top: '4%' })} />}
      {has('rocket') && <Pic name="rocket" w={size * .6} style={at({ left: '3%', top: '6%' })} />}
      {has('butterfly') && <Pic name="butterfly" w={size * .46} style={at({ left: '6%', top: '10%' })} />}
      <div style={at({ left: -10, right: -10, bottom: -10, height: '27%', background: CK.green, borderTop: `7px solid ${CK.ink}` })} />
      {has('castle') && <Pic name="castle" w={size * .86} style={at({ left: '1%', bottom: '24%' })} />}
      {has('tree') && <Pic name="tree" w={size * .78} style={at({ left: '-3%', bottom: '24%' })} />}
      <div style={at({ left: '50%', bottom: '11%', transform: 'translateX(-50%)' })}><Bolt size={size} mood={mood} wearing={wearing} /></div>
      {has('frog') && <Pic name="frog" w={size * .46} style={at({ right: '2%', bottom: '3%' })} />}
      {has('duck') && <Pic name="duck" w={size * .48} style={at({ right: '2%', bottom: '3%' })} />}
    </div>
  );
}

const Letters = ({ list }) => <span style={{ display: 'flex', gap: 5 }}>{list.map((l, i) => <span key={i} style={{ width: 46, height: 52, display: 'grid', placeItems: 'center', border: '5px solid #111', background: '#fff', font: `700 32px/1 ${window.CK.letters}` }}>{l}</span>)}</span>;

// How far along they are in each subject: a finish line every few weeks.
function Steps({ student }) {
  const S = window.Students, done = S.stepsLearned(student.attempts || []);
  return (
    <div style={{ padding: '14px 22px 12px', borderBottom: `7px solid ${window.CK.ink}`, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '9px 16px', alignItems: 'center' }}>
      {S.SKILLS.map((skill) => <React.Fragment key={skill}><span aria-hidden="true" style={{ fontWeight: 700, fontSize: 18 }}>{{ reading: 'Reading', spelling: 'Spelling', math: 'Math' }[skill]}</span><window.StepBar label={skill} h={20} line={4} steps={S.stepProgress({ attempts: student.attempts || [], skill, level: student.levels[skill], done })} /></React.Fragment>)}
    </div>
  );
}

// `lesson`: one worth suggesting, from how their spelling has been going.
function PlayScreen({ student, stars, busy, error, lesson, onTheme, onPlay, onShop, onLessons, onSwitch }) {
  const { CK, Btn, Notice, Pic, Stars, Dots } = window, { settings, levels } = student, book = window.BOOKS.find(settings.book), theme = window.useTheme(), sky = window.useBackdrop().bg;
  window.usePage({ title: 'choose a game' });
  React.useEffect(() => { window.ttsSay('What shall we play?'); }, []);
  const games = [
    { id: 'reading', name: 'Read it', about: book ? book.name : `Reading, level ${levels.reading}`, bg: sky, art: <span style={{ border: '5px solid #111', background: '#fff', padding: '2px 16px 8px', font: `700 36px/1.2 ${CK.letters}` }}>fish</span> },
    { id: 'spelling', name: 'Spell it', about: book ? book.name : `Spelling, level ${levels.spelling}`, bg: sky, art: <Letters list={['f', 's', 'h']} /> },
    ...window.MATH.GAMES.map((g) => ({ ...g, about: `${g.about}, level ${levels.math}`, bg: '#fff0c9', art: <Pic name={{ tray: 'cookie', frog: 'frog', shop: 'kite' }[g.id]} w={82} /> })),
  ];
  const lessons = { id: 'lessons', name: 'Lessons', about: lesson ? `Try “${lesson.name}”` : 'How spelling works', bg: lesson ? CK.yellow : sky, art: <Letters list={['b', 'b']} />, go: onLessons };
  const tile = ({ id, name, about, bg, art, go }) => (
    <button type="button" key={id} disabled={busy} onClick={go || (() => onPlay(student, id))} style={{ flex: 1, minWidth: 0, height: 190, padding: 0, border: `7px solid ${CK.ink}`, background: CK.paper, display: 'flex', flexDirection: 'column' }}>
      <span style={{ flex: 1, width: '100%', minHeight: 0, display: 'grid', placeItems: 'center', background: bg, borderBottom: `6px solid ${CK.ink}` }}>{art}</span>
      <span style={{ width: '100%', padding: '8px 6px 11px', lineHeight: 1.2 }}><span style={{ display: 'block', fontWeight: 800, fontSize: 23 }}>{name}</span><span style={{ fontSize: 16 }}>{about}</span></span>
    </button>
  );
  return (
    <window.ComicPage style={{ padding: '26px 38px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 20, height: 84 }}>
        <span aria-hidden="true" style={{ fontSize: 68, lineHeight: 1 }}>{student.avatar}</span>
        <div style={{ minWidth: 0 }}><h1 style={{ fontWeight: 800, fontSize: 38, lineHeight: 1.1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{student.name}</h1><p style={{ fontSize: 19, marginTop: 4 }}>What shall we play?</p></div>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 16 }}><window.ThemePicker value={settings.theme} busy={busy} onPick={onTheme} /><Btn h={56} size={19} pad={20} onClick={onSwitch}>{window.Family ? 'Back to my page' : 'Switch player'}</Btn></div>
      </div>
      <div style={{ marginTop: 10 }}><Notice>{error}</Notice></div>
      <div style={{ display: 'grid', gridTemplateColumns: '400px 1fr', gap: 28, marginTop: 16, height: 626 }}>
        <div style={{ ...window.COMIC_PANEL, display: 'flex', flexDirection: 'column' }}>
          <div style={{ position: 'relative', flex: 1, borderBottom: `7px solid ${CK.ink}` }}><BoltScene wearing={student.wearing} /></div>
          <Steps student={student} />
          <div style={{ padding: '18px 22px 22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><Stars n={stars} size={34} /><Btn bg={CK.yellow} h={62} size={21} pad={20} disabled={busy} onClick={onShop}>Star shop</Btn></div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <button type="button" disabled={busy} autoFocus onClick={() => onPlay(student)} style={{ position: 'relative', height: 182, border: `7px solid ${CK.ink}`, background: theme.main, overflow: 'hidden', padding: 0 }}>
            <Dots color={theme.mainDot} size={22} />
            <Pic name={theme.guests[0][0]} w={132} style={{ position: 'absolute', left: 26, top: 24 }} /><Pic name={theme.guests[1][0]} w={132} style={{ position: 'absolute', right: 26, top: 24 }} />
            <span style={{ position: 'relative', display: 'block', color: '#fff' }}><span style={{ display: 'block', fontWeight: 800, fontSize: 46, lineHeight: 1.15 }}>Start a round</span><span style={{ display: 'block', fontWeight: 700, fontSize: 21, marginTop: 8 }}>{settings.length} questions: {GAME_NAMES[settings.mode]}</span></span>
          </button>
          <div role="group" aria-label="Words" style={{ display: 'flex', gap: 22 }}>{[...games.slice(0, 2), lessons].map(tile)}</div>
          <div role="group" aria-label="Math" style={{ display: 'flex', gap: 22 }}>{games.slice(2).map(tile)}</div>
        </div>
      </div>
    </window.ComicPage>
  );
}

Object.assign(window, { PlayScreen, BoltScene, GAME_NAMES });
