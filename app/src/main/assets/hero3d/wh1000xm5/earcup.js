import * as THREE from '../lib/three.module.min.js';
import {
  HEADPHONE_DIMENSIONS,
  buildLoftedGeometry,
  createStadiumShape,
  evalSuperellipse,
  weldPolarSeamNormals,
} from './geometryUtils.js';

function evaluateEarcupShellPoint(radialProgress, thetaRadians, sideSign, dims = HEADPHONE_DIMENSIONS) {
  const sinTheta = Math.sin(thetaRadians);
  const cosTheta = Math.cos(thetaRadians);

  const outerRimY = dims.earcupHalfHeightY * sinTheta;
  const outerRimZ = dims.earcupHalfDepthZ * cosTheta * (1 - 0.055 * sinTheta);

  const plateauCenterY = dims.earcupPlateauOffsetY;
  const plateauRimY = plateauCenterY + dims.earcupPlateauHalfHeightY * sinTheta;
  const plateauRimZ = dims.earcupPlateauHalfDepthZ * cosTheta;

  const plateauBoundaryU = 0.58;
  const bevelEndU = 0.67;
  const flankEndU = 0.86;
  const plateauEdgeHeight = dims.earcupShellThicknessX - 0.0015;
  const bevelDropHeight = plateauEdgeHeight - 0.0075;
  const seamBandHeight = 0.080;

  let positionY;
  let positionZ;
  let depthOutward;

  if (radialProgress <= plateauBoundaryU) {
    const localProgress = radialProgress / plateauBoundaryU;
    positionY = THREE.MathUtils.lerp(plateauCenterY, plateauRimY, localProgress);
    positionZ = THREE.MathUtils.lerp(0, plateauRimZ, localProgress);
    depthOutward = dims.earcupShellThicknessX - 0.0015 * (localProgress * localProgress);
  } else if (radialProgress <= bevelEndU) {
    const bevelProgress = (radialProgress - plateauBoundaryU) / (bevelEndU - plateauBoundaryU);
    const radialFraction = bevelProgress * 0.17;
    positionY = THREE.MathUtils.lerp(plateauRimY, outerRimY, radialFraction);
    positionZ = THREE.MathUtils.lerp(plateauRimZ, outerRimZ, radialFraction);
    const smoothBevel = bevelProgress * bevelProgress * bevelProgress * (bevelProgress * (bevelProgress * 6 - 15) + 10);
    depthOutward = THREE.MathUtils.lerp(plateauEdgeHeight, bevelDropHeight, smoothBevel);
  } else if (radialProgress <= flankEndU) {
    const flankProgress = (radialProgress - bevelEndU) / (flankEndU - bevelEndU);
    const radialFraction = 0.17 + flankProgress * 0.69;
    positionY = THREE.MathUtils.lerp(plateauRimY, outerRimY, radialFraction);
    positionZ = THREE.MathUtils.lerp(plateauRimZ, outerRimZ, radialFraction);
    depthOutward = THREE.MathUtils.lerp(bevelDropHeight, seamBandHeight, Math.pow(flankProgress, 1.24));
  } else {
    const rimProgress = (radialProgress - flankEndU) / (1 - flankEndU);
    const radialFraction = 0.86 + rimProgress * 0.14;
    positionY = THREE.MathUtils.lerp(plateauRimY, outerRimY, radialFraction);
    positionZ = THREE.MathUtils.lerp(plateauRimZ, outerRimZ, radialFraction);
    depthOutward = seamBandHeight * Math.cos(rimProgress * (Math.PI / 2));
  }

  return new THREE.Vector3(sideSign * depthOutward, positionY, positionZ);
}

