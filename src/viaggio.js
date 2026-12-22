// Telefoni e tablet: lo stesso viaggio come video, decodificato dal chip dedicato.
// Parte con un tocco o con la prima passata del dito e arriva da solo all'armadio.
export class Viaggio {
  constructor(sezione, canvas, base, { fermo, fine }) {
    this.base = base; this.sez = sezione; this.stato = 'inizio'; this.fine = fine; this.fermo = fermo;
    const v = this.v = document.createElement('video');
    v.id = 'scena'; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.disablePictureInPicture = true;
    v.setAttribute('role', 'img'); v.setAttribute('aria-label', canvas.getAttribute('aria-label')); canvas.replaceWith(v);
    v.addEventListener('ended', () => this.finisci());
    this.salta = document.createElement('button'); this.salta.type = 'button'; this.salta.id = 'salta'; this.salta.textContent = 'Salta';
    this.salta.addEventListener('click', () => this.finisci()); sezione.querySelector('.fisso').append(this.salta);
    this.misura();
    // finché il viaggio non è finito, sul primo schermo il dito fa partire il video invece di scorrere
    let y = null;
    sezione.addEventListener('touchstart', (e) => { y = e.touches.length === 1 ? e.touches[0].clientY : null; }, { passive: true });
    sezione.addEventListener('touchmove', (e) => {
      if (this.stato === 'fine' || y === null || scrollY > 4) return;
      const su = y - e.touches[0].clientY;
      if (this.stato === 'corre' || su > 0) { if (e.cancelable) e.preventDefault(); if (su > 12) this.parti(); }
    }, { passive: false });
    sezione.addEventListener('touchend', () => { if (this.stato === 'corre' && v.paused && !v.ended && v.src) this.suona(); });
    sezione.addEventListener('wheel', (e) => { if (this.stato !== 'fine' && scrollY < 4 && e.deltaY > 0) { e.preventDefault(); this.parti(); } }, { passive: false });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.stato === 'corre' && v.paused) this.suona(); });
  }
  misura() {
    const lato = innerWidth / innerHeight < 0.85 ? 'v' : 'o'; if (lato === this.lato) return; this.lato = lato;
    if (this.stato === 'corre') { this.finisci(); return; }
    this.v.poster = `${this.base}${lato}/000.webp`;
    if (this.stato === 'inizio' && !this.fermo) this.carica(lato);
  }
  // tutto in memoria prima di partire: durante il viaggio la rete non conta più
  carica(lato) {
    const est = this.v.canPlayType('video/mp4; codecs="avc1.64002A"') ? 'mp4' : 'webm';
    this.pronto = fetch(`${this.base}video/${lato}.${est}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then((b) => {
      if (lato !== this.lato) return; if (this.v.src) URL.revokeObjectURL(this.v.src);
      this.v.src = URL.createObjectURL(b); this.v.load();
    });
    this.pronto.catch(() => {});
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
  finisci() { if (this.stato === 'fine') return; this.stato = 'fine'; this.sez.classList.remove('corre', 'suona'); this.fine(); setTimeout(() => this.v.pause(), 600); }
}
