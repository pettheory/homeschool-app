/* say.js — the one way the page speaks (window.ttsSay). Bolt's own voice normally; while a
   live conversation is on, the line is handed to the AI so there is only ever one voice. */
import React from 'react';

window.__soundOn = window.__soundOn !== false;
// Why Bolt is using the browser's voice, for screens a grown-up reads; null when he isn't.
window.useVoiceProblem = () => React.useSyncExternalStore(window.VoiceEngine.subscribe, () => window.VoiceEngine.state.problem);
window.ttsSay = (text, opts = {}) => {
  if (window.Live && window.Live.on) window.Live.pageSays(text);
  else if (window.__soundOn) window.VoiceEngine.speak(text, opts);
};
