// Il tronco: mesh chiusa che si può tagliare davvero, con un piano qualsiasi.
import * as THREE from 'three';

export const R = 0.55, LEN = 2.4;
const STRIDE = 7; // posizione 3, normale 3, corteccia 1

function noise1(a, x) {
  return Math.sin(a * 3 + x * 1.7) * 0.5 + Math.sin(a * 5 - x * 2.3 + 1) * 0.3 + Math.sin(a * 2 + x * 4.1 + 2) * 0.2;
}

export function buildLog(seg = 144, rows = 44) {
  const P = [], at = (j, i) => {
    const x = (j / rows - 0.5) * LEN, a = (i / seg) * Math.PI * 2;
    const ridge = Math.abs(Math.sin(a * 17 + Math.sin(x * 3 + a * 2) * 1.6)) * 0.016 + Math.sin(a * 41 + x * 9) * 0.004;
    const r = (R - 0.02) * (1 - 0.05 * (x / LEN)) + noise1(a, x) * 0.022 + ridge;
    return new THREE.Vector3(x, Math.cos(a) * r, Math.sin(a) * r);
  };
  for (let j = 0; j <= rows; j++) { P.push([]); for (let i = 0; i < seg; i++) P[j].push(at(j, i)); }
  const N = P.map((row, j) => row.map((_, i) => {
    const dx = P[Math.min(rows, j + 1)][i].clone().sub(P[Math.max(0, j - 1)][i]);
    const da = P[j][(i + 1) % seg].clone().sub(P[j][(i + seg - 1) % seg]);
    return da.cross(dx).normalize();
  }));
  const out = [];
  const v = (p, n, b) => out.push(p.x, p.y, p.z, n.x, n.y, n.z, b);
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) {
    const k = (i + 1) % seg;
    const q = [[j, i], [j + 1, k], [j + 1, i], [j, i], [j, k], [j + 1, k]];
    for (const [a, b] of q) v(P[a][b], N[a][b], 1);
  }
  for (const [j, s] of [[0, -1], [rows, 1]]) {
    const n = new THREE.Vector3(s, 0, 0), c = new THREE.Vector3(P[j][0].x, 0, 0);
    for (let i = 0; i < seg; i++) {
      const a = P[j][i], b = P[j][(i + 1) % seg];
      v(c, n, 0); s > 0 ? (v(a, n, 0), v(b, n, 0)) : (v(b, n, 0), v(a, n, 0));
    }
  }
  return new Float32Array(out);
}

// Divide una zuppa di triangoli col piano n·p = d e chiude le due facce.
export function slice(src, n, d) {
  const A = [], B = [], seg = [];
  const tri = STRIDE * 3;
  const put = (dst, a) => { for (let k = 0; k < STRIDE; k++) dst.push(a[k]); };
  const ds = [0, 0, 0];
  for (let o = 0; o < src.length; o += tri) {
    let pos = 0;
    for (let k = 0; k < 3; k++) {
      const q = o + k * STRIDE;
      ds[k] = src[q] * n.x + src[q + 1] * n.y + src[q + 2] * n.z - d;
      if (ds[k] >= 0) pos++;
    }
    if (pos === 3 || pos === 0) { const dst = pos ? A : B; for (let k = 0; k < tri; k++) dst.push(src[o + k]); continue; }
    const pa = [], pb = [], cut = [];
    for (let k = 0; k < 3; k++) {
      const m = (k + 1) % 3, i = o + k * STRIDE, j = o + m * STRIDE;
      const vi = src.subarray(i, i + STRIDE);
      (ds[k] >= 0 ? pa : pb).push(vi);
      if (ds[k] >= 0 !== ds[m] >= 0) {
        const t = ds[k] / (ds[k] - ds[m]), w = new Array(STRIDE);
        for (let c = 0; c < STRIDE; c++) w[c] = src[i + c] + (src[j + c] - src[i + c]) * t;
        pa.push(w); pb.push(w); cut.push(w);
      }
    }
    for (const [poly, dst] of [[pa, A], [pb, B]])
      for (let k = 1; k < poly.length - 1; k++) { put(dst, poly[0]); put(dst, poly[k]); put(dst, poly[k + 1]); }
    seg.push(cut);
  }
  if (seg.length) {
    const c = [0, 0, 0];
    for (const [a, b] of seg) for (let k = 0; k < 3; k++) c[k] += (a[k] + b[k]) / 2 / seg.length;
    for (const [dst, s] of [[A, -1], [B, 1]]) {
      const nx = n.x * s, ny = n.y * s, nz = n.z * s;
      const V = (p) => dst.push(p[0], p[1], p[2], nx, ny, nz, 0);
      for (const [a, b] of seg) {
        const ux = a[0] - c[0], uy = a[1] - c[1], uz = a[2] - c[2], wx = b[0] - c[0], wy = b[1] - c[1], wz = b[2] - c[2];
        const o = (uy * wz - uz * wy) * nx + (uz * wx - ux * wz) * ny + (ux * wy - uy * wx) * nz;
        V(c); if (o > 0) { V(a); V(b); } else { V(b); V(a); }
      }
    }
  }
  return [new Float32Array(A), new Float32Array(B)];
}

