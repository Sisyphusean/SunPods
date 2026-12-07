import * as THREE from "three";
import { clampUnitRange } from "./dimensions.js";
import { buildLoftedGeometry, createStadiumShape, disposeObjectGeometries } from "./geometryUtils.js";
import {
  createFeltColorTexture,
  createFeltScalarTexture,
  createHorizontalSonyWordmarkTexture,
  createWovenFabricColorTexture,
  createWovenFabricScalarTextures,
} from "./textures.js";

const CASE_DIMENSIONS = {
  // True Sony WH-1000XM4 zippered hard-shell travel case: vertical oval (1.15 x 1.38, W/H=0.83), flat-open lid.
  halfWidthX: 1.15,
  halfDepthZ: 1.38,
  seamHeightY: 0.27,
  rearSpineZ: -1.38,
  frontApexZ: 1.38,
  perimeterSampleCount: 160,
  maxLidOpenRadians: 3.06,
};

const CASE_CABLE_HEX = {
  black: 0x36373b,
  silver: 0xbcb4a6,
  blue: 0x253650,
  white: 0xe0ddd6,
};

export const CASE_COLORWAY_PRESETS = {
  black: {
    fabricBaseHex: "#444548",
    fabricThreadHex: "#55565a",
    feltBaseHex: "#424347",
    feltFiberHex: "#58595e",
    seamLipHex: 0x26272a,
    zipperTrimHex: 0xe6be72,
    zipperTeethHex: 0x303135,
  },
  silver: {
    fabricBaseHex: "#a69c8e",
    fabricThreadHex: "#c2b8aa",
    feltBaseHex: "#968d7f",
    feltFiberHex: "#b4ab9c",
    seamLipHex: 0x908779,
    zipperTrimHex: 0xd8b268,
    zipperTeethHex: 0x847c6f,
  },
  blue: {
    fabricBaseHex: "#223249",
    fabricThreadHex: "#2e4463",
    feltBaseHex: "#1f2e43",
    feltFiberHex: "#314663",
    seamLipHex: 0x1f2f46,
    zipperTrimHex: 0xc69862,
    zipperTeethHex: 0x192638,
  },
  white: {
    fabricBaseHex: "#eceae5",
    fabricThreadHex: "#f7f6f2",
    feltBaseHex: "#e2dfd9",
    feltFiberHex: "#efede8",
    seamLipHex: 0xd4d1ca,
    zipperTrimHex: 0xcbb27d,
    zipperTeethHex: 0xcac7c0,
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
  const dShapeFactor = 1.0;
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

function createPerimeterZipperBandGeometry(perimeterPoints, centerY, radialScale, halfWidth = 0.012) {
  const curvePoints = perimeterPoints.map(
    (pt) => new THREE.Vector3(pt.x * radialScale, centerY, pt.y * radialScale),
  );
  const seamCurve = new THREE.CatmullRomCurve3(curvePoints, true);
  return new THREE.TubeGeometry(seamCurve, perimeterPoints.length, halfWidth, 10, true);
}

function createMoldedDividerWallGeometry(
  controlPointsXZ,
  {
    floorY = 0.074,
    wallHeight = 0.138,
    baseHalfWidth = 0.095,
    topHalfWidth = 0.036,
    lengthSteps = 44,
    startTaper = 0.0,
    endTaper = 0.0,
    widthScaleFn = null,
    heightScaleFn = null,
  } = {},
) {
  // Vacuum-formed thermoformed felt island: wide concave floor skirt blending smoothly into a soft-shouldered dome crest.
  const curvePts = controlPointsXZ.map(([x, z]) => new THREE.Vector3(x, floorY, z));
  const spineCurve = new THREE.CatmullRomCurve3(curvePts, false, "centripetal", 0.5);

  const crossSection = [
    { side: -1.58, hFrac: -0.02 },
    { side: -1.32, hFrac: 0.04 },
    { side: -1.08, hFrac: 0.16 },
    { side: -0.88, hFrac: 0.38 },
    { side: -0.70, hFrac: 0.64 },
    { side: -0.50, hFrac: 0.85 },
    { side: -0.28, hFrac: 0.96 },
    { side: 0.0, hFrac: 1.0 },
    { side: 0.28, hFrac: 0.96 },
    { side: 0.50, hFrac: 0.85 },
    { side: 0.70, hFrac: 0.64 },
    { side: 0.88, hFrac: 0.38 },
    { side: 1.08, hFrac: 0.16 },
    { side: 1.32, hFrac: 0.04 },
    { side: 1.58, hFrac: -0.02 },
  ];

  const center = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const lateral = new THREE.Vector3();
  const upAxis = new THREE.Vector3(0, 1, 0);

  return buildLoftedGeometry({
    ringCount: lengthSteps,
    segmentCount: crossSection.length - 1,
    flipWinding: true,
    fillVertex(ringIndex, segIndex, uCoord, vCoord, positions, uvs) {
      spineCurve.getPointAt(vCoord, center);
      spineCurve.getTangentAt(vCoord, tangent).normalize();
      lateral.crossVectors(upAxis, tangent).normalize();

      let heightFactor = heightScaleFn ? heightScaleFn(vCoord) : 1.0;
      if (startTaper > 0 && vCoord < startTaper) {
        const t = vCoord / startTaper;
        heightFactor *= Math.pow(Math.sin(t * Math.PI * 0.5), 0.72);
      }
      if (endTaper > 0 && vCoord > 1 - endTaper) {
        const t = (1 - vCoord) / endTaper;
        heightFactor *= Math.pow(Math.sin(t * Math.PI * 0.5), 0.72);
      }

      const endRound =
        (startTaper > 0 && vCoord < startTaper ? 0.68 + 0.32 * Math.sin((vCoord / startTaper) * Math.PI * 0.5) : 1.0) *
        (endTaper > 0 && vCoord > 1 - endTaper ? 0.68 + 0.32 * Math.sin(((1 - vCoord) / endTaper) * Math.PI * 0.5) : 1.0);
      const widthScale = (widthScaleFn ? widthScaleFn(vCoord) : 1.0) * endRound;
      const profile = crossSection[segIndex];
      const hFrac = Math.max(0, profile.hFrac);
      const halfW = THREE.MathUtils.lerp(baseHalfWidth, topHalfWidth, hFrac) * widthScale;
      const offset = profile.side * halfW * (0.76 + 0.24 * heightFactor);
      const y = floorY + profile.hFrac * wallHeight * heightFactor;

      positions.push(center.x + lateral.x * offset, y, center.z + lateral.z * offset);
      uvs.push(uCoord * 2, vCoord * 6);
    },
  });
}

function createCoiledCableMeshGroup(cableMaterial, keeperMaterial) {
  const cableGroup = new THREE.Group();
  cableGroup.name = "carryCasePocketCable";

  const loopSpecs = [
    { rx: 0.140, rz: 0.072, y: 0.088, r: 0.0085 },
    { rx: 0.118, rz: 0.056, y: 0.091, r: 0.0085 },
    { rx: 0.096, rz: 0.040, y: 0.094, r: 0.0085 },
    { rx: 0.074, rz: 0.024, y: 0.097, r: 0.0080 },
  ];

  const sampleCount = 64;
  for (let i = 0; i < loopSpecs.length; i += 1) {
    const spec = loopSpecs[i];
    const curvePts = [];
    for (let s = 0; s < sampleCount; s += 1) {
      const t = (s / sampleCount) * Math.PI * 2;
      const cosT = Math.cos(t);
      const sinT = Math.sin(t);
      const px = spec.rx * Math.sign(cosT) * Math.pow(Math.abs(cosT), 0.88);
      const pz = spec.rz * Math.sign(sinT) * Math.pow(Math.abs(sinT), 0.88);
      curvePts.push(new THREE.Vector3(px, spec.y, pz));
    }
    const curve = new THREE.CatmullRomCurve3(curvePts, true, "centripetal", 0.5);
    const loopMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 72, spec.r, 12, true), cableMaterial);
    loopMesh.name = `carryCasePocketCableLoop${i}`;
    cableGroup.add(loopMesh);
  }

  // Subtle folded keeper band resting below the coiled cable in the pocket (visible in S_08 / B_09).
  const strapShape = createStadiumShape(0.24, 0.048, true);
  const strapGeo = new THREE.ExtrudeGeometry(strapShape, {
    depth: 0.015,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 16,
  });
  strapGeo.rotateX(-Math.PI / 2);
  const strapMesh = new THREE.Mesh(strapGeo, keeperMaterial);
  strapMesh.position.set(0.01, 0.082, 0.092);
  strapMesh.rotation.y = 0.16;
  strapMesh.name = "carryCasePocketCableKeeper";
  cableGroup.add(strapMesh);

  cableGroup.position.set(-0.46, 0, 0.80);
  cableGroup.rotation.y = 0.40;
  return cableGroup;
}

