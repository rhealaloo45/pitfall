/* The street as I built it in Blender (blender/scripts/street): world.js's own layout, but with real windows set into
   the walls, box grills, AC units, balconies, the shop boards and leafy trees, lit by a low golden-hour sun (Cycles,
   every bounce). Big surfaces carry their light in a lightmap (second UV set) under sharp tiling textures (first);
   small parts carry theirs on their corners. It loads in the background; until it arrives, or if it can't, the
   hand-built street in world.js stands in. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { ink } from './world.js?v=76';

const BASE = 'assets/street/', V = '?v=76';
// the sun the street was baked with, as the way its light travels (site coordinates): the live sun follows it
export const STREET_SUN = new THREE.Vector3(0.08, -0.17, -0.98).normalize();   // (sunset, down the road)
// The street goes through Blender's own film curve (AgX, as its renders and the room's grade), not the site's ACES, which
// turns sky-lit white walls to grey chrome. uExposure: Blender's exposure (0 there, 1 here). uWarm: a touch of the
// sunset's bounce in the shade
const U = { uNight: { value: 0 }, uExposure: { value: 1.0 }, uWarm: { value: new THREE.Vector3(1.03, 1.0, 0.96) } };
const AGX = `
vec3 agxContrast(vec3 x) { vec3 x2 = x * x, x4 = x2 * x2; return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232; }
vec3 agx(vec3 c) {
  const mat3 inset = mat3(0.856627153315983, 0.137318972929847, 0.11189821299995, 0.0951212405381588, 0.761241990602591, 0.0767994186031903, 0.0482516061458583, 0.101439036467562, 0.811302368396859);
  const mat3 outset = mat3(1.1271005818144368, -0.1413297634984383, -0.14132976349843826, -0.11060664309660323, 1.157823702216272, -0.11060664309660294, -0.016493938717834573, -0.016493938717834257, 1.2519364065950405);
  c = clamp((log2(max(inset * c, 1e-10)) + 12.47393) / 16.5, 0.0, 1.0);
  return clamp(pow(max(outset * agxContrast(c), 0.0), vec3(2.2)), 0.0, 1.0);
}
`;
// after dark: the baked daylight dims to moonlight, and a share of the windows and every shop board light up
const NIGHT_TINT = new THREE.Vector3(0.05, 0.06, 0.1);
const PLAIN = ['trim', 'roof', 'paint', 'ground'];                  // their colour is in the lightmap already
const DETAIL = ['asphalt', 'pavers', 'plaster', 'plaster_old'];     // the lightmap, times a texture over its mean (those street.json lists)

const bitmaps = typeof createImageBitmap !== 'undefined' && !/^((?!chrome|android).)*safari/i.test(navigator.userAgent);
let ANISO = 8;
function loadTexture(url, { repeat = false } = {}) {
  const loader = bitmaps ? new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'none', premultiplyAlpha: 'none' }) : new THREE.ImageLoader();
  return new Promise((ok, fail) => loader.load(url, img => {
    const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = ANISO;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.needsUpdate = true; ok(t);
  }, undefined, fail));
}

/** a MeshBasicMaterial patched for the street: night, exposure, and (by kind) the plaster's detail or the boards' glow */
function streetMaterial(kind, o, extra = {}) {
  const m = new THREE.MeshBasicMaterial({ ...o, toneMapped: false });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, extra);
    let f = 'uniform float uNight, uExposure;\nuniform vec3 uWarm;\n' + AGX + (extra.uLum ? 'uniform float uLum, uContrast;\n' : '') + (extra.uGlow ? 'uniform sampler2D uGlow;\n' : '') + sh.fragmentShader;
    if (extra.uLum) f = f.replace('#include <map_fragment>', `
  vec4 tx = texture2D(map, vMapUv);
  diffuseColor.rgb *= max(1.0 + (dot(tx.rgb, vec3(0.2126, 0.7152, 0.0722)) / uLum - 1.0) * uContrast, 0.0);`);
    f = f.replace('#include <opaque_fragment>', `outgoingLight *= uExposure * mix(uWarm, vec3(${NIGHT_TINT.toArray().join(', ')}), uNight);
${extra.uGlow ? '  outgoingLight += texture2D(uGlow, vMapUv).rgb * uNight * 1.3;' : ''}
  outgoingLight = agx(outgoingLight);
#include <opaque_fragment>`);
    sh.fragmentShader = f;
  };
  ink(m); m.customProgramCacheKey = () => 'street-' + kind;
  return m;
}

