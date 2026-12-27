// SunPods hero: Sony WI-1000XM2 (YY2928) flexible silicone neckband ANC earphones + openable fabric carry case.
// Class-A Blender 5.3 CAD + calibrated object-space studio PBR shaders (flat velvet-matte silicone neckband,
// satin polycarbonate / warm champagne-pearl pods & stepped earbuds, slender copper/champagne SONY & ANC mic bezels,
// mipmapped zero-moire diamond mesh pocket, true object-space heathered woven linen fabric case, DIRECT_AO_AFTER).
import { SONY_WM_PATH, clamp01 } from './earbud_common.js';

const HP_URL = new URL('./wi_1000xm2/wi_1000xm2_hp.glb', import.meta.url).href;
const CASE_URL = new URL('./wi_1000xm2/wi_1000xm2_case.glb', import.meta.url).href;

// True linear RGB (sRGB^2.2) calibrated directly from Sony official Black & Platinum Silver studio photos!
const FINISHES = {
  black: {
    band: [0.0155, 0.0155, 0.016], // Rich deep velvet-matte black silicone (#262626, ZERO cool slate wash!)
    pod: [0.0195, 0.0195, 0.020], // Deep satin-matte neutral charcoal polycarbonate (#292929!)
    topRail: [0.036, 0.037, 0.040], // Subtle dark satin-gloss chamfer inlay
    seam: [0.007, 0.007, 0.008], // Crisp hairline parting groove on Black
    jackRim: [0.022, 0.023, 0.025], // Recessed dark anodized gunmetal 3.5 mm jack bevel & inner bushing sleeve
    usbSeam: [0.005, 0.005, 0.006], // Ultra-fine flush 0.15 mm USB-C hairline seam tint on Black
    wire: [0.014, 0.014, 0.015],
    tip: [0.092, 0.095, 0.100], // Soft frosted velvety smoky-charcoal silicone umbrella
    tipCore: [0.016, 0.016, 0.018],
    tipSheen: [0.28, 0.29, 0.31],
    accent: [0.88, 0.41, 0.17], // Authentic Sony rich burnt copper-bronze (#B4744C, warmer & deeper than pale tan!)
    logo: [0.90, 0.43, 0.19],
    nfc: [0.050, 0.050, 0.054], // Subtle dark-on-dark NFC print (hc_2)
    pwrIcon: [0.22, 0.22, 0.24], // Subtle recessed dark-embossed power symbol on Black (matching hc_7 & hc_8!)
    remLegend: [0.15, 0.15, 0.165], // Subtle low-contrast dark-embossed relief legends on Black remote (matching hc_8!)
    caseFabric: [0.0132, 0.0110, 0.0098], // Rich organic warm espresso-charcoal heathered woven linen matching Sony ref!
    caseFelt: [0.013, 0.013, 0.014], // Velvety deep-charcoal matte felt interior
    caseTrim: [0.010, 0.0105, 0.0115], // Smooth matte black woven binding rim
    casePull: [0.74, 0.33, 0.13], // Warm authentic Sony burnt copper-amber teardrop pull (#B4744C, zero pale peach wash!)
  },
  silver: {
    band: [0.585, 0.530, 0.448], // Warm creamy greige-champagne Platinum Silver matte silicone
    pod: [0.705, 0.648, 0.556], // Warm lustrous champagne-pearl satin-metallic pods, remote & earbuds!
    topRail: [0.87, 0.83, 0.76], // Softly brushed silver-champagne bevel trim
    seam: [0.28, 0.255, 0.220], // Soft warm-taupe molded hairline creases
    jackRim: [0.34, 0.315, 0.285], // Chamfered satin warm-taupe anodized jack rim & inner sleeve (3D bore depth on Silver!)
    usbSeam: [0.34, 0.31, 0.27], // Subtle dead-flush molded hairline shadow seam on Platinum Silver (ZERO thick outline!)
    wire: [0.565, 0.512, 0.432],
    tip: [0.85, 0.805, 0.725], // Soft frosted velvety milky-cream silicone umbrella
    tipCore: [0.38, 0.34, 0.285],
    tipSheen: [0.96, 0.92, 0.84],
    accent: [0.94, 0.72, 0.37], // Rich warm brushed champagne-gold
    logo: [0.92, 0.70, 0.35],
    nfc: [0.22, 0.195, 0.165],
    pwrIcon: [0.28, 0.255, 0.220],
    remLegend: [0.28, 0.255, 0.220],
    caseFabric: [0.0132, 0.0110, 0.0098], // Deep warm espresso-charcoal woven linen case matching locked official refs
    caseFelt: [0.013, 0.013, 0.014],
    caseTrim: [0.010, 0.0105, 0.0115],
    casePull: [0.96, 0.76, 0.42], // Luminous warm champagne-gold teardrop zipper pull
  },
};

const KEYS = Object.keys(FINISHES.black);

const WI_PARS = /* glsl */`
float wiHash3(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float wiNoise3(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(wiHash3(i + vec3(0,0,0)), wiHash3(i + vec3(1,0,0)), f.x),
        mix(wiHash3(i + vec3(0,1,0)), wiHash3(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(wiHash3(i + vec3(0,0,1)), wiHash3(i + vec3(1,0,1)), f.x),
        mix(wiHash3(i + vec3(0,1,1)), wiHash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
`;

const WI_SILICONE_COLOR = /* glsl */`
{
  float g = (wiNoise3(vObjPos * 58.0) - 0.5) * 0.012;
  diffuseColor.rgb = max(diffuseColor.rgb * (1.0 + g), vec3(0.002));
}
`;
const WI_SILICONE_BUMP = /* glsl */`
{
  float h = wiNoise3(vObjPos * 58.0);
  normal = bumpNormal(vViewPosition, normal, h, 0.00024);
}
`;

