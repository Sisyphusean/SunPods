import * as THREE from "three";

export { clampUnitRange } from "./geometryUtils.js";

export const HEADPHONE_DIMENSIONS = {
  // 1 Three.js unit equals 10 cm in physical scale.
  // WH-1000XM4 sculpted headband arch: structured outer shell + plush underside crown cushion.
  headbandArchControlPoints: [
    new THREE.Vector3(-0.650, 1.235, 0),
    new THREE.Vector3(-0.692, 1.445, 0),
    new THREE.Vector3(-0.580, 1.685, 0),
    new THREE.Vector3(-0.340, 1.875, 0),
    new THREE.Vector3(0, 1.948, 0),
    new THREE.Vector3(0.340, 1.875, 0),
    new THREE.Vector3(0.580, 1.685, 0),
    new THREE.Vector3(0.692, 1.445, 0),
    new THREE.Vector3(0.650, 1.235, 0),
  ],
  headbandCrownHalfWidthZ: 0.132,
  headbandTipHalfWidthZ: 0.100,
  headbandCrownHalfThicknessR: 0.056,
  headbandTipHalfThicknessR: 0.042,

  // Flat-oval stainless steel slider band + sleek flared SONY shoulder + flush sculpted fork yoke.
  sliderRadius: 0.032,
  sliderScaleX: 0.56,
  sliderScaleZ: 1.54,
  sliderTopAnchorY: 0.035,
  sliderBaseExposedLength: 0.018,
  sliderMaxExtension: 0.20,

  shoulderHeightY: 0.128,
  shoulderWidthZ: 0.134,
  shoulderThicknessX: 0.068,

  yokeDropY: 0.032,
  yokeSpanHalfZ: 0.340,
  yokeArmHalfThick: 0.016,
  yokeArmHalfWidth: 0.024,
  earcupFoldInwardAngleRadians: THREE.MathUtils.degToRad(58),

  // Classic two-tier WH-1000XM4 frustum earcup: sloped lower wall into crisp shoulder & gently crowned touch plate.
  earcupHalfHeightY: 0.464,
  earcupHalfDepthZ: 0.376,
  earcupShellThicknessX: 0.242,
  earcupInwardTiltRadians: 0.140,
  earcupSweepInwardTiltRadians: 0.060,
  earcupForwardSweepRadians: 0.070,
  earcupFlatFoldAngleRadians: Math.PI * 0.49,

  earpadDepthX: 0.158,
  earpadInnerHalfHeightY: 0.285,
  earpadInnerHalfDepthZ: 0.194,
};
