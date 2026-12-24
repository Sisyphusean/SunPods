import * as THREE from '../lib/three.module.min.js';
import { createCaseSurfaceTextures, createHeadphoneTextures } from './textures.js';
import { resolveFinishId } from './geometryUtils.js';

/**
 * Calibrated V2 5/5 PBR finish presets for Sony WH-1000XM5 (headphones + collapsible carry case).
 * - ALL 4 colorways use warm metallic champagne/bronze-gold hot-foil SONY wordmarks (zero emissive glow!)
 * - Mobile-lean 512px procedural maps; zero duplicate allocations; zero external bitmaps.
 */

export function resolveColorwayKey(colorwayName) {
  return resolveFinishId(colorwayName);
}

export const HP_FINISH_TABLE = {
  black: {
    shellLin: [0.014, 0.015, 0.017],
    shellSheenHex: '#141619',
    plateauLin: [0.016, 0.017, 0.019],
    leatherLin: [0.012, 0.013, 0.015],
    leatherSheenHex: '#141619',
    upperSliderLin: [0.015, 0.016, 0.018],
    lowerYokeLin: [0.015, 0.016, 0.018],
    seamHex: '#1a1c1f',
    buttonLin: [0.015, 0.016, 0.018],
    ancBronzeHex: '#c08e58',
    ancMetalness: 0.82,
    ancRoughness: 0.28,
    scrimLin: [0.010, 0.011, 0.012],
    scrimSheenHex: '#0c0d0f',
    irBezelHex: '#202226',
    foilHex: '#dcbc85',
    foilMetalness: 0.92,
    foilRoughness: 0.24,
    foilEnv: 1.10,
    rimLabelHex: '#b4b8c0',
    jackBezelHex: '#2c2e32',
    jackMetalness: 0.66,
    envScale: 1.18,
  },
  silver: {
    shellLin: [0.515, 0.500, 0.448],
    shellSheenHex: '#8a877f',
    plateauLin: [0.508, 0.493, 0.441],
    leatherLin: [0.405, 0.390, 0.352],
    leatherSheenHex: '#8f8a7e',
    upperSliderLin: [0.540, 0.524, 0.478],
    lowerYokeLin: [0.495, 0.480, 0.432],
    seamHex: '#8d887d',
    buttonLin: [0.525, 0.510, 0.458],
    ancBronzeHex: '#9d917c',
    ancMetalness: 0.66,
    ancRoughness: 0.34,
    scrimLin: [0.135, 0.130, 0.120],
    scrimSheenHex: '#4a4741',
    irBezelHex: '#3b3936',
    foilHex: '#b4a26a',
    foilMetalness: 0.92,
    foilRoughness: 0.24,
    foilEnv: 1.0,
    rimLabelHex: '#4a453e',
    jackBezelHex: '#767168',
    jackMetalness: 0.60,
    envScale: 0.90,
  },
  blue: {
    shellLin: [0.017, 0.032, 0.054],
    shellSheenHex: '#1c2632',
    plateauLin: [0.016, 0.030, 0.052],
    leatherLin: [0.014, 0.027, 0.046],
    leatherSheenHex: '#1a2530',
    upperSliderLin: [0.029, 0.046, 0.076],
    lowerYokeLin: [0.019, 0.035, 0.058],
    seamHex: '#0d1520',
    buttonLin: [0.025, 0.044, 0.072],
    ancBronzeHex: '#a87447',
    ancMetalness: 0.72,
    ancRoughness: 0.30,
    scrimLin: [0.012, 0.020, 0.034],
    scrimSheenHex: '#161d28',
    irBezelHex: '#1b2431',
    foilHex: '#cb9b61',
    foilMetalness: 0.92,
    foilRoughness: 0.24,
    foilEnv: 1.05,
    rimLabelHex: '#a8b8ce',
    jackBezelHex: '#2a3748',
    jackMetalness: 0.64,
    envScale: 0.92,
  },
  pink: {
    shellLin: [0.355, 0.285, 0.282],
    shellSheenHex: '#6e6261',
    plateauLin: [0.348, 0.279, 0.276],
    leatherLin: [0.312, 0.246, 0.248],
    leatherSheenHex: '#746665',
    upperSliderLin: [0.390, 0.320, 0.316],
    lowerYokeLin: [0.345, 0.278, 0.275],
    seamHex: '#6c5b5a',
    buttonLin: [0.365, 0.295, 0.292],
    ancBronzeHex: '#a87c5b',
    ancMetalness: 0.68,
    ancRoughness: 0.32,
    scrimLin: [0.145, 0.114, 0.114],
    scrimSheenHex: '#4a3d3c',
    irBezelHex: '#433837',
    foilHex: '#d4ae84',
    foilMetalness: 0.92,
    foilRoughness: 0.24,
    foilEnv: 1.0,
    rimLabelHex: '#483a39',
    jackBezelHex: '#6e5c5b',
    jackMetalness: 0.60,
    envScale: 0.94,
  },
};

