import * as THREE from 'three';
import { WF6_FINISHES } from './dimensions.js';
import {
  createBrandWordmarkTextures,
  createChinVentTexture,
  createResinMicroGrainTextures,
} from './textures.js';

function setLin(colorObj, linArr) {
  colorObj.setRGB(linArr[0], linArr[1], linArr[2]);
}

function attachVertexHook(mat, commonDecls, beginBody) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    if (typeof prev === 'function') prev(shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${commonDecls}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${beginBody}`);
  };
}

function makeBudShellMaterial(patched, grain, f0) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.44,
    metalness: 0.01,
    specularIntensity: 1.0,
    sheen: 1.0,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0.20, 0.20, 0.20),
    clearcoat: 0.14,
    clearcoatRoughness: 0.28,
    vertexColors: true,
  });
  const uniforms = {
    uShellCol: { value: new THREE.Color().setRGB(...f0.shellLin) },
    uSeamDark: { value: f0.seamDark },
  };
  const frag = {
    pars: 'uniform vec3 uShellCol;\nuniform float uSeamDark;\nvarying float vOcc;\nvarying vec3 vBudPos;\nfloat seamLine;\n',
    after: {
      color_fragment: /* glsl */`
{
  float seamDist = abs(vBudPos.z - (0.0018 + 0.06 * vBudPos.y));
  float fw = clamp(fwidth(seamDist), 0.00002, 0.000075);
  seamLine = 1.0 - smoothstep(0.000055, 0.000055 + fw, seamDist);
  float seamHalo = (1.0 - smoothstep(0.00006, 0.00018, seamDist)) * 0.05;
  vec3 baseCol = uShellCol * mix(0.93, 1.0, vOcc);
  diffuseColor.rgb = mix(baseCol * (1.0 - seamHalo), baseCol * uSeamDark, seamLine);
}`,
      roughnessmap_fragment: 'roughnessFactor = mix(roughnessFactor, 0.96, seamLine);',
    },
  };
  if (typeof patched === 'function') {
    patched(mat, 'wf6-p16-bud-shell', uniforms, frag, { vertex: false, rim: true, aces: false });
  } else {
    mat.userData.uniforms = uniforms;
  }
  attachVertexHook(
    mat,
    'varying float vOcc;\nvarying vec3 vBudPos;',
    'vBudPos = position;\n#ifdef USE_COLOR\nvOcc = color.r;\n#else\nvOcc = 1.0;\n#endif',
  );
  return mat;
}

function makeEarTipMaterial(patched, grain, f0) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.0,
    specularIntensity: 0.45,
    sheen: 0.5,
    sheenRoughness: 0.85,
    sheenColor: new THREE.Color(0.08, 0.08, 0.08),
    bumpMap: grain.bump,
    bumpScale: 0.002,
    roughnessMap: grain.rough,
  });
  const uniforms = {
    uTipCol: { value: new THREE.Color().setRGB(...f0.tipLin) },
  };
  const frag = {
    pars: 'uniform vec3 uTipCol;\nvarying vec3 vTipPos;\nfloat boreFade;\n',
    after: {
      color_fragment: /* glsl */`
{
  boreFade = smoothstep(0.00740, 0.00540, vTipPos.y) * smoothstep(0.00285, 0.00215, length(vTipPos.xz));
  diffuseColor.rgb = mix(uTipCol, vec3(0.004, 0.004, 0.005), boreFade);
}`,
      roughnessmap_fragment: 'roughnessFactor = mix(roughnessFactor, 0.98, boreFade);',
    },
  };
  if (typeof patched === 'function') {
    patched(mat, 'wf6-p16-ear-tip', uniforms, frag, { vertex: false, rim: true, aces: false });
  } else {
    mat.userData.uniforms = uniforms;
  }
  attachVertexHook(mat, 'varying vec3 vTipPos;', 'vTipPos = position;');
  return mat;
}

function makeCaseShellMaterial(patched, grain, f0) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.50,
    metalness: 0.01,
    specularIntensity: 0.90,
    sheen: 1.0,
    sheenRoughness: 0.74,
    sheenColor: new THREE.Color(0.18, 0.18, 0.18),
    clearcoat: 0.10,
    clearcoatRoughness: 0.32,
    vertexColors: true,
  });
  const uniforms = {
    uCaseCol: { value: new THREE.Color().setRGB(...f0.caseLin) },
    uSeamCol: { value: new THREE.Color().setRGB(...f0.seamLin) },
  };
  const frag = {
    pars: 'uniform vec3 uCaseCol;\nuniform vec3 uSeamCol;\nvarying vec3 vLocalPos;\nvarying float vCrease;\n',
    after: {
      color_fragment: /* glsl */`
{
  float footShade = mix(0.94, 1.0, smoothstep(0.0, 0.005, vLocalPos.y));
  diffuseColor.rgb = mix(uCaseCol * footShade, uSeamCol, clamp(vCrease, 0.0, 1.0));
}`,
    },
  };
  if (typeof patched === 'function') {
    patched(mat, 'wf6-p16-case-shell', uniforms, frag, { vertex: false, rim: true, aces: false });
  } else {
    mat.userData.uniforms = uniforms;
  }
  attachVertexHook(
    mat,
    'varying vec3 vLocalPos;\nvarying float vCrease;',
    'vLocalPos = position;\n#ifdef USE_COLOR\nvCrease = color.r;\n#else\nvCrease = 0.0;\n#endif',
  );
  return mat;
}

function makeAnalyticGrilleMaterial(patched, f0) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.38,
    metalness: 0.28,
    specularIntensity: 0.38,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
  const uniforms = {
    uWeb: { value: new THREE.Color().setRGB(...f0.grilleWeb) },
    uHole: { value: new THREE.Color().setRGB(...f0.grilleHole) },
  };
  const frag = {
    pars: 'varying vec2 vGUv;\nuniform vec3 uWeb;\nuniform vec3 uHole;\nfloat gDark;\n',
    after: {
      color_fragment: /* glsl */`
{
  vec2 gp = (vGUv - 0.5) / 0.48;
  float r = length(gp);
  float pitch = 0.21;
  vec2 s = vec2(1.0, 1.7320508) * pitch;
  vec2 h = s * 0.5;
  vec2 a = mod(gp, s) - h;
  vec2 b = mod(gp - h, s) - h;
  vec2 gv = dot(a, a) < dot(b, b) ? a : b;
  vec2 cellCenter = gp - gv;
  float d = length(gv);
  float w = max(fwidth(r), 1e-4) * 0.60;
  float holeR = pitch * 0.31;
  float inBounds = smoothstep(0.86, 0.78, length(cellCenter));
  float hole = (1.0 - smoothstep(holeR - w, holeR + w, d)) * inBounds;
  float gap = smoothstep(0.945 - w, 0.945 + w, r) * 0.55;
  gDark = max(hole, gap);
  float cupAo = mix(0.76, 1.0, 1.0 - smoothstep(0.65, 0.94, r));
  diffuseColor.rgb = mix(uWeb * cupAo, uHole, gDark);
}`,
      roughnessmap_fragment: 'roughnessFactor = mix(0.36, 0.90, gDark);',
      metalnessmap_fragment: 'metalnessFactor = mix(0.28, 0.0, gDark);',
    },
  };
  if (typeof patched === 'function') {
    patched(mat, 'wf6-p16-grille', uniforms, frag, { vertex: false, rim: true, aces: false });
  } else {
    mat.userData.uniforms = uniforms;
  }
  attachVertexHook(mat, 'varying vec2 vGUv;', 'vGUv = uv;');
  return mat;
}

export function createWf6Materials(patched, initialColorway = 'black') {
  const grain = createResinMicroGrainTextures(4);
  const chinTex = createChinVentTexture();
  let wordmarks = createBrandWordmarkTextures(null);

  const studio = (mat, key = 'wf6-p16-pbr', useAo = false) => {
    if (useAo) mat.userData.ao = true;
    return typeof patched === 'function'
      ? patched(mat, key, {}, {}, { vertex: useAo, rim: true, aces: false })
      : mat;
  };

  const initKey = initialColorway === 'silver' ? 'silver' : 'black';
  const f0 = WF6_FINISHES[initKey];

  const M = {
    budShell: makeBudShellMaterial(patched, grain, f0),
    earTip: makeEarTipMaterial(patched, grain, f0),
    boreDark: studio(new THREE.MeshStandardMaterial({
      color: 0x060608, roughness: 0.96, metalness: 0.0, side: THREE.DoubleSide,
    }), 'wf6-p16-bore', false),
    caseShell: makeCaseShellMaterial(patched, grain, f0),
    caseDeck: studio(new THREE.MeshPhysicalMaterial({
      color: 0xffffff, roughness: 0.52, metalness: 0.01, specularIntensity: 0.78,
      sheen: 0.9, sheenRoughness: 0.76, sheenColor: new THREE.Color(0.14, 0.14, 0.14),
      clearcoat: 0.08, clearcoatRoughness: 0.35,
    }), 'wf6-p16-deck', true),
    caseWell: studio(new THREE.MeshPhysicalMaterial({
      color: 0xffffff, roughness: 0.58, metalness: 0.01, specularIntensity: 0.62,
      sheen: 0.80, sheenRoughness: 0.80, sheenColor: new THREE.Color(0.10, 0.10, 0.10),
    }), 'wf6-p16-well', true),
    caseLidInner: studio(new THREE.MeshPhysicalMaterial({
      color: 0xffffff, roughness: 0.52, metalness: 0.01, specularIntensity: 0.78,
      sheen: 0.9, sheenRoughness: 0.76, sheenColor: new THREE.Color(0.14, 0.14, 0.14),
      clearcoat: 0.08, clearcoatRoughness: 0.35,
    }), 'wf6-p16-lid-inner', true),
    grille: makeAnalyticGrilleMaterial(patched, f0),
    grilleRim: studio(new THREE.MeshStandardMaterial({
      color: f0.grilleRim, roughness: 0.78, metalness: 0.05,
      side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2,
    }), 'wf6-p16-grille-rim', false),
    chinVent: studio(new THREE.MeshStandardMaterial({
      color: f0.chinHex, map: chinTex, transparent: true, alphaTest: 0.2,
      roughness: 0.88, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
    }), 'wf6-p16-chin', false),
    logoVertL: studio(new THREE.MeshStandardMaterial({
      color: new THREE.Color(f0.logoHex), map: wordmarks.upVert, transparent: true, alphaTest: 0.12,
      roughness: 0.30, metalness: 0.45, emissive: new THREE.Color(f0.logoEmissive),
      emissiveIntensity: f0.logoEmissiveIntensity, side: THREE.DoubleSide,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
    }), 'wf6-p16-logo-l', false),
    logoVertR: studio(new THREE.MeshStandardMaterial({
      color: new THREE.Color(f0.logoHex), map: wordmarks.downVert, transparent: true, alphaTest: 0.12,
      roughness: 0.30, metalness: 0.45, emissive: new THREE.Color(f0.logoEmissive),
      emissiveIntensity: f0.logoEmissiveIntensity, side: THREE.DoubleSide,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
    }), 'wf6-p16-logo-r', false),
    logoHoriz: studio(new THREE.MeshStandardMaterial({
      color: new THREE.Color(f0.logoHex), map: wordmarks.horiz, transparent: true, alphaTest: 0.12,
      roughness: 0.28, metalness: 0.75, emissive: new THREE.Color(f0.logoEmissive),
      emissiveIntensity: f0.logoEmissiveIntensity * 0.8, side: THREE.DoubleSide,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
    }), 'wf6-p16-logo-h', false),
    gold: studio(new THREE.MeshStandardMaterial({
      color: f0.gold, metalness: 0.88, roughness: 0.28, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -3,
    }), 'wf6-p16-gold', false),
    hingeMetal: studio(new THREE.MeshPhysicalMaterial({
      color: f0.hingeMetal, roughness: 0.42, metalness: 0.52, specularIntensity: 0.5,
    }), 'wf6-p16-hinge', false),
    sensor: studio(new THREE.MeshPhysicalMaterial({
      color: f0.sensor, roughness: 0.28, metalness: 0.0, specularIntensity: 0.08,
      clearcoat: 0.10, clearcoatRoughness: 0.22, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -3,
    }), 'wf6-p16-sensor', false),
    pinhole: studio(new THREE.MeshStandardMaterial({
      color: f0.pinholeHex, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -2,
    }), 'wf6-p16-pinhole', false),
    portRim: studio(new THREE.MeshPhysicalMaterial({
      color: f0.portRim, roughness: 0.72, metalness: 0.02, specularIntensity: 0.08,
      side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2,
    }), 'wf6-p16-port-rim', false),
    usbcMetal: studio(new THREE.MeshStandardMaterial({
      color: f0.usbcMetal, metalness: 0.55, roughness: 0.38, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -1,
    }), 'wf6-p16-usbc-m', false),
    usbcCavity: studio(new THREE.MeshStandardMaterial({
      color: 0x030304, metalness: 0.0, roughness: 0.92, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -2,
    }), 'wf6-p16-usbc-c', false),
    usbcTongue: studio(new THREE.MeshStandardMaterial({
      color: f0.usbcTongue, metalness: 0.12, roughness: 0.78, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -3,
    }), 'wf6-p16-usbc-t', false),
    led: studio(new THREE.MeshPhysicalMaterial({
      color: f0.ledHex, roughness: 0.52, metalness: 0.01, specularIntensity: 0.90,
      sheen: 1.0, sheenRoughness: 0.74, sheenColor: new THREE.Color(0.18, 0.18, 0.18),
      clearcoat: 0.10, clearcoatRoughness: 0.32,
      emissive: new THREE.Color(0x000000), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2,
    }), 'wf6-p16-led', false),
    seamRing: studio(new THREE.MeshStandardMaterial({
      color: f0.seamHex, roughness: 0.90, metalness: 0.02, side: THREE.DoubleSide,
    }), 'wf6-p16-seam', false),
    btnRing: studio(new THREE.MeshStandardMaterial({
      color: f0.btnRingHex, roughness: 0.88, metalness: 0.02, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -3,
    }), 'wf6-p16-btn-ring', false),
    caseCap: studio(new THREE.MeshStandardMaterial({
      color: f0.capHex, roughness: 0.76, metalness: 0.01,
      bumpMap: grain.bump, bumpScale: 0.008, roughnessMap: grain.rough,
      side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1,
    }), 'wf6-p16-cap', false),
  };

  // Preserve original maps/surface properties for clean clay mode toggling
  const savedProps = new Map();
  for (const m of Object.values(M)) {
    savedProps.set(m, {
      map: m.map,
      bumpMap: m.bumpMap,
      roughnessMap: m.roughnessMap,
      roughness: m.roughness,
      metalness: m.metalness,
      emissive: m.emissive ? m.emissive.clone() : null,
      emissiveIntensity: m.emissiveIntensity || 0,
    });
  }

  let currentColor = initKey;
  let clay = false;

  function setBrandAtlas(img) {
    const prev = wordmarks;
    wordmarks = createBrandWordmarkTextures(img);
    M.logoHoriz.map = wordmarks.horiz;
    M.logoVertL.map = wordmarks.upVert;
    M.logoVertR.map = wordmarks.downVert;
    for (const lm of [M.logoHoriz, M.logoVertL, M.logoVertR]) {
      lm.needsUpdate = true;
      const s = savedProps.get(lm);
      if (s) s.map = lm.map;
    }
    if (prev) {
      prev.horiz.dispose();
      prev.upVert.dispose();
      prev.downVert.dispose();
    }
  }

  function applyColorway(name) {
    currentColor = name === 'silver' ? 'silver' : 'black';
    if (clay) return;
    const isSilver = currentColor === 'silver';
    const f = WF6_FINISHES[currentColor];

    M.budShell.sheenColor.setScalar(isSilver ? 0.06 : 0.20);
    M.budShell.clearcoat = isSilver ? 0.06 : 0.14;
    M.caseShell.sheenColor.setScalar(isSilver ? 0.05 : 0.18);
    M.caseShell.clearcoat = isSilver ? 0.04 : 0.10;
    M.led.sheenColor.setScalar(isSilver ? 0.05 : 0.18);
    M.led.clearcoat = isSilver ? 0.04 : 0.10;
    M.caseDeck.sheenColor.setScalar(isSilver ? 0.04 : 0.14);
    M.caseLidInner.sheenColor.setScalar(isSilver ? 0.04 : 0.14);
    M.caseWell.sheenColor.setScalar(isSilver ? 0.03 : 0.10);
    M.earTip.sheenColor.setScalar(isSilver ? 0.03 : 0.08);

    M.budShell.userData.uniforms.uShellCol.value.setRGB(...f.shellLin);
    M.budShell.userData.uniforms.uSeamDark.value = f.seamDark;
    M.earTip.userData.uniforms.uTipCol.value.setRGB(...f.tipLin);
    M.caseShell.userData.uniforms.uCaseCol.value.setRGB(...f.caseLin);
    M.caseShell.userData.uniforms.uSeamCol.value.setRGB(...f.seamLin);
    M.grille.userData.uniforms.uWeb.value.setRGB(...f.grilleWeb);
    M.grille.userData.uniforms.uHole.value.setRGB(...f.grilleHole);
    M.hingeMetal.color.setHex(f.hingeMetal);

    setLin(M.caseDeck.color, f.caseDeckLin);
    setLin(M.caseWell.color, f.caseWellLin);
    setLin(M.caseLidInner.color, f.caseLidInnerLin);
    M.grilleRim.color.setHex(f.grilleRim);
    M.chinVent.color.setHex(f.chinHex);
    for (const lm of [M.logoVertL, M.logoVertR, M.logoHoriz]) {
      lm.color.set(f.logoHex);
      lm.emissive.setHex(f.logoEmissive);
      lm.emissiveIntensity = lm === M.logoHoriz ? f.logoEmissiveIntensity * 0.8 : f.logoEmissiveIntensity;
    }
    M.gold.color.setHex(f.gold);
    M.sensor.color.setHex(f.sensor);
    M.pinhole.color.setHex(f.pinholeHex);
    M.portRim.color.setHex(f.portRim);
    M.usbcMetal.color.setHex(f.usbcMetal);
    M.usbcTongue.color.setHex(f.usbcTongue);
    M.led.color.setHex(f.ledHex);
    M.seamRing.color.setHex(f.seamHex);
    M.btnRing.color.setHex(f.btnRingHex);
    M.caseCap.color.setHex(f.capHex);
  }

  function setClayMode(on) {
    clay = !!on;
    for (const [k, m] of Object.entries(M)) {
      if (clay) {
        if (k === 'logoVertL' || k === 'logoVertR' || k === 'logoHoriz' || k === 'chinVent') {
          m.color.setRGB(0.24, 0.24, 0.25);
          if (m.emissive) m.emissive.setHex(0x000000);
          continue;
        }
        m.map = null;
        if (m.bumpMap) m.bumpMap = null;
        if (m.roughnessMap) m.roughnessMap = null;
        if (m.color) m.color.setRGB(0.32, 0.33, 0.35);
        m.roughness = 0.56;
        m.metalness = 0.03;
        if (m.emissive) m.emissive.setHex(0x000000);
        m.needsUpdate = true;
      } else {
        const s = savedProps.get(m);
        if (s) {
          m.map = s.map;
          m.bumpMap = s.bumpMap;
          m.roughnessMap = s.roughnessMap;
          m.metalness = s.metalness;
          m.roughness = s.roughness;
          if (m.emissive && s.emissive) m.emissive.copy(s.emissive);
          m.emissiveIntensity = s.emissiveIntensity;
          m.needsUpdate = true;
        }
      }
    }
    if (clay) {
      M.budShell.userData.uniforms.uShellCol.value.setRGB(0.32, 0.33, 0.35);
      M.budShell.userData.uniforms.uSeamDark.value = 0.72;
      M.earTip.userData.uniforms.uTipCol.value.setRGB(0.29, 0.30, 0.32);
      M.caseShell.userData.uniforms.uCaseCol.value.setRGB(0.32, 0.33, 0.35);
      M.caseShell.userData.uniforms.uSeamCol.value.setRGB(0.16, 0.16, 0.18);
      M.grille.userData.uniforms.uWeb.value.setRGB(0.30, 0.31, 0.33);
      M.grille.userData.uniforms.uHole.value.setRGB(0.06, 0.06, 0.07);
    } else {
      applyColorway(currentColor);
    }
  }

  // Smooth interpolation targets for hero3d.js finish crossfades
  const FINISHES = {};
  for (const [cname, f] of Object.entries(WF6_FINISHES)) {
    const c = new THREE.Color();
    const toLin = (v) => { c.set(v); return [c.r, c.g, c.b]; };
    FINISHES[cname] = {
      shell: f.shellLin.slice(),
      tip: f.tipLin.slice(),
      caseShell: f.caseLin.slice(),
      caseDeck: f.caseDeckLin.slice(),
      caseWell: f.caseWellLin.slice(),
      caseLidInner: f.caseLidInnerLin.slice(),
      seamCol: f.seamLin.slice(),
      grilleWeb: f.grilleWeb.slice(),
      logo: toLin(f.logoHex),
    };
  }
  const KEYS = Object.keys(FINISHES.black);

  const _tmpColA = new THREE.Color();
  const _tmpColB = new THREE.Color();
  const lerpHex = (target, hexA, hexB, t) => {
    _tmpColA.setHex(hexA);
    _tmpColB.setHex(hexB);
    target.copy(_tmpColA).lerp(_tmpColB, t);
  };
  const blk = WF6_FINISHES.black;
  const slv = WF6_FINISHES.silver;
  const blkShellLum = blk.shellLin[0] * 0.2126 + blk.shellLin[1] * 0.7152 + blk.shellLin[2] * 0.0722;
  const slvShellLum = slv.shellLin[0] * 0.2126 + slv.shellLin[1] * 0.7152 + slv.shellLin[2] * 0.0722;

  function applyFinish(f, cname) {
    if (clay) return;
    if (cname && WF6_FINISHES[cname]) {
      applyColorway(cname);
      return;
    }
    if (!f || !f.shell) return;
    const lum = f.shell[0] * 0.2126 + f.shell[1] * 0.7152 + f.shell[2] * 0.0722;
    const t = Math.max(0, Math.min(1, (lum - blkShellLum) / Math.max(1e-4, slvShellLum - blkShellLum)));
    currentColor = t > 0.5 ? 'silver' : 'black';

    M.budShell.sheenColor.setScalar(0.20 + (0.06 - 0.20) * t);
    M.budShell.clearcoat = 0.14 + (0.06 - 0.14) * t;
    M.caseShell.sheenColor.setScalar(0.18 + (0.05 - 0.18) * t);
    M.caseShell.clearcoat = 0.10 + (0.04 - 0.10) * t;
    M.led.sheenColor.setScalar(0.18 + (0.05 - 0.18) * t);
    M.led.clearcoat = 0.10 + (0.04 - 0.10) * t;
    M.caseDeck.sheenColor.setScalar(0.14 + (0.04 - 0.14) * t);
    M.caseLidInner.sheenColor.setScalar(0.14 + (0.04 - 0.14) * t);
    M.caseWell.sheenColor.setScalar(0.10 + (0.03 - 0.10) * t);
    M.earTip.sheenColor.setScalar(0.08 + (0.03 - 0.08) * t);

    M.budShell.userData.uniforms.uShellCol.value.setRGB(...f.shell);
    M.budShell.userData.uniforms.uSeamDark.value = blk.seamDark + (slv.seamDark - blk.seamDark) * t;
    if (f.tip) M.earTip.userData.uniforms.uTipCol.value.setRGB(...f.tip);
    if (f.caseShell) M.caseShell.userData.uniforms.uCaseCol.value.setRGB(...f.caseShell);
    if (f.seamCol) M.caseShell.userData.uniforms.uSeamCol.value.setRGB(...f.seamCol);
    if (f.grilleWeb) M.grille.userData.uniforms.uWeb.value.setRGB(...f.grilleWeb);
    M.grille.userData.uniforms.uHole.value.setRGB(
      blk.grilleHole[0] + (slv.grilleHole[0] - blk.grilleHole[0]) * t,
      blk.grilleHole[1] + (slv.grilleHole[1] - blk.grilleHole[1]) * t,
      blk.grilleHole[2] + (slv.grilleHole[2] - blk.grilleHole[2]) * t,
    );
    if (f.caseDeck) setLin(M.caseDeck.color, f.caseDeck);
    if (f.caseWell) setLin(M.caseWell.color, f.caseWell);
    if (f.caseLidInner) setLin(M.caseLidInner.color, f.caseLidInner);

    lerpHex(M.hingeMetal.color, blk.hingeMetal, slv.hingeMetal, t);
    lerpHex(M.grilleRim.color, blk.grilleRim, slv.grilleRim, t);
    lerpHex(M.chinVent.color, blk.chinHex, slv.chinHex, t);
    lerpHex(M.gold.color, blk.gold, slv.gold, t);
    lerpHex(M.sensor.color, blk.sensor, slv.sensor, t);
    lerpHex(M.pinhole.color, blk.pinholeHex, slv.pinholeHex, t);
    lerpHex(M.portRim.color, blk.portRim, slv.portRim, t);
    lerpHex(M.usbcMetal.color, blk.usbcMetal, slv.usbcMetal, t);
    lerpHex(M.usbcTongue.color, blk.usbcTongue, slv.usbcTongue, t);
    lerpHex(M.led.color, blk.ledHex, slv.ledHex, t);
    lerpHex(M.seamRing.color, blk.seamHex, slv.seamHex, t);
    lerpHex(M.btnRing.color, blk.btnRingHex, slv.btnRingHex, t);
    lerpHex(M.caseCap.color, blk.capHex, slv.capHex, t);

    for (const lm of [M.logoVertL, M.logoVertR, M.logoHoriz]) {
      if (f.logo) lm.color.setRGB(...f.logo);
      lerpHex(lm.emissive, blk.logoEmissive, slv.logoEmissive, t);
      const e0 = lm === M.logoHoriz ? blk.logoEmissiveIntensity * 0.8 : blk.logoEmissiveIntensity;
      const e1 = lm === M.logoHoriz ? slv.logoEmissiveIntensity * 0.8 : slv.logoEmissiveIntensity;
      lm.emissiveIntensity = e0 + (e1 - e0) * t;
    }
  }

  applyColorway(initKey);

  return {
    M,
    FINISHES,
    KEYS,
    applyColorway,
    applyFinish,
    setBrandAtlas,
    setClayMode,
    dispose() {
      grain.bump.dispose();
      grain.rough.dispose();
      chinTex.dispose();
      wordmarks.horiz.dispose();
      wordmarks.upVert.dispose();
      wordmarks.downVert.dispose();
      Object.values(M).forEach((m) => m.dispose());
    },
  };
}
