// Compact locked specs & anchors for Sony WF-1000XM6 V2 5/5 (units: mm; model.js scales 0.1 -> SunPods cm).
// Zero external JSON bloat, zero wf1000xm6_case_tray.glb dependency.

export const WF6_SPECS = {
  bud_dims_mm: {
    nozzle: {
      collar_outer_radius_mm: 3.45,
      collar_inner_radius_mm: 2.95,
      collar_length_mm: 1.8,
      bore_recess_depth_mm: 3.8,
    },
    ear_tip_foam_sizes_mm: {
      M_default: {
        outer_base_radius_mm: 3.95,
        outer_mid_radius_mm: 4.25,
        outer_tip_radius_mm: 3.15,
        length_mm: 7.4,
        bore_opening_radius_mm: 1.68,
        skirt_tuck_mm: 1.6,
      },
    },
    hardware_overlays_mm: {
      tactile_dot_L_only: { radius: 0.42, protrusion: 0.28 },
    },
  },
  case_dims_mm: {
    width_x: 61.6,
    height_y: 41.1,
    depth_z: 26.5,
    half_width_A: 30.8,
    half_depth_B: 13.25,
    wall_thickness: 2.05,
    corner_radii_mm: {
      bottom_edge_fillet: 1.35,
      top_edge_fillet: 1.35,
      parting_lip_chamfer: 0.28,
      inner_deck_bevel: 0.3,
    },
    stadium_crown_profile: { top_crown_rise_mm: 0.15 },
    lid_split_plane_y: 25.42,
    base_height_y: 25.3,
    seam_gap_mm: 0.25,
    lid_start_y: 25.55,
    inner_deck_y: 24.25,
    lid_ceiling_y: 39.7,
    top_wordmark: {
      center: [0.0, 41.1, 0.0],
      width_mm: 17.5,
      height_mm: 3.4,
    },
    hinge_geometry: {
      pivot_pos_mm: [0.0, 25.42, -11.9],
      barrel_width_x: 12.6,
      barrel_radius: 2.15,
      rear_notch_width_x: 13.6,
      rear_notch_depth_z: 2.4,
      rear_notch_base_drop_y: 1.6,
      rear_notch_lid_rise_y: 1.6,
      open_angle_deg_default: 98.0,
      open_angle_deg_max: 102.0,
    },
    usb_c_recess: {
      center_mm: [0.0, 10.6, -13.25],
      outer_width_x: 9.1,
      outer_height_y: 3.3,
      corner_radius: 1.65,
      recess_depth_z: 3.6,
      bezel_wall_thickness: 0.28,
      tongue_dims_xyz_mm: [6.6, 0.65, 2.8],
    },
    pairing_button_ring: {
      center_mm: [-11.2, 10.6, -13.25],
      cap_radius_mm: 2.25,
      ring_outer_radius_mm: 2.52,
      ring_recess_depth_mm: 0.22,
    },
    front_led: {
      center_mm: [0.0, 22.0, 13.25],
      width_mm: 1.15,
      height_mm: 1.15,
    },
    thumb_notch: { width_mm: 11.4 },
    inner_lid_liner: {
      wall_thickness: 1.95,
      dome_left_center_mm: [-13.8, 26.2, 0.0],
      dome_radii_xyz_mm: [12.5, 11.2, 8.8],
    },
    cradle_cavities: {
      left: {
        center_mm: [-13.8, 19.8, 0.0],
        well_radii_xyz_mm: [10.6, 8.6, 7.9],
        tip_alcove_center_mm: [-21.5, 16.5, 0.8],
        tip_alcove_radii_xyz_mm: [6.5, 7.5, 6.2],
        pogo_pins_mm: [[-7.2, 16.6, -1.75], [-7.2, 16.6, 1.55]],
      },
      right: {
        center_mm: [13.8, 19.8, 0.0],
        well_radii_xyz_mm: [10.6, 8.6, 7.9],
        tip_alcove_center_mm: [21.5, 16.5, 0.8],
        tip_alcove_radii_xyz_mm: [6.5, 7.5, 6.2],
        pogo_pins_mm: [[7.2, 16.6, -1.75], [7.2, 16.6, 1.55]],
      },
    },
  },
};

