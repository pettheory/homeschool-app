import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import '../src/lib/words.js';
import '../src/lib/word-art.js';
import { THEMES, THEME_IDS, WEEKLY, themeFor, themeOfWeek, guestAt } from '../src/lib/themes.js';
import '../src/screens/comic-kit.jsx';
import '../src/screens/party.jsx';

const on = (y, m, d, h = 12) => new Date(y, m - 1, d, h).getTime();
// How far apart two colours are, the way WCAG measures it. 4.5 is enough for any text.
const light = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [.2126, .7152, .0722][i], 0);
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

describe('themes', () => {
  it.each(THEMES.map((t) => [t.name, t]))('%s has drawings, words and colours that work', (_, t) => {
    expect(t.guests).toHaveLength(3);
    for (const [name, comes] of t.guests) { expect(window.WordArt.pic(name)[1]).toMatch(/^</); expect(['hop', 'fly', 'rise', 'land']).toContain(comes); }
    for (const w of t.words) expect(window.WORDS.find(w)?.level).toBeGreaterThan(0);
    expect(contrast(t.main, '#ffffff')).toBeGreaterThan(4.5);
    for (const behind of [t.page, t.now, ...(t.dot ? [t.dot, t.scene.bg] : [])]) expect(contrast(behind, '#111111')).toBeGreaterThan(7);
  });
  it('each one but the plain one has new words at every level', () => {
    for (const t of THEMES.slice(1)) for (const level of [1, 2, 3, 4, 5, 6]) expect(t.words.some((w) => window.WORDS.find(w).level === level)).toBe(true);
  });
  it('changes every Monday, on the family’s own clock, and goes round them all', () => {
    const week = [28, 29, 30, 31, 32, 33, 34].map((d) => themeOfWeek(on(2026, 12, d)).id);
    expect(new Set(week).size).toBe(1);
    expect(themeOfWeek(on(2026, 12, 27, 23)).id).not.toBe(week[0]);
    expect(themeOfWeek(on(2026, 12, 28, 0)).id).toBe(week[0]);
    expect(themeOfWeek(on(2027, 1, 4, 0)).id).not.toBe(week[0]);
    expect(new Set([0, 7, 14, 21].map((d) => themeOfWeek(on(2027, 1, 4 + d)).id)).size).toBe(THEMES.length);
  });
  it('the clocks changing doesn’t move the day', () => {
    for (const [m, d] of [[3, 14], [11, 1]]) { // a Sunday, both years it matters here
      const sunday = [1, 12, 23].map((h) => themeOfWeek(on(2027, m, d - (new Date(2027, m - 1, d).getDay()), h)).id);
      expect(new Set(sunday).size).toBe(1);
    }
  });
  it('keeps to the one that was picked, and falls back to the week’s', () => {
    expect(themeFor('princess').id).toBe('princess');
    expect(themeFor(WEEKLY, on(2026, 12, 29))).toBe(themeOfWeek(on(2026, 12, 29)));
    for (const odd of [undefined, 'gone']) expect(themeFor(odd, on(2026, 12, 29))).toBe(themeOfWeek(on(2026, 12, 29)));
    expect(THEME_IDS).toEqual(['week', 'comic', 'princess', 'space', 'ocean']); // saved with students
  });
  it('visitors take turns', () => { expect([0, 1, 2, 3].map((n) => guestAt(THEMES[1], n)[0])).toEqual(['princess', 'castle', 'butterfly', 'princess']); });
});

describe('the celebration', () => {
  let root;
  const show = (theme, props) => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    document.body.innerHTML = '<div id="here"></div>';
    root = createRoot(document.getElementById('here'));
    React.act(() => root.render(React.createElement(window.Theme.Provider, { value: themeFor(theme) }, React.createElement(window.Party, props))));
    return document.querySelector('[data-party]');
  };
  const guests = (el) => [...el.querySelectorAll('[data-guest]')].map((g) => g.dataset.guest);
  afterEach(() => { React.act(() => root.unmount()); });

  it('brings one visitor, and gets in nobody’s way', () => {
    const el = show('ocean', { n: 1 });
    expect(guests(el)).toEqual(['turtle']);
    expect(el.style.pointerEvents).toBe('none');
    expect(el.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelectorAll('button, a, input, [role="dialog"]')).toHaveLength(0); // nothing for a remote to land on, or to hold up Next
  });
  it('without motion, leaves only the visitor', () => {
    const flying = [...show('princess', { n: 0 }).querySelectorAll('svg')].filter((s) => s.style.animation.includes('pyBit'));
    expect(flying.length).toBeGreaterThan(10);
    expect(flying.every((s) => s.style.opacity === '0')).toBe(true);
  });
  it('brings two at the end of a round', () => { expect(guests(show('space', { big: true }))).toEqual(['rocket', 'planet']); });
});
