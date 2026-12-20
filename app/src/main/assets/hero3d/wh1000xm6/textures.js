import * as THREE from '../lib/three.module.min.js';

// ---------------------------------------------------------------------------
// Deterministic periodic noise & Sobel normal helpers (512px mobile lean cap)
// ---------------------------------------------------------------------------

const MAP_MAX = 512;

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function clampByte(v) {
  return v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v);
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function mixRgb(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

function periodicHash2D(ix, iy, period, seed = 0) {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function periodicValueNoise(u, v, periodX, periodY, seed = 0) {
  const fx = u * periodX;
  const fy = v * periodY;
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const tx = fx - ix;
  const ty = fy - iy;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const x0 = ((ix % periodX) + periodX) % periodX;
  const x1 = (x0 + 1) % periodX;
  const y0 = ((iy % periodY) + periodY) % periodY;
  const y1 = (y0 + 1) % periodY;
  const n00 = periodicHash2D(x0, y0, 65521, seed);
  const n10 = periodicHash2D(x1, y0, 65521, seed);
  const n01 = periodicHash2D(x0, y1, 65521, seed);
  const n11 = periodicHash2D(x1, y1, 65521, seed);
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function buildSobelNormalDataRect(heightFloat, w, h, strength = 2.0, wrapU = true, wrapV = true) {
  const out = new Uint8ClampedArray(w * h * 4);
  const sample = (x, y) => {
    const ix = wrapU ? ((x % w) + w) % w : x < 0 ? 0 : x >= w ? w - 1 : x;
    const iy = wrapV ? ((y % h) + h) % h : y < 0 ? 0 : y >= h ? h - 1 : y;
    return heightFloat[iy * w + ix];
  };
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);
      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const nx = -dx;
      const ny = dy;
      const nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);
      const idx = (y * w + x) * 4;
      out[idx] = clampByte((nx * invLen * 0.5 + 0.5) * 255);
      out[idx + 1] = clampByte((ny * invLen * 0.5 + 0.5) * 255);
      out[idx + 2] = clampByte((nz * invLen * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  return out;
}

function makeFallbackTexture(r, g, b, a = 255, colorSpace = THREE.NoColorSpace) {
  const tex = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1, THREE.RGBAFormat);
  tex.colorSpace = colorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makePixelCanvasTexture(
  w,
  h,
  fillBytes,
  { colorSpace = THREE.NoColorSpace, wrapS = THREE.RepeatWrapping, wrapT = THREE.RepeatWrapping, repeat = null, maxAnisotropy = 4 } = {},
) {
  let tex;
  if (typeof document === "undefined") {
    tex = new THREE.DataTexture(fillBytes instanceof Uint8Array ? fillBytes : new Uint8Array(fillBytes), w, h, THREE.RGBAFormat);
  } else {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext("2d");
    const img = ctx.createImageData(w, h);
    img.data.set(fillBytes);
    ctx.putImageData(img, 0, 0);
    tex = new THREE.CanvasTexture(cv);
  }
  tex.colorSpace = colorSpace;
  tex.wrapS = wrapS;
  tex.wrapT = wrapT;
  if (repeat) tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function createConfiguredCanvasTexture(
  widthPixels,
  heightPixels,
  drawCallback,
  {
    colorSpace = THREE.NoColorSpace,
    wrapS = THREE.ClampToEdgeWrapping,
    wrapT = THREE.ClampToEdgeWrapping,
    repeat = null,
    maxAnisotropy = 4,
  } = {},
) {
  if (typeof document === "undefined") {
    return makeFallbackTexture(255, 255, 255, 255, colorSpace);
  }
  const canvas = document.createElement("canvas");
  canvas.width = widthPixels;
  canvas.height = heightPixels;
  drawCallback(canvas.getContext("2d"), widthPixels, heightPixels);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = colorSpace;
  texture.wrapS = wrapS;
  texture.wrapT = wrapT;
  if (repeat) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeat[0], repeat[1]);
  }
  if (maxAnisotropy > 0) {
    texture.anisotropy = Math.min(8, maxAnisotropy);
  }
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// ---------------------------------------------------------------------------
// 1. 512px Soft-Touch Anti-Fingerprint VDI-27 Resin (Earcup Shell / Touch Face)
// ---------------------------------------------------------------------------

export function createSoftTouchResinTextures(maxAnisotropy = 4, roughRange = [0.73, 0.81]) {
  if (typeof document === "undefined") {
    const normalMap = makeFallbackTexture(128, 128, 255, 255, THREE.NoColorSpace);
    const roughnessMap = makeFallbackTexture(200, 200, 200, 255, THREE.NoColorSpace);
    return { normalMap, roughnessMap, dispose() { normalMap.dispose(); roughnessMap.dispose(); } };
  }
  const size = MAP_MAX;
  const height = new Float32Array(size * size);
  const roughBytes = new Uint8ClampedArray(size * size * 4);
  const [rMin, rMax] = roughRange;
  const rSpan = rMax - rMin;

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const h =
        0.16 * periodicHash2D(x, y, size, 11) +
        0.30 * periodicValueNoise(u, v, 192, 192, 23) +
        0.26 * periodicValueNoise(u, v, 128, 128, 37) +
        0.18 * periodicValueNoise(u, v, 72, 72, 53) +
        0.10 * periodicValueNoise(u, v, 36, 36, 71);
      const idx = y * size + x;
      height[idx] = h;
      const bi = idx * 4;
      const rByte = clampByte((rMin + (1.0 - h) * rSpan) * 255);
      roughBytes[bi] = roughBytes[bi + 1] = roughBytes[bi + 2] = rByte;
      roughBytes[bi + 3] = 255;
    }
  }

  const normalBytes = buildSobelNormalDataRect(height, size, size, 1.55, true, true);
  const normalMap = makePixelCanvasTexture(size, size, normalBytes, {
    colorSpace: THREE.NoColorSpace,
    repeat: [4, 4],
    maxAnisotropy,
  });
  const roughnessMap = makePixelCanvasTexture(size, size, roughBytes, {
    colorSpace: THREE.NoColorSpace,
    repeat: [4, 4],
    maxAnisotropy,
  });
  return {
    normalMap,
    roughnessMap,
    dispose() {
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// 2. 512px Soft-Fit Micro-Grain Leatherette (Headband + Earpads w/ wrinkles)
// ---------------------------------------------------------------------------

function buildSoftFitMicroGrainField(size = MAP_MAX, cellsX = 96, cellsY = 96, seed = 17) {
  const height = new Float32Array(size * size);
  const jx = new Float32Array(cellsX * cellsY);
  const jy = new Float32Array(cellsX * cellsY);
  const cAmp = new Float32Array(cellsX * cellsY);
  for (let cy = 0; cy < cellsY; cy += 1) {
    for (let cx = 0; cx < cellsX; cx += 1) {
      const ci = cy * cellsX + cx;
      jx[ci] = 0.22 + periodicHash2D(cx, cy, cellsX, seed) * 0.56;
      jy[ci] = 0.22 + periodicHash2D(cx, cy, cellsY, seed + 19) * 0.56;
      cAmp[ci] = 0.78 + periodicHash2D(cx, cy, cellsX + cellsY, seed + 37) * 0.34;
    }
  }

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    const fy = v * cellsY;
    const cy = Math.floor(fy);
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const fx = u * cellsX;
      const cx = Math.floor(fx);
      let d1Sq = 9;
      let amp = 1;
      for (let oy = -1; oy <= 1; oy += 1) {
        const ncy = (cy + oy + cellsY) % cellsY;
        for (let ox = -1; ox <= 1; ox += 1) {
          const ncx = (cx + ox + cellsX) % cellsX;
          const ci = ncy * cellsX + ncx;
          const dx = fx - (cx + ox + jx[ci]);
          const dy = fy - (cy + oy + jy[ci]);
          const dSq = dx * dx + dy * dy;
          if (dSq < d1Sq) {
            d1Sq = dSq;
            amp = cAmp[ci];
          }
        }
      }
      const pebble = Math.exp(-d1Sq * 3.1) * amp;
      const finePore = (periodicValueNoise(u, v, 144, 144, 83) - 0.5) * 0.14;
      const skinFuzz = (periodicHash2D(x, y, size, 97) - 0.5) * 0.08;
      const gentleHide = (periodicValueNoise(u, v, 16, 16, 107) - 0.5) * 0.18;
      height[y * size + x] = clamp01(0.46 + (pebble - 0.45) * 0.36 + finePore + skinFuzz + gentleHide);
    }
  }
  return height;
}

export function createLeatheretteGrainTextures(maxAnisotropy = 4) {
  if (typeof document === "undefined") {
    const normalMap = makeFallbackTexture(128, 128, 255, 255, THREE.NoColorSpace);
    const roughnessTexture = makeFallbackTexture(210, 210, 210, 255, THREE.NoColorSpace);
    return { normalMap, roughnessTexture, dispose() { normalMap.dispose(); roughnessTexture.dispose(); } };
  }
  const size = MAP_MAX;
  const height = buildSoftFitMicroGrainField(size, 76, 76, 17);
  const roughBytes = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < size * size; i += 1) {
    const rByte = clampByte((0.78 + (1.0 - height[i]) * 0.12) * 255);
    const bi = i * 4;
    roughBytes[bi] = roughBytes[bi + 1] = roughBytes[bi + 2] = rByte;
    roughBytes[bi + 3] = 255;
  }
  const normalBytes = buildSobelNormalDataRect(height, size, size, 1.15, true, true);
  const normalMap = makePixelCanvasTexture(size, size, normalBytes, {
    colorSpace: THREE.NoColorSpace,
    repeat: [1.35, 1.35],
    maxAnisotropy,
  });
  const roughnessTexture = makePixelCanvasTexture(size, size, roughBytes, {
    colorSpace: THREE.NoColorSpace,
    repeat: [1.35, 1.35],
    maxAnisotropy,
  });
  return {
    normalMap,
    roughnessTexture,
    dispose() {
      normalMap.dispose();
      roughnessTexture.dispose();
    },
  };
}

export function createEarpadLeatheretteTextures(maxAnisotropy = 4) {
  if (typeof document === "undefined") {
    const normalMap = makeFallbackTexture(128, 128, 255, 255, THREE.NoColorSpace);
    const roughnessMap = makeFallbackTexture(216, 216, 216, 255, THREE.NoColorSpace);
    const aoMap = makeFallbackTexture(255, 255, 255, 255, THREE.NoColorSpace);
    return { normalMap, roughnessMap, aoMap, dispose() { normalMap.dispose(); roughnessMap.dispose(); aoMap.dispose(); } };
  }
  const size = MAP_MAX;
  const basePebble = buildSoftFitMicroGrainField(size, 112, 96, 41);
  const height = new Float32Array(size * size);
  const roughBytes = new Uint8ClampedArray(size * size * 4);
  const aoBytes = new Uint8ClampedArray(size * size * 4);

  for (let y = 0; y < size; y += 1) {
    const v = 1.0 - y / (size - 1);
    const innerWrinkleEnv = smoothstep(0.58, 0.76, v) * (1.0 - smoothstep(0.90, 0.96, v));
    const crestMask = smoothstep(0.24, 0.36, v) * (1.0 - smoothstep(0.52, 0.68, v));
    const innerGrooveAo = 1.0 - 0.16 * smoothstep(0.84, 0.99, v) - 0.18 * (1.0 - smoothstep(0.0, 0.07, v));

    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const warp = (periodicValueNoise(u, v, 6, 6, 131) - 0.5) * 0.24;
      const w1 = Math.sin((u * 9.0 + warp) * Math.PI * 2.0);
      const w2 = Math.sin((u * 15.0 - warp * 1.2 + 0.31) * Math.PI * 2.0);
      const w3 = Math.sin((u * 24.0 + warp * 0.6 + 0.17) * Math.PI * 2.0);
      const foldShape =
        0.50 * (0.5 + 0.5 * w1) +
        0.32 * (0.5 + 0.5 * w2) +
        0.18 * (0.5 + 0.5 * w3) -
        0.5;
      const wrinkleDelta = foldShape * innerWrinkleEnv * 0.36;

      const pebbleBlend = 0.65 + 0.35 * (1.0 - crestMask * 0.30);
      const idx = y * size + x;
      const h = clamp01(0.5 + (basePebble[idx] - 0.5) * pebbleBlend + wrinkleDelta);
      height[idx] = h;

      const creaseShadow = Math.max(0, -wrinkleDelta * 0.72);
      const aoByte = clampByte(clamp01(innerGrooveAo - creaseShadow * 0.34) * 255);
      const rByte = clampByte(clamp01(0.80 + (1.0 - h) * 0.12) * 255);

      const bi = idx * 4;
      roughBytes[bi] = roughBytes[bi + 1] = roughBytes[bi + 2] = rByte;
      roughBytes[bi + 3] = 255;
      aoBytes[bi] = aoBytes[bi + 1] = aoBytes[bi + 2] = aoByte;
      aoBytes[bi + 3] = 255;
    }
  }

  const normalBytes = buildSobelNormalDataRect(height, size, size, 1.35, true, false);
  const opts = {
    colorSpace: THREE.NoColorSpace,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    repeat: [4, 1],
    maxAnisotropy,
  };
  const normalMap = makePixelCanvasTexture(size, size, normalBytes, opts);
  const roughnessMap = makePixelCanvasTexture(size, size, roughBytes, opts);
  const aoMap = makePixelCanvasTexture(size, size, aoBytes, opts);
  return {
    normalMap,
    roughnessMap,
    aoMap,
    dispose() {
      normalMap.dispose();
      roughnessMap.dispose();
      aoMap.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// 3. 512x256 Directional Brushed Metal (Scarf Hinge & Vertical Slider)
// ---------------------------------------------------------------------------

export function createBrushedMetalTextures(maxAnisotropy = 4, verticalStreaks = false) {
  if (typeof document === "undefined") {
    const normalMap = makeFallbackTexture(128, 128, 255, 255, THREE.NoColorSpace);
    const roughnessMap = makeFallbackTexture(82, 82, 82, 255, THREE.NoColorSpace);
    return { normalMap, roughnessMap, dispose() { normalMap.dispose(); roughnessMap.dispose(); } };
  }
  const w = 512;
  const h = 256;
  const height = new Float32Array(w * h);
  const roughBytes = new Uint8ClampedArray(w * h * 4);

  for (let y = 0; y < h; y += 1) {
    const v = y / h;
    const rowStreak = periodicHash2D(0, y, h, verticalStreaks ? 211 : 101);
    for (let x = 0; x < w; x += 1) {
      const u = x / w;
      const colStreak = periodicHash2D(x, 0, w, 307);
      const val = verticalStreaks
        ? 0.42 * colStreak + 0.34 * periodicValueNoise(u, v, 192, 4, 313) + 0.24 * periodicValueNoise(u, v, 84, 2, 331)
        : 0.44 * rowStreak + 0.32 * periodicValueNoise(u, v, 4, 160, 109) + 0.24 * periodicValueNoise(u, v, 2, 64, 127);
      const idx = y * w + x;
      height[idx] = val;
      const rByte = clampByte((verticalStreaks ? 0.44 + (1.0 - val) * 0.14 : 0.22 + (1.0 - val) * 0.14) * 255);
      const bi = idx * 4;
      roughBytes[bi] = roughBytes[bi + 1] = roughBytes[bi + 2] = rByte;
      roughBytes[bi + 3] = 255;
    }
  }

  const normalBytes = buildSobelNormalDataRect(height, w, h, verticalStreaks ? 1.0 : 1.55, true, true);
  const opts = { colorSpace: THREE.NoColorSpace, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat: [2, 1], maxAnisotropy };
  const normalMap = makePixelCanvasTexture(w, h, normalBytes, opts);
  const roughnessMap = makePixelCanvasTexture(w, h, roughBytes, opts);
  return { normalMap, roughnessMap, dispose() { normalMap.dispose(); roughnessMap.dispose(); } };
}

// ---------------------------------------------------------------------------
// 4. 512x128 2-Column Perforated Metallic Mic Slot Grille
// ---------------------------------------------------------------------------

export function createMicGrilleTextures(maxAnisotropy = 4) {
  if (typeof document === "undefined") {
    const map = makeFallbackTexture(200, 200, 200, 255, THREE.SRGBColorSpace);
    const normalMap = makeFallbackTexture(128, 128, 255, 255, THREE.NoColorSpace);
    const roughnessMap = makeFallbackTexture(95, 95, 95, 255, THREE.NoColorSpace);
    return { map, normalMap, roughnessMap, dispose() { map.dispose(); normalMap.dispose(); roughnessMap.dispose(); } };
  }
  const w = 512;
  const h = 128;
  const mapBytes = new Uint8ClampedArray(w * h * 4);
  const roughBytes = new Uint8ClampedArray(w * h * 4);
  const height = new Float32Array(w * h);

  const aspect = w / h;
  const halfStraight = aspect - 1.0;
  const holeCols = 22;
  const holeSpacingX = (halfStraight * 2.0 * 0.92) / (holeCols - 1);
  const holeRowY = 0.285;
  const holeRx = 0.088;
  const holeRy = 0.132;

  for (let py = 0; py < h; py += 1) {
    const ny = ((py + 0.5) / h) * 2.0 - 1.0;
    for (let px = 0; px < w; px += 1) {
      const nx = (((px + 0.5) / w) * 2.0 - 1.0) * aspect;
      const clampedX = Math.max(-halfStraight, Math.min(halfStraight, nx));
      const dEdge = Math.hypot(nx - clampedX, ny);
      const brush = (periodicHash2D(0, py, h, 409) - 0.5) * 0.045 + (periodicValueNoise(px / w, py / h, 6, 96, 421) - 0.5) * 0.03;

      const inOuterRim = smoothstep(0.71, 0.75, dEdge);
      const inGutter = smoothstep(0.61, 0.68, dEdge) * (1.0 - inOuterRim);
      const rimCrown = Math.sin(clamp01((dEdge - 0.73) / 0.25) * Math.PI);

      let minHoleD = 9.0;
      if (dEdge < 0.72) {
        const startX = -halfStraight * 0.92;
        const cEst = Math.round((nx - startX) / holeSpacingX);
        for (let rowIdx = -1; rowIdx <= 1; rowIdx += 2) {
          const hy = rowIdx * holeRowY;
          for (let oc = -1; oc <= 1; oc += 1) {
            const ci = cEst + oc;
            if (ci < 0 || ci >= holeCols) continue;
            const hx = startX + ci * holeSpacingX;
            const hd = Math.hypot((nx - hx) / holeRx, (ny - hy) / holeRy);
            if (hd < minHoleD) minHoleD = hd;
          }
        }
      }

      const inHole = 1.0 - smoothstep(0.74, 1.02, minHoleD);
      const holeChamfer = (1.0 - smoothstep(0.92, 1.32, minHoleD)) * smoothstep(0.78, 1.00, minHoleD);

      let lum = 0.93 + brush + holeChamfer * 0.06;
      lum *= 1.0 - inGutter * 0.48;
      lum = lum * (1.0 - inOuterRim) + (0.86 + rimCrown * 0.11 + brush * 0.7) * inOuterRim;
      lum = lum * (1.0 - inHole) + 0.012 * inHole;

      let hf = 0.78 + brush * 0.6 + holeChamfer * 0.09;
      hf *= 1.0 - inGutter * 0.44;
      hf = hf * (1.0 - inOuterRim) + (0.84 + rimCrown * 0.16) * inOuterRim;
      hf = hf * (1.0 - inHole) + 0.015 * inHole;
      const idx = py * w + px;
      height[idx] = clamp01(hf);

      let rv = 0.32 + brush * 0.4 + inGutter * 0.34;
      rv = rv * (1.0 - inOuterRim) + (0.28 - rimCrown * 0.04) * inOuterRim;
      rv = rv * (1.0 - inHole) + 0.96 * inHole;

      const bi = idx * 4;
      const cB = clampByte(lum * 255);
      const rB = clampByte(rv * 255);
      mapBytes[bi] = mapBytes[bi + 1] = mapBytes[bi + 2] = cB;
      mapBytes[bi + 3] = 255;
      roughBytes[bi] = roughBytes[bi + 1] = roughBytes[bi + 2] = rB;
      roughBytes[bi + 3] = 255;
    }
  }

  const normalBytes = buildSobelNormalDataRect(height, w, h, 2.35, false, false);
  const opts = { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping, maxAnisotropy };
  const map = makePixelCanvasTexture(w, h, mapBytes, { ...opts, colorSpace: THREE.SRGBColorSpace });
  const normalMap = makePixelCanvasTexture(w, h, normalBytes, { ...opts, colorSpace: THREE.NoColorSpace });
  const roughnessMap = makePixelCanvasTexture(w, h, roughBytes, { ...opts, colorSpace: THREE.NoColorSpace });
  return { map, normalMap, roughnessMap, dispose() { map.dispose(); normalMap.dispose(); roughnessMap.dispose(); } };
}

// ---------------------------------------------------------------------------
// 5. 512px Clean Diagonal Acoustic Knit Scrim (+ radial cavity vignette)
// ---------------------------------------------------------------------------

export function createAcousticScrimCleanTexture(maxAnisotropy = 4) {
  if (typeof document === "undefined") {
    const colorTexture = makeFallbackTexture(190, 190, 194, 255, THREE.SRGBColorSpace);
    const normalMap = makeFallbackTexture(128, 128, 255, 255, THREE.NoColorSpace);
    return { colorTexture, normalMap, dispose() { colorTexture.dispose(); normalMap.dispose(); } };
  }
  const size = MAP_MAX;
  const colBytes = new Uint8ClampedArray(size * size * 4);
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) {
    const ny = (y / (size - 1)) * 2.0 - 1.0;
    for (let x = 0; x < size; x += 1) {
      const nx = (x / (size - 1)) * 2.0 - 1.0;
      const rad = Math.hypot(nx, ny);
      const vig = 1.0 - 0.56 * smoothstep(0.32, 0.98, rad);
      const d1 = Math.sin(((x + y) / 5.0) * Math.PI * 2.0);
      const d2 = Math.sin(((x - y) / 5.0) * Math.PI * 2.0);
      const pore = Math.pow(Math.max(0, 0.5 + 0.30 * d1 + 0.20 * d2), 0.78);
      const fuzz = (periodicHash2D(x, y, size, 619) - 0.5) * 0.08;
      const h = clamp01(0.14 + pore * 0.78 + fuzz);
      const idx = y * size + x;
      height[idx] = h;
      const b = clampByte(clamp01((0.40 + h * 0.56) * vig) * 255);
      const bi = idx * 4;
      colBytes[bi] = colBytes[bi + 1] = b;
      colBytes[bi + 2] = Math.min(255, b + 2);
      colBytes[bi + 3] = 255;
    }
  }
  const normalBytes = buildSobelNormalDataRect(height, size, size, 2.1, false, false);
  const opts = { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping, maxAnisotropy };
  const colorTexture = makePixelCanvasTexture(size, size, colBytes, { ...opts, colorSpace: THREE.SRGBColorSpace });
  const normalMap = makePixelCanvasTexture(size, size, normalBytes, { ...opts, colorSpace: THREE.NoColorSpace });
  return { colorTexture, normalMap, dispose() { colorTexture.dispose(); normalMap.dispose(); } };
}

// ---------------------------------------------------------------------------
// 6. Vector Clarendon Serif SONY Wordmark + Badges + Rim Silkscreen (<= 512px)
// ---------------------------------------------------------------------------

function drawSonyGlyphS(ctx, x, y, w, h) {
  const sx = (px) => x + px * w;
  const sy = (py) => y + py * h;
  ctx.beginPath();
  ctx.moveTo(sx(0.89), sy(0.01));
  ctx.lineTo(sx(0.89), sy(0.30));
  ctx.lineTo(sx(0.75), sy(0.30));
  ctx.bezierCurveTo(sx(0.72), sy(0.14), sx(0.61), sy(0.095), sx(0.46), sy(0.095));
  ctx.bezierCurveTo(sx(0.31), sy(0.095), sx(0.22), sy(0.145), sx(0.22), sy(0.225));
  ctx.bezierCurveTo(sx(0.22), sy(0.305), sx(0.30), sy(0.34), sx(0.47), sy(0.365));
  ctx.lineTo(sx(0.58), sy(0.38));
  ctx.bezierCurveTo(sx(0.83), sy(0.42), sx(0.95), sy(0.52), sx(0.95), sy(0.70));
  ctx.bezierCurveTo(sx(0.95), sy(0.90), sx(0.76), sy(1.015), sx(0.49), sy(1.015));
  ctx.bezierCurveTo(sx(0.35), sy(1.015), sx(0.23), sy(0.975), sx(0.175), sy(0.925));
  ctx.lineTo(sx(0.175), sy(0.99));
  ctx.lineTo(sx(0.045), sy(0.99));
  ctx.lineTo(sx(0.045), sy(0.67));
  ctx.lineTo(sx(0.19), sy(0.67));
  ctx.bezierCurveTo(sx(0.22), sy(0.84), sx(0.35), sy(0.91), sx(0.51), sy(0.91));
  ctx.bezierCurveTo(sx(0.67), sy(0.91), sx(0.77), sy(0.845), sx(0.77), sy(0.755));
  ctx.bezierCurveTo(sx(0.77), sy(0.66), sx(0.68), sy(0.615), sx(0.50), sy(0.59));
  ctx.lineTo(sx(0.38), sy(0.57));
  ctx.bezierCurveTo(sx(0.15), sy(0.53), sx(0.04), sy(0.43), sx(0.04), sy(0.265));
  ctx.bezierCurveTo(sx(0.04), sy(0.09), sx(0.22), sy(-0.015), sx(0.46), sy(-0.015));
  ctx.bezierCurveTo(sx(0.59), sy(-0.015), sx(0.695), sy(0.02), sx(0.76), sy(0.075));
  ctx.lineTo(sx(0.76), sy(0.01));
  ctx.closePath();
  ctx.fill();
}

function drawSonyGlyphO(ctx, x, y, w, h) {
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;
  ctx.beginPath();
  ctx.ellipse(cx, cy, w * 0.5, h * 0.515, 0, 0, Math.PI * 2, false);
  ctx.ellipse(cx, cy, w * 0.255, h * 0.39, 0, 0, Math.PI * 2, true);
  ctx.fill("evenodd");
}

function drawSonyGlyphN(ctx, x, y, w, h) {
  const sx = (px) => x + px * w;
  const sy = (py) => y + py * h;
  ctx.beginPath();
  ctx.moveTo(sx(0.0), sy(0.0));
  ctx.lineTo(sx(0.312), sy(0.0));
  ctx.lineTo(sx(0.803), sy(0.685));
  ctx.lineTo(sx(0.803), sy(0.125));
  ctx.lineTo(sx(0.678), sy(0.125));
  ctx.lineTo(sx(0.678), sy(0.0));
  ctx.lineTo(sx(1.0), sy(0.0));
  ctx.lineTo(sx(1.0), sy(0.125));
  ctx.lineTo(sx(0.909), sy(0.125));
  ctx.lineTo(sx(0.909), sy(1.0));
  ctx.lineTo(sx(0.755), sy(1.0));
  ctx.lineTo(sx(0.216), sy(0.255));
  ctx.lineTo(sx(0.216), sy(0.875));
  ctx.lineTo(sx(0.346), sy(0.875));
  ctx.lineTo(sx(0.346), sy(1.0));
  ctx.lineTo(sx(0.0), sy(1.0));
  ctx.lineTo(sx(0.0), sy(0.875));
  ctx.lineTo(sx(0.101), sy(0.875));
  ctx.lineTo(sx(0.101), sy(0.125));
  ctx.lineTo(sx(0.0), sy(0.125));
  ctx.closePath();
  ctx.fill();
}

function drawSonyGlyphY(ctx, x, y, w, h) {
  const sx = (px) => x + px * w;
  const sy = (py) => y + py * h;
  ctx.beginPath();
  ctx.moveTo(sx(0.0), sy(0.0));
  ctx.lineTo(sx(0.415), sy(0.0));
  ctx.lineTo(sx(0.415), sy(0.125));
  ctx.lineTo(sx(0.32), sy(0.125));
  ctx.lineTo(sx(0.535), sy(0.485));
  ctx.lineTo(sx(0.73), sy(0.125));
  ctx.lineTo(sx(0.625), sy(0.125));
  ctx.lineTo(sx(0.625), sy(0.0));
  ctx.lineTo(sx(1.0), sy(0.0));
  ctx.lineTo(sx(1.0), sy(0.125));
  ctx.lineTo(sx(0.89), sy(0.125));
  ctx.lineTo(sx(0.605), sy(0.605));
  ctx.lineTo(sx(0.605), sy(0.875));
  ctx.lineTo(sx(0.755), sy(0.875));
  ctx.lineTo(sx(0.755), sy(1.0));
  ctx.lineTo(sx(0.245), sy(1.0));
  ctx.lineTo(sx(0.245), sy(0.875));
  ctx.lineTo(sx(0.395), sy(0.875));
  ctx.lineTo(sx(0.395), sy(0.605));
  ctx.lineTo(sx(0.105), sy(0.125));
  ctx.lineTo(sx(0.0), sy(0.125));
  ctx.closePath();
  ctx.fill();
}

export function createSonyWordmarkTexture(accentHexColor = "#ffffff", rotationDirection = -1) {
  return createConfiguredCanvasTexture(
    192,
    512,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(rotationDirection * (Math.PI / 2));

      const spanW = h * 0.86;
      const capH = w * 0.56;
      const wS = spanW * 0.195;
      const wO = spanW * 0.225;
      const wN = spanW * 0.212;
      const wY = spanW * 0.215;
      const gapSO = spanW * 0.044;
      const gapON = spanW * 0.048;
      const gapNY = spanW * 0.032;
      const totalW = wS + gapSO + wO + gapON + wN + gapNY + wY;
      let cursorX = -totalW * 0.5;
      const topY = -capH * 0.5;

      ctx.fillStyle = accentHexColor;
      drawSonyGlyphS(ctx, cursorX, topY, wS, capH);
      cursorX += wS + gapSO;
      drawSonyGlyphO(ctx, cursorX, topY, wO, capH);
      cursorX += wO + gapON;
      drawSonyGlyphN(ctx, cursorX, topY, wN, capH);
      cursorX += wN + gapNY;
      drawSonyGlyphY(ctx, cursorX, topY, wY, capH);
      ctx.restore();
    },
    { colorSpace: THREE.SRGBColorSpace, maxAnisotropy: 8 },
  );
}

export function createHeadbandBadgeTexture(channelLetter = "R", badgeColor = "#c8463e", textColor = null) {
  return createConfiguredCanvasTexture(
    256,
    256,
    (ctx, size) => {
      ctx.clearRect(0, 0, size, size);
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = badgeColor;
      ctx.fill();

      ctx.fillStyle = textColor || (channelLetter === "L" ? "#18191c" : "#f5f0ec");
      ctx.font = '700 132px -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(channelLetter, size / 2, size / 2 + 5);
    },
    { colorSpace: THREE.SRGBColorSpace, maxAnisotropy: 8 },
  );
}

export function createRimLabelTexture(labelType = "ncamb", labelHexColor = "#ffffff") {
  return createConfiguredCanvasTexture(
    512,
    160,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = labelHexColor;
      ctx.fillStyle = labelHexColor;

      if (labelType === "power") {
        const powerCenterX = w * 0.36;
        const centerY = h / 2;
        ctx.lineWidth = 12.5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.arc(powerCenterX, centerY + 4, 34, -Math.PI * 0.28, Math.PI * 1.28, false);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(powerCenterX, centerY - 38);
        ctx.lineTo(powerCenterX, centerY + 2);
        ctx.stroke();

        const bluetoothCenterX = w * 0.66;
        ctx.lineWidth = 9.5;
        ctx.beginPath();
        ctx.moveTo(bluetoothCenterX, centerY - 34);
        ctx.lineTo(bluetoothCenterX, centerY + 34);
        ctx.lineTo(bluetoothCenterX + 23, centerY + 14);
        ctx.lineTo(bluetoothCenterX - 18, centerY - 14);
        ctx.moveTo(bluetoothCenterX - 18, centerY + 14);
        ctx.lineTo(bluetoothCenterX + 23, centerY - 14);
        ctx.lineTo(bluetoothCenterX, centerY - 34);
        ctx.stroke();
      } else {
        ctx.font = '700 74px -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("NC/AMB", w / 2, h / 2 + 2);
      }
    },
    { colorSpace: THREE.SRGBColorSpace, maxAnisotropy: 8 },
  );
}

