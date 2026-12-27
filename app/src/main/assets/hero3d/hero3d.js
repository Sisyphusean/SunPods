// SunPods Home hero: the approved Blender earbuds (loop2/xm5_bud_v2.blend) and case
// (case_loop/xm5_case.blend), live in three.js r170, in Sony's three WF-1000XM5 finishes.
//
// Lighting and materials are translations of the Blender scenes the app renders came from
// (render_turntable.py / hero_render.py): same camera, same world, same lights, same shader maths.
//
// API (window.sunpods):
//   setColor('black' | 'silver' | 'pink' | 'blue', instant?) short crossfade between finishes
//   setModel('buds' | 'case')                           earbuds/headphones hero or charging/carry case
//   setLid(0..1, instant?)                              case lid, 0 closed, 1 open
//   setCaseProgress(0..1, instant?)                     continuous pack/unpack choreography (0 hero, 1 closed case)
//   playUnpack()  playPack()                            smooth unpack (1 -> 0) and pack (0 -> 1) across all devices
//   preload('xm5' | 'c710n' | 'wh1000xm5' | ...)        load and warm a device ahead of setDevice (no visible change)
//   setDevice(id, fadeMs?)  fadeMs: a slower fade for the Welcome page's cycle
//   wiggle()  spin()                                     the one-time hint and the TalkBack spin
//   URL params: ?device=xm5|c710n|wh1000xm5&color=...&model=...&lid=...&caseProgress=0..1&centered=0|1
// Android bridge (optional, JavascriptInterface "SunPodsHost"): ready(), settled(), tap(), unpacked(), packed().
import * as THREE from 'three';
import { GLTFLoader } from './lib/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from './lib/addons/loaders/DRACOLoader.js';
import { XM5_V2_FINISHES, XM5_V2_LIGHTING, createXm5V2Enhancer } from './xm5_v2_materials.js';

const params = new URLSearchParams(location.search);
const DEBUG = params.has('debug');
const rad = (d) => d * Math.PI / 180;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (t) => t * t * (3 - 2 * t);
const merge = (a, b) => {
  if (!b) return a;
  const o = Array.isArray(a) ? a.slice() : { ...a };
  for (const [k, v] of Object.entries(b)) {
    o[k] = v && typeof v === 'object' && !Array.isArray(v) && a[k] ? merge(a[k], v) : v;
  }
  return o;
};
const makeFinishCopy = (FINISHES, KEYS, fallback = 'black') => (name, from) => {
  const src = from || FINISHES[name] || FINISHES[fallback];
  return Object.fromEntries(KEYS.map((k) => [k, src[k].slice()]));
};

// ---------------------------------------------------------------------------------------------
// Finishes (WF-1000XM5 V2 5/5). Numeric triple dicts from xm5_v2_materials.js for crossfade.
const FINISHES = {
  black: { ...XM5_V2_FINISHES.black },
  silver: { ...XM5_V2_FINISHES.silver },
  pink: { ...XM5_V2_FINISHES.pink },
};
const COLOR_KEYS = Object.keys(FINISHES.black);

// ---------------------------------------------------------------------------------------------
// The hero scene, in Blender units and axes (converted below). render_turntable.py, TT_LENS=76.
const HERO = {
  lens: 76, sensor: 36, frameAspect: 1000 / 712,
  cam: [0, -15.5, 1.6], target: [0, 0.2, 0],
  world: 1.6,                                   // world background strength for non-camera rays
  // area lights seen only by diffuse rays (visible_glossy off in xm5_bud_v2.blend)
  diffuseLights: [
    { loc: [-6, -7.5, 6], rot: [58, 0, -38.7], size: 9, power: 650 },   // LGT_Key_Area
    { loc: [7.5, -4.5, 1.5], rot: [80.3, 0, 59], size: 9, power: 260 }, // LGT_Fill_Area
    { loc: [0, 3, 9], rot: [18.4, 0, 180], size: 9, power: 200 },       // LGT_Top_Area
  ],
  // LGT_Rim_App (app_pose.py): visible to glossy and diffuse, aimed at the target
  rim: { loc: [0, 7, 5], size: 4, power: 1100 },
};
// The closed case in the hero frame (hero_render.py REST: yaw -16, tilt 14, fitted scale)
const CASE_REST = [
  [0.582578, 0.162089, -0.040413, 0.159496],
  [-0.167052, 0.565273, -0.140938, 0.6],
  [0.0, 0.146618, 0.588053, -1.215789],
];
const LID_OPEN = rad(-116);   // EMPTY_Lid rotation X when open (hero_render.py)
const BUD_SEAT = -0.45;       // buds sit this much lower under the closed lid (hero_render.py)

// Blender (x, y, z) -> three.js (x, z, -y)
const b2t = (v) => new THREE.Vector3(v[0], v[2], -v[1]);
function blenderMatrixToThree(rows) {
  const m = new THREE.Matrix4().set(
    rows[0][0], rows[0][1], rows[0][2], rows[0][3],
    rows[1][0], rows[1][1], rows[1][2], rows[1][3],
    rows[2][0], rows[2][1], rows[2][2], rows[2][3],
    0, 0, 0, 1);
  const C = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1);
  return C.clone().multiply(m).multiply(C.clone().transpose());
}

// ---------------------------------------------------------------------------------------------
// Renderer, camera
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({
  canvas, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power',
});
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
// Commercial product-photography highlight rolloff (AgX; falls back to ACES on older stacks).
renderer.toneMapping = THREE.AgXToneMapping ?? THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const USE_AGX_TONEMAPPING = renderer.toneMapping === THREE.AgXToneMapping;
const DPR_CAP = 2;

