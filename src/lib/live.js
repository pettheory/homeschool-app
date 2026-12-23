/* live.js — talking with Bolt (window.Live). Runs one conversation at a time with either
   provider, passes tool calls to PageTools, measures how long Bolt takes to answer the
   same way for both, keeps a running cost, and logs it all to /api/live/log.
   Only guest rounds may use it: see docs/specs/live-helper.md for why. */
import { openOpenAI } from './live-openai.js';
import { openGemini } from './live-gemini.js';
import { sessionCost } from './live-cost.js';

const QUIET_MS = 120000; // hang up when nobody has spoken for this long
const OPENERS = { openai: openOpenAI, gemini: openGemini };
const remember = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } };
const recall = (k) => { try { return localStorage.getItem(k); } catch { return null; } };

// Did Bolt spell the word out ("F, I, S, H")? Then the player had help, whatever the AI says.
export function spelledOut(said, word) {
  if (!word) return false;
  return new RegExp(`(^|[^a-z])${word.toLowerCase().split('').join('[^a-z]+')}([^a-z]|$)`).test(String(said).toLowerCase());
}

// Batches events to the server. If the server can't be reached the conversation carries on
// and the number lost is reported at the end.
function createLog(session) {
  let queue = [], seq = 0, dropped = 0;
  const flush = async (leaving) => {
    if (!queue.length) return;
    const events = queue; queue = [];
    const body = JSON.stringify({ events });
    if (leaving && navigator.sendBeacon) { navigator.sendBeacon('/api/live/log', new Blob([body], { type: 'application/json' })); return; }
    try { const r = await fetch('/api/live/log', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }); if (!r.ok) dropped += events.length; } catch { dropped += events.length; }
  };
  const timer = setInterval(flush, 2000);
  return {
    add: (kind, data = {}) => queue.push({ session, seq: seq++, t: Date.now(), mono: Math.round(performance.now()), kind, ...data }),
    flush, get dropped() { return dropped; }, stop: () => { clearInterval(timer); return flush(); },
  };
}

// Loudness of a stream or audio node, 0 to 1.
function loudness(ctx, source) {
  const a = ctx.createAnalyser();
  a.fftSize = 1024;
  source.connect(a);
  const data = new Float32Array(a.fftSize);
  return () => { a.getFloatTimeDomainData(data); let s = 0; for (const v of data) s += v * v; return Math.sqrt(s / data.length); };
}

/* Turns two loudness readings into "you spoke, then Bolt answered after N ms". It listens to
   the sound itself, so the two providers are timed identically. */
export function turnTimer({ onAnswer, voiceAbove = 0.012, boltAbove = 0.006 }) {
  let voiced = 0, lastVoice = 0, boltOn = false, lastBolt = 0, mic = 0, bolt = 0, before = null;
  return {
    tick(now, micLevel, boltLevel) {
      const step = before == null ? 0 : now - before;
      before = now;
      const boltLoud = boltLevel > boltAbove;
      if (boltLoud) { bolt += step; lastBolt = now; }
      if (micLevel > voiceAbove && !boltLoud) { mic += step; voiced += step; lastVoice = now; } else if (voiced < 200 && now - lastVoice > 600) voiced = 0; // a cough isn't a question
      if (boltLoud && !boltOn) {
        boltOn = true;
        // Quicker than 150 ms isn't an answer: Bolt spoke in a pause while they were still talking.
        const wait = now - lastVoice;
        if (voiced >= 200 && wait >= 150 && wait < 20000) onAnswer(Math.round(wait));
        if (wait >= 150) voiced = 0;
      } else if (boltOn && now - lastBolt > 700) boltOn = false; // a breath isn't the end of an answer
    },
    get speaking() { return boltOn; }, get lastVoice() { return lastVoice; }, get micMs() { return mic; }, get boltMs() { return bolt; },
  };
}

/* Paces the guided tour. The AI can't tell when its own voice has finished, so left alone it
   lights up part three while still describing part one. The page gives it one part at a time
   and moves on once most of the words have been said and it has gone quiet. */
export function tourPacer({ say, next }) {
  let at = -1, words = 0, said = 0, quietSince = 0;
  return {
    moved(step, about, now) {
      if (step === at) return;
      at = step; said = 0; quietSince = now;
      if (step < 0 || !about) return;
      words = about.split(/\s+/).length;
      say(about);
    },
    heard(text) { said += text.trim().split(/\s+/).filter(Boolean).length; },
    tick(now, speaking) {
      if (at < 0) return;
      if (speaking) { quietSince = now; return; }
      if (now - quietSince > (said >= words * 0.6 ? 1000 : 12000)) { quietSince = now; next(); }
    },
  };
}

