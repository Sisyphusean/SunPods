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
    glossLin: [0.0072, 0.0074, 0.0078],
    glossRough: 0.070,
    glossSpec: 0.50,
    glossClearcoat: 0.94,
    glossClearcoatRough: 0.058,
    glossEnv: 1.24,
    // Dual-finish +8 L* matte touch faceplate vs piano-gloss body (neutral carbon, zero blue cast)
    satinLin: [0.052, 0.053, 0.054],
    satinRough: 0.78,
    satinSpec: 0.045,
    satinSheen: 0.16,
    satinSheenHex: '#303133',
    satinSheenRough: 0.90,
    satinGrainStrength: 0.055,
    ridgeLin: [0.015, 0.015, 0.016],
    ridgeRough: 0.44,
    seamLin: [0.0040, 0.0040, 0.0045],
    nozzleLin: [0.0065, 0.0068, 0.0072],
    nozzleRough: 0.45,
    nubHoleLin: [0.003, 0.003, 0.003],
    aoMin: 0.48,
    grilleLin: [0.540, 0.300, 0.180], // warm copper-bronze
    grilleEnv: 1.70,
    sonyLin: [0.520, 0.330, 0.195],
    sonyMetal: 0.30,
    sonyRough: 0.64,
    badgeBgR: '#762825',
    badgeFgR: '#1a1f1f',
    badgeBgL: '#5a5c5e',
    badgeFgL: '#e2e2e0',
    tipLin: [0.017, 0.0175, 0.018],
    tipSheen: 0.72,
    tipSheenHex: '#3c3d40',
    tipSheenRough: 0.86,
    tipNormalScale: 0.72,
    tipEnv: 0.48,
    waxTintHex: '#8d919a',
    waxEmissive: 0.54,
    pinLin: [0.80, 0.60, 0.28],
    wellLin: [0.003, 0.003, 0.0035],
    sensorLin: [0.018, 0.020, 0.023],
    caseShellLin: [0.0305, 0.0308, 0.0312],
    caseInnerLin: [0.0175, 0.0178, 0.0182],
    caseLogoLin: [0.58, 0.295, 0.172],
    caseLogoEm: [0.012, 0.006, 0.003],
    caseLedLin: [0.012, 0.012, 0.013],
    usbBezelLin: [0.046, 0.047, 0.052],
    caseRoughMin: 0.78,
    caseRoughMax: 0.86,
    caseRough: 0.80,
    caseSpec: 0.09,
    caseSheen: 0.08,
    caseSheenHex: '#28282a',
    caseNormalScale: 0.05,
    caseInnerNormalScale: 0.04,
    speckleAmt: 0.035,
    caseEnv: 1.36,
    usbRough: 0.72,
    usbMetal: 0.80,
    usbAniso: 0.45,
    usbNormScale: 0.30,
  },
  silver: {
    id: 'silver',
    glossLin: [0.402, 0.412, 0.378],
    glossRough: 0.088,
    glossSpec: 0.48,
    glossClearcoat: 0.94,
    glossClearcoatRough: 0.068,
    glossEnv: 1.12,
    satinLin: [0.625, 0.634, 0.608],
    satinRough: 0.78,
    satinSpec: 0.04,
    satinSheen: 0.22,
    satinSheenHex: '#e6e7e0',
    satinSheenRough: 0.88,
    satinGrainStrength: 0.15,
    ridgeLin: [0.252, 0.258, 0.235],
    ridgeRough: 0.48,
    seamLin: [0.245, 0.248, 0.230],
    nozzleLin: [0.330, 0.338, 0.312],
    nozzleRough: 0.45,
    nubHoleLin: [0.080, 0.080, 0.075],
    aoMin: 0.66,
    grilleLin: [0.680, 0.635, 0.340], // olive-brass / champagne gold
    grilleEnv: 1.95,
    sonyLin: [0.415, 0.342, 0.148],
    sonyMetal: 0.30,
    sonyRough: 0.64,
    badgeBgR: '#862f2c',
    badgeFgR: '#dadbd5',
    badgeBgL: '#8d8f89',
    badgeFgL: '#ecece8',
    tipLin: [0.255, 0.264, 0.242],
    tipSheen: 0.72,
    tipSheenHex: '#d2d3cc',
    tipSheenRough: 0.85,
    tipNormalScale: 0.70,
    tipEnv: 0.46,
    waxTintHex: '#aeb2bc',
    waxEmissive: 0.65,
    pinLin: [0.80, 0.60, 0.28],
    wellLin: [0.140, 0.134, 0.120],
    sensorLin: [0.026, 0.029, 0.034],
    caseShellLin: [0.512, 0.500, 0.476], // warm stone-pewter Platinum Silver
    caseInnerLin: [0.408, 0.400, 0.380],
    caseLogoLin: [0.215, 0.152, 0.042],
    caseLogoEm: [0, 0, 0],
    caseLedLin: [0.265, 0.265, 0.258],
    usbBezelLin: [0.32, 0.325, 0.335],
    caseRoughMin: 0.78,
    caseRoughMax: 0.86,
    caseRough: 0.80,
    caseSpec: 0.10,
    caseSheen: 0.10,
    caseSheenHex: '#dfdfd7',
    caseNormalScale: 0.16,
    caseInnerNormalScale: 0.12,
    speckleAmt: 0.85,
    caseEnv: 1.12,
    usbRough: 0.72,
    usbMetal: 0.80,
    usbAniso: 0.45,
    usbNormScale: 0.30,
  },
  pink: {
    id: 'pink',
    glossLin: [0.308, 0.246, 0.248],
    glossRough: 0.084,
    glossSpec: 0.48,
    glossClearcoat: 0.94,
    glossClearcoatRough: 0.068,
    glossEnv: 1.14,
    satinLin: [0.478, 0.386, 0.388],
    satinRough: 0.78,
    satinSpec: 0.04,
    satinSheen: 0.24,
    satinSheenHex: '#d4c6c6',
    satinSheenRough: 0.88,
    satinGrainStrength: 0.15,
    ridgeLin: [0.178, 0.140, 0.142],
    ridgeRough: 0.48,
    seamLin: [0.180, 0.142, 0.144],
    nozzleLin: [0.255, 0.205, 0.208],
    nozzleRough: 0.45,
    nubHoleLin: [0.065, 0.052, 0.052],
    aoMin: 0.66,
    grilleLin: [0.680, 0.440, 0.350], // rose-bronze
    grilleEnv: 1.85,
    sonyLin: [0.515, 0.360, 0.250],
    sonyMetal: 0.30,
    sonyRough: 0.64,
    badgeBgR: '#a55236',
    badgeFgR: '#ccc2c3',
    badgeBgL: '#9a8e90',
    badgeFgL: '#ece6e6',
    tipLin: [0.195, 0.164, 0.164],
    tipSheen: 0.72,
    tipSheenHex: '#cababa',
    tipSheenRough: 0.85,
    tipNormalScale: 0.70,
    tipEnv: 0.46,
    waxTintHex: '#aba8b2',
    waxEmissive: 0.65,
    pinLin: [0.80, 0.60, 0.28],
    wellLin: [0.110, 0.086, 0.088],
    sensorLin: [0.022, 0.024, 0.028],
    caseShellLin: [0.380, 0.310, 0.314], // dusty muted mauve-taupe Smoky Pink
    caseInnerLin: [0.302, 0.248, 0.251],
    caseLogoLin: [0.37, 0.215, 0.145],
    caseLogoEm: [0.008, 0.004, 0.003],
    caseLedLin: [0.220, 0.200, 0.200],
    usbBezelLin: [0.27, 0.20, 0.20],
    caseRoughMin: 0.78,
    caseRoughMax: 0.87,
    caseRough: 0.81,
    caseSpec: 0.09,
    caseSheen: 0.14,
    caseSheenHex: '#d4c0c0',
    caseNormalScale: 0.13,
    caseInnerNormalScale: 0.10,
    speckleAmt: 0.24,
    caseEnv: 1.14,
    usbRough: 0.72,
    usbMetal: 0.78,
    usbAniso: 0.45,
    usbNormScale: 0.30,
  },
};

