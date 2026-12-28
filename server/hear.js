/* hear.js — spelling heard by the home computer. The page sends one short clip per letter
   (src/lib/home-ears.js); the letter reader (hearing/hear.py) says which letter it is.
   A child's voice stays on this computer: the reader has to be on it too, and no sound is saved. */
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';

const HERE = new Set(['127.0.0.1', 'localhost', '[::1]']);
const LONGEST = 16_000 * 2 * 5; // bytes: five seconds
const letters = (v, most) => (Array.isArray(v) ? v : []).slice(0, most).map((l) => String(l).replace(/[^A-Za-z]/g, '').slice(0, 1).toUpperCase());

// `url` is the letter reader's address, `compare` shows the switch between the two ways to listen,
// and `notes` is where the comparison is written down.
export function hearing({ url, compare = false, notes, fetcher = fetch }) {
  const router = express.Router();
  let at = null; try { at = url ? new URL(url) : null; } catch (e) {}
  if (at && !HERE.has(at.hostname)) { console.error('[hear] HEAR_URL has to be on this computer, so it is not used.'); at = null; }
  let up = false, asked = 0;

  // Is the letter reader running? Asked again after ten seconds.
  async function ready() {
    if (!at) return false;
    if (Date.now() - asked > 10_000) {
      asked = Date.now();
      up = await fetcher(new URL('/health', at), { signal: AbortSignal.timeout(700) }).then((r) => r.ok, () => false);
    }
    return up;
  }

  router.post('/', express.raw({ type: 'application/octet-stream', limit: LONGEST }), async (req, res) => {
    if (!at) return res.status(503).json({ error: 'The letter reader isn’t set up.' });
    if (!Buffer.isBuffer(req.body) || req.body.length < 320 || req.body.length % 2) return res.status(400).json({ error: 'That isn’t a sound clip.' });
    try {
      const r = await fetcher(new URL('/', at), { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: req.body, signal: AbortSignal.timeout(3500) });
      if (!r.ok) throw new Error(`it answered ${r.status}`);
      const { heard, sure } = await r.json();
      res.json({ heard: String(heard || '').slice(0, 80), sure: Number(sure) || 0 });
    } catch (e) {
      asked = 0; console.error('[hear] the letter reader:', e.message); // never what was said
      res.status(503).json({ error: 'The letter reader isn’t answering.' });
    }
  });

  // One try at a word while comparing. Only the word and the letters: no name, no sound.
  router.post('/notes', express.json({ limit: '4kb' }), (req, res) => {
    if (!compare || !notes) return res.status(404).json({ error: 'Nothing is being compared.' });
    const { way, word, heard, missed, waits } = req.body || {};
    if (!['home', 'own'].includes(way) || !/^[a-z]{1,20}$/i.test(word || '')) return res.status(400).json({ error: 'That isn’t a try at a word.' });
    const row = { at: new Date().toISOString(), way, word: word.toLowerCase(), heard: letters(heard, 40).join(''), missed: Math.min(99, Math.max(0, Math.round(missed) || 0)), waits: (Array.isArray(waits) ? waits : []).slice(0, 40).map((w) => Math.round(w) || 0) };
    try { fs.mkdirSync(path.dirname(notes), { recursive: true }); fs.appendFileSync(notes, `${JSON.stringify(row)}\n`); res.json({ ok: true }); } catch (e) { console.error('[hear] could not write a note:', e.message); res.status(500).json({ error: 'Not saved.' }); }
  });
  return { router, ready, compare: !!(at && compare) };
}
