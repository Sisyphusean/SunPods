import * as THREE from '../lib/three.module.min.js';
import { clampUnitRange, disposeObjectGeometries } from "./geometryUtils.js";
import { COLORWAY_PRESETS, resolveColorwayKey } from "./materials.js";
import { createCaseTextures } from "./textures.js";

/**
 * Sony WH-1000XM6 Magnetic-Clasp Zero-Zipper Basket-Linen Woven Carry Case.
 * Built in millimetres internally and scaled 0.01 -> dm units matching headphone model.
 */
export const CASE_COLORWAY_PRESETS = COLORWAY_PRESETS;

const CASE_DIMS_MM = {
  widthX: 178.0,
  lengthZ: 218.0,
  rearHalfWidthX: 90.5,
  frontHalfWidthX: 87.0,
  rearSpineZ: -109.0,
  frontApexZ: 109.0,
  seamHeightY: 34.0,
  totalHeightY: 68.0,
  wallThickness: 4.5,
  twillTileMm: 30.0,
  maxLidOpenDeg: 106,
  exponent: 2 / 2.26,
};

function evalSuperellipse(sinA, cosA, halfA, halfB, power) {
  return {
    x: Math.sign(sinA) * Math.pow(Math.abs(sinA), power) * halfA,
    z: Math.sign(cosA) * Math.pow(Math.abs(cosA), power) * halfB,
  };
}

function evalPerimeterPoint(t) {
  const ang = t * Math.PI * 2;
  const s = Math.sin(ang);
  const c = Math.cos(ang);
  const rearBlend = clampUnitRange((-c + 1) * 0.5);
  const halfW = THREE.MathUtils.lerp(CASE_DIMS_MM.frontHalfWidthX, CASE_DIMS_MM.rearHalfWidthX, Math.pow(rearBlend, 0.78));
  const halfL = c >= 0 ? CASE_DIMS_MM.frontApexZ : Math.abs(CASE_DIMS_MM.rearSpineZ);
  return evalSuperellipse(s, c, halfW, halfL, CASE_DIMS_MM.exponent);
}

function samplePerimeter(count) {
  const pts = [];
  for (let i = 0; i < count; i += 1) pts.push(evalPerimeterPoint(i / count));
  return pts;
}

function weldSeamNormals(geo, ringCount, segCount) {
  const n = geo.attributes.normal;
  if (!n) return;
  const stride = segCount + 1;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  for (let r = 0; r <= ringCount; r += 1) {
    const i0 = r * stride;
    const i1 = i0 + segCount;
    a.fromBufferAttribute(n, i0);
    b.fromBufferAttribute(n, i1);
    a.add(b);
    if (a.lengthSq() > 1e-10) {
      a.normalize();
      n.setXYZ(i0, a.x, a.y, a.z);
      n.setXYZ(i1, a.x, a.y, a.z);
    }
  }
  n.needsUpdate = true;
}

