import { TableView, SEAT_POS } from './render/table2d.js';
import { playHand, riggedDeck, nudgeDeck } from './poker/engine.js';
import { newDeck } from './poker/cards.js';
import { decide, partnerDecide } from './poker/ai.js';
import { advise, handPct, OPEN_RANGE, profile } from './poker/brain.js';
import { cardStr } from './poker/cards.js';
import { category, score, describe, draws } from './poker/evaluate.js';
import { STYLE_TIPS, SPOTTED, KIP_THREATS, KIP_MONSTER, KIP_AHEAD, RANKS, REG_MODELS, REG_COLORS, POS_NAMES } from './game/text.js';
import { DEV, CHECKPOINTS } from './dev.js';
import { SCENES } from './game/story.js';
import { CHARS, VENUES, ITEMS, GADGETS, PRINTER_NAME, PRINTER_UPGRADES, SHIFT_LINES, SHIFT_ENDINGS, CLONE_REPORTS, REGULARS, REG_BUST, REG_WIN, MC_PARTS } from './game/data.js';
const talkG = (lines, o) => { SCENES._live = { bg: 'apartment', lines }; return dialog('_live', o); };
// Owned AND switched on. Most upgrades can be switched off in the Workshop (S.off); table gadgets use S.active instead.
const owned = id => !!S.gadgets?.[id] && !S.off?.[id];
const SWITCHABLE = (id, d) => !d.toggle && !d.consumable && (d.brain || d.work || id === 'caddy');
const CLONE_MS = 4600; let cloneUntil = 0; // a normal shift is ~18 s; Dale Two takes a quarter of that
// Hover help for Read the Table labels.
const mcTier = () => Object.values(MC_PARTS).filter(k => S.items[k]).length;
import { BARKS } from './game/story.js';
import { chatter, chatterReset } from './game/chatter.js';
const pickOne = a => Array.isArray(a) ? a[Math.floor(Math.random() * a.length)] : a;
const barkFor = (p, kind) => p.reg ? pickOne(kind === 'win' ? REG_WIN : REG_BUST) : pickOne(BARKS[p.key]?.[kind]);
import { $, dialog, toast, screen, setBackdrop, hideScreen, money, setPortraitProvider } from './ui.js';
import { installIcons } from './icons.js';
import { sfx, setLoop, audio, setAudio, sadMusic, setMusic, musicHeat, audioDiag } from './sfx.js';

const view = new TableView($('gl'));
installIcons(); setPortraitProvider(who => view.portrait(who)); window.__view = view;
const SAVE = 'kip-save-v1';
const fresh = () => ({ stage: 'new', bank: 0, gadgets: {}, active: {}, items: {}, cleared: {}, venues: {}, spills: 0, hubSeen: false, done: false, printer: false, pUp: {}, printAcc: 0, shifts: 0, kip: 500, debt: 0, kipOwes: 0, kipBrokeSeen: false, debtReminded: true });
let S = load();
function load() { try { const s = Object.assign(fresh(), JSON.parse(localStorage.getItem(SAVE))); const st = s.venues?.backroom?.stacks; if (st && 'kevin' in st) { st.tanner = st.kevin; delete st.kevin; }
  // The tab closed mid-table: bring the chips that were on the table home (as of the last finished hand).
  if (s.table) { s.bank += s.table.dale || 0; s.kip = (s.kip || 0) + (s.table.kip || 0); s.tableRefund = s.table; s.table = null; }
  return s; } catch { return fresh(); } }
function save() { try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch {} }
// ---------- the Dollar Llama: Kip's money printer runs in real time, everywhere, once revealed ----------
function printerCfg() { let ms = 10000, dale = 0, kip = 1; for (const [id, u] of Object.entries(PRINTER_UPGRADES)) if (S.pUp?.[id]) { if (u.ms) ms = Math.min(ms, u.ms); if (u.kip != null && u.dale >= dale) { dale = u.dale; kip = u.kip; } } return { ms, dale, kip, amt: dale + kip }; }
const printerRate = () => { const c = printerCfg(); return `${c.dale ? money(c.dale) + ' to you + ' : ''}${money(c.kip)} to Kip every ${c.ms / 1000}s`; };
function hudMoney() { if (players[0]) $('money').textContent = `Bankroll ${money(S.bank)} · At table ${money(players[0].chips)}`; }
let hubRefresh = null, afford = -1;
function affordSig() { const prices = [...VENUES.map(v => v.buyIn), ...Object.values(GADGETS).map(g => g.price), ...Object.values(PRINTER_UPGRADES).map(u => u.price)]; return prices.filter(p => S.bank >= p).length; }
function bankChanged() {
  document.querySelectorAll('.bank').forEach(e => e.textContent = money(S.bank)); document.querySelectorAll('.kipbank').forEach(e => e.textContent = money(S.kip));
  if (!$('hud').classList.contains('hidden')) hudMoney();
  const a = affordSig(); if (a !== afford) { afford = a; hubRefresh?.(); } // re-draw menus when something becomes affordable
}
let lastPT = performance.now();
setInterval(() => {
  const t = performance.now(), dt = t - lastPT; lastPT = t; if (!S.printer) return;
  const c = printerCfg(); S.printAcc = (S.printAcc || 0) + dt; let n = 0; while (S.printAcc >= c.ms) { S.printAcc -= c.ms; n++; }
  if (n) { S.bank += n * c.dale; S.kip = (S.kip || 0) + n * c.kip; save(); bankChanged(); }
  const f = $('printer-fill'); if (f) f.style.width = Math.min(100, S.printAcc / c.ms * 100) + '%';
}, 100);
const sleep = ms => new Promise(r => setTimeout(r, ms));
// Gameplay settings (persisted).
const FOLD_DEFAULT = 'medium';
const GKEY = 'kip-gameplay-v1';
const KEY_DEFAULT = { fold: 'f', call: 'c', raise: 'r', allin: 'a' }; let keyCapture = null;
const gameplay = Object.assign({ foldSpeed: FOLD_DEFAULT, fast: false, hideKip: false, collapsed: {}, keys: { ...KEY_DEFAULT } }, (() => { try { return JSON.parse(localStorage.getItem(GKEY)) || {}; } catch { return {}; } })());
const saveGameplay = () => { try { localStorage.setItem(GKEY, JSON.stringify(gameplay)); } catch {} };
const FOLD_MULT = { slow: 1.6, medium: 1, fast: .2 };
let rush = false;
// NPC pacing: overall table speed, times the after-you-fold speed once Dale is out of the hand.
const pace = ms => sleep(rush ? 0 : ms * (gameplay.fast ? .35 : 1) * (players[0]?.folded ? FOLD_MULT[gameplay.foldSpeed] : 1));

// ---------- performance probe: frame times kept in a ring buffer, FPS shown with F3 or ?fps ----------
const ft = new Float32Array(600); let fi = 0, lastT = 0, showFps = location.search.includes('fps');
view.onFrame = t => { if (lastT) ft[fi++ % 600] = t - lastT; lastT = t; if (showFps && fi % 30 === 0) { const a = [...ft].filter(Boolean).sort((x, y) => x - y); $('fps').textContent = `${(1000 / a[a.length >> 1]).toFixed(0)} fps · p99 ${a[Math.floor(a.length * .99)]?.toFixed(1)}ms`; } };
window.__perf = () => { const a = [...ft].filter(Boolean).sort((x, y) => x - y); return { median: a[a.length >> 1], p99: a[Math.floor(a.length * .99)], low1: 1000 / a[Math.floor(a.length * .99)], n: a.length, draws: view.r.info.render.calls, tris: view.r.info.render.triangles, programs: view.r.info.programs.length }; };

// ---------- seats & labels ----------
let players = [], labels = [], dealerId = null;
function buildLabels() {
  $('labels').innerHTML = ''; labels = [];
  for (let i = 0; i < 6; i++) { const d = document.createElement('div'); d.className = 'seat hidden'; d.innerHTML = '<div class="read"></div><div class="act"></div><div class="nm"></div><div class="ch"></div>'; $('labels').appendChild(d); labels.push(d); }
  placeLabels();
}
function placeLabels() { labels.forEach((d, i) => { const p = view.seatScreen(i); d.style.left = p.x + 'px'; d.style.top = p.y + 'px'; }); }
view.onResize = () => labels.length && placeLabels();
function refreshLabels() {
  for (let i = 0; i < 6; i++) {
    const p = players.find(q => q.seat === i), d = labels[i];
    if (!p || p.bustDone) { d.classList.add('hidden'); continue; }
    d.classList.remove('hidden'); d.classList.toggle('out', p.chips <= 0 && !p.total);
    d.querySelector('.nm').textContent = p.name; d.querySelector('.nm').style.color = CHARS[p.key]?.color || '#fff';
    d.querySelector('.ch').innerHTML = money(p.chips) + (p.id === dealerId ? '<span class="dealer">D</span>' : '');
    if (owned('reads') && !p.isHuman && !p.isKip && !tutorial) { const lh = profile(p, oppStats[p.id]); let t = d.querySelector('.prof'); if (!t) { t = document.createElement('div'); t.className = 'prof'; d.appendChild(t); } t.textContent = lh ? (lh.label === 'UNKNOWN' ? 'READING…' : `${lh.label}${lh.confident ? '' : '?'}`) : ''; t.dataset.tip = lh ? `${STYLE_TIPS[lh.label] || ''}${lh.confident || lh.label === 'UNKNOWN' ? '' : ' (? = still a guess: fewer than 10 hands seen.)'} Based on ${lh.hands} hands seen, ${lh.shown || 0} shown down.` : ''; }
  }
  if (!$('hud').classList.contains('hidden')) hudMoney();
}
// ---------- hand history (per street, shown under the venue name) ----------
const STREETS = ['Preflop', 'Flop', 'Turn', 'River', 'Result'];
let histStreet = -1;
// Keeps the last 5 hands; newest at the bottom, older ones scroll up.
function histClear() {
  const el = $('history'); histStreet = -1;
  const g = document.createElement('div'); g.className = 'hand'; g.innerHTML = `<div class="hn">Hand ${handNo}</div>`; el.appendChild(g);
  while (el.children.length > 5) el.firstElementChild.remove();
  histStick();
}
function histAdd(street, p, text) {
  const box = $('history'), el = box.lastElementChild || box;
  if (street !== histStreet) { histStreet = street; const s = document.createElement('div'); s.className = 'st'; s.textContent = STREETS[street] || ''; el.appendChild(s); }
  const r = document.createElement('div'); r.innerHTML = `<b style="color:${CHARS[p.key]?.color || '#fff'}">${p.name.replace(' (you)', '')}</b> ${text}`; el.appendChild(r); histStick();
}
// Follow new actions only if the player is already at the bottom; otherwise leave them where they are reading.
let histFollow = true;
function histStick() { const b = $('history'); if (histFollow) b.scrollTop = b.scrollHeight; $('hist-jump').classList.toggle('hidden', histFollow); }
$('history').addEventListener('scroll', () => { const b = $('history'); histFollow = b.scrollHeight - b.scrollTop - b.clientHeight < 24; $('hist-jump').classList.toggle('hidden', histFollow); });
$('hist-jump').onclick = () => { histFollow = true; histStick(); };
function setAct(p, text) { const d = labels[p.seat]; if (d) d.querySelector('.act').textContent = text; }
function setRead(p, r, pct) { const e = labels[p.seat]?.querySelector('.read'); if (!e) return; e.textContent = r ? (r === 'strong' ? '▲ STRONG' : r === 'bluff' ? '◆ BLUFFING' : '▼ WEAK') + (pct ? ` ${pct}%` : '') : ''; e.className = 'read ' + (r || ''); }
// The Tell Reader reads body language, not minds: each read has its own certainty (55-90%) and is right exactly that often.
function tellRead(truth) { const acc = .55 + Math.random() * .35; const r = Math.random() < acc ? truth : pick(['strong', 'weak', 'bluff'].filter(x => x !== truth)); return { r, pct: Math.round(acc * 100) }; }

// ---------- 3D card placement ----------
const cardSlot = (seat, k) => { const [x, z] = SEAT_POS[seat]; if (seat === 0) return [-.38 + k * .76, 1.95]; const f = seat === 1 ? .74 : .62; return [x * f + (k - .5) * .5, z * f]; };
const boardSlot = i => [-1.6 + i * .8, -.05];
let cardMeshes = new Map(); // player id -> [mesh, mesh]
function chipPiles(h) {
  $('pot').textContent = h && h.pot ? 'Pot ' + money(h.pot) : '';
  const piles = players.filter(p => p.chips > 0 || p.bet).map(p => { const [x, z] = SEAT_POS[p.seat]; return { x: x * .52, z: z * .52 + (p.seat === 0 ? -.35 : 0), amount: p.bet || 0 }; });
  piles.push({ x: 0, z: .75, amount: h ? h.pot - players.reduce((s, p) => s + (p.bet || 0), 0) : 0 });
  view.setChips(piles);
}

