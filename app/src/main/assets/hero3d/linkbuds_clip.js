// SunPods hero: Sony LinkBuds Clip (WF-LC900 / YY2999) open-ear C-shaped clip earbuds + square pebble case.
//
// Powered by Blender 4.5 CAD/Boolean Draco GLBs with OptiX Cycles GPU-baked 1024px AO:
//   - ./linkbuds_clip/linkbuds_clip_bud.glb  (high-gloss ovoid bean + speaker ball w/ 37-hole hex grid & parting seams + separate velvety-matte C-blade + SONY logo + R/L letter badge + L-only tactile dot + 3 acoustic/mic ports)
//   - ./linkbuds_clip/linkbuds_clip_case.glb (50.4 x 50.4 x 32.6 mm double-macaron case w/ glossy lid, silky matte base/interior, M-arch lid cavity, mid-deck pin shelves, flush USB-C w/ tongue & curved button)
// 4 official colorways: black, green, greige, lavender.

const BUD_GLB_URL = new URL('./linkbuds_clip/linkbuds_clip_bud.glb', import.meta.url).href;
const CASE_GLB_URL = new URL('./linkbuds_clip/linkbuds_clip_case.glb', import.meta.url).href;

const FINISHES = {
  black: {
    // P0-9: Deep obsidian resin with restrained softbox lacquer reflections (ZERO liquid-chrome steel glare!)
    budGloss: [0.008, 0.0085, 0.010],
    budMatte: [0.016, 0.0165, 0.018],
    seamDark: [0.004, 0.0045, 0.0055],
    acousticIn: [0.003, 0.003, 0.004],
    budPrint: [0.24, 0.25, 0.27],
    dotL: [1.0, 1.0, 1.0],
    dotR: [1.0, 1.0, 1.0],
    caseLid: [0.008, 0.0085, 0.010],
    caseBase: [0.016, 0.0165, 0.018],
    caseInner: [0.014, 0.0145, 0.016],
    casePrint: [0.34, 0.35, 0.37],
    usbBezel: [0.14, 0.15, 0.16],
    ledOff: [0.045, 0.048, 0.054],
    glossEnv: [0.16, 0.18, 0.0], // [caseLid envMapIntensity, budGloss envMapIntensity]
  },
  green: {
    // P0-9: True sRGB->linear Sony sage-mint Green (WF-LC900/G) so pearl-white SONY pops crisply!
    budGloss: [0.43, 0.58, 0.47],
    budMatte: [0.39, 0.53, 0.43],
    seamDark: [0.24, 0.33, 0.27],
    acousticIn: [0.11, 0.15, 0.12],
    budPrint: [0.98, 0.99, 0.98],
    dotL: [1.0, 1.0, 1.0],
    dotR: [1.0, 1.0, 1.0],
    caseLid: [0.43, 0.58, 0.47],
    caseBase: [0.39, 0.53, 0.43],
    caseInner: [0.35, 0.48, 0.39],
    casePrint: [0.98, 0.99, 0.98],
    usbBezel: [0.30, 0.31, 0.30],
    ledOff: [0.20, 0.24, 0.21],
    glossEnv: [0.34, 0.38, 0.0],
  },
  greige: {
    // P0-9: True warm creamy oatmeal Sony Greige (WF-LC900/C, R/B=1.40, NOT cold near-white grey primer!)
    budGloss: [0.60, 0.54, 0.43],
    budMatte: [0.55, 0.49, 0.39],
    seamDark: [0.34, 0.30, 0.24],
    acousticIn: [0.15, 0.14, 0.12],
    budPrint: [0.98, 0.98, 0.96],
    dotL: [1.0, 1.0, 1.0],
    dotR: [1.0, 1.0, 1.0],
    caseLid: [0.60, 0.54, 0.43],
    caseBase: [0.55, 0.49, 0.39],
    caseInner: [0.50, 0.45, 0.35],
    casePrint: [0.98, 0.98, 0.96],
    usbBezel: [0.30, 0.29, 0.28],
    ledOff: [0.24, 0.23, 0.21],
    glossEnv: [0.34, 0.38, 0.0],
  },
  lavender: {
    // P0-9: True rich pastel orchid-lilac Sony Lavender (WF-LC900/V) so pearl-white SONY pops crisply!
    budGloss: [0.55, 0.41, 0.59],
    budMatte: [0.50, 0.37, 0.54],
    seamDark: [0.30, 0.22, 0.33],
    acousticIn: [0.13, 0.10, 0.15],
    budPrint: [0.98, 0.98, 0.99],
    dotL: [1.0, 1.0, 1.0],
    dotR: [1.0, 1.0, 1.0],
    caseLid: [0.55, 0.41, 0.59],
    caseBase: [0.50, 0.37, 0.54],
    caseInner: [0.45, 0.33, 0.49],
    casePrint: [0.98, 0.98, 0.99],
    usbBezel: [0.30, 0.29, 0.32],
    ledOff: [0.24, 0.21, 0.26],
    glossEnv: [0.34, 0.38, 0.0],
  },
};

