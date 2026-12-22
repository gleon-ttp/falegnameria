// Ogni mobile è un elenco di tavole: lunghezza (lungo la fibra), larghezza, spessore,
// posizione e verso. Misure in metri, pavimento a y = 0, fronte verso +z.
import * as THREE from 'three';
import { R, LEN } from './log.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const basis = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(...x), V(...y), V(...z)));
const O = {
  x: basis([1, 0, 0], [0, 1, 0], [0, 0, 1]),    // piano, fibra lungo X
  xf: basis([1, 0, 0], [0, 0, 1], [0, -1, 0]),  // di coltello, fronte
  y: basis([0, 1, 0], [-1, 0, 0], [0, 0, 1]),   // montante, spessore su X
  yf: basis([0, 1, 0], [0, 0, 1], [1, 0, 0]),   // verticale, fronte
  zf: basis([0, 0, 1], [1, 0, 0], [0, 1, 0]),   // di coltello, fianco
};
const part = (l, w, t, x, y, z, o, rot) => {
  const q = O[o].clone(); if (rot) q.premultiply(rot);
  return { l, w, t, p: V(x, y, z), q };
};
const euler = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));

export const TAVOLE = 13;
export const TK = (2 * R - 0.1) / TAVOLE;
export const tavolaZ = (i) => (TAVOLE / 2 - 0.5 - i) * TK;

// il tronco aperto in tavole; spread le separa per l'essiccazione
export function boule(y, spread) {
  return { wood: Array.from({ length: TAVOLE }, (_, i) => {
    const z = tavolaZ(i), w = 2 * Math.sqrt(Math.max(0.01, (R - 0.05) ** 2 - z * z));
    return part(LEN * 0.985, w, TK * 0.88, 0, y, z * (1 + spread * 0.9), 'xf');
  }) };
}

// gruppo che ruota su un cardine verticale (ante) o scorre (cassetti)
const cardine = (x0, y0, z0, a) => {
  const rot = euler(0, a, 0);
  return (l, w, t, dx, dy, dz, o) => {
    const p = V(dx, dy, dz).applyQuaternion(rot).add(V(x0, y0, z0));
    return part(l, w, t, p.x, p.y, p.z, o, rot);
  };
};

