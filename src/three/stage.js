import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { GroundedSkybox } from 'three/examples/jsm/objects/GroundedSkybox.js';
import { woodMaterial, woodUniforms, vesti, foto, ESSENZE } from './wood.js';
import { Log, LEN, R } from './log.js';
import { Boards } from './boards.js';
import { boule, costruisci, esplodi, vani, MOBILI } from './furniture.js';
import { stanza } from './room.js';
import { segatrice, capannone, abiti, maniglia, BANCO } from './factory.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const span = (t, a, b) => ease(clamp((t - a) / (b - a)));
const CASA = -11; // la stanza sta dietro all'armadio, lungo -z
const rad = THREE.MathUtils.degToRad;

export class Stage {
  constructor(canvas, sections, reduced) {
    this.canvas = canvas; this.sec = sections; this.reduced = reduced;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.localClippingEnabled = true;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1;
    this.aniso = Math.min(8, r.capabilities.getMaxAnisotropy());
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#1b1d1c');
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.05, 140);

    const sun = this.sun = new THREE.DirectionalLight('#fff4e4', 2.2);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 6; sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.014;
    Object.assign(sun.shadow.camera, { left: -4.6, right: 4.6, top: 4, bottom: -4, near: 0.5, far: 24 });
    this.scene.add(sun, sun.target);
    this.led = new THREE.PointLight('#ffd9a8', 0, 3.2, 1.6); this.scene.add(this.led);

