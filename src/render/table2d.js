// 2D poker table: plain HTML/CSS + SVG portraits, no WebGL. Same API as the old 3D TableView so main.js barely changes.
// Layout works in table units (a vertical oval); one scale factor maps units to pixels, so it fits narrow windows.
import { CHARS } from '../game/data.js';
import { drawAtlas, COLS, ROWS, backIndex } from './cardArt.js';
import { feltTexture, floorTexture, wallTexture } from './textures.js';
import { portraitURL, ART_STYLES } from './portraits.js';

// Seat anchors in table units (x right, z down). Index 0 is Dale; chips/cards for 0 use main.js's own fixed slots.
export const SEAT_POS = [[0, 3.0], [-2.75, 1.45], [-2.75, -1.55], [0, -3.72], [2.75, -1.55], [2.75, 1.45]];
const PORTRAIT = [[-1.45, 3.78], ...SEAT_POS.slice(1)]; // where each portrait sits (Dale's is beside his cards)
const LABEL = [[-.25, 3.62, 'r'], [-2.75, 2.05], [-2.75, -.95], [1.25, -3.72, 'r'], [2.75, -.95], [2.75, 2.05]];
const A = 2.25, B = 3.15;                    // felt half-axes
const W = 6.9, H = 8.7;                      // logical stage size
const CARD_W = .64, CARD_H = .9;
const ROOM = { backroom: 'backroom', tavern: 'tavern', freeroll: 'tavern', river: 'river', riverroom: 'river', ac: 'ac', acroom: 'ac', vegas: 'vegas', vegasroom: 'vegas' };
const hex = n => typeof n === 'number' ? '#' + n.toString(16).padStart(6, '0') : n;
const canvasURL = c => c.toDataURL('image/png');

export function artStyle() { try { return localStorage.getItem('kip-art-style') || 'paint'; } catch { return 'paint'; } }

class Card {
  constructor(el) { this.el = el; this.userData = {}; this._v = false; }
  get visible() { return this._v; } set visible(v) { this._v = v; this.el.style.display = v ? '' : 'none'; }
}

