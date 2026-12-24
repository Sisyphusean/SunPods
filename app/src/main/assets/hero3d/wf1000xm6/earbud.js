import * as THREE from 'three';
import { WF6_V2_FINISHES } from './materials.js';
import {
  createSonyWordmarkTexture,
  createHexGrilleTextures,
  createFoamTipTextures,
  createBoreWaxGuardTexture,
  createChinVentTexture,
  createSideVentTexture,
  createVentDimpleNormalMap,
  createRadialBrushTextures,
  createBadgeTexture,
  createContactAoRingTexture,
} from './textures.js';

const _raycaster = new THREE.Raycaster();
const _origin = new THREE.Vector3();
const _negDir = new THREE.Vector3();
const _hitInv = new THREE.Matrix4();
const _hitRay = new THREE.Ray();
const _worldUp = new THREE.Vector3(0, 1, 0);

const BUD_FINISH_TUNING = {
  black: {
    shellLin: [0.014, 0.015, 0.017], shellRough: 0.40, shellMetal: 0.0, shellSpec: 0.32,
    shellClearcoat: 0.0, shellClearcoatRough: 0.42,
    shellSheen: 0.0, shellSheenHex: '#181a1d', shellSheenRough: 0.65, aoMin: 0.48,
    speckleAmt: 0.0, grainNormalStrength: 0.0, grainAmp: 0.15, stippleStrength: 0.0, aoCreviceOpacity: 0.36,
    tipLin: [0.014, 0.0145, 0.0155], tipSheen: 0.0, tipSheenHex: '#181a1d', tipSheenRough: 0.80,
    foamNormalScale: 0.0, collarLin: [0.012, 0.013, 0.015],
    grilleHex: '#b89a66', grilleRimHex: '#aa8e5e', grilleMetal: 0.94, grilleRough: 1.0, grilleEnv: 1.85,
    chinHex: '#18191c', chinOpacity: 0.94, chinRough: 0.44, chinEnv: 1.05,
    sideVentHex: '#18191c', sideVentOpacity: 0.94, sideVentRough: 0.42, sideVentEnv: 1.15,
    logoHex: '#d6b67c', logoRough: 1.0, logoMetal: 0.94, logoEnv: 1.85,
    pinWellHex: '#1a1c1f', pinWellRough: 0.86, pinLin: [0.82, 0.62, 0.28], pinMetal: 0.94, pinEnv: 2.10,
    sensorBezelHex: '#232529', pinholeBezelHex: '#1c1e21', pinholeHex: '#08090b', secondaryPortHex: '#1e2023',
    obsidianLin: [0.010, 0.012, 0.016], obsidianRough: 0.16, obsidianEnv: 1.25,
  },
  silver: {
    shellLin: [0.620, 0.592, 0.550], shellRough: 0.40, shellMetal: 0.0, shellSpec: 0.28,
    shellClearcoat: 0.12, shellClearcoatRough: 0.32,
    shellSheen: 0.0, shellSheenHex: '#e7dfd3', shellSheenRough: 0.65, aoMin: 0.72,
    speckleAmt: 0.06, grainNormalStrength: 0.0, grainAmp: 0.20, stippleStrength: 0.0, aoCreviceOpacity: 0.28,
    tipLin: [0.590, 0.570, 0.540], tipSheen: 0.0, tipSheenHex: '#dcd7cf', tipSheenRough: 0.80,
    foamNormalScale: 0.25, collarLin: [0.48, 0.458, 0.430],
    grilleHex: '#faf9f7', grilleRimHex: '#f2f0ec', grilleMetal: 0.94, grilleRough: 1.0, grilleEnv: 2.55,
    chinHex: '#6e6a64', chinOpacity: 0.66, chinRough: 0.58, chinEnv: 0.85,
    sideVentHex: '#6e6a64', sideVentOpacity: 0.66, sideVentRough: 0.58, sideVentEnv: 0.85,
    logoHex: '#8c8e91', logoRough: 1.0, logoMetal: 0.94, logoEnv: 1.75,
    pinWellHex: '#b6b1a9', pinWellRough: 0.82, pinLin: [0.90, 0.70, 0.31], pinMetal: 0.94, pinEnv: 2.05,
    sensorBezelHex: '#8e8981', pinholeBezelHex: '#9c9790', pinholeHex: '#635f59', secondaryPortHex: '#524f49',
    obsidianLin: [0.022, 0.025, 0.030], obsidianRough: 0.14, obsidianEnv: 1.80,
  },
};

const getBudTuning = (id) => BUD_FINISH_TUNING[id] || BUD_FINISH_TUNING.black;
const vec3From = (arr, mx = 1) => new THREE.Vector3(arr[0] * mx, arr[1], arr[2]);
const normFrom = (arr, mx = 1) => new THREE.Vector3(arr[0] * mx, arr[1], arr[2]).normalize();

function findPrimaryMesh(gltfScene) {
  let best = null; let bestVerts = -1;
  gltfScene.traverse((obj) => {
    if (obj.isMesh && obj.geometry?.attributes?.position) {
      const c = obj.geometry.attributes.position.count;
      if (c > bestVerts) { best = obj; bestVerts = c; }
    }
  });
  return best;
}

function ensureOcclusionAttribute(geo) {
  const count = geo.attributes.position.count;
  const occ = new Float32Array(count);
  const col = geo.attributes.color;
  if (col && col.count === count) {
    for (let i = 0; i < count; i++) {
      let v = col.getX(i);
      if (!Number.isFinite(v)) v = 1.0;
      occ[i] = Math.max(0.0, Math.min(1.0, v));
    }
    geo.deleteAttribute('color');
  } else {
    occ.fill(1.0);
  }
  geo.setAttribute('aOcc', new THREE.BufferAttribute(occ, 1));
  return geo;
}

function mirrorGeometryAcrossX(srcGeo) {
  const geo = srcGeo.clone();
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    pos.setX(i, -pos.getX(i));
    if (norm) norm.setX(i, -norm.getX(i));
  }
  const idx = geo.index;
  if (idx) {
    for (let i = 0; i < idx.count; i += 3) {
      const b = idx.getX(i + 1);
      idx.setX(i + 1, idx.getX(i + 2));
      idx.setX(i + 2, b);
    }
    idx.needsUpdate = true;
  } else {
    for (const attr of Object.values(geo.attributes)) {
      const itemSize = attr.itemSize;
      const arr = attr.array;
      for (let i = 0; i < pos.count; i += 3) {
        const i1 = (i + 1) * itemSize; const i2 = (i + 2) * itemSize;
        for (let k = 0; k < itemSize; k++) { const tmp = arr[i1 + k]; arr[i1 + k] = arr[i2 + k]; arr[i2 + k] = tmp; }
      }
      attr.needsUpdate = true;
    }
  }
  pos.needsUpdate = true;
  if (norm) norm.needsUpdate = true; else geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

function makeConstantOccGeo(geo, occValue = 1.0) {
  geo.setAttribute('aOcc', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(occValue), 1));
  return geo;
}

// Fast 8x8x8 spatial-grid raycast accelerator (20x faster WebView startup on 36k-tri bud shell)
function makeSpatialTarget(shellMesh) {
  const geo = shellMesh.geometry;
  const pos = geo.attributes.position;
  const idx = geo.index;
  const nTri = Math.floor((idx ? idx.count : pos.count) / 3);
  const vi = (t, k) => (idx ? idx.getX(t * 3 + k) : t * 3 + k);
  const bb = new THREE.Box3().setFromBufferAttribute(pos);
  const size = bb.getSize(new THREE.Vector3());
  const G = 8;
  const cell = (v, lo, s) => Math.min(G - 1, Math.max(0, Math.floor(((v - lo) / (s || 1)) * G)));
  const bins = new Map();
  for (let t = 0; t < nTri; t++) {
    let cx = 0; let cy = 0; let cz = 0;
    for (let k = 0; k < 3; k++) { const v = vi(t, k); cx += pos.getX(v); cy += pos.getY(v); cz += pos.getZ(v); }
    const key = cell(cx / 3, bb.min.x, size.x) + G * (cell(cy / 3, bb.min.y, size.y) + G * cell(cz / 3, bb.min.z, size.z));
    let b = bins.get(key); if (!b) bins.set(key, (b = [])); b.push(t);
  }
  const chunks = [];
  const dummyMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  for (const tris of bins.values()) {
    const arr = new Float32Array(tris.length * 9);
    let o = 0;
    for (const t of tris) for (let k = 0; k < 3; k++) {
      const v = vi(t, k); arr[o++] = pos.getX(v); arr[o++] = pos.getY(v); arr[o++] = pos.getZ(v);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, dummyMat);
    m.matrixAutoUpdate = false;
    m.updateMatrixWorld(true);
    chunks.push(m);
  }
  return {
    chunks,
    shellMesh,
    dispose() { for (const m of chunks) m.geometry.dispose(); dummyMat.dispose(); },
  };
}

