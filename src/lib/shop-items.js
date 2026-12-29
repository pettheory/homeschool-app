/* shop-items.js — what the Star shop sells. Used by the shop page and by the server, which
   decides the price. One thing per place can be worn at a time. Prices are in stars; a round of
   six right first time earns 18. The drawings are in word-art.js (`extra`).
   Changing a price is safe: what was paid is saved with each purchase. Never reuse or remove
   an id, or something a child bought would disappear. */
export const ITEMS = [
  { id: 'hat', name: 'Party hat', cost: 10, place: 'head' },
  { id: 'bow', name: 'Bow tie', cost: 10, place: 'neck' },
  { id: 'shades', name: 'Cool shades', cost: 15, place: 'face' },
  { id: 'cape', name: 'Red cape', cost: 20, place: 'back' },
  { id: 'butterfly', name: 'Butterfly', cost: 20, place: 'air' },
  { id: 'night', name: 'Night sky', cost: 25, place: 'sky' },
  { id: 'tree', name: 'Tree', cost: 25, place: 'land' },
  { id: 'frog', name: 'Frog friend', cost: 30, place: 'friend' },
  { id: 'duck', name: 'Duck friend', cost: 30, place: 'friend' },
  { id: 'crown', name: 'Crown', cost: 40, place: 'head' },
  { id: 'rocket', name: 'Rocket', cost: 60, place: 'air' },
  { id: 'castle', name: 'Castle', cost: 80, place: 'land' },
];
export const findItem = (id) => ITEMS.find((i) => i.id === id) || null;
// Put something on: it takes the place of whatever was there.
export const putOn = (wearing, id) => [...wearing.filter((w) => findItem(w)?.place !== findItem(id).place), id];