const scene = new THREE.Scene();
scene.environmentIntensity = 1.0;
// ---------------------------------------------------------------------------------------------
// Astra 5-softbox Studio Dome: analytical procedural environment evaluated on an inverted sphere
// and baked synchronously into a PMREM cubemap at startup (zero network/file wait, instant
// hdriReady = true, 100% smooth feathered softboxes with zero noise or fireflies).
const ASTRA_DOME_VERT = /* glsl */`
varying vec3 vAstraDir;
void main() {
  vAstraDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
const ASTRA_DOME_FRAG = /* glsl */`
precision highp float;
varying vec3 vAstraDir;
float panel(vec3 r, vec3 center, vec3 up, vec2 size, float blur) {
  vec3 side = normalize(cross(center, up));
  vec3 vert = cross(side, center);
  float facing = dot(r, center);
  vec2 p = abs(vec2(dot(r, side), dot(r, vert))) / max(facing, 0.045);
  vec2 delta = p - size;
  float sdf = length(max(delta, 0.0)) + min(max(delta.x, delta.y), 0.0);
  return (1.0 - smoothstep(-blur * 0.62, blur * 1.8, sdf)) * smoothstep(0.02, 0.4, facing);
}
vec3 studioDome(vec3 r) {
  vec3 x = vec3(1.0, 0.0, 0.0), y = vec3(0.0, 1.0, 0.0);
  float b = 0.14; // smooth feathered softbox edges (PMREM handles roughness mip blurring!)
  float high       = panel(r, normalize(vec3(-0.97,  0.98,  0.60)), x, vec2(0.49, 0.953), b);
  float left       = panel(r, normalize(vec3(-1.00,  0.20, -0.90)), y, vec2(0.24, 1.950), b);
  float right      = panel(r, normalize(vec3( 0.78,  0.32, -1.00)), vec3(-0.18, 1.0, 0.25), vec2(0.20, 1.480), b);
  float nearFill   = panel(r, normalize(vec3( 0.77,  0.55,  0.95)), y, vec2(0.20, 0.880), b);
  float floorLight = panel(r, normalize(vec3( 0.22, -1.00, -0.88)), x, vec2(0.45, 1.700), b);
  vec3 c = vec3(0.045, 0.056, 0.077) * (1.0 + 0.55 * r.y);
  c += vec3(0.94, 0.966, 1.00) * high * 1.78;
  c += vec3(0.75, 0.850, 1.00) * left * 2.30;
  c += vec3(0.93, 0.960, 1.00) * right * 3.05;
  c += vec3(1.00, 0.910, 0.76) * nearFill * 0.36;
  c += vec3(0.68, 0.810, 1.00) * floorLight * 0.64;
  float bow = pow(max(dot(r, normalize(vec3(-0.42, 0.28, 1.0))), 0.0), 4.5);
  c += vec3(1.0, 0.986, 0.942) * bow * 0.62;
  return c;
}
void main() {
  vec3 r = normalize(vAstraDir);
  gl_FragColor = vec4(studioDome(r), 1.0);
}
`;
let sharedHdriEnv = null;
function createAstraStudioDomeEnv() {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const domeScene = new THREE.Scene();
  const domeMat = new THREE.ShaderMaterial({
    uniforms: {},
    vertexShader: ASTRA_DOME_VERT,
    fragmentShader: ASTRA_DOME_FRAG,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
  });
  const domeGeo = new THREE.SphereGeometry(40, 64, 32);
  const dome = new THREE.Mesh(domeGeo, domeMat);
  dome.frustumCulled = false;
  domeScene.add(dome);
  const rt = pmrem.fromScene(domeScene, 0.02);
  domeGeo.dispose();
  domeMat.dispose();
  pmrem.dispose();
  return rt.texture;
}
function initStudioDome() {
  if (sharedHdriEnv) return;
  try {
    sharedHdriEnv = createAstraStudioDomeEnv();
    scene.environment = sharedHdriEnv;
    api.hdriReady = true;
    api.hdriError = null;
  } catch (e) {
    api.hdriError = String(e && e.message || e);
    console.warn('hero3d Astra studio dome PMREM failed, keeping fallback studio env', e);
  }
}
const camera = new THREE.PerspectiveCamera(20, 1, 1, 60);
camera.position.copy(b2t(HERO.cam));
camera.lookAt(b2t(HERO.target));

function fitCamera(w, h) {
  // Blender's AUTO sensor fit on the 1000x712 hero frame, kept whole inside any viewport.
  const aspect = w / h;
  const tanH = (HERO.sensor / 2) / HERO.lens;
  const tanV = aspect >= HERO.frameAspect ? tanH / HERO.frameAspect : tanH / aspect;
  camera.fov = 2 * Math.atan(tanV) * 180 / Math.PI;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  if (centered && (shift.x || shift.y)) {
    // an off-axis shift of the frustum: the picture moves on screen, nothing else about it changes
    camera.projectionMatrix.elements[8] = shift.x;
    camera.projectionMatrix.elements[9] = shift.y;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
}

// ---------------------------------------------------------------------------------------------
// Centring (the device picker and Welcome; Home keeps the hero framing). Each model's hero pose has
// its own offset, so the shown model's projected silhouette (every visible vertex at the rest pose)
// is measured and the frustum shifted until its box sits at the middle of the canvas, both ways.
let centered = params.get('centered') === '1';
const shift = { x: 0, y: 0 };
let viewW = 0, viewH = 0;
let forcedSize = null;
const ptsCache = new Map();
function activeRoot() {
  if (state.device === 'xm5') return buds.root;
  const s = mods[state.device];
  return s && s.m ? s.m.buds.root : null;
}
function heroPoints(root) {
  const key = state.device;
  if (ptsCache.has(key)) return ptsCache.get(key);
  const a0 = state.angle, cp0 = state.caseProgress, m0 = state.model, leg0 = legacyLidMode;
  state.angle = 0; state.caseProgress = 0; state.model = 'buds'; legacyLidMode = false;
  applyPose();
  root.updateWorldMatrix(true, true);
  const out = [], v = new THREE.Vector3();
  (function walk(o) {
    if (!o.visible) return;
    const pos = o.isMesh && o.geometry && o.geometry.attributes.position;
    if (pos) {
      const step = Math.max(1, Math.ceil(pos.count / 60000));
      for (let i = 0; i < pos.count; i += step) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); out.push(v.x, v.y, v.z); }
    }
    for (const c of o.children) walk(c);
  })(root);
  state.angle = a0; state.caseProgress = cp0; state.model = m0; legacyLidMode = leg0;
  applyPose();
  const pts = new Float32Array(out);
  if (pts.length) ptsCache.set(key, pts);
  return pts;
}
function recenter() {
  shift.x = 0; shift.y = 0;
  if (viewW < 2 || viewH < 2) return;
  fitCamera(viewW, viewH);
  const root = centered && state.model === 'buds' ? activeRoot() : null;
  if (root) {
    const p = heroPoints(root);
    if (p.length) {
      camera.updateMatrixWorld();
      const e = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements;
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (let i = 0; i < p.length; i += 3) {
        const x = p[i], y = p[i + 1], z = p[i + 2];
        const w = e[3] * x + e[7] * y + e[11] * z + e[15];
        if (w <= 0) continue;
        const nx = (e[0] * x + e[4] * y + e[8] * z + e[12]) / w, ny = (e[1] * x + e[5] * y + e[9] * z + e[13]) / w;
        if (nx < x0) x0 = nx; if (nx > x1) x1 = nx; if (ny < y0) y0 = ny; if (ny > y1) y1 = ny;
      }
      if (x1 > x0) { shift.x = (x0 + x1) / 2; shift.y = (y0 + y1) / 2; fitCamera(viewW, viewH); }
    }
  }
  requestRender();
}
function resize() {
  // Size from the window, not CSS: Android's WebView starts at zero height, and 100%/100vh can
  // stay at zero after it grows. innerWidth/innerHeight always follow the real view.
  // The app pushes the WebView's own layout size (setSize) on every layout change; it wins over innerWidth,
  // which can lag behind when the shared view is moved to another screen.
  const w = forcedSize ? forcedSize.w : Math.max(1, window.innerWidth || canvas.clientWidth), h = forcedSize ? forcedSize.h : Math.max(1, window.innerHeight || canvas.clientHeight);
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));
  renderer.setSize(w, h, false);
  viewW = w; viewH = h;
  recenter();
  requestRender();
}

// ---------------------------------------------------------------------------------------------
// Lighting: V2 5/5 studio rig — lazy-cached cosine-feathered PMREM softbox ribbons + subtle
// neutral negative-fill flags (strictly within PMREMGenerator's far=100 plane, alpha-feathered
// so zero black corner borders ever appear), paired with neutral daylight directional lights
// and per-device/per-finish exposure (uACESExposure) for zero washed-out grey, zero clipped
// highlights, and zero dark void crush across all 7 models on light & dark app themes.
const ACES_U = { uACESExposure: { value: 1.05 } };
const envCache = new Map();

function createSoftboxAlphaTexture(mode = 'softbox', powerX = 0.85, powerY = 0.85) {
  const s = 256;
  const cv = document.createElement('canvas');
  cv.width = s;
  cv.height = s;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(s, s);
  const d = img.data;
  for (let y = 0; y < s; y++) {
    const ny = ((y + 0.5) / s) * 2 - 1;
    const cy = Math.pow(Math.max(0, Math.cos(Math.min(1, Math.abs(ny)) * Math.PI * 0.5)), powerY);
    for (let x = 0; x < s; x++) {
      const nx = ((x + 0.5) / s) * 2 - 1;
      const cx = Math.pow(Math.max(0, Math.cos(Math.min(1, Math.abs(nx)) * Math.PI * 0.5)), powerX);
      const a = mode === 'ribbon'
        ? Math.pow(cx, powerX) * Math.pow(cy, powerY)
        : Math.pow(cx * cy, powerX);
      const i = (y * s + x) * 4;
      // RGB strictly white; feather strictly in alpha so zero black corner borders bleed onto env dome.
      d[i] = d[i + 1] = d[i + 2] = 255;
      d[i + 3] = Math.round(Math.max(0, Math.min(1, a)) * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const ENV_PROFILES = {
  // Exact V2 5/5 WH-1000XM5 panel rig (positions strictly within far=100; neutral warm-white daylight)
  wh5: {
    bg: 0x5c5a57, blur: 0.04,
    softPow: [0.85, 0.85], ribbonPow: [0.75, 1.85],
    panels: [
      { pos: [-16, 68, 22], rot: [Math.PI / 2, 0, 0], scale: [148, 118, 1], color: 0xfbfbfa, intensity: 1.24, kind: 'softbox' },
      { pos: [-66, 26, 38], rot: [0, Math.PI * 0.34, 0], scale: [72, 90, 1], color: 0xf9f8f6, intensity: 1.66, kind: 'softbox' },
      { pos: [68, 24, 14], rot: [0, -Math.PI * 0.46, 0], scale: [80, 76, 1], color: 0xfaf7f2, intensity: 1.44, kind: 'softbox' },
      { pos: [0, 30, -76], rot: [0, 0, 0], scale: [148, 80, 1], color: 0xf7f7f6, intensity: 1.68, kind: 'softbox' },
      { pos: [0, -24, 56], rot: [-Math.PI * 0.30, 0, 0], scale: [138, 70, 1], color: 0xf5f5f3, intensity: 1.34, kind: 'softbox' },
      { pos: [0, -56, 0], rot: [-Math.PI / 2, 0, 0], scale: [180, 180, 1], color: 0x7a7a78, intensity: 0.74, kind: 'solid' },
      { pos: [-54, 20, -28], rot: [0, Math.PI * 0.62, 0], scale: [13, 84, 1], color: 0xfefefe, intensity: 1.98, kind: 'ribbon' },
      { pos: [54, 18, -32], rot: [0, -Math.PI * 0.62, 0], scale: [13, 84, 1], color: 0xfdfcfa, intensity: 1.92, kind: 'ribbon' },
      { pos: [0, 22, -64], rot: [Math.PI * 0.08, 0, 0], scale: [118, 12, 1], color: 0xfdfdfd, intensity: 1.72, kind: 'ribbon' },
      { pos: [0, 36, 58], rot: [-Math.PI * 0.16, 0, 0], scale: [108, 12, 1], color: 0xfefefe, intensity: 1.56, kind: 'ribbon' },
      { pos: [-70, -8, -42], rot: [0, Math.PI * 0.66, 0], scale: [58, 48, 1], color: 0x1c1c1d, intensity: 1.0, kind: 'solid' },
      { pos: [70, -10, -40], rot: [0, -Math.PI * 0.68, 0], scale: [58, 48, 1], color: 0x1c1c1d, intensity: 1.0, kind: 'solid' },
    ],
  },
  // Balanced zero-mean V2 softbox ribbons + subtle neutral negative-fill flags (average irradiance
  // preserved at exact V2 dome luminance while giving scarf hinges, collars & metals crisp catchlights)
  wh: {
    bg: 0x585857, blur: 0.04,
    softPow: [0.85, 0.85], ribbonPow: [0.9, 1.8],
    panels: [
      { pos: [-16, 68, 22], rot: [Math.PI / 2, 0, 0], scale: [125, 96, 1], color: 0xfcfaf6, intensity: 0.72, kind: 'softbox' },
      { pos: [-66, 26, 38], rot: [0, Math.PI * 0.34, 0], scale: [64, 78, 1], color: 0xfaf9f7, intensity: 0.80, kind: 'softbox' },
      { pos: [68, 24, 14], rot: [0, -Math.PI * 0.46, 0], scale: [68, 70, 1], color: 0xfaf9f6, intensity: 0.68, kind: 'softbox' },
      { pos: [0, 30, -74], rot: [0, 0, 0], scale: [124, 68, 1], color: 0xf7f7f6, intensity: 0.74, kind: 'softbox' },
      { pos: [0, -56, 0], rot: [-Math.PI / 2, 0, 0], scale: [160, 160, 1], color: 0x3f3f3f, intensity: 1.0, kind: 'softbox' },
      { pos: [-54, 22, -30], rot: [0, Math.PI * 0.62, 0], scale: [16, 82, 1], color: 0xfefefe, intensity: 1.12, kind: 'ribbon' },
      { pos: [54, 20, -34], rot: [0, -Math.PI * 0.62, 0], scale: [16, 82, 1], color: 0xfcfaf6, intensity: 1.08, kind: 'ribbon' },
      { pos: [0, 24, -64], rot: [Math.PI * 0.08, 0, 0], scale: [110, 13, 1], color: 0xfdfdfd, intensity: 0.96, kind: 'ribbon' },
      { pos: [0, 38, 58], rot: [-Math.PI * 0.16, 0, 0], scale: [100, 13, 1], color: 0xfdfdfd, intensity: 0.90, kind: 'ribbon' },
      { pos: [58, 10, -50], rot: [0, -Math.PI * 0.72, 0], scale: [56, 60, 1], color: 0x262627, intensity: 1.0, kind: 'softbox' },
      { pos: [-60, -12, 42], rot: [0, Math.PI * 0.30, 0], scale: [52, 52, 1], color: 0x2e2e2f, intensity: 1.0, kind: 'softbox' },
    ],
  },
  wf6: {
    bg: 0x464648, blur: 0.035,
    softPow: [0.95, 0.95], ribbonPow: [1.0, 1.9],
    panels: [
      { pos: [-26, 56, 16], rot: [Math.PI / 2, 0, 0], scale: [92, 68, 1], color: 0xfcfaf6, intensity: 0.62, kind: 'softbox' },
      { pos: [-56, 32, 48], rot: [0, Math.PI * 0.30, 0], scale: [50, 68, 1], color: 0xfaf9f7, intensity: 0.68, kind: 'softbox' },
      { pos: [62, 21, 18], rot: [0, -Math.PI * 0.44, 0], scale: [52, 56, 1], color: 0xf8f7f5, intensity: 0.54, kind: 'softbox' },
      { pos: [0, 32, -70], rot: [0.18, 0, 0], scale: [98, 52, 1], color: 0xf7f7f6, intensity: 0.58, kind: 'softbox' },
      { pos: [0, -56, 0], rot: [-Math.PI / 2, 0, 0], scale: [160, 160, 1], color: 0x2e2e30, intensity: 1.0, kind: 'softbox' },
      { pos: [-49, 18, -33], rot: [0, Math.PI * 0.62, 0], scale: [10, 78, 1], color: 0xffffff, intensity: 1.15, kind: 'ribbon' },
      { pos: [49, 18, -33], rot: [0, -Math.PI * 0.62, 0], scale: [10, 78, 1], color: 0xffffff, intensity: 1.08, kind: 'ribbon' },
      { pos: [0, 21, -66], rot: [Math.PI * 0.06, 0, 0], scale: [102, 10, 1], color: 0xffffff, intensity: 1.22, kind: 'ribbon' },
      { pos: [-11, 37, 60], rot: [-Math.PI * 0.16, 0, 0], scale: [94, 10, 1], color: 0xfefefe, intensity: 0.90, kind: 'ribbon' },
      { pos: [-70, 12, 12], rot: [0, Math.PI * 0.56, 0], scale: [56, 84, 1], color: 0x1a1a1c, intensity: 1.0, kind: 'softbox' },
      { pos: [70, 12, 12], rot: [0, -Math.PI * 0.56, 0], scale: [56, 84, 1], color: 0x1a1a1c, intensity: 1.0, kind: 'softbox' },
    ],
  },
  xm5: {
    bg: 0x525251, blur: 0.04,
    softPow: [1.35, 1.35], ribbonPow: [1.15, 2.1],
    panels: [
      { pos: [-16, 66, 22], rot: [Math.PI / 2, 0, 0], scale: [120, 92, 1], color: 0xfbfbfa, intensity: 0.66, kind: 'softbox' },
      { pos: [-64, 26, 38], rot: [0, Math.PI * 0.34, 0], scale: [64, 78, 1], color: 0xf9f8f6, intensity: 0.74, kind: 'softbox' },
      { pos: [66, 24, 14], rot: [0, -Math.PI * 0.46, 0], scale: [68, 66, 1], color: 0xfaf7f2, intensity: 0.62, kind: 'softbox' },
      { pos: [0, 30, -72], rot: [0, 0, 0], scale: [120, 68, 1], color: 0xf7f7f6, intensity: 0.66, kind: 'softbox' },
      { pos: [0, -56, 0], rot: [-Math.PI / 2, 0, 0], scale: [160, 160, 1], color: 0x3b3b3a, intensity: 1.0, kind: 'softbox' },
      // Broad feathered ribbons keep glossy XM5 collar liquid without clipping highlights.
      { pos: [-56, 22, -28], rot: [0, Math.PI * 0.62, 0], scale: [26, 82, 1], color: 0xfefefe, intensity: 0.88, kind: 'ribbon' },
      { pos: [56, 20, -32], rot: [0, -Math.PI * 0.62, 0], scale: [26, 82, 1], color: 0xfdfcfa, intensity: 0.86, kind: 'ribbon' },
      { pos: [0, 24, -64], rot: [Math.PI * 0.08, 0, 0], scale: [112, 24, 1], color: 0xfdfdfd, intensity: 0.82, kind: 'ribbon' },
      { pos: [0, 36, 58], rot: [-Math.PI * 0.16, 0, 0], scale: [100, 24, 1], color: 0xfefefe, intensity: 0.78, kind: 'ribbon' },
      { pos: [-70, 10, -24], rot: [0, Math.PI * 0.56, 0], scale: [54, 68, 1], color: 0x262626, intensity: 1.0, kind: 'softbox' },
      { pos: [70, 11, -26], rot: [0, -Math.PI * 0.58, 0], scale: [54, 68, 1], color: 0x2a2a2a, intensity: 1.0, kind: 'softbox' },
    ],
  },
  xm4: {
    bg: 0x7c7c7a, blur: 0.04,
    softPow: [1.1, 1.1], ribbonPow: [1.1, 1.8],
    panels: [
      { pos: [-16, 66, 22], rot: [Math.PI / 2, 0, 0], scale: [120, 92, 1], color: 0xfcfbfa, intensity: 0.72, kind: 'softbox' },
      { pos: [-64, 26, 38], rot: [0, Math.PI * 0.34, 0], scale: [68, 80, 1], color: 0xfaf9f7, intensity: 0.80, kind: 'softbox' },
      { pos: [66, 24, 14], rot: [0, -Math.PI * 0.46, 0], scale: [72, 68, 1], color: 0xfaf7f2, intensity: 0.74, kind: 'softbox' },
      { pos: [0, 30, -72], rot: [0, 0, 0], scale: [124, 68, 1], color: 0xf7f6f4, intensity: 0.78, kind: 'softbox' },
      { pos: [0, -56, 0], rot: [-Math.PI / 2, 0, 0], scale: [160, 160, 1], color: 0x565654, intensity: 1.0, kind: 'softbox' },
      { pos: [-54, 20, -28], rot: [0, Math.PI * 0.62, 0], scale: [22, 82, 1], color: 0xfefefe, intensity: 0.90, kind: 'ribbon' },
      { pos: [54, 18, -32], rot: [0, -Math.PI * 0.62, 0], scale: [22, 82, 1], color: 0xfdfcfa, intensity: 0.88, kind: 'ribbon' },
      { pos: [0, 22, -64], rot: [Math.PI * 0.08, 0, 0], scale: [110, 16, 1], color: 0xfdfdfd, intensity: 0.86, kind: 'ribbon' },
      { pos: [0, 36, 58], rot: [-Math.PI * 0.16, 0, 0], scale: [100, 16, 1], color: 0xfefefe, intensity: 0.82, kind: 'ribbon' },
      { pos: [56, -6, 48], rot: [0, -Math.PI * 0.28, 0], scale: [48, 54, 1], color: 0x343435, intensity: 1.0, kind: 'softbox' },
      { pos: [-62, 4, -52], rot: [0, Math.PI * 0.74, 0], scale: [50, 56, 1], color: 0x343435, intensity: 1.0, kind: 'softbox' },
    ],
  },
  c710n: {
    bg: 0x565656, blur: 0.035,
    softPow: [1.35, 1.35], ribbonPow: [1.2, 1.75],
    panels: [
      { pos: [-44, 64, 18], rot: [Math.PI / 2, 0, 0], scale: [120, 90, 1], color: 0xf9f9f8, intensity: 0.62, kind: 'softbox' },
      { pos: [-64, 26, 38], rot: [0, Math.PI * 0.34, 0], scale: [64, 78, 1], color: 0xf9f9f8, intensity: 0.74, kind: 'softbox' },
      { pos: [66, 24, 14], rot: [0, -Math.PI * 0.46, 0], scale: [68, 66, 1], color: 0xf8f8f8, intensity: 0.62, kind: 'softbox' },
      { pos: [0, 30, -72], rot: [0, 0, 0], scale: [120, 68, 1], color: 0xf7f7f7, intensity: 0.66, kind: 'softbox' },
      { pos: [0, -56, 0], rot: [-Math.PI / 2, 0, 0], scale: [160, 160, 1], color: 0x3d3d3d, intensity: 1.0, kind: 'softbox' },
      // Broad silky ribbons keep Glass Blue reflections continuous (zero pin-sharp oval glare dots).
      { pos: [-52, 26, -26], rot: [0, Math.PI * 0.62, 0], scale: [34, 86, 1], color: 0xf8f8f8, intensity: 0.92, kind: 'ribbon' },
      { pos: [52, 22, -30], rot: [0, -Math.PI * 0.62, 0], scale: [34, 86, 1], color: 0xf8f8f8, intensity: 0.88, kind: 'ribbon' },
      { pos: [0, 38, -68], rot: [Math.PI * 0.14, 0, 0], scale: [116, 28, 1], color: 0xf6f6f6, intensity: 0.86, kind: 'ribbon' },
      { pos: [0, 48, 60], rot: [-Math.PI * 0.28, 0, 0], scale: [112, 28, 1], color: 0xf7f7f7, intensity: 0.84, kind: 'ribbon' },
      { pos: [-74, 8, -22], rot: [0, Math.PI * 0.62, 0], scale: [56, 72, 1], color: 0x262626, intensity: 1.0, kind: 'softbox' },
      { pos: [74, 6, -28], rot: [0, -Math.PI * 0.64, 0], scale: [56, 72, 1], color: 0x282828, intensity: 1.0, kind: 'softbox' },
    ],
  },
};

function getStudioEnv(profileName) {
  const key = ENV_PROFILES[profileName] ? profileName : 'wh';
  if (envCache.has(key)) return envCache.get(key);
  const spec = ENV_PROFILES[key];
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(spec.bg);
  const softTex = createSoftboxAlphaTexture('softbox', spec.softPow[0], spec.softPow[1]);
  const ribbonTex = createSoftboxAlphaTexture('ribbon', spec.ribbonPow[0], spec.ribbonPow[1]);
  const planeGeo = new THREE.PlaneGeometry(1, 1);
  const envMats = [];
  for (const p of spec.panels) {
    const tex = p.kind === 'softbox' ? softTex : p.kind === 'ribbon' ? ribbonTex : null;
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(p.color).multiplyScalar(p.intensity),
      map: tex,
      transparent: Boolean(tex),
      depthWrite: !tex,
      side: THREE.DoubleSide,
    });
    envMats.push(mat);
    const mesh = new THREE.Mesh(planeGeo, mat);
    mesh.position.set(...p.pos);
    mesh.rotation.set(...p.rot);
    mesh.scale.set(...p.scale);
    envScene.add(mesh);
  }
  const rt = pmrem.fromScene(envScene, spec.blur, 0.1, 100);
  planeGeo.dispose();
  softTex.dispose();
  ribbonTex.dispose();
  envMats.forEach((m) => m.dispose());
  pmrem.dispose();
  envCache.set(key, rt.texture);
  return rt.texture;
}

// Legacy Blender world/probe helpers kept available for ?debug inspection / fallback.
function v3(a) { return { x: a[0], y: a[1], z: a[2] }; }
function sub(a, b) { return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }; }
function dot(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
function norm(a) { const l = Math.hypot(a.x, a.y, a.z); return { x: a.x / l, y: a.y / l, z: a.z / l }; }
function blenderEulerDir(r) {
  let x = 0, y = 0, z = -1;
  const [ax, ay, az] = r.map(rad);
  let c = Math.cos(ax), s = Math.sin(ax); [y, z] = [c * y - s * z, s * y + c * z];
  c = Math.cos(ay); s = Math.sin(ay); [x, z] = [c * x + s * z, -s * x + c * z];
  c = Math.cos(az); s = Math.sin(az); [x, y] = [c * x - s * y, s * x + c * y];
  return { x, y, z };
}
function makeDisk(loc, dir, size, power) {
  const r = size / 2;
  return { c: v3(loc), n: dir, r, L: power / (4 * Math.PI * r * r) };
}
const TGT = v3(HERO.target);
function diskRadiance(d, disks) {
  let L = 0;
  for (const k of disks) {
    const den = dot(d, k.n);
    if (den >= 0) continue;
    const t = dot(sub(k.c, TGT), k.n) / den;
    if (t <= 0) continue;
    const p = { x: TGT.x + d.x * t - k.c.x, y: TGT.y + d.y * t - k.c.y, z: TGT.z + d.z * t - k.c.z };
    if (dot(p, p) <= k.r * k.r) L += k.L;
  }
  return L;
}
function texelDir(u, v) {
  const phi = (u - 0.5) * 2 * Math.PI, th = (v - 0.5) * Math.PI;
  const x = Math.cos(th) * Math.cos(phi), y = Math.sin(th), z = Math.cos(th) * Math.sin(phi);
  return { x, y: -z, z: y };
}
const DIFFUSE_SH = [0.640997, 0.540961, 0.447641, -0.010888, -0.211384, 0.308576, -0.019135, -0.10906, 0.006165];
function diffuseProbe() {
  if (DEBUG && params.has('rebuildProbe')) return buildDiffuseProbe();
  const sh = new THREE.SphericalHarmonics3();
  DIFFUSE_SH.forEach((v, k) => sh.coefficients[k].setScalar(v));
  return new THREE.LightProbe(sh, 0);
}
function buildDiffuseProbe() {
  const disks = HERO.diffuseLights.map((l) => makeDisk(l.loc, blenderEulerDir(l.rot), l.size, l.power));
  const sh = new THREE.SphericalHarmonics3();
  const basis = new Array(9).fill(0);
  const W = 256, H = 128, SS = 3, n = new THREE.Vector3();
  const acc = new Array(9).fill(0);
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const th = ((j + 0.5) / H - 0.5) * Math.PI;
      const dOmega = Math.cos(th) * (Math.PI / H) * (2 * Math.PI / W);
      let L = 0;
      for (let a = 0; a < SS; a++) for (let b = 0; b < SS; b++) {
        L += diskRadiance(texelDir((i + (a + 0.5) / SS) / W, (j + (b + 0.5) / SS) / H), disks);
      }
      L /= SS * SS;
      if (!L) continue;
      const d = texelDir((i + 0.5) / W, (j + 0.5) / H);
      n.set(d.x, d.z, -d.y);
      THREE.SphericalHarmonics3.getBasisAt(n, basis);
      for (let k = 0; k < 9; k++) acc[k] += L * basis[k] * dOmega;
    }
  }
  for (let k = 0; k < 9; k++) sh.coefficients[k].setScalar(acc[k]);
  return new THREE.LightProbe(sh, 0);
}

// The rim light (LGT_Rim_App, a 4 unit disk, visible to diffuse and glossy rays) as an analytic
// disk light: Lambert diffuse plus GGX specular at Karis' representative point with his energy
// normalisation, so it keeps its round highlight on the gloss shell and lights rough surfaces at
// grazing angles the way Cycles does (an environment map alone cannot).
const RIM_U = {
  uRimPos: { value: new THREE.Vector3() }, uRimDir: { value: new THREE.Vector3() },
  uRimL: { value: 0 }, uRimR: { value: 0 },
};
function updateRim() {
  camera.updateMatrixWorld();
  const loc = b2t(HERO.rim.loc);
  RIM_U.uRimPos.value.copy(loc).applyMatrix4(camera.matrixWorldInverse);
  RIM_U.uRimDir.value.copy(b2t(HERO.target)).sub(loc).normalize().transformDirection(camera.matrixWorldInverse);
  const r = HERO.rim.size / 2;
  RIM_U.uRimR.value = r;
  RIM_U.uRimL.value = HERO.rim.power / (4 * Math.PI * r * r);   // Cycles: L = P / (4A)
}
// Specular anti-aliasing (Tokuyoshi and Kaplanyan): widen the GGX lobe by the screen-space normal
// variance. Cycles averages many samples per pixel; without this the case lid's fine surface
// undulation and the shell's hairline shimmer as the earbuds turn.
const SPEC_AA = /* glsl */`
{
  vec3 ndx = dFdx(normal), ndy = dFdy(normal);
  float k = min(0.5 * (dot(ndx, ndx) + dot(ndy, ndy)), 0.18);
  material.roughness = min(pow(pow2(pow2(material.roughness)) + k, 0.25), 1.0);
  #ifdef USE_CLEARCOAT
  material.clearcoatRoughness = min(pow(pow2(pow2(material.clearcoatRoughness)) + k, 0.25), 1.0);
  #endif
}
`;
// Baked ambient occlusion (vertex colours from Cycles, see export_glb.py), applied the way three.js
// applies an aoMap, and to the rim light as a stand-in for its shadow.
const AO_GLSL = /* glsl */`
{
  float ao = vAO;
  reflectedLight.indirectDiffuse *= ao;
  reflectedLight.directDiffuse *= ao;
  reflectedLight.directSpecular *= ao;
  reflectedLight.indirectSpecular *= computeSpecularOcclusion(saturate(dot(geometryNormal, geometryViewDir)), ao, material.roughness);
  #ifdef USE_CLEARCOAT
  clearcoatSpecularIndirect *= ao;
  clearcoatSpecularDirect *= ao;
  #endif
  #ifdef USE_SHEEN
  sheenSpecularIndirect *= ao;
  #endif
}
`;
const RIM_PARS = /* glsl */`
uniform vec3 uRimPos, uRimDir;
uniform float uRimL, uRimR;
`;
const RIM_GLSL = /* glsl */`
{
  vec3 Lv = uRimPos - geometryPosition;
  float d2 = dot(Lv, Lv), d = sqrt(d2);
  vec3 Lc = Lv / d;
  float E = PI * uRimL * uRimR * uRimR / (uRimR * uRimR + d2) * saturate(dot(-Lc, uRimDir));
  reflectedLight.directDiffuse += E * saturate(dot(geometryNormal, Lc)) * BRDF_Lambert(material.diffuseColor);
  vec3 Rv = reflect(-geometryViewDir, geometryNormal);
  vec3 c2r = dot(Lv, Rv) * Rv - Lv;
  vec3 Lp = normalize(Lv + c2r * saturate(uRimR / max(length(c2r), 1e-4)));
  float a = pow2(material.roughness);
  float k = pow2(a / saturate(a + uRimR / (2.0 * d)));
  reflectedLight.directSpecular += E * k * saturate(dot(geometryNormal, Lp)) * BRDF_GGX(Lp, geometryViewDir, geometryNormal, material);
  #ifdef USE_CLEARCOAT
  vec3 Rc = reflect(-geometryViewDir, geometryClearcoatNormal);
  vec3 c2c = dot(Lv, Rc) * Rc - Lv;
  vec3 Lq = normalize(Lv + c2c * saturate(uRimR / max(length(c2c), 1e-4)));
  float ac = pow2(material.clearcoatRoughness);
  float kc = pow2(ac / saturate(ac + uRimR / (2.0 * d)));
  clearcoatSpecularDirect += E * kc * saturate(dot(geometryClearcoatNormal, Lq)) * BRDF_GGX_Clearcoat(Lq, geometryViewDir, geometryClearcoatNormal, material);
  #endif
}
`;

// ---------------------------------------------------------------------------------------------
// Materials: MeshPhysicalMaterial, with the Blender node maths in GLSL where the source used
// procedural shading (shell face mask and hairline, grille holes, ear tip mesh).
const lin = (a) => new THREE.Color().setRGB(a[0], a[1], a[2]);
const SHEEN_K = 0.5;   // Principled v1 sheen -> three.js sheen colour

const GLSL_PARS = /* glsl */`
varying vec3 vObjPos;
varying vec3 vObjN;
vec3 bl(vec3 v) { return vec3(v.x, -v.z, v.y); }   // glTF local (Y up) -> Blender local (Z up)
float aaStep(float edge, float x) {
  float w = max(fwidth(x), 1e-5) * 0.75;
  return smoothstep(edge - w, edge + w, x);
}
vec3 bumpNormal(vec3 pos, vec3 N, float h, float dist) {   // Cycles Bump node
  vec3 dpdx = dFdx(pos), dpdy = dFdy(pos);
  vec3 Rx = cross(dpdy, N), Ry = cross(N, dpdx);
  float det = dot(dpdx, Rx);
  vec3 g = sign(det) * (dFdx(h) * Rx + dFdy(h) * Ry);
  return normalize(abs(det) * N - dist * g);
}
`;
const ACES_PARS = /* glsl */`
uniform float uACESExposure;
vec3 whRRTAndODTFit(vec3 v) {
  vec3 a = v * (v + 0.0245786) - 0.000090537;
  vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
  return a / b;
}
vec3 whACESFilmic(vec3 color) {
  const mat3 ACESInputMat = mat3(
    vec3(0.59719, 0.07600, 0.02840),
    vec3(0.35458, 0.90834, 0.13383),
    vec3(0.04823, 0.01566, 0.83777)
  );
  const mat3 ACESOutputMat = mat3(
    vec3(1.60475, -0.10208, -0.00327),
    vec3(-0.53108, 1.10813, -0.07276),
    vec3(-0.07367, -0.00605, 1.07602)
  );
  color *= uACESExposure / 0.6;
  color = ACESInputMat * color;
  color = whRRTAndODTFit(color);
  color = ACESOutputMat * color;
  return clamp(color, 0.0, 1.0);
}
`;
function patchVertex(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vObjPos;\nvarying vec3 vObjN;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObjPos = position;\nvObjN = normal;');
}
function patched(mat, key, uniforms = {}, frag = { after: {} }, opts = {}) {
  const useVertex = opts.vertex !== false;
  const useRim = opts.rim !== false;
  const useAces = !!opts.aces;
  const isBasic = !!opts.basic;
  const prevCompile = mat.onBeforeCompile && mat.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile
    ? mat.onBeforeCompile : null;
  const hasCustomKey = mat.customProgramCacheKey && mat.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey;
  const prevKey = hasCustomKey ? (mat.customProgramCacheKey() || '') : '';
  if (uniforms && Object.keys(uniforms).length) {
    mat.userData.uniforms = mat.userData.uniforms ? { ...mat.userData.uniforms, ...uniforms } : uniforms;
  }
  mat.customProgramCacheKey = () => (prevKey ? `${prevKey}|${key}` : key);
  mat.onBeforeCompile = (shader, shaderRenderer) => {
    if (prevCompile) prevCompile.call(mat, shader, shaderRenderer);
    if (uniforms) Object.assign(shader.uniforms, uniforms);
    if (useRim) Object.assign(shader.uniforms, RIM_U);
    if (useAces) shader.uniforms.uACESExposure = ACES_U.uACESExposure;
    if (useVertex) patchVertex(shader);
    const ao = useVertex && !!mat.userData.ao;
    if (ao) {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aOcc;\nvarying float vAO;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAO = 1.0 - aOcc;');
    }
    const extraPars = (useVertex ? GLSL_PARS : '') + (useRim ? RIM_PARS : '') + (useAces ? ACES_PARS : '') + (ao ? 'varying float vAO;\n' : '') + (frag.pars || '');
    let fs = shader.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + extraPars);
    const after = { ...(frag.after || {}) };
    if (ao) after.aomap_fragment = (after.aomap_fragment || '') + AO_GLSL;
    if (!isBasic) after.lights_physical_fragment = (after.lights_physical_fragment || '') + SPEC_AA;
    if (useRim) after.lights_fragment_maps = (after.lights_fragment_maps || '') + RIM_GLSL;
    for (const [chunk, code] of Object.entries(after)) {
      fs = fs.replace(`#include <${chunk}>`, `#include <${chunk}>\n${code}`);
    }
    // With AgX enabled the renderer's built-in tonemapping_fragment performs the final rolloff;
    // only fall back to the custom ACES curve when running a renderer without AgX.
    if (useAces && mat.toneMapped !== false && !USE_AGX_TONEMAPPING) {
      fs = fs.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = whACESFilmic(gl_FragColor.rgb);');
    }
    shader.fragmentShader = fs;
  };
  return mat;
}