function evaluateShellSurfaceFrame(radialProgress, thetaRadians, sideSign, dims = HEADPHONE_DIMENSIONS) {
  const centerPoint = evaluateEarcupShellPoint(radialProgress, thetaRadians, sideSign, dims);
  if (radialProgress < 0.004) {
    return {
      position: centerPoint,
      normal: new THREE.Vector3(sideSign, 0, 0),
      perimeterTangent: new THREE.Vector3(0, 0, sideSign > 0 ? -1 : 1),
    };
  }
  const deltaU = 0.0025;
  const deltaTheta = 0.005;
  const uForward = evaluateEarcupShellPoint(Math.min(1, radialProgress + deltaU), thetaRadians, sideSign, dims);
  const thetaForward = evaluateEarcupShellPoint(radialProgress, thetaRadians + deltaTheta, sideSign, dims);
  const radialTangent = uForward.sub(centerPoint);
  const perimeterTangent = thetaForward.sub(centerPoint);
  if (radialTangent.lengthSq() < 1e-12 || perimeterTangent.lengthSq() < 1e-12) {
    return {
      position: centerPoint,
      normal: new THREE.Vector3(sideSign, 0, 0),
      perimeterTangent: new THREE.Vector3(0, 0, sideSign > 0 ? -1 : 1),
    };
  }
  radialTangent.normalize();
  perimeterTangent.normalize();
  const outwardNormal = sideSign > 0
    ? new THREE.Vector3().crossVectors(perimeterTangent, radialTangent).normalize()
    : new THREE.Vector3().crossVectors(radialTangent, perimeterTangent).normalize();
  if (!Number.isFinite(outwardNormal.x) || outwardNormal.lengthSq() < 0.5) {
    outwardNormal.set(sideSign, 0, 0);
  }
  return { position: centerPoint, normal: outwardNormal, perimeterTangent };
}

