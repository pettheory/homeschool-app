/* themes.js — how a player's pages look, and who turns up when an answer is right (window.THEMES).
   Used by the pages, and by the server for the choices a student can save. The drawings are in
   word-art.js and the celebration is screens/party.jsx. See docs/specs/themes.md.
   Never reuse or remove an id: students have it saved. */

// page, dot: behind everything. scene: behind a word's picture, unless its drawing needs water or
// night. main: the big buttons (white writing has to be readable on it). now, nowDot: where they
// are, and the last page. guests: who turns up, in turn, and how they come in. bits: what flies
// about. words: come first when it's time for new ones, always from the student's own level.
export const THEMES = [
  { id: 'comic', name: 'Comic', about: 'Bold and bright', page: '#ffffff', dot: null, scene: null, main: '#e5261f', mainDot: '#cf1a14', now: '#ffd400', nowDot: '#ffc000',
    guests: [['frog', 'hop'], ['kite', 'fly'], ['sun', 'rise']], bits: ['star', 'spark', 'ring'], colours: ['#e5261f', '#ffd400', '#1f8fff', '#35b85a'], words: [] },
  { id: 'princess', name: 'Princess', about: 'Crowns and castles', page: '#fff4fa', dot: '#ffe1f0', scene: { bg: '#ffdcec', dot: '#ffbfdc' }, main: '#c2256e', mainDot: '#a81a5c', now: '#ff9ccb', nowDot: '#ff86be',
    guests: [['princess', 'hop'], ['castle', 'rise'], ['butterfly', 'fly']], bits: ['heart', 'spark', 'crown'], colours: ['#ff5fa8', '#ffd400', '#c9a2ff', '#ffffff'],
    words: ['king', 'ball', 'kiss', 'ring', 'dress', 'song', 'bell', 'crown', 'queen', 'royal', 'flower', 'rainbow', 'magic', 'castle', 'dragon', 'candle', 'mirror', 'sparkle', 'garden', 'princess', 'diamond', 'unicorn', 'knight', 'beautiful', 'ponies', 'dancing', 'shield', 'entrance', 'orchestra', 'occasion'] },
  { id: 'space', name: 'Space', about: 'Rockets and planets', page: '#f4f3ff', dot: '#e3e0ff', scene: { bg: '#d5d2ff', dot: '#bab5ff' }, main: '#3a2fa0', mainDot: '#2f2588', now: '#a9a2ff', nowDot: '#968eff',
    guests: [['rocket', 'land'], ['planet', 'rise'], ['moon', 'fly']], bits: ['star', 'spark', 'ring'], colours: ['#ffd400', '#ffffff', '#ff9d2e', '#8f86ff'],
    words: ['sun', 'sky', 'jet', 'star', 'moon', 'dark', 'globe', 'night', 'light', 'bright', 'cloud', 'quiet', 'saucer', 'planet', 'comet', 'rocket', 'spaceship', 'moonlight', 'satellite', 'spinning', 'floating', 'darkness', 'astronaut', 'telescope', 'science', 'atmosphere'] },
  { id: 'ocean', name: 'Ocean', about: 'Fish and bubbles', page: '#effaff', dot: '#d6f1fb', scene: { bg: '#c5eefa', dot: '#a0dff2' }, main: '#0a6795', mainDot: '#07567d', now: '#7fd8f0', nowDot: '#64cbe7',
    guests: [['fish', 'fly'], ['turtle', 'hop'], ['ship', 'rise']], bits: ['ring', 'ring', 'star'], colours: ['#ffffff', '#7fd8f0', '#ffd400', '#ff9d2e'],
    words: ['fin', 'shell', 'net', 'fish', 'ship', 'crab', 'swim', 'shark', 'whale', 'beach', 'water', 'sail', 'oyster', 'dolphin', 'turtle', 'lobster', 'shells', 'sailboat', 'ocean', 'octopus', 'island', 'swimming', 'treasure', 'submarine', 'aquarium', 'anchor', 'enormous'] },
];
export const WEEKLY = 'week'; // a new one every Monday, in this order
export const THEME_IDS = [WEEKLY, ...THEMES.map((t) => t.id)];
const DAY = 24 * 60 * 60 * 1000;

// Whole weeks, counted from a Monday, on the family's own clock.
export function weekNumber(now = Date.now()) {
  const d = new Date(now), day = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
  return Math.floor((day + 3) / 7); // day 0 was a Thursday
}
export const themeOfWeek = (now) => THEMES[weekNumber(now) % THEMES.length];
export const themeFor = (pick = WEEKLY, now = Date.now()) => THEMES.find((t) => t.id === pick) || themeOfWeek(now);
export const guestAt = (theme, n) => theme.guests[n % theme.guests.length]; // in turn, never by luck

if (typeof window !== 'undefined') window.THEMES = { all: THEMES, ids: THEME_IDS, WEEKLY, ofWeek: themeOfWeek, for: themeFor, guest: guestAt };
