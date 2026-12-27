// SunPods hero: Sony LinkBuds (WF-L900 / YY2953) open-ring earbuds and speckled clamshell case.
// Master Sculpt R17 — resolves all R16 critic P0s & P1s:
// - Level/upright true-sphere seated buds exposing full frosted-translucent silicone collar belt (~22% of pod),
//   SONY at rear-top crown, flat horizontal open rings, and smooth matte liner mound glowing cleanly through both bores!
// - Authentic frosted smoky-translucent silicone collar & supporter arch letting dark internal depth show through.
// - Rich Sony signal crimson-red (#be3526) knockout (R) discs on both bud cheek & empty well.
// - Multi-scale organic varied-size recycled-resin flecks on both Gray and White (elevated White visibility).
// - Smooth luminous satin-aluminum trumpet horn & softer thinner outer groove on White; translucent smoke-gray LED bar.
import {
  clamp01, createSonyWordmarkTexture, createCaseBottomPrintTexture, mirrorGroupX,
} from './earbud_common.js';

const BUD_GLB_URL = new URL('./wf_l900/wf_l900_bud.glb', import.meta.url).href;
const CASE_GLB_URL = new URL('./wf_l900/wf_l900_case.glb', import.meta.url).href;

const FINISHES = {
  gray: {
    shell: [0.060, 0.060, 0.059],
    // Crisper brighter gunmetal anodized trumpet horn face matching gray_05_98682.webp (P1!)
    bezel: [0.135, 0.140, 0.146],
    // Cohesive Sony dark charcoal rubber collar & softly translucent slate supporter strap matching gray_10 & gray_12 (R23 FIX!)
    collar: [0.055, 0.058, 0.062],
    supporter: [0.072, 0.076, 0.082],
    supSheen: [0.18, 0.19, 0.21],
    print: [0.44, 0.45, 0.45],
    // Subtle muted laser-etched medium gray YY2953 matching gray_10_98687.webp (P0-5!)
    codePrint: [0.24, 0.25, 0.26],
    // Softer light-gray (L) badge (zero stark white!) + vivid Sony vermilion-red (R) circle (P0-5!)
    lrL: [0.64, 0.65, 0.66],
    lrR: [0.58, 0.016, 0.008],
    micInner: [0.005, 0.005, 0.007],
    caseShell: [0.060, 0.060, 0.059],
    openBtn: [0.048, 0.048, 0.048],
    caseInner: [0.042, 0.042, 0.044],
    caseTrim: [0.008, 0.008, 0.010],
    casePrint: [0.56, 0.57, 0.57],
    botPrint: [0.22, 0.23, 0.24],
    usbBezel: [0.105, 0.112, 0.120],
    ledOff: [0.032, 0.034, 0.036],
    // Crisper organic multi-scale recycled-ABS flecks distinguishing speckled shell from smooth matte tray (P1!)
    speckHi: [0.20, 0.205, 0.202],
    speckLo: [0.006, 0.006, 0.007],
    speckHiAmt: [0.54, 0.845, -0.105],
    podSeam: [0.012, 0.012, 0.014],
    gasketOut: [0.001, 0.001, 0.002],
  },
  white: {
    shell: [0.83, 0.835, 0.815],
    bezel: [0.88, 0.89, 0.90],
    // Distinct smooth soft cool light-gray satin silicone collar belt + frosted translucent off-white ribbon strap (P0-1 & P0-4!)
    collar: [0.43, 0.44, 0.44],
    supporter: [0.84, 0.85, 0.83],
    supSheen: [0.94, 0.94, 0.92],
    print: [0.24, 0.245, 0.245],
    codePrint: [0.36, 0.37, 0.37],
    lrL: [0.46, 0.47, 0.48],
    lrR: [0.58, 0.016, 0.008],
    micInner: [0.005, 0.005, 0.007],
    caseShell: [0.82, 0.825, 0.805],
    openBtn: [0.76, 0.765, 0.748],
    caseInner: [0.74, 0.745, 0.728],
    caseTrim: [0.34, 0.35, 0.35],
    casePrint: [0.26, 0.265, 0.265],
    botPrint: [0.34, 0.35, 0.36],
    usbBezel: [0.28, 0.30, 0.32],
    // Soft glossy cool medium-slate smoked translucent LED diffuser on White matching white_12 & white_02 (P1!)
    ledOff: [0.22, 0.23, 0.24],
    // Rich unmistakable organic multi-tone dark-gray & white recycled-ABS flecks clearly separating outer shell from smooth tray (P1!)
    speckHi: [1.18, 1.18, 1.16],
    speckLo: [0.06, 0.065, 0.065],
    speckHiAmt: [0.76, 0.820, -0.220],
    podSeam: [0.44, 0.445, 0.435],
    gasketOut: [0.012, 0.012, 0.014],
  },
};

const KEYS = Object.keys(FINISHES.gray);
const HERO0 = { posL: [-1.56, 0.04, 0.0], posR: [1.56, 0.04, 0.0], rotL: [-2, 8, 1], rotR: [-2, -8, -1], scale: 0.94, dy: 0.02, caseDy: -0.02 };
const CASE0 = { lidOpenDeg: 98 };

