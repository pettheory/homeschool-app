import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { LESSONS } from '../src/lib/lessons.js';
import { createPageTools, TOOLS, PARTS, INSTRUCTIONS } from '../src/lib/page-tools.js';

const make = (actions = {}, parts = [{ id: 'clue', about: 'The clue.' }, { id: 'stars' }, { id: 'done', about: 'The button.' }]) => {
  let fade;
  const T = createPageTools({ settle: async () => {}, later: (fn) => { fade = fn; return 1; }, cancel: () => { fade = null; } });
  const page = { title: 'spelling', parts, state: () => ({ boxes: 3 }), actions };
  T.setPage(page);
  return { T, page, fade: () => fade() };
};

describe('running tools', () => {
  it('runs the page’s own function and describes the page afterwards', async () => {
    const add = vi.fn(() => ({ added: 2 }));
    const { T } = make({ add_letters: add });
    expect(await T.run('add_letters', { letters: 'ca' })).toEqual({ ok: true, added: 2, page: { screen: 'spelling', boxes: 3, parts: ['clue', 'stars', 'done'], can: ['add_letters'] } });
    expect(add).toHaveBeenCalledWith({ letters: 'ca' });
  });
  it('never throws: a bad call comes back as a problem', async () => {
    const { T } = make({ remove_letter: () => { throw new Error('That box is empty.'); }, change_round: () => {} });
    const problem = async (n, a) => { const r = await T.run(n, a); expect(r.ok).toBe(false); return r.problem; };
    expect(await problem('delete_everything')).toMatch(/no tool/);
    expect(await problem('remove_letter', {})).toMatch(/Missing "position"/);
    expect(await problem('remove_letter', { position: '1' })).toMatch(/whole number/);
    expect(await problem('remove_letter', { position: 1 })).toBe('That box is empty.');
    expect(await problem('change_round', { game: 'chess' })).toMatch(/one of/);
    expect(await problem('change_round', { cheat: true })).toMatch(/Unknown/);
    expect(await problem('check_answer')).toMatch(/can’t be done on this page/);
    expect(T.busy).toBe(false);
  });
  it('highlights only what is on the page, explains it, and lets it fade', async () => {
    const { T, fade } = make();
    expect((await T.run('highlight', { part: 'boxes' })).problem).toMatch(/not on this page/);
    expect((await T.run('highlight', { part: 'clue' })).what_it_is_for).toBe('The clue.');
    expect(T.spot.part).toBe('clue');
    fade();
    expect(T.spot.part).toBeNull();
  });
  it('a highlight goes out once something is done on the page', async () => {
    const { T } = make({ check_answer: () => {}, hear_word: () => {} });
    await T.run('highlight', { part: 'done' });
    await T.run('hear_word');
    expect(T.spot.part).toBe('done');
    await T.run('check_answer');
    expect(T.spot.part).toBeNull();
  });
  it('tours the parts that have something to say, then finishes', async () => {
    const { T } = make();
    expect((await T.run('next_tour_step')).ok).toBe(false);
    expect(await T.run('start_tour')).toMatchObject({ part: 'clue', step: 1, of: 2 });
    expect(await T.run('next_tour_step')).toMatchObject({ part: 'done', step: 2 });
    expect(await T.run('next_tour_step')).toMatchObject({ finished: true });
    expect(T.spot).toEqual({ part: null, step: -1 });
  });
  it('a page that has gone can’t clear the one that replaced it', () => {
    const { T, page } = make();
    const next = { ...page, title: 'reading' };
    T.setPage(next); T.clearPage(page);
    expect(T.describe().screen).toBe('reading');
  });
  it('a lesson opened in the middle of a round gives the round back when it closes', () => {
    const { T, page } = make(), lesson = { ...page, title: 'lesson' };
    T.setPage(lesson); expect(T.describe().screen).toBe('lesson');
    T.clearPage(lesson); expect(T.describe().screen).toBe('spelling');
    T.setPage(lesson); T.clearPage(page); T.clearPage(lesson); // both gone at once, the round first
    expect(T.describe().screen).toBe('none');
  });
});

// "Anything that needs to be done on the page, there should be a tool call that can do it."
describe('every control in the guest game has a tool', () => {
  const src = (f) => fs.readFileSync(path.join(import.meta.dirname, '../src/screens', f), 'utf8');
  const names = TOOLS.map((t) => t.name);
  const screens = ['spelling.jsx', 'lesson.jsx', 'sort.jsx', 'reading.jsx', 'finish.jsx', 'round.jsx', 'cards.jsx', 'setup.jsx', 'math-kit.jsx', 'math-tray.jsx', 'math-frog.jsx', 'math-shop.jsx', 'comic-kit.jsx'];
  // The mic, and who listens to it, are replaced by the conversation itself; the shop is only for students, whose rounds
  // have no live conversation; saving again is only offered to them too.
  const EXEMPT = /startMic|switchWay|onShop|onRetrySave|onClick=\{\(\) => onChange\(/; // the last: shared parts, whose users say the tool
  it.each(screens)('%s', (f) => {
    const code = src(f);
    for (const [, name] of code.matchAll(/(?:data-)?tool="(\w+)"/g)) expect(names).toContain(name);
    for (const line of code.split('\n')) if (/<(Btn|LinkBtn|button|Toggle|Segmented)\b/.test(line) && /on(Click|Change)=/.test(line) && !EXEMPT.test(line)) expect(line).toMatch(/tool=/);
  });
  it('and every part a screen names is one the AI knows', () => {
    for (const f of screens) for (const [, id] of src(f).matchAll(/<Part id="(\w+)"/g)) expect(PARTS).toContain(id);
  });
  it('and can open every lesson there is', () => {
    for (const name of ['open_lesson', 'start_exercise']) expect(TOOLS.find((t) => t.name === name).parameters.properties.lesson.enum).toEqual(LESSONS.all.map((l) => l.id));
  });
  it('and the AI is told the game decides, not it', () => {
    expect(INSTRUCTIONS).toMatch(/never say if it is one letter or two before they have answered/);
    expect(INSTRUCTIONS).toMatch(/You do not decide if a spelling is right/);
    expect(INSTRUCTIONS).toMatch(/never fix them yourself/);
    expect(INSTRUCTIONS).toMatch(/You do not decide if a math answer is right/);
    expect(INSTRUCTIONS).toMatch(/exactly that number, even if you think it is wrong/);
  });
});
