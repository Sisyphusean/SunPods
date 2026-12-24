// SunPods hero: Sony WF-1000XM5 V2 5/5 PBR material & hardware enhancer module.
//
// Zero external bitmap fetches; procedural canvas maps are capped at 512px on mobile WebView.
// Compatible with hero3d.js patched() chaining ({ vertex: false, rim: false, aces: true }) and
// hero3d.js useOurMaterials() aOcc convention (aOcc = 1.0 - COLOR_0.x, so occlusion = 1.0 - aOcc).
//
// Exports:
//   - XM5_V2_FINISHES
//   - XM5_V2_LIGHTING
//   - createXm5V2Enhancer(ctx)

const TEX_CAP = Math.min(
  1024,
  typeof navigator !== 'undefined' && /Android|Mobile/i.test(navigator.userAgent) ? 512 : 512,
);

const XM5_TUNING = {
  black: {
    id: 'black',
    // Deep velvety matte black under the Astra 5-softbox dome (gloss black accent body rim, satin faceplate)
    glossLin: [0.006, 0.0065, 0.0075],
    glossRough: 0.125,
    glossSpec: 0.50,
    glossClearcoat: 0.80,
    glossClearcoatRough: 0.10,
    glossEnv: 1.05,
    // Matte touch faceplate: deep velvety black (NOT light grey charcoal)
    satinLin: [0.018, 0.019, 0.021],
    satinRough: 0.43,
    satinSpec: 0.045,
    satinSheen: 0.0,
    satinSheenHex: '#181a1d',
    satinSheenRough: 0.90,
    satinGrainStrength: 0.0,
    ridgeLin: [0.016, 0.017, 0.019],
    ridgeRough: 0.58,
    seamLin: [0.012, 0.013, 0.015],
    seamRough: 0.52,
    nozzleLin: [0.015, 0.016, 0.018],
    nozzleRough: 0.43,
    nubHoleLin: [0.009, 0.009, 0.010],
    aoMin: 0.48,
    // Rich champagne gold / warm bronze mic grille & wordmark popping against deep black
    grilleLin: [0.620, 0.400, 0.200],
    grilleMetal: 0.88,
    grilleEnv: 1.85,
    sonyLin: [0.580, 0.400, 0.200],
    sonyMetal: 0.45,
    sonyRough: 0.52,
    sonyEnv: 1.05,
    badgeBgR: '#762825',
    badgeFgR: '#1a1f1f',
    badgeBgL: '#5a5c5e',
    badgeFgL: '#e2e2e0',
    tipLin: [0.014, 0.0145, 0.0155],
    tipSheen: 0.0,
    tipSheenHex: '#181a1d',
    tipSheenRough: 0.86,
    tipNormalScale: 0.0,
    tipEnv: 0.95,
    waxTintHex: '#8d919a',
    waxEmissive: 0.54,
    pinLin: [0.82, 0.62, 0.28],
    pinMetal: 0.80,
    pinEnv: 1.05,
    wellLin: [0.008, 0.009, 0.010],
    wellRough: 0.72,
    sensorLin: [0.010, 0.012, 0.015],
    sensorRough: 0.12,
    sensorClearcoat: 0.92,
    sensorClearcoatRough: 0.06,
    sensorEnv: 1.60,
    caseShellLin: [0.016, 0.017, 0.019],
    caseInnerLin: [0.010, 0.011, 0.013],
    caseLogoLin: [0.620, 0.400, 0.200],
    caseLogoEm: [0, 0, 0],
    caseLedLin: [0.028, 0.028, 0.030],
    usbBezelLin: [0.060, 0.062, 0.068],
    caseRoughMin: 0.39,
    caseRoughMax: 0.45,
    caseRough: 1.0,
    caseSpec: 0.30,
    caseSheen: 0.0,
    caseSheenHex: '#181a1d',
    caseNormalScale: 0.0,
    caseInnerNormalScale: 0.0,
    speckleAmt: 0.0,
    caseEnv: 1.02,
    usbRough: 1.0,
    usbMetal: 0.94,
    usbAniso: 0.45,
    usbNormScale: 0.34,
  },
  silver: {
    id: 'silver',
    glossLin: [0.620, 0.602, 0.556],
    glossRough: 0.110,
    glossSpec: 0.48,
    glossClearcoat: 0.76,
    glossClearcoatRough: 0.115,
    glossEnv: 0.64,
    satinLin: [0.840, 0.818, 0.770],
    satinRough: 0.45,
    satinSpec: 0.04,
    satinSheen: 0.0,
    satinSheenHex: '#e6e7e0',
    satinSheenRough: 0.88,
    satinGrainStrength: 0.0,
    ridgeLin: [0.380, 0.366, 0.334],
    ridgeRough: 0.58,
    seamLin: [0.360, 0.348, 0.320],
    seamRough: 0.52,
    nozzleLin: [0.500, 0.484, 0.446],
    nozzleRough: 0.40,
    nubHoleLin: [0.080, 0.080, 0.075],
    aoMin: 0.66,
    grilleLin: [0.680, 0.635, 0.340],
    grilleMetal: 0.88,
    grilleEnv: 1.95,
    sonyLin: [0.415, 0.342, 0.148],
    sonyMetal: 0.30,
    sonyRough: 0.64,
    sonyEnv: 0.40,
    badgeBgR: '#862f2c',
    badgeFgR: '#dadbd5',
    badgeBgL: '#8d8f89',
    badgeFgL: '#ecece8',
    tipLin: [0.390, 0.392, 0.360],
    tipSheen: 0.0,
    tipSheenHex: '#d2d3cc',
    tipSheenRough: 0.85,
    tipNormalScale: 0.28,
    tipEnv: 0.46,
    waxTintHex: '#aeb2bc',
    waxEmissive: 0.65,
    pinLin: [0.84, 0.63, 0.26],
    pinMetal: 0.80,
    pinEnv: 0.82,
    wellLin: [0.140, 0.134, 0.120],
    wellRough: 0.72,
    sensorLin: [0.022, 0.024, 0.026],
    sensorRough: 0.12,
    sensorClearcoat: 0.92,
    sensorClearcoatRough: 0.06,
    sensorEnv: 1.95,
    caseShellLin: [0.680, 0.652, 0.610],
    caseInnerLin: [0.555, 0.532, 0.497],
    caseLogoLin: [0.200, 0.138, 0.040],
    caseLogoEm: [0, 0, 0],
    caseLedLin: [0.265, 0.265, 0.258],
    usbBezelLin: [0.46, 0.456, 0.455],
    caseRoughMin: 0.38,
    caseRoughMax: 0.62,
    caseRough: 1.0,
    caseSpec: 0.32,
    caseSheen: 0.0,
    caseSheenHex: '#ece4d6',
    caseNormalScale: 0.0,
    caseInnerNormalScale: 0.0,
    speckleAmt: 0.06,
    caseEnv: 0.92,
    usbRough: 1.0,
    usbMetal: 0.94,
    usbAniso: 0.45,
    usbNormScale: 0.34,
  },
  pink: {
    id: 'pink',
    glossLin: [0.390, 0.312, 0.316],
    glossRough: 0.110,
    glossSpec: 0.48,
    glossClearcoat: 0.76,
    glossClearcoatRough: 0.115,
    glossEnv: 0.64,
    satinLin: [0.590, 0.480, 0.484],
    satinRough: 0.44,
    satinSpec: 0.04,
    satinSheen: 0.0,
    satinSheenHex: '#d4c6c6',
    satinSheenRough: 0.88,
    satinGrainStrength: 0.0,
    ridgeLin: [0.240, 0.192, 0.195],
    ridgeRough: 0.58,
    seamLin: [0.232, 0.186, 0.188],
    seamRough: 0.52,
    nozzleLin: [0.330, 0.266, 0.270],
    nozzleRough: 0.40,
    nubHoleLin: [0.065, 0.052, 0.052],
    aoMin: 0.66,
    grilleLin: [0.680, 0.440, 0.350],
    grilleMetal: 0.88,
    grilleEnv: 1.85,
    sonyLin: [0.515, 0.360, 0.250],
    sonyMetal: 0.30,
    sonyRough: 0.64,
    sonyEnv: 0.40,
    badgeBgR: '#a55236',
    badgeFgR: '#ccc2c3',
    badgeBgL: '#9a8e90',
    badgeFgL: '#ece6e6',
    tipLin: [0.265, 0.225, 0.225],
    tipSheen: 0.0,
    tipSheenHex: '#cababa',
    tipSheenRough: 0.85,
    tipNormalScale: 0.28,
    tipEnv: 0.46,
    waxTintHex: '#aba8b2',
    waxEmissive: 0.65,
    pinLin: [0.82, 0.61, 0.25],
    pinMetal: 0.80,
    pinEnv: 0.82,
    wellLin: [0.110, 0.086, 0.088],
    wellRough: 0.72,
    sensorLin: [0.018, 0.019, 0.021],
    sensorRough: 0.12,
    sensorClearcoat: 0.92,
    sensorClearcoatRough: 0.06,
    sensorEnv: 1.95,
    caseShellLin: [0.430, 0.344, 0.350],
    caseInnerLin: [0.338, 0.272, 0.278],
    caseLogoLin: [0.37, 0.215, 0.145],
    caseLogoEm: [0, 0, 0],
    caseLedLin: [0.220, 0.200, 0.200],
    usbBezelLin: [0.27, 0.20, 0.20],
    caseRoughMin: 0.38,
    caseRoughMax: 0.62,
    caseRough: 1.0,
    caseSpec: 0.32,
    caseSheen: 0.0,
    caseSheenHex: '#dccaca',
    caseNormalScale: 0.0,
    caseInnerNormalScale: 0.0,
    speckleAmt: 0.05,
    caseEnv: 0.92,
    usbRough: 1.0,
    usbMetal: 0.94,
    usbAniso: 0.45,
    usbNormScale: 0.34,
  },
};

export const XM5_V2_LIGHTING = {
  black: { exposure: 1.05, env: 1.0, key: 0.70, fill: 0.35, sideFill: 0.20, lowBounce: 0.25, rearFill: 0.32, rim: 0.60 },
  silver: { exposure: 1.05, env: 0.78, key: 2.15, fill: 0.85, lowBounce: 0.65, rearFill: 0.70, rim: 1.85 },
  pink: { exposure: 1.04, env: 0.80, key: 2.18, fill: 0.85, lowBounce: 0.65, rearFill: 0.70, rim: 1.85 },
};

