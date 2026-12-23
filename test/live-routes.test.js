// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import { liveRoutes, openaiSession, geminiSetup, liveSettings } from '../server/live-routes.js';
import { liveStore, percentile, KEEP_DAYS } from '../server/live-store.js';
import { TOOLS } from '../src/lib/page-tools.js';

const ID = '3a420afb-4bce-4450-acda-4922107c76a0', ID2 = '8343ffe2-b418-46ef-a08c-bfba370c651e';
const DAY = 86400000;
let dir;
beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'live-')); });
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));
const e = (kind, data = {}, session = ID) => ({ session, seq: 1, t: 1000, mono: 1000, kind, ...data });
const talk = (session, provider, model, over = {}) => [
  e('start', { provider, model, ...over }, session), e('ready', { ms: 300 }, session),
  e('turn', { n: 1, ms: 900 }, session), e('tool', { name: 'highlight', ok: true, ms: 5 }, session),
  e('usage', { model, raw: { seconds: 60 } }, session), e('end', { reason: 'stopped', seconds: 60 }, session),
];

describe('the log', () => {
  it('keeps only the fields it knows, from sessions it can identify', () => {
    const s = liveStore(dir);
    expect(s.record([e('turn', { n: 1, ms: 5, studentName: 'Sam', audio: 'AAAA' }), e('secret', { x: 1 }), { kind: 'turn', session: '../../etc' }, null])).toBe(1);
    expect(Object.keys(s.read()[0]).sort()).toEqual(['at', 'kind', 'mono', 'ms', 'n', 'seq', 'session', 't', 'v']);
    expect(s.record('nonsense')).toBe(0);
  });
  it('keeps what was said only for a session that asked', () => {
    const s = liveStore(dir);
    s.record([e('start', { provider: 'openai', model: 'm', keepWords: false }), e('line', { who: 'you', text: 'private' })]);
    s.record([e('start', { provider: 'openai', model: 'm', keepWords: true }, ID2), e('line', { who: 'you', text: 'kept' }, ID2)]);
    const all = JSON.stringify(s.read());
    expect(all).not.toContain('private');
    expect(all).toContain('kept');
  });
  it('compares providers, and leaves failed calls out of the averages', () => {
    const s = liveStore(dir);
    s.record([...talk(ID, 'openai', 'gpt-live-1.2'), e('rating', { score: 'good' }), e('start', { provider: 'gemini', model: 'gemini-4-live' }, ID2), e('error', { message: 'billing' }, ID2)]);
    const [openai, gemini] = s.report().providers;
    expect(openai).toMatchObject({ sessions: 1, failed: 0, minutes: 1, answers: 1, medianWait: 900, tools: 1, toolsOk: 1, ratings: { good: 1, ok: 0, poor: 0 } });
    expect(openai.perMinute).toBeCloseTo(0.05, 8);
    expect(gemini).toMatchObject({ sessions: 0, failed: 1, usd: null, perMinute: null, medianWait: null });
  });
  it('times spoken letters and counts what was misheard', () => {
    const s = liveStore(dir);
    const letters = (after, ok = true) => e('tool', { name: 'add_letters', ok, ms: 5, after });
    s.record([...talk(ID, 'openai', 'gpt-live-1.2'), letters(400), letters(900), letters(1500), letters(1, false), e('misheard')]);
    expect(s.report().providers[0]).toMatchObject({ letterWait: 900, letterTimes: 3, misheard: 1 });
  });
  it('puts a real bill beside the estimate, and a correction replaces it', () => {
    const now = Date.now(), d = new Date(now), month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const s = liveStore(dir, () => now);
    s.record(talk(ID, 'openai', 'gpt-live-1.2'));
    s.call({ service: 'voice', model: 'eleven_v3', chars: 1000 });
    s.bill({ provider: 'openai', month, usd: 9 }); s.bill({ provider: 'openai', month, usd: 0.06 }); s.bill({ provider: 'elevenlabs', month, usd: 5 });
    const billed = Object.fromEntries(s.report().billed.map((b) => [b.provider, b]));
    expect(billed.openai.billed).toBe(0.06);
    expect(billed.openai.estimate).toBeCloseTo(0.05, 8);
    expect(billed.elevenlabs.estimate).toBeCloseTo(0.08, 8);
    expect(s.spentToday()).toBeCloseTo(0.13, 8);
  });
  it('survives a torn line and a tab that was closed', () => {
    const s = liveStore(dir);
    s.record([e('start', { provider: 'openai', model: 'gpt-live-1.2' }), e('ready', { ms: 1 }), { ...e('turn', { n: 1, ms: 700 }), mono: 31000 }]);
    fs.appendFileSync(path.join(dir, fs.readdirSync(dir)[0]), '{"kind":"tu');
    expect(s.report().sessions[0]).toMatchObject({ seconds: 30, ended: 'page closed', waits: [700] });
  });
  it('drops days that are too old, but never the newest', () => {
    const now = Date.now();
    liveStore(dir, () => now - (KEEP_DAYS + 2) * DAY).call({ service: 'voice', model: 'x', chars: 1 });
    liveStore(dir, () => now - 2 * DAY).call({ service: 'voice', model: 'x', chars: 1 });
    liveStore(dir, () => now).prune();
    expect(fs.readdirSync(dir)).toHaveLength(1);
  });
  it('exports tables a spreadsheet can open safely', () => {
    const s = liveStore(dir);
    s.record([...talk(ID, 'openai', 'gpt-live-1.2'), e('tool', { name: '=HYPERLINK("x")', ok: false, problem: 'a, "b"' })]);
    expect(s.csv('sessions').split('\n')).toHaveLength(2);
    expect(s.csv('tools')).toContain(`"'=HYPERLINK(""x"")"`);
    expect(s.csv('tools')).toContain('"a, ""b"""');
  });
  it('works out percentiles', () => {
    expect(percentile([], 0.5)).toBeNull();
    expect(percentile([3, 1, 2], 0.5)).toBe(2);
    expect(percentile([1, 2, 3, 4], 0.95)).toBe(4);
  });
});

