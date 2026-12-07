import * as THREE from "three";
import { HEADPHONE_DIMENSIONS } from "./dimensions.js";
import {
  buildLoftedGeometry,
  createStadiumShape,
  evalSuperellipse,
  weldPolarSeamNormals,
} from "./geometryUtils.js";

// Taut sculpted WH-1000XM4 oval housing matching WH-1000XM4_B_01 / B_02:
// cambered oval touch plate -> crisp stepped bevel groove (0.68..0.708) -> taut convex outer shell -> closed inward lip.
const TOUCH_FACE_BOUNDARY_U = 0.68;
const GROOVE_END_U = 0.708;
const TOUCH_FACE_TAPER_RATIO = 0.68;
const TOUCH_FACE_CROWN_DROP = 0.060;

const OUTER_SHELL_DOME_SPLINE = new THREE.SplineCurve([
  new THREE.Vector2(0.708, 0.918),
  new THREE.Vector2(0.768, 0.790),
  new THREE.Vector2(0.836, 0.610),
  new THREE.Vector2(0.905, 0.405),
  new THREE.Vector2(0.962, 0.200),
  new THREE.Vector2(0.992, 0.075),
  new THREE.Vector2(1.000, 0.000),
  new THREE.Vector2(0.992, -0.005),
  new THREE.Vector2(0.965, -0.014),
  new THREE.Vector2(0.920, -0.025),
]);

const OUTER_SHELL_RIM_U = 0.975;
const OUTER_SHELL_RIM_SPLINE_FRACTION = 0.915;

function sampleDomeProfile(radialProgress) {
  const clampedU = THREE.MathUtils.clamp(radialProgress, 0, 1);
  if (clampedU <= TOUCH_FACE_BOUNDARY_U) {
    const touchFraction = clampedU / TOUCH_FACE_BOUNDARY_U;
    return new THREE.Vector2(
      TOUCH_FACE_TAPER_RATIO * touchFraction,
      1.0 - TOUCH_FACE_CROWN_DROP * touchFraction * touchFraction,
    );
  }
  if (clampedU <= GROOVE_END_U) {
    const grooveFraction = (clampedU - TOUCH_FACE_BOUNDARY_U) / (GROOVE_END_U - TOUCH_FACE_BOUNDARY_U);
    const grooveR = THREE.MathUtils.lerp(TOUCH_FACE_TAPER_RATIO, 0.708, grooveFraction);
    const grooveDip = Math.sin(Math.min(1, grooveFraction * 1.15) * Math.PI) * 0.013;
    const grooveBaseY = THREE.MathUtils.lerp(
      1.0 - TOUCH_FACE_CROWN_DROP,
      0.918,
      THREE.MathUtils.smoothstep(grooveFraction, 0.05, 0.70),
    );
    return new THREE.Vector2(grooveR, grooveBaseY - grooveDip);
  }
  const skirtFraction =
    clampedU <= OUTER_SHELL_RIM_U
      ? ((clampedU - GROOVE_END_U) / (OUTER_SHELL_RIM_U - GROOVE_END_U)) *
        OUTER_SHELL_RIM_SPLINE_FRACTION
      : OUTER_SHELL_RIM_SPLINE_FRACTION +
        ((clampedU - OUTER_SHELL_RIM_U) / (1 - OUTER_SHELL_RIM_U)) *
          (1 - OUTER_SHELL_RIM_SPLINE_FRACTION);
  return OUTER_SHELL_DOME_SPLINE.getPointAt(skirtFraction);
}

function evaluateCupPerimeterYZ(sinTheta, cosTheta, scale = 1) {
  const scaledHeightY = HEADPHONE_DIMENSIONS.earcupHalfHeightY * scale;
  const scaledDepthZ = HEADPHONE_DIMENSIONS.earcupHalfDepthZ * scale;
  const cupY = scaledHeightY * sinTheta;
  // Tall Sony egg-oval: sleeker upper temple and gentler chin taper without bottom pear flare.
  const widthTaper =
    1 - 0.045 * Math.max(0, sinTheta) - 0.055 * Math.pow(Math.max(0, -sinTheta), 1.6);
  const cupZ = scaledDepthZ * (cosTheta * widthTaper - 0.014 * sinTheta);
  return { y: cupY, z: cupZ };
}

