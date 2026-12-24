import * as THREE from '../lib/three.module.min.js';
import {
  buildSobelNormalData,
  createBrushedMetalTextures,
  createSoftTouchShellTextures,
} from './textures.js';

/**
 * Calibrated V2 5/5 PBR finish presets for Sony WH-1000XM4 (headphones + zippered carry case)
 * across all 4 SunDesign.kt colorways:
 * - Black (neutral carbon charcoal matte + copper-rose-gold mic bezel & SONY foil)
 * - Platinum Silver (warm sand-stone greige matte + brushed champagne-gold accents)
 * - Midnight Blue (deep Sony navy matte + pale brushed champagne-gold accents)
 * - Silent White (authentic matte alabaster off-white + pearl-stone pads + champagne-gold accents)
 */

export const COLORWAY_PRESETS = {
  black: {
    label: 'Matte Black',
    shellHex: 0x202225,
    touchFaceHex: 0x232528,
    leatherHex: 0x1d1f21,
    leatherSheenHex: 0x141619,
    sliderHex: 0x202225,
    hingeCutHex: 0xc89a5c,
    metalTrimHex: 0x9a7849,
    brandingAccentHex: '#c98e5c',
    brandingEmissiveHex: 0x000000,
    brandingEmissiveIntensity: 0.0,
    rimLabelHex: '#8c8f96',
    nfcHex: '#3f4145',
    micGrilleHex: 0x8f6538,
    scrimTintHex: 0x1c1e22,
    buttonHex: 0x202226,
    seamHex: 0x16181b,
    fabricBaseHex: '#1b1d20',
    fabricThreadHex: '#292b2e',
    fabricCreviceHex: '#121315',
    feltBaseHex: '#181a1c',
    feltFiberHex: '#24262a',
    dividerHex: '#17191b',
    seamLipHex: 0x15171a,
    zipperTapeHex: 0x121417,
    zipperTrimHex: 0xd8b878,
    zipperTeethHex: 0x1c1e21,
    cableHex: 0x141618,
  },
  silver: {
    label: 'Platinum Silver',
    shellHex: 0xd4cbbd,
    touchFaceHex: 0xd5ccc0,
    leatherHex: 0xc5bba8,
    leatherSheenHex: 0x8d8578,
    sliderHex: 0xcfc6b7,
    hingeCutHex: 0xcfa14b,
    metalTrimHex: 0xc99c4a,
    brandingAccentHex: '#b59d76',
    brandingEmissiveHex: 0x000000,
    brandingEmissiveIntensity: 0.0,
    rimLabelHex: '#625c54',
    nfcHex: '#8f877d',
    micGrilleHex: 0x544e46,
    scrimTintHex: 0x8c847a,
    buttonHex: 0xbcb3a8,
    seamHex: 0x9b9284,
    fabricBaseHex: '#7d7872',
    fabricThreadHex: '#928c85',
    fabricCreviceHex: '#595550',
    feltBaseHex: '#6c6863',
    feltFiberHex: '#807b75',
    dividerHex: '#635f5a',
    seamLipHex: 0x6f6a64,
    zipperTapeHex: 0x67625c,
    zipperTrimHex: 0xcfb47f,
    zipperTeethHex: 0x615c56,
    cableHex: 0x1d1d1f,
  },
  blue: {
    label: 'Midnight Blue',
    shellHex: 0x1e2d43,
    touchFaceHex: 0x1f2f45,
    leatherHex: 0x172335,
    leatherSheenHex: 0x141c2a,
    sliderHex: 0x233349,
    hingeCutHex: 0xba9056,
    metalTrimHex: 0x9a7849,
    brandingAccentHex: '#cbb482',
    brandingEmissiveHex: 0x000000,
    brandingEmissiveIntensity: 0.0,
    rimLabelHex: '#8496b2',
    nfcHex: '#4b5a73',
    micGrilleHex: 0x121824,
    scrimTintHex: 0x162030,
    buttonHex: 0x243045,
    seamHex: 0x0d1520,
    fabricBaseHex: '#252a33',
    fabricThreadHex: '#333943',
    fabricCreviceHex: '#171b21',
    feltBaseHex: '#222730',
    feltFiberHex: '#313742',
    dividerHex: '#1f2329',
    seamLipHex: 0x1a1f28,
    zipperTapeHex: 0x181d25,
    zipperTrimHex: 0xd8c496,
    zipperTeethHex: 0x212733,
    cableHex: 0x1d1d1f,
  },
  white: {
    label: 'Silent White',
    shellHex: 0xe6e3dc,
    touchFaceHex: 0xe7e4dd,
    leatherHex: 0xd6d2c9,
    leatherSheenHex: 0x9b978f,
    sliderHex: 0xdedad2,
    hingeCutHex: 0xcfb277,
    metalTrimHex: 0xc9ab6f,
    brandingAccentHex: '#c8a86b',
    brandingEmissiveHex: 0x000000,
    brandingEmissiveIntensity: 0.0,
    rimLabelHex: '#5c5852',
    nfcHex: '#8d8880',
    micGrilleHex: 0x625e57,
    scrimTintHex: 0xa6a198,
    buttonHex: 0xd6d2ca,
    seamHex: 0xb0aba1,
    fabricBaseHex: '#d8d5ce',
    fabricThreadHex: '#eceae4',
    fabricCreviceHex: '#b4b0a8',
    feltBaseHex: '#c9c5bd',
    feltFiberHex: '#dedad2',
    dividerHex: '#bfbbb3',
    seamLipHex: 0xb8b4ac,
    zipperTapeHex: 0xb5b1a8,
    zipperTrimHex: 0xd6ba7d,
    zipperTeethHex: 0xa8a49c,
    cableHex: 0xcbc8c1,
  },
};

