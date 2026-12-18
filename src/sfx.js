// Sound: CC0 files from /audio/sfx when present, tiny WebAudio synth as fallback. Voices stream per line.
const BASE = import.meta.env.BASE_URL;
// Player audio settings (persisted). Music covers music + ambience loops; voice covers dialogue.
const AKEY = 'kip-audio-v1';
export const audio = Object.assign({ music: 1, voice: 1, sfx: .8, musicMuted: false, voiceMuted: false, sfxMuted: false }, (() => { try { return JSON.parse(localStorage.getItem(AKEY)) || {}; } catch { return {}; } })());
const mVol = () => audio.musicMuted ? 0 : audio.music, vVol = () => audio.voiceMuted ? 0 : audio.voice, fVol = () => audio.sfxMuted ? 0 : audio.sfx;
export function setAudio(k, v) { audio[k] = v; try { localStorage.setItem(AKEY, JSON.stringify(audio)); } catch {} applyAudio(); }
function applyAudio() { for (const c of Object.values(chan)) if (c.name) c.el.volume = c.vol * mVol(); if (voBus) voBus.gain.value = vVol(); if (sfxBus) sfxBus.gain.value = .6 * fVol(); if (mGain) mGain.gain.value = mBase * mVol(); }
let ctx, master, sfxBus, voBus, musicBus, room, roomSend;
function ac() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = .8;
    // Master bus: gentle glue compression then a brickwall-ish limiter, so stings, chips and music sit together like a mixed game.
    const glue = ctx.createDynamicsCompressor(); glue.threshold.value = -18; glue.ratio.value = 3; glue.attack.value = .01; glue.release.value = .25; glue.knee.value = 6;
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -2; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .1; lim.knee.value = 0;
    master.connect(glue).connect(lim).connect(ctx.destination);
    room = ctx.createConvolver(); roomSend = ctx.createGain(); roomSend.gain.value = .22; roomSend.connect(room).connect(master); setRoom('small');
    sfxBus = ctx.createGain(); sfxBus.gain.value = .6 * fVol(); sfxBus.connect(master); sfxBus.connect(roomSend); voBus = ctx.createGain(); voBus.gain.value = vVol(); voBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = .25; musicBus.connect(master); loadFiles();
  }
  wake(); return ctx;
}
// Safari can park the context as 'interrupted' (not just 'suspended'): wake it from anything but running/closed.
function wake() { if (ctx && ctx.state !== 'running' && ctx.state !== 'closed' && !document.hidden) ctx.resume().catch(() => {}); }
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
let duckT; function duck(ms) { if (mGain) { const t = ctx.currentTime, g = mGain.gain; g.cancelScheduledValues(t); g.setTargetAtTime(mBase * mVol() * .15, t, .05); g.setTargetAtTime(mBase * mVol(), t + ms / 1000, .4); } const m = chan.music; if (!m || !m.name) return; m.el.volume = m.vol * mVol() * .15; clearTimeout(duckT); duckT = setTimeout(() => { m.el.volume = m.vol * mVol(); }, ms); }
// Silence everything when the tab or panel is hidden or closed; resume loops when it comes back.
function hideAll() { for (const c of Object.values(chan)) c.el.pause(); if (ctx && ctx.state === 'running') ctx.suspend(); }
function showAll() { wake(); for (const c of Object.values(chan)) if (c.name) c.el.play().catch(() => {}); }
document.addEventListener('visibilitychange', () => document.hidden ? hideAll() : showAll());
addEventListener('pagehide', hideAll); addEventListener('blur', () => { if (document.hidden) hideAll(); });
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

