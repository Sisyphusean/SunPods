import * as THREE from '../lib/three.module.min.js';
import {
  buildLoftedGeometry,
  createStadiumShape,
  evalSuperellipse,
  normalizePlanarUVs,
  weldPolarSeamNormals,
} from "./geometryUtils.js";

function smoothStepQuintic(edgeMin, edgeMax, inputValue) {
  const t = Math.min(1, Math.max(0, (inputValue - edgeMin) / (edgeMax - edgeMin)));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

const TOUCH_FACE_BOUNDARY_U = 0.65;

function evaluateEarcupShellPoint(radialProgress, thetaRadians, sideSign, dims) {
  const sinTheta = Math.sin(thetaRadians);
  const cosTheta = Math.cos(thetaRadians);

  const outerRimY = dims.earcupHalfHeightY * sinTheta;
  const outerRimZ = dims.earcupHalfDepthZ * cosTheta * (1 - 0.04 * sinTheta);

  const plateauCenterY = dims.earcupPlateauOffsetY;
  const plateauRimY = plateauCenterY + dims.earcupPlateauHalfHeightY * sinTheta;
  const plateauRimZ = dims.earcupPlateauHalfDepthZ * cosTheta;

  const flankEndU = 0.87;
  const maxThickX = dims.earcupShellThicknessX;
  const boundaryDepth = maxThickX - 0.016;
  const seamBandHeight = 0.072;

  let positionY;
  let positionZ;
  let depthOutward;

  if (radialProgress <= TOUCH_FACE_BOUNDARY_U) {
    const localProgress = radialProgress / TOUCH_FACE_BOUNDARY_U;
    positionY = THREE.MathUtils.lerp(plateauCenterY, plateauRimY, localProgress);
    positionZ = THREE.MathUtils.lerp(0, plateauRimZ, localProgress);
    depthOutward = maxThickX - 0.016 * (localProgress * localProgress);
  } else if (radialProgress <= flankEndU) {
    const flankProgress = (radialProgress - TOUCH_FACE_BOUNDARY_U) / (flankEndU - TOUCH_FACE_BOUNDARY_U);
    const radialFraction = flankProgress * 0.85;
    positionY = THREE.MathUtils.lerp(plateauRimY, outerRimY, radialFraction);
    positionZ = THREE.MathUtils.lerp(plateauRimZ, outerRimZ, radialFraction);
    const dropFactor = flankProgress * 0.34 + flankProgress * flankProgress * 0.66;
    depthOutward = THREE.MathUtils.lerp(boundaryDepth, seamBandHeight, dropFactor);
  } else {
    const rimProgress = (radialProgress - flankEndU) / (1 - flankEndU);
    const radialFraction = 0.85 + rimProgress * 0.15;
    positionY = THREE.MathUtils.lerp(plateauRimY, outerRimY, radialFraction);
    positionZ = THREE.MathUtils.lerp(plateauRimZ, outerRimZ, radialFraction);
    depthOutward = seamBandHeight * Math.cos(rimProgress * (Math.PI / 2));
  }

  return new THREE.Vector3(sideSign * depthOutward, positionY, positionZ);
}

function evaluateShellSurfaceFrame(radialProgress, thetaRadians, sideSign, dims) {
  const centerPoint = evaluateEarcupShellPoint(radialProgress, thetaRadians, sideSign, dims);
  const deltaU = 0.004;
  const deltaTheta = 0.01;

  const uForward = evaluateEarcupShellPoint(Math.min(1, radialProgress + deltaU), thetaRadians, sideSign, dims);
  const thetaForward = evaluateEarcupShellPoint(radialProgress, thetaRadians + deltaTheta, sideSign, dims);

  const radialTangent = uForward.sub(centerPoint).normalize();
  const perimeterTangent = thetaForward.sub(centerPoint).normalize();

  const outwardNormal =
    sideSign > 0
      ? new THREE.Vector3().crossVectors(perimeterTangent, radialTangent).normalize()
      : new THREE.Vector3().crossVectors(radialTangent, perimeterTangent).normalize();

  return { position: centerPoint, normal: outwardNormal, perimeterTangent };
}

/**
 * Geodesic radial arc-length UVs from the touch-face center (u = 0) across both the plateau
 * AND steep curved earcup rim — eliminates horizontal VDI-27 grain stretching on the rim!
 */
function buildRadialSliceGeometry(sideSign, uStart, uEnd, ringSteps, radialSegments, dims) {
  const arcCache = new Float32Array((radialSegments + 1) * (ringSteps + 1));
  const ptPrev = new THREE.Vector3();
  const ptCurr = new THREE.Vector3();
  const preSamples = 24;
  const uvScale = 0.96;

  for (let s = 0; s <= radialSegments; s += 1) {
    const theta = (s / radialSegments) * Math.PI * 2;
    let baseArc = 0;
    if (uStart > 0) {
      ptPrev.copy(evaluateEarcupShellPoint(0, theta, sideSign, dims));
      for (let k = 1; k <= preSamples; k += 1) {
        ptCurr.copy(evaluateEarcupShellPoint((k / preSamples) * uStart, theta, sideSign, dims));
        baseArc += ptCurr.distanceTo(ptPrev);
        ptPrev.copy(ptCurr);
      }
    }
    let acc = baseArc;
    for (let r = 0; r <= ringSteps; r += 1) {
      const uVal = THREE.MathUtils.lerp(uStart, uEnd, r / ringSteps);
      ptCurr.copy(evaluateEarcupShellPoint(uVal, theta, sideSign, dims));
      if (r > 0) acc += ptCurr.distanceTo(ptPrev);
      arcCache[r * (radialSegments + 1) + s] = acc;
      ptPrev.copy(ptCurr);
    }
  }

  const sliceGeometry = buildLoftedGeometry({
    ringCount: ringSteps,
    segmentCount: radialSegments,
    flipWinding: sideSign <= 0,
    fillVertex(ringIndex, angleIndex, uCoord, vFraction, positions, uvs) {
      const radialProgress = THREE.MathUtils.lerp(uStart, uEnd, vFraction);
      const theta = uCoord * Math.PI * 2;
      const surfacePoint = evaluateEarcupShellPoint(radialProgress, theta, sideSign, dims);
      positions.push(surfacePoint.x, surfacePoint.y, surfacePoint.z);
      const arc = arcCache[ringIndex * (radialSegments + 1) + angleIndex];
      uvs.push(0.5 + Math.cos(theta) * arc * uvScale, 0.5 + Math.sin(theta) * arc * uvScale);
    },
  });
  weldPolarSeamNormals(sliceGeometry, ringSteps, radialSegments);
  return sliceGeometry;
}

function buildTailoredEarpadGeometry(sideSign, dims) {
  const depthScale = dims.earpadDepthX / 0.188;
  const padProfileSpline = new THREE.SplineCurve([
    new THREE.Vector2(1.0, 0.0),
    new THREE.Vector2(1.012, 0.044 * depthScale),
    new THREE.Vector2(0.958, 0.148 * depthScale),
    new THREE.Vector2(0.755, 0.184 * depthScale),
    new THREE.Vector2(0.415, dims.earpadDepthX),
    new THREE.Vector2(0.155, 0.170 * depthScale),
    new THREE.Vector2(0.015, 0.092 * depthScale),
    new THREE.Vector2(0.032, 0.005),
  ]);

  const padSteps = 32;
  const radialSegments = 112;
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

      const outerY = (dims.earcupHalfHeightY + 0.003) * sinTheta;
      const outerZ = (dims.earcupHalfDepthZ + 0.003) * cosTheta * (1 - 0.04 * sinTheta);
      const innerPt = evalSuperellipse(sinTheta, cosTheta, dims.earpadInnerHalfHeightY, dims.earpadInnerHalfDepthZ);

      const cheekSwell =
        Math.sin(curveProgress * Math.PI) *
        (0.0014 * Math.sin(thetaRadians * 12.0) + 0.0008 * Math.cos(thetaRadians * 19.0)) *
        smoothStepQuintic(0.58, 0.80, curveProgress);

      positions.push(
        -sideSign * (padDepth + cheekSwell),
        THREE.MathUtils.lerp(innerPt.x, outerY, outerBlend),
        THREE.MathUtils.lerp(innerPt.y, outerZ, outerBlend),
      );
      uvs.push(uCoord, curveProgress);
    },
  });
  weldPolarSeamNormals(earpadGeometry, padSteps, radialSegments);
  earpadGeometry.setAttribute("uv1", earpadGeometry.getAttribute("uv"));
  return earpadGeometry;
}

