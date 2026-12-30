/* home-ears.js — spelling heard by the home computer (window.HomeEars).
   A TV's own recognizer is made for sentences: it misses letters said slowly, the first one most of
   all. Here the page listens through the same microphone, cuts the sound into one clip per letter,
   and the home computer says which letter each clip is (server/hear.js). The clips go no further,
   and are not saved. It only says what it heard: whether that is right is for phonetics.js.
   Recognizer works like the browser's SpeechRecognition, so startRealMic (index.html) can use either. */

export const RATE = 16_000;
const FRAME = 160; // 10 ms
const BEFORE = 20, AFTER = 10; // frames kept around a clip: the start of an F or an S is very quiet
const GAP = 26; // frames of quiet that end a letter. X and H have a short gap inside them
const MOST = 400, LEAST = 8; // frames in a clip; frames that must be loud, or it was a click
const QUIET = 20_000; // ms with nobody talking before it stops listening
const REST = 30_000; // ms the mic stays open after a word, so the next one starts at once

// Cuts sound into clips. push() takes sound of any length; onClip gets { sound, quiet }, where quiet
// is how many ms ago the talking stopped.
export function createCutter(onClip) {
  let part = new Float32Array(FRAME), have = 0;
  let floor = 0, before = [], clip = null, loud = 0, still = 0, run = 0;

  function end() {
    const keep = clip.slice(0, Math.max(1, clip.length - still + AFTER)), quiet = still * 10, enough = loud >= LEAST;
    before = clip.slice(-BEFORE); clip = null; run = 0;
    if (!enough) return;
    const sound = new Float32Array(keep.length * FRAME);
    keep.forEach((f, i) => sound.set(f, i * FRAME));
    onClip({ sound, quiet });
  }
  function frame(f) {
    let e = 0; for (const v of f) e += v * v;
    e = Math.sqrt(e / FRAME);
    // How loud the room is: goes down at once, and up slowly, so a letter doesn't count as the room.
    floor = !floor || e < floor ? Math.max(e, 0.0003) : floor * 1.004;
    const on = e > Math.max(floor * 3, 0.003);
    if (!clip) {
      before.push(f); if (before.length > BEFORE) before.shift();
      run = on ? run + 1 : 0;
      if (run >= 3) { clip = before; before = []; loud = run; still = 0; }
      return;
    }
    clip.push(f);
    if (on) { loud++; still = 0; } else still++;
    if (still >= GAP || clip.length >= MOST) end();
  }
  return {
    push(sound) {
      for (const v of sound) { part[have++] = v; if (have === FRAME) { frame(part); part = new Float32Array(FRAME); have = 0; } }
    },
    flush() { if (clip) end(); },
    get talking() { return !!clip; },
  };
}

// 16-bit sound, which is half the size and all the letter reader needs.
export const pack = (sound) => Int16Array.from(sound, (v) => Math.max(-1, Math.min(1, v)) * 32767);

const TAP = `registerProcessor('tap', class extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(320); this.n = 0; }
  process([[x]]) { if (x) for (const v of x) { this.b[this.n++] = v; if (this.n === 320) { this.port.postMessage(this.b.slice()); this.n = 0; } } return true; }
});`;

// The microphone as 20 ms pieces of 16 kHz sound. Stays open for a while between words.
function createMic() {
  let mic = null, resting = 0, to = null;
  function close() {
    clearTimeout(resting);
    const m = mic; mic = null; to = null;
    m?.stream?.getTracks().forEach((t) => t.stop()); m?.ctx?.close().catch(() => {});
  }
  async function set(me) {
    // No noise suppression: it can take the first sound of a letter for noise.
    me.stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, autoGainControl: true, noiseSuppression: false } });
    me.ctx = new AudioContext({ sampleRate: RATE });
    const url = URL.createObjectURL(new Blob([TAP], { type: 'text/javascript' }));
    try { await me.ctx.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
    if (mic !== me) { me.stream.getTracks().forEach((t) => t.stop()); me.ctx.close(); throw new Error('The mic was closed while it was opening.'); }
    const tap = new AudioWorkletNode(me.ctx, 'tap', { numberOfOutputs: 0 });
    me.ctx.createMediaStreamSource(me.stream).connect(tap);
    await me.ctx.resume();
    me.stream.getAudioTracks()[0].onended = () => { if (mic === me) close(); };
    await new Promise((ready) => { // some microphones send zeros while they wake up
      const late = setTimeout(ready, 1500);
      tap.port.onmessage = ({ data }) => { if (data.some((v) => v !== 0)) { clearTimeout(late); ready(); } to?.(data); };
    });
  }
  return {
    // Resolves once sound is really coming in. Everything from the call on goes to `fn`.
    open(fn) {
      clearTimeout(resting); to = fn;
      if (!mic) { const me = mic = {}; me.opened = set(me); me.opened.catch(() => { if (mic === me) close(); }); }
      return mic.opened;
    },
    rest(fn) { if (to !== fn) return; to = null; clearTimeout(resting); resting = setTimeout(close, REST); },
    close,
  };
}