// ---------- Room reverb: a synthetic impulse response per venue size (no files). ----------
const ROOMS = { small: [.9, .18], hall: [2.2, .26], boat: [1.4, .22], dry: [.4, .1] };
export function setRoom(kind) {
  if (!ctx) return; const [len, wet] = ROOMS[kind] || ROOMS.small, n = Math.floor(ctx.sampleRate * len), ir = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2.5 * (i < 200 ? i / 200 : 1); }
  room.buffer = ir; roomSend.gain.setTargetAtTime(wet, ctx.currentTime, .3);
}
// ---------- Adaptive venue music ----------
// Story venues play three stems (drums / bass / other) in sample-locked loops. Suspicion drives the mix:
// calm = bass + harmony with soft drums; heat builds the drums in; past ~70% heat the venue tune
// gives way to the "tension" bed. Other screens (title, apartment) play a single looped track.
export const VEGAS_TAKE = 'vegas_b';
const STEMMED = { backroom: 'backroom', tavern: 'tavern', freeroll: 'tavern', river: 'riverboat', riverroom: 'riverboat', ac: 'atlantic', acroom: 'atlantic', vegas: VEGAS_TAKE, vegasroom: VEGAS_TAKE };
const ROOM_OF = { backroom: 'small', tavern: 'small', freeroll: 'small', river: 'boat', riverroom: 'boat', ac: 'hall', acroom: 'hall', vegas: 'hall', vegasroom: 'hall' };
const decoded = new Map(); // url -> Promise<AudioBuffer>; only the current and tension sets are kept
// If a decoder rejects the file, retry once without its ID3 tag (the music files carry one; the effects don't), and say why in the console.
const noID3 = b => { const u = new Uint8Array(b); return u[0] === 73 && u[1] === 68 && u[2] === 51 ? b.slice(10 + ((u[6] << 21) | (u[7] << 14) | (u[8] << 7) | u[9])) : null; };
const diag = new Map(); // url -> load status, shown in the Audio menu with ?dev
export const audioDiag = () => `engine: ${ctx ? ctx.state : 'not started'} · effects files ${Object.keys(buffers).length}/${NAMES.length} · music: ${cur ? cur.name : 'none'} · music bus ${mGain ? mGain.gain.value.toFixed(2) : '-'}\n` + [...diag].map(([u, st]) => `${u.split('/').pop()}: ${st}`).join('\n');
const getBuf = url => { if (!decoded.has(url)) diag.set(url, 'loading'); if (!decoded.has(url)) decoded.set(url, fetch(url).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error('HTTP ' + r.status)))
  .then(b => { const bare = noID3(b); return ctx.decodeAudioData(b.slice(0)).catch(e => { if (!bare) throw e; console.warn('music decode retry without ID3', url, e); diag.set(url, `retrying without ID3 (${e && e.name})`); return ctx.decodeAudioData(bare); }); })
  .then(b => { diag.set(url, `ok ${b.duration.toFixed(1)}s`); return b; })
  .catch(e => { console.warn('music failed to load', url, e); diag.set(url, `FAILED ${e && (e.name || '')} ${e && (e.message || e)}`); decoded.delete(url); return null; })); return decoded.get(url); };
let mGain = null, mBase = .5, cur = null, tens = null, heatLvl = 0, musicReq = 0;
function bus() { if (!mGain) { mGain = ctx.createGain(); mGain.gain.value = mBase * mVol(); mGain.connect(master); } return mGain; }
function startSet(bufs, gains) {
  const t = ctx.currentTime + .08, out = { srcs: [], gains: [], g: ctx.createGain() }; out.g.gain.value = 0; out.g.connect(bus());
  bufs.forEach((b, i) => { if (!b) return; const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; const g = ctx.createGain(); g.gain.value = gains[i]; s.connect(g).connect(out.g); s.start(t); out.srcs.push(s); out.gains.push(g); });
  return out;
}
function fadeOut(set, sec = 1.5) { if (!set) return; const t = ctx.currentTime; set.g.gain.cancelScheduledValues(t); set.g.gain.setTargetAtTime(0, t, sec / 3); setTimeout(() => { set.srcs.forEach(s => { try { s.stop(); } catch {} }); set.g.disconnect(); }, sec * 1000 + 300); }
const STEM_MIX = h => [.35 + .65 * Math.min(1, h / .55), .75, 1]; // drums, bass (-2.5 dB: generator runs bass-heavy), other
// name: a venue id (stems) or a track in /audio/music (title, apartment). null = silence.
export async function setMusic(name, vol = .5) {
  ac(); const req = ++musicReq; mBase = vol; bus().gain.setTargetAtTime(mBase * mVol(), ctx.currentTime, .2);
  if (cur && cur.name === name) return; fadeOut(cur); cur = null; fadeOut(tens); tens = null; heatLvl = 0;
  for (const k of decoded.keys()) if (!k.includes(STEMMED[name] || name) && !k.includes('tension')) decoded.delete(k); // free old buffers
  if (!name) return;
  const stem = STEMMED[name], urls = stem ? ['drums', 'bass', 'other'].map(p => `${BASE}audio/music/${stem}_${p}.mp3`) : [`${BASE}audio/music/${name}.mp3`];
  const bufs = await Promise.all(urls.map(getBuf)); if (req !== musicReq || !bufs.some(Boolean)) return;
  cur = startSet(bufs, stem ? STEM_MIX(0) : [1]); cur.name = name; cur.stem = !!stem; cur.g.gain.setTargetAtTime(1, ctx.currentTime, .6);
  if (stem) { setRoom(ROOM_OF[name]); getBuf(`${BASE}audio/music/tension.mp3`); } else setRoom('dry');
}
// h: suspicion 0..1. Call whenever heat changes.
export async function musicHeat(h) {
  if (!ctx || !cur || !cur.stem) return; heatLvl = h; const t = ctx.currentTime, mix = STEM_MIX(h), hot = h >= .7;
  cur.gains.forEach((g, i) => g.gain.setTargetAtTime(mix[i], t, .8));
  cur.g.gain.setTargetAtTime(hot ? .12 : 1, t, 1);
  if (hot && !tens) { const b = await getBuf(`${BASE}audio/music/tension.mp3`); if (!b || tens || heatLvl < .7 || !cur) return; tens = startSet([b], [1]); tens.g.gain.setTargetAtTime(.9, ctx.currentTime, 1); }
  else if (!hot && tens) { fadeOut(tens, 3); tens = null; }
}
// Browsers keep audio locked until a gesture; resume on the first one so title music can start.
for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, wake, { passive: true });
