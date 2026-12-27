// SunPods hero: Sony WF-C700N (YY2968) earbuds and river-pebble charging case (Pass R22).
// - Signature Sony fine diagonal cross-hatch / diamond micro-knurl via equal-scale 3D triplanar hardware-mipmapped
//   CanvasTexture (`textureGrad`, ZERO vertical striping, ZERO moire, crisp diamond grip per rtings_design_large.jpg & s7_15!).
// - True fine interlaced diagonal metallic wire mesh on #2 ANC mic grille color-matched per SKU (ZERO flat polka dots!).
// - Distinctly deeper, richer open-case inner cradle tray & lid cavity contrast measured directly from official s7_13,
//   lavender_06, white_06, black_06 sRGB values; elevated seated buds (`y=1.52`) clearly showing waist seam & ANC grille!
// - Authentic recycled-resin Sage micro-speckles (+30% readability), soft tone-on-tone Sage deboss, crisp dark #1 button moat!
import {
  SONY_WM_PATH, clamp01, createSonyWordmarkTexture, createCaseBottomPrintTexture, createLRMarkTexture, mirrorGroupX,
} from './earbud_common.js';

const BUD_GLB_URL = new URL('./wf_c700n/wf_c700n_bud.glb', import.meta.url).href;
const CASE_GLB_URL = new URL('./wf_c700n/wf_c700n_case.glb', import.meta.url).href;

const FINISHES = {
  black: {
    // Lifted studio charcoal floor matching black_01, black_06, black_07 (#434748 territory, never crushes black!)
    shell: [0.044, 0.047, 0.048],
    button: [0.046, 0.049, 0.050],
    groove: [0.0010, 0.0012, 0.0014],
    seam: [0.014, 0.015, 0.016],
    tip: [0.135, 0.142, 0.148],
    tipCore: [0.112, 0.118, 0.124],
    tipSheen: [0.22, 0.23, 0.24],
    stem: [0.078, 0.082, 0.086],
    mic: [0.130, 0.136, 0.140],
    print: [0.30, 0.31, 0.31],
    lrPrint: [0.30, 0.32, 0.33],
    caseShell: [0.044, 0.047, 0.048],
    lidInner: [0.024, 0.026, 0.028],
    caseInner: [0.027, 0.029, 0.031],
    casePrint: [0.042, 0.044, 0.045],
    botPrint: [0.16, 0.17, 0.18],
    usbBezel: [0.048, 0.052, 0.055],
    ledOff: [0.058, 0.062, 0.066],
    speckle: [0.00, 0, 0],
  },
  white: {
    // Crisp cool off-white exterior & buds vs noticeably cooler/darker matte inner tray (white_06_111281.webp!)
    shell: [1.22, 1.23, 1.22],
    button: [1.24, 1.25, 1.23],
    groove: [0.068, 0.072, 0.074],
    seam: [0.68, 0.69, 0.68],
    tip: [1.05, 1.07, 1.07],
    tipCore: [0.98, 1.00, 1.00],
    tipSheen: [1.10, 1.12, 1.12],
    stem: [1.00, 1.02, 1.01],
    mic: [0.68, 0.70, 0.72],
    print: [0.38, 0.39, 0.40],
    lrPrint: [0.36, 0.37, 0.38],
    caseShell: [1.20, 1.21, 1.19],
    lidInner: [0.80, 0.82, 0.81],
    caseInner: [0.75, 0.77, 0.77],
    casePrint: [0.98, 0.99, 0.97],
    botPrint: [0.42, 0.43, 0.44],
    usbBezel: [0.32, 0.34, 0.36],
    ledOff: [0.11, 0.12, 0.12],
    speckle: [0.00, 0, 0],
  },
  lavender: {
    // Saturated luminous periwinkle-lavender buds & outer rim vs deeper cooler periwinkle tray + rich violet tips (lav_01 & lav_06!)
    shell: [0.53, 0.57, 1.12],
    button: [0.55, 0.59, 1.14],
    groove: [0.040, 0.052, 0.180],
    seam: [0.27, 0.31, 0.74],
    tip: [0.24, 0.16, 0.94],
    tipCore: [0.21, 0.15, 0.84],
    tipSheen: [0.54, 0.46, 1.05],
    stem: [0.28, 0.23, 0.82],
    mic: [0.44, 0.50, 0.86],
    print: [1.94, 1.96, 2.00],
    lrPrint: [0.18, 0.22, 0.48],
    caseShell: [0.49, 0.54, 1.06],
    lidInner: [0.24, 0.28, 0.74],
    caseInner: [0.20, 0.24, 0.68],
    casePrint: [0.42, 0.47, 0.92],
    botPrint: [0.20, 0.24, 0.52],
    usbBezel: [0.26, 0.30, 0.54],
    ledOff: [0.10, 0.11, 0.18],
    speckle: [0.00, 0, 0],
  },
  sage: {
    // Fresh bright pastel mint-sage outer shell & buds (#B0CAB0 lifted!) vs distinctly deeper muted sage tray + sage metallic grille!
    shell: [0.56, 1.08, 0.57],
    button: [0.58, 1.10, 0.59],
    groove: [0.025, 0.085, 0.032],
    seam: [0.26, 0.58, 0.28],
    tip: [0.48, 0.84, 0.58],
    tipCore: [0.43, 0.76, 0.52],
    tipSheen: [0.80, 0.97, 0.84],
    stem: [0.42, 0.76, 0.46],
    mic: [0.46, 0.78, 0.48],
    print: [1.98, 2.00, 1.98],
    lrPrint: [0.15, 0.32, 0.17],
    caseShell: [0.54, 1.05, 0.55],
    lidInner: [0.24, 0.55, 0.27],
    caseInner: [0.21, 0.50, 0.24],
    casePrint: [0.48, 0.94, 0.50],
    botPrint: [0.18, 0.38, 0.20],
    usbBezel: [0.22, 0.36, 0.24],
    ledOff: [0.10, 0.14, 0.11],
    speckle: [1.00, 0, 0],
  },
};

