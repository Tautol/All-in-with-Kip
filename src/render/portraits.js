// Character portraits drawn as SVG in code. One character kit, three art styles:
//   ink   - flat colour fields, hard lamp-lit shadows, thin ink lines (noir, Kentucky Route Zero / Disco Elysium mood)
//   tarot - sepia card-art, soft shadows and paper grain (Cultist Simulator mood)
//   toon  - thick outlines, saturated colour, rim light (goofy, punchy)
// Pure string functions: no DOM needed, so the style board can be generated from the same code.
import { CAST, REG_LOOKS, regularLook } from './cast.js';

export const ART_STYLES = { paint: 'Painted', ink: 'Ink & Lamplight', tarot: 'Tarot Card', toon: 'Rubber Toon' };
const STYLE = {
  ink: { line: '#1a120c', lw: 2.2, shade: .58, sat: .85, warm: .08, rim: null, blur: 0, eyeHi: false },
  tarot: { line: '#3a2414', lw: 1.3, shade: .66, sat: .55, warm: .22, rim: null, blur: 2.2, eyeHi: false },
  toon: { line: '#0c0a0a', lw: 4.2, shade: .7, sat: 1.25, warm: 0, rim: true, blur: 0, eyeHi: true },
};

// ---------- colour helpers ----------
const hx = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const x = hx(a), y = hx(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
const mul = (a, f) => toHex(hx(a).map(v => v * f));
function grade(c, st) { // saturation + warm shift per style
  let [r, g, b] = hx(c); const l = .3 * r + .59 * g + .11 * b;
  [r, g, b] = [r, g, b].map(v => l + (v - l) * st.sat);
  return mix(toHex([r, g, b]), '#c8964f', st.warm);
}

// ---------- shape helpers ----------
let uid = 0;
function headPath(c) {
  const { cx, cy, w, h, jaw, chin } = c;
  return `M${cx},${cy - h} C${cx + w * .62},${cy - h} ${cx + w},${cy - h * .62} ${cx + w},${cy - h * .08}`
    + ` C${cx + w},${cy + h * .42} ${cx + w * jaw},${cy + h * .8} ${cx + w * chin},${cy + h} L${cx - w * chin},${cy + h}`
    + ` C${cx - w * jaw},${cy + h * .8} ${cx - w},${cy + h * .42} ${cx - w},${cy - h * .08} C${cx - w},${cy - h * .62} ${cx - w * .62},${cy - h} ${cx},${cy - h}Z`;
}
// A filled shape with a lamp-lit shadow crescent (light from the upper left) and an outline.
function lit(S, d, fill, { dx = 7, dy = 5, line = true, shadeF } = {}) {
  const id = 'c' + (++uid), base = grade(fill, S), sh = mul(base, shadeF ?? S.shade);
  let o = `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${d}" fill="${sh}"/>`;
  o += `<path d="${d}" fill="${base}" transform="translate(${-dx},${-dy})"${S.blur ? ' filter="url(#soft)"' : ''}/>`;
  if (S.rim) o += `<path d="${d}" fill="none" stroke="${mix(base, '#ffffff', .55)}" stroke-width="5" transform="translate(${dx * .55},${dy * .55})" opacity=".55"/>`;
  o += '</g>';
  if (line) o += `<path d="${d}" fill="none" stroke="${S.line}" stroke-width="${S.lw}" stroke-linejoin="round"/>`;
  return o;
}
const flat = (S, d, fill, extra = '') => `<path d="${d}" fill="${grade(fill, S)}" stroke="${S.line}" stroke-width="${S.lw * .8}" stroke-linejoin="round" ${extra}/>`;
const ink = (S, d, w = 1, extra = '') => `<path d="${d}" fill="none"${/\bstroke="/.test(extra) ? '' : ` stroke="${S.line}"`} stroke-width="${S.lw * w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;

// ---------- parts ----------
function body(S, c, p) {
  const { cx } = c, sw = p.shoulders ?? 74, top = c.cy + c.h + 18, col = p.clothes?.color || '#555', col2 = p.clothes?.color2 || '#ddd', t = p.clothes?.type || 'tee';
  const d = `M${cx - sw - 14},214 C${cx - sw - 12},${top + 26} ${cx - sw + 8},${top + 6} ${cx - 26},${top} L${cx + 26},${top} C${cx + sw - 8},${top + 6} ${cx + sw + 12},${top + 26} ${cx + sw + 14},214Z`;
  const neckW = c.w * (p.neckW ?? .42), neck = `M${cx - neckW},${c.cy + c.h * .5} L${cx - neckW - 2},${top + 8} Q${cx},${top + 18} ${cx + neckW + 2},${top + 8} L${cx + neckW},${c.cy + c.h * .5}Z`;
  let o = '';
  if (t === 'hoodie') o += lit(S, `M${cx - sw + 6},${top + 30} C${cx - sw},${top - 22} ${cx + sw},${top - 22} ${cx + sw - 6},${top + 30}Z`, mul(col, .8));
  if (t === 'trench') o += lit(S, `M${cx - 58},${top + 30} L${cx - 46},${top - 26} L${cx - 26},${top - 2} L${cx + 26},${top - 2} L${cx + 46},${top - 26} L${cx + 58},${top + 30}Z`, mul(col, .85));
  o += lit(S, neck, p.skin, { dx: 0, dy: -9, shadeF: .7 });
  if (t === 'dress' || t === 'tank') { // bare shoulders
    o += lit(S, d, p.skin);
    const nl = t === 'dress' ? `M${cx - sw + 8},214 C${cx - sw + 14},${top + 34} ${cx - 30},${top + 40} ${cx},${top + 52} C${cx + 30},${top + 40} ${cx + sw - 14},${top + 34} ${cx + sw - 8},214Z`
      : `M${cx - 42},214 L${cx - 36},${top + 14} L${cx - 26},${top + 14} Q${cx},${top + 44} ${cx + 26},${top + 14} L${cx + 36},${top + 14} L${cx + 42},214Z`;
    o += lit(S, nl, col);
    if (t === 'dress') o += ink(S, `M${cx - 34},${top + 36} L${cx - 40},${top + 6} M${cx + 34},${top + 36} L${cx + 40},${top + 6}`, .9, `stroke="${grade(col, S)}"`);
  } else {
    o += lit(S, d, col);
  }
  if (t === 'uniform') {
    o += flat(S, `M${cx - 26},${top} L${cx - 6},${top + 26} L${cx - 2},${top + 2}Z`, mul(col, 1.15)) + flat(S, `M${cx + 26},${top} L${cx + 6},${top + 26} L${cx + 2},${top + 2}Z`, mul(col, 1.15));
    o += `<rect x="${cx + 18}" y="${top + 26}" width="40" height="16" rx="3" fill="${grade('#eeeae0', S)}" stroke="${S.line}" stroke-width="${S.lw * .6}"/><text x="${cx + 38}" y="${top + 38}" font-family="Georgia,serif" font-size="11" font-weight="bold" text-anchor="middle" fill="#a3242a">${p.patch || 'DALE'}</text>`;
    o += ink(S, `M${cx},${top + 26} L${cx},214`, .7) + ink(S, `M${cx - 50},${top + 34} l20,0 l0,14 l-20,0Z`, .7) + `<rect x="${cx - 46}" y="${top + 24}" width="3" height="12" fill="${grade('#c23b3b', S)}"/><rect x="${cx - 40}" y="${top + 26}" width="3" height="10" fill="${grade('#2f6fd6', S)}"/>`;
  }
  if (t === 'suit' || t === 'tux') {
    o += flat(S, `M${cx - 24},${top} L${cx},${top + 54} L${cx + 24},${top}Z`, col2);
    o += lit(S, `M${cx - 26},${top} L${cx - 4},${top + 58} L${cx - 22},214 L${cx - 40},214 L${cx - 40},${top + 6}Z`, mul(col, .9), { dx: 3, dy: 2 });
    o += lit(S, `M${cx + 26},${top} L${cx + 4},${top + 58} L${cx + 22},214 L${cx + 40},214 L${cx + 40},${top + 6}Z`, mul(col, .9), { dx: 3, dy: 2 });
    if (p.tie === 'bow') o += flat(S, `M${cx},${top + 8} L${cx - 14},${top + 1} L${cx - 14},${top + 16}Z M${cx},${top + 8} L${cx + 14},${top + 1} L${cx + 14},${top + 16}Z`, p.tieColor || '#111');
    else if (p.tie === 'bolo') o += ink(S, `M${cx - 6},${top + 2} L${cx - 2},${top + 40} M${cx + 6},${top + 2} L${cx + 2},${top + 40}`, .7) + `<circle cx="${cx}" cy="${top + 14}" r="6" fill="${grade('#d8b04a', S)}" stroke="${S.line}" stroke-width="${S.lw * .6}"/>`;
    else if (p.tie) o += flat(S, `M${cx - 5},${top + 2} L${cx + 5},${top + 2} L${cx + 7},${top + 40} L${cx},${top + 50} L${cx - 7},${top + 40}Z`, p.tieColor || '#7a1f1f');
  }
  if (t === 'polo' || t === 'tee' || t === 'striped' || t === 'hoodie' || t === 'turtle' || t === 'cardigan') {
    if (t === 'striped') { const id = 'st' + (++uid); o += `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})" opacity=".85">` + [0, 1, 2, 3, 4].map(i => `<rect x="0" y="${top + 8 + i * 14}" width="200" height="6" fill="${grade(col2, S)}"/>`).join('') + '</g>' + ink(S, d); }
    if (t === 'polo') o += flat(S, `M${cx - 24},${top - 4} L${cx - 34},${top + 16} L${cx - 4},${top + 14}Z M${cx + 24},${top - 4} L${cx + 34},${top + 16} L${cx + 4},${top + 14}Z`, mul(col, 1.08)) + ink(S, `M${cx},${top + 14} L${cx},${top + 34}`, .7);
    if (t === 'tee' || t === 'striped') o += ink(S, `M${cx - 24},${top + 2} Q${cx},${top + 20} ${cx + 24},${top + 2}`, .9);
    if (t === 'hoodie') o += ink(S, `M${cx - 12},${top + 12} l-3,30 M${cx + 12},${top + 12} l3,30`, .8, `stroke="${grade(col2, S)}"`);
    if (t === 'turtle') o += lit(S, `M${cx - c.w * .5},${top - 14} L${cx + c.w * .5},${top - 14} L${cx + c.w * .55},${top + 10} Q${cx},${top + 16} ${cx - c.w * .55},${top + 10}Z`, mul(col, 1.05));
    if (t === 'cardigan') o += flat(S, `M${cx - 22},${top} L${cx},${top + 44} L${cx + 22},${top}Z`, col2) + ink(S, `M${cx - 22},${top} L${cx - 2},${top + 46} L${cx - 2},214 M${cx + 22},${top} L${cx + 2},${top + 46}`, .8) + [0, 1].map(i => `<circle cx="${cx - 6}" cy="${top + 60 + i * 14}" r="2.4" fill="${S.line}"/>`).join('');
  }
  if (t === 'trench') o += flat(S, `M${cx - 26},${top - 2} L${cx - 8},${top + 40} L${cx + 8},${top + 40} L${cx + 26},${top - 2}Z`, col2) + ink(S, `M${cx - 26},${top - 2} L${cx - 14},${top + 60} M${cx + 26},${top - 2} L${cx + 14},${top + 60}`, .8);
  if (t === 'overalls') o += flat(S, `M${cx - 30},214 L${cx - 30},${top + 40} L${cx + 30},${top + 40} L${cx + 30},214Z`, col2) + ink(S, `M${cx - 26},${top + 40} L${cx - 38},${top + 4} M${cx + 26},${top + 40} L${cx + 38},${top + 4}`, 2.2, `stroke="${grade(col2, S)}"`);
  return o;
}

