/* word-art.js — comic drawings for some of the words (window.WordArt).
   Each drawing is flat colour with a thick black outline in a 200×180 box, plus the
   scene it sits in. Words without a drawing fall back to their emoji (see Art in
   screens/comic-kit.jsx), so adding one here is all it takes to upgrade a word. */
(function () {
  const K = '#111111', R = '#e5261f', RD = '#a81510', B = '#1f8fff', Y = '#ffd400', O = '#ff9d2e';
  const G = '#35b85a', GD = '#1d8a3e', P = '#ffa9c0', PD = '#ff7f9f', N = '#9a5a2b', C = '#fff3dc', S = '#c9d3df', W = '#ffffff';
  const o = (w = 7) => `stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const p = (d, fill = 'none', w = 7) => `<path d="${d}" fill="${fill}" ${w ? o(w) : ''}/>`;
  const c = (x, y, r, fill = K, w = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${w ? o(w) : ''}/>`;
  const e = (x, y, rx, ry, fill = K, w = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${w ? o(w) : ''}/>`;
  const r = (x, y, w, h, fill, rx = 0, s = 7) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${s ? o(s) : ''}/>`;
  const eye = (x, y, s = 9) => c(x, y, s) + c(x + s * 0.3, y - s * 0.35, s * 0.33, W);
  const flip = (inner) => `<g transform="translate(200 0) scale(-1 1)">${inner}</g>`;
  const both = (inner) => inner + flip(inner);
  const both140 = (d) => p(d, K, 4) + `<g transform="translate(140 0) scale(-1 1)">${p(d, K, 4)}</g>`;

  // scene: sky | grass | night | room | sea (waves in front) | splash (waves behind)
  const ART = {
    cat: ['room', both(p('M18 106 L48 113 M18 132 L48 126', 'none', 5)) + p('M40 104 V30 L72 56 H128 L160 30 V104 Q160 158 100 158 Q40 158 40 104Z', O)
      + both(p('M52 50 V72 L68 62Z', P, 0)) + p('M100 60 V78 M84 62 V72 M116 62 V72', 'none', 6) + eye(74, 100, 10) + eye(126, 100, 10)
      + p('M91 116 H109 L100 126Z', PD, 5) + p('M100 127 V133 Q92 144 82 136 M100 133 Q108 144 118 136', 'none', 5)],
    dog: ['grass', p('M48 72 Q48 26 100 26 Q152 26 152 72 V104 Q152 158 100 158 Q48 158 48 104Z', W) + e(126, 80, 21, 26, O)
      + both(p('M56 38 Q12 32 14 84 Q16 122 40 118 Q58 112 58 74Z', N)) + e(100, 118, 34, 25, C, 5) + eye(76, 82) + eye(124, 82)
      + p('M90 128 H110 V144 Q100 158 90 144Z', PD, 5) + e(100, 103, 14, 10) + p('M100 112 V122 Q90 134 78 126 M100 122 Q110 134 122 126', 'none', 5)],
    sun: ['sky', p('M100 6 L117 36 L150 24 L151 58 L186 66 L166 94 L188 122 L154 129 L152 163 L120 150 L100 178 L80 150 L48 163 L46 129 L12 122 L34 94 L14 66 L49 58 L50 24 L83 36Z', Y)
      + c(100, 93, 42, '#fff6c2', 7) + eye(86, 88, 7) + eye(114, 88, 7) + p('M82 104 Q100 122 118 104', 'none', 6)],
    pig: ['grass', both(p('M46 66 L30 20 L86 36Z', PD)) + c(100, 98, 62, P, 7) + e(100, 114, 29, 21, PD, 6) + e(90, 114, 4.5, 8) + e(110, 114, 4.5, 8)
      + eye(70, 84) + eye(130, 84) + p('M86 146 Q100 154 114 146', 'none', 5)],
    bus: ['grass', p('M14 138 V52 Q14 36 30 36 H160 Q174 36 178 52 L188 96 V138Z', Y) + r(28, 52, 32, 32, W, 4, 6) + r(70, 52, 32, 32, W, 4, 6) + r(112, 52, 28, 32, W, 4, 6)
      + p('M152 52 H164 L174 88 H152Z', W, 6) + p('M14 104 H186', 'none', 7) + c(54, 140, 21, K) + c(54, 140, 9, W) + c(146, 140, 21, K) + c(146, 140, 9, W) + c(178, 118, 6, R, 4)],
    fish: ['splash', `<g transform="rotate(-20 100 90) translate(4 34) scale(.8)">${p('M58 76 L8 28 Q22 76 8 124 Z', RD)}${p('M112 24 Q132 -8 164 26 Z', RD)}${p('M44 76 C70 14 168 4 226 72 C172 146 74 138 44 76 Z', R, 0)}${p('M44 76 C74 138 172 146 226 72 C176 112 104 112 44 76 Z', RD, 0)}<path d="M106 24 Q126 76 104 128 M138 22 Q160 76 138 128" fill="none" stroke="${C}" stroke-width="11"/>${p('M44 76 C70 14 168 4 226 72 C172 146 74 138 44 76 Z')}${c(190, 62, 13, W, 4)}${c(193, 63, 6)}</g>`],
    ship: ['sea', p('M100 112 V14') + p('M110 22 Q168 58 110 98Z', W) + p('M90 32 Q42 64 90 98Z', Y) + p('M22 112 H178 L154 160 H46Z', R) + both(c(68, 134, 7, W, 5)) + c(100, 134, 7, W, 5)],
    frog: ['grass', both(c(60, 48, 27, G, 7)) + p('M18 106 Q18 58 100 58 Q182 58 182 106 Q182 160 100 160 Q18 160 18 106Z', G) + both(c(60, 46, 16, W, 5) + c(63, 47, 8)) + both(e(40, 112, 11, 7, PD))
      + p('M50 114 Q100 152 150 114', 'none', 7) + c(92, 86, 3.5) + c(108, 86, 3.5)],
    duck: ['sea', p('M20 92 Q36 114 60 102 Q80 94 96 98 Q80 80 88 54 Q98 26 128 28 Q162 32 160 64 Q158 80 146 90 Q176 106 168 136 Q158 166 104 166 H78 Q28 164 20 92Z', Y)
      + p('M156 50 L194 62 L158 76Z', O) + p('M60 122 Q96 102 124 124 Q112 150 84 148 Q66 142 60 122Z', '#ffb300', 6) + eye(132, 56, 8)],
    tree: ['grass', p('M84 100 H116 L124 172 H76Z', N) + p('M58 122 Q14 122 18 84 Q20 56 48 54 Q52 12 100 10 Q148 12 152 54 Q180 56 182 84 Q186 122 142 122Z', G)
      + p('M58 74 Q66 62 78 66 M104 44 Q114 34 126 42', 'none', 5) + c(70, 96, 10, R, 5) + c(116, 74, 10, R, 5) + c(146, 98, 10, R, 5)],
    moon: ['night', p('M126 10 Q48 10 40 88 Q42 168 126 172 Q86 142 86 90 Q88 40 126 10Z', Y) + eye(62, 82, 7) + p('M56 104 Q64 114 76 110', 'none', 5)
      + p('M150 40 L156 56 L172 58 L160 69 L164 86 L150 76 L136 86 L140 69 L128 58 L144 56Z', W, 5) + p('M152 118 L156 128 L167 130 L159 137 L161 148 L152 142 L143 148 L145 137 L137 130 L148 128Z', W, 5)],
    cake: ['room', e(100, 160, 88, 13, S, 7) + r(26, 92, 148, 66, PD, 8) + p('M26 96 Q26 86 36 86 H164 Q174 86 174 96 V114 Q162 134 149 114 Q137 98 125 114 Q112 136 100 114 Q88 98 75 114 Q62 134 50 114 Q38 100 26 114Z', W)
      + r(58, 48, 84, 40, R, 6) + p('M58 62 Q72 76 86 62 Q100 48 114 62 Q128 76 142 62 V50 H58Z', W, 6) + r(94, 20, 12, 28, B, 2, 5) + p('M100 -4 Q112 10 100 19 Q88 10 100 -4Z', Y, 5)],
    train: ['grass', c(150, 14, 11, W, 6) + c(172, 4, 7, W, 5) + p('M116 66 V44 L106 26 H150 L140 44 V66Z', Y) + r(66, 64, 100, 58, R, 10) + r(20, 32, 60, 90, B, 5) + r(34, 50, 32, 28, W, 3, 6) + r(10, 22, 80, 14, Y, 6)
      + p('M92 82 H150', 'none', 6) + p('M160 122 H172 L194 156 H152Z', Y) + c(48, 142, 24, S, 7) + c(48, 142, 6) + c(104, 148, 18, S, 7) + c(104, 148, 5) + c(144, 148, 18, S, 7) + c(144, 148, 5)],
    apple: ['room', p('M100 54 Q74 32 46 46 Q14 66 26 112 Q40 168 78 168 Q90 168 100 161 Q110 168 122 168 Q160 168 174 112 Q186 66 154 46 Q126 32 100 54Z', R)
      + p('M158 60 Q176 80 164 116 Q152 158 124 160 Q150 130 158 60Z', RD, 0) + p('M46 76 Q50 62 64 60', 'none', 0) + e(58, 82, 9, 15, W) + p('M100 56 Q96 32 108 14', 'none', 9) + p('M108 36 Q124 6 160 16 Q146 48 108 36Z', G)],
    house: ['grass', r(130, 24, 22, 44, N) + r(38, 80, 124, 86, C) + p('M12 90 L100 14 L188 90Z', R) + p('M82 166 V122 Q82 106 100 106 Q118 106 118 122 V166Z', B) + c(110, 140, 4) + both(r(50, 108, 22, 26, Y, 2, 5)) + c(100, 62, 11, Y, 6)],
    rocket: ['night', p('M76 140 Q74 170 100 182 Q126 170 124 140Z', O) + p('M88 142 Q88 160 100 168 Q112 160 112 142Z', Y, 0) + both(p('M66 92 L30 144 L70 140Z', R)) + p('M100 0 Q146 40 140 98 L130 144 H70 L60 98 Q54 40 100 0Z', W)
      + p('M100 0 Q126 24 135 54 H65 Q74 24 100 0Z', R) + c(100, 86, 18, B, 7) + p('M72 122 H128', 'none', 6)],
    castle: ['grass', p('M44 34 V2 L76 13 L44 24', Y, 6) + flip(p('M44 34 V2', 'none', 6)) + p('M156 2 L188 13 L156 24Z', R, 6) + r(56, 76, 88, 90, S) + p('M62 78 V60 H78 V68 H92 V60 H108 V68 H122 V60 H138 V78Z', S)
      + both(r(22, 56, 44, 110, '#e4eaf1') + p('M14 58 V34 H28 V45 H37 V34 H51 V45 H60 V34 H74 V58Z', '#e4eaf1') + r(37, 78, 14, 28, K, 7, 0)) + p('M80 166 V130 Q80 108 100 108 Q120 108 120 130 V166Z', N) + p('M100 110 V164', 'none', 4)],
    turtle: ['grass', p('M34 108 Q14 118 2 142 Q22 146 44 138Z', G) + r(40, 122, 32, 40, G, 12) + r(108, 122, 32, 40, G, 12) + p('M138 112 Q140 58 170 58 Q198 62 194 92 Q188 118 152 132Z', G) + p('M20 130 Q22 38 88 36 Q154 38 156 130Z', GD)
      + p('M88 56 L114 74 L106 104 H70 L62 74Z', Y, 6) + p('M88 56 V38 M114 74 L138 66 M106 104 L118 126 M70 104 L58 126 M62 74 L38 66', 'none', 6) + r(12, 118, 150, 18, C, 9) + eye(174, 82, 7) + p('M168 104 Q180 106 186 98', 'none', 5)],
    butterfly: ['sky', both(p('M100 84 Q82 8 34 14 Q-2 26 14 72 Q30 108 100 96Z', O) + p('M100 96 Q38 94 32 132 Q36 176 72 166 Q98 152 100 110Z', B) + c(46, 52, 14, Y, 6) + c(66, 134, 10, W, 5) + p('M97 54 Q90 26 72 20', 'none', 6) + c(70, 19, 5))
      + e(100, 102, 11, 50)],
    island: ['sea', p('M14 160 Q30 104 100 102 Q170 104 186 160Z', '#ffe08a') + p('M84 116 Q80 76 100 44 L114 48 Q100 82 106 116Z', N) + p('M88 92 H102 M91 72 H106', 'none', 5)
      + p('M108 46 Q82 26 46 52 Q80 62 108 46Z', G) + p('M108 46 Q96 4 54 10 Q78 38 108 46Z', G) + p('M108 46 Q124 2 164 14 Q142 40 108 46Z', G) + p('M108 46 Q142 26 174 60 Q138 66 108 46Z', G) + c(100, 54, 8, N, 5) + c(116, 56, 8, N, 5)],
    princess: ['room', p('M50 158 Q22 60 100 48 Q178 60 150 158 Q126 166 100 160 Q74 166 50 158Z', N) + p('M36 180 Q42 142 82 138 H118 Q158 142 164 180Z', PD) + p('M84 138 Q100 156 116 138', W, 5)
      + c(100, 104, 41, '#f3c193', 7) + p('M60 100 Q60 62 100 62 Q140 62 140 100 Q118 96 100 78 Q82 96 60 100Z', N, 6) + p('M66 58 L60 16 L82 34 L100 4 L118 34 L140 16 L134 58 Q100 46 66 58Z', Y, 6)
      + c(100, 36, 6, R, 3) + both(c(77, 42, 4.5, B, 3)) + both(e(76, 120, 8, 5, PD)) + eye(85, 108, 6.5) + eye(115, 108, 6.5) + p('M88 124 Q100 135 112 124', 'none', 5)],
    planet: ['night', `<g transform="rotate(-16 100 90)">${p('M12 92 A88 25 0 0 1 188 92', 'none', 21)}<path d="M12 92 A88 25 0 0 1 188 92" fill="none" stroke="${Y}" stroke-width="8" stroke-linecap="round"/>${c(100, 90, 60, O, 7)}${e(74, 60, 13, 8, '#ffc27a')}${e(130, 128, 10, 6, '#e07b12')}${eye(82, 80, 8)}${eye(118, 80, 8)}${p('M88 93 Q100 104 112 93', 'none', 5)}${p('M12 92 A88 25 0 0 0 188 92', 'none', 21)}<path d="M12 92 A88 25 0 0 0 188 92" fill="none" stroke="${Y}" stroke-width="8" stroke-linecap="round"/></g>`],
  };

  // Drawings that aren't words: things in the math games, and what the Star shop sells.
  // Each has the box to show it in. What Bolt wears is drawn where it sits on him (140×140).
  const EXTRA = {
    cookie: ['0 0 200 180', c(100, 90, 74, '#d9964a', 7) + c(74, 66, 11, '#5a2f12') + c(122, 60, 10, '#5a2f12') + c(100, 98, 11, '#5a2f12') + c(66, 112, 9, '#5a2f12') + c(134, 112, 11, '#5a2f12')],
    kite: ['0 0 200 180', p('M100 4 L150 62 L100 128 L50 62Z', R) + p('M100 4 V128 M50 62 H150', 'none', 5) + p('M100 128 Q120 142 104 154 T112 178', 'none', 5)],
    hat: ['34 -28 72 76', p('M46 38 L70 -10 L94 38 Q70 47 46 38Z', B, 5) + c(67, 14, 4, Y) + c(77, 26, 4, Y) + c(61, 31, 4, Y) + c(70, -13, 8, Y, 4)],
    crown: ['36 -10 68 62', p('M44 40 V8 L57 22 L70 0 L83 22 L96 8 V40 Q70 48 44 40Z', Y, 5) + c(57, 33, 3.5, R) + c(70, 35, 3.5, B) + c(83, 33, 3.5, R)],
    bow: ['44 78 52 44', p('M70 101 L51 90 V112Z M70 101 L89 90 V112Z', R, 5) + c(70, 101, 6, R, 4)],
    shades: ['32 48 76 38', p('M36 60 H104', 'none', 5) + both140('M43 59 H66 V67 Q65 77 54 77 Q43 77 43 67Z') + '<path d="M50 64 L55 72 M81 64 L86 72" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>'],
    cape: ['-10 46 160 108', p('M42 54 Q6 94 0 138 Q34 150 70 140 Q106 150 140 138 Q134 94 98 54Z', R, 5)],
  };
  const picture = { night: 'moon' };

  window.WordArt = {
    words: Object.keys(ART),
    // Any drawing by name, as [viewBox, svg].
    pic: (name) => EXTRA[name] || ['0 0 200 180', (ART[picture[name] || name] || ['', ''])[1]],
    has: (word) => Object.prototype.hasOwnProperty.call(ART, word),
    svg: (word) => (ART[word] ? ART[word][1] : ''),
    scene: (word) => (ART[word] ? ART[word][0] : 'sky'),
  };
})();