function orientObjectOnShellFrame(targetObject, surfaceFrame, surfaceInset = 0) {
  targetObject.position.copy(surfaceFrame.position).addScaledVector(surfaceFrame.normal, surfaceInset);
  const zAxis = surfaceFrame.normal.clone().normalize();
  const xAxis = surfaceFrame.perimeterTangent
    .clone()
    .addScaledVector(zAxis, -surfaceFrame.perimeterTangent.dot(zAxis))
    .normalize();
  const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis).normalize();
  targetObject.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis));
}

function computeLocalRimScales(radialProgress, centerTheta, sideSign, dims) {
  const sampleDeltaTheta = 0.005;
  const pointThetaAhead = evaluateEarcupShellPoint(radialProgress, centerTheta + sampleDeltaTheta, sideSign, dims);
  const pointThetaBehind = evaluateEarcupShellPoint(radialProgress, centerTheta - sampleDeltaTheta, sideSign, dims);
  const arcScalePerRadian = pointThetaAhead.distanceTo(pointThetaBehind) / (2 * sampleDeltaTheta);

  const sampleDeltaU = 0.004;
  const clampedUpperU = Math.min(1, radialProgress + sampleDeltaU);
  const clampedLowerU = Math.max(0, radialProgress - sampleDeltaU);
  const pointOuterU = evaluateEarcupShellPoint(clampedUpperU, centerTheta, sideSign, dims);
  const pointInnerU = evaluateEarcupShellPoint(clampedLowerU, centerTheta, sideSign, dims);
  const radialScalePerUnitU = pointOuterU.distanceTo(pointInnerU) / Math.max(1e-5, clampedUpperU - clampedLowerU);
  return { arcScalePerRadian, radialScalePerUnitU };
}

function sampleInsetStadiumLoopOffsets(lengthTotal, widthTotal, chamferInset, capSegments = 10, straightSegments = 6) {
  const ringLength = Math.max(0.002, lengthTotal - 2 * chamferInset);
  const ringWidth = Math.max(0.0004, widthTotal - 2 * chamferInset);
  const halfStraight = Math.max(0.0004, (ringLength - ringWidth) / 2);
  const endRadius = ringWidth / 2;
  const loopOffsets = [];

  for (let capIndex = 0; capIndex <= capSegments; capIndex += 1) {
    const capAngle = -Math.PI / 2 + (capIndex / capSegments) * Math.PI;
    loopOffsets.push({ alongLength: halfStraight + endRadius * Math.cos(capAngle), acrossWidth: endRadius * Math.sin(capAngle) });
  }
  for (let edgeIndex = 1; edgeIndex < straightSegments; edgeIndex += 1) {
    loopOffsets.push({ alongLength: THREE.MathUtils.lerp(halfStraight, -halfStraight, edgeIndex / straightSegments), acrossWidth: endRadius });
  }
  for (let capIndex = 0; capIndex <= capSegments; capIndex += 1) {
    const capAngle = Math.PI / 2 + (capIndex / capSegments) * Math.PI;
    loopOffsets.push({ alongLength: -halfStraight + endRadius * Math.cos(capAngle), acrossWidth: endRadius * Math.sin(capAngle) });
  }
  for (let edgeIndex = 1; edgeIndex < straightSegments; edgeIndex += 1) {
    loopOffsets.push({ alongLength: THREE.MathUtils.lerp(-halfStraight, halfStraight, edgeIndex / straightSegments), acrossWidth: -endRadius });
  }
  return loopOffsets;
}

