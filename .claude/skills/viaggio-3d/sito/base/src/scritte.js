import { DATI, ESEMPIO } from './dati.js';
// Testo vero sopra il video, acceso e spento dal tempo del film: resta nitido, si traduce, si cambia senza rifare niente
export function scritte(dove) {
  const ul = document.createElement('ul'); ul.id = 'dati';
  const voci = DATI.map((d) => { const li = document.createElement('li'), p = document.createElement('p'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = d.numero; s.textContent = d.testo; p.append(b, ' ', s); li.append(p); li.addEventListener('animationend', (e) => { if (e.target === li) li.classList.remove('via'); }); ul.append(li); return li; });
  if (ESEMPIO) { const n = document.createElement('small'); n.id = 'esempio'; n.textContent = 'Dati di esempio'; dove.append(n); }
  dove.append(ul); let ora = -1;
  return (t) => {       // t = secondi del film, null = film fermo
    const i = t === null ? -1 : DATI.findIndex((d) => t >= d.da && t < d.a); if (i === ora) return;
    if (voci[ora]) { voci[ora].classList.remove('ora'); if (t !== null) voci[ora].classList.add('via'); } if (voci[i]) { voci[i].classList.remove('via'); voci[i].classList.add('ora'); } ora = i; dove.classList.toggle('dati', i >= 0);
  };
}