function hairPaths(c, style) {
  const { cx, cy, w, h } = c, L = cx - w, R = cx + w, T = cy - h;
  switch (style) {
    case 'bald': return {};
    case 'buzz': return { front: `M${L - 1},${cy - h * .08} C${L - 2},${T - 4} ${R + 2},${T - 4} ${R + 1},${cy - h * .08} C${R - 4},${cy - h * .5} ${L + 4},${cy - h * .5} ${L - 1},${cy - h * .08}Z`, thin: true };
    case 'short': return { front: `M${L - 3},${cy} C${L - 6},${T - 10} ${R + 6},${T - 10} ${R + 3},${cy} C${R - 2},${cy - h * .46} ${cx + w * .2},${cy - h * .62} ${cx - w * .1},${cy - h * .56} C${cx - w * .5},${cy - h * .5} ${L + 3},${cy - h * .4} ${L - 3},${cy}Z` };
    case 'messy': return { front: `M${L - 6},${cy + 4} l-6,-14 l8,4 l-4,-16 l9,6 C${L},${T - 8} ${R},${T - 8} ${R + 2},${cy - 22} l9,-6 l-4,16 l8,-4 l-6,14 C${R - 6},${cy - h * .4} ${cx + 8},${cy - h * .5} ${cx - 4},${cy - h * .38} l-6,8 l-2,-10 C${L + 10},${cy - h * .4} ${L},${cy - h * .2} ${L - 6},${cy + 4}Z` };
    case 'slick': return { front: `M${L - 2},${cy - h * .02} C${L - 6},${T - 12} ${R + 6},${T - 12} ${R + 2},${cy - h * .02} C${R - 4},${cy - h * .58} ${cx},${cy - h * .78} ${L - 2},${cy - h * .02}Z`, shine: true };
    case 'combover': return { front: `M${L + 2},${cy - h * .25} C${L + 4},${T + 2} ${cx},${T - 4} ${R - 2},${cy - h * .45} M${L + 1},${cy - h * .12} C${L + 8},${T + 10} ${cx + 6},${T + 2} ${R},${cy - h * .3} M${L + 4},${cy - h * .38} C${L + 10},${T - 4} ${cx - 4},${T - 8} ${R - 8},${cy - h * .62}`, stroke: true };
    case 'swoop': return { front: `M${L - 3},${cy + 2} C${L - 8},${T - 14} ${R + 10},${T - 18} ${R + 4},${cy - h * .2} C${R - 10},${cy - h * .68} ${cx - w * .3},${cy - h * .56} ${L + w * .1},${cy - h * .3} C${L + 2},${cy - h * .2} ${L},${cy - h * .1} ${L - 3},${cy + 2}Z` };
    case 'spiky': return { front: `M${L - 2},${cy - 2} L${L - 6},${T + 6} L${L + w * .2},${T - 4} L${L + w * .35},${T - 18} L${cx - w * .1},${T - 6} L${cx + w * .15},${T - 22} L${cx + w * .4},${T - 6} L${R - w * .15},${T - 16} L${R + 2},${T + 4} L${R + 4},${cy - 2} C${R - 6},${cy - h * .5} ${L + 6},${cy - h * .5} ${L - 2},${cy - 2}Z` };
    case 'bun': return { back: `M${cx - 22},${T + 2} a22,20 0 1,1 44,0 a22,20 0 1,1 -44,0Z`, front: `M${L - 2},${cy + 4} C${L - 6},${T - 8} ${R + 6},${T - 8} ${R + 2},${cy + 4} C${R - 4},${cy - h * .58} ${L + 4},${cy - h * .58} ${L - 2},${cy + 4}Z` };
    case 'bob': return { back: `M${L - 10},${cy + h * .55} C${L - 18},${T - 18} ${R + 18},${T - 18} ${R + 10},${cy + h * .55}Z`, front: `M${L - 8},${cy + h * .4} C${L - 12},${T - 10} ${R + 12},${T - 10} ${R + 8},${cy + h * .4} L${R - 4},${cy - h * .2} C${cx + w * .3},${cy - h * .58} ${cx - w * .4},${cy - h * .58} ${L + 4},${cy - h * .2}Z` };
    case 'long': return { back: `M${L - 12},${cy + h * 1.4} C${L - 22},${T - 18} ${R + 22},${T - 18} ${R + 12},${cy + h * 1.4}Z`, front: `M${L - 6},${cy + h * .6} C${L - 10},${T - 10} ${R + 10},${T - 10} ${R + 6},${cy + h * .6} L${R - 2},${cy - h * .1} C${cx + w * .5},${cy - h * .55} ${cx - w * .1},${cy - h * .65} ${L + 2},${cy - h * .1}Z` };
    case 'updo': return { back: `M${cx - 30},${T + 6} C${cx - 36},${T - 40} ${cx + 36},${T - 40} ${cx + 30},${T + 6}Z`, front: `M${L - 2},${cy} C${L - 6},${T - 12} ${R + 6},${T - 12} ${R + 2},${cy} C${R - 6},${cy - h * .62} ${L + 6},${cy - h * .62} ${L - 2},${cy}Z` };
    case 'curly': { // big curls: a ring of circles
      let back = ''; for (let i = 0; i <= 12; i++) { const a = Math.PI * (1.05 + i / 12 * .9) - Math.PI * .02, r = 17; const x = cx + Math.cos(a) * (w + 6), y = cy - h * .1 + Math.sin(a) * (h + 8); back += `M${x - r},${y} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0Z`; }
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = cx + s * (w + 10 - i * 2), y = cy + 8 + i * 18, r = 15 - i * 2; back += `M${x - r},${y} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0Z`; }
      return { back, front: `M${L - 2},${cy - 4} C${L - 4},${T - 6} ${R + 4},${T - 6} ${R + 2},${cy - 4} C${R - 10},${cy - h * .46} ${cx + 10},${cy - h * .3} ${cx},${cy - h * .5} C${cx - 10},${cy - h * .3} ${L + 10},${cy - h * .46} ${L - 2},${cy - 4}Z` };
    }
    case 'mullet': return { back: `M${L - 6},${cy + h * 1.1} C${L - 14},${T - 10} ${R + 14},${T - 10} ${R + 6},${cy + h * 1.1}Z`, front: `M${L - 3},${cy} C${L - 6},${T - 10} ${R + 6},${T - 10} ${R + 3},${cy} C${R - 2},${cy - h * .5} ${L + 2},${cy - h * .5} ${L - 3},${cy}Z` };
    case 'wisps': return { front: `M${L - 2},${cy - h * .1} c-6,-10 -2,-22 8,-26 M${R + 2},${cy - h * .1} c6,-10 2,-22 -8,-26 M${cx - 6},${T + 2} c-4,-12 6,-18 4,-26`, stroke: true };
    default: return {};
  }
}
function hair(S, c, p, layer) {
  const hp = hairPaths(c, p.hair || 'short'); const col = p.hairColor || '#2a2018';
  const d = hp[layer]; if (!d) return '';
  if (hp.stroke) return layer === 'front' ? ink(S, d, 1.5, `stroke="${grade(col, S)}"`) : '';
  let o = lit(S, d, col, { dx: 5, dy: 6 });
  if (hp.shine && layer === 'front') o += ink(S, `M${c.cx - c.w * .6},${c.cy - c.h * .55} Q${c.cx},${c.cy - c.h * 1.02} ${c.cx + c.w * .5},${c.cy - c.h * .7}`, .6, `stroke="${mix(grade(col, S), '#fff', .45)}"`);
  return o;
}

