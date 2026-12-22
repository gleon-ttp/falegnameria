import Lenis from 'lenis';
import { DITTA } from './config.js';
import { Film } from './film.js';
import { Viaggio } from './viaggio.js';
import { Nome } from './nome.js';

const $ = (id) => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;

for (const el of document.querySelectorAll('[data-ditta]')) {
  const k = el.dataset.ditta; el.textContent = DITTA[k];
  if (k === 'telefono') el.href = `tel:${DITTA[k].replace(/\s/g, '')}`;
  if (k === 'email') el.href = `mailto:${DITTA[k]}`;
}

// a dito: niente scorrimento artificiale e viaggio in video
const tocco = matchMedia('(pointer:coarse)').matches;
document.documentElement.classList.toggle('tocco', tocco);
const lenis = reduced || tocco ? null : new Lenis({ lerp: 0.09 });
const vai = (el) => (lenis ? lenis.scrollTo(el, el.id === 'mobile' ? { duration: 5, easing: (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2) } : {}) : el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }));
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const el = document.querySelector(a.getAttribute('href')); if (!el) return;
  e.preventDefault();
  if (tocco && el.id === 'film') { vai(el); film.torna(); return; }
  if (tocco && el.id === 'mobile') { vai(sezFilm); if (a.classList.contains('skip')) film.finisci(); else film.parti(); return; }
  vai(el);
});

/* ---------- il piano sequenza ---------- */
const radice = document.documentElement, sezFilm = $('film'), base = `${import.meta.env.BASE_URL}film/`;
const nome = new Nome($('foto'), base, reduced); let invitato = false;
function posaNome() {
  const r = $('foto').getBoundingClientRect(); nome.misura(film.lato, r.width, r.height); nome.mostra(aperto && stato.id === 'armadio');
  if (nome.attivo && !invitato) { invitato = true; setTimeout(() => nome.invito(), 700); }
}
const film = tocco
  ? new Viaggio(sezFilm, $('scena'), base, { fermo: reduced, fine() { aperto = true; foto(); posaNome(); sezFilm.classList.add('aperto'); $('pannello').inert = false; $('inizio').classList.add('via'); }, inizio() { aperto = false; nome.mostra(false); sezFilm.classList.remove('aperto'); $('pannello').inert = true; $('inizio').classList.remove('via'); } })
  : new Film($('scena'), base);
const tra = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
let corso = 0, aperto = false;
function racconta(dt) {
  const r = sezFilm.getBoundingClientRect(), h = innerHeight;
  if (r.bottom < 0) return;
  // l'ultimo schermo e mezzo è fermo: si sceglie il mobile
  const meta = tra(-r.top, 0, r.height - h * 2.1);
  corso = reduced ? (meta < 0.5 ? 0 : 1) : corso + (meta - corso) * Math.min(1, dt * 9);
  if (Math.abs(meta - corso) < 0.0004) corso = meta;
  film.mostra(corso);
  const ini = 1 - tra(corso, 0.02, 0.1); radice.style.setProperty('--inizio', ini); $('inizio').classList.toggle('via', ini === 0);
   const ora = corso > 0.985;
  if (ora !== aperto) { aperto = ora; sezFilm.classList.toggle('aperto', ora); $('pannello').inert = !ora; posaNome(); }
  if (corso > 0.55) foto();
}

