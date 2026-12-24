// SunPods hero: Sony WF-1000XM4 earbuds and charging case modelled in code (V2 5/5 parity).
//
// Zero external bitmap fetches (all procedural textures capped at 512px for mobile WebView).
// V2 5/5 upgrades:
// - Tactile recycled-paper matte grain (Sobel normal, roughness, fiber mottling) + multi-tone flecks
// - Triplanar bud shell/face shader w/ hairline seam, nozzle AO & mic-turret root AO ring
// - Anodized copper-bronze (Black) / champagne-gold (Silver) CNC mic turrets + concentric mesh
//   + fine woven upper acoustic slit mesh
// - Coarse Worley open-cell foam tips + recessed woven bore wax-guard
// - Semi-satin molded ABS cradle wells + 3 separated 24k gold charging pins w/ AO skirts
// - Convex parabolic lid dome, high USB-C extruded bezel + 12-pin tongue, zero pairing button
// - Vector AA SONY wordmarks & L/R orientation badges, AR Fresnel IR sensor glass
// - Preserves hero3d.js adapter contract & continuous 3D unpack/pack (handlesCaseProgress: true).
//
// Units: centimetres.

const TEX_CAP = Math.min(
  1024,
  typeof navigator !== 'undefined' && /Android|Mobile/i.test(navigator.userAgent) ? 512 : 512,
);

const FINISHES = {
  black: {
    shell: [0.014, 0.015, 0.017],
    face: [0.016, 0.017, 0.019],
    tip: [0.014, 0.0145, 0.0155],
    metal: [0.56, 0.30, 0.13],
    slitRim: [0.52, 0.28, 0.12],
    metalIn: [0.010, 0.010, 0.011],
    print: [0.58, 0.34, 0.15],
    caseShell: [0.014, 0.015, 0.017],
    caseInner: [0.008, 0.009, 0.010],
    casePrint: [0.58, 0.34, 0.15],
    usbBezel: [0.36, 0.36, 0.37],
    ledOff: [0.024, 0.025, 0.027],
    seam: [0.011, 0.012, 0.013],
    pinWell: [0.011, 0.012, 0.013],
    lift: [0, 0, 0],
    seatShade: [0.84, 0.84, 0.84],
    sparkle: [0.0, 0.0, 0.0],
    toneIdx: [0, 0, 0],
  },
  silver: {
    shell: [0.525, 0.497, 0.428],
    face: [0.545, 0.517, 0.448],
    tip: [0.655, 0.622, 0.550],
    metal: [0.60, 0.48, 0.22],
    slitRim: [0.56, 0.45, 0.20],
    metalIn: [0.022, 0.022, 0.020],
    print: [0.21, 0.155, 0.07],
    caseShell: [0.525, 0.497, 0.428],
    caseInner: [0.400, 0.386, 0.340],
    casePrint: [0.21, 0.155, 0.07],
    usbBezel: [0.64, 0.625, 0.59],
    ledOff: [0.46, 0.445, 0.416],
    seam: [0.320, 0.306, 0.278],
    pinWell: [0.275, 0.262, 0.236],
    lift: [0, 0, 0],
    seatShade: [0.92, 0.92, 0.92],
    sparkle: [0.06, 0.06, 0.06],
    toneIdx: [1, 1, 1],
  },
};

const KEYS = Object.keys(FINISHES.black);

const BH = 2.30;
const BUD0 = {
  Rd: 0.348,
  faceTilt: -0.14,
  disc: { sag: 0.012, proud: 0.004, groove: 0.007 },
  dome: { c: [0.04, -0.03, -0.22], a: [0.42, 0.45, 0.34], m: 2.6 },
  chin: { c: [0.08, -0.31, -0.34], a: [0.35, 0.27, 0.28], m: 2.4 },
  back: { c: [-0.02, 0.11, -0.39], a: [0.36, 0.34, 0.19], m: 2.4 },
  nozzle: { from: [0.24, -0.25, -0.47], dir: [0.24, 0.02, -1.0], len: 0.28, r0: 0.23, r1: 0.15 },
  blend: { chin: 0.10, back: 0.14, neck: 0.12, face: 0.03 },
  core: [0.18, -0.20, -0.38],
  tip: { at: 0.22, len: 0.31, r: 0.228, rBack: 0.042, rFront: 0.095, hole: 0.072, holeDepth: 0.06 },
  boss: { at: [0.30, -0.44, -0.04], dir: [0.06, -0.14, 1.0], r: 0.118, len: 0.175, ring: [0.60, 0.38], collar: 0.006 },
  slit: { th: 120, rad: 0.374, len: 0.115, w: 0.024, rim: 0.0035 },
  logo: { y0: 0.03, y1: 0.30, z: -0.16, h: 0.075 },
  inner: {
    contacts: [[0.02, -0.34], [0.09, -0.39], [0.16, -0.33]],
    contactD: 0.044,
    sensor: [-0.11, 0.09],
    sensorW: 0.145,
    sensorH: 0.105,
    mark: [-0.12, -0.18],
    markD: 0.11,
    dotL: [0.05, -0.30],
    dotD: 0.038,
  },
};

const CASE0 = {
  A: 3.00,
  B: 1.46,
  endR: 0.94,
  H: 3.56,
  yP: 2.06,
  taper: 0.065,
  bottom: { v: 0.64, hx: 0.56, hz: 0.48, dish: 0.02 },
  top: { v: 0.78, hx: 0.72, hz: 0.62, dome: 0.14 },
  lidGrow: 0.024,
  wall: 0.10,
  gap: 0.008,
  deck: 0.56,
  // Front exterior only: slim recessed LED bar centred cleanly on the flat front face below the lid split / thumb scoop
  led: { w: 0.34, h: 0.042, y: 1.820 },
  notch: { w: 0.68, h: 0.040, y: 2.030 },
  hinge: { w: 0.92, h: 0.24, depth: 0.12 },
  usb: { w: 0.90, h: 0.32, y: 1.30 },
  logo: { w: 1.32, z: -0.30 },
  lidOpenDeg: 100,
  budSeat: {
    pos: [1.05, 2.41, 0],
    x: [0.86, 0.24, -0.45],
    y: [-0.42, -0.14, -0.90],
    tilt: [-25, 10, -20],
    drop: 0.16,
    scale: 0.88,
  },
  well: { rx: 0.80, rz: 0.66, depth: 0.90 },
};

const HERO0 = {
  posR: [-1.78, 0.50, -0.40],
  posL: [1.78, -0.50, 0.45],
  rot: [6, -24, -4],
  s: 0.9,
  dy: 0.13,
  caseDy: 0.21,
  caseS: 1.0,
};

function mergeDefault(a, b) {
  if (!b) return a;
  const o = Array.isArray(a) ? a.slice() : { ...a };
  for (const [k, v] of Object.entries(b)) {
    o[k] = v && typeof v === 'object' && !Array.isArray(v) && a[k] ? mergeDefault(a[k], v) : v;
  }
  return o;
}

function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function smoothstep(e0, e1, x) { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); }

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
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

function periodicValueNoise(u, v, px, py, seed) {
  const fx = u * px, fy = v * py;
  const ix = Math.floor(fx), iy = Math.floor(fy);
  const tx = fx - ix, ty = fy - iy;
  const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
  const hx0 = ((ix % px) + px) % px, hx1 = (((ix + 1) % px) + px) % px;
  const hy0 = ((iy % py) + py) % py, hy1 = (((iy + 1) % py) + py) % py;
  const a00 = periodicHash2D(hx0, hy0, 65521, seed);
  const a10 = periodicHash2D(hx1, hy0, 65521, seed);
  const a01 = periodicHash2D(hx0, hy1, 65521, seed);
  const a11 = periodicHash2D(hx1, hy1, 65521, seed);
  return (a00 + (a10 - a00) * sx) + ((a01 + (a11 - a01) * sx) - (a00 + (a10 - a00) * sx)) * sy;
}