export class TableView {
  constructor(host) {
    this.host = host; host.classList.add('t2d');
    host.innerHTML = '<div class="t2d-wall"></div><div class="t2d-stage"><div class="t2d-rail"><div class="t2d-felt"><div class="t2d-line"></div></div></div><div class="t2d-cards"></div><div class="t2d-chips"></div><div class="t2d-seats"></div></div>';
    this.stage = host.querySelector('.t2d-stage'); this.felt = host.querySelector('.t2d-felt'); this.rail = host.querySelector('.t2d-rail');
    this.chipLayer = host.querySelector('.t2d-chips'); this.cardLayer = host.querySelector('.t2d-cards'); this.seatLayer = host.querySelector('.t2d-seats');
    this.felt.style.backgroundImage = `url(${canvasURL(feltTexture())})`;
    this.sprite = canvasURL(drawAtlas());
    this.style = artStyle(); this.room = null;
    this.cards = []; this.pool = [];
    for (let i = 0; i < 24; i++) { const el = document.createElement('div'); el.className = 't2d-card'; el.style.display = 'none'; el.style.backgroundImage = `url(${this.sprite})`; this.cardLayer.appendChild(el); this.pool.push(new Card(el)); }
    this.seats = PORTRAIT.map((_, i) => { const d = document.createElement('div'); d.className = 't2d-seat hidden'; d.innerHTML = '<i></i>'; this.seatLayer.appendChild(d); return { el: d, key: null }; });
    this.highlight = -1; this.dirty = false;
    this.r = { info: { render: { calls: 0, triangles: 0 }, programs: [] } }; // __perf compatibility
    addEventListener('resize', () => this.resize()); this.resize();
    const loop = t => { this.onFrame?.(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    this.styleSwitch();
  }
  // ---- layout ----
  resize() {
    const side = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--side')) || 0; // left column (history + implant) on wide screens
    const top = 64, bottom = 86, w = innerWidth - side, h = innerHeight - top - bottom;
    this.k = Math.min(w / W, h / H); this.ox = side + w / 2; this.oy = top + h / 2;
    const s = this.stage.style; s.left = this.ox + 'px'; s.top = this.oy + 'px'; s.setProperty('--k', this.k + 'px');
    const rail = this.rail.style; rail.width = (2 * A + .5) * this.k + 'px'; rail.height = (2 * B + .5) * this.k + 'px';
    this.seats.forEach((st, i) => { const [x, z] = PORTRAIT[i]; Object.assign(st.el.style, { left: x * this.k + 'px', top: z * this.k + 'px' }); });
    for (const c of this.cards) this.place(c, c.x, c.z, 0);
    const pot = document.getElementById('pot'), info = document.getElementById('board-info');
    if (pot) { pot.style.top = this.oy + .32 * this.k + 'px'; }
    if (info) { info.style.top = this.oy - .95 * this.k + 'px'; }
    this.onResize?.();
  }
  px(x, z) { return { x: this.ox + x * this.k, y: this.oy + z * this.k }; }
  seatScreen(i) { const [x, z, side] = LABEL[i]; const p = this.px(x, z); p.side = side; return p; }
  // Keep things off the rail: pull points that land outside a shrunken oval back inside.
  inside(x, z, m = .45) { const a = A - m, b = B - m * .9, r = Math.hypot(x / a, z / b); return r > 1 ? [x / r, z / r] : [x, z]; }
  // ---- theme ----
  setTheme(t, venueId) {
    const s = this.host.style; s.setProperty('--felt', hex(t.felt)); s.setProperty('--rail', hex(t.rail)); s.setProperty('--bg', hex(t.bg)); s.setProperty('--lamp', hex(t.light ?? 0xffe2b0));
    const room = ROOM[venueId] || 'default';
    this.back = backIndex(room); // each venue has its own card back
    if (room !== this.room) { this.room = room; s.setProperty('--floor', `url(${canvasURL(floorTexture(room))})`); s.setProperty('--wall', `url(${canvasURL(wallTexture(room))})`); }
  }
  // ---- seats ----
  setFigure(i, look, key) {
    const st = this.seats[i]; st.key = look ? key : null;
    st.el.classList.toggle('hidden', !look); if (!look) return;
    st.el.style.setProperty('--c', CHARS[key]?.color || '#888');
    st.el.querySelector('i').style.backgroundImage = this.bg(key, this.style);
  }
  setTurn(i) { if (i === this.highlight) return; this.highlight = i; this.seats.forEach((s, j) => s.el.classList.toggle('turn', j === i)); }
  // Painted art falls back to the ink drawing underneath (CSS layers) when a painting is missing.
  bg(key, style) { const u = portraitURL(key, CHARS, style); return style === 'paint' ? `url(${u}), url(${portraitURL(key, CHARS, 'ink')})` : `url(${u})`; }
  async portrait(key) {
    if (this.style !== 'paint') return portraitURL(key, CHARS, this.style);
    const u = portraitURL(key, CHARS, 'paint'); const ok = await new Promise(r => { const im = new Image(); im.onload = () => r(true); im.onerror = () => r(false); im.src = u; });
    return ok ? u : portraitURL(key, CHARS, 'ink');
  }
  // ---- cards ----
  clearCards() { for (const c of this.pool) c.visible = false; this.cards = []; }
  face(c, id, mat) {
    const i = id === 52 ? this.back ?? 52 : id, col = i % COLS, row = Math.floor(i / COLS);
    c.el.style.backgroundSize = `${COLS * 100}% ${ROWS * 100}%`; c.el.style.backgroundPosition = `${col / (COLS - 1) * 100}% ${row / (ROWS - 1) * 100}%`;
    c.el.classList.toggle('partner', mat === 'partner'); c.el.classList.toggle('peek', mat === 'peek');
  }
  place(c, x, z, ms = 260, delay = 0) {
    const [ix, iz] = c.board ? [x, z] : this.inside(x, z, .3 + CARD_H * c.scale / 2);
    c.el.style.transition = ms ? `transform ${ms}ms cubic-bezier(.2,.8,.3,1) ${delay}ms, opacity 160ms ${delay}ms` : 'none';
    c.el.style.transform = `translate(${ix * this.k}px, ${iz * this.k}px) translate(-50%,-50%) rotate(${c.rot}deg) scale(${c.scale})`;
  }
  card(id, face, x, z, opts = {}) {
    const c = this.pool.find(q => !q.visible); if (!c) return null;
    c.userData = {}; c.x = x; c.z = z; c.scale = opts.scale ?? 1; c.board = Math.abs(z + .05) < .01 && !opts.scale;
    c.rot = c.board ? 0 : (x > 0 ? 1 : -1) * (c.scale > 1 ? 0 : 4) * (Math.round(x * 10) % 2 ? 1 : -1);
    this.face(c, face ? id : 52, opts.mat);
    c.el.style.width = CARD_W * this.k + 'px'; c.el.style.height = CARD_H * this.k + 'px';
    c.el.style.transition = 'none'; c.el.style.opacity = '0'; c.el.style.transform = `translate(0px, ${-.5 * this.k}px) translate(-50%,-50%) scale(.6)`;
    c.visible = true; void c.el.offsetWidth; c.el.style.opacity = '1';
    this.place(c, x, z, 260, opts.delay ?? 0); this.cards.push(c); return c;
  }
  setCardFace(c, id, mat) { this.face(c, id, mat); c.el.classList.remove('flip'); void c.el.offsetWidth; c.el.classList.add('flip'); }
  // ---- chips ----
  setChips(piles) {
    const COL = ['#e8e4da', '#c23b3b', '#2f6fd6', '#2a9d4a', '#1b1b1b', '#8f3fd1', '#e0b12f'], VAL = [1, 5, 25, 100, 500, 2500, 10000];
    let html = '';
    piles.forEach((p, n) => {
      if (!p.amount) return;
      const pot = n === piles.length - 1; let x = 0, z = .62;
      if (!pot) { // main.js places bets at seat * .52; the 2D layout wants them nearer the middle, clear of the cards
        let best = 0, bd = 1e9; SEAT_POS.forEach(([sx, sz], i) => { const d = Math.hypot(p.x - sx * .52, p.z - (sz * .52 - (i ? 0 : .35))); if (d < bd) { bd = d; best = i; } });
        [x, z] = best === 0 ? [.75, 1.05] : [SEAT_POS[best][0] * .42, SEAT_POS[best][1] * .42];
      }
      let amt = p.amount, cols = [];
      for (let v = VAL.length - 1; v >= 0 && cols.length < 5; v--) { const c = Math.min(pot ? 10 : 7, Math.floor(amt / VAL[v])); amt -= c * VAL[v]; if (c) cols.push([COL[v], c]); }
      html += `<div class="t2d-pile${pot ? ' pot' : ''}" style="transform:translate(${x * this.k}px,${z * this.k}px) translate(-50%,-50%)">` + cols.map(([c, k]) => `<b style="--n:${k}">` + Array.from({ length: k }, (_, j) => `<s style="--c:${c};--j:${j}"></s>`).join('') + '</b>').join('') + '</div>';
    });
    this.chipLayer.innerHTML = html;
  }
  // ---- dev: flip between the three art styles ----
  styleSwitch() {
    const b = document.createElement('div'); b.id = 'art-switch';
    b.innerHTML = '<span>Art</span>' + Object.entries(ART_STYLES).map(([k, n]) => `<button class="small${k === this.style ? ' on' : ''}" data-s="${k}">${n}</button>`).join('');
    b.onclick = e => { const s = e.target.dataset?.s; if (!s) return; this.style = s; try { localStorage.setItem('kip-art-style', s); } catch {}
      b.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.s === s));
      this.seats.forEach(st => st.key && (st.el.querySelector('i').style.backgroundImage = this.bg(st.key, s)));
      document.body.dataset.art = s; this.onStyle?.(s); };
    document.body.dataset.art = this.style; document.body.appendChild(b);
  }
}