function buildOuterShellRange(sideSign, uStart, uEnd, ringSteps, radialSegments, dims) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  const stride = radialSegments + 1;

  for (let ri = 0; ri <= ringSteps; ri += 1) {
    const t = ringSteps > 0 ? ri / ringSteps : 0;
    const uVal = THREE.MathUtils.lerp(uStart, uEnd, t);
    for (let si = 0; si <= radialSegments; si += 1) {
      const angFrac = si / radialSegments;
      const theta = angFrac * Math.PI * 2;
      const frame = evaluateShellSurfaceFrame(uVal, theta, sideSign, dims);
      const p = frame.position;
      const n = frame.normal;
      positions.push(p.x, p.y, p.z);
      normals.push(n.x, n.y, n.z);
      uvs.push(
        (p.z / dims.earcupHalfDepthZ) * 0.5 + 0.5,
        (p.y / dims.earcupHalfHeightY) * 0.5 + 0.5,
      );
    }
  }

  const flip = sideSign <= 0;
  for (let ri = 0; ri < ringSteps; ri += 1) {
    for (let si = 0; si < radialSegments; si += 1) {
      const a = ri * stride + si;
      const b = (ri + 1) * stride + si;
      const c = (ri + 1) * stride + si + 1;
      const d = ri * stride + si + 1;
      if (flip) {
        indices.push(a, b, d, b, c, d);
      } else {
        indices.push(a, d, b, b, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

function buildTailoredEarpadGeometry(sideSign, dims) {
  const padProfileSpline = new THREE.SplineCurve([
    new THREE.Vector2(1.0, 0.0),
    new THREE.Vector2(1.01, 0.042),
    new THREE.Vector2(0.955, 0.145),
    new THREE.Vector2(0.76, 0.184),
    new THREE.Vector2(0.42, dims.earpadDepthX),
    new THREE.Vector2(0.16, 0.172),
    new THREE.Vector2(0.015, 0.092),
    new THREE.Vector2(0.03, 0.005),
  ]);

  const padSteps = 32;
  const radialSegments = 108;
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

      const outerY = (dims.earcupHalfHeightY + 0.002) * sinTheta;
      const outerZ = (dims.earcupHalfDepthZ + 0.002) * cosTheta * (1 - 0.055 * sinTheta);
      const innerPt = evalSuperellipse(
        sinTheta,
        cosTheta,
        dims.earpadInnerHalfHeightY,
        dims.earpadInnerHalfDepthZ,
      );

      positions.push(
        -sideSign * padDepth,
        THREE.MathUtils.lerp(innerPt.x, outerY, outerBlend),
        THREE.MathUtils.lerp(innerPt.y, outerZ, outerBlend),
      );
      uvs.push(uCoord, curveProgress);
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
  targetObject.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis));
}

function createContactAoSkirt(materials, width, height, opacity = 0.28, zOffset = 0.0005) {
  const decorate = typeof materials.decorate === 'function' ? materials.decorate : (m) => m;
  const geo = new THREE.PlaneGeometry(width, height);
  const mat = decorate(new THREE.MeshBasicMaterial({
    color: 0x050608,
    alphaMap: materials.pocketAoAlphaMap || null,
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  mat.userData.wh5Owned = true;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.z = zOffset;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

function createSlimAncMicSlot(slotName, radialProgress, thetaRadians, sideSign, materials, dims) {
  const slotGroup = new THREE.Group();
  slotGroup.name = slotName;
  const surfaceFrame = evaluateShellSurfaceFrame(radialProgress, thetaRadians, sideSign, dims);
  orientObjectOnShellFrame(slotGroup, surfaceFrame, 0.0003);

  const slotLength = 0.068;
  const slotWidth = 0.011;
  const bezelGeometry = new THREE.ExtrudeGeometry(createStadiumShape(slotLength + 0.0055, slotWidth + 0.0045), {
    depth: 0.0022,
    bevelEnabled: true,
    bevelThickness: 0.00065,
    bevelSize: 0.00065,
    bevelSegments: 3,
    curveSegments: 18,
  });
  bezelGeometry.translate(0, 0, -0.0014);
  const bezelMesh = new THREE.Mesh(bezelGeometry, materials.seamMaterial);
  bezelMesh.name = `${slotName}Collar`;

  const slotOpeningGeometry = new THREE.ShapeGeometry(createStadiumShape(slotLength, slotWidth), 18);
  slotOpeningGeometry.translate(0, 0, 0.0011);
  const slotOpeningMesh = new THREE.Mesh(slotOpeningGeometry, materials.recessedCavityMaterial);
  slotOpeningMesh.name = `${slotName}Recess`;

  const meshW = slotLength * 0.90;
  const meshH = slotWidth * 0.80;
  const bronzeMeshGeometry = new THREE.ShapeGeometry(createStadiumShape(meshW, meshH), 18);
  const bPos = bronzeMeshGeometry.attributes.position;
  const bUv = bronzeMeshGeometry.attributes.uv;
  for (let i = 0; i < bPos.count; i += 1) {
    bUv.setXY(i, bPos.getX(i) / meshW + 0.5, bPos.getY(i) / meshH + 0.5);
  }
  bUv.needsUpdate = true;
  bronzeMeshGeometry.translate(0, 0, 0.00155);
  const bronzeAcousticMesh = new THREE.Mesh(bronzeMeshGeometry, materials.ancBronzeMeshMaterial);
  bronzeAcousticMesh.name = `${slotName}BronzeMesh`;

  slotGroup.add(bezelMesh, slotOpeningMesh, bronzeAcousticMesh);
  return slotGroup;
}

function computeLocalRimScales(radialProgress, centerTheta, sideSign, dims) {
  const sampleDeltaTheta = 0.005;
  const pointAhead = evaluateEarcupShellPoint(radialProgress, centerTheta + sampleDeltaTheta, sideSign, dims);
  const pointBehind = evaluateEarcupShellPoint(radialProgress, centerTheta - sampleDeltaTheta, sideSign, dims);
  const arcScalePerRadian = pointAhead.distanceTo(pointBehind) / (2 * sampleDeltaTheta);

  const sampleDeltaU = 0.004;
  const upperU = Math.min(1, radialProgress + sampleDeltaU);
  const lowerU = Math.max(0, radialProgress - sampleDeltaU);
  const ptOuter = evaluateEarcupShellPoint(upperU, centerTheta, sideSign, dims);
  const ptInner = evaluateEarcupShellPoint(lowerU, centerTheta, sideSign, dims);
  const radialScalePerUnitU = ptOuter.distanceTo(ptInner) / Math.max(1e-5, upperU - lowerU);
  return { arcScalePerRadian, radialScalePerUnitU };
}

function sampleInsetStadiumLoopOffsets(lengthTotal, widthTotal, chamferInset, capSegments = 10, straightSegments = 6) {
  const ringLength = Math.max(0.002, lengthTotal - 2 * chamferInset);
  const ringWidth = Math.max(0.0004, widthTotal - 2 * chamferInset);
  const halfStraight = Math.max(0.0005, (ringLength - ringWidth) / 2);
  const endRadius = ringWidth / 2;
  const loopOffsets = [];

  for (let i = 0; i <= capSegments; i += 1) {
    const a = -Math.PI / 2 + (i / capSegments) * Math.PI;
    loopOffsets.push({ alongLength: halfStraight + endRadius * Math.cos(a), acrossWidth: endRadius * Math.sin(a) });
  }
  for (let i = 1; i < straightSegments; i += 1) {
    loopOffsets.push({ alongLength: THREE.MathUtils.lerp(halfStraight, -halfStraight, i / straightSegments), acrossWidth: endRadius });
  }
  for (let i = 0; i <= capSegments; i += 1) {
    const a = Math.PI / 2 + (i / capSegments) * Math.PI;
    loopOffsets.push({ alongLength: -halfStraight + endRadius * Math.cos(a), acrossWidth: endRadius * Math.sin(a) });
  }
  for (let i = 1; i < straightSegments; i += 1) {
    loopOffsets.push({ alongLength: THREE.MathUtils.lerp(-halfStraight, halfStraight, i / straightSegments), acrossWidth: -endRadius });
  }
  return loopOffsets;
}

function buildCurvedRimStadiumGeometry(radialProgress, centerTheta, sideSign, lengthTotal, widthTotal, profileRingSpecs, inverseFrameMatrix, dims) {
  const { arcScalePerRadian, radialScalePerUnitU } = computeLocalRimScales(radialProgress, centerTheta, sideSign, dims);
  const radialDirSign = sideSign > 0 ? 1 : -1;
  const capSegments = 10;
  const straightSegments = 6;
  const ringVertexCount = (capSegments + 1) * 2 + (straightSegments - 1) * 2;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let ri = 0; ri < profileRingSpecs.length; ri += 1) {
    const ringSpec = profileRingSpecs[ri];
    const loopOffsets = sampleInsetStadiumLoopOffsets(lengthTotal, widthTotal, ringSpec.chamferInset, capSegments, straightSegments);
    for (let vi = 0; vi < ringVertexCount; vi += 1) {
      const off = loopOffsets[vi];
      const thetaSample = centerTheta + off.alongLength / arcScalePerRadian;
      const uSample = THREE.MathUtils.clamp(radialProgress + (off.acrossWidth / radialScalePerUnitU) * radialDirSign, 0, 1);
      const frame = evaluateShellSurfaceFrame(uSample, thetaSample, sideSign, dims);
      const localPt = frame.position.clone().addScaledVector(frame.normal, ringSpec.heightOffset).applyMatrix4(inverseFrameMatrix);
      positions.push(localPt.x, localPt.y, localPt.z);
      uvs.push(vi / ringVertexCount, ri / Math.max(1, profileRingSpecs.length - 1));
    }
  }

  for (let ri = 0; ri < profileRingSpecs.length - 1; ri += 1) {
    const cur = ri * ringVertexCount;
    const nxt = (ri + 1) * ringVertexCount;
    for (let si = 0; si < ringVertexCount; si += 1) {
      const ns = (si + 1) % ringVertexCount;
      indices.push(cur + si, nxt + si, cur + ns, nxt + si, nxt + ns, cur + ns);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createRecessedSlimButton(buttonName, radialProgress, centerTheta, sideSign, buttonLength, buttonWidth, materials, dims) {
  const buttonGroup = new THREE.Group();
  buttonGroup.name = buttonName;

  const centerFrame = evaluateShellSurfaceFrame(radialProgress, centerTheta, sideSign, dims);
  orientObjectOnShellFrame(buttonGroup, centerFrame, 0);
  buttonGroup.updateMatrix();
  const invMatrix = buttonGroup.matrix.clone().invert();

  const wellRings = [
    { chamferInset: (buttonWidth + 0.0028) * 0.48, heightOffset: 0.0005 },
    { chamferInset: 0.0010, heightOffset: 0.0005 },
    { chamferInset: 0.0004, heightOffset: 0.0009 },
    { chamferInset: 0.0, heightOffset: -0.0010 },
  ];
  const slotWellMesh = new THREE.Mesh(
    buildCurvedRimStadiumGeometry(radialProgress, centerTheta, sideSign, buttonLength + 0.0030, buttonWidth + 0.0028, wellRings, invMatrix, dims),
    materials.recessedCavityMaterial,
  );
  slotWellMesh.name = `${buttonName}Well`;

  const capRings = [
    { chamferInset: buttonWidth * 0.46, heightOffset: 0.0092 },
    { chamferInset: buttonWidth * 0.22, heightOffset: 0.0090 },
    { chamferInset: buttonWidth * 0.09, heightOffset: 0.0078 },
    { chamferInset: 0.0, heightOffset: 0.0046 },
    { chamferInset: 0.0, heightOffset: 0.0003 },
  ];
  const capMesh = new THREE.Mesh(
    buildCurvedRimStadiumGeometry(radialProgress, centerTheta, sideSign, buttonLength, buttonWidth, capRings, invMatrix, dims),
    materials.buttonMaterial,
  );
  capMesh.name = `${buttonName}Cap`;

  const btnAoSkirt = createContactAoSkirt(materials, buttonLength * 1.18, buttonWidth * 1.65, 0.24, 0.0007);
  btnAoSkirt.name = `${buttonName}AoSkirt`;

  buttonGroup.add(btnAoSkirt, slotWellMesh, capMesh);
  return buttonGroup;
}

function buildCurvedSilkscreenStripGeometry(radialProgress, centerTheta, sideSign, stripLength, stripWidth, inverseFrameMatrix, surfaceOffset, dims) {
  const { arcScalePerRadian, radialScalePerUnitU } = computeLocalRimScales(radialProgress, centerTheta, sideSign, dims);
  const radialDirSign = sideSign > 0 ? 1 : -1;
  const lengthSegs = 20;
  const widthSegs = 8;
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let ri = 0; ri <= widthSegs; ri += 1) {
    const vFrac = ri / widthSegs;
    const acrossOffset = (vFrac - 0.5) * stripWidth;
    const radialSample = THREE.MathUtils.clamp(radialProgress + (acrossOffset / radialScalePerUnitU) * radialDirSign, 0, 1);
    for (let ci = 0; ci <= lengthSegs; ci += 1) {
      const uFrac = ci / lengthSegs;
      const alongOffset = (0.5 - uFrac) * stripLength;
      const thetaSample = centerTheta + alongOffset / arcScalePerRadian;
      const frame = evaluateShellSurfaceFrame(radialSample, thetaSample, sideSign, dims);
      const localPt = frame.position.clone().addScaledVector(frame.normal, surfaceOffset).applyMatrix4(inverseFrameMatrix);
      const localN = frame.normal.clone().transformDirection(inverseFrameMatrix).normalize();
      positions.push(localPt.x, localPt.y, localPt.z);
      normals.push(localN.x, localN.y, localN.z);
      uvs.push(uFrac, 1 - vFrac);
    }
  }

  const stride = lengthSegs + 1;
  for (let ri = 0; ri < widthSegs; ri += 1) {
    for (let ci = 0; ci < lengthSegs; ci += 1) {
      const a = ri * stride + ci;
      const b = (ri + 1) * stride + ci;
      const c = ri * stride + ci + 1;
      const d = (ri + 1) * stride + ci + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function createCurvedSilkscreenLabel(labelName, radialProgress, centerTheta, sideSign, stripLength, stripWidth, labelMaterial, dims) {
  const centerFrame = evaluateShellSurfaceFrame(radialProgress, centerTheta, sideSign, dims);
  const anchor = new THREE.Object3D();
  orientObjectOnShellFrame(anchor, centerFrame, 0);
  anchor.updateMatrix();
  const inv = anchor.matrix.clone().invert();
  const mesh = new THREE.Mesh(
    buildCurvedSilkscreenStripGeometry(radialProgress, centerTheta, sideSign, stripLength, stripWidth, inv, 0.0016, dims),
    labelMaterial,
  );
  mesh.name = labelName;
  mesh.position.copy(anchor.position);
  mesh.quaternion.copy(anchor.quaternion);
  return mesh;
}

function createAudioJack35mm(jackFrame, materials) {
  const group = new THREE.Group();
  group.name = 'audioJack35mm';
  orientObjectOnShellFrame(group, jackFrame, 0);

  const rimBossGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.0230, 0.0018),
    new THREE.Vector2(0.0265, 0.0064),
    new THREE.Vector2(0.0298, 0.0066),
    new THREE.Vector2(0.0338, 0.0028),
    new THREE.Vector2(0.0352, -0.0065),
  ], 40);
  rimBossGeo.rotateX(Math.PI / 2);
  const rimBoss = new THREE.Mesh(rimBossGeo, materials.matteShellMaterial);
  rimBoss.name = 'audioJackRimBoss';

  const bushingGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.0172, -0.0025),
    new THREE.Vector2(0.0172, 0.0044),
    new THREE.Vector2(0.0190, 0.0070),
    new THREE.Vector2(0.0236, 0.0070),
    new THREE.Vector2(0.0252, 0.0044),
    new THREE.Vector2(0.0252, 0.0020),
  ], 40);
  bushingGeo.rotateX(Math.PI / 2);
  const bushing = new THREE.Mesh(bushingGeo, materials.audioJackBezelMaterial);
  bushing.name = 'audioJackBushingRing';

  const boreGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.0170, 0.0016),
    new THREE.Vector2(0.0170, -0.0050),
    new THREE.Vector2(0.0, -0.0050),
  ], 32);
  boreGeo.rotateX(Math.PI / 2);
  const bore = new THREE.Mesh(boreGeo, materials.recessedCavityMaterial);
  bore.name = 'audioJackSocketBore';

  const sleeveGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.0168, 0.0002),
    new THREE.Vector2(0.0158, -0.0005),
    new THREE.Vector2(0.0158, -0.0026),
    new THREE.Vector2(0.0168, -0.0034),
  ], 32);
  sleeveGeo.rotateX(Math.PI / 2);
  const sleeve = new THREE.Mesh(sleeveGeo, materials.satinMetalMaterial);
  sleeve.name = 'audioJackContactSleeve';

  const jackAoSkirt = createContactAoSkirt(materials, 0.092, 0.092, 0.28, 0.0006);
  jackAoSkirt.name = 'audioJackAoSkirt';

  group.add(jackAoSkirt, rimBoss, bushing, bore, sleeve);
  return group;
}

