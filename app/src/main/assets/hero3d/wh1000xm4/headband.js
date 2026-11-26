import * as THREE from "three";
import { HEADPHONE_DIMENSIONS, clampUnitRange } from "./dimensions.js";
import { buildLoftedGeometry, createStadiumShape, evalSuperellipse } from "./geometryUtils.js";

function createHeadbandCrossSectionProfile(segmentSteps, radialSteps) {
  const profilePoints = [];

  for (let pathStep = 0; pathStep <= segmentSteps; pathStep += 1) {
    const uProgress = pathStep / segmentSteps;
    const distanceFromCenter = Math.abs(uProgress - 0.5) * 2;
    const centerCrownWeight = Math.pow(Math.cos((Math.PI * 0.5) * distanceFromCenter), 0.72);
    const crownPaddingBulge = Math.pow(Math.max(0, Math.cos((Math.PI * 0.5) * distanceFromCenter)), 1.45);
    const halfWidthZ = THREE.MathUtils.lerp(
      HEADPHONE_DIMENSIONS.headbandTipHalfWidthZ,
      HEADPHONE_DIMENSIONS.headbandCrownHalfWidthZ,
      centerCrownWeight,
    );
    const halfThicknessR = THREE.MathUtils.lerp(
      HEADPHONE_DIMENSIONS.headbandTipHalfThicknessR,
      HEADPHONE_DIMENSIONS.headbandCrownHalfThicknessR,
      centerCrownWeight,
    );

    const ringOffsets = [];
    for (let ringStep = 0; ringStep <= radialSteps; ringStep += 1) {
      const phiAngle = (ringStep / radialSteps) * Math.PI * 2;
      const cosPhi = Math.cos(phiAngle);
      const sinPhi = Math.sin(phiAngle);

      const radialEnvelope = evalSuperellipse(
        cosPhi,
        sinPhi,
        halfThicknessR,
        halfWidthZ,
        2 / 2.6,
      );
      let radialOffset = radialEnvelope.x;
      if (cosPhi < 0) {
        const innerFlatten = 0.76 - 0.24 * Math.abs(sinPhi) + 0.34 * crownPaddingBulge;
        radialOffset = -halfThicknessR * Math.pow(-cosPhi, 0.90) * innerFlatten;
      }

      ringOffsets.push({
        radialOffset,
        widthOffsetZ: radialEnvelope.y,
      });
    }
    profilePoints.push(ringOffsets);
  }

  return profilePoints;
}

function updateHeadbandBandPositions(
  archCurve,
  segmentSteps,
  radialSteps,
  bandGeometry,
  crossSectionProfile,
  scratchVectors,
) {
  const {
    centerPointScratch,
    tangentScratch,
    outwardRadialScratch,
    vertexPositionScratch,
    depthAxisVector,
  } = scratchVectors;

  const positionAttr = bandGeometry.attributes.position;
  let vertexIndex = 0;

  for (let pathStep = 0; pathStep <= segmentSteps; pathStep += 1) {
    const curveProgress = pathStep / segmentSteps;
    archCurve.getPointAt(curveProgress, centerPointScratch);
    archCurve.getTangentAt(curveProgress, tangentScratch);
    outwardRadialScratch.crossVectors(tangentScratch, depthAxisVector).normalize();

    const ringProfile = crossSectionProfile[pathStep];
    for (let ringStep = 0; ringStep <= radialSteps; ringStep += 1) {
      const sample = ringProfile[ringStep];
      vertexPositionScratch
        .copy(centerPointScratch)
        .addScaledVector(outwardRadialScratch, sample.radialOffset);
      vertexPositionScratch.z += sample.widthOffsetZ;

      positionAttr.setXYZ(
        vertexIndex,
        vertexPositionScratch.x,
        vertexPositionScratch.y,
        vertexPositionScratch.z,
      );
      vertexIndex += 1;
    }
  }

  positionAttr.needsUpdate = true;
  bandGeometry.computeVertexNormals();
}