function createLive() {
  const listeners = new Set();
  const state = {
    provider: recall('liveProvider') === 'gemini' ? 'gemini' : 'openai',
    keepWords: false, status: 'off', // off | connecting | on
    info: null, seconds: 0, usd: null, waits: [], lines: [], error: '', speaking: false, last: null,
  };
  const set = (patch) => { Object.assign(state, patch); listeners.forEach((fn) => fn()); };
  let run = null; // everything belonging to the conversation in progress

  function line(who, text) {
    const lines = state.lines.slice(-60), last = lines[lines.length - 1];
    if (last && last.who === who && who !== 'did') lines[lines.length - 1] = { who, text: last.text + text };
    else lines.push({ who, text });
    set({ lines });
  }

  const refresh = () => fetch('/api/live/status').then((r) => r.json()).then((info) => set({ info }), () => {});

  function choose(provider) {
    if (provider === state.provider) return;
    const wasOn = state.status !== 'off';
    remember('liveProvider', provider);
    if (wasOn) finish('switched');
    set({ provider, last: null, error: '' });
    if (wasOn) start();
  }

  // Finished sentences go to the log (only if asked for), and are checked for the answer.
  function closeLine(me) {
    const { who, text } = me.open || {};
    me.open = null;
    if (!text || !text.trim()) return;
    if (state.keepWords) me.log.add('line', { who, text: text.trim() });
  }
  function transcript(me, who, text) {
    if (me.open && me.open.who !== who) closeLine(me);
    me.open = { who, text: (me.open?.text || '') + text };
    line(who, text);
    const page = window.PageTools.page;
    if (who === 'bolt' && page?.onSpelledAloud && spelledOut(me.open.text, page.word)) page.onSpelledAloud();
  }

  async function tool(me, e) {
    const began = performance.now(), screen = window.PageTools.page?.title;
    me.tourWords = '';
    me.inTool = true;
    let result = await window.PageTools.run(e.name, e.args);
    me.inTool = false;
    if (run !== me) return;
    if (me.tourWords) {
      const { what_it_is_for, ...rest } = result;
      result = { ...rest, note: `Say this to the player now, in these words or very close to them: ${me.tourWords} Then stop. The tour moves on by itself and gives you the words each time, so do not call next_tour_step.` };
    }
    // How long after they stopped speaking did it show? That is what a player notices.
    const spoke = me.timer?.lastVoice, now = performance.now();
    me.log.add('tool', { name: e.name, ok: result.ok, ms: Math.round(now - began), after: spoke && now - spoke < 20000 ? Math.round(now - spoke) : undefined, screen, problem: result.problem });
    const detail = e.args.part || e.args.page || e.args.letters || e.args.letter || e.args.heard || '';
    line('did', `${e.name.replace(/_/g, ' ')}${detail ? `: ${detail}` : ''}${result.ok ? '' : ` (${result.problem})`}`);
    e.reply(result);
    if (e.name === 'end_conversation') setTimeout(() => run === me && finish('said goodbye'), 2500); // let the goodbye finish
  }

  function onEvent(me, e) {
    if (run !== me && e.type !== 'usage') return; // late events from a conversation that's over
    if (e.type === 'usage') {
      me.usage.push(e); me.log.add('usage', { model: e.model, raw: e.raw });
      if (run === me) recount(me);
    } else if (e.type === 'ready') {
      me.readyAt = performance.now();
      me.log.add('ready', { ms: Math.round(me.readyAt - me.startedAt) });
      set({ status: 'on' });
      if (me.conn) greet(me);
    } else if (e.type === 'voice') me.bolt = loudness(me.ctx, e.stream ? me.ctx.createMediaStreamSource(e.stream) : bridge(me, e.node));
    else if (e.type === 'heard') transcript(me, 'you', e.text);
    else if (e.type === 'said') { me.tour?.heard(e.text); transcript(me, 'bolt', e.text); }
    else if (e.type === 'interrupted') me.log.add('interrupted');
    else if (e.type === 'tool') me.chain = me.chain.then(() => run === me && tool(me, e));
    else if (e.type === 'error') { me.log.add('error', { message: e.message }); set({ error: e.message }); }
    else if (e.type === 'closed') finish(e.reason);
  }
  // Gemini's sound lives in its own audio context, so carry it across to the one that measures.
  function bridge(me, node) {
    const out = node.context.createMediaStreamDestination();
    node.connect(out);
    return me.ctx.createMediaStreamSource(out.stream);
  }

  function recount(me) {
    const seconds = me.readyAt ? Math.round((performance.now() - me.readyAt) / 1000) : 0;
    const { usd } = sessionCost(me.model, me.usage, { seconds });
    // Until a provider first reports, show what we know: time for OpenAI, nothing for Gemini.
    set({ seconds, usd });
  }

  const greet = (me) => { me.greeted = true; me.conn.greet(pageNote()); };
  const pageNote = () => `[Page now] ${JSON.stringify(window.PageTools.describe())}`;

  async function start() {
    if (run) return;
    const id = crypto.randomUUID(), provider = state.provider;
    const me = { id, provider, log: createLog(id), usage: [], chain: Promise.resolve(), startedAt: performance.now(), ctx: new AudioContext(), waits: [] };
    run = me;
    set({ status: 'connecting', error: '', lines: [], seconds: 0, usd: null, waits: [], last: null, speaking: false });
    window.VoiceEngine?.cancel(); // two Bolts at once is one too many
    try {
      me.mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
        .catch((e) => { throw new Error(e.name === 'NotAllowedError' ? 'The microphone is blocked. Allow it from the address bar.' : `The microphone didn’t start: ${e.message}`); });
      if (run !== me) { release(me); return; }
      const hear = loudness(me.ctx, me.ctx.createMediaStreamSource(me.mic));
      me.timer = turnTimer({ onAnswer(ms) {
        me.waits.push(ms); me.log.add('turn', { n: me.waits.length, ms }); set({ waits: [...me.waits] });
      } });
      me.conn = await OPENERS[provider]({
        mic: me.mic, on: (e) => onEvent(me, e),
        ask: async (body) => {
          const r = await fetch('/api/live/open', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ provider, ...body }) });
          const about = await r.json().catch(() => ({}));
          me.model = about.model || state.info?.[provider]?.model || 'unknown';
          me.maxMs = (about.maxMinutes || 10) * 60000;
          me.log.add('start', { provider, model: me.model, helper: about.helper, voice: about.voice, rates: about.rates, prompt: about.prompt, screen: window.PageTools.page?.title, keepWords: state.keepWords });
          if (!r.ok) throw new Error(about.error || `The server answered ${r.status}.`);
          return about;
        },
      });
      if (run !== me) { me.conn.close(); return; }
      if (me.readyAt && !me.greeted) greet(me);
      me.tour = tourPacer({
        // When the AI moved the tour itself, the words go back in its answer: text sent
        // alongside would cut across what it is about to say.
        say: (about) => { if (me.inTool) me.tourWords = about; else me.conn.context(`The page has lit up one part. Tell the player what it is, in these words or very close to them, and add nothing: ${about}`, true); },
        next: () => window.PageTools.run('next_tour_step'),
      });
      me.unwatch = window.PageTools.subscribe(({ step }) => me.tour.moved(step, window.PageTools.tourSteps()[step]?.about, performance.now()));
      me.poll = setInterval(() => {
        const now = performance.now();
        me.timer.tick(now, hear(), me.bolt ? me.bolt() : 0);
        me.tour.tick(now, me.timer.speaking);
        if (me.timer.speaking !== state.speaking) set({ speaking: me.timer.speaking });
        if (!me.readyAt) { if (now - me.startedAt > 20000) { onEvent(me, { type: 'error', message: 'No answer after 20 seconds.' }); finish('no answer'); } return; }
        if (Math.round((now - me.readyAt) / 1000) !== state.seconds) recount(me);
        if (now - me.readyAt > me.maxMs) finish('time limit');
        else if (now - Math.max(me.timer.lastVoice, me.readyAt) > QUIET_MS) finish('nobody spoke');
      }, 40);
    } catch (e) {
      me.log.add('error', { message: e.message });
      if (run === me) { set({ error: e.message }); finish('did not start'); }
    }
  }

  function release(me) {
    clearInterval(me.poll);
    me.unwatch?.();
    me.mic?.getTracks().forEach((t) => t.stop());
    me.ctx.close().catch(() => {});
  }

  function finish(reason) {
    const me = run;
    if (!me) return;
    run = null;
    closeLine(me);
    const seconds = me.readyAt ? Math.round((performance.now() - me.readyAt) / 1000) : 0;
    if (me.readyAt) recount(me);
    release(me);
    try { me.conn?.close(); } catch { /* already gone */ }
    set({ status: 'off', speaking: false, last: me.readyAt ? { id: me.id, provider: me.provider, reason, rated: null } : null });
    // OpenAI's final count arrives just after we hang up.
    setTimeout(() => {
      me.log.add('end', { reason, seconds, micSeconds: Math.round((me.timer?.micMs || 0) / 100) / 10, voiceSeconds: Math.round((me.timer?.boltMs || 0) / 100) / 10, dropped: me.log.dropped });
      me.log.stop().then(refresh);
    }, me.conn ? 1800 : 0);
  }

  function rate(score) {
    if (!state.last) return;
    const log = createLog(state.last.id);
    log.add('rating', { score });
    log.stop();
    set({ last: { ...state.last, rated: score } });
  }

  // For the person testing: accuracy is something only a listener can judge.
  function misheard() {
    if (!run) return;
    run.log.add('misheard');
    line('did', 'you marked this as misheard');
  }

  // The page wants Bolt to say something. While a tool is running the AI is about to talk
  // about the result anyway, so the page stays quiet.
  function pageSays(text) {
    if (!run?.conn || window.PageTools.busy) return;
    run.conn.context(`${pageNote()} The player did this by hand. Tell them, in your own words: ${String(text).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()}`, true);
  }

  if (typeof window !== 'undefined') window.addEventListener('pagehide', () => {
    if (!run) return;
    run.log.add('end', { reason: 'page closed', seconds: state.seconds });
    run.log.flush(true);
  });

  return {
    state, start, stop: () => finish('stopped'), choose, rate, misheard, refresh, pageSays,
    setKeepWords: (keepWords) => set({ keepWords }),
    get on() { return state.status !== 'off'; },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
}

if (typeof window !== 'undefined') window.Live = createLive();
