import * as THREE from '../lib/three.module.min.js';

/**
 * Procedural PBR texture factory for Sony WH-1000XM5 (V2 5/5 parity, mobile-lean <= 512px).
 * - Fixed 5-arg buildSobelNormalData(height, w, h, strength, wrap)
 * - Shared single-pass builders for both headphones and carry case (zero duplicate textures!)
 * - Pure deterministic vector-path Sony Clarendon/Clearface serif wordmarks
 * - Node/headless safe via DataTexture fallbacks when `document` is undefined
 */

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function smoothStepQuintic(edgeMin, edgeMax, inputValue) {
  const t = clamp01((inputValue - edgeMin) / (edgeMax - edgeMin));
  return t * t * t * (t * (t * 6 - 15) + 10);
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

export function buildSobelNormalData(height, w, h, strength = 2.0, wrap = true) {
  const out = new Uint8Array(w * h * 4);
  const sample = (x, y) => {
    const ix = wrap ? ((x % w) + w) % w : Math.max(0, Math.min(w - 1, x));
    const iy = wrap ? ((y % h) + h) % h : Math.max(0, Math.min(h - 1, y));
    return height[iy * w + ix];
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
      const i = (y * w + x) * 4;
      out[i] = clampByte((nx * invLen * 0.5 + 0.5) * 255);
      out[i + 1] = clampByte((ny * invLen * 0.5 + 0.5) * 255);
      out[i + 2] = clampByte((nz * invLen * 0.5 + 0.5) * 255);
      out[i + 3] = 255;
    }
  }
  return out;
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
  tex.needsUpdate = true;
  return tex;
}

function configureRepeat(tex, rx, ry, aniso = 8) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = aniso;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function configureClamp(tex, aniso = 8) {
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = aniso;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function makeLabelCanvasTex(w, h, drawFn, aniso = 8) {
  if (typeof document === 'undefined') {
    const tex = new THREE.DataTexture(new Uint8Array(w * h * 4), w, h, THREE.RGBAFormat);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  drawFn(cv.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return configureClamp(tex, aniso);
}

function hexToRgbBytes(hexCss) {
  const s = hexCss.replace('#', '');
  return [
    parseInt(s.slice(0, 2), 16),
    parseInt(s.slice(2, 4), 16),
    parseInt(s.slice(4, 6), 16),
  ];
}

/* -------------------------------------------------------------------------- */
/* Pure Vector Sony Clarendon/Clearface Serif Wordmark Glyphs                 */
/* -------------------------------------------------------------------------- */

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

export function createSonyWordmarkTexture(rotationDirection = -1, aniso = 8) {
  // 384x1024 keeps the original 192x512 (3:8) UV canvas aspect used by the
  // 0.036 x 0.114m yoke tongue patch (3.167:1). Pre-compensate the content box
  // so the tongue displays the authentic 5.6818:1 wordmark with zero stretch.
  return makeLabelCanvasTex(
    384,
    1024,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.rotate(rotationDirection * (Math.PI / 2));
      ctx.fillStyle = '#ffffff';
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const geomAspect = 0.114 / 0.036;
      const boxW = h * 0.88;
      const boxH = boxW * geomAspect / (SONY_WM_ASPECT * (h / w));
      fillSonyWordmark(ctx, 0, 0, boxW, boxH);
      ctx.restore();
    },
    aniso,
  );
}
export function createHeadbandBadgeTexture(channelLetter = 'R', aniso = 8) {
  return makeLabelCanvasTex(
    256,
    256,
    (ctx, size) => {
      ctx.clearRect(0, 0, size, size);
      const cx = size * 0.5;
      const cy = size * 0.5;
      const r = size * 0.45;

      ctx.beginPath();
      ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = channelLetter === 'R' ? '#c43e32' : '#7c8086';
      ctx.fill();

      ctx.lineWidth = channelLetter === 'R' ? 3 : 4;
      ctx.strokeStyle = channelLetter === 'R' ? 'rgba(30,12,10,0.35)' : 'rgba(26,28,32,0.52)';
      ctx.stroke();

      ctx.fillStyle = channelLetter === 'R' ? '#1a1716' : '#16181b';
      ctx.font = '800 132px "Helvetica Neue", "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(channelLetter, cx, cy + 6);
    },
    aniso,
  );
}

export function createRimLabelTexture(labelType = 'ncamb', aniso = 8) {
  return makeLabelCanvasTex(
    512,
    160,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = '#ffffff';
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      if (labelType === 'power') {
        const px = w * 0.34;
        const cy = h * 0.5;
        ctx.lineWidth = 12.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.arc(px, cy + 5, 36, -Math.PI * 0.28, Math.PI * 1.28, false);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px, cy - 40);
        ctx.lineTo(px, cy + 2);
        ctx.stroke();

        const bx = w * 0.66;
        ctx.lineWidth = 9.5;
        ctx.beginPath();
        ctx.moveTo(bx, cy - 38);
        ctx.lineTo(bx, cy + 38);
        ctx.lineTo(bx + 25, cy + 16);
        ctx.lineTo(bx - 18, cy - 16);
        ctx.moveTo(bx - 18, cy + 16);
        ctx.lineTo(bx + 25, cy - 16);
        ctx.lineTo(bx, cy - 38);
        ctx.stroke();
      } else {
        ctx.font = '700 94px "Helvetica Neue", "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('NC/AMB', w * 0.5, h * 0.52);
      }
    },
    aniso,
  );
}