function createStatusLedPinhole(ledFrame, name, lensMaterial, materials) {
  const group = new THREE.Group();
  group.name = name;
  orientObjectOnShellFrame(group, ledFrame, 0);

  const pinholeGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.0032, -0.0018),
    new THREE.Vector2(0.0032, 0.0008),
    new THREE.Vector2(0.0044, 0.0015),
    new THREE.Vector2(0.0056, 0.0015),
    new THREE.Vector2(0.0068, 0.0002),
    new THREE.Vector2(0.0076, -0.0016),
  ], 24);
  pinholeGeo.rotateX(Math.PI / 2);
  const ring = new THREE.Mesh(pinholeGeo, materials.recessedCavityMaterial);
  ring.name = `${name}Pinhole`;

  const coreGeo = new THREE.CylinderGeometry(0.0031, 0.0031, 0.0016, 20);
  coreGeo.rotateX(Math.PI / 2);
  const core = new THREE.Mesh(coreGeo, lensMaterial);
  core.position.z = 0.0002;
  core.name = `${name}Core`;

  const ledAoSkirt = createContactAoSkirt(materials, 0.022, 0.022, 0.26, 0.0005);
  ledAoSkirt.name = `${name}AoSkirt`;

  group.add(ledAoSkirt, ring, core);
  return group;
}