// Pure 3D object-space organic heathered charcoal-linen slub melange (ZERO triplanar blend seam, ZERO triangle-ring crease, ZERO dome moire!)
// Matches sony_jp/y_WI-1000XM2_003.jpg & hc_wi1000xm2_9.jpg!
const WI_FABRIC_PARS = WI_PARS + /* glsl */`
float wiLinen3D(vec3 pos) {
  vec3 p = pos * 16.5;
  // Coarser warm heathered charcoal-linen yarn grit in continuous 3D object space (100% seam-free!)
  float gritFine = (wiHash3(floor(p * 2.0 + vec3(3.1, 1.7, 5.3))) - 0.5) * 0.48;
  float gritMed  = (wiHash3(floor(p * 1.0 + vec3(7.3, 2.9, 1.1))) - 0.5) * 0.36;
  // Organic short interwoven linen slub fibers along X & Z (zero horizontal bands, zero grid moire!)
  float slubX    = (wiNoise3(vec3(p.x * 1.12, p.y * 0.72, p.z * 0.62) + vec3(1.3)) - 0.5) * 0.30;
  float slubZ    = (wiNoise3(vec3(p.x * 0.62, p.y * 0.72, p.z * 1.12) + vec3(4.7)) - 0.5) * 0.30;
  float melange  = (wiNoise3(p * 0.40 + vec3(2.7)) - 0.5) * 0.24;
  return clamp(0.95 + gritFine + gritMed + slubX + slubZ + melange, 0.36, 1.66);
}
`;
const WI_FABRIC_COLOR = /* glsl */`
{
  float linen = wiLinen3D(vObjPos);
  float fleck = wiNoise3(vObjPos * 12.0) - 0.5;
  vec3 tint = vec3(1.0 + fleck * 0.14, 1.0 + fleck * 0.06, 1.0 - fleck * 0.10);
  diffuseColor.rgb = max(diffuseColor.rgb * linen * tint, vec3(0.0009));
}
`;
const WI_FABRIC_BUMP = /* glsl */`
{
  float h = wiLinen3D(vObjPos);
  float grazing = smoothstep(0.08, 0.44, abs(dot(normalize(vNormal), normalize(vViewPosition))));
  normal = bumpNormal(vViewPosition, normal, h, 0.0046 * grazing);
}
`;

// Woven matte grosgrain ribbon fabric texture (parallel fine textile rib + yarn noise for wrist strap, tabs & binding rim!)
const WI_TRIM_COLOR = /* glsl */`
{
  float rib = sin((vObjPos.x + vObjPos.z) * 54.0) * 0.5 + 0.5;
  float f = (wiNoise3(vObjPos * 75.0) - 0.5) * 0.14 + (wiNoise3(vObjPos * 32.0) - 0.5) * 0.08;
  diffuseColor.rgb = max(diffuseColor.rgb * (mix(0.88, 1.12, rib) + f), vec3(0.0009));
}
`;
const WI_TRIM_BUMP = /* glsl */`
{
  float h = (sin((vObjPos.x + vObjPos.z) * 54.0) * 0.5 + 0.5) * 0.65 + wiNoise3(vObjPos * 75.0) * 0.35;
  normal = bumpNormal(vViewPosition, normal, h, 0.0012);
}
`;

// Crisp tactile fwidth-filtered perimeter coil zipper teeth clearly visible around closed case seam!
const WI_ZIP_TEETH_COLOR = /* glsl */`
{
  float s = (vObjPos.x * 1.0 + sign(vObjPos.z + 0.0001) * vObjPos.z * 0.85) * 6.8;
  float aa = smoothstep(0.75, 0.20, fwidth(s));
  float tooth = mix(0.5, sin(s * 6.28318) * 0.5 + 0.5, aa);
  diffuseColor.rgb *= mix(0.45, 1.75, tooth);
}
`;
const WI_ZIP_TEETH_BUMP = /* glsl */`
{
  float s = (vObjPos.x * 1.0 + sign(vObjPos.z + 0.0001) * vObjPos.z * 0.85) * 6.8;
  float aa = smoothstep(0.75, 0.20, fwidth(s));
  float h = mix(0.5, sin(s * 6.28318) * 0.5 + 0.5, aa);
  float grazing = smoothstep(0.08, 0.40, abs(dot(normalize(vNormal), normalize(vViewPosition))));
  normal = bumpNormal(vViewPosition, normal, h, 0.0038 * grazing);
}
`;

// Non-moire velvety knitted charcoal interior fleece (adapted from WH-ULT900N breakthrough!)
const WI_FELT_COLOR = /* glsl */`
{
  vec3 d1 = vec3((vObjPos.x + vObjPos.z) * 26.0, (vObjPos.x - vObjPos.z) * 7.0, vObjPos.y * 16.0);
  float knit = wiNoise3(d1) * 0.65 + wiNoise3(vObjPos * 58.0) * 0.35;
  diffuseColor.rgb = max(diffuseColor.rgb * mix(0.76, 1.24, knit), vec3(0.0014));
}
`;

const DIRECT_AO_AFTER = /* glsl */`
#ifdef USE_AOMAP
{
  float spAo = (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0;
  reflectedLight.directDiffuse *= mix(1.0, spAo, 0.72);
  reflectedLight.directSpecular *= mix(1.0, spAo, 0.54);
}
#endif
`;

// Balanced studio fill on rigid pods so foreground Black L-pod NEVER crushes to pitch black while preserving bevel sculpting!
const POD_BOUNCE_AFTER = /* glsl */`
#ifdef USE_AOMAP
{
  float spAo = (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0;
  reflectedLight.directDiffuse *= mix(1.0, spAo, 0.68);
  reflectedLight.directSpecular *= mix(1.0, spAo, 0.52);
}
#endif
{
  float fill = smoothstep(0.35, -0.75, normal.y) * 0.22 + smoothstep(-0.2, 0.85, abs(normal.x)) * 0.14;
  reflectedLight.indirectDiffuse += diffuseColor.rgb * fill;
}
`;

