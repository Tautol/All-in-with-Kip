// Characters, venues, gadgets. Looks drive placeholder figures until Meshy models land.
export const CHARS = {
  dale:   { name: 'Dale Hobbs', color: '#c9b79c', look: { body: '#46607a', skin: '#e0b48f' } },
  kip:    { name: 'Kip', color: '#5dffa8', look: { body: '#3b3326', skin: '#79d98c', headScale: 1.25 } },
  narr:   { name: '', color: '#aaa' },
  sal:    { name: 'Big Sal', color: '#e8a04a', style: 'shark', look: { body: '#7a2e2e', skin: '#d39b75' } },
  rita:   { name: 'Rita "Calculator" Okafor', color: '#8fd3ff', style: 'rock', look: { body: '#2e4d7a', skin: '#8a5a3c' } },
  tanner: { name: 'Tanner', color: '#ffe36e', style: 'rookie', look: { body: '#6b8f3a', skin: '#f0c9a0' } },
  colonel:{ name: 'Colonel Beaumont', color: '#f2f2f2', style: 'rock', look: { body: '#e9e4d6', skin: '#f0c4a8' } },
  lulu:   { name: 'Miss Lulu LaRue', color: '#ff7ac8', style: 'bluffer', look: { body: '#a3206b', skin: '#c58b6a' } },
  gus:    { name: 'Gus the Deckhand', color: '#9bc47a', style: 'station', look: { body: '#3f5a6b', skin: '#e3ad87' } },
  vinnie: { name: 'Vinnie Two-Times', color: '#d9d9d9', style: 'shark', look: { body: '#222222', skin: '#e2b591' } },
  duchess:{ name: 'The Duchess', color: '#c7a6ff', style: 'rock', look: { body: '#5b2d82', skin: '#f3d1bd' } },
  chad:   { name: 'Chad', color: '#7af0ff', style: 'maniac', look: { body: '#e8e8e8', skin: '#f0b98f' } },
  grey:   { name: 'Mr. Grey', color: '#b9c2cc', style: 'shark', look: { body: '#5c636b', skin: '#b8c4c9', headScale: 1.15 } },
  ace:    { name: 'Ace Nakamura', color: '#ff6b6b', style: 'shark', look: { body: '#1e2a3a', skin: '#e6bf98' } },
  tex:    { name: 'Big Tex', color: '#e0b35a', style: 'station', look: { body: '#8a5a2b', skin: '#e8a982' } },
};
export const VENUES = [
  { id: 'backroom', name: "Sal's Laundromat: The Back Room", short: 'Back Room', city: 'Hometown', buyIn: 200, blinds: [2, 4], security: 1,
    opps: [['sal', 400], ['rita', 300], ['tanner', 220]], theme: { felt: 0x2d6b3a, rail: 0x3a2415, bg: 0x11100e, light: 0xffd9a0 },
    rewards: { sal: { item: 'invite_river', cash: 0 }, rita: { item: 'calculator', cash: 0 }, tanner: { item: 'civic', cash: 0 } } },
  { id: 'river', name: 'The Delta Belle: The Big Game', short: 'Riverboat', city: 'The Mississippi', buyIn: 1000, blinds: [10, 20], security: 1.3, needs: 'invite_river',
    opps: [['colonel', 1600], ['lulu', 1300], ['gus', 1100]], theme: { felt: 0x6b1f2a, rail: 0x2b1a10, bg: 0x0c1218, light: 0xffc98a },
    rewards: { lulu: { item: 'invite_ac' }, colonel: { item: 'watch' }, gus: { item: 'tugboat' } } },
  { id: 'ac', name: 'Boardwalk Royale: The VIP Table', short: 'Atlantic City', city: 'Atlantic City', buyIn: 4000, blinds: [50, 100], security: 1.6, needs: 'invite_ac',
    opps: [['vinnie', 8000], ['duchess', 7000], ['chad', 6000]], theme: { felt: 0x1f3f7a, rail: 0x1a1a1a, bg: 0x0a0a14, light: 0xd6e4ff },
    rewards: { vinnie: { item: 'invite_vegas' }, chad: { item: 'lambo' }, duchess: { item: 'tiara' } } },
  { id: 'vegas', name: 'The Meridian: High Roller Room', short: 'Las Vegas', city: 'Las Vegas', buyIn: 15000, blinds: [200, 400], security: 2, needs: 'invite_vegas', finale: true,
    opps: [['grey', 40000], ['ace', 25000], ['tex', 22000]], theme: { felt: 0x2a2a2a, rail: 0xb08d3a, bg: 0x07070a, light: 0xfff0d0 },
    rewards: { grey: { item: 'syndicate_chip' }, ace: { item: 'ace_shades' }, tex: { item: 'ranch' } } },
];
// Grind table: not part of the story. Unlocks after the Back Room. Regulars come and go; the house takes a rake.
// Cash games that scale up: one more opens after each later story table is cleared.
const cashRoom = (id, needsCleared, name, short, city, buyIn, blinds, security, cap, roundPrice, theme) => ({ id, name, short, city, buyIn, blinds, security, grind: true, needsCleared, rake: { pct: .1, cap }, roundPrice, opps: [], theme, rewards: {} });
VENUES.push({ id: 'tavern', name: "Lucky's Tavern: The Corner Table", short: "Lucky's Tavern", city: 'Hometown', buyIn: 150, blinds: [2, 5], security: 1, grind: true, needsCleared: 'backroom',
  rake: { pct: .1, cap: 15 }, roundPrice: 5, opps: [], theme: { felt: 0x3d5a2a, rail: 0x2a1408, bg: 0x0e0a07, light: 0xffc27a }, rewards: {} });
