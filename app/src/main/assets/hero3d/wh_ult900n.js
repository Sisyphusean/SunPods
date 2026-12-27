// SunPods hero: Sony ULT WEAR (WH-ULT900N / YY2981) over-ear ANC headphones + openable woven zippered carry case.
// Class-A Blender 5.3 CAD + calibrated patched() studio PBR shaders (silky matte polymer, supple PU leatherette sheen,
// ballistic woven fabric case, iridescent holographic SONY & ULT typography, copper-red (R) / silver (L) badges, DIRECT_AO_AFTER).
import { SONY_WM_PATH, clamp01, createSonyWordmarkTexture } from './earbud_common.js';
import { createIridescentSonyTexture } from './headphone_common.js';

const HP_URL = new URL('./wh_ult900n/wh_ult900n_hp.glb', import.meta.url).href;
const CASE_URL = new URL('./wh_ult900n/wh_ult900n_case.glb', import.meta.url).href;

const FINISHES = {
  black: {
    shell: [0.017, 0.0175, 0.0175],
    touchPanel: [0.028, 0.0285, 0.029],
    crevice: [0.004, 0.0042, 0.0045],
    stowedPlat: [0.034, 0.036, 0.038],
    leather: [0.013, 0.0135, 0.0135],
    leatherSheen: [0.042, 0.044, 0.046],
    scrim: [0.012, 0.013, 0.014],
    mic: [0.034, 0.036, 0.038],
    ultBtn: [0.017, 0.0175, 0.0175],
    ultBezel: [0.004, 0.0045, 0.005],
    logoTint: [1.0, 1.0, 1.0],
    ctrlLabel: [0.92, 0.94, 0.96], // Clearly legible crisp silkscreen legend on Black (matching 07_black_button!)
    usb: [0.035, 0.038, 0.042],
    caseFabric: [0.0092, 0.0095, 0.0098],
    caseSpine: [0.0048, 0.0050, 0.0054], // Deep dark matte piping & rounded grosgrain spine framing 360-deg silhouette!
    caseFelt: [0.010, 0.0105, 0.011],
    caseZipper: [0.016, 0.017, 0.019], // Matte gunmetal coil teeth (ZERO bright white lid perimeter halo!)
    casePull: [0.84, 0.86, 0.90], // High-reflectance brushed chrome with rounded tube normals catching studio dark/bright glints!
    caseLogo: [0.0052, 0.0055, 0.0058],
  },
  off_white: {
    shell: [0.885, 0.865, 0.812],
    touchPanel: [0.765, 0.746, 0.700], // Authentic ~6% darker/warmer greige-taupe touch plateau (~RGB 200,197,191 vs 219,217,211!)
    crevice: [0.24, 0.232, 0.214],
    stowedPlat: [0.755, 0.738, 0.694],
    leather: [0.845, 0.826, 0.778],
    leatherSheen: [0.93, 0.915, 0.875],
    scrim: [0.56, 0.545, 0.512],
    mic: [0.86, 0.85, 0.815],
    ultBtn: [0.880, 0.860, 0.808],
    ultBezel: [0.36, 0.348, 0.324], // Tight soft warm recess (ZERO thick black trench!)
    logoTint: [1.0, 1.0, 1.0],
    ctrlLabel: [0.28, 0.275, 0.265],
    usb: [0.06, 0.06, 0.06],
    caseFabric: [0.885, 0.865, 0.812], // Warm stone-ivory melange (~RGB 219,217,211 matching Off White!)
    caseSpine: [0.72, 0.705, 0.662], // Smooth warm stone-taupe piping & grosgrain spine
    caseFelt: [0.60, 0.588, 0.556],
    caseZipper: [0.64, 0.63, 0.595],
    casePull: [0.84, 0.85, 0.86],
    caseLogo: [0.80, 0.782, 0.734], // Subtle tone-on-tone heat deboss (~15% darker than Off White fabric, NEVER dark ink!)
  },
  forest_gray: {
    shell: [0.042, 0.060, 0.048], // Enriched olive-slate Forest Gray (~RGB 70,80,74!)
    touchPanel: [0.052, 0.072, 0.058],
    crevice: [0.011, 0.016, 0.013],
    stowedPlat: [0.052, 0.072, 0.058],
    leather: [0.032, 0.046, 0.036], // Richer olive-charcoal pads (~RGB 62,70,65)
    leatherSheen: [0.088, 0.112, 0.094],
    scrim: [0.046, 0.062, 0.050],
    mic: [0.052, 0.068, 0.056],
    ultBtn: [0.042, 0.060, 0.048],
    ultBezel: [0.010, 0.015, 0.012],
    logoTint: [1.0, 1.0, 1.0],
    ctrlLabel: [0.90, 0.92, 0.90],
    usb: [0.06, 0.07, 0.065],
    caseFabric: [0.030, 0.043, 0.035],
    caseSpine: [0.016, 0.024, 0.019],
    caseFelt: [0.022, 0.032, 0.026],
    caseZipper: [0.024, 0.034, 0.028],
    casePull: [0.80, 0.82, 0.82],
    caseLogo: [0.019, 0.027, 0.022],
  },
};

const KEYS = Object.keys(FINISHES.black);

const ULT_SHADER_PARS = /* glsl */`
float ultHash3(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float ultNoise3(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(ultHash3(i + vec3(0,0,0)), ultHash3(i + vec3(1,0,0)), f.x),
        mix(ultHash3(i + vec3(0,1,0)), ultHash3(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(ultHash3(i + vec3(0,0,1)), ultHash3(i + vec3(1,0,1)), f.x),
        mix(ultHash3(i + vec3(0,1,1)), ultHash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
`;

const ULT_SHELL_COLOR = /* glsl */`
{
  float g = (ultNoise3(vObjPos * 58.0) - 0.5) * 0.008;
  diffuseColor.rgb = max(diffuseColor.rgb * (1.0 + g), vec3(0.002));
}
`;

const ULT_SHELL_BUMP = /* glsl */`
{
  float h = ultNoise3(vObjPos * 58.0);
  normal = bumpNormal(vViewPosition, normal, h, 0.00018);
}
`;

const ULT_LEATHER_BUMP = /* glsl */`
{
  // Smooth fine silky PU leatherette micro-grain (ZERO pebbled chalk noise or wavy ridge creases!)
  float h = ultNoise3(vObjPos * 42.0) * 0.65 + ultNoise3(vObjPos * 96.0) * 0.35;
  normal = bumpNormal(vViewPosition, normal, h, 0.00028);
}
`;

