import { CHARS } from './game/data.js';
import { SCENES } from './game/story.js';
import { playVoice, stopVoice, sfx } from './sfx.js';
import voManifest from './vo-manifest.json';
export const $ = id => document.getElementById(id);
const CAPTION = { apartment: "Dale's apartment · 11:48 PM", backroom: "Sal's Laundromat · the back room", bathroom: 'Pinewood Office Park · 4th floor men\'s room', river: 'The Delta Belle · somewhere on the Mississippi', ac: 'Boardwalk Royale · Atlantic City', vegas: 'The Meridian · Las Vegas', tavern: "Lucky's Tavern · the corner table" };
const BG = { apartment: '#2a2320,#0d0b0a', backroom: '#2b3324,#0b0d08', bathroom: '#3b4a4a,#0d1212', river: '#3a2a1a,#0a0c12', ac: '#1a2440,#07070f', vegas: '#40301a,#08070a', tavern: '#3a2614,#0b0806' };
const BASE = import.meta.env.BASE_URL;
export function setBackdrop(bg, overTable = false) {
  const s = $('screen');
  if (!bg) { s.classList.add('hidden'); return; }
  const [a, b] = (BG[bg] || '#222,#000').split(',');
  s.className = overTable ? 'scene' : ''; s.innerHTML = '';
  s.style.backgroundImage = overTable ? '' : `radial-gradient(${a},${b})`;
  if (!overTable) s.innerHTML = `<div class="caption">${CAPTION[bg] || ''}</div>${bg === 'apartment' || bg === 'bathroom' ? '<div class="rain"></div>' : ''}<div class="stage"></div>`;
}
export function hideScreen() { $('screen').classList.add('hidden'); $('screen').style.backgroundImage = ''; }
const portraitCache = {}; let provider = null; export const setPortraitProvider = f => provider = f;
function stage(url) { const st = document.querySelector('#screen .stage'); if (st && url) { st.style.backgroundImage = `url(${url})`; st.classList.add('on'); } }
function portrait(who) {
  const el = $('portrait'), c = CHARS[who];
  el.textContent = who === 'narr' ? '' : (c?.name || '?')[0]; el.style.background = who === 'narr' ? 'transparent' : (c?.color || '#444') + '33';
  el.style.border = who === 'narr' ? 'none' : `2px solid ${c?.color || '#444'}`; el.style.color = c?.color;
  if (who === 'narr') return;
  // Drawn portraits (render/portraits.js) come from the table view, cached per art style.
  const ck = who + '|' + (document.body.dataset.art || ''), got = portraitCache[ck];
  const show = d => { el.textContent = ''; el.style.background = `url(${d}) center/cover`; stage(d); };
  if (typeof got === 'string') return show(got);
  if (got === false) return;
  (provider ? Promise.resolve(provider(who)).catch(() => null) : Promise.resolve(null)).then(d => { portraitCache[ck] = d || false; if (d && $('speaker').dataset.who === who) show(d); });
}
// Play a dialogue scene. Resolves when the player clicks through it.
// A line can offer choices: [speaker, text, { choices: [[label, sceneKey or null], ...], id }]. The picked
// scene plays as a branch, then the parent scene continues. Picks are remembered in dialogChoices[id].
export const dialogChoices = {};
export function dialog(key, { overTable = false, from = 0, to = Infinity } = {}) {
  const sc = SCENES[key]; if (!sc) return Promise.resolve();
  if (sc.bg && !overTable) setBackdrop(sc.bg); else if (overTable) { /* keep table visible */ }
  const box = $('dialog'); box.classList.remove('hidden');
  return new Promise(res => {
    let i = from; const end = Math.min(to, sc.lines.length); let picking = false;
    const ch = $('choices');
    const attach = () => { box.onclick = () => { if (picking) return; sfx.blip(); show(); }; addEventListener('keydown', key_); };
    const detach = () => { removeEventListener('keydown', key_); box.onclick = null; };
    const show = () => {
      if (i >= end) { box.classList.add('hidden'); stopVoice(); detach(); res(); return; }
      const [who, text, opt] = sc.lines[i]; const c = CHARS[who];
      $('speaker').textContent = c?.name || ''; $('speaker').style.color = c?.color || '#ccc'; $('speaker').dataset.who = who;
      $('line').textContent = text; $('line').style.fontStyle = who === 'narr' ? 'italic' : 'normal';
      portrait(who);
      if (opt?.art && !document.querySelector('#screen .scene-art')) $('screen').insertAdjacentHTML('beforeend', `<img class="scene-art" src="${BASE}${opt.art}" alt="">`); // stays until the backdrop changes
      const vid = `${key}_${i}`; if (voManifest.includes(vid)) playVoice(`${BASE}audio/vo/${vid}.mp3`, who === 'grey' ? who : null); else stopVoice();
      i++;
      if (opt?.choices) {
        picking = true; box.classList.add('choosing');
        ch.innerHTML = opt.choices.map(([label], n) => `<button class="small" data-n="${n}">${n + 1}. ${label}</button>`).join('');
        const pick = async n => {
          const [, branch] = opt.choices[n]; if (opt.id) dialogChoices[opt.id] = n;
          picking = false; ch.innerHTML = ''; box.classList.remove('choosing'); sfx.blip(); detach();
          if (branch) await dialog(branch, { overTable });
          box.classList.remove('hidden'); attach(); show();
        };
        ch.querySelectorAll('button').forEach(b => b.onclick = e => { e.stopPropagation(); pick(+b.dataset.n); });
      }
    };
    const key_ = e => {
      if (picking) { const n = +e.key - 1; if (n >= 0 && n < (sc.lines[i - 1][2]?.choices.length || 0)) { e.preventDefault(); ch.querySelectorAll('button')[n].click(); } return; }
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); sfx.blip(); show(); }
    };
    attach(); show();
  });
}
let toastT; export function toast(msg, ms = 2200) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms); }
export function screen(html, handlers = {}) {
  const s = $('screen'); s.className = ''; s.innerHTML = html;
  s.querySelectorAll('[data-act]').forEach(b => b.onclick = () => { sfx.blip(); handlers[b.dataset.act]?.(b.dataset.arg, b); });
}
export const money = n => '$' + Math.round(n).toLocaleString('en-US');
