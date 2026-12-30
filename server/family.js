/* family.js — Word Lab opened from a child's own page in FamilyOS, at /learn/:kid/.
   FamilyOS's home server passes those pages on to this door, with a key that proves it is the one
   asking. A child's address reaches only what a child's page needs: their own records, Bolt's voice and
   the letter reader. Everything else (other students, AI
   conversations, costs, recordings) is only on Word Lab's own address.
   See docs/specs/familyos.md. */
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createHash, timingSafeEqual } from 'node:crypto';
import { studentStore, BadInput, NotFound, MAX_STUDENTS } from './student-store.js';

const digest = (s) => createHash('sha256').update(String(s)).digest();
const OPEN = new Set(['GET /api/books', 'GET /api/config', 'POST /api/tts', 'POST /api/tts/ahead', 'POST /api/hear', 'POST /api/hear/notes']);
const OWN = /^\/api\/students\/([a-f0-9]{12})(\/(?:attempts|purchases|time|lessons))?$/;

// Bolt's voice is the one chosen for this home. Asking for another, which could cost money, is for a grown-up.
function usualVoice(body) {
  for (const ask of [body, ...(Array.isArray(body?.lines) ? body.lines : [])]) if (ask && typeof ask === 'object') { delete ask.model_id; delete ask.voice_id; delete ask.voice_settings; }
  body.stand_in = true;
}

// `app` is Word Lab's own server, `students` the records folder, `pages` the built app (npm run build).
export function familyDoor({ key, hub, app, students, pages, fetcher = fetch }) {
  const door = express(), kid = express.Router(), store = studentStore(students), want = digest(`Bearer ${key}`);
  door.disable('x-powered-by');
  door.get('/health', (_req, res) => res.json({ ok: true, service: 'word-lab' }));
  door.use((req, res, next) => (timingSafeEqual(digest(req.headers.authorization || ''), want) ? next() : res.status(401).json({ error: 'Open Word Lab from FamilyOS.' })));
  door.use('/learn/:kid([A-Z][1-9]\\d?)', (req, res, next) => { res.locals.kid = req.params.kid; next(); }, kid);

  // What FamilyOS calls this child, or null if it can't say just now.
  async function nameOf(id) {
    try {
      const r = await fetcher(`${hub}/api/kids`, { headers: { authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(4000) });
      const found = (await r.json()).kids.find((k) => k.id === id);
      return String(found.displayName || found.name).trim().slice(0, 24) || null;
    } catch (e) { return null; }
  }
  const handle = (fn) => async (req, res) => {
    try { res.json(await fn(req, res.locals.kid)); } catch (e) {
      const status = e instanceof BadInput ? 400 : e instanceof NotFound ? 404 : 500;
      if (status === 500) console.error('[family] error:', e.message);
      res.status(status).json({ error: status === 500 ? 'Word Lab couldn’t do that just now.' : e.message });
    }
  };

  // Who is this? { student } once a grown-up has said, or the players it could be.
  kid.get('/api/family', handle(async (_req, id) => {
    const student = store.ofFamily(id);
    if (student) return { student };
    const name = await nameOf(id), all = store.list(), same = (s) => s.name.toLowerCase() === (name || '').toLowerCase();
    const choices = all.filter((s) => !s.familyId).sort((a, b) => same(b) - same(a)).map(({ id: sid, name: n, avatar }) => ({ id: sid, name: n, avatar }));
    return { student: null, name, choices, room: all.length < MAX_STUDENTS };
  }));
  // { student: id } is a player who is here already; { age, levels, settings } makes a new one, named by FamilyOS.
  kid.post('/api/family', express.json({ limit: '10kb' }), handle(async (req, id) => {
    const { student, age, levels, settings } = req.body || {};
    if (student) return { student: store.link(student, id) };
    const name = await nameOf(id);
    if (!name) throw new BadInput('FamilyOS didn’t answer. Try again in a minute.');
    return { student: store.create({ name, age, levels, settings: { book: settings?.book || '' } }, id) };
  }));

  // Everything else goes to Word Lab's own server, if it's on the list. What isn't named here is closed.
  kid.use(express.json({ limit: '100kb' }), (req, res, next) => {
    const [, id, part] = OWN.exec(req.path) || [];
    if (OPEN.has(`${req.method} ${req.path}`)) {
      if (req.path.startsWith('/api/tts')) usualVoice(req.body ||= {});
      return app(req, res, next);
    }
    if (id && id === store.ofFamily(res.locals.kid)?.id) {
      if (part && ['GET', 'POST'].includes(req.method)) return app(req, res, next);
      if (!part && req.method === 'PUT') { req.body = { wearing: req.body?.wearing }; return app(req, res, next); } // names and levels are for a grown-up
    }
    return /^\/api(\/|$)/i.test(req.path) ? res.status(404).json({ error: 'That isn’t part of this page.' }) : next();
  });

  kid.use(express.static(pages, { setHeaders: (res, file) => res.set('Cache-Control', path.basename(path.dirname(file)) === 'assets' ? 'public, max-age=31536000, immutable' : 'no-cache') }));
  kid.use((_req, res) => (fs.existsSync(path.join(pages, 'index.html')) ? res.status(404).send('Not found.') : res.status(503).send('Word Lab’s pages haven’t been built yet. A grown-up needs to run: npm run build')));
  return door;
}
