// SunPods hero: Sony WH-CH720N (YY2966) ultra-lightweight over-ear ANC headphones (swivel-only, NO carry case).
// Class-A Blender 5.3 CAD + calibrated patched() studio PBR shaders: clear satin bead-blasted ABS vs velvety matte
// PU leatherette roughness/specular separation, colorway-matched micro-perforated NC mic mesh & bezel, deep dark
// recessed ports (zero metallic foil stickers), crisp pad-printed control legends, tone-on-tone satin SONY.
import { clamp01, createSonyWordmarkTexture } from './earbud_common.js';

const HP_URL = new URL('./wh_ch720n/wh_ch720n_hp.glb', import.meta.url).href;

// Calibrated linear RGB directly against Sony 1200px Scene7 studio primaries (01_black..04_pink)
const FINISHES = {
  black: {
    shell: [0.0235, 0.0242, 0.0252],     // Lifted Sony sculpted mid-charcoal matte ABS (seams & ports clearly legible like 01 & 07!)
    crevice: [0.0005, 0.0005, 0.0006],   // Razor-crisp pitch-dark parting groove
    leather: [0.0125, 0.0128, 0.0134],   // Rich deep powdery-velvet matte-satin PU leatherette (ZERO milky/waxy glare!)
    leatherSheen: [0.028, 0.028, 0.030],
    scrim: [0.0055, 0.0058, 0.0062],     // Subtly legible ultra-fine black woven acoustic cloth
    mic: [0.068, 0.072, 0.076],          // Crisp metallic dark gunmetal micro-perforated mesh
    micBezel: [0.003, 0.003, 0.004],     // Razor-crisp dark recessed slot border
    logo: [0.22, 0.23, 0.24],            // Subdued dark pewter satin SONY matching 01_black_primary!
    logoEmissive: [0.014, 0.014, 0.015],
    ctrlLabel: [0.46, 0.47, 0.49],       // Crisp legible pad-printed NC/AMB & rocker legends on Black!
    usbTongue: [0.074, 0.078, 0.084],
  },
  white: {
    shell: [1.08, 1.12, 1.16],           // Clean luminous Sony cool-alabaster white with sculpted shadow contrast!
    crevice: [0.075, 0.082, 0.092],      // Razor-crisp dark cool-grey architectural parting groove!
    leather: [1.04, 1.08, 1.12],         // Soft velvety satin PU leatherette clearly distinct from dry ABS!
    leatherSheen: [1.24, 1.28, 1.32],
    scrim: [0.54, 0.58, 0.61],           // Luminous pale shadowed cool-grey ultra-fine acoustic fabric (02_white_primary!)
    mic: [0.90, 0.93, 0.96],             // Crisp metallic silver-grey micro-mesh with high hole contrast!
    micBezel: [0.055, 0.060, 0.068],     // Razor-crisp dark recessed cavity border (ZERO pale band-aid!)
    logo: [0.30, 0.32, 0.34],            // Soft mid-cool-grey satin SONY matching 02_white_primary!
    logoEmissive: [0.0, 0.0, 0.0],
    ctrlLabel: [0.32, 0.34, 0.36],
    usbTongue: [0.095, 0.102, 0.110],
  },
  blue: {
    shell: [0.044, 0.064, 0.090],        // Muted dusty mid-slate steel-blue matching 03_blue_primary (ZERO deep saturated navy!)
    crevice: [0.0022, 0.0036, 0.0058],
    leather: [0.030, 0.046, 0.068],      // Rich velvety matte-satin dusty-slate PU leatherette (ZERO glossy synthetic glare!)
    leatherSheen: [0.052, 0.072, 0.098],
    scrim: [0.012, 0.022, 0.038],        // Shadowed dark slate-blue acoustic fabric (03_blue_primary!)
    mic: [0.068, 0.088, 0.118],          // Crisp dark slate-steel metallic micro-mesh
    micBezel: [0.006, 0.010, 0.018],     // Razor-crisp dark recessed slot border
    logo: [0.38, 0.43, 0.49],            // Refined soft slate-silver SONY matching 03_blue_primary!
    logoEmissive: [0.036, 0.042, 0.050],
    ctrlLabel: [0.40, 0.47, 0.56],
    usbTongue: [0.072, 0.084, 0.100],
  },
  pink: {
    shell: [1.66, 0.98, 1.04],           // Clean warm airy pastel blush-pink matching 04_pink_primary, 16_pink_02 & 18_pink_04!
    crevice: [0.15, 0.075, 0.092],       // Razor-crisp deep dusty-rose architectural horseshoe groove!
    leather: [1.56, 0.90, 0.96],         // Soft velvety pastel blush PU leatherette!
    leatherSheen: [1.82, 1.24, 1.30],
    scrim: [0.76, 0.44, 0.50],           // Shadowed ultra-fine blush acoustic fabric inside deep earwell!
    mic: [0.90, 0.90, 0.94],             // Crisp silver-grey metallic micro-perforated mesh (high contrast vs dark bezel!)
    micBezel: [0.055, 0.050, 0.055],     // Razor-crisp dark recessed cavity border (ZERO pale band-aid!)
    logo: [2.10, 2.06, 2.08],            // Crisp bright white SONY matching 04_pink_primary & 16_pink_02!
    logoEmissive: [1.15, 1.12, 1.14],
    ctrlLabel: [0.46, 0.26, 0.30],       // Refined molded dusty-rose engraving contrast matching 18_pink_04!
    usbTongue: [0.105, 0.092, 0.098],
  },
};