function eyes(S, c, p) {
  const { cx, cy, w, h } = c, ex = w * (p.eyeSpread ?? .4), ey = cy + h * (p.eyeY ?? .02), t = p.eyes || 'normal', iris = grade(p.iris || '#4a3324', S);
  let o = '';
  for (const s of [-1, 1]) {
    const x = cx + s * ex, y = ey;
    if (t === 'alien') { o += `<ellipse cx="${x}" cy="${y}" rx="15" ry="20" transform="rotate(${s * -18} ${x} ${y})" fill="#0b0b12" stroke="${S.line}" stroke-width="${S.lw * .7}"/><ellipse cx="${x - 5}" cy="${y - 8}" rx="5" ry="6" fill="#fff" opacity=".9"/><circle cx="${x + 5}" cy="${y + 6}" r="2.2" fill="#fff" opacity=".6"/>`; continue; }
    if (t === 'shades' || t === 'mirror') continue;
    if (t === 'beady') { o += `<circle cx="${x}" cy="${y}" r="3.2" fill="${S.line}"/>`; if (S.eyeHi) o += `<circle cx="${x - 1}" cy="${y - 1}" r="1" fill="#fff"/>`; continue; }
    if (t === 'narrow') { o += ink(S, `M${x - 10},${y} Q${x},${y - 4} ${x + 10},${y}`, 1.1) + `<circle cx="${x + s}" cy="${y + .5}" r="2.6" fill="${S.line}"/>`; continue; }
    if (t === 'closed') { o += ink(S, `M${x - 9},${y - 1} Q${x},${y + 5} ${x + 9},${y - 1}`, 1.1); continue; }
    const big = t === 'wide' ? 1.25 : 1, rx = 10 * big * (p.eyeSize ?? 1), ry = (t === 'wide' ? 8 : 6) * big * (p.eyeSize ?? 1);
    const white = t === 'tired' && p.bloodshot ? '#f1d2c8' : '#f4efe6';
    o += `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${grade(white, S)}"/>`;
    if (p.bloodshot) o += ink(S, `M${x - rx + 1},${y} l5,-1 l2,2 M${x + rx - 1},${y + 1} l-5,-1 l-2,2`, .35, 'stroke="#c43a3a"');
    const look = p.look ?? 0, ir = t === 'tired' ? 3.6 : t === 'wide' ? 3.4 : 4.4;
    o += `<circle cx="${x + look}" cy="${y + (t === 'tired' ? 1.5 : 0)}" r="${ir}" fill="${iris}"/><circle cx="${x + look}" cy="${y + (t === 'tired' ? 1.5 : 0)}" r="${ir * .5}" fill="#0a0806"/>`;
    if (S.eyeHi) o += `<circle cx="${x + look - 1.4}" cy="${y - 1.6}" r="1.3" fill="#fff"/>`;
    // eyelids: tired and sultry eyes get heavy upper lids in skin shadow
    const lid = t === 'tired' ? .42 : t === 'sultry' ? .5 : t === 'smug' ? .4 : 0;
    if (lid) { const ly = y - ry + ry * 2 * lid; o += `<path d="M${x - rx - 1},${y} C${x - rx},${y - ry - 2} ${x + rx},${y - ry - 2} ${x + rx + 1},${y} L${x + rx + 1},${ly} Q${x},${ly + 1.5} ${x - rx - 1},${ly}Z" fill="${mul(grade(p.skin, S), t === 'sultry' ? .75 : .82)}"/>`; o += ink(S, `M${x - rx - 1},${ly} Q${x},${ly + 1.5} ${x + rx + 1},${ly}`, .8); }
    else o += ink(S, `M${x - rx},${y} C${x - rx + 2},${y - ry - 1} ${x + rx - 2},${y - ry - 1} ${x + rx},${y}`, .8);
    if (t === 'sultry' || p.lashes) o += ink(S, `M${x + s * rx},${y - 1} l${s * 5},-4 M${x + s * (rx - 4)},${y - ry + 1} l${s * 3},-5`, .7);
    if (p.bags) o += ink(S, `M${x - rx + 2},${y + ry + 3} Q${x},${y + ry + 8} ${x + rx - 2},${y + ry + 3}`, .55, `stroke="${mul(grade(p.skin, S), .62)}"`)  + `<path d="M${x - rx + 1},${y + 2} Q${x},${y + ry + 9} ${x + rx - 1},${y + 2} Q${x},${y + ry + 4} ${x - rx + 1},${y + 2}Z" fill="${mul(grade(p.skin, S), .8)}" opacity=".6"/>`;
  }
  // brows
  const ba = p.brow ?? 0, bt = p.browT ?? 1.4, bc = grade(p.browColor || p.hairColor || '#2a2018', S);
  if (t !== 'alien' && !p.noBrows) for (const s of [-1, 1]) { const x = cx + s * ex, y = ey - 13 - (p.browY ?? 0); o += `<path d="M${x - s * 11},${y + ba * 7} Q${x},${y - 3 + ba * 1.5} ${x + s * 11},${y - ba * 3}" fill="none" stroke="${bc}" stroke-width="${3.2 * bt}" stroke-linecap="round"/>`; }
  if (t === 'shades' || t === 'mirror') {
    const g = t === 'mirror' ? `<linearGradient id="mg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd0ff"/><stop offset=".5" stop-color="#2a3a5a"/><stop offset="1" stop-color="#d0a060"/></linearGradient>` : '';
    const f = t === 'mirror' ? 'url(#mg)' : '#0d0d10';
    o += g + `<path d="M${cx - ex - 15},${ey - 8} L${cx - 4},${ey - 8} L${cx - 6},${ey + 7} Q${cx - ex},${ey + 12} ${cx - ex - 13},${ey + 4}Z M${cx + ex + 15},${ey - 8} L${cx + 4},${ey - 8} L${cx + 6},${ey + 7} Q${cx + ex},${ey + 12} ${cx + ex + 13},${ey + 4}Z" fill="${f}" stroke="${S.line}" stroke-width="${S.lw * .8}"/>`;
    o += ink(S, `M${cx - 4},${ey - 6} L${cx + 4},${ey - 6} M${cx - ex - 15},${ey - 7} L${cx - w},${ey - 9} M${cx + ex + 15},${ey - 7} L${cx + w},${ey - 9}`, .9) + `<path d="M${cx - ex - 8},${ey - 5} l6,0 l-8,9Z" fill="#fff" opacity=".35"/>`;
  }
  return o;
}
function nose(S, c, p) {
  const { cx, cy, h } = c, y = cy + h * .32, t = p.nose || 'small', sk = grade(p.skin, S), sh = mul(sk, S.shade + .12);
  if (t === 'none') return '';
  if (t === 'alien') return `<circle cx="${cx - 3}" cy="${y}" r="1.4" fill="${S.line}"/><circle cx="${cx + 3}" cy="${y}" r="1.4" fill="${S.line}"/>`;
  if (t === 'big' || t === 'red') return `<path d="M${cx - 3},${y - 22} Q${cx - 6},${y - 6} ${cx - 12},${y + 2} Q${cx},${y + 10} ${cx + 12},${y + 2} Q${cx + 8},${y - 6} ${cx + 4},${y - 22}" fill="${t === 'red' ? grade('#d0584a', S) : sh}" stroke="${S.line}" stroke-width="${S.lw * .7}" stroke-linejoin="round"/>`;
  if (t === 'long') return ink(S, `M${cx - 1},${y - 24} L${cx + 7},${y + 2} Q${cx + 2},${y + 6} ${cx - 5},${y + 3}`, .85);
  if (t === 'hook') return ink(S, `M${cx},${y - 24} Q${cx + 12},${y - 10} ${cx + 8},${y + 3} Q${cx + 2},${y + 7} ${cx - 4},${y + 2}`, .9);
  if (t === 'button') return `<ellipse cx="${cx}" cy="${y}" rx="6" ry="4.5" fill="${sh}"/>` + ink(S, `M${cx - 5},${y + 2} Q${cx},${y + 5} ${cx + 5},${y + 2}`, .6);
  return ink(S, `M${cx + 1},${y - 16} Q${cx + 6},${y - 2} ${cx + 4},${y + 2} Q${cx},${y + 5} ${cx - 5},${y + 1}`, .8);
}
function mouth(S, c, p) {
  const { cx, cy, h } = c, y = cy + h * .6 + (p.mouthY ?? 0), t = p.mouth || 'flat', mw = p.mouthW ?? 13, lip = grade(p.lips || mul(p.skin, .7), S);
  switch (t) {
    case 'frown': return ink(S, `M${cx - mw},${y + 3} Q${cx},${y - 4} ${cx + mw},${y + 3}`, .9);
    case 'smirk': return ink(S, `M${cx - mw},${y + 1} Q${cx},${y + 3} ${cx + mw},${y - 4}`, .9);
    case 'grin': return `<path d="M${cx - mw - 3},${y - 2} Q${cx},${y + 16} ${cx + mw + 3},${y - 2}Z" fill="#fff" stroke="${S.line}" stroke-width="${S.lw * .8}" stroke-linejoin="round"/>` + ink(S, `M${cx - mw},${y + 2} L${cx + mw},${y + 2}`, .4);
    case 'gold': return `<path d="M${cx - mw - 3},${y - 2} Q${cx},${y + 16} ${cx + mw + 3},${y - 2}Z" fill="#fff" stroke="${S.line}" stroke-width="${S.lw * .8}"/><rect x="${cx + 2}" y="${y - 1}" width="5" height="6" fill="${grade('#e0b84a', S)}"/>`;
    case 'open': return `<ellipse cx="${cx}" cy="${y + 2}" rx="${mw * .55}" ry="7" fill="#3a1414" stroke="${S.line}" stroke-width="${S.lw * .8}"/>`;
    case 'pout': return `<path d="M${cx - mw},${y} Q${cx - 5},${y - 6} ${cx},${y - 3} Q${cx + 5},${y - 6} ${cx + mw},${y} Q${cx},${y + 9} ${cx - mw},${y}Z" fill="${lip}" stroke="${S.line}" stroke-width="${S.lw * .6}"/>` + ink(S, `M${cx - mw + 2},${y} Q${cx},${y + 2} ${cx + mw - 2},${y}`, .5);
    case 'tiny': return `<circle cx="${cx}" cy="${y}" r="2.2" fill="${S.line}"/>`;
    case 'wobble': return ink(S, `M${cx - mw},${y + 1} q${mw / 2},-4 ${mw},0 q${mw / 2},4 ${mw},0`, .85);
    case 'smile': return ink(S, `M${cx - mw},${y - 2} Q${cx},${y + 8} ${cx + mw},${y - 2}`, .9);
    case 'cig': return ink(S, `M${cx - mw},${y} L${cx + mw},${y}`, .9);
    default: return ink(S, `M${cx - mw},${y} Q${cx},${y + 1.5} ${cx + mw},${y - 1}`, .9);
  }
}
function facial(S, c, p) {
  const { cx, cy, w, h } = c, f = p.facial || [], col = grade(p.beardColor || p.hairColor || '#2a2018', S); let o = '';
  const my = cy + h * .6;
  if (f.includes('stubble')) { const id = 'sb' + (++uid); o += `<clipPath id="${id}"><path d="${headPath(c)}"/></clipPath><g clip-path="url(#${id})" opacity=".16"><path d="M${cx - w},${cy + h * .3} Q${cx - w * .3},${cy + h * .42} ${cx - w * .3},${cy + h * .5} Q${cx},${cy + h * .4} ${cx + w * .3},${cy + h * .5} Q${cx + w * .3},${cy + h * .42} ${cx + w},${cy + h * .3} L${cx + w},${cy + h * 1.2} L${cx - w},${cy + h * 1.2}Z" fill="${col}"/></g>`; }
  if (f.includes('beard')) o += lit(S, `M${cx - w + 2},${cy + h * .1} C${cx - w},${cy + h * 1.1} ${cx - 10},${cy + h * 1.35} ${cx},${cy + h * 1.35} C${cx + 10},${cy + h * 1.35} ${cx + w},${cy + h * 1.1} ${cx + w - 2},${cy + h * .1} C${cx + w * .6},${my + 6} ${cx + 14},${my - 8} ${cx},${my - 6} C${cx - 14},${my - 8} ${cx - w * .6},${my + 6} ${cx - w + 2},${cy + h * .1}Z`, p.beardColor || p.hairColor, { dx: 4, dy: 4 }) + mouth(S, c, p);
  if (f.includes('goatee')) o += lit(S, `M${cx - 9},${my + 7} Q${cx},${my + 26} ${cx + 9},${my + 7} Q${cx},${my + 11} ${cx - 9},${my + 7}Z`, p.beardColor || p.hairColor, { dx: 2, dy: 2 });
  if (f.includes('mustache')) o += lit(S, `M${cx},${my - 9} C${cx - 8},${my - 13} ${cx - 20},${my - 9} ${cx - 20},${my - 1} C${cx - 12},${my - 4} ${cx - 6},${my - 4} ${cx},${my - 4} C${cx + 6},${my - 4} ${cx + 12},${my - 4} ${cx + 20},${my - 1} C${cx + 20},${my - 9} ${cx + 8},${my - 13} ${cx},${my - 9}Z`, p.beardColor || p.hairColor, { dx: 2, dy: 2 });
  if (f.includes('handlebar')) o += lit(S, `M${cx},${my - 9} C${cx - 10},${my - 14} ${cx - 22},${my - 6} ${cx - 26},${my - 14} C${cx - 30},${my - 2} ${cx - 14},${my - 2} ${cx},${my - 5} C${cx + 14},${my - 2} ${cx + 30},${my - 2} ${cx + 26},${my - 14} C${cx + 22},${my - 6} ${cx + 10},${my - 14} ${cx},${my - 9}Z`, p.beardColor || p.hairColor, { dx: 2, dy: 2 });
  if (f.includes('walrus')) o += lit(S, `M${cx},${my - 11} C${cx - 14},${my - 15} ${cx - 26},${my - 8} ${cx - 24},${my + 8} C${cx - 14},${my} ${cx - 6},${my + 2} ${cx},${my} C${cx + 6},${my + 2} ${cx + 14},${my} ${cx + 24},${my + 8} C${cx + 26},${my - 8} ${cx + 14},${my - 15} ${cx},${my - 11}Z`, p.beardColor || p.hairColor, { dx: 2, dy: 2 });
  return o;
}
function extras(S, c, p, layer) {
  const { cx, cy, w, h } = c, x = p.extras || [], ex = w * (p.eyeSpread ?? .4), ey = cy + h * (p.eyeY ?? .02); let o = '';
  const has = k => x.includes(k);
  if (layer === 'back') {
    if (has('antennae')) for (const s of [-1, 1]) o += ink(S, `M${cx + s * 14},${cy - h + 4} Q${cx + s * 26},${cy - h - 26} ${cx + s * 34},${cy - h - 30}`, 1.2) + `<circle cx="${cx + s * 34}" cy="${cy - h - 30}" r="6" fill="${grade('#ffe36e', S)}" stroke="${S.line}" stroke-width="${S.lw * .7}"/>`;
    if (has('mop')) { // mop resting on the right shoulder, head up behind it
      const hx = cx + 66, hy = 46;
      o += `<path d="M${cx + 22},214 L${hx},${hy}" stroke="${S.line}" stroke-width="${7 + S.lw}" stroke-linecap="round"/><path d="M${cx + 22},214 L${hx},${hy}" stroke="${grade('#b08a5a', S)}" stroke-width="7" stroke-linecap="round"/>`;
      o += lit(S, `M${hx - 18},${hy + 4} Q${hx},${hy - 14} ${hx + 18},${hy + 2} L${hx + 24},${hy + 40} Q${hx + 16},${hy + 34} ${hx + 10},${hy + 42} Q${hx + 4},${hy + 32} ${hx - 4},${hy + 40} Q${hx - 10},${hy + 30} ${hx - 18},${hy + 38} Q${hx - 24},${hy + 28} ${hx - 28},${hy + 34}Z`, '#c8c0a8', { dx: 3, dy: 3 });
      o += ink(S, `M${hx - 14},${hy + 8} L${hx - 18},${hy + 30} M${hx - 4},${hy + 6} L${hx - 6},${hy + 34} M${hx + 6},${hy + 6} L${hx + 6},${hy + 36} M${hx + 15},${hy + 8} L${hx + 18},${hy + 32}`, .5);
    }
    if (has('earsBig')) for (const s of [-1, 1]) o += lit(S, `M${cx + s * (w - 4)},${cy - 6} Q${cx + s * (w + 30)},${cy - 30} ${cx + s * (w + 22)},${cy + 6} Q${cx + s * (w + 10)},${cy + 18} ${cx + s * (w - 4)},${cy + 10}Z`, p.skin, { dx: s * 3, dy: 3 });
    return o;
  }
  if (has('blush')) for (const s of [-1, 1]) o += `<ellipse cx="${cx + s * ex * 1.15}" cy="${ey + 16}" rx="9" ry="5" fill="${grade('#e0605a', S)}" opacity=".35"/>`;
  if (has('freckles')) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) o += `<circle cx="${cx + s * (ex + (i % 2) * 6 - 4)}" cy="${ey + 13 + (i >> 1) * 5}" r="1.1" fill="${mul(grade(p.skin, S), .6)}"/>`;
  if (has('wrinkles')) o += ink(S, `M${cx - 16},${cy - h * .55} Q${cx},${cy - h * .6} ${cx + 16},${cy - h * .55} M${cx - 12},${cy - h * .46} Q${cx},${cy - h * .5} ${cx + 12},${cy - h * .46} M${cx - ex - 14},${ey + 2} l-5,-3 M${cx - ex - 14},${ey + 5} l-5,1 M${cx + ex + 14},${ey + 2} l5,-3 M${cx + ex + 14},${ey + 5} l5,1`, .45);
  if (has('scar')) o += ink(S, `M${cx + ex - 6},${ey - 20} L${cx + ex + 8},${ey + 20} M${cx + ex - 3},${ey - 10} l6,-2 M${cx + ex + 1},${ey + 2} l6,-2 M${cx + ex + 4},${ey + 12} l6,-2`, .7, `stroke="${grade('#9a4a40', S)}"`);
  if (has('mole')) o += `<circle cx="${cx + 14}" cy="${cy + h * .5}" r="2" fill="${S.line}"/>`;
  if (has('sweat')) for (const [sx, sy] of [[-w - 4, -h * .3], [w + 2, -h * .1], [w * .6, -h * .7]]) o += `<path d="M${cx + sx},${cy + sy} q-5,9 0,11 q5,-2 0,-11Z" fill="${grade('#bfe3ff', S)}" stroke="${S.line}" stroke-width="${S.lw * .5}"/>`;
  if (has('monocle')) o += `<circle cx="${cx + ex}" cy="${ey}" r="12" fill="#cfe8ff" fill-opacity=".18" stroke="${grade('#d8b04a', S)}" stroke-width="2.4"/>` + ink(S, `M${cx + ex + 10},${ey + 7} Q${cx + w + 6},${cy + h} ${cx + w - 4},${cy + h + 40}`, .45, `stroke="${grade('#d8b04a', S)}"`);
  if (has('glasses') || has('roundGlasses')) { const r = has('roundGlasses'); o += [-1, 1].map(s => r ? `<circle cx="${cx + s * ex}" cy="${ey}" r="12" fill="#cfe8ff" fill-opacity=".12" stroke="${S.line}" stroke-width="${S.lw}"/>` : `<rect x="${cx + s * ex - 14}" y="${ey - 9}" width="28" height="18" rx="4" fill="#cfe8ff" fill-opacity=".12" stroke="${S.line}" stroke-width="${S.lw}"/>`).join('') + ink(S, `M${cx - ex + (r ? 12 : 14)},${ey - 2} Q${cx},${ey - 6} ${cx + ex - (r ? 12 : 14)},${ey - 2}`, .9); }
  if (has('eyepatch')) o += `<ellipse cx="${cx - ex}" cy="${ey}" rx="12" ry="10" fill="#111"/>` + ink(S, `M${cx - w},${ey - 16} L${cx + w},${ey - 26}`, 1.1);
  if (has('earrings')) for (const s of [-1, 1]) o += `<circle cx="${cx + s * (w + 1)}" cy="${cy + h * .3}" r="5" fill="${grade(p.earringColor || '#e0c060', S)}" stroke="${S.line}" stroke-width="${S.lw * .6}"/>`;
  if (has('hoops')) for (const s of [-1, 1]) o += `<circle cx="${cx + s * (w + 2)}" cy="${cy + h * .42}" r="9" fill="none" stroke="${grade('#e0c060', S)}" stroke-width="2.6"/>`;
  if (has('cigar')) o += `<g transform="rotate(12 ${cx + 10} ${cy + h * .62})"><rect x="${cx + 6}" y="${cy + h * .58}" width="34" height="8" rx="3" fill="${grade('#6b3e1e', S)}" stroke="${S.line}" stroke-width="${S.lw * .7}"/><rect x="${cx + 36}" y="${cy + h * .58}" width="5" height="8" fill="${grade('#ff6a2a', S)}"/></g><path d="M${cx + 44},${cy + h * .5} q6,-12 -2,-22 q-6,-10 2,-20" fill="none" stroke="#bbb" stroke-width="2" opacity=".5"/>`;
  if (has('toothpick')) o += ink(S, `M${cx + 6},${cy + h * .62} L${cx + 26},${cy + h * .52}`, .7, `stroke="${grade('#d8b070', S)}"`);
  if (has('cigarette')) o += `<g transform="rotate(-8 ${cx + 8} ${cy + h * .62})"><rect x="${cx + 6}" y="${cy + h * .6}" width="24" height="4" fill="#eee" stroke="${S.line}" stroke-width=".8"/><rect x="${cx + 28}" y="${cy + h * .6}" width="3" height="4" fill="#ff6a2a"/></g>`;
  if (has('pencil')) o += `<g transform="rotate(-30 ${cx + w} ${cy - h * .2})"><rect x="${cx + w - 6}" y="${cy - h * .3}" width="36" height="6" fill="${grade('#f2c230', S)}" stroke="${S.line}" stroke-width="${S.lw * .6}"/><path d="M${cx + w + 30},${cy - h * .3} l8,3 l-8,3Z" fill="${grade('#e8c8a0', S)}"/></g>`;
  if (has('pearls')) for (let i = -4; i <= 4; i++) o += `<circle cx="${cx + i * 6}" cy="${cy + h + 22 + Math.abs(i) * -1.8 + 6}" r="3.4" fill="${grade('#f4efe6', S)}" stroke="${S.line}" stroke-width=".7"/>`;
  if (has('chain')) o += ink(S, `M${cx - 20},${cy + h + 22} Q${cx},${cy + h + 44} ${cx + 20},${cy + h + 22}`, 1.6, `stroke="${grade('#e0b84a', S)}" stroke-dasharray="3 2"`);
  if (has('nametag')) o += `<g transform="rotate(-6 ${cx - 36} ${cy + h + 50})"><rect x="${cx - 62}" y="${cy + h + 38}" width="50" height="26" rx="3" fill="#fff" stroke="${S.line}" stroke-width="${S.lw * .6}"/><rect x="${cx - 62}" y="${cy + h + 38}" width="50" height="8" fill="${grade('#c23b3b', S)}"/><text x="${cx - 37}" y="${cy + h + 59}" font-family="Comic Sans MS,Marker Felt,cursive" font-size="9" text-anchor="middle" fill="#222">${p.tag || 'TANNER 2'}</text></g>`;
  if (has('headmirror')) o += `<circle cx="${cx - 10}" cy="${cy - h * .7}" r="13" fill="${grade('#dfe8ee', S)}" stroke="${S.line}" stroke-width="${S.lw}"/><circle cx="${cx - 10}" cy="${cy - h * .7}" r="3" fill="${S.line}"/>` + ink(S, `M${cx - w},${cy - h * .55} Q${cx},${cy - h * .95} ${cx + w},${cy - h * .55}`, 1.4);
  if (has('foam')) o += `<path d="M${cx - 16},${cy + h * .5} q4,-6 8,0 q4,-6 8,0 q4,-6 8,0 q4,-5 8,0 l0,4 l-32,0Z" fill="#fffbe8" stroke="${S.line}" stroke-width=".8"/>`;
  if (has('bandaid')) o += `<rect x="${cx - ex - 10}" y="${ey + 14}" width="18" height="7" rx="3" transform="rotate(-20 ${cx - ex} ${ey + 17})" fill="${grade('#e8b890', S)}" stroke="${S.line}" stroke-width=".8"/>`;
  if (has('cross')) o += ink(S, `M${cx},${cy + h + 26} l0,18 M${cx - 6},${cy + h + 32} l12,0`, 1.3, `stroke="${grade('#d8b04a', S)}"`);
  if (has('stethoscope')) o += ink(S, `M${cx - 30},${cy + h + 16} Q${cx - 26},${cy + h + 50} ${cx},${cy + h + 52} Q${cx + 26},${cy + h + 50} ${cx + 30},${cy + h + 16}`, 1.3, `stroke="${grade('#5a6a7a', S)}"`);
  if (has('medals')) o += [0, 1, 2].map(i => `<rect x="${cx - 62 + i * 11}" y="${cy + h + 40}" width="8" height="10" fill="${grade(['#c23b3b', '#2f6fd6', '#2a9d4a'][i], S)}"/><circle cx="${cx - 58 + i * 11}" cy="${cy + h + 56}" r="4.5" fill="${grade('#e0b84a', S)}" stroke="${S.line}" stroke-width=".8"/>`).join('');
  if (has('flower')) o += [0, 1, 2, 3, 4].map(i => { const a = i / 5 * Math.PI * 2; return `<circle cx="${cx + w - 6 + Math.cos(a) * 6}" cy="${cy - h * .6 + Math.sin(a) * 6}" r="5" fill="${grade('#ff7ac8', S)}" stroke="${S.line}" stroke-width=".7"/>`; }).join('') + `<circle cx="${cx + w - 6}" cy="${cy - h * .6}" r="3.5" fill="${grade('#ffe36e', S)}"/>`;
  return o;
}
function hat(S, c, p) {
  const { cx, cy, w, h } = c, T = cy - h, col = p.hatColor || '#2a3550', t = p.hat; if (!t) return '';
  switch (t) {
    case 'cap': case 'trucker': {
      let o = lit(S, `M${cx - w - 4},${cy - h * .46} C${cx - w - 6},${T - 26} ${cx + w + 6},${T - 26} ${cx + w + 4},${cy - h * .46}Z`, col);
      if (t === 'trucker') o += lit(S, `M${cx - w * .7},${cy - h * .48} C${cx - w * .6},${T - 18} ${cx + w * .6},${T - 18} ${cx + w * .7},${cy - h * .48}Z`, p.hatColor2 || '#eee', { dx: 2, dy: 2 });
      o += lit(S, `M${cx - w - 8},${cy - h * .48} Q${cx},${cy - h * .6} ${cx + w + 8},${cy - h * .48} Q${cx + w * .5},${cy - h * .24} ${cx},${cy - h * .28} Q${cx - w * .5},${cy - h * .24} ${cx - w - 8},${cy - h * .48}Z`, mul(col, .85), { dx: 0, dy: -4 });
      if (p.hatLogo) o += `<text x="${cx}" y="${cy - h * .78}" font-family="Georgia,serif" font-weight="bold" font-size="10" text-anchor="middle" fill="${grade(p.hatLogoColor || '#e8d9b0', S)}">${p.hatLogo}</text>`;
      return o;
    }
    case 'cowboy': return lit(S, `M${cx - w - 40},${cy - h * .28} Q${cx - w - 30},${cy - h * .5} ${cx - w + 4},${cy - h * .48} L${cx - w * .7},${T - 26} Q${cx},${T - 14} ${cx + w * .7},${T - 26} L${cx + w - 4},${cy - h * .48} Q${cx + w + 30},${cy - h * .5} ${cx + w + 40},${cy - h * .28} Q${cx},${cy - h * .3} ${cx - w - 40},${cy - h * .28}Z`, col) + `<path d="M${cx - w + 4},${cy - h * .52} Q${cx},${cy - h * .6} ${cx + w - 4},${cy - h * .52} L${cx + w - 6},${cy - h * .64} Q${cx},${cy - h * .72} ${cx - w + 6},${cy - h * .64}Z" fill="${grade(p.hatColor2 || '#3a2414', S)}"/>`;
    case 'beanie': return lit(S, `M${cx - w - 3},${cy - h * .3} C${cx - w - 4},${T - 24} ${cx + w + 4},${T - 24} ${cx + w + 3},${cy - h * .3}Z`, col) + lit(S, `M${cx - w - 5},${cy - h * .22} L${cx - w - 5},${cy - h * .48} Q${cx},${cy - h * .6} ${cx + w + 5},${cy - h * .48} L${cx + w + 5},${cy - h * .22} Q${cx},${cy - h * .34} ${cx - w - 5},${cy - h * .22}Z`, mul(col, .85), { dx: 0, dy: -3 });
    case 'fedora': return lit(S, `M${cx - w - 22},${cy - h * .4} Q${cx},${cy - h * .58} ${cx + w + 22},${cy - h * .4} Q${cx + w + 10},${cy - h * .3} ${cx},${cy - h * .34} Q${cx - w - 10},${cy - h * .3} ${cx - w - 22},${cy - h * .4}Z`, col) + lit(S, `M${cx - w + 2},${cy - h * .46} L${cx - w * .8},${T - 16} Q${cx},${T - 4} ${cx + w * .8},${T - 16} L${cx + w - 2},${cy - h * .46}Z`, col) + `<path d="M${cx - w + 2},${cy - h * .5} L${cx + w - 2},${cy - h * .5} L${cx + w - 3},${cy - h * .64} L${cx - w + 3},${cy - h * .64}Z" fill="${grade(p.hatColor2 || '#111', S)}"/>`;
    case 'tiara': return [-2, -1, 0, 1, 2].map(i => `<path d="M${cx + i * 11 - 5},${T + 6} L${cx + i * 11},${T - 8 - (2 - Math.abs(i)) * 6} L${cx + i * 11 + 5},${T + 6}Z" fill="${grade('#e8d070', S)}" stroke="${S.line}" stroke-width="${S.lw * .6}"/>`).join('') + `<circle cx="${cx}" cy="${T - 6}" r="3.5" fill="${grade('#c7a6ff', S)}"/>`;
    case 'beret': return lit(S, `M${cx - w - 6},${cy - h * .45} C${cx - w - 10},${T - 20} ${cx + w + 14},${T - 22} ${cx + w + 8},${cy - h * .55} Q${cx},${cy - h * .48} ${cx - w - 6},${cy - h * .45}Z`, col);
    case 'visor': return lit(S, `M${cx - w - 4},${cy - h * .42} Q${cx},${cy - h * .62} ${cx + w + 4},${cy - h * .42} Q${cx + w * .4},${cy - h * .1} ${cx},${cy - h * .12} Q${cx - w * .4},${cy - h * .1} ${cx - w - 4},${cy - h * .42}Z`, col, { dx: 0, dy: -3 }) + `<path d="M${cx - w - 2},${cy - h * .4} Q${cx},${cy - h * .58} ${cx + w + 2},${cy - h * .4}" fill="none" stroke="${grade(col, S)}" stroke-width="5" opacity=".6"/>`;
    default: return '';
  }
}

