import * as THREE from '../lib/three.module.min.js';
import {
  COLORWAY_PRESETS,
  FINISHES,
  createCaseSurfaceTextures,
  createMaterialSet,
  applyFinish,
  resolveColorwayKey,
} from './materials.js';
import { disposeObjectGeometries } from './geometryUtils.js';

export const CASE_COLORWAY_PRESETS = COLORWAY_PRESETS;

export const CASE_DIMENSIONS = {
  halfWidthX: 1.22,
  halfDepthZ: 1.44,
  seamHeightY: 0.37,
  totalHeightY: 0.70,
  rearSpineZ: -1.44,
  frontApexZ: 1.44,
  perimeterSampleCount: 160,
  maxLidOpenRadians: 3.08,
  fabricUvPerUnit: 2.65,
  feltUvPerUnit: 1.8,
  zipperTeethUvPerUnit: 7.4,
};

function clampUnitRange(v) {
  return Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
}

function createStadiumShape(lengthTotal, widthTotal, centered = true) {
  const halfStraight = Math.max(0.0005, (lengthTotal - widthTotal) / 2);
  const endRadius = widthTotal / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-halfStraight, -endRadius);
  shape.lineTo(halfStraight, -endRadius);
  shape.absarc(halfStraight, 0, endRadius, -Math.PI / 2, Math.PI / 2, false);
  shape.lineTo(-halfStraight, endRadius);
  shape.absarc(-halfStraight, 0, endRadius, Math.PI / 2, Math.PI * 1.5, false);
  if (!centered) shape.translate(lengthTotal / 2, 0);
  return shape;
}

function evaluateCasePerimeterPoint(thetaRadians) {
  const sinTheta = Math.sin(thetaRadians);
  const cosTheta = Math.cos(thetaRadians);
  const x = CASE_DIMENSIONS.halfWidthX * Math.sign(sinTheta) * Math.pow(Math.abs(sinTheta), 0.92);
  const z = CASE_DIMENSIONS.halfDepthZ * Math.sign(cosTheta) * Math.pow(Math.abs(cosTheta), 0.96);
  return new THREE.Vector2(x, z);
}

function buildCasePerimeterData(sampleCount) {
  const points = [];
  const cumLen = [0];
  for (let i = 0; i <= sampleCount; i += 1) {
    const theta = (i / sampleCount) * Math.PI * 2;
    const pt = evaluateCasePerimeterPoint(theta);
    points.push(pt);
    if (i > 0) cumLen.push(cumLen[i - 1] + pt.distanceTo(points[i - 1]));
  }
  return { points, cumLen, totalLen: cumLen[sampleCount] };
}

function weldPolarSeamNormals(geometry, ringCount, segmentCount) {
  const normalAttr = geometry.attributes.normal;
  const ringStride = segmentCount + 1;
  const avg = new THREE.Vector3();
  for (let r = 0; r <= ringCount; r += 1) {
    const a = r * ringStride;
    const b = r * ringStride + segmentCount;
    avg.set(
      normalAttr.getX(a) + normalAttr.getX(b),
      normalAttr.getY(a) + normalAttr.getY(b),
      normalAttr.getZ(a) + normalAttr.getZ(b),
    );
    if (avg.lengthSq() > 1e-12) {
      avg.normalize();
      normalAttr.setXYZ(a, avg.x, avg.y, avg.z);
      normalAttr.setXYZ(b, avg.x, avg.y, avg.z);
    }
  }
  normalAttr.needsUpdate = true;
}

function computeMeridianArcLengths(profileRings) {
  const arcV = [0];
  const refHalf = 0.5 * (CASE_DIMENSIONS.halfWidthX + CASE_DIMENSIONS.halfDepthZ);
  for (let r = 1; r < profileRings.length; r += 1) {
    const prev = profileRings[r - 1];
    const curr = profileRings[r];
    arcV.push(arcV[r - 1] + Math.hypot((curr.scaleX - prev.scaleX) * refHalf, curr.heightY - prev.heightY));
  }
  return arcV;
}