export const COLORWAY_PRESETS = {
  black: {
    shellHex: 0x1a1c20,
    leatherHex: 0x17191c,
    leatherSheenHex: 0x17191c,
    sliderHex: 0x1a1c20,
    metalTrimHex: 0x2e3035,
    brandingAccentHex: '#d4b17b',
    brandingEmissiveHex: 0x000000,
    brandingEmissiveIntensity: 0.0,
    rimLabelHex: '#b4b8c0',
    ancBronzeHex: 0xa36f43,
    scrimTintHex: 0x101216,
    buttonHex: 0x191b1f,
    seamHex: 0x0c0d0f,
  },
  silver: {
    shellHex: 0xd6d2c5,
    leatherHex: 0xcbc7ba,
    leatherSheenHex: 0x8f8a7e,
    sliderHex: 0xd8d4c8,
    metalTrimHex: 0xa29b8e,
    brandingAccentHex: '#b4a26a',
    brandingEmissiveHex: 0x000000,
    brandingEmissiveIntensity: 0.0,
    rimLabelHex: '#4a453e',
    ancBronzeHex: 0x9d917c,
    scrimTintHex: 0x4b4741,
    buttonHex: 0xd1cdc0,
    seamHex: 0x8d887d,
  },
  blue: {
    shellHex: 0x283b50,
    leatherHex: 0x223346,
    leatherSheenHex: 0x1a2530,
    sliderHex: 0x354860,
    metalTrimHex: 0x3f5268,
    brandingAccentHex: '#cb9b61',
    brandingEmissiveHex: 0x000000,
    brandingEmissiveIntensity: 0.0,
    rimLabelHex: '#a8b8ce',
    ancBronzeHex: 0xa87447,
    scrimTintHex: 0x1a2636,
    buttonHex: 0x2d4157,
    seamHex: 0x0d1520,
  },
  pink: {
    shellHex: 0xbaa8a7,
    leatherHex: 0xad9b9b,
    leatherSheenHex: 0x746665,
    sliderHex: 0xc0aeac,
    metalTrimHex: 0x94807e,
    brandingAccentHex: '#d4ae84',
    brandingEmissiveHex: 0x000000,
    brandingEmissiveIntensity: 0.0,
    rimLabelHex: '#483a39',
    ancBronzeHex: 0xa87c5b,
    scrimTintHex: 0x4b3f3f,
    buttonHex: 0xb6a3a2,
    seamHex: 0x6c5b5a,
  },
};

export const CASE_COLORWAY_PRESETS = {
  black: {
    fabricBaseHex: '#1c1e21',
    fabricThreadHex: '#282a2e',
    fabricShadowHex: '#121315',
    fabricSheenHex: '#18191b',
    pipingHex: '#181a1d',
    strapHex: '#1a1c1f',
    feltBaseHex: '#181a1d',
    feltFiberHex: '#24262a',
    feltSheenHex: '#141518',
    zipperTapeHex: 0x141518,
    zipperTeethHex: 0x1e2023,
    sliderMetalHex: 0xd4ae74,
    pullTabHex: 0xd4ae74,
    pullTabCoreHex: 0xa88450,
  },
  silver: {
    fabricBaseHex: '#a19d96',
    fabricThreadHex: '#bdb9b2',
    fabricShadowHex: '#7c7871',
    fabricSheenHex: '#66635e',
    pipingHex: '#97938c',
    strapHex: '#9e9a93',
    feltBaseHex: '#9b9790',
    feltFiberHex: '#b5b1aa',
    feltSheenHex: '#5e5c57',
    zipperTapeHex: 0x8f8b84,
    zipperTeethHex: 0x908c85,
    sliderMetalHex: 0xc8b37c,
    pullTabHex: 0xc8b37c,
    pullTabCoreHex: 0xa38e59,
  },
  blue: {
    fabricBaseHex: '#1d2834',
    fabricThreadHex: '#344658',
    fabricShadowHex: '#111820',
    fabricSheenHex: '#182330',
    pipingHex: '#18222c',
    strapHex: '#1a2530',
    feltBaseHex: '#16202a',
    feltFiberHex: '#29394a',
    feltSheenHex: '#15202b',
    zipperTapeHex: 0x141d26,
    zipperTeethHex: 0x263646,
    sliderMetalHex: 0xc9a068,
    pullTabHex: 0xc9a068,
    pullTabCoreHex: 0x9f7946,
  },
  pink: {
    fabricBaseHex: '#847677',
    fabricThreadHex: '#a09192',
    fabricShadowHex: '#615556',
    fabricSheenHex: '#594f50',
    pipingHex: '#796c6d',
    strapHex: '#807273',
    feltBaseHex: '#77696a',
    feltFiberHex: '#938485',
    feltSheenHex: '#4f4546',
    zipperTapeHex: 0x6d6162,
    zipperTeethHex: 0x5f5455,
    sliderMetalHex: 0xc9a27b,
    pullTabHex: 0xc9a27b,
    pullTabCoreHex: 0xa07b57,
  },
};

