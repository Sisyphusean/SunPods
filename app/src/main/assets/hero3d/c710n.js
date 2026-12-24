// SunPods hero: Sony WF-C710N earbuds and charging case modelled in code (V2 5/5 parity).
//
// Zero external bitmap fetches (all procedural textures capped at 512px for mobile WebView).
// All 4 official colorways: Black, White, Pink, Glass Blue.
// V2 5/5 upgrades:
// - Fine satin-matte ABS/PC polymer mold grain (Sobel normal, roughness [0.56..0.66], albedoToneMap)
// - Glass Blue: alpha-safe smoked polycarbonate dual-pass transmit/scatter (aces: false on custom-blended
//   shell passes, zero double-tonemap, zero cyan ghost halo) + detailed PCB/copper traces/battery foil/
//   4 slotted magnet cages/LED shroud/hinge shaft pin internals + SONY/L/R decals outside transmission
// - Opaque smooth satin silicone ear tips (NOT foam) + subtle embossed size dots
// - ~50-hole oval wind-noise mic grille texture + Sobel normals + pitch-dark hole floor
// - AR Fresnel IR wear sensor glass (scratch-free)
// - Milled USB-C counterbore + brushed stainless extruded bezel + dark cavity wrap + 12-pin tongue
// - Two-tone concave pairing ring, well vertex-AO + 4 floor pogo pins w/ AO skirts, slot/LED/hinge AO
// - Vector AA SONY & L/R badges; preserves firstHit spatial-chunk speedup & hero3d.js adapter contract.
//
// Units: centimetres.

const TEX_CAP = Math.min(
  1024,
  typeof navigator !== 'undefined' && /Android|Mobile/i.test(navigator.userAgent) ? 512 : 512,
);

const FINISHES = {
  black: {
    shell: [0.014, 0.015, 0.017], face: [0.017, 0.018, 0.020], tip: [0.014, 0.0145, 0.0155],
    grille: [0.011, 0.012, 0.013], print: [0.56, 0.40, 0.19],
    caseShell: [0.014, 0.015, 0.017], caseInner: [0.008, 0.009, 0.010], casePrint: [0.56, 0.40, 0.19],
    usbBezel: [0.40, 0.405, 0.415], hinge: [0.011, 0.012, 0.014], ledOff: [0.024, 0.024, 0.027],
    glass: [0, 0, 0], intTint: [0.012, 0.015, 0.020], lift: [0, 0, 0], seatShade: [0.58, 0.58, 0.58],
    seamK: [0.28, 0.28, 0.28], rimK: [0.36, 0.36, 0.36], innerLift: [0, 0, 0], tipEdge: [0.28, 0.28, 0.28],
    spec: [0.28, 0.28, 0.28], sheenAmt: [0, 0, 0], sheenCol: [0, 0, 0],
    coat: [0.0, 0.0, 0.0], coatR: [0.42, 0.42, 0.42], normalS: [0.0, 0.0, 0.0],
  },
  white: {
    shell: [0.888, 0.885, 0.869], face: [0.862, 0.860, 0.844], tip: [0.680, 0.720, 0.755],
    grille: [0.780, 0.790, 0.785], print: [0.320, 0.330, 0.340],
    caseShell: [0.888, 0.885, 0.869], caseInner: [0.495, 0.502, 0.510], casePrint: [0.320, 0.328, 0.340],
    usbBezel: [0.64, 0.645, 0.65], hinge: [0.59, 0.595, 0.60], ledOff: [0.085, 0.087, 0.092],
    glass: [0, 0, 0], intTint: [0.5, 0.5, 0.5], lift: [0, 0, 0], seatShade: [0.90, 0.90, 0.90],
    seamK: [0.12, 0.12, 0.12], rimK: [0.88, 0.88, 0.88], innerLift: [0, 0, 0], tipEdge: [0.24, 0.24, 0.24],
    spec: [0.30, 0.30, 0.30], sheenAmt: [0, 0, 0], sheenCol: [0, 0, 0],
    coat: [0.04, 0.04, 0.04], coatR: [0.40, 0.40, 0.40], normalS: [0.06, 0.06, 0.06],
  },
  pink: {
    shell: [0.700, 0.350, 0.320], face: [0.660, 0.355, 0.326], tip: [0.740, 0.575, 0.550],
    grille: [0.680, 0.365, 0.335], print: [0.360, 0.155, 0.145],
    caseShell: [0.700, 0.350, 0.320], caseInner: [0.490, 0.240, 0.220], casePrint: [0.380, 0.160, 0.150],
    usbBezel: [0.62, 0.585, 0.570], hinge: [0.58, 0.295, 0.270], ledOff: [0.11, 0.070, 0.068],
    glass: [0, 0, 0], intTint: [0.45, 0.28, 0.28], lift: [0, 0, 0], seatShade: [0.84, 0.84, 0.84],
    seamK: [0.22, 0.22, 0.22], rimK: [0.78, 0.78, 0.78], innerLift: [0, 0, 0], tipEdge: [0.22, 0.22, 0.22],
    spec: [0.30, 0.30, 0.30], sheenAmt: [0, 0, 0], sheenCol: [0, 0, 0],
    coat: [0.04, 0.04, 0.04], coatR: [0.40, 0.40, 0.40], normalS: [0.06, 0.06, 0.06],
  },
  blue: {
    shell: [0.052, 0.355, 0.560], face: [0.040, 0.150, 0.240], tip: [0.120, 0.210, 0.280],
    grille: [0.560, 0.720, 0.840], print: [0.820, 0.880, 0.920],
    caseShell: [0.050, 0.355, 0.565], caseInner: [0.025, 0.265, 0.450], casePrint: [0.340, 0.490, 0.580],
    usbBezel: [0.58, 0.62, 0.65], hinge: [0.072, 0.205, 0.282], ledOff: [0.010, 0.016, 0.024],
    glass: [1, 1, 1], intTint: [0.036, 0.074, 0.115], lift: [0, 0, 0], seatShade: [0.85, 0.85, 0.85],
    seamK: [0.28, 0.28, 0.28], rimK: [0.30, 0.30, 0.30], innerLift: [0, 0, 0], tipEdge: [0.26, 0.26, 0.26],
    spec: [0.85, 0.85, 0.85], sheenAmt: [0, 0, 0], sheenCol: [0, 0, 0],
    coat: [1.0, 1.0, 1.0], coatR: [0.04, 0.04, 0.04], normalS: [0.0, 0.0, 0.0],
  },
};

const KEYS = Object.keys(FINISHES.black);

const BH = 1.90;
const BUD0 = {
  Rd: 0.290,
  sections: [
    [-0.070, 0.009, -0.010, 0.329, 0.338, 0.355, 0.425, 0.435, 0.459, 0.416, 0.407, 0.374, 0.347, 0.318, 0.327, 0.339, 0.342, 0.338, 0.354],
    [-0.120, 0.016, -0.017, 0.345, 0.359, 0.382, 0.448, 0.462, 0.486, 0.440, 0.443, 0.426, 0.404, 0.363, 0.359, 0.386, 0.391, 0.385, 0.386],
    [-0.180, 0.023, -0.025, 0.357, 0.375, 0.398, 0.461, 0.476, 0.495, 0.458, 0.485, 0.467, 0.439, 0.372, 0.396, 0.439, 0.452, 0.422, 0.416],
    [-0.250, 0.033, -0.035, 0.376, 0.397, 0.421, 0.458, 0.468, 0.488, 0.488, 0.501, 0.481, 0.454, 0.401, 0.422, 0.471, 0.492, 0.462, 0.457],
    [-0.320, 0.042, -0.045, 0.405, 0.414, 0.441, 0.509, 0.518, 0.536, 0.549, 0.523, 0.498, 0.464, 0.407, 0.434, 0.484, 0.514, 0.505, 0.509],
    [-0.400, 0.052, -0.056, 0.443, 0.439, 0.451, 0.545, 0.565, 0.585, 0.589, 0.537, 0.512, 0.479, 0.416, 0.441, 0.486, 0.512, 0.529, 0.548],
    [-0.480, 0.062, -0.067, 0.479, 0.415, 0.430, 0.561, 0.601, 0.619, 0.620, 0.579, 0.524, 0.490, 0.413, 0.427, 0.462, 0.513, 0.563, 0.590],
    [-0.550, 0.072, -0.077, 0.417, 0.417, 0.411, 0.522, 0.611, 0.631, 0.644, 0.575, 0.517, 0.478, 0.391, 0.401, 0.432, 0.448, 0.384, 0.371],
    [-0.610, 0.079, -0.085, 0.321, 0.315, 0.355, 0.470, 0.559, 0.617, 0.616, 0.542, 0.484, 0.435, 0.368, 0.368, 0.407, 0.417, 0.345, 0.312],
    [-0.660, 0.086, -0.092, 0.258, 0.242, 0.259, 0.385, 0.489, 0.552, 0.587, 0.501, 0.441, 0.395, 0.334, 0.335, 0.383, 0.383, 0.301, 0.259],
    [-0.700, 0.091, -0.098, 0.214, 0.193, 0.169, 0.256, 0.378, 0.434, 0.543, 0.459, 0.396, 0.358, 0.304, 0.313, 0.358, 0.353, 0.287, 0.239],
    [-0.735, 0.096, -0.103, 0.215, 0.200, 0.145, 0.190, 0.250, 0.290, 0.350, 0.370, 0.335, 0.315, 0.267, 0.280, 0.312, 0.318, 0.283, 0.240],
  ],
  backEnd: { z: -0.762, shrink: 0.45 },
  faceTilt: 0.09,
  nozzle: { from: [0.34, -0.28, -0.50], dir: [0.6589, 0.174, -0.7318], r: 0.085 },
  tip: { seatCap: 0.07, lip: 0.214, len: 0.426, r: 0.280, flare: 1.03, rim: 0.70, sag: 0.05, bore: 0.33, depth: 0.055, thick: 0.030 },
  mic: { at: [0.080, -0.370], w: 0.215, h: 0.230, rot: 8, proj: 0.5 },
  airTop: { at: [-0.055, 0.428], w: 0.028, h: 0.018 },
  dotL: { at: [0.000, 0.440], d: 0.045 },
  logo: { th0: -13, th1: 33, rad: 0.400, h: 0.080, lShift: 0 },
  seam: { n: [0.10, 0.30, 1.0], z: -0.255, w: 0.0045 },
  inner: {
    contactA: [0.08, 0.22], contactB: [-0.26, 0.03], contactD: 0.082,
    sensor: [0.17, 0.03], sensorW: 0.250, sensorH: 0.200,
    mark: [-0.17, -0.15], markD: 0.130,
    vent: [-0.30, -0.19], ventD: 0.030,
  },
};

const CASE0 = {
  A: 3.05, B: 1.40, endR: 0.72, H: 3.02, yP: 1.65,
  bottom: { v: 1.50, hx: 1.10, hz: 0.78, dish: 0.04 },
  top: { v: 1.20, hx: 1.45, hz: 0.92, dome: 0.02 },
  lidGrow: 0.040, wall: 0.11, gap: 0.006, deck: 0.42,
  slot: { w: 2.50, h: 0.16, y: 1.49, depth: 0.075 },
  led: { w: 0.12, h: 0.060, y: 1.10 },
  usb: { w: 0.90, h: 0.31, y: 0.95, x: -0.12 },
  button: { d: 0.34, y: 0.95, x: 0.72 },
  hinge: { w: 2.20, h: 0.16 },
  logo: { w: 1.44, z: 0.62 },
  lidOpenDeg: 105,
  budSeat: { pos: [1.12, 2.75, 0.15], x: [0, 0, -1], y: [-1, 0, 0], tilt: [-10, -30, -4], drop: 0.15, scale: 0.885 },
  tray: { r: 0.62, depth: 0.95 },
  well: { x: 1.15, z: 0.0 },
};

function merge(a, b) {
  if (!b) return a;
  const o = Array.isArray(a) ? a.slice() : { ...a };
  for (const [k, v] of Object.entries(b)) o[k] = v && typeof v === 'object' && !Array.isArray(v) && a[k] ? merge(a[k], v) : v;
  return o;
}
function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function smoothstep(e0, e1, x) { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); }