const BADGE_PALETTES = {
  black:    { rDisc: '#6e0e0e', rGlyph: '#121417', lDisc: '#464a50', lGlyph: '#121417' },
  greige:   { rDisc: '#cc6349', rGlyph: '#d6ccb8', lDisc: '#7c7466', lGlyph: '#d6ccb8' },
  green:    { rDisc: '#cc6349', rGlyph: '#b2c8b8', lDisc: '#556c5c', lGlyph: '#b2c8b8' },
  lavender: { rDisc: '#cc6349', rGlyph: '#c6b0cf', lDisc: '#695274', lGlyph: '#c6b0cf' },
};

const KEYS = Object.keys(FINISHES.black).filter((k) => Array.isArray(FINISHES.black[k]));

// Matches official Sony WF-LC900_*_Primary_image.png with +40 deg tilted bean charging deck:
const HERO0 = {
  posR: [-1.08, 0.34, -0.04],
  posL: [1.10, -0.30, 0.10],
  rotR: [18, 38, -18],
  rotL: [6, -134, 18],
  scale: 1.40,
  dy: 0.02,
  caseDy: -0.06,
};

const CASE0 = {
  A: 2.52,
  lidOpenDeg: 93,
  // P0-8: Deep snug fit onto mid-deck pogo pins (zero hovering under-bean pit, matte C-blade crests ~1.3 mm proud above bean!)
  budSeat: { pos: [1.14, 1.26, 0.36], scale: 1.45 },
};

