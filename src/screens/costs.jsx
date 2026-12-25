/* costs.jsx — OpenAI and Gemini side by side, every conversation, and what the rest of the
   AI use costs. Reads /api/live/report. Two providers and a dozen unlike measures make a
   table, not a chart. Exports CostsScreen. */
import React from 'react';

const secs = (ms) => (ms == null ? '–' : `${(ms / 1000).toFixed(1)} s`);
const money = (n) => (n == null ? '–' : window.usd(n));
const when = (t) => new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const thisMonth = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const BILLERS = { openai: 'OpenAI', gemini: 'Google', elevenlabs: 'ElevenLabs' };

const ROWS = [
  ['Conversations', (p) => p.sessions || '–', (p) => (p.failed ? `${p.failed} ${p.sessions ? 'more ' : ''}didn’t connect` : '')],
  ['Time talking', (p) => (p.sessions ? window.clock(Math.round(p.minutes * 60)) : '–')],
  ['Cost, about', (p) => money(p.usd), (p) => (p.unpriced ? `${p.unpriced} not counted` : '')],
  ['Per minute', (p) => money(p.perMinute)],
  ['Per answer', (p) => money(p.perAnswer)],
  ['Usual wait for an answer', (p) => secs(p.medianWait), (p) => (p.answers ? `${p.answers} timed` : '')],
  ['Slow answers (1 in 20)', (p) => (p.answers >= 20 ? secs(p.slowWait) : '–'), (p) => (p.answers < 20 ? 'needs 20 answers' : '')],
  ['Spoken letters appear after', (p) => secs(p.letterWait), (p) => (p.letterTimes ? `${p.letterTimes} timed, goal 0.5 s` : '')],
  ['Times it misheard you', (p) => (p.sessions ? p.misheard : '–'), (p) => (p.answers ? `in ${p.answers} ${p.answers === 1 ? 'answer' : 'answers'}` : '')],
  ['Page actions that worked', (p) => (p.tools ? `${p.toolsOk} of ${p.tools}` : '–')],
  ['Your ratings', (p) => (p.ratings.good + p.ratings.ok + p.ratings.poor ? `${p.ratings.good} good, ${p.ratings.ok} OK, ${p.ratings.poor} poor` : '–')],
];

function Conversation({ s }) {
  const { CK } = window;
  const line = (e) => ({
    ready: `Connected in ${secs(e.ms)}`, turn: `Answered after ${secs(e.ms)}`, interrupted: 'Interrupted', error: `Problem: ${e.message}`, end: `Ended: ${e.reason}`, rating: `Rated ${e.score}`, misheard: 'You marked this as misheard',
    tool: `${String(e.name).replace(/_/g, ' ')}${e.ok ? '' : `, didn’t work: ${e.problem}`}`, line: `${e.who === 'you' ? 'You' : 'Bolt'}: ${e.text}`,
  })[e.kind];
  const t0 = s.events[0]?.t;
  return (
    <details style={{ borderTop: `3px solid ${CK.ink}` }}>
      <summary style={{ display: 'grid', gridTemplateColumns: '150px 90px 60px 80px 90px 1fr', gap: 10, padding: '10px 4px', fontSize: 16, cursor: 'pointer', alignItems: 'baseline' }}>
        <span>{when(s.at)}</span><b>{window.LIVE_NAMES[s.provider]}</b><span>{window.clock(s.seconds)}</span><span>{s.connected ? money(s.cost.usd) : '–'}</span><span>{s.waits.length} {s.waits.length === 1 ? 'answer' : 'answers'}</span>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.connected ? s.rating || '' : s.errors[0] || 'didn’t connect'}</span>
      </summary>
      <div style={{ padding: '4px 4px 14px', fontSize: 15, lineHeight: 1.5 }}>
        <p>{s.model}{s.helper ? ` with ${s.helper}` : ''}. {s.cost.helper > 0 && `Voice ${money(s.cost.voice)}, page actions ${money(s.cost.helper)}. `}{s.cost.byTime != null && `Counting by minutes of sound instead: ${money(s.cost.byTime)}. `}Price list of {s.rates}.</p>
        <ol style={{ margin: '6px 0 0', padding: 0, listStyle: 'none' }}>{s.events.filter(line).map((e, i) => <li key={i} style={{ display: 'flex', gap: 12 }}><span style={{ flex: 'none', width: 44, color: CK.soft }}>{window.clock(Math.max(0, Math.round((e.t - t0) / 1000)))}</span>{line(e)}</li>)}</ol>
      </div>
    </details>
  );
}