const KEYS = Object.keys(FINISHES.black);
const HERO0 = { posL: [-1.82, 0.02, 0.0], posR: [1.82, 0.02, 0.0], rotL: [10, 8, 8], rotR: [10, -8, -8], scale: 0.92, dy: 0.02, caseDy: -0.04 };
const CASE0 = { lidOpenDeg: 104 };

const C700_SHADER_PARS = /* glsl */`
uniform float uC7Speckle;
uniform sampler2D uC7Knurl;
float c7Hash3(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float c7Noise3(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(c7Hash3(i + vec3(0,0,0)), c7Hash3(i + vec3(1,0,0)), f.x),
        mix(c7Hash3(i + vec3(0,1,0)), c7Hash3(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(c7Hash3(i + vec3(0,0,1)), c7Hash3(i + vec3(1,0,1)), f.x),
        mix(c7Hash3(i + vec3(0,1,1)), c7Hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float c7Fleck(vec3 p, float scale, float rarity, float radius) {
  vec3 sp = p * scale;
  vec3 i = floor(sp);
  vec3 f = fract(sp);
  float h = c7Hash3(i);
  if (h < rarity) return 0.0;
  vec3 j = vec3(c7Hash3(i + vec3(11.3, 2.7, 5.1)), c7Hash3(i + vec3(4.1, 15.8, 8.2)), c7Hash3(i + vec3(7.9, 6.2, 13.4))) * 0.64 + 0.18;
  return 1.0 - smoothstep(radius * 0.40, radius, length(f - j));
}
// True Y-up surface-normal-weighted 3D triplanar hardware-mipmapped 45-deg diagonal diamond micro-knurl!
// Uses actual smooth vertex normal vObjN (identical on both base and pivot-shifted lid!) and Nyquist-safe pitch
// (cells=8, s=1.35 -> 10.8 cycles/10mm -> ~7.6 px/diamond, ZERO horizontal lathe banding / ZERO moire!).
float c7TriKnurl(vec3 p) {
  vec3 w = pow(abs(normalize(vObjN + vec3(1e-5))), vec3(4.0));
  w /= (w.x + w.y + w.z + 1e-5);
  float s = 1.35;
  vec2 uvX = p.yz * s;
  vec2 uvY = p.xz * s;
  vec2 uvZ = p.xy * s;
  float kX = textureGrad(uC7Knurl, uvX, dFdx(uvX), dFdy(uvX)).b;
  float kY = textureGrad(uC7Knurl, uvY, dFdx(uvY), dFdy(uvY)).b;
  float kZ = textureGrad(uC7Knurl, uvZ, dFdx(uvZ), dFdy(uvZ)).b;
  return w.x * kX + w.y * kY + w.z * kZ;
}
`;

const C700_COLOR_AFTER = /* glsl */`
{
  float gFine = (c7Noise3(vObjPos * 230.0) - 0.5) * 0.010;
  diffuseColor.rgb = max(diffuseColor.rgb * (1.0 + gFine), vec3(0.002));
  if (uC7Speckle > 0.01) {
    // Authentic Sony Sage Green recycled-resin dark-olive micro-flecks (clearly readable at hero scale per sage_primary!)
    float sp = max(
      c7Fleck(vObjPos, 54.0, 0.72, 0.23),
      c7Fleck(vObjPos + vec3(5.2, 3.1, 7.4), 88.0, 0.76, 0.21) * 0.85
    );
    diffuseColor.rgb *= mix(1.0, 0.65, sp * clamp(uC7Speckle, 0.0, 1.0));
  }
}
`;

const C700_BUMP_AFTER = /* glsl */`
{
  float h = c7Noise3(vObjPos * 230.0);
  normal = bumpNormal(vViewPosition, normal, h, 0.00022);
}
`;

const C700_CASE_BUMP_AFTER = /* glsl */`
{
  float knurl = c7TriKnurl(vObjPos);
  float hFine = c7Noise3(vObjPos * 210.0);
  float grazing = smoothstep(0.26, 0.62, abs(dot(normalize(vNormal), normalize(vViewPosition))));
  normal = bumpNormal(vViewPosition, normal, knurl, 0.00145 * grazing);
  normal = bumpNormal(vViewPosition, normal, hFine, 0.00016);
}
`;

const C700_CASE_ROUGH_AFTER = /* glsl */`
{
  float knurlR = c7TriKnurl(vObjPos);
  roughnessFactor = clamp(roughnessFactor + (0.5 - knurlR) * 0.14, 0.28, 0.95);
}
`;