// ---------------------------------------------------------------------------
// 7. Contact AO Halo Masks & 12-Pin Champagne-Gold USB-C Tongue Maps
// ---------------------------------------------------------------------------

export function createContactAoRingTexture(innerFrac = 0.56, maxAnisotropy = 4) {
  const size = 128;
  if (typeof document === "undefined") {
    return makeFallbackTexture(0, 0, 0, 128, THREE.SRGBColorSpace);
  }
  const bytes = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    const ny = ((y + 0.5) / size) * 2.0 - 1.0;
    for (let x = 0; x < size; x += 1) {
      const nx = ((x + 0.5) / size) * 2.0 - 1.0;
      const r = Math.hypot(nx, ny);
      let a = 0;
      if (r <= innerFrac) {
        a = smoothstep(Math.max(0.0, innerFrac - 0.14), innerFrac, r);
      } else {
        const t = clamp01((r - innerFrac) / Math.max(1e-4, 0.96 - innerFrac));
        a = Math.pow(1.0 - t, 2.65);
      }
      const bi = (y * size + x) * 4;
      bytes[bi] = bytes[bi + 1] = bytes[bi + 2] = 0;
      bytes[bi + 3] = clampByte(a * 255);
    }
  }
  return makePixelCanvasTexture(size, size, bytes, {
    colorSpace: THREE.SRGBColorSpace,
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    maxAnisotropy,
  });
}

