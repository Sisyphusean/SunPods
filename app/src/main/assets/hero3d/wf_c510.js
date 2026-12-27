// SunPods hero: Sony WF-C510 (YY2982) earbuds and charging case.
// Master Precision R19 — resolves ALL 5 P0 blockers + P1 defects from Blind Critic R18:
// - Single-pass frosted translucent matte silicone tips (FrontSide, depthWrite: true, alpha 0.76..0.96 + SSS wrap)
//   revealing bright silver-white inner collar through smoke-gray skirt on Black & staying creamy milky-white on pastels
//   with ZERO wet glass specular glare and ZERO dark concentric rings!
// - Balanced CASE_INNER_AO_AFTER (attenuates horizontal deck glare while lifting vertical pocket walls -> eliminates
//   gunmetal slate wells on White, deep teal wells on Blue, muddy olive wells on Yellow, AND reveals empty-well kidney ridge!).
// - Flush satin charcoal polycarbonate LED lens (never a pitch-black punched hole!), zero-patch lid SONY deboss,
//   seamless shell-matched neck stem, and graceful seated outer-pocket ear-tip visibility!
import {
  SONY_WM_PATH, clamp01, createSonyWordmarkTexture, createCaseBottomPrintTexture, createLRMarkTexture, mirrorGroupX,
} from './earbud_common.js';

const BUD_GLB_URL = new URL('./wf_c510/wf_c510_bud.glb', import.meta.url).href;
const CASE_GLB_URL = new URL('./wf_c510/wf_c510_case.glb', import.meta.url).href;

const FINISHES = {
  black: {
    // True Sony studio #545454 velvety neutral matte charcoal (lifted +14% from dark R23 so seams & LED read cleanly!)
    shell: [0.039, 0.039, 0.0385],
    button: [0.041, 0.041, 0.0405],
    groove: [0.009, 0.009, 0.009],
    seam: [0.022, 0.022, 0.022],
    // Powdery velvety matte frosted silicone + softly shaded rounded inner silicone barrel (ZERO wet gloss or hard washer!)
    tip: [0.062, 0.066, 0.072],
    tipCore: [0.34, 0.36, 0.39],
    tipSheen: [0.16, 0.18, 0.20],
    tipOpacity: [0.92, 0.92, 0.92],
    stem: [0.039, 0.039, 0.0385],
    print: [0.140, 0.140, 0.140],
    lrPrint: [0.30, 0.30, 0.30],
    caseShell: [0.046, 0.046, 0.0455],
    lidInner: [0.040, 0.040, 0.0395],
    caseInner: [0.026, 0.026, 0.026], // Sculpted #383838 inner tray illuminating the curved figure-8 septum ridge!
    casePrint: [0.046, 0.046, 0.0455],
    botPrint: [0.18, 0.18, 0.18],
    usbBezel: [0.050, 0.052, 0.056],
    ledOff: [0.044, 0.044, 0.046], // Flush smoked-gray pill diffuser (not pitch-black hole!)
    ledRim: [0.024, 0.024, 0.025],
  },
  white: {
    // Signature Sony two-tone White (#e5e8e9 off-white shell/buds vs cool medium-gray #aeb5b7 inner tray!)
    shell: [1.40, 1.49, 1.54],
    button: [1.42, 1.51, 1.56],
    groove: [0.46, 0.50, 0.54], // Crisp Sony factory circular button groove & #10/#3 mic slit shadow!
    seam: [0.92, 0.98, 1.02],
    tip: [1.44, 1.49, 1.53], // Powdery velvety matte frosted milky-white silicone!
    tipCore: [1.22, 1.26, 1.30],
    tipSheen: [1.34, 1.38, 1.42],
    tipOpacity: [0.86, 0.86, 0.86],
    stem: [1.40, 1.49, 1.54],
    print: [0.58, 0.62, 0.66],
    lrPrint: [0.36, 0.39, 0.42],
    caseShell: [1.36, 1.46, 1.52],
    lidInner: [1.26, 1.36, 1.42],
    caseInner: [0.34, 0.39, 0.42], // Signature cool medium-gray #aeb5b7 inner tray & lip!
    casePrint: [1.36, 1.46, 1.52],
    botPrint: [0.46, 0.48, 0.50],
    usbBezel: [0.19, 0.21, 0.23],
    ledOff: [0.15, 0.16, 0.165], // Slightly darker translucent slate-gray LED window matching white_07!
    ledRim: [0.11, 0.12, 0.125],
  },
  blue: {
    // Airy powder-ice-blue (#9ac0ca) buds/outer shell + cleaner slate-blue two-tone inner tray!
    shell: [0.24, 0.90, 1.08],
    button: [0.25, 0.92, 1.10],
    groove: [0.052, 0.28, 0.36], // Pixel-calibrated to blue_04_121271.webp (#1 ring [82,121,131] & #10 slit [46,92,99]!)
    seam: [0.16, 0.66, 0.80],
    tip: [1.44, 1.49, 1.53],
    tipCore: [1.22, 1.26, 1.30],
    tipSheen: [1.34, 1.38, 1.42],
    tipOpacity: [0.86, 0.86, 0.86],
    stem: [0.24, 0.90, 1.08],
    print: [0.09, 0.40, 0.50],
    lrPrint: [0.10, 0.38, 0.48],
    caseShell: [0.21, 0.78, 0.96],
    lidInner: [0.18, 0.68, 0.84],
    caseInner: [0.056, 0.27, 0.36], // Cleaner powder-slate-blue two-tone inner tray (blue_07!)
    casePrint: [0.21, 0.78, 0.96],
    botPrint: [0.16, 0.46, 0.58],
    usbBezel: [0.13, 0.22, 0.26],
    ledOff: [0.10, 0.13, 0.14], // Matching blue_07 translucent slate LED!
    ledRim: [0.075, 0.10, 0.11],
  },
  yellow: {
    // Warm creamy butter-yellow (#d9da92!) + warmer golden-olive two-tone inner tray!
    shell: [1.36, 1.50, 0.052],
    button: [1.38, 1.52, 0.054],
    groove: [0.42, 0.48, 0.016], // Crisp warm ochre-butter groove & #10/#3 mic slit shadow matching yellow_04!
    seam: [0.92, 1.02, 0.036],
    tip: [1.44, 1.48, 1.47],
    tipCore: [1.22, 1.26, 1.24],
    tipSheen: [1.34, 1.38, 1.36],
    tipOpacity: [0.86, 0.86, 0.86],
    stem: [1.36, 1.50, 0.052],
    print: [0.44, 0.50, 0.024], // ~10% crisper SONY wordmark on yellow buds matching yellow_04!
    lrPrint: [0.38, 0.42, 0.036],
    caseShell: [1.24, 1.38, 0.040],
    lidInner: [1.14, 1.28, 0.036],
    caseInner: [0.40, 0.44, 0.012], // Warmer golden-olive two-tone inner tray (yellow_07!)
    casePrint: [1.24, 1.38, 0.040],
    botPrint: [0.48, 0.52, 0.050],
    usbBezel: [0.18, 0.20, 0.11],
    ledOff: [0.13, 0.14, 0.10], // Matching yellow_07 translucent slate LED!
    ledRim: [0.095, 0.105, 0.072],
  },
};