function buildGeodesicLoft(perimeterPts, rings, tileMm, flipWinding = false, planarInterior = false) {
  const segCount = perimeterPts.length;
  const ringCount = rings.length - 1;
  const stride = segCount + 1;
  const arcAtRing = new Float32Array(rings.length * stride);

  for (let s = 0; s <= segCount; s += 1) {
    const p = perimeterPts[s % segCount];
    let acc = 0;
    for (let r = 1; r <= ringCount; r += 1) {
      const prev = rings[r - 1];
      const curr = rings[r];
      acc += Math.hypot(p.x * (curr.sx - prev.sx), curr.y - prev.y, p.z * (curr.sz - prev.sz));
      arcAtRing[r * stride + s] = acc;
    }
  }

  const positions = [];
  const uvs = [];
  const indices = [];
  for (let r = 0; r <= ringCount; r += 1) {
    const ring = rings[r];
    for (let s = 0; s <= segCount; s += 1) {
      const p = perimeterPts[s % segCount];
      const x = p.x * ring.sx;
      const z = p.z * ring.sz;
      positions.push(x, ring.y, z);
      if (planarInterior) {
        uvs.push(x / tileMm, z / tileMm);
      } else {
        const rad = Math.hypot(p.x, p.z) || 1;
        const arc = ring.uvFromEnd ? arcAtRing[ringCount * stride + s] - arcAtRing[r * stride + s] : arcAtRing[r * stride + s];
        uvs.push(((p.x / rad) * arc) / tileMm, ((p.z / rad) * arc) / tileMm);
      }
    }
  }
  for (let r = 0; r < ringCount; r += 1) {
    for (let s = 0; s < segCount; s += 1) {
      const a = r * stride + s;
      const b = (r + 1) * stride + s;
      const c = (r + 1) * stride + s + 1;
      const d = r * stride + s + 1;
      if (flipWinding) indices.push(a, b, d, b, c, d);
      else indices.push(a, d, b, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  weldSeamNormals(geo, ringCount, segCount);
  return geo;
}

function buildPerimeterLipGeometry(perimeterPts, y, scale, tubeRadius = 1.05) {
  const curve = new THREE.CatmullRomCurve3(perimeterPts.map((p) => new THREE.Vector3(p.x * scale, y, p.z * scale)), true);
  return new THREE.TubeGeometry(curve, 128, tubeRadius, 12, true);
}

function smoothstep01(t) {
  const c = clampUnitRange(t);
  return c * c * (3 - 2 * c);
}

function buildSculptedFeltTrayGeometry(perimeterPts) {
  const segCount = perimeterPts.length;
  const wallScale = 1.0 - CASE_DIMS_MM.wallThickness / Math.min(CASE_DIMS_MM.rearHalfWidthX, CASE_DIMS_MM.frontApexZ);
  const radialRings = 24;
  const floorBaseY = 6.2;
  const rimY = CASE_DIMS_MM.seamHeightY - 1.2;
  const sm = (e0, e1, x) => smoothstep01((x - e0) / (e1 - e0));

  const evalTrayHeight = (x, z, rFrac) => {
    const nx = x / CASE_DIMS_MM.rearHalfWidthX;
    const nz = z / CASE_DIMS_MM.frontApexZ;
    let y = rimY - 5.2;
    const archR = Math.hypot(nx + 0.06, nz + 0.02);
    y -= 13.5 * (1.0 - sm(0.08, 0.24, Math.abs(archR - 0.72))) * (1.0 - sm(0.18, 0.48, nz));
    y -= 16.5 * (1.0 - sm(0.62, 1.02, Math.hypot((nx + 0.24) / 0.44, (nz - 0.34) / 0.42)));
    y -= 15.8 * (1.0 - sm(0.62, 1.02, Math.hypot((nx - 0.14) / 0.46, (nz + 0.24) / 0.38)));
    y -= 15.2 * (1.0 - sm(0.0, 1.0, Math.hypot(Math.max(0, Math.abs(nx - 0.50) - 0.26) / 0.14, Math.max(0, Math.abs(nz - 0.44) - 0.28) / 0.14)));
    return THREE.MathUtils.lerp(Math.max(floorBaseY, y), rimY, sm(0.84, 1.0, rFrac));
  };

  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];
  const stride = segCount + 1;

  for (let r = 0; r <= radialRings; r += 1) {
    const normR = Math.pow(r / radialRings, 0.88);
    const rFrac = normR * wallScale;
    for (let s = 0; s <= segCount; s += 1) {
      const p = perimeterPts[s % segCount];
      const x = p.x * (r === 0 ? 0.001 : rFrac);
      const z = p.z * (r === 0 ? 0.001 : rFrac);
      const y = evalTrayHeight(x, z, normR);
      positions.push(x, y, z);
      uvs.push(x / 52.0, z / 52.0);
      const depthT = clampUnitRange((y - floorBaseY) / (rimY - floorBaseY));
      const cornerAo = 1.0 - 0.14 * sm(0.70, 0.90, normR) * (1.0 - sm(0.90, 1.0, normR));
      const ao = THREE.MathUtils.clamp((0.78 + 0.22 * Math.pow(depthT, 0.72)) * cornerAo, 0.74, 1.0);
      colors.push(ao, ao, ao);
    }
  }
  for (let r = 0; r < radialRings; r += 1) {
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
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  weldSeamNormals(geo, radialRings, segCount);
  return geo;
}

function buildCablePocketGeometry() {
  const nxSeg = 20;
  const nzSeg = 16;
  const xMin = CASE_DIMS_MM.rearHalfWidthX * 0.13;
  const xMax = CASE_DIMS_MM.rearHalfWidthX * 0.80;
  const zTop = CASE_DIMS_MM.frontApexZ * 0.29;
  const zBot = CASE_DIMS_MM.frontApexZ * 0.78;
  const pExp = 2 / CASE_DIMS_MM.exponent;

  const evalPocketXZ = (u, v) => {
    let x = THREE.MathUtils.lerp(xMin, xMax, u);
    let z = THREE.MathUtils.lerp(zTop, zBot, v);
    const rBL = Math.max(0, 1 - u / 0.24) * Math.max(0, (v - 0.72) / 0.28);
    x += rBL * 5.2;
    z -= rBL * 4.0;
    const rearBlend = clampUnitRange((-(z / CASE_DIMS_MM.frontApexZ) + 1) * 0.5);
    const halfW = THREE.MathUtils.lerp(CASE_DIMS_MM.frontHalfWidthX, CASE_DIMS_MM.rearHalfWidthX, Math.pow(rearBlend, 0.78));
    const rNorm = Math.pow(Math.pow(Math.abs(x) / halfW, pExp) + Math.pow(Math.abs(z) / CASE_DIMS_MM.frontApexZ, pExp), 1 / pExp);
    if (rNorm > 0.86) {
      const k = 0.86 / rNorm;
      return [x * k, z * k];
    }
    return [x, z];
  };

  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];
  const stride = nxSeg + 1;
  for (let iz = 0; iz <= nzSeg; iz += 1) {
    const v = iz / nzSeg;
    for (let ix = 0; ix <= nxSeg; ix += 1) {
      const u = ix / nxSeg;
      const [px, pz] = evalPocketXZ(u, v);
      const pillow = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 1.6;
      const skirtDrop = 1.0 - smoothstep01(u / 0.18) * smoothstep01((1 - v) / 0.18);
      positions.push(px, THREE.MathUtils.lerp(23.0 + pillow, 10.8, skirtDrop * 0.90), pz);
      uvs.push(u * 1.4, v * 1.0);
      const ao = THREE.MathUtils.clamp((0.88 + 0.12 * smoothstep01(v / 0.14)) * (0.72 + 0.28 * (1.0 - skirtDrop * 0.85)), 0.70, 1.0);
      colors.push(ao, ao, ao);
    }
  }
  for (let iz = 0; iz < nzSeg; iz += 1) {
    for (let ix = 0; ix < nxSeg; ix += 1) {
      const a = iz * stride + ix;
      const b = (iz + 1) * stride + ix;
      const c = (iz + 1) * stride + ix + 1;
      const d = iz * stride + ix + 1;
      indices.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildCoiledCableGroup(cableMat) {
  const cableGroup = new THREE.Group();
  cableGroup.name = "CaseCoiledUsbCable";
  const specs = [
    { rx: 21.4, rz: 13.0, y: 0.0, r: 1.24, ao: 0.68 },
    { rx: 17.4, rz: 10.1, y: 0.7, r: 1.20, ao: 0.84 },
    { rx: 13.5, rz: 7.3, y: 1.3, r: 1.15, ao: 1.0 },
  ];
  for (const s of specs) {
    const pts = [];
    for (let i = 0; i < 48; i += 1) {
      const ang = (i / 48) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(ang) * s.rx, s.y, Math.sin(ang) * s.rz));
    }
    const tubeGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 64, s.r, 10, true);
    const tPos = tubeGeo.attributes.position;
    const tCol = new Float32Array(tPos.count * 3);
    for (let i = 0; i < tPos.count; i += 1) {
      const c = s.ao * (0.88 + 0.12 * clampUnitRange((-tPos.getZ(i) + 12.6) / 25.2));
      tCol[i * 3] = tCol[i * 3 + 1] = tCol[i * 3 + 2] = c;
    }
    tubeGeo.setAttribute("color", new THREE.BufferAttribute(tCol, 3));
    cableGroup.add(new THREE.Mesh(tubeGeo, cableMat));
  }
  return cableGroup;
}

function buildMagneticClaspStrapGeometry(width = 30, height = 28, thick = 1.6, rTop = 8.0, rBot = 9.0) {
  const s = new THREE.Shape();
  const hw = width * 0.5;
  s.moveTo(-hw + rTop, height * 0.5);
  s.lineTo(hw - rTop, height * 0.5);
  s.absarc(hw - rTop, height * 0.5 - rTop, rTop, Math.PI / 2, 0, true);
  s.lineTo(hw, -height * 0.5 + rBot);
  s.absarc(hw - rBot, -height * 0.5 + rBot, rBot, 0, -Math.PI / 2, true);
  s.lineTo(-hw + rBot, -height * 0.5);
  s.absarc(-hw + rBot, -height * 0.5 + rBot, rBot, -Math.PI / 2, -Math.PI, true);
  s.lineTo(-hw, height * 0.5 - rTop);
  s.absarc(-hw + rTop, height * 0.5 - rTop, rTop, Math.PI, Math.PI / 2, true);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thick, bevelEnabled: true, bevelThickness: 0.75, bevelSize: 0.9, bevelSegments: 6, curveSegments: 24,
  });
  geo.translate(0, 0, -thick * 0.5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    pos.setZ(i, pos.getZ(i) - Math.pow(pos.getY(i) / (height * 0.5), 2) * 2.6 - Math.pow(pos.getX(i) / hw, 2) * 1.4);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildPillBarGeometry(length = 20, width = 5.4, depth = 1.4, bevelSegments = 4) {
  const s = new THREE.Shape();
  const hl = (length - width) * 0.5;
  const r = width * 0.5;
  s.moveTo(-hl, -r);
  s.lineTo(hl, -r);
  s.absarc(hl, 0, r, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-hl, r);
  s.absarc(-hl, 0, r, Math.PI / 2, Math.PI * 1.5, false);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth, bevelEnabled: true, bevelThickness: 0.45, bevelSize: 0.4, bevelSegments, curveSegments: 14,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

function buildWristStrapGeometry(length = 52, width = 16.5, thick = 1.6) {
  const box = new THREE.BoxGeometry(width, thick, length, 6, 1, 28);
  box.translate(0, 0, -length * 0.5);
  const pos = box.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const v = clampUnitRange(-pos.getZ(i) / length);
    const tCurve = clampUnitRange(v / 0.84);
    const s = tCurve * tCurve * tCurve * (tCurve * (tCurve * 6 - 15) + 10);
    const tipRound = v > 0.88 ? 1.0 - 0.16 * Math.pow((v - 0.88) / 0.12, 2) : 1.0;
    pos.setX(i, pos.getX(i) * tipRound);
    pos.setY(i, pos.getY(i) - s * 32.9);
  }
  box.computeVertexNormals();
  return box;
}

export function createCarryCaseModel(initialColorway = "black", options = {}) {
  const decorate = typeof options.decorateMaterial === "function" ? options.decorateMaterial : (m) => m;
  let activeKey = resolveColorwayKey(initialColorway);
  const initPal = COLORWAY_PRESETS[activeKey] || COLORWAY_PRESETS.black;
  const ct = createCaseTextures(COLORWAY_PRESETS, 4);
  const cf = ct.perFinish[activeKey] || ct.perFinish.black;

  const caseFabric = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_CaseFabric", color: 0xffffff, map: cf.fabricMap,
    normalMap: ct.twillNormalMap, normalScale: new THREE.Vector2(initPal.caseFabricNormalScale, initPal.caseFabricNormalScale),
    roughnessMap: ct.twillRoughnessMap, roughness: 1.0, metalness: 0.0, specularIntensity: 0.06,
    sheen: initPal.caseFabricSheen, sheenRoughness: initPal.caseFabricSheenRoughness,
    sheenColor: new THREE.Color(initPal.caseFabricSheenHex), envMapIntensity: initPal.envIntensity * 0.88,
  }));
  const caseFelt = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_CaseFelt", color: 0xffffff, vertexColors: true, map: cf.feltMap,
    normalMap: ct.feltNormalMap, normalScale: new THREE.Vector2(initPal.caseFeltNormalScale, initPal.caseFeltNormalScale),
    roughnessMap: ct.feltRoughnessMap, roughness: 1.0, metalness: 0.0, specularIntensity: 0.03,
    sheen: initPal.caseFeltSheen, sheenRoughness: initPal.caseFeltSheenRoughness,
    sheenColor: new THREE.Color(initPal.caseFeltSheenHex), envMapIntensity: initPal.envIntensity * 0.72,
  }));
  const caseLip = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_CaseLip", color: 0xffffff, roughness: 0.78, metalness: 0.02, specularIntensity: 0.14,
    sheen: 0.10, sheenRoughness: 0.90, envMapIntensity: initPal.envIntensity * 0.75,
  }));
  const caseStrap = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_CaseStrap", color: 0xffffff, map: cf.strapMap,
    normalMap: ct.strapNormalMap, normalScale: new THREE.Vector2(0.22, 0.22),
    roughness: 0.96, metalness: 0.0, specularIntensity: 0.02,
    sheen: 0.28, sheenRoughness: 0.92, sheenColor: new THREE.Color(initPal.caseStrapSheenHex),
    envMapIntensity: initPal.envIntensity * 0.78,
  }));
  const caseWristStrap = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_CaseWristStrap", color: 0xffffff, map: cf.wristStrapMap,
    normalMap: ct.wristStrapNormalMap, normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.94, metalness: 0.0, specularIntensity: 0.03,
    sheen: 0.30, sheenRoughness: 0.90, sheenColor: new THREE.Color(initPal.caseStrapSheenHex),
    envMapIntensity: initPal.envIntensity * 0.80, side: THREE.DoubleSide,
  }));
  const caseClaspSlot = decorate(new THREE.MeshStandardMaterial({
    name: "WH6_CaseClaspSlot", color: 0xffffff, roughness: 0.82, metalness: 0.12, envMapIntensity: 0.45,
  }));
  const caseClaspTrim = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_CaseClaspTrim", color: 0xffffff, roughness: 0.80, metalness: 0.04, specularIntensity: 0.10,
    sheen: 0.24, sheenRoughness: 0.85, envMapIntensity: initPal.envIntensity * 0.65,
  }));
  const casePocket = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_CasePocket", color: 0xffffff, vertexColors: true, map: cf.pocketMap,
    normalMap: ct.pocketNormalMap, normalScale: new THREE.Vector2(0.95, 0.95),
    roughness: 0.94, metalness: 0.0, specularIntensity: 0.03,
    sheen: 0.48, sheenRoughness: 0.84, sheenColor: new THREE.Color(initPal.caseFeltSheenHex),
    envMapIntensity: initPal.envIntensity * 0.74, side: THREE.DoubleSide,
  }));
  const caseCable = decorate(new THREE.MeshPhysicalMaterial({
    name: "WH6_CaseCable", color: 0xffffff, vertexColors: true,
    roughness: 0.72, metalness: 0.01, specularIntensity: 0.14, envMapIntensity: initPal.envIntensity * 0.68,
  }));

  const caseMaterials = [caseFabric, caseFelt, caseLip, caseStrap, caseWristStrap, caseClaspSlot, caseClaspTrim, casePocket, caseCable];

  const rootGroup = new THREE.Group();
  rootGroup.name = "WH6_CarryCaseRoot";
  const mmGroup = new THREE.Group();
  mmGroup.name = "WH6_CarryCaseMM";
  mmGroup.scale.setScalar(0.01); // 1 mm -> 0.01 units (1 unit = 10 cm headphone frame)
  rootGroup.add(mmGroup);

  const perimeterPts = samplePerimeter(112);
  const s = CASE_DIMS_MM.seamHeightY;
  const h = CASE_DIMS_MM.totalHeightY;
  const wall = CASE_DIMS_MM.wallThickness / Math.min(CASE_DIMS_MM.rearHalfWidthX, CASE_DIMS_MM.frontApexZ);
  const inner = 1.0 - wall;
  const span = h - s;

  const lowerRings = [
    { sx: 0.001, sz: 0.001, y: 0.0 }, { sx: 0.16, sz: 0.16, y: 0.0 }, { sx: 0.36, sz: 0.36, y: 0.0 },
    { sx: 0.56, sz: 0.56, y: 0.05 }, { sx: 0.72, sz: 0.72, y: 0.40 }, { sx: 0.81, sz: 0.81, y: 1.55 },
    { sx: 0.88, sz: 0.88, y: 3.70 }, { sx: 0.935, sz: 0.935, y: 6.90 }, { sx: 0.972, sz: 0.972, y: 11.20 },
    { sx: 0.992, sz: 0.992, y: 16.50 }, { sx: 1.0, sz: 1.0, y: 22.0 }, { sx: 1.0, sz: 1.0, y: s - 1.2 },
    { sx: 0.996, sz: 0.996, y: s - 0.15 }, { sx: 0.980, sz: 0.980, y: s + 0.35 },
    { sx: inner + 0.012, sz: inner + 0.012, y: s + 0.25 }, { sx: inner, sz: inner, y: s - 0.55 },
  ];
  const upperRings = [
    { sx: inner, sz: inner, y: s + 0.55, uvFromEnd: true },
    { sx: inner + 0.012, sz: inner + 0.012, y: s - 0.25, uvFromEnd: true },
    { sx: 0.980, sz: 0.980, y: s - 0.35, uvFromEnd: true },
    { sx: 0.996, sz: 0.996, y: s + 0.15, uvFromEnd: true },
    { sx: 1.0, sz: 1.0, y: s + 1.2, uvFromEnd: true },
    { sx: 1.0, sz: 1.0, y: s + span * 0.29, uvFromEnd: true },
    { sx: 0.992, sz: 0.992, y: s + span * 0.46, uvFromEnd: true },
    { sx: 0.972, sz: 0.972, y: s + span * 0.62, uvFromEnd: true },
    { sx: 0.935, sz: 0.935, y: s + span * 0.76, uvFromEnd: true },
    { sx: 0.878, sz: 0.878, y: s + span * 0.87, uvFromEnd: true },
    { sx: 0.790, sz: 0.790, y: s + span * 0.945, uvFromEnd: true },
    { sx: 0.640, sz: 0.640, y: h - 0.95, uvFromEnd: true },
    { sx: 0.420, sz: 0.420, y: h - 0.22, uvFromEnd: true },
    { sx: 0.180, sz: 0.180, y: h - 0.03, uvFromEnd: true },
    { sx: 0.001, sz: 0.001, y: h, uvFromEnd: true },
  ];

  const lowerShell = new THREE.Mesh(buildGeodesicLoft(perimeterPts, lowerRings, CASE_DIMS_MM.twillTileMm, false, false), caseFabric);
  const lowerLip = new THREE.Mesh(buildPerimeterLipGeometry(perimeterPts, s - 0.55, 0.996, 1.05), caseLip);
  const feltTray = new THREE.Mesh(buildSculptedFeltTrayGeometry(perimeterPts), caseFelt);

  const pocketGroup = new THREE.Group();
  const pocketMesh = new THREE.Mesh(buildCablePocketGeometry(), casePocket);
  const hemW = CASE_DIMS_MM.rearHalfWidthX * 0.55;
  const pocketHemGeo = buildPillBarGeometry(hemW, 2.8, 1.2, 4);
  const hPos = pocketHemGeo.attributes.position;
  const hCol = new Float32Array(hPos.count * 3);
  for (let i = 0; i < hPos.count; i += 1) {
    const c = 0.88 + 0.12 * clampUnitRange((hPos.getZ(i) + 1.0) / 2.0);
    hCol[i * 3] = hCol[i * 3 + 1] = hCol[i * 3 + 2] = c;
  }
  pocketHemGeo.setAttribute("color", new THREE.BufferAttribute(hCol, 3));
  const pocketHem = new THREE.Mesh(pocketHemGeo, casePocket);
  pocketHem.rotation.x = Math.PI / 2;
  pocketHem.position.set(CASE_DIMS_MM.rearHalfWidthX * 0.435, 23.1, CASE_DIMS_MM.frontApexZ * 0.295);
  const hemStitch = new THREE.Mesh(new THREE.BoxGeometry(hemW - 5.0, 0.24, 0.40), caseLip);
  hemStitch.position.set(CASE_DIMS_MM.rearHalfWidthX * 0.435, 24.08, CASE_DIMS_MM.frontApexZ * 0.304);
  const cableMesh = buildCoiledCableGroup(caseCable);
  cableMesh.position.set(CASE_DIMS_MM.rearHalfWidthX * 0.435, 20.5, CASE_DIMS_MM.frontApexZ * 0.238);
  cableMesh.scale.set(0.86, 1.0, 0.84);
  cableMesh.rotation.set(0.03, 0.02, 0.0);
  pocketGroup.add(pocketMesh, pocketHem, hemStitch, cableMesh);

  const receiverMesh = new THREE.Mesh(buildMagneticClaspStrapGeometry(22, 10, 1.1, 4.0, 4.0), caseStrap);
  receiverMesh.position.set(0, s - 5.2, CASE_DIMS_MM.frontApexZ - 1.9);

  const spinePts = [];
  for (let i = 0; i <= 24; i += 1) {
    const p = evalPerimeterPoint(THREE.MathUtils.lerp(0.415, 0.585, i / 24));
    spinePts.push(new THREE.Vector3(p.x, s, p.z * 0.997));
  }
  const spineHinge = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spinePts, false), 32, 2.35, 12, false), caseFabric);

  const sidePt = evalPerimeterPoint(0.25);
  const wristStrapPivot = new THREE.Group();
  wristStrapPivot.position.set(sidePt.x - 1.2, s - 0.2, sidePt.z);
  wristStrapPivot.rotation.y = -Math.PI / 2;
  const strapCollarAo = new THREE.Mesh(buildPillBarGeometry(18.4, 4.0, 0.9, 4), caseLip);
  strapCollarAo.position.set(0, 0, -0.55);
  const strapCollar = new THREE.Mesh(buildPillBarGeometry(18.0, 3.8, 2.4, 4), caseStrap);
  strapCollar.position.set(0, 0, -0.2);
  wristStrapPivot.add(strapCollarAo, strapCollar, new THREE.Mesh(buildWristStrapGeometry(52, 16.5, 1.6), caseWristStrap));

  const lidPivot = new THREE.Group();
  lidPivot.name = "CaseLidPivot";
  lidPivot.position.set(0, s, CASE_DIMS_MM.rearSpineZ + 3.2);
  const lidOffset = new THREE.Group();
  lidOffset.position.set(0, -s, -(CASE_DIMS_MM.rearSpineZ + 3.2));
  lidPivot.add(lidOffset);

  const upperShell = new THREE.Mesh(buildGeodesicLoft(perimeterPts, upperRings, CASE_DIMS_MM.twillTileMm, false, false), caseFabric);
  const upperLip = new THREE.Mesh(buildPerimeterLipGeometry(perimeterPts, s + 0.55, 0.996, 1.05), caseLip);
  const lidFeltRings = [
    { sx: inner, sz: inner, y: s + 0.55 },
    { sx: inner - 0.015, sz: inner - 0.015, y: s + span * 0.25 },
    { sx: inner - 0.055, sz: inner - 0.055, y: s + span * 0.55 },
    { sx: inner - 0.145, sz: inner - 0.145, y: s + span * 0.76 },
    { sx: 0.58, sz: 0.58, y: h - 5.8 },
    { sx: 0.30, sz: 0.30, y: h - 5.0 },
    { sx: 0.001, sz: 0.001, y: h - 4.7 },
  ];
  const lidFeltGeo = buildGeodesicLoft(perimeterPts, lidFeltRings, 48.0, true, true);
  const lfPos = lidFeltGeo.attributes.position;
  const lfCol = new Float32Array(lfPos.count * 3);
  for (let i = 0; i < lfPos.count; i += 1) {
    const ao = 0.84 + 0.16 * Math.pow(clampUnitRange((lfPos.getY(i) - (s + 0.55)) / Math.max(1, h - 4.7 - (s + 0.55))), 0.55);
    lfCol[i * 3] = lfCol[i * 3 + 1] = lfCol[i * 3 + 2] = ao;
  }
  lidFeltGeo.setAttribute("color", new THREE.BufferAttribute(lfCol, 3));
  const lidFelt = new THREE.Mesh(lidFeltGeo, caseFelt);

  const claspPivot = new THREE.Group();
  claspPivot.name = "CaseMagneticClaspPivot";
  claspPivot.position.set(0, s + 2.8, CASE_DIMS_MM.frontApexZ);
  const strapFlapAo = new THREE.Mesh(buildMagneticClaspStrapGeometry(29.0, 27.0, 0.4, 7.6, 8.6), caseLip);
  strapFlapAo.position.set(0, -5.0, 1.35);
  const strapFlap = new THREE.Mesh(buildMagneticClaspStrapGeometry(30, 28, 1.6, 8.0, 9.0), caseStrap);
  strapFlap.position.set(0, -5.0, 2.0);
  const strikerTrim = new THREE.Mesh(buildPillBarGeometry(22.0, 7.0, 1.8, 4), caseClaspTrim);
  strikerTrim.position.set(0, -9.5, -1.6);
  const strikerSlot = new THREE.Mesh(buildPillBarGeometry(18.0, 4.0, 2.2, 4), caseClaspSlot);
  strikerSlot.position.set(0, -9.5, -2.2);
  claspPivot.add(strapFlapAo, strapFlap, strikerTrim, strikerSlot);

  lidOffset.add(upperShell, upperLip, lidFelt, claspPivot);
  mmGroup.add(lowerShell, lowerLip, feltTray, pocketGroup, receiverMesh, spineHinge, wristStrapPivot, lidPivot);

  rootGroup.updateMatrixWorld(true);
  const initBox = new THREE.Box3().setFromObject(rootGroup);
  if (!initBox.isEmpty()) mmGroup.position.y -= initBox.min.y / 0.01;

  let currentOpen = -1;
  const maxOpenRad = THREE.MathUtils.degToRad(CASE_DIMS_MM.maxLidOpenDeg);
  function setOpenAmount(ratio) {
    const t = clampUnitRange(ratio);
    if (Math.abs(t - currentOpen) < 1e-6) return;
    currentOpen = t;
    claspPivot.rotation.x = -clampUnitRange(t * 1.4) * THREE.MathUtils.degToRad(90);
    strapFlapAo.visible = t < 0.08;
    lidPivot.rotation.x = -t * maxOpenRad;
  }

  function setColorTarget(name) {
    const key = resolveColorwayKey(name);
    activeKey = key;
    const p = COLORWAY_PRESETS[key] || COLORWAY_PRESETS.black;
    const fTex = ct.perFinish[key] || ct.perFinish.black;
    caseFabric.map = fTex.fabricMap;
    caseFabric.normalScale.set(p.caseFabricNormalScale, p.caseFabricNormalScale);
    caseFabric.sheen = p.caseFabricSheen;
    caseFabric.sheenRoughness = p.caseFabricSheenRoughness;
    caseFabric.envMapIntensity = p.envIntensity * 0.88;
    caseFabric.needsUpdate = true;

    caseFelt.map = fTex.feltMap;
    caseFelt.normalScale.set(p.caseFeltNormalScale, p.caseFeltNormalScale);
    caseFelt.sheen = p.caseFeltSheen;
    caseFelt.sheenRoughness = p.caseFeltSheenRoughness;
    caseFelt.envMapIntensity = p.envIntensity * 0.72;
    caseFelt.needsUpdate = true;

    caseStrap.map = fTex.strapMap;
    caseStrap.envMapIntensity = p.envIntensity * 0.78;
    caseStrap.needsUpdate = true;

    caseWristStrap.map = fTex.wristStrapMap;
    caseWristStrap.envMapIntensity = p.envIntensity * 0.80;
    caseWristStrap.needsUpdate = true;

    casePocket.map = fTex.pocketMap;
    casePocket.envMapIntensity = p.envIntensity * 0.74;
    casePocket.needsUpdate = true;

    caseLip.envMapIntensity = p.envIntensity * 0.75;
    caseClaspTrim.envMapIntensity = p.envIntensity * 0.65;
    caseCable.envMapIntensity = p.envIntensity * 0.68;
  }

  function applyLinearColors(f) {
    const set = (c, a) => { if (a) c.setRGB(a[0], a[1], a[2]); };
    set(caseFabric.sheenColor, f.caseFabricSheen);
    set(caseFelt.sheenColor, f.caseFeltSheen);
    set(casePocket.sheenColor, f.caseFeltSheen);
    set(caseStrap.sheenColor, f.caseStrapSheen);
    set(caseWristStrap.sheenColor, f.caseStrapSheen);
    set(caseLip.color, f.caseSeam);
    set(caseClaspSlot.color, f.caseClaspSlot);
    set(caseClaspTrim.color, f.claspTrim);
    set(caseCable.color, f.caseCable);
  }

  let currentOpacity = 1;
  function setOpacity(alpha) {
    const clamped = clampUnitRange(alpha);
    if (Math.abs(clamped - currentOpacity) < 1e-4) return;
    currentOpacity = clamped;
    const isSolid = clamped >= 0.999;
    for (const mat of caseMaterials) {
      const nextTrans = !isSolid;
      if (mat.transparent !== nextTrans) {
        mat.transparent = nextTrans;
        mat.needsUpdate = true;
      }
      mat.depthWrite = isSolid;
      mat.opacity = clamped;
    }
  }

  function getSeatedHeadphonePose() {
    // Centered cleanly inside 178 x 218 x 68 mm (1.78 x 2.18 x 0.68 dm) woven case inner tray
    return {
      position: new THREE.Vector3(0, 0.445, 1.135),
      rotation: new THREE.Euler(-Math.PI / 2, 0, 0, "XYZ"),
    };
  }

  setColorTarget(activeKey);
  setOpenAmount(0);
  const cInit = (c, rgb) => c.setRGB(rgb[0], rgb[1], rgb[2], THREE.LinearSRGBColorSpace);
  cInit(caseLip.color, initPal.caseLipLin);
  cInit(caseClaspSlot.color, initPal.caseClaspSlotLin);
  cInit(caseClaspTrim.color, initPal.caseClaspTrimLin);
  cInit(caseCable.color, initPal.caseCableLin);

  return {
    rootGroup,
    group: rootGroup,
    lidPivot,
    claspPivot,
    setOpenAmount,
    setColorTarget,
    applyLinearColors,
    setOpacity,
    getSeatedHeadphonePose,
    dispose() {
      disposeObjectGeometries(rootGroup);
      for (const m of caseMaterials) m.dispose();
      ct.dispose();
    },
  };
}