// Fine tightly-packed staggered-hex micro-perforations in Z-Y cup plane (ZERO stretched X-axis zebra stripes!)
const ULT_MIC_PERF_COLOR = /* glsl */`
{
  vec2 mp = vec2(vObjPos.z, vObjPos.y) * 16.5;
  vec2 r = vec2(1.0, 1.73205);
  vec2 h = r * 0.5;
  vec2 a = mod(mp, r) - h;
  vec2 b = mod(mp - h, r) - h;
  vec2 gv = dot(a, a) < dot(b, b) ? a : b;
  float dotHole = smoothstep(0.24, 0.35, length(gv));
  diffuseColor.rgb *= mix(0.14, 1.10, dotHole);
}
`;
const ULT_MIC_PERF_BUMP = /* glsl */`
{
  vec2 mp = vec2(vObjPos.z, vObjPos.y) * 16.5;
  vec2 r = vec2(1.0, 1.73205);
  vec2 h = r * 0.5;
  vec2 a = mod(mp, r) - h;
  vec2 b = mod(mp - h, r) - h;
  vec2 gv = dot(a, a) < dot(b, b) ? a : b;
  float holeH = smoothstep(0.22, 0.36, length(gv));
  normal = bumpNormal(vViewPosition, normal, holeH, 0.0016);
}
`;

// Coarse gritty isotropic random-heathered salt-and-pepper melange ballistic cloth (ZERO mathematical diagonal stripes or moire!)
const ULT_FABRIC_PARS = ULT_SHADER_PARS + /* glsl */`
float ultTwillSample(vec2 uv) {
  vec2 p = uv * 24.0;
  // Multi-octave isotropic random yarn grit + broken melange slubs (matches 19_acc2.png gritty ballistic canvas!)
  float gritFine = (ultHash3(floor(vec3(p * 2.1, 3.1))) - 0.5) * 0.42;
  float gritMed  = (ultHash3(floor(vec3(p * 1.05, 7.3))) - 0.5) * 0.30;
  float slub     = (ultNoise3(vec3(p * 0.45, 1.7)) - 0.5) * 0.24;
  // Very subtle broken weave micro-structure (15% weight -> ZERO corduroy diagonal striping!)
  float broken   = (sin((p.x + p.y + slub * 4.0) * 3.14159) * 0.5 + 0.5) * 0.14;
  return clamp(0.94 + gritFine + gritMed + slub + broken, 0.46, 1.54);
}
float ultTwill3D(vec3 pos, vec3 nrm) {
  vec3 w = pow(abs(nrm), vec3(4.0));
  w /= max(w.x + w.y + w.z, 1e-4);
  return ultTwillSample(pos.xz) * w.y + ultTwillSample(pos.xy) * w.z + ultTwillSample(pos.zy) * w.x;
}
`;
const ULT_FABRIC_COLOR = /* glsl */`
{
  // TRUE OBJECT-SPACE normal via screen-space derivatives of vObjPos (immune to caseHolder rotation -> ZERO vertical stripes!)
  vec3 objN = normalize(cross(dFdx(vObjPos), dFdy(vObjPos)));
  float weaveShade = ultTwill3D(vObjPos, objN);
  diffuseColor.rgb = max(diffuseColor.rgb * weaveShade, vec3(0.0008));
}
`;
const ULT_FABRIC_BUMP = /* glsl */`
{
  vec3 objN = normalize(cross(dFdx(vObjPos), dFdy(vObjPos)));
  float h = ultTwill3D(vObjPos, objN);
  float grazing = smoothstep(0.08, 0.45, abs(dot(normalize(vNormal), normalize(vViewPosition))));
  normal = bumpNormal(vViewPosition, normal, h, 0.0024 * grazing);
}
`;
// Fine matte parallel grosgrain ribbon texture for 12 o'clock spine hinge tab (ZERO dome waffle!)
const ULT_SPINE_COLOR = /* glsl */`
{
  float rib = sin(vObjPos.x * 68.0) * 0.5 + 0.5;
  float micro = (ultNoise3(vObjPos * 45.0) - 0.5) * 0.06;
  diffuseColor.rgb = max(diffuseColor.rgb * (mix(0.92, 1.08, rib) + micro), vec3(0.0008));
}
`;
const ULT_SPINE_BUMP = /* glsl */`
{
  float h = sin(vObjPos.x * 68.0) * 0.5 + 0.5;
  normal = bumpNormal(vViewPosition, normal, h, 0.0007);
}
`;
// Crisp lit metallic-charcoal zipper coil teeth framed inside dark woven tape
const ULT_ZIP_TEETH_COLOR = /* glsl */`
{
  float ang = atan(vObjPos.z, vObjPos.x);
  float tooth = sin(ang * 460.0) * 0.5 + 0.5;
  diffuseColor.rgb *= mix(0.55, 1.55, tooth);
}
`;
const ULT_ZIP_TEETH_BUMP = /* glsl */`
{
  float ang = atan(vObjPos.z, vObjPos.x);
  float h = sin(ang * 460.0) * 0.5 + 0.5;
  float grazing = smoothstep(0.10, 0.46, abs(dot(normalize(vNormal), normalize(vViewPosition))));
  normal = bumpNormal(vViewPosition, normal, h, 0.0020 * grazing);
}
`;
// Crisp non-moire diagonal knitted charcoal tricot fleece interior (clearly visible woven knit matching 18_acc1.png!)
const ULT_FELT_COLOR = /* glsl */`
{
  vec3 d1 = vec3((vObjPos.x + vObjPos.z) * 24.0, (vObjPos.x - vObjPos.z) * 6.5, vObjPos.y * 14.0);
  vec3 d2 = vec3((vObjPos.x - vObjPos.z) * 22.0, (vObjPos.x + vObjPos.z) * 18.0, vObjPos.y * 14.0);
  float knit = ultNoise3(d1) * 0.62 + ultNoise3(d2) * 0.24 + ultNoise3(vObjPos * 42.0) * 0.14;
  diffuseColor.rgb = max(diffuseColor.rgb * mix(0.70, 1.32, knit), vec3(0.0010));
}
`;
const ULT_FELT_BUMP = /* glsl */`
{
  vec3 d1 = vec3((vObjPos.x + vObjPos.z) * 24.0, (vObjPos.x - vObjPos.z) * 6.5, vObjPos.y * 14.0);
  float h = ultNoise3(d1) * 0.70 + ultNoise3(vObjPos * 42.0) * 0.30;
  normal = bumpNormal(vViewPosition, normal, h, 0.0018);
}
`;

// Direct AO + calibrated directional studio bounce fill (stronger seam depth & sculpting on Off White!)
const DIRECT_AO_AFTER = /* glsl */`
#ifdef USE_AOMAP
{
  float spAo = (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0;
  reflectedLight.directDiffuse *= mix(1.0, spAo, 0.72);
  reflectedLight.directSpecular *= mix(1.0, spAo, 0.58);
}
#endif
`;
const LEATHER_BOUNCE_AFTER = /* glsl */`
#ifdef USE_AOMAP
{
  float spAo = (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0;
  reflectedLight.directDiffuse *= mix(1.0, spAo, 0.60);
  reflectedLight.directSpecular *= mix(1.0, spAo, 0.45);
}
#endif
{
  float downFill = smoothstep(0.30, -0.70, normal.y);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * (0.36 * downFill);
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
  float downFill = smoothstep(0.25, -0.75, normal.y);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * (0.24 * downFill);
}
`;

