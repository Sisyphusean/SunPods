import * as THREE from '../lib/three.module.min.js';

/**
 * Shared WH-1000XM5 dimensions & geometry utilities.
 * Scale: 1 Three.js world unit = 10 cm (100 mm), +Y up, +Z front, +X left (+1), -X right (-1).
 */
export const HEADPHONE_DIMENSIONS = {
  headbandArchControlPoints: [
    new THREE.Vector3(-0.662, 1.195, 0),
    new THREE.Vector3(-0.670, 1.372, 0),
    new THREE.Vector3(-0.552, 1.576, 0),
    new THREE.Vector3(-0.324, 1.768, 0),
    new THREE.Vector3(0, 1.85, 0),
    new THREE.Vector3(0.324, 1.768, 0),
    new THREE.Vector3(0.552, 1.576, 0),
    new THREE.Vector3(0.670, 1.372, 0),
    new THREE.Vector3(0.662, 1.195, 0),
  ],
  headbandCrownHalfWidthZ: 0.094,
  headbandTipHalfWidthZ: 0.090,
  headbandCrownHalfThicknessR: 0.062,
  headbandTipHalfThicknessR: 0.058,

  sliderRadius: 0.041,
  sliderTopAnchorY: 0.060,
  sliderBaseExposedLength: 0.068,
  sliderMaxExtension: 0.240,
  sliderSeamThickness: 0.0032,

  yokeTongueLength: 0.305,
  yokeTongueWidthZ: 0.088,
  yokeTongueThicknessX: 0.056,

  earcupHalfHeightY: 0.500,
  earcupHalfDepthZ: 0.410,
  earcupShellThicknessX: 0.248,
  earcupPlateauOffsetY: -0.055,
  earcupPlateauHalfHeightY: 0.315,
  earcupPlateauHalfDepthZ: 0.260,
  earcupInwardTiltRadians: 0.10,
  earcupSweepInwardTiltRadians: 0.10,
  earcupForwardSweepRadians: 0.20,
  earcupFlatFoldAngleRadians: Math.PI / 2,

  earpadDepthX: 0.185,
  earpadInnerHalfHeightY: 0.310,
  earpadInnerHalfDepthZ: 0.205,

  flankHardwareU: 0.815,
  silkscreenLabelU: 0.905,
};

export function clampUnitRange(rawValue) {
  if (!Number.isFinite(rawValue)) return 0;
  return Math.min(1, Math.max(0, rawValue));
}

