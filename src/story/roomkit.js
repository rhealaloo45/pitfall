/* My room as I modelled it in Blender: each part of it baked with its night light (Cycles) into one texture, so
   the whole room draws as a handful of unlit meshes and looks the way the render does. It loads in the background
   while the street plays; until it arrives, or if it can't, the hand-built room in room.js stands in.
   The view out of the back window is a real render too (OpenStreetMap buildings and coastline, lit in Blender):
   it is drawn by direction, the way the render's camera saw it, so it sits far away from wherever you look. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { ink, INK, PAPER } from './world.js?v=76';

const BASE = 'assets/room/', V = '?v=76';   // V: a new bake, a new address (the CDN keeps old files)
const PARTS = ['shell', 'walls', 'floor', 'furniture', 'shelves', 'props'];
// Blender's frame starts at the centre of the desk top; the glTF export (y up) lands it here in the street's frame
const ORIGIN = [12.725, 10.76, 329];
// the back window's opening, and the camera the view was rendered with: looking out of it (+x), 4° down, 100° across
const WIN = { x: 13.27, y: 11.58, z: 329, w: 1.8, h: 1.24 };
const PITCH = 4 * Math.PI / 180, HALF = Math.tan(50 * Math.PI / 180), ASPECT = 1.8;
// The bake (Cycles) bounces more warm light round a white room than the approved previews show, so it comes out pale
// and flat. GRADE takes it back to the previews' look: fitted pixel for pixel against Blender renders from the site's
// own cameras (colour = gain × baked^gamma, then saturation). GAIN is that fit's gain at night, a little more by day.
const GRADE = { uGamma: { value: 1.59 }, uSat: { value: 1.1 } };
const TINT = { night: new THREE.Color(0.49, 0.57, 0.69), sunset: new THREE.Color(0.58, 0.6, 0.62), day: new THREE.Color(0.56, 0.65, 0.78) };
const RED = new THREE.Color(0.85, 0.24, 0.22);
// the neon's glow: its tubes rendered flat in Blender and blurred, laid over the sign (the glass sleeves that make it
// pink can't be baked)
const NEON = { x: 13.06, y: 12.56, z: 329, w: 1.3, h: 0.52 };

const bitmaps = typeof createImageBitmap !== 'undefined' && !/^((?!chrome|android).)*safari/i.test(navigator.userAgent);
let ANISO = 8;   // raised to the GPU's best once the renderer is known: textures seen at a slant stay sharp
function loadTexture(url) {
  const loader = bitmaps ? new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'none', premultiplyAlpha: 'none' }) : new THREE.ImageLoader();
  return new Promise((ok, fail) => loader.load(url, img => {
    const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = ANISO; t.needsUpdate = true; ok(t);
  }, undefined, fail));
}

function bakedMaterial(map) {
  const m = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, GRADE);
    sh.fragmentShader = 'uniform float uGamma, uSat;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
  vec4 baked = texture2D(map, vMapUv);
  diffuseColor *= vec4(pow(max(baked.rgb, vec3(1e-6)), vec3(uGamma)), baked.a);
  float bL = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  diffuseColor.rgb = max(mix(vec3(bL), diffuseColor.rgb, uSat), 0.0);`);
  };
  ink(m); m.customProgramCacheKey = () => 'baked';
  return m;
}

function viewMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: null }, uInk: INK, uPaper: PAPER, uSin: { value: Math.sin(PITCH) }, uCos: { value: Math.cos(PITCH) }, uHalf: { value: HALF }, uAspect: { value: ASPECT } },
    vertexShader: 'varying vec3 vW;\nvoid main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D map; uniform float uInk, uSin, uCos, uHalf, uAspect; uniform vec3 uPaper; varying vec3 vW;
void main() {
  vec3 d = normalize(vW - cameraPosition);
  float f = d.x * uCos - d.y * uSin, up = d.x * uSin + d.y * uCos;   // into the render's camera: forward, up, and right is +z
  vec2 uv = vec2(0.5 + d.z / f / (2.0 * uHalf), 0.5 - up / f / (2.0 * uHalf / uAspect));
  gl_FragColor = texture2D(map, clamp(uv, 0.0, 1.0));
  #include <colorspace_fragment>
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uPaper, uInk);
}`,
  });
}

/** Loads the room. Resolves to { group, view, screen, phone, setSky, setAlert } once every part is in. */
export async function loadRoomKit({ renderer, small, screenTex, phoneTex }) {
  ANISO = renderer.capabilities.getMaxAnisotropy();
  const draco = new DRACOLoader().setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/gltf/');
  const gltf = new GLTFLoader().setDRACOLoader(draco);
  const suffix = small ? '-s' : '';
  const group = new THREE.Group(); group.name = 'room-kit'; group.position.set(...ORIGIN);
  const mats = [];
  const part = async name => {
    const [g, tex] = await Promise.all([gltf.loadAsync(`${BASE}${name}.glb${V}`), loadTexture(`${BASE}${name}${suffix}.webp${V}`)]);
    renderer.initTexture(tex);
    const m = bakedMaterial(tex); mats.push(m);
    g.scene.traverse(o => { if (o.isMesh) { o.material = m; o.userData.noEdges = true; } });
    return g.scene;
  };
  // the monitor and the phone keep their own UVs, for the canvases the site draws on them (flipped back to three's way up)
  const live = gltf.loadAsync(`${BASE}live.glb${V}`).then(g => {
    const got = {};
    g.scene.traverse(o => {
      if (!o.isMesh) return;
      const uv = o.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
      // 1.5 mm proud of the glass it sits in, towards the room, so the two never fight over the same depth
      o.geometry.computeVertexNormals();
      const nn = o.geometry.attributes.normal, n = new THREE.Vector3();
      for (let i = 0; i < nn.count; i++) n.x += nn.getX(i), n.y += nn.getY(i), n.z += nn.getZ(i);
      n.normalize(); if (n.x > 0) n.negate();
      o.geometry.translate(n.x * 0.0015, n.y * 0.0015, n.z * 0.0015); o.geometry.deleteAttribute('normal');
      o.material = ink(new THREE.MeshBasicMaterial({ map: o.name.startsWith('phone') ? phoneTex : screenTex, toneMapped: false }));
      o.userData.noEdges = true; got[o.name.startsWith('phone') ? 'phone' : 'screen'] = o;
    });
    return { scene: g.scene, ...got };
  });
  const [scenes, screens] = await Promise.all([Promise.all(PARTS.map(part)), live]);
  for (const s of scenes) group.add(s);
  group.add(screens.scene);
  draco.dispose();

  // the view out of the back window: night first, the others only when they're wanted
  const view = new THREE.Mesh(new THREE.PlaneGeometry(WIN.w, WIN.h), viewMaterial());
  view.position.set(WIN.x - ORIGIN[0], WIN.y - ORIGIN[1], WIN.z - ORIGIN[2]); view.rotation.y = -Math.PI / 2; view.userData.noEdges = true;
  group.add(view);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(NEON.w, NEON.h), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  glow.position.set(NEON.x - ORIGIN[0], NEON.y - ORIGIN[1], NEON.z - ORIGIN[2]); glow.rotation.y = -Math.PI / 2; glow.userData.noEdges = true;
  const guv = glow.geometry.attributes.uv; for (let i = 0; i < guv.count; i++) guv.setY(i, 1 - guv.getY(i));   // image rows top down, like the bake's
  loadTexture(`${BASE}neon-glow.webp`).then(t => { glow.material.map = t; glow.material.needsUpdate = true; group.add(glow); }).catch(() => {});
  const skies = {}, sky = name => (skies[name] ||= loadTexture(`${BASE}view-${name}${suffix}.webp`).then(t => { renderer.initTexture(t); return t; }));
  view.material.uniforms.map.value = await sky('night');
  let want = 'night', alert = 0;
  const tint = () => { for (const m of mats) m.color.copy(TINT[want]).lerp(RED, alert); };
  tint();
  return {
    group, view, screen: screens.screen, phone: screens.phone,
    /** night, sunset or day: the window's view, and the room's light with it */
    setSky(name) {
      want = name; tint();
      sky(name).then(t => { if (want === name) view.material.uniforms.map.value = t; }).catch(() => {});
    },
    /** 0–1: the attack's red */
    setAlert(a) { if (Math.abs(a - alert) < 0.004) return; alert = a; tint(); },
  };
}
