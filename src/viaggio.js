// Il viaggio è un video, decodificato dal chip dedicato: va avanti da solo e non dipende dalla velocità del dito o della rotella.
// Parte da solo appena letto il titolo, oppure subito con un clic, un tocco, la prima passata del dito, il primo scatto di rotella o un tasto freccia, e arriva da solo all'armadio.
// Dall'armadio, tirando verso il basso o con la rotella in su, un secondo video lo riporta all'inizio.
import { proietta, puoProiettare } from './proietta.js';
function video() { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.disablePictureInPicture = true; return v; }

// formati dal più leggero al più diffuso: AV1 (recenti), HEVC (iPhone, iPad, Mac), H.264 (tutti)
const FORMATI = { av1: 'av01.0.13M.10', hevc: 'hvc1.1.6.L153.B0', h264: 'avc1.640033' };
const MISURE = { 'o-hd': [2560, 1440, 6e6], o: [1920, 1080, 4e6], v: [1008, 2016, 4e6] };
// il primo che il dispositivo decodifica con il suo chip; altrimenti il primo che regge senza scatti
async function formato(v, misura) {
  const [width, height, bitrate] = MISURE[misura]; let regge = null;
  for (const [nome, codec] of Object.entries(FORMATI)) {
    const contentType = `video/mp4; codecs="${codec}"`; if (!v.canPlayType(contentType)) continue;
    try {
      const r = await navigator.mediaCapabilities.decodingInfo({ type: 'file', video: { contentType, width, height, bitrate, framerate: 60 } });
      if (r.supported && r.smooth) { if (r.powerEfficient) return nome; regge = nome; }     // senza chip conviene il più semplice
    } catch { regge = nome; }
  }
  return regge;
}

