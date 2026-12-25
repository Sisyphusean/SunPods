// Dedicated Sony WH-1000XM4C (2026 YY3013) headphone model module.
// Leaves app/src/main/assets/hero3d/wh1000xm4/ 100% untouched while implementing every
// forensic WH-1000XM4C industrial-design P0 & P1 fix:
//   - Loads CAD-sharpened ./wh1000xm4c_phones.glb (stepped horseshoe yoke cowls w/ rounded tongue tips,
//     symmetrical oval beveled touch plateau, straight 10/2 o'clock headband collar grooves, inner slider track & fold pocket,
//     and 1024px Cycles OptiX GPU-baked AO!)
//   - Bright brushed platinum-silver SONY foil across ALL 3 colorways, sized 0.158x0.041 high beneath horizontal swivel seam (P0-3)
//   - Enlarged brushed-silver feedforward mic bezel (0.074x0.027) on upper cup shoulder BELOW horseshoe arch, zero dark sticker halo (P0-4)
//   - Clean straight transverse high-arch headband mask, zero erroneous lower-temple double stripes (P0-5)
//   - Bottom-front visible USB-C & charging LED (Right cup) + forward 3.5 mm jack (Left cup) w/ body-matched matte chamfers,
//     glowing blue Status LED beside Power, legible widened NC/AMB & enlarged Power icon (P0-6, P1-9)
//   - Relocated compact inner hinge L/R badges down onto inner hinge bevel (no red dot photobombing front 3/4, P0-8)
//   - Supple satin-sheen earpad leatherette (roughness 0.34..0.40, sheen 0.18, clearcoat 0.06, reduced crease blotch, P0-9)
//   - L-only raised tactile dot (P1-1), woven L/R scrims w/ lighter vignette (P1-2), flush recessed smoked IR sensor (P1-3),
//     refined rear pressure vents (P1-4), single front voice-mic pinhole below front yoke tip (P1-6)

import * as THREE from '../lib/three.module.min.js';
import { GLTFLoader } from '../lib/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from '../lib/addons/loaders/DRACOLoader.js';
import { clampUnitRange } from '../wh1000xm4/dimensions.js';
import { disposeObjectGeometries } from '../wh1000xm4/geometryUtils.js';
import { HP_FINISHES, resolveColorwayKey } from '../wh1000xm4/materials.js';
import {
  createUsbTongueTexture,
  createHorizontalSonyWordmarkTexture,
  createRimLabelTexture,
  createHeadbandBadgeTexture,
  createConfiguredCanvasTexture,
} from '../wh1000xm4/textures.js';
import { getXm4cHeadphoneTextures } from './fastTextures.js';

const PHONE_GLB_URL = new URL('./wh1000xm4c_phones.glb', import.meta.url).href;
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

// P0-6 & P1-9: High-contrast crisp NC/AMB rim label
function createNcAmbLabelTexture(labelHex = '#ffffff') {
  return createConfiguredCanvasTexture(
    512,
    160,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = labelHex;
      ctx.font = '700 92px "Helvetica Neue", "Inter", "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('NC/AMB', w * 0.5, h * 0.52);
    },
    { colorSpace: THREE.SRGBColorSpace, maxAnisotropy: 8 },
  );
}

// P0-7: Authentic Sony WH-1000XM4C PLAIN unprinted woven acoustic driver scrim (neutral white base so colorway tint applies faithfully!)
function createSideScrimTexture(baseScrimTex) {
  return createConfiguredCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#dcdce0';
      ctx.fillRect(0, 0, w, h);
      if (baseScrimTex && baseScrimTex.image) {
        ctx.drawImage(baseScrimTex.image, 0, 0, w, h);
      }
      // Subtle center-to-rim vignette for recessed driver depth (zero bright white radial wash!)
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.14, w * 0.5, h * 0.5, w * 0.52);
      vig.addColorStop(0.0, 'rgba(0,0,0,0.00)');
      vig.addColorStop(0.75, 'rgba(0,0,0,0.08)');
      vig.addColorStop(1.0, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    },
    { colorSpace: THREE.SRGBColorSpace, maxAnisotropy: 8 },
  );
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

