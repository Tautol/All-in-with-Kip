// Card = int 0..51: rank = c>>2 (0=2..12=A), suit = c&3
export const RANKS = '23456789TJQKA', SUITS = 'cdhs';
export const rank = c => c >> 2, suit = c => c & 3;
export const cardStr = c => RANKS[rank(c)] + SUITS[suit(c)];
export function newDeck(rng = Math.random) {
  const d = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) { const j = (rng() * (i + 1)) | 0; [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}
// Seedable RNG (mulberry32) for scripted/rigged hands and reproducible tests.
export function rngFrom(seed) {
  return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
