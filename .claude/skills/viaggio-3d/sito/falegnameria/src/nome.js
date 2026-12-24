// Il nome in legno posato sull'armadio: al tocco si muove come un liquido denso e torna al suo posto.
// Una maglia di punti legati fra loro (equazione d'onda smorzata) deforma l'immagine delle lettere.
import POSTO from './nome.json';
const NX = 64, NY = 20, MARG = 0.12;   // margine attorno al nome, in altezze del nome: spazio per l'onda
const VS = `attribute vec2 p;attribute vec2 d;attribute vec2 n;uniform vec2 m;varying vec2 u;varying vec2 g;varying vec2 w;
void main(){vec2 q=p+d;w=(q-m)/(1.-2.*m);gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.);u=(p-m)/(1.-2.*m);g=n;}`;
const FS = `precision mediump float;uniform sampler2D t;uniform sampler2D o;varying vec2 w;varying vec2 u;varying vec2 g;
void main(){vec2 s=step(vec2(0.),u)*step(u,vec2(1.));vec4 c=texture2D(t,u)*s.x*s.y;float l=g.x*-.8+g.y*-1.;
c.rgb*=1.+clamp(l,-.35,.6);c.rgb+=c.a*pow(clamp(l*1.6,0.,1.),3.)*vec3(.42,.36,.28);gl_FragColor=c*(1.-texture2D(o,clamp(w,vec2(.002),vec2(.998))).a);}`;