function evaluateEarcupShellPoint(radialProgress, thetaRadians, sideSign) {
  const splineSample = sampleDomeProfile(radialProgress);
  const sinTheta = Math.sin(thetaRadians);
  const cosTheta = Math.cos(thetaRadians);
  const taperRatio = Math.max(0.002, splineSample.x);
  const perimeter = evaluateCupPerimeterYZ(sinTheta, cosTheta, taperRatio);

  // Sit the touch plate slightly lower so the upper champagne mic sits cleanly between rim and seam.
  const skirtFactor =
    radialProgress <= TOUCH_FACE_BOUNDARY_U
      ? 1
      : 1 - THREE.MathUtils.smoothstep(radialProgress, TOUCH_FACE_BOUNDARY_U, 1);
  const touchLowerOffset = -0.022 * HEADPHONE_DIMENSIONS.earcupHalfHeightY * skirtFactor;

  const cupPointY = perimeter.y + touchLowerOffset;
  const cupPointZ = perimeter.z;
  const cupPointX = sideSign * (0.004 + HEADPHONE_DIMENSIONS.earcupShellThicknessX * splineSample.y);

  return new THREE.Vector3(cupPointX, cupPointY, cupPointZ);
}

function evaluateShellSurfaceFrame(radialProgress, thetaRadians, sideSign) {
  const deltaU = 0.004;
  const deltaTheta = 0.008;
  const centerPoint = evaluateEarcupShellPoint(radialProgress, thetaRadians, sideSign);

  const uForward = evaluateEarcupShellPoint(
    Math.min(1, radialProgress + deltaU),
    thetaRadians,
    sideSign,
  );
  const thetaForward = evaluateEarcupShellPoint(
    radialProgress,
    thetaRadians + deltaTheta,
    sideSign,
  );

  const radialTangent = uForward.sub(centerPoint).normalize();
  const perimeterTangent = thetaForward.sub(centerPoint).normalize();

  const outwardNormal =
    sideSign > 0
      ? new THREE.Vector3().crossVectors(perimeterTangent, radialTangent).normalize()
      : new THREE.Vector3().crossVectors(radialTangent, perimeterTangent).normalize();

  return {
    position: centerPoint,
    normal: outwardNormal,
    perimeterTangent,
  };
}

function buildRadialSliceGeometry(sideSign, uStart, uEnd, ringSteps, radialSegments) {
  const sliceGeometry = buildLoftedGeometry({
    ringCount: ringSteps,
    segmentCount: radialSegments,
    flipWinding: sideSign <= 0,
    fillVertex(_ringIndex, _angleIndex, uCoord, vFraction, positions, uvs) {
      const radialProgress = THREE.MathUtils.lerp(uStart, uEnd, vFraction);
      const surfacePoint = evaluateEarcupShellPoint(radialProgress, uCoord * Math.PI * 2, sideSign);
      positions.push(surfacePoint.x, surfacePoint.y, surfacePoint.z);
      uvs.push(uCoord, radialProgress);
    },
  });
  weldPolarSeamNormals(sliceGeometry, ringSteps, radialSegments);
  return sliceGeometry;
}