// ---------- background ----------
function backdrop(S, styleKey, p, size) {
  const col = p.bg || p.color || '#666';
  if (styleKey === 'ink') return `<radialGradient id="bg" cx=".3" cy=".25" r=".95"><stop offset="0" stop-color="${mix(col, '#f2d9a8', .25)}" stop-opacity=".9"/><stop offset=".45" stop-color="${mix(col, '#1a1410', .62)}"/><stop offset="1" stop-color="#0d0a08"/></radialGradient><rect width="200" height="${size}" fill="url(#bg)"/><path d="M0,${size * .78} L200,${size * .62} L200,${size} L0,${size}Z" fill="#000" opacity=".22"/>`;
  if (styleKey === 'tarot') return `<radialGradient id="bg" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#5a4430"/><stop offset="1" stop-color="#1a110a"/></radialGradient><rect width="200" height="${size}" fill="url(#bg)"/>` + [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i / 8 * Math.PI * 2; return `<line x1="100" y1="80" x2="${100 + Math.cos(a) * 160}" y2="${80 + Math.sin(a) * 160}" stroke="#c89a50" stroke-width="10" opacity=".07"/>`; }).join('') + `<circle cx="100" cy="80" r="70" fill="none" stroke="#c89a50" stroke-width="1" opacity=".35"/><circle cx="100" cy="80" r="76" fill="none" stroke="#c89a50" stroke-width=".6" opacity=".25" stroke-dasharray="2 4"/>`;
  return `<pattern id="dots" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.6" fill="#000" opacity=".22"/></pattern><rect width="200" height="${size}" fill="${mix(col, '#20103a', .35)}"/><rect width="200" height="${size}" fill="url(#dots)"/><circle cx="100" cy="86" r="74" fill="${mix(col, '#ffffff', .25)}" opacity=".35"/>`;
}