/* -------------------------------------------------------------------------- */
/* Headphone Surface Builders (512px max)                                     */
/* -------------------------------------------------------------------------- */

function buildSoftTouchShellMaps(size = 512) {
  const height = new Float32Array(size * size);
  const roughData = new Uint8Array(size * size * 4);
  const plateauRoughData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      // High-frequency soft-touch polymer micro-stipple (fine bead-blasted resin, zero clay smoothness)
      const micro = periodicHash2D(x, y, size, 17);
      const stipple = periodicValueNoise(u, v, 110, 110, 23);
      const grain2 = periodicValueNoise(u, v, 128, 128, 31);
      const fine = periodicValueNoise(u, v, 64, 64, 47);
      const soft = periodicValueNoise(u, v, 20, 20, 67);
      const macro = periodicValueNoise(u, v, 6, 6, 83);
      const h = 0.06 * micro + 0.24 * stipple + 0.20 * grain2 + 0.14 * fine + 0.20 * soft + 0.16 * macro;
      height[y * size + x] = h;

      const p = (y * size + x) * 4;
      // Ultra-refined soft-touch polymer roughness [0.36..0.48]: smooth satin glide, zero frost
      const rShell = clampByte((0.40 + (1.0 - h) * 0.04) * 255);
      roughData[p] = roughData[p + 1] = roughData[p + 2] = rShell;
      roughData[p + 3] = 255;

      // Flat capacitive touch plateau: slightly silkier satin [0.36..0.46] vs shell [0.36..0.48]
      const rPlat = clampByte((0.40 + (1.0 - h) * 0.04) * 255);
      plateauRoughData[p] = plateauRoughData[p + 1] = plateauRoughData[p + 2] = rPlat;
      plateauRoughData[p + 3] = 255;
    }
  }

  return {
    normalData: buildSobelNormalData(height, size, size, 0.85, true),
    roughData,
    plateauRoughData,
  };
}

function buildSoftFitLeatheretteMaps(size = 512, includeEdgeWrinkles = false) {
  const cellsA = includeEdgeWrinkles ? 52 : 38;
  const cellsB = includeEdgeWrinkles ? 96 : 72;
  const height = new Float32Array(size * size);
  const roughData = new Uint8Array(size * size * 4);
  const albedoModData = new Uint8Array(size * size * 4);

  const evalCell = (fx, fy, cells, seedA, seedB) => {
    const cx = Math.floor(fx);
    const cy = Math.floor(fy);
    let d1 = 9.0;
    let d2 = 9.0;
    let cellSeed = 0.5;
    for (let oy = -1; oy <= 1; oy += 1) {
      for (let ox = -1; ox <= 1; ox += 1) {
        const ncx = ((cx + ox) % cells + cells) % cells;
        const ncy = ((cy + oy) % cells + cells) % cells;
        const jx = 0.06 + periodicHash2D(ncx, ncy, cells, seedA) * 0.88;
        const jy = 0.06 + periodicHash2D(ncx, ncy, cells, seedB) * 0.88;
        const dist = Math.hypot(fx - (cx + ox + jx), fy - (cy + oy + jy));
        if (dist < d1) {
          d2 = d1;
          d1 = dist;
          cellSeed = periodicHash2D(ncx, ncy, cells, seedA + 37);
        } else if (dist < d2) {
          d2 = dist;
        }
      }
    }
    return { edge: Math.max(0, d2 - d1), dome: Math.exp(-d1 * d1 * 2.2), cellSeed };
  };

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    const wrinkleBand = includeEdgeWrinkles
      ? Math.pow(smoothstep(0.64, 0.84, v), 1.6) * (1.0 - 0.65 * smoothstep(0.89, 0.96, v))
      : 0.0;

    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const wx = (periodicValueNoise(u, v, 8, 8, 307) - 0.5) * 0.45;
      const wy = (periodicValueNoise(u, v, 8, 8, 353) - 0.5) * 0.45;
      const p1 = evalCell((u + wx * 0.06) * cellsA, (v + wy * 0.06) * cellsA, cellsA, 19, 53);
      const p2 = evalCell((u - wy * 0.04) * cellsB, (v + wx * 0.04) * cellsB, cellsB, 71, 113);

      const domeA = (0.62 * p1.dome + 0.38 * Math.pow(clamp01(p1.edge * 1.9), 0.55)) * (0.90 + 0.10 * p1.cellSeed);
      const domeB = p2.dome * 0.55;
      const poreMicro = (periodicHash2D(x, y, size, 151) - 0.5) * 0.015;
      const fineNoise = (periodicValueNoise(u, v, 96, 96, 197) - 0.5) * 0.03;
      const hideSwell = (periodicValueNoise(u, v, 6, 3, 193) - 0.5) * 0.04;

      let wrinkle = 0.0;
      if (includeEdgeWrinkles && wrinkleBand > 0.005) {
        const warpA = (periodicValueNoise(u, v, 5, 4, 211) - 0.5) * 0.85;
        const w1 = Math.sin((u * 8.0 + warpA) * Math.PI * 2.0);
        const w2 = Math.sin((u * 13.0 - warpA * 0.9 + v * 0.6) * Math.PI * 2.0);
        const sharpFold = -(Math.pow(Math.max(0, -w1), 2.8) * 0.075 + Math.pow(Math.max(0, -w2), 3.0) * 0.030);
        const lift = Math.max(0, w1) * 0.025;
        wrinkle = (sharpFold + lift) * wrinkleBand;
      }

      const h = clamp01(0.36 + domeA * 0.28 + domeB * 0.14 + fineNoise * 0.85 + hideSwell * 0.75 + poreMicro + wrinkle);
      height[y * size + x] = h;

      // Subtle outer-edge tuck AO where earpad cushion seats into padSeamMesh (V in [0.00..0.065])
      const seamTuck = includeEdgeWrinkles
        ? Math.pow(1.0 - smoothstep(0.0, 0.065, v), 1.6)
        : 0.0;
      const seamTuckAo = 1.0 - 0.14 * seamTuck;

      // Valley AO so leatherette pebbles read crisp & dimensional at close macro
      const ao = clamp01((0.955 + domeA * 0.045 + Math.min(0, wrinkle) * 0.22) * seamTuckAo);
      const aByte = clampByte(ao * 255);
      // Supple Soft-Fit leatherette roughness: subtle smooth variation 0.34 (pebble peaks) -> 0.50 (soft creases)
      const peak = clamp01(domeA * 0.72 + domeB * 0.52);
      const rVal = Math.min(0.50, Math.max(0.40, 0.50 - peak * 0.08 - fineNoise * 0.10 + Math.max(0, -wrinkle) * 0.22 + seamTuck * 0.01));
      const rByte = clampByte(rVal * 255);
      const p = (y * size + x) * 4;
      roughData[p] = roughData[p + 1] = roughData[p + 2] = rByte;
      roughData[p + 3] = 255;
      albedoModData[p] = albedoModData[p + 1] = albedoModData[p + 2] = aByte;
      albedoModData[p + 3] = 255;
    }
  }

  return {
    normalData: buildSobelNormalData(height, size, size, 0.72, true),
    roughData,
    albedoModData,
  };
}

