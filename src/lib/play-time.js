/* play-time.js — how long a student really practised (window.usePlayTime). Time counts while
   a round is on screen and something is happening: a touch, a key, or the mic hearing words.
   After a quiet minute the clock stops until the next sign of life, so a round left open
   over lunch doesn't become an hour of reading. */
import React from 'react';

const QUIET = 60000; // no sign of life for this long: stop counting
const SKIP = 5000;   // a longer gap between ticks means the computer slept
const SAVE_EVERY = 30000;

export function playClock() {
  let ms = 0, last = null, alive = -Infinity;
  return {
    touch(now) { alive = now; },
    tick(now, showing) {
      const gap = last === null ? 0 : now - last;
      last = now;
      if (showing && gap > 0 && gap <= SKIP && now - alive <= QUIET) ms += gap;
    },
    stop() { last = null; },
    // Whole seconds so far. What's left of a second stays for next time, so nothing is lost.
    take() { const s = Math.floor(ms / 1000); ms -= s * 1000; return s; },
  };
}

// `playing` is { id, skill, step } during a student's round, null otherwise.
// onTime(id, skill, seconds) is called every half minute, and when the skill changes, the
// page is hidden or closed, or the round ends.
export function usePlayTime(playing, onTime) {
  const clock = React.useRef(null), send = React.useRef(onTime);
  send.current = onTime;
  const { id, skill, step } = playing || {};
  React.useEffect(() => { clock.current?.touch(Date.now()); }, [step]); // a new word counts as life
  React.useEffect(() => {
    if (!id || !skill) return undefined;
    const c = clock.current ||= playClock();
    const showing = () => document.visibilityState === 'visible';
    const touch = () => c.touch(Date.now());
    const heard = (e) => { if (['interim', 'final', 'emit'].includes(e.detail?.kind)) touch(); };
    const save = () => { const s = c.take(); if (s > 0) send.current(id, skill, s); };
    const hidden = () => { c.tick(Date.now(), true); if (!showing()) save(); };
    touch(); c.tick(Date.now(), true);
    const ticking = setInterval(() => c.tick(Date.now(), showing()), 1000), saving = setInterval(save, SAVE_EVERY);
    const signs = ['pointerdown', 'pointermove', 'keydown'];
    signs.forEach((n) => window.addEventListener(n, touch));
    window.addEventListener('miclog', heard);
    document.addEventListener('visibilitychange', hidden); window.addEventListener('pagehide', save);
    return () => {
      clearInterval(ticking); clearInterval(saving);
      signs.forEach((n) => window.removeEventListener(n, touch));
      window.removeEventListener('miclog', heard);
      document.removeEventListener('visibilitychange', hidden); window.removeEventListener('pagehide', save);
      c.tick(Date.now(), showing()); save(); c.stop();
    };
  }, [id, skill]);
}
window.usePlayTime = usePlayTime;
