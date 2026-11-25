import * as THREE from "three";

export { clampUnitRange } from "./geometryUtils.js";

export const HEADPHONE_DIMENSIONS = {
  // 1 Three.js unit equals 10 cm in physical scale.
  // WH-1000XM4 wide rounded padded headband arch tapering cleanly into metallic slider collars.
  headbandArchControlPoints: [
    new THREE.Vector3(-0.655, 1.225, 0),
    new THREE.Vector3(-0.690, 1.430, 0),
    new THREE.Vector3(-0.575, 1.670, 0),
    new THREE.Vector3(-0.338, 1.860, 0),
    new THREE.Vector3(0, 1.935, 0),
    new THREE.Vector3(0.338, 1.860, 0),
    new THREE.Vector3(0.575, 1.670, 0),
    new THREE.Vector3(0.690, 1.430, 0),
    new THREE.Vector3(0.655, 1.225, 0),
  ],
  headbandCrownHalfWidthZ: 0.148,
  headbandTipHalfWidthZ: 0.106,
  headbandCrownHalfThicknessR: 0.056,
  headbandTipHalfThicknessR: 0.042,

  // Flat stainless steel slider blade + compact flared SONY shoulder + flush sculpted fork yoke.
  sliderRadius: 0.034,
  sliderScaleX: 0.56,
  sliderScaleZ: 1.54,
  sliderTopAnchorY: 0.035,
  sliderBaseExposedLength: 0.020,
  sliderMaxExtension: 0.20,

  shoulderHeightY: 0.125,
  shoulderWidthZ: 0.138,
  shoulderThicknessX: 0.072,

  yokeDropY: 0.034,
  yokeSpanHalfZ: 0.345,
  yokeArmHalfThick: 0.017,
  yokeArmHalfWidth: 0.024,
  earcupFoldInwardAngleRadians: THREE.MathUtils.degToRad(58),

  // Classic XM4 fuller oval earcup nested tightly under the sculpted fork with natural front angle.
  earcupHalfHeightY: 0.452,
  earcupHalfDepthZ: 0.388,
  earcupShellThicknessX: 0.256,
  earcupInwardTiltRadians: 0.145,
  earcupSweepInwardTiltRadians: 0.065,
  earcupForwardSweepRadians: 0.07,
  earcupFlatFoldAngleRadians: Math.PI * 0.49,

  earpadDepthX: 0.156,
  earpadInnerHalfHeightY: 0.285,
  earpadInnerHalfDepthZ: 0.198,
};
