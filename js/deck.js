// Kolory: 0 pik, 1 kier, 2 trefl, 3 karo. Figury: 1 as, 11 walet, 12 dama, 13 król.
export const SUITS = ['pik', 'kier', 'trefl', 'karo'];
export const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'W', 'D', 'K'];
const NAMES = ['', 'as', 'dwójka', 'trójka', 'czwórka', 'piątka', 'szóstka', 'siódemka', 'ósemka', 'dziewiątka', 'dziesiątka', 'walet', 'dama', 'król'];
export const isRed = s => (s & 1) === 1;
export const make = id => ({ id, s: Math.floor(id / 13) % 4, r: id % 13 + 1 });
export const cardName = c => `${NAMES[c.r]} ${SUITS[c.s]}`;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
export function shuffle(a, rnd) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
