import * as THREE from '../lib/three.module.min.js';

export { clampUnitRange } from "./geometryUtils.js";

export const HEADPHONE_DIMENSIONS = {
  // 1 Three.js unit equals 10 cm (100 mm) in physical scale.
  headbandArchControlPoints: [
    new THREE.Vector3(-0.640, 1.245, 0),
    new THREE.Vector3(-0.652, 1.435, 0),
    new THREE.Vector3(-0.535, 1.655, 0),
    new THREE.Vector3(-0.312, 1.842, 0),
    new THREE.Vector3(0, 1.918, 0),
    new THREE.Vector3(0.312, 1.842, 0),
    new THREE.Vector3(0.535, 1.655, 0),
    new THREE.Vector3(0.652, 1.435, 0),
    new THREE.Vector3(0.640, 1.245, 0),
  ],
  headbandCrownHalfWidthZ: 0.145,
  headbandTipHalfWidthZ: 0.086,
  headbandCrownHalfThicknessR: 0.044,
  headbandTipHalfThicknessR: 0.039,

  sliderRadius: 0.032,
  sliderScaleX: 0.96,
  sliderScaleZ: 1.04,
  sliderTopAnchorY: 0.05,
  sliderBaseExposedLength: 0.092,
  sliderMaxExtension: 0.24,

  hingeCutTiltRadians: THREE.MathUtils.degToRad(36),
  yokeTongueLength: 0.275,
  yokeTongueWidthZ: 0.064,
  yokeTongueThicknessX: 0.056,
  earcupFoldInwardAngleRadians: THREE.MathUtils.degToRad(78),

  earcupHalfHeightY: 0.495,
  earcupHalfDepthZ: 0.395,
  earcupShellThicknessX: 0.240,
  earcupPlateauOffsetY: -0.028,
  earcupPlateauHalfHeightY: 0.352,
  earcupPlateauHalfDepthZ: 0.285,
  earcupInwardTiltRadians: 0.10,
  earcupSweepInwardTiltRadians: 0.09,
  earcupForwardSweepRadians: 0.14,
  earcupFlatFoldAngleRadians: Math.PI * 0.48,

  earpadDepthX: 0.184,
  earpadInnerHalfHeightY: 0.305,
  earpadInnerHalfDepthZ: 0.202,
};