export function createStadiumAoTexture(patchL, patchW, innerL, innerW, maxAnisotropy = 4) {
  if (typeof document === "undefined") {
    return makeFallbackTexture(0, 0, 0, 128, THREE.SRGBColorSpace);
  }
  const w = 128;
  const h = 64;
  const bytes = new Uint8ClampedArray(w * h * 4);
  const halfL = patchL * 0.5;
  const halfW = patchW * 0.5;
  const inHalfW = innerW * 0.5;
  const inHalfStraight = Math.max(0.0001, (innerL - innerW) * 0.5);
  const maxMargin = Math.max(0.0005, Math.min(halfL - innerL * 0.5, halfW - inHalfW));

  for (let py = 0; py < h; py += 1) {
    const ly = (((py + 0.5) / h) * 2.0 - 1.0) * halfW;
    for (let px = 0; px < w; px += 1) {
      const lx = (((px + 0.5) / w) * 2.0 - 1.0) * halfL;
      const clampedX = Math.max(-inHalfStraight, Math.min(inHalfStraight, lx));
      const sd = Math.hypot(lx - clampedX, ly) - inHalfW;
      let a = 0;
      if (sd <= 0) {
        a = smoothstep(-inHalfW * 0.45, 0, sd);
      } else {
        a = Math.pow(1.0 - clamp01(sd / maxMargin), 1.75);
      }
      const bi = (py * w + px) * 4;
      bytes[bi] = bytes[bi + 1] = bytes[bi + 2] = 0;
      bytes[bi + 3] = clampByte(a * 255);
    }
  }
  return makePixelCanvasTexture(w, h, bytes, {
    colorSpace: THREE.SRGBColorSpace,
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    maxAnisotropy,
  });
}