function createArcLengthWallGeometry(perimData, profileRings, uvPerUnit, { reverseNormals = false, aoFn = null } = {}) {
  const { points, cumLen, totalLen } = perimData;
  const segCount = points.length - 1;
  const ringCount = profileRings.length - 1;
  const stride = segCount + 1;
  const arcV = computeMeridianArcLengths(profileRings);
  const uRepeat = Math.max(1, Math.round(totalLen * uvPerUnit));

  const positions = [];
  const uvs = [];
  const colors = aoFn ? [] : null;
  const indices = [];

  for (let r = 0; r <= ringCount; r += 1) {
    const rp = profileRings[r];
    const vCoord = arcV[r] * uvPerUnit;
    const ao = aoFn ? aoFn(rp, r / ringCount) : 1.0;
    for (let s = 0; s <= segCount; s += 1) {
      const pt = points[s];
      positions.push(pt.x * rp.scaleX, rp.heightY, pt.y * rp.scaleZ);
      uvs.push((cumLen[s] / totalLen) * uRepeat, vCoord);
      if (colors) colors.push(ao, ao, ao);
    }
  }

  for (let r = 0; r < ringCount; r += 1) {
    for (let s = 0; s < segCount; s += 1) {
      const a = r * stride + s;
      const b = (r + 1) * stride + s;
      const c = (r + 1) * stride + s + 1;
      const d = r * stride + s + 1;
      if (reverseNormals) indices.push(a, b, d, b, c, d);
      else indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (colors) geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  weldPolarSeamNormals(geo, ringCount, segCount);
  return geo;
}

function createPlanarUvCapGeometry(perimData, capRings, uvPerUnit, { reverseNormals = false, aoFn = null } = {}) {
  const { points } = perimData;
  const segCount = points.length - 1;
  const ringCount = capRings.length - 1;
  const stride = segCount + 1;

  const positions = [];
  const uvs = [];
  const colors = aoFn ? [] : null;
  const indices = [];

  for (let r = 0; r <= ringCount; r += 1) {
    const rp = capRings[r];
    const ao = aoFn ? aoFn(rp, r / ringCount) : 1.0;
    for (let s = 0; s <= segCount; s += 1) {
      const pt = points[s];
      const px = pt.x * rp.scaleX;
      const pz = pt.y * rp.scaleZ;
      positions.push(px, rp.heightY, pz);
      uvs.push(px * uvPerUnit, pz * uvPerUnit);
      if (colors) colors.push(ao, ao, ao);
    }
  }

  for (let r = 0; r < ringCount; r += 1) {
    for (let s = 0; s < segCount; s += 1) {
      const a = r * stride + s;
      const b = (r + 1) * stride + s;
      const c = (r + 1) * stride + s + 1;
      const d = r * stride + s + 1;
      if (reverseNormals) indices.push(a, b, d, b, c, d);
      else indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (colors) geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  weldPolarSeamNormals(geo, ringCount, segCount);

  const norm = geo.attributes.normal;
  const targetIdx = capRings[0].scaleX < 0.01 ? 0 : (capRings[ringCount].scaleX < 0.01 ? ringCount : -1);
  if (targetIdx >= 0) {
    const sampleY = norm.getY((targetIdx === 0 ? 1 : ringCount - 1) * stride) >= 0 ? 1 : -1;
    for (let s = 0; s <= segCount; s += 1) norm.setXYZ(targetIdx * stride + s, 0, sampleY, 0);
    norm.needsUpdate = true;
  }
  return geo;
}

function createZipperBandRibbonGeometry(perimData, centerY, radialScale, halfHeightY, bulgeOut = 0.004) {
  const { points, cumLen, totalLen } = perimData;
  const segCount = points.length - 1;
  const vSteps = 6;
  const stride = segCount + 1;
  const uRepeat = Math.max(1, Math.round(totalLen * CASE_DIMENSIONS.zipperTeethUvPerUnit));

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let rv = 0; rv <= vSteps; rv += 1) {
    const vFrac = rv / vSteps;
    const t = vFrac * 2 - 1;
    const y = centerY + t * halfHeightY;
    const outPush = bulgeOut * Math.cos(t * Math.PI * 0.45);
    for (let s = 0; s <= segCount; s += 1) {
      const pt = points[s];
      const len = Math.hypot(pt.x, pt.y) || 1;
      positions.push(pt.x * radialScale + (pt.x / len) * outPush, y, pt.y * radialScale + (pt.y / len) * outPush);
      uvs.push((cumLen[s] / totalLen) * uRepeat, vFrac);
    }
  }

  for (let r = 0; r < vSteps; r += 1) {
    for (let s = 0; s < segCount; s += 1) {
      const a = r * stride + s;
      const b = (r + 1) * stride + s;
      const c = (r + 1) * stride + s + 1;
      const d = r * stride + s + 1;
      indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  weldPolarSeamNormals(geo, vSteps, segCount);
  return geo;
}

function createCordedPipingGeometry(perimData, centerY, radialScale, radius) {
  const { points, cumLen, totalLen } = perimData;
  const segCount = points.length - 1;
  const radialSegs = 12;
  const stride = radialSegs + 1;
  const uRepeat = Math.max(1, Math.round(totalLen * CASE_DIMENSIONS.fabricUvPerUnit));
  const vRepeat = Math.max(0.25, (2 * Math.PI * radius) * CASE_DIMENSIONS.fabricUvPerUnit);

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segCount; i += 1) {
    const pt = points[i];
    const next = points[(i + 1) % segCount];
    const prev = points[(i - 1 + segCount) % segCount];
    const tx = next.x - prev.x;
    const tz = next.y - prev.y;
    const tLen = Math.hypot(tx, tz) || 1;
    let ox = tz / tLen;
    let oz = -tx / tLen;
    if (ox * pt.x + oz * pt.y < 0) { ox = -ox; oz = -oz; }

    const cx = pt.x * radialScale;
    const cz = pt.y * radialScale;
    const uCoord = (cumLen[i] / totalLen) * uRepeat;

    for (let j = 0; j <= radialSegs; j += 1) {
      const phi = (j / radialSegs) * Math.PI * 2;
      positions.push(cx + ox * Math.cos(phi) * radius, centerY + Math.sin(phi) * radius, cz + oz * Math.cos(phi) * radius);
      uvs.push(uCoord, (j / radialSegs) * vRepeat);
    }
  }

  for (let i = 0; i < segCount; i += 1) {
    for (let j = 0; j < radialSegs; j += 1) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  const n = geo.attributes.normal;
  const avg = new THREE.Vector3();
  for (let j = 0; j <= radialSegs; j += 1) {
    const a = j;
    const b = segCount * stride + j;
    avg.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b));
    if (avg.lengthSq() > 1e-12) {
      avg.normalize();
      n.setXYZ(a, avg.x, avg.y, avg.z);
      n.setXYZ(b, avg.x, avg.y, avg.z);
    }
  }
  n.needsUpdate = true;
  return geo;
}

function createMoldedDividerWallGeometry(controlPointsXZ, {
  floorY = 0.074, wallHeight = 0.132, baseHalfWidth = 0.095, topHalfWidth = 0.044,
  lengthSteps = 40, startTaper = 0.0, endTaper = 0.0, widthScaleFn = null,
} = {}) {
  const spineCurve = new THREE.CatmullRomCurve3(controlPointsXZ.map(([x, z]) => new THREE.Vector3(x, floorY, z)), false, 'centripetal', 0.5);
  const curveLen = spineCurve.getLength();

  const crossSection = [
    { side: -1.58, hFrac: -0.02, ao: 0.56 },
    { side: -1.32, hFrac: 0.04, ao: 0.64 },
    { side: -1.08, hFrac: 0.16, ao: 0.76 },
    { side: -0.88, hFrac: 0.38, ao: 0.88 },
    { side: -0.70, hFrac: 0.64, ao: 0.96 },
    { side: -0.50, hFrac: 0.85, ao: 1.00 },
    { side: -0.28, hFrac: 0.96, ao: 1.00 },
    { side: 0.00, hFrac: 1.00, ao: 1.00 },
    { side: 0.28, hFrac: 0.96, ao: 1.00 },
    { side: 0.50, hFrac: 0.85, ao: 1.00 },
    { side: 0.70, hFrac: 0.64, ao: 0.96 },
    { side: 0.88, hFrac: 0.38, ao: 0.88 },
    { side: 1.08, hFrac: 0.16, ao: 0.76 },
    { side: 1.32, hFrac: 0.04, ao: 0.64 },
    { side: 1.58, hFrac: -0.02, ao: 0.56 },
  ];

  const center = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const lateral = new THREE.Vector3();
  const upAxis = new THREE.Vector3(0, 1, 0);
  const segCount = crossSection.length - 1;
  const stride = segCount + 1;

  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  for (let r = 0; r <= lengthSteps; r += 1) {
    const vCoord = r / lengthSteps;
    spineCurve.getPointAt(vCoord, center);
    spineCurve.getTangentAt(vCoord, tangent).normalize();
    lateral.crossVectors(upAxis, tangent).normalize();

    let hFactor = 1.0;
    if (startTaper > 0 && vCoord < startTaper) hFactor *= Math.pow(Math.sin((vCoord / startTaper) * Math.PI * 0.5), 0.72);
    if (endTaper > 0 && vCoord > 1 - endTaper) hFactor *= Math.pow(Math.sin(((1 - vCoord) / endTaper) * Math.PI * 0.5), 0.72);
    const endRound = (startTaper > 0 && vCoord < startTaper ? 0.68 + 0.32 * Math.sin((vCoord / startTaper) * Math.PI * 0.5) : 1.0)
      * (endTaper > 0 && vCoord > 1 - endTaper ? 0.68 + 0.32 * Math.sin(((1 - vCoord) / endTaper) * Math.PI * 0.5) : 1.0);
    const widthScale = (widthScaleFn ? widthScaleFn(vCoord) : 1.0) * endRound;

    for (let s = 0; s <= segCount; s += 1) {
      const p = crossSection[s];
      const halfW = THREE.MathUtils.lerp(baseHalfWidth, topHalfWidth, Math.max(0, p.hFrac)) * widthScale;
      const offset = p.side * halfW * (0.76 + 0.24 * hFactor);
      positions.push(center.x + lateral.x * offset, floorY + p.hFrac * wallHeight * hFactor, center.z + lateral.z * offset);
      uvs.push((s / segCount) * baseHalfWidth * 1.15 * CASE_DIMENSIONS.feltUvPerUnit, vCoord * curveLen * CASE_DIMENSIONS.feltUvPerUnit);
      const ao = THREE.MathUtils.lerp(0.84, p.ao, hFactor);
      colors.push(ao, ao, ao);
    }
  }

  for (let r = 0; r < lengthSteps; r += 1) {
    for (let s = 0; s < segCount; s += 1) {
      const a = r * stride + s;
      const b = (r + 1) * stride + s;
      const c = (r + 1) * stride + s + 1;
      const d = r * stride + s + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function createHangingRibbonLoopGeometry() {
  const loopCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.80, -0.004, -1.14),
    new THREE.Vector3(1.06, -0.020, -1.24),
    new THREE.Vector3(1.29, -0.056, -1.20),
    new THREE.Vector3(1.40, -0.092, -1.10),
    new THREE.Vector3(1.34, -0.096, -1.01),
    new THREE.Vector3(1.15, -0.058, -1.00),
    new THREE.Vector3(0.92, -0.012, -1.07),
  ], false, 'centripetal', 0.5);
  const lengthSteps = 36;
  const radialSteps = 12;
  const ribbonHalfWidthXZ = 0.0095;
  const ribbonHalfHeightY = 0.052;
  const stride = radialSteps + 1;
  const center = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const outward = new THREE.Vector3();
  const upAxis = new THREE.Vector3(0, 1, 0);

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let r = 0; r <= lengthSteps; r += 1) {
    const vCoord = r / lengthSteps;
    loopCurve.getPointAt(vCoord, center);
    loopCurve.getTangentAt(vCoord, tangent).normalize();
    outward.crossVectors(tangent, upAxis).normalize();
    for (let s = 0; s <= radialSteps; s += 1) {
      const uCoord = s / radialSteps;
      const phi = uCoord * Math.PI * 2;
      const localN = Math.sign(Math.cos(phi)) * Math.pow(Math.abs(Math.cos(phi)), 0.78) * ribbonHalfWidthXZ;
      const localY = Math.sign(Math.sin(phi)) * Math.pow(Math.abs(Math.sin(phi)), 0.72) * ribbonHalfHeightY;
      positions.push(center.x + outward.x * localN, center.y + localY, center.z + outward.z * localN);
      uvs.push(vCoord * 4, uCoord * 2);
    }
  }
  for (let r = 0; r < lengthSteps; r += 1) {
    for (let s = 0; s < radialSteps; s += 1) {
      const a = r * stride + s;
      const b = (r + 1) * stride + s;
      const c = (r + 1) * stride + s + 1;
      const d = r * stride + s + 1;
      indices.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

function createCoiledCableMeshGroup(cableMaterial, keeperMaterial, metalMaterial) {
  const cableGroup = new THREE.Group();
  cableGroup.name = 'carryCasePocketCable';

  const loopSpecs = [
    { rx: 0.155, rz: 0.062, y: 0.098, r: 0.0086 },
    { rx: 0.136, rz: 0.050, y: 0.104, r: 0.0086 },
    { rx: 0.118, rz: 0.039, y: 0.110, r: 0.0084 },
    { rx: 0.100, rz: 0.027, y: 0.116, r: 0.0080 },
  ];
  const sampleCount = 48;
  for (let i = 0; i < loopSpecs.length; i += 1) {
    const spec = loopSpecs[i];
    const pts = [];
    for (let s = 0; s < sampleCount; s += 1) {
      const t = (s / sampleCount) * Math.PI * 2;
      pts.push(new THREE.Vector3(
        spec.rx * Math.sign(Math.cos(t)) * Math.pow(Math.abs(Math.cos(t)), 0.88),
        spec.y,
        spec.rz * Math.sign(Math.sin(t)) * Math.pow(Math.abs(Math.sin(t)), 0.88),
      ));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.5);
    const loopMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 56, spec.r, 10, true), cableMaterial);
    loopMesh.name = `carryCasePocketCableLoop${i}`;
    cableGroup.add(loopMesh);
  }

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.010, 0.052, 12), keeperMaterial);
  barrel.rotation.z = Math.PI / 2;
  barrel.position.set(-0.075, 0.108, 0.072);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.036, 10), metalMaterial);
  tip.rotation.z = Math.PI / 2;
  tip.position.set(-0.032, 0.108, 0.072);
  cableGroup.add(barrel, tip);

  const strapGeo = new THREE.ExtrudeGeometry(createStadiumShape(0.22, 0.042, true), {
    depth: 0.012, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: 16,
  });
  strapGeo.rotateX(-Math.PI / 2);
  const strapMesh = new THREE.Mesh(strapGeo, keeperMaterial);
  strapMesh.position.set(0.01, 0.090, 0.055);
  strapMesh.rotation.y = 0.04;
  strapMesh.name = 'carryCasePocketCableKeeper';
  cableGroup.add(strapMesh);

  cableGroup.position.set(-0.46, 0, 0.94);
  cableGroup.rotation.y = 0.08;
  return cableGroup;
}