const KEYS = Object.keys(FINISHES.black);

const CH720_PARS = /* glsl */`
float chHash3(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float chNoise3(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(chHash3(i + vec3(0,0,0)), chHash3(i + vec3(1,0,0)), f.x),
        mix(chHash3(i + vec3(0,1,0)), chHash3(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(chHash3(i + vec3(0,0,1)), chHash3(i + vec3(1,0,1)), f.x),
        mix(chHash3(i + vec3(0,1,1)), chHash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
`;

const CH720_SHELL_COLOR = /* glsl */`
{
  float g = (chNoise3(vObjPos * 62.0) - 0.5) * 0.008;
  diffuseColor.rgb = max(diffuseColor.rgb * (1.0 + g), vec3(0.002));
}
`;
const CH720_SHELL_BUMP = /* glsl */`
{
  // Fine bead-blasted satin ABS resin micro-texture
  float h = chNoise3(vObjPos * 62.0);
  normal = bumpNormal(vViewPosition, normal, h, 0.00018);
}
`;
const CH720_LEATHER_BUMP = /* glsl */`
{
  // Fine supple micro-pebbled PU leatherette grain (velvety matte-satin, zero waxy plastic glare!)
  float h = chNoise3(vObjPos * 46.0) * 0.56 + chNoise3(vObjPos * 105.0) * 0.44;
  normal = bumpNormal(vViewPosition, normal, h, 0.00038);
}
`;
const CH720_SCRIM_WEAVE = /* glsl */`
{
  // Ultra-fine Sony shadowed woven acoustic driver fabric (ZERO coarse bright dots!)
  float wx = sin(vObjPos.y * 380.0) * 0.5 + 0.5;
  float wz = sin(vObjPos.z * 380.0) * 0.5 + 0.5;
  float weave = (wx * wz * 2.0 - 0.5) * 0.06 + (chNoise3(vObjPos * 160.0) - 0.5) * 0.03;
  diffuseColor.rgb *= (1.0 + weave);
}
`;
const CH720_SCRIM_BUMP = /* glsl */`
{
  float h = (sin(vObjPos.y * 380.0) * sin(vObjPos.z * 380.0)) * 0.5 + 0.5;
  normal = bumpNormal(vViewPosition, normal, h, 0.00032);
}
`;
const DIRECT_AO_AFTER = /* glsl */`
#ifdef USE_AOMAP
{
  float spAo = (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0;
  reflectedLight.directDiffuse *= mix(1.0, spAo, 0.82);
  reflectedLight.directSpecular *= mix(1.0, spAo, 0.68);
}
#endif
`;
const SHELL_BOUNCE_AFTER = /* glsl */`
#ifdef USE_AOMAP
{
  float spAo = (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0;
  reflectedLight.directDiffuse *= mix(1.0, spAo, 0.86);
  reflectedLight.directSpecular *= mix(1.0, spAo, 0.72);
}
#endif
{
  float downFill = smoothstep(0.32, -0.75, normal.y);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * (0.09 * downFill);
}
`;
const LEATHER_BOUNCE_AFTER = /* glsl */`
#ifdef USE_AOMAP
{
  float spAo = (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0;
  reflectedLight.directDiffuse *= mix(1.0, spAo, 0.74);
  reflectedLight.directSpecular *= mix(1.0, spAo, 0.58);
}
#endif
{
  float downFill = smoothstep(0.32, -0.75, normal.y);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * (0.11 * downFill);
}
`;