/* ---------- mobile e legno ---------- */
const MOBILI = {
  armadio: { sigla: 'arm', nome: 'Armadio', nota: 'Quattro ante a telaio, ripiani, appenderia e due cassetti. Le misure le prendiamo a casa tua.' },
  comodino: { sigla: 'com', nome: 'Comodino', nota: 'Due cassetti con pomolo in ottone e gambe tornite. Alto quanto il tuo letto.' },
};
const LEGNI = {
  rovere: ['Rovere', 'Chiaro e dorato, fiamma marcata. Duro, non teme l’uso di tutti i giorni.'],
  noce: ['Noce', 'Bruno caldo, venatura morbida. Al tatto è il più setoso.'],
  frassino: ['Frassino', 'Il più chiaro. Elastico e tenace, porta luce nelle stanze piccole.'],
  ciliegio: ['Ciliegio', 'Rosato, grana fine. Con la luce e gli anni si scalda ancora.'],
  moro: ['Moro', 'Rovere scurito, quasi nero, con il poro che resta in vista.'],
};
const stato = { id: 'armadio', legno: 'rovere', scelto: false };
$('tipi').innerHTML = Object.entries(MOBILI).map(([k, m]) => `<label><input type="radio" name="tipo" id="tipo-${k}" value="${k}"${k === 'armadio' ? ' checked' : ''}><span>${m.nome}</span></label>`).join('');
$('legni').innerHTML = Object.entries(LEGNI).map(([k, e]) => `<label><input type="radio" name="legno" id="legno-${k}" value="${k}"${k === 'rovere' ? ' checked' : ''}><i style="background-image:url(${import.meta.env.BASE_URL}legni/${k}.webp)"></i>${e[0]}</label>`).join('');
const frase = () => `${MOBILI[stato.id].nome} in ${LEGNI[stato.legno][0].toLowerCase()}`;
let ultimaFoto = '';
const via = (id, legno) => `${film.base}${film.lato}/${MOBILI[id].sigla}_${legno}.webp`;
async function foto() {
  const u = via(stato.id, stato.legno); if (u === ultimaFoto) return; ultimaFoto = u;
  const im = new Image(); im.src = u; im.alt = ''; await im.decode().catch(() => {});
  if (ultimaFoto !== u) return;
  const q = $('foto'); q.append(im); setTimeout(() => { while (q.children.length > 1 && q.firstChild !== im) q.firstChild.remove(); }, 750);
}
function mostra() { $('titolo').textContent = frase(); $('nota').textContent = MOBILI[stato.id].nota; $('lnota').textContent = LEGNI[stato.legno][1]; }
$('pannello').addEventListener('input', (e) => { const t = e.target; stato.scelto = true; if (t.name === 'tipo') stato.id = t.value; else stato.legno = t.value; mostra(); foto(); posaNome(); progetto(); });
$('pannello').addEventListener('pointerover', (e) => { const i = e.target.closest('label')?.querySelector('input'); if (i) new Image().src = i.name === 'tipo' ? via(i.value, stato.legno) : via(stato.id, i.value); });
$('pannello').addEventListener('submit', (e) => e.preventDefault());
$('chiedi').addEventListener('click', () => { stato.scelto = true; progetto(); });
mostra();
if (tocco) sezFilm.addEventListener('touchstart', () => foto(), { once: true, passive: true });

/* ---------- le stanze ---------- */
const STANZE = [
  ['cucina', 'Cucina', 'Ante, colonne, piani e isola pensati intorno a come cucini, non a un modulo da sessanta.', 'Parliamo della cucina'],
  ['pranzo', 'Pranzo', 'Il tavolo giusto è lungo quanto la tua domenica: lo facciamo al centimetro.', 'Parliamo del tavolo'],
  ['soggiorno', 'Soggiorno', 'Librerie a tutta parete che seguono nicchie, travi e soffitti storti.', 'Parliamo del soggiorno'],
  ['camera', 'Camera', 'Letti, comodini e armadi nello stesso legno, anche sotto un tetto inclinato.', 'Parliamo della camera'],
  ['studio', 'Studio', 'Scrivanie con la misura delle tue braccia e il passaggio dei cavi già risolto.', 'Parliamo dello studio'],
];
const assi = $('assi'), scatto = (k) => `${import.meta.env.BASE_URL}foto/${k}.webp`;
assi.innerHTML = Array.from({ length: 8 }, (_, i) => `<div style="--i:${i}"></div>`).join('');
let stanza = -1;
async function apri(i) {
  if (i === stanza) return; stanza = i;
  const [k, nome, testo, invita] = STANZE[i];
  [...$('elenco').children].forEach((b, j) => b.setAttribute('aria-pressed', j === i));
  assi.setAttribute('aria-label', `${nome}, immagine di esempio`); $('stesto').textContent = testo; $('slink').textContent = invita;
  const im = new Image(); im.src = scatto(k); await im.decode().catch(() => {});
  if (stanza !== i) return;
  [...assi.children].forEach((d, j) => {
    const b = document.createElement('b'), g = new Image(); g.src = im.src; g.alt = ''; g.style.left = `${-j * 100}%`; b.append(g);
    if (d.children.length) b.className = 'su'; while (d.children.length > 1) d.firstChild.remove(); d.append(b);
  });
}
$('elenco').innerHTML = STANZE.map(([, n]) => `<button type="button">${n}</button>`).join('');
[...$('elenco').children].forEach((b, i) => {
  b.addEventListener('click', () => apri(i));
  b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') apri(i); });
});
apri(0);
$('slink').addEventListener('click', () => { const m = $('messaggio'); if (!m.value.trim() || m.dataset.auto === m.value) m.value = m.dataset.auto = `Vorrei parlare di: ${STANZE[stanza][1].toLowerCase()}. `; });