function snapToShell(target, seedPt, outNorm, maxDist = 14.0) {
  const n = outNorm.clone().normalize();
  _origin.copy(seedPt).addScaledVector(n, maxDist);
  _negDir.copy(n).negate();
  _raycaster.set(_origin, _negDir);
  let hits;
  if (target && target.chunks) {
    _hitInv.copy(target.shellMesh.matrixWorld).invert();
    _hitRay.copy(_raycaster.ray).applyMatrix4(_hitInv);
    const near = [];
    for (const m of target.chunks) {
      if (_hitRay.intersectsBox(m.geometry.boundingBox)) {
        m.matrixWorld.copy(target.shellMesh.matrixWorld);
        near.push(m);
      }
    }
    hits = near.length ? _raycaster.intersectObjects(near, false) : [];
  } else {
    hits = _raycaster.intersectObject(target, false);
  }
  if (hits.length > 0) {
    const h = hits[0];
    const hitN = h.face ? h.face.normal.clone().normalize() : n.clone();
    if (hitN.dot(n) < 0) hitN.negate();
    return { pos: h.point.clone(), norm: hitN };
  }
  return { pos: seedPt.clone(), norm: n.clone() };
}

function makeRightHandedFrame(nVec, upHint = null, tUHint = null) {
  const n = nVec.clone().normalize();
  let tU; let tV;
  if (tUHint) {
    tU = tUHint.clone().addScaledVector(n, -tUHint.dot(n));
    if (tU.lengthSq() < 1e-6) tU.crossVectors(Math.abs(n.y) > 0.9 ? new THREE.Vector3(0, 0, 1) : _worldUp, n);
    tU.normalize();
    tV = new THREE.Vector3().crossVectors(n, tU).normalize();
  } else {
    const up = upHint ? upHint.clone() : (Math.abs(n.y) > 0.92 ? new THREE.Vector3(0, 0, 1) : _worldUp.clone());
    tV = up.addScaledVector(n, -up.dot(n));
    if (tV.lengthSq() < 1e-6) tV.set(0, 0, 1).addScaledVector(n, -n.z);
    tV.normalize();
    tU = new THREE.Vector3().crossVectors(tV, n).normalize();
  }
  return { n, tU, tV };
}

function orientGroupYToNormal(group, pos, outNorm) {
  group.position.copy(pos);
  group.quaternion.setFromUnitVectors(_worldUp, outNorm.clone().normalize());
  return group;
}