export class Viaggio {
  constructor(sezione, canvas, base, { fermo, dita, fine, inizio, passo = () => {} }) {
    this.passo = passo;
    this.base = base; this.sez = sezione; this.stato = 'inizio'; this.fine = fine; this.inizio = inizio; this.fermo = fermo; this.dita = dita;
    const v = this.v = video(), w = this.w = video(); v.id = 'scena'; w.id = 'ritorno'; w.setAttribute('aria-hidden', 'true');
    v.setAttribute('role', 'img'); v.setAttribute('aria-label', canvas.getAttribute('aria-label')); canvas.replaceWith(v); v.after(w);
    const k = this.tela = document.createElement('canvas'); k.id = 'tela'; k.setAttribute('aria-hidden', 'true'); w.after(k);
    v.addEventListener('ended', () => this.finisci());
    this.salta = document.createElement('button'); this.salta.type = 'button'; this.salta.id = 'salta'; this.salta.textContent = 'Salta';
    this.salta.addEventListener('click', () => this.finisci()); sezione.querySelector('.fisso').append(this.salta);
    this.rivedi = document.createElement('button'); this.rivedi.type = 'button'; this.rivedi.id = 'rivedi'; this.rivedi.textContent = 'Rivedi';
    this.rivedi.addEventListener('click', () => { if (this.stato === 'fine') { this.daCapo(); this.parti(); } }); sezione.querySelector('.fisso').append(this.rivedi);
    this.carico = document.createElement('div'); this.carico.id = 'carico'; this.carico.setAttribute('role', 'status'); sezione.querySelector('.fisso').append(this.carico);
    w.addEventListener('ended', () => this.daCapo());
    // certi dispositivi (risparmio energetico) vietano l'avvio finché non c'è un tocco vero: il primo dito che si alza, clic o tasto sblocca i due video
    for (const t of ['touchend', 'click', 'keydown']) addEventListener(t, () => this.sblocca(), { capture: true, passive: true });
    this.misura(); if (!fermo) this.daSolo();
    // finché il viaggio non è finito, sul primo schermo il dito fa partire il video invece di scorrere
    let y = null, x = 0, inCima = false, preso = false;   // preso: questo gesto comanda il video, la pagina non si muove
    sezione.addEventListener('touchstart', (e) => { y = e.touches.length === 1 ? e.touches[0].clientY : null; x = e.touches[0].clientX; inCima = scrollY <= 0; preso = false; }, { passive: true });
    sezione.addEventListener('touchmove', (e) => {
      if (preso) { if (e.cancelable) e.preventDefault(); return; }
      if (y === null || scrollY > 4) return;
      const su = y - e.touches[0].clientY;
      // dall'armadio: tirare giù, partendo già dalla cima, riavvolge il viaggio
      if (this.stato === 'fine') { if (inCima && su < 0) { if (e.cancelable) e.preventDefault(); if (su < -40 && -su > Math.abs(e.touches[0].clientX - x)) { preso = true; this.torna(); } } return; }
      if (this.stato === 'torna') { if (e.cancelable) e.preventDefault(); return; }
      if (this.stato === 'corre' || su > 0) { if (e.cancelable) e.preventDefault(); if (su > 12) { preso = true; this.parti(); } }
    }, { passive: false });
    sezione.addEventListener('touchend', () => { if (this.stato === 'corre' && !this.vietato && !this.film && v.paused && !v.ended && v.src) this.suona(); });
    let mosso = 0; addEventListener('scroll', () => { mosso = performance.now(); }, { passive: true });
    // rotella e trackpad: un gesto fa partire il video, il resto della corsa non conta; arrivati all'armadio la pagina scorre dal gesto successivo
    let rota = 0, spinta = 0; const ferma = (e) => { if (e.cancelable) e.preventDefault(); e.stopPropagation(); };
    sezione.addEventListener('wheel', (e) => {
      const t = e.timeStamp, nuovo = t - rota > 400 || (this.stato === 'fine' && t - this.arrivo > 1800); rota = t; if (e.ctrlKey) return;
      if (this.stato === 'fine') {
        if (nuovo) { this.libero = true; spinta = 0; }
        if (!this.libero) { ferma(e); return; }
        if (scrollY <= 0 && e.deltaY < 0) { ferma(e); if (t - mosso > 500 && (spinta -= e.deltaY) > 60) { spinta = 0; this.torna(); } }
      } else if (this.stato === 'torna') ferma(e);
      else if (scrollY < 4 && (this.stato === 'corre' || e.deltaY > 0)) { ferma(e); if (!nuovo) return; if (this.stato === 'inizio') this.parti(); else if (this.vietato && ++this.negati > 1) this.finisci(); }
    }, { passive: false });
    addEventListener('keydown', (e) => {
      if (scrollY > 4 || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,textarea,button,a,[role=dialog]')) return;
      const giu = ['ArrowDown', 'PageDown', ' '].includes(e.key), su = ['ArrowUp', 'PageUp'].includes(e.key); if (!giu && !su) return;
      if (this.stato === 'corre' || this.stato === 'torna') e.preventDefault(); else if (this.stato === 'inizio' && giu) { e.preventDefault(); if (!e.repeat) this.parti(); } else if (this.stato === 'fine' && (su || e.repeat)) { e.preventDefault(); if (su && !e.repeat) this.torna(); }
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (this.film) return; if (this.stato === 'corre' && v.paused) this.suona(); if (this.stato === 'torna') this.daCapo(); });
  }
  misura() {
    const lato = innerWidth / innerHeight < 0.85 ? 'v' : 'o'; if (lato === this.lato) return; this.lato = lato;
    if (this.stato === 'corre') this.finisci(); else if (this.stato === 'torna') this.daCapo();
    this.indietro = null;
    this.v.poster = `${this.base}${lato}/000.webp`;
    if (!this.fermo) this.scarica();
  }
  // dalla versione migliore alla più leggera: si scende se la linea non basta; un errore di rete non è definitivo, si riprova
  scarica() {
    const lato = this.lato; this.quota = 0;
    const giu = async () => {
      const hd = await this.fino(); this.est = (await formato(this.v, lato)) || 'h264'; let male;
      const scelte = [...(hd ? [['-hd', 7, hd]] : []), ['', 7, this.est], ...(this.est === 'h264' ? [] : [['', 7, 'h264']]), ['-lieve', 0, 'h264'], ['-lieve', 0, 'av1']]; let rotto = '';
      for (const [nome, entro, est] of scelte) {
        if (est === rotto || (male?.name === 'AbortError' && est === 'h264' && !nome)) continue;     // formato che qui non si legge, o linea troppo lenta per il più pesante
        try { await this.carica(this.v, `${lato}${nome}.${est}`, entro, (q) => { this.quota = q; this.avviso(); }); if (est === 'h264') this.est = est; return; }
        catch (e) { if (lato !== this.lato) return this.pronto; male = e; if (e.message === 'formato') rotto = est; if (nome === '-lieve') await new Promise((x) => setTimeout(x, 800)); }
      }
      throw male;
    };
    const p = this.pronto = giu(); p.catch(() => { if (this.pronto === p) this.pronto = null; });
  }
  avviso() {
    const si = this.stato === 'corre' && !this.sez.classList.contains('suona');
    this.carico.textContent = !si ? '' : this.vietato ? (this.dita ? 'Tocca per far partire il film' : 'Clicca per far partire il film') : performance.now() - this.via > 600 && this.quota < 1 ? `Carico il film ${Math.round(this.quota * 100)}%` : '';
  }
  // entrando: il tempo di leggere il titolo e il film va da sé, una volta sola, se nel frattempo non si è fatto altro
  async daSolo() {
    await new Promise((si) => setTimeout(si, 2200)); await Promise.resolve(this.pronto).catch(() => {});
    if (document.hidden) await new Promise((si) => document.addEventListener('visibilitychange', () => setTimeout(si, 600), { once: true }));
    if (this.stato !== 'inizio' || this.visto || scrollY > 4 || !this.v.src) return;
    this.auto = true; this.parti();
  }
  // il video è vietato: si proietta sulla tela
  aTela(blob, fine, male, via = () => {}) {
    if (!puoProiettare() || !blob) { male(); return; }
    this.film?.ferma(); this.film = proietta(this.tela, blob, { via: () => { this.sez.classList.add('tela'); via(); }, fine, male: () => { this.film = null; this.sez.classList.remove('tela'); male(); } });
  }
  spegni() { this.film?.ferma(); this.film = null; }
  // dentro un tocco vero: il permesso vale poi per tutta la visita
  sblocca() {
    const { v, w } = this;
    if (!v.src && !this.sbloccato) { this.sbloccato = true; v.play().catch(() => {}); }
    if (!this.wok) { const p = w.play(); if (w.src) { this.wok = true; p.then(() => { if (this.stato !== 'torna') w.pause(); }, () => {}); } else p.catch(() => {}); }
    if (this.stato === 'corre' && !this.film && (this.vietato || v.paused) && v.src && !v.ended) { this.gesto = true; this.suona(); }
  }
  // schermi grandi: la versione in alta definizione, se il computer la regge e la linea è buona
  async fino() {
    const c = navigator.connection; if (this.dita || this.lato !== 'o' || innerWidth * (devicePixelRatio || 1) < 1250 || c?.saveData || c?.downlink < 3) return null;
    const f = await formato(this.v, 'o-hd'); return f === 'h264' ? null : f;     // in H.264 peserebbe troppo: meglio 1080p
  }
  // tutto in memoria prima di partire: durante il viaggio la rete non conta più
  // con "entro" si rinuncia presto se, a questa velocità, il video non arriverebbe in quei secondi
  async carica(v, nome, entro, quota) {
    const lato = this.lato, stop = new AbortController();
    const r = await fetch(`${this.base}video/${nome}.mp4`, { signal: stop.signal }); if (!r.ok) throw new Error(r.status);
    const tot = +r.headers.get('content-length'), tipo = 'video/mp4'; let b;
    if (quota && tot) {
      const pezzi = [], leggi = r.body.getReader(), t0 = performance.now(); let n = 0;
      const guardia = entro && setInterval(() => { const t = (performance.now() - t0) / 1000; if (t > entro || t * tot > n * entro) stop.abort(); }, 1800);
      try { for (;;) { const { done, value } = await leggi.read(); if (done) break; pezzi.push(value); n += value.length; quota(n / tot); } } finally { clearInterval(guardia); }
      b = new Blob(pezzi, { type: tipo });
    } else b = new Blob([await r.arrayBuffer()], { type: tipo });
    if (lato !== this.lato) throw new Error('girato'); if (v.src) URL.revokeObjectURL(v.src);
    v.src = URL.createObjectURL(b); v.blob = b;
    // certi dispositivi dichiarano un formato e poi non lo leggono: lo si scopre subito, non quando si preme
    const letto = quota && new Promise((si, no) => { const t = setTimeout(si, 1000); v.addEventListener('loadedmetadata', () => { clearTimeout(t); si(); }, { once: true }); v.addEventListener('error', () => { clearTimeout(t); no(new Error('formato')); }, { once: true }); });
    v.load(); await letto;
  }
  // il video di ritorno si scarica solo quando può servire, cioè arrivati all'armadio
  prepara() { if (!this.indietro && !this.fermo) { this.indietro = this.carica(this.w, `${this.lato}-ritorno.${this.est}`); this.indietro.catch(() => { this.indietro = null; }); } return this.indietro; }
  async torna() {
    if (this.stato !== 'fine') return; this.stato = 'torna';
    if (this.fermo) { this.daCapo(); return; }
    const w = this.w;
    try {
      await Promise.race([this.prepara(), new Promise((_, no) => setTimeout(no, 3000))]);
      w.currentTime = 0;
      try { await w.play(); } catch (e) {
        if (e.name !== 'NotAllowedError') throw e; if (this.stato !== 'torna') return;
        this.sez.classList.remove('tela'); this.aTela(w.blob, () => this.daCapo(), () => this.daCapo(), () => { this.sez.classList.add('torna'); this.inizio(); }); return;
      }
      if (this.stato !== 'torna') return; this.sez.classList.remove('tela'); this.sez.classList.add('torna'); this.inizio();
    } catch { this.daCapo(); }
  }
  // di nuovo sulle tavole, pronti a ripartire
  daCapo() {
    const { v, w } = this; if (this.stato === 'inizio') return; this.stato = 'inizio'; clearTimeout(this.pausa); v.pause(); this.spegni(); this.inizio();
    const via = () => { this.sez.classList.remove('torna', 'tela'); w.pause(); };
    if (v.src && v.currentTime > 0) { v.addEventListener('seeked', () => requestAnimationFrame(via), { once: true }); v.currentTime = 0; } else via();
  }
  async parti() {
    if (this.stato !== 'inizio') return; this.stato = 'corre'; this.visto = true;
    if (this.fermo) { this.finisci(); return; }
    this.sez.classList.add('corre');
    this.via = performance.now(); this.vietato = this.gesto = false; this.negati = 0; if (!this.pronto) this.scarica();
    const orologio = setInterval(() => this.avviso(), 300);
    try { await this.pronto; } catch { this.finisci(); return; } finally { clearInterval(orologio); }     // si aspetta, dicendo a che punto è: all'armadio si salta solo se il video non c'è proprio
    if (this.stato === 'corre') this.suona();
  }
  suona() {
    if (this.film) return;
    const conTocco = this.gesto; this.gesto = false;
    this.v.play().then(() => { this.vietato = false; this.sez.classList.add('suona'); this.avviso(); this.segui(); }, (e) => {
      if (this.stato !== 'corre' || e.name === 'AbortError') return;
      if (e.name !== 'NotAllowedError' || conTocco) { this.finisci(); return; }
      if (this.film) return;
      this.aTela(this.v.blob, () => this.finisci(), () => {
        if (this.stato !== 'corre') return;
        if (this.auto) { this.auto = false; this.stato = 'inizio'; this.sez.classList.remove('corre', 'suona'); return; }     // non l'ha chiesto nessuno: si aspetta in silenzio
        this.vietato = true; this.avviso();
      });
      if (this.film) { this.sez.classList.add('suona'); this.avviso(); this.segui(); }
    });
  }
  // chi ascolta sa a che secondo è il film, finché va
  segui() { if (this.segue) return; this.segue = true; const giro = () => { if (this.stato !== 'corre') { this.segue = false; this.passo(null); return; } this.passo(this.film ? this.film.tempo : this.v.currentTime); requestAnimationFrame(giro); }; giro(); }
  finisci() { if (this.stato === 'fine') return; this.stato = 'fine'; this.auto = false; this.spegni(); this.libero = false; this.arrivo = performance.now(); this.sez.classList.remove('corre', 'suona'); this.avviso(); this.fine(); this.pausa = setTimeout(() => this.v.pause(), 600); setTimeout(() => this.stato === 'fine' && this.prepara(), 1200); }
}