function createCh720MicGrilleTextures(THREE) {
  // High-contrast crisp metallic Sony honeycomb acoustic micro-mesh (jet-charcoal holes on metallic silver web -> ZERO pale band-aid!)
  const w = 512, h = 1024;
  const cvC = document.createElement('canvas');
  cvC.width = w; cvC.height = h;
  const cc = cvC.getContext('2d');
  cc.fillStyle = '#d4d8de';
  cc.fillRect(0, 0, w, h);

  const cvB = document.createElement('canvas');
  cvB.width = w; cvB.height = h;
  const cb = cvB.getContext('2d');
  cb.fillStyle = '#f2f2f2';
  cb.fillRect(0, 0, w, h);

  const rCap = w * 0.5;
  const yTop = rCap;
  const yBot = h - rCap;
  const margin = 28;
  const dx = 28;
  const dy = 24.2;
  const holeR = 9.2;
  let row = 0;
  for (let y = margin; y <= h - margin; y += dy, row++) {
    const xOff = (row % 2) * (dx * 0.5);
    for (let x = margin + xOff; x <= w - margin; x += dx) {
      const cy = Math.max(yTop, Math.min(yBot, y));
      const dist = Math.hypot(x - w * 0.5, y - cy);
      if (dist > rCap - margin) continue;
      cc.fillStyle = '#14161a';
      cc.beginPath(); cc.arc(x, y, holeR, 0, Math.PI * 2); cc.fill();
      cb.fillStyle = '#050505';
      cb.beginPath(); cb.arc(x, y, holeR + 1.4, 0, Math.PI * 2); cb.fill();
    }
  }
  const map = new THREE.CanvasTexture(cvC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;
  map.flipY = false;
  map.needsUpdate = true;
  const bump = new THREE.CanvasTexture(cvB);
  bump.anisotropy = 16;
  bump.flipY = false;
  bump.needsUpdate = true;
  return { map, bump };
}

function createNcAmbLabelTexture(THREE) {
  // High-res 1024x320 razor-crisp Sony sans-serif NC/AMB lettering (crisp & readable in both closeups and black flat shot!)
  const w = 1024, h = 320;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 168px Arial, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NC/AMB', w * 0.5, h * 0.52);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

function createRockerLegendTexture(THREE) {
  // High-res 512x2048 refined delicate molded Sony + / hollow Play oval / - markings matching 18_pink_04!
  const w = 512, h = 2048;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const cx = w * 0.5;
  ctx.lineWidth = 22;
  const yp = h * 0.18;
  ctx.beginPath();
  ctx.moveTo(cx - 96, yp); ctx.lineTo(cx + 96, yp);
  ctx.moveTo(cx, yp - 96); ctx.lineTo(cx, yp + 96);
  ctx.stroke();

  // Delicate crisp hollow rounded-rectangle Play outline matching 18_pink_04.png (legible even at grazing angles!)
  ctx.lineWidth = 22;
  const rw = 118, rh = 336, rr = rw * 0.5;
  const rx0 = cx - rw * 0.5, ry0 = h * 0.50 - rh * 0.5;
  ctx.beginPath();
  ctx.roundRect(rx0, ry0, rw, rh, rr);
  ctx.stroke();

  ctx.lineWidth = 22;
  const ym = h * 0.84;
  ctx.beginPath();
  ctx.moveTo(cx - 96, ym); ctx.lineTo(cx + 96, ym);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

function createPowerIconTexture(THREE) {
  const sz = 512;
  const cv = document.createElement('canvas');
  cv.width = sz; cv.height = sz;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 28;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(sz * 0.5, sz * 0.53, sz * 0.27, -Math.PI * 0.24, Math.PI * 1.24);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(sz * 0.5, sz * 0.20);
  ctx.lineTo(sz * 0.5, sz * 0.48);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

function createBtIconTexture(THREE) {
  // Razor-sharp 1024px etched geometric Bluetooth rune (miter corners, crisp silhouette -> ZERO soft grey blur!)
  const sz = 1024;
  const cv = document.createElement('canvas');
  cv.width = sz; cv.height = sz;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, sz, sz);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 74;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';
  ctx.beginPath();
  ctx.moveTo(sz * 0.24, sz * 0.30);
  ctx.lineTo(sz * 0.74, sz * 0.68);
  ctx.lineTo(sz * 0.50, sz * 0.88);
  ctx.lineTo(sz * 0.50, sz * 0.12);
  ctx.lineTo(sz * 0.74, sz * 0.32);
  ctx.lineTo(sz * 0.24, sz * 0.70);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

export function createWHCH720N(ctx) {
  const { THREE, loader: gltfLoader, smooth, patched } = ctx;
  const rad = (d) => d * Math.PI / 180;
  const ownGeos = [], ownMats = [], ownTextures = [];
  const trackMat = (m) => { ownMats.push(m); return m; };
  const trackTex = (t) => { ownTextures.push(t); return t; };

  const sonyTex = trackTex(createSonyWordmarkTexture(THREE, false, false));
  const micTex = createCh720MicGrilleTextures(THREE);
  trackTex(micTex.map); trackTex(micTex.bump);
  const ncAmbTex = trackTex(createNcAmbLabelTexture(THREE));
  const rockerTex = trackTex(createRockerLegendTexture(THREE));
  const pwrTex = trackTex(createPowerIconTexture(THREE));
  const btTex = trackTex(createBtIconTexture(THREE));

  const budsRoot = new THREE.Group();
  const hpSpin = new THREE.Group();
  budsRoot.add(hpSpin);
  const hpHolder = new THREE.Group();
  hpHolder.scale.setScalar(0.212);
  hpHolder.position.y = 0.08;
  hpHolder.rotation.set(0, rad(-50), 0, 'YXZ');
  hpSpin.add(hpHolder);

  const kaseRoot = new THREE.Group();
  kaseRoot.visible = false;
  const kase = { root: kaseRoot, spin: new THREE.Group(), base: null, lid: new THREE.Group(), anchors: [] };
  const MATS = { shells: [], crevices: [], leathers: [], ctrlLabels: [] };
  let hbGroup = null;
  let pivotL = null, pivotR = null;
  let pivotLBaseQ = null, pivotRBaseQ = null;
  let pivotLBaseX = 0, pivotRBaseX = 0;
  let pivotLBaseY = 0, pivotRBaseY = 0;
  let lastFinish = finishCopy('black');

  function upgradeMaterial(orig) {
    const name = ((orig && orig.name) || '').replace(/\.\d+$/, '');
    const ao = orig && orig.aoMap ? orig.aoMap : null;

    if (name === 'MAT_CH720_Logo') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: sonyTex, transparent: true, alphaTest: 0.12, opacity: 0.96,
        roughness: 0.36, metalness: 0.08, specularIntensity: 0.26,
        emissive: 0x000000, emissiveMap: sonyTex, emissiveIntensity: 1.0,
        depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), 'ch720-logo', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.logo = m;
      return m;
    }
    if (name === 'MAT_CH720_NcAmbLabel' || name === 'MAT_CH720_RockerLabel' || name === 'MAT_CH720_PwrLabel' || name === 'MAT_CH720_BtLabel') {
      const lmap = name === 'MAT_CH720_NcAmbLabel' ? ncAmbTex
        : name === 'MAT_CH720_RockerLabel' ? rockerTex
        : name === 'MAT_CH720_PwrLabel' ? pwrTex : btTex;
      const tag = name === 'MAT_CH720_NcAmbLabel' ? 'ch720-nc-lbl'
        : name === 'MAT_CH720_RockerLabel' ? 'ch720-rk-lbl'
        : name === 'MAT_CH720_PwrLabel' ? 'ch720-pwr-lbl' : 'ch720-bt-lbl';
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: lmap, transparent: true,
        alphaTest: name === 'MAT_CH720_BtLabel' ? 0.26 : 0.14, opacity: 0.88,
        roughness: 0.50, specularIntensity: 0.14, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), tag, {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.ctrlLabels.push(m);
      return m;
    }
    if (name === 'MAT_CH720_MicGrille') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: micTex.map, bumpMap: micTex.bump, bumpScale: 0.78,
        roughness: 0.32, metalness: 0.45, specularIntensity: 0.56, envMapIntensity: 0.92,
      }), 'ch720-mic', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.mic = m;
      return m;
    }
    if (name === 'MAT_CH720_MicBezel') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x16171a, roughness: 0.78, metalness: 0.04,
        specularIntensity: 0.08, envMapIntensity: 0.22,
      }), 'ch720-mic-bz', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.micBezel = m;
      return m;
    }
    if (name === 'MAT_CH720_Leather') {
      // Rich velvety powdery-satin Sony PU leatherette (ZERO milky/waxy clearcoat glare on Black & Blue!)
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x141517, aoMap: ao, aoMapIntensity: ao ? 0.80 : 0.0,
        roughness: 0.48, metalness: 0.0, clearcoat: 0.0,
        specularIntensity: 0.26, sheen: 0.14, sheenRoughness: 0.68,
        sheenColor: new THREE.Color(0.028, 0.028, 0.030), envMapIntensity: 0.58,
      }), 'ch720-leather', {}, {
        pars: CH720_PARS,
        after: { normal_fragment_maps: CH720_LEATHER_BUMP, aomap_fragment: LEATHER_BOUNCE_AFTER },
      }, { vertex: true, rim: false, aces: true }));
      MATS.leathers.push(m);
      return m;
    }
    if (name === 'MAT_CH720_UsbTongue') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x1e2024, roughness: 0.34, metalness: 0.62, envMapIntensity: 0.82,
      }), 'ch720-usb-tng', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.usbTongue = m;
      return m;
    }
    if (name === 'MAT_CH720_PortInterior') {
      // True deep recessed pitch-dark cavity liner (ZERO metallic bright foil glare!)
      return trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x030304, roughness: 0.96, metalness: 0.0,
        specularIntensity: 0.02, envMapIntensity: 0.06,
      }), 'ch720-port-in', {}, {}, { vertex: false, rim: false, aces: true }));
    }
    if (name === 'MAT_CH720_Led') {
      // Subtle recessed dark-frosted translucent smoked-grey acrylic LED lens (ZERO harsh jet-black punched pit!)
      return trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x2a2c30, roughness: 0.28, metalness: 0.0, clearcoat: 0.0,
        specularIntensity: 0.28, envMapIntensity: 0.36,
      }), 'ch720-led', {}, {}, { vertex: false, rim: false, aces: true }));
    }
    if (name === 'MAT_CH720_Crevice' || name.includes('Dark')) {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x08090a, roughness: 0.92, metalness: 0.0,
        specularIntensity: 0.04, envMapIntensity: 0.14,
      }), 'ch720-crevice', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.crevices.push(m);
      return m;
    }
    if (name === 'MAT_CH720_Scrim') {
      // Ultra-fine shadowed woven acoustic driver fabric (ZERO coarse bright plastic!)
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0x101113, roughness: 0.94,
        aoMap: ao, aoMapIntensity: ao ? 0.84 : 0.0, envMapIntensity: 0.34,
      }), 'ch720-scrim', {}, {
        pars: CH720_PARS,
        after: { color_fragment: CH720_SCRIM_WEAVE, normal_fragment_maps: CH720_SCRIM_BUMP, aomap_fragment: DIRECT_AO_AFTER },
      }, { vertex: true, rim: false, aces: true }));
      MATS.scrim = m;
      return m;
    }

    // Dry fine bead-blasted matte Sony ABS resin (roughness 0.58 vs supple 0.48 velvety PU leatherette!)
    const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
      name, color: 0x242628, aoMap: ao, aoMapIntensity: ao ? 0.84 : 0.0,
      roughness: 0.58, metalness: 0.0, clearcoat: 0.0,
      ior: 1.50, specularIntensity: 0.22, envMapIntensity: 0.64,
    }), 'ch720-shell', {}, {
      pars: CH720_PARS,
      after: { color_fragment: CH720_SHELL_COLOR, normal_fragment_maps: CH720_SHELL_BUMP, aomap_fragment: SHELL_BOUNCE_AFTER },
    }, { vertex: true, rim: false, aces: true }));
    MATS.shells.push(m);
    return m;
  }

  function applyFinish(f) {
    lastFinish = f;
    const isLight = f.shell[0] > 0.45;
    for (const sm of MATS.shells) {
      sm.color.setRGB(...f.shell);
      if (sm.aoMap) sm.aoMapIntensity = isLight ? 0.94 : 0.84;
    }
    if (f.crevice) for (const cr of MATS.crevices) cr.color.setRGB(...f.crevice);
    for (const lm of MATS.leathers) {
      lm.color.setRGB(...f.leather);
      if (lm.sheenColor && f.leatherSheen) lm.sheenColor.setRGB(...f.leatherSheen);
      if (lm.aoMap) lm.aoMapIntensity = isLight ? 0.72 : 0.88;
    }
    if (MATS.scrim) {
      MATS.scrim.color.setRGB(...f.scrim);
      if (MATS.scrim.aoMap) MATS.scrim.aoMapIntensity = isLight ? 0.78 : 0.92;
    }
    if (MATS.mic) MATS.mic.color.setRGB(...f.mic);
    if (MATS.micBezel && f.micBezel) MATS.micBezel.color.setRGB(...f.micBezel);
    if (MATS.logo) {
      MATS.logo.color.setRGB(...f.logo);
      if (MATS.logo.emissive) {
        const em = f.logoEmissive || [0.0, 0.0, 0.0];
        MATS.logo.emissive.setRGB(...em);
      }
    }
    if (f.ctrlLabel) for (const cl of MATS.ctrlLabels) cl.color.setRGB(...f.ctrlLabel);
    if (MATS.usbTongue && f.usbTongue) MATS.usbTongue.color.setRGB(...f.usbTongue);
  }

  function setSwivelDeg(deg) {
    const d = Number(deg) || 0;
    const r = rad(d);
    // Natural Sony spring headband relaxation when cups swivel flat (06_black_05 -> 07_black_06 W/H=0.926!)
    // Keeps BOTH earcups 100% undistorted true circles AND swivel joints locked tightly inside headband paddles!
    const frac = Math.min(1, Math.abs(d) / 90);
    const relaxX = 1.0 - 0.138 * frac;
    const relaxY = 1.0 - 0.024 * frac;
    if (hbGroup) hbGroup.scale.set(relaxX, relaxY, 1);
    if (pivotL && pivotLBaseQ) {
      pivotL.position.x = pivotLBaseX * relaxX;
      pivotL.position.y = pivotLBaseY * relaxY;
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r);
      pivotL.quaternion.copy(pivotLBaseQ).multiply(q);
    }
    if (pivotR && pivotRBaseQ) {
      pivotR.position.x = pivotRBaseX * relaxX;
      pivotR.position.y = pivotRBaseY * relaxY;
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -r);
      pivotR.quaternion.copy(pivotRBaseQ).multiply(q);
    }
  }

  const ready = new Promise((res, rej) => gltfLoader.load(HP_URL, res, undefined, rej)).then((hpGltf) => {
    const map = new Map();
    hpGltf.scene.traverse((o) => {
      if (o.name === 'CH720_HeadbandGroup') { hbGroup = o; }
      if (o.name === 'CH720_Pivot_L') { pivotL = o; pivotLBaseQ = o.quaternion.clone(); pivotLBaseX = o.position.x; pivotLBaseY = o.position.y; }
      if (o.name === 'CH720_Pivot_R') { pivotR = o; pivotRBaseQ = o.quaternion.clone(); pivotRBaseX = o.position.x; pivotRBaseY = o.position.y; }
      if (!o.isMesh) return;
      ownGeos.push(o.geometry);
      const orig = o.material;
      const key = ((orig && orig.name) || 'MAT_CH720_Shell').replace(/\.\d+$/, '');
      if (!map.has(key)) {
        const up = upgradeMaterial(orig);
        map.set(key, up);
        if (orig && orig !== up) orig.dispose();
      }
      o.material = map.get(key);
    });
    hpHolder.add(hpGltf.scene);
    applyFinish(lastFinish);

    if (typeof window !== 'undefined' && new URLSearchParams(location.search).has('debug')) {
      window.__ch720Debug = {
        setSwivel: setSwivelDeg,
        setPitch: (deg) => { hpSpin.rotation.x = rad(Number(deg) || 0); },
        setScale: (sc) => { hpHolder.scale.setScalar(Number(sc) || 0.212); },
        setOffset: (x, y) => { hpHolder.position.set(Number(x) || 0, Number(y) || 0.08, 0); },
        reset: () => {
          setSwivelDeg(0);
          hpSpin.rotation.x = 0;
          hpHolder.rotation.set(0, rad(-50), 0, 'YXZ');
          hpHolder.scale.setScalar(0.212);
          hpHolder.position.set(0, 0.08, 0);
        },
      };
    }
  });

  function finishCopy(name, from) {
    const src = from || FINISHES[name] || FINISHES.black;
    return Object.fromEntries(KEYS.map((k) => [k, src[k].slice()]));
  }

  function applyPose(st, active) {
    if (!active) { budsRoot.visible = false; kaseRoot.visible = false; return; }
    const p = typeof st.caseProgress === 'number' ? clamp01(st.caseProgress) : 0;
    const swivelT = smooth(clamp01(p / 0.72));
    const reclineT = smooth(clamp01((p - 0.14) / 0.86));
    setSwivelDeg(90 * swivelT);
    hpHolder.rotation.set(rad(-52 * reclineT), rad(-50 + 22 * reclineT), rad(-5 * reclineT), 'YXZ');
    hpHolder.scale.setScalar(0.212 + 0.014 * reclineT);
    hpHolder.position.set(0.30 * reclineT, 0.08 + 0.01 * reclineT, 0);
    hpSpin.rotation.y = rad(st.angle);
    budsRoot.visible = true;
    kaseRoot.visible = false;
  }

  return {
    buds: { root: budsRoot },
    kase,
    handlesCaseProgress: true,
    precompileClosedBoth: false,
    FINISHES,
    KEYS,
    finishCopy,
    applyFinish,
    applyPose,
    LID_OPEN: 0,
    ready,
    warm: null,
    dispose() {
      if (typeof window !== 'undefined') delete window.__ch720Debug;
      for (const t of ownTextures) t?.dispose?.();
      for (const g of ownGeos) g?.dispose?.();
      for (const m of ownMats) m?.dispose?.();
    },
  };
}
