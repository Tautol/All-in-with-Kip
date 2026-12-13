// Table talk: characters say a line now and then when they act (mostly bets and raises, now and then a check or fold).
// Shown in a speech bubble above the speaker's head. No line repeats within a session until its whole pool has been used.

// Shared lines: anyone at the table can say these, Dale and Kip included.
const SHARED = {
  bet: [
    "Let's make this interesting.", "A little something to get us going.", "I'll lead.", "Somebody's gotta bet.",
    "Feels like a betting kind of hand.", "Pot needs feeding.", "Don't all fold at once.", "I like what I see.",
    "Testing the waters.", "Chips are for using.", "This one's mine, I can feel it.", "Let's see who's serious.",
    "Just a little one.", "You know what? Bet.", "Nobody wants it? I'll take it.", "Price of poker just went up.",
    "Small bet. Big dreams.", "I've been waiting all night for this.", "Go ahead, call. I dare you.",
    "That card helped me. Probably.", "Pay to play, friends.", "Here's a gift. Don't open it.",
  ],
  raise: [
    "Not so fast.", "Raise.", "I'm gonna need more than that.", "You call that a bet?", "Let's double it.",
    "That's cute. Here's mine.", "Up we go.", "I don't believe you.", "Let's find out who's lying.", "Bump it.",
    "Oh, we're doing this?", "I'll see that and then some.", "You opened the door.", "Make it worth my while.",
    "Too small. Try this.", "Back at you.", "Somebody's getting squeezed.", "Hope you meant it.",
    "Nope. More.", "Let's get spicy.", "I've got a feeling.", "Pump it up.",
  ],
  allin: [
    "All of it.", "Everything. Right now.", "Let's dance.", "I'm all in. Your move.", "Ship it.",
    "No more small talk.", "Win big or go home.", "Push it all in.", "Fortune favors the bold. Or the dumb.",
    "Call and find out.", "Pray for me.", "Goodbye, chips. Or hello, more chips.",
  ],
  check: [
    "Check.", "I'll knock.", "Your turn to be brave.", "Nothing from me.", "I'll just watch.",
    "Check, for now.", "Pass. Politely.", "Go on, bet. I'll wait.", "Not yet.", "Free card? Sure.",
  ],
  fold: [
    "Not this time.", "I'm out.", "Too rich for me.", "Garbage. Pure garbage.", "Who dealt this?",
    "Take it.", "I'll live to fight another hand.", "Nope.", "These cards hate me.", "Next hand's mine.",
  ],
};
// Kip only: he is in disguise as "Tanner Two" and is very bad at it.
const KIP = {
  bet: [
    "I BET A NORMAL HUMAN AMOUNT.", "CHIPS. INTO THE MIDDLE. AS IS CUSTOM.", "THIS IS A BET. I AM CONFIDENT.",
    "DO NOT LOOK AT MY EYES. LOOK AT MY BET.", "TANNER TWO WAGERS.", "I SMELL A POT.",
  ],
  raise: [
    "I RAISE. LIKE YOUR EYEBROWS.", "MORE. I REQUIRE MORE.", "YOUR BET HAS BEEN ASSESSED. IT IS SMALL.",
    "RAISE. FOR THE TEAM. WHICH I AM NOT ON.", "MY FRIEND DALE IS A STRANGER TO ME. RAISE.", "ESCALATING.",
  ],
  allin: ["ALL OF IT. THE BUCKINATOR PROVIDES.", "EVERY CHIP. WITNESS ME.", "TANNER TWO GOES ALL THE WAY IN."],
  check: ["I CHECK. CHECKING IS LEGAL.", "I AM NOT DOING ANYTHING. NOTHING.", "PROCESSING. CHECK."],
  fold: ["I RELEASE THESE CARDS INTO THE WILD.", "FOLD. THIS IS A TACTICAL RETREAT.", "THESE CARDS HAVE DISHONORED ME."],
};
const KIND = { bet: 'bet', raise: 'raise', allin: 'allin', check: 'check', fold: 'fold' }; // calls stay quiet
const CHANCE = { bet: .5, raise: .55, allin: .75, check: .05, fold: .03 }; // folds are far more common than bets, so they get a small chance
const KIP_OWN = .55; // how often Kip picks from his own lines over the shared ones
const GAP_ACTIONS = 5, GAP_MS = 7000; // at least this many actions and this long between lines

