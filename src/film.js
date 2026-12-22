// Piano sequenza già renderizzato: lo scroll sceglie il fotogramma. Nessun calcolo 3D sul dispositivo.
import { FOTOGRAMMI } from './fotogrammi.js';
const nome = (i) => String(i).padStart(3, '0');

export class Film {
  constructor(canvas, base) {
    this.c = canvas; this.g = canvas.getContext('2d', { alpha: false }); this.base = base;
    this.n = FOTOGRAMMI; this.i = 0; this.verso = 1; this.misura();
  }
  misura() {
    const lato = innerWidth / innerHeight < 0.85 ? 'v' : 'o';
    if (lato !== this.lato) { this.lato = lato; this.file = new Array(this.n); this.bit = new Map(); this.attesa = new Set(); [this.c.width, this.c.height] = lato === 'o' ? [1600, 900] : [720, 1440]; this.steso = -1; this.scarica(); }
  }
  // prima il fotogramma iniziale, poi una maglia sempre più fitta: si può scorrere subito
  async scarica() {
    const lato = this.lato, file = this.file, fatti = new Set(), coda = [];
    for (const s of [this.n, 16, 8, 4, 2, 1]) for (let i = 0; i < this.n; i += s) if (!fatti.has(i)) { fatti.add(i); coda.push(i); }
    const lavora = async () => {
      while (coda.length && lato === this.lato) {
        const i = coda.shift();
        try { const r = await fetch(`${this.base}${lato}/${nome(i)}.webp`); if (r.ok) { file[i] = await r.blob(); if (lato === this.lato) this.disegna(); } } catch { /* resta il fotogramma vicino */ }
      }
    };
    await Promise.all(Array.from({ length: 6 }, lavora));
  }
  apri(i) {
    if (!this.file[i] || this.bit.has(i) || this.attesa.has(i)) return;
    const { bit, attesa, file } = this; attesa.add(i);
    createImageBitmap(file[i]).then((b) => { attesa.delete(i); if (bit !== this.bit) { b.close(); return; } bit.set(i, b); this.disegna(); }, () => attesa.delete(i));
  }
  mostra(p) { const i = Math.round(p * (this.n - 1)); if (i !== this.i) { this.verso = i > this.i ? 1 : -1; this.i = i; this.disegna(); } }
  disegna() {
    const { i, bit, file, n, verso } = this;
    // decodifica in anticipo nella direzione dello scroll
    for (let k = -3; k <= 10; k++) { const j = i + k * verso; if (j >= 0 && j < n && this.attesa.size < 6) this.apri(j); }
    if (!file[i]) for (let d = 1; d < n; d++) { const j = file[i - d] ? i - d : file[i + d] ? i + d : -1; if (j >= 0) { this.apri(j); break; } }
    for (const [j, b] of bit) if (Math.abs(j - i) > 16 && bit.size > 6) { b.close(); bit.delete(j); }
    let m = -1; for (const j of bit.keys()) if (m < 0 || Math.abs(j - i) < Math.abs(m - i)) m = j;
    if (m >= 0 && m !== this.steso) { this.g.drawImage(bit.get(m), 0, 0, this.c.width, this.c.height); this.steso = m; }
  }
}