function buildTailoredEarpadGeometry(sideSign) {
  // Smooth continuous outer tangent from shell lip to broad flattened head-contact plateau (0.205 depth), zero outer wall ridge.
  const padProfileSpline = new THREE.SplineCurve([
    new THREE.Vector2(0.985, -0.007),
    new THREE.Vector2(0.992, 0.044),
    new THREE.Vector2(0.972, 0.112),
    new THREE.Vector2(0.895, 0.168),
    new THREE.Vector2(0.76, 0.198),
    new THREE.Vector2(0.58, 0.205),
    new THREE.Vector2(0.40, 0.202),
    new THREE.Vector2(0.22, 0.172),
    new THREE.Vector2(0.08, 0.116),
    new THREE.Vector2(0.0, 0.056),
    new THREE.Vector2(-0.03, 0.044),
  ]);

  const padSteps = 32;
  const radialSegments = 120;
  const earpadGeometry = buildLoftedGeometry({
    ringCount: padSteps,
    segmentCount: radialSegments,
    flipWinding: sideSign <= 0,
    fillVertex(_stepIndex, _angleIndex, uCoord, curveProgress, positions, uvs) {
      const samplePoint = padProfileSpline.getPointAt(curveProgress);
      const outerBlend = samplePoint.x;
      const padDepth = samplePoint.y;
      const thetaRadians = uCoord * Math.PI * 2;
      const sinTheta = Math.sin(thetaRadians);
      const cosTheta = Math.cos(thetaRadians);

      const outerPt = evaluateCupPerimeterYZ(sinTheta, cosTheta, 0.985);
      // Smooth ergonomic wedge taper: upper temple tucked behind SONY shoulder with wide smooth ramp (no outer pinch ridge);
      // gentle rear-bottom edge peek behind rear-bottom shell in Side Profile.
      const padDepthScale = 1 - 0.16 * sinTheta;
      const topTuck = Math.pow(Math.max(0, sinTheta), 0.7);
      const tuckRamp = THREE.MathUtils.smoothstep(curveProgress, 0.02, 0.30);
      const rearBottomWeight =
        THREE.MathUtils.smoothstep(-cosTheta, 0.20, 0.70) *
        THREE.MathUtils.smoothstep(0.10, -0.30, sinTheta);
      const rearBottomPeek =
        1 +
        0.028 *
          rearBottomWeight *
          THREE.MathUtils.smoothstep(curveProgress, 0.03, 0.24) *
          (1 - THREE.MathUtils.smoothstep(curveProgress, 0.28, 0.70));
      const outerY = outerPt.y * rearBottomPeek - 0.078 * topTuck * tuckRamp;
      const outerZ = outerPt.z * rearBottomPeek * (1 - 0.15 * topTuck * tuckRamp);
      const innerPt = evalSuperellipse(
        sinTheta,
        cosTheta,
        HEADPHONE_DIMENSIONS.earpadInnerHalfHeightY,
        HEADPHONE_DIMENSIONS.earpadInnerHalfDepthZ,
        2 / 2.35,
      );
      const innerCreaseWeight =
        THREE.MathUtils.smoothstep(curveProgress, 0.42, 0.88) *
        (1 - THREE.MathUtils.smoothstep(curveProgress, 0.88, 1.0));
      const creaseOffset = 0.0025 * Math.sin(thetaRadians * 14) * innerCreaseWeight;

      positions.push(
        -sideSign * (padDepth * padDepthScale + creaseOffset),
        THREE.MathUtils.lerp(innerPt.x, outerY, outerBlend),
        THREE.MathUtils.lerp(innerPt.y, outerZ, outerBlend),
      );
      uvs.push(uCoord * 2, curveProgress);
    },
  });
  weldPolarSeamNormals(earpadGeometry, padSteps, radialSegments);
  return earpadGeometry;
}

function orientObjectOnShellFrame(targetObject, surfaceFrame, surfaceInset = 0) {
  targetObject.position
    .copy(surfaceFrame.position)
    .addScaledVector(surfaceFrame.normal, surfaceInset);

  const zAxis = surfaceFrame.normal.clone().normalize();
  const xAxis = surfaceFrame.perimeterTangent
    .clone()
    .addScaledVector(zAxis, -surfaceFrame.perimeterTangent.dot(zAxis))
    .normalize();
  const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis).normalize();

  const basisMatrix = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
  targetObject.quaternion.setFromRotationMatrix(basisMatrix);
}

function createSignaturePillMicBezel(sideSign, materials) {
  // Iconic horizontal bronze pill mic grille seated cleanly on the rounded upper outer shell shoulder.
  const surfaceFrame = evaluateShellSurfaceFrame(0.780, Math.PI * 0.48, sideSign);
  const micGroup = new THREE.Group();
  micGroup.name = `${sideSign > 0 ? "left" : "right"}SignatureMicGrille`;
  orientObjectOnShellFrame(micGroup, surfaceFrame, 0.0002);

  const slotLength = 0.072;
  const slotWidth = 0.023;

  const outerBezelShape = createStadiumShape(slotLength + 0.0064, slotWidth + 0.0064);
  outerBezelShape.holes.push(createStadiumShape(slotLength, slotWidth));
  const bezelGeo = new THREE.ExtrudeGeometry(outerBezelShape, {
    depth: 0.0036,
    bevelEnabled: true,
    bevelThickness: 0.0007,
    bevelSize: 0.0007,
    bevelSegments: 2,
    curveSegments: 14,
  });
  bezelGeo.translate(0, 0, -0.0016);
  const bezelMesh = new THREE.Mesh(bezelGeo, materials.metallicAccentMaterial);
  bezelMesh.name = "micMetallicBezel";

  const cavityGeo = new THREE.ExtrudeGeometry(createStadiumShape(slotLength, slotWidth), {
    depth: 0.0014,
    bevelEnabled: false,
    curveSegments: 12,
  });
  cavityGeo.translate(0, 0, -0.0010);
  const cavityMesh = new THREE.Mesh(cavityGeo, materials.recessedCavityMaterial);
  cavityMesh.name = "micRecessedCavity";

  const grilleGeo = new THREE.ShapeGeometry(createStadiumShape(slotLength * 0.88, slotWidth * 0.80), 12);
  grilleGeo.translate(0, 0, 0.0006);
  const grilleMesh = new THREE.Mesh(grilleGeo, materials.micGrilleMaterial);
  grilleMesh.name = "micFineMesh";

  micGroup.add(bezelMesh, cavityMesh, grilleMesh);
  return micGroup;
}