export const XM5_V2_LIGHTING = {
  black: { exposure: 1.18, rearFill: 2.38, lowBounce: 2.12, key: 2.35, fill: 2.12, rim: 1.32, env: 1.36 },
  silver: { exposure: 0.99, rearFill: 2.02, lowBounce: 1.78, key: 1.48, fill: 1.88, rim: 1.02, env: 1.12 },
  pink: { exposure: 1.00, rearFill: 2.02, lowBounce: 1.78, key: 1.52, fill: 1.90, rim: 1.04, env: 1.14 },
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
      const mByte = Math.round(clamp01(0.99 - pore1 * 0.08 - pore2 * 0.045 + (fuzz - 0.5) * 0.03) * 255);
      const rByte = Math.round(clamp01(0.935 + (1.0 - hVal) * 0.05 + pore1 * 0.025) * 255);
      const idx = (py * size + px) * 4;
      mapData[idx] = mapData[idx + 1] = mapData[idx + 2] = mByte;
      mapData[idx + 3] = 255;
      roughData[idx] = roughData[idx + 1] = roughData[idx + 2] = rByte;
      roughData[idx + 3] = 255;
    }
  }
  const normData = buildSobelNormalData(heightField, size, size, 1.9, true);
  return {
    map: makeTex(THREE, size, size, (d) => d.set(mapData), true, THREE.RepeatWrapping, 4),
    normalMap: makeTex(THREE, size, size, (d) => d.set(normData), false, THREE.RepeatWrapping, 4),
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

function buildBrushedMetalMaps(THREE, w, h, seed = 151) {
  const height = new Float32Array(w * h);
  const roughData = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const lineBase = periodicHash2D(y, 0, h, seed);
      const lineFine = periodicValueNoise(v, u, 160, 5, seed + 5);
      const lineMed = periodicValueNoise(v, u, 80, 3, seed + 13);
      const s = 0.44 * lineBase + 0.34 * lineFine + 0.22 * lineMed;
      height[y * w + x] = s;
      const rByte = Math.round((0.46 + (1.0 - s) * 0.12) * 255);
      const i = (y * w + x) * 4;
      roughData[i] = roughData[i + 1] = roughData[i + 2] = rByte;
      roughData[i + 3] = 255;
    }
  }
  const normData = buildSobelNormalData(height, w, h, 1.55, true);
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
  const usbBrush = buildBrushedMetalMaps(THREE, 512, 256, 151);
  ownTextures.push(usbBrush.normalMap, usbBrush.roughnessMap);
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
    uAoMin: { value: t0.aoMin },
  };
  const MAT_Bud_Shell = chainShader(
    new THREE.MeshPhysicalMaterial({
      name: 'MAT_Bud_Shell', color: 0xffffff, roughness: t0.glossRough, metalness: 0, ior: 1.52,
      specularIntensity: t0.glossSpec, clearcoat: t0.glossClearcoat, clearcoatRoughness: t0.glossClearcoatRough,
      sheen: 1.0, sheenColor: new THREE.Color(t0.satinSheenHex), sheenRoughness: t0.satinSheenRough,
      envMapIntensity: t0.glossEnv, vertexColors: false, side: THREE.FrontSide,
    }),
    'xm5-v2-dual-shell',
    shellU,
    (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aOcc;\nvarying float vXm5Occ;\nvarying vec3 vXm5Pos;\nvarying vec3 vXm5N;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvXm5Occ = clamp(1.0 - aOcc, 0.0, 1.0);\nvXm5Pos = position;\nvXm5N = normal;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
uniform sampler2D uMask;
uniform vec3 uGloss, uSatin, uRidge, uSatinSheenCol;
uniform float uGlossRough, uSatinRough, uRidgeRough, uGlossSpec, uSatinSpec, uGlossCC, uGlossCCRough, uSatinSheen, uGrainStrength, uAoMin;
varying float vXm5Occ;
varying vec3 vXm5Pos, vXm5N;
float xm5Face, xm5Hair, xm5StepH, xm5Rough, xm5Spec, xm5CC, xm5CCRough, xm5Sheen;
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
xm5StepH = clamp(max(m4 * m5 * outerHemi, max(ridgeSlope * 0.48, ridgeRim * 0.88)), 0.0, 1.0);
xm5Hair = clamp(0.42 * max(m4 * m5 * outerHemi, ridgeSlope * 0.72) + 0.56 * ridgeRim, 0.0, 0.88);
float gC = xm5Noise3(vXm5Pos * 140.0), gF = xm5Noise3(vXm5Pos * 310.0 + 4.7);
float satinGrain = 1.0 + ((gC * 0.55 + gF * 0.45) - 0.5) * mix(0.010, 0.028, clamp(uGrainStrength * 6.5, 0.0, 1.0));
float glossMicro = 1.0 + (xm5Noise3(vXm5Pos * 28.0 + 1.9) - 0.5) * 0.006;
float aoFac = mix(uAoMin, 1.0, smoothstep(0.18, 0.96, vXm5Occ));
float nozPocketAo = mix(0.62, 1.0, smoothstep(0.32, 0.76, length(vXm5Pos - vec3(-0.26, -0.37, -0.43))));
float creaseAo = mix(1.0, maskSample.b, 0.55 * max(m5, m6) * outerHemi);
diffuseColor.rgb = mix(mix(uGloss * glossMicro, uSatin * satinGrain, xm5Face), uRidge, xm5Hair) * aoFac * nozPocketAo * creaseAo;
xm5Rough = mix(mix(clamp(uGlossRough + (gC - 0.5) * 0.012, 0.032, 0.11), clamp(uSatinRough + (gF - 0.5) * 0.06, 0.64, 0.80), xm5Face), uRidgeRough, xm5Hair);
xm5Spec = mix(mix(uGlossSpec, uSatinSpec, xm5Face), uSatinSpec * 0.85, xm5Hair);
xm5CC = uGlossCC * (1.0 - smoothstep(0.0, 0.20, max(xm5Face, xm5Hair)));
xm5CCRough = uGlossCCRough + (gC - 0.5) * 0.008;
xm5Sheen = mix(mix(0.0, uSatinSheen, xm5Face), 0.0, xm5Hair);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = xm5Rough;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = 0.0;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
normal = xm5BumpNormal(-vViewPosition, normal, xm5StepH, 0.028);
{
  float fp = length(dFdx(-vViewPosition)) + length(dFdy(-vViewPosition));
  float fade = (1.0 - smoothstep(0.18, 0.85, fp)) * xm5Face * (1.0 - xm5Hair);
  if (fade > 0.01) {
    float gh = 0.55 * xm5Noise3(vXm5Pos * 95.0) + 0.45 * xm5Noise3(vXm5Pos * 210.0 + 7.1);
    normal = xm5BumpNormal(-vViewPosition, normal, gh, uGrainStrength * fade * 0.022);
  }
}`)
        .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\nclearcoatNormal = normal;')
        .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
material.clearcoat = xm5CC;
material.clearcoatRoughness = clamp(xm5CCRough, 0.03, 1.0);
#endif
material.specularColor = vec3(xm5Spec * 0.055);
material.specularF90 = mix(1.0, 0.25, smoothstep(0.0, 0.30, max(xm5Face, xm5Hair)));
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
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughnessMap: grilleTex.roughnessMap,
    alphaMap: grilleTex.alphaMap,
    alphaTest: 0.45,
    roughness: 1.0,
    metalness: 0.88,
    specularIntensity: 0.78,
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
roughnessFactor = clamp(mix(0.935, 0.995, fr), 0.935, 0.995);`)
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
      uUnitToMm: { value: 10.0 },
    };
    return chainShader(
      new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, roughness: inner ? 0.82 : t0.caseRough, metalness: 0.0, ior: 1.48,
        specularIntensity: inner ? Math.max(0.05, t0.caseSpec - 0.02) : t0.caseSpec,
        sheen: inner ? t0.caseSheen * 0.65 : t0.caseSheen, sheenRoughness: 0.90,
        sheenColor: new THREE.Color(t0.caseSheenHex), clearcoat: 0.0,
        envMapIntensity: inner ? t0.caseEnv * 0.78 : t0.caseEnv, side: THREE.DoubleSide,
      }),
      key,
      u,
      (shader) => {
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float uUnitToMm;\nvarying vec3 vXm5CaseMm, vXm5CaseN;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvXm5CaseMm = position * uUnitToMm;\nvXm5CaseN = normal;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>
uniform vec3 uCaseCol;
uniform sampler2D uSpeckleTex;
uniform float uSpeckleAmt, uGrainNormalStrength, uRoughMin, uRoughMax;
varying vec3 vXm5CaseMm, vXm5CaseN;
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
float mgAmp = mix(0.009, 0.030, clamp(uSpeckleAmt * 2.5, 0.0, 1.0));
float mg = 1.0 + ((xm5CNoise(vXm5CaseMm * 12.0) * 0.56 + xm5CNoise(vXm5CaseMm * 28.0 + 4.7) * 0.44) - 0.5) * mgAmp;
vec3 sp = mix(vec3(1.0), xm5CTri(uSpeckleTex, vXm5CaseMm, vXm5CaseN), uSpeckleAmt);
diffuseColor.rgb = uCaseCol * mg * sp;`)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(uRoughMin, uRoughMax, xm5CNoise(vXm5CaseMm * 18.0 + 9.3));')
          .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  vec3 dPx = dFdx(-vViewPosition), dPy = dFdy(-vViewPosition);
  float fade = 1.0 - smoothstep(0.10, 0.42, length(dPx) + length(dPy));
  if (fade > 0.01) {
    float gh = 0.55 * xm5CNoise(vXm5CaseMm * 14.0) + 0.45 * xm5CNoise(vXm5CaseMm * 30.0 + 3.1);
    vec3 vR1 = cross(dPy, normal), vR2 = cross(normal, dPx);
    float fDet = dot(dPx, vR1);
    if (abs(fDet) > 1e-10) normal = normalize(abs(fDet) * normal - (uGrainNormalStrength * fade * 0.13) * sign(fDet) * (dFdx(gh) * vR1 + dFdy(gh) * vR2));
  }
}`);
      },
    );
  }

  // 6. AR-coated Fresnel obsidian IR wear sensor glass
  const sensorU = { uSensorCol: { value: new THREE.Color().setRGB(...t0.sensorLin) } };
  const MAT_Bud_Sensor = chainShader(
    new THREE.MeshPhysicalMaterial({
      name: 'MAT_Bud_Sensor', color: 0xffffff, roughness: 0.12, metalness: 0.0, ior: 1.52,
      specularIntensity: 0.36, clearcoat: 0.92, clearcoatRoughness: 0.06, envMapIntensity: 1.95,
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
      clearcoat: 0.0, envMapIntensity: 1.05, vertexColors: false,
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
    MAT_Bud_Contact: plain(new THREE.MeshPhysicalMaterial({ name: 'MAT_Bud_Contact', color: new THREE.Color().setRGB(...t0.pinLin), metalness: 0.80, roughness: 0.26, specularIntensity: 0.78, envMapIntensity: 0.82 }), 'xm5-v2-pin'),
    MAT_Bud_Dimple: plain(new THREE.MeshStandardMaterial({ name: 'MAT_Bud_Dimple', color: new THREE.Color().setRGB(...t0.nubHoleLin), roughness: 0.65 }), 'xm5-v2-plain'),
    MAT_Bud_Logo: plain(new THREE.MeshPhysicalMaterial({ name: 'MAT_Bud_Logo', color: new THREE.Color().setRGB(...t0.sonyLin), roughness: t0.sonyRough, metalness: t0.sonyMetal, envMapIntensity: 0.40 }), 'xm5-v2-logo'),
    MAT_Bud_Nozzle,
    MAT_Bud_Seam: plain(new THREE.MeshStandardMaterial({ name: 'MAT_Bud_Seam', color: new THREE.Color().setRGB(...t0.seamLin), roughness: 0.52 }), 'xm5-v2-plain'),
    MAT_Bud_Sensor,
    MAT_Bud_Socket: plain(new THREE.MeshStandardMaterial({ name: 'MAT_Bud_Socket', color: new THREE.Color().setRGB(...t0.wellLin), roughness: 0.72 }), 'xm5-v2-plain'),
    MAT_Case_Shell: makeCaseTriplanar('MAT_Case_Shell', 'xm5-v2-case-shell', t0.caseShellLin, speckleMaps.black.outer, false),
    MAT_Case_Inner: makeCaseTriplanar('MAT_Case_Inner', 'xm5-v2-case-inner', t0.caseInnerLin, speckleMaps.black.inner, true),
    MAT_Case_LED: plain(new THREE.MeshPhysicalMaterial({ name: 'MAT_Case_LED', color: new THREE.Color().setRGB(...t0.caseLedLin), roughness: 0.34, clearcoat: 0.28, clearcoatRoughness: 0.22, envMapIntensity: 0.14 }), 'xm5-v2-led'),
    MAT_Case_Logo: plain(new THREE.MeshPhysicalMaterial({ name: 'MAT_Case_Logo', color: new THREE.Color().setRGB(...t0.caseLogoLin), emissive: new THREE.Color().setRGB(...t0.caseLogoEm), emissiveIntensity: 1.0, roughness: 0.48, metalness: 0.44, specularIntensity: 0.16, envMapIntensity: 0.32, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }), 'xm5-v2-case-logo'),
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
    MATERIALS.MAT_Bud_Shell.envMapIntensity = t.glossEnv;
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
