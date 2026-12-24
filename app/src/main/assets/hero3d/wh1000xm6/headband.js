import * as THREE from '../lib/three.module.min.js';
import {
  buildLoftedGeometry,
  clampUnitRange,
  createStadiumShape,
  evalSuperellipse,
  normalizePlanarUVs,
  weldPolarSeamNormals,
} from "./geometryUtils.js";

function createHeadbandCrossSectionProfile(dims, segmentSteps, radialSteps) {
  const vertexCount = (segmentSteps + 1) * (radialSteps + 1);
  const radialOffsets = new Float32Array(vertexCount);
  const depthCoordinates = new Float32Array(vertexCount);

  let vertexIndex = 0;
  for (let pathStepIndex = 0; pathStepIndex <= segmentSteps; pathStepIndex += 1) {
    const smoothWeight = Math.pow(Math.sin((pathStepIndex / segmentSteps) * Math.PI), 0.72);
    const depthHalfSize = THREE.MathUtils.lerp(dims.headbandTipHalfWidthZ, dims.headbandCrownHalfWidthZ, smoothWeight);
    const radialHalfSize = THREE.MathUtils.lerp(dims.headbandTipHalfThicknessR, dims.headbandCrownHalfThicknessR, smoothWeight);

    for (let ringStepIndex = 0; ringStepIndex <= radialSteps; ringStepIndex += 1) {
      const angleRadians = (ringStepIndex / radialSteps) * Math.PI * 2;
      const pt = evalSuperellipse(Math.cos(angleRadians), Math.sin(angleRadians), radialHalfSize, depthHalfSize, 2 / 2.85);
      const innerSideWeight = Math.max(0, -Math.cos(angleRadians));
      const unifiedCushionBulge = 0.0155 * smoothWeight * Math.pow(innerSideWeight, 1.2);
      const seamGroove =
        Math.exp(-Math.pow((Math.abs(Math.cos(angleRadians)) - 0.14) / 0.045, 2)) *
        smoothWeight *
        0.0014;
      radialOffsets[vertexIndex] = pt.x - unifiedCushionBulge - seamGroove * Math.sign(pt.x || 1);
      depthCoordinates[vertexIndex] = pt.y;
      vertexIndex += 1;
    }
  }
  return { radialOffsets, depthCoordinates };
}

function updateHeadbandBandPositions(archCurve, segmentSteps, radialSteps, bandGeometry, crossSectionProfile, scratchVectors) {
  const positionAttribute = bandGeometry.getAttribute("position");
  const { radialOffsets, depthCoordinates } = crossSectionProfile;
  const { centerPointScratch, tangentScratch, outwardRadialScratch, vertexPositionScratch, depthAxisVector } = scratchVectors;
  let vertexIndex = 0;
  for (let pathStepIndex = 0; pathStepIndex <= segmentSteps; pathStepIndex += 1) {
    const curveParam = pathStepIndex / segmentSteps;
    archCurve.getPointAt(curveParam, centerPointScratch);
    archCurve.getTangentAt(curveParam, tangentScratch).normalize();
    outwardRadialScratch.set(-tangentScratch.y, tangentScratch.x, 0).normalize();
    for (let ringStepIndex = 0; ringStepIndex <= radialSteps; ringStepIndex += 1) {
      vertexPositionScratch
        .copy(centerPointScratch)
        .addScaledVector(outwardRadialScratch, radialOffsets[vertexIndex])
        .addScaledVector(depthAxisVector, depthCoordinates[vertexIndex]);
      positionAttribute.setXYZ(vertexIndex, vertexPositionScratch.x, vertexPositionScratch.y, vertexPositionScratch.z);
      vertexIndex += 1;
    }
  }
  positionAttribute.needsUpdate = true;
  bandGeometry.computeVertexNormals();
  weldPolarSeamNormals(bandGeometry, segmentSteps, radialSteps);
  bandGeometry.computeBoundingSphere();
}