VENUES.push(
  cashRoom('riverroom', 'river', 'The Delta Belle: Card Room', 'Riverboat Card Room', 'The Mississippi', 500, [5, 10], 1.3, 30, 15, { felt: 0x6b1f2a, rail: 0x2b1a10, bg: 0x0c1218, light: 0xffc98a }),
  cashRoom('acroom', 'ac', 'Boardwalk Royale: Poker Room', 'Boardwalk Poker Room', 'Atlantic City', 2000, [25, 50], 1.6, 75, 40, { felt: 0x1f3f7a, rail: 0x1a1a1a, bg: 0x0a0a14, light: 0xd6e4ff }),
  cashRoom('vegasroom', 'vegas', 'The Meridian: Cash Games', 'Meridian Cash Games', 'Las Vegas', 8000, [100, 200], 2, 200, 100, { felt: 0x2a2a2a, rail: 0xb08d3a, bg: 0x07070a, light: 0xfff0d0 }),
);
// Freeroll: free entry, everyone starts with 1,000 tournament chips, blinds rise every 5 hands. Top 4 paid in real cash. Cooldown between entries.
VENUES.push({ id: 'freeroll', name: "Lucky's Tavern: Tuesday Freeroll", short: 'Tuesday Freeroll', city: 'Hometown', buyIn: 0, blinds: [10, 20], security: 1, freeroll: true, startChips: 1000,
  prizes: [300, 150, 75, 40], cooldown: 180000, opps: [], theme: { felt: 0x3d5a2a, rail: 0x2a1408, bg: 0x0e0a07, light: 0xffc27a }, rewards: {} });