let used = new Set(), sinceLast = GAP_ACTIONS, lastAt = 0, lastSpeaker = null, box = null;

// Call at the start of every table session.
export function chatterReset() { used = new Set(); sinceLast = GAP_ACTIONS; lastAt = 0; lastSpeaker = null; if (box) box.innerHTML = ''; }

function draw(pool) {
  let fresh = pool.filter(l => !used.has(l));
  if (!fresh.length) { pool.forEach(l => used.delete(l)); fresh = pool.slice(); } // whole pool used: recycle (only in long cash-game sessions)
  const l = fresh[Math.floor(Math.random() * fresh.length)]; used.add(l); return l;
}

// Pick a line for this action, or null to stay quiet.
export function lineFor(p, type) {
  const k = KIND[type]; sinceLast++;
  const quiet = k === 'check' || k === 'fold' ? 2 : 1; // the small talk waits twice as long as the betting talk
  if (!k || sinceLast < GAP_ACTIONS * quiet || performance.now() - lastAt < GAP_MS * quiet || p === lastSpeaker || Math.random() > CHANCE[k]) return null;
  const own = p.isKip && KIP[k] && Math.random() < KIP_OWN;
  sinceLast = 0; lastAt = performance.now(); lastSpeaker = p;
  return draw(own ? KIP[k] : SHARED[k]);
}

// Above the seat's portrait (the 2D table draws each player as a portrait element); fall back to the seat label.
function headPos(view, seat) {
  const el = view.seats?.[seat]?.el;
  if (el && !el.classList.contains('hidden')) { const r = el.getBoundingClientRect(); if (r.width) return { x: r.left + r.width / 2, y: r.top - 4 }; }
  const s = view.seatScreen(seat); return { x: s.x, y: s.y - 34 };
}

function ensureBox() {
  if (box) return box;
  const st = document.createElement('style');
  st.textContent = `#chatter{position:absolute;inset:0;pointer-events:none;z-index:3}
.bubble{position:absolute;transform:translate(-50%,-100%);width:max-content;max-width:220px;background:#fffbea;color:#1b1406;font-size:14px;font-weight:bold;line-height:1.25;padding:7px 11px;border-radius:12px;box-shadow:0 3px 10px #0008;text-align:center;opacity:0;transition:opacity .25s,margin .25s;margin-top:6px}
.bubble::after{content:'';position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-bottom:0;border-top-color:#fffbea}
.bubble.on{opacity:1;margin-top:0}.bubble.kip{background:#d9ffe9;color:#06301a}.bubble.kip::after{border-top-color:#d9ffe9}`;
  document.head.appendChild(st);
  box = document.createElement('div'); box.id = 'chatter'; document.getElementById('ui').appendChild(box); return box;
}

// Show a line above player p's head (p.seat). Lasts longer when the table is slow.
export function sayAt(view, p, line, fast) {
  const b = ensureBox(), pos = headPos(view, p.seat);
  b.querySelector(`.bubble[data-seat="${p.seat}"]`)?.remove();
  const d = document.createElement('div'); d.className = 'bubble' + (p.isKip ? ' kip' : ''); d.dataset.seat = p.seat; d.textContent = line;
  d.style.left = Math.min(innerWidth - 120, Math.max(120, pos.x)) + 'px'; d.style.top = Math.max(40, pos.y) + 'px'; b.appendChild(d);
  void d.offsetWidth; d.classList.add('on'); // reflow first so the fade-in runs
  const ms = Math.max(1800, 900 + line.length * 55) * (fast ? .7 : 1);
  setTimeout(() => { d.classList.remove('on'); setTimeout(() => d.remove(), 300); }, ms);
}

// The hook: call on every table action.
export function chatter(view, p, a, fast) { const l = lineFor(p, a.type); if (l) sayAt(view, p, l, fast); }