/** the windows: dark glass that shows the sky at a slant; after dark some of them are lit, the same ones every time */
function glassMaterial(sky) {
  const m = new THREE.MeshBasicMaterial({ color: 0x141c24, toneMapped: false });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, { uTop: sky.top, uBot: sky.bottom });
    sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vW = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = 'uniform float uNight, uExposure;\nuniform vec3 uTop, uBot;\nvarying vec3 vW;\n' + AGX + sh.fragmentShader.replace('#include <opaque_fragment>', `
  vec3 d = normalize(vW - cameraPosition);
  vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); if (dot(n, d) > 0.0) n = -n;   // (the pane's own facing: flat, curved or side)
  float F = 0.06 + 0.94 * pow(1.0 - clamp(-dot(d, n), 0.0, 1.0), 5.0);          // more mirror the more slant the look
  vec3 r = reflect(d, n), sk = mix(uBot, uTop, clamp(r.y * 2.5 + 0.15, 0.0, 1.0)) * 0.7;
  // low down a pane mirrors the white buildings across the road, higher up (or looking up) the sky
  vec3 env = mix(vec3(0.34, 0.32, 0.29) * (0.7 + 0.3 * sk), sk, smoothstep(0.02, 0.4, r.y + (vW.y - 6.0) * 0.015));
  vec2 cellId = floor(vec2((vW.z + vW.x) / 3.0, vW.y / 3.0)) + vec2(step(0.0, vW.x) * 57.0, 0.0);
  float h = fract(sin(dot(cellId, vec2(12.9898, 78.233))) * 43758.5453);
  vec3 inside = h < 0.3 ? vec3(0.1, 0.085, 0.065) * (0.6 + h) : outgoingLight;   // some with a curtain drawn
  outgoingLight = mix(inside, env, clamp(F + 0.1, 0.0, 1.0)) * uExposure * mix(1.0, 0.25, uNight);
  outgoingLight += step(0.55, h) * vec3(1.0, 0.72, 0.42) * (0.6 + 0.6 * fract(h * 7.0)) * uNight;
  outgoingLight = agx(outgoingLight);
#include <opaque_fragment>`);
  };
  ink(m); m.customProgramCacheKey = () => 'street-glass';
  return m;
}

/** after dark, the pool of warm light each street lamp throws, under its head out over the road: a soft disc on the
   road, and its edge on the pavement (one quad each, lit additively; nothing at all by day) */