const C700_CASE_COLOR_AFTER = /* glsl */`
{
  float knurlC = c7TriKnurl(vObjPos);
  float gFine = (c7Noise3(vObjPos * 210.0) - 0.5) * 0.006;
  diffuseColor.rgb = max(diffuseColor.rgb * (1.0 + gFine + (knurlC - 0.5) * 0.075), vec3(0.002));
  if (uC7Speckle > 0.01) {
    float sp = max(
      c7Fleck(vObjPos, 52.0, 0.74, 0.21),
      c7Fleck(vObjPos + vec3(4.1, 8.7, 2.3), 84.0, 0.78, 0.19) * 0.82
    );
    diffuseColor.rgb *= mix(1.0, 0.70, sp * clamp(uC7Speckle, 0.0, 1.0));
  }
}
`;

// Seamless 1024x1024 hardware-mipmapped isotropic 45-deg diagonal diamond micro-knurl height texture (8 cells/tile ->
// crisp Nyquist-safe Sony diagonal diamond micro-grip at hero & macro distances with ZERO moire / ZERO banding!)
function createCaseKnurlTexture(THREE) {
  const sz = 1024;
  const cv = document.createElement('canvas');
  cv.width = cv.height = sz;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(sz, sz);
  const cells = 8;
  const k = 2.0 * Math.PI * cells;
  for (let y = 0; y < sz; y++) {
    const v = y / sz;
    for (let x = 0; x < sz; x++) {
      const u = x / sz;
      const a = (u + v) * k;
      const b = (u - v) * k;
      const h = 0.5 + 0.42 * Math.cos(a) * Math.cos(b) + 0.05 * (Math.cos(a) + Math.cos(b));
      const hb = Math.max(0, Math.min(255, Math.round(Math.max(0, Math.min(1, h)) * 255)));
      const o = (y * sz + x) * 4;
      img.data[o] = hb; img.data[o + 1] = hb; img.data[o + 2] = hb; img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 16;
  tex.needsUpdate = true;
  return tex;
}

// High-contrast crisp woven diagonal metallic wire mesh (deep matte holes lum=0.07 vs gleaming interlaced wires!)
function createWovenMicMeshTextures(THREE) {
  const sz = 512;
  const cCv = document.createElement('canvas');
  const bCv = document.createElement('canvas');
  cCv.width = bCv.width = sz;
  cCv.height = bCv.height = sz;
  const cCtx = cCv.getContext('2d');
  const bCtx = bCv.getContext('2d');
  const cImg = cCtx.createImageData(sz, sz);
  const bImg = bCtx.createImageData(sz, sz);
  const freqX = 11.8, freqY = 9.0;
  for (let y = 0; y < sz; y++) {
    const v = (y + 0.5) / sz - 0.5;
    for (let x = 0; x < sz; x++) {
      const u = (x + 0.5) / sz - 0.5;
      const px = (u * freqX + v * freqY);
      const py = (u * freqX - v * freqY);
      const ix = Math.floor(px), iy = Math.floor(py);
      const fx = (px - ix) - 0.5;
      const fy = (py - iy) - 0.5;
      const dx = Math.abs(fx), dy = Math.abs(fy);
      const strandW = 0.24;
      const onWarp = dx < strandW;
      const onWeft = dy < strandW;
      let lum, hVal;
      if (!onWarp && !onWeft) {
        lum = 0.13;
        hVal = 0.05;
      } else {
        const warpTop = ((ix + iy) & 1) === 0;
        const profWarp = onWarp ? Math.cos((dx / strandW) * Math.PI * 0.46) : 0.0;
        const profWeft = onWeft ? Math.cos((dy / strandW) * Math.PI * 0.46) : 0.0;
        const useWarp = onWarp && (!onWeft || warpTop);
        const prof = useWarp ? profWarp : profWeft;
        const overBoost = (onWarp && onWeft) ? 1.00 : 0.85;
        lum = overBoost * (0.84 + 0.16 * prof);
        hVal = 0.50 + 0.50 * prof * overBoost;
      }
      const rEdge = Math.hypot(u * 2.0, v * 2.0);
      const rimAO = 1.0 - 0.22 * Math.max(0, (rEdge - 0.86) / 0.14);
      const cByte = Math.max(0, Math.min(255, Math.round(lum * rimAO * 255)));
      const bByte = Math.max(0, Math.min(255, Math.round(hVal * 255)));
      const o = (y * sz + x) * 4;
      cImg.data[o] = cImg.data[o + 1] = cImg.data[o + 2] = cByte; cImg.data[o + 3] = 255;
      bImg.data[o] = bImg.data[o + 1] = bImg.data[o + 2] = bByte; bImg.data[o + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  const map = new THREE.CanvasTexture(cCv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.flipY = false;
  map.needsUpdate = true;
  const bumpMap = new THREE.CanvasTexture(bCv);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = 8;
  bumpMap.flipY = false;
  bumpMap.needsUpdate = true;
  return { map, bumpMap };
}

// True 3D Beveled Recessed Deboss SONY Texture: crisp bright sunlit lower bevel + soft tone-on-tone upper shadow (s7_15!)
function createCaseDebossSonyTexture(THREE) {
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
  drawPath(0, 4.2, '#ffffff', 0.85, 0.5);
  drawPath(0, -3.6, '#3e3e3e', 0.66, 0.4);
  drawPath(0, 0.2, '#bcbcbc', 0.52, 0.3);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

// Exterior/Bud soft AO floor (0.72) vs Recessed Interior deeper cavity AO floor (0.54 -> authentic studio tray depth!)
const DIRECT_AO_AFTER = /* glsl */`
#ifdef USE_AOMAP
{
  float spAo = mix(0.72, 1.0, (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0);
  reflectedLight.directDiffuse *= mix(1.0, spAo, 0.38);
  reflectedLight.directSpecular *= mix(1.0, spAo, 0.30);
}
#endif
`;

const INTERIOR_AO_AFTER = /* glsl */`
#ifdef USE_AOMAP
{
  float spAo = mix(0.54, 1.0, (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0);
  reflectedLight.directDiffuse *= mix(1.0, spAo, 0.52);
  reflectedLight.directSpecular *= mix(1.0, spAo, 0.42);
}
#endif
`;

// Velvety satin-frosted Sony hybrid silicone (80-95% frosted translucency, zero glossy hard-plastic glare!)
const FROSTED_TIP_OPAQUE_AFTER = /* glsl */`
{
  float ndv = abs(dot(normalize(geometryNormal), normalize(geometryViewDir)));
  float fres = pow(1.0 - clamp(ndv, 0.0, 1.0), 1.30);
  gl_FragColor.a = clamp(mix(0.80, 0.95, fres), 0.78, 0.97);
}
`;

export function createWFC700N(ctx) {
  const { THREE, loader: gltfLoader, smooth, patched } = ctx;
  const rad = (d) => d * Math.PI / 180;
  const ownGeos = [], ownMats = [], ownTextures = [];
  const trackMat = (m) => { ownMats.push(m); return m; };
  const trackTex = (t) => { ownTextures.push(t); return t; };

  // Verified physical Sony SONY orientation on both buds (L: S-top->Y-bot; R: Y-top->S-bot, tops toward button!):
  // Note: verified on 3x macro crops of official sage_primary.png & black_01_111226.webp.
  const sonyTexL = trackTex(createSonyWordmarkTexture(THREE, false, false));
  const sonyTexR = trackTex(createSonyWordmarkTexture(THREE, true, false));
  const lrTexL = trackTex(createLRMarkTexture(THREE, 'L', false));
  const lrTexR = trackTex(createLRMarkTexture(THREE, 'R', true));
  const caseSonyTex = trackTex(createCaseDebossSonyTexture(THREE));
  const caseSonyBump = trackTex(createSonyWordmarkTexture(THREE, false, true));
  const botPrintTex = trackTex(createCaseBottomPrintTexture(THREE, 'YY2968'));
  const micTex = createWovenMicMeshTextures(THREE);
  trackTex(micTex.map);
  trackTex(micTex.bumpMap);
  const caseKnurlTex = trackTex(createCaseKnurlTexture(THREE));
  const uSpeckle = { value: 0.0 };
  const uCaseKnurl = { value: caseKnurlTex };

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

  const CASE_CLOSED_POS = new THREE.Vector3(0.06, HERO0.caseDy - 0.82, -0.24);
  const CASE_OPEN_POS = new THREE.Vector3(0.06, HERO0.caseDy - 1.06, -0.32);
  const CASE_CLOSED_QUAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(22), rad(-10), 0, 'YXZ'));
  const CASE_OPEN_QUAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(14), rad(-9), 0, 'YXZ'));
  const CASE_CLOSED_SCALE = new THREE.Vector3(0.68, 0.68, 0.68);
  const CASE_OPEN_SCALE = new THREE.Vector3(0.62, 0.62, 0.62);
  const CASE_REST_MAT = new THREE.Matrix4().compose(CASE_OPEN_POS, CASE_OPEN_QUAT, CASE_OPEN_SCALE);
  const _casePos = new THREE.Vector3(), _caseQuat = new THREE.Quaternion(), _caseScale = new THREE.Vector3();
  const _caseDynMat = new THREE.Matrix4();
  function setCaseMatrix(lidAmount) {
    const t = clamp01(lidAmount);
    _casePos.lerpVectors(CASE_CLOSED_POS, CASE_OPEN_POS, t);
    _caseQuat.slerpQuaternions(CASE_CLOSED_QUAT, CASE_OPEN_QUAT, t);
    _caseScale.lerpVectors(CASE_CLOSED_SCALE, CASE_OPEN_SCALE, t);
    _caseDynMat.compose(_casePos, _caseQuat, _caseScale);
    kase.root.matrix.copy(_caseDynMat);
  }
  kaseRoot.matrix.copy(CASE_REST_MAT);

  const kase = { root: kaseRoot, spin: kaseSpin, base: null, lid: new THREE.Group(), anchors: [] };
  const MATS = { shells: [], grooves: [], seams: [], caseShells: [], caseSmooths: [], lidInners: [], caseInners: [], tipBack: null };
  let lastFinish = finishCopy('black');

  function upgradeMaterial(orig, isCase) {
    const rawName = (orig && orig.name) || '';
    const name = rawName.replace(/\.\d+$/, '');
    const ao = orig && orig.aoMap ? orig.aoMap : null;

    if (name === 'MAT_C700_BudLogo' || name === 'MAT_C700_CaseLogo') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff,
        map: isCase ? caseSonyTex : sonyTexL,
        bumpMap: isCase ? caseSonyBump : null,
        bumpScale: isCase ? 0.78 : 0.0,
        transparent: true, alphaTest: isCase ? 0.04 : 0.12, opacity: isCase ? 0.94 : 0.98,
        roughness: isCase ? 0.42 : 0.42, metalness: 0.02, specularIntensity: isCase ? 0.34 : 0.20,
        depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }), isCase ? 'c700-case-logo' : 'c700-bud-logo', {}, {}, { vertex: false, rim: false, aces: true }));
      if (isCase) MATS.caseLogo = m; else MATS.budLogoL = m;
      return m;
    }
    if (name === 'MAT_C700_LRMark') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: lrTexL,
        transparent: true, alphaTest: 0.12, opacity: 0.88,
        roughness: 0.50, specularIntensity: 0.10,
        depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }), 'c700-lr-mark', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.lrMarkL = m;
      return m;
    }
    if (name === 'MAT_C700_BottomPrint') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: botPrintTex, transparent: true, alphaTest: 0.08, opacity: 0.42,
        roughness: 0.60, specularIntensity: 0.08, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), 'c700-bot-print', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.botPrint = m;
      return m;
    }
    if (name === 'MAT_C700_MicMesh') {
      // Interlaced diagonal metallic woven wire mesh color-matched per SKU (rtings_design_large.jpg, sage_primary!)
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff,
        map: micTex.map,
        bumpMap: micTex.bumpMap,
        bumpScale: 0.095,
        roughness: 0.40, metalness: 0.55, specularIntensity: 0.42, envMapIntensity: 0.65,
      }), 'c700-mic-mesh', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.mic = m;
      return m;
    }

    const m = trackMat(new THREE.MeshPhysicalMaterial({
      name,
      color: orig?.color ? orig.color.clone() : new THREE.Color(0.039, 0.042, 0.042),
      aoMap: ao, aoMapIntensity: ao ? 0.52 : 0.0,
      roughness: 0.64, metalness: 0.0, ior: 1.44, specularIntensity: 0.28, clearcoat: 0.0,
    }));

    if (name === 'MAT_C700_Shell' || name === 'MAT_C700_Button' || (!isCase && !name)) {
      const isBtn = name === 'MAT_C700_Button';
      m.roughness = isBtn ? 0.48 : 0.54;
      m.specularIntensity = isBtn ? 0.38 : 0.34;
      m.envMapIntensity = 0.56;
      m.aoMapIntensity = ao ? 0.52 : 0.0;
      patched(m, isBtn ? 'c700-btn' : 'c700-shell', { uC7Speckle: uSpeckle, uC7Knurl: uCaseKnurl }, {
        pars: C700_SHADER_PARS,
        after: { color_fragment: C700_COLOR_AFTER, normal_fragment_maps: C700_BUMP_AFTER, aomap_fragment: DIRECT_AO_AFTER },
      }, { vertex: true, rim: false, aces: true });
      if (isBtn) MATS.button = m; else MATS.shells.push(m);
    } else if (name === 'MAT_C700_Groove' || name === 'MAT_C700_CaseGroove') {
      m.roughness = 0.90; m.specularIntensity = 0.06; m.envMapIntensity = 0.14;
      patched(m, 'c700-groove', {}, {}, { vertex: false, rim: false, aces: true });
      MATS.grooves.push(m);
    } else if (name === 'MAT_C700_Seam') {
      m.roughness = 0.80; m.specularIntensity = 0.10; m.envMapIntensity = 0.20;
      patched(m, 'c700-seam', {}, {}, { vertex: false, rim: false, aces: true });
      MATS.seams.push(m);
    } else if (name === 'MAT_C700_CaseShell' || (isCase && !name)) {
      // Equal-scale 3D triplanar hardware-mipmapped diagonal diamond micro-knurl (ZERO striping, crisp Sony grip!)
      m.roughness = 0.56; m.specularIntensity = 0.30; m.envMapIntensity = 0.48;
      m.aoMapIntensity = ao ? 0.50 : 0.0;
      patched(m, 'c700-case-shell', { uC7Speckle: uSpeckle, uC7Knurl: uCaseKnurl }, {
        pars: C700_SHADER_PARS,
        after: {
          color_fragment: C700_CASE_COLOR_AFTER,
          roughnessmap_fragment: C700_CASE_ROUGH_AFTER,
          normal_fragment_maps: C700_CASE_BUMP_AFTER,
          aomap_fragment: DIRECT_AO_AFTER,
        },
      }, { vertex: true, rim: false, aces: true });
      MATS.caseShells.push(m);
    } else if (name === 'MAT_C700_CaseSmooth') {
      m.roughness = 0.58; m.specularIntensity = 0.28; m.envMapIntensity = 0.44;
      m.aoMapIntensity = ao ? 0.48 : 0.0;
      patched(m, 'c700-case-smooth', { uC7Speckle: uSpeckle, uC7Knurl: uCaseKnurl }, {
        pars: C700_SHADER_PARS,
        after: { color_fragment: C700_COLOR_AFTER, normal_fragment_maps: C700_BUMP_AFTER, aomap_fragment: DIRECT_AO_AFTER },
      }, { vertex: true, rim: false, aces: true });
      MATS.caseSmooths.push(m);
    } else if (name === 'MAT_C700_LidInner') {
      m.roughness = 0.76; m.specularIntensity = 0.16; m.aoMapIntensity = ao ? 0.62 : 0.0; m.envMapIntensity = 0.30;
      patched(m, 'c700-lid-inner', {}, { after: { aomap_fragment: INTERIOR_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.lidInners.push(m);
    } else if (name === 'MAT_C700_CaseInner') {
      m.roughness = 0.74; m.specularIntensity = 0.18; m.aoMapIntensity = ao ? 0.68 : 0.0; m.envMapIntensity = 0.32;
      patched(m, 'c700-case-inner', {}, { after: { aomap_fragment: INTERIOR_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.caseInners.push(m);
    } else if (name === 'MAT_C700_Tip') {
      // Soft velvety satin-frosted translucent Sony hybrid silicone (zero hard-plastic specular jump!)
      m.roughness = 0.68; m.specularIntensity = 0.04; m.clearcoat = 0.0; m.ior = 1.38;
      m.sheen = 0.22; m.sheenRoughness = 0.78; m.sheenColor = new THREE.Color(0.76, 0.80, 0.84);
      m.envMapIntensity = 0.09;
      m.transparent = true;
      m.opacity = 0.86;
      m.depthWrite = false;
      m.side = THREE.FrontSide;
      patched(m, 'c700-tip-frosted', {}, {
        after: { aomap_fragment: DIRECT_AO_AFTER, opaque_fragment: FROSTED_TIP_OPAQUE_AFTER },
      }, { vertex: false, rim: false, aces: true });
      MATS.tip = m;
    } else if (name === 'MAT_C700_TipCore') {
      m.roughness = 0.62; m.specularIntensity = 0.12; m.envMapIntensity = 0.24;
      patched(m, 'c700-tip-core', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.tipCore = m;
    } else if (name === 'MAT_C700_Stem') {
      m.roughness = 0.64; m.specularIntensity = 0.16; m.envMapIntensity = 0.32;
      patched(m, 'c700-stem', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.stem = m;
    } else if (name.includes('Gold')) {
      // Satin warm brass-gold charging pins & flush bud contact discs
      m.color.setRGB(0.96, 0.76, 0.28); m.roughness = 0.24; m.metalness = 0.92; m.envMapIntensity = 2.00;
      patched(m, 'c700-gold', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
    } else if (name === 'MAT_C700_UsbBezel') {
      m.roughness = 0.44; m.metalness = 0.56; m.envMapIntensity = 0.54;
      patched(m, 'c700-usb', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.usbBezel = m;
    } else if (name === 'MAT_C700_CaseLed') {
      // Glossy dark translucent recessed pill LED lens catching tiny realistic studio catchlight (NEVER dead black slot!)
      m.roughness = 0.10; m.clearcoat = 0.85; m.clearcoatRoughness = 0.08; m.specularIntensity = 0.70; m.envMapIntensity = 0.85;
      m.emissive = new THREE.Color(0x000000);
      patched(m, 'c700-led', {}, {}, { vertex: false, rim: false, aces: true });
      MATS.led = m;
    } else if (name.includes('Dark')) {
      m.color.setRGB(0.006, 0.006, 0.007); m.roughness = 0.96; m.specularIntensity = 0.02; m.envMapIntensity = 0.06;
      patched(m, 'c700-dark', {}, {}, { vertex: false, rim: false, aces: true });
    } else {
      patched(m, 'c700-misc', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
    }
    return m;
  }

  function applyFinish(f) {
    lastFinish = f;
    uSpeckle.value = (f.speckle && f.speckle[0]) || 0.0;
    const isLight = (f.caseShell[0] + f.caseShell[1] + f.caseShell[2]) > 0.8;
    for (const sm of MATS.shells) {
      sm.color.setRGB(...f.shell);
      if (sm.aoMap) sm.aoMapIntensity = isLight ? 0.36 : 0.52;
    }
    if (MATS.button) {
      MATS.button.color.setRGB(...f.button);
      if (MATS.button.aoMap) MATS.button.aoMapIntensity = isLight ? 0.36 : 0.50;
    }
    for (const gm of MATS.grooves) gm.color.setRGB(...(f.groove || f.shell));
    for (const sm2 of MATS.seams) sm2.color.setRGB(...(f.seam || f.shell));
    if (MATS.tip) {
      MATS.tip.color.setRGB(...f.tip);
      if (MATS.tip.sheenColor && f.tipSheen) MATS.tip.sheenColor.setRGB(...f.tipSheen);
    }
    if (MATS.tipBack) MATS.tipBack.color.setRGB(f.tip[0] * 0.90, f.tip[1] * 0.90, f.tip[2] * 0.90);
    if (MATS.tipCore && f.tipCore) MATS.tipCore.color.setRGB(...f.tipCore);
    if (MATS.stem) MATS.stem.color.setRGB(...f.stem);
    if (MATS.mic) {
      MATS.mic.color.setRGB(...f.mic);
      MATS.mic.metalness = isLight ? 0.45 : 0.48;
      MATS.mic.roughness = isLight ? 0.46 : 0.44;
    }
    if (MATS.budLogoL) MATS.budLogoL.color.setRGB(...f.print);
    if (MATS.budLogoR) MATS.budLogoR.color.setRGB(...f.print);
    if (MATS.lrMarkL && f.lrPrint) MATS.lrMarkL.color.setRGB(...f.lrPrint);
    if (MATS.lrMarkR && f.lrPrint) MATS.lrMarkR.color.setRGB(...f.lrPrint);
    for (const cm of MATS.caseShells) {
      cm.color.setRGB(...f.caseShell);
      if (cm.aoMap) cm.aoMapIntensity = isLight ? 0.38 : 0.54;
    }
    for (const csm of MATS.caseSmooths) {
      csm.color.setRGB(...f.caseShell);
      if (csm.aoMap) csm.aoMapIntensity = isLight ? 0.38 : 0.54;
    }
    for (const lm of MATS.lidInners) {
      lm.color.setRGB(...(f.lidInner || f.caseShell));
      if (lm.aoMap) lm.aoMapIntensity = isLight ? 0.56 : 0.52;
    }
    for (const im of MATS.caseInners) {
      im.color.setRGB(...f.caseInner);
      if (im.aoMap) im.aoMapIntensity = isLight ? 0.62 : 0.54;
    }
    if (MATS.caseLogo) {
      MATS.caseLogo.color.setRGB(...f.casePrint);
      MATS.caseLogo.opacity = isLight ? 0.54 : 0.94;
    }
    if (MATS.botPrint) MATS.botPrint.color.setRGB(...f.botPrint);
    if (MATS.usbBezel) MATS.usbBezel.color.setRGB(...f.usbBezel);
    if (MATS.led) MATS.led.color.setRGB(...f.ledOff);
  }

  const ready = Promise.all([
    new Promise((res, rej) => gltfLoader.load(BUD_GLB_URL, res, undefined, rej)),
    new Promise((res, rej) => gltfLoader.load(CASE_GLB_URL, res, undefined, rej)),
  ]).then(([budGltf, caseGltf]) => {
    const budMatMap = new Map();
    const tipMeshes = [];
    budGltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      ownGeos.push(o.geometry);
      const orig = o.material;
      const key = ((orig && orig.name) || 'MAT_C700_Shell').replace(/\.\d+$/, '');
      if (!budMatMap.has(key)) {
        const up = upgradeMaterial(orig, false);
        budMatMap.set(key, up);
        if (orig && orig !== up) orig.dispose();
      }
      o.material = budMatMap.get(key);
      if (key === 'MAT_C700_Tip') {
        o.renderOrder = 4;
        tipMeshes.push(o);
      }
    });
    if (MATS.tip && tipMeshes.length) {
      const tb = trackMat(new THREE.MeshPhysicalMaterial({
        name: 'MAT_C700_TipBack',
        color: MATS.tip.color.clone(),
        roughness: 0.66, metalness: 0.0, specularIntensity: 0.04, envMapIntensity: 0.10,
        transparent: true, opacity: 0.22, depthWrite: false, side: THREE.BackSide,
      }));
      patched(tb, 'c700-tip-back', {}, {}, { vertex: false, rim: false, aces: true });
      MATS.tipBack = tb;
      for (const tm of tipMeshes) {
        const innerPass = new THREE.Mesh(tm.geometry, tb);
        innerPass.name = `${tm.name}_Back`;
        innerPass.position.copy(tm.position);
        innerPass.quaternion.copy(tm.quaternion);
        innerPass.scale.copy(tm.scale);
        innerPass.renderOrder = 2;
        tm.parent.add(innerPass);
      }
    }
    if (MATS.budLogoL) {
      MATS.budLogoR = trackMat(MATS.budLogoL.clone());
      MATS.budLogoR.map = sonyTexR;
    }
    if (MATS.lrMarkL) {
      MATS.lrMarkR = trackMat(MATS.lrMarkL.clone());
      MATS.lrMarkR.map = lrTexR;
    }

    const lModel = budGltf.scene;
    const rModel = mirrorGroupX(THREE, lModel, MATS.budLogoR, 'C700_TactileDot', MATS.lrMarkR);
    rModel.traverse((o) => {
      if (o.isMesh) {
        ownGeos.push(o.geometry);
        if (o.material === MATS.tip) o.renderOrder = 4;
        if (o.material === MATS.tipBack) o.renderOrder = 2;
      }
    });
    budL.add(lModel);
    budR.add(rModel);

    const caseMatMap = new Map();
    caseGltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      ownGeos.push(o.geometry);
      const orig = o.material;
      const baseKey = ((orig && orig.name) || 'MAT_C700_CaseShell').replace(/\.\d+$/, '');
      const hasUv = !!(o.geometry && o.geometry.attributes && o.geometry.attributes.uv);
      const key = hasUv ? baseKey : `${baseKey}__noUv`;
      if (!caseMatMap.has(key)) {
        const up = upgradeMaterial(hasUv ? orig : { name: baseKey, aoMap: null }, true);
        caseMatMap.set(key, up);
        if (hasUv && orig && orig !== up) orig.dispose();
      }
      o.material = caseMatMap.get(key);
    });

    kaseSpin.add(caseGltf.scene);
    kase.base = caseGltf.scene;
    const pivotObj = caseGltf.scene.getObjectByName('C700_LidPivot');
    if (pivotObj) kase.lid = pivotObj;

    // Seated buds nestled cleanly into raised domed cradle island (low hairline parting seam right above well rim!)
    const mBasis = new THREE.Matrix4();
    for (const side of ['R', 'L']) {
      const isR = side === 'R';
      const s = isR ? 1 : -1;
      const anchor = new THREE.Group();
      anchor.name = `C700_Seat_${side}`;
      anchor.position.set(s * 1.24, 1.44, 0.05);
      const eZ = new THREE.Vector3(s * -0.055, 0.994, -0.090).normalize();
      const eXRaw = isR
        ? new THREE.Vector3(0.79, 0.0, -0.61)
        : new THREE.Vector3(0.79, 0.0, 0.61);
      const eYRaw = isR
        ? new THREE.Vector3(-0.61, 0.0, -0.79)
        : new THREE.Vector3(0.61, 0.0, -0.79);
      const eX = eXRaw.clone().addScaledVector(eZ, -eXRaw.dot(eZ)).normalize();
      const eY = new THREE.Vector3().crossVectors(eZ, eX).normalize();
      if (eY.dot(eYRaw) < 0) eY.negate();
      const eXFinal = new THREE.Vector3().crossVectors(eY, eZ).normalize();
      mBasis.makeBasis(eXFinal, eY, eZ);
      anchor.quaternion.setFromRotationMatrix(mBasis);
      const seatBud = (isR ? rModel : lModel).clone(true);
      seatBud.scale.setScalar(0.99);
      anchor.add(seatBud);
      caseGltf.scene.add(anchor);
      kase.anchors.push({ node: anchor, y: anchor.position.y, side, bud: seatBud });
    }

    applyFinish(lastFinish);
  });

  function finishCopy(name, from) {
    const src = from || FINISHES[name] || FINISHES.black;
    return Object.fromEntries(KEYS.map((k) => [k, src[k].slice()]));
  }

  const LID_OPEN = rad(CASE0.lidOpenDeg);
  const _vUp = new THREE.Vector3(0, 1, 0);
  const _p0 = new THREE.Vector3(), _p1 = new THREE.Vector3(), _s0 = new THREE.Vector3(), _s1 = new THREE.Vector3();
  const _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion();
  const _m0 = new THREE.Matrix4(), _mRootInv = new THREE.Matrix4(), _mDrop = new THREE.Matrix4(), _mDropScale = new THREE.Matrix4();

  function applyPose(st, active) {
    if (!active) { budsRoot.visible = false; kase.root.visible = false; return; }
    const a = rad(st.angle);
    const hasProgress = st.caseProgress !== undefined && st.caseProgress !== null;
    if (!hasProgress) {
      setCaseMatrix(st.lid);
      pivotR.position.copy(pivotRestR); pivotR.rotation.set(0, a, 0); pivotR.scale.set(1, 1, 1);
      pivotL.position.copy(pivotRestL); pivotL.rotation.set(0, -a, 0); pivotL.scale.set(1, 1, 1);
      kase.spin.rotation.y = a; kase.lid.rotation.x = -LID_OPEN * st.lid;
      for (const an of kase.anchors) {
        an.node.position.y = an.y - 0.16 * (1 - Math.min(1, st.lid * 1.6));
        an.node.visible = st.lid > 0.02;
      }
      budsRoot.visible = st.model === 'buds'; kase.root.visible = st.model === 'case';
      return;
    }
    const p = clamp01(st.caseProgress);
    if (p <= 0.0005) {
      kase.root.visible = false; setCaseMatrix(1);
      pivotR.position.copy(pivotRestR); pivotR.rotation.set(0, a, 0); pivotR.scale.set(1, 1, 1);
      pivotL.position.copy(pivotRestL); pivotL.rotation.set(0, -a, 0); pivotL.scale.set(1, 1, 1);
      budsRoot.visible = true;
      return;
    }
    if (p >= 0.72) {
      const lidT = smooth(clamp01((1 - p) / 0.28));
      setCaseMatrix(lidT); kase.spin.rotation.y = a; kase.lid.rotation.x = -LID_OPEN * lidT;
      for (const an of kase.anchors) {
        an.node.position.y = an.y - 0.16 * (1 - Math.min(1, lidT * 1.6));
        an.node.visible = lidT > 0.02;
      }
      kase.root.visible = true; budsRoot.visible = false;
      return;
    }
    const liftT = smooth(clamp01((0.72 - p) / 0.58));
    const dropT = smooth(clamp01((0.46 - p) / 0.36));
    kase.root.matrix.copy(CASE_REST_MAT); kase.spin.rotation.y = a; kase.lid.rotation.x = -LID_OPEN;
    for (const an of kase.anchors) { an.node.position.y = an.y; an.node.visible = false; }
    kase.root.updateMatrixWorld(true); budsRoot.updateWorldMatrix(true, false);
    _mRootInv.copy(budsRoot.matrixWorld).invert();
    const rotT = smooth(clamp01((liftT - 0.14) / 0.86));
    const yArc = Math.sin(Math.PI * Math.pow(liftT, 0.60));
    const zArc = Math.sin(Math.PI * smooth(clamp01((liftT - 0.12) / 0.88)));
    for (const an of kase.anchors) {
      const isR = an.side === 'R', pivot = isR ? pivotR : pivotL, rest = isR ? pivotRestR : pivotRestL, inv = isR ? budInvR : budInvL;
      _m0.copy(an.bud.matrixWorld).multiply(inv).premultiply(_mRootInv).decompose(_p0, _q0, _s0);
      _p1.copy(rest); _q1.setFromAxisAngle(_vUp, isR ? a : -a); _s1.set(1, 1, 1);
      pivot.position.lerpVectors(_p0, _p1, liftT);
      pivot.position.y += yArc * (isR ? 1.35 : 1.25);
      pivot.position.z += zArc * (isR ? 0.58 : 0.62);
      pivot.quaternion.slerpQuaternions(_q0, _q1, rotT);
      pivot.scale.lerpVectors(_s0, _s1, liftT);
    }
    const sDrop = 1 - 0.35 * dropT;
    _mDropScale.makeScale(sDrop, sDrop, sDrop);
    _mDrop.makeTranslation(0, -5.2 * dropT, 0).multiply(CASE_REST_MAT).multiply(_mDropScale);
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
