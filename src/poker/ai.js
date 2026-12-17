import { equity, beatShare } from './evaluate.js';
import { handPct } from './brain.js';
// Pre-flop: share of starting hands each personality plays, and raises with.
const TRAP = { rock: .4, shark: .35, station: .1, maniac: .05, bluffer: .15, rookie: .15 }; // chance to slow-play a monster on flop/turn
const CBET = { rock: .45, shark: .7, maniac: .85, station: .25, bluffer: .75, rookie: .4 }; // pre-flop raiser bets the flop
const PRE = { rock: [.12, .06], shark: [.22, .15], maniac: [.65, .4], station: [.6, .03], bluffer: [.38, .22], rookie: [.42, .06] };
// Personalities: tight (0..1 fold threshold bias), aggr (raise tendency), bluff (bluff freq), sticky (calls too much).
export const STYLES = {
  rock:    { tight: .75, aggr: .3, bluff: .03, sticky: .1 },
  shark:   { tight: .6,  aggr: .7, bluff: .12, sticky: .2 },
  maniac:  { tight: .2,  aggr: .9, bluff: .35, sticky: .3 },
  station: { tight: .3,  aggr: .15, bluff: .05, sticky: .8 },
  bluffer: { tight: .45, aggr: .6, bluff: .3, sticky: .25 },
  rookie:  { tight: .35, aggr: .35, bluff: .15, sticky: .55 },
};
const activeOpp = (p, h) => h.seats.filter(q => q !== p && !q.folded).length;
// Normal opponent. Returns {type, to?, read} where read = 'strong'|'weak'|'bluff' (for the Tell Reader gadget).
export function decide(p, v, rng = Math.random) {
  const s = STYLES[p.style] || STYLES.rookie, h = v.h;
  const opps = Math.max(1, activeOpp(p, h));
  const eq = equity(p.hole, h.board, opps, [], 220, rng);
  const fair = 1 / (opps + 1);
  const potOdds = v.toCall / (v.pot + v.toCall || 1);
  const strength = eq / fair; // >1 means better than average
  const short = p.chips < h.blinds.bb * 8; // short stacks get desperate
  const noise = (rng() - .5) * .25;
  const st = strength + noise + (short ? .35 : 0);
  let read = st > 1.35 ? 'strong' : 'weak';
  const raiseTo = mult => Math.min(v.maxTo, Math.max(v.minTo, Math.round(h.currentBet + (v.pot * mult))));
  if (h.street === 0) { // play the personality's starting-hand range
    const hp = handPct(p.hole[0], p.hole[1]), [vp, pf] = PRE[p.style] || PRE.rookie, raised = h.currentBet > h.blinds.bb, loosen = short ? 1.6 : 1;
    const to = Math.min(v.maxTo, Math.max(v.minTo, raised ? h.currentBet * 3 : Math.round(h.blinds.bb * (3 + s.aggr))));
    const rd = hp <= pf ? 'strong' : 'weak';
    if (hp <= pf * (raised ? .4 : 1) && rng() < .5 + s.aggr / 2) return { type: 'raise', to, read: rd };
    if (hp <= (raised ? vp * (.35 + s.sticky * .6) : vp) * loosen) return { type: v.toCall ? 'call' : 'check', read: rd };
    return { type: v.toCall ? 'fold' : 'check', read: rd };
  }
  // Betting lines: remember what this player did earlier in the hand (h.log).
  const AG = ['raise', 'bet', 'allin'], log = h.log || [];
  const pfa = [...log].reverse().find(e => e.street === 0 && AG.includes(e.a))?.p === p.id; // last pre-flop raiser
  const checkedNow = log.some(e => e.p === p.id && e.street === h.street && e.a === 'check');
  // Slow-play: a monster checks the flop or turn hoping someone else bets (trappy styles do this most).
  if (st > 1.9 && v.toCall === 0 && h.street < 3 && rng() < (TRAP[p.style] ?? .15)) return { type: 'check', read: 'strong' };
  // Check-raise: checked a strong hand and someone bet into it.
  if (checkedNow && v.toCall && st > 1.6 && rng() < .75) return { type: 'raise', to: raiseTo(.9), read: 'strong' };
  // Continuation bet: the pre-flop raiser keeps the story going on the flop, hit or miss (against 1-2 players).
  if (pfa && h.street === 1 && v.toCall === 0 && opps <= 2 && rng() < (CBET[p.style] ?? .5)) return { type: 'raise', to: raiseTo(st > 1.3 ? .6 : .45), read: st > 1.35 ? 'strong' : st < 1 ? 'bluff' : 'weak' };
  if (rng() < s.bluff && h.street > 0 && v.toCall === 0) return { type: 'raise', to: raiseTo(.6), read: 'bluff' };
  if (st > 1.9 && rng() < .5 + s.aggr / 2) return { type: rng() < .15 * s.aggr ? 'allin' : 'raise', to: raiseTo(.75 + s.aggr * .5), read };
  if (st > 1.3 && rng() < s.aggr) return { type: 'raise', to: raiseTo(.5), read };
  if (v.toCall === 0) return { type: 'check', read };
  const want = eq + s.sticky * .15 - s.tight * .1 + (h.street === 0 ? .05 : 0);
  if (want >= potOdds || (v.toCall <= h.blinds.bb && st > .7 - s.sticky * .3)) return { type: 'call', read };
  return { type: 'fold', read };
}
// Alien partner: plays to help the human, never against them. knows = human's hole cards.
export function partnerDecide(p, v, human, rng = Math.random) {
  const h = v.h;
  const humanIn = !human.folded;
  const opps = Math.max(1, activeOpp(p, h) - (humanIn ? 1 : 0));
  const myEq = equity(p.hole, h.board, Math.max(1, activeOpp(p, h)), humanIn ? human.hole : [], 200, rng);
  const hEq = humanIn ? equity(human.hole, h.board, Math.max(1, activeOpp(human, h)), p.hole, 200, rng) : 0;
  const othersIn = h.seats.some(q => q !== p && q !== human && !q.folded);
  const raiseTo = mult => Math.min(v.maxTo, Math.max(v.minTo, Math.round(h.currentBet + v.pot * mult)));
  if (humanIn && !othersIn) return { type: v.toCall ? 'fold' : 'check', note: 'softplay' };
  if (humanIn && hEq > myEq) { // human is the stronger of us: pump the pot or get out of the way
    if (hEq > .55 && othersIn && rng() < .6) return { type: 'raise', to: raiseTo(.6), note: 'squeeze' };
    return { type: v.toCall ? (v.toCall <= h.blinds.bb ? 'call' : 'fold') : 'check', note: 'yield' };
  }
  const fair = 1 / (opps + 1);
  if (myEq > fair * 1.7) return { type: 'raise', to: raiseTo(.6) };
  if (v.toCall === 0) return { type: 'check' };
  return myEq >= v.toCall / (v.pot + v.toCall) ? { type: 'call' } : { type: 'fold' };
}
// The implant's advice for the human. known = extra cards the human can see (partner's hand, lens peeks).
export function hint(human, v, known, rng = Math.random) {
  const h = v.h, opps = Math.max(1, activeOpp(human, h) - known.partnerIn);
  // A card revealed by the Lens belongs to a specific opponent: if they're still in, the sim deals around it.
  const pk = known.peek && known.peek.live ? known.peek : null, oppKnown = pk ? [[pk.card]] : [];
  const eq = equity(human.hole, h.board, opps, known.cards, 600, rng, oppKnown);
  const potOdds = v.toCall / (v.pot + v.toCall || 1);
  // Words match the action buttons exactly: Check/Call, Bet (no bet yet this street) or Raise, Fold.
  const passive = v.toCall ? 'call' : 'check';
  const canRaise = human.chips > v.toCall;
  const aggr = !canRaise ? 'call (all-in)' : h.currentBet ? 'raise' : 'bet';
  // Position (Position Sense upgrade): f < 1 loosens (late position / in position), f > 1 tightens.
  const f = known.posF || 1;
  let say;
  if (eq > Math.min(.9, .7 * f)) say = aggr;
  else if (eq > Math.max(potOdds + .12, 1 / (opps + 1) * 1.3) * f) say = v.toCall && canRaise ? `call or ${aggr}` : aggr;
  else if (eq >= potOdds * f) say = passive;
  else say = v.toCall ? 'fold' : 'check';
  // Partner check: how is Kip doing against the same strangers? If he's well ahead, Dale gets out of his way.
  let kipEq = null, warn = 0;
  if (known.kipHole && known.partnerIn) {
    kipEq = equity(known.kipHole, h.board, opps, human.hole.concat(known.cards.filter(c => !known.kipHole.includes(c))), 500, rng, oppKnown);
    if (kipEq >= .65 && kipEq > eq + .15) { warn = 2; say = v.toCall ? 'fold' : 'check'; }
    else if (kipEq >= .45 && kipEq > eq + .15) { warn = 1; if (say !== 'fold' && say !== 'check') say = passive; }
  }
  // Lens warning: what does the visible card do against Dale's current hand?
  let peekWarn = 0, peekBeat = null;
  if (pk && h.board.length >= 3) {
    peekBeat = beatShare(human.hole, h.board, pk.card, known.kipHole || []);
    const river = h.board.length === 5;
    if (river && peekBeat === 1) { peekWarn = 2; say = v.toCall ? 'fold' : 'check'; }
    else if (river && peekBeat >= .6) { peekWarn = 1; if (say !== 'fold' && say !== 'check') say = passive; }
    else if (river && peekBeat === 0) peekWarn = -1;
    else if (!river && peekBeat === 1) peekWarn = 1;
  }
  return { eq, potOdds, say, opps, kipEq, warn, peekWarn, peekBeat, peekName: pk?.name };
}
