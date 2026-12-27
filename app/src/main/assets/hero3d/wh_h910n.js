// SunPods hero: Sony WH-H910N (h.ear on 3 / YY2940) two-tone over-ear ANC headphones (soft pouch only, NO hard case).
// Class-A Blender 5.3 CAD + AgX-Punchy calibrated patched() studio PBR shaders matching all 5 official two-tone colorways:
// - Post-AgX Punchy Chroma/Look restoration on Red & Orange so Sony's vivid cherry-crimson (#D2222C -> #FD4A47) and
//   luminous coral-orange (#FD855F -> #FEA78B) hit 1:1 studio pixel parity instead of AgX's default brick/terracotta washout!
// - Velvety soft-touch matte Black polycarbonate + +25% scaled structured isometric architectural embossing ONLY on Black.
// - Smooth satin protein-leather earpads on Red/Blue/Ash Green; smooth icy mint-sage + isotropic coral flecks on Orange.
// - Light silver-grey inner L/R marks consistent with outer SONY ink, and subtle metallic hinge screw heads.
import { clamp01, createSonyWordmarkTexture, createLRMarkTexture } from './earbud_common.js';

const HP_URL = new URL('./wh_h910n/wh_h910n_hp.glb', import.meta.url).href;

// Every finish key is a numeric 3-tuple so hero3d.js color crossfades interpolate smoothly with ZERO NaN/pops!
// chromaLook: [satBoost, gainBoost, coolCrimsonShift] applied cleanly post-AgX strictly on shell materials!
const FINISHES = {
  black: {
    shell: [0.019, 0.019, 0.0195],        // Deep rich neutral obsidian-charcoal velvety matte (continuous island+bevel!)
    crevice: [0.018, 0.018, 0.020],
    leather: [0.012, 0.012, 0.0125],      // Deep rich velvety-satin black protein leather
    leatherSheen: [0.048, 0.048, 0.050],
    scrim: [0.012, 0.012, 0.013],
    logo: [0.92, 0.93, 0.95],             // Crisp bright satin pearl-silver SONY
    logoEmissive: [0.18, 0.18, 0.19],
    nfc: [0.24, 0.24, 0.25],
    lrMark: [0.34, 0.35, 0.36],
    usb: [0.036, 0.038, 0.042],
    padStyle: [1.0, 0.0, 0.0],            // 1 = structured isometric architectural embossing ONLY on Black
    chromaLook: [1.00, 1.00, 0.00],
  },
  red: {
    shell: [0.38, 0.0008, 0.0085],        // Deep rich Sony studio crimson-ruby (#AF1525-#BD1F2A, zero bright tomato!)
    crevice: [0.065, 0.0003, 0.0018],     // Self-tinted deep ruby hairline (NEVER heavy black trench!)
    leather: [0.010, 0.010, 0.0105],      // Deep rich matte-satin black protein leather
    leatherSheen: [0.040, 0.038, 0.040],
    scrim: [0.010, 0.009, 0.010],
    logo: [0.002, 0.002, 0.0025],         // Crisp SOLID MATTE BLACK SONY ink on Red WH-H910N/RM!
    logoEmissive: [0.0, 0.0, 0.0],
    nfc: [0.072, 0.0004, 0.002],
    lrMark: [0.010, 0.002, 0.003],        // Matches Red's matte black ink
    usb: [0.030, 0.030, 0.033],
    padStyle: [0.0, 0.0, 0.0],
    chromaLook: [1.34, 0.90, 0.34],       // Perceptual sRGB-space deep crimson-ruby restoration (#AF1525 -> #DA2833!)
  },
  blue: {
    shell: [0.022, 0.056, 0.102],         // Rich Sony slate petrol-navy
    crevice: [0.008, 0.020, 0.036],       // Subtle self-tinted deep navy hairline
    leather: [0.168, 0.232, 0.218],       // Smooth muted eucalyptus / sage-grey satin protein leather
    leatherSheen: [0.26, 0.33, 0.31],
    scrim: [0.014, 0.016, 0.016],
    logo: [0.76, 0.80, 0.82],
    logoEmissive: [0.11, 0.12, 0.12],
    nfc: [0.008, 0.020, 0.038],
    lrMark: [0.58, 0.62, 0.65],           // Light grey matching outer SONY mark
    usb: [0.034, 0.040, 0.048],
    padStyle: [0.0, 0.0, 0.0],
    chromaLook: [1.04, 1.00, 0.00],
  },
  green: {
    shell: [0.170, 0.178, 0.106],         // Warm Sony olive-khaki Ash Green
    crevice: [0.058, 0.062, 0.036],       // Subtle self-tinted deep olive hairline
    leather: [0.58, 0.34, 0.23],          // Warm supple satin rosy-peach / blush leatherette
    leatherSheen: [0.70, 0.46, 0.34],
    scrim: [0.014, 0.015, 0.013],
    logo: [0.80, 0.81, 0.78],
    logoEmissive: [0.11, 0.11, 0.11],
    nfc: [0.052, 0.056, 0.032],
    lrMark: [0.70, 0.72, 0.68],           // Light grey matching outer SONY mark (P1 #4!)
    usb: [0.036, 0.038, 0.032],
    padStyle: [0.0, 0.0, 0.0],
    chromaLook: [1.04, 1.00, 0.00],
  },
  orange: {
    shell: [1.18, 0.165, 0.056],          // Vibrant luminous coral-orange (#F9885F face -> #FFAA8F arm!)
    crevice: [0.30, 0.050, 0.018],        // Subtle self-tinted warm coral hairline (NEVER thick black line!)
    leather: [0.46, 0.56, 0.53],          // Smooth luminous icy mint-sage terrazzo base (untouched per critic!)
    leatherSheen: [0.60, 0.70, 0.67],
    scrim: [0.014, 0.016, 0.016],
    logo: [0.94, 0.93, 0.92],
    logoEmissive: [0.18, 0.18, 0.18],
    nfc: [0.34, 0.046, 0.014],
    lrMark: [0.80, 0.80, 0.79],           // Light grey matching outer SONY mark (P1 #4!)
    usb: [0.040, 0.034, 0.030],
    padStyle: [2.0, 0.0, 0.0],            // 2 = smooth icy mint-sage + 100% isotropic delicate coral terrazzo flecks!
    chromaLook: [1.24, 1.11, 0.00],       // Perceptual sRGB-space vibrant coral-orange lift (#F9885F!)
  },
};