function buildCurvedRimStadiumGeometry(radialProgress, centerTheta, sideSign, lengthTotal, widthTotal, profileRingSpecs, inverseFrameMatrix, dims) {
  const { arcScalePerRadian, radialScalePerUnitU } = computeLocalRimScales(radialProgress, centerTheta, sideSign, dims);
  const radialDirectionSign = sideSign > 0 ? 1 : -1;
  const capSegments = 10;
  const straightSegments = 6;
  const ringVertexCount = (capSegments + 1) * 2 + (straightSegments - 1) * 2;
  const ringCount = profileRingSpecs.length;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let ringIndex = 0; ringIndex < ringCount; ringIndex += 1) {
    const ringSpec = profileRingSpecs[ringIndex];
    const loopOffsets = sampleInsetStadiumLoopOffsets(lengthTotal, widthTotal, ringSpec.chamferInset, capSegments, straightSegments);
    const vCoord = ringCount > 1 ? ringIndex / (ringCount - 1) : 0;
    for (let vertexIndex = 0; vertexIndex < ringVertexCount; vertexIndex += 1) {
      const offsetSample = loopOffsets[vertexIndex];
      const thetaSample = centerTheta + offsetSample.alongLength / arcScalePerRadian;
      const radialSample = THREE.MathUtils.clamp(radialProgress + (offsetSample.acrossWidth / radialScalePerUnitU) * radialDirectionSign, 0, 1);
      const sampledFrame = evaluateShellSurfaceFrame(radialSample, thetaSample, sideSign, dims);
      const localPoint = sampledFrame.position.clone().addScaledVector(sampledFrame.normal, ringSpec.heightOffset).applyMatrix4(inverseFrameMatrix);
      positions.push(localPoint.x, localPoint.y, localPoint.z);
      uvs.push(vertexIndex / ringVertexCount, vCoord);
    }
  }

  for (let ringIndex = 0; ringIndex < ringCount - 1; ringIndex += 1) {
    const cur = ringIndex * ringVertexCount;
    const nxt = (ringIndex + 1) * ringVertexCount;
    for (let segmentIndex = 0; segmentIndex < ringVertexCount; segmentIndex += 1) {
      const ns = (segmentIndex + 1) % ringVertexCount;
      indices.push(cur + segmentIndex, nxt + segmentIndex, cur + ns, nxt + segmentIndex, nxt + ns, cur + ns);
    }
  }

  const stadiumGeometry = new THREE.BufferGeometry();
  stadiumGeometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  stadiumGeometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  stadiumGeometry.setIndex(indices);
  stadiumGeometry.computeVertexNormals();
  return stadiumGeometry;
}

function buildCurvedStadiumPatchGeometry(radialProgress, centerTheta, sideSign, slotLength, slotWidth, surfaceOffset, inverseFrameMatrix, dims) {
  const { arcScalePerRadian, radialScalePerUnitU } = computeLocalRimScales(radialProgress, centerTheta, sideSign, dims);
  const radialDirectionSign = sideSign > 0 ? 1 : -1;
  const halfStraight = Math.max(0.0002, (slotLength - slotWidth) * 0.5);
  const halfW = slotWidth * 0.5;
  const flatGeo = new THREE.ShapeGeometry(createStadiumShape(slotLength, slotWidth), 14);
  const posAttr = flatGeo.getAttribute("position");
  const positions = new Float32Array(posAttr.count * 3);
  const normals = new Float32Array(posAttr.count * 3);
  const uvs = new Float32Array(posAttr.count * 2);

  for (let i = 0; i < posAttr.count; i += 1) {
    const lx = posAttr.getX(i);
    const ly = posAttr.getY(i);
    const thetaSample = centerTheta + lx / arcScalePerRadian;
    const radialSample = THREE.MathUtils.clamp(radialProgress + (ly / radialScalePerUnitU) * radialDirectionSign, 0, 1);
    const sampledFrame = evaluateShellSurfaceFrame(radialSample, thetaSample, sideSign, dims);
    const localPt = sampledFrame.position.clone().addScaledVector(sampledFrame.normal, surfaceOffset).applyMatrix4(inverseFrameMatrix);
    const localNrm = sampledFrame.normal.clone().transformDirection(inverseFrameMatrix).normalize();

    positions[i * 3] = localPt.x;
    positions[i * 3 + 1] = localPt.y;
    positions[i * 3 + 2] = localPt.z;
    normals[i * 3] = localNrm.x;
    normals[i * 3 + 1] = localNrm.y;
    normals[i * 3 + 2] = localNrm.z;
    uvs[i * 2] = THREE.MathUtils.clamp((lx / Math.max(1e-5, halfStraight + halfW)) * 0.5 + 0.5, 0, 1);
    uvs[i * 2 + 1] = THREE.MathUtils.clamp((ly / Math.max(1e-5, halfW)) * 0.5 + 0.5, 0, 1);
  }

  flatGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  flatGeo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  flatGeo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  return flatGeo;
}