// Placeholder regulars for Lucky's (art comes later; they borrow existing avatars).
export const REGULARS = [
  ['Two-Beer Terry', 'station', 'Has had more than two beers. Has never had fewer.'],
  ['Barfly Barb', 'rock', 'On that stool since the Carter administration. The stool is load-bearing.'],
  ['Deacon Ray', 'bluffer', 'Gives sermons on Sunday. Gives away rent money on Thursday.'],
  ['Sweaty Glen', 'rookie', "Nobody knows why Glen is sweaty. Glen doesn't know either."],
  ['Loretta from Bingo', 'shark', "Banned from bingo. Won't say why. The priest won't either."],
  ['Dentist Mike', 'maniac', 'Lost his license. Kept the drill.'],
  ['Mumbles', 'rock', "Has said four words in ten years. Three of them were 'all in.'"],
  ['The Guy Who Owes Everyone $20', 'station', "Owes you $20 too. You've never met."],
  ['Frank (Not That Frank)', 'shark', 'Please stop asking about the other Frank.'],
  ['Cheryl', 'maniac', 'Here to forget her divorce. Already forgot her car.'],
  ['Big Ronnie', 'bluffer', 'Ronnie is not big. Ronnie is in denial.'],
  ['Wade the Welder', 'station', "Hands like catcher's mitts. Bluffs like a Labrador."],
  ['Patsy', 'shark', 'Brought her own deck. Offers to let you use it. Do not use it.'],
  ['Old Man Hutchins', 'rock', 'Ninety-one. Mean as a tax audit. Will outlive you out of spite.'],
  ['Skeeter', 'rookie', "Nobody's sure Skeeter is his real name. Skeeter isn't either."],
  ['Nurse Denise', 'rock', "Works doubles in the ER. Has seen where this night ends. Disapproves."],
];
export const REG_BUST = ['Same time tomorrow.', 'Tell my wife I was at work.', "I'll be at the bar. Which is here.", 'This is why my kids don\'t call.', 'Put it on my tab. Lucky? LUCKY?'];
export const REG_WIN = ['Drinks on me! Not you. Me.', 'Lucky\'s lives up to its name!', 'Finally. Child support.', 'Read it and weep.'];
// Dealer Whisperer parts: one for clearing each story table after the Back Room. 1 part: Kip's cards get nudged. 2: Dale's too. 3: a strong nudge for both.
export const MC_PARTS = { river: 'mc_coil', ac: 'mc_lens', vegas: 'mc_crown' };
export const ITEMS = {
  invite_river: { name: 'Delta Belle Invitation', desc: 'Gold-edged. Slightly damp. Sal "knows a guy" on the river. The guy owes Sal a kidney.', key: true },
  invite_ac: { name: 'Boardwalk VIP Card', desc: 'Lulu slipped it into your pocket. You did not feel a thing. Neither did husbands two through five.', key: true },
  invite_vegas: { name: 'Meridian High-Roller Invite', desc: 'Vinnie says: "Don\'t lose it. Don\'t lose it." He means the card. He also means your fingers.', key: true },
  calculator: { name: "Rita's Pocket Calculator", desc: 'Kip upgrades it: implant shows exact pot odds. It still has the hospital gift shop\'s ledger on it.', perk: 'odds' },
  civic: { name: "Tanner's 2004 Honda Civic", desc: 'Smells like energy drinks and a pending court date. There is a ferret living in the glovebox.', sell: 400 },
  watch: { name: "Colonel's Pocket Watch", desc: 'Engraved: "To my darling husband." The Colonel has never been married. It is Gus\'s.', sell: 1200 },
  tugboat: { name: "Gus's Tugboat", desc: 'It mostly floats. Gus lived on it. There is still a sock in the bilge that is legally a lifeform.', sell: 2600 },
  lambo: { name: "Chad's Lamborghini", desc: 'Leased. Three missed payments. Kip found the paperwork "unclear" and the repo man "persistent".', sell: 9000 },
  tiara: { name: "The Duchess's Tiara", desc: 'Probably real. Possibly from a museum. Definitely from a museum.', sell: 5000 },
  syndicate_chip: { name: 'Syndicate Chip', desc: 'Warm to the touch. It is pinging something. Something is pinging back.', key: true },
  ace_shades: { name: "Ace's Mirror Shades", desc: 'Kip upgrades them: Tell Reader costs no suspicion. They have seen things. Mostly Ace losing.', perk: 'freetells' },
  mc_coil: { name: 'Croupier Coil', desc: 'Pried out of the Delta Belle\'s shuffling machine. Part 1 of 3 for the Dealer Whisperer. Hums in B-flat. Hates jazz.', part: true },
  mc_lens: { name: 'Hypno-Monocle', desc: 'From a Boardwalk magician who "retired" mid-act. Part 2 of 3. Do not look into it. Kip looked into it. Kip is fine. Kip is fine.', part: true },
  mc_crown: { name: 'Synaptic Tiara Core', desc: 'Lifted from the Meridian\'s surveillance vault. Part 3 of 3. Smells like ozone and lawsuits.', part: true },
  ranch: { name: 'Big Tex\'s Ranch Deed', desc: 'Four thousand acres and a llama named Doug. Doug has a restraining order against Tex.', sell: 20000 },
};
// Gadgets: cost (money), heat per hand while active (scaled by venue security).
export const GADGETS = {
  position:{ name: 'Position Sense', brain: true, price: 200, heat: 0, desc: 'Kip\'s brain upgrade. The implant shows your table position and adjusts its advice: looser on the button, tighter under the gun.' },
  glow:    { name: 'Button Glow', brain: true, price: 400, heat: 0, desc: 'Kip\'s recommended button lights up, and the bet slider jumps to his suggested amount.' },
  sizer:   { name: 'Bet Sizer', brain: true, price: 700, heat: 0, desc: 'Kip suggests exact bet sizes (1/3, 1/2, 2/3, 3/4 pot) and says whether it\'s for value or a bluff.' },
  reads:   { name: 'Read the Table', brain: true, price: 1200, heat: 0, desc: 'Kip tracks every opponent\'s habits and labels them (Rock, Calling Station, Maniac...). Advice adapts to who you\'re up against.' },
  ranges:  { name: 'Range Vision', brain: true, price: 2500, heat: 0, desc: 'Win chances are calculated against the hands each opponent would realistically play, not random cards. Shows how your starting hand ranks.' },
  ev:      { name: 'EV Coach', brain: true, price: 4000, heat: 0, desc: 'Shows the dollar value of folding, calling and raising, plus a game-theory style mix (e.g. raise 70% / call 30%).' },
  autopilot:{ name: 'Autopilot', brain: true, price: 8000, heat: 0, toggle: true, desc: 'Kip plays your hands for you, following his own advice. Toggle it on or off at the table.' },
  lens:    { name: 'Marked-Card Lens', price: 300, heat: 6, desc: 'Each hand, see one random opponent card.', toggle: true },
  tells:   { name: 'Tell Reader', price: 800, heat: 3, desc: 'Reads body language on each bet: strong, weak or bluffing, with how sure Kip is. Usually right. Not always.', toggle: true },
  tracker: { name: 'Deck Tracker', price: 2000, heat: 10, desc: 'See the next card before it hits the board.', toggle: true },
  dealer:  { name: 'Dealer Whisperer', part: true, price: 0, heat: 4, toggle: true, desc: 'Kip\'s mind-control rig. It nudges the dealer into giving the team better starting cards. Each part makes it stronger, and hotter.' },
  jammer:  { name: 'Static Jammer', price: 3000, heat: 0, desc: 'Passive. All suspicion gains -35%.' },
  spill:   { name: 'Distraction Kit', price: 10, heat: 0, desc: 'Consumable. Kip spills a drink: suspicion -35.', consumable: true },
  caddy:   { name: 'Kip\'s Drink Caddy', price: 250, heat: 0, desc: 'A cup holder with ambitions. Restocks Distraction Kits from your bankroll, and can spill one for you when suspicion gets high. Set it up here once built.' },
};

