// Card faces drawn into one canvas sprite sheet (no three.js), shared by the 2D table and the old 3D table.
import { rank, suit } from '../poker/cards.js';
export const CW = 180, CH = 253, COLS = 14, ROWS = 5; // cell matches the card's 0.64 x 0.9 shape (no stretching)
const R = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
const FONT = '"Arial Black", "Helvetica Neue", Arial, sans-serif';
// Pip layouts for 2-10 as [x, y] in a 0..1 box (y > .5 drawn upside down).
const PIPS = { 2: [[.5, 0], [.5, 1]], 3: [[.5, 0], [.5, .5], [.5, 1]], 4: [[0, 0], [1, 0], [0, 1], [1, 1]], 5: [[0, 0], [1, 0], [.5, .5], [0, 1], [1, 1]],
  6: [[0, 0], [1, 0], [0, .5], [1, .5], [0, 1], [1, 1]], 7: [[0, 0], [1, 0], [.5, .25], [0, .5], [1, .5], [0, 1], [1, 1]],
  8: [[0, 0], [1, 0], [.5, .25], [0, .5], [1, .5], [.5, .75], [0, 1], [1, 1]], 9: [[0, 0], [1, 0], [0, 1 / 3], [1, 1 / 3], [.5, .5], [0, 2 / 3], [1, 2 / 3], [0, 1], [1, 1]],
  10: [[0, 0], [1, 0], [.5, 1 / 6], [0, 1 / 3], [1, 1 / 3], [0, 2 / 3], [1, 2 / 3], [.5, 5 / 6], [0, 1], [1, 1]] };