function buildHeadbandBandGeometry(
  archCurve,
  segmentSteps,
  radialSteps,
  crossSectionProfile,
  scratchVectors,
) {
  const vertexCount = (segmentSteps + 1) * (radialSteps + 1);
  const placeholderPositions = new Float32Array(vertexCount * 3);
  const placeholderUvs = new Float32Array(vertexCount * 2);
  let vertexIndex = 0;

  const bandGeometry = buildLoftedGeometry({
    ringCount: segmentSteps,
    segmentCount: radialSteps,
    flipWinding: false,
    fillVertex(_r, _s, uCoord, vCoord) {
      placeholderUvs[vertexIndex * 2] = uCoord * 4;
      placeholderUvs[vertexIndex * 2 + 1] = vCoord * 8;
      vertexIndex += 1;
    },
  });
  bandGeometry.setAttribute("position", new THREE.BufferAttribute(placeholderPositions, 3));
  bandGeometry.setAttribute("uv", new THREE.BufferAttribute(placeholderUvs, 2));

  updateHeadbandBandPositions(
    archCurve,
    segmentSteps,
    radialSteps,
    bandGeometry,
    crossSectionProfile,
    scratchVectors,
  );
  return bandGeometry;
}

function updateFlexedControlPoints(flexedControlPoints, flexRatio) {
  const baseControlPoints = HEADPHONE_DIMENSIONS.headbandArchControlPoints;
  const crownPointIndex = Math.floor(baseControlPoints.length / 2);
  const crownY = baseControlPoints[crownPointIndex].y;
  const maxTipX = Math.abs(baseControlPoints[0].x);
  const verticalScale = 1 - 0.55 * flexRatio;

  for (let pointIndex = 0; pointIndex < baseControlPoints.length; pointIndex += 1) {
    const basePoint = baseControlPoints[pointIndex];
    const normalizedFromCrown = maxTipX > 0 ? Math.abs(basePoint.x) / maxTipX : 0;
    const outwardExpansion =
      0.42 * flexRatio * (0.35 + 0.65 * Math.pow(normalizedFromCrown, 0.8));

    flexedControlPoints[pointIndex].set(
      basePoint.x * (1 + outwardExpansion),
      crownY + (basePoint.y - crownY) * verticalScale,
      basePoint.z,
    );
  }
}

