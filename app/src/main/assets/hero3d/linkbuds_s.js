// SunPods hero: Sony LinkBuds S (WF-LS900N / YY2950) earbuds and charging case.
//
// Powered by Blender 4.5 CAD/Voxel/Boolean Draco GLBs with OptiX Cycles GPU-baked 1024px AO:
//   - ./linkbuds_s/linkbuds_s_bud.glb  (L base bud mirrored to R; smooth puck-to-comma shell, 3 gold pads, vertical IR pill,
//                                       L-only tactile dot, inner L/R + YY2950 print, 12.5-cycle mic dome, emerald inner tip core)
//   - ./linkbuds_s/linkbuds_s_case.glb (60.0 x 42.8 x 27.6 mm pill case, thin 1.4 mm rim, crisp peanut domes, solid hinge bridge,
//                                       zero-leak equator baffle, flush USB-C + tongue, frosted front LED, debossed SONY, bottom print)
// 5 official colorways: black, white, ecru, blue (Earth Blue semi-gloss cap + satin case anisotropic marble), violet (lavender marble).

const BUD_GLB_URL = new URL('./linkbuds_s/linkbuds_s_bud.glb', import.meta.url).href;
const CASE_GLB_URL = new URL('./linkbuds_s/linkbuds_s_case.glb', import.meta.url).href;

const FINISHES = {
  black: {
    // P1-4: Warm-neutral Sony charcoal recycled-ABS matte matching rtings_design-large.jpg & sonyus_103648.webp
    cap: [0.058, 0.057, 0.057],
    body: [0.030, 0.030, 0.031],
    tip: [0.024, 0.025, 0.027],
    stemRing: [0.002, 0.105, 0.068],
    micMesh: [0.065, 0.066, 0.070],
    print: [0.012, 0.013, 0.015],
    caseShell: [0.052, 0.051, 0.051],
    caseInner: [0.024, 0.024, 0.026],
    casePrint: [0.004, 0.004, 0.006],
    botPrint: [0.16, 0.165, 0.175],
    usbBezel: [0.22, 0.23, 0.25],
    ledOff: [0.155, 0.160, 0.170],
    marbleMix: [0.0, 0.0, 0.0],
    marbleDeep: [0.036, 0.105, 0.285],
    marbleMid: [0.072, 0.175, 0.410],
    marbleLight: [0.22, 0.36, 0.62],
    capRough: [0.68, 0.01, 0.55],
    caseRough: [0.68, 0.01, 0.55],
  },
  white: {
    // P1-5: Crisp warm Sony chalk-white (never light grey!) + bright silver-grey mic mesh
    cap: [0.90, 0.895, 0.875],
    body: [0.84, 0.835, 0.815],
    tip: [0.82, 0.815, 0.800],
    stemRing: [0.46, 0.51, 0.48],
    micMesh: [0.78, 0.77, 0.75],
    print: [0.20, 0.205, 0.215],
    caseShell: [0.90, 0.895, 0.875],
    caseInner: [0.78, 0.775, 0.755],
    casePrint: [0.20, 0.205, 0.215],
    botPrint: [0.42, 0.42, 0.41],
    usbBezel: [0.58, 0.59, 0.62],
    ledOff: [0.40, 0.41, 0.42],
    marbleMix: [0.0, 0.0, 0.0],
    marbleDeep: [0.84, 0.84, 0.82],
    marbleMid: [0.90, 0.895, 0.875],
    marbleLight: [0.95, 0.95, 0.93],
    capRough: [0.62, 0.03, 0.50],
    caseRough: [0.56, 0.03, 0.46],
  },
  ecru: {
    // P1-2: Warm creamy Sony Ecru + warm taupe-silver mic mesh
    cap: [0.70, 0.645, 0.552],
    body: [0.60, 0.548, 0.462],
    tip: [0.62, 0.570, 0.482],
    stemRing: [0.36, 0.33, 0.28],
    micMesh: [0.62, 0.56, 0.48],
    print: [0.18, 0.155, 0.125],
    caseShell: [0.70, 0.645, 0.552],
    caseInner: [0.56, 0.512, 0.432],
    casePrint: [0.18, 0.155, 0.125],
    botPrint: [0.32, 0.29, 0.24],
    usbBezel: [0.56, 0.54, 0.50],
    ledOff: [0.30, 0.28, 0.25],
    marbleMix: [0.0, 0.0, 0.0],
    marbleDeep: [0.64, 0.58, 0.49],
    marbleMid: [0.70, 0.645, 0.552],
    marbleLight: [0.80, 0.74, 0.65],
    capRough: [0.64, 0.03, 0.52],
    caseRough: [0.54, 0.04, 0.44],
  },
  blue: {
    // P0-8: Authentic Sony Earth Blue (rich denim-cobalt #4872AD, glossy marbled bud cap + silky marbled case + deep navy interior!)
    cap: [0.068, 0.165, 0.395],
    body: [0.026, 0.068, 0.185],
    tip: [0.075, 0.175, 0.405],
    stemRing: [0.032, 0.080, 0.205],
    micMesh: [0.042, 0.100, 0.245],
    print: [0.015, 0.038, 0.110],
    caseShell: [0.065, 0.160, 0.385],
    caseInner: [0.016, 0.042, 0.120],
    casePrint: [0.014, 0.034, 0.105],
    botPrint: [0.05, 0.10, 0.24],
    usbBezel: [0.32, 0.36, 0.42],
    ledOff: [0.22, 0.25, 0.29],
    marbleMix: [1.0, 1.0, 1.0],
    marbleDeep: [0.036, 0.105, 0.285],
    marbleMid: [0.072, 0.175, 0.410],
    marbleLight: [0.22, 0.36, 0.62],
    capRough: [0.24, 0.64, 0.14],
    caseRough: [0.46, 0.10, 0.36],
  },
  violet: {
    // P0-8: Authentic Sony Olivia Rodrigo Violet (richer deep violet satin-gloss marbled resin, zero wet mirror wash!)
    cap: [0.16, 0.075, 0.32],
    body: [0.085, 0.038, 0.18],
    tip: [0.13, 0.068, 0.25],
    stemRing: [0.08, 0.04, 0.16],
    micMesh: [0.14, 0.08, 0.26],
    print: [0.055, 0.026, 0.11],
    caseShell: [0.17, 0.082, 0.34],
    caseInner: [0.075, 0.034, 0.17],
    casePrint: [0.055, 0.026, 0.11],
    botPrint: [0.14, 0.09, 0.22],
    usbBezel: [0.34, 0.32, 0.40],
    ledOff: [0.22, 0.19, 0.26],
    marbleMix: [0.92, 0.92, 0.92],
    marbleDeep: [0.075, 0.030, 0.18],
    marbleMid: [0.17, 0.082, 0.34],
    marbleLight: [0.36, 0.22, 0.54],
    capRough: [0.32, 0.36, 0.22],
    caseRough: [0.48, 0.08, 0.38],
  },
};