function createBottomMicSlot(sideSign, materials) {
  const frame = evaluateShellSurfaceFrame(0.88, -Math.PI * 0.28, sideSign);
  const slotGroup = new THREE.Group();
  slotGroup.name = "micSlotLowerFront";
  orientObjectOnShellFrame(slotGroup, frame, 0.0001);

  const slotMesh = new THREE.Mesh(
    new THREE.ShapeGeometry(createStadiumShape(0.044, 0.009), 10),
    materials.recessedCavityMaterial,
  );
  slotMesh.position.z = 0.0001;
  slotGroup.add(slotMesh);
  return slotGroup;
}

function computeLocalRimScales(radialProgress, centerTheta, sideSign) {
  const sampleDeltaTheta = 0.005;
  const pointThetaAhead = evaluateEarcupShellPoint(radialProgress, centerTheta + sampleDeltaTheta, sideSign);
  const pointThetaBehind = evaluateEarcupShellPoint(radialProgress, centerTheta - sampleDeltaTheta, sideSign);
  const arcScalePerRadian = pointThetaAhead.distanceTo(pointThetaBehind) / (2 * sampleDeltaTheta);

  const sampleDeltaU = 0.004;
  const clampedUpperU = Math.min(1, radialProgress + sampleDeltaU);
  const clampedLowerU = Math.max(0, radialProgress - sampleDeltaU);
  const pointOuterU = evaluateEarcupShellPoint(clampedUpperU, centerTheta, sideSign);
  const pointInnerU = evaluateEarcupShellPoint(clampedLowerU, centerTheta, sideSign);
  const radialScalePerUnitU =
    pointOuterU.distanceTo(pointInnerU) / Math.max(1e-5, clampedUpperU - clampedLowerU);

  return { arcScalePerRadian, radialScalePerUnitU };
}

function createCurvedCapsuleButton(
  buttonName,
  radialProgress,
  centerTheta,
  sideSign,
  lengthTotal,
  widthTotal,
  materials,
) {
  const centerFrame = evaluateShellSurfaceFrame(radialProgress, centerTheta, sideSign);
  const buttonGroup = new THREE.Group();
  buttonGroup.name = buttonName;
  orientObjectOnShellFrame(buttonGroup, centerFrame, 0);

  const collarGeo = new THREE.ExtrudeGeometry(createStadiumShape(lengthTotal + 0.008, widthTotal + 0.008), {
    depth: 0.0018,
    bevelEnabled: false,
    curveSegments: 12,
  });
  collarGeo.translate(0, 0, -0.0012);
  const collarMesh = new THREE.Mesh(collarGeo, materials.recessedCavityMaterial);

  const capName = buttonName === "powerButton" ? "powerButtonCap" : `${buttonName}Cap`;
  const capGeo = new THREE.ExtrudeGeometry(createStadiumShape(lengthTotal, widthTotal), {
    depth: 0.0026,
    bevelEnabled: true,
    bevelThickness: 0.0008,
    bevelSize: 0.0008,
    bevelSegments: 2,
    curveSegments: 12,
  });
  capGeo.translate(0, 0, -0.0008);
  const capMesh = new THREE.Mesh(capGeo, materials.buttonMaterial);
  capMesh.name = capName;

  buttonGroup.add(collarMesh, capMesh);
  return buttonGroup;
}