function createUsbCPort(usbFrame, materials) {
  const group = new THREE.Group();
  group.name = 'usbCPort';

  const collarW = 0.056;
  const collarH = 0.022;
  const holeW = 0.047;
  const holeH = 0.014;
  const collarShape = createStadiumShape(collarW, collarH);
  collarShape.holes.push(createStadiumShape(holeW, holeH));
  const collarGeo = new THREE.ExtrudeGeometry(collarShape, {
    depth: 0.0040,
    bevelEnabled: true,
    bevelThickness: 0.00045,
    bevelSize: 0.00055,
    bevelSegments: 4,
    curveSegments: 24,
  });
  collarGeo.translate(0, 0, -0.0039);
  const collar = new THREE.Mesh(collarGeo, materials.usbMetalLinerMaterial);
  collar.name = 'usbCBezelCollar';

  const shroudShape = createStadiumShape(collarW + 0.007, collarH + 0.006);
  shroudShape.holes.push(createStadiumShape(collarW - 0.001, collarH - 0.001));
  const shroudGeo = new THREE.ExtrudeGeometry(shroudShape, {
    depth: 0.0045,
    bevelEnabled: false,
    curveSegments: 24,
  });
  shroudGeo.translate(0, 0, -0.0042);
  const shroud = new THREE.Mesh(shroudGeo, materials.matteShellMaterial);
  shroud.name = 'usbCMatteShroud';

  const usbAoSkirt = createContactAoSkirt(materials, collarW + 0.018, collarH + 0.018, 0.34, 0.0005);
  usbAoSkirt.name = 'usbCAoSkirt';

  const cavityGeo = new THREE.ShapeGeometry(createStadiumShape(holeW + 0.001, holeH + 0.001), 24);
  cavityGeo.translate(0, 0, -0.0008);
  const cavity = new THREE.Mesh(cavityGeo, materials.recessedCavityMaterial);
  cavity.name = 'usbCCavity';

  const innerWallGeo = new THREE.ExtrudeGeometry(
    (() => {
      const o = createStadiumShape(holeW + 0.0016, holeH + 0.0016);
      o.holes.push(createStadiumShape(holeW - 0.0008, holeH - 0.0008));
      return o;
    })(),
    { depth: 0.0022, bevelEnabled: false, curveSegments: 24 },
  );
  innerWallGeo.translate(0, 0, -0.0016);
  const innerWall = new THREE.Mesh(innerWallGeo, materials.usbMetalLinerMaterial);
  innerWall.name = 'usbCInnerSleeve';

  const tongueGeo = new THREE.BoxGeometry(0.034, 0.0038, 0.0024);
  const tongue = new THREE.Mesh(tongueGeo, materials.usbTongueMaterial);
  tongue.position.z = -0.0004;
  tongue.name = 'usbCTongue';

  group.add(usbAoSkirt, shroud, collar, cavity, innerWall, tongue);
  orientObjectOnShellFrame(group, usbFrame, 0.0003);
  return group;
}

