// Sound: CC0 files from /audio/sfx when present, tiny WebAudio synth as fallback. Voices stream per line.
const BASE = import.meta.env.BASE_URL;
// Player audio settings (persisted). Music covers music + ambience loops; voice covers dialogue.
const AKEY = 'kip-audio-v1';
export const audio = Object.assign({ music: .8, voice: 1, sfx: 1, musicMuted: false, voiceMuted: false, sfxMuted: false }, (() => { try { return JSON.parse(localStorage.getItem(AKEY)) || {}; } catch { return {}; } })());
const mVol = () => audio.musicMuted ? 0 : audio.music, vVol = () => audio.voiceMuted ? 0 : audio.voice, fVol = () => audio.sfxMuted ? 0 : audio.sfx;
export function setAudio(k, v) { audio[k] = v; try { localStorage.setItem(AKEY, JSON.stringify(audio)); } catch {} applyAudio(); }
function applyAudio() { for (const c of Object.values(chan)) if (c.name) c.el.volume = c.vol * mVol(); if (voBus) voBus.gain.value = vVol(); if (sfxBus) sfxBus.gain.value = .6 * fVol(); }
let ctx, master, sfxBus, voBus, musicBus;
function ac() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = .8; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = .6 * fVol(); sfxBus.connect(master); voBus = ctx.createGain(); voBus.gain.value = vVol(); voBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = .25; musicBus.connect(master); loadFiles();
  }
  if (ctx.state === 'suspended') ctx.resume(); return ctx;
}
const buffers = {};
const NAMES = ['chip_stack', 'card_deal', 'card_flip', 'shuffle', 'win_sting', 'lose_sting', 'alarm', 'footsteps_run'];
function loadFiles() { for (const n of NAMES) fetch(`${BASE}audio/sfx/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && ctx.decodeAudioData(b)).then(b => { if (b) buffers[n] = b; }).catch(() => {}); }
function play(n, vol = 1, rate = 1) { const b = buffers[n]; if (!b) return false; const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; const g = ctx.createGain(); g.gain.value = vol; s.connect(g).connect(sfxBus); s.start(); return true; }
function noise(dur, freq, q, vol) {
  const c = ac(), n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain(); g.gain.value = vol; s.connect(f).connect(g).connect(sfxBus); s.start();
}
function tone(freq, dur, type = 'sine', vol = .15, slide = 0) {
  const c = ac(), o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, c.currentTime + dur);
  g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + dur);
  o.connect(g).connect(sfxBus); o.start(); o.stop(c.currentTime + dur);
}
export const sfx = {
  unlock: () => ac(),
  card: () => { ac(); play('card_deal', .7) || noise(.07, 3000, 1.2, .5); },
  flip: () => { ac(); play('card_flip', .7) || noise(.05, 3500, 1.2, .4); },
  shuffle: () => { ac(); play('shuffle', .6); },
  chip: () => { ac(); play('chip_stack', .7) || (noise(.05, 5200, 6, .6), setTimeout(() => noise(.04, 4700, 6, .4), 40)); },
  win: () => { ac(); duck(3200); play('win_sting', .5) || [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .25, 'triangle', .12), i * 90)); },
  lose: () => { ac(); duck(3200); play('lose_sting', .45) || tone(220, .5, 'sawtooth', .06, .5); },
  blip: () => tone(1200, .06, 'square', .04),
  // Kip wins a pot: his own bubbly alien chirp + coin sparkle (distinct from Dale's sax sting).
  kipWin: () => { ac(); duck(1600); [[420, 2.2], [560, 2.4], [740, 2.6]].forEach(([f, s], i) => setTimeout(() => { tone(f, .14, 'sine', .14, s); tone(f * 1.5, .1, 'triangle', .04, s); }, i * 110));
    setTimeout(() => [2093, 2637, 3136].forEach((f, i) => setTimeout(() => tone(f, .18, 'triangle', .05), i * 55)), 360); },
  // Table actions: knuckle knock for check, soft card toss for fold, chip avalanche for all-in, chips otherwise.
  act: t => { ac(); if (t === 'check') [0, 110].forEach(d => setTimeout(() => { tone(150, .07, 'sine', .3, .55); noise(.03, 400, 1.5, .5); }, d));
    else if (t === 'fold') play('card_flip', .35, .8) || noise(.12, 2400, .8, .3);
    else if (t === 'allin') [0, 70, 130, 200, 260, 340].forEach((d, i) => setTimeout(() => play('chip_stack', .45 + .1 * Math.random(), .85 + .3 * Math.random()) || noise(.05, 5000, 6, .5), d));
    else sfx.chip(); },
  alarm: () => { ac(); play('alarm', .6) || [0, 1, 2, 3].forEach(i => setTimeout(() => tone(880, .18, 'square', .08, .6), i * 220)); },
  run: () => { ac(); play('footsteps_run', .7); },
};
// Ambience/music loops streamed (not decoded up front) so they never block loading.
// One <audio> element per channel (music, ambience). Switching tracks swaps the source on that element,
// so two copies of a loop can never overlap.
const chan = {};
export function setLoop(channel, name, vol = .25) {
  ac(); let c = chan[channel];
  if (!c) { const el = new Audio(); el.loop = true; el.preload = 'auto'; el.onerror = () => {}; c = chan[channel] = { el, name: null }; }
  if (c.name === name) { if (name && c.el.paused && !document.hidden) c.el.play().catch(() => {}); return; }
  c.name = name; c.el.pause();
  if (!name) return;
  c.el.src = `${BASE}audio/${name}.mp3`; c.vol = vol; c.el.volume = vol * mVol(); c.el.currentTime = 0;
  if (!document.hidden) c.el.play().catch(() => {});
}
// Win/lose stings are short sax jingles: duck the music under them so two tunes never play at once.
let duckT; function duck(ms) { const m = chan.music; if (!m || !m.name) return; m.el.volume = m.vol * mVol() * .15; clearTimeout(duckT); duckT = setTimeout(() => { m.el.volume = m.vol * mVol(); }, ms); }
// Silence everything when the tab or panel is hidden or closed; resume loops when it comes back.
function hideAll() { for (const c of Object.values(chan)) c.el.pause(); stopVoice(); if (ctx && ctx.state === 'running') ctx.suspend(); }
function showAll() { if (ctx && ctx.state === 'suspended') ctx.resume(); for (const c of Object.values(chan)) if (c.name) c.el.play().catch(() => {}); }
document.addEventListener('visibilitychange', () => document.hidden ? hideAll() : showAll());
addEventListener('pagehide', hideAll); addEventListener('blur', () => { if (document.hidden) hideAll(); });
// Voice lines. Kip and Mr. Grey go through a "cheap translator" ring-mod + band-pass so the effect lives in code, not the file.
let vo = null, voNodes = [];
export function playVoice(url, fx) {
  stopVoice(); ac(); vo = new Audio(url); vo.crossOrigin = 'anonymous';
  const src = ctx.createMediaElementSource(vo);
  if (fx) {
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fx === 'kip' ? 1500 : 900; bp.Q.value = .7;
    const ring = ctx.createGain(); ring.gain.value = .55; const osc = ctx.createOscillator(); osc.frequency.value = fx === 'kip' ? 48 : 22; const depth = ctx.createGain(); depth.gain.value = .45;
    osc.connect(depth).connect(ring.gain); osc.start(); src.connect(bp).connect(ring).connect(voBus); voNodes = [osc];
  } else src.connect(voBus);
  vo.play().catch(() => {});
}
export function stopVoice() { if (vo) { vo.pause(); vo = null; } voNodes.forEach(n => { try { n.stop(); } catch {} }); voNodes = []; }
// Sad shift music: a slow, synthesized A-minor music-box loop on the music bus (respects the music slider).
let sadT = null, sadGain = null;
export function sadMusic(on) {
  if (!on) { clearTimeout(sadT); sadT = null; if (sadGain) { const g = sadGain; g.gain.setTargetAtTime(0, ctx.currentTime, .3); setTimeout(() => g.disconnect(), 1500); sadGain = null; } return; }
  if (sadT) return; const c = ac(); sadGain = c.createGain(); sadGain.gain.value = .5 * mVol(); sadGain.connect(master);
  const prog = [[220, 261.6, 329.6], [174.6, 220, 261.6], [130.8, 196, 261.6], [164.8, 207.7, 246.9]]; // Am, F, C, E
  let bar = 0;
  const step = () => {
    const ch = prog[bar++ % prog.length], t0 = c.currentTime + .05;
    [0, 1, 2, 1].forEach((k, i) => { const o = c.createOscillator(), g = c.createGain(), t = t0 + i * .55; o.type = 'triangle'; o.frequency.value = ch[k] * 2;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + 1.6); o.connect(g).connect(sadGain); o.start(t); o.stop(t + 1.7); });
    const b = c.createOscillator(), bg = c.createGain(); b.type = 'sine'; b.frequency.value = ch[0] / 2; bg.gain.setValueAtTime(.1, t0); bg.gain.exponentialRampToValueAtTime(.001, t0 + 2.2); b.connect(bg).connect(sadGain); b.start(t0); b.stop(t0 + 2.3);
    sadT = setTimeout(step, 2200);
  };
  step();
}
export const sfxCash = () => { const c = ac(); [1318, 1760].forEach((f, i) => setTimeout(() => tone(f, .12, 'square', .03), i * 70)); };
