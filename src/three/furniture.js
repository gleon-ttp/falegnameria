// Ogni mobile è un elenco di tavole: lunghezza (lungo la fibra), larghezza, spessore,
// posizione e verso. Misure in metri, pavimento a y = 0.
import * as THREE from 'three';
import { R, LEN } from './log.js';

const basis = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(
  new THREE.Matrix4().makeBasis(new THREE.Vector3(...x), new THREE.Vector3(...y), new THREE.Vector3(...z)));
const O = {
  x: basis([1, 0, 0], [0, 1, 0], [0, 0, 1]),    // piano, fibra lungo X
  xf: basis([1, 0, 0], [0, 0, 1], [0, -1, 0]),  // di coltello, fronte
  y: basis([0, 1, 0], [-1, 0, 0], [0, 0, 1]),   // montante, spessore su X
  yf: basis([0, 1, 0], [0, 0, 1], [1, 0, 0]),   // verticale, fronte
  z: basis([0, 0, 1], [0, 1, 0], [-1, 0, 0]),   // piano, fibra lungo Z
  zf: basis([0, 0, 1], [1, 0, 0], [0, 1, 0]),   // di coltello, fianco
};
const part = (l, w, t, x, y, z, o, rot) => {
  const q = O[o].clone();
  if (rot) q.premultiply(rot);
  return { l, w, t, p: new THREE.Vector3(x, y, z), q };
};
const euler = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));

export const TAVOLE = 13;
const TK = (2 * R - 0.1) / TAVOLE;
export const tavolaZ = (i) => (TAVOLE / 2 - 0.5 - i) * TK; // dalla prima segata all'ultima

export function boule(matrix, spread) {
  const rq = new THREE.Quaternion().setFromRotationMatrix(matrix);
  return Array.from({ length: TAVOLE }, (_, i) => {
    const z = tavolaZ(i), w = 2 * Math.sqrt(Math.max(0.01, (R - 0.05) ** 2 - z * z));
    const p = part(LEN * 0.985, w, TK * 0.86, 0, 0, z + spread * (z * 1.5 + 0.12), 'xf');
    p.p.applyMatrix4(matrix); p.q.premultiply(rq);
    return p;
  });
}

function tavolo({ L, P, H }) {
  const t = 0.04, n = 5, out = [], leg = H - t, ix = L / 2 - 0.17, iz = P / 2 - 0.13;
  for (let i = 0; i < n; i++) out.push(part(L, P / n - 0.0015, t, 0, H - t / 2, (i - 2) * P / n, 'x'));
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    out.push(part(leg + 0.004, 0.075, 0.06, sx * (ix + 0.035), leg / 2, sz * (iz + 0.02), 'y', euler(-sz * 0.055, 0, sx * 0.095)));
  for (const s of [-1, 1]) out.push(part(2 * ix, 0.085, 0.024, 0, leg - 0.044, s * iz, 'xf'));
  for (const s of [-1, 1]) out.push(part(2 * iz, 0.085, 0.024, s * ix, leg - 0.044, 0, 'zf'));
  return { wood: out };
}

function libreria({ L, P, H }) {
  const t = 0.028, out = [], bays = Math.max(3, Math.round(H / 0.36)), foot = 0.06;
  const step = (H - foot - t) / bays, inner = L - 2 * t;
  for (const s of [-1, 1]) out.push(part(H, P, t, s * (L / 2 - t / 2), H / 2, 0, 'y'));
  for (let i = 0; i <= bays; i++) out.push(part(inner, P - 0.004, t, 0, foot + t / 2 + i * step, 0, 'x'));
  const cols = Math.max(2, Math.round(L / 0.55));
  for (let i = 0; i < bays; i++) for (let c = 1; c < cols; c++) {
    if ((i * 2 + c) % 3 === 0 && cols > 2) continue; // vani di larghezza diversa
    const x = -inner / 2 + inner * (c + (i % 2 ? 0.22 : -0.16)) / cols;
    out.push(part(step - t, P - 0.012, 0.022, x, foot + t + i * step + (step - t) / 2, 0, 'y'));
  }
  return { wood: out.slice(0, 56) };
}

function madia({ L, P, H, open = 0 }) {
  const t = 0.026, foot = 0.16, h = H - foot, out = [], doors = 4, slats = 7;
  const inner = L - 2 * t, cy = foot + h / 2;
  out.push(part(L, P, t, 0, H - t / 2, 0, 'x'), part(L, P, t, 0, foot + t / 2, 0, 'x'));
  for (const s of [-1, 1]) out.push(part(h - 2 * t, P, t, s * (L / 2 - t / 2), cy, 0, 'y'));
  out.push(part(h - 2 * t, P - 0.05, t, 0, cy, -0.012, 'y'));
  out.push(part(inner, h - 2 * t, 0.012, 0, cy, -P / 2 + 0.01, 'xf'));
  out.push(part(inner, P - 0.07, 0.02, 0, cy, -0.02, 'x'));
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    out.push(part(foot + 0.01, 0.04, 0.04, sx * (L / 2 - 0.16), foot / 2, sz * (P / 2 - 0.08), 'y', euler(-sz * 0.12, 0, sx * 0.12)));
  const dw = inner / doors, dh = h - 2 * t - 0.006, front = P / 2 - 0.012;
  for (let d = 0; d < doors; d++) {
    const left = d % 2 === 0, x0 = -inner / 2 + d * dw + (left ? 0 : dw), dir = left ? 1 : -1;
    const a = (left ? -1 : 1) * open * (1.75 + 0.12 * (d % 3)), rot = euler(0, a, 0);
    const place = (off, z, l, w, th) => {
      const p = new THREE.Vector3(dir * off, 0, z).applyQuaternion(rot).add(new THREE.Vector3(x0, cy, front));
      out.push(part(l, w, th, p.x, p.y, p.z, 'yf', rot));
    };
    place(dw / 2, -0.008, dh, dw - 0.005, 0.014);
    for (let i = 0; i < slats; i++) place((i + 0.5) * dw / slats, 0.006, dh, dw / slats - 0.012, 0.016);
  }
  return { wood: out };
}