function buildBrushedMetalMaps(w = 512, h = 256, streaksAlongV = true, rMin = 0.34, rMax = 0.46, seed = 109) {
  const height = new Float32Array(w * h);
  const roughData = new Uint8Array(w * h * 4);

  for (let y = 0; y < h; y += 1) {
    const v = y / h;
    for (let x = 0; x < w; x += 1) {
      const u = x / w;
      const along = streaksAlongV ? v : u;
      const across = streaksAlongV ? u : v;
      const acrossPx = streaksAlongV ? x : y;
      const acrossSize = streaksAlongV ? w : h;

      const lineBase = periodicHash2D(acrossPx, 0, acrossSize, seed);
      const lineFine = periodicValueNoise(across, along, 128, 4, seed + 11);
      const lineMed = periodicValueNoise(across, along, 64, 3, seed + 23);
      const lineDrift = periodicValueNoise(across, along, 24, 2, seed + 37);
      const s = 0.38 * lineBase + 0.32 * lineFine + 0.22 * lineMed + 0.08 * lineDrift;
      height[y * w + x] = s;

      const rVal = rMin + (1.0 - s) * (rMax - rMin);
      const rByte = clampByte(rVal * 255);
      const p = (y * w + x) * 4;
      roughData[p] = roughData[p + 1] = roughData[p + 2] = rByte;
      roughData[p + 3] = 255;
    }
  }

  return {
    normalData: buildSobelNormalData(height, w, h, 1.9, true),
    roughData,
  };
}

function buildWovenAcousticScrimMaps(size = 512) {
  const colorData = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);
  const roughData = new Uint8Array(size * size * 4);
  const cells = 112;

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    const ny = (v - 0.5) * 2.0;
    const fy = v * cells;
    const cy = Math.floor(fy);
    const ly = fy - cy;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const nx = (u - 0.5) * 2.0;
      const r = Math.hypot(nx, ny);
      const edgeAo = 1.0 - 0.58 * Math.pow(smoothstep(0.32, 0.96, r), 1.35);

      const fx = u * cells;
      const cx = Math.floor(fx);
      const lx = fx - cx;

      const warpTop = (cx + cy) % 2 === 0;
      const nxW = (lx - 0.5) * 2.15;
      const nxF = (ly - 0.5) * 2.15;
      const pW = Math.max(0, 1.0 - nxW * nxW);
      const pF = Math.max(0, 1.0 - nxF * nxF);
      const fuzz = (periodicHash2D(x, y, size, 173) - 0.5) * 0.05;
      const h = clamp01((warpTop ? Math.max(pW, pF * 0.50) : Math.max(pF, pW * 0.50)) * 0.88 + 0.08 + fuzz);
      height[y * size + x] = h;

      const lum = clampByte((0.46 + h * 0.52) * edgeAo * 255);
      const rByte = clampByte((0.99 - h * 0.05) * 255);
      const p = (y * size + x) * 4;
      colorData[p] = lum;
      colorData[p + 1] = lum;
      colorData[p + 2] = Math.min(255, lum + 2);
      colorData[p + 3] = 255;
      roughData[p] = roughData[p + 1] = roughData[p + 2] = rByte;
      roughData[p + 3] = 255;
    }
  }

  return {
    colorData,
    normalData: buildSobelNormalData(height, size, size, 2.3, false),
    roughData,
  };
}