export function createUsbCTonguePinTextures(maxAnisotropy = 4) {
  if (typeof document === "undefined") {
    const broadMap = makeFallbackTexture(28, 28, 30, 255, THREE.SRGBColorSpace);
    const tipMap = makeFallbackTexture(28, 28, 30, 255, THREE.SRGBColorSpace);
    return { broadMap, tipMap, dispose() { broadMap.dispose(); tipMap.dispose(); } };
  }
  const makePinBytes = (w, h, isTip) => {
    const bytes = new Uint8ClampedArray(w * h * 4);
    const pinCount = 12;
    const marginX = 0.08;
    const pitch = (1.0 - marginX * 2.0) / pinCount;
    const padHalfW = pitch * 0.34;
    for (let py = 0; py < h; py += 1) {
      const v = (py + 0.5) / h;
      for (let px = 0; px < w; px += 1) {
        const u = (px + 0.5) / w;
        let r = 22, g = 23, b = 26;
        const localU = u - marginX;
        if (localU >= 0 && localU <= 1.0 - marginX * 2.0) {
          const ci = Math.min(pinCount - 1, Math.floor(localU / pitch));
          const cx = marginX + (ci + 0.5) * pitch;
          const dx = Math.abs(u - cx);
          const isOuterGnd = ci === 0 || ci === pinCount - 1;
          if (dx <= padHalfW) {
            const edgeShade = 1.0 - 0.14 * Math.pow(dx / padHalfW, 2.0);
            const inBroad = !isTip && v >= (isOuterGnd ? 0.08 : 0.16) && v <= 0.96;
            const inTip = isTip && (v <= 0.32 || v >= 0.68);
            if (inBroad || inTip) {
              const brush = (periodicHash2D(px, 0, w, 709) - 0.5) * 14;
              r = clampByte(234 * edgeShade + brush);
              g = clampByte(198 * edgeShade + brush * 0.85);
              b = clampByte(120 * edgeShade + brush * 0.55);
            }
          }
        }
        const bi = (py * w + px) * 4;
        bytes[bi] = r;
        bytes[bi + 1] = g;
        bytes[bi + 2] = b;
        bytes[bi + 3] = 255;
      }
    }
    return bytes;
  };
  const opts = { colorSpace: THREE.SRGBColorSpace, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping, maxAnisotropy };
  const broadMap = makePixelCanvasTexture(256, 64, makePinBytes(256, 64, false), opts);
  const tipMap = makePixelCanvasTexture(256, 32, makePinBytes(256, 32, true), opts);
  return { broadMap, tipMap, dispose() { broadMap.dispose(); tipMap.dispose(); } };
}