export const FINISHES = {
  black: {
    id: 'black',
    label: 'Black',
    exposure: 1.04,
    zipperTapeLin: [0.012, 0.013, 0.015],
    zipperTeethLin: [0.022, 0.023, 0.025],
    sliderMetalLin: [0.66, 0.45, 0.20],
    pullTabLin: [0.64, 0.43, 0.19],
    fabricEnvIntensity: 0.95,
    feltEnvIntensity: 0.95,
    zipperEnvIntensity: 1.15,
  },
  silver: {
    id: 'silver',
    label: 'Platinum Silver',
    exposure: 0.85,
    zipperTapeLin: [0.360, 0.330, 0.268],
    zipperTeethLin: [0.320, 0.292, 0.240],
    sliderMetalLin: [0.58, 0.45, 0.20],
    pullTabLin: [0.55, 0.43, 0.19],
    fabricEnvIntensity: 0.66,
    feltEnvIntensity: 0.68,
    zipperEnvIntensity: 1.16,
  },
  blue: {
    id: 'blue',
    label: 'Midnight Blue',
    exposure: 1.05,
    zipperTapeLin: [0.012, 0.020, 0.030],
    zipperTeethLin: [0.028, 0.046, 0.066],
    sliderMetalLin: [0.58, 0.35, 0.14],
    pullTabLin: [0.56, 0.33, 0.13],
    fabricEnvIntensity: 0.72,
    feltEnvIntensity: 0.68,
    zipperEnvIntensity: 1.26,
  },
  pink: {
    id: 'pink',
    label: 'Smoky Pink',
    exposure: 0.80,
    zipperTapeLin: [0.225, 0.160, 0.154],
    zipperTeethLin: [0.160, 0.114, 0.110],
    sliderMetalLin: [0.58, 0.36, 0.20],
    pullTabLin: [0.55, 0.34, 0.19],
    fabricEnvIntensity: 0.64,
    feltEnvIntensity: 0.66,
    zipperEnvIntensity: 1.18,
  },
};

function setLin(c, rgb) {
  c.setRGB(rgb[0], rgb[1], rgb[2], THREE.LinearSRGBColorSpace);
}

