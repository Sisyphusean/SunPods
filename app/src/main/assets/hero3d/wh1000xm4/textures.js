import * as THREE from '../lib/three.module.min.js';

/**
 * Sony WH-1000XM4 procedural PBR textures & vector branding decals (V2 5/5 parity, mobile-lean <= 512px).
 * - Seamless 512x512 Sobel tangent-space normal + roughness maps
 * - Pebble-grain Soft-Fit leatherette + organic polar earpad compression wrinkle normal map (alpha height)
 * - Satin soft-touch resin shell micro-bead grain + 512x256 directional brushed steel
 * - 512x512 woven cross-hatch acoustic scrim + 512x256 micro-perforated NC mic grille + 256x64 USB-C tongue
 * - Deterministic vector Clarendon-serif SONY wordmark (512x128) & Retina AA WH-1000XM4 band (512x96)
 * - Safe DataTexture fallbacks in Node / headless test environments
 */

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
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
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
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

export function buildSobelNormalData(heightFloat, w, h, strength = 2.0, wrap = true) {
  const out = new Uint8ClampedArray(w * h * 4);
  const sample = (x, y) => {
    const ix = wrap ? ((x % w) + w) % w : Math.max(0, Math.min(w - 1, x));
    const iy = wrap ? ((y % h) + h) % h : Math.max(0, Math.min(h - 1, y));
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
      out[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  return out;
}

function makeFallbackDataTexture(r, g, b, a = 255, colorSpace = THREE.NoColorSpace) {
  const tex = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1);
  tex.colorSpace = colorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeTextureFromPixels(w, h, pixels, colorSpace, repeat = null, maxAniso = 8) {
  let tex;
  if (typeof document !== 'undefined') {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(w, h);
    img.data.set(pixels);
    ctx.putImageData(img, 0, 0);
    tex = new THREE.CanvasTexture(cv);
  } else {
    tex = new THREE.DataTexture(new Uint8Array(pixels), w, h, THREE.RGBAFormat);
  }
  tex.colorSpace = colorSpace;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.anisotropy = maxAniso;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function getAniso(rendererOrNum) {
  if (typeof rendererOrNum === 'number') return Math.max(1, Math.min(8, rendererOrNum));
  if (rendererOrNum?.capabilities?.getMaxAnisotropy) {
    return Math.max(1, Math.min(8, rendererOrNum.capabilities.getMaxAnisotropy()));
  }
  return 8;
}

export function createConfiguredCanvasTexture(width, height, drawFn, options = {}) {
  const { colorSpace = THREE.NoColorSpace, repeat = null, maxAnisotropy = 8 } = options;
  if (typeof document === 'undefined') {
    return makeFallbackDataTexture(200, 200, 200, 255, colorSpace);
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  drawFn(canvas.getContext('2d'), width, height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = colorSpace;
  if (repeat) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeat[0], repeat[1]);
  } else {
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
  }
  texture.anisotropy = maxAnisotropy;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createSoftTouchShellTextures(rendererOrAniso = 8) {
  const maxAniso = getAniso(rendererOrAniso);
  if (typeof document === 'undefined') {
    const normalMap = makeFallbackDataTexture(128, 128, 255, 255);
    const roughnessMap = makeFallbackDataTexture(107, 107, 107, 255);
    const bumpMap = makeFallbackDataTexture(128, 128, 128, 255);
    return { normalMap, roughnessMap, bumpMap, dispose() { normalMap.dispose(); roughnessMap.dispose(); bumpMap.dispose(); } };
  }
  const size = 512;
  const height = new Float32Array(size * size);
  const rough = new Uint8ClampedArray(size * size * 4);
  const bump = new Uint8ClampedArray(size * size * 4);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      // High-frequency soft-touch polymer micro-stipple (fine bead-blasted resin, zero clay smoothness)
      const micro = periodicHash2D(x, y, size, 17);
      const stipple = periodicValueNoise(u, v, 110, 110, 23);
      const bead = periodicValueNoise(u, v, 128, 128, 31);
      const fine = periodicValueNoise(u, v, 64, 64, 53);
      const soft = periodicValueNoise(u, v, 32, 32, 79);
      const h = 0.06 * micro + 0.22 * stipple + 0.22 * bead + 0.22 * fine + 0.28 * soft;
      height[y * size + x] = h;

      const idx = (y * size + x) * 4;
      const bByte = Math.round(clamp01(0.24 + h * 0.52) * 255);
      bump[idx] = bump[idx + 1] = bump[idx + 2] = bByte;
      bump[idx + 3] = 255;

      // Ultra-refined soft-touch polymer roughness [0.36..0.48]: smooth satin glide, zero frost
      const rVal = 0.40 + (1.0 - h) * 0.04;
      const rByte = Math.round(clamp01(rVal) * 255);
      rough[idx] = rough[idx + 1] = rough[idx + 2] = rByte;
      rough[idx + 3] = 255;
    }
  }
  const normalData = buildSobelNormalData(height, size, size, 0.85, true);
  const normalMap = makeTextureFromPixels(size, size, normalData, THREE.NoColorSpace, [5, 5], maxAniso);
  const roughnessMap = makeTextureFromPixels(size, size, rough, THREE.NoColorSpace, [5, 5], maxAniso);
  const bumpMap = makeTextureFromPixels(size, size, bump, THREE.NoColorSpace, [5, 5], maxAniso);
  return {
    normalMap,
    roughnessMap,
    bumpMap,
    dispose() {
      normalMap.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

export function createLeatheretteTextures(rendererOrAniso = 8) {
  const maxAniso = getAniso(rendererOrAniso);
  if (typeof document === 'undefined') {
    const normalMap = makeFallbackDataTexture(128, 128, 255, 255);
    const roughnessMap = makeFallbackDataTexture(107, 107, 107, 255);
    const bumpMap = makeFallbackDataTexture(128, 128, 128, 255);
    return { normalMap, roughnessMap, bumpMap, bumpTexture: bumpMap, roughnessTexture: roughnessMap, dispose() { normalMap.dispose(); roughnessMap.dispose(); bumpMap.dispose(); } };
  }
  const size = 512;
  const height = new Float32Array(size * size);
  const rough = new Uint8ClampedArray(size * size * 4);
  const bump = new Uint8ClampedArray(size * size * 4);

  const rng = mulberry32(0x57483401);
  const makeGrid = (cells) => {
    const px = new Float32Array(cells * cells);
    const py = new Float32Array(cells * cells);
    for (let i = 0; i < cells * cells; i += 1) {
      px[i] = 0.14 + rng() * 0.72;
      py[i] = 0.14 + rng() * 0.72;
    }
    return { cells, px, py };
  };
  const gA = makeGrid(46);
  const gB = makeGrid(88);

  const worleyEdge = (u, v, grid) => {
    const gx = u * grid.cells;
    const gy = v * grid.cells;
    const cx = Math.floor(gx);
    const cy = Math.floor(gy);
    let d1 = 99;
    let d2 = 99;
    for (let oy = -1; oy <= 1; oy += 1) {
      const ny = ((cy + oy) % grid.cells + grid.cells) % grid.cells;
      for (let ox = -1; ox <= 1; ox += 1) {
        const nx = ((cx + ox) % grid.cells + grid.cells) % grid.cells;
        const ci = ny * grid.cells + nx;
        const dx = gx - (cx + ox + grid.px[ci]);
        const dy = gy - (cy + oy + grid.py[ci]);
        const d2v = dx * dx + dy * dy;
        if (d2v < d1) {
          d2 = d1;
          d1 = d2v;
        } else if (d2v < d2) {
          d2 = d2v;
        }
      }
    }
    return clamp01((Math.sqrt(d2) - Math.sqrt(d1)) * 2.15);
  };

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const edgeA = worleyEdge(u, v, gA);
      const edgeB = worleyEdge(u + 0.19, v + 0.37, gB);
      const pebbleA = Math.pow(edgeA, 0.38);
      const pebbleB = Math.pow(edgeB, 0.45);
      const creaseWave = periodicValueNoise(u + Math.sin(v * Math.PI * 2) * 0.025, v, 14, 34, 223);
      const fineMicro = periodicValueNoise(u, v, 128, 128, 197);
      const h = clamp01(0.58 * pebbleA + 0.27 * pebbleB + 0.11 * creaseWave + 0.04 * fineMicro);
      height[y * size + x] = h;

      const idx = (y * size + x) * 4;
      const bByte = Math.round(clamp01(0.28 + h * 0.62) * 255);
      bump[idx] = bump[idx + 1] = bump[idx + 2] = bByte;
      bump[idx + 3] = 255;

      // Supple leatherette: satin peaks ~0.34, soft valleys ~0.50 (subtle smooth variation)
      const rVal = 0.48 - (pebbleA * 0.72 + pebbleB * 0.28) * 0.08;
      const rByte = Math.round(clamp01(rVal) * 255);
      rough[idx] = rough[idx + 1] = rough[idx + 2] = rByte;
      rough[idx + 3] = 255;
    }
  }
  const normalData = buildSobelNormalData(height, size, size, 0.72, true);
  const normalMap = makeTextureFromPixels(size, size, normalData, THREE.NoColorSpace, [4, 4], maxAniso);
  const roughnessMap = makeTextureFromPixels(size, size, rough, THREE.NoColorSpace, [4, 4], maxAniso);
  const bumpMap = makeTextureFromPixels(size, size, bump, THREE.NoColorSpace, [4, 4], maxAniso);
  return {
    normalMap,
    roughnessMap,
    bumpMap,
    bumpTexture: bumpMap,
    roughnessTexture: roughnessMap,
    dispose() {
      normalMap.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

export function createLeatheretteGrainTextures(maxAnisotropy = 8) {
  return createLeatheretteTextures(maxAnisotropy);
}

export function createEarpadWrinkleNormalMap(rendererOrAniso = 8) {
  const maxAniso = getAniso(rendererOrAniso);
  if (typeof document === 'undefined') {
    return makeFallbackDataTexture(128, 128, 255, 132);
  }
  const size = 512;
  const height = new Float32Array(size * size);

  const rng = mulberry32(0x57483499);
  const folds = [];
  for (let i = 0; i < 34; i += 1) {
    let baseAng = rng() * Math.PI * 2 - Math.PI;
    if (i < 16) {
      const pole = i % 2 === 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      baseAng = pole + (rng() - 0.5) * 1.15;
    }
    folds.push({
      ang: baseAng,
      width: 0.032 + rng() * 0.078,
      depth: (0.28 + rng() * 0.72) * (rng() > 0.25 ? 1.0 : 0.45),
      bend: (rng() - 0.5) * 0.35,
      rPeak: 0.44 + rng() * 0.14,
      rSpan: 0.14 + rng() * 0.14,
    });
  }

  for (let y = 0; y < size; y += 1) {
    const v = (y / (size - 1)) * 2 - 1;
    for (let x = 0; x < size; x += 1) {
      const u = (x / (size - 1)) * 2 - 1;
      const r = Math.hypot(u, v);
      const ang = Math.atan2(v, u);
      const angNorm = (ang + Math.PI) / (Math.PI * 2);

      const env = smoothstep(0.26, 0.42, r) * (1.0 - smoothstep(0.58, 0.88, r));
      const hideWarp = (periodicValueNoise(angNorm, r, 10, 6, 41) - 0.5) * 0.18
        + (periodicValueNoise(angNorm, r, 21, 10, 73) - 0.5) * 0.09;

      let crease = 0;
      if (env > 0.001) {
        for (let fi = 0; fi < folds.length; fi += 1) {
          const f = folds[fi];
          let da = ang - (f.ang + f.bend * (r - f.rPeak));
          while (da > Math.PI) da -= Math.PI * 2;
          while (da < -Math.PI) da += Math.PI * 2;
          const t = da / f.width;
          if (Math.abs(t) > 2.6) continue;
          const rEnv = Math.exp(-Math.pow((r - f.rPeak) / f.rSpan, 2));
          const profile = -Math.exp(-t * t * 1.9) + 0.34 * Math.exp(-Math.pow(Math.abs(t) - 1.15, 2) * 1.6);
          crease += profile * rEnv * f.depth;
        }
      }
      const fine = (periodicValueNoise(angNorm, r, 46, 18, 97) - 0.5) * 0.12 * env;
      height[y * size + x] = clamp01(0.52 + (crease * 0.24 + hideWarp * 0.22 + fine) * env);
    }
  }
  const normalData = buildSobelNormalData(height, size, size, 2.0, false);
  for (let i = 0; i < size * size; i += 1) {
    normalData[i * 4 + 3] = Math.round(height[i] * 255);
  }
  return makeTextureFromPixels(size, size, normalData, THREE.NoColorSpace, null, maxAniso);
}

export function createBrushedMetalTextures(rendererOrAniso = 8) {
  const maxAniso = getAniso(rendererOrAniso);
  if (typeof document === 'undefined') {
    const normalMap = makeFallbackDataTexture(128, 128, 255, 255);
    const roughnessMap = makeFallbackDataTexture(102, 102, 102, 255);
    return { normalMap, roughnessMap, dispose() { normalMap.dispose(); roughnessMap.dispose(); } };
  }
  const w = 512;
  const h = 256;
  const height = new Float32Array(w * h);
  const rough = new Uint8ClampedArray(w * h * 4);

  for (let y = 0; y < h; y += 1) {
    const v = y / h;
    for (let x = 0; x < w; x += 1) {
      const u = x / w;
      const lineBase = periodicHash2D(0, y, h, 101);
      const lineFine = periodicValueNoise(u, v, 5, 128, 113);
      const lineMed = periodicValueNoise(u, v, 3, 64, 131);
      const drift = periodicValueNoise(u, v, 2, 24, 149);
      const s = 0.38 * lineBase + 0.34 * lineFine + 0.20 * lineMed + 0.08 * drift;
      height[y * w + x] = s;

      const rVal = 0.14 + (1.0 - s) * 0.14;
      const rByte = Math.round(clamp01(rVal) * 255);
      const idx = (y * w + x) * 4;
      rough[idx] = rough[idx + 1] = rough[idx + 2] = rByte;
      rough[idx + 3] = 255;
    }
  }
  const normalData = buildSobelNormalData(height, w, h, 1.5, true);
  const normalMap = makeTextureFromPixels(w, h, normalData, THREE.NoColorSpace, [1, 2], maxAniso);
  const roughnessMap = makeTextureFromPixels(w, h, rough, THREE.NoColorSpace, [1, 2], maxAniso);
  return {
    normalMap,
    roughnessMap,
    dispose() {
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

export function createAcousticScrimTextures(rendererOrAniso = 8) {
  const maxAniso = getAniso(rendererOrAniso);
  if (typeof document === 'undefined') {
    const colorTexture = makeFallbackDataTexture(180, 180, 184, 255, THREE.SRGBColorSpace);
    const normalMap = makeFallbackDataTexture(128, 128, 255, 255);
    const roughnessMap = makeFallbackDataTexture(238, 238, 238, 255);
    const bumpTexture = makeFallbackDataTexture(128, 128, 128, 255);
    return { colorTexture, normalMap, roughnessMap, bumpTexture, dispose() { colorTexture.dispose(); normalMap.dispose(); roughnessMap.dispose(); bumpTexture.dispose(); } };
  }
  const size = 512;
  const height = new Float32Array(size * size);
  const col = new Uint8ClampedArray(size * size * 4);
  const rough = new Uint8ClampedArray(size * size * 4);
  const bump = new Uint8ClampedArray(size * size * 4);

  const cells = 72;
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    const vNorm = v * 2 - 1;
    const gy = v * cells;
    const cy = Math.floor(gy);
    const fy = gy - cy;

    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const uNorm = u * 2 - 1;
      const rNorm = Math.hypot(uNorm, vNorm);
      const gx = u * cells;
      const cx = Math.floor(gx);
      const fx = gx - cx;

      const warpOnTop = ((cx + cy) & 1) === 0;
      const across = warpOnTop ? fx : fy;
      const along = warpOnTop ? fy : fx;
      const yarnCrown = Math.sin(across * Math.PI) * (0.45 + 0.55 * Math.sin(along * Math.PI));
      const weave = clamp01(0.18 + yarnCrown * 0.78 + (periodicHash2D(x, y, size, 307) - 0.5) * 0.06);
      height[y * size + x] = weave;

      const driverRing = Math.exp(-Math.pow((rNorm - 0.44) / 0.14, 2));
      const centerCone = smoothstep(0.0, 0.36, rNorm);
      const outerVig = 1.0 - 0.48 * smoothstep(0.42, 0.96, rNorm);
      const baffleShade = (0.95 + 0.05 * centerCone) * (1.0 - 0.08 * driverRing) * outerVig;

      const threadVal = (0.58 + weave * 0.42) * baffleShade;
      const idx = (y * size + x) * 4;
      const cByte = Math.round(clamp01(threadVal) * 255);
      col[idx] = cByte;
      col[idx + 1] = cByte;
      col[idx + 2] = Math.min(255, cByte + 2);
      col[idx + 3] = 255;

      const bByte = Math.round(weave * 255);
      bump[idx] = bump[idx + 1] = bump[idx + 2] = bByte;
      bump[idx + 3] = 255;

      const rByte = Math.round(clamp01(0.86 + (1.0 - weave) * 0.12) * 255);
      rough[idx] = rough[idx + 1] = rough[idx + 2] = rByte;
      rough[idx + 3] = 255;
    }
  }
  const normalData = buildSobelNormalData(height, size, size, 1.6, true);
  const colorTexture = makeTextureFromPixels(size, size, col, THREE.SRGBColorSpace, null, maxAniso);
  const normalMap = makeTextureFromPixels(size, size, normalData, THREE.NoColorSpace, null, maxAniso);
  const roughnessMap = makeTextureFromPixels(size, size, rough, THREE.NoColorSpace, null, maxAniso);
  const bumpTexture = makeTextureFromPixels(size, size, bump, THREE.NoColorSpace, null, maxAniso);
  return {
    colorTexture,
    normalMap,
    roughnessMap,
    bumpTexture,
    dispose() {
      colorTexture.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
      bumpTexture.dispose();
    },
  };
}

export function createAcousticMeshTextures(maxAnisotropy = 8) {
  return createAcousticScrimTextures(maxAnisotropy);
}

export function createMicGrilleTextures(rendererOrAniso = 8) {
  const maxAniso = getAniso(rendererOrAniso);
  if (typeof document === 'undefined') {
    const colorMap = makeFallbackDataTexture(40, 40, 42, 255, THREE.SRGBColorSpace);
    const normalMap = makeFallbackDataTexture(128, 128, 255, 255);
    const roughnessMap = makeFallbackDataTexture(150, 150, 150, 255);
    return { colorMap, normalMap, roughnessMap, dispose() { colorMap.dispose(); normalMap.dispose(); roughnessMap.dispose(); } };
  }
  const w = 512;
  const h = 256;
  const height = new Float32Array(w * h);
  const col = new Uint8ClampedArray(w * h * 4);
  const rough = new Uint8ClampedArray(w * h * 4);

  const cols = 14;
  const rows = 6;
  for (let y = 0; y < h; y += 1) {
    const v = (y + 0.5) / h;
    for (let x = 0; x < w; x += 1) {
      const u = (x + 0.5) / w;
      const gy = v * rows;
      const row = Math.floor(gy);
      const stagger = (row & 1) * 0.5;
      const gx = u * cols + stagger;
      const fx = gx - Math.floor(gx) - 0.5;
      const fy = gy - row - 0.5;
      const d = Math.hypot(fx * 0.96, fy * 0.96);
      const hole = 1.0 - smoothstep(0.23, 0.33, d);
      const chamfer = smoothstep(0.25, 0.35, d) * (1.0 - smoothstep(0.35, 0.45, d));
      const hv = clamp01(0.86 + chamfer * 0.13 - hole * 0.82);
      height[y * w + x] = hv;

      const idx = (y * w + x) * 4;
      const cByte = Math.round(clamp01(hole > 0.5 ? 0.025 : (0.86 + chamfer * 0.14)) * 255);
      col[idx] = col[idx + 1] = col[idx + 2] = cByte;
      col[idx + 3] = 255;

      const rByte = Math.round(clamp01(hole > 0.5 ? 0.98 : 0.30) * 255);
      rough[idx] = rough[idx + 1] = rough[idx + 2] = rByte;
      rough[idx + 3] = 255;
    }
  }
  const normalData = buildSobelNormalData(height, w, h, 1.8, true);
  const colorMap = makeTextureFromPixels(w, h, col, THREE.SRGBColorSpace, null, maxAniso);
  const normalMap = makeTextureFromPixels(w, h, normalData, THREE.NoColorSpace, null, maxAniso);
  const roughnessMap = makeTextureFromPixels(w, h, rough, THREE.NoColorSpace, null, maxAniso);
  return {
    colorMap,
    normalMap,
    roughnessMap,
    dispose() {
      colorMap.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

export function createUsbTongueTexture(rendererOrAniso = 8) {
  const w = 256;
  const h = 64;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4;
      let r = 38;
      let g = 38;
      let b = 42;
      if (y >= 4 && y <= 22 && x >= 20 && x <= w - 20) {
        const slot = ((x - 20) / (w - 40)) * 12;
        const frac = slot - Math.floor(slot);
        if (frac > 0.25 && frac < 0.75) {
          r = 200;
          g = 164;
          b = 96;
        }
      }
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  return makeTextureFromPixels(w, h, data, THREE.SRGBColorSpace, null, getAniso(rendererOrAniso));
}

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

export function createHorizontalSonyWordmarkTexture(accentHexColor = '#ffffff') {
  return createConfiguredCanvasTexture(
    1024,
    256,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = typeof accentHexColor === 'number'
        ? `#${accentHexColor.toString(16).padStart(6, '0')}`
        : String(accentHexColor || '#ffffff');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      // Curved cup plane is 0.215 x 0.056 (3.839:1) while the canvas is 4:1;
      // pre-compensate texture content aspect so the cup shows authentic 5.6818:1.
      const geomAspect = 0.215 / 0.056;
      const boxW = w * 0.968;
      const boxH = boxW * geomAspect / (SONY_WM_ASPECT * (w / h));
      fillSonyWordmark(ctx, w * 0.5, h * 0.5, boxW, boxH);
    },
    { colorSpace: THREE.SRGBColorSpace, maxAnisotropy: 8 },
  );
}
export function createModelBandTextTexture(text = 'WH-1000XM4', accentHexColor = '#ffffff') {
  return createConfiguredCanvasTexture(
    512,
    96,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = accentHexColor;
      ctx.font = '600 46px "Helvetica Neue", "Inter", "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const chars = [...String(text)];
      const gap = 46 * 0.03;
      const widths = chars.map((ch) => ctx.measureText(ch).width);
      const totalW = widths.reduce((sum, val) => sum + val, 0) + gap * Math.max(0, chars.length - 1);
      let cursorX = (w - totalW) * 0.5;
      for (let i = 0; i < chars.length; i += 1) {
        ctx.fillText(chars[i], cursorX, h * 0.52);
        cursorX += widths[i] + gap;
      }
    },
    { colorSpace: THREE.SRGBColorSpace, maxAnisotropy: 8 },
  );
}

export function createNfcBadgeTexture(strokeColor = '#ffffff') {
  return createConfiguredCanvasTexture(
    256,
    256,
    (ctx, size) => {
      ctx.clearRect(0, 0, size, size);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 17;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const left = 56;
      const top = 32;
      const width = size - left * 2;
      const height = size - top * 2;
      const radius = 29;
      ctx.beginPath();
      ctx.moveTo(left + radius, top);
      ctx.lineTo(left + width - radius, top);
      ctx.quadraticCurveTo(left + width, top, left + width, top + radius);
      ctx.lineTo(left + width, top + height - radius);
      ctx.quadraticCurveTo(left + width, top + height, left + width - radius, top + height);
      ctx.lineTo(left + radius, top + height);
      ctx.quadraticCurveTo(left, top + height, left, top + height - radius);
      ctx.lineTo(left, top + radius);
      ctx.quadraticCurveTo(left, top, left + radius, top);
      ctx.closePath();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(96, 184);
      ctx.lineTo(96, 72);
      ctx.lineTo(160, 184);
      ctx.lineTo(160, 72);
      ctx.stroke();
    },
    { colorSpace: THREE.SRGBColorSpace, maxAnisotropy: 8 },
  );
}

export function createRimLabelTexture(labelType = 'custom', labelHexColor = '#ffffff') {
  return createConfiguredCanvasTexture(
    512,
    160,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = labelHexColor;
      ctx.fillStyle = labelHexColor;
      if (labelType === 'power') {
        const cx = w * 0.5;
        const cy = h * 0.5;
        ctx.lineWidth = 18;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, cy + 8, 46, -Math.PI * 0.28, Math.PI * 1.28, false);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, cy - 48);
        ctx.lineTo(cx, cy + 6);
        ctx.stroke();
      } else {
        ctx.font = '700 84px "Helvetica Neue", "Inter", "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('CUSTOM', w * 0.5, h * 0.52);
      }
    },
    { colorSpace: THREE.SRGBColorSpace, maxAnisotropy: 8 },
  );
}

export function createHeadbandBadgeTexture(channelLetter = 'R', badgeColor = '#8f3430', fgColor = '#f4f0ea') {
  return createConfiguredCanvasTexture(
    256,
    256,
    (ctx, size) => {
      ctx.clearRect(0, 0, size, size);
      ctx.beginPath();
      ctx.arc(size * 0.5, size * 0.5, size * 0.44, 0, Math.PI * 2);
      ctx.fillStyle = badgeColor;
      ctx.fill();
      ctx.fillStyle = fgColor;
      ctx.font = '600 132px "Helvetica Neue", "Inter", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(channelLetter, size * 0.5, size * 0.53);
    },
    { colorSpace: THREE.SRGBColorSpace, maxAnisotropy: 8 },
  );
}