function buildMicGrilleMeshMaps(w = 512, h = 128) {
  const colorData = new Uint8Array(w * h * 4);
  const height = new Float32Array(w * h);
  const roughData = new Uint8Array(w * h * 4);
  const cols = 18;
  const rows = 5;

  for (let y = 0; y < h; y += 1) {
    const v = y / h;
    const fy = v * rows;
    const ry = Math.floor(fy);
    const ly = fy - ry;
    const rowShift = (ry % 2) * 0.5;
    for (let x = 0; x < w; x += 1) {
      const u = x / w;
      const fx = u * cols + rowShift;
      const rx = Math.floor(fx);
      const lx = fx - rx;

      const dHole = Math.hypot((lx - 0.5) * 1.15, (ly - 0.5) * 1.15);
      const inHole = 1.0 - smoothstep(0.24, 0.34, dHole);
      const rim = (1.0 - smoothstep(0.32, 0.44, dHole)) * smoothstep(0.24, 0.34, dHole);
      const micro = (periodicHash2D(x, y, w, 241) - 0.5) * 0.05;
      const hVal = clamp01(0.76 + rim * 0.14 - inHole * 0.68 + micro);
      height[y * w + x] = hVal;

      const lum = clampByte((0.92 - inHole * 0.84 + rim * 0.10 + micro) * 255);
      const rVal = clamp01(0.28 + inHole * 0.67 + micro * 0.15);
      const rByte = clampByte(rVal * 255);
      const p = (y * w + x) * 4;
      colorData[p] = lum;
      colorData[p + 1] = lum;
      colorData[p + 2] = lum;
      colorData[p + 3] = 255;
      roughData[p] = roughData[p + 1] = roughData[p + 2] = rByte;
      roughData[p + 3] = 255;
    }
  }

  return {
    colorData,
    normalData: buildSobelNormalData(height, w, h, 2.0, true),
    roughData,
    w,
    h,
  };
}

function buildUsbTongueData(w = 256, h = 64) {
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    const isEdge = y <= 4 || y >= h - 5;
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4;
      let r = isEdge ? 72 : 38;
      let g = isEdge ? 74 : 40;
      let b = isEdge ? 80 : 44;
      if (y >= 6 && y <= 24 && x >= 18 && x <= w - 18) {
        const slot = ((x - 18) / (w - 36)) * 12;
        const frac = slot - Math.floor(slot);
        if (frac > 0.24 && frac < 0.76) {
          r = 196;
          g = 158;
          b = 92;
        }
      }
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  return data;
}

