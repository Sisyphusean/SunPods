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

export function createSoftTouchResinTextures(maxAnisotropy = 4, roughRange = [0.36, 0.48]) {
  if (typeof document === "undefined") {
    const normalMap = makeFallbackTexture(128, 128, 255, 255, THREE.NoColorSpace);
    const roughnessMap = makeFallbackTexture(107, 107, 107, 255, THREE.NoColorSpace);
    return { normalMap, roughnessMap, dispose() { normalMap.dispose(); roughnessMap.dispose(); } };
  }
  const size = MAP_MAX;
  const height = new Float32Array(size * size);
  const roughBytes = new Uint8ClampedArray(size * size * 4);
  // Ultra-refined soft-touch polymer: subtle micro-stipple normal + smooth satin roughness across pores.
  // Pore crowns sit at ~0.36, micro-valleys ~0.48 so specular highlights glide cleanly (zero frost).
  const R_PORE = 0.41;
  const R_VALLEY = 0.44;

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const h =
        0.06 * periodicHash2D(x, y, size, 11) +
        0.22 * periodicValueNoise(u, v, 192, 192, 23) +
        0.22 * periodicValueNoise(u, v, 128, 128, 37) +
        0.22 * periodicValueNoise(u, v, 64, 64, 53) +
        0.18 * periodicValueNoise(u, v, 32, 32, 71) +
        0.10 * periodicValueNoise(u, v, 12, 12, 89);
      const idx = y * size + x;
      height[idx] = h;
      const poreMask = smoothstep(0.30, 0.70, h);
      const mottle = (periodicValueNoise(u, v, 12, 12, 131) - 0.5) * 0.03;
      const rByte = clampByte(clamp01(R_VALLEY - (R_VALLEY - R_PORE) * poreMask + mottle) * 255);
      const bi = idx * 4;
      roughBytes[bi] = rByte;
      roughBytes[bi + 1] = rByte;
      roughBytes[bi + 2] = rByte;
      roughBytes[bi + 3] = 255;
    }
  }

  const normalBytes = buildSobelNormalDataRect(height, size, size, 0.72, true, true);
  const normalMap = makePixelCanvasTexture(size, size, normalBytes, {
    colorSpace: THREE.NoColorSpace,
    repeat: [5, 5],
    maxAnisotropy,
  });
  const roughnessMap = makePixelCanvasTexture(size, size, roughBytes, {
    colorSpace: THREE.NoColorSpace,
    repeat: [5, 5],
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

function buildSoftFitMicroGrainField(size = MAP_MAX, cellsX = 56, cellsY = 56, seed = 17) {
  const height = new Float32Array(size * size);
  const jx = new Float32Array(cellsX * cellsY);
  const jy = new Float32Array(cellsX * cellsY);
  const cAmp = new Float32Array(cellsX * cellsY);
  for (let cy = 0; cy < cellsY; cy += 1) {
    for (let cx = 0; cx < cellsX; cx += 1) {
      const ci = cy * cellsX + cx;
      jx[ci] = 0.16 + periodicHash2D(cx, cy, cellsX, seed) * 0.68;
      jy[ci] = 0.16 + periodicHash2D(cx, cy, cellsY, seed + 19) * 0.68;
      cAmp[ci] = 0.72 + periodicHash2D(cx, cy, cellsX + cellsY, seed + 37) * 0.40;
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
      let d1 = 9;
      let d2 = 9;
      let amp = 1;
      for (let oy = -1; oy <= 1; oy += 1) {
        const ncy = (cy + oy + cellsY) % cellsY;
        for (let ox = -1; ox <= 1; ox += 1) {
          const ncx = (cx + ox + cellsX) % cellsX;
          const ci = ncy * cellsX + ncx;
          const dx = fx - (cx + ox + jx[ci]);
          const dy = fy - (cy + oy + jy[ci]);
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < d1) {
            d2 = d1;
            d1 = d;
            amp = cAmp[ci];
          } else if (d < d2) {
            d2 = d;
          }
        }
      }
      // d2 - d1 is 0 in the pebble valleys (cell borders) and grows toward the rounded crown
      const ridge = clamp01((d2 - d1) * 2.1);
      const pebble = Math.pow(ridge, 0.55) * amp;
      const microGrain = (periodicValueNoise(u, v, 192, 192, 83) - 0.5) * 0.03;
      const skinFuzz = (periodicHash2D(x, y, size, 97) - 0.5) * 0.015;
      const gentleHide = (periodicValueNoise(u, v, 14, 14, 107) - 0.5) * 0.08;
      height[y * size + x] = clamp01(0.14 + pebble * 0.62 + microGrain + skinFuzz + gentleHide);
    }
  }
  return height;
}

export function createLeatheretteGrainTextures(maxAnisotropy = 4) {
  if (typeof document === "undefined") {
    const emptyNorm = makeFallbackTexture(128, 128, 255, 255, THREE.NoColorSpace);
    const emptyBump = makeFallbackTexture(128, 128, 128, 255, THREE.NoColorSpace);
    const emptyRough = makeFallbackTexture(107, 107, 107, 255, THREE.NoColorSpace);
    return {
      normalMap: emptyNorm,
      bumpTexture: emptyBump,
      roughnessTexture: emptyRough,
      dispose() {
        emptyNorm.dispose();
        emptyBump.dispose();
        emptyRough.dispose();
      },
    };
  }
  const size = MAP_MAX;
  // Pebbled leatherette grain: ~56 jittered pebbles across the tile (reads as real synthetic hide)
  const height = buildSoftFitMicroGrainField(size, 56, 56, 17);
  const bumpBytes = new Uint8ClampedArray(size * size * 4);
  const roughBytes = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < size * size; i += 1) {
    const h = height[i];
    const bi = i * 4;
    const bByte = clampByte(h * 255);
    bumpBytes[bi] = bumpBytes[bi + 1] = bumpBytes[bi + 2] = bByte;
    bumpBytes[bi + 3] = 255;
    // Supple leatherette: satin peaks ~0.34, soft valleys ~0.50 (subtle smooth variation)
    const rByte = clampByte((0.48 - 0.08 * smoothstep(0.20, 0.80, h)) * 255);
    roughBytes[bi] = roughBytes[bi + 1] = roughBytes[bi + 2] = rByte;
    roughBytes[bi + 3] = 255;
  }
  const normalBytes = buildSobelNormalDataRect(height, size, size, 0.70, true, true);
  const normalMap = makePixelCanvasTexture(size, size, normalBytes, {
    colorSpace: THREE.NoColorSpace,
    repeat: [1.2, 1.2],
    maxAnisotropy,
  });
  const bumpTexture = makePixelCanvasTexture(size, size, bumpBytes, {
    colorSpace: THREE.NoColorSpace,
    repeat: [1.2, 1.2],
    maxAnisotropy,
  });
  const roughnessTexture = makePixelCanvasTexture(size, size, roughBytes, {
    colorSpace: THREE.NoColorSpace,
    repeat: [1.2, 1.2],
    maxAnisotropy,
  });
  return {
    normalMap,
    bumpTexture,
    roughnessTexture,
    dispose() {
      normalMap.dispose();
      bumpTexture.dispose();
      roughnessTexture.dispose();
    },
  };
}