function buildHeadbandBandGeometry(archCurve, segmentSteps, radialSteps, crossSectionProfile, scratchVectors) {
  const vertexCount = (segmentSteps + 1) * (radialSteps + 1);
  const placeholderPositions = new Float32Array(vertexCount * 3);
  const placeholderUvs = new Float32Array(vertexCount * 2);
  let vertexIndex = 0;
  const bandGeometry = buildLoftedGeometry({
    ringCount: segmentSteps,
    segmentCount: radialSteps,
    flipWinding: false,
    fillVertex(_r, _s, uCoord, vCoord) {
      placeholderUvs[vertexIndex * 2] = uCoord * 2.0;
      placeholderUvs[vertexIndex * 2 + 1] = vCoord * 5.8;
      vertexIndex += 1;
    },
  });
  bandGeometry.setAttribute("position", new THREE.BufferAttribute(placeholderPositions, 3));
  bandGeometry.setAttribute("uv", new THREE.BufferAttribute(placeholderUvs, 2));
  updateHeadbandBandPositions(archCurve, segmentSteps, radialSteps, bandGeometry, crossSectionProfile, scratchVectors);
  return bandGeometry;
}

function updateFlexedControlPoints(baseControlPoints, flexedControlPoints, flexRatio) {
  const crownPointIndex = Math.floor(baseControlPoints.length / 2);
  const crownY = baseControlPoints[crownPointIndex].y;
  const maxTipX = Math.abs(baseControlPoints[0].x);
  const verticalScale = 1 - 0.55 * flexRatio;
  for (let i = 0; i < baseControlPoints.length; i += 1) {
    const bp = baseControlPoints[i];
    const normalizedFromCrown = maxTipX > 0 ? Math.abs(bp.x) / maxTipX : 0;
    const outwardExpansion = 0.42 * flexRatio * (0.35 + 0.65 * Math.pow(normalizedFromCrown, 0.8));
    flexedControlPoints[i].set(bp.x * (1 + outwardExpansion), crownY + (bp.y - crownY) * verticalScale, bp.z);
  }
}

function buildSteppedCuffCollarGeometry(dims) {
  const rxTop = dims.headbandTipHalfThicknessR * 0.99;
  const rzTop = dims.headbandTipHalfWidthZ * 0.95;
  const rxBot = dims.headbandTipHalfThicknessR * 0.88;
  const rzBot = dims.headbandTipHalfWidthZ * 0.68;
  const heightRings = [
    { y: 0.022, sx: 1.00, sz: 1.00, ao: 0.86 },
    { y: -0.002, sx: 0.985, sz: 0.955, ao: 1.00 },
    { y: -0.024, sx: 0.955, sz: 0.895, ao: 0.98 },
    { y: -0.036, sx: 0.92, sz: 0.845, ao: 0.88 },
    { y: -0.041, sx: 0.86, sz: 0.79, ao: 0.72 },
    { y: -0.041, sx: 0.72, sz: 0.66, ao: 0.54 },
    { y: -0.026, sx: 0.72, sz: 0.66, ao: 0.34 },
  ];
  const radialSegs = 40;
  const geom = buildLoftedGeometry({
    ringCount: heightRings.length - 1,
    segmentCount: radialSegs,
    flipWinding: false,
    fillVertex(rIdx, _sIdx, uCoord, vCoord, positions, uvs) {
      const spec = heightRings[rIdx];
      const theta = uCoord * Math.PI * 2;
      const rx = THREE.MathUtils.lerp(rxTop, rxBot, Math.min(1, rIdx / 3)) * spec.sx;
      const rz = THREE.MathUtils.lerp(rzTop, rzBot, Math.min(1, rIdx / 3)) * spec.sz;
      const pt = evalSuperellipse(Math.cos(theta), Math.sin(theta), rx, rz, 2 / 2.65);
      positions.push(pt.x, spec.y, pt.y);
      uvs.push(uCoord * 1.2, vCoord * 0.6);
    },
  });
  const colors = new Float32Array(geom.getAttribute("position").count * 3);
  const stride = radialSegs + 1;
  for (let rIdx = 0; rIdx < heightRings.length; rIdx += 1) {
    const ao = heightRings[rIdx].ao;
    for (let sIdx = 0; sIdx <= radialSegs; sIdx += 1) {
      const vi = (rIdx * stride + sIdx) * 3;
      colors[vi] = colors[vi + 1] = colors[vi + 2] = ao;
    }
  }
  geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  weldPolarSeamNormals(geom, heightRings.length - 1, radialSegs);
  return geom;
}

