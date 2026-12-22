import Lenis from 'lenis';
import { DITTA } from './config.js';
import { Stage } from './three/stage.js';
import { MOBILI, peso } from './three/furniture.js';
import { ESSENZE } from './three/wood.js';
import { R } from './three/log.js';

const $ = (id) => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

for (const el of document.querySelectorAll('[data-ditta]')) {
  const k = el.dataset.ditta; el.textContent = DITTA[k];
  if (k === 'telefono') el.href = `tel:${DITTA[k].replace(/\s/g, '')}`;
  if (k === 'email') el.href = `mailto:${DITTA[k]}`;
}

/* ---------- scena ---------- */
const secs = { hero: $('hero'), taglio: $('taglio'), nascita: $('nascita'), mobile: $('mobile'), contatti: $('contatti') };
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
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 30) { gesso.classList.remove('on'); invito.textContent = 'Tieni premuto e trascina una linea attraverso il tronco.'; return; }
    if (stage.log.closing) { gesso.classList.remove('on'); return; }
    const pieno = stage.log.pieces.length >= 12;
    if (taglia(a, b)) invito.textContent = stage.log.pieces.length >= 12 ? 'Basta così: ricomponilo e ricomincia.' : 'Venature vere a ogni taglio. Ancora uno?';
    else invito.textContent = pieno ? 'Basta così: ricomponilo e ricomincia.' : 'La linea deve attraversare il tronco da parte a parte.';
  });
  $('taglia').addEventListener('click', () => {
    toccato = true;
    const [p, q] = stage.face(), cx = (p[0] + q[0]) / 2, cy = (p[1] + q[1]) / 2, len = Math.hypot(p[0] - q[0], p[1] - q[1]) * 0.75, a = Math.random() * Math.PI;
    const d = [Math.cos(a) * len, Math.sin(a) * len];
    gessoDa([cx - d[0], cy - d[1]], [cx + d[0], cy + d[1]], reduced ? 0 : 320);
  });
  $('ricomponi').addEventListener('click', () => { stage.log.recompose(); $('ricomponi').hidden = true; invito.textContent = 'Trascina una linea sul tronco: lo tagliamo lì.'; });
  sleep(1300).then(() => { if (!toccato && scrollY < 60) { const [a, b] = stage.face(); gessoDa(a, b, reduced ? 0 : 520); } });
}

/* ---------- la lama ---------- */
const TAGLI = [
  [38, 'Taglio tangenziale', 'Fiamme larghe e mosse. Per piani e frontali che si fanno guardare.'],
  [74, 'Taglio semiradiale', 'Righe che si stringono verso i bordi. L’equilibrio tra disegno e tenuta.'],
  [101, 'Taglio radiale', 'Righe dritte e fitte, il più stabile. Per gambe, telai e ante.'],
];
function lama() {
  const v = +$('prof').value, [, n, d] = TAGLI.find((t) => v < t[0]);
  if ($('tnome').textContent !== n || !$('tdesc').textContent) { $('tnome').textContent = n; $('tdesc').textContent = d; }
  $('prof').setAttribute('aria-valuetext', n);
  if (stage) stage.depthUser = (R - 0.035) * (1 - v / 100);
}
let lamaMossa = false;
$('prof').addEventListener('input', () => { lamaMossa = true; lama(); }); lama();