export function createEarpadLeatheretteTextures(maxAnisotropy = 4) {
  if (typeof document === "undefined") {
    const normalMap = makeFallbackTexture(128, 128, 255, 255, THREE.NoColorSpace);
    const roughnessMap = makeFallbackTexture(107, 107, 107, 255, THREE.NoColorSpace);
    const aoMap = makeFallbackTexture(255, 255, 255, 255, THREE.NoColorSpace);
    return { normalMap, roughnessMap, aoMap, dispose() { normalMap.dispose(); roughnessMap.dispose(); aoMap.dispose(); } };
  }
  const size = MAP_MAX;
  // Pebbled leatherette grain (repeat 4x1 around cushion: round enough pebbles + radial creases)
  const basePebble = buildSoftFitMicroGrainField(size, 96, 54, 41);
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
      // Supple leatherette earpad: satin peaks ~0.34, soft valleys ~0.50 (creases sit in the valleys)
      const rVal = clamp01(0.48 - 0.08 * smoothstep(0.20, 0.80, h) + creaseShadow * 0.04);
      const rByte = clampByte(rVal * 255);

      const bi = idx * 4;
      roughBytes[bi] = roughBytes[bi + 1] = roughBytes[bi + 2] = rByte;
      roughBytes[bi + 3] = 255;
      aoBytes[bi] = aoBytes[bi + 1] = aoBytes[bi + 2] = aoByte;
      aoBytes[bi + 3] = 255;
    }
  }

  const normalBytes = buildSobelNormalDataRect(height, size, size, 0.68, true, false);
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
      const rByte = clampByte((verticalStreaks ? 0.44 + (1.0 - val) * 0.14 : 0.22 + (1.0 - val) * 0.12) * 255);
      const bi = idx * 4;
      roughBytes[bi] = roughBytes[bi + 1] = roughBytes[bi + 2] = rByte;
      roughBytes[bi + 3] = 255;
    }
  }

  const normalBytes = buildSobelNormalDataRect(height, w, h, verticalStreaks ? 1.1 : 1.9, true, true);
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
  const normalBytes = buildSobelNormalDataRect(height, size, size, 2.35, false, false);
  const opts = { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping, maxAnisotropy };
  const colorTexture = makePixelCanvasTexture(size, size, colBytes, { ...opts, colorSpace: THREE.SRGBColorSpace });
  const normalMap = makePixelCanvasTexture(size, size, normalBytes, { ...opts, colorSpace: THREE.NoColorSpace });
  return { colorTexture, normalMap, dispose() { colorTexture.dispose(); normalMap.dispose(); } };
}

