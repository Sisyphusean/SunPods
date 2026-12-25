// Dedicated Sony WH-1000XM4C (YY3013) zippered hard-shell carry case.
// Preserves wh1000xm4/ untouched while fixing every WH-1000XM4C carry-case P0 & P1 detail:
//   - Official Sony Clarendon vector SONY_WM_PATH engraved on zipper pull (replacing Times New Roman!)
//   - Satin gunmetal-pewter Black zipper pull (no glowing mirror chrome), lifted Black zipper tape/teeth,
//     crisper woven canvas normal scale (0.42)
//   - Neutral light-canvas base map for BOTH Platinum Silver and Lavender + coordinated sheenColor across all 5 fabric/felt mats
//   - Softer natural draping hanging ribbon loop with flush integrated anchor seam (P1-7)
//   - Exterior rear stretch slip pocket panel with piped upper lip seam (P1-8)

import * as THREE from '../lib/three.module.min.js';
import {
  COLORWAY_PRESETS,
  FINISHES,
  createMaterialSet,
  applyFinish,
  resolveColorwayKey,
} from '../wh1000xm4/materials.js';
import { getXm4cCaseTextures } from './fastTextures.js';
import { disposeObjectGeometries } from '../wh1000xm4/geometryUtils.js';

export const CASE_COLORWAY_PRESETS = COLORWAY_PRESETS;

export const CASE_DIMENSIONS = {
  halfWidthX: 1.22,
  halfDepthZ: 1.44,
  seamHeightY: 0.34,
  totalHeightY: 0.63,
  rearSpineZ: -1.44,
  frontApexZ: 1.44,
  perimeterSampleCount: 160,
  maxLidOpenRadians: 3.08,
  fabricUvPerUnit: 2.65,
  feltUvPerUnit: 1.8,
  zipperTeethUvPerUnit: 7.4,
};