function createAirplaneAdapterMeshGroup(adapterMaterial, prongMaterial) {
  const adapterGroup = new THREE.Group();
  adapterGroup.name = 'carryCasePocketAdapter';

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
    depth: 0.040, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 2, curveSegments: 8,
  });
  bodyGeo.rotateX(-Math.PI / 2);
  const bodyMesh = new THREE.Mesh(bodyGeo, adapterMaterial);
  bodyMesh.name = 'carryCasePocketAdapterBody';
  bodyMesh.position.y = 0.088;
  adapterGroup.add(bodyMesh);

  for (let i = 0; i < 2; i += 1) {
    const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0046, 0.034, 10), prongMaterial);
    prong.name = `carryCasePocketAdapterProng${i}`;
    prong.rotation.z = Math.PI / 2;
    prong.position.set(hw + 0.015, 0.107, i === 0 ? -0.018 : 0.018);
    adapterGroup.add(prong);
  }

  adapterGroup.position.set(-0.36, 0, 0.80);
  adapterGroup.rotation.y = -0.38;
  return adapterGroup;
}

function createSoftContactAoDiscTexture() {
  if (typeof document === 'undefined') {
    const tex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
    tex.needsUpdate = true;
    return tex;
  }
  const s = 128;
  const cv = document.createElement('canvas');
  cv.width = s;
  cv.height = s;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(s * 0.5, s * 0.5, s * 0.06, s * 0.5, s * 0.5, s * 0.5);
  g.addColorStop(0.0, 'rgba(0,0,0,0.58)');
  g.addColorStop(0.45, 'rgba(0,0,0,0.34)');
  g.addColorStop(0.78, 'rgba(0,0,0,0.10)');
  g.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createEngravedSonyWordmarkTexture() {
  if (typeof document === 'undefined') {
    const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }
  const w = 256;
  const h = 96;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 58px "Times New Roman", Georgia, "Liberation Serif", serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const letters = ['S', 'O', 'N', 'Y'];
  const gap = 6;
  const widths = letters.map((ch) => ctx.measureText(ch).width);
  const totalWidth = widths.reduce((sum, val) => sum + val, 0) + gap * (letters.length - 1);
  let cursorX = (w - totalWidth) / 2;
  for (let i = 0; i < letters.length; i += 1) {
    ctx.fillText(letters[i], cursorX, h / 2 + 1);
    cursorX += widths[i] + gap;
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createZipperPullTab(trimMaterial, darkMaterial, wordmarkTexture, decorate) {
  const pullGroup = new THREE.Group();
  pullGroup.name = 'carryCaseZipperPull';

  const trackShoe = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.026, 0.060), darkMaterial);
  trackShoe.position.set(0, -0.008, 0);

  const sliderShape = new THREE.Shape();
  sliderShape.moveTo(-0.056, -0.022);
  sliderShape.quadraticCurveTo(-0.068, 0, -0.056, 0.022);
  sliderShape.quadraticCurveTo(-0.012, 0.034, 0.044, 0.022);
  sliderShape.quadraticCurveTo(0.058, 0, 0.044, -0.022);
  sliderShape.quadraticCurveTo(-0.012, -0.034, -0.056, -0.022);

  const sliderGeo = new THREE.ExtrudeGeometry(sliderShape, {
    depth: 0.020, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.0085, bevelSegments: 6, curveSegments: 20,
  });
  sliderGeo.rotateX(-Math.PI / 2);
  sliderGeo.translate(0, -0.003, 0);
  const sliderBody = new THREE.Mesh(sliderGeo, trimMaterial);
  sliderBody.name = 'carryCaseZipperSliderBody';

  const bridgeCap = new THREE.Mesh(new THREE.CapsuleGeometry(0.0088, 0.030, 8, 16), trimMaterial);
  bridgeCap.rotation.z = Math.PI / 2;
  bridgeCap.position.set(0.016, 0.0165, 0);
  bridgeCap.name = 'carryCaseZipperBridge';

  const bailMesh = new THREE.Mesh(new THREE.TorusGeometry(0.0165, 0.0054, 12, 24), trimMaterial);
  bailMesh.rotation.x = Math.PI / 2;
  bailMesh.position.set(0.050, 0.008, 0);
  bailMesh.name = 'carryCaseZipperBail';

  const pullTabPivot = new THREE.Group();
  pullTabPivot.name = 'carryCaseZipperTabPivot';
  pullTabPivot.position.set(0.062, 0.009, 0);

  const tabLength = 0.214;
  const tabWidth = 0.088;
  const tabGeo = new THREE.ExtrudeGeometry(createStadiumShape(tabLength, tabWidth, true), {
    depth: 0.013, bevelEnabled: true, bevelThickness: 0.0045, bevelSize: 0.0045, bevelSegments: 4, curveSegments: 20,
  });
  tabGeo.rotateX(-Math.PI / 2);
  tabGeo.translate(0.006 + tabLength * 0.5, -0.0065, 0);
  const pullPlate = new THREE.Mesh(tabGeo, trimMaterial);
  pullPlate.name = 'carryCaseZipperPullTab';

  const wordmarkMat = decorate(new THREE.MeshStandardMaterial({
    name: 'WH4_CaseZipperWordmark',
    map: wordmarkTexture,
    color: new THREE.Color().setRGB(0.16, 0.10, 0.03, THREE.LinearSRGBColorSpace),
    transparent: true,
    alphaTest: 0.015,
    roughness: 0.50,
    metalness: 0.36,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));

  const logoTop = new THREE.Mesh(new THREE.PlaneGeometry(0.164, 0.056), wordmarkMat);
  logoTop.rotation.set(-Math.PI / 2, 0, Math.PI);
  logoTop.position.set(0.006 + tabLength * 0.52, 0.0118, 0);

  const logoBottom = new THREE.Mesh(new THREE.PlaneGeometry(0.164, 0.056), wordmarkMat);
  logoBottom.rotation.set(Math.PI / 2, 0, Math.PI);
  logoBottom.position.set(0.006 + tabLength * 0.52, -0.0118, 0);

  pullTabPivot.add(pullPlate, logoTop, logoBottom);
  pullGroup.add(trackShoe, sliderBody, bridgeCap, bailMesh, pullTabPivot);
  return { pullGroup, pullTabPivot, wordmarkMat };
}

export function createCarryCaseModel(initialColorway = 'black', options = {}) {
  let activeColorway = resolveColorwayKey(initialColorway);
  const decorate = typeof options.decorateMaterial === 'function' ? options.decorateMaterial : (m) => m;
  const ownsResources = !options.materialSet;
  const ownGrain = ownsResources ? createCaseSurfaceTextures(options.renderer) : null;
  const mats = options.materialSet || createMaterialSet(activeColorway, ownGrain, { decorateMaterial: decorate });

  const rootGroup = new THREE.Group();
  rootGroup.name = 'wh1000xm4CarryCase';

  const zipperLogoTex = createEngravedSonyWordmarkTexture();
  const perimData = buildCasePerimeterData(CASE_DIMENSIONS.perimeterSampleCount);
  const seamY = CASE_DIMENSIONS.seamHeightY;
  const fabUv = CASE_DIMENSIONS.fabricUvPerUnit;
  const feltUv = CASE_DIMENSIONS.feltUvPerUnit;

  const lowerWallProfiles = [
    { scaleX: 0.80, scaleZ: 0.80, heightY: 0.022 },
    { scaleX: 0.885, scaleZ: 0.885, heightY: 0.044 },
    { scaleX: 0.945, scaleZ: 0.945, heightY: 0.088 },
    { scaleX: 0.985, scaleZ: 0.985, heightY: 0.155 },
    { scaleX: 1.000, scaleZ: 1.000, heightY: seamY - 0.032 },
    { scaleX: 1.003, scaleZ: 1.003, heightY: seamY - 0.016 },
    { scaleX: 0.994, scaleZ: 0.994, heightY: seamY - 0.006 },
    { scaleX: 0.978, scaleZ: 0.978, heightY: seamY - 0.002 },
    { scaleX: 0.961, scaleZ: 0.961, heightY: seamY - 0.005 },
    { scaleX: 0.948, scaleZ: 0.948, heightY: seamY - 0.012 },
  ];
  const lowerBaseCapProfiles = [
    { scaleX: 0.001, scaleZ: 0.001, heightY: 0.004 },
    { scaleX: 0.30, scaleZ: 0.30, heightY: 0.006 },
    { scaleX: 0.56, scaleZ: 0.56, heightY: 0.011 },
    { scaleX: 0.70, scaleZ: 0.70, heightY: 0.016 },
    { scaleX: 0.80, scaleZ: 0.80, heightY: 0.022 },
  ];
  const lowerShellWall = new THREE.Mesh(
    createArcLengthWallGeometry(perimData, lowerWallProfiles, fabUv, {
      aoFn: (rp) => {
        const d = seamY - rp.heightY;
        if (d >= 0.032) return 1.0;
        return THREE.MathUtils.lerp(0.78, 1.0, Math.pow(Math.max(0, Math.min(1, d / 0.032)), 0.65));
      },
    }),
    mats.caseFabricMaterial,
  );
  lowerShellWall.name = 'carryCaseLowerShellWall';
  const lowerShellCap = new THREE.Mesh(
    createPlanarUvCapGeometry(perimData, lowerBaseCapProfiles, fabUv, { aoFn: () => 1.0 }),
    mats.caseFabricMaterial,
  );
  lowerShellCap.name = 'carryCaseLowerShellBase';

  const lowerInnerWallProfiles = [
    { scaleX: 0.948, scaleZ: 0.948, heightY: seamY - 0.012 },
    { scaleX: 0.940, scaleZ: 0.940, heightY: 0.235 },
    { scaleX: 0.922, scaleZ: 0.922, heightY: 0.145 },
    { scaleX: 0.885, scaleZ: 0.885, heightY: 0.095 },
    { scaleX: 0.825, scaleZ: 0.825, heightY: 0.077 },
  ];
  const lowerInnerFloorProfiles = [
    { scaleX: 0.825, scaleZ: 0.825, heightY: 0.077 },
    { scaleX: 0.520, scaleZ: 0.520, heightY: 0.075 },
    { scaleX: 0.001, scaleZ: 0.001, heightY: 0.075 },
  ];
  const lowerInnerWall = new THREE.Mesh(
    createArcLengthWallGeometry(perimData, lowerInnerWallProfiles, feltUv, {
      aoFn: (_rp, frac) => THREE.MathUtils.lerp(0.95, 0.64, Math.pow(frac, 0.78)),
    }),
    mats.caseFeltMaterial,
  );
  lowerInnerWall.name = 'carryCaseLowerInnerWall';
  const lowerInnerFloor = new THREE.Mesh(
    createPlanarUvCapGeometry(perimData, lowerInnerFloorProfiles, feltUv, {
      aoFn: (_rp, frac) => THREE.MathUtils.lerp(0.68, 1.0, Math.pow(frac, 0.7)),
    }),
    mats.caseFeltMaterial,
  );
  lowerInnerFloor.name = 'carryCaseLowerInnerFloor';

  const lowerPipingMesh = new THREE.Mesh(createCordedPipingGeometry(perimData, seamY - 0.012, 0.985, 0.0135), mats.casePipingMaterial);
  lowerPipingMesh.name = 'carryCaseLowerPiping';
  const zipperTapeCoreMesh = new THREE.Mesh(createZipperBandRibbonGeometry(perimData, seamY, 0.990, 0.020, 0.0), mats.caseZipperTapeMaterial);
  zipperTapeCoreMesh.name = 'carryCaseZipperTapeCore';
  const lowerZipperCoilMesh = new THREE.Mesh(createZipperBandRibbonGeometry(perimData, seamY - 0.006, 0.998, 0.0115, 0.0065), mats.caseZipperTeethMaterial);
  lowerZipperCoilMesh.name = 'carryCaseLowerZipperTrack';
  const seamBaffleMesh = new THREE.Mesh(createZipperBandRibbonGeometry(perimData, seamY, 0.974, 0.022, 0.0), mats.caseZipperTapeMaterial);
  seamBaffleMesh.name = 'carryCaseSeamBaffle';

  const interiorTrayGroup = new THREE.Group();
  interiorTrayGroup.name = 'carryCaseInteriorTray';

  const yDividerMainMesh = new THREE.Mesh(
    createMoldedDividerWallGeometry([
      [0.08, -0.82], [-0.08, -0.60], [-0.14, -0.26], [-0.18, 0.14],
      [-0.20, 0.44], [-0.12, 0.72], [-0.02, 0.94], [0.08, 1.09],
    ], {
      floorY: 0.075, wallHeight: 0.165, baseHalfWidth: 0.086, topHalfWidth: 0.036,
      lengthSteps: 56, startTaper: 0.16, endTaper: 0.22, widthScaleFn: (v) => 1.06 - 0.14 * v,
    }),
    mats.caseDividerMaterial,
  );
  yDividerMainMesh.name = 'carryCaseYDivider';

  const yDividerLeftBranchMesh = new THREE.Mesh(
    createMoldedDividerWallGeometry([
      [-0.18, 0.42], [-0.40, 0.54], [-0.60, 0.63], [-0.74, 0.70], [-0.84, 0.78],
    ], {
      floorY: 0.075, wallHeight: 0.155, baseHalfWidth: 0.074, topHalfWidth: 0.032,
      lengthSteps: 36, startTaper: 0.14, endTaper: 0.24, widthScaleFn: (v) => 1.02 - 0.16 * v,
    }),
    mats.caseDividerMaterial,
  );
  yDividerLeftBranchMesh.name = 'carryCaseYDividerLeftBranch';

  const cablePocketRimMesh = new THREE.Mesh(
    createMoldedDividerWallGeometry([
      [-0.74, 0.90], [-0.62, 1.03], [-0.42, 1.09], [-0.18, 1.08], [0.00, 1.04],
    ], {
      floorY: 0.075, wallHeight: 0.088, baseHalfWidth: 0.052, topHalfWidth: 0.022,
      lengthSteps: 28, startTaper: 0.22, endTaper: 0.22,
    }),
    mats.caseDividerMaterial,
  );
  cablePocketRimMesh.name = 'carryCaseCablePocketRim';

  const pocketCableGroup = createCoiledCableMeshGroup(mats.caseCableMaterial, mats.caseAdapterMaterial, mats.caseProngMaterial);
  const pocketAdapterGroup = createAirplaneAdapterMeshGroup(mats.caseAdapterMaterial, mats.caseProngMaterial);

  const accAoTex = createSoftContactAoDiscTexture();
  const accAoMat = decorate(new THREE.MeshBasicMaterial({
    map: accAoTex,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  }));
  const cableAoDisc = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.25), accAoMat);
  cableAoDisc.rotation.set(-Math.PI / 2, 0, -0.08);
  cableAoDisc.position.set(-0.46, 0.0775, 0.94);
  cableAoDisc.name = 'carryCaseCableContactAo';
  const adapterAoDisc = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.19), accAoMat);
  adapterAoDisc.rotation.set(-Math.PI / 2, 0, 0.38);
  adapterAoDisc.position.set(-0.36, 0.0775, 0.80);
  adapterAoDisc.name = 'carryCaseAdapterContactAo';

  interiorTrayGroup.add(
    yDividerMainMesh, yDividerLeftBranchMesh, cablePocketRimMesh,
    cableAoDisc, adapterAoDisc, pocketCableGroup, pocketAdapterGroup,
  );

  const sideLoopGroup = new THREE.Group();
  sideLoopGroup.name = 'carryCaseSideRibbonLoop';
  const sideLoopStrapMesh = new THREE.Mesh(createHangingRibbonLoopGeometry(), mats.caseRibbonMaterial);
  sideLoopStrapMesh.position.set(0, seamY + 0.002, 0);
  const anchorTabGeo = new THREE.ExtrudeGeometry(createStadiumShape(0.115, 0.084, true), {
    depth: 0.024, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 10,
  });
  anchorTabGeo.rotateX(Math.PI / 2);
  const sideLoopAnchorMesh = new THREE.Mesh(anchorTabGeo, mats.caseRibbonMaterial);
  sideLoopAnchorMesh.name = 'carryCaseSideRibbonAnchorTab';
  sideLoopAnchorMesh.position.set(0.84, seamY + 0.012, -1.10);
  sideLoopAnchorMesh.rotation.y = -0.78;
  sideLoopGroup.add(sideLoopStrapMesh, sideLoopAnchorMesh);

  const hingePts = [];
  for (let i = 0; i <= 18; i += 1) {
    const pt = evaluateCasePerimeterPoint(THREE.MathUtils.lerp(Math.PI * 0.88, Math.PI * 1.12, i / 18));
    hingePts.push(new THREE.Vector3(pt.x * 0.972, seamY, pt.y * 0.972));
  }
  const spineHingeMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hingePts, false, 'centripetal', 0.5), 28, 0.014, 12, false),
    mats.casePipingMaterial,
  );
  spineHingeMesh.name = 'carryCaseRearSpineHinge';

  const {
    pullGroup: zipperPullGroup,
    pullTabPivot: zipperPullTabPivot,
    wordmarkMat: zipperPullLogoMat,
  } = createZipperPullTab(mats.caseZipperTrimMaterial, mats.caseZipperTapeMaterial, zipperLogoTex, decorate);

  const lidPivot = new THREE.Group();
  lidPivot.name = 'carryCaseLidPivot';
  lidPivot.position.set(0, seamY, CASE_DIMENSIONS.rearSpineZ + 0.06);
  const lidLocalOffsetGroup = new THREE.Group();
  lidLocalOffsetGroup.position.set(0, -seamY, -(CASE_DIMENSIONS.rearSpineZ + 0.06));
  lidPivot.add(lidLocalOffsetGroup);

  const upperWallProfiles = [
    { scaleX: 0.948, scaleZ: 0.948, heightY: seamY + 0.012 },
    { scaleX: 0.961, scaleZ: 0.961, heightY: seamY + 0.005 },
    { scaleX: 0.978, scaleZ: 0.978, heightY: seamY + 0.002 },
    { scaleX: 0.994, scaleZ: 0.994, heightY: seamY + 0.006 },
    { scaleX: 1.005, scaleZ: 1.005, heightY: seamY + 0.018 },
    { scaleX: 1.005, scaleZ: 1.005, heightY: seamY + 0.072 },
    { scaleX: 0.998, scaleZ: 0.998, heightY: 0.562 },
    { scaleX: 0.968, scaleZ: 0.968, heightY: 0.634 },
  ];
  const upperTopCapProfiles = [
    { scaleX: 0.968, scaleZ: 0.968, heightY: 0.634 },
    { scaleX: 0.910, scaleZ: 0.910, heightY: 0.672 },
    { scaleX: 0.800, scaleZ: 0.800, heightY: 0.690 },
    { scaleX: 0.580, scaleZ: 0.580, heightY: 0.697 },
    { scaleX: 0.300, scaleZ: 0.300, heightY: 0.700 },
    { scaleX: 0.001, scaleZ: 0.001, heightY: 0.700 },
  ];
  const upperShellWall = new THREE.Mesh(
    createArcLengthWallGeometry(perimData, upperWallProfiles, fabUv, {
      aoFn: (rp) => {
        const d = rp.heightY - seamY;
        if (d >= 0.032) return 1.0;
        return THREE.MathUtils.lerp(0.78, 1.0, Math.pow(Math.max(0, Math.min(1, d / 0.032)), 0.65));
      },
    }),
    mats.caseFabricMaterial,
  );
  upperShellWall.name = 'carryCaseUpperShellWall';
  const upperShellCap = new THREE.Mesh(
    createPlanarUvCapGeometry(perimData, upperTopCapProfiles, fabUv, { aoFn: () => 1.0 }),
    mats.caseFabricMaterial,
  );
  upperShellCap.name = 'carryCaseUpperShellCrown';

  const upperPipingMesh = new THREE.Mesh(createCordedPipingGeometry(perimData, seamY + 0.012, 0.985, 0.0135), mats.casePipingMaterial);
  upperPipingMesh.name = 'carryCaseUpperPiping';
  const upperZipperCoilMesh = new THREE.Mesh(createZipperBandRibbonGeometry(perimData, seamY + 0.006, 0.998, 0.0115, 0.0065), mats.caseZipperTeethMaterial);
  upperZipperCoilMesh.name = 'carryCaseUpperZipperTrack';

  const lidInnerWallProfiles = [
    { scaleX: 0.948, scaleZ: 0.948, heightY: seamY + 0.012 },
    { scaleX: 0.944, scaleZ: 0.944, heightY: 0.550 },
    { scaleX: 0.916, scaleZ: 0.916, heightY: 0.620 },
    { scaleX: 0.840, scaleZ: 0.840, heightY: 0.654 },
  ];
  const lidInnerCapProfiles = [
    { scaleX: 0.840, scaleZ: 0.840, heightY: 0.654 },
    { scaleX: 0.620, scaleZ: 0.620, heightY: 0.666 },
    { scaleX: 0.320, scaleZ: 0.320, heightY: 0.670 },
    { scaleX: 0.001, scaleZ: 0.001, heightY: 0.670 },
  ];
  const lidInnerWall = new THREE.Mesh(
    createArcLengthWallGeometry(perimData, lidInnerWallProfiles, feltUv, {
      reverseNormals: true,
      aoFn: (_rp, frac) => THREE.MathUtils.lerp(0.95, 0.70, Math.pow(frac, 0.78)),
    }),
    mats.caseFeltMaterial,
  );
  lidInnerWall.name = 'carryCaseLidFeltWall';
  const lidInnerCap = new THREE.Mesh(
    createPlanarUvCapGeometry(perimData, lidInnerCapProfiles, feltUv, {
      reverseNormals: true,
      aoFn: (_rp, frac) => THREE.MathUtils.lerp(0.72, 1.0, Math.pow(frac, 0.6)),
    }),
    mats.caseFeltMaterial,
  );
  lidInnerCap.name = 'carryCaseLidFeltLiner';

  lidLocalOffsetGroup.add(upperShellWall, upperShellCap, upperPipingMesh, upperZipperCoilMesh, lidInnerWall, lidInnerCap);
  rootGroup.add(
    lowerShellWall, lowerShellCap, lowerInnerWall, lowerInnerFloor,
    lowerPipingMesh, zipperTapeCoreMesh, lowerZipperCoilMesh, seamBaffleMesh,
    interiorTrayGroup, sideLoopGroup, spineHingeMesh, zipperPullGroup, lidPivot,
  );

  let currentOpenAmount = -1;
  function setOpenAmount(openRatio) {
    const clamped = clampUnitRange(openRatio);
    if (Math.abs(clamped - currentOpenAmount) < 1e-6) return;
    currentOpenAmount = clamped;
    lidPivot.rotation.x = -clamped * CASE_DIMENSIONS.maxLidOpenRadians;

    const showClosedSeamLayers = clamped < 0.08;
    seamBaffleMesh.visible = showClosedSeamLayers;
    zipperTapeCoreMesh.visible = showClosedSeamLayers;

    const rawTravel = clampUnitRange(clamped / 0.8);
    const travelT = rawTravel * rawTravel * (3 - 2 * rawTravel);
    const theta = THREE.MathUtils.lerp(Math.PI * 0.30, -Math.PI * 0.91, travelT);
    const pt = evaluateCasePerimeterPoint(theta);
    const openPoseT = clampUnitRange((clamped - 0.45) / 0.35);
    const openPoseSmooth = openPoseT * openPoseT * (3 - 2 * openPoseT);

    const radialScale = THREE.MathUtils.lerp(1.004, 0.990, openPoseSmooth);
    zipperPullGroup.position.set(pt.x * radialScale, seamY + THREE.MathUtils.lerp(0.0, 0.011, openPoseSmooth), pt.y * radialScale);
    zipperPullGroup.rotation.set(0, THREE.MathUtils.lerp(-Math.PI * 0.62, -Math.PI + 0.19, travelT), THREE.MathUtils.lerp(-0.08, 0.0, openPoseSmooth));
    zipperPullTabPivot.rotation.set(0, 0, THREE.MathUtils.lerp(-0.28, -0.06, openPoseSmooth));
  }

  function syncZipperLogoFinish(key) {
    const f = FINISHES[resolveColorwayKey(key)];
    const rgb = f.caseZipperLogoLin;
    zipperPullLogoMat.color.setRGB(rgb[0], rgb[1], rgb[2], THREE.LinearSRGBColorSpace);
  }

  function setColorTarget(colorwayName) {
    const key = resolveColorwayKey(colorwayName);
    activeColorway = key;
    if (ownsResources) applyFinish(mats, key);
    syncZipperLogoFinish(key);
  }

  function applyLinearColors(f) {
    if (!f) return;
    if (f.zipperTrim) {
      mats.caseZipperTrimMaterial.color.setRGB(f.zipperTrim[0], f.zipperTrim[1], f.zipperTrim[2]);
      zipperPullLogoMat.color.setRGB(f.zipperTrim[0] * 0.25, f.zipperTrim[1] * 0.25, f.zipperTrim[2] * 0.25);
    }
    if (f.zipperTape) mats.caseZipperTapeMaterial.color.setRGB(f.zipperTape[0], f.zipperTape[1], f.zipperTape[2]);
    if (f.zipperTeeth) mats.caseZipperTeethMaterial.color.setRGB(f.zipperTeeth[0], f.zipperTeeth[1], f.zipperTeeth[2]);
    if (f.caseCable) mats.caseCableMaterial.color.setRGB(f.caseCable[0], f.caseCable[1], f.caseCable[2]);
    if (f.caseAdapter) mats.caseAdapterMaterial.color.setRGB(f.caseAdapter[0], f.caseAdapter[1], f.caseAdapter[2]);
  }

  let currentOpacity = 1;
  function setOpacity(alpha) {
    const clamped = clampUnitRange(alpha);
    if (Math.abs(clamped - currentOpacity) < 1e-4) return;
    currentOpacity = clamped;
    const isSolid = clamped >= 0.999;
    const nextTrans = !isSolid;
    for (const mat of mats.caseMaterials) {
      if (mat.transparent !== nextTrans) {
        mat.transparent = nextTrans;
        mat.needsUpdate = true;
      }
      mat.depthWrite = isSolid;
      mat.opacity = clamped;
    }
    zipperPullLogoMat.depthWrite = false;
    zipperPullLogoMat.opacity = clamped;
    accAoMat.opacity = 0.56 * clamped;
  }

  function getSeatedHeadphonePose() {
    return {
      position: new THREE.Vector3(-0.820, 0.445, 0.280),
      rotation: new THREE.Euler(-Math.PI / 2, 0, -1.48, 'XYZ'),
    };
  }

  function dispose() {
    disposeObjectGeometries(rootGroup);
    zipperPullLogoMat.dispose();
    accAoMat.dispose();
    accAoTex.dispose();
    zipperLogoTex.dispose();
    if (ownsResources) {
      mats.dispose();
      ownGrain?.dispose();
    }
  }

  syncZipperLogoFinish(activeColorway);
  setOpenAmount(0);

  return {
    rootGroup,
    group: rootGroup,
    lidPivot,
    setOpenAmount,
    setLidAngle: (rad) => setOpenAmount(clampUnitRange(Math.abs(rad) / CASE_DIMENSIONS.maxLidOpenRadians)),
    setColorTarget,
    applyFinish: setColorTarget,
    applyLinearColors,
    setOpacity,
    getSeatedHeadphonePose,
    dispose,
  };
}
