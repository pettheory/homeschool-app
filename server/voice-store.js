/* voice-store.js — lines Bolt has said, kept on this computer so they start at once.
   `keptLines` is the folder of sounds; `makeAhead` fills it with the common ones while nobody is
   playing. Only the page's own lines come here, never a name or anything a student said.
   The folder can be deleted at any time: the lines are simply made again. */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

export function keptLines(dir, most = 3000) {
  const file = (key) => path.join(dir, createHash('sha256').update(key).digest('hex').slice(0, 32));
  const quietly = (fn) => { try { return fn(); } catch (e) { return null; } }; // a broken store only makes Bolt slower
  quietly(() => fs.mkdirSync(dir, { recursive: true }));
  quietly(() => { // the longest unused go first
    const all = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => ({ f: path.join(dir, f.slice(0, -5)), at: fs.statSync(path.join(dir, f)).mtimeMs })).sort((a, b) => b.at - a.at);
    for (const { f } of all.slice(most)) { fs.rmSync(`${f}.json`); fs.rmSync(`${f}.sound`, { force: true }); }
  });
  return {
    has: (key) => fs.existsSync(`${file(key)}.json`),
    get: (key) => quietly(() => {
      const f = file(key), about = JSON.parse(fs.readFileSync(`${f}.json`, 'utf8')), audio = fs.readFileSync(`${f}.sound`);
      if (audio.length !== about.size) return null; // half written
      const now = new Date(); fs.utimesSync(`${f}.json`, now, now);
      return { ...about, audio };
    }),
    set: (key, { audio, type, model, voice, text }) => quietly(() => {
      const f = file(key);
      fs.writeFileSync(`${f}.sound`, audio);
      fs.writeFileSync(`${f}.json`, JSON.stringify({ type, model, voice, text, size: audio.length })); // last: it marks the line as ready
    }),
  };
}

// Makes lines one at a time, only while it has been quiet for a while: the voice on this
// computer slows down when it does two at once, and the player comes first.
// `pause`: ms to wait after a line, so a company's limit per minute is left for the player.
export function makeAhead({ ready, make, pause = () => 0, quiet = 20_000, now = Date.now, wait = (ms) => new Promise((r) => { setTimeout(r, ms).unref?.(); }) }) {
  let todo = [], running = null, busy = 0, last = -Infinity, fails = 0; // fails: in a row
  async function run() {
    while (todo.length) {
      if (busy || now() - last < quiet) { await wait(2000); continue; }
      const line = todo.shift();
      if (ready(line)) continue;
      try { const said = await make(line); fails = 0; await wait(pause(said)); } catch (e) {
        if (++fails >= 5) { todo = []; fails = 0; } // no voice works: try again when a page next asks
        else { todo.push(line); await wait(60_000); } // a busy computer, most likely
      }
    }
    running = null;
  }
  return {
    ask(lines) { todo = [...lines]; running ||= run(); return running; },
    // Wrap a line somebody is waiting for.
    async first(fn) { busy++; try { return await fn(); } finally { busy--; last = now(); } },
    get left() { return todo.length; },
  };
}