const KEYS = Object.keys(FINISHES.black);

const H910_PARS = /* glsl */`
uniform float uH9PadStyle;
uniform vec3 uH9ChromaLook;
float h9Hash3(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float h9Hash21(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float h9Noise3(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(h9Hash3(i + vec3(0,0,0)), h9Hash3(i + vec3(1,0,0)), f.x),
        mix(h9Hash3(i + vec3(0,1,0)), h9Hash3(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(h9Hash3(i + vec3(0,0,1)), h9Hash3(i + vec3(1,0,1)), f.x),
        mix(h9Hash3(i + vec3(0,1,1)), h9Hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
// Sony WH-H910N Black ONLY: +20% bolder structured repeating isometric-block geometric architectural embossing (014 & 017!)
float h9SonyIsoTile(vec2 p) {
  vec2 q = p * 1.40; // Crisp architectural block scale matching official 014.jpg at hero & ortho distance!
  float s = (q.x + q.y) * 0.3660254;
  vec2 g = vec2(q.x + s, q.y + s);
  vec2 i = floor(g);
  vec2 f = fract(g);
  float tri = step(f.x, f.y);
  vec2 triId = i * 2.0 + vec2(tri, 1.0 - tri);
  float e1 = min(f.x, 1.0 - f.x);
  float e2 = min(f.y, 1.0 - f.y);
  float e3 = abs(f.x - f.y) * 0.7071;
  float edgeD = min(min(e1, e2), e3);
  float border = smoothstep(0.056, 0.016, edgeD);
  float h = h9Hash21(triId + vec2(3.7, 9.1));
  float proj = (h < 0.333) ? f.x : ((h < 0.666) ? f.y : (f.x - f.y));
  float ribD = abs(fract(proj * 3.0) - 0.5);
  float ribs = smoothstep(0.145, 0.038, ribD) * smoothstep(0.02, 0.08, edgeD);
  return clamp(max(border, ribs * 0.90), 0.0, 1.0);
}
float h9GeoBlack(vec3 pos, vec3 nrm) {
  vec3 w = pow(abs(nrm), vec3(4.0));
  w /= max(w.x + w.y + w.z, 1e-4);
  return h9SonyIsoTile(pos.zy) * w.x + h9SonyIsoTile(pos.xy) * w.z + h9SonyIsoTile(pos.xz) * w.y;
}
// 100% ISOTROPIC surface-tangent sparse angular terrazzo flecks (Orange ONLY — ZERO stretching!)
vec2 h9TerrazzoIso(vec3 p, vec3 nrm, float scale, float density, float seed) {
  vec3 n = normalize(nrm);
  vec3 upRef = abs(n.y) < 0.88 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 t1 = normalize(cross(upRef, n));
  vec3 t2 = cross(n, t1);
  vec3 gp = p * scale;
  vec3 ip = floor(gp);
  vec3 fp = fract(gp);
  float bestMask = 0.0;
  float bestId = 0.0;
  for (int dz = -1; dz <= 1; dz++) {
    for (int dy = -1; dy <= 1; dy++) {
      for (int dx = -1; dx <= 1; dx++) {
        vec3 nb = vec3(float(dx), float(dy), float(dz));
        vec3 cell = ip + nb;
        float occ = h9Hash3(cell + vec3(seed, 3.1, 7.7));
        if (occ > density) continue;
        vec3 ctr = vec3(
          h9Hash3(cell + vec3(1.3, 2.7, seed)),
          h9Hash3(cell + vec3(5.9, seed, 1.7)),
          h9Hash3(cell + vec3(seed, 4.3, 8.9))
        ) * 0.64 + 0.18;
        vec3 d = fp - (nb + ctr);
        float sz = 0.132 + 0.112 * h9Hash3(cell + vec3(3.3, 9.7, seed));
        float dn = abs(dot(d, n));
        if (dn > sz * 1.45) continue;
        vec2 dp = vec2(dot(d, t1), dot(d, t2));
        float a1 = h9Hash3(cell + vec3(9.1, 2.3, seed)) * 6.28318;
        float a2 = a1 + 1.95 + h9Hash3(cell + vec3(4.7, 8.1, seed)) * 0.85;
        float a3 = a2 + 1.95 + h9Hash3(cell + vec3(2.9, 6.3, seed)) * 0.85;
        float p1 = dot(dp, vec2(cos(a1), sin(a1))) - sz;
        float p2 = dot(dp, vec2(cos(a2), sin(a2))) - sz * 0.82;
        float p3 = dot(dp, vec2(cos(a3), sin(a3))) - sz * 1.06;
        float p4 = abs(dot(dp, vec2(-sin(a1), cos(a1)))) - sz * 1.18;
        float sdf = max(max(p1, p2), max(p3, p4));
        float m = (1.0 - smoothstep(-0.016, 0.016, sdf)) * (1.0 - smoothstep(sz * 0.90, sz * 1.45, dn));
        if (m > bestMask) {
          bestMask = m;
          bestId = h9Hash3(cell + vec3(12.7, 5.1, seed));
        }
      }
    }
  }
  return vec2(bestMask, bestId);
}
`;