function Billed({ rows, onSaved }) {
  const { CK, Btn } = window;
  const [form, setForm] = React.useState({ provider: 'openai', month: thisMonth(), usd: '' });
  const [error, setError] = React.useState('');
  const box = { fontFamily: CK.head, fontSize: 16, height: 44, border: `4px solid ${CK.ink}`, padding: '0 8px', background: CK.paper };
  const save = async (e) => {
    e.preventDefault(); setError('');
    try {
      const r = await fetch('/api/live/billed', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, usd: Number(form.usd) }) });
      if (!r.ok) throw new Error((await r.json()).error);
      setForm({ ...form, usd: '' }); onSaved();
    } catch (err) { setError(err.message); }
  };
  return (<>
    <p style={{ fontSize: 16, lineHeight: 1.4, marginBottom: 10 }}>Costs here are estimates. Add what a provider really charged to see how close they are.</p>
    {rows.map((b) => <p key={b.provider + b.month} style={{ fontSize: 16, lineHeight: 1.6 }}><b>{BILLERS[b.provider]}, {b.month}:</b> billed {money(b.billed)}, estimated {money(b.estimate)}</p>)}
    <form onSubmit={save} style={{ display: 'flex', gap: 10, marginTop: 10, alignItems: 'center' }}>
      <select aria-label="Provider" style={box} value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })}>{Object.entries(BILLERS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
      <input aria-label="Month" type="month" style={{ ...box, width: 150 }} value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} required />
      <input aria-label="Amount in dollars" type="number" min="0" step="0.01" placeholder="$" style={{ ...box, width: 84 }} value={form.usd} onChange={(e) => setForm({ ...form, usd: e.target.value })} required />
      <Btn type="submit" h={44} size={16} pad={12}>Add</Btn>
    </form>
    {error && <p role="alert" style={{ fontSize: 15, color: CK.red, fontWeight: 700, marginTop: 6 }}>{error}</p>}
  </>);
}

function CostsScreen({ onBack }) {
  const { CK, Btn, PageHead, Notice } = window;
  const [data, setData] = React.useState(null);
  const [error, setError] = React.useState('');
  const load = () => fetch('/api/live/report').then((r) => (r.ok ? r.json() : Promise.reject(new Error(`The server answered ${r.status}`)))).then(setData, (e) => setError(`Couldn’t load the log. ${e.message}`));
  React.useEffect(() => { load(); return window.Live.subscribe(() => { if (!window.Live.on) load(); }); }, []);
  window.usePage({
    title: 'AI costs',
    actions: { open_page: ({ page }) => { if (page !== 'round_choices') throw new Error('From here you can only go to round_choices.'); onBack(); } },
  });
  const panel = { ...window.COMIC_PANEL, padding: '18px 22px' };
  const h2 = { fontWeight: 800, fontSize: 22, marginBottom: 10 };
  return (
    <window.ComicPage style={{ padding: '26px 38px' }}>
      <PageHead title="AI costs" sub={data ? `About ${window.usd(data.today)} today, of a $${data.dailyLimit.toFixed(2)} daily limit.` : ''}><Btn h={56} size={19} pad={20} onClick={onBack}>Back</Btn></PageHead>
      <div style={{ marginTop: 14 }}><Notice>{error}</Notice></div>
      {data && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginTop: 14, height: 630 }}>
          <div style={panel}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 17 }}>
              <thead><tr><td />{data.providers.map((p) => <th key={p.provider} scope="col" style={{ textAlign: 'left', fontWeight: 800, fontSize: 22, padding: '0 0 10px 12px' }}>{window.LIVE_NAMES[p.provider]}</th>)}</tr></thead>
              <tbody>{ROWS.map(([label, value, note]) => (
                <tr key={label} style={{ borderTop: `3px solid ${CK.ink}` }}>
                  <th scope="row" style={{ textAlign: 'left', fontWeight: 400, padding: '7px 0', width: '40%', lineHeight: 1.3 }}>{label}</th>
                  {data.providers.map((p) => <td key={p.provider} style={{ padding: '7px 0 7px 12px', fontWeight: 700, verticalAlign: 'top', fontVariantNumeric: 'tabular-nums' }}>{value(p)}{note && note(p) && <span style={{ display: 'block', fontWeight: 400, fontSize: 15 }}>{note(p)}</span>}</td>)}
                </tr>
              ))}</tbody>
            </table>
          </div>
          <div tabIndex={0} role="region" aria-label="Details" style={{ ...panel, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 26 }}>
            <section><h2 style={h2}>Conversations</h2>
              {data.sessions.length ? data.sessions.slice(0, 50).map((s) => <Conversation key={s.id} s={s} />) : <p style={{ fontSize: 17 }}>None yet. Start one from the panel beside a guest round.</p>}</section>
            <section><h2 style={h2}>Other AI use</h2>
              {data.services.length ? data.services.map((s) => <p key={s.service + s.model} style={{ fontSize: 16, lineHeight: 1.6 }}><b>{s.service === 'voice' ? 'Bolt’s voice' : 'Reading judge'}</b> ({s.model}): {s.calls} {s.calls === 1 ? 'time' : 'times'}, {s.unpriced === s.calls ? 'price not known' : `about ${window.usd(s.usd)}`}</p>) : <p style={{ fontSize: 17 }}>None yet.</p>}</section>
            <section><h2 style={h2}>Check against the bill</h2><Billed rows={data.billed} onSaved={load} /></section>
            <section><h2 style={h2}>Download</h2><p style={{ fontSize: 16, lineHeight: 1.8 }}>{[['sessions', 'Conversations'], ['turns', 'Answers'], ['tools', 'Page actions'], ['usage', 'Raw usage'], ['calls', 'Other AI use']].map(([t, label]) => <a key={t} href={`/api/live/export/${t}.csv`} download style={{ color: CK.ink, fontWeight: 700, marginRight: 18 }}>{label}</a>)}</p></section>
          </div>
        </div>
      )}
    </window.ComicPage>
  );
}

Object.assign(window, { CostsScreen });
