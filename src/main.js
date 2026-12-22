import Lenis from 'lenis';
import { DITTA } from './config.js';
import { Stage } from './three/stage.js';
import { MOBILI, peso, costruisci } from './three/furniture.js';
import { ESSENZE } from './three/wood.js';

const $ = (id) => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

for (const el of document.querySelectorAll('[data-ditta]')) {
  const k = el.dataset.ditta; el.textContent = DITTA[k];
  if (k === 'telefono') el.href = `tel:${DITTA[k].replace(/\s/g, '')}`;
  if (k === 'email') el.href = `mailto:${DITTA[k]}`;
}

/* ---------- scena ---------- */
const secs = { hero: $('hero'), sega: $('sega'), disegno: $('disegno'), armadio: $('armadio'), mobile: $('mobile'), contatti: $('contatti') };
let stage = null;
try { stage = new Stage($('scena'), secs, reduced); } catch (e) { console.warn('3D non disponibile', e); document.documentElement.classList.add('no3d'); }

const lenis = reduced ? null : new Lenis({ lerp: 0.11 });
const vai = (el) => (lenis ? lenis.scrollTo(el) : el.scrollIntoView());
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const el = document.querySelector(a.getAttribute('href')); if (!el) return;
  e.preventDefault(); vai(el);
});

/* ---------- hero: il taglio ---------- */
const gesso = $('gesso'), linea = gesso.querySelector('line');
const segna = (a, b) => { linea.setAttribute('x1', a[0]); linea.setAttribute('y1', a[1]); linea.setAttribute('x2', b[0]); linea.setAttribute('y2', b[1]); };
const invito = $('invito');
let toccato = false;
function taglia(a, b) {
  gesso.classList.add('via'); setTimeout(() => gesso.classList.remove('on', 'via'), 500);
  const ok = stage.cutScreen(a, b);
  if (ok) $('ricomponi').hidden = false;
  return ok;
}
async function gessoDa(a, b, ms = 480) {
  gesso.classList.remove('via'); gesso.classList.add('on');
  const t0 = performance.now();
  for (let t = 0; t < 1;) { t = Math.min(1, (performance.now() - t0) / ms); segna(a, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); await new Promise(requestAnimationFrame); }
  return taglia(a, b);
}
if (stage) {
  let da = null;
  const hero = secs.hero, at = (e) => { const r = hero.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  hero.addEventListener('pointerdown', (e) => {
    if (e.button || e.target.closest('a,button')) return;
    da = at(e); toccato = true; hero.setPointerCapture(e.pointerId);
    gesso.classList.remove('via'); gesso.classList.add('on'); segna(da, da);
  });
  hero.addEventListener('pointermove', (e) => { if (da) segna(da, at(e)); });
  hero.addEventListener('pointercancel', () => { da = null; gesso.classList.remove('on'); });
  hero.addEventListener('pointerup', (e) => {
    if (!da) return; const a = da, b = at(e); da = null;
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 30) { gesso.classList.remove('on'); invito.textContent = 'Tieni premuto e trascina attraverso il tronco'; return; }
    if (stage.log.closing) { gesso.classList.remove('on'); return; }
    const pieno = stage.log.pieces.length >= 12;
    if (taglia(a, b)) invito.textContent = stage.log.pieces.length >= 12 ? 'È a pezzi: ricomponilo per ricominciare' : 'Prova ancora, anche di traverso';
    else invito.textContent = pieno ? 'È a pezzi: ricomponilo per ricominciare' : 'Attraversa il tronco da parte a parte';
  });
  $('taglia').addEventListener('click', () => {
    toccato = true;
    const [p, q] = stage.face(), cx = (p[0] + q[0]) / 2, cy = (p[1] + q[1]) / 2, len = Math.hypot(p[0] - q[0], p[1] - q[1]) * 0.75, a = Math.random() * Math.PI;
    const d = [Math.cos(a) * len, Math.sin(a) * len];
    gessoDa([cx - d[0], cy - d[1]], [cx + d[0], cy + d[1]], reduced ? 0 : 320);
  });
  $('ricomponi').addEventListener('click', () => { stage.log.recompose(); $('ricomponi').hidden = true; invito.textContent = 'Trascina una linea sul tronco per tagliarlo'; });
  const carico = $('carico');
  stage.load((p) => { carico.style.setProperty('--p', p); }).catch((e) => console.warn('Texture non caricate', e)).then(() => { carico.classList.add('via'); return sleep(1500); }).then(() => { if (!toccato && scrollY < 60) { const [a, b] = stage.face(); gessoDa(a, b, reduced ? 0 : 520); } });
}

