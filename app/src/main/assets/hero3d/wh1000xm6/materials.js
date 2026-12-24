import * as THREE from '../lib/three.module.min.js';
import {
  createAcousticScrimCleanTexture,
  createBrushedMetalTextures,
  createContactAoRingTexture,
  createEarpadLeatheretteTextures,
  createHeadbandBadgeTexture,
  createLeatheretteGrainTextures,
  createMicGrilleTextures,
  createRimLabelTexture,
  createSoftTouchResinTextures,
  createSonyWordmarkTexture,
  createStadiumAoTexture,
  createUsbCTonguePinTextures,
} from "./textures.js";

/**
 * Calibrated V2 5/5 PBR finish presets for Sony WH-1000XM6.
 * Includes all 4 SunDesign.kt colorways: black, silver, blue, pink (Smoky Pink matching wh5 V2!).
 */
export const COLORWAY_PRESETS = {
  black: {
    id: "black",
    envIntensity: 1.05,
    shellHex: 0x202225,
    shellLin: [0.014, 0.015, 0.017],
    touchFaceHex: 0x232528,
    touchFaceLin: [0.016, 0.017, 0.019],
    leatherHex: 0x1d1f21,
    leatherLin: [0.012, 0.013, 0.015],
    leatherSheenHex: "#141619",
    sliderHex: 0x202225,
    sliderLin: [0.015, 0.016, 0.018],
    hingeCutHex: 0x9c8258,
    hingeCutLin: [0.40, 0.30, 0.15],
    hingeCutMetalness: 0.86,
    hingeCutRoughness: 0.26,
    hingeAniso: 0.40,
    sliderNormalScale: 0.0,
    metalTrimHex: 0x8a7458,
    metalTrimLin: [0.32, 0.24, 0.13],
    brandingAccentHex: "#cdb27d",
    brandingAccentLin: [0.62, 0.47, 0.20],
    brandingEmissiveHex: 0x2e2310,
    brandingEmissiveIntensity: 0.0,
    wordmarkMetal: 0.92,
    wordmarkRough: 0.24,
    wordmarkEnv: 1.05,
    rimLabelHex: "#dde2ea",
    micGrilleHex: 0x9c8660,
    micPlateLin: [0.36, 0.27, 0.14],
    micBezelLin: [0.34, 0.26, 0.13],
    micMetalness: 0.34,
    micRoughness: 0.80,
    micSpec: 0.24,
    micEnv: 1.05,
    scrimTintHex: 0x1a1c1f,
    scrimLin: [0.010, 0.011, 0.012],
    buttonHex: 0x202226,
    buttonLin: [0.015, 0.016, 0.018],
    seamHex: 0x16181b,
    seamLin: [0.010, 0.010, 0.012],
    touchSeamLin: [0.016, 0.017, 0.019],
    padSeamLin: [0.012, 0.013, 0.015],
    scarfGrooveLin: [0.009, 0.009, 0.010],
    yokeSlotCavityLin: [0.008, 0.008, 0.009],
    sliderSocketLin: [0.012, 0.013, 0.015],
    portAoMoatLin: [0.008, 0.008, 0.009],
    portAoOpacity: 0.38,
    usbBezelLin: [0.28, 0.28, 0.29],
    usbInnerLipLin: [0.012, 0.013, 0.015],
    irBezelLin: [0.010, 0.011, 0.013],
    caseFabricBaseRgb: [30, 32, 36],
    caseFabricWarpRgb: [38, 40, 45],
    caseFabricWeftRgb: [22, 24, 27],
    caseFabricFleckRgb: [40, 42, 47],
    caseFabricSheen: 0.0,
    caseFabricSheenRoughness: 0.72,
    caseFabricSheenHex: "#141518",
    caseFabricNormalScale: 0.30,
    caseFeltBaseRgb: [32, 34, 38],
    caseFeltFiberRgb: [42, 44, 49],
    caseFeltDarkRgb: [22, 24, 27],
    caseFeltSheen: 0.0,
    caseFeltSheenRoughness: 0.92,
    caseFeltSheenHex: "#16171a",
    caseFeltNormalScale: 0.24,
    caseLipLin: [0.010, 0.011, 0.012],
    caseStrapRgb: [28, 30, 34],
    caseStrapRibRgb: [36, 38, 43],
    caseStrapDebossRgb: [18, 20, 23],
    caseStrapSheenHex: "#141518",
    caseClaspSlotLin: [0.006, 0.006, 0.007],
    caseClaspTrimLin: [0.020, 0.021, 0.024],
    casePocketBaseRgb: [28, 30, 34],
    casePocketRibRgb: [40, 43, 48],
    caseCableLin: [0.010, 0.010, 0.012],
  },
  silver: {
    id: "silver",
    envIntensity: 0.78,
    shellHex: 0xcecbc4,
    shellLin: [0.548, 0.538, 0.520],
    touchFaceHex: 0xcbc8c1,
    touchFaceLin: [0.518, 0.506, 0.486],
    leatherHex: 0xc7c4bd,
    leatherLin: [0.505, 0.493, 0.472],
    leatherSheenHex: "#8a877f",
    sliderHex: 0xc8c5be,
    sliderLin: [0.512, 0.500, 0.479],
    hingeCutHex: 0xc6c3bb,
    hingeCutLin: [0.61, 0.592, 0.562],
    hingeCutMetalness: 0.88,
    hingeCutRoughness: 0.22,
    hingeAniso: 0.72,
    sliderNormalScale: 0.06,
    metalTrimHex: 0xa9a69e,
    metalTrimLin: [0.40, 0.388, 0.368],
    brandingAccentHex: "#999893",
    brandingAccentLin: [0.34, 0.33, 0.305],
    brandingEmissiveHex: 0x000000,
    brandingEmissiveIntensity: 0.0,
    wordmarkMetal: 0.94,
    wordmarkRough: 0.22,
    wordmarkEnv: 1.0,
    rimLabelHex: "#44403a",
    micGrilleHex: 0x9c9992,
    micPlateLin: [0.46, 0.45, 0.43],
    micBezelLin: [0.24, 0.232, 0.218],
    micMetalness: 0.32,
    micRoughness: 0.78,
    micSpec: 0.24,
    micEnv: 0.38,
    scrimTintHex: 0x52504b,
    scrimLin: [0.13, 0.125, 0.118],
    buttonHex: 0xc6c3bc,
    buttonLin: [0.498, 0.486, 0.466],
    seamHex: 0x9c9992,
    seamLin: [0.315, 0.305, 0.288],
    touchSeamLin: [0.34, 0.33, 0.312],
    padSeamLin: [0.24, 0.23, 0.215],
    scarfGrooveLin: [0.16, 0.153, 0.142],
    yokeSlotCavityLin: [0.13, 0.125, 0.118],
    sliderSocketLin: [0.22, 0.212, 0.200],
    portAoMoatLin: [0.18, 0.172, 0.160],
    portAoOpacity: 0.14,
    usbBezelLin: [0.62, 0.605, 0.580],
    usbInnerLipLin: [0.055, 0.052, 0.048],
    irBezelLin: [0.048, 0.046, 0.043],
    caseFabricBaseRgb: [167, 164, 159],
    caseFabricWarpRgb: [184, 181, 176],
    caseFabricWeftRgb: [148, 145, 140],
    caseFabricFleckRgb: [128, 125, 121],
    caseFabricSheen: 0.08,
    caseFabricSheenRoughness: 0.72,
    caseFabricSheenHex: "#5a5854",
    caseFabricNormalScale: 0.30,
    caseFeltBaseRgb: [122, 123, 125],
    caseFeltFiberRgb: [146, 147, 150],
    caseFeltDarkRgb: [96, 97, 100],
    caseFeltSheen: 0.08,
    caseFeltSheenRoughness: 0.92,
    caseFeltSheenHex: "#3c3d3f",
    caseFeltNormalScale: 0.24,
    caseLipLin: [0.215, 0.210, 0.202],
    caseStrapRgb: [166, 164, 160],
    caseStrapRibRgb: [176, 174, 170],
    caseStrapDebossRgb: [130, 128, 124],
    caseStrapSheenHex: "#4a4845",
    caseClaspSlotLin: [0.026, 0.026, 0.029],
    caseClaspTrimLin: [0.22, 0.216, 0.208],
    casePocketBaseRgb: [108, 109, 112],
    casePocketRibRgb: [144, 145, 148],
    caseCableLin: [0.020, 0.020, 0.022],
  },
  blue: {
    id: "blue",
    envIntensity: 0.82,
    shellHex: 0x32404f,
    shellLin: [0.044, 0.062, 0.082],
    touchFaceHex: 0x3a4858,
    touchFaceLin: [0.056, 0.077, 0.102],
    leatherHex: 0x2c3947,
    leatherLin: [0.036, 0.051, 0.068],
    leatherSheenHex: "#1e2834",
    sliderHex: 0x334150,
    sliderLin: [0.047, 0.066, 0.088],
    hingeCutHex: 0x5c6e82,
    hingeCutLin: [0.125, 0.165, 0.220],
    hingeCutMetalness: 0.80,
    hingeCutRoughness: 0.26,
    hingeAniso: 0.58,
    sliderNormalScale: 0.06,
    metalTrimHex: 0x44566b,
    metalTrimLin: [0.068, 0.098, 0.140],
    brandingAccentHex: "#c2ac7c",
    brandingAccentLin: [0.55, 0.41, 0.17],
    brandingEmissiveHex: 0x2a2110,
    brandingEmissiveIntensity: 0.03,
    wordmarkMetal: 0.94,
    wordmarkRough: 0.22,
    wordmarkEnv: 0.95,
    rimLabelHex: "#d4e0ef",
    micGrilleHex: 0x445569,
    micPlateLin: [0.064, 0.084, 0.118],
    micBezelLin: [0.012, 0.018, 0.028],
    micMetalness: 0.24,
    micRoughness: 0.84,
    micSpec: 0.20,
    micEnv: 0.26,
    scrimTintHex: 0x202a36,
    scrimLin: [0.018, 0.028, 0.045],
    buttonHex: 0x354454,
    buttonLin: [0.049, 0.069, 0.094],
    seamHex: 0x161f2a,
    seamLin: [0.009, 0.014, 0.022],
    touchSeamLin: [0.015, 0.024, 0.042],
    padSeamLin: [0.010, 0.015, 0.026],
    scarfGrooveLin: [0.005, 0.008, 0.015],
    yokeSlotCavityLin: [0.004, 0.007, 0.013],
    sliderSocketLin: [0.010, 0.016, 0.028],
    portAoMoatLin: [0.004, 0.007, 0.014],
    portAoOpacity: 0.34,
    usbBezelLin: [0.25, 0.27, 0.30],
    usbInnerLipLin: [0.008, 0.013, 0.022],
    irBezelLin: [0.008, 0.011, 0.018],
    caseFabricBaseRgb: [38, 45, 53],
    caseFabricWarpRgb: [49, 58, 68],
    caseFabricWeftRgb: [29, 34, 41],
    caseFabricFleckRgb: [61, 70, 81],
    caseFabricSheen: 0.08,
    caseFabricSheenRoughness: 0.72,
    caseFabricSheenHex: "#141a21",
    caseFabricNormalScale: 0.30,
    caseFeltBaseRgb: [42, 53, 66],
    caseFeltFiberRgb: [62, 77, 94],
    caseFeltDarkRgb: [28, 36, 46],
    caseFeltSheen: 0.08,
    caseFeltSheenRoughness: 0.92,
    caseFeltSheenHex: "#161d24",
    caseFeltNormalScale: 0.24,
    caseLipLin: [0.010, 0.015, 0.023],
    caseStrapRgb: [36, 44, 54],
    caseStrapRibRgb: [44, 53, 64],
    caseStrapDebossRgb: [22, 27, 35],
    caseStrapSheenHex: "#141a21",
    caseClaspSlotLin: [0.003, 0.005, 0.009],
    caseClaspTrimLin: [0.024, 0.034, 0.049],
    casePocketBaseRgb: [36, 47, 59],
    casePocketRibRgb: [59, 75, 92],
    caseCableLin: [0.016, 0.019, 0.024],
  },
  // Authentic V2 Smoky Pink palette matching wh5 V2 calibration
  pink: {
    id: "pink",
    envIntensity: 0.80,
    shellHex: 0xbaa8a7,
    shellLin: [0.355, 0.285, 0.282],
    touchFaceHex: 0xb6a4a3,
    touchFaceLin: [0.340, 0.272, 0.269],
    leatherHex: 0xad9b9b,
    leatherLin: [0.312, 0.246, 0.248],
    leatherSheenHex: "#776a69",
    sliderHex: 0xc0aeac,
    sliderLin: [0.390, 0.320, 0.316],
    hingeCutHex: 0xbca092,
    hingeCutLin: [0.48, 0.36, 0.31],
    hingeCutMetalness: 0.84,
    hingeCutRoughness: 0.25,
    hingeAniso: 0.62,
    sliderNormalScale: 0.06,
    metalTrimHex: 0x94807e,
    metalTrimLin: [0.24, 0.185, 0.18],
    brandingAccentHex: "#c79f78",
    brandingAccentLin: [0.57, 0.36, 0.21],
    brandingEmissiveHex: 0x000000,
    brandingEmissiveIntensity: 0.0,
    wordmarkMetal: 0.90,
    wordmarkRough: 0.24,
    wordmarkEnv: 0.95,
    rimLabelHex: "#483a39",
    micGrilleHex: 0xa08885,
    micPlateLin: [0.36, 0.295, 0.292],
    micBezelLin: [0.16, 0.125, 0.124],
    micMetalness: 0.30,
    micRoughness: 0.80,
    micSpec: 0.22,
    micEnv: 0.34,
    scrimTintHex: 0x4b3f3f,
    scrimLin: [0.145, 0.114, 0.114],
    buttonHex: 0xb6a3a2,
    buttonLin: [0.365, 0.295, 0.292],
    seamHex: 0x6c5b5a,
    seamLin: [0.135, 0.095, 0.092],
    touchSeamLin: [0.20, 0.155, 0.152],
    padSeamLin: [0.14, 0.105, 0.104],
    scarfGrooveLin: [0.10, 0.075, 0.074],
    yokeSlotCavityLin: [0.085, 0.064, 0.063],
    sliderSocketLin: [0.14, 0.108, 0.106],
    portAoMoatLin: [0.11, 0.085, 0.084],
    portAoOpacity: 0.18,
    usbBezelLin: [0.56, 0.48, 0.46],
    usbInnerLipLin: [0.045, 0.036, 0.035],
    irBezelLin: [0.042, 0.036, 0.036],
    caseFabricBaseRgb: [148, 132, 133],
    caseFabricWarpRgb: [168, 151, 152],
    caseFabricWeftRgb: [126, 111, 112],
    caseFabricFleckRgb: [110, 96, 97],
    caseFabricSheen: 0.08,
    caseFabricSheenRoughness: 0.72,
    caseFabricSheenHex: "#4e4445",
    caseFabricNormalScale: 0.30,
    caseFeltBaseRgb: [128, 113, 114],
    caseFeltFiberRgb: [148, 133, 134],
    caseFeltDarkRgb: [102, 89, 90],
    caseFeltSheen: 0.08,
    caseFeltSheenRoughness: 0.92,
    caseFeltSheenHex: "#403738",
    caseFeltNormalScale: 0.24,
    caseLipLin: [0.11, 0.088, 0.088],
    caseStrapRgb: [144, 128, 129],
    caseStrapRibRgb: [156, 140, 141],
    caseStrapDebossRgb: [104, 90, 91],
    caseStrapSheenHex: "#4e4445",
    caseClaspSlotLin: [0.022, 0.017, 0.018],
    caseClaspTrimLin: [0.14, 0.11, 0.11],
    casePocketBaseRgb: [118, 104, 105],
    casePocketRibRgb: [148, 132, 133],
    caseCableLin: [0.020, 0.018, 0.019],
  },
};