// Subtle woven cloth micro-grain for inner earpad acoustic scrims (ZERO flat smooth disc!)
const ULT_SCRIM_COLOR = /* glsl */`
{
  vec2 sp = vObjPos.yz * 48.0;
  float w = (sin(sp.x * 3.14159) * 0.5 + 0.5) * 0.5 + (sin(sp.y * 3.14159) * 0.5 + 0.5) * 0.5;
  diffuseColor.rgb *= mix(0.86, 1.14, w);
}
`;

function createIridescentUltLabelTexture(THREE) {
  // Luminous Sony thin-film pearl / lavender / rose-pink / silver / sky-blue / mint holographic rainbow!
  const w = 512, h = 256;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  const grad = ctx.createLinearGradient(30, 20, w - 30, h - 20);
  grad.addColorStop(0.00, '#ffd4f4');
  grad.addColorStop(0.20, '#c8a6ff');
  grad.addColorStop(0.42, '#eef6ff');
  grad.addColorStop(0.64, '#70dcff');
  grad.addColorStop(0.84, '#a8ffe6');
  grad.addColorStop(1.00, '#ffb6ea');
  ctx.fillStyle = grad;
  ctx.font = '900 172px "Arial Black", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ULT', w * 0.5, h * 0.52);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

function createCaseDebossSonyTexture(THREE) {
  // Subtle true tone-on-tone 3D heat deboss: gentle recessed shade + soft warm bottom-rim catchlight (NEVER dark ink!)
  const w = 1024, h = 256;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  const padX = w * 0.08;
  const scale = (w - padX * 2) / 1280;
  const drawH = 225.28 * scale;
  const path = typeof Path2D !== 'undefined' ? new Path2D(SONY_WM_PATH) : null;
  const drawPath = (ox, oy, style, alpha = 1.0, blur = 0) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    if (blur > 0) ctx.filter = `blur(${blur}px)`;
    ctx.translate(padX + ox, (h - drawH) * 0.5 + oy);
    ctx.scale(scale, scale);
    ctx.fillStyle = style;
    if (path) ctx.fill(path);
    else { ctx.font = '700 210px Georgia, serif'; ctx.fillText('SONY', 40, 195); }
    ctx.restore();
  };
  // Soft warm bottom-edge catchlight showing recessed cavity wall
  drawPath(0, 5.0, '#ffffff', 0.42, 2.4);
  // Subtle recessed floor tone (modulated by colorway caseLogo)
  drawPath(0, 0, '#d0d0d0', 0.85, 0.8);
  // Soft recessed top-inner shadow lip
  drawPath(0, -3.5, '#686868', 0.52, 2.0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

function createCircleBadgeTexture(THREE, letter, colorHex) {
  // Real Sony filled terracotta (R) / silver (L) circular disc with crisp transparent knockout letter!
  const sz = 256;
  const cv = document.createElement('canvas');
  cv.width = sz; cv.height = sz;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);
  ctx.fillStyle = colorHex;
  ctx.beginPath();
  ctx.arc(sz * 0.5, sz * 0.5, sz * 0.44, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000000';
  ctx.font = '700 128px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, sz * 0.5, sz * 0.53);
  ctx.globalCompositeOperation = 'source-over';
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

function createMicGrilleTextures(THREE) {
  // Crisp radial-concentric curved rows of clean punched circular holes strictly inside D-perimeter (ZERO clipped edge holes!)
  const w = 1024, h = 512;
  const cvC = document.createElement('canvas');
  cvC.width = w; cvC.height = h;
  const cc = cvC.getContext('2d');
  cc.fillStyle = '#ecece9';
  cc.fillRect(0, 0, w, h);

  const cvB = document.createElement('canvas');
  cvB.width = w; cvB.height = h;
  const cb = cvB.getContext('2d');
  cb.fillStyle = '#f2f2f2';
  cb.fillRect(0, 0, w, h);

  const rows = 9;
  const maxCols = 24;
  for (let r = 0; r < rows; r++) {
    const v = 0.08 + 0.84 * (r / (rows - 1));
    const nCol = Math.max(10, Math.round(maxCols * (0.42 + 0.58 * Math.sqrt(v))));
    const stag = (r % 2) * 0.5;
    for (let c = 0; c < nCol; c++) {
      const u = 0.06 + 0.88 * ((c + 0.5 + stag * 0.45) / (nCol + 0.4));
      if (u < 0.065 || u > 0.935) continue;
      const px = u * w;
      const py = v * h;
      const rad = 11.2;
      cc.fillStyle = '#07080a';
      cc.beginPath(); cc.arc(px, py, rad, 0, Math.PI * 2); cc.fill();
      cb.fillStyle = '#050505';
      cb.beginPath(); cb.arc(px, py, rad + 1.6, 0, Math.PI * 2); cb.fill();
    }
  }
  const map = new THREE.CanvasTexture(cvC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.flipY = false;
  map.needsUpdate = true;
  const bump = new THREE.CanvasTexture(cvB);
  bump.anisotropy = 8;
  bump.flipY = false;
  bump.needsUpdate = true;
  return { map, bump };
}

function createBtIconTexture(THREE) {
  const sz = 256;
  const cv = document.createElement('canvas');
  cv.width = sz; cv.height = sz;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 19;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(sz * 0.30, sz * 0.32);
  ctx.lineTo(sz * 0.70, sz * 0.68);
  ctx.lineTo(sz * 0.50, sz * 0.88);
  ctx.lineTo(sz * 0.50, sz * 0.12);
  ctx.lineTo(sz * 0.70, sz * 0.32);
  ctx.lineTo(sz * 0.30, sz * 0.68);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

function createNcAmbLabelTexture(THREE) {
  const w = 512, h = 128;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 66px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NC/AMB', w * 0.5, h * 0.54);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

function createPowerIconTexture(THREE) {
  const sz = 256;
  const cv = document.createElement('canvas');
  cv.width = sz; cv.height = sz;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(sz * 0.5, sz * 0.53, sz * 0.25, -Math.PI * 0.26, Math.PI * 1.26);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(sz * 0.5, sz * 0.22);
  ctx.lineTo(sz * 0.5, sz * 0.48);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

export function createWHULT900N(ctx) {
  const { THREE, loader: gltfLoader, smooth, patched } = ctx;
  const rad = (d) => d * Math.PI / 180;
  const ownGeos = [], ownMats = [], ownTextures = [];
  const trackMat = (m) => { ownMats.push(m); return m; };
  const trackTex = (t) => { ownTextures.push(t); return t; };

  const sonyIridTex = trackTex(createIridescentSonyTexture(THREE));
  const ultIridTex = trackTex(createIridescentUltLabelTexture(THREE));
  const ncAmbTex = trackTex(createNcAmbLabelTexture(THREE));
  const pwrIconTex = trackTex(createPowerIconTexture(THREE));
  const btIconTex = trackTex(createBtIconTexture(THREE));
  const micTex = createMicGrilleTextures(THREE);
  trackTex(micTex.map); trackTex(micTex.bump);
  const badgeRTex = trackTex(createCircleBadgeTexture(THREE, 'R', '#96463a'));
  const badgeLTex = trackTex(createCircleBadgeTexture(THREE, 'L', '#90969e'));
  const caseSonyTex = trackTex(createCaseDebossSonyTexture(THREE));
  const caseSonyBump = trackTex(createSonyWordmarkTexture(THREE, false, true));

  const budsRoot = new THREE.Group();
  const hpSpin = new THREE.Group();
  budsRoot.add(hpSpin);
  const hpHolder = new THREE.Group();
  // Match 01_black_primary.png exact 3/4 hero yaw (-57 deg -> ULT hidden behind cup silhouette!) & plumb vertical spin axis!
  hpHolder.scale.setScalar(0.276);
  hpHolder.position.y = -0.02;
  hpHolder.rotation.set(0, rad(-57), 0, 'YXZ');
  hpSpin.add(hpHolder);

  const kaseRoot = new THREE.Group();
  const kaseSpin = new THREE.Group();
  kaseRoot.add(kaseSpin);
  const caseHolder = new THREE.Group();
  caseHolder.scale.setScalar(0.305);
  caseHolder.position.set(0.0, -0.04, 0.0);
  caseHolder.rotation.set(rad(38), rad(-16), 0, 'YXZ');
  kaseSpin.add(caseHolder);

  const kase = { root: kaseRoot, spin: kaseSpin, base: null, lid: new THREE.Group(), anchors: [] };
  const rig = { foldL: null, foldR: null, swivelL: null, swivelR: null, cupTiltL: null, cupTiltR: null };
  const HERO = { scale: 0.218, pos: [0.0, 0.02, 0.0], yaw: rad(-57) };
  const CASEREST = { pos: [0.0, -0.04, 0.0], tilt: 80, yaw: 0, roll: 0, scale: 0.206 };
  const CASEOPEN = { pos: [0.0, -1.16, 0.0], tilt: 62, yaw: -14, roll: 0, scale: 0.106 };
  const lerp = (a, b, t) => a + (b - a) * t;
  const centerNeutral = new THREE.Vector3();
  const centerFolded = new THREE.Vector3();
  const caseMaterials = [];
  let caseScene = null;
  let hpSceneRef = null;
  let currentCaseOpacity = 1;
  let readyDone = false;
  const qIdent = new THREE.Quaternion();
  const qUncantL = new THREE.Quaternion(0.067, 0.018, 0.258, 0.964).normalize();
  const qUncantR = new THREE.Quaternion(0.067, -0.018, -0.258, 0.964).normalize();
  const vHeroScale = new THREE.Vector3(HERO.scale, HERO.scale, HERO.scale);
  const vScaleCur = new THREE.Vector3();
  const qHeroBase = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, HERO.yaw, 0, 'YXZ'));
  const qCaseRest = new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(CASEREST.tilt), rad(CASEREST.yaw), rad(CASEREST.roll), 'YXZ'));
  const qCaseOpen = new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(CASEOPEN.tilt), rad(CASEOPEN.yaw), rad(CASEOPEN.roll), 'YXZ'));
  const qSeatedLocal = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, rad(-65), 'XYZ'));
  const mSeatedLocal = new THREE.Matrix4().compose(new THREE.Vector3(-0.20, -0.35, 1.55), qSeatedLocal, new THREE.Vector3(0.76, 0.76, 0.52));
  const vAxisY = new THREE.Vector3(0, 1, 0);
  const vHeroCenter = new THREE.Vector3(HERO.pos[0], HERO.pos[1], HERO.pos[2]);
  const vOffset = new THREE.Vector3();
  const vCurCenter = new THREE.Vector3();
  const vCenterSeated = new THREE.Vector3();
  const vCenterCur = new THREE.Vector3();
  const vPosSeated = new THREE.Vector3();
  const vScaleSeated = new THREE.Vector3();
  const qSpinY = new THREE.Quaternion();
  const qCur = new THREE.Quaternion();
  const qHeroWorld = new THREE.Quaternion();
  const qSeatedWorld = new THREE.Quaternion();
  const mSeatedWorld = new THREE.Matrix4();
  const MATS = { shells: [], touchPanels: [], crevices: [], leathers: [], ultLabels: [], stowedPlats: [], ultBtns: [], ultBezels: [], mics: [], logos: [], ctrlLabels: [], darks: [] };
  let lastFinish = finishCopy('black');

  function upgradeMaterial(orig, isCase) {
    const name = ((orig && orig.name) || '').replace(/\.\d+$/, '');
    const ao = orig && orig.aoMap ? orig.aoMap : null;

    if (name === 'MAT_ULT_IridescentLogo') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: sonyIridTex,
        emissive: 0xffffff, emissiveMap: sonyIridTex, emissiveIntensity: 0.30,
        transparent: true, alphaTest: 0.12, opacity: 1.0,
        roughness: 0.08, metalness: 0.98, iridescence: 1.0, iridescenceIOR: 1.65,
        iridescenceThicknessRange: [260, 680],
        envMapIntensity: 3.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), 'ult-sony-irid', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.logos.push(m);
      return m;
    }
    if (name === 'MAT_ULT_UltLabel') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: ultIridTex,
        emissive: 0xffffff, emissiveMap: ultIridTex, emissiveIntensity: 0.38,
        transparent: true, alphaTest: 0.12, opacity: 1.0,
        roughness: 0.08, metalness: 0.98, iridescence: 1.0, iridescenceIOR: 1.65,
        iridescenceThicknessRange: [260, 680],
        envMapIntensity: 3.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), 'ult-btn-irid', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.ultLabels.push(m);
      return m;
    }
    if (name === 'MAT_ULT_TouchPanel') {
      // Calibrated soft satin-matte ovoid touch plateau (lighter diffuse catch on Black/Forest, subtle -4% warm greige on Off White!)
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x303133, aoMap: ao, aoMapIntensity: ao ? 0.45 : 0.0,
        roughness: 0.43, metalness: 0.0, clearcoat: 0.02, clearcoatRoughness: 0.46,
        ior: 1.48, specularIntensity: 0.36, envMapIntensity: 0.72,
      }), 'ult-touch-panel', {}, {
        pars: ULT_SHADER_PARS,
        after: { color_fragment: ULT_SHELL_COLOR, normal_fragment_maps: ULT_SHELL_BUMP, aomap_fragment: SHELL_BOUNCE_AFTER },
      }, { vertex: true, rim: false, aces: true }));
      MATS.touchPanels.push(m);
      return m;
    }
    if (name === 'MAT_ULT_Crevice') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x0b0c0e, roughness: 0.88, metalness: 0.0,
        specularIntensity: 0.08, envMapIntensity: 0.25,
      }), 'ult-crevice', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.crevices.push(m);
      return m;
    }
    if (name === 'MAT_ULT_UltBezel') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x0b0c0e, roughness: 0.56, metalness: 0.0, clearcoat: 0.0,
        specularIntensity: 0.18, envMapIntensity: 0.45,
      }), 'ult-btn-bezel', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.ultBezels.push(m);
      return m;
    }
    if (name === 'MAT_ULT_CtrlLabel' || name === 'MAT_ULT_PwrLabel' || name === 'MAT_ULT_BtLabel') {
      const lblMap = name === 'MAT_ULT_PwrLabel' ? pwrIconTex : name === 'MAT_ULT_BtLabel' ? btIconTex : ncAmbTex;
      const tag = name === 'MAT_ULT_PwrLabel' ? 'ult-pwr-lbl' : name === 'MAT_ULT_BtLabel' ? 'ult-bt-lbl' : 'ult-ctrl-lbl';
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: lblMap, transparent: true, alphaTest: 0.10, opacity: 0.90,
        roughness: 0.44, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), tag, {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.ctrlLabels.push(m);
      return m;
    }
    if (name === 'MAT_ULT_StowedPlat') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x383a3e, aoMap: ao, aoMapIntensity: ao ? 0.65 : 0.0,
        roughness: 0.44, metalness: 0.0, ior: 1.48, specularIntensity: 0.50, envMapIntensity: 0.88,
      }), 'ult-stowed-plat', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true }));
      MATS.stowedPlats.push(m);
      return m;
    }
    if (name === 'MAT_ULT_BadgeR' || name === 'MAT_ULT_BadgeL') {
      const isR = name === 'MAT_ULT_BadgeR';
      // Understated matte terracotta red (R) / silver (L) with ZERO neon emission or specular pop!
      return trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: isR ? badgeRTex : badgeLTex,
        transparent: true, alphaTest: 0.12, opacity: 0.94,
        roughness: 0.72, specularIntensity: 0.12, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), isR ? 'ult-badge-r' : 'ult-badge-l', {}, {}, { vertex: false, rim: false, aces: true }));
    }
    if (name === 'MAT_ULT_CaseLogo') {
      // Subtle tone-on-tone heat deboss with 3D bump & soft lower rim catchlight (NEVER dark ink!)
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: caseSonyTex, bumpMap: caseSonyBump, bumpScale: 2.80,
        transparent: true, alphaTest: 0.06, opacity: 0.68,
        roughness: 0.84, specularIntensity: 0.14, clearcoat: 0.0,
        depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), 'ult-case-logo', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.caseLogo = m;
      return m;
    }
    if (name === 'MAT_ULT_MicGrille') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: micTex.map, bumpMap: micTex.bump, bumpScale: 0.28,
        roughness: 0.44, metalness: 0.34, specularIntensity: 0.42, envMapIntensity: 0.74,
        aoMap: ao, aoMapIntensity: ao ? 0.48 : 0.0,
      }), 'ult-mic', {}, {
        after: { aomap_fragment: DIRECT_AO_AFTER },
      }, { vertex: false, rim: false, aces: true }));
      MATS.mics.push(m);
      return m;
    }
    if (name === 'MAT_ULT_Leather') {
      // Velvety matte PU leatherette with soft velvet sheen roll-off (ZERO broad greasy plastic highlights!)
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x1a1b1e, aoMap: ao, aoMapIntensity: ao ? 0.62 : 0.0,
        roughness: 0.60, metalness: 0.0, clearcoat: 0.0,
        specularIntensity: 0.24, sheen: 0.30, sheenRoughness: 0.68,
        sheenColor: new THREE.Color(0.044, 0.046, 0.048), envMapIntensity: 0.56,
      }), 'ult-leather', {}, {
        pars: ULT_SHADER_PARS,
        after: { normal_fragment_maps: ULT_LEATHER_BUMP, aomap_fragment: LEATHER_BOUNCE_AFTER },
      }, { vertex: true, rim: false, aces: true }));
      MATS.leathers.push(m);
      return m;
    }
    if (name === 'MAT_ULT_CaseFabric') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x26282b, aoMap: ao, aoMapIntensity: ao ? 0.80 : 0.0,
        roughness: 0.86, metalness: 0.0, sheen: 0.26, sheenRoughness: 0.74, envMapIntensity: 0.58,
      }), 'ult-case-fab', {}, {
        pars: ULT_FABRIC_PARS,
        after: { color_fragment: ULT_FABRIC_COLOR, normal_fragment_maps: ULT_FABRIC_BUMP, aomap_fragment: DIRECT_AO_AFTER },
      }, { vertex: true, rim: false, aces: true }));
      MATS.caseFabric = m;
      return m;
    }
    if (name === 'MAT_ULT_CaseSpine') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x18191b, aoMap: ao, aoMapIntensity: ao ? 0.76 : 0.0,
        roughness: 0.88, metalness: 0.0, sheen: 0.18, sheenRoughness: 0.80, envMapIntensity: 0.48,
      }), 'ult-case-spine', {}, {
        pars: ULT_SHADER_PARS,
        after: { color_fragment: ULT_SPINE_COLOR, normal_fragment_maps: ULT_SPINE_BUMP, aomap_fragment: DIRECT_AO_AFTER },
      }, { vertex: true, rim: false, aces: true }));
      MATS.caseSpine = m;
      return m;
    }
    if (name === 'MAT_ULT_CaseZipper') {
      // Matte gunmetal coil teeth (ZERO bright white lid perimeter specular halo!)
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x1c1e22, aoMap: ao, aoMapIntensity: ao ? 0.74 : 0.0,
        roughness: 0.48, metalness: 0.42, specularIntensity: 0.28, envMapIntensity: 0.52,
      }), 'ult-case-zip', {}, {
        after: { color_fragment: ULT_ZIP_TEETH_COLOR, normal_fragment_maps: ULT_ZIP_TEETH_BUMP, aomap_fragment: DIRECT_AO_AFTER },
      }, { vertex: true, rim: false, aces: true }));
      MATS.caseZipper = m;
      return m;
    }
    if (name === 'MAT_ULT_CaseFelt') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x181a1e, aoMap: ao, aoMapIntensity: ao ? 0.78 : 0.0,
        roughness: 0.90, sheen: 0.18, sheenRoughness: 0.84, specularIntensity: 0.16, envMapIntensity: 0.42,
      }), 'ult-case-felt', {}, {
        pars: ULT_SHADER_PARS,
        after: { color_fragment: ULT_FELT_COLOR, normal_fragment_maps: ULT_FELT_BUMP, aomap_fragment: DIRECT_AO_AFTER },
      }, { vertex: true, rim: false, aces: true }));
      MATS.caseFelt = m;
      return m;
    }
    if (name === 'MAT_ULT_CasePull') {
      // Crisp bright anisotropic brushed-chrome metal pull (rounded tube normals catch studio chrome glints!)
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xd8dce4, roughness: 0.16, metalness: 1.0, clearcoat: 0.45, clearcoatRoughness: 0.14, envMapIntensity: 2.6,
        aoMap: ao, aoMapIntensity: ao ? 0.45 : 0.0,
      }), 'ult-case-pull', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true }));
      MATS.casePull = m;
      return m;
    }
    if (name === 'MAT_ULT_CaseSteel') {
      // Bright machined brushed steel for USB-A & USB-C connector shields!
      return trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: new THREE.Color(0.86, 0.88, 0.91), roughness: 0.20, metalness: 0.96, envMapIntensity: 2.4,
      }), 'ult-case-steel', {}, {}, { vertex: false, rim: false, aces: true }));
    }
    if (name === 'MAT_ULT_CaseGold') {
      // Gleaming machined 24k gold 3.5 mm TRS plug!
      return trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: new THREE.Color(0.98, 0.80, 0.32), roughness: 0.12, metalness: 0.99, envMapIntensity: 2.6,
      }), 'ult-case-gold', {}, {}, { vertex: false, rim: false, aces: true }));
    }
    if (name === 'MAT_ULT_UsbBezel') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x383a40, roughness: 0.32, metalness: 0.84, envMapIntensity: 0.95,
      }), 'ult-usb', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.usb = m;
      return m;
    }
    if (name === 'MAT_ULT_UltButton') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x1a1b1e, roughness: 0.44, clearcoat: 0.04,
        aoMap: ao, aoMapIntensity: ao ? 0.32 : 0.0, envMapIntensity: 0.78,
      }), 'ult-btn', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true }));
      MATS.ultBtns.push(m);
      return m;
    }
    if (name === 'MAT_ULT_Led') {
      // Glossy smoked-glass indicator lens catching subtle specular glint (visible on Black AND Off White!)
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x181c22, roughness: 0.08, metalness: 0.18, clearcoat: 0.92, clearcoatRoughness: 0.06, envMapIntensity: 1.25,
        emissive: new THREE.Color(0x000000),
      }), 'ult-led', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.led = m;
      return m;
    }
    if (name === 'MAT_ULT_Scrim') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x141518, roughness: 0.90, aoMap: ao, aoMapIntensity: ao ? 0.82 : 0.0, envMapIntensity: 0.45,
      }), 'ult-scrim', {}, {
        after: { color_fragment: ULT_SCRIM_COLOR, aomap_fragment: DIRECT_AO_AFTER },
      }, { vertex: true, rim: false, aces: true }));
      MATS.scrim = m;
      return m;
    }
    if (name.includes('Dark') || name.includes('Zipper') || name.includes('Cable')) {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x0b0c0e, roughness: name.includes('Cable') ? 0.36 : 0.62,
        aoMap: ao, aoMapIntensity: ao ? 0.85 : 0.0, envMapIntensity: 0.55,
      }), 'ult-dark', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true }));
      if (name === 'MAT_ULT_Dark') MATS.darks.push(m);
      return m;
    }

    // Default: Sony recycled silky satin-matte ABS polymer shell (clearcoat=0.0, roughness=0.45 -> ZERO glossy flank bands!)
    const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
      name, color: 0x28292b, aoMap: ao, aoMapIntensity: ao ? 0.68 : 0.0,
      roughness: 0.45, metalness: 0.0, clearcoat: 0.0,
      ior: 1.46, specularIntensity: 0.28, envMapIntensity: 0.64,
    }), 'ult-shell', {}, {
      pars: ULT_SHADER_PARS,
      after: { color_fragment: ULT_SHELL_COLOR, normal_fragment_maps: ULT_SHELL_BUMP, aomap_fragment: SHELL_BOUNCE_AFTER },
    }, { vertex: true, rim: false, aces: true }));
    MATS.shells.push(m);
    return m;
  }

  function applyFinish(f) {
    lastFinish = f;
    const isLight = f.shell[0] > 0.4;
    for (const sm of MATS.shells) {
      sm.color.setRGB(...f.shell);
      if (sm.aoMap) sm.aoMapIntensity = isLight ? 0.92 : 0.76;
    }
    if (f.touchPanel) {
      for (const tp of MATS.touchPanels) {
        tp.color.setRGB(...f.touchPanel);
        if (tp.aoMap) tp.aoMapIntensity = isLight ? 0.56 : 0.44;
      }
    }
    if (f.crevice) for (const cr of MATS.crevices) cr.color.setRGB(...f.crevice);
    if (f.stowedPlat) for (const sp of MATS.stowedPlats) sp.color.setRGB(...f.stowedPlat);
    for (const lm of MATS.leathers) {
      lm.color.setRGB(...f.leather);
      if (lm.sheenColor && f.leatherSheen) lm.sheenColor.setRGB(...f.leatherSheen);
      if (lm.aoMap) lm.aoMapIntensity = isLight ? 0.36 : 0.68;
    }
    if (MATS.scrim) MATS.scrim.color.setRGB(...f.scrim);
    for (const mm of MATS.mics) mm.color.setRGB(...f.mic);
    for (const ub of MATS.ultBtns) {
      ub.color.setRGB(...f.ultBtn);
      // Keep Off White ULT cap warm ivory matching shell (never AO-darkened cool slate!)
      if (ub.aoMap) ub.aoMapIntensity = isLight ? 0.16 : 0.36;
    }
    if (f.ultBezel) for (const uz of MATS.ultBezels) uz.color.setRGB(...f.ultBezel);
    // Natural recessed shadow tone for parting hairlines & pinholes
    for (const dm of MATS.darks) {
      if (isLight) dm.color.setRGB(0.085, 0.082, 0.076);
      else dm.color.setRGB(0.006, 0.007, 0.008);
    }
    for (const lg of MATS.logos) {
      lg.color.setRGB(...f.logoTint);
      if (lg.emissive) lg.emissive.setRGB(...f.logoTint);
    }
    for (const ul of MATS.ultLabels) {
      ul.color.setRGB(...f.logoTint);
      if (ul.emissive) ul.emissive.setRGB(...f.logoTint);
    }
    if (f.ctrlLabel) for (const cl of MATS.ctrlLabels) cl.color.setRGB(...f.ctrlLabel);
    if (MATS.usb) MATS.usb.color.setRGB(...f.usb);
    if (MATS.caseFabric) MATS.caseFabric.color.setRGB(...f.caseFabric);
    if (MATS.caseSpine && f.caseSpine) MATS.caseSpine.color.setRGB(...f.caseSpine);
    if (MATS.caseFelt) MATS.caseFelt.color.setRGB(...f.caseFelt);
    if (MATS.caseZipper && f.caseZipper) MATS.caseZipper.color.setRGB(...f.caseZipper);
    if (MATS.casePull) MATS.casePull.color.setRGB(...f.casePull);
    if (MATS.caseLogo) MATS.caseLogo.color.setRGB(...f.caseLogo);
  }

  const ready = Promise.all([
    new Promise((res, rej) => gltfLoader.load(HP_URL, res, undefined, rej)),
    new Promise((res, rej) => gltfLoader.load(CASE_URL, res, undefined, rej)),
  ]).then(([hpGltf, caseGltf]) => {
    const hpMap = new Map();
    hpGltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      ownGeos.push(o.geometry);
      const orig = o.material;
      const key = ((orig && orig.name) || 'MAT_ULT_Shell').replace(/\.\d+$/, '');
      if (!hpMap.has(key)) {
        const up = upgradeMaterial(orig, false);
        hpMap.set(key, up);
        if (orig && orig !== up) orig.dispose();
      }
      o.material = hpMap.get(key);
    });
    hpHolder.add(hpGltf.scene);
    // Rig real mechanical fold & swivel pivots right at the knuckle bottom (y=2.02) AND include
    // ULT_HingeKnuckle_L/R inside foldL/foldR so the yoke never detaches or exposes a stump!
    hpGltf.scene.updateMatrixWorld(true);
    const foldL = new THREE.Group(), foldR = new THREE.Group();
    const swivelL = new THREE.Group(), swivelR = new THREE.Group();
    const cupTiltL = new THREE.Group(), cupTiltR = new THREE.Group();
    foldL.position.set(6.259, 2.02, 0.009);
    foldR.position.set(-6.259, 2.02, 0.009);
    swivelL.position.set(0, 0, 0);
    swivelR.position.set(0, 0, 0);
    cupTiltL.position.set(4.36, -4.08, 0.36);
    cupTiltR.position.set(-4.36, -4.08, 0.36);
    foldL.add(swivelL); foldR.add(swivelR);
    hpGltf.scene.add(foldL, foldR, cupTiltL, cupTiltR);
    hpGltf.scene.updateMatrixWorld(true);
    swivelL.attach(cupTiltL);
    swivelR.attach(cupTiltR);
    hpGltf.scene.updateMatrixWorld(true);
    const LEFT_ARM_NAMES = new Set([
      'ULT_Yoke_L', 'ULT_Cup_L', 'ULT_Earpad_L', 'ULT_Scrim_L', 'ULT_MicGrille_L', 'ULT_MicGrille_L_Rim',
      'ULT_AudioJack', 'ULT_BtLabel', 'ULT_Led', 'ULT_NcAmbBtn', 'ULT_NcAmbLabel',
      'ULT_PowerBtn', 'ULT_PwrLabel', 'ULT_UltBezel', 'ULT_UltButton', 'ULT_UltLabel',
      'ULT_UsbBezel', 'ULT_UsbTongue',
    ]);
    const RIGHT_ARM_NAMES = new Set([
      'ULT_Yoke_R', 'ULT_Cup_R', 'ULT_Earpad_R', 'ULT_Scrim_R', 'ULT_MicGrille_R', 'ULT_MicGrille_R_Rim',
    ]);
    const leftNodes = [], rightNodes = [], yokeL = [], yokeR = [], knuckleL = [], knuckleR = [];
    hpGltf.scene.traverse((o) => {
      if (o.name === 'ULT_HingeKnuckle_L') knuckleL.push(o);
      else if (o.name === 'ULT_HingeKnuckle_R') knuckleR.push(o);
      else if (o.name === 'ULT_Yoke_L') yokeL.push(o);
      else if (o.name === 'ULT_Yoke_R') yokeR.push(o);
      else if (LEFT_ARM_NAMES.has(o.name)) leftNodes.push(o);
      else if (RIGHT_ARM_NAMES.has(o.name)) rightNodes.push(o);
    });
    for (const o of knuckleL) foldL.attach(o);
    for (const o of knuckleR) foldR.attach(o);
    for (const o of yokeL) swivelL.attach(o);
    for (const o of yokeR) swivelR.attach(o);
    for (const o of leftNodes) cupTiltL.attach(o);
    for (const o of rightNodes) cupTiltR.attach(o);
    rig.foldL = foldL; rig.foldR = foldR; rig.swivelL = swivelL; rig.swivelR = swivelR;
    rig.cupTiltL = cupTiltL; rig.cupTiltR = cupTiltR;
    hpSceneRef = hpGltf.scene;
    const setRigMeasure = (foldAmt, swivelAmt) => {
      swivelL.rotation.y = -rad(90) * swivelAmt;
      swivelR.rotation.y = rad(90) * swivelAmt;
      cupTiltL.quaternion.slerpQuaternions(qIdent, qUncantL, swivelAmt);
      cupTiltR.quaternion.slerpQuaternions(qIdent, qUncantR, swivelAmt);
      foldL.rotation.z = -rad(110) * foldAmt;
      foldR.rotation.z = -rad(16) * foldAmt;
    };
    setRigMeasure(0, 0);
    hpGltf.scene.updateMatrixWorld(true);
    new THREE.Box3().setFromObject(hpGltf.scene).getCenter(centerNeutral);
    setRigMeasure(1, 1);
    hpGltf.scene.updateMatrixWorld(true);
    new THREE.Box3().setFromObject(hpGltf.scene).getCenter(centerFolded);
    setRigMeasure(0, 0);

    const caseMap = new Map();
    caseGltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      ownGeos.push(o.geometry);
      const orig = o.material;
      const key = ((orig && orig.name) || 'MAT_ULT_CaseFabric').replace(/\.\d+$/, '');
      if (!caseMap.has(key)) {
        const up = upgradeMaterial(orig, true);
        caseMap.set(key, up);
        caseMaterials.push({ mat: up, baseTransparent: !!up.transparent, baseOpacity: up.opacity ?? 1, baseDepthWrite: up.depthWrite !== false });
        if (orig && orig !== up) orig.dispose();
      }
      o.material = caseMap.get(key);
      if (o.name === 'ULT_CaseDivider' || o.name === 'ULT_CaseDivBranch') {
        o.scale.y = 0.78;
        o.position.y -= 0.22;
      }
      // Track stowed headphone meshes & closed/open zipper pull assemblies so open/closed poses match 19_acc2 & 18_acc1 1:1!
      if (o.name && o.name.startsWith('ULT_Stowed')) {
        kase.anchors.push({ node: o, y: o.position.y, side: 'stowed' });
      } else if (o.name && o.name.startsWith('ULT_CaseClosedZip')) {
        kase.anchors.push({ node: o, y: o.position.y, z: o.position.z, side: 'zip_closed' });
      } else if (o.name && o.name.startsWith('ULT_CaseOpenZip')) {
        kase.anchors.push({ node: o, y: o.position.y, side: 'zip_open' });
      }
    });
    caseHolder.add(caseGltf.scene);
    caseScene = caseGltf.scene;
    kase.base = caseGltf.scene;
    const pivotObj = caseGltf.scene.getObjectByName('ULT_CaseLidPivot');
    if (pivotObj) kase.lid = pivotObj;

    readyDone = true;
    applyFinish(lastFinish);
  });

  function finishCopy(name, from) {
    const src = from || FINISHES[name] || FINISHES.black;
    return Object.fromEntries(KEYS.map((k) => [k, src[k].slice()]));
  }

  const LID_OPEN = rad(172);
  function setCaseOpacity(alpha) {
    const clamped = clamp01(alpha);
    if (Math.abs(clamped - currentCaseOpacity) < 1e-4) return;
    currentCaseOpacity = clamped;
    const isSolid = clamped >= 0.999;
    for (const entry of caseMaterials) {
      const mat = entry.mat;
      const nextTrans = entry.baseTransparent || !isSolid;
      if (mat.transparent !== nextTrans) {
        mat.transparent = nextTrans;
        mat.needsUpdate = true;
      }
      mat.depthWrite = entry.baseTransparent ? entry.baseDepthWrite : isSolid;
      mat.opacity = entry.baseOpacity * clamped;
    }
  }
  function setRigArticulation(foldAmt, swivelAmt) {
    // Asymmetric ULT WEAR fold: both cups swivel flat (smooth outer oval touch plates face UP);
    // L tucks cleanly inside the headband arch (right lobe) while R lays beside it (left lobe).
    if (rig.swivelL) rig.swivelL.rotation.y = -rad(90) * swivelAmt;
    if (rig.swivelR) rig.swivelR.rotation.y = rad(90) * swivelAmt;
    if (rig.cupTiltL) rig.cupTiltL.quaternion.slerpQuaternions(qIdent, qUncantL, swivelAmt);
    if (rig.cupTiltR) rig.cupTiltR.quaternion.slerpQuaternions(qIdent, qUncantR, swivelAmt);
    if (rig.foldL) rig.foldL.rotation.z = -rad(110) * foldAmt;
    if (rig.foldR) rig.foldR.rotation.z = -rad(16) * foldAmt;
  }
  function syncCaseVisibility(lidVal) {
    const isOpen = lidVal > 0.08;
    for (const an of kase.anchors) {
      if (an.side === 'stowed') an.node.visible = lidVal > 0.02;
      else if (an.side === 'zip_closed') {
        an.node.visible = !isOpen;
        an.node.position.y = an.y;
        an.node.position.z = an.z;
      }
      else if (an.side === 'zip_open') an.node.visible = isOpen;
    }
  }
  function applyPose(st, active) {
    budsRoot.visible = false;
    kaseRoot.visible = false;
    if (!active || !readyDone) return;
    const a = rad(st.angle);
    const hasProgress = st.caseProgress !== undefined && st.caseProgress !== null;
    if (!hasProgress) {
      hpSpin.rotation.y = a;
      kaseSpin.rotation.y = a;
      const lid = clamp01(st.lid || 0);
      setCaseOpacity(1);
      setRigArticulation(0, 0);
      qSpinY.setFromAxisAngle(vAxisY, 0);
      vOffset.copy(centerNeutral).multiplyScalar(HERO.scale).applyQuaternion(qHeroBase);
      hpHolder.position.copy(vHeroCenter).sub(vOffset);
      hpHolder.quaternion.copy(qHeroBase);
      hpHolder.scale.setScalar(HERO.scale);
      kase.lid.rotation.x = -LID_OPEN * lid;
      caseHolder.rotation.set(rad(CASEREST.tilt + 4 * lid), 0, 0, 'YXZ');
      caseHolder.scale.setScalar(CASEREST.scale - 0.068 * lid);
      caseHolder.position.set(CASEREST.pos[0], CASEREST.pos[1] - 0.88 * lid, CASEREST.pos[2]);
      syncCaseVisibility(lid);
      budsRoot.visible = st.model === 'buds';
      kaseRoot.visible = st.model === 'case';
      return;
    }
    const p = clamp01(st.caseProgress);
    hpSpin.rotation.set(0, 0, 0);
    if (p <= 0.0005) {
      kaseRoot.visible = false;
      kase.lid.rotation.x = 0;
      setCaseOpacity(1);
      setRigArticulation(0, 0);
      qSpinY.setFromAxisAngle(vAxisY, a);
      qHeroWorld.multiplyQuaternions(qSpinY, qHeroBase);
      vOffset.copy(centerNeutral).multiplyScalar(HERO.scale).applyQuaternion(qHeroWorld);
      hpHolder.position.copy(vHeroCenter).sub(vOffset);
      hpHolder.quaternion.copy(qHeroWorld);
      hpHolder.scale.setScalar(HERO.scale);
      budsRoot.visible = true;
      return;
    }

    const tOpen = smooth(clamp01((1 - p) / 0.28));
    const tExit = smooth(clamp01((0.30 - p) / 0.28));
    const uLift = clamp01((0.76 - p) / 0.68);
    const tLift = 0.45 * uLift + 0.55 * smooth(uLift);
    const unfoldT = smooth(clamp01((tLift - 0.14) / 0.72));

    const caseX = lerp(CASEREST.pos[0], CASEOPEN.pos[0], tOpen);
    const caseY = lerp(CASEREST.pos[1], CASEOPEN.pos[1], tOpen) - 1.35 * tExit;
    const caseZ = lerp(CASEREST.pos[2], CASEOPEN.pos[2], tOpen) - 2.15 * tExit - 0.65 * tLift;
    const caseScale = lerp(CASEREST.scale, CASEOPEN.scale, tOpen) * (1 - 0.12 * tExit);
    const qCase = qCur.slerpQuaternions(qCaseRest, qCaseOpen, tOpen);

    kaseRoot.renderOrder = -2;
    budsRoot.renderOrder = 2;

    kaseSpin.rotation.y = a;
    caseHolder.position.set(caseX, caseY, caseZ);
    caseHolder.quaternion.copy(qCase);
    caseHolder.scale.setScalar(caseScale);
    kase.lid.rotation.x = -LID_OPEN * tOpen;
    setCaseOpacity(1 - tExit);
    for (const an of kase.anchors) {
      if (an.side === 'stowed') an.node.visible = false;
      else if (an.side === 'zip_closed') {
        an.node.visible = true;
        an.node.position.y = an.y - 1.45 * tOpen;
        an.node.position.z = an.z - 0.85 * Math.sin(Math.PI * tOpen) - 0.35 * tOpen;
      }
      else if (an.side === 'zip_open') an.node.visible = false;
    }
    kaseRoot.visible = tExit < 0.995;

    if (tOpen <= 0.015 && p > 0.98) {
      setRigArticulation(1, 1);
      return;
    }

    kaseRoot.updateMatrixWorld(true);
    mSeatedWorld.multiplyMatrices(caseScene.matrixWorld, mSeatedLocal);
    mSeatedWorld.decompose(vPosSeated, qSeatedWorld, vScaleSeated);
    vOffset.copy(centerFolded).multiply(vScaleSeated).applyQuaternion(qSeatedWorld);
    vCenterSeated.copy(vPosSeated).add(vOffset);

    qSpinY.setFromAxisAngle(vAxisY, a);
    qHeroWorld.multiplyQuaternions(qSpinY, qHeroBase);
    setRigArticulation(1 - unfoldT, 1 - unfoldT);
    vCenterCur.lerpVectors(centerFolded, centerNeutral, unfoldT);

    const arcSin = Math.sin(Math.PI * tLift);
    vCurCenter.lerpVectors(vCenterSeated, vHeroCenter, tLift);
    vCurCenter.y += 0.65 * arcSin;
    vCurCenter.z += 0.95 * arcSin;

    qCur.slerpQuaternions(qSeatedWorld, qHeroWorld, tLift);
    vScaleCur.lerpVectors(vScaleSeated, vHeroScale, tLift);
    vOffset.copy(vCenterCur).multiply(vScaleCur).applyQuaternion(qCur);

    hpHolder.position.copy(vCurCenter).sub(vOffset);
    hpHolder.quaternion.copy(qCur);
    hpHolder.scale.copy(vScaleCur);
    budsRoot.visible = true;
  }

  return {
    buds: { root: budsRoot },
    kase,
    handlesCaseProgress: true,
    hasCaseFade: true,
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