// Pip size per count: as big as fits between the corner indexes without any two pips touching.
const PIP_SIZE = { 2: 50, 3: 50, 4: 32, 5: 32, 6: 32, 7: 32, 8: 32, 9: 28, 10: 28 };
// Card backs: one design, venue colour + initials. Slot 52 is the default (Kip's "K"); venue backs follow it.
const BACKS = [
  { bg: '#6e1a26', line: '#a8343f', ink: '#e8c36a', txt: 'K' },  // default
  { bg: '#24525c', line: '#3f7883', ink: '#ece4cf', txt: 'SL' }, // Sal's Laundromat
  { bg: '#21492b', line: '#3a6c45', ink: '#f0c75e', txt: 'LT' }, // Lucky's Tavern
  { bg: '#4a1838', line: '#7a2e60', ink: '#e8c36a', txt: 'DB' }, // The Delta Belle
  { bg: '#1c2c63', line: '#34488f', ink: '#dfe5f0', txt: 'BR' }, // Boardwalk Royale
  { bg: '#151515', line: '#3a3220', ink: '#d9b25a', txt: 'M' },  // The Meridian
];
const BACK_OF = { backroom: 1, tavern: 2, river: 3, ac: 4, vegas: 5 }; // keyed by the table's room
export const backIndex = room => 52 + (BACK_OF[room] || 0);
export function drawAtlas() {
  const c = document.createElement('canvas'); c.width = CW * COLS; c.height = CH * ROWS;
  const g = c.getContext('2d'); g.textBaseline = 'alphabetic';
  for (let i = 0; i < 52 + BACKS.length; i++) {
    const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH;
    g.save(); g.translate(x + 3, y + 3); const w = CW - 6, h = CH - 6;
    if (i >= 52) back(g, w, h, BACKS[i - 52]); else face(g, i, w, h);
    g.restore();
  }
  return c;
}
function back(g, w, h, b) {
  g.fillStyle = b.bg; roundRect(g, 0, 0, w, h, 14); g.fill();
  g.save(); roundRect(g, 12, 12, w - 24, h - 24, 8); g.clip();
  g.strokeStyle = b.line; g.lineWidth = 2; for (let k = -h; k < w + h; k += 14) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + h, h); g.moveTo(k + h, 0); g.lineTo(k, h); g.stroke(); }
  g.restore();
  g.strokeStyle = b.ink; g.lineWidth = 4; roundRect(g, 12, 12, w - 24, h - 24, 8); g.stroke();
  const one = b.txt.length === 1;
  g.fillStyle = b.bg; g.beginPath(); g.ellipse(w / 2, h / 2, one ? 38 : 58, 48, 0, 0, 7); g.fill(); g.lineWidth = 3; g.stroke();
  g.fillStyle = b.ink; g.textAlign = 'center';
  if (b.txt === 'K') { g.font = 'bold 50px Georgia, serif'; g.fillText('K', w / 2, h / 2 + 18); }
  else { g.font = `900 ${one ? 52 : 42}px ${FONT}`; g.fillText(b.txt, w / 2, h / 2 + (one ? 18 : 15)); }
}
// Heavy rank text; "10" is squeezed so it takes the same width as one letter.
function rankText(g, t, x, y, px) {
  g.font = `900 ${px}px ${FONT}`; g.textAlign = 'center';
  if (t === '10') { g.save(); g.translate(x, y); g.scale(.7, 1); g.fillText(t, 0, 0); g.restore(); } else g.fillText(t, x, y);
}
function face(g, i, w, h) {
  const r = rank(i), s = suit(i), red = s === 1 || s === 2, ink = red ? '#c4242f' : '#151515';
  g.fillStyle = '#f8f4ea'; roundRect(g, 0, 0, w, h, 14); g.fill();
  g.strokeStyle = '#d8cfba'; g.lineWidth = 2; roundRect(g, 1, 1, w - 2, h - 2, 13); g.stroke();
  g.fillStyle = ink;
  // Corner index (top-left, and upside down bottom-right): big heavy rank over a solid suit, kept left of x = 46.
  const corner = () => { rankText(g, R[r], 25, 52, 46); pip(g, s, 25, 75, 30); };
  corner(); g.save(); g.translate(w, h); g.rotate(Math.PI); corner(); g.restore();
  if (r <= 8) { // pips, in the column between the two corner indexes
    const n = r + 2, sz = PIP_SIZE[n], L = 53, T = 16, PW = w - 2 * L - sz, PH = h - 2 * T - sz;
    for (const [px, py] of PIPS[n]) { const cx = L + sz / 2 + px * PW, cy = T + sz / 2 + py * PH;
      if (py > .5) { g.save(); g.translate(cx, cy); g.rotate(Math.PI); pip(g, s, 0, 0, sz); g.restore(); } else pip(g, s, cx, cy, sz); }
  } else if (r === 12) pip(g, s, w / 2, h / 2, 80);
  else { // court cards: framed panel with a big letter
    g.strokeStyle = ink; g.lineWidth = 3; roundRect(g, 48, 34, w - 96, h - 68, 8); g.stroke();
    g.fillStyle = red ? '#f6dede' : '#e4e4ea'; roundRect(g, 51, 37, w - 102, h - 74, 6); g.fill();
    g.fillStyle = ink; rankText(g, R[r], w / 2, h / 2 + 10, 70); pip(g, s, w / 2, h / 2 + 48, 40);
  }
}
// Suits as filled vector shapes (not font glyphs): thick, crisp, and the same on every system. Centred on (cx, cy), size = box.
function pip(g, s, cx, cy, size) {
  const k = size / 100; g.save(); g.translate(cx, cy); g.scale(k, k); g.beginPath();
  if (s === 1) { g.moveTo(0, -50); g.lineTo(38, 0); g.lineTo(0, 50); g.lineTo(-38, 0); g.closePath(); } // diamond
  else if (s === 2) { g.moveTo(0, 46); g.bezierCurveTo(-30, 20, -50, 2, -50, -20); g.bezierCurveTo(-50, -40, -36, -48, -24, -48); g.bezierCurveTo(-12, -48, -4, -42, 0, -32); g.bezierCurveTo(4, -42, 12, -48, 24, -48); g.bezierCurveTo(36, -48, 50, -40, 50, -20); g.bezierCurveTo(50, 2, 30, 20, 0, 46); g.closePath(); } // heart
  else if (s === 3) { g.moveTo(0, -50); g.bezierCurveTo(-26, -24, -50, -8, -50, 12); g.bezierCurveTo(-50, 28, -38, 36, -26, 36); g.bezierCurveTo(-16, 36, -8, 32, -4, 26); g.bezierCurveTo(-6, 38, -12, 46, -20, 50); g.lineTo(20, 50); g.bezierCurveTo(12, 46, 6, 38, 4, 26); g.bezierCurveTo(8, 32, 16, 36, 26, 36); g.bezierCurveTo(38, 36, 50, 28, 50, 12); g.bezierCurveTo(50, -8, 26, -24, 0, -50); g.closePath(); } // spade
  else { g.arc(0, -24, 22, 0, Math.PI * 2); g.moveTo(-2, 10); g.arc(-24, 10, 22, 0, Math.PI * 2); g.moveTo(46, 10); g.arc(24, 10, 22, 0, Math.PI * 2); g.moveTo(-8, 8); g.lineTo(8, 8); g.lineTo(12, 30); g.bezierCurveTo(14, 40, 18, 46, 22, 50); g.lineTo(-22, 50); g.bezierCurveTo(-18, 46, -14, 40, -12, 30); g.closePath(); } // club
  g.restore(); g.fill();
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
