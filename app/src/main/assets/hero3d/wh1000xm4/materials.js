import * as THREE from "three";
import {
  createAcousticMeshTextures,
  createHeadbandBadgeTexture,
  createHorizontalSonyWordmarkTexture,
  createLeatheretteGrainTextures,
  createNfcBadgeTexture,
  createRimLabelTexture,
} from "./textures.js";

export const COLORWAY_PRESETS = {
  black: {
    shellHex: 0x1d1e22,
    touchFaceHex: 0x222328,
    leatherHex: 0x17181c,
    leatherSheenHex: 0x353740,
    sliderHex: 0x25262b,
    hingeCutHex: 0xc29b6a,
    hingeCutMetalness: 0.78,
    hingeCutRoughness: 0.26,
    metalTrimHex: 0xc29b6a,
    brandingAccentHex: "#c9a472",
    brandingEmissiveHex: 0x6b502c,
    brandingEmissiveIntensity: 0.18,
    rimLabelHex: "#9ea4b0",
    nfcHex: "#7c818c",
    micGrilleHex: 0x18191d,
    scrimTintHex: 0x17181c,
    buttonHex: 0x212227,
    seamHex: 0x0f1014,
  },
  silver: {
    shellHex: 0xc2bbb0,
    touchFaceHex: 0xc8c1b6,
    leatherHex: 0xb7afa3,
    leatherSheenHex: 0xd8d1c7,
    sliderHex: 0xbdb6aa,
    hingeCutHex: 0xc4aa7f,
    hingeCutMetalness: 0.82,
    hingeCutRoughness: 0.24,
    metalTrimHex: 0xc4aa7f,
    brandingAccentHex: "#b89b6e",
    brandingEmissiveHex: 0x4a391e,
    brandingEmissiveIntensity: 0.10,
    rimLabelHex: "#5d574e",
    nfcHex: "#827c72",
    micGrilleHex: 0x736c63,
    scrimTintHex: 0x45413b,
    buttonHex: 0xbdb6aa,
    seamHex: 0x8d867c,
  },
  blue: {
    shellHex: 0x1d2b3f,
    touchFaceHex: 0x22334a,
    leatherHex: 0x182435,
    leatherSheenHex: 0x334766,
    sliderHex: 0x233349,
    hingeCutHex: 0xc4945e,
    hingeCutMetalness: 0.78,
    hingeCutRoughness: 0.26,
    metalTrimHex: 0xc4945e,
    brandingAccentHex: "#cfa06a",
    brandingEmissiveHex: 0x6b4b26,
    brandingEmissiveIntensity: 0.18,
    rimLabelHex: "#94a4bd",
    nfcHex: "#7c8fa8",
    micGrilleHex: 0x162130,
    scrimTintHex: 0x151e2b,
    buttonHex: 0x223247,
    seamHex: 0x101824,
  },
  white: {
    shellHex: 0xefeeea,
    touchFaceHex: 0xf4f3ef,
    leatherHex: 0xe4e2dc,
    leatherSheenHex: 0xfbfaf7,
    sliderHex: 0xe8e6e0,
    hingeCutHex: 0xcab07a,
    hingeCutMetalness: 0.82,
    hingeCutRoughness: 0.24,
    metalTrimHex: 0xcab07a,
    brandingAccentHex: "#bda068",
    brandingEmissiveHex: 0x564321,
    brandingEmissiveIntensity: 0.10,
    rimLabelHex: "#77746d",
    nfcHex: "#9b9890",
    micGrilleHex: 0x9b968d,
    scrimTintHex: 0x5c5952,
    buttonHex: 0xe9e7e1,
    seamHex: 0xc8c5bd,
  },
};

export function resolveColorwayKey(colorwayName) {
  if (colorwayName === "midnightBlue") return "blue";
  if (colorwayName === "silentWhite") return "white";
  return colorwayName;
}