function createFlushMicGrilleSlot(slotName, radialProgress, thetaRadians, sideSign, slotLength, slotWidth, materials, dims) {
  const slotGroup = new THREE.Group();
  slotGroup.name = slotName;
  const surfaceFrame = evaluateShellSurfaceFrame(radialProgress, thetaRadians, sideSign, dims);
  orientObjectOnShellFrame(slotGroup, surfaceFrame, 0);
  slotGroup.updateMatrix();
  const inverseFrameMatrix = slotGroup.matrix.clone().invert();

  const collarRings = [
    { chamferInset: slotWidth * 0.46, heightOffset: -0.0005 },
    { chamferInset: 0.0012, heightOffset: -0.0005 },
    { chamferInset: 0.0005, heightOffset: 0.0011 },
    { chamferInset: 0.0, heightOffset: 0.0004 },
    { chamferInset: 0.0, heightOffset: -0.0012 },
  ];
  const collarMesh = new THREE.Mesh(
    buildCurvedRimStadiumGeometry(radialProgress, thetaRadians, sideSign, slotLength + 0.0044, slotWidth + 0.0042, collarRings, inverseFrameMatrix, dims),
    materials.micBezelMaterial,
  );
  collarMesh.name = `${slotName}Collar`;

  const plateMesh = new THREE.Mesh(
    buildCurvedStadiumPatchGeometry(radialProgress, thetaRadians, sideSign, slotLength, slotWidth, 0.00135, inverseFrameMatrix, dims),
    materials.micSlotPlateMaterial,
  );
  plateMesh.name = `${slotName}Mesh`;

  slotGroup.add(collarMesh, plateMesh);
  return slotGroup;
}

function sampleShellUAtArcOffset(radialProgress, centerTheta, sideSign, arcDelta, dims) {
  const samples = 120;
  const uMin = 0.65;
  const uMax = 0.998;
  const uTable = new Float32Array(samples + 1);
  const sTable = new Float32Array(samples + 1);
  let prev = evaluateEarcupShellPoint(uMin, centerTheta, sideSign, dims);
  uTable[0] = uMin;
  sTable[0] = 0;
  let centerS = 0;
  let foundCenter = false;
  for (let i = 1; i <= samples; i += 1) {
    const u = THREE.MathUtils.lerp(uMin, uMax, i / samples);
    const cur = evaluateEarcupShellPoint(u, centerTheta, sideSign, dims);
    uTable[i] = u;
    sTable[i] = sTable[i - 1] + cur.distanceTo(prev);
    prev = cur;
    if (!foundCenter && u >= radialProgress) {
      const frac = (radialProgress - uTable[i - 1]) / Math.max(1e-6, u - uTable[i - 1]);
      centerS = THREE.MathUtils.lerp(sTable[i - 1], sTable[i], frac);
      foundCenter = true;
    }
  }
  const targetS = THREE.MathUtils.clamp(centerS + arcDelta, 0, sTable[samples]);
  for (let i = 1; i <= samples; i += 1) {
    if (sTable[i] >= targetS) {
      const frac = (targetS - sTable[i - 1]) / Math.max(1e-6, sTable[i] - sTable[i - 1]);
      return THREE.MathUtils.lerp(uTable[i - 1], uTable[i], frac);
    }
  }
  return uMax;
}