let MATS = null;
let xm5Enhancer = null;
let finish = Object.fromEntries(COLOR_KEYS.map((k) => [k, FINISHES.black[k].slice()]));
function ensureXm5Enhancer() {
  if (!xm5Enhancer) {
    xm5Enhancer = createXm5V2Enhancer({ THREE, patched });
    MATS = xm5Enhancer.MATERIALS;
    xm5Enhancer.setColorTarget(state.device === 'xm5' ? state.color : 'black');
    xm5Enhancer.applyFinish(finish, state.device === 'xm5' ? state.color : 'black');
  }
  return xm5Enhancer;
}
function applyFinish(f, colorName) {
  if (xm5Enhancer) xm5Enhancer.applyFinish(f, colorName);
}

// ---------------------------------------------------------------------------------------------
// Models
// Devices besides the WF-1000XM5, each modelled in code in its own module and lit by this same scene
// and shaders. A module's create(ctx) returns { buds: { root }, kase: { root }, FINISHES, KEYS,
// finishCopy, applyFinish, applyPose(state, active), ready, warm }; 'buds' is the hero model (earbuds,
// or headphones) and 'kase' the case. Adding a model is a module plus one line here.
const DEVICES = {
  c710n: { url: './c710n.js', create: 'createC710N', colors: ['black', 'white', 'pink', 'blue'] },
  wf1000xm4: { url: './wf1000xm4.js', create: 'createWF1000XM4', colors: ['black', 'silver'] },
  wf1000xm6: { url: './wf1000xm6.js', create: 'createWF1000XM6', colors: ['black', 'silver'] },
  wh1000xm4: { url: './wh1000xm4.js', create: 'createWH1000XM4', colors: ['black', 'silver', 'blue', 'white'] },
  wh1000xm4c: { url: './wh1000xm4c.js', create: 'createWH1000XM4C', colors: ['black', 'silver', 'lavender'] },
  wh1000xm5: { url: './wh1000xm5.js', create: 'createWH1000XM5', colors: ['black', 'silver', 'blue', 'pink'] },
  wh1000xm6: { url: './wh1000xm6.js', create: 'createWH1000XM6', colors: ['black', 'silver', 'blue', 'pink'] },
  linkbuds_s: { url: './linkbuds_s.js', create: 'createLinkBudsS', colors: ['black', 'white', 'ecru', 'blue', 'violet'] },
  linkbuds_clip: { url: './linkbuds_clip.js', create: 'createLinkBudsClip', colors: ['black', 'green', 'greige', 'lavender'] },
  wf_c510: { url: './wf_c510.js', create: 'createWFC510', colors: ['black', 'white', 'blue', 'yellow'] },
  wf_c700n: { url: './wf_c700n.js', create: 'createWFC700N', colors: ['black', 'white', 'lavender', 'sage'] },
  wf_l900: { url: './wf_l900.js', create: 'createWFL900', colors: ['gray', 'white'] },
  wh_ult900n: { url: './wh_ult900n.js', create: 'createWHULT900N', colors: ['black', 'off_white', 'forest_gray'] },
  wh_ch720n: { url: './wh_ch720n.js', create: 'createWHCH720N', colors: ['black', 'white', 'blue', 'pink'] },
  wh_h910n: { url: './wh_h910n.js', create: 'createWHH910N', colors: ['black', 'red', 'blue', 'green', 'orange'] },
  wi_1000xm2: { url: './wi_1000xm2.js', create: 'createWI1000XM2', colors: ['black', 'silver'] },
};
const rawCaseProgress = params.get('caseProgress');
const hasCaseProgressParam = rawCaseProgress !== null && rawCaseProgress !== '';
const initDevice = DEVICES[params.get('device')] ? params.get('device') : 'xm5';
const initLid = clamp01(parseFloat(params.get('lid') || '0') || 0);
const initModelParam = params.get('model') === 'case' ? 'case' : 'buds';
const initCaseProgress = hasCaseProgressParam
  ? clamp01(parseFloat(rawCaseProgress) || 0)
  : (initModelParam === 'case' ? (initLid > 0 ? 0 : 1) : 0);
