// La stanza oltre l'armadio: pareti intonacate, zoccolino, una finestra che proietta il sole.
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';

export function stanza() {
  RectAreaLightUniformsLib.init();
  const g = new THREE.Group(), std = (c, r) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const muro = std('#f1ede5', 0.95), bianco = std('#f6f4ef', 0.5), soffitto = std('#f7f5f0', 1);
  soffitto.emissive.set('#fff3e0'); soffitto.emissiveIntensity = 0.16; muro.emissive.set('#f3e7d2'); muro.emissiveIntensity = 0.1;
  const X0 = -4.3, X1 = 4.7, Z0 = -1.55, Z1 = 10.6, H = 2.95;
  const piano = (w, h, m, x, y, z, ry = 0, rx = 0) => { const a = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); a.position.set(x, y, z); a.rotation.set(rx, ry, 0); a.receiveShadow = true; g.add(a); return a; };
  const box = (w, h, d, m, x, y, z, ombra = true) => { const a = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); a.position.set(x, y, z); a.castShadow = ombra; a.receiveShadow = true; g.add(a); return a; };
  piano(X1 - X0, H, muro, (X0 + X1) / 2, H / 2, Z0);
  piano(Z1 - Z0, H, muro, X1, H / 2, (Z0 + Z1) / 2, -Math.PI / 2);
  box(X1 - X0 + 1, 0.2, Z1 - Z0 + 1, soffitto, (X0 + X1) / 2, H + 0.1, (Z0 + Z1) / 2);
  // parete sinistra con due finestre
  const F = [[0.5, 2.3], [3.6, 5.4]], y0 = 0.55, y1 = 2.5, s = 0.24, xm = X0 - s / 2;
  let z = Z0; for (const [a, b] of F) { box(s, H, a - z, muro, xm, H / 2, (a + z) / 2); box(s, y0, b - a, muro, xm, y0 / 2, (a + b) / 2); box(s, H - y1, b - a, muro, xm, (H + y1) / 2, (a + b) / 2); z = b; }
  box(s, H, Z1 - z, muro, xm, H / 2, (Z1 + z) / 2);
  for (const [a, b] of F) {
    const c = (a + b) / 2, x = X0 - 0.13, w = b - a;
    for (const yy of [y0 + 0.03, y1 - 0.03]) box(0.06, 0.06, w, bianco, x, yy, c);
    for (const zz of [a + 0.03, c - 0.028, c + 0.028, b - 0.03]) box(0.06, y1 - y0, 0.055, bianco, x, (y0 + y1) / 2, zz);
    box(0.05, 0.03, w, bianco, x, 1.75, c); box(0.34, 0.035, w + 0.14, bianco, X0 + 0.03, y0, c);
    const cielo = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.6, 1.7) })); cielo.position.set(X0 - 1.6, 1.6, c); cielo.rotation.y = Math.PI / 2; g.add(cielo);
    const luce = new THREE.RectAreaLight('#eef4ff', 9, w, y1 - y0); luce.position.set(X0 + 0.02, (y0 + y1) / 2, c); luce.rotation.y = -Math.PI / 2; g.add(luce);
  }
  // zoccolino
  box(X1 - X0, 0.09, 0.016, bianco, (X0 + X1) / 2, 0.045, Z0 + 0.008, false); box(0.016, 0.09, Z1 - Z0, bianco, X1 - 0.008, 0.045, (Z0 + Z1) / 2, false); box(0.016, 0.09, Z1 - Z0, bianco, X0 + 0.008, 0.045, (Z0 + Z1) / 2, false);
  return g;
}
