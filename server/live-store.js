/* live-store.js — the record of what AI use happened and what it cost.
     <dir>/events-YYYY-MM-DD.jsonl   one line per event, append-only
   Raw provider usage reports are kept exactly as received; costs are worked out from them
   when a report is read, so a price correction also corrects the past.
   Never stored: audio, API keys, student names. What was SAID is stored only for a session
   that asked for it. Rules: docs/specs/live-helper.md. */
import fs from 'node:fs';
import path from 'node:path';
import { RATE_CARD, sessionCost, tokenCost, charCost } from '../src/lib/live-cost.js';

export const KEEP_DAYS = 90;
export const KEEP_BYTES = 50 * 1024 * 1024;
const FILE = /^events-(\d{4}-\d{2}-\d{2})\.jsonl$/;
const SESSION = /^[a-f0-9-]{36}$/;

// The only fields kept, by kind. Anything else a caller sends is dropped.
const FIELDS = {
  start: ['provider', 'model', 'helper', 'voice', 'rates', 'prompt', 'screen', 'keepWords'],
  ready: ['ms'],
  turn: ['n', 'ms'],
  interrupted: [],
  tool: ['name', 'ok', 'ms', 'after', 'screen', 'problem'], // after: ms since the player stopped speaking
  usage: ['model', 'raw'],
  line: ['who', 'text'],
  error: ['message'],
  end: ['reason', 'seconds', 'micSeconds', 'voiceSeconds', 'dropped'],
  rating: ['score'],
  misheard: [], // pressed by the person testing
};

const short = (v) => (typeof v === 'string' ? v.slice(0, 500) : v);
const day = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export function percentile(list, q) {
  if (!list.length) return null;
  const s = [...list].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.ceil(q * s.length) - 1)];
}

