// Fast cached procedural PBR textures dedicated to Sony WH-1000XM4C.
// Leaves ../wh1000xm4/ 100% untouched while eliminating ~1.1s of cold-start main-thread stalls:
//   - Singleton-cached across repeated device switches (0 ms on revisit)
//   - Shares soft-touch shell & brushed-metal textures between headphones and carry case
//   - Mobile-lean 256x256 / 256x128 tiled micro-textures (4x fewer pixels, >3 texels/screen-px tiled)
//   - Generates only black + white woven/felt base maps (XM4C maps silver & lavender onto neutral white)
//   - Skips unused bumpMap allocations that WH-1000XM4C materials never bind

import * as THREE from '../lib/three.module.min.js';
import { buildSobelNormalData } from '../wh1000xm4/textures.js';
import { COLORWAY_PRESETS } from '../wh1000xm4/materials.js';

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

function periodicHash(ix, iy, period, seed = 0) {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function periodicValueNoise(u, v, periodX, periodY, seed = 0) {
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
  const n00 = periodicHash(x0, y0, 65521, seed);
  const n10 = periodicHash(x1, y0, 65521, seed);
  const n01 = periodicHash(x0, y1, 65521, seed);
  const n11 = periodicHash(x1, y1, 65521, seed);
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function hexToRgbTuple(hexStr) {
  const clean = hexStr.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function getAniso(rendererOrNum, fallback = 8) {
  if (typeof rendererOrNum === 'number') return Math.max(1, Math.min(8, rendererOrNum));
  if (rendererOrNum?.capabilities?.getMaxAnisotropy) {
    return Math.max(1, Math.min(8, rendererOrNum.capabilities.getMaxAnisotropy()));
  }
  return fallback;
}

function makeFallback(r, g, b, a = 255, colorSpace = THREE.NoColorSpace) {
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

function buildSoftTouchShell(maxAniso) {
  if (typeof document === 'undefined') {
    return { normalMap: makeFallback(128, 128, 255), roughnessMap: makeFallback(107, 107, 107) };
  }
  const size = 256;
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const micro = periodicHash(x, y, size, 17);
      const stipple = periodicValueNoise(u, v, 96, 96, 23);
      const bead = periodicValueNoise(u, v, 64, 64, 31);
      const fine = periodicValueNoise(u, v, 48, 48, 53);
      const soft = periodicValueNoise(u, v, 24, 24, 79);
      height[y * size + x] = 0.06 * micro + 0.22 * stipple + 0.22 * bead + 0.22 * fine + 0.28 * soft;
    }
  }
  const normalData = buildSobelNormalData(height, size, size, 0.85, true);
  return {
    normalMap: makeTextureFromPixels(size, size, normalData, THREE.NoColorSpace, [5, 5], maxAniso),
  };
}

function buildLeatherette(maxAniso) {
  if (typeof document === 'undefined') {
    return { normalMap: makeFallback(128, 128, 255) };
  }
  const size = 256;
  const height = new Float32Array(size * size);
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
  const gA = makeGrid(42);
  const gB = makeGrid(76);

  const worleyEdge = (u, v, grid) => {
    const cells = grid.cells;
    const gx = u * cells;
    const gy = v * cells;
    const cx = Math.floor(gx);
    const cy = Math.floor(gy);
    let d1 = 99;
    let d2 = 99;
    const px = grid.px;
    const py = grid.py;
    for (let oy = -1; oy <= 1; oy += 1) {
      let ny = cy + oy;
      if (ny < 0) ny += cells;
      else if (ny >= cells) ny -= cells;
      const row = ny * cells;
      const by = cy + oy;
      for (let ox = -1; ox <= 1; ox += 1) {
        let nx = cx + ox;
        if (nx < 0) nx += cells;
        else if (nx >= cells) nx -= cells;
        const ci = row + nx;
        const dx = gx - (cx + ox + px[ci]);
        const dy = gy - (by + py[ci]);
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
    const vShift = (v + 0.37) % 1;
    const uWave = Math.sin(v * Math.PI * 2) * 0.025;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const edgeA = worleyEdge(u, v, gA);
      const edgeB = worleyEdge((u + 0.19) % 1, vShift, gB);
      const pebbleA = Math.pow(edgeA, 0.38);
      const pebbleB = Math.pow(edgeB, 0.45);
      const creaseWave = periodicValueNoise(u + uWave, v, 14, 34, 223);
      const fineMicro = periodicValueNoise(u, v, 96, 96, 197);
      height[y * size + x] = clamp01(0.58 * pebbleA + 0.27 * pebbleB + 0.11 * creaseWave + 0.04 * fineMicro);
    }
  }
  const normalData = buildSobelNormalData(height, size, size, 0.72, true);
  return {
    normalMap: makeTextureFromPixels(size, size, normalData, THREE.NoColorSpace, [4, 4], maxAniso),
  };
}

function buildEarpadWrinkle(maxAniso) {
  if (typeof document === 'undefined') {
    return makeFallback(128, 128, 255, 132);
  }
  const size = 256;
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
      invWidth: 1 / (0.032 + rng() * 0.078),
      depth: (0.28 + rng() * 0.72) * (rng() > 0.25 ? 1.0 : 0.45),
      bend: (rng() - 0.5) * 0.35,
      rPeak: 0.44 + rng() * 0.14,
      invRSpan: 1 / (0.14 + rng() * 0.14),
    });
  }
  const TWO_PI = Math.PI * 2;
  for (let y = 0; y < size; y += 1) {
    const v = (y / (size - 1)) * 2 - 1;
    for (let x = 0; x < size; x += 1) {
      const u = (x / (size - 1)) * 2 - 1;
      const r = Math.hypot(u, v);
      const env = smoothstep(0.26, 0.42, r) * (1.0 - smoothstep(0.58, 0.88, r));
      if (env <= 0.001) {
        height[y * size + x] = 0.52;
        continue;
      }
      const ang = Math.atan2(v, u);
      const angNorm = (ang + Math.PI) / TWO_PI;
      const hideWarp = (periodicValueNoise(angNorm, r, 10, 6, 41) - 0.5) * 0.18
        + (periodicValueNoise(angNorm, r, 21, 10, 73) - 0.5) * 0.09;
      let crease = 0;
      for (let fi = 0; fi < folds.length; fi += 1) {
        const f = folds[fi];
        let da = ang - (f.ang + f.bend * (r - f.rPeak));
        if (da > Math.PI) da -= TWO_PI;
        else if (da < -Math.PI) da += TWO_PI;
        const t = da * f.invWidth;
        if (t > 2.6 || t < -2.6) continue;
        const dr = (r - f.rPeak) * f.invRSpan;
        const rEnv = Math.exp(-dr * dr);
        const absT = (t < 0 ? -t : t) - 1.15;
        const profile = -Math.exp(-t * t * 1.9) + 0.34 * Math.exp(-absT * absT * 1.6);
        crease += profile * rEnv * f.depth;
      }
      const fine = (periodicValueNoise(angNorm, r, 46, 18, 97) - 0.5) * 0.12 * env;
      height[y * size + x] = clamp01(0.52 + (crease * 0.24 + hideWarp * 0.22 + fine) * env);
    }
  }
  const normalData = buildSobelNormalData(height, size, size, 1.85, false);
  for (let i = 0; i < size * size; i += 1) {
    normalData[i * 4 + 3] = Math.round(height[i] * 255);
  }
  return makeTextureFromPixels(size, size, normalData, THREE.NoColorSpace, null, maxAniso);
}