const SONY_WM_PATH = "M 456 225.3 C 409.6 225.3 366.6 211.5 337.9 185.7 C 327.7 176.5 319.5 165.2 314 152.5 C 308.4 139.9 305.6 126.3 305.8 112.5 C 305.8 98.8 308.6 85.2 314.1 72.6 C 319.7 60.1 327.8 48.8 337.9 39.6 C 364.5 15.4 411.6 0 456 0 C 505.1 0 544.4 12.4 574.4 39.6 C 584.5 48.8 592.6 60.1 598 72.7 C 603.5 85.2 606.2 98.8 606.1 112.5 C 606 126.2 603.2 139.7 597.7 152.3 C 592.3 164.9 584.4 176.2 574.4 185.7 C 546.4 211.6 502.5 225.3 456 225.3 L 456 195.6 C 480.6 195.6 503.4 187.1 519.4 171.3 C 535.3 155.4 542.6 136.1 542.6 112.4 C 542.6 89.7 534.6 68.5 519.4 53.5 C 503.7 38 480.3 29.3 456 29.3 C 431.7 29.3 408.3 37.9 392.5 53.5 C 377.3 68.5 369.5 89.8 369.5 112.4 C 369.3 123.2 371.2 134 375.1 144.1 C 379.1 154.2 385 163.5 392.5 171.3 C 408.3 187 431.6 195.6 456 195.6 L 456 225.3 Z M 117.1 0 C 92.3 0 64.1 4.7 40.3 15.4 C 18.1 25.3 0 41.2 0 67.7 C 0 74.5 1.3 81.4 3.8 87.7 C 6.3 94.1 10 100 14.7 105 C 21.1 110.9 31.5 121 58.6 126.9 C 70.7 129.5 96.6 133.6 122.4 136.3 C 148.1 139 173.1 141.4 183.4 144.2 C 191.5 146.3 205.2 149.1 205.2 164.4 C 205.2 179.8 190.8 184.4 188.3 185.4 C 185.8 186.4 168.5 194.3 137.4 194.3 C 127.1 194 116.9 193 106.7 191.3 C 96.6 189.5 86.6 187.1 76.8 183.9 C 65.2 179.8 53 174.3 41.7 160.5 C 39.4 157.2 37.6 153.7 36.4 149.9 C 35.2 146.1 34.5 142.2 34.4 138.2 L 6.2 138.2 L 6.2 217.1 L 37.5 217.1 L 37.5 206.4 C 37.5 204.8 38.4 203.3 39.8 202.5 C 41.2 201.7 42.9 201.7 44.3 202.6 C 51.7 205.8 59.2 208.6 66.8 211.1 C 74.5 213.6 82.2 215.7 90.1 217.4 C 106.5 220.8 117.1 223.3 137.5 223.3 C 148.3 223.5 159.1 222.8 169.7 221.3 C 180.4 219.8 190.9 217.5 201.2 214.3 C 208 212.4 214.6 209.9 221 206.8 C 227.3 203.6 233.4 199.9 239 195.6 C 245.4 190.8 250.5 184.5 254 177.3 C 257.5 170.1 259.3 162.1 259.3 154.1 C 259.3 146.6 257.9 139.1 255.1 132.1 C 252.3 125.1 248.1 118.7 242.9 113.3 C 240 110.5 236.8 107.9 233.4 105.6 C 230 103.3 226.4 101.2 222.7 99.5 C 218.7 97.7 214.6 96.1 210.5 94.6 C 206.3 93.2 202.1 91.9 197.8 90.9 C 181.6 86.9 145.2 81.9 127.7 80.2 C 109.4 78.3 77.7 75.6 65 71.7 C 61.2 70.5 53.4 66.8 53.4 57.7 C 53.4 51.3 57 45.8 64 41.3 C 75.3 34.3 97.9 29.9 121.6 29.9 C 133 29.8 144.4 30.8 155.6 33 C 166.8 35.2 177.8 38.5 188.3 43 C 191.1 44.2 193.9 45.6 196.6 47.2 C 199.2 48.8 201.8 50.5 204.2 52.4 C 208.1 55.8 211.5 59.8 214.2 64.2 C 216.8 68.7 218.7 73.5 219.8 78.6 L 245.1 78.6 L 245.1 10 L 216.9 10 L 216.9 17.9 C 216.9 20.5 214.4 23.9 209.3 21.1 C 196.6 14.5 160.9 0.2 117.1 0 Z M 735.3 12.6 L 873 136.8 L 871.6 53.2 C 871.4 42.2 869.4 37.6 857.5 37.6 L 831.7 37.6 L 831.7 12.6 L 949.4 12.6 L 949.4 37.6 L 924.2 37.6 C 912.1 37.6 911.4 41.5 911.2 53.2 L 913.3 212.9 L 873 212.9 L 714.4 71.5 L 714.4 171.9 C 714.5 182.8 715.1 187.9 726.3 187.9 L 754.5 187.9 L 754.5 212.9 L 639 212.9 L 639 187.9 L 666.1 187.9 C 676.1 187.9 675.7 178.3 675.7 171.3 L 675.7 54.1 C 675.7 46.4 674.7 37.6 658.8 37.6 L 636.9 37.6 L 636.9 12.6 L 735.3 12.6 Z M 1083.8 187.9 C 1084.9 187.9 1086.1 187.8 1087.3 187.8 C 1088.4 187.7 1089.6 187.6 1090.7 187.4 C 1091.9 187.1 1093 186.5 1094 185.6 C 1094.9 184.8 1095.7 183.8 1096.2 182.6 C 1096.3 181.7 1096.5 180.8 1096.6 179.9 C 1096.7 179 1096.7 178.1 1096.7 177.2 L 1096.7 137.7 C 1096.7 136.3 1096.7 136.3 1095 134.2 C 1093.3 132.1 1022.9 52.3 1019.7 48.7 C 1015.7 44.4 1008.7 37.6 998 37.6 L 973.6 37.6 L 973.6 12.6 L 1111.6 12.6 L 1111.6 37.6 L 1094.9 37.6 C 1091.1 37.6 1088.5 41.2 1091.8 45.3 C 1091.8 45.3 1138.3 100.8 1138.7 101.4 C 1139.1 102 1139.5 102.1 1140.1 101.6 C 1140.7 101 1187.7 45.8 1188 45.3 C 1189.2 43.8 1189.3 41.8 1188.5 40.1 C 1187.6 38.5 1185.8 37.5 1183.9 37.6 L 1166.9 37.6 L 1166.9 12.6 L 1280 12.6 L 1280 37.6 L 1254.7 37.6 C 1245.6 37.6 1241.9 39.3 1234.9 47.1 L 1158.8 134 C 1158.4 134.5 1158.1 135.1 1158 135.7 C 1157.8 136.4 1157.8 137 1157.9 137.7 L 1157.9 177.2 C 1157.9 178.1 1157.9 179 1158 179.9 C 1158.1 180.8 1158.2 181.7 1158.4 182.6 C 1158.9 183.8 1159.7 184.8 1160.6 185.6 C 1161.5 186.4 1162.6 187.1 1163.8 187.4 C 1165 187.6 1166.1 187.7 1167.3 187.8 C 1168.4 187.8 1169.6 187.9 1170.7 187.9 L 1196.6 187.9 L 1196.6 212.9 L 1059.3 212.9 L 1059.3 187.9 L 1083.8 187.9 Z";
const SONY_WM_W = 1280;
const SONY_WM_H = 225.28;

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

