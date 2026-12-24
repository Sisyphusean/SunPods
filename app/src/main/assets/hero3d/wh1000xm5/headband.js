import * as THREE from '../lib/three.module.min.js';
import {
  HEADPHONE_DIMENSIONS,
  buildLoftedGeometry,
  clampUnitRange,
  createStadiumShape,
  evalSuperellipse,
  weldPolarSeamNormals,
} from './geometryUtils.js';

function createHeadbandCrossSectionProfile(segmentSteps, radialSteps, dims) {
  const vertexCount = (segmentSteps + 1) * (radialSteps + 1);
  const radialOffsets = new Float32Array(vertexCount);
  const depthCoordinates = new Float32Array(vertexCount);

  let idx = 0;
  for (let ps = 0; ps <= segmentSteps; ps += 1) {
    const t = ps / segmentSteps;
    const smoothWeight = Math.pow(Math.sin(t * Math.PI), 0.75);
    const depthHalf = THREE.MathUtils.lerp(dims.headbandTipHalfWidthZ, dims.headbandCrownHalfWidthZ, smoothWeight);
    const radialHalf = THREE.MathUtils.lerp(dims.headbandTipHalfThicknessR, dims.headbandCrownHalfThicknessR, smoothWeight);

    for (let rs = 0; rs <= radialSteps; rs += 1) {
      const a = (rs / radialSteps) * Math.PI * 2;
      const pt = evalSuperellipse(Math.cos(a), Math.sin(a), radialHalf, depthHalf);
      const innerWeight = Math.max(0, -Math.cos(a));
      const cushionBulge = 0.016 * smoothWeight * Math.pow(innerWeight, 1.2);
      radialOffsets[idx] = pt.x - cushionBulge;
      depthCoordinates[idx] = pt.y;
      idx += 1;
    }
  }
  return { radialOffsets, depthCoordinates };
}

function updateHeadbandBandPositions(archCurve, segmentSteps, radialSteps, geo, profile, scratch) {
  const posAttr = geo.getAttribute('position');
  const { radialOffsets, depthCoordinates } = profile;
  const { center, tangent, outward, vertex, depthAxis } = scratch;
  let idx = 0;
  for (let ps = 0; ps <= segmentSteps; ps += 1) {
    const t = ps / segmentSteps;
    archCurve.getPointAt(t, center);
    archCurve.getTangentAt(t, tangent).normalize();
    outward.set(-tangent.y, tangent.x, 0).normalize();
    for (let rs = 0; rs <= radialSteps; rs += 1) {
      vertex.copy(center).addScaledVector(outward, radialOffsets[idx]).addScaledVector(depthAxis, depthCoordinates[idx]);
      posAttr.setXYZ(idx, vertex.x, vertex.y, vertex.z);
      idx += 1;
    }
  }
  posAttr.needsUpdate = true;
  geo.computeVertexNormals();
  // Weld the shared radial seam (rs = 0 / rs = radialSteps) so no crease line runs along the band
  weldPolarSeamNormals(geo, segmentSteps, radialSteps);
  geo.computeBoundingSphere();
}

function buildHeadbandBandGeometry(archCurve, segmentSteps, radialSteps, profile, scratch) {
  const vertexCount = (segmentSteps + 1) * (radialSteps + 1);
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  let idx = 0;

  const geo = buildLoftedGeometry({
    ringCount: segmentSteps,
    segmentCount: radialSteps,
    flipWinding: false,
    fillVertex(_r, _s, uCoord, vCoord) {
      uvs[idx * 2] = uCoord;
      uvs[idx * 2 + 1] = vCoord;
      idx += 1;
    },
  });
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  updateHeadbandBandPositions(archCurve, segmentSteps, radialSteps, geo, profile, scratch);
  return geo;
}

function updateFlexedControlPoints(flexedPoints, flexRatio, basePoints) {
  const crownIdx = Math.floor(basePoints.length / 2);
  const crownY = basePoints[crownIdx].y;
  const maxTipX = Math.abs(basePoints[0].x);
  const verticalScale = 1 - 0.55 * flexRatio;

  for (let i = 0; i < basePoints.length; i += 1) {
    const bp = basePoints[i];
    const normX = maxTipX > 0 ? Math.abs(bp.x) / maxTipX : 0;
    const expandX = 0.42 * flexRatio * (0.35 + 0.65 * Math.pow(normX, 0.8));
    flexedPoints[i].set(bp.x * (1 + expandX), crownY + (bp.y - crownY) * verticalScale, bp.z);
  }
}

