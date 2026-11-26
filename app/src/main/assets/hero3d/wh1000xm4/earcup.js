import * as THREE from "three";
import { HEADPHONE_DIMENSIONS } from "./dimensions.js";
import {
  buildLoftedGeometry,
  createStadiumShape,
  evalSuperellipse,
  weldPolarSeamNormals,
} from "./geometryUtils.js";

// Two-tier WH-1000XM4 conical oval frustum: steep sculpted lower housing rising cleanly to a shoulder step,
// then a gently crowned broad oval outer touch plate (never a spherical ball).
const OUTER_SHELL_DOME_SPLINE = new THREE.SplineCurve([
  new THREE.Vector2(0.0, 1.0),
  new THREE.Vector2(0.28, 0.992),
  new THREE.Vector2(0.52, 0.968),
  new THREE.Vector2(0.68, 0.922),
  new THREE.Vector2(0.75, 0.855),
  new THREE.Vector2(0.83, 0.680),
  new THREE.Vector2(0.92, 0.450),
  new THREE.Vector2(0.985, 0.210),
  new THREE.Vector2(1.0, 0.0),
]);

const TOUCH_FACE_BOUNDARY_U = 0.56;

function evaluateEarcupShellPoint(radialProgress, thetaRadians, sideSign) {
  const splineSample = OUTER_SHELL_DOME_SPLINE.getPointAt(radialProgress);
  const sinTheta = Math.sin(thetaRadians);
  const cosTheta = Math.cos(thetaRadians);
  const taperRatio = Math.max(0.002, splineSample.x);

  const cupPointY = HEADPHONE_DIMENSIONS.earcupHalfHeightY * taperRatio * sinTheta;
  const cupPointZ =
    HEADPHONE_DIMENSIONS.earcupHalfDepthZ * taperRatio * cosTheta * (1 - 0.04 * sinTheta);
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
  const padProfileSpline = new THREE.SplineCurve([
    new THREE.Vector2(1.0, 0.0),
    new THREE.Vector2(1.015, 0.048),
    new THREE.Vector2(0.96, 0.152),
    new THREE.Vector2(0.76, 0.190),
    new THREE.Vector2(0.42, HEADPHONE_DIMENSIONS.earpadDepthX),
    new THREE.Vector2(0.16, 0.175),
    new THREE.Vector2(0.015, 0.092),
    new THREE.Vector2(0.03, 0.005),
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

      const outerY = (HEADPHONE_DIMENSIONS.earcupHalfHeightY + 0.004) * sinTheta;
      const outerZ =
        (HEADPHONE_DIMENSIONS.earcupHalfDepthZ + 0.004) * cosTheta * (1 - 0.04 * sinTheta);
      const innerPt = evalSuperellipse(
        sinTheta,
        cosTheta,
        HEADPHONE_DIMENSIONS.earpadInnerHalfHeightY,
        HEADPHONE_DIMENSIONS.earpadInnerHalfDepthZ,
      );

      positions.push(
        -sideSign * padDepth,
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
  // Subtle recessed WH-1000XM4 champagne/bronze pill mic grille sitting flush on the chamfer shoulder.
  const surfaceFrame = evaluateShellSurfaceFrame(0.56, Math.PI * 0.34, sideSign);
  const micGroup = new THREE.Group();
  micGroup.name = `${sideSign > 0 ? "left" : "right"}SignatureMicGrille`;
  orientObjectOnShellFrame(micGroup, surfaceFrame, 0.0002);

  const slotLength = 0.072;
  const slotWidth = 0.024;

  const outerBezelShape = createStadiumShape(slotLength + 0.006, slotWidth + 0.006);
  outerBezelShape.holes.push(createStadiumShape(slotLength, slotWidth));
  const bezelGeo = new THREE.ExtrudeGeometry(outerBezelShape, {
    depth: 0.0022,
    bevelEnabled: false,
    curveSegments: 14,
  });
  bezelGeo.translate(0, 0, -0.0012);
  const bezelMesh = new THREE.Mesh(bezelGeo, materials.metallicAccentMaterial);
  bezelMesh.name = "micMetallicBezel";

  const cavityGeo = new THREE.ShapeGeometry(createStadiumShape(slotLength, slotWidth), 12);
  cavityGeo.translate(0, 0, -0.0004);
  const cavityMesh = new THREE.Mesh(cavityGeo, materials.recessedCavityMaterial);
  cavityMesh.name = "micRecessedCavity";

  const grilleGeo = new THREE.ShapeGeometry(createStadiumShape(slotLength * 0.90, slotWidth * 0.82), 12);
  grilleGeo.translate(0, 0, 0.0004);
  const grilleMesh = new THREE.Mesh(grilleGeo, materials.micGrilleMaterial);
  grilleMesh.name = "micFineMesh";

  micGroup.add(bezelMesh, cavityMesh, grilleMesh);
  return micGroup;
}

function createBottomMicSlot(sideSign, materials) {
  const frame = evaluateShellSurfaceFrame(0.84, -Math.PI * 0.28, sideSign);
  const slotGroup = new THREE.Group();
  slotGroup.name = "micSlotLowerFront";
  orientObjectOnShellFrame(slotGroup, frame, 0.0003);

  const slotMesh = new THREE.Mesh(
    new THREE.ShapeGeometry(createStadiumShape(0.044, 0.009), 10),
    materials.recessedCavityMaterial,
  );
  slotMesh.position.z = 0.0006;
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
    depth: 0.0024,
    bevelEnabled: false,
    curveSegments: 12,
  });
  collarGeo.translate(0, 0, -0.0012);
  const collarMesh = new THREE.Mesh(collarGeo, materials.recessedCavityMaterial);

  const capName = buttonName === "powerButton" ? "powerButtonCap" : `${buttonName}Cap`;
  const capGeo = new THREE.ExtrudeGeometry(createStadiumShape(lengthTotal, widthTotal), {
    depth: 0.0058,
    bevelEnabled: true,
    bevelThickness: 0.0016,
    bevelSize: 0.0014,
    bevelSegments: 2,
    curveSegments: 12,
  });
  capGeo.translate(0, 0, -0.001);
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
    buildCurvedSilkscreenStripGeometry(radialProgress, centerTheta, sideSign, stripLength, stripWidth, inverseFrameMatrix, 0.0020),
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
    new THREE.Vector2(0.0215, 0.0018),
    new THREE.Vector2(0.023, 0.0046),
    new THREE.Vector2(0.0242, 0.0048),
    new THREE.Vector2(0.0258, 0.0024),
    new THREE.Vector2(0.027, -0.006),
  ];
  const rimBossGeometry = new THREE.LatheGeometry(rimBossProfile, 32);
  rimBossGeometry.rotateX(Math.PI / 2);
  const rimBossMesh = new THREE.Mesh(rimBossGeometry, materials.matteShellMaterial);
  rimBossMesh.name = "audioJackRimBoss";

  const bushingProfile = [
    new THREE.Vector2(0.0165, -0.002),
    new THREE.Vector2(0.0165, 0.003),
    new THREE.Vector2(0.018, 0.0048),
    new THREE.Vector2(0.0214, 0.0048),
    new THREE.Vector2(0.023, 0.003),
    new THREE.Vector2(0.023, 0.002),
  ];
  const bushingGeometry = new THREE.LatheGeometry(bushingProfile, 32);
  bushingGeometry.rotateX(Math.PI / 2);
  const bushingMesh = new THREE.Mesh(bushingGeometry, materials.satinMetalMaterial);
  bushingMesh.name = "audioJackBushingRing";

  const socketBoreProfile = [
    new THREE.Vector2(0.0165, 0.0018),
    new THREE.Vector2(0.0165, -0.004),
    new THREE.Vector2(0.0, -0.004),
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
    new THREE.Vector2(0.0028, 0.0008),
    new THREE.Vector2(0.004, 0.0014),
    new THREE.Vector2(0.0052, 0.0014),
    new THREE.Vector2(0.0064, 0.0002),
    new THREE.Vector2(0.0072, -0.0016),
  ];
  const pinholeRingGeometry = new THREE.LatheGeometry(pinholeProfile, 24);
  pinholeRingGeometry.rotateX(Math.PI / 2);
  const pinholeRingMesh = new THREE.Mesh(pinholeRingGeometry, materials.recessedCavityMaterial);
  pinholeRingMesh.name = "statusLedPinhole";

  const ledCoreGeometry = new THREE.CylinderGeometry(0.0028, 0.0028, 0.0018, 16);
  ledCoreGeometry.rotateX(Math.PI / 2);
  const ledCoreMesh = new THREE.Mesh(ledCoreGeometry, materials.statusLedMaterial);
  ledCoreMesh.position.z = 0.0003;
  ledCoreMesh.name = "statusLedCore";

  statusLedGroup.add(pinholeRingMesh, ledCoreMesh);
  return statusLedGroup;
}