function letto({ L, P, H }) {
  const out = [], rail = 0.17, top = 0.32, t = 0.035, W = L + 0.1, D = P + 0.08;
  for (const s of [-1, 1]) out.push(part(D, rail, t, s * (W / 2 - t / 2), top - rail / 2, 0, 'zf'));
  out.push(part(W, rail, t, 0, top - rail / 2, D / 2 - t / 2, 'xf'));
  out.push(part(W, rail, t, 0, top - rail / 2, -D / 2 + t / 2, 'xf'));
  const n = 9;
  for (let i = 0; i < n; i++) out.push(part(H - 0.12, (W + 0.12) / n - 0.004, 0.03, (i - (n - 1) / 2) * (W + 0.12) / n, 0.12 + (H - 0.12) / 2, -D / 2 - 0.02, 'yf', euler(-0.07, 0, 0)));
  for (let i = 0; i < 11; i++) out.push(part(L, 0.08, 0.018, 0, top - 0.05, (i - 5) * P / 11, 'x'));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push(part(0.18, 0.06, 0.06, sx * (W / 2 - 0.1), 0.09, sz * (D / 2 - 0.12), 'y'));
  const pw = L > 1.2 ? L / 2 - 0.1 : L - 0.16, px = L > 1.2 ? [-L / 4, L / 4] : [0, 0];
  return {
    wood: out,
    soft: [
      { l: L, w: P, t: 0.2, p: new THREE.Vector3(0, top + 0.055, 0), q: O.x.clone(), r: 0.05 },
      { l: L + 0.07, w: P * 0.62, t: 0.19, p: new THREE.Vector3(0, top + 0.09, P * 0.185), q: O.x.clone(), r: 0.05 },
      ...px.map((x) => ({ l: pw, w: 0.42, t: 0.13, p: new THREE.Vector3(x, top + 0.22, -P / 2 + 0.27), q: euler(0.22, 0, 0), r: 0.06 })),
    ],
  };
}

export function casa() {
  const out = [], W = 2, D = 1.5, h = 1.05, rise = 0.62;
  for (let i = 0; i < 6; i++) out.push(part(W + 0.2, D / 6 + 0.02, 0.05, 0, 0.025, (i - 2.5) * (D / 6 + 0.028), 'x'));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push(part(h, 0.09, 0.09, sx * (W / 2 - 0.05), 0.05 + h / 2, sz * (D / 2 - 0.05), 'y'));
  for (let i = 0; i < 6; i++) out.push(part(W - 0.02, h / 6 - 0.008, 0.03, 0, 0.05 + (i + 0.5) * h / 6, -D / 2 + 0.03, 'xf'));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) out.push(part(D - 0.1, h / 4 - 0.01, 0.03, s * (W / 2 - 0.03), 0.05 + (i + 0.5) * h / 4, 0, 'zf'));
  const run = D / 2 + 0.12, a = Math.atan2(rise, D / 2), len = run / Math.cos(a), n = 5;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n * len;
    out.push(part(W + 0.34, len / n + 0.012, 0.035, 0, 0.09 + h + rise - Math.sin(a) * k + (i % 2) * 0.006, s * Math.cos(a) * k, 'x', euler(s * a, 0, 0)));
  }
  // un tavolino dentro casa
  out.push(part(0.8, 0.42, 0.03, 0, 0.42, 0.12, 'x'));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push(part(0.36, 0.035, 0.035, sx * 0.33, 0.23, 0.12 + sz * 0.15, 'y', euler(-sz * 0.08, 0, sx * 0.1)));
  return { wood: out };
}

const kg = (parts, density) => parts.reduce((s, p) => s + p.l * p.w * p.t, 0) * density;

export const MOBILI = {
  tavolo: {
    nome: 'Tavolo', build: tavolo, def: { L: 200, P: 90, H: 75 },
    range: { L: [120, 280], P: [70, 110], H: [70, 78] },
    nota: ({ L, P }) => `${2 * Math.floor((L - 20) / 60) + (P >= 80 ? 2 : 0)} posti comodi`,
  },
  libreria: {
    nome: 'Libreria', build: libreria, def: { L: 180, P: 32, H: 220 },
    range: { L: [80, 260], P: [24, 40], H: [110, 260] },
    nota: ({ L, H }) => `circa ${Math.round(L / 100 * Math.max(3, Math.round(H / 36)) * 35 / 10) * 10} libri`,
  },
  madia: {
    nome: 'Madia', build: madia, def: { L: 190, P: 46, H: 82 }, apribile: true,
    range: { L: [140, 260], P: [38, 55], H: [70, 110] },
    nota: ({ L, P, H }) => `circa ${Math.round(L * P * (H - 16) * 0.88 / 1e4) * 10} litri di spazio`,
  },
  letto: {
    nome: 'Letto', build: letto, def: { L: 160, P: 200, H: 105 },
    range: { L: [80, 180], P: [190, 210], H: [70, 130] },
    nota: ({ L, P }) => `per materasso ${L} × ${P}`,
  },
};

export function costruisci(id, mis, open = 0) {
  return MOBILI[id].build({ L: mis.L / 100, P: mis.P / 100, H: mis.H / 100, open });
}
export const peso = (id, mis, density) => kg(costruisci(id, mis).wood, density);
