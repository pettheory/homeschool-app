/* students.jsx — who's playing (up to four), add/edit a student, and the progress view.
   Names stay on this screen: never pass one to Bolt's voice or a live conversation, which
   are cloud services. */
import React from 'react';

const SKILL_LABEL = { reading: 'Reading', spelling: 'Spelling', math: 'Math' };
const COLOURS = ['#ffd400', '#7cc4ff', '#8fdca6', '#ffb3ae']; // one per seat

// ── Who's playing? ──────────────────────────────────────────────────────────
function StudentsScreen({ students, error, busy, onRetry, onPlay, onAdd, onEdit, onProgress, onGuest, onCards }) {
  const { CK, Btn, LinkBtn, Notice, PageHead, Stars, Dots } = window;
  const seats = window.Students.MAX_STUDENTS, voice = window.useVoiceProblem();
  window.usePage({ title: 'home' }); // no live conversation here, and nothing about the students
  return (
    <window.ComicPage style={{ padding: '30px 38px', display: 'flex', flexDirection: 'column' }}>
      <PageHead title="Who’s playing?"><Btn h={56} size={19} pad={20} onClick={onCards}>Word cards</Btn></PageHead>
      <div style={{ marginTop: 14 }}><Notice action={students === null && <Btn h={50} size={18} onClick={onRetry}>Try again</Btn>}>{error || (voice && `Bolt is using this computer’s own voice for now. ${voice}`)}</Notice></div>
      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: `repeat(${seats}, minmax(0, 1fr))`, gap: 22, alignItems: 'center' }}>
        {students && Array.from({ length: Math.max(seats, students.length) }, (_, i) => {
          const s = students[i];
          if (!s) {
            return (
              <button type="button" key={i} onClick={onAdd} style={{ height: 470, border: `7px dashed ${CK.ink}`, background: CK.paper, fontWeight: 700, fontSize: 22 }}>
                <span aria-hidden="true" style={{ display: 'block', fontSize: 64, lineHeight: 1.1, fontWeight: 400 }}>+</span>Add a student
              </button>
            );
          }
          return (
            <div key={s.id} style={{ ...window.COMIC_PANEL, height: 470, display: 'flex', flexDirection: 'column' }}>
              <button type="button" data-first={i === 0 ? '' : undefined} disabled={busy} onClick={() => onPlay(s)} aria-label={`Play as ${s.name}`} style={{ flex: 1, border: 0, padding: 0, background: 'transparent', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
                <span style={{ position: 'relative', flex: 1, width: '100%', display: 'grid', placeItems: 'center', background: COLOURS[i % COLOURS.length], borderBottom: `7px solid ${CK.ink}`, overflow: 'hidden' }}><Dots color="rgba(255,255,255,.35)" size={22} /><span style={{ fontSize: 124, lineHeight: 1, position: 'relative' }}>{s.avatar}</span></span>
                <span style={{ width: '100%', padding: '16px 14px 10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontWeight: 800, fontSize: 30, lineHeight: 1.15, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</span>
                  {s.score && <span style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 19, fontWeight: 700 }}><Stars n={s.score.stars - s.spent} size={22} />{s.score.words.length} {s.score.words.length === 1 ? 'word' : 'words'}</span>}
                </span>
              </button>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, paddingBottom: 8 }}>
                <LinkBtn onClick={() => onProgress(s)} aria-label={`${s.name}’s progress`}>Progress</LinkBtn>
                <LinkBtn onClick={() => onEdit(s)} aria-label={`Edit ${s.name}`}>Edit</LinkBtn>
              </div>
            </div>
          );
        })}
        {students === null && !error && <p style={{ gridColumn: '1 / -1', textAlign: 'center', fontSize: 22 }}>Finding everyone…</p>}
      </div>
      <div style={{ textAlign: 'center' }}><LinkBtn onClick={onGuest}>Try it as a guest</LinkBtn></div>
    </window.ComicPage>
  );
}