// ---------------------------------------------------------------------------
// 6. Vector Clarendon Serif SONY Wordmark + Badges + Rim Silkscreen (<= 512px)
// ---------------------------------------------------------------------------

/* --------------------------------------------------------------------------
 * Official Sony wordmark — font-free Canvas 2D vector outlines.
 * ViewBox 1280 x 225.28 (4 glyph contours, official Clarendon-style slab-serif).
 * Explicit M/L/C/Z commands guarantee identical crisp rendering on headless
 * Chrome and Android WebView (no Georgia/Times/Droid Serif fallback).
 * ------------------------------------------------------------------------ */
const SONY_WM_PATH = "M 456 225.3 C 409.6 225.3 366.6 211.5 337.9 185.7 C 327.7 176.5 319.5 165.2 314 152.5 C 308.4 139.9 305.6 126.3 305.8 112.5 C 305.8 98.8 308.6 85.2 314.1 72.6 C 319.7 60.1 327.8 48.8 337.9 39.6 C 364.5 15.4 411.6 0 456 0 C 505.1 0 544.4 12.4 574.4 39.6 C 584.5 48.8 592.6 60.1 598 72.7 C 603.5 85.2 606.2 98.8 606.1 112.5 C 606 126.2 603.2 139.7 597.7 152.3 C 592.3 164.9 584.4 176.2 574.4 185.7 C 546.4 211.6 502.5 225.3 456 225.3 L 456 195.6 C 480.6 195.6 503.4 187.1 519.4 171.3 C 535.3 155.4 542.6 136.1 542.6 112.4 C 542.6 89.7 534.6 68.5 519.4 53.5 C 503.7 38 480.3 29.3 456 29.3 C 431.7 29.3 408.3 37.9 392.5 53.5 C 377.3 68.5 369.5 89.8 369.5 112.4 C 369.3 123.2 371.2 134 375.1 144.1 C 379.1 154.2 385 163.5 392.5 171.3 C 408.3 187 431.6 195.6 456 195.6 L 456 225.3 Z M 117.1 0 C 92.3 0 64.1 4.7 40.3 15.4 C 18.1 25.3 0 41.2 0 67.7 C 0 74.5 1.3 81.4 3.8 87.7 C 6.3 94.1 10 100 14.7 105 C 21.1 110.9 31.5 121 58.6 126.9 C 70.7 129.5 96.6 133.6 122.4 136.3 C 148.1 139 173.1 141.4 183.4 144.2 C 191.5 146.3 205.2 149.1 205.2 164.4 C 205.2 179.8 190.8 184.4 188.3 185.4 C 185.8 186.4 168.5 194.3 137.4 194.3 C 127.1 194 116.9 193 106.7 191.3 C 96.6 189.5 86.6 187.1 76.8 183.9 C 65.2 179.8 53 174.3 41.7 160.5 C 39.4 157.2 37.6 153.7 36.4 149.9 C 35.2 146.1 34.5 142.2 34.4 138.2 L 6.2 138.2 L 6.2 217.1 L 37.5 217.1 L 37.5 206.4 C 37.5 204.8 38.4 203.3 39.8 202.5 C 41.2 201.7 42.9 201.7 44.3 202.6 C 51.7 205.8 59.2 208.6 66.8 211.1 C 74.5 213.6 82.2 215.7 90.1 217.4 C 106.5 220.8 117.1 223.3 137.5 223.3 C 148.3 223.5 159.1 222.8 169.7 221.3 C 180.4 219.8 190.9 217.5 201.2 214.3 C 208 212.4 214.6 209.9 221 206.8 C 227.3 203.6 233.4 199.9 239 195.6 C 245.4 190.8 250.5 184.5 254 177.3 C 257.5 170.1 259.3 162.1 259.3 154.1 C 259.3 146.6 257.9 139.1 255.1 132.1 C 252.3 125.1 248.1 118.7 242.9 113.3 C 240 110.5 236.8 107.9 233.4 105.6 C 230 103.3 226.4 101.2 222.7 99.5 C 218.7 97.7 214.6 96.1 210.5 94.6 C 206.3 93.2 202.1 91.9 197.8 90.9 C 181.6 86.9 145.2 81.9 127.7 80.2 C 109.4 78.3 77.7 75.6 65 71.7 C 61.2 70.5 53.4 66.8 53.4 57.7 C 53.4 51.3 57 45.8 64 41.3 C 75.3 34.3 97.9 29.9 121.6 29.9 C 133 29.8 144.4 30.8 155.6 33 C 166.8 35.2 177.8 38.5 188.3 43 C 191.1 44.2 193.9 45.6 196.6 47.2 C 199.2 48.8 201.8 50.5 204.2 52.4 C 208.1 55.8 211.5 59.8 214.2 64.2 C 216.8 68.7 218.7 73.5 219.8 78.6 L 245.1 78.6 L 245.1 10 L 216.9 10 L 216.9 17.9 C 216.9 20.5 214.4 23.9 209.3 21.1 C 196.6 14.5 160.9 0.2 117.1 0 Z M 735.3 12.6 L 873 136.8 L 871.6 53.2 C 871.4 42.2 869.4 37.6 857.5 37.6 L 831.7 37.6 L 831.7 12.6 L 949.4 12.6 L 949.4 37.6 L 924.2 37.6 C 912.1 37.6 911.4 41.5 911.2 53.2 L 913.3 212.9 L 873 212.9 L 714.4 71.5 L 714.4 171.9 C 714.5 182.8 715.1 187.9 726.3 187.9 L 754.5 187.9 L 754.5 212.9 L 639 212.9 L 639 187.9 L 666.1 187.9 C 676.1 187.9 675.7 178.3 675.7 171.3 L 675.7 54.1 C 675.7 46.4 674.7 37.6 658.8 37.6 L 636.9 37.6 L 636.9 12.6 L 735.3 12.6 Z M 1083.8 187.9 C 1084.9 187.9 1086.1 187.8 1087.3 187.8 C 1088.4 187.7 1089.6 187.6 1090.7 187.4 C 1091.9 187.1 1093 186.5 1094 185.6 C 1094.9 184.8 1095.7 183.8 1096.2 182.6 C 1096.3 181.7 1096.5 180.8 1096.6 179.9 C 1096.7 179 1096.7 178.1 1096.7 177.2 L 1096.7 137.7 C 1096.7 136.3 1096.7 136.3 1095 134.2 C 1093.3 132.1 1022.9 52.3 1019.7 48.7 C 1015.7 44.4 1008.7 37.6 998 37.6 L 973.6 37.6 L 973.6 12.6 L 1111.6 12.6 L 1111.6 37.6 L 1094.9 37.6 C 1091.1 37.6 1088.5 41.2 1091.8 45.3 C 1091.8 45.3 1138.3 100.8 1138.7 101.4 C 1139.1 102 1139.5 102.1 1140.1 101.6 C 1140.7 101 1187.7 45.8 1188 45.3 C 1189.2 43.8 1189.3 41.8 1188.5 40.1 C 1187.6 38.5 1185.8 37.5 1183.9 37.6 L 1166.9 37.6 L 1166.9 12.6 L 1280 12.6 L 1280 37.6 L 1254.7 37.6 C 1245.6 37.6 1241.9 39.3 1234.9 47.1 L 1158.8 134 C 1158.4 134.5 1158.1 135.1 1158 135.7 C 1157.8 136.4 1157.8 137 1157.9 137.7 L 1157.9 177.2 C 1157.9 178.1 1157.9 179 1158 179.9 C 1158.1 180.8 1158.2 181.7 1158.4 182.6 C 1158.9 183.8 1159.7 184.8 1160.6 185.6 C 1161.5 186.4 1162.6 187.1 1163.8 187.4 C 1165 187.6 1166.1 187.7 1167.3 187.8 C 1168.4 187.8 1169.6 187.9 1170.7 187.9 L 1196.6 187.9 L 1196.6 212.9 L 1059.3 212.9 L 1059.3 187.9 L 1083.8 187.9 Z";
const SONY_WM_W = 1280;
const SONY_WM_H = 225.28;
const SONY_WM_ASPECT = SONY_WM_W / SONY_WM_H; // 5.6818 : 1
let _sonyWmOps = null;
function sonyWordmarkOps() {
  if (_sonyWmOps) return _sonyWmOps;
  const t = SONY_WM_PATH.split(' ');
  const ops = [];
  let i = 0;
  while (i < t.length) {
    const c = t[i++];
    if (c === 'Z') ops.push([c]);
    else if (c === 'C') ops.push([c, +t[i++], +t[i++], +t[i++], +t[i++], +t[i++], +t[i++]]);
    else ops.push([c, +t[i++], +t[i++]]);
  }
  _sonyWmOps = ops;
  return ops;
}
// Fill the official wordmark centered at (cx, cy) inside a boxW x boxH target box.
// Callers size the box to compensate for UV patch aspect so the rendered logo is
// pixel-identical to the official 5.6818 : 1 Sony wordmark on every model.
function fillSonyWordmark(ctx, cx, cy, boxW, boxH) {
  const ops = sonyWordmarkOps();
  const sx = boxW / SONY_WM_W;
  const sy = boxH / SONY_WM_H;
  const x0 = cx - boxW * 0.5;
  const y0 = cy - boxH * 0.5;
  ctx.beginPath();
  for (let i = 0; i < ops.length; i++) {
    const o = ops[i];
    const c = o[0];
    if (c === 'M') ctx.moveTo(x0 + o[1] * sx, y0 + o[2] * sy);
    else if (c === 'L') ctx.lineTo(x0 + o[1] * sx, y0 + o[2] * sy);
    else if (c === 'C') ctx.bezierCurveTo(x0 + o[1] * sx, y0 + o[2] * sy, x0 + o[3] * sx, y0 + o[4] * sy, x0 + o[5] * sx, y0 + o[6] * sy);
    else ctx.closePath();
  }
  ctx.fill();
}

