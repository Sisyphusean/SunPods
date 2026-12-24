import * as THREE from '../lib/three.module.min.js';
import { GLTFLoader } from '../lib/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from '../lib/addons/loaders/DRACOLoader.js';
import { clampUnitRange } from './dimensions.js';
import { disposeObjectGeometries } from './geometryUtils.js';
import { HP_FINISHES, resolveColorwayKey } from './materials.js';
import {
  createSoftTouchShellTextures,
  createLeatheretteTextures,
  createEarpadWrinkleNormalMap,
  createBrushedMetalTextures,
  createAcousticScrimTextures,
  createMicGrilleTextures,
  createUsbTongueTexture,
  createHorizontalSonyWordmarkTexture,
  createModelBandTextTexture,
  createNfcBadgeTexture,
  createRimLabelTexture,
  createHeadbandBadgeTexture,
} from './textures.js';

const PHONE_GLB_URL = new URL('./wh1000xm4_phones.glb', import.meta.url).href;
const DRACO_DECODER_URL = new URL('../lib/draco/', import.meta.url).href;

const LEFT_COLLAR_PIVOT = new THREE.Vector3(0.765711665, 1.17, -0.001951321);
const RIGHT_COLLAR_PIVOT = new THREE.Vector3(-0.766545296, 1.17, 0.003624726);

function setLin(color, rgb) {
  color.setRGB(rgb[0], rgb[1], rgb[2], THREE.LinearSRGBColorSpace);
}

function makeBasisQuaternion(normalVec, upHint = null) {
  const n = normalVec.clone().normalize();
  const up = upHint
    ? upHint.clone().normalize()
    : (Math.abs(n.y) > 0.94 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0));
  const xAxis = new THREE.Vector3().crossVectors(up, n).normalize();
  const yAxis = new THREE.Vector3().crossVectors(n, xAxis).normalize();
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, n));
  return { n, xAxis, yAxis, q };
}

function createRoundedRectShape(w, h, r) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const cr = Math.min(r, hw * 0.98, hh * 0.98);
  const s = new THREE.Shape();
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

function createRoundedRectHole(w, h, r) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const cr = Math.min(r, hw * 0.98, hh * 0.98);
  const p = new THREE.Path();
  p.moveTo(-hw + cr, -hh);
  p.lineTo(hw - cr, -hh);
  p.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  p.lineTo(hw, hh - cr);
  p.quadraticCurveTo(hw, hh, hw - cr, hh);
  p.lineTo(-hw + cr, hh);
  p.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  p.lineTo(-hw, -hh + cr);
  p.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return p;
}

function createStadiumShape(w, h) {
  return createRoundedRectShape(w, h, h * 0.495);
}

function stripVertexColors(geo) {
  if (geo.attributes.color) geo.deleteAttribute('color');
  return geo;
}

const TRIPLANAR_GLSL = `
vec3 wh4TriplanarNormalDelta(sampler2D nMap, vec3 pos, vec3 nObj, float tiling, float strength) {
  vec3 w = pow(abs(nObj), vec3(4.0));
  w /= max(w.x + w.y + w.z, 1e-4);
  vec3 tX = texture2D(nMap, pos.yz * tiling).xyz * 2.0 - 1.0;
  vec3 tY = texture2D(nMap, pos.xz * tiling).xyz * 2.0 - 1.0;
  vec3 tZ = texture2D(nMap, pos.xy * tiling).xyz * 2.0 - 1.0;
  vec3 dX = vec3(0.0, tX.y, tX.x) * strength;
  vec3 dY = vec3(tY.x, 0.0, tY.y) * strength;
  vec3 dZ = vec3(tZ.x, tZ.y, 0.0) * strength;
  return dX * w.x + dY * w.y + dZ * w.z;
}
`;

function createHeadbandMaterial(leatherNormTex, shellNormTex, decorate) {
  const f0 = HP_FINISHES.black;
  const mat = new THREE.MeshPhysicalMaterial({
    name: 'WH4_HP_HeadbandUnified',
    color: 0xffffff,
    roughness: 0.42,
    metalness: 0.0,
    ior: 1.44,
    specularIntensity: 0.42,
    sheen: 0,
    sheenRoughness: 0.88,
    sheenColor: new THREE.Color(f0.leatherSheen),
    clearcoat: 0.0,
    side: THREE.DoubleSide,
  });

  const uniforms = {
    uShellCol: { value: new THREE.Color().setRGB(...f0.shellLin, THREE.LinearSRGBColorSpace) },
    uLeatherCol: { value: new THREE.Color().setRGB(...f0.leatherLin, THREE.LinearSRGBColorSpace) },
    uSliderCol: { value: new THREE.Color().setRGB(...f0.sliderLin, THREE.LinearSRGBColorSpace) },
    uSeamCol: { value: new THREE.Color().setRGB(...f0.seamLin, THREE.LinearSRGBColorSpace) },
    uLeatherNorm: { value: leatherNormTex },
    uShellNorm: { value: shellNormTex },
  };
  mat.userData.wh4Uniforms = uniforms;
  mat.userData.uniforms = uniforms;
  mat.customProgramCacheKey = () => 'wh4-hb-unified-v2';

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vWh4Pos;\nvarying vec3 vWh4Nrm;\nvarying vec3 vVX;\nvarying vec3 vVY;\nvarying vec3 vVZ;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vWh4Pos = position;
        vWh4Nrm = normalize(normal);
        vVX = normalize(normalMatrix * vec3(1.0, 0.0, 0.0));
        vVY = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));
        vVZ = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uShellCol;
        uniform vec3 uLeatherCol;
        uniform vec3 uSliderCol;
        uniform vec3 uSeamCol;
        uniform sampler2D uLeatherNorm;
        uniform sampler2D uShellNorm;
        varying vec3 vWh4Pos;
        varying vec3 vWh4Nrm;
        varying vec3 vVX;
        varying vec3 vVY;
        varying vec3 vVZ;
        ${TRIPLANAR_GLSL}
        void wh4HbMasks(vec3 p, out float mLeather, out float mCollar, out float mSeam, out float mChamfer) {
          float ax = abs(p.x);
          float archBoundary = ax - 0.545;
          mLeather = (1.0 - smoothstep(-0.005, 0.005, archBoundary)) * smoothstep(1.48, 1.54, p.y);
          float archSeam = exp(-pow(archBoundary / 0.0040, 2.0)) * smoothstep(1.50, 1.56, p.y);
          float inCollarX = smoothstep(0.61, 0.65, ax);
          float cBot = smoothstep(1.294, 1.299, p.y);
          float cTop = 1.0 - smoothstep(1.383, 1.388, p.y);
          mCollar = inCollarX * cBot * cTop;
          float seamTop = exp(-pow((p.y - 1.386) / 0.0018, 2.0)) * inCollarX;
          float seamBot = exp(-pow((p.y - 1.296) / 0.0018, 2.0)) * inCollarX;
          mSeam = clamp(max(archSeam * 0.78, max(seamTop, seamBot) * 0.94), 0.0, 1.0);
          float chTop = (exp(-pow((p.y - 1.3818) / 0.0022, 2.0)) + exp(-pow((p.y - 1.3902) / 0.0022, 2.0))) * inCollarX;
          float chBot = (exp(-pow((p.y - 1.2918) / 0.0022, 2.0)) + exp(-pow((p.y - 1.3002) / 0.0022, 2.0))) * inCollarX;
          mChamfer = clamp(max(chTop, chBot) * (1.0 - mSeam), 0.0, 1.0);
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float wh4ML, wh4MC, wh4MS, wh4MCh;
        wh4HbMasks(vWh4Pos, wh4ML, wh4MC, wh4MS, wh4MCh);
        vec3 baseCol = mix(uShellCol, uSliderCol, wh4MC);
        baseCol = mix(baseCol, uLeatherCol, wh4ML);
        baseCol *= (1.0 + 0.09 * wh4MCh);
        float underAo = 1.0 - 0.14 * wh4ML * (1.0 - smoothstep(-0.7, -0.1, normalize(vWh4Nrm).y));
        baseCol *= underAo;
        diffuseColor.rgb = mix(baseCol, uSeamCol, wh4MS);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float wh4RL, wh4RC, wh4RS, wh4RCh;
        wh4HbMasks(vWh4Pos, wh4RL, wh4RC, wh4RS, wh4RCh);
        float lr = 0.42 + (1.0 - texture2D(uLeatherNorm, vWh4Pos.xz * 2.2).z) * 0.03;
        roughnessFactor = mix(0.44, 0.38, wh4RC);
        roughnessFactor = mix(roughnessFactor, lr, wh4RL);
        roughnessFactor = mix(roughnessFactor, max(0.36, roughnessFactor - 0.06), wh4RCh * 0.75);
        roughnessFactor = mix(roughnessFactor, 0.88, wh4RS);`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        float wh4KL, wh4KC, wh4KS, wh4KCh;
        wh4HbMasks(vWh4Pos, wh4KL, wh4KC, wh4KS, wh4KCh);
        metalnessFactor = mix(0.02, 0.14, wh4KC) * (1.0 - wh4KL) * (1.0 - wh4KS);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          float wh4NL, wh4NC, wh4NS, wh4NCh;
          wh4HbMasks(vWh4Pos, wh4NL, wh4NC, wh4NS, wh4NCh);
          float faceSign = gl_FrontFacing ? 1.0 : -1.0;
          vec3 nObj = normalize(vWh4Nrm) * faceSign;
          vec3 dShell = wh4TriplanarNormalDelta(uShellNorm, vWh4Pos, nObj, 5.4, mix(0.025, 0.02, wh4NC));
          vec3 dLeath = wh4TriplanarNormalDelta(uLeatherNorm, vWh4Pos, nObj, 2.55, 0.05);
          vec3 dObj = mix(dShell, dLeath, wh4NL) * (1.0 - wh4NS);
          vec3 pView = vVX * dObj.x + vVY * dObj.y + vVZ * dObj.z;
          normal = normalize(normal + pView);
        }`,
      );
  };
  return decorate(mat);
}

