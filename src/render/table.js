import * as THREE from 'three';
import { makeAtlas, cardGeo } from './cardAtlas.js';
import { loadModel } from './models.js';
import { feltTexture, leatherTexture, woodTexture, floorTexture, wallTexture, chipTextures, useThree } from './textures.js';
useThree(THREE);
// Fixed-camera poker table. Budget: < 60 draws, 2 lights created at boot, no shadows, pixel budget capped.
class Ellipse3 extends THREE.Curve {
  constructor(a, b, y) { super(); this.a = a; this.b = b; this.y = y; }
  getPoint(t, out = new THREE.Vector3()) { const u = t * Math.PI * 2; return out.set(Math.cos(u) * this.a, this.y, Math.sin(u) * this.b); }
}
export const SEAT_POS = [ [0, 2.3], [-3.9, -0.3], [-2.5, -2.0], [0, -2.5], [2.5, -2.0], [3.6, -0.7] ];
export class TableView {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x0d0f14);
    this.scene.fog = new THREE.Fog(0x0d0f14, 11, 24);
    this.cam = new THREE.PerspectiveCamera(42, 1, 0.1, 50); this.cam.position.set(0, 6.4, 6.6); this.cam.lookAt(0, 0, 0.3);
    const hemi = new THREE.HemisphereLight(0xfff1d6, 0x303040, 1.6); this.scene.add(hemi);
    this.spot = new THREE.DirectionalLight(0xffe2b0, 1.6); this.spot.position.set(0, 8, 2); this.scene.add(this.spot);
    this.buildTable();
    this.atlas = makeAtlas();
    this.cardMat = new THREE.MeshLambertMaterial({ map: this.atlas });
    this.partnerMat = new THREE.MeshLambertMaterial({ map: this.atlas, emissive: 0x2bff88, emissiveIntensity: .25 });
    this.peekMat = new THREE.MeshLambertMaterial({ map: this.atlas, emissive: 0xb04bff, emissiveIntensity: .3 });
    this.cards = []; this.pool = [];
    for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(cardGeo(52), this.cardMat); m.visible = false; m.matrixAutoUpdate = true; this.scene.add(m); this.pool.push(m); }
    this.chips = this.buildChips();
    this.figures = SEAT_POS.map(([x, z], i) => this.makeFigure(x, z, i));
    this.tweens = []; this.dirty = true; this.highlight = -1; this.always = location.search.includes("bench");
    this.ring = new THREE.Mesh(new THREE.RingGeometry(.55, .65, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: .8 }));
    this.ring.position.y = .02; this.ring.visible = false; this.scene.add(this.ring);
    this.resize(); addEventListener('resize', () => this.resize());
    this.r.compile(this.scene, this.cam); // warm every material before first frame
    this.last = performance.now(); this.r.setAnimationLoop(t => this.frame(t));
  }
  resize() {
    const w = innerWidth, h = innerHeight; const budget = 1920 * 1080 * 1.1; // device-pixel budget
    const pr = Math.min(devicePixelRatio, Math.sqrt(budget / (w * h)));
    this.r.setPixelRatio(Math.max(.75, pr)); this.r.setSize(w, h, false);
    this.cam.aspect = w / h; this.cam.fov = w / h < 1.5 ? 50 : 42; this.cam.updateProjectionMatrix(); this.dirty = true;
    this.onResize?.();
  }
  // Table, floor and a low back wall. ~7 draws. Lighting for the floor/wall is baked into textures (unlit materials).
  buildTable() {
    const A = 4.2, B = 2.4; // felt half-axes
    const feltMat = new THREE.MeshLambertMaterial({ color: 0x1f6b45, map: feltTexture() });
    const edgeMat = new THREE.MeshLambertMaterial({ color: 0x1f6b45 });
    const felt = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .12, 64).scale(A, 1, B), [edgeMat, feltMat, edgeMat]);
    felt.position.y = -.06; this.scene.add(felt);
    const ellipse = (a, b, y) => new Ellipse3(a, b, y);
    const rail = new THREE.Mesh(new THREE.TubeGeometry(ellipse(A + .16, B + .16, .06), 160, .19, 12, true),
      new THREE.MeshPhongMaterial({ color: 0x4a2a17, map: leatherTexture(), shininess: 38, specular: 0x2a2018 }));
    this.scene.add(rail);
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x6a4024, map: woodTexture() });
    const trim = new THREE.Mesh(new THREE.TubeGeometry(ellipse(A - .02, B - .02, .01), 160, .05, 6, true), woodMat); this.scene.add(trim);
    const apron = new THREE.Mesh(new THREE.CylinderGeometry(1, .92, .7, 64, 1, true).scale(A + .3, 1, B + .3), new THREE.MeshLambertMaterial({ color: 0x24140b, map: woodTexture() }));
    apron.position.y = -.4; this.scene.add(apron);
    // Floor: vertex colours bake a soft light pool under the table.
    const fg = new THREE.PlaneGeometry(44, 44, 22, 22).rotateX(-Math.PI / 2); const pos = fg.attributes.position, col = [];
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i) - 1.5; const d = Math.sqrt(x * x / 1.6 + z * z); const k = .8 * Math.max(.14, 1 - d / 11) ** 1.5; col.push(k, k * .96, k * .9); }
    fg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const floor = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ vertexColors: true, map: floorTexture() }));
    floor.position.y = -1.1; this.scene.add(floor);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 6, 48, 1, true, Math.PI * .5, Math.PI), new THREE.MeshBasicMaterial({ side: THREE.BackSide, map: wallTexture() }));
    wall.scale.z = .85; wall.position.set(0, 1.9, .5); this.scene.add(wall);
    this.felt = felt; this.feltMat = feltMat; this.edgeMat = edgeMat; this.rail = rail; this.floor = floor; this.wall = wall; this.style = null;
  }
  // Venue id -> room style (cash rooms share the look of their story table).
  static STYLE = { backroom: 'backroom', tavern: 'tavern', freeroll: 'tavern', river: 'river', riverroom: 'river', ac: 'ac', acroom: 'ac', vegas: 'vegas', vegasroom: 'vegas' };
  setTheme(t, venueId) {
    this.feltMat.color.set(t.felt); this.edgeMat.color.set(t.felt).multiplyScalar(.6); this.rail.material.color.set(t.rail);
    this.scene.background.set(t.bg); this.scene.fog.color.set(t.bg); this.spot.color.set(t.light ?? 0xffe2b0);
    const style = TableView.STYLE[venueId] || 'default';
    if (style !== this.style) {
      this.style = style;
      for (const [m, make] of [[this.floor, floorTexture], [this.wall, wallTexture]]) { m.material.map?.dispose(); m.material.map = make(style); m.material.needsUpdate = true; }
    }
    this.dirty = true;
  }
  // One instanced draw for every chip. A small shader tweak paints white edge stripes / top inlay over each chip's colour.
  buildChips() {
    const g = new THREE.CylinderGeometry(.11, .11, .04, 20); const [side, top] = chipTextures();
    const mk = map => { const m = new THREE.MeshLambertMaterial({ color: 0xffffff, map });
      m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93,.92,.88), texture2D(map, vMapUv).r);'); };
      return m; };
    const im = new THREE.InstancedMesh(g, [mk(side), mk(top), mk(top)], 400); im.count = 0; this.scene.add(im); return im;
  }
  // Placeholder low-poly figure: one merged-ish group per seat (2 draws). Replaced by Meshy models later.
  makeFigure(x, z, i) {
    const grp = new THREE.Group(); const k = 1.25; grp.position.set(x * k, -.2, z * (i === 0 ? 1.5 : 1.3));
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(.38, .7, 4, 10), new THREE.MeshLambertMaterial({ color: 0x555555 })); body.position.y = .3;
    const head = new THREE.Mesh(new THREE.SphereGeometry(.3, 14, 10), new THREE.MeshLambertMaterial({ color: 0xd9a77c })); head.position.y = 1.1;
    grp.add(body, head); grp.lookAt(0, 0, 0); grp.visible = i !== 0; this.scene.add(grp); return { grp, body, head, model: null };
  }
  setFigure(i, look, modelId) {
    const f = this.figures[i]; f.want = modelId;
    if (f.model) { f.grp.remove(f.model.obj); f.model = null; }
    if (!look) { f.grp.visible = false; this.dirty = true; return; }
    f.grp.visible = i !== 0; f.body.visible = f.head.visible = true;
    f.body.material.color.set(look.body); f.head.material.color.set(look.skin); f.head.scale.setScalar(look.headScale ?? 1); this.dirty = true;
    if (modelId && i !== 0) loadModel(modelId).then(m => {
      if (!m || f.want !== modelId) return;
      if (f.model) f.grp.remove(f.model.obj);
      f.model = m; m.obj.position.y -= 1.0; f.grp.add(m.obj); f.body.visible = f.head.visible = false; this.dirty = true;
    });
  }
  // Render a character's head into a small image for dialogue portraits (cached by caller).
  async portrait(modelId, bg = '#1a1c22') {
    const m = await loadModel(modelId); if (!m) return null;
    const sc = new THREE.Scene(); sc.background = new THREE.Color(bg);
    sc.add(new THREE.HemisphereLight(0xfff1d6, 0x303040, 1.4)); const d = new THREE.DirectionalLight(0xffe2b0, 1.6); d.position.set(1, 2, 3); sc.add(d);
    sc.add(m.obj); m.obj.updateMatrixWorld(true);
    const H = (m.height ?? 1.75) * 1.7, P = m.portrait || { y: .9, size: .2 }; const top = H * (P.y + P.size / 2) + (m.lift || 0), hh = H * P.size;
    const cam = new THREE.PerspectiveCamera(30, 1, .05, 50); const cy = top - hh * .5; cam.position.set(0, cy, hh * 3.2 + .3); cam.lookAt(0, cy, 0);
    const rt = new THREE.WebGLRenderTarget(320, 320); rt.texture.colorSpace = THREE.SRGBColorSpace;
    this.r.setRenderTarget(rt); this.r.render(sc, cam); const px = new Uint8Array(320 * 320 * 4); this.r.readRenderTargetPixels(rt, 0, 0, 320, 320, px); this.r.setRenderTarget(null); rt.dispose();
    const c = document.createElement('canvas'); c.width = c.height = 320; const g = c.getContext('2d'); const img = g.createImageData(320, 320);
    for (let y = 0; y < 320; y++) img.data.set(px.subarray((319 - y) * 1280, (320 - y) * 1280), y * 1280);
    g.putImageData(img, 0, 0); this.dirty = true; return c.toDataURL('image/jpeg', .85);
  }
  seatScreen(i) { // screen position for HTML labels
    const [x, z] = SEAT_POS[i]; const v = new THREE.Vector3(x * 1.16, .05, z * 1.16); if (i === 0) /* pushed out past the cards; real layout comes in the graphics pass */ v.set(-1.9, 0, 2.5);
    v.project(this.cam); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight };
  }
  clearCards() { for (const m of this.pool) m.visible = false; this.cards = []; this.dirty = true; }
  // Place a card; from: deck position; animates into place.
  card(id, face, x, z, opts = {}) {
    const m = this.pool.find(q => !q.visible); if (!m) return null;
    m.geometry = cardGeo(face ? id : 52); m.material = opts.mat === 'partner' ? this.partnerMat : opts.mat === 'peek' ? this.peekMat : this.cardMat;
    m.position.set(0, .3, -.5); m.rotation.set(0, opts.rot ?? 0, 0); m.scale.setScalar(opts.scale ?? 1); m.visible = true;
    this.tween(m.position, { x, y: .01 + (opts.lift ?? 0), z }, 260, opts.delay ?? 0); this.cards.push(m); return m;
  }
  setCardFace(m, id, mat) { m.geometry = cardGeo(id); if (mat) m.material = mat === 'partner' ? this.partnerMat : mat === 'peek' ? this.peekMat : this.cardMat; this.dirty = true; }
  // Chip stacks: piles = [{x,z,amount}]
  setChips(piles) {
    const COL = [0xe8e8e8, 0xc23b3b, 0x2f6fd6, 0x2a9d4a, 0x1b1b1b, 0x8f3fd1, 0xe0b12f]; const VAL = [1, 5, 25, 100, 500, 2500, 10000];
    const mtx = new THREE.Matrix4(), col = new THREE.Color(); let n = 0;
    for (const p of piles) {
      let amt = p.amount, col_i = 0, k = 0;
      for (let v = VAL.length - 1; v >= 0 && n < 400; v--) {
        let c = Math.min(8, Math.floor(amt / VAL[v])); amt -= c * VAL[v];
        for (let j = 0; j < c && n < 400; j++) { mtx.makeTranslation(p.x + (col_i % 3) * .24 - .24, .02 + j * .042, p.z + Math.floor(col_i / 3) * .24); this.chips.setMatrixAt(n, mtx); this.chips.setColorAt(n, col.set(COL[v])); n++; }
        if (c) col_i++; if (col_i > 5) break;
      }
    }
    this.chips.count = n; this.chips.instanceMatrix.needsUpdate = true; if (this.chips.instanceColor) this.chips.instanceColor.needsUpdate = true; this.dirty = true;
  }
  setTurn(i) { if (i === this.highlight) return; this.highlight = i; this.ring.visible = i > 0; if (i >= 0) { const [x, z] = SEAT_POS[i]; this.ring.position.set(x * .62, .02, z * .62); } this.dirty = true; }
  tween(obj, to, ms, delay = 0) { const from = {}; for (const k in to) from[k] = obj[k]; this.tweens.push({ obj, from, to, t0: performance.now() + delay, ms }); this.dirty = true; }
  frame(t) {
    const dt = Math.min(.1, (t - this.last) / 1000); this.last = t; let anim = false;
    for (const f of this.figures) if (f.model?.mixer && f.grp.visible) { f.model.mixer.update(dt); anim = true; }
    if (anim) this.dirty = true;
    if (this.tweens.length) {
      this.tweens = this.tweens.filter(tw => { const u = Math.min(1, Math.max(0, (t - tw.t0) / tw.ms)); const e = 1 - (1 - u) ** 3; for (const k in tw.to) tw.obj[k] = tw.from[k] + (tw.to[k] - tw.from[k]) * e; return u < 1; });
      this.dirty = true;
    }
    // Render only when something changed: a still table costs ~0 GPU (battery + thermals on laptops).
    if (this.dirty || this.always) { this.r.render(this.scene, this.cam); this.dirty = false; }
    this.onFrame?.(t);
  }
}
