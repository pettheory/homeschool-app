/* lesson.jsx — the page of spelling lessons, and a lesson. A lesson is a few short pages: a word or
   two with the letters that matter coloured in, and Bolt explaining. Nothing in it is marked. The
   pages turn by themselves once he has finished. What is taught is in src/lib/lessons.js.
   Exports LessonsScreen, LessonScreen and LetterRow. */
import React from 'react';

// A word in boxes, with some of its letters coloured in and named. `marks`: [{ from, n, vowel, tag }],
// from src/lib/lessons.js. `gap`: { before, after }, when the letters between them are still a question.
// `room`: how wide it may get, so a long word gets smaller boxes.
function LetterRow({ word = '', marks = [], gap, b: most = 74, room = 1100 }) {
  const { CK } = window, space = 8, letters = gap ? [...gap.before, '?', ...gap.after] : [...word];
  const b = Math.min(most, Math.floor((room + space) / letters.length) - space), size = Math.max(17, Math.round(b * .27));
  // Two names side by side can be too wide for their boxes. Then the second goes a line lower.
  let edge = -Infinity;
  const tags = (gap ? [] : marks).filter((m) => m.tag).map((m) => {
    const x = (m.from + m.n / 2) * (b + space) - space / 2, half = m.tag.length * size * .28 + 4, low = x - half < edge;
    edge = x + half;
    return { ...m, x, low };
  });
  return (
    <div role="img" aria-label={gap ? `${gap.before} blank ${gap.after}` : word} style={{ position: 'relative', display: 'flex', gap: space, paddingBottom: gap ? 0 : size + 24 + (tags.some((t) => t.low) ? size + 4 : 0) }}>
      {letters.map((l, i) => {
        const mark = !gap && marks.find((m) => i >= m.from && i < m.from + m.n), here = gap && i === gap.before.length;
        return <span key={i} style={{ width: b, height: b * 1.12, display: 'grid', placeItems: 'center', border: `6px ${here ? 'dashed' : 'solid'} ${CK.ink}`, background: here || (mark && !mark.vowel) ? '#8cc8ff' : mark ? CK.yellow : CK.paper, font: `700 ${Math.round(b * .64)}px/1 ${CK.letters}` }}>{l}</span>;
      })}
      {tags.map((t) => <span key={t.from} style={{ position: 'absolute', top: b * 1.12 + 6 + (t.low ? size + 4 : 0), left: t.x, transform: 'translateX(-50%)', fontWeight: 700, fontSize: size, whiteSpace: 'nowrap' }}>{t.tag}</span>)}
    </div>
  );
}