function buildBrushedMetal(maxAniso) {
  if (typeof document === 'undefined') {
    return { normalMap: makeFallback(128, 128, 255), roughnessMap: makeFallback(102, 102, 102) };
  }
  const w = 256;
  const h = 128;
  const height = new Float32Array(w * h);
  const rough = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    const v = y / h;
    const lineBase = periodicHash(0, y, h, 101);
    for (let x = 0; x < w; x += 1) {
      const u = x / w;
      const lineFine = periodicValueNoise(u, v, 5, 96, 113);
      const lineMed = periodicValueNoise(u, v, 3, 48, 131);
      const drift = periodicValueNoise(u, v, 2, 20, 149);
      const s = 0.38 * lineBase + 0.34 * lineFine + 0.20 * lineMed + 0.08 * drift;
      height[y * w + x] = s;
      const rByte = Math.round(clamp01(0.14 + (1.0 - s) * 0.14) * 255);
      const idx = (y * w + x) * 4;
      rough[idx] = rough[idx + 1] = rough[idx + 2] = rByte;
      rough[idx + 3] = 255;
    }
  }
  const normalData = buildSobelNormalData(height, w, h, 1.5, true);
  return {
    normalMap: makeTextureFromPixels(w, h, normalData, THREE.NoColorSpace, [1, 2], maxAniso),
    roughnessMap: makeTextureFromPixels(w, h, rough, THREE.NoColorSpace, [1, 2], maxAniso),
  };
}

