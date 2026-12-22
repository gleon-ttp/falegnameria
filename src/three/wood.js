// Legno "solido": il colore dipende dal punto 3D dentro al tronco, non da una
// foto incollata sopra. Per questo ogni taglio mostra la venatura corretta.
import * as THREE from 'three';

export const ESSENZE = {
  rovere:   { nome: 'Rovere',   light: '#c6a075', dark: '#7d5a38', density: 700, rough: 0.62 },
  noce:     { nome: 'Noce',     light: '#805334', dark: '#331c10', density: 640, rough: 0.52 },
  frassino: { nome: 'Frassino', light: '#e6cda3', dark: '#ae8450', density: 690, rough: 0.6 },
  ciliegio: { nome: 'Ciliegio', light: '#c27a4a', dark: '#7a3a1d', density: 600, rough: 0.5 },
};

export function woodUniforms(id = 'rovere') {
  const e = ESSENZE[id];
  return {
    uLight: { value: new THREE.Color(e.light) },
    uDark: { value: new THREE.Color(e.dark) },
    uRough: { value: e.rough },
  };
}

const NOISE = /* glsl */ `
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){
  vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);
}`;

const WOOD = /* glsl */ `
varying vec3 vWood; varying float vBark;
uniform vec3 uLight, uDark; uniform float uRough;
${NOISE}
float gRough, gHeight;
vec3 woodColor(vec3 p){
  vec3 o = p + 40.;
  vec2 c = p.yz + .07*(vec2(vn(vec3(o.x*1.1,3.,7.)), vn(vec3(o.x*1.1,9.,1.)))-.5);
  float r = length(c);
  float ang = atan(c.y, c.x);
  float wob = (vn(vec3(o.x*1.3, c*3.2+20.))-.5)*.04 + (vn(vec3(o.x*4., c*11.+20.))-.5)*.009;
  float ring = (r + wob + p.x*.022)*58.;
  float fw = fwidth(ring);
  float f = fract(ring), id = floor(ring);
  float late = smoothstep(.25,.9,f)*(1.-smoothstep(.92,1.,f));
  late = mix(late, .38, smoothstep(.25,.9,fw));
  late *= .55+.65*vn(vec3(id*7.3,1.5,2.5));
  // fibra e pori, stirati lungo il tronco
  float px = max(fwidth(c.x),fwidth(c.y));
  float fine = 1.-smoothstep(.0012,.006,px);
  float fib = vn(vec3(o.x*5., c*170.+60.));
  float pore = smoothstep(.66,.9, vn(vec3(o.x*16., c*330.+90.)))*fine;
  float broad = vn(vec3(o.x*.7, c*9.+30.));
  float t = late*.68 + (fib-.5)*.42*fine + (broad-.5)*.3;
  vec3 col = mix(uLight, uDark, clamp(t,0.,1.));
  col *= 1.-pore*.32;
  // raggi midollari
  col *= 1.+.07*(vn(vec3(ang*46., r*7., o.x*3.))-.5);
  // midollo e piccole fessure di stagionatura
  float crack = smoothstep(.006,.0,abs(sin(ang*1.5+.7))*r)*smoothstep(.13,.02,r);
  col *= 1.-crack*.6;
  gHeight = -pore*.0009 - late*.0005;
  gRough = uRough + pore*.18 - late*.08;
  return col;
}
vec3 barkColor(vec3 p){
  float a = atan(p.z,p.y);
  vec3 q = vec3(p.x*3.2, cos(a)*7., sin(a)*7.)+50.;
  float n = vn(q*vec3(1.,2.,2.)+vn(q)*2.);
  float g = vn(q*vec3(3.,6.,6.));
  float m = vn(q*vec3(11.,20.,20.));
  float v = n*.5+g*.32+m*.18;
  gHeight = v*.03; gRough = .95;
  return mix(vec3(.045,.027,.017), vec3(.34,.23,.155), smoothstep(.28,.72,v));
}`;

export function woodMaterial(uniforms) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 aSeed; attribute float aBark;
        varying vec3 vWood; varying float vBark;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vWood = position + aSeed; vBark = aBark;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${WOOD}`)
      .replace('#include <color_fragment>', `
        vec3 wc = woodColor(vWood);
        if (vBark > .001) {
          float wr = gRough, wh = gHeight; vec3 bc = barkColor(vWood);
          wc = mix(wc, bc, vBark); gRough = mix(wr, gRough, vBark); gHeight = mix(wh, gHeight, vBark);
        }
        diffuseColor.rgb = wc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gRough,.2,1.);')
      .replace('#include <normal_fragment_maps>', `
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1);
          vec3 g = sign(det)*(dFdx(gHeight)*r1 + dFdy(gHeight)*r2);
          normal = normalize(max(abs(det),1e-9)*normal - g); }`);
  };
  return m;
}