function createHeadbandEndCap(tipPosition, downwardTangent, sideSign, materials, dims) {
  const sideLabel = sideSign > 0 ? 'left' : 'right';
  const endCapGroup = new THREE.Group();
  endCapGroup.name = `${sideLabel}HeadbandEndCap`;
  endCapGroup.position.copy(tipPosition);
  endCapGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), downwardTangent);

  const domeGeo = new THREE.SphereGeometry(1, 32, 20);
  domeGeo.scale(dims.headbandTipHalfThicknessR * 0.998, 0.048, dims.headbandTipHalfWidthZ * 0.998);
  const domeMesh = new THREE.Mesh(domeGeo, materials.matteShellMaterial);
  domeMesh.name = `${sideLabel}TipDome`;

  const exitSocketGeo = new THREE.CylinderGeometry(dims.sliderRadius * 1.13, dims.sliderRadius * 1.07, 0.012, 32);
  const exitSocketMesh = new THREE.Mesh(exitSocketGeo, materials.matteShellMaterial);
  exitSocketMesh.position.y = -0.036;
  exitSocketMesh.name = `${sideLabel}SliderSocket`;

  const apertureLipGeo = new THREE.TorusGeometry(dims.sliderRadius * 1.03, 0.0012, 10, 44);
  apertureLipGeo.rotateX(Math.PI / 2);
  const apertureLipMesh = new THREE.Mesh(apertureLipGeo, materials.seamMaterial);
  apertureLipMesh.position.y = -0.0422;
  apertureLipMesh.name = `${sideLabel}SliderApertureLip`;

  const socketAoGeo = new THREE.TorusGeometry(dims.sliderRadius * 1.015, 0.0016, 10, 44);
  socketAoGeo.rotateX(Math.PI / 2);
  const socketAoMesh = new THREE.Mesh(socketAoGeo, materials.recessedCavityMaterial);
  socketAoMesh.position.y = -0.0410;
  socketAoMesh.name = `${sideLabel}SliderSocketAo`;

  const cuffPlateGeo = new THREE.ExtrudeGeometry(createStadiumShape(0.114, 0.075, true), {
    depth: 0.0075,
    bevelEnabled: true,
    bevelThickness: 0.0020,
    bevelSize: 0.0020,
    bevelSegments: 4,
    curveSegments: 24,
  });
  cuffPlateGeo.rotateY(-sideSign * (Math.PI / 2));
  const innerCuffInsertMesh = new THREE.Mesh(cuffPlateGeo, materials.matteShellMaterial);
  innerCuffInsertMesh.position.set(-sideSign * (dims.headbandTipHalfThicknessR - 0.0046), 0.048, 0);
  innerCuffInsertMesh.name = `${sideLabel}InnerCuffInsert`;

  const cuffLipGeo = new THREE.ExtrudeGeometry(createStadiumShape(0.1165, 0.0775, true), {
    depth: 0.003,
    bevelEnabled: false,
    curveSegments: 24,
  });
  cuffLipGeo.rotateY(-sideSign * (Math.PI / 2));
  const cuffLipMesh = new THREE.Mesh(cuffLipGeo, materials.seamMaterial);
  cuffLipMesh.position.set(-sideSign * (dims.headbandTipHalfThicknessR - 0.0022), 0.048, 0);
  cuffLipMesh.name = `${sideLabel}InnerCuffLip`;

  const badgeGeo = new THREE.CircleGeometry(0.0205, 32);
  badgeGeo.rotateY(-sideSign * (Math.PI / 2));
  const channelBadgeMesh = new THREE.Mesh(
    badgeGeo,
    sideSign > 0 ? materials.leftBadgeMaterial : materials.rightBadgeMaterial,
  );
  channelBadgeMesh.position.set(-sideSign * (dims.headbandTipHalfThicknessR + 0.0062), 0.049, 0);
  channelBadgeMesh.name = `${sideLabel}ChannelBadge`;

  const pinholeRingGeo = new THREE.CylinderGeometry(0.0074, 0.0068, 0.0035, 20);
  pinholeRingGeo.rotateZ(Math.PI / 2);
  const pinholeDotMesh = new THREE.Mesh(pinholeRingGeo, materials.recessedCavityMaterial);
  pinholeDotMesh.position.set(-sideSign * (dims.headbandTipHalfThicknessR + 0.0040), 0.014, 0);
  pinholeDotMesh.name = `${sideLabel}CollarPinhole`;

  const cuffSeamPts = [];
  const cuffSegs = 56;
  for (let i = 0; i < cuffSegs; i += 1) {
    const a = (i / cuffSegs) * Math.PI * 2;
    const pt = evalSuperellipse(Math.cos(a), Math.sin(a), dims.headbandTipHalfThicknessR * 0.992, dims.headbandTipHalfWidthZ * 0.992);
    cuffSeamPts.push(new THREE.Vector3(pt.x, 0.104, pt.y));
  }
  const cuffSeamGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cuffSeamPts, true), 56, 0.00115, 8, true);
  const cuffSeamMesh = new THREE.Mesh(cuffSeamGeo, materials.seamMaterial);
  cuffSeamMesh.name = `${sideLabel}CuffSeam`;

  endCapGroup.add(
    domeMesh, exitSocketMesh, socketAoMesh, apertureLipMesh,
    cuffLipMesh, innerCuffInsertMesh, channelBadgeMesh, pinholeDotMesh, cuffSeamMesh,
  );

  // Tactile raised orientation dot on LEFT (+X) inner collar only
  if (sideSign > 0) {
    const tactileDotGeo = new THREE.SphereGeometry(0.0062, 16, 12);
    tactileDotGeo.scale(0.85, 1.0, 1.0);
    const tactileDotMesh = new THREE.Mesh(tactileDotGeo, materials.buttonMaterial);
    tactileDotMesh.position.set(-dims.headbandTipHalfThicknessR - 0.0078, -0.002, 0);
    tactileDotMesh.name = 'tactileDot';
    endCapGroup.add(tactileDotMesh);
  }

  return endCapGroup;
}

