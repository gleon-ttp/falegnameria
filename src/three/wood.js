// Legno fotografico proiettato lungo la fibra di ogni tavola; le teste, dove la foto
// non può valere, mostrano gli anelli calcolati nel volume del tronco.
import * as THREE from 'three';

// metri = quanto legno vero copre una foto, lungo la fibra
export const ESSENZE = {
  rovere:   { nome: 'Rovere',       density: 700, rough: 0.58, metri: 1.5, nota: 'Chiaro e dorato, fiamma marcata. Duro, non teme l’uso di tutti i giorni.' },
  noce:     { nome: 'Noce',         density: 640, rough: 0.46, metri: 1.5, nota: 'Bruno caldo, venatura morbida. Al tatto è il più setoso.' },
  frassino: { nome: 'Frassino',     density: 690, rough: 0.6,  metri: 1.5, nota: 'Il più chiaro. Elastico e tenace, porta luce nelle stanze piccole.' },
  ciliegio: { nome: 'Ciliegio',     density: 600, rough: 0.46, metri: 1.5, nota: 'Rosato, grana fine. Con la luce e gli anni si scalda ancora.' },
  moro:     { nome: 'Moro',  density: 700, rough: 0.52, metri: 1.5, nota: 'Rovere scurito, quasi nero, con il poro che resta in vista.' },
};

const loader = new THREE.TextureLoader();
const cache = {};
export function foto(nome, aniso = 8) {
  return cache[nome] ??= new Promise((ok, ko) => loader.load(`${import.meta.env.BASE_URL}tex/${nome}.webp`, (t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = aniso; ok(t);
  }, undefined, ko));
}
// colore medio e contrasto della foto: servono a intonare le teste delle tavole
const toni = new WeakMap();
export function tono(t) {
  if (toni.has(t)) return toni.get(t);
  const c = document.createElement('canvas'); c.width = c.height = 24;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(t.image, 0, 0, 24, 24);
  const d = g.getImageData(0, 0, 24, 24).data, m = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) m[k] += d[i + k] / 576 / 255;
  const col = new THREE.Color().setRGB(...m, THREE.SRGBColorSpace);
  toni.set(t, col); return col;
}

const bianco = new THREE.DataTexture(new Uint8Array([200, 170, 130, 255]), 1, 1); bianco.needsUpdate = true;
export function woodUniforms() {
  return {
    uMapA: { value: bianco }, uMapB: { value: bianco }, uMix: { value: 0 },
    uAvgA: { value: new THREE.Color('#b89468') }, uAvgB: { value: new THREE.Color('#b89468') },
    uRoughA: { value: 0.6 }, uRoughB: { value: 0.6 }, uUv: { value: new THREE.Vector2(1 / 1.5, 1 / 1.5) },
    uBark: { value: bianco },
  };
}
export function vesti(u, t, e, subito) {
  if (!subito) { u.uMapA.value = u.uMapB.value; u.uAvgA.value.copy(u.uAvgB.value); u.uRoughA.value = u.uRoughB.value; u.uMix.value = 0; }
  u.uMapB.value = t; u.uAvgB.value.copy(tono(t)); u.uRoughB.value = e.rough;
  if (subito) u.uMix.value = 1;
}