function buildCurvedSilkscreenStripGeometry(
  radialProgress,
  centerTheta,
  sideSign,
  stripLength,
  stripWidth,
  inverseFrameMatrix,
  surfaceOffset = 0.0020,
) {
  const { arcScalePerRadian, radialScalePerUnitU } = computeLocalRimScales(radialProgress, centerTheta, sideSign);
  const radialDirectionSign = sideSign > 0 ? 1 : -1;

  const lengthSegments = 16;
  const widthSegments = 6;
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let rowIndex = 0; rowIndex <= widthSegments; rowIndex += 1) {
    const vFraction = rowIndex / widthSegments;
    const acrossOffset = (vFraction - 0.5) * stripWidth;
    const radialSample = THREE.MathUtils.clamp(
      radialProgress + (acrossOffset / radialScalePerUnitU) * radialDirectionSign,
      0,
      1,
    );

    for (let colIndex = 0; colIndex <= lengthSegments; colIndex += 1) {
      const uFraction = colIndex / lengthSegments;
      const alongOffset = (0.5 - uFraction) * stripLength;
      const thetaSample = centerTheta + alongOffset / arcScalePerRadian;

      const sampledFrame = evaluateShellSurfaceFrame(radialSample, thetaSample, sideSign);
      const earcupPoint = sampledFrame.position.clone().addScaledVector(sampledFrame.normal, surfaceOffset);
      const localPoint = earcupPoint.applyMatrix4(inverseFrameMatrix);
      const localNormal = sampledFrame.normal.clone().transformDirection(inverseFrameMatrix).normalize();

      positions.push(localPoint.x, localPoint.y, localPoint.z);
      normals.push(localNormal.x, localNormal.y, localNormal.z);
      uvs.push(uFraction, 1 - vFraction);
    }
  }

  const rowStride = lengthSegments + 1;
  for (let rowIndex = 0; rowIndex < widthSegments; rowIndex += 1) {
    for (let colIndex = 0; colIndex < lengthSegments; colIndex += 1) {
      const vertexA = rowIndex * rowStride + colIndex;
      const vertexB = (rowIndex + 1) * rowStride + colIndex;
      const vertexC = rowIndex * rowStride + colIndex + 1;
      const vertexD = (rowIndex + 1) * rowStride + colIndex + 1;

      indices.push(vertexA, vertexB, vertexC);
      indices.push(vertexB, vertexD, vertexC);
    }
  }

  const stripGeometry = new THREE.BufferGeometry();
  stripGeometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  stripGeometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  stripGeometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  stripGeometry.setIndex(indices);
  return stripGeometry;
}

function createCurvedSilkscreenLabel(labelName, radialProgress, centerTheta, sideSign, stripLength, stripWidth, labelMaterial) {
  const centerFrame = evaluateShellSurfaceFrame(radialProgress, centerTheta, sideSign);
  const frameAnchor = new THREE.Object3D();
  orientObjectOnShellFrame(frameAnchor, centerFrame, 0);
  frameAnchor.updateMatrix();
  const inverseFrameMatrix = frameAnchor.matrix.clone().invert();

  const labelMesh = new THREE.Mesh(
    buildCurvedSilkscreenStripGeometry(radialProgress, centerTheta, sideSign, stripLength, stripWidth, inverseFrameMatrix, 0.0010),
    labelMaterial,
  );
  labelMesh.name = labelName;
  labelMesh.position.copy(frameAnchor.position);
  labelMesh.quaternion.copy(frameAnchor.quaternion);
  return labelMesh;
}

function createAudioJack35mm(jackFrame, materials) {
  const audioJackGroup = new THREE.Group();
  audioJackGroup.name = "audioJack35mm";
  orientObjectOnShellFrame(audioJackGroup, jackFrame, 0);

  const rimBossProfile = [
    new THREE.Vector2(0.0205, 0.0008),
    new THREE.Vector2(0.0222, 0.0020),
    new THREE.Vector2(0.0238, 0.0022),
    new THREE.Vector2(0.0254, 0.0010),
    new THREE.Vector2(0.0266, -0.0050),
  ];
  const rimBossGeometry = new THREE.LatheGeometry(rimBossProfile, 32);
  rimBossGeometry.rotateX(Math.PI / 2);
  const rimBossMesh = new THREE.Mesh(rimBossGeometry, materials.matteShellMaterial);
  rimBossMesh.name = "audioJackRimBoss";

  const bushingProfile = [
    new THREE.Vector2(0.0165, -0.0020),
    new THREE.Vector2(0.0165, 0.0010),
    new THREE.Vector2(0.0180, 0.0022),
    new THREE.Vector2(0.0212, 0.0022),
    new THREE.Vector2(0.0226, 0.0010),
    new THREE.Vector2(0.0226, 0.0006),
  ];
  const bushingGeometry = new THREE.LatheGeometry(bushingProfile, 32);
  bushingGeometry.rotateX(Math.PI / 2);
  const bushingMesh = new THREE.Mesh(bushingGeometry, materials.satinMetalMaterial);
  bushingMesh.name = "audioJackBushingRing";

  const socketBoreProfile = [
    new THREE.Vector2(0.0165, 0.0010),
    new THREE.Vector2(0.0165, -0.0040),
    new THREE.Vector2(0.0, -0.0040),
  ];
  const socketBoreGeometry = new THREE.LatheGeometry(socketBoreProfile, 28);
  socketBoreGeometry.rotateX(Math.PI / 2);
  const socketBoreMesh = new THREE.Mesh(socketBoreGeometry, materials.recessedCavityMaterial);
  socketBoreMesh.name = "audioJackSocketBore";

  audioJackGroup.add(rimBossMesh, bushingMesh, socketBoreMesh);
  return audioJackGroup;
}