/* ---------- configuratore ---------- */
const stato = { id: 'armadio', legno: 'rovere', mis: Object.fromEntries(Object.entries(MOBILI).map(([k, m]) => [k, { ...m.def }])), scelto: false };
const NOMI = { L: 'Lunghezza', P: 'Profondità', H: 'Altezza' };
$('tipi').innerHTML = Object.entries(MOBILI).map(([k, m]) => `<label><input type="radio" name="tipo" id="tipo-${k}" value="${k}"${k === 'armadio' ? ' checked' : ''}><span>${m.nome}</span></label>`).join('');
$('legni').innerHTML = Object.entries(ESSENZE).map(([k, e]) => `<label><input type="radio" name="legno" id="legno-${k}" value="${k}"${k === 'rovere' ? ' checked' : ''}><i style="background-image:url(${import.meta.env.BASE_URL}tex/${k}.webp)"></i>${e.nome}</label>`).join('');
$('misure').innerHTML = Object.entries(NOMI).map(([k, n]) => `<div><label for="mis-${k}"><span id="nome-${k}">${n}</span><output id="out-${k}" for="mis-${k}"></output></label><input class="righello" type="range" id="mis-${k}" data-k="${k}"></div>`).join('');
const frase = () => { const m = stato.mis[stato.id]; return `${MOBILI[stato.id].nome} in ${ESSENZE[stato.legno].nome.toLowerCase()}, ${m.L} × ${m.P} × ${m.H} cm`; };
function mostra() {
  const m = MOBILI[stato.id], v = stato.mis[stato.id];
  for (const k of 'LPH') {
    const i = $(`mis-${k}`); i.min = m.range[k][0]; i.max = m.range[k][1]; i.value = v[k];
    $(`out-${k}`).textContent = `${v[k]} cm`; i.setAttribute('aria-valuetext', `${v[k]} centimetri`);
  }
  $('nome-L').textContent = stato.id === 'tavolo' ? 'Lunghezza' : 'Larghezza';
  $('nota').textContent = `${m.nota(v)[0].toUpperCase()}${m.nota(v).slice(1)}, circa ${Math.round(peso(stato.id, v, ESSENZE[stato.legno].density))} kg di legno.`;
  $('ante').hidden = !m.apre;
  if (stage && m.apre) $('ante').textContent = m.apre[stage.furn.openTo ? 1 : 0];
  $('lnota').textContent = ESSENZE[stato.legno].nota;
}
$('pannello').addEventListener('input', (e) => {
  const t = e.target; stato.scelto = true;
  if (t.name === 'tipo') { stato.id = t.value; stage?.setMobile(stato.id, stato.mis[stato.id]); if (stage) { stage.orbit.yaw = 0; vicino(0); } }
  else if (t.name === 'legno') { stato.legno = t.value; stage?.essenza(t.value); }
  else if (t.dataset.k) { stato.mis[stato.id][t.dataset.k] = +t.value; stage?.setMobile(stato.id, stato.mis[stato.id]); }
  mostra(); progetto(); if (stato.id === 'armadio') tavola(true);
});
$('pannello').addEventListener('submit', (e) => e.preventDefault());
const ante = () => { if (!stage || !MOBILI[stato.id].apre) return; stage.furn.openTo = stage.furn.openTo ? 0 : 1; mostra(); };
$('ante').addEventListener('click', ante);
const vicino = (v) => { if (!stage) return; stage.macroTo = v; $('vicino').setAttribute('aria-pressed', !!v); $('vicino').textContent = v ? 'Intero' : 'Da vicino'; };
$('vicino').addEventListener('click', () => vicino(stage.macroTo ? 0 : 1));
$('chiedi').addEventListener('click', () => { stato.scelto = true; progetto(); });
mostra();
if (stage) {
  let p = null, mosso = 0;
  const el = $('presa'), o = stage.orbit;
  el.addEventListener('pointerdown', (e) => { p = [e.clientX, e.clientY]; mosso = 0; o.drag = true; o.vy = 0; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => {
    if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p = [e.clientX, e.clientY]; mosso += Math.abs(dx) + Math.abs(dy);
    o.yaw -= dx * 0.008; o.vy = -dx * 0.3; if (e.pointerType === 'mouse') o.pitch = Math.min(0.75, Math.max(-0.2, o.pitch + dy * 0.004));
  });
  const fine = (e) => { if (p && mosso < 6 && e.type === 'pointerup') { const r = el.getBoundingClientRect(); if (stage.hitsFurniture(e.clientX - r.left, e.clientY - r.top)) ante(); } p = null; o.drag = false; };
  el.addEventListener('pointerup', fine); el.addEventListener('pointercancel', fine);
}
// quote disegnate a matita blu intorno al mobile
const quote = $('quote');
quote.innerHTML = ['L', 'P', 'H'].map((k) => `<g data-k="${k}"><path/><text dy="6"></text></g>`).join('');
const qg = [...quote.children].map((g) => [g.querySelector('path'), g.querySelector('text')]);
function quota() {
  const on = stage.mode === 'casa' && Math.abs(scrollY - stage.box.mobile.a) < stage.h * 0.4 && stage.macro < 0.05 && stage.furn.open < 0.05;
  quote.style.opacity = on ? 1 : 0; if (!on) return;
  const f = stage.fit, l = f.L / 2, d = f.P / 2, cam = stage.camera.position, Z = stage.mob.group.position.z, sz = cam.z - Z >= 0 ? 1 : -1, sx = cam.x >= 0 ? 1 : -1, g = Math.min(0.14, f.L * 0.16);
  const def = [
    [[-l, 0, sz * (d + g)], [l, 0, sz * (d + g)], f.L], [[sx * (l + g), 0, -d], [sx * (l + g), 0, d], f.P], [[-sx * (l + g), 0, sz * d], [-sx * (l + g), f.H, sz * d], f.H],
  ];
  def.forEach(([a, b, v], i) => {
    const p = stage.project(a[0], a[1], a[2] + Z), q = stage.project(b[0], b[1], b[2] + Z), n = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [-(q[1] - p[1]) / n * 7, (q[0] - p[0]) / n * 7];
    qg[i][0].setAttribute('d', `M${p}L${q}` + [p, q].map((e) => `M${e[0] - u[0]} ${e[1] - u[1]}L${e[0] + u[0]} ${e[1] + u[1]}`).join(''));
    qg[i][1].setAttribute('x', (p[0] + q[0]) / 2); qg[i][1].setAttribute('y', (p[1] + q[1]) / 2);
    const s = `${Math.round(v * 100)}`; if (qg[i][1].textContent !== s) qg[i][1].textContent = s;
    qg[i][1].style.opacity = n < 34 ? 0 : 1;
  });
}

/* ---------- la tavola da disegno ---------- */
const tav = $('tavola'), foglio = document.querySelector('.foglio'), dis = $('disegno');
let ultimaT = '', nodi = null;
function tavola(forza) {
  if (!stage) return;
  const m = stato.mis.armadio, d = stage.pFoglio, c = stage.pArm, y = dis.getBoundingClientRect();
  if (y.top > stage.h || y.bottom < 0) return;
  const via = Math.min(1, Math.max(0, (d - 0.74) / 0.2)), traccia = Math.min(1, Math.max(0, (d + 0.12) / 0.5));
  foglio.style.opacity = 1 - via; dis.classList.toggle('libero', via > 0.02);
  tav.style.opacity = 1 - Math.min(1, Math.max(0, (d - 0.86) / 0.12));
  // durante l'arrivo del foglio la camera non è ancora di fronte: si usa l'inquadratura del foglio
  const v = stage.poses().foglio, H = m.H / 100, L = m.L / 100, P = m.P / 100;
  const k = stage.h / (2 * Math.tan(v.fov * Math.PI / 360) * (v.pos.z - P / 2)), cx = stage.w * (0.5 + v.sx), cy = stage.h * (0.5 + v.sy) + v.pos.y * k;
  const X = (x) => +(cx + x * k).toFixed(1), Y = (h) => +(cy - h * k).toFixed(1);
  const chiave = [m.L, m.P, m.H, stage.w, stage.h, k.toFixed(1), cy.toFixed(0)].join();
  if (chiave !== ultimaT || forza || !nodi) {
    ultimaT = chiave;
    const r = (x0, y0, x1, y1, cl) => `<rect class="${cl}" pathLength="1" x="${Math.min(X(x0), X(x1))}" y="${Y(y1)}" width="${Math.abs(x1 - x0) * k}" height="${Math.abs(y1 - y0) * k}"/>`;
    const quotaH = (xa, xb, yy, t) => `<g class="q"><path d="M${xa} ${yy}H${xb}M${xa - 5} ${yy + 5}l10-10M${xb - 5} ${yy + 5}l10-10"/><text x="${(xa + xb) / 2}" y="${yy - 8}">${t}</text></g>`;
    const quotaV = (ya, yb, xx, t) => `<g class="q"><path d="M${xx} ${ya}V${yb}M${xx - 5} ${ya + 5}l10-10M${xx - 5} ${yb + 5}l10-10"/><text transform="translate(${xx - 8} ${(ya + yb) / 2}) rotate(-90)">${t}</text></g>`;
    let s = '';
    for (const p of stage.sagome()) s += r(p.x0, p.y0, p.x1, p.y1, p.vista ? 'v' : 'n');
    s += r(-L / 2, 0, L / 2, H, 'f');
    s += quotaV(Y(H), Y(0), X(-L / 2) - 26, m.H);
    const lar = L > 1.5 ? (Math.min(1.08, (L - 0.056) * 0.5)) : 0;
    if (lar) { s += quotaH(X(-L / 2), X(-lar / 2), Y(0) + 34, Math.round((L - lar) * 50)) + quotaH(X(-lar / 2), X(lar / 2), Y(0) + 34, Math.round(lar * 100)) + quotaH(X(lar / 2), X(L / 2), Y(0) + 34, Math.round((L - lar) * 50)); }
    s += quotaH(X(-L / 2), X(L / 2), Y(0) + (lar ? 66 : 34), m.L);
    if (!stage.narrow) { // fianco e pianta
      const o = L / 2 + 0.62; s += r(o, 0, o + P, H, 'f') + r(o + P - 0.022, 0.07, o + P, H, 'v') + r(o, 0, o + 0.012, H, 'n') + `<path class="asse" d="M${X(o + P / 2)} ${Y(H) - 18}V${Y(0) + 18}"/>` + quotaH(X(o), X(o + P), Y(0) + 34, m.P);
      s += `<text class="t" x="${X(o)}" y="${Y(H) - 28}">Fianco</text>`;
    }
    s += `<text class="t" x="${X(-L / 2)}" y="${Y(H) - 28}">Prospetto</text>`;
    tav.innerHTML = s; nodi = [...tav.querySelectorAll('rect')];
    const pez = costruisci('armadio', m); $('cmis').textContent = `${m.L} × ${m.P} × ${m.H} cm`; $('cpez').textContent = pez.wood.length;
    const tl = $('tiraL'), th = $('tiraH');
    tl.style.transform = `translate(${X(L / 2)}px,${Y(H / 2)}px)`; th.style.transform = `translate(${X(0)}px,${Y(H)}px)`;
    for (const [e, a] of [[tl, 'L'], [th, 'H']]) { const g = MOBILI.armadio.range[a]; e.setAttribute('aria-valuemin', g[0]); e.setAttribute('aria-valuemax', g[1]); e.setAttribute('aria-valuenow', m[a]); e.setAttribute('aria-valuetext', `${m[a]} centimetri`); }
    tavola.k = k;
  }
  const n = nodi.length; nodi.forEach((e, i) => { const t = Math.min(1, Math.max(0, traccia * 1.6 - i / n * 0.6)); if (e.className.baseVal === 'n') e.style.opacity = t; else e.style.strokeDashoffset = 1 - t; });
  tav.style.setProperty('--q', Math.max(0, traccia * 3 - 2));
}
const contaPezzi = () => { $('pezzi').textContent = `${costruisci('armadio', stato.mis.armadio).wood.length} pezzi di legno, tagliati sulle misure che hai appena disegnato.`; };
contaPezzi();
function misuraA(a, v) {
  const [lo, hi] = MOBILI.armadio.range[a]; v = Math.round(Math.min(hi, Math.max(lo, v)));
  if (v === stato.mis.armadio[a]) return;
  stato.mis.armadio[a] = v; stage.misA = { ...stato.mis.armadio }; contaPezzi(); if (stato.id === 'armadio') { stage.setMobile('armadio', stato.mis.armadio); stato.scelto = true; mostra(); progetto(); }
}
for (const [id, a] of [['tiraL', 'L'], ['tiraH', 'H']]) {
  const e = $(id); let s = null;
  e.addEventListener('pointerdown', (ev) => { s = [ev.clientX, ev.clientY, stato.mis.armadio[a], tavola.k]; e.setPointerCapture(ev.pointerId); });
  e.addEventListener('pointermove', (ev) => { if (s) misuraA(a, s[2] + (a === 'L' ? (ev.clientX - s[0]) * 2 : s[1] - ev.clientY) / s[3] * 100); });
  for (const t of ['pointerup', 'pointercancel']) e.addEventListener(t, () => { s = null; });
  e.addEventListener('keydown', (ev) => { const v = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[ev.key]; if (v) { ev.preventDefault(); misuraA(a, stato.mis.armadio[a] + v); } });
}

/* ---------- le stanze ---------- */
const STANZE = [
  ['cucina', 'Cucina', 'Ante, colonne, piani e isola pensati intorno a come cucini, non a un modulo da sessanta.', 'Parliamo della cucina'],
  ['pranzo', 'Pranzo', 'Il tavolo giusto è lungo quanto la tua domenica: lo facciamo al centimetro.', 'Parliamo del tavolo'],
  ['soggiorno', 'Soggiorno', 'Librerie a tutta parete che seguono nicchie, travi e soffitti storti.', 'Parliamo del soggiorno'],
  ['camera', 'Camera', 'Letti, comodini e armadi nello stesso legno, anche sotto un tetto inclinato.', 'Parliamo della camera'],
  ['studio', 'Studio', 'Scrivanie con la misura delle tue braccia e il passaggio dei cavi già risolto.', 'Parliamo dello studio'],
];
const assi = $('assi'), foto = (k) => `${import.meta.env.BASE_URL}foto/${k}.webp`;
assi.innerHTML = Array.from({ length: 8 }, (_, i) => `<div style="--i:${i}"></div>`).join('');
let stanza = -1;
async function apri(i) {
  if (i === stanza) return; stanza = i;
  const [k, nome, testo, invita] = STANZE[i];
  [...$('elenco').children].forEach((b, j) => b.setAttribute('aria-pressed', j === i));
  assi.setAttribute('aria-label', `${nome}, immagine di esempio`); $('stesto').textContent = testo; $('slink').textContent = invita;
  const im = new Image(); im.src = foto(k); await im.decode().catch(() => {});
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
const tone = $('testata'), sezioni = [...document.querySelectorAll('main>section')];
const gruppi = [['sega', (s) => (s.pSega < 0.6 ? 0 : 1)], ['armadio', (s) => (s.pArm < 0.34 ? 0 : s.pArm < 0.62 ? 1 : -1)]].map(([id, f]) => [[...$(id).querySelectorAll('.fasi li')], f, -2]);
let ultimo = performance.now(), yPrima = 0;
addEventListener('pointermove', (e) => { if (stage && e.pointerType === 'mouse') { stage.pointer.x = e.clientX / innerWidth * 2 - 1; stage.pointer.y = 1 - e.clientY / innerHeight * 2; } });
if (stage) { const ro = new ResizeObserver(() => { stage.resize(); ultimaT = ''; }); ro.observe($('scena')); ro.observe(document.body); }
function giro(now) {
  requestAnimationFrame(giro);
  lenis?.raf(now);
  const crudo = (now - ultimo) / 1000, dt = Math.min(0.05, Math.max(0.001, crudo)); ultimo = now;
  const s = sezioni.find((x) => { const r = x.getBoundingClientRect(); return r.top <= 36 && r.bottom > 36; });
  if (s && tone.dataset.tone !== s.dataset.tone) tone.dataset.tone = s.dataset.tone;
  // scendendo la testata si toglie di mezzo, risalendo torna
  if (Math.abs(scrollY - yPrima) > 6) { tone.classList.toggle('via', scrollY > yPrima && scrollY > 120); yPrima = scrollY; }
  if (!stage) return;
  stage.update(dt, scrollY);
  if (stage.visible) stage.adapt(crudo);
  quota(); tavola();
  document.documentElement.style.setProperty('--velo', stage.pArm < 0.36 ? 1 : 0);
  for (const g of gruppi) { const f = g[1](stage); if (f !== g[2]) { g[2] = f; g[0].forEach((x, i) => x.classList.toggle('on', i === f)); } }
}
requestAnimationFrame(giro);