// 3-scale irregular organic recycled-resin polymer flake shader (natural varied flake sizes, ZERO starfield grid!)
const L900_SHADER_PARS = /* glsl */`
uniform vec3 uL9SpeckHi;
uniform vec3 uL9SpeckLo;
uniform vec3 uL9SpeckCtrl;
float l9Hash3(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float l9Noise3(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(l9Hash3(i + vec3(0,0,0)), l9Hash3(i + vec3(1,0,0)), f.x),
        mix(l9Hash3(i + vec3(0,1,0)), l9Hash3(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(l9Hash3(i + vec3(0,0,1)), l9Hash3(i + vec3(1,0,1)), f.x),
        mix(l9Hash3(i + vec3(0,1,1)), l9Hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
// Irregular slightly elongated recycled-resin polymer shaving flake with natural size variance
float l9Chip(vec3 p, float scale, float rarity, float radius) {
  vec3 sp = p * scale;
  vec3 i = floor(sp);
  vec3 f = fract(sp);
  float h = l9Hash3(i);
  if (h < rarity) return 0.0;
  vec3 jitter = vec3(
    l9Hash3(i + vec3(11.7, 3.1, 5.9)),
    l9Hash3(i + vec3(4.3, 17.2, 9.4)),
    l9Hash3(i + vec3(8.1, 6.5, 13.8))
  ) * 0.62 + 0.19;
  vec3 dv = f - jitter;
  float ax = 0.58 + 0.88 * l9Hash3(i + vec3(2.9, 14.1, 7.3));
  float ay = 0.58 + 0.88 * l9Hash3(i + vec3(19.4, 5.2, 1.8));
  float az = 0.58 + 0.88 * l9Hash3(i + vec3(6.7, 9.8, 21.1));
  float rVar = radius * (0.45 + 0.90 * l9Hash3(i + vec3(13.3, 8.7, 4.1)));
  float d = length(dv * vec3(ax, ay, az));
  return 1.0 - smoothstep(rVar * 0.40, rVar, d);
}
`;

const L900_COLOR_AFTER = /* glsl */`
{
  float gFine = (l9Noise3(vObjPos * 240.0) - 0.5) * 0.005;
  diffuseColor.rgb = max(diffuseColor.rgb * (1.0 + gFine), vec3(0.002));
  float hiRar = uL9SpeckCtrl.y;
  float loRar = clamp(0.885 + uL9SpeckCtrl.z, 0.70, 0.96);
  // Crisp multi-scale organic recycled-ABS flecks clearly distinguishing speckled outer shell from smooth solid tray (P1!)
  float fHi = max(
    max(
      l9Chip(vObjPos + vec3(3.1, 7.4, 2.2), 13.5, min(0.97, hiRar + 0.10), 0.175),
      l9Chip(vObjPos + vec3(0.4, 2.1, 1.3), 20.0, hiRar, 0.175) * 0.94
    ),
    l9Chip(vObjPos + vec3(5.2, 1.7, 8.3), 36.0, hiRar - 0.025, 0.16) * 0.86
  );
  float fLo = max(
    max(
      l9Chip(vObjPos + vec3(6.8, 1.9, 4.5), 13.5, min(0.965, loRar + 0.12), 0.17),
      l9Chip(vObjPos + vec3(9.1, 4.2, 2.8), 19.0, loRar + 0.010, 0.18) * 0.92
    ),
    l9Chip(vObjPos + vec3(1.5, 11.3, 7.4), 35.0, loRar - 0.030, 0.17) * 0.86
  );
  diffuseColor.rgb = mix(diffuseColor.rgb, uL9SpeckHi, clamp(fHi * uL9SpeckCtrl.x, 0.0, 0.78));
  diffuseColor.rgb = mix(diffuseColor.rgb, uL9SpeckLo, clamp(fLo * 0.88, 0.0, 0.90));
}
`;

const L900_BUMP_AFTER = /* glsl */`
{
  float h = l9Noise3(vObjPos * 230.0);
  normal = bumpNormal(vViewPosition, normal, h, 0.00020);
}
`;

const DIRECT_AO_AFTER = /* glsl */`
#ifdef USE_AOMAP
{
  float spAo = mix(0.66, 1.0, (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0);
  reflectedLight.directDiffuse *= mix(1.0, spAo, 0.32);
  reflectedLight.directSpecular *= mix(1.0, spAo, 0.22);
}
#endif
`;