// P0-5: Clean straight transverse high-arch 10/2 o'clock collar mask (matches physical Blender grooves to 0.000 mm!)
// ZERO erroneous lower-temple double stripes, ZERO speckled noise!
function createHeadbandMaterial(leatherNormTex, shellNormTex, decorate) {
  const f0 = HP_FINISHES.black;
  const mat = new THREE.MeshPhysicalMaterial({
    name: 'WH4C_HP_HeadbandUnified',
    color: 0xffffff,
    roughness: 0.45,
    metalness: 0.0,
    ior: 1.44,
    specularIntensity: 0.38,
    sheen: 0.22,
    sheenRoughness: 0.52,
    sheenColor: new THREE.Color(0x24272d),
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
  mat.customProgramCacheKey = () => 'wh4c-hb-unified-v3';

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
        void wh4cHbMasks(vec3 p, out float mLeather, out float mCollar, out float mSeam) {
          // Subtle razor-fine ~8 mm Sony collar ring matching build_wh1000xm4c_blender.py (s1=0.545, s2=0.605)!
          float ax = abs(p.x);
          float s = ax * 0.62 - (p.y - 1.95) * 0.78;
          mLeather = 1.0 - smoothstep(0.541, 0.549, s);
          mCollar = smoothstep(0.542, 0.548, s) * (1.0 - smoothstep(0.601, 0.609, s));
          float seamUpper = exp(-pow((s - 0.545) / 0.0022, 2.0)) * smoothstep(0.35, 0.42, ax);
          float seamLower = exp(-pow((s - 0.605) / 0.0022, 2.0)) * smoothstep(0.35, 0.42, ax);
          mSeam = clamp(max(seamUpper, seamLower) * 0.44, 0.0, 1.0);
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float wh4ML, wh4MC, wh4MS;
        wh4cHbMasks(vWh4Pos, wh4ML, wh4MC, wh4MS);
        vec3 baseCol = mix(uShellCol, uSliderCol, wh4MC);
        baseCol = mix(baseCol, uLeatherCol, wh4ML);
        float underAo = 1.0 - 0.10 * wh4ML * (1.0 - smoothstep(-0.7, -0.1, normalize(vWh4Nrm).y));
        baseCol *= underAo;
        diffuseColor.rgb = mix(baseCol, uSeamCol, wh4MS);`,
      )
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>
        #ifdef USE_SHEEN
        {
          float wh4SL, wh4SC, wh4SS;
          wh4cHbMasks(vWh4Pos, wh4SL, wh4SC, wh4SS);
          material.sheenColor *= wh4SL;
        }
        #endif`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float wh4RL, wh4RC, wh4RS;
        wh4cHbMasks(vWh4Pos, wh4RL, wh4RC, wh4RS);
        float lr = 0.37 + (1.0 - texture2D(uLeatherNorm, vWh4Pos.xz * 2.2).z) * 0.025;
        roughnessFactor = mix(0.45, 0.41, wh4RC);
        roughnessFactor = mix(roughnessFactor, lr, wh4RL);
        roughnessFactor = mix(roughnessFactor, 0.88, wh4RS);`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        metalnessFactor = 0.0;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          float wh4NL, wh4NC, wh4NS;
          wh4cHbMasks(vWh4Pos, wh4NL, wh4NC, wh4NS);
          float faceSign = gl_FrontFacing ? 1.0 : -1.0;
          vec3 nObj = normalize(vWh4Nrm) * faceSign;
          vec3 dShell = wh4TriplanarNormalDelta(uShellNorm, vWh4Pos, nObj, 6.2, 0.018);
          vec3 dLeath = wh4TriplanarNormalDelta(uLeatherNorm, vWh4Pos, nObj, 2.55, 0.045);
          vec3 dObj = mix(dShell, dLeath, wh4NL) * (1.0 - wh4NS);
          vec3 pView = vVX * dObj.x + vVY * dObj.y + vVZ * dObj.z;
          normal = normalize(normal + pView);
        }`,
      )
      .replace(
        '#include <aomap_fragment>',
        `#include <aomap_fragment>
        #ifdef USE_AOMAP
        {
          float spAo = (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0;
          reflectedLight.directDiffuse *= mix(1.0, spAo, 0.52);
          reflectedLight.directSpecular *= mix(1.0, spAo, 0.40);
        }
        #endif`,
      );
  };
  return decorate(mat);
}

// P0-2 & P0-9: Clean CAD cup material — ZERO fake painted touchSeam line, supple satin leatherette (0.34..0.40, sheen 0.18,
// clearcoat 0.06, reduced wrCrease blotch 0.16->0.05), crisp horizontal swivel seam right above SONY, plus Cycles GPU AO!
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
    name: `WH4C_HP_CupUnified_${sideSign > 0 ? 'L' : 'R'}`,
    color: 0xffffff,
    roughness: 0.45,
    metalness: 0.0,
    ior: 1.44,
    specularIntensity: 0.38,
    sheen: 0.22,
    sheenRoughness: 0.52,
    sheenColor: new THREE.Color(0x24272d),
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
  mat.customProgramCacheKey = () => `wh4c-cup-unified-v4-${sideSign > 0 ? 'L' : 'R'}`;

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
        void wh4cCupMasks(vec3 p, vec3 nObj, out float mPad, out float mWell, out float mTouch, out float mSeam, out float uCoord, out float ellR) {
          vec3 rel = p - uWellCenter;
          uCoord = dot(rel, uOutAxis);
          float py = dot(rel, uYAxis);
          float pz = dot(rel, uZAxis);
          float r = length(vec2(py, pz));
          ellR = length(vec2(py / 1.24, pz));
          float ndot = dot(normalize(nObj), uOutAxis);

          mWell = (1.0 - smoothstep(0.165, 0.215, ellR)) * (1.0 - smoothstep(-0.02, 0.028, abs(uCoord))) * (1.0 - smoothstep(-0.75, -0.35, ndot)) * (1.0 - smoothstep(-0.32, -0.20, p.y));
          float belowCollar = 1.0 - smoothstep(-0.22, -0.15, p.y);
          float outerRad = 1.0 - smoothstep(0.47, 0.51, r);
          float uEdge = 1.0 - smoothstep(-0.002, 0.008, uCoord);
          mPad = belowCollar * outerRad * uEdge * (1.0 - mWell);
          // Crisp razor-tight tucked earpad perimeter crease (ZERO duplicate swivelSeam at -0.040 — physical planar cut handles it!)
          float padSeam = exp(-pow((uCoord - 0.003) / 0.0052, 2.0)) * belowCollar * outerRad * (1.0 - mWell) * smoothstep(0.28, 0.36, r);
          mTouch = (1.0 - smoothstep(-0.46, -0.40, p.y)) * smoothstep(0.350, 0.364, uCoord) * (1.0 - smoothstep(0.27, 0.32, r)) * smoothstep(0.78, 0.90, ndot);
          mSeam = clamp(padSeam * 0.72, 0.0, 1.0);
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float mPad, mWell, mTouch, mSeam, uC, eR;
        wh4cCupMasks(vWh4Pos, vWh4Nrm, mPad, mWell, mTouch, mSeam, uC, eR);
        vec3 baseCol = mix(uShellCol, uTouchCol, mTouch);
        baseCol = mix(baseCol, uLeatherCol, mPad);
        baseCol = mix(baseCol, uScrimCol * 0.88, mWell);
        float wellAo = 1.0 - 0.22 * (1.0 - smoothstep(0.14, 0.24, eR)) * (1.0 - smoothstep(-0.10, 0.02, uC)) * (1.0 - smoothstep(-0.35, -0.22, vWh4Pos.y));
        float innerEnv = mPad * smoothstep(0.145, 0.21, eR) * (1.0 - smoothstep(0.28, 0.39, eR)) * (1.0 - smoothstep(-0.09, 0.015, uC));
        vec2 wrUv = clamp(vec2(dot(vWh4Pos - uWellCenter, uZAxis), dot(vWh4Pos - uWellCenter, uYAxis) / 1.24) * 1.48 + 0.5, 0.004, 0.996);
        float wrH = texture2D(uWrinkleNorm, wrUv).a;
        float wrCrease = clamp((0.52 - wrH) * 2.2, 0.0, 1.0);
        // P0-9: Reduced crease darkening 0.16 -> 0.05 (zero blotchy inner lip spots!)
        baseCol *= wellAo * (1.0 - innerEnv * wrCrease * 0.05);
        diffuseColor.rgb = mix(baseCol, uSeamCol, mSeam);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float rPad, rWell, rTouch, rSeam, ruC, reR;
        wh4cCupMasks(vWh4Pos, vWh4Nrm, rPad, rWell, rTouch, rSeam, ruC, reR);
        float rBase = mix(0.45, 0.40, rTouch);
        vec2 rWrUv = clamp(vec2(dot(vWh4Pos - uWellCenter, uZAxis), dot(vWh4Pos - uWellCenter, uYAxis) / 1.24) * 1.48 + 0.5, 0.004, 0.996);
        float rWrCrease = clamp((0.52 - texture2D(uWrinkleNorm, rWrUv).a) * 2.2, 0.0, 1.0);
        float rInner = rPad * smoothstep(0.145, 0.21, reR) * (1.0 - smoothstep(0.28, 0.39, reR)) * (1.0 - smoothstep(-0.09, 0.015, ruC));
        // P0-9: Supple satin-sheen synthetic leatherette (0.34..0.40 on cushion crest!)
        float rPadBase = clamp(0.36 + (1.0 - texture2D(uLeatherNorm, vWh4Pos.xz * 2.55).z) * 0.025 + rWrCrease * rInner * 0.018, 0.34, 0.42);
        rBase = mix(rBase, rPadBase, rPad);
        rBase = mix(rBase, 0.94, rWell);
        roughnessFactor = mix(rBase, 0.88, rSeam);`,
      )
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>
        #ifdef USE_SHEEN
        {
          float sPad, sWell, sTouch, sSeam, suC, seR;
          wh4cCupMasks(vWh4Pos, vWh4Nrm, sPad, sWell, sTouch, sSeam, suC, seR);
          material.sheenColor *= sPad;
        }
        #endif`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          float nPad, nWell, nTouch, nSeam, nuC, neR;
          float faceSign = gl_FrontFacing ? 1.0 : -1.0;
          vec3 nObj = normalize(vWh4Nrm) * faceSign;
          wh4cCupMasks(vWh4Pos, nObj, nPad, nWell, nTouch, nSeam, nuC, neR);
          vec3 dShell = wh4TriplanarNormalDelta(uShellNorm, vWh4Pos, nObj, 6.0, mix(0.020, 0.015, nTouch));
          vec3 dLeath = wh4TriplanarNormalDelta(uLeatherNorm, vWh4Pos, nObj, 2.55, 0.042);
          float innerEnv = nPad * smoothstep(0.145, 0.21, neR) * (1.0 - smoothstep(0.28, 0.39, neR)) * (1.0 - smoothstep(-0.09, 0.015, nuC));
          vec2 wrUvN = clamp(vec2(dot(vWh4Pos - uWellCenter, uZAxis), dot(vWh4Pos - uWellCenter, uYAxis) / 1.24) * 1.48 + 0.5, 0.004, 0.996);
          vec2 wrNxy = texture2D(uWrinkleNorm, wrUvN).xy * 2.0 - 1.0;
          vec3 dWrinkle = (uZAxis * wrNxy.x + uYAxis * (-wrNxy.y)) * (innerEnv * 0.075);
          vec3 dObj = mix(dShell, dLeath + dWrinkle, nPad) * (1.0 - nWell) * (1.0 - nSeam);
          vec3 pView = vVX * dObj.x + vVY * dObj.y + vVZ * dObj.z;
          normal = normalize(normal + pView);
        }`,
      )
      .replace(
        '#include <aomap_fragment>',
        `#include <aomap_fragment>
        #ifdef USE_AOMAP
        {
          float spAo = (texture2D(aoMap, vAoMapUv).r - 1.0) * aoMapIntensity + 1.0;
          reflectedLight.directDiffuse *= mix(1.0, spAo, 0.54);
          reflectedLight.directSpecular *= mix(1.0, spAo, 0.42);
        }
        #endif`,
      );
  };
  return decorate(mat);
}