export const HP_FINISHES = {
  black: {
    shellLin: [0.014, 0.015, 0.017],
    touchLin: [0.016, 0.017, 0.019],
    leatherLin: [0.012, 0.013, 0.015],
    leatherSheen: '#141619',
    sliderLin: [0.015, 0.016, 0.018],
    scrimLin: [0.010, 0.011, 0.012],
    scrimSheen: '#0c0d0f',
    seamLin: [0.010, 0.011, 0.012],
    foilLin: [0.62, 0.36, 0.16],
    micGrilleLin: [0.36, 0.23, 0.11],
    buttonLin: [0.015, 0.016, 0.018],
    jackRingLin: [0.085, 0.088, 0.096],
    usbBezelLin: [0.46, 0.47, 0.50],
    pinholeLin: [0.008, 0.008, 0.009],
    irBezelLin: [0.010, 0.011, 0.013],
    irDieLin: [0.012, 0.011, 0.010],
    sideVentCollarHex: '#1c1e22',
    nfcHex: '#55585e',
    templeLabelHex: '#8a8d94',
    rimLabelHex: '#c8cbd2',
    envMult: 1.22,
    micRough: 0.28,
    micMetal: 0.88,
    micEnv: 1.10,
  },
  silver: {
    shellLin: [0.535, 0.486, 0.430],
    touchLin: [0.542, 0.493, 0.437],
    leatherLin: [0.418, 0.378, 0.338],
    leatherSheen: '#8d8578',
    sliderLin: [0.505, 0.456, 0.402],
    scrimLin: [0.340, 0.310, 0.275],
    scrimSheen: '#6f675c',
    seamLin: [0.175, 0.156, 0.138],
    foilLin: [0.70, 0.56, 0.34],
    micGrilleLin: [0.130, 0.120, 0.105],
    buttonLin: [0.47, 0.43, 0.382],
    jackRingLin: [0.30, 0.275, 0.245],
    usbBezelLin: [0.62, 0.60, 0.56],
    pinholeLin: [0.15, 0.135, 0.120],
    irBezelLin: [0.042, 0.038, 0.035],
    irDieLin: [0.026, 0.024, 0.022],
    sideVentCollarHex: '#888177',
    nfcHex: '#847c72',
    templeLabelHex: '#635c54',
    rimLabelHex: '#554e47',
    envMult: 0.94,
    micRough: 0.27,
    micMetal: 0.84,
    micEnv: 1.05,
  },
  blue: {
    shellLin: [0.029, 0.036, 0.052],
    touchLin: [0.030, 0.037, 0.054],
    leatherLin: [0.017, 0.022, 0.033],
    leatherSheen: '#141c2a',
    sliderLin: [0.027, 0.034, 0.049],
    scrimLin: [0.006, 0.008, 0.013],
    scrimSheen: '#101620',
    seamLin: [0.004, 0.006, 0.010],
    foilLin: [0.64, 0.50, 0.26],
    micGrilleLin: [0.016, 0.022, 0.032],
    buttonLin: [0.026, 0.032, 0.046],
    jackRingLin: [0.068, 0.078, 0.098],
    usbBezelLin: [0.44, 0.46, 0.50],
    pinholeLin: [0.005, 0.007, 0.012],
    irBezelLin: [0.0045, 0.006, 0.010],
    irDieLin: [0.020, 0.021, 0.024],
    sideVentCollarHex: '#101724',
    nfcHex: '#607089',
    templeLabelHex: '#8899b2',
    rimLabelHex: '#a4b5ce',
    envMult: 0.98,
    micRough: 0.28,
    micMetal: 0.88,
    micEnv: 1.0,
  },
  white: {
    shellLin: [0.680, 0.675, 0.655],
    touchLin: [0.690, 0.685, 0.665],
    leatherLin: [0.585, 0.578, 0.558],
    leatherSheen: '#9b978f',
    sliderLin: [0.660, 0.652, 0.635],
    scrimLin: [0.460, 0.450, 0.430],
    scrimSheen: '#7e7a73',
    seamLin: [0.300, 0.292, 0.278],
    foilLin: [0.62, 0.51, 0.31],
    micGrilleLin: [0.140, 0.135, 0.125],
    buttonLin: [0.620, 0.612, 0.592],
    jackRingLin: [0.480, 0.465, 0.440],
    usbBezelLin: [0.680, 0.680, 0.690],
    pinholeLin: [0.220, 0.210, 0.200],
    irBezelLin: [0.055, 0.052, 0.050],
    irDieLin: [0.028, 0.026, 0.024],
    sideVentCollarHex: '#b8b3aa',
    nfcHex: '#8d8880',
    templeLabelHex: '#68635c',
    rimLabelHex: '#5c5852',
    envMult: 0.90,
    micRough: 0.27,
    micMetal: 0.84,
    micEnv: 1.0,
  },
};