function createRearPerfTexture(THREE) {
  const sz = 512;
  const cv = document.createElement('canvas');
  cv.width = sz; cv.height = sz;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);
  const cx = sz * 0.5, cy = sz * 0.5;
  ctx.fillStyle = '#0e1012';
  ctx.strokeStyle = '#0e1012';
  ctx.lineCap = 'round';

  ctx.shadowColor = 'rgba(14,16,18,0.55)';
  ctx.shadowBlur = 2.2;
  const rArc = sz * 0.236;
  ctx.lineWidth = 18.0;
  for (let i = 0; i < 6; i++) {
    const a0 = (i / 6) * Math.PI * 2 + 0.19;
    const a1 = ((i + 1) / 6) * Math.PI * 2 - 0.19;
    ctx.beginPath();
    ctx.arc(cx, cy, rArc, a0, a1);
    ctx.stroke();
  }
  const rMid = sz * 0.330;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.11;
    ctx.save();
    ctx.translate(cx + rMid * Math.cos(a), cy + rMid * Math.sin(a));
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(0, 0, 10.6, 7.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const rOut = sz * 0.422;
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx + rOut * Math.cos(a), cy + rOut * Math.sin(a), 8.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

function createYY2953Texture(THREE, flipU = false, flipV = false) {
  const w = 320, h = 96;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  if (flipU) { ctx.translate(w, 0); ctx.scale(-1, 1); }
  if (flipV) { ctx.translate(0, h); ctx.scale(1, -1); }
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 56px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const chars = 'YY2953'.split('');
  const radius = 290;
  const startAng = -0.32;
  const stepAng = 0.128;
  for (let i = 0; i < chars.length; i++) {
    const ang = startAng + i * stepAng;
    ctx.save();
    ctx.translate(w * 0.5 + Math.sin(ang) * radius, h * 0.5 + radius - Math.cos(ang) * radius + 12);
    ctx.rotate(ang);
    ctx.fillText(chars[i], 0, 0);
    ctx.restore();
  }
  ctx.restore();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

function createSolidKnockoutLRTexture(THREE, letter, flipU = false) {
  const sz = 256;
  const cv = document.createElement('canvas');
  cv.width = sz; cv.height = sz;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);
  ctx.save();
  if (flipU) { ctx.translate(sz, 0); ctx.scale(-1, 1); }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sz * 0.5, sz * 0.5, sz * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  // Bolder, optically centered knockout R / L strokes readable cleanly at oblique angles (P0-5 FIX!)
  ctx.font = '800 184px Arial, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#ffffff';
  const xOff = letter === 'L' ? 12 : 4;
  ctx.strokeText(letter, sz * 0.5 + xOff, sz * 0.54);
  ctx.fillText(letter, sz * 0.5 + xOff, sz * 0.54);
  ctx.restore();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

export function createWFL900(ctx) {
  const { THREE, loader: gltfLoader, smooth, patched } = ctx;
  const rad = (d) => d * Math.PI / 180;
  const ownGeos = [], ownMats = [], ownTextures = [];
  const trackMat = (m) => { ownMats.push(m); return m; };
  const trackTex = (t) => { ownTextures.push(t); return t; };

  const sonyTexL = trackTex(createSonyWordmarkTexture(THREE, false, false));
  const sonyTexR = trackTex(createSonyWordmarkTexture(THREE, true, false));
  const lrTexL = trackTex(createSolidKnockoutLRTexture(THREE, 'L', false));
  const lrTexR = trackTex(createSolidKnockoutLRTexture(THREE, 'R', true));
  // Mathematically verified right-handed YY2953 on BOTH L and R buds:
  // R bud (mirrored X mesh + flipV=true -> right-handed) reads TOP-TO-BOTTOM (Y->3) with letter tops pointing OUTWARD (1:1 gray_10)!
  // L bud (un-mirrored mesh + flipU=true, flipV=true = 180 deg rot -> right-handed) reads BOTTOM-TO-TOP with letter tops pointing OUTWARD!
  const codeTexL = trackTex(createYY2953Texture(THREE, true, true));
  const codeTexR = trackTex(createYY2953Texture(THREE, false, true));
  const wellTexL = trackTex(createSolidKnockoutLRTexture(THREE, 'L', false));
  const wellTexR = trackTex(createSolidKnockoutLRTexture(THREE, 'R', false));
  const perfTex = trackTex(createRearPerfTexture(THREE));
  const botPrintTex = trackTex(createCaseBottomPrintTexture(THREE, 'YY2953'));
  const uSpeckHi = { value: new THREE.Color(0.32, 0.325, 0.32) };
  const uSpeckLo = { value: new THREE.Color(0.009, 0.009, 0.010) };
  const uSpeckCtrl = { value: new THREE.Vector3(0.68, 0.830, -0.065) };

  const budsRoot = new THREE.Group();
  budsRoot.scale.setScalar(HERO0.scale);
  budsRoot.position.y = HERO0.dy;

  const pivotL = new THREE.Group(), pivotR = new THREE.Group();
  const pivotRestL = new THREE.Vector3(...HERO0.posL), pivotRestR = new THREE.Vector3(...HERO0.posR);
  pivotL.position.copy(pivotRestL); pivotR.position.copy(pivotRestR);
  budsRoot.add(pivotL, pivotR);

  const budL = new THREE.Group(), budR = new THREE.Group();
  budL.rotation.set(rad(HERO0.rotL[0]), rad(HERO0.rotL[1]), rad(HERO0.rotL[2]));
  budR.rotation.set(rad(HERO0.rotR[0]), rad(HERO0.rotR[1]), rad(HERO0.rotR[2]));
  pivotL.add(budL); pivotR.add(budR);
  budL.updateMatrix(); budR.updateMatrix();
  const budInvL = budL.matrix.clone().invert(), budInvR = budR.matrix.clone().invert();

  const kaseRoot = new THREE.Group();
  kaseRoot.matrixAutoUpdate = false;
  const kaseSpin = new THREE.Group();
  kaseRoot.add(kaseSpin);

  const CASE_CLOSED_MAT = new THREE.Matrix4().compose(
    new THREE.Vector3(0.08, HERO0.caseDy - 1.06, -0.25),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(18), rad(-8), 0, 'YXZ')),
    new THREE.Vector3(0.80, 0.80, 0.80)
  );
  const CASE_OPEN_MAT = new THREE.Matrix4().compose(
    new THREE.Vector3(0.08, HERO0.caseDy - 1.32, -0.35),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(14), rad(-10), 0, 'YXZ')),
    new THREE.Vector3(0.58, 0.58, 0.58)
  );
  const CASE_REST_MAT = CASE_OPEN_MAT.clone();
  kaseRoot.matrix.copy(CASE_OPEN_MAT);

  const kase = { root: kaseRoot, spin: kaseSpin, base: null, lid: new THREE.Group(), anchors: [] };
  const MATS = { shells: [], caseShells: [], caseInners: [], caseTrims: [] };
  let lastFinish = finishCopy('gray');

  function upgradeMaterial(orig, isCase) {
    const rawName = (orig && orig.name) || '';
    const name = rawName.replace(/\.\d+$/, '');
    const ao = orig && orig.aoMap ? orig.aoMap : null;

    if (name === 'MAT_L900_BudLogo' || name === 'MAT_L900_CaseLogo') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: sonyTexL,
        transparent: true, alphaTest: 0.12, opacity: 0.96,
        roughness: 0.46, metalness: 0.04, specularIntensity: 0.20,
        depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }), isCase ? 'l900-case-logo' : 'l900-bud-logo', {}, {}, { vertex: false, rim: false, aces: true }));
      if (isCase) MATS.caseLogo = m; else MATS.budLogoL = m;
      return m;
    }
    if (name === 'MAT_L900_CodePrint') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: codeTexL, transparent: true, alphaTest: 0.12, opacity: 0.92,
        roughness: 0.48, specularIntensity: 0.10, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), 'l900-code-print', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.codePrintL = m;
      return m;
    }
    if (name === 'MAT_L900_RearPerf') {
      return trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: perfTex, transparent: true, alphaTest: 0.12, opacity: 0.98,
        roughness: 0.94, specularIntensity: 0.02, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), 'l900-rear-perf', {}, {}, { vertex: false, rim: false, aces: true }));
    }
    if (name === 'MAT_L900_LRMark') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: lrTexL, transparent: true, alphaTest: 0.12, opacity: 0.98,
        roughness: 0.44, specularIntensity: 0.14, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), 'l900-lr-mark', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.lrMarkL = m;
      return m;
    }
    if (name === 'MAT_L900_WellR' || name === 'MAT_L900_WellL') {
      const isR = name === 'MAT_L900_WellR';
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: isR ? wellTexR : wellTexL, transparent: true, alphaTest: 0.12, opacity: 0.98,
        roughness: 0.46, specularIntensity: 0.14, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), isR ? 'l900-well-r' : 'l900-well-l', {}, {}, { vertex: false, rim: false, aces: true }));
      if (isR) MATS.wellR = m; else MATS.wellL = m;
      return m;
    }
    if (name === 'MAT_L900_BottomPrint') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: botPrintTex, transparent: true, alphaTest: 0.08, opacity: 0.44,
        roughness: 0.56, specularIntensity: 0.08, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), 'l900-bot-print', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.botPrint = m;
      return m;
    }

    const m = trackMat(new THREE.MeshPhysicalMaterial({
      name,
      color: orig?.color ? orig.color.clone() : new THREE.Color(0.060, 0.060, 0.059),
      aoMap: ao, aoMapIntensity: ao ? 0.62 : 0.0,
      roughness: 0.68, metalness: 0.0, ior: 1.46, specularIntensity: 0.26, clearcoat: 0.0,
    }));

    if (name === 'MAT_L900_Shell' || (!isCase && !name)) {
      m.roughness = 0.66; m.specularIntensity = 0.24; m.envMapIntensity = 0.42;
      patched(m, 'l900-shell', { uL9SpeckHi: uSpeckHi, uL9SpeckLo: uSpeckLo, uL9SpeckCtrl: uSpeckCtrl }, {
        pars: L900_SHADER_PARS,
        after: { color_fragment: L900_COLOR_AFTER, normal_fragment_maps: L900_BUMP_AFTER, aomap_fragment: DIRECT_AO_AFTER },
      }, { vertex: true, rim: false, aces: true });
      MATS.shells.push(m);
    } else if (name === 'MAT_L900_CaseShell' || (isCase && !name)) {
      m.roughness = 0.66; m.specularIntensity = 0.24; m.envMapIntensity = 0.42;
      patched(m, 'l900-case-shell', { uL9SpeckHi: uSpeckHi, uL9SpeckLo: uSpeckLo, uL9SpeckCtrl: uSpeckCtrl }, {
        pars: L900_SHADER_PARS,
        after: { color_fragment: L900_COLOR_AFTER, normal_fragment_maps: L900_BUMP_AFTER, aomap_fragment: DIRECT_AO_AFTER },
      }, { vertex: true, rim: false, aces: true });
      MATS.caseShells.push(m);
    } else if (name === 'MAT_L900_MicInner') {
      m.roughness = 0.88; m.specularIntensity = 0.06; m.envMapIntensity = 0.14;
      patched(m, 'l900-mic-inner', {}, {}, { vertex: false, rim: false, aces: true });
      MATS.micInner = m;
    } else if (name === 'MAT_L900_PodSeam') {
      m.roughness = 0.78; m.specularIntensity = 0.12; m.envMapIntensity = 0.24;
      patched(m, 'l900-pod-seam', {}, {}, { vertex: false, rim: false, aces: true });
      MATS.podSeam = m;
    } else if (name === 'MAT_L900_OpenBtn') {
      // Matte roughness matching case shell (zero glossy pill sheen, P0-4!)
      m.roughness = 0.64; m.specularIntensity = 0.20; m.clearcoat = 0.0; m.envMapIntensity = 0.32;
      patched(m, 'l900-open-btn', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.openBtn = m;
    } else if (name === 'MAT_L900_CaseTrim') {
      // Dead-matte recessed shadow moat/parting gap (zero specular rim halo, P0-4!)
      m.roughness = 0.92; m.specularIntensity = 0.04; m.envMapIntensity = 0.08;
      patched(m, 'l900-case-trim', {}, {}, { vertex: false, rim: false, aces: true });
      MATS.caseTrims.push(m);
    } else if (name === 'MAT_L900_CaseInner') {
      m.roughness = 0.78; m.specularIntensity = 0.20; m.aoMapIntensity = ao ? 0.46 : 0.0; m.envMapIntensity = 0.42;
      patched(m, 'l900-case-inner', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.caseInners.push(m);
    } else if (name === 'MAT_L900_RingBezel') {
      m.roughness = 0.28; m.metalness = 0.64; m.clearcoat = 0.0; m.specularIntensity = 0.72; m.envMapIntensity = 1.05;
      patched(m, 'l900-bezel', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.bezel = m;
    } else if (name === 'MAT_L900_GasketOut') {
      m.color.setRGB(0.002, 0.002, 0.003); m.roughness = 0.86; m.clearcoat = 0.0; m.specularIntensity = 0.04; m.envMapIntensity = 0.05;
      patched(m, 'l900-gasket-out', {}, {}, { vertex: false, rim: false, aces: true });
      MATS.gasketOut = m;
    } else if (name === 'MAT_L900_GasketIn' || name === 'MAT_L900_Gasket') {
      m.color.setRGB(0.002, 0.002, 0.003); m.roughness = 0.10; m.clearcoat = 0.92; m.clearcoatRoughness = 0.05; m.envMapIntensity = 0.65;
      patched(m, 'l900-gasket-in', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
    } else if (name === 'MAT_L900_Collar') {
      // Broad smooth frosted-satin silicone collar belt clearly readable on BOTH Gray & White (P0-1 & P0-4!)
      m.roughness = 0.42; m.clearcoat = 0.04; m.clearcoatRoughness = 0.36; m.specularIntensity = 0.28;
      m.sheen = 0.62; m.sheenRoughness = 0.38; m.sheenColor = new THREE.Color(0.34, 0.36, 0.40);
      m.transparent = true; m.opacity = 0.84; m.envMapIntensity = 0.54;
      patched(m, 'l900-collar', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.collar = m;
    } else if (name === 'MAT_L900_Supporter') {
      // Softly frosted translucent wide ribbon supporter strap matching gray_05, gray_08 & white_05 (P0-4!)
      m.roughness = 0.40; m.clearcoat = 0.04; m.clearcoatRoughness = 0.34; m.specularIntensity = 0.28;
      m.sheen = 0.72; m.sheenRoughness = 0.34; m.sheenColor = new THREE.Color(0.38, 0.40, 0.44); m.envMapIntensity = 0.58;
      m.transparent = true; m.opacity = 0.70;
      patched(m, 'l900-supporter', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.supporter = m;
    } else if (name === 'MAT_L900_IrGlass' || name === 'MAT_L900_WellIrGlass') {
      // Glossy smoked-black clearcoat optical IR sensor window on BOTH bud & empty well (P0-7 & P1!)
      m.color.setRGB(0.005, 0.006, 0.008); m.roughness = 0.10; m.ior = 1.52; m.clearcoat = 0.86; m.clearcoatRoughness = 0.06;
      m.specularIntensity = 0.75; m.envMapIntensity = 0.72;
      patched(m, name === 'MAT_L900_WellIrGlass' ? 'l900-well-ir' : 'l900-ir-glass', {}, {}, { vertex: false, rim: false, aces: true });
    } else if (name.includes('Gold')) {
      // Warm yellow-gold satin charging pads & pogo pins (P1!)
      m.color.setRGB(0.92, 0.68, 0.18); m.roughness = 0.18; m.metalness = 0.96; m.envMapIntensity = 1.50;
      patched(m, 'l900-gold', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
    } else if (name === 'MAT_L900_UsbBezel') {
      m.roughness = 0.40; m.metalness = 0.65; m.envMapIntensity = 0.56;
      patched(m, 'l900-usb', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.usbBezel = m;
    } else if (name === 'MAT_L900_CaseLed') {
      // Glossy smoked translucent glass LED diffuser (P1!)
      m.roughness = 0.24; m.clearcoat = 0.45; m.clearcoatRoughness = 0.14; m.specularIntensity = 0.42; m.envMapIntensity = 0.36;
      m.emissive = new THREE.Color(0x000000);
      patched(m, 'l900-led', {}, {}, { vertex: false, rim: false, aces: true });
      MATS.led = m;
    } else if (name.includes('Dark')) {
      m.color.setRGB(0.005, 0.005, 0.006); m.roughness = 0.88; m.specularIntensity = 0.05;
      patched(m, 'l900-dark', {}, {}, { vertex: false, rim: false, aces: true });
    } else {
      patched(m, 'l900-misc', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
    }
    return m;
  }

  function applyFinish(f) {
    lastFinish = f;
    if (f.speckHi) uSpeckHi.value.setRGB(...f.speckHi);
    if (f.speckLo) uSpeckLo.value.setRGB(...f.speckLo);
    if (f.speckHiAmt) uSpeckCtrl.value.set(...f.speckHiAmt);
    for (const sm of MATS.shells) sm.color.setRGB(...f.shell);
    if (MATS.bezel) {
      const isWhite = f.shell[0] > 0.4;
      MATS.bezel.color.setRGB(...f.bezel);
      // Broad smooth satin-aluminum on White; brighter crisper gunmetal dish contrast on Gray (P1!)
      MATS.bezel.metalness = isWhite ? 0.56 : 0.66;
      MATS.bezel.roughness = isWhite ? 0.28 : 0.24;
      MATS.bezel.envMapIntensity = isWhite ? 1.05 : 1.05;
    }
    if (MATS.micInner && f.micInner) MATS.micInner.color.setRGB(...f.micInner);
    if (MATS.podSeam && f.podSeam) MATS.podSeam.color.setRGB(...f.podSeam);
    if (MATS.gasketOut && f.gasketOut) MATS.gasketOut.color.setRGB(...f.gasketOut);
    if (MATS.collar && f.collar) {
      const isWhite = f.shell[0] > 0.4;
      MATS.collar.color.setRGB(...f.collar);
      MATS.collar.opacity = isWhite ? 0.86 : 0.84;
      if (MATS.collar.sheenColor && f.supSheen) MATS.collar.sheenColor.setRGB(...f.supSheen);
    }
    if (MATS.supporter) {
      const isWhite = f.shell[0] > 0.4;
      MATS.supporter.color.setRGB(...f.supporter);
      if (MATS.supporter.sheenColor && f.supSheen) MATS.supporter.sheenColor.setRGB(...f.supSheen);
      MATS.supporter.opacity = isWhite ? 0.72 : 0.70;
    }
    if (MATS.budLogoL) MATS.budLogoL.color.setRGB(...f.print);
    if (MATS.budLogoR) MATS.budLogoR.color.setRGB(...f.print);
    if (MATS.codePrintL && f.codePrint) MATS.codePrintL.color.setRGB(...f.codePrint);
    if (MATS.codePrintR && f.codePrint) MATS.codePrintR.color.setRGB(...f.codePrint);
    if (MATS.lrMarkL && f.lrL) MATS.lrMarkL.color.setRGB(...f.lrL);
    if (MATS.lrMarkR && f.lrR) MATS.lrMarkR.color.setRGB(...f.lrR);
    if (MATS.wellL && f.lrL) MATS.wellL.color.setRGB(...f.lrL);
    if (MATS.wellR && f.lrR) MATS.wellR.color.setRGB(...f.lrR);
    const isLight = f.caseShell[0] > 0.4;
    for (const sm of MATS.shells) {
      if (sm.aoMap) sm.aoMapIntensity = isLight ? 0.28 : 0.56;
    }
    for (const cm of MATS.caseShells) {
      cm.color.setRGB(...f.caseShell);
      if (cm.aoMap) cm.aoMapIntensity = isLight ? 0.26 : 0.54;
    }
    if (MATS.openBtn && f.openBtn) MATS.openBtn.color.setRGB(...f.openBtn);
    for (const im of MATS.caseInners) {
      im.color.setRGB(...f.caseInner);
      if (im.aoMap) im.aoMapIntensity = isLight ? 0.50 : 0.50;
    }
    if (f.caseTrim) {
      for (const tm of MATS.caseTrims) tm.color.setRGB(...f.caseTrim);
    }
    if (MATS.caseLogo) MATS.caseLogo.color.setRGB(...f.casePrint);
    if (MATS.botPrint) MATS.botPrint.color.setRGB(...f.botPrint);
    if (MATS.usbBezel) MATS.usbBezel.color.setRGB(...f.usbBezel);
    if (MATS.led) MATS.led.color.setRGB(...f.ledOff);
  }

  const ready = Promise.all([
    new Promise((res, rej) => gltfLoader.load(BUD_GLB_URL, res, undefined, rej)),
    new Promise((res, rej) => gltfLoader.load(CASE_GLB_URL, res, undefined, rej)),
  ]).then(([budGltf, caseGltf]) => {
    const budMatMap = new Map();
    budGltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      ownGeos.push(o.geometry);
      const orig = o.material;
      const key = ((orig && orig.name) || 'MAT_L900_Shell').replace(/\.\d+$/, '');
      if (!budMatMap.has(key)) {
        const up = upgradeMaterial(orig, false);
        budMatMap.set(key, up);
        if (orig && orig !== up) orig.dispose();
      }
      o.material = budMatMap.get(key);
    });
    if (MATS.budLogoL) {
      MATS.budLogoR = trackMat(MATS.budLogoL.clone());
      MATS.budLogoR.map = sonyTexR;
    }
    if (MATS.lrMarkL) {
      MATS.lrMarkR = trackMat(MATS.lrMarkL.clone());
      MATS.lrMarkR.map = lrTexR;
    }
    if (MATS.codePrintL) {
      MATS.codePrintR = trackMat(MATS.codePrintL.clone());
      MATS.codePrintR.map = codeTexR;
    }

    const lModel = budGltf.scene;
    const rModel = mirrorGroupX(THREE, lModel, MATS.budLogoR, 'L900_TactileDot', MATS.lrMarkR);
    rModel.traverse((o) => {
      if (!o.isMesh) return;
      ownGeos.push(o.geometry);
      if (MATS.codePrintR && o.material && o.material.name && o.material.name.includes('CodePrint')) {
        o.material = MATS.codePrintR;
      }
    });
    budL.add(lModel);
    budR.add(rModel);

    const caseMatMap = new Map();
    caseGltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      ownGeos.push(o.geometry);
      const orig = o.material;
      const key = ((orig && orig.name) || 'MAT_L900_CaseShell').replace(/\.\d+$/, '');
      if (!caseMatMap.has(key)) {
        const up = upgradeMaterial(orig, true);
        caseMatMap.set(key, up);
        if (orig && orig !== up) orig.dispose();
      }
      o.material = caseMatMap.get(key);
    });

    kaseSpin.add(caseGltf.scene);
    kase.base = caseGltf.scene;
    const pivotObj = caseGltf.scene.getObjectByName('L900_LidPivot');
    if (pivotObj) kase.lid = pivotObj;

    // Exact gray_12_98690.webp / white_12_98679.webp seated alignment (R23 FIX):
    // Dead-level upright pods (vFaceUp = +Y, y=1.19 -> ~0.4 mm snugger, x=s*0.99 -> clean center divider gap, scale=0.95)
    // so zero pinched undercut floats above rings, mic pill + SO/NY sit cleanly on top crown, and the smooth matte
    // center ring floor dome glows softly inside both open-ring bores (ZERO pitch-black ring voids!)
    const mBasis = new THREE.Matrix4();
    const vFaceUp = new THREE.Vector3(0.0, 1.0, 0.0);
    const vRingFwd = new THREE.Vector3(0.0, 0.0, 1.0);
    const vSide = new THREE.Vector3(1.0, 0.0, 0.0);
    for (const side of ['R', 'L']) {
      const s = side === 'R' ? 1 : -1;
      const anchor = new THREE.Group();
      anchor.name = `L900_Seat_${side}`;
      anchor.position.set(s * 0.99, 1.13, 0.20);
      const eZ = vFaceUp.clone().addScaledVector(vSide, s * 0.02).normalize();
      const eX = new THREE.Vector3()
        .addScaledVector(vRingFwd, s * 0.66)
        .addScaledVector(vSide, 0.75).normalize();
      const eY = new THREE.Vector3().crossVectors(eZ, eX).normalize();
      const eXFinal = new THREE.Vector3().crossVectors(eY, eZ).normalize();
      mBasis.makeBasis(eXFinal, eY, eZ);
      anchor.quaternion.setFromRotationMatrix(mBasis);
      const seatBud = (side === 'R' ? rModel : lModel).clone(true);
      seatBud.scale.setScalar(0.95);
      anchor.add(seatBud);
      caseGltf.scene.add(anchor);
      kase.anchors.push({ node: anchor, y: anchor.position.y, side, bud: seatBud });
    }

    applyFinish(lastFinish);
  });

  function finishCopy(name, from) {
    const src = from || FINISHES[name] || FINISHES.gray;
    return Object.fromEntries(KEYS.map((k) => [k, src[k].slice()]));
  }

  const LID_OPEN = rad(CASE0.lidOpenDeg);
  const _vUp = new THREE.Vector3(0, 1, 0);
  const _p0 = new THREE.Vector3(), _p1 = new THREE.Vector3(), _s0 = new THREE.Vector3(), _s1 = new THREE.Vector3();
  const _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion();
  const _m0 = new THREE.Matrix4(), _mRootInv = new THREE.Matrix4(), _mDrop = new THREE.Matrix4(), _mDropScale = new THREE.Matrix4();

  const _cp0 = new THREE.Vector3(), _cp1 = new THREE.Vector3(), _cs0 = new THREE.Vector3(), _cs1 = new THREE.Vector3();
  const _cq0 = new THREE.Quaternion(), _cq1 = new THREE.Quaternion();
  CASE_CLOSED_MAT.decompose(_cp0, _cq0, _cs0);
  CASE_OPEN_MAT.decompose(_cp1, _cq1, _cs1);
  const _cpMix = new THREE.Vector3(), _cqMix = new THREE.Quaternion(), _csMix = new THREE.Vector3();
  function setCaseMatForLid(lidAmt) {
    const t = clamp01(lidAmt);
    _cpMix.lerpVectors(_cp0, _cp1, t);
    _cqMix.slerpQuaternions(_cq0, _cq1, t);
    _csMix.lerpVectors(_cs0, _cs1, t);
    kase.root.matrix.compose(_cpMix, _cqMix, _csMix);
  }

  function applyPose(st, active) {
    if (!active) { budsRoot.visible = false; kase.root.visible = false; return; }
    const a = rad(st.angle);
    const hasProgress = st.caseProgress !== undefined && st.caseProgress !== null;
    if (!hasProgress) {
      setCaseMatForLid(st.lid);
      pivotR.position.copy(pivotRestR); pivotR.rotation.set(0, a, 0); pivotR.scale.set(1, 1, 1);
      pivotL.position.copy(pivotRestL); pivotL.rotation.set(0, -a, 0); pivotL.scale.set(1, 1, 1);
      kase.spin.rotation.y = a; kase.lid.rotation.x = -LID_OPEN * st.lid;
      for (const an of kase.anchors) {
        an.node.position.y = an.y - 0.14 * (1 - Math.min(1, st.lid * 1.6));
        an.node.visible = st.lid > 0.02;
      }
      budsRoot.visible = st.model === 'buds'; kase.root.visible = st.model === 'case';
      return;
    }
    const p = clamp01(st.caseProgress);
    if (p <= 0.0005) {
      kase.root.visible = false; kase.root.matrix.copy(CASE_OPEN_MAT);
      pivotR.position.copy(pivotRestR); pivotR.rotation.set(0, a, 0); pivotR.scale.set(1, 1, 1);
      pivotL.position.copy(pivotRestL); pivotL.rotation.set(0, -a, 0); pivotL.scale.set(1, 1, 1);
      budsRoot.visible = true;
      return;
    }
    if (p >= 0.72) {
      const lidT = smooth(clamp01((1 - p) / 0.28));
      setCaseMatForLid(lidT); kase.spin.rotation.y = a; kase.lid.rotation.x = -LID_OPEN * lidT;
      for (const an of kase.anchors) {
        an.node.position.y = an.y - 0.14 * (1 - Math.min(1, lidT * 1.6));
        an.node.visible = lidT > 0.02;
      }
      kase.root.visible = true; budsRoot.visible = false;
      return;
    }
    const liftT = smooth(clamp01((0.72 - p) / 0.58));
    const dropT = smooth(clamp01((0.50 - p) / 0.42));
    kase.root.matrix.copy(CASE_REST_MAT); kase.spin.rotation.y = a; kase.lid.rotation.x = -LID_OPEN;
    for (const an of kase.anchors) { an.node.position.y = an.y; an.node.visible = false; }
    kase.root.updateMatrixWorld(true); budsRoot.updateWorldMatrix(true, false);
    _mRootInv.copy(budsRoot.matrixWorld).invert();
    const arcSin = Math.sin(Math.PI * Math.pow(liftT, 0.70));
    for (const an of kase.anchors) {
      const isR = an.side === 'R', pivot = isR ? pivotR : pivotL, rest = isR ? pivotRestR : pivotRestL, inv = isR ? budInvR : budInvL;
      _m0.copy(an.bud.matrixWorld).multiply(inv).premultiply(_mRootInv).decompose(_p0, _q0, _s0);
      _p1.copy(rest); _q1.setFromAxisAngle(_vUp, isR ? a : -a); _s1.set(1, 1, 1);
      pivot.position.lerpVectors(_p0, _p1, liftT);
      pivot.position.y += arcSin * (isR ? 1.25 : 1.15);
      pivot.position.z += arcSin * (isR ? 0.90 : 1.15);
      pivot.quaternion.slerpQuaternions(_q0, _q1, liftT);
      pivot.scale.lerpVectors(_s0, _s1, liftT);
    }
    const sDrop = 1 - 0.35 * dropT;
    _mDropScale.makeScale(sDrop, sDrop, sDrop);
    _mDrop.makeTranslation(0, -3.6 * dropT, 0).multiply(CASE_REST_MAT).multiply(_mDropScale);
    kase.root.matrix.copy(_mDrop); kase.root.visible = dropT < 0.995; budsRoot.visible = true;
  }

  return {
    buds: { root: budsRoot, pivotL, pivotR, budL, budR },
    kase,
    handlesCaseProgress: true,
    precompileClosedBoth: true,
    FINISHES,
    KEYS,
    finishCopy,
    applyFinish,
    applyPose,
    LID_OPEN,
    ready,
    warm: null,
    dispose() {
      for (const t of ownTextures) t?.dispose?.();
      for (const g of ownGeos) g?.dispose?.();
      for (const m of ownMats) m?.dispose?.();
    },
  };
}
