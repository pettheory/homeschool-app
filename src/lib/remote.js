/* remote.js — playing with a TV remote: arrows, OK and Back (window.useRemote, window.useBack).
   The browser's own arrow keys already move between buttons. What it can't do is choose
   where to start on a new page, or carry on when the button just pressed goes away (a used
   letter block, a finished question). Off for mice, touch and typing, where a selection that
   moves by itself would only get in the way. See docs/specs/tv-remote.md. */
import React from 'react';

const ARROW = /^Arrow(Up|Down|Left|Right)$/;
// Where a page starts, best first. In a round that's the mic: this is a talking game.
const START = ['[data-first]', '[data-part="mic"] button', '[data-tool="start_round"]', '[data-tool="open_card"]', 'button'];
const middle = (r) => ({ x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 });

// The box nearest to where the selection was. On a tie, the one to the right: letters are
// picked from left to right.
export function nearest(from, rects) {
  const a = middle(from);
  const far = (r) => { const b = middle(r); return Math.hypot(b.x - a.x, (b.y - a.y) * 2) - (b.x > a.x ? 1 : 0); };
  return rects.reduce((best, r, i) => (best < 0 || far(r) < far(rects[best]) ? i : best), -1);
}

export function createRemote(root, { doc = document, on = false } = {}) {
  let last = null; // { el, page, rect } of the last thing selected
  let behind = null; // what was selected before a card opened
  let start = null; // where this page started, until a key is pressed
  let full = false; // the answer is all in, and Done has had its turn
  const usable = (el) => el && el.isConnected && !el.disabled;
  const setOn = (v) => { on = v; doc.documentElement.classList.toggle('remote', v); if (v) settle(); };
  const page = () => root.querySelector('.ck');
  const choose = (el) => { if (el) el.focus({ preventScroll: true }); };

  // Called after every change to the page. Does nothing while something is selected.
  function settle() {
    const now = doc.activeElement, picked = now && now !== doc.body && usable(now);
    const at = page(), area = at && (at.querySelector('[role="dialog"]') || at);
    if (!on || !area) return;
    // The last letter or number just went in, by hand or by voice: Done is next.
    const done = area.querySelector('[data-ready]:not(:disabled)'), was = full;
    full = !!done;
    if (done && !was) { choose(done); return; }
    if (picked && now !== start) return;
    // A page can fill in after it appears (the students are still loading), so until a key is
    // pressed a better place to start still wins.
    if (picked || !last || last.page !== at) {
      const first = START.map((s) => area.querySelector(`${s}:not(:disabled)`)).find(Boolean);
      if (first !== now) { choose(first); start = first; }
      return;
    }
    if (behind && area === at && at.contains(behind) && usable(behind)) { const el = behind; behind = null; choose(el); return; }
    if (area.contains(last.el)) {
      if (usable(last.el)) { choose(last.el); return; }
      if (last.el.closest('[data-part="mic"]')) return; // off only while it listens: wait for it
    }
    const all = [...area.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled)')];
    choose(all[nearest(last.rect, all.map((el) => el.getBoundingClientRect()))]);
  }

  const inCard = (el) => !!el.closest('[role="dialog"]');
  const moved = (e) => {
    if (!root.contains(e.target)) return;
    if (!inCard(e.target)) behind = null;
    else if (last && !inCard(last.el) && last.el.isConnected) behind = last.el;
    last = { el: e.target, page: page(), rect: e.target.getBoundingClientRect() };
  };
  const key = (e) => { start = null; if (ARROW.test(e.key)) setOn(true); else if (e.key.length === 1 && e.key !== ' ') setOn(false); };
  const point = () => setOn(false);
  const watch = new MutationObserver(settle);
  doc.addEventListener('focusin', moved);
  doc.addEventListener('keydown', key, true);
  doc.addEventListener('pointerdown', point, true);
  watch.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'data-ready'] });
  setOn(on);
  return {
    settle,
    stop() { watch.disconnect(); doc.removeEventListener('focusin', moved); doc.removeEventListener('keydown', key, true); doc.removeEventListener('pointerdown', point, true); doc.documentElement.classList.remove('remote'); },
  };
}

// A TV has nothing to point with, so the remote is on before the first key.
export function useRemote() {
  React.useEffect(() => {
    const tv = !!window.matchMedia && window.matchMedia('(any-pointer: none)').matches;
    const r = createRemote(document.getElementById('root'), { on: tv });
    return r.stop;
  }, []);
}

// The Back button goes up one page inside Word Lab, and leaves it only from the first page.
// `depth` is how many pages are above this one (an open card counts as one more), and `up`
// goes to the nearest. The browser's history gets one step for each, added on the way in:
// Chrome skips steps a page adds after a Back, when nobody has pressed anything since.
export function useBack(depth, up) {
  const now = React.useRef({}).current;
  Object.assign(now, { depth, up });
  now.match ||= () => {
    if (now.dropping || now.left === now.depth) return; // the page above hasn't appeared yet
    now.left = null;
    const want = now.depth + (openCard() ? 1 : 0);
    while (steps() < want) window.history.pushState({ wordLab: steps() + 1 }, '');
    if (steps() > want) { now.dropping = true; window.history.go(want - steps()); } // left by a button instead
  };
  React.useEffect(() => {
    const back = () => {
      if (now.dropping) { now.dropping = false; now.match(); return; }
      if (openCard()) { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return; }
      if (steps() < now.depth) { now.left = now.depth; now.up(); }
    };
    const click = () => setTimeout(now.match); // it may have opened or closed a card
    window.addEventListener('popstate', back); document.addEventListener('click', click);
    return () => { window.removeEventListener('popstate', back); document.removeEventListener('click', click); };
  }, []);
  React.useEffect(now.match);
}
const steps = () => window.history.state?.wordLab || 0;
const openCard = () => document.querySelector('.ck [role="dialog"]');

if (typeof window !== 'undefined') Object.assign(window, { useRemote, useBack });