let legacyLidMode = !hasCaseProgressParam && initModelParam === 'case' && initLid > 0;
let deviceFading = false;
let modelFading = false;

const state = {
  color: FINISHES[params.get('color')] ? params.get('color') : 'black',
  model: hasCaseProgressParam ? (initCaseProgress > 0.0005 ? 'case' : 'buds') : initModelParam,
  angle: 0,
  lid: hasCaseProgressParam ? 0 : initLid,
  caseProgress: initCaseProgress,
  ready: false,
  device: initDevice,
};
// a device's colour from the URL is checked against its finishes
if (state.device !== 'xm5') state.color = DEVICES[state.device].colors.includes(params.get('color')) ? params.get('color') : DEVICES[state.device].colors[0];
const CASE_REST_MAT = blenderMatrixToThree(CASE_REST);
const buds = { root: new THREE.Group(), pivotL: null, pivotR: null, pivotParent: null, restL: null, restR: null, sourceInv: {}, loaded: false };
const kase = { root: new THREE.Group(), spin: new THREE.Group(), lid: null, anchors: [], loaded: false };
buds.root.name = 'buds'; kase.root.name = 'case';
kase.root.matrixAutoUpdate = false;
kase.root.matrix.copy(CASE_REST_MAT);
kase.root.add(kase.spin);
scene.add(buds.root, kase.root);

const _vUp = new THREE.Vector3(0, 1, 0);
const _p0 = new THREE.Vector3();
const _p1 = new THREE.Vector3();
const _s0 = new THREE.Vector3();
const _s1 = new THREE.Vector3();
const _q0 = new THREE.Quaternion();
const _q1 = new THREE.Quaternion();
const _m0 = new THREE.Matrix4();
const _mParentInv = new THREE.Matrix4();
const _mDrop = new THREE.Matrix4();
const _mDropScale = new THREE.Matrix4();

const draco = new DRACOLoader().setDecoderPath('./lib/draco/').setDecoderConfig({ type: 'wasm' }).setWorkerLimit(1);
const loader = new GLTFLoader().setDRACOLoader(draco);
const loadGltf = (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej));

function useOurMaterials(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    let name = o.material && o.material.name;
    if (name === 'MAT_Bud_Badge' && o.name.endsWith('_R')) name = 'MAT_Bud_BadgeR';
    const m = MATS[name];
    if (m) { o.material.dispose(); o.material = m; }
    const col = o.geometry.getAttribute('color');
    if (col && !o.geometry.getAttribute('aOcc')) {
      // baked occlusion arrives as COLOR_0; derive aOcc while preserving COLOR_0 cleanly
      const occ = new Float32Array(col.count);
      for (let i = 0; i < col.count; i++) occ[i] = 1 - col.getX(i);
      o.geometry.setAttribute('aOcc', new THREE.BufferAttribute(occ, 1));
    }
  });
}
function wrapPivot(node) {
  // spin about the bud's own vertical axis (world up through its origin), like the turntable
  const pivot = new THREE.Group();
  pivot.position.copy(node.position);
  node.parent.add(pivot);
  node.position.set(0, 0, 0);
  pivot.add(node);
  return pivot;
}
let budsPromise = null, casePromise = null;
function loadBuds() {
  budsPromise = budsPromise || loadGltf('./buds.glb').then((g) => {
    const enh = ensureXm5Enhancer();
    useOurMaterials(g.scene);
    enh.enhanceBuds(g.scene);
    buds.root.add(g.scene);
    buds.source = { L: g.scene.getObjectByName('EMPTY_BudL'), R: g.scene.getObjectByName('EMPTY_BudR') };
    buds.restL = { pos: buds.source.L.position.clone() };
    buds.restR = { pos: buds.source.R.position.clone() };
    buds.source.L.updateMatrix();
    buds.source.R.updateMatrix();
    buds.sourceInv = {
      L: buds.source.L.matrix.clone().setPosition(0, 0, 0).invert(),
      R: buds.source.R.matrix.clone().setPosition(0, 0, 0).invert(),
    };
    buds.pivotL = wrapPivot(buds.source.L);
    buds.pivotR = wrapPivot(buds.source.R);
    buds.pivotParent = buds.pivotL.parent;
    buds.loaded = true;
  });
  return budsPromise;
}
function loadCase() {
  casePromise = casePromise || Promise.all([loadGltf(DEBUG && params.get('caseUrl') ? params.get('caseUrl') : './case.glb'), loadBuds()]).then(([g]) => {
    const enh = ensureXm5Enhancer();
    useOurMaterials(g.scene);
    // Keep case root axis-aligned when enhanceCase measures SM_Case_USB bounds.
    g.scene.updateMatrixWorld(true);
    enh.enhanceCase(g.scene);
    kase.spin.add(g.scene);
    kase.lid = g.scene.getObjectByName('EMPTY_Lid');
    for (const side of ['L', 'R']) {
      // the earbuds sit in the case in the app-hero pose with the approved shell (shared materials)
      const anchor = g.scene.getObjectByName('EMPTY_Bud' + side);
      for (const child of buds.source[side].children) anchor.add(child.clone());
      kase.anchors.push({ side, node: anchor, y: anchor.position.y });
    }
    kase.loaded = true;
  });
  return casePromise;
}