function createAirplaneAdapterMeshGroup(adapterMaterial, prongMaterial) {
  const adapterGroup = new THREE.Group();
  adapterGroup.name = "carryCasePocketAdapter";

  // Compact matte-charcoal beveled dual-prong airplane plug tucked in the triangular pocket apex (S_08 / B_09).
  const bodyShape = new THREE.Shape();
  const hw = 0.052;
  const hd = 0.044;
  const cr = 0.011;
  bodyShape.moveTo(-hw + cr, -hd);
  bodyShape.lineTo(hw - cr, -hd);
  bodyShape.quadraticCurveTo(hw, -hd, hw, -hd + cr);
  bodyShape.lineTo(hw, hd - cr);
  bodyShape.quadraticCurveTo(hw, hd, hw - cr, hd);
  bodyShape.lineTo(-hw + cr, hd);
  bodyShape.quadraticCurveTo(-hw, hd, -hw, hd - cr);
  bodyShape.lineTo(-hw, -hd + cr);
  bodyShape.quadraticCurveTo(-hw, -hd, -hw + cr, -hd);

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.040,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 8,
  });
  bodyGeo.rotateX(-Math.PI / 2);
  const bodyMesh = new THREE.Mesh(bodyGeo, adapterMaterial);
  bodyMesh.name = "carryCasePocketAdapterBody";
  bodyMesh.position.y = 0.078;
  adapterGroup.add(bodyMesh);

  for (let i = 0; i < 2; i += 1) {
    const offsetZ = i === 0 ? -0.018 : 0.018;
    const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.032, 8), prongMaterial);
    prong.name = `carryCasePocketAdapterProng${i}`;
    prong.rotation.z = Math.PI / 2;
    prong.position.set(hw + 0.014, 0.097, offsetZ);
    adapterGroup.add(prong);
  }

  adapterGroup.position.set(-0.34, 0, 0.58);
  adapterGroup.rotation.y = 0.62;
  return adapterGroup;
}