function periodicHash2D(ix, iy, period, seed) {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function periodicValueNoise(u, v, px, py, seed) {
  const fx = u * px, fy = v * py;
  const ix = Math.floor(fx), iy = Math.floor(fy);
  const tx = fx - ix, ty = fy - iy;
  const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
  const hx0 = ((ix % px) + px) % px, hx1 = (((ix + 1) % px) + px) % px;
  const hy0 = ((iy % py) + py) % py, hy1 = (((iy + 1) % py) + py) % py;
  const a00 = periodicHash2D(hx0, hy0, 65521, seed), a10 = periodicHash2D(hx1, hy0, 65521, seed);
  const a01 = periodicHash2D(hx0, hy1, 65521, seed), a11 = periodicHash2D(hx1, hy1, 65521, seed);
  return (a00 + (a10 - a00) * sx) + ((a01 + (a11 - a01) * sx) - (a00 + (a10 - a00) * sx)) * sy;
}
function buildSobelNormalData(hf, w, h, strength = 1.6, wrap = true) {
  const out = new Uint8ClampedArray(w * h * 4);
  const s = (x, y) => hf[(wrap ? ((y % h) + h) % h : Math.max(0, Math.min(h - 1, y))) * w + (wrap ? ((x % w) + w) % w : Math.max(0, Math.min(w - 1, x)))];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const nx = -((s(x + 1, y - 1) + 2 * s(x + 1, y) + s(x + 1, y + 1)) - (s(x - 1, y - 1) + 2 * s(x - 1, y) + s(x - 1, y + 1))) * strength;
      const ny = ((s(x - 1, y + 1) + 2 * s(x, y + 1) + s(x + 1, y + 1)) - (s(x - 1, y - 1) + 2 * s(x, y - 1) + s(x + 1, y - 1))) * strength;
      const inv = 1 / Math.hypot(nx, ny, 1);
      const i = (y * w + x) * 4;
      out[i] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      out[i + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      out[i + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      out[i + 3] = 255;
    }
  }
  return out;
}
function makeTex(THREE, w, h, fillFn, isSrgb = false, wrap = THREE.RepeatWrapping, aniso = 4) {
  let tex;
  if (typeof document !== 'undefined') {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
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
  tex.colorSpace = isSrgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = wrap;
  tex.anisotropy = aniso;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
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

function createC710NTextures(THREE, aspectX) {
  const all = [];
  const keep = (t) => { all.push(t); return t; };

  // 1. Vector AA pure-white SONY wordmark (1024x256, 4:1) & circular L/R badges (256px)
  // Canvas is exactly 4:1 to match the 4:1 lid quad and earbud logo strip geometry,
  // so the official 5.6818:1 wordmark inside it renders with zero stretch.
  let sonyTex;
  if (typeof document !== 'undefined') {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256;
    const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, 1024, 256); ctx.fillStyle = '#ffffff';
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    const boxH = 256 * 0.68, boxW = boxH * SONY_WM_ASPECT;
    fillSonyWordmark(ctx, 512, 128, boxW, boxH);
    sonyTex = new THREE.CanvasTexture(cv); sonyTex.colorSpace = THREE.SRGBColorSpace;
    sonyTex.wrapS = sonyTex.wrapT = THREE.ClampToEdgeWrapping;
    sonyTex.anisotropy = 4; sonyTex.generateMipmaps = true;
    sonyTex.minFilter = THREE.LinearMipmapLinearFilter; sonyTex.magFilter = THREE.LinearFilter;
    sonyTex.needsUpdate = true;
  } else {
    sonyTex = makeTex(THREE, 1, 1, (d) => { d[0] = d[1] = d[2] = d[3] = 255; }, true, THREE.ClampToEdgeWrapping, 4);
  }
  keep(sonyTex);

  const makeBadge = (letter, bg, fg) => {
    if (typeof document === 'undefined') {
      return keep(makeTex(THREE, 1, 1, (d) => { d[0] = 200; d[1] = 200; d[2] = 200; d[3] = 255; }, true, THREE.ClampToEdgeWrapping, 4));
    }
    const sz = 256;
    const cv = document.createElement('canvas'); cv.width = cv.height = sz;
    const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, sz, sz);
    ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(sz * 0.5, sz * 0.5, sz * 0.455, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = fg;
    const lh = sz * 0.49, lw = sz * 0.34, x0 = (sz - lw) * 0.5, y0 = (sz - lh) * 0.5, st = sz * 0.072;
    if (letter === 'L') {
      ctx.fillRect(x0 + lw * 0.08, y0, st, lh);
      ctx.fillRect(x0 + lw * 0.08, y0 + lh - st, lw * 0.88, st);
    } else {
      ctx.beginPath();
      ctx.moveTo(x0, y0); ctx.lineTo(x0 + lw * 0.56, y0);
      ctx.bezierCurveTo(x0 + lw * 0.96, y0, x0 + lw, y0 + lh * 0.54, x0 + lw * 0.58, y0 + lh * 0.55);
      ctx.lineTo(x0 + lw * 0.98, y0 + lh); ctx.lineTo(x0 + lw * 0.72, y0 + lh);
      ctx.lineTo(x0 + lw * 0.36, y0 + lh * 0.56); ctx.lineTo(x0 + st, y0 + lh * 0.56);
      ctx.lineTo(x0 + st, y0 + lh); ctx.lineTo(x0, y0 + lh); ctx.closePath();
      ctx.moveTo(x0 + st, y0 + st * 0.85); ctx.lineTo(x0 + st, y0 + lh * 0.43);
      ctx.lineTo(x0 + lw * 0.52, y0 + lh * 0.43);
      ctx.bezierCurveTo(x0 + lw * 0.74, y0 + lh * 0.43, x0 + lw * 0.74, y0 + st * 0.85, x0 + lw * 0.52, y0 + st * 0.85);
      ctx.closePath(); ctx.fill('evenodd');
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true;
    return keep(t);
  };
  const badgeL = makeBadge('L', '#a0a3a6', '#181a1e');
  const badgeR = makeBadge('R', '#c84b31', '#17191c');

  // 2. High-frequency micro-stipple ABS/PC injection-mold grain (SORPLAS VDI, TEX_CAP = 512)
  //    Sobel normalMap + contrasting roughness [0.38..0.62] + subtle albedo tonal breath
  const ps = TEX_CAP;
  const pH = new Float32Array(ps * ps);
  const pRough = new Uint8Array(ps * ps * 4);
  const pTone = new Uint8Array(ps * ps * 4);
  for (let y = 0; y < ps; y++) {
    const v = y / ps;
    for (let x = 0; x < ps; x++) {
      const u = x / ps;
      const micro = periodicHash2D(x, y, ps, 19);
      const pebble = periodicValueNoise(u, v, 384, 384, 53);
      const fine = periodicValueNoise(u, v, 256, 256, 31);
      const med = periodicValueNoise(u, v, 112, 112, 47);
      const soft = periodicValueNoise(u, v, 40, 40, 73);
      const h = 0.36 * micro + 0.26 * pebble + 0.22 * fine + 0.11 * med + 0.05 * soft;
      pH[y * ps + x] = h;
      const i = (y * ps + x) * 4;
      const rt = Math.max(0, Math.min(1, (h - 0.24) / 0.52));
      const rVal = Math.max(0.40, Math.min(0.42, 0.40 + rt * 0.018));
      const rb = Math.round(clamp01(rVal) * 255);
      pRough[i] = pRough[i + 1] = pRough[i + 2] = rb; pRough[i + 3] = 255;
      const tb = Math.round(clamp01(244 + (h - 0.5) * 14) * 255);
      pTone[i] = pTone[i + 1] = pTone[i + 2] = tb; pTone[i + 3] = 255;
    }
  }
  const pNormData = buildSobelNormalData(pH, ps, ps, 2.60 * (ps / 1024), true);
  const polyNorm = keep(makeTex(THREE, ps, ps, (d) => d.set(pNormData), false, THREE.RepeatWrapping, 4));
  const polyRough = keep(makeTex(THREE, ps, ps, (d) => d.set(pRough), false, THREE.RepeatWrapping, 4));
  const polyTone = keep(makeTex(THREE, ps, ps, (d) => d.set(pTone), true, THREE.RepeatWrapping, 4));
  for (const t of [polyNorm, polyRough, polyTone]) t.repeat.set(4, 4);

  // Ultra-subtle injection-molded optical polish micro-normal map for Glass Blue jewel shells
  const gps = TEX_CAP;
  const gpHf = new Float32Array(gps * gps);
  for (let y = 0; y < gps; y++) {
    const v = y / gps;
    for (let x = 0; x < gps; x++) {
      const u = x / gps;
      const w1 = periodicValueNoise(u, v, 8, 8, 107);
      const w2 = periodicValueNoise(u, v, 24, 24, 139);
      const micro = periodicHash2D(x, y, gps, 163);
      gpHf[y * gps + x] = 0.62 * w1 + 0.30 * w2 + 0.08 * micro;
    }
  }
  const gpData = buildSobelNormalData(gpHf, gps, gps, 0.38, true);
  const glassPolishNorm = keep(makeTex(THREE, gps, gps, (d) => d.set(gpData), false, THREE.RepeatWrapping, 4));
  glassPolishNorm.repeat.set(2, 2);

  // 3. Smooth satin silicone ear-tip elastomer textures (NOT foam!)
  const ss = TEX_CAP;
  const sH = new Float32Array(ss * ss);
  const sRough = new Uint8Array(ss * ss * 4);
  const sMap = new Uint8Array(ss * ss * 4);
  for (let y = 0; y < ss; y++) {
    const v = y / ss;
    for (let x = 0; x < ss; x++) {
      const u = x / ss;
      const h = clamp01(0.5 + Math.sin(v * Math.PI * 160) * 0.015 + (periodicHash2D(x, y, ss, 271) - 0.5) * 0.09 + (periodicValueNoise(u, v, 160, 240, 311) - 0.5) * 0.14);
      sH[y * ss + x] = h;
      const i = (y * ss + x) * 4;
      const mb = Math.round(clamp01(0.97 + (h - 0.5) * 0.04) * 255);
      sMap[i] = sMap[i + 1] = sMap[i + 2] = mb; sMap[i + 3] = 255;
      const rb = Math.round((0.46 + (1 - h) * 0.08) * 255);
      sRough[i] = sRough[i + 1] = sRough[i + 2] = rb; sRough[i + 3] = 255;
    }
  }
  const sNormData = buildSobelNormalData(sH, ss, ss, 0.52, true);
  const siliconeMap = keep(makeTex(THREE, ss, ss, (d) => d.set(sMap), true, THREE.RepeatWrapping, 4));
  const siliconeNorm = keep(makeTex(THREE, ss, ss, (d) => d.set(sNormData), false, THREE.RepeatWrapping, 4));
  const siliconeRough = keep(makeTex(THREE, ss, ss, (d) => d.set(sRough), false, THREE.RepeatWrapping, 4));
  for (const t of [siliconeMap, siliconeNorm, siliconeRough]) t.repeat.set(3, 2);

  // 4. Oval ~50-hole wind-noise mic grille textures (TEX_CAP = 512)
  const gs = TEX_CAP;
  const gH = new Float32Array(gs * gs);
  const gMap = new Uint8Array(gs * gs * 4);
  const gRough = new Uint8Array(gs * gs * 4);
  const gMetal = new Uint8Array(gs * gs * 4);
  const gAlpha = new Uint8Array(gs * gs * 4);
  const pitch = 0.195, rowH = pitch * 0.8660254, fieldR = 0.755, holeR = 0.041, chR = 0.059;
  const holes = [];
  for (let j = -6; j <= 6; j++) {
    const sh = Math.abs(j % 2) * 0.5;
    for (let i = -6; i <= 6; i++) {
      const qx = (i + sh) * pitch, qy = j * rowH;
      if (Math.hypot(qx / aspectX, qy) <= fieldR) holes.push({ x: qx, y: qy });
    }
  }
  for (let py = 0; py < gs; py++) {
    const ny = (py + 0.5) * (2 / gs) - 1;
    for (let px = 0; px < gs; px++) {
      const nx = (px + 0.5) * (2 / gs) - 1;
      const rad = Math.hypot(nx, ny), qx = nx * aspectX, qy = ny;
      let minD2 = 10;
      if (rad < 0.82) {
        for (let hi = 0; hi < holes.length; hi++) {
          const h = holes[hi], dx = qx - h.x, dy = qy - h.y, d2 = dx * dx + dy * dy;
          if (d2 < minD2) minD2 = d2;
        }
      }
      const md = Math.sqrt(minD2);
      const alphaVal = 1 - smoothstep(0.976, 0.996, rad);
      const brush = Math.sin(rad * 220) * 0.016 + (periodicHash2D(px, py, 256, 23) - 0.5) * 0.018;
      const innerStep = smoothstep(0.775, 0.798, rad) * (1 - smoothstep(0.810, 0.830, rad));
      const inBezel = smoothstep(0.810, 0.832, rad) * (1 - smoothstep(0.908, 0.926, rad));
      const bzCrown = Math.sin(clamp01((rad - 0.820) / 0.100) * Math.PI);
      const inGroove = smoothstep(0.922, 0.936, rad) * (1 - smoothstep(0.956, 0.968, rad));
      const outerLip = smoothstep(0.962, 0.980, rad);
      const holeIn = 1 - smoothstep(holeR - 0.004, holeR + 0.0022, md);
      const chLip = (1 - smoothstep(holeR, chR, md)) * smoothstep(holeR - 0.003, holeR + 0.0032, md);
      let lum = (0.94 + brush * 0.9 + chLip * 0.08) * (1 - innerStep * 0.12);
      lum = lum * (1 - inBezel) + (0.98 + bzCrown * 0.08 + brush * 0.65) * inBezel;
      lum *= 1 - inGroove * 0.58;
      lum = lum * (1 - outerLip) + 0.9 * outerLip;
      lum = lum * (1 - holeIn) + (0.007 + 0.005 * (1 - clamp01(md / holeR))) * holeIn;
      let hv = (0.78 + chLip * 0.06 + brush * 0.4) * (1 - innerStep * 0.15);
      hv = hv * (1 - inBezel) + (0.86 + bzCrown * 0.12) * inBezel;
      hv = hv * (1 - inGroove) + 0.12 * inGroove;
      hv = hv * (1 - holeIn) + (0.01 + 0.16 * smoothstep(holeR * 0.5, holeR + 0.003, md)) * holeIn;
      gH[py * gs + px] = hv;
      let rv = (0.28 + brush * 0.5 - chLip * 0.05 + innerStep * 0.14) * (1 - inBezel) + (0.19 - bzCrown * 0.03) * inBezel;
      rv = rv * (1 - inGroove) + 0.94 * inGroove;
      rv = rv * (1 - holeIn) + 0.98 * holeIn;
      const mv = clamp01(1 - Math.max(holeIn, inGroove * 0.92));
      const idx = (py * gs + px) * 4;
      const cb = Math.round(clamp01(lum) * 255), rb = Math.round(clamp01(rv) * 255);
      const mb = Math.round(mv * 255), ab = Math.round(clamp01(alphaVal) * 255);
      gMap[idx] = gMap[idx + 1] = cb; gMap[idx + 2] = Math.min(255, Math.round(cb * 1.005)); gMap[idx + 3] = 255;
      gRough[idx] = gRough[idx + 1] = gRough[idx + 2] = rb; gRough[idx + 3] = 255;
      gMetal[idx] = gMetal[idx + 1] = gMetal[idx + 2] = mb; gMetal[idx + 3] = 255;
      gAlpha[idx] = gAlpha[idx + 1] = gAlpha[idx + 2] = ab; gAlpha[idx + 3] = 255;
    }
  }
  const gNormData = buildSobelNormalData(gH, gs, gs, 2.3, false);
  const grilleMap = keep(makeTex(THREE, gs, gs, (d) => d.set(gMap), true, THREE.ClampToEdgeWrapping, 4));
  const grilleNorm = keep(makeTex(THREE, gs, gs, (d) => d.set(gNormData), false, THREE.ClampToEdgeWrapping, 4));
  const grilleRough = keep(makeTex(THREE, gs, gs, (d) => d.set(gRough), false, THREE.ClampToEdgeWrapping, 4));
  const grilleMetal = keep(makeTex(THREE, gs, gs, (d) => d.set(gMetal), false, THREE.ClampToEdgeWrapping, 4));
  const grilleAlpha = keep(makeTex(THREE, gs, gs, (d) => d.set(gAlpha), false, THREE.ClampToEdgeWrapping, 4));

  // 5. Brushed stainless USB-C bezel + 12-pin tongue
  const ubW = 512, ubH = 256;
  const ubHf = new Float32Array(ubW * ubH);
  const ubRough = new Uint8Array(ubW * ubH * 4);
  for (let y = 0; y < ubH; y++) {
    const v = y / ubH;
    for (let x = 0; x < ubW; x++) {
      const s = 0.44 * periodicHash2D(y, 0, ubH, 101) + 0.34 * periodicValueNoise(v, x / ubW, 128, 5, 106) + 0.22 * periodicValueNoise(v, x / ubW, 64, 3, 114);
      ubHf[y * ubW + x] = s;
      const rb = Math.round((0.36 + (1 - s) * 0.14) * 255);
      const i = (y * ubW + x) * 4;
      ubRough[i] = ubRough[i + 1] = ubRough[i + 2] = rb; ubRough[i + 3] = 255;
    }
  }
  const ubNormData = buildSobelNormalData(ubHf, ubW, ubH, 1.55, true);
  const usbBrushNorm = keep(makeTex(THREE, ubW, ubH, (d) => d.set(ubNormData), false, THREE.RepeatWrapping, 4));
  const usbBrushRough = keep(makeTex(THREE, ubW, ubH, (d) => d.set(ubRough), false, THREE.RepeatWrapping, 4));
  const usbTongueTex = keep(makeTex(THREE, 256, 64, (d, w, h) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        let r = 34, g = 35, b = 38;
        if (((y >= 4 && y <= 18) || (y >= h - 19 && y <= h - 5)) && x >= 22 && x <= w - 22) {
          const frac = (((x - 22) / (w - 44)) * 12) % 1;
          if (frac > 0.25 && frac < 0.75) { r = 178; g = 140; b = 76; }
        }
        d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
      }
    }
  }, true, THREE.ClampToEdgeWrapping, 4));

  // 6. Glass Blue PCB copper/gold trace texture + Li-ion pouch battery foil label texture
  const pcbTex = keep(makeTex(THREE, 256, 128, (d, w, h) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        let r = 14, g = 38, b = 46;
        const traceH = (y % 12 === 2 || y % 12 === 3) && x > 10 && x < w - 10;
        const traceV = (x % 22 === 6) && y > 14 && y < h - 14;
        const via = ((x % 22 === 6) && (y % 12 === 2));
        if (via) { r = 188; g = 146; b = 72; }
        else if (traceH || traceV) { r = 92; g = 128; b = 96; }
        if (x < 4 || x > w - 5 || y < 4 || y > h - 5) { r = 170; g = 132; b = 62; }
        d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
      }
    }
  }, true, THREE.ClampToEdgeWrapping, 4));

  const batteryTex = keep(makeTex(THREE, 256, 64, (d, w, h) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const edge = y < 6 || y > h - 7 || x < 8 || x > w - 9;
        const stripe = x > 68 && x < 188 && y > 15 && y < 49;
        let r = edge ? 14 : 24, g = edge ? 20 : 30, b = edge ? 28 : 38;
        if (stripe) {
          const bar = (x % 12 < 5) && (y > 23 && y < 29);
          r = bar ? 88 : 36; g = bar ? 104 : 44; b = bar ? 118 : 54;
        }
        d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
      }
    }
  }, true, THREE.ClampToEdgeWrapping, 4));

  // 7. Soft contact-AO helpers (pin disc, pill AO ring, finger-slot roof overhang)
  const aoDisc = keep(makeTex(THREE, 64, 64, (d, w, h) => {
    for (let y = 0; y < h; y++) {
      const ny = (y / (h - 1)) * 2 - 1;
      for (let x = 0; x < w; x++) {
        const t = clamp01(1 - Math.hypot((x / (w - 1)) * 2 - 1, ny));
        const i = (y * w + x) * 4;
        d[i] = d[i + 1] = d[i + 2] = 0;
        d[i + 3] = Math.round(0.64 * t * t * (3 - 2 * t) * 255);
      }
    }
  }, false, THREE.ClampToEdgeWrapping, 4));

  const pillAo = keep(makeTex(THREE, 256, 128, (d, w, h) => {
    const aspect = w / h;
    for (let y = 0; y < h; y++) {
      const py = (y + 0.5) / h - 0.5;
      for (let x = 0; x < w; x++) {
        const px = ((x + 0.5) / w - 0.5) * aspect;
        const hw = 0.62 * aspect * 0.5, hh = 0.56 * 0.5, r = Math.min(hw, hh);
        const dist = Math.hypot(Math.max(0, Math.abs(px) - Math.max(0, hw - r)), py) - r;
        let a = 0;
        if (dist > -0.02 && dist < 0.22) {
          const rise = clamp01((dist + 0.02) / 0.045);
          const fall = clamp01(1 - dist / 0.22);
          a = 0.54 * rise * fall * fall;
        }
        const i = (y * w + x) * 4;
        d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = Math.round(a * 255);
      }
    }
  }, false, THREE.ClampToEdgeWrapping, 4));

  const slotRoofAo = keep(makeTex(THREE, 256, 48, (d, w, h) => {
    for (let y = 0; y < h; y++) {
      const v = y / (h - 1);
      const vc = (1 - v) * (1 - v) * Math.min(1, v / 0.14);
      for (let x = 0; x < w; x++) {
        const e = clamp01(Math.min(x / (w - 1), 1 - x / (w - 1)) / 0.12);
        const i = (y * w + x) * 4;
        d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = Math.round(0.42 * vc * e * e * (3 - 2 * e) * 255);
      }
    }
  }, false, THREE.ClampToEdgeWrapping, 4));

  return {
    sonyTex, badgeL, badgeR, polyNorm, polyRough, polyTone, glassPolishNorm,
    siliconeMap, siliconeNorm, siliconeRough,
    grilleMap, grilleNorm, grilleRough, grilleMetal, grilleAlpha,
    usbBrushNorm, usbBrushRough, usbTongueTex, pcbTex, batteryTex,
    aoDisc, pillAo, slotRoofAo,
    dispose() { for (const t of all) t?.dispose?.(); },
  };
}

