/* ears.js — the page's own microphone (window.Ears).
   Left to itself, the speech recognizer opens the mic a moment after it is asked to, and goes
   deaf for a moment each time a session ends. Letters said then are lost: "friend" came out as
   "riend". So the page keeps the mic, holds on to what it hears while no recognizer is
   listening, and hands over everything from the tap on. The sound stays in this page's memory
   until it goes to the recognizer, and is never saved.
   Needs a Chrome that takes a sound track (`fits`); elsewhere the recognizer uses its own mic. */

const REST = 30_000; // the mic stays open this long after a word, so the next one starts at once
const MOST = 15_000; // ms of sound held while no recognizer is listening
const AGAIN = 1_000; // ms played again after a silence ended a session, in case a letter had begun

const ms = (frame) => frame.duration / 1000;
// Some microphones send nothing but zeros while they wake up.
function awake(frame) {
  const d = new Float32Array(frame.numberOfFrames);
  try { frame.copyTo(d, { planeIndex: 0, format: 'f32-planar' }); } catch (e) { return true; }
  return d.some((v) => v !== 0);
}

export function createEars({ media, Reader, Writer }) {
  let mic = null; // { track, opened } while the microphone is on
  let out = null; // the writer for the recognizer that is listening
  let holding = false, held = [], recent = [], resting = 0;

  const drop = (list) => { list.forEach((f) => f.close()); list.length = 0; };
  const trim = (list, most) => { let t = list.reduce((n, f) => n + ms(f), 0); while (list.length && t > most) { t -= ms(list[0]); list.shift().close(); } };
  const send = (f) => { recent.push(f.clone()); trim(recent, AGAIN); out.write(f).catch(() => {}); };

  function close() {
    clearTimeout(resting);
    if (mic) mic.track.stop();
    mic = null; out = null; holding = false; drop(held); drop(recent);
  }

  // Turns the mic on, or keeps it on, and starts holding what it hears. Resolves once sound is
  // really coming in.
  function open() {
    clearTimeout(resting);
    holding = true;
    if (mic) return mic.opened;
    const me = mic = { track: { stop() {} } };
    me.opened = (async () => {
      // No noise suppression: it can take the first sound of a word for noise.
      const stream = await media.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, autoGainControl: true, noiseSuppression: false } });
      const track = stream.getAudioTracks()[0];
      if (mic !== me) { track.stop(); throw new Error('The mic was closed while it was opening.'); }
      me.track = track;
      const from = new Reader({ track }).readable.getReader();
      await new Promise((ready, gone) => {
        let waited = 0;
        (async () => {
          for (;;) {
            const { value: f, done } = await from.read();
            if (done || mic !== me) { f?.close(); break; }
            if (waited < 1000) { waited = awake(f) ? 1000 : waited + ms(f); if (waited >= 1000) ready(); }
            if (out) send(f); else if (holding) { held.push(f); trim(held, MOST); } else f.close();
          }
          if (mic === me) close(); // unplugged
          gone(new Error('The microphone stopped.'));
        })().catch((e) => { if (mic === me) close(); gone(e); });
      });
    })();
    me.opened.catch(() => { if (mic === me) close(); });
    return me.opened;
  }

  return {
    open, close,
    // A track for a new recognizer: first what was held, then everything after.
    feed() {
      const track = new Writer({ kind: 'audio' });
      out = track.writable.getWriter();
      held.splice(0).forEach(send);
      return track;
    },
    // The recognizer ended by itself and another follows. `silent`: it had heard nothing lately,
    // so playing the last second again can't make a letter count twice.
    between(silent) {
      out = null;
      if (silent) held.push(...recent.splice(0)); else drop(recent);
    },
    rest() {
      out = null; holding = false; drop(held); drop(recent);
      clearTimeout(resting);
      resting = setTimeout(close, REST);
    },
    get on() { return !!mic; },
  };
}

if (typeof window !== 'undefined') {
  const { MediaStreamTrackProcessor: Reader, MediaStreamTrackGenerator: Writer } = window;
  const media = navigator.mediaDevices;
  // `processLocally` came to Chrome after recognizers learned to take a track. The TV app
  // brings its own recognizer, which has neither.
  const fits = (rec) => !!(Reader && Writer && media && 'processLocally' in rec);
  window.Ears = Object.assign(createEars({ media, Reader, Writer }), { fits });
  window.addEventListener('pagehide', () => window.Ears.close());
}