const GLSL = /* glsl */ `
varying vec3 vWood; varying float vBark; varying vec3 vFace; varying vec2 vOff;
uniform sampler2D uMapA, uMapB, uBark; uniform float uMix, uRoughA, uRoughB; uniform vec3 uAvgA, uAvgB; uniform vec2 uUv;
float gRough, gHeight;
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
vec3 anelli(vec3 p, vec3 avg){
  vec3 o=p+40.; vec2 c=p.yz+.05*(vec2(vn(vec3(o.x*1.1,3.,7.)),vn(vec3(o.x*1.1,9.,1.)))-.5);
  float r=length(c), a=atan(c.y,c.x);
  float wob=(vn(vec3(o.x*1.3,c*3.2+20.))-.5)*.04+(vn(vec3(o.x*4.,c*11.+20.))-.5)*.008;
  float k=(r+wob+p.x*.02)*88.; float fw=fwidth(k), f=fract(k);
  float late=smoothstep(.2,.9,f)*(1.-smoothstep(.92,1.,f)); late=mix(late,.38,smoothstep(.25,.9,fw));
  late*=.45+.75*vn(vec3(floor(k)*7.3,1.5,2.5));
  float px=max(fwidth(c.x),fwidth(c.y)), fine=1.-smoothstep(.001,.006,px);
  float poro=smoothstep(.6,.9,vn(vec3(o.x*16.,c*380.+90.)))*fine;
  float raggi=vn(vec3(a*70.,r*5.,2.))-.5;
  float crepa=smoothstep(.004,.0,abs(sin(a*2.5+.7+vn(vec3(c*9.,1.))))*r)*smoothstep(.3,.04,r)*step(.012,r);
  float durame=smoothstep(.47,.43,r+wob*2.);
  vec3 col=avg*(1.18-late*.5-poro*.3+raggi*.16+(vn(vec3(c*6.,3.))-.5)*.22);
  col*=mix(vec3(1.12,1.1,1.04),vec3(.9,.83,.74),durame); col*=1.-crepa*.7;
  gHeight=-poro*.0006-late*.0003-crepa*.004;
  return col; }
vec3 legno(vec3 p, vec3 n){
  vec3 a=abs(n); vec2 uv = a.y>a.z ? p.xz : p.xy+vec2(0.,p.z*.6);
  uv = uv*uUv + vOff;
  vec3 A=texture2D(uMapA,uv).rgb, B=texture2D(uMapB,uv).rgb;
  float m=smoothstep(0.,1.,uMix); vec3 t=mix(A,B,m), avg=mix(uAvgA,uAvgB,m);
  float l=dot(t,vec3(.3,.6,.1)), la=dot(avg,vec3(.3,.6,.1));
  gRough=mix(uRoughA,uRoughB,m)+clamp((la-l)*.9,-.08,.2);
  gHeight=(l-la)*.0022;
  #ifdef TRONCO
    vec3 e=anelli(p,avg);
    float lungo=1.-smoothstep(.55,.9,a.x);
    gRough=.78; return mix(e, mix(e,t,.45)*mix(1.,l/la,.5), lungo);
  #else
    if(a.x>.72){ vec3 e=anelli(p,avg)*.82; gRough=.8; return e; }
    return t;
  #endif
}`;

export function woodMaterial(u, { tronco = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0 });
  if (tronco) m.defines = { ...m.defines, TRONCO: 1 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 aSeed; attribute float aBark;
        varying vec3 vWood; varying float vBark; varying vec3 vFace; varying vec2 vOff;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vWood=position+aSeed; vBark=aBark; vFace=normal; vOff=fract(aSeed.yz*7.31+aSeed.x*.77);`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLSL}`)
      .replace('#include <color_fragment>', `
        vec3 wc=legno(vWood,normalize(vFace));
        #ifdef TRONCO
        if(vBark>.001){ float an=atan(vWood.z,vWood.y)/6.2831853;
          vec3 b=texture2D(uBark,vec2(vWood.x*.8,an*3.)).rgb; float bl=dot(b,vec3(.33));
          wc=mix(wc,b*.9,vBark); gRough=mix(gRough,.95,vBark); gHeight=mix(gHeight,bl*.03,vBark); }
        #endif
        diffuseColor.rgb=wc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRough,.2,1.);')
      .replace('#include <normal_fragment_maps>', `
        { vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition); vec3 r1=cross(sy,normal), r2=cross(normal,sx);
          float det=dot(sx,r1); vec3 g=sign(det)*(dFdx(gHeight)*r1+dFdy(gHeight)*r2);
          normal=normalize(max(abs(det),1e-9)*normal-g); }`);
  };
  m.customProgramCacheKey = () => `legno${tronco}`;
  return m;
}