export function createDedicatedHeadphoneMaterials(initialFinish = 'black', options = {}) {
  const key = resolveFinishId(initialFinish);
  const f = HP_FINISH_TABLE[key] || HP_FINISH_TABLE.black;
  const ownsTextures = !options.textures;
  const tex = options.textures || createHeadphoneTextures(options.renderer || null);
  const decorate = typeof options.decorateMaterial === 'function' ? options.decorateMaterial : (m) => m;

  const matteShellMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH5_ShellOuter',
    color: 0xffffff,
    roughness: 1.0,
    metalness: 0.0,
    ior: 1.5,
    specularIntensity: 0.54,
    clearcoat: 0.0,
    clearcoatRoughness: 0.42,
    sheen: 0,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(f.shellSheenHex),
    normalMap: tex.shellNormalMap,
    normalScale: new THREE.Vector2(0.035, 0.035),
    roughnessMap: tex.shellRoughnessMap,
    envMapIntensity: 0.86,
  }));

  const touchPlateauMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH5_TouchPlateau',
    color: 0xffffff,
    roughness: 1.0,
    metalness: 0.0,
    ior: 1.5,
    specularIntensity: 0.58,
    clearcoat: 0.0,
    clearcoatRoughness: 0.42,
    sheen: 0,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(f.shellSheenHex),
    normalMap: tex.shellNormalMap,
    normalScale: new THREE.Vector2(0.035, 0.035),
    roughnessMap: tex.plateauRoughnessMap,
    envMapIntensity: 0.98,
  }));

  const earpadLeatherMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH5_EarpadLeatherette',
    color: 0xffffff,
    map: tex.earpadLeatherAlbedoMap,
    roughness: 1.0,
    metalness: 0.0,
    ior: 1.47,
    specularIntensity: 0.42,
    clearcoat: 0.0,
    clearcoatRoughness: 0.46,
    sheen: 0,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(f.leatherSheenHex),
    normalMap: tex.earpadLeatherNormalMap,
    normalScale: new THREE.Vector2(0.11, 0.11),
    roughnessMap: tex.earpadLeatherRoughnessMap,
    envMapIntensity: 0.70,
  }));

  const headbandLeatherMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH5_HeadbandLeatherette',
    color: 0xffffff,
    map: tex.headbandLeatherAlbedoMap,
    roughness: 1.0,
    metalness: 0.0,
    ior: 1.47,
    specularIntensity: 0.42,
    clearcoat: 0.0,
    clearcoatRoughness: 0.46,
    sheen: 0,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(f.leatherSheenHex),
    normalMap: tex.headbandLeatherNormalMap,
    normalScale: new THREE.Vector2(0.11, 0.11),
    roughnessMap: tex.headbandLeatherRoughnessMap,
    envMapIntensity: 0.78,
  }));

  const upperSliderSleeveMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH5_UpperSliderSleeve',
    color: 0xffffff,
    roughness: 1.0,
    metalness: 0.45,
    ior: 1.5,
    anisotropy: 0.42,
    anisotropyRotation: Math.PI / 2,
    specularIntensity: 0.62,
    clearcoat: 0.0,
    clearcoatRoughness: 0.34,
    normalMap: tex.sliderBrushedNormalMap,
    normalScale: new THREE.Vector2(0.12, 0.12),
    roughnessMap: tex.sliderBrushedRoughnessMap,
    envMapIntensity: 1.12,
  }));

  const sliderStemMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH5_LowerYokeStem',
    color: 0xffffff,
    roughness: 1.0,
    metalness: 0.45,
    ior: 1.5,
    specularIntensity: 0.62,
    clearcoat: 0.0,
    clearcoatRoughness: 0.34,
    normalMap: tex.sliderBrushedNormalMap,
    normalScale: new THREE.Vector2(0.12, 0.12),
    roughnessMap: tex.sliderBrushedRoughnessMap,
    envMapIntensity: 0.92,
  }));

  const satinMetalMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH5_SatinMetal',
    color: 0x8e9299,
    metalness: 0.94,
    roughness: 1.0,
    normalMap: tex.metalBrushedNormalMap,
    normalScale: new THREE.Vector2(0.12, 0.12),
    roughnessMap: tex.metalBrushedRoughnessMap,
    envMapIntensity: 0.95,
  }));

  const audioJackBezelMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH5_AudioJackBezel',
    color: 0xffffff,
    metalness: f.jackMetalness,
    roughness: 0.38,
    normalMap: tex.metalBrushedNormalMap,
    normalScale: new THREE.Vector2(0.10, 0.10),
    envMapIntensity: 0.92,
  }));

  const buttonMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH5_Button',
    color: 0xffffff,
    metalness: 0.03,
    roughness: 0.62,
    ior: 1.5,
    specularIntensity: 0.18,
    normalMap: tex.shellNormalMap,
    normalScale: new THREE.Vector2(0.035, 0.035),
    roughnessMap: tex.shellRoughnessMap,
    envMapIntensity: 0.82,
  }));

  const recessedCavityMaterial = decorate(new THREE.MeshStandardMaterial({
    name: 'WH5_RecessedCavity',
    color: 0x050608,
    metalness: 0.04,
    roughness: 0.94,
    envMapIntensity: 0.12,
  }));

  const seamMaterial = decorate(new THREE.MeshStandardMaterial({
    name: 'WH5_Seam',
    color: 0xffffff,
    metalness: 0.02,
    roughness: 0.85,
    envMapIntensity: 0.30,
  }));

  const ancBronzeMeshMaterial = decorate(new THREE.MeshStandardMaterial({
    name: 'WH5_AncBronzeMesh',
    color: 0xffffff,
    map: tex.micGrilleColorMap,
    normalMap: tex.micGrilleNormalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughnessMap: tex.micGrilleRoughnessMap,
    metalness: f.ancMetalness,
    roughness: 1.0,
    envMapIntensity: 1.02,
  }));

  const usbMetalLinerMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH5_UsbBezel',
    color: 0xaab0b8,
    metalness: 0.94,
    roughness: 1.0,
    normalMap: tex.metalBrushedNormalMap,
    normalScale: new THREE.Vector2(0.12, 0.12),
    roughnessMap: tex.metalBrushedRoughnessMap,
    envMapIntensity: 1.0,
  }));

  const usbTongueMaterial = decorate(new THREE.MeshStandardMaterial({
    name: 'WH5_UsbTongue',
    color: 0xffffff,
    map: tex.usbTongueMap,
    roughness: 0.58,
    metalness: 0.18,
    envMapIntensity: 0.58,
  }));

  const acousticScrimMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH5_AcousticScrim',
    color: 0xffffff,
    map: tex.scrimColorMap,
    normalMap: tex.scrimNormalMap,
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughnessMap: tex.scrimRoughnessMap,
    metalness: 0.0,
    roughness: 1.0,
    sheen: 0,
    sheenRoughness: 0.92,
    sheenColor: new THREE.Color(f.scrimSheenHex),
    envMapIntensity: 0.52,
  }));

  const irBezelMaterial = decorate(new THREE.MeshStandardMaterial({
    name: 'WH5_IrBezel',
    color: new THREE.Color(f.irBezelHex),
    roughness: 0.90,
    metalness: 0.02,
    envMapIntensity: 0.30,
  }));

  const irSensorMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH5_IrSensor',
    color: new THREE.Color().setRGB(0.022, 0.024, 0.028, THREE.LinearSRGBColorSpace),
    roughness: 0.18,
    metalness: 0.05,
    ior: 1.52,
    clearcoat: 0.85,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.50,
  }));

  const makeWordmarkMat = (map, label) => decorate(new THREE.MeshPhysicalMaterial({
    name: label,
    color: new THREE.Color(f.foilHex),
    map,
    transparent: true,
    alphaTest: 0.015,
    roughness: f.foilRoughness,
    metalness: f.foilMetalness,
    specularIntensity: 0.90,
    normalMap: tex.metalBrushedNormalMap,
    normalScale: new THREE.Vector2(0.06, 0.06),
    clearcoat: 0.08,
    clearcoatRoughness: 0.28,
    depthWrite: false,
    envMapIntensity: f.foilEnv,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));

  const makeBadgeMat = (map, label) => decorate(new THREE.MeshStandardMaterial({
    name: label,
    map,
    transparent: true,
    alphaTest: 0.015,
    roughness: 0.84,
    metalness: 0.0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));

  const makeRimLabelMat = (map, label) => decorate(new THREE.MeshBasicMaterial({
    name: label,
    color: new THREE.Color(f.rimLabelHex),
    map,
    transparent: true,
    alphaTest: 0.015,
    opacity: 0.96,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));

  const leftWordmarkMaterial = makeWordmarkMat(tex.leftWordmarkTexture, 'WH5_WordmarkL');
  const rightWordmarkMaterial = makeWordmarkMat(tex.rightWordmarkTexture, 'WH5_WordmarkR');
  const leftBadgeMaterial = makeBadgeMat(tex.leftBadgeTexture, 'WH5_BadgeL');
  const rightBadgeMaterial = makeBadgeMat(tex.rightBadgeTexture, 'WH5_BadgeR');
  const powerLabelMaterial = makeRimLabelMat(tex.powerLabelTexture, 'WH5_LabelPower');
  const ncAmbLabelMaterial = makeRimLabelMat(tex.ncAmbLabelTexture, 'WH5_LabelNcAmb');

  const statusLedMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH5_StatusLed',
    color: 0x1b3860,
    emissive: 0x2563eb,
    emissiveIntensity: 0.28,
    roughness: 0.20,
    metalness: 0.0,
    clearcoat: 0.60,
    clearcoatRoughness: 0.14,
  }));

  const chargingLedMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH5_ChargingLed',
    color: 0x362014,
    emissive: 0xea580c,
    emissiveIntensity: 0.18,
    roughness: 0.22,
    metalness: 0.0,
    clearcoat: 0.55,
    clearcoatRoughness: 0.16,
  }));

  const allMaterials = [
    matteShellMaterial, touchPlateauMaterial,
    earpadLeatherMaterial, headbandLeatherMaterial,
    upperSliderSleeveMaterial, sliderStemMaterial,
    satinMetalMaterial, audioJackBezelMaterial,
    buttonMaterial, recessedCavityMaterial, seamMaterial,
    ancBronzeMeshMaterial, usbMetalLinerMaterial, usbTongueMaterial,
    acousticScrimMaterial, irBezelMaterial, irSensorMaterial,
    leftWordmarkMaterial, rightWordmarkMaterial,
    leftBadgeMaterial, rightBadgeMaterial,
    powerLabelMaterial, ncAmbLabelMaterial,
    statusLedMaterial, chargingLedMaterial,
  ];

  function applyColorTarget(finishId) {
    const id = resolveFinishId(finishId);
    const p = HP_FINISH_TABLE[id] || HP_FINISH_TABLE.black;
    const s = p.envScale;
    const smoothN = id === 'black' ? 0.0 : 0.035;
    matteShellMaterial.normalScale.set(smoothN, smoothN);
    touchPlateauMaterial.normalScale.set(smoothN, smoothN);
    buttonMaterial.normalScale.set(smoothN, smoothN);

    setLin(matteShellMaterial.color, p.shellLin);
    matteShellMaterial.sheenColor.set(p.shellSheenHex);
    matteShellMaterial.envMapIntensity = 0.86 * s;

    setLin(touchPlateauMaterial.color, p.plateauLin);
    touchPlateauMaterial.sheenColor.set(p.shellSheenHex);
    touchPlateauMaterial.envMapIntensity = 0.98 * s;

    setLin(earpadLeatherMaterial.color, p.leatherLin);
    earpadLeatherMaterial.sheenColor.set(p.leatherSheenHex);
    earpadLeatherMaterial.envMapIntensity = id === 'black' ? 0.95 : 0.78 * s;

    setLin(headbandLeatherMaterial.color, p.leatherLin);
    headbandLeatherMaterial.sheenColor.set(p.leatherSheenHex);
    headbandLeatherMaterial.envMapIntensity = id === 'black' ? 0.95 : 0.78 * s;

    setLin(upperSliderSleeveMaterial.color, p.upperSliderLin);
    upperSliderSleeveMaterial.envMapIntensity = 1.12 * s;

    setLin(sliderStemMaterial.color, p.lowerYokeLin);
    sliderStemMaterial.envMapIntensity = 0.88 * s;

    seamMaterial.color.set(p.seamHex);
    setLin(buttonMaterial.color, p.buttonLin);

    ancBronzeMeshMaterial.color.set(p.ancBronzeHex);
    ancBronzeMeshMaterial.metalness = p.ancMetalness;
    ancBronzeMeshMaterial.roughness = 1.0;

    setLin(acousticScrimMaterial.color, p.scrimLin);
    acousticScrimMaterial.sheenColor.set(p.scrimSheenHex);
    irBezelMaterial.color.set(p.irBezelHex);

    audioJackBezelMaterial.color.set(p.jackBezelHex);
    audioJackBezelMaterial.metalness = p.jackMetalness;

    for (const wm of [leftWordmarkMaterial, rightWordmarkMaterial]) {
      wm.color.set(p.foilHex);
      wm.metalness = p.foilMetalness;
      wm.roughness = p.foilRoughness;
      wm.envMapIntensity = p.foilEnv;
    }

    powerLabelMaterial.color.set(p.rimLabelHex);
    ncAmbLabelMaterial.color.set(p.rimLabelHex);
  }

  function applyLinearColors(lin) {
    if (!lin) return;
    const setRgb = (c, a) => { if (a && c) c.setRGB(a[0], a[1], a[2]); };
    setRgb(matteShellMaterial.color, lin.shell);
    setRgb(matteShellMaterial.sheenColor, lin.shellSheen);
    setRgb(touchPlateauMaterial.color, lin.plateau || lin.shell);
    setRgb(touchPlateauMaterial.sheenColor, lin.shellSheen);
    setRgb(earpadLeatherMaterial.color, lin.leather);
    setRgb(earpadLeatherMaterial.sheenColor, lin.leatherSheen);
    setRgb(headbandLeatherMaterial.color, lin.leather);
    setRgb(headbandLeatherMaterial.sheenColor, lin.leatherSheen);
    setRgb(upperSliderSleeveMaterial.color, lin.upperSlider || lin.slider);
    setRgb(sliderStemMaterial.color, lin.lowerYoke || lin.slider);
    setRgb(audioJackBezelMaterial.color, lin.jackBezel || lin.metalTrim);
    setRgb(ancBronzeMeshMaterial.color, lin.ancBronze);
    setRgb(acousticScrimMaterial.color, lin.scrimTint);
    setRgb(acousticScrimMaterial.sheenColor, lin.scrimSheen);
    setRgb(irBezelMaterial.color, lin.irBezel);
    setRgb(buttonMaterial.color, lin.button);
    setRgb(seamMaterial.color, lin.seam);
    setRgb(leftWordmarkMaterial.color, lin.brandingAccent);
    setRgb(rightWordmarkMaterial.color, lin.brandingAccent);
    setRgb(powerLabelMaterial.color, lin.rimLabel);
    setRgb(ncAmbLabelMaterial.color, lin.rimLabel);
  }

  applyColorTarget(key);

  return {
    matteShellMaterial, touchPlateauMaterial,
    earpadLeatherMaterial, headbandLeatherMaterial,
    leatheretteMaterial: earpadLeatherMaterial,
    upperSliderSleeveMaterial, sliderStemMaterial,
    satinMetalMaterial, audioJackBezelMaterial,
    buttonMaterial, recessedCavityMaterial, seamMaterial,
    ancBronzeMeshMaterial, usbMetalLinerMaterial, usbTongueMaterial,
    acousticScrimMaterial, irBezelMaterial, irSensorMaterial,
    leftWordmarkMaterial, rightWordmarkMaterial,
    leftBadgeMaterial, rightBadgeMaterial,
    powerLabelMaterial, ncAmbLabelMaterial,
    statusLedMaterial, chargingLedMaterial,
    pocketAoAlphaMap: tex.pocketAoAlphaMap,
    decorate,
    applyColorTarget,
    applyFinish: applyColorTarget,
    applyLinearColors,
    dispose() {
      for (const m of allMaterials) m.dispose();
      if (ownsTextures) tex.dispose();
    },
  };
}

