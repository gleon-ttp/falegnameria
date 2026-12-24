// Da vicino: tre punti da toccare sul mobile aprono riprese ravvicinate, da ingrandire e spostare con dita, mouse o tasti.
import PUNTI from './punti.json';
const VISTE = {
  armadio: [['maniglia', 'Maniglia', 'Barra in ottone spazzolato, attacchi torniti.'], ['interno', 'Interno', 'Ripiano, appenderia e due cassetti.'], ['venatura', 'Venatura', 'Ogni asse ha la sua: qui si vede correre lungo l’anta.']],
  comodino: [['cassetto', 'Cassetto', 'Fianchi e frontale uniti a coda di rondine.'], ['gambe', 'Gambe', 'Tornite e inclinate, nello stesso legno del mobile.'], ['venatura', 'Venatura', 'Il piano, con lo spigolo arrotondato.']],
};
const MAX = 3, fra = (x, a, b) => Math.min(b, Math.max(a, x)), $ = (id) => document.getElementById(id);

export class Vicino {
  constructor({ base, stato, sigla, lato, legni, scegli, cambia }) {
    Object.assign(this, { base, stato, sigla, lato, cambia }); this.aperto = false; this.z = 1; this.x = this.y = 0; this.dita = new Map();
    this.box = $('vicino'); this.lente = $('lente'); this.punti = $('punti');
    $('vlegni').innerHTML = legni.map(([k, n]) => `<button type="button" data-legno="${k}" aria-label="${n}" title="${n}" style="background-image:url(${import.meta.env.BASE_URL}legni/${k}.webp)"></button>`).join('');
    $('vlegni').addEventListener('click', (e) => { const k = e.target.dataset.legno; if (k) { scegli(k); this.vista(this.n); } });
    $('viste').addEventListener('click', (e) => { const n = e.target.dataset.vista; if (n) this.vista(n); });
    this.punti.addEventListener('click', (e) => { const n = e.target.closest('button')?.dataset.vista; if (n) this.apri(n); });
    $('davicino').addEventListener('click', () => this.apri(VISTE[stato.id][0][0]));
    $('vpiu').addEventListener('click', () => this.zoom(1.5)); $('vmeno').addEventListener('click', () => this.zoom(1 / 1.5)); $('vchiudi').addEventListener('click', () => this.chiudi());
    addEventListener('keydown', (e) => {
      if (!this.aperto) return;
      if (e.key === 'Escape') this.chiudi(); else if (e.key === '+' || e.key === '=') this.zoom(1.5); else if (e.key === '-') this.zoom(1 / 1.5);
      else if (e.key === 'Tab') { const b = [...this.box.querySelectorAll('button:not(:disabled)')], i = b.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === b.length - 1) { e.preventDefault(); b.at(e.shiftKey ? -1 : 0).focus(); } }
    });
    for (const t of ['touchstart', 'touchmove', 'touchend', 'wheel']) this.box.addEventListener(t, (e) => { e.stopPropagation(); if ((t === 'touchmove' || t === 'wheel') && e.cancelable) e.preventDefault(); }, { passive: false });
    const l = this.lente; let doppio = 0, mosso = 0;
    l.addEventListener('wheel', (e) => this.zoom(Math.exp(-e.deltaY * 0.0022), e.clientX, e.clientY, true), { passive: true });
    l.addEventListener('pointerdown', (e) => { l.setPointerCapture(e.pointerId); this.dita.set(e.pointerId, [e.clientX, e.clientY]); mosso = 0; l.classList.add('mano'); });
    l.addEventListener('pointermove', (e) => {
      const p = this.dita.get(e.pointerId); if (!p) return; const q = [e.clientX, e.clientY], altro = [...this.dita].find(([k]) => k !== e.pointerId)?.[1];
      mosso += Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (altro) { const a = Math.hypot(p[0] - altro[0], p[1] - altro[1]), b = Math.hypot(q[0] - altro[0], q[1] - altro[1]); this.zoom(b / Math.max(a, 1), (q[0] + altro[0]) / 2, (q[1] + altro[1]) / 2, true); this.x += (q[0] - p[0]) / 2; this.y += (q[1] - p[1]) / 2; } else { this.x += q[0] - p[0]; this.y += q[1] - p[1]; }
      this.dita.set(e.pointerId, q); this.stendi();
    });
    const su = (e) => { if (!this.dita.delete(e.pointerId)) return; if (!this.dita.size) l.classList.remove('mano'); if (e.type === 'pointerup' && mosso < 8 && !this.dita.size) { const t = performance.now(); if (t - doppio < 320) { this.zoom(this.z > 1.6 ? 1 / this.z : 2.2, e.clientX, e.clientY); doppio = 0; } else doppio = t; } };
    for (const t of ['pointerup', 'pointercancel']) l.addEventListener(t, su);
  }
  // stessa inquadratura della foto (object-fit: cover); il comodino in verticale è ingrandito dal basso
  dove([px, py]) {
    const W = $('foto').offsetWidth, H = $('foto').offsetHeight, v = this.lato() === 'v', R = v ? 1 / 2 : 16 / 9, w = Math.max(W, H * R), h = w / R; let x = (W - w) / 2 + px * w, y = (H - h) / 2 + py * h;
    if (v && this.stato.id === 'comodino') { x = W / 2 + (x - W / 2) * 1.16; y = H - (H - y) * 1.16; } return [x, y];
  }
  segna(si) {
    this.punti.classList.toggle('su', si); this.punti.inert = !si; if (!si) return;
    const P = PUNTI[this.lato()][this.sigla()], pan = $('pannello').offsetTop, v = this.lato() === 'v', messi = [];
    this.punti.innerHTML = VISTE[this.stato.id].map(([k, n]) => { let [x, y] = this.dove(P[k]); if (v) y = Math.min(y, pan - 30); for (const [a, b] of messi) if (Math.hypot(x - a, y - b) < 42) x = a + (x < a ? -42 : 42); messi.push([x, y]); return `<button type="button" data-vista="${k}" aria-label="Guarda da vicino: ${n}" style="left:${x}px;top:${y}px"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg></button>`; }).join('');
  }
  apri(n) {
    if (this.aperto) return; this.aperto = true; this.prima = document.activeElement; const [x, y] = this.dove(PUNTI[this.lato()][this.sigla()][n]), f = $('foto');
    f.style.transformOrigin = `${x}px ${y}px`; document.documentElement.classList.add('da-vicino'); this.box.classList.add('su'); this.box.inert = false; $('pannello').inert = true; this.cambia(true); this.vista(n, true); $('vchiudi').focus({ preventScroll: true });
  }
  chiudi() {
    if (!this.aperto) return; this.aperto = false; this.dita.clear(); document.documentElement.classList.remove('da-vicino'); this.box.classList.remove('su'); this.box.inert = true; $('pannello').inert = false; this.cambia(false);
    setTimeout(() => { if (!this.aperto) this.lente.replaceChildren(); }, 500); (this.prima?.isConnected ? this.prima : $('davicino')).focus({ preventScroll: true });
  }
  async vista(n, prima) {
    const nuova = n !== this.n || prima; this.n = n; const V = VISTE[this.stato.id], [, , testo] = V.find((v) => v[0] === n), k = this.stato.legno;
    $('viste').innerHTML = V.map(([a, b]) => `<button type="button" data-vista="${a}" aria-pressed="${a === n}">${b}</button>`).join(''); $('vtesto').textContent = testo;
    for (const b of $('vlegni').children) b.setAttribute('aria-pressed', b.dataset.legno === k);
    const u = this.url = `${this.base}dett/${this.sigla()}_${n}_${k}.webp`, im = new Image(); im.src = u; im.alt = ''; im.draggable = false; this.box.classList.add('attesa'); let ok = true; await Promise.all([im.decode().catch(() => { ok = false; }), prima && new Promise((r) => setTimeout(r, 380))]);
    if (this.url !== u || !this.aperto) return; this.box.classList.remove('attesa'); if (!ok) { $('vtesto').textContent = 'Immagine non caricata. Controlla la connessione e riprova.'; return; }
    if (nuova) { this.z = 1; this.x = this.y = 0; } im.className = 'entra'; this.lente.append(im); this.stendi();
    setTimeout(() => { while (this.lente.children.length > 1 && this.lente.firstChild !== im) this.lente.firstChild.remove(); }, 600);
  }
  zoom(k, cx = innerWidth / 2, cy = innerHeight / 2) {
    const r = this.lente.getBoundingClientRect(), z = fra(this.z * k, 1, MAX), q = z / this.z; cx -= r.left + r.width / 2; cy -= r.top + r.height / 2;
    this.x = cx - (cx - this.x) * q; this.y = cy - (cy - this.y) * q; this.z = z; this.stendi();
  }
  stendi() {
    const W = this.lente.clientWidth, H = this.lente.clientHeight, L = Math.max(W, H), mx = (L * this.z - W) / 2, my = (L * this.z - H) / 2; this.x = fra(this.x, -mx, mx); this.y = fra(this.y, -my, my);
    for (const im of this.lente.children) Object.assign(im.style, { width: `${L}px`, height: `${L}px`, marginLeft: `${-L / 2}px`, marginTop: `${-L / 2}px`, transform: `translate(${this.x}px,${this.y}px) scale(${this.z})` });
    $('vpiu').disabled = this.z >= MAX - 0.01; $('vmeno').disabled = this.z <= 1.01;
  }
}