function buildPocketAoAlphaMap() {
  const s = 64;
  const data = new Uint8Array(s * s * 4);
  for (let y = 0; y < s; y += 1) {
    const dy = (y / (s - 1)) * 2 - 1;
    for (let x = 0; x < s; x += 1) {
      const dx = (x / (s - 1)) * 2 - 1;
      const r = Math.hypot(dx, dy);
      const a = clamp01((1 - smoothStepQuintic(0.55, 1.0, r)) * smoothStepQuintic(0.28, 0.62, r));
      const b = Math.round(a * 255);
      const i = (y * s + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, s, s, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/* -------------------------------------------------------------------------- */
/* Carry Case Builders (512px max)                                            */
/* -------------------------------------------------------------------------- */

function buildWovenTwillScalarData(size = 512) {
  const cells = 72;
  const height = new Float32Array(size * size);
  const toneMask = new Float32Array(size * size);
  const roughData = new Uint8Array(size * size * 4);
  const aoData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    const fy = v * cells;
    const cy = Math.floor(fy);
    const ly = fy - cy;

    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const fx = u * cells;
      const cx = Math.floor(fx);
      const lx = fx - cx;

      const warpOnTop = ((cx + cy) & 1) === 0;
      const warpSlub = (periodicHash2D(cx, Math.floor(cy / 3), cells, 73) - 0.5) * 0.22;
      const weftSlub = (periodicHash2D(Math.floor(cx / 3), cy, cells, 97) - 0.5) * 0.22;
      const warpShort = (periodicHash2D(cx, Math.floor(cy / 6), cells, 17) - 0.5) * 0.14;
      const weftShort = (periodicHash2D(Math.floor(cx / 6), cy, cells, 31) - 0.5) * 0.14;
      const microFleck = (periodicHash2D(cx, cy, cells, 131) - 0.5) * 0.20;

      const nxWarp = (lx - 0.5) * 2.06;
      const nxWeft = (ly - 0.5) * 2.06;
      const warpProf = Math.max(0, 1.0 - nxWarp * nxWarp);
      const weftProf = Math.max(0, 1.0 - nxWeft * nxWeft);

      const warpWave = 0.5 + 0.5 * Math.cos(((fy + cx) / 2.0) * Math.PI);
      const weftWave = 0.5 + 0.5 * Math.cos(((fx + cy + 1) / 2.0) * Math.PI);
      const fuzz = (periodicHash2D(x, y, size, 89) - 0.5) * 0.04;

      const hWarp = Math.pow(warpProf, 0.58) * (0.48 + 0.44 * warpWave) + (warpSlub + warpShort) * 0.24 * warpProf;
      const hWeft = Math.pow(weftProf, 0.58) * (0.46 + 0.44 * weftWave) + (weftSlub + weftShort) * 0.24 * weftProf;

      const h = warpOnTop ? Math.max(hWarp, hWeft * 0.74) : Math.max(hWeft, hWarp * 0.74);
      const isWarp = warpOnTop ? hWarp >= hWeft * 0.74 : hWeft < hWarp * 0.74;
      const crossAO = Math.min(1.0, Math.pow(Math.max(0.0, h), 0.65) * 1.05);
      const finalH = clamp01(h + fuzz);

      const idx = y * size + x;
      height[idx] = finalH;

      const yarnTone = isWarp ? (warpSlub + warpShort * 0.7) : (weftSlub + weftShort * 0.7);
      const heather = (isWarp ? 0.53 : 0.45) + yarnTone * 0.78 + microFleck * 0.75 + (finalH - 0.52) * 0.42;
      toneMask[idx] = clamp01(heather);

      const rVal = 0.85 - Math.pow(finalH, 0.85) * 0.13 + (periodicHash2D(x, y, size, 157) - 0.5) * 0.03;
      const rByte = clampByte(rVal * 255);
      const aoByte = clampByte((0.60 + crossAO * 0.40) * 255);
      const p = idx * 4;
      roughData[p] = roughData[p + 1] = roughData[p + 2] = rByte;
      roughData[p + 3] = 255;
      aoData[p] = aoData[p + 1] = aoData[p + 2] = aoByte;
      aoData[p + 3] = 255;
    }
  }

  return {
    normalData: buildSobelNormalData(height, size, size, 1.6, true),
    roughData,
    aoData,
    toneMask,
    size,
  };
}

function buildWovenColorData(twillScalars, baseHex, threadHex, shadowHex) {
  const { toneMask, size } = twillScalars;
  const base = hexToRgbBytes(baseHex);
  const hi = hexToRgbBytes(threadHex);
  const lo = hexToRgbBytes(shadowHex);
  const out = new Uint8Array(size * size * 4);

  for (let i = 0; i < size * size; i += 1) {
    const t = toneMask[i];
    let r;
    let g;
    let b;
    if (t < 0.46) {
      const f = t / 0.46;
      r = lo[0] + (base[0] - lo[0]) * f;
      g = lo[1] + (base[1] - lo[1]) * f;
      b = lo[2] + (base[2] - lo[2]) * f;
    } else {
      const f = Math.min(1.0, (t - 0.46) / 0.54);
      r = base[0] + (hi[0] - base[0]) * f;
      g = base[1] + (hi[1] - base[1]) * f;
      b = base[2] + (hi[2] - base[2]) * f;
    }
    const p = i * 4;
    out[p] = clampByte(r);
    out[p + 1] = clampByte(g);
    out[p + 2] = clampByte(b);
    out[p + 3] = 255;
  }
  return out;
}

function buildZipperCoilMaps(w = 512, h = 64) {
  const coils = 64;
  const height = new Float32Array(w * h);
  const roughData = new Uint8Array(w * h * 4);
  const albedoMask = new Float32Array(w * h);

  for (let y = 0; y < h; y += 1) {
    const v = y / (h - 1);
    const edgeDist = Math.abs(v - 0.5) * 2.0;

    for (let x = 0; x < w; x += 1) {
      const u = x / w;
      const pTop = (u * coils) % 1.0;
      const pBot = (u * coils + 0.5) % 1.0;

      const dxTop = (pTop - 0.5) * 2.25;
      const dxBot = (pBot - 0.5) * 2.25;
      const upperLoop = v > 0.36 ? Math.max(0, 1.0 - dxTop * dxTop) * Math.sin(Math.min(1, Math.max(0, (v - 0.36) / 0.44)) * Math.PI) : 0;
      const lowerLoop = v < 0.64 ? Math.max(0, 1.0 - dxBot * dxBot) * Math.sin(Math.min(1, Math.max(0, (0.64 - v) / 0.44)) * Math.PI) : 0;
      const tooth = Math.pow(Math.max(upperLoop, lowerLoop), 0.55);

      const centerSplit = Math.exp(-Math.pow((v - 0.5) / 0.055, 2)) * 0.56;
      const tapeRib = edgeDist > 0.58 ? 0.16 * (0.5 + 0.5 * Math.sin(v * 56.0 * Math.PI)) : 0;
      const finalH = clamp01(0.14 + tooth * 0.86 - centerSplit + tapeRib);

      const idx = y * w + x;
      height[idx] = finalH;
      albedoMask[idx] = clamp01(tooth * 0.86 + 0.14 - centerSplit * 0.42);

      const rVal = 0.94 - tooth * 0.60;
      const rByte = clampByte(rVal * 255);
      const p = idx * 4;
      roughData[p] = roughData[p + 1] = roughData[p + 2] = rByte;
      roughData[p + 3] = 255;
    }
  }

  return {
    normalData: buildSobelNormalData(height, w, h, 2.2, true),
    roughData,
    albedoMask,
    w,
    h,
  };
}

function buildZipperColorData(coil) {
  const { albedoMask, w, h } = coil;
  const out = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i += 1) {
    const shade = clampByte((0.54 + albedoMask[i] * 0.68) * 255);
    const p = i * 4;
    out[p] = out[p + 1] = out[p + 2] = shade;
    out[p + 3] = 255;
  }
  return out;
}

function buildGrosgrainRibbonMaps(w = 512, h = 256) {
  const ribs = 96;
  const warpCols = 36;
  const height = new Float32Array(w * h);
  const roughData = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    const v = y / h;
    const warpRidge = 0.5 + 0.5 * Math.cos(v * warpCols * Math.PI * 2);
    for (let x = 0; x < w; x += 1) {
      const u = x / w;
      const weftRib = 0.5 + 0.5 * Math.cos(u * ribs * Math.PI * 2);
      const jit = (periodicHash2D(x, y, w, 173) - 0.5) * 0.08;
      const val = clamp01(0.22 + weftRib * 0.56 + warpRidge * 0.14 + jit);
      const idx = y * w + x;
      height[idx] = val;
      const rByte = clampByte((0.88 - weftRib * 0.14) * 255);
      const p = idx * 4;
      roughData[p] = roughData[p + 1] = roughData[p + 2] = rByte;
      roughData[p + 3] = 255;
    }
  }
  return { normalData: buildSobelNormalData(height, w, h, 1.6, true), roughData, w, h };
}