// P0-10: Authentic Sony subtle asymmetric tapered egg-oval silhouette (slightly narrower toward +Z accessory end!)
function evaluateCasePerimeterPoint(thetaRadians) {
  const sinTheta = Math.sin(thetaRadians);
  const cosTheta = Math.cos(thetaRadians);
  const taper = 1.0 - 0.065 * cosTheta;
  const x = CASE_DIMENSIONS.halfWidthX * taper * Math.sign(sinTheta) * Math.pow(Math.abs(sinTheta), 0.92);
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

// P0-10: Seamless continuous shell (sidewall + crown dome in ONE mesh with unified planar-radial dome UVs -> ZERO concentric shoulder seam ring!)
function createSeamlessShellGeometry(perimData, allRings, uvPerUnit, { reverseNormals = false, aoFn = null } = {}) {
  const { points } = perimData;
  const segCount = points.length - 1;
  const ringCount = allRings.length - 1;
  const stride = segCount + 1;
  const arcV = computeMeridianArcLengths(allRings);
  const totalArc = Math.max(1e-4, arcV[ringCount]);

  // Identify pole ring (scaleX < 0.01) so radial UV distance runs smoothly from 0 at pole to totalArc at rim!
  const poleAtStart = allRings[0].scaleX < 0.01;
  const positions = [];
  const uvs = [];
  const colors = aoFn ? [] : null;
  const indices = [];

  for (let r = 0; r <= ringCount; r += 1) {
    const rp = allRings[r];
    const ao = aoFn ? aoFn(rp, r / ringCount) : 1.0;
    for (let s = 0; s <= segCount; s += 1) {
      const pt = points[s];
      const px = pt.x * rp.scaleX;
      const pz = pt.y * rp.scaleZ;
      positions.push(px, rp.heightY, pz);
      // P0-9: Distortion-free uniform Cartesian planar (px, pz) UVs -> ZERO radial moire/swirl interference rings!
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
  const targetIdx = poleAtStart ? 0 : (allRings[ringCount].scaleX < 0.01 ? ringCount : -1);
  if (targetIdx >= 0) {
    const sampleY = norm.getY((targetIdx === 0 ? 1 : ringCount - 1) * stride) >= 0 ? 1 : -1;
    for (let s = 0; s <= segCount; s += 1) norm.setXYZ(targetIdx * stride + s, 0, sampleY, 0);
    norm.needsUpdate = true;
  }
  return geo;
}

// P1-6: Tight, flat-folded woven Sony grosgrain hanging ribbon tab (~0.10 projection, thin 0.004 wall, zero stiff ear!)
function createHangingRibbonLoopGeometry() {
  const loopCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.84, -0.002, -1.07),
    new THREE.Vector3(0.92, -0.008, -1.10),
    new THREE.Vector3(0.97, -0.015, -1.07),
    new THREE.Vector3(0.98, -0.018, -1.03),
    new THREE.Vector3(0.94, -0.012, -1.01),
    new THREE.Vector3(0.88, -0.005, -1.03),
  ], false, 'centripetal', 0.5);
  const lengthSteps = 36;
  const radialSteps = 12;
  const ribbonHalfWidthXZ = 0.0042;
  const ribbonHalfHeightY = 0.036;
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

// P1-8: Subtle exterior rear stretch slip pocket on bottom/back exterior of WH-1000XM4C carry case!
function createRearExteriorPocketGroup(fabricMaterial, pipingMaterial) {
  const pocketGroup = new THREE.Group();
  pocketGroup.name = 'carryCaseRearSlipPocket';

  const nx = 28;
  const nz = 18;
  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];
  const uvScale = CASE_DIMENSIONS.fabricUvPerUnit * 1.15;

  // Conforms snugly over lower exterior base cap (z from -0.86 to +0.86, x from -0.82 to +0.82)
  // Upper open slip lip sits at z = -0.22 (leaving clean lower-half stretch pocket spanning z = -0.22 .. +0.96)
  for (let iz = 0; iz <= nz; iz += 1) {
    const vz = iz / nz;
    const z = THREE.MathUtils.lerp(-0.22, 0.96, vz);
    const zFrac = (z / CASE_DIMENSIONS.halfDepthZ);
    const maxW = Math.sqrt(Math.max(0.02, 1 - Math.pow(Math.abs(zFrac), 2.08))) * CASE_DIMENSIONS.halfWidthX * 0.82;
    for (let ix = 0; ix <= nx; ix += 1) {
      const vx = ix / nx;
      const u = vx * 2 - 1;
      const x = u * maxW;
      const rNorm = Math.hypot(x / CASE_DIMENSIONS.halfWidthX, z / CASE_DIMENSIONS.halfDepthZ);
      // Match lower base dome height slightly proud (-0.008 outward along -Y)
      const baseY = 0.004 + 0.018 * Math.pow(Math.min(1, rNorm / 0.80), 1.9);
      const lift = (1 - Math.pow(Math.abs(u), 2.4)) * (1 - vz * 0.65) * 0.010;
      const y = baseY - 0.007 - lift;
      positions.push(x, y, z);
      uvs.push(x * uvScale, z * uvScale);
      const edgeAo = vz < 0.08 ? THREE.MathUtils.lerp(0.68, 1.0, vz / 0.08) : (1.0 - 0.14 * Math.pow(Math.abs(u), 3.0));
      colors.push(edgeAo, edgeAo, edgeAo);
    }
  }
  const stride = nx + 1;
  for (let iz = 0; iz < nz; iz += 1) {
    for (let ix = 0; ix < nx; ix += 1) {
      const a = iz * stride + ix;
      const b = (iz + 1) * stride + ix;
      const c = (iz + 1) * stride + ix + 1;
      const d = iz * stride + ix + 1;
      indices.push(a, d, b, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const panelMesh = new THREE.Mesh(geo, fabricMaterial);
  panelMesh.name = 'carryCaseRearPocketPanel';

  // Elasticated piped upper lip along z = -0.22
  const lipPts = [];
  const zLip = -0.22;
  const maxWLip = Math.sqrt(Math.max(0.02, 1 - Math.pow(Math.abs(zLip / CASE_DIMENSIONS.halfDepthZ), 2.08))) * CASE_DIMENSIONS.halfWidthX * 0.82;
  for (let i = 0; i <= 24; i += 1) {
    const u = (i / 24) * 2 - 1;
    const x = u * maxWLip;
    const rNorm = Math.hypot(x / CASE_DIMENSIONS.halfWidthX, zLip / CASE_DIMENSIONS.halfDepthZ);
    const baseY = 0.004 + 0.018 * Math.pow(Math.min(1, rNorm / 0.80), 1.9);
    const lift = (1 - Math.pow(Math.abs(u), 2.4)) * 0.010;
    lipPts.push(new THREE.Vector3(x, baseY - 0.008 - lift, zLip));
  }
  const lipMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lipPts, false, 'centripetal', 0.5), 28, 0.0075, 8, false),
    pipingMaterial,
  );
  lipMesh.name = 'carryCaseRearPocketLip';

  pocketGroup.add(panelMesh, lipMesh);
  return pocketGroup;
}

