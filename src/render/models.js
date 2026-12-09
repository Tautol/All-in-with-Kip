import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as skClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
// Loads CC0 character models listed in assets/models/models.json. Missing files fall back to placeholder figures.
const BASE = import.meta.env.BASE_URL;
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
let manifest = null; const cache = new Map();
export async function modelManifest() {
  if (manifest) return manifest;
  try { const r = await fetch(`${BASE}assets/models/models.json`); manifest = r.ok ? await r.json() : {}; } catch { manifest = {}; }
  return manifest;
}
// Hosts that cannot serve .glb get a .gltf.json with an embedded buffer. Rebuild a GLB in memory and parse it,
// so no data: URL is ever fetched (strict CSPs block that).
async function loadEmbedded(url) {
  const js = await (await fetch(url)).json();
  const b64 = js.buffers[0].uri.split(',')[1]; delete js.buffers[0].uri;
  const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const jsonBytes = new TextEncoder().encode(JSON.stringify(js)); const jl = (jsonBytes.length + 3) & ~3, bl = (bin.length + 3) & ~3;
  const out = new Uint8Array(12 + 8 + jl + 8 + bl); const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.length, true);
  dv.setUint32(12, jl, true); dv.setUint32(16, 0x4E4F534A, true); out.fill(0x20, 20, 20 + jl); out.set(jsonBytes, 20);
  const o = 20 + jl; dv.setUint32(o, bl, true); dv.setUint32(o + 4, 0x004E4942, true); out.set(bin, o + 8);
  return loader.parseAsync(out.buffer, '');
}
export async function loadModel(id) {
  const m = (await modelManifest())[id]; if (!m) return null;
  if (!cache.has(id)) cache.set(id, (m.file.endsWith('.json') ? loadEmbedded(`${BASE}assets/models/${m.file}`) : loader.loadAsync(`${BASE}assets/models/${m.file}`)).catch(e => { console.warn('model', id, e); return null; }));
  const g = await cache.get(id); if (!g) return null;
  const obj = skClone(g.scene);
  // Models are pre-normalised (metres, feet at origin, facing +Z); seated figures are ~1.7x world scale.
  obj.scale.multiplyScalar((m.scale ?? 1) * 1.7); if (m.rotY) obj.rotation.y += m.rotY; if (m.lift) obj.position.y += m.lift;
  obj.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; if (m.tint) { o.material = o.material.clone(); o.material.color?.multiply(new THREE.Color(m.tint)); } } });
  let mixer = null; const clips = g.animations || [];
  const clip = clips.find(c => c.name === m.idleClip) || clips.find(c => /idle/i.test(c.name)) || clips[0];
  if (clip) { mixer = new THREE.AnimationMixer(obj); mixer.clipAction(clip).play(); mixer.update(Math.random() * 3); }
  return { obj, mixer, height: m.height ?? 1.75, portrait: m.portrait, lift: m.lift || 0 };
}