function geometry(soup) {
  const g = new THREE.BufferGeometry(), ib = new THREE.InterleavedBuffer(soup, STRIDE);
  g.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0));
  g.setAttribute('normal', new THREE.InterleavedBufferAttribute(ib, 3, 3));
  g.setAttribute('aBark', new THREE.InterleavedBufferAttribute(ib, 1, 6));
  return g; // aSeed assente = (0,0,0)
}

const MAX_PIECES = 12;

export class Log {
  constructor(material) {
    this.material = material;
    this.group = new THREE.Group();
    this.full = buildLog();
    this.pieces = [];
    this.depth = null;
    this.reset();
  }
  add(soup, p, q) {
    const mesh = new THREE.Mesh(geometry(soup), this.material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.position.copy(p); mesh.quaternion.copy(q);
    this.group.add(mesh);
    const piece = { mesh, soup, p: p.clone(), q: q.clone() };
    this.pieces.push(piece);
    return piece;
  }
  clear() { for (const k of this.pieces) { this.group.remove(k.mesh); k.mesh.geometry.dispose(); } this.pieces = []; }
  reset() { this.clear(); this.closing = false; this.depth = null; this.add(this.full, new THREE.Vector3(), new THREE.Quaternion()); }
  get cuts() { return this.pieces.length - 1; }
  recompose() {
    if (this.pieces.length < 2) return;
    this.closing = true;
    for (const k of this.pieces) { k.p.set(0, 0, 0); k.q.identity(); }
  }

  // a, b in coordinate NDC; ritorna i punti colpiti (mondo) o null
  cut(a, b, camera) {
    if (this.closing || this.depth !== null || this.pieces.length >= MAX_PIECES) return null;
    this.group.updateMatrixWorld(true);
    const inv = this.group.matrixWorld.clone().invert();
    const eye = camera.position.clone().applyMatrix4(inv);
    const dir = (p) => new THREE.Vector3(p.x, p.y, 0.5).unproject(camera).applyMatrix4(inv).sub(eye).normalize();
    const da = dir(a), db = dir(b);
    const n = da.clone().cross(db).normalize();
    if (!isFinite(n.x) || n.lengthSq() < 0.5) return null;
    const view = da.clone().add(db).normalize();
    const ray = new THREE.Raycaster(), pts = [];
    const hit = new Map();
    for (let i = 0; i <= 14; i++) {
      ray.setFromCamera({ x: a.x + (b.x - a.x) * i / 14, y: a.y + (b.y - a.y) * i / 14 }, camera);
      const h = ray.intersectObjects(this.pieces.map((k) => k.mesh), false)[0];
      if (h) { pts.push(h.point); hit.set(h.object, (hit.get(h.object) || 0) + 1); }
    }
    const targets = this.pieces.filter((k) => (hit.get(k.mesh) || 0) >= 2);
    if (!targets.length) return null;
    const mid = pts[pts.length >> 1].clone().applyMatrix4(inv);
    const pivot = mid.clone().addScaledVector(view, 0.45);
    const first = this.pieces.length === 1;
    const angle = first ? 0.3 : 0.24, gap = first ? 0.07 : 0.06;
    let done = false;
    for (const k of targets) {
      const iq = k.q.clone().invert();
      const ln = n.clone().applyQuaternion(iq);
      const ld = ln.dot(eye.clone().sub(k.p).applyQuaternion(iq));
      const [A, B] = slice(k.soup, ln, ld);
      if (A.length < 60 || B.length < 60) continue;
      this.group.remove(k.mesh); k.mesh.geometry.dispose();
      this.pieces.splice(this.pieces.indexOf(k), 1);
      for (const [soup, s] of [[A, 1], [B, -1]]) {
        const piece = this.add(soup, k.mesh.position, k.mesh.quaternion);
        // si apre "a macchia aperta", come un libro col dorso lontano da chi guarda
        const axis = n.clone().multiplyScalar(-s).cross(view.clone().negate()).normalize();
        const dq = new THREE.Quaternion().setFromAxisAngle(axis, angle);
        piece.q.copy(dq).multiply(k.q).normalize();
        piece.p.copy(k.p).sub(pivot).applyQuaternion(dq).add(pivot).addScaledVector(n, s * gap);
      }
      done = true;
    }
    return done ? pts : null;
  }

  // taglio longitudinale a profondità d: resta la parte dietro alla lama
  setDepth(d) {
    if (d !== null && this.depth !== null && Math.abs(d - this.depth) < 0.0012) return;
    if (d === null) { if (this.depth !== null) this.reset(); return; }
    this.clear(); this.closing = false;
    this.depth = d;
    if (d <= -R) return;
    const s = d >= R + 0.02 ? this.full : slice(this.full, new THREE.Vector3(0, 0, 1), d)[1];
    if (s.length) this.add(s, new THREE.Vector3(), new THREE.Quaternion());
  }

  update(dt) {
    const k = 1 - Math.exp(-dt * (this.closing ? 9 : 4.5));
    let far = 0;
    for (const o of this.pieces) {
      o.mesh.position.lerp(o.p, k); o.mesh.quaternion.slerp(o.q, k);
      far = Math.max(far, o.mesh.position.distanceTo(o.p) + o.mesh.quaternion.angleTo(o.q));
    }
    if (this.closing && far < 0.004) this.reset();
  }
}