// Neutral daylight V2 studio light rig driven by syncDeviceLighting(dev, color).
// Zero shadow maps keep mobile WebView frame times fast and alpha backgrounds spotless.
const studioLights = {
  hemi: new THREE.HemisphereLight(0xfcfbf9, 0x8a8884, 0),
  ambient: new THREE.AmbientLight(0xf9f8f6, 0),
  key: new THREE.DirectionalLight(0xfffdf9, 0),
  fill: new THREE.DirectionalLight(0xf9f8f6, 0),
  sideFill: new THREE.DirectionalLight(0xf9f8f6, 0),
  lowBounce: new THREE.DirectionalLight(0xf6f6f4, 0),
  rearFill: new THREE.DirectionalLight(0xf7f6f4, 0),
  rim: new THREE.DirectionalLight(0xfdfcfb, 0),
};
const LIGHTING_KEYS = ['exposure', 'env', 'hemi', 'ambient', 'key', 'fill', 'sideFill', 'lowBounce', 'rearFill', 'rim', 'probe'];
const DEVICE_LIGHTING = {
  xm5: {
    envProfile: 'xm5',
    colors: { key: 0xfffdf9, fill: 0xf9f8f6, sideFill: 0xf9f8f6, lowBounce: 0xf6f6f4, rearFill: 0xf7f6f4, rim: 0xfdfcfb },
    dirs: { key: [110, 320, 145], fill: [-220, 120, 190], sideFill: [300, 120, 100], lowBounce: [0, -160, 240], rearFill: [-130, 85, -240], rim: [-80, 190, -240] },
    finishes: {
      black: { hemi: 0, ambient: 0, sideFill: 0.20, probe: 0, exposure: 1.05, env: 1.0, key: 0.70, fill: 0.35, lowBounce: 0.25, rearFill: 0.32, rim: 0.60 },
      silver: { hemi: 0, ambient: 0, sideFill: 0.45, probe: 0, exposure: 1.05, env: 0.78, key: 2.15, fill: 0.85, lowBounce: 0.65, rearFill: 0.70, rim: 1.85 },
      pink: { hemi: 0, ambient: 0, sideFill: 0.45, probe: 0, exposure: 1.04, env: 0.80, key: 2.18, fill: 0.85, lowBounce: 0.65, rearFill: 0.70, rim: 1.85 },
    },
  },
  wf1000xm6: {
    envProfile: 'wf6',
    colors: { key: 0xfdfcfb, fill: 0xf9f8f6, sideFill: 0xf9f8f6, lowBounce: 0xf6f6f4, rearFill: 0xf7f6f4, rim: 0xffffff },
    dirs: { key: [110, 320, 145], fill: [-220, 120, 190], sideFill: [300, 120, 100], lowBounce: [0, -160, 240], rearFill: [-130, 85, -240], rim: [-80, 190, -240] },
    finishes: {
      black: { exposure: 1.04, env: 1.0, hemi: 0, ambient: 0, key: 0.68, fill: 0.34, sideFill: 0.20, lowBounce: 0.24, rearFill: 0.30, rim: 0.58, probe: 0 },
      silver: { exposure: 0.97, env: 0.78, hemi: 0, ambient: 0, key: 1.95, fill: 0.85, sideFill: 0.35, lowBounce: 0.65, rearFill: 0.70, rim: 1.85, probe: 0 },
    },
  },
  wf1000xm4: {
    envProfile: 'xm4',
    colors: { key: 0xfffdf9, fill: 0xf9f8f6, sideFill: 0xf9f8f6, lowBounce: 0xf6f6f4, rearFill: 0xf7f6f4, rim: 0xfdfcfb },
    dirs: { key: [110, 320, 145], fill: [-220, 120, 190], sideFill: [300, 120, 100], lowBounce: [0, -160, 240], rearFill: [-130, 85, -240], rim: [-80, 190, -240] },
    finishes: {
      black: { exposure: 1.05, env: 1.0, hemi: 0, ambient: 0.0, key: 0.68, fill: 0.34, sideFill: 0.20, lowBounce: 0.24, rearFill: 0.30, rim: 0.55, probe: 0 },
      silver: { exposure: 1.04, env: 0.86, hemi: 0, ambient: 0.02, key: 1.85, fill: 0.80, sideFill: 0.55, lowBounce: 0.60, rearFill: 0.70, rim: 1.10, probe: 0 },
    },
  },
  c710n: {
    envProfile: 'c710n',
    colors: { key: 0xfffefd, fill: 0xfafafa, sideFill: 0xfafafa, lowBounce: 0xf6f6f5, rearFill: 0xf8f8f7, rim: 0xffffff },
    dirs: { key: [110, 315, 145], fill: [-220, 120, 190], sideFill: [300, 120, 100], lowBounce: [0, -160, 240], rearFill: [-130, 85, -240], rim: [-80, 190, -240] },
    dirsByFinish: {
      // Shift specular highlights slightly right on Glass Blue so reflections clear S in SONY cleanly.
      blue: { key: [215, 315, 105], rim: [240, 165, -240] },
    },
    finishes: {
      black: { exposure: 1.05, env: 1.0, hemi: 0, ambient: 0, key: 0.68, fill: 0.34, sideFill: 0.22, lowBounce: 0.24, rearFill: 0.30, rim: 0.55, probe: 0 },
      white: { exposure: 0.98, env: 0.82, hemi: 0, ambient: 0, key: 1.75, fill: 0.75, sideFill: 0.70, lowBounce: 0.55, rearFill: 0.65, rim: 1.00, probe: 0 },
      pink: { exposure: 0.98, env: 0.84, hemi: 0, ambient: 0, key: 1.76, fill: 0.75, sideFill: 0.72, lowBounce: 0.55, rearFill: 0.66, rim: 1.02, probe: 0 },
      blue: { exposure: 1.06, env: 0.88, hemi: 0, ambient: 0, key: 1.85, fill: 0.80, sideFill: 0.85, lowBounce: 0.62, rearFill: 0.72, rim: 1.25, probe: 0 },
    },
  },
  wh1000xm6: {
    envProfile: 'wh',
    colors: { key: 0xfffdf9, fill: 0xf9f8f6, sideFill: 0xf9f8f6, lowBounce: 0xf6f6f4, rearFill: 0xf7f6f4, rim: 0xfdfcfb },
    dirs: { key: [220, 480, 260], fill: [-340, 200, 280], sideFill: [420, 150, 120], lowBounce: [0, -240, 340], rearFill: [-220, 160, -380], rim: [-140, 320, -380] },
    finishes: {
      black: { exposure: 1.05, env: 1.0, hemi: 0, ambient: 0, key: 0.60, fill: 0.32, sideFill: 0.22, lowBounce: 0.26, rearFill: 0.32, rim: 0.50, probe: 0 },
      silver: { exposure: 0.98, env: 0.80, hemi: 0, ambient: 0, key: 1.50, fill: 1.42, sideFill: 1.00, lowBounce: 1.30, rearFill: 1.42, rim: 0.90, probe: 0 },
      blue: { exposure: 1.05, env: 0.72, hemi: 0, ambient: 0, key: 1.82, fill: 1.68, sideFill: 1.05, lowBounce: 1.65, rearFill: 1.80, rim: 1.05, probe: 0 },
      pink: { exposure: 0.98, env: 0.82, hemi: 0, ambient: 0, key: 1.50, fill: 1.42, sideFill: 0.98, lowBounce: 1.30, rearFill: 1.48, rim: 0.92, probe: 0 },
    },
  },
  wh1000xm5: {
    envProfile: 'wh5',
    colors: { key: 0xfffaf2, fill: 0xfbf8f2, sideFill: 0xfaf8f4, lowBounce: 0xf8f5f0, rearFill: 0xf9f6f0, rim: 0xfdfcfb },
    dirs: { key: [3.4, 7.2, 4.2], fill: [-5.0, 2.8, 4.2], sideFill: [6.0, 2.2, 1.4], lowBounce: [0, -3.5, 5.2], rearFill: [-3.0, 2.4, -5.8], rim: [-2.0, 4.8, -5.6] },
    finishes: {
      black: { exposure: 1.04, env: 1.0, hemi: 0, ambient: 0, key: 0.60, fill: 0.32, sideFill: 0.22, lowBounce: 0.26, rearFill: 0.32, rim: 0.50, probe: 0 },
      silver: { exposure: 0.97, env: 0.80, hemi: 0, ambient: 0, key: 1.45, fill: 1.40, sideFill: 1.00, lowBounce: 1.28, rearFill: 1.38, rim: 0.86, probe: 0 },
      blue: { exposure: 1.04, env: 0.74, hemi: 0, ambient: 0, key: 1.80, fill: 1.65, sideFill: 1.05, lowBounce: 1.58, rearFill: 1.75, rim: 1.00, probe: 0 },
      pink: { exposure: 0.96, env: 0.80, hemi: 0, ambient: 0, key: 1.45, fill: 1.42, sideFill: 1.00, lowBounce: 1.32, rearFill: 1.85, rim: 0.95, probe: 0 },
    },
  },
  wh1000xm4: {
    envProfile: 'wh',
    colors: { key: 0xfffdf9, fill: 0xf9f8f6, sideFill: 0xf9f8f6, lowBounce: 0xf6f6f4, rearFill: 0xf7f6f4, rim: 0xfdfcfb },
    dirs: { key: [2.4, 5.6, 3.2], fill: [-4.2, 2.4, 3.4], sideFill: [4.8, 1.8, 1.0], lowBounce: [0, -2.5, 4.2], rearFill: [-2.4, 1.8, -4.6], rim: [-1.6, 3.6, -4.4] },
    finishes: {
      black: { exposure: 1.05, env: 1.0, hemi: 0, ambient: 0, key: 0.62, fill: 0.34, sideFill: 0.24, lowBounce: 0.28, rearFill: 0.34, rim: 0.52, probe: 0 },
      silver: { exposure: 1.00, env: 0.80, hemi: 0, ambient: 0, key: 1.50, fill: 1.55, sideFill: 0.90, lowBounce: 1.35, rearFill: 1.55, rim: 0.95, probe: 0 },
      blue: { exposure: 1.06, env: 0.74, hemi: 0, ambient: 0, key: 1.88, fill: 1.78, sideFill: 1.05, lowBounce: 1.68, rearFill: 1.82, rim: 1.02, probe: 0 },
      white: { exposure: 0.97, env: 0.82, hemi: 0, ambient: 0, key: 1.38, fill: 1.42, sideFill: 0.82, lowBounce: 1.28, rearFill: 1.42, rim: 0.90, probe: 0 },
    },
  },
  wh1000xm4c: {
    envProfile: 'wh',
    colors: { key: 0xfffdf9, fill: 0xf9f8f6, sideFill: 0xf9f8f6, lowBounce: 0xf6f6f4, rearFill: 0xf7f6f4, rim: 0xfdfcfb },
    dirs: { key: [2.4, 5.6, 3.2], fill: [-4.2, 2.4, 3.4], sideFill: [4.8, 1.8, 1.0], lowBounce: [0, -2.5, 4.2], rearFill: [-2.4, 1.8, -4.6], rim: [-1.6, 3.6, -4.4] },
    finishes: {
      black: { exposure: 1.08, env: 1.05, hemi: 0, ambient: 0, key: 0.92, fill: 0.58, sideFill: 0.42, lowBounce: 0.46, rearFill: 0.52, rim: 0.78, probe: 0 },
      silver: { exposure: 1.02, env: 0.86, hemi: 0, ambient: 0, key: 1.62, fill: 1.48, sideFill: 0.95, lowBounce: 1.28, rearFill: 1.42, rim: 1.05, probe: 0 },
      lavender: { exposure: 1.02, env: 0.86, hemi: 0, ambient: 0, key: 1.60, fill: 1.44, sideFill: 0.94, lowBounce: 1.24, rearFill: 1.38, rim: 1.02, probe: 0 },
    },
  },
  linkbuds_s: {
    envProfile: 'xm5',
    colors: { key: 0xfffefb, fill: 0xf9f9f8, sideFill: 0xf9f9f8, lowBounce: 0xf5f5f4, rearFill: 0xf8f8f7, rim: 0xffffff },
    dirs: { key: [-180, 290, 220], fill: [240, 110, 170], sideFill: [290, 90, 60], lowBounce: [0, -170, 220], rearFill: [-120, 95, -240], rim: [60, 210, -250] },
    finishes: {
      black: { exposure: 1.06, env: 0.96, hemi: 0, ambient: 0, key: 1.48, fill: 0.56, sideFill: 0.32, lowBounce: 0.30, rearFill: 0.42, rim: 0.96, probe: 0 },
      white: { exposure: 0.97, env: 0.76, hemi: 0, ambient: 0, key: 1.72, fill: 0.66, sideFill: 0.42, lowBounce: 0.44, rearFill: 0.54, rim: 1.05, probe: 0 },
      ecru: { exposure: 0.99, env: 0.78, hemi: 0, ambient: 0, key: 1.72, fill: 0.68, sideFill: 0.44, lowBounce: 0.46, rearFill: 0.56, rim: 1.05, probe: 0 },
      blue: { exposure: 1.02, env: 0.84, hemi: 0, ambient: 0, key: 1.76, fill: 0.70, sideFill: 0.46, lowBounce: 0.48, rearFill: 0.58, rim: 1.12, probe: 0 },
      violet: { exposure: 1.02, env: 0.84, hemi: 0, ambient: 0, key: 1.76, fill: 0.70, sideFill: 0.46, lowBounce: 0.48, rearFill: 0.58, rim: 1.12, probe: 0 },
    },
  },
  linkbuds_clip: {
    envProfile: 'xm5',
    colors: { key: 0xfffefb, fill: 0xf9f9f8, sideFill: 0xf9f9f8, lowBounce: 0xf5f5f4, rearFill: 0xf8f8f7, rim: 0xffffff },
    dirs: { key: [-180, 290, 220], fill: [240, 110, 170], sideFill: [290, 90, 60], lowBounce: [0, -170, 220], rearFill: [-120, 95, -240], rim: [60, 210, -250] },
    finishes: {
      black: { exposure: 1.06, env: 0.98, hemi: 0, ambient: 0, key: 1.52, fill: 0.58, sideFill: 0.34, lowBounce: 0.32, rearFill: 0.44, rim: 1.02, probe: 0 },
      green: { exposure: 1.02, env: 0.82, hemi: 0, ambient: 0, key: 1.74, fill: 0.68, sideFill: 0.46, lowBounce: 0.46, rearFill: 0.58, rim: 1.08, probe: 0 },
      greige: { exposure: 0.99, env: 0.78, hemi: 0, ambient: 0, key: 1.68, fill: 0.66, sideFill: 0.44, lowBounce: 0.44, rearFill: 0.56, rim: 1.02, probe: 0 },
      lavender: { exposure: 1.00, env: 0.80, hemi: 0, ambient: 0, key: 1.72, fill: 0.68, sideFill: 0.46, lowBounce: 0.46, rearFill: 0.56, rim: 1.06, probe: 0 },
    },
  },
  wf_c510: {
    envProfile: 'xm5',
    colors: { key: 0xfffefb, fill: 0xf9f9f8, sideFill: 0xf9f9f8, lowBounce: 0xf5f5f4, rearFill: 0xf8f8f7, rim: 0xffffff },
    dirs: { key: [-180, 290, 220], fill: [240, 110, 170], sideFill: [290, 90, 60], lowBounce: [0, -170, 220], rearFill: [-120, 95, -240], rim: [60, 210, -250] },
    finishes: {
      black: { exposure: 1.10, env: 0.94, hemi: 0, ambient: 0, key: 1.56, fill: 0.62, sideFill: 0.36, lowBounce: 0.34, rearFill: 0.46, rim: 1.04, probe: 0 },
      white: { exposure: 1.18, env: 0.92, hemi: 0, ambient: 0, key: 2.25, fill: 0.95, sideFill: 0.62, lowBounce: 0.62, rearFill: 0.72, rim: 1.18, probe: 0 },
      blue: { exposure: 1.16, env: 0.90, hemi: 0, ambient: 0, key: 2.18, fill: 0.90, sideFill: 0.58, lowBounce: 0.58, rearFill: 0.68, rim: 1.16, probe: 0 },
      yellow: { exposure: 1.16, env: 0.90, hemi: 0, ambient: 0, key: 2.20, fill: 0.92, sideFill: 0.58, lowBounce: 0.58, rearFill: 0.68, rim: 1.16, probe: 0 },
    },
  },
  wf_c700n: {
    envProfile: 'xm5',
    colors: { key: 0xfffefb, fill: 0xf9f9f8, sideFill: 0xf9f9f8, lowBounce: 0xf5f5f4, rearFill: 0xf8f8f7, rim: 0xffffff },
    dirs: { key: [-180, 290, 220], fill: [240, 110, 170], sideFill: [290, 90, 60], lowBounce: [0, -170, 220], rearFill: [-120, 95, -240], rim: [60, 210, -250] },
    finishes: {
      black: { exposure: 1.10, env: 0.94, hemi: 0, ambient: 0, key: 1.56, fill: 0.62, sideFill: 0.36, lowBounce: 0.34, rearFill: 0.46, rim: 1.04, probe: 0 },
      white: { exposure: 1.18, env: 0.92, hemi: 0, ambient: 0, key: 2.25, fill: 0.95, sideFill: 0.62, lowBounce: 0.62, rearFill: 0.72, rim: 1.18, probe: 0 },
      lavender: { exposure: 1.16, env: 0.90, hemi: 0, ambient: 0, key: 2.18, fill: 0.90, sideFill: 0.58, lowBounce: 0.58, rearFill: 0.68, rim: 1.16, probe: 0 },
      sage: { exposure: 1.16, env: 0.90, hemi: 0, ambient: 0, key: 2.18, fill: 0.90, sideFill: 0.58, lowBounce: 0.58, rearFill: 0.68, rim: 1.16, probe: 0 },
    },
  },
  wf_l900: {
    envProfile: 'xm5',
    colors: { key: 0xfffefb, fill: 0xf9f9f8, sideFill: 0xf9f9f8, lowBounce: 0xf5f5f4, rearFill: 0xf8f8f7, rim: 0xffffff },
    dirs: { key: [-180, 290, 220], fill: [240, 110, 170], sideFill: [290, 90, 60], lowBounce: [0, -170, 220], rearFill: [-120, 95, -240], rim: [60, 210, -250] },
    finishes: {
      gray: { exposure: 1.10, env: 0.96, hemi: 0, ambient: 0, key: 1.60, fill: 0.66, sideFill: 0.40, lowBounce: 0.38, rearFill: 0.50, rim: 1.08, probe: 0 },
      white: { exposure: 1.16, env: 0.90, hemi: 0, ambient: 0, key: 2.18, fill: 0.88, sideFill: 0.56, lowBounce: 0.56, rearFill: 0.66, rim: 1.14, probe: 0 },
    },
  },
  wh_ult900n: {
    envProfile: 'wh',
    colors: { key: 0xfffdf9, fill: 0xf9f8f6, sideFill: 0xf9f8f6, lowBounce: 0xf6f6f4, rearFill: 0xf7f6f4, rim: 0xfdfcfb },
    dirs: { key: [220, 480, 260], fill: [-340, 200, 280], sideFill: [420, 150, 120], lowBounce: [0, -240, 340], rearFill: [-220, 160, -380], rim: [-140, 320, -380] },
    finishes: {
      black: { exposure: 1.06, env: 0.96, hemi: 0, ambient: 0, key: 1.48, fill: 0.62, sideFill: 0.38, lowBounce: 0.36, rearFill: 0.48, rim: 0.96, probe: 0 },
      off_white: { exposure: 0.98, env: 0.78, hemi: 0, ambient: 0, key: 1.68, fill: 0.78, sideFill: 0.52, lowBounce: 0.54, rearFill: 0.62, rim: 0.98, probe: 0 },
      forest_gray: { exposure: 1.04, env: 0.88, hemi: 0, ambient: 0, key: 1.58, fill: 0.68, sideFill: 0.44, lowBounce: 0.44, rearFill: 0.54, rim: 0.98, probe: 0 },
    },
  },
  wh_ch720n: {
    envProfile: 'wh',
    colors: { key: 0xfffdf9, fill: 0xf9f8f6, sideFill: 0xf9f8f6, lowBounce: 0xf6f6f4, rearFill: 0xf7f6f4, rim: 0xfdfcfb },
    dirs: { key: [220, 480, 260], fill: [-340, 200, 280], sideFill: [420, 150, 120], lowBounce: [0, -240, 340], rearFill: [-220, 160, -380], rim: [-140, 320, -380] },
    finishes: {
      black: { exposure: 1.06, env: 0.96, hemi: 0, ambient: 0, key: 1.48, fill: 0.62, sideFill: 0.38, lowBounce: 0.36, rearFill: 0.48, rim: 0.96, probe: 0 },
      white: { exposure: 0.98, env: 0.78, hemi: 0, ambient: 0, key: 1.68, fill: 0.78, sideFill: 0.52, lowBounce: 0.54, rearFill: 0.62, rim: 0.98, probe: 0 },
      blue: { exposure: 1.04, env: 0.88, hemi: 0, ambient: 0, key: 1.58, fill: 0.68, sideFill: 0.44, lowBounce: 0.44, rearFill: 0.54, rim: 0.98, probe: 0 },
      pink: { exposure: 0.99, env: 0.80, hemi: 0, ambient: 0, key: 1.66, fill: 0.74, sideFill: 0.50, lowBounce: 0.50, rearFill: 0.60, rim: 0.98, probe: 0 },
    },
  },
  wh_h910n: {
    envProfile: 'wh',
    colors: { key: 0xfffdf9, fill: 0xf9f8f6, sideFill: 0xf9f8f6, lowBounce: 0xf6f6f4, rearFill: 0xf7f6f4, rim: 0xfdfcfb },
    dirs: { key: [220, 480, 260], fill: [-340, 200, 280], sideFill: [420, 150, 120], lowBounce: [0, -240, 340], rearFill: [-220, 160, -380], rim: [-140, 320, -380] },
    finishes: {
      black: { exposure: 1.06, env: 0.96, hemi: 0, ambient: 0, key: 1.48, fill: 0.62, sideFill: 0.38, lowBounce: 0.36, rearFill: 0.48, rim: 0.96, probe: 0 },
      red: { exposure: 1.02, env: 0.84, hemi: 0, ambient: 0, key: 1.62, fill: 0.72, sideFill: 0.46, lowBounce: 0.46, rearFill: 0.56, rim: 0.98, probe: 0 },
      blue: { exposure: 1.04, env: 0.88, hemi: 0, ambient: 0, key: 1.58, fill: 0.68, sideFill: 0.44, lowBounce: 0.44, rearFill: 0.54, rim: 0.98, probe: 0 },
      green: { exposure: 1.02, env: 0.84, hemi: 0, ambient: 0, key: 1.62, fill: 0.72, sideFill: 0.46, lowBounce: 0.46, rearFill: 0.56, rim: 0.98, probe: 0 },
      orange: { exposure: 1.00, env: 0.80, hemi: 0, ambient: 0, key: 1.64, fill: 0.72, sideFill: 0.48, lowBounce: 0.48, rearFill: 0.58, rim: 0.98, probe: 0 },
    },
  },
  wi_1000xm2: {
    envProfile: 'wh',
    colors: { key: 0xfffdf9, fill: 0xf9f8f6, sideFill: 0xf9f8f6, lowBounce: 0xf6f6f4, rearFill: 0xf7f6f4, rim: 0xfdfcfb },
    dirs: { key: [220, 480, 260], fill: [-340, 200, 280], sideFill: [420, 150, 120], lowBounce: [0, -240, 340], rearFill: [-220, 160, -380], rim: [-140, 320, -380] },
    finishes: {
      black: { exposure: 1.08, env: 0.96, hemi: 0, ambient: 0, key: 1.56, fill: 0.66, sideFill: 0.40, lowBounce: 0.38, rearFill: 0.50, rim: 1.04, probe: 0 },
      silver: { exposure: 0.99, env: 0.80, hemi: 0, ambient: 0, key: 1.70, fill: 0.78, sideFill: 0.52, lowBounce: 0.52, rearFill: 0.62, rim: 1.02, probe: 0 },
    },
  },
};

