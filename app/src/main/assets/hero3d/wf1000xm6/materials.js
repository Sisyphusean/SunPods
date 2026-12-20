import * as THREE from 'three';
import { TEX_CAP } from './textures.js';

export const WF6_V2_FINISHES = {
  black: {
    id: 'black',
    label: 'Matte Black',
    bodyLin: [0.0260, 0.0264, 0.0266],
    bodySmoothLin: [0.0264, 0.0268, 0.0270],
    lipCleanLin: [0.0228, 0.0231, 0.0233],
    innerWellLin: [0.0168, 0.0172, 0.0176],
    seamLin: [0.005, 0.005, 0.0055],
    aoUsbOpacity: 0.38,
    aoPairOpacity: 0.36,
    aoLedOpacity: 0.36,
    pairingRingLin: [0.007, 0.007, 0.008],
    pinWellLin: [0.008, 0.008, 0.009],
    hingeMetalLin: [0.072, 0.073, 0.076],
    usbBezelLin: [0.24, 0.24, 0.246],
    usbTongueLin: [1.0, 1.0, 1.0],
    usbCavityLin: [0.002, 0.002, 0.0025],
    bronzePinLin: [0.80, 0.59, 0.24],
    obsidianSensorLin: [0.015, 0.017, 0.020],
    ledOffLin: [0.011, 0.011, 0.012],
    ledOnLin: [0.95, 0.58, 0.18],
    foamTipLin: [0.018, 0.018, 0.019],
    grilleFrameLin: [0.095, 0.10, 0.115],
    logoLin: [0.19, 0.118, 0.036],
    envIntensity: 0.88,
    bodyRoughness: 1.0,
    bodyMetalness: 0.0,
    bodySpecular: 0.11,
    bodySheen: 0.14,
    bodySheenRoughness: 0.88,
    bodySheenHex: '#4a4a4d',
    bodyNormalScale: 0.44,
    smoothRoughness: 1.0,
    smoothNormalScale: 0.28,
    innerRoughness: 1.0,
    innerNormalScale: 0.32,
    hingeRoughness: 0.68,
    hingeMetalness: 0.78,
    hingeAnisotropy: 0.0,
    hingeSpecular: 0.62,
    hingeEnvIntensity: 0.68,
    hingeNormalScale: 0.22,
    usbRoughness: 0.68,
    usbMetalness: 0.82,
    usbAnisotropy: 0.56,
    usbNormalScale: 0.30,
    logoRoughness: 0.46,
    logoMetalness: 0.58,
    logoSpecular: 0.30,
    logoEnvIntensity: 0.30,
    ledOffClearcoat: 0.08,
    ledOffClearcoatRough: 0.38,
    ledOffRoughness: 0.50,
    ledOffEnvIntensity: 0.08,
    bronzeRoughness: 0.27,
  },
  silver: {
    id: 'silver',
    label: 'Platinum Silver',
    bodyLin: [0.500, 0.492, 0.479],
    bodySmoothLin: [0.503, 0.495, 0.482],
    lipCleanLin: [0.415, 0.400, 0.378],
    innerWellLin: [0.422, 0.416, 0.406],
    seamLin: [0.36, 0.35, 0.335],
    aoUsbOpacity: 0.26,
    aoPairOpacity: 0.24,
    aoLedOpacity: 0.26,
    pairingRingLin: [0.260, 0.248, 0.228],
    pinWellLin: [0.330, 0.318, 0.298],
    hingeMetalLin: [0.56, 0.542, 0.518],
    usbBezelLin: [0.60, 0.585, 0.562],
    usbTongueLin: [1.0, 1.0, 1.0],
    usbCavityLin: [0.002, 0.002, 0.0025],
    bronzePinLin: [0.92, 0.72, 0.32],
    obsidianSensorLin: [0.015, 0.017, 0.020],
    ledOffLin: [0.24, 0.232, 0.218],
    ledOnLin: [0.96, 0.62, 0.22],
    foamTipLin: [0.430, 0.418, 0.398],
    grilleFrameLin: [0.88, 0.86, 0.82],
    logoLin: [0.115, 0.109, 0.099],
    envIntensity: 0.84,
    bodyRoughness: 0.97,
    bodyMetalness: 0.0,
    bodySpecular: 0.08,
    bodySheen: 0.08,
    bodySheenRoughness: 0.90,
    bodySheenHex: '#e2ddd4',
    bodyNormalScale: 0.43,
    smoothRoughness: 0.97,
    smoothNormalScale: 0.28,
    innerRoughness: 0.97,
    innerNormalScale: 0.32,
    hingeRoughness: 0.66,
    hingeMetalness: 0.84,
    hingeAnisotropy: 0.58,
    hingeSpecular: 0.48,
    hingeEnvIntensity: 0.72,
    hingeNormalScale: 0.28,
    usbRoughness: 0.62,
    usbMetalness: 0.86,
    usbAnisotropy: 0.58,
    usbNormalScale: 0.28,
    logoRoughness: 0.56,
    logoMetalness: 0.24,
    logoSpecular: 0.14,
    logoEnvIntensity: 0.14,
    ledOffClearcoat: 0.08,
    ledOffClearcoatRough: 0.36,
    ledOffRoughness: 0.50,
    ledOffEnvIntensity: 0.09,
    bronzeRoughness: 0.26,
  },
};

