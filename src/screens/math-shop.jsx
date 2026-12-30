/* math-shop.jsx — Corner shop: giving change by counting up from the price to what was paid.
   Any coins that add up are right. Coins are tapped or said ("two quarters and a dime").
   Exports ShopScreen. */
import React from 'react';

// How each coin looks: width, height, colour. US sizes, so a dime is smaller than a nickel.
const LOOK = { 1000: [128, 82, '#8fdca6'], 500: [128, 82, '#8fdca6'], 100: [128, 82, '#8fdca6'], 25: [104, 104, '#e4eaf1'], 10: [78, 78, '#e4eaf1'], 5: [92, 92, '#e4eaf1'], 1: [84, 84, '#e8a06a'] };
const tag = (c) => (c < 100 ? `${c}¢` : `$${c / 100}`);
const MOST = 18; // coins that fit on the counter

function ShopScreen({ word: q, config, hud, onResult }) {
  const M = window.MATH, { CK, Btn, Part, Dots, Pic, MathBolt, MicButton, DoneButton, HelpLinks, Sum } = window;
  const [given, setGiven] = React.useState([]); // cents, in order
  const total = given.reduce((n, c) => n + c, 0), over = total > q.answer, till = M.till(q);
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const m = window.useMath({
    q, hud, onResult, typing: false, listening: 'Listening… say the coins, like “two quarters”',
    grade: () => (!given.length ? { unfinished: 'Give some change first.' }
      : total === q.answer ? { right: true, says: `Yes! The change is ${M.money(q.answer)}.` }
        : { says: over ? 'That’s too much. Tap one to take it back.' : `Not yet. You’re at ${M.money(q.price + total)}.` }),
    hint: () => {
      if (over) return 'That’s too much. Tap one to take it back.';
      if (total === q.answer) return 'That’s it! Tap Done.';
      const next = M.countUp({ ...q, answer: q.answer - total })[0];
      return `Try ${M.coinWords([next])}. That makes ${M.money(q.price + total + next)}.`;
    },
    show: () => { setGiven([]); return `${cap(M.coinWords(M.countUp(q)))} ${M.countUp(q).length > 1 ? 'make' : 'makes'} ${M.money(q.answer)}. Now you try!`; },
    heard: (text) => {
      const coins = M.hearCoins(text, till);
      if (!coins.length) return m.tell('I didn’t catch a coin. Try “a quarter”, or tap it.');
      return give(...coins);
    },
  });
  function give(...coins) {
    if (m.phase !== 'play') return { result: 'already finished' };
    if (given.length + coins.length > MOST) { m.setSays('That’s a lot of coins! Try some bigger ones.'); return { result: 'too many coins' }; }
    const sum = total + coins.reduce((n, c) => n + c, 0);
    setGiven([...given, ...coins]);
    m.setSays(sum > q.answer ? `That goes past ${M.money(q.paid)}. Tap one to take it back.` : sum === q.answer ? `That’s ${M.money(q.paid)}! Tap Done.` : `You’re at ${M.money(q.price + sum)}.`);
    return { counted_up_to: M.money(q.price + sum) };
  }
  function takeBack(i) {
    if (m.phase !== 'play') return;
    setGiven(given.filter((_, k) => k !== i));
    m.setSays(`Count up from ${M.money(q.price)} to ${M.money(q.paid)}.`);
  }
  // Backspace takes the last coin back, as it does a number in the other games.
  m.now.current.takeBack = () => { if (given.length) takeBack(given.length - 1); };

  const shape = (c, k = 1) => { const [w, h, bg] = LOOK[c]; return { width: w * k, height: h * k, borderRadius: c < 100 ? '50%' : 0, background: bg }; };
  window.usePage({
    title: 'math: corner shop', word: null,
    parts: [
      { id: 'clue', about: `This costs ${M.money(q.price)}, and they gave you ${M.money(q.paid)}.` },
      { id: 'change', about: `Count up from the price. When this bar is full, you’re at ${M.money(q.paid)}. Tap a coin here to take it back.` },
      ...(m.won ? [] : [{ id: 'till', about: 'Tap money here to give it, or say it, like “two quarters”.' }]),
      { id: 'done', about: m.won ? 'The next one comes by itself. Tap Next to go now.' : 'Tap Done when the change is right. There’s no timer.' },
      { id: 'hear', about: 'Tap here to hear the question again.', tour: false },
      ...window.headerParts(hud, false), ...(m.phase === 'play' && !m.live ? [{ id: 'mic' }] : []),
    ],
    state: () => ({ ...m.state(), price: M.money(q.price), paid: M.money(q.paid), given: given.map(tag), counted_up_to: M.money(q.price + total), till: till.map(tag) }),
    actions: { ...m.actions, ...(m.phase === 'play' ? {
      give_money: ({ cents }) => { if (!till.includes(cents)) throw new Error(`The till has these, in cents: ${till.join(', ')}.`); return give(cents); },
      take_back_money: ({ cents }) => { const i = given.lastIndexOf(cents); if (i < 0) throw new Error('None of those has been given.'); takeBack(i); },
      clear_answer: () => setGiven([]),
    } : {}) },
  });

  return (
    <window.ComicPage>
      <window.RoundHeader title="Corner shop" hud={m.hud} />
      <div style={{ position: 'absolute', left: 32, top: 142, width: 1210, height: 440, ...window.COMIC_PANEL }} />
      <Part id="clue" style={{ position: 'absolute', left: 39, top: 149, width: 580, height: 426, overflow: 'hidden', background: '#e2f6d3' }}>
        <Dots color="#c3e9a8" />
        <Pic name={q.customer} w={256} style={{ position: 'absolute', left: 36, top: 72 }} />
        <Pic name={q.art} w={200} style={{ position: 'absolute', left: 336, top: 64 }} />
        <div style={{ position: 'absolute', left: -10, right: -10, top: 296, height: 140, background: '#9a5a2b', borderTop: `7px solid ${CK.ink}` }} />
        <div style={{ position: 'absolute', left: 436, transform: 'translateX(-50%)', top: 258, background: CK.yellow, border: `6px solid ${CK.ink}`, padding: '8px 16px', font: `700 36px/1 ${CK.letters}` }}>{M.money(q.price)}</div>
        <div style={{ position: 'absolute', left: 146, transform: 'translateX(-50%)', top: 322, width: q.paid < 100 ? 86 : 204, height: q.paid < 100 ? 86 : 78, border: `6px solid ${CK.ink}`, borderRadius: q.paid < 100 ? '50%' : 0, background: q.paid < 100 ? '#e4eaf1' : '#8fdca6', display: 'grid', placeItems: 'center', font: `700 ${q.paid < 100 ? 28 : 40}px/1 ${CK.letters}` }}>{tag(q.paid)}</div>
      </Part>
      <div style={{ position: 'absolute', left: 619, top: 149, width: 7, height: 426, background: CK.ink }} />
      <div style={{ position: 'absolute', left: 626, top: 149, width: 609, height: 426, padding: '16px 24px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ height: 112, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}><MathBolt m={m} size={100} /><HelpLinks m={m} style={{ flex: 'none' }} /></div>
        <Part id="change" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 14, minHeight: 0 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 8 }}><Sum size={24}>{M.money(q.price)}</Sum><Sum size={44}>{M.money(q.price + total)}</Sum><Sum size={24}>{M.money(q.paid)}</Sum></div>
            <div style={{ height: 36, border: `6px solid ${CK.ink}`, background: CK.paper }}><div style={{ height: '100%', width: `${Math.min(100, total / q.answer * 100)}%`, background: over ? CK.red : total === q.answer ? CK.green : CK.yellow, transition: 'width .2s' }} /></div>
          </div>
          <div style={{ flex: 1, border: `5px dashed ${CK.ink}`, padding: '8px 12px', display: 'flex', flexWrap: 'wrap', alignContent: 'flex-start', gap: 7, overflow: 'hidden' }}>
            {given.map((c, i) => <button type="button" key={i} data-tool="take_back_money" disabled={m.phase !== 'play'} onClick={() => takeBack(i)} aria-label={`Take back ${tag(c)}`} style={{ ...shape(c), width: c < 100 ? 50 : 84, height: 50, padding: 0, border: `4px solid ${CK.ink}`, font: `700 18px/1 ${CK.letters}` }}>{tag(c)}</button>)}
            {!given.length && <span style={{ fontWeight: 700, fontSize: 20, padding: 4 }}>The change you give goes here.</span>}
          </div>
        </Part>
      </div>
      {!m.won && (
        <div style={{ ...window.ROUND_ROW, left: 32, width: 990, display: 'flex', alignItems: 'center', gap: 20 }}>
          <MicButton m={m} />
          <Part id="till" style={{ display: 'flex', alignItems: 'center', gap: till.length > 6 ? 10 : 16 }}>
            {till.map((c) => <Btn key={c} tool="give_money" pad={0} aria-label={`Give ${M.coinWords([c])}`} onClick={() => give(c)} style={{ ...shape(c, till.length > 6 ? .92 : 1), minWidth: 0, font: `700 ${c >= 100 ? 33 : c === 25 ? 30 : 25}px/1 ${CK.letters}` }}>{tag(c)}</Btn>)}
          </Part>
        </div>
      )}
      <DoneButton m={m} ready={given.length > 0} full={total === q.answer} />
      {!config.student && <window.SideTests buttons={m.phase !== 'play' ? [] : [
        ['Gives it right', () => { m.facts.current.demo = true; setGiven(M.countUp(q)); setTimeout(() => m.now.current.check(), 700); }],
        ['Gives too much', () => { m.facts.current.demo = true; setGiven([...M.countUp(q), till[till.length - 1]]); setTimeout(() => m.now.current.check(), 700); }],
      ]} />}
    </window.ComicPage>
  );
}

Object.assign(window, { ShopScreen });