/* L'armadio: vano centrale a due ante (quello in cui si entra) e, se c'è posto, due vani a ripiani. */
export function vani(L) {
  const t = 0.028, inner = L - 2 * t;
  if (L < 1.5) return { t, inner, centro: inner, lato: 0 };
  const centro = Math.min(1.08, inner * 0.5);
  return { t, inner, centro, lato: (inner - centro - 2 * t) / 2 };
}
function armadio({ L, P, H, open = 0, fondo = 0 }) {
  const wood = [], metal = [], soft = [], { t, inner, centro, lato } = vani(L), z = 0.07;
  const y0 = z + t, h = H - z - 2 * t, cy = y0 + h / 2, D = P - 0.03;
  wood.push(part(inner, z, 0.02, 0, z / 2, P / 2 - 0.05, 'xf'));                       // zoccolo
  for (const s of [-1, 1]) wood.push(part(H, P - 0.024, t, s * (L / 2 - t / 2), H / 2, -0.012, 'y')); // fianchi
  wood.push(part(inner, D, t, 0, z + t / 2, -0.012, 'x'), part(inner, D, t, 0, H - t / 2, -0.012, 'x'));
  if (lato) for (const s of [-1, 1]) wood.push(part(h, D - 0.02, t, s * (centro / 2 + t / 2), cy, -0.014, 'y'));
  // schiena: al centro due pannelli che scorrono dietro ai vani laterali
  const zb = -P / 2 + 0.01, mz = centro / 2;
  for (const s of [-1, 1]) wood.push(part(h, mz, 0.012, s * (mz / 2 + fondo * mz), cy, zb - 0.014, 'yf'));
  if (lato) for (const s of [-1, 1]) wood.push(part(h, lato, 0.012, s * (centro / 2 + t + lato / 2), cy, zb, 'yf'));
  const cap = H - t - 0.32;
  if (H > 1.9) wood.push(part(centro, D - 0.06, 0.024, 0, cap, -0.03, 'x'));
  const asta = (H > 1.9 ? cap : H - t) - 0.07;
  metal.push(part(centro, 0.024, 0.024, 0, asta, -0.02, 'x'));
  if (lato) for (const s of [-1, 1]) {
    const x = s * (centro / 2 + t + lato / 2), n = Math.max(3, Math.round((h - 0.5) / 0.36)), step = (h - 0.44) / n;
    for (let d = 0; d < 2; d++) wood.push(part(lato - 0.008, 0.205, 0.02, x, y0 + 0.11 + d * 0.215, P / 2 - 0.075, 'xf'));
    for (let i = 0; i < n; i++) {
      const y = y0 + 0.44 + i * step; wood.push(part(lato, D - 0.06, 0.022, x, y, -0.03, 'x'));
      if (soft.length < 8 && i < n) soft.push({ ...part(lato * 0.62, 0.34, 0.09 + ((i * 7 + (s > 0 ? 3 : 0)) % 4) * 0.025, x + ((i % 2) - 0.5) * 0.06, 0, -0.03, 'x'), r: 0.022, base: y + 0.012 });
    }
  }
  for (const k of soft) k.p.y = k.base + k.t / 2;
  // ante: tre doghe ciascuna, maniglia verticale
  const ante = lato ? [[-L / 2 + 0.002, lato + 1.5 * t, 1], [-centro / 2 - 0, centro / 2, 1], [centro / 2, centro / 2, -1], [L / 2 - 0.002, lato + 1.5 * t, -1]] : [[-L / 2 + 0.002, L / 2 - 0.002, 1], [L / 2 - 0.002, L / 2 - 0.002, -1]];
  const hd = H - z - 0.006, yd = z + hd / 2 + 0.003;
  ante.forEach(([x, w, dir], i) => {
    const c = cardine(x, yd, P / 2 - 0.022, -dir * open * (lato && (i === 0 || i === 3) ? 1.95 : 1.72));
    for (let k = 0; k < 3; k++) wood.push(c(hd, w / 3 - 0.0012, 0.022, dir * ((k + 0.5) * w / 3), 0, 0.011, 'yf'));
    metal.push(c(0.32, 0.014, 0.026, dir * (w - 0.045), -0.02, 0.036, 'yf'));
  });
  return { wood, metal, soft };
}

function tavolo({ L, P, H }) {
  const t = 0.04, n = 5, wood = [], leg = H - t, ix = L / 2 - 0.17, iz = P / 2 - 0.13;
  for (let i = 0; i < n; i++) wood.push(part(L, P / n - 0.0012, t, 0, H - t / 2, (i - 2) * P / n, 'x'));
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    wood.push(part(leg + 0.004, 0.075, 0.06, sx * (ix + 0.035), leg / 2, sz * (iz + 0.02), 'y', euler(-sz * 0.055, 0, sx * 0.095)));
  for (const s of [-1, 1]) wood.push(part(2 * ix, 0.085, 0.024, 0, leg - 0.044, s * iz, 'xf'));
  for (const s of [-1, 1]) wood.push(part(2 * iz, 0.085, 0.024, s * ix, leg - 0.044, 0, 'zf'));
  return { wood };
}

function libreria({ L, P, H }) {
  const t = 0.028, wood = [], bays = Math.max(3, Math.round(H / 0.36)), foot = 0.06;
  const step = (H - foot - t) / bays, inner = L - 2 * t, cols = Math.max(2, Math.round(L / 0.55));
  for (const s of [-1, 1]) wood.push(part(H, P, t, s * (L / 2 - t / 2), H / 2, 0, 'y'));
  for (let i = 0; i <= bays; i++) wood.push(part(inner, P - 0.004, t, 0, foot + t / 2 + i * step, 0, 'x'));
  for (let i = 0; i < bays; i++) for (let c = 1; c < cols; c++) {
    if ((i * 2 + c) % 3 === 0 && cols > 2) continue;
    const x = -inner / 2 + inner * (c + (i % 2 ? 0.22 : -0.16)) / cols;
    wood.push(part(step - t, P - 0.012, 0.022, x, foot + t + i * step + (step - t) / 2, 0, 'y'));
  }
  return { wood: wood.slice(0, 56) };
}