function getFinish(id) {
  return WF6_V2_FINISHES[id] || WF6_V2_FINISHES.black;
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
  return (a00 + (a10 - a00) * sx) + ((a01 + (a11 - a01) * sx) - (a00 + (a10 - a00) * sx)) * sy;
}

function makeTex(w, h, fillFn, colorSpace) {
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
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function heightToNormalData(height, w, h, strength) {
  const out = new Uint8Array(w * h * 4);
  const sample = (x, y) => height[(((y % h) + h) % h) * w + (((x % w) + w) % w)];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1); const t = sample(x, y - 1); const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y); const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1); const b = sample(x, y + 1); const br = sample(x + 1, y + 1);
      const nx = -((tr + 2 * r + br) - (tl + 2 * l + bl)) * strength;
      const ny = ((bl + 2 * b + br) - (tl + 2 * t + tr)) * strength;
      const invLen = 1.0 / Math.hypot(nx, ny, 1.0);
      const i = (y * w + x) * 4;
      out[i] = Math.max(0, Math.min(255, Math.round((nx * invLen * 0.5 + 0.5) * 255)));
      out[i + 1] = Math.max(0, Math.min(255, Math.round((ny * invLen * 0.5 + 0.5) * 255)));
      out[i + 2] = Math.max(0, Math.min(255, Math.round((invLen * 0.5 + 0.5) * 255)));
      out[i + 3] = 255;
    }
  }
  return out;
}

function buildVdi24GrainMaps(size) {
  const height = new Float32Array(size * size);
  const roughData = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const h = 0.38 * periodicHash(x, y, size, 11)
        + 0.30 * periodicValueNoise(u, v, 256, 256, 23)
        + 0.22 * periodicValueNoise(u, v, 128, 128, 37)
        + 0.085 * periodicValueNoise(u, v, 48, 48, 53)
        + 0.015 * periodicValueNoise(u, v, 12, 12, 71);
      height[y * size + x] = h;
      const rByte = Math.max(0, Math.min(255, Math.round((0.82 + (1.0 - h) * 0.08) * 255)));
      const i = (y * size + x) * 4;
      roughData[i] = roughData[i + 1] = roughData[i + 2] = rByte;
      roughData[i + 3] = 255;
    }
  }
  return { normalData: heightToNormalData(height, size, size, 2.0), roughData };
}