// Slender crisp Sony serif wordmark (10% finer refined stroke matching WI-1000XM2 pod print!)
function createSlenderSonyTexture(THREE) {
  const w = 1024, h = 256;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  const padX = w * 0.08;
  const scaleX = (w - padX * 2) / 1280;
  const scaleY = scaleX * 0.90;
  const drawH = 225.28 * scaleY;
  ctx.translate(padX, (h - drawH) * 0.5);
  ctx.scale(scaleX, scaleY);
  ctx.fillStyle = '#ffffff';
  if (typeof Path2D !== 'undefined') ctx.fill(new Path2D(SONY_WM_PATH));
  else { ctx.font = '700 205px Georgia, serif'; ctx.fillText('SONY', 40, 195); }
  ctx.restore();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

// Fine dark nylon diamond elastic netting (~1.05 mm authentic Sony pitch, ~30% delicate translucent charcoal strands -> ZERO harsh checkerboard slicing!)
function createElasticMeshTexture(THREE) {
  const w = 1024, h = 512;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  // Subtle delicate sheer veil + open transparent diamond holes (ZERO foggy sheet, ZERO chunky checkerboard!)
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(12, 13, 16, 0.08)';
  ctx.fillRect(0, 0, w, h);

  // 58x29 base x 2.0 repeat = ~116x58 cells across 156x81 mm (~1.3 mm authentic Sony diamond nylon netting!)
  // Soft dark core + subtle nylon specular thread catchlight so lattice reads across BOTH dark felt/coil AND bright metal!
  const cols = 58;
  const rows = 29;
  const dx = w / cols;
  const dy = h / rows;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(14, 15, 18, 0.62)';
  ctx.lineWidth = 2.65;
  ctx.beginPath();
  for (let i = -rows; i <= cols + rows; i++) {
    ctx.moveTo(i * dx, 0);
    ctx.lineTo((i + rows) * dx, h);
    ctx.moveTo(i * dx, h);
    ctx.lineTo((i + rows) * dx, 0);
  }
  ctx.stroke();

  // Delicate charcoal-grey nylon yarn crown highlight so open diamond weave catches light over dark interior felt & coil!
  ctx.strokeStyle = 'rgba(74, 78, 86, 0.36)';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  for (let i = -rows; i <= cols + rows; i++) {
    ctx.moveTo(i * dx, 0);
    ctx.lineTo((i + rows) * dx, h);
    ctx.moveTo(i * dx, h);
    ctx.lineTo((i + rows) * dx, 0);
  }
  ctx.stroke();

  // Subtle fine woven yarn intersections with soft sheen
  ctx.fillStyle = 'rgba(46, 49, 55, 0.64)';
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      ctx.beginPath(); ctx.arc(c * dx, r * dy, 1.45, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc((c + 0.5) * dx, (r + 0.5) * dy, 1.45, 0, Math.PI * 2); ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.0, 2.0);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 16;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

// Dead-flush 0.15 mm USB-C rubber flap perimeter hairline seam + subtle 3D recessed groove bump (ZERO thick marker outline!)
function createUsbFlapSeamTextures(THREE) {
  const w = 512, h = 192;
  const cvC = document.createElement('canvas');
  cvC.width = w; cvC.height = h;
  const cc = cvC.getContext('2d');
  cc.clearRect(0, 0, w, h);
  const pad = 28;
  const r = (h - pad * 2) * 0.5;
  const strokeStadium = (ctx, lw, style) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(pad + r, pad);
    ctx.lineTo(w - pad - r, pad);
    ctx.arc(w - pad - r, h * 0.5, r, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.lineTo(pad + r, h - pad);
    ctx.arc(pad + r, h * 0.5, r, Math.PI * 0.5, Math.PI * 1.5);
    ctx.closePath();
    ctx.stroke();
  };
  // Ultra-fine razor hairline seam (~0.15 mm real mold parting line!)
  strokeStadium(cc, 4.6, 'rgba(255, 255, 255, 0.80)');

  const cvB = document.createElement('canvas');
  cvB.width = w; cvB.height = h;
  const cb = cvB.getContext('2d');
  cb.fillStyle = '#ffffff';
  cb.fillRect(0, 0, w, h);
  cb.filter = 'blur(1.5px)';
  strokeStadium(cb, 5.5, '#383838');

  const map = new THREE.CanvasTexture(cvC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.flipY = false;
  map.needsUpdate = true;
  const bump = new THREE.CanvasTexture(cvB);
  bump.colorSpace = THREE.NoColorSpace;
  bump.anisotropy = 8;
  bump.flipY = false;
  bump.needsUpdate = true;
  return { map, bump };
}

function createRedRBadgeTexture(THREE) {
  const sz = 256;
  const cv = document.createElement('canvas');
  cv.width = sz; cv.height = sz;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);
  ctx.fillStyle = '#e53220';
  ctx.beginPath();
  ctx.arc(sz * 0.5, sz * 0.5, sz * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 152px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('R', sz * 0.5, sz * 0.54);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

function createPowerIconTexture(THREE) {
  // Crisp embossed Sony standby power symbol centered inside the real 3D recessed circular Power button well (hc_7 & hc_8!)
  const sz = 256;
  const cv = document.createElement('canvas');
  cv.width = sz; cv.height = sz;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(sz * 0.5, sz * 0.54, sz * 0.25, -Math.PI * 0.24, Math.PI * 1.24);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(sz * 0.5, sz * 0.21);
  ctx.lineTo(sz * 0.5, sz * 0.48);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

function createRemoteLegendTexture(THREE) {
  // Subtle crisp '+', '-', and 'C' glyphs matching y_WI-1000XM2_004.jpg & hc8_stowed_zoom.png!
  const w = 128, h = 768;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = '#ffffff';
  ctx.lineCap = 'round';

  // '+' symbol on upper rocker zone (z ≈ +1.05 in local height 2.92 centered at +0.02 -> v ≈ 0.15)
  const cyPlus = h * 0.165;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(w * 0.34, cyPlus); ctx.lineTo(w * 0.66, cyPlus);
  ctx.moveTo(w * 0.50, cyPlus - 20); ctx.lineTo(w * 0.50, cyPlus + 20);
  ctx.stroke();

  // '-' symbol on lower rocker zone (z ≈ -0.28 -> v ≈ 0.60)
  const cyMinus = h * 0.605;
  ctx.beginPath();
  ctx.moveTo(w * 0.50, cyMinus - 18); ctx.lineTo(w * 0.50, cyMinus + 18);
  ctx.stroke();

  // 'C' arc symbol centered on circular C button opening UPWARD, balanced subtle weight matching '+' and '-'!
  const cyC = h * 0.89;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.lineWidth = 7.0;
  ctx.beginPath();
  ctx.arc(w * 0.50, cyC, 18.5, -Math.PI * 0.25, Math.PI * 1.25);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

function createNfcNMarkTexture(THREE) {
  const sz = 256;
  const cv = document.createElement('canvas');
  cv.width = sz; cv.height = sz;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeRect(36, 36, sz - 72, sz - 72);
  ctx.beginPath();
  ctx.moveTo(82, 180);
  ctx.lineTo(82, 76);
  ctx.lineTo(174, 180);
  ctx.lineTo(174, 76);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

export function createWI1000XM2(ctx) {
  const { THREE, loader: gltfLoader, smooth, patched } = ctx;
  const rad = (d) => d * Math.PI / 180;
  const ownGeos = [], ownMats = [], ownTextures = [];
  const trackMat = (m) => { ownMats.push(m); return m; };
  const trackTex = (t) => { ownTextures.push(t); return t; };

  const sonyTex = trackTex(createSlenderSonyTexture(THREE));
  const meshTex = trackTex(createElasticMeshTexture(THREE));
  const usbSeamTex = createUsbFlapSeamTextures(THREE);
  trackTex(usbSeamTex.map); trackTex(usbSeamTex.bump);
  const nfcTex = trackTex(createNfcNMarkTexture(THREE));
  const badgeRTex = trackTex(createRedRBadgeTexture(THREE));
  const pwrIconTex = trackTex(createPowerIconTexture(THREE));
  const remLegendTex = trackTex(createRemoteLegendTexture(THREE));

  const budsRoot = new THREE.Group();
  const hpSpin = new THREE.Group();
  budsRoot.add(hpSpin);
  const hpHolder = new THREE.Group();
  // Match products_picture_WI-1000XM2.jpg & hc_wi1000xm2_1/2 sleek 3/4 neckband showcase angle!
  hpHolder.scale.setScalar(0.352);
  hpHolder.position.set(0.0, -0.02, 0.0);
  hpHolder.rotation.set(rad(18), rad(-24), 0, 'YXZ');
  hpSpin.add(hpHolder);

  const kaseRoot = new THREE.Group();
  const kaseSpin = new THREE.Group();
  kaseRoot.add(kaseSpin);
  const caseHolder = new THREE.Group();
  caseHolder.scale.setScalar(0.372);
  // Centered vertically in viewport with balanced 10-14% margins on all four sides (P0 #9!)
  caseHolder.position.set(0.0, -0.34, 0.0);
  // High top-crown 3/4 showcase clearly showing organic linen lid + unobstructed gleaming copper teardrop pull + flat woven grosgrain wrist strap!
  caseHolder.rotation.set(rad(72), rad(-10), rad(10), 'YXZ');
  kaseSpin.add(caseHolder);

  const kase = { root: kaseRoot, spin: kaseSpin, base: null, lid: new THREE.Group(), anchors: [], closedZip: [], openZip: [] };
  const HERO = { scale: 0.242, pos: [0.0, 0.22, 0.0], rot: [rad(18), rad(-24), 0] };
  const CASEREST = { pos: [0.0, -0.34, 0.0], tilt: 72, yaw: -10, roll: 10, scale: 0.355 };
  const CASEOPEN = { pos: [0.0, -0.82, 0.0], tilt: 24, yaw: -8, roll: 0, scale: 0.310 };
  const lerp = (a, b, t) => a + (b - a) * t;
  const centerNeutral = new THREE.Vector3();
  const centerFolded = new THREE.Vector3();
  const wiRig = { podL: null, podR: null, wireL: null, wireR: null };
  const caseMaterials = [];
  let caseScene = null;
  let currentCaseOpacity = 1;
  let readyDone = false;
  const vHeroScale = new THREE.Vector3(HERO.scale, HERO.scale, HERO.scale);
  const vScaleCur = new THREE.Vector3();
  const qHeroBase = new THREE.Quaternion().setFromEuler(new THREE.Euler(HERO.rot[0], HERO.rot[1], HERO.rot[2], 'YXZ'));
  const qCaseRest = new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(CASEREST.tilt), rad(CASEREST.yaw), rad(CASEREST.roll), 'YXZ'));
  const qCaseOpen = new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(CASEOPEN.tilt), rad(CASEOPEN.yaw), rad(CASEOPEN.roll), 'YXZ'));
  const qSeatedLocal = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0, 'YXZ'));
  const mSeatedLocal = new THREE.Matrix4().compose(new THREE.Vector3(1.05, 0.16, 0.0), qSeatedLocal, new THREE.Vector3(0.50, 0.36, 0.50));
  const vAxisY = new THREE.Vector3(0, 1, 0);
  const vHeroCenter = new THREE.Vector3(HERO.pos[0], HERO.pos[1], HERO.pos[2]);
  const vOffset = new THREE.Vector3();
  const vCenterSeated = new THREE.Vector3();
  const vCenterCur = new THREE.Vector3();
  const vCurCenter = new THREE.Vector3();
  const vPosSeated = new THREE.Vector3();
  const vScaleSeated = new THREE.Vector3();
  const qSpinY = new THREE.Quaternion();
  const qCur = new THREE.Quaternion();
  const qHeroWorld = new THREE.Quaternion();
  const qSeatedWorld = new THREE.Quaternion();
  const mSeatedWorld = new THREE.Matrix4();
  const MATS = {
    bands: [], pods: [], topRails: [], seams: [], jackRims: [], usbSeams: [], accents: [], logos: [], tips: [], tipCores: [], wires: [],
    pwrIcons: [], remLegends: [],
  };
  let lastFinish = finishCopy('black');

  function upgradeMaterial(orig, isCase) {
    const name = ((orig && orig.name) || '').replace(/\.\d+$/, '');
    const ao = orig && orig.aoMap ? orig.aoMap : null;

    if (name === 'MAT_WI_BadgeR') {
      return trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: badgeRTex,
        transparent: true, alphaTest: 0.12, opacity: 0.98,
        roughness: 0.36, metalness: 0.04, envMapIntensity: 0.90,
        depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), 'wi-badge-r', {}, {}, { vertex: false, rim: false, aces: true }));
    }
    if (name === 'MAT_WI_TopRail') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x202226, roughness: 0.24, metalness: 0.48,
        clearcoat: 0.42, clearcoatRoughness: 0.22, specularIntensity: 0.68, envMapIntensity: 1.15,
      }), 'wi-top-rail', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.topRails.push(m);
      return m;
    }
    if (name === 'MAT_WI_Seam') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x161719, roughness: 0.72, metalness: 0.0, specularIntensity: 0.14, envMapIntensity: 0.36,
      }), 'wi-seam', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.seams.push(m);
      return m;
    }
    if (name === 'MAT_WI_UsbSeam') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x161618, map: usbSeamTex.map, bumpMap: usbSeamTex.bump, bumpScale: 0.014,
        transparent: true, alphaTest: 0.05, opacity: 0.88,
        roughness: 0.68, metalness: 0.0, specularIntensity: 0.06,
        depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), 'wi-usb-seam', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.usbSeams.push(m);
      return m;
    }
    if (name === 'MAT_WI_PowerIcon') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x909296, map: pwrIconTex, transparent: true, alphaTest: 0.08, opacity: 0.92,
        roughness: 0.44, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), 'wi-pwr-ico', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.pwrIcons.push(m);
      return m;
    }
    if (name === 'MAT_WI_RemoteLegend') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x707276, map: remLegendTex, transparent: true, alphaTest: 0.08, opacity: 0.85,
        roughness: 0.48, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), 'wi-rem-leg', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.remLegends.push(m);
      return m;
    }
    if (name === 'MAT_WI_Nfc') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x242428, map: nfcTex, transparent: true, alphaTest: 0.10, opacity: 0.94,
        roughness: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), 'wi-nfc', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.nfc = m;
      return m;
    }
    if (name === 'MAT_WI_Logo') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: sonyTex, emissive: 0xffffff, emissiveMap: sonyTex, emissiveIntensity: 0.24,
        transparent: true, alphaTest: 0.12, opacity: 0.99,
        roughness: 0.20, metalness: 0.92, envMapIntensity: 2.05,
        depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), 'wi-logo', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.logos.push(m);
      return m;
    }
    if (name === 'MAT_WI_Accent') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xd88848, emissive: 0x5c3416, emissiveIntensity: 0.22,
        roughness: 0.20, metalness: 0.92, envMapIntensity: 2.10,
        aoMap: ao, aoMapIntensity: ao ? 0.50 : 0.0,
      }), 'wi-accent', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true }));
      MATS.accents.push(m);
      return m;
    }
    if (name === 'MAT_WI_JackRim') {
      // Subtle recessed dark anodized matte rim/bevel (dark gunmetal on Black, muted warm grey on Silver — ZERO white googly-eye!)
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x1c1c1e, roughness: 0.36, metalness: 0.42, envMapIntensity: 0.68,
      }), 'wi-jack-rim', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.jackRims.push(m);
      return m;
    }
    if (name === 'MAT_WI_TipCore') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x18181a, roughness: 0.56, metalness: 0.0, envMapIntensity: 0.52,
      }), 'wi-tip-core', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.tipCores.push(m);
      return m;
    }
    if (name === 'MAT_WI_Tip') {
      // Soft matte-satin frosted translucent Sony hybrid silicone (ZERO glossy clear-glass dots or harsh inner bore contrast!)
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x2a2c32, roughness: 0.66, metalness: 0.0, clearcoat: 0.0, ior: 1.38,
        specularIntensity: 0.24, transparent: true, opacity: 0.80, depthWrite: false,
        sheen: 0.48, sheenRoughness: 0.68, sheenColor: new THREE.Color(0.32, 0.34, 0.36),
        aoMap: ao, aoMapIntensity: ao ? 0.34 : 0.0, envMapIntensity: 0.46,
      }), 'wi-tip', {}, {
        pars: WI_PARS,
        after: { normal_fragment_maps: WI_SILICONE_BUMP, aomap_fragment: DIRECT_AO_AFTER },
      }, { vertex: true, rim: false, aces: true }));
      MATS.tips.push(m);
      return m;
    }
    if (name === 'MAT_WI_Wire') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x121315, roughness: 0.62, metalness: 0.0, envMapIntensity: 0.58,
        aoMap: ao, aoMapIntensity: ao ? 0.74 : 0.0,
      }), 'wi-wire', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true }));
      MATS.wires.push(m);
      return m;
    }
    if (name === 'MAT_WI_Band') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x1a1a1c, roughness: 0.76, metalness: 0.0, sheen: 0.16, sheenRoughness: 0.80,
        aoMap: ao, aoMapIntensity: ao ? 0.78 : 0.0, envMapIntensity: 0.50,
      }), 'wi-band', {}, {
        pars: WI_PARS,
        after: { color_fragment: WI_SILICONE_COLOR, normal_fragment_maps: WI_SILICONE_BUMP, aomap_fragment: DIRECT_AO_AFTER },
      }, { vertex: true, rim: false, aces: true }));
      MATS.bands.push(m);
      return m;
    }
    if (name === 'MAT_WI_CaseFabric') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x2c2827, aoMap: ao, aoMapIntensity: ao ? 0.82 : 0.0,
        roughness: 0.94, metalness: 0.0, sheen: 0.14, sheenRoughness: 0.82, envMapIntensity: 0.46,
        side: THREE.DoubleSide,
      }), 'wi-case-fab', {}, {
        pars: WI_FABRIC_PARS,
        after: { color_fragment: WI_FABRIC_COLOR, normal_fragment_maps: WI_FABRIC_BUMP, aomap_fragment: DIRECT_AO_AFTER },
      }, { vertex: true, rim: false, aces: true }));
      MATS.caseFabric = m;
      return m;
    }
    if (name === 'MAT_WI_CaseTrim') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x141517, roughness: 0.92, metalness: 0.0, sheen: 0.16, sheenRoughness: 0.84,
        aoMap: ao, aoMapIntensity: ao ? 0.78 : 0.0, envMapIntensity: 0.44,
      }), 'wi-case-trim', {}, {
        pars: WI_PARS,
        after: { color_fragment: WI_TRIM_COLOR, normal_fragment_maps: WI_TRIM_BUMP, aomap_fragment: DIRECT_AO_AFTER },
      }, { vertex: true, rim: false, aces: true }));
      MATS.caseTrim = m;
      return m;
    }
    if (name === 'MAT_WI_CaseCable') {
      return trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x131416, roughness: 0.44, metalness: 0.0,
        aoMap: ao, aoMapIntensity: ao ? 0.78 : 0.0, envMapIntensity: 0.58,
      }), 'wi-case-cable', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true }));
    }
    if (name === 'MAT_WI_CaseMesh') {
      // Fine delicate translucent black nylon diamond elastic netting (ZERO checkerboard slicing, ZERO fog sheet!)
      return trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: meshTex,
        transparent: true, opacity: 0.88, alphaTest: 0.0, depthWrite: false,
        roughness: 0.72, metalness: 0.0, sheen: 0.16, sheenRoughness: 0.78, envMapIntensity: 0.44,
        side: THREE.DoubleSide,
      }), 'wi-case-mesh', {}, {}, { vertex: false, rim: false, aces: true }));
    }
    if (name === 'MAT_WI_CaseFelt') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x16171a, aoMap: ao, aoMapIntensity: ao ? 0.88 : 0.0,
        roughness: 0.94, sheen: 0.18, sheenRoughness: 0.84, envMapIntensity: 0.48,
        side: THREE.DoubleSide,
      }), 'wi-case-felt', {}, {
        pars: WI_PARS,
        after: { color_fragment: WI_FELT_COLOR, aomap_fragment: DIRECT_AO_AFTER },
      }, { vertex: true, rim: false, aces: true }));
      MATS.caseFelt = m;
      return m;
    }
    if (name === 'MAT_WI_CaseZipper') {
      return trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x16171a, roughness: 0.38, metalness: 0.32,
        aoMap: ao, aoMapIntensity: ao ? 0.78 : 0.0, envMapIntensity: 0.74,
      }), 'wi-zip', {}, {
        after: { color_fragment: WI_ZIP_TEETH_COLOR, normal_fragment_maps: WI_ZIP_TEETH_BUMP, aomap_fragment: DIRECT_AO_AFTER },
      }, { vertex: true, rim: false, aces: true }));
    }
    if (name === 'MAT_WI_CasePull') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xd88a4c, roughness: 0.18, metalness: 0.95, clearcoat: 0.35, clearcoatRoughness: 0.16, envMapIntensity: 2.15,
        aoMap: ao, aoMapIntensity: ao ? 0.52 : 0.0,
      }), 'wi-case-pull', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true }));
      MATS.casePull = m;
      return m;
    }
    if (name === 'MAT_WI_GoldMetal') {
      // Authentic brushed/polished 24k gold 3.5 mm TRS plugs tucked cleanly BEHIND fine nylon mesh (NO artificial emissive glow!)
      return trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: new THREE.Color(0.92, 0.68, 0.22),
        roughness: 0.22, metalness: 0.96, envMapIntensity: 1.95,
      }), 'wi-gold', {}, {}, { vertex: false, rim: false, aces: true }));
    }
    if (name === 'MAT_WI_SilverMetal') {
      return trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xdce0e6, roughness: 0.24, metalness: 0.94, envMapIntensity: 1.90,
      }), 'wi-silver', {}, {}, { vertex: false, rim: false, aces: true }));
    }
    if (name.includes('Dark') || name === 'MAT_WI_Led') {
      return trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x090a0c, roughness: 0.84,
        aoMap: ao, aoMapIntensity: ao ? 0.82 : 0.0, envMapIntensity: 0.48,
      }), 'wi-dark', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true }));
    }

    // Default: buttery-smooth satin polycarbonate pods, remote & earbuds (NO high-freq bump aliasing -> ZERO specular speckle noise on flat silver earbud faceplates!)
    const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
      name, color: 0x222224, aoMap: ao, aoMapIntensity: ao ? 0.72 : 0.0,
      roughness: 0.42, metalness: 0.06, clearcoat: 0.04, clearcoatRoughness: 0.42,
      ior: 1.48, specularIntensity: 0.44, envMapIntensity: 0.76,
    }), 'wi-pod', {}, {
      pars: WI_PARS,
      after: { color_fragment: WI_SILICONE_COLOR, aomap_fragment: POD_BOUNCE_AFTER },
    }, { vertex: true, rim: false, aces: true }));
    MATS.pods.push(m);
    return m;
  }

  function applyFinish(f) {
    lastFinish = f;
    const isSilver = f.pod[0] > 0.3;
    for (const bm of MATS.bands) {
      bm.color.setRGB(...f.band);
      bm.roughness = isSilver ? 0.72 : 0.76;
    }
    for (const pm of MATS.pods) {
      pm.color.setRGB(...f.pod);
      pm.metalness = isSilver ? 0.36 : 0.06;
      pm.roughness = isSilver ? 0.34 : 0.44;
      pm.clearcoat = isSilver ? 0.10 : 0.04;
      pm.envMapIntensity = isSilver ? 0.96 : 0.70;
    }
    if (f.topRail) {
      for (const tr of MATS.topRails) {
        tr.color.setRGB(...f.topRail);
        tr.metalness = isSilver ? 0.72 : 0.48;
        tr.roughness = isSilver ? 0.22 : 0.24;
      }
    }
    if (f.seam) for (const sm of MATS.seams) sm.color.setRGB(...f.seam);
    if (f.jackRim) for (const jr of MATS.jackRims) jr.color.setRGB(...f.jackRim);
    if (f.usbSeam) for (const us of MATS.usbSeams) us.color.setRGB(...f.usbSeam);
    for (const am of MATS.accents) {
      am.color.setRGB(...f.accent);
      if (am.emissive) am.emissive.setRGB(f.accent[0] * 0.22, f.accent[1] * 0.22, f.accent[2] * 0.22);
    }
    for (const wm of MATS.wires) wm.color.setRGB(...f.wire);
    for (const tm of MATS.tips) {
      tm.color.setRGB(...f.tip);
      if (tm.sheenColor && f.tipSheen) tm.sheenColor.setRGB(...f.tipSheen);
    }
    if (f.tipCore) for (const tc of MATS.tipCores) tc.color.setRGB(...f.tipCore);
    for (const lm of MATS.logos) {
      lm.color.setRGB(...f.logo);
      if (lm.emissive) lm.emissive.setRGB(...f.logo);
      lm.emissiveIntensity = isSilver ? 0.14 : 0.24;
    }
    if (f.pwrIcon) for (const pi of MATS.pwrIcons) pi.color.setRGB(...f.pwrIcon);
    if (f.remLegend) for (const rl of MATS.remLegends) rl.color.setRGB(...f.remLegend);
    if (MATS.nfc && f.nfc) MATS.nfc.color.setRGB(...f.nfc);
    if (MATS.caseFabric) MATS.caseFabric.color.setRGB(...f.caseFabric);
    if (MATS.caseFelt) MATS.caseFelt.color.setRGB(...f.caseFelt);
    if (MATS.caseTrim && f.caseTrim) MATS.caseTrim.color.setRGB(...f.caseTrim);
    if (MATS.casePull) MATS.casePull.color.setRGB(...f.casePull);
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
      const key = ((orig && orig.name) || 'MAT_WI_Pod').replace(/\.\d+$/, '');
      if (!hpMap.has(key)) {
        const up = upgradeMaterial(orig, false);
        hpMap.set(key, up);
        if (orig && orig !== up) orig.dispose();
      }
      o.material = hpMap.get(key);
    });
    hpHolder.add(hpGltf.scene);
    // Rig flexible neckband joints so the pods & earbud wires fold neatly flat into the oval pouch
    // during pack/unpack (zero bottom wall clipping, zero static swap).
    hpGltf.scene.updateMatrixWorld(true);
    const podL = new THREE.Group(), podR = new THREE.Group();
    const wireL = new THREE.Group(), wireR = new THREE.Group();
    podL.position.set(4.9, -2.0, 0.4);
    podR.position.set(-4.9, -2.0, 0.4);
    wireL.position.set(4.81, -2.45, 1.25);
    wireR.position.set(-4.81, -2.45, 1.25);
    hpGltf.scene.add(podL, podR, wireL, wireR);
    hpGltf.scene.updateMatrixWorld(true);
    podL.attach(wireL);
    podR.attach(wireR);
    hpGltf.scene.updateMatrixWorld(true);
    const POD_L_NAMES = new Set(['WI_Pod_L', 'WI_PodRail_L', 'WI_PodLogo_L', 'WI_PowerCap_L', 'WI_PowerIcon_L', 'WI_UsbFlapSeam_L', 'WI_JackRim_L', 'WI_JackSleeve_L', 'WI_WireCollar_L', 'WI_LeftCollarDot']);
    const POD_R_NAMES = new Set(['WI_Pod_R', 'WI_PodRail_R', 'WI_WireCollar_R', 'WI_RightCollarBadge', 'WI_RightNfcMark']);
    const lPod = [], rPod = [], lWire = [], rWire = [];
    // Use top-level children of hpGltf.scene so multi-material Groups (e.g. WI_Pod_L -> WI_Pod_L_1/2)
    // stay intact and never fall into the wire-fold pivot!
    for (const o of hpGltf.scene.children.slice()) {
      if (o === podL || o === podR) continue;
      const nm = o.name || '';
      if (POD_L_NAMES.has(nm)) lPod.push(o);
      else if (POD_R_NAMES.has(nm)) rPod.push(o);
      else if (nm === 'WI_Neckband') continue;
      else if (nm.includes('_R') && !nm.startsWith('WI_InlineRemote')) rWire.push(o);
      else lWire.push(o);
    }
    for (const o of lPod) podL.attach(o);
    for (const o of rPod) podR.attach(o);
    for (const o of lWire) wireL.attach(o);
    for (const o of rWire) wireR.attach(o);
    wiRig.podL = podL; wiRig.podR = podR; wiRig.wireL = wireL; wiRig.wireR = wireR;
    const setWiFoldMeasure = (f) => {
      podL.rotation.x = -rad(18) * f;
      podR.rotation.x = -rad(18) * f;
      wireL.rotation.x = -rad(70) * f;
      wireR.rotation.x = -rad(70) * f;
    };
    setWiFoldMeasure(0);
    hpGltf.scene.updateMatrixWorld(true);
    new THREE.Box3().setFromObject(hpGltf.scene).getCenter(centerNeutral);
    setWiFoldMeasure(1);
    hpGltf.scene.updateMatrixWorld(true);
    new THREE.Box3().setFromObject(hpGltf.scene).getCenter(centerFolded);
    setWiFoldMeasure(0);

    const caseMap = new Map();
    caseGltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      ownGeos.push(o.geometry);
      const orig = o.material;
      const key = ((orig && orig.name) || 'MAT_WI_CaseFabric').replace(/\.\d+$/, '');
      if (!caseMap.has(key)) {
        const up = upgradeMaterial(orig, true);
        caseMap.set(key, up);
        caseMaterials.push({ mat: up, baseTransparent: !!up.transparent, baseOpacity: up.opacity ?? 1, baseDepthWrite: up.depthWrite !== false });
        if (orig && orig !== up) orig.dispose();
      }
      o.material = caseMap.get(key);
      if (o.name === 'WI_LidMeshPocket') o.renderOrder = 3;
      if (o.name === 'WI_LidMeshHem') o.renderOrder = 4;
      // Tuck dual 3.5mm gold TRS plugs + L-plug leads cleanly inside the oval lid rim.
      if (o.name && (o.name.startsWith('WI_LidGold') || o.name.startsWith('WI_LidLPlug'))) {
        o.position.x -= 1.55;
        o.position.z -= 0.12;
      }
      if (o.name && o.name.startsWith('WI_Stowed')) {
        kase.anchors.push({ node: o, y: o.position.y, side: 'stowed' });
      }
      if (o.name && o.name.startsWith('WI_CaseClosedZip')) kase.closedZip.push({ node: o, y: o.position.y, z: o.position.z });
      if (o.name && o.name.startsWith('WI_CaseOpenZip')) kase.openZip.push(o);
    });
    caseHolder.add(caseGltf.scene);
    caseScene = caseGltf.scene;
    kase.base = caseGltf.scene;
    const pivotObj = caseGltf.scene.getObjectByName('WI_CaseLidPivot');
    if (pivotObj) kase.lid = pivotObj;

    readyDone = true;
    applyFinish(lastFinish);
  });

  function finishCopy(name, from) {
    const src = from || FINISHES[name] || FINISHES.black;
    return Object.fromEntries(KEYS.map((k) => [k, src[k].slice()]));
  }

  function syncZipVisibility(isOpen) {
    for (const cz of kase.closedZip) {
      cz.node.visible = !isOpen;
      cz.node.position.y = cz.y;
      cz.node.position.z = cz.z;
    }
    for (const oz of kase.openZip) oz.visible = isOpen;
  }

  const LID_OPEN = rad(108);
  function setCaseOpacity(alpha) {
    const clamped = clamp01(alpha);
    if (Math.abs(clamped - currentCaseOpacity) < 1e-4) return;
    currentCaseOpacity = clamped;
    const isSolid = clamped >= 0.99;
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
  function setWiFold(foldAmt) {
    const f = clamp01(foldAmt);
    if (wiRig.podL) wiRig.podL.rotation.x = -rad(18) * f;
    if (wiRig.podR) wiRig.podR.rotation.x = -rad(18) * f;
    if (wiRig.wireL) wiRig.wireL.rotation.x = -rad(70) * f;
    if (wiRig.wireR) wiRig.wireR.rotation.x = -rad(70) * f;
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
      setCaseOpacity(1);
      setWiFold(0);
      vOffset.copy(centerNeutral).multiplyScalar(HERO.scale).applyQuaternion(qHeroBase);
      hpHolder.position.copy(vHeroCenter).sub(vOffset);
      hpHolder.quaternion.copy(qHeroBase);
      hpHolder.scale.setScalar(HERO.scale);
      const lid = clamp01(st.lid || 0);
      kase.lid.rotation.x = -LID_OPEN * lid;
      caseHolder.rotation.set(rad(CASEREST.tilt - 42 * lid), rad(CASEREST.yaw - 6 * lid), rad(CASEREST.roll * (1 - lid)), 'YXZ');
      caseHolder.scale.setScalar(CASEREST.scale - 0.039 * lid);
      caseHolder.position.set(CASEREST.pos[0], CASEREST.pos[1] - 0.26 * lid, CASEREST.pos[2]);
      for (const an of kase.anchors) an.node.visible = lid > 0.02;
      syncZipVisibility(lid > 0.06);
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
      setWiFold(0);
      qSpinY.setFromAxisAngle(vAxisY, a);
      qHeroWorld.multiplyQuaternions(qSpinY, qHeroBase);
      vOffset.copy(centerNeutral).multiplyScalar(HERO.scale).applyQuaternion(qHeroWorld);
      hpHolder.position.copy(vHeroCenter).sub(vOffset);
      hpHolder.quaternion.copy(qHeroWorld);
      hpHolder.scale.setScalar(HERO.scale);
      syncZipVisibility(false);
      budsRoot.visible = true;
      return;
    }
    const tOpen = smooth(clamp01((1 - p) / 0.26));
    const tExit = smooth(clamp01((0.36 - p) / 0.34));
    const uLift = clamp01((0.76 - p) / 0.72);
    const tLift = 0.55 * uLift + 0.45 * smooth(uLift);
    const unfoldT = smooth(clamp01((tLift - 0.18) / 0.68));

    const caseX = lerp(CASEREST.pos[0], CASEOPEN.pos[0], tOpen);
    const caseY = lerp(CASEREST.pos[1], CASEOPEN.pos[1], tOpen) - 5.2 * tExit;
    const caseZ = lerp(CASEREST.pos[2], CASEOPEN.pos[2], tOpen) - 1.8 * tExit - 1.25 * tLift;
    const caseScale = lerp(CASEREST.scale, CASEOPEN.scale, tOpen) * (1 - 0.12 * tExit);
    const qCase = qCur.slerpQuaternions(qCaseRest, qCaseOpen, tOpen);

    kaseRoot.renderOrder = -2;
    budsRoot.renderOrder = 2;

    kaseSpin.rotation.y = a;
    caseHolder.position.set(caseX, caseY, caseZ);
    caseHolder.quaternion.copy(qCase);
    caseHolder.scale.setScalar(caseScale);
    kase.lid.rotation.x = -LID_OPEN * tOpen;
    setCaseOpacity(1);
    for (const an of kase.anchors) an.node.visible = false;
    syncZipVisibility(false);
    for (const cz of kase.closedZip) {
      cz.node.position.y = cz.y - 1.05 * tOpen;
      cz.node.position.z = cz.z - 0.55 * tOpen;
    }
    kaseRoot.visible = tExit < 0.995;

    if (tOpen <= 0.015 && p > 0.98) {
      setWiFold(1);
      return;
    }

    kaseRoot.updateMatrixWorld(true);
    mSeatedWorld.multiplyMatrices(caseScene.matrixWorld, mSeatedLocal);
    mSeatedWorld.decompose(vPosSeated, qSeatedWorld, vScaleSeated);
    vOffset.copy(centerFolded).multiply(vScaleSeated).applyQuaternion(qSeatedWorld);
    vCenterSeated.copy(vPosSeated).add(vOffset);

    qSpinY.setFromAxisAngle(vAxisY, a);
    qHeroWorld.multiplyQuaternions(qSpinY, qHeroBase);
    setWiFold(1 - unfoldT);
    vCenterCur.lerpVectors(centerFolded, centerNeutral, unfoldT);

    const arcSin = Math.sin(Math.PI * tLift);
    vCurCenter.lerpVectors(vCenterSeated, vHeroCenter, tLift);
    vCurCenter.y += 0.55 * arcSin;
    vCurCenter.z += 1.55 * arcSin;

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