// ---------- suspicion ----------
// The suspicion meter (and Distraction Kits) appear once Dale owns anything that can raise suspicion.
const susOn = () => Object.entries(GADGETS).some(([id, d]) => d.heat > 0 && S.gadgets[id]);
let heat = 0, venue = null, handNo = 0, blinds = null, tutorial = 0, gadgetUsedThisHand = false;
// Suspicion is a dice roll, not a toll: each risky thing has a chance to be noticed.
// 10% chance at zero suspicion, rising in a straight line to 100% at 70% suspicion and above.
const noticeChance = () => Math.min(1, .1 + .9 * heat / 70);
const HEAT_DECAY = 4; // suspicion that fades every hand
function suspect(v) { if (Math.random() < noticeChance()) { addHeat(v); return true; } return false; }
function susLabel() { const el = $('sus-chance'); if (el) el.textContent = `NOTICE CHANCE ${Math.round(noticeChance() * 100)}%`; }
function addHeat(v) { if (v > 0 && S.gadgets.jammer) v *= .65; heat = Math.max(0, Math.min(100, heat + v)); $('sus-fill').style.width = heat + '%'; musicHeat(heat / 100); susLabel(); if (v > 0 && heat > 70) $('sus-fill').parentElement.style.boxShadow = '0 0 12px #f33'; else $('sus-fill').parentElement.style.boxShadow = ''; }

// ---------- gadgets UI ----------
// Distraction Kits: use one (by hand or by Kip's Drink Caddy) and keep the supply topped up.
function useKit(auto) { if (!S.spills) return false; S.spills--; addHeat(-35); toast(auto ? 'The Drink Caddy fires. A beer lands in the dealer\'s lap. Everyone looks at the dealer.' : 'Kip knocks a drink into the dealer\'s lap. Nobody is watching you now.'); save(); return true; }
function restockKits() { if (!owned('caddy')) return 0; const keep = S.kitCfg?.keep ?? 3; let n = 0;
  while ((S.spills || 0) < keep && S.bank >= GADGETS.spill.price) { S.bank -= GADGETS.spill.price; S.spills = (S.spills || 0) + 1; n++; }
  if (n) { save(); bankChanged(); } return n; }
function renderGadgets() {
  const g = $('gadgets'); g.innerHTML = '';
  for (const [id, d] of Object.entries(GADGETS)) {
    if (d.consumable) { if (!S.spills || !susOn()) continue; const b = document.createElement('button'); b.className = 'small'; b.textContent = `${d.name} ×${S.spills}`; b.onclick = () => { if (useKit(false)) { restockKits(); renderGadgets(); } }; g.appendChild(b); continue; }
    if (!S.gadgets[id] || !d.toggle) continue;
    const b = document.createElement('button'); b.className = 'small' + (S.active[id] ? ' on' : ''); b.textContent = `${S.active[id] ? '◉' : '○'} ${d.name}`;
    b.title = d.desc + ` (if noticed: suspicion +${d.heat})`; b.onclick = () => { S.active[id] = !S.active[id]; renderGadgets(); save(); }; g.appendChild(b);
  }
}

