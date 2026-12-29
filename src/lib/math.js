/* math.js — the math games' questions and their checks (window.MATH).
   Three games share it: "tray" (times), "frog" (adding and taking away) and "shop" (change).
   A question is saved under its key, which says it all: "6x15", "47+28", "52-17", "5.00-3.35"
   (paid, then price). The answer is always worked out here, never by an AI. Number words that
   sound alike (15 and 50) are asked about, never marked wrong. See docs/specs/math-game.md.
   `level(n).words` and `find` match window.WORDS, so students.js treats both the same way. */
(function () {
  // Smaller number first: 6 × 15 and 15 × 6 are one fact. Ages are rough guides.
  const LEVEL_TEXT = [
    { name: 'First sums', ages: '5–6', tray: '2x2 2x3 2x4 2x5 2x6 3x3 3x4 3x5', frog: '7+5 8+3 9+4 8+6 12-4 11-3 15-6 14-5', shop: '0.10-0.07 0.10-0.04 0.10-0.02 0.25-0.20 0.25-0.15 0.25-0.18' },
    { name: 'Up to 50', ages: '6–7', tray: '2x7 2x8 2x9 2x10 4x5 5x5 5x6 5x10', frog: '18+6 25+7 23+10 27+8 30-7 24-6 32-10 41-5', shop: '0.50-0.35 0.50-0.20 0.50-0.45 1.00-0.75 1.00-0.60 1.00-0.85' },
    { name: 'Up to 100', ages: '7–8', tray: '3x6 3x7 3x8 3x9 4x4 4x6 4x7 5x8', frog: '35+20 46+12 38+15 54+9 50-14 45-17 71-8 80-26', shop: '1.00-0.67 1.00-0.42 1.00-0.88 2.00-1.50 2.00-1.25 2.00-1.10' },
    { name: 'Tricky facts', ages: '8–9', tray: '4x9 6x6 6x7 6x8 7x7 7x8 7x9 8x9', frog: '47+28 36+47 58+26 29+45 72-35 64-28 91-46 83-57', shop: '5.00-3.35 5.00-2.50 5.00-4.15 5.00-1.75 5.00-3.80 5.00-2.45' },
    { name: 'Past the tables', ages: '9–10', tray: '6x15 3x14 4x13 6x12 4x16 7x12 8x13 5x14', frog: '68+57 85+49 77+66 94+38 120-45 132-67 104-58 113-49', shop: '5.00-3.37 5.00-1.42 10.00-6.50 10.00-7.25 10.00-4.85 10.00-5.95' },
    { name: 'Big numbers', ages: '10–12', tray: '9x15 8x17 7x18 11x14 12x12 12x13 12x15 9x18', frog: '245+137 318+156 164+188 276+95 300-124 425-168 510-235 362-87', shop: '10.00-6.38 10.00-3.71 20.00-12.45 20.00-14.99 20.00-8.65 20.00-11.83' },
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

  const LEVELS = LEVEL_TEXT.map(({ name, ages, ...games }, i) => ({
    level: i + 1, name, ages,
    words: GAMES.flatMap(({ id }) => games[id].split(' ').map((key) => ({ ...find(key), level: i + 1 }))),
  }));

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

  window.MATH = {
    levels: LEVELS, GAMES, COIN,
    level: (n) => LEVELS[Math.max(1, Math.min(LEVELS.length, Math.round(n) || 1)) - 1],
    find, money, opening, aloud, bestCut, till, countUp, coinWords, jumps, numbers, twin, hear, hearJumps, hearCoins,
  };
})();
