import { describe, it, expect } from 'vitest';
import { RATE_CARD, tokenCost, charCost, sessionCost } from '../src/lib/live-cost.js';

// Real usage reports, as OpenAI sent them on 2026-12-23.
const HELPER = { model: 'gpt-6-luna', raw: { id: 'resp_a', usage: { input_tokens: 605, input_tokens_details: { cached_tokens: 0 }, output_tokens: 36, output_tokens_details: { reasoning_tokens: 17 }, total_tokens: 641 } } };
const CACHED = { input_tokens: 2434, input_tokens_details: { cached_tokens: 2112, cache_write_tokens: 319, cache_write_tokens_details: { ttl_30m_tokens: 319, ttl_12h_tokens: 0 } }, output_tokens: 17 };
const voice = (seconds) => ({ model: 'gpt-live-1.2', raw: { active_seconds: seconds, paused_seconds: 0, seconds } });

describe('OpenAI costs', () => {
  it('charges voice by the highest running total, never the sum, and adds the helper', () => {
    const c = sessionCost('gpt-live-1.2', [voice(15), voice(22), HELPER, voice(60)], { seconds: 70 });
    expect(c.seconds).toBe(60);
    expect(c.voice).toBeCloseTo(0.05, 8);
    expect(c.helper).toBeCloseTo((605 * 0.10 + 36 * 0.50) / 1e6, 12);
    expect(c.usd).toBeCloseTo(c.voice + c.helper, 12);
  });
  it('charges at least 15 seconds, and counts a repeated report once', () => {
    const c = sessionCost('gpt-live-1.2', [voice(4), HELPER, HELPER], {});
    expect(c.voice).toBeCloseTo(0.0125, 8);
    expect(c.helper).toBeCloseTo((605 * 0.10 + 36 * 0.50) / 1e6, 12);
  });
  it('charges each input token once: new, read from the cache, or written to it', () => {
    expect(tokenCost('gpt-6-luna', CACHED)).toBeCloseTo((3 * 0.10 + 2112 * 0.01 + 319 * 0.125 + 17 * 0.50) / 1e6, 12);
  });
  it('reads the older spelling of token counts too', () => {
    expect(tokenCost('gpt-5.4-nano', { prompt_tokens: 1000, completion_tokens: 100, prompt_tokens_details: { cached_tokens: 400 } })).toBeCloseTo((600 * 0.20 + 400 * 0.02 + 100 * 1.25) / 1e6, 12);
  });
});

describe('Gemini costs', () => {
  const turn = { promptTokenCount: 1500, promptTokensDetails: [{ modality: 'TEXT', tokenCount: 1400 }, { modality: 'AUDIO', tokenCount: 100 }], responseTokenCount: 50, responseTokensDetails: [{ modality: 'AUDIO', tokenCount: 50 }] };
  const one = (1400 * 0.75 + 100 * 3 + 50 * 12) / 1e6;
  it('adds the turns up, each kind of token at its own price', () => {
    expect(sessionCost('gemini-4-live', [{ raw: turn }, { raw: turn }]).usd).toBeCloseTo(2 * one, 12);
  });
  it('prices thinking and tokens with no kind given as text', () => {
    expect(sessionCost('gemini-4-live', [{ raw: { ...turn, promptTokenCount: 1600, thoughtsTokenCount: 10 } }]).usd).toBeCloseTo(one + (100 * 0.75 + 10 * 4.5) / 1e6, 12);
  });
  it('keeps the estimate by minutes apart from the one by tokens', () => {
    const c = sessionCost('gemini-4-live', [{ raw: turn }], { micSeconds: 60, voiceSeconds: 60 });
    expect(c.byTime).toBeCloseTo(0.023, 8);
    expect(c.usd).toBeCloseTo(one, 12);
  });
});

describe('what isn’t known stays unknown', () => {
  it('is null, never zero', () => {
    expect(sessionCost('some-new-model', [voice(60)]).usd).toBeNull();
    expect(sessionCost('gemini-4-live', []).usd).toBeNull();
    expect(sessionCost('gemini-4-live', [{ raw: { responseTokenCount: 5, responseTokensDetails: [{ modality: 'VIDEO', tokenCount: 5 }] } }]).usd).toBeNull();
    expect(sessionCost('gpt-live-1.2', [voice(60), { model: 'unknown-helper', raw: { id: 'x', usage: { input_tokens: 1, output_tokens: 1 } } }]).usd).toBeNull();
    expect(tokenCost('gpt-6-luna', undefined)).toBeNull();
    expect(charCost('some-voice', 100)).toBeNull();
    expect(charCost('eleven_v3', 1000)).toBeCloseTo(0.08, 8);
  });
  it('every price names where it came from', () => {
    for (const m of Object.values(RATE_CARD.models)) expect(m.source).toMatch(/^https:\/\//);
  });
});

describe('the reading judge', () => {
  it('is priced on Gemini, thinking included in the output', () => {
    expect(tokenCost('gemini-3.5-flash-lite', { input_tokens: 1000, output_tokens: 100 })).toBeCloseTo((1000 * 0.30 + 100 * 2.50) / 1e6, 12);
  });
});
