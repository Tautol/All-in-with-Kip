import * as THREE from 'three';
import { rank, suit } from '../poker/cards.js';
// Draws all 52 faces + 1 back into one canvas texture (one texture, one material for every card).
export const CW = 180, CH = 253, COLS = 14, ROWS = 4; // cell matches the card's 0.64 x 0.9 shape (no stretching)
const R = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'], S = ['♣','♦','♥','♠'];
// Pip layouts for 2-10 as [x, y] in a 0..1 box (y > .5 drawn upside down).
const PIPS = { 2: [[.5, 0], [.5, 1]], 3: [[.5, 0], [.5, .5], [.5, 1]], 4: [[0, 0], [1, 0], [0, 1], [1, 1]], 5: [[0, 0], [1, 0], [.5, .5], [0, 1], [1, 1]],
  6: [[0, 0], [1, 0], [0, .5], [1, .5], [0, 1], [1, 1]], 7: [[0, 0], [1, 0], [.5, .25], [0, .5], [1, .5], [0, 1], [1, 1]],
  8: [[0, 0], [1, 0], [.5, .25], [0, .5], [1, .5], [.5, .75], [0, 1], [1, 1]], 9: [[0, 0], [1, 0], [0, 1 / 3], [1, 1 / 3], [.5, .5], [0, 2 / 3], [1, 2 / 3], [0, 1], [1, 1]],
  10: [[0, 0], [1, 0], [.5, 1 / 6], [0, 1 / 3], [1, 1 / 3], [0, 2 / 3], [1, 2 / 3], [.5, 5 / 6], [0, 1], [1, 1]] };
export function makeAtlas() {
  const c = document.createElement('canvas'); c.width = CW * COLS; c.height = CH * ROWS;
  const g = c.getContext('2d'); g.textBaseline = 'alphabetic';
  for (let i = 0; i < 53; i++) {
    const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH;
    g.save(); g.translate(x + 3, y + 3); const w = CW - 6, h = CH - 6;
    g.fillStyle = i === 52 ? '#6e1a26' : '#f8f4ea'; roundRect(g, 0, 0, w, h, 14); g.fill();
    if (i === 52) back(g, w, h); else face(g, i, w, h);
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true;
  return t;
}
function back(g, w, h) {
  g.save(); roundRect(g, 12, 12, w - 24, h - 24, 8); g.clip();
  g.strokeStyle = '#a8343f'; g.lineWidth = 2; for (let k = -h; k < w + h; k += 14) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + h, h); g.moveTo(k + h, 0); g.lineTo(k, h); g.stroke(); }
  g.restore();
  g.strokeStyle = '#e8c36a'; g.lineWidth = 4; roundRect(g, 12, 12, w - 24, h - 24, 8); g.stroke();
  g.fillStyle = '#6e1a26'; g.beginPath(); g.ellipse(w / 2, h / 2, 34, 44, 0, 0, 7); g.fill(); g.lineWidth = 3; g.stroke();
  g.fillStyle = '#e8c36a'; g.font = 'bold 50px Georgia, serif'; g.textAlign = 'center'; g.fillText('K', w / 2, h / 2 + 18);
}
function face(g, i, w, h) {
  const r = rank(i), s = S[suit(i)], red = suit(i) === 1 || suit(i) === 2, ink = red ? '#c4242f' : '#151515';
  g.strokeStyle = '#d8cfba'; g.lineWidth = 2; roundRect(g, 1, 1, w - 2, h - 2, 13); g.stroke();
  g.fillStyle = ink;
  const corner = () => { g.textAlign = 'center'; g.font = `bold ${r === 8 ? 34 : 40}px Georgia, serif`; g.fillText(R[r], 24, 42); g.font = '30px serif'; g.fillText(s, 24, 74); };
  corner(); g.save(); g.translate(w, h); g.rotate(Math.PI); corner(); g.restore();
  g.textAlign = 'center';
  if (r <= 8) { // pips
    const n = r + 2, L = 56, T = 34, W = w - 2 * L, H = h - 2 * T - 30; g.font = `${n > 8 ? 34 : 40}px serif`;
    for (const [px, py] of PIPS[n]) { g.save(); g.translate(L + px * W, T + 26 + py * H); if (py > .5) g.rotate(Math.PI); g.fillText(s, 0, 14); g.restore(); }
  } else if (r === 12) { g.font = '110px serif'; g.fillText(s, w / 2, h / 2 + 38); }
  else { // court cards: framed panel with a big letter
    g.strokeStyle = ink; g.lineWidth = 3; roundRect(g, 46, 38, w - 92, h - 76, 8); g.stroke();
    g.fillStyle = red ? '#f6dede' : '#e4e4ea'; roundRect(g, 49, 41, w - 98, h - 82, 6); g.fill();
    g.fillStyle = ink; g.font = 'bold 76px Georgia, serif'; g.fillText(R[r], w / 2, h / 2 + 8); g.font = '44px serif'; g.fillText(s, w / 2, h / 2 + 58);
  }
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// Geometry for card index i (52 = back) with UVs into the atlas.
const geoCache = new Map();
export function cardGeo(i) {
  if (geoCache.has(i)) return geoCache.get(i);
  const g = new THREE.PlaneGeometry(0.64, 0.9); g.rotateX(-Math.PI / 2);
  const u0 = (i % COLS) / COLS, v1 = 1 - Math.floor(i / COLS) / ROWS, du = 1 / COLS, dv = 1 / ROWS;
  const uv = g.attributes.uv; // order: TL, TR, BL, BR
  uv.setXY(0, u0, v1); uv.setXY(1, u0 + du, v1); uv.setXY(2, u0, v1 - dv); uv.setXY(3, u0 + du, v1 - dv);
  geoCache.set(i, g); return g;
}