function chainCustomShader(mat, patched, key, uniforms, vertReplace, fragReplace) {
  if (typeof patched === 'function') {
    patched(mat, key + '-base', {}, {}, { vertex: false, rim: false, aces: true });
  }
  const prevCompile = mat.onBeforeCompile;
  const prevKey = typeof mat.customProgramCacheKey === 'function' ? mat.customProgramCacheKey() : '';
  mat.userData.uniforms = uniforms;
  mat.customProgramCacheKey = () => (prevKey ? `${prevKey}|${key}` : key);
  mat.onBeforeCompile = (shader, renderer) => {
    if (typeof prevCompile === 'function') prevCompile(shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    for (const [k, v] of vertReplace) shader.vertexShader = shader.vertexShader.replace(k, v);
    for (const [k, v] of fragReplace) shader.fragmentShader = shader.fragmentShader.replace(k, v);
  };
  return mat;
}

function makeBudShellMaterial(patched, baseMat, finishId, grainMaps = null) {
  const t = getBudTuning(finishId);
  const f = WF6_V2_FINISHES[finishId] || WF6_V2_FINISHES.black;
  const mat = new THREE.MeshPhysicalMaterial({
    name: 'WF6_BudShell_AO', color: 0xffffff, vertexColors: false,
    roughness: t.shellRough ?? 0.40, metalness: t.shellMetal, specularIntensity: t.shellSpec,
    clearcoat: t.shellClearcoat ?? 0.0, clearcoatRoughness: t.shellClearcoatRough ?? 0.36,
    sheen: t.shellSheen, sheenRoughness: t.shellSheenRough,
    sheenColor: new THREE.Color(t.shellSheenHex), envMapIntensity: f.envIntensity,
  });
  const hasStipple = Boolean(grainMaps?.normalMap && grainMaps?.roughnessMap);
  const uniforms = {
    uShellCol: { value: new THREE.Color().setRGB(...t.shellLin, THREE.LinearSRGBColorSpace) },
    uAoMin: { value: t.aoMin },
    uSpeckleAmt: { value: t.speckleAmt },
    uGrainNormalStrength: { value: t.grainNormalStrength },
    uGrainAmp: { value: t.grainAmp ?? 1.0 },
    uStippleNormal: { value: grainMaps?.normalMap ?? null },
    uStippleRough: { value: grainMaps?.roughnessMap ?? null },
    uStippleStrength: { value: hasStipple ? (t.stippleStrength ?? 0.55) : 0.0 },
    uStippleHas: { value: hasStipple ? 1.0 : 0.0 },
    uStippleScale: { value: 0.17 },
  };
  void baseMat;
  return chainCustomShader(mat, patched, 'wf6-bud-shell-ao-v4', uniforms, [
    ['#include <common>', '#include <common>\nattribute float aOcc;\nvarying float vOcc;\nvarying vec3 vBudLocalPos;\nvarying vec3 vBudLocalN;\nvarying vec3 vBudAxisX;\nvarying vec3 vBudAxisY;\nvarying vec3 vBudAxisZ;'],
    ['#include <begin_vertex>', '#include <begin_vertex>\nvOcc = aOcc;\nvBudLocalPos = position;\nvBudLocalN = normal;\nvBudAxisX = normalize(normalMatrix * vec3(1.0, 0.0, 0.0));\nvBudAxisY = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));\nvBudAxisZ = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));'],
  ], [
    ['#include <common>', `#include <common>
      uniform vec3 uShellCol;
      uniform float uAoMin;
      uniform float uSpeckleAmt;
      uniform float uGrainNormalStrength;
      uniform float uGrainAmp;
      uniform sampler2D uStippleNormal;
      uniform sampler2D uStippleRough;
      uniform float uStippleStrength;
      uniform float uStippleHas;
      uniform float uStippleScale;
      varying float vOcc;
      varying vec3 vBudLocalPos;
      varying vec3 vBudLocalN;
      varying vec3 vBudAxisX;
      varying vec3 vBudAxisY;
      varying vec3 vBudAxisZ;
      vec3 wf6TriW(vec3 n) { vec3 w = pow(abs(normalize(n)), vec3(4.0)); return w / max(w.x + w.y + w.z, 1e-5); }
      float wf6Hash31(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453123); }
      float wf6Noise3(vec3 p) {
        vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        float n00 = mix(wf6Hash31(i), wf6Hash31(i + vec3(1,0,0)), f.x);
        float n10 = mix(wf6Hash31(i + vec3(0,1,0)), wf6Hash31(i + vec3(1,1,0)), f.x);
        float n01 = mix(wf6Hash31(i + vec3(0,0,1)), wf6Hash31(i + vec3(1,0,1)), f.x);
        float n11 = mix(wf6Hash31(i + vec3(0,1,1)), wf6Hash31(i + vec3(1,1,1)), f.x);
        return mix(mix(n00, n10, f.y), mix(n01, n11, f.y), f.z);
      }`],
    ['#include <color_fragment>', `#include <color_fragment>
      float gCoarse = wf6Noise3(vBudLocalPos * 26.0);
      float gFine = wf6Noise3(vBudLocalPos * 56.0 + 7.3);
      float microGrain = 1.0 + ((gCoarse * 0.55 + gFine * 0.45) - 0.5) * 0.022 * uGrainAmp;
      vec3 p1 = vBudLocalPos * 5.2; vec3 c1 = floor(p1); vec3 f1 = fract(p1) - 0.5;
      float h1 = wf6Hash31(c1 + 1.7);
      vec3 j1 = vec3(wf6Hash31(c1 + vec3(12.3,4.1,7.2)), wf6Hash31(c1 + vec3(2.9,19.4,5.1)), wf6Hash31(c1 + vec3(8.7,6.3,21.8))) - 0.5;
      float m1 = smoothstep(0.24, 0.06, length(f1 - j1 * 0.48));
      vec3 fleckMul = vec3(1.0);
      if (h1 > 0.91) fleckMul = mix(vec3(1.0), vec3(0.64, 0.64, 0.65), m1);
      else if (h1 > 0.78) fleckMul = mix(vec3(1.0), vec3(0.76, 0.78, 0.81), m1);
      else if (h1 > 0.64) fleckMul = mix(vec3(1.0), vec3(0.80, 0.76, 0.72), m1);
      else if (h1 < 0.14) fleckMul = mix(vec3(1.0), vec3(1.13, 1.12, 1.09), m1);
      vec3 c2 = floor(vBudLocalPos * 10.5 + 3.7); vec3 f2 = fract(vBudLocalPos * 10.5 + 3.7) - 0.5;
      float h2 = wf6Hash31(c2 + 9.4); float m2 = smoothstep(0.26, 0.07, length(f2));
      float fineSpeck = h2 > 0.87 ? mix(1.0, 0.79, m2) : (h2 < 0.10 ? mix(1.0, 1.08, m2) : 1.0);
      float dust = 1.0 + (wf6Noise3(vBudLocalPos * 42.0 + 19.3) - 0.5) * 0.018 * uGrainAmp;
      vec3 texMod = microGrain * mix(vec3(1.0), fleckMul * fineSpeck * dust, uSpeckleAmt);
      diffuseColor.rgb = uShellCol * mix(uAoMin, 1.0, smoothstep(0.22, 0.96, vOcc)) * texMod;`],
    ['#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      {
        float rg = wf6Noise3(vBudLocalPos * 22.0 + 13.1);
        float baseRough = clamp(0.40 + (rg - 0.5) * 0.04 + (1.0 - vOcc) * 0.03, 0.36, 0.44);
        vec3 twR = wf6TriW(vBudLocalN);
        float sr = 0.40;
        if (uStippleHas > 0.5) {
          sr = texture2D(uStippleRough, vBudLocalPos.zy * uStippleScale).g * twR.x
             + texture2D(uStippleRough, vBudLocalPos.xz * uStippleScale).g * twR.y
             + texture2D(uStippleRough, vBudLocalPos.xy * uStippleScale).g * twR.z;
        }
        float stippleK = clamp(uStippleStrength * 40.0, 0.0, 1.0);
        roughnessFactor = clamp(mix(baseRough, clamp(sr + (rg - 0.5) * 0.02, 0.36, 0.44), uStippleHas * 0.45 * stippleK) + (1.0 - vOcc) * 0.02, 0.36, 0.44);
      }`],
    ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec3 dPosX = dFdx(-vViewPosition); vec3 dPosY = dFdy(-vViewPosition);
        float pxFp = length(dPosX) + length(dPosY);
        float grainFade = 1.0 - smoothstep(0.09, 0.34, pxFp);
        if (grainFade > 0.01) {
          float gh = 0.58 * wf6Noise3(vBudLocalPos * 28.0) + 0.42 * wf6Noise3(vBudLocalPos * 60.0 + 5.7);
          vec3 vR1 = cross(dPosY, normal); vec3 vR2 = cross(normal, dPosX);
          float fDet = dot(dPosX, vR1);
          if (abs(fDet) > 1e-10) {
            normal = normalize(abs(fDet) * normal - (uGrainNormalStrength * grainFade * 0.19) * sign(fDet) * (dFdx(gh) * vR1 + dFdy(gh) * vR2));
          }
        }
        float stippleFade = 1.0 - smoothstep(0.22, 0.95, pxFp);
        if (uStippleHas > 0.5 && stippleFade > 0.01) {
          vec3 twN = wf6TriW(vBudLocalN);
          vec3 tnX = texture2D(uStippleNormal, vBudLocalPos.zy * uStippleScale).xyz * 2.0 - 1.0;
          vec3 tnY = texture2D(uStippleNormal, vBudLocalPos.xz * uStippleScale).xyz * 2.0 - 1.0;
          vec3 tnZ = texture2D(uStippleNormal, vBudLocalPos.xy * uStippleScale).xyz * 2.0 - 1.0;
          vec3 nObjDelta = vec3(0.0, tnX.y, tnX.x) * twN.x + vec3(tnY.x, 0.0, tnY.y) * twN.y + vec3(tnZ.x, tnZ.y, 0.0) * twN.z;
          float nLen = length(nObjDelta);
          if (nLen > 1e-4) {
            vec3 vDir = vBudAxisX * nObjDelta.x + vBudAxisY * nObjDelta.y + vBudAxisZ * nObjDelta.z;
            float vLen = length(vDir);
            if (vLen > 1e-5) normal = normalize(normal + (vDir / vLen) * (min(nLen, 1.0) * uStippleStrength * stippleFade));
          }
        }
      }`],
  ]);
}

function makeFoamTipMaterial(patched, foamTex, finishId) {
  const t = getBudTuning(finishId);
  const f = WF6_V2_FINISHES[finishId] || WF6_V2_FINISHES.black;
  const mat = new THREE.MeshPhysicalMaterial({
    name: 'WF6_BudFoamTip',
    color: new THREE.Color().setRGB(...t.tipLin, THREE.LinearSRGBColorSpace),
    roughness: 1.0, metalness: 0.0, specularIntensity: 0.02, clearcoat: 0.0,
    sheen: t.tipSheen, sheenRoughness: t.tipSheenRough, sheenColor: new THREE.Color(t.tipSheenHex),
    envMapIntensity: f.envIntensity * 0.52,
    map: foamTex?.map ?? null, normalMap: foamTex?.normalMap ?? null,
    normalScale: new THREE.Vector2(t.foamNormalScale, t.foamNormalScale),
    roughnessMap: foamTex?.roughnessMap ?? null,
  });
  const uniforms = { uTipCol: { value: new THREE.Color().setRGB(...t.tipLin, THREE.LinearSRGBColorSpace) } };
  return chainCustomShader(mat, patched, 'wf6-foam-tip-bore-v2', uniforms, [
    ['#include <common>', '#include <common>\nvarying vec3 vTipPos;'],
    ['#include <begin_vertex>', '#include <begin_vertex>\nvTipPos = position;'],
  ], [
    ['#include <common>', '#include <common>\nuniform vec3 uTipCol;\nvarying vec3 vTipPos;\nfloat boreShadow;'],
    ['#include <color_fragment>', `#include <color_fragment>
      float pore = fract(sin(dot(floor(vTipPos * 26.0), vec3(113.1, 59.3, 179.7))) * 43758.5453);
      float radXZ = length(vTipPos.xz);
      boreShadow = smoothstep(7.30, 4.15, vTipPos.y) * smoothstep(2.22, 1.76, radXZ);
      float collarAo = mix(0.56, 1.0, smoothstep(-1.10, 1.55, vTipPos.y));
      diffuseColor.rgb = mix(diffuseColor.rgb * (0.97 + pore * 0.09) * collarAo, vec3(0.036, 0.036, 0.040), boreShadow * 0.54);`],
    ['#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor, 0.72, 0.95);'],
  ]);
}