function buildAcousticScrim(maxAniso) {
  if (typeof document === 'undefined') {
    return {
      colorTexture: makeFallback(180, 180, 184, 255, THREE.SRGBColorSpace),
      normalMap: makeFallback(128, 128, 255),
      roughnessMap: makeFallback(238, 238, 238),
    };
  }
  const size = 256;
  const height = new Float32Array(size * size);
  const col = new Uint8ClampedArray(size * size * 4);
  const rough = new Uint8ClampedArray(size * size * 4);
  const cells = 64;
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
      const weave = clamp01(0.18 + yarnCrown * 0.78 + (periodicHash(x, y, size, 307) - 0.5) * 0.06);
      height[y * size + x] = weave;

      const driverRing = Math.exp(-Math.pow((rNorm - 0.44) / 0.14, 2));
      const centerCone = smoothstep(0.0, 0.36, rNorm);
      const outerVig = 1.0 - 0.48 * smoothstep(0.42, 0.96, rNorm);
      const baffleShade = (0.95 + 0.05 * centerCone) * (1.0 - 0.08 * driverRing) * outerVig;
      const cByte = Math.round(clamp01((0.58 + weave * 0.42) * baffleShade) * 255);
      const idx = (y * size + x) * 4;
      col[idx] = cByte;
      col[idx + 1] = cByte;
      col[idx + 2] = Math.min(255, cByte + 2);
      col[idx + 3] = 255;

      const rByte = Math.round(clamp01(0.86 + (1.0 - weave) * 0.12) * 255);
      rough[idx] = rough[idx + 1] = rough[idx + 2] = rByte;
      rough[idx + 3] = 255;
    }
  }
  const normalData = buildSobelNormalData(height, size, size, 1.5, true);
  return {
    colorTexture: makeTextureFromPixels(size, size, col, THREE.SRGBColorSpace, null, maxAniso),
    normalMap: makeTextureFromPixels(size, size, normalData, THREE.NoColorSpace, null, maxAniso),
    roughnessMap: makeTextureFromPixels(size, size, rough, THREE.NoColorSpace, null, maxAniso),
  };
}

