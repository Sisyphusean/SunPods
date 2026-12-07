import * as THREE from "three";
import { HEADPHONE_DIMENSIONS, clampUnitRange } from "./dimensions.js";
import { buildLoftedGeometry, createStadiumShape, evalSuperellipse } from "./geometryUtils.js";
import { createModelBandTextTexture } from "./textures.js";

function evalBandRingPoint(cosPhi, sinPhi, halfThicknessR, halfWidthZ) {
  const pt = evalSuperellipse(cosPhi, sinPhi, halfThicknessR, halfWidthZ, 2 / 3.0);
  let radialOffset = pt.x;
  if (cosPhi < 0) {
    const innerFlatten = 0.78 - 0.14 * Math.abs(sinPhi);
    radialOffset = -halfThicknessR * Math.pow(-cosPhi, 0.90) * innerFlatten;
  }
  return { radialOffset, widthOffsetZ: pt.y };
}

function createHeadbandCrossSectionProfile(segmentSteps, radialSteps) {
  const profilePoints = [];

  for (let pathStep = 0; pathStep <= segmentSteps; pathStep += 1) {
    const uProgress = pathStep / segmentSteps;
    const distanceFromCenter = Math.abs(uProgress - 0.5) * 2;
    const centerCrownWeight = Math.pow(Math.cos((Math.PI * 0.5) * distanceFromCenter), 0.72);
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
      ringOffsets.push(evalBandRingPoint(Math.cos(phiAngle), Math.sin(phiAngle), halfThicknessR, halfWidthZ));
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
  const { centerPointScratch, tangentScratch, outwardRadialScratch, vertexPositionScratch } = scratchVectors;
  const positionAttr = bandGeometry.attributes.position;
  let vertexIndex = 0;

  for (let pathStep = 0; pathStep <= segmentSteps; pathStep += 1) {
    const curveProgress = pathStep / segmentSteps;
    archCurve.getPointAt(curveProgress, centerPointScratch);
    archCurve.getTangentAt(curveProgress, tangentScratch).normalize();
    // (+tangent.y -> -outX, +tangent.x -> +outY): points strictly OUTWARD from arch center,
    // matching buildLoftedGeometry's d/du x d/dv outward winding.
    outwardRadialScratch.set(-tangentScratch.y, tangentScratch.x, 0).normalize();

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

function updateInnerCushionPositions(archCurve, cushionSteps, cushionRadial, cushionGeo, scratchVectors) {
  const { centerPointScratch, tangentScratch, outwardRadialScratch, vertexPositionScratch } = scratchVectors;
  const positionAttr = cushionGeo.attributes.position;
  let vertexIndex = 0;

  for (let pathStep = 0; pathStep <= cushionSteps; pathStep += 1) {
    const vCoord = pathStep / cushionSteps;
    const u = THREE.MathUtils.lerp(0.08, 0.92, vCoord);
    const taper = Math.pow(Math.sin(vCoord * Math.PI), 0.65);
    const distanceFromCenter = Math.abs(u - 0.5) * 2;
    const centerCrownWeight = Math.pow(Math.cos((Math.PI * 0.5) * distanceFromCenter), 0.72);
    const bandHalfWidthZ = THREE.MathUtils.lerp(
      HEADPHONE_DIMENSIONS.headbandTipHalfWidthZ,
      HEADPHONE_DIMENSIONS.headbandCrownHalfWidthZ,
      centerCrownWeight,
    );

    archCurve.getPointAt(u, centerPointScratch);
    archCurve.getTangentAt(u, tangentScratch).normalize();
    outwardRadialScratch.set(-tangentScratch.y, tangentScratch.x, 0).normalize();

    // Smooth continuous plush underside cushion (halfThickR = 0.088, radialShift = -0.056, exp = 0.65)
    // tapering seamlessly into slider ends u = 0.08..0.92 with 0 blocky shelf and 0 daylight gap.
    const halfWidthZ = bandHalfWidthZ * THREE.MathUtils.lerp(0.84, 0.94, taper);
    const halfThickR = 0.088;
    const radialShift = THREE.MathUtils.lerp(-0.014, -0.056, taper);
    const topInsideR = THREE.MathUtils.lerp(-0.008, radialShift + halfThickR * 0.54, taper);
    const botPillowR = THREE.MathUtils.lerp(-0.018, radialShift - halfThickR, taper);

    for (let ringStep = 0; ringStep <= cushionRadial; ringStep += 1) {
      const phi = (ringStep / cushionRadial) * Math.PI * 2;
      const cosPhi = Math.cos(phi);
      const sinPhi = Math.sin(phi);
      const widthOffsetZ = halfWidthZ * Math.sign(sinPhi) * Math.pow(Math.abs(sinPhi), 0.85);
      const radialOffset =
        cosPhi >= 0
          ? THREE.MathUtils.lerp(-0.018, topInsideR, Math.pow(cosPhi, 0.75))
          : THREE.MathUtils.lerp(-0.018, botPillowR, Math.pow(-cosPhi, 0.72));

      vertexPositionScratch
        .copy(centerPointScratch)
        .addScaledVector(outwardRadialScratch, radialOffset);
      vertexPositionScratch.z += widthOffsetZ;
      positionAttr.setXYZ(vertexIndex, vertexPositionScratch.x, vertexPositionScratch.y, vertexPositionScratch.z);
      vertexIndex += 1;
    }
  }

  positionAttr.needsUpdate = true;
  cushionGeo.computeVertexNormals();
}

function updateHeadbandSeamBandPositions(archCurve, uCenter, bandHalfWidth, radialSteps, bandGeo, scratchVectors) {
  const { centerPointScratch, tangentScratch, outwardRadialScratch, vertexPositionScratch } = scratchVectors;
  const positionAttr = bandGeo.attributes.position;
  const distanceFromCenter = Math.abs(uCenter - 0.5) * 2;
  const centerCrownWeight = Math.pow(Math.cos((Math.PI * 0.5) * distanceFromCenter), 0.72);
  const halfWidthZ = THREE.MathUtils.lerp(
    HEADPHONE_DIMENSIONS.headbandTipHalfWidthZ,
    HEADPHONE_DIMENSIONS.headbandCrownHalfWidthZ,
    centerCrownWeight,
  ) + 0.0014;
  const halfThicknessR = THREE.MathUtils.lerp(
    HEADPHONE_DIMENSIONS.headbandTipHalfThicknessR,
    HEADPHONE_DIMENSIONS.headbandCrownHalfThicknessR,
    centerCrownWeight,
  ) + 0.0014;

  let vertexIndex = 0;
  for (let s = 0; s <= 2; s += 1) {
    const offsetAlong = (s - 1) * bandHalfWidth;
    const uSample = THREE.MathUtils.clamp(uCenter + offsetAlong, 0.01, 0.99);
    archCurve.getPointAt(uSample, centerPointScratch);
    archCurve.getTangentAt(uSample, tangentScratch).normalize();
    outwardRadialScratch.set(-tangentScratch.y, tangentScratch.x, 0).normalize();

    for (let ringStep = 0; ringStep <= radialSteps; ringStep += 1) {
      const phiAngle = (ringStep / radialSteps) * Math.PI * 2;
      const cosPhi = Math.cos(phiAngle);
      const sinPhi = Math.sin(phiAngle);
      const pt = evalSuperellipse(cosPhi, sinPhi, halfThicknessR, halfWidthZ, 2 / 3.0);
      let radialOffset = pt.x;
      if (cosPhi < 0) {
        const innerFlatten = 0.78 - 0.14 * Math.abs(sinPhi);
        radialOffset = -halfThicknessR * Math.pow(-cosPhi, 0.90) * innerFlatten;
      }
      vertexPositionScratch
        .copy(centerPointScratch)
        .addScaledVector(outwardRadialScratch, radialOffset);
      vertexPositionScratch.z += pt.y;
      positionAttr.setXYZ(vertexIndex, vertexPositionScratch.x, vertexPositionScratch.y, vertexPositionScratch.z);
      vertexIndex += 1;
    }
  }

  positionAttr.needsUpdate = true;
  bandGeo.computeVertexNormals();
}

function buildHeadbandSeamBandGeometry(archCurve, uCenter, bandHalfWidth, radialSteps, scratchVectors) {
  const vertexCount = 3 * (radialSteps + 1);
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  let vertexIndex = 0;

  const geo = buildLoftedGeometry({
    ringCount: 2,
    segmentCount: radialSteps,
    flipWinding: false,
    fillVertex(_r, _s, uCoord, vCoord) {
      uvs[vertexIndex * 2] = uCoord;
      uvs[vertexIndex * 2 + 1] = vCoord;
      vertexIndex += 1;
    },
  });
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  updateHeadbandSeamBandPositions(archCurve, uCenter, bandHalfWidth, radialSteps, geo, scratchVectors);
  return geo;
}

function buildInnerCushionGeometry(archCurve, cushionSteps, cushionRadial, scratchVectors) {
  const vertexCount = (cushionSteps + 1) * (cushionRadial + 1);
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  let vertexIndex = 0;

  const geo = buildLoftedGeometry({
    ringCount: cushionSteps,
    segmentCount: cushionRadial,
    flipWinding: false,
    fillVertex(_r, _s, uCoord, vCoord) {
      uvs[vertexIndex * 2] = uCoord * 2;
      uvs[vertexIndex * 2 + 1] = vCoord * 4;
      vertexIndex += 1;
    },
  });
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  updateInnerCushionPositions(archCurve, cushionSteps, cushionRadial, geo, scratchVectors);
  return geo;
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

function createHeadbandEndCap(tipPosition, downwardTangent, sideSign, materials, bandTextMaterial) {
  const sideLabel = sideSign > 0 ? "left" : "right";
  const endCapGroup = new THREE.Group();
  endCapGroup.name = `${sideLabel}HeadbandEndCap`;
  endCapGroup.position.copy(tipPosition);
  endCapGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), downwardTangent);

  // Smooth rounded headband tip sleeve overlapping cleanly into shoulderMesh at both ext=0 and hero ext=0.04.
  const endSleeveGeo = buildLoftedGeometry({
    ringCount: 8,
    segmentCount: 36,
    fillVertex(_r, _s, uCoord, vCoord, positions, uvs) {
      const theta = uCoord * Math.PI * 2;
      const cosPhi = Math.cos(theta);
      const sinPhi = Math.sin(theta);
      const yVal = THREE.MathUtils.lerp(0.016, -0.015, vCoord);
      const insetScale =
        yVal < -0.002 ? THREE.MathUtils.lerp(1.0, 0.986, (-0.002 - yVal) / 0.013) : 1.0;
      const rx = HEADPHONE_DIMENSIONS.headbandTipHalfThicknessR * insetScale;
      const rz = HEADPHONE_DIMENSIONS.headbandTipHalfWidthZ * insetScale;
      const ring = evalBandRingPoint(cosPhi, sinPhi, rx, rz);
      const xSign = sideSign > 0 ? 1 : -1;
      positions.push(xSign * ring.radialOffset, yVal, ring.widthOffsetZ);
      uvs.push(uCoord, vCoord);
    },
  });
  const endSleeveMesh = new THREE.Mesh(endSleeveGeo, materials.matteShellMaterial);
  endSleeveMesh.name = `${sideLabel}TipSleeve`;

  // Subtle headband cuff parting hairline at y = 0 above the shoulder swivel band.
  const seamLineGeo = buildLoftedGeometry({
    ringCount: 2,
    segmentCount: 36,
    fillVertex(_r, _s, uCoord, vCoord, positions, uvs) {
      const theta = uCoord * Math.PI * 2;
      const rx = HEADPHONE_DIMENSIONS.headbandTipHalfThicknessR * 1.001;
      const rz = HEADPHONE_DIMENSIONS.headbandTipHalfWidthZ * 1.001;
      const ring = evalBandRingPoint(Math.cos(theta), Math.sin(theta), rx, rz);
      const xSign = sideSign > 0 ? 1 : -1;
      positions.push(xSign * ring.radialOffset, 0.0010 - vCoord * 0.0020, ring.widthOffsetZ);
      uvs.push(uCoord, vCoord);
    },
  });
  const seamLineMesh = new THREE.Mesh(seamLineGeo, materials.seamMaterial);
  seamLineMesh.name = `${sideLabel}SliderSeamLine`;

  // Flush recessed silkscreen L / R badge on inside of headband cuff (no protruding 3D disc or tactile bump).
  const badgeGeometry = new THREE.CircleGeometry(0.013, 32);
  badgeGeometry.rotateY(-sideSign * (Math.PI / 2));
  const badgeMaterial =
    sideSign > 0 ? materials.leftBadgeMaterial : materials.rightBadgeMaterial;
  const channelBadgeMesh = new THREE.Mesh(badgeGeometry, badgeMaterial);
  channelBadgeMesh.position.set(
    -sideSign * (HEADPHONE_DIMENSIONS.headbandTipHalfThicknessR * 0.78 + 0.0006),
    0.052,
    0,
  );
  channelBadgeMesh.name = `${sideLabel}ChannelBadge`;

  endCapGroup.add(
    endSleeveMesh,
    seamLineMesh,
    channelBadgeMesh,
  );

  const bandTextPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.146, 0.025), bandTextMaterial);
  bandTextPlane.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
  bandTextPlane.position.set(
    sideSign * (HEADPHONE_DIMENSIONS.headbandTipHalfThicknessR + 0.0012),
    0.056,
    0,
  );
  bandTextPlane.name = `${sideLabel}ModelBandDecal`;
  bandTextPlane.onBeforeRender = () => {
    if (materials.nfcBadgeMaterial?.color) {
      bandTextMaterial.color.copy(materials.nfcBadgeMaterial.color).multiplyScalar(0.95);
    }
  };
  endCapGroup.add(bandTextPlane);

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

  const cushionSteps = 56;
  const cushionRadial = 24;
  const innerCushionGeo = buildInnerCushionGeometry(archCurve, cushionSteps, cushionRadial, scratchVectors);
  const innerCushionMesh = new THREE.Mesh(innerCushionGeo, materials.leatheretteMaterial);
  innerCushionMesh.name = "headbandInnerCushion";

  // Symmetric upper headband cushion junction seam bands (B_04 / S_01) at u = 0.08 and u = 0.92.
  const cushionSeamHalfU = 0.0038;
  const rightCushionSeamGeo = buildHeadbandSeamBandGeometry(archCurve, 0.08, cushionSeamHalfU, radialSteps, scratchVectors);
  const rightCushionSeamMesh = new THREE.Mesh(rightCushionSeamGeo, materials.seamMaterial);
  rightCushionSeamMesh.name = "rightCushionJunctionSeam";

  const leftCushionSeamGeo = buildHeadbandSeamBandGeometry(archCurve, 0.92, cushionSeamHalfU, radialSteps, scratchVectors);
  const leftCushionSeamMesh = new THREE.Mesh(leftCushionSeamGeo, materials.seamMaterial);
  leftCushionSeamMesh.name = "leftCushionJunctionSeam";

  const bandTextTexture = createModelBandTextTexture("WH-1000XM4", "#ffffff");
  const bandTextMaterial = new THREE.MeshStandardMaterial({
    map: bandTextTexture,
    color: materials.nfcBadgeMaterial?.color
      ? materials.nfcBadgeMaterial.color.clone().multiplyScalar(0.95)
      : 0x3f3b35,
    transparent: true,
    alphaTest: 0.08,
    roughness: 0.65,
    metalness: 0.12,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const rightTipPosition = archCurve.getPointAt(0);
  const rightDownwardTangent = archCurve.getTangentAt(0).negate().normalize();

  const leftTipPosition = archCurve.getPointAt(1);
  const leftDownwardTangent = archCurve.getTangentAt(1).normalize();

  const rightEndCap = createHeadbandEndCap(
    rightTipPosition,
    rightDownwardTangent,
    -1,
    materials,
    bandTextMaterial,
  );
  const leftEndCap = createHeadbandEndCap(
    leftTipPosition,
    leftDownwardTangent,
    1,
    materials,
    bandTextMaterial,
  );

  headbandAssembly.add(
    headbandBandMesh,
    innerCushionMesh,
    rightCushionSeamMesh,
    leftCushionSeamMesh,
    rightEndCap,
    leftEndCap,
  );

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
    updateInnerCushionPositions(
      archCurve,
      cushionSteps,
      cushionRadial,
      innerCushionGeo,
      scratchVectors,
    );
    updateHeadbandSeamBandPositions(archCurve, 0.08, cushionSeamHalfU, radialSteps, rightCushionSeamGeo, scratchVectors);
    updateHeadbandSeamBandPositions(archCurve, 0.92, cushionSeamHalfU, radialSteps, leftCushionSeamGeo, scratchVectors);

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

  function dispose() {
    bandTextMaterial.dispose();
    bandTextTexture.dispose();
  }

  headbandAssembly.userData.dispose = dispose;

  return {
    headbandAssembly,
    leftTipAnchor,
    rightTipAnchor,
    setFlex,
    dispose,
  };
}