function buildConformalAoPatchGeometry(radialProgress, centerTheta, sideSign, patchLength, patchWidth, surfaceOffset, dims, segsU = 10, segsV = 8) {
  const { arcScalePerRadian } = computeLocalRimScales(radialProgress, centerTheta, sideSign, dims);
  const radialDirectionSign = sideSign > 0 ? 1 : -1;
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= segsV; iv += 1) {
    const vFrac = iv / segsV;
    const acrossOffset = (vFrac - 0.5) * patchWidth;
    for (let iu = 0; iu <= segsU; iu += 1) {
      const uFrac = iu / segsU;
      const alongOffset = (uFrac - 0.5) * patchLength;
      const thetaSample = centerTheta + alongOffset / arcScalePerRadian;
      const radialSample = sampleShellUAtArcOffset(radialProgress, thetaSample, sideSign, acrossOffset * radialDirectionSign, dims);
      const fr = evaluateShellSurfaceFrame(radialSample, thetaSample, sideSign, dims);
      const pt = fr.position.clone().addScaledVector(fr.normal, surfaceOffset);
      positions.push(pt.x, pt.y, pt.z);
      normals.push(fr.normal.x, fr.normal.y, fr.normal.z);
      uvs.push(uFrac, vFrac);
    }
  }
  const stride = segsU + 1;
  for (let iv = 0; iv < segsV; iv += 1) {
    for (let iu = 0; iu < segsU; iu += 1) {
      const a = iv * stride + iu;
      const b = (iv + 1) * stride + iu;
      const c = iv * stride + iu + 1;
      const d = (iv + 1) * stride + iu + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function createRecessedSlimButton(buttonName, radialProgress, centerTheta, sideSign, buttonLength, buttonWidth, materials, dims) {
  const buttonGroup = new THREE.Group();
  buttonGroup.name = buttonName;
  const centerFrame = evaluateShellSurfaceFrame(radialProgress, centerTheta, sideSign, dims);
  orientObjectOnShellFrame(buttonGroup, centerFrame, 0);
  buttonGroup.updateMatrix();
  const inverseFrameMatrix = buttonGroup.matrix.clone().invert();

  const wellWidth = buttonWidth + 0.0030;
  const wellProfileRings = [
    { chamferInset: wellWidth * 0.48, heightOffset: 0.0004 },
    { chamferInset: 0.001, heightOffset: 0.0004 },
    { chamferInset: 0.0004, heightOffset: 0.0009 },
    { chamferInset: 0.0, heightOffset: -0.0012 },
  ];
  const slotWellMesh = new THREE.Mesh(
    buildCurvedRimStadiumGeometry(radialProgress, centerTheta, sideSign, buttonLength + 0.0032, wellWidth, wellProfileRings, inverseFrameMatrix, dims),
    materials.portAoMoatMaterial,
  );
  slotWellMesh.name = `${buttonName}Well`;

  const capProfileRings = [
    { chamferInset: buttonWidth * 0.48, heightOffset: 0.0068 },
    { chamferInset: buttonWidth * 0.24, heightOffset: 0.0065 },
    { chamferInset: buttonWidth * 0.11, heightOffset: 0.0056 },
    { chamferInset: 0.0, heightOffset: 0.0034 },
    { chamferInset: 0.0, heightOffset: 0.0002 },
  ];
  const capGeo = buildCurvedRimStadiumGeometry(radialProgress, centerTheta, sideSign, buttonLength, buttonWidth, capProfileRings, inverseFrameMatrix, dims);
  const pos = capGeo.getAttribute("position");
  const colors = new Float32Array(pos.count * 3);
  const ringCount = capProfileRings.length;
  const perRing = Math.round(pos.count / ringCount);
  const ringAos = [1.0, 1.0, 0.96, 0.80, 0.56];
  for (let i = 0; i < pos.count; i += 1) {
    const ao = ringAos[Math.min(ringCount - 1, Math.floor(i / Math.max(1, perRing)))];
    colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = ao;
  }
  capGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const capMesh = new THREE.Mesh(capGeo, materials.buttonCapMaterial);
  capMesh.name = `${buttonName}Cap`;

  buttonGroup.add(slotWellMesh, capMesh);
  return buttonGroup;
}

function createCircularPowerButton(radialProgress, centerTheta, sideSign, materials, dims) {
  const powerGroup = new THREE.Group();
  powerGroup.name = "powerButton";
  orientObjectOnShellFrame(powerGroup, evaluateShellSurfaceFrame(radialProgress, centerTheta, sideSign, dims), -0.0012);

  const wellRadius = 0.0226;
  const capRadius = 0.0185;
  const wellGeo = new THREE.LatheGeometry([
    new THREE.Vector2(wellRadius, -0.0022),
    new THREE.Vector2(wellRadius, 0.0015),
    new THREE.Vector2(capRadius + 0.0005, 0.0015),
    new THREE.Vector2(capRadius, -0.0020),
  ], 32);
  wellGeo.rotateX(Math.PI / 2);
  const wellMesh = new THREE.Mesh(wellGeo, materials.portAoMoatMaterial);
  wellMesh.name = "powerButtonWell";

  const capGeo = new THREE.LatheGeometry([
    new THREE.Vector2(capRadius, -0.001),
    new THREE.Vector2(capRadius, 0.0022),
    new THREE.Vector2(capRadius * 0.90, 0.0045),
    new THREE.Vector2(capRadius * 0.70, 0.0054),
    new THREE.Vector2(0, 0.0056),
  ], 32);
  capGeo.rotateX(Math.PI / 2);
  const pos = capGeo.getAttribute("position");
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    const ao = THREE.MathUtils.lerp(0.56, 1.0, THREE.MathUtils.clamp((pos.getZ(i) - 0.0006) / 0.0030, 0, 1));
    colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = ao;
  }
  capGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const capMesh = new THREE.Mesh(capGeo, materials.buttonCapMaterial);
  capMesh.name = "powerButtonCap";

  powerGroup.add(wellMesh, capMesh);
  return powerGroup;
}

function buildCurvedSilkscreenStripGeometry(radialProgress, centerTheta, sideSign, stripLength, stripWidth, inverseFrameMatrix, dims, surfaceOffset = 0.0021) {
  const { arcScalePerRadian } = computeLocalRimScales(radialProgress, centerTheta, sideSign, dims);
  const radialDirectionSign = sideSign > 0 ? 1 : -1;
  const lengthSegments = 20;
  const widthSegments = 8;
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let rowIndex = 0; rowIndex <= widthSegments; rowIndex += 1) {
    const vFraction = rowIndex / widthSegments;
    const acrossOffset = (vFraction - 0.5) * stripWidth;
    for (let colIndex = 0; colIndex <= lengthSegments; colIndex += 1) {
      const uFraction = colIndex / lengthSegments;
      const alongOffset = (0.5 - uFraction) * stripLength;
      const thetaSample = centerTheta + alongOffset / arcScalePerRadian;
      const radialSample = sampleShellUAtArcOffset(radialProgress, thetaSample, sideSign, acrossOffset * radialDirectionSign, dims);
      const sampledFrame = evaluateShellSurfaceFrame(radialSample, thetaSample, sideSign, dims);
      const localPoint = sampledFrame.position.clone().addScaledVector(sampledFrame.normal, surfaceOffset).applyMatrix4(inverseFrameMatrix);
      const localNormal = sampledFrame.normal.clone().transformDirection(inverseFrameMatrix).normalize();
      positions.push(localPoint.x, localPoint.y, localPoint.z);
      normals.push(localNormal.x, localNormal.y, localNormal.z);
      uvs.push(uFraction, 1 - vFraction);
    }
  }
  const rowStride = lengthSegments + 1;
  for (let rowIndex = 0; rowIndex < widthSegments; rowIndex += 1) {
    for (let colIndex = 0; colIndex < lengthSegments; colIndex += 1) {
      const a = rowIndex * rowStride + colIndex;
      const b = (rowIndex + 1) * rowStride + colIndex;
      const c = rowIndex * rowStride + colIndex + 1;
      const d = (rowIndex + 1) * rowStride + colIndex + 1;
      indices.push(a, b, c, b, d, c);
    }
  }
  const stripGeometry = new THREE.BufferGeometry();
  stripGeometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  stripGeometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  stripGeometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  stripGeometry.setIndex(indices);
  return stripGeometry;
}