// Numeric-triple dictionary compatible with hero3d.js finish crossfade interpolation.
export const XM5_V2_FINISHES = {
  black: {
    gloss: XM5_TUNING.black.glossLin.slice(),
    satin: XM5_TUNING.black.satinLin.slice(),
    hair: XM5_TUNING.black.ridgeLin.slice(),
    grille: XM5_TUNING.black.grilleLin.slice(),
    logo: XM5_TUNING.black.sonyLin.slice(),
    tip: XM5_TUNING.black.tipLin.slice(),
    badge: [0.353, 0.361, 0.369],
    badgeR: [0.463, 0.157, 0.145],
    badgeL: [0.886, 0.886, 0.878],
    caseShell: XM5_TUNING.black.caseShellLin.slice(),
    caseInner: XM5_TUNING.black.caseInnerLin.slice(),
    caseLogo: XM5_TUNING.black.caseLogoLin.slice(),
    caseLogoEm: XM5_TUNING.black.caseLogoEm.slice(),
    led: XM5_TUNING.black.caseLedLin.slice(),
    nozzle: XM5_TUNING.black.nozzleLin.slice(),
    well: XM5_TUNING.black.wellLin.slice(),
    sensor: XM5_TUNING.black.sensorLin.slice(),
    usbBezel: XM5_TUNING.black.usbBezelLin.slice(),
    seam: XM5_TUNING.black.seamLin.slice(),
    aoMin: [XM5_TUNING.black.aoMin, XM5_TUNING.black.aoMin, XM5_TUNING.black.aoMin],
    speckle: [XM5_TUNING.black.speckleAmt, XM5_TUNING.black.speckleAmt, XM5_TUNING.black.speckleAmt],
  },
  silver: {
    gloss: XM5_TUNING.silver.glossLin.slice(),
    satin: XM5_TUNING.silver.satinLin.slice(),
    hair: XM5_TUNING.silver.ridgeLin.slice(),
    grille: XM5_TUNING.silver.grilleLin.slice(),
    logo: XM5_TUNING.silver.sonyLin.slice(),
    tip: XM5_TUNING.silver.tipLin.slice(),
    badge: [0.553, 0.561, 0.537],
    badgeR: [0.525, 0.184, 0.173],
    badgeL: [0.925, 0.925, 0.910],
    caseShell: XM5_TUNING.silver.caseShellLin.slice(),
    caseInner: XM5_TUNING.silver.caseInnerLin.slice(),
    caseLogo: XM5_TUNING.silver.caseLogoLin.slice(),
    caseLogoEm: XM5_TUNING.silver.caseLogoEm.slice(),
    led: XM5_TUNING.silver.caseLedLin.slice(),
    nozzle: XM5_TUNING.silver.nozzleLin.slice(),
    well: XM5_TUNING.silver.wellLin.slice(),
    sensor: XM5_TUNING.silver.sensorLin.slice(),
    usbBezel: XM5_TUNING.silver.usbBezelLin.slice(),
    seam: XM5_TUNING.silver.seamLin.slice(),
    aoMin: [XM5_TUNING.silver.aoMin, XM5_TUNING.silver.aoMin, XM5_TUNING.silver.aoMin],
    speckle: [XM5_TUNING.silver.speckleAmt, XM5_TUNING.silver.speckleAmt, XM5_TUNING.silver.speckleAmt],
  },
  pink: {
    gloss: XM5_TUNING.pink.glossLin.slice(),
    satin: XM5_TUNING.pink.satinLin.slice(),
    hair: XM5_TUNING.pink.ridgeLin.slice(),
    grille: XM5_TUNING.pink.grilleLin.slice(),
    logo: XM5_TUNING.pink.sonyLin.slice(),
    tip: XM5_TUNING.pink.tipLin.slice(),
    badge: [0.604, 0.557, 0.565],
    badgeR: [0.647, 0.322, 0.212],
    badgeL: [0.925, 0.902, 0.902],
    caseShell: XM5_TUNING.pink.caseShellLin.slice(),
    caseInner: XM5_TUNING.pink.caseInnerLin.slice(),
    caseLogo: XM5_TUNING.pink.caseLogoLin.slice(),
    caseLogoEm: XM5_TUNING.pink.caseLogoEm.slice(),
    led: XM5_TUNING.pink.caseLedLin.slice(),
    nozzle: XM5_TUNING.pink.nozzleLin.slice(),
    well: XM5_TUNING.pink.wellLin.slice(),
    sensor: XM5_TUNING.pink.sensorLin.slice(),
    usbBezel: XM5_TUNING.pink.usbBezelLin.slice(),
    seam: XM5_TUNING.pink.seamLin.slice(),
    aoMin: [XM5_TUNING.pink.aoMin, XM5_TUNING.pink.aoMin, XM5_TUNING.pink.aoMin],
    speckle: [XM5_TUNING.pink.speckleAmt, XM5_TUNING.pink.speckleAmt, XM5_TUNING.pink.speckleAmt],
  },
};

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function periodicHash2D(ix, iy, period, seed) {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function periodicValueNoise(u, v, periodX, periodY, seed) {
  const x = u * periodX;
  const y = v * periodY;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const hx0 = ((ix % periodX) + periodX) % periodX;
  const hx1 = (((ix + 1) % periodX) + periodX) % periodX;
  const hy0 = ((iy % periodY) + periodY) % periodY;
  const hy1 = (((iy + 1) % periodY) + periodY) % periodY;
  const n00 = periodicHash2D(hx0, hy0, 65521, seed);
  const n10 = periodicHash2D(hx1, hy0, 65521, seed);
  const n01 = periodicHash2D(hx0, hy1, 65521, seed);
  const n11 = periodicHash2D(hx1, hy1, 65521, seed);
  return (n00 + (n10 - n00) * sx) + ((n01 + (n11 - n01) * sx) - (n00 + (n10 - n00) * sx)) * sy;
}

function buildSobelNormalData(height, w, h, strength = 2.0, wrap = true) {
  const out = new Uint8ClampedArray(w * h * 4);
  const sample = (x, y) => {
    const ix = wrap ? ((x % w) + w) % w : Math.max(0, Math.min(w - 1, x));
    const iy = wrap ? ((y % h) + h) % h : Math.max(0, Math.min(h - 1, y));
    return height[iy * w + ix];
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);
      const nx = -((tr + 2 * r + br) - (tl + 2 * l + bl)) * strength;
      const ny = ((bl + 2 * b + br) - (tl + 2 * t + tr)) * strength;
      const inv = 1.0 / Math.hypot(nx, ny, 1.0);
      const idx = (y * w + x) * 4;
      out[idx] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  return out;
}

function makeTex(THREE, w, h, fillFn, isSrgb = false, wrap = THREE.RepeatWrapping, aniso = 4) {
  let tex;
  if (typeof document !== 'undefined') {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(w, h);
    fillFn(img.data, w, h);
    ctx.putImageData(img, 0, 0);
    tex = new THREE.CanvasTexture(cv);
  } else {
    const data = new Uint8Array(w * h * 4);
    fillFn(data, w, h);
    tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  }
  tex.colorSpace = isSrgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.anisotropy = aniso;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// Smooth Fourier-13 SDF dual-finish guitar-pick faceplate mask (matches face_mask.png IoU 0.993)
function createXm5FaceMaskTex(THREE, size = TEX_CAP) {
  const cx = 0.41128;
  const cy = 0.44647;
  const a0 = 0.358091;
  const cosC = [0.001072, -0.054682, -0.004675, 0.0121, 0.001175, -0.007205, 0.002839, 0.001734, -0.00076, -0.001009, -0.00064, -0.000317, -0.000184];
  const sinC = [-0.008148, 0.007354, -0.042778, 0.007502, 0.015258, 0.003372, -0.004806, -0.001276, 0.001668, -0.00049, 0.00052, 0.000152, -0.000567];
  const lutN = 512;
  const rLut = new Float32Array(lutN);
  for (let i = 0; i < lutN; i++) {
    const th = (i / lutN) * Math.PI * 2 - Math.PI;
    let r = a0;
    for (let k = 0; k < cosC.length; k++) {
      const m = k + 1;
      r += cosC[k] * Math.cos(m * th) + sinC[k] * Math.sin(m * th);
    }
    rLut[i] = r;
  }
  const aaWidth = 1.4 / size;
  const grooveWidth = 0.0038;
  const aoBandWidth = 0.013;
  const invTwoPi = lutN / (Math.PI * 2);

  return makeTex(THREE, size, size, (d, w, h) => {
    for (let py = 0; py < h; py++) {
      const dy = (py + 0.5) / h - cy;
      for (let px = 0; px < w; px++) {
        const dx = (px + 0.5) / w - cx;
        const rad = Math.hypot(dx, dy);
        let fi = (Math.atan2(dy, dx) + Math.PI) * invTwoPi;
        if (fi < 0) fi += lutN;
        const i0 = Math.floor(fi) % lutN;
        const i1 = (i0 + 1) % lutN;
        const frac = fi - Math.floor(fi);
        const sd = rad - (rLut[i0] + (rLut[i1] - rLut[i0]) * frac);
        const idx = (py * w + px) * 4;
        d[idx] = Math.round(clamp01(1.0 - smoothstep(-aaWidth, aaWidth, sd)) * 255);
        d[idx + 1] = Math.round(clamp01(Math.exp(-((sd / grooveWidth) * (sd / grooveWidth)) * 1.4)) * 255);
        d[idx + 2] = Math.round(clamp01(1.0 - 0.14 * Math.exp(-((sd / aoBandWidth) * (sd / aoBandWidth)))) * 255);
        d[idx + 3] = 255;
      }
    }
  }, false, THREE.ClampToEdgeWrapping, 4);
}

// 127-hole metallic laser-drilled feed-forward mic grille (capped at TEX_CAP = 512px)
function createHexGrilleTexSet(THREE, size = TEX_CAP) {
  const heightField = new Float32Array(size * size);
  const mapData = new Uint8ClampedArray(size * size * 4);
  const roughData = new Uint8ClampedArray(size * size * 4);
  const alphaData = new Uint8ClampedArray(size * size * 4);
  const discR = 0.24;
  const ringPitch = 0.031 / discR;
  const holeR = 0.0111 / discR;
  const chamferOuterR = holeR + 0.013;
  const perfOuterR = 0.2064 / discR;
  const bezelOuterR = 0.2316 / discR;

  const holes = [{ x: 0, y: 0 }];
  for (let k = 1; k <= 6; k++) {
    const rr = k * ringPitch;
    const cnt = Math.max(1, Math.round(k * Math.PI * 2));
    for (let j = 0; j < cnt; j++) {
      const ang = (j / cnt) * Math.PI * 2;
      holes.push({ x: Math.cos(ang) * rr, y: Math.sin(ang) * rr });
    }
  }
  const invHalf = 2.0 / size;
  for (let py = 0; py < size; py++) {
    const ny = (py + 0.5) * invHalf - 1.0;
    for (let px = 0; px < size; px++) {
      const nx = (px + 0.5) * invHalf - 1.0;
      const rad = Math.hypot(nx, ny);
      const ang = Math.atan2(ny, nx);
      let minD2 = 10.0;
      if (rad < perfOuterR + 0.06) {
        for (let hi = 0; hi < holes.length; hi++) {
          const h = holes[hi];
          const dx = nx - h.x;
          const dy = ny - h.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < minD2) minD2 = d2;
        }
      }
      const minDist = Math.sqrt(minD2);
      const alphaVal = 1.0 - smoothstep(0.978, 0.996, rad);
      const brush =
        Math.sin(rad * 220.0) * 0.018 +
        Math.sin(rad * 110.0 + Math.sin(ang * 2.0) * 0.25) * 0.012 +
        (periodicHash2D(px, py, 256, 31) - 0.5) * 0.016;
      const inBezel = smoothstep(perfOuterR - 0.010, perfOuterR + 0.008, rad);
      const innerStep = smoothstep(perfOuterR - 0.028, perfOuterR - 0.006, rad) * (1.0 - inBezel);
      const bezelCrown = Math.sin(clamp01((rad - perfOuterR) / (bezelOuterR - perfOuterR)) * Math.PI);
      const outerGap = smoothstep(bezelOuterR - 0.009, bezelOuterR + 0.006, rad);
      const holeMask = 1.0 - smoothstep(perfOuterR - 0.018, perfOuterR + 0.005, rad);
      const holeInner = (1.0 - smoothstep(holeR - 0.0035, holeR + 0.0025, minDist)) * holeMask;
      const chamferLip =
        (1.0 - smoothstep(holeR, chamferOuterR, minDist)) *
        smoothstep(holeR - 0.003, holeR + 0.003, minDist) * holeMask;
      const dishAo = 1.0 - 0.04 * smoothstep(0.45, perfOuterR, rad);
      let lum = ((0.98 + brush * 0.85) * dishAo + chamferLip * 0.06) * (1.0 - innerStep * 0.12);
      lum = lum * (1.0 - inBezel) + Math.min(1.0, 0.98 + bezelCrown * 0.14 + brush * 0.90) * inBezel;
      lum = lum * (1.0 - outerGap) + 0.18 * outerGap;
      lum = lum * (1.0 - holeInner) + (0.005 + 0.003 * (1.0 - clamp01(minDist / holeR))) * holeInner;
      let bv = (0.80 + chamferLip * 0.06 + brush * 0.45) * (1.0 - innerStep * 0.15);
      bv = bv * (1.0 - inBezel) + (0.82 + bezelCrown * 0.16) * inBezel;
      bv = bv * (1.0 - outerGap) + 0.48 * outerGap;
      bv = bv * (1.0 - holeInner) + (0.01 + 0.14 * smoothstep(holeR * 0.55, holeR + 0.003, minDist)) * holeInner;
      heightField[py * size + px] = bv;
      let rv = 0.27 + brush * 0.45 - chamferLip * 0.04 + innerStep * 0.10;
      rv = rv * (1.0 - inBezel) + (0.23 - bezelCrown * 0.03) * inBezel;
      rv = rv * (1.0 - outerGap) + 0.92 * outerGap;
      rv = rv * (1.0 - holeInner) + 0.97 * holeInner;
      const idx = (py * size + px) * 4;
      const cb = Math.round(clamp01(lum) * 255);
      const rb = Math.round(clamp01(rv) * 255);
      const ab = Math.round(clamp01(alphaVal) * 255);
      mapData[idx] = mapData[idx + 1] = mapData[idx + 2] = cb;
      mapData[idx + 3] = 255;
      roughData[idx] = roughData[idx + 1] = roughData[idx + 2] = rb;
      roughData[idx + 3] = 255;
      alphaData[idx] = alphaData[idx + 1] = alphaData[idx + 2] = ab;
      alphaData[idx + 3] = 255;
    }
  }
  const normData = buildSobelNormalData(heightField, size, size, 2.35, false);
  const map = makeTex(THREE, size, size, (d) => d.set(mapData), true, THREE.ClampToEdgeWrapping, 4);
  const normalMap = makeTex(THREE, size, size, (d) => d.set(normData), false, THREE.ClampToEdgeWrapping, 4);
  const roughnessMap = makeTex(THREE, size, size, (d) => d.set(roughData), false, THREE.ClampToEdgeWrapping, 4);
  const alphaMap = makeTex(THREE, size, size, (d) => d.set(alphaData), false, THREE.ClampToEdgeWrapping, 4);
  return { map, normalMap, roughnessMap, alphaMap };
}

// Velvety EP-NI1010 open-cell Worley polyurethane foam textures (grid 42 + 84, capped at TEX_CAP)
function createFoamTexSet(THREE, size = TEX_CAP) {
  const heightField = new Float32Array(size * size);
  const mapData = new Uint8ClampedArray(size * size * 4);
  const roughData = new Uint8ClampedArray(size * size * 4);
  const rng = mulberry32(0x504e5935);
  const makeGrid = (g, pMin, pMax) => {
    const px = new Float32Array(g * g);
    const py = new Float32Array(g * g);
    const pr = new Float32Array(g * g);
    const pw = new Float32Array(g * g);
    for (let i = 0; i < g * g; i++) {
      px[i] = 0.12 + rng() * 0.76;
      py[i] = 0.12 + rng() * 0.76;
      pr[i] = pMin + rng() * (pMax - pMin);
      pw[i] = rng() > 0.25 ? 0.65 + rng() * 0.35 : 0.25;
    }
    return { g, px, py, pr, pw };
  };
  const g1 = makeGrid(42, 0.24, 0.44);
  const g2 = makeGrid(84, 0.20, 0.38);
  const worley = (u, v, grid) => {
    const gx = u * grid.g;
    const gy = v * grid.g;
    const cx = Math.floor(gx);
    const cy = Math.floor(gy);
    let d1 = 2.0;
    let d2 = 2.0;
    let rad = 0.32;
    let wt = 1.0;
    for (let oy = -1; oy <= 1; oy++) {
      const ny = (cy + oy + grid.g) % grid.g;
      for (let ox = -1; ox <= 1; ox++) {
        const nx = (cx + ox + grid.g) % grid.g;
        const ci = ny * grid.g + nx;
        const d = Math.hypot(gx - (cx + ox + grid.px[ci]), gy - (cy + oy + grid.py[ci]));
        if (d < d1) { d2 = d1; d1 = d; rad = grid.pr[ci]; wt = grid.pw[ci]; }
        else if (d < d2) d2 = d;
      }
    }
    return { d1, edge: d2 - d1, rad, wt };
  };
  for (let py = 0; py < size; py++) {
    const v = py / size;
    for (let px = 0; px < size; px++) {
      const u = px / size;
      const w1 = worley(u, v, g1);
      const w2 = worley(u, v, g2);
      const pore1 = (1.0 - smoothstep(0.05, w1.rad, w1.d1)) * w1.wt;
      const pore2 = (1.0 - smoothstep(0.04, w2.rad, w2.d1)) * w2.wt;
      const wall1 = 1.0 - smoothstep(0.0, 0.14, w1.edge);
      const fbm = 0.50 * periodicValueNoise(u, v, 32, 32, 101) + 0.30 * periodicValueNoise(u, v, 64, 64, 202) + 0.20 * periodicValueNoise(u, v, 128, 128, 303);
      const fuzz = periodicHash2D(px, py, size, 404);
      const hVal = clamp01(0.72 + (fbm - 0.5) * 0.14 + (fuzz - 0.5) * 0.10 + wall1 * 0.05 - pore1 * 0.24 - pore2 * 0.13);
      heightField[py * size + px] = hVal;
      let mVal = 0.99 - pore1 * 0.10 - pore2 * 0.06 + (fuzz - 0.5) * 0.03;
      const speckHash = periodicHash2D(Math.floor(px / 2), Math.floor(py / 2), Math.max(1, Math.floor(size / 2)), 709);
      if (speckHash > 0.975) mVal -= 0.04; else if (speckHash < 0.020) mVal += 0.025;
      const mByte = Math.round(clamp01(mVal) * 255);
      const rByte = Math.round(clamp01(0.95 - hVal * 0.23 + pore1 * 0.03 - wall1 * 0.02) * 255);
      const idx = (py * size + px) * 4;
      mapData[idx] = mapData[idx + 1] = mapData[idx + 2] = mByte;
      mapData[idx + 3] = 255;
      roughData[idx] = roughData[idx + 1] = roughData[idx + 2] = rByte;
      roughData[idx + 3] = 255;
    }
  }
  const normData = buildSobelNormalData(heightField, size, size, 2.6 * (size / 1024), true);
  return {
    map: makeTex(THREE, size, size, (d) => d.set(mapData), true, THREE.RepeatWrapping, 4),
    normalMap: makeTex(THREE, size, size, (d) => d.set(normData), false, THREE.RepeatWrapping, 4),
    roughnessMap: makeTex(THREE, size, size, (d) => d.set(roughData), false, THREE.RepeatWrapping, 4),
  };
}

// Sony SORPLAS VDI 24 tactile micro-stipple maps: bead-blast normal + contrasting roughness [0.38..0.62]
function createVdiGrainTexSet(THREE, size = TEX_CAP) {
  const height = new Float32Array(size * size);
  const bumpData = new Uint8ClampedArray(size * size * 4);
  const roughData = new Uint8ClampedArray(size * size * 4);
  let hMin = Infinity, hMax = -Infinity;
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const micro = periodicHash2D(x, y, size, 11);
      const stipple = periodicValueNoise(u, v, 512, 512, 17);
      const grain2 = periodicValueNoise(u, v, 256, 256, 23);
      const pebble = periodicValueNoise(u, v, 128, 128, 37);
      const soft = periodicValueNoise(u, v, 48, 48, 53);
      const macro = periodicValueNoise(u, v, 12, 12, 71);
      const h = 0.34 * micro + 0.20 * stipple + 0.18 * grain2 + 0.18 * pebble + 0.08 * soft + 0.02 * macro;
      height[y * size + x] = h;
      if (h < hMin) hMin = h; if (h > hMax) hMax = h;
    }
  }
  const span = Math.max(1e-6, hMax - hMin);
  for (let i = 0; i < size * size; i++) {
    const hn = clamp01((height[i] - hMin) / span);
    height[i] = hn;
    const bByte = Math.round(hn * 255);
    const rByte = Math.round((0.38 + hn * 0.24) * 255);
    const o = i * 4;
    bumpData[o] = bumpData[o + 1] = bumpData[o + 2] = bByte; bumpData[o + 3] = 255;
    roughData[o] = roughData[o + 1] = roughData[o + 2] = rByte; roughData[o + 3] = 255;
  }
  const normalData = buildSobelNormalData(height, size, size, 2.75 * (size / 1024), true);
  return {
    normalMap: makeTex(THREE, size, size, (d) => d.set(normalData), false, THREE.RepeatWrapping, 4),
    roughnessMap: makeTex(THREE, size, size, (d) => d.set(roughData), false, THREE.RepeatWrapping, 4),
    bumpMap: makeTex(THREE, size, size, (d) => d.set(bumpData), false, THREE.RepeatWrapping, 4),
  };
}