export function createMaterialSet(initialColorway = 'black', caseTextures = null, options = {}) {
  const key = resolveFinishId(initialColorway);
  const f = FINISHES[key] || FINISHES.black;
  const cp = CASE_COLORWAY_PRESETS[key] || CASE_COLORWAY_PRESETS.black;
  const ownsTextures = !caseTextures;
  const tex = caseTextures || createCaseSurfaceTextures(CASE_COLORWAY_PRESETS, options.renderer || null);
  const decorate = typeof options.decorateMaterial === 'function' ? options.decorateMaterial : (m) => m;

  const caseFabricMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH5_CaseWovenFabric',
    color: 0xffffff,
    vertexColors: true,
    map: tex.fabricColorMaps[key],
    normalMap: tex.fabricNormalMap,
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughnessMap: tex.fabricRoughnessMap,
    roughness: 1.0,
    metalness: 0.0,
    ior: 1.44,
    specularIntensity: 0.20,
    sheen: 0.08,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(cp.fabricSheenHex),
    clearcoat: 0.0,
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
    envMapIntensity: f.fabricEnvIntensity,
  }));

  const caseStrapMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH5_CaseGrosgrainStrap',
    color: 0xffffff,
    map: tex.fabricColorMaps[key],
    normalMap: tex.strapNormalMap,
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughnessMap: tex.strapRoughnessMap,
    roughness: 1.0,
    metalness: 0.0,
    ior: 1.44,
    specularIntensity: 0.18,
    sheen: 0.08,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(cp.fabricSheenHex),
    clearcoat: 0.0,
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
    envMapIntensity: f.fabricEnvIntensity * 0.96,
  }));

  const casePipingMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH5_CasePiping',
    color: 0xededed,
    map: tex.fabricColorMaps[key],
    normalMap: tex.fabricNormalMap,
    normalScale: new THREE.Vector2(0.22, 0.22),
    roughnessMap: tex.fabricRoughnessMap,
    roughness: 0.96,
    metalness: 0.0,
    specularIntensity: 0.20,
    sheen: 0.08,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(cp.fabricSheenHex),
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
    envMapIntensity: f.fabricEnvIntensity * 0.92,
  }));

  const caseFeltMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH5_CaseInteriorFelt',
    color: 0xffffff,
    vertexColors: true,
    map: tex.feltColorMaps[key],
    normalMap: tex.feltNormalMap,
    normalScale: new THREE.Vector2(0.22, 0.22),
    roughnessMap: tex.feltRoughnessMap,
    roughness: 1.0,
    metalness: 0.0,
    ior: 1.42,
    specularIntensity: 0.03,
    sheen: 0.08,
    sheenRoughness: 0.90,
    sheenColor: new THREE.Color(cp.feltSheenHex),
    clearcoat: 0.0,
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
    envMapIntensity: f.feltEnvIntensity,
  }));

  const zipperTapeMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH5_ZipperTape',
    color: 0xffffff,
    normalMap: tex.fabricNormalMap,
    normalScale: new THREE.Vector2(0.20, 0.20),
    roughness: 0.93,
    metalness: 0.02,
    sheen: 0.06,
    sheenRoughness: 0.86,
    sheenColor: new THREE.Color(cp.fabricSheenHex),
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
    envMapIntensity: f.feltEnvIntensity,
  }));

  const zipperTeethMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH5_ZipperCoilTeeth',
    color: 0xffffff,
    map: tex.zipperColorMap,
    normalMap: tex.zipperNormalMap,
    normalScale: new THREE.Vector2(0.25, 0.25),
    roughnessMap: tex.zipperRoughnessMap,
    roughness: 0.84,
    metalness: 0.14,
    specularIntensity: 0.46,
    clearcoat: 0.12,
    clearcoatRoughness: 0.40,
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
    envMapIntensity: f.zipperEnvIntensity * 0.88,
  }));

  const sliderMetalMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH5_ZipperSliderMetal',
    color: 0xffffff,
    roughness: 0.20,
    metalness: 0.94,
    specularIntensity: 0.88,
    clearcoat: 0.16,
    clearcoatRoughness: 0.20,
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
    envMapIntensity: f.zipperEnvIntensity,
  }));

  const pullTabMaterial = decorate(new THREE.MeshPhysicalMaterial({
    name: 'WH5_ZipperPullTab',
    color: 0xffffff,
    roughness: 0.20,
    metalness: 0.94,
    specularIntensity: 0.86,
    clearcoat: 0.14,
    clearcoatRoughness: 0.22,
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
    envMapIntensity: f.zipperEnvIntensity,
  }));

  const eyeletAoMaterial = decorate(new THREE.MeshStandardMaterial({
    name: 'WH5_ZipperEyeletAo',
    color: 0x3b2f1f,
    roughness: 0.88,
    metalness: 0.18,
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
  }));

  const caseMaterials = [
    caseFabricMaterial, caseStrapMaterial, casePipingMaterial, caseFeltMaterial,
    zipperTapeMaterial, zipperTeethMaterial, sliderMetalMaterial, pullTabMaterial,
    eyeletAoMaterial,
  ];

  const set = {
    finishId: key,
    userData: { surfaceTextures: tex },
    caseFabricMaterial, caseStrapMaterial, casePipingMaterial, caseFeltMaterial,
    zipperTapeMaterial, zipperTeethMaterial, sliderMetalMaterial, pullTabMaterial,
    eyeletAoMaterial,
    caseMaterials,
    applyLinearColors(lin) {
      if (!lin) return;
      const setRgb = (c, a) => { if (a && c) c.setRGB(a[0], a[1], a[2]); };
      setRgb(zipperTapeMaterial.color, lin.zipperTape);
      setRgb(zipperTeethMaterial.color, lin.zipperTeeth);
      setRgb(sliderMetalMaterial.color, lin.sliderMetal);
      setRgb(pullTabMaterial.color, lin.pullTab);
    },
    dispose() {
      for (const m of caseMaterials) m.dispose();
      if (ownsTextures) tex.dispose();
    },
  };

  applyFinish(set, key);
  return set;
}