function createCurvedSilkscreenLabel(labelName, radialProgress, centerTheta, sideSign, stripLength, stripWidth, labelMaterial, dims) {
  const centerFrame = evaluateShellSurfaceFrame(radialProgress, centerTheta, sideSign, dims);
  const frameAnchor = new THREE.Object3D();
  orientObjectOnShellFrame(frameAnchor, centerFrame, 0);
  frameAnchor.updateMatrix();
  const labelMesh = new THREE.Mesh(
    buildCurvedSilkscreenStripGeometry(radialProgress, centerTheta, sideSign, stripLength, stripWidth, frameAnchor.matrix.clone().invert(), dims, 0.0021),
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

  const rimBossGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.027, -0.006),
    new THREE.Vector2(0.0258, 0.0022),
    new THREE.Vector2(0.0242, 0.0046),
    new THREE.Vector2(0.023, 0.0044),
    new THREE.Vector2(0.0215, 0.0018),
  ], 32);
  rimBossGeo.rotateX(Math.PI / 2);

  const baseGutterGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.0282, -0.003),
    new THREE.Vector2(0.0276, 0.0005),
    new THREE.Vector2(0.0256, 0.0011),
    new THREE.Vector2(0.0252, -0.003),
  ], 32);
  baseGutterGeo.rotateX(Math.PI / 2);

  const bushingGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.023, 0.0018),
    new THREE.Vector2(0.023, 0.003),
    new THREE.Vector2(0.0214, 0.0046),
    new THREE.Vector2(0.018, 0.0046),
    new THREE.Vector2(0.0165, 0.003),
    new THREE.Vector2(0.0165, -0.002),
  ], 32);
  bushingGeo.rotateX(Math.PI / 2);

  const boreGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.0165, 0.0018),
    new THREE.Vector2(0.0165, -0.0045),
    new THREE.Vector2(0.0, -0.0045),
  ], 28);
  boreGeo.rotateX(Math.PI / 2);

  audioJackGroup.add(
    new THREE.Mesh(baseGutterGeo, materials.portAoMoatMaterial),
    new THREE.Mesh(rimBossGeo, materials.matteShellMaterial),
    new THREE.Mesh(bushingGeo, materials.satinMetalMaterial),
    new THREE.Mesh(boreGeo, materials.recessedCavityMaterial),
  );
  return audioJackGroup;
}

function createStatusLed(ledFrame, materials) {
  const statusLedGroup = new THREE.Group();
  statusLedGroup.name = "statusLed";
  orientObjectOnShellFrame(statusLedGroup, ledFrame, 0);

  const pinholeGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.0072, -0.0016),
    new THREE.Vector2(0.0064, 0.0002),
    new THREE.Vector2(0.0052, 0.0013),
    new THREE.Vector2(0.004, 0.0013),
    new THREE.Vector2(0.0028, 0.0008),
    new THREE.Vector2(0.0028, -0.0015),
  ], 20);
  pinholeGeo.rotateX(Math.PI / 2);

  const ledCoreGeo = new THREE.CylinderGeometry(0.0026, 0.0026, 0.0016, 16);
  ledCoreGeo.rotateX(Math.PI / 2);
  const ledCoreMesh = new THREE.Mesh(ledCoreGeo, materials.statusLedMaterial);
  ledCoreMesh.position.z = 0.0002;
  statusLedGroup.add(new THREE.Mesh(pinholeGeo, materials.portAoMoatMaterial), ledCoreMesh);
  return statusLedGroup;
}