function buildRecycledSpeckleData(size, opts) {
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size * 4; i += 4) {
    data[i] = opts.baseRgb[0]; data[i + 1] = opts.baseRgb[1]; data[i + 2] = opts.baseRgb[2]; data[i + 3] = 255;
  }
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const mott = (periodicValueNoise(x / size, v, 32, 32, opts.seed + 5) - 0.5) * opts.mottleAmp;
      const i = (y * size + x) * 4;
      data[i] = Math.max(0, Math.min(255, Math.round(data[i] + mott)));
      data[i + 1] = Math.max(0, Math.min(255, Math.round(data[i + 1] + mott)));
      data[i + 2] = Math.max(0, Math.min(255, Math.round(data[i + 2] + mott)));
    }
  }
  const scale = size / 1024;
  const count = Math.round(opts.count * scale);
  for (let k = 0; k < count; k++) {
    const cx = periodicHash(k, 13, 65521, opts.seed) * size;
    const cy = periodicHash(k, 29, 65521, opts.seed + 3) * size;
    const pick = periodicHash(k, 47, 65521, opts.seed + 7);
    const szPick = periodicHash(k, 73, 65521, opts.seed + 11);
    const rad = Math.max(0.65, (opts.rMin + Math.pow(szPick, 1.7) * (opts.rMax - opts.rMin)) * scale);
    let tone = opts.palette[0];
    let acc = 0;
    for (const e of opts.palette) { acc += e.w; if (pick <= acc) { tone = e; break; } }
    const ang = periodicHash(k, 97, 65521, opts.seed + 17) * Math.PI;
    const stretch = 1.0 + periodicHash(k, 113, 65521, opts.seed + 23) * 0.45;
    const ca = Math.cos(ang); const sa = Math.sin(ang);
    const bound = Math.ceil(rad * stretch) + 1;
    for (let dy = -bound; dy <= bound; dy++) {
      for (let dx = -bound; dx <= bound; dx++) {
        const dist = Math.hypot(dx * ca + dy * sa, (-dx * sa + dy * ca) * stretch) / rad;
        if (dist >= 1.0) continue;
        const alpha = (1.0 - dist * dist) * tone.alpha * opts.strength;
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

function buildBrushedMetalMaps(w, h, streaksAlongV, seed, normalStrength) {
  const height = new Float32Array(w * h);
  const roughData = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const along = streaksAlongV ? v : u;
      const across = streaksAlongV ? u : v;
      const acrossPx = streaksAlongV ? x : y;
      const acrossSize = streaksAlongV ? w : h;
      const s = 0.44 * periodicHash(acrossPx, 0, acrossSize, seed)
        + 0.365 * periodicValueNoise(across, along, 256, 6, seed + 5)
        + 0.18 * periodicValueNoise(across, along, 128, 4, seed + 13)
        + 0.015 * periodicValueNoise(across, along, 40, 2, seed + 29);
      height[y * w + x] = s;
      const rByte = Math.max(0, Math.min(255, Math.round((0.48 + (1.0 - s) * 0.07) * 255)));
      const i = (y * w + x) * 4;
      roughData[i] = roughData[i + 1] = roughData[i + 2] = rByte;
      roughData[i + 3] = 255;
    }
  }
  return { normalData: heightToNormalData(height, w, h, normalStrength), roughData };
}

function buildUsbTongueMaps(w = 512, h = 128) {
  const albedo = new Uint8Array(w * h * 4);
  const rough = new Uint8Array(w * h * 4);
  const metal = new Uint8Array(w * h * 4);
  const padLeft = Math.round(w * 0.085);
  const padRight = w - padLeft;
  const slotW = (padRight - padLeft) / 12;
  const yStart = Math.round(h * 0.055);
  const yEnd = Math.round(h * 0.31);
  const pinLen = Math.max(1, yEnd - yStart);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const grain = (periodicHash(x, y, 256, 313) - 0.5) * 6.0;
      let r = 34 + grain; let g = 34 + grain; let b = 37 + grain;
      let rVal = 0.78 + grain * 0.008; let mVal = 0.04;
      if (y >= yStart - 1 && y <= yEnd + 1 && x >= padLeft && x <= padRight) {
        const local = (x - padLeft) / slotW;
        const frac = local - Math.floor(local);
        const ly = (y - yStart) / pinLen;
        if (ly >= 0 && ly <= 1 && frac > 0.16 && frac < 0.84) {
          const dxEnd = Math.min(Math.abs(frac - 0.24), Math.abs(frac - 0.76));
          const inTip = (ly < 0.10 || ly > 0.90) && dxEnd < 0.08
            ? Math.hypot((frac - 0.5) / 0.26, ((ly < 0.5 ? ly : 1.0 - ly) - 0.10) / 0.10) <= 1.0
            : true;
          if (frac >= 0.24 && frac <= 0.76 && inTip) {
            const crown = 1.0 - Math.abs(frac - 0.5) * 1.1;
            const micro = (periodicHash(x, 0, w, 331) - 0.5) * 12;
            const edgeShade = ly < 0.16 || ly > 0.84 ? 0.78 : 1.0;
            r = (182 + crown * 34 + micro) * edgeShade;
            g = (138 + crown * 28 + micro * 0.8) * edgeShade;
            b = (74 + crown * 16 + micro * 0.5) * edgeShade;
            rVal = 0.24 + (1.0 - crown) * 0.10;
            mVal = 0.90;
          } else {
            r = 16; g = 16; b = 18; rVal = 0.92; mVal = 0.02;
          }
        }
      }
      albedo[i] = Math.max(0, Math.min(255, Math.round(r)));
      albedo[i + 1] = Math.max(0, Math.min(255, Math.round(g)));
      albedo[i + 2] = Math.max(0, Math.min(255, Math.round(b)));
      albedo[i + 3] = 255;
      const rb = Math.max(0, Math.min(255, Math.round(rVal * 255)));
      rough[i] = rough[i + 1] = rough[i + 2] = rb; rough[i + 3] = 255;
      const mb = Math.max(0, Math.min(255, Math.round(mVal * 255)));
      metal[i] = metal[i + 1] = metal[i + 2] = mb; metal[i + 3] = 255;
    }
  }
  return { albedo, rough, metal };
}

function wrapRepeat(tex, rx, ry, aniso = 4) {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = aniso;
  tex.needsUpdate = true;
  return tex;
}

