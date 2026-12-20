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
    const roughnessMap = makeFallbackDataTexture(152, 152, 152, 255);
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
      const micro = periodicHash2D(x, y, size, 17);
      const bead = periodicValueNoise(u, v, 128, 128, 31);
      const fine = periodicValueNoise(u, v, 64, 64, 53);
      const soft = periodicValueNoise(u, v, 24, 24, 79);
      const h = 0.28 * micro + 0.30 * bead + 0.26 * fine + 0.16 * soft;
      height[y * size + x] = h;

      const idx = (y * size + x) * 4;
      const bByte = Math.round(clamp01(0.24 + h * 0.52) * 255);
      bump[idx] = bump[idx + 1] = bump[idx + 2] = bByte;
      bump[idx + 3] = 255;

      const rByte = Math.round(clamp01(0.54 + (1.0 - h) * 0.12) * 255);
      rough[idx] = rough[idx + 1] = rough[idx + 2] = rByte;
      rough[idx + 3] = 255;
    }
  }
  const normalData = buildSobelNormalData(height, size, size, 1.35, true);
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
    const roughnessMap = makeFallbackDataTexture(184, 184, 184, 255);
    const bumpMap = makeFallbackDataTexture(128, 128, 128, 255);
    return { normalMap, roughnessMap, bumpMap, dispose() { normalMap.dispose(); roughnessMap.dispose(); bumpMap.dispose(); } };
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
      const h = clamp01(0.55 * pebbleA + 0.25 * pebbleB + 0.08 * creaseWave + 0.12 * fineMicro);
      height[y * size + x] = h;

      const idx = (y * size + x) * 4;
      const bByte = Math.round(clamp01(0.28 + h * 0.62) * 255);
      bump[idx] = bump[idx + 1] = bump[idx + 2] = bByte;
      bump[idx + 3] = 255;

      const rByte = Math.round(clamp01(0.64 + (1.0 - pebbleA * 0.72 - pebbleB * 0.28) * 0.18) * 255);
      rough[idx] = rough[idx + 1] = rough[idx + 2] = rByte;
      rough[idx + 3] = 255;
    }
  }
  const normalData = buildSobelNormalData(height, size, size, 1.85, true);
  const normalMap = makeTextureFromPixels(size, size, normalData, THREE.NoColorSpace, [4, 4], maxAniso);
  const roughnessMap = makeTextureFromPixels(size, size, rough, THREE.NoColorSpace, [4, 4], maxAniso);
  const bumpMap = makeTextureFromPixels(size, size, bump, THREE.NoColorSpace, [4, 4], maxAniso);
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
  const normalData = buildSobelNormalData(height, size, size, 3.6, false);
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

      const rByte = Math.round(clamp01(0.33 + (1.0 - s) * 0.14) * 255);
      const idx = (y * w + x) * 4;
      rough[idx] = rough[idx + 1] = rough[idx + 2] = rByte;
      rough[idx + 3] = 255;
    }
  }
  const normalData = buildSobelNormalData(height, w, h, 1.55, true);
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
    return { colorTexture, normalMap, roughnessMap, dispose() { colorTexture.dispose(); normalMap.dispose(); roughnessMap.dispose(); } };
  }
  const size = 512;
  const height = new Float32Array(size * size);
  const col = new Uint8ClampedArray(size * size * 4);
  const rough = new Uint8ClampedArray(size * size * 4);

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

      const rByte = Math.round(clamp01(0.86 + (1.0 - weave) * 0.12) * 255);
      rough[idx] = rough[idx + 1] = rough[idx + 2] = rByte;
      rough[idx + 3] = 255;
    }
  }
  const normalData = buildSobelNormalData(height, size, size, 2.75, true);
  const colorTexture = makeTextureFromPixels(size, size, col, THREE.SRGBColorSpace, null, maxAniso);
  const normalMap = makeTextureFromPixels(size, size, normalData, THREE.NoColorSpace, null, maxAniso);
  const roughnessMap = makeTextureFromPixels(size, size, rough, THREE.NoColorSpace, null, maxAniso);
  return {
    colorTexture,
    normalMap,
    roughnessMap,
    dispose() {
      colorTexture.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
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
  const normalData = buildSobelNormalData(height, w, h, 2.8, true);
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
  ctx.fill('evenodd');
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

export function createHorizontalSonyWordmarkTexture(accentHexColor = '#ffffff') {
  return createConfiguredCanvasTexture(
    512,
    128,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = typeof accentHexColor === 'number'
        ? `#${accentHexColor.toString(16).padStart(6, '0')}`
        : String(accentHexColor || '#ffffff');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const capH = h * 0.68;
      const topY = (h - capH) * 0.5;
      const wS = w * 0.195;
      const wO = w * 0.225;
      const wN = w * 0.212;
      const wY = w * 0.215;
      const gapSO = w * 0.036;
      const gapON = w * 0.040;
      const gapNY = w * 0.022;
      const totalW = wS + gapSO + wO + gapON + wN + gapNY + wY;
      let cursorX = (w - totalW) * 0.5;
      drawSonyGlyphS(ctx, cursorX, topY, wS, capH);
      cursorX += wS + gapSO;
      drawSonyGlyphO(ctx, cursorX, topY, wO, capH);
      cursorX += wO + gapON;
      drawSonyGlyphN(ctx, cursorX, topY, wN, capH);
      cursorX += wN + gapNY;
      drawSonyGlyphY(ctx, cursorX, topY, wY, capH);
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
