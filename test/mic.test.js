// The mic bridge lives in index.html, so it is there before anything else loads.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const html = fs.readFileSync(path.join(import.meta.dirname, '../index.html'), 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((s) => s.includes('startRealMic'));
let rec, kinds, cancel;
const toast = () => document.getElementById('toast').textContent;

function load(extra) {
  document.body.innerHTML = '<div id="stage-wrap"><div id="stage"></div></div><div id="toast"></div>';
  window.__micEvents = []; window.__micCtl = null; kinds = [];
  window.VoiceEngine = { cancel: cancel = vi.fn() };
  window.PHON = { parseLetters: (t) => t.toUpperCase().split(' ').filter(Boolean) };
  window.SpeechRecognition = class { constructor() { rec = this; Object.assign(this, extra); this.start = vi.fn(); this.stop = vi.fn(); } };
  new Function(script)();
}
window.addEventListener('miclog', (e) => kinds.push(e.detail.kind));

describe('the mic says it is listening only once it is', () => {
  beforeEach(() => load({ onaudiostart: null }));
  it('waits for the audio, not for the start', () => {
    const ctl = window.startRealMic(() => {}, true);
    expect(cancel).toHaveBeenCalled(); // or the mic hears Bolt
    rec.onstart?.();
    expect([ctl.ready, toast()]).toEqual([false, '']);
    rec.onaudiostart();
    expect(ctl.ready).toBe(true);
    expect(toast()).toMatch(/Listening/);
  });
  it('waits again while spelling restarts after a silence', () => {
    const heard = [], ctl = window.startRealMic((l) => heard.push(l), true);
    rec.onaudiostart(); rec.onend();
    expect(ctl.ready).toBe(false);
    rec.onaudiostart();
    rec.onresult({ results: [Object.assign([{ transcript: 't r' }], { isFinal: true })] });
    expect([ctl.ready, heard.join('')]).toEqual([true, 'TR']);
    expect(kinds.filter((k) => k === 'ready' || k === 'waiting')).toEqual(['ready', 'waiting', 'ready']);
  });
  it('is not ready once stopped, even if the mic opens late', () => {
    const ctl = window.startRealMic(() => {}, true);
    ctl.stop(); rec.onaudiostart();
    expect(ctl.ready).toBe(false);
  });
});

it('goes by the start where there is nothing better, as in the TV app', () => {
  load({ onstart: null });
  const ctl = window.startRealMic(() => {}, false);
  expect(ctl.ready).toBe(false);
  rec.onstart();
  expect(ctl.ready).toBe(true);
});
