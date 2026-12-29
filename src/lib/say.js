/* say.js — the one way the page speaks (window.ttsSay). Bolt's own voice normally; while a
   live conversation is on, the line is handed to the AI so there is only ever one voice. */
import React from 'react';
import { plain } from './exact-sounds.js';

window.__soundOn = window.__soundOn !== false;
const hearing = new Set();
window.setSound = (on) => { window.__soundOn = on; if (!on) window.VoiceEngine.cancel(); hearing.forEach((fn) => fn()); };
window.useSound = () => React.useSyncExternalStore((fn) => { hearing.add(fn); return () => hearing.delete(fn); }, () => window.__soundOn);
// Why Bolt is using a stand-in voice, for screens a grown-up reads; null when he isn't.
window.useVoiceProblem = () => React.useSyncExternalStore(window.VoiceEngine.subscribe, () => window.VoiceEngine.state.problem);
window.ttsSay = (text, opts = {}) => {
  if (window.Live && window.Live.on) window.Live.pageSays(plain(text));
  else if (window.__soundOn) window.VoiceEngine.speak(text, opts);
};
window.ttsPrepare = (text, opts) => { if (!window.Live?.on) window.VoiceEngine.prepare(text, opts); };