function createRadialBrushTexSet(THREE, size = 256) {
  const height = new Float32Array(size * size);
  const roughData = new Uint8ClampedArray(size * size * 4);
  for (let py = 0; py < size; py++) {
    const ny = (py / size) * 2.0 - 1.0;
    for (let px = 0; px < size; px++) {
      const nx = (px / size) * 2.0 - 1.0;
      const rad = Math.hypot(nx, ny);
      const band = Math.sin(rad * 140.0) * 0.18 + Math.sin(rad * 62.0) * 0.12
        + (periodicValueNoise((rad * 1.4) % 48, ((Math.atan2(ny, nx) / (Math.PI * 2) + 0.5) * 0.25) % 48, 48, 48, 515) - 0.5) * 0.25;
      const micro = (periodicHash2D(px, py, size, 616) - 0.5) * 0.10;
      const h = clamp01(0.5 + band * 0.35 + micro);
      height[py * size + px] = h;
      const rb = Math.round(clamp01(0.18 + (1.0 - h) * 0.08) * 255);
      const o = (py * size + px) * 4;
      roughData[o] = roughData[o + 1] = roughData[o + 2] = rb; roughData[o + 3] = 255;
    }
  }
  const normalData = buildSobelNormalData(height, size, size, 0.9, false);
  return {
    normalMap: makeTex(THREE, size, size, (d) => d.set(normalData), false, THREE.RepeatWrapping, 4),
    roughnessMap: makeTex(THREE, size, size, (d) => d.set(roughData), false, THREE.RepeatWrapping, 4),
  };
}

function buildRecycledSpeckleData(size, opts) {
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size * 4; i += 4) {
    data[i] = opts.baseRgb[0];
    data[i + 1] = opts.baseRgb[1];
    data[i + 2] = opts.baseRgb[2];
    data[i + 3] = 255;
  }
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const mott = (periodicValueNoise(u, v, 32, 32, opts.seed + 5) - 0.5) * opts.mottleAmp;
      const i = (y * size + x) * 4;
      data[i] = Math.max(0, Math.min(255, Math.round(data[i] + mott)));
      data[i + 1] = Math.max(0, Math.min(255, Math.round(data[i + 1] + mott)));
      data[i + 2] = Math.max(0, Math.min(255, Math.round(data[i + 2] + mott)));
    }
  }
  for (let k = 0; k < opts.count; k++) {
    const cx = periodicHash2D(k, 13, 65521, opts.seed) * size;
    const cy = periodicHash2D(k, 29, 65521, opts.seed + 3) * size;
    const pick = periodicHash2D(k, 47, 65521, opts.seed + 7);
    const szPick = periodicHash2D(k, 73, 65521, opts.seed + 11);
    const rad = opts.rMin + Math.pow(szPick, 1.7) * (opts.rMax - opts.rMin);
    let tone = opts.palette[0];
    let acc = 0;
    for (const entry of opts.palette) {
      acc += entry.w;
      if (pick <= acc) { tone = entry; break; }
    }
    const ang = periodicHash2D(k, 97, 65521, opts.seed + 17) * Math.PI;
    const stretch = 1.0 + periodicHash2D(k, 113, 65521, opts.seed + 23) * 0.45;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const bound = Math.ceil(rad * stretch) + 1;
    for (let dy = -bound; dy <= bound; dy++) {
      for (let dx = -bound; dx <= bound; dx++) {
        const lx = dx * ca + dy * sa;
        const ly = (-dx * sa + dy * ca) * stretch;
        const dist = Math.hypot(lx, ly) / rad;
        if (dist >= 1.0) continue;
        const fall = dist < 0.38 ? 1.0 : Math.pow(1.0 - (dist - 0.38) / 0.62, 1.35);
        const alpha = fall * tone.alpha * opts.strength;
        const px = ((Math.floor(cx) + dx) % size + size) % size;
        const py = ((Math.floor(cy) + dy) % size + size) % size;
        const idx = (py * size + px) * 4;
        data[idx] = Math.max(0, Math.min(255, Math.round(data[idx] * (1 - alpha) + tone.rgb[0] * alpha)));
        data[idx + 1] = Math.max(0, Math.min(255, Math.round(data[idx + 1] * (1 - alpha) + tone.rgb[1] * alpha)));
        data[idx + 2] = Math.max(0, Math.min(255, Math.round(data[idx + 2] * (1 - alpha) + tone.rgb[2] * alpha)));
      }
    }
  }
  return data;
}

