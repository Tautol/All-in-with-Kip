// Kip's Brain: the implant's advisor. Each upgrade adds a layer; the base advice works with none of them.
//   brain = { position, sizer, reads, ranges, ev } (booleans for owned upgrades)
import { rank, suit } from './cards.js';
import { score, beatShare, draws } from './evaluate.js';

// ---------- starting-hand strength (Chen formula) -> percentile of all 1,326 starting hands ----------
const chenHigh = r => r === 12 ? 10 : r === 11 ? 8 : r === 10 ? 7 : r === 9 ? 6 : (r + 2) / 2;
function chen(a, b) {
  let hi = Math.max(rank(a), rank(b)), lo = Math.min(rank(a), rank(b)), s = chenHigh(hi);
  if (hi === lo) return Math.max(7, s * 2); // Chen floor is 5; small pairs play better than that in practice
  if (suit(a) === suit(b)) s += 2;
  const gap = hi - lo - 1; s -= gap === 0 ? 0 : gap === 1 ? 1 : gap === 2 ? 2 : gap === 3 ? 4 : 5;
  if (gap <= 1 && hi < 10) s += 1;
  return Math.ceil(s);
}
const PCT = new Float32Array(52 * 52); // PCT[a*52+b] = share of hands at least as strong (0 = best)
{
  const all = []; for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) all.push([a, b, chen(a, b)]);
  all.sort((x, y) => y[2] - x[2]);
  const last = new Map(); all.forEach(([, , c], i) => last.set(c, i)); // ties share the worst rank of their group
  for (const [a, b, c] of all) { const p = (last.get(c) + 1) / all.length; PCT[a * 52 + b] = PCT[b * 52 + a] = p; }
}
export const handPct = (a, b) => PCT[a * 52 + b];
// Opening ranges by seat (share of starting hands worth playing), used by Range Vision and the hand chart.
export const OPEN_RANGE = { UTG: .14, MP: .2, CO: .28, BTN: .42, SB: .34, BB: .55 };

// ---------- opponent profiles (Read the Table) ----------
const STYLE_DEF = { rock: [.18, .12, .8], shark: [.26, .2, 2.2], maniac: [.55, .4, 3], station: [.5, .06, .4], bluffer: [.35, .25, 2.4], rookie: [.4, .12, .8] };
// Read the Table works only from what Dale has seen: actions (VPIP, pre-flop raises, aggression) and
// hands shown at showdown. It starts from an average player and moves toward the evidence as hands pile up.
const AVG = [.25, .09, 1.0];
export function profile(p, st) {
  const n = st?.hands || 0, w = n / (n + 6); // shrink toward average while the sample is small
  const vpip = AVG[0] * (1 - w) + (n ? st.vpip / n : 0) * w, pfr = AVG[1] * (1 - w) + (n ? st.pfr / n : 0) * w;
  const acts = st ? st.calls + st.aggr : 0, wa = acts / (acts + 6);
  let agg = AVG[2] * (1 - wa) + (acts ? st.aggr / Math.max(1, st.calls) : 0) * wa;
  const shown = st?.shown || 0, bluffs = st?.bluffShown || 0, loose = st?.looseShown || 0;
  if (shown) agg *= 1 + .8 * bluffs / shown; // caught bluffing at showdown: more aggressive than the counts say
  const vp = shown ? Math.min(.9, vpip + .25 * loose / shown) : vpip; // showed down junk they played: looser
  if (n < 3) return { vpip: vp, pfr, agg, label: 'UNKNOWN', fold: .35, hands: n, confident: false, shown, bluffs };
  let label, fold; // thresholds tuned to this game's players (observed VPIP runs below their raw range: they fold to raises)
  if (vp >= .32) { label = agg >= 1.5 ? 'MANIAC' : 'CALLING STATION'; fold = agg >= 1.5 ? .22 : .12; }
  else if (vp >= .22) { label = agg >= 1.4 ? 'LOOSE-AGGRESSIVE' : agg < .6 ? 'CALLING STATION' : 'REGULAR'; fold = agg >= 1.4 ? .33 : agg < .6 ? .15 : .4; }
  else { label = pfr / vp >= .45 || agg >= 1.6 ? 'TIGHT-AGGRESSIVE' : 'ROCK'; fold = label === 'ROCK' ? .55 : .45; }
  if (bluffs >= 2 && bluffs / shown >= .3) { label = 'BLUFFER'; fold = Math.min(fold, .3); }
  return { vpip: vp, pfr, agg, label, fold, hands: n, confident: n >= 10, shown, bluffs };
}
// The range we put an opponent on this hand, from what they've done.
// What a player did earlier in this hand, from the engine's action log (Range Vision).
const AGG = ['raise', 'bet', 'allin'];
export function line(p, h) {
  const log = h.log || [], mine = log.filter(e => e.p === p.id);
  const pfa = [...log].reverse().find(e => e.street === 0 && AGG.includes(e.a))?.p === p.id;
  const betPost = mine.some(e => e.street > 0 && AGG.includes(e.a));
  const checkRaise = [1, 2, 3].some(s => { const m = mine.filter(e => e.street === s); const c = m.findIndex(e => e.a === 'check'); return c >= 0 && m.slice(c + 1).some(e => AGG.includes(e.a)); });
  const gaveUp = pfa && !betPost && mine.some(e => e.street > 0 && e.a === 'check'); // raised pre-flop, then checked and never bet again
  return { pfa, checkRaise, gaveUp };
}
function oppRange(p, prof, h) {
  let r = 1;
  if (p.hand?.raisedPre) r = Math.max(.04, prof.pfr); else if (p.hand?.vpip) r = Math.max(.08, prof.vpip);
  if (p.hand?.betPost) r *= .6; // bet or raised after the flop: narrower, stronger
  if (h && line(p, h).checkRaise) r *= .5; // check-raised: almost always a big hand
  return Math.min(1, r);
}