function createSideControlsAndPorts(sideSign, materials, dims) {
  const hardwareElements = [];
  const flankHardwareU = 0.835;
  const silkscreenLabelU = 0.905;

  if (sideSign > 0) {
    const jackTheta = -Math.PI * 0.46;
    hardwareElements.push(createAudioJack35mm(evaluateShellSurfaceFrame(flankHardwareU, jackTheta, sideSign, dims), materials));
    hardwareElements.push(new THREE.Mesh(buildConformalAoPatchGeometry(flankHardwareU, jackTheta, sideSign, 0.064, 0.064, 0.00028, dims, 8, 8), materials.portAoDecalCircleMaterial));

    const powerTheta = -Math.PI * 0.61;
    hardwareElements.push(createCircularPowerButton(flankHardwareU, powerTheta, sideSign, materials, dims));
    hardwareElements.push(new THREE.Mesh(buildConformalAoPatchGeometry(flankHardwareU, powerTheta, sideSign, 0.056, 0.056, 0.00028, dims, 8, 8), materials.portAoDecalCircleMaterial));
    hardwareElements.push(createCurvedSilkscreenLabel("powerSilkscreenLabel", silkscreenLabelU, powerTheta, sideSign, 0.054, 0.017, materials.powerLabelMaterial, dims));

    const ledTheta = -Math.PI * 0.69;
    hardwareElements.push(createStatusLed(evaluateShellSurfaceFrame(flankHardwareU, ledTheta, sideSign, dims), materials));
    hardwareElements.push(new THREE.Mesh(buildConformalAoPatchGeometry(flankHardwareU, ledTheta, sideSign, 0.020, 0.020, 0.00028, dims, 6, 6), materials.portAoDecalCircleMaterial));

    const ncAmbTheta = -Math.PI * 0.77;
    hardwareElements.push(createRecessedSlimButton("ncAmbButton", flankHardwareU, ncAmbTheta, sideSign, 0.082, 0.017, materials, dims));
    hardwareElements.push(new THREE.Mesh(buildConformalAoPatchGeometry(flankHardwareU, ncAmbTheta, sideSign, 0.098, 0.032, 0.00028, dims, 10, 6), materials.portAoDecalStadiumMaterial));
    hardwareElements.push(createCurvedSilkscreenLabel("ncAmbSilkscreenLabel", silkscreenLabelU, ncAmbTheta, sideSign, 0.068, 0.019, materials.ncAmbLabelMaterial, dims));
  } else {
    const usbTheta = -Math.PI * 0.56;
    const usbFrame = evaluateShellSurfaceFrame(flankHardwareU, usbTheta, sideSign, dims);
    const usbCPortGroup = new THREE.Group();
    usbCPortGroup.name = "usbCPort";

    const usbOuterShape = createStadiumShape(0.050, 0.019);
    usbOuterShape.holes.push(new THREE.Path(createStadiumShape(0.041, 0.012).getPoints(28)));
    const usbCollarGeo = new THREE.ExtrudeGeometry(usbOuterShape, {
      depth: 0.005, bevelEnabled: true, bevelThickness: 0.0014, bevelSize: 0.0014, bevelSegments: 4, curveSegments: 20,
    });
    normalizePlanarUVs(usbCollarGeo, 0.028, 0.012);
    const usbCollarMesh = new THREE.Mesh(usbCollarGeo, materials.usbMetalLinerMaterial);
    usbCollarMesh.name = "usbCBezelCollar";

    const lipOuterShape = createStadiumShape(0.0432, 0.0142);
    lipOuterShape.holes.push(new THREE.Path(createStadiumShape(0.0396, 0.0108).getPoints(28)));
    const usbInnerLipGeo = new THREE.ExtrudeGeometry(lipOuterShape, {
      depth: 0.0042, bevelEnabled: true, bevelThickness: 0.0005, bevelSize: 0.0004, bevelSegments: 3, curveSegments: 20,
    });
    usbInnerLipGeo.translate(0, 0, 0.0017);
    const usbInnerLipMesh = new THREE.Mesh(usbInnerLipGeo, materials.usbInnerLipMaterial);
    usbInnerLipMesh.name = "usbCInnerChamferLip";

    const usbCavityGeo = new THREE.ShapeGeometry(createStadiumShape(0.041, 0.012), 18);
    usbCavityGeo.translate(0, 0, 0.0013);
    const usbCavityMesh = new THREE.Mesh(usbCavityGeo, materials.recessedCavityMaterial);
    usbCavityMesh.name = "usbCCavityRecess";

    const tongueSideMat = materials.usbTongueMaterial;
    const usbTongueMesh = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.0030, 0.0050), [
      tongueSideMat, tongueSideMat,
      materials.usbTongueBroadPinMaterial, materials.usbTongueBroadPinMaterial,
      materials.usbTongueTipPinMaterial, tongueSideMat,
    ]);
    usbTongueMesh.position.z = 0.0037;
    usbTongueMesh.name = "usbCTongue";

    usbCPortGroup.add(usbCollarMesh, usbInnerLipMesh, usbCavityMesh, usbTongueMesh);
    orientObjectOnShellFrame(usbCPortGroup, usbFrame, -0.0011);
    hardwareElements.push(usbCPortGroup);
    hardwareElements.push(new THREE.Mesh(buildConformalAoPatchGeometry(flankHardwareU, usbTheta, sideSign, 0.068, 0.034, 0.00028, dims, 10, 6), materials.portAoDecalStadiumUsbMaterial));

    const chargeLedTheta = -Math.PI * 0.64;
    const chargeLedFrame = evaluateShellSurfaceFrame(flankHardwareU, chargeLedTheta, sideSign, dims);
    const chargePinholeGeo = new THREE.LatheGeometry([
      new THREE.Vector2(0.0078, -0.0016),
      new THREE.Vector2(0.0072, 0.0002),
      new THREE.Vector2(0.0056, 0.0014),
      new THREE.Vector2(0.0042, 0.0010),
      new THREE.Vector2(0.0042, -0.0015),
    ], 20);
    chargePinholeGeo.rotateX(Math.PI / 2);
    const chargePinholeMesh = new THREE.Mesh(chargePinholeGeo, materials.portAoMoatMaterial);
    orientObjectOnShellFrame(chargePinholeMesh, chargeLedFrame, -0.0002);
    hardwareElements.push(chargePinholeMesh);

    const chargingLedGeo = new THREE.CylinderGeometry(0.0040, 0.0040, 0.0045, 16);
    chargingLedGeo.rotateX(Math.PI / 2);
    const chargingLedMesh = new THREE.Mesh(chargingLedGeo, materials.chargingLedMaterial);
    orientObjectOnShellFrame(chargingLedMesh, chargeLedFrame, -0.0006);
    hardwareElements.push(chargingLedMesh);
    hardwareElements.push(new THREE.Mesh(buildConformalAoPatchGeometry(flankHardwareU, chargeLedTheta, sideSign, 0.022, 0.022, 0.00028, dims, 6, 6), materials.portAoDecalCircleMaterial));
  }

  return hardwareElements;
}

