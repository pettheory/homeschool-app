import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import '../src/screens/round.jsx';

// The Next button, which also goes on by itself.
let root, next, talking;
const pass = (ms) => React.act(() => { vi.advanceTimersByTime(ms); });
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  vi.useFakeTimers();
  document.body.innerHTML = '<div class="ck"><div id="here"></div></div>';
  Object.assign(window, { CK: {}, Btn: ({ children, onClick }) => React.createElement('button', { onClick }, children), Live: { on: false, state: { speaking: false } }, PageTools: { spot: { step: -1 } }, VoiceEngine: { talking: () => talking } });
  talking = false; next = vi.fn();
  root = createRoot(document.getElementById('here'));
  React.act(() => root.render(React.createElement(window.NextBtn, { onNext: next })));
});
afterEach(() => { React.act(() => root.unmount()); vi.useRealTimers(); });

describe('when nothing has happened for a while', () => {
  let stuck;
  const Player = ({ on = true, letters }) => { stuck = window.useStuck(on, letters); return null; };
  const show = (props) => React.act(() => root.render(React.createElement(Player, props)));
  it('there’s a hint after 20 seconds, not counting Bolt’s own talking', () => {
    show({ letters: 0 }); talking = true; pass(30000); expect(stuck).toBe(false);
    talking = false; pass(18000); expect(stuck).toBe(false);
    pass(3000); expect(stuck).toBe(true);
  });
  it('each new letter starts the wait again, and an answer ends it', () => {
    show({ letters: 0 }); pass(15000); show({ letters: 1 }); pass(15000); expect(stuck).toBe(false);
    show({ letters: 1, on: false }); pass(60000); expect(stuck).toBe(false);
  });
});

describe('after a right answer', () => {
  it('goes on by itself after 5 seconds, once', () => {
    pass(4600); expect(next).not.toHaveBeenCalled();
    pass(600); expect(next).toHaveBeenCalledTimes(1);
    pass(20000); expect(next).toHaveBeenCalledTimes(1);
  });
  it('goes on at once when Next is pressed, and not again later', () => {
    const b = document.querySelector('button');
    React.act(() => { b.click(); b.click(); }); expect(next).toHaveBeenCalledTimes(1);
    pass(20000); expect(next).toHaveBeenCalledTimes(1);
  });
  it('lets Bolt finish, but doesn’t wait for him forever', () => {
    talking = true; pass(7000); expect(next).not.toHaveBeenCalled();
    talking = false; pass(200); expect(next).toHaveBeenCalledTimes(1);
  });
  it('gives up on a line that never ends', () => { talking = true; pass(12400); expect(next).toHaveBeenCalledTimes(1); });
  it('waits while a card or the tour is open', () => {
    pass(3000); document.querySelector('.ck').insertAdjacentHTML('beforeend', '<div role="dialog"></div>');
    pass(30000); expect(next).not.toHaveBeenCalled();
    document.querySelector('[role="dialog"]').remove(); window.PageTools.spot.step = 0;
    pass(30000); expect(next).not.toHaveBeenCalled();
    window.PageTools.spot.step = -1; pass(2400); expect(next).toHaveBeenCalledTimes(1);
  });
  it('starts the wait again when something else is pressed', () => {
    pass(4000); React.act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' })); });
    pass(4000); expect(next).not.toHaveBeenCalled();
    pass(1200); expect(next).toHaveBeenCalledTimes(1);
  });
  it('on a page of a lesson, waits its own time from when Bolt has finished', () => {
    React.act(() => root.render(React.createElement(window.NextBtn, { key: 'lesson', onNext: next, wait: 4000, after: true })));
    talking = true; pass(20000); expect(next).not.toHaveBeenCalled();
    talking = false; pass(3800); expect(next).not.toHaveBeenCalled();
    pass(400); expect(next).toHaveBeenCalledTimes(1);
  });
  it('does nothing after the page has gone', () => { React.act(() => root.render(null)); pass(20000); expect(next).not.toHaveBeenCalled(); });
});