// ---------- equity against specific ranges ----------
// opps: [{ known: [cards], range: 0..1 }]. Hands outside an opponent's range are re-drawn (bounded tries).
export function equityVs(hole, board, opps, dead = [], iters = 700, rng = Math.random, future = []) {
  const used = new Set([...hole, ...board, ...future, ...dead, ...opps.flatMap(o => o.known || [])]); const pool = [];
  for (let c = 0; c < 52; c++) if (!used.has(c)) pool.push(c);
  const need = 5 - board.length; let win = 0; const n = pool.length;
  for (let it = 0; it < iters; it++) {
    const taken = new Set(); const pick = () => { for (;;) { const c = pool[(rng() * n) | 0]; if (!taken.has(c)) { taken.add(c); return c; } } };
    const hands = [];
    for (const o of opps) {
      const kn = o.known || []; let hnd;
      for (let t = 0; t < 30; t++) {
        const h2 = kn.slice(); const got = []; while (h2.length < 2) { const c = pick(); got.push(c); h2.push(c); }
        if (o.range >= 1 || kn.length || handPct(h2[0], h2[1]) <= o.range || t === 29) { hnd = h2; break; }
        for (const c of got) taken.delete(c);
      }
      hands.push(hnd);
    }
    const b = board.concat(future); for (let i = future.length; i < need; i++) b.push(pick());
    const me = score(hole.concat(b)); let tie = 1, lost = false;
    for (const hd of hands) { const s = score(hd.concat(b)); if (s > me) { lost = true; break; } if (s === me) tie++; }
    if (!lost) win += 1 / tie;
  }
  return win / iters;
}