function buildSobelNormalData(hf, w, h, strength = 2.0, wrap = true) {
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

// Authentic Sony Clarendon wordmark: official four-glyph vector outline (the exact geometry
// Sony publishes for its brand mark - O, S, N, Y in that order; spans x 0.98..500.98,
// y 0.55..88.58). Filled through Path2D so the heavy slab serifs on S, O, N, Y stay
// razor-crisp with clean anti-aliasing at any canvas size and zero external fetches.
const SONY_LOGO_PATHS = [
  'M179.106,88.578 C160.994,88.578 144.183,83.144 132.96,73.074 C124.479,65.464 120.405,55.124 120.405,44.486 C120.405,33.973 124.655,23.565 132.96,15.996 C143.377,6.498 161.782,0.549 179.106,0.549 C198.278,0.549 213.624,5.378 225.355,16.021 C233.702,23.597 237.739,33.959 237.739,44.486 C237.739,54.691 233.454,65.558 225.355,73.074 C214.433,83.21 197.268,88.578 179.106,88.578 L179.106,76.966 C188.722,76.966 197.638,73.646 203.864,67.453 C210.051,61.298 212.933,53.73 212.933,44.486 C212.933,35.625 209.823,27.346 203.864,21.473 C197.719,15.418 188.591,12.013 179.106,12.013 C169.595,12.013 160.456,15.385 154.309,21.473 C148.383,27.342 145.267,35.65 145.267,44.486 C145.267,53.292 148.415,61.589 154.309,67.453 C160.46,73.574 169.566,76.966 179.106,76.966 L179.106,88.578',
  'M46.724,0.591 C37.036,0.591 26.026,2.404 16.677,6.58 C8.046,10.433 0.979,16.66 0.979,26.986 C0.974,36.285 6.885,41.73 6.724,41.582 C9.239,43.896 13.286,47.837 23.866,50.154 C28.596,51.187 38.706,52.773 48.776,53.829 C58.767,54.882 68.605,55.882 72.608,56.898 C75.791,57.708 81.142,58.812 81.142,64.808 C81.142,70.783 75.509,72.607 74.529,72.999 C73.55,73.39 66.792,76.488 54.647,76.488 C45.679,76.488 34.899,73.79 30.968,72.386 C26.44,70.773 21.687,68.64 17.255,63.228 C16.152,61.882 14.414,58.193 14.414,54.537 L3.419,54.537 L3.419,85.341 L15.64,85.341 C15.64,85.341 15.64,81.962 15.64,81.177 C15.64,80.704 16.23,78.753 18.282,79.683 C20.835,80.843 28.326,83.826 36.159,85.462 C42.582,86.802 46.724,87.765 54.708,87.765 C67.735,87.765 74.735,85.646 79.573,84.263 C84.132,82.96 89.762,80.615 94.34,76.966 C96.815,74.994 102.249,69.935 102.249,60.755 C102.249,51.947 97.522,46.478 95.858,44.814 C93.593,42.548 90.823,40.787 87.938,39.433 C85.427,38.252 81.46,36.832 78.216,36.037 C71.917,34.49 57.677,32.584 50.864,31.872 C43.725,31.125 31.335,30.098 26.388,28.566 C24.887,28.101 21.833,26.644 21.833,23.097 C21.833,20.571 23.229,18.43 25.993,16.699 C30.38,13.952 39.241,12.24 48.481,12.24 C59.401,12.202 68.651,14.7 74.535,17.328 C76.538,18.221 78.876,19.507 80.737,21.025 C82.833,22.736 85.784,26.289 86.846,31.248 L96.716,31.248 L96.716,4.435 L85.696,4.435 L85.696,7.549 C85.696,8.558 84.658,9.865 82.695,8.782 C77.762,6.198 63.816,0.615 46.724,0.591',
  'M288.223,5.464 L341.98,53.976 L341.43,21.314 C341.373,17.03 340.584,15.242 335.953,15.242 C329.762,15.242 325.844,15.242 325.844,15.242 L325.844,5.472 L371.811,5.472 L371.811,15.242 C371.811,15.242 368.141,15.242 361.947,15.242 C357.225,15.242 356.928,16.755 356.867,21.314 L357.701,83.728 L341.959,83.728 L280.047,28.467 L280.057,67.683 C280.113,71.949 280.311,73.954 284.703,73.954 C290.889,73.954 295.744,73.954 295.744,73.954 L295.744,83.724 L250.602,83.724 L250.602,73.954 C250.602,73.954 254.967,73.954 261.154,73.954 C265.096,73.954 264.939,70.197 264.939,67.462 L264.939,21.684 C264.939,18.73 264.523,15.248 258.336,15.248 L249.775,15.248 L249.775,5.464 L288.223,5.464',
  'M424.332,73.937 C424.762,73.937 426.68,73.88 427.051,73.767 C428.113,73.437 428.834,72.679 429.168,71.89 C429.309,71.56 429.379,70.091 429.379,69.777 C429.379,69.777 429.385,54.849 429.385,54.333 C429.385,53.962 429.357,53.8 428.729,52.976 C428.035,52.07 400.572,20.947 399.314,19.578 C397.754,17.874 395.014,15.244 390.846,15.244 C387.533,15.244 381.297,15.244 381.297,15.244 L381.297,5.468 L435.197,5.468 L435.197,15.23 C435.197,15.23 429.953,15.23 428.699,15.23 C427.199,15.23 426.201,16.656 427.482,18.24 C427.482,18.24 445.619,39.934 445.791,40.164 C445.961,40.392 446.105,40.449 446.334,40.235 C446.561,40.02 464.924,18.441 465.068,18.269 C465.941,17.224 465.354,15.244 463.469,15.244 C462.211,15.244 456.799,15.244 456.799,15.244 L456.799,5.468 L500.979,5.468 L500.979,15.244 C500.979,15.244 494.422,15.244 491.109,15.244 C487.527,15.244 486.07,15.904 483.377,18.951 C482.145,20.344 454.389,52.027 453.633,52.886 C453.236,53.335 453.273,53.962 453.273,54.333 C453.273,54.929 453.273,68.341 453.273,69.771 C453.273,70.083 453.344,71.552 453.484,71.882 C453.816,72.675 454.539,73.431 455.602,73.759 C455.973,73.874 457.865,73.931 458.295,73.931 C460.234,73.931 468.391,73.931 468.391,73.931 L468.391,83.704 L414.766,83.704 L414.766,73.931 L424.332,73.937',
];
const SONY_LOGO_BOX = { x0: 0.979, y0: 0.549, w: 500.0, h: 88.029 };
let sonyLogoPath2D = null;
function drawSonyGlyphs(ctx, w, h) {
  if (typeof Path2D === 'undefined') return;
  if (!sonyLogoPath2D) sonyLogoPath2D = SONY_LOGO_PATHS.map((d) => new Path2D(d));
  const box = SONY_LOGO_BOX;
  const s = Math.min((w * 0.95) / box.w, (h * 0.70) / box.h);
  ctx.save();
  ctx.translate((w - box.w * s) * 0.5 - box.x0 * s, (h - box.h * s) * 0.5 - box.y0 * s);
  ctx.scale(s, s);
  for (const p of sonyLogoPath2D) ctx.fill(p);
  ctx.restore();
}

function createXm4Textures(THREE) {
  const all = [];
  const keep = (t) => { all.push(t); return t; };

  // 1. Sony pure-white Clarendon wordmark at 1024x256 -> crisp slab-serif AA, zero external PNG
  let sonyTex;
  if (typeof document !== 'undefined') {
    const cv = document.createElement('canvas');
    cv.width = 1024; cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 1024, 256);
    ctx.fillStyle = '#ffffff';
    drawSonyGlyphs(ctx, 1024, 256);
    sonyTex = new THREE.CanvasTexture(cv);
    sonyTex.colorSpace = THREE.SRGBColorSpace;
    sonyTex.wrapS = sonyTex.wrapT = THREE.ClampToEdgeWrapping;
    sonyTex.anisotropy = 8;
    sonyTex.needsUpdate = true;
  } else {
    sonyTex = makeTex(THREE, 1, 1, (d) => { d[0] = d[1] = d[2] = d[3] = 255; }, true, THREE.ClampToEdgeWrapping, 4);
  }
  keep(sonyTex);

  // 2. Crisp vector L/R orientation badges (alpha circular discs, pure path geometry)
  const makeBadge = (letter, bg, fg) => {
    if (typeof document === 'undefined') {
      return keep(makeTex(THREE, 1, 1, (d) => { d[0] = 200; d[1] = 200; d[2] = 200; d[3] = 255; }, true, THREE.ClampToEdgeWrapping, 4));
    }
    const sz = 256;
    const cv = document.createElement('canvas');
    cv.width = cv.height = sz;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, sz, sz);
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(sz * 0.5, sz * 0.5, sz * 0.46, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = fg;
    ctx.lineWidth = sz * 0.088;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';
    const top = sz * 0.22, bot = sz * 0.78, cx = sz * 0.5, h = bot - top, lw = sz * 0.088;
    if (letter === 'L') {
      ctx.beginPath();
      ctx.moveTo(cx - sz * 0.11, top);
      ctx.lineTo(cx - sz * 0.11, bot - lw * 0.42);
      ctx.lineTo(cx + sz * 0.145, bot - lw * 0.42);
      ctx.stroke();
    } else {
      const lx = cx - sz * 0.125;
      const bMid = top + h * 0.275, bBot = top + h * 0.525, bR = (bBot - top - lw * 0.84) * 0.5;
      ctx.beginPath(); ctx.moveTo(lx, top); ctx.lineTo(lx, bot); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(lx - lw * 0.35, top + lw * 0.44);
      ctx.lineTo(cx + sz * 0.065, top + lw * 0.44);
      ctx.arc(cx + sz * 0.065, bMid, bR, -Math.PI * 0.5, Math.PI * 0.5, false);
      ctx.lineTo(lx - lw * 0.35, bBot - lw * 0.40);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + sz * 0.02, bBot - lw * 0.55);
      ctx.lineTo(cx + sz * 0.175, bot);
      ctx.stroke();
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return keep(t);
  };
  const badgeL = makeBadge('L', '#6e7072', '#ecece8');
  const badgeR = makeBadge('R', '#9e3b2e', '#f0e8e4');

  // 3. XM4 tactile micro-stipple recycled-polymer maps (VDI 24, TEX_CAP = 512)
  //    Sobel normalMap + bump height + contrasting roughness [0.38..0.62]
  const gSize = TEX_CAP;
  const gH = new Float32Array(gSize * gSize);
  const gBump = new Uint8Array(gSize * gSize * 4);
  const gRough = new Uint8Array(gSize * gSize * 4);
  for (let y = 0; y < gSize; y++) {
    const v = y / gSize;
    for (let x = 0; x < gSize; x++) {
      const u = x / gSize;
      const micro = periodicHash2D(x, y, gSize, 17);
      const grain2 = periodicValueNoise(u, v, 384, 384, 31);
      const pebble = periodicValueNoise(u, v, 160, 160, 47);
      const fiberA = periodicValueNoise(u, v, 192, 64, 67);
      const fiberB = periodicValueNoise(u, v, 64, 192, 83);
      const soft = periodicValueNoise(u, v, 48, 48, 97);
      const h = 0.34 * micro + 0.30 * grain2 + 0.18 * pebble + 0.06 * fiberA + 0.06 * fiberB + 0.06 * soft;
      gH[y * gSize + x] = h;
      const i = (y * gSize + x) * 4;
      const bb = Math.round(clamp01(0.22 + h * 0.56) * 255);
      gBump[i] = gBump[i + 1] = gBump[i + 2] = bb; gBump[i + 3] = 255;
      const rt = Math.max(0, Math.min(1, (h - 0.24) / 0.52));
      const rVal = Math.max(0.36, Math.min(0.44, 0.36 + rt * 0.08 + (micro - 0.5) * 0.015));
      const rb = Math.round(clamp01(rVal) * 255);
      gRough[i] = gRough[i + 1] = gRough[i + 2] = rb; gRough[i + 3] = 255;
    }
  }
  const grainHeightTex = keep(makeTex(THREE, gSize, gSize, (d) => d.set(gBump), false, THREE.RepeatWrapping, 4));
  const grainNormData = buildSobelNormalData(gH, gSize, gSize, 3.40 * (gSize / 1024), true);
  const grainNormal = keep(makeTex(THREE, gSize, gSize, (d) => d.set(grainNormData), false, THREE.RepeatWrapping, 4));
  const grainRough = keep(makeTex(THREE, gSize, gSize, (d) => d.set(gRough), false, THREE.RepeatWrapping, 4));
  grainNormal.repeat.set(6.5, 6.5);
  grainRough.repeat.set(6.5, 6.5);

  // 4. Multi-tone recycled paper/polymer speckle albedo maps (Black & Silver)
  const buildSpeckle = (baseRgb, strength, count, seed, palette) => {
    const s = TEX_CAP;
    const data = new Uint8Array(s * s * 4);
    for (let i = 0; i < s * s * 4; i += 4) {
      data[i] = baseRgb[0]; data[i + 1] = baseRgb[1]; data[i + 2] = baseRgb[2]; data[i + 3] = 255;
    }
    const sc = s / 1024;
    const cnt = Math.max(1, Math.round(count * sc * sc));
    for (let k = 0; k < cnt; k++) {
      const cx = periodicHash2D(k, 13, 65521, seed) * s;
      const cy = periodicHash2D(k, 29, 65521, seed + 3) * s;
      const pick = periodicHash2D(k, 47, 65521, seed + 7);
      const rad = Math.max(0.55, (0.65 + Math.pow(periodicHash2D(k, 73, 65521, seed + 11), 1.55) * 1.35) * Math.sqrt(sc));
      let tone = palette[0], acc = 0;
      for (const e of palette) { acc += e.w; if (pick <= acc) { tone = e; break; } }
      const ang = periodicHash2D(k, 97, 65521, seed + 17) * Math.PI;
      const str = 1.0 + periodicHash2D(k, 113, 65521, seed + 23) * 0.6;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const bd = Math.ceil(rad * str) + 1;
      for (let dy = -bd; dy <= bd; dy++) {
        for (let dx = -bd; dx <= bd; dx++) {
          const d = Math.hypot(dx * ca + dy * sa, (-dx * sa + dy * ca) * str) / rad;
          if (d >= 1) continue;
          const a = (1 - d * d) * tone.alpha * strength;
          const px = ((Math.floor(cx) + dx) % s + s) % s;
          const py = ((Math.floor(cy) + dy) % s + s) % s;
          const idx = (py * s + px) * 4;
          data[idx] = Math.round(data[idx] * (1 - a) + tone.rgb[0] * a);
          data[idx + 1] = Math.round(data[idx + 1] * (1 - a) + tone.rgb[1] * a);
          data[idx + 2] = Math.round(data[idx + 2] * (1 - a) + tone.rgb[2] * a);
        }
      }
    }
    return keep(makeTex(THREE, s, s, (d) => d.set(data), true, THREE.RepeatWrapping, 4));
  };
  const speckleBlack = buildSpeckle([255, 255, 255], 0.52, 3200, 43, [
    { w: 0.50, rgb: [172, 172, 174], alpha: 0.78 },
    { w: 0.32, rgb: [255, 255, 255], alpha: 0.68 },
    { w: 0.18, rgb: [255, 245, 232], alpha: 0.64 },
  ]);
  const speckleSilver = buildSpeckle([238, 236, 232], 1.0, 3800, 19, [
    { w: 0.42, rgb: [162, 152, 136], alpha: 0.72 },
    { w: 0.22, rgb: [128, 123, 117], alpha: 0.50 },
    { w: 0.36, rgb: [255, 252, 246], alpha: 0.88 },
  ]);

  // 5. Smooth semi-satin ABS mold-polish roughness map for interior cradle & lid pockets
  const innerAbsRough = keep(makeTex(THREE, 256, 256, (d, w, h) => {
    for (let y = 0; y < h; y++) {
      const v = y / h;
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const n = 0.34 * periodicValueNoise(u, v, 10, 10, 211)
          + 0.30 * periodicValueNoise(u, v, 32, 32, 223)
          + 0.22 * periodicValueNoise(u, v, 96, 96, 239)
          + 0.14 * periodicHash2D(x, y, w, 251);
        const rb = Math.round((0.83 + n * 0.16) * 255);
        const i = (y * w + x) * 4;
        d[i] = d[i + 1] = d[i + 2] = rb; d[i + 3] = 255;
      }
    }
  }, false, THREE.RepeatWrapping, 4));
  innerAbsRough.repeat.set(2, 2);

  // 6. Coarse Worley open-cell memory foam textures (grid 18 + 38, EP-NI1000 pores!)
  const fS = TEX_CAP;
  const fH = new Float32Array(fS * fS);
  const fMap = new Uint8Array(fS * fS * 4);
  const fRough = new Uint8Array(fS * fS * 4);
  const rng = mulberry32(0x504e5934);
  const mkG = (g, p0, p1) => {
    const px = new Float32Array(g * g), py = new Float32Array(g * g), pr = new Float32Array(g * g), pw = new Float32Array(g * g);
    for (let i = 0; i < g * g; i++) {
      px[i] = 0.12 + rng() * 0.76; py[i] = 0.12 + rng() * 0.76;
      pr[i] = p0 + rng() * (p1 - p0); pw[i] = rng() > 0.25 ? 0.65 + rng() * 0.35 : 0.25;
    }
    return { g, px, py, pr, pw };
  };
  const fg1 = mkG(18, 0.24, 0.44), fg2 = mkG(38, 0.20, 0.38);
  const worley = (u, v, G) => {
    const gx = u * G.g, gy = v * G.g, cx = Math.floor(gx), cy = Math.floor(gy);
    let d1 = 2, d2 = 2, rad = 0.32, wt = 1;
    for (let oy = -1; oy <= 1; oy++) {
      const ny = (cy + oy + G.g) % G.g;
      for (let ox = -1; ox <= 1; ox++) {
        const nx = (cx + ox + G.g) % G.g;
        const ci = ny * G.g + nx;
        const d = Math.hypot(gx - (cx + ox + G.px[ci]), gy - (cy + oy + G.py[ci]));
        if (d < d1) { d2 = d1; d1 = d; rad = G.pr[ci]; wt = G.pw[ci]; }
        else if (d < d2) d2 = d;
      }
    }
    return { d1, edge: d2 - d1, rad, wt };
  };
  for (let py = 0; py < fS; py++) {
    const v = py / fS;
    for (let px = 0; px < fS; px++) {
      const u = px / fS;
      const w1 = worley(u, v, fg1), w2 = worley(u, v, fg2);
      const p1 = (1 - smoothstep(0.05, w1.rad, w1.d1)) * w1.wt;
      const p2 = (1 - smoothstep(0.04, w2.rad, w2.d1)) * w2.wt;
      const wall = 1 - smoothstep(0, 0.14, w1.edge);
      const fbm = 0.5 * periodicValueNoise(u, v, 32, 32, 101) + 0.3 * periodicValueNoise(u, v, 64, 64, 202) + 0.2 * periodicValueNoise(u, v, 128, 128, 303);
      const fuzz = periodicHash2D(px, py, fS, 404);
      const h = clamp01(0.74 + (fbm - 0.5) * 0.14 + (fuzz - 0.5) * 0.10 + wall * 0.06 - p1 * 0.33 - p2 * 0.16);
      fH[py * fS + px] = h;
      const m = Math.round(Math.max(0.54, clamp01(0.99 - p1 * 0.34 - p2 * 0.14 + (fuzz - 0.5) * 0.035)) * 255);
      const r = Math.round(clamp01(Math.max(0.72, Math.min(0.95, 0.95 - p1 * 0.17 - p2 * 0.085 - wall * 0.035 + (fuzz - 0.5) * 0.04))) * 255);
      const i = (py * fS + px) * 4;
      fMap[i] = fMap[i + 1] = fMap[i + 2] = m; fMap[i + 3] = 255;
      fRough[i] = fRough[i + 1] = fRough[i + 2] = r; fRough[i + 3] = 255;
    }
  }
  const fNormData = buildSobelNormalData(fH, fS, fS, 2.95 * (fS / 1024), true);
  const foamMap = keep(makeTex(THREE, fS, fS, (d) => d.set(fMap), true, THREE.RepeatWrapping, 4));
  const foamNorm = keep(makeTex(THREE, fS, fS, (d) => d.set(fNormData), false, THREE.RepeatWrapping, 4));
  const foamRough = keep(makeTex(THREE, fS, fS, (d) => d.set(fRough), false, THREE.RepeatWrapping, 4));
  for (const t of [foamMap, foamNorm, foamRough]) t.repeat.set(4.5, 2.8);

  // 7. Concentric CNC mic turret acoustic mesh + radial lathe-brushed turret flange normals
  const mS = 512;
  const mH = new Float32Array(mS * mS);
  const mMap = new Uint8Array(mS * mS * 4);
  const mRough = new Uint8Array(mS * mS * 4);
  for (let py = 0; py < mS; py++) {
    const ny = (py + 0.5) * (2 / mS) - 1;
    for (let px = 0; px < mS; px++) {
      const nx = (px + 0.5) * (2 / mS) - 1;
      const rad = Math.hypot(nx, ny), ang = Math.atan2(ny, nx);
      const cw = Math.cos(rad * 16 * Math.PI * 2) * 0.5 + 0.5;
      const groove = smoothstep(0.22, 0.82, cw);
      const ri = Math.floor(rad * 16);
      const sw = Math.cos((ang + ri * 0.17) * Math.max(18, Math.round(ri * 5.5))) * 0.5 + 0.5;
      const rib = Math.max(groove, smoothstep(0.60, 0.94, sw) * 0.68);
      const ao = smoothstep(0, 0.10, rad) * (1 - 0.2 * smoothstep(0.89, 1, rad));
      const lum = clamp01((0.068 + rib * 0.52) * (0.72 + 0.28 * ao));
      mH[py * mS + px] = clamp01(0.12 + rib * 0.80);
      const i = (py * mS + px) * 4;
      const cb = Math.round(lum * 255);
      mMap[i] = mMap[i + 1] = cb; mMap[i + 2] = Math.min(255, Math.round(cb * 1.03)); mMap[i + 3] = 255;
      const rb = Math.round(clamp01(0.84 - rib * 0.60) * 255);
      mRough[i] = mRough[i + 1] = mRough[i + 2] = rb; mRough[i + 3] = 255;
    }
  }
  const mNormData = buildSobelNormalData(mH, mS, mS, 2.0, false);
  const turretMeshMap = keep(makeTex(THREE, mS, mS, (d) => d.set(mMap), true, THREE.ClampToEdgeWrapping, 4));
  const turretMeshNorm = keep(makeTex(THREE, mS, mS, (d) => d.set(mNormData), false, THREE.ClampToEdgeWrapping, 4));
  const turretMeshRough = keep(makeTex(THREE, mS, mS, (d) => d.set(mRough), false, THREE.ClampToEdgeWrapping, 4));

  // Slit acoustic woven mesh
  const slW = 256, slH = 128;
  const slHf = new Float32Array(slW * slH);
  const slMap = new Uint8Array(slW * slH * 4);
  for (let py = 0; py < slH; py++) {
    const v = py / slH;
    for (let px = 0; px < slW; px++) {
      const u = px / slW;
      const cell = Math.max(smoothstep(0.35, 0.9, Math.abs(Math.sin(u * Math.PI * 52))), smoothstep(0.35, 0.9, Math.abs(Math.sin(v * Math.PI * 18))));
      slHf[py * slW + px] = 0.15 + cell * 0.72;
      const cb = Math.round((0.04 + cell * 0.18) * 255);
      const i = (py * slW + px) * 4;
      slMap[i] = slMap[i + 1] = slMap[i + 2] = cb; slMap[i + 3] = 255;
    }
  }
  const slNormData = buildSobelNormalData(slHf, slW, slH, 1.8, true);
  const slitMap = keep(makeTex(THREE, slW, slH, (d) => d.set(slMap), true, THREE.RepeatWrapping, 4));
  const slitNorm = keep(makeTex(THREE, slW, slH, (d) => d.set(slNormData), false, THREE.RepeatWrapping, 4));

  // Radial brushed metal normal for CNC turret flange / center cap
  const radS = 256;
  const radH = new Float32Array(radS * radS);
  for (let py = 0; py < radS; py++) {
    const ny = (py / radS) * 2 - 1;
    for (let px = 0; px < radS; px++) {
      const nx = (px / radS) * 2 - 1;
      radH[py * radS + px] = clamp01(0.5 + Math.sin(Math.hypot(nx, ny) * 140) * 0.22 + (periodicHash2D(px, py, radS, 616) - 0.5) * 0.12);
    }
  }
  const radNormData = buildSobelNormalData(radH, radS, radS, 0.55, false);
  const radialBrushNorm = keep(makeTex(THREE, radS, radS, (d) => d.set(radNormData), false, THREE.ClampToEdgeWrapping, 4));
  const radialBrushRough = keep(makeTex(THREE, radS, radS, (d) => {
    for (let py = 0; py < radS; py++) {
      for (let px = 0; px < radS; px++) {
        const h = radH[py * radS + px];
        const rb = Math.round(clamp01(0.18 + (1.0 - h) * 0.08) * 255);
        const i = (py * radS + px) * 4;
        d[i] = d[i + 1] = d[i + 2] = rb; d[i + 3] = 255;
      }
    }
  }, false, THREE.ClampToEdgeWrapping, 4));

  // Directional brushed USB-C bezel + 12-pin tongue albedo
  const ubW = 512, ubH = 256;
  const ubHgt = new Float32Array(ubW * ubH);
  const ubRough = new Uint8Array(ubW * ubH * 4);
  for (let y = 0; y < ubH; y++) {
    const v = y / ubH;
    for (let x = 0; x < ubW; x++) {
      const s = 0.44 * periodicHash2D(y, 0, ubH, 151) + 0.34 * periodicValueNoise(v, x / ubW, 128, 5, 156) + 0.22 * periodicValueNoise(v, x / ubW, 64, 3, 164);
      ubHgt[y * ubW + x] = s;
      const rb = Math.round((0.48 + (1 - s) * 0.10) * 255);
      const i = (y * ubW + x) * 4;
      ubRough[i] = ubRough[i + 1] = ubRough[i + 2] = rb; ubRough[i + 3] = 255;
    }
  }
  const ubNormData = buildSobelNormalData(ubHgt, ubW, ubH, 1.6, true);
  const usbBrushNorm = keep(makeTex(THREE, ubW, ubH, (d) => d.set(ubNormData), false, THREE.RepeatWrapping, 4));
  const usbBrushRough = keep(makeTex(THREE, ubW, ubH, (d) => d.set(ubRough), false, THREE.RepeatWrapping, 4));
  const usbTongueTex = keep(makeTex(THREE, 256, 64, (d, w, h) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        let r = 42, g = 42, b = 45;
        if (((y >= 4 && y <= 20) || (y >= h - 21 && y <= h - 5)) && x >= 22 && x <= w - 22) {
          const frac = (((x - 22) / (w - 44)) * 12) % 1;
          if (frac > 0.25 && frac < 0.75) { r = 178; g = 140; b = 78; }
          else { r = 22; g = 22; b = 25; }
        }
        d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
      }
    }
  }, true, THREE.ClampToEdgeWrapping, 4));

  // Woven bore wax-guard mesh (256px, 20-thread dark charcoal cross-hatch)
  let waxTex;
  if (typeof document !== 'undefined') {
    const sz = 256;
    const cv = document.createElement('canvas');
    cv.width = cv.height = sz;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#0b0c0f'; ctx.fillRect(0, 0, sz, sz);
    const step = sz / 20;
    for (let i = 0; i <= 20; i++) {
      const p = i * step;
      const gV = ctx.createLinearGradient(p - step * 0.28, 0, p + step * 0.28, 0);
      gV.addColorStop(0, 'rgba(10,11,14,0.98)'); gV.addColorStop(0.5, 'rgba(98,102,112,0.98)'); gV.addColorStop(1, 'rgba(10,11,14,0.98)');
      ctx.strokeStyle = gV; ctx.lineWidth = step * 0.44;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, sz); ctx.stroke();
      const gH = ctx.createLinearGradient(0, p - step * 0.28, 0, p + step * 0.28);
      gH.addColorStop(0, 'rgba(10,11,14,0.98)'); gH.addColorStop(0.5, 'rgba(84,88,98,0.96)'); gH.addColorStop(1, 'rgba(10,11,14,0.98)');
      ctx.strokeStyle = gH;
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(sz, p); ctx.stroke();
    }
    const vg = ctx.createRadialGradient(sz * 0.5, sz * 0.5, sz * 0.26, sz * 0.5, sz * 0.5, sz * 0.5);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(0.74, 'rgba(0,0,0,0.24)'); vg.addColorStop(1, 'rgba(0,0,0,0.78)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, sz, sz);
    waxTex = new THREE.CanvasTexture(cv);
    waxTex.colorSpace = THREE.SRGBColorSpace; waxTex.anisotropy = 4; waxTex.needsUpdate = true;
  } else {
    waxTex = makeTex(THREE, 1, 1, (d) => { d[0] = 28; d[1] = 28; d[2] = 32; d[3] = 255; }, true, THREE.ClampToEdgeWrapping, 4);
  }
  keep(waxTex);

  // Soft radial contact AO disc for charging pins
  const pinAoTex = keep(makeTex(THREE, 64, 64, (d, w, h) => {
    for (let y = 0; y < h; y++) {
      const ny = (y / (h - 1)) * 2 - 1;
      for (let x = 0; x < w; x++) {
        const nx = (x / (w - 1)) * 2 - 1;
        const t = clamp01(1 - Math.hypot(nx, ny));
        const i = (y * w + x) * 4;
        d[i] = d[i + 1] = d[i + 2] = 0;
        d[i + 3] = Math.round(0.62 * t * t * (3 - 2 * t) * 255);
      }
    }
  }, false, THREE.ClampToEdgeWrapping, 4));

  return {
    sonyTex, badgeL, badgeR, grainHeightTex, grainNormal, grainRough,
    speckleBlack, speckleSilver, innerAbsRough,
    foamMap, foamNorm, foamRough,
    turretMeshMap, turretMeshNorm, turretMeshRough,
    slitMap, slitNorm, radialBrushNorm, radialBrushRough,
    usbBrushNorm, usbBrushRough, usbTongueTex, waxTex, pinAoTex,
    dispose() { for (const t of all) t?.dispose?.(); },
  };
}

