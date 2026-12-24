// Dal disegno al mobile: si trascina il confine e il disegno tecnico diventa l'armadio finito.
const TAPPE = [
  ['Misuriamo e disegniamo', 'Veniamo a casa tua con il metro. Ricevi il disegno con le quote, i campioni di legno e il preventivo.', 0.08],
  ['Costruiamo', 'Tagliamo e foriamo sulle misure del disegno. Il montaggio di prova si fa in officina.', 0.56],
  ['Montiamo', 'Portiamo e montiamo noi. Alla fine puliamo e ti spieghiamo come curare il legno.', 1],
];
export function fasi(reduced) {
  const $ = (id) => document.getElementById(id), q = $('confronto'), cur = $('avanza'), tap = $('tappe'); let v = 0.08, giro = 0, toccato = false;
  tap.innerHTML = TAPPE.map(([t, d]) => `<li><button type="button">${t}</button><p>${d}</p></li>`).join('');
  const metti = (x) => { v = Math.min(1, Math.max(0, x)); q.style.setProperty('--v', v); cur.value = Math.round(v * 100); const a = v < 0.3 ? 0 : v < 0.86 ? 1 : 2; [...tap.children].forEach((l, i) => { l.classList.toggle('ora', i === a); l.firstChild.setAttribute('aria-pressed', i === a); }); cur.setAttribute('aria-valuetext', TAPPE[a][0]); };
  const vai = (a, ms = 900) => { cancelAnimationFrame(giro); if (reduced) { metti(a); return; } const da = v, t0 = performance.now(); const p = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); metti(da + (a - da) * (1 - (1 - k) ** 4)); if (k < 1) giro = requestAnimationFrame(p); }; giro = requestAnimationFrame(p); };
  tap.addEventListener('click', (e) => { const i = [...tap.children].indexOf(e.target.closest('li')); if (i >= 0) { toccato = true; vai(TAPPE[i][2]); } });
  cur.addEventListener('input', () => { toccato = true; cancelAnimationFrame(giro); metti(cur.value / 100); });
  let preso = false, sx = 0, sv = 0; const largo = () => q.getBoundingClientRect();
  q.addEventListener('pointerdown', (e) => { if (e.button) return; const r = largo(); preso = true; toccato = true; cancelAnimationFrame(giro); q.setPointerCapture(e.pointerId); sx = e.clientX; sv = v; if (e.pointerType === 'mouse' && Math.abs((e.clientX - r.left) / r.width - v) > 0.06) { vai((e.clientX - r.left) / r.width, 350); sv = (e.clientX - r.left) / r.width; } });
  q.addEventListener('pointermove', (e) => { if (!preso || Math.abs(e.clientX - sx) < 3) return; cancelAnimationFrame(giro); metti(sv + (e.clientX - sx) / largo().width); });
  for (const t of ['pointerup', 'pointercancel']) q.addEventListener(t, () => { preso = false; });
  metti(reduced ? 0.56 : 0.08);
  if (!reduced) new IntersectionObserver((s, o) => { if (s[0].isIntersecting) { o.disconnect(); if (!toccato) vai(0.56, 2200); } }, { threshold: 0.55 }).observe(q);
}