export function createSonyWordmarkTexture(accentHexColor = "#ffffff", rotationDirection = -1) {
  // 384x1024 keeps the original 192x512 (3:8) UV canvas aspect used by the
  // conformed hinge tongue patch (~0.0337 x 0.0841m = 2.493:1). Pre-compensate
  // the content box so the surface displays authentic 5.6818:1 proportions.
  return createConfiguredCanvasTexture(
    384,
    1024,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.rotate(rotationDirection * (Math.PI / 2));
      ctx.fillStyle = accentHexColor;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const geomAspect = 2.4934;
      const boxW = h * 0.86;
      const boxH = boxW * geomAspect / (SONY_WM_ASPECT * (h / w));
      fillSonyWordmark(ctx, 0, 0, boxW, boxH);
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

// 512px Woven Nylon / Canvas 2/2 Twill (Carry Case Exterior)
// Authored 2/2 diagonal twill weave: real intersecting warp/weft yarns with rounded crowns,
// arched floats, pitted interstices, ply-twist ridges and melange slub streaks.
export function createTactileWeaveTextures(maxAnisotropy = 4, repeat = [1, 1]) {
  if (typeof document === "undefined") {
    const mk = (r, g, b) => makeFallbackTexture(r, g, b, 255, THREE.NoColorSpace);
    const normalMap = mk(128, 128, 255);
    const roughnessMap = mk(225, 225, 225);
    const bumpMap = mk(128, 128, 128);
    return {
      normalMap, roughnessMap, bumpMap,
      warpMask: new Float32Array(1).fill(0.5),
      slubField: new Float32Array(1).fill(0.5),
      aoField: new Float32Array(1).fill(1),
      size: 1,
      dispose() { normalMap.dispose(); roughnessMap.dispose(); bumpMap.dispose(); },
    };
  }

  const size = MAP_MAX;
  const height = new Float32Array(size * size);
  const warpMask = new Float32Array(size * size);
  const slubField = new Float32Array(size * size);
  const aoField = new Float32Array(size * size);
  const roughBytes = new Uint8ClampedArray(size * size * 4);
  const bumpBytes = new Uint8ClampedArray(size * size * 4);

  const pitch = 8; // 8 px spun yarns -> 64 yarns per tile (same physical weave as 1024/16)
  const yarnCount = size / pitch;
  const twistPeriod = 4;

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    const iy = Math.floor(y / pitch);
    const fy = (y - iy * pitch) / pitch;
    const weftTint = periodicHash2D(iy, 13, yarnCount, 31) - 0.5;
    const weftLift = 0.86 + (periodicHash2D(iy, 29, yarnCount, 47) - 0.5) * 0.22;

    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const ix = Math.floor(x / pitch);
      const fx = (x - ix * pitch) / pitch;
      const warpTint = periodicHash2D(ix, 7, yarnCount, 19) - 0.5;
      const warpLift = 0.86 + (periodicHash2D(ix, 17, yarnCount, 41) - 0.5) * 0.22;

      // 2/2 twill float matrix: warp floats over 2 wefts, under 2, shifted one end per pick -> 45 deg ribs
      const cell = (((ix + iy) % 4) + 4) % 4;
      const warpOver = cell < 2;

      // Crown profile across the visible yarn (round cross-section, tapering into the interstice)
      const crownWarp = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(fx - 0.5) * 2 / 0.96, 2)));
      const crownWeft = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(fy - 0.5) * 2 / 0.96, 2)));
      const floatArch = cell < 2 ? 0.92 : 0.74;

      const overH = warpOver
        ? (0.30 + 0.52 * crownWarp * warpLift * floatArch)
        : (0.30 + 0.52 * crownWeft * weftLift * floatArch);
      const underH = warpOver
        ? (0.10 + 0.32 * crownWeft * weftLift)
        : (0.10 + 0.32 * crownWarp * warpLift);
      let weaveH = Math.max(overH, underH);

      // Ply twist ridges + filament slub streaks running along the visible yarn axis
      const alongPx = warpOver ? y : x;
      const acrossPx = warpOver ? x : y;
      const twist = Math.sin((alongPx / twistPeriod + acrossPx * 0.85) * Math.PI * 2);
      const fiberAlong = warpOver
        ? periodicValueNoise(u, v, 48, yarnCount, 83) - 0.5
        : periodicValueNoise(u, v, yarnCount, 48, 89) - 0.5;
      const fineSpeck = periodicValueNoise(u, v, 160, 160, 97) - 0.5;
      const pxHash = periodicHash2D(x, y, size, 71) - 0.5;
      const yarnBias = warpOver ? warpTint : weftTint;

      weaveH = Math.max(0, Math.min(1, weaveH + twist * 0.06 + fiberAlong * 0.075 + fineSpeck * 0.045 + pxHash * 0.02));

      const idx = y * size + x;
      height[idx] = weaveH;
      warpMask[idx] = Math.max(0, Math.min(1, (warpOver ? 0.66 : 0.34) + yarnBias * 0.30 + fiberAlong * 0.14 + twist * 0.05));
      slubField[idx] = Math.max(0, Math.min(1, 0.50 + yarnBias * 0.34 + fineSpeck * 0.30 + pxHash * 0.16));
      // Interstice occlusion: deep falloff where the yarn dives under the crossing float
      const interstice = Math.min(crownWarp, crownWeft);
      aoField[idx] = Math.max(0.60, Math.min(1.0, 0.64 + 0.36 * interstice + weaveH * 0.10));

      const bi = idx * 4;
      const bByte = clampByte(weaveH * 255);
      bumpBytes[bi] = bumpBytes[bi + 1] = bumpBytes[bi + 2] = bByte;
      bumpBytes[bi + 3] = 255;

      // Yarn crowns sit near 0.86 rough, interstice valleys at 1.0 (multiplied by fabric roughness 0.85)
      const rByte = clampByte((1.0 - 0.14 * smoothstep(0.25, 0.80, weaveH)) * 255);
      roughBytes[bi] = roughBytes[bi + 1] = roughBytes[bi + 2] = rByte;
      roughBytes[bi + 3] = 255;
    }
  }

  const normalBytes = buildSobelNormalDataRect(height, size, size, 1.0, true, true);
  const mapOpts = { colorSpace: THREE.NoColorSpace, repeat, maxAnisotropy };
  const normalMap = makePixelCanvasTexture(size, size, normalBytes, mapOpts);
  const roughnessMap = makePixelCanvasTexture(size, size, roughBytes, mapOpts);
  const bumpMap = makePixelCanvasTexture(size, size, bumpBytes, mapOpts);
  return {
    normalMap,
    roughnessMap,
    bumpMap,
    warpMask,
    slubField,
    aoField,
    size,
    dispose() {
      normalMap.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

function buildWovenColorData(scalars, preset) {
  const { size, warpMask, slubField, aoField } = scalars;
  const out = new Uint8Array(size * size * 4);
  const base = preset.caseFabricBaseRgb;
  const warp = preset.caseFabricWarpRgb;
  const weft = preset.caseFabricWeftRgb;
  const fleck = preset.caseFabricFleckRgb;

  for (let i = 0; i < size * size; i += 1) {
    const wMix = warpMask[i];
    const slub = slubField[i];
    const ao = aoField[i];

    // Blend weft -> base -> warp (keep strong warp/weft contrast so the twill reads crisply)
    let col = mixRgb(weft, warp, wMix);
    col = mixRgb(col, base, 0.10);

    // Crisp heather thread color variance (melange flecks along each yarn)
    if (slub > 0.60) {
      const fMix = Math.min(1, (slub - 0.60) * 1.55) * 0.58;
      col = mixRgb(col, fleck, fMix);
    } else if (slub < 0.40) {
      const dMix = Math.min(1, (0.40 - slub) * 1.45) * 0.46;
      col = mixRgb(col, weft, dMix);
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
        0.50 * periodicValueNoise(u, v, 12, 12, 211) +
        0.30 * periodicValueNoise(u, v, 32, 32, 223) +
        0.20 * periodicValueNoise(u, v, 80, 80, 239);
      const idx = y * size + x;
      height[idx] = 0.36 + baseNoise * 0.28;
      fiberMix[idx] = 0.35 + baseNoise * 0.30;
    }
  }

  // Deposit short curved random needle-punched felt fibers + heather micro-flecks (wrapping periodically!)
  const fiberCount = 4000;
  for (let k = 0; k < fiberCount; k += 1) {
    const cx = periodicHash2D(k, 7, 65521, 307) * size;
    const cy = periodicHash2D(k, 19, 65521, 311) * size;
    const ang = periodicHash2D(k, 31, 65521, 313) * Math.PI * 2;
    const len = 3 + periodicHash2D(k, 43, 65521, 317) * 7;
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

  return { normalData: buildSobelNormalDataRect(height, size, size, 1.0, true, true), roughData, fiberMix, size };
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
      const fine = 0.5 + 0.14 * Math.sin((x / 1.5) * Math.PI * 2) * Math.sin((y / 1.5) * Math.PI * 2);
      const fiber = (periodicValueNoise(u, v, 48, 48, 401) - 0.5) * 0.24 + (periodicHash2D(x, y, size, 409) - 0.5) * 0.12;
      height[y * size + x] = clamp01(fine + fiber);
      ribMask[y * size + x] = clamp01(0.5 + fiber * 1.4);
    }
  }
  return { normalData: buildSobelNormalDataRect(height, size, size, 0.80, true, true), ribMask, size };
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
  return { normalData: buildSobelNormalDataRect(height, size, size, 1.2, true, true), ribMask, size };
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
  const normalData = buildSobelNormalDataRect(height, w, h, 1.8, false, false);
  return makePixelCanvasTexture(w, h, normalData, {
    colorSpace: THREE.NoColorSpace,
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    maxAnisotropy,
  });
}

export function createCaseTextures(presets, maxAniso = 4) {
  // Crisp 2/2 diagonal twill weave maps (normal + roughness + bump) authored above;
  // its scalar fields also drive the per-finish melange weave albedo below.
  const twillScalars = createTactileWeaveTextures(maxAniso, [1.0, 1.0]);
  const feltScalars = buildMoldedFeltScalarData(MAP_MAX);
  const strapScalars = buildGrosgrainStrapScalarData(256);
  const pocketScalars = buildElasticPocketScalarData(256);

  const twillNormalMap = twillScalars.normalMap;
  const twillRoughnessMap = twillScalars.roughnessMap;
  const twillBumpMap = twillScalars.bumpMap;
  const feltNormalMap = makeCaseTex(MAP_MAX, MAP_MAX, (d) => d.set(feltScalars.normalData), THREE.NoColorSpace, 2.4, 2.4, maxAniso);
  const feltRoughnessMap = makeCaseTex(MAP_MAX, MAP_MAX, (d) => d.set(feltScalars.roughData), THREE.NoColorSpace, 2.4, 2.4, maxAniso);
  const strapNormalMap = makeCaseTex(256, 256, (d) => d.set(strapScalars.normalData), THREE.NoColorSpace, 2.0, 2.0, maxAniso);
  const pocketNormalMap = makeCaseTex(256, 256, (d) => d.set(pocketScalars.normalData), THREE.NoColorSpace, 1.5, 1.5, maxAniso);
  const wristStrapNormalMap = createDebossedSonyStrapNormalMap(maxAniso);

  const perFinish = {};
  const owned = [feltNormalMap, feltRoughnessMap, strapNormalMap, wristStrapNormalMap, pocketNormalMap];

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
    twillBumpMap,
    feltNormalMap,
    feltRoughnessMap,
    strapNormalMap,
    wristStrapNormalMap,
    pocketNormalMap,
    perFinish,
    dispose() {
      twillScalars.dispose?.();
      for (const t of owned) t.dispose();
    },
  };
}