export function createWF1000XM4(ctx) {
  const { THREE, patched, lin, makeFinishCopy } = ctx;
  const smooth = ctx.smooth || ((t) => t * t * (3 - 2 * t));
  const merge = ctx.merge || mergeDefault;
  const BUD = ctx.DEBUG && ctx.overrides ? merge(BUD0, ctx.overrides.BUD) : BUD0;
  const CASE = ctx.DEBUG && ctx.overrides ? merge(CASE0, ctx.overrides.CASE) : CASE0;
  const HERO = merge(HERO0, ctx.DEBUG && ctx.overrides ? ctx.overrides.HERO : null);
  const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  const rad = (d) => (d * Math.PI) / 180;

  // Spatial grid accelerator for fast raycast projections during setup.
  let chunkCache = new WeakMap();
  function chunksOf(target) {
    if (!chunkCache) return null;
    const geo = target.geometry;
    const pos = geo && geo.attributes.position;
    if (!pos || Array.isArray(target.material)) return null;
    const cached = chunkCache.get(target);
    if (cached && cached.geo === geo && cached.version === pos.version) return cached.meshes;
    const idx = geo.index;
    const nTri = Math.floor((idx ? idx.count : pos.count) / 3);
    const vi = (t, k) => (idx ? idx.getX(t * 3 + k) : t * 3 + k);
    const bb = new THREE.Box3().setFromBufferAttribute(pos);
    const size = bb.getSize(new THREE.Vector3());
    const G = 8;
    const cell = (v, lo, s) => Math.min(G - 1, Math.max(0, Math.floor(((v - lo) / (s || 1)) * G)));
    const bins = new Map();
    for (let t = 0; t < nTri; t++) {
      let cx = 0, cy = 0, cz = 0;
      for (let k = 0; k < 3; k++) {
        const v = vi(t, k);
        cx += pos.getX(v); cy += pos.getY(v); cz += pos.getZ(v);
      }
      const key = cell(cx / 3, bb.min.x, size.x) + G * (cell(cy / 3, bb.min.y, size.y) + G * cell(cz / 3, bb.min.z, size.z));
      let b = bins.get(key);
      if (!b) bins.set(key, (b = []));
      b.push(t);
    }
    const meshes = [];
    for (const tris of bins.values()) {
      const arr = new Float32Array(tris.length * 9);
      let o = 0;
      for (const t of tris) {
        for (let k = 0; k < 3; k++) {
          const v = vi(t, k);
          arr[o++] = pos.getX(v); arr[o++] = pos.getY(v); arr[o++] = pos.getZ(v);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      g.computeBoundingSphere(); g.computeBoundingBox();
      const m = new THREE.Mesh(g, target.material);
      m.matrixAutoUpdate = false;
      meshes.push(m);
    }
    chunkCache.set(target, { geo, version: pos.version, meshes });
    return meshes;
  }
  const hitInv = new THREE.Matrix4();
  const hitRay = new THREE.Ray();
  function firstHit(rc, target) {
    const meshes = chunksOf(target);
    if (!meshes) return rc.intersectObject(target, false)[0];
    hitInv.copy(target.matrixWorld).invert();
    hitRay.copy(rc.ray).applyMatrix4(hitInv);
    const near = [];
    for (const m of meshes) {
      if (hitRay.intersectsBox(m.geometry.boundingBox)) {
        m.matrixWorld.copy(target.matrixWorld);
        near.push(m);
      }
    }
    return near.length ? rc.intersectObjects(near, false)[0] : undefined;
  }

  const T = createXm4Textures(THREE);
  const ready = Promise.resolve();
  const ownGeos = [];
  const trackGeo = (g) => { ownGeos.push(g); return g; };

  function chainShader(mat, key, uniforms, mutateFn) {
    const base = patched(mat, key + '-base', {}, {}, { vertex: false, rim: false, aces: true });
    const prev = base.onBeforeCompile;
    const prevKey = base.customProgramCacheKey ? base.customProgramCacheKey() : '';
    base.userData.uniforms = base.userData.uniforms ? { ...base.userData.uniforms, ...uniforms } : uniforms;
    base.customProgramCacheKey = () => `${prevKey}|${key}`;
    base.onBeforeCompile = (shader, r) => {
      if (prev && prev !== THREE.Material.prototype.onBeforeCompile) prev.call(base, shader, r);
      Object.assign(shader.uniforms, uniforms);
      mutateFn(shader);
    };
    return base;
  }
  const plain = (mat, key = 'xm4-v2-plain') => patched(mat, key, {}, {}, { vertex: false, rim: false, aces: true });
  const P = (o) => new THREE.MeshPhysicalMaterial(o);

  const turretPosMm = V3(BUD.boss.at).multiplyScalar(BH * 10);
  const turretRMm = BUD.boss.r * BH * 10;

  // Triplanar XM4 tactile micro-stipple shader (cm-space positions * 10 -> mm, 1024->512 Sobel grain!)
  function makeTriplanarPolymer(name, key, isFace, isCase) {
    const u = {
      uBaseCol: { value: new THREE.Color().setRGB(...FINISHES.black.shell) },
      uSpeckleAmt: { value: 0.0 },
      uSpeckleTex: { value: T.speckleBlack },
      uGrainHeight: { value: T.grainHeightTex },
      uGrainRough: { value: T.grainRough },
      uNormalStr: { value: 0.0 },
      uSeamDepth: { value: isCase || isFace ? 0.0 : 0.34 },
      uIsFace: { value: isFace ? 1.0 : 0.0 },
      uIsCase: { value: isCase ? 1.0 : 0.0 },
      uTurretPos: { value: turretPosMm.clone() },
      uTurretR: { value: turretRMm },
    };
    const mat = P({
      name,
      color: 0xffffff,
      roughness: 1.0,
      metalness: 0.0,
      specularIntensity: 0.50,
      sheen: 0.0,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color('#181a1d'),
      clearcoat: 0.0,
      map: isFace ? null : null,
      normalMap: null,
      normalScale: new THREE.Vector2(0.0, 0.0),
      roughnessMap: null,
      envMapIntensity: 0.84,
    });
    return chainShader(mat, key, u, (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vXm4Mm;\nvarying vec3 vXm4N;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvXm4Mm = position * 10.0;\nvXm4N = normalize(normal);');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
uniform vec3 uBaseCol;
uniform float uSpeckleAmt, uNormalStr, uSeamDepth, uIsFace, uIsCase, uTurretR;
uniform sampler2D uSpeckleTex, uGrainHeight, uGrainRough;
uniform vec3 uTurretPos;
varying vec3 vXm4Mm, vXm4N;
float xm4H31(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453123); }
float xm4N3(vec3 p) {
  vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float n000 = xm4H31(i), n100 = xm4H31(i+vec3(1,0,0)), n010 = xm4H31(i+vec3(0,1,0)), n110 = xm4H31(i+vec3(1,1,0));
  float n001 = xm4H31(i+vec3(0,0,1)), n101 = xm4H31(i+vec3(1,0,1)), n011 = xm4H31(i+vec3(0,1,1)), n111 = xm4H31(i+vec3(1,1,1));
  return mix(mix(mix(n000,n100,f.x),mix(n010,n110,f.x),f.y),mix(mix(n001,n101,f.x),mix(n011,n111,f.x),f.y),f.z);
}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
float gC = xm4N3(vXm4Mm * 0.12);
float gF = xm4N3(vXm4Mm * 0.29 + 7.1);
float mg = 1.0 + ((gC * 0.55 + gF * 0.45) - 0.5) * 0.042;
vec3 spBlend = pow(abs(vXm4N), vec3(4.0)); spBlend /= max(spBlend.x + spBlend.y + spBlend.z, 1e-4);
float spS = 0.042;
vec3 spTex = texture2D(uSpeckleTex, vXm4Mm.yz * spS).rgb * spBlend.x + texture2D(uSpeckleTex, vXm4Mm.xz * spS).rgb * spBlend.y + texture2D(uSpeckleTex, vXm4Mm.xy * spS).rgb * spBlend.z;
float seamMask = 0.0;
float neckAo = 1.0;
float turretAo = 1.0;
if (uIsCase < 0.5) {
  if (uIsFace < 0.5) {
    float seamD = abs(vXm4Mm.z - (-6.2) - vXm4Mm.y * (-0.09));
    seamMask = (1.0 - smoothstep(0.03, 0.14, seamD)) * smoothstep(-10.0, 1.0, vXm4Mm.y) * uSeamDepth;
    vec3 pS = vec3(abs(vXm4Mm.x), vXm4Mm.y, vXm4Mm.z);
    float rf = 1.0 - smoothstep(uTurretR + 0.05, uTurretR + 1.05, length(pS.xy - uTurretPos.xy));
    float zf = 1.0 - smoothstep(1.2, 3.2, abs(pS.z - (uTurretPos.z - 1.9)));
    turretAo = 1.0 - 0.24 * rf * zf;
  }
  neckAo = mix(0.84, 1.0, smoothstep(-16.0, -8.5, vXm4Mm.z));
}
diffuseColor.rgb = uBaseCol * mg * mix(vec3(1.0), spTex, uSpeckleAmt) * neckAo * turretAo * (1.0 - seamMask);`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
float rg = xm4N3(vXm4Mm * 0.20 + 13.7);
// Smooth satin polymer roughness: only broad low-frequency variation so mobile WebView never sparkles.
roughnessFactor = clamp(0.40 + (rg - 0.5) * 0.03, 0.36, 0.44);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (uNormalStr > 0.001 && uIsFace < 0.5) {
  vec3 dPx = dFdx(-vViewPosition), dPy = dFdy(-vViewPosition);
  float gFade = 1.0 - smoothstep(0.08, 0.36, length(dPx) + length(dPy));
  if (gFade > 0.01) {
    vec3 bW = pow(abs(vXm4N), vec3(4.0)); bW /= max(bW.x + bW.y + bW.z, 1e-4);
    float gf = 0.145;
    float gh = texture2D(uGrainHeight, vXm4Mm.yz * gf).r * bW.x + texture2D(uGrainHeight, vXm4Mm.xz * gf).r * bW.y + texture2D(uGrainHeight, vXm4Mm.xy * gf).r * bW.z;
    vec3 vR1 = cross(dPy, normal), vR2 = cross(normal, dPx);
    float fDet = dot(dPx, vR1);
    if (abs(fDet) > 1e-10) normal = normalize(abs(fDet) * normal - (uNormalStr * gFade * 0.22) * sign(fDet) * (dFdx(gh) * vR1 + dFdy(gh) * vR2));
  }
}`)
        ;
    });
  }

  const M = {};
  M.shell = makeTriplanarPolymer('X4_Shell', 'xm4-v2-shell', false, false);
  M.shellCase = makeTriplanarPolymer('X4_ShellCase', 'xm4-v2-shell', false, false);
  M.face = makeTriplanarPolymer('X4_Face', 'xm4-v2-face', true, false);
  M.faceCase = makeTriplanarPolymer('X4_FaceCase', 'xm4-v2-face', true, false);
  M.discEdge = plain(P({ roughness: 0.44, metalness: 0, specularIntensity: 0.42, clearcoat: 0 }));
  M.groove = plain(P({ roughness: 0.92, metalness: 0, clearcoat: 0 }));

  // Anodized CNC copper-bronze (Black) / champagne-gold (Silver) mic turret + concentric mesh
  M.metal = plain(P({ metalness: 0.94, roughness: 0.78, roughnessMap: T.radialBrushRough, normalMap: T.radialBrushNorm, normalScale: new THREE.Vector2(0.07, 0.07), anisotropy: 0.68, specularIntensity: 0.70, envMapIntensity: 1.55, clearcoat: 0 }));
  M.metalFace = plain(P({
    metalness: 0.94, roughness: 0.78, roughnessMap: T.radialBrushRough, specularIntensity: 0.72, envMapIntensity: 1.55,
    normalMap: T.radialBrushNorm, normalScale: new THREE.Vector2(0.08, 0.08), anisotropy: 0.55, clearcoat: 0,
  }));
  M.metalIn = plain(P({
    color: 0xffffff, map: T.turretMeshMap, normalMap: T.turretMeshNorm,
    normalScale: new THREE.Vector2(0.55, 0.55), roughnessMap: T.turretMeshRough,
    roughness: 1.0, metalness: 0.42, clearcoat: 0,
  }));
  M.slitRim = plain(P({ metalness: 0.94, roughness: 0.20, specularIntensity: 0.80, envMapIntensity: 1.40, clearcoat: 0 }));
  M.slitCore = plain(P({
    color: 0xffffff, map: T.slitMap, normalMap: T.slitNorm,
    normalScale: new THREE.Vector2(0.45, 0.45), roughness: 0.72, metalness: 0.22, side: THREE.DoubleSide,
  }));
  M.collar = plain(P({ roughness: 0.80, metalness: 0, clearcoat: 0 }));

  // Crisp vector AA SONY & L/R decals (zero c710n_marks.png!)
  M.print = plain(P({
    map: T.sonyTex, roughness: 0.24, metalness: 0.64, specularIntensity: 0.50,
    envMapIntensity: 1.00, transparent: true, alphaTest: 0.12, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide,
  }));
  M.markR = plain(P({
    map: T.badgeR, roughness: 0.78, metalness: 0, transparent: true, alphaTest: 0.2,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
  M.markL = plain(P({
    map: T.badgeL, roughness: 0.78, metalness: 0, transparent: true, alphaTest: 0.2,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));

  // Coarse Worley open-cell memory foam tip + woven bore wax-guard
  const tipU = { uTipCol: { value: new THREE.Color().setRGB(...FINISHES.black.tip) } };
  M.tip = chainShader(
    P({
      name: 'X4_FoamTip', color: 0xffffff, roughness: 1.0, metalness: 0,
      specularIntensity: 0.02, sheen: 0.0, sheenRoughness: 0.65, sheenColor: new THREE.Color('#181a1d'),
      clearcoat: 0, map: T.foamMap, normalMap: T.foamNorm, normalScale: new THREE.Vector2(0.35, 0.35),
      roughnessMap: T.foamRough, envMapIntensity: 0.65,
    }),
    'xm4-v2-foam-tip',
    tipU,
    (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vX4TipPos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvX4TipPos = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uTipCol;\nvarying vec3 vX4TipPos;')
        .replace('#include <color_fragment>', `#include <color_fragment>
float pore = fract(sin(dot(floor(vX4TipPos * 240.0), vec3(113.1, 59.3, 179.7))) * 43758.5453);
float collarAo = mix(0.66, 1.0, smoothstep(0.0, 0.14, vX4TipPos.y));
diffuseColor.rgb = uTipCol * diffuseColor.rgb * (0.90 + pore * 0.14) * collarAo;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor, 0.72, 0.95);');
    },
  );
  M.tipHole = plain(P({ color: 0xffffff, map: T.waxTex, roughness: 0.82, metalness: 0.18, side: THREE.DoubleSide }));
  M.nozzle = plain(P({ color: lin([0.016, 0.016, 0.018]), roughness: 0.56 }));
  M.contact = plain(P({ color: lin([0.88, 0.65, 0.24]), metalness: 0.94, roughness: 0.20, envMapIntensity: 0.98 }));

  // AR Fresnel IR wear sensor glass (rounded box SDF, scratch-free)
  const sensSz = new THREE.Vector2(BUD.inner.sensorW * BH, BUD.inner.sensorH * BH);
  M.sensor = chainShader(
    P({ color: lin([0.004, 0.004, 0.005]), roughness: 0.10, metalness: 0.0, ior: 1.52, clearcoat: 0.90, clearcoatRoughness: 0.05, envMapIntensity: 1.4 }),
    'xm4-v2-ir-sensor',
    { uSensSz: { value: sensSz } },
    (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vX4SUv;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvX4SUv = uv;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec2 uSensSz;\nvarying vec2 vX4SUv;')
        .replace('#include <color_fragment>', `#include <color_fragment>
vec2 p = (vX4SUv - 0.5) * uSensSz;
vec2 q = abs(p) - 0.5 * uSensSz + 0.3 * uSensSz.y;
if (length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.3 * uSensSz.y > 0.0) discard;`)
        .replace('#include <opaque_fragment>', `
{
  float nv = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
  outgoingLight += vec3(0.05, 0.07, 0.13) * pow(1.0 - nv, 3.2) * 0.32;
}
#include <opaque_fragment>`);
    },
  );

  // Case materials: tactile recycled-paper exterior + smooth semi-satin ABS interior cradle
  M.caseShell = makeTriplanarPolymer('X4_CaseShell', 'xm4-v2-case-shell', false, true);
  M.caseBaseRim = makeTriplanarPolymer('X4_CaseBaseRim', 'xm4-v2-case-shell', false, true);
  M.hingeBody = makeTriplanarPolymer('X4_HingeBody', 'xm4-v2-case-shell', false, true);
  M.caseRim = plain(P({ roughness: 0.80, metalness: 0, clearcoat: 0 }));
  M.caseInner = plain(P({
    roughness: 0.46, roughnessMap: T.innerAbsRough, metalness: 0, specularIntensity: 0.22,
    clearcoat: 0.10, clearcoatRoughness: 0.40, normalMap: T.grainNormal, normalScale: new THREE.Vector2(0.032, 0.032),
  }));
  M.casePocket = plain(P({
    roughness: 0.48, roughnessMap: T.innerAbsRough, metalness: 0, specularIntensity: 0.18,
    clearcoat: 0.08, clearcoatRoughness: 0.42, normalMap: T.grainNormal, normalScale: new THREE.Vector2(0.032, 0.032),
  }));
  M.caseRecess = plain(P({ color: lin([0.008, 0.008, 0.010]), roughness: 0.90, metalness: 0, clearcoat: 0 }));
  // Deep shadow groove for the case's front thumb scoop + LED bezel (kept separate from the
  // earbud moat so it stays dark in every finish, reading as a recess rather than an inlay).
  M.caseGroove = plain(P({ color: lin([0.003, 0.003, 0.004]), roughness: 0.94, metalness: 0, clearcoat: 0 }));
  M.casePrint = plain(P({
    map: T.sonyTex, roughness: 0.28, metalness: 0.62, specularIntensity: 0.50, envMapIntensity: 0.60,
    transparent: true, alphaTest: 0.12, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide,
  }));
  M.led = plain(P({ color: lin(FINISHES.black.ledOff), roughness: 0.22, clearcoat: 0.55, clearcoatRoughness: 0.16, envMapIntensity: 0.18, emissive: new THREE.Color(0, 0, 0) }));
  M.portCavity = plain(P({ color: lin([0.002, 0.002, 0.0024]), roughness: 0.96, metalness: 0, side: THREE.DoubleSide }));
  M.portShell = plain(P({
    color: lin(FINISHES.black.usbBezel), metalness: 0.86, roughness: 0.68, anisotropy: 0.62,
    normalMap: T.usbBrushNorm, normalScale: new THREE.Vector2(0.18, 0.18),
    roughnessMap: T.usbBrushRough, side: THREE.DoubleSide,
  }));
  M.portTongue = plain(P({ color: 0xffffff, map: T.usbTongueTex, roughness: 0.68, metalness: 0.08, side: THREE.DoubleSide }));
  M.pinWell = plain(P({ color: lin(FINISHES.black.pinWell), roughness: 0.84, metalness: 0, side: THREE.DoubleSide }));
  M.pinAo = new THREE.MeshBasicMaterial({ color: 0x000000, map: T.pinAoTex, transparent: true, opacity: 0.58, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  M.pin = M.contact;

  // ---------------------------------------------------------------------------------------------
  // Earbud SDF & mesh construction (exact proven cm coordinates preserved!)
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
  const smax = (a, b, k) => -smin(-a, -b, k);
  const powm = (v, m) => (m === 2 ? v * v : m === 3 ? v * v * v : Math.pow(v, m));
  const rootm = (v, m) => (m === 2 ? Math.sqrt(v) : m === 3 ? Math.cbrt(v) : Math.pow(v, 1 / m));
  function superq(x, y, z, s) {
    const v = rootm(powm(Math.hypot((x - s.c[0]) / s.a[0], (y - s.c[1]) / s.a[1]), s.m) + powm(Math.abs(z - s.c[2]) / s.a[2], s.m), s.m);
    return (v - 1) * Math.min(s.a[0], s.a[1], s.a[2]);
  }
  const nzD = V3(BUD.nozzle.dir).normalize();
  const nzA = V3(BUD.nozzle.from);
  const nzB = nzA.clone().addScaledVector(nzD, BUD.nozzle.len);
  function roundCone(x, y, z, a, b, r1, r2) {
    const bax = b.x - a.x, bay = b.y - a.y, baz = b.z - a.z;
    const l2 = bax * bax + bay * bay + baz * baz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
    const pax = x - a.x, pay = y - a.y, paz = z - a.z;
    const yy = pax * bax + pay * bay + paz * baz, zz = yy - l2;
    const cx = pax * l2 - bax * yy, cy = pay * l2 - bay * yy, cz = paz * l2 - baz * yy;
    const x2 = cx * cx + cy * cy + cz * cz, y2 = yy * yy * l2, z2 = zz * zz * l2;
    const k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
    if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
    return (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1;
  }
  const faceK = 1 / Math.sqrt(1 + BUD.faceTilt * BUD.faceTilt);
  function bodyF(x, y, z) {
    let u = smin(superq(x, y, z, BUD.dome), superq(x, y, z, BUD.chin), BUD.blend.chin);
    u = smin(u, superq(x, y, z, BUD.back), BUD.blend.back);
    u = smin(u, roundCone(x, y, z, nzA, nzB, BUD.nozzle.r0, BUD.nozzle.r1), BUD.blend.neck);
    return smax(u, (z - BUD.faceTilt * y) * faceK, BUD.blend.face);
  }

  function shellGeometry() {
    const NU = 128, NV = 132;
    const c0 = V3(BUD.core), ax = nzD.clone();
    const e1 = new THREE.Vector3(0, 1, 0).projectOnPlane(ax).normalize();
    const e2 = new THREE.Vector3().crossVectors(ax, e1);
    const pos = [], nor = [], uv = [], idx = [];
    const surf = (dx, dy, dz) => {
      let t = 0.02, prev = t;
      while (t < 2.0 && bodyF(c0.x + dx * t, c0.y + dy * t, c0.z + dz * t) < 0) { prev = t; t += 0.03; }
      let lo = prev, hi = t;
      for (let k = 0; k < 16; k++) { const m = 0.5 * (lo + hi); if (bodyF(c0.x + dx * m, c0.y + dy * m, c0.z + dz * m) < 0) lo = m; else hi = m; }
      return 0.5 * (lo + hi);
    };
    const push = (dx, dy, dz, uC, vC) => {
      const t = surf(dx, dy, dz);
      const x = c0.x + dx * t, y = c0.y + dy * t, z = c0.z + dz * t, e = 0.0015;
      const gx = bodyF(x + e, y, z) - bodyF(x - e, y, z);
      const gy = bodyF(x, y + e, z) - bodyF(x, y - e, z);
      const gz = bodyF(x, y, z + e) - bodyF(x, y, z - e);
      const gl = Math.hypot(gx, gy, gz) || 1;
      pos.push(x * BH, y * BH, z * BH); nor.push(gx / gl, gy / gl, gz / gl); uv.push(uC, vC);
    };
    push(-ax.x, -ax.y, -ax.z, 0.5, 0);
    for (let j = 1; j < NV; j++) {
      const v = (Math.PI * j) / NV, cv = Math.cos(v), sv = Math.sin(v);
      for (let i = 0; i < NU; i++) {
        const u = (2 * Math.PI * i) / NU, cu = Math.cos(u), su = Math.sin(u);
        push(-ax.x * cv + (e1.x * cu + e2.x * su) * sv, -ax.y * cv + (e1.y * cu + e2.y * su) * sv, -ax.z * cv + (e1.z * cu + e2.z * su) * sv, i / NU, j / NV);
      }
    }
    push(ax.x, ax.y, ax.z, 0.5, 1);
    const back = pos.length / 3 - 1, row = (j) => 1 + (j - 1) * NU;
    for (let i = 0; i < NU; i++) idx.push(0, row(1) + ((i + 1) % NU), row(1) + i);
    for (let j = 1; j < NV - 1; j++) {
      for (let i = 0; i < NU; i++) {
        const i1 = (i + 1) % NU, a = row(j) + i, b = row(j) + i1, c = row(j + 1) + i, d = row(j + 1) + i1;
        idx.push(a, b, c, b, d, c);
      }
    }
    for (let i = 0; i < NU; i++) idx.push(back, row(NV - 1) + i, row(NV - 1) + ((i + 1) % NU));
    const g = trackGeo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const tri = Math.floor(idx.length / 6) * 3;
    const p0 = new THREE.Vector3().fromBufferAttribute(g.attributes.position, idx[tri]);
    const p1 = new THREE.Vector3().fromBufferAttribute(g.attributes.position, idx[tri + 1]);
    const p2 = new THREE.Vector3().fromBufferAttribute(g.attributes.position, idx[tri + 2]);
    const n0 = new THREE.Vector3().fromBufferAttribute(g.attributes.normal, idx[tri]);
    if (p1.sub(p0).cross(p2.sub(p0)).dot(n0) < 0) {
      const ix = g.index.array;
      for (let k = 0; k < ix.length; k += 3) { const tmp = ix[k]; ix[k] = ix[k + 2]; ix[k + 2] = tmp; }
    }
    return g;
  }

  const faceZ = (x, y) => BUD.faceTilt * y;
  function discGeometry(r0, r1, segs, lift) {
    const g = r0 > 0 ? new THREE.RingGeometry(r0 * BH, r1 * BH, segs, 1) : new THREE.CircleGeometry(r1 * BH, segs);
    const p = g.getAttribute('position'), uvA = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / BH, y = p.getY(i) / BH;
      const rr = Math.min(1, (x * x + y * y) / (BUD.Rd * BUD.Rd));
      p.setZ(i, (faceZ(x, y) + lift(rr)) * BH);
      if (uvA) uvA.setXY(i, x / (2 * BUD.Rd) + 0.5, y / (2 * BUD.Rd) + 0.5);
    }
    g.computeVertexNormals();
    return g;
  }
  const D = BUD.disc;
  const discLift = (rr) => D.proud + D.sag * (1 - rr);
  function mergeGeos(list) {
    const pos = [], nor = [], uv = [], idx = [];
    let base = 0;
    for (const g of list) {
      const gp = g.getAttribute('position'), gn = g.getAttribute('normal'), gu = g.getAttribute('uv');
      for (let i = 0; i < gp.count; i++) {
        pos.push(gp.getX(i), gp.getY(i), gp.getZ(i));
        nor.push(gn.getX(i), gn.getY(i), gn.getZ(i));
        uv.push(gu ? gu.getX(i) : 0, gu ? gu.getY(i) : 0);
      }
      const gi = g.index ? g.index.array : [...Array(gp.count).keys()];
      for (const k of gi) idx.push(k + base);
      base += gp.count;
      g.dispose();
    }
    const g = trackGeo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  }

  function latheAlong(profile, from, dir, segs = 64) {
    const g = trackGeo(new THREE.LatheGeometry(profile.map((p) => new THREE.Vector2(p[0], p[1])), segs));
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()));
    g.translate(from.x, from.y, from.z);
    return g;
  }

  function makeFlatAnnulus(rIn, rOut, yLocal, segs, from, dir) {
    const g = trackGeo(rIn > 1e-4 ? new THREE.RingGeometry(rIn, rOut, segs, 1) : new THREE.CircleGeometry(rOut, segs));
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      uv.setXY(i, p.getX(i) / (rOut * 2) + 0.5, p.getY(i) / (rOut * 2) + 0.5);
    }
    g.rotateX(-Math.PI * 0.5);
    g.translate(0, yLocal, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()));
    g.translate(from.x, from.y, from.z);
    return g;
  }

  const tipAxis = { d: nzD.clone(), o: V3(BUD.nozzle.from).multiplyScalar(BH) };
  function tipGeometries() {
    const tp = BUD.tip, R = tp.r * BH, L = tp.len * BH, rb = tp.rBack * BH, rf = tp.rFront * BH, ro = tp.hole * BH, hd = tp.holeDepth * BH;
    const base = tipAxis.o.clone().addScaledVector(tipAxis.d, tp.at * BH);
    const prof = [], rStem = BUD.nozzle.r1 * BH * 0.92;
    prof.push([rStem, rb * 0.4]);
    for (let k = 0; k <= 8; k++) { const a = (k / 8) * (Math.PI / 2); prof.push([R - rb + rb * Math.sin(a), rb - rb * Math.cos(a)]); }
    for (let k = 1; k <= 6; k++) { const t = k / 7, rAt = R * (1 - 0.20 * t); prof.push([rAt + 0.008 * R * Math.sin(Math.PI * t), rb + (L - rb - rf) * t]); }
    const rTip = R * 0.80;
    for (let k = 0; k <= 10; k++) { const a = (k / 10) * (Math.PI / 2); prof.push([rTip - rf + rf * Math.cos(a), L - rf + rf * Math.sin(a)]); }
    prof.push([ro + 0.006 * BH, L - 0.002 * BH], [ro, L - 0.010 * BH], [ro, L - hd]);
    const tip = latheAlong(prof, base, tipAxis.d, 80);
    const hole = makeFlatAnnulus(0, ro * 1.02, L - hd, 40, base, tipAxis.d);
    const stem = latheAlong([[0.0001, -0.05 * BH], [rStem, -0.05 * BH], [rStem, L - hd - 0.004 * BH], [0.0001, L - hd - 0.004 * BH]], base, tipAxis.d, 36);
    return { tip, hole, stem };
  }

  function bossGeometries() {
    const b = BUD.boss, dir = V3(b.dir).normalize(), end = V3(b.at).multiplyScalar(BH);
    const r = b.r * BH, L = b.len * BH, r1 = b.ring[0] * r, r2 = b.ring[1] * r, bev = 0.08 * r;
    const from = end.clone().addScaledVector(dir, -L);
    const collar = latheAlong([[r + b.collar * BH, 0.02 * BH], [r + b.collar * BH, L * 0.44], [r, L * 0.48]], from, dir, 56);
    const side = latheAlong([[r, 0], [r, L - bev], [r - bev * 0.50, L - bev * 0.50], [r - bev * 0.94, L - bev * 0.06], [r - bev, L]], from, dir, 64);
    const face = makeFlatAnnulus(r1, r - bev * 0.96, L, 64, from, dir);
    const moat = latheAlong([[r1 + 0.015 * r, L], [r1, L - 0.025 * r], [r1 * 0.96, L - 0.12 * r], [r2 * 1.04, L - 0.12 * r], [r2, L - 0.03 * r]], from, dir, 64);
    const meshRing = makeFlatAnnulus(r2 * 0.99, r1 * 0.985, L - 0.042 * r, 64, from, dir);
    const centreRim = latheAlong([[r2 * 1.02, L - 0.12 * r], [r2, L - 0.06 * r], [r2 * 0.92, L - 0.03 * r], [r2 * 0.84, L]], from, dir, 56);
    const centre = makeFlatAnnulus(0, r2 * 0.85, L, 56, from, dir);
    return { collar, side, face, moat, meshRing, centreRim, centre };
  }

  function slitGeometries(target) {
    const sl = BUD.slit;
    const center = new THREE.Vector3(Math.cos(rad(sl.th)) * sl.rad * BH, Math.sin(rad(sl.th)) * sl.rad * BH, 0.5 * BH);
    const hit = firstHit(new THREE.Raycaster(center, new THREE.Vector3(0, 0, -1)), target);
    const pHit = hit ? hit.point.clone() : new THREE.Vector3(center.x, center.y, faceZ(center.x / BH, center.y / BH) * BH);
    const nHit = hit && hit.face ? hit.face.normal.clone().normalize() : new THREE.Vector3(0, 0, 1);
    const radDir = new THREE.Vector3(pHit.x, pHit.y, 0).projectOnPlane(nHit).normalize();
    const tangDir = new THREE.Vector3().crossVectors(radDir, nHit).normalize();
    const projectLocal = (pt) => {
      const hh = firstHit(new THREE.Raycaster(pt.clone().addScaledVector(nHit, 0.4 * BH), nHit.clone().negate()), target);
      return hh ? hh.point.clone().addScaledVector(hh.face.normal.clone().normalize(), 0.0025) : pt;
    };
    const rx = sl.len * 0.5 * BH, ry = sl.w * 0.5 * BH, rw = sl.rim * BH;
    const segs = 48, pos = [], idx = [];
    const rings = [[rx + rw, ry + rw, 0.0005], [(rx + rw) * 0.96, (ry + rw) * 0.96, 0.0035], [rx * 1.04, ry * 1.04, 0.0035], [rx, ry, -0.002]];
    for (const [ax, ay, h] of rings) {
      for (let i = 0; i < segs; i++) {
        const t = (i / segs) * Math.PI * 2;
        const qp = projectLocal(pHit.clone().addScaledVector(tangDir, Math.cos(t) * ax).addScaledVector(radDir, Math.sin(t) * ay)).addScaledVector(nHit, h);
        pos.push(qp.x, qp.y, qp.z);
      }
    }
    for (let r = 0; r < rings.length - 1; r++) {
      for (let i = 0; i < segs; i++) {
        const i1 = (i + 1) % segs, a = r * segs + i, b = r * segs + i1, c = (r + 1) * segs + i, d = (r + 1) * segs + i1;
        idx.push(a, b, c, b, d, c);
      }
    }
    const rim = trackGeo(new THREE.BufferGeometry());
    rim.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rim.setIndex(idx); rim.computeVertexNormals();
    const cPos = [pHit.x, pHit.y, pHit.z], cUv = [0.5, 0.5], cIdx = [];
    for (let i = 0; i < 40; i++) {
      const t = (i / 40) * Math.PI * 2;
      const qp = projectLocal(pHit.clone().addScaledVector(tangDir, Math.cos(t) * rx * 1.03).addScaledVector(radDir, Math.sin(t) * ry * 1.03)).addScaledVector(nHit, -0.001);
      cPos.push(qp.x, qp.y, qp.z); cUv.push(0.5 + 0.5 * Math.cos(t), 0.5 + 0.5 * Math.sin(t));
    }
    for (let i = 0; i < 40; i++) cIdx.push(0, 1 + i, 1 + ((i + 1) % 40));
    const core = trackGeo(new THREE.BufferGeometry());
    core.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
    core.setAttribute('uv', new THREE.Float32BufferAttribute(cUv, 2));
    core.setIndex(cIdx); core.computeVertexNormals();
    return { rim, core };
  }

  const ray = new THREE.Raycaster();
  function conformal(target, center, n, up, w, h, opts = {}) {
    const N = opts.n || 16, off = opts.off ?? 0.004, flipU = !!opts.flipU;
    n = n.clone().normalize();
    const xA = new THREE.Vector3().crossVectors(up, n).normalize();
    const yA = new THREE.Vector3().crossVectors(n, xA).normalize();
    const pos = [], uv = [], idx = [], miss = [];
    target.updateWorldMatrix(true, false);
    const inv = new THREE.Matrix4().copy(target.matrixWorld).invert();
    for (let j = 0; j <= N; j++) {
      for (let i = 0; i <= N; i++) {
        const u = i / N, v = j / N;
        const p = center.clone().addScaledVector(xA, (u - 0.5) * w).addScaledVector(yA, (v - 0.5) * h);
        ray.set(p.clone().addScaledVector(n, 0.6 * BH), n.clone().negate());
        const hit = firstHit(ray, target);
        miss.push(!hit);
        const q = hit ? hit.point.clone() : p.clone();
        q.addScaledVector(hit && hit.face ? hit.face.normal.clone().transformDirection(target.matrixWorld) : n, off).applyMatrix4(inv);
        pos.push(q.x, q.y, q.z);
        uv.push(flipU ? 1 - u : u, v);
      }
    }
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
        if (miss[a] || miss[b] || miss[c] || miss[d]) continue;
        idx.push(a, b, c, b, d, c);
      }
    }
    const g = trackGeo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  function surfacePoint(target, xy, dirZ) {
    const o = new THREE.Vector3(xy[0] * BH, xy[1] * BH, dirZ < 0 ? 1.0 * BH : -1.6 * BH);
    ray.set(o, new THREE.Vector3(0, 0, dirZ < 0 ? -1 : 1));
    const hit = firstHit(ray, target);
    return hit ? { p: hit.point.clone(), n: hit.face.normal.clone() } : { p: o, n: new THREE.Vector3(0, 0, -dirZ) };
  }

  function stripOn(target, line, along, top, h, flipU) {
    const N = 40, hh = (h * BH) / 2, pos = [], uv = [], idx = [], cen = [];
    for (let i = 0; i <= N; i++) {
      const o = line(i / N);
      ray.set(o.clone().addScaledVector(along, -1.2 * BH), along);
      const hit = firstHit(ray, target);
      cen.push(hit ? { p: hit.point.clone(), n: hit.face.normal.clone() } : { p: o, n: along.clone().negate() });
    }
    for (let i = 0; i <= N; i++) {
      const c = cen[i], a = cen[Math.max(0, i - 1)], b = cen[Math.min(N, i + 1)];
      const tan = b.p.clone().sub(a.p).normalize(), tp = top(c.p);
      const m = tp.clone().addScaledVector(c.n, -c.n.dot(tp)).addScaledVector(tan, -tan.dot(tp)).normalize();
      for (let j = 0; j <= 1; j++) {
        const q0 = c.p.clone().addScaledVector(m, j === 0 ? hh : -hh);
        ray.set(q0.clone().addScaledVector(c.n, 0.3 * BH), c.n.clone().negate());
        const hit = firstHit(ray, target);
        const q = hit ? hit.point.clone().addScaledVector(hit.face.normal, 0.003) : q0;
        pos.push(q.x, q.y, q.z);
        uv.push(flipU ? 1 - i / N : i / N, j === 0 ? 1 : 0);
      }
    }
    const p0 = new THREE.Vector3(pos[0], pos[1], pos[2]);
    const out = new THREE.Vector3(pos[3], pos[4], pos[5]).sub(p0).cross(new THREE.Vector3(pos[6], pos[7], pos[8]).sub(p0)).dot(cen[0].n) > 0;
    for (let i = 0; i < N; i++) { const a = i * 2; if (out) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); else idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = trackGeo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  const GEO = (() => {
    const shellG = shellGeometry();
    const target = new THREE.Mesh(shellG);
    target.updateMatrixWorld(true);
    const up = new THREE.Vector3(0, 1, 0);
    const out = { shell: shellG, face: mergeGeos([discGeometry(0, BUD.Rd * 0.55, 80, discLift), discGeometry(BUD.Rd * 0.55, BUD.Rd * 0.985, 112, discLift)]) };
    out.edge = trackGeo(discGeometry(BUD.Rd * 0.985, BUD.Rd, 112, (rr) => D.proud * 0.4 + D.sag * (1 - rr)));
    out.groove = trackGeo(discGeometry(BUD.Rd, BUD.Rd + D.groove, 112, () => 0.001));
    Object.assign(out, tipGeometries());
    out.boss = bossGeometries();
    out.slit = slitGeometries(target);
    const lg = BUD.logo;
    const logoLine = (t) => new THREE.Vector3(0, (lg.y0 + (lg.y1 - lg.y0) * t) * BH, lg.z * BH);
    out.logoR = stripOn(target, logoLine, new THREE.Vector3(-1, 0, 0), () => new THREE.Vector3(0, 0, 1), lg.h, false);
    out.logoL = stripOn(target, logoLine, new THREE.Vector3(-1, 0, 0), () => new THREE.Vector3(0, 0, 1), lg.h, true);
    const inr = BUD.inner;
    out.contacts = inr.contacts.map((c) => surfacePoint(target, c, 1));
    const sens = surfacePoint(target, inr.sensor, 1);
    out.sensor = conformal(target, sens.p, sens.n, up, inr.sensorW * BH, inr.sensorH * BH, { n: 12, off: 0.004 });
    const mk = surfacePoint(target, inr.mark, 1);
    out.markR = conformal(target, mk.p, mk.n, up, inr.markD * BH, inr.markD * BH, { n: 8, off: 0.003 });
    out.markL = conformal(target, mk.p, mk.n, up, inr.markD * BH, inr.markD * BH, { n: 8, off: 0.003, flipU: true });
    out.dotL = surfacePoint(target, inr.dotL, 1);
    return out;
  })();

  function buildBud(side, inCase = false) {
    const g = new THREE.Group(); g.name = 'X4_Bud' + side;
    const mirror = side === 'L';
    const shell = new THREE.Mesh(GEO.shell, M.shell); shell.name = 'X4_BudShell';
    const face = new THREE.Mesh(GEO.face, M.face); face.name = 'X4_BudFace';
    g.add(shell, face, new THREE.Mesh(GEO.edge, M.discEdge), new THREE.Mesh(GEO.groove, M.groove));
    const b = GEO.boss;
    g.add(new THREE.Mesh(b.collar, M.collar), new THREE.Mesh(b.side, M.metal), new THREE.Mesh(b.face, M.metalFace));
    g.add(new THREE.Mesh(b.moat, M.caseRecess), new THREE.Mesh(b.meshRing, M.metalIn), new THREE.Mesh(b.centreRim, M.metal), new THREE.Mesh(b.centre, M.metalFace));
    g.add(new THREE.Mesh(GEO.slit.rim, M.slitRim), new THREE.Mesh(GEO.slit.core, M.slitCore));
    const logo = new THREE.Mesh(mirror ? GEO.logoL : GEO.logoR, M.print); logo.name = 'X4_Logo';
    g.add(logo);
    if (!inCase) {
      const cGeo = trackGeo(new THREE.CylinderGeometry((BUD.inner.contactD * BH) / 2, (BUD.inner.contactD * BH) / 2, 0.008 * BH, 18));
      for (const c of GEO.contacts) {
        const m = new THREE.Mesh(cGeo, M.contact);
        m.position.copy(c.p); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.n);
        g.add(m);
      }
      g.add(new THREE.Mesh(GEO.sensor, M.sensor));
      g.add(new THREE.Mesh(mirror ? GEO.markL : GEO.markR, mirror ? M.markL : M.markR));
      if (mirror) {
        const dp = GEO.dotL;
        const dot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry((BUD.inner.dotD * BH) / 2, 14, 8)), M.shell);
        dot.position.copy(dp.p); dot.scale.set(1, 1, 0.45); dot.lookAt(dp.p.clone().add(dp.n));
        g.add(dot);
      }
    }
    const tip = new THREE.Mesh(GEO.tip, M.tip); tip.name = 'X4_Tip';
    g.add(tip, new THREE.Mesh(GEO.hole, M.tipHole), new THREE.Mesh(GEO.stem, M.nozzle));
    g.userData = { shell, face, logo, tip };
    if (mirror) g.scale.x = -1;
    return g;
  }

  // ---------------------------------------------------------------------------------------------
  // Double-walled solid charging case (cm coords, convex parabolic lid dome, high 12-pin USB-C, zero pairing button)
  const PLAN = (() => {
    const r0 = CASE.B * CASE.endR, sx = CASE.A - r0, sz = CASE.B - r0;
    const segs = [sz, (Math.PI * r0) / 2, 2 * sx, (Math.PI * r0) / 2, 2 * sz, (Math.PI * r0) / 2, 2 * sx, (Math.PI * r0) / 2, sz];
    const tot = segs.reduce((a, b) => a + b, 0), cum = [0];
    for (const l of segs) cum.push(cum[cum.length - 1] + l / tot);
    return { cum };
  })();
  const planR = (B) => Math.max(1e-5, Math.min(B, CASE.B * CASE.endR * Math.min(1, B / CASE.B)));
  function planPt(A, B, u) {
    const r = planR(B), sx = Math.max(0, A - r), sz = Math.max(0, B - r);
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
  function outerInset(y) {
    const C = CASE, b = C.bottom, tp = C.top;
    if (y <= C.yP) {
      const taper = C.taper * clamp01((C.yP - y) / Math.max(1e-6, C.yP - b.v));
      if (y >= b.v) return [taper, taper];
      const k = 1 - Math.sqrt(Math.max(0, 1 - Math.pow(1 - y / b.v, 2)));
      return [C.taper + b.hx * k, C.taper + b.hz * k];
    }
    const yS = C.H - tp.v;
    if (y <= yS) return [-C.lidGrow, -C.lidGrow];
    const k = 1 - Math.sqrt(Math.max(0, 1 - Math.pow((y - yS) / tp.v, 2)));
    return [-C.lidGrow + tp.hx * k, -C.lidGrow + tp.hz * k];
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
    for (let j = 0; j < rings.length - 1; j++) {
      for (let i = 0; i < N; i++) {
        const i1 = (i + 1) % N, a = j * N + i, b = j * N + i1, c = (j + 1) * N + i, d = (j + 1) * N + i1;
        if (opts.flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
      }
    }
    if (opts.capEnd) {
      const cIdx = pos.length / 3, last = rings[rings.length - 1];
      pos.push(0, last.y + (opts.capRise || 0), 0); uv.push(0.5, 0.5);
      const j = rings.length - 1;
      for (let i = 0; i < N; i++) {
        const a = j * N + i, b = j * N + ((i + 1) % N);
        if (opts.flip) idx.push(a, b, cIdx); else idx.push(a, cIdx, b);
      }
    }
    const g = trackGeo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const nor = g.attributes.normal;
    if (nor && rings.length > 1) {
      for (let j = 0; j < rings.length; j++) {
        const i0 = j * N, i1 = j * N + N - 1;
        const nx = nor.getX(i0) + nor.getX(i1), ny = nor.getY(i0) + nor.getY(i1), nz = nor.getZ(i0) + nor.getZ(i1);
        const len = Math.hypot(nx, ny, nz) || 1;
        nor.setXYZ(i0, nx / len, ny / len, nz / len);
      }
      nor.needsUpdate = true;
    }
    return g;
  }
  function baseOuterRings(t = 0) {
    const C = CASE, b = C.bottom, rings = [], yTop = C.yP - C.gap / 2;
    for (let k = 0; k <= 6; k++) { const y = yTop - (yTop - b.v) * (k / 6); const [dx, dz] = outerInset(y); rings.push({ dx: t + dx, dz: t + dz, y }); }
    for (let k = 1; k <= 24; k++) {
      const a = (k / 24) * (Math.PI / 2);
      rings.push({ dx: t + C.taper + b.hx * (1 - Math.cos(a)), dz: t + C.taper + b.hz * (1 - Math.cos(a)), y: t + (b.v - t) * (1 - Math.sin(a)) });
    }
    const A0 = C.A - t - C.taper - b.hx, B0 = C.B - t - C.taper - b.hz;
    for (const s of [0.85, 0.65, 0.42, 0.20, 0.002]) rings.push({ dx: C.A - A0 * s, dz: C.B - B0 * s, y: t + (b.dish || 0) * (1 - s * s) });
    return rings;
  }
  function lidOuterRings(t0 = 0) {
    const C = CASE, tp = C.top, rings = [], t = t0 - C.lidGrow, y0 = C.yP + C.gap / 2, yTop = C.H - t0, yS = yTop - tp.v;
    rings.push({ dx: t, dz: t, y: y0 });
    if (yS > y0) for (let k = 1; k <= 3; k++) rings.push({ dx: t, dz: t, y: y0 + (yS - y0) * (k / 3) });
    const vv = yTop - Math.max(yS, y0);
    for (let k = 1; k <= 28; k++) {
      const a = (k / 28) * (Math.PI / 2);
      rings.push({ dx: t + tp.hx * (1 - Math.cos(a)), dz: t + tp.hz * (1 - Math.cos(a)), y: yTop - vv * (1 - Math.sin(a)) });
    }
    const A0 = C.A - t - tp.hx, B0 = C.B - t - tp.hz;
    for (const s of [0.92, 0.78, 0.60, 0.42, 0.24, 0.08, 0.002]) rings.push({ dx: C.A - A0 * s, dz: C.B - B0 * s, y: yTop + tp.dome * (1 - s * s) });
    return rings;
  }
  const rimGeometry = (y, dOut, dIn) => ringsGeometry([{ d: dOut, y }, { d: dIn, y }]);

  function caseInside(x, y, z, margin = 0) {
    const C = CASE, t = C.wall + margin;
    if (y < t || y > C.H - t) return false;
    const [dx, dz] = y > C.yP ? outerInset(Math.min(C.H, y + t)) : outerInset(Math.max(0, y - t));
    const A = C.A - t - dx, B = C.B - t - dz;
    if (A <= 0 || B <= 0) return false;
    const r = planR(B), qx = Math.abs(x) - (A - r), qz = Math.abs(z) - (B - r);
    return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r <= 0;
  }

  const seat = CASE.budSeat;
  const seatM = (() => {
    const bx = V3(seat.x).normalize(), by = V3(seat.y).normalize();
    const bz = new THREE.Vector3().crossVectors(bx, by).normalize();
    const byOrtho = new THREE.Vector3().crossVectors(bz, bx).normalize();
    return new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rad(seat.tilt[0]), rad(seat.tilt[1]), rad(seat.tilt[2]), 'ZXY')).multiply(new THREE.Matrix4().makeBasis(bx, byOrtho, bz));
  })();
  const wellCentres = [{ x: seat.pos[0], z: seat.pos[2] }, { x: -seat.pos[0], z: seat.pos[2] }];

  function deckAndWells() {
    const C = CASE, t = C.wall, yDeck = C.yP - C.deck;
    const [dx, dz] = outerInset(yDeck);
    const shape = new THREE.Shape();
    for (let i = 0; i <= 96; i++) {
      const [x, z] = planPt(C.A - t - dx, C.B - t - dz, i / 96);
      if (i === 0) shape.moveTo(x, z); else shape.lineTo(x, z);
    }
    for (const w of wellCentres) {
      const hole = new THREE.Path();
      for (let i = 0; i <= 48; i++) {
        const a = -(i / 48) * Math.PI * 2;
        if (i === 0) hole.moveTo(w.x + Math.cos(a) * C.well.rx, w.z + Math.sin(a) * C.well.rz);
        else hole.lineTo(w.x + Math.cos(a) * C.well.rx, w.z + Math.sin(a) * C.well.rz);
      }
      shape.holes.push(hole);
    }
    const deck = trackGeo(new THREE.ShapeGeometry(shape, 1));
    deck.rotateX(Math.PI / 2); deck.translate(0, yDeck, 0);
    const ix = deck.index.array;
    for (let i = 0; i < ix.length; i += 3) { const tmp = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = tmp; }
    deck.computeVertexNormals();
    const wells = wellCentres.map((w) => {
      const pts = [];
      for (let k = 0; k <= 12; k++) { const s = k / 12; pts.push(new THREE.Vector2(Math.max(0.01, 1 - 0.60 * Math.pow(s, 1.15)), -C.well.depth * s)); }
      pts.push(new THREE.Vector2(0.0001, -C.well.depth));
      const g = trackGeo(new THREE.LatheGeometry(pts, 48));
      g.scale(C.well.rx, 1, C.well.rz); g.translate(w.x, yDeck, w.z);
      return g;
    });
    return { deck, wells, yDeck };
  }

  function lidPocketGeometry(sideX) {
    const pts = [];
    for (let k = 0; k <= 10; k++) { const s = k / 10; pts.push(new THREE.Vector2(Math.max(0.01, 1 - 0.55 * s * s), 0.72 * s)); }
    pts.push(new THREE.Vector2(0.0001, 0.72));
    const g = trackGeo(new THREE.LatheGeometry(pts, 40));
    g.scale(0.95, 1, 0.85); g.translate(sideX, CASE.yP + 0.14, 0.02);
    return g;
  }

  function pillShape(hw, hh, r) {
    const s = new THREE.Shape();
    const rr = Math.min(hw, hh, r), sx = Math.max(0, hw - rr);
    s.moveTo(-sx, -hh); s.lineTo(sx, -hh); s.absarc(sx, 0, rr, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(-sx, hh); s.absarc(-sx, 0, rr, Math.PI / 2, Math.PI * 1.5, false);
    return s;
  }
  function pillHole(hw, hh, r) {
    const p = new THREE.Path();
    const rr = Math.min(hw, hh, r), sx = Math.max(0, hw - rr);
    p.moveTo(-sx, hh); p.lineTo(sx, hh); p.absarc(sx, 0, rr, Math.PI / 2, -Math.PI / 2, true);
    p.lineTo(-sx, -hh); p.absarc(-sx, 0, rr, -Math.PI / 2, Math.PI / 2, true); p.closePath();
    return p;
  }

  function buildCase() {
    const C = CASE;
    const root = new THREE.Group(); root.name = 'X4_Case';
    const spin = new THREE.Group(); root.add(spin);
    const base = new THREE.Group(); base.name = 'X4_CaseBase'; spin.add(base);

    const baseOuter = new THREE.Mesh(ringsGeometry(baseOuterRings(), { capEnd: true, flip: true }), M.caseShell);
    baseOuter.name = 'X4_CaseBaseShell';
    const yRim = C.yP - C.gap / 2;
    const [rdx] = outerInset(yRim), [ddx] = outerInset(yRim - C.deck);
    const rim = new THREE.Mesh(rimGeometry(yRim, rdx, rdx + C.wall), M.caseBaseRim);
    const innerWall = new THREE.Mesh(ringsGeometry([{ d: rdx + C.wall, y: yRim }, { d: ddx + C.wall, y: yRim - C.deck }]), M.caseInner);
    const dw = deckAndWells();
    const deck = new THREE.Mesh(dw.deck, M.caseInner); deck.name = 'X4_CaseDeck';
    const bridgeGeo = trackGeo(new THREE.CapsuleGeometry(0.16, 1.05, 8, 18)); bridgeGeo.rotateX(Math.PI / 2);
    const bridgeMesh = new THREE.Mesh(bridgeGeo, M.caseInner);
    bridgeMesh.scale.set(1.25, 0.55, 1.0); bridgeMesh.position.set(0, dw.yDeck + 0.02, 0);
    base.add(baseOuter, rim, innerWall, deck, bridgeMesh);

    for (const wg of dw.wells) base.add(new THREE.Mesh(wg, M.caseInner));

    // 3 clearly separated 24k gold charging pins per well + dark collar wells + soft contact AO discs
    const pinWellGeo = trackGeo(new THREE.CylinderGeometry(0.056, 0.058, 0.04, 16));
    const pinShaftGeo = trackGeo(new THREE.CylinderGeometry(0.030, 0.032, 0.09, 16));
    const pinDomeGeo = trackGeo(new THREE.SphereGeometry(0.030, 14, 10));
    const pinAoGeo = trackGeo(new THREE.PlaneGeometry(0.19, 0.19)); pinAoGeo.rotateX(-Math.PI * 0.5);
    const pinY = dw.yDeck - C.well.depth * 0.80;
    for (const w of wellCentres) {
      const sgn = Math.sign(w.x || 1);
      for (const [dx, dz] of [[-0.20, -0.10], [0.0, 0.14], [0.20, -0.10]]) {
        const px = w.x + dx * sgn, pz = w.z + dz;
        const ao = new THREE.Mesh(pinAoGeo, M.pinAo); ao.position.set(px, pinY - 0.015, pz); base.add(ao);
        const well = new THREE.Mesh(pinWellGeo, M.pinWell); well.position.set(px, pinY, pz); base.add(well);
        const shaft = new THREE.Mesh(pinShaftGeo, M.pin); shaft.position.set(px, pinY + 0.035, pz); base.add(shaft);
        const dome = new THREE.Mesh(pinDomeGeo, M.pin); dome.position.set(px, pinY + 0.08, pz); base.add(dome);
      }
    }

    // Front exterior wall (never the inner rim / deck): a slim flush-recessed thumb-opening
    // scoop tucked under the lid split, then the thin horizontal status LED bar seated inside
    // a flush dark bezel just below it, facing +Z. Both ride on the outer front wall surface
    // (z = frontZ(y)); their backs stay inside the 0.10 wall thickness, far outside the deck.
    const frontZ = (y) => C.B - outerInset(y)[1];
    const inlayBar = (width, height, y, zScale, proud, mat) => {
      const r = height / 2, halfDepth = r * zScale;
      const m = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(r, Math.max(0.002, width - height), 8, 16)), mat);
      m.rotation.z = Math.PI / 2;
      m.scale.set(1, 1, zScale);
      m.position.set(0, y, frontZ(y) + proud - halfDepth);
      return m;
    };
    const notchMesh = inlayBar(C.notch.w, C.notch.h, C.notch.y, 0.24, 0.0016, M.caseGroove);
    notchMesh.name = 'X4_CaseThumbNotch';
    base.add(notchMesh);
    const ledBezel = inlayBar(C.led.w + 0.044, C.led.h + 0.030, C.led.y, 0.26, 0.0022, M.caseGroove);
    ledBezel.name = 'X4_CaseLEDBezel';
    base.add(ledBezel);
    const ledMesh = inlayBar(C.led.w, C.led.h, C.led.y, 0.38, 0.0042, M.led);
    ledMesh.name = 'X4_CaseLED';
    base.add(ledMesh);

    // Flush matte polymer rear hinge block (NO exposed metal barrel, ZERO pairing button!)
    const hingeBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(C.hinge.w, C.hinge.h, C.hinge.depth)), M.hingeBody);
    hingeBlock.position.set(0, C.yP, -C.B + C.hinge.depth * 0.42); base.add(hingeBlock);

    // High rear extruded brushed stainless USB-C bezel + dark recessed cavity + 12-pin tongue
    const usbGroup = new THREE.Group(); usbGroup.name = 'X4_USBGroup';
    const [, udz] = outerInset(C.usb.y);
    usbGroup.position.set(0, C.usb.y, -(C.B - udz));
    const uhw = C.usb.w * 0.5, uhh = C.usb.h * 0.5, wt = 0.035;
    const usbShape = pillShape(uhw, uhh, uhh);
    usbShape.holes.push(pillHole(uhw - wt, uhh - wt, uhh - wt));
    const bezelGeo = trackGeo(new THREE.ExtrudeGeometry(usbShape, {
      depth: 0.065, bevelEnabled: true, bevelThickness: 0.010, bevelSize: 0.010, bevelSegments: 4, curveSegments: 32,
    }));
    const bp = bezelGeo.attributes.position, buv = new Float32Array(bp.count * 2);
    for (let i = 0; i < bp.count; i++) { buv[i * 2] = bp.getX(i) / (uhw * 2) + 0.5; buv[i * 2 + 1] = bp.getY(i) / (uhh * 2) + 0.5; }
    bezelGeo.setAttribute('uv', new THREE.BufferAttribute(buv, 2));
    const bezel = new THREE.Mesh(bezelGeo, M.portShell);
    bezel.rotation.y = Math.PI; bezel.position.z = 0.048;
    const cavityGeo = trackGeo(new THREE.ShapeGeometry(pillShape(uhw - 0.015, uhh - 0.015, uhh - 0.015), 24));
    cavityGeo.rotateY(Math.PI);
    const cavity = new THREE.Mesh(cavityGeo, M.portCavity); cavity.position.z = 0.036;
    const tW = C.usb.w * 0.66, tH = C.usb.h * 0.28;
    const tongueGeo = trackGeo(new THREE.BoxGeometry(tW, tH, 0.055));
    const tp = tongueGeo.attributes.position, tn = tongueGeo.attributes.normal, tuv = new Float32Array(tp.count * 2);
    for (let i = 0; i < tp.count; i++) {
      const u = (tp.getX(i) + tW * 0.5) / tW;
      let v = (tp.getZ(i) + 0.0275) / 0.055;
      if (Math.abs(tn.getZ(i)) > 0.7) v = ((tp.getY(i) + tH * 0.5) / tH) * 0.24;
      tuv[i * 2] = u; tuv[i * 2 + 1] = 1 - v;
    }
    tongueGeo.setAttribute('uv', new THREE.BufferAttribute(tuv, 2));
    const tongue = new THREE.Mesh(tongueGeo, M.portTongue); tongue.position.z = 0.008;
    usbGroup.add(bezel, cavity, tongue);
    base.add(usbGroup);

    // Hinged upper lid with convex parabolic dome, smooth ABS twin dome pockets & crisp vector SONY
    const lid = new THREE.Group(); lid.name = 'X4_Lid';
    const hingeZ = -C.B + 0.14;
    lid.position.set(0, C.yP, hingeZ); spin.add(lid);
    const lidBody = new THREE.Group(); lidBody.position.set(0, -C.yP, -hingeZ); lid.add(lidBody);
    const lidOuter = new THREE.Mesh(ringsGeometry(lidOuterRings(), { capEnd: true, capRise: 0 }), M.caseShell);
    lidOuter.name = 'X4_LidShell';
    const lidInner = new THREE.Mesh(ringsGeometry(lidOuterRings(C.wall), { capEnd: true, flip: true }), M.caseInner);
    const lidRim = new THREE.Mesh(rimGeometry(C.yP + C.gap / 2, C.wall - C.lidGrow, -C.lidGrow), M.caseRim);

    const lidPlateShape = new THREE.Shape();
    for (let i = 0; i <= 96; i++) { const [px, pz] = planPt(C.A - C.wall + C.lidGrow, C.B - C.wall + C.lidGrow, i / 96); if (i === 0) lidPlateShape.moveTo(px, pz); else lidPlateShape.lineTo(px, pz); }
    for (const sx of [wellCentres[0].x, wellCentres[1].x]) {
      const h = new THREE.Path();
      for (let i = 0; i <= 40; i++) { const a = -(i / 40) * Math.PI * 2; if (i === 0) h.moveTo(sx + Math.cos(a) * 0.95, 0.02 + Math.sin(a) * 0.85); else h.lineTo(sx + Math.cos(a) * 0.95, 0.02 + Math.sin(a) * 0.85); }
      lidPlateShape.holes.push(h);
    }
    const lidPlateG = trackGeo(new THREE.ShapeGeometry(lidPlateShape, 1));
    lidPlateG.rotateX(Math.PI / 2); lidPlateG.translate(0, C.yP + 0.14, 0);
    const lix = lidPlateG.index.array;
    for (let i = 0; i < lix.length; i += 3) { const tmp = lix[i]; lix[i] = lix[i + 2]; lix[i + 2] = tmp; }
    lidPlateG.computeVertexNormals();
    const lidPlate = new THREE.Mesh(lidPlateG, M.casePocket);
    const pocketL = new THREE.Mesh(lidPocketGeometry(wellCentres[1].x), M.casePocket);
    const pocketR = new THREE.Mesh(lidPocketGeometry(wellCentres[0].x), M.casePocket);
    const logoW = C.logo.w, logoH = logoW * 0.25;
    const lidLogo = new THREE.Mesh(conformal(lidOuter, new THREE.Vector3(0, C.H + C.top.dome, C.logo.z), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), logoW, logoH, { n: 12, off: 0.004 }), M.casePrint);
    lidLogo.name = 'X4_CaseLogo';
    lidBody.add(lidOuter, lidInner, lidRim, lidPlate, pocketL, pocketR, lidLogo);

    const anchors = [];
    const seatQuatR = new THREE.Quaternion().setFromRotationMatrix(seatM);
    const mirrorM = new THREE.Matrix4().makeScale(-1, 1, 1);
    const seatQuatL = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().multiplyMatrices(mirrorM, seatM).multiply(mirrorM));
    for (const side of ['R', 'L']) {
      const s = side === 'R' ? 1 : -1;
      const anchor = new THREE.Group(); anchor.name = 'X4_Seat' + side;
      anchor.position.set(seat.pos[0] * s, seat.pos[1], seat.pos[2]);
      anchor.quaternion.copy(side === 'R' ? seatQuatR : seatQuatL);
      base.add(anchor); anchors.push({ node: anchor, y: anchor.position.y, side });
    }
    return { root, spin, base, lid, anchors, parts: { baseOuter, lidOuter, lidInner, rim, lidRim, innerWall, deck, led: ledMesh } };
  }

  // Hero assembly
  const budsRoot = new THREE.Group(); budsRoot.name = 'wf1000xm4_buds';
  const pivotR = new THREE.Group(), pivotL = new THREE.Group();
  pivotR.position.set(...HERO.posR); pivotL.position.set(...HERO.posL); budsRoot.position.y = HERO.dy;
  const budR = buildBud('R'), budL = buildBud('L');
  budR.rotation.set(rad(HERO.rot[0]), rad(HERO.rot[1]), rad(HERO.rot[2]));
  budL.rotation.set(rad(HERO.rot[0]), rad(-HERO.rot[1]), rad(-HERO.rot[2]));
  budR.scale.multiplyScalar(HERO.s); budL.scale.multiplyScalar(HERO.s);
  pivotR.add(budR); pivotL.add(budL);
  for (const [pivot, bud] of [[pivotR, budR], [pivotL, budL]]) {
    pivot.updateMatrixWorld(true);
    const c = new THREE.Box3().setFromObject(bud).getCenter(new THREE.Vector3()).sub(pivot.position);
    c.y = 0; bud.position.sub(c); pivot.position.add(c);
  }
  const pivotRestR = pivotR.position.clone(), pivotRestL = pivotL.position.clone();
  budsRoot.add(pivotR, pivotL);
  const budInvR = new THREE.Matrix4().compose(budR.position, budR.quaternion, budR.scale).invert();
  const budInvL = new THREE.Matrix4().compose(budL.position, budL.quaternion, budL.scale).invert();

  const kase = buildCase();
  kase.root.matrixAutoUpdate = false;
  const caseS = (HERO.caseS * 6.48) / (2 * CASE.A);
  const CASE_REST_MAT = new THREE.Matrix4().makeTranslation(0, HERO.caseDy, 0).multiply(ctx.caseRest).multiply(new THREE.Matrix4().makeScale(caseS, caseS, caseS));
  kase.root.matrix.copy(CASE_REST_MAT);
  for (const an of kase.anchors) {
    const b = buildBud(an.side, true);
    b.userData.inCase = true; b.scale.multiplyScalar(CASE.budSeat.scale);
    b.userData.face.material = M.faceCase; b.userData.shell.material = M.shellCase;
    an.node.add(b); an.bud = b;
  }

  function applyFinish(f) {
    const set = (c, a) => c.setRGB(a[0], a[1], a[2]);
    const isSilver = (f.toneIdx ? f.toneIdx[0] : (f.shell[0] > 0.25 ? 1 : 0)) > 0.5;
    const spTex = isSilver ? T.speckleSilver : T.speckleBlack;
    const sh = f.seatShade[0];
    const spAmt = f.sparkle ? Math.min(f.sparkle[0], 0.06) : (isSilver ? 0.06 : 0.0);
    for (const [mat, rgb, sAmt] of [
      [M.shell, f.shell, spAmt],
      [M.face, f.face, spAmt],
      [M.shellCase, [f.shell[0] * sh, f.shell[1] * sh, f.shell[2] * sh], spAmt * 0.7],
      [M.faceCase, [f.face[0] * sh, f.face[1] * sh, f.face[2] * sh], spAmt * 0.7],
      [M.caseShell, f.caseShell, spAmt],
      [M.caseBaseRim, [f.caseShell[0] * 0.88, f.caseShell[1] * 0.88, f.caseShell[2] * 0.88], spAmt * 0.8],
      [M.hingeBody, f.caseShell, spAmt],
    ]) {
      const u = mat.userData.uniforms;
      set(u.uBaseCol.value, rgb);
      u.uSpeckleAmt.value = sAmt;
      u.uSpeckleTex.value = spTex;
      u.uNormalStr.value = 0.0;
      if (u.uIsFace.value > 0.5) mat.normalScale?.set(0.0, 0.0);
      mat.specularIntensity = 0.50;
      mat.sheenColor.set(isSilver ? '#ece5d8' : '#181a1d');
      mat.sheen = 0.0;
      mat.sheenRoughness = 0.65;
      mat.envMapIntensity = isSilver ? 1.00 : 1.05;
    }
    M.discEdge.color.setRGB(Math.min(1, f.face[0] * 1.15 + 0.01), Math.min(1, f.face[1] * 1.15 + 0.01), Math.min(1, f.face[2] * 1.15 + 0.01));
    M.groove.color.setRGB(f.shell[0] * 0.35, f.shell[1] * 0.35, f.shell[2] * 0.35);
    M.collar.color.setRGB(f.shell[0] * 0.72, f.shell[1] * 0.72, f.shell[2] * 0.72);
    for (const m of [M.metal, M.metalFace]) {
      set(m.color, f.metal);
      m.roughness = 0.78; m.metalness = 0.94;
      m.envMapIntensity = isSilver ? 1.50 : 1.55;
    }
    set(M.slitRim.color, f.slitRim);
    M.slitRim.metalness = 0.94; M.slitRim.roughness = 0.20;
    M.slitRim.envMapIntensity = isSilver ? 1.38 : 1.45;
    set(M.print.color, f.print);
    set(M.casePrint.color, f.casePrint);
    set(M.tip.userData.uniforms.uTipCol.value, f.tip);
    M.tip.sheen = 0.0; M.tip.sheenRoughness = 0.65;
    M.tip.sheenColor.set(isSilver ? '#ece7dc' : '#181a1d');
    M.tip.normalScale?.set(isSilver ? 0.30 : 0.0, isSilver ? 0.30 : 0.0);
    M.tip.envMapIntensity = isSilver ? 0.65 : 0.95;
    set(M.caseInner.color, f.caseInner);
    M.caseInner.specularIntensity = isSilver ? 0.34 : 0.22;
    M.caseInner.clearcoat = isSilver ? 0.13 : 0.10;
    M.casePocket.color.setRGB(f.caseInner[0] * (isSilver ? 0.94 : 0.80), f.caseInner[1] * (isSilver ? 0.94 : 0.80), f.caseInner[2] * (isSilver ? 0.94 : 0.80));
    M.caseRecess.color.setRGB(f.caseShell[0] * 0.45, f.caseShell[1] * 0.45, f.caseShell[2] * 0.45);
    M.caseGroove.color.setRGB(f.caseShell[0] * 0.14, f.caseShell[1] * 0.14, f.caseShell[2] * 0.14);
    set(M.caseRim.color, f.seam || [f.caseInner[0] * 0.75, f.caseInner[1] * 0.75, f.caseInner[2] * 0.75]);
    set(M.pinWell.color, f.pinWell || [f.caseInner[0] * 0.65, f.caseInner[1] * 0.65, f.caseInner[2] * 0.65]);
    set(M.portShell.color, f.usbBezel || [0.45, 0.45, 0.46]);
    set(M.led.color, f.ledOff || [0.05, 0.05, 0.06]);
    M.print.metalness = isSilver ? 0.58 : 0.64;
    M.print.roughness = isSilver ? 0.28 : 0.24;
    M.print.envMapIntensity = isSilver ? 0.78 : 1.00;
    M.casePrint.metalness = isSilver ? 0.42 : 0.62;
    M.casePrint.roughness = isSilver ? 0.34 : 0.28;
    M.casePrint.envMapIntensity = isSilver ? 0.45 : 0.60;
  }

  const finishCopy = makeFinishCopy ? makeFinishCopy(FINISHES, KEYS) : (name, from) => {
    const src = from || FINISHES[name] || FINISHES.black;
    return Object.fromEntries(KEYS.map((k) => [k, src[k].slice()]));
  };

  // Pose & continuous 3D unpack/pack choreography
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
      budsRoot.visible = st.model === 'buds'; kase.root.visible = st.model === 'case';
      return;
    }
    const p = clamp01(st.caseProgress);
    if (p <= 0.0005) {
      kase.root.visible = false; kase.root.matrix.copy(CASE_REST_MAT);
      pivotR.position.copy(pivotRestR); pivotR.rotation.set(0, a, 0); pivotR.scale.set(1, 1, 1);
      pivotL.position.copy(pivotRestL); pivotL.rotation.set(0, -a, 0); pivotL.scale.set(1, 1, 1);
      budsRoot.visible = true;
      return;
    }
    if (p >= 0.72) {
      const lidT = smooth(clamp01((1 - p) / 0.28));
      kase.root.matrix.copy(CASE_REST_MAT); kase.spin.rotation.y = a; kase.lid.rotation.x = -LID_OPEN * lidT;
      for (const an of kase.anchors) { an.node.position.y = an.y - CASE.budSeat.drop * (1 - Math.min(1, lidT * 1.6)) + (pair[an.side] || 0); an.node.visible = true; }
      kase.root.visible = true; budsRoot.visible = false;
      return;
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
      pivot.position.y += arcSin * (isR ? 1.45 : 0.70);
      pivot.position.z += arcSin * (isR ? -0.40 : 0.90);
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
    FINISHES,
    KEYS,
    finishCopy,
    applyFinish,
    applyPose,
    LID_OPEN,
    ready,
    M,
    BUD,
    CASE,
    BH,
    pair,
    caseInside,
    dispose() {
      T.dispose();
      for (const g of ownGeos) g?.dispose?.();
      for (const m of Object.values(M)) m?.dispose?.();
    },
  };
}