function buildBrushedMetalMaps(THREE, w, h, seed = 151, normalStrength = 1.65, rMin = 0.18, rMax = 0.26) {
  const height = new Float32Array(w * h);
  const roughData = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const lineBase = periodicHash2D(y, 0, h, seed);
      const lineFine = periodicValueNoise(v, u, 160, 5, seed + 5);
      const lineMed = periodicValueNoise(v, u, 80, 3, seed + 13);
      const lineDrift = periodicValueNoise(v, u, 40, 2, seed + 29);
      const sVal = 0.42 * lineBase + 0.34 * lineFine + 0.20 * lineMed + 0.04 * lineDrift;
      height[y * w + x] = sVal;
      const rByte = Math.round(clamp01(rMin + (1.0 - sVal) * (rMax - rMin)) * 255);
      const i = (y * w + x) * 4;
      roughData[i] = roughData[i + 1] = roughData[i + 2] = rByte; roughData[i + 3] = 255;
    }
  }
  const normData = buildSobelNormalData(height, w, h, normalStrength, true);
  return {
    normalMap: makeTex(THREE, w, h, (d) => d.set(normData), false, THREE.RepeatWrapping, 4),
    roughnessMap: makeTex(THREE, w, h, (d) => d.set(roughData), false, THREE.RepeatWrapping, 4),
  };
}

function createUsbTongueTex(THREE) {
  return makeTex(THREE, 256, 64, (d, w, h) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const edgeBevel = (y <= 3 || y >= h - 4) ? 24 : ((y <= 6 || y >= h - 7) ? 10 : 0);
        const endBevel = (x <= 5 || x >= w - 6) ? 14 : 0;
        let r = 52 + edgeBevel + endBevel;
        let g = 53 + edgeBevel + endBevel;
        let b = 57 + edgeBevel + endBevel;
        if (((y >= 4 && y <= 18) || (y >= h - 19 && y <= h - 5)) && x >= 22 && x <= w - 22) {
          const slot = ((x - 22) / (w - 44)) * 12;
          const frac = slot - Math.floor(slot);
          if (frac > 0.26 && frac < 0.74) {
            r = 186; g = 146; b = 82;
          } else {
            r = 26; g = 27; b = 30;
          }
        }
        d[i] = Math.min(255, r);
        d[i + 1] = Math.min(255, g);
        d[i + 2] = Math.min(255, b);
        d[i + 3] = 255;
      }
    }
  }, true, THREE.ClampToEdgeWrapping, 4);
}

function createBoreWaxGuardTex(THREE, size = 256) {
  if (typeof document === 'undefined') {
    return makeTex(THREE, 1, 1, (d) => { d[0] = 48; d[1] = 50; d[2] = 54; d[3] = 255; }, true, THREE.ClampToEdgeWrapping, 4);
  }
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#0a0b0d';
  ctx.fillRect(0, 0, size, size);
  const count = 22;
  const step = size / count;
  for (let i = 0; i <= count; i++) {
    const p = i * step;
    const gV = ctx.createLinearGradient(p - step * 0.26, 0, p + step * 0.26, 0);
    gV.addColorStop(0.0, 'rgba(10, 11, 13, 0.98)');
    gV.addColorStop(0.5, 'rgba(156, 160, 168, 0.98)');
    gV.addColorStop(1.0, 'rgba(10, 11, 13, 0.98)');
    ctx.strokeStyle = gV;
    ctx.lineWidth = step * 0.36;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.stroke();
    const gH = ctx.createLinearGradient(0, p - step * 0.26, 0, p + step * 0.26);
    gH.addColorStop(0.0, 'rgba(10, 11, 13, 0.98)');
    gH.addColorStop(0.5, 'rgba(136, 140, 148, 0.96)');
    gH.addColorStop(1.0, 'rgba(10, 11, 13, 0.98)');
    ctx.strokeStyle = gH;
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke();
  }
  const vg = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.26, size * 0.5, size * 0.5, size * 0.5);
  vg.addColorStop(0.0, 'rgba(0,0,0,0)');
  vg.addColorStop(0.76, 'rgba(0,0,0,0.14)');
  vg.addColorStop(1.0, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createBadgeTex(THREE, letter, bgHex, fgHex, size = 256) {
  if (typeof document === 'undefined') {
    return makeTex(THREE, 1, 1, (d) => { d[0] = 134; d[1] = 47; d[2] = 44; d[3] = 255; }, true, THREE.ClampToEdgeWrapping, 4);
  }
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = bgHex;
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.5, size * 0.47, 0, Math.PI * 2);
  ctx.fill();
  const cx = size * 0.5;
  const cy = size * 0.5;
  const h = size * 0.58;
  const top = cy - h * 0.5;
  const bot = cy + h * 0.5;
  const lw = size * 0.088;
  ctx.strokeStyle = fgHex;
  ctx.lineWidth = lw;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  if (letter === 'L') {
    const lx = cx - size * 0.11;
    const rx = cx + size * 0.145;
    ctx.beginPath();
    ctx.moveTo(lx, top);
    ctx.lineTo(lx, bot - lw * 0.42);
    ctx.lineTo(rx, bot - lw * 0.42);
    ctx.stroke();
  } else {
    const lx = cx - size * 0.125;
    const bowlMidY = top + h * 0.275;
    const bowlBotY = top + h * 0.525;
    const bowlR = (bowlBotY - top - lw * 0.84) * 0.5;
    const bowlRightX = cx + size * 0.065;
    ctx.beginPath(); ctx.moveTo(lx, top); ctx.lineTo(lx, bot); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lx - lw * 0.35, top + lw * 0.44);
    ctx.lineTo(bowlRightX, top + lw * 0.44);
    ctx.arc(bowlRightX, bowlMidY, bowlR, -Math.PI * 0.5, Math.PI * 0.5, false);
    ctx.lineTo(lx - lw * 0.35, bowlBotY - lw * 0.40);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + size * 0.02, bowlBotY - lw * 0.55);
    ctx.lineTo(cx + size * 0.175, bot);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function assignPlanarDiscUVs(THREE, geo, radius, flipZ = true, flipX = false) {
  const pos = geo.attributes.position;
  if (!pos) return geo;
  const uv = new Float32Array(pos.count * 2);
  const invSpan = 0.5 / Math.max(radius, 1e-4);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    uv[i * 2] = 0.5 + (flipX ? -x : x) * invSpan;
    uv[i * 2 + 1] = 0.5 + (flipZ ? -z : z) * invSpan;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

function ensureZeroAOIfMissing(THREE, geo) {
  if (geo?.attributes?.position && !geo.attributes.aOcc) {
    // hero3d.js convention: aOcc = 1.0 - AO, so 0.0 means fully unoccluded.
    geo.setAttribute('aOcc', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count), 1));
  }
}

function createRoundedRectShape(THREE, hw, hh, r) {
  const s = new THREE.Shape();
  const rr = Math.min(hw, hh, r);
  const sx = Math.max(0, hw - rr);
  s.moveTo(-sx, -hh);
  s.lineTo(sx, -hh);
  s.absarc(sx, 0, rr, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-sx, hh);
  s.absarc(-sx, 0, rr, Math.PI / 2, Math.PI * 1.5, false);
  return s;
}

function createRoundedRectHole(THREE, hw, hh, r) {
  const p = new THREE.Path();
  const rr = Math.min(hw, hh, r);
  const sx = Math.max(0, hw - rr);
  p.moveTo(-sx, hh);
  p.lineTo(sx, hh);
  p.absarc(sx, 0, rr, Math.PI / 2, -Math.PI / 2, true);
  p.lineTo(-sx, -hh);
  p.absarc(-sx, 0, rr, -Math.PI / 2, Math.PI / 2, true);
  p.closePath();
  return p;
}

function fixCaseLogoNormals(THREE, geo) {
  if (!geo?.attributes?.position) return;
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;
  const crownDir = new THREE.Vector3(0, 0.96, 0.28).normalize();
  for (let i = 0; i < nrm.count; i++) {
    if (nrm.getY(i) > 0.35) nrm.setXYZ(i, crownDir.x, crownDir.y, crownDir.z);
  }
  nrm.needsUpdate = true;
}