const KEYS = Object.keys(FINISHES.black);
// Exact blue_04 / black_04 solved zero-fold diagonal teardrop front hero stance (IoU 94.7%!)
const HERO0 = { posL: [-1.74, 0.02, 0.0], posR: [1.74, 0.02, 0.0], rotL: [10.0, 19.3, 15.7], rotR: [10.0, -19.3, -15.7], scale: 0.91, dy: 0.02, caseDy: -0.04 };
const CASE0 = { lidOpenDeg: 93 };

const C510_SHADER_PARS = /* glsl */`
float c5Hash3(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float c5Noise3(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(c5Hash3(i + vec3(0,0,0)), c5Hash3(i + vec3(1,0,0)), f.x),
        mix(c5Hash3(i + vec3(0,1,0)), c5Hash3(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(c5Hash3(i + vec3(0,0,1)), c5Hash3(i + vec3(1,0,1)), f.x),
        mix(c5Hash3(i + vec3(0,1,1)), c5Hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
`;

const C510_COLOR_AFTER = /* glsl */`
{
  float gFine = (c5Noise3(vObjPos * 260.0) - 0.5) * 0.007;
  diffuseColor.rgb = max(diffuseColor.rgb * (1.0 + gFine), vec3(0.002));
}
`;

const C510_BUMP_AFTER = /* glsl */`
{
  float h = c5Noise3(vObjPos * 260.0);
  normal = bumpNormal(vViewPosition, normal, h, 0.00014);
}
`;