export function resolveHeadphoneDimensions(specs) {
  const mm = specs?.headphones_dims_mm;
  if (!mm) return HEADPHONE_DIMENSIONS;
  const s = 0.01;
  const hb = mm.headband;
  const sl = mm.stepless_slider_and_swivel_yoke;
  const ec = mm.earcup_shell;
  const ep = mm.earpad_cushion;
  const ctrl = mm.controls_ports_and_mics;
  return {
    ...HEADPHONE_DIMENSIONS,
    headbandArchControlPoints: Array.isArray(hb?.arch_control_points_mm)
      ? hb.arch_control_points_mm.map((p) => new THREE.Vector3(p[0] * s, p[1] * s, p[2] * s))
      : HEADPHONE_DIMENSIONS.headbandArchControlPoints,
    headbandCrownHalfWidthZ: hb?.crown_half_width_z_mm ? hb.crown_half_width_z_mm * s : HEADPHONE_DIMENSIONS.headbandCrownHalfWidthZ,
    headbandTipHalfWidthZ: hb?.tip_half_width_z_mm ? hb.tip_half_width_z_mm * s : HEADPHONE_DIMENSIONS.headbandTipHalfWidthZ,
    headbandCrownHalfThicknessR: hb?.crown_half_thickness_r_mm ? hb.crown_half_thickness_r_mm * s : HEADPHONE_DIMENSIONS.headbandCrownHalfThicknessR,
    headbandTipHalfThicknessR: hb?.tip_half_thickness_r_mm ? hb.tip_half_thickness_r_mm * s : HEADPHONE_DIMENSIONS.headbandTipHalfThicknessR,
    sliderRadius: sl?.slider_radius_mm ? sl.slider_radius_mm * s : HEADPHONE_DIMENSIONS.sliderRadius,
    sliderTopAnchorY: sl?.slider_top_anchor_y_mm ? sl.slider_top_anchor_y_mm * s : HEADPHONE_DIMENSIONS.sliderTopAnchorY,
    sliderBaseExposedLength: sl?.slider_base_exposed_length_mm ? sl.slider_base_exposed_length_mm * s : HEADPHONE_DIMENSIONS.sliderBaseExposedLength,
    sliderMaxExtension: sl?.slider_max_extension_mm ? sl.slider_max_extension_mm * s : HEADPHONE_DIMENSIONS.sliderMaxExtension,
    yokeTongueLength: sl?.yoke_tongue_length_mm ? sl.yoke_tongue_length_mm * s : HEADPHONE_DIMENSIONS.yokeTongueLength,
    yokeTongueWidthZ: sl?.yoke_tongue_width_z_mm ? sl.yoke_tongue_width_z_mm * s : HEADPHONE_DIMENSIONS.yokeTongueWidthZ,
    yokeTongueThicknessX: sl?.yoke_tongue_thickness_x_mm ? sl.yoke_tongue_thickness_x_mm * s : HEADPHONE_DIMENSIONS.yokeTongueThicknessX,
    earcupHalfHeightY: ec?.half_height_y_mm ? ec.half_height_y_mm * s : HEADPHONE_DIMENSIONS.earcupHalfHeightY,
    earcupHalfDepthZ: ec?.half_depth_z_mm ? ec.half_depth_z_mm * s : HEADPHONE_DIMENSIONS.earcupHalfDepthZ,
    earcupShellThicknessX: ec?.shell_thickness_x_mm ? ec.shell_thickness_x_mm * s : HEADPHONE_DIMENSIONS.earcupShellThicknessX,
    earcupPlateauOffsetY: ec?.plateau_offset_y_mm != null ? ec.plateau_offset_y_mm * s : HEADPHONE_DIMENSIONS.earcupPlateauOffsetY,
    earcupPlateauHalfHeightY: ec?.plateau_half_height_y_mm ? ec.plateau_half_height_y_mm * s : HEADPHONE_DIMENSIONS.earcupPlateauHalfHeightY,
    earcupPlateauHalfDepthZ: ec?.plateau_half_depth_z_mm ? ec.plateau_half_depth_z_mm * s : HEADPHONE_DIMENSIONS.earcupPlateauHalfDepthZ,
    earcupInwardTiltRadians: ec?.inward_tilt_rad ?? HEADPHONE_DIMENSIONS.earcupInwardTiltRadians,
    earcupSweepInwardTiltRadians: ec?.sweep_inward_tilt_rad ?? HEADPHONE_DIMENSIONS.earcupSweepInwardTiltRadians,
    earcupForwardSweepRadians: ec?.forward_sweep_rad ?? HEADPHONE_DIMENSIONS.earcupForwardSweepRadians,
    earpadDepthX: ep?.depth_x_mm ? ep.depth_x_mm * s : HEADPHONE_DIMENSIONS.earpadDepthX,
    earpadInnerHalfHeightY: ep?.inner_half_height_y_mm ? ep.inner_half_height_y_mm * s : HEADPHONE_DIMENSIONS.earpadInnerHalfHeightY,
    earpadInnerHalfDepthZ: ep?.inner_half_depth_z_mm ? ep.inner_half_depth_z_mm * s : HEADPHONE_DIMENSIONS.earpadInnerHalfDepthZ,
    flankHardwareU: ctrl?.flank_hardware_u ?? HEADPHONE_DIMENSIONS.flankHardwareU,
  };
}