export class Nome {
  constructor(dove, base, fermo) {
    this.base = base; this.fermo = fermo; this.attivo = false; this.chiave = null;
    const b = this.box = document.createElement('div'); b.id = 'nome-legno'; b.setAttribute('aria-hidden', 'true');
    this.ombra = new Image(); this.ombra.alt = ''; this.c = document.createElement('canvas'); const h = document.createElement('div'); b.append(this.ombra, this.c, h); dove.after(b);
    const n = NX * NY; this.d = new Float32Array(n * 2); this.v = new Float32Array(n * 2); this.p = new Float32Array(n * 2); this.g = new Float32Array(n * 2);
    for (let y = 0, i = 0; y < NY; y++) for (let x = 0; x < NX; x++) { this.p[i++] = x / (NX - 1); this.p[i++] = y / (NY - 1); }
    this.avvia();
    let ux = 0, uy = 0, ut = 0;
    const qui = (e) => { const r = this.c.getBoundingClientRect(); return [(e.clientX - r.left) / r.height, (e.clientY - r.top) / r.height, r.height]; };
    h.addEventListener('pointerdown', (e) => { const [x, y] = qui(e); ux = x; uy = y; ut = e.timeStamp; this.toccato = true; h.setPointerCapture(e.pointerId); this.colpo(x, y); });
    h.addEventListener('pointermove', (e) => {
      const [x, y] = qui(e), dt = Math.max(8, e.timeStamp - ut) / 1000; const f = dt > 0.12 ? 0 : 1; if (e.pointerType === 'mouse' && f) this.toccato = true;
      this.trascina(x, y, (x - ux) / dt * f, (y - uy) / dt * f); ux = x; uy = y; ut = e.timeStamp;
    });
    // il dito sul nome muove solo il nome, in ogni direzione: né la pagina né il viaggio se ne accorgono
    for (const t of ['touchstart', 'touchmove', 'touchend']) h.addEventListener(t, (e) => { e.stopPropagation(); if (t === 'touchmove' && e.cancelable) e.preventDefault(); }, { passive: false });
    this.c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.gl = null; });
    this.c.addEventListener('webglcontextrestored', () => { this.avvia(); this.texture(); this.disegna(); });
  }
  avvia() {
    const gl = this.gl = this.c.getContext('webgl', { premultipliedAlpha: true, antialias: true }); if (!gl) return;
    const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(pr, h); }
    ['p', 'd', 'n'].forEach((a, i) => gl.bindAttribLocation(pr, i, a)); gl.linkProgram(pr); gl.useProgram(pr); this.um = gl.getUniformLocation(pr, 'm'); gl.uniform1i(gl.getUniformLocation(pr, 't'), 0); gl.uniform1i(gl.getUniformLocation(pr, 'o'), 1);
    this.buf = [this.p, this.d, this.g].map((a, i) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a, i ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 2, gl.FLOAT, false, 0, 0); return b; });
    const ix = []; for (let y = 0; y < NY - 1; y++) for (let x = 0; x < NX - 1; x++) { const a = y * NX + x; ix.push(a, a + 1, a + NX, a + 1, a + NX + 1, a + NX); }
    this.ni = ix.length; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  // stessa inquadratura della foto (object-fit: cover); ingr: quanto la foto è ingrandita dal basso
  misura(lato, W, H, sigla = 'arm', ingr = 1) {
    const chiave = sigla === 'com' ? `c${lato}` : lato, [x0, y0, x1, y1] = POSTO[chiave], R = lato === 'o' ? 16 / 9 : 1 / 2, w = Math.max(W, H * R) * ingr, h = w / R, X = (W - w) / 2, Y = ingr > 1 ? H - (H + h / ingr) / 2 * ingr : (H - h) / 2;
    const nw = (x1 - x0) * w, nh = (y1 - y0) * h, m = nh * MARG, cw = nw + 2 * m, ch = nh + 2 * m; this.asp = cw / ch; this.m = [m / cw, m / ch];
    Object.assign(this.box.style, { left: `${X + x0 * w - m}px`, top: `${Y + y0 * h - m}px`, width: `${cw}px`, height: `${ch}px` });
    Object.assign(this.ombra.style, { left: `${this.m[0] * 100}%`, top: `${this.m[1] * 100}%`, width: `${100 - this.m[0] * 200}%`, height: `${100 - this.m[1] * 200}%` });
    const k = Math.min(devicePixelRatio || 1, 3); this.c.width = Math.round(cw * k); this.c.height = Math.round(ch * k);
    if (chiave !== this.chiave) {
      this.chiave = chiave; this.im = new Image(); this.im.src = `${this.base}nome-${chiave}.webp`; this.ombra.src = `${this.base}nome-${chiave}-ombra.webp`; const im = this.im, po = this.porte = new Image(); po.src = `${this.base}nome-${chiave}-porte.webp`;
      this.pronto = Promise.all([im.decode(), po.decode()]).then(() => { if (im === this.im) { this.texture(); this.disegna(); } }, () => {});
    } else this.disegna();
  }
  texture() {
    const gl = this.gl; if (!gl || !this.im?.naturalWidth) return; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    [this.im, this.porte].forEach((im, i) => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    });
  }
  mostra(si, dolce) {
    if (si === this.attivo) return; this.attivo = si; this.box.classList.toggle('dolce', !!dolce); this.box.classList.toggle('su', si); document.documentElement.classList.toggle('nome-su', si);
    if (si) this.disegna(); else { this.d.fill(0); this.v.fill(0); }
  }
  // un'onda leggera da sinistra a destra: fa capire che il nome si può toccare
  invito() { if (this.fermo || !this.attivo) return; let k = 0; const t = setInterval(() => { if (!this.attivo || ++k > 9) { clearInterval(t); return; } this.spingi(this.asp * k / 10, 0.55, 0.32, (x, y, f) => [0, -0.62 * f]); }, 45); }
  // finché nessuno lo tocca, l'onda ripassa ogni tanto
  chiama() { if (this.fermo) return; setTimeout(() => this.invito(), 600); const t = setInterval(() => { if (this.toccato) clearInterval(t); else if (!document.hidden && scrollY < innerHeight * 0.6) this.invito(); }, 4500); }
  // x,y in altezze del riquadro; f = quanto il punto sente il dito
  spingi(x, y, r, fn) {
    const { p, v, asp } = this;
    for (let i = 0; i < p.length; i += 2) { const a = p[i] * asp - x, b = p[i + 1] - y, q = (a * a + b * b) / (r * r); if (q > 6) continue; const [fx, fy] = fn(a, b, Math.exp(-q)); v[i] += fx; v[i + 1] += fy; }
    this.muovi();
  }
  colpo(x, y) { const s = this.fermo ? 0.25 : 1; this.spingi(x, y, 0.3, (a, b, f) => { const l = Math.hypot(a, b) + 0.12; return [a / l * 3 * f * s, b / l * 3 * f * s]; }); }
  trascina(x, y, vx, vy) { const s = this.fermo ? 0.06 : 0.27, l = Math.hypot(vx, vy); if (l < 0.05) return; const k = Math.min(1, 9 / l) * s; this.spingi(x, y, 0.3, (a, b, f) => [vx * k * f, vy * k * f]); }
  muovi() { if (this.gira || !this.attivo) return; this.gira = true; this.t = performance.now(); requestAnimationFrame((t) => this.passo(t)); }
  passo(now) {
    if (!this.attivo) { this.gira = false; return; }
    const { d, v } = this, dt = 1 / 240; let n = Math.min(10, Math.max(1, Math.round((now - this.t) / 1000 / dt))), e = 0; this.t = now;
    while (n--) {
      for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
        const i = (y * NX + x) * 2, l = x ? i - 2 : i, r = x < NX - 1 ? i + 2 : i, s = y ? i - NX * 2 : i, g = y < NY - 1 ? i + NX * 2 : i;
        for (let k = 0; k < 2; k++) v[i + k] += ((d[l + k] + d[r + k] + d[s + k] + d[g + k] - 4 * d[i + k]) * 2600 - d[i + k] * 95 - v[i + k] * 5.2) * dt;
      }
      e = 0; for (let i = 0; i < d.length; i++) { d[i] += v[i] * dt; if (d[i] > 0.2) d[i] = 0.2; else if (d[i] < -0.2) d[i] = -0.2; const q = Math.abs(d[i]) + Math.abs(v[i]) * 0.03; if (q > e) e = q; }
    }
    if (e < 0.0012) { d.fill(0); v.fill(0); this.gira = false; } else requestAnimationFrame((t) => this.passo(t));
    this.disegna();
  }
  disegna() {
    const { gl, c, d, g, asp } = this;
    if (!this.im?.complete || !this.im.naturalWidth) return;
    if (!gl) { const x = c.getContext('2d'); if (x) { x.clearRect(0, 0, c.width, c.height); x.drawImage(this.im, this.m[0] * c.width, this.m[1] * c.height, c.width * (1 - 2 * this.m[0]), c.height * (1 - 2 * this.m[1])); } return; }
    const e = this.e ||= new Float32Array(d.length);
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
      const i = (y * NX + x) * 2, l = x ? i - 2 : i, r = x < NX - 1 ? i + 2 : i, s = y ? i - NX * 2 : i, q = y < NY - 1 ? i + NX * 2 : i; e[i] = d[i] / asp; e[i + 1] = d[i + 1];
      g[i] = (d[r] - d[l]) * (NX - 1) / asp * 0.5; g[i + 1] = (d[q + 1] - d[s + 1]) * (NY - 1) * 0.5;
    }
    gl.viewport(0, 0, c.width, c.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(this.um, this.m[0], this.m[1]);
    [e, g].forEach((a, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, this.buf[i + 1]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, a); });
    gl.drawElements(gl.TRIANGLES, this.ni, gl.UNSIGNED_SHORT, 0);
  }
}
