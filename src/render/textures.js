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

// Casino carpets (one pattern + palette per venue), drawn on a 256-unit tile and scaled up to the canvas.
// Kept dark and low-contrast so the table stays the focus. The Back Room gets a worn, stained carpet instead.
const T = 256;
const around = (g, x, y, fn) => { for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) { g.save(); g.translate(x + dx, y + dy); fn(); g.restore(); } };
function paisley(g, r, col, inner) {
  g.fillStyle = col; g.beginPath(); g.moveTo(0, r);
  g.bezierCurveTo(r * 1.1, r, r * 1.1, -r * .4, r * .2, -r * .9);
  g.bezierCurveTo(-r * .1, -r * 1.2, r * .5, -r * 1.6, r * .7, -r * 1.25);
  g.bezierCurveTo(r * .2, -r * 1.9, -r * .7, -r * 1.2, -r * .7, -r * .2);
  g.bezierCurveTo(-r * 1.1, r * .5, -r * .5, r, 0, r); g.fill();
  g.fillStyle = inner; g.beginPath(); g.ellipse(0, r * .15, r * .38, r * .55, -.35, 0, Math.PI * 2); g.fill();
  g.fillStyle = col; g.beginPath(); g.arc(0, r * .25, r * .14, 0, Math.PI * 2); g.fill();
}
function rosette(g, r, col) {
  g.fillStyle = col;
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.ellipse(Math.cos(a) * r * .55, Math.sin(a) * r * .55, r * .35, r * .18, a, 0, Math.PI * 2); g.fill(); }
  g.beginPath(); g.arc(0, 0, r * .22, 0, Math.PI * 2); g.fill();
}
const CARPET = {
  // Lucky's: pub carpet. Diamond trellis with a four-petal flower in every diamond. Brick red + brass.
  tavern: { base: '#3a1d14', draw(g, c) {
    g.strokeStyle = '#6e5226'; g.lineWidth = 3;
    for (let k = -T; k <= T * 2; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + T, T); g.stroke(); g.beginPath(); g.moveTo(k, T); g.lineTo(k + T, 0); g.stroke(); }
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) around(g, i * 128 + 64, j * 128, () => {
      g.fillStyle = '#5a3218'; for (let q = 0; q < 4; q++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(0, -18, 11, 18, 0, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#4a2a1a'; g.beginPath(); g.arc(0, 0, 7, 0, Math.PI * 2); g.fill(); });
  } },
  // Riverboat: Victorian paisley with rosettes. Burgundy + old gold.
  river: { base: '#3a1018', draw(g, c) {
    for (const [x, y, rot] of [[64, 64, .5], [192, 192, -2.6]]) around(g, x, y, () => { g.rotate(rot); paisley(g, 30, '#6a4a22', c.base); });
    for (const [x, y] of [[192, 64], [64, 192]]) around(g, x, y, () => rosette(g, 22, '#4f1a24'));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) around(g, i * 64 + 32, j * 64 + 32, () => { g.fillStyle = '#7a5a2a'; g.beginPath(); g.arc(0, 0, 4, 0, Math.PI * 2); g.fill(); });
  } },
  // Atlantic City: art-deco scallop fans in staggered rows, ribbed like a shell. Navy + teal/plum.
  ac: { base: '#0f1a33', draw(g, c) {
    const R = 64;
    for (let row = 0; row < 4; row++) for (let col = 0; col < 2; col++) around(g, col * 128 + (row % 2 ? 64 : 0), row * 64 + R, () => {
      g.fillStyle = row % 2 ? '#4a2a4e' : '#2a4a5a'; g.beginPath(); g.arc(0, 0, R, Math.PI, 0); g.closePath(); g.fill();
      g.strokeStyle = c.base; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, R * .55, Math.PI, 0); g.stroke();
      for (let k = 1; k < 6; k++) { const a = Math.PI + k * Math.PI / 6; g.beginPath(); g.moveTo(Math.cos(a) * R * .55, Math.sin(a) * R * .55); g.lineTo(Math.cos(a) * R, Math.sin(a) * R); g.stroke(); }
      g.fillStyle = '#5a5a3a'; g.beginPath(); g.arc(0, 0, 4, 0, Math.PI * 2); g.fill(); });
  } },
  // Las Vegas: mid-century "atomic" starbursts and loose rings. Near-black + gold/violet.
  vegas: { base: '#111015', draw(g, c) {
    g.lineCap = 'round';
    const star = r => { g.strokeStyle = '#5a4824'; g.lineWidth = 2.5; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, l = k % 2 ? r * .55 : r; g.beginPath(); g.moveTo(Math.cos(a) * 4, Math.sin(a) * 4); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.stroke(); } };
    for (const [x, y, r] of [[48, 56, 26], [176, 40, 18], [120, 150, 30], [230, 200, 20], [40, 210, 16]]) around(g, x, y, () => star(r));
    g.strokeStyle = '#3a2c4a'; g.lineWidth = 3;
    for (const [x, y, r] of [[112, 52, 12], [200, 120, 14], [60, 130, 9], [170, 230, 11], [250, 80, 8]]) around(g, x, y, () => { g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); });
  } },
  // Back Room: worn brown-grey carpet. Faded ghost of an old pattern and blotchy stains (grime is added after).
  backroom: { base: '#2b2620', draw(g, c) {
    g.globalAlpha = .5; for (const [x, y] of [[64, 64], [192, 192]]) around(g, x, y, () => rosette(g, 26, '#3a3127')); g.globalAlpha = 1;
    for (let i = 0; i < 14; i++) {
      const x = rnd() * T, y = rnd() * T, r = 8 + rnd() * 30, dark = rnd() < .75, sy = .6 + rnd() * .6;
      around(g, x, y, () => { const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, dark ? 'rgba(15,12,8,.55)' : 'rgba(90,80,50,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.scale(1, sy); g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill(); });
    }
  } },
};
const carpet = (key, alpha, grit) => ({ base: CARPET[key].base, draw(g, S) {
  g.save(); g.scale(S / T, S / T); g.globalAlpha = alpha; CARPET[key].draw(g, CARPET[key]); g.restore(); g.globalAlpha = 1; grain(g, S, S, grit);
} });

// Carpet / floor tile per venue. Drawn in the venue's palette (not tinted) and repeated.
const FLOORS = {
  backroom: carpet('backroom', 1, .2),
  tavern: carpet('tavern', .7, .1),
  river: carpet('river', .7, .1),
  ac: carpet('ac', .7, .1),
  vegas: carpet('vegas', .75, .08),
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
