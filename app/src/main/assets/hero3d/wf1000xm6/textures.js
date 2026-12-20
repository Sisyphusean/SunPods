import * as THREE from 'three';

// Cap all procedural canvas textures at 512px max dimension on mobile / WebView for lean GPU RAM & fast startup
export const TEX_CAP = Math.min(
  1024,
  typeof navigator !== 'undefined' && /Android|Mobile/i.test(navigator.userAgent) ? 512 : 512,
);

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

function periodicValueNoise(u, v, period, seed) {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const n00 = periodicHash2D(ix, iy, period, seed);
  const n10 = periodicHash2D(ix + 1, iy, period, seed);
  const n01 = periodicHash2D(ix, iy + 1, period, seed);
  const n11 = periodicHash2D(ix + 1, iy + 1, period, seed);
  return (n00 + (n10 - n00) * sx) + ((n01 + (n11 - n01) * sx) - (n00 + (n10 - n00) * sx)) * sy;
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function buildSobelNormalData(heightFloat, w, h, strength = 2.0, wrap = true) {
  const out = new Uint8ClampedArray(w * h * 4);
  const sample = (x, y) => {
    const ix = wrap ? ((x % w) + w) % w : (x < 0 ? 0 : x >= w ? w - 1 : x);
    const iy = wrap ? ((y % h) + h) % h : (y < 0 ? 0 : y >= h ? h - 1 : y);
    return heightFloat[iy * w + ix];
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
      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const nx = -dx;
      const ny = dy;
      const invLen = 1.0 / Math.hypot(nx, ny, 1.0);
      const idx = (y * w + x) * 4;
      out[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  return out;
}

function makeFallbackDataTexture(r, g, b, a = 255, isSrgb = false) {
  const tex = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1);
  tex.colorSpace = isSrgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCanvas(w, h) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  return cv;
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
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, y + h * 0.5, w * 0.5, h * 0.515, 0, 0, Math.PI * 2, false);
  ctx.ellipse(x + w * 0.5, y + h * 0.5, w * 0.255, h * 0.39, 0, 0, Math.PI * 2, true);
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

export function createSonyWordmarkTexture(hexColor = '#ffffff') {
  if (typeof document === 'undefined') return makeFallbackDataTexture(255, 255, 255, 255, true);
  const w = TEX_CAP;
  const h = Math.round(TEX_CAP * 0.25);
  const cv = createCanvas(w, h);
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = typeof hexColor === 'number' ? `#${hexColor.toString(16).padStart(6, '0')}` : String(hexColor || '#ffffff');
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
  let cursorX = (w - (wS + gapSO + wO + gapON + wN + gapNY + wY)) * 0.5;
  drawSonyGlyphS(ctx, cursorX, topY, wS, capH); cursorX += wS + gapSO;
  drawSonyGlyphO(ctx, cursorX, topY, wO, capH); cursorX += wO + gapON;
  drawSonyGlyphN(ctx, cursorX, topY, wN, capH); cursorX += wN + gapNY;
  drawSonyGlyphY(ctx, cursorX, topY, wY, capH);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createHexGrilleTextures() {
  if (typeof document === 'undefined') {
    const map = makeFallbackDataTexture(210, 208, 204, 255, true);
    const normalMap = makeFallbackDataTexture(128, 128, 255, 255, false);
    const roughnessMap = makeFallbackDataTexture(78, 78, 78, 255, false);
    const alphaMap = makeFallbackDataTexture(255, 255, 255, 255, false);
    return {
      map, normalMap, roughnessMap, alphaMap,
      dispose() { map.dispose(); normalMap.dispose(); roughnessMap.dispose(); alphaMap.dispose(); },
    };
  }

  const size = TEX_CAP;
  const mapCv = createCanvas(size, size);
  const normCv = createCanvas(size, size);
  const roughCv = createCanvas(size, size);
  const alphaCv = createCanvas(size, size);
  const mapCtx = mapCv.getContext('2d');
  const normCtx = normCv.getContext('2d');
  const roughCtx = roughCv.getContext('2d');
  const alphaCtx = alphaCv.getContext('2d');
  const mapImg = mapCtx.createImageData(size, size);
  const normImg = normCtx.createImageData(size, size);
  const roughImg = roughCtx.createImageData(size, size);
  const alphaImg = alphaCtx.createImageData(size, size);
  const heightField = new Float32Array(size * size);

  // Authentic 61-hole concentric hex-radial mic grille (1 + 6 + 12 + 18 + 24)
  const holes = [{ x: 0.0, y: 0.0 }];
  const ringRadii = [0.165, 0.330, 0.495, 0.660];
  const ringCounts = [6, 12, 18, 24];
  for (let ri = 0; ri < ringRadii.length; ri++) {
    const rr = ringRadii[ri];
    const cnt = ringCounts[ri];
    for (let k = 0; k < cnt; k++) {
      const ang = (k / cnt) * Math.PI * 2;
      holes.push({ x: Math.cos(ang) * rr, y: Math.sin(ang) * rr });
    }
  }
  const holeR = 0.050;
  const chamferOuterR = 0.065;
  const invHalf = 2.0 / size;

  for (let py = 0; py < size; py++) {
    const ny = (py + 0.5) * invHalf - 1.0;
    for (let px = 0; px < size; px++) {
      const nx = (px + 0.5) * invHalf - 1.0;
      const rad = Math.hypot(nx, ny);
      const ang = Math.atan2(ny, nx);
      const idx = (py * size + px) * 4;

      let minDist = 10.0;
      if (rad < 0.77) {
        for (let hi = 0; hi < holes.length; hi++) {
          const dx = nx - holes[hi].x;
          const dy = ny - holes[hi].y;
          const d2 = dx * dx + dy * dy;
          if (d2 < minDist) minDist = d2;
        }
        minDist = Math.sqrt(minDist);
      }

      const alphaVal = 1.0 - smoothstep(0.978, 0.996, rad);
      const radialBrush = Math.sin(rad * 320.0) * 0.024 + Math.sin(rad * 165.0 + Math.sin(ang * 2.0) * 0.25) * 0.015 + (periodicHash2D(px, py, 256, 17) - 0.5) * 0.014;
      const inBezel = smoothstep(0.762, 0.786, rad);
      const innerStep = smoothstep(0.735, 0.762, rad) * (1.0 - inBezel);
      const bezelCrown = Math.sin(clamp01((rad - 0.786) / 0.19) * Math.PI);
      const outerChamfer = smoothstep(0.945, 0.988, rad);
      const dishAo = 1.0 - 0.03 * smoothstep(0.45, 0.78, rad);

      const holeInner = 1.0 - smoothstep(holeR - 0.004, holeR + 0.003, minDist);
      const chamferLip = (1.0 - smoothstep(holeR, chamferOuterR, minDist)) * smoothstep(holeR - 0.003, holeR + 0.003, minDist);

      let webLum = ((0.97 + radialBrush * 0.85) * dishAo + chamferLip * 0.08) * (1.0 - innerStep * 0.12);
      const bezelLum = 0.94 + bezelCrown * 0.085 - outerChamfer * 0.14 + radialBrush * 0.95;
      let finalLum = webLum * (1.0 - inBezel) + bezelLum * inBezel;
      const cavityFloor = 0.006 + 0.004 * (1.0 - clamp01(minDist / holeR));
      finalLum = finalLum * (1.0 - holeInner) + cavityFloor * holeInner;

      let bumpVal = (0.80 + chamferLip * 0.08 + radialBrush * 0.55) * (1.0 - innerStep * 0.15);
      bumpVal = bumpVal * (1.0 - inBezel) + (0.82 + bezelCrown * 0.16 - outerChamfer * 0.24) * inBezel;
      const holeWall = smoothstep(holeR * 0.55, holeR + 0.002, minDist);
      bumpVal = bumpVal * (1.0 - holeInner) + (0.01 + 0.13 * holeWall) * holeInner;
      heightField[py * size + px] = bumpVal;

      let roughVal = (0.24 + radialBrush * 0.55 - chamferLip * 0.05 + innerStep * 0.10) * (1.0 - inBezel)
        + (0.18 - bezelCrown * 0.035 + outerChamfer * 0.08) * inBezel;
      roughVal = roughVal * (1.0 - holeInner) + 0.98 * holeInner;

      const cByte = Math.round(clamp01(finalLum) * 255);
      const rByte = Math.round(clamp01(roughVal) * 255);
      const aByte = Math.round(clamp01(alphaVal) * 255);
      mapImg.data[idx] = cByte;
      mapImg.data[idx + 1] = cByte;
      mapImg.data[idx + 2] = Math.min(255, Math.round(cByte * 1.005));
      mapImg.data[idx + 3] = 255;
      roughImg.data[idx] = roughImg.data[idx + 1] = roughImg.data[idx + 2] = rByte;
      roughImg.data[idx + 3] = 255;
      alphaImg.data[idx] = alphaImg.data[idx + 1] = alphaImg.data[idx + 2] = aByte;
      alphaImg.data[idx + 3] = 255;
    }
  }

  normImg.data.set(buildSobelNormalData(heightField, size, size, 2.3, false));
  mapCtx.putImageData(mapImg, 0, 0);
  normCtx.putImageData(normImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  alphaCtx.putImageData(alphaImg, 0, 0);

  const map = new THREE.CanvasTexture(mapCv); map.colorSpace = THREE.SRGBColorSpace;
  const normalMap = new THREE.CanvasTexture(normCv); normalMap.colorSpace = THREE.NoColorSpace;
  const roughnessMap = new THREE.CanvasTexture(roughCv); roughnessMap.colorSpace = THREE.NoColorSpace;
  const alphaMap = new THREE.CanvasTexture(alphaCv); alphaMap.colorSpace = THREE.NoColorSpace;
  for (const t of [map, normalMap, roughnessMap, alphaMap]) {
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.anisotropy = 8;
    t.needsUpdate = true;
  }
  return {
    map, normalMap, roughnessMap, alphaMap,
    dispose() { map.dispose(); normalMap.dispose(); roughnessMap.dispose(); alphaMap.dispose(); },
  };
}

export function createFoamTipTextures() {
  if (typeof document === 'undefined') {
    const map = makeFallbackDataTexture(240, 240, 240, 255, true);
    const normalMap = makeFallbackDataTexture(128, 128, 255, 255, false);
    const roughnessMap = makeFallbackDataTexture(246, 246, 246, 255, false);
    return { map, normalMap, roughnessMap, dispose() { map.dispose(); normalMap.dispose(); roughnessMap.dispose(); } };
  }
  const size = TEX_CAP;
  const mapCv = createCanvas(size, size);
  const normCv = createCanvas(size, size);
  const roughCv = createCanvas(size, size);
  const mapCtx = mapCv.getContext('2d');
  const normCtx = normCv.getContext('2d');
  const roughCtx = roughCv.getContext('2d');
  const mapImg = mapCtx.createImageData(size, size);
  const normImg = normCtx.createImageData(size, size);
  const roughImg = roughCtx.createImageData(size, size);
  const heightField = new Float32Array(size * size);

  const rng = mulberry32(0x504e5936);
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
  const g1 = makeGrid(26, 0.22, 0.42);
  const g2 = makeGrid(52, 0.18, 0.36);

  const worley = (u, v, grid) => {
    const gx = u * grid.g;
    const gy = v * grid.g;
    const cx = Math.floor(gx);
    const cy = Math.floor(gy);
    let d1 = 2.0; let d2 = 2.0; let rad = 0.32; let wt = 1.0;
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
      const fbm = 0.50 * periodicValueNoise(u, v, 32, 101) + 0.30 * periodicValueNoise(u, v, 64, 202) + 0.20 * periodicValueNoise(u, v, 128, 303);
      const fuzz = periodicHash2D(px, py, size, 404);
      const speck = periodicHash2D(Math.floor(px / 2), Math.floor(py / 2), size / 2, 709);

      const hVal = clamp01(0.74 + (fbm - 0.5) * 0.16 + (fuzz - 0.5) * 0.11 + wall1 * 0.065 - pore1 * 0.30 - pore2 * 0.16);
      heightField[py * size + px] = hVal;
      let mVal = 0.995 - pore1 * 0.14 - pore2 * 0.08 + (fuzz - 0.5) * 0.035;
      if (speck > 0.975) mVal -= 0.045; else if (speck < 0.020) mVal += 0.028;
      const rVal = clamp01(0.935 + (1.0 - hVal) * 0.055 + pore1 * 0.025);

      const idx = (py * size + px) * 4;
      const mByte = Math.round(clamp01(mVal) * 255);
      const rByte = Math.round(rVal * 255);
      mapImg.data[idx] = mapImg.data[idx + 1] = mapImg.data[idx + 2] = mByte;
      mapImg.data[idx + 3] = 255;
      roughImg.data[idx] = roughImg.data[idx + 1] = roughImg.data[idx + 2] = rByte;
      roughImg.data[idx + 3] = 255;
    }
  }
  normImg.data.set(buildSobelNormalData(heightField, size, size, 2.35, true));
  mapCtx.putImageData(mapImg, 0, 0);
  normCtx.putImageData(normImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const map = new THREE.CanvasTexture(mapCv); map.colorSpace = THREE.SRGBColorSpace;
  const normalMap = new THREE.CanvasTexture(normCv); normalMap.colorSpace = THREE.NoColorSpace;
  const roughnessMap = new THREE.CanvasTexture(roughCv); roughnessMap.colorSpace = THREE.NoColorSpace;
  for (const t of [map, normalMap, roughnessMap]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(4.0, 2.6);
    t.anisotropy = 8;
    t.needsUpdate = true;
  }
  return { map, normalMap, roughnessMap, dispose() { map.dispose(); normalMap.dispose(); roughnessMap.dispose(); } };
}

export function createBoreWaxGuardTexture() {
  if (typeof document === 'undefined') return makeFallbackDataTexture(22, 22, 26, 255, true);
  const size = 256;
  const cv = createCanvas(size, size);
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#050507';
  ctx.fillRect(0, 0, size, size);
  const count = 32;
  const step = size / count;
  for (let i = 0; i <= count; i++) {
    const p = i * step;
    const gV = ctx.createLinearGradient(p - step * 0.25, 0, p + step * 0.25, 0);
    gV.addColorStop(0.0, 'rgba(6, 6, 8, 0.96)');
    gV.addColorStop(0.5, 'rgba(96, 98, 104, 0.96)');
    gV.addColorStop(1.0, 'rgba(6, 6, 8, 0.96)');
    ctx.strokeStyle = gV;
    ctx.lineWidth = step * 0.40;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.stroke();
    const gH = ctx.createLinearGradient(0, p - step * 0.25, 0, p + step * 0.25);
    gH.addColorStop(0.0, 'rgba(6, 6, 8, 0.96)');
    gH.addColorStop(0.5, 'rgba(80, 82, 88, 0.94)');
    gH.addColorStop(1.0, 'rgba(6, 6, 8, 0.96)');
    ctx.strokeStyle = gH;
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke();
  }
  const vg = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.20, size * 0.5, size * 0.5, size * 0.5);
  vg.addColorStop(0.0, 'rgba(0,0,0,0)');
  vg.addColorStop(0.72, 'rgba(0,0,0,0.26)');
  vg.addColorStop(1.0, 'rgba(0,0,0,0.80)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createChinVentTexture() {
  if (typeof document === 'undefined') return makeFallbackDataTexture(255, 255, 255, 255, true);
  const w = 256; const h = 96;
  const cv = createCanvas(w, h);
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  const rows = [
    { y: 0.22, n: 10, span: 0.72 },
    { y: 0.41, n: 12, span: 0.86 },
    { y: 0.60, n: 12, span: 0.86 },
    { y: 0.79, n: 10, span: 0.72 },
  ];
  for (const row of rows) {
    const span = w * row.span;
    const x0 = (w - span) * 0.5;
    const step = span / Math.max(1, row.n - 1);
    for (let i = 0; i < row.n; i++) {
      const cx = x0 + i * step;
      const g = ctx.createRadialGradient(cx, row.y * h, 3.2, cx, row.y * h, 4.8);
      g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
      g.addColorStop(0.85, 'rgba(255,255,255,0.92)');
      g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, row.y * h, 4.8, 0, Math.PI * 2); ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createSideVentTexture() {
  if (typeof document === 'undefined') return makeFallbackDataTexture(255, 255, 255, 255, true);
  const w = TEX_CAP; const h = Math.round(TEX_CAP * 0.25);
  const cv = createCanvas(w, h);
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  const rows = 4; const cols = 12;
  const padX = w * 0.07; const padY = h * 0.20;
  const dx = (w - padX * 2) / (cols - 1);
  const dy = (h - padY * 2) / (rows - 1);
  for (let r = 0; r < rows; r++) {
    const yBase = padY + r * dy;
    const isEdge = r === 0 || r === rows - 1;
    for (let c = 0; c < cols; c++) {
      if (isEdge && (c === 0 || c === cols - 1)) continue;
      const cx = padX + c * dx;
      const u = c / (cols - 1) - 0.5;
      const cy = yBase + u * u * h * 0.06;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(w * 0.0154, h * 0.049);
      const g = ctx.createRadialGradient(0, 0, 0.65, 0, 0, 1.0);
      g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
      g.addColorStop(0.82, 'rgba(255,255,255,0.92)');
      g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 1.0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createBadgeTexture(letter = 'R', bgHex = '#d88776', fgHex = '#f2eee8') {
  if (typeof document === 'undefined') return makeFallbackDataTexture(216, 135, 118, 255, true);
  const size = 256;
  const cv = createCanvas(size, size);
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = bgHex;
  ctx.beginPath(); ctx.arc(size * 0.5, size * 0.5, size * 0.44, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = fgHex;
  ctx.lineWidth = size * 0.036;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';
  ctx.miterLimit = 4;
  const ch = String(letter || 'R').toUpperCase();
  if (ch === 'R') {
    const sx = size * 0.39; const top = size * 0.31; const bot = size * 0.70; const mid = size * 0.505;
    const bowlR = (mid - top) * 0.5;
    ctx.beginPath();
    ctx.moveTo(sx, bot); ctx.lineTo(sx, top); ctx.lineTo(size * 0.525, top);
    ctx.arc(size * 0.525, top + bowlR, bowlR, -Math.PI * 0.5, Math.PI * 0.5, false);
    ctx.lineTo(sx, mid); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(size * 0.515, mid); ctx.lineTo(size * 0.635, bot); ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(size * 0.415, size * 0.31);
    ctx.lineTo(size * 0.415, size * 0.682);
    ctx.lineTo(size * 0.615, size * 0.682);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createRadialBrushTextures() {
  if (typeof document === 'undefined') {
    const normalMap = makeFallbackDataTexture(128, 128, 255, 255, false);
    const roughnessMap = makeFallbackDataTexture(68, 68, 68, 255, false);
    return { normalMap, roughnessMap, dispose() { normalMap.dispose(); roughnessMap.dispose(); } };
  }
  const size = 256;
  const normCv = createCanvas(size, size);
  const roughCv = createCanvas(size, size);
  const normCtx = normCv.getContext('2d');
  const roughCtx = roughCv.getContext('2d');
  const normImg = normCtx.createImageData(size, size);
  const roughImg = roughCtx.createImageData(size, size);
  const hf = new Float32Array(size * size);
  for (let py = 0; py < size; py++) {
    const v = py / size;
    for (let px = 0; px < size; px++) {
      const u = px / size;
      const band = Math.sin(v * 180.0) * 0.25 + (periodicValueNoise(u * 0.25, v, 64, 515) - 0.5) * 0.45;
      const h = clamp01(0.5 + band * 0.45 + (periodicHash2D(px, py, size, 616) - 0.5) * 0.16);
      hf[py * size + px] = h;
      const rb = Math.round(clamp01(0.28 + (1.0 - h) * 0.10) * 255);
      const idx = (py * size + px) * 4;
      roughImg.data[idx] = roughImg.data[idx + 1] = roughImg.data[idx + 2] = rb;
      roughImg.data[idx + 3] = 255;
    }
  }
  normImg.data.set(buildSobelNormalData(hf, size, size, 1.4, true));
  normCtx.putImageData(normImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  const normalMap = new THREE.CanvasTexture(normCv); normalMap.colorSpace = THREE.NoColorSpace;
  const roughnessMap = new THREE.CanvasTexture(roughCv); roughnessMap.colorSpace = THREE.NoColorSpace;
  for (const t of [normalMap, roughnessMap]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    t.needsUpdate = true;
  }
  return { normalMap, roughnessMap, dispose() { normalMap.dispose(); roughnessMap.dispose(); } };
}

export function createVentDimpleNormalMap(variant = 'side') {
  if (typeof document === 'undefined') return makeFallbackDataTexture(128, 128, 255, 255, false);
  const w = variant === 'side' ? TEX_CAP : 256;
  const h = variant === 'side' ? Math.round(TEX_CAP * 0.25) : 96;
  const cv = createCanvas(w, h);
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#c8c8c8';
  ctx.fillRect(0, 0, w, h);
  const drawDimple = (cx, cy, rx, ry) => {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0.12, 0, 0, 1.0);
    g.addColorStop(0.0, '#080808');
    g.addColorStop(0.46, '#1a1a1a');
    g.addColorStop(0.76, '#a4a4a4');
    g.addColorStop(0.92, '#dcdcdc');
    g.addColorStop(1.0, '#c8c8c8');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 1.0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  if (variant === 'side') {
    const rows = 4; const cols = 12;
    const padX = w * 0.07; const padY = h * 0.20;
    const dx = (w - padX * 2) / (cols - 1);
    const dy = (h - padY * 2) / (rows - 1);
    for (let r = 0; r < rows; r++) {
      const yBase = padY + r * dy;
      const isEdge = r === 0 || r === rows - 1;
      for (let c = 0; c < cols; c++) {
        if (isEdge && (c === 0 || c === cols - 1)) continue;
        const u = c / (cols - 1) - 0.5;
        drawDimple(padX + c * dx, yBase + u * u * h * 0.06, w * 0.0148, h * 0.047);
      }
    }
  } else {
    const rows = [
      { y: 0.22, n: 10, span: 0.72 },
      { y: 0.41, n: 12, span: 0.86 },
      { y: 0.60, n: 12, span: 0.86 },
      { y: 0.79, n: 10, span: 0.72 },
    ];
    for (const row of rows) {
      const span = w * row.span;
      const x0 = (w - span) * 0.5;
      const step = span / Math.max(1, row.n - 1);
      for (let i = 0; i < row.n; i++) drawDimple(x0 + i * step, row.y * h, 4.6, 4.6);
    }
  }
  const img = ctx.getImageData(0, 0, w, h);
  const hf = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) hf[i] = img.data[i * 4] / 255;
  const nOut = ctx.createImageData(w, h);
  nOut.data.set(buildSobelNormalData(hf, w, h, 3.0, false));
  ctx.putImageData(nOut, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createContactAoRingTexture(innerHole = 0.56, peakR = 0.68) {
  if (typeof document === 'undefined') return makeFallbackDataTexture(0, 0, 0, 0, false);
  const size = 128;
  const cv = createCanvas(size, size);
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(size, size);
  const invHalf = 2.0 / size;
  for (let py = 0; py < size; py++) {
    const ny = (py + 0.5) * invHalf - 1.0;
    for (let px = 0; px < size; px++) {
      const nx = (px + 0.5) * invHalf - 1.0;
      const r = Math.hypot(nx, ny);
      let a = 0.0;
      if (r >= innerHole && r < 0.99) {
        if (r <= peakR) a = innerHole <= 0.0 ? 1.0 : smoothstep(innerHole, peakR, r);
        else {
          const t = (r - peakR) / Math.max(0.01, 0.99 - peakR);
          a = (1.0 - t) * (1.0 - t) * (1.0 - smoothstep(0.85, 0.99, r) * 0.5);
        }
      }
      const idx = (py * size + px) * 4;
      img.data[idx + 3] = Math.round(clamp01(a) * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