const H910_SHELL_COLOR = /* glsl */`
{
  float g = (h9Noise3(vObjPos * 62.0) - 0.5) * 0.010;
  diffuseColor.rgb = max(diffuseColor.rgb * (1.0 + g), vec3(0.0004));
}
`;
const H910_SHELL_BUMP = /* glsl */`
{
  float h = h9Noise3(vObjPos * 62.0);
  normal = bumpNormal(vViewPosition, normal, h, 0.00014);
}
`;

// Post-AgX Perceptual Studio Look strictly on painted shells (applied in sRGB-gamma perceptual space so Red & Orange
// match Sony's exact painted lacquer hues #BD1F2A / #F9885F with silky highlight rolloff and ZERO channel zero-clipping!)
const H910_SHELL_PUNCH = /* glsl */`
{
  float sat = uH9ChromaLook.x;
  float gain = uH9ChromaLook.y;
  float coolShift = uH9ChromaLook.z;
  if (abs(sat - 1.0) > 0.005 || abs(gain - 1.0) > 0.005 || abs(coolShift) > 0.001) {
    vec3 s = pow(max(gl_FragColor.rgb, vec3(0.0)), vec3(1.0 / 2.2));
    s *= gain;
    float lum = dot(s, vec3(0.2126, 0.7152, 0.0722));
    s = mix(vec3(lum), s, sat);
    // Gentle cool cherry-crimson shift on Red (eliminates AgX brick-orange cast while preserving real G>0 specular rolloff!)
    if (coolShift > 0.001) {
      float redDom = max(0.0, s.r - max(s.g, s.b));
      s.g = max(s.g * 0.62, s.g - redDom * coolShift * 0.22);
      s.b = s.b + redDom * coolShift * 0.025;
    }
    gl_FragColor.rgb = pow(clamp(s, 0.0, 1.0), vec3(2.2));
  }
}
`;

