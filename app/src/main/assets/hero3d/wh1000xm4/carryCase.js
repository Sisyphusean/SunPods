import * as THREE from "three";
import { clampUnitRange } from "./dimensions.js";
import { buildLoftedGeometry, disposeObjectGeometries } from "./geometryUtils.js";
import {
  createFeltColorTexture,
  createFeltScalarTexture,
  createHorizontalSonyWordmarkTexture,
  createWovenFabricColorTexture,
  createWovenFabricScalarTextures,
} from "./textures.js";

const CASE_DIMENSIONS = {
  // True Sony WH-1000XM4 zippered hard-shell travel case: elongated D-oval planform, crisp flat shell plateaus.
  halfWidthX: 0.90,
  halfDepthZ: 1.24,
  seamHeightY: 0.27,
  rearSpineZ: -1.14,
  frontApexZ: 1.18,
  perimeterSampleCount: 160,
  maxLidOpenRadians: THREE.MathUtils.degToRad(156),
};

export const CASE_COLORWAY_PRESETS = {
  black: {
    fabricBaseHex: "#23252a",
    fabricThreadHex: "#31343b",
    feltBaseHex: "#1c1e23",
    feltFiberHex: "#2d3038",
    seamLipHex: 0x16181d,
    zipperTrimHex: 0xc29b6a,
    zipperTeethHex: 0x141519,
  },
  silver: {
    fabricBaseHex: "#bdb5a8",
    fabricThreadHex: "#cec7bc",
    feltBaseHex: "#b2aa9d",
    feltFiberHex: "#c9c2b7",
    seamLipHex: 0x999184,
    zipperTrimHex: 0xc4aa7f,
    zipperTeethHex: 0x8f887d,
  },
  blue: {
    fabricBaseHex: "#223249",
    fabricThreadHex: "#2e4463",
    feltBaseHex: "#1a2739",
    feltFiberHex: "#293c57",
    seamLipHex: 0x152030,
    zipperTrimHex: 0xc4945e,
    zipperTeethHex: 0x141e2d,
  },
  white: {
    fabricBaseHex: "#eceae5",
    fabricThreadHex: "#f7f6f2",
    feltBaseHex: "#e2dfd9",
    feltFiberHex: "#efede8",
    seamLipHex: 0xcac7c0,
    zipperTrimHex: 0xcab07a,
    zipperTeethHex: 0xd0cdc6,
  },
};

function resolveCaseColorwayKey(name) {
  if (name === "midnightBlue") return "blue";
  if (name === "silentWhite") return "white";
  return name;
}

function evaluateCasePerimeterPoint(thetaRadians) {
  const sinTheta = Math.sin(thetaRadians);
  const cosTheta = Math.cos(thetaRadians);
  const dShapeFactor = cosTheta < 0 ? 0.92 : 1.0 + 0.06 * cosTheta;
  const x = CASE_DIMENSIONS.halfWidthX * Math.sign(sinTheta) * Math.pow(Math.abs(sinTheta), 0.92);
  const z = CASE_DIMENSIONS.halfDepthZ * Math.sign(cosTheta) * Math.pow(Math.abs(cosTheta), 0.96) * dShapeFactor;
  return new THREE.Vector2(x, z);
}

function buildCasePerimeterPoints(sampleCount) {
  const perimeterPoints = [];
  for (let sampleIndex = 0; sampleIndex < sampleCount; sampleIndex += 1) {
    const thetaRadians = (sampleIndex / sampleCount) * Math.PI * 2;
    perimeterPoints.push(evaluateCasePerimeterPoint(thetaRadians));
  }
  return perimeterPoints;
}

function createLoftedShellGeometry(perimeterPoints, profileRings, closeBottom = false, closeTop = false, reverseNormals = false) {
  const ringCount = profileRings.length - 1;
  const segmentCount = perimeterPoints.length;
  const bottomCenter = closeBottom ? [0, profileRings[0].heightY, 0] : null;
  const topCenter = closeTop ? [0, profileRings[ringCount].heightY, 0] : null;

  return buildLoftedGeometry({
    ringCount,
    segmentCount,
    flipWinding: reverseNormals,
    bottomCapCenter: bottomCenter,
    topCapCenter: topCenter,
    fillVertex(ringIndex, segIndex, uCoord, vCoord, positions, uvs) {
      const ringProfile = profileRings[ringIndex];
      const basePt = perimeterPoints[segIndex % segmentCount];
      positions.push(basePt.x * ringProfile.scaleX, ringProfile.heightY, basePt.y * ringProfile.scaleZ);
      uvs.push(uCoord * 4, vCoord * 4);
    },
  });
}

