import * as THREE from 'three';
import { drawAtlas, COLS, ROWS } from './cardArt.js';
export { CW, CH, COLS, ROWS } from './cardArt.js';
export function makeAtlas() { const t = new THREE.CanvasTexture(drawAtlas()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; return t; }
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
