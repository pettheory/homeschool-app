import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import '../src/lib/words.js';
import '../src/lib/math.js';
import '../src/lib/students.js';
import '../src/lib/records.js';
import { playClock, usePlayTime } from '../src/lib/play-time.js';

const R = window.Records;
const on = (day, h = 10, m = 0) => new Date(2026, 0, day, h, m).getTime(); // local time, as a family reads it
const answer = (at, word, skill = 'spelling', more = {}) => ({ at, word, skill, outcome: 'correct', misses: 0, hinted: false, level: 2, ...more });

describe('the practice clock', () => {
  const run = (c, from, to, showing = true) => { for (let t = from; t <= to; t += 1000) c.tick(t, showing); };
  it('counts whole seconds and keeps what is left of one', () => {
    const c = playClock(); c.touch(0);
    c.tick(0, true); c.tick(1600, true);
    expect(c.take()).toBe(1);
    c.tick(2000, true);
    expect(c.take()).toBe(1); // .6 left over + .4
  });
  it('stops after a quiet minute and starts again at the next sign of life', () => {
    const c = playClock(); c.touch(0);
    run(c, 0, 3600000); // an hour left open
    expect(c.take()).toBe(60);
    c.touch(3600000); run(c, 3601000, 3610000);
    expect(c.take()).toBe(10);
  });
  it('leaves out a hidden page and a computer that slept', () => {
    const c = playClock(); c.touch(0);
    run(c, 0, 10000, false);
    expect(c.take()).toBe(0);
    c.touch(10000); c.tick(40000, true); // 30 s with no ticks
    expect(c.take()).toBe(0);
  });
});

describe('time during a round', () => {
  let root, saved;
  const Round = ({ playing }) => { usePlayTime(playing, (...a) => saved.push(a)); return null; };
  const show = (playing) => flushSync(() => root.render(React.createElement(Round, { playing })));
  beforeEach(() => { vi.useFakeTimers(); saved = []; root = createRoot(document.createElement('div')); });
  afterEach(() => { flushSync(() => root.unmount()); vi.useRealTimers(); });
  const pass = (s, alive = true) => { for (let i = 0; i < s; i++) { if (alive && i % 20 === 0) window.dispatchEvent(new Event('pointerdown')); vi.advanceTimersByTime(1000); } };

  it('is saved every half minute, and the rest when the round ends', () => {
    show({ id: 'a', skill: 'reading', step: 0 }); pass(70);
    expect(saved).toEqual([['a', 'reading', 30], ['a', 'reading', 30]]);
    show(null); expect(saved[2]).toEqual(['a', 'reading', 10]);
    pass(120); expect(saved).toHaveLength(3); // nothing outside a round
  });
  it('goes to the skill being practised', () => {
    show({ id: 'a', skill: 'reading', step: 0 }); pass(12);
    show({ id: 'a', skill: 'spelling', step: 1 }); pass(8);
    show(null);
    expect(saved).toEqual([['a', 'reading', 12], ['a', 'spelling', 8]]);
  });
  it('is saved when the page closes', () => {
    show({ id: 'a', skill: 'reading', step: 0 }); pass(9);
    window.dispatchEvent(new Event('pagehide'));
    expect(saved).toEqual([['a', 'reading', 9]]);
  });
  it('counts reading aloud, but not a mic that only hears errors', () => {
    show({ id: 'a', skill: 'reading', step: 0 });
    const mic = (kind) => window.dispatchEvent(new CustomEvent('miclog', { detail: { kind } }));
    const total = () => saved.reduce((n, s) => n + s[2], 0);
    for (let i = 0; i < 4; i++) { pass(45, false); mic('interim'); }
    expect(total()).toBe(180);
    for (let i = 0; i < 4; i++) { pass(45, false); mic('error'); }
    expect(total()).toBe(240); // one quiet minute, then nothing
  });
  it('is never kept for a guest', () => { show(null); pass(60); expect(saved).toEqual([]); });
});