export function createResinGrainTextures() {
  const s = TEX_CAP;
  const maxAniso = 4;
  const { normalData, roughData } = buildVdi24GrainMaps(s);
  const normalMap = wrapRepeat(makeTex(s, s, (d) => d.set(normalData), THREE.NoColorSpace), 7, 7, maxAniso);
  const roughnessMap = wrapRepeat(makeTex(s, s, (d) => d.set(roughData), THREE.NoColorSpace), 7, 7, maxAniso);

  const silverOuter = buildRecycledSpeckleData(s, {
    baseRgb: [236, 234, 231], mottleAmp: 2.8, count: 2200, rMin: 0.9, rMax: 2.1, strength: 1.0, seed: 19,
    palette: [{ w: 0.44, rgb: [168, 158, 142], alpha: 0.64 }, { w: 0.20, rgb: [162, 158, 152], alpha: 0.36 }, { w: 0.36, rgb: [255, 253, 248], alpha: 0.88 }],
  });
  const silverInner = buildRecycledSpeckleData(s, {
    baseRgb: [239, 237, 234], mottleAmp: 2.2, count: 1450, rMin: 0.9, rMax: 2.0, strength: 0.80, seed: 31,
    palette: [{ w: 0.46, rgb: [172, 162, 148], alpha: 0.60 }, { w: 0.18, rgb: [142, 138, 132], alpha: 0.42 }, { w: 0.36, rgb: [255, 253, 249], alpha: 0.78 }],
  });
  const blackOuter = buildRecycledSpeckleData(s, {
    baseRgb: [240, 240, 240], mottleAmp: 1.8, count: 1550, rMin: 0.9, rMax: 2.1, strength: 0.44, seed: 43,
    palette: [{ w: 0.52, rgb: [178, 178, 180], alpha: 0.70 }, { w: 0.34, rgb: [248, 248, 248], alpha: 0.38 }, { w: 0.14, rgb: [248, 242, 232], alpha: 0.34 }],
  });
  const blackInner = buildRecycledSpeckleData(s, {
    baseRgb: [243, 243, 243], mottleAmp: 1.4, count: 980, rMin: 0.9, rMax: 1.9, strength: 0.30, seed: 59,
    palette: [{ w: 0.60, rgb: [188, 188, 190], alpha: 0.62 }, { w: 0.40, rgb: [255, 255, 255], alpha: 0.52 }],
  });

  const speckleSilverMap = wrapRepeat(makeTex(s, s, (d) => d.set(silverOuter), THREE.SRGBColorSpace), 4.2, 4.2, maxAniso);
  const speckleSilverInnerMap = wrapRepeat(makeTex(s, s, (d) => d.set(silverInner), THREE.SRGBColorSpace), 4.2, 4.2, maxAniso);
  const speckleBlackMap = wrapRepeat(makeTex(s, s, (d) => d.set(blackOuter), THREE.SRGBColorSpace), 4.2, 4.2, maxAniso);
  const speckleBlackInnerMap = wrapRepeat(makeTex(s, s, (d) => d.set(blackInner), THREE.SRGBColorSpace), 4.2, 4.2, maxAniso);

  const hb = buildBrushedMetalMaps(s, s >> 1, true, 101, 0.85);
  const brushedHingeNormalMap = wrapRepeat(makeTex(s, s >> 1, (d) => d.set(hb.normalData), THREE.NoColorSpace), 1, 2, maxAniso);
  const brushedHingeRoughnessMap = wrapRepeat(makeTex(s, s >> 1, (d) => d.set(hb.roughData), THREE.NoColorSpace), 1, 2, maxAniso);

  const ub = buildBrushedMetalMaps(s, s >> 1, false, 151, 1.05);
  const brushedUsbNormalMap = wrapRepeat(makeTex(s, s >> 1, (d) => d.set(ub.normalData), THREE.NoColorSpace), 2, 1, maxAniso);
  const brushedUsbRoughnessMap = wrapRepeat(makeTex(s, s >> 1, (d) => d.set(ub.roughData), THREE.NoColorSpace), 2, 1, maxAniso);

  const tm = buildUsbTongueMaps(s, s >> 2);
  const usbTongueMap = makeTex(s, s >> 2, (d) => d.set(tm.albedo), THREE.SRGBColorSpace);
  const usbTongueRoughnessMap = makeTex(s, s >> 2, (d) => d.set(tm.rough), THREE.NoColorSpace);
  const usbTongueMetalnessMap = makeTex(s, s >> 2, (d) => d.set(tm.metal), THREE.NoColorSpace);
  for (const t of [usbTongueMap, usbTongueRoughnessMap, usbTongueMetalnessMap]) {
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.anisotropy = maxAniso;
  }

  const allTex = [
    normalMap, roughnessMap,
    speckleSilverMap, speckleSilverInnerMap, speckleBlackMap, speckleBlackInnerMap,
    brushedHingeNormalMap, brushedHingeRoughnessMap, brushedUsbNormalMap, brushedUsbRoughnessMap,
    usbTongueMap, usbTongueRoughnessMap, usbTongueMetalnessMap,
  ];
  return {
    normalMap, roughnessMap,
    speckleSilverMap, speckleSilverInnerMap, speckleBlackMap, speckleBlackInnerMap,
    brushedHingeNormalMap, brushedHingeRoughnessMap, brushedUsbNormalMap, brushedUsbRoughnessMap,
    usbTongueMap, usbTongueRoughnessMap, usbTongueMetalnessMap,
    dispose() { for (const t of allTex) t.dispose(); },
  };
}