let sceneProbe = null;
let activeEnvProfile = null;
let currentLighting = { ...DEVICE_LIGHTING.xm5.finishes.black };
function lightingPresetFor(dev, color) {
  const cfg = DEVICE_LIGHTING[dev] || DEVICE_LIGHTING.xm5;
  return cfg.finishes[color] || cfg.finishes.black || Object.values(cfg.finishes)[0];
}
function applyLightingValues(vals) {
  ACES_U.uACESExposure.value = vals.exposure;
  if (USE_AGX_TONEMAPPING) renderer.toneMappingExposure = vals.exposure;
  scene.environmentIntensity = vals.env;
  studioLights.hemi.intensity = vals.hemi;
  studioLights.ambient.intensity = vals.ambient;
  studioLights.key.intensity = vals.key;
  studioLights.fill.intensity = vals.fill;
  studioLights.sideFill.intensity = vals.sideFill;
  studioLights.lowBounce.intensity = vals.lowBounce;
  studioLights.rearFill.intensity = vals.rearFill;
  studioLights.rim.intensity = vals.rim;
  if (sceneProbe) sceneProbe.intensity = vals.probe;
}
function syncDeviceLighting(dev, color = state.color) {
  const id = DEVICE_LIGHTING[dev] ? dev : 'xm5';
  const cfg = DEVICE_LIGHTING[id];
  if (activeEnvProfile !== cfg.envProfile) {
    activeEnvProfile = cfg.envProfile;
    scene.environment = sharedHdriEnv || getStudioEnv(cfg.envProfile);
  } else if (sharedHdriEnv && scene.environment !== sharedHdriEnv) {
    scene.environment = sharedHdriEnv;
  }
  const fDirs = (cfg.dirsByFinish && cfg.dirsByFinish[color]) || null;
  for (const k of ['key', 'fill', 'sideFill', 'lowBounce', 'rearFill', 'rim']) {
    studioLights[k].color.setHex(cfg.colors[k]);
    const p = (fDirs && fDirs[k]) || cfg.dirs[k];
    studioLights[k].position.set(p[0], p[1], p[2]);
  }
  currentLighting = { ...lightingPresetFor(id, color) };
  applyLightingValues(currentLighting);
}
function lerpLighting(from, to, t) {
  const out = {};
  for (const k of LIGHTING_KEYS) out[k] = from[k] + (to[k] - from[k]) * t;
  currentLighting = out;
  applyLightingValues(out);
}

const modPoseState = {
  color: 'black', model: 'buds', angle: 0, lid: 0, caseProgress: 0, ready: false, device: 'xm5',
};

function applyPose() {
  const a = rad(state.angle);

  if (canvas.style.opacity !== '1' && !deviceFading && !modelFading) {
    canvas.style.transitionDuration = '';
    canvas.style.opacity = '1';
  }

  if (state.device === 'xm5') {
    if (legacyLidMode) {
      kase.root.matrix.copy(CASE_REST_MAT);
      if (buds.pivotL && buds.restL) {
        buds.pivotL.position.copy(buds.restL.pos); buds.pivotL.quaternion.setFromAxisAngle(_vUp, a); buds.pivotL.scale.set(1, 1, 1);
        buds.pivotR.position.copy(buds.restR.pos); buds.pivotR.quaternion.setFromAxisAngle(_vUp, -a); buds.pivotR.scale.set(1, 1, 1);
      }
      kase.spin.rotation.y = a;
      if (kase.lid) {
        kase.lid.rotation.x = LID_OPEN * state.lid;
        for (const an of kase.anchors) {
          an.node.position.y = an.y + BUD_SEAT * (1 - state.lid);
          an.node.visible = state.lid > 0.01;
        }
      }
      buds.root.visible = state.model === 'buds';
      kase.root.visible = state.model === 'case';
    } else {
      const p = clamp01(state.caseProgress);
      if (p <= 0.0005) {
        state.model = 'buds';
        state.lid = 0;
        kase.root.visible = false;
        kase.root.matrix.copy(CASE_REST_MAT);
        if (buds.pivotL && buds.restL) {
          buds.pivotL.position.copy(buds.restL.pos); buds.pivotL.quaternion.setFromAxisAngle(_vUp, a); buds.pivotL.scale.set(1, 1, 1);
          buds.pivotR.position.copy(buds.restR.pos); buds.pivotR.quaternion.setFromAxisAngle(_vUp, -a); buds.pivotR.scale.set(1, 1, 1);
        }
        buds.root.visible = true;
      } else if (p >= 0.72 || !kase.loaded || !buds.loaded) {
        const lidT = smooth(clamp01((1 - p) / 0.28));
        state.model = 'case';
        state.lid = lidT;
        kase.root.matrix.copy(CASE_REST_MAT);
        kase.spin.rotation.y = a;
        if (kase.lid) {
          kase.lid.rotation.x = LID_OPEN * lidT;
          for (const an of kase.anchors) {
            an.node.position.y = an.y + BUD_SEAT * (1 - lidT);
            an.node.visible = lidT > 0.01;
          }
        }
        buds.root.visible = false;
        kase.root.visible = true;
      } else {
        // Continuous 3D unpack: open case -> earbuds lift on an arc to hero pose -> case glides below viewport.
        const liftT = smooth(clamp01((0.72 - p) / 0.58));
        const dropT = smooth(clamp01((0.58 - p) / 0.44));
        state.model = 'case';
        state.lid = 1;

        // First compute exact seated world poses at the resting (pre-drop) case so unpack starts flush from the wells.
        kase.root.matrix.copy(CASE_REST_MAT);
        kase.spin.rotation.y = a;
        if (kase.lid) kase.lid.rotation.x = LID_OPEN;
        for (const an of kase.anchors) {
          an.node.position.y = an.y;
          an.node.visible = false;
        }
        kase.root.updateMatrixWorld(true);
        buds.pivotParent.updateWorldMatrix(true, false);
        _mParentInv.copy(buds.pivotParent.matrixWorld).invert();

        const arcY = Math.sin(Math.PI * liftT) * 1.15;
        const arcZ = Math.sin(Math.PI * liftT) * 0.45;
        for (const an of kase.anchors) {
          const side = an.side;
          const pivot = side === 'L' ? buds.pivotL : buds.pivotR;
          const rest = side === 'L' ? buds.restL : buds.restR;
          const spinAng = side === 'L' ? a : -a;
          _m0.copy(an.node.matrixWorld).multiply(buds.sourceInv[side]).premultiply(_mParentInv);
          _m0.decompose(_p0, _q0, _s0);
          _p1.copy(rest.pos);
          _q1.setFromAxisAngle(_vUp, spinAng);
          _s1.set(1, 1, 1);
          pivot.position.lerpVectors(_p0, _p1, liftT);
          pivot.position.y += arcY;
          pivot.position.z += arcZ;
          pivot.quaternion.slerpQuaternions(_q0, _q1, liftT);
          pivot.scale.lerpVectors(_s0, _s1, liftT);
        }

        // Now glide and gently shrink the case downward below the frame.
        const sDrop = 1 - 0.35 * dropT;
        _mDropScale.makeScale(sDrop, sDrop, sDrop);
        _mDrop.makeTranslation(0, -5.2 * dropT, 0).multiply(CASE_REST_MAT).multiply(_mDropScale);
        kase.root.matrix.copy(_mDrop);
        kase.root.visible = dropT < 0.995;
        buds.root.visible = true;
      }
    }
  } else {
    buds.root.visible = false;
    kase.root.visible = false;
    if (!legacyLidMode) {
      const p = clamp01(state.caseProgress);
      state.model = p > 0.0005 ? 'case' : 'buds';
      state.lid = 0;
    }
  }

  for (const id in mods) {
    const slot = mods[id];
    if (!slot || !slot.m) continue;
    const m = slot.m;
    const useNativeCase = !!(m.handlesCaseProgress && !legacyLidMode);
    modPoseState.color = state.color;
    modPoseState.angle = state.angle;
    modPoseState.ready = state.ready;
    modPoseState.device = state.device;
    modPoseState.model = state.model;
    modPoseState.lid = state.lid;
    modPoseState.caseProgress = useNativeCase ? state.caseProgress : undefined;
    m.applyPose(modPoseState, state.device === id);
  }
}

// ---------------------------------------------------------------------------------------------
// Render on demand: the loop runs only while something moves.
let raf = 0;
const anims = new Set();
const postRenderHooks = [];
function requestRender() { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); }
function frame(now) {
  raf = 0;
  for (const a of [...anims]) if (a(now) === false) anims.delete(a);
  applyPose();
  renderer.render(scene, camera);
  if (postRenderHooks.length) {
    const hooks = postRenderHooks.splice(0, postRenderHooks.length);
    for (const fn of hooks) fn();
  }
  if (DEBUG) api.frames = (api.frames || 0) + 1;
  if (anims.size) requestRender();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    clearTimeout(settleTimer);
  } else {
    requestRender();
  }
});

// Animation clocks start on the first requestAnimationFrame callback (so the first frame is always
// t = 0, never jumping by how long WebView took to paint) and advance by clamped frame deltas so a
// GC/WebView hiccup pauses smoothly instead of teleporting the buds/case.
const MAX_ANIM_DT_MS = 33;
function makeAnimClock() { return { last: null, elapsed: 0 }; }
function tickAnimClock(clock, now) {
  const t = Number(now);
  if (clock.last === null) {
    clock.last = t;
  } else {
    const rawDt = t - clock.last;
    clock.last = t;
    if (rawDt > 0) clock.elapsed += Math.min(rawDt, MAX_ANIM_DT_MS);
  }
  return clock.elapsed;
}

// colour crossfade
let colorAnim = null;
function setColor(name, instant) {
  if (deviceTarget !== 'xm5') { setColorMod(deviceTarget, name, instant); return; }
  if (!FINISHES[name]) return;
  state.color = name;
  if (!xm5Enhancer) return;
  if (colorAnim) anims.delete(colorAnim);
  xm5Enhancer.setColorTarget(name);
  const from = Object.fromEntries(COLOR_KEYS.map((k) => [k, finish[k].slice()]));
  const to = FINISHES[name];
  const lFrom = { ...currentLighting }, lTo = lightingPresetFor('xm5', name);
  if (instant || state.device !== 'xm5') {
    finish = Object.fromEntries(COLOR_KEYS.map((k) => [k, to[k].slice()]));
    applyFinish(finish, name);
    if (state.device === 'xm5') syncDeviceLighting('xm5', name);
    requestRender(); return;
  }
  const clock = makeAnimClock(), dur = 380;
  colorAnim = (now) => {
    const t = smooth(clamp01(tickAnimClock(clock, now) / dur));
    for (const k of COLOR_KEYS) for (let i = 0; i < 3; i++) finish[k][i] = from[k][i] + (to[k][i] - from[k][i]) * t;
    applyFinish(finish, name);
    if (state.device === 'xm5') lerpLighting(lFrom, lTo, t);
    return t < 1;
  };
  anims.add(colorAnim); requestRender();
}

// lid (legacy API preserved for tools and direct lid calls)
let lidAnim = null;
function setLid(v, instant) {
  const target = clamp01(Number(v) || 0);
  legacyLidMode = true;
  cancelCaseAnim();
  if (lidAnim) anims.delete(lidAnim);
  if (instant) { state.lid = target; requestRender(); return; }
  const from = state.lid, clock = makeAnimClock(), dur = 300 + 500 * Math.abs(target - from);
  lidAnim = (now) => {
    const t = smooth(clamp01(tickAnimClock(clock, now) / dur));
    state.lid = from + (target - from) * t;
    return t < 1;
  };
  anims.add(lidAnim); requestRender();
}