function smoothLidInnerNormals(geo) {
  if (!geo?.attributes?.position) return;
  geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const groups = new Map();
  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 1500)},${Math.round(pos.getY(i) * 1500)},${Math.round(pos.getZ(i) * 1500)}`;
    let g = groups.get(key);
    if (!g) groups.set(key, (g = []));
    g.push(i);
  }
  const nx = new Float32Array(pos.count);
  const ny = new Float32Array(pos.count);
  const nz = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    nx[i] = nrm.getX(i); ny[i] = nrm.getY(i); nz[i] = nrm.getZ(i);
  }
  for (const idxs of groups.values()) {
    if (idxs.length <= 1) continue;
    for (const i of idxs) {
      let ax = 0, ay = 0, az = 0;
      for (const j of idxs) {
        if (nx[i] * nx[j] + ny[i] * ny[j] + nz[i] * nz[j] >= 0.55) {
          ax += nx[j]; ay += ny[j]; az += nz[j];
        }
      }
      const len = Math.hypot(ax, ay, az) || 1;
      nrm.setXYZ(i, ax / len, ay / len, az / len);
    }
  }
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y <= 3.238 && nrm.getY(i) < -0.55) nrm.setXYZ(i, 0, -1, 0);
    else if (y >= 3.422 && nrm.getY(i) > 0.55) nrm.setXYZ(i, 0, 1, 0);
  }
  nrm.needsUpdate = true;
}

export function createXm5V2Enhancer(ctx) {
  const { THREE, patched } = ctx;
  const ownTextures = [];
  const ownGeos = [];
  const ownMats = [];

  const trackTex = (t) => { ownTextures.push(t); return t; };
  const faceMaskTex = ctx.faceMaskTex || trackTex(createXm5FaceMaskTex(THREE, TEX_CAP));
  const grilleTex = createHexGrilleTexSet(THREE, TEX_CAP);
  ownTextures.push(grilleTex.map, grilleTex.normalMap, grilleTex.roughnessMap, grilleTex.alphaMap);
  const foamTex = createFoamTexSet(THREE, TEX_CAP);
  ownTextures.push(foamTex.map, foamTex.normalMap, foamTex.roughnessMap);
  const waxTex = trackTex(createBoreWaxGuardTex(THREE, 256));
  const usbBrush = buildBrushedMetalMaps(THREE, 512, 256, 151, 1.65, 0.18, 0.26);
  const fineBrush = buildBrushedMetalMaps(THREE, 512, 256, 181, 1.15, 0.18, 0.24);
  const radialBrush = createRadialBrushTexSet(THREE, 256);
  const grainTex = createVdiGrainTexSet(THREE, TEX_CAP);
  ownTextures.push(
    usbBrush.normalMap, usbBrush.roughnessMap,
    fineBrush.normalMap, fineBrush.roughnessMap,
    radialBrush.normalMap, radialBrush.roughnessMap,
    grainTex.normalMap, grainTex.roughnessMap, grainTex.bumpMap,
  );
  const usbTongueTex = trackTex(createUsbTongueTex(THREE));

  const speckleSize = TEX_CAP;
  const speckleMaps = {
    black: {
      outer: trackTex(makeTex(THREE, speckleSize, speckleSize, (d) => d.set(buildRecycledSpeckleData(speckleSize, {
        baseRgb: [240, 240, 240], mottleAmp: 0.25, count: 520, rMin: 0.6, rMax: 1.25, strength: 0.10, seed: 43,
        palette: [{ w: 0.54, rgb: [216, 216, 218], alpha: 0.45 }, { w: 0.32, rgb: [244, 244, 244], alpha: 0.32 }, { w: 0.14, rgb: [244, 242, 238], alpha: 0.28 }],
      })), true, THREE.RepeatWrapping, 4)),
      inner: trackTex(makeTex(THREE, speckleSize, speckleSize, (d) => d.set(buildRecycledSpeckleData(speckleSize, {
        baseRgb: [243, 243, 243], mottleAmp: 0.25, count: 320, rMin: 0.6, rMax: 1.15, strength: 0.07, seed: 59,
        palette: [{ w: 0.60, rgb: [224, 224, 226], alpha: 0.40 }, { w: 0.40, rgb: [245, 245, 245], alpha: 0.28 }],
      })), true, THREE.RepeatWrapping, 4)),
    },
    silver: {
      outer: trackTex(makeTex(THREE, speckleSize, speckleSize, (d) => d.set(buildRecycledSpeckleData(speckleSize, {
        baseRgb: [238, 236, 233], mottleAmp: 0.7, count: 950, rMin: 0.65, rMax: 1.55, strength: 0.78, seed: 19,
        palette: [{ w: 0.44, rgb: [166, 158, 144], alpha: 0.58 }, { w: 0.18, rgb: [136, 130, 122], alpha: 0.42 }, { w: 0.38, rgb: [255, 253, 248], alpha: 0.80 }],
      })), true, THREE.RepeatWrapping, 4)),
      inner: trackTex(makeTex(THREE, speckleSize, speckleSize, (d) => d.set(buildRecycledSpeckleData(speckleSize, {
        baseRgb: [241, 239, 236], mottleAmp: 0.6, count: 650, rMin: 0.6, rMax: 1.4, strength: 0.60, seed: 31,
        palette: [{ w: 0.48, rgb: [176, 168, 154], alpha: 0.50 }, { w: 0.52, rgb: [255, 253, 249], alpha: 0.72 }],
      })), true, THREE.RepeatWrapping, 4)),
    },
    pink: {
      outer: trackTex(makeTex(THREE, speckleSize, speckleSize, (d) => d.set(buildRecycledSpeckleData(speckleSize, {
        baseRgb: [240, 236, 235], mottleAmp: 0.6, count: 700, rMin: 0.6, rMax: 1.3, strength: 0.36, seed: 67,
        palette: [{ w: 0.48, rgb: [182, 162, 160], alpha: 0.52 }, { w: 0.16, rgb: [148, 130, 128], alpha: 0.36 }, { w: 0.36, rgb: [255, 248, 246], alpha: 0.74 }],
      })), true, THREE.RepeatWrapping, 4)),
      inner: trackTex(makeTex(THREE, speckleSize, speckleSize, (d) => d.set(buildRecycledSpeckleData(speckleSize, {
        baseRgb: [242, 238, 237], mottleAmp: 0.8, count: 480, rMin: 0.6, rMax: 1.2, strength: 0.32, seed: 79,
        palette: [{ w: 0.52, rgb: [188, 168, 166], alpha: 0.44 }, { w: 0.48, rgb: [255, 248, 246], alpha: 0.66 }],
      })), true, THREE.RepeatWrapping, 4)),
    },
  };

  const badgeTex = {};
  for (const id of ['black', 'silver', 'pink']) {
    const t = XM5_TUNING[id];
    badgeTex[id] = {
      L: trackTex(createBadgeTex(THREE, 'L', t.badgeBgL, t.badgeFgL, 256)),
      R: trackTex(createBadgeTex(THREE, 'R', t.badgeBgR, t.badgeFgR, 256)),
    };
  }

  function chainShader(mat, key, uniforms, mutateFn) {
    const base = patched(mat, key + '-base', {}, {}, { vertex: false, rim: false, aces: true });
    const prevCompile = base.onBeforeCompile;
    const prevKey = base.customProgramCacheKey ? base.customProgramCacheKey() : '';
    base.userData.uniforms = base.userData.uniforms ? { ...base.userData.uniforms, ...uniforms } : uniforms;
    base.customProgramCacheKey = () => `${prevKey}|${key}`;
    base.onBeforeCompile = (shader, r) => {
      if (prevCompile && prevCompile !== THREE.Material.prototype.onBeforeCompile) prevCompile.call(base, shader, r);
      Object.assign(shader.uniforms, uniforms);
      mutateFn(shader);
    };
    ownMats.push(base);
    return base;
  }

  const t0 = XM5_TUNING.black;
  // 1. Dual-finish +8 L* matte guitar-pick cap vs piano-gloss acoustic body (uses hero3d aOcc = 1 - AO!)
  const shellU = {
    uMask: { value: faceMaskTex },
    uGloss: { value: new THREE.Color().setRGB(...t0.glossLin) },
    uSatin: { value: new THREE.Color().setRGB(...t0.satinLin) },
    uRidge: { value: new THREE.Color().setRGB(...t0.ridgeLin) },
    uGlossRough: { value: t0.glossRough },
    uSatinRough: { value: t0.satinRough },
    uRidgeRough: { value: t0.ridgeRough },
    uGlossSpec: { value: t0.glossSpec },
    uSatinSpec: { value: t0.satinSpec },
    uGlossCC: { value: t0.glossClearcoat },
    uGlossCCRough: { value: t0.glossClearcoatRough },
    uSatinSheen: { value: t0.satinSheen },
    uSatinSheenCol: { value: new THREE.Color(t0.satinSheenHex) },
    uGrainStrength: { value: t0.satinGrainStrength },
    uStippleNormal: { value: grainTex.normalMap },
    uStippleRough: { value: grainTex.roughnessMap },
    uStippleScale: { value: 1.7 },
    uAoMin: { value: t0.aoMin },
  };
  const MAT_Bud_Shell = chainShader(
    new THREE.MeshPhysicalMaterial({
      name: 'MAT_Bud_Shell', color: 0xffffff, roughness: t0.glossRough, metalness: 0, ior: 1.52,
      specularIntensity: t0.glossSpec, clearcoat: t0.glossClearcoat, clearcoatRoughness: t0.glossClearcoatRough,
      sheen: 0.0, sheenColor: new THREE.Color(t0.satinSheenHex), sheenRoughness: t0.satinSheenRough,
      envMapIntensity: t0.glossEnv, vertexColors: false, side: THREE.FrontSide,
    }),
    'xm5-v2-dual-shell',
    shellU,
    (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aOcc;\nvarying float vXm5Occ;\nvarying vec3 vXm5Pos;\nvarying vec3 vXm5N;\nvarying vec3 vXm5AxisX, vXm5AxisY, vXm5AxisZ;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvXm5Occ = clamp(1.0 - aOcc, 0.0, 1.0);\nvXm5Pos = position;\nvXm5N = normal;\nvXm5AxisX = normalize(normalMatrix * vec3(1.0, 0.0, 0.0));\nvXm5AxisY = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));\nvXm5AxisZ = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
uniform sampler2D uMask;
uniform vec3 uGloss, uSatin, uRidge, uSatinSheenCol;
uniform float uGlossRough, uSatinRough, uRidgeRough, uGlossSpec, uSatinSpec, uGlossCC, uGlossCCRough, uSatinSheen, uGrainStrength, uStippleScale, uAoMin;
uniform sampler2D uStippleNormal, uStippleRough;
varying float vXm5Occ;
varying vec3 vXm5Pos, vXm5N;
varying vec3 vXm5AxisX, vXm5AxisY, vXm5AxisZ;
vec3 xm5TriW(vec3 n) { vec3 w = pow(abs(normalize(n)), vec3(4.0)); return w / max(w.x + w.y + w.z, 1e-5); }
float xm5Face, xm5Hair, xm5Rough, xm5Spec, xm5CC, xm5CCRough, xm5Sheen;
float xm5Hash31(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453123); }
float xm5Noise3(vec3 p) {
  vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float n000 = xm5Hash31(i), n100 = xm5Hash31(i + vec3(1,0,0)), n010 = xm5Hash31(i + vec3(0,1,0)), n110 = xm5Hash31(i + vec3(1,1,0));
  float n001 = xm5Hash31(i + vec3(0,0,1)), n101 = xm5Hash31(i + vec3(1,0,1)), n011 = xm5Hash31(i + vec3(0,1,1)), n111 = xm5Hash31(i + vec3(1,1,1));
  return mix(mix(mix(n000,n100,f.x), mix(n010,n110,f.x), f.y), mix(mix(n001,n101,f.x), mix(n011,n111,f.x), f.y), f.z);
}
float xm5AaStep(float edge, float x) { float w = max(fwidth(x), 1e-5) * 0.55; return smoothstep(edge - w, edge + w, x); }
vec3 xm5BumpNormal(vec3 pos, vec3 N, float h, float dist) {
  vec3 dpdx = dFdx(pos), dpdy = dFdy(pos);
  vec3 Rx = cross(dpdy, N), Ry = cross(N, dpdx);
  float det = dot(dpdx, Rx);
  if (abs(det) < 1e-10) return N;
  return normalize(abs(det) * N - dist * sign(det) * (dFdx(h) * Rx + dFdy(h) * Ry));
}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
vec3 bp = vec3(vXm5Pos.x, -vXm5Pos.z, vXm5Pos.y);
vec3 bn = normalize(vec3(vXm5N.x, -vXm5N.z, vXm5N.y));
vec2 muvRaw = vec2((dot(bp, vec3(0.9781, -0.2079, 0.0)) + 0.9898) / 2.2888, (dot(bp, vec3(-0.0504, -0.2372, 0.9701)) + 1.1368) / 2.2888);
vec2 mCenter = vec2(0.41128, 1.0 - 0.44647);
vec3 maskSample = texture2D(uMask, clamp((muvRaw - mCenter) * 0.96 + mCenter, 0.0, 1.0)).rgb;
float outerHemi = xm5AaStep(-0.04, -bn.y);
float na = dot(bn, vec3(-0.2017, -0.9489, -0.2425));
float nb = dot(bn, vec3(-0.1169, -0.9739, 0.1948));
float m4 = xm5AaStep(0.12, na), m5 = xm5AaStep(0.24, nb), m6 = (1.0 - xm5AaStep(-0.5, bp.z)) * outerHemi;
xm5Face = maskSample.r * max(m5, m6) * outerHemi;
float ridgeSlope = max(1.0 - abs(nb - 0.24) / 0.016, 0.0) * maskSample.r * outerHemi;
float ridgeRim = maskSample.g * max(m5, m6) * outerHemi;
xm5Hair = clamp(0.42 * max(m4 * m5 * outerHemi, ridgeSlope * 0.72) + 0.56 * ridgeRim, 0.0, 0.88);
float grainK = clamp(uGrainStrength * 6.5, 0.0, 1.0);
float gC = xm5Noise3(vXm5Pos * 140.0), gF = xm5Noise3(vXm5Pos * 310.0 + 4.7);
float satinGrain = 1.0 + ((gC * 0.55 + gF * 0.45) - 0.5) * mix(0.0, 0.028, grainK);
float glossMicro = 1.0 + (xm5Noise3(vXm5Pos * 28.0 + 1.9) - 0.5) * 0.006 * grainK;
float aoFac = mix(uAoMin, 1.0, smoothstep(0.18, 0.96, vXm5Occ));
float nozPocketAo = mix(0.62, 1.0, smoothstep(0.32, 0.76, length(vXm5Pos - vec3(-0.26, -0.37, -0.43))));
float creaseAo = mix(1.0, maskSample.b, 0.55 * max(m5, m6) * outerHemi) * (1.0 - 0.16 * xm5Hair);
diffuseColor.rgb = mix(mix(uGloss * glossMicro, uSatin * satinGrain, xm5Face), uRidge, xm5Hair) * aoFac * nozPocketAo * creaseAo;
xm5Rough = mix(mix(clamp(uGlossRough + (gC - 0.5) * 0.012 * grainK, 0.032, 0.24), clamp(uSatinRough + (gF - 0.5) * 0.04 * grainK, 0.42, 0.48), xm5Face), uRidgeRough, xm5Hair);
xm5Spec = mix(mix(uGlossSpec, uSatinSpec, xm5Face), min(uSatinSpec * 0.6, 0.020), xm5Hair);
xm5CC = uGlossCC * (1.0 - smoothstep(0.0, 0.22, max(xm5Face, xm5Hair)));
xm5CCRough = uGlossCCRough + (gC - 0.5) * 0.008 * grainK;
xm5Sheen = mix(mix(0.0, uSatinSheen, xm5Face), 0.0, xm5Hair);`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
{
  vec3 twS = xm5TriW(vXm5N);
  float sr = texture2D(uStippleRough, vXm5Pos.zy * uStippleScale).g * twS.x
    + texture2D(uStippleRough, vXm5Pos.xz * uStippleScale).g * twS.y
    + texture2D(uStippleRough, vXm5Pos.xy * uStippleScale).g * twS.z;
  float satinBand = mix(0.42, 0.48, clamp((sr - 0.38) / 0.24, 0.0, 1.0));
  float faceMask = xm5Face * (1.0 - smoothstep(0.0, 0.20, xm5Hair));
  float grainRoughK = clamp(uGrainStrength * 6.5, 0.0, 1.0);
  roughnessFactor = mix(xm5Rough, mix(uSatinRough, satinBand, grainRoughK), faceMask);
  roughnessFactor = mix(roughnessFactor, max(roughnessFactor, 0.55), smoothstep(0.12, 0.42, xm5Hair));
}`)
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = 0.0;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  float fp = length(dFdx(-vViewPosition)) + length(dFdy(-vViewPosition));
  float fade = (1.0 - smoothstep(0.18, 0.85, fp)) * xm5Face * (1.0 - xm5Hair);
  if (fade > 0.01) {
    float gh = 0.55 * xm5Noise3(vXm5Pos * 95.0) + 0.45 * xm5Noise3(vXm5Pos * 210.0 + 7.1);
    normal = xm5BumpNormal(-vViewPosition, normal, gh, uGrainStrength * fade * 0.010);
  }
  float sFade = (1.0 - smoothstep(0.22, 0.95, fp)) * xm5Face * (1.0 - xm5Hair);
  if (sFade > 0.01) {
    vec3 twN = xm5TriW(vXm5N);
    vec3 tX = texture2D(uStippleNormal, vXm5Pos.zy * uStippleScale).xyz * 2.0 - 1.0;
    vec3 tY = texture2D(uStippleNormal, vXm5Pos.xz * uStippleScale).xyz * 2.0 - 1.0;
    vec3 tZ = texture2D(uStippleNormal, vXm5Pos.xy * uStippleScale).xyz * 2.0 - 1.0;
    vec3 nd = vec3(0.0, tX.y, tX.x) * twN.x + vec3(tY.x, 0.0, tY.y) * twN.y + vec3(tZ.x, tZ.y, 0.0) * twN.z;
    float nLen = length(nd);
    if (nLen > 1e-4) {
      vec3 vd = vXm5AxisX * nd.x + vXm5AxisY * nd.y + vXm5AxisZ * nd.z;
      float vLen = length(vd);
      if (vLen > 1e-5) normal = normalize(normal + (vd / vLen) * min(nLen, 1.0) * (uGrainStrength * 0.30) * sFade);
    }
  }
}`)
        .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\nclearcoatNormal = nonPerturbedNormal;')
        .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