export function resolveColorwayKey(colorwayName) {
  if (!colorwayName) return "black";
  const k = String(colorwayName).trim().toLowerCase().replace(/[\s_-]+/g, "");
  if (k === "midnightblue" || k === "blue" || k === "navy") return "blue";
  if (k === "smokypink" || k === "pink" || k === "dustypink" || k === "rose") return "pink";
  if (k === "platinumsilver" || k === "silver" || k === "greige") return "silver";
  if (k === "matteblack" || k === "black" || k === "charcoal") return "black";
  return k in COLORWAY_PRESETS ? k : "black";
}

function setLin(color, rgb) {
  if (color && rgb) color.setRGB(rgb[0], rgb[1], rgb[2], THREE.LinearSRGBColorSpace);
}

export function createHeadphoneMaterials(initialColorway = "black", options = {}) {
  const resolvedInitial = resolveColorwayKey(initialColorway);
  const pal = COLORWAY_PRESETS[resolvedInitial] || COLORWAY_PRESETS.black;
  const decorate = typeof options.decorateMaterial === "function" ? options.decorateMaterial : (m) => m;

  // Single 512px-capped texture bundle (zero duplicates!)
  const shellVdiTex = createSoftTouchResinTextures(8);
  const touchVdiTex = shellVdiTex;
  const headbandTex = createLeatheretteGrainTextures(8);
  const earpadTex = createEarpadLeatheretteTextures(8);
  const micTex = createMicGrilleTextures(8);
  const sliderBrush = createBrushedMetalTextures(4, true);
  const collarBrush = createBrushedMetalTextures(4, false);
  const scrimPack = createAcousticScrimCleanTexture(4);
  const usbPinTex = createUsbCTonguePinTextures(4);

  const leftWordmarkTex = createSonyWordmarkTexture("#ffffff", -1);
  const rightWordmarkTex = createSonyWordmarkTexture("#ffffff", 1);
  const powerLabelTex = createRimLabelTexture("power", "#ffffff");
  const ncAmbLabelTex = createRimLabelTexture("ncamb", "#ffffff");
  const leftBadgeTex = createHeadbandBadgeTexture("L", "#8c9096", "#18191c");
  const rightBadgeTex = createHeadbandBadgeTexture("R", "#c8463e", "#f5f0ec");
  const portAoCircleTex = createContactAoRingTexture(0.62, 4);
  const portAoStadiumNcTex = createStadiumAoTexture(0.098, 0.032, 0.084, 0.019, 4);
  const portAoStadiumUsbTex = createStadiumAoTexture(0.068, 0.034, 0.052, 0.021, 4);

  const matteShellMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_MatteShellVDI27",
    color: 0xffffff,
    roughness: 1.0,
    metalness: 0.0,
    ior: 1.5,
    specularIntensity: 0.52,
    clearcoat: 0.0,
    sheen: 0,
    sheenRoughness: 0.65,
    normalMap: shellVdiTex.normalMap,
    normalScale: new THREE.Vector2(0.04, 0.04),
    roughnessMap: shellVdiTex.roughnessMap,
    envMapIntensity: pal.envIntensity,
  }));

  const touchFaceMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_TouchFaceVDI27",
    color: 0xffffff,
    roughness: 1.0,
    metalness: 0.0,
    ior: 1.5,
    specularIntensity: 0.54,
    clearcoat: 0.0,
    sheen: 0,
    sheenRoughness: 0.65,
    normalMap: touchVdiTex.normalMap,
    normalScale: new THREE.Vector2(0.04, 0.04),
    roughnessMap: touchVdiTex.roughnessMap,
    envMapIntensity: pal.envIntensity,
  }));

  const headbandLeatheretteMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_HeadbandSoftFitLeatherette",
    color: 0xffffff,
    roughness: 1.0,
    metalness: 0.0,
    ior: 1.47,
    specularIntensity: 0.5,
    clearcoat: 0.0,
    normalMap: headbandTex.normalMap,
    normalScale: new THREE.Vector2(0.10, 0.10),
    roughnessMap: headbandTex.roughnessTexture,
    sheen: 0,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(pal.leatherSheenHex),
    envMapIntensity: pal.envIntensity,
  }));

  const earpadLeatheretteMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_EarpadSoftFitLeatherette",
    color: 0xffffff,
    roughness: 1.0,
    metalness: 0.0,
    ior: 1.47,
    specularIntensity: 0.5,
    clearcoat: 0.0,
    normalMap: earpadTex.normalMap,
    normalScale: new THREE.Vector2(0.11, 0.11),
    roughnessMap: earpadTex.roughnessMap,
    aoMap: earpadTex.aoMap,
    aoMapIntensity: 0.80,
    sheen: 0,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(pal.leatherSheenHex),
    envMapIntensity: pal.envIntensity,
  }));

  const sliderBrushedMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_SliderVerticalBrushed",
    color: 0xffffff,
    roughness: 1.0,
    metalness: 0.22,
    specularIntensity: 0.46,
    clearcoat: 0.0,
    normalMap: sliderBrush.normalMap,
    normalScale: new THREE.Vector2(0.10, 0.10),
    roughnessMap: sliderBrush.roughnessMap,
    envMapIntensity: pal.envIntensity,
  }));

  const scarfCollarBrushedMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_ScarfCollarBrushed",
    color: 0xffffff,
    metalness: pal.hingeCutMetalness,
    roughness: 1.0,
    normalMap: collarBrush.normalMap,
    normalScale: new THREE.Vector2(0.20, 0.20),
    roughnessMap: collarBrush.roughnessMap,
    anisotropy: pal.hingeAniso,
    specularIntensity: 0.85,
    envMapIntensity: pal.envIntensity * 1.0,
  }));

  const satinMetalMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_SatinMetal",
    color: 0xffffff,
    metalness: 0.94,
    roughness: 1.0,
    normalMap: collarBrush.normalMap,
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughnessMap: collarBrush.roughnessMap,
    envMapIntensity: pal.envIntensity * 1.0,
  }));

  const micSlotPlateMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_MicSlotPlate",
    color: 0xffffff,
    map: micTex.map,
    normalMap: micTex.normalMap,
    normalScale: new THREE.Vector2(0.50, 0.50),
    roughnessMap: micTex.roughnessMap,
    roughness: pal.micRoughness,
    metalness: pal.micMetalness,
    specularIntensity: pal.micSpec,
    clearcoat: 0.0,
    envMapIntensity: pal.micEnv,
  }));

  const micBezelMaterial = decorate(new THREE.MeshStandardMaterial({
    name: "WH6_MicSlotBezel",
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.18,
  }));

  const buttonMaterial = decorate(new THREE.MeshStandardMaterial({
    name: "WH6_Button",
    color: 0xffffff,
    metalness: 0.05,
    roughness: 0.56,
    envMapIntensity: pal.envIntensity,
  }));

  const buttonCapMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_ButtonCapSkirtAO",
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.56,
    metalness: 0.05,
    specularIntensity: 0.14,
    clearcoat: 0.0,
    envMapIntensity: pal.envIntensity * 0.75,
  }));

  const recessedCavityMaterial = decorate(new THREE.MeshStandardMaterial({
    name: "WH6_RecessedCavity",
    color: 0x090a0d,
    metalness: 0.05,
    roughness: 0.92,
  }));

  const seamMaterial = decorate(new THREE.MeshStandardMaterial({
    name: "WH6_Seam",
    color: 0xffffff,
    metalness: 0.04,
    roughness: 0.84,
  }));

  const touchSeamMaterial = decorate(new THREE.MeshStandardMaterial({
    name: "WH6_TouchPanelHairline",
    color: 0xffffff,
    roughness: 0.90,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));

  const padSeamMaterial = decorate(new THREE.MeshStandardMaterial({
    name: "WH6_PadSeamHairline",
    color: 0xffffff,
    roughness: 0.90,
    metalness: 0.03,
  }));

  const scarfGrooveMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_ScarfGrooveHairline",
    color: 0xffffff,
    roughness: 0.94,
    metalness: 0.02,
    specularIntensity: 0.06,
    envMapIntensity: 0.16,
  }));

  const yokeSlotCavityMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_YokeSlotCavity",
    color: 0xffffff,
    roughness: 0.94,
    metalness: 0.02,
    specularIntensity: 0.05,
    envMapIntensity: 0.14,
  }));

  const yokeSlotLipMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_YokeSlotChamferLip",
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.62,
    metalness: 0.08,
    ior: 1.48,
    specularIntensity: 0.14,
    clearcoat: 0.0,
    envMapIntensity: 0.45,
  }));

  const cuffCollarMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_CuffCollarAO",
    color: 0xffffff,
    vertexColors: true,
    roughness: 1.0,
    metalness: 0.0,
    ior: 1.48,
    specularIntensity: 0.10,
    clearcoat: 0.0,
    sheen: 0,
    sheenRoughness: 0.90,
    normalMap: shellVdiTex.normalMap,
    normalScale: new THREE.Vector2(0.04, 0.04),
    roughnessMap: shellVdiTex.roughnessMap,
    envMapIntensity: pal.envIntensity,
  }));

  const sliderSocketAoMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_SliderSocketAO",
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
    specularIntensity: 0.06,
    envMapIntensity: 0.18,
  }));

  const portAoMoatMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_PortAoMoat",
    color: 0xffffff,
    roughness: 0.94,
    metalness: 0.02,
    specularIntensity: 0.04,
    envMapIntensity: 0.12,
  }));

  const usbMetalLinerMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_UsbMetalLiner",
    color: 0xffffff,
    metalness: 0.94,
    roughness: 1.0,
    normalMap: collarBrush.normalMap,
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughnessMap: collarBrush.roughnessMap,
    envMapIntensity: pal.envIntensity,
  }));

  const usbInnerLipMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_UsbInnerChamferLip",
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.28,
    specularIntensity: 0.14,
    envMapIntensity: 0.22,
  }));

  const usbTongueMaterial = decorate(new THREE.MeshStandardMaterial({
    name: "WH6_UsbTongue",
    color: 0x1a1b1f,
    roughness: 0.74,
    metalness: 0.04,
    envMapIntensity: 0.32,
  }));

  const usbTongueBroadPinMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_UsbTonguePinsBroad",
    color: 0xffffff,
    map: usbPinTex.broadMap,
    roughness: 0.32,
    metalness: 0.22,
    specularIntensity: 0.55,
    envMapIntensity: 1.55,
  }));

  const usbTongueTipPinMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_UsbTonguePinsTip",
    color: 0xffffff,
    map: usbPinTex.tipMap,
    roughness: 0.30,
    metalness: 0.22,
    specularIntensity: 0.58,
    envMapIntensity: 1.60,
  }));

  const makeAoDecalMat = (name, tex) => decorate(new THREE.MeshBasicMaterial({
    name,
    color: 0x000000,
    map: tex,
    transparent: true,
    opacity: pal.portAoOpacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  const portAoDecalCircleMaterial = makeAoDecalMat("WH6_PortAoCircle", portAoCircleTex);
  const portAoDecalStadiumMaterial = makeAoDecalMat("WH6_PortAoStadiumNC", portAoStadiumNcTex);
  const portAoDecalStadiumUsbMaterial = makeAoDecalMat("WH6_PortAoStadiumUSB", portAoStadiumUsbTex);

  const acousticScrimMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_AcousticScrim",
    color: 0xffffff,
    map: scrimPack.colorTexture,
    normalMap: scrimPack.normalMap,
    normalScale: new THREE.Vector2(0.16, 0.16),
    roughness: 0.94,
    metalness: 0.0,
    sheen: 0,
    sheenRoughness: 0.88,
  }));

  const irBezelMaterial = decorate(new THREE.MeshStandardMaterial({
    name: "WH6_WearIrBezel",
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.04,
    envMapIntensity: 0.28,
  }));

  const irSensorMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_WearIrSensor",
    color: new THREE.Color().setRGB(0.012, 0.014, 0.018, THREE.LinearSRGBColorSpace),
    metalness: 0.0,
    roughness: 0.10,
    ior: 1.54,
    clearcoat: 0.92,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.15,
  }));

  const makeWordmarkMaterial = (map, name) => decorate(new THREE.MeshPhysicalMaterial({
    name,
    color: 0xffffff,
    map,
    transparent: true,
    alphaTest: 0.015,
    roughness: pal.wordmarkRough,
    metalness: pal.wordmarkMetal,
    specularIntensity: 0.9,
    normalMap: collarBrush.normalMap,
    normalScale: new THREE.Vector2(0.06, 0.06),
    emissive: new THREE.Color(pal.brandingEmissiveHex),
    emissiveIntensity: pal.brandingEmissiveIntensity,
    envMapIntensity: pal.wordmarkEnv,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const leftWordmarkMaterial = makeWordmarkMaterial(leftWordmarkTex, "WH6_WordmarkL");
  const rightWordmarkMaterial = makeWordmarkMaterial(rightWordmarkTex, "WH6_WordmarkR");

  const makeBadgeMaterial = (map, name) => decorate(new THREE.MeshStandardMaterial({
    name,
    map,
    transparent: true,
    alphaTest: 0.015,
    depthWrite: false,
    roughness: 0.70,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  const leftBadgeMaterial = makeBadgeMaterial(leftBadgeTex, "WH6_BadgeL");
  const rightBadgeMaterial = makeBadgeMaterial(rightBadgeTex, "WH6_BadgeR");

  const makeRimLabelMaterial = (map, name) => decorate(new THREE.MeshBasicMaterial({
    name,
    color: new THREE.Color(pal.rimLabelHex),
    map,
    transparent: true,
    alphaTest: 0.015,
    opacity: 0.96,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const powerLabelMaterial = makeRimLabelMaterial(powerLabelTex, "WH6_PowerLabel");
  const ncAmbLabelMaterial = makeRimLabelMaterial(ncAmbLabelTex, "WH6_NcAmbLabel");

  const statusLedMaterial = decorate(new THREE.MeshStandardMaterial({
    name: "WH6_StatusLed",
    color: 0x3b82f6,
    emissive: 0x2563eb,
    emissiveIntensity: 1.4,
    roughness: 0.28,
    metalness: 0.05,
  }));

  const chargingLedMaterial = decorate(new THREE.MeshStandardMaterial({
    name: "WH6_ChargingLed",
    color: 0x7c3f14,
    emissive: 0xea580c,
    emissiveIntensity: 0.72,
    roughness: 0.32,
    metalness: 0.05,
  }));

  const ownedMaterials = [
    matteShellMaterial, touchFaceMaterial, headbandLeatheretteMaterial, earpadLeatheretteMaterial,
    sliderBrushedMaterial, scarfCollarBrushedMaterial, satinMetalMaterial, micSlotPlateMaterial,
    micBezelMaterial, buttonMaterial, buttonCapMaterial, recessedCavityMaterial, seamMaterial,
    touchSeamMaterial, padSeamMaterial, scarfGrooveMaterial, yokeSlotCavityMaterial,
    yokeSlotLipMaterial, cuffCollarMaterial, sliderSocketAoMaterial, portAoMoatMaterial,
    usbMetalLinerMaterial, usbInnerLipMaterial, usbTongueMaterial, usbTongueBroadPinMaterial,
    usbTongueTipPinMaterial, portAoDecalCircleMaterial, portAoDecalStadiumMaterial,
    portAoDecalStadiumUsbMaterial, acousticScrimMaterial, irBezelMaterial, irSensorMaterial,
    leftWordmarkMaterial, rightWordmarkMaterial, leftBadgeMaterial, rightBadgeMaterial,
    powerLabelMaterial, ncAmbLabelMaterial, statusLedMaterial, chargingLedMaterial,
  ];

  const ownedDisposables = [
    shellVdiTex, headbandTex, earpadTex, micTex, sliderBrush, collarBrush,
    scrimPack, usbPinTex, leftWordmarkTex, rightWordmarkTex, powerLabelTex, ncAmbLabelTex,
    leftBadgeTex, rightBadgeTex, portAoCircleTex, portAoStadiumNcTex, portAoStadiumUsbTex,
  ];

  function applyColorwayTarget(name) {
    const key = resolveColorwayKey(name);
    const p = COLORWAY_PRESETS[key] || COLORWAY_PRESETS.black;
    const smoothN = key === "black" ? 0.0 : 0.04;
    matteShellMaterial.normalScale.set(smoothN, smoothN);
    touchFaceMaterial.normalScale.set(smoothN, smoothN);
    cuffCollarMaterial.normalScale.set(smoothN, smoothN);
    matteShellMaterial.envMapIntensity = p.envIntensity;
    touchFaceMaterial.envMapIntensity = p.envIntensity;
    headbandLeatheretteMaterial.envMapIntensity = p.envIntensity;
    earpadLeatheretteMaterial.envMapIntensity = p.envIntensity;
    cuffCollarMaterial.envMapIntensity = p.envIntensity;
    sliderBrushedMaterial.normalScale.set(p.sliderNormalScale, p.sliderNormalScale);
    sliderBrushedMaterial.envMapIntensity = p.envIntensity;
    scarfCollarBrushedMaterial.metalness = p.hingeCutMetalness;
    scarfCollarBrushedMaterial.anisotropy = p.hingeAniso;
    scarfCollarBrushedMaterial.envMapIntensity = p.envIntensity * 1.0;
    satinMetalMaterial.envMapIntensity = p.envIntensity * 1.0;
    micSlotPlateMaterial.metalness = p.micMetalness;
    micSlotPlateMaterial.roughness = p.micRoughness;
    micSlotPlateMaterial.specularIntensity = p.micSpec;
    micSlotPlateMaterial.envMapIntensity = p.micEnv;
    buttonMaterial.envMapIntensity = p.envIntensity;
    buttonCapMaterial.envMapIntensity = p.envIntensity * 0.75;
    usbMetalLinerMaterial.envMapIntensity = p.envIntensity;
    for (const dm of [portAoDecalCircleMaterial, portAoDecalStadiumMaterial, portAoDecalStadiumUsbMaterial]) {
      dm.opacity = p.portAoOpacity;
    }
    for (const wm of [leftWordmarkMaterial, rightWordmarkMaterial]) {
      wm.metalness = p.wordmarkMetal;
      wm.roughness = p.wordmarkRough;
      wm.envMapIntensity = p.wordmarkEnv;
    }
  }

  function applyLinearColors(f) {
    const set = (c, a) => { if (a) c.setRGB(a[0], a[1], a[2]); };
    set(matteShellMaterial.color, f.shell);
    set(cuffCollarMaterial.color, f.shell);
    set(yokeSlotLipMaterial.color, f.shell);
    set(touchFaceMaterial.color, f.touchFace);
    set(sliderBrushedMaterial.color, f.slider);
    set(scarfCollarBrushedMaterial.color, f.hingeCut);
    set(headbandLeatheretteMaterial.color, f.leather);
    set(headbandLeatheretteMaterial.sheenColor, f.leatherSheen);
    set(earpadLeatheretteMaterial.color, f.leather);
    set(earpadLeatheretteMaterial.sheenColor, f.leatherSheen);
    set(satinMetalMaterial.color, f.metalTrim);
    set(micSlotPlateMaterial.color, f.micPlate);
    set(micBezelMaterial.color, f.micBezel);
    set(acousticScrimMaterial.color, f.scrimTint);
    set(buttonMaterial.color, f.button);
    set(buttonCapMaterial.color, f.button);
    set(seamMaterial.color, f.seam);
    set(touchSeamMaterial.color, f.touchSeam);
    set(padSeamMaterial.color, f.padSeam);
    set(scarfGrooveMaterial.color, f.scarfGroove);
    set(yokeSlotCavityMaterial.color, f.yokeSlotCavity);
    set(sliderSocketAoMaterial.color, f.sliderSocket);
    set(portAoMoatMaterial.color, f.portAoMoat);
    set(usbMetalLinerMaterial.color, f.usbBezel);
    set(usbInnerLipMaterial.color, f.usbInnerLip);
    set(irBezelMaterial.color, f.irBezel);
    set(leftWordmarkMaterial.color, f.brandingAccent);
    set(leftWordmarkMaterial.emissive, f.brandingEmissive);
    set(rightWordmarkMaterial.color, f.brandingAccent);
    set(rightWordmarkMaterial.emissive, f.brandingEmissive);
    set(powerLabelMaterial.color, f.rimLabel);
    set(ncAmbLabelMaterial.color, f.rimLabel);
    if (f.brandingEmissiveIntensity) {
      leftWordmarkMaterial.emissiveIntensity = f.brandingEmissiveIntensity[0];
      rightWordmarkMaterial.emissiveIntensity = f.brandingEmissiveIntensity[0];
    }
  }

  // Initialize exact linear colors synchronously
  setLin(matteShellMaterial.color, pal.shellLin);
  setLin(cuffCollarMaterial.color, pal.shellLin);
  setLin(yokeSlotLipMaterial.color, pal.shellLin);
  setLin(touchFaceMaterial.color, pal.touchFaceLin);
  setLin(sliderBrushedMaterial.color, pal.sliderLin);
  setLin(scarfCollarBrushedMaterial.color, pal.hingeCutLin);
  setLin(headbandLeatheretteMaterial.color, pal.leatherLin);
  setLin(earpadLeatheretteMaterial.color, pal.leatherLin);
  setLin(satinMetalMaterial.color, pal.metalTrimLin);
  setLin(micSlotPlateMaterial.color, pal.micPlateLin);
  setLin(micBezelMaterial.color, pal.micBezelLin);
  setLin(acousticScrimMaterial.color, pal.scrimLin);
  setLin(buttonMaterial.color, pal.buttonLin);
  setLin(buttonCapMaterial.color, pal.buttonLin);
  setLin(seamMaterial.color, pal.seamLin);
  setLin(touchSeamMaterial.color, pal.touchSeamLin);
  setLin(padSeamMaterial.color, pal.padSeamLin);
  setLin(scarfGrooveMaterial.color, pal.scarfGrooveLin);
  setLin(yokeSlotCavityMaterial.color, pal.yokeSlotCavityLin);
  setLin(sliderSocketAoMaterial.color, pal.sliderSocketLin);
  setLin(portAoMoatMaterial.color, pal.portAoMoatLin);
  setLin(usbMetalLinerMaterial.color, pal.usbBezelLin);
  setLin(usbInnerLipMaterial.color, pal.usbInnerLipLin);
  setLin(irBezelMaterial.color, pal.irBezelLin);
  setLin(leftWordmarkMaterial.color, pal.brandingAccentLin);
  setLin(rightWordmarkMaterial.color, pal.brandingAccentLin);

  function dispose() {
    for (const m of ownedMaterials) m.dispose();
    for (const d of ownedDisposables) d.dispose();
  }

  return {
    matteShellMaterial,
    touchFaceMaterial,
    headbandLeatheretteMaterial,
    earpadLeatheretteMaterial,
    sliderBrushedMaterial,
    scarfCollarBrushedMaterial,
    satinMetalMaterial,
    micSlotPlateMaterial,
    micBezelMaterial,
    buttonMaterial,
    buttonCapMaterial,
    recessedCavityMaterial,
    seamMaterial,
    touchSeamMaterial,
    padSeamMaterial,
    scarfGrooveMaterial,
    yokeSlotCavityMaterial,
    yokeSlotLipMaterial,
    cuffCollarMaterial,
    sliderSocketAoMaterial,
    portAoMoatMaterial,
    usbMetalLinerMaterial,
    usbInnerLipMaterial,
    usbTongueMaterial,
    usbTongueBroadPinMaterial,
    usbTongueTipPinMaterial,
    portAoDecalCircleMaterial,
    portAoDecalStadiumMaterial,
    portAoDecalStadiumUsbMaterial,
    acousticScrimMaterial,
    leftScrimMaterial: acousticScrimMaterial,
    rightScrimMaterial: acousticScrimMaterial,
    irBezelMaterial,
    irSensorMaterial,
    leftWordmarkMaterial,
    rightWordmarkMaterial,
    leftBadgeMaterial,
    rightBadgeMaterial,
    powerLabelMaterial,
    ncAmbLabelMaterial,
    statusLedMaterial,
    chargingLedMaterial,
    applyColorwayTarget,
    applyLinearColors,
    dispose,
  };
}
