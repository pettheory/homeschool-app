// The mic bridge lives in index.html, so it is there before anything else loads.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const html = fs.readFileSync(path.join(import.meta.dirname, '../index.html'), 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((s) => s.includes('startRealMic'));
let rec, kinds, cancel;
const toast = () => document.getElementById('toast').textContent;

function load(extra) {
  document.body.innerHTML = '<div id="stage-wrap"><div id="stage"></div></div><div id="toast"></div>';
  window.__micEvents = []; window.__micCtl = window.__micLast = null; delete window.Ears; kinds = [];
  window.VoiceEngine = { cancel: cancel = vi.fn() };
  window.PHON = { lettersFrom: ([t]) => (t === 'laugh' ? [] : t.toUpperCase().split(' ').filter(Boolean)) };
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

describe('with the page keeping the mic', () => {
  let open;
  const tick = () => new Promise((r) => setTimeout(r, 0));
  beforeEach(() => {
    load({ onaudiostart: null });
    window.Ears = { fits: () => true, open: vi.fn(() => new Promise((ok, no) => { open = { ok, no }; })), feed: vi.fn(() => 'track'), between: vi.fn(), rest: vi.fn() };
  });
  it('gives the recognizer the page’s sound, and never goes deaf in between', async () => {
    const ctl = window.startRealMic(() => {}, true);
    expect(rec.start).not.toHaveBeenCalled();
    open.ok(); await tick(); await tick();
    expect(ctl.ready).toBe(true);
    expect(rec.start).toHaveBeenCalledWith('track');
    rec.onend();
    expect(ctl.ready).toBe(true);
    expect(window.Ears.between).toHaveBeenCalledWith(true);
    expect(rec.start).toHaveBeenCalledTimes(2);
  });
  it('waits for the last recognizer to finish before starting the next', async () => {
    window.startRealMic(() => {}, true); open.ok(); await tick(); await tick();
    const old = rec;
    window.startRealMic(() => {}, true); open.ok(); await tick(); await tick();
    expect(old.stop).toHaveBeenCalled();
    expect(rec.start).not.toHaveBeenCalled();
    old.onend(); await tick(); await tick();
    expect(rec.start).toHaveBeenCalled();
  });
  it('says the mic is blocked, and lets the recognizer try alone if it only failed', async () => {
    window.startRealMic(() => {}, true); open.no(Object.assign(new Error('no'), { name: 'NotAllowedError' })); await tick(); await tick();
    expect([toast(), window.__micCtl, rec.start.mock.calls.length]).toEqual([expect.stringMatching(/blocked/), null, 0]);
    window.startRealMic(() => {}, true); open.no(new Error('busy')); await tick(); await tick();
    expect(rec.start).toHaveBeenCalledWith();
  });
  it('says when it heard something that was not a letter, once', async () => {
    const heard = [], unclear = vi.fn(), final = (t) => Object.assign([{ transcript: t }], { isFinal: true });
    window.startRealMic((l) => heard.push(l), true, { onUnclear: unclear }); open.ok(); await tick();
    rec.onresult({ results: [final('laugh')] }); rec.onresult({ results: [final('laugh'), final('r')] });
    expect([unclear.mock.calls, heard]).toEqual([[['laugh']], ['R']]);
  });
});

describe('spelling slowly on a TV', () => {
  beforeEach(() => load({ onstart: null }));
  it('asks again when a sound was heard but not understood, and says nothing after a silence', () => {
    const unclear = vi.fn(), ctl = window.startRealMic(() => {}, true, { onUnclear: unclear });
    rec.onstart(); rec.onerror({ error: 'no-speech' }); rec.onend();
    expect(unclear).not.toHaveBeenCalled();
    rec.onstart(); rec.onnomatch({}); rec.onend();
    expect(unclear.mock.calls).toEqual([['']]);
    ctl.stop(); rec.onnomatch({});
    expect(unclear).toHaveBeenCalledTimes(1);
  });
  it('keeps going when several sounds in one session weren’t understood', () => {
    const unclear = vi.fn(), heard = [], ctl = window.startRealMic((L) => heard.push(L), true, { onUnclear: unclear });
    const say = (...said) => rec.onresult({ results: said.map((transcript) => Object.assign([{ transcript }], { isFinal: true })) });
    rec.onstart(); say('k'); rec.onnomatch({}); say('k', 't'); rec.onnomatch({}); say('k', 't', 'c');
    expect([heard, unclear.mock.calls.length, ctl.active, rec.start.mock.calls.length]).toEqual([['K', 'T', 'C'], 2, true, 1]);
  });
  describe('when nobody is talking', () => {
    const silence = () => { rec.onstart(); rec.onerror({ error: 'no-speech' }); rec.onend(); };
    const letter = (transcript) => rec.onresult({ results: [Object.assign([{ transcript }], { isFinal: true })] });
    beforeEach(() => { window.FamilyOSEars = {}; });
    afterEach(() => { delete window.FamilyOSEars; });
    it('listens again once, then stops and says so', () => {
      const onQuiet = vi.fn(), ctl = window.startRealMic(() => {}, true, { onQuiet });
      silence(); expect([ctl.active, onQuiet.mock.calls.length]).toEqual([true, 0]);
      silence(); expect([ctl.active, onQuiet.mock.calls.length, window.__micCtl]).toEqual([false, 1, null]);
      expect([rec.start.mock.calls.length, kinds.at(-1)]).toEqual([2, 'stop']);
    });
    it('starts counting again after a letter, or a sound it couldn’t make out', () => {
      const ctl = window.startRealMic(() => {}, true, {});
      silence(); rec.onstart(); letter('k'); rec.onend(); expect(ctl.active).toBe(true);
      rec.onstart(); rec.onnomatch({}); rec.onend(); expect(ctl.active).toBe(true);
      silence(); expect(ctl.active).toBe(false);
    });
    it('doesn’t listen again once the answer is all in', () => {
      const ctl = window.startRealMic(() => {}, true, { isFull: () => true });
      rec.onstart(); letter('k'); rec.onend();
      expect([ctl.active, rec.start.mock.calls.length]).toEqual([false, 1]);
    });
    it('keeps listening on a computer, where opening again makes no sound', () => {
      delete window.FamilyOSEars;
      const ctl = window.startRealMic(() => {}, true, { isFull: () => true });
      silence(); silence(); silence();
      expect(ctl.active).toBe(true);
    });
  });
  it('tells the TV app that letters are coming, and nobody else', () => {
    window.startRealMic(() => {}, true); expect(rec.phrases).toBeUndefined();
    window.FamilyOSEars = {};
    window.startRealMic(() => {}, true); expect(rec.phrases.map((p) => p.phrase).join('')).toBe('abcdefghijklmnopqrstuvwxyz');
    window.startRealMic(() => {}, false); expect([rec.phrases, rec.onnomatch]).toEqual([undefined, undefined]);
    delete window.FamilyOSEars;
  });
});

it('goes by the start where there is nothing better, as in the TV app', () => {
  load({ onstart: null });
  const ctl = window.startRealMic(() => {}, false);
  expect(ctl.ready).toBe(false);
  rec.onstart();
  expect(ctl.ready).toBe(true);
});