function buildEarTipAssembly(specs, nozzleAnchor, mirrorX, tipMat, collarMat, boreMat, boreBackMat) {
  const group = new THREE.Group();
  group.name = 'WF6_EarTipAssembly';
  const nozzleSpecs = specs?.bud_dims_mm?.nozzle || {};
  const tipSpecs = specs?.bud_dims_mm?.ear_tip_foam_sizes_mm?.M_default || {};
  const len = tipSpecs.length_mm ?? 7.4;
  const skirtTuck = tipSpecs.skirt_tuck_mm ?? 1.6;
  const boreRecess = nozzleSpecs.bore_recess_depth_mm ?? 3.8;
  const collarOuterR = nozzleAnchor.collar_outer_radius_mm ?? 3.45;
  const collarInnerR = nozzleAnchor.collar_inner_radius_mm ?? 2.95;
  const boreR = tipSpecs.bore_opening_radius_mm ?? 1.68;

  const collarPts = [
    new THREE.Vector2(collarOuterR + 0.12, -2.4), new THREE.Vector2(collarOuterR + 0.04, -1.1),
    new THREE.Vector2(collarOuterR, -0.15), new THREE.Vector2(collarOuterR - 0.12, 0.35),
    new THREE.Vector2(collarInnerR + 0.08, 0.85), new THREE.Vector2(collarInnerR - 0.1, 1.35),
    new THREE.Vector2(boreR + 0.08, 1.35),
  ];
  const collarAo = [0.46, 0.54, 0.66, 0.84, 0.88, 0.62, 0.48];
  const collarSegs = 48;
  const collarGeo = new THREE.LatheGeometry(collarPts, collarSegs);
  const cols = new Float32Array((collarSegs + 1) * collarPts.length * 3);
  for (let s = 0; s <= collarSegs; s++) {
    for (let p = 0; p < collarPts.length; p++) {
      const i = (s * collarPts.length + p) * 3;
      cols[i] = cols[i + 1] = cols[i + 2] = collarAo[p];
    }
  }
  collarGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  group.add(new THREE.Mesh(collarGeo, collarMat));

  const barrelBaseR = 4.05; const barrelMidR = 4.15; const barrelShoulderR = 3.85; const barrelBoreR = 1.75;
  const tipPts = [
    new THREE.Vector2(collarInnerR - 0.08, -skirtTuck), new THREE.Vector2(collarInnerR + 0.42, -skirtTuck * 0.70),
    new THREE.Vector2(barrelBaseR - 0.18, -0.45), new THREE.Vector2(barrelBaseR, 0.15),
    new THREE.Vector2(barrelBaseR + (barrelMidR - barrelBaseR) * 0.65, len * 0.20),
    new THREE.Vector2(barrelMidR, len * 0.40), new THREE.Vector2(barrelMidR - 0.06, len * 0.58),
    new THREE.Vector2(barrelShoulderR + 0.14, len * 0.73), new THREE.Vector2(barrelShoulderR, len * 0.82),
    new THREE.Vector2(barrelShoulderR - 0.18, len * 0.90), new THREE.Vector2(barrelShoulderR - 0.58, len * 0.96),
    new THREE.Vector2(barrelShoulderR - 1.05, len), new THREE.Vector2(barrelBoreR + 0.55, len - 0.06),
    new THREE.Vector2(barrelBoreR + 0.16, len - 0.30), new THREE.Vector2(barrelBoreR, len - 0.78),
    new THREE.Vector2(barrelBoreR - 0.02, Math.max(1.2, len - boreRecess - 0.45)),
  ];
  const tipGeo = new THREE.LatheGeometry(tipPts, 56);
  tipGeo.computeVertexNormals();
  group.add(new THREE.Mesh(tipGeo, tipMat));

  const meshY = Math.max(1.8, len - Math.min(boreRecess, 2.70));
  const backPlug = new THREE.Mesh(new THREE.CircleGeometry(barrelBoreR + 0.05, 36), boreBackMat);
  backPlug.rotation.x = -Math.PI * 0.5; backPlug.position.y = meshY - 0.24;
  group.add(backPlug);

  const waxGuard = new THREE.Mesh(new THREE.CircleGeometry(barrelBoreR + 0.02, 36), boreMat);
  waxGuard.rotation.x = -Math.PI * 0.5; waxGuard.position.y = meshY; waxGuard.renderOrder = 3;
  group.add(waxGuard);

  return orientGroupYToNormal(group, vec3From(nozzleAnchor.pos_mm, mirrorX), normFrom(nozzleAnchor.axis || nozzleAnchor.normal, mirrorX));
}