const H910_PAD_COLOR = /* glsl */`
{
  if (uH9PadStyle > 0.5 && uH9PadStyle < 1.5) {
    // Black ONLY: +25% scaled structured Sony isometric architectural embossing with crisper land-vs-groove contrast!
    float pat = h9GeoBlack(vObjPos, normalize(vObjN));
    diffuseColor.rgb *= mix(1.10, 0.68, pat);
  } else if (uH9PadStyle > 1.5) {
    vec3 nObj = normalize(vObjN);
    vec2 tzMed = h9TerrazzoIso(vObjPos, nObj, 2.45, 0.165, 1.7);
    vec2 tzSml = h9TerrazzoIso(vObjPos + vec3(4.1, 2.3, 6.7), nObj, 4.40, 0.185, 5.3);
    if (tzMed.x > 0.02) {
      float id = tzMed.y;
      vec3 chipCol = id > 0.22 ? vec3(0.98, 0.16, 0.024) : vec3(0.20, 0.39, 0.36);
      diffuseColor.rgb = mix(diffuseColor.rgb, chipCol, tzMed.x * 0.95);
    }
    if (tzSml.x > 0.02) {
      float id = tzSml.y;
      vec3 chipCol = id > 0.26 ? vec3(1.00, 0.18, 0.030) : vec3(0.24, 0.42, 0.39);
      diffuseColor.rgb = mix(diffuseColor.rgb, chipCol, tzSml.x * 0.90);
    }
  }
}
`;

const H910_PAD_BUMP = /* glsl */`
{
  float h = h9Noise3(vObjPos * 48.0) * 0.58 + h9Noise3(vObjPos * 98.0) * 0.32;
  float ang = atan(vObjPos.y, vObjPos.z);
  float pleat = sin(ang * 22.0 + h9Noise3(vObjPos * 1.5) * 3.4) * 0.5 + 0.5;
  float innerMask = smoothstep(3.05, 1.75, length(vObjPos.yz));
  h += pleat * innerMask * 0.18;
  float bumpStr = 0.00028;
  if (uH9PadStyle > 0.5 && uH9PadStyle < 1.5) {
    float pat = h9GeoBlack(vObjPos, normalize(vObjN));
    h -= pat * 1.05;
    bumpStr = 0.00054;
  }
  normal = bumpNormal(vViewPosition, normal, h, bumpStr);
}
`;

const H910_PAD_ROUGH = /* glsl */`
{
  if (uH9PadStyle > 0.5 && uH9PadStyle < 1.5) {
    float pat = h9GeoBlack(vObjPos, normalize(vObjN));
    roughnessFactor = clamp(mix(0.42, 0.78, pat), 0.30, 0.92);
  } else {
    float micro = (h9Noise3(vObjPos * 34.0) - 0.5) * 0.04;
    roughnessFactor = clamp(0.45 + micro, 0.36, 0.65);
  }
}
`;

const H910_SCRIM_WEAVE = /* glsl */`
{
  vec2 sp = vec2(vObjPos.z, vObjPos.y) * 38.0;
  float w = (sin(sp.x * 3.14159) * 0.5 + 0.5) * 0.5 + (sin(sp.y * 3.14159) * 0.5 + 0.5) * 0.5;
  diffuseColor.rgb *= mix(0.84, 1.16, w);
}
`;

const SHELL_BOUNCE_AFTER = /* glsl */`
#ifdef USE_AOMAP
{
  float spAo = (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0;
  reflectedLight.directDiffuse *= mix(1.0, spAo, 0.78);
  reflectedLight.directSpecular *= mix(1.0, spAo, 0.62);
}
#endif
{
  float downFill = smoothstep(0.35, -0.75, normal.y);
  float frontFill = smoothstep(0.26, 0.96, normal.z);
  float cMax = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
  float cMin = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
  float isChroma = smoothstep(0.06, 0.24, cMax - cMin);
  // Balanced continuous front-to-bevel studio fill so Black's flat oval faceplate & angled bevel read as ONE unified
  // single-piece matte black shell in side profile (matching 017.jpg with zero dark-patch dropoff!)
  float kDown = mix(0.16, 0.12, isChroma);
  float kFront = mix(0.34, 0.08, isChroma);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * (kDown * downFill + kFront * frontFill);
}
`;

const LEATHER_BOUNCE_AFTER = /* glsl */`
#ifdef USE_AOMAP
{
  float spAo = (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0;
  reflectedLight.directDiffuse *= mix(1.0, spAo, 0.68);
  reflectedLight.directSpecular *= mix(1.0, spAo, 0.52);
}
#endif
{
  float downFill = smoothstep(0.32, -0.72, normal.y);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * (0.20 * downFill);
}
`;

const DIRECT_AO_AFTER = /* glsl */`
#ifdef USE_AOMAP
{
  float spAo = (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0;
  reflectedLight.directDiffuse *= mix(1.0, spAo, 0.72);
  reflectedLight.directSpecular *= mix(1.0, spAo, 0.56);
}
#endif
`;

