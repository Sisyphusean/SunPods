import * as THREE from "three";

export { clampUnitRange } from "./geometryUtils.js";

export const HEADPHONE_DIMENSIONS = {
  // 1 Three.js unit equals 10 cm in physical scale.
  // WH-1000XM4: smooth B_04 horseshoe arch (±0.725 -> ±0.745 -> 2.015), wide SONY collar, slim 1.33:1 cup.
  headbandArchControlPoints: [
    new THREE.Vector3(-0.725, 1.320, 0),
    new THREE.Vector3(-0.745, 1.500, 0),
    new THREE.Vector3(-0.630, 1.760, 0),
    new THREE.Vector3(-0.370, 1.940, 0),
    new THREE.Vector3(0, 2.015, 0),
    new THREE.Vector3(0.370, 1.940, 0),
    new THREE.Vector3(0.630, 1.760, 0),
    new THREE.Vector3(0.745, 1.500, 0),
    new THREE.Vector3(0.725, 1.320, 0),
  ],
  headbandCrownHalfWidthZ: 0.140,
  headbandTipHalfWidthZ: 0.135,
  headbandCrownHalfThicknessR: 0.060,
  headbandTipHalfThicknessR: 0.050,

  // Broad slider blade concealed flush inside headband end sleeve; sleek wide B_02 SONY collar.
  sliderRadius: 0.034,
  sliderScaleX: 0.72,
  sliderScaleZ: 2.35,
  sliderTopAnchorY: 0.035,
  sliderBaseExposedLength: 0.002,
  sliderMaxExtension: 0.20,

  shoulderHeightY: 0.205,
  shoulderTopWidthZ: 0.270,
  shoulderBotWidthZ: 0.455,
  shoulderTopThickX: 0.100,
  shoulderBotThickX: 0.086,

  yokeDropY: 0.028,
  yokeSpanHalfZ: 0.380,
  yokeArmHalfThick: 0.014,
  yokeArmHalfWidth: 0.022,
  earcupFoldInwardAngleRadians: THREE.MathUtils.degToRad(58),

  // WH-1000XM4 slim 1.33:1 oval frustum earcup with upright ~19 deg resting inward cant matching B_04.
  earcupHalfHeightY: 0.525,
  earcupHalfDepthZ: 0.395,
  earcupShellThicknessX: 0.215,
  earcupInwardTiltRadians: 0.285,
  earcupSweepInwardTiltRadians: 0.048,
  earcupForwardSweepRadians: 0.044,
  earcupFlatFoldAngleRadians: Math.PI * 0.54,

  earpadDepthX: 0.205,
  earpadInnerHalfHeightY: 0.236,
  earpadInnerHalfDepthZ: 0.140,
};