function createPerimeterZipperBandGeometry(perimeterPoints, centerY, radialScale, halfWidth = 0.015) {
  const curvePoints = perimeterPoints.map(
    (pt) => new THREE.Vector3(pt.x * radialScale, centerY, pt.y * radialScale),
  );
  const seamCurve = new THREE.CatmullRomCurve3(curvePoints, true);
  return new THREE.TubeGeometry(seamCurve, perimeterPoints.length, halfWidth, 8, true);
}

function createInteriorYDividerGeometry() {
  // Iconic molded triangular/Y divider island separating earcup and headband pockets inside the XM4 case.
  const dividerShape = new THREE.Shape();
  dividerShape.moveTo(0, -0.34);
  dividerShape.quadraticCurveTo(0.18, -0.20, 0.24, 0.14);
  dividerShape.quadraticCurveTo(0.22, 0.28, 0.06, 0.26);
  dividerShape.quadraticCurveTo(0, 0.16, -0.06, 0.26);
  dividerShape.quadraticCurveTo(-0.22, 0.28, -0.24, 0.14);
  dividerShape.quadraticCurveTo(-0.18, -0.20, 0, -0.34);

  const geo = new THREE.ExtrudeGeometry(dividerShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geo.rotateX(Math.PI / 2);
  return geo;
}

function createZipperPullTab(trimMaterial, darkMaterial, wordmarkTexture) {
  const pullGroup = new THREE.Group();
  pullGroup.name = "carryCaseZipperPull";

  // Compact low-profile slider head + flat-tucked SONY zipper tab hugging the perimeter seam.
  const sliderBody = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.032, 0.040), darkMaterial);
  const pullPlateGeo = new THREE.BoxGeometry(0.082, 0.010, 0.048);
  const pullPlate = new THREE.Mesh(pullPlateGeo, trimMaterial);
  pullPlate.position.set(0.056, -0.010, 0);
  pullPlate.rotation.z = -0.35;

  const wordmarkMat = new THREE.MeshStandardMaterial({
    map: wordmarkTexture,
    color: trimMaterial.color,
    transparent: true,
    alphaTest: 0.1,
    roughness: 0.35,
    metalness: 0.55,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const logoPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.062, 0.022), wordmarkMat);
  logoPlane.rotation.x = -Math.PI / 2;
  logoPlane.position.set(0.056, -0.004, 0);
  logoPlane.rotation.y = 0;

  pullGroup.add(sliderBody, pullPlate, logoPlane);
  return { pullGroup, wordmarkMat };
}

