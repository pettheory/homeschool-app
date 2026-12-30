/* records.jsx — a student's record for grown-ups: days, time and progress, to look back on
   or keep as a file. Nothing here goes to an AI. Exports RecordsScreen. */
import React from 'react';

const longDay = (day) => new Date(`${day}T12:00`).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function saveFile(name, text) {
  const url = URL.createObjectURL(new Blob(['\ufeff', text], { type: 'text/csv;charset=utf-8' })); // the mark makes Excel read accents
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function RecordsScreen({ student, onBack }) {
  const S = window.Students, R = window.Records, { CK, Btn, Segmented, Notice, PageHead } = window;
  const [data, setData] = React.useState(null);
  const [error, setError] = React.useState('');
  const [range, setRange] = React.useState('month');
  React.useEffect(() => {
    Promise.all([S.api.attempts(student.id), S.api.time(student.id), S.api.lessons(student.id)]).then(([attempts, time, lessons]) => setData({ attempts, time, lessons }), (e) => setError(`Couldn’t load the record. ${e.message}`));
  }, [student.id]);
  window.usePage({ title: 'records' }); // no name here: this title can reach an AI

  const from = R.startOf(range, Date.now());
  const all = React.useMemo(() => (data ? R.days(data) : []), [data]);
  const rows = all.filter((r) => r.day >= from), sum = R.totals(rows);
  const file = (kind) => `word-lab-${student.name.replace(/[^\p{L}\p{N}]+/gu, '-')}-${kind}-${R.dayOf(Date.now())}.csv`;
  const tiles = [
    [count(sum.days, 'day'), 'practised'],
    [R.spell(sum.seconds), sum.seconds ? `${[['reading', sum.reading], ['spelling', sum.spelling], ['math', sum.math]].filter(([, n]) => n).map(([k, n]) => `${k} ${R.spell(n)}`).join(', ')}` : 'no time saved'],
    [count(sum.answers, 'question'), sum.answers ? `${Math.round((sum.firstTry / sum.answers) * 100)}% right first time` : 'answered'],
    [count(sum.learned, 'thing'), 'newly learned'],
  ];
  const th = { textAlign: 'left', fontWeight: 700, fontSize: 16, padding: '12px 14px', position: 'sticky', top: 0, background: CK.yellow, borderBottom: `5px solid ${CK.ink}` };
  const td = { padding: '11px 14px', fontSize: 17, lineHeight: 1.35, verticalAlign: 'top', borderTop: `2px solid ${CK.ink}`, fontVariantNumeric: 'tabular-nums' };
  return (
    <window.ComicPage style={{ padding: '26px 38px' }}>
      <PageHead title={`${student.name}’s record`} sub="Kept on this computer only."><Btn h={56} size={19} pad={20} onClick={onBack}>Back</Btn></PageHead>
      <div style={{ marginTop: 14 }}><Notice>{error}</Notice></div>
      {data && (<>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 14 }}>
          <Segmented label="Which days" size={17} h={46} value={range} onChange={setRange} options={R.RANGES} />
          <span style={{ marginLeft: 'auto', fontSize: 17, fontWeight: 700 }}>Save as a spreadsheet:</span>
          <Btn h={50} size={17} pad={16} disabled={!rows.length} onClick={() => saveFile(file('days'), R.daysFile(student.name, rows))}>Day by day</Btn>
          <Btn h={50} size={17} pad={16} disabled={!sum.answers} onClick={() => saveFile(file('answers'), R.answersFile(student.name, data.attempts.filter((a) => R.dayOf(a.at) >= from)))}>Every answer</Btn>
        </div>
        <dl style={{ display: 'grid', gridTemplateColumns: '1fr 1.9fr 1.2fr 1fr', gap: 16, margin: '20px 0' }}>
          {tiles.map(([big, small]) => <div key={small} style={{ ...window.COMIC_PANEL, border: `5px solid ${CK.ink}`, padding: '12px 18px' }}><dt style={{ fontWeight: 800, fontSize: 27, lineHeight: 1.2 }}>{big}</dt><dd style={{ margin: '3px 0 0', fontSize: 16 }}>{small}</dd></div>)}
        </dl>
        <div tabIndex={0} role="region" aria-label="Day by day" style={{ ...window.COMIC_PANEL, height: 400, overflowY: 'auto' }}>
          {rows.length ? (
            <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
              <thead><tr>{['Day', 'Time', 'Reading', 'Spelling', 'Math', 'Right first time', 'Newly learned'].map((h) => <th key={h} scope="col" style={th}>{h}</th>)}</tr></thead>
              <tbody>{rows.map((r) => {
                const n = r.answers.reading + r.answers.spelling + r.answers.math;
                const part = (skill) => (r.answers[skill] || r.seconds[skill] ? <>{R.spell(r.seconds[skill])}, {count(r.answers[skill], skill === 'math' ? 'question' : 'word')}{r.levels[skill] ? <span style={{ display: 'block', fontSize: 15, color: CK.soft }}>Level {r.levels[skill]}</span> : null}</> : '–');
                return (
                  <tr key={r.day}>
                    <th scope="row" style={{ ...td, textAlign: 'left', fontWeight: 700, whiteSpace: 'nowrap' }}>{longDay(r.day)}</th>
                    <td style={{ ...td, fontWeight: 700, whiteSpace: 'nowrap' }}>{R.spell(r.seconds.reading + r.seconds.spelling + r.seconds.math)}</td>
                    <td style={td}>{part('reading')}</td><td style={td}>{part('spelling')}{(r.lessons.length > 0 || r.sorted > 0) && <span style={{ display: 'block', fontSize: 15, color: CK.soft }}>{[r.lessons.length && `Lesson: ${r.lessons.join(', ')}`, r.sorted && `${count(r.sorted, 'word')} sorted`].filter(Boolean).join('. ')}</span>}</td><td style={td}>{part('math')}</td>
                    <td style={td}>{n ? `${r.firstTry} of ${n}` : '–'}</td>
                    <td style={{ ...td, fontFamily: CK.letters }}>{r.learned.map((l) => S.label(l.skill, l.word)).join(', ') || '–'}</td>
                  </tr>
                );
              })}</tbody>
            </table>
          ) : <p style={{ fontSize: 19, padding: '20px 22px' }}>{all.length ? 'Nothing in this stretch. Try a longer one.' : 'Nothing yet. Play a round and it will show up here.'}</p>}
        </div>
        <p style={{ fontSize: 16, lineHeight: 1.4, marginTop: 12 }}>Time counts only while a round or a lesson is on screen and something is happening. It stops after a quiet minute.</p>
      </>)}
    </window.ComicPage>
  );
}

Object.assign(window, { RecordsScreen });