function createSideControlsAndPorts(sideSign, materials, dims) {
  const hardware = [];
  const u = dims.flankHardwareU;
  const labelU = 0.878;

  if (sideSign > 0) {
    const jackFrame = evaluateShellSurfaceFrame(u, -Math.PI * 0.46, sideSign, dims);
    hardware.push(createAudioJack35mm(jackFrame, materials));

    const powerTheta = -Math.PI * 0.58;
    hardware.push(createRecessedSlimButton('powerButton', u, powerTheta, sideSign, 0.056, 0.017, materials, dims));
    hardware.push(createCurvedSilkscreenLabel('powerSilkscreenLabel', labelU, powerTheta, sideSign, 0.068, 0.022, materials.powerLabelMaterial, dims));

    const ledFrame = evaluateShellSurfaceFrame(u, -Math.PI * 0.65, sideSign, dims);
    hardware.push(createStatusLedPinhole(ledFrame, 'statusLed', materials.statusLedMaterial, materials));

    const ncAmbTheta = -Math.PI * 0.74;
    hardware.push(createRecessedSlimButton('ncAmbButton', u, ncAmbTheta, sideSign, 0.090, 0.017, materials, dims));
    hardware.push(createCurvedSilkscreenLabel('ncAmbSilkscreenLabel', labelU, ncAmbTheta, sideSign, 0.078, 0.024, materials.ncAmbLabelMaterial, dims));
  } else {
    const usbFrame = evaluateShellSurfaceFrame(u, -Math.PI * 0.56, sideSign, dims);
    hardware.push(createUsbCPort(usbFrame, materials));

    const chargeLedFrame = evaluateShellSurfaceFrame(u, -Math.PI * 0.64, sideSign, dims);
    hardware.push(createStatusLedPinhole(chargeLedFrame, 'chargingLed', materials.chargingLedMaterial, materials));
  }

  return hardware;
}