// ---------- human input ----------
let humanResolve = null;
function bindActions() {
  $('a-fold').onclick = () => humanAct({ type: 'fold' });
  $('a-call').onclick = () => humanAct({ type: 'call' });
  $('a-raise').onclick = () => humanAct({ type: 'raise', to: +$('raise-amt').value });
  $('a-allin').onclick = () => humanAct({ type: 'allin' });
  $('raise-amt').oninput = () => $('raise-val').textContent = money($('raise-amt').value);
  addEventListener('keydown', e => {
    if (!humanResolve || !$('dialog').classList.contains('hidden')) return;
    if (e.metaKey || e.ctrlKey || e.altKey || keyCapture || /INPUT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range') return;
    const k = e.key.toLowerCase(), K = gameplay.keys, m = { [K.fold]: 'a-fold', [K.call]: 'a-call', [K.raise]: 'a-raise', [K.allin]: 'a-allin' }[k];
    if (m && !$(m).disabled) $(m).click();
  });
  addEventListener('keydown', e => { if (e.key === 'F3') { showFps = !showFps; $('fps').textContent = ''; } });
}
function humanAct(a) { if (!humanResolve) return; ['a-fold', 'a-call', 'a-raise', 'a-allin'].forEach(id => $(id).classList.remove('glow')); $('implant').classList.add('hidden'); const r = humanResolve; humanResolve = null; $('actions').classList.add('hidden'); r(a); }
function askHuman(p, v, opts = {}) {
  if (rush) return Promise.resolve({ type: v.toCall ? 'fold' : 'check' }); // cashing out now: give up the hand
  const A = $('actions'); A.classList.remove('hidden');
  $('a-fold').disabled = !!opts.noFold || v.toCall === 0;
  $('a-call').textContent = v.toCall ? `Call ${money(Math.min(v.toCall, p.chips))}` : 'Check';
  const canRaise = (v.canRaise ?? p.chips > v.toCall) && !opts.noRaise;
  $('a-raise').disabled = !canRaise; $('raise-amt').disabled = !canRaise;
  $('a-allin').disabled = !canRaise && p.chips > v.toCall; // everyone else is all in: shoving more does nothing
  $('a-raise').textContent = v.h.currentBet ? 'Raise' : 'Bet';
  const r = $('raise-amt'); r.min = v.minTo; r.max = v.maxTo; r.step = Math.max(1, v.h.blinds.sb);
  r.value = Math.min(v.maxTo, Math.max(v.minTo, Math.round(v.h.currentBet + v.pot * .66))); $('raise-val').textContent = money(r.value);
  ['a-fold', 'a-call', 'a-raise', 'a-allin'].forEach(id => $(id).classList.remove('glow'));
  const rec = lastHint && lastHint.v === v ? lastHint.H.act : null;
  if (rec && owned('glow') && !tutorial) {
    const id = { fold: 'a-fold', check: 'a-call', call: 'a-call', raise: 'a-raise', allin: 'a-allin' }[rec.type]; if (id && !$(id).disabled) $(id).classList.add('glow');
  }
  if (rec?.to && canRaise && owned('sizer') && !tutorial) { r.value = rec.to; $('raise-val').textContent = money(rec.to); } // Bet Sizer sets the slider to Kip's amount
  const pr = new Promise(res => humanResolve = res);
  if (rec && S.gadgets.autopilot && S.active.autopilot && !tutorial && !opts.noFold) setTimeout(() => { if (!humanResolve) return; humanAct(rec.type === 'raise' ? { type: 'raise', to: rec.to } : rec.type === 'check' ? { type: 'call' } : { type: rec.type }); }, gameplay.fast ? 450 : 1100);
  return pr;
}

// ---------- table position (Position Sense upgrade) ----------
function position(p, h) {
  const seats = h.seats, n = seats.length, di = Math.max(0, seats.indexOf(h.players[h.dealer])), off = (seats.indexOf(p) - di + n) % n;
  let code;
  if (n === 2) code = off === 0 ? 'BTN' : 'BB';
  else if (off === 0) code = 'BTN'; else if (off === 1) code = 'SB'; else if (off === 2) code = 'BB';
  else { const rest = { 1: ['UTG'], 2: ['UTG', 'CO'], 3: ['UTG', 'MP', 'CO'] }[n - 3] || ['UTG', 'MP', 'MP', 'CO']; code = rest[Math.min(rest.length - 1, off - 3)]; }
  if (!h.board.length && off !== 1 && off !== 2 && n > 3) { // pre-flop: only players still in behind you matter (folds behind you only happen when action comes back around)
    const r = q => { const o = (seats.indexOf(q) - di + n) % n; return o === 0 ? n : o; };
    const k = seats.filter(q => q !== p && !q.folded && r(q) > r(p) && r(q) > 2).length, eff = ['BTN', 'CO', 'MP', 'UTG'][Math.min(3, k)], order = ['UTG', 'MP', 'CO', 'BTN'];
    if (order.indexOf(eff) > order.indexOf(code)) code = eff;
  }
  if (h.board.length) { // after the flop: who acts last among players still in?
    const rank = q => { const o = (seats.indexOf(q) - di + n) % n; return o === 0 ? n : o; };
    const ip = seats.filter(q => !q.folded).every(q => q === p || rank(q) < rank(p));
    return ip ? { code, name: POS_NAMES[code], zone: 'IN POSITION', f: .9, tip: 'YOU ACT LAST. YOU SEE WHAT THEY DO BEFORE YOU DECIDE. PLAY A LITTLE LOOSER.' }
      : { code, name: POS_NAMES[code], zone: 'OUT OF POSITION', f: 1.1, tip: 'SOMEONE ACTS AFTER YOU. YOU DECIDE BLIND. PLAY A LITTLE TIGHTER.' };
  }
  const T = { UTG: [1.2, 'EARLY', 'EVERYONE ACTS AFTER YOU. ONLY PLAY STRONG HANDS.'], MP: [1.1, 'MIDDLE', 'HALF THE TABLE STILL ACTS AFTER YOU. PLAY SOLID HANDS.'],
    CO: [.92, 'LATE', 'ONLY A FEW PLAYERS LEFT BEHIND YOU. YOU CAN OPEN MORE HANDS.'], BTN: [.85, 'LATE', 'THE BEST SEAT AT THE TABLE. YOU ACT LAST ALL HAND. PLAY MORE HANDS.'],
    SB: [1.05, 'BLIND', 'HALF A BET IS ALREADY IN, BUT YOU ACT FIRST AFTER THE FLOP. CAREFUL.'], BB: [.9, 'BLIND', 'YOU ALREADY PAID. CALLING IS CHEAP, SO DEFEND MORE HANDS.'] }[code];
  return { code, name: POS_NAMES[code], zone: T[1], f: T[0], tip: T[2] };
}

// Kip plays with the same Kip's Brain upgrades as Dale's autopilot, treating Dale as his partner (Dale's cards are known to him).
// Partner tricks stay: he soft-plays Dale heads-up, and squeezes when Dale is the stronger of the two.
function kipBrain(p, vw) {
  const dale = players[0], h = vw.h, daleIn = !dale.folded, othersIn = h.seats.some(q => q !== p && q !== dale && !q.folded);
  if (daleIn && !othersIn) return partnerDecide(p, vw, dale);
  // Kip never raises past the biggest stack among the others still in: any more could only end up in front of Dale.
  const cover = Math.max(0, ...h.seats.filter(q => q !== p && q !== dale && !q.folded).map(q => q.chips + q.bet));
  const capped = a => (a.type === 'raise' || a.type === 'allin') && daleIn && cover < vw.maxTo && p.chips > vw.toCall
    ? (cover <= h.currentBet ? { type: 'call' } : { ...a, type: 'raise', to: Math.max(vw.minTo, Math.min(a.type === 'allin' ? vw.maxTo : (a.to ?? vw.minTo), cover)) }) : a;
  return capped(kipPlay(p, vw, dale, daleIn, othersIn));
}
function kipPlay(p, vw, dale, daleIn, othersIn) {
  const h = vw.h;
  const brain = { position: owned('position'), sizer: owned('sizer'), reads: owned('reads'), ranges: owned('ranges'), ev: owned('ev') };
  const opps = h.seats.filter(q => q !== p && !q.isHuman).map(q => ({ p: q, stats: oppStats[q.id] }));
  const H = advise(p, vw, { opps, kip: daleIn ? dale : null, pos: brain.position ? position(p, h) : null, brain });
  if (H.warn && H.kipEq > .55 && othersIn && Math.random() < .6 && p.chips > vw.toCall) // Dale is way ahead: pump the pot for him
    return { type: 'raise', to: Math.min(vw.maxTo, Math.max(vw.minTo, Math.round(h.currentBet + vw.pot * .6))), note: 'squeeze' };
  const t = H.act.type; return t === 'raise' ? { type: 'raise', to: H.act.to ?? vw.minTo } : { type: t };
}

// ---------- the implant ----------
let peek = null; // {pid, card}
// Collapsible implant sections: every text block gets a header the player can click to fold it away (remembered).
const SHUT_DEFAULT = {}; const isShut = k => gameplay.collapsed[k] ?? !!SHUT_DEFAULT[k]; // every implant section starts expanded (Adam 12-18)
const sec = (key, head, body, cls = '', hcls = '') => `<div class="isec${isShut(key) ? ' shut' : ''}" data-sec="${key}"><div class="ish ${hcls}"><span class="tw">▾</span> ${head}</div><div class="isb ${cls}">${body}</div></div>`;
$('implant-body').addEventListener('click', e => { const hd = e.target.closest('.ish'); if (!hd) return; const k = hd.parentElement.dataset.sec; gameplay.collapsed[k] = !isShut(k); saveGameplay(); document.querySelectorAll(`.isec[data-sec="${k}"]`).forEach(x => x.classList.toggle('shut', isShut(k))); });
// The whole implant folds down to its title bar (which then shows just the recommendation).
const implantShut = () => $('implant').classList.toggle('shut', isShut('implant'));
$('implant').querySelector('.hdr').addEventListener('click', () => { gameplay.collapsed.implant = !isShut('implant'); saveGameplay(); implantShut(); });
function implant(p, v) {
  if (tutorial) { $('implant').classList.add('hidden'); return; } // Dale hasn't met Kip yet
  const kip = players.find(q => q.isKip);
  const pos = owned('position') ? position(p, v.h) : null;
  let pk = null; if (peek) { const o = players.find(q => q.id === peek.pid); pk = { card: peek.card, pid: peek.pid, live: !!(o && !o.folded), name: o?.name }; }
  const brain = { position: !!owned('position'), sizer: !!owned('sizer'), reads: !!owned('reads'), ranges: !!owned('ranges'), ev: !!owned('ev') };
  const opps = v.h.seats.filter(q => q !== p && !q.isKip).map(q => ({ p: q, stats: oppStats[q.id] }));
  const nextCard = S.active.tracker && S.gadgets.tracker && v.h.street < 3 && v.h.board5 ? v.h.board5[v.h.street === 0 ? 0 : v.h.street + 2] : null;
  const H = advise(p, v, { opps, kip, peek: pk, pos, brain, next: nextCard }); lastHint = { H, v };
  let html = '';
  if (tutorial) html = `<div>${tutorial === 1 ? 'Implant offline. You are on your own.' : ''}</div>`;
  else {
    const cardsHtml = hole => hole.map(c => `<b class="${[1, 2].includes(c & 3) ? 'red' : ''}">${pretty(c)}</b>`).join(' ');
    const drawTxt = (hole, dead) => { if (nextCard != null && v.h.board.length) { const a = score(hole.concat(v.h.board)), b = score(hole.concat(v.h.board, [nextCard])); return Math.floor(b / 16 ** 5) > Math.floor(a / 16 ** 5) ? `<div class="idraw">NEXT CARD MAKES ${describe(hole.concat(v.h.board, [nextCard])).toUpperCase()}</div>` : ''; }
      const d = draws(hole, v.h.board, dead); return d ? `<div class="idraw">${d.name.toUpperCase()} · ${d.outs} OUTS</div>` : ''; };
    const pk = peek ? [peek.card] : [];
    const col = (name, hole, hand, eq, folded, dr = '') => `<div class="icol${folded ? ' folded' : ''}"><div class="ih">${name}</div><div class="icards"><span>${cardsHtml(hole)}</span></div><div class="ihand">${hand}</div>${dr}<div class="ieq">${eq}</div></div>`;
    html = sec('hands', 'HANDS', '<div class="icols">' + col('DALE', p.hole, describe(p.hole.concat(v.h.board)).toUpperCase(), `WIN <b>${Math.round(H.eq * 100)}%</b>`, false, drawTxt(p.hole, [...(kip?.hole || []), ...pk]))
      + (kip && kip.hole?.length ? col('KIP', kip.hole, kip.folded ? 'FOLDED' : describe(kip.hole.concat(v.h.board)).toUpperCase(), kip.folded ? 'WIN —' : `WIN <b>${Math.round((H.kipEq ?? 0) * 100)}%</b>`, kip.folded, kip.folded ? '' : drawTxt(kip.hole, [...p.hole, ...pk])) : '') + '</div>');
    if (pos) html += sec('pos', `POSITION: <b>${pos.name}</b> · ${pos.zone}`, pos.tip, 'iptip');
    if (H.peekWarn) { const nm = (H.peekName || 'THEM').toUpperCase(), pct = Math.round(H.peekBeat * 100);
      const t = H.peekWarn === 2 ? pick([`I CAN SEE ${nm}'S CARD. THEY HAVE YOU BEAT, NO MATTER WHAT THE OTHER ONE IS.`, `ABORT. ${nm}'S CARD BEATS YOU. I HAVE DONE THE MATH AND THE MATH IS RUDE.`])
        : H.peekWarn === -1 ? `${nm}'S CARD CANNOT BEAT YOU. WHATEVER THE OTHER ONE IS. GO GET THEM.`
        : v.h.board.length === 5 ? `${nm}'S CARD BEATS YOU ${pct}% OF THE TIME. TREAD CAREFULLY.` : H.peekBeat >= 1 ? `${nm}'S CARD HAS YOU BEAT RIGHT NOW. YOU NEED HELP FROM THE DECK.` : `${nm}'S CARD BEATS YOU ${pct}% OF THE TIME RIGHT NOW. DO NOT BET INTO IT.`;
      if (!gameplay.hideKip) html += sec('kip', `KIP${H.peekWarn === 2 ? ' ⚠' : ''}`, `"${t}"`, `kipsay${H.peekWarn === 2 ? ' big' : ''}${H.peekWarn === -1 ? ' good' : ''}`); }
    if (H.warn && !gameplay.hideKip) html += sec('kip', `KIP${H.warn > 1 ? ' ⚠' : ''}`, `"${pick(H.warn > 1 ? KIP_MONSTER : KIP_AHEAD)}"`, `kipsay${H.warn > 1 ? ' big' : ''}`);
    if (brain.ranges && !v.h.board.length) { const hp = handPct(p.hole[0], p.hole[1]), code = pos?.code; html += sec('start', `START HAND: <b>TOP ${Math.max(1, Math.round(hp * 100))}%</b>`, code ? `${pos.name} PLAYS THE TOP ${Math.round(OPEN_RANGE[code] * 100)}% OF HANDS. <b>${hp <= OPEN_RANGE[code] ? '✓ IN RANGE' : '✗ OUT OF RANGE'}</b>` : 'LOWER % = STRONGER HAND.', 'iptip'); }
    if (brain.reads) { const live = H.profs.filter(x => players.find(q => q.id === x.id && !q.folded)); if (live.length) html += sec('reads', 'READS', live.map(x => `${players.find(q => q.id === x.id).name.replace(/^(The|Big|Miss|Mr\.) /, '').split(' ')[0].replace(/"/g, '').toUpperCase()} <b>${x.label}</b>${x.confident ? '' : '?'}`).join(' · '), 'iptip'); }
    if ((S.items.calculator || brain.ev) && v.toCall) html += sec('odds', `POT ODDS <b>${Math.round(H.potOdds * 100)}%</b>`, 'THE SHARE OF THE FINAL POT YOU PUT IN BY CALLING. IF YOUR WIN CHANCE IS HIGHER, CALLING PAYS OFF OVER TIME.', 'iptip');
    if (H.ev) { const e = H.ev, fm = x => x == null ? '' : (x >= 0 ? '+' : '−') + money(Math.abs(x));
      const evb = `${e.fold != null ? `FOLD ${fm(e.fold)} · ` : ''}${v.toCall ? 'CALL' : 'CHECK'} ${fm(e.call)}${e.raise != null ? ` · ${v.h.currentBet ? 'RAISE' : 'BET'} ${money(e.raiseTo)} ${fm(e.raise)}` : ''}` + (H.mix?.length > 1 ? `<br>MIX: ${H.mix.map(([k, w]) => `${k.toUpperCase()} ${w}%`).join(' · ')}` : '');
      html += sec('ev', 'EV COACH', evb, 'iev'); }
    const sayTxt = H.act.to && brain.sizer ? `${H.say.replace(/\d+$/, '')}${money(H.act.to)}${H.act.size ? ` <small>(${H.act.size.label}${H.kind ? ' · ' + ({ 'value-big': 'VALUE', value: 'VALUE', semi: 'SEMI-BLUFF', bluff: 'BLUFF' })[H.kind] : ''})</small>` : ''}` : H.say;
    html += sec('why', sayTxt.toUpperCase(), H.why.slice(0, 2).join(' '), 'why', 'say');
    if (S.active.tracker && S.gadgets.tracker && v.h.street < 3 && v.h.street > -1) { const nxt = v.h.board5[v.h.street === 0 ? 0 : v.h.street + 2]; html += sec('tracker', `<span style="color:#d6a8ff">NEXT CARD: ${v.h.street === 0 ? 'FLOP STARTS ' : ''}${pretty(nxt)}</span>`, 'DECK TRACKER: THE NEXT CARD OFF THE DECK.', 'iptip'); }
  }
  $('implant-body').innerHTML = html; $('implant-say').textContent = H.say.toUpperCase(); implantShut(); $('implant').classList.remove('hidden'); refreshLabels();
}
let lastQuip = '';
function pick(a) { let q = a[Math.floor(Math.random() * a.length)]; if (q === lastQuip && a.length > 1) q = a[(a.indexOf(q) + 1) % a.length]; return (lastQuip = q); }
const pretty = c => cardStr(c).replace('T', '10').replace(/[cdhs]$/, s => ({ c: '♣', d: '♦', h: '♥', s: '♠' })[s]);

// ---------- Lucky's regulars (placeholder people on borrowed avatars) ----------
let regN = 0;
function newRegular(seat) {
  const taken = new Set(players.filter(p => p.reg && p.chips > 0).map(p => p.regName)), takenM = new Set(players.filter(p => p.reg && p.chips > 0).map(p => CHARS[p.key]?.model));
  const pool = REGULARS.filter(r => !taken.has(r[0])); const [name, style, blurb] = pool[Math.floor(Math.random() * pool.length)];
  const models = REG_MODELS.filter(m => !takenM.has(m)); const model = models[Math.floor(Math.random() * models.length)];
  const key = 'reg' + (++regN); CHARS[key] = { name, color: REG_COLORS[regN % REG_COLORS.length], style, look: CHARS[model].look, model };
  const chips = (venue.buyIn * (.7 + Math.random() * 1.3)) | 0;
  return { id: key, key, name, seat, style, chips, reg: true, regName: name, blurb };
}

// ---------- one table session ----------
async function session(v, opts = {}) {
  venue = v; oppStats = {}; tutorial = opts.tutorial || 0; heat = 0; addHeat(0); handNo = 0; $('history').innerHTML = '';
  chatterReset();
  blinds = { sb: v.blinds[0], bb: v.blinds[1], rake: v.rake };
  view.setTheme(v.theme, v.id); hideScreen(); setBackdrop(null);
  setLoop('amb', v.id === 'river' ? 'sfx/riverboat_ambience_loop' : v.id === 'backroom' ? 'sfx/apartment_rain_loop' : 'sfx/casino_ambience_loop', .18); setMusic(v.id);
  const vs = v.grind || v.freeroll ? { stacks: {} } : (S.venues[v.id] ||= { stacks: Object.fromEntries(v.opps.map(([k, c]) => [k, c])) });
  const oppSeats = [2, 3, 4];
  players = [{ id: 'dale', key: 'dale', name: 'Dale (you)', seat: 0, isHuman: true, chips: opts.stake }];
  v.opps.forEach(([k], i) => { if (vs.stacks[k] > 0) players.push({ id: k, key: k, name: CHARS[k].name, seat: oppSeats[i], style: CHARS[k].style, chips: vs.stacks[k] }); });
  if (v.grind) for (const seat of [1, 2, 3, 4]) if (seat <= 2 || Math.random() < .7) players.push(newRegular(seat));
  if (v.freeroll) for (const seat of [1, 2, 3, 4]) { const r = newRegular(seat); r.chips = v.startChips; players.push(r); }
  if (!tutorial) players.push({ id: 'kip', key: 'kip', name: 'Kip ("Tanner Two")', seat: 5, isKip: true, chips: opts.kipStake ?? v.buyIn });
  for (let i = 0; i < 6; i++) { const p = players.find(q => q.seat === i); view.setFigure(i, p ? CHARS[p.key].look : null, p && p.key); }
  buildLabels(); refreshLabels(); chipPiles(null);
  for (const id of ['hud']) $(id).classList.remove('hidden');
  $('gadgets').classList.toggle('hidden', !!tutorial); renderGadgets(); drawRanks(null);
  // Suspicion meter: hidden until Dale owns a cheating gadget (anything that can raise suspicion). Kip explains it the first time.
  const cheats = susOn();
  $('sus').classList.toggle('hidden', !cheats);
  if (cheats && !S.susSeen) { S.susSeen = true; save(); await dialog('sus_intro', { overTable: true }); }
  $('venue-name').textContent = v.name; $('btn-leave').classList.toggle('hidden', !!tutorial);
  // Lucky's: buy the table a round. Paid from bankroll (or table chips). Lowers suspicion, makes regulars sloppy for a few hands.
  // Bartender: a drink (Distraction Kit) arrives 3 hands after you order it.
  let drinks = []; const barBtn = $('btn-bar'); barBtn.classList.toggle('hidden', !!tutorial || !cheats); // drinks are Distraction Kits: they arrive with the suspicion meter
  const barLbl = () => barBtn.textContent = drinks.length ? `Bartender (${drinks.length} on the way)` : `Order a drink (${money(GADGETS.spill.price)})`;
  barBtn.onclick = () => { const c = GADGETS.spill.price; if (S.bank < c) return toast(`Drinks come out of your bankroll, and it is short of ${money(c)}. The bartender has seen this before.`, 3000); S.bank -= c; drinks.push(handNo + 3); save(); hudMoney(); barLbl(); toast('The bartender nods. It will be a few hands. She is also the cook. And the bouncer.'); };
  barLbl();
  const roundBtn = $('btn-round'); roundBtn.classList.toggle('hidden', !v.grind); let roundThisHand = false;
  const roundCost = () => v.roundPrice * players.filter(p => !p.isHuman && p.chips > 0).length;
  const drawRound = () => { roundBtn.textContent = `Buy a round (${money(roundCost())})`; roundBtn.disabled = roundThisHand || (S.bank < roundCost() && players[0].chips < roundCost()); };
  roundBtn.onclick = () => { if (roundThisHand) return; const c = roundCost(); if (S.bank >= c) S.bank -= c; else if (players[0].chips >= c) players[0].chips -= c; else return;
    roundThisHand = true; addHeat(-10); for (const p of players) if (p.reg) p.tipsy = 5; save(); hudMoney(); refreshLabels(); drawRound();
    toast(pickOne(['You buy the table a round. Everyone loves you for about four minutes.', 'A round for the table! Two-Beer Terry is now Three-Beer Terry.', 'Drinks all around. The regulars get louder, friendlier and much worse at poker.']), 3000); };
  let leave = false; rush = false; $('leave-menu').classList.add('hidden');
  $('btn-leave').onclick = () => $('leave-menu').classList.toggle('hidden');
  $('leave-after').onclick = () => { if (spectating()) return $('leave-now').onclick(); leave = true; $('leave-menu').classList.add('hidden'); toast('You will cash out after this hand.'); };
  const spectating = () => v.freeroll && players[0].chips <= 0;
  $('leave-now').onclick = () => { if (spectating()) { rush = true; $('leave-menu').classList.add('hidden'); return toast('Fast-forwarding Kip\'s run.'); } leave = true; rush = true; $('leave-menu').classList.add('hidden'); toast('You fold and walk out. Whatever you put in this pot stays there.', 3000); if (humanResolve) humanAct({ type: 'fold' }); };
  let dealer = Math.floor(Math.random() * players.length);
  let outcome = null, dalePlace = 0, kipPlace = 0;
  while (!outcome) {
    handNo++;
    if (v.grind) { roundThisHand = false; drawRound(); for (const p of players) if (p.tipsy) p.tipsy--; }
    if (!tutorial && !v.grind && handNo % (v.freeroll ? 5 : 6) === 0) { blinds = { sb: Math.round(blinds.sb * 1.5), bb: Math.round(blinds.bb * 1.5), rake: v.rake }; toast(`Blinds up: ${money(blinds.sb)} / ${money(blinds.bb)}`); }
    $('blinds').textContent = `Blinds ${money(blinds.sb)}/${money(blinds.bb)} · Hand ${handNo}` + (v.grind ? ' · Cash game: blinds never rise, cash out any time' : '');
    hudMoney();
    const kip = players.find(p => p.isKip); if (kip && kip.chips < blinds.bb * 5 && !tutorial) { const amt = Math.min(S.kip, v.buyIn); if (amt > 0) { kip.chips += amt; S.kip -= amt; save(); toast(`Kip rebuys for ${money(amt)} from his own stash. He counts it out loud.`); } }
    // heat for active gadgets
    GADGETS.dealer.heat = 2 + 2 * mcTier();
    let gh = 0; for (const [id, d] of Object.entries(GADGETS)) if (d.toggle && S.gadgets[id] && S.active[id]) gh += (id === 'tells' && S.items.ace_shades) ? 0 : d.heat;
    gadgetUsedThisHand = gh > 0; addHeat(-HEAT_DECAY);
    let spotted = 0; for (const [id, d] of Object.entries(GADGETS)) if (d.toggle && S.gadgets[id] && S.active[id] && d.heat && !(id === 'tells' && S.items.ace_shades) && suspect(d.heat * v.security)) spotted++;
    if (spotted) toast(pick(SPOTTED));
    const arrived = drinks.filter(d => d <= handNo).length; if (arrived) { drinks = drinks.filter(d => d > handNo); S.spills = (S.spills || 0) + arrived; save(); barLbl(); toast(arrived > 1 ? `${arrived} drinks arrive. You do not drink them. They are weapons now.` : 'Your drink arrives. You do not drink it. It is a weapon now.'); }
    if (owned('caddy') && S.kitCfg?.useAt && heat >= S.kitCfg.useAt && !tutorial) useKit(true);
    restockKits(); renderGadgets();
    let deck; let scripted = null;
    if (tutorial === 2) { // the cooler: queens full... of sadness
      const C = s => '23456789TJQKA'.indexOf(s[0]) * 4 + 'cdhs'.indexOf(s[1]);
      const live = players.filter(p => p.chips > 0); const holes = live.map(p => p.id === 'dale' ? [C('Qh'), C('Qd')] : p.id === 'sal' ? [C('7s'), C('7d')] : null);
      const fill = ['2c', '9h', 'Jd', '4c', '3d', 'Th'].map(C); let fx = 0; for (let i = 0; i < holes.length; i++) if (!holes[i]) holes[i] = [fill[fx++], fill[fx++]];
      deck = riggedDeck(holes, ['Qs', '7h', '2d', 'Kc', '7c'].map(C)); scripted = 'cooler'; var coolerSaid = { sal: false, dale: false };
    }
    if (!deck && !tutorial && S.gadgets.dealer && S.active.dealer && mcTier()) { // Dealer Whisperer
      const live = players.filter(p => p.chips > 0), t = mcTier(), tg = [live.findIndex(p => p.isKip), t >= 2 ? live.findIndex(p => p.isHuman) : -1].filter(i => i >= 0);
      deck = nudgeDeck(newDeck(), live.length, tg, t >= 3 ? 4 : 2, handPct);
    }
    { const live = players.filter(p => p.chips > 0); dealerId = players[dealer % players.length]?.id; }
    peek = null; view.clearCards(); cardMeshes.clear(); players.forEach(p => { setAct(p, ''); setRead(p, ''); });
    const h = await playHand(players, dealer % players.length, blinds, {
      deck,
      emit: (type, d) => onEvent(type, d),
      act: async (p, vw) => {
        view.setTurn(p.seat); labels.forEach((l, i) => l.classList.toggle('turn', i === p.seat));
        if (p.isHuman && scripted === 'cooler' && !coolerSaid.dale) { coolerSaid.dale = true; await pace(600); await dialog('tut_cooler', { overTable: true, from: 1, to: 2 }); }
        if (p.isHuman) { implant(p, vw); const a = await askHuman(p, vw, scripted === 'cooler' ? { noFold: true, noRaise: true } : {}); view.setTurn(-1); return a; }
        await pace(380 + Math.random() * 420);
        let a;
        if (scripted === 'cooler') { a = p.id === 'sal' ? { type: 'allin' } : (vw.toCall ? { type: 'fold' } : { type: 'check' }); if (p.id === 'sal' && !coolerSaid.sal) { coolerSaid.sal = true; await dialog('tut_cooler', { overTable: true, from: 0, to: 1 }); } }
        else if (p.isKip) { a = kipBrain(p, vw); if (a.note === 'softplay' && a.type === 'fold') suspect(1.5 * v.security); }
        else { const st = p.style; if (p.tipsy > 0) p.style = 'station'; a = decide(p, vw); p.style = st; }
        if (a.read && S.active.tells && S.gadgets.tells && !tutorial && a.type !== 'fold' && a.type !== 'check') { const t = tellRead(a.read); setRead(p, t.r, t.pct); }
        return a;
      },
    });
    view.setTurn(-1); labels.forEach(l => l.classList.remove('turn')); $('implant').classList.add('hidden');
    // after the hand
    const humanWon = h?.winners.filter(w => w.p.isHuman).reduce((s, w) => s + w.amt, 0) || 0;
    if (humanWon > blinds.bb * 25 && gadgetUsedThisHand) suspect(3 * v.security);
    await pace(h?.showdown ? 2600 : 1300);
    for (const p of players) if (!p.isHuman && !p.isKip && p.chips <= 0 && !p.bustDone) {
      p.bustDone = true; vs.stacks[p.key] = 0; view.setFigure(p.seat, null); setAct(p, barkFor(p, 'bust') || 'I\'m out.');
      if (!tutorial) { const rw = v.rewards[p.key]; if (rw?.item) { S.items[rw.item] = true; toast(`${CHARS[p.key].name} busted! You won: ${ITEMS[rw.item].name}`, 3500); } }
      sfx.win(); await pace(1500);
    }
    if (v.grind) { // Lucky's ebbs and flows: regulars sometimes go home; each empty seat has a 15% chance to fill after every hand
      for (const p of players.filter(q => q.reg && q.chips > 0)) if (Math.random() < .03) {
        p.chips = 0; p.bustDone = true; view.setFigure(p.seat, null); toast(`${p.name} ${pickOne(['heads home to a wife who stopped waiting up.', 'leaves to "check on the car." He does not have a car.', 'cashes out and stumbles into the night.', 'gets a phone call, says "oh no," and leaves.'])}`, 3500); await pace(1200);
      }
      const seated = s => players.some(q => q.seat === s && q.chips > 0);
      let empty = [1, 2, 3, 4].filter(s => !seated(s)); const regs = () => players.filter(q => q.reg && q.chips > 0).length;
      for (const seat of empty) if (Math.random() < .15 || (regs() === 0 && seat === empty[0])) {
        const n = newRegular(seat), i = players.findIndex(q => q.seat === seat); if (i >= 0) players[i] = n; else players.splice(players.findIndex(q => q.isKip), 0, n);
        view.setFigure(n.seat, CHARS[n.key].look, n.key); buildLabels(); refreshLabels(); toast(`${n.name} sits down. ${n.blurb}`, 4200); await pace(1200);
      }
    }
    for (const p of players) if (!p.isHuman && !p.isKip && p.chips > 0) vs.stacks[p.key] = p.chips;
    if (!tutorial && !v.freeroll) S.table = { dale: players[0].chips, kip: players.find(p => p.isKip)?.chips || 0 }; // chips at the table, in case the tab closes
    save(); refreshLabels();
    const oppsLeft = players.filter(p => !p.isHuman && !p.isKip && p.chips > 0).length;
    if (tutorial === 1 && handNo >= 1) { tutorial = 2; continue; }
    if (tutorial === 2) { outcome = 'tutorial'; break; }
    if (v.freeroll) { // tournament: Dale and Kip each get a finishing place; play on while either is alive, stop once only NPCs are left
      const k = players.find(p => p.isKip), dOut = !dalePlace && players[0].chips <= 0, kOut = !kipPlace && k.chips <= 0;
      if (dOut && kOut) { kipPlace = 1 + oppsLeft; dalePlace = 2 + oppsLeft; }
      else if (dOut) { dalePlace = 1 + oppsLeft + (kipPlace ? 0 : 1); if (!kipPlace) toast('Dale is out. Kip plays on. He says he is doing it for the team. He is doing it for Kip.', 4000); }
      else if (kOut) { kipPlace = 1 + oppsLeft + (dalePlace ? 0 : 1); if (!dalePlace) toast('Kip is out. He blames the deck. Out loud. In a language the deck does not speak.', 4000); }
      if (oppsLeft === 0) { if (!dalePlace) dalePlace = 1; if (!kipPlace) kipPlace = dalePlace === 1 ? 2 : 1; }
      if (dalePlace && kipPlace) outcome = 'done';
      else if (heat >= 100 && !dalePlace) outcome = 'caught';
      else if (leave && !dalePlace) { outcome = 'leave'; kipPlace ||= 1 + oppsLeft; dalePlace = kipPlace + 1; }
      else if (leave) { leave = false; rush = true; toast('Fast-forwarding Kip\'s run.'); }
    }
    else if (players[0].chips <= 0) outcome = 'busted';
    else if (oppsLeft === 0 && !v.grind) outcome = 'cleared';
    else if (heat >= 100) outcome = 'caught';
    else if (leave) outcome = 'leave';
    do dealer++; while (players[dealer % players.length].chips <= 0);
  }
  rush = false; $('leave-menu').classList.add('hidden');
  $('actions').classList.add('hidden'); $('gadgets').classList.add('hidden'); $('implant').classList.add('hidden');
  return { outcome, chips: players[0].chips, kipChips: players.find(p => p.isKip)?.chips || 0, place: dalePlace, kipPlace };
}

// ---------- hand-rankings guide (always available at the table; tags Dale's and Kip's hands from the flop on) ----------
const ranksEl = document.createElement('div'); ranksEl.id = 'ranks'; ranksEl.innerHTML = '<div class="hdr">POKER HANDS · BEST TO WORST</div><div class="ranks-body"></div>';
const rankRow = cards => { const sc = score(cards), cat = Math.floor(sc / 16 ** 5); return cat === 8 ? (Math.floor(sc / 16 ** 4) % 16 === 12 ? 0 : 1) : 9 - cat; };
function drawRanks(h) {
  const dale = players[0], kip = players.find(p => p.isKip), b = h?.board || [];
  const tag = i => (b.length >= 3 && dale && !dale.folded && dale.hole && rankRow(dale.hole.concat(b)) === i ? '<i class="t-dale">DALE</i>' : '') + (b.length >= 3 && kip && !kip.folded && kip.hole && rankRow(kip.hole.concat(b)) === i ? '<i class="t-kip">KIP</i>' : '');
  ranksEl.querySelector('.ranks-body').innerHTML = RANKS.map(([n, ex, d], i) => `<div class="rrow${tag(i) ? ' on' : ''}"><div class="rn">${i + 1}. ${n} ${tag(i)}</div><div class="rex">${ex.replace(/([♥♦])/g, '<em>$1</em>')}</div><div class="rd">${d}</div></div>`).join('')
    + `<div class="rnote">${b.length >= 3 ? 'Tags show where your hands rank right now.' : 'Your hands get tagged here once the flop is out.'}</div>`;
}

// Opponent habit tracking for Read the Table (per table visit) and per-hand flags for Range Vision.
let oppStats = {}, lastHint = null;
function track(type, d) {
  if (type === 'deal') for (const p of d.seats) { p.hand = {}; if (!p.isHuman && !p.isKip) (oppStats[p.id] ||= { hands: 0, vpip: 0, pfr: 0, aggr: 0, calls: 0 }).hands++; }
  else if (type === 'board') { for (const p of d.seats) if (p.hand) p.hand.betThisStreet = false; }
  else if (type === 'result' && d.showdown) for (const p of d.seats) { const st = oppStats[p.id]; if (!st || p.folded || !p.hole?.length) continue;
    st.shown = (st.shown || 0) + 1; const cat = Math.floor(score(p.hole.concat(d.board)) / 16 ** 5);
    if (p.hand?.betPost && cat === 0) st.bluffShown = (st.bluffShown || 0) + 1; // bet with nothing and got caught
    if (p.hand?.vpip && handPct(p.hole[0], p.hole[1]) > .6) st.looseShown = (st.looseShown || 0) + 1; } // played a junk hand
  else if (type === 'action') {
    const { p, a, h } = d; const st = oppStats[p.id]; p.hand ||= {};
    const aggr = a.type === 'raise' || a.type === 'bet' || a.type === 'allin';
    if (aggr) { p.hand.betThisStreet = true; if (h.street > 0) p.hand.betPost = true; }
    if (h.street === 0 && (aggr || a.type === 'call')) { if (!p.hand.vpip && st) st.vpip++; p.hand.vpip = true; if (aggr) { if (!p.hand.raisedPre && st) st.pfr++; p.hand.raisedPre = true; } }
    if (st) { if (aggr) st.aggr++; else if (a.type === 'call') st.calls++; }
  }
}
function onEvent(type, d) {
  track(type, d);
  if (type === 'deal' || type === 'board' || type === 'action' || type === 'result') drawRanks(type === 'deal' ? null : (d.h || d));
  if (type === 'deal') {
    sfx.shuffle(); sfx.card(); histClear();
    let k = 0;
    for (const p of d.seats) {
      const ms = p.hole.map((c, j) => {
        const [x, z] = cardSlot(p.seat, j); const face = p.isHuman || p.isKip;
        return view.card(c, face, x, z, { delay: (k++) * 40, mat: p.isKip ? 'partner' : null, scale: p.isHuman ? 1.25 : .8, rot: p.isHuman ? 0 : 0 });
      });
      cardMeshes.set(p.id, ms);
    }
    if (S.gadgets.lens && S.active.lens && !tutorial) { // reveal one random opponent card
      const opps = d.seats.filter(p => !p.isHuman && !p.isKip); if (opps.length) { const o = opps[Math.floor(Math.random() * opps.length)], j = Math.random() < .5 ? 0 : 1; peek = { pid: o.id, card: o.hole[j] }; const m = cardMeshes.get(o.id)?.[j]; if (m) view.setCardFace(m, o.hole[j], 'peek'); }
    }
    refreshLabels();
  } else if (type === 'blinds') {
    setAct(d.sb, `Small blind ${money(d.sb.bet)}`); setAct(d.bb, `Big blind ${money(d.bb.bet)}`);
    histAdd(0, d.sb, `posts small blind ${money(d.sb.bet)}`); histAdd(0, d.bb, `posts big blind ${money(d.bb.bet)}`);
    chipPiles(d.h); sfx.chip(); refreshLabels(); }
  else if (type === 'board') {
    const shown = new Set(view.cards.filter(m => m.userData.board).map(m => m.userData.board));
    d.board.forEach((c, i) => { if (!shown.has(i + 1)) { const [x, z] = boardSlot(i); const m = view.card(c, true, x, z, { delay: i * 90 }); if (m) m.userData.board = i + 1; } });
    sfx.card(); for (const p of players) { p.bet = 0; if (!p.folded) setAct(p, ''); } chipPiles(d);
  } else if (type === 'action') {
    const { p, a } = d; const t = { fold: 'Fold', check: 'Check', call: `Call ${money(p.bet)}`, raise: `Raise to ${money(a.to)}`, bet: `Bet ${money(a.to)}`, allin: `ALL IN ${money(p.bet)}` }[a.type];
    setAct(p, t);
    histAdd(d.h.street, p, { fold: 'folds', check: 'checks', call: `calls ${money(p.bet)}`, raise: `raises to ${money(a.to)}`, bet: `bets ${money(a.to)}`, allin: `goes all in (${money(p.bet)})` }[a.type]); sfx.act(a.type);
    if (a.type === 'fold') { cardMeshes.get(p.id)?.forEach(m => m && (m.visible = false)); view.dirty = true; }
    chipPiles(d.h); refreshLabels();
    if (!rush && !tutorial) chatter(view, p, a, gameplay.fast);
  } else if (type === 'result') {
    view.cards.forEach(m => { if (m.userData.board) m.userData.board = 0; });
    if (d.showdown) for (const p of d.seats) if (!p.folded) cardMeshes.get(p.id)?.forEach((m, j) => m && view.setCardFace(m, p.hole[j]));
    const w = []; for (const x of d.winners) { const e = w.find(y => y.p === x.p); if (e) e.amt += x.amt; else w.push({ ...x }); } const txt = w.map(x => `${x.p.name.replace(' (you)', '')} wins ${money(x.amt)}${d.showdown ? ' · ' + category(x.p.score) : ''}`).join('<br>');
    for (const x of w) histAdd(4, x.p, `wins ${money(x.amt)}${d.showdown ? ' (' + category(x.p.score) + ')' : ''}`);
    $('board-info').innerHTML = txt; setTimeout(() => $('board-info').innerHTML = '', gameplay.fast ? 1200 : 2600);
    // Win sounds only for a real profit on the hand (won more than put in), not for a returned side pot or a chop.
    const net = q => (w.find(x => x.p === q)?.amt || 0) - (q?.total || 0), dale = players[0], kp = players.find(q => q.isKip);
    if (net(dale) > 0) sfx.win(); else if (kp && net(kp) > 0) sfx.kipWin(); else if (!dale.folded && net(dale) < 0) sfx.lose();
    for (const x of w) if (!x.p.isHuman && !x.p.isKip && x.amt > d.blinds.bb * 10) { const b = barkFor(x.p, 'win'); if (b) setAct(x.p, b); }
    if (d.rake) histAdd(4, { name: 'The house', key: null }, `takes ${money(d.rake)} rake`);
    for (const p of players) p.bet = 0; chipPiles(null); refreshLabels();
  }
}

// ---------- escape minigame ----------
function escape(level) {
  return new Promise(res => {
    const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], sym = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
    const seq = Array.from({ length: 5 + level }, () => keys[Math.floor(Math.random() * 4)]); let i = 0; const T = 6500 - level * 300; const t0 = performance.now(); let done = false;
    const draw = () => screen(`<div class="escape"><div class="title" style="font-size:44px">RUN!</div><div class="sub">Dodge security: press the arrows in order (keys or buttons)</div>
      <div class="seq">${seq.map((k, j) => `<span class="${j < i ? 'done' : j === i ? 'cur' : ''}">${sym[k]}</span>`).join('')}</div>
      <div class="timer"><div id="esc-t"></div></div><div class="row">${keys.map(k => `<button data-act="k" data-arg="${k}">${sym[k]}</button>`).join('')}</div></div>`, { k: press });
    const press = k => { if (done) return; if (k === seq[i]) { i++; sfx.blip(); if (i >= seq.length) return end(true); } else { sfx.lose(); } draw(); };
    const onKey = e => { if (keys.includes(e.key)) { e.preventDefault(); press(e.key); } };
    const tick = () => { if (done) return; const u = 1 - (performance.now() - t0) / T; const el = $('esc-t'); if (el) el.style.width = Math.max(0, u * 100) + '%'; if (u <= 0) return end(false); requestAnimationFrame(tick); };
    const end = ok => { done = true; removeEventListener('keydown', onKey); res(ok); };
    sfx.alarm(); sfx.run(); addEventListener('keydown', onKey); draw(); tick();
  });
}