export const FINISHES = {
  black: {
    id: 'black',
    label: 'Matte Black',
    exposure: 1.05,
    envIntensity: 1.0,
    caseFabricTintLin: [0.89, 0.89, 0.916],
    caseFabricRoughness: 0.85,
    caseFabricNormalScale: 0.28,
    caseFabricSheen: 0.0,
    caseFabricSheenRoughness: 0.72,
    caseFabricSheenHex: '#141518',
    caseFabricSpecular: 0.20,
    caseFeltTintLin: [0.75, 0.75, 0.76],
    caseFeltNormalScale: 0.28,
    caseFeltSheen: 0.0,
    caseFeltSheenHex: '#141518',
    casePipingTintLin: [0.79, 0.79, 0.80],
    caseZipperTapeLin: [0.012, 0.012, 0.014],
    caseZipperTeethTintLin: [0.030, 0.030, 0.032],
    caseZipperTeethSpecular: 0.06,
    caseZipperTeethMetalness: 0.04,
    caseZipperTeethRoughness: 0.82,
    caseZipperTeethEnvMult: 0.52,
    caseZipperTrimLin: [0.6445, 0.4564, 0.2016],
    caseZipperTrimRoughness: 0.19,
    caseZipperTrimMetalness: 0.94,
    caseZipperLogoLin: [0.16, 0.10, 0.03],
    caseCableLin: [0.024, 0.024, 0.026],
    caseAdapterLin: [0.022, 0.022, 0.024],
  },
  silver: {
    id: 'silver',
    label: 'Platinum Silver',
    exposure: 1.00,
    envIntensity: 1.00,
    caseFabricTintLin: [0.92, 0.92, 0.94],
    caseFabricRoughness: 0.85,
    caseFabricNormalScale: 0.28,
    caseFabricSheen: 0.08,
    caseFabricSheenRoughness: 0.72,
    caseFabricSheenHex: '#5c5955',
    caseFabricSpecular: 0.20,
    caseFeltTintLin: [0.88, 0.88, 0.91],
    caseFeltNormalScale: 0.28,
    caseFeltSheen: 0.08,
    caseFeltSheenHex: '#45433f',
    casePipingTintLin: [0.82, 0.81, 0.79],
    caseZipperTapeLin: [0.15, 0.14, 0.13],
    caseZipperTeethTintLin: [0.24, 0.21, 0.18],
    caseZipperTeethSpecular: 0.14,
    caseZipperTeethMetalness: 0.08,
    caseZipperTeethRoughness: 0.68,
    caseZipperTeethEnvMult: 0.72,
    caseZipperTrimLin: [0.6240, 0.4564, 0.2122],
    caseZipperTrimRoughness: 0.19,
    caseZipperTrimMetalness: 0.94,
    caseZipperLogoLin: [0.21, 0.15, 0.07],
    caseCableLin: [0.017, 0.018, 0.020],
    caseAdapterLin: [0.014, 0.015, 0.017],
  },
  blue: {
    id: 'blue',
    label: 'Midnight Blue',
    exposure: 1.08,
    envIntensity: 0.95,
    caseFabricTintLin: [0.85, 0.85, 0.835],
    caseFabricRoughness: 0.85,
    caseFabricNormalScale: 0.28,
    caseFabricSheen: 0.08,
    caseFabricSheenRoughness: 0.72,
    caseFabricSheenHex: '#141a21',
    caseFabricSpecular: 0.20,
    caseFeltTintLin: [0.84, 0.84, 0.825],
    caseFeltNormalScale: 0.28,
    caseFeltSheen: 0.08,
    caseFeltSheenHex: '#131922',
    casePipingTintLin: [0.76, 0.77, 0.79],
    caseZipperTapeLin: [0.012, 0.016, 0.024],
    caseZipperTeethTintLin: [0.036, 0.044, 0.068],
    caseZipperTeethSpecular: 0.10,
    caseZipperTeethMetalness: 0.06,
    caseZipperTeethRoughness: 0.74,
    caseZipperTeethEnvMult: 0.62,
    caseZipperTrimLin: [0.6867, 0.5520, 0.3050],
    caseZipperTrimRoughness: 0.19,
    caseZipperTrimMetalness: 0.94,
    caseZipperLogoLin: [0.23, 0.18, 0.09],
    caseCableLin: [0.017, 0.018, 0.020],
    caseAdapterLin: [0.014, 0.015, 0.017],
  },
  white: {
    id: 'white',
    label: 'Silent White',
    exposure: 0.97,
    envIntensity: 0.95,
    caseFabricTintLin: [0.95, 0.95, 0.96],
    caseFabricRoughness: 0.85,
    caseFabricNormalScale: 0.28,
    caseFabricSheen: 0.08,
    caseFabricSheenRoughness: 0.72,
    caseFabricSheenHex: '#6b6964',
    caseFabricSpecular: 0.20,
    caseFeltTintLin: [0.92, 0.92, 0.93],
    caseFeltNormalScale: 0.28,
    caseFeltSheen: 0.08,
    caseFeltSheenHex: '#4f4d49',
    casePipingTintLin: [0.90, 0.90, 0.91],
    caseZipperTapeLin: [0.44, 0.43, 0.40],
    caseZipperTeethTintLin: [0.52, 0.50, 0.47],
    caseZipperTeethSpecular: 0.14,
    caseZipperTeethMetalness: 0.08,
    caseZipperTeethRoughness: 0.68,
    caseZipperTeethEnvMult: 0.52,
    caseZipperTrimLin: [0.68, 0.56, 0.33],
    caseZipperTrimRoughness: 0.19,
    caseZipperTrimMetalness: 0.94,
    caseZipperLogoLin: [0.22, 0.17, 0.08],
    caseCableLin: [0.62, 0.61, 0.59],
    caseAdapterLin: [0.56, 0.55, 0.53],
  },
};

export function resolveColorwayKey(colorwayName) {
  const k = String(colorwayName || 'black').trim().toLowerCase().replace(/[\s_-]+/g, '');
  if (k === 'midnightblue' || k === 'blue' || k === 'navy') return 'blue';
  if (k === 'platinumsilver' || k === 'silver' || k === 'greige') return 'silver';
  if (k === 'silentwhite' || k === 'white' || k === 'pearl') return 'white';
  if (k === 'matteblack' || k === 'black') return 'black';
  return k in FINISHES ? k : 'black';
}

function getFinish(finishId) {
  return FINISHES[resolveColorwayKey(finishId)];
}

function setLin(color, rgb) {
  if (!color || !rgb) return;
  color.setRGB(rgb[0], rgb[1], rgb[2], THREE.LinearSRGBColorSpace);
}