export function applyFinish(materialSet, finishId) {
  if (!materialSet) return;
  const key = resolveFinishId(finishId);
  const f = FINISHES[key] || FINISHES.black;
  const cp = CASE_COLORWAY_PRESETS[key] || CASE_COLORWAY_PRESETS.black;
  const tex = materialSet.userData?.surfaceTextures;
  materialSet.finishId = key;

  if (tex?.fabricColorMaps?.[key]) {
    materialSet.caseFabricMaterial.map = tex.fabricColorMaps[key];
    materialSet.caseStrapMaterial.map = tex.fabricColorMaps[key];
    materialSet.casePipingMaterial.map = tex.fabricColorMaps[key];
    materialSet.caseFeltMaterial.map = tex.feltColorMaps[key];
  }

  const fabricSheen = key === 'black' ? 0.0 : 0.08;
  materialSet.caseFabricMaterial.color.setHex(0xffffff);
  materialSet.caseFabricMaterial.sheen = fabricSheen;
  materialSet.caseFabricMaterial.sheenColor.set(cp.fabricSheenHex);
  materialSet.caseFabricMaterial.envMapIntensity = f.fabricEnvIntensity;

  materialSet.caseStrapMaterial.color.setHex(0xffffff);
  materialSet.caseStrapMaterial.sheen = fabricSheen;
  materialSet.caseStrapMaterial.sheenColor.set(cp.fabricSheenHex);
  materialSet.caseStrapMaterial.envMapIntensity = f.fabricEnvIntensity * 0.96;

  materialSet.casePipingMaterial.color.setHex(0xededed);
  materialSet.casePipingMaterial.sheen = fabricSheen;
  materialSet.casePipingMaterial.sheenColor.set(cp.fabricSheenHex);
  materialSet.casePipingMaterial.envMapIntensity = f.fabricEnvIntensity * 0.92;

  materialSet.caseFeltMaterial.color.setHex(0xffffff);
  materialSet.caseFeltMaterial.sheen = fabricSheen;
  materialSet.caseFeltMaterial.sheenColor.set(cp.feltSheenHex);
  materialSet.caseFeltMaterial.envMapIntensity = f.feltEnvIntensity;

  setLin(materialSet.zipperTapeMaterial.color, f.zipperTapeLin);
  materialSet.zipperTapeMaterial.sheenColor.set(cp.fabricSheenHex);
  materialSet.zipperTapeMaterial.envMapIntensity = f.feltEnvIntensity;

  setLin(materialSet.zipperTeethMaterial.color, f.zipperTeethLin);
  materialSet.zipperTeethMaterial.envMapIntensity = f.zipperEnvIntensity * 0.85;

  setLin(materialSet.sliderMetalMaterial.color, f.sliderMetalLin);
  materialSet.sliderMetalMaterial.envMapIntensity = f.zipperEnvIntensity;

  setLin(materialSet.pullTabMaterial.color, f.pullTabLin);
  materialSet.pullTabMaterial.envMapIntensity = f.zipperEnvIntensity;
}