function createStatusLed(ledFrame, materials) {
  const statusLedGroup = new THREE.Group();
  statusLedGroup.name = "statusLed";
  orientObjectOnShellFrame(statusLedGroup, ledFrame, 0);

  const pinholeProfile = [
    new THREE.Vector2(0.0028, -0.0015),
    new THREE.Vector2(0.0028, 0.0005),
    new THREE.Vector2(0.0040, 0.0010),
    new THREE.Vector2(0.0052, 0.0010),
    new THREE.Vector2(0.0064, 0.0001),
    new THREE.Vector2(0.0072, -0.0016),
  ];
  const pinholeRingGeometry = new THREE.LatheGeometry(pinholeProfile, 24);
  pinholeRingGeometry.rotateX(Math.PI / 2);
  const pinholeRingMesh = new THREE.Mesh(pinholeRingGeometry, materials.recessedCavityMaterial);
  pinholeRingMesh.name = "statusLedPinhole";

  const ledCoreGeometry = new THREE.CylinderGeometry(0.0028, 0.0028, 0.0016, 16);
  ledCoreGeometry.rotateX(Math.PI / 2);
  const ledCoreMesh = new THREE.Mesh(ledCoreGeometry, materials.statusLedMaterial);
  ledCoreMesh.position.z = 0.0001;
  ledCoreMesh.name = "statusLedCore";

  statusLedGroup.add(pinholeRingMesh, ledCoreMesh);
  return statusLedGroup;
}

function createSideControlsAndPorts(sideSign, materials) {
  const hardwareElements = [];
  const flankHardwareU = 0.89;
  const silkscreenLabelU = 0.93;

  if (sideSign > 0) {
    // WH-1000XM4 Left Cup Rim (bottom-rear): 3.5mm jack -> capsule POWER -> LED pinhole -> capsule CUSTOM.
    const jackFrame = evaluateShellSurfaceFrame(flankHardwareU, -Math.PI * 0.44, sideSign);
    hardwareElements.push(createAudioJack35mm(jackFrame, materials));

    const powerTheta = -Math.PI * 0.56;
    hardwareElements.push(
      createCurvedCapsuleButton("powerButton", flankHardwareU, powerTheta, sideSign, 0.068, 0.017, materials),
    );
    hardwareElements.push(
      createCurvedSilkscreenLabel("powerSilkscreenLabel", silkscreenLabelU, powerTheta, sideSign, 0.036, 0.016, materials.powerLabelMaterial),
    );

    const ledFrame = evaluateShellSurfaceFrame(flankHardwareU, -Math.PI * 0.65, sideSign);
    hardwareElements.push(createStatusLed(ledFrame, materials));

    const customTheta = -Math.PI * 0.76;
    hardwareElements.push(
      createCurvedCapsuleButton("customButton", flankHardwareU, customTheta, sideSign, 0.082, 0.017, materials),
    );
    hardwareElements.push(
      createCurvedSilkscreenLabel("customSilkscreenLabel", silkscreenLabelU, customTheta, sideSign, 0.064, 0.018, materials.customLabelMaterial),
    );

    // Crisp tonal NFC N icon centered upright on lower-center left touchpad.
    const nfcFrame = evaluateShellSurfaceFrame(0.44, -Math.PI * 0.50, sideSign);
    const nfcGeometry = new THREE.PlaneGeometry(0.052, 0.052);
    // orientObjectOnShellFrame aligns +X to +Z (left on left cup) and +Y to -Y; rotate 180 deg so N-mark is upright.
    nfcGeometry.rotateZ(Math.PI);
    const nfcPlane = new THREE.Mesh(nfcGeometry, materials.nfcBadgeMaterial);
    nfcPlane.name = "nfcLogoLeft";
    orientObjectOnShellFrame(nfcPlane, nfcFrame, 0.0018);
    hardwareElements.push(nfcPlane);
  } else {
    // WH-1000XM4 Right Cup: USB-C port + charging LED along bottom flank.
    const usbFrame = evaluateShellSurfaceFrame(flankHardwareU, -Math.PI * 0.54, sideSign);
    const usbCPortGroup = new THREE.Group();
    usbCPortGroup.name = "usbCPort";

    const usbCollarGeometry = new THREE.ExtrudeGeometry(createStadiumShape(0.050, 0.019), {
      depth: 0.0028,
      bevelEnabled: true,
      bevelThickness: 0.0008,
      bevelSize: 0.0008,
      bevelSegments: 2,
      curveSegments: 10,
    });
    const usbCollarMesh = new THREE.Mesh(usbCollarGeometry, materials.usbMetalLinerMaterial);

    const usbCavityGeometry = new THREE.ShapeGeometry(createStadiumShape(0.040, 0.011), 10);
    usbCavityGeometry.translate(0, 0, 0.0036);
    const usbCavityMesh = new THREE.Mesh(usbCavityGeometry, materials.recessedCavityMaterial);

    const usbTongueGeometry = new THREE.BoxGeometry(0.026, 0.0032, 0.0032);
    const usbTongueMesh = new THREE.Mesh(usbTongueGeometry, materials.usbMetalLinerMaterial);
    usbTongueMesh.position.z = 0.0022;

    usbCPortGroup.add(usbCollarMesh, usbCavityMesh, usbTongueMesh);
    orientObjectOnShellFrame(usbCPortGroup, usbFrame, -0.0012);
    hardwareElements.push(usbCPortGroup);

    const chargeLedFrame = evaluateShellSurfaceFrame(flankHardwareU, -Math.PI * 0.62, sideSign);
    const chargingLedGeometry = new THREE.CylinderGeometry(0.0042, 0.0042, 0.0024, 16);
    chargingLedGeometry.rotateX(Math.PI / 2);
    const chargingLedMesh = new THREE.Mesh(chargingLedGeometry, materials.chargingLedMaterial);
    chargingLedMesh.name = "chargingLed";
    orientObjectOnShellFrame(chargingLedMesh, chargeLedFrame, -0.0004);
    hardwareElements.push(chargingLedMesh);
  }

  return hardwareElements;
}

