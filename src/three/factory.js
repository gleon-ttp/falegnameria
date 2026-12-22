// Il capannone: la sega multilame a telaio, un centro di lavoro CNC, cataste di tavole.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tavolaZ, TAVOLE, TK } from './furniture.js';
import { LEN } from './log.js';

const std = (color, roughness, metalness = 0, extra) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const M = {
  vernice: std('#c9cdca', 0.42, 0.15), scuro: std('#23272b', 0.5, 0.3), acciaio: std('#c3c7cc', 0.24, 1), ghisa: std('#565b60', 0.55, 0.85),
  blu: std('#1d3f9e', 0.4, 0.15), giallo: std('#e2ae17', 0.55, 0.05), rosso: std('#b3201a', 0.4), gomma: std('#141517', 0.9),
};
// unisce i pezzi per materiale: tante forme, poche chiamate alla GPU
class Kit {
  constructor() { this.g = new Map(); }
  put(mat, geo, x, y, z, rx = 0, ry = 0, rz = 0) {
    geo = geo.index ? geo.toNonIndexed() : geo;
    geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
    if (!this.g.has(mat)) this.g.set(mat, []); this.g.get(mat).push(geo); return this;
  }
  box(mat, w, h, d, x, y, z, r = 0.012) { return this.put(mat, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), x, y, z); }
  cyl(mat, r, l, x, y, z, axis = 'y', seg = 28) { return this.put(mat, new THREE.CylinderGeometry(r, r, l, seg), x, y, z, axis === 'z' ? Math.PI / 2 : 0, 0, axis === 'x' ? Math.PI / 2 : 0); }
  build(into) {
    for (const [mat, list] of this.g) { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = m.receiveShadow = true; into.add(m); }
    return into;
  }
}

export const BANCO = 1.12; // altezza del centro del tronco