// ── Add / edit ──────────────────────────────────────────────────────────────
function LevelPicker({ skill, value, onChange }) {
  const S = window.Students, level = S.bank(skill).level(value);
  const some = skill === 'math' ? ['tray', 'frog', 'shop'].map((g) => level.words.find((w) => w.game === g)) : level.words.slice(0, 4);
  return (
    <window.Field label={`${SKILL_LABEL[skill]} level`} hint={<><b>{level.name}</b>, about age {level.ages}: {some.map((w) => w.label || w.word).join(', ')}</>} style={{ marginBottom: 14 }}>
      <window.Segmented label={`${SKILL_LABEL[skill]} level`} h={46} size={20} value={value} onChange={onChange} options={S.bank(skill).levels.map((l) => ({ value: l.level, label: String(l.level) }))} />
    </window.Field>
  );
}

// Whether FamilyOS is told when this student reaches something, and what it has been told so far.
function MilestoneSwitch({ student, value, onChange }) {
  const [reached, setReached] = React.useState([]);
  React.useEffect(() => { window.Students.api.milestones(student.id).then(setReached, () => {}); }, [student.id]); // the switch works without it
  const day = (ms) => new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const sent = reached.filter((m) => m.sent).reverse(), waiting = reached.length - sent.length;
  const said = [
    sent.length > 0 && `Sent: ${sent.slice(0, 2).map((m) => `${m.title} (${day(m.at)})`).join(', ')}${sent.length > 2 ? `, and ${sent.length - 2} more` : ''}.`,
    waiting > 0 && (value ? `${waiting} waiting to be sent.` : `Turning this on also sends ${waiting} from before.`),
  ].filter(Boolean).join(' ');
  return <window.Toggle label={`Tell FamilyOS about ${student.familyId}’s milestones`} value={value} onChange={onChange} hint={sent.length ? said : `Most of a level learned, or practice on 4 days in a week. No name or answers. ${said}`} />; // two lines at most: there’s no room for a third
}

