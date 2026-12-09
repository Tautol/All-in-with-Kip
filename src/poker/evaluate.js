import { rank, suit } from './cards.js';
// Score a 5-7 card hand. Higher number = better. Allocation-light for speed (used in Monte Carlo hints).
export const CATEGORY = ['High card','Pair','Two pair','Trips','Straight','Flush','Full house','Quads','Straight flush'];
const rc = new Int8Array(13), sc = new Int8Array(4);
function straightTop(mask) { // mask bit r set if rank present; returns top rank of best straight or -1
  if ((mask & 0x100F) === 0x100F) { /* wheel handled below */ }
  for (let t = 12; t >= 4; t--) if (((mask >> (t - 4)) & 31) === 31) return t;
  return (mask & 0x100F) === 0x100F ? 3 : -1;
}
const pack = (cat, ks) => { let v = cat; for (let i = 0; i < 5; i++) v = v * 16 + (ks[i] ?? 0); return v; };
export function score(cards) {
  rc.fill(0); sc.fill(0); let mask = 0;
  for (const c of cards) { rc[rank(c)]++; sc[suit(c)]++; mask |= 1 << rank(c); }
  let fs = -1; for (let s = 0; s < 4; s++) if (sc[s] >= 5) fs = s;
  if (fs >= 0) {
    let fm = 0; for (const c of cards) if (suit(c) === fs) fm |= 1 << rank(c);
    const st = straightTop(fm); if (st >= 0) return pack(8, [st]);
  }
  const quads = [], trips = [], pairs = [], singles = [];
  for (let r = 12; r >= 0; r--) { const n = rc[r]; if (n === 4) quads.push(r); else if (n === 3) trips.push(r); else if (n === 2) pairs.push(r); else if (n === 1) singles.push(r); }
  if (quads.length) { const k = [...trips, ...pairs, ...singles].sort((a, b) => b - a)[0]; return pack(7, [quads[0], k]); }
  if (trips.length && (trips.length > 1 || pairs.length)) return pack(6, [trips[0], Math.max(trips[1] ?? -1, pairs[0] ?? -1)]);
  if (fs >= 0) { const ks = []; for (let r = 12; r >= 0 && ks.length < 5; r--) for (const c of cards) if (suit(c) === fs && rank(c) === r) ks.push(r); return pack(5, ks); }
  const st = straightTop(mask); if (st >= 0) return pack(4, [st]);
  if (trips.length) return pack(3, [trips[0], ...singles.slice(0, 2)]);
  if (pairs.length >= 2) { const k = Math.max(pairs[2] ?? -1, singles[0] ?? -1); return pack(2, [pairs[0], pairs[1], k]); }
  if (pairs.length) return pack(1, [pairs[0], ...singles.slice(0, 3)]);
  return pack(0, singles.slice(0, 5));
}
export const category = s => CATEGORY[Math.floor(s / 16 ** 5)];
// Monte Carlo equity for the implant hint system. known: cards we can see (incl. partner's hand).
export function equity(hole, board, opponents, known = [], iters = 600, rng = Math.random, oppKnown = []) {
  // oppKnown[o] = cards we can see in opponent o's hand (e.g. from the Marked-Card Lens); the rest of their hand is random.
  const seen = oppKnown.flat();
  const used = new Set([...hole, ...board, ...known, ...seen]); const pool = [];
  for (let c = 0; c < 52; c++) if (!used.has(c)) pool.push(c);
  let win = 0; const need = 5 - board.length, n = pool.length;
  const buf = pool.slice(); const draw = need + opponents * 2 - seen.length;
  for (let it = 0; it < iters; it++) {
    for (let i = 0; i < draw; i++) { const j = i + ((rng() * (n - i)) | 0); [buf[i], buf[j]] = [buf[j], buf[i]]; }
    const b = board.concat(buf.slice(0, need)); const me = score(hole.concat(b));
    let tie = 1, lost = false, k = need;
    for (let o = 0; o < opponents; o++) {
      const kn = oppKnown[o] || []; const h = kn.slice(); while (h.length < 2) h.push(buf[k++]);
      const s = score([h[0], h[1], ...b]); if (s > me) { lost = true; break; } if (s === me) tie++;
    }
    if (!lost) win += 1 / tie;
  }
  return win / iters;
}
// Of all possible hidden cards an opponent with one visible card could hold, the share whose hand beats ours right now.
export function beatShare(hole, board, oppCard, dead = []) {
  const used = new Set([...hole, ...board, oppCard, ...dead]); const me = score(hole.concat(board)); let beat = 0, n = 0;
  for (let c = 0; c < 52; c++) if (!used.has(c)) { n++; if (score([oppCard, c, ...board]) > me) beat++; }
  return n ? beat / n : 0;
}
// Plain-English hand name, e.g. "Jack high", "Pair of Kings", "Full house, Sevens full of Queens". Works with 2-7 cards.
const RN = ['Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Jack', 'Queen', 'King', 'Ace'];
const RP = ['Twos', 'Threes', 'Fours', 'Fives', 'Sixes', 'Sevens', 'Eights', 'Nines', 'Tens', 'Jacks', 'Queens', 'Kings', 'Aces'];
export function describe(cards) {
  const s = score(cards), cat = Math.floor(s / 16 ** 5), k = [4, 3, 2, 1, 0].map(i => Math.floor(s / 16 ** i) % 16);
  switch (cat) {
    case 0: return `${RN[k[0]]} high`;
    case 1: return `Pair of ${RP[k[0]]}`;
    case 2: return `Two pair, ${RP[k[0]]} and ${RP[k[1]]}`;
    case 3: return `Three ${RP[k[0]]}`;
    case 4: return `Straight, ${RN[k[0]]} high`;
    case 5: return `Flush, ${RN[k[0]]} high`;
    case 6: return `Full house, ${RP[k[0]]} full of ${RP[k[1]]}`;
    case 7: return `Four ${RP[k[0]]}`;
    default: return k[0] === 12 ? 'Royal flush' : `Straight flush, ${RN[k[0]]} high`;
  }
}
// Draw detector (flop/turn only): names straight/flush draws and counts outs (unseen cards that complete one).
export function draws(hole, board, dead = []) {
  if (board.length < 3 || board.length > 4) return null;
  const cards = hole.concat(board), now = Math.floor(score(cards) / 16 ** 5);
  if (now >= 4) return null; // already a straight or better
  const used = new Set([...cards, ...dead]); let outs = 0; const straightRanks = new Set(); let flushOuts = 0;
  for (let c = 0; c < 52; c++) if (!used.has(c)) {
    const sc = score(cards.concat(c)), cat = Math.floor(sc / 16 ** 5);
    if (board.length === 4 && sc <= score(board.concat(c))) continue; // the board plays: not your out, everyone has it
    if (cat >= 4 && cat !== 6 && cat !== 7) { outs++; if (cat === 5 || cat === 8) flushOuts++; if (cat === 4 || cat === 8) straightRanks.add(rank(c)); }
  }
  if (!outs) return null;
  const parts = [];
  if (flushOuts) parts.push('flush draw');
  if (straightRanks.size >= 2) parts.push('open-ended straight draw'); else if (straightRanks.size === 1) parts.push('gutshot straight draw');
  return { name: parts.join(' + '), outs };
}