export function segatrice() {
  const g = new THREE.Group(), base = new Kit();
  for (const s of [-1, 1]) {
    base.box(M.ghisa, 6.4, 0.16, 0.14, 0, 0.32, s * 0.98).box(M.acciaio, 6.4, 0.03, 0.05, 0, 0.415, s * 0.98, 0.004);
    for (let i = -3; i <= 3; i++) base.box(M.scuro, 0.12, 0.26, 0.2, i, 0.13, s * 0.98);
  }
  for (const x of [-1.02, -0.34, 0.34, 1.02]) {   // culle del tronco
    base.box(M.scuro, 0.12, 0.2, 1.7, x, 0.3, 0);
    for (const s of [-1, 1]) base.put(M.ghisa, new RoundedBoxGeometry(0.09, 0.34, 0.05, 2, 0.01), x, 0.55, s * 0.36, s * 0.75).cyl(M.acciaio, 0.02, 0.4, x, 0.46, s * 0.5);
  }
  base.build(g);

  const portale = new THREE.Group(), k = new Kit();
  for (const s of [-1, 1]) {
    k.box(M.vernice, 0.62, 1.95, 0.34, 0, 1.42, s * 1.02, 0.03).box(M.blu, 0.64, 0.5, 0.35, 0, 2.05, s * 1.02, 0.02).box(M.scuro, 0.72, 0.12, 0.42, 0, 0.47, s * 1.02);
    for (const x of [-0.24, 0.24]) k.cyl(M.gomma, 0.07, 0.06, x, 0.46, s * 1.02, 'z');
    for (let i = 0; i < 7; i++) k.box(M.scuro, 0.36, 0.014, 0.01, 0, 0.75 + i * 0.045, s * 1.192, 0.003); // feritoie
    for (const x of [-0.27, 0.27]) for (const y of [0.62, 1.7, 2.32]) k.cyl(M.acciaio, 0.012, 0.012, x, y, s * 1.194, 'z', 6);
    k.box(M.acciaio, 0.05, 1.6, 0.05, 0.12, 1.25, s * 0.76, 0.006).box(M.acciaio, 0.05, 1.6, 0.05, -0.12, 1.25, s * 0.76, 0.006); // guide
  }
  k.box(M.vernice, 0.62, 0.34, 2.38, 0, 2.5, 0, 0.03).box(M.giallo, 0.63, 0.05, 2.0, 0, 2.31, 0, 0.004);
  k.cyl(M.blu, 0.19, 0.5, 0, 2.85, -0.42, 'z').cyl(M.ghisa, 0.2, 0.05, 0, 2.85, -0.15, 'z').cyl(M.acciaio, 0.26, 0.05, 0, 2.85, 0.2, 'z').cyl(M.scuro, 0.05, 0.6, 0, 2.85, 0.02, 'z');
  for (let i = 0; i < 9; i++) k.box(M.blu, 0.36, 0.012, 0.012, 0, 2.85 + 0.19 * Math.cos(i * 0.7), -0.42 + (i - 4) * 0.05, 0.003);
  k.cyl(M.scuro, 0.09, 1.3, -0.2, 3.1, 0.7); // aspirazione
  k.box(M.scuro, 0.08, 0.42, 0.34, 0.36, 1.55, 1.1, 0.012).cyl(M.rosso, 0.028, 0.03, 0.41, 1.41, 1.19, 'x').cyl(M.giallo, 0.04, 0.012, 0.403, 1.41, 1.19, 'x');
  k.build(portale);
  const schermo = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.17), new THREE.MeshBasicMaterial({ color: '#8fc4ff' }));
  schermo.position.set(0.402, 1.62, 1.1); schermo.rotation.y = Math.PI / 2; portale.add(schermo);

  const telaio = new THREE.Group(), f = new Kit();
  f.box(M.ghisa, 0.16, 0.13, 1.42, 0, BANCO + 0.79, 0).box(M.ghisa, 0.16, 0.11, 1.42, 0, BANCO - 0.74, 0);
  for (let i = 0; i <= TAVOLE; i++) {
    const z = tavolaZ(0) + TK / 2 - i * TK;
    f.box(M.acciaio, 0.11, 1.46, 0.0045, 0, BANCO + 0.02, z, 0.001).box(M.scuro, 0.05, 0.08, 0.02, 0, BANCO + 0.7, z, 0.003);
    for (let j = 0; j < 24; j++) f.put(M.acciaio, new THREE.ConeGeometry(0.018, 0.03, 3), 0.062, BANCO - 0.6 + j * 0.052, z, 0, 0, -Math.PI / 2);
  }
  f.build(telaio); portale.add(telaio); g.add(portale);
  return { group: g, portale, telaio };
}

function catasta(rows, cols, L, seed) {
  const list = []; const rnd = (i) => { const v = Math.sin(i * 91.7 + seed * 17.3) * 43758.5; return v - Math.floor(v); };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const l = L * (0.94 + rnd(r * 9 + c) * 0.06), g = new RoundedBoxGeometry(l, 0.045, 0.235, 1, 0.003);
    g.translate((rnd(r + c * 5) - 0.5) * 0.08, 0.16 + r * 0.072, (c - (cols - 1) / 2) * 0.25);
    const n = g.attributes.position.count, s = new Float32Array(n * 3), v = [rnd(r * 3 + c * 7) * 6, 0.1 + rnd(r + c * 3) * 0.4 - r * 0.07, rnd(c + r * 2) * 0.3 - c * 0.25];
    for (let i = 0; i < n; i++) s.set(v, i * 3); g.setAttribute('aSeed', new THREE.BufferAttribute(s, 3)); list.push(g);
  }
  return mergeGeometries(list);
}