function periodicHash(ix, iy, period, seed = 0) {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function periodicValueNoise(u, v, periodX, periodY, seed = 0) {
  const fx = u * periodX;
  const fy = v * periodY;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const hx0 = ((x0 % periodX) + periodX) % periodX;
  const hx1 = (((x0 + 1) % periodX) + periodX) % periodX;
  const hy0 = ((y0 % periodY) + periodY) % periodY;
  const hy1 = (((y0 + 1) % periodY) + periodY) % periodY;
  const a00 = periodicHash(hx0, hy0, 65521, seed);
  const a10 = periodicHash(hx1, hy0, 65521, seed);
  const a01 = periodicHash(hx0, hy1, 65521, seed);
  const a11 = periodicHash(hx1, hy1, 65521, seed);
  const nx0 = a00 + (a10 - a00) * sx;
  const nx1 = a01 + (a11 - a01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function makeCanvasOrDataTex(w, h, fillFn, colorSpace) {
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
  tex.colorSpace = colorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function wrapRepeat(tex, rx, ry, aniso) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = aniso;
  tex.needsUpdate = true;
  return tex;
}

function hexToRgbTuple(hexStr) {
  const clean = hexStr.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function buildWovenCanvasMaps(size = 512) {
  const height = new Float32Array(size * size);
  const aoField = new Float32Array(size * size);
  const roughData = new Uint8Array(size * size * 4);
  const bumpData = new Uint8Array(size * size * 4);
  const threadMask = new Float32Array(size * size);

  const cells = 40;
  const cellPx = size / cells;

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    const gy = v * cells;
    const cy = Math.floor(gy);
    const fy = gy - cy;

    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const gx = u * cells;
      const cx = Math.floor(gx);
      const fx = gx - cx;

      const bx = Math.floor(cx / 2);
      const by = Math.floor(cy / 2);
      const warpOnTop = ((bx + by) & 1) === 0;
      const subIdx = warpOnTop ? (cy & 1) : (cx & 1);
      const fiberOffset = subIdx === 0 ? 0.015 : -0.015;

      const along = warpOnTop ? fy : fx;
      const across = warpOnTop ? fx : fy;
      const crownAcross = Math.sin(Math.max(0, Math.min(1, across)) * Math.PI);
      const archAlong = Math.sin(Math.max(0, Math.min(1, along * 0.86 + 0.07)) * Math.PI);
      const twist = 0.5 + 0.5 * Math.sin((along * 4.0 + across * 4.0) * Math.PI * 2);
      const yarnTone = periodicHash(warpOnTop ? cx : cy, warpOnTop ? Math.floor(cy / 2) : Math.floor(cx / 2), cells, warpOnTop ? 311 : 419);

      const slub = periodicValueNoise(u, v, 24, 24, 503);
      const microLint = periodicHash(x, y, size, 613);

      const yarnHeight = Math.pow(crownAcross, 0.58) * (0.52 + 0.48 * archAlong);
      const h = Math.max(0, Math.min(1,
        0.14
        + yarnHeight * 0.66
        + (twist - 0.5) * 0.045
        + (yarnTone - 0.5) * 0.05
        + (slub - 0.5) * 0.05
        + (microLint - 0.5) * 0.04
        + fiberOffset,
      ));
      const idx = y * size + x;
      height[idx] = h;
      threadMask[idx] = Math.max(0, Math.min(1, (warpOnTop ? 0.56 : 0.44) + (yarnTone - 0.5) * 0.24 + (twist - 0.5) * 0.05));
      aoField[idx] = 0.58 + 0.42 * Math.pow(yarnHeight, 0.7);

      const byteIdx = idx * 4;
      const bByte = Math.max(0, Math.min(255, Math.round(h * 255)));
      bumpData[byteIdx] = bumpData[byteIdx + 1] = bumpData[byteIdx + 2] = bByte;
      bumpData[byteIdx + 3] = 255;

      // Thread crowns slightly smoother [0.73] to catch subtle fabric sheen; valleys matte [0.88]
      const rVal = 0.85 - yarnHeight * 0.12 + (1.0 - twist) * 0.03;
      const rByte = Math.max(0, Math.min(255, Math.round(Math.min(0.99, rVal) * 255)));
      roughData[byteIdx] = roughData[byteIdx + 1] = roughData[byteIdx + 2] = rByte;
      roughData[byteIdx + 3] = 255;
    }
  }

  // Balanced Sobel normal strength preventing crown moiré at hero & macro distances
  const normalData = buildSobelNormalData(height, size, size, 2.55 * (cellPx / 16), true);

  function buildColorData(baseHex, threadHex, creviceHex, seedBias) {
    const base = hexToRgbTuple(baseHex);
    const thread = hexToRgbTuple(threadHex);
    const crevice = hexToRgbTuple(creviceHex);
    const out = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y += 1) {
      const v = y / size;
      for (let x = 0; x < size; x += 1) {
        const u = x / size;
        const idx = y * size + x;
        const ao = aoField[idx];
        const t = threadMask[idx];
        const heather = (periodicValueNoise(u, v, 32, 32, 701 + seedBias) - 0.5) * 8;
        const rBase = base[0] * (1 - t) + thread[0] * t;
        const gBase = base[1] * (1 - t) + thread[1] * t;
        const bBase = base[2] * (1 - t) + thread[2] * t;
        const i = idx * 4;
        out[i] = Math.max(0, Math.min(255, Math.round(crevice[0] + (rBase - crevice[0]) * ao + heather)));
        out[i + 1] = Math.max(0, Math.min(255, Math.round(crevice[1] + (gBase - crevice[1]) * ao + heather)));
        out[i + 2] = Math.max(0, Math.min(255, Math.round(crevice[2] + (bBase - crevice[2]) * ao + heather)));
        out[i + 3] = 255;
      }
    }
    return out;
  }

  return {
    normalData,
    roughData,
    bumpData,
    colorBlack: buildColorData(COLORWAY_PRESETS.black.fabricBaseHex, COLORWAY_PRESETS.black.fabricThreadHex, COLORWAY_PRESETS.black.fabricCreviceHex, 0),
    colorSilver: buildColorData(COLORWAY_PRESETS.silver.fabricBaseHex, COLORWAY_PRESETS.silver.fabricThreadHex, COLORWAY_PRESETS.silver.fabricCreviceHex, 17),
    colorBlue: buildColorData(COLORWAY_PRESETS.blue.fabricBaseHex, COLORWAY_PRESETS.blue.fabricThreadHex, COLORWAY_PRESETS.blue.fabricCreviceHex, 37),
    colorWhite: buildColorData(COLORWAY_PRESETS.white.fabricBaseHex, COLORWAY_PRESETS.white.fabricThreadHex, COLORWAY_PRESETS.white.fabricCreviceHex, 59),
  };
}

function buildFeltMaps(size = 512) {
  const height = new Float32Array(size * size);
  const roughData = new Uint8Array(size * size * 4);
  const ribMix = new Float32Array(size * size);

  const ribCount = 64;
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const ribPhase = u * ribCount * Math.PI * 2;
      const ribWave = Math.pow(0.5 + 0.5 * Math.cos(ribPhase), 0.72);
      const cross = 0.5 + 0.5 * Math.sin((v * 160 + (Math.floor(u * ribCount) & 1) * 0.5) * Math.PI * 2);
      const micro = periodicHash(x, y, size, 809);
      const mottle = periodicValueNoise(u, v, 12, 12, 853);
      const h = Math.max(0, Math.min(1, 0.22 + 0.48 * ribWave + 0.10 * cross * ribWave + 0.08 * micro + 0.12 * mottle));
      const idx = y * size + x;
      height[idx] = h;
      ribMix[idx] = 0.30 + 0.52 * ribWave + 0.18 * mottle;

      const rByte = Math.max(0, Math.min(255, Math.round((0.86 + (1.0 - ribWave) * 0.12) * 255)));
      const b = idx * 4;
      roughData[b] = roughData[b + 1] = roughData[b + 2] = rByte;
      roughData[b + 3] = 255;
    }
  }

  const normalData = buildSobelNormalData(height, size, size, 2.2, true);

  function buildRibbedColor(baseHex, fiberHex) {
    const base = hexToRgbTuple(baseHex);
    const fiber = hexToRgbTuple(fiberHex);
    const out = new Uint8Array(size * size * 4);
    for (let i = 0; i < size * size; i += 1) {
      const t = Math.max(0, Math.min(1, ribMix[i]));
      const b = i * 4;
      out[b] = Math.round(base[0] + (fiber[0] - base[0]) * t);
      out[b + 1] = Math.round(base[1] + (fiber[1] - base[1]) * t);
      out[b + 2] = Math.round(base[2] + (fiber[2] - base[2]) * t);
      out[b + 3] = 255;
    }
    return out;
  }

  return {
    normalData,
    roughData,
    colorBlack: buildRibbedColor(COLORWAY_PRESETS.black.feltBaseHex, COLORWAY_PRESETS.black.feltFiberHex),
    colorSilver: buildRibbedColor(COLORWAY_PRESETS.silver.feltBaseHex, COLORWAY_PRESETS.silver.feltFiberHex),
    colorBlue: buildRibbedColor(COLORWAY_PRESETS.blue.feltBaseHex, COLORWAY_PRESETS.blue.feltFiberHex),
    colorWhite: buildRibbedColor(COLORWAY_PRESETS.white.feltBaseHex, COLORWAY_PRESETS.white.feltFiberHex),
  };
}