function createHangingRibbonLoopGeometry() {
  // Flat woven webbing strap (ribbonHalfHeightY = 0.048, ribbonHalfWidthXZ = 0.009) hugging the exterior right-rear rim.
  const loopCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0.64, 0.0, -1.03),
      new THREE.Vector3(0.77, 0.002, -1.01),
      new THREE.Vector3(0.88, 0.003, -0.96),
      new THREE.Vector3(0.92, 0.001, -0.89),
      new THREE.Vector3(0.90, -0.002, -0.84),
      new THREE.Vector3(0.83, -0.003, -0.84),
      new THREE.Vector3(0.74, -0.001, -0.90),
    ],
    false,
    "centripetal",
    0.5,
  );

  const lengthSteps = 44;
  const radialSteps = 14;
  const ribbonHalfWidthXZ = 0.009;
  const ribbonHalfHeightY = 0.048;
  const center = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const outward = new THREE.Vector3();
  const upAxis = new THREE.Vector3(0, 1, 0);

  return buildLoftedGeometry({
    ringCount: lengthSteps,
    segmentCount: radialSteps,
    flipWinding: true,
    fillVertex(_r, _s, uCoord, vCoord, positions, uvs) {
      loopCurve.getPointAt(vCoord, center);
      loopCurve.getTangentAt(vCoord, tangent).normalize();
      outward.crossVectors(tangent, upAxis).normalize();

      const phi = uCoord * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);
      // Rounded flat grosgrain ribbon cross-section (wider vertically so top-down shows crisp woven band edge).
      const localN = Math.sign(cosP) * Math.pow(Math.abs(cosP), 0.78) * ribbonHalfWidthXZ;
      const localY = Math.sign(sinP) * Math.pow(Math.abs(sinP), 0.72) * ribbonHalfHeightY;

      positions.push(
        center.x + outward.x * localN,
        center.y + localY,
        center.z + outward.z * localN,
      );
      uvs.push(uCoord * 2, vCoord * 8);
    },
  });
}