// ---------- the advice ----------
// ctx: { opps: [{p, stats}], kip, peek: {card, live, name, pid}, pos: {code,name,zone,f,tip}, brain, rng }
export function advise(human, v, ctx) {
  const h = v.h, rng = ctx.rng || Math.random, brain = ctx.brain || {}, kip = ctx.kip;
  const kipIn = kip && !kip.folded && kip.hole?.length;
  const live = ctx.opps.filter(o => !o.p.folded);
  const nOpp = Math.max(1, live.length);
  const pk = ctx.peek?.live ? ctx.peek : null;
  const dead = [...(kip?.hole || []), ...(ctx.peek && !pk ? [ctx.peek.card] : [])];
  const profs = live.map(o => ({ o, prof: brain.reads ? profile(o.p, o.stats) : profile(o.p, null) })); // without Read the Table, everyone looks like an average player
  const oppSpec = profs.map(({ o, prof }) => ({ known: pk && pk.pid === o.p.id ? [pk.card] : [], range: brain.ranges ? oppRange(o.p, prof, h) : 1 }));
  // Deck Tracker: the next board card is known (pre-flop: the first flop card).
  const fut = ctx.next != null && h.board.length < 5 ? [ctx.next] : [];
  // After the flop, Kip's hand is a real rival at showdown: Dale's win chance counts it (and Kip's counts Dale's), so the two add up to the team's picture.
  const kipRival = kipIn && h.board.length >= 3 && live.length > 0;
  let eq = live.length ? equityVs(human.hole, h.board, kipRival ? [...oppSpec, { known: kip.hole, range: 1 }] : oppSpec, dead, 700, rng, fut) : 1;
  // Kip all-in for less than the others: he can only win the small main pot. The side pot (and every future bet) is just Dale vs the table,
  // so weight the two pots by size instead of letting Kip's tiny stake scare Dale off a value bet.
  if (kipRival && kip.allIn && v.pot > 0) {
    const cap = kip.total, main = h.seats.reduce((a, q) => a + Math.min(q.total || 0, cap), 0);
    if (main < v.pot) { const side = equityVs(human.hole, h.board, oppSpec, dead, 700, rng, fut), mf = main / v.pot; eq = mf * eq + (1 - mf) * side; }
  }
  const potOdds = v.toCall / (v.pot + v.toCall || 1);
  const canRaise = v.canRaise ?? human.chips > v.toCall;
  const f = brain.position && ctx.pos ? ctx.pos.f : 1;
  const why = []; const pctS = x => Math.round(x * 100) + '%';
  const draw = h.board.length && !fut.length ? draws(human.hole, h.board, dead) : null; // with the next card known, outs don't matter: the win chance already knows

  // Reads: who are we up against?
  let readAdj = 0, noBluff = false;
  // Range Vision: read the betting line. A pre-flop raiser who checks usually missed (unless they're the trapping kind).
  const lineWhy = [];
  if (brain.ranges && h.street > 0) for (const { o, prof } of profs) {
    const ln = line(o.p, h), nm = (o.p.name || 'THEY').split(' (')[0].toUpperCase();
    if (ln.checkRaise) lineWhy.push(`${nm} CHECK-RAISED. THAT IS USUALLY A BIG HAND.`);
    else if (ln.gaveUp) { const trappy = prof.label === 'ROCK' || prof.label === 'TIGHT-AGGRESSIVE';
      readAdj -= trappy ? .02 : .05;
      lineWhy.push(trappy ? `${nm} RAISED BEFORE THE FLOP, THEN CHECKED. USUALLY A MISS, BUT ${prof.label}S LIKE TO TRAP. BET, BUT DON'T GO CRAZY.` : `${nm} RAISED BEFORE THE FLOP, THEN CHECKED. THEY PROBABLY MISSED. A BET OFTEN TAKES IT.`); }
  }
  if (brain.reads && profs.length) {
    const stations = profs.filter(x => x.prof.label === 'CALLING STATION' || x.prof.label === 'MANIAC').length;
    const aggressor = profs.find(x => x.o.p.hand?.betThisStreet);
    if (stations === profs.length && brain.ranges) { readAdj -= .06; noBluff = true; } // without Range Vision the win chance is too rough for thin bets (sims: -11 bb/100)
    if (aggressor && (aggressor.prof.label === 'ROCK' || aggressor.prof.label === 'TIGHT-AGGRESSIVE')) readAdj += .08;
  }

  // Bet sizing
  const pot = v.pot, bb = h.blinds.bb;
  const clampTo = to => Math.min(v.maxTo, Math.max(v.minTo, Math.round(to / Math.max(1, h.blinds.sb)) * Math.max(1, h.blinds.sb)));
  const size = kind => {
    if (kind === 'shove') return { to: v.maxTo, frac: null, label: 'ALL IN' };
    if (h.street === 0) { const limpers = h.seats.filter(q => q !== human && !q.folded && q.bet === bb).length; return h.currentBet > bb ? { to: clampTo(h.currentBet * 3), frac: null, label: '3× THE RAISE' } : { to: clampTo(bb * 3 + limpers * bb), frac: null, label: limpers ? `3 BIG BLINDS + 1 PER LIMPER` : '3 BIG BLINDS' }; }
    const frac = kind === 'value-big' ? .75 : kind === 'value' ? .66 : kind === 'semi' ? .5 : .33;
    return { to: clampTo(h.currentBet + (pot + v.toCall) * frac), frac, label: { .75: '3/4 POT', .66: '2/3 POT', .5: '1/2 POT', .33: '1/3 POT' }[frac] };
  };

  // Core decision
  let act, kind = null;
  const valueBar = Math.min(.9, (nOpp === 1 ? .6 : .7) * f + readAdj), callBar = Math.max(potOdds + .12, 1 / (nOpp + 1) * 1.3) * f + readAdj;
  if (eq > valueBar && canRaise) { kind = eq > .8 ? 'value-big' : 'value'; act = { type: 'raise' }; why.push(`YOU WIN ${pctS(eq)} OF THE TIME HERE. YOU ARE PROBABLY AHEAD, SO BUILD THE POT.`); }
  else if (eq > callBar && canRaise && !v.toCall) { kind = 'value'; act = { type: 'raise' }; why.push(`${pctS(eq)} IS BETTER THAN YOUR FAIR SHARE AGAINST ${nOpp} PLAYER${nOpp > 1 ? 'S' : ''}. A BET GETS PAID BY WORSE HANDS.`); }
  else if (eq >= potOdds * f + Math.max(0, readAdj) && v.toCall) { act = { type: 'call' }; why.push(`YOUR WIN CHANCE (${pctS(eq)}) BEATS YOUR POT ODDS (${pctS(potOdds)}). CALLING MAKES MONEY OVER TIME.`); }
  else if (!v.toCall) {
    if (draw && draw.outs >= 8 && nOpp <= 2 && canRaise && h.board.length < 5 && !noBluff) { kind = 'semi'; act = { type: 'raise' }; why.push(`YOU HAVE ${/^[aeiou]/i.test(draw.name) ? 'AN' : 'A'} ${draw.name.toUpperCase()} (${draw.outs} OUTS). BETTING CAN WIN NOW, AND IF CALLED YOU CAN STILL HIT. A SEMI-BLUFF.`); }
    else { act = { type: 'check' }; why.push(`NOT STRONG ENOUGH TO BET (${pctS(eq)}). CHECKING IS FREE.`); }
  } else { act = { type: 'fold' }; why.push(`YOUR WIN CHANCE (${pctS(eq)}) IS BELOW YOUR POT ODDS (${pctS(potOdds)}). CALLING LOSES MONEY OVER TIME.`); }
  // Pre-flop: win chance against random hands undervalues good hands (most opponents fold pre-flop),
  // so use a starting-hand chart instead of pot odds.
  if (h.street === 0) {
    const hp = handPct(human.hole[0], human.hole[1]), code = ctx.pos?.code, top = `TOP ${Math.max(1, Math.round(hp * 100))}%`;
    const open = brain.position && code ? OPEN_RANGE[code] : .2, raised = h.currentBet > bb, pricey = v.toCall > human.chips * .2;
    why.length = 0; kind = null;
    if (!raised) {
      if (hp <= open && canRaise) { act = { type: 'raise' }; kind = 'value'; why.push(`${top} STARTING HAND. GOOD ENOUGH TO RAISE${brain.position && code ? ' FROM ' + ctx.pos.name : ''}. RAISING BEATS LIMPING: YOU CAN WIN THE BLINDS RIGHT NOW.`); }
      else if (!v.toCall) { act = { type: 'check' }; why.push(`${top} STARTING HAND. YOU ARE ALREADY IN, SO SEE THE FLOP FOR FREE.`); }
      else if (hp <= open * 1.35 && eq >= potOdds * 1.1 && (!code || ['CO', 'BTN', 'SB', 'BB'].includes(code))) { act = { type: 'call' }; why.push(`${top} STARTING HAND. NOT QUITE RAISING STRENGTH, BUT YOUR WIN CHANCE (${pctS(eq)}) BEATS THE POT ODDS (${pctS(potOdds)}) AND THE PRICE IS JUST ONE BIG BLIND. SEE A CHEAP FLOP.`); }
      else if (code === 'SB' && hp <= open * 1.5) { act = { type: 'call' }; why.push(`${top}. YOU ALREADY PAID HALF, SO COMPLETING IS CHEAP.`); }
      else { act = { type: 'fold' }; why.push(`${top} STARTING HAND. NOT GOOD ENOUGH TO PLAY${brain.position && code ? ' FROM ' + ctx.pos.name : ''}. FOLDING JUNK IS HOW YOU STAY RICH.`); }
    } else {
      if (hp <= Math.min(.04, open * .3) && canRaise) { act = { type: 'raise' }; kind = 'value'; why.push(`${top} STARTING HAND. STRONG ENOUGH TO RE-RAISE.`); }
      else if (hp <= open * .55 && !pricey) { act = { type: 'call' }; why.push(`${top} STARTING HAND. GOOD ENOUGH TO CALL A RAISE, NOT TO RE-RAISE.`); }
      else if (!v.toCall) { act = { type: 'check' }; why.push('CHECKING IS FREE.'); }
      else { act = { type: 'fold' }; why.push(`${top}. SOMEONE RAISED, WHICH MEANS STRENGTH. ${pricey ? 'TOO EXPENSIVE' : 'NOT GOOD ENOUGH'} TO CONTINUE.`); }
    }
    // Short stacks: at 12 big blinds or less a small raise commits you anyway. Shove or fold.
    const effBB = Math.min(human.chips + human.bet, Math.max(0, ...live.map(o => o.p.chips + o.p.bet))) / bb;
    if (!raised && effBB <= 12 && canRaise && live.length) {
      const push = Math.min(.5, open * 12 / Math.max(3, effBB));
      if (hp <= push) { act = { type: 'raise' }; kind = 'shove'; why.length = 0; why.push(`SHORT STACK: ${Math.round(effBB)} BIG BLINDS. ${top} STARTING HAND IS GOOD ENOUGH TO GO ALL IN. A SMALL RAISE WOULD COMMIT YOU ANYWAY, AND A SHOVE MAKES PEOPLE FOLD.`); }
    }
    // Facing a big raise or an all-in: weigh your chances against the hands that raiser would do it with, not the chart.
    const raiser = raised ? live.find(o => o.p.bet === h.currentBet) : null;
    if (raiser && v.toCall > 0 && (pricey || raiser.p.allIn || effBB <= 12)) {
      const rp = profs.find(x => x.o === raiser)?.prof, rBB = (raiser.p.chips + raiser.p.bet) / bb;
      const readR = brain.reads && rp?.confident, rr = rBB <= 12 ? .45 : readR ? Math.max(.06, rp.pfr) : .15;
      const eqR = equityVs(human.hole, [], [{ known: pk && pk.pid === raiser.p.id ? [pk.card] : [], range: rr }], dead, 600, rng, fut);
      const nm = (raiser.p.name || 'THEY').split(' (')[0].toUpperCase(), who = rBB <= 12 ? `${nm} IS SHORT ON CHIPS AND PUSHES WITH ALMOST HALF OF ALL HANDS` : readR ? `FROM WHAT YOU HAVE SEEN, ${nm} RAISES WITH ABOUT THE TOP ${Math.round(rr * 100)}% OF HANDS` : `A RAISE LIKE THIS USUALLY MEANS ABOUT THE TOP 15% OF HANDS`;
      if (eqR >= potOdds * 1.05) {
        if (effBB <= 12 && canRaise && act.type !== 'raise') { act = { type: 'raise' }; kind = 'shove'; } else if (act.type === 'fold') act = { type: 'call' };
        why.length = 0; why.push(`${who}. AGAINST THAT YOU WIN ${pctS(eqR)}, AND THE PRICE NEEDS ONLY ${pctS(potOdds)}. ${kind === 'shove' ? 'GO ALL IN.' : act.type === 'raise' ? 'RE-RAISE.' : 'CALL.'}`);
      } else if (act.type !== 'fold') { act = { type: 'fold' }; kind = null; why.length = 0; why.push(`${who}. AGAINST THAT YOU WIN ONLY ${pctS(eqR)}, BUT THE PRICE NEEDS ${pctS(potOdds)}. FOLD.`); }
    }
    if (fut.length && live.length) {
      const base = equityVs(human.hole, [], oppSpec, dead, 600, rng), lift = eq / Math.max(.01, base);
      if (lift >= 1.35 && act.type === 'fold' && !pricey && eq >= potOdds) { act = { type: 'call' }; why.unshift(`DECK TRACKER: THE FIRST FLOP CARD HELPS YOU (WIN ${pctS(base)} → ${pctS(eq)}). WORTH A LOOK.`); }
      else if (lift >= 1.35 && act.type === 'call' && canRaise && eq > 1 / (nOpp + 1) * 1.5) { act = { type: 'raise' }; kind = 'value'; why.unshift(`DECK TRACKER: THE FIRST FLOP CARD HITS YOU (WIN ${pctS(base)} → ${pctS(eq)}). RAISE.`); }
      else if (lift <= .75 && act.type === 'call' && v.toCall > bb) { act = { type: 'fold' }; why.unshift(`DECK TRACKER: THE FIRST FLOP CARD HURTS YOU (WIN ${pctS(base)} → ${pctS(eq)}). NOT WORTH CALLING A RAISE.`); }
      else if (lift <= .75 && act.type === 'raise') { act = { type: v.toCall ? 'call' : 'check' }; kind = null; why.unshift(`DECK TRACKER: THE FIRST FLOP CARD HURTS YOU (WIN ${pctS(base)} → ${pctS(eq)}). DON'T BUILD THE POT.`); }
      if (act.type === 'call' && eq < potOdds * .8 && lift < .9) { act = { type: 'fold' }; why.unshift(`DECK TRACKER: WITH THE FIRST FLOP CARD YOU WIN ONLY ${pctS(eq)}, BELOW THE PRICE (${pctS(potOdds)}). FOLD.`); }
    }
    // The Lens shows one of an opponent's cards: if it makes them a favorite against us, don't build the pot.
    if (pk) {
      const hu = equityVs(human.hole, [], [{ known: [pk.card], range: 1 }], dead, 600, rng, fut);
      if (hu < .45 && act.type === 'raise') { act = { type: v.toCall ? (hp <= open * .55 && !pricey ? 'call' : 'fold') : 'check' }; kind = null; why.unshift(`THE CARD YOU CAN SEE MAKES ${(pk.name || 'THEM').toUpperCase()} A FAVORITE (YOU WIN ${pctS(hu)} HEAD TO HEAD). DON'T BUILD THE POT.`); }
      else if (hu < .35 && act.type === 'call' && v.toCall > bb) { act = { type: 'fold' }; why.unshift(`THE CARD YOU CAN SEE BEATS YOU ${pctS(1 - hu)} OF THE TIME. FOLD.`); }
    }
  }
  if (fut.length && h.street > 0) why.push('DECK TRACKER: YOUR WIN CHANCE ALREADY COUNTS THE NEXT CARD.');
  if (brain.position && ctx.pos && f !== 1) why.push(f < 1 ? `${ctx.pos.name}: YOU CAN PLAY LOOSER HERE.` : `${ctx.pos.name}: PLAY TIGHTER HERE.`);
  if (brain.reads && readAdj > 0) why.push('THE BETTOR PLAYS TIGHT. THEIR BETS MEAN STRENGTH.');
  why.push(...lineWhy);
  if (brain.reads && noBluff) why.push('EVERYONE LEFT CALLS TOO MUCH. NO BLUFFS. BET YOUR GOOD HANDS BIGGER.');

  // Partner check: Kip well ahead -> get out of his way
  let kipEq = null, warn = 0;
  if (kipIn) {
    kipEq = equityVs(kip.hole, h.board, kipRival && !human.folded ? [...oppSpec, { known: human.hole, range: 1 }] : oppSpec, kipRival ? (ctx.peek && !pk ? [ctx.peek.card] : []) : [...human.hole, ...(ctx.peek && !pk ? [ctx.peek.card] : [])], 500, rng, fut);
    if (kipEq >= .65 && kipEq > eq + .15) { warn = 2; act = { type: v.toCall ? 'fold' : 'check' }; kind = null; why.unshift('KIP IS WAY AHEAD. LET HIM WIN IT FOR THE TEAM.'); }
    else if (kipEq >= .45 && kipEq > eq + .15) { warn = 1; if (act.type === 'raise') { act = { type: v.toCall ? 'call' : 'check' }; kind = null; } why.unshift('KIP IS AHEAD OF YOU. DO NOT BUILD A POT AGAINST HIM.'); }
    // Kip raised to build the pot for Dale (his bet tops every opponent's). That raise is team money, not a sign of strength,
    // so judge the hand against the real opponents' bets and stay in.
    const oppTop = Math.max(0, ...live.map(o => o.p.bet || 0));
    if (!warn && v.toCall && kip.bet === h.currentBet && kip.bet > oppTop && eq > kipEq && eq >= potOdds * .7 && (act.type === 'fold' || act.type === 'check')) {
      act = { type: 'call' }; kind = null; why.length = 0;
      why.push(`KIP RAISED TO BUILD THE POT FOR YOU. YOUR HAND IS BETTER THAN HIS (${pctS(eq)} VS ${pctS(kipEq)}). HIS CHIPS ARE TEAM CHIPS: CALL.`);
    }
  }
  // Only Dale and Kip are left: the pot is the team's whichever of them wins. Show the real head-to-head odds and check it down.
  // Betting into Kip just makes him fold (soft-play), which costs suspicion and wins nothing.
  if (kipIn && !live.length) {
    eq = equityVs(human.hole, h.board, [{ known: kip.hole, range: 1 }], [], 500, rng, fut); kipEq = 1 - eq; warn = 0; kind = null; why.length = 0;
    act = { type: v.toCall ? 'call' : 'check' };
    why.push(`ONLY YOU AND KIP ARE LEFT. THE POT IS THE TEAM'S EITHER WAY. ${v.toCall ? 'CALL' : 'CHECK'} IT DOWN. BETTING INTO KIP ONLY MAKES HIM FOLD, AND THAT LOOKS SUSPICIOUS.`);
  }
  // Lens: what does the visible card do?
  let peekWarn = 0, peekBeat = null;
  if (pk && h.board.length >= 3) {
    peekBeat = beatShare(human.hole, h.board, pk.card, kip?.hole || []);
    const river = h.board.length === 5;
    if (river && peekBeat === 1) { peekWarn = 2; act = { type: v.toCall ? 'fold' : 'check' }; kind = null; why.unshift('THEIR VISIBLE CARD BEATS YOU NO MATTER WHAT.'); }
    else if (river && peekBeat >= .6) { peekWarn = 1; if (act.type === 'raise') { act = { type: v.toCall ? 'call' : 'check' }; kind = null; } }
    else if (river && peekBeat === 0) peekWarn = -1;
    else if (!river && peekBeat === 1) { peekWarn = 1; if (act.type === 'raise') { act = { type: v.toCall ? (eq >= potOdds ? 'call' : 'fold') : 'check' }; kind = null; why.unshift('THEIR VISIBLE CARD HAS YOU BEAT RIGHT NOW. NO BETTING INTO IT.'); } }
    else if (!river && peekBeat >= .6 && act.type === 'raise') { peekWarn = 1; act = { type: v.toCall ? (eq >= potOdds ? 'call' : 'fold') : 'check' }; kind = null; why.unshift(`THEIR VISIBLE CARD BEATS YOU ${pctS(peekBeat)} OF THE TIME RIGHT NOW. DON'T BET INTO IT.`); }
  }

  // EV Coach: rough single-street EVs and a mixed strategy
  let ev = null, mix = null;
  if (brain.ev && h.street > 0 && live.length) {
    // Fold equity: everyone has to fold. Someone who already bet folds to a raise far less often; stations barely fold at all.
    const fe = profs.reduce((m, x) => m * x.prof.fold, 1) * .85 * (v.toCall ? .5 : 1) * (noBluff ? 0 : 1);
    const sz = size(kind || (eq > .5 ? 'value' : 'bluff')), r = sz.to - human.bet, fe2 = Math.min(.85, fe * (.6 + .6 * (sz.frac ?? .66)));
    const eqC = eq * .85; // callers tend to be stronger than average
    ev = { fold: 0, call: v.toCall ? eq * (pot + v.toCall) - v.toCall : eq * pot, raise: canRaise ? fe2 * pot + (1 - fe2) * (eqC * (pot + 2 * r) - r) : null, raiseTo: sz.to };
    if (!v.toCall) ev.fold = null;
    const opts = [['fold', ev.fold], [v.toCall ? 'call' : 'check', ev.call], [h.currentBet ? 'raise' : 'bet', ev.raise]].filter(o => o[1] != null);
    const T = Math.max(.5, pot * .05); const mx = Math.max(...opts.map(o => o[1]));
    let w = opts.map(([k, e]) => [k, Math.exp((e - mx) / T)]); const tot = w.reduce((s, x) => s + x[1], 0);
    w = w.map(([k, x]) => [k, Math.round(x / tot * 20) * 5]).filter(x => x[1] >= 10); mix = w.sort((a, b) => b[1] - a[1]);
    // EV Coach only overrides the basic advice when its pick is clearly worth more (10% of the pot), and then explains itself.
    // It never turns a call into a raise: its one-street model can't see who raises back, and balance sims showed those raises lose money.
    const evOf = t => t === 'fold' ? ev.fold : t === 'raise' ? ev.raise : ev.call, cur = act.type === 'check' ? 'call' : act.type;
    if (!warn && peekWarn < 1 && mix.length) { const top = mix[0][0] === 'bet' ? 'raise' : mix[0][0] === 'check' ? 'call' : mix[0][0];
      // It also never bluffs into players who rarely fold, never talks you out of a value bet, and leaves fold/call to the pot-odds math (all three lost money in sims).
      if (top !== cur && !(v.toCall && top === 'raise') && !(top === 'raise' && eq < .5 && fe < .4) && !(top === 'call' && cur === 'raise') && top !== 'fold' && cur !== 'fold' && evOf(top) != null && evOf(top) - (evOf(cur) ?? 0) > pot * .1) {
        act = { type: top === 'call' && !v.toCall ? 'check' : top }; const gain = Math.round(evOf(top) - (evOf(cur) ?? 0));
        if (act.type === 'raise' && !kind) kind = eq > .5 ? 'value' : 'bluff';
        why.unshift(act.type === 'raise' && kind === 'bluff' ? `BLUFF: YOU WIN ONLY ${pctS(eq)} IF CALLED, BUT THEY FOLD OFTEN ENOUGH THAT BETTING EARNS ABOUT $${gain} MORE THAN ${cur === 'call' ? (v.toCall ? 'CALLING' : 'CHECKING') : 'FOLDING'}.`
          : `EV COACH: ${act.type.toUpperCase()} IS WORTH ABOUT $${gain} MORE THAN ${cur === 'raise' ? 'BETTING' : cur === 'fold' ? 'FOLDING' : v.toCall ? 'CALLING' : 'CHECKING'} HERE.`); } }
  }

  // Final action, words that match the buttons, and size
  if (act.type === 'raise') { const sz = size(kind || 'value'); act.to = sz.to; act.size = sz;
    // Don't leave a stub: if a value bet would leave less than about a third of the pot behind, just go all in.
    const put = sz.to - human.bet, left = human.chips - put;
    if (h.street > 0 && kind !== 'bluff' && left > 0 && left < (pot + 2 * put) * .35) { act.to = v.maxTo; act.size = { ...sz, label: 'ALL IN' }; why.push('THAT BET WOULD LEAVE YOU ALMOST NOTHING BEHIND. GO ALL IN INSTEAD.'); }
    // Never bet more than the biggest stack still in can match: the extra only comes back, or (for Kip) lands in front of his own partner.
    const big = live.reduce((b, o) => (o.p.chips + o.p.bet > (b ? b.p.chips + b.p.bet : -1) ? o : b), null), cover = big ? big.p.chips + big.p.bet : v.maxTo;
    if (big && act.to > cover && cover <= h.currentBet) { act = { type: v.toCall ? 'call' : 'check' }; kind = null; why.push(v.toCall ? 'THE OTHERS ARE ALL IN. RAISING WINS NOTHING MORE. JUST CALL.' : 'THE OTHERS ARE ALL IN. NOTHING TO BET INTO. CHECK.'); }
    else if (big && act.to > cover && cover < v.maxTo) { act.to = Math.max(v.minTo, cover); act.size = { ...act.size, label: 'COVERS THEM' }; if (/^THAT BET WOULD LEAVE/.test(why[why.length - 1])) why.pop(); why.push(`$${act.to} PUTS ${(big.p.name || 'THEM').split(' (')[0].toUpperCase()} ALL IN. NOBODY LEFT CAN MATCH MORE.`); }
    if (act.to >= v.maxTo) act = { type: 'allin', size: act.size }; }
  if (act.type === 'call' && v.toCall >= human.chips) act = { type: 'allin' };
  const verb = act.type === 'raise' ? (h.currentBet ? 'raise' : 'bet') : act.type === 'allin' ? 'all in' : act.type;
  const say = brain.sizer && act.to ? `${verb} ${act.to}` : verb;
  return { eq, potOdds, act, say, why, kind, kipEq, warn, peekWarn, peekBeat, peekName: pk?.name, draw, profs: profs.map(x => ({ id: x.o.p.id, ...x.prof })), ev, mix };
}