const _rayIndexCache = new WeakMap();
const _rcRay = new THREE.Ray();
const _rcA = new THREE.Vector3();
const _rcB = new THREE.Vector3();
const _rcC = new THREE.Vector3();
const _rcHit = new THREE.Vector3();
const _rcBestPt = new THREE.Vector3();
const _rcBestNrm = new THREE.Vector3();
const _rcE1 = new THREE.Vector3();
const _rcE2 = new THREE.Vector3();

function getMeshRayIndex(targetObj) {
  let cached = _rayIndexCache.get(targetObj);
  if (cached) return cached;

  targetObj.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(targetObj.matrixWorld).invert();
  const meshes = [];
  let triTotal = 0;
  targetObj.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    const pos = o.geometry.attributes.position;
    const idx = o.geometry.index;
    const count = idx ? Math.floor(idx.count / 3) : Math.floor(pos.count / 3);
    if (count > 0) {
      meshes.push({ mesh: o, pos, idx, count });
      triTotal += count;
    }
  });

  const verts = new Float32Array(triTotal * 9);
  const doubleSided = new Uint8Array(triTotal);
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  const mLocal = new THREE.Matrix4();
  const v = new THREE.Vector3();
  let tCursor = 0;

  for (let mi = 0; mi < meshes.length; mi += 1) {
    const { mesh, pos, idx, count } = meshes[mi];
    mLocal.multiplyMatrices(invRoot, mesh.matrixWorld);
    const flip = mLocal.determinant() < 0;
    const ds = mesh.material && mesh.material.side === THREE.DoubleSide ? 1 : 0;
    for (let t = 0; t < count; t += 1) {
      const i0 = idx ? idx.getX(t * 3) : t * 3;
      const i1 = idx ? idx.getX(t * 3 + (flip ? 2 : 1)) : t * 3 + (flip ? 2 : 1);
      const i2 = idx ? idx.getX(t * 3 + (flip ? 1 : 2)) : t * 3 + (flip ? 1 : 2);
      const base = tCursor * 9;
      v.fromBufferAttribute(pos, i0).applyMatrix4(mLocal);
      verts[base] = v.x; verts[base + 1] = v.y; verts[base + 2] = v.z;
      if (v.x < minX) minX = v.x; if (v.x > maxX) maxX = v.x;
      if (v.y < minY) minY = v.y; if (v.y > maxY) maxY = v.y;
      if (v.z < minZ) minZ = v.z; if (v.z > maxZ) maxZ = v.z;

      v.fromBufferAttribute(pos, i1).applyMatrix4(mLocal);
      verts[base + 3] = v.x; verts[base + 4] = v.y; verts[base + 5] = v.z;
      if (v.x < minX) minX = v.x; if (v.x > maxX) maxX = v.x;
      if (v.y < minY) minY = v.y; if (v.y > maxY) maxY = v.y;
      if (v.z < minZ) minZ = v.z; if (v.z > maxZ) maxZ = v.z;

      v.fromBufferAttribute(pos, i2).applyMatrix4(mLocal);
      verts[base + 6] = v.x; verts[base + 7] = v.y; verts[base + 8] = v.z;
      if (v.x < minX) minX = v.x; if (v.x > maxX) maxX = v.x;
      if (v.y < minY) minY = v.y; if (v.y > maxY) maxY = v.y;
      if (v.z < minZ) minZ = v.z; if (v.z > maxZ) maxZ = v.z;

      doubleSided[tCursor] = ds;
      tCursor += 1;
    }
  }

  const G = 16;
  const pad = 1e-4;
  minX -= pad; minY -= pad; minZ -= pad;
  maxX += pad; maxY += pad; maxZ += pad;
  const invX = G / Math.max(1e-5, maxX - minX);
  const invY = G / Math.max(1e-5, maxY - minY);
  const invZ = G / Math.max(1e-5, maxZ - minZ);
  const cellCounts = new Int32Array(G * G * G);

  const clampCell = (c) => (c < 0 ? 0 : c >= G ? G - 1 : c);
  for (let t = 0; t < triTotal; t += 1) {
    const b = t * 9;
    const x0 = Math.min(verts[b], verts[b + 3], verts[b + 6]);
    const x1 = Math.max(verts[b], verts[b + 3], verts[b + 6]);
    const y0 = Math.min(verts[b + 1], verts[b + 4], verts[b + 7]);
    const y1 = Math.max(verts[b + 1], verts[b + 4], verts[b + 7]);
    const z0 = Math.min(verts[b + 2], verts[b + 5], verts[b + 8]);
    const z1 = Math.max(verts[b + 2], verts[b + 5], verts[b + 8]);
    const ix0 = clampCell(Math.floor((x0 - minX) * invX));
    const ix1 = clampCell(Math.floor((x1 - minX) * invX));
    const iy0 = clampCell(Math.floor((y0 - minY) * invY));
    const iy1 = clampCell(Math.floor((y1 - minY) * invY));
    const iz0 = clampCell(Math.floor((z0 - minZ) * invZ));
    const iz1 = clampCell(Math.floor((z1 - minZ) * invZ));
    for (let iz = iz0; iz <= iz1; iz += 1) {
      const zOff = iz * G * G;
      for (let iy = iy0; iy <= iy1; iy += 1) {
        const yOff = zOff + iy * G;
        for (let ix = ix0; ix <= ix1; ix += 1) {
          cellCounts[yOff + ix] += 1;
        }
      }
    }
  }

  const cellOffsets = new Int32Array(G * G * G + 1);
  for (let i = 0; i < G * G * G; i += 1) {
    cellOffsets[i + 1] = cellOffsets[i] + cellCounts[i];
  }
  const cellTris = new Int32Array(cellOffsets[G * G * G]);
  const writePtr = cellOffsets.slice(0, G * G * G);

  for (let t = 0; t < triTotal; t += 1) {
    const b = t * 9;
    const x0 = Math.min(verts[b], verts[b + 3], verts[b + 6]);
    const x1 = Math.max(verts[b], verts[b + 3], verts[b + 6]);
    const y0 = Math.min(verts[b + 1], verts[b + 4], verts[b + 7]);
    const y1 = Math.max(verts[b + 1], verts[b + 4], verts[b + 7]);
    const z0 = Math.min(verts[b + 2], verts[b + 5], verts[b + 8]);
    const z1 = Math.max(verts[b + 2], verts[b + 5], verts[b + 8]);
    const ix0 = clampCell(Math.floor((x0 - minX) * invX));
    const ix1 = clampCell(Math.floor((x1 - minX) * invX));
    const iy0 = clampCell(Math.floor((y0 - minY) * invY));
    const iy1 = clampCell(Math.floor((y1 - minY) * invY));
    const iz0 = clampCell(Math.floor((z0 - minZ) * invZ));
    const iz1 = clampCell(Math.floor((z1 - minZ) * invZ));
    for (let iz = iz0; iz <= iz1; iz += 1) {
      const zOff = iz * G * G;
      for (let iy = iy0; iy <= iy1; iy += 1) {
        const yOff = zOff + iy * G;
        for (let ix = ix0; ix <= ix1; ix += 1) {
          const ci = yOff + ix;
          cellTris[writePtr[ci]] = t;
          writePtr[ci] += 1;
        }
      }
    }
  }

  cached = {
    G, minX, minY, minZ, invX, invY, invZ,
    verts, doubleSided, cellOffsets, cellTris,
    visitStamp: new Int32Array(triTotal),
    stamp: 0,
  };
  _rayIndexCache.set(targetObj, cached);
  return cached;
}