material.clearcoat = xm5CC;
material.clearcoatRoughness = clamp(xm5CCRough, 0.03, 1.0);
#endif
material.specularColor = vec3(xm5Spec * 0.055);
material.specularF90 = mix(1.0, 0.25, smoothstep(0.0, 0.55, max(xm5Face, xm5Hair)));
#ifdef USE_SHEEN
material.sheenColor = uSatinSheenCol * xm5Sheen;
#endif`);
    },
  );

  // 2. 127-hole metallic laser-drilled feed-forward mic grille
  const MAT_Bud_Grille = patched(new THREE.MeshPhysicalMaterial({
    name: 'MAT_Bud_Grille',
    color: new THREE.Color().setRGB(...t0.grilleLin),
    map: grilleTex.map,
    normalMap: grilleTex.normalMap,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: grilleTex.roughnessMap,
    alphaMap: grilleTex.alphaMap,
    alphaTest: 0.45,
    roughness: 1.0,
    metalness: t0.grilleMetal,
    specularIntensity: 0.85,
    envMapIntensity: t0.grilleEnv,
    side: THREE.DoubleSide,
  }), 'xm5-v2-grille', {}, {}, { vertex: false, rim: false, aces: true });
  ownMats.push(MAT_Bud_Grille);

  // 3. Velvety open-cell Worley polyurethane foam tip (triplanar, hero3d aOcc = 1 - AO!)
  const tipU = {
    uTipCol: { value: new THREE.Color().setRGB(...t0.tipLin) },
    uFoamMap: { value: foamTex.map },
    uFoamNormal: { value: foamTex.normalMap },
    uFoamRough: { value: foamTex.roughnessMap },
    uNormalScale: { value: t0.tipNormalScale },
    uAoMin: { value: t0.aoMin * 0.72 },
  };
  const MAT_Bud_Tip = chainShader(
    new THREE.MeshPhysicalMaterial({
      name: 'MAT_Bud_Tip', color: 0xffffff, roughness: 0.96, metalness: 0.0,
      specularIntensity: 0.02, clearcoat: 0.0, sheen: t0.tipSheen,
      sheenColor: new THREE.Color(t0.tipSheenHex), sheenRoughness: t0.tipSheenRough,
      envMapIntensity: t0.tipEnv, vertexColors: false, side: THREE.FrontSide,
    }),
    'xm5-v2-foam-tip',
    tipU,
    (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aOcc;\nvarying float vXm5TipOcc;\nvarying vec3 vXm5TipPos, vXm5TipN, vXm5AxisX, vXm5AxisY, vXm5AxisZ;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvXm5TipOcc = clamp(1.0 - aOcc, 0.0, 1.0);\nvXm5TipPos = position;\nvXm5TipN = normal;\nvXm5AxisX = normalize(normalMatrix * vec3(1,0,0));\nvXm5AxisY = normalize(normalMatrix * vec3(0,1,0));\nvXm5AxisZ = normalize(normalMatrix * vec3(0,0,1));');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
uniform vec3 uTipCol;
uniform sampler2D uFoamMap, uFoamNormal, uFoamRough;
uniform float uNormalScale, uAoMin;
varying float vXm5TipOcc;
varying vec3 vXm5TipPos, vXm5TipN, vXm5AxisX, vXm5AxisY, vXm5AxisZ;
vec3 xm5TriW(vec3 n) { vec3 w = pow(abs(normalize(n)), vec3(4.0)); return w / max(w.x + w.y + w.z, 1e-5); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
float fs = 1.95; vec3 tw = xm5TriW(vXm5TipN);
float fmRaw = texture2D(uFoamMap, vXm5TipPos.zy * fs).r * tw.x + texture2D(uFoamMap, vXm5TipPos.xz * fs).r * tw.y + texture2D(uFoamMap, vXm5TipPos.xy * fs).r * tw.z;
float fm = clamp((fmRaw - 0.76) / 0.23, 0.0, 1.0);
float skirtAo = mix(0.66, 1.0, smoothstep(-0.44, -0.16, vXm5TipPos.y));
float boreSh = smoothstep(0.32, 0.04, vXm5TipPos.y) * smoothstep(0.24, 0.145, length(vXm5TipPos.xz));
float aoFac = mix(uAoMin, 1.0, smoothstep(0.14, 0.96, vXm5TipOcc)) * skirtAo;
diffuseColor.rgb = mix(uTipCol * (0.82 + 0.24 * fm) * aoFac, vec3(0.015, 0.015, 0.017), boreSh * 0.34);`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
float fsr = 1.95; vec3 twR = xm5TriW(vXm5TipN);
float fr = texture2D(uFoamRough, vXm5TipPos.zy * fsr).r * twR.x + texture2D(uFoamRough, vXm5TipPos.xz * fsr).r * twR.y + texture2D(uFoamRough, vXm5TipPos.xy * fsr).r * twR.z;
roughnessFactor = clamp(fr, 0.72, 0.95);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  float fp = length(dFdx(-vViewPosition)) + length(dFdy(-vViewPosition));
  float fade = 1.0 - smoothstep(0.45, 1.90, fp);
  if (fade > 0.01) {
    float fsn = 1.95; vec3 twN = xm5TriW(vXm5TipN);
    vec3 tX = texture2D(uFoamNormal, vXm5TipPos.zy * fsn).xyz * 2.0 - 1.0;
    vec3 tY = texture2D(uFoamNormal, vXm5TipPos.xz * fsn).xyz * 2.0 - 1.0;
    vec3 tZ = texture2D(uFoamNormal, vXm5TipPos.xy * fsn).xyz * 2.0 - 1.0;
    vec3 nd = vec3(0, tX.y, tX.x) * twN.x + vec3(tY.x, 0, tY.y) * twN.y + vec3(tZ.x, tZ.y, 0) * twN.z;
    float nLen = length(nd);
    if (nLen > 1e-4) {
      vec3 vd = vXm5AxisX * nd.x + vXm5AxisY * nd.y + vXm5AxisZ * nd.z;
      float vLen = length(vd);
      if (vLen > 1e-5) normal = normalize(normal + (vd / vLen) * (nLen * uNormalScale * fade * 0.92));
    }
  }
}`);
    },
  );

  // 4. Deep woven acoustic wax-guard bore mesh
  const MAT_Bud_TipMesh = patched(new THREE.MeshStandardMaterial({
    name: 'MAT_Bud_TipMesh', color: new THREE.Color(t0.waxTintHex), map: waxTex,
    emissive: new THREE.Color(t0.waxTintHex), emissiveMap: waxTex, emissiveIntensity: t0.waxEmissive,
    roughness: 0.78, metalness: 0.25, side: THREE.DoubleSide,
  }), 'xm5-v2-wax-guard', {}, {}, { vertex: false, rim: false, aces: true });
  ownMats.push(MAT_Bud_TipMesh);

  // 5. Triplanar recycled-speckle matte case shell & interior (case.glb has ZERO UVs!)
  function makeCaseTriplanar(name, key, rgb, speckleTex, inner) {
    const u = {
      uCaseCol: { value: new THREE.Color().setRGB(...rgb) },
      uSpeckleTex: { value: speckleTex },
      uSpeckleAmt: { value: inner ? t0.speckleAmt * 0.72 : t0.speckleAmt },
      uGrainNormalStrength: { value: inner ? t0.caseInnerNormalScale : t0.caseNormalScale },
      uRoughMin: { value: inner ? Math.min(0.95, t0.caseRoughMin + 0.06) : t0.caseRoughMin },
      uRoughMax: { value: inner ? Math.min(0.98, t0.caseRoughMax + 0.08) : t0.caseRoughMax },
      uStippleNormal: { value: grainTex.normalMap },
      uStippleRough: { value: grainTex.roughnessMap },
      uStippleScale: { value: 0.165 },
      uUnitToMm: { value: 10.0 },
    };
    return chainShader(
      new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, roughness: 1.0, metalness: 0.0, ior: 1.48,
        specularIntensity: inner ? Math.max(0.05, t0.caseSpec - 0.02) : t0.caseSpec,
        sheen: inner ? t0.caseSheen * 0.65 : t0.caseSheen, sheenRoughness: inner ? 0.90 : 0.65,
        sheenColor: new THREE.Color(t0.caseSheenHex), clearcoat: 0.0,
        envMapIntensity: inner ? t0.caseEnv * 0.78 : t0.caseEnv, side: THREE.DoubleSide,
      }),
      key,
      u,
      (shader) => {
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float uUnitToMm;\nvarying vec3 vXm5CaseMm, vXm5CaseN;\nvarying vec3 vXm5CaseAxisX, vXm5CaseAxisY, vXm5CaseAxisZ;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvXm5CaseMm = position * uUnitToMm;\nvXm5CaseN = normal;\nvXm5CaseAxisX = normalize(normalMatrix * vec3(1.0, 0.0, 0.0));\nvXm5CaseAxisY = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));\nvXm5CaseAxisZ = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>
uniform vec3 uCaseCol;
uniform sampler2D uSpeckleTex, uStippleNormal, uStippleRough;
uniform float uSpeckleAmt, uGrainNormalStrength, uRoughMin, uRoughMax, uStippleScale;
varying vec3 vXm5CaseMm, vXm5CaseN;
varying vec3 vXm5CaseAxisX, vXm5CaseAxisY, vXm5CaseAxisZ;
vec3 xm5CTriW(vec3 n) { vec3 w = pow(abs(normalize(n)), vec3(4.0)); return w / max(w.x + w.y + w.z, 1e-5); }
float xm5CHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453123); }
float xm5CNoise(vec3 p) {
  vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float n000 = xm5CHash(i), n100 = xm5CHash(i + vec3(1,0,0)), n010 = xm5CHash(i + vec3(0,1,0)), n110 = xm5CHash(i + vec3(1,1,0));
  float n001 = xm5CHash(i + vec3(0,0,1)), n101 = xm5CHash(i + vec3(1,0,1)), n011 = xm5CHash(i + vec3(0,1,1)), n111 = xm5CHash(i + vec3(1,1,1));
  return mix(mix(mix(n000,n100,f.x), mix(n010,n110,f.x), f.y), mix(mix(n001,n101,f.x), mix(n011,n111,f.x), f.y), f.z);
}
vec3 xm5CTri(sampler2D tex, vec3 pMm, vec3 nrm) {
  vec3 w = pow(abs(normalize(nrm + vec3(1e-5))), vec3(4.0));
  w /= max(w.x + w.y + w.z, 1e-5);
  float s = 0.042;
  return texture2D(tex, pMm.zy * s).rgb * w.x + texture2D(tex, pMm.xz * s).rgb * w.y + texture2D(tex, pMm.xy * s).rgb * w.z;
}`)
          .replace('#include <color_fragment>', `#include <color_fragment>