export function createHeadbandAssembly(materials, dims = HEADPHONE_DIMENSIONS) {
  const headbandAssembly = new THREE.Group();
  headbandAssembly.name = 'headbandAssembly';

  const segmentSteps = 84;
  const radialSteps = 28;
  const baseControlPoints = dims.headbandArchControlPoints;
  const flexedControlPoints = baseControlPoints.map((pt) => pt.clone());
  const archCurve = new THREE.CatmullRomCurve3(flexedControlPoints, false, 'centripetal', 0.5);

  const crossSectionProfile = createHeadbandCrossSectionProfile(segmentSteps, radialSteps, dims);
  const scratch = {
    center: new THREE.Vector3(),
    tangent: new THREE.Vector3(),
    outward: new THREE.Vector3(),
    vertex: new THREE.Vector3(),
    depthAxis: new THREE.Vector3(0, 0, 1),
  };
  const defaultDown = new THREE.Vector3(0, -1, 0);

  const bandGeo = buildHeadbandBandGeometry(archCurve, segmentSteps, radialSteps, crossSectionProfile, scratch);
  const bandMesh = new THREE.Mesh(bandGeo, materials.headbandLeatherMaterial);
  bandMesh.name = 'headbandLeatherOuter';

  const rightTipPosition = archCurve.getPointAt(0);
  const rightDownwardTangent = archCurve.getTangentAt(0).negate().normalize();
  const leftTipPosition = archCurve.getPointAt(1);
  const leftDownwardTangent = archCurve.getTangentAt(1).normalize();

  const rightEndCap = createHeadbandEndCap(rightTipPosition, rightDownwardTangent, -1, materials, dims);
  const leftEndCap = createHeadbandEndCap(leftTipPosition, leftDownwardTangent, 1, materials, dims);

  headbandAssembly.add(bandMesh, rightEndCap, leftEndCap);

  const leftTipAnchor = { position: leftTipPosition, downwardTangent: leftDownwardTangent };
  const rightTipAnchor = { position: rightTipPosition, downwardTangent: rightDownwardTangent };
  const tipAnchors = { leftTipAnchor, rightTipAnchor };

  let currentFlex = 0;
  function setFlex(flexRatio) {
    const clampedFlex = clampUnitRange(flexRatio);
    if (Math.abs(clampedFlex - currentFlex) < 1e-6) return tipAnchors;
    currentFlex = clampedFlex;
    updateFlexedControlPoints(flexedControlPoints, clampedFlex, baseControlPoints);
    archCurve.updateArcLengths();
    updateHeadbandBandPositions(archCurve, segmentSteps, radialSteps, bandGeo, crossSectionProfile, scratch);

    archCurve.getPointAt(0, rightTipPosition);
    archCurve.getTangentAt(0, rightDownwardTangent).negate().normalize();
    rightEndCap.position.copy(rightTipPosition);
    rightEndCap.quaternion.setFromUnitVectors(defaultDown, rightDownwardTangent);

    archCurve.getPointAt(1, leftTipPosition);
    archCurve.getTangentAt(1, leftDownwardTangent).normalize();
    leftEndCap.position.copy(leftTipPosition);
    leftEndCap.quaternion.setFromUnitVectors(defaultDown, leftDownwardTangent);

    return tipAnchors;
  }

  return {
    headbandAssembly,
    leftTipAnchor,
    rightTipAnchor,
    setFlex,
  };
}