function createSideControlsAndPorts(sideSign, materials) {
  const hardwareElements = [];
  const flankHardwareU = 0.84;
  const silkscreenLabelU = 0.915;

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

    // Subtle tonal NFC N icon on lower outer left shell.
    const nfcFrame = evaluateShellSurfaceFrame(0.42, -Math.PI * 0.62, sideSign);
    const nfcPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.052, 0.052), materials.nfcBadgeMaterial);
    nfcPlane.name = "nfcLogoLeft";
    orientObjectOnShellFrame(nfcPlane, nfcFrame, 0.002);
    hardwareElements.push(nfcPlane);
  } else {
    // WH-1000XM4 Right Cup: USB-C port + charging LED along bottom flank.
    const usbFrame = evaluateShellSurfaceFrame(flankHardwareU, -Math.PI * 0.54, sideSign);
    const usbCPortGroup = new THREE.Group();
    usbCPortGroup.name = "usbCPort";

    const usbCollarGeometry = new THREE.ExtrudeGeometry(createStadiumShape(0.050, 0.019), {
      depth: 0.005,
      bevelEnabled: true,
      bevelThickness: 0.0014,
      bevelSize: 0.0014,
      bevelSegments: 2,
      curveSegments: 10,
    });
    const usbCollarMesh = new THREE.Mesh(usbCollarGeometry, materials.usbMetalLinerMaterial);

    const usbCavityGeometry = new THREE.ShapeGeometry(createStadiumShape(0.040, 0.011), 10);
    usbCavityGeometry.translate(0, 0, 0.0065);
    const usbCavityMesh = new THREE.Mesh(usbCavityGeometry, materials.recessedCavityMaterial);

    const usbTongueGeometry = new THREE.BoxGeometry(0.026, 0.0032, 0.005);
    const usbTongueMesh = new THREE.Mesh(usbTongueGeometry, materials.usbMetalLinerMaterial);
    usbTongueMesh.position.z = 0.0050;

    usbCPortGroup.add(usbCollarMesh, usbCavityMesh, usbTongueMesh);
    orientObjectOnShellFrame(usbCPortGroup, usbFrame, -0.001);
    hardwareElements.push(usbCPortGroup);

    const chargeLedFrame = evaluateShellSurfaceFrame(flankHardwareU, -Math.PI * 0.62, sideSign);
    const chargingLedGeometry = new THREE.CylinderGeometry(0.0042, 0.0042, 0.005, 16);
    chargingLedGeometry.rotateX(Math.PI / 2);
    const chargingLedMesh = new THREE.Mesh(chargingLedGeometry, materials.chargingLedMaterial);
    chargingLedMesh.name = "chargingLed";
    orientObjectOnShellFrame(chargingLedMesh, chargeLedFrame, 0.0);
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

  const outerShellGeometry = buildRadialSliceGeometry(sideSign, TOUCH_FACE_BOUNDARY_U, 1, 36, 144);
  const earcupShell = new THREE.Mesh(outerShellGeometry, materials.matteShellMaterial);
  earcupShell.name = "earcupShell";

  const seamSegments = 128;
  const touchBoundarySeamPoints = [];
  for (let segmentIndex = 0; segmentIndex < seamSegments; segmentIndex += 1) {
    const thetaRadians = (segmentIndex / seamSegments) * Math.PI * 2;
    const pt = evaluateEarcupShellPoint(TOUCH_FACE_BOUNDARY_U, thetaRadians, sideSign);
    pt.x -= sideSign * 0.0003;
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
    const sinTheta = Math.sin(thetaRadians);
    const cosTheta = Math.cos(thetaRadians);
    seamPoints.push(
      new THREE.Vector3(
        -sideSign * 0.001,
        HEADPHONE_DIMENSIONS.earcupHalfHeightY * sinTheta,
        HEADPHONE_DIMENSIONS.earcupHalfDepthZ * cosTheta * (1 - 0.04 * sinTheta),
      ),
    );
  }
  const seamCurve = new THREE.CatmullRomCurve3(seamPoints, true);
  const seamMesh = new THREE.Mesh(
    new THREE.TubeGeometry(seamCurve, 96, 0.0012, 8, true),
    materials.seamMaterial,
  );
  seamMesh.name = `${sideLabel}PadSeamHairline`;

  const innerBaffleGeometry = new THREE.CircleGeometry(0.415, 48);
  innerBaffleGeometry.rotateY(-sideSign * (Math.PI / 2));
  innerBaffleGeometry.scale(1, 0.96, 0.72);
  const innerBaffleMesh = new THREE.Mesh(innerBaffleGeometry, materials.recessedCavityMaterial);
  innerBaffleMesh.position.x = -sideSign * 0.008;
  innerBaffleMesh.name = `${sideLabel}InnerBaffle`;

  const scrimGeometry = new THREE.CircleGeometry(0.355, 48);
  scrimGeometry.rotateY(-sideSign * (Math.PI / 2));
  scrimGeometry.scale(1, 0.94, 0.68);
  const acousticScrim = new THREE.Mesh(scrimGeometry, materials.acousticScrimMaterial);
  acousticScrim.position.x = -sideSign * 0.018;
  acousticScrim.name = "acousticScrim";

  const signatureMicGrille = createSignaturePillMicBezel(sideSign, materials);
  const lowerMicSlot = createBottomMicSlot(sideSign, materials);
  const sideControlMeshes = createSideControlsAndPorts(sideSign, materials);

  earcupGroup.add(
    touchFaceMesh,
    earcupShell,
    touchSeamMesh,
    earpadCushion,
    seamMesh,
    innerBaffleMesh,
    acousticScrim,
    signatureMicGrille,
    lowerMicSlot,
    ...sideControlMeshes,
  );

  // Characteristic WH-1000XM4 optical proximity wear-detection sensor window inside the left earcup.
  if (sideSign > 0) {
    const sensorGeo = new THREE.ExtrudeGeometry(createStadiumShape(0.095, 0.042), {
      depth: 0.008,
      bevelEnabled: false,
      curveSegments: 10,
    });
    sensorGeo.rotateY(-Math.PI / 2);
    const sensorMesh = new THREE.Mesh(sensorGeo, materials.sensorWindowMaterial);
    sensorMesh.position.set(-0.020, 0.145, -0.075);
    sensorMesh.name = "wearSensorWindow";
    earcupGroup.add(sensorMesh);
  }

  return {
    earcupGroup,
    touchFaceMesh,
    earcupShell,
    earpadCushion,
    acousticScrim,
  };
}