export function createC710N(ctx) {
  const { THREE, patched, lin } = ctx;
  const smooth = ctx.smooth || ((t) => t * t * (3 - 2 * t));
  const BUD = ctx.DEBUG && ctx.overrides ? merge(BUD0, ctx.overrides.BUD) : BUD0;
  const CASE = ctx.DEBUG && ctx.overrides ? merge(CASE0, ctx.overrides.CASE) : CASE0;
  const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  const rad = (d) => (d * Math.PI) / 180;

  // Spatial-chunk raycast accelerator (kept 100% intact for fast setup!)
  let chunkCache = new WeakMap();
  function chunksOf(target) {
    if (!chunkCache) return null;
    const geo = target.geometry, pos = geo && geo.attributes.position;
    if (!pos || Array.isArray(target.material) || geo.morphAttributes.position) return null;
    const cached = chunkCache.get(target);
    if (cached && cached.geo === geo && cached.version === pos.version) return cached.meshes;
    const idx = geo.index, nTri = Math.floor((idx ? idx.count : pos.count) / 3);
    const vi = (t, k) => (idx ? idx.getX(t * 3 + k) : t * 3 + k);
    const bb = new THREE.Box3().setFromBufferAttribute(pos), size = bb.getSize(new THREE.Vector3());
    const G = 8, cell = (v, lo, s) => Math.min(G - 1, Math.max(0, Math.floor(((v - lo) / (s || 1)) * G)));
    const bins = new Map();
    for (let t = 0; t < nTri; t++) {
      let cx = 0, cy = 0, cz = 0;
      for (let k = 0; k < 3; k++) { const v = vi(t, k); cx += pos.getX(v); cy += pos.getY(v); cz += pos.getZ(v); }
      const key = cell(cx / 3, bb.min.x, size.x) + G * (cell(cy / 3, bb.min.y, size.y) + G * cell(cz / 3, bb.min.z, size.z));
      let b = bins.get(key); if (!b) bins.set(key, (b = [])); b.push(t);
    }
    const meshes = [];
    for (const tris of bins.values()) {
      const arr = new Float32Array(tris.length * 9);
      let o = 0;
      for (const t of tris) for (let k = 0; k < 3; k++) { const v = vi(t, k); arr[o++] = pos.getX(v); arr[o++] = pos.getY(v); arr[o++] = pos.getZ(v); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      g.computeBoundingSphere(); g.computeBoundingBox();
      const m = new THREE.Mesh(g, target.material); m.matrixAutoUpdate = false; meshes.push(m);
    }
    chunkCache.set(target, { geo, version: pos.version, meshes });
    return meshes;
  }
  const hitInv = new THREE.Matrix4(), hitRay = new THREE.Ray();
  function firstHit(rc, target) {
    const meshes = chunksOf(target);
    if (!meshes) return rc.intersectObject(target, false)[0];
    hitInv.copy(target.matrixWorld).invert(); hitRay.copy(rc.ray).applyMatrix4(hitInv);
    const near = [];
    for (const m of meshes) if (hitRay.intersectsBox(m.geometry.boundingBox)) { m.matrixWorld.copy(target.matrixWorld); near.push(m); }
    return near.length ? rc.intersectObjects(near, false)[0] : undefined;
  }

  const T = createC710NTextures(THREE, BUD.mic.w / BUD.mic.h);
  const ready = Promise.resolve();
  const ownGeos = [];
  const trackGeo = (g) => { ownGeos.push(g); return g; };

  const M = {};
  const P = (o) => new THREE.MeshPhysicalMaterial(o);
  const opa = (mat, key, u = {}, f = { after: {} }) => patched(mat, key, u, f, { rim: false, aces: true });
  const plastic = (rough = 1.0, vCol = false) => P({
    roughness: 1.0, metalness: 0, specularIntensity: 0.34, sheen: 0.0, sheenRoughness: 0.65,
    sheenColor: new THREE.Color('#181a1d'), clearcoat: 0.05, clearcoatRoughness: 0.40,
    map: T.polyTone, normalMap: T.polyNorm, normalScale: new THREE.Vector2(0.10, 0.10),
    roughnessMap: T.polyRough, vertexColors: vCol, envMapIntensity: 0.84,
  });

  // Compact equirect studio reflection map for crisp Glass Blue clearcoat highlights
  const studioEnv = (() => {
    const W = 256, H = 128, data = new Uint16Array(W * H * 4);
    const box = (az, el, a0, a1, e0, e1) => (Math.abs(az - a0) < a1 && Math.abs(el - e0) < e1 ? 1 : 0);
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        const az = ((i + 0.5) / W - 0.5) * 360, el = (0.5 - (j + 0.5) / H) * 180;
        let L = 0.28 + 0.40 * Math.max(0, Math.sin((el * Math.PI) / 180));
        L += 3.0 * box(az, el, -120, 26, 48, 10);
        L += 2.2 * box(az, el, 135, 5, 12, 24);
        L += 1.0 * box(az, el, 20, 28, -8, 4);
        const h = THREE.DataUtils.toHalfFloat(L), o = (j * W + i) * 4;
        data[o] = data[o + 1] = data[o + 2] = h; data[o + 3] = 15360;
      }
    }
    const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
    t.mapping = THREE.EquirectangularReflectionMapping;
    t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
    return t;
  })();

  // Smoked polycarbonate Glass Blue (alpha: true WebView-safe, refined zero-cyan-ghost-halo!)
  const GLASS_FRAG = /* glsl */`{
    float nv = saturate(dot(normalize(normal), normalize(vViewPosition)));
    float edge = pow(1.0 - nv, uGlassPow);
    float a = mix(uGlassA.x, uGlassA.y, edge);
    vec3 tint = uGlassTint * mix(1.0, 0.14, edge) + uGlassEdgeHi * vec3(0.14, 0.24, 0.30) * pow(edge, 7.5);
    vec3 sp = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
    #ifdef USE_CLEARCOAT
    sp += (clearcoatSpecularDirect + clearcoatSpecularIndirect) * material.clearcoat;
    #endif
    float a2 = saturate(a + dot(sp, vec3(0.333)));
    gl_FragColor = vec4((tint * a + sp) / max(a2, 1e-3), a2);
  }`;
  // Scatter & transmit write after tonemapping/colorspace -> aces: false prevents double-tonemap!
  const GLASS_S_FRAG = /* glsl */`{
    float nv = saturate(dot(normalize(normal), normalize(vViewPosition)));
    float edge = pow(1.0 - nv, uGlassPow);
    vec3 sp = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
    #ifdef USE_CLEARCOAT
    sp += (clearcoatSpecularDirect + clearcoatSpecularIndirect) * material.clearcoat;
    #endif
    vec3 rimSmoke = uGlassEdgeHi * vec3(0.055, 0.18, 0.26) * pow(edge, 7.0);
    gl_FragColor = vec4((uGlassTint * mix(uGlassS.x, uGlassS.y, edge) + rimSmoke + sp) * 1.15, 0.0);
  }`;
  const GLASS_T_FRAG = /* glsl */`{
    float nv = saturate(dot(normalize(normal), normalize(vViewPosition)));
    float edge = pow(1.0 - nv, uGlassPow);
    gl_FragColor = vec4(mix(uGlassTc, uGlassTe, edge) * GLASS_T_EXTRA, mix(uGlassA.x, uGlassA.y, edge));
  }`;
  const GLASS_PARS = 'uniform vec2 uGlassA, uGlassS;\nuniform float uGlassPow;\nuniform vec3 uGlassTint, uGlassTc, uGlassTe;\nuniform float uGlassEdgeHi;\n';
  const blendTransmit = (m) => Object.assign(m, { transparent: true, depthWrite: false, blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
    blendEquationAlpha: THREE.AddEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  const blendScatter = (m) => Object.assign(m, { transparent: true, depthWrite: false, blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    blendEquationAlpha: THREE.AddEquation, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });

  function glassMat(key, base, uni, pass = 'back', extra = {}) {
    const m = P({ envMap: studioEnv, normalMap: T.glassPolishNorm, normalScale: new THREE.Vector2(0.012, 0.012), ...base });
    m.transparent = true; m.depthWrite = false;
    if (pass === 'scatter') blendScatter(m);
    if (pass === 'transmit') blendTransmit(m);
    const frag = pass === 'back' ? { opaque_fragment: GLASS_FRAG } : pass === 'scatter' ? { dithering_fragment: GLASS_S_FRAG }
      : { dithering_fragment: GLASS_T_FRAG.replace('GLASS_T_EXTRA', extra.tExtra || '1.0') };
    // back runs pre-tonemap (aces: true), scatter & transmit run post-tonemap (aces: false)
    return patched(m, key + '-' + pass, uni, { pars: GLASS_PARS + (extra.pars || ''), after: { ...(extra.after || {}), ...frag } }, { rim: false, aces: pass === 'back' });
  }
  const glassU = (a0, a1, pw, hi = 0, o = {}) => ({ uGlassA: { value: new THREE.Vector2(a0, a1) }, uGlassPow: { value: pw },
    uGlassTint: { value: new THREE.Color() }, uGlassEdgeHi: { value: hi },
    uGlassS: { value: new THREE.Vector2(...(o.S || [0.04, 0.34])) },
    uGlassTc: { value: new THREE.Color(...(o.Tc || [1, 1, 1])) }, uGlassTe: { value: new THREE.Color(...(o.Te || [0, 0, 0])) } });

  const seamN = V3(BUD.seam.n).normalize();
  const SEAM_PARS = `uniform vec3 uSeamN; uniform float uSeamD, uSeamW, uSeamK;
float seamMask() { float d = dot(vObjPos, uSeamN) - uSeamD; float w = max(fwidth(d), 1e-5); return 1.0 - smoothstep(uSeamW - w, uSeamW + w, abs(d)); }`;
  const seamU = () => ({ uSeamN: { value: seamN.clone() }, uSeamD: { value: BUD.seam.z * BH * seamN.z }, uSeamW: { value: BUD.seam.w * BH }, uSeamK: { value: 0.28 } });

  function budShellMat(glass, back = false) {
    const u = { ...seamU(), ...(glass ? (back ? glassU(0.60, 0.90, 1.5, 0) : glassU(0.20, 0.78, 1.75, 1.0, { Tc: [0.88, 0.97, 1.0], Te: [0.10, 0.28, 0.44], S: [0.010, 0.16] })) : {}) };
    const base = glass
      ? { roughness: 0.035, metalness: 0, specularIntensity: 0.92, clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.12, side: THREE.FrontSide }
      : { roughness: 1.0, metalness: 0, specularIntensity: 0.24, sheen: 0.0, sheenRoughness: 0.65, sheenColor: new THREE.Color('#181a1d'), clearcoat: 0.04, clearcoatRoughness: 0.42, map: T.polyTone, normalMap: T.polyNorm, normalScale: new THREE.Vector2(0.10, 0.10), roughnessMap: T.polyRough, envMapIntensity: 0.84 };
    const seamAfter = { color_fragment: 'float sm = seamMask(); diffuseColor.rgb *= 1.0 - uSeamK * sm;', roughnessmap_fragment: 'roughnessFactor = mix(roughnessFactor, 0.82, sm);' };
    return glass
      ? glassMat('c7-v2-shell-glass', base, u, back ? 'back' : 'scatter', { pars: SEAM_PARS, after: seamAfter })
      : opa(P(base), 'c7-v2-shell', u, { pars: SEAM_PARS, after: seamAfter });
  }
  M.shell = budShellMat(false);
  M.shellGlass = budShellMat(true);
  M.shellGlassT = glassMat('c7-v2-shell-glass', { roughness: 0.035, metalness: 0, side: THREE.FrontSide, clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.12 }, M.shellGlass.userData.uniforms, 'transmit',
    { pars: SEAM_PARS, after: { color_fragment: 'float sm = seamMask();' }, tExtra: '(1.0 - 0.45 * sm)' });
  M.shellGlassBack = budShellMat(true, true); M.shellGlassBack.side = THREE.BackSide;
  M.shellCase = budShellMat(false);

  M.face = plastic(1.0); M.face.normalScale.set(0.30, 0.30);
  M.faceSmoke = opa(P({ envMap: studioEnv, normalMap: T.glassPolishNorm, normalScale: new THREE.Vector2(0.008, 0.008), roughness: 0.035, metalness: 0.0, specularIntensity: 0.92, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.20, transparent: true, opacity: 0.34 }), 'c7-v2-face-smoke');
  M.faceCase = plastic(1.0); M.faceCase.normalScale.set(0.30, 0.30);

  // ~50-hole oval wind-noise mic grille (procedural Sobel normal + metalness + rough + opaque alphaMap)
  M.grille = opa(P({
    map: T.grilleMap, normalMap: T.grilleNorm, normalScale: new THREE.Vector2(1.4, 1.4),
    roughnessMap: T.grilleRough, metalnessMap: T.grilleMetal, alphaMap: T.grilleAlpha, alphaTest: 0.45,
    roughness: 1.0, metalness: 0.12, specularIntensity: 0.22,
  }), 'c7-v2-grille');
  M.grilleGlass = opa(P({
    map: T.grilleMap, normalMap: T.grilleNorm, normalScale: new THREE.Vector2(1.4, 1.4),
    roughnessMap: T.grilleRough, metalnessMap: T.grilleMetal, alphaMap: T.grilleAlpha, alphaTest: 0.45,
    roughness: 1.0, metalness: 0.86, envMapIntensity: 1.4, side: THREE.DoubleSide,
  }), 'c7-v2-grille-metal');

  // Vector AA SONY wordmark & L/R badges (outside glass transmission on Glass Blue!)
  M.print = opa(P({
    map: T.sonyTex, roughness: 0.44, metalness: 0.06, transparent: true, alphaTest: 0.02,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide,
  }), 'c7-v2-print');
  M.markR = opa(P({ map: T.badgeR, roughness: 0.65, transparent: true, alphaTest: 0.2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 'c7-v2-badge');
  M.markL = opa(P({ map: T.badgeL, roughness: 0.65, transparent: true, alphaTest: 0.2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 'c7-v2-badge');

  // Opaque smooth satin silicone ear tips (strictly NOT foam, subtle embossed dots)
  const tipAxis = (() => {
    const d = V3(BUD.nozzle.dir).normalize(), o = V3(BUD.nozzle.from).multiplyScalar(BH).addScaledVector(d, BUD.tip.lip * BH);
    const ex = new THREE.Vector3(1, 0, 0).projectOnPlane(d).normalize(), ey = new THREE.Vector3().crossVectors(d, ex);
    return { o, d, ex, ey, R: BUD.tip.r * BH };
  })();
  M.tip = opa(P({
    map: T.siliconeMap, normalMap: T.siliconeNorm, normalScale: new THREE.Vector2(0.18, 0.18),
    roughnessMap: T.siliconeRough, roughness: 1.0, metalness: 0, specularIntensity: 0.36,
    sheen: 0.0, sheenRoughness: 0.50, sheenColor: new THREE.Color(0.18, 0.18, 0.18),
    transparent: false, side: THREE.DoubleSide,
  }), 'c7-v2-silicone-tip', { uTipO: { value: tipAxis.o }, uTipD: { value: tipAxis.d }, uTipX: { value: tipAxis.ex }, uTipY: { value: tipAxis.ey }, uEdgeA: { value: 0.26 } }, {
    pars: 'uniform vec3 uTipO, uTipD, uTipX, uTipY;\nuniform float uEdgeA;\n',
    after: {
      opaque_fragment: `{ float nv = abs(dot(normalize(normal), normalize(vViewPosition))); float e = pow(1.0 - nv, 2.6) * uEdgeA; gl_FragColor.rgb *= 1.0 - 0.28 * e; }`,
      color_fragment: `{
        vec3 q0 = vObjPos - uTipO; float s0 = dot(q0, uTipD), r0 = length(q0 - uTipD * s0);
        if (s0 < ${(0.5 * 0.30 * BH).toFixed(4)} && r0 < ${(0.27 * BH).toFixed(4)}) diffuseColor.rgb *= 0.58;
        if (gl_FrontFacing) {
          float arc = atan(dot(q0, uTipY), dot(q0, uTipX)) * ${tipAxis.R.toFixed(4)};
          float grp = ${(Math.PI / 3 * tipAxis.R).toFixed(4)}, ga = mod(arc + grp * 0.5, grp) - grp * 0.5;
          const float P = ${(0.032 * BH).toFixed(4)}, RD = ${(0.0085 * BH).toFixed(4)};
          float col = clamp(floor(ga / P + 0.5), -1.0, 1.0), row = clamp(floor((s0 - ${(0.012 * BH).toFixed(4)}) / P + 0.5), 0.0, 2.0);
          float d = length(vec2(ga - col * P, s0 - (${(0.012 * BH).toFixed(4)} + row * P))) / RD;
          float w = fwidth(d) + 1e-4;
          diffuseColor.rgb *= 1.0 + 0.035 * (1.0 - smoothstep(0.7 - w, 0.7 + w, d));
        }
      }`,
    },
  });
  M.nozzle = opa(P({ color: lin([0.03, 0.03, 0.033]), roughness: 0.5 }), 'c7-v2-plain');
  M.nozzleIn = opa(P({ color: lin([0.05, 0.05, 0.05]), roughness: 0.6 }), 'c7-v2-plain');
  M.nozzleMouth = opa(P({ color: lin([0.2, 0.2, 0.2]), roughness: 0.6, transparent: true }), 'c7-v2-plain');
  M.bore = opa(P({ color: lin([0.02, 0.02, 0.022]), roughness: 0.8, transparent: true }), 'c7-v2-plain');
  M.tipTube = opa(P({ color: lin([0.1, 0.1, 0.1]), roughness: 0.6, side: THREE.BackSide, transparent: true }), 'c7-v2-plain');
  M.contact = opa(P({ color: lin([0.58, 0.42, 0.19]), metalness: 0.94, roughness: 0.24 }), 'c7-v2-pin');
  M.contactRing = opa(P({ color: lin([0.015, 0.015, 0.018]), roughness: 0.65 }), 'c7-v2-plain');
  M.hole = opa(P({ color: lin([0.004, 0.004, 0.004]), roughness: 0.85 }), 'c7-v2-plain');

  function withUv(mat) {
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => {
      prev(sh, r);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vC7Uv;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvC7Uv = uv;');
    };
    return mat;
  }
  function shapeMat(base, key, shape, w, h, extra = '') {
    return withUv(opa(P(base), 'c7-v2-shape-' + key, { uSz: { value: new THREE.Vector2(w, h) } }, {
      pars: 'varying vec2 vC7Uv;\nuniform vec2 uSz;\n',
      after: {
        color_fragment: `{
          vec2 p = (vC7Uv - 0.5) * uSz; float d;
          ${shape === 'pill' ? 'd = length(max(abs(p) - vec2(0.5 * (uSz.x - uSz.y), 0.0), 0.0)) - 0.5 * uSz.y;' : ''}
          ${shape === 'rboxR' ? 'vec2 q = abs(p) - 0.5 * uSz + 0.45 * uSz.y; d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.45 * uSz.y;' : ''}
          if (d > 0.0) discard;
          ${extra}
        }`,
      },
    }));
  }

  // AR Fresnel IR wear sensor glass (scratch-free)
  M.sensor = withUv(opa(P({ color: lin([0.004, 0.0045, 0.006]), roughness: 0.10, metalness: 0.0, ior: 1.52, clearcoat: 0.90, clearcoatRoughness: 0.05, envMapIntensity: 1.4 }),
    'c7-v2-ir-sensor', { uSz: { value: new THREE.Vector2(BUD.inner.sensorW * BH, BUD.inner.sensorH * BH) } }, {
      pars: 'varying vec2 vC7Uv;\nuniform vec2 uSz;\n',
      after: {
        color_fragment: `{ vec2 p = (vC7Uv - 0.5) * uSz; vec2 q = abs(p) - 0.5 * uSz + 0.45 * uSz.y; if (length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.45 * uSz.y > 0.0) discard; }`,
        opaque_fragment: `{ float nv = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0); gl_FragColor.rgb += vec3(0.05, 0.08, 0.14) * pow(1.0 - nv, 3.2) * 0.30; }`,
      },
    }));

  // Glass Blue internals (opaque, aces: true)
  M.int = opa(P({ color: lin([0.015, 0.048, 0.085]), roughness: 0.62 }), 'c7-v2-int');
  M.intBattery = opa(P({ color: 0xffffff, map: T.batteryTex, roughness: 0.44, metalness: 0.55 }), 'c7-v2-int');
  M.intPcb = opa(P({ color: 0xffffff, map: T.pcbTex, roughness: 0.46, metalness: 0.25 }), 'c7-v2-int');
  M.intCopper = opa(P({ color: lin([0.62, 0.38, 0.16]), metalness: 0.88, roughness: 0.28 }), 'c7-v2-int');
  M.intLight = opa(P({ color: lin([0.22, 0.40, 0.52]), roughness: 0.30 }), 'c7-v2-int');
  M.intMetal = opa(P({ color: lin([0.38, 0.40, 0.42]), metalness: 0.90, roughness: 0.34 }), 'c7-v2-int');
  M.intCore = opa(P({ color: lin([0.048, 0.066, 0.082]), roughness: 0.60 }), 'c7-v2-int');
  M.intGrey = opa(P({ color: lin([0.09, 0.10, 0.11]), roughness: 0.48 }), 'c7-v2-int');
  M.magnetBlock = opa(P({ color: lin([0.015, 0.016, 0.018]), roughness: 0.42 }), 'c7-v2-int');
  M.intPale = opa(P({ color: lin([0.45, 0.66, 0.78]), roughness: 0.30 }), 'c7-v2-int');
  M.intDriver = opa(P({ color: lin([0.07, 0.12, 0.16]), roughness: 0.42 }), 'c7-v2-int');
  M.discRim = opa(P({ color: lin([0.55, 0.72, 0.82]), roughness: 0.12, transparent: true, opacity: 0.42, depthWrite: false }), 'c7-v2-int');
  M.magnet = opa(P({ color: lin([0.45, 0.46, 0.48]), metalness: 0.90, roughness: 0.35 }), 'c7-v2-int');

  // Case materials
  const sl = CASE.slot;
  M.caseShell = opa(plastic(1.0), 'c7-v2-case-shell', {}, {
    after: {
      color_fragment: `{
        float dx = max(abs(vObjPos.x) - ${(sl.w / 2 - sl.h / 2).toFixed(4)}, 0.0), dy = vObjPos.y - ${sl.y.toFixed(4)};
        float inSlot = (1.0 - smoothstep(0.80, 1.0, length(vec2(dx, dy)) / ${(sl.h / 2).toFixed(4)})) * step(${(CASE.B * 0.5).toFixed(4)}, vObjPos.z);
        diffuseColor.rgb *= 1.0 - 0.42 * inSlot * smoothstep(-1.0, 0.3, -dy / ${(sl.h / 2).toFixed(4)});
      }`,
    },
  });
  M.caseRim = opa(plastic(1.0), 'c7-v2-plain');
  M.caseBaseRim = opa(plastic(1.0), 'c7-v2-plain');
  M.boss = opa(plastic(1.0), 'c7-v2-plain');
  M.caseInner = opa(plastic(1.08), 'c7-v2-plain'); M.caseInner.side = THREE.DoubleSide;
  M.caseInnerWell = opa(plastic(1.08, true), 'c7-v2-plain'); M.caseInnerWell.side = THREE.DoubleSide;
  M.hingeBody = opa(plastic(0.95), 'c7-v2-plain');

  M.caseShellGlass = glassMat('c7-v2-case-glass', { roughness: 0.035, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.12 },
    glassU(0.20, 0.80, 1.5, 1.0, { Tc: [0.84, 0.95, 1.0], Te: [0.08, 0.22, 0.36], S: [0.03, 0.16] }), 'scatter');
  M.caseShellGlassT = glassMat('c7-v2-case-glass', { roughness: 0.035, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.12 }, M.caseShellGlass.userData.uniforms, 'transmit');
  M.lidShellGlass = glassMat('c7-v2-case-glass', { roughness: 0.035, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.12 },
    glassU(0.20, 0.80, 1.5, 1.0, { Tc: [0.90, 0.98, 1.0], Te: [0.10, 0.26, 0.40], S: [0.03, 0.18] }), 'scatter');
  M.lidShellGlassT = glassMat('c7-v2-case-glass', { roughness: 0.035, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.12 }, M.lidShellGlass.userData.uniforms, 'transmit');
  M.caseShellGlassBack = glassMat('c7-v2-case-glass', { roughness: 0.035, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.BackSide }, glassU(0.58, 0.90, 1.5, 0));
  M.caseRimGlass = opa(P({ envMap: studioEnv, color: lin([0.008, 0.034, 0.064]), roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05 }), 'c7-v2-plain');
  M.caseInnerGlass = glassMat('c7-v2-inner-glass', { roughness: 0.06, metalness: 0, side: THREE.DoubleSide },
    glassU(0.14, 0.46, 1.6, 0, { Tc: [0.82, 0.93, 0.98], Te: [0.20, 0.40, 0.55], S: [0.01, 0.12] }), 'scatter');
  M.caseInnerGlassT = glassMat('c7-v2-inner-glass', { roughness: 0.06, metalness: 0, side: THREE.DoubleSide }, M.caseInnerGlass.userData.uniforms, 'transmit');
  M.casePrint = opa(P({
    map: T.sonyTex, roughness: 0.48, metalness: 0.05, specularIntensity: 0.06, envMapIntensity: 0.08,
    transparent: true, alphaTest: 0.02, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  }), 'c7-v2-case-print');

  M.led = shapeMat({ color: lin(FINISHES.black.ledOff), roughness: 0.30, clearcoat: 0.28, clearcoatRoughness: 0.22, envMapIntensity: 0.14, emissive: new THREE.Color(0, 0, 0) }, 'led', 'pill', CASE.led.w, CASE.led.h);
  M.usbBezel = opa(P({
    color: lin(FINISHES.black.usbBezel), metalness: 0.90, roughness: 0.54, anisotropy: 0.62,
    normalMap: T.usbBrushNorm, normalScale: new THREE.Vector2(0.14, 0.14),
    roughnessMap: T.usbBrushRough, side: THREE.DoubleSide,
  }), 'c7-v2-usb-bezel');
  M.usbCavity = opa(P({ color: lin([0.002, 0.0025, 0.003]), roughness: 0.98, metalness: 0, side: THREE.DoubleSide }), 'c7-v2-plain');
  M.usbTongue = opa(P({ color: 0xffffff, map: T.usbTongueTex, roughness: 0.65, metalness: 0.08, side: THREE.DoubleSide }), 'c7-v2-plain');
  M.seamGroove = opa(P({ color: lin([0.004, 0.004, 0.005]), roughness: 0.92, side: THREE.DoubleSide }), 'c7-v2-plain');
  M.pairingRing = opa(P({ color: lin([0.015, 0.015, 0.018]), roughness: 0.78, side: THREE.DoubleSide }), 'c7-v2-plain');
  M.button = opa(plastic(0.75), 'c7-v2-plain');
  M.pinWell = opa(P({ color: lin([0.003, 0.003, 0.004]), roughness: 0.85, side: THREE.DoubleSide }), 'c7-v2-plain');
  M.aoDiscMat = new THREE.MeshBasicMaterial({ color: 0x000000, map: T.aoDisc, transparent: true, opacity: 0.58, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
  M.pillAoMat = new THREE.MeshBasicMaterial({ color: 0x000000, map: T.pillAo, transparent: true, opacity: 0.48, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
  M.slotAoMat = new THREE.MeshBasicMaterial({ color: 0x000000, map: T.slotRoofAo, transparent: true, opacity: 0.56, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
  M.caseContact = M.contact;

  // ---------------------------------------------------------------------------------------------
  // Earbud geometry
  const cr = (p0, p1, p2, p3, t) => 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
  const STATIONS = (() => {
    const st = [[0, 0, 0, ...new Array(16).fill(BUD.Rd)]];
    for (const s of BUD.sections) {
      const r = s.slice(3);
      st.push([s[0], s[1], s[2], ...r.map((v, i) => 0.25 * r[(i + 15) % 16] + 0.5 * v + 0.25 * r[(i + 1) % 16])]);
    }
    const last = st[st.length - 1], be = BUD.backEnd, zl = last[0];
    st.push([zl + (be.z - zl) * 0.55, last[1], last[2], ...last.slice(3).map((v) => v * (0.65 + 0.5 * be.shrink))]);
    st.push([be.z, last[1], last[2], ...last.slice(3).map((v) => v * be.shrink)]);
    return st;
  })();
  function stationAt(u) {
    const n = STATIONS.length, i = Math.min(n - 2, Math.floor(u)), t = u - i;
    const S = (k) => STATIONS[Math.max(0, Math.min(n - 1, k))];
    const a = S(i - 1), b = S(i), c = S(i + 1), d = S(i + 2);
    return b.map((_, k) => (k === 0 && (i === 0 || i >= n - 2)) ? b[k] + (c[k] - b[k]) * t : cr(a[k], b[k], c[k], d[k], t));
  }
  function ringRadius(st, thDeg) {
    const x = (((thDeg % 360) + 360) % 360) / 22.5, i = Math.floor(x), t = x - i;
    const R = (k) => st[3 + ((k % 16) + 16) % 16];
    return cr(R(i - 1), R(i), R(i + 1), R(i + 2), t);
  }
  function shellGeometry() {
    const NU = 144, PER = 6, nSt = STATIONS.length, NV = (nSt - 1) * PER;
    const pos = [], uv = [], idx = []; let last = null;
    for (let j = 0; j <= NV; j++) {
      const st = stationAt(Math.min(nSt - 1, j / PER)); last = st;
      for (let i = 0; i < NU; i++) {
        const th = (360 * i) / NU, a = rad(th), r = ringRadius(st, th);
        const y = st[2] + r * Math.sin(a), w = clamp01(1 + st[0] / 0.4);
        pos.push((st[1] + r * Math.cos(a)) * BH, y * BH, (st[0] + BUD.faceTilt * y * w) * BH);
        uv.push(i / NU, j / NV);
      }
    }
    const pole = pos.length / 3;
    pos.push(last[1] * BH, last[2] * BH, (last[0] - 0.004) * BH); uv.push(0.5, 1);
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      const i1 = (i + 1) % NU, a = j * NU + i, b = j * NU + i1, c = (j + 1) * NU + i, d = (j + 1) * NU + i1;
      if (j === NV - 1) idx.push(a, pole, b); else idx.push(a, c, b, b, c, d);
    }
    const g = trackGeo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function faceGeometry() {
    const g = trackGeo(new THREE.CircleGeometry(BUD.Rd * BH, 144));
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setZ(i, BUD.faceTilt * p.getY(i));
    g.computeVertexNormals(); return g;
  }
  function latheAlong(profile, from, dir, segs = 64) {
    const g = trackGeo(new THREE.LatheGeometry(profile.map((p) => new THREE.Vector2(p[0], p[1])), segs));
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()));
    g.translate(from.x, from.y, from.z); return g;
  }
  function tipGeometries(body) {
    const nz = BUD.nozzle, tp = BUD.tip, dir = V3(nz.dir).normalize(), from = V3(nz.from).multiplyScalar(BH);
    const base = from.clone().addScaledVector(dir, tp.lip * BH);
    const L = tp.len * BH, R = tp.r * BH, th = tp.thick * BH, ro = tp.bore * R, dep = tp.depth * BH;
    const rr = tp.rim * R, sag = tp.sag * R, Rl = R * tp.flare, sRim = L - sag - rr;
    const prof = [];
    for (let k = 0; k <= 10; k++) { const t = k / 10; prof.push([ro + (R - rr - ro) * t, L - sag * t * t]); }
    for (let k = 1; k <= 16; k++) { const a = (k / 16) * Math.PI * 0.5; prof.push([R - rr + rr * Math.sin(a), L - sag - rr * (1 - Math.cos(a))]); }
    for (let k = 1; k <= 8; k++) { const t = k / 8; prof.push([R + (Rl - R) * t + 0.03 * R * Math.sin(Math.PI * t), sRim * (1 - t)]); }
    prof.splice(prof.length - 1, 0, [Rl, 0.004 * BH]);
    prof.push([Rl - 0.004 * BH, 0], [Rl - th, 0], [Rl - th * 1.2, 0.22 * sRim], [nz.r * BH + 0.006 * BH, 0.42 * sRim]);
    const tip = latheAlong(prof.map((q) => [Math.max(0.0001, q[0]), q[1]]), base, dir, 80);
    const tube = latheAlong([[ro, L - dep], [ro, L + 0.0005 * BH]], base, dir, 40);
    const mouth = latheAlong([[ro * 0.97, L - dep], [0.0001, L - dep]], base, dir, 40);
    const mouthRim = latheAlong([[ro, L - dep + 0.0008 * BH], [ro * 0.84, L - dep + 0.0008 * BH]], base, dir, 40);
    if (body) {
      const ex = new THREE.Vector3(1, 0, 0).projectOnPlane(dir).normalize(), ey = new THREE.Vector3().crossVectors(dir, ex);
      const NA = 80, back = new Float32Array(NA), rc = new THREE.Raycaster(), CAP = (tp.seatCap ?? 0.03) * BH;
      body.updateWorldMatrix(true, false);
      for (let k = 0; k < NA; k++) {
        const a = (k / NA) * Math.PI * 2;
        const o = base.clone().addScaledVector(ex, Math.cos(a) * Rl).addScaledVector(ey, Math.sin(a) * Rl).addScaledVector(dir, 0.02 * BH);
        rc.set(o, dir.clone().negate()); rc.far = 0.2 * BH;
        const h = firstHit(rc, body);
        back[k] = Math.min(CAP, Math.max(0, h ? h.distance - 0.032 * BH : CAP));
      }
      const sm = new Float32Array(NA);
      for (let k = 0; k < NA; k++) { let t = 0; for (let j = -4; j <= 4; j++) t += back[(k + j + NA) % NA]; sm[k] = t / 9; }
      back.set(sm);
      const pos = tip.getAttribute('position'), v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).sub(base); const sv = v.dot(dir); if (sv > sRim) continue;
        const u = ((Math.atan2(v.dot(ey), v.dot(ex)) / (Math.PI * 2)) % 1 + 1) % 1 * NA;
        const k0 = Math.floor(u) % NA, k1 = (k0 + 1) % NA, f = u - Math.floor(u);
        const w = clamp01(1 - sv / (0.45 * sRim));
        pos.setXYZ(i, pos.getX(i) - dir.x * (back[k0] * (1 - f) + back[k1] * f) * w, pos.getY(i) - dir.y * (back[k0] * (1 - f) + back[k1] * f) * w, pos.getZ(i) - dir.z * (back[k0] * (1 - f) + back[k1] * f) * w);
      }
      pos.needsUpdate = true; tip.computeVertexNormals();
    }
    const sLip = tp.lip * BH;
    const nozzle = latheAlong([[0.0001, 0], [nz.r * BH, 0], [nz.r * BH, sLip - 0.004 * BH], [0.0001, sLip - 0.004 * BH]], from, dir, 40);
    const nozzleIn = latheAlong([[nz.r * BH, sLip - 0.004 * BH], [nz.r * BH, sLip + 0.42 * sRim]], from, dir, 40);
    return { nozzle, nozzleIn, tip, tube, mouth, mouthRim };
  }

  const ray = new THREE.Raycaster();
  function conformal(target, center, n, up, w, h, opts = {}) {
    const N = opts.n || 16, off = opts.off ?? 0.004, flipU = !!opts.flipU;
    n = n.clone().normalize();
    const xA = new THREE.Vector3().crossVectors(up, n).normalize(), yA = new THREE.Vector3().crossVectors(n, xA).normalize();
    const pos = [], uv = [], idx = [];
    target.updateWorldMatrix(true, false);
    const inv = new THREE.Matrix4().copy(target.matrixWorld).invert();
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const u = i / N, v = j / N;
      const p = center.clone().addScaledVector(xA, (u - 0.5) * w).addScaledVector(yA, (v - 0.5) * h);
      ray.set(p.clone().addScaledVector(n, 0.6 * BH), n.clone().negate());
      const hit = firstHit(ray, target);
      const q = hit ? hit.point.clone() : p.clone();
      q.addScaledVector(hit && hit.face ? hit.face.normal.clone().transformDirection(target.matrixWorld) : n, off).applyMatrix4(inv);
      pos.push(q.x, q.y, q.z);
      uv.push(flipU ? 1 - u : u, v);
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const g = trackGeo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function surfacePoint(target, xy, dirZ) {
    const o = new THREE.Vector3(xy[0] * BH, xy[1] * BH, dirZ < 0 ? 1.0 * BH : -1.6 * BH);
    ray.set(o, new THREE.Vector3(0, 0, dirZ < 0 ? -1 : 1));
    const hit = firstHit(ray, target);
    return hit ? { p: hit.point.clone(), n: hit.face.normal.clone() } : { p: o, n: new THREE.Vector3(0, 0, -dirZ) };
  }
  function logoStrip(target, side) {
    const lg = BUD.logo, N = 40, hh = (lg.h * BH) / 2, pos = [], uv = [], idx = [], cen = [];
    const a0 = rad(lg.th0), a1 = rad(lg.th1), re = (lg.rad * BH) / Math.cos((a1 - a0) / 2);
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      ray.set(new THREE.Vector3((Math.cos(a0) * (1 - t) + Math.cos(a1) * t) * re, (Math.sin(a0) * (1 - t) + Math.sin(a1) * t) * re, BH), new THREE.Vector3(0, 0, -1));
      const hit = firstHit(ray, target); cen.push(hit ? { p: hit.point.clone(), n: hit.face.normal.clone() } : null);
    }
    for (let i = 0; i <= N; i++) {
      const c = cen[i], a = cen[Math.max(0, i - 1)], b = cen[Math.min(N, i + 1)];
      if (!c || !a || !b) { pos.push(0, 0, 0, 0, 0, 0); uv.push(0, 0, 0, 1); continue; }
      const m = new THREE.Vector3().crossVectors(c.n, b.p.clone().sub(a.p).normalize()).normalize();
      if (m.z < 0) m.negate();
      for (let j = 0; j <= 1; j++) {
        const q0 = c.p.clone().addScaledVector(m, j === 0 ? hh : -hh);
        ray.set(q0.clone().addScaledVector(c.n, 0.3 * BH), c.n.clone().negate());
        const hit = firstHit(ray, target);
        const q = hit ? hit.point.clone().addScaledVector(hit.face.normal, 0.004) : q0;
        pos.push(q.x, q.y, q.z);
        uv.push(side === 'L' ? 1 - i / N : i / N, j === 0 ? 1 : 0);
      }
    }
    for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = trackGeo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }

  function budInternals() {
    const grp = new THREE.Group(); grp.name = 'C7_BudInternals';
    const add = (geo, mat, pos, rot) => {
      const m = new THREE.Mesh(trackGeo(geo), mat); m.position.set(pos[0] * BH, pos[1] * BH, pos[2] * BH);
      if (rot) m.rotation.set(rot[0], rot[1], rot[2]); grp.add(m); return m;
    };
    const housing = add(new THREE.SphereGeometry(0.22 * BH, 20, 14), M.int, [0.16, -0.16, -0.50]); housing.scale.set(1.1, 0.9, 0.75);
    add(new THREE.CylinderGeometry(0.17 * BH, 0.19 * BH, 0.22 * BH, 24), M.intCore, [-0.06, 0.05, -0.46], [Math.PI / 2, 0, 0]);
    add(new THREE.CylinderGeometry(0.16 * BH, 0.16 * BH, 0.09 * BH, 28), M.intMetal, [-0.04, 0.06, -0.20], [Math.PI / 2, 0, 0]);
    add(new THREE.CylinderGeometry(0.24 * BH, 0.24 * BH, 0.02 * BH, 32), M.int, [0, 0, -0.07], [Math.PI / 2, 0, 0]);
    // Wound copper coil behind acoustic driver + PCB trace board
    add(new THREE.TorusGeometry(0.11 * BH, 0.022 * BH, 10, 28), M.intCopper, [-0.03, 0.07, -0.60]);
    add(new THREE.BoxGeometry(0.34 * BH, 0.20 * BH, 0.022 * BH), M.intPcb, [0.02, -0.06, -0.36], [0.2, 0, 0.3]);
    add(new THREE.CylinderGeometry(0.12 * BH, 0.12 * BH, 0.03 * BH, 24), M.intDriver, [-0.03, 0.07, -0.66], [Math.PI / 2, 0, 0]);
    for (let k = 0; k < 4; k++) add(new THREE.BoxGeometry(0.46 * BH, 0.006 * BH, 0.20 * BH), M.intGrey, [0.0, -0.15 + k * 0.10, -0.30]);
    add(new THREE.CylinderGeometry(0.06 * BH, 0.06 * BH, 0.05 * BH, 20), M.intPale, [0.12, 0.10, -0.30], [Math.PI / 2, 0, 0]);
    return grp;
  }

  function buildBud(side) {
    const g = new THREE.Group(); g.name = 'C7_Bud' + side;
    const mirror = side === 'L';
    const shellG = shellGeometry();
    const shell = new THREE.Mesh(shellG, M.shell); shell.name = 'C7_BudShell';
    const shellBack = new THREE.Mesh(shellG, M.shellGlassBack); shellBack.visible = false; shellBack.renderOrder = 2;
    const face = new THREE.Mesh(faceGeometry(), M.face); face.name = 'C7_BudFace';
    g.add(shell, shellBack, face);
    const target = shell, up = new THREE.Vector3(0, 1, 0);
    const mic = surfacePoint(target, BUD.mic.at, -1);
    const micN = new THREE.Vector3(0, 0, 1).lerp(mic.n.clone().normalize(), BUD.mic.proj).normalize();
    const grille = new THREE.Mesh(conformal(target, mic.p, micN, up.clone().applyAxisAngle(micN, rad(BUD.mic.rot || 0)), BUD.mic.w * BH, BUD.mic.h * BH, { n: 20, off: 0.004 }), M.grille);
    grille.name = 'C7_Grille'; g.add(grille);
    const air = surfacePoint(target, BUD.airTop.at, -1);
    g.add(new THREE.Mesh(conformal(target, air.p, air.n, new THREE.Vector3(0, 0, 1), BUD.airTop.w * BH, BUD.airTop.h * BH, { n: 6, off: 0.002 }), M.hole));
    if (side === 'L') {
      const dp = surfacePoint(target, BUD.dotL.at, -1);
      const dot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry((BUD.dotL.d * BH) / 2, 14, 10)), M.shell);
      dot.position.copy(dp.p); dot.scale.set(1, 1, 0.6); dot.lookAt(dp.p.clone().add(dp.n)); dot.name = 'C7_TactileDot'; g.add(dot);
    }
    const logo = new THREE.Mesh(logoStrip(target, side), M.print); logo.name = 'C7_Logo'; g.add(logo);
    const inr = BUD.inner;
    const cGeo = trackGeo(new THREE.CylinderGeometry((inr.contactD * BH) / 2, (inr.contactD * BH) / 2, 0.012 * BH, 20));
    const cRingGeo = trackGeo(new THREE.CylinderGeometry(inr.contactD * BH * 0.78, inr.contactD * BH * 0.78, 0.008 * BH, 24));
    for (const c of [inr.contactA, inr.contactB]) {
      const sp = surfacePoint(target, c, 1);
      const m = new THREE.Mesh(cGeo, M.contact); m.position.copy(sp.p); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), sp.n); m.name = 'C7_Contact'; g.add(m);
      const ring = new THREE.Mesh(cRingGeo, M.contactRing); ring.position.copy(sp.p); ring.quaternion.copy(m.quaternion); g.add(ring);
    }
    const sens = surfacePoint(target, inr.sensor, 1);
    g.add(Object.assign(new THREE.Mesh(conformal(target, sens.p, sens.n, up, inr.sensorW * BH, inr.sensorH * BH, { n: 12, off: 0.006 }), M.sensor), { name: 'C7_Sensor' }));
    const mk = surfacePoint(target, inr.mark, 1);
    const mark = Object.assign(new THREE.Mesh(conformal(target, mk.p, mk.n, up, inr.markD * BH, inr.markD * BH, { n: 8, off: 0.004, flipU: mirror }), side === 'L' ? M.markL : M.markR), { name: 'C7_Mark' });
    g.add(mark);
    const vt = surfacePoint(target, inr.vent, 1);
    g.add(new THREE.Mesh(conformal(target, vt.p, vt.n, up, inr.ventD * BH, inr.ventD * BH, { n: 6, off: 0.002 }), M.hole));
    const tg = tipGeometries(target);
    g.add(new THREE.Mesh(tg.nozzle, M.nozzle), new THREE.Mesh(tg.nozzleIn, M.nozzleIn));
    const tipMesh = Object.assign(new THREE.Mesh(tg.tip, M.tip), { name: 'C7_Tip' }); g.add(tipMesh);
    for (const [geo, mat] of [[tg.tube, M.tipTube], [tg.mouth, M.nozzleMouth], [tg.mouthRim, M.bore]]) g.add(Object.assign(new THREE.Mesh(geo, mat), { renderOrder: 7 }));
    const internals = budInternals(); internals.visible = false; g.add(internals);
    const pb = surfacePoint(target, [-0.08, 0.14], 1);
    const paleDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.10 * BH, 32)), M.intPale);
    paleDisc.position.copy(pb.p).addScaledVector(pb.n, -0.006 * BH); paleDisc.lookAt(pb.p.clone().add(pb.n)); internals.add(paleDisc);
    const meshDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.115 * BH, 40)), M.grilleGlass);
    const nIn = mic.n.clone().normalize();
    meshDisc.position.copy(mic.p).addScaledVector(nIn, -0.045 * BH);
    meshDisc.lookAt(meshDisc.position.clone().add(nIn.clone().add(new THREE.Vector3(0.6, 0, 0)).normalize()));
    internals.add(meshDisc);
    const discRim = new THREE.Mesh(trackGeo(new THREE.RingGeometry(BUD.Rd * BH * 0.955, BUD.Rd * BH * 1.004, 72)), M.discRim);
    discRim.position.z = 0.002; discRim.rotation.x = Math.atan(BUD.faceTilt); discRim.visible = false; g.add(discRim);
    g.userData = { shell, shellBack, face, grille, internals, logo, tips: [tipMesh], mark, discRim };
    if (mirror) g.scale.x = -1;
    return g;
  }

  // ---------------------------------------------------------------------------------------------
  // Case geometry
  const PLAN = (() => {
    const r0 = CASE.B * CASE.endR, sx = CASE.A - r0, sz = CASE.B - r0;
    const segs = [sz, (Math.PI * r0) / 2, 2 * sx, (Math.PI * r0) / 2, 2 * sz, (Math.PI * r0) / 2, 2 * sx, (Math.PI * r0) / 2, sz];
    const tot = segs.reduce((a, b) => a + b, 0), cum = [0];
    for (const l of segs) cum.push(cum[cum.length - 1] + l / tot);
    return { cum };
  })();
  function planPt(A, B, u) {
    const r = Math.max(1e-5, Math.min(B, CASE.B * CASE.endR * Math.min(1, B / CASE.B))), sx = Math.max(0, A - r), sz = Math.max(0, B - r);
    u = ((u % 1) + 1) % 1;
    let k = 0; while (k < 8 && u >= PLAN.cum[k + 1]) k++;
    const t = (u - PLAN.cum[k]) / Math.max(1e-9, PLAN.cum[k + 1] - PLAN.cum[k]);
    const arc = (cx, cz, a0) => { const a = a0 + (t * Math.PI) / 2; return [cx + r * Math.cos(a), cz + r * Math.sin(a)]; };
    switch (k) {
      case 0: return [A, sz * t];
      case 1: return arc(sx, sz, 0);
      case 2: return [sx - 2 * sx * t, B];
      case 3: return arc(-sx, sz, Math.PI / 2);
      case 4: return [-A, sz - 2 * sz * t];
      case 5: return arc(-sx, -sz, Math.PI);
      case 6: return [-sx + 2 * sx * t, -B];
      case 7: return arc(sx, -sz, 1.5 * Math.PI);
      default: return [A, -sz + sz * t];
    }
  }
  const NCASE = 160;
  function ringsGeometry(rings, opts = {}) {
    const N = NCASE, pos = [], uv = [], idx = [];
    rings.forEach((rg, j) => {
      const A = CASE.A - (rg.dx ?? rg.d), B = CASE.B - (rg.dz ?? rg.d);
      for (let i = 0; i < N; i++) {
        const [x, z] = planPt(Math.max(A, 1e-4), Math.max(B, 1e-4), i / N);
        pos.push(x, rg.y, z); uv.push((i / N) * 2, (j / Math.max(1, rings.length - 1)) * 2);
      }
    });
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) {
      const i1 = (i + 1) % N, a = j * N + i, b = j * N + i1, c = (j + 1) * N + i, d = (j + 1) * N + i1;
      if (opts.flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
    }
    if (opts.capEnd) {
      const cIdx = pos.length / 3, last = rings[rings.length - 1];
      pos.push(0, last.y + (opts.capRise || 0), 0); uv.push(0.5, 1);
      const j = rings.length - 1;
      for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + ((i + 1) % N); if (opts.flip) idx.push(a, b, cIdx); else idx.push(a, cIdx, b); }
    }
    const g = trackGeo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); if (opts.dent) opts.dent(g); g.computeVertexNormals(); return g;
  }
  function baseOuterRings(t = 0) {
    const C = CASE, b = C.bottom, rings = [], yTop = C.yP - C.gap / 2, v = Math.min(b.v, yTop);
    rings.push({ dx: t, dz: t, y: yTop });
    for (let k = 1; k <= 4; k++) { const y = yTop - (yTop - v) * (k / 4); if (y < yTop - 1e-4) rings.push({ dx: t, dz: t, y }); }
    for (let k = 1; k <= 24; k++) { const a = (k / 24) * Math.PI * 0.5; rings.push({ dx: t + b.hx * (1 - Math.cos(a)), dz: t + b.hz * (1 - Math.cos(a)), y: t + (v - t) * (1 - Math.sin(a)) }); }
    const A0 = C.A - t - b.hx, B0 = C.B - t - b.hz;
    for (let k = 1; k <= 5; k++) { const s = 1 - (k / 5) * 0.98; rings.push({ dx: C.A - A0 * s, dz: C.B - B0 * s, y: t + (b.dish || 0) * (1 - s * s) }); }
    return rings;
  }
  function lidOuterRings(t0 = 0) {
    const C = CASE, tp = C.top, rings = [], t = t0 - C.lidGrow, y0 = C.yP + C.gap / 2, yTop = C.H - t0, yS = yTop - tp.v;
    rings.push({ dx: t, dz: t, y: y0 });
    if (yS > y0) for (let k = 1; k <= 3; k++) rings.push({ dx: t, dz: t, y: y0 + (yS - y0) * (k / 3) });
    const vv = yTop - Math.max(yS, y0);
    for (let k = 1; k <= 24; k++) { const a = (k / 24) * Math.PI * 0.5; rings.push({ dx: t + tp.hx * (1 - Math.cos(a)), dz: t + tp.hz * (1 - Math.cos(a)), y: yTop - vv * (1 - Math.sin(a)) }); }
    const A0 = C.A - t - tp.hx, B0 = C.B - t - tp.hz;
    for (let k = 1; k <= 6; k++) { const s = 1 - (k / 6) * 0.98; rings.push({ dx: C.A - A0 * s, dz: C.B - B0 * s, y: yTop + tp.dome * (1 - s * s) }); }
    return rings;
  }
  function slotDent(g) {
    const sl = CASE.slot, p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (z < CASE.B * 0.5) continue;
      const d = Math.hypot(Math.max(0, Math.abs(x) - (sl.w / 2 - sl.h / 2)), y - sl.y) / (sl.h / 2);
      if (d >= 1.12) continue;
      p.setZ(i, z - sl.depth * (d < 0.88 ? 1 : 0.5 + 0.5 * Math.cos((Math.PI * (d - 0.88)) / 0.24)));
    }
  }
  const rimGeometry = (y, dOut, dIn) => ringsGeometry([{ d: dOut, y }, { d: dIn, y }]);

  function deckAndWells(wellCentres) {
    const C = CASE, t = C.wall, y = C.yP - C.deck;
    const shape = new THREE.Shape();
    for (let i = 0; i <= 88; i++) { const [x, z] = planPt(C.A - t, C.B - t, i / 88); if (i === 0) shape.moveTo(x, z); else shape.lineTo(x, z); }
    for (const w of wellCentres) {
      const hole = new THREE.Path();
      for (let i = 0; i <= 44; i++) {
        const a = -(i / 44) * Math.PI * 2;
        if (i === 0) hole.moveTo(w.x + Math.cos(a) * C.tray.r * 1.12, w.z + Math.sin(a) * C.tray.r * 0.86);
        else hole.lineTo(w.x + Math.cos(a) * C.tray.r * 1.12, w.z + Math.sin(a) * C.tray.r * 0.86);
      }
      shape.holes.push(hole);
    }
    const deck = trackGeo(new THREE.ShapeGeometry(shape, 1));
    deck.rotateX(Math.PI / 2); deck.translate(0, y, 0);
    const ix = deck.index.array; for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = a; }
    // Vertex AO around perimeter wall & well rims
    const dp = deck.attributes.position, dcol = new Float32Array(dp.count * 3);
    const innerA = C.A - t, innerB = C.B - t, crR = C.B * C.endR;
    for (let i = 0; i < dp.count; i++) {
      const px = dp.getX(i), pz = dp.getZ(i);
      const wallD = Math.max(0, crR - Math.hypot(Math.max(0, Math.abs(px) - Math.max(0, innerA - crR)), Math.max(0, Math.abs(pz) - Math.max(0, innerB - crR))));
      let wAo = 1.0;
      for (const w of wellCentres) wAo = Math.min(wAo, 0.88 + 0.12 * clamp01((Math.hypot((px - w.x) / (C.tray.r * 1.12), (pz - w.z) / (C.tray.r * 0.86)) - 1.0) / 0.35));
      const ao = (0.84 + 0.16 * clamp01(wallD / 0.22)) * wAo;
      dcol[i * 3] = dcol[i * 3 + 1] = dcol[i * 3 + 2] = ao;
    }
    deck.setAttribute('color', new THREE.BufferAttribute(dcol, 3));
    deck.computeVertexNormals();
    const wells = wellCentres.map((w) => {
      const pts = [];
      for (let k = 0; k <= 10; k++) { const s = k / 10; pts.push(new THREE.Vector2(C.tray.r * (1 - 0.55 * s * s), -C.tray.depth * s)); }
      pts.push(new THREE.Vector2(0.0001, -C.tray.depth));
      const g = trackGeo(new THREE.LatheGeometry(pts, 48));
      g.scale(1.12, 1, 0.86);
      const wp = g.attributes.position, wcol = new Float32Array(wp.count * 3);
      for (let i = 0; i < wp.count; i++) {
        const ao = 0.68 + 0.26 * Math.pow(1 - clamp01(-wp.getY(i) / C.tray.depth), 0.78);
        wcol[i * 3] = wcol[i * 3 + 1] = wcol[i * 3 + 2] = ao;
      }
      g.setAttribute('color', new THREE.BufferAttribute(wcol, 3));
      g.translate(w.x, y, w.z); g.computeVertexNormals(); return g;
    });
    return { deck, wells, y };
  }

  function pillShape(hw, hh, r) {
    const s = new THREE.Shape(), rr = Math.min(hw, hh, r), sx = Math.max(0, hw - rr);
    s.moveTo(-sx, -hh); s.lineTo(sx, -hh); s.absarc(sx, 0, rr, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(-sx, hh); s.absarc(-sx, 0, rr, Math.PI / 2, Math.PI * 1.5, false); return s;
  }
  function pillHole(hw, hh, r) {
    const p = new THREE.Path(), rr = Math.min(hw, hh, r), sx = Math.max(0, hw - rr);
    p.moveTo(-sx, hh); p.lineTo(sx, hh); p.absarc(sx, 0, rr, Math.PI / 2, -Math.PI / 2, true);
    p.lineTo(-sx, -hh); p.absarc(-sx, 0, rr, -Math.PI / 2, Math.PI / 2, true); p.closePath(); return p;
  }

  function caseInternals() {
    const grp = new THREE.Group(); grp.name = 'C7_CaseInternals';
    const B = CASE.B;
    const add = (g, m, x, y, z) => { const mesh = new THREE.Mesh(trackGeo(g), m); mesh.position.set(x, y, z); grp.add(mesh); return mesh; };
    add(new THREE.BoxGeometry(2.86, 0.56, 1.06), M.intBattery, 0, 0.42, -0.08);
    add(new THREE.BoxGeometry(4.20, 0.08, 1.75), M.intPcb, 0, 0.76, -0.02);
    for (const [ix, iz, sw, sd] of [[-0.85, -0.25, 0.42, 0.42], [0.82, -0.28, 0.38, 0.34], [0.0, -0.35, 0.54, 0.32]]) {
      add(new THREE.BoxGeometry(sw, 0.065, sd), M.magnetBlock, ix, 0.82, iz);
    }
    for (const x of [-1.60, -1.42, 1.42, 1.60]) add(new THREE.BoxGeometry(0.095, 0.025, 0.18), M.intCopper, x, 0.81, 0.22);
    add(new THREE.BoxGeometry(3.40, 0.46, 0.07), M.int, 0, 0.96, B - 0.33);
    add(new THREE.BoxGeometry(0.46, 0.46, 0.18), M.magnetBlock, 0, 1.06, B - 0.25);
    add(new THREE.BoxGeometry(0.14, 0.28, 0.14), M.intLight, 0, 1.06, B - 0.20);
    // Four signature slotted magnet holder cages along the front wall
    for (const x of [-2.12, -0.78, 0.78, 2.12]) {
      const cage = new THREE.Group(); cage.position.set(x, 1.14, B - 0.28);
      const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.40, 0.28, 0.08)), M.int); back.position.z = -0.05; cage.add(back);
      for (const rx of [-0.175, -0.06, 0.06, 0.175]) {
        const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.26, 0.135)), M.intGrey); rib.position.set(rx, 0, 0.005); cage.add(rib);
      }
      const mag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.135, 0.09)), M.magnet); mag.position.set(0, 0.005, 0.028); cage.add(mag);
      grp.add(cage);
    }
    for (const sgn of [-1, 1]) add(new THREE.BoxGeometry(0.065, 0.88, 1.22), M.intGrey, sgn * 1.58, 0.62, -0.08);
    add(new THREE.BoxGeometry(0.96, 0.36, 0.46), M.usbCavity, CASE.usb.x, CASE.usb.y, -B + 0.34);
    const btnSw = add(new THREE.CylinderGeometry(0.20, 0.22, 0.26, 18), M.int, CASE.button.x, CASE.button.y, -B + 0.26); btnSw.rotation.x = Math.PI * 0.5;
    const hingePin = add(new THREE.CylinderGeometry(0.06, 0.06, CASE.hinge.w - 0.12, 20), M.intMetal, 0, CASE.yP, -B + 0.15); hingePin.rotation.z = Math.PI * 0.5;
    return grp;
  }

  function buildCase() {
    const C = CASE;
    const root = new THREE.Group(); root.name = 'C7_Case';
    const spin = new THREE.Group(); root.add(spin);
    const base = new THREE.Group(); base.name = 'C7_CaseBase'; spin.add(base);
    const baseOuterG = ringsGeometry(baseOuterRings(), { capEnd: true, flip: true, dent: slotDent });
    const baseOuter = new THREE.Mesh(baseOuterG, M.caseShell); baseOuter.name = 'C7_CaseBaseShell';
    const baseOuterBack = new THREE.Mesh(baseOuterG, M.caseShellGlassBack); baseOuterBack.visible = false; baseOuterBack.renderOrder = 1;
    const yRim = C.yP - C.gap / 2;
    const rim = new THREE.Mesh(rimGeometry(yRim, 0, C.wall), M.caseBaseRim);
    const innerWall = new THREE.Mesh(ringsGeometry([{ d: C.wall, y: yRim }, { d: C.wall, y: C.yP - C.deck }]), M.caseInner);
    const wellCentres = [{ x: C.well.x, z: C.well.z }, { x: -C.well.x, z: C.well.z }];
    const dw = deckAndWells(wellCentres);
    const deck = new THREE.Mesh(dw.deck, M.caseInnerWell); deck.name = 'C7_CaseDeck';
    const wellMeshes = dw.wells.map((wg) => new THREE.Mesh(wg, M.caseInnerWell));
    base.add(baseOuter, baseOuterBack, rim, innerWall, deck, ...wellMeshes);

    // 4 floor pogo pins (2 per well) w/ dark socket collars & soft radial AO skirts
    const pinWellGeo = trackGeo(new THREE.CylinderGeometry(0.062, 0.064, 0.04, 16));
    const pinGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.038, 0.08, 16));
    const aoGeo = trackGeo(new THREE.PlaneGeometry(0.22, 0.22)); aoGeo.rotateX(-Math.PI * 0.5);
    const pinY = dw.y - C.tray.depth * 0.78;
    const aoDecals = [];
    for (const w of wellCentres) {
      for (const dx of [-0.14, 0.14]) {
        const ao = new THREE.Mesh(aoGeo, M.aoDiscMat); ao.position.set(w.x + dx, pinY - 0.015, w.z); aoDecals.push(ao); base.add(ao);
        const pw = new THREE.Mesh(pinWellGeo, M.pinWell); pw.position.set(w.x + dx, pinY, w.z); base.add(pw);
        const pin = new THREE.Mesh(pinGeo, M.caseContact); pin.position.set(w.x + dx, pinY + 0.035, w.z); base.add(pin);
      }
    }

    const onShell = (x, y, front, w, h, mat, off = 0.003, name) => {
      const m = new THREE.Mesh(conformal(baseOuter, new THREE.Vector3(x, y, front ? C.B : -C.B), new THREE.Vector3(0, 0, front ? 1 : -1), new THREE.Vector3(0, 1, 0), w, h, { n: 10, off, flipU: !front }), mat);
      if (name) m.name = name; base.add(m); return m;
    };

    // Finger-slot overhang AO, LED pill AO & rear hinge pocket AO (hidden in Glass Blue!)
    const slotAo = onShell(0, C.slot.y + 0.01, true, C.slot.w * 0.96, C.slot.h * 1.1, M.slotAoMat, 0.003, 'C7_SlotAo');
    const ledAo = onShell(0, C.led.y, true, C.led.w + 0.12, C.led.h + 0.10, M.pillAoMat, 0.002, 'C7_LedAo');
    const led = onShell(0, C.led.y, true, C.led.w, C.led.h, M.led, 0.004, 'C7_LED');
    const hingeAo = onShell(0, C.yP - 0.02, false, C.hinge.w + 0.14, C.hinge.h + 0.12, M.pillAoMat, 0.002, 'C7_HingeAo');
    aoDecals.push(slotAo, ledAo, hingeAo);

    // Milled rear USB-C counterbore + brushed stainless extruded bezel + dark cavity wrap + 12-pin tongue
    const usbHit = surfacePoint(baseOuter, [C.usb.x / BH, C.usb.y / BH], 1);
    const usbGroup = new THREE.Group(); usbGroup.name = 'C7_USBGroup';
    const usbRc = new THREE.Raycaster(new THREE.Vector3(C.usb.x, C.usb.y, -C.B - 0.6), new THREE.Vector3(0, 0, 1));
    const uHit = firstHit(usbRc, baseOuter);
    const uPos = uHit ? uHit.point.clone() : usbHit.p;
    const uNorm = uHit && uHit.face ? uHit.face.normal.clone().normalize() : new THREE.Vector3(0, 0, -1);
    usbGroup.position.copy(uPos).addScaledVector(uNorm, 0.012);
    usbGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), uNorm);
    const uhw = C.usb.w * 0.5, uhh = C.usb.h * 0.5, wt = 0.032;
    const usbAoCollar = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(C.usb.w + 0.12, C.usb.h + 0.12)), M.pillAoMat);
    usbAoCollar.rotation.y = Math.PI; usbAoCollar.position.z = 0.003; aoDecals.push(usbAoCollar); usbGroup.add(usbAoCollar);
    const bzSh = pillShape(uhw, uhh, uhh); bzSh.holes.push(pillHole(uhw - wt, uhh - wt, uhh - wt));
    const bzGeo = trackGeo(new THREE.ExtrudeGeometry(bzSh, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 4, curveSegments: 32 }));
    const bp = bzGeo.attributes.position, buv = new Float32Array(bp.count * 2);
    for (let i = 0; i < bp.count; i++) { buv[i * 2] = bp.getX(i) / (uhw * 2) + 0.5; buv[i * 2 + 1] = bp.getY(i) / (uhh * 2) + 0.5; }
    bzGeo.setAttribute('uv', new THREE.BufferAttribute(buv, 2));
    const bzMesh = new THREE.Mesh(bzGeo, M.usbBezel); bzMesh.rotation.y = Math.PI; bzMesh.position.z = 0.045;
    const cavGeo = trackGeo(new THREE.ShapeGeometry(pillShape(uhw - 0.012, uhh - 0.012, uhh - 0.012), 24)); cavGeo.rotateY(Math.PI);
    const cavMesh = new THREE.Mesh(cavGeo, M.usbCavity); cavMesh.position.z = 0.034;
    const tW = C.usb.w * 0.66, tH = C.usb.h * 0.28;
    const tgGeo = trackGeo(new THREE.BoxGeometry(tW, tH, 0.055));
    const tgP = tgGeo.attributes.position, tgN = tgGeo.attributes.normal, tgUv = new Float32Array(tgP.count * 2);
    for (let i = 0; i < tgP.count; i++) {
      const u = (tgP.getX(i) + tW * 0.5) / tW;
      let v = (tgP.getZ(i) + 0.0275) / 0.055;
      if (Math.abs(tgN.getZ(i)) > 0.7) v = ((tgP.getY(i) + tH * 0.5) / tH) * 0.24;
      tgUv[i * 2] = u; tgUv[i * 2 + 1] = 1 - v;
    }
    tgGeo.setAttribute('uv', new THREE.BufferAttribute(tgUv, 2));
    const tgMesh = new THREE.Mesh(tgGeo, M.usbTongue); tgMesh.position.z = 0.008;
    usbGroup.add(bzMesh, cavMesh, tgMesh); base.add(usbGroup);

    // Two-tone concave rear pairing button ring
    const bHit = firstHit(new THREE.Raycaster(new THREE.Vector3(C.button.x, C.button.y, -C.B - 0.6), new THREE.Vector3(0, 0, 1)), baseOuter);
    const btnGroup = new THREE.Group(); btnGroup.name = 'C7_PairingButtonGroup';
    const bPos = bHit ? bHit.point.clone() : new THREE.Vector3(C.button.x, C.button.y, -C.B);
    const bNorm = bHit && bHit.face ? bHit.face.normal.clone().normalize() : new THREE.Vector3(0, 0, -1);
    btnGroup.position.copy(bPos).addScaledVector(bNorm, 0.006);
    btnGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), bNorm);
    const btnR = C.button.d * 0.5;
    const bIn = new THREE.Mesh(trackGeo(new THREE.RingGeometry(btnR - 0.002, btnR + 0.015, 48)), M.seamGroove); bIn.rotation.y = Math.PI; bIn.position.z = -0.002;
    const bOut = new THREE.Mesh(trackGeo(new THREE.RingGeometry(btnR + 0.013, btnR + 0.032, 48)), M.pairingRing); bOut.rotation.y = Math.PI; bOut.position.z = -0.0015;
    const bRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(btnR + 0.026, 0.004, 8, 48)), M.caseRim);
    const button = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(btnR, btnR * 1.02, 0.022, 48)), M.button); button.rotation.x = Math.PI * 0.5; button.position.z = -0.002;
    btnGroup.add(bIn, bOut, bRim, button); base.add(btnGroup);

    // Sleek low-profile rear hinge knuckle
    const hingeMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(C.hinge.w * 0.96, C.hinge.h, 0.08)), M.hingeBody);
    hingeMesh.position.set(0, C.yP, -C.B + 0.02); base.add(hingeMesh);

    const internals = caseInternals(); internals.visible = false; base.add(internals);

    // Hinged lid
    const lid = new THREE.Group(); lid.name = 'C7_Lid';
    const hingeZ = -C.B + 0.14;
    lid.position.set(0, C.yP, hingeZ); spin.add(lid);
    const lidBody = new THREE.Group(); lidBody.position.set(0, -C.yP, -hingeZ); lid.add(lidBody);
    const lidOuterG = ringsGeometry(lidOuterRings(), { capEnd: true, capRise: C.top.dome * 0.02 });
    const lidOuter = new THREE.Mesh(lidOuterG, M.caseShell); lidOuter.name = 'C7_LidShell';
    const lidOuterBack = new THREE.Mesh(lidOuterG, M.caseShellGlassBack); lidOuterBack.visible = false; lidOuterBack.renderOrder = 1;
    const lidInner = new THREE.Mesh(ringsGeometry(lidOuterRings(C.wall), { capEnd: true, flip: true }), M.caseInner);
    const lidRim = new THREE.Mesh(rimGeometry(C.yP + C.gap / 2, C.wall, -C.lidGrow), M.caseRim);
    const boss = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.37, 0.37, 0.16, 36, 1, false, Math.PI / 2, Math.PI)), M.boss);
    boss.position.set(0, C.yP + C.gap / 2 + 0.10, C.B - C.wall + 0.02); boss.scale.set(1, 1, 1.5);
    // 4:1 conformal quad matches the 1024x256 sonyTex canvas (full UV 0..1): zero stretch.
    // +X is u (text left->right), -Z is v-up, with texture.flipY=true giving upright logo.
    const lidLogoAspect = 1024 / 256;
    const lidLogoW = C.logo.w, lidLogoH = lidLogoW / lidLogoAspect;
    const lidLogo = new THREE.Mesh(conformal(lidOuter, new THREE.Vector3(0, C.H, C.logo.z), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), lidLogoW, lidLogoH, { n: 12, off: 0.005 }), M.casePrint);
    lidLogo.name = 'C7_CaseLogo'; lidLogo.renderOrder = 10; // strictly outside Glass Blue transmission!
    lidBody.add(lidOuter, lidOuterBack, lidInner, lidRim, boss, lidLogo);

    const lidInternals = new THREE.Group(); lidInternals.visible = false;
    const addLI = (g, m, x, y, z) => { const mesh = new THREE.Mesh(trackGeo(g), m); mesh.position.set(x, y, z); lidInternals.add(mesh); return mesh; };
    addLI(new THREE.BoxGeometry(0.5, 0.12, 0.10), M.magnet, 0, C.yP + 0.28, C.B - 0.22);
    addLI(new THREE.BoxGeometry(1.15, 0.34, 0.28), M.intGrey, 0, C.yP + 0.02, -C.B + 0.22);
    const hPin = addLI(new THREE.CylinderGeometry(0.045, 0.045, 2.3, 16), M.intMetal, 0, C.yP - 0.02, -C.B + 0.16); hPin.rotation.z = Math.PI * 0.5;
    for (let k = 0; k < 5; k++) addLI(new THREE.BoxGeometry(0.04, 0.10, 0.22), M.intGrey, -0.16 + k * 0.08, C.yP + 0.12, C.B - C.wall - 0.14);
    for (let k = 0; k < 7; k++) addLI(new THREE.BoxGeometry(0.07, 0.12, 0.22), M.intMetal, -0.45 + k * 0.15, C.yP - 0.02, -C.B + 0.24);
    lidBody.add(lidInternals);

    const anchors = [];
    const seat = C.budSeat, bx = V3(seat.x).normalize(), by = V3(seat.y).normalize(), bz = new THREE.Vector3().crossVectors(bx, by);
    const seatEuler = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rad(seat.tilt[0]), rad(seat.tilt[1]), rad(seat.tilt[2]), 'ZXY')).multiply(new THREE.Matrix4().makeBasis(bx, by, bz)));
    for (const side of ['R', 'L']) {
      const s = side === 'R' ? 1 : -1;
      const anchor = new THREE.Group(); anchor.name = 'C7_Seat' + side;
      anchor.position.set(seat.pos[0] * s, seat.pos[1], seat.pos[2]);
      anchor.rotation.set(seatEuler.x, seatEuler.y * s, seatEuler.z * s);
      base.add(anchor); anchors.push({ node: anchor, y: anchor.position.y, side });
    }
    return { root, spin, base, lid, anchors, parts: { baseOuter, baseOuterBack, lidOuter, lidOuterBack, lidInner, rim, lidRim, innerWall, deck, wellMeshes, internals, lidInternals, button, led, boss, aoDecals, hingeMesh } };
  }

  // Hero assembly
  const budsRoot = new THREE.Group(); budsRoot.name = 'c710n_buds';
  const HERO_DY = -0.10, CASE_DY = 0.21, HERO_S = 1.05;
  const pivotR = new THREE.Group(), pivotL = new THREE.Group();
  pivotR.position.set(-1.39, 0.56, -0.35); pivotL.position.set(1.39, -0.56, 0.5); budsRoot.position.y = HERO_DY;
  const budR = buildBud('R'), budL = buildBud('L');
  budR.rotation.set(rad(4), rad(18), rad(-8)); budL.rotation.set(rad(4), rad(-18), rad(8));
  budR.scale.multiplyScalar(HERO_S); budL.scale.multiplyScalar(HERO_S);
  pivotR.add(budR); pivotL.add(budL);
  for (const [pivot, bud] of [[pivotR, budR], [pivotL, budL]]) {
    pivot.updateMatrixWorld(true);
    const c = new THREE.Box3().setFromObject(bud).getCenter(new THREE.Vector3()).sub(pivot.position);
    c.y = 0; bud.position.sub(c); pivot.position.add(c);
  }
  budsRoot.add(pivotR, pivotL);
  const pivotRestR = pivotR.position.clone(), pivotRestL = pivotL.position.clone();
  budR.updateMatrix(); budL.updateMatrix();
  const budInvR = budR.matrix.clone().invert(), budInvL = budL.matrix.clone().invert();

  const kase = buildCase();
  kase.root.matrixAutoUpdate = false;
  kase.root.matrix.makeTranslation(0, CASE_DY, 0).multiply(ctx.caseRest).multiply(new THREE.Matrix4().makeScale(6.48 / (2 * CASE.A), 6.48 / (2 * CASE.A), 6.48 / (2 * CASE.A)));
  const CASE_REST_MAT = kase.root.matrix.clone();
  for (const an of kase.anchors) {
    const b = buildBud(an.side); b.userData.inCase = true; b.scale.multiplyScalar(CASE.budSeat.scale);
    b.userData.face.material = M.faceCase; b.userData.shell.material = M.shellCase;
    b.traverse((o) => { if (/C7_Mark|C7_Contact|C7_Sensor/.test(o.name)) o.visible = false; });
    an.node.add(b); an.bud = b;
  }
  const allBuds = [budR, budL, ...kase.anchors.map((a) => a.bud)];

  const warm = new THREE.Group(); warm.name = 'C7_Warm'; warm.scale.setScalar(1e-6);
  const warmGeo = trackGeo(new THREE.PlaneGeometry(1, 1));
  for (const m of [M.shellGlass, M.shellGlassT, M.shellGlassBack, M.grilleGlass, M.caseShellGlass, M.caseShellGlassT, M.caseShellGlassBack, M.caseInnerGlass, M.caseInnerGlassT, M.faceSmoke, M.caseRimGlass, M.lidShellGlass, M.lidShellGlassT]) {
    warm.add(new THREE.Mesh(warmGeo, m));
  }

  let glassOn = null;
  function twin(mesh, mat, on) {
    let t = mesh.userData.twin;
    if (!t && on) { t = new THREE.Mesh(mesh.geometry, mat); t.name = mesh.name + '_T'; mesh.add(t); mesh.userData.twin = t; }
    if (t) { t.visible = on; t.renderOrder = mesh.renderOrder - 0.5; }
  }
  function setGlass(on) {
    if (glassOn === on) return;
    glassOn = on;
    for (const b of allBuds) {
      const u = b.userData;
      u.shell.material = on ? M.shellGlass : (u.inCase ? M.shellCase : M.shell);
      u.shell.renderOrder = on ? 3 : 0;
      u.shellBack.visible = on;
      twin(u.shell, M.shellGlassT, on);
      u.face.material = on ? M.faceSmoke : (u.inCase ? M.faceCase : M.face);
      u.grille.visible = !on;
      u.internals.visible = on;
      u.discRim.visible = on;
      // SONY & L/R decals render outside glass transmission (renderOrder 9+)!
      u.logo.renderOrder = on ? 9 : 0;
      u.mark.renderOrder = on ? 9 : 0;
      for (const t of u.tips) t.renderOrder = on ? 4 : 0;
    }
    const p = kase.parts;
    p.baseOuter.material = on ? M.caseShellGlass : M.caseShell; p.baseOuter.renderOrder = on ? 6 : 0;
    p.lidOuter.material = on ? M.lidShellGlass : M.caseShell; p.lidOuter.renderOrder = on ? 6 : 0;
    p.baseOuterBack.visible = on; p.lidOuterBack.visible = on;
    twin(p.baseOuter, M.caseShellGlassT, on); twin(p.lidOuter, M.lidShellGlassT, on);
    for (const k of ['lidInner', 'innerWall', 'deck', 'boss']) {
      p[k].material = on ? (k === 'boss' ? M.caseShellGlass : M.caseInnerGlass) : (k === 'boss' ? M.boss : (k === 'deck' ? M.caseInnerWell : M.caseInner));
      p[k].renderOrder = on ? 5 : 0;
      twin(p[k], k === 'boss' ? M.caseShellGlassT : M.caseInnerGlassT, on);
    }
    for (const wm of p.wellMeshes) { wm.material = on ? M.caseInnerGlass : M.caseInnerWell; wm.renderOrder = on ? 5 : 0; twin(wm, M.caseInnerGlassT, on); }
    for (const d of p.aoDecals) d.visible = !on;
    p.rim.material = on ? M.caseRimGlass : M.caseBaseRim;
    p.lidRim.material = on ? M.caseRimGlass : M.caseRim;
    p.hingeMesh.material = on ? M.caseRimGlass : M.hingeBody;
    p.internals.visible = on; p.lidInternals.visible = on;
  }

  function applyFinish(f) {
    const set = (c, a) => c.setRGB(a[0], a[1], a[2]);
    const isGlass = f.glass[0] > 0.5;
    set(M.shell.color, f.shell); set(M.face.color, f.face);
    if (isGlass) M.faceSmoke.color.setRGB(0.045, 0.150, 0.230); else set(M.faceSmoke.color, f.face);
    M.faceSmoke.opacity = isGlass ? 0.34 : 0.84;
    set(M.shellGlassBack.userData.uniforms.uGlassTint.value, f.shell);
    set(M.shellGlass.userData.uniforms.uGlassTint.value, f.shell.map((v) => v * 0.78));
    set(M.caseShellGlassBack.userData.uniforms.uGlassTint.value, f.caseShell);
    set(M.caseShellGlass.userData.uniforms.uGlassTint.value, f.caseShell.map((v) => v * 0.78));
    set(M.lidShellGlass.userData.uniforms.uGlassTint.value, f.caseShell.map((v) => v * 0.86));
    set(M.caseInnerGlass.userData.uniforms.uGlassTint.value, f.caseInner.map((v) => v * 0.70));
    // Tactile polymer micro-stipple roughness/normal + per-finish sheen/clearcoat tuning
    const specV = f.spec ? f.spec[0] : 0.34;
    const isBlack = !isGlass && f.shell[0] < 0.25 && f.shell[1] < 0.25 && f.shell[2] < 0.25;
    const sheenV = 0.0;
    const coatV = f.coat ? f.coat[0] : 0.05;
    const coatRV = f.coatR ? f.coatR[0] : 0.40;
    const normV = f.normalS ? f.normalS[0] : 0.42;
    for (const mat of [M.shell, M.shellCase, M.face, M.faceCase, M.caseShell, M.caseBaseRim, M.caseInner, M.caseInnerWell, M.hingeBody, M.boss, M.caseRim, M.button]) {
      if (!mat) continue;
      mat.roughness = 1.0;
      mat.specularIntensity = mat === M.face || mat === M.faceCase ? specV * 0.92 : specV;
      mat.sheen = sheenV;
      mat.sheenRoughness = 0.65;
      mat.clearcoat = mat === M.face || mat === M.faceCase ? coatV * 1.1 : coatV;
      mat.clearcoatRoughness = mat === M.face || mat === M.faceCase ? Math.max(0.04, coatRV - 0.02) : coatRV;
      mat.normalScale?.set(normV, normV);
      mat.envMapIntensity = isBlack ? 1.02 : (isGlass ? 1.02 : 0.90);
    }
    if (isBlack) {
      // Deep velvety matte black elastomer ear tips (roughness 0.72-0.80)
      if (M.tip) { M.tip.roughness = 1.52; M.tip.normalScale?.set(0.0, 0.0); M.tip.envMapIntensity = 0.95; }
      if (M.faceSmoke) M.faceSmoke.envMapIntensity = 0.85;
    } else if (M.tip) {
      M.tip.roughness = 1.0; M.tip.normalScale?.set(0.18, 0.18); M.tip.envMapIntensity = 1.0;
    }
    if (isGlass) {
      for (const gm of [M.shellGlass, M.shellGlassT, M.shellGlassBack, M.caseShellGlass, M.caseShellGlassT, M.lidShellGlass, M.lidShellGlassT, M.caseShellGlassBack, M.caseInnerGlass, M.caseInnerGlassT]) {
        if (!gm) continue;
        gm.roughness = gm === M.caseInnerGlass || gm === M.caseInnerGlassT ? 0.06 : 0.035;
        gm.metalness = 0.0;
        gm.specularIntensity = 0.92;
        gm.clearcoat = 1.0;
        gm.clearcoatRoughness = 0.04;
        gm.envMapIntensity = 1.12;
        gm.normalScale?.set(0.012, 0.012);
      }
    }
    if (f.sheenCol) {
      const sc = f.sheenCol;
      for (const mat of [M.shell, M.shellCase, M.face, M.faceCase, M.caseShell, M.caseInner]) if (mat && mat.sheenColor) mat.sheenColor.setRGB(sc[0], sc[1], sc[2]);
    }
    const sh = f.seatShade[0];
    M.shellCase.color.setRGB(f.shell[0] * sh, f.shell[1] * sh, f.shell[2] * sh);
    const fc = isGlass ? f.face.map((v) => v * 0.8) : f.shell.map((v) => v * sh * 0.92);
    M.faceCase.color.setRGB(fc[0], fc[1], fc[2]);
    set(M.hole.color, f.shell.map((v) => v * 0.45));
    set(M.grille.color, f.grille); set(M.grilleGlass.color, f.grille);
    set(M.tip.color, f.tip);
    M.tip.userData.uniforms.uEdgeA.value = f.tipEdge[0];
    set(M.print.color, f.print);
    set(M.caseShell.color, f.caseShell);
    set(M.caseInner.color, f.caseInner);
    set(M.caseInnerWell.color, f.caseInner);
    M.caseBaseRim.color.setRGB(...f.caseShell.map((v) => v * (0.55 + 0.45 * f.rimK[0])));
    M.caseRim.color.setRGB(...f.caseInner.map((v) => v * f.rimK[0]));
    M.boss.color.setRGB(f.caseInner[0] * 0.86, f.caseInner[1] * 0.86, f.caseInner[2] * 0.86);
    set(M.hingeBody.color, f.hinge || f.caseShell);
    set(M.usbBezel.color, f.usbBezel || [0.55, 0.56, 0.58]);
    set(M.led.color, f.ledOff || [0.02, 0.02, 0.025]);
    set(M.seamGroove.color, f.caseInner.map((v) => v * 0.25));
    set(M.pairingRing.color, f.caseShell.map((v) => v * 0.45));
    for (const m of [M.shell, M.shellCase]) m.userData.uniforms.uSeamK.value = f.seamK[0];
    const lum = Math.min(1, (f.shell[0] + f.shell[1] + f.shell[2]) / 3);
    set(M.nozzle.color, isGlass ? [0.06, 0.10, 0.14] : f.shell.map((v) => v * (0.35 + 0.5 * lum)));
    set(M.nozzleMouth.color, f.shell.map((v) => v * 0.30 + 0.13));
    set(M.tipTube.color, f.tip.map((v) => v * (0.45 + 0.4 * lum)));
    set(M.nozzleIn.color, f.tip.map((v) => v * 0.5));
    set(M.casePrint.color, f.casePrint);
    M.casePrint.opacity = isGlass ? 0.90 : 1.0;
    set(M.button.color, f.caseShell);
    set(M.int.color, f.intTint);
    setGlass(isGlass);
  }

  function finishCopy(name, from) {
    const src = from || FINISHES[name] || FINISHES.black;
    return Object.fromEntries(KEYS.map((k) => [k, src[k].slice()]));
  }

  const LID_OPEN = rad(CASE.lidOpenDeg);
  const pair = { R: 0, L: 0 };
  const _vUp = new THREE.Vector3(0, 1, 0);
  const _p0 = new THREE.Vector3(), _p1 = new THREE.Vector3(), _s0 = new THREE.Vector3(), _s1 = new THREE.Vector3();
  const _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion();
  const _m0 = new THREE.Matrix4(), _mRootInv = new THREE.Matrix4(), _mDrop = new THREE.Matrix4(), _mDropScale = new THREE.Matrix4();

  function applyPose(st, active) {
    if (!active) { budsRoot.visible = false; kase.root.visible = false; return; }
    const a = rad(st.angle);
    const hasProgress = st.caseProgress !== undefined && st.caseProgress !== null;
    if (!hasProgress) {
      kase.root.matrix.copy(CASE_REST_MAT);
      pivotR.position.copy(pivotRestR); pivotR.rotation.set(0, a, 0); pivotR.scale.set(1, 1, 1);
      pivotL.position.copy(pivotRestL); pivotL.rotation.set(0, -a, 0); pivotL.scale.set(1, 1, 1);
      kase.spin.rotation.y = a; kase.lid.rotation.x = -LID_OPEN * st.lid;
      for (const an of kase.anchors) { an.node.position.y = an.y - CASE.budSeat.drop * (1 - Math.min(1, st.lid * 1.6)) + (pair[an.side] || 0); an.node.visible = true; }
      budsRoot.visible = st.model === 'buds'; kase.root.visible = st.model === 'case'; return;
    }
    const p = clamp01(st.caseProgress);
    if (p <= 0.0005) {
      kase.root.visible = false; kase.root.matrix.copy(CASE_REST_MAT);
      pivotR.position.copy(pivotRestR); pivotR.rotation.set(0, a, 0); pivotR.scale.set(1, 1, 1);
      pivotL.position.copy(pivotRestL); pivotL.rotation.set(0, -a, 0); pivotL.scale.set(1, 1, 1);
      budsRoot.visible = true; return;
    }
    if (p >= 0.72) {
      const lidT = smooth(clamp01((1 - p) / 0.28));
      kase.root.matrix.copy(CASE_REST_MAT); kase.spin.rotation.y = a; kase.lid.rotation.x = -LID_OPEN * lidT;
      for (const an of kase.anchors) { an.node.position.y = an.y - CASE.budSeat.drop * (1 - Math.min(1, lidT * 1.6)) + (pair[an.side] || 0); an.node.visible = true; }
      kase.root.visible = true; budsRoot.visible = false; return;
    }
    const liftT = smooth(clamp01((0.72 - p) / 0.58));
    const dropT = smooth(clamp01((0.58 - p) / 0.44));
    kase.root.matrix.copy(CASE_REST_MAT); kase.spin.rotation.y = a; kase.lid.rotation.x = -LID_OPEN;
    for (const an of kase.anchors) { an.node.position.y = an.y + (pair[an.side] || 0); an.node.visible = false; }
    kase.root.updateMatrixWorld(true); budsRoot.updateWorldMatrix(true, false);
    _mRootInv.copy(budsRoot.matrixWorld).invert();
    const arcSin = Math.sin(Math.PI * liftT);
    for (const an of kase.anchors) {
      const isR = an.side === 'R', pivot = isR ? pivotR : pivotL, rest = isR ? pivotRestR : pivotRestL, inv = isR ? budInvR : budInvL;
      _m0.copy(an.bud.matrixWorld).multiply(inv).premultiply(_mRootInv).decompose(_p0, _q0, _s0);
      _p1.copy(rest); _q1.setFromAxisAngle(_vUp, isR ? a : -a); _s1.set(1, 1, 1);
      pivot.position.lerpVectors(_p0, _p1, liftT);
      pivot.position.y += arcSin * (isR ? 1.55 : 0.75);
      pivot.position.z += arcSin * (isR ? -0.45 : 0.95);
      pivot.quaternion.slerpQuaternions(_q0, _q1, liftT);
      pivot.scale.lerpVectors(_s0, _s1, liftT);
    }
    const sDrop = 1 - 0.35 * dropT;
    _mDropScale.makeScale(sDrop, sDrop, sDrop);
    _mDrop.makeTranslation(0, -5.2 * dropT, 0).multiply(CASE_REST_MAT).multiply(_mDropScale);
    kase.root.matrix.copy(_mDrop); kase.root.visible = dropT < 0.995; budsRoot.visible = true;
  }

  chunkCache = null;
  applyFinish(FINISHES.black);
  return {
    buds: { root: budsRoot, pivotL, pivotR, budL, budR },
    kase,
    handlesCaseProgress: true,
    precompileClosedBoth: true,
    FINISHES, KEYS, finishCopy, applyFinish, applyPose, LID_OPEN, ready, warm,
    M, BUD, CASE, BH, pair,
    dispose() {
      T.dispose();
      studioEnv.dispose();
      for (const g of ownGeos) g?.dispose?.();
      for (const m of Object.values(M)) m?.dispose?.();
    },
  };
}