function buildZipperCoilMaps(w = 512, h = 64) {
  const height = new Float32Array(w * h);
  const colorData = new Uint8Array(w * h * 4);
  const roughData = new Uint8Array(w * h * 4);
  const teethCount = 36;

  for (let y = 0; y < h; y += 1) {
    const v = y / (h - 1);
    const distCenter = Math.abs(v - 0.5) * 2.0;
    for (let x = 0; x < w; x += 1) {
      const u = x / w;
      let val;
      let shade;
      let rough;
      if (distCenter < 0.48) {
        const phase = u * teethCount * Math.PI * 2 + (v < 0.5 ? 0 : Math.PI);
        const coil = Math.pow(0.5 + 0.5 * Math.cos(phase), 0.58);
        const seamCut = distCenter < 0.06 ? 0.10 : 1.0;
        const arch = Math.sin(((distCenter - 0.04) / 0.44) * Math.PI);
        val = (0.14 + 0.86 * coil * Math.max(0.22, arch)) * seamCut;
        shade = 0.28 + 0.72 * val;
        rough = 0.36 + (1.0 - val) * 0.46;
      } else {
        const rib = 0.5 + 0.5 * Math.sin(v * 26 * Math.PI * 2);
        const cross = 0.5 + 0.5 * Math.sin(u * 96 * Math.PI * 2);
        val = 0.16 + 0.06 * rib + 0.04 * cross;
        shade = 0.52 + 0.08 * rib;
        rough = 0.88 + 0.08 * (1 - rib);
      }
      const idx = y * w + x;
      height[idx] = val;
      const b = idx * 4;
      const cByte = Math.max(0, Math.min(255, Math.round(shade * 255)));
      colorData[b] = colorData[b + 1] = colorData[b + 2] = cByte;
      colorData[b + 3] = 255;

      const rByte = Math.max(0, Math.min(255, Math.round(rough * 255)));
      roughData[b] = roughData[b + 1] = roughData[b + 2] = rByte;
      roughData[b + 3] = 255;
    }
  }
  return { normalData: buildSobelNormalData(height, w, h, 4.8, true), colorData, roughData };
}

function buildGrosgrainMaps(w = 512, h = 128) {
  const height = new Float32Array(w * h);
  const roughData = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    const v = y / h;
    for (let x = 0; x < w; x += 1) {
      const u = x / w;
      const rib = 0.5 + 0.5 * Math.sin(u * 64 * Math.PI * 2);
      const warp = 0.5 + 0.5 * Math.sin(v * 16 * Math.PI * 2);
      const hVal = 0.65 * rib + 0.25 * warp + 0.10 * periodicHash(x, y, 512, 499);
      const idx = y * w + x;
      height[idx] = hVal;
      const b = idx * 4;
      const rByte = Math.round((0.76 + (1 - hVal) * 0.18) * 255);
      roughData[b] = roughData[b + 1] = roughData[b + 2] = rByte;
      roughData[b + 3] = 255;
    }
  }
  return { normalData: buildSobelNormalData(height, w, h, 2.2, true), roughData };
}