// Shift Survival Kit: a stack. Each tier needs the one before it; each makes a Night Shift 10% shorter.
// The clone at the top skips the shift entirely.
Object.assign(GADGETS, {
  work1: { name: 'Noise-Cancelling Headphones', work: true, price: 400, heat: 0, desc: 'Cancels the floor buffer, the fluorescent hum, and most of your inner monologue. Shifts go 10% faster.' },
  work2: { name: 'Industrial Energy Drink', work: true, needs: 'work1', price: 650, heat: 0, desc: 'The can says "NOT FOR HUMAN CONSUMPTION." The can is not your supervisor. Shifts go another 10% faster.' },
  work3: { name: 'The Mop of Theseus', work: true, needs: 'work2', price: 1000, heat: 0, desc: 'Kip replaced every part with alien alloy. Is it still your mop? Philosophers disagree. The floors do not. Another 10% faster.' },
  work4: { name: 'Zorbian Chrono-Watch', work: true, needs: 'work3', price: 1500, heat: 0, desc: 'Kip\'s homeworld watch runs 10% faster than Earth time. Your boss\'s watch does not. HR is investigating. Another 10% faster.' },
  work5: { name: 'Boredom Leech', work: true, needs: 'work4', price: 2200, heat: 0, desc: 'A small alien leech that feeds on tedium. It has never been this fat. It looks at you with love. Another 10% faster.' },
  clone: { name: 'Dale Two (Clone)', work: true, needs: 'work5', price: 6000, heat: 0, desc: 'Grown in the bathtub from a toenail. Has your face, your debts, and better posture. Sends itself to work so you never see a shift again. Do not make eye contact.' },
});
export const CLONE_REPORTS = [
  'Dale Two comes home with $50 and a new hobby. He will not say what it is.',
  'Dale Two clocked out early. Nobody noticed. Nobody ever notices.',
  'Dale Two got Employee of the Month. You have never gotten Employee of the Month.',
  'Dale Two returns with $50 and a faint smell of bleach. He says it\'s from work.',
  'Dale Two asks if he can have a weekend. Kip says weekends are for originals.',
  'Dale Two mopped the same hallway for eight hours. He seems happy. That is the scary part.',
];