function evalDeflectedSeamU(baseU, theta, sideSign) {
  const wrapDelta = (a, b) => {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  };
  let u = baseU;
  if (sideSign > 0) {
    const dJack = Math.abs(wrapDelta(theta, -Math.PI * 0.46));
    if (dJack < 0.11) {
      const k = 0.5 + 0.5 * Math.cos((dJack / 0.11) * Math.PI);
      u -= 0.062 * Math.pow(k, 1.35);
    }
  } else {
    const dUsb = Math.abs(wrapDelta(theta, -Math.PI * 0.56));
    if (dUsb < 0.13) {
      const k = 0.5 + 0.5 * Math.cos((dUsb / 0.13) * Math.PI);
      u -= 0.056 * Math.pow(k, 1.35);
    }
  }
  return u;
}

export function createEarcupAssembly(sideSign, materials, dims = HEADPHONE_DIMENSIONS) {
  const sideLabel = sideSign > 0 ? 'left' : 'right';
  const earcupGroup = new THREE.Group();
  earcupGroup.name = `${sideLabel}EarcupAssembly`;

  const plateauGeo = buildOuterShellRange(sideSign, 0.0, 0.585, 24, 144, dims);
  const earcupTouchPlateau = new THREE.Mesh(plateauGeo, materials.touchPlateauMaterial);
  earcupTouchPlateau.name = 'earcupTouchPlateau';

  const flankGeo = buildOuterShellRange(sideSign, 0.585, 1.0, 36, 168, dims);
  const earcupShell = new THREE.Mesh(flankGeo, materials.matteShellMaterial);
  earcupShell.name = 'earcupShell';

  const earpadGeometry = buildTailoredEarpadGeometry(sideSign, dims);
  const earpadCushion = new THREE.Mesh(earpadGeometry, materials.earpadLeatherMaterial);
  earpadCushion.name = 'earpadCushion';

  const seamSegments = 120;
  const seamPoints = [];
  for (let i = 0; i < seamSegments; i += 1) {
    const theta = (i / seamSegments) * Math.PI * 2;
    const sinTheta = Math.sin(theta);
    const cosTheta = Math.cos(theta);
    seamPoints.push(new THREE.Vector3(
      -sideSign * 0.001,
      dims.earcupHalfHeightY * sinTheta,
      dims.earcupHalfDepthZ * cosTheta * (1 - 0.055 * sinTheta),
    ));
  }
  const padSeamGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seamPoints, true), 144, 0.0013, 8, true);
  const padSeamMesh = new THREE.Mesh(padSeamGeo, materials.seamMaterial);
  padSeamMesh.name = `${sideLabel}PadSeamHairline`;

  const midSeamPts = [];
  const midSegs = 160;
  for (let i = 0; i < midSegs; i += 1) {
    const theta = (i / midSegs) * Math.PI * 2;
    const uSeam = evalDeflectedSeamU(dims.flankHardwareU, theta, sideSign);
    const frame = evaluateShellSurfaceFrame(uSeam, theta, sideSign, dims);
    midSeamPts.push(frame.position.clone().addScaledVector(frame.normal, 0.00035));
  }
  const midSeamGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(midSeamPts, true), 160, 0.00135, 8, true);
  const midSeamMesh = new THREE.Mesh(midSeamGeo, materials.seamMaterial);
  midSeamMesh.name = `${sideLabel}MidHousingSeam`;

  const innerBaffleGeo = new THREE.CircleGeometry(0.42, 48);
  innerBaffleGeo.rotateY(-sideSign * (Math.PI / 2));
  innerBaffleGeo.scale(1, 0.96, 0.72);
  const innerBaffle = new THREE.Mesh(innerBaffleGeo, materials.recessedCavityMaterial);
  innerBaffle.position.x = -sideSign * 0.008;
  innerBaffle.name = `${sideLabel}InnerBaffle`;

  const scrimGeo = new THREE.CircleGeometry(0.36, 48);
  scrimGeo.rotateY(-sideSign * (Math.PI / 2));
  scrimGeo.scale(1, 0.94, 0.68);
  const acousticScrim = new THREE.Mesh(scrimGeo, materials.acousticScrimMaterial);
  acousticScrim.position.x = -sideSign * 0.018;
  acousticScrim.name = 'acousticScrim';

  let irSensorGroup = null;
  if (sideSign > 0) {
    irSensorGroup = new THREE.Group();
    irSensorGroup.name = 'leftProximityIrSensor';

    const bezelGeo = new THREE.ShapeGeometry(createStadiumShape(0.068, 0.044, true), 16);
    bezelGeo.rotateY(-Math.PI / 2);
    const bezelMesh = new THREE.Mesh(bezelGeo, materials.irBezelMaterial);
    bezelMesh.position.set(-0.0195, 0.145, -0.072);
    bezelMesh.name = 'leftIrBezel';

    const lensGeo = new THREE.ShapeGeometry(createStadiumShape(0.052, 0.030, true), 16);
    lensGeo.rotateY(-Math.PI / 2);
    const lensMesh = new THREE.Mesh(lensGeo, materials.irSensorMaterial);
    lensMesh.position.set(-0.0204, 0.145, -0.072);
    lensMesh.name = 'leftIrLens';

    irSensorGroup.add(bezelMesh, lensMesh);
  }

  const upperRearSlot = createSlimAncMicSlot('ancMicSlotUpperRear', 0.855, Math.PI * 0.66, sideSign, materials, dims);
  const frontLowerSlot = createSlimAncMicSlot('ancMicSlotFrontLower', 0.855, -Math.PI * 0.08, sideSign, materials, dims);
  const frontBottomSlot = createSlimAncMicSlot('ancMicSlotFrontBottom', 0.855, -Math.PI * 0.24, sideSign, materials, dims);
  const rearLowerSlot = createSlimAncMicSlot('ancMicSlotRearLower', 0.855, -Math.PI * 0.85, sideSign, materials, dims);

  const sideControlMeshes = createSideControlsAndPorts(sideSign, materials, dims);

  earcupGroup.add(
    earcupTouchPlateau,
    earcupShell,
    earpadCushion,
    padSeamMesh,
    midSeamMesh,
    innerBaffle,
    acousticScrim,
    upperRearSlot,
    frontLowerSlot,
    frontBottomSlot,
    rearLowerSlot,
    ...sideControlMeshes,
  );
  if (irSensorGroup) earcupGroup.add(irSensorGroup);

  return {
    earcupGroup,
    earcupTouchPlateau,
    earcupShell,
    earpadCushion,
    acousticScrim,
  };
}