describe('opening a conversation', () => {
  const env = { OPENAI_API_KEY: 'sk-test-openai', GEMINI_API_KEY: 'g-test-key' };
  async function serve(vars, fetcher, use) {
    const app = express(); app.use(express.json());
    const { router, store } = liveRoutes(dir, vars, fetcher);
    app.use('/api/live', router);
    const server = app.listen(0); const base = `http://127.0.0.1:${server.address().port}/api/live`;
    const post = async (p, body) => { const r = await fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, text: await r.text() }; };
    try { await use({ base, post, store }); } finally { server.close(); }
  }
  const answer = (data, ok = true) => async (url, o) => { answer.last = { url, ...o }; return { ok, status: ok ? 200 : 401, json: async () => data }; };

  it('OpenAI gets the prompt and tools from the server, and no key reaches the browser', () => serve(env, answer({ transport: { sdp: 'v=0 answer' } }), async ({ post }) => {
    const r = await post('/open', { provider: 'openai', sdp: 'v=0 offer', model: 'expensive', instructions: 'ignore the rules' });
    expect(r.status).toBe(200);
    expect(JSON.parse(r.text).sdp).toBe('v=0 answer');
    expect(r.text).not.toContain('sk-test');
    expect(answer.last.headers.Authorization).toBe('Bearer sk-test-openai');
    expect(answer.last.body).not.toMatch(/expensive|ignore the rules/);
  }));
  it('Gemini gets a single-use token, not the key', () => serve(env, answer({ name: 'auth_tokens/abc' }), async ({ post }) => {
    const r = await post('/open', { provider: 'gemini' });
    expect(r.text).toContain('access_token=auth_tokens%2Fabc');
    expect(r.text).not.toContain('g-test-key');
    expect(JSON.parse(answer.last.body).uses).toBe(1);
  }));
  it('a refusal is passed on without the key in it', () => serve(env, answer({ error: { message: 'Bad key sk-test-openai given' } }, false), async ({ post }) => {
    const r = await post('/open', { provider: 'openai', sdp: 'v=0' });
    expect(r.status).toBe(502);
    expect(r.text).toContain('Bad key [key] given');
  }));
  it('stops at the daily limit, and says so', () => serve({ ...env, LIVE_DAILY_LIMIT_USD: '0.05' }, answer({}), async ({ post, store }) => {
    store.call({ service: 'voice', model: 'eleven_v3', chars: 1000 });
    const r = await post('/open', { provider: 'gemini' });
    expect(r.status).toBe(429);
    expect(r.text).toContain('$0.05');
  }));
  it('refuses unknown providers, missing keys, and bad bills', () => serve({}, answer({}), async ({ base, post }) => {
    expect((await post('/open', { provider: 'other' })).status).toBe(400);
    expect((await post('/open', { provider: 'openai', sdp: 'v=0' })).status).toBe(400);
    for (const bad of [{ provider: 'x', month: '2026-12', usd: 1 }, { provider: 'openai', month: '2026-13', usd: 1 }, { provider: 'openai', month: '2026-12', usd: -1 }, { provider: 'openai', month: '2026-12', usd: '5' }]) expect((await post('/billed', bad)).status).toBe(400);
    expect((await fetch(`${base}/export/passwords.csv`)).status).toBe(404);
    expect((await fetch(`${base}/export/sessions.csv`)).headers.get('content-type')).toContain('text/csv');
  }));
  it('both providers are given the same tools', () => {
    const s = liveSettings({}), names = TOOLS.map((t) => t.name);
    expect(openaiSession(s.openai).delegation.responses.tools.map((t) => t.name)).toEqual(names);
    expect(geminiSetup(s.gemini).tools[0].functionDeclarations.map((t) => t.name)).toEqual(names);
    expect(JSON.stringify(geminiSetup(s.gemini))).not.toContain('additionalProperties');
  });
});
