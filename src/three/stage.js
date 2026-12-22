import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { woodMaterial, woodUniforms, ESSENZE } from './wood.js';
import { Log, R } from './log.js';
import { Boards } from './boards.js';
import { boule, casa, costruisci, tavolaZ, TAVOLE, MOBILI } from './furniture.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const span = (t, a, b) => ease(clamp((t - a) / (b - a)));

export class Stage {
  constructor(canvas, sections, reduced) {
    this.canvas = canvas; this.sec = sections; this.reduced = reduced;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05;
    this.scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(r);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.5;
    this.camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);

    const sun = this.sun = new THREE.DirectionalLight('#fff1dd', 2.9);
    sun.position.set(-1.9, 6, 3); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012;
    Object.assign(sun.shadow.camera, { left: -2.8, right: 2.8, top: 2.8, bottom: -2.8, near: 0.5, far: 14 });
    this.scene.add(sun, new THREE.HemisphereLight('#ffffff', '#8c93b8', 0.55));

    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ color: '#0a1140', opacity: 0.3 }));
    this.floor.rotation.x = -Math.PI / 2; this.floor.receiveShadow = true;
    this.scene.add(this.floor);

    this.log = new Log(woodMaterial(woodUniforms('rovere')));
    this.scene.add(this.log.group);
    this.U = woodUniforms('rovere');
    this.toLight = this.U.uLight.value.clone(); this.toDark = this.U.uDark.value.clone(); this.toRough = this.U.uRough.value;
    const cloth = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 });
    this.boards = new Boards(woodMaterial(this.U), [cloth('#f4f2ec'), cloth('#3f5bc4'), cloth('#ffffff'), cloth('#ffffff')]);
    this.scene.add(this.boards.group);

    // posa fissa del tronco durante la segagione: serve a far nascere le tavole nel punto giusto
    this.sawPose = { yaw: -0.62, x: 0, y: R, z: 0 };
    this.sawMatrix = new THREE.Matrix4().compose(new THREE.Vector3(0, R, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.62, 0)), new THREE.Vector3(1, 1, 1));

    this.pointer = { x: 0, y: 0 }; this.sm = { x: 0, y: 0 };
    this.orbit = { yaw: 0, pitch: 0, vy: 0, vp: 0, drag: false };
    this.depthUser = 0.3; this.depthNow = R + 0.03;
    this.furn = { id: 'tavolo', mis: { ...MOBILI.tavolo.def }, open: 0, openTo: 0 };
    this.fit = { L: 2, P: 0.9, H: 0.75 };
    this.mode = ''; this.dirty = true; this.time = 0; this.slow = 0; this.dpr = 0;
    this.initDust();
    this.resize();
  }

  initDust() {
    const n = this.nd = 340;
    this.dp = new Float32Array(n * 3).fill(-50); this.dv = new Float32Array(n * 3); this.dl = 0; this.di = 0;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.dp, 3));
    this.dust = new THREE.Points(g, new THREE.PointsMaterial({ color: '#f0cf9a', size: 0.013, transparent: true }));
    this.dust.frustumCulled = false; this.scene.add(this.dust);
  }
  spray(pts, count = 170) {
    if (this.reduced || !pts?.length) return;
    this.dl = 2.6;
    for (let k = 0; k < count; k++) {
      const i = (this.di++ % this.nd) * 3, p = pts[Math.floor(Math.random() * pts.length)];
      this.dp.set([p.x, p.y, p.z], i);
      this.dv.set([(Math.random() - 0.5) * 1.5, Math.random() * 1.7, (Math.random() - 0.2) * 1.5], i);
    }
  }

  resize() {
    const w = this.w = this.canvas.clientWidth, h = this.h = this.canvas.clientHeight;
    this.narrow = w < 860;
    const max = this.narrow ? 1.75 : 2;
    this.dpr = Math.min(devicePixelRatio || 1, this.dpr && this.slow < 0 ? this.dpr : max);
    this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.measure();
  }
  measure() {
    const y = scrollY, box = (el) => { const b = el.getBoundingClientRect(); return { a: b.top + y, b: b.bottom + y - this.h, end: b.bottom + y }; };
    this.box = Object.fromEntries(Object.entries(this.sec).map(([k, el]) => [k, box(el)]));
  }

  essenza(id) { const e = ESSENZE[id]; this.toLight.set(e.light); this.toDark.set(e.dark); this.toRough = e.rough; }
  setMobile(id, mis) {
    const change = id !== this.furn.id;
    Object.assign(this.furn, { id, mis: { ...mis } });
    if (change) { this.furn.open = this.furn.openTo = 0; if (this.mode === 'mobile' && !this.reduced) { this.boards.morph(costruisci(id, mis), mis.H / 100); return; } }
    this.dirty = true;
  }

  // inquadrature: cosa deve stare dentro (w,h in metri) e in quale porzione di schermo
  poses() {
    const n = this.narrow, f = this.fit;
    // spazio lasciato libero dal pannello (420px, a destra) e dal modulo (520px, a sinistra)
    const free = (px) => Math.max(0.2, 0.9 - (px + 24) / this.w), a = free(420), c = free(520);
    const diag = Math.hypot(f.L, f.P * 0.8);
    return {
      hero: n ? { w: 1.75, h: 1.5, rw: 1.05, rh: 0.5, sx: 0.03, sy: 0.15, yaw: 0, pitch: 0.2, ty: 0.55, ly: -0.95 }
              : { w: 2.3, h: 1.5, rw: 0.54, rh: 0.74, sx: 0.145, sy: 0.0, yaw: 0, pitch: 0.2, ty: 0.55, ly: -0.86 },
      taglio: { w: 2.5, h: 1.15, rw: n ? 0.94 : 0.8, rh: n ? 0.34 : 0.43, sx: 0, sy: n ? 0.02 : 0.045, yaw: 0, pitch: 0.1, ty: 0.55, ly: 0 },
      sega: { w: 3.3, h: 1.7, rw: n ? 0.8 : 0.62, rh: n ? 0.42 : 0.62, sx: n ? 0 : 0.17, sy: n ? -0.12 : 0.02, yaw: 0, pitch: 0.24, ty: 0.5, ly: this.sawPose.yaw },
      monta: { w: 2.5, h: 1.5, rw: n ? 0.92 : 0.58, rh: n ? 0.42 : 0.6, sx: n ? 0 : 0.17, sy: n ? -0.12 : 0.02, yaw: 0.5, pitch: 0.27, ty: 0.42, ly: this.sawPose.yaw },
      mobile: { w: diag * 1.06, h: f.H + f.P * 0.5, rw: n ? 0.8 : a * 0.9, rh: n ? 0.3 : 0.55, sx: n ? 0 : a / 2 - 0.45, sy: n ? -0.21 : 0.1, yaw: 0.5, pitch: 0.24, ty: f.H / 2, ly: 0, free: 1 },
      casa: { w: 2.9, h: 2.2, rw: n ? 0.86 : Math.min(0.5, c), rh: n ? 0.32 : 0.66, sx: n ? 0 : 0.45 - c / 2, sy: n ? -0.28 : 0.03, yaw: 0.55, pitch: 0.26, ty: 0.85, ly: 0, free: 0.4 },
    };
  }

  update(dt, scroll) {
    const B = this.box, P = this.poses(), vh = this.h;
    this.time += dt;
    // il canvas è fisso, ma quando la sezione esce si muove con la pagina
    let shift = 0, visible = true;
    if (scroll > B.mobile.b) shift = B.mobile.b - scroll;
    if (scroll > B.contatti.a - vh) shift = B.contatti.a - scroll;
    if (shift < -vh || shift > vh) visible = false;
    if (visible !== this.visible) { this.visible = visible; this.canvas.style.visibility = visible ? 'visible' : 'hidden'; }
    this.canvas.style.transform = `translate3d(0,${shift.toFixed(1)}px,0)`;

    const c = clamp((scroll - B.nascita.a) / Math.max(1, B.nascita.b - B.nascita.a)); // 0..1 segagione e montaggio
    this.nascita = c;
    const inTaglio = scroll > (B.hero.a + B.taglio.a) * 0.42;
    let mode = 'tronco';
    if (inTaglio) mode = 'lama';
    if (scroll > B.nascita.a - vh * 0.35) mode = 'sega';
    if (scroll > B.nascita.b + vh * 0.12) mode = 'mobile';
    if (scroll > (B.mobile.end + B.contatti.a) / 2 - vh * 0.5) mode = 'casa';
    this.setMode(mode, c);

    const keys = [
      [0, P.hero], [B.taglio.a - vh * 0.08, P.taglio], [B.taglio.b, P.taglio],
      [B.nascita.a, P.sega], [mix(B.nascita.a, B.nascita.b, 0.52), P.sega], [mix(B.nascita.a, B.nascita.b, 0.85), P.monta], [B.nascita.b, P.monta],
      [B.mobile.a, P.mobile], [B.mobile.end, P.mobile], [B.mobile.end + 1, P.casa],
    ];
    let pose = keys[keys.length - 1][1];
    for (let i = 0; i < keys.length - 1; i++) if (scroll < keys[i + 1][0]) {
      const [y0, a] = keys[i], [y1, b] = keys[i + 1], t = ease(clamp((scroll - y0) / Math.max(1, y1 - y0)));
      pose = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) pose[k] = mix(a[k] || 0, b[k] || 0, t);
      break;
    }

    const s = 1 - Math.exp(-dt * 5), o = this.orbit, live = this.reduced ? 0 : 1;
    this.sm.x += (this.pointer.x - this.sm.x) * s; this.sm.y += (this.pointer.y - this.sm.y) * s;
    if (!o.drag) { o.yaw += o.vy * dt; o.vy *= Math.exp(-dt * 3); o.pitch *= Math.exp(-dt * 0.8); if (mode !== 'mobile' && mode !== 'casa') o.yaw *= Math.exp(-dt * 6); }
    const free = pose.free || 0;
    const drift = mode === 'casa' ? Math.sin(this.time * 0.3) * 0.35 * live : 0;
    const yaw = pose.yaw + o.yaw * (free ? 1 : 0) + drift + this.sm.x * 0.12 * live, pitch = clamp(pose.pitch + o.pitch * free - this.sm.y * 0.05 * live, 0.02, 1.2);
    const tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const dist = Math.max(pose.h / (2 * tan * pose.rh), pose.w / (2 * tan * this.camera.aspect * pose.rw)) + 0.4;
    this.camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, pose.ty + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
    this.camera.lookAt(0, pose.ty, 0);
    this.camera.setViewOffset(this.w, this.h, -pose.sx * this.w, -pose.sy * this.h, this.w, this.h);

    const g = this.log.group;
    g.position.set(0, R, 0);
    g.rotation.set(0, pose.ly + (mode === 'tronco' ? Math.sin(this.time * 0.35) * 0.05 * live : 0), 0);

    if (mode === 'lama') {
      this.depthNow += (this.depthUser - this.depthNow) * (1 - Math.exp(-dt * 7));
      this.log.setDepth(this.depthNow);
    } else if (mode === 'sega') {
      const to = c <= 0 ? this.depthUser : mix(Math.max(this.depthUser, 0.3), -R - 0.04, clamp(c / 0.3));
      this.depthNow = c <= 0 ? this.depthNow + (to - this.depthNow) * (1 - Math.exp(-dt * 7)) : to;
      this.log.setDepth(this.depthNow);
      this.birth(c);
    }
    if (mode === 'mobile') {
      const u = this.furn;
      if (Math.abs(u.openTo - u.open) > 0.002) { u.open += (u.openTo - u.open) * (1 - Math.exp(-dt * 4)); this.dirty = true; }
      if (this.dirty) { this.boards.to(costruisci(u.id, u.mis, u.open)); this.dirty = false; }
    }
    const m = this.furn.mis, k = 1 - Math.exp(-dt * 5);
    for (const a of 'LPH') this.fit[a] += (m[a] / 100 - this.fit[a]) * k;
    this.U.uLight.value.lerp(this.toLight, k); this.U.uDark.value.lerp(this.toDark, k); this.U.uRough.value += (this.toRough - this.U.uRough.value) * k;

    if (!visible) return;
    this.log.update(dt); this.boards.update(dt);
    if (this.dl > 0) {
      this.dl -= dt;
      for (let i = 0; i < this.dp.length; i += 3) {
        this.dv[i + 1] -= 4.2 * dt;
        for (let j = 0; j < 3; j++) this.dp[i + j] += this.dv[i + j] * dt;
        if (this.dp[i + 1] < 0.006 && this.dp[i + 1] > -5) { this.dp[i + 1] = 0.006; this.dv[i] = this.dv[i + 1] = this.dv[i + 2] = 0; }
      }
      this.dust.material.opacity = clamp(this.dl); this.dust.geometry.attributes.position.needsUpdate = true;
    }
    this.dust.visible = this.dl > 0;
    this.renderer.render(this.scene, this.camera);
  }

  setMode(mode) {
    if (mode === this.mode) return;
    const prev = this.mode; this.mode = mode;
    const L = this.log;
    L.group.visible = mode === 'tronco' || mode === 'lama' || mode === 'sega';
    if (mode === 'tronco') { L.setDepth(null); this.depthNow = R + 0.03; this.boards.hide(); }
    if (mode === 'lama') this.boards.hide();
    if (mode === 'sega') { this.boards.rate = 14; }
    if (mode === 'mobile') {
      this.boards.rate = 6; this.dirty = true;
      if (prev === 'casa' && !this.reduced) { this.boards.morph(costruisci(this.furn.id, this.furn.mis), 1); this.dirty = false; }
    }
    if (mode === 'casa') { this.boards.rate = 3.2; const k = casa(); prev === 'mobile' && !this.reduced ? this.boards.morph(k, 1.4) : this.boards.to(k, { snap: true }); }
  }

  // la lama passa: dove il tronco non c'è più, c'è una tavola
  birth(c) {
    const spread = span(c, 0.26, 0.42), stack = boule(this.sawMatrix, spread);
    const u = this.furn, end = costruisci(u.id, u.mis).wood;
    const n = Math.max(TAVOLE, end.length), wood = [];
    for (let i = 0; i < n; i++) {
      const t = span(c, 0.54 + (i % TAVOLE) / TAVOLE * 0.2, 0.74 + (i % TAVOLE) / TAVOLE * 0.2);
      const a = i < TAVOLE ? stack[i] : null, b = end[i];
      if (a && this.depthNow > tavolaZ(i) - 0.035) { wood.push(null); this.boards.wood[i].size = [0, 0, 0]; this.boards.wood[i].mesh.visible = false; continue; }
      if (!a) { wood.push(t > 0.02 ? { ...b, l: b.l * t } : null); continue; }
      if (!b) { wood.push(t < 0.98 ? { ...a, l: a.l * (1 - t) } : null); continue; }
      const p = a.p.clone().lerp(b.p, t); p.y += Math.sin(t * Math.PI) * 0.45;
      wood.push({ l: mix(a.l, b.l, t), w: mix(a.w, b.w, t), t: mix(a.t, b.t, t), p, q: a.q.clone().slerp(b.q, t) });
    }
    this.boards.to({ wood }, { snap: true });
  }

  project(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h];
  }
  // centro e semi-altezza della testa del tronco, per il primo taglio automatico
  face() {
    const g = this.log.group; g.updateMatrixWorld(true);
    const pt = (y, z) => { const v = new THREE.Vector3(1.2, y, z).applyMatrix4(g.matrixWorld); return this.project(v.x, v.y, v.z); };
    return [pt(R * 1.25, -0.1), pt(-R * 1.25, 0.12)];
  }
  cutScreen(a, b) {
    const n = (p) => ({ x: p[0] / this.w * 2 - 1, y: 1 - p[1] / this.h * 2 });
    const pts = this.log.cut(n(a), n(b), this.camera);
    if (pts) this.spray(pts);
    return !!pts;
  }
  hitsFurniture(x, y) {
    const r = new THREE.Raycaster(); r.setFromCamera({ x: x / this.w * 2 - 1, y: 1 - y / this.h * 2 }, this.camera);
    for (const p of this.boards.wood) if (p.mesh.visible) p.mesh.geometry.computeBoundingSphere();
    return r.intersectObjects(this.boards.wood.filter((p) => p.mesh.visible).map((p) => p.mesh), false).length > 0;
  }
  // se il dispositivo fatica, abbassa la risoluzione invece di perdere fluidità
  adapt(dt) {
    if (dt > 0.03) this.slow = Math.max(0, this.slow) + 1; else if (this.slow > 0) this.slow -= 0.5;
    if (this.slow > 25 && this.dpr > 0.8) { this.dpr = Math.max(0.8, this.dpr * 0.8); this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(this.w, this.h, false); this.slow = 0; this.lowered = true; }
  }
}
