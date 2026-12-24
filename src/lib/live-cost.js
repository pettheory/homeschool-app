/* live-cost.js — what AI use costs. Shared by the server (reports) and the browser (the
   running total), so both always agree. Everything here is an ESTIMATE from published
   prices; the provider's bill is the truth, and the report keeps the two apart.
   A price or a count we don't have is null ("unknown"), never zero. */

// USD. When a price changes, edit it here and bump the revision: every session records it.
export const RATE_CARD = {
  revision: '2026-12-23c',
  checked: '2026-12-23',
  models: {
    // Billed by time connected. minSeconds: a WebRTC call is charged 15 s at the start.
    'gpt-live-1.2': { provider: 'openai', perMinute: 0.05, minSeconds: 15, source: 'https://developers.openai.com/api/docs/pricing' },
    'gpt-6-luna': { provider: 'openai', perMillion: { in: 0.10, cached: 0.01, write30m: 0.125, write12h: 0.25, out: 0.50 }, source: 'https://developers.openai.com/api/docs/pricing' },
    'gpt-5.4-nano': { provider: 'openai', perMillion: { in: 0.20, cached: 0.02, out: 1.25 }, source: 'https://developers.openai.com/api/docs/pricing' },
    // Billed by token, with a different price for speech and text.
    'gemini-4-live': {
      provider: 'gemini', perMillion: { in: { TEXT: 0.75, AUDIO: 3.00 }, out: { TEXT: 4.50, AUDIO: 12.00 } },
      perMinute: { micAudio: 0.005, voiceAudio: 0.018 }, source: 'https://aistudio.google.com/docs/pricing',
    },
    // The reading judge. Output includes any thinking.
    'gemini-3.5-flash-lite': { provider: 'gemini', perMillion: { in: 0.30, cached: 0.03, out: 2.50 }, source: 'https://ai.google.dev/gemini-api/docs/pricing' },
    // Bolt's voice from Google. The price doubles in 2027; `from` holds what applies from a date on.
    'gemini-3.8-flash-lite-tts': { provider: 'gemini', perMillion: { in: 0.50, out: 6.00 }, from: { '2027-01-01': { in: 1.00, out: 12.00 } }, source: 'https://aistudio.google.com/docs/pricing' },
    'gemini-3.8-flash-tts': { provider: 'gemini', perMillion: { in: 0.50, out: 9.00 }, from: { '2027-01-01': { in: 1.00, out: 18.00 } }, source: 'https://aistudio.google.com/docs/pricing' },
    // Free: it runs on this computer.
    kokoro: { provider: 'local', perThousandChars: 0, source: 'https://github.com/remsky/Kokoro-FastAPI' },
    eleven_v3: { provider: 'elevenlabs', perThousandChars: 0.08, source: 'https://elevenlabs.io/pricing/api' },
    eleven_multilingual_v2: { provider: 'elevenlabs', perThousandChars: 0.08, source: 'https://elevenlabs.io/pricing/api' },
  },
};

const sum = (list) => (list.some((n) => n == null) ? null : list.reduce((a, b) => a + b, 0));

// Tokens from an ordinary (not live) answer, in any of the providers' spellings.
export function tokenCost(model, usage, at = Date.now()) {
  const card = RATE_CARD.models[model];
  const later = Object.entries(card?.from || {}).filter(([day]) => at >= Date.parse(day)).pop();
  const rate = later ? later[1] : card?.perMillion;
  if (!rate || !usage) return null;
  const input = usage.input_tokens ?? usage.prompt_tokens ?? usage.total_input_tokens, output = usage.output_tokens ?? usage.completion_tokens ?? usage.total_output_tokens;
  if (input == null || output == null) return null;
  // Each input token is charged once: as new, as read from the cache, or as written to it.
  const d = usage.input_tokens_details ?? usage.prompt_tokens_details ?? {}, ttl = d.cache_write_tokens_details ?? {};
  const cached = d.cached_tokens ?? 0, long = ttl.ttl_12h_tokens ?? 0, short = Math.max(0, (d.cache_write_tokens ?? 0) - long);
  return ((input - cached - long - short) * rate.in + cached * (rate.cached ?? rate.in) + short * (rate.write30m ?? rate.in) + long * (rate.write12h ?? rate.in) + output * rate.out) / 1e6;
}

export function charCost(model, chars) {
  const rate = RATE_CARD.models[model]?.perThousandChars;
  return rate == null || chars == null ? null : (chars / 1000) * rate;
}

// One Gemini usage report. Google counts per turn, and each turn is charged for the whole
// conversation so far, so reports are added up. Cached tokens are charged here at the full
// price, which can only overstate.
function geminiTurn(rate, u) {
  const priced = (details, total, prices) => {
    const known = (details || []).reduce((n, d) => n + d.tokenCount, 0);
    const parts = (details || []).map((d) => (prices[d.modality] == null ? null : d.tokenCount * prices[d.modality]));
    return sum([...parts, Math.max(0, (total ?? 0) - known) * prices.TEXT]);
  };
  const cost = sum([
    priced(u.promptTokensDetails, u.promptTokenCount, rate.in),
    priced(u.responseTokensDetails, u.responseTokenCount, rate.out),
    (u.toolUsePromptTokenCount ?? 0) * rate.in.TEXT,
    (u.thoughtsTokenCount ?? 0) * rate.out.TEXT,
  ]);
  return cost == null ? null : cost / 1e6;
}

/* Cost of one live session from its raw usage events: [{ model, raw }].
   → { usd, voice, helper, byTime, seconds }. `byTime` is a second, independent estimate for
   Gemini from minutes of audio; it is a cross-check and is never added to `usd`. */
export function sessionCost(model, usage, { seconds = null, micSeconds = null, voiceSeconds = null } = {}) {
  const rate = RATE_CARD.models[model];
  const none = { usd: null, voice: null, helper: null, byTime: null, seconds };
  if (!rate) return none;
  if (rate.provider === 'openai') {
    // `usage.seconds` is a running total: the highest one counts, they are not added up.
    const reported = usage.filter((u) => u.model === model && u.raw?.seconds != null).map((u) => u.raw.seconds);
    const billed = reported.length ? Math.max(...reported) : seconds;
    const voice = billed == null ? null : (Math.max(billed, rate.minSeconds) / 60) * rate.perMinute;
    const once = new Map(usage.filter((u) => u.model !== model).map((u) => [u.raw?.id ?? u, u])); // a response counts once
    const helper = sum([...once.values()].map((u) => tokenCost(u.model, u.raw?.usage)));
    return { usd: sum([voice, helper]), voice, helper, byTime: null, seconds: billed };
  }
  const voice = usage.length ? sum(usage.map((u) => geminiTurn(rate.perMillion, u.raw))) : null;
  const byTime = micSeconds == null || voiceSeconds == null ? null
    : (micSeconds / 60) * rate.perMinute.micAudio + (voiceSeconds / 60) * rate.perMinute.voiceAudio;
  return { usd: voice, voice, helper: 0, byTime, seconds };
}
