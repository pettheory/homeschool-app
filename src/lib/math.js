/* math.js — the math games' questions and their checks (window.MATH).
   Three games share it: "tray" (times), "frog" (adding and taking away) and "shop" (change).
   A question is saved under its key, which says it all: "6x15", "47+28", "52-17", "5.00-3.35"
   (paid, then price). The answer is always worked out here, never by an AI. Number words that
   sound alike (15 and 50) are asked about, never marked wrong. See docs/specs/math-game.md.
   `level(n).words` and `find` match window.WORDS, so students.js treats both the same way. */
import { inSteps } from './level-steps.js';

export const MATH = (function () {
  // Smaller number first: 6 × 15 and 15 × 6 are one fact. Ages are rough guides. Easier first, because
  // new questions come in this order. Any question can move or go: its key still reads back.
  const LEVEL_TEXT = [
    { name: 'First sums', ages: '5–6',
      tray: '2x2 2x3 2x4 3x3 2x5 3x4 2x6 4x4 3x5 4x5',
      frog: '4+2 5+3 6-3 8-4 5+5 6+4 9-3 10-6 8+3 9+2 11-3 12-4 7+4 7+5 13-4 14-5 9+4 7+7 15-7 15-6 8+6 9+7 16-8 17-9',
      shop: '0.10-0.09 0.10-0.08 0.10-0.05 0.10-0.07 0.10-0.06 0.10-0.04 0.10-0.03 0.10-0.02 0.25-0.24 0.25-0.20 0.25-0.22 0.25-0.15 0.25-0.10 0.25-0.18 0.25-0.12 0.25-0.05' },
    { name: 'Up to 50', ages: '6–7',
      tray: '2x7 2x8 5x5 2x9 2x10 5x6 3x6 4x6 5x7 3x10 5x10 4x10',
      frog: '14+10 23+10 28-10 32-10 16+5 18+6 20-4 21-6 25+7 22+8 24-6 30-7 26+5 19+7 25-6 31-4 27+8 28+9 41-5 36-9 34+8 29+12 45-10 50-5',
      shop: '0.50-0.45 0.50-0.40 0.50-0.25 0.50-0.35 0.50-0.30 0.50-0.20 0.50-0.15 0.50-0.10 1.00-0.75 1.00-0.90 1.00-0.85 1.00-0.50 1.00-0.60 1.00-0.70 1.00-0.25 1.00-0.40' },
    { name: 'Up to 100', ages: '7–8',
      tray: '3x7 3x8 3x9 4x7 4x8 5x8 5x9 4x9 6x6 6x10 7x10 2x12 3x11 3x12',
      frog: '35+20 43+30 58-20 67-30 46+12 33+25 47-15 69-12 54+9 47+8 71-8 63-9 38+15 26+17 45-17 52-16 44+28 39+24 61-18 50-14 57+26 66+19 80-26 74-35',
      shop: '1.00-0.95 1.00-0.65 1.00-0.55 1.00-0.35 1.00-0.88 1.00-0.92 1.00-0.67 1.00-0.54 1.00-0.42 1.00-0.24 2.00-1.50 2.00-1.75 2.00-1.25 2.00-1.10 2.00-0.95 2.00-0.70' },
    { name: 'Tricky facts', ages: '8–9',
      tray: '6x7 6x8 6x9 7x7 7x8 7x9 8x8 8x9 9x9 8x10 9x10 10x10 4x11 4x12 5x11 5x12',
      frog: '37+19 59+16 62-34 55-29 29+45 47+28 71-24 64-28 36+47 45+37 72-35 86-49 58+26 65+26 82-53 76-38 27+58 48+36 90-43 91-46 63+27 56+35 83-57 93-67',
      shop: '5.00-4.50 5.00-4.25 5.00-2.50 5.00-4.15 5.00-3.80 5.00-3.50 5.00-3.35 5.00-2.45 5.00-1.75 5.00-2.20 5.00-4.45 5.00-1.80 5.00-2.05 5.00-3.70 5.00-0.85 5.00-1.30' },
    { name: 'Past the tables', ages: '9–10',
      tray: '7x11 8x11 9x11 3x13 4x13 3x14 5x13 6x12 7x12 5x14 4x14 4x15 8x12 6x15 3x16 4x16 6x14 5x16 7x13 8x13',
      frog: '95+40 73+55 140-60 125-30 82+65 87+43 110-35 147-29 68+57 85+49 120-45 113-49 77+66 94+38 138-59 132-67 79+84 96+58 104-58 151-69 88+75 67+89 160-85 124-76',
      shop: '5.00-3.61 5.00-3.37 5.00-1.42 5.00-4.08 5.00-2.14 5.00-2.79 10.00-6.50 10.00-7.25 10.00-8.50 10.00-9.40 10.00-4.85 10.00-5.95 10.00-3.20 10.00-8.45 10.00-2.55 10.00-3.85' },
    { name: 'Big numbers', ages: '10–12',
      tray: '11x11 9x12 7x15 12x12 9x14 8x16 6x17 11x13 7x16 9x15 10x17 11x14 8x17 7x18 9x16 12x13 9x18 11x16 12x15 12x18',
      frog: '150+250 325+240 400-150 480-230 245+137 318+156 300-124 484-208 255+145 176+149 390-258 351-162 164+188 276+95 425-168 362-87 306+175 337+207 510-235 517-249 406+208 289+241 600-274 536-258',
      shop: '10.00-6.38 10.00-7.49 10.00-3.71 10.00-4.42 10.00-5.74 10.00-2.92 20.00-13.50 20.00-17.25 20.00-12.45 20.00-14.99 20.00-8.65 20.00-10.65 20.00-14.45 20.00-11.83 20.00-16.81 20.00-3.94' },
  ];
  const GAMES = [
    { id: 'tray', name: 'Cut the tray', about: 'Times' },
    { id: 'frog', name: 'Frog jumps', about: 'Add and take away' },
    { id: 'shop', name: 'Corner shop', about: 'Money' },
  ];
  const CUSTOMERS = ['dog', 'cat', 'pig', 'frog', 'duck'], GOODS = ['kite', 'cake', 'apple', 'train', 'fish', 'ship', 'rocket'];

  const money = (c) => (c < 100 ? `${c}¢` : `$${(c / 100).toFixed(2)}`);
  const sayMoney = (c) => (c < 100 ? `${c} ${c === 1 ? 'cent' : 'cents'}` : money(c));
  const KEY = /^(\d{1,2})x(\d{1,2})$|^(\d{1,3})([+-])(\d{1,3})$|^(\d{1,2}\.\d\d)-(\d{1,2}\.\d\d)$/;

  // Any well-formed key makes a question, so an old answer can always be read back.
  function find(key) {
    const m = KEY.exec(String(key));
    if (!m) return null;
    if (m[1]) {
      const a = +m[1], b = +m[2], answer = a * b;
      return a > 0 && b > 0 ? { word: key, game: 'tray', a, b, answer, label: `${a} × ${b}`, done: `${a} × ${b} = ${answer}`, art: 'cookie' } : null;
    }
    if (m[4]) {
      const a = +m[3], b = +m[5], plus = m[4] === '+', answer = plus ? a + b : a - b;
      if (answer < 0) return null;
      const label = `${a} ${plus ? '+' : '−'} ${b}`;
      return { word: key, game: 'frog', a, b, sign: plus ? 1 : -1, answer, label, done: `${label} = ${answer}`, art: 'frog' };
    }
    const cents = (s) => Math.round(+s * 100), paid = cents(m[6]), price = cents(m[7]), answer = paid - price;
    if (answer <= 0) return null;
    const n = (price + paid) / 5 | 0;
    return { word: key, game: 'shop', paid, price, answer, label: `${money(price)} from ${money(paid)}`, done: `${money(answer)} change`, customer: CUSTOMERS[price % CUSTOMERS.length], art: GOODS[n % GOODS.length] };
  }

  const LEVELS = LEVEL_TEXT.map(({ name, ages, ...games }, i) => {
    const words = GAMES.flatMap(({ id }) => games[id].split(' ').map((key) => ({ ...find(key), level: i + 1 })));
    return { level: i + 1, name, ages, words, steps: inSteps(words, (q) => q.game) }; // some of every game in each step
  });

  // How Bolt opens a question, and the same words as they should be spoken.
  const opening = (q) => ({
    tray: () => `What’s ${q.label}? You can cut the tray to make it easier.`,
    frog: () => `What’s ${q.label}? Start at ${q.a} and jump ${q.sign > 0 ? 'on' : 'back'} ${q.b}.`,
    shop: () => `It costs ${money(q.price)}. They gave you ${money(q.paid)}. What change do they get?`,
  }[q.game]());
  const aloud = (text) => text.replace(/ × /g, ' times ').replace(/ \+ /g, ' plus ').replace(/ − /g, ' take away ').replace(/ = /g, ' is ').replace(/(\d+)¢/g, (_, n) => sayMoney(+n));

  // ── Working it out ─────────────────────────────────────────────────────────
  // The easiest place to cut a tray `b` wide: at ten, or at five, or in half.
  const bestCut = (b) => (b > 10 ? 10 : b > 5 ? 5 : Math.max(1, Math.floor(b / 2)));
  const COINS = [1000, 500, 100, 25, 10, 5, 1];
  const COIN = { 1: ['penny', 'pennies'], 5: ['nickel', 'nickels'], 10: ['dime', 'dimes'], 25: ['quarter', 'quarters'], 100: ['dollar', 'dollars'], 500: ['five dollar bill', 'five dollar bills'], 1000: ['ten dollar bill', 'ten dollar bills'] };
  // What the till offers: nothing as big as what was paid.
  const till = (q) => COINS.filter((c) => c < q.paid);
  // Counting up from the price, smallest coin first: $3.35, 3.40, 3.50, 3.75, 4.00, 5.00.
  function countUp(q) {
    const out = [];
    let left = q.answer;
    for (const c of till(q)) while (left >= c) { out.unshift(c); left -= c; }
    return out;
  }
  // "a nickel, a dime, 2 quarters and a dollar"
  function coinWords(list) {
    const parts = [...new Set(list)].map((c) => { const n = list.filter((x) => x === c).length; return n === 1 ? `a ${COIN[c][0]}` : `${n} ${COIN[c][1]}`; });
    return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0] || '';
  }
  // The frog's biggest easy jumps for `n`: 28 → 10, 10, 5, 1, 1, 1.
  function jumps(n) {
    const out = [];
    for (const j of [100, 10, 5, 1]) while (n >= j) { out.push(j); n -= j; }
    return out;
  }

  // ── Listening ──────────────────────────────────────────────────────────────
  const UNITS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const TEENS = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const TENS = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const VALUE = { oh: 0, fourty: 40 };
  UNITS.forEach((w, i) => { VALUE[w] = i; }); TEENS.forEach((w, i) => { VALUE[w] = 10 + i; }); TENS.forEach((w, i) => { VALUE[w] = 20 + i * 10; });
  // What a recognizer writes when it hears a bare number as a word. Used only when nothing else was a number.
  const ALIKE_WORDS = { for: 4, to: 2, too: 2, won: 1, ate: 8, tree: 3, tin: 10 };

  // Text → numbers and words, in order: "two hundred and five dollars" → [205, "dollars"].
  function read(text) {
    const out = [];
    let n = null, open = 0; // `open`: the next number must be smaller than this to belong to `n`
    const flush = () => { if (n !== null) out.push(n); n = null; open = 0; };
    const words = String(text || '').toLowerCase().replace(/(\d),(?=\d{3})/g, '$1').replace(/[-–—]/g, ' ').match(/\d+(?:\.\d+)?|[a-z]+/g) || [];
    words.forEach((w, i) => {
      if (/^\d/.test(w)) { flush(); out.push(+w); return; }
      if (w === 'hundred') { n = (n && n < 10 ? n : 1) * 100; open = 100; return; }
      if (w === 'and' && open === 100) return;
      if (!(w in VALUE)) { flush(); if (w === 'a' && words[i + 1] === 'hundred') return; out.push(w); return; }
      const v = VALUE[w];
      if (n !== null && v < open && !(v === 0 && open === 10)) { n += v; open = v >= 20 ? 10 : v === 0 ? 10 : 0; }
      else if (n !== null && n > 0 && n < 10 && (v >= 10 || w === 'oh')) { n = n * 100 + v; open = v >= 20 || v === 0 ? 10 : 0; } // "one twenty five"
      else { flush(); n = v; open = v >= 20 ? 10 : 0; }
    });
    flush();
    return out;
  }
  function numbers(text) {
    const items = read(text), found = items.filter((x) => typeof x === 'number' && Number.isInteger(x));
    return found.length || items.length > 2 ? found : items.filter((w) => w in ALIKE_WORDS).map((w) => ALIKE_WORDS[w]);
  }
  // 15 ↔ 50, 119 ↔ 190. Null when a number has no twin.
  function twin(n) {
    const t = n % 100, h = n - t;
    if (t >= 13 && t <= 19) return h + (t - 10) * 10;
    return t >= 30 && t % 10 === 0 ? h + 10 + t / 10 : null;
  }
  // A spoken answer. { number } to write down, { choices } to ask about, or {} if none was heard.
  // Only the last number counts: "six times fifteen is ninety".
  function hear(text, answer) {
    const n = numbers(text).pop();
    if (n === undefined) return {};
    return n !== answer && twin(n) === answer ? { choices: [n, answer].sort((x, y) => x - y) } : { number: n };
  }
  // Spoken jumps, forward unless they say back (or the other way round when taking away).
  function hearJumps(text, sign) {
    const back = /\b(back|backwards?|minus|less|away|down)\b/i.test(text), on = /\b(forwards?|plus|up|on)\b/i.test(text);
    const way = back ? -1 : on ? 1 : sign;
    return numbers(text).filter((n) => n > 0).map((n) => n * way);
  }
  // Spoken coins: "two quarters and a dime" → [25, 25, 10].
  function hearCoins(text, kinds) {
    const out = [], names = { penny: 1, pennies: 1, nickel: 5, nickels: 5, dime: 10, dimes: 10, dines: 10, quarter: 25, quarters: 25, dollar: 100, dollars: 100, buck: 100, bucks: 100, cent: 1, cents: 1 };
    let n = 1;
    for (const x of read(String(text || '').replace(/\$(\d+)\b(?!\.\d)/g, '$1 dollars ').replace(/(\d)\s*¢/g, '$1 cents '))) {
      if (typeof x === 'number') { n = x; continue; }
      const c = names[x];
      if (c) {
        const whole = c * n; // "ten cents" is a dime, "five dollars" one bill
        const give = /^(cents?|dollars?|bucks?)$/.test(x) && kinds.includes(whole) ? [whole] : kinds.includes(c) && n >= 1 && n <= 20 ? Array(n).fill(c) : [];
        out.push(...give);
      }
      n = 1;
    }
    return out;
  }

  return {
    levels: LEVELS, GAMES, COIN,
    level: (n) => LEVELS[Math.max(1, Math.min(LEVELS.length, Math.round(n) || 1)) - 1],
    find, money, opening, aloud, bestCut, till, countUp, coinWords, jumps, numbers, twin, hear, hearJumps, hearCoins,
  };
})();
if (typeof window !== 'undefined') window.MATH = MATH; // the server reads the levels too (server/milestones.js)