const KEYS = Object.keys(FINISHES.black);

// Matches official Sony WF-LS900N hero pair (rtings_design-large.jpg & sonyus_103645.webp):
// Left bud (budL) on left with tip pointing left (-X) & forward SONY/mic;
// Right bud (budR) on right with tip pointing right (+X) & forward SONY/mic!
const HERO0 = {
  posL: [-1.36, 0.16, -0.14],
  posR: [1.32, -0.14, 0.18],
  rotL: [-8, 22, 10],
  rotR: [8, -22, -10],
  scale: 1.44,
  dy: 0.02,
  caseDy: -0.04,
};

const CASE0 = {
  A: 3.00,
  lidOpenDeg: 98,
  budSeat: { pos: [1.22, 2.42, 0.04], scale: 1.05 },
};

/* Official Sony Clarendon slab-serif wordmark (5.6818 : 1 vector outlines). */
const SONY_WM_PATH = "M 456 225.3 C 409.6 225.3 366.6 211.5 337.9 185.7 C 327.7 176.5 319.5 165.2 314 152.5 C 308.4 139.9 305.6 126.3 305.8 112.5 C 305.8 98.8 308.6 85.2 314.1 72.6 C 319.7 60.1 327.8 48.8 337.9 39.6 C 364.5 15.4 411.6 0 456 0 C 505.1 0 544.4 12.4 574.4 39.6 C 584.5 48.8 592.6 60.1 598 72.7 C 603.5 85.2 606.2 98.8 606.1 112.5 C 606 126.2 603.2 139.7 597.7 152.3 C 592.3 164.9 584.4 176.2 574.4 185.7 C 546.4 211.6 502.5 225.3 456 225.3 L 456 195.6 C 480.6 195.6 503.4 187.1 519.4 171.3 C 535.3 155.4 542.6 136.1 542.6 112.4 C 542.6 89.7 534.6 68.5 519.4 53.5 C 503.7 38 480.3 29.3 456 29.3 C 431.7 29.3 408.3 37.9 392.5 53.5 C 377.3 68.5 369.5 89.8 369.5 112.4 C 369.3 123.2 371.2 134 375.1 144.1 C 379.1 154.2 385 163.5 392.5 171.3 C 408.3 187 431.6 195.6 456 195.6 L 456 225.3 Z M 117.1 0 C 92.3 0 64.1 4.7 40.3 15.4 C 18.1 25.3 0 41.2 0 67.7 C 0 74.5 1.3 81.4 3.8 87.7 C 6.3 94.1 10 100 14.7 105 C 21.1 110.9 31.5 121 58.6 126.9 C 70.7 129.5 96.6 133.6 122.4 136.3 C 148.1 139 173.1 141.4 183.4 144.2 C 191.5 146.3 205.2 149.1 205.2 164.4 C 205.2 179.8 190.8 184.4 188.3 185.4 C 185.8 186.4 168.5 194.3 137.4 194.3 C 127.1 194 116.9 193 106.7 191.3 C 96.6 189.5 86.6 187.1 76.8 183.9 C 65.2 179.8 53 174.3 41.7 160.5 C 39.4 157.2 37.6 153.7 36.4 149.9 C 35.2 146.1 34.5 142.2 34.4 138.2 L 6.2 138.2 L 6.2 217.1 L 37.5 217.1 L 37.5 206.4 C 37.5 204.8 38.4 203.3 39.8 202.5 C 41.2 201.7 42.9 201.7 44.3 202.6 C 51.7 205.8 59.2 208.6 66.8 211.1 C 74.5 213.6 82.2 215.7 90.1 217.4 C 106.5 220.8 117.1 223.3 137.5 223.3 C 148.3 223.5 159.1 222.8 169.7 221.3 C 180.4 219.8 190.9 217.5 201.2 214.3 C 208 212.4 214.6 209.9 221 206.8 C 227.3 203.6 233.4 199.9 239 195.6 C 245.4 190.8 250.5 184.5 254 177.3 C 257.5 170.1 259.3 162.1 259.3 154.1 C 259.3 146.6 257.9 139.1 255.1 132.1 C 252.3 125.1 248.1 118.7 242.9 113.3 C 240 110.5 236.8 107.9 233.4 105.6 C 230 103.3 226.4 101.2 222.7 99.5 C 218.7 97.7 214.6 96.1 210.5 94.6 C 206.3 93.2 202.1 91.9 197.8 90.9 C 181.6 86.9 145.2 81.9 127.7 80.2 C 109.4 78.3 77.7 75.6 65 71.7 C 61.2 70.5 53.4 66.8 53.4 57.7 C 53.4 51.3 57 45.8 64 41.3 C 75.3 34.3 97.9 29.9 121.6 29.9 C 133 29.8 144.4 30.8 155.6 33 C 166.8 35.2 177.8 38.5 188.3 43 C 191.1 44.2 193.9 45.6 196.6 47.2 C 199.2 48.8 201.8 50.5 204.2 52.4 C 208.1 55.8 211.5 59.8 214.2 64.2 C 216.8 68.7 218.7 73.5 219.8 78.6 L 245.1 78.6 L 245.1 10 L 216.9 10 L 216.9 17.9 C 216.9 20.5 214.4 23.9 209.3 21.1 C 196.6 14.5 160.9 0.2 117.1 0 Z M 735.3 12.6 L 873 136.8 L 871.6 53.2 C 871.4 42.2 869.4 37.6 857.5 37.6 L 831.7 37.6 L 831.7 12.6 L 949.4 12.6 L 949.4 37.6 L 924.2 37.6 C 912.1 37.6 911.4 41.5 911.2 53.2 L 913.3 212.9 L 873 212.9 L 714.4 71.5 L 714.4 171.9 C 714.5 182.8 715.1 187.9 726.3 187.9 L 754.5 187.9 L 754.5 212.9 L 639 212.9 L 639 187.9 L 666.1 187.9 C 676.1 187.9 675.7 178.3 675.7 171.3 L 675.7 54.1 C 675.7 46.4 674.7 37.6 658.8 37.6 L 636.9 37.6 L 636.9 12.6 L 735.3 12.6 Z M 1083.8 187.9 C 1084.9 187.9 1086.1 187.8 1087.3 187.8 C 1088.4 187.7 1089.6 187.6 1090.7 187.4 C 1091.9 187.1 1093 186.5 1094 185.6 C 1094.9 184.8 1095.7 183.8 1096.2 182.6 C 1096.3 181.7 1096.5 180.8 1096.6 179.9 C 1096.7 179 1096.7 178.1 1096.7 177.2 L 1096.7 137.7 C 1096.7 136.3 1096.7 136.3 1095 134.2 C 1093.3 132.1 1022.9 52.3 1019.7 48.7 C 1015.7 44.4 1008.7 37.6 998 37.6 L 973.6 37.6 L 973.6 12.6 L 1111.6 12.6 L 1111.6 37.6 L 1094.9 37.6 C 1091.1 37.6 1088.5 41.2 1091.8 45.3 C 1091.8 45.3 1138.3 100.8 1138.7 101.4 C 1139.1 102 1139.5 102.1 1140.1 101.6 C 1140.7 101 1187.7 45.8 1188 45.3 C 1189.2 43.8 1189.3 41.8 1188.5 40.1 C 1187.6 38.5 1185.8 37.5 1183.9 37.6 L 1166.9 37.6 L 1166.9 12.6 L 1280 12.6 L 1280 37.6 L 1254.7 37.6 C 1245.6 37.6 1241.9 39.3 1234.9 47.1 L 1158.8 134 C 1158.4 134.5 1158.1 135.1 1158 135.7 C 1157.8 136.4 1157.8 137 1157.9 137.7 L 1157.9 177.2 C 1157.9 178.1 1157.9 179 1158 179.9 C 1158.1 180.8 1158.2 181.7 1158.4 182.6 C 1158.9 183.8 1159.7 184.8 1160.6 185.6 C 1161.5 186.4 1162.6 187.1 1163.8 187.4 C 1165 187.6 1166.1 187.7 1167.3 187.8 C 1168.4 187.8 1169.6 187.9 1170.7 187.9 L 1196.6 187.9 L 1196.6 212.9 L 1059.3 212.9 L 1059.3 187.9 L 1083.8 187.9 Z";
const SONY_WM_W = 1280;
const SONY_WM_H = 225.28;