// ---------- hub ----------
async function hub() {
  view.setTheme({ felt: 0x1d3a2a, rail: 0x2a1a10, bg: 0x0d0f14 }); for (let i = 0; i < 6; i++) view.setFigure(i, null); view.clearCards(); view.setChips([]);
  $('hud').classList.add('hidden'); $('labels').innerHTML = ''; setLoop('amb', 'sfx/apartment_rain_loop', .2); setMusic('apartment', .4);
  view.prewarm(VENUES.filter(v => !v.needs || S.items[v.needs]).map(v => v.id)); // draw table rooms while the player reads the menu
  if (!S.hubSeen) { S.hubSeen = true; save(); setBackdrop('apartment'); await dialog('hub_first'); }
  // "Stuck" = can't afford the next story table you're allowed to play. Unlocks the printer reveal and Work a Shift.
  const nextNeed = () => { const open = VENUES.filter(v => !v.grind && !v.freeroll && !S.cleared[v.id] && (!v.needs || S.items[v.needs])); return open.length ? Math.min(...open.map(v => v.buyIn)) : VENUES[0].buyIn; };
  const broke = () => S.bank < nextNeed() || S.bank + S.kip < 2 * nextNeed(); // the team can't afford both seats at the next story table
  const talk = (lines, bg = 'apartment') => { SCENES._live = { bg, lines }; return dialog('_live'); };
  if (S.debt > 0 && S.printer) { setBackdrop('apartment'); const lines = [['kip', pick(KIP_THREATS)]]; if (!S.debtReminded) { lines.push(['kip', `ALSO. YOU OWE ME ${money(S.debt)}. THE EXTRA 10% IS CALLED INTEREST. I LEARNED ABOUT IT FROM A BANK. I HAVE NEVER BEEN SO ROMANTICALLY MOVED.`]); S.debtReminded = true; save(); } await talk(lines); }
  const bar = $('printer'); afford = affordSig();
  const showBar = on => { bar.classList.toggle('hidden', !on || !S.printer); if (S.printer) $('printer-rate').textContent = printerRate(); };
  let busy = false;
  const reveal = async () => { busy = true; showBar(false); setBackdrop('apartment'); if (S.bank >= VENUES[0].buyIn) { await dialog('printer_reveal_short'); await dialog('printer_reveal', { from: 1 }); } else if (Object.values(S.gadgets).some(Boolean) || S.spills || Object.values(S.pUp || {}).some(Boolean)) await dialog('printer_reveal'); else { await dialog('printer_reveal_bust'); await dialog('printer_reveal', { from: 1 }); } S.printer = true; S.printAcc = 0; save(); busy = false; };
  if (broke() && !S.printer) await reveal();
  return new Promise(res => {
    const leave = v => { hubRefresh = null; showBar(false); res(v); };
    const render = async () => {
      if (busy) return; hubRefresh = render; restockKits();
      if (broke() && !S.printer) { await reveal(); }
      showBar(true);
      // Dale needs the buy-in. Kip needs one too: he borrows from Dale if the two of them can cover it.
      // If Dale can pay but the team can't, the button stays live once so Kip can explain; then it greys out.
      const teamOK = v => S.bank >= v.buyIn && (S.bank + S.kip >= 2 * v.buyIn || !S.kipBrokeSeen);
      const playLbl = (v, ok) => ok ? 'Play' : S.bank < v.buyIn ? 'Need ' + money(v.buyIn) : 'Kip needs ' + money(v.buyIn - S.kip);
      if (S.bank + S.kip >= 2 * nextNeed()) S.kipBrokeSeen = false;
      const evName = v => v.name.split(': ')[1] || v.name, evBtn = (v, ok) => ok ? `${evName(v)} · ${money(v.buyIn)}` : `${evName(v)} · ${playLbl(v, ok)}`;
      const vcard = (v, i) => {
        if (v.freeroll) { if (!S.printer && !S.cleared.backroom) return ''; const wait = Math.max(0, (S.freerollAt || 0) - Date.now());
          const mm = Math.floor(wait / 60000), ss = String(Math.floor(wait / 1000) % 60).padStart(2, '0');
          return `<div class="vpart grind"><p>Free entry · ${v.startChips.toLocaleString()} tournament chips · Blinds rise every 5 hands</p><p>Pays ${v.prizes.map((p, k) => ['1st', '2nd', '3rd', '4th'][k] + ' ' + money(p)).join(' · ')}</p>
            <button data-act="play" data-arg="${i}" ${wait ? `disabled class="frcd" data-until="${S.freerollAt}" data-name="${evName(v)}"` : ''}>${evName(v)} · ${wait ? `next in ${mm}:${ss}` : 'Free'}</button></div>`; }
        if (v.grind) { if (!S.cleared[v.needsCleared]) return ''; const afford = teamOK(v);
          return `<div class="vpart grind"><p>Buy-in ${money(v.buyIn)} · Blinds ${money(v.blinds[0])}/${money(v.blinds[1])} · Rake ${v.rake.pct * 100}% (max ${money(v.rake.cap)})</p><p>Always open. Regulars come and go. Drinks ${money(v.roundPrice)} a head.</p>
            <button data-act="play" data-arg="${i}" ${afford ? '' : 'disabled'}>${evBtn(v, afford)}</button></div>`; }
        const unlocked = !v.needs || S.items[v.needs]; const cleared = S.cleared[v.id]; const afford = teamOK(v);
        const left = v.opps.filter(([k]) => (S.venues[v.id]?.stacks?.[k] ?? 1) > 0).map(([k]) => CHARS[k].name).join(', ');
        return `<div class="vpart ${unlocked ? '' : 'locked'} ${cleared ? 'cleared' : ''}">${unlocked && !cleared ? '' : `<h3>${evName(v)}</h3>`}<p>Buy-in ${money(v.buyIn)} · Blinds ${money(v.blinds[0])}/${money(v.blinds[1])} · Security ${'★'.repeat(Math.round(v.security * 2))}</p>
          <p>${cleared ? 'Table cleared.' : unlocked ? 'Opponents: ' + left : 'Locked: needs ' + ITEMS[v.needs].name}</p>
          ${unlocked && !cleared ? `<button data-act="play" data-arg="${i}" ${afford ? '' : 'disabled'}>${evBtn(v, afford)}</button>` : ''}</div>`;
      };
      // Two sections: the story tables (what moves the game on) and side games (freerolls and cash games, for money). One tile per place in each.
      const gk = v => v.freeroll || v.id === 'tavern' ? 'lucky' : v.grind ? v.needsCleared : v.id, story = v => !v.grind && !v.freeroll;
      const tiles = (groups, f) => groups.map(g => {
        const parts = VENUES.map((v, i) => gk(v) === g && f(v) ? vcard(v, i) : '').filter(Boolean); if (!parts.length) return '';
        return `<div class="card venue"><h2 class="vg">${(g === 'lucky' ? VENUES.find(v => v.id === 'tavern') : VENUES.find(v => v.id === g)).name.split(': ')[0]}</h2>${parts.join('')}</div>`;
      }).join('');
      const side = tiles(['lucky', 'river', 'ac', 'vegas'], v => !story(v));
      const vcards = `<div class="sect story"><h2 class="sect-h">The Story <span>Clear each table to move on</span></h2><div class="cards">${tiles(['backroom', 'river', 'ac', 'vegas'], story)}</div></div>`
        + (side ? `<div class="sect side"><h2 class="sect-h">Side Games <span>Freerolls and cash games: extra money, no story</span></h2><div class="cards">${side}</div></div>` : '');
      const cloneLeft = cloneUntil - Date.now();
      const shiftBtn = cloneLeft > 0 ? `<div class="row"><div class="clonebar"><i style="animation-duration:${CLONE_MS}ms;animation-delay:-${CLONE_MS - cloneLeft}ms"></i><span>Dale Two is on shift...</span></div></div>`
        : S.printer && broke() ? `<div class="row"><button data-act="shift" class="shift">${owned('clone') ? 'Send Dale Two to Work (+$50)' : 'Work a Shift (+$50)'}</button></div>` : '';
      const need = nextNeed() - S.bank, half = Math.floor(S.kip / 2);
      const loanWhy = S.debt > 0 ? 'debt' : need > half ? 'half' : S.kip - need < nextNeed() ? 'seat' : null;
      const loanBtn = S.printer && broke() && need > 0 ? `<button data-act="loan" class="shift${loanWhy ? ' dim' : ''}">Borrow ${money(need)} from Kip (repay ${money(Math.ceil(need * 1.1))})</button>` : '';
      const repayBtn = S.debt > 0 ? `<button data-act="repay" ${S.bank >= S.debt ? '' : 'disabled'}>Repay Kip ${money(S.debt)}</button>` : '';
      screen(`<div class="title" style="font-size:42px">Dale's Apartment</div><div class="sub">Bankroll <b class="bank">${money(S.bank)}</b> · Kip's stash <b class="kipbank">${money(S.kip)}</b>${S.debt ? ` · <span style="color:#ff9a7a">You owe Kip ${money(S.debt)}</span>` : ''}</div>
        ${vcards}${shiftBtn}${loanBtn || repayBtn ? `<div class="row">${loanBtn}${repayBtn}</div>` : ''}
        <div class="row"><button data-act="shop">Kip's Workshop</button>${S.printer ? `<button data-act="mint">${PRINTER_NAME} Tune-Up Bay</button>` : ''}<button data-act="inv">Inventory</button><button data-act="title">Title</button></div>`,
        { play: async i => { const v = VENUES[+i]; if (v.freeroll) return (S.freerollAt || 0) <= Date.now() && leave({ venue: v }); if (S.bank < v.buyIn) return;
            if (S.kip >= v.buyIn) return leave({ venue: v });
            const short = v.buyIn - S.kip;
            if (S.bank >= v.buyIn + short) { busy = true; await talk([['kip', `DALE. I AM ${money(short)} SHORT FOR MY SEAT.`], ['kip', 'YOU ARE BAD AT POKER. WITHOUT ME AT THAT TABLE YOU ARE A WALLET WITH LEGS. HAND IT OVER.'], ['dale', '...Fine.']]); busy = false;
              S.bank -= short; S.kip += short; save(); toast(`Kip takes ${money(short)}. It is not a loan. Loans only go one direction, and it is not this one.`, 3500); return leave({ venue: v }); }
            busy = true; await talk([['kip', 'DALE. I CANNOT AFFORD MY SEAT. AND YOU CANNOT AFFORD BOTH OF US. I DID THE MATH TWICE. IT WAS SAD BOTH TIMES.'], ['kip', 'YOU SHOULD PROBABLY GO TO WORK. I WILL STAY HERE AND SUPERVISE THE PRINTER. SUPERVISING IS ALSO WORK.']]); busy = false;
            S.kipBrokeSeen = true; save(); render(); },
          loan: async () => { busy = true;
            if (loanWhy === 'debt') await talk([['kip', `YOU STILL OWE ME ${money(S.debt)}. NO NEW LOANS UNTIL I AM WHOLE. I AM NEVER WHOLE. BUT ESPECIALLY NOT NOW.`]]);
            else if (loanWhy === 'half') await talk([['kip', `I ONLY LEND HALF OF WHAT I HAVE. THAT IS ${money(half)}. YOU NEED ${money(need)}. I SUGGEST THE MOP.`]]);
            else if (loanWhy === 'seat') await talk([['kip', 'IF I GIVE YOU THAT, I CANNOT AFFORD MY OWN SEAT AT THE NEXT TABLE.'], ['kip', 'AND THEN WHO WOULD CHEAT FOR YOU? NOBODY. THAT IS WHO. NO.']]);
            else { const owe = Math.ceil(need * 1.1); await talk([['kip', `FINE. HALF A LOAN SHARK IS STILL A SHARK. HERE IS ${money(need)}.`], ['kip', `YOU WILL PAY ME BACK ${money(owe)}. THE EXTRA IS CALLED INTEREST. IT IS THE ONLY EARTH INVENTION I RESPECT.`]]);
              S.kip -= need; S.bank += need; S.debt = owe; S.debtReminded = false; save(); afford = affordSig(); }
            busy = false; render(); },
          repay: () => { if (S.bank < S.debt) return; S.bank -= S.debt; S.kip += S.debt; toast(`Debt paid. Kip puts away the moon he picked out for you. For now.`, 3500); S.debt = 0; save(); afford = affordSig(); render(); },
          shop: () => intro('shop', shop), inv: () => intro('inv', inv), mint: () => intro('mint', mint), shift: shift, title: () => leave({ title: true }) });
      $('screen').style.backgroundImage = "radial-gradient(#2a2320,#0d0b0a)";
    };
    // First visit to each menu: Kip explains what it is for.
    const INTROS = {
      shop: () => [['kip', 'WELCOME TO KIP\'S WORKSHOP. FORMERLY YOUR BATHROOM. I HAVE IMPROVED IT. THE TOILET NOW HAS OPINIONS.'],
        ['kip', 'AISLE ONE: CHEATING GADGETS. THEY SHOW YOU CARDS YOU SHOULD NOT SEE. SWITCH THEM ON AND OFF AT THE TABLE. EVERY HAND THEY ARE ON, SOMEONE MIGHT NOTICE. NOTICING RAISES SUSPICION.'],
        ['kip', 'AISLE TWO: KIP\'S BRAIN. UPGRADES FOR THE IMPLANT IN YOUR HEAD. THE IMPLANT GIVES YOU ADVICE.'],
        ['kip', 'CONFESSION: RIGHT NOW THE ADVICE IS BAD. IT KNOWS THE RULES AND SOME MATH. IT DOES NOT KNOW WHERE YOU SIT, WHO YOU ARE PLAYING, OR HOW THEY PLAY. IT IS A HOROSCOPE WITH A CALCULATOR.'],
        ['kip', 'EVERY BRAIN UPGRADE MAKES IT SMARTER. BUY ENOUGH AND IT WILL PRESS THE BUTTONS FOR YOU. THEN YOU ARE MOSTLY DECORATIVE. YOU ARE USED TO THAT.'],
        ...(S.printer ? [['kip', 'AISLE THREE: THE SHIFT SURVIVAL KIT. THINGS THAT MAKE YOUR JOB SHORTER. DO NOT ASK WHERE THE CLONE COMES FROM. HE DOES NOT KNOW EITHER.']] : []),
        ['dale', 'Do you take returns?'], ['kip', 'I TAKE MONEY.']],
      mint: () => [['kip', `${PRINTER_NAME.toUpperCase()} TUNE-UP BAY. WHERE THE LLAMA GETS BETTER AND I GET RICHER. HE CALLS IT MINDFUL UPGRADING.`, { art: 'assets/art/dollar-llama.svg' }],
        ['kip', 'SPEED UPGRADES MAKE IT PRINT MORE OFTEN. OUTPUT UPGRADES MAKE IT PRINT MORE AT ONCE.'],
        ['kip', 'RIGHT NOW EVERY BUCK GOES TO ME. THAT IS NOT A BUG. THE FIRST OUTPUT UPGRADE ADDS A SECOND TRAY, SO YOU GET PAID TOO.'],
        ['kip', 'IT PRINTS WHENEVER THE GAME IS OPEN. EVEN WHILE YOU PLAY. EVEN WHILE YOU NAP AT THE TABLE, WHICH YOU DO.'],
        ['dale', 'Is this money... legal?'], ['kip', 'ON ZORBIA, YES. ZORBIA IS VERY FAR AWAY AND HAS NO EXTRADITION.']],
      inv: () => [['kip', 'YOUR INVENTORY. WHEN SOMEONE GOES BUST, WHATEVER THEY BET ON THE SIDE ENDS UP HERE.'],
        ['kip', 'INVITATIONS AND KEYS OPEN NEW TABLES. KEEP THOSE. CARS, BOATS, JEWELRY: SELL THEM WHEN YOU ARE SHORT. SOME THINGS I UPGRADE SO THEY HELP AT THE TABLE.'],
        ['kip', 'PARTS FOR MY PROJECTS GO IN HERE TOO. YOU CANNOT SELL THOSE. I CHECKED BEFORE YOU COULD.'],
        ['dale', 'This feels like stealing.'], ['kip', 'IT IS WINNING. STEALING IS THE PART BEFORE THE WINNING.']],
    };
    const intro = async (k, go) => { const seen = S.seenIntro ||= {}; if (!seen[k]) { busy = true; await talk(INTROS[k]()); busy = false; seen[k] = true; save(); } go(); };
    const mint = () => {
      hubRefresh = mint; showBar(true);
      const u = Object.entries(PRINTER_UPGRADES).map(([id, d]) => { const lockedBy = d.needs && !S.pUp[d.needs];
        return `<div class="card ${lockedBy ? 'locked' : ''}"><h3>${d.name}</h3><p>${d.desc}</p>${S.pUp[id] ? '<p><b>Installed ✓</b></p>' : lockedBy ? `<p>Needs ${PRINTER_UPGRADES[d.needs].name}</p>` : `<button data-act="buy" data-arg="${id}" ${S.bank >= d.price ? '' : 'disabled'}>Install · ${money(d.price)}</button>`}</div>`; }).join('');
      screen(`<img class="menu-art" src="${import.meta.env.BASE_URL}assets/art/dollar-llama.svg" alt="The Dollar Llama"><div class="title" style="font-size:40px">${PRINTER_NAME} Tune-Up Bay</div><div class="sub">"SHE IS NOT BROKEN. SHE IS... TIRED." · Bankroll <b class="bank">${money(S.bank)}</b></div><div class="cards">${u}</div><div class="row"><button data-act="back">Back</button></div>`,
        { buy: id => { const d = PRINTER_UPGRADES[id]; if (S.bank < d.price || S.pUp[id]) return; S.bank -= d.price; S.pUp[id] = true; save(); afford = affordSig(); toast(`${d.name} installed.`); mint(); }, back: render });
    };
    const shift = async () => {
      if (owned('clone')) { if (cloneUntil > Date.now()) return; cloneUntil = Date.now() + CLONE_MS; render(); // the clone works a quarter-length shift in the background
        setTimeout(() => { cloneUntil = 0; S.bank += 50; S.shifts = (S.shifts || 0) + 1; save(); afford = affordSig(); toast(pick(CLONE_REPORTS)); hubRefresh?.(); }, CLONE_MS); return; }
      const m = 1 - .1 * ['work1', 'work2', 'work3', 'work4', 'work5'].filter(k => owned(k)).length; // each kit tier: 10% shorter
      hubRefresh = null; showBar(false); busy = true; setLoop('amb', null); setMusic(null); sadMusic(true);
      // Deal lines from a shuffled deck saved in the save file, so you see every line before any repeats.
      if (!S.shiftDeck?.length) S.shiftDeck = SHIFT_LINES.map((_, i) => i).sort(() => Math.random() - .5);
      const pool = S.shiftDeck.splice(0, 2).map(i => SHIFT_LINES[i]).filter(Boolean); save();
      screen(`<div class="shift-screen"><div class="title" style="font-size:34px;color:#8a8f86">The Night Shift</div><div class="shift-timer"></div><div class="shift-lines"></div></div>`);
      const shiftEnd = Date.now() + (3 * 2700 + 3200 + 5200) * m + 1800; // matches the waits below, so the Shift Survival Kit shortens it too
      const tmr = setInterval(() => { const el = document.querySelector('.shift-timer'), s = Math.max(0, Math.ceil((shiftEnd - Date.now()) / 1000)); if (!el || !s) return clearInterval(tmr); el.textContent = `Shift ends in 0:${String(s).padStart(2, '0')}`; }, 200);
      $('screen').style.backgroundImage = 'radial-gradient(#23261f,#050605)';
      const box = document.querySelector('.shift-lines');
      for (const l of [...pool, SHIFT_ENDINGS[Math.floor(Math.random() * SHIFT_ENDINGS.length)]]) { const p = document.createElement('p'); p.textContent = l; box.appendChild(p); await sleep(2700 * m); }
      await sleep(3200 * m); const ss = document.querySelector('.shift-screen'); // lines fade out while the pay fades in
      const pay = document.createElement('div'); pay.className = 'shift-pay'; pay.textContent = '+$50'; $('screen').appendChild(pay); void pay.offsetWidth;
      ss.style.transition = pay.style.transition = `opacity ${5.2 * m}s linear`; ss.style.opacity = '0'; pay.style.opacity = '1'; await sleep(5200 * m + 1800);
      S.bank += 50; S.shifts = (S.shifts || 0) + 1; save(); sadMusic(false); setLoop('amb', 'sfx/apartment_rain_loop', .2); setMusic('apartment', .4); busy = false; afford = affordSig(); render();
    };
    const shop = () => { hubRefresh = shop; showBar(true);
      const kc = S.kitCfg ||= { keep: 3, useAt: 70 };
      const caddyUI = () => `<p>Keep <button class="small" data-act="kkeep" data-arg="-1">−</button> <b>${kc.keep}</b> <button class="small" data-act="kkeep" data-arg="1">+</button> kits stocked</p>
        <p>Auto-spill at suspicion: ${[0, 50, 60, 70, 80, 90].map(x => `<button class="small${kc.useAt === x ? ' on' : ''}" data-act="kuse" data-arg="${x}">${x ? x + '%' : 'Off'}</button>`).join(' ')}</p>`;
      const isOn = (id, d) => d.toggle ? !!S.active[id] : !S.off?.[id];
      const swUI = (id, d) => `<p><b>Built ✓</b> <button class="small${isOn(id, d) ? ' on' : ''}" data-act="sw" data-arg="${id}">${isOn(id, d) ? '◉ On' : '○ Off'}</button></p>`;
      const card = ([id, d]) => `<div class="card${d.needs && !S.gadgets[d.needs] ? ' locked' : ''}"><h3>${d.name}</h3><p>${d.desc}</p><p>${d.heat ? `If noticed: suspicion +${d.heat}` : ''}</p>
        ${S.gadgets[id] && !d.consumable && (d.toggle || SWITCHABLE(id, d)) ? swUI(id, d) : ''}${id === 'caddy' && owned('caddy') ? caddyUI() : S.gadgets[id] && !d.consumable ? (d.toggle || SWITCHABLE(id, d) ? '' : '<p><b>Built ✓</b></p>') : d.needs && !S.gadgets[d.needs] ? `<p>Needs ${GADGETS[d.needs].name}</p>` : `<button data-act="buy" data-arg="${id}" ${S.bank >= d.price ? '' : 'disabled'}>${d.consumable ? "Buy" : "Build"} · ${money(d.price)}${d.consumable ? ` (have ${S.spills})` : ''}</button>`}</div>`;
      const g = `<h3 class="shop-h">Cheating gadgets</h3><div class="cards">${Object.entries(GADGETS).filter(([id, d]) => !d.brain && !d.work && !d.part && (susOn() || !(d.consumable || id === 'caddy'))).map(card).join('')}</div><h3 class="shop-h">Kip's Brain · poker smarts</h3><div class="cards">${Object.entries(GADGETS).filter(([, d]) => d.brain).map(card).join('')}</div><h3 class="shop-h">Shift Survival Kit · each one stacks</h3><div class="cards">${Object.entries(GADGETS).filter(([, d]) => d.work && (!d.needs || S.gadgets[d.needs] || !GADGETS[d.needs].needs || S.gadgets[GADGETS[d.needs].needs])).map(card).join('')}</div>`;
      screen(`<div class="title" style="font-size:40px">Kip's Workshop</div><div class="sub">"GIVE ME MONEY AND I WILL GIVE YOU CRIMES." · Bankroll <b class="bank">${money(S.bank)}</b></div>${g}<div class="row"><button data-act="back">Back</button></div>`,
        { buy: id => { const d = GADGETS[id]; if (S.bank < d.price || (d.needs && !S.gadgets[d.needs])) return; S.bank -= d.price; if (d.consumable) S.spills++; else { S.gadgets[id] = true; if (d.toggle) S.active[id] = true; } save(); afford = affordSig(); toast(`${d.name} built.`); restockKits(); shop(); },
          sw: id => { const d = GADGETS[id]; if (d.toggle) S.active[id] = !S.active[id]; else { S.off ||= {}; S.off[id] = !S.off[id]; } save(); shop(); },
          kkeep: dlt => { kc.keep = Math.max(0, Math.min(10, kc.keep + +dlt)); save(); restockKits(); shop(); }, kuse: x => { kc.useAt = +x; save(); shop(); }, back: render });
    };
    const inv = () => { hubRefresh = inv; showBar(true);
      const it = Object.keys(S.items).filter(k => S.items[k]).map(k => { const d = ITEMS[k]; return `<div class="card"><h3>${d.name}</h3><p>${d.desc}</p>${d.sell ? `<button data-act="sell" data-arg="${k}">Sell · ${money(d.sell)}</button>` : ''}</div>`; }).join('') || '<p>Nothing yet. Bust an opponent to win their stuff.</p>';
      screen(`<div class="title" style="font-size:40px">Inventory</div><div class="sub">Bankroll <b class="bank">${money(S.bank)}</b></div><div class="cards">${it}</div><div class="row"><button data-act="back">Back</button></div>`,
        { sell: k => { S.bank += ITEMS[k].sell; S.items[k] = false; save(); afford = affordSig(); toast(`Sold for ${money(ITEMS[k].sell)}`); inv(); }, back: render });
    };
    render();
  });
}