function StudentForm({ student, onSaved, onArchived, onCancel }) {
  const S = window.Students, { CK, Btn, LinkBtn, Field, Segmented, Notice, PageHead } = window;
  const [form, setForm] = React.useState(() => student
    ? { name: student.name, age: student.age == null ? '' : String(student.age), avatar: student.avatar, levels: student.levels, settings: student.settings }
    : { name: '', age: '', avatar: S.AVATARS[0], levels: S.suggestLevels(null), settings: { mode: 'all', length: 6, sensitivity: 'forgiving', phoneticCoach: true } });
  const [levelsTouched, setLevelsTouched] = React.useState(!!student);
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setting = (k, v) => setForm((f) => ({ ...f, settings: { ...f.settings, [k]: v } }));
  const setLevel = (skill, v) => { setLevelsTouched(true); setForm((f) => ({ ...f, levels: { ...f.levels, [skill]: v } })); };
  const setAge = (age) => { set({ age, ...(levelsTouched ? {} : { levels: S.suggestLevels(Number(age)) }) }); if (!levelsTouched) setting('book', window.BOOKS.guess(Number(age))); };
  window.usePage({ title: 'student details' });

  async function attempt(fn) {
    setBusy(true); setError('');
    try { await fn(); } catch (e) { setError(e.message); setBusy(false); }
  }
  const save = (e) => {
    e.preventDefault();
    attempt(async () => {
      const body = { ...form, age: form.age === '' ? null : Number(form.age) };
      onSaved(student ? await S.api.update(student.id, body) : await S.api.create(body));
    });
  };
  const books = window.BOOKS.all;
  const input = { fontFamily: CK.head, fontWeight: 700, fontSize: 21, border: `5px solid ${CK.ink}`, padding: '9px 14px', width: '100%', height: 54 };
  const panel = { ...window.COMIC_PANEL, padding: '20px 24px' };

  return (
    <window.ComicPage style={{ padding: '26px 38px' }}>
      <PageHead title={student ? `Edit ${student.name}` : 'Add a student'} sub="Saved on this computer only."><Btn h={56} size={19} pad={20} onClick={onCancel}>Cancel</Btn></PageHead>
      <form onSubmit={save}>
        <div style={{ marginTop: 14 }}><Notice>{error}</Notice></div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.12fr', gap: 26, marginTop: 14, height: 540 }}>
          <div style={panel}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: 18 }}>
              <Field label="Name"><input style={input} value={form.name} maxLength={24} autoFocus={!student} aria-label="Name" onChange={(e) => set({ name: e.target.value })} /></Field>
              <Field label="Age"><input style={input} type="number" min="3" max="18" value={form.age} aria-label="Age" onChange={(e) => setAge(e.target.value)} /></Field>
            </div>
            <Field label="Picture">
              <div role="group" aria-label="Picture" style={{ display: 'grid', gridTemplateColumns: `repeat(${books.length ? 6 : 4}, 1fr)`, gap: 10 }}>
                {S.AVATARS.map((a) => <button type="button" key={a} aria-pressed={form.avatar === a} aria-label={`Picture ${a}`} onClick={() => set({ avatar: a })} style={{ fontSize: 38, lineHeight: 1, height: 62, border: `5px solid ${form.avatar === a ? CK.ink : '#cfcfcf'}`, background: form.avatar === a ? CK.yellow : CK.paper }}>{a}</button>)}
              </div>
            </Field>
            <div style={{ display: 'flex', gap: 26 }}>
              <Field label="Forgiveness when reading" style={{ marginBottom: 14 }}><Segmented label="Forgiveness when reading" h={46} size={17} value={form.settings.sensitivity} onChange={(v) => setting('sensitivity', v)} options={[{ value: 'forgiving', label: 'Most' }, { value: 'balanced', label: 'Balanced' }, { value: 'strict', label: 'Strict' }]} /></Field>
              <Field label={`Questions: ${form.settings.length}`} style={{ marginBottom: 14, flex: 1 }}><input type="range" min="3" max="12" value={form.settings.length} aria-label="Round length" onChange={(e) => setting('length', +e.target.value)} style={{ width: '100%', marginTop: 16, accentColor: CK.ink }} /></Field>
            </div>
            {books.length > 0 && <Field label="School book" style={{ marginBottom: 0 }}>
              <select aria-label="School book" value={form.settings.book || ''} onChange={(e) => { setLevelsTouched(true); setting('book', e.target.value); }} style={{ ...input, height: 46, fontSize: 18, padding: '4px 10px' }}>
                <option value="">None. Use Word Lab’s own words</option>
                {books.map((b) => <optgroup key={b.id} label={b.name}>{b.units.map((u, i) => <option key={i} value={`${b.id}:${i + 1}`}>{b.name}, {u.name.toLowerCase()} ({u.words.length} words)</option>)}</optgroup>)}
              </select>
            </Field>}
          </div>
          <div style={panel}>
            <LevelPicker skill="reading" value={form.levels.reading} onChange={(v) => setLevel('reading', v)} />
            <LevelPicker skill="spelling" value={form.levels.spelling} onChange={(v) => setLevel('spelling', v)} />
            <LevelPicker skill="math" value={form.levels.math} onChange={(v) => setLevel('math', v)} />
            <Field label="A usual round" style={{ marginBottom: 0 }}><Segmented label="A usual round" h={46} size={17} value={form.settings.mode} onChange={(v) => setting('mode', v)} options={[{ value: 'all', label: 'Everything' }, { value: 'mixed', label: 'Words' }, { value: 'reading', label: 'Read' }, { value: 'spelling', label: 'Spell' }, { value: 'math', label: 'Math' }]} /></Field>
          </div>
        </div>
        <div style={{ marginTop: 22, display: 'flex', alignItems: 'center', gap: 16 }}>
          <Btn type="submit" bg={CK.red} fg="#fff" h={74} size={25} pad={34} disabled={busy || !form.name.trim()}>{student ? 'Save changes' : 'Add student'}</Btn>
          {student?.familyId && !confirming && <div style={{ flex: 1, minWidth: 0 }}>
            <MilestoneSwitch student={student} value={!!form.settings.milestones} onChange={(v) => setting('milestones', v)} />
            <p style={{ fontSize: 16, margin: '4px 0 0 74px' }}>Opens from {student.familyId}’s page in FamilyOS. <LinkBtn size={16} disabled={busy} onClick={() => attempt(async () => onSaved(await S.api.update(student.id, { familyId: null })))}>Disconnect</LinkBtn></p>
          </div>}
          {student && (confirming ? (
            <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 14 }}>
              <p style={{ width: 400, fontSize: 17, lineHeight: 1.4 }}>Remove {student.name}? Their progress is kept in a folder on this computer.</p>
              <Btn bg={CK.red} fg="#fff" h={48} size={18} pad={18} disabled={busy} onClick={() => attempt(async () => { await S.api.archive(student.id); onArchived(); })}>Remove</Btn>
              <Btn h={48} size={18} pad={18} onClick={() => setConfirming(false)}>Keep</Btn>
            </div>
          ) : <LinkBtn size={18} style={{ marginLeft: 'auto' }} onClick={() => setConfirming(true)}>Remove this student</LinkBtn>)}
        </div>
      </form>
    </window.ComicPage>
  );
}

