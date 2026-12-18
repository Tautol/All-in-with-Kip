import { newDeck } from './cards.js';
import { score } from './evaluate.js';
// One hand of No-Limit Hold'em. io = { emit(type,data), act(player, view) -> Promise<{type, to?}>, deck? }
// The full board is drawn up front (enables the Deck Tracker gadget) and revealed street by street.
export async function playHand(players, dealer, blinds, io) {
  const seats = players.filter(p => p.chips > 0);
  const n = seats.length; if (n < 2) return null;
  const deck = io.deck ? io.deck.slice() : newDeck();
  for (const p of players) { p.hole = []; p.folded = p.chips <= 0; p.allIn = false; p.bet = 0; p.total = 0; p.acted = false; p.out = p.chips <= 0; }
  for (const p of seats) p.hole = [deck.shift(), deck.shift()];
  const board5 = deck.splice(0, 5);
  const h = { players, seats, board: [], board5, pot: 0, currentBet: 0, minRaise: blinds.bb, street: 0, dealer, blinds, log: [] };
  io.emit('deal', h);
  const order = idx => { const o = []; for (let i = 0; i < n; i++) o.push(seats[(idx + i) % n]); return o; };
  const di = Math.max(0, seats.indexOf(players[dealer])) ;
  const sbI = n === 2 ? di : (di + 1) % n, bbI = (sbI + 1) % n;
  const put = (p, amt) => { amt = Math.min(amt, p.chips); p.chips -= amt; p.bet += amt; p.total += amt; h.pot += amt; if (p.chips === 0) p.allIn = true; return amt; };
  put(seats[sbI], blinds.sb); put(seats[bbI], blinds.bb); h.currentBet = blinds.bb;
  io.emit('blinds', { sb: seats[sbI], bb: seats[bbI], h });
  const live = () => seats.filter(p => !p.folded);
  const canAct = () => seats.filter(p => !p.folded && !p.allIn);
  for (h.street = 0; h.street < 4; h.street++) {
    if (h.street > 0) {
      for (const p of seats) { p.bet = 0; p.acted = false; }
      h.currentBet = 0; h.minRaise = blinds.bb;
      h.board = board5.slice(0, h.street === 1 ? 3 : h.street + 2);
      io.emit('board', h);
    }
    const ca = canAct();
    if (live().length > 1 && (ca.length >= 2 || (ca.length === 1 && ca[0].bet < h.currentBet))) {
      let idx = h.street === 0 ? (bbI + 1) % n : (n === 2 ? (di + 1) % n : (di + 1) % n);
      let guard = 0;
      while (guard++ < 200) {
        if (live().length < 2) break;
        const pending = canAct().filter(p => !p.acted || p.bet < h.currentBet);
        if (!pending.length) break;
        const p = seats[idx]; idx = (idx + 1) % n;
        if (p.folded || p.allIn || (p.acted && p.bet >= h.currentBet)) continue;
        if (canAct().length === 1 && p.bet >= h.currentBet) { p.acted = true; continue; }
        const toCall = h.currentBet - p.bet;
        const view = { h, toCall, minTo: Math.min(p.chips + p.bet, h.currentBet + h.minRaise), maxTo: p.chips + p.bet, pot: h.pot, board: h.board, street: h.street,
          canRaise: p.chips > toCall && seats.some(q => q !== p && !q.folded && !q.allIn) }; // nobody left who could call a raise: no raising
        let a = await io.act(p, view);
        if ((a.type === 'raise' || a.type === 'allin') && !view.canRaise) a = { type: toCall ? 'call' : 'check' };
        if (a.type === 'check' && toCall > 0) a = { type: 'fold' };
        if (a.type === 'call' && toCall === 0) a = { type: 'check' };
        if (a.type === 'fold') { p.folded = true; }
        else if (a.type === 'check') { }
        else if (a.type === 'call') { put(p, toCall); }
        else { // raise / allin: a.to = total street bet
          let to = a.type === 'allin' ? p.chips + p.bet : Math.max(a.to | 0, view.minTo); to = Math.min(to, p.chips + p.bet);
          const inc = to - h.currentBet;
          put(p, to - p.bet);
          if (inc > 0) { if (inc >= h.minRaise) { h.minRaise = inc; for (const q of seats) if (q !== p) q.acted = false; } else { for (const q of seats) if (q !== p && q.bet < to) q.acted = false; } h.currentBet = Math.max(h.currentBet, to); a = { type: p.allIn ? 'allin' : (toCall ? 'raise' : 'bet'), to }; }
          else a = { type: p.allIn ? 'allin' : 'call' };
        }
        p.acted = true; h.log.push({ p: p.id, a: a.type, street: h.street });
        io.emit('action', { p, a, h });
      }
    }
    if (live().length < 2) break;
  }
  // Return uncalled bet, then award pots (with side pots).
  const winners = [];
  const sawFlop = h.board.length >= 3 || live().length > 1;
  if (live().length > 1) { h.board = board5.slice(); io.emit('board', h); }
  const contrib = seats.map(p => ({ p, t: p.total }));
  const levels = [...new Set(contrib.filter(c => !c.p.folded).map(c => c.t))].sort((a, b) => a - b);
  let prev = 0; const pots = [];
  for (const L of levels) {
    let amt = 0; for (const c of contrib) amt += Math.max(0, Math.min(c.t, L) - prev);
    const elig = contrib.filter(c => !c.p.folded && c.t >= L).map(c => c.p);
    if (amt > 0) pots.push({ amt, elig }); prev = L;
  }
  // Folded chips above the top live level go to the last pot.
  let extra = 0; for (const c of contrib) extra += Math.max(0, c.t - prev); if (extra && pots.length) pots[pots.length - 1].amt += extra;
  // House rake (grind tables): a % of the pot, capped, only if the hand saw a flop ("no flop, no drop").
  h.rake = 0;
  if (blinds.rake && sawFlop) { let r = Math.min(blinds.rake.cap, Math.floor(pots.reduce((t, x) => t + x.amt, 0) * blinds.rake.pct)); h.rake = r; for (const pot of pots) { const t = Math.min(r, pot.amt); pot.amt -= t; r -= t; if (!r) break; } }
  for (const p of live()) p.score = live().length > 1 ? score(p.hole.concat(h.board)) : 0;
  for (const pot of pots) {
    if (pot.elig.length === 1) { pot.elig[0].chips += pot.amt; winners.push({ p: pot.elig[0], amt: pot.amt }); continue; }
    const best = Math.max(...pot.elig.map(p => p.score)); const ws = pot.elig.filter(p => p.score === best);
    const share = Math.floor(pot.amt / ws.length); let rem = pot.amt - share * ws.length;
    for (const w of ws) { const amt = share + (rem-- > 0 ? 1 : 0); w.chips += amt; winners.push({ p: w, amt }); }
  }
  h.showdown = live().length > 1; h.winners = winners; h.pot = 0;
  io.emit('result', h);
  return h;
}
// Dealer Whisperer: for each target seat (index among players with chips), look at `tries` candidate starting pairs and keep the best.
// Swaps only with cards past the holes+board, so the board stays as random as ever.
export function nudgeDeck(deck, nSeats, targets, tries, strength, rng = Math.random) {
  const d = deck.slice(), lo = nSeats * 2 + 5;
  for (const t of targets) {
    let best = [d[2 * t], d[2 * t + 1]], bs = strength(best[0], best[1]), bi = null;
    for (let k = 1; k < tries; k++) { const i = lo + ((rng() * (d.length - lo - 1)) | 0), j = i + 1; const sc = strength(d[i], d[j]); if (sc < bs) { bs = sc; bi = [i, j]; } }
    if (bi) { [d[2 * t], d[bi[0]]] = [d[bi[0]], d[2 * t]]; [d[2 * t + 1], d[bi[1]]] = [d[bi[1]], d[2 * t + 1]]; }
  }
  return d;
}
// Build a deck that deals given holes (by seat order among players with chips) and board, rest random.
export function riggedDeck(holes, board, rng = Math.random) {
  const fixed = [...holes.flat(), ...board]; const rest = newDeck(rng).filter(c => !fixed.includes(c));
  const d = []; for (const hh of holes) d.push(...hh); d.push(...board); while (d.length < holes.length * 2 + 5) d.push(rest.shift());
  return d.concat(rest);
}
