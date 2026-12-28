// Quando il dispositivo vieta ai video di partire da soli (risparmio energetico), il film si proietta fotogramma per fotogramma su una tela: per quello non serve alcun permesso.
function scatole(d, da, a) { const r = {}; while (da + 8 <= a) { const n = d.getUint32(da) || a - da, t = String.fromCharCode(d.getUint8(da + 4), d.getUint8(da + 5), d.getUint8(da + 6), d.getUint8(da + 7)); if (n < 8) break; r[t] ??= [da + 8, da + n]; da += n; } return r; }
// indice dell'mp4: dove sta ogni fotogramma e quando va mostrato
function leggi(buf) {
  const d = new DataView(buf), u = (p) => d.getUint32(p); let b = scatole(d, 0, buf.byteLength);
  for (const k of ['moov', 'trak', 'mdia']) b = scatole(d, ...b[k]);
  const m = b.mdhd[0], scala = u(m + (d.getUint8(m) ? 20 : 12)); b = scatole(d, ...scatole(d, ...b.minf).stbl);
  const voce = b.stsd[0] + 8, tipo = String.fromCharCode(...new Uint8Array(buf, voce + 4, 4)), dett = scatole(d, voce + 86, voce + u(voce)), c = dett.avcC || dett.hvcC;
  const larga = d.getUint16(voce + 32), alta = d.getUint16(voce + 34), description = c && new Uint8Array(buf, c[0], c[1] - c[0]);
  const serie = (k, q) => { const o = [], p = b[k]?.[0]; if (p) for (let i = 0, n = u(p + 4); i < n; i++) q(o, p + 8 + i * 8); return o; };
  const durate = serie('stts', (o, p) => { for (let j = u(p); j--;) o.push(u(p + 4)); }), sfasi = serie('ctts', (o, p) => { for (let j = u(p); j--;) o.push(d.getInt32(p + 4)); });
  const chiavi = new Set(); if (b.stss) for (let i = 0, p = b.stss[0]; i < u(p + 4); i++) chiavi.add(u(p + 8 + i * 4) - 1);
  const z = b.stsz[0], fissa = u(z + 4), n = u(z + 8), s = b.stsc[0], co = b.stco[0], pezzi = [];
  let i = 0, r = 0, t = 0;
  for (let k = 0; k < u(co + 4) && i < n; k++) {
    while (r + 1 < u(s + 4) && u(s + 8 + (r + 1) * 12) <= k + 1) r++;
    let pos = u(co + 8 + k * 4);
    for (let j = u(s + 12 + r * 12); j-- && i < n; i++) { const lungo = fissa || u(z + 12 + i * 4); pezzi.push({ type: !b.stss || chiavi.has(i) ? 'key' : 'delta', timestamp: t + (sfasi[i] || 0), data: new Uint8Array(buf, pos, lungo) }); pos += lungo; t += durate[i]; }
  }
  const zero = pezzi.reduce((a, p) => Math.min(a, p.timestamp), Infinity); for (const p of pezzi) p.timestamp = Math.round((p.timestamp - zero) / scala * 1e6);
  const hex = (x) => x.toString(16).padStart(2, '0');
  const codec = tipo.startsWith('avc') ? `avc1.${[1, 2, 3].map((x) => hex(description[x])).join('')}` : tipo === 'av01' ? 'av01.0.13M.10' : 'hvc1.1.6.L153.B0';
  return { pezzi, config: { codec, codedWidth: larga, codedHeight: alta, ...(description && { description }) }, durata: t / scala };
}
export const puoProiettare = () => 'VideoDecoder' in window && 'EncodedVideoChunk' in window;
// ferma: funzione che interrompe; tempo: secondi mostrati. via() al primo fotogramma, fine() all'ultimo, male() se il dispositivo non ce la fa
export function proietta(tela, blob, { via, fine, male }) {
  const x = tela.getContext('2d'), pronti = []; let dec, pezzi = [], i = 0, vivo = true, ora = -1, prima = 0, finito = false, durata = 0;
  const io = { tempo: 0, ferma() { if (!vivo) return; vivo = false; clearTimeout(cane); for (const f of pronti.splice(0)) f.close(); if (dec && dec.state !== 'closed') dec.close(); } };
  const rotto = (e) => { if (vivo) { io.ferma(); male(e); } };
  const cane = setTimeout(() => ora < 0 && rotto(new Error('lento')), 4000);
  const dai = () => { while (vivo && i < pezzi.length && pronti.length + dec.decodeQueueSize < 6) { dec.decode(new EncodedVideoChunk(pezzi[i++])); if (i === pezzi.length) dec.flush().then(() => { finito = true; }, rotto); } };
  const giro = (t) => {
    if (!vivo) return; requestAnimationFrame(giro); dai(); if (!pronti.length && !finito) { prima = t; return; }     // in ritardo: il film aspetta, non salta
    if (ora < 0) { ora = 0; via(); } else ora += Math.min(t - prima, 60) / 1000; prima = t;
    let f = null; while (pronti.length && pronti[0].timestamp <= ora * 1e6 + 4000) { f?.close(); f = pronti.shift(); }
    if (f) { x.drawImage(f, 0, 0); f.close(); } io.tempo = Math.min(ora, durata);
    if (finito && !pronti.length && ora >= durata) { io.ferma(); fine(); }
  };
  (async () => {
    const l = leggi(await blob.arrayBuffer()); ({ pezzi, durata } = l); if (!(await VideoDecoder.isConfigSupported(l.config)).supported) throw new Error('formato'); if (!vivo) return;
    tela.width = l.config.codedWidth; tela.height = l.config.codedHeight;
    dec = new VideoDecoder({ output: (f) => { if (vivo) pronti.push(f); else f.close(); }, error: rotto }); dec.configure(l.config); requestAnimationFrame(giro);
  })().catch(rotto);
  return io;
}
