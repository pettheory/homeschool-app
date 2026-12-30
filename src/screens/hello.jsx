/* hello.jsx — the first time a child opens Word Lab from FamilyOS: which player are they? A
   grown-up picks one who is here already, so stars and progress carry on, or starts a new one.
   Asked once. Everything can be chosen with a TV remote. */
import React from 'react';

function HelloScreen({ info, error, busy, onRetry, onChoose, onLeave }) {
  const { CK, Btn, LinkBtn, Notice, PageHead } = window, S = window.Students;
  const [fresh, setFresh] = React.useState(false);
  window.usePage({ title: 'home' }); // no live conversation here, and nothing about the students
  const card = { height: 250, width: 230, border: `7px solid ${CK.ink}`, background: CK.paper, fontWeight: 800, fontSize: 25, padding: 12, overflow: 'hidden', textOverflow: 'ellipsis' };
  const face = { display: 'block', fontSize: 84, lineHeight: 1.3 };
  const canStart = info?.name && info.room;
  return (
    <window.ComicPage style={{ padding: '30px 38px', display: 'flex', flexDirection: 'column' }}>
      <PageHead title={info?.name ? `Hi, ${info.name}!` : 'Hi!'}><Btn h={56} size={19} pad={20} onClick={onLeave}>Back to my page</Btn></PageHead>
      <div style={{ marginTop: 14 }}><Notice action={<Btn h={50} size={18} onClick={onRetry}>Try again</Btn>}>{error}</Notice></div>
      {info && !fresh && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 26 }}>
          <div><h2 style={{ fontWeight: 800, fontSize: 32 }}>{info.choices.length ? 'Which player is this?' : 'You’re new here'}</h2>
            <p style={{ fontSize: 21, marginTop: 8, lineHeight: 1.45 }}>Ask a grown-up to choose. {info.choices.length ? 'Stars and progress carry on from there. ' : ''}You’ll only be asked once.</p></div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 22 }}>
            {info.choices.map((s, i) => <button type="button" key={s.id} data-first={i === 0 ? '' : undefined} disabled={busy} onClick={() => onChoose({ student: s.id })} style={card}><span aria-hidden="true" style={face}>{s.avatar}</span>{s.name}</button>)}
            {canStart && <button type="button" data-first={info.choices.length ? undefined : ''} disabled={busy} onClick={() => setFresh(true)} style={{ ...card, borderStyle: 'dashed' }}><span aria-hidden="true" style={{ ...face, fontWeight: 400 }}>+</span>Start new</button>}
          </div>
          {!canStart && <p style={{ fontSize: 19, lineHeight: 1.45 }}>{info.name ? `Word Lab has room for ${S.MAX_STUDENTS} players. To add another, remove one on the computer; their progress is kept.` : 'FamilyOS didn’t say who this is, so a new player can’t be started right now.'}</p>}
        </div>
      )}
      {info && fresh && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 26 }}>
          <div><h2 style={{ fontWeight: 800, fontSize: 32 }}>How old is {info.name}?</h2><p style={{ fontSize: 21, marginTop: 8 }}>This picks the first levels. A grown-up can change them on the computer.</p></div>
          <div role="group" aria-label="Age" style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
            {[5, 6, 7, 8, 9, 10, 11, 12].map((age, i) => <Btn key={age} data-first={i === 0 ? '' : undefined} h={92} size={36} pad={30} disabled={busy} onClick={() => onChoose({ age, levels: S.suggestLevels(age), settings: { book: window.BOOKS.guess(age) } })}>{age}</Btn>)}
          </div>
          <div><LinkBtn onClick={() => setFresh(false)}>Go back</LinkBtn></div>
        </div>
      )}
      {!info && !error && <p style={{ fontSize: 22, marginTop: 40 }}>Finding your games…</p>}
    </window.ComicPage>
  );
}

Object.assign(window, { HelloScreen });