function createHeadbandEndCap(tipPosition, downwardTangent, sideSign, materials, dims) {
  const sideLabel = sideSign > 0 ? "left" : "right";
  const endCapGroup = new THREE.Group();
  endCapGroup.name = `${sideLabel}HeadbandEndCap`;
  endCapGroup.position.copy(tipPosition);
  endCapGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), downwardTangent);

  const cuffCollarMesh = new THREE.Mesh(buildSteppedCuffCollarGeometry(dims), materials.cuffCollarMaterial);
  cuffCollarMesh.name = `${sideLabel}CuffCollar`;

  const socketGeo = new THREE.LatheGeometry([
    new THREE.Vector2(dims.sliderRadius * 1.03, -0.024),
    new THREE.Vector2(dims.sliderRadius * 1.03, -0.0395),
    new THREE.Vector2(dims.sliderRadius * 1.24, -0.0395),
    new THREE.Vector2(dims.sliderRadius * 1.26, -0.030),
  ], 32);
  {
    const pos = socketGeo.getAttribute("position");
    const colors = new Float32Array(pos.count * 3);
    const rInner = dims.sliderRadius * 1.05;
    const rOuter = dims.sliderRadius * 1.24;
    for (let i = 0; i < pos.count; i += 1) {
      const py = pos.getY(i);
      const pr = Math.hypot(pos.getX(i), pos.getZ(i));
      const depthT = THREE.MathUtils.clamp((-0.024 - py) / 0.0155, 0, 1);
      const radT = THREE.MathUtils.clamp((pr - rInner) / Math.max(1e-5, rOuter - rInner), 0, 1);
      const ao = py > -0.035 && pr < rInner + 0.001
        ? 0.28 + 0.20 * depthT
        : THREE.MathUtils.lerp(0.46, 0.84, radT) * (0.76 + 0.24 * depthT);
      colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = ao;
    }
    socketGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  }
  socketGeo.scale(dims.sliderScaleX, 1, dims.sliderScaleZ);
  const exitSocketMesh = new THREE.Mesh(socketGeo, materials.sliderSocketAoMaterial);
  exitSocketMesh.name = `${sideLabel}SliderSocket`;

  const domeGeo = new THREE.SphereGeometry(1, 24, 16);
  domeGeo.scale(dims.headbandTipHalfThicknessR * 0.99, 0.026, dims.headbandTipHalfWidthZ * 0.98);
  const domeMesh = new THREE.Mesh(domeGeo, materials.headbandLeatheretteMaterial);
  domeMesh.position.y = 0.016;

  const cuffPlateGeo = new THREE.ExtrudeGeometry(createStadiumShape(0.098, 0.062, true), {
    depth: 0.0055, bevelEnabled: true, bevelThickness: 0.0014, bevelSize: 0.0014, bevelSegments: 2, curveSegments: 14,
  });
  normalizePlanarUVs(cuffPlateGeo, 0.036, 0.055);
  cuffPlateGeo.rotateY(-sideSign * (Math.PI / 2));
  const innerCuffInsertMesh = new THREE.Mesh(cuffPlateGeo, materials.matteShellMaterial);
  innerCuffInsertMesh.position.set(-sideSign * (dims.headbandTipHalfThicknessR - 0.004), 0.044, 0);

  const badgeGeo = new THREE.CircleGeometry(0.0175, 28);
  badgeGeo.rotateY(-sideSign * (Math.PI / 2));
  const channelBadgeMesh = new THREE.Mesh(badgeGeo, sideSign > 0 ? materials.leftBadgeMaterial : materials.rightBadgeMaterial);
  channelBadgeMesh.position.set(-sideSign * (dims.headbandTipHalfThicknessR + 0.0038), 0.044, 0);
  channelBadgeMesh.name = `${sideLabel}ChannelBadge`;

  endCapGroup.add(domeMesh, cuffCollarMesh, exitSocketMesh, innerCuffInsertMesh, channelBadgeMesh);

  // Raised tactile dot strictly on LEFT inner cuff only
  if (sideSign > 0) {
    const tactileDotMesh = new THREE.Mesh(new THREE.SphereGeometry(0.0056, 16, 12), materials.buttonMaterial);
    tactileDotMesh.position.set(-dims.headbandTipHalfThicknessR - 0.0046, 0.010, 0);
    tactileDotMesh.name = "tactileDot";
    endCapGroup.add(tactileDotMesh);
  }
  return endCapGroup;
}

