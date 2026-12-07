import * as THREE from "three";
import {
  createHorizontalSonyWordmarkTexture,
  createNfcBadgeTexture,
} from "./textures.js";

export const COLORWAY_PRESETS = {
  black: {
    shellHex: 0x343538,
    touchFaceHex: 0x343538,
    leatherHex: 0x2c2d30,
    leatherSheenHex: 0x3a3b3e,
    sliderHex: 0x343538,
    hingeCutHex: 0xe2b768,
    hingeCutMetalness: 0.72,
    hingeCutRoughness: 0.34,
    metalTrimHex: 0x56575b,
    brandingAccentHex: "#f4d288",
    brandingEmissiveHex: 0x99733a,
    brandingEmissiveIntensity: 0.36,
    rimLabelHex: "#a0a2a8",
    nfcHex: "#9ea0a6",
    micGrilleHex: 0x18191b,
    scrimTintHex: 0x26272b,
    buttonHex: 0x38393c,
    seamHex: 0x202124,
  },
  silver: {
    shellHex: 0xd4cbbd,
    touchFaceHex: 0xd4cbbd,
    leatherHex: 0xc6bda9,
    leatherSheenHex: 0xcbc2b0,
    sliderHex: 0xcfc6b7,
    hingeCutHex: 0xd8aa4a,
    hingeCutMetalness: 0.75,
    hingeCutRoughness: 0.32,
    metalTrimHex: 0xd8aa4a,
    brandingAccentHex: "#c9922a",
    brandingEmissiveHex: 0x5c3f0e,
    brandingEmissiveIntensity: 0.22,
    rimLabelHex: "#555048",
    nfcHex: "#504b43",
    micGrilleHex: 0x6b645b,
    scrimTintHex: 0xaba396,
    buttonHex: 0xc4bdb1,
    seamHex: 0xa69f93,
  },
  blue: {
    shellHex: 0x1f2f45,
    touchFaceHex: 0x1f2f45,
    leatherHex: 0x182435,
    leatherSheenHex: 0x1f2e42,
    sliderHex: 0x233349,
    hingeCutHex: 0xa88254,
    hingeCutMetalness: 0.74,
    hingeCutRoughness: 0.34,
    metalTrimHex: 0xa88254,
    brandingAccentHex: "#d1a366",
    brandingEmissiveHex: 0x70512a,
    brandingEmissiveIntensity: 0.22,
    rimLabelHex: "#94a4bd",
    nfcHex: "#7c8fa8",
    micGrilleHex: 0x121b28,
    scrimTintHex: 0x162233,
    buttonHex: 0x223247,
    seamHex: 0x101824,
  },
  white: {
    shellHex: 0xefeeea,
    touchFaceHex: 0xefeeea,
    leatherHex: 0xe4e2dc,
    leatherSheenHex: 0xeae8e2,
    sliderHex: 0xe8e6e0,
    hingeCutHex: 0xb59c6c,
    hingeCutMetalness: 0.76,
    hingeCutRoughness: 0.32,
    metalTrimHex: 0xb59c6c,
    brandingAccentHex: "#b88428",
    brandingEmissiveHex: 0x4d350c,
    brandingEmissiveIntensity: 0.18,
    rimLabelHex: "#77746d",
    nfcHex: "#9b9890",
    micGrilleHex: 0x8f8a81,
    scrimTintHex: 0xc8c4bb,
    buttonHex: 0xe9e7e1,
    seamHex: 0xc2bfb7,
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

  const wordmarkTexture = createHorizontalSonyWordmarkTexture("#ffffff");
  wordmarkTexture.anisotropy = 8;
  const nfcBadgeTexture = createNfcBadgeTexture("#ffffff");
  nfcBadgeTexture.anisotropy = 8;

  const decorate = typeof options.decorateMaterial === "function" ? options.decorateMaterial : (m) => m;

  const wordmarkMaterial = decorate(new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialPreset.brandingAccentHex),
    map: wordmarkTexture,
    transparent: true,
    alphaTest: 0.08,
    roughness: 0.26,
    metalness: 0.55,
    emissive: new THREE.Color(initialPreset.brandingEmissiveHex),
    emissiveIntensity: initialPreset.brandingEmissiveIntensity,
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
    roughness: 0.74,
    metalness: 0.02,
    clearcoat: 0,
    sheen: 0,
  }));

  const touchFaceMaterial = decorate(new THREE.MeshPhysicalMaterial({
    color: initialPreset.touchFaceHex,
    roughness: 0.74,
    metalness: 0.02,
    clearcoat: 0,
    sheen: 0,
  }));

  const metallicAccentMaterial = decorate(new THREE.MeshStandardMaterial({
    color: initialPreset.hingeCutHex,
    metalness: initialPreset.hingeCutMetalness,
    roughness: initialPreset.hingeCutRoughness,
  }));

  const leatheretteMaterial = decorate(new THREE.MeshPhysicalMaterial({
    color: initialPreset.leatherHex,
    roughness: 0.78,
    metalness: 0.01,
    sheen: 0.03,
    sheenRoughness: 0.92,
    sheenColor: new THREE.Color(initialPreset.leatherSheenHex),
  }));

  const satinMetalMaterial = decorate(new THREE.MeshStandardMaterial({
    color: initialPreset.metalTrimHex,
    metalness: 0.74,
    roughness: 0.28,
  }));

  const buttonMaterial = decorate(new THREE.MeshStandardMaterial({
    color: initialPreset.buttonHex,
    metalness: 0.03,
    roughness: 0.64,
  }));

  const recessedCavityMaterial = decorate(new THREE.MeshStandardMaterial({
    color: 0x090a0d,
    metalness: 0.06,
    roughness: 0.90,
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
    metalness: 0.0,
    roughness: 0.95,
  }));

  const statusLedMaterial = decorate(new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x2563eb,
    emissiveIntensity: 1.5,
    roughness: 0.25,
    metalness: 0.1,
  }));

  const ownedMaterials = [
    matteShellMaterial,
    touchFaceMaterial,
    metallicAccentMaterial,
    leatheretteMaterial,
    satinMetalMaterial,
    buttonMaterial,
    recessedCavityMaterial,
    micGrilleMaterial,
    usbMetalLinerMaterial,
    acousticScrimMaterial,
    wordmarkMaterial,
    nfcBadgeMaterial,
    statusLedMaterial,
  ];

  const ownedTextures = [
    wordmarkTexture,
    nfcBadgeTexture,
  ];

  const colorTargets = [
    [matteShellMaterial.color, "shell"],
    [touchFaceMaterial.color, "touchFace"],
    [metallicAccentMaterial.color, "hingeCut"],
    [leatheretteMaterial.color, "leather"],
    [leatheretteMaterial.sheenColor, "leatherSheen"],
    [satinMetalMaterial.color, "metalTrim"],
    [micGrilleMaterial.color, "micGrille"],
    [acousticScrimMaterial.color, "scrimTint"],
    [buttonMaterial.color, "button"],
    [wordmarkMaterial.color, "brandingAccent"],
    [wordmarkMaterial.emissive, "brandingEmissive"],
    [nfcBadgeMaterial.color, "nfc"],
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
    metallicAccentMaterial,
    leatheretteMaterial,
    satinMetalMaterial,
    buttonMaterial,
    recessedCavityMaterial,
    micGrilleMaterial,
    usbMetalLinerMaterial,
    acousticScrimMaterial,
    wordmarkMaterial,
    nfcBadgeMaterial,
    statusLedMaterial,
    applyLinearColors,
    dispose,
  };
}