export function liveStore(dir, now = Date.now) {
  const keepWords = new Set(); // sessions that asked for what was said to be saved

  const append = (events) => {
    if (!events.length) return;
    fs.mkdirSync(dir, { recursive: true });
    fs.appendFileSync(path.join(dir, `events-${day(now())}.jsonl`), events.map((e) => `${JSON.stringify({ v: 1, at: now(), ...e })}\n`).join(''));
  };

  // Events from the browser. Returns how many were kept.
  function record(events) {
    const kept = [];
    for (const e of Array.isArray(events) ? events.slice(0, 500) : []) {
      const fields = e && FIELDS[e.kind];
      if (!fields || !SESSION.test(String(e.session))) continue;
      if (e.kind === 'start' && e.keepWords === true) keepWords.add(e.session);
      if (e.kind === 'line' && !keepWords.has(e.session)) continue;
      if (e.kind === 'usage' && JSON.stringify(e.raw ?? null).length > 8000) continue;
      const row = { session: e.session, seq: Number(e.seq) || 0, t: Number(e.t) || null, mono: Number(e.mono) || null, kind: e.kind };
      for (const f of fields) if (e[f] !== undefined) row[f] = short(e[f]);
      kept.push(row);
    }
    append(kept);
    return kept.length;
  }

  function read() {
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir).filter((f) => FILE.test(f)).sort().flatMap((f) => fs.readFileSync(path.join(dir, f), 'utf8').split('\n').flatMap((line) => {
      if (!line.trim()) return [];
      try { return [JSON.parse(line)]; } catch { return []; } // a torn last line loses one event
    }));
  }

  // Oldest days go first, by age and then by size.
  function prune() {
    if (!fs.existsSync(dir)) return;
    const files = fs.readdirSync(dir).filter((f) => FILE.test(f)).sort().map((f) => ({ f, size: fs.statSync(path.join(dir, f)).size }));
    const oldest = `events-${day(now() - KEEP_DAYS * 86400000)}.jsonl`;
    let total = files.reduce((n, x) => n + x.size, 0);
    for (const { f, size } of files.slice(0, -1)) {
      if (f >= oldest && total <= KEEP_BYTES) break;
      fs.unlinkSync(path.join(dir, f)); total -= size;
      console.log(`[live] removed old log ${f}`);
    }
  }

  function report() {
    const events = read();
    const bySession = new Map();
    const calls = [], bills = [];
    for (const e of events) {
      if (e.kind === 'call') calls.push(e);
      else if (e.kind === 'billed') bills.push(e);
      else if (e.session) (bySession.get(e.session) || bySession.set(e.session, []).get(e.session)).push(e);
    }
    const sessions = [...bySession.values()].map(summarizeSession).filter(Boolean).sort((a, b) => b.at - a.at);

    const providers = ['openai', 'gemini'].map((provider) => {
      const mine = sessions.filter((s) => s.provider === provider);
      const worked = mine.filter((s) => s.connected);
      const waits = worked.flatMap((s) => s.waits), priced = worked.filter((s) => s.cost.usd != null);
      const usd = priced.length ? priced.reduce((n, s) => n + s.cost.usd, 0) : null;
      const minutes = priced.reduce((n, s) => n + (s.seconds || 0), 0) / 60;
      const turns = priced.reduce((n, s) => n + s.waits.length, 0);
      const count = (k) => worked.reduce((n, s) => n + s[k], 0);
      return {
        provider, sessions: worked.length, failed: mine.length - worked.length, unpriced: worked.length - priced.length,
        minutes, usd, perMinute: usd != null && minutes > 0 ? usd / minutes : null, perAnswer: usd != null && turns ? usd / turns : null,
        answers: waits.length, medianWait: percentile(waits, 0.5), slowWait: percentile(waits, 0.95),
        tools: count('tools'), toolsOk: count('toolsOk'), misheard: count('misheard'),
        letterWait: percentile(worked.flatMap((s) => s.letterWaits), 0.5), letterTimes: worked.reduce((n, s) => n + s.letterWaits.length, 0),
        ratings: Object.fromEntries(['good', 'ok', 'poor'].map((r) => [r, worked.filter((s) => s.rating === r).length])),
      };
    });

    const services = Object.values(calls.reduce((all, c) => {
      const row = all[`${c.service} ${c.model}`] ||= { service: c.service, model: c.model, calls: 0, chars: 0, usd: 0, unpriced: 0 };
      const usd = callCost(c);
      row.calls++; row.chars += c.chars || 0;
      if (usd == null) row.unpriced++; else row.usd += usd;
      return all;
    }, {}));

    // What each provider says it charged, beside our estimate for the same month.
    const latest = new Map(bills.map((b) => [`${b.provider} ${b.month}`, b])); // a correction replaces
    const billed = [...latest.values()].map((b) => {
      const inMonth = (ms) => day(ms).startsWith(b.month);
      const estimate = b.provider === 'elevenlabs' ? 0 : sessions.filter((s) => s.provider === b.provider && inMonth(s.at)).reduce((n, s) => n + (s.cost.usd || 0), 0);
      const other = calls.filter((c) => RATE_CARD.models[c.model]?.provider === b.provider && inMonth(c.at)).reduce((n, c) => n + (callCost(c) || 0), 0);
      return { provider: b.provider, month: b.month, billed: b.usd, estimate: estimate + other };
    }).sort((a, b) => b.month.localeCompare(a.month));

    return { sessions, providers, services, billed, today: spentOn(events, day(now())), rates: { revision: RATE_CARD.revision, checked: RATE_CARD.checked } };
  }

  function spentOn(events, date) {
    const mine = events.filter((e) => day(e.at) === date);
    const groups = new Map();
    for (const e of mine) if (e.session) (groups.get(e.session) || groups.set(e.session, []).get(e.session)).push(e);
    return [...groups.values()].map(summarizeSession).reduce((n, s) => n + (s?.cost.usd || 0), 0)
      + mine.filter((e) => e.kind === 'call').reduce((n, c) => n + (callCost(c) || 0), 0);
  }

  return {
    record, read, prune, report,
    call: (c) => append([{ kind: 'call', ...c }]),
    bill: (b) => append([{ kind: 'billed', ...b }]),
    spentToday: () => spentOn(read(), day(now())),
    csv(table) { return toCsv(table, read()); },
  };
}

const callCost = (c) => (c.chars != null ? charCost(c.model, c.chars) : tokenCost(c.model, c.usage, c.at));