export function createCaseSurfaceTextures(renderer = null) {
  const maxAniso = renderer?.capabilities?.getMaxAnisotropy
    ? Math.min(8, Math.max(1, renderer.capabilities.getMaxAnisotropy()))
    : 4;

  const shell = createSoftTouchShellTextures(maxAniso);
  const brushed = createBrushedMetalTextures(maxAniso);
  const woven = buildWovenCanvasMaps(512);
  const felt = buildFeltMaps(512);
  const zipper = buildZipperCoilMaps(512, 64);
  const grosgrain = buildGrosgrainMaps(512, 128);

  const wovenFabricNormalMap = wrapRepeat(makeCanvasOrDataTex(512, 512, (d) => d.set(woven.normalData), THREE.NoColorSpace), 1, 1, maxAniso);
  const wovenFabricRoughnessMap = wrapRepeat(makeCanvasOrDataTex(512, 512, (d) => d.set(woven.roughData), THREE.NoColorSpace), 1, 1, maxAniso);
  const wovenFabricBumpMap = wrapRepeat(makeCanvasOrDataTex(512, 512, (d) => d.set(woven.bumpData), THREE.NoColorSpace), 1, 1, maxAniso);
  const wovenFabricColorMaps = {
    black: wrapRepeat(makeCanvasOrDataTex(512, 512, (d) => d.set(woven.colorBlack), THREE.SRGBColorSpace), 1, 1, maxAniso),
    silver: wrapRepeat(makeCanvasOrDataTex(512, 512, (d) => d.set(woven.colorSilver), THREE.SRGBColorSpace), 1, 1, maxAniso),
    blue: wrapRepeat(makeCanvasOrDataTex(512, 512, (d) => d.set(woven.colorBlue), THREE.SRGBColorSpace), 1, 1, maxAniso),
    white: wrapRepeat(makeCanvasOrDataTex(512, 512, (d) => d.set(woven.colorWhite), THREE.SRGBColorSpace), 1, 1, maxAniso),
  };

  const feltNormalMap = wrapRepeat(makeCanvasOrDataTex(512, 512, (d) => d.set(felt.normalData), THREE.NoColorSpace), 1, 1, maxAniso);
  const feltRoughnessMap = wrapRepeat(makeCanvasOrDataTex(512, 512, (d) => d.set(felt.roughData), THREE.NoColorSpace), 1, 1, maxAniso);
  const feltColorMaps = {
    black: wrapRepeat(makeCanvasOrDataTex(512, 512, (d) => d.set(felt.colorBlack), THREE.SRGBColorSpace), 1, 1, maxAniso),
    silver: wrapRepeat(makeCanvasOrDataTex(512, 512, (d) => d.set(felt.colorSilver), THREE.SRGBColorSpace), 1, 1, maxAniso),
    blue: wrapRepeat(makeCanvasOrDataTex(512, 512, (d) => d.set(felt.colorBlue), THREE.SRGBColorSpace), 1, 1, maxAniso),
    white: wrapRepeat(makeCanvasOrDataTex(512, 512, (d) => d.set(felt.colorWhite), THREE.SRGBColorSpace), 1, 1, maxAniso),
  };

  const zipperTeethNormalMap = wrapRepeat(makeCanvasOrDataTex(512, 64, (d) => d.set(zipper.normalData), THREE.NoColorSpace), 1, 1, maxAniso);
  const zipperTeethRoughnessMap = wrapRepeat(makeCanvasOrDataTex(512, 64, (d) => d.set(zipper.roughData), THREE.NoColorSpace), 1, 1, maxAniso);
  const zipperTeethColorMap = wrapRepeat(makeCanvasOrDataTex(512, 64, (d) => d.set(zipper.colorData), THREE.SRGBColorSpace), 1, 1, maxAniso);

  const grosgrainNormalMap = wrapRepeat(makeCanvasOrDataTex(512, 128, (d) => d.set(grosgrain.normalData), THREE.NoColorSpace), 1, 1, maxAniso);
  const grosgrainRoughnessMap = wrapRepeat(makeCanvasOrDataTex(512, 128, (d) => d.set(grosgrain.roughData), THREE.NoColorSpace), 1, 1, maxAniso);

  const allTex = [
    wovenFabricNormalMap, wovenFabricRoughnessMap, wovenFabricBumpMap,
    ...Object.values(wovenFabricColorMaps),
    feltNormalMap, feltRoughnessMap,
    ...Object.values(feltColorMaps),
    zipperTeethNormalMap, zipperTeethRoughnessMap, zipperTeethColorMap,
    grosgrainNormalMap, grosgrainRoughnessMap,
  ];

  return {
    shellNormalMap: shell.normalMap,
    brushedMetalNormalMap: brushed.normalMap,
    brushedMetalRoughnessMap: brushed.roughnessMap,
    wovenFabricNormalMap,
    wovenFabricRoughnessMap,
    wovenFabricBumpMap,
    wovenFabricColorMaps,
    feltNormalMap,
    feltRoughnessMap,
    feltColorMaps,
    zipperTeethNormalMap,
    zipperTeethRoughnessMap,
    zipperTeethColorMap,
    grosgrainNormalMap,
    grosgrainRoughnessMap,
    dispose() {
      for (const t of allTex) t.dispose();
      shell.dispose();
      brushed.dispose();
    },
  };
}