function createHeadbandEndCap(tipPosition, downwardTangent, sideSign, materials) {
  const sideLabel = sideSign > 0 ? "left" : "right";
  const endCapGroup = new THREE.Group();
  endCapGroup.name = `${sideLabel}HeadbandEndCap`;
  endCapGroup.position.copy(tipPosition);
  endCapGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), downwardTangent);

  const domeGeometry = new THREE.SphereGeometry(1, 32, 24);
  domeGeometry.scale(
    HEADPHONE_DIMENSIONS.headbandTipHalfThicknessR * 1.0,
    0.044,
    HEADPHONE_DIMENSIONS.headbandTipHalfWidthZ * 1.0,
  );
  const domeMesh = new THREE.Mesh(domeGeometry, materials.leatheretteMaterial);
  domeMesh.name = `${sideLabel}TipDome`;

  // Subtle flush metallic hairline insert at headband exit (matches Sony's understated collar accent).
  const collarRingGeometry = buildLoftedGeometry({
    ringCount: 3,
    segmentCount: 36,
    fillVertex(_r, _s, uCoord, vCoord, positions, uvs) {
      const theta = uCoord * Math.PI * 2;
      const rx = HEADPHONE_DIMENSIONS.headbandTipHalfThicknessR * 0.995;
      const rz = HEADPHONE_DIMENSIONS.headbandTipHalfWidthZ * 0.995;
      const pt = evalSuperellipse(Math.cos(theta), Math.sin(theta), rx, rz, 2 / 2.6);
      positions.push(pt.x, -0.008 - vCoord * 0.008, pt.y);
      uvs.push(uCoord, vCoord);
    },
  });
  const metallicCollarMesh = new THREE.Mesh(collarRingGeometry, materials.seamMaterial);
  metallicCollarMesh.name = `${sideLabel}TipMetallicCollar`;

  const exitSocketGeometry = new THREE.CylinderGeometry(
    HEADPHONE_DIMENSIONS.sliderRadius * 1.15,
    HEADPHONE_DIMENSIONS.sliderRadius * 1.08,
    0.016,
    24,
  );
  exitSocketGeometry.scale(HEADPHONE_DIMENSIONS.sliderScaleX, 1, HEADPHONE_DIMENSIONS.sliderScaleZ);
  const exitSocketMesh = new THREE.Mesh(exitSocketGeometry, materials.seamMaterial);
  exitSocketMesh.position.y = -0.025;
  exitSocketMesh.name = `${sideLabel}SliderSocket`;

  const cuffPlateGeometry = new THREE.ExtrudeGeometry(createStadiumShape(0.118, 0.072, true), {
    depth: 0.007,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 14,
  });
  cuffPlateGeometry.rotateY(-sideSign * (Math.PI / 2));
  const innerCuffInsertMesh = new THREE.Mesh(cuffPlateGeometry, materials.matteShellMaterial);
  innerCuffInsertMesh.position.set(
    -sideSign * (HEADPHONE_DIMENSIONS.headbandTipHalfThicknessR - 0.004),
    0.048,
    0,
  );
  innerCuffInsertMesh.name = `${sideLabel}InnerCuffInsert`;

  const badgeGeometry = new THREE.CircleGeometry(0.020, 32);
  badgeGeometry.rotateY(-sideSign * (Math.PI / 2));
  const badgeMaterial =
    sideSign > 0 ? materials.leftBadgeMaterial : materials.rightBadgeMaterial;
  const channelBadgeMesh = new THREE.Mesh(badgeGeometry, badgeMaterial);
  channelBadgeMesh.position.set(
    -sideSign * (HEADPHONE_DIMENSIONS.headbandTipHalfThicknessR + 0.0072),
    0.048,
    0,
  );
  channelBadgeMesh.name = `${sideLabel}ChannelBadge`;

  endCapGroup.add(domeMesh, metallicCollarMesh, exitSocketMesh, innerCuffInsertMesh, channelBadgeMesh);

  if (sideSign > 0) {
    const tactileDotGeometry = new THREE.SphereGeometry(0.0048, 16, 12);
    const tactileDotMesh = new THREE.Mesh(tactileDotGeometry, materials.matteShellMaterial);
    tactileDotMesh.position.set(
      -HEADPHONE_DIMENSIONS.headbandTipHalfThicknessR - 0.0055,
      0.012,
      0,
    );
    tactileDotMesh.name = "tactileDot";
    endCapGroup.add(tactileDotMesh);
  }

  return endCapGroup;
}