/* ---------- configuratore ---------- */
const stato = { id: 'tavolo', legno: 'rovere', mis: Object.fromEntries(Object.entries(MOBILI).map(([k, m]) => [k, { ...m.def }])), scelto: false };
const NOMI = { L: 'Lunghezza', P: 'Profondità', H: 'Altezza' };
$('tipi').innerHTML = Object.entries(MOBILI).map(([k, m]) => `<label><input type="radio" name="tipo" id="tipo-${k}" value="${k}"${k === 'tavolo' ? ' checked' : ''}><span>${m.nome}</span></label>`).join('');
$('legni').innerHTML = Object.entries(ESSENZE).map(([k, e]) => `<label><input type="radio" name="legno" id="legno-${k}" value="${k}"${k === 'rovere' ? ' checked' : ''}><i style="background:repeating-linear-gradient(94deg,${e.light} 0 5px,color-mix(in srgb,${e.light},${e.dark} 45%) 7px 8px,${e.light} 11px 13px)"></i>${e.nome}</label>`).join('');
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
  $('ante').hidden = !m.apribile;
  if (stage) $('ante').textContent = stage.furn.openTo ? 'Chiudi le ante' : 'Apri le ante';
}
$('pannello').addEventListener('input', (e) => {
  const t = e.target; stato.scelto = true;
  if (t.name === 'tipo') { stato.id = t.value; stage?.setMobile(stato.id, stato.mis[stato.id]); if (stage) { stage.orbit.yaw = 0; } }
  else if (t.name === 'legno') { stato.legno = t.value; stage?.essenza(t.value); }
  else if (t.dataset.k) { stato.mis[stato.id][t.dataset.k] = +t.value; stage?.setMobile(stato.id, stato.mis[stato.id]); }
  mostra(); progetto();
});
$('pannello').addEventListener('submit', (e) => e.preventDefault());
const ante = () => { if (!stage || !MOBILI[stato.id].apribile) return; stage.furn.openTo = stage.furn.openTo ? 0 : 1; mostra(); };
$('ante').addEventListener('click', ante);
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
  const on = stage.mode === 'mobile' && Math.abs(scrollY - stage.box.mobile.a) < stage.h * 0.6;
  quote.style.opacity = on ? 1 : 0; if (!on) return;
  const f = stage.fit, l = f.L / 2, d = f.P / 2, cam = stage.camera.position, sz = cam.z >= 0 ? 1 : -1, sx = cam.x >= 0 ? 1 : -1, g = 0.14;
  const def = [
    [[-l, 0, sz * (d + g)], [l, 0, sz * (d + g)], f.L], [[sx * (l + g), 0, -d], [sx * (l + g), 0, d], f.P], [[-sx * (l + g), 0, sz * d], [-sx * (l + g), f.H, sz * d], f.H],
  ];
  def.forEach(([a, b, v], i) => {
    const p = stage.project(...a), q = stage.project(...b), n = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [-(q[1] - p[1]) / n * 7, (q[0] - p[0]) / n * 7];
    qg[i][0].setAttribute('d', `M${p}L${q}` + [p, q].map((e) => `M${e[0] - u[0]} ${e[1] - u[1]}L${e[0] + u[0]} ${e[1] + u[1]}`).join(''));
    qg[i][1].setAttribute('x', (p[0] + q[0]) / 2); qg[i][1].setAttribute('y', (p[1] + q[1]) / 2);
    const s = `${Math.round(v * 100)}`; if (qg[i][1].textContent !== s) qg[i][1].textContent = s;
    qg[i][1].style.opacity = n < 34 ? 0 : 1;
  });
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
  ['Disegniamo', 'Ricevi il progetto in 3D, i campioni di legno da toccare e un preventivo chiaro.'],
  ['Costruiamo', 'Scegliamo le tavole una per una. Durante il lavoro puoi passare in laboratorio a vedere.'],
  ['Montiamo', 'Portiamo e montiamo noi. Alla fine puliamo e ti spieghiamo come curare il legno.'],
];
$('passi').innerHTML = PASSI.map(([t, d], i) => `<li><b aria-hidden="true">${i + 1}</b><h3>${t}</h3><p>${d}</p></li>`).join('');
const metro = $('metro'), passo = (s) => metro.scrollBy({ left: s * $('passi').firstChild.offsetWidth, behavior: reduced ? 'auto' : 'smooth' });
$('prima').addEventListener('click', () => passo(-1)); $('dopo').addEventListener('click', () => passo(1));
{
  let x = null;
  metro.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { x = e.clientX; metro.classList.add('tira'); metro.setPointerCapture(e.pointerId); } });
  metro.addEventListener('pointermove', (e) => { if (x !== null) { metro.scrollLeft -= e.clientX - x; x = e.clientX; } });
  for (const t of ['pointerup', 'pointercancel']) metro.addEventListener(t, () => { x = null; metro.classList.remove('tira'); });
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
  a.className = 'btn bianco'; a.href = `mailto:${DITTA.email}?subject=${encodeURIComponent('Richiesta di preventivo')}&body=${encodeURIComponent(testo)}`; a.textContent = 'Apri nella tua email'; a.style.margin = '0 12px 0 0';
  p.textContent = `La richiesta è pronta, manca solo l’invio: aprila nella tua email oppure copiala e scrivi a ${DITTA.email}.`;
  pre.textContent = testo; b.type = 'button'; b.textContent = 'Copia il testo';
  b.onclick = () => navigator.clipboard.writeText(testo).then(() => { b.textContent = 'Copiato'; }, () => { getSelection().selectAllChildren(pre); b.textContent = 'Selezionato, ora copia'; });
  out.append(p, pre, a, b);
  out.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
});

/* ---------- ciclo ---------- */
const fasi = [...$('fasi').children], tone = $('testata'), sezioni = [...document.querySelectorAll('main>section')];
let ultimo = performance.now(), fase = -1, t0 = 0, yPrima = 0;
addEventListener('pointermove', (e) => { if (stage && e.pointerType === 'mouse') { stage.pointer.x = e.clientX / innerWidth * 2 - 1; stage.pointer.y = 1 - e.clientY / innerHeight * 2; } });
if (stage) { const ro = new ResizeObserver(() => stage.resize()); ro.observe($('scena')); ro.observe(document.body); }
function giro(now) {
  requestAnimationFrame(giro);
  lenis?.raf(now);
  const crudo = (now - ultimo) / 1000, dt = Math.min(0.05, Math.max(0.001, crudo)); ultimo = now;
  const s = sezioni.find((x) => { const r = x.getBoundingClientRect(); return r.top <= 36 && r.bottom > 36; });
  if (s && tone.dataset.tone !== s.dataset.tone) tone.dataset.tone = s.dataset.tone;
  // scendendo la testata si toglie di mezzo, risalendo torna
  if (Math.abs(scrollY - yPrima) > 6) { tone.classList.toggle('via', scrollY > yPrima && scrollY > 120); yPrima = scrollY; }
  if (!stage) return;
  // finché nessuno tocca la lama, si muove da sola per farsi notare
  if (stage.mode === 'lama' && !lamaMossa && !reduced) { t0 += dt; $('prof').value = 50 - Math.cos(t0 * 0.55) * 42; lama(); }
  stage.update(dt, scrollY);
  if (stage.visible) stage.adapt(crudo);
  quota();
  const c = stage.nascita, f = c < 0.27 ? 0 : c < 0.54 ? 1 : 2;
  if (f !== fase) { fase = f; fasi.forEach((x, i) => x.classList.toggle('on', i === f)); }
}
requestAnimationFrame(giro);