// `inRound`: opened from a question, which is waiting underneath. Reaching the last page is taking the lesson.
const PAGE = 10000; // ms a page stays once Bolt has finished, so it can sink in
function LessonScreen({ lesson, inRound, onPage, onTaken, onClose, onExercise }) {
  const { CK, Bolt, Btn, Icon, Part, Art, NextBtn, SoundButton } = window;
  const [at, setAt] = React.useState(0);
  const live = window.useLiveOn(), sound = window.useSound(), { pages } = lesson, page = pages[at], end = at === pages.length - 1;
  const say = () => window.ttsSay(page.says);
  const now = React.useRef({}).current;
  React.useEffect(() => { say(); onPage?.(at); if (end && !now.taken) { now.taken = true; onTaken?.(); } }, [at]);
  now.close = onClose;
  React.useEffect(() => {
    const key = (e) => { if (e.key === 'Escape') now.close(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  const turn = (to) => setAt((i) => Math.max(0, Math.min(pages.length - 1, i + to)));
  window.usePage({
    title: `lesson: ${lesson.name}`,
    parts: [
      { id: 'examples', about: 'Here are the words we’re talking about. Tap one to hear it.' },
      { id: 'hear', about: 'Tap here and I’ll say it again.' },
      { id: 'pages', about: 'The pages turn by themselves. You can go back, or go on now.' },
      { id: 'bolt', about: 'That’s me!', tour: false },
    ],
    state: () => ({ page: at + 1, pages: pages.length, words: page.words.map((w) => w.word), bolt_said: page.says }),
    actions: {
      hear_word: () => { if (!live) say(); return { bolt_said: page.says }; },
      turn_page: ({ to }) => { if (to === 'back' ? !at : end) throw new Error(`This is the ${end ? 'last' : 'first'} page.`); turn(to === 'back' ? -1 : 1); },
      close_lesson: onClose,
      ...(inRound ? {} : { start_exercise: () => onExercise(lesson.id) }),
    },
  });
  const big = page.words.length === 1;
  return (
    <window.ComicPage>
      <div role={inRound ? 'dialog' : undefined} aria-label={lesson.name} style={{ position: 'absolute', inset: 0, padding: '26px 38px', display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, height: 76, flex: 'none' }}>
          <h1 style={{ fontWeight: 800, fontSize: 36, lineHeight: 1.1 }}>{lesson.name}</h1>
          <div role="img" aria-label={`Page ${at + 1} of ${pages.length}`} style={{ display: 'flex', gap: 8 }}>{pages.map((_, i) => <span key={i} style={{ width: 30, height: 18, border: `4px solid ${CK.ink}`, background: i === at ? CK.yellow : i < at ? '#a8e6b8' : CK.paper }} />)}</div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 14 }}><SoundButton /><Btn h={56} pad={0} aria-label={inRound ? 'Back to my word' : 'Leave the lesson'} tool="close_lesson" onClick={onClose}><Icon name="close" /></Btn></div>
        </div>
        <Part id="examples" style={{ ...window.COMIC_PANEL, flex: 1, minHeight: 0, display: 'flex', background: CK.sky }}>
          {page.words.map((w, i) => (
            <button type="button" key={`${at} ${w.word}`} data-tool="hear_word" onClick={() => window.ttsSay(`${w.word}.`, { speed: 0.9 })} aria-label={`Hear ${w.word}`}
              style={{ flex: 1, minWidth: 0, border: 0, borderLeft: i ? `7px solid ${CK.ink}` : 0, background: w.side ? '#fff0c9' : '#dff0ff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 22, padding: 0 }}>
              <Art word={w} size={big ? 170 : 150} />
              <LetterRow word={w.word} marks={w.marks} b={big ? 104 : 74} room={big ? 1120 : 550} />
            </button>
          ))}
        </Part>
        <div style={{ display: 'flex', alignItems: 'center', gap: 22, height: 178, flex: 'none' }}>
          <Part id="bolt"><Bolt size={134} mood={end ? 'cheer' : 'happy'} /></Part>
          <div aria-live="polite" style={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: 27, lineHeight: 1.35 }}>{window.LESSONS.shown(page.says)}</div>
          <Part id="hear"><Btn bg={CK.blue} h={62} pad={0} tool="hear_word" aria-label="Hear it again" onClick={say}><Icon name="hear" /></Btn></Part>
          <Part id="pages" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {at > 0 && <Btn h={62} size={20} pad={18} tool="turn_page" onClick={() => turn(-1)}>Back</Btn>}
            {!end ? <NextBtn key={at} first after wait={PAGE + (sound ? 0 : page.says.split(' ').length * 400)} tool="turn_page" onNext={() => turn(1)} />
              : inRound ? <Btn main h={92} size={24} tool="close_lesson" data-first="" autoFocus onClick={onClose}>Back to my word</Btn>
                : <Btn main h={92} size={24} tool="start_exercise" data-first="" autoFocus onClick={() => onExercise(lesson.id)}>Try the exercise</Btn>}
          </Part>
        </div>
      </div>
    </window.ComicPage>
  );
}

// ── The lessons for one level at a time, each with its exercise beside it ───
const day = (ms) => new Date(ms).toLocaleDateString([], { month: 'short', day: 'numeric' });
const When = ({ at }) => at && <p style={{ fontSize: 16, marginTop: 8, marginBottom: -8 }}>Done {day(at)}</p>;
// `next`: the id of the lesson worth trying next. `from`: the level to open at.
function LessonsScreen({ progress, next, from, busy, error, onLesson, onExercise, onBack }) {
  const { CK, Btn, Part, Art, Dots, Notice, PageHead, Segmented } = window, { all, find } = window.LESSONS, backdrop = window.useBackdrop();
  const levels = [...new Set(all.map((l) => l.level))].sort(), [level, setLevel] = React.useState(levels.includes(from) ? from : levels[0]);
  const how = (id) => progress.find((p) => p.id === id) || {};
  const known = (id) => { if (!find(id)) throw new Error('There is no lesson like that.'); return id; };
  React.useEffect(() => { window.ttsSay('Pick a lesson, or try an exercise.'); }, []);
  window.usePage({
    title: 'lessons',
    parts: [{ id: 'levels', about: 'Lessons go from level 1 to level 6. Pick a level here.' }, { id: 'lessons', about: 'Each lesson explains one thing about spelling. The exercise next to it is where you try it out.' }],
    state: () => ({ showing_level: level, lessons: all.map((l) => ({ lesson: l.id, level: l.level, name: l.name, about: l.about })) }),
    actions: { show_level: ({ level: n }) => { if (!levels.includes(n)) throw new Error(`There are lessons for levels ${levels.join(', ')}.`); setLevel(n); }, open_lesson: ({ lesson }) => onLesson(known(lesson)), start_exercise: ({ lesson }) => onExercise(known(lesson)), open_page: ({ page }) => { if (page !== 'round_choices') throw new Error('From here you can only go to round_choices.'); onBack(); } },
  });
  return (
    <window.ComicPage style={{ padding: '26px 38px' }}>
      <PageHead title="Lessons" sub="How spelling works, a few minutes at a time."><Btn h={56} size={19} pad={20} tool="open_page" onClick={onBack}>Back</Btn></PageHead>
      <div style={{ marginTop: 14 }}><Notice>{error}</Notice></div>
      {levels.length > 1 && <Part id="levels" style={{ marginTop: 10 }}><Segmented fill tool="show_level" label="Level" size={20} h={54} value={level} onChange={setLevel} options={levels.map((n) => ({ value: n, label: `Level ${n}` }))} /></Part>}
      <Part id="lessons" style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 18 }}>
        {all.filter((l) => l.level === level).map((l, i) => {
          const { taken, practised, suggested } = how(l.id);
          return (
            <section key={l.id} aria-label={l.name} style={{ ...window.COMIC_PANEL, display: 'flex', height: 164 }}>
              <div aria-hidden="true" style={{ position: 'relative', width: 260, flex: 'none', borderRight: `7px solid ${CK.ink}`, background: backdrop.bg, overflow: 'hidden' }}><Dots color={backdrop.dot} /><div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>{l.art.map((w) => <Art key={w} word={window.WORDS.find(w)} size={104} />)}</div></div>
              <div style={{ flex: 1, minWidth: 0, padding: '0 26px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}><h2 style={{ fontWeight: 800, fontSize: 29, lineHeight: 1.15 }}>{l.name}</h2>{(suggested || l.id === next) && <span style={{ flex: 'none', background: CK.yellow, border: `4px solid ${CK.ink}`, padding: '3px 12px', fontWeight: 700, fontSize: 17 }}>Good one to try</span>}</div>
                <p style={{ fontSize: 21, lineHeight: 1.35 }}>{l.about}</p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 20, paddingRight: 28, textAlign: 'center' }}>
                <div><Btn main h={78} size={23} tool="open_lesson" data-first={i ? undefined : ''} disabled={busy} onClick={() => onLesson(l.id)}>Lesson</Btn><When at={taken} /></div>
                <div><Btn h={78} size={23} bg={CK.yellow} tool="start_exercise" disabled={busy} onClick={() => onExercise(l.id)}>Exercise</Btn><When at={practised} /></div>
              </div>
            </section>
          );
        })}
      </Part>
    </window.ComicPage>
  );
}

Object.assign(window, { LessonsScreen, LessonScreen, LetterRow });