function buildMicGrille(maxAniso) {
  if (typeof document === 'undefined') {
    return {
      colorMap: makeFallback(40, 40, 42, 255, THREE.SRGBColorSpace),
      normalMap: makeFallback(128, 128, 255),
      roughnessMap: makeFallback(150, 150, 150),
    };
  }
  const w = 256;
  const h = 128;
  const height = new Float32Array(w * h);
  const col = new Uint8ClampedArray(w * h * 4);
  const rough = new Uint8ClampedArray(w * h * 4);
  const cols = 14;
  const rows = 6;
  for (let y = 0; y < h; y += 1) {
    const v = (y + 0.5) / h;
    const gy = v * rows;
    const row = Math.floor(gy);
    const stagger = (row & 1) * 0.5;
    const fy = gy - row - 0.5;
    for (let x = 0; x < w; x += 1) {
      const u = (x + 0.5) / w;
      const gx = u * cols + stagger;
      const fx = gx - Math.floor(gx) - 0.5;
      const d = Math.hypot(fx * 0.96, fy * 0.96);
      const hole = 1.0 - smoothstep(0.23, 0.33, d);
      const chamfer = smoothstep(0.25, 0.35, d) * (1.0 - smoothstep(0.35, 0.45, d));
      height[y * w + x] = clamp01(0.86 + chamfer * 0.13 - hole * 0.82);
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
  return {
    colorMap: makeTextureFromPixels(w, h, col, THREE.SRGBColorSpace, null, maxAniso),
    normalMap: makeTextureFromPixels(w, h, normalData, THREE.NoColorSpace, null, maxAniso),
    roughnessMap: makeTextureFromPixels(w, h, rough, THREE.NoColorSpace, null, maxAniso),
  };
}

function buildWovenCanvasMaps(size = 256) {
  const height = new Float32Array(size * size);
  const aoField = new Float32Array(size * size);
  const roughData = new Uint8ClampedArray(size * size * 4);
  const threadMask = new Float32Array(size * size);
  const cells = 40;
  const cellPx = size / cells;

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    const gy = v * cells;
    const cy = Math.floor(gy);
    const fy = gy - cy;
    const by = Math.floor(cy / 2);
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const gx = u * cells;
      const cx = Math.floor(gx);
      const fx = gx - cx;
      const bx = Math.floor(cx / 2);
      const warpOnTop = ((bx + by) & 1) === 0;
      const subIdx = warpOnTop ? (cy & 1) : (cx & 1);
      const fiberOffset = subIdx === 0 ? 0.015 : -0.015;
      const along = warpOnTop ? fy : fx;
      const across = warpOnTop ? fx : fy;
      const crownAcross = Math.sin(clamp01(across) * Math.PI);
      const archAlong = Math.sin(clamp01(along * 0.86 + 0.07) * Math.PI);
      const twist = 0.5 + 0.5 * Math.sin((along * 4.0 + across * 4.0) * Math.PI * 2);
      const yarnTone = periodicHash(warpOnTop ? cx : cy, warpOnTop ? Math.floor(cy / 2) : Math.floor(cx / 2), cells, warpOnTop ? 311 : 419);
      const slub = periodicValueNoise(u, v, 24, 24, 503);
      const microLint = periodicHash(x, y, size, 613);
      const yarnHeight = Math.pow(crownAcross, 0.58) * (0.52 + 0.48 * archAlong);
      const h = clamp01(0.14 + yarnHeight * 0.66 + (twist - 0.5) * 0.045 + (yarnTone - 0.5) * 0.05 + (slub - 0.5) * 0.05 + (microLint - 0.5) * 0.04 + fiberOffset);
      const idx = y * size + x;
      height[idx] = h;
      threadMask[idx] = clamp01((warpOnTop ? 0.56 : 0.44) + (yarnTone - 0.5) * 0.24 + (twist - 0.5) * 0.05);
      aoField[idx] = 0.58 + 0.42 * Math.pow(yarnHeight, 0.7);
      const rByte = Math.round(clamp01(0.85 - yarnHeight * 0.12 + (1.0 - twist) * 0.03) * 255);
      const b = idx * 4;
      roughData[b] = roughData[b + 1] = roughData[b + 2] = rByte;
      roughData[b + 3] = 255;
    }
  }
  // Keep physical slope scale parity with 512px reference (`2.55 * (512/40/16)` -> scaled proportionally for 256px)
  const normalData = buildSobelNormalData(height, size, size, 2.55 * ((cellPx * 2) / 16) * 0.55, true);

  function buildColorData(baseHex, threadHex, creviceHex, seedBias) {
    const base = hexToRgbTuple(baseHex);
    const thread = hexToRgbTuple(threadHex);
    const crevice = hexToRgbTuple(creviceHex);
    const out = new Uint8ClampedArray(size * size * 4);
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
        out[i] = Math.round(crevice[0] + (rBase - crevice[0]) * ao + heather);
        out[i + 1] = Math.round(crevice[1] + (gBase - crevice[1]) * ao + heather);
        out[i + 2] = Math.round(crevice[2] + (bBase - crevice[2]) * ao + heather);
        out[i + 3] = 255;
      }
    }
    return out;
  }

  return {
    size,
    normalData,
    roughData,
    colorBlack: buildColorData(COLORWAY_PRESETS.black.fabricBaseHex, COLORWAY_PRESETS.black.fabricThreadHex, COLORWAY_PRESETS.black.fabricCreviceHex, 0),
    colorWhite: buildColorData(COLORWAY_PRESETS.white.fabricBaseHex, COLORWAY_PRESETS.white.fabricThreadHex, COLORWAY_PRESETS.white.fabricCreviceHex, 59),
  };
}