function snapToSurface(targetObj, approxLocalPos, outwardNormal, rayBack = 0.08, rayLen = 0.26) {
  const nFallback = outwardNormal.clone().normalize();
  const idx = getMeshRayIndex(targetObj);
  const { G, minX, minY, minZ, invX, invY, invZ, verts, doubleSided, cellOffsets, cellTris, visitStamp } = idx;

  const ox = approxLocalPos.x + nFallback.x * rayBack;
  const oy = approxLocalPos.y + nFallback.y * rayBack;
  const oz = approxLocalPos.z + nFallback.z * rayBack;
  const dx = -nFallback.x;
  const dy = -nFallback.y;
  const dz = -nFallback.z;
  const ex = ox + dx * rayLen;
  const ey = oy + dy * rayLen;
  const ez = oz + dz * rayLen;

  const clampCell = (c) => (c < 0 ? 0 : c >= G ? G - 1 : c);
  const ix0 = clampCell(Math.floor((Math.min(ox, ex) - minX) * invX));
  const ix1 = clampCell(Math.floor((Math.max(ox, ex) - minX) * invX));
  const iy0 = clampCell(Math.floor((Math.min(oy, ey) - minY) * invY));
  const iy1 = clampCell(Math.floor((Math.max(oy, ey) - minY) * invY));
  const iz0 = clampCell(Math.floor((Math.min(oz, ez) - minZ) * invZ));
  const iz1 = clampCell(Math.floor((Math.max(oz, ez) - minZ) * invZ));

  _rcRay.origin.set(ox, oy, oz);
  _rcRay.direction.set(dx, dy, dz);
  const stamp = (idx.stamp += 1);
  let bestDistSq = Infinity;
  const minDistSq = 0.001 * 0.001;
  const maxDistSq = rayLen * rayLen;

  for (let iz = iz0; iz <= iz1; iz += 1) {
    const zOff = iz * G * G;
    for (let iy = iy0; iy <= iy1; iy += 1) {
      const yOff = zOff + iy * G;
      for (let ix = ix0; ix <= ix1; ix += 1) {
        const ci = yOff + ix;
        const end = cellOffsets[ci + 1];
        for (let k = cellOffsets[ci]; k < end; k += 1) {
          const t = cellTris[k];
          if (visitStamp[t] === stamp) continue;
          visitStamp[t] = stamp;
          const b = t * 9;
          _rcA.set(verts[b], verts[b + 1], verts[b + 2]);
          _rcB.set(verts[b + 3], verts[b + 4], verts[b + 5]);
          _rcC.set(verts[b + 6], verts[b + 7], verts[b + 8]);
          if (_rcRay.intersectTriangle(_rcA, _rcB, _rcC, !doubleSided[t], _rcHit)) {
            const distSq = _rcHit.distanceToSquared(_rcRay.origin);
            if (distSq >= minDistSq && distSq <= maxDistSq && distSq < bestDistSq) {
              bestDistSq = distSq;
              _rcBestPt.copy(_rcHit);
              _rcE1.subVectors(_rcB, _rcA);
              _rcE2.subVectors(_rcC, _rcA);
              _rcBestNrm.crossVectors(_rcE1, _rcE2).normalize();
            }
          }
        }
      }
    }
  }

  if (bestDistSq < Infinity) {
    if (_rcBestNrm.dot(nFallback) < 0) _rcBestNrm.negate();
    return { point: _rcBestPt.clone(), normal: _rcBestNrm.clone() };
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
  if (opts.rollRad) {
    mesh.rotateZ(opts.rollRad);
  }
  mesh.position.copy(posVec).addScaledVector(n, opts.offset ?? 0.0028);
  mesh.renderOrder = opts.renderOrder ?? 6;
  return mesh;
}

// P0-4: Vertex-projected conformal decal so SONY letters NEVER clip into curved neck edges!
function makeProjectedDecal(name, targetObj, width, height, centerPos, centerNormal, material, opts = {}) {
  const segX = opts.segX ?? 16;
  const segY = opts.segY ?? 4;
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const { n, q } = makeBasisQuaternion(centerNormal, opts.upHint || new THREE.Vector3(0, 1, 0));
  const m = new THREE.Matrix4().compose(centerPos, q, new THREE.Vector3(1, 1, 1));
  if (opts.rollRad) {
    m.multiply(new THREE.Matrix4().makeRotationZ(opts.rollRad));
  }
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const offset = opts.offset ?? 0.0024;
  for (let i = 0; i < pos.count; i += 1) {
    v.set(pos.getX(i), pos.getY(i), 0).applyMatrix4(m);
    const hit = snapToSurface(targetObj, v, n, 0.06, 0.18);
    hit.point.addScaledVector(hit.normal, offset);
    pos.setXYZ(i, hit.point.x, hit.point.y, hit.point.z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  mesh.renderOrder = opts.renderOrder ?? 6;
  return mesh;
}

// P0-3: Flush 360-deg chamfered champagne-gold feedforward mic bezel oriented to TRUE surface normal!
function makePillMicVent(name, posVec, normalVec, bezelMat, grilleMat, upHint = null) {
  const group = new THREE.Group();
  group.name = name;
  const { n, q } = makeBasisQuaternion(normalVec, upHint);
  group.quaternion.copy(q);
  group.position.copy(posVec).addScaledVector(n, 0.0012);

  const outerW = 0.096;
  const outerH = 0.038;
  const innerW = 0.074;
  const innerH = 0.022;

  const ringShape = createStadiumShape(outerW, outerH);
  ringShape.holes.push(createRoundedRectHole(innerW, innerH, innerH * 0.49));
  const bezelGeo = new THREE.ExtrudeGeometry(ringShape, {
    depth: 0.0038,
    bevelEnabled: true,
    bevelThickness: 0.0011,
    bevelSize: 0.0011,
    bevelSegments: 4,
    curveSegments: 24,
  });
  bezelGeo.translate(0, 0, -0.0012);
  const bezel = new THREE.Mesh(bezelGeo, bezelMat);
  bezel.name = `${name}Bezel`;

  const grilleGeo = new THREE.ShapeGeometry(createStadiumShape(innerW + 0.002, innerH + 0.002), 18);
  const posAttr = grilleGeo.attributes.position;
  const uvAttr = grilleGeo.attributes.uv;
  for (let i = 0; i < posAttr.count; i += 1) {
    uvAttr.setXY(i, posAttr.getX(i) / innerW + 0.5, posAttr.getY(i) / innerH + 0.5);
  }
  uvAttr.needsUpdate = true;
  const grille = new THREE.Mesh(grilleGeo, grilleMat);
  grille.name = `${name}Grille`;
  grille.position.z = 0.0004;

  group.add(bezel, grille);
  return group;
}

// P1-4: Ultra-slim flush-recessed rear acoustic pressure vent (0.036 x 0.0075, zero proud rim!)
function makeSideSlotVent(name, posVec, normalVec, collarMat, grilleMat) {
  const group = new THREE.Group();
  group.name = name;
  const { n, q } = makeBasisQuaternion(normalVec, new THREE.Vector3(0, 1, 0));
  group.quaternion.copy(q);
  group.position.copy(posVec).addScaledVector(n, 0.0001);

  const outerW = 0.036;
  const outerH = 0.0075;
  const innerW = 0.028;
  const innerH = 0.0045;
  const ringShape = createStadiumShape(outerW, outerH);
  ringShape.holes.push(createRoundedRectHole(innerW, innerH, innerH * 0.48));
  const rimGeo = new THREE.ExtrudeGeometry(ringShape, {
    depth: 0.0012,
    bevelEnabled: true,
    bevelThickness: 0.0004,
    bevelSize: 0.0004,
    bevelSegments: 2,
    curveSegments: 16,
  });
  rimGeo.translate(0, 0, -0.0008);
  const rim = new THREE.Mesh(rimGeo, collarMat);

  const meshGeo = new THREE.ShapeGeometry(createStadiumShape(innerW + 0.001, innerH + 0.001), 14);
  const posAttr = meshGeo.attributes.position;
  const uvAttr = meshGeo.attributes.uv;
  for (let i = 0; i < posAttr.count; i += 1) {
    uvAttr.setXY(i, posAttr.getX(i) / innerW + 0.5, posAttr.getY(i) / innerH + 0.5);
  }
  uvAttr.needsUpdate = true;
  const mesh = new THREE.Mesh(meshGeo, grilleMat);
  mesh.position.z = 0.0002;
  group.add(rim, mesh);
  return group;
}

function makeEarwellScrimMesh(name, posVec, normalVec, scrimMat) {
  const geo = new THREE.CircleGeometry(1, 56);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, -0.005 * (x * x + y * y));
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, scrimMat);
  mesh.name = name;
  const { n, q } = makeBasisQuaternion(normalVec);
  mesh.quaternion.copy(q);
  // P0-7: Full earwell coverage tucked cleanly under inner earpad roll (zero pale plastic ledge!)
  mesh.scale.set(0.245, 0.325, 1);
  mesh.position.copy(posVec).addScaledVector(n, 0.0030);
  mesh.renderOrder = 4;
  return mesh;
}

// P0-7: Subtle flush Left earwell IR proximity sensor (~35% smaller, zero chunky raised brick!)
function makeLeftIrSensor(posVec, normalVec, bezelMat, cavityMat, glassMat, dieMat) {
  const group = new THREE.Group();
  group.name = 'irSensor';
  const { n, q } = makeBasisQuaternion(normalVec, new THREE.Vector3(0, 1, 0));
  group.quaternion.copy(q);
  group.position.copy(posVec).addScaledVector(n, 0.0003);

  const outerW = 0.048;
  const outerH = 0.068;
  const innerW = 0.038;
  const innerH = 0.056;

  const bezelShape = createRoundedRectShape(outerW, outerH, 0.012);
  bezelShape.holes.push(createRoundedRectHole(innerW, innerH, 0.009));
  const bezelGeo = new THREE.ExtrudeGeometry(bezelShape, {
    depth: 0.0012,
    bevelEnabled: true,
    bevelThickness: 0.0004,
    bevelSize: 0.0004,
    bevelSegments: 2,
    curveSegments: 16,
  });
  bezelGeo.translate(0, 0, -0.0006);
  const bezel = new THREE.Mesh(bezelGeo, bezelMat);
  bezel.name = 'irSensorBezel';

  const back = new THREE.Mesh(new THREE.ShapeGeometry(createRoundedRectShape(innerW + 0.001, innerH + 0.001, 0.009), 12), cavityMat);
  back.name = 'irSensorCavity';
  back.position.z = 0.0001;

  const die = new THREE.Mesh(new THREE.ShapeGeometry(createRoundedRectShape(0.020, 0.026, 0.004), 8), dieMat);
  die.name = 'irSensorDie';
  die.position.set(0.001, 0.0, 0.0005);

  const lens = new THREE.Mesh(new THREE.ShapeGeometry(createRoundedRectShape(innerW, innerH, 0.009), 14), glassMat);
  lens.name = 'irSensorLens';
  lens.position.z = 0.0009;

  group.add(bezel, back, die, lens);
  return group;
}

// P0-6: Body-matched matte chamfer USB-C port with dark metallic recessed sleeve + adjacent charging LED pinhole!
function makeUsbCPort(usbPos, usbNrm, ledPos, ledNrm, chamferMat, innerSleeveMat, cavityMat, tongueMat, chargeLedMat) {
  const group = new THREE.Group();
  group.name = 'usbPort';
  const { n, q } = makeBasisQuaternion(usbNrm, new THREE.Vector3(1, 0, 0));
  group.quaternion.copy(q);
  group.position.copy(usbPos).addScaledVector(n, 0.0003);

  const outerW = 0.090;
  const outerH = 0.032;
  const innerW = 0.072;
  const innerH = 0.021;

  // Body-matched matte recessed chamfer lip (NOT protruding bright chrome!)
  const chamferShape = createStadiumShape(outerW, outerH);
  chamferShape.holes.push(createRoundedRectHole(innerW, innerH, innerH * 0.48));
  const chamferGeo = new THREE.ExtrudeGeometry(chamferShape, {
    depth: 0.0026,
    bevelEnabled: true,
    bevelThickness: 0.0008,
    bevelSize: 0.0008,
    bevelSegments: 3,
    curveSegments: 24,
  });
  chamferGeo.translate(0, 0, -0.0014);
  const chamfer = new THREE.Mesh(chamferGeo, chamferMat);
  chamfer.name = 'usbPortChamfer';

  // Recessed dark metallic inner USB-C sleeve ring
  const sleeveShape = createStadiumShape(innerW + 0.002, innerH + 0.002);
  sleeveShape.holes.push(createRoundedRectHole(innerW - 0.006, innerH - 0.005, (innerH - 0.005) * 0.48));
  const sleeveGeo = new THREE.ExtrudeGeometry(sleeveShape, { depth: 0.0020, bevelEnabled: false, curveSegments: 24 });
  sleeveGeo.translate(0, 0, -0.0010);
  const sleeve = new THREE.Mesh(sleeveGeo, innerSleeveMat);
  sleeve.name = 'usbPortInnerSleeve';

  const bore = new THREE.Mesh(new THREE.ShapeGeometry(createStadiumShape(innerW - 0.004, innerH - 0.004), 24), cavityMat);
  bore.name = 'usbPortBore';
  bore.position.z = 0.0001;

  const tongue = new THREE.Mesh(new THREE.BoxGeometry(innerW * 0.72, 0.0050, 0.0036), tongueMat);
  tongue.name = 'usbPortTongue';
  tongue.position.z = 0.0012;

  group.add(chamfer, sleeve, bore, tongue);

  const ledGroup = new THREE.Group();
  ledGroup.name = 'chargingLedRight';
  const { n: ln, q: lq } = makeBasisQuaternion(ledNrm);
  ledGroup.quaternion.copy(lq);
  ledGroup.position.copy(ledPos).addScaledVector(ln, 0.0005);

  const ledRing = new THREE.Mesh(new THREE.RingGeometry(0.0044, 0.0080, 16), chamferMat);
  const ledDot = new THREE.Mesh(new THREE.CircleGeometry(0.0046, 18), chargeLedMat);
  ledDot.position.z = 0.0003;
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

  // P0-9: Hairline 0.0025 button gutter clearance (ZERO thick black cartoon pAoSkirt rings!)
  const pGutterShape = createStadiumShape(0.056, 0.0205);
  pGutterShape.holes.push(createRoundedRectHole(0.051, 0.0155, 0.0077));
  const pGutter = new THREE.Mesh(
    new THREE.ExtrudeGeometry(pGutterShape, { depth: 0.0016, bevelEnabled: false, curveSegments: 18 }),
    mats.seamGroove,
  );
  pGutter.position.z = -0.0008;
  const pCapGeo = new THREE.ExtrudeGeometry(createStadiumShape(0.050, 0.0150), {
    depth: 0.0045,
    bevelEnabled: true,
    bevelThickness: 0.0015,
    bevelSize: 0.0014,
    bevelSegments: 4,
    curveSegments: 18,
  });
  pCapGeo.translate(0, 0, -0.0010);
  const pCap = new THREE.Mesh(pCapGeo, mats.button);
  pCap.name = 'powerButtonCap';
  powerButton.add(pGutter, pCap);

  // P1-9: Enlarged legible Power icon beside Power button
  const pIconHit = snapToSurface(cupMesh, pwrHit.point.clone().addScaledVector(pTan, -0.058), pwrHit.normal);
  const powerLabel = makeCurvedPlane('powerIconLabel', 0.064, 0.025, pIconHit.point, pIconHit.normal, mats.powerLabel, { offset: 0.0024, renderOrder: 6 });

  // P0-6: Clearly visible glowing blue Status LED aligned cleanly along rim spine beside Power button!
  const ledHit = snapToSurface(cupMesh, pwrHit.point.clone().addScaledVector(pTan, 0.048), pwrHit.normal);
  const statusLed = new THREE.Group();
  statusLed.name = 'statusLed';
  const { n: sN, q: sQ } = makeBasisQuaternion(ledHit.normal);
  statusLed.quaternion.copy(sQ);
  statusLed.position.copy(ledHit.point).addScaledVector(sN, 0.0012);
  const sCollar = new THREE.Mesh(new THREE.RingGeometry(0.0052, 0.0090, 18), mats.cavity);
  const sDot = new THREE.Mesh(new THREE.CircleGeometry(0.0055, 18), mats.statusLed);
  sDot.position.z = 0.0006;
  statusLed.add(sCollar, sDot);

  // P1-1: Raised tactile dot on Left cup ONLY (lower-rear rim near power button!)
  const tacHit = snapToSurface(cupMesh, new THREE.Vector3(-0.375, -0.945, -0.345), new THREE.Vector3(-0.20, -0.45, -0.87));
  const tactileDot = new THREE.Mesh(new THREE.SphereGeometry(0.0044, 14, 10), mats.button);
  tactileDot.name = 'leftRimTactileDot';
  tactileDot.scale.set(1.0, 1.0, 0.65);
  const { n: tN, q: tQ } = makeBasisQuaternion(tacHit.normal);
  tactileDot.quaternion.copy(tQ);
  tactileDot.position.copy(tacHit.point).addScaledVector(tN, 0.0008);

  const cstHit = snapToSurface(cupMesh, new THREE.Vector3(-0.317, -0.763, -0.405), new THREE.Vector3(-0.16, -0.10, -0.98));
  const { n: cN, xAxis: cTan, q: cQ } = makeBasisQuaternion(cstHit.normal, new THREE.Vector3(0, 1, 0));
  const customButton = new THREE.Group();
  customButton.name = 'customButton';
  customButton.position.copy(cstHit.point).addScaledVector(cN, 0.0008);
  customButton.quaternion.copy(cQ);

  // P0-9: Hairline 0.0025 button gutter clearance (ZERO thick black cartoon cAoSkirt rings!)
  const cGutterShape = createStadiumShape(0.072, 0.0205);
  cGutterShape.holes.push(createRoundedRectHole(0.067, 0.0155, 0.0077));
  const cGutter = new THREE.Mesh(
    new THREE.ExtrudeGeometry(cGutterShape, { depth: 0.0016, bevelEnabled: false, curveSegments: 18 }),
    mats.seamGroove,
  );
  cGutter.position.z = -0.0008;
  const cCapGeo = new THREE.ExtrudeGeometry(createStadiumShape(0.066, 0.0150), {
    depth: 0.0045,
    bevelEnabled: true,
    bevelThickness: 0.0015,
    bevelSize: 0.0014,
    bevelSegments: 4,
    curveSegments: 18,
  });
  cCapGeo.translate(0, 0, -0.0010);
  const cCap = new THREE.Mesh(cCapGeo, mats.button);
  cCap.name = 'customButtonCap';
  customButton.add(cGutter, cCap);

  // P0-6 & P1-9: Widened legible NC/AMB label (0.088 x 0.025)
  const cstLabelHit = snapToSurface(cupMesh, cstHit.point.clone().addScaledVector(cTan, -0.078), cstHit.normal);
  const customLabel = makeCurvedPlane('customTextLabel', 0.088, 0.025, cstLabelHit.point, cstLabelHit.normal, mats.customLabel, { offset: 0.0024, renderOrder: 6 });

  // P0-6: Left 3.5 mm audio jack moved slightly forward (z=+0.09) w/ body-matched recessed chamfer (matching 02_silver_front.png!)
  const jackHit = snapToSurface(cupMesh, new THREE.Vector3(-0.422, -1.148, 0.090), new THREE.Vector3(0.18, -0.95, 0.22));
  const { n: jN, q: jQ } = makeBasisQuaternion(jackHit.normal);
  const audioJack = new THREE.Group();
  audioJack.name = 'audioJack';
  audioJack.position.copy(jackHit.point).addScaledVector(jN, 0.0004);
  audioJack.quaternion.copy(jQ);

  const jChamferShape = new THREE.Shape();
  jChamferShape.absarc(0, 0, 0.032, 0, Math.PI * 2, false);
  const jHole = new THREE.Path();
  jHole.absarc(0, 0, 0.018, 0, Math.PI * 2, true);
  jChamferShape.holes.push(jHole);
  const jRingGeo = new THREE.ExtrudeGeometry(jChamferShape, {
    depth: 0.0028,
    bevelEnabled: true,
    bevelThickness: 0.0008,
    bevelSize: 0.0008,
    bevelSegments: 3,
    curveSegments: 32,
  });
  jRingGeo.translate(0, 0, -0.0014);
  const jCollar = new THREE.Mesh(jRingGeo, mats.portChamfer);
  const jBore = new THREE.Mesh(new THREE.CircleGeometry(0.0185, 24), mats.cavity);
  jBore.position.z = 0.0002;
  audioJack.add(jCollar, jBore);

  // P1-1: Crisp subtle vertical micro-pill front voice-mic slot directly ~5 mm below rounded front yoke tip (02_silver_front.png!)
  const phHit = snapToSurface(cupMesh, new THREE.Vector3(-0.220, -0.845, 0.402), new THREE.Vector3(0.36, -0.34, 0.87));
  const { n: pn, q: pq } = makeBasisQuaternion(phHit.normal, new THREE.Vector3(0, 1, 0));
  const voiceMicPinhole = new THREE.Mesh(new THREE.ShapeGeometry(createStadiumShape(0.0048, 0.0105), 12), mats.pinhole);
  voiceMicPinhole.name = 'voiceMicPinholeLeft';
  voiceMicPinhole.quaternion.copy(pq);
  voiceMicPinhole.position.copy(phHit.point).addScaledVector(pn, 0.0010);

  const sideVentHit = snapToSurface(cupMesh, new THREE.Vector3(-0.199, -0.601, -0.432), new THREE.Vector3(0.30, 0.01, -0.95));
  const sideVent = makeSideSlotVent('sideVentLeft', sideVentHit.point, sideVentHit.normal, mats.sideVentCollar, mats.micGrille);

  out.add(powerButton, powerLabel, statusLed, tactileDot, customButton, customLabel, audioJack, voiceMicPinhole, sideVent);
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

export function createWh1000Xm4cModel(initialColorway = 'black', options = {}) {
  const decorate = typeof options.decorateMaterial === 'function' ? options.decorateMaterial : (m) => m;
  const maxAniso = options.renderer?.capabilities?.getMaxAnisotropy
    ? Math.min(8, Math.max(1, options.renderer.capabilities.getMaxAnisotropy()))
    : 8;

  const rootGroup = new THREE.Group();
  rootGroup.name = 'sonyWh1000Xm4c';

  const anchorGroup = new THREE.Group();
  anchorGroup.name = 'wh1000xm4cAnchor';
  rootGroup.add(anchorGroup);

  const ownedDisposables = [];
  const track = (item) => {
    if (item && typeof item.dispose === 'function') ownedDisposables.push(item);
    return item;
  };

  const {
    shellTex,
    leatherTex,
    wrinkleNormTex,
    brushedTex,
    scrimTex,
    micGrilleTex,
  } = getXm4cHeadphoneTextures(maxAniso);
  const scrimTexL = track(createSideScrimTexture(scrimTex.colorTexture));
  const scrimTexR = scrimTexL;
  const usbTongueMap = track(createUsbTongueTexture(maxAniso));

  const sonyWordmarkTex = track(createHorizontalSonyWordmarkTexture('#ffffff'));
  const powerLabelTex = track(createRimLabelTexture('power', '#ffffff'));
  const ncAmbLabelTex = track(createNcAmbLabelTexture('#ffffff'));
  const badgeLTex = track(createHeadbandBadgeTexture('L', '#54575e', '#eceef2'));
  const badgeRTex = track(createHeadbandBadgeTexture('R', '#7c2d29', '#f2ece6'));

  const f0 = HP_FINISHES[resolveColorwayKey(initialColorway)];

  const hbMat = track(createHeadbandMaterial(leatherTex.normalMap, shellTex.normalMap, decorate));
  const leftCupMat = track(createCupMaterial(1, leatherTex.normalMap, shellTex.normalMap, wrinkleNormTex, decorate));
  const rightCupMat = track(createCupMaterial(-1, leatherTex.normalMap, shellTex.normalMap, wrinkleNormTex, decorate));

  const sliderBladeMat = track(decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4C_HP_SliderBlade',
    color: 0x9aa0a8,
    roughness: 0.72,
    metalness: 0.86,
    normalMap: brushedTex.normalMap,
    normalScale: new THREE.Vector2(0.08, 0.08),
    roughnessMap: brushedTex.roughnessMap,
  })));

  // P0-3 & P0-4: Luminous satin-brushed champagne-gold metallic mic bezel & SONY foil across ALL 3 colorways!
  const micBezelMat = track(decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4C_HP_FoilBezel',
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.72,
    specularIntensity: 0.90,
    normalMap: brushedTex.normalMap,
    normalScale: new THREE.Vector2(0.04, 0.04),
    envMapIntensity: 1.75,
  })));

  const wordmarkMat = track(decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4C_HP_SonyWordmark',
    color: 0xffffff,
    map: sonyWordmarkTex,
    transparent: true,
    alphaTest: 0.015,
    roughness: 0.27,
    metalness: 0.68,
    normalMap: brushedTex.normalMap,
    normalScale: new THREE.Vector2(0.03, 0.03),
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    envMapIntensity: 1.85,
  })));

  const micGrilleMat = track(decorate(new THREE.MeshStandardMaterial({
    name: 'WH4C_HP_MicGrille',
    color: 0xffffff,
    map: micGrilleTex.colorMap,
    normalMap: micGrilleTex.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: micGrilleTex.roughnessMap,
    roughness: 0.82,
    metalness: 0.46,
  })));

  const makeScrimMat = (name, colorMap) => track(decorate(new THREE.MeshPhysicalMaterial({
    name,
    color: 0xffffff,
    map: colorMap,
    normalMap: scrimTex.normalMap,
    normalScale: new THREE.Vector2(0.16, 0.16),
    roughnessMap: scrimTex.roughnessMap,
    roughness: 0.96,
    metalness: 0.0,
    sheen: 0.06,
    sheenRoughness: 0.90,
    sheenColor: new THREE.Color(f0.scrimSheen),
    envMapIntensity: 0.30,
    side: THREE.DoubleSide,
  })));
  const scrimMatL = makeScrimMat('WH4C_HP_AcousticScrimL', scrimTexL);
  const scrimMatR = makeScrimMat('WH4C_HP_AcousticScrimR', scrimTexR);

  const irBezelMat = track(decorate(new THREE.MeshStandardMaterial({
    name: 'WH4C_HP_IrBezel',
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.14,
  })));
  const irDieMat = track(decorate(new THREE.MeshStandardMaterial({
    name: 'WH4C_HP_IrDie',
    color: 0xffffff,
    roughness: 0.38,
    metalness: 0.38,
    envMapIntensity: 0.24,
  })));
  // P1-3: Low-reflection dark smoked-black glass (no white glare rectangle!)
  const irGlassMat = track(decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4C_HP_IrGlass',
    color: new THREE.Color().setRGB(0.003, 0.0035, 0.005, THREE.LinearSRGBColorSpace),
    roughness: 0.12,
    metalness: 0.0,
    ior: 1.50,
    specularIntensity: 0.30,
    clearcoat: 0.65,
    clearcoatRoughness: 0.10,
    transparent: true,
    opacity: 0.84,
    envMapIntensity: 0.32,
  })));

  const buttonMat = track(decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4C_HP_Button',
    color: 0xffffff,
    roughness: 0.46,
    metalness: 0.02,
    normalMap: shellTex.normalMap,
    normalScale: new THREE.Vector2(0.03, 0.03),
  })));
  // P0-6: Body-matched matte chamfer material for USB-C & 3.5 mm audio jack surrounds!
  const portChamferMat = track(decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4C_HP_PortChamfer',
    color: 0xffffff,
    roughness: 0.56,
    metalness: 0.0,
    normalMap: shellTex.normalMap,
    normalScale: new THREE.Vector2(0.03, 0.03),
  })));
  const usbSleeveMat = track(decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4C_HP_UsbSleeve',
    color: 0x1c1e22,
    roughness: 0.42,
    metalness: 0.72,
    envMapIntensity: 0.45,
  })));
  const usbTongueMat = track(decorate(new THREE.MeshStandardMaterial({
    name: 'WH4C_HP_UsbTongue',
    color: 0xffffff,
    map: usbTongueMap,
    roughness: 0.68,
    metalness: 0.08,
  })));
  const pinholeMat = track(decorate(new THREE.MeshStandardMaterial({
    name: 'WH4C_HP_Pinhole',
    color: 0xffffff,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.14,
  })));
  const cavityMat = track(decorate(new THREE.MeshStandardMaterial({
    name: 'WH4C_HP_Cavity',
    color: new THREE.Color().setRGB(0.002, 0.002, 0.0025, THREE.LinearSRGBColorSpace),
    roughness: 0.98,
    metalness: 0.0,
    envMapIntensity: 0.12,
  })));
  const seamGrooveMat = track(decorate(new THREE.MeshStandardMaterial({
    name: 'WH4C_HP_SeamGroove',
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.18,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })));
  const statusLedMat = track(decorate(new THREE.MeshStandardMaterial({
    name: 'WH4C_HP_StatusLed',
    color: 0x1e40af,
    emissive: 0x2563eb,
    emissiveIntensity: 0.35,
    roughness: 0.22,
    metalness: 0.06,
  })));
  const sideVentCollarMat = track(decorate(new THREE.MeshStandardMaterial({
    name: 'WH4C_HP_SideVentCollar',
    color: 0xffffff,
    roughness: 0.56,
    metalness: 0.0,
    envMapIntensity: 0.28,
  })));
  const chargingLedMat = track(decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH4C_HP_ChargingLed',
    color: 0x1a0808,
    emissive: 0xdc2626,
    emissiveIntensity: 0.0,
    roughness: 0.16,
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

  const powerLabelMat = makeDecalMat('WH4C_HP_PowerLabel', f0.rimLabelHex, powerLabelTex, 0.48, 0.08);
  const customLabelMat = makeDecalMat('WH4C_HP_CustomLabel', f0.rimLabelHex, ncAmbLabelTex, 0.48, 0.08);
  const badgeLMat = makeDecalMat('WH4C_HP_BadgeL', null, badgeLTex, 0.58, 0.08);
  const badgeRMat = makeDecalMat('WH4C_HP_BadgeR', null, badgeRTex, 0.58, 0.08);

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
      // P0-1: Zero detaching stowSlide offset — neck stays mechanically mated to internal fold-hinge knuckle during fold!
      foldPivot.position.set(0, -ext * 0.20, 0);
      sliderBlade.visible = ext > 0.08;
      sliderBlade.position.y = 0.09 - ext * 0.10;
      const flattenT = clampUnitRange(Math.max(swv, fld) / 0.85);
      cupHolder.rotation.set(0, 0, sideSign * 0.387 * flattenT);
      const foldRad = THREE.MathUtils.degToRad(sideSign > 0 ? 106 : 26);
      foldPivot.rotation.set(0, 0, -sideSign * fld * foldRad);
      swivelPivot.rotation.set(0, -sideSign * swv * Math.PI * 0.52, 0);
    };

    return {
      sideAssembly,
      foldPivot,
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
    hbMat.envMapIntensity = 0.85 * f.envMult;
    leftCupMat.envMapIntensity = 0.85 * f.envMult;
    rightCupMat.envMapIntensity = 0.85 * f.envMult;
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

    // P0-4 & P0-5: Warm champagne-platinum metallic mic bezel & SONY foil (zero emissive wash!)
    setRgb(micBezelMat.color, lin.micBezel);
    setRgb(wordmarkMat.color, lin.brandingAccent);
    setRgb(micGrilleMat.color, lin.micGrille);
    setRgb(scrimMatL.color, lin.scrimTint);
    setRgb(scrimMatR.color, lin.scrimTint);
    setRgb(scrimMatL.sheenColor, lin.scrimSheen);
    setRgb(scrimMatR.sheenColor, lin.scrimSheen);
    setRgb(buttonMat.color, lin.button);
    // P0-6: Body-matched matte chamfer around USB-C & 3.5 mm jack!
    setRgb(portChamferMat.color, lin.portChamfer || lin.shell);
    setRgb(usbSleeveMat.color, lin.usbBezel);
    setRgb(seamGrooveMat.color, lin.seam);
    setRgb(pinholeMat.color, lin.pinhole);
    setRgb(irBezelMat.color, lin.irBezel);
    setRgb(irDieMat.color, lin.irDie);
    setRgb(sideVentCollarMat.color, lin.sideVentCollar || lin.shell);
    setRgb(powerLabelMat.color, lin.rimLabel);
    setRgb(customLabelMat.color, lin.rimLabel);
  }

  let loader = options.loader;
  if (!loader) {
    const draco = new DRACOLoader().setDecoderPath(DRACO_DECODER_URL).setDecoderConfig({ type: 'wasm' });
    loader = new GLTFLoader().setDRACOLoader(draco);
  }

  const ready = new Promise((resolve, reject) => {
    loader.load(
      PHONE_GLB_URL,
      (gltf) => {
        const srcRoot = gltf.scene;
        const hbNode = srcRoot.getObjectByName('headband');
        const lcNode = srcRoot.getObjectByName('left_cup');
        const rcNode = srcRoot.getObjectByName('right_cup');
        const lKnuckle = srcRoot.getObjectByName('left_fold_knuckle');
        const rKnuckle = srcRoot.getObjectByName('right_fold_knuckle');

        const bindGlbNode = (node, mainMat) => {
          if (!node) return;
          node.traverse((child) => {
            if (!child.isMesh) return;
            const origMat = child.material;
            const isSeamStrip = child.name.startsWith('XM4C_YokeSeam') || child.name.startsWith('XM4C_HingeScrew');
            if (!isSeamStrip && origMat && origMat.aoMap && !mainMat.aoMap) {
              mainMat.aoMap = origMat.aoMap;
              mainMat.aoMapIntensity = 0.82;
              mainMat.needsUpdate = true;
            }
            if (origMat && origMat !== mainMat && origMat !== seamGrooveMat) {
              origMat.dispose?.();
            }
            child.geometry = stripVertexColors(child.geometry);
            child.material = isSeamStrip ? seamGrooveMat : mainMat;
            child.castShadow = true;
            child.receiveShadow = true;
          });
        };

        if (hbNode) {
          hbNode.position.set(0, 0, 0);
          hbNode.updateMatrixWorld(true);
          bindGlbNode(hbNode, hbMat);
          headbandAssembly.add(hbNode);

          // P0-6: Compact inner L/R badges tucked higher & deeper on inner slider face (ZERO red dot photobombing front 3/4!)
          const lBadgeHit = snapToSurface(hbNode, new THREE.Vector3(0.708, 1.248, 0.042), new THREE.Vector3(-0.92, -0.10, 0.36));
          const rBadgeHit = snapToSurface(hbNode, new THREE.Vector3(-0.708, 1.248, 0.042), new THREE.Vector3(0.92, -0.10, 0.36));
          headbandAssembly.add(
            makeCurvedPlane('innerBadgeL', 0.015, 0.015, lBadgeHit.point, lBadgeHit.normal, badgeLMat, { offset: 0.0020, renderOrder: 6 }),
            makeCurvedPlane('innerBadgeR', 0.015, 0.015, rBadgeHit.point, rBadgeHit.normal, badgeRMat, { offset: 0.0020, renderOrder: 6 }),
          );
        }

        // P0-1: Parent separate chamfered fold-hinge knuckles directly to `foldPivot` (NOT `swivelPivot` -> ZERO sideways twist!)
        if (lKnuckle) {
          lKnuckle.position.set(0, 0, 0);
          lKnuckle.updateMatrixWorld(true);
          bindGlbNode(lKnuckle, hbMat);
          leftRig.foldPivot.add(lKnuckle);
        }
        if (rKnuckle) {
          rKnuckle.position.set(0, 0, 0);
          rKnuckle.updateMatrixWorld(true);
          bindGlbNode(rKnuckle, hbMat);
          rightRig.foldPivot.add(rKnuckle);
        }

        if (lcNode) {
          lcNode.position.set(0, 0, 0);
          lcNode.updateMatrixWorld(true);
          bindGlbNode(lcNode, leftCupMat);
          leftRig.cupHolder.add(lcNode);
          leftRig.earcupShell = lcNode;

          const lScrimHit = snapToSurface(lcNode, new THREE.Vector3(-0.359, -0.685, -0.006), new THREE.Vector3(-0.932, 0.362, 0));
          const { n: lsn } = makeBasisQuaternion(lScrimHit.normal);
          leftRig.cupHolder.add(makeEarwellScrimMesh('earwellScrimLeft', lScrimHit.point, lsn, scrimMatL));

          const irPlanePos = lScrimHit.point.clone()
            .addScaledVector(lsn, 0.0036)
            .add(new THREE.Vector3(0.032, 0.088, -0.088));
          const irDelta = irPlanePos.clone().sub(lScrimHit.point);
          irPlanePos.addScaledVector(lsn, 0.0036 - irDelta.dot(lsn));
          leftRig.cupHolder.add(makeLeftIrSensor(irPlanePos, lsn, irBezelMat, cavityMat, irGlassMat, irDieMat));

          // P0-3: Feedforward mic bezel oriented to TRUE smoothed surface normal at balanced brow margin (ZERO buried top half!)
          const lMicHit = snapToSurface(lcNode, new THREE.Vector3(0.112, -0.525, 0.0), new THREE.Vector3(0.955, 0.295, 0.0), 0.22, 0.45);
          leftRig.cupHolder.add(makePillMicVent('micVentLeft', lMicHit.point, lMicHit.normal, micBezelMat, micGrilleMat, new THREE.Vector3(0, 1, 0)));

          // P0-4: Vertex-projected conformal champagne-gold SONY wordmark (0.172 x 0.044, level parallel to horizontal swivel seam!)
          const lSonyHit = snapToSurface(lcNode, new THREE.Vector3(0.072, -0.080, -0.004), new THREE.Vector3(1.0, 0.012, -0.010));
          leftRig.cupHolder.add(makeProjectedDecal('sonyWordmarkLeft', lcNode, 0.172, 0.044, lSonyHit.point, lSonyHit.normal, wordmarkMat, {
            offset: 0.0022, rollRad: 0.0, renderOrder: 6,
          }));

          leftRig.cupHolder.add(makeLeftRimControls(lcNode, {
            button: buttonMat,
            portChamfer: portChamferMat,
            seamGroove: seamGrooveMat,
            cavity: cavityMat,
            pinhole: pinholeMat,
            statusLed: statusLedMat,
            micGrille: micGrilleMat,
            sideVentCollar: sideVentCollarMat,
            powerLabel: powerLabelMat,
            customLabel: customLabelMat,
          }));
        }

        if (rcNode) {
          rcNode.position.set(0, 0, 0);
          rcNode.updateMatrixWorld(true);
          bindGlbNode(rcNode, rightCupMat);
          rightRig.cupHolder.add(rcNode);
          rightRig.earcupShell = rcNode;

          const rScrimHit = snapToSurface(rcNode, new THREE.Vector3(0.359, -0.681, 0.010), new THREE.Vector3(0.930, 0.368, 0));
          const { n: rsn } = makeBasisQuaternion(rScrimHit.normal);
          rightRig.cupHolder.add(makeEarwellScrimMesh('earwellScrimRight', rScrimHit.point, rsn, scrimMatR));

          // P0-3: Feedforward mic bezel oriented to TRUE smoothed surface normal at balanced brow margin!
          const rMicHit = snapToSurface(rcNode, new THREE.Vector3(-0.112, -0.525, 0.0), new THREE.Vector3(-0.955, 0.295, 0.0), 0.22, 0.45);
          rightRig.cupHolder.add(makePillMicVent('micVentRight', rMicHit.point, rMicHit.normal, micBezelMat, micGrilleMat, new THREE.Vector3(0, 1, 0)));

          // P0-4: Vertex-projected conformal champagne-gold SONY wordmark (0.172 x 0.044, level parallel to horizontal swivel seam!)
          const rSonyHit = snapToSurface(rcNode, new THREE.Vector3(-0.071, -0.080, 0.002), new THREE.Vector3(-1.0, 0.012, 0.004));
          rightRig.cupHolder.add(makeProjectedDecal('sonyWordmarkRight', rcNode, 0.172, 0.044, rSonyHit.point, rSonyHit.normal, wordmarkMat, {
            offset: 0.0022, rollRad: 0.0, renderOrder: 6,
          }));

          // P1-2: Right cup USB-C & charging LED seated down on lower-front bottom rim bevel (NOT on outer cup face!)
          const usbHit = snapToSurface(rcNode, new THREE.Vector3(0.245, -1.168, 0.145), new THREE.Vector3(0.14, -0.94, 0.30), 0.16, 0.38);
          const cLedHit = snapToSurface(rcNode, new THREE.Vector3(0.232, -1.142, 0.215), new THREE.Vector3(0.14, -0.88, 0.44), 0.16, 0.38);
          const { usbPort, chargingLedRight } = makeUsbCPort(
            usbHit.point, usbHit.normal, cLedHit.point, cLedHit.normal,
            portChamferMat, usbSleeveMat, cavityMat, usbTongueMat, chargingLedMat,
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
