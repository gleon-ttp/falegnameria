import Lenis from 'lenis';
import { Viaggio } from './viaggio.js';
import { scritte } from './scritte.js';
const $ = (id) => document.getElementById(id), reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
const tocco = matchMedia('(pointer:coarse)').matches;      // a dito: niente scorrimento artificiale
const lenis = reduced || tocco ? null : new Lenis({ lerp: 0.09 }), base = `${import.meta.env.BASE_URL}film/`, sez = $('film');
const vai = (el) => (lenis ? lenis.scrollTo(el) : el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }));
// a film finito resta l'ultima immagine, nitida; qui si aggiunge ciò che si può toccare (pannello, "+", nome)
let posata = '';
async function foto() { const u = `${base}${film.lato}/ultimo.webp`; if (u === posata) return; posata = u; const i = new Image(); i.src = u; i.alt = ''; await i.decode().catch(() => {}); if (posata === u) $('foto').replaceChildren(i); }
const film = new Viaggio(sez, $('scena'), base, { fermo: reduced, dita: tocco, passo: scritte(sez.querySelector('.fisso')), fine() { foto(); sez.classList.add('aperto'); $('inizio').inert = true; }, inizio() { sez.classList.remove('aperto'); $('inizio').inert = false; } });
for (const t of ['touchstart', 'pointermove', 'wheel', 'keydown']) addEventListener(t, () => foto(), { once: true, passive: true });
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'), el = a && document.querySelector(a.getAttribute('href')); if (!el) return; e.preventDefault();
  if (el.id === 'film') { vai(el); film.torna(); } else if (el.id === 'mobile') { vai(sez); film.parti(); } else { if (a.classList.contains('skip')) film.finisci(); vai(el); }
});
addEventListener('resize', () => { film.misura(); if (sez.classList.contains('aperto')) foto(); });
requestAnimationFrame(function giro(t) { requestAnimationFrame(giro); lenis?.raf(t); });
