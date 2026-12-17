// Menu icons and button art, drawn as SVG in code (no downloads). Icons are line drawings used as CSS masks,
// so they take the button's text colour and survive code that rewrites a button's text.
const P = {
  wrench: '<path d="M14.5 4.5a4.5 4.5 0 0 0-5.6 5.9L3.5 15.8a1.8 1.8 0 0 0 2.6 2.6l5.4-5.4a4.5 4.5 0 0 0 5.9-5.6l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  llama: '<path d="M8 21v-6c-2 0-3-1.5-3-3.5V6l1.5-2.5L8 6h3l1.5-2.5L14 6v5.5c0 1-.4 1.8-1 2.3V21M16 13h4M16 16h4M16 10h3"/><circle cx="8.6" cy="9" r=".6" fill="#000"/>',
  bag: '<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
  door: '<path d="M6 21V4h10v17M4 21h16M13 12.5h.01"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  cards: '<rect x="4" y="5" width="10" height="14" rx="1.5" transform="rotate(-8 9 12)"/><rect x="10" y="5" width="10" height="14" rx="1.5" transform="rotate(8 15 12)"/>',
  mop: '<path d="M14 3l-4 11M6 14h8l2 7H4z"/>',
  hand: '<path d="M3 15h4l4 2h5a2 2 0 0 0 0-4h-4M7 15v-3l5-1 4 2M15 6a2.5 2.5 0 1 0 0 .1"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6.5v11"/>',
  hammer: '<path d="M14 6l4 4M4 20l8.5-8.5M10 4l6 6 2.5-2.5-6-6z"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8zM7.5 8h.01"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  check: '<path d="M4 12.5l5 5L20 6"/>',
  flag: '<path d="M5 21V4M5 4h12l-3 4 3 4H5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  up: '<path d="M12 20V5M5 11l7-7 7 7"/>',
  chips: '<ellipse cx="12" cy="7" rx="7" ry="2.5"/><path d="M5 7v4c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V7M5 11v4c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-4M5 15v2c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-2"/>',
  glass: '<path d="M6 4h12l-6 8zM12 12v7M8 20h8"/>',
  mugs: '<path d="M4 8h8v11H4zM12 10h2a2 2 0 0 1 0 4h-2M15 6h6v8h-6M4 8c0-2 1.5-3 4-3s4 1 4 3"/>',
  exit: '<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
};
const svg = d => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const url = s => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
// data-act (menus) -> icon. Buttons not listed (small toggles, +/-) stay plain.
export const ACT_ICON = { shop: 'wrench', mint: 'llama', inv: 'bag', title: 'door', back: 'back', play: 'cards', shift: 'mop', loan: 'hand', repay: 'coin',
  buy: 'hammer', sell: 'tag', cont: 'play', new: 'plus', go: 'flag', cp: 'flag', ok: 'check' };
// Fixed buttons in index.html / main.js by element id.
export const ID_ICON = { 'a-fold': 'x', 'a-call': 'check', 'a-raise': 'up', 'a-allin': 'chips', 'btn-bar': 'glass', 'btn-round': 'mugs', 'btn-leave': 'exit', 'btn-audio': 'gear' };
// Painted-plaque button frame: dark lacquer, gold double rule, corner studs, a little paper grain. Stretched with border-image.
const FRAME = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3618"/><stop offset=".55" stop-color="#2a1d0c"/><stop offset="1" stop-color="#1a1208"/></linearGradient>
<filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .9  0 0 0 0 .7  0 0 0 .09 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>
<rect x="1" y="1" width="58" height="58" rx="9" fill="url(#g)" stroke="#c9a24a" stroke-width="2"/><rect x="1" y="1" width="58" height="58" rx="9" filter="url(#n)"/>
<rect x="5" y="5" width="50" height="50" rx="6" fill="none" stroke="#c9a24a" stroke-opacity=".45" stroke-width="1"/>
<path d="M1 20V10a9 9 0 0 1 9-9h10M40 1h10a9 9 0 0 1 9 9v10M59 40v10a9 9 0 0 1-9 9H40M20 59H10a9 9 0 0 1-9-9V40" fill="none" stroke="#f3d68a" stroke-width="1.2" stroke-opacity=".6"/>
<circle cx="8" cy="8" r="1.4" fill="#f3d68a"/><circle cx="52" cy="8" r="1.4" fill="#f3d68a"/><circle cx="8" cy="52" r="1.4" fill="#f3d68a"/><circle cx="52" cy="52" r="1.4" fill="#f3d68a"/></svg>`;
export function installIcons() {
  const css = Object.entries(P).map(([k, d]) => `[data-ico="${k}"]::before{-webkit-mask-image:${url(svg(d))};mask-image:${url(svg(d))}}`).join('\n')
    + `\nbutton:not(.small){border:12px solid transparent;border-image:${url(FRAME)} 14 fill / 12px stretch;background:none;border-radius:0;padding:2px 10px}`;
  const st = document.createElement('style'); st.id = 'icons'; st.textContent = css; document.head.appendChild(st);
  for (const [id, k] of Object.entries(ID_ICON)) document.getElementById(id)?.setAttribute('data-ico', k);
}
// Tag a freshly drawn screen's buttons with their icons.
export function iconize(root) { root.querySelectorAll('button[data-act]').forEach(b => { const k = ACT_ICON[b.dataset.act]; if (k && !b.dataset.ico) b.dataset.ico = k; }); }
