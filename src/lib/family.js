/* family.js — Word Lab opened from a child's own page in FamilyOS (window.Family), at an address
   like /learn/P2/. There it starts on that child's games, and leaving goes back to their page.
   Anywhere else window.Family is null. The server's side is server/family.js. */
export function familyPage({ pathname, search } = window.location) {
  const id = /^\/learn\/([A-Z][1-9]\d?)\//.exec(pathname)?.[1];
  if (!id) return null;
  const token = new URLSearchParams(search).get('token'); // FamilyOS's own, if it uses one: the way back needs it
  const back = `/kid/${id}${token ? `?token=${encodeURIComponent(token)}` : ''}`;
  let from = '';
  try { from = new URL(document.referrer).pathname; } catch (e) {}

  async function call(method = 'GET', body) {
    const r = await fetch('api/family', { method, headers: body && { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || `The server answered ${r.status}`);
    return data;
  }
  return {
    id, back,
    who: () => call(), // { student } or { student: null, name, choices, room }
    choose: (pick) => call('POST', pick).then((d) => d.student),
    // Back through the pages opened here to the one that opened Word Lab, so the TV's Back button
    // has no extra steps to undo. If that doesn't leave, go there directly.
    leave() {
      if (from !== `/kid/${id}`) { window.location.assign(back); return; }
      const t = setTimeout(() => window.location.assign(back), 1000);
      window.addEventListener('pagehide', () => clearTimeout(t), { once: true });
      // A moment later: a card that just closed may still be taking its own step back.
      setTimeout(() => window.history.go(-1 - (window.history.state?.wordLab || 0)), 150);
    },
  };
}

if (typeof window !== 'undefined') window.Family = familyPage();