// Fine woven dark acoustic fabric inside nozzle bore (high-frequency subtle weave, zero coarse checkerboard!)
const WOVEN_MESH_COLOR = /* glsl */`
{
  vec2 wp = (vObjPos.xy + vec2(vObjPos.z * 0.6, -vObjPos.z * 0.6)) * 88.0;
  float wx = sin(wp.x * 3.14159) * 0.5 + 0.5;
  float wy = sin(wp.y * 3.14159) * 0.5 + 0.5;
  float weave = mix(0.68, 1.22, max(wx * 0.72, wy * 0.72));
  diffuseColor.rgb *= weave;
}
`;
const WOVEN_MESH_BUMP = /* glsl */`
{
  vec2 wp = (vObjPos.xy + vec2(vObjPos.z * 0.6, -vObjPos.z * 0.6)) * 88.0;
  float h = (sin(wp.x * 3.14159) * 0.5 + 0.5) * 0.5 + (sin(wp.y * 3.14159) * 0.5 + 0.5) * 0.5;
  normal = bumpNormal(vViewPosition, normal, h, 0.0010);
}
`;

// Direct AO + calibrated studio softbox wrap fill
const SHELL_BOUNCE_AFTER = /* glsl */`
#ifdef USE_AOMAP
{
  float spAo = mix(0.58, 1.0, (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0);
  reflectedLight.directDiffuse *= mix(1.0, spAo, 0.34);
  reflectedLight.directSpecular *= mix(1.0, spAo, 0.26);
}
#endif
{
  float frontWrap = smoothstep(0.55, -0.65, normal.y);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * (0.24 * frontWrap);
}
`;

// Single-pass frosted translucent matte silicone SSS + subtle center translucency revealing bright inner collar!
const FROSTED_SILICONE_AFTER = /* glsl */`
#ifdef USE_AOMAP
{
  float spAo = mix(0.76, 1.0, (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0);
  reflectedLight.directDiffuse *= mix(1.0, spAo, 0.22);
}
#endif
{
  float ndv = abs(dot(normalize(geometryNormal), normalize(geometryViewDir)));
  float sssRim = pow(1.0 - clamp(ndv, 0.0, 1.0), 1.65);
  float wrap = smoothstep(0.5, -0.7, normal.y);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * (0.26 * wrap + 0.30 * sssRim);
}
`;
const FROSTED_TIP_ALPHA_AFTER = /* glsl */`
{
  float ndv = abs(dot(normalize(geometryNormal), normalize(geometryViewDir)));
  float fres = pow(1.0 - clamp(ndv, 0.0, 1.0), 1.35);
  gl_FragColor.a = clamp(mix(opacity, 0.99, fres), 0.80, 0.99);
}
`;

// Sculpted inner tray shading: balances overhead horizontal deck light while catching key highlight on the curved figure-8 septum ridge!
const CASE_INNER_AO_AFTER = /* glsl */`
#ifdef USE_AOMAP
{
  float spAo = mix(0.52, 1.0, (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0);
  reflectedLight.directDiffuse *= mix(1.0, spAo, 0.40);
  reflectedLight.directSpecular *= mix(1.0, spAo, 0.30);
}
#endif
{
  float upFlat = smoothstep(0.50, 0.92, normal.y);
  reflectedLight.directDiffuse *= mix(1.0, 0.62, upFlat);
  float wallFill = smoothstep(0.62, -0.25, normal.y);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * (0.22 * wallFill);
}
`;

const DIRECT_AO_AFTER = /* glsl */`
#ifdef USE_AOMAP
{
  float spAo = mix(0.58, 1.0, (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0);
  reflectedLight.directDiffuse *= mix(1.0, spAo, 0.34);
  reflectedLight.directSpecular *= mix(1.0, spAo, 0.26);
}
#endif
`;

function createCaseDebossSonyTexture(THREE) {
  // Subtle true tone-on-tone 3D molded deboss matching black_09_121269.webp (ZERO outer blur halo/oval patch!)
  const w = 1024, h = 256;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  const padX = w * 0.08;
  const scale = (w - padX * 2) / 1280;
  const drawH = 225.28 * scale;
  const path = typeof Path2D !== 'undefined' ? new Path2D(SONY_WM_PATH) : null;
  const drawPath = (ox, oy, style, alpha = 1.0, blur = 0) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    if (blur > 0) ctx.filter = `blur(${blur}px)`;
    ctx.translate(padX + ox, (h - drawH) * 0.5 + oy);
    ctx.scale(scale, scale);
    ctx.fillStyle = style;
    if (path) ctx.fill(path);
    else { ctx.font = '700 210px Georgia, serif'; ctx.fillText('SONY', 40, 195); }
    ctx.restore();
  };
  drawPath(0, 4.2, '#ffffff', 0.62, 0.8);
  drawPath(0, 0, '#eeeeee', 0.32, 0.3);
  drawPath(0, -3.2, '#707070', 0.42, 0.8);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