function setLin(color, rgb) {
  color.setRGB(rgb[0], rgb[1], rgb[2], THREE.LinearSRGBColorSpace);
}

function patchMat(patched, mat, key) {
  if (typeof patched === 'function') {
    patched(mat, key, {}, {}, { vertex: false, rim: false, aces: true });
  }
  return mat;
}

export function createMaterialSet(patched, finishId = 'black', grainTextures = null) {
  const f = getFinish(finishId);
  const g = grainTextures || {};
  const pm = (m, k) => patchMat(patched, m, k);

  const body = pm(new THREE.MeshPhysicalMaterial({
    name: 'WF6_Body', color: 0xffffff, map: g.speckleBlackMap ?? null,
    roughness: f.bodyRoughness, metalness: 0.0, ior: 1.48,
    specularIntensity: f.bodySpecular, sheen: f.bodySheen, sheenRoughness: f.bodySheenRoughness,
    sheenColor: new THREE.Color(f.bodySheenHex), clearcoat: 0.0,
    normalMap: g.normalMap ?? null, normalScale: new THREE.Vector2(f.bodyNormalScale, f.bodyNormalScale),
    roughnessMap: g.roughnessMap ?? null, envMapIntensity: f.envIntensity,
  }), 'wf6-v2-body');

  const bodySmooth = pm(new THREE.MeshPhysicalMaterial({
    name: 'WF6_BodySmooth', color: 0xffffff, map: g.speckleBlackMap ?? null,
    roughness: f.smoothRoughness, metalness: 0.0, ior: 1.48,
    specularIntensity: f.bodySpecular, sheen: f.bodySheen * 0.75, sheenRoughness: f.bodySheenRoughness,
    sheenColor: new THREE.Color(f.bodySheenHex), clearcoat: 0.0,
    normalMap: g.normalMap ?? null, normalScale: new THREE.Vector2(f.smoothNormalScale, f.smoothNormalScale),
    roughnessMap: g.roughnessMap ?? null, envMapIntensity: f.envIntensity,
  }), 'wf6-v2-bodysmooth');

  const innerWell = pm(new THREE.MeshPhysicalMaterial({
    name: 'WF6_InnerWell', color: 0xffffff, map: g.speckleBlackInnerMap ?? null,
    roughness: f.innerRoughness, metalness: 0.0, ior: 1.48,
    specularIntensity: Math.max(0.05, f.bodySpecular - 0.01), clearcoat: 0.0,
    normalMap: g.normalMap ?? null, normalScale: new THREE.Vector2(f.innerNormalScale, f.innerNormalScale),
    roughnessMap: g.roughnessMap ?? null, envMapIntensity: f.envIntensity * 0.85,
  }), 'wf6-v2-inner');

  const innerWellAo = pm(innerWell.clone(), 'wf6-v2-inner-ao');
  innerWellAo.name = 'WF6_InnerWellAO';
  innerWellAo.vertexColors = true;

  const lipClean = pm(new THREE.MeshPhysicalMaterial({
    name: 'WF6_LipClean', color: 0xffffff, map: null,
    roughness: f.smoothRoughness, metalness: 0.0, ior: 1.48,
    specularIntensity: f.bodySpecular, sheen: f.bodySheen * 0.70, sheenRoughness: f.bodySheenRoughness,
    sheenColor: new THREE.Color(f.bodySheenHex), clearcoat: 0.0,
    normalMap: g.normalMap ?? null, normalScale: new THREE.Vector2(f.smoothNormalScale * 0.65, f.smoothNormalScale * 0.65),
    roughnessMap: g.roughnessMap ?? null, envMapIntensity: f.envIntensity,
  }), 'wf6-v2-lip');

  const makeAo = (name, opacity) => new THREE.MeshBasicMaterial({
    name, color: 0x000000, transparent: true, opacity, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  });
  const usbAo = makeAo('WF6_UsbAoCollar', f.aoUsbOpacity);
  const pairAo = makeAo('WF6_PairAoCollar', f.aoPairOpacity);
  const ledAo = makeAo('WF6_LedAoCollar', f.aoLedOpacity);

  const seamGroove = pm(new THREE.MeshStandardMaterial({
    name: 'WF6_SeamGroove', color: 0xffffff, roughness: 0.94, metalness: 0.0, envMapIntensity: 0.30,
  }), 'wf6-v2-seam');
  const pairingRing = pm(new THREE.MeshStandardMaterial({
    name: 'WF6_PairingRing', color: 0xffffff, roughness: 0.88, metalness: 0.0, envMapIntensity: 0.42,
  }), 'wf6-v2-pairring');
  const pinWell = pm(new THREE.MeshStandardMaterial({
    name: 'WF6_PinWell', color: 0xffffff, roughness: 0.86, metalness: 0.0, envMapIntensity: 0.40,
  }), 'wf6-v2-pinwell');

  const hingeMetal = pm(new THREE.MeshPhysicalMaterial({
    name: 'WF6_HingeMetal', color: 0xffffff,
    roughness: f.hingeRoughness, metalness: f.hingeMetalness,
    anisotropy: f.hingeAnisotropy, anisotropyRotation: Math.PI * 0.5,
    specularIntensity: f.hingeSpecular,
    normalMap: g.brushedHingeNormalMap ?? null, normalScale: new THREE.Vector2(f.hingeNormalScale, f.hingeNormalScale),
    roughnessMap: g.brushedHingeRoughnessMap ?? null, envMapIntensity: f.hingeEnvIntensity,
  }), 'wf6-v2-hinge');

  const usbBezel = pm(new THREE.MeshPhysicalMaterial({
    name: 'WF6_UsbBezel', color: 0xffffff,
    roughness: f.usbRoughness, metalness: f.usbMetalness,
    anisotropy: f.usbAnisotropy, anisotropyRotation: 0.0, specularIntensity: 0.65,
    normalMap: g.brushedUsbNormalMap ?? null, normalScale: new THREE.Vector2(f.usbNormalScale, f.usbNormalScale),
    roughnessMap: g.brushedUsbRoughnessMap ?? null, envMapIntensity: f.envIntensity * 0.96,
  }), 'wf6-v2-usb-bezel');

  const usbTongue = pm(new THREE.MeshStandardMaterial({
    name: 'WF6_UsbTongue', color: 0xffffff,
    map: g.usbTongueMap ?? null, roughnessMap: g.usbTongueRoughnessMap ?? null, metalnessMap: g.usbTongueMetalnessMap ?? null,
    roughness: 1.0, metalness: 1.0, envMapIntensity: 0.55,
  }), 'wf6-v2-usb-tongue');

  const usbCavity = pm(new THREE.MeshStandardMaterial({
    name: 'WF6_UsbCavity', color: 0xffffff, roughness: 0.98, metalness: 0.0, envMapIntensity: 0.08,
  }), 'wf6-v2-usb-cav');

  const bronzePin = pm(new THREE.MeshPhysicalMaterial({
    name: 'WF6_BronzePin', color: 0xffffff, roughness: f.bronzeRoughness, metalness: 0.94,
    specularIntensity: 0.78, envMapIntensity: 0.95, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }), 'wf6-v2-bronze');

  const obsidianSensor = pm(new THREE.MeshPhysicalMaterial({
    name: 'WF6_ObsidianSensor', color: 0xffffff, roughness: 0.16, metalness: 0.0, ior: 1.52,
    specularIntensity: 0.24, clearcoat: 0.55, clearcoatRoughness: 0.12, envMapIntensity: 0.32,
    side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  }), 'wf6-v2-sensor');

  const ledOff = pm(new THREE.MeshPhysicalMaterial({
    name: 'WF6_LedOff', color: 0xffffff, emissive: 0x000000, emissiveIntensity: 0.0,
    roughness: f.ledOffRoughness, metalness: 0.0, ior: 1.48, specularIntensity: 0.22,
    clearcoat: f.ledOffClearcoat, clearcoatRoughness: f.ledOffClearcoatRough,
    envMapIntensity: f.ledOffEnvIntensity, side: THREE.DoubleSide,
  }), 'wf6-v2-ledoff');

  const ledOn = pm(new THREE.MeshPhysicalMaterial({
    name: 'WF6_LedOn', color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.6,
    roughness: 0.20, metalness: 0.0, clearcoat: 0.40, clearcoatRoughness: 0.18,
    envMapIntensity: 0.32, side: THREE.DoubleSide,
  }), 'wf6-v2-ledon');

  const foamTip = pm(new THREE.MeshPhysicalMaterial({
    name: 'WF6_FoamTip', color: 0xffffff, roughness: 0.96, metalness: 0.0,
    specularIntensity: 0.02, sheen: 0.55, sheenRoughness: 0.88,
    sheenColor: new THREE.Color('#2a2a2c'), clearcoat: 0.0, envMapIntensity: f.envIntensity * 0.65,
  }), 'wf6-v2-foam-base');

  const grilleFrame = pm(new THREE.MeshPhysicalMaterial({
    name: 'WF6_GrilleFrame', color: 0xffffff, roughness: 0.26, metalness: 0.86,
    specularIntensity: 0.75, envMapIntensity: f.envIntensity * 1.45, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }), 'wf6-v2-grille-frame');

  const lidLogo = pm(new THREE.MeshPhysicalMaterial({
    name: 'WF6_LidLogo', color: 0xffffff, roughness: f.logoRoughness, metalness: f.logoMetalness,
    specularIntensity: f.logoSpecular, clearcoat: 0.0, envMapIntensity: f.logoEnvIntensity,
    transparent: true, alphaTest: 0.05, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  }), 'wf6-v2-lidlogo');

  const set = {
    finishId: f.id,
    body, bodySmooth, lipClean, innerWell, innerWellAo, usbAo, pairAo, ledAo,
    hingeMetal, usbBezel, usbTongue, bronzePin, obsidianSensor, ledOff, ledOn,
    foamTip, grilleFrame, seamGroove, pairingRing, pinWell, usbCavity, lidLogo,
    userData: { grainTextures: g },
    dispose() {
      for (const m of [
        body, bodySmooth, lipClean, innerWell, innerWellAo, usbAo, pairAo, ledAo,
        hingeMetal, usbBezel, usbTongue, bronzePin, obsidianSensor, ledOff, ledOn,
        foamTip, grilleFrame, seamGroove, pairingRing, pinWell, usbCavity, lidLogo,
      ]) m.dispose();
    },
  };
  applyV2Finish(set, f.id);
  return set;
}