function cnc() {
  const g = new THREE.Group(), k = new Kit();
  k.box(M.vernice, 3.6, 0.62, 1.7, 0, 0.31, 0, 0.03).box(M.scuro, 3.5, 0.06, 1.6, 0, 0.67, 0).box(M.blu, 3.62, 0.1, 1.72, 0, 0.12, 0, 0.01);
  for (let i = 0; i < 6; i++) k.box(M.acciaio, 0.1, 0.05, 1.5, -1.5 + i * 0.6, 0.72, 0, 0.004);
  k.box(M.scuro, 0.5, 1.5, 0.4, 2.3, 0.75, 0.7, 0.02);
  k.build(g);
  const ponte = new THREE.Group(), p = new Kit();
  for (const s of [-1, 1]) p.box(M.vernice, 0.4, 1.15, 0.16, 0, 1.0, s * 0.96, 0.02);
  p.box(M.vernice, 0.42, 0.36, 2.08, 0, 1.55, 0, 0.03).box(M.blu, 0.43, 0.1, 2.0, 0, 1.6, 0, 0.006);
  p.build(ponte);
  const testa = new THREE.Group(), t = new Kit();
  t.box(M.scuro, 0.26, 0.6, 0.3, 0.3, 1.38, 0, 0.02).cyl(M.acciaio, 0.05, 0.22, 0.3, 1.0, 0).cyl(M.acciaio, 0.014, 0.14, 0.3, 0.84, 0);
  t.build(testa); ponte.add(testa); g.add(ponte);
  return { group: g, ponte, testa };
}

export function capannone(woodMat) {
  const g = new THREE.Group();
  const pile = [[4, 9, 3, 3.1, -0.4, -6.2, 0.12, 1], [4, 14, 4, 3.4, 4.2, -5.4, -0.2, 2], [3, 11, 4, 3.2, -6.2, -2.6, 1.3, 3], [4, 8, 3, 3, -4.9, -6.4, 0.35, 4]];
  for (const [, r, c, L, x, z, ry, s] of pile) {
    const m = new THREE.Mesh(catasta(r, c, L, s), woodMat); m.position.set(x, 0, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; g.add(m);
    const k = new Kit(); for (let i = -1; i <= 1; i++) k.box(M.scuro, 0.1, 0.13, c * 0.26, i * L * 0.4, 0.065, 0, 0.004);
    const f = k.build(new THREE.Group()); f.position.copy(m.position); f.rotation.y = ry; g.add(f);
  }
  const c = cnc(); c.group.position.set(2.2, 0, -8.6); c.group.rotation.y = -0.25; g.add(c.group);
  const righe = new Kit(); // corsie a terra
  righe.put(M.giallo, new THREE.PlaneGeometry(16, 0.09), 0, 0.004, -2.3, -Math.PI / 2).put(M.giallo, new THREE.PlaneGeometry(16, 0.09), 0, 0.004, 2.5, -Math.PI / 2);
  righe.build(g);
  return { group: g, cnc: c };
}

// abiti appesi: sezione ellittica con pieghe che si aprono verso il basso
export function abiti() {
  const g = new THREE.Group(), col = ['#d9d3c6', '#2c3e6b', '#8b8f8c', '#efece4', '#5b4a3d', '#3c4744', '#b9a88d', '#1f2430'];
  const items = [];
  for (let n = 0; n < 12; n++) {
    const pos = [], idx = [], U = 96, W = 22, len = 0.82 + ((n * 37) % 5) * 0.07;
    for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++) {
      const v = j / W, a = i / U * Math.PI * 2, sp = Math.min(1, v * 7), fold = Math.sin(a * 6 + n * 2 + v * 1.4) * (0.002 + v * 0.008);
      const rz = 0.05 + 0.165 * Math.sqrt(sp) + v * 0.012, rx = (0.012 + 0.02 * sp + fold * 0.9);
      pos.push(Math.cos(a) * rx, -v * len - (1 - Math.sqrt(sp)) * -0.03, Math.sin(a) * rz + fold);
    }
    for (let j = 0; j < W; j++) for (let i = 0; i < U; i++) { const p = j * (U + 1) + i; idx.push(p, p + U + 1, p + 1, p + 1, p + U + 1, p + U + 2); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, std(col[n % col.length], 0.95, 0, { side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true;
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0028, 6, 18, 4.2), M.acciaio); h.rotation.y = Math.PI / 2; h.position.y = 0.035;
    const it = new THREE.Group(); it.add(m, h); g.add(it); items.push(it);
  }
  g.userData.items = items; return g;
}
export const maniglia = M.scuro;