// Freeroll cooldown: tick the button's text in place. Re-drawing the whole apartment every second swallowed clicks (Work a Shift felt laggy).
setInterval(() => { for (const b of document.querySelectorAll('button.frcd')) { const w = +b.dataset.until - Date.now();
  if (w <= 0) { b.classList.remove('frcd'); hubRefresh?.(); return; } b.textContent = `${b.dataset.name} · next in ${Math.floor(w / 60000)}:${String(Math.floor(w / 1000) % 60).padStart(2, '0')}`; } }, 500);

// ---------- game menu (always available): Audio, Hand ranks, Gameplay ----------
function audioMenu() {
  const btn = document.createElement('button'); btn.id = 'btn-audio'; btn.className = 'small'; btn.textContent = 'Menu'; btn.title = 'Menu'; btn.dataset.ico = 'gear';
  const pnl = document.createElement('div'); pnl.id = 'audio-panel'; pnl.className = 'hidden';
  const ranks = ranksEl;
  let tab = 'audio';
  const row = (k, label) => `<div class="arow${audio[k + 'Muted'] ? ' muted' : ''}"><span>${label}${audio[k + 'Muted'] ? ' <b class="mtag">MUTED</b>' : ''}</span><input type="range" min="0" max="1" step="0.05" data-k="${k}" value="${audio[k]}"><button class="small" data-m="${k}Muted">${audio[k + 'Muted'] ? 'Unmute' : 'Mute'}</button></div>`;
  const seg = (key, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="small${gameplay[key] === v ? ' on' : ''}" data-g="${key}" data-v="${v}">${l}</button>`).join('')}</div>`;
  const draw = () => {
    const tabs = [['audio', 'Audio'], ['ranks', 'Hand ranks'], ['gameplay', 'Gameplay'], ['controls', 'Controls']].map(([k, l]) => `<button class="small tab${tab === k ? ' on' : ''}" data-tab="${k}">${l}</button>`).join('');
    let body = '';
    if (tab === 'audio') body = `${row('music', 'Music')}${row('sfx', 'Effects')}` + (DEV ? `<pre id="adiag" style="font-size:11px;opacity:.75;white-space:pre-wrap;margin-top:8px">${audioDiag()}</pre>` : '');
    if (tab === 'gameplay') body = `<div class="glbl">NPC speed after you fold</div>${seg('foldSpeed', [['slow', 'Slow'], ['medium', 'Medium'], ['fast', 'Fast']])}
      <div class="glbl">Overall table speed</div>${seg('fast', [[false, 'Normal'], [true, 'Fast']])}
      <div class="glbl">Kip's messages in the implant</div>${seg('hideKip', [[false, 'Show'], [true, 'Hide']])}
      <div class="glbl">Implant sections</div><div class="seg"><button class="small" data-expand>Expand all</button><button class="small" data-collapse>Collapse all</button></div>`;
    if (tab === 'controls') { const nm = k => k === ' ' ? 'Space' : k.length === 1 ? k.toUpperCase() : k;
      body = `<div class="glbl">Table controls (click a key, then press the new one)</div>` + [['fold', 'Fold'], ['call', 'Check / Call'], ['raise', 'Bet / Raise'], ['allin', 'All-in']].map(([a, l]) => `<div class="arow"><span>${l}</span><button class="small keyb${keyCapture === a ? ' on' : ''}" data-key="${a}">${keyCapture === a ? 'Press a key…' : nm(gameplay.keys[a])}</button></div>`).join('') + `<div class="seg"><button class="small" data-keyreset>Reset to defaults</button></div><div class="glbl" style="opacity:.6">Shortcuts with Cmd, Ctrl or Alt are ignored, so copy and paste are safe.</div>`; }
    pnl.innerHTML = `<div class="tabs">${tabs}</div><div class="tbody"></div><div class="row"><button class="small" data-close>Close</button></div>`;
    const tb = pnl.querySelector('.tbody'); if (tab === 'ranks') tb.appendChild(ranks); else tb.innerHTML = body;
    pnl.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; draw(); });
    pnl.querySelectorAll('input').forEach(i => i.oninput = () => { setAudio(i.dataset.k, +i.value); if (+i.value > 0 && audio[i.dataset.k + 'Muted']) { setAudio(i.dataset.k + 'Muted', false); draw(); } });
    pnl.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { setAudio(b.dataset.m, !audio[b.dataset.m]); draw(); });
    pnl.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const k = b.dataset.g, v = b.dataset.v; gameplay[k] = v === 'true' ? true : v === 'false' ? false : v; saveGameplay(); draw(); });
    const setAll = v => { for (const k of ['hands', 'pos', 'kip', 'start', 'reads', 'odds', 'ev', 'why', 'tracker']) gameplay.collapsed[k] = v; saveGameplay(); document.querySelectorAll('.isec').forEach(x => x.classList.toggle('shut', v)); };
    pnl.querySelector('[data-expand]')?.addEventListener('click', () => setAll(false)); pnl.querySelector('[data-collapse]')?.addEventListener('click', () => setAll(true));
    pnl.querySelectorAll('[data-key]').forEach(b => b.onclick = () => { keyCapture = b.dataset.key; draw(); });
    pnl.querySelector('[data-keyreset]')?.addEventListener('click', () => { gameplay.keys = { ...KEY_DEFAULT }; saveGameplay(); draw(); });
    pnl.querySelector('[data-close]').onclick = () => { keyCapture = null; pnl.classList.add('hidden'); };
  };
  btn.onclick = () => { sfx.unlock(); draw(); pnl.classList.toggle('hidden'); };
  addEventListener('keydown', e => { if (!keyCapture) return; e.preventDefault(); e.stopPropagation();
    if (e.key !== 'Escape' && !['Shift', 'Meta', 'Control', 'Alt'].includes(e.key)) { const k = e.key.toLowerCase(), K = gameplay.keys, other = Object.keys(K).find(a => K[a] === k && a !== keyCapture); if (other) K[other] = K[keyCapture]; K[keyCapture] = k; saveGameplay(); }
    keyCapture = null; draw(); }, true);
  $('ui').append(btn, pnl);
  drawRanks(null);
}
audioMenu();