// continuous pack/unpack choreography (caseProgress: 0 standalone hero, 1 closed case)
let caseAnim = null;
let pendingCaseAction = null;
function isDeviceLoaded(id, target = state.caseProgress) {
  if (id === 'xm5') return (target > 0.0005 || state.caseProgress > 0.0005) ? kase.loaded && buds.loaded : buds.loaded;
  return !!(mods[id] && mods[id].m);
}
function cancelCaseAnim() {
  if (caseAnim) { anims.delete(caseAnim); caseAnim = null; }
  pendingCaseAction = null;
}
function finishCaseTransition(target, kind) {
  state.caseProgress = target;
  state.angle = 0;
  state.model = target > 0.0005 ? 'case' : 'buds';
  if (target <= 0.0005) state.lid = 0;
  postRenderHooks.push(() => {
    if (kind === 'unpack') host('unpacked');
    else if (kind === 'pack') host('packed');
  });
}
function animateCaseTo(target, kind) {
  legacyLidMode = false;
  cancelCaseAnim();
  const dev = deviceTarget;
  if (state.device !== dev || !isDeviceLoaded(dev, target) || !gpuWarmed.has(dev)) {
    pendingCaseAction = { kind, target };
    const readyLoads = dev === 'xm5'
      ? Promise.all(target > 0.0005 || state.caseProgress > 0.0005 ? [loadBuds(), loadCase()] : [loadBuds()])
      : loadMod(dev);
    readyLoads.then(() => warmDeviceGPUAsync(dev)).then(() => {
      if (pendingCaseAction && pendingCaseAction.kind === kind && deviceTarget === dev && state.device === dev && isDeviceLoaded(dev, target)) {
        const p = pendingCaseAction; pendingCaseAction = null;
        animateCaseTo(p.target, p.kind);
      }
    }).catch(() => {});
    return;
  }
  const slot = dev !== 'xm5' ? mods[dev] : null;
  if (slot && slot.m && !slot.m.handlesCaseProgress) {
    finishCaseTransition(target, kind);
    requestRender();
    return;
  }
  const startP = state.caseProgress;
  const dist = Math.abs(target - startP);
  if (dist <= 0.0005) {
    finishCaseTransition(target, kind);
    requestRender();
    return;
  }
  stopMotion();
  const startAngle = state.angle;
  const homeAngle = Math.round(startAngle / 360) * 360;
  const dur = Math.max(200, (target < startP ? 1900 : 1600) * dist);
  const clock = makeAnimClock();
  caseAnim = (now) => {
    const u = clamp01(tickAnimClock(clock, now) / dur);
    const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    state.caseProgress = startP + (target - startP) * e;
    if (Math.abs(homeAngle - startAngle) > 0.01) {
      state.angle = startAngle + (homeAngle - startAngle) * smooth(clamp01(u * 1.4));
    }
    if (u < 1) return true;
    finishCaseTransition(target, kind);
    caseAnim = null;
    return false;
  };
  anims.add(caseAnim);
  requestRender();
}
function setCaseProgress(v, instant) {
  const target = clamp01(Number(v) || 0);
  legacyLidMode = false;
  cancelCaseAnim();
  if (instant) {
    state.caseProgress = target;
    state.model = target > 0.0005 ? 'case' : 'buds';
    state.lid = 0;
    if (deviceTarget === 'xm5' && target > 0.0005 && (!kase.loaded || !buds.loaded)) {
      Promise.all([loadCase(), loadBuds()]).then(() => requestRender());
    }
    if (centered) recenter();
    requestRender();
    return;
  }
  animateCaseTo(target, null);
}
function playUnpack() { animateCaseTo(0, 'unpack'); }
function playPack() { animateCaseTo(1, 'pack'); }

// model switch: a short fade so the swap never pops
let modelToken = 0;
function setModel(m) {
  const want = m === 'case' ? 'case' : 'buds';
  const token = ++modelToken;
  cancelCaseAnim();
  const ready = deviceTarget !== 'xm5' ? loadMod(deviceTarget) : want === 'case' ? loadCase() : loadBuds();
  ready.then(() => {
    if (token !== modelToken) return;
    if (state.model === want) {
      modelFading = false;
      canvas.style.transitionDuration = '';
      canvas.style.opacity = '1';
      if (want === 'buds') { legacyLidMode = false; state.caseProgress = 0; }
      else if (!legacyLidMode) { state.caseProgress = state.lid > 0 ? 0 : 1; }
      requestRender(); return;
    }
    modelFading = true;
    canvas.style.transitionDuration = '';
    canvas.style.opacity = '0';
    setTimeout(() => {
      if (token !== modelToken) return;
      state.model = want; state.angle = 0; stopMotion();
      if (want === 'buds') { legacyLidMode = false; state.caseProgress = 0; state.lid = 0; }
      else if (state.lid > 0) { legacyLidMode = true; }
      else { legacyLidMode = false; state.caseProgress = 1; }
      requestRender();
      requestAnimationFrame(() => {
        if (token !== modelToken) return;
        modelFading = false;
        canvas.style.opacity = '1';
      });
    }, 170);
  });
}

// ---------------------------------------------------------------------------------------------
// The other devices (DEVICES). The XM5 above is unchanged; setDevice() swaps which model is shown,
// with the same short fade as a model switch. Each device keeps its own colour.
const mods = {};   // id -> { m: the built model, promise, finish, colorAnim }
let deviceTarget = state.device;   // the device asked for last; state.device follows once it has loaded
const colorFor = Object.fromEntries(['xm5', ...Object.keys(DEVICES)].map((d) => [d, d === 'xm5' ? 'black' : DEVICES[d].colors[0]]));
colorFor[state.device] = state.color;
// compile() builds a program for every material under what it's given, shown or not. A device's start
// compiles only what is drawn (stand-in meshes sharing the geometry and materials, lit by the real
// scene), so its first frame doesn't wait for the case or the other finishes; the rest follows idle.
function compileShown(root, forceVisible = false) {
  const ws = new THREE.Scene();
  const walk = (o) => {
    if (!forceVisible && o !== root && !o.visible) return;
    if (o.isMesh && o.material) ws.add(new THREE.Mesh(o.geometry, o.material));
    for (const c of o.children) walk(c);
  };
  walk(root);
  return renderer.compileAsync(ws, camera, scene);
}
// Pre-warm every shader program and PBR texture (buds, case and lid, shown or hidden) for a whole
// device rig offscreen without blocking the main thread or mutating live visibility.
const gpuWarmed = new Set();
const gpuWarmPromises = new Map();
function collectRootTextures(roots) {
  const textures = new Set();
  const collectMaterial = (mat) => {
    if (!mat) return;
    if (Array.isArray(mat)) { for (const m of mat) collectMaterial(m); return; }
    for (const key in mat) {
      const v = mat[key];
      if (v && v.isTexture) textures.add(v);
    }
    for (const uniforms of [mat.uniforms, mat.userData && mat.userData.uniforms]) {
      if (!uniforms) continue;
      for (const key in uniforms) {
        const v = uniforms[key] && uniforms[key].value;
        if (v && v.isTexture) textures.add(v);
      }
    }
  };
  for (const root of roots) {
    if (!root) continue;
    root.traverse((o) => {
      if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material) collectMaterial(o.material);
    });
  }
  return textures;
}
async function warmRootsGPUAsync(roots, includeCaseFade = false) {
  const ws = new THREE.Scene();
  for (const root of roots) {
    if (!root) continue;
    root.traverse((o) => {
      if (o.isMesh && o.geometry && o.material) {
        ws.add(new THREE.Mesh(o.geometry, o.material));
      }
    });
  }
  for (const tex of collectRootTextures(roots)) {
    try { renderer.initTexture(tex); } catch (e) { /* ignore unsupported texture */ }
  }
  if (ws.children.length) {
    try { await renderer.compileAsync(ws, camera, scene); } catch (e) { /* rendering falls back to lazy compile */ }
    // Also pre-compile the transparent shader permutation for headphone carry cases that fade out
    // during pack/unpack (Three.js r170 switches #define OPAQUE when material.transparent flips).
    const caseRoot = includeCaseFade && roots.length > 1 ? roots[1] : null;
    if (caseRoot) {
      const wsTrans = new THREE.Scene();
      const transMats = [];
      const seenCase = new Set();
      caseRoot.traverse((o) => {
        if (!o.isMesh || !o.geometry || !o.material) return;
        const list = Array.isArray(o.material) ? o.material : [o.material];
        let hasOpaque = false;
        for (const m of list) {
          if (m && m.transparent === false) {
            hasOpaque = true;
            if (!seenCase.has(m)) { seenCase.add(m); transMats.push(m); }
          }
        }
        if (hasOpaque) wsTrans.add(new THREE.Mesh(o.geometry, o.material));
      });
      if (wsTrans.children.length && transMats.length) {
        let pTrans = null;
        for (const m of transMats) m.transparent = true;
        try {
          pTrans = renderer.compileAsync(wsTrans, camera, scene);
        } catch (e) { /* ignore */ }
        for (const m of transMats) m.transparent = false;
        if (pTrans) {
          try { await pTrans; } catch (e) { /* ignore */ }
        }
      }
    }
  }
}
function deviceRootsGPU(id) {
  if (id === 'xm5') return [buds.root, kase.root];
  const slot = mods[id];
  return slot && slot.m ? [slot.m.buds.root, slot.m.kase.root] : [];
}
function warmDeviceGPUAsync(id) {
  const fullyLoaded = id !== 'xm5' || (buds.loaded && kase.loaded);
  if (fullyLoaded && gpuWarmed.has(id)) return Promise.resolve();
  const existing = gpuWarmPromises.get(id);
  if (existing) return existing;
  const roots = deviceRootsGPU(id);
  if (!roots.length) return Promise.resolve();
  const slot = mods[id];
  const hasCaseFade = !!(slot && slot.m && (slot.m.carryCaseModel || slot.m.hasCaseFade));
  const p = warmRootsGPUAsync(roots, hasCaseFade).then(() => {
    if (id !== 'xm5' || (buds.loaded && kase.loaded)) gpuWarmed.add(id);
  }).catch(() => {}).finally(() => {
    if (gpuWarmPromises.get(id) === p) gpuWarmPromises.delete(id);
  });
  gpuWarmPromises.set(id, p);
  return p;
}
function warmDeviceGPU(id) {
  return warmDeviceGPUAsync(id);
}
// The other finishes' programs, off screen, for switching finishes by hand (tools and demo); real
// earbuds keep their own colour, so a normal start never needs them.
function modWarm(id) {
  const m = mods[id] && mods[id].m;
  if (!m || !m.warm || !m.warm.children || !m.warm.children.length) return;
  const ws = new THREE.Scene(); ws.add(m.warm);
  renderer.compileAsync(ws, camera, scene).then(() => mark('other finishes ready')).catch(() => {});
}
function buildMod(id, mod, overrides) {
  const slot = mods[id];
  gpuWarmed.delete(id);
  gpuWarmPromises.delete(id);
  if (slot.m) {
    scene.remove(slot.m.buds.root, slot.m.kase.root);
    slot.m.dispose?.();
  }
  const m = slot.m = mod[DEVICES[id].create]({
    THREE, loader, patched, lin, smooth, merge, makeFinishCopy, DEBUG, overrides, caseRest: blenderMatrixToThree(CASE_REST),
  });
  scene.add(m.buds.root, m.kase.root);
  slot.finish = m.finishCopy(colorFor[id]);
  if (typeof m.setColorTarget === 'function') m.setColorTarget(colorFor[id]);
  m.applyFinish(slot.finish);
  return m.ready;
}
function loadMod(id) {
  const slot = mods[id] || (mods[id] = { m: null, promise: null, finish: null, colorAnim: null });
  slot.promise = slot.promise || import(DEVICES[id].url).then((mod) => buildMod(id, mod));
  return slot.promise;
}
function setColorMod(id, name, instant) {
  const slot = mods[id];
  if (!DEVICES[id].colors.includes(name) && !(DEBUG && slot && slot.m && slot.m.FINISHES[name])) return;
  colorFor[id] = name;
  state.color = name;
  if (!slot || !slot.m) { loadMod(id).then(() => { if (colorFor[id] === name) setColorMod(id, name, true); }); return; }
  const m = slot.m;
  if (slot.colorAnim) anims.delete(slot.colorAnim);
  // Swap canvas textures once per finish change rather than regenerating textures per frame.
  if (typeof m.setColorTarget === 'function') m.setColorTarget(name);
  const from = m.finishCopy(null, slot.finish), to = m.FINISHES[name];
  const lFrom = { ...currentLighting }, lTo = lightingPresetFor(id, name);
  if (instant || state.device !== id) {
    slot.finish = m.finishCopy(name);
    m.applyFinish(slot.finish);
    if (state.device === id) syncDeviceLighting(id, name);
    requestRender(); return;
  }
  const clock = makeAnimClock(), dur = 380;
  slot.colorAnim = (now) => {
    const t = smooth(clamp01(tickAnimClock(clock, now) / dur));
    for (const k of m.KEYS) {
      const n = Math.min(from[k].length, to[k].length);
      for (let i = 0; i < n; i++) slot.finish[k][i] = from[k][i] + (to[k][i] - from[k][i]) * t;
    }
    m.applyFinish(slot.finish);
    if (state.device === id) lerpLighting(lFrom, lTo, t);
    return t < 1;
  };
  anims.add(slot.colorAnim); requestRender();
}
let deviceToken = 0;
// Warm a device that is likely to be shown next (the Welcome page's cycle): load its module and compile
// the shaders of what is drawn, off screen, serially when animations are idle so background shader
// compilation never stutters an active pack/unpack or spin animation. No-op once done.
const warmed = new Set();
const preloadQueue = [];
let preloadBusy = false;
function pumpPreloadQueue() {
  if (preloadBusy || !preloadQueue.length) return;
  if (anims.size > 0 || dragging) {
    setTimeout(pumpPreloadQueue, 250);
    return;
  }
  const id = preloadQueue.shift();
  preloadBusy = true;
  const job = id === 'xm5'
    ? Promise.all([loadBuds(), loadCase()]).then(() => warmDeviceGPUAsync(id))
    : loadMod(id).then(() => warmDeviceGPUAsync(id));
  job.then(() => mark('preload ' + id + ' warm')).catch(() => {}).finally(() => {
    preloadBusy = false;
    if (preloadQueue.length) setTimeout(pumpPreloadQueue, 180);
  });
}
function preload(d) {
  const id = DEVICES[d] ? d : 'xm5';
  if (warmed.has(id)) return;
  warmed.add(id);
  preloadQueue.push(id);
  pumpPreloadQueue();
}
function flushPendingCaseAction(want) {
  if (pendingCaseAction && state.device === want && isDeviceLoaded(want, pendingCaseAction.target)) {
    const p = pendingCaseAction;
    pendingCaseAction = null;
    animateCaseTo(p.target, p.kind);
  }
}
async function snapTo(d, c, progress, isCentered) {
  const want = DEVICES[d] ? d : 'xm5';
  const colorName = want === 'xm5'
    ? (FINISHES[c] ? c : 'black')
    : (DEVICES[want].colors.includes(c) ? c : DEVICES[want].colors[0]);
  const p = clamp01(Number(progress) || 0);
  const token = ++deviceToken;
  ++modelToken;
  stopMotion(); anims.clear(); cancelCaseAnim();
  if (lidAnim) { anims.delete(lidAnim); lidAnim = null; }
  deviceFading = false;
  modelFading = false;
  legacyLidMode = false;
  canvas.style.transitionDuration = '0ms';
  canvas.style.opacity = '1';

  colorFor[deviceTarget] = state.color;
  deviceTarget = want;
  colorFor[want] = colorName;

  if (want !== 'xm5') {
    await loadMod(want);
  } else if (p > 0.0005) {
    await Promise.all([loadCase(), loadBuds()]);
  } else {
    await loadBuds();
  }
  if (token !== deviceToken) return false;

  state.device = want;
  state.angle = 0;
  state.caseProgress = p;
  state.model = p > 0.0005 ? 'case' : 'buds';
  state.lid = 0;
  centered = !!isCentered;
  syncDeviceLighting(want, colorName);
  setColor(colorName, true);
  applyPose();
  if (centered) recenter(); else { shift.x = shift.y = 0; fitCamera(viewW || 1, viewH || 1); }

  if (want !== 'xm5' && mods[want] && mods[want].m) {
    const M = mods[want].m;
    await compileShown(p > 0.0005 ? M.kase.root : M.buds.root, true);
    if (p > 0.0005) await compileShown(M.buds.root, true);
  } else {
    await compileShown(p > 0.0005 ? kase.root : buds.root, true);
    if (p > 0.0005) await compileShown(buds.root, true);
  }
  if (token !== deviceToken) return false;

  applyPose();
  renderer.render(scene, camera);
  requestAnimationFrame(() => {
    if (token === deviceToken) host('snapped');
  });
  // Warm the hidden half (carry case when connected, buds when disconnected) + GPU textures right after first paint
  // so subsequent pack/unpack transitions never trigger mid-animation shader compilation.
  setTimeout(() => {
    if (token !== deviceToken) return;
    const ensure = want === 'xm5' ? Promise.all([loadBuds(), loadCase()]) : Promise.resolve();
    ensure.then(() => warmDeviceGPUAsync(want)).catch(() => {});
  }, 60);
  return true;
}