export function createHeadphoneMaterials(initialColorway = "black", options = {}) {
  const resolvedInitial = resolveColorwayKey(initialColorway);
  if (!(resolvedInitial in COLORWAY_PRESETS)) {
    throw new RangeError(`Unknown WH-1000XM4 colorway "${initialColorway}".`);
  }

  const initialPreset = COLORWAY_PRESETS[resolvedInitial];
  const leatherTextures = createLeatheretteGrainTextures();
  const acousticTextures = createAcousticMeshTextures();

  const wordmarkTexture = createHorizontalSonyWordmarkTexture("#ffffff");
  const powerLabelTexture = createRimLabelTexture("power", "#ffffff");
  const customLabelTexture = createRimLabelTexture("custom", "#ffffff");
  const nfcBadgeTexture = createNfcBadgeTexture("#ffffff");
  const leftBadgeTexture = createHeadbandBadgeTexture("L", "#9ca3af");
  const rightBadgeTexture = createHeadbandBadgeTexture("R", "#c9282d");

  const decorate = typeof options.decorateMaterial === "function" ? options.decorateMaterial : (m) => m;

  const wordmarkMaterial = decorate(new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialPreset.brandingAccentHex),
    map: wordmarkTexture,
    transparent: true,
    alphaTest: 0.08,
    roughness: 0.24,
    metalness: 0.62,
    emissive: new THREE.Color(initialPreset.brandingEmissiveHex),
    emissiveIntensity: initialPreset.brandingEmissiveIntensity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));

  const makeBadgeMaterial = (map) => decorate(new THREE.MeshStandardMaterial({
    map,
    transparent: true,
    alphaTest: 0.2,
    roughness: 0.55,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));

  const makeRimLabelMaterial = (map) => decorate(new THREE.MeshBasicMaterial({
    color: new THREE.Color(initialPreset.rimLabelHex),
    map,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));

  const nfcBadgeMaterial = decorate(new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialPreset.nfcHex),
    map: nfcBadgeTexture,
    transparent: true,
    alphaTest: 0.12,
    roughness: 0.55,
    metalness: 0.20,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));

  const matteShellMaterial = decorate(new THREE.MeshPhysicalMaterial({
    color: initialPreset.shellHex,
    roughness: 0.68,
    metalness: 0.02,
    clearcoat: 0.04,
    clearcoatRoughness: 0.72,
    sheen: 0.05,
    sheenRoughness: 0.88,
  }));

  const touchFaceMaterial = decorate(new THREE.MeshPhysicalMaterial({
    color: initialPreset.touchFaceHex,
    roughness: 0.62,
    metalness: 0.02,
    clearcoat: 0.04,
    clearcoatRoughness: 0.70,
    sheen: 0.06,
    sheenRoughness: 0.84,
  }));

  const sliderStemMaterial = decorate(new THREE.MeshPhysicalMaterial({
    color: initialPreset.sliderHex,
    roughness: 0.54,
    metalness: 0.08,
    clearcoat: 0,
  }));

  const metallicAccentMaterial = decorate(new THREE.MeshStandardMaterial({
    color: initialPreset.hingeCutHex,
    metalness: initialPreset.hingeCutMetalness,
    roughness: initialPreset.hingeCutRoughness,
  }));

  const leatheretteMaterial = decorate(new THREE.MeshPhysicalMaterial({
    color: initialPreset.leatherHex,
    roughness: 0.76,
    metalness: 0.01,
    bumpMap: leatherTextures.bumpTexture,
    bumpScale: 0.0028,
    roughnessMap: leatherTextures.roughnessTexture,
    sheen: 0.22,
    sheenRoughness: 0.82,
    sheenColor: new THREE.Color(initialPreset.leatherSheenHex),
  }));

  const satinMetalMaterial = decorate(new THREE.MeshStandardMaterial({
    color: initialPreset.metalTrimHex,
    metalness: 0.74,
    roughness: 0.28,
  }));

  const buttonMaterial = decorate(new THREE.MeshStandardMaterial({
    color: initialPreset.buttonHex,
    metalness: 0.06,
    roughness: 0.50,
  }));

  const recessedCavityMaterial = decorate(new THREE.MeshStandardMaterial({
    color: 0x090a0d,
    metalness: 0.06,
    roughness: 0.90,
  }));

  const seamMaterial = decorate(new THREE.MeshStandardMaterial({
    color: initialPreset.seamHex,
    metalness: 0.04,
    roughness: 0.80,
  }));

  const micGrilleMaterial = decorate(new THREE.MeshStandardMaterial({
    color: initialPreset.micGrilleHex,
    metalness: 0.44,
    roughness: 0.54,
  }));

  const usbMetalLinerMaterial = decorate(new THREE.MeshStandardMaterial({
    color: 0xa8adb5,
    metalness: 0.85,
    roughness: 0.25,
  }));

  const acousticScrimMaterial = decorate(new THREE.MeshStandardMaterial({
    color: initialPreset.scrimTintHex,
    map: acousticTextures.colorTexture,
    bumpMap: acousticTextures.bumpTexture,
    bumpScale: 0.003,
    metalness: 0.0,
    roughness: 0.94,
  }));

  const sensorWindowMaterial = decorate(new THREE.MeshPhysicalMaterial({
    color: 0x0a0b10,
    roughness: 0.14,
    metalness: 0.1,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  }));

  const leftBadgeMaterial = makeBadgeMaterial(leftBadgeTexture);
  const rightBadgeMaterial = makeBadgeMaterial(rightBadgeTexture);
  const powerLabelMaterial = makeRimLabelMaterial(powerLabelTexture);
  const customLabelMaterial = makeRimLabelMaterial(customLabelTexture);

  const statusLedMaterial = decorate(new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x2563eb,
    emissiveIntensity: 1.5,
    roughness: 0.25,
    metalness: 0.1,
  }));

  const chargingLedMaterial = decorate(new THREE.MeshStandardMaterial({
    color: 0x7c3f14,
    emissive: 0xea580c,
    emissiveIntensity: 0.75,
    roughness: 0.3,
    metalness: 0.1,
  }));

  const ownedMaterials = [
    matteShellMaterial,
    touchFaceMaterial,
    sliderStemMaterial,
    metallicAccentMaterial,
    leatheretteMaterial,
    satinMetalMaterial,
    buttonMaterial,
    recessedCavityMaterial,
    seamMaterial,
    micGrilleMaterial,
    usbMetalLinerMaterial,
    acousticScrimMaterial,
    sensorWindowMaterial,
    wordmarkMaterial,
    nfcBadgeMaterial,
    leftBadgeMaterial,
    rightBadgeMaterial,
    statusLedMaterial,
    chargingLedMaterial,
    powerLabelMaterial,
    customLabelMaterial,
  ];

  const ownedTextures = [
    leatherTextures.bumpTexture,
    leatherTextures.roughnessTexture,
    acousticTextures.colorTexture,
    acousticTextures.bumpTexture,
    leftBadgeTexture,
    rightBadgeTexture,
    wordmarkTexture,
    nfcBadgeTexture,
    powerLabelTexture,
    customLabelTexture,
  ];

  const colorTargets = [
    [matteShellMaterial.color, "shell"],
    [touchFaceMaterial.color, "touchFace"],
    [sliderStemMaterial.color, "slider"],
    [metallicAccentMaterial.color, "hingeCut"],
    [leatheretteMaterial.color, "leather"],
    [leatheretteMaterial.sheenColor, "leatherSheen"],
    [satinMetalMaterial.color, "metalTrim"],
    [micGrilleMaterial.color, "micGrille"],
    [acousticScrimMaterial.color, "scrimTint"],
    [buttonMaterial.color, "button"],
    [seamMaterial.color, "seam"],
    [wordmarkMaterial.color, "brandingAccent"],
    [wordmarkMaterial.emissive, "brandingEmissive"],
    [nfcBadgeMaterial.color, "nfc"],
    [powerLabelMaterial.color, "rimLabel"],
    [customLabelMaterial.color, "rimLabel"],
  ];

  function applyLinearColors(f) {
    for (const [targetColor, key] of colorTargets) {
      const rgb = f[key];
      if (rgb) targetColor.setRGB(rgb[0], rgb[1], rgb[2]);
    }
    if (f.brandingEmissiveIntensity) {
      wordmarkMaterial.emissiveIntensity = f.brandingEmissiveIntensity[0];
    }
  }

  function dispose() {
    for (const activeMaterial of ownedMaterials) {
      activeMaterial.dispose();
    }
    for (const activeTexture of ownedTextures) {
      activeTexture.dispose();
    }
  }

  return {
    matteShellMaterial,
    touchFaceMaterial,
    sliderStemMaterial,
    metallicAccentMaterial,
    leatheretteMaterial,
    satinMetalMaterial,
    buttonMaterial,
    recessedCavityMaterial,
    seamMaterial,
    micGrilleMaterial,
    usbMetalLinerMaterial,
    acousticScrimMaterial,
    sensorWindowMaterial,
    wordmarkMaterial,
    nfcBadgeMaterial,
    leftBadgeMaterial,
    rightBadgeMaterial,
    statusLedMaterial,
    chargingLedMaterial,
    powerLabelMaterial,
    customLabelMaterial,
    applyLinearColors,
    dispose,
  };
}