/* ---------- il metodo ---------- */
const PASSI = [
  ['Ci sentiamo', 'Ci dici che cosa ti serve e per quale stanza. Bastano due foto e le misure a spanne.'],
  ['Misuriamo', 'Veniamo a casa tua con il metro, guardiamo la luce, i muri e che cosa c’è già.'],
  ['Disegniamo', 'Ricevi il disegno con le misure, i campioni di legno da toccare e il preventivo.'],
  ['Costruiamo', 'Le macchine tagliano e forano sulle misure del disegno. Il montaggio di prova si fa in officina.'],
  ['Montiamo', 'Portiamo e montiamo noi. Alla fine puliamo e ti spieghiamo come curare il legno.'],
];
$('passi').innerHTML = PASSI.map(([t, d], i) => `<li><b aria-hidden="true">${i + 1}</b><h3>${t}</h3><p>${d}</p></li>`).join('');
const metro = $('metro'), passo = (s) => metro.scrollBy({ left: s * $('passi').firstChild.offsetWidth, behavior: reduced ? 'auto' : 'smooth' });
$('prima').addEventListener('click', () => passo(-1)); $('dopo').addEventListener('click', () => passo(1));
{
  let x = null;
  metro.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { x = e.clientX; metro.classList.add('tira-metro'); metro.setPointerCapture(e.pointerId); } });
  metro.addEventListener('pointermove', (e) => { if (x !== null) { metro.scrollLeft -= e.clientX - x; x = e.clientX; } });
  for (const t of ['pointerup', 'pointercancel']) metro.addEventListener(t, () => { x = null; metro.classList.remove('tira-metro'); });
}

/* ---------- la richiesta ---------- */
function progetto() { const p = $('progetto'); p.hidden = !stato.scelto; p.firstElementChild.textContent = frase(); }
$('togli').addEventListener('click', () => { stato.scelto = false; progetto(); $('nome').focus(); });
$('richiesta').addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));
$('richiesta').addEventListener('submit', (e) => {
  e.preventDefault();
  const vuoti = ['nome', 'recapito'].map($).filter((i) => { const v = !i.value.trim(); i.toggleAttribute('aria-invalid', v); if (v) i.setAttribute('aria-invalid', 'true'); return v; });
  const out = $('invio'); out.replaceChildren();
  if (vuoti.length) { out.textContent = 'Ci servono il tuo nome e un recapito per risponderti.'; vuoti[0].focus(); return; }
  const testo = [`Nome: ${$('nome').value.trim()}`, `Recapito: ${$('recapito').value.trim()}`, stato.scelto && `Mobile: ${frase()}`, $('messaggio').value.trim()].filter(Boolean).join('\n');
  const p = document.createElement('p'), pre = document.createElement('pre'), b = document.createElement('button'), a = document.createElement('a');
  a.className = 'btn'; a.href = `mailto:${DITTA.email}?subject=${encodeURIComponent('Richiesta di preventivo')}&body=${encodeURIComponent(testo)}`; a.textContent = 'Apri nella tua email'; a.style.margin = '0 12px 0 0';
  p.textContent = `La richiesta è pronta, manca solo l’invio: aprila nella tua email oppure copiala e scrivi a ${DITTA.email}.`;
  pre.textContent = testo; b.type = 'button'; b.textContent = 'Copia il testo';
  b.onclick = () => navigator.clipboard.writeText(testo).then(() => { b.textContent = 'Copiato'; }, () => { getSelection().selectAllChildren(pre); b.textContent = 'Selezionato, ora copia'; });
  out.append(p, pre, a, b);
  out.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
});

/* ---------- ciclo ---------- */
const testata = $('testata');
let ultimo = performance.now(), yPrima = 0;
addEventListener('resize', () => { film.misura(); if (aperto) foto(); posaNome(); });
function giro(now) {
  requestAnimationFrame(giro);
  lenis?.raf(now);
  const dt = Math.min(0.1, (now - ultimo) / 1000); ultimo = now;
  if (Math.abs(scrollY - yPrima) > 6) { testata.classList.toggle('via', scrollY > yPrima && scrollY > 120); yPrima = scrollY; }
  testata.dataset.tone = aperto && sezFilm.getBoundingClientRect().bottom > 60 ? 'carta' : 'chiaro';
  if (!tocco) racconta(dt);
}
requestAnimationFrame(giro);