// ---------------------------------------------------------------------------
// 8. 512px Carry Case Woven Basket-Linen, Molded Felt, Elastic Knit & SONY Strap
// ---------------------------------------------------------------------------

function makeCaseTex(w, h, fillFn, colorSpace, rx = 1, ry = 1, aniso = 4) {
  let tex;
  if (typeof document !== "undefined") {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext("2d");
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
  tex.repeat.set(rx, ry);
  tex.anisotropy = Math.min(8, aniso);
  tex.needsUpdate = true;
  return tex;
}

function buildWovenBasketScalarData(size = MAP_MAX) {
  const height = new Float32Array(size * size);
  const warpMask = new Float32Array(size * size);
  const slubField = new Float32Array(size * size);
  const aoField = new Float32Array(size * size);
  const roughData = new Uint8Array(size * size * 4);
  const pitch = 3; // matches V2 pitch=6 at 1024px -> crisp balanced basket-linen at 512px
  const yarnCount = Math.floor(size / pitch);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    const iy = Math.floor(y / pitch);
    const fyRaw = (y % pitch) / pitch;
    const weftTint = periodicHash2D(iy, 13, yarnCount, 31) - 0.5;
    const weftW = 0.86 + (periodicHash2D(iy, 29, yarnCount, 47) - 0.5) * 0.16;

    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const ix = Math.floor(x / pitch);
      const fxRaw = (x % pitch) / pitch;
      const warpTint = periodicHash2D(ix, 7, yarnCount, 19) - 0.5;
      const warpW = 0.86 + (periodicHash2D(ix, 17, yarnCount, 41) - 0.5) * 0.16;

      const warpCrown = Math.sqrt(Math.max(0, 1.0 - Math.pow((Math.abs(fxRaw - 0.5) * 2.0) / warpW, 2.0)));
      const weftCrown = Math.sqrt(Math.max(0, 1.0 - Math.pow((Math.abs(fyRaw - 0.5) * 2.0) / weftW, 2.0)));
      const isWarpOver = ((ix + iy) & 1) === 0;
      const overH = isWarpOver ? warpCrown : weftCrown;
      const underH = (isWarpOver ? weftCrown : warpCrown) * 0.62;
      const weaveH = Math.max(overH, underH);

      const pxHash = periodicHash2D(x, y, size, 71) - 0.5;
      const fiberAlong = isWarpOver
        ? periodicValueNoise(u, v, 128, 48, 83) - 0.5
        : periodicValueNoise(u, v, 48, 128, 89) - 0.5;
      const fineSpeck = periodicValueNoise(u, v, 160, 160, 97) - 0.5;
      const yarnBias = isWarpOver ? warpTint : weftTint;

      const hClamped = clamp01(0.24 + weaveH * 0.58 + fiberAlong * 0.14 + fineSpeck * 0.10 + pxHash * 0.08);
      const idx = y * size + x;
      height[idx] = hClamped;
      warpMask[idx] = clamp01((isWarpOver ? 0.60 : 0.40) + yarnBias * 0.24 + fiberAlong * 0.16);
      slubField[idx] = clamp01(0.50 + yarnBias * 0.28 + fineSpeck * 0.28 + pxHash * 0.20);
      aoField[idx] = Math.max(0.86, Math.min(1.0, 0.88 + weaveH * 0.12));

      const rByte = clampByte((0.88 + (1.0 - hClamped) * 0.10) * 255);
      const bi = idx * 4;
      roughData[bi] = roughData[bi + 1] = roughData[bi + 2] = rByte;
      roughData[bi + 3] = 255;
    }
  }

  return { normalData: buildSobelNormalDataRect(height, size, size, 2.0, true, true), roughData, warpMask, slubField, aoField, size };
}