    // materiali
    this.uLog = woodUniforms(); this.U = woodUniforms(); this.uPile = woodUniforms();
    this.taglio = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 99);
    const woodA = woodMaterial(this.U), woodB = woodMaterial(this.U), woodSega = woodMaterial(this.uLog);
    woodSega.clippingPlanes = [this.taglio]; woodSega.clipShadows = true;
    const cloth = ['#d8d2c4', '#31446f', '#8d918e', '#ece8df', '#6b584a'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.96 }));

    // capannone
    this.hall = new THREE.Group();
    this.sega = segatrice(); this.log = new Log(woodMaterial(this.uLog, { tronco: true })); this.log.group.position.y = BANCO;
    this.tavole = new Boards(woodSega, maniglia, cloth); this.tavole.rate = 14;
    this.officina = new THREE.Group(); this.officina.add(this.sega.group, this.log.group, this.tavole.group);
    const cap = capannone(woodMaterial(this.uPile)); this.cnc = cap.cnc;
    this.hall.add(cap.group, this.officina); this.scene.add(this.hall);
    // armadio in cui si entra
    this.arm = new Boards(woodA, maniglia, cloth); this.arm.rate = 16; this.abiti = abiti(); this.arm.group.add(this.abiti); this.scene.add(this.arm.group);
    // mobile del configuratore
    this.mob = new Boards(woodB, maniglia, cloth); this.scene.add(this.mob.group);
    this.room = new THREE.Group(); this.room.position.z = CASA; this.room.add(stanza()); this.scene.add(this.room);

    this.pointer = { x: 0, y: 0 }; this.sm = { x: 0, y: 0 };
    this.orbit = { yaw: 0, pitch: 0, vy: 0, drag: false };
    this.furn = { id: 'armadio', mis: { ...MOBILI.armadio.def }, open: 0, openTo: 0 };
    this.misA = { ...MOBILI.armadio.def };
    this.fit = { L: 2.2, P: 0.6, H: 2.35 }; this.fitA = { ...this.fit };
    this.macro = 0; this.macroTo = 0; this.macroT = 0;
    this.mode = ''; this.time = 0; this.slow = 0; this.dpr = 0; this.saw = -9; this.pA = 0;
    this.initDust(); this.resize();
  }

  // luce e ambienti fotografici: prima il capannone, poi il resto mentre si legge
  async load(progress = () => {}) {
    const url = (n) => `${import.meta.env.BASE_URL}tex/${n}`, hdr = new HDRLoader(), pm = new THREE.PMREMGenerator(this.renderer);
    const amb = async (n, rot, gruppo, h, rag, foto) => {
      const t = await hdr.loadAsync(url(`${n}.hdr`)); t.mapping = THREE.EquirectangularReflectionMapping;
      const env = pm.fromEquirectangular(t).texture;
      let img = t;
      if (foto) { img = await new THREE.TextureLoader().loadAsync(url(`${foto}.webp`)).catch(() => t); if (img !== t) { img.colorSpace = THREE.SRGBColorSpace; img.anisotropy = this.aniso; } }
      if (!gruppo) return { env, rot };
      const sky = new GroundedSkybox(img, h, rag, 96); sky.position.y = h - 0.01; sky.rotation.y = rot; sky.renderOrder = -10;
      gruppo.add(sky);
      return { env, rot, sky };
    };
    const pav = async (n, gruppo, m, tinta, rug, pieno) => {
      const t = await foto(n, this.aniso), k = t.clone(); k.wrapS = k.wrapT = THREE.RepeatWrapping; k.repeat.set(16 / m, 16 / m); k.needsUpdate = true;
      const mat = new THREE.MeshStandardMaterial({ map: k, roughness: rug, color: tinta, transparent: true });
      // il pavimento 3D sfuma nella fotografia dell'ambiente
      if (pieno) { mat.transparent = false; k.repeat.set(24 / m, 24 / m); } else mat.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position.xy;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vR;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a*=1.-smoothstep(3.2,7.6,length(vR));');
      };
      const f = new THREE.Mesh(new THREE.PlaneGeometry(pieno ? 24 : 16, pieno ? 24 : 16), mat); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; f.renderOrder = -5; gruppo.add(f);
    };
    let n = 0; const tot = 6, ok = () => progress(++n / tot);
    const essenza = async (id, u) => vesti(u, await foto(id, this.aniso), ESSENZE[id], true);
    await Promise.all([
      amb('capannone', 2.2, this.hall, 3, 13.5, 'capannone-sfondo').then((a) => { this.envHall = a; ok(); }),
      pav('cemento', this.hall, 3, '#b9b8b2', 0.7).then(ok),
      essenza('rovere', this.uLog).then(ok), essenza('rovere', this.U).then(ok), essenza('frassino', this.uPile).then(ok),
      foto('corteccia', this.aniso).then((t) => { this.uLog.uBark.value = t; ok(); }),
    ]);
    this.uUvFor();
    this.ambiente(false);
    this.casaPronta = Promise.all([amb('casa', 2.6).then((a) => { this.envCasa = a; }), pav('parquet', this.room, 1.9, '#ffffff', 0.5, true)]).then(() => { if (this.inCasa) this.ambiente(true); });
    for (const k of Object.keys(ESSENZE)) foto(k, this.aniso);
  }
  uUvFor() { for (const u of [this.uLog, this.U, this.uPile]) u.uUv.value.set(1 / 1.5, 1 / 1.5); }

  ambiente(casa) {
    this.inCasa = casa;
    const a = casa ? this.envCasa : this.envHall;
    if (a) { this.scene.environment = a.env; this.scene.environmentRotation.set(0, a.rot, 0); }
    this.room.visible = casa; this.hall.visible = !casa;
    const z = casa ? CASA : 0;
    if (casa) { this.sun.color.set('#ffe9cc'); this.sun.position.set(-8.6, 4.1, z + 3.5); this.sunI = 7; this.envI = 1; }
    else { this.sun.color.set('#f4f6ff'); this.sun.position.set(-1.8, 7.5, 3.6); this.sunI = 2.3; this.envI = 1.15; }
    this.sun.target.position.set(0, 0.6, z);
    this.renderer.toneMappingExposure = casa ? 1.02 : 1.12;
  }

  initDust() {
    const n = this.nd = 700;
    this.dp = new Float32Array(n * 3).fill(-50); this.dv = new Float32Array(n * 3); this.dl = 0; this.di = 0;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.dp, 3));
    this.dust = new THREE.Points(g, new THREE.PointsMaterial({ color: '#e8cfa2', size: 0.011, transparent: true, depthWrite: false }));
    this.dust.frustumCulled = false; this.scene.add(this.dust);
  }
  spray(at, count, v = [1.5, 1.7, 1.5]) {
    if (this.reduced) return; this.dl = 2.6;
    for (let k = 0; k < count; k++) {
      const i = (this.di++ % this.nd) * 3; this.dp.set(at(), i);
      this.dv.set([(Math.random() - 0.5) * v[0], Math.random() * v[1], (Math.random() - 0.5) * v[2]], i);
    }
  }

  resize() {
    const w = this.w = this.canvas.clientWidth || innerWidth, h = this.h = this.canvas.clientHeight || innerHeight;
    this.narrow = w < 860;
    this.dpr = this.lowered ? this.dpr : Math.min(devicePixelRatio || 1, this.narrow ? 1.75 : 2);
    this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const y = scrollY;
    this.box = Object.fromEntries(Object.entries(this.sec).map(([k, el]) => { const b = el.getBoundingClientRect(); return [k, { a: b.top + y, b: b.bottom + y - this.h, end: b.bottom + y }]; }));
  }

  essenza(id) {
    foto(id, this.aniso).then((t) => { vesti(this.U, t, ESSENZE[id]); if (this.mode === 'casa') { this.macroT = 1.9; } });
  }
  setMobile(id, mis) {
    const change = id !== this.furn.id; Object.assign(this.furn, { id, mis: { ...mis } });
    if (id === 'armadio') this.misA = { ...mis };
    if (change) {
      this.attesa = 0.55; this.furn.open = this.furn.openTo = 0; this.macroTo = this.macroT = 0;
      if (this.mode === 'casa' && !this.reduced) { this.mob.morph(costruisci(id, mis), mis.H / 100); this.dirty = false; return; }
    }
    this.dirty = true;
  }

  // da una inquadratura "a parole" alla posizione della camera
  cam({ yaw = 0, pitch = 0, tx = 0, ty = 1, tz = 0, fov = 30, w, h, rw, rh, sx = 0, sy = 0, dist }) {
    const tan = Math.tan(rad(fov / 2));
    const d = dist ?? Math.max(h / (2 * tan * rh), w / (2 * tan * this.camera.aspect * rw));
    const pos = new THREE.Vector3(tx + Math.sin(yaw) * Math.cos(pitch) * d, Math.max(0.15, ty + Math.sin(pitch) * d), tz + Math.cos(yaw) * Math.cos(pitch) * d);
    const m = new THREE.Matrix4().lookAt(pos, new THREE.Vector3(tx, ty, tz), new THREE.Vector3(0, 1, 0));
    return { pos, q: new THREE.Quaternion().setFromRotationMatrix(m), fov, sx, sy };
  }
  dritta(z, y, fov) { return { pos: new THREE.Vector3(0, y, z), q: new THREE.Quaternion(), fov, sx: 0, sy: 0 }; }

  poses() {
    const n = this.narrow, A = this.fitA, f = this.fit, o = this.orbit, W = this.w;
    const mx = this.sm.x * (this.reduced ? 0 : 1), my = this.sm.y * (this.reduced ? 0 : 1);
    const a = Math.max(0.3, 1 - 460 / W), piccolo = f.H < 0.9 ? 1.12 : 1;
    const mob = (z, x) => this.cam({
      yaw: 0.52 + o.yaw + mx * 0.08, pitch: clamp((f.H > 1.2 ? 0.1 : 0.3) + o.pitch - my * 0.04, 0.02, 1.1), ty: f.H / 2, tz: z, fov: 30,
      w: Math.hypot(f.L, f.P * 0.8) * 1.12, h: (f.H + f.P * 0.4) * piccolo, rw: n ? 0.8 : a * 0.84, rh: n ? 0.36 : 0.68, sx: n ? 0 : (a - 1) / 2, sy: n ? -0.2 : 0.02, ...x });
    return {
      hero: this.cam({ yaw: 0.92 + mx * 0.07, pitch: 0.13 - my * 0.03, ty: BANCO, fov: 34, w: 2.7, h: 2.1, rw: n ? 1.15 : 0.62, rh: n ? 0.5 : 0.78, sx: n ? 0.04 : 0.17, sy: n ? 0.12 : 0.04 }),
      sega0: this.cam({ yaw: 0.42 + mx * 0.05, pitch: 0.16, ty: 1.3, fov: 36, w: 4.4, h: 3, rw: n ? 1.25 : 0.86, rh: n ? 0.5 : 0.9, sx: n ? 0 : 0.15, sy: n ? -0.12 : 0 }),
      sega1: this.cam({ yaw: -0.5 + mx * 0.05, pitch: 0.24, ty: 1.15, fov: 34, w: 3.9, h: 2.4, rw: n ? 1.15 : 0.82, rh: n ? 0.46 : 0.74, sx: n ? 0 : 0.17, sy: n ? -0.12 : 0 }),
      foglio: this.cam({ ty: A.H / 2, fov: 14, w: A.L * (n ? 1.3 : 1.02), h: A.H, rw: n ? 0.8 : 0.32, rh: n ? 0.4 : 0.58, sx: n ? 0 : -0.01, sy: n ? 0.02 : 0.03 }),
      esploso: this.cam({ yaw: 0.6 + mx * 0.06, pitch: 0.12, ty: A.H * 0.52, fov: 34, w: A.L * 1.9, h: A.H * 1.5, rw: n ? 1.05 : 0.8, rh: n ? 0.6 : 0.95, sx: n ? 0 : 0.12, sy: n ? -0.08 : 0 }),
      fronte: this.cam({ yaw: mx * 0.04, pitch: 0.02, ty: A.H * 0.5, fov: 36, w: A.L * 1.7, h: A.H, rw: n ? 1.1 : 0.85, rh: 0.66, sx: 0, sy: 0 }),
      soglia: this.dritta(0.9, 1.32, 52), dentro: this.dritta(0.12, 1.32, 56), oltre: this.dritta(-0.9, 1.34, 52),
      mobile: mob(CASA), consegna: mob(0, { yaw: 0.45 + mx * 0.08 + (this.reduced ? 0 : Math.sin(this.time * 0.25) * 0.12), pitch: f.H > 1.2 ? 0.06 : 0.24, rw: n ? 0.8 : Math.max(0.3, 0.9 - 560 / W), rh: n ? 0.36 : 0.66, sx: n ? 0 : 0.45 - Math.max(0.3, 0.9 - 560 / W) / 2, sy: n ? -0.27 : 0.03 }),
      vicino: this.cam({ yaw: 0.35 + o.yaw * 0.4, pitch: f.H > 1.2 ? 0.05 : 0.6, tx: 0.05, ty: f.H > 1.2 ? 1.25 : f.H, tz: CASA + (f.H > 1.2 ? f.P / 2 : 0), fov: 30, dist: f.H < 0.6 ? 0.8 : 1.25, sx: n ? 0 : (a - 1) / 2, sy: n ? -0.2 : 0 }),
    };
  }

  update(dt, scroll) {
    const B = this.box, vh = this.h; this.time += dt;
    let shift = 0, visible = true;
    if (scroll > B.mobile.b) shift = B.mobile.b - scroll;
    if (scroll > B.contatti.a - vh) shift = B.contatti.a - scroll;
    if (shift < -vh || shift > vh) visible = false;
    if (visible !== this.visible) { this.visible = visible; this.canvas.style.visibility = visible ? 'visible' : 'hidden'; }
    this.canvas.style.transform = `translate3d(0,${shift.toFixed(1)}px,0)`;

    const prog = (k) => clamp((scroll - B[k].a) / Math.max(1, B[k].b - B[k].a));
    const s = this.pSega = prog('sega'), d = this.pFoglio = prog('disegno'), c = this.pArm = prog('armadio');
    let mode = 'tronco';
    if (scroll > B.sega.a - vh * 0.45) mode = 'sega';
    if (scroll >= B.disegno.a) mode = 'armadio';
    if (c >= 0.999) mode = 'casa';
    if (scroll > (B.mobile.end + B.contatti.a) / 2 - vh * 0.5) mode = 'consegna';

    // valori morbidi
    const k5 = 1 - Math.exp(-dt * 5), o = this.orbit;
    this.sm.x += (this.pointer.x - this.sm.x) * k5; this.sm.y += (this.pointer.y - this.sm.y) * k5;
    if (!o.drag) { o.yaw += o.vy * dt; o.vy *= Math.exp(-dt * 3); o.pitch *= Math.exp(-dt * 0.8); }
    this.attesa = Math.max(0, (this.attesa || 0) - dt);
    for (const a of 'LPH') { this.fit[a] += (this.furn.mis[a] / 100 - this.fit[a]) * (this.attesa ? 0 : k5); this.fitA[a] += (this.misA[a] / 100 - this.fitA[a]) * k5; }
    this.macroT = Math.max(0, this.macroT - dt);
    this.macro += (Math.max(this.macroTo, this.macroT > 0.25 ? 1 : 0) - this.macro) * (1 - Math.exp(-dt * 3.2));
    this.U.uMix.value = Math.min(1, this.U.uMix.value + dt / 0.8);

    // binario della camera
    const P = this.poses(), at = (k, t) => mix(B[k].a, B[k].b, t);
    const rail = [
      [0, P.hero], [B.sega.a, P.sega0], [at('sega', 0.6), P.sega1], [B.disegno.a - 1, P.sega1], [B.disegno.a, P.foglio], [B.disegno.b, P.foglio],
      [at('armadio', 0.16), P.esploso], [at('armadio', 0.3), P.esploso], [at('armadio', 0.5), P.fronte],
      [at('armadio', 0.72), P.soglia, 1], [at('armadio', 0.84), P.dentro, 1], [at('armadio', 0.89), P.oltre, 1], [B.armadio.b, P.mobile, 1],
      [B.mobile.end, P.mobile], [B.mobile.end + 1, P.consegna],
    ];
    let v = rail[rail.length - 1][1];
    for (let i = 0; i < rail.length - 1; i++) if (scroll < rail[i + 1][0]) {
      const [y0, a] = rail[i], [y1, b, lin] = rail[i + 1], t0 = clamp((scroll - y0) / Math.max(1, y1 - y0));
      const t = lin ? (b === P.mobile ? 1 - (1 - t0) ** 1.6 : t0) : ease(t0);
      v = { pos: a.pos.clone().lerp(b.pos, t), q: a.q.clone().slerp(b.q, t), fov: mix(a.fov, b.fov, t), sx: mix(a.sx, b.sx, t), sy: mix(a.sy, b.sy, t) }; break;
    }
    if (mode === 'casa' && this.macro > 0.002) { const t = ease(clamp(this.macro)), b = P.vicino; v = { pos: v.pos.lerp(b.pos, t), q: v.q.slerp(b.q, t), fov: mix(v.fov, b.fov, t), sx: mix(v.sx, b.sx, t), sy: mix(v.sy, b.sy, t) }; }
    const C = this.camera; C.position.copy(v.pos); C.quaternion.copy(v.q); C.fov = v.fov;
    C.setViewOffset(this.w, this.h, -v.sx * this.w, -v.sy * this.h, this.w, this.h); C.updateMatrixWorld(true);

    this.setMode(mode);
    // la soglia: quando la camera vede solo l'interno, il capannone diventa casa
    const casa = mode === 'casa' || (mode === 'armadio' && C.position.z < 0.93);
    if (casa !== this.inCasa) this.ambiente(casa);
    const z = C.position.z, buio = mode === 'armadio' ? clamp(1 - Math.abs(z - 0.75) / 1.5) : 0;
    this.scene.environmentIntensity = this.envI * (1 - 0.72 * ease(buio)); this.sun.intensity = this.sunI * (1 - 0.6 * ease(buio));

    if (mode === 'tronco' || mode === 'sega') this.segagione(dt, mode === 'sega' ? s : 0, mode, scroll);
    if (mode === 'armadio') this.montaggio(d, c, z);
    if (mode === 'casa' || mode === 'consegna') {
      const u = this.furn;
      if (Math.abs(u.openTo - u.open) > 0.002) { u.open += (u.openTo - u.open) * (1 - Math.exp(-dt * 3.4)); this.dirty = true; }
      if (this.dirty) { this.mob.to(costruisci(u.id, u.mis, { open: u.open })); this.dirty = false; }
    }
    if (!visible) return;
    this.cnc.ponte.position.x = Math.sin(this.time * 0.35) * 1.3; this.cnc.testa.position.z = Math.sin(this.time * 0.9) * 0.55;
    this.log.update(dt); this.tavole.group.visible && this.tavole.update(dt); this.arm.group.visible && this.arm.update(dt); this.mob.group.visible && this.mob.update(dt);
    this.polvere(dt);
    this.renderer.render(this.scene, C);
  }

  setMode(mode) {
    if (mode === this.mode) return;
    const prev = this.mode; this.mode = mode;
    const lav = mode === 'tronco' || mode === 'sega';
    this.log.group.visible = this.tavole.group.visible = lav;
    this.arm.group.visible = mode === 'armadio';
    this.mob.group.visible = mode === 'casa' || mode === 'consegna' || mode === 'armadio';
    this.mob.group.position.z = mode === 'consegna' ? 0 : CASA;
    // finita la segagione la macchina resta sullo sfondo del capannone
    this.officina.position.set(lav ? 0 : -4.6, 0, lav ? 0 : -4.2); this.officina.rotation.y = lav ? 0 : 0.5;
    if (mode === 'tronco') { this.log.setSaw(null); }
    if (mode === 'sega') this.tavole.to(boule(BANCO, 0), { snap: true });
    if (mode === 'armadio' && (prev !== 'casa')) this.mob.to(costruisci(this.furn.id, this.furn.mis), { snap: true });
    if (mode === 'armadio') this.snapA = true;
    if (mode === 'casa' || mode === 'consegna') { this.mob.to(costruisci(this.furn.id, this.furn.mis, { open: this.furn.open }), { snap: prev !== 'armadio' }); this.dirty = true; }
    if (mode !== 'casa') this.macroTo = this.macroT = 0;
  }

  segagione(dt, s, mode) {
    const a = -LEN / 2 - 0.42, b = LEN / 2 + 0.5, x = mode === 'tronco' ? a : mix(a, b, clamp((s - 0.04) / 0.56));
    const moto = Math.abs(x - this.saw) / Math.max(dt, 0.001); this.saw = x;
    this.sega.portale.position.x = x;
    const giri = mode === 'sega' && x > a + 0.01 && x < b - 0.01 ? 1 : 0.0; this.vel = mix(this.vel || 0, giri, 1 - Math.exp(-dt * 3));
    this.sega.telaio.position.y = Math.sin(this.time * 26) * 0.055 * this.vel * (this.reduced ? 0 : 1);
    this.taglio.constant = x;
    if (mode === 'sega') {
      this.log.setSaw(Math.max(-LEN / 2, x));
      this.tavole.to(boule(BANCO, span(s, 0.62, 0.9)));
      if (moto > 0.03 && x > -LEN / 2 && x < LEN / 2) this.spray(() => [x + 0.05, BANCO - 0.45 + Math.random() * 0.9, (Math.random() - 0.5) * 1], Math.min(14, 3 + moto * 10), [2.2, 1, 1.2]);
    }
    this.tavole.group.visible = mode === 'sega';
  }

  montaggio(d, c, z) {
    const H = this.misA.H / 100, open = span(c, 0.4, 0.58), fondo = span(-z, -0.86, -0.2);
    const base = costruisci('armadio', this.misA, { open, fondo });
    const lay = esplodi(base, H, (i, n) => { const q = 1 - i / n; return span(d, 0.72, 0.98) * (1 - span(c, 0.12 + q * 0.13, 0.22 + q * 0.13)); });
    lay.soft = c > 0.36 ? base.soft : null;
    this.arm.to(lay, { snap: this.snapA }); this.snapA = false;
    // abiti: si scostano quando si entra
    const L = this.misA.L / 100, vc = vani(L).centro, su = span(c, 0.36, 0.42), entra = span(-z, -2.6, -0.5);
    this.abiti.visible = su > 0.01;
    const y = (H > 1.9 ? H - 0.348 : H - 0.028) - 0.125;
    this.abiti.userData.items.forEach((g, i, l) => {
      const n = l.length / 2, lato = i < n ? -1 : 1, j = i % n;
      const largo = lato * (0.05 + (j + 0.5) / n * (vc / 2 - 0.08)), stretto = lato * (vc / 2 - 0.035 - (n - 1 - j) * 0.022);
      g.position.set(mix(largo, stretto, entra), y, -0.02); g.scale.setScalar(Math.max(0.001, su)); g.scale.z *= Math.min(1, this.misA.P / 58);
      g.rotation.z = Math.sin(this.time * 1.3 + i) * 0.012 + lato * entra * (1 - entra) * 0.35;
    });
    this.led.position.set(0, H - 0.55, 0.05); this.led.intensity = open * 1.5;
  }

  polvere(dt) {
    if (this.dl > 0) {
      this.dl -= dt;
      for (let i = 0; i < this.dp.length; i += 3) {
        if (this.dp[i + 1] < -5) continue;
        this.dv[i + 1] -= 4.2 * dt;
        for (let j = 0; j < 3; j++) this.dp[i + j] += this.dv[i + j] * dt;
        if (this.dp[i + 1] < 0.006) { this.dp[i + 1] = 0.006; this.dv[i] = this.dv[i + 1] = this.dv[i + 2] = 0; }
      }
      this.dust.material.opacity = clamp(this.dl); this.dust.geometry.attributes.position.needsUpdate = true;
    }
    this.dust.visible = this.dl > 0 && !this.inCasa && this.log.group.visible;
    if (this.mode !== 'armadio') this.led.intensity = 0;
  }

  project(x, y, z) { const v = new THREE.Vector3(x, y, z).project(this.camera); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h]; }
  // sagome dell'armadio visto di fronte, per il disegno tecnico
  sagome() {
    const { wood } = costruisci('armadio', this.misA), P = this.misA.P / 100, r = new THREE.Vector3();
    return wood.map((p) => {
      const e = [0, 0, 0];
      [[1, 0, 0, p.l], [0, 1, 0, p.t], [0, 0, 1, p.w]].forEach(([x, y, z, s]) => { r.set(x, y, z).applyQuaternion(p.q); e[0] += Math.abs(r.x) * s / 2; e[1] += Math.abs(r.y) * s / 2; e[2] += Math.abs(r.z) * s / 2; });
      return { x0: p.p.x - e[0], x1: p.p.x + e[0], y0: p.p.y - e[1], y1: p.p.y + e[1], vista: p.p.z + e[2] > P / 2 - 0.045 };
    });
  }
  face() {
    const pt = (y, z) => this.project(1.2, BANCO + y, z);
    return [pt(R * 1.25, -0.1), pt(-R * 1.25, 0.12)];
  }
  cutScreen(a, b) {
    const n = (p) => ({ x: p[0] / this.w * 2 - 1, y: 1 - p[1] / this.h * 2 });
    const pts = this.log.cut(n(a), n(b), this.camera);
    if (pts?.length) this.spray(() => { const p = pts[Math.floor(Math.random() * pts.length)]; return [p.x, p.y, p.z]; }, 200);
    return !!pts;
  }
  hitsFurniture(x, y) {
    const r = new THREE.Raycaster(); r.setFromCamera({ x: x / this.w * 2 - 1, y: 1 - y / this.h * 2 }, this.camera);
    const l = this.mob.all.filter((p) => p.mesh.visible).map((p) => p.mesh); l.forEach((m) => m.geometry.computeBoundingSphere());
    return r.intersectObjects(l, false).length > 0;
  }
  // se il dispositivo fatica, abbassa la risoluzione invece di perdere fluidità
  adapt(dt) {
    if (dt > 0.03) this.slow++; else if (this.slow > 0) this.slow -= 0.5;
    if (this.slow > 25 && this.dpr > 0.8) { this.dpr = Math.max(0.8, this.dpr * 0.8); this.lowered = true; this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(this.w, this.h, false); this.slow = 0; }
  }
}