function setDevice(d, fadeMs, targetCaseProgress) {
  const want = DEVICES[d] ? d : 'xm5';
  const hasTargetP = typeof targetCaseProgress === 'number' && !Number.isNaN(targetCaseProgress);
  const targetP = hasTargetP ? clamp01(targetCaseProgress) : null;
  if (caseAnim) { anims.delete(caseAnim); caseAnim = null; }
  if (hasTargetP) pendingCaseAction = null;
  if (want !== deviceTarget) {
    colorFor[deviceTarget] = state.color;
    deviceTarget = want;
    state.color = colorFor[want];
  }
  const token = ++deviceToken;
  const fade = fadeMs > 0 ? Math.min(1000, fadeMs) : 0;   // a slower, softer fade for the Welcome page's cycle
  const ready = want !== 'xm5' ? loadMod(want) : Promise.all([loadBuds(), loadCase()]);
  ready.then(() => warmDeviceGPUAsync(want)).then(() => {
    if (token !== deviceToken) return;
    mark('setDevice ' + want + ' warm');
    if (state.device === want) {
      deviceFading = false;
      canvas.style.transitionDuration = '';
      canvas.style.opacity = '1';
      if (hasTargetP) {
        legacyLidMode = false;
        state.caseProgress = targetP;
        state.model = targetP > 0.0005 ? 'case' : 'buds';
        state.lid = 0;
      }
      syncDeviceLighting(want, state.color);
      requestRender();
      flushPendingCaseAction(want);
      return;
    }
    deviceFading = true;
    canvas.style.transitionDuration = fade ? fade + 'ms' : '';
    canvas.style.opacity = '0';
    setTimeout(() => {
      if (token !== deviceToken) return;
      state.device = want; state.angle = 0; stopMotion();
      if (hasTargetP) {
        legacyLidMode = false;
        state.caseProgress = targetP;
        state.model = targetP > 0.0005 ? 'case' : 'buds';
        state.lid = 0;
      }
      syncDeviceLighting(want, state.color);
      applyPose();
      if (centered) recenter();
      requestRender();
      requestAnimationFrame(() => {
        if (token !== deviceToken) return;
        deviceFading = false;
        canvas.style.opacity = '1';
        flushPendingCaseAction(want);
      });
    }, fade ? fade + 20 : 170);
  });
}

// ---------------------------------------------------------------------------------------------
// Spin interaction, matching SolarHero: 360 degrees per 320 dp, fling with exponential decay
// (Compose exponentialDecay, friction multiplier 2.2), then after 2.5 s idle a spring
// (damping 0.82, stiffness 60) back to the nearest whole turn, then a haptic tick.
const DEG_PER_PX = 360 / 320;
const FRICTION = 4.2 * 2.2;
let motion = null, settleTimer = 0;
function host(fn) {
  try { const h = window.SunPodsHost; if (h && typeof h[fn] === 'function') h[fn](); } catch (e) { /* no host */ }
}
function stopMotion() {
  if (motion) anims.delete(motion);
  motion = null; clearTimeout(settleTimer);
}
function fling(v0) {
  stopMotion();
  v0 = Math.max(-1440, Math.min(1440, v0));
  const a0 = state.angle, clock = makeAnimClock();
  if (Math.abs(v0) > 0.1) {
    motion = (now) => {
      const t = tickAnimClock(clock, now) / 1000;
      const v = v0 * Math.exp(-FRICTION * t);
      state.angle = a0 + (v0 / FRICTION) * (1 - Math.exp(-FRICTION * t));
      if (Math.abs(v) > 0.1) return true;
      motion = null; scheduleHome(); return false;
    };
    anims.add(motion); requestRender();
  } else scheduleHome();
}
function scheduleHome() {
  clearTimeout(settleTimer);
  settleTimer = setTimeout(() => springHome(), 2500);
}
function springHome(stiffness = 60, damping = 0.82, onDone) {
  stopMotion();
  const home = Math.round(state.angle / 360) * 360;
  const x0 = state.angle - home, clock = makeAnimClock();
  const w0 = Math.sqrt(stiffness), wd = w0 * Math.sqrt(1 - damping * damping);
  const B = (damping * w0 * x0) / wd;
  motion = (now) => {
    const t = tickAnimClock(clock, now) / 1000;
    const e = Math.exp(-damping * w0 * t);
    const x = e * (x0 * Math.cos(wd * t) + B * Math.sin(wd * t));
    state.angle = home + x;
    if (t > 0.2 && Math.abs(x) < 0.05 && e * Math.abs(x0) * w0 < 0.5) {
      state.angle = 0; motion = null;
      if (onDone) onDone(); else host('settled');
      return false;
    }
    return true;
  };
  anims.add(motion); requestRender();
}
function animateTo(target, dur, then) {
  stopMotion();
  const from = state.angle, clock = makeAnimClock();
  motion = (now) => {
    const t = clamp01(tickAnimClock(clock, now) / dur);
    state.angle = from + (target - from) * (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    if (t < 1) return true;
    motion = null; if (then) then(); return false;
  };
  anims.add(motion); requestRender();
}
function wiggle() { animateTo(-40, 700, () => springHome(90, 0.6, () => {})); }
function spin() { animateTo(state.angle + 360, 1600, () => { state.angle = 0; requestRender(); }); }

let ptr = null;
canvas.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || ptr) return;
  ptr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, t0: e.timeStamp, drag: false, moved: false, samples: [] };
});
canvas.addEventListener('pointermove', (e) => {
  if (!ptr || e.pointerId !== ptr.id) return;
  const dxTot = e.clientX - ptr.x0, dyTot = e.clientY - ptr.y0;
  if (!ptr.drag) {
    if (Math.hypot(dxTot, dyTot) > 8) ptr.moved = true;
    if (Math.abs(dxTot) > 8 && Math.abs(dxTot) > Math.abs(dyTot)) {
      ptr.drag = true; ptr.x = e.clientX;
      stopMotion();
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    } else return;
  }
  const dx = e.clientX - ptr.x; ptr.x = e.clientX;
  state.angle += dx * DEG_PER_PX;
  ptr.samples.push([e.timeStamp, e.clientX]);
  while (ptr.samples.length > 2 && e.timeStamp - ptr.samples[0][0] > 100) ptr.samples.shift();
  requestRender();
});
function endPointer(e, cancelled) {
  if (!ptr || e.pointerId !== ptr.id) return;
  const p = ptr; ptr = null;
  if (p.drag) {
    let v = 0;
    const s = p.samples;
    if (!cancelled && s.length >= 2) {
      const dt = (s[s.length - 1][0] - s[0][0]) / 1000;
      if (dt > 0) v = ((s[s.length - 1][1] - s[0][1]) / dt) * DEG_PER_PX;
    }
    fling(v);
  } else if (!cancelled && !p.moved && e.timeStamp - p.t0 < 500) {
    host('tap');
  }
}
canvas.addEventListener('pointerup', (e) => endPointer(e, false));
canvas.addEventListener('pointercancel', (e) => endPointer(e, true));
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
canvas.addEventListener('webglcontextrestored', () => requestRender());

// ---------------------------------------------------------------------------------------------
// Start
const api = {
  isReady: false,
  hdriReady: false,
  hdriError: null,
  setColor: (c, instant) => setColor(String(c), !!instant),
  setModel: (m) => setModel(String(m)),
  setLid: (v, instant) => setLid(v, !!instant),
  setCaseProgress: (v, instant) => setCaseProgress(v, !!instant),
  playUnpack: () => playUnpack(),
  playPack: () => playPack(),
  snapTo: (d, c, p, isCentered) => snapTo(String(d), String(c), p, !!isCentered),
  setDevice: (d, fadeMs, targetCaseProgress) => setDevice(String(d), Number(fadeMs) || 0, targetCaseProgress),
  preload: (d) => preload(String(d)),
  setSize: (w, h) => { w = Number(w); h = Number(h); if (w >= 1 && h >= 1 && (!forcedSize || forcedSize.w !== w || forcedSize.h !== h)) { forcedSize = { w, h }; resize(); } },
  wiggle, spin,
  get state() { return { ...state }; },
};
window.sunpods = api;

const T0 = performance.now();
const mark = (what) => { if (DEBUG) console.log('hero3d', what, Math.round(performance.now() - T0), 'ms'); };
async function start() {
  updateRim();
  initStudioDome();
  if (state.device === 'xm5') ensureXm5Enhancer();
  setColor(state.color, true);
  const first = state.device !== 'xm5' ? loadMod(state.device)
    : (state.model === 'case' || (!legacyLidMode && state.caseProgress > 0.0005)) ? loadCase() : loadBuds();   // decodes in the worker meanwhile
  sceneProbe = diffuseProbe(); scene.add(sceneProbe); if (DEBUG) api._probe = sceneProbe;
  scene.add(
    studioLights.hemi, studioLights.ambient,
    studioLights.key, studioLights.fill, studioLights.sideFill,
    studioLights.lowBounce, studioLights.rearFill, studioLights.rim,
  );
  syncDeviceLighting(state.device, state.color);
  mark('environment & lights');
  await first;
  mark('model');
  new ResizeObserver(resize).observe(canvas);
  window.addEventListener('resize', resize);
  resize();
  applyPose();
  const M = state.device !== 'xm5' && mods[state.device] ? mods[state.device].m : null;
  if (M) {
    await compileShown(state.model === 'case' ? M.kase.root : M.buds.root, true);
    if (M.precompileClosedBoth && state.model === 'case') await compileShown(M.buds.root, true);
  } else {
    await renderer.compileAsync(scene, camera);
    warmDeviceGPU(state.device);
  }
  mark('shaders');
  renderer.render(scene, camera);
  mark('first frame, ' + (renderer.info.programs || []).length + ' programs' + (DEBUG ? ': ' + (renderer.info.programs || []).map((p) => p.name).join(' ') : ''));
  state.ready = api.isReady = true;
  host('ready');
  window.dispatchEvent(new Event('sunpods-ready'));
  // the other model loads once the first frame is up; keep the shared Draco decoder alive for device swaps
  // (another device's start loads the XM5 files only if setDevice('xm5') asks for them)
  if (M) {
    const id = state.device;
    setTimeout(() => {
      warmDeviceGPUAsync(id).then(() => mark('other model ready')).catch(() => {});
      if (DEBUG) modWarm(id);
    }, 120);
    return;
  }
  setTimeout(() => {
    (state.model === 'case' ? loadBuds() : loadCase()).then(() => {
      return warmDeviceGPUAsync('xm5');
    }).then(() => {
      mark('other model ready');
    }).catch(() => {});
  }, 150);
}
start().catch((e) => { console.error('hero3d', e); });

// The frame on screen as a PNG (transparent background), so the app can show it instantly on its
// next launch while this page loads, then fade across to the live view without a pop.
api.snapshot = () => {
  try { renderer.render(scene, camera); return canvas.toDataURL('image/png'); } catch (e) { return null; }
};

// ---------------------------------------------------------------------------------------------
// Preview captures for branding/render/hero3d_preview (only with ?debug).
if (DEBUG) {
  api.debugShot = async ({ color = 'black', model = 'buds', angle = 0, lid = 0, caseProgress, w = 1000, h = 712, device = state.device } = {}) => {
    const dev = DEVICES[device] ? device : 'xm5';
    const wantCase = model === 'case' || (typeof caseProgress === 'number' && caseProgress > 0.0005);
    await (dev !== 'xm5' ? loadMod(dev) : wantCase ? loadCase() : loadBuds());
    stopMotion(); anims.clear(); cancelCaseAnim();
    deviceToken++; deviceTarget = state.device = dev;
    syncDeviceLighting(dev, color);
    setColor(color, true);
    if (typeof caseProgress === 'number') {
      legacyLidMode = false;
      state.caseProgress = clamp01(caseProgress);
      state.model = state.caseProgress > 0.0005 ? 'case' : 'buds';
      state.lid = 0;
    } else {
      legacyLidMode = model === 'case' && lid > 0;
      state.model = model; state.lid = lid;
      state.caseProgress = model === 'case' ? (lid > 0 ? 0 : 1) : 0;
    }
    state.angle = angle;
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    if (!centered) { shift.x = 0; shift.y = 0; }
    fitCamera(w, h);
    applyPose();
    renderer.render(scene, camera);
    const url = canvas.toDataURL('image/png');
    resize();
    return url;
  };
  api.debugFinish = (name, f) => { FINISHES[name] = f; };
  // Model tools (branding/render/<device>/tools): scene access for fitted-camera boards and clips.
  // debugMod(id) for any device; debugC7 and friends are the WF-C710N tools' names for the same.
  api.debugMod = async (id, load = true) => {
    if (id === 'xm5') {
      if (load) await Promise.all([loadCase(), loadBuds()]);
      return { THREE, scene, camera, renderer, canvas, kase, buds, LID_OPEN, MATS, state, applyPose, fitCamera, resize, stopMotion, anims, setColor, syncDeviceLighting,
        setDeviceNow: (d) => { deviceToken++; deviceTarget = state.device = d; syncDeviceLighting(d, state.color); } };
    }
    if (load) await loadMod(id);
    return { THREE, scene, camera, renderer, canvas, M: mods[id] && mods[id].m, C7: mods[id] && mods[id].m, state, applyPose, fitCamera, resize, stopMotion, anims, setColor, syncDeviceLighting,
      setDeviceNow: (d) => { deviceToken++; deviceTarget = state.device = d; syncDeviceLighting(d, state.color); } };
  };
  api.debugFinishMod = (id, name, f) => { if (mods[id] && mods[id].m) mods[id].m.FINISHES[name] = f; };
  // rebuild a device with trial shape values (tools only)
  api.debugRebuildMod = async (id, overrides) => {
    await loadMod(id);
    await buildMod(id, await import(DEVICES[id].url), overrides);
    return true;
  };
  api.debugC7 = (load = true) => api.debugMod('c710n', load);
  api.debugFinishC7 = (name, f) => api.debugFinishMod('c710n', name, f);
  api.debugRebuildC7 = (overrides) => api.debugRebuildMod('c710n', overrides);
}