// ---------- public ----------
// Returns an SVG string for a character in an art style. p: a look from cast.js.
export function portraitSVG(p, styleKey = 'ink', { size = 200, bg = true } = {}) {
  const S = STYLE[styleKey] || STYLE.ink; uid = 0;
  const c = { cx: 100, cy: p.cy ?? 92, w: p.w ?? 44, h: p.h ?? 50, jaw: p.jaw ?? .8, chin: p.chin ?? .28 };
  const defs = `<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${S.blur || 0}"/></filter>`
    + (styleKey === 'tarot' ? `<filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .3  0 0 0 0 .2  0 0 0 0 .1  0 0 0 .55 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>` : '');
  let o = bg ? backdrop(S, styleKey, p, size) : '';
  let fig = extras(S, c, p, 'back') + hair(S, c, p, 'back') + body(S, c, p);
  fig += [-1, 1].map(s => lit(S, `M${c.cx + s * (c.w - 4)},${c.cy - 8} q${s * 14},-4 ${s * 12},14 q${s * -2},14 ${s * -12},12Z`, p.skin, { dx: 2, dy: 2 })).join('');
  fig += lit(S, headPath(c), p.skin, { dx: 9, dy: 6 });
  fig += facial(S, c, { ...p, facial: (p.facial || []).filter(f => f === 'stubble') });
  fig += eyes(S, c, p) + nose(S, c, p);
  fig += (p.facial || []).includes('beard') ? '' : mouth(S, c, p);
  fig += facial(S, c, { ...p, facial: (p.facial || []).filter(f => f !== 'stubble') });
  fig += hair(S, c, p, 'front') + hat(S, c, p) + extras(S, c, p, 'front');
  o += `<g>${fig}</g>`;
  if (styleKey === 'tarot') o += `<rect width="200" height="${size}" filter="url(#paper)" opacity=".9"/><rect width="200" height="${size}" fill="#d8a860" opacity=".08"/>`;
  if (styleKey === 'ink') o += `<radialGradient id="vg" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient><rect width="200" height="${size}" fill="url(#vg)"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 ${size}" width="${size * 2}" height="${size * 2}"><defs>${defs}</defs>${o}</svg>`;
}
// base64 so the URL survives unquoted CSS url(...) (SVG text is full of parentheses).
const b64 = s => typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(s))) : Buffer.from(s, 'utf8').toString('base64');
export const svgURL = svg => 'data:image/svg+xml;base64,' + b64(svg);
// Look up a look by CHARS key, or (for Lucky's regulars) by their name.
export function lookFor(key, chars) {
  if (CAST[key]) return CAST[key];
  const ch = chars?.[key]; if (ch && REG_LOOKS[ch.name]) return REG_LOOKS[ch.name];
  return regularLook(ch?.name || key, ch?.color);
}
const cache = new Map();
// Painted portraits (DreamShaper 8 over the ink drawings, made on Adam's Mac) live in public/assets/portraits/painted/.
export const paintSlug = (key, chars) => CAST[key] ? key : (chars?.[key]?.name || key).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function portraitURL(key, chars, styleKey = 'ink') {
  if (styleKey === 'paint') return `${import.meta.env?.BASE_URL ?? './'}assets/portraits/painted/${paintSlug(key, chars)}.webp`;
  const k = key + '|' + styleKey + '|' + (chars?.[key]?.name || ''); if (!cache.has(k)) cache.set(k, svgURL(portraitSVG(lookFor(key, chars), styleKey)));
  return cache.get(k);
}