function buildProjectedDecal(target, seedPt, outNorm, tUHint, width, height, lift, mat, cols = 14, rows = 6) {
  const { n, tU, tV } = makeRightHandedFrame(outNorm, null, tUHint);
  const pos = []; const uv = []; const idx = [];
  for (let r = 0; r <= rows; r++) {
    const v = r / rows; const dv = (v - 0.5) * height;
    for (let c = 0; c <= cols; c++) {
      const u = c / cols; const du = (u - 0.5) * width;
      const hit = snapToShell(target, seedPt.clone().addScaledVector(tU, du).addScaledVector(tV, dv), n);
      pos.push(hit.pos.x + hit.norm.x * lift, hit.pos.y + hit.norm.y * lift, hit.pos.z + hit.norm.z * lift);
      uv.push(u, v);
    }
  }
  const stride = cols + 1;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const a = r * stride + c; const d = a + 1; const b = a + stride; const cc = b + 1;
    idx.push(a, d, cc, a, cc, b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 4;
  return mesh;
}

function buildProjectedMicGrille(target, anchor, mirrorX, grilleMat, rimMat, aoMat) {
  const group = new THREE.Group();
  const seedPt = vec3From(anchor.pos_mm, mirrorX);
  const outNorm = normFrom(anchor.normal, mirrorX);
  const rx = anchor.rx_mm ?? 2.0; const ry = anchor.ry_mm ?? 1.85; const bezelW = anchor.bezel_width_mm ?? 0.22;
  const { n, tU, tV } = makeRightHandedFrame(outNorm, _worldUp);
  const rings = 8; const segs = 48; const stride = segs + 1;
  const pos = []; const uv = []; const idx = [];
  for (let r = 0; r <= rings; r++) {
    const rr = r / rings;
    for (let s = 0; s <= segs; s++) {
      const a = (s / segs) * Math.PI * 2;
      const ca = Math.cos(a); const sa = Math.sin(a);
      const hit = snapToShell(target, seedPt.clone().addScaledVector(tU, ca * rx * rr).addScaledVector(tV, sa * ry * rr), n);
      const lift = 0.038 + 0.024 * rr * rr;
      pos.push(hit.pos.x + hit.norm.x * lift, hit.pos.y + hit.norm.y * lift, hit.pos.z + hit.norm.z * lift);
      uv.push(0.5 + 0.5 * rr * ca, 0.5 + 0.5 * rr * sa);
    }
  }
  for (let r = 0; r < rings; r++) for (let s = 0; s < segs; s++) {
    const a = r * stride + s; const b = a + stride; const c = b + 1; const d = a + 1;
    idx.push(a, b, c, a, c, d);
  }
  const discGeo = new THREE.BufferGeometry();
  discGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  discGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  discGeo.setIndex(idx);
  discGeo.computeVertexNormals();
  const disc = new THREE.Mesh(discGeo, grilleMat);
  disc.renderOrder = 3;
  group.add(disc);

  const rimProfile = [
    { scale: 0.96, lift: 0.058 }, { scale: 0.995, lift: 0.095 },
    { scale: 1.0 + bezelW / Math.max(rx, 0.5) * 0.45, lift: 0.085 },
    { scale: 1.0 + bezelW / Math.max(rx, 0.5) * 0.92, lift: 0.008 },
  ];
  const rPos = []; const rIdx = [];
  for (const prof of rimProfile) for (let s = 0; s <= segs; s++) {
    const a = (s / segs) * Math.PI * 2;
    const hit = snapToShell(target, seedPt.clone().addScaledVector(tU, Math.cos(a) * rx * prof.scale).addScaledVector(tV, Math.sin(a) * ry * prof.scale), n);
    rPos.push(hit.pos.x + hit.norm.x * prof.lift, hit.pos.y + hit.norm.y * prof.lift, hit.pos.z + hit.norm.z * prof.lift);
  }
  for (let k = 0; k < rimProfile.length - 1; k++) for (let s = 0; s < segs; s++) {
    const a = k * stride + s; const b = a + stride; const c = b + 1; const d = a + 1;
    rIdx.push(a, b, c, a, c, d);
  }
  const rimGeo = new THREE.BufferGeometry();
  rimGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
  rimGeo.setIndex(rIdx);
  rimGeo.computeVertexNormals();
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.renderOrder = 2;
  group.add(rim);

  if (aoMat) {
    const aoSeat = buildProjectedDecal(target, seedPt, n, tU, (rx + bezelW) * 2.55, (ry + bezelW) * 2.55, 0.016, aoMat, 10, 10);
    aoSeat.renderOrder = 1;
    group.add(aoSeat);
  }
  return group;
}

function buildPogoPinAssembly(target, rawPos, rawNorm, pinR, wellOuterR, pinMat, wellMat) {
  const group = new THREE.Group();
  const hit = snapToShell(target, rawPos, rawNorm);
  const { n, tU, tV } = makeRightHandedFrame(hit.norm, _worldUp);
  let maxBulge = 0.0;
  for (const frac of [0.45, 0.85, 1.0]) {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const s = snapToShell(target, hit.pos.clone().addScaledVector(tU, Math.cos(a) * wellOuterR * frac).addScaledVector(tV, Math.sin(a) * wellOuterR * frac), n);
      const d = s.pos.clone().sub(hit.pos).dot(n);
      if (d > maxBulge && d < 0.35) maxBulge = d;
    }
  }
  const baseLift = Math.min(maxBulge, 0.14) + 0.018;
  const segs = 40;
  const collarPts = [
    new THREE.Vector2(wellOuterR + 0.08, baseLift - 0.45), new THREE.Vector2(wellOuterR + 0.04, baseLift - 0.02),
    new THREE.Vector2(wellOuterR + 0.005, baseLift + 0.032), new THREE.Vector2(wellOuterR - 0.032, baseLift + 0.068),
    new THREE.Vector2(wellOuterR - 0.070, baseLift + 0.074), new THREE.Vector2(pinR + 0.080, baseLift + 0.048),
    new THREE.Vector2(pinR + 0.042, baseLift + 0.014), new THREE.Vector2(pinR + 0.012, baseLift + 0.004),
    new THREE.Vector2(0.0, baseLift + 0.002),
  ];
  const collarAo = [0.94, 0.98, 1.0, 1.0, 0.96, 0.78, 0.56, 0.38, 0.28];
  const collarGeo = new THREE.LatheGeometry(collarPts, segs);
  const cols = new Float32Array((segs + 1) * collarPts.length * 3);
  for (let s = 0; s <= segs; s++) for (let p = 0; p < collarPts.length; p++) {
    const i = (s * collarPts.length + p) * 3;
    cols[i] = cols[i + 1] = cols[i + 2] = collarAo[p];
  }
  collarGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const collar = new THREE.Mesh(collarGeo, wellMat);
  collar.renderOrder = 2;
  group.add(collar);

  const pinDrawR = Math.max(0.2, pinR - 0.040);
  const pinPts = [new THREE.Vector2(pinDrawR, baseLift - 0.04), new THREE.Vector2(pinDrawR, baseLift + 0.018)];
  for (let i = 12; i >= 0; i--) {
    const t = i / 12;
    pinPts.push(new THREE.Vector2(pinDrawR * Math.sin(t * Math.PI * 0.5), baseLift + 0.028 + 0.062 * Math.pow(Math.cos(t * Math.PI * 0.5), 0.72)));
  }
  const pin = new THREE.Mesh(new THREE.LatheGeometry(pinPts, segs), pinMat);
  pin.renderOrder = 3;
  group.add(pin);
  return orientGroupYToNormal(group, hit.pos, n);
}

function buildOpticalSensorAssembly(target, pos, outNorm, radius, collarOuterR, lensMat, bezelMat, crownHeight, aoMat) {
  const group = new THREE.Group();
  const { n, tU, tV } = makeRightHandedFrame(outNorm, _worldUp);
  const rings = 5; const segs = 36; const stride = segs + 1;
  const lPos = []; const lIdx = [];
  for (let r = 0; r <= rings; r++) {
    const rr = r / rings;
    for (let s = 0; s <= segs; s++) {
      const a = (s / segs) * Math.PI * 2;
      const hit = snapToShell(target, pos.clone().addScaledVector(tU, Math.cos(a) * radius * rr).addScaledVector(tV, Math.sin(a) * radius * rr), n);
      const lift = 0.052 + crownHeight * (1.0 - rr * rr);
      lPos.push(hit.pos.x + hit.norm.x * lift, hit.pos.y + hit.norm.y * lift, hit.pos.z + hit.norm.z * lift);
    }
  }
  for (let r = 0; r < rings; r++) for (let s = 0; s < segs; s++) {
    const a = r * stride + s; const b = a + stride; const c = b + 1; const d = a + 1;
    lIdx.push(a, b, c, a, c, d);
  }
  const lensGeo = new THREE.BufferGeometry();
  lensGeo.setAttribute('position', new THREE.Float32BufferAttribute(lPos, 3));
  lensGeo.setIndex(lIdx); lensGeo.computeVertexNormals();
  const lens = new THREE.Mesh(lensGeo, lensMat); lens.renderOrder = 3; group.add(lens);

  const rimProfile = [
    { r: radius * 0.94, lift: 0.050 }, { r: radius * 1.0, lift: 0.070 },
    { r: collarOuterR, lift: 0.064 }, { r: collarOuterR + 0.045, lift: 0.010 },
  ];
  const rPos = []; const rIdx = [];
  for (const prof of rimProfile) for (let s = 0; s <= segs; s++) {
    const a = (s / segs) * Math.PI * 2;
    const hit = snapToShell(target, pos.clone().addScaledVector(tU, Math.cos(a) * prof.r).addScaledVector(tV, Math.sin(a) * prof.r), n);
    rPos.push(hit.pos.x + hit.norm.x * prof.lift, hit.pos.y + hit.norm.y * prof.lift, hit.pos.z + hit.norm.z * prof.lift);
  }
  for (let k = 0; k < rimProfile.length - 1; k++) for (let s = 0; s < segs; s++) {
    const a = k * stride + s; const b = a + stride; const c = b + 1; const d = a + 1;
    rIdx.push(a, b, c, a, c, d);
  }
  const bezGeo = new THREE.BufferGeometry();
  bezGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
  bezGeo.setIndex(rIdx); bezGeo.computeVertexNormals();
  const bezel = new THREE.Mesh(bezGeo, bezelMat); bezel.renderOrder = 2; group.add(bezel);

  if (aoMat) {
    const aoSeat = buildProjectedDecal(target, pos, n, tU, collarOuterR * 2.8, collarOuterR * 2.8, 0.016, aoMat, 8, 8);
    aoSeat.renderOrder = 1; group.add(aoSeat);
  }
  return group;
}

function buildAcousticPinhole(target, rawPos, rawNorm, radius, holeMat, rimMat, aoMat) {
  const group = new THREE.Group();
  const hit = snapToShell(target, rawPos, rawNorm);
  const rimPts = [
    new THREE.Vector2(radius + 0.14, -0.35), new THREE.Vector2(radius + 0.095, 0.012),
    new THREE.Vector2(radius + 0.035, 0.058), new THREE.Vector2(radius, 0.028), new THREE.Vector2(radius, 0.008),
  ];
  const rim = new THREE.Mesh(new THREE.LatheGeometry(rimPts, 24), rimMat); rim.renderOrder = 2; group.add(rim);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(radius + 0.014, 24), holeMat);
  hole.rotation.x = -Math.PI * 0.5; hole.position.y = 0.032; hole.renderOrder = 3; group.add(hole);
  if (aoMat) {
    const aoRing = new THREE.Mesh(new THREE.PlaneGeometry((radius + 0.16) * 2.8, (radius + 0.16) * 2.8), aoMat);
    aoRing.rotation.x = -Math.PI * 0.5; aoRing.position.y = 0.015; aoRing.renderOrder = 1; group.add(aoRing);
  }
  return orientGroupYToNormal(group, hit.pos, hit.norm);
}