export function createHeadbandAssembly(materials) {
  const headbandAssembly = new THREE.Group();
  headbandAssembly.name = "headbandAssembly";

  const segmentSteps = 96;
  const radialSteps = 32;
  const flexedControlPoints = HEADPHONE_DIMENSIONS.headbandArchControlPoints.map((controlPoint) =>
    controlPoint.clone(),
  );
  const archCurve = new THREE.CatmullRomCurve3(
    flexedControlPoints,
    false,
    "centripetal",
    0.5,
  );

  const crossSectionProfile = createHeadbandCrossSectionProfile(segmentSteps, radialSteps);
  const scratchVectors = {
    centerPointScratch: new THREE.Vector3(),
    tangentScratch: new THREE.Vector3(),
    outwardRadialScratch: new THREE.Vector3(),
    vertexPositionScratch: new THREE.Vector3(),
    depthAxisVector: new THREE.Vector3(0, 0, 1),
  };
  const defaultDownwardAxis = new THREE.Vector3(0, -1, 0);

  const headbandBandGeometry = buildHeadbandBandGeometry(
    archCurve,
    segmentSteps,
    radialSteps,
    crossSectionProfile,
    scratchVectors,
  );
  const headbandBandMesh = new THREE.Mesh(headbandBandGeometry, materials.matteShellMaterial);
  headbandBandMesh.name = "headbandShellOuter";

  // Plush stitched leatherette cushion hugging the inner underside of the crown arch.
  const cushionSteps = 56;
  const cushionRadial = 20;
  const cushionGeo = buildLoftedGeometry({
    ringCount: cushionSteps,
    segmentCount: cushionRadial,
    flipWinding: false,
    fillVertex(_r, _s, uCoord, vCoord, positions, uvs) {
      const u = THREE.MathUtils.lerp(0.14, 0.86, vCoord);
      const endFade = Math.sin(vCoord * Math.PI);
      const taper = Math.pow(endFade, 0.35);
      const centerPt = archCurve.getPointAt(u);
      const tan = archCurve.getTangentAt(u);
      const out = new THREE.Vector3().crossVectors(tan, scratchVectors.depthAxisVector).normalize();
      const phi = uCoord * Math.PI * 2;
      const localR = -0.022 * taper + Math.cos(phi) * 0.024 * taper;
      const localZ = Math.sin(phi) * HEADPHONE_DIMENSIONS.headbandCrownHalfWidthZ * 0.84 * taper;
      const p = centerPt.clone().addScaledVector(out, localR);
      p.z += localZ;
      positions.push(p.x, p.y, p.z);
      uvs.push(uCoord * 2, vCoord * 4);
    },
  });
  const innerCushionMesh = new THREE.Mesh(cushionGeo, materials.leatheretteMaterial);
  innerCushionMesh.name = "headbandInnerCushion";

  const rightTipPosition = archCurve.getPointAt(0);
  const rightDownwardTangent = archCurve.getTangentAt(0).negate().normalize();

  const leftTipPosition = archCurve.getPointAt(1);
  const leftDownwardTangent = archCurve.getTangentAt(1).normalize();

  const rightEndCap = createHeadbandEndCap(
    rightTipPosition,
    rightDownwardTangent,
    -1,
    materials,
  );
  const leftEndCap = createHeadbandEndCap(
    leftTipPosition,
    leftDownwardTangent,
    1,
    materials,
  );

  headbandAssembly.add(headbandBandMesh, innerCushionMesh, rightEndCap, leftEndCap);

  const leftTipAnchor = {
    position: leftTipPosition,
    downwardTangent: leftDownwardTangent,
  };
  const rightTipAnchor = {
    position: rightTipPosition,
    downwardTangent: rightDownwardTangent,
  };
  const tipAnchors = {
    leftTipAnchor,
    rightTipAnchor,
  };

  let currentFlex = 0;
  function setFlex(flexRatio) {
    const clampedFlex = clampUnitRange(flexRatio);
    if (Math.abs(clampedFlex - currentFlex) < 1e-6) {
      return tipAnchors;
    }
    currentFlex = clampedFlex;
    updateFlexedControlPoints(flexedControlPoints, clampedFlex);
    archCurve.updateArcLengths();

    updateHeadbandBandPositions(
      archCurve,
      segmentSteps,
      radialSteps,
      headbandBandGeometry,
      crossSectionProfile,
      scratchVectors,
    );

    archCurve.getPointAt(0, rightTipPosition);
    archCurve.getTangentAt(0, rightDownwardTangent).negate().normalize();
    rightEndCap.position.copy(rightTipPosition);
    rightEndCap.quaternion.setFromUnitVectors(defaultDownwardAxis, rightDownwardTangent);

    archCurve.getPointAt(1, leftTipPosition);
    archCurve.getTangentAt(1, leftDownwardTangent).normalize();
    leftEndCap.position.copy(leftTipPosition);
    leftEndCap.quaternion.setFromUnitVectors(defaultDownwardAxis, leftDownwardTangent);

    return tipAnchors;
  }

  return {
    headbandAssembly,
    leftTipAnchor,
    rightTipAnchor,
    setFlex,
  };
}