function createZipperPullTab(trimMaterial, darkMaterial, wordmarkTexture) {
  const pullGroup = new THREE.Group();
  pullGroup.name = "carryCaseZipperPull";

  // Dark underside track shoe riding on the zipper coil.
  const trackShoe = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.022, 0.056), darkMaterial);
  trackShoe.position.set(0, -0.008, 0);

  // Satin champagne-gold tapered trapezoidal slider body matching Sony's WH-1000XM4 hardware.
  const sliderShape = new THREE.Shape();
  sliderShape.moveTo(-0.048, -0.036);
  sliderShape.lineTo(0.044, -0.026);
  sliderShape.quadraticCurveTo(0.056, 0, 0.044, 0.026);
  sliderShape.lineTo(-0.048, 0.036);
  sliderShape.quadraticCurveTo(-0.058, 0, -0.048, -0.036);

  const sliderGeo = new THREE.ExtrudeGeometry(sliderShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 10,
  });
  sliderGeo.rotateX(-Math.PI / 2);
  sliderGeo.translate(0, -0.004, 0);
  const sliderBody = new THREE.Mesh(sliderGeo, trimMaterial);

  // Gold hinge bail bridging the slider to the flat SONY pull tab.
  const bailMesh = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.007, 8, 16), trimMaterial);
  bailMesh.rotation.x = Math.PI / 2;
  bailMesh.position.set(0.054, 0.008, 0);

  // Articulated pull tab pivot so the tab hugs the seam when closed and lies flat facing UP when open.
  const pullTabPivot = new THREE.Group();
  pullTabPivot.name = "carryCaseZipperTabPivot";
  pullTabPivot.position.set(0.062, 0.008, 0);

  // Sculpted rounded stadium pull tab matching B_09 / S_08 proportions (~0.215 long x 0.088 wide).
  const tabLength = 0.215;
  const tabWidth = 0.088;
  const tabShape = createStadiumShape(tabLength, tabWidth, true);
  const tabGeo = new THREE.ExtrudeGeometry(tabShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.0045,
    bevelSize: 0.0045,
    bevelSegments: 3,
    curveSegments: 16,
  });
  tabGeo.rotateX(-Math.PI / 2);
  tabGeo.translate(0.006 + tabLength * 0.5, -0.007, 0);
  const pullPlate = new THREE.Mesh(tabGeo, trimMaterial);

  // Engraved dark-bronze SONY wordmark stamped onto both top and bottom tab faces for high legibility.
  const engravedColor = trimMaterial.color.clone().multiplyScalar(0.36);
  const wordmarkMat = new THREE.MeshStandardMaterial({
    map: wordmarkTexture,
    color: engravedColor,
    transparent: true,
    alphaTest: 0.1,
    roughness: 0.55,
    metalness: 0.35,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const logoTop = new THREE.Mesh(new THREE.PlaneGeometry(0.165, 0.056), wordmarkMat);
  logoTop.rotation.set(-Math.PI / 2, 0, Math.PI);
  logoTop.position.set(0.006 + tabLength * 0.52, 0.0122, 0);

  const logoBottom = new THREE.Mesh(new THREE.PlaneGeometry(0.165, 0.056), wordmarkMat);
  logoBottom.rotation.set(Math.PI / 2, 0, Math.PI);
  logoBottom.position.set(0.006 + tabLength * 0.52, -0.0122, 0);

  pullTabPivot.add(pullPlate, logoTop, logoBottom);
  pullGroup.add(trackShoe, sliderBody, bailMesh, pullTabPivot);
  return { pullGroup, pullTabPivot, wordmarkMat };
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
    bumpScale: 0.0036,
    roughness: 0.92,
    metalness: 0.0,
    transparent: true,
    opacity: 1,
  }));

  const seamLipMaterial = decorate(new THREE.MeshStandardMaterial({
    color: initialPreset.seamLipHex,
    bumpMap: wovenScalars.bumpTexture,
    bumpScale: 0.0024,
    roughness: 0.84,
    metalness: 0.02,
    transparent: true,
    opacity: 1,
  }));

  const zipperTeethMaterial = decorate(new THREE.MeshStandardMaterial({
    color: initialPreset.zipperTeethHex,
    roughness: 0.68,
    metalness: 0.12,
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

  const pocketCableMaterial = decorate(new THREE.MeshStandardMaterial({
    color: CASE_CABLE_HEX[activeColorway],
    roughness: 0.72,
    metalness: 0.04,
    transparent: true,
    opacity: 1,
  }));

  const pocketAdapterMaterial = decorate(new THREE.MeshStandardMaterial({
    color: 0x2e2f33,
    roughness: 0.70,
    metalness: 0.06,
    transparent: true,
    opacity: 1,
  }));

  const pocketProngMaterial = decorate(new THREE.MeshStandardMaterial({
    color: 0x868991,
    roughness: 0.36,
    metalness: 0.72,
    transparent: true,
    opacity: 1,
  }));

  const perimeterPoints = buildCasePerimeterPoints(CASE_DIMENSIONS.perimeterSampleCount);

  // Lower outer shell: keep reverseNormals = false so the closed bottom stays uniformly matte with zero shading bands.
  // Smooth multi-ring fabric-wrapped corded piping roll bridges the outer wall cleanly into the inner felt rim.
  const lowerOuterProfiles = [
    { scaleX: 0.001, scaleZ: 0.001, heightY: 0.012 },
    { scaleX: 0.34, scaleZ: 0.34, heightY: 0.014 },
    { scaleX: 0.62, scaleZ: 0.62, heightY: 0.020 },
    { scaleX: 0.84, scaleZ: 0.84, heightY: 0.036 },
    { scaleX: 0.945, scaleZ: 0.945, heightY: 0.076 },
    { scaleX: 0.992, scaleZ: 0.992, heightY: 0.158 },
    { scaleX: 1.000, scaleZ: 1.000, heightY: CASE_DIMENSIONS.seamHeightY - 0.026 },
    { scaleX: 1.003, scaleZ: 1.003, heightY: CASE_DIMENSIONS.seamHeightY - 0.014 },
    { scaleX: 0.994, scaleZ: 0.994, heightY: CASE_DIMENSIONS.seamHeightY - 0.005 },
    { scaleX: 0.978, scaleZ: 0.978, heightY: CASE_DIMENSIONS.seamHeightY - 0.002 },
    { scaleX: 0.961, scaleZ: 0.961, heightY: CASE_DIMENSIONS.seamHeightY - 0.004 },
    { scaleX: 0.948, scaleZ: 0.948, heightY: CASE_DIMENSIONS.seamHeightY - 0.010 },
  ];
  const lowerShellMesh = new THREE.Mesh(
    createLoftedShellGeometry(perimeterPoints, lowerOuterProfiles, false, false, false),
    wovenFabricMaterial,
  );
  lowerShellMesh.name = "carryCaseLowerShell";

  // Seamless D-oval lower inner felt wall continuing unbroken across a broad flat tray floor (y ~ 0.074).
  const lowerInnerProfiles = [
    { scaleX: 0.948, scaleZ: 0.948, heightY: CASE_DIMENSIONS.seamHeightY - 0.010 },
    { scaleX: 0.940, scaleZ: 0.940, heightY: 0.198 },
    { scaleX: 0.922, scaleZ: 0.922, heightY: 0.130 },
    { scaleX: 0.885, scaleZ: 0.885, heightY: 0.086 },
    { scaleX: 0.825, scaleZ: 0.825, heightY: 0.075 },
    { scaleX: 0.460, scaleZ: 0.460, heightY: 0.074 },
    { scaleX: 0.001, scaleZ: 0.001, heightY: 0.074 },
  ];
  const lowerInnerWallMesh = new THREE.Mesh(
    createLoftedShellGeometry(perimeterPoints, lowerInnerProfiles, false, false, false),
    interiorFeltMaterial,
  );
  lowerInnerWallMesh.name = "carryCaseLowerInnerWall";

  const lowerPipingMesh = new THREE.Mesh(
    createPerimeterZipperBandGeometry(perimeterPoints, CASE_DIMENSIONS.seamHeightY - 0.005, 0.978, 0.013),
    wovenFabricMaterial,
  );
  lowerPipingMesh.name = "carryCaseLowerPiping";

  const lowerZipperTrackMesh = new THREE.Mesh(
    createPerimeterZipperBandGeometry(perimeterPoints, CASE_DIMENSIONS.seamHeightY - 0.007, 0.996, 0.0075),
    zipperTeethMaterial,
  );
  lowerZipperTrackMesh.name = "carryCaseLowerZipperTrack";

  // Interior vacuum-formed felt tray contours: central vertical Y-divider & bottom-left accessory pocket.
  const interiorTrayGroup = new THREE.Group();
  interiorTrayGroup.name = "carryCaseInteriorTray";

  // Broad plush velvet central vertical Y-divider separating the right cup bay from the bottom-left cable pocket.
  const yDividerMainMesh = new THREE.Mesh(
    createMoldedDividerWallGeometry(
      [
        [-0.22, 0.30],
        [-0.26, 0.44],
        [-0.22, 0.62],
        [-0.14, 0.82],
        [-0.06, 0.98],
      ],
      {
        floorY: 0.074,
        wallHeight: 0.132,
        baseHalfWidth: 0.095,
        topHalfWidth: 0.044,
        lengthSteps: 38,
        startTaper: 0.26,
        endTaper: 0.30,
        widthScaleFn: (v) => 1.08 - 0.16 * v,
      },
    ),
    interiorFeltMaterial,
  );
  yDividerMainMesh.name = "carryCaseYDivider";

  // Left diagonal Y-branch forming the broad plush velvet separator between left cup and cable-and-adapter bay.
  const yDividerLeftBranchMesh = new THREE.Mesh(
    createMoldedDividerWallGeometry(
      [
        [-0.22, 0.32],
        [-0.38, 0.41],
        [-0.56, 0.44],
        [-0.73, 0.41],
      ],
      {
        floorY: 0.074,
        wallHeight: 0.130,
        baseHalfWidth: 0.092,
        topHalfWidth: 0.042,
        lengthSteps: 34,
        startTaper: 0.20,
        endTaper: 0.34,
        widthScaleFn: (v) => 1.08 - 0.16 * v,
      },
    ),
    interiorFeltMaterial,
  );
  yDividerLeftBranchMesh.name = "carryCaseYDividerLeftBranch";

  // Sculpted outer rim contouring the bottom-left cable pocket perimeter strictly inside the 0.92 inner wall.
  const cablePocketRimMesh = new THREE.Mesh(
    createMoldedDividerWallGeometry(
      [
        [-0.68, 0.56],
        [-0.58, 0.79],
        [-0.39, 0.95],
        [-0.16, 1.01],
      ],
      {
        floorY: 0.074,
        wallHeight: 0.052,
        baseHalfWidth: 0.058,
        topHalfWidth: 0.028,
        lengthSteps: 24,
        startTaper: 0.30,
        endTaper: 0.30,
      },
    ),
    interiorFeltMaterial,
  );
  cablePocketRimMesh.name = "carryCaseCablePocketRim";

  const pocketCableGroup = createCoiledCableMeshGroup(pocketCableMaterial, pocketAdapterMaterial);
  const pocketAdapterGroup = createAirplaneAdapterMeshGroup(pocketAdapterMaterial, pocketProngMaterial);

  interiorTrayGroup.add(
    yDividerMainMesh,
    yDividerLeftBranchMesh,
    cablePocketRimMesh,
    pocketCableGroup,
    pocketAdapterGroup,
  );

  // Flat woven webbing carry loop + stitched anchor tab on the exterior right-rear spine edge (B_09 / S_08).
  const sideLoopGroup = new THREE.Group();
  sideLoopGroup.name = "carryCaseSideRibbonLoop";
  const sideLoopStrapMesh = new THREE.Mesh(createHangingRibbonLoopGeometry(), wovenFabricMaterial);
  sideLoopStrapMesh.position.set(0, CASE_DIMENSIONS.seamHeightY + 0.002, 0);
  const anchorTabGeo = new THREE.ExtrudeGeometry(createStadiumShape(0.095, 0.072, true), {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 10,
  });
  anchorTabGeo.rotateX(Math.PI / 2);
  const sideLoopAnchorMesh = new THREE.Mesh(anchorTabGeo, wovenFabricMaterial);
  sideLoopAnchorMesh.name = "carryCaseSideRibbonAnchorTab";
  sideLoopAnchorMesh.position.set(0.69, CASE_DIMENSIONS.seamHeightY + 0.011, -0.96);
  sideLoopAnchorMesh.rotation.y = -0.68;
  sideLoopGroup.add(sideLoopStrapMesh, sideLoopAnchorMesh);
  const sideLoopMesh = sideLoopGroup;

  // Smooth contoured rear gusset hinge (~0.82 chord width) following the rear spine curve with rounded caps.
  const hingePts = [];
  for (let i = 0; i <= 14; i += 1) {
    const theta = THREE.MathUtils.lerp(Math.PI * 0.87, Math.PI * 1.13, i / 14);
    const pt = evaluateCasePerimeterPoint(theta);
    hingePts.push(new THREE.Vector3(pt.x * 0.985, CASE_DIMENSIONS.seamHeightY, pt.y * 0.985));
  }
  const hingeCurve = new THREE.CatmullRomCurve3(hingePts, false, "centripetal", 0.5);
  const spineHingeMesh = new THREE.Mesh(
    new THREE.TubeGeometry(hingeCurve, 28, 0.022, 12, false),
    wovenFabricMaterial,
  );
  spineHingeMesh.name = "carryCaseRearSpineHinge";

  const {
    pullGroup: zipperPullGroup,
    pullTabPivot: zipperPullTabPivot,
    wordmarkMat: zipperPullLogoMat,
  } = createZipperPullTab(
    zipperTrimMaterial,
    zipperTeethMaterial,
    zipperLogoTex,
  );

  const lidPivot = new THREE.Group();
  lidPivot.name = "carryCaseLidPivot";
  lidPivot.position.set(0, CASE_DIMENSIONS.seamHeightY, CASE_DIMENSIONS.rearSpineZ + 0.06);

  const lidLocalOffsetGroup = new THREE.Group();
  lidLocalOffsetGroup.position.set(0, -CASE_DIMENSIONS.seamHeightY, -(CASE_DIMENSIONS.rearSpineZ + 0.06));
  lidPivot.add(lidLocalOffsetGroup);

  // 1:1 lid-to-base width parity: 1.005 upper walls up to 0.415 into flat-crowned dish (heightY = 0.470).
  const upperShellProfiles = [
    { scaleX: 0.948, scaleZ: 0.948, heightY: CASE_DIMENSIONS.seamHeightY + 0.010 },
    { scaleX: 0.961, scaleZ: 0.961, heightY: CASE_DIMENSIONS.seamHeightY + 0.004 },
    { scaleX: 0.978, scaleZ: 0.978, heightY: CASE_DIMENSIONS.seamHeightY + 0.002 },
    { scaleX: 0.994, scaleZ: 0.994, heightY: CASE_DIMENSIONS.seamHeightY + 0.005 },
    { scaleX: 1.005, scaleZ: 1.005, heightY: CASE_DIMENSIONS.seamHeightY + 0.014 },
    { scaleX: 1.005, scaleZ: 1.005, heightY: CASE_DIMENSIONS.seamHeightY + 0.032 },
    { scaleX: 1.005, scaleZ: 1.005, heightY: 0.415 },
    { scaleX: 0.965, scaleZ: 0.965, heightY: 0.448 },
    { scaleX: 0.875, scaleZ: 0.875, heightY: 0.463 },
    { scaleX: 0.680, scaleZ: 0.680, heightY: 0.468 },
    { scaleX: 0.380, scaleZ: 0.380, heightY: 0.470 },
    { scaleX: 0.001, scaleZ: 0.001, heightY: 0.470 },
  ];
  const upperShellMesh = new THREE.Mesh(
    createLoftedShellGeometry(perimeterPoints, upperShellProfiles, false, false, false),
    wovenFabricMaterial,
  );
  upperShellMesh.name = "carryCaseUpperShell";

  const upperPipingMesh = new THREE.Mesh(
    createPerimeterZipperBandGeometry(perimeterPoints, CASE_DIMENSIONS.seamHeightY + 0.005, 0.978, 0.013),
    wovenFabricMaterial,
  );
  upperPipingMesh.name = "carryCaseUpperPiping";

  const upperZipperTrackMesh = new THREE.Mesh(
    createPerimeterZipperBandGeometry(perimeterPoints, CASE_DIMENSIONS.seamHeightY + 0.007, 0.996, 0.0075),
    zipperTeethMaterial,
  );
  upperZipperTrackMesh.name = "carryCaseUpperZipperTrack";

  const lidInnerLinerProfiles = [
    { scaleX: 0.948, scaleZ: 0.948, heightY: CASE_DIMENSIONS.seamHeightY + 0.010 },
    { scaleX: 0.946, scaleZ: 0.946, heightY: 0.388 },
    { scaleX: 0.918, scaleZ: 0.918, heightY: 0.424 },
    { scaleX: 0.840, scaleZ: 0.840, heightY: 0.440 },
    { scaleX: 0.660, scaleZ: 0.660, heightY: 0.445 },
    { scaleX: 0.365, scaleZ: 0.365, heightY: 0.446 },
    { scaleX: 0.001, scaleZ: 0.001, heightY: 0.446 },
  ];
  const lidInnerLinerGeometry = createLoftedShellGeometry(
    perimeterPoints,
    lidInnerLinerProfiles,
    false,
    false,
    true,
  );
  const lidInnerLinerMesh = new THREE.Mesh(lidInnerLinerGeometry, interiorFeltMaterial);
  lidInnerLinerMesh.name = "carryCaseLidFeltLiner";

  lidLocalOffsetGroup.add(upperShellMesh, upperPipingMesh, upperZipperTrackMesh, lidInnerLinerMesh);

  const caseMaterials = [
    wovenFabricMaterial,
    interiorFeltMaterial,
    seamLipMaterial,
    zipperTeethMaterial,
    zipperTrimMaterial,
    zipperPullLogoMat,
    pocketCableMaterial,
    pocketAdapterMaterial,
    pocketProngMaterial,
  ];
  zipperPullLogoMat.transparent = true;

  rootGroup.add(
    lowerShellMesh,
    lowerInnerWallMesh,
    lowerPipingMesh,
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

    // Closed (0): neatly parked along right-front seam (theta = +0.30*PI).
    // Open (>= 0.8): tucked flush beside the left-hinge upper piping lip (theta = -0.91*PI) without jutting past rim.
    const rawTravel = clampUnitRange(clampedOpenRatio / 0.8);
    const travelT = rawTravel * rawTravel * (3 - 2 * rawTravel);
    const theta = THREE.MathUtils.lerp(Math.PI * 0.30, -Math.PI * 0.91, travelT);
    const pt = evaluateCasePerimeterPoint(theta);

    const openPoseT = clampUnitRange((clampedOpenRatio - 0.45) / 0.35);
    const openPoseSmooth = openPoseT * openPoseT * (3 - 2 * openPoseT);

    const radialScale = THREE.MathUtils.lerp(0.998, 0.988, openPoseSmooth);
    const pullY = CASE_DIMENSIONS.seamHeightY + THREE.MathUtils.lerp(0.0, 0.011, openPoseSmooth);
    zipperPullGroup.position.set(pt.x * radialScale, pullY, pt.y * radialScale);

    // Closed: tab trails tangentially along right-front seam; Open: tab tucks neatly along upper-left piping rim.
    const closedRotY = -Math.PI * 0.62;
    const openRotY = -Math.PI + 0.19;
    zipperPullGroup.rotation.set(
      0,
      THREE.MathUtils.lerp(closedRotY, openRotY, travelT),
      THREE.MathUtils.lerp(-0.14, 0.0, openPoseSmooth),
    );
    // Hug the closed seam downward when shut; drape gently over the left rim lip when open.
    zipperPullTabPivot.rotation.set(0, 0, THREE.MathUtils.lerp(-0.52, -0.06, openPoseSmooth));
  }

  function setColorTarget(colorwayName) {
    const key = resolveCaseColorwayKey(colorwayName);
    if (!(key in CASE_COLORWAY_PRESETS) || key === activeColorway) return;
    activeColorway = key;
    const { wovenColor, feltColor } = getFinishTextures(key);
    wovenFabricMaterial.map = wovenColor;
    interiorFeltMaterial.map = feltColor;
    pocketCableMaterial.color.setHex(CASE_CABLE_HEX[key]);
  }

  function applyLinearColors(f) {
    const set = (c, a) => c.setRGB(a[0], a[1], a[2]);
    if (f.caseSeam) set(seamLipMaterial.color, f.caseSeam);
    if (f.zipperTrim) {
      set(zipperTrimMaterial.color, f.zipperTrim);
      zipperPullLogoMat.color.setRGB(
        f.zipperTrim[0] * 0.36,
        f.zipperTrim[1] * 0.36,
        f.zipperTrim[2] * 0.36,
      );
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
    // Seat folded headphones flat (+Y facing up) in left/right bays with open bottom-left accessory pocket.
    return {
      position: new THREE.Vector3(-0.880, 0.379, 0.340),
      rotation: new THREE.Euler(-Math.PI / 2, 0, -1.30, "XYZ"),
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