export function createEarcupAssembly(sideSign, materials) {
  const sideLabel = sideSign > 0 ? "left" : "right";
  const earcupGroup = new THREE.Group();
  earcupGroup.name = `${sideLabel}EarcupAssembly`;

  const touchFaceGeometry = buildRadialSliceGeometry(sideSign, 0, TOUCH_FACE_BOUNDARY_U, 24, 144);
  const touchFaceMesh = new THREE.Mesh(touchFaceGeometry, materials.touchFaceMaterial);
  touchFaceMesh.name = "earcupTouchFace";

  const outerShellGeometry = buildRadialSliceGeometry(sideSign, TOUCH_FACE_BOUNDARY_U, 1, 64, 144);
  const earcupShell = new THREE.Mesh(outerShellGeometry, materials.matteShellMaterial);
  earcupShell.name = "earcupShell";

  const seamSegments = 128;
  const touchBoundarySeamPoints = [];
  for (let segmentIndex = 0; segmentIndex < seamSegments; segmentIndex += 1) {
    const thetaRadians = (segmentIndex / seamSegments) * Math.PI * 2;
    const pt = evaluateEarcupShellPoint(0.694, thetaRadians, sideSign);
    pt.x -= sideSign * 0.00015;
    touchBoundarySeamPoints.push(pt);
  }
  const touchSeamCurve = new THREE.CatmullRomCurve3(touchBoundarySeamPoints, true);
  const touchSeamMesh = new THREE.Mesh(
    new THREE.TubeGeometry(touchSeamCurve, seamSegments, 0.0008, 8, true),
    materials.seamMaterial,
  );
  touchSeamMesh.name = `${sideLabel}TouchPanelSeam`;

  const earpadGeometry = buildTailoredEarpadGeometry(sideSign);
  const earpadCushion = new THREE.Mesh(earpadGeometry, materials.leatheretteMaterial);
  earpadCushion.name = "earpadCushion";

  const seamPoints = [];
  for (let segmentIndex = 0; segmentIndex < 96; segmentIndex += 1) {
    const thetaRadians = (segmentIndex / 96) * Math.PI * 2;
    const outerPt = evaluateCupPerimeterYZ(Math.sin(thetaRadians), Math.cos(thetaRadians), 0.985);
    seamPoints.push(new THREE.Vector3(sideSign * 0.0024, outerPt.y, outerPt.z));
  }
  const seamCurve = new THREE.CatmullRomCurve3(seamPoints, true);
  const seamMesh = new THREE.Mesh(
    new THREE.TubeGeometry(seamCurve, 96, 0.00045, 8, true),
    materials.seamMaterial,
  );
  seamMesh.name = `${sideLabel}PadSeamHairline`;

  // Angled woven earwell at -sideSign * 0.032 with subtle recessed circular driver ring step & crisp wear sensor window.
  const earwellGroup = new THREE.Group();
  earwellGroup.name = `${sideLabel}EarwellGroup`;
  earwellGroup.rotation.y = sideSign * 0.10;

  const baffleProfile = [
    [0.350, 0.240, 0.026],
    [0.270, 0.185, 0.031],
    [0.165, 0.140, 0.034],
    [0.140, 0.140, 0.030],
    [0.110, 0.110, 0.030],
  ];
  const baffleRings = baffleProfile.length - 1;
  const baffleSegs = 48;
  const innerBaffleGeometry = buildLoftedGeometry({
    ringCount: baffleRings,
    segmentCount: baffleSegs,
    flipWinding: sideSign <= 0,
    fillVertex(ringIndex, _sIdx, uCoord, _vCoord, positions, uvs) {
      const [radY, radZ, depthX] = baffleProfile[ringIndex];
      const theta = uCoord * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      positions.push(-sideSign * depthX, radY * sinT, radZ * cosT);
      uvs.push(uCoord, ringIndex / baffleRings);
    },
  });
  weldPolarSeamNormals(innerBaffleGeometry, baffleRings, baffleSegs);
  const innerBaffleMesh = new THREE.Mesh(innerBaffleGeometry, materials.recessedCavityMaterial);
  innerBaffleMesh.name = `${sideLabel}InnerBaffle`;

  const driverRecessRingProfile = [
    new THREE.Vector2(0.142, 0.034),
    new THREE.Vector2(0.142, 0.036),
    new THREE.Vector2(0.130, 0.036),
    new THREE.Vector2(0.126, 0.032),
  ];
  const driverRecessGeo = new THREE.LatheGeometry(driverRecessRingProfile, 48);
  driverRecessGeo.rotateZ(sideSign * (Math.PI / 2));
  const driverRecessStep = new THREE.Mesh(driverRecessGeo, materials.buttonMaterial);
  driverRecessStep.position.set(0, -0.008, 0.004);
  driverRecessStep.name = `${sideLabel}DriverRecessStep`;

  const scrimRings = 12;
  const scrimSegs = 48;
  const scrimGeometry = buildLoftedGeometry({
    ringCount: scrimRings,
    segmentCount: scrimSegs,
    flipWinding: sideSign <= 0,
    fillVertex(_rIdx, _sIdx, uCoord, vCoord, positions, uvs) {
      const radial = Math.max(0.002, 1 - vCoord);
      const theta = uCoord * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const domeOffset = 0.014 * (1 - radial * radial);
      positions.push(
        -sideSign * domeOffset,
        0.130 * radial * sinT,
        0.130 * radial * cosT,
      );
      uvs.push(0.5 + 0.5 * radial * cosT, 0.5 + 0.5 * radial * sinT);
    },
  });
  weldPolarSeamNormals(scrimGeometry, scrimRings, scrimSegs);
  const acousticScrim = new THREE.Mesh(scrimGeometry, materials.acousticScrimMaterial);
  acousticScrim.position.set(-sideSign * 0.032, -0.008, 0.004);
  acousticScrim.name = "acousticScrim";

  earwellGroup.add(innerBaffleMesh, driverRecessStep, acousticScrim);

  // Crisp recessed glossy 0.052 x 0.026 optical proximity wear-detection sensor window with framed bezel on left cup.
  if (sideSign > 0) {
    const sensorGroup = new THREE.Group();
    sensorGroup.position.set(-0.030, 0.152, -0.048);

    const sensorBezelShape = createStadiumShape(0.062, 0.034);
    sensorBezelShape.holes.push(createStadiumShape(0.052, 0.026));
    const sensorBezelGeo = new THREE.ExtrudeGeometry(sensorBezelShape, {
      depth: 0.006,
      bevelEnabled: false,
      curveSegments: 10,
    });
    sensorBezelGeo.rotateY(-Math.PI / 2);
    const sensorBezelMesh = new THREE.Mesh(sensorBezelGeo, materials.recessedCavityMaterial);

    const sensorGeo = new THREE.ExtrudeGeometry(createStadiumShape(0.052, 0.026), {
      depth: 0.0045,
      bevelEnabled: false,
      curveSegments: 10,
    });
    sensorGeo.rotateY(-Math.PI / 2);
    const sensorMesh = new THREE.Mesh(sensorGeo, materials.sensorWindowMaterial);
    sensorMesh.name = "wearSensorWindow";

    sensorGroup.add(sensorBezelMesh, sensorMesh);
    earwellGroup.add(sensorGroup);
  }

  const signatureMicGrille = createSignaturePillMicBezel(sideSign, materials);
  const lowerMicSlot = createBottomMicSlot(sideSign, materials);
  const sideControlMeshes = createSideControlsAndPorts(sideSign, materials);

  earcupGroup.add(
    touchFaceMesh,
    earcupShell,
    touchSeamMesh,
    earpadCushion,
    seamMesh,
    earwellGroup,
    signatureMicGrille,
    lowerMicSlot,
    ...sideControlMeshes,
  );

  return {
    earcupGroup,
    touchFaceMesh,
    earcupShell,
    earpadCushion,
    acousticScrim,
  };
}
