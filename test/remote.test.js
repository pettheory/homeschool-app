import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { nearest, createRemote, useBack } from '../src/lib/remote.js';

const box = (x, y = 0, w = 10) => ({ left: x, right: x + w, top: y, bottom: y + 10 });
const tick = () => new Promise((r) => setTimeout(r, 0));
const press = (key) => document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
const selected = () => document.activeElement.id || document.activeElement.tagName;

describe('nearest', () => {
  it('prefers the one to the right on a tie, and the same row over another', () => {
    expect(nearest(box(20), [box(0), box(40)])).toBe(1);
    expect(nearest(box(20), [box(20, 25), box(60)])).toBe(1);
    expect(nearest(box(20), [])).toBe(-1);
  });
});

describe('the selection', () => {
  let root, remote;
  // jsdom has no layout, so each button says where it is: data-x.
  const show = (html) => {
    root.innerHTML = `<div class="ck">${html}</div>`;
    root.querySelectorAll('button').forEach((b) => { b.getBoundingClientRect = () => box(Number(b.dataset.x || 0), Number(b.dataset.y || 0)); });
  };
  const $ = (id) => document.getElementById(id);
  const letters = '<button id="tour"></button><div data-part="mic"><button id="mic" data-x="0" data-y="50"></button></div><button id="a" data-x="20" data-y="50"></button><button id="b" data-x="40" data-y="50"></button><button id="c" data-x="60" data-y="50"></button>';
  beforeEach(() => { document.body.innerHTML = '<div id="root"></div>'; root = $('root'); });
  afterEach(() => remote.stop());

  it('starts each new page somewhere useful', async () => {
    remote = createRemote(root, { on: true });
    show(letters); await tick();
    expect(selected()).toBe('mic');
    show('<button id="cards"></button><button id="kid" data-first></button>'); await tick();
    expect(selected()).toBe('kid');
    show('<button id="off" disabled></button><button id="only"></button>'); await tick();
    expect(selected()).toBe('only');
  });
  it('changes its mind while a page is still filling in, but not once a key is pressed', async () => {
    remote = createRemote(root, { on: true });
    const kid = '<button id="kid" data-first></button>';
    show('<button id="cards"></button>'); await tick();
    root.firstChild.insertAdjacentHTML('beforeend', kid); await tick();
    expect(selected()).toBe('kid');
    show('<button id="cards"></button>'); await tick(); press('ArrowLeft');
    root.firstChild.insertAdjacentHTML('beforeend', kid); await tick();
    expect(selected()).toBe('cards');
  });
  it('moves along when the letter just picked goes away, and to Done when the word is full', async () => {
    remote = createRemote(root, { on: true });
    show(`${letters}<button id="done" data-x="90" data-y="50" disabled></button>`); await tick();
    $('b').focus(); $('b').disabled = true; $('b').blur(); await tick();
    expect(selected()).toBe('c');
    $('done').disabled = false; $('done').dataset.ready = ''; $('c').disabled = true; $('c').blur(); await tick();
    expect(selected()).toBe('done');
  });
  it('goes to Done once when a spoken answer fills the boxes', async () => {
    remote = createRemote(root, { on: true });
    show(`${letters}<button id="done" data-x="90"></button>`); await tick();
    expect(selected()).toBe('mic');
    $('done').dataset.ready = ''; await tick();
    expect(selected()).toBe('done');
    press('ArrowLeft'); $('a').focus(); $('b').disabled = true; await tick();
    expect(selected()).toBe('a');
  });
  it('waits for the mic instead of wandering off while it listens', async () => {
    remote = createRemote(root, { on: true });
    show(letters); await tick();
    $('mic').blur(); $('mic').disabled = true; await tick();
    expect(selected()).toBe('BODY');
    $('mic').disabled = false; await tick();
    expect(selected()).toBe('mic');
  });
  it('stays inside an open card', async () => {
    remote = createRemote(root, { on: true });
    show('<button id="behind" data-first></button><div role="dialog"><button id="close"></button></div>'); await tick();
    expect(selected()).toBe('close');
  });
  it('goes back to what was selected when the card closes', async () => {
    remote = createRemote(root, { on: true });
    show(letters); await tick();
    press('ArrowUp'); $('tour').focus();
    root.firstChild.insertAdjacentHTML('beforeend', '<div role="dialog" id="card"><button id="next"></button></div>'); $('next').focus(); await tick();
    expect(selected()).toBe('next');
    $('card').remove(); await tick();
    expect(selected()).toBe('tour');
  });
  it('leaves mice, touch and typing alone', async () => {
    remote = createRemote(root);
    show(letters); await tick();
    expect(selected()).toBe('BODY');
    press('ArrowDown');
    expect(selected()).toBe('mic');
    press('b'); show(letters); await tick();
    expect(selected()).toBe('BODY');
    press('ArrowDown'); document.dispatchEvent(new Event('pointerdown', { bubbles: true })); show(letters); await tick();
    expect(selected()).toBe('BODY');
    expect(document.documentElement.classList.contains('remote')).toBe(false);
  });
});

describe('Back', () => {
  let app, went;
  const landed = () => new Promise((r) => window.addEventListener('popstate', () => setTimeout(r), { once: true }));
  const back = async () => { const p = landed(); window.history.back(); await p; };
  function Page({ at: [depth, up] }) { useBack(depth, up); return React.createElement('div', { className: 'ck' }); }
  const at = (depth, up) => flushSync(() => app.render(React.createElement(Page, { at: [depth, up] })));
  const steps = () => window.history.state?.wordLab || 0;
  beforeEach(() => { document.body.innerHTML = '<div id="here"></div>'; window.history.pushState(null, ''); app = createRoot(document.getElementById('here')); went = vi.fn(); });
  afterEach(() => app.unmount());

  it('goes up one page at a time without adding steps on the way', async () => {
    const add = vi.spyOn(window.history, 'pushState');
    at(0); expect(steps()).toBe(0);
    at(3, () => { went('results'); at(2, () => { went('games'); at(1, () => { went('who'); at(0); }); }); });
    expect(steps()).toBe(3);
    add.mockClear();
    await back(); await back(); await back();
    expect(went.mock.calls.flat()).toEqual(['results', 'games', 'who']);
    expect(steps()).toBe(0);
    expect(add).not.toHaveBeenCalled();
    add.mockRestore();
  });
  it('waits for a page above that takes a moment', async () => {
    at(2, went);
    await back();
    at(2, went); // drawn again while answers are being saved
    expect(steps()).toBe(1);
    at(1, went);
    expect(steps()).toBe(1);
    expect(went).toHaveBeenCalledTimes(1);
  });
  it('drops the steps it no longer needs when a button leads up', async () => {
    at(3, went);
    const p = landed(); at(1, went); await p;
    expect(steps()).toBe(1);
    expect(went).not.toHaveBeenCalled();
  });
  it('closes an open card before it leaves the page', async () => {
    const keys = [], hear = (e) => { keys.push(e.key); document.querySelector('.ck').innerHTML = ''; };
    window.addEventListener('keydown', hear);
    at(1, went);
    document.querySelector('.ck').innerHTML = '<div role="dialog"></div>';
    document.body.click(); await tick();
    expect(steps()).toBe(2);
    await back();
    window.removeEventListener('keydown', hear);
    expect(keys).toEqual(['Escape']);
    expect(went).not.toHaveBeenCalled();
    expect(steps()).toBe(1);
  });
});