function lampPools(lamps) {
  const P = [], C = [], idx = [];
  const quad = (cx, cz, y, r, pave) => {
    const b = P.length / 3;
    for (const [dx, dz] of [[-r, -r], [r, -r], [r, r], [-r, r]]) { P.push(cx + dx, y, cz + dz); C.push(cx, cz, pave); }
    idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
  };
  for (const [x, z] of lamps) { const hx = x - Math.sign(x) * 2.0; quad(hx, z, 0.012, 7, 0); quad(hx, z, 0.172, 7, 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    uniforms: { uNight: U.uNight },
    vertexShader: `attribute vec3 aC; varying vec3 vC; varying vec3 vW;
void main() { vC = aC; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uNight; varying vec3 vC; varying vec3 vW;
void main() {
  if (vC.z > 0.5 && abs(vW.x) < 6.2) discard;   // (the pavement's disc: only over the pavement)
  float d = length(vW.xz - vC.xy), f = exp(-d * d / 13.0) * smoothstep(7.0, 5.0, d);
  gl_FragColor = vec4(vec3(1.0, 0.7, 0.4) * f * 0.6 * uNight, 1.0);
}`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'lamp-pools'; mesh.frustumCulled = false; mesh.userData.noEdges = true; mesh.renderOrder = 2;
  return mesh;
}

/** Loads the street. Resolves to { group, update(night) } once everything's in. */
export async function loadStreetKit({ renderer, small, sky, lamps = [] }) {
  ANISO = renderer.capabilities.getMaxAnisotropy();
  const sfx = small ? '-s' : '';
  const man = await fetch(BASE + 'street.json' + V).then(r => { if (!r.ok) throw new Error('street.json ' + r.status); return r.json(); });
  const draco = new DRACOLoader().setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/gltf/');
  const gltf = new GLTFLoader().setDRACOLoader(draco);
  const tex = (name, o) => loadTexture(`${BASE}${name}${sfx}.webp${V}`, o).then(t => { renderer.initTexture(t); return t; });
  const detail = DETAIL.filter(k => man.tiles[k]);
  const [g, tiles, lights, shops, glow, leaves, fronds] = await Promise.all([
    gltf.loadAsync(BASE + 'street.glb' + V),
    Promise.all(detail.map(k => tex(k, { repeat: true }))),
    Promise.all(man.chunks.map(c => tex('light-' + c))),
    tex('shops'), tex('shops-glow'), tex('leaves'), tex('fronds'),
  ]);
  draco.dispose();
  const tileOf = Object.fromEntries(detail.map((k, i) => [k, tiles[i]])), lightOf = Object.fromEntries(man.chunks.map((c, i) => [c, lights[i]]));
  for (const t of lights) t.channel = 1;   // the lightmaps ride on the second UV set
  for (const k of detail) tileOf[k].repeat.setScalar(1 / man.tiles[k].tile);   // (the first UV set is in metres)
  const K = man.k, KV = man.kv || 1, mats = new Map(), glass = glassMaterial(sky);
  const material = (kind, ch) => {
    const key = kind + ':' + ch;
    if (mats.has(key)) return mats.get(key);
    const lightMap = lightOf[ch], lm = { lightMap, lightMapIntensity: K * Math.PI };   // (the basic shader takes 1/π off)
    let m;
    if (kind === 'glass') m = glass;
    else if (lightMap && (kind === 'asphalt' || kind === 'pavers')) {
      const mean = man.tiles[kind].mean;
      m = streetMaterial('rgb', { map: tileOf[kind], color: new THREE.Color(1 / mean[0], 1 / mean[1], 1 / mean[2]), ...lm });
    } else if (lightMap && (kind === 'plaster' || kind === 'plaster_old'))
      m = streetMaterial('lum', { map: tileOf[kind], ...lm }, { uLum: { value: man.tiles[kind].lum }, uContrast: { value: man.contrast[kind] } });
    else if (lightMap && kind === 'shopfront') m = streetMaterial('board', { map: shops, ...lm }, { uGlow: { value: glow } });
    else if (lightMap && PLAIN.includes(kind)) m = streetMaterial('plain', { ...lm });
    else if (kind === 'leaves' || kind === 'fronds')   // leaf cards: the drawn leaves, lit on their corners
      m = streetMaterial('cards', { map: kind === 'leaves' ? leaves : fronds, vertexColors: true, color: new THREE.Color(KV, KV, KV), alphaTest: 0.5, side: THREE.DoubleSide });
    else m = streetMaterial('corners', { vertexColors: true, color: new THREE.Color(KV, KV, KV) });
    mats.set(key, m);
    return m;
  };
  const group = g.scene; group.name = 'street-kit';
  group.traverse(o => {
    if (!o.isMesh) return;
    const at = o.name.lastIndexOf('_'), kind = o.name.slice(0, at), ch = Number(o.name.slice(at + 1));
    o.material = material(kind, ch);
    o.castShadow = kind !== 'glass' && kind !== 'ground' && kind !== 'paint';   // so the car drives through the buildings' shade
    o.receiveShadow = false; o.userData.noEdges = true;
  });
  if (lamps.length) group.add(lampPools(lamps));
  return { group, update(night) { U.uNight.value = night; } };
}
