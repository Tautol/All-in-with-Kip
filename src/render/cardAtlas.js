import * as THREE from 'three';
import { rank, suit } from '../poker/cards.js';
// Draws all 52 faces + 1 back into one canvas texture (one texture, one material for every card).
export const CW = 128, CH = 180, COLS = 14, ROWS = 4;
const R = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'], S = ['♣','♦','♥','♠'];
export function makeAtlas() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
  const g = c.getContext('2d');
  const sx = c.width / COLS, sy = c.height / ROWS; // cells are 146x256; card drawn inside
  for (let i = 0; i < 53; i++) {
    const x = (i % COLS) * sx, y = Math.floor(i / COLS) * sy;
    g.save(); g.translate(x + 4, y + 4); const w = sx - 8, hh = sy - 8;
    g.fillStyle = i === 52 ? '#7a1f2b' : '#f7f3ea';
    roundRect(g, 0, 0, w, hh, 14); g.fill();
    if (i === 52) {
      g.strokeStyle = '#e8c36a'; g.lineWidth = 4; roundRect(g, 10, 10, w - 20, hh - 20, 10); g.stroke();
      g.fillStyle = '#e8c36a'; g.font = 'bold 60px serif'; g.textAlign = 'center'; g.fillText('✦', w / 2, hh / 2 + 20);
    } else {
      const red = suit(i) === 1 || suit(i) === 2; g.fillStyle = red ? '#c4242f' : '#151515';
      g.font = 'bold 46px Georgia, serif'; g.textAlign = 'left'; g.fillText(R[rank(i)], 10, 50);
      g.font = '40px serif'; g.fillText(S[suit(i)], 12, 94);
      g.font = '110px serif'; g.textAlign = 'center'; g.fillText(S[suit(i)], w / 2, hh / 2 + 60);
    }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true;
  return t;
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