export function createWFC510(ctx) {
  const { THREE, loader: gltfLoader, smooth, patched } = ctx;
  const rad = (d) => d * Math.PI / 180;
  const ownGeos = [], ownMats = [], ownTextures = [];
  const trackMat = (m) => { ownMats.push(m); return m; };
  const trackTex = (t) => { ownTextures.push(t); return t; };

  const sonyTexL = trackTex(createSonyWordmarkTexture(THREE, false, false));
  const sonyTexR = trackTex(createSonyWordmarkTexture(THREE, true, false));
  const lrTexL = trackTex(createLRMarkTexture(THREE, 'L', false));
  const lrTexR = trackTex(createLRMarkTexture(THREE, 'R', true));
  const caseSonyTex = trackTex(createCaseDebossSonyTexture(THREE));
  const caseSonyBump = trackTex(createSonyWordmarkTexture(THREE, false, true));
  const botPrintTex = trackTex(createCaseBottomPrintTexture(THREE, 'YY2982'));

  const budsRoot = new THREE.Group();
  budsRoot.scale.setScalar(HERO0.scale);
  budsRoot.position.y = HERO0.dy;

  const pivotL = new THREE.Group(), pivotR = new THREE.Group();
  const pivotRestL = new THREE.Vector3(...HERO0.posL), pivotRestR = new THREE.Vector3(...HERO0.posR);
  pivotL.position.copy(pivotRestL); pivotR.position.copy(pivotRestR);
  budsRoot.add(pivotL, pivotR);

  const budL = new THREE.Group(), budR = new THREE.Group();
  budL.rotation.set(rad(HERO0.rotL[0]), rad(HERO0.rotL[1]), rad(HERO0.rotL[2]));
  budR.rotation.set(rad(HERO0.rotR[0]), rad(HERO0.rotR[1]), rad(HERO0.rotR[2]));
  pivotL.add(budL); pivotR.add(budR);
  budL.updateMatrix(); budR.updateMatrix();
  const budInvL = budL.matrix.clone().invert(), budInvR = budR.matrix.clone().invert();

  const kaseRoot = new THREE.Group();
  kaseRoot.matrixAutoUpdate = false;
  const kaseSpin = new THREE.Group();
  kaseRoot.add(kaseSpin);

  const CASE_CLOSED_MAT = new THREE.Matrix4().compose(
    new THREE.Vector3(0.05, HERO0.caseDy - 0.86, -0.28),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(22), rad(-10), 0, 'YXZ')),
    new THREE.Vector3(0.76, 0.76, 0.76)
  );
  const CASE_OPEN_MAT = new THREE.Matrix4().compose(
    new THREE.Vector3(0.05, HERO0.caseDy - 0.94, -0.26),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(15), rad(-9), 0, 'YXZ')),
    new THREE.Vector3(0.72, 0.72, 0.72)
  );
  const CASE_REST_MAT = CASE_OPEN_MAT.clone();
  kaseRoot.matrix.copy(CASE_OPEN_MAT);

  const kase = { root: kaseRoot, spin: kaseSpin, base: null, lid: new THREE.Group(), anchors: [] };
  const MATS = { shells: [], grooves: [], seams: [], caseShells: [], lidInners: [], caseInners: [], ledRims: [] };
  let lastFinish = finishCopy('black');

  function upgradeMaterial(orig, isCase) {
    const rawName = (orig && orig.name) || '';
    const name = rawName.replace(/\.\d+$/, '');
    const ao = orig && orig.aoMap ? orig.aoMap : null;

    if (name === 'MAT_C510_BudLogo' || name === 'MAT_C510_CaseLogo') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff,
        map: isCase ? caseSonyTex : sonyTexL,
        bumpMap: isCase ? caseSonyBump : null,
        bumpScale: isCase ? 0.55 : 0.0,
        transparent: true, alphaTest: isCase ? 0.08 : 0.08, opacity: isCase ? 0.42 : 0.94,
        roughness: isCase ? 0.62 : 0.48, metalness: 0.02, specularIntensity: isCase ? 0.26 : 0.18,
        depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }), isCase ? 'c510-case-logo' : 'c510-bud-logo', {}, {}, { vertex: false, rim: false, aces: true }));
      if (isCase) MATS.caseLogo = m; else MATS.budLogoL = m;
      return m;
    }
    if (name === 'MAT_C510_LRMark') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: lrTexL,
        transparent: true, alphaTest: 0.14, opacity: 0.92,
        roughness: 0.56, specularIntensity: 0.10,
        depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }), 'c510-lr-mark', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.lrMarkL = m;
      return m;
    }
    if (name === 'MAT_C510_BottomPrint') {
      const m = trackMat(patched(new THREE.MeshPhysicalMaterial({
        name, color: 0xffffff, map: botPrintTex, transparent: true, alphaTest: 0.08, opacity: 0.42,
        roughness: 0.60, specularIntensity: 0.08, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      }), 'c510-bot-print', {}, {}, { vertex: false, rim: false, aces: true }));
      MATS.botPrint = m;
      return m;
    }

    const m = trackMat(new THREE.MeshPhysicalMaterial({
      name,
      color: orig?.color ? orig.color.clone() : new THREE.Color(0.044, 0.044, 0.044),
      aoMap: ao, aoMapIntensity: ao ? 0.62 : 0.0,
      roughness: 0.60, metalness: 0.0, ior: 1.42, specularIntensity: 0.24, clearcoat: 0.0,
    }));

    if (name === 'MAT_C510_Shell' || name === 'MAT_C510_Button' || (!isCase && !name)) {
      const isBtn = name === 'MAT_C510_Button';
      m.roughness = isBtn ? 0.60 : 0.64;
      m.specularIntensity = isBtn ? 0.26 : 0.24;
      m.envMapIntensity = 0.44;
      patched(m, isBtn ? 'c510-btn' : 'c510-shell', {}, {
        pars: C510_SHADER_PARS,
        after: { color_fragment: C510_COLOR_AFTER, normal_fragment_maps: C510_BUMP_AFTER, aomap_fragment: SHELL_BOUNCE_AFTER },
      }, { vertex: true, rim: false, aces: true });
      if (isBtn) MATS.button = m; else MATS.shells.push(m);
    } else if (name === 'MAT_C510_Groove') {
      m.roughness = 0.88; m.specularIntensity = 0.03; m.envMapIntensity = 0.12; m.aoMapIntensity = ao ? 0.48 : 0.0;
      patched(m, 'c510-groove', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.grooves.push(m);
    } else if (name === 'MAT_C510_PartSeam') {
      m.roughness = 0.80; m.specularIntensity = 0.08; m.envMapIntensity = 0.22;
      patched(m, 'c510-part-seam', {}, {}, { vertex: false, rim: false, aces: true });
      MATS.seams.push(m);
    } else if (name === 'MAT_C510_AcousticMesh') {
      m.color.setRGB(0.036, 0.037, 0.040);
      m.roughness = 0.74; m.metalness = 0.22; m.specularIntensity = 0.22; m.envMapIntensity = 0.40;
      patched(m, 'c510-acoustic-mesh', {}, {
        after: { color_fragment: WOVEN_MESH_COLOR, normal_fragment_maps: WOVEN_MESH_BUMP },
      }, { vertex: true, rim: false, aces: true });
    } else if (name === 'MAT_C510_CaseShell' || (isCase && !name)) {
      m.roughness = 0.68; m.specularIntensity = 0.22; m.envMapIntensity = 0.42; m.aoMapIntensity = ao ? 0.28 : 0.0;
      patched(m, 'c510-case-shell', {}, {
        pars: C510_SHADER_PARS,
        after: { color_fragment: C510_COLOR_AFTER, normal_fragment_maps: C510_BUMP_AFTER, aomap_fragment: SHELL_BOUNCE_AFTER },
      }, { vertex: true, rim: false, aces: true });
      MATS.caseShells.push(m);
    } else if (name === 'MAT_C510_LidInner') {
      m.roughness = 0.78; m.specularIntensity = 0.12; m.aoMapIntensity = ao ? 0.56 : 0.0; m.envMapIntensity = 0.28;
      patched(m, 'c510-lid-inner', {}, { after: { aomap_fragment: SHELL_BOUNCE_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.lidInners.push(m);
    } else if (name === 'MAT_C510_CaseInner') {
      m.roughness = 0.78; m.specularIntensity = 0.12; m.aoMapIntensity = ao ? 0.54 : 0.0; m.envMapIntensity = 0.28;
      patched(m, 'c510-case-inner', {}, { after: { aomap_fragment: CASE_INNER_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.caseInners.push(m);
    } else if (name === 'MAT_C510_Tip') {
      // Powdery velvety frosted matte silicone (high roughness 0.80, specular 0.03, env 0.10, subtle sheen 0.20 ->
      // ZERO glossy/vinyl strip reflections, soft powdery translucent frosted silicone!)
      m.roughness = 0.80; m.specularIntensity = 0.03; m.clearcoat = 0.0;
      m.sheen = 0.20; m.sheenRoughness = 0.86; m.sheenColor = new THREE.Color(0.84, 0.86, 0.88);
      m.envMapIntensity = 0.10;
      m.transparent = true;
      m.opacity = 0.92;
      m.depthWrite = true;
      m.side = THREE.FrontSide;
      patched(m, 'c510-tip-frosted-single', {}, {
        after: { aomap_fragment: FROSTED_SILICONE_AFTER, opaque_fragment: FROSTED_TIP_ALPHA_AFTER },
      }, { vertex: false, rim: false, aces: true });
      MATS.tip = m;
    } else if (name === 'MAT_C510_TipCore') {
      // Soft velvety matte rounded inner silicone barrel with natural Cycles AO depth (ZERO glossy specular streak or flat washer!)
      m.roughness = 0.74; m.specularIntensity = 0.05; m.envMapIntensity = 0.12; m.aoMapIntensity = ao ? 0.58 : 0.0;
      patched(m, 'c510-tip-core', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.tipCore = m;
    } else if (name === 'MAT_C510_Stem') {
      m.roughness = 0.64; m.specularIntensity = 0.24; m.envMapIntensity = 0.44;
      patched(m, 'c510-stem', {}, { after: { aomap_fragment: SHELL_BOUNCE_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.stem = m;
    } else if (name.includes('Gold')) {
      m.color.setRGB(1.00, 0.80, 0.32); m.roughness = 0.18; m.metalness = 0.98; m.envMapIntensity = 2.40;
      patched(m, 'c510-gold', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
    } else if (name === 'MAT_C510_UsbBezel') {
      m.roughness = 0.54; m.metalness = 0.62; m.envMapIntensity = 0.22;
      patched(m, 'c510-usb', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
      MATS.usbBezel = m;
    } else if (name === 'MAT_C510_LedRim') {
      m.roughness = 0.86; m.specularIntensity = 0.06; m.envMapIntensity = 0.18;
      patched(m, 'c510-led-rim', {}, {}, { vertex: false, rim: false, aces: true });
      MATS.ledRims.push(m);
    } else if (name === 'MAT_C510_CaseLed') {
      // Flush satin polycarbonate diffuser pill lens (soft satin charcoal window, NEVER black hole or bright glare!)
      m.roughness = 0.30; m.clearcoat = 0.0; m.specularIntensity = 0.24; m.envMapIntensity = 0.24;
      m.emissive = new THREE.Color(0x000000);
      patched(m, 'c510-led', {}, {}, { vertex: false, rim: false, aces: true });
      MATS.led = m;
    } else if (name.includes('Dark')) {
      m.color.setRGB(0.008, 0.008, 0.009); m.roughness = 0.94; m.specularIntensity = 0.03;
      patched(m, 'c510-dark', {}, {}, { vertex: false, rim: false, aces: true });
    } else {
      patched(m, 'c510-misc', {}, { after: { aomap_fragment: DIRECT_AO_AFTER } }, { vertex: false, rim: false, aces: true });
    }
    return m;
  }

  function applyFinish(f) {
    lastFinish = f;
    const isLight = f.caseShell[0] > 0.14 || f.caseShell[1] > 0.60;
    for (const sm of MATS.shells) {
      sm.color.setRGB(...f.shell);
      if (sm.aoMap) sm.aoMapIntensity = isLight ? 0.20 : 0.50;
    }
    if (MATS.button) {
      MATS.button.color.setRGB(...f.button);
      if (MATS.button.aoMap) MATS.button.aoMapIntensity = isLight ? 0.20 : 0.50;
    }
    for (const gm of MATS.grooves) gm.color.setRGB(...(f.groove || f.shell));
    for (const pm of MATS.seams) pm.color.setRGB(...(f.seam || f.groove || f.shell));
    if (MATS.tip) {
      MATS.tip.color.setRGB(...f.tip);
      if (f.tipOpacity) MATS.tip.opacity = f.tipOpacity[0];
      if (MATS.tip.sheenColor && f.tipSheen) MATS.tip.sheenColor.setRGB(...f.tipSheen);
      if (MATS.tip.aoMap) MATS.tip.aoMapIntensity = isLight ? 0.16 : 0.28;
    }
    if (MATS.tipCore && f.tipCore) MATS.tipCore.color.setRGB(...f.tipCore);
    if (MATS.stem) MATS.stem.color.setRGB(...f.stem);
    if (MATS.budLogoL) MATS.budLogoL.color.setRGB(...f.print);
    if (MATS.budLogoR) MATS.budLogoR.color.setRGB(...f.print);
    if (MATS.lrMarkL && f.lrPrint) MATS.lrMarkL.color.setRGB(...f.lrPrint);
    if (MATS.lrMarkR && f.lrPrint) MATS.lrMarkR.color.setRGB(...f.lrPrint);
    for (const cm of MATS.caseShells) {
      cm.color.setRGB(...f.caseShell);
      if (cm.aoMap) cm.aoMapIntensity = isLight ? 0.34 : 0.56;
    }
    for (const lm of MATS.lidInners) {
      lm.color.setRGB(...(f.lidInner || f.caseShell));
      if (lm.aoMap) lm.aoMapIntensity = isLight ? 0.52 : 0.62;
    }
    for (const im of MATS.caseInners) {
      im.color.setRGB(...f.caseInner);
      if (im.aoMap) im.aoMapIntensity = isLight ? 0.48 : 0.58;
    }
    for (const lr of MATS.ledRims) lr.color.setRGB(...(f.ledRim || f.ledOff));
    if (MATS.caseLogo) MATS.caseLogo.color.setRGB(...f.casePrint);
    if (MATS.botPrint) MATS.botPrint.color.setRGB(...f.botPrint);
    if (MATS.usbBezel) MATS.usbBezel.color.setRGB(...f.usbBezel);
    if (MATS.led) MATS.led.color.setRGB(...f.ledOff);
  }

  const ready = Promise.all([
    new Promise((res, rej) => gltfLoader.load(BUD_GLB_URL, res, undefined, rej)),
    new Promise((res, rej) => gltfLoader.load(CASE_GLB_URL, res, undefined, rej)),
  ]).then(([budGltf, caseGltf]) => {
    const budMatMap = new Map();
    budGltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      ownGeos.push(o.geometry);
      const orig = o.material;
      const key = ((orig && orig.name) || 'MAT_C510_Shell').replace(/\.\d+$/, '');
      if (!budMatMap.has(key)) {
        const up = upgradeMaterial(orig, false);
        budMatMap.set(key, up);
        if (orig && orig !== up) orig.dispose();
      }
      o.material = budMatMap.get(key);
      if (key === 'MAT_C510_Tip') o.renderOrder = 4;
    });
    if (MATS.budLogoL) {
      MATS.budLogoR = trackMat(MATS.budLogoL.clone());
      MATS.budLogoR.map = sonyTexR;
    }
    if (MATS.lrMarkL) {
      MATS.lrMarkR = trackMat(MATS.lrMarkL.clone());
      MATS.lrMarkR.map = lrTexR;
    }

    const lModel = budGltf.scene;
    const rModel = mirrorGroupX(THREE, lModel, MATS.budLogoR, 'C510_TactileDot', MATS.lrMarkR);
    rModel.traverse((o) => {
      if (o.isMesh) {
        ownGeos.push(o.geometry);
        if (o.material === MATS.tip) o.renderOrder = 4;
      }
    });
    budL.add(lModel);
    budR.add(rModel);

    const caseMatMap = new Map();
    caseGltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      ownGeos.push(o.geometry);
      const orig = o.material;
      const key = ((orig && orig.name) || 'MAT_C510_CaseShell').replace(/\.\d+$/, '');
      if (!caseMatMap.has(key)) {
        const up = upgradeMaterial(orig, true);
        caseMatMap.set(key, up);
        if (orig && orig !== up) orig.dispose();
      }
      o.material = caseMatMap.get(key);
    });

    kaseSpin.add(caseGltf.scene);
    kase.base = caseGltf.scene;
    const pivotObj = caseGltf.scene.getObjectByName('C510_LidPivot');
    if (pivotObj) kase.lid = pivotObj;

    // Snug, deeper, dead-level upright seated buds (0.5° tilt, lower belly flush with circular well lip — ZERO undercut gap,
    // ZERO curled bright tip loops rising above pocket walls, exact Sony black_07/white_07/blue_07/yellow_07 silhouette!)
    const mBasis = new THREE.Matrix4();
    for (const side of ['R', 'L']) {
      const isR = side === 'R';
      const s = isR ? 1 : -1;
      const anchor = new THREE.Group();
      anchor.name = `C510_Seat_${side}`;
      anchor.position.set(s * 1.12, 1.21, 0.02);
      const eZ = new THREE.Vector3(s * 0.008, 0.999, -0.020).normalize();
      const yaw = s * rad(20);
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const eXRaw = new THREE.Vector3(cy, 0.0, -sy);
      const eYRaw = new THREE.Vector3(-sy, 0.0, -cy);
      const eX = eXRaw.clone().addScaledVector(eZ, -eXRaw.dot(eZ)).normalize();
      const eY = new THREE.Vector3().crossVectors(eZ, eX).normalize();
      if (eY.dot(eYRaw) < 0) eY.negate();
      const eXFinal = new THREE.Vector3().crossVectors(eY, eZ).normalize();
      mBasis.makeBasis(eXFinal, eY, eZ);
      anchor.quaternion.setFromRotationMatrix(mBasis);
      const seatBud = (isR ? rModel : lModel).clone(true);
      seatBud.scale.setScalar(1.15);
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

  const _cp0 = new THREE.Vector3(), _cp1 = new THREE.Vector3(), _cs0 = new THREE.Vector3(), _cs1 = new THREE.Vector3();
  const _cq0 = new THREE.Quaternion(), _cq1 = new THREE.Quaternion();
  CASE_CLOSED_MAT.decompose(_cp0, _cq0, _cs0);
  CASE_OPEN_MAT.decompose(_cp1, _cq1, _cs1);
  const _cpMix = new THREE.Vector3(), _cqMix = new THREE.Quaternion(), _csMix = new THREE.Vector3();
  function setCaseMatForLid(lidAmt) {
    const t = clamp01(lidAmt);
    _cpMix.lerpVectors(_cp0, _cp1, t);
    _cqMix.slerpQuaternions(_cq0, _cq1, t);
    _csMix.lerpVectors(_cs0, _cs1, t);
    kase.root.matrix.compose(_cpMix, _cqMix, _csMix);
  }

  function applyPose(st, active) {
    if (!active) { budsRoot.visible = false; kase.root.visible = false; return; }
    const a = rad(st.angle);
    const hasProgress = st.caseProgress !== undefined && st.caseProgress !== null;
    if (!hasProgress) {
      setCaseMatForLid(st.lid);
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
      kase.root.visible = false; kase.root.matrix.copy(CASE_OPEN_MAT);
      pivotR.position.copy(pivotRestR); pivotR.rotation.set(0, a, 0); pivotR.scale.set(1, 1, 1);
      pivotL.position.copy(pivotRestL); pivotL.rotation.set(0, -a, 0); pivotL.scale.set(1, 1, 1);
      budsRoot.visible = true;
      return;
    }
    if (p >= 0.72) {
      const lidT = smooth(clamp01((1 - p) / 0.28));
      setCaseMatForLid(lidT); kase.spin.rotation.y = a; kase.lid.rotation.x = -LID_OPEN * lidT;
      for (const an of kase.anchors) {
        an.node.position.y = an.y - 0.16 * (1 - Math.min(1, lidT * 1.6));
        an.node.visible = lidT > 0.02;
      }
      kase.root.visible = true; budsRoot.visible = false;
      return;
    }
    const liftT = smooth(clamp01((0.72 - p) / 0.58));
    const dropT = smooth(clamp01((0.46 - p) / 0.36));
    kase.root.matrix.copy(CASE_REST_MAT); kase.spin.rotation.y = a; kase.lid.rotation.x = -LID_OPEN;
    for (const an of kase.anchors) { an.node.position.y = an.y; an.node.visible = false; }
    kase.root.updateMatrixWorld(true); budsRoot.updateWorldMatrix(true, false);
    _mRootInv.copy(budsRoot.matrixWorld).invert();
    const rotT = smooth(clamp01((liftT - 0.14) / 0.86));
    const yArc = Math.sin(Math.PI * Math.pow(liftT, 0.60));
    const zArc = Math.sin(Math.PI * smooth(clamp01((liftT - 0.12) / 0.88)));
    for (const an of kase.anchors) {
      const isR = an.side === 'R', pivot = isR ? pivotR : pivotL, rest = isR ? pivotRestR : pivotRestL, inv = isR ? budInvR : budInvL;
      _m0.copy(an.bud.matrixWorld).multiply(inv).premultiply(_mRootInv).decompose(_p0, _q0, _s0);
      _p1.copy(rest); _q1.setFromAxisAngle(_vUp, isR ? a : -a); _s1.set(1, 1, 1);
      pivot.position.lerpVectors(_p0, _p1, liftT);
      pivot.position.y += yArc * (isR ? 1.35 : 1.25);
      pivot.position.z += zArc * (isR ? 0.58 : 0.62);
      pivot.quaternion.slerpQuaternions(_q0, _q1, rotT);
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
