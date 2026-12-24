import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// eval-policy.js is an IIFE that attaches window.EvalPolicy (no exports) — import for side-effects.
import '../src/lib/eval-policy.js';

const EvalPolicy = window.EvalPolicy;

const readSrc = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');

describe('eval policy — per-mode AI grading', () => {
  it('exposes window.EvalPolicy.usesAIJudge', () => {
    expect(typeof EvalPolicy.usesAIJudge).toBe('function');
  });

  // The non-negotiable guardrail (CLAUDE.md · Pedagogy & AI usage):
  // AI grades reading only; spelling is always deterministic.
  it('spelling is NEVER graded by AI', () => {
    expect(EvalPolicy.usesAIJudge('spelling')).toBe(false);
  });
  it('math is NEVER graded by AI', () => {
    for (const mode of ['math', 'tray', 'frog', 'shop', 'all']) expect(EvalPolicy.usesAIJudge(mode)).toBe(false);
  });
  it('reading MAY be graded by AI', () => {
    expect(EvalPolicy.usesAIJudge('reading')).toBe(true);
  });
  it('nothing a student says goes to the AI judge', () => {
    expect(EvalPolicy.usesAIJudge('reading', { student: true })).toBe(false);
    expect(EvalPolicy.usesAIJudge('reading', { student: false })).toBe(true);
  });
  it('fails closed for unknown / unset modes', () => {
    expect(EvalPolicy.usesAIJudge('mixed')).toBe(false);
    expect(EvalPolicy.usesAIJudge(undefined)).toBe(false);
    expect(EvalPolicy.usesAIJudge('')).toBe(false);
  });
});

// Source-level guardrails: prove the WIRING matches the policy, so a future edit
// can't silently route AI into spelling or ungate the reading judge.
describe('eval policy — wiring guardrails', () => {
  const hud = readSrc('../src/screens/reading.jsx');
  const spelling = readSrc('../src/screens/spelling.jsx');
  const setup = readSrc('../src/screens/setup.jsx');

  it('reading gates the LLM judge behind EvalPolicy.usesAIJudge', () => {
    expect(hud).toMatch(/EvalPolicy\.usesAIJudge\(\s*['"]reading['"],\s*\{ student: !!config\.student \}\)/);
    expect(hud).toContain('Judge.evalReading');
  });

  it('spelling has NO LLM judge or realtime evaluation path', () => {
    expect(spelling).not.toMatch(/\bJudge\b/);
    expect(spelling).not.toMatch(/evalReading/);
    expect(spelling).not.toMatch(/realtime/i);
    // spelling's only verdict authority is the deterministic engine, via the letter bank
    expect(spelling).toContain('LetterBank.grade');
    const bank = readSrc('../src/lib/letter-bank.js');
    expect(bank).toContain('PHON.evalSpelling');
    expect(bank).not.toMatch(/\bJudge\b|fetch\(|realtime/i);
  });

  it('math has NO LLM judge or realtime evaluation path', () => {
    for (const f of ['lib/math.js', 'screens/math-kit.jsx', 'screens/math-tray.jsx', 'screens/math-frog.jsx', 'screens/math-shop.jsx']) {
      expect(readSrc(`../src/${f}`)).not.toMatch(/\bJudge\b|fetch\(|realtime/i);
    }
  });

  it('the round choices tell grown-ups that spelling is never checked by an AI', () => {
    expect(setup).toMatch(/Spelling is always checked by the game’s own rules, never by an AI/);
  });

  it('live conversation is only offered in guest rounds, and ends when they do', () => {
    const app = readSrc('../src/App.jsx');
    expect(app).toMatch(/\{testing && <window\.LivePanel/);
    expect(app).toMatch(/if \(!testing\) window\.Live\.stop\(\)/);
    expect(app).toMatch(/setTesting\(false\); setStudent\(s\)/);
  });
});