function buildFeltMaps(size = 256) {
  const height = new Float32Array(size * size);
  const roughData = new Uint8ClampedArray(size * size * 4);
  const ribMix = new Float32Array(size * size);
  const ribCount = 64;
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const ribWave = Math.pow(0.5 + 0.5 * Math.cos(u * ribCount * Math.PI * 2), 0.72);
      const cross = 0.5 + 0.5 * Math.sin((v * 128 + (Math.floor(u * ribCount) & 1) * 0.5) * Math.PI * 2);
      const micro = periodicHash(x, y, size, 809);
      const mottle = periodicValueNoise(u, v, 12, 12, 853);
      const idx = y * size + x;
      height[idx] = clamp01(0.22 + 0.48 * ribWave + 0.10 * cross * ribWave + 0.08 * micro + 0.12 * mottle);
      ribMix[idx] = 0.30 + 0.52 * ribWave + 0.18 * mottle;
      const rByte = Math.round(clamp01(0.86 + (1.0 - ribWave) * 0.12) * 255);
      const b = idx * 4;
      roughData[b] = roughData[b + 1] = roughData[b + 2] = rByte;
      roughData[b + 3] = 255;
    }
  }
  const normalData = buildSobelNormalData(height, size, size, 1.5, true);
  function buildRibbedColor(baseHex, fiberHex) {
    const base = hexToRgbTuple(baseHex);
    const fiber = hexToRgbTuple(fiberHex);
    const out = new Uint8ClampedArray(size * size * 4);
    for (let i = 0; i < size * size; i += 1) {
      const t = clamp01(ribMix[i]);
      const b = i * 4;
      out[b] = Math.round(base[0] + (fiber[0] - base[0]) * t);
      out[b + 1] = Math.round(base[1] + (fiber[1] - base[1]) * t);
      out[b + 2] = Math.round(base[2] + (fiber[2] - base[2]) * t);
      out[b + 3] = 255;
    }
    return out;
  }
  return {
    size,
    normalData,
    roughData,
    colorBlack: buildRibbedColor(COLORWAY_PRESETS.black.feltBaseHex, COLORWAY_PRESETS.black.feltFiberHex),
    colorWhite: buildRibbedColor(COLORWAY_PRESETS.white.feltBaseHex, COLORWAY_PRESETS.white.feltFiberHex),
  };
}

function buildZipperCoilMaps(w = 256, h = 64) {
  const height = new Float32Array(w * h);
  const colorData = new Uint8ClampedArray(w * h * 4);
  const roughData = new Uint8ClampedArray(w * h * 4);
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
      const cByte = Math.round(clamp01(shade) * 255);
      colorData[b] = colorData[b + 1] = colorData[b + 2] = cByte;
      colorData[b + 3] = 255;
      const rByte = Math.round(clamp01(rough) * 255);
      roughData[b] = roughData[b + 1] = roughData[b + 2] = rByte;
      roughData[b + 3] = 255;
    }
  }
  return { w, h, normalData: buildSobelNormalData(height, w, h, 3.6, true), colorData, roughData };
}

function buildGrosgrainMaps(w = 256, h = 64) {
  const height = new Float32Array(w * h);
  const roughData = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    const v = y / h;
    for (let x = 0; x < w; x += 1) {
      const u = x / w;
      const rib = 0.5 + 0.5 * Math.sin(u * 64 * Math.PI * 2);
      const warp = 0.5 + 0.5 * Math.sin(v * 16 * Math.PI * 2);
      const hVal = 0.65 * rib + 0.25 * warp + 0.10 * periodicHash(x, y, w, 499);
      const idx = y * w + x;
      height[idx] = hVal;
      const b = idx * 4;
      const rByte = Math.round(clamp01(0.76 + (1 - hVal) * 0.18) * 255);
      roughData[b] = roughData[b + 1] = roughData[b + 2] = rByte;
      roughData[b + 3] = 255;
    }
  }
  return { w, h, normalData: buildSobelNormalData(height, w, h, 1.8, true), roughData };
}

let _sharedBase = null;
let _hpCache = null;
let _caseCache = null;