function buildWovenColorData(scalars, preset) {
  const { size, warpMask, slubField, aoField } = scalars;
  const out = new Uint8Array(size * size * 4);
  const base = preset.caseFabricBaseRgb;
  const warp = preset.caseFabricWarpRgb;
  const weft = preset.caseFabricWeftRgb;
  const fleck = preset.caseFabricFleckRgb;

  for (let i = 0; i < size * size; i += 1) {
    const slub = slubField[i];
    const ao = aoField[i];
    let col = mixRgb(weft, warp, warpMask[i]);
    col = mixRgb(col, base, 0.22);
    if (slub > 0.62) {
      col = mixRgb(col, fleck, Math.min(1, (slub - 0.62) * 1.45) * 0.42);
    } else if (slub < 0.38) {
      col = mixRgb(col, weft, Math.min(1, (0.38 - slub) * 1.35) * 0.32);
    }
    const bi = i * 4;
    out[bi] = clampByte(col[0] * ao);
    out[bi + 1] = clampByte(col[1] * ao);
    out[bi + 2] = clampByte(col[2] * ao);
    out[bi + 3] = 255;
  }
  return out;
}

function buildMoldedFeltScalarData(size = MAP_MAX) {
  const height = new Float32Array(size * size);
  const fiberMix = new Float32Array(size * size);
  const roughData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const baseNoise =
        0.50 * periodicValueNoise(u, v, 20, 20, 211) +
        0.30 * periodicValueNoise(u, v, 48, 48, 223) +
        0.20 * periodicValueNoise(u, v, 112, 112, 239);
      const idx = y * size + x;
      height[idx] = 0.36 + baseNoise * 0.28;
      fiberMix[idx] = 0.35 + baseNoise * 0.30;
    }
  }

  const fiberCount = 4500;
  for (let k = 0; k < fiberCount; k += 1) {
    const cx = periodicHash2D(k, 7, 65521, 307) * size;
    const cy = periodicHash2D(k, 19, 65521, 311) * size;
    const ang = periodicHash2D(k, 31, 65521, 313) * Math.PI * 2;
    const len = 3 + periodicHash2D(k, 43, 65521, 317) * 8;
    const curve = (periodicHash2D(k, 59, 65521, 331) - 0.5) * 0.48;
    const tone = periodicHash2D(k, 71, 65521, 337);
    const dh = tone > 0.5 ? 0.16 : -0.11;
    const df = tone > 0.5 ? 0.36 : -0.29;
    const steps = Math.ceil(len);
    const dxBase = Math.cos(ang);
    const dyBase = Math.sin(ang);

    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      const bend = Math.sin(t * Math.PI) * curve * len;
      const px = ((Math.floor(cx + dxBase * s - dyBase * bend) % size) + size) % size;
      const py = ((Math.floor(cy + dyBase * s + dxBase * bend) % size) + size) % size;
      const idx = py * size + px;
      const fade = Math.sin(t * Math.PI);
      height[idx] = clamp01(height[idx] + dh * fade);
      fiberMix[idx] = clamp01(fiberMix[idx] + df * fade);
    }
  }

  for (let i = 0; i < size * size; i += 1) {
    const rByte = clampByte((0.91 + (1.0 - height[i]) * 0.08) * 255);
    const bi = i * 4;
    roughData[bi] = roughData[bi + 1] = roughData[bi + 2] = rByte;
    roughData[bi + 3] = 255;
  }

  return { normalData: buildSobelNormalDataRect(height, size, size, 1.7, true, true), roughData, fiberMix, size };
}

