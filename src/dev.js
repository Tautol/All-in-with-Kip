// Dev checkpoints for playtesting. Set DEV = false before publishing.

// Checkpoints menu: on in `npm run dev`, or add ?dev to the URL. Hidden in normal builds (friend playtests, OpenGame).
export const DEV = import.meta.env.DEV || new URLSearchParams(location.search).has('dev');

export const G_ALL = { lens: true, tells: true, jammer: true, tracker: true };

export const CHECKPOINTS = [
  ['New game (tutorial)', { stage: 'new' }],
  ['Dealer Whisperer: 1 part (Kip nudged), $3,000', { stage: 'hub', hubSeen: true, bank: 3000, kip: 3000, printer: true, cleared: { backroom: true, river: true }, items: { invite_river: true, invite_ac: true, mc_coil: true }, gadgets: { dealer: true }, active: { dealer: true } }],
  ['Dealer Whisperer: 3 parts (both, strong), $20,000', { stage: 'hub', hubSeen: true, bank: 20000, kip: 20000, printer: true, cleared: { backroom: true, river: true, ac: true, vegas: true }, items: { mc_coil: true, mc_lens: true, mc_crown: true }, gadgets: { dealer: true }, active: { dealer: true } }],
  ['After tutorial: first visit to the apartment', { stage: 'hub', bank: 200 }],
  ['Back Room, first visit ($600)', { stage: 'hub', hubSeen: true, bank: 600 }],
  ['Broke, nothing bought (printer reveal)', { stage: 'hub', hubSeen: true, bank: 0 }],
  ['Broke after buying a gadget (printer reveal)', { stage: 'hub', hubSeen: true, bank: 10, gadgets: { lens: true }, active: { lens: true } }],
  ['Back Room cleared, short for Riverboat (printer reveal)', { stage: 'hub', hubSeen: true, bank: 600, cleared: { backroom: true }, items: { invite_river: true, calculator: true, civic: true } }],
  ['Printer running, broke (Work a Shift)', { stage: 'hub', hubSeen: true, bank: 20, printer: true }],
  ['Freeroll: broke, broke, broke ($20, printer on)', { stage: 'hub', hubSeen: true, bank: 20, kip: 30, printer: true, cleared: { backroom: true } }],
  ['Kip money: Dale broke, Kip has $600 (borrow test)', { stage: 'hub', hubSeen: true, bank: 50, kip: 600, printer: true }],
  ['Kip money: Kip short, Dale can cover him ($400 / $50)', { stage: 'hub', hubSeen: true, bank: 400, kip: 50, printer: true }],
  ['Kip money: in debt to Kip (threats)', { stage: 'hub', hubSeen: true, bank: 300, kip: 400, debt: 165, debtReminded: false, printer: true }],
  ['Shift kit: 2 tiers owned, broke (shift 20% faster)', { stage: 'hub', hubSeen: true, bank: 20, printer: true, gadgets: { work1: true, work2: true } }],
  ['Shift kit: clone owned, broke (no cutscene)', { stage: 'hub', hubSeen: true, bank: 20, printer: true, gadgets: { work1: true, work2: true, work3: true, work4: true, work5: true, clone: true } }],
  ['Shift kit: none owned, $12,000 to shop', { stage: 'hub', hubSeen: true, bank: 12000, printer: true }],
  ["Lucky's Tavern unlocked ($1,000)", { stage: 'hub', hubSeen: true, bank: 1000, printer: true, cleared: { backroom: true }, items: { invite_river: true, calculator: true } }],
  ['Riverboat ready ($3,000, 2 gadgets)', { stage: 'hub', hubSeen: true, bank: 3000, printer: true, cleared: { backroom: true }, items: { invite_river: true, calculator: true }, gadgets: { lens: true, tells: true }, active: { lens: true, tells: true } }],
  ['Atlantic City ready ($12,000, all gadgets)', { stage: 'hub', hubSeen: true, bank: 12000, printer: true, pUp: { tape: true }, cleared: { backroom: true, river: true }, items: { invite_river: true, invite_ac: true, calculator: true }, gadgets: G_ALL, active: { lens: true, tells: true, tracker: true } }],
  ['Vegas finale ready ($45,000, everything)', { stage: 'hub', hubSeen: true, bank: 45000, printer: true, pUp: { tape: true, hamster: true }, cleared: { backroom: true, river: true, ac: true }, items: { invite_river: true, invite_ac: true, invite_vegas: true, calculator: true, ace_shades: true }, gadgets: G_ALL, active: { lens: true, tells: true, tracker: true }, spills: 3 }],
  ['Vegas finale ready: EVERY upgrade ($45,000)', { stage: 'hub', hubSeen: true, bank: 45000, kip: 20000, printer: true, pUp: { tape: true, hamster: true, warp: true, squid: true, lincoln: true, mitosis: true }, cleared: { backroom: true, river: true, ac: true }, items: { invite_river: true, invite_ac: true, invite_vegas: true, calculator: true, ace_shades: true, mc_coil: true, mc_lens: true }, gadgets: { ...G_ALL, dealer: true, caddy: true, position: true, glow: true, sizer: true, reads: true, ranges: true, ev: true, autopilot: true, work1: true, work2: true, work3: true, work4: true, work5: true, clone: true }, active: { lens: true, tells: true, tracker: true, jammer: true, dealer: true, autopilot: false }, spills: 5 }],
  ['Sandbox: $100,000, everything unlocked', { stage: 'hub', hubSeen: true, bank: 100000, printer: true, cleared: { backroom: true }, items: { invite_river: true, invite_ac: true, invite_vegas: true, calculator: true, ace_shades: true }, gadgets: G_ALL, active: { lens: true, tells: true, tracker: true }, spills: 5 }],
  ["Kip's Brain: every upgrade, at Lucky's ($5,000)", { stage: 'hub', hubSeen: true, bank: 5000, printer: true, cleared: { backroom: true }, items: { invite_river: true, calculator: true }, venues: { tavern: { seen: true, stacks: {} } }, gadgets: { position: true, glow: true, sizer: true, reads: true, ranges: true, ev: true, autopilot: true }, active: { autopilot: false } }],
  ["Kip's Brain: none bought, $9,000 to shop", { stage: 'hub', hubSeen: true, bank: 9000, printer: true, cleared: { backroom: true }, items: { invite_river: true }, venues: { tavern: { seen: true, stacks: {} } } }],
  ['Ending scene + credits', { stage: 'hub', hubSeen: true, bank: 50000, printer: true, cleared: { backroom: true, river: true, ac: true, vegas: true }, done: true }, 'ending'],
];