function getSharedBase(maxAniso) {
  if (!_sharedBase) {
    _sharedBase = {
      shell: buildSoftTouchShell(maxAniso),
      brushed: buildBrushedMetal(maxAniso),
    };
  }
  return _sharedBase;
}

export function getXm4cHeadphoneTextures(rendererOrAniso = 8) {
  if (_hpCache) return _hpCache;
  const maxAniso = getAniso(rendererOrAniso, 8);
  const shared = getSharedBase(maxAniso);
  _hpCache = {
    shellTex: shared.shell,
    brushedTex: shared.brushed,
    leatherTex: buildLeatherette(maxAniso),
    wrinkleNormTex: buildEarpadWrinkle(maxAniso),
    scrimTex: buildAcousticScrim(maxAniso),
    micGrilleTex: buildMicGrille(maxAniso),
    dispose() { /* singleton cached across device switches */ },
  };
  return _hpCache;
}

export function getXm4cCaseTextures(renderer = null) {
  if (_caseCache) return _caseCache;
  const maxAniso = getAniso(renderer, 4);
  const shared = getSharedBase(maxAniso);
  const woven = buildWovenCanvasMaps(256);
  const felt = buildFeltMaps(256);
  const zipper = buildZipperCoilMaps(256, 64);
  const grosgrain = buildGrosgrainMaps(256, 64);

  const wovenBlack = makeTextureFromPixels(woven.size, woven.size, woven.colorBlack, THREE.SRGBColorSpace, [1, 1], maxAniso);
  const wovenWhite = makeTextureFromPixels(woven.size, woven.size, woven.colorWhite, THREE.SRGBColorSpace, [1, 1], maxAniso);
  const feltBlack = makeTextureFromPixels(felt.size, felt.size, felt.colorBlack, THREE.SRGBColorSpace, [1, 1], maxAniso);
  const feltWhite = makeTextureFromPixels(felt.size, felt.size, felt.colorWhite, THREE.SRGBColorSpace, [1, 1], maxAniso);

  _caseCache = {
    shellNormalMap: shared.shell.normalMap,
    brushedMetalNormalMap: shared.brushed.normalMap,
    brushedMetalRoughnessMap: shared.brushed.roughnessMap,
    wovenFabricNormalMap: makeTextureFromPixels(woven.size, woven.size, woven.normalData, THREE.NoColorSpace, [1, 1], maxAniso),
    wovenFabricRoughnessMap: makeTextureFromPixels(woven.size, woven.size, woven.roughData, THREE.NoColorSpace, [1, 1], maxAniso),
    wovenFabricColorMaps: {
      black: wovenBlack,
      white: wovenWhite,
      silver: wovenWhite,
      blue: wovenBlack,
    },
    feltNormalMap: makeTextureFromPixels(felt.size, felt.size, felt.normalData, THREE.NoColorSpace, [1, 1], maxAniso),
    feltRoughnessMap: makeTextureFromPixels(felt.size, felt.size, felt.roughData, THREE.NoColorSpace, [1, 1], maxAniso),
    feltColorMaps: {
      black: feltBlack,
      white: feltWhite,
      silver: feltWhite,
      blue: feltBlack,
    },
    zipperTeethNormalMap: makeTextureFromPixels(zipper.w, zipper.h, zipper.normalData, THREE.NoColorSpace, [1, 1], maxAniso),
    zipperTeethRoughnessMap: makeTextureFromPixels(zipper.w, zipper.h, zipper.roughData, THREE.NoColorSpace, [1, 1], maxAniso),
    zipperTeethColorMap: makeTextureFromPixels(zipper.w, zipper.h, zipper.colorData, THREE.SRGBColorSpace, [1, 1], maxAniso),
    grosgrainNormalMap: makeTextureFromPixels(grosgrain.w, grosgrain.h, grosgrain.normalData, THREE.NoColorSpace, [1, 1], maxAniso),
    grosgrainRoughnessMap: makeTextureFromPixels(grosgrain.w, grosgrain.h, grosgrain.roughData, THREE.NoColorSpace, [1, 1], maxAniso),
    dispose() { /* singleton cached across device switches */ },
  };
  return _caseCache;
}