export function applyV2Finish(materialSet, finishId) {
  if (!materialSet) return;
  const f = getFinish(finishId);
  const isSilver = f.id === 'silver';
  const g = materialSet.userData?.grainTextures || {};
  materialSet.finishId = f.id;

  setLin(materialSet.body.color, f.bodyLin);
  if (g.speckleSilverMap && g.speckleBlackMap) materialSet.body.map = isSilver ? g.speckleSilverMap : g.speckleBlackMap;
  materialSet.body.roughness = f.bodyRoughness;
  materialSet.body.specularIntensity = f.bodySpecular;
  materialSet.body.sheen = f.bodySheen;
  materialSet.body.sheenRoughness = f.bodySheenRoughness;
  materialSet.body.sheenColor.set(f.bodySheenHex);
  materialSet.body.normalScale?.set(f.bodyNormalScale, f.bodyNormalScale);
  materialSet.body.envMapIntensity = f.envIntensity;

  setLin(materialSet.bodySmooth.color, f.bodySmoothLin);
  if (g.speckleSilverMap && g.speckleBlackMap) materialSet.bodySmooth.map = isSilver ? g.speckleSilverMap : g.speckleBlackMap;
  materialSet.bodySmooth.roughness = f.smoothRoughness;
  materialSet.bodySmooth.specularIntensity = f.bodySpecular;
  materialSet.bodySmooth.sheen = f.bodySheen * 0.75;
  materialSet.bodySmooth.sheenColor.set(f.bodySheenHex);
  materialSet.bodySmooth.normalScale?.set(f.smoothNormalScale, f.smoothNormalScale);
  materialSet.bodySmooth.envMapIntensity = f.envIntensity;

  setLin(materialSet.lipClean.color, f.lipCleanLin);
  materialSet.lipClean.roughness = f.smoothRoughness;
  materialSet.lipClean.specularIntensity = f.bodySpecular;
  materialSet.lipClean.sheen = f.bodySheen * 0.70;
  materialSet.lipClean.sheenColor.set(f.bodySheenHex);
  materialSet.lipClean.normalScale?.set(f.smoothNormalScale * 0.65, f.smoothNormalScale * 0.65);
  materialSet.lipClean.envMapIntensity = f.envIntensity;

  for (const iw of [materialSet.innerWell, materialSet.innerWellAo]) {
    setLin(iw.color, f.innerWellLin);
    if (g.speckleSilverInnerMap && g.speckleBlackInnerMap) iw.map = isSilver ? g.speckleSilverInnerMap : g.speckleBlackInnerMap;
    iw.roughness = f.innerRoughness;
    iw.specularIntensity = Math.max(0.05, f.bodySpecular - 0.01);
    iw.normalScale?.set(f.innerNormalScale, f.innerNormalScale);
    iw.envMapIntensity = f.envIntensity * 0.85;
  }

  materialSet.usbAo.opacity = f.aoUsbOpacity;
  materialSet.pairAo.opacity = f.aoPairOpacity;
  materialSet.ledAo.opacity = f.aoLedOpacity;
  setLin(materialSet.seamGroove.color, f.seamLin);
  setLin(materialSet.pairingRing.color, f.pairingRingLin);
  setLin(materialSet.pinWell.color, f.pinWellLin);

  setLin(materialSet.hingeMetal.color, f.hingeMetalLin);
  materialSet.hingeMetal.roughness = f.hingeRoughness;
  materialSet.hingeMetal.metalness = f.hingeMetalness;
  materialSet.hingeMetal.anisotropy = f.hingeAnisotropy;
  materialSet.hingeMetal.specularIntensity = f.hingeSpecular;
  materialSet.hingeMetal.normalScale?.set(f.hingeNormalScale, f.hingeNormalScale);
  materialSet.hingeMetal.envMapIntensity = f.hingeEnvIntensity;

  setLin(materialSet.usbBezel.color, f.usbBezelLin);
  materialSet.usbBezel.roughness = f.usbRoughness;
  materialSet.usbBezel.metalness = f.usbMetalness;
  materialSet.usbBezel.anisotropy = f.usbAnisotropy;
  materialSet.usbBezel.normalScale?.set(f.usbNormalScale, f.usbNormalScale);
  materialSet.usbBezel.envMapIntensity = f.envIntensity * 0.96;
  setLin(materialSet.usbTongue.color, f.usbTongueLin);
  setLin(materialSet.usbCavity.color, f.usbCavityLin);
  setLin(materialSet.bronzePin.color, f.bronzePinLin);
  materialSet.bronzePin.roughness = f.bronzeRoughness;
  setLin(materialSet.obsidianSensor.color, f.obsidianSensorLin);

  setLin(materialSet.ledOff.color, f.ledOffLin);
  materialSet.ledOff.roughness = f.ledOffRoughness;
  materialSet.ledOff.clearcoat = f.ledOffClearcoat;
  materialSet.ledOff.clearcoatRoughness = f.ledOffClearcoatRough;
  materialSet.ledOff.envMapIntensity = f.ledOffEnvIntensity;

  setLin(materialSet.ledOn.color, f.ledOnLin);
  materialSet.ledOn.emissive.copy(materialSet.ledOn.color);

  setLin(materialSet.foamTip.color, f.foamTipLin);
  materialSet.foamTip.sheen = isSilver ? 0.68 : 0.55;
  materialSet.foamTip.sheenRoughness = isSilver ? 0.85 : 0.88;
  materialSet.foamTip.sheenColor.set(isSilver ? '#dcd7cf' : '#2a2a2c');
  materialSet.foamTip.envMapIntensity = f.envIntensity * 0.65;

  setLin(materialSet.grilleFrame.color, f.grilleFrameLin);
  materialSet.grilleFrame.envMapIntensity = f.envIntensity * 1.45;

  setLin(materialSet.lidLogo.color, f.logoLin);
  materialSet.lidLogo.roughness = f.logoRoughness;
  materialSet.lidLogo.metalness = f.logoMetalness;
  materialSet.lidLogo.specularIntensity = f.logoSpecular;
  materialSet.lidLogo.envMapIntensity = f.logoEnvIntensity;
}

// Adapter FINISHES table for hero3d.js crossfade interpolation
export const WF6_ADAPTER_FINISHES = {
  black: {
    caseBody: WF6_V2_FINISHES.black.bodyLin.slice(),
    caseInner: WF6_V2_FINISHES.black.innerWellLin.slice(),
    logo: WF6_V2_FINISHES.black.logoLin.slice(),
    tip: WF6_V2_FINISHES.black.foamTipLin.slice(),
    t: [0, 0, 0],
  },
  silver: {
    caseBody: WF6_V2_FINISHES.silver.bodyLin.slice(),
    caseInner: WF6_V2_FINISHES.silver.innerWellLin.slice(),
    logo: WF6_V2_FINISHES.silver.logoLin.slice(),
    tip: WF6_V2_FINISHES.silver.foamTipLin.slice(),
    t: [1, 1, 1],
  },
};
export const WF6_ADAPTER_KEYS = Object.keys(WF6_ADAPTER_FINISHES.black);