function buildFlockedFeltMaps(size = 512) {
  const height = new Float32Array(size * size);
  const roughData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const cloud = periodicValueNoise(u, v, 16, 16, 19) * 0.25;
      const fine = periodicValueNoise(u, v, 80, 80, 41) * 0.35;
      const speck = periodicHash2D(x, y, size, 67) * 0.08;
      height[y * size + x] = 0.22 + cloud + fine + speck;
    }
  }

  const fibers = 6000;
  for (let i = 0; i < fibers; i += 1) {
    const x0 = periodicHash2D(i, 7, 65521, 203) * size;
    const y0 = periodicHash2D(i, 19, 65521, 211) * size;
    const ang = periodicHash2D(i, 31, 65521, 223) * Math.PI * 2;
    const len = 2 + periodicHash2D(i, 43, 65521, 227) * 5;
    const delta = (periodicHash2D(i, 59, 65521, 229) - 0.36) * 0.42;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const steps = Math.ceil(len);
    for (let s = 0; s <= steps; s += 1) {
      const px = ((Math.round(x0 + ca * s) % size) + size) % size;
      const py = ((Math.round(y0 + sa * s) % size) + size) % size;
      const idx = py * size + px;
      height[idx] = clamp01(height[idx] + delta * (1 - s / (steps + 1)));
    }
  }

  for (let i = 0; i < size * size; i += 1) {
    const rByte = clampByte((0.91 + (1.0 - height[i]) * 0.08) * 255);
    const p = i * 4;
    roughData[p] = roughData[p + 1] = roughData[p + 2] = rByte;
    roughData[p + 3] = 255;
  }

  return { height, normalData: buildSobelNormalData(height, size, size, 1.85, true), roughData, size };
}