function createCoiledCableMeshGroup(cableMaterial, keeperMaterial, metalMaterial) {
  const cableGroup = new THREE.Group();
  cableGroup.name = 'carryCasePocketCable';

  // P1-6: Scaled +18% fuller coiled cable loops filling the lower accessory pocket naturally!
  const loopSpecs = [
    { rx: 0.184, rz: 0.074, y: 0.098, r: 0.0094 },
    { rx: 0.161, rz: 0.060, y: 0.104, r: 0.0094 },
    { rx: 0.139, rz: 0.046, y: 0.110, r: 0.0090 },
    { rx: 0.118, rz: 0.032, y: 0.116, r: 0.0086 },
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

// P0-9: Compact coiled USB-C charging cable (WH-1000XM4C YY3013 includes 3.5 mm audio + USB-C cables, NO airplane adapter!)
function createUsbCCableMeshGroup(cableMaterial, keeperMaterial, metalMaterial) {
  const grp = new THREE.Group();
  grp.name = 'carryCasePocketUsbCable';
  const loopSpecs = [
    { rx: 0.105, rz: 0.044, y: 0.094, r: 0.0078 },
    { rx: 0.088, rz: 0.033, y: 0.100, r: 0.0076 },
  ];
  for (let i = 0; i < loopSpecs.length; i += 1) {
    const spec = loopSpecs[i];
    const pts = [];
    for (let s = 0; s < 36; s += 1) {
      const t = (s / 36) * Math.PI * 2;
      pts.push(new THREE.Vector3(
        spec.rx * Math.sign(Math.cos(t)) * Math.pow(Math.abs(Math.cos(t)), 0.85),
        spec.y,
        spec.rz * Math.sign(Math.sin(t)) * Math.pow(Math.abs(Math.sin(t)), 0.85),
      ));
    }
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.5), 42, spec.r, 8, true), cableMaterial));
  }
  const plugBody = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.015, 0.020), keeperMaterial);
  plugBody.position.set(0.068, 0.100, 0.038);
  const plugMetal = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.008, 0.014), metalMaterial);
  plugMetal.position.set(0.092, 0.100, 0.038);
  grp.add(plugBody, plugMetal);
  grp.position.set(-0.34, 0, 0.78);
  grp.rotation.y = -0.32;
  return grp;
}