export function createEarcupAssembly(sideSign, materials, dims) {
  const sideLabel = sideSign > 0 ? "left" : "right";
  const earcupGroup = new THREE.Group();
  earcupGroup.name = `${sideLabel}EarcupAssembly`;

  const radialSegs = 144;
  const tfRings = 20;
  const osRings = 36;
  const touchFaceGeometry = buildRadialSliceGeometry(sideSign, 0, TOUCH_FACE_BOUNDARY_U, tfRings, radialSegs, dims);
  const outerShellGeometry = buildRadialSliceGeometry(sideSign, TOUCH_FACE_BOUNDARY_U, 1, osRings, radialSegs, dims);
  {
    const nTf = touchFaceGeometry.getAttribute("normal");
    const nOs = outerShellGeometry.getAttribute("normal");
    const stride = radialSegs + 1;
    const tfOuterStart = tfRings * stride;
    const va = new THREE.Vector3();
    const vb = new THREE.Vector3();
    for (let s = 0; s <= radialSegs; s += 1) {
      va.fromBufferAttribute(nTf, tfOuterStart + s);
      vb.fromBufferAttribute(nOs, s);
      va.add(vb).normalize();
      nTf.setXYZ(tfOuterStart + s, va.x, va.y, va.z);
      nOs.setXYZ(s, va.x, va.y, va.z);
    }
    nTf.needsUpdate = true;
    nOs.needsUpdate = true;
  }

  const touchFaceMesh = new THREE.Mesh(touchFaceGeometry, materials.touchFaceMaterial);
  touchFaceMesh.name = "earcupTouchFace";
  const earcupShell = new THREE.Mesh(outerShellGeometry, materials.matteShellMaterial);
  earcupShell.name = "earcupShell";

  const touchSeamSegs = 144;
  const touchRibbonGeo = buildLoftedGeometry({
    ringCount: 1,
    segmentCount: touchSeamSegs,
    flipWinding: sideSign <= 0,
    fillVertex(rIdx, _sIdx, uCoord, _vCoord, positions, uvs) {
      const theta = uCoord * Math.PI * 2;
      const uVal = rIdx === 0 ? TOUCH_FACE_BOUNDARY_U - 0.0022 : TOUCH_FACE_BOUNDARY_U + 0.0022;
      const fr = evaluateShellSurfaceFrame(uVal, theta, sideSign, dims);
      const p = fr.position.clone().addScaledVector(fr.normal, 0.00022);
      positions.push(p.x, p.y, p.z);
      uvs.push(uCoord, rIdx);
    },
  });
  weldPolarSeamNormals(touchRibbonGeo, 1, touchSeamSegs);
  const touchSeamMesh = new THREE.Mesh(touchRibbonGeo, materials.touchSeamMaterial);
  touchSeamMesh.name = `${sideLabel}TouchPanelSeam`;

  const earpadCushion = new THREE.Mesh(buildTailoredEarpadGeometry(sideSign, dims), materials.earpadLeatheretteMaterial);
  earpadCushion.name = "earpadCushion";

  const seamPoints = [];
  for (let i = 0; i < 128; i += 1) {
    const theta = (i / 128) * Math.PI * 2;
    const sinTheta = Math.sin(theta);
    const cosTheta = Math.cos(theta);
    seamPoints.push(new THREE.Vector3(
      sideSign * 0.0004,
      (dims.earcupHalfHeightY + 0.0024) * sinTheta,
      (dims.earcupHalfDepthZ + 0.0024) * cosTheta * (1 - 0.04 * sinTheta),
    ));
  }
  const seamMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seamPoints, true), 128, 0.0014, 8, true), materials.padSeamMaterial);
  seamMesh.name = `${sideLabel}PadSeamHairline`;

  const innerBaffleGeo = new THREE.CircleGeometry(0.415, 48);
  innerBaffleGeo.rotateY(-sideSign * (Math.PI / 2));
  innerBaffleGeo.scale(1, 0.96, 0.72);
  const innerBaffleMesh = new THREE.Mesh(innerBaffleGeo, materials.recessedCavityMaterial);
  innerBaffleMesh.position.x = -sideSign * 0.008;

  const scrimGeo = new THREE.CircleGeometry(0.355, 48);
  scrimGeo.rotateY(-sideSign * (Math.PI / 2));
  scrimGeo.scale(1, 0.94, 0.68);
  const acousticScrim = new THREE.Mesh(scrimGeo, materials.acousticScrimMaterial);
  acousticScrim.position.x = -sideSign * 0.018;
  acousticScrim.name = "acousticScrim";

  if (sideSign > 0) {
    const irGroup = new THREE.Group();
    irGroup.name = "leftWearProximitySensor";
    const irBezelGeo = new THREE.ExtrudeGeometry(createStadiumShape(0.064, 0.038, false), {
      depth: 0.002, bevelEnabled: true, bevelThickness: 0.0008, bevelSize: 0.0008, bevelSegments: 2, curveSegments: 14,
    });
    irBezelGeo.rotateY(-Math.PI / 2);
    const irBezelMesh = new THREE.Mesh(irBezelGeo, materials.irBezelMaterial);
    irBezelMesh.position.set(-0.0205, 0.142, -0.056);

    const irLensGeo = new THREE.ShapeGeometry(createStadiumShape(0.048, 0.024, false), 14);
    irLensGeo.rotateY(-Math.PI / 2);
    const irLensMesh = new THREE.Mesh(irLensGeo, materials.irSensorMaterial);
    irLensMesh.position.set(-0.0235, 0.142, -0.056);
    irGroup.add(irBezelMesh, irLensMesh);
    earcupGroup.add(irGroup);
  }

  earcupGroup.add(
    touchFaceMesh,
    earcupShell,
    touchSeamMesh,
    earpadCushion,
    seamMesh,
    innerBaffleMesh,
    acousticScrim,
    createFlushMicGrilleSlot("micGrilleUpperRear", 0.855, Math.PI * 0.68, sideSign, 0.072, 0.013, materials, dims),
    createFlushMicGrilleSlot("micGrilleFrontUpper", 0.855, Math.PI * 0.24, sideSign, 0.072, 0.013, materials, dims),
    createFlushMicGrilleSlot("micGrilleFrontLower", 0.855, -Math.PI * 0.14, sideSign, 0.064, 0.012, materials, dims),
    createFlushMicGrilleSlot("micGrilleRearLower", 0.855, -Math.PI * 0.86, sideSign, 0.064, 0.012, materials, dims),
    ...createSideControlsAndPorts(sideSign, materials, dims),
  );

  return { earcupGroup, touchFaceMesh, earcupShell, earpadCushion, acousticScrim };
}