export const WF6_ANCHORS = {
  handedness: 'R',
  anchors: {
    nozzle_collar: {
      pos_mm: [1.8002, -4.794, -4.1101],
      normal: [0.46907, -0.15517, -0.86942],
      axis: [0.46907, -0.15517, -0.86942],
      collar_outer_radius_mm: 3.45,
      collar_inner_radius_mm: 2.95,
    },
    mic_outer_main: {
      pos_mm: [-1.281, 8.2955, 10.8362],
      normal: [-0.00869, 0.58236, 0.81288],
      rx_mm: 2.02,
      ry_mm: 1.88,
      bezel_width_mm: 0.22,
    },
    mic_outer_secondary: {
      pos_mm: [-0.9755, -6.7942, 11.2487],
      normal: [-0.00209, -0.54811, 0.8364],
      rx_mm: 1.98,
      ry_mm: 1.82,
      bezel_width_mm: 0.22,
    },
    chin_vent: {
      pos_mm: [-0.6434, -9.0948, 8.3994],
      normal: [0.05605, -0.93196, 0.35819],
      width_mm: 3.4,
      height_mm: 1.15,
    },
    side_vent: {
      pos_mm: [2.795, -8.5909, 4.8961],
      normal: [0.55371, -0.81351, 0.1778],
      tangent: [0.82668, 0.56267, 0.0],
      width_mm: 4.8,
      height_mm: 1.55,
    },
    rear_pinhole: {
      pos_mm: [-0.567, 2.3235, -3.7494],
      normal: [0.05934, 0.3672, -0.92825],
      radius_mm: 0.22,
    },
    wear_sensor: {
      pos_mm: [-5.256, 0.7902, -2.8304],
      normal: [-0.54107, 0.17771, -0.82199],
      radius_mm: 0.92,
      collar_outer_radius_mm: 1.04,
    },
    wear_sensor_secondary: {
      pos_mm: [-5.1636, -3.7963, -3.1746],
      normal: [-0.58908, -0.04037, -0.80706],
      radius_mm: 0.8,
      collar_outer_radius_mm: 0.92,
    },
    pogo_pins: {
      pin_radius_mm: 0.72,
      well_outer_radius_mm: 0.96,
      recess_depth_mm: 0.2,
      pins: [
        { pos_mm: [0.5265, 6.4128, -1.6667], normal: [0.18069, 0.53892, -0.82275] },
        { pos_mm: [-3.9356, 4.2612, -2.4425], normal: [-0.31026, 0.38842, -0.86768] },
      ],
    },
    badge_r: {
      pos_mm: [-1.7501, 3.6506, -3.2114],
      normal: [-0.07803, 0.37754, -0.9227],
      outer_radius_mm: 1.15,
    },
    sony_logo_patch: {
      pos_mm: [6.1748, 0.6, 7.2866],
      normal: [0.97894, 0.01095, 0.20386],
      width_mm: 6.5,
      height_mm: 1.28,
    },
    tactile_dot_L_only_ref: {
      pos_mm: [6.1162, 4.3234, 5.3813],
      normal: [0.98813, 0.14725, -0.04368],
      radius_mm: 0.42,
      protrusion_mm: 0.28,
    },
  },
};

// SunPods cm-scale hero framing & continuous pack/unpack parameters
export const WF6_CASE = {
  A: 3.08,
  B: 1.325,
  H: 4.11,
  yP: 2.542,
  lidOpenDeg: 98,
  budSeat: { drop: 0.86, scale: 1.0 },
};

export const WF6_HERO = {
  posL: [-1.76, 0.12, -0.14],
  rotL: [0.06, 0.56, 0.08],
  posR: [1.76, -0.10, 0.14],
  rotR: [0.04, -0.82, -0.06],
  scale: 1.02,
  dy: 0.04,
  caseDy: -0.06,
  caseScale: 0.96,
};

export const WF6_LIGHTING = {
  black: { exposure: 1.04, keyIntensity: 1.85, fillIntensity: 0.95, rearFill: 0.95, lowBounce: 0.85, rimIntensity: 1.50, envIntensity: 0.55 },
  silver: { exposure: 0.97, keyIntensity: 1.95, fillIntensity: 0.85, rearFill: 0.70, lowBounce: 0.65, rimIntensity: 1.85, envIntensity: 0.78 },
};