export function createHeadbandAssembly(materials, dims) {
  const headbandAssembly = new THREE.Group();
  headbandAssembly.name = "headbandAssembly";

  const segmentSteps = 84;
  const radialSteps = 32;
  const baseControlPoints = dims.headbandArchControlPoints;
  const flexedControlPoints = baseControlPoints.map((pt) => pt.clone());
  const archCurve = new THREE.CatmullRomCurve3(flexedControlPoints, false, "centripetal", 0.5);

  const crossSectionProfile = createHeadbandCrossSectionProfile(dims, segmentSteps, radialSteps);
  const scratchVectors = {
    centerPointScratch: new THREE.Vector3(),
    tangentScratch: new THREE.Vector3(),
    outwardRadialScratch: new THREE.Vector3(),
    vertexPositionScratch: new THREE.Vector3(),
    depthAxisVector: new THREE.Vector3(0, 0, 1),
  };
  const defaultDownwardAxis = new THREE.Vector3(0, -1, 0);

  const bandGeo = buildHeadbandBandGeometry(archCurve, segmentSteps, radialSteps, crossSectionProfile, scratchVectors);
  const headbandBandMesh = new THREE.Mesh(bandGeo, materials.headbandLeatheretteMaterial);
  headbandBandMesh.name = "headbandLeatherOuter";

  const rightTipPosition = archCurve.getPointAt(0);
  const rightDownwardTangent = archCurve.getTangentAt(0).negate().normalize();
  const leftTipPosition = archCurve.getPointAt(1);
  const leftDownwardTangent = archCurve.getTangentAt(1).normalize();

  const rightEndCap = createHeadbandEndCap(rightTipPosition, rightDownwardTangent, -1, materials, dims);
  const leftEndCap = createHeadbandEndCap(leftTipPosition, leftDownwardTangent, 1, materials, dims);
  headbandAssembly.add(headbandBandMesh, rightEndCap, leftEndCap);

  const leftTipAnchor = { position: leftTipPosition, downwardTangent: leftDownwardTangent };
  const rightTipAnchor = { position: rightTipPosition, downwardTangent: rightDownwardTangent };
  const tipAnchors = { leftTipAnchor, rightTipAnchor };

  let currentFlex = 0;
  function setFlex(flexRatio) {
    const clampedFlex = clampUnitRange(flexRatio);
    if (Math.abs(clampedFlex - currentFlex) < 1e-6) return tipAnchors;
    currentFlex = clampedFlex;
    updateFlexedControlPoints(baseControlPoints, flexedControlPoints, clampedFlex);
    archCurve.updateArcLengths();
    updateHeadbandBandPositions(archCurve, segmentSteps, radialSteps, bandGeo, crossSectionProfile, scratchVectors);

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

  return { headbandAssembly, leftTipAnchor, rightTipAnchor, setFlex };
}