function createNfcMarkTexture(THREE) {
  const sz = 256;
  const cv = document.createElement('canvas');
  cv.width = sz; cv.height = sz;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 20;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.roundRect(24, 24, sz - 48, sz - 48, 44);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(84, 180);
  ctx.lineTo(84, 82);
  ctx.quadraticCurveTo(84, 70, 96, 80);
  ctx.lineTo(160, 174);
  ctx.quadraticCurveTo(172, 186, 172, 174);
  ctx.lineTo(172, 76);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

export function createWHH910N(ctx) {
  const { THREE, loader: gltfLoader, smooth, patched } = ctx;
  const rad = (d) => d * Math.PI / 180;
  const ownGeos = [], ownMats = [], ownTextures = [];
  const trackMat = (m) => { ownMats.push(m); return m; };
  const trackTex = (t) => { ownTextures.push(t); return t; };

  const sonyTex = trackTex(createSonyWordmarkTexture(THREE, false, false));
  const nfcTex = trackTex(createNfcMarkTexture(THREE));
  const markLTex = trackTex(createLRMarkTexture(THREE, 'L', false));
  const markRTex = trackTex(createLRMarkTexture(THREE, 'R', false));
  const uPadStyle = { value: 1.0 };
  const uChromaLook = { value: new THREE.Vector3(1.0, 1.0, 0.0) };

  const budsRoot = new THREE.Group();
  const hpSpin = new THREE.Group();
  budsRoot.add(hpSpin);
  const hpHolder = new THREE.Group();
  hpHolder.scale.setScalar(0.200);
  hpHolder.position.y = 0.02;
  hpHolder.rotation.set(0, rad(-48), 0, 'YXZ');
  hpSpin.add(hpHolder);

  const kaseRoot = new THREE.Group();
  kaseRoot.visible = false;
  const kase = { root: kaseRoot, spin: new THREE.Group(), base: null, lid: new THREE.Group(), anchors: [] };
  const MATS = { shells: [], crevices: [], leathers: [], lrMarks: [] };
  let hbGroup = null, foldL = null, foldR = null, barrelL = null, barrelR = null;
  let lastFinish = finishCopy('black');

  function upgradeMaterial(orig) {
    const name = ((orig && orig.name) || '').replace(/\.\d+$/, '');
    const ao = orig && orig.aoMap ? orig.aoMap : null;

    if (name === 'MAT_H910_Logo') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: sonyTex, transparent: true, alphaTest: 0.12, opacity: 1.0,
        roughness: 0.30, metalness: 0.24, specularIntensity: 0.38,
        emissive: 0x000000, emissiveMap: sonyTex, emissiveIntensity: 1.0,
        depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), 'h910-logo', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.logo = m;
      return m;
    }
    if (name === 'MAT_H910_NfcMark') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: nfcTex, transparent: true, alphaTest: 0.10, opacity: 0.80,
        roughness: 0.48, specularIntensity: 0.18,
        depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), 'h910-nfc', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.nfc = m;
      return m;
    }
    if (name === 'MAT_H910_MarkL' || name === 'MAT_H910_MarkR') {
      const isL = name === 'MAT_H910_MarkL';
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: isL ? markLTex : markRTex, transparent: true, alphaTest: 0.10, opacity: 0.88,
        roughness: 0.46, specularIntensity: 0.20,
        depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), isL ? 'h910-mark-l' : 'h910-mark-r', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.lrMarks.push(m);
      return m;
    }
    if (name === 'MAT_H910_Crevice') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x101114, roughness: 0.72, metalness: 0.0,
        specularIntensity: 0.08, envMapIntensity: 0.48,
      }), 'h910-crevice', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.crevices.push(m);
      return m;
    }
    if (name === 'MAT_H910_HingeScrew') {
      // Subtle dark gunmetal satin-metallic pan-head screw catching studio glint inside L/R hinge bays (011.jpg!)
      return trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x26292e, roughness: 0.30, metalness: 0.82, specularIntensity: 0.72, envMapIntensity: 1.25,
      }), 'h910-hinge-screw', {}, {}, { vertex: false, rim: false, aces: true }));
    }
    if (name === 'MAT_H910_HeadbandPad') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x1a1b1e, aoMap: ao, aoMapIntensity: ao ? 0.66 : 0.0,
        roughness: 0.44, metalness: 0.0, clearcoat: 0.02, clearcoatRoughness: 0.48,
        specularIntensity: 0.28, sheen: 0.16, sheenRoughness: 0.60,
        sheenColor: new THREE.Color(0.045, 0.045, 0.048), envMapIntensity: 0.54,
      }), 'h910-hb-pad', { uH9ChromaLook: uChromaLook }, {
        pars: H910_PARS,
        after: {
          color_fragment: H910_SHELL_COLOR,
          normal_fragment_maps: H910_SHELL_BUMP,
          aomap_fragment: SHELL_BOUNCE_AFTER,
          tonemapping_fragment: H910_SHELL_PUNCH,
        },
      }, { vertex: true, rim: false, aces: true }));
      MATS.shells.push(m);
      return m;
    }
    if (name === 'MAT_H910_Leather') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x1a1b1e, aoMap: ao, aoMapIntensity: ao ? 0.64 : 0.0,
        roughness: 0.45, metalness: 0.0, clearcoat: 0.0,
        specularIntensity: 0.28, sheen: 0.26, sheenRoughness: 0.58,
        sheenColor: new THREE.Color(0.048, 0.048, 0.050), envMapIntensity: 0.54,
      }), 'h910-leather', { uH9PadStyle: uPadStyle, uH9ChromaLook: uChromaLook }, {
        pars: H910_PARS,
        after: { color_fragment: H910_PAD_COLOR, roughnessmap_fragment: H910_PAD_ROUGH, normal_fragment_maps: H910_PAD_BUMP, aomap_fragment: LEATHER_BOUNCE_AFTER },
      }, { vertex: true, rim: false, aces: true }));
      MATS.leathers.push(m);
      return m;
    }
    if (name === 'MAT_H910_UsbBezel') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x1c1e22, roughness: 0.38, metalness: 0.72, envMapIntensity: 0.82,
      }), 'h910-usb', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.usb = m;
      return m;
    }
    if (name === 'MAT_H910_Led') {
      return trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x050608, roughness: 0.30, metalness: 0.05, clearcoat: 0.16, clearcoatRoughness: 0.24, envMapIntensity: 0.35,
      }), 'h910-led', {}, {}, { vertex: false, rim: false, aces: true }));
    }
    if (name === 'MAT_H910_Scrim' || name.includes('Dark')) {
      const isScrim = name === 'MAT_H910_Scrim';
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: isScrim ? 0x131416 : 0x090a0c, roughness: isScrim ? 0.90 : 0.68,
        aoMap: ao, aoMapIntensity: ao ? 0.80 : 0.0, envMapIntensity: 0.38,
      }), isScrim ? 'h910-scrim' : 'h910-dark', {}, {
        after: isScrim ? { color_fragment: H910_SCRIM_WEAVE, aomap_fragment: DIRECT_AO_AFTER } : { aomap_fragment: DIRECT_AO_AFTER },
      }, { vertex: isScrim, rim: false, aces: true }));
      if (isScrim) MATS.scrim = m;
      return m;
    }

    // Authentic Sony silky satin-matte painted polycarbonate shell with post-AgX Punchy chroma preservation!
    const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
      name, color: 0x202123, aoMap: ao, aoMapIntensity: ao ? 0.70 : 0.0,
      roughness: 0.35, metalness: 0.0, clearcoat: 0.06, clearcoatRoughness: 0.38,
      ior: 1.48, specularIntensity: 0.42, envMapIntensity: 0.64,
    }), 'h910-shell', { uH9ChromaLook: uChromaLook }, {
      pars: H910_PARS,
      after: {
        color_fragment: H910_SHELL_COLOR,
        normal_fragment_maps: H910_SHELL_BUMP,
        aomap_fragment: SHELL_BOUNCE_AFTER,
        tonemapping_fragment: H910_SHELL_PUNCH,
      },
    }, { vertex: true, rim: false, aces: true }));
    MATS.shells.push(m);
    return m;
  }

  function applyFinish(f) {
    lastFinish = f;
    if (f.padStyle) uPadStyle.value = f.padStyle[0];
    if (f.chromaLook) uChromaLook.value.set(f.chromaLook[0], f.chromaLook[1], f.chromaLook[2]);
    const cMax = Math.max(f.shell[0], f.shell[1], f.shell[2]);
    const cMin = Math.min(f.shell[0], f.shell[1], f.shell[2]);
    const chroma = cMax - cMin;
    const isBlack = cMax < 0.04;
    // Calibrated specular finish per colorway:
    // - Black: velvety soft-touch matte with reduced grazing Fresnel so flat island + bevel read seamlessly continuous!
    // - Vivid Red/Orange: subtly tinted dielectric specular so studio sheen glows rich crimson/coral without white wash!
    // - Blue/Ash Green: velvety satin-matte sheen softening the top headband crown highlight (matching 013_04491.jpg!)
    const shellEnv = isBlack ? 0.44 : (chroma > 0.26 ? 0.42 : 0.54);
    const shellRough = isBlack ? 0.44 : (chroma > 0.26 ? 0.36 : 0.40);
    const shellCoat = isBlack ? 0.02 : (chroma > 0.26 ? 0.05 : 0.03);
    const shellSpecInt = isBlack ? 0.28 : (chroma > 0.26 ? 0.38 : 0.34);
    for (const sm of MATS.shells) {
      sm.color.setRGB(...f.shell);
      const isHbPad = sm.name === 'MAT_H910_HeadbandPad';
      sm.envMapIntensity = isHbPad ? shellEnv * 0.80 : shellEnv;
      if (!isHbPad) {
        sm.roughness = shellRough;
        sm.clearcoat = shellCoat;
        sm.specularIntensity = shellSpecInt;
        if (chroma > 0.26) {
          // Tint specular slightly toward shell hue so glossy sheen stays saturated like Sony satin-lacquer!
          sm.specularColor.setRGB(
            0.78 + 0.22 * Math.min(1.0, f.shell[0]),
            0.78 + 0.22 * Math.min(1.0, f.shell[1]),
            0.78 + 0.22 * Math.min(1.0, f.shell[2]),
          );
        } else {
          sm.specularColor.setRGB(1.0, 1.0, 1.0);
        }
      }
    }
    if (f.crevice) for (const cr of MATS.crevices) cr.color.setRGB(...f.crevice);
    for (const lm of MATS.leathers) {
      lm.color.setRGB(...f.leather);
      if (lm.sheenColor && f.leatherSheen) lm.sheenColor.setRGB(...f.leatherSheen);
    }
    if (MATS.scrim) MATS.scrim.color.setRGB(...f.scrim);
    if (MATS.logo) {
      MATS.logo.color.setRGB(...f.logo);
      if (MATS.logo.emissive && f.logoEmissive) MATS.logo.emissive.setRGB(...f.logoEmissive);
      const isDarkInk = f.logo[0] < 0.05 && f.logo[1] < 0.05 && f.logo[2] < 0.05;
      MATS.logo.metalness = isDarkInk ? 0.0 : 0.28;
      MATS.logo.roughness = isDarkInk ? 0.44 : 0.28;
      MATS.logo.specularIntensity = isDarkInk ? 0.12 : 0.42;
    }
    if (MATS.nfc) MATS.nfc.color.setRGB(...f.nfc);
    if (f.lrMark) for (const lr of MATS.lrMarks) lr.color.setRGB(...f.lrMark);
    if (MATS.usb) MATS.usb.color.setRGB(...f.usb);
  }

  const ready = new Promise((res, rej) => gltfLoader.load(HP_URL, res, undefined, rej)).then((hpGltf) => {
    const map = new Map();
    hpGltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      ownGeos.push(o.geometry);
      const orig = o.material;
      const key = ((orig && orig.name) || 'MAT_H910_Shell').replace(/\.\d+$/, '');
      if (!map.has(key)) {
        const up = upgradeMaterial(orig);
        map.set(key, up);
        if (orig && orig !== up) orig.dispose();
      }
      o.material = map.get(key);
    });
    hpHolder.add(hpGltf.scene);
    const rootScene = hpGltf.scene;
    const leftFoldNames = new Set([
      'H910_Yoke_L', 'H910_Cup_L', 'H910_Earpad_L', 'H910_Baffle_L', 'H910_Scrim_L',
      'H910_NfcMark', 'H910_AudioJack', 'H910_CustomBtn', 'H910_Led', 'H910_PowerBtn',
      'H910_UsbBezel', 'H910_UsbTongue', 'H910_TactileDot_L',
    ]);
    const rightFoldNames = new Set([
      'H910_Yoke_R', 'H910_Cup_R', 'H910_Earpad_R', 'H910_Baffle_R', 'H910_Scrim_R',
    ]);
    const hbNames = new Set([
      'H910_Headband', 'H910_HeadbandPad', 'H910_HingeKnuckle_L', 'H910_HingeKnuckle_R',
      'H910_HingeScrew_L', 'H910_HingeScrew_R', 'H910_Logo_L', 'H910_Logo_R',
      'H910_LRMark_L', 'H910_LRMark_R',
    ]);
    const leftNodes = [];
    const rightNodes = [];
    const hbNodes = [];
    rootScene.traverse((o) => {
      if (leftFoldNames.has(o.name)) leftNodes.push(o);
      else if (rightFoldNames.has(o.name)) rightNodes.push(o);
      else if (hbNames.has(o.name)) hbNodes.push(o);
    });
    hbGroup = new THREE.Group();
    hbGroup.name = 'H910_HeadbandGroup';
    foldL = new THREE.Group();
    foldL.name = 'H910_FoldPivot_L';
    foldL.position.set(8.22, 1.56, 0);
    foldR = new THREE.Group();
    foldR.name = 'H910_FoldPivot_R';
    foldR.position.set(-8.22, 1.56, 0);
    rootScene.add(hbGroup, foldL, foldR);
    rootScene.updateMatrixWorld(true);
    for (const n of hbNodes) hbGroup.attach(n);
    for (const n of leftNodes) foldL.attach(n);
    for (const n of rightNodes) foldR.attach(n);
    const barrelGeo = new THREE.CylinderGeometry(0.42, 0.42, 2.18, 28);
    barrelGeo.rotateX(Math.PI / 2);
    ownGeos.push(barrelGeo);
    const barrelMat = trackMat(patched(new THREE.MeshPhysicalMaterial({
      name: 'MAT_H910_HingeBarrel', color: 0x202123,
      roughness: 0.44, metalness: 0.0, clearcoat: 0.02, clearcoatRoughness: 0.46,
      ior: 1.48, specularIntensity: 0.28, envMapIntensity: 0.44,
    }), 'h910-barrel', { uH9ChromaLook: uChromaLook }, {
      pars: H910_PARS,
      after: {
        color_fragment: H910_SHELL_COLOR,
        normal_fragment_maps: H910_SHELL_BUMP,
        tonemapping_fragment: H910_SHELL_PUNCH,
      },
    }, { vertex: true, rim: false, aces: true }));
    MATS.shells.push(barrelMat);
    barrelL = new THREE.Mesh(barrelGeo, barrelMat);
    barrelL.name = 'H910_HingeBarrel_L';
    barrelL.position.set(0.04, 0.02, 0);
    barrelL.visible = false;
    barrelR = new THREE.Mesh(barrelGeo, barrelMat);
    barrelR.name = 'H910_HingeBarrel_R';
    barrelR.position.set(-0.04, 0.02, 0);
    barrelR.visible = false;
    foldL.add(barrelL);
    foldR.add(barrelR);
    applyFinish(lastFinish);
  });

  function finishCopy(name, from) {
    const src = from || FINISHES[name] || FINISHES.black;
    return Object.fromEntries(KEYS.map((k) => [k, src[k].slice()]));
  }

  function applyPose(st, active) {
    if (!active) { budsRoot.visible = false; kaseRoot.visible = false; return; }
    const p = typeof st.caseProgress === 'number' ? clamp01(st.caseProgress) : 0;
    const tL = smooth(clamp01(p / 0.56));
    const tR = smooth(clamp01((p - 0.36) / 0.50));
    const bell = Math.sin(Math.PI * clamp01(p / 0.60));
    const flexX = 1.0 + 0.18 * bell * bell;
    const reclineT = smooth(clamp01((p - 0.20) / 0.80));
    if (hbGroup) hbGroup.scale.set(flexX, 1, 1);
    if (foldL) {
      foldL.position.set(8.22 * flexX, 1.56, 0);
      foldL.rotation.z = rad(-70 * tL);
    }
    if (foldR) {
      foldR.position.set(-8.22 * flexX, 1.56, 0);
      foldR.rotation.z = rad(32 * tR);
    }
    if (barrelL) {
      const bL = smooth(clamp01((tL - 0.03) / 0.14));
      barrelL.visible = bL > 0.001;
      barrelL.scale.setScalar(Math.max(0.001, bL));
    }
    if (barrelR) {
      const bR = smooth(clamp01((tR - 0.03) / 0.14));
      barrelR.visible = bR > 0.001;
      barrelR.scale.setScalar(Math.max(0.001, bR));
    }
    hpHolder.rotation.set(rad(-42 * reclineT), rad(-48 + 34 * reclineT), rad(-4 * reclineT), 'YXZ');
    hpHolder.scale.setScalar(0.200 + 0.016 * reclineT);
    hpHolder.position.set(-0.12 * tL + 0.04 * reclineT, 0.02 - 0.28 * tL - 0.10 * tR + 0.04 * reclineT, 0);
    hpSpin.rotation.y = rad(st.angle);
    budsRoot.visible = true;
    kaseRoot.visible = false;
  }

  return {
    buds: { root: budsRoot },
    kase,
    handlesCaseProgress: true,
    precompileClosedBoth: false,
    FINISHES,
    KEYS,
    finishCopy,
    applyFinish,
    applyPose,
    LID_OPEN: 0,
    ready,
    warm: null,
    dispose() {
      for (const t of ownTextures) t?.dispose?.();
      for (const g of ownGeos) g?.dispose?.();
      for (const m of ownMats) m?.dispose?.();
    },
  };
}