function buildMoldedFeltColorData(scalars, preset) {
  const { size, fiberMix } = scalars;
  const out = new Uint8Array(size * size * 4);
  const base = preset.caseFeltBaseRgb;
  const light = preset.caseFeltFiberRgb;
  const dark = preset.caseFeltDarkRgb;
  for (let i = 0; i < size * size; i += 1) {
    const t = fiberMix[i];
    const col = t >= 0.5 ? mixRgb(base, light, (t - 0.5) * 2.0) : mixRgb(dark, base, t * 2.0);
    const bi = i * 4;
    out[bi] = clampByte(col[0]);
    out[bi + 1] = clampByte(col[1]);
    out[bi + 2] = clampByte(col[2]);
    out[bi + 3] = 255;
  }
  return out;
}

function buildGrosgrainStrapScalarData(size = 256) {
  const height = new Float32Array(size * size);
  const ribMask = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const fine = 0.5 + 0.14 * Math.sin((x / 2.5) * Math.PI * 2) * Math.sin((y / 2.5) * Math.PI * 2);
      const fiber = (periodicValueNoise(u, v, 64, 64, 401) - 0.5) * 0.24 + (periodicHash2D(x, y, size, 409) - 0.5) * 0.12;
      height[y * size + x] = clamp01(fine + fiber);
      ribMask[y * size + x] = clamp01(0.5 + fiber * 1.4);
    }
  }
  return { normalData: buildSobelNormalDataRect(height, size, size, 0.72, true, true), ribMask, size };
}

function buildElasticPocketScalarData(size = 256) {
  const height = new Float32Array(size * size);
  const ribMask = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const rib = Math.pow(0.5 + 0.5 * Math.sin((x / 5.0) * Math.PI * 2), 0.72);
      const course = 0.5 + 0.5 * Math.sin((y / 3.0) * Math.PI * 2);
      height[y * size + x] = clamp01(0.14 + 0.72 * rib + 0.10 * course);
      ribMask[y * size + x] = rib;
    }
  }
  return { normalData: buildSobelNormalDataRect(height, size, size, 2.8, true, true), ribMask, size };
}

