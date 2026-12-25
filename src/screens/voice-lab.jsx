/* voice-lab.jsx — "Bolt's voice", for a grown-up: play one line in several voices from
   Gemini, this computer or ElevenLabs, see how long each takes, and pick one for this browser. */
import React from 'react';

const MAKERS = {
  gemini: {
    name: 'Gemini',
    models: [{ value: 'gemini-3.8-flash-lite-tts', label: 'Flash Lite' }, { value: 'gemini-3.8-flash-tts', label: 'Flash' }],
    // Google's own one-word descriptions.
    voices: [['Puck', 'Upbeat'], ['Leda', 'Youthful'], ['Achird', 'Friendly'], ['Sulafat', 'Warm'], ['Laomedeia', 'Upbeat'], ['Zephyr', 'Bright']].map(([name, blurb]) => ({ id: name, name, blurb })),
  },
  // Kokoro, a small voice model. It needs no key, and nothing it says leaves the computer.
  local: {
    name: 'This computer',
    models: [{ value: 'kokoro', label: 'Kokoro' }],
    voices: [['af_heart', 'Heart', 'American woman'], ['af_bella', 'Bella', 'American woman'], ['bf_emma', 'Emma', 'British woman'], ['am_puck', 'Puck', 'American man'], ['am_michael', 'Michael', 'American man'], ['am_fenrir', 'Fenrir', 'American man']].map(([id, name, blurb]) => ({ id, name, blurb })),
  },
  elevenlabs: {
    name: 'ElevenLabs',
    models: [{ value: 'eleven_v3', label: 'v3' }, { value: 'eleven_multilingual_v2', label: 'Multilingual v2' }, { value: 'eleven_turbo_v2_5', label: 'Turbo v2.5' }, { value: 'eleven_flash_v2_5', label: 'Flash v2.5' }],
    voices: [
      { id: 'cgSgspJ2msm6clMCkdW9', name: 'Jessica', blurb: 'Playful, bright, warm' },
      { id: 'FGY2WhTYpPnrIDTdsKH5', name: 'Laura', blurb: 'Enthusiast, quirky' },
      { id: 'Xb7hH8MSUJpSbSDYk0k2', name: 'Alice', blurb: 'Clear educator, UK' },
      { id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George', blurb: 'Warm storyteller, UK' },
      { id: 'IKne3meq5aSn9XLyUdCD', name: 'Charlie', blurb: 'Confident, energetic' },
      { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah', blurb: 'Mature, reassuring' },
    ],
  },
};
const SPEEDS = [{ value: 1, label: 'Normal' }, { value: 0.85, label: 'Slow' }, { value: 0.72, label: 'Slower' }];

function VoiceLabScreen({ onBack }) {
  const { CK, Btn, Segmented, Field, Notice, PageHead } = window, ve = window.VoiceEngine;
  const [text, setText] = React.useState('Hi! I’m Bolt. Can you read this word for me?');
  const [now, setNow] = React.useState(ve.current); // who speaks for Bolt at the moment
  const [maker, setMaker] = React.useState(now?.provider || 'gemini');
  const [model, setModel] = React.useState(now?.model || MAKERS.gemini.models[0].value);
  const [speed, setSpeed] = React.useState(1);
  const [results, setResults] = React.useState({}); // voice id -> { loading, ms, err }
  const [playing, setPlaying] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const audio = React.useRef(null);
  const { voices, models, name } = MAKERS[maker], hasKey = !!ve.state.config?.keys[maker];

  const stop = () => { audio.current?.pause(); audio.current = null; setPlaying(null); };
  React.useEffect(() => { stop(); setResults({}); }, [text, model, speed]);
  React.useEffect(() => stop, []);
  const choose = (m) => { setMaker(m); setModel(now?.provider === m ? now.model : MAKERS[m].models[0].value); };

  // Resolves when the voice has finished, so "Play all" can go one by one.
  async function play(v) {
    stop();
    const note = (r) => setResults((all) => ({ ...all, [v.id]: r })), began = performance.now();
    note({ loading: true });
    try {
      const r = await fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, voice_id: v.id, model_id: model, speed }) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `The server answered ${r.status}.`);
      const url = URL.createObjectURL(await r.blob()), a = new Audio(url);
      note({ ms: performance.now() - began });
      audio.current = a; setPlaying(v.id);
      await a.play();
      await new Promise((done) => { a.onended = a.onerror = a.onpause = done; });
      URL.revokeObjectURL(url);
      if (audio.current === a) stop();
      return true;
    } catch (e) { note({ err: e.message }); setPlaying(null); return false; }
  }
  async function playAll() {
    setBusy(true);
    for (const v of voices) if (!await play(v)) break; // the rest would fail the same way
    setBusy(false);
  }
  function pick(v) {
    const mine = { provider: maker, model, voice: v.id, name: v.name };
    ve.setVoice(mine); setNow(mine);
    window.ttsSay('Hi! I’m Bolt. Let’s read together!');
  }

  window.usePage({
    title: 'Bolt’s voice',
    actions: { open_page: ({ page }) => { if (page !== 'round_choices') throw new Error('From here you can only go to round_choices.'); onBack(); } },
  });
  const failed = Object.values(results).find((r) => r.err);
  return (
    <window.ComicPage style={{ padding: '26px 38px' }}>
      <PageHead title="Bolt’s voice" sub="Same line, every voice. Your pick is saved in this browser."><Btn h={56} size={19} pad={20} onClick={onBack}>Back</Btn></PageHead>
      <div style={{ marginTop: 10 }}><Notice>{!hasKey ? (maker === 'local' ? 'The voice on this computer is turned off in .env.' : `There is no ${name} key in .env.`) : failed && `That didn’t work. ${failed.err}`}</Notice></div>
      <div style={{ display: 'flex', gap: 18, alignItems: 'flex-end', margin: '10px 0 14px' }}>
        <Field label="Line to say" style={{ flex: 1, marginBottom: 0 }}><input value={text} maxLength={300} onChange={(e) => setText(e.target.value)} aria-label="Line to say" style={{ width: '100%', height: 54, fontFamily: CK.head, fontSize: 18, border: `5px solid ${CK.ink}`, padding: '0 14px' }} /></Field>
        <Btn bg={CK.yellow} h={54} size={18} pad={18} onClick={playAll} disabled={!hasKey || busy}>{busy ? 'Playing…' : 'Play all'}</Btn>
      </div>
      <div style={{ display: 'flex', gap: 26, marginBottom: 16 }}>
        <Field label="Made by" style={{ marginBottom: 0 }}><Segmented label="Made by" size={16} h={44} disabled={busy} options={Object.entries(MAKERS).map(([value, m]) => ({ value, label: m.name }))} value={maker} onChange={choose} /></Field>
        <Field label="Model" style={{ marginBottom: 0 }}><Segmented label="Model" size={16} h={44} disabled={busy} options={models} value={model} onChange={setModel} /></Field>
        <Field label="Speed" style={{ marginBottom: 0 }}><Segmented label="Speed" size={16} h={44} disabled={busy} options={SPEEDS} value={speed} onChange={setSpeed} /></Field>
      </div>
      <div style={{ ...window.COMIC_PANEL, padding: '0 20px' }}>
        {voices.map((v, i) => {
          const r = results[v.id] || {}, mine = now?.voice === v.id && now?.model === model;
          return (
            <div key={v.id} style={{ display: 'flex', alignItems: 'center', gap: 18, padding: '6px 0', borderTop: i ? `3px solid ${CK.ink}` : 0 }}>
              <Btn h={44} size={16} pad={14} bg={playing === v.id ? CK.yellow : CK.paper} disabled={!hasKey || busy} aria-label={`Play ${v.name}`} onClick={() => play(v)}>{r.loading ? '…' : 'Play'}</Btn>
              <div style={{ fontSize: 17 }}><b>{v.name}</b><br /><span style={{ fontSize: 16 }}>{v.blurb}</span></div>
              <span style={{ marginLeft: 'auto', fontSize: 16 }}>{r.err ? 'Didn’t work' : r.ms != null ? `${(r.ms / 1000).toFixed(1)} s to arrive` : ''}</span>
              <Btn h={44} size={16} pad={14} disabled={!hasKey || mine} onClick={() => pick(v)}>{mine ? 'Bolt uses this' : 'Use this'}</Btn>
            </div>
          );
        })}
      </div>
    </window.ComicPage>
  );
}

Object.assign(window, { VoiceLabScreen });