/* Official Sony Clarendon slab-serif wordmark (5.6818 : 1 vector outlines). */
const SONY_WM_PATH = "M 456 225.3 C 409.6 225.3 366.6 211.5 337.9 185.7 C 327.7 176.5 319.5 165.2 314 152.5 C 308.4 139.9 305.6 126.3 305.8 112.5 C 305.8 98.8 308.6 85.2 314.1 72.6 C 319.7 60.1 327.8 48.8 337.9 39.6 C 364.5 15.4 411.6 0 456 0 C 505.1 0 544.4 12.4 574.4 39.6 C 584.5 48.8 592.6 60.1 598 72.7 C 603.5 85.2 606.2 98.8 606.1 112.5 C 606 126.2 603.2 139.7 597.7 152.3 C 592.3 164.9 584.4 176.2 574.4 185.7 C 546.4 211.6 502.5 225.3 456 225.3 L 456 195.6 C 480.6 195.6 503.4 187.1 519.4 171.3 C 535.3 155.4 542.6 136.1 542.6 112.4 C 542.6 89.7 534.6 68.5 519.4 53.5 C 503.7 38 480.3 29.3 456 29.3 C 431.7 29.3 408.3 37.9 392.5 53.5 C 377.3 68.5 369.5 89.8 369.5 112.4 C 369.3 123.2 371.2 134 375.1 144.1 C 379.1 154.2 385 163.5 392.5 171.3 C 408.3 187 431.6 195.6 456 195.6 L 456 225.3 Z M 117.1 0 C 92.3 0 64.1 4.7 40.3 15.4 C 18.1 25.3 0 41.2 0 67.7 C 0 74.5 1.3 81.4 3.8 87.7 C 6.3 94.1 10 100 14.7 105 C 21.1 110.9 31.5 121 58.6 126.9 C 70.7 129.5 96.6 133.6 122.4 136.3 C 148.1 139 173.1 141.4 183.4 144.2 C 191.5 146.3 205.2 149.1 205.2 164.4 C 205.2 179.8 190.8 184.4 188.3 185.4 C 185.8 186.4 168.5 194.3 137.4 194.3 C 127.1 194 116.9 193 106.7 191.3 C 96.6 189.5 86.6 187.1 76.8 183.9 C 65.2 179.8 53 174.3 41.7 160.5 C 39.4 157.2 37.6 153.7 36.4 149.9 C 35.2 146.1 34.5 142.2 34.4 138.2 L 6.2 138.2 L 6.2 217.1 L 37.5 217.1 L 37.5 206.4 C 37.5 204.8 38.4 203.3 39.8 202.5 C 41.2 201.7 42.9 201.7 44.3 202.6 C 51.7 205.8 59.2 208.6 66.8 211.1 C 74.5 213.6 82.2 215.7 90.1 217.4 C 106.5 220.8 117.1 223.3 137.5 223.3 C 148.3 223.5 159.1 222.8 169.7 221.3 C 180.4 219.8 190.9 217.5 201.2 214.3 C 208 212.4 214.6 209.9 221 206.8 C 227.3 203.6 233.4 199.9 239 195.6 C 245.4 190.8 250.5 184.5 254 177.3 C 257.5 170.1 259.3 162.1 259.3 154.1 C 259.3 146.6 257.9 139.1 255.1 132.1 C 252.3 125.1 248.1 118.7 242.9 113.3 C 240 110.5 236.8 107.9 233.4 105.6 C 230 103.3 226.4 101.2 222.7 99.5 C 218.7 97.7 214.6 96.1 210.5 94.6 C 206.3 93.2 202.1 91.9 197.8 90.9 C 181.6 86.9 145.2 81.9 127.7 80.2 C 109.4 78.3 77.7 75.6 65 71.7 C 61.2 70.5 53.4 66.8 53.4 57.7 C 53.4 51.3 57 45.8 64 41.3 C 75.3 34.3 97.9 29.9 121.6 29.9 C 133 29.8 144.4 30.8 155.6 33 C 166.8 35.2 177.8 38.5 188.3 43 C 191.1 44.2 193.9 45.6 196.6 47.2 C 199.2 48.8 201.8 50.5 204.2 52.4 C 208.1 55.8 211.5 59.8 214.2 64.2 C 216.8 68.7 218.7 73.5 219.8 78.6 L 245.1 78.6 L 245.1 10 L 216.9 10 L 216.9 17.9 C 216.9 20.5 214.4 23.9 209.3 21.1 C 196.6 14.5 160.9 0.2 117.1 0 Z M 735.3 12.6 L 873 136.8 L 871.6 53.2 C 871.4 42.2 869.4 37.6 857.5 37.6 L 831.7 37.6 L 831.7 12.6 L 949.4 12.6 L 949.4 37.6 L 924.2 37.6 C 912.1 37.6 911.4 41.5 911.2 53.2 L 913.3 212.9 L 873 212.9 L 714.4 71.5 L 714.4 171.9 C 714.5 182.8 715.1 187.9 726.3 187.9 L 754.5 187.9 L 754.5 212.9 L 639 212.9 L 639 187.9 L 666.1 187.9 C 676.1 187.9 675.7 178.3 675.7 171.3 L 675.7 54.1 C 675.7 46.4 674.7 37.6 658.8 37.6 L 636.9 37.6 L 636.9 12.6 L 735.3 12.6 Z M 1083.8 187.9 C 1084.9 187.9 1086.1 187.8 1087.3 187.8 C 1088.4 187.7 1089.6 187.6 1090.7 187.4 C 1091.9 187.1 1093 186.5 1094 185.6 C 1094.9 184.8 1095.7 183.8 1096.2 182.6 C 1096.3 181.7 1096.5 180.8 1096.6 179.9 C 1096.7 179 1096.7 178.1 1096.7 177.2 L 1096.7 137.7 C 1096.7 136.3 1096.7 136.3 1095 134.2 C 1093.3 132.1 1022.9 52.3 1019.7 48.7 C 1015.7 44.4 1008.7 37.6 998 37.6 L 973.6 37.6 L 973.6 12.6 L 1111.6 12.6 L 1111.6 37.6 L 1094.9 37.6 C 1091.1 37.6 1088.5 41.2 1091.8 45.3 C 1091.8 45.3 1138.3 100.8 1138.7 101.4 C 1139.1 102 1139.5 102.1 1140.1 101.6 C 1140.7 101 1187.7 45.8 1188 45.3 C 1189.2 43.8 1189.3 41.8 1188.5 40.1 C 1187.6 38.5 1185.8 37.5 1183.9 37.6 L 1166.9 37.6 L 1166.9 12.6 L 1280 12.6 L 1280 37.6 L 1254.7 37.6 C 1245.6 37.6 1241.9 39.3 1234.9 47.1 L 1158.8 134 C 1158.4 134.5 1158.1 135.1 1158 135.7 C 1157.8 136.4 1157.8 137 1157.9 137.7 L 1157.9 177.2 C 1157.9 178.1 1157.9 179 1158 179.9 C 1158.1 180.8 1158.2 181.7 1158.4 182.6 C 1158.9 183.8 1159.7 184.8 1160.6 185.6 C 1161.5 186.4 1162.6 187.1 1163.8 187.4 C 1165 187.6 1166.1 187.7 1167.3 187.8 C 1168.4 187.8 1169.6 187.9 1170.7 187.9 L 1196.6 187.9 L 1196.6 212.9 L 1059.3 212.9 L 1059.3 187.9 L 1083.8 187.9 Z";
const SONY_WM_W = 1280;
const SONY_WM_H = 225.28;