float speckleK = clamp(max(uSpeckleAmt * 4.0, uGrainNormalStrength * 4.0), 0.0, 1.0);
float mgAmp = mix(0.0, 0.030, clamp(uSpeckleAmt * 2.5, 0.0, 1.0));
float mg = 1.0 + ((xm5CNoise(vXm5CaseMm * 12.0) * 0.56 + xm5CNoise(vXm5CaseMm * 28.0 + 4.7) * 0.44) - 0.5) * mgAmp * speckleK;
vec3 sp = mix(vec3(1.0), xm5CTri(uSpeckleTex, vXm5CaseMm, vXm5CaseN), uSpeckleAmt);
diffuseColor.rgb = uCaseCol * mg * sp;`)
          .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
{
  float rg = xm5CNoise(vXm5CaseMm * 18.0 + 9.3);
  vec3 twR = xm5CTriW(vXm5CaseN);
  float sr = texture2D(uStippleRough, vXm5CaseMm.zy * uStippleScale).g * twR.x
    + texture2D(uStippleRough, vXm5CaseMm.xz * uStippleScale).g * twR.y
    + texture2D(uStippleRough, vXm5CaseMm.xy * uStippleScale).g * twR.z;
  float roughK = clamp(max(uSpeckleAmt * 2.0, uGrainNormalStrength * 8.0), 0.0, 1.0);
  float baseRough = mix(uRoughMin, uRoughMax, mix(0.5, rg, roughK));
  roughnessFactor = clamp(mix(baseRough, sr * (0.94 + 0.12 * rg), 0.35 * roughK), 0.36, 0.62);
}`)
          .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  vec3 dPosX = dFdx(-vViewPosition), dPosY = dFdy(-vViewPosition);
  float pxFootprint = length(dPosX) + length(dPosY);
  float fade = 1.0 - smoothstep(0.26, 1.05, pxFootprint);
  if (fade > 0.01) {
    float gh = 0.55 * xm5CNoise(vXm5CaseMm * 14.0) + 0.45 * xm5CNoise(vXm5CaseMm * 30.0 + 3.1);
    vec3 vR1 = cross(dPosY, normal), vR2 = cross(normal, dPosX);
    float fDet = dot(dPosX, vR1);
    if (abs(fDet) > 1e-10) normal = normalize(abs(fDet) * normal - (uGrainNormalStrength * fade * 0.13) * sign(fDet) * (dFdx(gh) * vR1 + dFdy(gh) * vR2));
    vec3 twN = xm5CTriW(vXm5CaseN);
    vec3 tnX = texture2D(uStippleNormal, vXm5CaseMm.zy * uStippleScale).xyz * 2.0 - 1.0;
    vec3 tnY = texture2D(uStippleNormal, vXm5CaseMm.xz * uStippleScale).xyz * 2.0 - 1.0;
    vec3 tnZ = texture2D(uStippleNormal, vXm5CaseMm.xy * uStippleScale).xyz * 2.0 - 1.0;
    vec3 nObjDelta = vec3(0.0, tnX.y, tnX.x) * twN.x + vec3(tnY.x, 0.0, tnY.y) * twN.y + vec3(tnZ.x, tnZ.y, 0.0) * twN.z;
    float nLen = length(nObjDelta);
    if (nLen > 1e-4) {
      vec3 vDir = vXm5CaseAxisX * nObjDelta.x + vXm5CaseAxisY * nObjDelta.y + vXm5CaseAxisZ * nObjDelta.z;
      float vLen = length(vDir);
      if (vLen > 1e-5) normal = normalize(normal + (vDir / vLen) * (min(nLen, 1.0) * uGrainNormalStrength * fade));
    }
  }
}`);
      },
    );
  }

  // 6. AR-coated Fresnel obsidian IR wear sensor glass
  const sensorU = { uSensorCol: { value: new THREE.Color().setRGB(...t0.sensorLin) } };
  const MAT_Bud_Sensor = chainShader(
    new THREE.MeshPhysicalMaterial({
      name: 'MAT_Bud_Sensor', color: 0xffffff, roughness: t0.sensorRough, metalness: 0.0, ior: 1.52,
      specularIntensity: 0.90, clearcoat: t0.sensorClearcoat, clearcoatRoughness: t0.sensorClearcoatRough, envMapIntensity: t0.sensorEnv,
      polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    }),
    'xm5-v2-ar-sensor',
    sensorU,
    (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uSensorCol;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = uSensorCol;')
        .replace('#include <opaque_fragment>', `
{
  float nv = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
  float fr = pow(1.0 - nv, 3.2);
  outgoingLight += vec3(0.06, 0.08, 0.14) * fr * 0.32;
}
#include <opaque_fragment>`);
    },
  );

  // 7. Gloss nozzle honoring hero3d aOcc = 1 - AO
  const nozzleU = { uAoMin: { value: 0.24 } };
  const MAT_Bud_Nozzle = chainShader(
    new THREE.MeshPhysicalMaterial({
      name: 'MAT_Bud_Nozzle', color: new THREE.Color().setRGB(...t0.nozzleLin),
      roughness: t0.nozzleRough, metalness: 0.0, ior: 1.52, specularIntensity: 0.48,
      clearcoat: 0.0, clearcoatRoughness: 0.35, envMapIntensity: t0.glossEnv * 0.85, vertexColors: false,
    }),
    'xm5-v2-nozzle-ao',
    nozzleU,
    (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aOcc;\nvarying float vXm5NozOcc;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvXm5NozOcc = clamp(1.0 - aOcc, 0.0, 1.0);');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uAoMin;\nvarying float vXm5NozOcc;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(uAoMin, 1.0, smoothstep(0.15, 0.95, vXm5NozOcc));');
    },
  );

  const plain = (mat, key) => {
    const m = patched(mat, key, {}, {}, { vertex: false, rim: false, aces: true });
    ownMats.push(m);
    return m;
  };

  const usbBezelMat = plain(new THREE.MeshPhysicalMaterial({
    name: 'XM5_UsbBezel', color: new THREE.Color().setRGB(...t0.usbBezelLin),
    roughness: t0.usbRough, metalness: t0.usbMetal, anisotropy: t0.usbAniso, specularIntensity: 0.65,
    normalMap: usbBrush.normalMap, normalScale: new THREE.Vector2(t0.usbNormScale, t0.usbNormScale),
    roughnessMap: usbBrush.roughnessMap, envMapIntensity: t0.caseEnv * 0.92, side: THREE.DoubleSide,
  }), 'xm5-v2-usb-bezel');
  const usbCavityMat = plain(new THREE.MeshStandardMaterial({
    name: 'XM5_UsbCavity', color: new THREE.Color().setRGB(0.002, 0.002, 0.0025), roughness: 0.98, metalness: 0.0, envMapIntensity: 0.06, side: THREE.DoubleSide,
  }), 'xm5-v2-usb-cavity');
  const usbTongueMat = plain(new THREE.MeshStandardMaterial({
    name: 'XM5_UsbTongue', color: 0xffffff, map: usbTongueTex, roughness: 0.70, metalness: 0.06, envMapIntensity: 0.32, side: THREE.DoubleSide,
  }), 'xm5-v2-usb-tongue');

  const MATERIALS = {
    MAT_Bud_Shell,
    MAT_Bud_Grille,
    MAT_Bud_TipMesh,
    MAT_Bud_Tip,
    MAT_Bud_Badge: plain(new THREE.MeshStandardMaterial({ name: 'MAT_Bud_Badge', color: 0xffffff, map: badgeTex.black.L, roughness: 0.78, metalness: 0.0, transparent: true, alphaTest: 0.4 }), 'xm5-v2-badge'),
    MAT_Bud_BadgeR: plain(new THREE.MeshStandardMaterial({ name: 'MAT_Bud_BadgeR', color: 0xffffff, map: badgeTex.black.R, roughness: 0.80, metalness: 0.0, transparent: true, alphaTest: 0.4 }), 'xm5-v2-badge'),
    MAT_Bud_BadgeL: plain(new THREE.MeshStandardMaterial({ name: 'MAT_Bud_BadgeL', color: new THREE.Color(t0.badgeFgL), roughness: 0.78 }), 'xm5-v2-plain'),
    MAT_Bud_Contact: plain(new THREE.MeshPhysicalMaterial({ name: 'MAT_Bud_Contact', color: new THREE.Color().setRGB(...t0.pinLin), metalness: t0.pinMetal, roughness: 1.0, roughnessMap: radialBrush.roughnessMap, normalMap: radialBrush.normalMap, normalScale: new THREE.Vector2(0.08, 0.08), specularIntensity: 0.55, envMapIntensity: t0.pinEnv, side: THREE.DoubleSide }), 'xm5-v2-pin'),
    MAT_Bud_Dimple: plain(new THREE.MeshStandardMaterial({ name: 'MAT_Bud_Dimple', color: new THREE.Color().setRGB(...t0.nubHoleLin), roughness: 0.90 }), 'xm5-v2-plain'),
    MAT_Bud_Logo: plain(new THREE.MeshPhysicalMaterial({ name: 'MAT_Bud_Logo', color: new THREE.Color().setRGB(...t0.sonyLin), roughness: t0.sonyRough, metalness: t0.sonyMetal, specularIntensity: 0.12, normalMap: fineBrush.normalMap, normalScale: new THREE.Vector2(0.10, 0.10), envMapIntensity: t0.sonyEnv, side: THREE.DoubleSide }), 'xm5-v2-logo'),
    MAT_Bud_Nozzle,
    MAT_Bud_Seam: plain(new THREE.MeshStandardMaterial({ name: 'MAT_Bud_Seam', color: new THREE.Color().setRGB(...t0.seamLin), roughness: t0.seamRough }), 'xm5-v2-plain'),
    MAT_Bud_Sensor,
    MAT_Bud_Socket: plain(new THREE.MeshStandardMaterial({ name: 'MAT_Bud_Socket', color: new THREE.Color().setRGB(...t0.wellLin), roughness: t0.wellRough }), 'xm5-v2-plain'),
    MAT_Case_Shell: makeCaseTriplanar('MAT_Case_Shell', 'xm5-v2-case-shell', t0.caseShellLin, speckleMaps.black.outer, false),
    MAT_Case_Inner: makeCaseTriplanar('MAT_Case_Inner', 'xm5-v2-case-inner', t0.caseInnerLin, speckleMaps.black.inner, true),
    MAT_Case_LED: plain(new THREE.MeshPhysicalMaterial({ name: 'MAT_Case_LED', color: new THREE.Color().setRGB(...t0.caseLedLin), roughness: 0.34, clearcoat: 0.28, clearcoatRoughness: 0.22, envMapIntensity: 0.14 }), 'xm5-v2-led'),
    MAT_Case_Logo: plain(new THREE.MeshPhysicalMaterial({ name: 'MAT_Case_Logo', color: new THREE.Color().setRGB(...t0.caseLogoLin), emissive: new THREE.Color().setRGB(...t0.caseLogoEm), emissiveIntensity: 0.0, roughness: 1.0, roughnessMap: fineBrush.roughnessMap, metalness: 0.94, specularIntensity: 0.62, normalMap: fineBrush.normalMap, normalScale: new THREE.Vector2(0.10, 0.10), envMapIntensity: 1.65, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }), 'xm5-v2-case-logo'),
    MAT_Case_Port: usbCavityMat,
    MAT_Case_PortTongue: usbTongueMat,
  };

  let activeColor = 'black';
  function setColorTarget(colorName) {
    const id = XM5_TUNING[colorName] ? colorName : 'black';
    activeColor = id;
    const t = XM5_TUNING[id];
    const sp = speckleMaps[id];
    const csU = MATERIALS.MAT_Case_Shell.userData.uniforms;
    const ciU = MATERIALS.MAT_Case_Inner.userData.uniforms;
    csU.uSpeckleTex.value = sp.outer;
    ciU.uSpeckleTex.value = sp.inner;
    MATERIALS.MAT_Case_Shell.sheenColor.set(t.caseSheenHex);
    MATERIALS.MAT_Case_Shell.sheen = t.caseSheen;
    MATERIALS.MAT_Case_Shell.specularIntensity = t.caseSpec;
    MATERIALS.MAT_Case_Shell.envMapIntensity = t.caseEnv;
    csU.uGrainNormalStrength.value = t.caseNormalScale;
    MATERIALS.MAT_Case_Inner.sheenColor.set(t.caseSheenHex);
    MATERIALS.MAT_Case_Inner.sheen = t.caseSheen * 0.65;
    MATERIALS.MAT_Case_Inner.envMapIntensity = t.caseEnv * 0.78;
    ciU.uGrainNormalStrength.value = t.caseInnerNormalScale;
    MATERIALS.MAT_Bud_Shell.userData.uniforms.uSatinSheenCol.value.set(t.satinSheenHex);
    MATERIALS.MAT_Bud_Shell.userData.uniforms.uSatinSheen.value = t.satinSheen;
    MATERIALS.MAT_Bud_Shell.userData.uniforms.uGrainStrength.value = t.satinGrainStrength;
    MATERIALS.MAT_Bud_Shell.sheenColor.set(t.satinSheenHex);
    MATERIALS.MAT_Bud_Shell.sheenRoughness = t.satinSheenRough;
    MATERIALS.MAT_Bud_Shell.envMapIntensity = t.glossEnv;
    MATERIALS.MAT_Bud_Grille.metalness = t.grilleMetal;
    MATERIALS.MAT_Bud_Logo.roughness = t.sonyRough;
    MATERIALS.MAT_Bud_Logo.metalness = t.sonyMetal;
    MATERIALS.MAT_Bud_Logo.envMapIntensity = t.sonyEnv;
    MATERIALS.MAT_Bud_Contact.metalness = t.pinMetal;
    MATERIALS.MAT_Bud_Contact.envMapIntensity = t.pinEnv;
    MATERIALS.MAT_Bud_Seam.roughness = t.seamRough;
    MATERIALS.MAT_Bud_Socket.roughness = t.wellRough;
    MATERIALS.MAT_Bud_Sensor.roughness = t.sensorRough;
    MATERIALS.MAT_Bud_Sensor.clearcoat = t.sensorClearcoat;
    MATERIALS.MAT_Bud_Sensor.clearcoatRoughness = t.sensorClearcoatRough;
    MATERIALS.MAT_Bud_Sensor.envMapIntensity = t.sensorEnv;
    MATERIALS.MAT_Bud_Nozzle.roughness = t.nozzleRough;
    MATERIALS.MAT_Bud_Nozzle.envMapIntensity = t.glossEnv * 0.85;
    MATERIALS.MAT_Bud_Tip.sheenColor.set(t.tipSheenHex);
    MATERIALS.MAT_Bud_Tip.sheen = t.tipSheen;
    MATERIALS.MAT_Bud_Tip.sheenRoughness = t.tipSheenRough;
    MATERIALS.MAT_Bud_Tip.envMapIntensity = t.tipEnv;
    MATERIALS.MAT_Bud_Tip.userData.uniforms.uNormalScale.value = t.tipNormalScale;
    MATERIALS.MAT_Bud_TipMesh.color.set(t.waxTintHex);
    MATERIALS.MAT_Bud_TipMesh.emissive.set(t.waxTintHex);
    MATERIALS.MAT_Bud_TipMesh.emissiveIntensity = t.waxEmissive;
    MATERIALS.MAT_Bud_Grille.envMapIntensity = t.grilleEnv;
    MATERIALS.MAT_Bud_Badge.map = badgeTex[id].L;
    MATERIALS.MAT_Bud_Badge.needsUpdate = true;
    MATERIALS.MAT_Bud_BadgeR.map = badgeTex[id].R;
    MATERIALS.MAT_Bud_BadgeR.needsUpdate = true;
    usbBezelMat.roughness = t.usbRough;
    usbBezelMat.metalness = t.usbMetal;
    usbBezelMat.anisotropy = t.usbAniso;
    usbBezelMat.normalScale.set(t.usbNormScale, t.usbNormScale);
    usbBezelMat.envMapIntensity = t.caseEnv * 0.92;
  }

  function applyFinish(f, colorName) {
    if (colorName && colorName !== activeColor) setColorTarget(colorName);
    const set = (c, a) => c.setRGB(a[0], a[1], a[2]);
    const su = MATERIALS.MAT_Bud_Shell.userData.uniforms;
    set(su.uGloss.value, f.gloss);
    set(su.uSatin.value, f.satin);
    set(su.uRidge.value, f.hair);
    if (f.aoMin) su.uAoMin.value = f.aoMin[0];
    set(MATERIALS.MAT_Bud_Grille.color, f.grille);
    set(MATERIALS.MAT_Bud_Logo.color, f.logo);
    set(MATERIALS.MAT_Bud_Tip.userData.uniforms.uTipCol.value, f.tip);
    if (f.aoMin) MATERIALS.MAT_Bud_Tip.userData.uniforms.uAoMin.value = f.aoMin[0] * 0.72;
    if (f.nozzle) set(MATERIALS.MAT_Bud_Nozzle.color, f.nozzle);
    if (f.well) set(MATERIALS.MAT_Bud_Socket.color, f.well);
    if (f.sensor) set(MATERIALS.MAT_Bud_Sensor.userData.uniforms.uSensorCol.value, f.sensor);
    if (f.seam) set(MATERIALS.MAT_Bud_Seam.color, f.seam);
    const csU = MATERIALS.MAT_Case_Shell.userData.uniforms;
    const ciU = MATERIALS.MAT_Case_Inner.userData.uniforms;
    set(csU.uCaseCol.value, f.caseShell);
    set(ciU.uCaseCol.value, f.caseInner);
    if (f.speckle) {
      csU.uSpeckleAmt.value = f.speckle[0];
      ciU.uSpeckleAmt.value = f.speckle[0] * 0.72;
    }
    if (f.usbBezel) set(usbBezelMat.color, f.usbBezel);
    set(MATERIALS.MAT_Case_Logo.color, f.caseLogo);
    set(MATERIALS.MAT_Case_Logo.emissive, f.caseLogoEm);
    MATERIALS.MAT_Case_Logo.emissiveIntensity = 0.0;
    MATERIALS.MAT_Case_Logo.roughness = 1.0;
    MATERIALS.MAT_Case_Logo.metalness = 0.94;
    MATERIALS.MAT_Case_Logo.envMapIntensity = 1.65;
    set(MATERIALS.MAT_Case_LED.color, f.led);
  }

  function enhanceBuds(budsRoot) {
    if (!budsRoot) return;
    budsRoot.traverse((o) => {
      if (!o.isMesh) return;
      const raw = o.name || '';
      const isR = raw.endsWith('_R');
      const base = raw.replace(/_R$/, '');
      if (base === 'SM_Bud_BadgeL') {
        o.visible = false; // replaced by crisp vector AA badge texture
        return;
      }
      if (isR && (base === 'SM_Bud_Nub' || base === 'SM_Bud_NubHole')) {
        o.visible = false; // tactile orientation dot is LEFT bud only
        return;
      }
      if (base === 'SM_Bud_Grille') {
        assignPlanarDiscUVs(THREE, o.geometry, 0.240, true, false);
        o.material = MATERIALS.MAT_Bud_Grille;
      } else if (base === 'SM_Bud_TipMesh') {
        assignPlanarDiscUVs(THREE, o.geometry, 0.215, false, false);
        o.material = MATERIALS.MAT_Bud_TipMesh;
      } else if (base === 'SM_Bud_Badge') {
        assignPlanarDiscUVs(THREE, o.geometry, 0.085, true, isR);
        o.material = isR ? MATERIALS.MAT_Bud_BadgeR : MATERIALS.MAT_Bud_Badge;
      } else if (base === 'SM_Bud_Shell' || base === 'SM_Bud_Tip' || base === 'SM_Bud_Nozzle') {
        ensureZeroAOIfMissing(THREE, o.geometry);
      }
    });
  }

  function enhanceCase(caseRoot) {
    if (!caseRoot) return;
    let usbNode = null;
    caseRoot.traverse((o) => {
      if (!o.isMesh) return;
      if (o.name === 'TXT_CaseSONY.001' || o.name.startsWith('TXT_CaseSONY')) {
        fixCaseLogoNormals(THREE, o.geometry);
        o.material = MATERIALS.MAT_Case_Logo;
      } else if (o.name === 'SM_Case_LidInner') {
        smoothLidInnerNormals(o.geometry);
      } else if (o.name === 'SM_Case_USB') {
        usbNode = o;
      }
    });
    if (usbNode && !caseRoot.getObjectByName('XM5_V2_UsbC_Overlay')) {
      usbNode.updateWorldMatrix(true, false);
      const bb = new THREE.Box3().setFromObject(usbNode);
      const center = bb.getCenter(new THREE.Vector3());
      const invParent = new THREE.Matrix4().copy(usbNode.parent.matrixWorld).invert();
      center.applyMatrix4(invParent);
      // Case GLB coordinates are in cm (1 unit = 10 mm); keep depth <= 0.092 cm so zero interior protrusion!
      const S = 0.1;
      const outerW = 4.74 * S;
      const outerH = 1.90 * S;
      const wallT = 0.36 * S;
      const sleeveDepth = 0.092;
      const g = new THREE.Group();
      g.name = 'XM5_V2_UsbC_Overlay';
      const sh = createRoundedRectShape(THREE, outerW, outerH, outerH);
      sh.holes.push(createRoundedRectHole(THREE, outerW - wallT, outerH - wallT, outerH - wallT));
      const sleeveGeo = new THREE.ExtrudeGeometry(sh, {
        depth: sleeveDepth, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 4, curveSegments: 32,
      });
      const sp = sleeveGeo.attributes.position;
      const suv = new Float32Array(sp.count * 2);
      for (let i = 0; i < sp.count; i++) {
        suv[i * 2] = sp.getX(i) / (outerW * 2) + 0.5;
        suv[i * 2 + 1] = (sp.getY(i) + sp.getZ(i) * 0.55) / (outerH * 2) + 0.5;
      }
      sleeveGeo.setAttribute('uv', new THREE.BufferAttribute(suv, 2));
      sleeveGeo.computeVertexNormals();
      const backGeo = new THREE.ShapeGeometry(createRoundedRectShape(THREE, outerW - 0.014, outerH - 0.014, outerH - 0.014), 24);
      backGeo.rotateY(Math.PI);
      const tongueGeo = new THREE.BoxGeometry(0.630, 0.058, 0.078);
      const tn = tongueGeo.attributes.normal;
      const tp = tongueGeo.attributes.position;
      const tuv = new Float32Array(tp.count * 2);
      for (let i = 0; i < tp.count; i++) {
        const u = (tp.getX(i) + 0.315) / 0.630;
        let v = (tp.getZ(i) + 0.039) / 0.078;
        if (Math.abs(tn.getZ(i)) > 0.7) v = ((tp.getY(i) + 0.029) / 0.058) * 0.22;
        tuv[i * 2] = u;
        tuv[i * 2 + 1] = 1.0 - v;
      }
      tongueGeo.setAttribute('uv', new THREE.BufferAttribute(tuv, 2));
      ownGeos.push(sleeveGeo, backGeo, tongueGeo);
      const sleeve = new THREE.Mesh(sleeveGeo, usbBezelMat);
      sleeve.rotation.y = Math.PI;
      sleeve.position.z = sleeveDepth - 0.004;
      const backWall = new THREE.Mesh(backGeo, usbCavityMat);
      backWall.position.z = 0.084;
      const tongue = new THREE.Mesh(tongueGeo, usbTongueMat);
      tongue.position.z = 0.042;
      g.add(sleeve, backWall, tongue);
      g.position.set(center.x, center.y, center.z - 0.002);
      usbNode.parent.add(g);
    }
  }

  const KEYS = Object.keys(XM5_V2_FINISHES.black);
  function finishCopy(name, from) {
    const src = from || XM5_V2_FINISHES[name] || XM5_V2_FINISHES.black;
    return Object.fromEntries(KEYS.map((k) => [k, src[k].slice()]));
  }

  function getLighting(colorName) {
    return XM5_V2_LIGHTING[colorName] || XM5_V2_LIGHTING.black;
  }

  setColorTarget('black');
  applyFinish(XM5_V2_FINISHES.black, 'black');

  return {
    MATERIALS,
    FINISHES: XM5_V2_FINISHES,
    KEYS,
    finishCopy,
    applyFinish,
    setColorTarget,
    enhanceBuds,
    enhanceCase,
    getLighting,
    dispose() {
      for (const t of ownTextures) t?.dispose?.();
      for (const g of ownGeos) g?.dispose?.();
      for (const m of ownMats) m?.dispose?.();
    },
  };
}
