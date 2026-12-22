// Una scorta fissa di pezzi che si ricombinano: le stesse tavole diventano mobili diversi.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { tavolaZ, TAVOLE } from './furniture.js';

class Piece {
  constructor(tpl, material, seed, r) {
    const g = new THREE.BufferGeometry();
    this.normal = tpl.attributes.normal.array;
    this.sign = Float32Array.from(tpl.attributes.position.array, Math.sign);
    this.pos = new THREE.BufferAttribute(new Float32Array(this.sign.length), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('normal', tpl.attributes.normal);
    if (seed) {
      const a = new Float32Array(this.sign.length); for (let i = 0; i < a.length; i += 3) a.set(seed, i);
      g.setAttribute('aSeed', new THREE.BufferAttribute(a, 3));
    }
    const m = this.mesh = new THREE.Mesh(g, material);
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = false;
    this.r = r; this.size = [0, 0, 0]; this.done = [-1, -1, -1]; this.target = null; this.delay = 0; this.burst = null;
  }
  write() {
    const [l, w, t] = this.size, d = this.done;
    if (Math.abs(l - d[0]) + Math.abs(w - d[1]) + Math.abs(t - d[2]) < 1e-5) return;
    this.done = [l, w, t];
    const r = Math.min(this.r, l / 2, w / 2, t / 2), h = [l / 2 - r, t / 2 - r, w / 2 - r], a = this.pos.array;
    for (let i = 0; i < a.length; i++) a[i] = this.sign[i] * h[i % 3] + this.normal[i] * r;
    this.pos.needsUpdate = true;
  }
  snap(t) { this.delay = 0; this.burst = null; this.size = t ? [t.l, t.w, t.t] : [0, 0, 0]; if (t) { this.mesh.position.copy(t.p); this.mesh.quaternion.copy(t.q); } }
  update(dt, rate) {
    const m = this.mesh, k = 1 - Math.exp(-dt * rate);
    if (this.burst) { m.position.lerp(this.burst.p, 1 - Math.exp(-dt * 7)); m.quaternion.slerp(this.burst.q, 1 - Math.exp(-dt * 5)); }
    if (this.delay > 0) { this.delay -= dt; this.write(); return; }
    this.burst = null;
    const t = this.target;
    if (t) {
      m.position.lerp(t.p, k); m.quaternion.slerp(t.q, k);
      this.size = [this.size[0] + (t.l - this.size[0]) * k, this.size[1] + (t.w - this.size[1]) * k, this.size[2] + (t.t - this.size[2]) * k];
    } else this.size = this.size.map((v) => v * (1 - k));
    m.visible = Math.min(...this.size) > 0.0012; this.write();
  }
}

export class Boards {
  constructor(wood, metal, cloth) {
    this.group = new THREE.Group();
    const tpl = new RoundedBoxGeometry(1, 1, 1, 2, 0.1), soft = new RoundedBoxGeometry(1, 1, 1, 4, 0.1);
    const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); };
    this.k = {
      wood: Array.from({ length: 56 }, (_, i) => new Piece(tpl, wood,
        i < TAVOLE ? [0, tavolaZ(i), 0] : [rnd(i, 1) * 6, (rnd(i, 2) > 0.5 ? 1 : -1) * (0.08 + rnd(i, 3) * 0.35), (rnd(i, 4) - 0.5) * 0.25], 0.0022)),
      metal: Array.from({ length: 6 }, () => new Piece(tpl, metal, null, 0.006)),
      soft: Array.from({ length: 8 }, (_, i) => new Piece(soft, cloth[i % cloth.length], null, 0.022)),
    };
    this.all = Object.values(this.k).flat();
    for (const p of this.all) this.group.add(p.mesh);
    this.rate = 6;
  }
  to(lay, { snap = false } = {}) {
    for (const [k, list] of Object.entries(this.k)) list.forEach((p, i) => {
      const n = lay[k]?.[i] || null; p.target = n; if (n?.r) p.r = n.r;
      if (snap) p.snap(n); else if (n && !p.mesh.visible && !p.delay) { p.mesh.position.copy(n.p); p.mesh.quaternion.copy(n.q); }
    });
  }
  // il mobile si smonta in aria e le tavole trovano il nuovo posto
  morph(lay, h = 1) {
    this.to(lay);
    this.all.forEach((p, i) => {
      const a = i * 2.4;
      if (!p.mesh.visible) { p.delay = 0.35 + (i % 56) * 0.012; if (p.target) { p.mesh.position.set(p.target.p.x * 1.5, h * 0.6 + 0.5, p.target.p.z * 1.5 - 0.3); p.mesh.quaternion.copy(p.target.q); } return; }
      const b = p.mesh.position.clone();
      b.x = b.x * 1.25 + Math.cos(a) * 0.3; b.z = b.z * 1.25 + Math.sin(a) * 0.3; b.y = b.y * 0.8 + 0.35 + (i % 5) * 0.08;
      p.burst = { p: b, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(a) * 0.5, Math.cos(a) * 0.6, Math.sin(a * 2) * 0.4)).multiply(p.mesh.quaternion) };
      p.delay = 0.32 + (i % 56) * 0.013;
    });
  }
  update(dt) { for (const p of this.all) p.update(dt, this.rate); }
}