function buildFeltColorData(feltMaps, baseHex, fiberHex) {
  const { height, size } = feltMaps;
  const base = hexToRgbBytes(baseHex);
  const fib = hexToRgbBytes(fiberHex);
  const out = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i += 1) {
    const f = clamp01((height[i] - 0.25) * 1.45);
    const p = i * 4;
    out[p] = clampByte(base[0] * (0.82 + 0.18 * f) + (fib[0] - base[0]) * f * 0.88);
    out[p + 1] = clampByte(base[1] * (0.82 + 0.18 * f) + (fib[1] - base[1]) * f * 0.88);
    out[p + 2] = clampByte(base[2] * (0.82 + 0.18 * f) + (fib[2] - base[2]) * f * 0.88);
    out[p + 3] = 255;
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/* Public Texture Factories (zero duplicate allocations)                      */
/* -------------------------------------------------------------------------- */

export function createHeadphoneTextures(renderer = null) {
  const maxAniso = renderer?.capabilities?.getMaxAnisotropy
    ? Math.max(1, Math.min(8, renderer.capabilities.getMaxAnisotropy()))
    : 8;

  const shell = buildSoftTouchShellMaps(512);
  const shellNormalMap = configureRepeat(
    makeCanvasOrDataTex(512, 512, (d) => d.set(shell.normalData), THREE.NoColorSpace),
    3.4, 4.0, maxAniso,
  );
  const shellRoughnessMap = configureRepeat(
    makeCanvasOrDataTex(512, 512, (d) => d.set(shell.roughData), THREE.NoColorSpace),
    3.4, 4.0, maxAniso,
  );
  const plateauRoughnessMap = configureRepeat(
    makeCanvasOrDataTex(512, 512, (d) => d.set(shell.plateauRoughData), THREE.NoColorSpace),
    3.4, 4.0, maxAniso,
  );

  const earpadLeather = buildSoftFitLeatheretteMaps(512, true);
  const earpadLeatherNormalMap = configureRepeat(
    makeCanvasOrDataTex(512, 512, (d) => d.set(earpadLeather.normalData), THREE.NoColorSpace),
    2.0, 1.0, maxAniso,
  );
  const earpadLeatherRoughnessMap = configureRepeat(
    makeCanvasOrDataTex(512, 512, (d) => d.set(earpadLeather.roughData), THREE.NoColorSpace),
    2.0, 1.0, maxAniso,
  );
  const earpadLeatherAlbedoMap = configureRepeat(
    makeCanvasOrDataTex(512, 512, (d) => d.set(earpadLeather.albedoModData), THREE.SRGBColorSpace),
    2.0, 1.0, maxAniso,
  );

  const headbandLeather = buildSoftFitLeatheretteMaps(512, false);
  const headbandLeatherNormalMap = configureRepeat(
    makeCanvasOrDataTex(512, 512, (d) => d.set(headbandLeather.normalData), THREE.NoColorSpace),
    2.0, 5.0, maxAniso,
  );
  const headbandLeatherRoughnessMap = configureRepeat(
    makeCanvasOrDataTex(512, 512, (d) => d.set(headbandLeather.roughData), THREE.NoColorSpace),
    2.0, 5.0, maxAniso,
  );
  const headbandLeatherAlbedoMap = configureRepeat(
    makeCanvasOrDataTex(512, 512, (d) => d.set(headbandLeather.albedoModData), THREE.SRGBColorSpace),
    2.0, 5.0, maxAniso,
  );

  const sliderBrush = buildBrushedMetalMaps(512, 256, true, 0.22, 0.34, 109);
  const sliderBrushedNormalMap = configureRepeat(
    makeCanvasOrDataTex(512, 256, (d) => d.set(sliderBrush.normalData), THREE.NoColorSpace),
    1.5, 1.0, maxAniso,
  );
  const sliderBrushedRoughnessMap = configureRepeat(
    makeCanvasOrDataTex(512, 256, (d) => d.set(sliderBrush.roughData), THREE.NoColorSpace),
    1.5, 1.0, maxAniso,
  );

  const metalBrush = buildBrushedMetalMaps(512, 256, false, 0.14, 0.26, 163);
  const metalBrushedNormalMap = configureRepeat(
    makeCanvasOrDataTex(512, 256, (d) => d.set(metalBrush.normalData), THREE.NoColorSpace),
    2.0, 1.0, maxAniso,
  );
  const metalBrushedRoughnessMap = configureRepeat(
    makeCanvasOrDataTex(512, 256, (d) => d.set(metalBrush.roughData), THREE.NoColorSpace),
    2.0, 1.0, maxAniso,
  );

  const scrim = buildWovenAcousticScrimMaps(512);
  const scrimColorMap = configureClamp(makeCanvasOrDataTex(512, 512, (d) => d.set(scrim.colorData), THREE.SRGBColorSpace), maxAniso);
  const scrimNormalMap = configureClamp(makeCanvasOrDataTex(512, 512, (d) => d.set(scrim.normalData), THREE.NoColorSpace), maxAniso);
  const scrimRoughnessMap = configureClamp(makeCanvasOrDataTex(512, 512, (d) => d.set(scrim.roughData), THREE.NoColorSpace), maxAniso);

  const mic = buildMicGrilleMeshMaps(512, 128);
  const micGrilleColorMap = configureClamp(makeCanvasOrDataTex(mic.w, mic.h, (d) => d.set(mic.colorData), THREE.SRGBColorSpace), maxAniso);
  const micGrilleNormalMap = configureClamp(makeCanvasOrDataTex(mic.w, mic.h, (d) => d.set(mic.normalData), THREE.NoColorSpace), maxAniso);
  const micGrilleRoughnessMap = configureClamp(makeCanvasOrDataTex(mic.w, mic.h, (d) => d.set(mic.roughData), THREE.NoColorSpace), maxAniso);

  const tongueData = buildUsbTongueData(256, 64);
  const usbTongueMap = configureClamp(makeCanvasOrDataTex(256, 64, (d) => d.set(tongueData), THREE.SRGBColorSpace), maxAniso);
  const pocketAoAlphaMap = buildPocketAoAlphaMap();

  const leftWordmarkTexture = createSonyWordmarkTexture(-1, maxAniso);
  const rightWordmarkTexture = createSonyWordmarkTexture(1, maxAniso);
  const leftBadgeTexture = createHeadbandBadgeTexture('L', maxAniso);
  const rightBadgeTexture = createHeadbandBadgeTexture('R', maxAniso);
  const powerLabelTexture = createRimLabelTexture('power', maxAniso);
  const ncAmbLabelTexture = createRimLabelTexture('ncamb', maxAniso);

  const allTex = [
    shellNormalMap, shellRoughnessMap, plateauRoughnessMap,
    earpadLeatherNormalMap, earpadLeatherRoughnessMap, earpadLeatherAlbedoMap,
    headbandLeatherNormalMap, headbandLeatherRoughnessMap, headbandLeatherAlbedoMap,
    sliderBrushedNormalMap, sliderBrushedRoughnessMap,
    metalBrushedNormalMap, metalBrushedRoughnessMap,
    scrimColorMap, scrimNormalMap, scrimRoughnessMap,
    micGrilleColorMap, micGrilleNormalMap, micGrilleRoughnessMap,
    usbTongueMap, pocketAoAlphaMap,
    leftWordmarkTexture, rightWordmarkTexture,
    leftBadgeTexture, rightBadgeTexture,
    powerLabelTexture, ncAmbLabelTexture,
  ];

  return {
    shellNormalMap, shellRoughnessMap, plateauRoughnessMap,
    earpadLeatherNormalMap, earpadLeatherRoughnessMap, earpadLeatherAlbedoMap,
    headbandLeatherNormalMap, headbandLeatherRoughnessMap, headbandLeatherAlbedoMap,
    sliderBrushedNormalMap, sliderBrushedRoughnessMap,
    metalBrushedNormalMap, metalBrushedRoughnessMap,
    scrimColorMap, scrimNormalMap, scrimRoughnessMap,
    micGrilleColorMap, micGrilleNormalMap, micGrilleRoughnessMap,
    usbTongueMap, pocketAoAlphaMap,
    leftWordmarkTexture, rightWordmarkTexture,
    leftBadgeTexture, rightBadgeTexture,
    powerLabelTexture, ncAmbLabelTexture,
    maxAniso,
    dispose() {
      for (const t of allTex) t.dispose();
    },
  };
}

export function createCaseSurfaceTextures(caseColorwayPresets, renderer = null) {
  const maxAniso = renderer?.capabilities?.getMaxAnisotropy
    ? Math.max(1, Math.min(8, renderer.capabilities.getMaxAnisotropy()))
    : 8;

  const twill = buildWovenTwillScalarData(512);
  const fabricNormalMap = configureRepeat(
    makeCanvasOrDataTex(512, 512, (d) => d.set(twill.normalData), THREE.NoColorSpace),
    1, 1, maxAniso,
  );
  const fabricRoughnessMap = configureRepeat(
    makeCanvasOrDataTex(512, 512, (d) => d.set(twill.roughData), THREE.NoColorSpace),
    1, 1, maxAniso,
  );
  const fabricAoMap = configureRepeat(
    makeCanvasOrDataTex(512, 512, (d) => d.set(twill.aoData), THREE.NoColorSpace),
    1, 1, maxAniso,
  );

  const felt = buildFlockedFeltMaps(512);
  const feltNormalMap = configureRepeat(
    makeCanvasOrDataTex(512, 512, (d) => d.set(felt.normalData), THREE.NoColorSpace),
    1, 1, maxAniso,
  );
  const feltRoughnessMap = configureRepeat(
    makeCanvasOrDataTex(512, 512, (d) => d.set(felt.roughData), THREE.NoColorSpace),
    1, 1, maxAniso,
  );

  const coil = buildZipperCoilMaps(512, 64);
  const zipperNormalMap = configureRepeat(
    makeCanvasOrDataTex(coil.w, coil.h, (d) => d.set(coil.normalData), THREE.NoColorSpace),
    6, 1, maxAniso,
  );
  const zipperRoughnessMap = configureRepeat(
    makeCanvasOrDataTex(coil.w, coil.h, (d) => d.set(coil.roughData), THREE.NoColorSpace),
    6, 1, maxAniso,
  );
  const zipperColorBytes = buildZipperColorData(coil);
  const zipperColorMap = configureRepeat(
    makeCanvasOrDataTex(coil.w, coil.h, (d) => d.set(zipperColorBytes), THREE.SRGBColorSpace),
    6, 1, maxAniso,
  );

  const ribbon = buildGrosgrainRibbonMaps(512, 256);
  const strapNormalMap = configureRepeat(
    makeCanvasOrDataTex(ribbon.w, ribbon.h, (d) => d.set(ribbon.normalData), THREE.NoColorSpace),
    1, 1, maxAniso,
  );
  const strapRoughnessMap = configureRepeat(
    makeCanvasOrDataTex(ribbon.w, ribbon.h, (d) => d.set(ribbon.roughData), THREE.NoColorSpace),
    1, 1, maxAniso,
  );

  const fabricColorMaps = {};
  const feltColorMaps = {};
  for (const key of Object.keys(caseColorwayPresets)) {
    const p = caseColorwayPresets[key];
    const fc = buildWovenColorData(twill, p.fabricBaseHex, p.fabricThreadHex, p.fabricShadowHex);
    fabricColorMaps[key] = configureRepeat(
      makeCanvasOrDataTex(512, 512, (d) => d.set(fc), THREE.SRGBColorSpace),
      1, 1, maxAniso,
    );
    const flt = buildFeltColorData(felt, p.feltBaseHex, p.feltFiberHex);
    feltColorMaps[key] = configureRepeat(
      makeCanvasOrDataTex(512, 512, (d) => d.set(flt), THREE.SRGBColorSpace),
      1, 1, maxAniso,
    );
  }

  const allTex = [
    fabricNormalMap, fabricRoughnessMap, fabricAoMap,
    feltNormalMap, feltRoughnessMap,
    zipperNormalMap, zipperRoughnessMap, zipperColorMap,
    strapNormalMap, strapRoughnessMap,
    ...Object.values(fabricColorMaps),
    ...Object.values(feltColorMaps),
  ];

  return {
    fabricNormalMap, fabricRoughnessMap, fabricAoMap, fabricColorMaps,
    feltNormalMap, feltRoughnessMap, feltColorMaps,
    zipperNormalMap, zipperRoughnessMap, zipperColorMap,
    strapNormalMap, strapRoughnessMap,
    maxAniso,
    dispose() {
      for (const t of allTex) t.dispose();
    },
  };
}
