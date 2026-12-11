// Geometry & finish calibration for Sony WF-1000XM6 (units: cm, 1 unit = 10 mm).
// Case dimensions match Sony's official 61.6 x 41.1 x 26.5 mm upright monolith.

export const BH = 2.25;

export const WF6_FINISHES = {
  black: {
    shellLin: [0.017, 0.018, 0.021],
    tipLin: [0.012, 0.012, 0.015],
    caseLin: [0.017, 0.019, 0.023],
    caseDeckLin: [0.013, 0.014, 0.017],
    caseWellLin: [0.011, 0.012, 0.014],
    caseLidInnerLin: [0.016, 0.017, 0.020],
    seamLin: [0.004, 0.004, 0.005],
    grilleWeb: [0.115, 0.118, 0.128],
    grilleHole: [0.003, 0.003, 0.004],
    grilleRim: 0x2c2f36,
    logoHex: '#bfa268',
    logoEmissive: 0x524222,
    logoEmissiveIntensity: 0.24,
    seamDark: 0.22,
    gold: 0xc2953b,
    hingeMetal: 0x26282e,
    sensor: 0x050507,
    portRim: 0x09090c,
    usbcMetal: 0x565a64,
    usbcTongue: 0x3d414a,
    ledHex: 0x24262b,
    seamHex: 0x050507,
    btnRingHex: 0x0a0b0f,
    chinHex: 0x060608,
    pinholeHex: 0x16171a,
    capHex: 0x242529,
  },
  silver: {
    shellLin: [0.58, 0.574, 0.548],
    tipLin: [0.54, 0.534, 0.510],
    caseLin: [0.60, 0.594, 0.568],
    caseDeckLin: [0.50, 0.494, 0.472],
    caseWellLin: [0.42, 0.415, 0.395],
    caseLidInnerLin: [0.52, 0.514, 0.492],
    seamLin: [0.28, 0.275, 0.262],
    grilleWeb: [0.72, 0.715, 0.690],
    grilleHole: [0.09, 0.09, 0.095],
    grilleRim: 0xa4a29b,
    logoHex: '#c6c3bc',
    logoEmissive: 0x000000,
    logoEmissiveIntensity: 0.0,
    seamDark: 0.68,
    gold: 0xc2953b,
    hingeMetal: 0xc4c3bd,
    sensor: 0x050507,
    portRim: 0x45433f,
    usbcMetal: 0x7a7872,
    usbcTongue: 0x3e3d3a,
    ledHex: 0xcac8c3,
    seamHex: 0x5e5c56,
    btnRingHex: 0x52504a,
    chinHex: 0x2c2b28,
    pinholeHex: 0x504e48,
    capHex: 0x999790,
  },
};

export const WF6_BUD = {
  // Pass 16 H3D bud geometry lives in meters internally and scales x100 to SunPods cm
  cmScale: 100,
};

// Official Sony WF-1000XM6 upright flat-top/bottom monolith charging case (cm = mm / 10)
export const WF6_CASE = {
  A: 3.08,
  B: 1.325,
  H: 4.11,
  yP: 2.66,
  gap: 0.016,
  bevel: 0.062,
  wall: 0.17,
  hingeBot: 2.46,
  hingeHalfW: 0.88,
  hingeRamp: 0.022,
  lidOpenDeg: 104,
  trayShiftY: -0.22,

  // Seated buds cradled proudly matching Sony Ref Open Case while clearing closed lid
  budSeat: {
    pos: [1.44, 2.54, 0.04],
    yaw: -0.10,
    roll: -Math.PI * 0.48,
    pitch: -1.32,
    drop: 0.86,
    scale: 0.96,
  },

  hinge: { w: 1.72, h: 0.34, r: 0.185 },
  button: { x: -0.90, y: 1.32, r: 0.16 },
  led: { y: 2.34, r: 0.018 },
  usb: { w: 0.72, h: 0.20, y: 1.32 },
  logo: { w: 1.84, h: 0.43 },
};

export const WF6_HERO = {
  // Buds hero resting pose matching Sony WF-1000XM6 hero gallery (clear air gap across 360 spin)
  posL: [-1.74, 0.18, -0.18],
  rotL: [0.10, -0.56, 0.15],
  posR: [1.74, -0.16, 0.18],
  rotR: [0.05, 1.16, -0.08],
  scale: 1.02,
  dy: 0.06,
  caseDy: -0.08,
  caseScale: 0.96,
};