async function ask(sound) {
  const r = await fetch('api/hear', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: pack(sound), signal: AbortSignal.timeout(4000) });
  if (!r.ok) throw new Error(`The home computer answered ${r.status}.`);
  return r.json(); // { heard: 'K' } or { heard: '' } if it couldn't tell
}

export function createRecognizer({ mic, hear = ask, now = () => performance.now(), onHeard = () => {}, onDown = () => {} }) {
  return class {
    lang = 'en-US'; continuous = true; interimResults = false; maxAlternatives = 1;
    onaudiostart = null; onresult = null; onnomatch = null; onerror = null; onend = null;
    #on = false; #results = []; #cutter = null; #tail = Promise.resolve(); #timer = 0; #sink = null;

    start() {
      if (this.#on) throw new Error('already started');
      this.#on = true; this.#results = []; this.#tail = Promise.resolve();
      const cutter = this.#cutter = createCutter((clip) => this.#clip(clip));
      const sink = this.#sink = (sound) => { if (this.#cutter === cutter) cutter.push(sound); };
      mic.open(sink).then(() => { if (this.#on && this.#cutter === cutter) { this.#wait(); this.onaudiostart?.({}); } }, (e) => {
        if (!this.#on) return;
        this.onerror?.({ error: e?.name === 'NotAllowedError' ? 'not-allowed' : 'audio-capture' }); this.#end();
      });
    }
    #wait() {
      clearTimeout(this.#timer);
      this.#timer = setTimeout(() => { if (this.#cutter?.talking) return this.#wait(); this.onerror?.({ error: 'no-speech' }); this.stop(); }, QUIET);
    }
    // Clips go to the home computer at once, and come back in the order they were said.
    #clip({ sound, quiet }) {
      if (this.#on) this.#wait();
      const said = now() - quiet, answer = hear(sound); answer.catch(() => {});
      this.#tail = this.#tail.then(() => answer).then(({ heard, sure }) => {
        onHeard({ heard, sure, wait: Math.round(now() - said) });
        if (!heard) { this.onnomatch?.({}); return; }
        this.#results.push(Object.assign([{ transcript: heard, confidence: sure || 1 }], { isFinal: true }));
        this.onresult?.({ results: this.#results, resultIndex: this.#results.length - 1 });
      }).catch((e) => { if (!this.#cutter) return; onDown(e); this.onerror?.({ error: 'network' }); this.#end(); });
    }
    #end() {
      if (!this.#cutter) return;
      this.#on = false; clearTimeout(this.#timer); mic.rest(this.#sink); this.#cutter = null;
      this.onend?.({});
    }
    // What was already being said still counts.
    stop() {
      if (!this.#on) return;
      this.#on = false; clearTimeout(this.#timer); mic.rest(this.#sink); this.#cutter.flush();
      this.#tail.then(() => this.#end());
    }
    abort() { this.#end(); }
  };
}

if (typeof window !== 'undefined') {
  const KEY = 'wordlab.ears', mic = createMic(), info = () => window.VoiceEngine?.state.config?.hear || {};
  let way = 'own', down = false, wait = 0;
  try { way = localStorage.getItem(KEY) || way; } catch (e) {}
  window.HomeEars = {
    // Who listens to spelling here: 'home' is the home computer, 'own' this device's recognizer.
    get way() { return info().ready && !down ? way : 'own'; },
    set way(v) { way = v; down = false; try { localStorage.setItem(KEY, v); } catch (e) {} },
    get comparing() { return !!(info().ready && info().compare); },
    get wait() { return wait; }, // ms from the end of the last letter to knowing which it was
    Recognizer: createRecognizer({
      mic, onDown: () => { down = true; },
      onHeard: (h) => { wait = h.wait; window.micLog?.('home', `${h.heard || 'not sure'} (${Math.round(h.sure * 100)}%), ${h.wait} ms after it was said`); },
    }),
    // While comparing: the word and the letters heard. Never a name or any sound.
    note(row) { if (this.comparing) fetch('api/hear/notes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(row) }).catch(() => {}); },
    close: mic.close,
  };
  window.addEventListener('pagehide', () => mic.close());
}
