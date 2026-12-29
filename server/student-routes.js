/* student-routes.js — /api/students. Same-origin only: no CORS headers here, and a test
   keeps it that way, so another website open in the browser can't read these records. */
import express from 'express';
import { studentStore, BadInput, NotFound } from './student-store.js';
import { milestonesOf } from './milestones.js';

export function studentRoutes(dir) {
  const store = studentStore(dir);
  const router = express.Router();
  const handle = (fn) => (req, res) => {
    try {
      res.json(fn(req));
    } catch (e) {
      if (e instanceof BadInput) return res.status(400).json({ error: e.message });
      if (e instanceof NotFound) return res.status(404).json({ error: e.message });
      console.error('[students] error:', e.message);
      res.status(500).json({ error: 'The student records could not be read or saved.' });
    }
  };
  router.get('/', handle(() => ({ students: store.list() })));
  router.post('/', handle((req) => ({ student: store.create(req.body) })));
  router.put('/:id', handle((req) => ({ student: store.update(req.params.id, req.body) })));
  router.delete('/:id', handle((req) => { store.archive(req.params.id); return { ok: true }; }));
  router.get('/:id/attempts', handle((req) => ({ attempts: store.attempts(req.params.id) })));
  router.post('/:id/attempts', handle((req) => ({ attempt: store.record(req.params.id, req.body) })));
  router.get('/:id/purchases', handle((req) => ({ purchases: store.purchases(req.params.id) })));
  router.post('/:id/purchases', handle((req) => store.buy(req.params.id, req.body)));
  router.get('/:id/time', handle((req) => ({ time: store.time(req.params.id) })));
  router.post('/:id/time', handle((req) => ({ time: store.addTime(req.params.id, req.body) })));
  router.get('/:id/lessons', handle((req) => ({ lessons: store.lessons(req.params.id) })));
  router.post('/:id/lessons', handle((req) => ({ lesson: store.addLesson(req.params.id, req.body) })));
  router.get('/:id/milestones', handle((req) => ({ milestones: milestonesOf(store, store.get(req.params.id)) })));
  return router;
}
