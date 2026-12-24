import { describe, it, expect, vi } from 'vitest';
import { spelledOut, turnTimer, tourPacer } from '../src/lib/live.js';
import { openaiEvents } from '../src/lib/live-openai.js';
import { geminiEvents, closeReason, toPcm16 } from '../src/lib/live-gemini.js';

describe('OpenAI events', () => {
  const setup = () => { const on = vi.fn(), send = vi.fn(); return { on, send, ev: openaiEvents({ model: 'gpt-live-1.2', send, on }) }; };
  it('passes on what was heard, said and used', () => {
    const { on, ev } = setup();
    ev.handle({ type: 'session.started' });
    ev.handle({ type: 'session.input_transcript.delta', delta: 'hi' });
    ev.handle({ type: 'session.output_transcript.delta', delta: 'hello' });
    ev.handle({ type: 'session.usage.updated', usage: { seconds: 15 } });
    ev.handle({ type: 'something.new' });
    expect(on.mock.calls.map(([e]) => e.type)).toEqual(['ready', 'heard', 'said', 'usage']);
  });
  it('answers a tool call with its own id, then lets the model go on', () => {
    const { on, send, ev } = setup();
    ev.handle({ type: 'response.event', event: { type: 'response.output_item.done', item: { type: 'function_call', call_id: 'c1', name: 'highlight', arguments: '{"part":"letters"}' } } });
    const tool = on.mock.calls[0][0];
    expect(tool).toMatchObject({ type: 'tool', name: 'highlight', args: { part: 'letters' } });
    tool.reply({ ok: true });
    expect(send.mock.calls[0][0]).toEqual({ type: 'response.item.create', item: { type: 'function_call_output', call_id: 'c1', output: '{"ok":true}' } });
    expect(send.mock.calls[1][0]).toEqual({ type: 'response.create' });
  });
  it('broken tool arguments become an empty call, which the page then refuses', () => {
    const { on, ev } = setup();
    ev.handle({ type: 'response.event', event: { type: 'response.output_item.done', item: { type: 'function_call', call_id: 'c', name: 'highlight', arguments: '{"par' } } });
    expect(on.mock.calls[0][0].args).toEqual({});
  });
  it('closing reports the final count, then ends once', () => {
    const { on, ev } = setup();
    ev.handle({ type: 'session.closed', usage: { seconds: 26 } });
    ev.end('again');
    expect(on.mock.calls.map(([e]) => e.type)).toEqual(['usage', 'closed']);
  });
});

describe('Gemini events', () => {
  const setup = () => { const o = { on: vi.fn(), send: vi.fn(), play: vi.fn(), flush: vi.fn() }; return { ...o, handle: geminiEvents({ model: 'gemini-4-live', ...o }) }; };
  it('plays sound, passes on words and usage, and goes quiet when interrupted', () => {
    const g = setup();
    g.handle({ setupComplete: {} });
    g.handle({ serverContent: { modelTurn: { parts: [{ inlineData: { data: btoa('\x01\x02') } }] }, outputTranscription: { text: 'hi' } }, usageMetadata: { totalTokenCount: 3 } });
    g.handle({ serverContent: { interrupted: true } });
    expect([...g.play.mock.calls[0][0]]).toEqual([1, 2]);
    expect(g.flush).toHaveBeenCalledOnce();
    expect(g.on.mock.calls.map(([e]) => e.type)).toEqual(['ready', 'usage', 'said', 'interrupted']);
  });
  it('answers tools, unless Google has cancelled the call', () => {
    const g = setup();
    g.handle({ toolCall: { functionCalls: [{ id: 'a', name: 'read_page' }, { id: 'b', name: 'next_word', args: {} }] } });
    g.handle({ toolCallCancellation: { ids: ['b'] } });
    g.on.mock.calls.forEach(([e]) => e.reply({ ok: true }));
    expect(g.send.mock.calls).toEqual([[{ toolResponse: { functionResponses: [{ id: 'a', name: 'read_page', response: { ok: true } }] } }]]);
  });
  it('explains why Google hung up', () => {
    expect(closeReason(1008, 'The Gemini API free tier is not available for this project.')).toMatch(/billing set up/);
    expect(closeReason(1011, 'Your prepayment credits are depleted')).toMatch(/out of credit/);
    expect(closeReason(1006, '')).toContain('1006');
  });
  it('turns sound into 16-bit samples without wrapping around', () => {
    expect([...new Int16Array(toPcm16(new Float32Array([0, 1, -1, 2, -2])).buffer)]).toEqual([0, 32767, -32768, 32767, -32768]);
  });
});

describe('timing answers', () => {
  // Play out [from, to, who] stretches of sound, in ms, and collect the measured waits.
  const waits = (...sounds) => {
    const out = [], t = turnTimer({ onAnswer: (ms) => out.push(ms) });
    const end = Math.max(...sounds.map((s) => s[1])) + 1000;
    for (let now = 0; now <= end; now += 40) t.tick(now, sounds.some(([a, b, w]) => w === 'you' && now >= a && now < b) ? 0.1 : 0, sounds.some(([a, b, w]) => w === 'bolt' && now >= a && now < b) ? 0.1 : 0);
    return out;
  };
  it('measures from the end of the question to the start of the answer', () => {
    expect(waits([400, 2000, 'you'], [3200, 5000, 'bolt'])).toEqual([1240]);
  });
  it('counts one answer even with breaths in it, and a second after a second question', () => {
    expect(waits([400, 2000, 'you'], [3000, 4000, 'bolt'], [4400, 6000, 'bolt'], [8000, 9000, 'you'], [9800, 10400, 'bolt'])).toHaveLength(2);
  });
  it('ignores a cough, Bolt speaking first, and Bolt talking over someone', () => {
    expect(waits([1000, 1080, 'you'], [3000, 4000, 'bolt'])).toEqual([]);
    expect(waits([1000, 2000, 'bolt'])).toEqual([]);
    expect(waits([400, 2000, 'you'], [2080, 2600, 'bolt'])).toEqual([]);
  });
});

describe('the guided tour keeps pace with Bolt', () => {
  const setup = () => { const say = vi.fn(), next = vi.fn(); return { say, next, p: tourPacer({ say, next }) }; };
  it('hands over one part at a time and waits until it has been said', () => {
    const { say, next, p } = setup();
    p.moved(0, 'Here is your clue', 0);
    expect(say).toHaveBeenCalledExactlyOnceWith('Here is your clue');
    p.tick(500, true); p.tick(1600, false); // it finished an earlier sentence, not this one
    expect(next).not.toHaveBeenCalled();
    p.heard(' Here is your clue'); p.tick(2500, true); p.tick(3000, false);
    expect(next).not.toHaveBeenCalled();
    p.tick(3600, false);
    expect(next).toHaveBeenCalledOnce();
  });
  it('moves on by itself if Bolt says nothing, and does nothing once it is over', () => {
    const { next, p } = setup();
    p.moved(0, 'one two', 0); p.tick(12001, false);
    expect(next).toHaveBeenCalledOnce();
    p.moved(-1, undefined, 13000); p.tick(60000, false);
    expect(next).toHaveBeenCalledOnce();
  });
});

describe('noticing the answer was given away', () => {
  it('counts a word spelled out loud as help, however it was written down', () => {
    for (const s of ['It’s F, I, S, H.', 'f-i-s-h', 'F I S H!']) expect(spelledOut(s, 'fish')).toBe(true);
    for (const s of ['The word is fish.', 'Is it F, S, H?', 'offish']) expect(spelledOut(s, 'fish')).toBe(false);
    expect(spelledOut('c a t', null)).toBe(false);
  });
});