function comodino({ L, P, H, open = 0 }) {
  const t = 0.022, foot = Math.min(0.2, H * 0.32), h = H - foot, wood = [], metal = [], inner = L - 2 * t;
  wood.push(part(L, P, t, 0, H - t / 2, 0, 'x'), part(L, P, t, 0, foot + t / 2, 0, 'x'));
  for (const s of [-1, 1]) wood.push(part(h - 2 * t, P, t, s * (L / 2 - t / 2), foot + h / 2, 0, 'y'));
  wood.push(part(inner, h - 2 * t, 0.012, 0, foot + h / 2, -P / 2 + 0.01, 'xf'));
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    wood.push(part(foot + 0.01, 0.034, 0.034, sx * (L / 2 - 0.06), foot / 2, sz * (P / 2 - 0.06), 'y', euler(-sz * 0.1, 0, sx * 0.1)));
  const dh = (h - 2 * t) / 2, w = inner - 0.006;
  for (let d = 0; d < 2; d++) {
    const y = foot + t + (d + 0.5) * dh, out = open * P * (d ? 0.62 : 0.3), zf = P / 2 - 0.01 + out, b = dh * 0.62, dp = P - 0.05;
    wood.push(part(w, dh - 0.004, 0.02, 0, y, zf, 'xf'));
    for (const s of [-1, 1]) wood.push(part(dp, b, 0.01, s * (w / 2 - 0.012), y - 0.01, zf - dp / 2 - 0.01, 'zf'));
    wood.push(part(w - 0.03, b, 0.01, 0, y - 0.01, zf - dp - 0.005, 'xf'), part(w - 0.03, dp, 0.008, 0, y - 0.01 - b / 2 + 0.006, zf - dp / 2 - 0.01, 'x'));
    metal.push(part(Math.min(0.16, L * 0.32), 0.012, 0.024, 0, y + dh * 0.16, zf + 0.02, 'xf'));
  }
  return { wood, metal };
}

export const MOBILI = {
  armadio: {
    nome: 'Armadio', build: armadio, def: { L: 220, P: 60, H: 235 }, apre: ['Apri le ante', 'Chiudi le ante'],
    range: { L: [100, 280], P: [45, 65], H: [180, 260] },
    nota: ({ L, H }) => { const v = vani(L / 100); return `${v.lato ? 'quattro' : 'due'} ante, ${Math.round(v.centro * 100)} cm di appenderia${v.lato ? ' e due vani a ripiani' : ''}${H > 190 ? ', cappelliera in alto' : ''}`; },
  },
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
  comodino: {
    nome: 'Comodino', build: comodino, def: { L: 48, P: 40, H: 54 }, apre: ['Apri i cassetti', 'Chiudi i cassetti'],
    range: { L: [35, 70], P: [30, 50], H: [40, 70] },
    nota: ({ L }) => `due cassetti da ${L - 6} cm`,
  },
};
export const metri = (m) => ({ L: m.L / 100, P: m.P / 100, H: m.H / 100 });
export const costruisci = (id, mis, opt = {}) => MOBILI[id].build({ ...metri(mis), ...opt });
export const peso = (id, mis, density) => costruisci(id, mis).wood.reduce((s, p) => s + p.l * p.w * p.t, 0) * density;

// vista esplosa: ogni pezzo si allontana lungo la sua direzione naturale
export function esplodi(lay, H, k) {
  const move = (list, n0 = 0) => list?.map((a, i) => {
    const t = k(i + n0, list.length + n0); if (t <= 0) return a;
    const front = a.p.z > 0.2 ? 1 : a.p.z < -0.2 ? -1 : 0;
    const p = a.p.clone(); p.x *= 1 + 0.55 * t; p.y = a.p.y + (a.p.y - H * 0.35) * 0.32 * t + 0.12 * t; p.z += (front * 0.75 + (i % 3) * 0.06) * t;
    return { ...a, p, q: a.q.clone().premultiply(euler(0, Math.sin(i * 2.1) * 0.14 * t, Math.cos(i * 1.7) * 0.05 * t)) };
  });
  return { wood: move(lay.wood), metal: move(lay.metal, 40), soft: lay.soft };
}
