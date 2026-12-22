// Un'unica scorta di tavole: sono sempre le stesse a diventare tavolo, libreria, casa.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { tavolaZ, TAVOLE } from './furniture.js';

const N = 56, S = 4;

class Piece {
  constructor(template, material, seed, r) {
    const g = new THREE.BufferGeometry();
    this.normal = template.attributes.normal.array;
    this.sign = Float32Array.from(template.attributes.position.array, Math.sign);
    this.pos = new THREE.BufferAttribute(new Float32Array(this.sign.length), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos);
    g.setAttribute('normal', template.attributes.normal);
    if (seed) {
      const a = new Float32Array(this.sign.length);
      for (let i = 0; i < a.length; i += 3) a.set(seed, i);
      g.setAttribute('aSeed', new THREE.BufferAttribute(a, 3));
    }
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.r = r;
    this.size = [0, 0, 0]; this.done = [-1, -1, -1];
    this.target = null; this.delay = 0; this.burst = null;
    this.mesh.visible = false;
  }
  write() {
    const [l, w, t] = this.size, d = this.done;
    if (Math.abs(l - d[0]) + Math.abs(w - d[1]) + Math.abs(t - d[2]) < 1e-5) return;
    this.done = [l, w, t];
    const r = Math.min(this.r, l / 2, w / 2, t / 2), h = [l / 2 - r, t / 2 - r, w / 2 - r];
    const a = this.pos.array;
    for (let i = 0; i < a.length; i++) a[i] = this.sign[i] * h[i % 3] + this.normal[i] * r;
    this.pos.needsUpdate = true;
  }
  snap(t) { this.size = [t.l, t.w, t.t]; this.mesh.position.copy(t.p); this.mesh.quaternion.copy(t.q); }
  update(dt, rate) {
    const m = this.mesh, k = 1 - Math.exp(-dt * rate);
    if (this.burst) {
      m.position.lerp(this.burst.p, 1 - Math.exp(-dt * 7)); m.quaternion.slerp(this.burst.q, 1 - Math.exp(-dt * 5));
    }
    if (this.delay > 0) { this.delay -= dt; if (this.delay <= 0) this.burst = null; this.write(); return; }
    this.burst = null;
    const t = this.target;
    if (t) {
      m.position.lerp(t.p, k); m.quaternion.slerp(t.q, k);
      this.size = [this.size[0] + (t.l - this.size[0]) * k, this.size[1] + (t.w - this.size[1]) * k, this.size[2] + (t.t - this.size[2]) * k];
    } else this.size = this.size.map((v) => v * (1 - k));
    m.visible = Math.min(...this.size) > 0.0012;
    this.write();
  }
}

export class Boards {
  constructor(wood, cloth) {
    this.group = new THREE.Group();
    const tpl = new RoundedBoxGeometry(1, 1, 1, 2, 0.1), soft = new RoundedBoxGeometry(1, 1, 1, S, 0.1);
    const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); };
    this.wood = Array.from({ length: N }, (_, i) => new Piece(tpl, wood,
      // le prime tavole portano la venatura del punto esatto del tronco da cui sono uscite
      i < TAVOLE ? [0, tavolaZ(i), 0] : [rnd(i, 1) * 6, (rnd(i, 2) > 0.5 ? 1 : -1) * (0.08 + rnd(i, 3) * 0.35), (rnd(i, 4) - 0.5) * 0.25], 0.0035));
    this.soft = cloth.map((m) => new Piece(soft, m, null, 0.05));
    for (const p of [...this.wood, ...this.soft]) this.group.add(p.mesh);
    this.rate = 6;
  }
  to(layout, { snap = false } = {}) {
    this.wood.forEach((p, i) => { p.target = layout.wood[i] || null; if (snap && p.target && !p.mesh.visible) p.snap(p.target); });
    this.soft.forEach((p, i) => {
      p.target = layout.soft?.[i] || null; if (p.target) p.r = p.target.r;
      if (p.target && !p.mesh.visible) { p.mesh.position.copy(p.target.p).add(new THREE.Vector3(0, 0.7, 0)); p.mesh.quaternion.copy(p.target.q); }
    });
  }
  // il mobile si smonta in aria e le tavole trovano il nuovo posto
  morph(layout, h = 1) {
    this.to(layout);
    this.wood.forEach((p, i) => {
      if (!p.mesh.visible) { p.delay = 0.35 + i * 0.012; if (p.target) { p.mesh.position.set(p.target.p.x * 1.5, h * 0.6 + 0.5, p.target.p.z * 1.5 - 0.3); p.mesh.quaternion.copy(p.target.q); } return; }
      const a = i * 2.4, b = p.mesh.position.clone();
      b.x = b.x * 1.25 + Math.cos(a) * 0.32; b.z = b.z * 1.25 + Math.sin(a) * 0.32; b.y = b.y * 0.8 + 0.4 + (i % 5) * 0.09;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(a) * 0.5, Math.cos(a) * 0.6, Math.sin(a * 2) * 0.4)).multiply(p.mesh.quaternion);
      p.burst = { p: b, q }; p.delay = 0.32 + i * 0.013;
    });
    this.soft.forEach((p) => { p.delay = p.target ? 0.9 : 0; });
  }
  hide() { for (const p of [...this.wood, ...this.soft]) { p.target = null; p.size = [0, 0, 0]; p.delay = 0; p.burst = null; p.mesh.visible = false; } }
  update(dt) { for (const p of this.wood) p.update(dt, this.rate); for (const p of this.soft) p.update(dt, 7); }
}
