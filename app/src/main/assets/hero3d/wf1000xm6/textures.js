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

export function createSonyWordmarkTexture(hexColor = '#ffffff') {
  if (typeof document === 'undefined') return makeFallbackDataTexture(255, 255, 255, 255, true);
  // 1024x256 (4:1). Case lid plane is 17.5x3.4mm (5.147:1) and bud patch is
  // 6.5x1.28mm (5.078:1); pre-compensate the content box for that 4:1 -> ~5.11:1
  // UV stretch so both surfaces display the authentic 5.6818:1 wordmark.
  const w = 1024;
  const h = 256;
  const cv = createCanvas(w, h);
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = typeof hexColor === 'number' ? `#${hexColor.toString(16).padStart(6, '0')}` : String(hexColor || '#ffffff');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const geomAspect = 5.112;
  const boxW = w * 0.82;
  const boxH = boxW * geomAspect / (SONY_WM_ASPECT * (w / h));
  fillSonyWordmark(ctx, w * 0.5, h * 0.5, boxW, boxH);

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
      const rVal = clamp01(0.95 - hVal * 0.23 + pore1 * 0.03 - wall1 * 0.02);

      const idx = (py * size + px) * 4;
      const mByte = Math.round(clamp01(mVal) * 255);
      const rByte = Math.round(rVal * 255);
      mapImg.data[idx] = mapImg.data[idx + 1] = mapImg.data[idx + 2] = mByte;
      mapImg.data[idx + 3] = 255;
      roughImg.data[idx] = roughImg.data[idx + 1] = roughImg.data[idx + 2] = rByte;
      roughImg.data[idx + 3] = 255;
    }
  }
  normImg.data.set(buildSobelNormalData(heightField, size, size, 3.1 * (size / 1024), true));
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