export function createCarryCaseModel(initialColorway = "black", options = {}) {
  let activeColorway = resolveCaseColorwayKey(initialColorway);
  if (!(activeColorway in CASE_COLORWAY_PRESETS)) {
    throw new RangeError(`Unknown WH-1000XM4 carry case colorway "${initialColorway}".`);
  }

  const rootGroup = new THREE.Group();
  rootGroup.name = "wh1000xm4CarryCase";

  const wovenScalars = createWovenFabricScalarTextures();
  const feltBumpTexture = createFeltScalarTexture();
  const zipperLogoTex = createHorizontalSonyWordmarkTexture("#ffffff");

  const wovenColorCache = new Map();
  const feltColorCache = new Map();

  function getFinishTextures(colorwayKey) {
    if (!wovenColorCache.has(colorwayKey)) {
      const preset = CASE_COLORWAY_PRESETS[colorwayKey];
      wovenColorCache.set(colorwayKey, createWovenFabricColorTexture(preset.fabricBaseHex, preset.fabricThreadHex));
      feltColorCache.set(colorwayKey, createFeltColorTexture(preset.feltBaseHex, preset.feltFiberHex));
    }
    return {
      wovenColor: wovenColorCache.get(colorwayKey),
      feltColor: feltColorCache.get(colorwayKey),
    };
  }

  const initialPreset = CASE_COLORWAY_PRESETS[activeColorway];
  const initialTextures = getFinishTextures(activeColorway);
  const decorate = typeof options.decorateMaterial === "function" ? options.decorateMaterial : (m) => m;

  const wovenFabricMaterial = decorate(new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: initialTextures.wovenColor,
    bumpMap: wovenScalars.bumpTexture,
    bumpScale: 0.0042,
    roughnessMap: wovenScalars.roughnessTexture,
    roughness: 0.90,
    metalness: 0.02,
    sheen: 0.14,
    sheenRoughness: 0.88,
    transparent: true,
    opacity: 1,
  }));

  const interiorFeltMaterial = decorate(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: initialTextures.feltColor,
    bumpMap: feltBumpTexture,
    bumpScale: 0.0032,
    roughness: 0.94,
    metalness: 0.0,
    transparent: true,
    opacity: 1,
  }));

  const seamLipMaterial = decorate(new THREE.MeshStandardMaterial({
    color: initialPreset.seamLipHex,
    roughness: 0.72,
    metalness: 0.06,
    transparent: true,
    opacity: 1,
  }));

  const zipperTeethMaterial = decorate(new THREE.MeshStandardMaterial({
    color: initialPreset.zipperTeethHex,
    roughness: 0.58,
    metalness: 0.18,
    transparent: true,
    opacity: 1,
  }));

  const zipperTrimMaterial = decorate(new THREE.MeshStandardMaterial({
    color: initialPreset.zipperTrimHex,
    roughness: 0.28,
    metalness: 0.76,
    transparent: true,
    opacity: 1,
  }));

  const perimeterPoints = buildCasePerimeterPoints(CASE_DIMENSIONS.perimeterSampleCount);

  const lowerOuterProfiles = [
    { scaleX: 0.001, scaleZ: 0.001, heightY: 0.012 },
    { scaleX: 0.34, scaleZ: 0.34, heightY: 0.014 },
    { scaleX: 0.62, scaleZ: 0.62, heightY: 0.020 },
    { scaleX: 0.84, scaleZ: 0.84, heightY: 0.036 },
    { scaleX: 0.945, scaleZ: 0.945, heightY: 0.076 },
    { scaleX: 0.992, scaleZ: 0.992, heightY: 0.158 },
    { scaleX: 1.0, scaleZ: 1.0, heightY: CASE_DIMENSIONS.seamHeightY - 0.014 },
    { scaleX: 0.972, scaleZ: 0.972, heightY: CASE_DIMENSIONS.seamHeightY - 0.004 },
    { scaleX: 0.950, scaleZ: 0.950, heightY: CASE_DIMENSIONS.seamHeightY - 0.004 },
  ];
  const lowerShellMesh = new THREE.Mesh(
    createLoftedShellGeometry(perimeterPoints, lowerOuterProfiles, false, false, true),
    wovenFabricMaterial,
  );
  lowerShellMesh.name = "carryCaseLowerShell";

  const lowerInnerProfiles = [
    { scaleX: 0.950, scaleZ: 0.950, heightY: CASE_DIMENSIONS.seamHeightY - 0.004 },
    { scaleX: 0.940, scaleZ: 0.940, heightY: 0.17 },
    { scaleX: 0.915, scaleZ: 0.915, heightY: 0.065 },
    { scaleX: 0.84, scaleZ: 0.84, heightY: 0.04 },
  ];
  const lowerInnerWallMesh = new THREE.Mesh(
    createLoftedShellGeometry(perimeterPoints, lowerInnerProfiles, false, false),
    interiorFeltMaterial,
  );
  lowerInnerWallMesh.name = "carryCaseLowerInnerWall";

  const lowerZipperTrackMesh = new THREE.Mesh(
    createPerimeterZipperBandGeometry(perimeterPoints, CASE_DIMENSIONS.seamHeightY - 0.008, 0.998, 0.012),
    zipperTeethMaterial,
  );
  lowerZipperTrackMesh.name = "carryCaseLowerZipperTrack";

  // Interior tray & signature XM4 Y-divider island.
  const interiorTrayGroup = new THREE.Group();
  interiorTrayGroup.name = "carryCaseInteriorTray";

  const trayGeo = new THREE.CylinderGeometry(0.82, 0.80, 0.022, 48);
  trayGeo.scale(1.0, 1, 1.32);
  const baseTrayMesh = new THREE.Mesh(trayGeo, interiorFeltMaterial);
  baseTrayMesh.position.y = 0.052;

  const yDividerMesh = new THREE.Mesh(createInteriorYDividerGeometry(), interiorFeltMaterial);
  yDividerMesh.position.set(0, 0.125, 0.04);
  yDividerMesh.scale.set(0.68, 0.42, 0.68);
  yDividerMesh.name = "carryCaseYDivider";

  interiorTrayGroup.add(baseTrayMesh, yDividerMesh);

  // Subtle flat fabric hanging loop tab tucked flush at rear-right spine seam.
  const loopGeo = new THREE.TorusGeometry(0.055, 0.012, 8, 20, Math.PI * 1.15);
  const sideLoopMesh = new THREE.Mesh(loopGeo, seamLipMaterial);
  sideLoopMesh.position.set(0.76, CASE_DIMENSIONS.seamHeightY, CASE_DIMENSIONS.rearSpineZ * 0.56);
  sideLoopMesh.rotation.set(Math.PI / 2, 0, -Math.PI * 0.42);
  sideLoopMesh.name = "carryCaseSideRibbonLoop";

  const spineHingeMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.52, 12), wovenFabricMaterial);
  spineHingeMesh.rotation.z = Math.PI / 2;
  spineHingeMesh.position.set(0, CASE_DIMENSIONS.seamHeightY, CASE_DIMENSIONS.rearSpineZ + 0.06);
  spineHingeMesh.name = "carryCaseRearSpineHinge";

  const { pullGroup: zipperPullGroup, wordmarkMat: zipperPullLogoMat } = createZipperPullTab(
    zipperTrimMaterial,
    zipperTeethMaterial,
    zipperLogoTex,
  );
  const pullPos = evaluateCasePerimeterPoint(Math.PI * 0.30);
  zipperPullGroup.position.set(pullPos.x * 0.995, CASE_DIMENSIONS.seamHeightY, pullPos.y * 0.995);
  zipperPullGroup.rotation.set(0, -Math.PI * 0.22, -0.10);

  const lidPivot = new THREE.Group();
  lidPivot.name = "carryCaseLidPivot";
  lidPivot.position.set(0, CASE_DIMENSIONS.seamHeightY, CASE_DIMENSIONS.rearSpineZ + 0.06);

  const lidLocalOffsetGroup = new THREE.Group();
  lidLocalOffsetGroup.position.set(0, -CASE_DIMENSIONS.seamHeightY, -(CASE_DIMENSIONS.rearSpineZ + 0.06));
  lidPivot.add(lidLocalOffsetGroup);

  // Crisp flat-crowned upper lid with rounded hard-shell shoulder bevels.
  const upperShellProfiles = [
    { scaleX: 0.950, scaleZ: 0.950, heightY: CASE_DIMENSIONS.seamHeightY + 0.004 },
    { scaleX: 0.972, scaleZ: 0.972, heightY: CASE_DIMENSIONS.seamHeightY + 0.004 },
    { scaleX: 1.0, scaleZ: 1.0, heightY: CASE_DIMENSIONS.seamHeightY + 0.014 },
    { scaleX: 0.992, scaleZ: 0.992, heightY: 0.405 },
    { scaleX: 0.945, scaleZ: 0.945, heightY: 0.488 },
    { scaleX: 0.84, scaleZ: 0.84, heightY: 0.528 },
    { scaleX: 0.62, scaleZ: 0.62, heightY: 0.544 },
    { scaleX: 0.34, scaleZ: 0.34, heightY: 0.550 },
    { scaleX: 0.001, scaleZ: 0.001, heightY: 0.552 },
  ];
  const upperShellMesh = new THREE.Mesh(
    createLoftedShellGeometry(perimeterPoints, upperShellProfiles, false, false),
    wovenFabricMaterial,
  );
  upperShellMesh.name = "carryCaseUpperShell";

  const upperZipperTrackMesh = new THREE.Mesh(
    createPerimeterZipperBandGeometry(perimeterPoints, CASE_DIMENSIONS.seamHeightY + 0.008, 0.998, 0.012),
    zipperTeethMaterial,
  );
  upperZipperTrackMesh.name = "carryCaseUpperZipperTrack";

  const lidInnerLinerProfiles = [
    { scaleX: 0.950, scaleZ: 0.950, heightY: CASE_DIMENSIONS.seamHeightY + 0.004 },
    { scaleX: 0.930, scaleZ: 0.930, heightY: 0.415 },
    { scaleX: 0.85, scaleZ: 0.85, heightY: 0.485 },
    { scaleX: 0.68, scaleZ: 0.68, heightY: 0.512 },
    { scaleX: 0.42, scaleZ: 0.42, heightY: 0.520 },
    { scaleX: 0.001, scaleZ: 0.001, heightY: 0.522 },
  ];
  const lidInnerLinerGeometry = createLoftedShellGeometry(perimeterPoints, lidInnerLinerProfiles, false, false);
  const linerIndexAttr = lidInnerLinerGeometry.getIndex();
  for (let idx = 0; idx < linerIndexAttr.count; idx += 3) {
    const tmp = linerIndexAttr.getX(idx + 1);
    linerIndexAttr.setX(idx + 1, linerIndexAttr.getX(idx + 2));
    linerIndexAttr.setX(idx + 2, tmp);
  }
  lidInnerLinerGeometry.computeVertexNormals();
  const lidInnerLinerMesh = new THREE.Mesh(lidInnerLinerGeometry, interiorFeltMaterial);
  lidInnerLinerMesh.name = "carryCaseLidFeltLiner";

  lidLocalOffsetGroup.add(upperShellMesh, upperZipperTrackMesh, lidInnerLinerMesh);

  const caseMaterials = [
    wovenFabricMaterial,
    interiorFeltMaterial,
    seamLipMaterial,
    zipperTeethMaterial,
    zipperTrimMaterial,
    zipperPullLogoMat,
  ];
  zipperPullLogoMat.transparent = true;

  rootGroup.add(
    lowerShellMesh,
    lowerInnerWallMesh,
    lowerZipperTrackMesh,
    interiorTrayGroup,
    sideLoopMesh,
    spineHingeMesh,
    zipperPullGroup,
    lidPivot,
  );

  let currentOpenAmount = -1;
  function setOpenAmount(openRatio) {
    const clampedOpenRatio = clampUnitRange(openRatio);
    if (Math.abs(clampedOpenRatio - currentOpenAmount) < 1e-6) return;
    currentOpenAmount = clampedOpenRatio;
    lidPivot.rotation.x = -clampedOpenRatio * CASE_DIMENSIONS.maxLidOpenRadians;
    // Slide zipper pull gently toward the rear corner when opening.
    const theta = THREE.MathUtils.lerp(Math.PI * 0.30, Math.PI * 0.82, clampUnitRange(clampedOpenRatio * 2.2));
    const pt = evaluateCasePerimeterPoint(theta);
    zipperPullGroup.position.set(pt.x * 1.02, CASE_DIMENSIONS.seamHeightY + 0.004, pt.y * 1.02);
    zipperPullGroup.rotation.y = -theta + 0.4;
  }

  function setColorTarget(colorwayName) {
    const key = resolveCaseColorwayKey(colorwayName);
    if (!(key in CASE_COLORWAY_PRESETS) || key === activeColorway) return;
    activeColorway = key;
    const { wovenColor, feltColor } = getFinishTextures(key);
    wovenFabricMaterial.map = wovenColor;
    interiorFeltMaterial.map = feltColor;
  }

  function applyLinearColors(f) {
    const set = (c, a) => c.setRGB(a[0], a[1], a[2]);
    if (f.caseSeam) set(seamLipMaterial.color, f.caseSeam);
    if (f.zipperTrim) {
      set(zipperTrimMaterial.color, f.zipperTrim);
      set(zipperPullLogoMat.color, f.zipperTrim);
    }
    if (f.zipperTeeth) set(zipperTeethMaterial.color, f.zipperTeeth);
  }

  let currentOpacity = 1;
  function setOpacity(alpha) {
    const clamped = clampUnitRange(alpha);
    if (Math.abs(clamped - currentOpacity) < 1e-4) return;
    currentOpacity = clamped;
    const isSolid = clamped >= 0.999;
    for (const mat of caseMaterials) {
      mat.depthWrite = isSolid;
      mat.opacity = clamped;
    }
  }

  function getSeatedHeadphonePose() {
    // Rotate headband crown toward +X inside the elongated oval tray so folded earcups fill the center pocket cleanly.
    return {
      position: new THREE.Vector3(-0.74, 0.22, 0.04),
      rotation: new THREE.Euler(-Math.PI / 2, 0, -Math.PI / 2, "XYZ"),
    };
  }

  function dispose() {
    disposeObjectGeometries(rootGroup);
    wovenScalars.bumpTexture.dispose();
    wovenScalars.roughnessTexture.dispose();
    feltBumpTexture.dispose();
    zipperLogoTex.dispose();
    for (const tex of wovenColorCache.values()) tex.dispose();
    for (const tex of feltColorCache.values()) tex.dispose();
    wovenColorCache.clear();
    feltColorCache.clear();
    for (const mat of caseMaterials) {
      mat.dispose();
    }
  }

  setOpenAmount(0);

  return {
    rootGroup,
    setOpenAmount,
    setColorTarget,
    applyLinearColors,
    setOpacity,
    getSeatedHeadphonePose,
    dispose,
  };
}