describe('a student’s record', () => {
  const time = [{ at: on(5, 10), skill: 'reading', seconds: 90 }, { at: on(5, 11), skill: 'spelling', seconds: 45 }, { at: on(8), skill: 'spelling', seconds: 600 }];
  const attempts = [answer(on(5), 'fish'), answer(on(5), 'ship', 'reading', { outcome: 'incorrect', level: 3 }), answer(on(8), 'fish'), answer(on(15), 'fish'), answer(on(15, 23, 59), 'duck', 'spelling', { misses: 1, level: 3 })];
  const rows = R.days({ attempts, time });

  it('has one row per day, newest first', () => {
    expect(rows.map((r) => r.day)).toEqual(['2026-01-15', '2026-01-08', '2026-01-05']);
    expect(rows[2]).toMatchObject({ seconds: { reading: 90, spelling: 45, math: 0 }, answers: { reading: 1, spelling: 1, math: 0 }, firstTry: 1, levels: { reading: 3, spelling: 2 } });
  });
  it('shows the day a word was learned, once, and the level that day ended on', () => {
    expect(rows[0].learned.map((l) => l.word)).toEqual(['fish']);
    expect(rows[1].learned).toEqual([]);
    expect(rows[0].levels).toEqual({ spelling: 3 });
  });
  it('adds up', () => {
    expect(R.totals(rows)).toEqual({ days: 3, seconds: 735, reading: 90, spelling: 645, math: 0, answers: 5, firstTry: 3, learned: 1 });
    expect(R.totals([])).toMatchObject({ days: 0, seconds: 0 });
    const glance = (seconds) => R.totals(R.days({ attempts: [], time: [{ at: on(5), skill: 'reading', seconds }] })).days;
    expect([glance(20), glance(60)]).toEqual([0, 1]);
  });
  it('picks days by week (from Sunday), month and year', () => {
    const now = on(15); // a Thursday
    expect(['week', 'month', 'year', 'all'].map((r) => R.startOf(r, now))).toEqual(['2026-01-11', '2026-01-01', '2026-01-01', '']);
  });
  it('says time plainly, and doesn’t call missing time zero', () => {
    expect([0, 20, 90, 3540, 3600, 5100].map(R.spell)).toEqual(['–', 'under 1 min', '2 min', '59 min', '1 h', '1 h 25 min']);
  });
  it('saves files a spreadsheet can read, oldest first', () => {
    const lines = R.daysFile('Ada', rows).split('\r\n');
    expect(lines).toHaveLength(4);
    for (const l of lines) expect(l.split(',')).toHaveLength(18);
    expect(lines[1]).toBe('Ada,2026-01-05,2.3,1.5,0.8,,2,1,1,0,1,0,,3,2,,,0');
    expect(lines[3]).toBe('Ada,2026-01-15,,,,,2,0,2,0,1,1,fish (spelling),,3,,,0');
    const all = R.answersFile('=Bad, "name"', attempts).split('\r\n');
    expect(all).toHaveLength(6);
    expect(all[2]).toBe(`"'=Bad, ""name""",2026-01-05,10:00,Reading,ship,Not yet,0,No,3`);
    expect(all[5]).toContain('23:59,Spelling,duck,Right with help,1,No,3');
  });
  it('keeps math beside the rest, written the way it looks on the page', () => {
    const sums = [5, 8, 15].map((d) => answer(on(d), '6x15', 'math', { level: 5 })), log = [{ at: on(15), skill: 'math', seconds: 120 }];
    const [last] = R.days({ attempts: sums, time: log });
    expect(last).toMatchObject({ seconds: { math: 120 }, answers: { math: 1 }, levels: { math: 5 } });
    expect(R.totals(R.days({ attempts: sums, time: log }))).toMatchObject({ days: 3, seconds: 120, math: 120, answers: 3, learned: 1 });
    expect(R.daysFile('Ada', [last]).split('\r\n')[1]).toBe('Ada,2026-01-15,2,,,2,1,0,0,1,1,1,6 × 15 (math),,,5,,0');
    expect(R.answersFile('Ada', sums).split('\r\n')[1]).toContain('Math,6 × 15,Right first time');
  });
});
