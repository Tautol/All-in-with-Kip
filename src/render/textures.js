// Procedural textures (no downloads, drawn once at boot or on venue change). All are small canvases.
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
// Canvas-only (no three.js): the 2D table uses these canvases as CSS backgrounds; the 3D table wraps them itself.
let THREE = null; export const useThree = T => { THREE = T; };
const tex = (c, srgb = true, repeat = false) => {
  if (!THREE) return c;
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
// Seeded noise so every load looks the same.
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function grain(g, w, h, amt, n = w * h / 6) { for (let i = 0; i < n; i++) { const v = rnd(); g.fillStyle = v > .5 ? `rgba(255,255,255,${amt * v})` : `rgba(0,0,0,${amt * (1 - v)})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.5, 1 + rnd() * 1.5); } }

// Felt: near-white so the venue colour tints it. Grain, a betting line, and a baked spotlight pool.
export function feltTexture() {
  const S = 1024, [c, g] = canvas(S, S); seed = 7;
  g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); grain(g, S, S, .09, 260000);
  const r = g.createRadialGradient(S / 2, S / 2, S * .05, S / 2, S / 2, S * .52);
  r.addColorStop(0, 'rgba(255,250,235,0)'); r.addColorStop(.55, 'rgba(0,0,0,.08)'); r.addColorStop(1, 'rgba(0,0,0,.5)');
  g.fillStyle = r; g.fillRect(0, 0, S, S);
  g.strokeStyle = 'rgba(255,240,200,.28)'; g.lineWidth = 5; g.beginPath(); g.arc(S / 2, S / 2, S * .395, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 2; g.beginPath(); g.arc(S / 2, S / 2, S * .385, 0, Math.PI * 2); g.stroke();
  // Faint printed wordmark across the middle of the felt (the cap UV is a circle; the table squashes it into an oval).
  g.save(); g.translate(S / 2, S / 2); g.scale(.62, 1.1); g.fillStyle = 'rgba(255,240,200,.07)'; g.font = 'bold 62px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('♠  ♥  ♣  ♦', 0, -4); g.restore();
  return tex(c);
}
// Leather rail: dark grain with a faint stitch line along the tube.
export function leatherTexture() {
  const [c, g] = canvas(512, 64); seed = 11; g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 64); grain(g, 512, 64, .22, 9000);
  g.strokeStyle = 'rgba(255,235,200,.35)'; g.lineWidth = 1.5; g.setLineDash([6, 5]); for (const y of [14, 50]) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  const t = tex(c, true, true); t.repeat?.set(24, 1); return t;
}
export function woodTexture() {
  const [c, g] = canvas(512, 128); seed = 3; g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 70; i++) { const y = rnd() * 128; g.strokeStyle = `rgba(60,30,10,${.05 + rnd() * .18})`; g.lineWidth = .5 + rnd() * 2; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x * .02 + i) * 3); g.stroke(); }
  const t = tex(c, true, true); t.repeat?.set(10, 1); return t;
}

// Carpet / floor tile per venue. Drawn in the venue's palette (not tinted) and repeated.
const FLOORS = {
  backroom: { base: '#2a2c26', draw(g, S) { g.strokeStyle = '#1a1c18'; g.lineWidth = 4; for (let i = 0; i <= S; i += S / 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, S); g.moveTo(0, i); g.lineTo(S, i); g.stroke(); } grain(g, S, S, .18); } },
  tavern: { base: '#3a2414', draw(g, S) { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#33200f' : '#3f2816'; g.fillRect(0, i * S / 8, S, S / 8 - 2); } grain(g, S, S, .14); } },
  river: { base: '#4a1219', draw(g, S) { g.strokeStyle = '#c9963a55'; g.lineWidth = 3; for (const [x, y] of [[0, 0], [S / 2, S / 2], [S, 0], [0, S], [S, S]]) { g.beginPath(); g.arc(x, y, S * .22, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, S * .12, 0, 7); g.stroke(); } grain(g, S, S, .12); } },
  ac: { base: '#141c38', draw(g, S) { g.strokeStyle = '#d6b45a55'; g.lineWidth = 3; for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) { const x = k * S / 2 + S / 4, y = j * S / 2 + S / 4; for (let r = 30; r < S / 4; r += 26) { g.beginPath(); g.moveTo(x - r, y); g.lineTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.closePath(); g.stroke(); } } grain(g, S, S, .1); } },
  vegas: { base: '#16120c', draw(g, S) { g.strokeStyle = '#c9a24a66'; g.lineWidth = 2.5; for (let a = 0; a < 16; a++) { const t = a / 16 * Math.PI * 2; g.beginPath(); g.moveTo(S / 2, S / 2); g.lineTo(S / 2 + Math.cos(t) * S, S / 2 + Math.sin(t) * S); g.stroke(); } g.fillStyle = '#16120c'; g.beginPath(); g.arc(S / 2, S / 2, S * .14, 0, 7); g.fill(); g.strokeStyle = '#e0c06a88'; g.lineWidth = 4; g.stroke(); grain(g, S, S, .1); } },
  default: { base: '#1d1714', draw(g, S) { grain(g, S, S, .15); } },
};
export function floorTexture(style) {
  const f = FLOORS[style] || FLOORS.default, S = 512, [c, g] = canvas(S, S); seed = 5;
  g.fillStyle = f.base; g.fillRect(0, 0, S, S); f.draw(g, S); const t = tex(c, true, true); t.repeat?.set(9, 9); return t;
}

// Back wall strip (only the lower part is ever on screen): wainscot panels, a rail and lamp glows.
const WALLS = {
  backroom: { wall: '#2f3a2c', panel: '#252c22', trim: '#4b4f44', lamp: 'rgba(255,230,160,' },
  tavern: { wall: '#3b2616', panel: '#2c1a0e', trim: '#5a3a1e', lamp: 'rgba(255,90,60,' },
  river: { wall: '#3a1418', panel: '#2a1408', trim: '#8a6428', lamp: 'rgba(255,200,120,' },
  ac: { wall: '#1a2246', panel: '#11162e', trim: '#b8954a', lamp: 'rgba(170,210,255,' },
  vegas: { wall: '#1a1610', panel: '#0e0c08', trim: '#c9a24a', lamp: 'rgba(255,225,160,' },
  default: { wall: '#2a201a', panel: '#1d1612', trim: '#4a3424', lamp: 'rgba(255,210,150,' },
};
export function wallTexture(style) {
  const w = WALLS[style] || WALLS.default, W = 1024, H = 512, [c, g] = canvas(W, H); seed = 9;
  g.fillStyle = w.wall; g.fillRect(0, 0, W, H);
  if (style === 'ac' || style === 'vegas') { g.strokeStyle = w.trim + '44'; g.lineWidth = 2; for (let x = 0; x < W; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H * .55); g.stroke(); } }
  for (let x = 0; x < W; x += 256) { const r = g.createRadialGradient(x + 128, H * .22, 4, x + 128, H * .3, 170); r.addColorStop(0, w.lamp + '.75)'); r.addColorStop(.25, w.lamp + '.22)'); r.addColorStop(1, w.lamp + '0)'); g.fillStyle = r; g.fillRect(x, 0, 256, H * .6); g.fillStyle = w.lamp + '1)'; g.fillRect(x + 120, H * .2, 16, 10); }
  g.fillStyle = w.trim; g.fillRect(0, H * .56, W, 10);
  g.fillStyle = w.panel; g.fillRect(0, H * .58, W, H * .42);
  g.strokeStyle = w.trim; g.lineWidth = 3; for (let x = 0; x < W; x += 128) g.strokeRect(x + 14, H * .63, 100, H * .3);
  grain(g, W, H, .08, 30000);
  const sh = g.createLinearGradient(0, H * .7, 0, H); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.7)'); g.fillStyle = sh; g.fillRect(0, H * .7, W, H * .3);
  const t = tex(c, true, true); t.repeat?.set(5, 1); return t;
}

// Chip textures: white marks only; the shader mixes them over each chip's own colour.
export function chipTextures() {
  const [cs, gs] = canvas(256, 16); gs.fillStyle = '#000'; gs.fillRect(0, 0, 256, 16); gs.fillStyle = '#fff';
  for (let i = 0; i < 8; i++) gs.fillRect(i * 32 + 4, 0, 12, 16);
  const [ct, gt] = canvas(128, 128); gt.fillStyle = '#000'; gt.fillRect(0, 0, 128, 128); gt.translate(64, 64);
  gt.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { gt.save(); gt.rotate(i / 8 * Math.PI * 2); gt.fillRect(-7, -64, 14, 14); gt.restore(); }
  gt.strokeStyle = '#fff'; gt.lineWidth = 3; gt.beginPath(); gt.arc(0, 0, 36, 0, 7); gt.stroke(); gt.fillStyle = '#bbb'; gt.beginPath(); gt.arc(0, 0, 30, 0, 7); gt.fill();
  return [tex(cs, false), tex(ct, false)];
}