// P1-8: Subtle Sony monochrome headphone folding-guide diagram printed inside lower carry case floor!
function createFoldingDiagramTexture() {
  if (typeof document === 'undefined') {
    const tex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
    tex.needsUpdate = true;
    return tex;
  }
  const w = 256, h = 256;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(130, 134, 142, 0.42)';
  ctx.fillStyle = 'rgba(130, 134, 142, 0.42)';
  ctx.lineWidth = 4;
  // Stylized folded headband arch + two oval earcup icons
  ctx.beginPath();
  ctx.arc(128, 132, 74, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(92, 160, 26, 36, -0.25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(164, 152, 26, 36, 0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '700 22px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('L', 92, 168);
  ctx.fillText('R', 164, 160);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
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

// P0-10: Official vector Sony Clarendon slab-serif wordmark (NEVER Times New Roman!)
function createEngravedSonyWordmarkTexture() {
  if (typeof document === 'undefined') {
    const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }
  const w = 512;
  const h = 160;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  const padX = w * 0.08;
  const scale = (w - padX * 2) / SONY_WM_W;
  const drawH = SONY_WM_H * scale;
  ctx.translate(padX, (h - drawH) * 0.5);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#ffffff';
  if (typeof Path2D !== 'undefined') {
    ctx.fill(new Path2D(SONY_WM_PATH));
  } else {
    ctx.font = '700 200px Georgia, serif';
    ctx.fillText('SONY', 40, 195);
  }
  ctx.restore();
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
    name: 'WH4C_CaseZipperWordmark',
    map: wordmarkTexture,
    color: new THREE.Color().setRGB(0.09, 0.095, 0.11, THREE.LinearSRGBColorSpace),
    transparent: true,
    alphaTest: 0.015,
    roughness: 0.50,
    metalness: 0.36,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));

  // Right-side-up SONY engraving on zipper pull (Math.PI Z rotation reads S->O->N->Y upward along pull tab)
  const logoTop = new THREE.Mesh(new THREE.PlaneGeometry(0.164, 0.050), wordmarkMat);
  logoTop.rotation.set(-Math.PI / 2, 0, Math.PI);
  logoTop.position.set(0.006 + tabLength * 0.52, 0.0118, 0);

  const logoBottom = new THREE.Mesh(new THREE.PlaneGeometry(0.164, 0.050), wordmarkMat);
  logoBottom.rotation.set(Math.PI / 2, 0, Math.PI);
  logoBottom.position.set(0.006 + tabLength * 0.52, -0.0118, 0);

  pullTabPivot.add(pullPlate, logoTop, logoBottom);
  pullGroup.add(trackShoe, sliderBody, bridgeCap, bailMesh, pullTabPivot);
  return { pullGroup, pullTabPivot, wordmarkMat };
}

export function createXm4cCarryCaseModel(initialColorway = 'black', options = {}) {
  let activeColorway = resolveColorwayKey(initialColorway);
  const decorate = typeof options.decorateMaterial === 'function' ? options.decorateMaterial : (m) => m;
  const ownsResources = !options.materialSet;
  const ownGrain = ownsResources ? getXm4cCaseTextures(options.renderer) : null;
  const mats = options.materialSet || createMaterialSet(activeColorway, ownGrain, { decorateMaterial: decorate });

  const rootGroup = new THREE.Group();
  rootGroup.name = 'wh1000xm4cCarryCase';

  const zipperLogoTex = createEngravedSonyWordmarkTexture();
  const perimData = buildCasePerimeterData(CASE_DIMENSIONS.perimeterSampleCount);
  const seamY = CASE_DIMENSIONS.seamHeightY;
  const fabUv = CASE_DIMENSIONS.fabricUvPerUnit;
  const feltUv = CASE_DIMENSIONS.feltUvPerUnit;

  // P0-10: Seamless continuous lower shell (base dome + sidewall in ONE mesh -> ZERO UV seam ring!)
  const lowerSeamlessProfiles = [
    { scaleX: 0.001, scaleZ: 0.001, heightY: 0.004 },
    { scaleX: 0.30, scaleZ: 0.30, heightY: 0.006 },
    { scaleX: 0.56, scaleZ: 0.56, heightY: 0.011 },
    { scaleX: 0.70, scaleZ: 0.70, heightY: 0.016 },
    { scaleX: 0.80, scaleZ: 0.80, heightY: 0.022 },
    { scaleX: 0.885, scaleZ: 0.885, heightY: 0.042 },
    { scaleX: 0.945, scaleZ: 0.945, heightY: 0.082 },
    { scaleX: 0.985, scaleZ: 0.985, heightY: 0.145 },
    { scaleX: 1.000, scaleZ: 1.000, heightY: seamY - 0.030 },
    { scaleX: 1.003, scaleZ: 1.003, heightY: seamY - 0.015 },
    { scaleX: 0.994, scaleZ: 0.994, heightY: seamY - 0.006 },
    { scaleX: 0.978, scaleZ: 0.978, heightY: seamY - 0.002 },
    { scaleX: 0.961, scaleZ: 0.961, heightY: seamY - 0.005 },
    { scaleX: 0.948, scaleZ: 0.948, heightY: seamY - 0.012 },
  ];
  const lowerShellWall = new THREE.Mesh(
    createSeamlessShellGeometry(perimData, lowerSeamlessProfiles, fabUv, {
      aoFn: (rp) => {
        const d = seamY - rp.heightY;
        if (d >= 0.030) return 1.0;
        return THREE.MathUtils.lerp(0.78, 1.0, Math.pow(Math.max(0, Math.min(1, d / 0.030)), 0.65));
      },
    }),
    mats.caseFabricMaterial,
  );
  lowerShellWall.name = 'carryCaseLowerShellWall';
  const lowerShellCap = new THREE.Group();
  lowerShellCap.name = 'carryCaseLowerShellBase';

  const rearSlipPocket = createRearExteriorPocketGroup(mats.caseFabricMaterial, mats.casePipingMaterial);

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

  const lowerPipingMesh = new THREE.Mesh(createCordedPipingGeometry(perimData, seamY - 0.018, 0.988, 0.0150), mats.casePipingMaterial);
  lowerPipingMesh.name = 'carryCaseLowerPiping';
  const zipperTapeCoreMesh = new THREE.Mesh(createZipperBandRibbonGeometry(perimData, seamY, 0.992, 0.025, 0.0), mats.caseZipperTapeMaterial);
  zipperTapeCoreMesh.name = 'carryCaseZipperTapeCore';
  const lowerZipperCoilMesh = new THREE.Mesh(createZipperBandRibbonGeometry(perimData, seamY - 0.007, 1.000, 0.0135, 0.0075), mats.caseZipperTeethMaterial);
  lowerZipperCoilMesh.name = 'carryCaseLowerZipperTrack';
  const seamBaffleMesh = new THREE.Mesh(createZipperBandRibbonGeometry(perimData, seamY, 0.974, 0.026, 0.0), mats.caseZipperTapeMaterial);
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
  const pocketUsbCableGroup = createUsbCCableMeshGroup(mats.caseCableMaterial, mats.caseAdapterMaterial, mats.caseProngMaterial);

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
  const adapterAoDisc = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.16), accAoMat);
  adapterAoDisc.rotation.set(-Math.PI / 2, 0, 0.32);
  adapterAoDisc.position.set(-0.34, 0.0775, 0.78);
  adapterAoDisc.name = 'carryCaseUsbCableContactAo';

  // P1-8: Subtle Sony folding-guide diagram printed on base tray compartment floor
  const foldDiagTex = createFoldingDiagramTexture();
  const foldDiagMat = decorate(new THREE.MeshBasicMaterial({
    map: foldDiagTex,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  }));
  const foldDiagMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), foldDiagMat);
  foldDiagMesh.rotation.set(-Math.PI / 2, 0, 0.08);
  foldDiagMesh.position.set(-0.56, 0.0785, 0.58);
  foldDiagMesh.name = 'carryCaseFoldingGuide';

  interiorTrayGroup.add(
    yDividerMainMesh, yDividerLeftBranchMesh, cablePocketRimMesh,
    cableAoDisc, adapterAoDisc, foldDiagMesh, pocketCableGroup, pocketUsbCableGroup,
  );

  // P1-7: Flush integrated anchor seam + softer hanging ribbon loop
  const sideLoopGroup = new THREE.Group();
  sideLoopGroup.name = 'carryCaseSideRibbonLoop';
  const sideLoopStrapMesh = new THREE.Mesh(createHangingRibbonLoopGeometry(), mats.caseRibbonMaterial);
  sideLoopStrapMesh.position.set(0, seamY + 0.002, 0);
  const anchorTabGeo = new THREE.ExtrudeGeometry(createStadiumShape(0.088, 0.064, true), {
    depth: 0.014, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: 10,
  });
  anchorTabGeo.rotateX(Math.PI / 2);
  const sideLoopAnchorMesh = new THREE.Mesh(anchorTabGeo, mats.caseRibbonMaterial);
  sideLoopAnchorMesh.name = 'carryCaseSideRibbonAnchorTab';
  sideLoopAnchorMesh.position.set(0.84, seamY + 0.005, -1.09);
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

  // P0-9: Flatter semi-rigid Sony molded upper deck + crisper shoulder radius + deeper recessed zipper gusset!
  const upperSeamlessProfiles = [
    { scaleX: 0.948, scaleZ: 0.948, heightY: seamY + 0.015 },
    { scaleX: 0.961, scaleZ: 0.961, heightY: seamY + 0.008 },
    { scaleX: 0.978, scaleZ: 0.978, heightY: seamY + 0.004 },
    { scaleX: 0.994, scaleZ: 0.994, heightY: seamY + 0.009 },
    { scaleX: 1.005, scaleZ: 1.005, heightY: seamY + 0.022 },
    { scaleX: 1.005, scaleZ: 1.005, heightY: seamY + 0.078 },
    { scaleX: 0.994, scaleZ: 0.994, heightY: 0.518 },
    { scaleX: 0.962, scaleZ: 0.962, heightY: 0.582 },
    { scaleX: 0.905, scaleZ: 0.905, heightY: 0.614 },
    { scaleX: 0.815, scaleZ: 0.815, heightY: 0.624 },
    { scaleX: 0.600, scaleZ: 0.600, heightY: 0.628 },
    { scaleX: 0.300, scaleZ: 0.300, heightY: 0.630 },
    { scaleX: 0.001, scaleZ: 0.001, heightY: 0.630 },
  ];
  const upperShellWall = new THREE.Mesh(
    createSeamlessShellGeometry(perimData, upperSeamlessProfiles, fabUv, {
      aoFn: (rp) => {
        const d = rp.heightY - seamY;
        if (d >= 0.030) return 1.0;
        return THREE.MathUtils.lerp(0.78, 1.0, Math.pow(Math.max(0, Math.min(1, d / 0.030)), 0.65));
      },
    }),
    mats.caseFabricMaterial,
  );
  upperShellWall.name = 'carryCaseUpperShellWall';
  const upperShellCap = new THREE.Group();
  upperShellCap.name = 'carryCaseUpperShellCrown';

  const upperPipingMesh = new THREE.Mesh(createCordedPipingGeometry(perimData, seamY + 0.018, 0.988, 0.0150), mats.casePipingMaterial);
  upperPipingMesh.name = 'carryCaseUpperPiping';
  const upperZipperCoilMesh = new THREE.Mesh(createZipperBandRibbonGeometry(perimData, seamY + 0.007, 1.000, 0.0135, 0.0075), mats.caseZipperTeethMaterial);
  upperZipperCoilMesh.name = 'carryCaseUpperZipperTrack';

  // P0-10: Seamless continuous inner lid felt dome (ZERO hard concentric inner ring step!)
  const lidInnerSeamlessProfiles = [
    { scaleX: 0.948, scaleZ: 0.948, heightY: seamY + 0.012 },
    { scaleX: 0.942, scaleZ: 0.942, heightY: 0.495 },
    { scaleX: 0.910, scaleZ: 0.910, heightY: 0.556 },
    { scaleX: 0.835, scaleZ: 0.835, heightY: 0.586 },
    { scaleX: 0.620, scaleZ: 0.620, heightY: 0.598 },
    { scaleX: 0.320, scaleZ: 0.320, heightY: 0.602 },
    { scaleX: 0.001, scaleZ: 0.001, heightY: 0.602 },
  ];
  const lidInnerWall = new THREE.Mesh(
    createSeamlessShellGeometry(perimData, lidInnerSeamlessProfiles, feltUv, {
      reverseNormals: true,
      aoFn: (_rp, frac) => 0.78 + 0.22 * Math.abs(frac * 2 - 1),
    }),
    mats.caseFeltMaterial,
  );
  lidInnerWall.name = 'carryCaseLidFeltWall';
  const lidInnerCap = new THREE.Group();
  lidInnerCap.name = 'carryCaseLidFeltLiner';

  lidLocalOffsetGroup.add(upperShellWall, upperShellCap, upperPipingMesh, upperZipperCoilMesh, lidInnerWall, lidInnerCap);
  rootGroup.add(
    lowerShellWall, lowerShellCap, rearSlipPocket, lowerInnerWall, lowerInnerFloor,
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
    // P0-10: Park zipper pull flush on perimeter track cleanly clear of rear lid hinge when open!
    const theta = THREE.MathUtils.lerp(Math.PI * 0.30, -Math.PI * 0.84, travelT);
    const pt = evaluateCasePerimeterPoint(theta);
    const openPoseT = clampUnitRange((clamped - 0.45) / 0.35);
    const openPoseSmooth = openPoseT * openPoseT * (3 - 2 * openPoseT);

    const radialScale = THREE.MathUtils.lerp(1.004, 1.002, openPoseSmooth);
    zipperPullGroup.position.set(pt.x * radialScale, seamY - THREE.MathUtils.lerp(0.0, 0.006, openPoseSmooth), pt.y * radialScale);
    zipperPullGroup.rotation.set(0, THREE.MathUtils.lerp(-Math.PI * 0.62, -Math.PI + 0.42, travelT), THREE.MathUtils.lerp(-0.06, -0.03, openPoseSmooth));
    zipperPullTabPivot.rotation.set(0, 0, THREE.MathUtils.lerp(-0.14, -0.08, openPoseSmooth));
  }

  function setColorTarget(colorwayName) {
    const key = resolveColorwayKey(colorwayName);
    activeColorway = key;
    if (ownsResources) applyFinish(mats, key);
    // P0-9: Clean moire-free ballistic canvas weave + true dark matte-satin coated zipper pull (zero silver mirror flash on Black!)
    mats.caseFabricMaterial.normalScale.set(0.24, 0.24);
    mats.casePipingMaterial.normalScale.set(0.22, 0.22);
    mats.caseZipperTrimMaterial.roughness = 0.46;
    mats.caseZipperTrimMaterial.metalness = 0.36;
    mats.caseZipperTrimMaterial.envMapIntensity = 0.28;
  }

  function applyLinearColors(f) {
    if (!f) return;
    const setRgb = (c, a) => { if (c && a) c.setRGB(a[0], a[1], a[2]); };
    setRgb(mats.caseFabricMaterial.color, f.caseFabric);
    setRgb(mats.casePipingMaterial.color, f.casePiping);
    setRgb(mats.caseFeltMaterial.color, f.caseFelt);
    setRgb(mats.caseDividerMaterial.color, f.caseDivider);
    setRgb(mats.caseRibbonMaterial.color, f.caseFabric);
    // P0-10: Sync sheenColor across all 5 fabric/felt/piping/divider/ribbon materials (prevents muddy grey sheen on Lavender/Silver!)
    if (f.caseSheen) {
      for (const m of [
        mats.caseFabricMaterial, mats.casePipingMaterial, mats.caseFeltMaterial,
        mats.caseDividerMaterial, mats.caseRibbonMaterial,
      ]) {
        if (m.sheenColor) m.sheenColor.setRGB(f.caseSheen[0], f.caseSheen[1], f.caseSheen[2]);
      }
    }
    if (f.zipperTrim) {
      setRgb(mats.caseZipperTrimMaterial.color, f.zipperTrim);
      zipperPullLogoMat.color.setRGB(f.zipperTrim[0] * 0.22, f.zipperTrim[1] * 0.22, f.zipperTrim[2] * 0.24);
    }
    setRgb(mats.caseZipperTapeMaterial.color, f.zipperTape);
    setRgb(mats.caseZipperTeethMaterial.color, f.zipperTeeth);
    setRgb(mats.caseCableMaterial.color, f.caseCable);
    setRgb(mats.caseAdapterMaterial.color, f.caseAdapter);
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
      }
      mat.depthWrite = isSolid;
      mat.opacity = clamped;
    }
    zipperPullLogoMat.depthWrite = false;
    zipperPullLogoMat.opacity = clamped;
    accAoMat.opacity = 0.56 * clamped;
    foldDiagMat.opacity = 0.65 * clamped;
  }

  function getSeatedHeadphonePose() {
    // P0-9: Seated cleanly deep inside molded lower tray so 100% of earcups & headband sit BELOW seamY=0.34 with zero rim collision!
    return {
      position: new THREE.Vector3(-0.775, 0.268, 0.255),
      rotation: new THREE.Euler(-Math.PI / 2, 0, -1.48, 'XYZ'),
    };
  }

  function dispose() {
    disposeObjectGeometries(rootGroup);
    zipperPullLogoMat.dispose();
    accAoMat.dispose();
    accAoTex.dispose();
    foldDiagMat.dispose();
    foldDiagTex.dispose();
    zipperLogoTex.dispose();
    if (ownsResources) {
      mats.dispose();
      ownGrain?.dispose();
    }
  }

  setColorTarget(activeColorway);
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