function buildSingleBud(side, sourceGeo, specs, anchors, budMats) {
  const mirrorX = side === (anchors?.handedness || 'R') ? 1 : -1;
  const root = new THREE.Group();
  root.name = `XM6_Bud_${side}`;

  const geo = mirrorX === -1 ? mirrorGeometryAcrossX(sourceGeo) : sourceGeo.clone();
  const shell = new THREE.Mesh(geo, budMats.budShell);
  shell.name = `BudShell_${side}`;
  shell.updateMatrixWorld(true);
  root.add(shell);

  const target = makeSpatialTarget(shell);
  const A = anchors?.anchors || {};

  if (A.nozzle_collar) root.add(buildEarTipAssembly(specs, A.nozzle_collar, mirrorX, budMats.foamTip, budMats.nozzleCollar, budMats.waxGuard, budMats.boreBack));
  if (A.mic_outer_main) root.add(buildProjectedMicGrille(target, A.mic_outer_main, mirrorX, budMats.grille, budMats.grilleRim, budMats.aoRing));
  if (A.mic_outer_secondary) root.add(buildProjectedMicGrille(target, A.mic_outer_secondary, mirrorX, budMats.grille, budMats.grilleRim, budMats.aoRing));
  if (A.chin_vent) root.add(buildProjectedDecal(target, vec3From(A.chin_vent.pos_mm, mirrorX), normFrom(A.chin_vent.normal, mirrorX), new THREE.Vector3(1, 0, 0), A.chin_vent.width_mm, A.chin_vent.height_mm, 0.06, budMats.chinVent, 12, 4));
  if (A.side_vent) root.add(buildProjectedDecal(target, vec3From(A.side_vent.pos_mm, mirrorX), normFrom(A.side_vent.normal, mirrorX), vec3From(A.side_vent.tangent, mirrorX), A.side_vent.width_mm, A.side_vent.height_mm, 0.055, budMats.sideVent, 14, 4));
  if (A.pogo_pins?.pins) {
    for (const p of A.pogo_pins.pins) {
      root.add(buildPogoPinAssembly(target, vec3From(p.pos_mm, mirrorX), normFrom(p.normal, mirrorX), A.pogo_pins.pin_radius_mm, A.pogo_pins.well_outer_radius_mm, budMats.bronzePin, budMats.pinWell));
    }
  }
  if (A.wear_sensor) root.add(buildOpticalSensorAssembly(target, vec3From(A.wear_sensor.pos_mm, mirrorX), normFrom(A.wear_sensor.normal, mirrorX), A.wear_sensor.radius_mm, A.wear_sensor.collar_outer_radius_mm, budMats.obsidianSensor, budMats.sensorBezel, 0.006, budMats.aoRing));
  if (A.wear_sensor_secondary) root.add(buildOpticalSensorAssembly(target, vec3From(A.wear_sensor_secondary.pos_mm, mirrorX), normFrom(A.wear_sensor_secondary.normal, mirrorX), A.wear_sensor_secondary.radius_mm, A.wear_sensor_secondary.collar_outer_radius_mm, budMats.secondaryPort, budMats.sensorBezel, 0.004, budMats.aoRing));
  if (A.rear_pinhole) root.add(buildAcousticPinhole(target, vec3From(A.rear_pinhole.pos_mm, mirrorX), normFrom(A.rear_pinhole.normal, mirrorX), A.rear_pinhole.radius_mm, budMats.pinhole, budMats.pinholeBezel, budMats.aoRingPinhole));
  if (A.badge_r) {
    const bNorm = normFrom(A.badge_r.normal, mirrorX);
    const { tU } = makeRightHandedFrame(bNorm, _worldUp);
    root.add(buildProjectedDecal(target, vec3From(A.badge_r.pos_mm, mirrorX), bNorm, tU, A.badge_r.outer_radius_mm * 2, A.badge_r.outer_radius_mm * 2, 0.06, side === 'R' ? budMats.badgeR : budMats.badgeL, 8, 8));
  }
  if (A.sony_logo_patch) {
    const lNorm = normFrom(A.sony_logo_patch.normal, mirrorX);
    const domish = new THREE.Vector3(0, 0, 1);
    const tVProj = domish.addScaledVector(lNorm, -domish.dot(lNorm)).normalize();
    const logoTU = new THREE.Vector3().crossVectors(tVProj, lNorm).normalize();
    root.add(buildProjectedDecal(target, vec3From(A.sony_logo_patch.pos_mm, mirrorX), lNorm, logoTU, A.sony_logo_patch.width_mm, A.sony_logo_patch.height_mm, 0.07, budMats.sonyLogo, 16, 4));
  }
  // Raised tactile orientation dot on LEFT (L) bud ONLY per official sony.net docs
  if (side === 'L' && A.tactile_dot_L_only_ref) {
    const dRef = A.tactile_dot_L_only_ref;
    const dotR = specs?.bud_dims_mm?.hardware_overlays_mm?.tactile_dot_L_only?.radius ?? 0.42;
    const dotH = specs?.bud_dims_mm?.hardware_overlays_mm?.tactile_dot_L_only?.protrusion ?? 0.28;
    const dotGeo = makeConstantOccGeo(new THREE.SphereGeometry(dotR, 20, 14), 1.0);
    dotGeo.scale(1.0, dotH / dotR, 1.0);
    const dotMesh = new THREE.Mesh(dotGeo, budMats.budShell);
    dotMesh.name = 'TactileDot_L';
    const dNorm = normFrom(dRef.normal, mirrorX);
    orientGroupYToNormal(dotMesh, vec3From(dRef.pos_mm, mirrorX).addScaledVector(dNorm, -0.05), dNorm);
    root.add(dotMesh);
  }
  target.dispose();
  return root;
}