export function createMaterialSet(finishId = 'black', grainTextures = null, options = {}) {
  const f = getFinish(finishId);
  const g = grainTextures || {};
  const decorate = typeof options.decorateMaterial === 'function' ? options.decorateMaterial : (m) => m;

  const caseFabricMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4_CaseFabric',
    color: 0xffffff,
    map: g.wovenFabricColorMaps?.[f.id] ?? null,
    normalMap: g.wovenFabricNormalMap ?? null,
    normalScale: new THREE.Vector2(f.caseFabricNormalScale, f.caseFabricNormalScale),
    roughnessMap: g.wovenFabricRoughnessMap ?? null,
    roughness: f.caseFabricRoughness,
    metalness: 0.0,
    ior: 1.46,
    specularIntensity: f.caseFabricSpecular,
    sheen: f.caseFabricSheen,
    sheenRoughness: f.caseFabricSheenRoughness,
    sheenColor: new THREE.Color(f.caseFabricSheenHex),
    clearcoat: 0.0,
    vertexColors: true,
    transparent: false,
    opacity: 1,
    envMapIntensity: f.envIntensity * 0.72,
  }));

  const casePipingMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4_CasePiping',
    color: 0xffffff,
    map: g.wovenFabricColorMaps?.[f.id] ?? null,
    normalMap: g.wovenFabricNormalMap ?? null,
    normalScale: new THREE.Vector2(f.caseFabricNormalScale * 0.75, f.caseFabricNormalScale * 0.75),
    roughnessMap: g.wovenFabricRoughnessMap ?? null,
    roughness: 0.96,
    metalness: 0.0,
    specularIntensity: 0.05,
    sheen: f.caseFabricSheen * 0.8,
    sheenRoughness: f.caseFabricSheenRoughness,
    sheenColor: new THREE.Color(f.caseFabricSheenHex),
    transparent: false,
    opacity: 1,
    envMapIntensity: f.envIntensity * 0.68,
  }));

  const caseFeltMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4_CaseFelt',
    color: 0xffffff,
    map: g.feltColorMaps?.[f.id] ?? null,
    normalMap: g.feltNormalMap ?? null,
    normalScale: new THREE.Vector2(f.caseFeltNormalScale, f.caseFeltNormalScale),
    roughnessMap: g.feltRoughnessMap ?? null,
    roughness: 1.0,
    metalness: 0.0,
    specularIntensity: 0.02,
    sheen: f.caseFeltSheen,
    sheenRoughness: 0.92,
    sheenColor: new THREE.Color(f.caseFeltSheenHex),
    vertexColors: true,
    transparent: false,
    opacity: 1,
    envMapIntensity: f.envIntensity * 0.55,
  }));

  const caseDividerMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4_CaseDivider',
    color: 0xffffff,
    map: g.feltColorMaps?.[f.id] ?? null,
    normalMap: g.feltNormalMap ?? null,
    normalScale: new THREE.Vector2(0.22, 0.22),
    roughness: 0.94,
    metalness: 0.0,
    specularIntensity: 0.03,
    sheen: 0.08,
    sheenRoughness: 0.88,
    sheenColor: new THREE.Color(f.caseFeltSheenHex),
    vertexColors: true,
    transparent: false,
    opacity: 1,
    envMapIntensity: f.envIntensity * 0.55,
  }));

  const caseZipperTapeMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4_CaseZipperTape',
    color: 0xffffff,
    normalMap: g.grosgrainNormalMap ?? null,
    normalScale: new THREE.Vector2(0.20, 0.20),
    roughnessMap: g.grosgrainRoughnessMap ?? null,
    roughness: 0.96,
    metalness: 0.0,
    specularIntensity: 0.04,
    transparent: false,
    opacity: 1,
    envMapIntensity: f.envIntensity * 0.50,
  }));

  const caseZipperTeethMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4_CaseZipperTeeth',
    color: 0xffffff,
    map: g.zipperTeethColorMap ?? null,
    normalMap: g.zipperTeethNormalMap ?? null,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughnessMap: g.zipperTeethRoughnessMap ?? null,
    roughness: f.caseZipperTeethRoughness,
    metalness: f.caseZipperTeethMetalness,
    specularIntensity: f.caseZipperTeethSpecular,
    transparent: false,
    opacity: 1,
    envMapIntensity: f.envIntensity * f.caseZipperTeethEnvMult,
  }));

  const caseZipperTrimMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4_CaseZipperTrim',
    color: 0xffffff,
    roughness: f.caseZipperTrimRoughness,
    metalness: f.caseZipperTrimMetalness,
    normalMap: g.brushedMetalNormalMap ?? null,
    normalScale: new THREE.Vector2(0.10, 0.10),
    roughnessMap: g.brushedMetalRoughnessMap ?? null,
    specularIntensity: 0.72,
    transparent: false,
    opacity: 1,
    envMapIntensity: f.envIntensity * 0.92,
  }));

  const caseRibbonMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4_CaseRibbon',
    color: 0xffffff,
    map: g.wovenFabricColorMaps?.[f.id] ?? null,
    normalMap: g.grosgrainNormalMap ?? null,
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughnessMap: g.grosgrainRoughnessMap ?? null,
    roughness: 0.94,
    metalness: 0.0,
    specularIntensity: 0.05,
    sheen: 0.08,
    sheenRoughness: 0.80,
    sheenColor: new THREE.Color(f.caseFabricSheenHex),
    transparent: false,
    opacity: 1,
    envMapIntensity: f.envIntensity * 0.66,
  }));

  const caseCableMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4_CaseCable',
    color: 0xffffff,
    roughness: 0.70,
    metalness: 0.03,
    specularIntensity: 0.14,
    transparent: false,
    opacity: 1,
    envMapIntensity: f.envIntensity * 0.65,
  }));

  const caseAdapterMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4_CaseAdapter',
    color: 0xffffff,
    roughness: 0.68,
    metalness: 0.04,
    normalMap: g.shellNormalMap ?? null,
    normalScale: new THREE.Vector2(0.10, 0.10),
    transparent: false,
    opacity: 1,
    envMapIntensity: f.envIntensity * 0.65,
  }));

  const caseProngMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4_CaseProng',
    color: 0x9aa0aa,
    roughness: 0.30,
    metalness: 0.86,
    transparent: false,
    opacity: 1,
    envMapIntensity: f.envIntensity * 0.95,
  }));

  const caseMaterials = [
    caseFabricMaterial, casePipingMaterial, caseFeltMaterial, caseDividerMaterial,
    caseZipperTapeMaterial, caseZipperTeethMaterial, caseZipperTrimMaterial,
    caseRibbonMaterial, caseCableMaterial, caseAdapterMaterial, caseProngMaterial,
  ];

  const set = {
    finishId: f.id,
    caseFabricMaterial, casePipingMaterial, caseFeltMaterial, caseDividerMaterial,
    caseZipperTapeMaterial, caseZipperTeethMaterial, caseZipperTrimMaterial,
    caseRibbonMaterial, caseCableMaterial, caseAdapterMaterial, caseProngMaterial,
    caseMaterials,
    userData: { grainTextures: g },
    decorate,
    dispose() {
      for (const m of caseMaterials) m.dispose();
    },
  };

  applyFinish(set, f.id);
  return set;
}

