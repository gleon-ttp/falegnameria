// Telefoni e tablet: lo stesso viaggio come video, decodificato dal chip dedicato.
// Parte con un tocco o con la prima passata del dito e arriva da solo all'armadio.
// Dall'armadio, tirando verso il basso, un secondo video lo riporta all'inizio.
function video() { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.disablePictureInPicture = true; return v; }

export class Viaggio {
  constructor(sezione, canvas, base, { fermo, fine, inizio }) {
    this.base = base; this.sez = sezione; this.stato = 'inizio'; this.fine = fine; this.inizio = inizio; this.fermo = fermo;
    const v = this.v = video(), w = this.w = video(); v.id = 'scena'; w.id = 'ritorno'; w.setAttribute('aria-hidden', 'true');
    v.setAttribute('role', 'img'); v.setAttribute('aria-label', canvas.getAttribute('aria-label')); canvas.replaceWith(v); v.after(w);
    v.addEventListener('ended', () => this.finisci());
    this.salta = document.createElement('button'); this.salta.type = 'button'; this.salta.id = 'salta'; this.salta.textContent = 'Salta';
    this.salta.addEventListener('click', () => this.finisci()); sezione.querySelector('.fisso').append(this.salta);
    this.rivedi = document.createElement('button'); this.rivedi.type = 'button'; this.rivedi.id = 'rivedi'; this.rivedi.textContent = 'Rivedi';
    this.rivedi.addEventListener('click', () => { if (this.stato === 'fine') { this.daCapo(); this.parti(); } }); sezione.querySelector('.fisso').append(this.rivedi);
    w.addEventListener('ended', () => this.daCapo());
    this.misura();
    // finché il viaggio non è finito, sul primo schermo il dito fa partire il video invece di scorrere
    let y = null, x = 0, tira = 40, inCima = false, preso = false;   // preso: questo gesto comanda il video, la pagina non si muove
    sezione.addEventListener('touchstart', (e) => { y = e.touches.length === 1 ? e.touches[0].clientY : null; x = e.touches[0].clientX; tira = e.target.closest?.('#nome-legno') ? 110 : 40; inCima = scrollY <= 0; preso = false; }, { passive: true });
    sezione.addEventListener('touchmove', (e) => {
      if (preso) { if (e.cancelable) e.preventDefault(); return; }
      if (y === null || scrollY > 4) return;
      const su = y - e.touches[0].clientY;
      // dall'armadio: tirare giù, partendo già dalla cima, riavvolge il viaggio (se si parte dal nome serve un gesto più lungo: lì il dito ci gioca)
      if (this.stato === 'fine') { if (inCima && su < 0) { if (e.cancelable) e.preventDefault(); if (su < -tira && -su > Math.abs(e.touches[0].clientX - x)) { preso = true; this.torna(); } } return; }
      if (this.stato === 'torna') { if (e.cancelable) e.preventDefault(); return; }
      if (this.stato === 'corre' || su > 0) { if (e.cancelable) e.preventDefault(); if (su > 12) { preso = true; this.parti(); } }
    }, { passive: false });
    sezione.addEventListener('touchend', () => { if (this.stato === 'corre' && v.paused && !v.ended && v.src) this.suona(); });
    let mosso = 0; addEventListener('scroll', () => { mosso = performance.now(); }, { passive: true });
    sezione.addEventListener('wheel', (e) => { if (this.stato === 'fine') { if (scrollY <= 0 && e.deltaY < -8 && performance.now() - mosso > 500) this.torna(); } else if (this.stato === 'torna') e.preventDefault(); else if (scrollY < 4 && e.deltaY > 0) { e.preventDefault(); this.parti(); } }, { passive: false });
    document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (this.stato === 'corre' && v.paused) this.suona(); if (this.stato === 'torna') this.daCapo(); });
  }
  misura() {
    const lato = innerWidth / innerHeight < 0.85 ? 'v' : 'o'; if (lato === this.lato) return; this.lato = lato;
    if (this.stato === 'corre') this.finisci(); else if (this.stato === 'torna') this.daCapo();
    this.indietro = null;
    this.v.poster = `${this.base}${lato}/000.webp`;
    if (!this.fermo) { this.pronto = this.carica(this.v, lato); this.pronto.catch(() => {}); }
  }
  // tutto in memoria prima di partire: durante il viaggio la rete non conta più
  carica(v, nome) {
    const lato = this.lato, est = v.canPlayType('video/mp4; codecs="avc1.64002A"') ? 'mp4' : 'webm';
    return fetch(`${this.base}video/${nome}.${est}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then((b) => {
      if (lato !== this.lato) throw new Error('girato'); if (v.src) URL.revokeObjectURL(v.src);
      v.src = URL.createObjectURL(b); v.load();
    });
  }
  // il video di ritorno si scarica solo quando può servire, cioè arrivati all'armadio
  prepara() { if (!this.indietro && !this.fermo) { this.indietro = this.carica(this.w, `${this.lato}-ritorno`); this.indietro.catch(() => { this.indietro = null; }); } return this.indietro; }
  async torna() {
    if (this.stato !== 'fine') return; this.stato = 'torna';
    if (this.fermo) { this.daCapo(); return; }
    const w = this.w;
    try {
      await Promise.race([this.prepara(), new Promise((_, no) => setTimeout(no, 3000))]);
      w.currentTime = 0; await w.play(); if (this.stato !== 'torna') return;
      this.sez.classList.add('torna'); this.inizio();
    } catch { this.daCapo(); }
  }
  // di nuovo sulle tavole, pronti a ripartire
  daCapo() {
    const { v, w } = this; if (this.stato === 'inizio') return; this.stato = 'inizio'; clearTimeout(this.pausa); v.pause(); this.inizio();
    const via = () => { this.sez.classList.remove('torna'); w.pause(); };
    if (v.src && v.currentTime > 0) { v.addEventListener('seeked', () => requestAnimationFrame(via), { once: true }); v.currentTime = 0; } else via();
  }
  async parti() {
    if (this.stato !== 'inizio') return; this.stato = 'corre';
    if (this.fermo) { this.finisci(); return; }
    this.sez.classList.add('corre');
    const limite = new Promise((_, no) => setTimeout(no, 8000));
    try { await Promise.race([this.pronto, limite]); } catch { this.finisci(); return; }
    if (this.stato === 'corre') this.suona();
  }
  suona() { this.v.play().then(() => this.sez.classList.add('suona'), (e) => { if (e.name !== 'AbortError') this.finisci(); }); }
  finisci() { if (this.stato === 'fine') return; this.stato = 'fine'; this.sez.classList.remove('corre', 'suona'); this.fine(); this.pausa = setTimeout(() => this.v.pause(), 600); setTimeout(() => this.stato === 'fine' && this.prepara(), 1200); }
}