function createCupMaterial(sideSign, leatherNormTex, shellNormTex, wrinkleNormTex, decorate) {
  const f0 = HP_FINISHES.black;
  const wellCenter = sideSign > 0
    ? new THREE.Vector3(-0.3610, -0.6847, 0.0080)
    : new THREE.Vector3(0.3641, -0.6907, 0.0092);
  const outAxis = sideSign > 0
    ? new THREE.Vector3(0.9219, -0.3875, 0.0011).normalize()
    : new THREE.Vector3(-0.9217, -0.3877, 0.0070).normalize();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const yAxis = new THREE.Vector3().crossVectors(zAxis, outAxis).normalize();

  const mat = new THREE.MeshPhysicalMaterial({
    name: `WH4_HP_CupUnified_${sideSign > 0 ? 'L' : 'R'}`,
    color: 0xffffff,
    roughness: 0.42,
    metalness: 0.02,
    ior: 1.44,
    specularIntensity: 0.42,
    sheen: 0,
    sheenRoughness: 0.88,
    sheenColor: new THREE.Color(f0.leatherSheen),
    clearcoat: 0.0,
    side: THREE.DoubleSide,
  });

  const uniforms = {
    uShellCol: { value: new THREE.Color().setRGB(...f0.shellLin, THREE.LinearSRGBColorSpace) },
    uTouchCol: { value: new THREE.Color().setRGB(...f0.touchLin, THREE.LinearSRGBColorSpace) },
    uLeatherCol: { value: new THREE.Color().setRGB(...f0.leatherLin, THREE.LinearSRGBColorSpace) },
    uScrimCol: { value: new THREE.Color().setRGB(...f0.scrimLin, THREE.LinearSRGBColorSpace) },
    uSeamCol: { value: new THREE.Color().setRGB(...f0.seamLin, THREE.LinearSRGBColorSpace) },
    uWellCenter: { value: wellCenter },
    uOutAxis: { value: outAxis },
    uYAxis: { value: yAxis },
    uZAxis: { value: zAxis },
    uLeatherNorm: { value: leatherNormTex },
    uShellNorm: { value: shellNormTex },
    uWrinkleNorm: { value: wrinkleNormTex },
  };
  mat.userData.wh4Uniforms = uniforms;
  mat.userData.uniforms = uniforms;
  mat.customProgramCacheKey = () => `wh4-cup-unified-v3-${sideSign > 0 ? 'L' : 'R'}`;

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vWh4Pos;\nvarying vec3 vWh4Nrm;\nvarying vec3 vVX;\nvarying vec3 vVY;\nvarying vec3 vVZ;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vWh4Pos = position;
        vWh4Nrm = normalize(normal);
        vVX = normalize(normalMatrix * vec3(1.0, 0.0, 0.0));
        vVY = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));
        vVZ = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uShellCol;
        uniform vec3 uTouchCol;
        uniform vec3 uLeatherCol;
        uniform vec3 uScrimCol;
        uniform vec3 uSeamCol;
        uniform vec3 uWellCenter;
        uniform vec3 uOutAxis;
        uniform vec3 uYAxis;
        uniform vec3 uZAxis;
        uniform sampler2D uLeatherNorm;
        uniform sampler2D uShellNorm;
        uniform sampler2D uWrinkleNorm;
        varying vec3 vWh4Pos;
        varying vec3 vWh4Nrm;
        varying vec3 vVX;
        varying vec3 vVY;
        varying vec3 vVZ;
        ${TRIPLANAR_GLSL}
        void wh4CupMasks(vec3 p, vec3 nObj, out float mPad, out float mWell, out float mTouch, out float mSeam, out float uCoord, out float ellR, out float ang) {
          vec3 rel = p - uWellCenter;
          uCoord = dot(rel, uOutAxis);
          float py = dot(rel, uYAxis);
          float pz = dot(rel, uZAxis);
          float r = length(vec2(py, pz));
          ellR = length(vec2(py / 1.24, pz));
          ang = atan(py / 1.24, pz);
          float ndot = dot(normalize(nObj), uOutAxis);

          mWell = (1.0 - smoothstep(0.165, 0.215, ellR)) * (1.0 - smoothstep(-0.02, 0.028, abs(uCoord))) * (1.0 - smoothstep(-0.75, -0.35, ndot)) * (1.0 - smoothstep(-0.32, -0.20, p.y));
          float belowCollar = 1.0 - smoothstep(-0.22, -0.15, p.y);
          float outerRad = 1.0 - smoothstep(0.47, 0.51, r);
          float uEdge = 1.0 - smoothstep(-0.002, 0.010, uCoord);
          mPad = belowCollar * outerRad * uEdge * (1.0 - mWell);
          float padSeam = exp(-pow((uCoord - 0.004) / 0.0115, 2.0)) * belowCollar * outerRad * (1.0 - mWell) * smoothstep(0.26, 0.36, r);
          mTouch = (1.0 - smoothstep(-0.49, -0.42, p.y)) * smoothstep(0.344, 0.358, uCoord) * (1.0 - smoothstep(0.27, 0.32, r)) * smoothstep(0.75, 0.88, ndot);
          float touchSeam = exp(-pow((uCoord - 0.349) / 0.0055, 2.0)) * (1.0 - smoothstep(-0.49, -0.42, p.y)) * smoothstep(0.20, 0.26, r) * (1.0 - smoothstep(0.31, 0.35, r));
          mSeam = clamp(max(padSeam * 0.84, touchSeam * 0.16), 0.0, 1.0);
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float mPad, mWell, mTouch, mSeam, uC, eR, eAng;
        wh4CupMasks(vWh4Pos, vWh4Nrm, mPad, mWell, mTouch, mSeam, uC, eR, eAng);
        vec3 baseCol = mix(uShellCol, uTouchCol, mTouch);
        baseCol = mix(baseCol, uLeatherCol, mPad);
        baseCol = mix(baseCol, uScrimCol * 0.82, mWell);
        float wellAo = 1.0 - 0.28 * (1.0 - smoothstep(0.14, 0.24, eR)) * (1.0 - smoothstep(-0.10, 0.02, uC)) * (1.0 - smoothstep(-0.35, -0.22, vWh4Pos.y));
        float innerEnv = mPad * smoothstep(0.145, 0.21, eR) * (1.0 - smoothstep(0.28, 0.39, eR)) * (1.0 - smoothstep(-0.09, 0.015, uC));
        vec2 wrUv = clamp(vec2(dot(vWh4Pos - uWellCenter, uZAxis), dot(vWh4Pos - uWellCenter, uYAxis) / 1.24) * 1.48 + 0.5, 0.004, 0.996);
        float wrH = texture2D(uWrinkleNorm, wrUv).a;
        float wrCrease = clamp((0.52 - wrH) * 2.2, 0.0, 1.0);
        baseCol *= wellAo * (1.0 - innerEnv * wrCrease * 0.16);
        diffuseColor.rgb = mix(baseCol, uSeamCol, mSeam);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float rPad, rWell, rTouch, rSeam, ruC, reR, reAng;
        wh4CupMasks(vWh4Pos, vWh4Nrm, rPad, rWell, rTouch, rSeam, ruC, reR, reAng);
        float rBase = mix(0.44, 0.38, rTouch);
        vec2 rWrUv = clamp(vec2(dot(vWh4Pos - uWellCenter, uZAxis), dot(vWh4Pos - uWellCenter, uYAxis) / 1.24) * 1.48 + 0.5, 0.004, 0.996);
        float rWrCrease = clamp((0.52 - texture2D(uWrinkleNorm, rWrUv).a) * 2.2, 0.0, 1.0);
        float rInner = rPad * smoothstep(0.145, 0.21, reR) * (1.0 - smoothstep(0.28, 0.39, reR)) * (1.0 - smoothstep(-0.09, 0.015, ruC));
        float rPadBase = clamp(0.44 + (1.0 - texture2D(uLeatherNorm, vWh4Pos.xz * 2.55).z) * 0.015 + rWrCrease * rInner * 0.015, 0.40, 0.50);
        rBase = mix(rBase, rPadBase, rPad);
        rBase = mix(rBase, 0.96, rWell);
        roughnessFactor = mix(rBase, 0.86, rSeam);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          float nPad, nWell, nTouch, nSeam, nuC, neR, neAng;
          float faceSign = gl_FrontFacing ? 1.0 : -1.0;
          vec3 nObj = normalize(vWh4Nrm) * faceSign;
          wh4CupMasks(vWh4Pos, nObj, nPad, nWell, nTouch, nSeam, nuC, neR, neAng);
          vec3 dShell = wh4TriplanarNormalDelta(uShellNorm, vWh4Pos, nObj, 5.6, mix(0.025, 0.02, nTouch));
          vec3 dLeath = wh4TriplanarNormalDelta(uLeatherNorm, vWh4Pos, nObj, 2.55, 0.05);
          float innerEnv = nPad * smoothstep(0.145, 0.21, neR) * (1.0 - smoothstep(0.28, 0.39, neR)) * (1.0 - smoothstep(-0.09, 0.015, nuC));
          vec2 wrUvN = clamp(vec2(dot(vWh4Pos - uWellCenter, uZAxis), dot(vWh4Pos - uWellCenter, uYAxis) / 1.24) * 1.48 + 0.5, 0.004, 0.996);
          vec2 wrNxy = texture2D(uWrinkleNorm, wrUvN).xy * 2.0 - 1.0;
          vec3 dWrinkle = (uZAxis * wrNxy.x + uYAxis * (-wrNxy.y)) * (innerEnv * 0.10);
          vec3 dObj = mix(dShell, dLeath + dWrinkle, nPad) * (1.0 - nWell) * (1.0 - nSeam);
          vec3 pView = vVX * dObj.x + vVY * dObj.y + vVZ * dObj.z;
          normal = normalize(normal + pView);
        }`,
      );
  };
  return decorate(mat);
}

function snapToSurface(targetObj, approxLocalPos, outwardNormal, rayBack = 0.08, rayLen = 0.22) {
  const nFallback = outwardNormal.clone().normalize();
  const invMat = new THREE.Matrix4().copy(targetObj.matrixWorld).invert();
  const worldPos = approxLocalPos.clone().applyMatrix4(targetObj.matrixWorld);
  const worldNrm = nFallback.clone().transformDirection(targetObj.matrixWorld).normalize();
  const origin = worldPos.clone().addScaledVector(worldNrm, rayBack);
  const rc = new THREE.Raycaster(origin, worldNrm.clone().negate(), 0.001, rayLen);
  const hits = rc.intersectObject(targetObj, true);
  if (hits.length > 0) {
    const hit = hits[0];
    const localPt = hit.point.clone().applyMatrix4(invMat);
    const localNrm = hit.face
      ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld).transformDirection(invMat).normalize()
      : nFallback;
    if (localNrm.dot(nFallback) < 0) localNrm.negate();
    return { point: localPt, normal: localNrm };
  }
  return { point: approxLocalPos.clone(), normal: nFallback };
}

function makeCurvedPlane(name, width, height, posVec, normalVec, material, opts = {}) {
  const geo = new THREE.PlaneGeometry(width, height, opts.segX ?? 10, opts.segY ?? 4);
  if (opts.curveDepth) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      const u = pos.getX(i) / (width * 0.5);
      pos.setZ(i, pos.getZ(i) - opts.curveDepth * u * u);
    }
    geo.computeVertexNormals();
  }
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  const { n, q } = makeBasisQuaternion(normalVec, opts.upHint || null);
  mesh.quaternion.copy(q);
  mesh.position.copy(posVec).addScaledVector(n, opts.offset ?? 0.0028);
  mesh.renderOrder = opts.renderOrder ?? 6;
  return mesh;
}

function makePillMicVent(name, posVec, normalVec, bezelMat, grilleMat, aoMat, upHint = null) {
  const group = new THREE.Group();
  group.name = name;
  const { n, q } = makeBasisQuaternion(normalVec, upHint);
  group.quaternion.copy(q);
  group.position.copy(posVec).addScaledVector(n, 0.0018);

  const outerW = 0.062;
  const outerH = 0.022;
  const innerW = 0.049;
  const innerH = 0.012;

  const aoShape = createStadiumShape(outerW + 0.008, outerH + 0.007);
  aoShape.holes.push(createRoundedRectHole(innerW, innerH, innerH * 0.49));
  const aoLip = new THREE.Mesh(new THREE.ShapeGeometry(aoShape, 20), aoMat);
  aoLip.name = `${name}AoLip`;
  aoLip.position.z = -0.0008;

  const ringShape = createStadiumShape(outerW, outerH);
  ringShape.holes.push(createRoundedRectHole(innerW, innerH, innerH * 0.49));
  const bezelGeo = new THREE.ExtrudeGeometry(ringShape, {
    depth: 0.0040,
    bevelEnabled: true,
    bevelThickness: 0.0012,
    bevelSize: 0.0012,
    bevelSegments: 4,
    curveSegments: 24,
  });
  bezelGeo.translate(0, 0, -0.0010);
  const bezel = new THREE.Mesh(bezelGeo, bezelMat);
  bezel.name = `${name}Bezel`;

  const grilleGeo = new THREE.ShapeGeometry(createStadiumShape(innerW + 0.001, innerH + 0.001), 16);
  const posAttr = grilleGeo.attributes.position;
  const uvAttr = grilleGeo.attributes.uv;
  for (let i = 0; i < posAttr.count; i += 1) {
    uvAttr.setXY(i, posAttr.getX(i) / innerW + 0.5, posAttr.getY(i) / innerH + 0.5);
  }
  uvAttr.needsUpdate = true;
  const grille = new THREE.Mesh(grilleGeo, grilleMat);
  grille.name = `${name}Grille`;
  grille.position.z = 0.0012;

  group.add(aoLip, bezel, grille);
  return group;
}

function makeSideSlotVent(name, posVec, normalVec, collarMat, grilleMat) {
  const group = new THREE.Group();
  group.name = name;
  const { n, q } = makeBasisQuaternion(normalVec, new THREE.Vector3(0, 1, 0));
  group.quaternion.copy(q);
  group.position.copy(posVec).addScaledVector(n, 0.0002);

  const outerW = 0.064;
  const outerH = 0.017;
  const innerW = 0.050;
  const innerH = 0.009;
  const ringShape = createStadiumShape(outerW, outerH);
  ringShape.holes.push(createRoundedRectHole(innerW, innerH, innerH * 0.48));
  const rimGeo = new THREE.ExtrudeGeometry(ringShape, {
    depth: 0.0022,
    bevelEnabled: true,
    bevelThickness: 0.0008,
    bevelSize: 0.0008,
    bevelSegments: 3,
    curveSegments: 18,
  });
  rimGeo.translate(0, 0, -0.0010);
  const rim = new THREE.Mesh(rimGeo, collarMat);

  const meshGeo = new THREE.ShapeGeometry(createStadiumShape(innerW + 0.001, innerH + 0.001), 14);
  const posAttr = meshGeo.attributes.position;
  const uvAttr = meshGeo.attributes.uv;
  for (let i = 0; i < posAttr.count; i += 1) {
    uvAttr.setXY(i, posAttr.getX(i) / innerW + 0.5, posAttr.getY(i) / innerH + 0.5);
  }
  uvAttr.needsUpdate = true;
  const mesh = new THREE.Mesh(meshGeo, grilleMat);
  mesh.position.z = 0.0004;
  group.add(rim, mesh);
  return group;
}

function makeEarwellScrimMesh(name, posVec, normalVec, scrimMat) {
  const geo = new THREE.CircleGeometry(1, 56);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, -0.004 * (x * x + y * y));
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, scrimMat);
  mesh.name = name;
  const { n, q } = makeBasisQuaternion(normalVec);
  mesh.quaternion.copy(q);
  mesh.scale.set(0.185, 0.258, 1);
  mesh.position.copy(posVec).addScaledVector(n, 0.0095);
  mesh.renderOrder = 4;
  return mesh;
}

function makeLeftIrSensor(posVec, normalVec, bezelMat, cavityMat, glassMat, dieMat) {
  const group = new THREE.Group();
  group.name = 'irSensor';
  const { n, q } = makeBasisQuaternion(normalVec, new THREE.Vector3(0, 1, 0));
  group.quaternion.copy(q);
  group.position.copy(posVec).addScaledVector(n, 0.0012);

  const outerW = 0.078;
  const outerH = 0.106;
  const innerW = 0.058;
  const innerH = 0.086;

  const bezelShape = createRoundedRectShape(outerW, outerH, 0.020);
  bezelShape.holes.push(createRoundedRectHole(innerW, innerH, 0.014));
  const bezelGeo = new THREE.ExtrudeGeometry(bezelShape, {
    depth: 0.0075,
    bevelEnabled: true,
    bevelThickness: 0.0016,
    bevelSize: 0.0016,
    bevelSegments: 2,
    curveSegments: 16,
  });
  bezelGeo.translate(0, 0, -0.0015);
  const bezel = new THREE.Mesh(bezelGeo, bezelMat);
  bezel.name = 'irSensorBezel';

  const back = new THREE.Mesh(new THREE.ShapeGeometry(createRoundedRectShape(innerW + 0.003, innerH + 0.003, 0.014), 12), cavityMat);
  back.name = 'irSensorCavity';
  back.position.z = 0.0005;

  const die = new THREE.Mesh(new THREE.ShapeGeometry(createRoundedRectShape(0.036, 0.044, 0.006), 8), dieMat);
  die.name = 'irSensorDie';
  die.position.set(0.003, 0.0, 0.0020);

  const lens = new THREE.Mesh(new THREE.ShapeGeometry(createRoundedRectShape(innerW + 0.001, innerH + 0.001, 0.014), 14), glassMat);
  lens.name = 'irSensorLens';
  lens.position.z = 0.0052;

  group.add(bezel, back, die, lens);
  return group;
}

function makeUsbCPort(usbPos, usbNrm, ledPos, ledNrm, bezelMat, cavityMat, seamAoMat, tongueMat, chargeLedMat) {
  const group = new THREE.Group();
  group.name = 'usbPort';
  const { n, q } = makeBasisQuaternion(usbNrm, new THREE.Vector3(1, 0, 0));
  group.quaternion.copy(q);
  group.position.copy(usbPos).addScaledVector(n, 0.0006);

  const outerW = 0.086;
  const outerH = 0.030;
  const innerW = 0.072;
  const innerH = 0.020;

  const aoShape = createStadiumShape(outerW + 0.016, outerH + 0.016);
  aoShape.holes.push(createRoundedRectHole(innerW, innerH, innerH * 0.48));
  const aoGeo = new THREE.ExtrudeGeometry(aoShape, { depth: 0.0022, bevelEnabled: false, curveSegments: 24 });
  aoGeo.translate(0, 0, -0.0014);
  const aoCollar = new THREE.Mesh(aoGeo, seamAoMat);
  aoCollar.name = 'usbPortCounterboreAo';

  const collarShape = createStadiumShape(outerW, outerH);
  collarShape.holes.push(createRoundedRectHole(innerW, innerH, innerH * 0.48));
  const collarGeo = new THREE.ExtrudeGeometry(collarShape, {
    depth: 0.0045,
    bevelEnabled: true,
    bevelThickness: 0.0012,
    bevelSize: 0.0012,
    bevelSegments: 4,
    curveSegments: 24,
  });
  collarGeo.translate(0, 0, -0.0016);
  const collar = new THREE.Mesh(collarGeo, bezelMat);
  collar.name = 'usbPortBezel';

  const bore = new THREE.Mesh(new THREE.ShapeGeometry(createStadiumShape(innerW + 0.001, innerH + 0.001), 24), cavityMat);
  bore.name = 'usbPortBore';
  bore.position.z = 0.0004;

  const tongue = new THREE.Mesh(new THREE.BoxGeometry(innerW * 0.72, 0.0052, 0.0042), tongueMat);
  tongue.name = 'usbPortTongue';
  tongue.position.z = 0.0020;

  group.add(aoCollar, collar, bore, tongue);

  const ledGroup = new THREE.Group();
  ledGroup.name = 'chargingLedRight';
  const { n: ln, q: lq } = makeBasisQuaternion(ledNrm);
  ledGroup.quaternion.copy(lq);
  ledGroup.position.copy(ledPos).addScaledVector(ln, 0.0005);

  const ledRingShape = createStadiumShape(0.015, 0.015);
  ledRingShape.holes.push(createRoundedRectHole(0.0085, 0.0085, 0.0042));
  const ledRingGeo = new THREE.ExtrudeGeometry(ledRingShape, { depth: 0.0014, bevelEnabled: false, curveSegments: 16 });
  ledRingGeo.translate(0, 0, -0.0010);
  const ledRing = new THREE.Mesh(ledRingGeo, seamAoMat);
  const ledDot = new THREE.Mesh(new THREE.CircleGeometry(0.0043, 18), chargeLedMat);
  ledDot.position.z = 0.0002;
  ledGroup.add(ledRing, ledDot);

  return { usbPort: group, chargingLedRight: ledGroup };
}

function makeLeftRimControls(cupMesh, mats) {
  const out = new THREE.Group();
  out.name = 'leftRimControls';

  const pwrHit = snapToSurface(cupMesh, new THREE.Vector3(-0.360, -0.875, -0.385), new THREE.Vector3(-0.18, -0.32, -0.93));
  const { n: pN, xAxis: pTan, q: pQ } = makeBasisQuaternion(pwrHit.normal, new THREE.Vector3(0, 1, 0));

  const powerButton = new THREE.Group();
  powerButton.name = 'powerButton';
  powerButton.position.copy(pwrHit.point).addScaledVector(pN, 0.0008);
  powerButton.quaternion.copy(pQ);

  const pAoShape = createStadiumShape(0.072, 0.034);
  pAoShape.holes.push(createRoundedRectHole(0.052, 0.016, 0.0079));
  const pAoSkirt = new THREE.Mesh(new THREE.ShapeGeometry(pAoShape, 18), mats.cavity);
  pAoSkirt.position.z = -0.0010;
  const pGutterShape = createStadiumShape(0.062, 0.025);
  pGutterShape.holes.push(createRoundedRectHole(0.052, 0.016, 0.0079));
  const pGutter = new THREE.Mesh(
    new THREE.ExtrudeGeometry(pGutterShape, { depth: 0.0022, bevelEnabled: false, curveSegments: 18 }),
    mats.seamGroove,
  );
  pGutter.position.z = -0.0008;
  const pCapGeo = new THREE.ExtrudeGeometry(createStadiumShape(0.051, 0.0155), {
    depth: 0.0075,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.0020,
    bevelSegments: 4,
    curveSegments: 18,
  });
  pCapGeo.translate(0, 0, -0.0010);
  const pCap = new THREE.Mesh(pCapGeo, mats.button);
  pCap.name = 'powerButtonCap';
  powerButton.add(pAoSkirt, pGutter, pCap);

  const pIconHit = snapToSurface(cupMesh, pwrHit.point.clone().addScaledVector(pTan, -0.052), pwrHit.normal);
  const powerLabel = makeCurvedPlane('powerIconLabel', 0.052, 0.020, pIconHit.point, pIconHit.normal, mats.powerLabel, { offset: 0.0022, renderOrder: 6 });

  const ledHit = snapToSurface(cupMesh, pwrHit.point.clone().addScaledVector(pTan, 0.044), pwrHit.normal);
  const statusLed = new THREE.Group();
  statusLed.name = 'statusLed';
  const { n: sN, q: sQ } = makeBasisQuaternion(ledHit.normal);
  statusLed.quaternion.copy(sQ);
  statusLed.position.copy(ledHit.point).addScaledVector(sN, 0.0008);
  const sCollar = new THREE.Mesh(new THREE.RingGeometry(0.0044, 0.0078, 16), mats.cavity);
  const sDot = new THREE.Mesh(new THREE.CircleGeometry(0.0046, 16), mats.statusLed);
  sDot.position.z = 0.0004;
  statusLed.add(sCollar, sDot);

  const cstHit = snapToSurface(cupMesh, new THREE.Vector3(-0.317, -0.763, -0.405), new THREE.Vector3(-0.16, -0.10, -0.98));
  const { n: cN, xAxis: cTan, q: cQ } = makeBasisQuaternion(cstHit.normal, new THREE.Vector3(0, 1, 0));
  const customButton = new THREE.Group();
  customButton.name = 'customButton';
  customButton.position.copy(cstHit.point).addScaledVector(cN, 0.0008);
  customButton.quaternion.copy(cQ);

  const cAoShape = createStadiumShape(0.088, 0.034);
  cAoShape.holes.push(createRoundedRectHole(0.068, 0.016, 0.0079));
  const cAoSkirt = new THREE.Mesh(new THREE.ShapeGeometry(cAoShape, 18), mats.cavity);
  cAoSkirt.position.z = -0.0010;
  const cGutterShape = createStadiumShape(0.078, 0.025);
  cGutterShape.holes.push(createRoundedRectHole(0.068, 0.016, 0.0079));
  const cGutter = new THREE.Mesh(
    new THREE.ExtrudeGeometry(cGutterShape, { depth: 0.0022, bevelEnabled: false, curveSegments: 18 }),
    mats.seamGroove,
  );
  cGutter.position.z = -0.0008;
  const cCapGeo = new THREE.ExtrudeGeometry(createStadiumShape(0.067, 0.0155), {
    depth: 0.0075,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.0020,
    bevelSegments: 4,
    curveSegments: 18,
  });
  cCapGeo.translate(0, 0, -0.0010);
  const cCap = new THREE.Mesh(cCapGeo, mats.button);
  cCap.name = 'customButtonCap';
  customButton.add(cAoSkirt, cGutter, cCap);

  const cstLabelHit = snapToSurface(cupMesh, cstHit.point.clone().addScaledVector(cTan, -0.062), cstHit.normal);
  const customLabel = makeCurvedPlane('customTextLabel', 0.058, 0.018, cstLabelHit.point, cstLabelHit.normal, mats.customLabel, { offset: 0.0019, renderOrder: 6 });

  const jackHit = snapToSurface(cupMesh, new THREE.Vector3(-0.426, -1.160, 0.001), new THREE.Vector3(0.20, -0.98, 0.0));
  const { n: jN, q: jQ } = makeBasisQuaternion(jackHit.normal);
  const audioJack = new THREE.Group();
  audioJack.name = 'audioJack';
  audioJack.position.copy(jackHit.point).addScaledVector(jN, 0.0012);
  audioJack.quaternion.copy(jQ);

  const jAoShape = new THREE.Shape();
  jAoShape.absarc(0, 0, 0.036, 0, Math.PI * 2, false);
  const jAoHole = new THREE.Path();
  jAoHole.absarc(0, 0, 0.024, 0, Math.PI * 2, true);
  jAoShape.holes.push(jAoHole);
  const jAoCollar = new THREE.Mesh(new THREE.ExtrudeGeometry(jAoShape, { depth: 0.0020, bevelEnabled: false, curveSegments: 28 }), mats.seamGroove);
  jAoCollar.position.z = -0.0012;

  const jRingShape = new THREE.Shape();
  jRingShape.absarc(0, 0, 0.028, 0, Math.PI * 2, false);
  const jHole = new THREE.Path();
  jHole.absarc(0, 0, 0.016, 0, Math.PI * 2, true);
  jRingShape.holes.push(jHole);
  const jRingGeo = new THREE.ExtrudeGeometry(jRingShape, {
    depth: 0.0046,
    bevelEnabled: true,
    bevelThickness: 0.0014,
    bevelSize: 0.0012,
    bevelSegments: 4,
    curveSegments: 32,
  });
  jRingGeo.translate(0, 0, -0.0016);
  const jCollar = new THREE.Mesh(jRingGeo, mats.jackRing);
  const jBore = new THREE.Mesh(new THREE.CircleGeometry(0.0165, 24), mats.cavity);
  jBore.position.z = 0.0006;
  audioJack.add(jAoCollar, jCollar, jBore);

  const pinholeCoords = [
    [new THREE.Vector3(-0.245, -0.805, 0.410), new THREE.Vector3(0.41, -0.38, 0.83)],
    [new THREE.Vector3(-0.211, -0.660, 0.436), new THREE.Vector3(0.40, -0.14, 0.91)],
  ];
  pinholeCoords.forEach(([pt, nm], idx) => {
    const h = snapToSurface(cupMesh, pt, nm);
    const { n: pn, q: pq } = makeBasisQuaternion(h.normal);
    const ph = new THREE.Mesh(new THREE.CircleGeometry(0.0038, 12), mats.pinhole);
    ph.name = `voiceMicPinholeLeft${idx}`;
    ph.quaternion.copy(pq);
    ph.position.copy(h.point).addScaledVector(pn, 0.0008);
    out.add(ph);
  });

  const sideVentHit = snapToSurface(cupMesh, new THREE.Vector3(-0.199, -0.601, -0.432), new THREE.Vector3(0.30, 0.01, -0.95));
  const sideVent = makeSideSlotVent('sideVentLeft', sideVentHit.point, sideVentHit.normal, mats.sideVentCollar, mats.micGrille);

  out.add(powerButton, powerLabel, statusLed, customButton, customLabel, audioJack, sideVent);
  return out;
}

function createExtendableSliderBlade(sideSign, material) {
  const geo = new THREE.BoxGeometry(0.018, 0.24, 0.165);
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = `${sideSign > 0 ? 'left' : 'right'}SliderBlade`;
  mesh.position.set(sideSign * -0.004, 0.10, 0);
  mesh.visible = false;
  return mesh;
}

/**
 * Sony WH-1000XM4 headphone builder (V2 5/5 parity, zero draco.dispose() calls!).
 */
export function createWh1000Xm4Model(initialColorway = 'black', options = {}) {
  const decorate = typeof options.decorateMaterial === 'function' ? options.decorateMaterial : (m) => m;
  const maxAniso = options.renderer?.capabilities?.getMaxAnisotropy
    ? Math.min(8, Math.max(1, options.renderer.capabilities.getMaxAnisotropy()))
    : 8;

  const rootGroup = new THREE.Group();
  rootGroup.name = 'sonyWh1000Xm4';

  const anchorGroup = new THREE.Group();
  anchorGroup.name = 'wh1000xm4Anchor';
  rootGroup.add(anchorGroup);

  const ownedDisposables = [];
  const track = (item) => {
    if (item && typeof item.dispose === 'function') ownedDisposables.push(item);
    return item;
  };

  const shellTex = track(createSoftTouchShellTextures(maxAniso));
  const leatherTex = track(createLeatheretteTextures(maxAniso));
  const wrinkleNormTex = track(createEarpadWrinkleNormalMap(maxAniso));
  const brushedTex = track(createBrushedMetalTextures(maxAniso));
  const scrimTex = track(createAcousticScrimTextures(maxAniso));
  const micGrilleTex = track(createMicGrilleTextures(maxAniso));
  const usbTongueMap = track(createUsbTongueTexture(maxAniso));

  const sonyWordmarkTex = track(createHorizontalSonyWordmarkTexture('#ffffff'));
  const bandLabelTex = track(createModelBandTextTexture('WH-1000XM4', '#ffffff'));
  const nfcTex = track(createNfcBadgeTexture('#ffffff'));
  const powerLabelTex = track(createRimLabelTexture('power', '#ffffff'));
  const customLabelTex = track(createRimLabelTexture('custom', '#ffffff'));
  const badgeLTex = track(createHeadbandBadgeTexture('L', '#4c4e54', '#e6e8ec'));
  const badgeRTex = track(createHeadbandBadgeTexture('R', '#8f302c', '#f5efe9'));

  const f0 = HP_FINISHES[resolveColorwayKey(initialColorway)];

  const hbMat = track(createHeadbandMaterial(leatherTex.normalMap, shellTex.normalMap, decorate));
  const leftCupMat = track(createCupMaterial(1, leatherTex.normalMap, shellTex.normalMap, wrinkleNormTex, decorate));
  const rightCupMat = track(createCupMaterial(-1, leatherTex.normalMap, shellTex.normalMap, wrinkleNormTex, decorate));

  const sliderBladeMat = track(decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4_HP_SliderBlade',
    color: 0x9aa0a8,
    roughness: 0.72,
    metalness: 0.86,
    normalMap: brushedTex.normalMap,
    normalScale: new THREE.Vector2(0.08, 0.08),
    roughnessMap: brushedTex.roughnessMap,
  })));

  const micBezelMat = track(decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4_HP_FoilBezel',
    color: 0xffffff,
    roughness: 0.27,
    metalness: 0.88,
    specularIntensity: 0.80,
    normalMap: brushedTex.normalMap,
    normalScale: new THREE.Vector2(0.06, 0.06),
    envMapIntensity: 1.02,
  })));

  const wordmarkMat = track(decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4_HP_SonyWordmark',
    color: 0xffffff,
    map: sonyWordmarkTex,
    transparent: true,
    alphaTest: 0.015,
    roughness: 0.24,
    metalness: 0.86,
    normalMap: brushedTex.normalMap,
    normalScale: new THREE.Vector2(0.04, 0.04),
    emissive: 0x000000,
    emissiveIntensity: 0.0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    envMapIntensity: 1.05,
  })));

  const micGrilleMat = track(decorate(new THREE.MeshStandardMaterial({
    name: 'WH4_HP_MicGrille',
    color: 0xffffff,
    map: micGrilleTex.colorMap,
    normalMap: micGrilleTex.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: micGrilleTex.roughnessMap,
    roughness: 0.86,
    metalness: 0.48,
  })));

  const scrimMat = track(decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4_HP_AcousticScrim',
    color: 0xffffff,
    map: scrimTex.colorTexture,
    normalMap: scrimTex.normalMap,
    normalScale: new THREE.Vector2(0.16, 0.16),
    roughnessMap: scrimTex.roughnessMap,
    roughness: 0.98,
    metalness: 0.0,
    sheen: 0,
    sheenRoughness: 0.94,
    sheenColor: new THREE.Color(f0.scrimSheen),
    envMapIntensity: 0.25,
    side: THREE.DoubleSide,
  })));

  const irBezelMat = track(decorate(new THREE.MeshStandardMaterial({
    name: 'WH4_HP_IrBezel',
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.15,
  })));
  const irDieMat = track(decorate(new THREE.MeshStandardMaterial({
    name: 'WH4_HP_IrDie',
    color: 0xffffff,
    roughness: 0.36,
    metalness: 0.48,
    envMapIntensity: 0.32,
  })));
  const irGlassMat = track(decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4_HP_IrGlass',
    color: new THREE.Color().setRGB(0.004, 0.0045, 0.006, THREE.LinearSRGBColorSpace),
    roughness: 0.09,
    metalness: 0.0,
    ior: 1.52,
    specularIntensity: 0.44,
    clearcoat: 0.88,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.78,
    envMapIntensity: 0.72,
  })));

  const buttonMat = track(decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4_HP_Button',
    color: 0xffffff,
    roughness: 0.48,
    metalness: 0.06,
    normalMap: shellTex.normalMap,
    normalScale: new THREE.Vector2(0.04, 0.04),
  })));
  const jackRingMat = track(decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4_HP_JackRing',
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.84,
    normalMap: brushedTex.normalMap,
    normalScale: new THREE.Vector2(0.08, 0.08),
  })));
  const usbBezelMat = track(decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4_HP_UsbBezel',
    color: 0xffffff,
    roughness: 0.26,
    metalness: 0.88,
    normalMap: brushedTex.normalMap,
    normalScale: new THREE.Vector2(0.08, 0.08),
  })));
  const usbTongueMat = track(decorate(new THREE.MeshStandardMaterial({
    name: 'WH4_HP_UsbTongue',
    color: 0xffffff,
    map: usbTongueMap,
    roughness: 0.68,
    metalness: 0.08,
  })));
  const pinholeMat = track(decorate(new THREE.MeshStandardMaterial({
    name: 'WH4_HP_Pinhole',
    color: 0xffffff,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.15,
  })));
  const cavityMat = track(decorate(new THREE.MeshStandardMaterial({
    name: 'WH4_HP_Cavity',
    color: new THREE.Color().setRGB(0.002, 0.002, 0.0025, THREE.LinearSRGBColorSpace),
    roughness: 0.98,
    metalness: 0.0,
    envMapIntensity: 0.12,
  })));
  const seamGrooveMat = track(decorate(new THREE.MeshStandardMaterial({
    name: 'WH4_HP_SeamGroove',
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.22,
  })));
  const statusLedMat = track(decorate(new THREE.MeshStandardMaterial({
    name: 'WH4_HP_StatusLed',
    color: 0x1d4ed8,
    emissive: 0x2563eb,
    emissiveIntensity: 0.72,
    roughness: 0.26,
    metalness: 0.08,
  })));
  const sideVentCollarMat = track(decorate(new THREE.MeshStandardMaterial({
    name: 'WH4_HP_SideVentCollar',
    color: new THREE.Color(f0.sideVentCollarHex),
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.25,
  })));
  const chargingLedMat = track(decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4_HP_ChargingLed',
    color: 0x1a0808,
    emissive: 0xdc2626,
    emissiveIntensity: 0.0,
    roughness: 0.14,
    metalness: 0.0,
    clearcoat: 0.55,
    clearcoatRoughness: 0.10,
    envMapIntensity: 0.25,
  })));

  const makeDecalMat = (name, colorHex, map, roughness, metalness) => track(decorate(new THREE.MeshStandardMaterial({
    name,
    color: colorHex ? new THREE.Color(colorHex) : 0xffffff,
    map,
    transparent: true,
    alphaTest: 0.015,
    roughness,
    metalness,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  })));

  const nfcMat = makeDecalMat('WH4_HP_Nfc', f0.nfcHex, nfcTex, 0.54, 0.14);
  const templeLabelMat = makeDecalMat('WH4_HP_TempleLabel', f0.templeLabelHex, bandLabelTex, 0.50, 0.16);
  const powerLabelMat = makeDecalMat('WH4_HP_PowerLabel', f0.rimLabelHex, powerLabelTex, 0.52, 0.10);
  const customLabelMat = makeDecalMat('WH4_HP_CustomLabel', f0.rimLabelHex, customLabelTex, 0.52, 0.10);
  const badgeLMat = makeDecalMat('WH4_HP_BadgeL', null, badgeLTex, 0.58, 0.08);
  const badgeRMat = makeDecalMat('WH4_HP_BadgeR', null, badgeRTex, 0.58, 0.08);

  const headbandAssembly = new THREE.Group();
  headbandAssembly.name = 'headbandAssembly';

  function makeSideRig(sideSign, pivotPos) {
    const label = sideSign > 0 ? 'left' : 'right';
    const sideAssembly = new THREE.Group();
    sideAssembly.name = `${label}SideAssembly`;
    sideAssembly.position.copy(pivotPos);

    const foldPivot = new THREE.Group();
    foldPivot.name = `${label}FoldPivot`;
    const swivelPivot = new THREE.Group();
    swivelPivot.name = `${label}SwivelPivot`;
    const cupHolder = new THREE.Group();
    cupHolder.name = `${label}CupHolder`;

    const sliderBlade = createExtendableSliderBlade(sideSign, sliderBladeMat);
    swivelPivot.add(cupHolder);
    foldPivot.add(swivelPivot);
    sideAssembly.add(sliderBlade, foldPivot);

    let ext = 0;
    let swv = 0;
    let fld = 0;
    const apply = () => {
      const stowSlide = (sideSign > 0 ? 0.095 : 0.055) * fld;
      foldPivot.position.set(-sideSign * stowSlide * 0.25, -stowSlide * 0.85 - ext * 0.20, 0);
      sliderBlade.visible = ext > 0.01;
      sliderBlade.position.y = 0.09 - ext * 0.10;
      const flattenT = clampUnitRange(Math.max(swv, fld) / 0.85);
      cupHolder.rotation.set(0, 0, sideSign * 0.387 * flattenT);
      const foldRad = THREE.MathUtils.degToRad(sideSign > 0 ? 116 : 27);
      foldPivot.rotation.set(0, 0, -sideSign * fld * foldRad);
      swivelPivot.rotation.set(0, -sideSign * swv * Math.PI * 0.52, 0);
    };

    return {
      sideAssembly,
      cupHolder,
      earcupShell: null,
      setExtension(v) { ext = clampUnitRange(v); apply(); },
      setSwivel(v) { swv = clampUnitRange(v); apply(); },
      setFold(v) { fld = clampUnitRange(v); apply(); },
    };
  }

  const leftRig = makeSideRig(1, LEFT_COLLAR_PIVOT);
  const rightRig = makeSideRig(-1, RIGHT_COLLAR_PIVOT);
  anchorGroup.add(headbandAssembly, leftRig.sideAssembly, rightRig.sideAssembly);

  function setColorTarget(id) {
    const fid = resolveColorwayKey(id);
    const f = HP_FINISHES[fid];

    const hbU = hbMat.userData.wh4Uniforms;
    setLin(hbU.uShellCol.value, f.shellLin);
    setLin(hbU.uLeatherCol.value, f.leatherLin);
    setLin(hbU.uSliderCol.value, f.sliderLin);
    setLin(hbU.uSeamCol.value, f.seamLin);
    hbMat.sheenColor.set(f.leatherSheen);
    hbMat.envMapIntensity = 0.85 * f.envMult;

    for (const cm of [leftCupMat, rightCupMat]) {
      const cu = cm.userData.wh4Uniforms;
      setLin(cu.uShellCol.value, f.shellLin);
      setLin(cu.uTouchCol.value, f.touchLin);
      setLin(cu.uLeatherCol.value, f.leatherLin);
      setLin(cu.uScrimCol.value, f.scrimLin);
      setLin(cu.uSeamCol.value, f.seamLin);
      cm.sheenColor.set(f.leatherSheen);
      cm.envMapIntensity = 0.85 * f.envMult;
    }

    setLin(micBezelMat.color, f.foilLin);
    micBezelMat.roughness = f.micRough;
    micBezelMat.metalness = f.micMetal;
    micBezelMat.envMapIntensity = f.micEnv * f.envMult;

    setLin(wordmarkMat.color, f.foilLin);
    wordmarkMat.emissive.setRGB(0, 0, 0);
    wordmarkMat.emissiveIntensity = 0.0;
    wordmarkMat.envMapIntensity = 1.05 * f.envMult;

    setLin(micGrilleMat.color, f.micGrilleLin);
    setLin(scrimMat.color, f.scrimLin);
    scrimMat.sheenColor.set(f.scrimSheen);
    setLin(buttonMat.color, f.buttonLin);
    setLin(jackRingMat.color, f.jackRingLin);
    setLin(usbBezelMat.color, f.usbBezelLin);
    setLin(seamGrooveMat.color, f.seamLin);
    setLin(pinholeMat.color, f.pinholeLin);
    setLin(irBezelMat.color, f.irBezelLin);
    setLin(irDieMat.color, f.irDieLin);
    sideVentCollarMat.color.set(f.sideVentCollarHex);

    nfcMat.color.set(f.nfcHex);
    templeLabelMat.color.set(f.templeLabelHex);
    powerLabelMat.color.set(f.rimLabelHex);
    customLabelMat.color.set(f.rimLabelHex);
  }

  function applyLinearColors(lin) {
    if (!lin) return;
    const setRgb = (c, a) => { if (a && c) c.setRGB(a[0], a[1], a[2]); };
    const hbU = hbMat.userData.wh4Uniforms;
    setRgb(hbU.uShellCol.value, lin.shell);
    setRgb(hbU.uLeatherCol.value, lin.leather);
    setRgb(hbU.uSliderCol.value, lin.slider);
    setRgb(hbU.uSeamCol.value, lin.seam);
    setRgb(hbMat.sheenColor, lin.leatherSheen);

    for (const cm of [leftCupMat, rightCupMat]) {
      const cu = cm.userData.wh4Uniforms;
      setRgb(cu.uShellCol.value, lin.shell);
      setRgb(cu.uTouchCol.value, lin.touchFace || lin.shell);
      setRgb(cu.uLeatherCol.value, lin.leather);
      setRgb(cu.uScrimCol.value, lin.scrimTint);
      setRgb(cu.uSeamCol.value, lin.seam);
      setRgb(cm.sheenColor, lin.leatherSheen);
    }

    setRgb(micBezelMat.color, lin.brandingAccent || lin.hingeCut);
    setRgb(wordmarkMat.color, lin.brandingAccent);
    setRgb(micGrilleMat.color, lin.micGrille);
    setRgb(scrimMat.color, lin.scrimTint);
    setRgb(scrimMat.sheenColor, lin.scrimSheen);
    setRgb(buttonMat.color, lin.button);
    setRgb(jackRingMat.color, lin.jackRing || lin.metalTrim);
    setRgb(usbBezelMat.color, lin.usbBezel);
    setRgb(seamGrooveMat.color, lin.seam);
    setRgb(pinholeMat.color, lin.pinhole);
    setRgb(irBezelMat.color, lin.irBezel);
    setRgb(irDieMat.color, lin.irDie);
    setRgb(sideVentCollarMat.color, lin.sideVentCollar);
    setRgb(nfcMat.color, lin.nfc);
    setRgb(templeLabelMat.color, lin.templeLabel || lin.nfc);
    setRgb(powerLabelMat.color, lin.rimLabel);
    setRgb(customLabelMat.color, lin.rimLabel);
  }

  let loader = options.loader;
  if (!loader) {
    // NEVER call draco.dispose() — shared decoder pool may be reused across devices/switches.
    const draco = new DRACOLoader().setDecoderPath(DRACO_DECODER_URL).setDecoderConfig({ type: 'wasm' });
    loader = new GLTFLoader().setDRACOLoader(draco);
  }

  const ready = new Promise((resolve, reject) => {
    loader.load(
      PHONE_GLB_URL,
      (gltf) => {
        const srcRoot = gltf.scene.clone(true);
        const hbNode = srcRoot.getObjectByName('headband');
        const lcNode = srcRoot.getObjectByName('left_cup');
        const rcNode = srcRoot.getObjectByName('right_cup');

        const assignUnifiedMaterial = (node, mat) => {
          if (!node) return;
          node.traverse((child) => {
            if (!child.isMesh) return;
            if (child.material && child.material !== mat) child.material.dispose?.();
            child.geometry = stripVertexColors(child.geometry.clone());
            child.material = mat;
            child.castShadow = true;
            child.receiveShadow = true;
          });
        };

        if (hbNode) {
          hbNode.position.set(0, 0, 0);
          hbNode.updateMatrixWorld(true);
          assignUnifiedMaterial(hbNode, hbMat);
          headbandAssembly.add(hbNode);

          const lLabelHit = snapToSurface(hbNode, new THREE.Vector3(0.791, 1.339, -0.006), new THREE.Vector3(0.951, 0.309, -0.012));
          const rLabelHit = snapToSurface(hbNode, new THREE.Vector3(-0.792, 1.338, 0.006), new THREE.Vector3(-0.951, 0.309, 0.012));
          headbandAssembly.add(
            makeCurvedPlane('headbandModelLabelLeft', 0.165, 0.032, lLabelHit.point, lLabelHit.normal, templeLabelMat, {
              offset: 0.0022, curveDepth: 0.0022, renderOrder: 6,
            }),
            makeCurvedPlane('headbandModelLabelRight', 0.165, 0.032, rLabelHit.point, rLabelHit.normal, templeLabelMat, {
              offset: 0.0022, curveDepth: 0.0022, renderOrder: 6,
            }),
          );

          const lBadgeHit = snapToSurface(hbNode, new THREE.Vector3(0.694, 1.238, -0.006), new THREE.Vector3(-0.964, -0.267, -0.010));
          const rBadgeHit = snapToSurface(hbNode, new THREE.Vector3(-0.696, 1.230, 0.006), new THREE.Vector3(0.965, -0.260, 0.017));
          headbandAssembly.add(
            makeCurvedPlane('innerBadgeL', 0.046, 0.046, lBadgeHit.point, lBadgeHit.normal, badgeLMat, { offset: 0.0020, renderOrder: 6 }),
            makeCurvedPlane('innerBadgeR', 0.046, 0.046, rBadgeHit.point, rBadgeHit.normal, badgeRMat, { offset: 0.0020, renderOrder: 6 }),
          );
        }

        if (lcNode) {
          lcNode.position.set(0, 0, 0);
          lcNode.updateMatrixWorld(true);
          assignUnifiedMaterial(lcNode, leftCupMat);
          leftRig.cupHolder.add(lcNode);
          leftRig.earcupShell = lcNode;

          const lScrimHit = snapToSurface(lcNode, new THREE.Vector3(-0.359, -0.685, -0.006), new THREE.Vector3(-0.932, 0.362, 0));
          const { n: lsn } = makeBasisQuaternion(lScrimHit.normal);
          leftRig.cupHolder.add(makeEarwellScrimMesh('earwellScrimLeft', lScrimHit.point, lsn, scrimMat));

          const irPlanePos = lScrimHit.point.clone()
            .addScaledVector(lsn, 0.0102)
            .add(new THREE.Vector3(0.025, 0.062, -0.068));
          const irDelta = irPlanePos.clone().sub(lScrimHit.point);
          irPlanePos.addScaledVector(lsn, 0.0102 - irDelta.dot(lsn));
          leftRig.cupHolder.add(makeLeftIrSensor(irPlanePos, lsn, irBezelMat, cavityMat, irGlassMat, irDieMat));

          const lMicHit = snapToSurface(lcNode, new THREE.Vector3(0.062, -0.275, 0.0), new THREE.Vector3(0.999, 0.0, 0.0));
          leftRig.cupHolder.add(makePillMicVent('micVentLeft', lMicHit.point, lMicHit.normal, micBezelMat, micGrilleMat, seamGrooveMat, new THREE.Vector3(0, 1, 0)));

          const lSonyHit = snapToSurface(lcNode, new THREE.Vector3(0.070, -0.131, -0.005), new THREE.Vector3(1.0, 0.014, -0.012));
          leftRig.cupHolder.add(makeCurvedPlane('sonyWordmarkLeft', 0.215, 0.056, lSonyHit.point, lSonyHit.normal, wordmarkMat, {
            offset: 0.0040, curveDepth: 0.0038, renderOrder: 6,
          }));

          const lNfcHit = snapToSurface(lcNode, new THREE.Vector3(0.006, -0.764, 0.005), new THREE.Vector3(0.909, -0.418, 0.0));
          leftRig.cupHolder.add(makeCurvedPlane('nfcLogoLeft', 0.044, 0.044, lNfcHit.point, lNfcHit.normal, nfcMat, {
            offset: 0.0028, renderOrder: 6,
          }));

          leftRig.cupHolder.add(makeLeftRimControls(lcNode, {
            button: buttonMat,
            seamGroove: seamGrooveMat,
            cavity: cavityMat,
            pinhole: pinholeMat,
            statusLed: statusLedMat,
            jackRing: jackRingMat,
            micGrille: micGrilleMat,
            sideVentCollar: sideVentCollarMat,
            powerLabel: powerLabelMat,
            customLabel: customLabelMat,
          }));
        }

        if (rcNode) {
          rcNode.position.set(0, 0, 0);
          rcNode.updateMatrixWorld(true);
          assignUnifiedMaterial(rcNode, rightCupMat);
          rightRig.cupHolder.add(rcNode);
          rightRig.earcupShell = rcNode;

          const rScrimHit = snapToSurface(rcNode, new THREE.Vector3(0.359, -0.681, 0.010), new THREE.Vector3(0.930, 0.368, 0));
          const { n: rsn } = makeBasisQuaternion(rScrimHit.normal);
          rightRig.cupHolder.add(makeEarwellScrimMesh('earwellScrimRight', rScrimHit.point, rsn, scrimMat));

          const rMicHit = snapToSurface(rcNode, new THREE.Vector3(-0.061, -0.275, 0.0), new THREE.Vector3(-0.999, 0.0, 0.0));
          rightRig.cupHolder.add(makePillMicVent('micVentRight', rMicHit.point, rMicHit.normal, micBezelMat, micGrilleMat, seamGrooveMat, new THREE.Vector3(0, 1, 0)));

          const rSonyHit = snapToSurface(rcNode, new THREE.Vector3(-0.069, -0.132, 0.002), new THREE.Vector3(-1.0, 0.014, 0.004));
          rightRig.cupHolder.add(makeCurvedPlane('sonyWordmarkRight', 0.215, 0.056, rSonyHit.point, rSonyHit.normal, wordmarkMat, {
            offset: 0.0040, curveDepth: 0.0038, renderOrder: 6,
          }));

          const usbHit = snapToSurface(rcNode, new THREE.Vector3(0.427, -1.160, 0.002), new THREE.Vector3(-0.245, -0.969, 0.002));
          const cLedHit = snapToSurface(rcNode, new THREE.Vector3(0.433, -1.156, 0.068), new THREE.Vector3(-0.223, -0.962, 0.158));
          const { usbPort, chargingLedRight } = makeUsbCPort(
            usbHit.point, usbHit.normal, cLedHit.point, cLedHit.normal,
            usbBezelMat, cavityMat, seamGrooveMat, usbTongueMat, chargingLedMat,
          );
          rightRig.cupHolder.add(usbPort, chargingLedRight);

          const rSideVentHit = snapToSurface(rcNode, new THREE.Vector3(0.199, -0.601, -0.432), new THREE.Vector3(-0.30, 0.01, -0.95));
          rightRig.cupHolder.add(makeSideSlotVent('sideVentRight', rSideVentHit.point, rSideVentHit.normal, sideVentCollarMat, micGrilleMat));
        }

        rootGroup.updateMatrixWorld(true);
        const b0 = new THREE.Box3().setFromObject(rootGroup);
        if (!b0.isEmpty()) {
          anchorGroup.position.y -= b0.min.y;
          rootGroup.updateMatrixWorld(true);
        }
        resolve();
      },
      undefined,
      reject,
    );
  });

  setColorTarget(initialColorway);

  return {
    rootGroup,
    group: rootGroup,
    leftCup: leftRig.sideAssembly,
    rightCup: rightRig.sideAssembly,
    ready,
    setColorTarget,
    updateFinish: setColorTarget,
    applyLinearColors,
    setSliderExtension(v) {
      leftRig.setExtension(v);
      rightRig.setExtension(v);
    },
    setEarcupSwivel(v) {
      leftRig.setSwivel(v);
      rightRig.setSwivel(v);
    },
    setFold(v) {
      leftRig.setFold(v);
      rightRig.setFold(v);
    },
    setHeadbandFlex() {},
    dispose() {
      disposeObjectGeometries(rootGroup);
      for (const d of ownedDisposables) {
        try { d.dispose(); } catch { /* noop */ }
      }
    },
    parts: {
      headbandAssembly,
      leftSide: leftRig,
      rightSide: rightRig,
    },
  };
}