export function buildWf6BudPair(patched, budGltfScene, specs, anchors, materialSet, sharedWordmarkMask = null, initialFinish = 'black') {
  const primaryMesh = findPrimaryMesh(budGltfScene);
  if (!primaryMesh) throw new Error('wf1000xm6 buildWf6BudPair: no mesh in GLB');
  const baseGeo = ensureOcclusionAttribute(primaryMesh.geometry.clone());
  if (!baseGeo.attributes.normal) baseGeo.computeVertexNormals();

  // Auto-normalize unit scale in case GLB is meters (<1) vs mm (>=1)
  const bb = new THREE.Box3().setFromBufferAttribute(baseGeo.attributes.position);
  const ext = bb.getSize(new THREE.Vector3());
  if (ext.y > 0 && ext.y < 1.0) {
    baseGeo.scale(1000, 1000, 1000);
    baseGeo.computeBoundingBox();
    baseGeo.computeBoundingSphere();
  }

  const ownedTex = [];
  const track = (o) => { ownedTex.push(o); return o; };
  const hexGrilleTex = track(createHexGrilleTextures());
  const foamTipTex = track(createFoamTipTextures());
  const boreWaxTex = track(createBoreWaxGuardTexture());
  const chinVentTex = track(createChinVentTexture());
  const sideVentTex = track(createSideVentTexture());
  const sideVentNormal = track(createVentDimpleNormalMap('side'));
  const chinVentNormal = track(createVentDimpleNormalMap('chin'));
  const pinBrushTex = track(createRadialBrushTextures());
  const aoRingTex = track(createContactAoRingTexture(0.62, 0.74));
  const aoRingPinholeTex = track(createContactAoRingTexture(0.0, 0.36));
  const badgeRTexBlack = track(createBadgeTexture('R', '#7e493e', '#d6cec6'));
  const badgeRTexSilver = track(createBadgeTexture('R', '#d88776', '#f2eee8'));
  const badgeLTexBlack = track(createBadgeTexture('L', '#5a5753', '#dad6d0'));
  const badgeLTexSilver = track(createBadgeTexture('L', '#8d8a84', '#f2eee8'));
  // Pure-white vector SONY mask so Silver tints cleanly neutral pewter-silver (zero brass cast!)
  const sonyTex = sharedWordmarkMask || track(createSonyWordmarkTexture('#ffffff'));

  const pm = (m, k) => (typeof patched === 'function' ? patched(m, k, {}, {}, { vertex: false, rim: false, aces: true }) : m);
  const t0 = getBudTuning(initialFinish);
  const f0 = WF6_V2_FINISHES[initialFinish] || WF6_V2_FINISHES.black;

  const stippleMaps = materialSet?.userData?.grainTextures || null;
  const budShell = makeBudShellMaterial(patched, materialSet?.body, initialFinish, stippleMaps);
  const foamTip = makeFoamTipMaterial(patched, foamTipTex, initialFinish);
  const nozzleCollar = pm(new THREE.MeshPhysicalMaterial({
    name: 'WF6_NozzleCollar', color: new THREE.Color().setRGB(...t0.collarLin, THREE.LinearSRGBColorSpace),
    vertexColors: true, roughness: 0.78, metalness: 0.02, specularIntensity: 0.1, envMapIntensity: f0.envIntensity * 0.75,
  }), 'wf6-v2-collar');
  const boreBack = pm(new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 0.98, side: THREE.DoubleSide }), 'wf6-v2-boreback');
  const waxGuard = pm(new THREE.MeshStandardMaterial({ map: boreWaxTex, roughness: 0.82, metalness: 0.18, envMapIntensity: 0.35, side: THREE.DoubleSide }), 'wf6-v2-waxguard');
  const grille = pm(new THREE.MeshPhysicalMaterial({
    name: 'WF6_BudMicGrille', color: new THREE.Color(t0.grilleHex),
    map: hexGrilleTex.map, normalMap: hexGrilleTex.normalMap, normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: hexGrilleTex.roughnessMap, alphaMap: hexGrilleTex.alphaMap, alphaTest: 0.45,
    roughness: t0.grilleRough, metalness: t0.grilleMetal, specularIntensity: 0.85, envMapIntensity: t0.grilleEnv,
    side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  }), 'wf6-v2-grille');
  const grilleRim = pm(new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(t0.grilleRimHex), roughness: 0.18, metalness: t0.grilleMetal,
    specularIntensity: 0.88, envMapIntensity: t0.grilleEnv, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }), 'wf6-v2-grillerim');
  const chinVent = pm(new THREE.MeshStandardMaterial({
    color: new THREE.Color(t0.chinHex), map: chinVentTex, normalMap: chinVentNormal, normalScale: new THREE.Vector2(0.55, 0.55),
    transparent: true, opacity: t0.chinOpacity, alphaTest: 0.06, roughness: t0.chinRough, metalness: 0.04,
    envMapIntensity: t0.chinEnv, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3,
  }), 'wf6-v2-chinvent');
  const sideVent = pm(new THREE.MeshStandardMaterial({
    color: new THREE.Color(t0.sideVentHex), map: sideVentTex, normalMap: sideVentNormal, normalScale: new THREE.Vector2(0.55, 0.55),
    transparent: true, opacity: t0.sideVentOpacity, alphaTest: 0.06, roughness: t0.sideVentRough, metalness: 0.04,
    envMapIntensity: t0.sideVentEnv, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3,
  }), 'wf6-v2-sidevent');
  const sonyLogo = pm(new THREE.MeshStandardMaterial({
    color: new THREE.Color(t0.logoHex), map: sonyTex, transparent: true, alphaTest: 0.05,
    normalMap: pinBrushTex.normalMap, normalScale: new THREE.Vector2(0.16, 0.16),
    roughnessMap: pinBrushTex.roughnessMap,
    roughness: t0.logoRough, metalness: t0.logoMetal, envMapIntensity: t0.logoEnv,
    depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4,
  }), 'wf6-v2-bud-logo');
  const pinWell = pm(new THREE.MeshStandardMaterial({
    color: new THREE.Color(t0.pinWellHex), vertexColors: true, roughness: t0.pinWellRough, metalness: 0.02, envMapIntensity: 0.42,
  }), 'wf6-v2-bud-pinwell');
  const aoRing = new THREE.MeshBasicMaterial({ color: 0x000000, map: aoRingTex, transparent: true, opacity: t0.aoCreviceOpacity, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 });
  const aoRingPinhole = new THREE.MeshBasicMaterial({ color: 0x000000, map: aoRingPinholeTex, transparent: true, opacity: t0.aoCreviceOpacity * 0.74, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 });
  const sensorBezel = pm(new THREE.MeshStandardMaterial({ color: new THREE.Color(t0.sensorBezelHex), roughness: 0.56, metalness: 0.14, envMapIntensity: 0.48, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }), 'wf6-v2-sensorbezel');
  const pinholeBezel = pm(new THREE.MeshStandardMaterial({ color: new THREE.Color(t0.pinholeBezelHex), roughness: 0.88, metalness: 0.0, envMapIntensity: 0.20, side: THREE.DoubleSide }), 'wf6-v2-pinholebezel');
  const pinhole = pm(new THREE.MeshStandardMaterial({ color: new THREE.Color(t0.pinholeHex), roughness: 0.96, side: THREE.DoubleSide }), 'wf6-v2-pinhole');
  const secondaryPort = pm(new THREE.MeshStandardMaterial({ color: new THREE.Color(t0.secondaryPortHex), roughness: 0.86, metalness: 0.04, envMapIntensity: 0.16, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 }), 'wf6-v2-secport');
  const badgeR = pm(new THREE.MeshStandardMaterial({ map: initialFinish === 'black' ? badgeRTexBlack : badgeRTexSilver, transparent: true, alphaTest: 0.04, roughness: 0.94, metalness: 0.0, envMapIntensity: 0.25, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 }), 'wf6-v2-badge-r');
  const badgeL = pm(new THREE.MeshStandardMaterial({ map: initialFinish === 'black' ? badgeLTexBlack : badgeLTexSilver, transparent: true, alphaTest: 0.04, roughness: 0.94, metalness: 0.0, envMapIntensity: 0.25, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 }), 'wf6-v2-badge-l');
  const bronzePin = pm(new THREE.MeshPhysicalMaterial({
    color: new THREE.Color().setRGB(...t0.pinLin, THREE.LinearSRGBColorSpace),
    roughness: 1.0, roughnessMap: pinBrushTex.roughnessMap, normalMap: pinBrushTex.normalMap, normalScale: new THREE.Vector2(0.18, 0.18),
    metalness: t0.pinMetal, specularIntensity: 0.62, envMapIntensity: t0.pinEnv,
  }), 'wf6-v2-bud-pin');
  const obsidianSensor = pm(new THREE.MeshPhysicalMaterial({
    color: new THREE.Color().setRGB(...t0.obsidianLin, THREE.LinearSRGBColorSpace),
    roughness: t0.obsidianRough, metalness: 0.0, ior: 1.52, specularIntensity: 0.92,
    clearcoat: 0.90, clearcoatRoughness: 0.08, envMapIntensity: t0.obsidianEnv,
    side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4,
  }), 'wf6-v2-bud-sensor');

  const budMats = {
    budShell, foamTip, nozzleCollar, boreBack, waxGuard, grille, grilleRim, chinVent, sideVent,
    sonyLogo, pinWell, aoRing, aoRingPinhole, sensorBezel, pinholeBezel, pinhole, secondaryPort,
    badgeR, badgeL, bronzePin, obsidianSensor,
  };

  const leftBud = buildSingleBud('L', baseGeo, specs, anchors, budMats);
  const rightBud = buildSingleBud('R', baseGeo, specs, anchors, budMats);

  function updateFinish(finishId) {
    const t = getBudTuning(finishId);
    const f = WF6_V2_FINISHES[finishId] || WF6_V2_FINISHES.black;
    budShell.userData.uniforms.uShellCol.value.setRGB(...t.shellLin, THREE.LinearSRGBColorSpace);
    budShell.userData.uniforms.uAoMin.value = t.aoMin;
    budShell.userData.uniforms.uSpeckleAmt.value = t.speckleAmt;
    budShell.userData.uniforms.uGrainNormalStrength.value = t.grainNormalStrength;
    budShell.userData.uniforms.uGrainAmp.value = t.grainAmp ?? 1.0;
    if (budShell.userData.uniforms.uStippleStrength) budShell.userData.uniforms.uStippleStrength.value = t.stippleStrength ?? 0.55;
    budShell.roughness = t.shellRough; budShell.metalness = t.shellMetal; budShell.specularIntensity = t.shellSpec;
    budShell.clearcoat = t.shellClearcoat ?? 0.0; budShell.clearcoatRoughness = t.shellClearcoatRough ?? 0.36;
    budShell.sheen = t.shellSheen; budShell.sheenRoughness = t.shellSheenRough;
    budShell.sheenColor.set(t.shellSheenHex); budShell.envMapIntensity = f.envIntensity;

    foamTip.userData.uniforms.uTipCol.value.setRGB(...t.tipLin, THREE.LinearSRGBColorSpace);
    foamTip.color.setRGB(...t.tipLin, THREE.LinearSRGBColorSpace);
    foamTip.sheen = t.tipSheen; foamTip.sheenRoughness = t.tipSheenRough;
    foamTip.sheenColor.set(t.tipSheenHex); foamTip.envMapIntensity = f.envIntensity * 0.52;
    foamTip.normalScale?.set(t.foamNormalScale, t.foamNormalScale);
    nozzleCollar.color.setRGB(...t.collarLin, THREE.LinearSRGBColorSpace);
    nozzleCollar.envMapIntensity = f.envIntensity * 0.75;
    grille.color.set(t.grilleHex); grille.metalness = t.grilleMetal; grille.envMapIntensity = t.grilleEnv;
    grilleRim.color.set(t.grilleRimHex); grilleRim.metalness = t.grilleMetal; grilleRim.envMapIntensity = t.grilleEnv;
    chinVent.color.set(t.chinHex); chinVent.opacity = t.chinOpacity; chinVent.roughness = t.chinRough; chinVent.envMapIntensity = t.chinEnv;
    sideVent.color.set(t.sideVentHex); sideVent.opacity = t.sideVentOpacity; sideVent.roughness = t.sideVentRough; sideVent.envMapIntensity = t.sideVentEnv;
    sonyLogo.color.set(t.logoHex); sonyLogo.roughness = t.logoRough; sonyLogo.metalness = t.logoMetal; sonyLogo.envMapIntensity = t.logoEnv;
    pinWell.color.set(t.pinWellHex); pinWell.roughness = t.pinWellRough;
    aoRing.opacity = t.aoCreviceOpacity; aoRingPinhole.opacity = t.aoCreviceOpacity * 0.74;
    bronzePin.color.setRGB(...t.pinLin, THREE.LinearSRGBColorSpace); bronzePin.metalness = t.pinMetal; bronzePin.envMapIntensity = t.pinEnv;
    badgeR.map = finishId === 'black' ? badgeRTexBlack : badgeRTexSilver; badgeR.needsUpdate = true;
    badgeL.map = finishId === 'black' ? badgeLTexBlack : badgeLTexSilver; badgeL.needsUpdate = true;
    sensorBezel.color.set(t.sensorBezelHex); pinholeBezel.color.set(t.pinholeBezelHex);
    pinhole.color.set(t.pinholeHex); secondaryPort.color.set(t.secondaryPortHex);
    obsidianSensor.color.setRGB(...t.obsidianLin, THREE.LinearSRGBColorSpace);
    obsidianSensor.roughness = t.obsidianRough; obsidianSensor.envMapIntensity = t.obsidianEnv;
  }

  function updateFinishBlend(tVal) {
    const b = BUD_FINISH_TUNING.black; const s = BUD_FINISH_TUNING.silver;
    const lerp = (a, c) => a + (c - a) * tVal;
    const lerpArr = (out, a, c) => out.setRGB(lerp(a[0], c[0]), lerp(a[1], c[1]), lerp(a[2], c[2]), THREE.LinearSRGBColorSpace);
    const colA = new THREE.Color(); const colB = new THREE.Color();
    const lerpHex = (out, hA, hB) => out.copy(colA.set(hA)).lerp(colB.set(hB), tVal);

    lerpArr(budShell.userData.uniforms.uShellCol.value, b.shellLin, s.shellLin);
    budShell.userData.uniforms.uAoMin.value = lerp(b.aoMin, s.aoMin);
    budShell.userData.uniforms.uSpeckleAmt.value = lerp(b.speckleAmt, s.speckleAmt);
    budShell.userData.uniforms.uGrainNormalStrength.value = lerp(b.grainNormalStrength, s.grainNormalStrength);
    budShell.userData.uniforms.uGrainAmp.value = lerp(b.grainAmp, s.grainAmp);
    if (budShell.userData.uniforms.uStippleStrength) budShell.userData.uniforms.uStippleStrength.value = lerp(b.stippleStrength ?? 0.55, s.stippleStrength ?? 0.55);
    budShell.roughness = lerp(b.shellRough, s.shellRough);
    budShell.clearcoat = lerp(b.shellClearcoat ?? 0, s.shellClearcoat ?? 0);
    budShell.clearcoatRoughness = lerp(b.shellClearcoatRough ?? 0.36, s.shellClearcoatRough ?? 0.36);
    budShell.sheen = lerp(b.shellSheen, s.shellSheen);
    lerpHex(budShell.sheenColor, b.shellSheenHex, s.shellSheenHex);
    lerpArr(foamTip.userData.uniforms.uTipCol.value, b.tipLin, s.tipLin);
    lerpArr(foamTip.color, b.tipLin, s.tipLin);
    foamTip.sheen = lerp(b.tipSheen, s.tipSheen);
    lerpHex(foamTip.sheenColor, b.tipSheenHex, s.tipSheenHex);
    lerpArr(nozzleCollar.color, b.collarLin, s.collarLin);
    lerpHex(grille.color, b.grilleHex, s.grilleHex);
    lerpHex(grilleRim.color, b.grilleRimHex, s.grilleRimHex);
    grille.envMapIntensity = grilleRim.envMapIntensity = lerp(b.grilleEnv, s.grilleEnv);
    lerpHex(chinVent.color, b.chinHex, s.chinHex); chinVent.opacity = lerp(b.chinOpacity, s.chinOpacity);
    lerpHex(sideVent.color, b.sideVentHex, s.sideVentHex); sideVent.opacity = lerp(b.sideVentOpacity, s.sideVentOpacity);
    lerpHex(sonyLogo.color, b.logoHex, s.logoHex); sonyLogo.metalness = lerp(b.logoMetal, s.logoMetal);
    lerpHex(pinWell.color, b.pinWellHex, s.pinWellHex);
    lerpArr(bronzePin.color, b.pinLin, s.pinLin);
    lerpHex(sensorBezel.color, b.sensorBezelHex, s.sensorBezelHex);
    lerpHex(pinholeBezel.color, b.pinholeBezelHex, s.pinholeBezelHex);
    lerpHex(pinhole.color, b.pinholeHex, s.pinholeHex);
    lerpHex(secondaryPort.color, b.secondaryPortHex, s.secondaryPortHex);
    lerpArr(obsidianSensor.color, b.obsidianLin, s.obsidianLin);
    const wantSilver = tVal > 0.5;
    const rMap = wantSilver ? badgeRTexSilver : badgeRTexBlack;
    const lMap = wantSilver ? badgeLTexSilver : badgeLTexBlack;
    if (badgeR.map !== rMap) { badgeR.map = rMap; badgeR.needsUpdate = true; }
    if (badgeL.map !== lMap) { badgeL.map = lMap; badgeL.needsUpdate = true; }
  }

  return {
    leftBud,
    rightBud,
    updateFinish,
    updateFinishBlend,
    dispose() {
      baseGeo.dispose();
      for (const m of Object.values(budMats)) m.dispose();
      for (const t of ownedTex) if (t && typeof t.dispose === 'function') t.dispose();
    },
  };
}