function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

function createSonyWordmarkTexture(THREE, flipU = false, debossBump = false) {
  const w = 1024, h = 256;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  if (debossBump) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.clearRect(0, 0, w, h);
  }
  ctx.save();
  if (flipU) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  const padX = w * 0.08;
  const scale = (w - padX * 2) / SONY_WM_W;
  const drawH = SONY_WM_H * scale;
  ctx.translate(padX, (h - drawH) * 0.5);
  ctx.scale(scale, scale);
  if (debossBump) {
    ctx.filter = 'blur(3.5px)';
    ctx.fillStyle = '#181818';
  } else {
    ctx.fillStyle = '#ffffff';
  }
  if (typeof Path2D !== 'undefined') {
    ctx.fill(new Path2D(SONY_WM_PATH));
  } else {
    ctx.font = '700 210px Georgia, serif';
    ctx.fillText('SONY', 40, 195);
  }
  ctx.restore();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = debossBump ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// P0-2: True 1:1 circular ~1.85 mm L/R badges + crisp tight-leaded YY2950 / 5 V ⎓ / CHINA (both light-ink & dark-ink modes!)
function createInnerPrintTexture(THREE, side = 'L', flipUForMirroredMesh = false, darkInk = false) {
  const w = 512, h = 314;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  if (flipUForMirroredMesh) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  const isR = side === 'R';
  const badgeX = isR ? w * 0.18 : w * 0.82;
  const badgeY = h * 0.48;
  const badgeR = 44;

  ctx.beginPath();
  ctx.arc(badgeX, badgeY, badgeR, 0, Math.PI * 2);
  ctx.fillStyle = isR ? '#c94328' : (darkInk ? '#5e646c' : '#6c727a');
  ctx.fill();

  // Knock out transparent L / R glyph so underlying bud shell color shows through natively!
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000000';
  ctx.font = '700 62px "Helvetica Neue", "Inter", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isR ? 'R' : 'L', badgeX, badgeY + 3);
  ctx.restore();

  const textX = isR ? w * 0.55 : w * 0.45;
  ctx.save();
  ctx.translate(textX, 0);
  ctx.scale(0.88, 1.0);
  ctx.fillStyle = darkInk ? 'rgba(48, 52, 58, 0.64)' : 'rgba(205, 212, 222, 0.72)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 48px "Helvetica Neue", "Inter", Arial, sans-serif';
  ctx.fillText('YY2950', 0, h * 0.24);

  ctx.font = '500 40px "Helvetica Neue", "Inter", Arial, sans-serif';
  ctx.fillText('5 V', -36, h * 0.50);
  const dx = 8, dy = h * 0.44;
  ctx.fillRect(dx, dy, 54, 5.2);
  ctx.fillRect(dx, dy + 13, 13, 5.2);
  ctx.fillRect(dx + 20.5, dy + 13, 13, 5.2);
  ctx.fillRect(dx + 41, dy + 13, 13, 5.2);

  ctx.font = '500 36px "Helvetica Neue", "Inter", Arial, sans-serif';
  ctx.fillText('CHINA', 0, h * 0.74);
  ctx.restore();
  ctx.restore();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// P1-5: Vector SONY_WM_PATH + true IEC DC symbol on underside regulatory print!
function createCaseBottomPrintTexture(THREE) {
  const w = 512, h = 204;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.72;
  ctx.save();
  const sw = 176, sc = sw / SONY_WM_W, sh = SONY_WM_H * sc;
  ctx.translate((w - sw) * 0.5, h * 0.24 - sh * 0.5);
  ctx.scale(sc, sc);
  if (typeof Path2D !== 'undefined') ctx.fill(new Path2D(SONY_WM_PATH));
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 26px "Helvetica Neue", "Inter", Arial, sans-serif';
  ctx.fillText('YY2950    5 V', w * 0.36, h * 0.62);
  const ix = w * 0.555, iy = h * 0.58;
  ctx.fillRect(ix, iy, 36, 3.5);
  ctx.fillRect(ix, iy + 9, 9, 3.5);
  ctx.fillRect(ix + 13.5, iy + 9, 9, 3.5);
  ctx.fillRect(ix + 27, iy + 9, 9, 3.5);
  ctx.fillText('0.33 A', w * 0.73, h * 0.62);
  ctx.font = '500 22px "Helvetica Neue", "Inter", Arial, sans-serif';
  ctx.fillText('Sony Corporation   Made in China', w * 0.5, h * 0.84);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

// P0-4 & P1-1: Seamless 3D triplanar resin micro-grain + soft silky diffuse smoke marble (masked OFF on bud inner deck!)
const SHELL_SHADER_PARS = /* glsl */`
uniform float uLbsMarble;
uniform float uLbsMarbleScale;
uniform float uLbsMaskInner;
uniform vec3 uMarbleDeep;
uniform vec3 uMarbleMid;
uniform vec3 uMarbleLight;
float lbsHash3(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float lbsNoise3(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(lbsHash3(i + vec3(0,0,0)), lbsHash3(i + vec3(1,0,0)), f.x),
        mix(lbsHash3(i + vec3(0,1,0)), lbsHash3(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(lbsHash3(i + vec3(0,0,1)), lbsHash3(i + vec3(1,0,1)), f.x),
        mix(lbsHash3(i + vec3(0,1,1)), lbsHash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float lbsFbm(vec3 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * lbsNoise3(p); p = p * 2.04 + vec3(7.1, 3.7, 5.3); a *= 0.5; }
  return s;
}
`;

const SHELL_COLOR_AFTER = /* glsl */`
{
  // P1-4: Tactile Sony recycled-ABS micro-speckle on non-marbled matte finishes
  float matteW = 1.0 - uLbsMarble * 0.75;
  float gFine = (lbsNoise3(vObjPos * 136.0) - 0.5) * 0.072 * matteW;
  float gSpec = smoothstep(0.76, 0.95, lbsNoise3(vObjPos * 182.0 + vec3(4.2))) * 0.068 * matteW;
  diffuseColor.rgb = max(diffuseColor.rgb * (1.0 + gFine) + vec3(gSpec * 0.018), vec3(0.002));
  if (uLbsMarble > 0.01) {
    // P0-8: Delicate wispy translucent resin veins sweeping organically across cobalt/violet (zero camo blobs!)
    // Masked cleanly OFF on bud inner deck (vObjPos.z < -0.18 in glTF coords) so inner YY2950 print stays crisp!
    float outerMask = mix(1.0, smoothstep(-0.22, -0.02, vObjPos.z), uLbsMaskInner);
    vec3 pBase = vObjPos * uLbsMarbleScale;
    vec3 pFlow = vec3(pBase.x * 0.95, pBase.y * 0.48, pBase.z * 0.95);
    vec3 warp = vec3(
      lbsFbm(pFlow + vec3(1.7, 9.2, 4.3)),
      lbsFbm(pFlow + vec3(8.3, 2.8, 6.1)),
      lbsFbm(pFlow + vec3(3.4, 5.9, 1.2))
    );
    float mBase = lbsFbm(pFlow * 1.10 + warp * 1.85);
    float fStreak = lbsFbm(vec3(pBase.x * 1.65, pBase.y * 0.62, pBase.z * 1.45) + warp * 2.45);
    float ridge = pow(1.0 - abs(fStreak * 2.0 - 1.0), 2.5);
    float wisp = smoothstep(0.28, 0.90, ridge * 0.75 + mBase * 0.25);
    vec3 resin = mix(uMarbleDeep, uMarbleMid, smoothstep(0.20, 0.80, mBase));
    resin = mix(resin, uMarbleLight, clamp(wisp * 0.42, 0.0, 0.44));
    diffuseColor.rgb = mix(diffuseColor.rgb, resin, uLbsMarble * outerMask);
  }
}
`;

const MICRO_BUMP_AFTER = /* glsl */`
{
  float h = lbsNoise3(vObjPos * 135.0);
  float bumpAmp = 0.00068 * mix(1.0, 0.12, uLbsMarble);
  normal = bumpNormal(vViewPosition, normal, h, bumpAmp);
}
`;

// Mask clearcoat & gloss OFF on bud inner deck for Earth Blue / Violet so inner face stays clean satin cobalt!
const CAP_INNER_ROUGH_AFTER = /* glsl */`
{
  if (uLbsMaskInner > 0.5 && uLbsMarble > 0.01) {
    float outerM = smoothstep(-0.22, -0.02, vObjPos.z);
    roughnessFactor = mix(0.56, roughnessFactor, outerM);
  }
}
`;

const DIRECT_AO_AFTER = /* glsl */`
#ifdef USE_AOMAP
{
  float spAo = (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0;
  reflectedLight.directDiffuse *= mix(1.0, spAo, 0.62);
  reflectedLight.directSpecular *= mix(1.0, spAo, 0.48);
}
#endif
`;

function mirrorGroupX(THREE, srcGroup, logoMatR, innerPrintMatR) {
  const dst = srcGroup.clone(true);
  dst.traverse((o) => {
    if (o !== dst) {
      o.position.x = -o.position.x;
      o.quaternion.set(o.quaternion.x, -o.quaternion.y, -o.quaternion.z, o.quaternion.w);
    }
    // P1-1: Raised tactile dot exists ONLY on the Left (L) bud!
    if (o.name === 'LBS_TactileDot') {
      o.visible = false;
    }
    if (!o.isMesh || !o.geometry) return;
    const g = o.geometry.clone();
    const pos = g.getAttribute('position');
    const norm = g.getAttribute('normal');
    for (let i = 0; i < pos.count; i++) {
      pos.setX(i, -pos.getX(i));
      if (norm) norm.setX(i, -norm.getX(i));
    }
    pos.needsUpdate = true;
    if (norm) norm.needsUpdate = true;
    if (g.index) {
      const idx = g.index.array;
      for (let i = 0; i < idx.length; i += 3) {
        const t = idx[i + 1];
        idx[i + 1] = idx[i + 2];
        idx[i + 2] = t;
      }
      g.index.needsUpdate = true;
    } else {
      const attrs = Object.values(g.attributes);
      for (let i = 0; i < pos.count; i += 3) {
        for (const a of attrs) {
          for (let k = 0; k < a.itemSize; k++) {
            const tmp = a.array[(i + 1) * a.itemSize + k];
            a.array[(i + 1) * a.itemSize + k] = a.array[(i + 2) * a.itemSize + k];
            a.array[(i + 2) * a.itemSize + k] = tmp;
          }
        }
      }
      for (const a of attrs) a.needsUpdate = true;
    }
    g.computeBoundingBox();
    g.computeBoundingSphere();
    o.geometry = g;
    if (o.name === 'LBS_BudLogo' && logoMatR) {
      o.material = logoMatR;
    } else if (o.name === 'LBS_InnerPrint' && innerPrintMatR) {
      o.material = innerPrintMatR;
    }
  });
  return dst;
}

export function createLinkBudsS(ctx) {
  const { THREE, loader, smooth, patched } = ctx;
  const rad = (d) => d * Math.PI / 180;
  const loadGltf = (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej));

  const ownTextures = [];
  const ownGeos = [];
  const ownMats = [];
  const trackTex = (t) => { ownTextures.push(t); return t; };
  const trackMat = (m) => { ownMats.push(m); return m; };

  // P0-3: glTF flips V on export, so flipY=false keeps S-O-N-Y 100% forward (never mirrored!) with letter tops toward touch cap!
  const sonyTexL = trackTex(createSonyWordmarkTexture(THREE, false, false));
  sonyTexL.flipY = false;
  sonyTexL.needsUpdate = true;
  const sonyTexR = trackTex(createSonyWordmarkTexture(THREE, true, false));
  sonyTexR.flipY = false;
  sonyTexR.needsUpdate = true;
  const caseSonyTex = trackTex(createSonyWordmarkTexture(THREE, false, false));
  caseSonyTex.flipY = false;
  caseSonyTex.needsUpdate = true;
  const caseSonyBump = trackTex(createSonyWordmarkTexture(THREE, false, true));
  caseSonyBump.flipY = false;
  caseSonyBump.needsUpdate = true;

  // P0-2: Light-ink inner print for dark shells (black/blue/violet) + dark-ink inner print for light shells (white/ecru)!
  const innerPrintTexLLight = trackTex(createInnerPrintTexture(THREE, 'L', false, false));
  const innerPrintTexRLight = trackTex(createInnerPrintTexture(THREE, 'R', true, false));
  const innerPrintTexLDark = trackTex(createInnerPrintTexture(THREE, 'L', false, true));
  const innerPrintTexRDark = trackTex(createInnerPrintTexture(THREE, 'R', true, true));
  const caseBottomPrintTex = trackTex(createCaseBottomPrintTexture(THREE));

  const uMarbleCap = {
    uLbsMarble: { value: 0.0 },
    uLbsMarbleScale: { value: 1.55 },
    uLbsMaskInner: { value: 1.0 },
    uMarbleDeep: { value: new THREE.Color(0.095, 0.215, 0.495) },
    uMarbleMid: { value: new THREE.Color(0.185, 0.355, 0.655) },
    uMarbleLight: { value: new THREE.Color(0.38, 0.54, 0.78) },
  };
  const uMarbleCase = {
    uLbsMarble: { value: 0.0 },
    uLbsMarbleScale: { value: 0.60 },
    uLbsMaskInner: { value: 0.0 },
    uMarbleDeep: { value: new THREE.Color(0.095, 0.215, 0.495) },
    uMarbleMid: { value: new THREE.Color(0.185, 0.355, 0.655) },
    uMarbleLight: { value: new THREE.Color(0.38, 0.54, 0.78) },
  };
  const uMarbleNone = {
    uLbsMarble: { value: 0.0 },
    uLbsMarbleScale: { value: 1.0 },
    uLbsMaskInner: { value: 0.0 },
    uMarbleDeep: { value: new THREE.Color(0, 0, 0) },
    uMarbleMid: { value: new THREE.Color(0, 0, 0) },
    uMarbleLight: { value: new THREE.Color(0, 0, 0) },
  };

  const MATS = {
    cap: null,
    body: null,
    micMesh: null,
    tip: null,
    stemRing: null,
    bore: null,
    gold: null,
    sensor: null,
    budLogoL: null,
    budLogoR: null,
    innerPrintL: null,
    innerPrintR: null,
    caseShell: null,
    caseInner: null,
    caseDark: null,
    caseLogo: null,
    botPrint: null,
    usbBezel: null,
    led: null,
  };

  function upgradeMaterial(orig, isCase = false) {
    const name = (orig && orig.name) || '';
    if (name === 'MAT_LBS_BudLogo' || name === 'MAT_LBS_CaseLogo') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name,
        color: 0xffffff,
        map: isCase ? caseSonyTex : sonyTexL,
        bumpMap: isCase ? caseSonyBump : null,
        bumpScale: isCase ? 0.026 : 0.0,
        transparent: true,
        alphaTest: 0.14,
        opacity: isCase ? 0.94 : 0.92,
        roughness: 0.54,
        metalness: 0.04,
        specularIntensity: 0.14,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }), isCase ? 'lbs-case-logo-v2' : 'lbs-bud-logo-v2', {}, {}, { vertex: false, rim: false, aces: true }));
      if (isCase) MATS.caseLogo = m; else MATS.budLogoL = m;
      return m;
    }

    if (name === 'MAT_LBS_InnerPrint') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name,
        color: 0xffffff,
        map: innerPrintTexLLight,
        transparent: true,
        alphaTest: 0.08,
        opacity: 0.96,
        roughness: 0.56,
        metalness: 0.0,
        specularIntensity: 0.12,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }), 'lbs-inner-print', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.innerPrintL = m;
      return m;
    }

    if (name === 'MAT_LBS_BottomPrint') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name,
        color: 0xffffff,
        map: caseBottomPrintTex,
        transparent: true,
        alphaTest: 0.08,
        opacity: 0.42,
        roughness: 0.62,
        metalness: 0.0,
        specularIntensity: 0.08,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }), 'lbs-bot-print', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.botPrint = m;
      return m;
    }

    const isShell = name === 'MAT_LBS_Cap' || name === 'MAT_LBS_Body' || name === 'MAT_LBS_CaseShell';
    const m = trackMat(new THREE.MeshPhysicalMaterial({
      name,
      color: orig?.color ? orig.color.clone() : new THREE.Color(0.08, 0.085, 0.095),
      map: orig?.map || null,
      aoMap: orig?.aoMap || null,
      aoMapIntensity: orig?.aoMap ? 0.85 : 0.0,
      roughness: orig?.roughness ?? 0.62,
      metalness: orig?.metalness ?? 0.0,
      ior: 1.48,
      specularIntensity: 0.42,
      clearcoat: 0.0,
    }));

    if (name === 'MAT_LBS_Cap') {
      m.roughness = 0.66; m.clearcoat = 0.02; m.clearcoatRoughness = 0.55; m.specularIntensity = 0.30; m.envMapIntensity = 0.42;
      patched(m, 'lbs-cap-v9', uMarbleCap, { pars: SHELL_SHADER_PARS, after: { color_fragment: SHELL_COLOR_AFTER, roughnessmap_fragment: CAP_INNER_ROUGH_AFTER, normal_fragment_maps: MICRO_BUMP_AFTER, aomap_fragment: DIRECT_AO_AFTER } }, { vertex: true, rim: false, aces: true });
      MATS.cap = m;
    } else if (name === 'MAT_LBS_Body') {
      m.roughness = 0.64; m.clearcoat = 0.03; m.clearcoatRoughness = 0.52;
      patched(m, 'lbs-body-v8', uMarbleNone, { pars: SHELL_SHADER_PARS, after: { color_fragment: SHELL_COLOR_AFTER, normal_fragment_maps: MICRO_BUMP_AFTER, aomap_fragment: DIRECT_AO_AFTER } }, { vertex: true, rim: false, aces: true });
      MATS.body = m;
    } else if (name === 'MAT_LBS_CaseShell') {
      m.roughness = 0.54; m.clearcoat = 0.04; m.clearcoatRoughness = 0.44;
      patched(m, 'lbs-case-v8', uMarbleCase, { pars: SHELL_SHADER_PARS, after: { color_fragment: SHELL_COLOR_AFTER, normal_fragment_maps: MICRO_BUMP_AFTER, aomap_fragment: DIRECT_AO_AFTER } }, { vertex: true, rim: false, aces: true });
      MATS.caseShell = m;
    } else if (name === 'MAT_LBS_CaseInner') {
      m.roughness = 0.62; m.clearcoat = 0.02; m.clearcoatRoughness = 0.52;
      m.aoMapIntensity = orig?.aoMap ? 0.68 : 0.0;
      patched(m, 'lbs-case-inner-v7', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.caseInner = m;
    } else if (name === 'MAT_LBS_CaseDark') {
      m.color.setRGB(0.005, 0.0055, 0.007); m.roughness = 0.94; m.specularIntensity = 0.04;
      patched(m, 'lbs-case-dark-v7', {}, {}, { vertex: false, rim: false, aces: true });
      MATS.caseDark = m;
    } else if (name === 'MAT_LBS_CaseGold') {
      m.color.setRGB(0.82, 0.62, 0.22); m.roughness = 0.18; m.metalness = 0.96;
      patched(m, 'lbs-case-gold-v7', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
    } else if (name === 'MAT_LBS_MicMesh') {
      // P0-6: Calm matte-satin woven steel mesh (zero silver grazing flash in side profile!)
      m.roughness = 0.46; m.metalness = 0.22; m.specularIntensity = 0.32;
      patched(m, 'lbs-mic-v8', {}, {}, { vertex: false, rim: false, aces: true });
      MATS.micMesh = m;
    } else if (name === 'MAT_LBS_Tip') {
      // P1-6: Translucent silicone Fresnel sheen on compact bullet-dome ear tip
      m.roughness = 0.46; m.clearcoat = 0.04; m.clearcoatRoughness = 0.45;
      m.sheen = 0.28; m.sheenRoughness = 0.50; m.sheenColor = new THREE.Color(0.35, 0.38, 0.42);
      patched(m, 'lbs-tip-v8', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.tip = m;
    } else if (name === 'MAT_LBS_StemRing') {
      // P0-7: Keep baked AO map active on LBS_StemRing so emerald collar sits naturally shaded under ear-tip skirt!
      m.roughness = 0.48;
      patched(m, 'lbs-stem-v8', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.stemRing = m;
    } else if (name === 'MAT_LBS_Bore') {
      m.roughness = 0.96; m.specularIntensity = 0.04;
      patched(m, 'lbs-bore-v7', {}, {}, { vertex: false, rim: false, aces: true });
      MATS.bore = m;
    } else if (name === 'MAT_LBS_Gold') {
      m.color.setRGB(0.95, 0.76, 0.34); m.roughness = 0.15; m.metalness = 0.94; m.envMapIntensity = 1.35;
      patched(m, 'lbs-gold-v8', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.gold = m;
    } else if (name === 'MAT_LBS_Sensor') {
      // Calm low-glare satin-graphite IR proximity window (zero bright grazing grey flash!)
      m.color.setRGB(0.005, 0.006, 0.008); m.roughness = 0.34; m.clearcoat = 0.12; m.clearcoatRoughness = 0.24; m.specularIntensity = 0.25;
      patched(m, 'lbs-sensor-v9', {}, {}, { vertex: false, rim: false, aces: true });
      MATS.sensor = m;
    } else if (name === 'MAT_LBS_UsbBezel') {
      m.roughness = 0.38; m.metalness = 0.74;
      patched(m, 'lbs-usb-v9', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.usbBezel = m;
    } else if (name === 'MAT_LBS_Led') {
      // P0-10: Satin frosted grey diffuser bar flush in body-colored notch
      m.roughness = 0.50; m.clearcoat = 0.08; m.clearcoatRoughness = 0.36;
      patched(m, 'lbs-led-v9', {}, {}, { vertex: false, rim: false, aces: true });
      MATS.led = m;
    } else {
      patched(m, 'lbs-misc-v7', {}, { after: isShell ? { aomap_fragment: DIRECT_AO_AFTER } : {} }, { vertex: false, rim: false, aces: true });
    }
    return m;
  }

  const budsRoot = new THREE.Group(); budsRoot.name = 'linkbuds_s_buds';
  budsRoot.position.y = HERO0.dy;
  const pivotR = new THREE.Group(), pivotL = new THREE.Group();
  pivotR.position.set(...HERO0.posR);
  pivotL.position.set(...HERO0.posL);
  const budR = new THREE.Group(); budR.name = 'LBS_BudR';
  const budL = new THREE.Group(); budL.name = 'LBS_BudL';
  budR.rotation.set(...HERO0.rotR.map(rad));
  budL.rotation.set(...HERO0.rotL.map(rad));
  budR.scale.setScalar(HERO0.scale);
  budL.scale.setScalar(HERO0.scale);
  pivotR.add(budR); pivotL.add(budL);
  budsRoot.add(pivotR, pivotL);

  const pivotRestR = pivotR.position.clone(), pivotRestL = pivotL.position.clone();
  budR.updateMatrix(); budL.updateMatrix();
  const budInvR = budR.matrix.clone().invert(), budInvL = budL.matrix.clone().invert();

  const kaseRoot = new THREE.Group(); kaseRoot.name = 'linkbuds_s_case';
  const kaseSpin = new THREE.Group(); kaseSpin.name = 'LBS_CaseSpin';
  kaseRoot.add(kaseSpin);
  kaseRoot.matrixAutoUpdate = false;
  const caseScale = 5.20 / (2 * CASE0.A);
  kaseRoot.matrix.makeTranslation(0, HERO0.caseDy, 0)
    .multiply(ctx.caseRest)
    .multiply(new THREE.Matrix4().makeScale(caseScale, caseScale, caseScale));
  const CASE_REST_MAT = kaseRoot.matrix.clone();

  const kase = { root: kaseRoot, spin: kaseSpin, base: null, lid: new THREE.Group(), anchors: [] };
  let lastFinish = FINISHES.black;

  function applyFinish(f) {
    if (!f) return;
    lastFinish = f;
    const set = (m, a) => { if (m && m.color && a) m.color.setRGB(a[0], a[1], a[2]); };
    const mixVal = f.marbleMix ? f.marbleMix[0] : 0.0;
    for (const u of [uMarbleCap, uMarbleCase]) {
      u.uLbsMarble.value = mixVal;
      if (f.marbleDeep) u.uMarbleDeep.value.setRGB(f.marbleDeep[0], f.marbleDeep[1], f.marbleDeep[2]);
      if (f.marbleMid) u.uMarbleMid.value.setRGB(f.marbleMid[0], f.marbleMid[1], f.marbleMid[2]);
      if (f.marbleLight) u.uMarbleLight.value.setRGB(f.marbleLight[0], f.marbleLight[1], f.marbleLight[2]);
    }
    if (MATS.cap && f.capRough) {
      MATS.cap.roughness = f.capRough[0];
      MATS.cap.clearcoat = f.capRough[1];
      MATS.cap.clearcoatRoughness = f.capRough[2];
      // P0-6: High-gloss marbled Earth Blue cap gets fuller softbox highlight reflection (0.72 vs 0.42 matte)!
      MATS.cap.envMapIntensity = f.capRough[1] > 0.5 ? 0.72 : 0.42;
    }
    if (MATS.caseShell && f.caseRough) {
      MATS.caseShell.roughness = f.caseRough[0];
      MATS.caseShell.clearcoat = f.caseRough[1];
      MATS.caseShell.clearcoatRoughness = f.caseRough[2];
    }
    set(MATS.cap, f.cap);
    set(MATS.body, f.body);
    set(MATS.tip, f.tip);
    if (MATS.tip && f.tip) {
      // P1-6: Boost translucent silicone rim glow on Earth Blue & light tips!
      const isBlue = mixVal > 0.95 && f.tip[2] > f.tip[0] * 1.4;
      MATS.tip.roughness = isBlue ? 0.44 : 0.46;
      MATS.tip.sheen = isBlue ? 0.45 : 0.28;
      MATS.tip.sheenColor.setRGB(
        Math.min(1, f.tip[0] * 1.45 + 0.14),
        Math.min(1, f.tip[1] * 1.45 + 0.14),
        Math.min(1, f.tip[2] * 1.48 + 0.18),
      );
    }
    // P0-2: Switch inner YY2950/CHINA ink cleanly to dark-charcoal on light shells (White/Ecru)!
    const isLightShell = f.cap ? (f.cap[0] * 0.3 + f.cap[1] * 0.59 + f.cap[2] * 0.11) > 0.45 : false;
    if (MATS.innerPrintL) {
      const wantL = isLightShell ? innerPrintTexLDark : innerPrintTexLLight;
      if (MATS.innerPrintL.map !== wantL) { MATS.innerPrintL.map = wantL; }
    }
    if (MATS.innerPrintR) {
      const wantR = isLightShell ? innerPrintTexRDark : innerPrintTexRLight;
      if (MATS.innerPrintR.map !== wantR) { MATS.innerPrintR.map = wantR; }
    }
    set(MATS.stemRing, f.stemRing);
    set(MATS.micMesh, f.micMesh);
    set(MATS.budLogoL, f.print);
    set(MATS.budLogoR, f.print);
    set(MATS.caseShell, f.caseShell);
    set(MATS.caseInner, f.caseInner);
    set(MATS.caseLogo, f.casePrint);
    set(MATS.botPrint, f.botPrint);
    set(MATS.usbBezel, f.usbBezel);
    set(MATS.led, f.ledOff);
  }

  const ready = Promise.all([loadGltf(BUD_GLB_URL), loadGltf(CASE_GLB_URL)]).then(([budGltf, caseGltf]) => {
    const budMatMap = new Map();
    budGltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      ownGeos.push(o.geometry);
      const orig = o.material;
      const key = (orig && orig.name) || o.name;
      if (!budMatMap.has(key)) {
        const up = upgradeMaterial(orig, false);
        budMatMap.set(key, up);
        if (orig && orig !== up) orig.dispose();
      }
      o.material = budMatMap.get(key);
    });

    if (MATS.budLogoL) {
      MATS.budLogoR = trackMat(MATS.budLogoL.clone());
      MATS.budLogoR.map = sonyTexR;
      MATS.budLogoR.needsUpdate = true;
    }
    if (MATS.innerPrintL) {
      MATS.innerPrintR = trackMat(MATS.innerPrintL.clone());
      MATS.innerPrintR.map = innerPrintTexRLight;
      MATS.innerPrintR.needsUpdate = true;
    }

    // P0-3: Base Blender mesh IS physically the LEFT (L) bud; mirrored across X IS the RIGHT (R) bud!
    const lModel = budGltf.scene;
    const rModel = mirrorGroupX(THREE, lModel, MATS.budLogoR, MATS.innerPrintR);
    rModel.traverse((o) => { if (o.isMesh) ownGeos.push(o.geometry); });

    budL.add(lModel);
    budR.add(rModel);

    const caseMatMap = new Map();
    caseGltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      ownGeos.push(o.geometry);
      const orig = o.material;
      const key = (orig && orig.name) || o.name;
      if (!caseMatMap.has(key)) {
        const up = upgradeMaterial(orig, true);
        caseMatMap.set(key, up);
        if (orig && orig !== up) orig.dispose();
      }
      o.material = caseMatMap.get(key);
    });

    kaseSpin.add(caseGltf.scene);
    kase.base = caseGltf.scene;
    const pivotObj = caseGltf.scene.getObjectByName('LBS_LidPivot');
    if (pivotObj) kase.lid = pivotObj;

    // P0-11: Exact physical seated bud orientation matching sonyus_blue_108050.webp & sonyus_103646.webp:
    // Smooth unbroken circular touch cap faces STRAIGHT UP (+Y), smooth bare posterior rim faces FRONT (+Z),
    // BOTH SONY & mic grille face REARWARD (-Z toward hinge, 100% hidden!), lower lobe & silicone ear tip tuck OUTWARD (±X)
    // into outer wing wells, and the 3 gold charging pins land squarely face-down onto the case pogo pins!
    const mBasis = new THREE.Matrix4();
    for (const side of ['R', 'L']) {
      const s = side === 'R' ? 1 : -1;
      const anchor = new THREE.Group();
      anchor.name = `LBS_Seat_${side}`;
      anchor.position.set(s * 1.28, 2.34, 0.06);
      // Right bud basis: +X_loc (SONY/mic) -> REAR (-Z); +Y_loc (cap top) -> INWARD (-X); +Z_loc (touch cap) -> UP (+Y)!
      // Left bud mirrors X cleanly across the center septum so both buds sit symmetrically facing outward!
      const eZ = new THREE.Vector3(-s * 0.20, 0.96, 0.18).normalize();
      const eXRaw = new THREE.Vector3(-s * 0.10, 0.22, -0.97);
      const eX = eXRaw.addScaledVector(eZ, -eXRaw.dot(eZ)).normalize();
      const eY = new THREE.Vector3().crossVectors(eZ, eX).normalize();
      // Ensure right-handed basis (for L bud, mirror flips handedness of X target, so cross order preserves det=+1)
      if (s < 0) eX.negate();
      const eXFinal = new THREE.Vector3().crossVectors(eY, eZ).normalize();
      mBasis.makeBasis(eXFinal, eY, eZ);
      anchor.quaternion.setFromRotationMatrix(mBasis);
      const seatBud = (side === 'R' ? rModel : lModel).clone(true);
      seatBud.scale.setScalar(0.99);
      anchor.add(seatBud);
      caseGltf.scene.add(anchor);
      kase.anchors.push({ node: anchor, y: anchor.position.y, side, bud: seatBud });
    }

    applyFinish(lastFinish);
  });

  function finishCopy(name, from) {
    const src = from || FINISHES[name] || FINISHES.black;
    return Object.fromEntries(KEYS.map((k) => [k, src[k].slice()]));
  }

  const LID_OPEN = rad(CASE0.lidOpenDeg);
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
      for (const an of kase.anchors) {
        an.node.position.y = an.y - 0.16 * (1 - Math.min(1, st.lid * 1.6));
        an.node.visible = st.lid > 0.02;
      }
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
      for (const an of kase.anchors) {
        an.node.position.y = an.y - 0.16 * (1 - Math.min(1, lidT * 1.6));
        an.node.visible = lidT > 0.02;
      }
      kase.root.visible = true; budsRoot.visible = false;
      return;
    }
    const liftT = smooth(clamp01((0.72 - p) / 0.58));
    const dropT = smooth(clamp01((0.58 - p) / 0.44));
    kase.root.matrix.copy(CASE_REST_MAT); kase.spin.rotation.y = a; kase.lid.rotation.x = -LID_OPEN;
    for (const an of kase.anchors) { an.node.position.y = an.y; an.node.visible = false; }
    kase.root.updateMatrixWorld(true); budsRoot.updateWorldMatrix(true, false);
    _mRootInv.copy(budsRoot.matrixWorld).invert();
    const arcSin = Math.sin(Math.PI * liftT);
    for (const an of kase.anchors) {
      const isR = an.side === 'R', pivot = isR ? pivotR : pivotL, rest = isR ? pivotRestR : pivotRestL, inv = isR ? budInvR : budInvL;
      _m0.copy(an.bud.matrixWorld).multiply(inv).premultiply(_mRootInv).decompose(_p0, _q0, _s0);
      _p1.copy(rest); _q1.setFromAxisAngle(_vUp, isR ? a : -a); _s1.set(1, 1, 1);
      pivot.position.lerpVectors(_p0, _p1, liftT);
      pivot.position.y += arcSin * (isR ? 1.45 : 0.78);
      pivot.position.z += arcSin * (isR ? -0.35 : 0.90);
      pivot.quaternion.slerpQuaternions(_q0, _q1, liftT);
      pivot.scale.lerpVectors(_s0, _s1, liftT);
    }
    const sDrop = 1 - 0.35 * dropT;
    _mDropScale.makeScale(sDrop, sDrop, sDrop);
    _mDrop.makeTranslation(0, -5.2 * dropT, 0).multiply(CASE_REST_MAT).multiply(_mDropScale);
    kase.root.matrix.copy(_mDrop); kase.root.visible = dropT < 0.995; budsRoot.visible = true;
  }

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
    warm: null,
    dispose() {
      for (const t of ownTextures) t?.dispose?.();
      for (const g of ownGeos) g?.dispose?.();
      for (const m of ownMats) m?.dispose?.();
    },
  };
}