export function applyFinish(materialSet, finishId) {
  if (!materialSet) return;
  const f = getFinish(finishId);
  const g = materialSet.userData?.grainTextures || {};
  materialSet.finishId = f.id;

  const fabricTex = g.wovenFabricColorMaps?.[f.id] ?? null;
  const feltTex = g.feltColorMaps?.[f.id] ?? null;

  const mFab = materialSet.caseFabricMaterial;
  if (mFab) {
    if (fabricTex && mFab.map !== fabricTex) mFab.map = fabricTex;
    setLin(mFab.color, f.caseFabricTintLin);
    mFab.roughness = f.caseFabricRoughness;
    mFab.specularIntensity = f.caseFabricSpecular;
    mFab.sheen = f.caseFabricSheen;
    mFab.sheenRoughness = f.caseFabricSheenRoughness;
    mFab.sheenColor?.set(f.caseFabricSheenHex);
    mFab.normalScale?.set(f.caseFabricNormalScale, f.caseFabricNormalScale);
    mFab.envMapIntensity = f.envIntensity * 0.72;
  }
  const mPipe = materialSet.casePipingMaterial;
  if (mPipe) {
    if (fabricTex && mPipe.map !== fabricTex) mPipe.map = fabricTex;
    setLin(mPipe.color, f.casePipingTintLin);
    mPipe.sheen = f.caseFabricSheen * 0.8;
    mPipe.sheenRoughness = f.caseFabricSheenRoughness;
    mPipe.sheenColor?.set(f.caseFabricSheenHex);
    mPipe.normalScale?.set(f.caseFabricNormalScale * 0.75, f.caseFabricNormalScale * 0.75);
    mPipe.envMapIntensity = f.envIntensity * 0.68;
  }
  const mFelt = materialSet.caseFeltMaterial;
  if (mFelt) {
    if (feltTex && mFelt.map !== feltTex) mFelt.map = feltTex;
    setLin(mFelt.color, f.caseFeltTintLin);
    mFelt.sheen = f.caseFeltSheen;
    mFelt.sheenColor?.set(f.caseFeltSheenHex);
    mFelt.normalScale?.set(f.caseFeltNormalScale, f.caseFeltNormalScale);
    mFelt.envMapIntensity = f.envIntensity * 0.55;
  }
  const mDiv = materialSet.caseDividerMaterial;
  if (mDiv) {
    if (feltTex && mDiv.map !== feltTex) mDiv.map = feltTex;
    setLin(mDiv.color, f.caseFeltTintLin.map((v) => v * 0.88));
    mDiv.sheen = 0.08;
    mDiv.sheenColor?.set(f.caseFeltSheenHex);
    mDiv.envMapIntensity = f.envIntensity * 0.55;
  }
  if (materialSet.caseZipperTapeMaterial) {
    setLin(materialSet.caseZipperTapeMaterial.color, f.caseZipperTapeLin);
    materialSet.caseZipperTapeMaterial.envMapIntensity = f.envIntensity * 0.50;
  }
  const mTeeth = materialSet.caseZipperTeethMaterial;
  if (mTeeth) {
    setLin(mTeeth.color, f.caseZipperTeethTintLin);
    mTeeth.roughness = f.caseZipperTeethRoughness;
    mTeeth.metalness = f.caseZipperTeethMetalness;
    mTeeth.specularIntensity = f.caseZipperTeethSpecular;
    mTeeth.envMapIntensity = f.envIntensity * f.caseZipperTeethEnvMult;
  }
  const mTrim = materialSet.caseZipperTrimMaterial;
  if (mTrim) {
    setLin(mTrim.color, f.caseZipperTrimLin);
    mTrim.roughness = f.caseZipperTrimRoughness;
    mTrim.metalness = f.caseZipperTrimMetalness;
    mTrim.envMapIntensity = f.envIntensity * 0.92;
  }
  const mRib = materialSet.caseRibbonMaterial;
  if (mRib) {
    if (fabricTex && mRib.map !== fabricTex) mRib.map = fabricTex;
    setLin(mRib.color, f.caseFabricTintLin);
    mRib.sheen = 0.08;
    mRib.sheenColor?.set(f.caseFabricSheenHex);
  }
  if (materialSet.caseCableMaterial) setLin(materialSet.caseCableMaterial.color, f.caseCableLin);
  if (materialSet.caseAdapterMaterial) setLin(materialSet.caseAdapterMaterial.color, f.caseAdapterLin);
  if (materialSet.caseProngMaterial) materialSet.caseProngMaterial.envMapIntensity = f.envIntensity * 0.95;
}