// ---------- main flow ----------
if (DEV) setInterval(() => { const e = document.getElementById('adiag'); if (e) e.textContent = audioDiag(); }, 1000); // live audio status in the Audio menu
// ---------- dev checkpoints (playtest only: set DEV = false before publishing) ----------
function checkpoints() {
  return new Promise(res => {
    const list = CHECKPOINTS.map(([n], i) => `<button data-act="go" data-arg="${i}">${n}</button>`).join('');
    screen(`<div class="title" style="font-size:36px">Checkpoints</div><div class="sub">Dev tool for playtesting. Replaces your current save.</div><div class="menu cp">${list}<button data-act="back">Back</button></div>`,
      { go: i => { const [, st, special] = CHECKPOINTS[+i]; S = Object.assign(fresh(), JSON.parse(JSON.stringify(st))); save(); afford = -1; res(special || 'go'); }, back: () => res(null) });
  });
}
async function title() {
  setLoop('amb', null); setMusic('title', .5);
  view.setTheme({ felt: 0x1d3a2a, rail: 0x2a1a10, bg: 0x0d0f14 });
  return new Promise(res => screen(`<div class="title">ALL IN WITH KIP</div><div class="sub">A janitor. An alien. A very illegal partnership.</div>
    <div class="menu">${S.stage !== 'new' ? '<button data-act="cont">Continue</button>' : ''}<button data-act="new">New Game</button>${DEV ? '<button data-act="cp" class="small">Checkpoints (dev)</button>' : ''}</div>
    <p class="sub" style="font-size:12px;margin-top:30px">Mouse + keyboard · F/C/R/A to act · Space to advance dialogue</p>`,
    { new: async (_, b) => { if (S.stage !== 'new' && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Erase save and start over?'; b.classList.add('danger'); toast('This deletes your current game. Click again to confirm.', 3000); return; } S = fresh(); save(); res(); }, cont: () => res(), cp: async () => { const r = await checkpoints(); if (r) res(r); else res(await title()); } }));
}
async function run() {
  bindActions();
  if (S.tableRefund) { const t = S.tableRefund; delete S.tableRefund; save(); setTimeout(() => toast(`You left a table mid-game. ${money(t.dale)} came home to your bankroll${t.kip ? ` and ${money(t.kip)} to Kip` : ''}.`, 5000), 800); }
  for (;;) {
    const t = await title(); sfx.unlock();
    if (t === 'ending') { setBackdrop('apartment'); await dialog('ending'); await credits(); continue; }
    if (S.stage === 'new') {
      await dialog('intro'); await dialog('tut_start');
      const r = await session(VENUES[0], { tutorial: 1, stake: 180 });
      S.venues = {}; await dialog('tut_end', { overTable: true });
      await dialog('bathroom'); S.stage = 'hub'; S.bank = 200; save();
    }
    for (;;) {
      const pick = await hub(); if (pick.title) break;
      const v = pick.venue; const first = !S.venues[v.id] || !S.venues[v.id].seen;
      if (first) { await dialog(v.grind && !SCENES[v.id + '_intro'] ? 'cash_intro' : v.id + '_intro'); (S.venues[v.id] ||= { stacks: Object.fromEntries(v.opps) }).seen = true; }
      if (v.freeroll) {
        const r = await session(v, { stake: v.startChips, kipStake: v.startChips }); S.freerollAt = Date.now() + v.cooldown;
        if (r.outcome === 'caught') { await dialog('caught', { overTable: true }); await escape(0); toast('Disqualified. Lucky keeps the prize money. Lucky keeps everything.', 3500); }
        else { const ord = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th'), prize = v.prizes[r.place - 1] || 0, kp = v.prizes[r.kipPlace - 1] || 0; S.bank += prize; S.kip += kp;
          if (prize || kp) sfx.win();
          SCENES._live = { bg: null, lines: [['narr', prize ? `You finished ${ord(r.place)}. Lucky hands you ${money(prize)} in an envelope that smells like fryer oil.` : `You finished ${ord(r.place)}. The prize is the friends you robbed along the way. There were none.`],
            ['narr', kp ? `Kip finished ${ord(r.kipPlace)} and pockets ${money(kp)}. He counts it twice. Out loud.` : `Kip finished ${ord(r.kipPlace)}. He is calling it a "tactical donation."`]] };
          await dialog('_live', { overTable: true }); }
        save(); continue;
      }
      const stake = Math.min(S.bank, v.buyIn * 3); S.bank -= stake; const kipStake = Math.min(S.kip, v.buyIn); S.kip -= kipStake;
      S.table = { dale: stake, kip: kipStake }; save(); const r = await session(v, { stake, kipStake }); S.table = null;
      if (r.outcome === 'caught') {
        await dialog('caught', { overTable: true }); const ok = await escape(v.grind ? 0 : VENUES.indexOf(v));
        if (ok) { S.bank += r.chips; S.kip += r.kipChips; toast('You got away with the chips!', 3000); } else { toast('Security caught you. Your table chips were confiscated.', 3500); }
      } else if (r.outcome === 'busted') { await dialog('busted', { overTable: true }); S.kip += r.kipChips; }
      else { S.bank += r.chips; S.kip += r.kipChips; }
      if (r.outcome === 'cleared') {
        S.cleared[v.id] = true; save(); await dialog(v.id + '_clear', { overTable: true });
        if (MC_PARTS[v.id] && !S.items[MC_PARTS[v.id]]) { const it = MC_PARTS[v.id]; S.items[it] = true; S.gadgets.dealer = true; save(); const t = mcTier();
          if (v.finale) toast(`Kip pockets the ${ITEMS[it].name}. The Dealer Whisperer is complete.`, 4000); else await talkG([['kip', `WHILE YOU WERE CELEBRATING, I STOLE THE ${ITEMS[it].name.toUpperCase()}. PART ${t} OF 3 FOR MY DEALER WHISPERER.`],
            ['kip', t === 1 ? 'IT CAN NOW GENTLY SUGGEST TO A DEALER THAT I DESERVE NICE CARDS. I DO. SWITCH IT ON AT THE TABLE.' : t === 2 ? 'UPGRADE: IT NOW WHISPERS ON YOUR BEHALF TOO. I ASKED IT TO WHISPER LESS ENTHUSIASTICALLY FOR YOU. IT REFUSED.' : 'COMPLETE. THE DEALER IS NOW MOSTLY OURS. THE OTHER PART OF THE DEALER IS STILL THINKING ABOUT HIS EX-WIFE.'],
            ['dale', 'Is this... safe? For the dealer?'], ['kip', 'DEFINE SAFE.']], { overTable: true }); }
        if (v.finale) { await dialog('ending'); S.done = true; save(); await credits(); }
      }
      save();
    }
  }
}
function credits() {
  return new Promise(res => screen(`<div class="title">END OF ACT ONE</div><div class="sub">Dale and Kip will return in <b>The Galaxy Circuit</b>.</div>
    <p class="sub">Final bankroll: ${money(S.bank)}</p><p class="sub" style="font-size:13px">A game by Adam Schulte. Made for OpenGame Game Jam #1. Portraits: painted locally with DreamShaper 8 · Sound: Kenney &amp; OpenGameArt (CC0) · Music: ACE-Step</p><div class="menu"><button data-act="ok">Keep playing</button></div>`, { ok: res }));
}
run();
