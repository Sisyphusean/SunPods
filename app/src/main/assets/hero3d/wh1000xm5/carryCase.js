import * as THREE from '../lib/three.module.min.js';
import {
  CASE_COLORWAY_PRESETS,
  applyFinish,
  createMaterialSet,
  resolveColorwayKey,
} from './materials.js';

export { CASE_COLORWAY_PRESETS };

const CASE_DIMS = {
  rearSpineZ: -1.16,
  frontApexZ: 1.14,
  rearHalfWidthX: 1.24,
  frontHalfWidthX: 0.93,
  seamHeightY: 0.365,
  closedHeightY: 0.705,
  maxLidOpenRadians: THREE.MathUtils.degToRad(110),
  fabricUvScale: 1.95,
  feltUvScale: 1.65,
};

function clamp01(v) {
  return Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
}

function evalSuperellipsePt(sinA, cosA, rx, rz, p = 2 / 2.35) {
  return {
    x: Math.sign(sinA) * Math.pow(Math.abs(sinA), p) * rx,
    z: Math.sign(cosA) * Math.pow(Math.abs(cosA), p) * rz,
  };
}

function evalCasePerimeter(t, target = new THREE.Vector2()) {
  const a = t * Math.PI * 2;
  const sinA = Math.sin(a);
  const cosA = Math.cos(a);
  const rearBlend = clamp01((-cosA + 1) * 0.5);
  const halfW = THREE.MathUtils.lerp(
    CASE_DIMS.frontHalfWidthX,
    CASE_DIMS.rearHalfWidthX,
    Math.pow(rearBlend, 0.74),
  );
  const zRad = cosA >= 0 ? CASE_DIMS.frontApexZ : Math.abs(CASE_DIMS.rearSpineZ);
  const ptX = evalSuperellipsePt(sinA, cosA, halfW, zRad, 2 / 2.32).x;
  const zPow = cosA >= 0 ? 2 / 2.12 : 2 / 2.68;
  const ptZ = Math.sign(cosA) * Math.pow(Math.abs(cosA), zPow) * zRad;
  return target.set(ptX, ptZ);
}

function samplePerimeter(segments = 128) {
  const pts = [];
  for (let i = 0; i < segments; i += 1) {
    pts.push(evalCasePerimeter(i / segments));
  }
  return { pts };
}

function weldPerimeterSeamNormals(geo, ringCount, segCount) {
  const n = geo.attributes.normal;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const avg = new THREE.Vector3();
  const stride = segCount + 1;
  for (let r = 0; r <= ringCount; r += 1) {
    const i0 = r * stride;
    const i1 = i0 + segCount;
    a.fromBufferAttribute(n, i0);
    b.fromBufferAttribute(n, i1);
    avg.addVectors(a, b);
    if (avg.lengthSq() > 1e-10) {
      avg.normalize();
      n.setXYZ(i0, avg.x, avg.y, avg.z);
      n.setXYZ(i1, avg.x, avg.y, avg.z);
    }
  }
  n.needsUpdate = true;
}