// Kip's broken alien money printer: a cybernetic llama in monk's robes that spits dollar bills. Starts at $1 every 10 s; upgrades chain (needs = prior upgrade).
export const PRINTER_NAME = 'The Dollar Llama';
// Speed upgrades set ms; quantity upgrades set who gets what per print (dale / kip). Base: $1 to Kip.
export const PRINTER_UPGRADES = {
  tape:    { name: 'Space Duct Tape', price: 120, ms: 7000, desc: 'Holds the universe together. Mostly. Prints every 7 seconds.' },
  hamster: { name: 'Hamster Wheel Overdrive', price: 500, ms: 5000, needs: 'tape', desc: 'One very motivated hamster. Prints every 5 seconds.' },
  warp:    { name: 'Wormhole Gearbox', price: 2500, ms: 3000, needs: 'hamster', desc: 'Borrows time from next Tuesday. Next Tuesday will be shorter. Prints every 3 seconds.' },
  squid:   { name: 'Squid Ink Cartridge', price: 1200, dale: 1, kip: 1, desc: 'Ethically sourced from a squid who owed Kip money. Prints two bills: one for you, one for Kip.' },
  lincoln: { name: 'Lincoln Lens', price: 4000, dale: 3, kip: 3, needs: 'squid', desc: 'Fixes the denomination dial, sort of. $6 a print: $3 for you, $3 for Kip.' },
  mitosis: { name: 'Benjamin Mitosis Tray', price: 10000, dale: 6, kip: 6, needs: 'lincoln', desc: 'The bills reproduce before they leave the tray. Do not watch. $12 a print: $6 each.' },
};
// Night Shift text lives in shift-lines.txt (plain text, easy to edit).
import shiftTxt from './shift-lines.txt?raw';
const shiftSections = { SHIFT: [], 'CLOCK OUT': [] }; { let cur = null; for (const raw of shiftTxt.split(/\r?\n/)) { const l = raw.trim(); if (!l || l.startsWith('#')) continue; const m = l.match(/^\[(.+)\]$/); if (m) { cur = shiftSections[m[1].toUpperCase()] || null; continue; } cur?.push(l); } }
export const SHIFT_LINES = shiftSections.SHIFT, SHIFT_ENDINGS = shiftSections['CLOCK OUT'];