export function summarizeSession(events) {
  const start = events.find((e) => e.kind === 'start');
  if (!start) return null;
  const of = (kind) => events.filter((e) => e.kind === kind);
  const end = of('end')[0], ready = of('ready')[0], tools = of('tool');
  const last = events.reduce((m, e) => Math.max(m, e.mono || 0), 0);
  // A tab that was closed never says goodbye; the last thing it logged is the best we have.
  const seconds = end?.seconds ?? (ready ? Math.max(0, Math.round((last - ready.mono) / 1000)) : 0);
  const cost = ready ? sessionCost(start.model, of('usage'), { seconds, micSeconds: end?.micSeconds, voiceSeconds: end?.voiceSeconds }) : { usd: 0, voice: 0, helper: 0, byTime: null };
  return {
    id: start.session, at: start.at, provider: start.provider, model: start.model, helper: start.helper || null, voice: start.voice,
    rates: start.rates, connected: !!ready, connectMs: ready?.ms ?? null, seconds, ended: end ? end.reason : 'page closed',
    waits: of('turn').map((t) => t.ms), interrupted: of('interrupted').length,
    tools: tools.length, toolsOk: tools.filter((t) => t.ok).length, misheard: of('misheard').length,
    letterWaits: tools.filter((t) => t.ok && t.name === 'add_letters' && t.after != null).map((t) => t.after),
    errors: of('error').map((e) => e.message), rating: of('rating').at(-1)?.score || null, cost,
    events: events.filter((e) => e.kind !== 'usage').map(({ kind, t, name, ok, ms, problem, message, who, text, reason, score }) => ({ kind, t, name, ok, ms, problem, message, who, text, reason, score })),
  };
}

// ── Export ───────────────────────────────────────────────────────────────────
const cell = (v) => {
  let s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
  if (/^[=+\-@\t\r]/.test(s) && typeof v !== 'number') s = `'${s}`; // a spreadsheet would run it as a formula
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const table = (columns, rows) => [columns.join(','), ...rows.map((r) => columns.map((c) => cell(r[c])).join(','))].join('\n');
const iso = (ms) => (ms ? new Date(ms).toISOString() : '');

export const TABLES = ['sessions', 'turns', 'tools', 'usage', 'calls'];
function toCsv(name, events) {
  if (name === 'sessions') {
    const groups = new Map();
    for (const e of events) if (e.session) (groups.get(e.session) || groups.set(e.session, []).get(e.session)).push(e);
    return table(['session', 'started', 'provider', 'model', 'helper', 'voice', 'connect_ms', 'seconds', 'ended', 'answers', 'median_wait_ms', 'slow_wait_ms', 'median_letter_wait_ms', 'misheard', 'tools', 'tools_ok', 'rating', 'estimate_usd', 'voice_usd', 'helper_usd', 'estimate_by_time_usd', 'rate_card', 'errors'],
      [...groups.values()].map(summarizeSession).filter(Boolean).map((s) => ({
        session: s.id, started: iso(s.at), provider: s.provider, model: s.model, helper: s.helper, voice: s.voice, connect_ms: s.connectMs, seconds: s.seconds, ended: s.ended,
        answers: s.waits.length, median_wait_ms: percentile(s.waits, 0.5), slow_wait_ms: percentile(s.waits, 0.95), median_letter_wait_ms: percentile(s.letterWaits, 0.5), misheard: s.misheard, tools: s.tools, tools_ok: s.toolsOk, rating: s.rating,
        estimate_usd: s.cost.usd, voice_usd: s.cost.voice, helper_usd: s.cost.helper, estimate_by_time_usd: s.cost.byTime, rate_card: s.rates, errors: s.errors.join(' | '),
      })));
  }
  const rows = (kind) => events.filter((e) => e.kind === kind).map((e) => ({ ...e, time: iso(e.t || e.at) }));
  if (name === 'turns') return table(['session', 'time', 'n', 'ms'], rows('turn'));
  if (name === 'tools') return table(['session', 'time', 'screen', 'name', 'ok', 'ms', 'after', 'problem'], rows('tool'));
  if (name === 'usage') return table(['session', 'time', 'model', 'raw'], rows('usage'));
  return table(['time', 'service', 'model', 'ok', 'ms', 'chars', 'usage', 'estimate_usd'], rows('call').map((c) => ({ ...c, estimate_usd: callCost(c) })));
}