// ── Progress ────────────────────────────────────────────────────────────────
function SkillProgress({ skill, sum, busy, lesson, book, onLevelUp }) {
  const { CK, Btn } = window, level = window.Students.bank(skill).level(sum.level), [one, many] = skill === 'math' ? ['question', 'questions'] : ['word', 'words'];
  return (
    <div style={{ ...window.COMIC_PANEL, padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 8, minHeight: 0, overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}><h2 style={{ fontWeight: 800, fontSize: 25 }}>{SKILL_LABEL[skill]}</h2><span style={{ fontSize: 17 }}>Level {sum.level}, {level.name}</span></div>
      {sum.attempts === 0 ? <p style={{ fontSize: 18, lineHeight: 1.4 }}>Nothing yet. Play a round and it will show up here.</p> : (<>
        <div>
          <div role="img" aria-label={`${sum.learned} of ${sum.total} ${many} learned`} style={{ height: 24, border: `5px solid ${CK.ink}` }}><div style={{ width: `${(sum.learned / sum.total) * 100}%`, height: '100%', background: CK.green }} /></div>
          <p style={{ fontSize: 17, marginTop: 7 }}><b>{sum.learned} of {sum.total}</b> {many} learned at this level, {sum.started} started</p>
        </div>
        {book && <p style={{ fontSize: 17, lineHeight: 1.4 }}>School book: <b>{sum.book.learned} of {sum.book.total}</b> learned</p>}
        <p style={{ fontSize: 17, lineHeight: 1.4 }}>{sum.firstTry == null ? '' : <><b>{sum.firstTry}%</b> right first time lately. </>}{sum.due ? <><b>{sum.due}</b> {sum.due === 1 ? `${one} is` : `${many} are`} ready to review.</> : 'Nothing to review right now.'}</p>
        {sum.trouble.length > 0 && <p style={{ fontSize: 17, lineHeight: 1.45 }}>Needs more practice: <span style={{ font: `700 19px/1.45 ${CK.letters}` }}>{sum.trouble.slice(0, 4).map((t) => window.Students.label(skill, t.word)).join(', ')}</span></p>}
        {lesson && <p style={{ fontSize: 17, lineHeight: 1.4 }}>The lesson <b>“{lesson.name}”</b> could help.</p>}
      </>)}
      {sum.readyForNext && <div style={{ marginTop: 'auto' }}><Btn bg={CK.yellow} h={48} size={18} pad={18} disabled={busy} onClick={onLevelUp}>Move to level {sum.level + 1}</Btn></div>}
    </div>
  );
}

function ProgressScreen({ student, onChanged, onPlay, onRecords, onBack }) {
  const S = window.Students, { CK, Btn, Notice, Stars, WordPanel } = window;
  const [attempts, setAttempts] = React.useState(null);
  const [lesson, setLesson] = React.useState(null);
  const [spent, setSpent] = React.useState(0);
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => { Promise.all([S.api.attempts(student.id), S.api.purchases(student.id), S.api.lessons(student.id)]).then(([a, p, done]) => { setSpent(S.spent(p)); setLesson(window.LESSONS.suggested({ attempts: a, done })); setAttempts(a); }, (e) => setError(e.message)); }, [student.id]);
  window.usePage({ title: 'progress' });
  const levelUp = async (skill) => {
    setBusy(true); setError('');
    try { onChanged({ ...student, ...await S.api.update(student.id, { levels: { [skill]: student.levels[skill] + 1 } }) }); } catch (e) { setError(e.message); }
    setBusy(false);
  };
  const now = Date.now(), score = attempts && S.score(attempts), book = window.BOOKS.find(student.settings.book);
  const words = score ? [...score.words].reverse().map(window.WORDS.find).filter(Boolean) : [];
  return (
    <window.ComicPage style={{ padding: '26px 38px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 20, height: 84 }}>
        <span style={{ fontSize: 68, lineHeight: 1 }}>{student.avatar}</span>
        <h1 style={{ fontWeight: 800, fontSize: 38 }}>{student.name}</h1>
        {score && <><Stars n={score.stars - spent} size={36} />{spent > 0 && <span style={{ fontSize: 18 }}>{score.stars} earned in all</span>}</>}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 16 }}><Btn bg={CK.red} fg="#fff" h={56} size={20} pad={22} onClick={() => onPlay(student)}>Play a round</Btn><Btn bg={CK.yellow} h={56} size={19} pad={20} onClick={onRecords}>Time and records</Btn><Btn h={56} size={19} pad={20} onClick={onBack}>Back</Btn></div>
      </div>
      <div style={{ marginTop: 14 }}><Notice>{error}</Notice></div>
      {attempts && (
        <div style={{ display: 'grid', gridTemplateRows: `${book ? 338 : 292}px 1fr`, gap: 20, marginTop: 14, height: 626 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 20, minHeight: 0 }}>
            {S.SKILLS.map((skill) => <SkillProgress key={skill} skill={skill} busy={busy} lesson={skill === 'spelling' ? lesson : null} book={skill === 'math' ? null : book} sum={S.summarize({ student, attempts, skill, now, book: book?.words })} onLevelUp={() => levelUp(skill)} />)}
          </div>
          <div style={{ ...window.COMIC_PANEL, padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: 14, minHeight: 0 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}><h2 style={{ fontWeight: 800, fontSize: 25 }}>Word collection</h2><span style={{ fontSize: 17 }}>{words.length} so far</span></div>
            <div tabIndex={0} role="region" aria-label="Word collection" style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexWrap: 'wrap', gap: 12, alignContent: 'flex-start' }}>
              {words.map((w) => <WordPanel key={w.word} word={w} w={128} h={104} art={60} />)}
              {!words.length && <p style={{ fontSize: 19 }}>Every word they get joins the collection here.</p>}
            </div>
            <p style={{ fontSize: 16, lineHeight: 1.4 }}>{S.STARS.first} stars for right first time, {S.STARS.helped} with help, and {S.STARS.learned} more once a word or a math question is learned. Each one pays once a day.</p>
          </div>
        </div>
      )}
    </window.ComicPage>
  );
}

Object.assign(window, { STUDENT_COLOURS: COLOURS, StudentsScreen, StudentForm, ProgressScreen });
