/* voice.js — Bolt's voice in the browser (window.VoiceEngine). Lines go to /api/tts, which
   speaks them with Gemini, or with the voice model on this computer when Gemini can't or a
   grown-up picked it (server/voice.js). If neither answers, the browser's own voice says the
   line, so a round never goes quiet. `state.problem` says why Bolt isn't using his own. Loaded before the screens; they speak through window.ttsSay (say.js). */
import { exact, plain } from './exact-sounds.js';

(function () {
  const PICK = 'boltVoice';
  const state = {
    config: null,    // /api/config, once loaded
    pick: null,      // { provider, model, voice, name } chosen on the Bolt's voice page
    problem: null,   // why the last line used a stand-in voice; null when it didn't
  };
  const listeners = new Set();
  const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
  const setProblem = (p) => { if (state.problem !== p) { state.problem = p; listeners.forEach((fn) => fn()); } };

  // A pick with no provider was saved before Gemini became the default, so it no longer counts.
  try { const p = JSON.parse(localStorage.getItem(PICK)); if (p?.provider) state.pick = p; } catch (e) {}
  function setVoice(pick) {
    state.pick = pick;
    try { localStorage.setItem(PICK, JSON.stringify(pick)); } catch (e) {}
  }
  // Who speaks now: the pick, or the choice in .env.
  const current = () => state.pick || state.config?.voice || null;

  const ready = fetch('api/config').then((r) => (r.ok ? r.json() : null)).then((c) => { state.config = c; }, () => {}); // no server: the browser's voice

  // Run inside a click, or the browser may block the first line.
  let audioCtx = null;
  function unlock() {
    try { audioCtx ||= new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume(); } catch (e) {}
  }

  // `turn` goes up with every line, so a slow answer can't talk over a newer one.
  let turn = 0, playing = null, coming = false; // coming: a line was asked for and hasn't started
  function cancel() {
    turn++; coming = false;
    try { speechSynthesis.cancel(); } catch (e) {}
    if (playing) { playing.pause(); playing = null; }
  }

  const talking = () => coming || !!playing || !!window.speechSynthesis?.speaking;

  function browserVoice() {
    const all = speechSynthesis.getVoices();
    return all.find((v) => /samantha|karen|google uk english female|google us english/i.test(v.name)) || all.find((v) => v.lang?.startsWith('en')) || null;
  }
  if (typeof speechSynthesis !== 'undefined') browserVoice(); // starts loading the list
  function browserSay(text, { speed = 0.96 } = {}) {
    try {
      const u = new SpeechSynthesisUtterance(plain(exact(text)).replace(/<break[^>]*\/>/gi, ', ')); // it would read the tags out
      u.voice = browserVoice(); u.rate = speed; u.pitch = 1.12;
      speechSynthesis.speak(u);
    } catch (e) {}
  }

  let asked = Promise.resolve(); // the newest line on its way
  const ask = (text, { speed }, more) => {
    const p = state.pick;
    return fetch('api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, speed, stand_in: true, ...(p && { model_id: p.model, voice_id: p.voice }), ...more }) });
  };
  async function serverSay(text, opts, mine) {
    const r = await (asked = ask(text, opts));
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `The server answered ${r.status}.`);
    const why = r.headers.get('X-Voice-Problem'), sound = await r.blob();
    if (mine !== turn) return;
    setProblem(why ? decodeURIComponent(why) : null);
    const url = URL.createObjectURL(sound), audio = new Audio(url);
    playing = audio;
    audio.onended = audio.onerror = () => { URL.revokeObjectURL(url); if (playing === audio) playing = null; };
    try { await audio.play(); } catch (e) { if (mine === turn) { playing = null; throw e; } } // stopped on purpose isn't a failure
  }

  async function speak(text, opts = {}) {
    if (!text || window.__soundOn === false) return;
    cancel();
    const mine = turn;
    coming = true;
    await ready;
    if (mine !== turn) return;
    try {
      if (!state.config) throw new Error('Bolt’s voice server isn’t running.');
      await serverSay(text, opts, mine);
    } catch (e) {
      if (e.name === 'NotAllowedError') return; // nothing has been pressed yet, so the browser wants quiet
      console.warn('[voice] using the browser’s voice:', e.message);
      setProblem(e.message);
      if (mine === turn) browserSay(text, opts);
    } finally { if (mine === turn) coming = false; }
  }

  // Has the server make a line early, so it starts at once when its turn comes. The line being
  // said now goes first: on this computer, two at a time slows both.
  async function prepare(text, opts = {}) {
    if (!text || window.__soundOn === false) return;
    await ready;
    await asked.catch(() => {});
    if (state.config) await ask(text, opts, { prepare: true }).catch(() => {}); // it will be asked for again anyway
  }

  // Has the server make the common lines while nobody is playing (server/voice-store.js). Not for
  // another company's voice picked in this browser: that would buy hundreds of lines.
  async function makeAhead(lines) {
    await ready;
    if (!state.config || (state.pick && state.pick.provider !== 'local' && state.pick.model !== state.config.voice?.model)) return;
    const who = state.pick ? { model_id: state.pick.model, voice_id: state.pick.voice } : {};
    await fetch('api/tts/ahead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lines: lines.map((l) => ({ ...l, ...who })) }) }).catch(() => {});
  }

  window.VoiceEngine = { speak, prepare, makeAhead, cancel, talking, unlock, subscribe, setVoice, current, ready, state };
})();