function buildShellGeometry(perim, profiles, uvScale, flipWinding = false, expandSign = 1) {
  const { pts } = perim;
  const segCount = pts.length;
  const ringCount = profiles.length - 1;
  const stride = segCount + 1;

  const expand = new Float32Array(profiles.length);
  if (expandSign > 0) {
    for (let i = 1; i < profiles.length; i += 1) {
      const a = profiles[i - 1];
      const b = profiles[i];
      const dy = Math.abs(b.y - a.y);
      const dr = Math.abs(b.scale - a.scale) * 1.10;
      expand[i] = expand[i - 1] + Math.max(0, Math.hypot(dr, dy) - dr);
    }
  } else {
    for (let i = profiles.length - 2; i >= 0; i -= 1) {
      const a = profiles[i + 1];
      const b = profiles[i];
      const dy = Math.abs(b.y - a.y);
      const dr = Math.abs(b.scale - a.scale) * 1.10;
      expand[i] = expand[i + 1] + Math.max(0, Math.hypot(dr, dy) - dr);
    }
  }

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let r = 0; r <= ringCount; r += 1) {
    const pr = profiles[r];
    const ext = expand[r];
    for (let s = 0; s <= segCount; s += 1) {
      const p = pts[s % segCount];
      const x = p.x * pr.scale;
      const z = p.y * pr.scale;
      positions.push(x, pr.y, z);

      const rad = Math.hypot(x, z);
      if (rad > 1e-5) {
        const ux = x + (x / rad) * ext;
        const uz = z + (z / rad) * ext;
        uvs.push(ux * uvScale + 0.5, uz * uvScale + 0.5);
      } else {
        uvs.push(0.5, 0.5);
      }
    }
  }

  for (let r = 0; r < ringCount; r += 1) {
    for (let s = 0; s < segCount; s += 1) {
      const a = r * stride + s;
      const b = (r + 1) * stride + s;
      const c = (r + 1) * stride + s + 1;
      const d = r * stride + s + 1;
      if (flipWinding) {
        indices.push(a, b, d, b, c, d);
      } else {
        indices.push(a, d, b, b, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  weldPerimeterSeamNormals(geo, ringCount, segCount);
  return geo;
}

function createPerimeterTube(pts, heightY, scale, radius, radialSegs = 12) {
  const curvePts = pts.map((p) => new THREE.Vector3(p.x * scale, heightY, p.y * scale));
  const curve = new THREE.CatmullRomCurve3(curvePts, true);
  return new THREE.TubeGeometry(curve, 144, radius, radialSegs, true);
}

function applyPlanarUv(geo, uvScale) {
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ax = nrm ? Math.abs(nrm.getX(i)) : 0;
    const ay = nrm ? Math.abs(nrm.getY(i)) : 1;
    const az = nrm ? Math.abs(nrm.getZ(i)) : 0;
    if (ay >= ax && ay >= az) {
      uv[i * 2] = x * uvScale + 0.5;
      uv[i * 2 + 1] = z * uvScale + 0.5;
    } else if (ax >= az) {
      uv[i * 2] = z * uvScale + 0.5;
      uv[i * 2 + 1] = y * uvScale + 0.5;
    } else {
      uv[i * 2] = x * uvScale + 0.5;
      uv[i * 2 + 1] = y * uvScale + 0.5;
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

function setVertexAo(geo, aoFn) {
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    const v = clamp01(aoFn(pos.getX(i), pos.getY(i), pos.getZ(i)));
    colors[i * 3] = v;
    colors[i * 3 + 1] = v;
    colors[i * 3 + 2] = v;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

function createMoldedInteriorTrayGeo(pts, inset = 0.946) {
  const shape = new THREE.Shape();
  pts.forEach((p, i) => {
    const x = p.x * inset;
    const y = -p.y * inset;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.026,
    bevelSegments: 4,
    curveSegments: 24,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  applyPlanarUv(geo, CASE_DIMS.feltUvScale);
  return geo;
}

function createCableCompartmentFlapGeo() {
  const s = new THREE.Shape();
  s.moveTo(-0.52, -0.02);
  s.lineTo(0.52, -0.02);
  s.bezierCurveTo(0.56, 0.38, 0.34, 0.68, 0.0, 0.70);
  s.bezierCurveTo(-0.34, 0.68, -0.56, 0.38, -0.52, -0.02);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.165,
    bevelEnabled: true,
    bevelThickness: 0.042,
    bevelSize: 0.036,
    bevelSegments: 6,
    curveSegments: 28,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0.165, 0);
  geo.computeVertexNormals();
  applyPlanarUv(geo, CASE_DIMS.feltUvScale);
  return geo;
}

function createEarcupCradleRingGeo() {
  const shape = new THREE.Shape();
  shape.absellipse(0, 0, 0.185, 0.28, 0, Math.PI * 2, false, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.125,
    bevelEnabled: true,
    bevelThickness: 0.068,
    bevelSize: 0.056,
    bevelSegments: 6,
    curveSegments: 32,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  applyPlanarUv(geo, CASE_DIMS.feltUvScale);
  return geo;
}

function createLidPadInsertGeo() {
  const s = new THREE.Shape();
  s.moveTo(-0.42, -0.30);
  s.quadraticCurveTo(0, -0.34, 0.42, -0.30);
  s.lineTo(0.29, 0.34);
  s.quadraticCurveTo(0, 0.40, -0.29, 0.34);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.032,
    bevelSegments: 5,
    curveSegments: 24,
  });
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  applyPlanarUv(geo, CASE_DIMS.feltUvScale);
  return geo;
}

function createRearSpineHingeGeo() {
  const wSegs = 24;
  const arcSegs = 18;
  const width = 1.08;
  const r = 0.056;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= arcSegs; i += 1) {
    const v = i / arcSegs;
    const ang = THREE.MathUtils.lerp(-Math.PI * 0.42, Math.PI * 0.42, v);
    const y = Math.sin(ang) * r * 0.85;
    const z = -Math.cos(ang) * r;
    for (let j = 0; j <= wSegs; j += 1) {
      const u = j / wSegs;
      const x = (u - 0.5) * width;
      const edgeFade = Math.pow(Math.abs(u - 0.5) * 2, 2.2);
      const zCurve = z + edgeFade * 0.032;
      positions.push(x, y, zCurve);
      uvs.push(u * 2.1, v * 0.35);
    }
  }
  const stride = wSegs + 1;
  for (let i = 0; i < arcSegs; i += 1) {
    for (let j = 0; j < wSegs; j += 1) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      indices.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createWovenHangingLoopGroup(fabricMat, pipingMat) {
  const g = new THREE.Group();
  g.name = 'carryCaseHangingLoop';

  const loopPts = [
    new THREE.Vector3(-0.044, 0.0, -0.02),
    new THREE.Vector3(-0.048, 0.002, 0.11),
    new THREE.Vector3(-0.042, -0.014, 0.25),
    new THREE.Vector3(-0.026, -0.046, 0.345),
    new THREE.Vector3(0.0, -0.062, 0.375),
    new THREE.Vector3(0.026, -0.046, 0.345),
    new THREE.Vector3(0.042, -0.014, 0.25),
    new THREE.Vector3(0.048, 0.002, 0.11),
    new THREE.Vector3(0.044, 0.0, -0.02),
  ];
  const curve = new THREE.CatmullRomCurve3(loopPts, false, 'catmullrom', 0.5);

  const steps = 40;
  const across = 4;
  const ribbonHalfH = 0.036;
  const halfThick = 0.0065;
  const positions = [];
  const uvs = [];
  const indices = [];
  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const out = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  const ringCount = (across + 1) * 2;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    curve.getPointAt(t, pt);
    curve.getTangentAt(t, tan).normalize();
    out.crossVectors(up, tan).normalize();
    const h = ribbonHalfH * (0.94 + 0.06 * Math.sin(t * Math.PI));

    for (let j = 0; j <= across; j += 1) {
      const f = j / across;
      const off = (f - 0.5) * 2 * h;
      const bow = halfThick + (1 - (f - 0.5) * (f - 0.5) * 4) * 0.003;
      positions.push(pt.x + out.x * bow, pt.y + off, pt.z + out.z * bow);
      uvs.push(t * 2.4, f * 0.35);
    }
    for (let j = across; j >= 0; j -= 1) {
      const f = j / across;
      const off = (f - 0.5) * 2 * h;
      const bow = -halfThick - (1 - (f - 0.5) * (f - 0.5) * 4) * 0.003;
      positions.push(pt.x + out.x * bow, pt.y + off, pt.z + out.z * bow);
      uvs.push(t * 2.4, 0.35 + f * 0.35);
    }
  }
  for (let i = 0; i < steps; i += 1) {
    const r0 = i * ringCount;
    const r1 = (i + 1) * ringCount;
    for (let k = 0; k < ringCount; k += 1) {
      const kn = (k + 1) % ringCount;
      const a = r0 + k;
      const b = r1 + k;
      const c = r1 + kn;
      const d = r0 + kn;
      indices.push(a, d, b, b, d, c);
    }
  }
  const strapGeo = new THREE.BufferGeometry();
  strapGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  strapGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  strapGeo.setIndex(indices);
  strapGeo.computeVertexNormals();

  const strapMesh = new THREE.Mesh(strapGeo, fabricMat);
  strapMesh.name = 'carryCaseHangingStrapRibbon';

  const collarGeo = new THREE.BoxGeometry(0.118, 0.030, 0.032);
  const collarMesh = new THREE.Mesh(collarGeo, pipingMat);
  collarMesh.position.set(0, 0.0, 0.004);
  collarMesh.name = 'carryCaseHangingStrapCollar';

  g.add(strapMesh, collarMesh);
  return g;
}

function createZipperPullAssembly(sliderMat, tabMat, eyeletMat) {
  const grp = new THREE.Group();
  grp.name = 'carryCaseZipperPull';

  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-0.028, -0.017);
  bodyShape.lineTo(0.028, -0.017);
  bodyShape.quadraticCurveTo(0.038, -0.017, 0.038, -0.005);
  bodyShape.lineTo(0.030, 0.015);
  bodyShape.quadraticCurveTo(0.024, 0.021, 0.0, 0.021);
  bodyShape.quadraticCurveTo(-0.024, 0.021, -0.030, 0.015);
  bodyShape.lineTo(-0.038, -0.005);
  bodyShape.quadraticCurveTo(-0.038, -0.017, -0.028, -0.017);
  bodyShape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.0055,
    bevelSize: 0.0045,
    bevelSegments: 5,
    curveSegments: 20,
  });
  bodyGeo.center();
  bodyGeo.rotateY(Math.PI / 2);
  bodyGeo.computeVertexNormals();
  const sliderBody = new THREE.Mesh(bodyGeo, sliderMat);
  sliderBody.position.set(-0.005, 0, 0);
  sliderBody.name = 'carryCaseZipperSlider';

  const bailGeo = new THREE.TorusGeometry(0.012, 0.0036, 12, 24, Math.PI * 1.45);
  bailGeo.rotateY(Math.PI / 2);
  bailGeo.rotateX(Math.PI * 0.5);
  const bailMesh = new THREE.Mesh(bailGeo, sliderMat);
  bailMesh.position.set(-0.024, -0.002, 0.0);
  bailMesh.name = 'carryCaseZipperBail';

  const tabShape = new THREE.Shape();
  tabShape.moveTo(0.0, -0.014);
  tabShape.lineTo(0.112, -0.021);
  tabShape.absarc(0.112, 0, 0.021, -Math.PI / 2, Math.PI / 2, false);
  tabShape.lineTo(0.0, 0.014);
  tabShape.absarc(0.0, 0, 0.014, Math.PI / 2, (Math.PI * 3) / 2, false);

  const eyeHole = new THREE.Path();
  eyeHole.absellipse(0.013, 0, 0.007, 0.0065, 0, Math.PI * 2, true, 0);
  tabShape.holes.push(eyeHole);

  const tabGeo = new THREE.ExtrudeGeometry(tabShape, {
    depth: 0.007,
    bevelEnabled: true,
    bevelThickness: 0.0032,
    bevelSize: 0.0032,
    bevelSegments: 5,
    curveSegments: 24,
  });
  tabGeo.rotateY(-Math.PI / 2);
  tabGeo.computeVertexNormals();
  const pullTab = new THREE.Mesh(tabGeo, tabMat);
  pullTab.position.set(-0.044, -0.018, 0.022);
  pullTab.rotation.set(0.32, -0.18, 0.22);
  pullTab.name = 'carryCaseZipperPullTab';

  const eyeRingGeo = new THREE.TorusGeometry(0.0070, 0.0014, 10, 20);
  eyeRingGeo.rotateY(Math.PI / 2);
  const eyeRing = new THREE.Mesh(eyeRingGeo, eyeletMat);
  eyeRing.position.set(-0.0035, 0, 0.013);
  eyeRing.name = 'carryCaseZipperEyeletAo';
  pullTab.add(eyeRing);

  grp.add(sliderBody, bailMesh, pullTab);
  return grp;
}

export function createCarryCaseModel(initialColorway = 'black', options = {}) {
  let activeKey = resolveColorwayKey(initialColorway);
  const ownsMaterials = !options.materials;
  const matSet = options.materials || createMaterialSet(activeKey, null, options);

  const fabricMat = matSet.caseFabricMaterial;
  const strapMat = matSet.caseStrapMaterial || fabricMat;
  const pipingMat = matSet.casePipingMaterial;
  const feltMat = matSet.caseFeltMaterial;
  const tapeMat = matSet.zipperTapeMaterial;
  const teethMat = matSet.zipperTeethMaterial;
  const sliderMat = matSet.sliderMetalMaterial;
  const tabMat = matSet.pullTabMaterial;
  const eyeletAoMat = matSet.eyeletAoMaterial;
  const caseMats = matSet.caseMaterials;

  const rootGroup = new THREE.Group();
  rootGroup.name = 'sonyWh1000Xm5CarryCase';

  const perim = samplePerimeter(120);
  const { pts } = perim;

  const lowerProfiles = [
    { scale: 0.001, y: 0.0 },
    { scale: 0.30, y: 0.0 },
    { scale: 0.58, y: 0.0 },
    { scale: 0.80, y: 0.0 },
    { scale: 0.87, y: 0.004 },
    { scale: 0.925, y: 0.020 },
    { scale: 0.968, y: 0.052 },
    { scale: 0.992, y: 0.098 },
    { scale: 1.000, y: 0.155 },
    { scale: 0.986, y: 0.215 },
    { scale: 0.980, y: 0.238 },
    { scale: 0.988, y: 0.264 },
    { scale: 1.000, y: 0.315 },
    { scale: 1.000, y: CASE_DIMS.seamHeightY - 0.012 },
    { scale: 0.984, y: CASE_DIMS.seamHeightY + 0.004 },
    { scale: 0.958, y: CASE_DIMS.seamHeightY - 0.004 },
  ];
  const lowerShellGeo = buildShellGeometry(perim, lowerProfiles, CASE_DIMS.fabricUvScale, false, 1);
  setVertexAo(lowerShellGeo, (_x, y) => {
    const seamT = clamp01((CASE_DIMS.seamHeightY - y) / 0.095);
    const seamAo = 0.78 + 0.22 * (seamT * seamT * (3 - 2 * seamT));
    const floorAo = 0.88 + 0.12 * clamp01(y / 0.075);
    const creaseAo = 1.0 - 0.07 * Math.exp(-Math.pow((y - 0.238) / 0.028, 2));
    return seamAo * floorAo * creaseAo;
  });
  const lowerShell = new THREE.Mesh(lowerShellGeo, fabricMat);
  lowerShell.name = 'carryCaseLowerShell';

  const lowerInnerProfiles = [
    { scale: 0.958, y: CASE_DIMS.seamHeightY - 0.004 },
    { scale: 0.950, y: 0.26 },
    { scale: 0.942, y: 0.14 },
    { scale: 0.920, y: 0.068 },
    { scale: 0.85, y: 0.044 },
  ];
  const lowerInnerGeo = buildShellGeometry(perim, lowerInnerProfiles, CASE_DIMS.feltUvScale, false, -1);
  setVertexAo(lowerInnerGeo, (_x, y) => {
    const rimAo = 0.88 + 0.12 * clamp01((CASE_DIMS.seamHeightY - y) / 0.08);
    const baseAo = 0.78 + 0.22 * clamp01((y - 0.044) / 0.12);
    return rimAo * baseAo;
  });
  const lowerInnerWall = new THREE.Mesh(lowerInnerGeo, feltMat);
  lowerInnerWall.name = 'carryCaseLowerInnerWall';

  const lowerPiping = new THREE.Mesh(
    createPerimeterTube(pts, CASE_DIMS.seamHeightY - 0.022, 1.003, 0.016, 12),
    pipingMat,
  );
  lowerPiping.name = 'carryCaseLowerPiping';

  const lowerTape = new THREE.Mesh(
    createPerimeterTube(pts, CASE_DIMS.seamHeightY - 0.010, 1.002, 0.011, 10),
    tapeMat,
  );
  lowerTape.name = 'carryCaseLowerZipperTape';

  const teethMesh = new THREE.Mesh(
    createPerimeterTube(pts, CASE_DIMS.seamHeightY, 1.007, 0.0145, 14),
    teethMat,
  );
  teethMesh.name = 'carryCaseZipperTeeth';

  const trayGroup = new THREE.Group();
  trayGroup.name = 'carryCaseInteriorTray';

  const trayFloorGeo = createMoldedInteriorTrayGeo(pts);
  setVertexAo(trayFloorGeo, (x, _y, z) => {
    const dL = Math.hypot((x + 0.56) / 0.29, (z + 0.34) / 0.38);
    const dR = Math.hypot((x - 0.56) / 0.29, (z + 0.34) / 0.38);
    const islandAo = 1.0 - 0.24 * Math.max(Math.exp(-Math.pow((dL - 1.0) / 0.22, 2)), Math.exp(-Math.pow((dR - 1.0) / 0.22, 2)));
    const dArch = Math.hypot(x / 0.56, (z - 0.35) / 0.44);
    const archAo = 1.0 - 0.20 * Math.exp(-Math.pow((dArch - 1.0) / 0.20, 2));
    const edgeR = Math.hypot(x / 1.05, z / 1.06);
    const rimAo = 1.0 - 0.22 * clamp01((edgeR - 0.72) / 0.28);
    return Math.min(islandAo, archAo) * rimAo;
  });
  const trayFloor = new THREE.Mesh(trayFloorGeo, feltMat);
  trayFloor.position.y = 0.026;
  trayFloor.scale.set(1, 0.72, 1);
  trayFloor.name = 'carryCaseFeltTray';

  const cradleGeo = createEarcupCradleRingGeo();
  setVertexAo(cradleGeo, (_x, y) => {
    const t = clamp01((y + 0.068) / 0.13);
    return 0.76 + 0.24 * (t * t * (3 - 2 * t));
  });
  const leftCradle = new THREE.Mesh(cradleGeo, feltMat);
  leftCradle.position.set(-0.56, 0.068, -0.34);
  leftCradle.rotation.y = 0.12;
  leftCradle.name = 'carryCaseLeftEarcupWell';

  const rightCradle = new THREE.Mesh(cradleGeo, feltMat);
  rightCradle.position.set(0.56, 0.068, -0.34);
  rightCradle.rotation.y = -0.12;
  rightCradle.name = 'carryCaseRightEarcupWell';

  const cableFlapGeo = createCableCompartmentFlapGeo();
  setVertexAo(cableFlapGeo, (_x, y) => {
    const t = clamp01((y + 0.042) / 0.115);
    return 0.76 + 0.24 * (t * t * (3 - 2 * t));
  });
  const cableFlap = new THREE.Mesh(cableFlapGeo, feltMat);
  cableFlap.position.set(0, 0.068, 0.11);
  cableFlap.name = 'carryCaseCableCompartmentLid';

  trayGroup.add(trayFloor, leftCradle, rightCradle, cableFlap);

  const spineHingeGeo = createRearSpineHingeGeo();
  setVertexAo(spineHingeGeo, (_x, y) => 0.84 + 0.16 * clamp01(Math.abs(y) / 0.045));
  const spineHinge = new THREE.Mesh(spineHingeGeo, fabricMat);
  spineHinge.position.set(0, CASE_DIMS.seamHeightY, CASE_DIMS.rearSpineZ + 0.025);
  spineHinge.name = 'carryCaseRearSpineHinge';

  const hangingLoop = createWovenHangingLoopGroup(strapMat, pipingMat);
  hangingLoop.position.set(0, CASE_DIMS.seamHeightY + 0.004, CASE_DIMS.frontApexZ - 0.006);

  const lidPivot = new THREE.Group();
  lidPivot.name = 'carryCaseLidPivot';
  lidPivot.position.set(0, CASE_DIMS.seamHeightY, CASE_DIMS.rearSpineZ + 0.025);

  const lidOffset = new THREE.Group();
  lidOffset.position.set(0, -CASE_DIMS.seamHeightY, -(CASE_DIMS.rearSpineZ + 0.025));
  lidPivot.add(lidOffset);

  const upperProfiles = [
    { scale: 0.958, y: CASE_DIMS.seamHeightY + 0.004 },
    { scale: 0.984, y: CASE_DIMS.seamHeightY - 0.004 },
    { scale: 1.000, y: CASE_DIMS.seamHeightY + 0.012 },
    { scale: 1.000, y: 0.43 },
    { scale: 0.986, y: 0.505 },
    { scale: 0.948, y: 0.585 },
    { scale: 0.870, y: 0.642 },
    { scale: 0.740, y: 0.678 },
    { scale: 0.560, y: 0.695 },
    { scale: 0.340, y: 0.702 },
    { scale: 0.140, y: 0.704 },
    { scale: 0.001, y: CASE_DIMS.closedHeightY },
  ];
  const upperShellGeo = buildShellGeometry(perim, upperProfiles, CASE_DIMS.fabricUvScale, false, -1);
  setVertexAo(upperShellGeo, (_x, y) => {
    const seamT = clamp01((y - CASE_DIMS.seamHeightY) / 0.095);
    return 0.78 + 0.22 * (seamT * seamT * (3 - 2 * seamT));
  });
  const upperShell = new THREE.Mesh(upperShellGeo, fabricMat);
  upperShell.name = 'carryCaseUpperShell';

  const upperPiping = new THREE.Mesh(
    createPerimeterTube(pts, CASE_DIMS.seamHeightY + 0.022, 1.003, 0.016, 12),
    pipingMat,
  );
  upperPiping.name = 'carryCaseUpperPiping';

  const upperTape = new THREE.Mesh(
    createPerimeterTube(pts, CASE_DIMS.seamHeightY + 0.010, 1.002, 0.011, 10),
    tapeMat,
  );
  upperTape.name = 'carryCaseUpperZipperTape';

  const lidLinerProfiles = [
    { scale: 0.958, y: CASE_DIMS.seamHeightY + 0.004 },
    { scale: 0.944, y: 0.48 },
    { scale: 0.900, y: 0.57 },
    { scale: 0.800, y: 0.625 },
    { scale: 0.620, y: 0.654 },
    { scale: 0.360, y: 0.664 },
    { scale: 0.140, y: 0.667 },
    { scale: 0.001, y: 0.668 },
  ];
  const lidLinerGeo = buildShellGeometry(perim, lidLinerProfiles, CASE_DIMS.feltUvScale, true, -1);
  setVertexAo(lidLinerGeo, (x, y, z) => {
    const rimAo = 0.84 + 0.16 * clamp01((y - CASE_DIMS.seamHeightY) / 0.10);
    const padDist = Math.hypot(x / 0.44, (z + 0.22) / 0.38);
    const padAo = 1.0 - 0.16 * Math.exp(-Math.pow((padDist - 1.0) / 0.22, 2));
    return rimAo * padAo;
  });
  const lidLiner = new THREE.Mesh(lidLinerGeo, feltMat);
  lidLiner.name = 'carryCaseLidFeltLiner';

  const lidPadGeo = createLidPadInsertGeo();
  setVertexAo(lidPadGeo, (x, y, z) => {
    const perimDist = Math.max(Math.abs(x) / 0.40, Math.abs(z) / 0.34);
    const edgeAo = 1.0 - 0.22 * clamp01((perimDist - 0.76) / 0.26);
    const skirtT = clamp01((y + 0.018) / 0.036);
    return edgeAo * (1.0 - 0.16 * skirtT);
  });
  const lidPad = new THREE.Mesh(lidPadGeo, feltMat);
  lidPad.position.set(0, 0.642, -0.22);
  lidPad.name = 'carryCaseLidPadInsert';

  lidOffset.add(upperShell, upperPiping, upperTape, lidLiner, lidPad);

  const zipperPull = createZipperPullAssembly(sliderMat, tabMat, eyeletAoMat);

  rootGroup.add(
    lowerShell,
    lowerInnerWall,
    lowerPiping,
    lowerTape,
    teethMesh,
    trayGroup,
    spineHinge,
    hangingLoop,
    lidPivot,
    zipperPull,
  );

  const curPt = new THREE.Vector2();
  const nextPt = new THREE.Vector2();
  function updatePull(openRatio) {
    const t = THREE.MathUtils.lerp(0.11, 0.38, openRatio) % 1;
    evalCasePerimeter(t, curPt);
    evalCasePerimeter((t + 0.008) % 1, nextPt);
    const yaw = Math.atan2(nextPt.x - curPt.x, nextPt.y - curPt.y);
    zipperPull.position.set(curPt.x * 1.015, CASE_DIMS.seamHeightY, curPt.y * 1.015);
    zipperPull.rotation.set(0, yaw, 0);
  }

  let currentOpen = -1;
  function setOpenAmount(openRatio) {
    const clamped = clamp01(openRatio);
    if (Math.abs(clamped - currentOpen) < 1e-6) return;
    currentOpen = clamped;
    lidPivot.rotation.x = -clamped * CASE_DIMS.maxLidOpenRadians;
    updatePull(clamped);
  }

  function setColorTarget(name) {
    const key = resolveColorwayKey(name);
    if (key === activeKey) return;
    activeKey = key;
    if (ownsMaterials) {
      applyFinish(matSet, key);
    }
  }

  let currentOpacity = 1;
  function setOpacity(alpha) {
    const c = clamp01(alpha);
    if (Math.abs(c - currentOpacity) < 1e-4) return;
    currentOpacity = c;
    const solid = c >= 0.999;
    const nextTrans = !solid;
    for (const m of caseMats) {
      if (m.transparent !== nextTrans) {
        m.transparent = nextTrans;
        m.needsUpdate = true;
      }
      m.depthWrite = solid;
      m.opacity = c;
    }
  }

  function getSeatedHeadphonePose() {
    return {
      position: new THREE.Vector3(0, 0.44, -0.88),
      rotation: new THREE.Euler(-Math.PI / 2, 0, Math.PI, 'XYZ'),
    };
  }

  function dispose() {
    const geos = new Set();
    rootGroup.traverse((o) => { if (o.geometry) geos.add(o.geometry); });
    for (const g of geos) g.dispose();
    if (ownsMaterials) matSet.dispose();
  }

  setOpenAmount(0);

  return {
    rootGroup,
    group: rootGroup,
    lidPivot,
    zipperPull,
    setOpenAmount,
    setLidAngle(rad) { setOpenAmount(clamp01(Math.abs(rad) / CASE_DIMS.maxLidOpenRadians)); },
    setColorTarget,
    applyLinearColors(f) { matSet.applyLinearColors(f); },
    setOpacity,
    getSeatedHeadphonePose,
    dispose,
  };
}