function buildRibbedColorData(scalars, baseRgb, ribRgb) {
  const { size, ribMask } = scalars;
  const out = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i += 1) {
    const col = mixRgb(baseRgb, ribRgb, ribMask[i]);
    const bi = i * 4;
    out[bi] = clampByte(col[0]);
    out[bi + 1] = clampByte(col[1]);
    out[bi + 2] = clampByte(col[2]);
    out[bi + 3] = 255;
  }
  return out;
}

function createDebossedSonyStrapTexture(preset, maxAnisotropy = 4) {
  const w = 128;
  const h = 512;
  if (typeof document === "undefined") {
    const d = new Uint8Array([preset.caseStrapRgb[0], preset.caseStrapRgb[1], preset.caseStrapRgb[2], 255]);
    const t = new THREE.DataTexture(d, 1, 1, THREE.RGBAFormat);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d");
  const [br, bg, bb] = preset.caseStrapRgb;
  const [rr, rg, rb] = preset.caseStrapRibRgb;
  const [dr, dg, db] = preset.caseStrapDebossRgb;

  ctx.fillStyle = `rgb(${br},${bg},${bb})`;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = `rgba(${rr},${rg},${rb},0.16)`;
  for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);

  ctx.strokeStyle = `rgba(${dr},${dg},${db},0.22)`;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(7, 0); ctx.lineTo(7, h);
  ctx.moveTo(w - 7, 0); ctx.lineTo(w - 7, h);
  ctx.stroke();

  ctx.save();
  ctx.translate(w * 0.5, h * 0.50);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '900 46px "Rockwell", "Georgia", "Times New Roman", serif';
  ctx.fillStyle = `rgba(${Math.min(255, rr + 14)},${Math.min(255, rg + 14)},${Math.min(255, rb + 14)},0.22)`;
  ctx.fillText("S O N Y", 1, 1);
  ctx.fillStyle = `rgba(${dr},${dg},${db},0.68)`;
  ctx.fillText("S O N Y", 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createDebossedSonyStrapNormalMap(maxAnisotropy = 4) {
  const w = 128;
  const h = 512;
  if (typeof document === "undefined") {
    return makeFallbackTexture(128, 128, 255, 255, THREE.NoColorSpace);
  }
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "#c8c8c8";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#dedede";
  for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);

  ctx.strokeStyle = "#525252";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(7, 0); ctx.lineTo(7, h);
  ctx.moveTo(w - 7, 0); ctx.lineTo(w - 7, h);
  ctx.stroke();

  ctx.save();
  ctx.translate(w * 0.5, h * 0.50);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '900 46px "Rockwell", "Georgia", "Times New Roman", serif';
  ctx.shadowColor = "#181818";
  ctx.shadowBlur = 2.5;
  ctx.fillStyle = "#181818";
  ctx.fillText("S O N Y", 0, 0);
  ctx.restore();

  const img = ctx.getImageData(0, 0, w, h).data;
  const height = new Float32Array(w * h);
  for (let i = 0; i < w * h; i += 1) height[i] = img[i * 4] / 255;
  const normalData = buildSobelNormalDataRect(height, w, h, 3.0, false, false);
  return makePixelCanvasTexture(w, h, normalData, {
    colorSpace: THREE.NoColorSpace,
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    maxAnisotropy,
  });
}

export function createCaseTextures(presets, maxAniso = 4) {
  const twillScalars = buildWovenBasketScalarData(MAP_MAX);
  const feltScalars = buildMoldedFeltScalarData(MAP_MAX);
  const strapScalars = buildGrosgrainStrapScalarData(256);
  const pocketScalars = buildElasticPocketScalarData(256);

  const twillNormalMap = makeCaseTex(MAP_MAX, MAP_MAX, (d) => d.set(twillScalars.normalData), THREE.NoColorSpace, 1, 1, maxAniso);
  const twillRoughnessMap = makeCaseTex(MAP_MAX, MAP_MAX, (d) => d.set(twillScalars.roughData), THREE.NoColorSpace, 1, 1, maxAniso);
  const feltNormalMap = makeCaseTex(MAP_MAX, MAP_MAX, (d) => d.set(feltScalars.normalData), THREE.NoColorSpace, 2.4, 2.4, maxAniso);
  const feltRoughnessMap = makeCaseTex(MAP_MAX, MAP_MAX, (d) => d.set(feltScalars.roughData), THREE.NoColorSpace, 2.4, 2.4, maxAniso);
  const strapNormalMap = makeCaseTex(256, 256, (d) => d.set(strapScalars.normalData), THREE.NoColorSpace, 2.0, 2.0, maxAniso);
  const pocketNormalMap = makeCaseTex(256, 256, (d) => d.set(pocketScalars.normalData), THREE.NoColorSpace, 1.5, 1.5, maxAniso);
  const wristStrapNormalMap = createDebossedSonyStrapNormalMap(maxAniso);

  const perFinish = {};
  const owned = [twillNormalMap, twillRoughnessMap, feltNormalMap, feltRoughnessMap, strapNormalMap, wristStrapNormalMap, pocketNormalMap];

  for (const [key, preset] of Object.entries(presets)) {
    const twillCol = buildWovenColorData(twillScalars, preset);
    const feltCol = buildMoldedFeltColorData(feltScalars, preset);
    const strapCol = buildRibbedColorData(strapScalars, preset.caseStrapRgb, preset.caseStrapRibRgb);
    const pocketCol = buildRibbedColorData(pocketScalars, preset.casePocketBaseRgb, preset.casePocketRibRgb);

    const fabricMap = makeCaseTex(MAP_MAX, MAP_MAX, (d) => d.set(twillCol), THREE.SRGBColorSpace, 1, 1, maxAniso);
    const feltMap = makeCaseTex(MAP_MAX, MAP_MAX, (d) => d.set(feltCol), THREE.SRGBColorSpace, 2.4, 2.4, maxAniso);
    const strapMap = makeCaseTex(256, 256, (d) => d.set(strapCol), THREE.SRGBColorSpace, 2.0, 2.0, maxAniso);
    const pocketMap = makeCaseTex(256, 256, (d) => d.set(pocketCol), THREE.SRGBColorSpace, 1.5, 1.5, maxAniso);
    const wristStrapMap = createDebossedSonyStrapTexture(preset, maxAniso);

    perFinish[key] = { fabricMap, feltMap, strapMap, pocketMap, wristStrapMap };
    owned.push(fabricMap, feltMap, strapMap, pocketMap, wristStrapMap);
  }

  return {
    twillNormalMap,
    twillRoughnessMap,
    feltNormalMap,
    feltRoughnessMap,
    strapNormalMap,
    wristStrapNormalMap,
    pocketNormalMap,
    perFinish,
    dispose() {
      for (const t of owned) t.dispose();
    },
  };
}