function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

function createSonyWordmarkTexture(THREE) {
  const w = 1024, h = 256;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  const padX = w * 0.08;
  const scale = (w - padX * 2) / SONY_WM_W;
  const drawH = SONY_WM_H * scale;
  ctx.save();
  ctx.translate(padX, (h - drawH) * 0.5);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#ffffff';
  if (typeof Path2D !== 'undefined') {
    ctx.fill(new Path2D(SONY_WM_PATH));
  } else {
    ctx.font = '700 210px Georgia, serif';
    ctx.fillText('SONY', 40, 195);
  }
  ctx.restore();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

function createLrBadgeTexture(THREE, letter, discHex, glyphHex) {
  const sz = 256;
  const cv = document.createElement('canvas');
  cv.width = sz; cv.height = sz;
  const ctx = cv.getContext('2d');
  // P0-5: Bake disc + cutout glyph directly AND align head-to-foot parallel to pin-to-pin axis (feet toward mic pole!)
  ctx.fillStyle = discHex;
  ctx.fillRect(0, 0, sz, sz);
  ctx.save();
  ctx.translate(sz * 0.5, sz * 0.5);
  ctx.rotate(letter === 'R' ? -Math.PI * 0.5 : Math.PI * 0.5);
  ctx.fillStyle = glyphHex;
  ctx.font = '700 162px "Helvetica Neue", "Inter", "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 0, 8);
  ctx.restore();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

function closestFinishKey(f) {
  if (!f || !f.budGloss) return 'black';
  let best = 'black', bestD = Infinity;
  for (const [k, fin] of Object.entries(FINISHES)) {
    const bg = fin.budGloss;
    const d = (f.budGloss[0] - bg[0]) ** 2 + (f.budGloss[1] - bg[1]) ** 2 + (f.budGloss[2] - bg[2]) ** 2;
    if (d < bestD) { bestD = d; best = k; }
  }
  return best;
}

const DIRECT_AO_AFTER = /* glsl */`
#ifdef USE_AOMAP
{
  float spAo = (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0;
  reflectedLight.directDiffuse *= mix(1.0, spAo, 0.70);
  reflectedLight.directSpecular *= mix(1.0, spAo, 0.54);
}
#endif
`;

// Grazing-angle Fresnel specular damping on glossy lacquer shells (eliminates Black liquid-chrome halo!)
const BUD_GLOSS_AO_AFTER = /* glsl */`
{
  #ifdef USE_AOMAP
  float spAo = (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0;
  reflectedLight.directDiffuse *= mix(1.0, spAo, 0.68);
  reflectedLight.directSpecular *= mix(1.0, spAo, 0.54);
  #endif
  float ndv = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
  float grazDamp = mix(0.26, 1.0, smoothstep(0.05, 0.55, ndv));
  reflectedLight.indirectSpecular *= grazDamp;
}
`;

// Downward-normal + grazing Fresnel damping on glossy case lid (zero chrome blowout, zero bright bottom lip!)
const LID_GLOSS_AO_AFTER = /* glsl */`
{
  #ifdef USE_AOMAP
  float spAo = (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0;
  reflectedLight.directDiffuse *= mix(1.0, spAo, 0.65);
  reflectedLight.directSpecular *= mix(1.0, spAo, 0.50);
  #endif
  float ndv = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
  float grazDamp = mix(0.22, 1.0, smoothstep(0.05, 0.55, ndv));
  float lipDamp = smoothstep(-0.42, 0.18, normal.y);
  reflectedLight.indirectSpecular *= mix(0.28, 1.0, lipDamp) * grazDamp;
  reflectedLight.directSpecular *= mix(0.45, 1.0, lipDamp);
}
`;

const MICRO_GRAIN_PARS = /* glsl */`
float lbcHash3(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float lbcNoise3(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(lbcHash3(i + vec3(0,0,0)), lbcHash3(i + vec3(1,0,0)), f.x),
        mix(lbcHash3(i + vec3(0,1,0)), lbcHash3(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(lbcHash3(i + vec3(0,0,1)), lbcHash3(i + vec3(1,0,1)), f.x),
        mix(lbcHash3(i + vec3(0,1,1)), lbcHash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
`;

// Ultra-fine silky soft-touch matte micro-grain (zero sandy noise on bright Greige!)
const MICRO_GRAIN_AFTER = /* glsl */`
{
  float g = (lbcNoise3(vObjPos * 240.0) - 0.5) * 0.0035;
  diffuseColor.rgb = max(diffuseColor.rgb * (1.0 + g), vec3(0.002));
}
`;

const MICRO_BUMP_AFTER = /* glsl */`
{
  float h = lbcNoise3(vObjPos * 300.0);
  normal = bumpNormal(vViewPosition, normal, h, 0.00022);
}
`;

function mirrorGroupX(THREE, srcGroup, dotLMat) {
  const dst = srcGroup.clone(true);
  dst.traverse((o) => {
    if (o !== dst) {
      o.position.x = -o.position.x;
      o.quaternion.set(o.quaternion.x, -o.quaternion.y, -o.quaternion.z, o.quaternion.w);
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
    // Un-mirror planar decal UVs on L bud so SONY and L letter NEVER read backwards!
    if (o.name === 'LBC_BudLogo' || o.name === 'LBC_IndicatorDot') {
      const uv = g.getAttribute('uv');
      if (uv) {
        for (let i = 0; i < uv.count; i++) uv.setX(i, 1.0 - uv.getX(i));
        uv.needsUpdate = true;
      }
    }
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
    if (o.name === 'LBC_IndicatorDot' && dotLMat) {
      o.material = dotLMat;
    }
    if (o.name === 'LBC_TactileDot') {
      o.visible = true; // Tactile dot appears on LEFT bud ONLY!
    }
  });
  return dst;
}

export function createLinkBudsClip(ctx) {
  const { THREE, loader, smooth, patched } = ctx;
  const rad = (d) => d * Math.PI / 180;
  const loadGltf = (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej));

  const ownTextures = [];
  const ownGeos = [];
  const ownMats = [];
  const trackTex = (t) => { ownTextures.push(t); return t; };
  const trackMat = (m) => { ownMats.push(m); return m; };

  const sonyTex = trackTex(createSonyWordmarkTexture(THREE));
  // Per-finish baked R/L disc + shell-colored cutout glyph textures (100% crisp contrast on all 4 finishes!)
  const badgeTexMap = {};
  for (const [k, pal] of Object.entries(BADGE_PALETTES)) {
    badgeTexMap[k] = {
      R: trackTex(createLrBadgeTexture(THREE, 'R', pal.rDisc, pal.rGlyph)),
      L: trackTex(createLrBadgeTexture(THREE, 'L', pal.lDisc, pal.lGlyph)),
    };
  }

  const MATS = {
    budGloss: null,
    budMatte: null,
    budLogo: null,
    seamDark: null,
    acousticInBud: null,
    acousticInCase: null,
    gold: null,
    dotR: null,
    dotL: null,
    caseLid: null,
    caseBase: null,
    caseInner: null,
    caseLogo: null,
    usbBezel: null,
    led: null,
  };

  function upgradeMaterial(orig, isCase = false) {
    const name = (orig && orig.name) || '';
    if (name === 'MAT_LBC_CaseLogo' || name === 'MAT_LBC_BudLogo') {
      const isBud = name === 'MAT_LBC_BudLogo';
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name,
        color: 0xffffff,
        map: sonyTex,
        transparent: true,
        alphaTest: 0.16,
        opacity: isBud ? 0.94 : 0.98,
        roughness: isBud ? 0.34 : 0.42,
        metalness: isBud ? 0.06 : 0.04,
        clearcoat: isBud ? 0.16 : 0.05,
        clearcoatRoughness: 0.28,
        specularIntensity: isBud ? 0.20 : 0.12,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }), isBud ? 'lbc-bud-logo-v3' : 'lbc-case-logo-v4', {}, {}, { vertex: false, rim: false, aces: true }));
      if (isBud) MATS.budLogo = m; else MATS.caseLogo = m;
      return m;
    }

    const m = trackMat(new THREE.MeshPhysicalMaterial({
      name,
      color: orig?.color ? orig.color.clone() : new THREE.Color(0.05, 0.054, 0.062),
      map: orig?.map || null,
      aoMap: orig?.aoMap || null,
      aoMapIntensity: orig?.aoMap ? 1.0 : 0.0,
      roughness: orig?.roughness ?? 0.52,
      metalness: orig?.metalness ?? 0.0,
      ior: 1.48,
      specularIntensity: 0.36,
      clearcoat: 0.0,
    }));

    if (name === 'MAT_LBC_BudGloss') {
      // P0-9: Restrained Sony porcelain/obsidian gloss (localized softbox reflections, ZERO liquid-chrome glare!)
      m.roughness = 0.14; m.clearcoat = 0.42; m.clearcoatRoughness = 0.09;
      m.specularIntensity = 0.34; m.envMapIntensity = 0.18; m.ior = 1.46;
      patched(m, 'lbc-bud-gloss-v4', {}, { after: { aomap_fragment: BUD_GLOSS_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.budGloss = m;
    } else if (name === 'MAT_LBC_BudMatte' || name === 'MAT_LBC_Shell') {
      // Separate velvety-matte soft-touch C-blade elastomer strap!
      m.roughness = 0.56; m.clearcoat = 0.03; m.clearcoatRoughness = 0.48;
      m.specularIntensity = 0.28; m.envMapIntensity = 0.34;
      patched(m, 'lbc-bud-matte-v1', {}, { pars: MICRO_GRAIN_PARS, after: { color_fragment: MICRO_GRAIN_AFTER, normal_fragment_maps: MICRO_BUMP_AFTER, aomap_fragment: DIRECT_AO_AFTER } }, { vertex: true, rim: false, aces: true });
      MATS.budMatte = m;
    } else if (name === 'MAT_LBC_CaseLidOuter') {
      // P0-9: Restrained glossy porcelain lid dome contrasting velvety matte base (ZERO steel glare on Black!)
      m.roughness = 0.16; m.clearcoat = 0.40; m.clearcoatRoughness = 0.10;
      m.ior = 1.46; m.specularIntensity = 0.32; m.envMapIntensity = 0.16;
      patched(m, 'lbc-case-lid-gloss-v8', {}, { after: { aomap_fragment: LID_GLOSS_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.caseLid = m;
    } else if (name === 'MAT_LBC_CaseBaseOuter' || name === 'MAT_LBC_CaseShell') {
      // Ultra-silky bead-blasted soft-touch matte lower base cushion
      m.roughness = 0.54; m.clearcoat = 0.03; m.clearcoatRoughness = 0.48; m.specularIntensity = 0.28;
      patched(m, 'lbc-case-base-matte-v5', {}, { pars: MICRO_GRAIN_PARS, after: { color_fragment: MICRO_GRAIN_AFTER, normal_fragment_maps: MICRO_BUMP_AFTER, aomap_fragment: DIRECT_AO_AFTER } }, { vertex: true, rim: false, aces: true });
      MATS.caseBase = m;
    } else if (name === 'MAT_LBC_CaseInner') {
      // Airy silky matte interior (reduced AO intensity for crisp open Greige readability!)
      m.roughness = 0.58; m.clearcoat = 0.02; m.clearcoatRoughness = 0.52;
      if (m.aoMap) m.aoMapIntensity = 0.52;
      patched(m, 'lbc-case-inner-v5', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.caseInner = m;
    } else if (name === 'MAT_LBC_SeamDark') {
      m.color.setRGB(0.004, 0.004, 0.005); m.roughness = 0.90; m.specularIntensity = 0.05;
      patched(m, 'lbc-seam-v1', {}, {}, { vertex: false, rim: false, aces: true });
      MATS.seamDark = m;
    } else if (name === 'MAT_LBC_AcousticIn') {
      m.color.setRGB(0.003, 0.003, 0.004); m.roughness = 0.98; m.specularIntensity = 0.02;
      patched(m, 'lbc-in-v3', {}, {}, { vertex: false, rim: false, aces: true });
      if (isCase) MATS.acousticInCase = m; else MATS.acousticInBud = m;
    } else if (name === 'MAT_LBC_UsbTongue') {
      // P0-10: Visible dark satin gunmetal USB-C contact tongue inside recessed chamber!
      m.color.setRGB(0.08, 0.085, 0.095); m.roughness = 0.42; m.metalness = 0.25; m.specularIntensity = 0.40;
      patched(m, 'lbc-usb-tongue-v1', {}, {}, { vertex: false, rim: false, aces: true });
    } else if (name === 'MAT_LBC_Gold' || name === 'MAT_LBC_CaseGold') {
      // P0-5: Rich warm metallic gold pins (NOT chalky pale beige!)
      m.color.setRGB(0.86, 0.67, 0.30); m.roughness = 0.22; m.metalness = 0.88; m.envMapIntensity = 0.65;
      if (m.aoMap) m.aoMapIntensity = 0.20;
      patched(m, 'lbc-gold-v6', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      if (name === 'MAT_LBC_Gold') MATS.gold = m;
    } else if (name === 'MAT_LBC_Dot') {
      // P0-5: 100% flush pad-printed circular R/L indicator disc with polygonOffset!
      m.color.setRGB(1.0, 1.0, 1.0);
      m.map = badgeTexMap.black.R;
      m.roughness = 0.40; m.clearcoat = 0.08; m.aoMap = null; m.aoMapIntensity = 0.0;
      m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2;
      patched(m, 'lbc-dot-v5', {}, {}, { vertex: false, rim: false, aces: true });
      MATS.dotR = m;
    } else if (name === 'MAT_LBC_UsbBezel') {
      m.roughness = 0.34; m.metalness = 0.86;
      patched(m, 'lbc-usb-v4', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.usbBezel = m;
    } else if (name === 'MAT_LBC_Led') {
      m.roughness = 0.32; m.clearcoat = 0.30; m.clearcoatRoughness = 0.20;
      patched(m, 'lbc-led-v3', {}, {}, { vertex: false, rim: false, aces: true });
      MATS.led = m;
    } else {
      patched(m, 'lbc-misc-v3', {}, { after: isCase ? { aomap_fragment: DIRECT_AO_AFTER } : {} }, { vertex: false, rim: false, aces: true });
    }
    return m;
  }

  const budsRoot = new THREE.Group(); budsRoot.name = 'linkbuds_clip_buds';
  budsRoot.position.y = HERO0.dy;
  const pivotR = new THREE.Group(), pivotL = new THREE.Group();
  pivotR.position.set(...HERO0.posR);
  pivotL.position.set(...HERO0.posL);
  const budR = new THREE.Group(); budR.name = 'LBC_BudR';
  const budL = new THREE.Group(); budL.name = 'LBC_BudL';
  budR.rotation.set(...HERO0.rotR.map(rad));
  budL.rotation.set(...HERO0.rotL.map(rad));
  budR.scale.setScalar(HERO0.scale);
  budL.scale.setScalar(HERO0.scale);
  pivotR.add(budR); pivotL.add(budL);
  budsRoot.add(pivotR, pivotL);

  const pivotRestR = pivotR.position.clone(), pivotRestL = pivotL.position.clone();
  budR.updateMatrix(); budL.updateMatrix();
  const budInvR = budR.matrix.clone().invert(), budInvL = budL.matrix.clone().invert();

  const kaseRoot = new THREE.Group(); kaseRoot.name = 'linkbuds_clip_case';
  const kaseSpin = new THREE.Group(); kaseSpin.name = 'LBC_CaseSpin';
  kaseRoot.add(kaseSpin);
  kaseRoot.matrixAutoUpdate = false;
  const caseScale = 4.18 / (2 * CASE0.A);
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
    set(MATS.budGloss, f.budGloss);
    set(MATS.budMatte, f.budMatte);
    set(MATS.seamDark, f.seamDark);
    set(MATS.acousticInBud, f.acousticIn);
    set(MATS.budLogo, f.budPrint);
    set(MATS.dotR, [1.0, 1.0, 1.0]);
    set(MATS.dotL, [1.0, 1.0, 1.0]);
    set(MATS.caseLid, f.caseLid);
    set(MATS.caseBase, f.caseBase);
    set(MATS.caseInner, f.caseInner);
    set(MATS.caseLogo, f.casePrint);
    set(MATS.usbBezel, f.usbBezel);
    set(MATS.led, f.ledOff);
    const finKey = closestFinishKey(f);
    const bTex = badgeTexMap[finKey] || badgeTexMap.black;
    if (MATS.dotR && MATS.dotR.map !== bTex.R) {
      MATS.dotR.map = bTex.R;
    }
    if (MATS.dotL && MATS.dotL.map !== bTex.L) {
      MATS.dotL.map = bTex.L;
    }
    if (f.glossEnv) {
      if (MATS.caseLid) MATS.caseLid.envMapIntensity = f.glossEnv[0];
      if (MATS.budGloss) MATS.budGloss.envMapIntensity = f.glossEnv[1];
    }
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
      // Hide tactile dot on RIGHT bud (L-only tactile bump per i0100_wflc900.png #4!)
      if (o.name === 'LBC_TactileDot') o.visible = false;
    });

    if (MATS.dotR) {
      MATS.dotL = trackMat(MATS.dotR.clone());
      MATS.dotL.name = 'MAT_LBC_DotL';
      MATS.dotL.map = badgeTexMap.black.L;
      MATS.dotL.needsUpdate = true;
    }

    const rModel = budGltf.scene;
    const lModel = mirrorGroupX(THREE, rModel, MATS.dotL);
    lModel.traverse((o) => { if (o.isMesh) ownGeos.push(o.geometry); });

    budR.add(rModel);
    budL.add(lModel);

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
    const pivotObj = caseGltf.scene.getObjectByName('LBC_LidPivot');
    if (pivotObj) kase.lid = pivotObj;

    // Seat R and L cuffs upright flush onto mid-deck pin shelves (04_Black_3_M.png & 02_Greige_3_M.png!):
    // At Rx(+140 deg), the +40 deg tilted charging deck lies 100% flat (-Y) onto the mid-deck pogo pins,
    // glossy bean fills ~41% case width snugly, matte C-blade crests proud over bean crown & drops into front U-well!
    for (const side of ['R', 'L']) {
      const s = side === 'R' ? 1 : -1;
      const anchor = new THREE.Group();
      anchor.name = `LBC_Seat_${side}`;
      anchor.position.set(s * CASE0.budSeat.pos[0], CASE0.budSeat.pos[1], CASE0.budSeat.pos[2]);
      anchor.rotation.set(rad(140), 0, 0);
      const seatBud = (side === 'R' ? rModel : lModel).clone(true);
      seatBud.scale.setScalar(CASE0.budSeat.scale);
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
