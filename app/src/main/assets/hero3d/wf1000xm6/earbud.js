import * as THREE from 'three';
import { WF6_BUD } from './dimensions.js';

const _raycaster = new THREE.Raycaster();

function snapToShell(shellMesh, seed, outNorm, maxDist = 0.015) {
  const n = outNorm.clone().normalize();
  const origin = seed.clone().addScaledVector(n, maxDist);
  _raycaster.set(origin, n.clone().negate());
  const hits = _raycaster.intersectObject(shellMesh, false);
  if (hits.length > 0) {
    const h = hits[0];
    const hitN = h.face ? h.face.normal.clone().transformDirection(shellMesh.matrixWorld).normalize() : n;
    return { pos: h.point.clone(), norm: hitN };
  }
  return { pos: seed.clone(), norm: n };
}

function makeTangentFrame(nVec) {
  const n = nVec.clone().normalize();
  const up = Math.abs(n.y) > 0.92 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
  const tU = new THREE.Vector3().crossVectors(up, n).normalize();
  const tV = new THREE.Vector3().crossVectors(n, tU).normalize();
  return { n, tU, tV };
}

function buildProjectedGrille(shellMesh, seedPt, outNorm, rx, ry, grilleMat, rimMat) {
  const group = new THREE.Group();
  const { n, tU, tV } = makeTangentFrame(outNorm);
  const rings = 8;
  const segs = 36;
  const pos = [];
  const uv = [];
  const idx = [];
  for (let r = 0; r <= rings; r++) {
    const rr = r / rings;
    for (let s = 0; s <= segs; s++) {
      const a = (s / segs) * Math.PI * 2;
      const q = seedPt.clone().addScaledVector(tU, Math.cos(a) * rx * rr).addScaledVector(tV, Math.sin(a) * ry * rr);
      const hit = snapToShell(shellMesh, q, n);
      const lift = 0.00008 - 0.00002 * rr * rr;
      pos.push(hit.pos.x + hit.norm.x * lift, hit.pos.y + hit.norm.y * lift, hit.pos.z + hit.norm.z * lift);
      uv.push(0.5 + 0.48 * Math.cos(a) * rr, 0.5 + 0.48 * Math.sin(a) * rr);
    }
  }
  const stride = segs + 1;
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * stride + s;
      const b = (r + 1) * stride + s;
      const c = (r + 1) * stride + s + 1;
      const d = r * stride + s + 1;
      idx.push(a, d, c, a, c, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const disc = new THREE.Mesh(geo, grilleMat);
  disc.renderOrder = 3;
  group.add(disc);

  const rimPos = [];
  const rimIdx = [];
  for (let k = 0; k < 2; k++) {
    const mult = k === 0 ? 0.992 : 1.008;
    const lift = k === 0 ? 0.00010 : 0.00004;
    for (let s = 0; s <= segs; s++) {
      const a = (s / segs) * Math.PI * 2;
      const q = seedPt.clone().addScaledVector(tU, Math.cos(a) * rx * mult).addScaledVector(tV, Math.sin(a) * ry * mult);
      const hit = snapToShell(shellMesh, q, n);
      rimPos.push(hit.pos.x + hit.norm.x * lift, hit.pos.y + hit.norm.y * lift, hit.pos.z + hit.norm.z * lift);
    }
  }
  for (let s = 0; s < segs; s++) {
    const a = s;
    const b = s + stride;
    const c = s + 1 + stride;
    const d = s + 1;
    rimIdx.push(a, d, c, a, c, b);
  }
  const rGeo = new THREE.BufferGeometry();
  rGeo.setAttribute('position', new THREE.Float32BufferAttribute(rimPos, 3));
  rGeo.setIndex(rimIdx);
  rGeo.computeVertexNormals();
  group.add(new THREE.Mesh(rGeo, rimMat));
  return group;
}

function buildProjectedDisc(shellMesh, seedPt, outNorm, radius, lift, mat, ringMat = null, flatNormal = false) {
  const group = new THREE.Group();
  const { n, tU, tV } = makeTangentFrame(outNorm);
  const rings = 5;
  const segs = 32;
  const pos = [];
  const idx = [];
  for (let r = 0; r <= rings; r++) {
    const rr = r / rings;
    for (let s = 0; s <= segs; s++) {
      const a = (s / segs) * Math.PI * 2;
      const q = seedPt.clone().addScaledVector(tU, Math.cos(a) * radius * rr).addScaledVector(tV, Math.sin(a) * radius * rr);
      const hit = snapToShell(shellMesh, q, n);
      const l = lift - 0.00001 * rr * rr;
      pos.push(hit.pos.x + hit.norm.x * l, hit.pos.y + hit.norm.y * l, hit.pos.z + hit.norm.z * l);
    }
  }
  const stride = segs + 1;
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * stride + s;
      const b = (r + 1) * stride + s;
      const c = (r + 1) * stride + s + 1;
      const d = r * stride + s + 1;
      idx.push(a, d, c, a, c, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  if (flatNormal) {
    const normAttr = geo.attributes.normal;
    for (let i = 0; i < normAttr.count; i++) {
      normAttr.setXYZ(i, n.x, n.y, n.z);
    }
    normAttr.needsUpdate = true;
  }
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = 3;
  group.add(m);

  if (ringMat) {
    const rimPos = [];
    const rimIdx = [];
    for (let k = 0; k < 2; k++) {
      const mult = k === 0 ? 0.99 : 1.09;
      const rl = k === 0 ? lift : lift + 0.00004;
      for (let s = 0; s <= segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        const q = seedPt.clone().addScaledVector(tU, Math.cos(a) * radius * mult).addScaledVector(tV, Math.sin(a) * radius * mult);
        const hit = snapToShell(shellMesh, q, n);
        rimPos.push(hit.pos.x + hit.norm.x * rl, hit.pos.y + hit.norm.y * rl, hit.pos.z + hit.norm.z * rl);
      }
    }
    for (let s = 0; s < segs; s++) {
      const a = s;
      const b = s + stride;
      const c = s + 1 + stride;
      const d = s + 1;
      rimIdx.push(a, d, c, a, c, b);
    }
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(rimPos, 3));
    rGeo.setIndex(rimIdx);
    rGeo.computeVertexNormals();
    if (flatNormal) {
      const rNorm = rGeo.attributes.normal;
      for (let i = 0; i < rNorm.count; i++) {
        rNorm.setXYZ(i, n.x, n.y, n.z);
      }
      rNorm.needsUpdate = true;
    }
    const rm = new THREE.Mesh(rGeo, ringMat);
    rm.renderOrder = 2;
    group.add(rm);
  }
  return group;
}

function buildProjectedDecal(shellMesh, seedPt, outNorm, upHint, w, h, lift, mat) {
  const n = outNorm.clone().normalize();
  const tU = new THREE.Vector3().crossVectors(upHint, n).normalize();
  const tV = new THREE.Vector3().crossVectors(n, tU).normalize();
  const cols = 12;
  const rows = 12;
  const pos = [];
  const uv = [];
  const idx = [];
  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    const dv = (v - 0.5) * h;
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const du = (u - 0.5) * w;
      const q = seedPt.clone().addScaledVector(tU, du).addScaledVector(tV, dv);
      const hit = snapToShell(shellMesh, q, n);
      pos.push(hit.pos.x + hit.norm.x * lift, hit.pos.y + hit.norm.y * lift, hit.pos.z + hit.norm.z * lift);
      uv.push(u, v);
    }
  }
  const stride = cols + 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * stride + c;
      const b = (r + 1) * stride + c;
      const cc = (r + 1) * stride + c + 1;
      const d = r * stride + c + 1;
      idx.push(a, d, cc, a, cc, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 4;
  return mesh;
}

function buildTurnedEarTip(tipMat, boreMat) {
  const tipGroup = new THREE.Group();
  // Sony WF-1000XM6 sleek polyurethane barrel foam tip (M-size proportions matching Sony refs)
  const pts = [
    new THREE.Vector2(0.00360, -0.00140),
    new THREE.Vector2(0.00440, -0.00040),
    new THREE.Vector2(0.00478, 0.00080),
    new THREE.Vector2(0.00480, 0.00260),
    new THREE.Vector2(0.00474, 0.00450),
    new THREE.Vector2(0.00454, 0.00600),
    new THREE.Vector2(0.00402, 0.00695),
    new THREE.Vector2(0.00330, 0.00735),
    new THREE.Vector2(0.00260, 0.00735),
    new THREE.Vector2(0.00215, 0.00695),
    new THREE.Vector2(0.00206, 0.00510),
    new THREE.Vector2(0.00205, 0.00240),
  ];
  const tipGeo = new THREE.LatheGeometry(pts, 64);
  tipGroup.add(new THREE.Mesh(tipGeo, tipMat));

  const boreCap = new THREE.Mesh(new THREE.CircleGeometry(0.00210, 48), boreMat);
  boreCap.rotation.x = -Math.PI / 2;
  boreCap.position.y = 0.00240;
  tipGroup.add(boreCap);

  return tipGroup;
}

function extractShellGeo(budTemplate) {
  let srcGeo = null;
  if (budTemplate) {
    budTemplate.traverse((o) => {
      if (!srcGeo && o.isMesh && o.geometry) srcGeo = o.geometry;
    });
  }
  return srcGeo ? srcGeo.clone() : new THREE.CapsuleGeometry(0.0075, 0.0075, 16, 32);
}

/**
 * Builds Pass 16 hybrid Sony WF-1000XM6 earbud ('L' or 'R') scaled cleanly into SunPods cm units.
 */
export function createWf6Earbud(side, mats, budTemplate = null, shellMat = null) {
  const outer = new THREE.Group();
  outer.name = `WF6_Bud_${side}`;

  const root = new THREE.Group();
  root.scale.setScalar(WF6_BUD.cmScale);
  outer.add(root);

  const sx = side === 'L' ? 1 : -1;
  const geo = extractShellGeo(budTemplate);
  if (side === 'R') {
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      pos.setX(i, -pos.getX(i));
      if (norm) norm.setX(i, -norm.getX(i));
    }
    const idx = geo.index;
    if (idx) {
      for (let i = 0; i < idx.count; i += 3) {
        const b = idx.getX(i + 1);
        const c = idx.getX(i + 2);
        idx.setX(i + 1, c);
        idx.setX(i + 2, b);
      }
      idx.needsUpdate = true;
    }
    pos.needsUpdate = true;
    if (norm) norm.needsUpdate = true;
  }

  // Tuck lumpy H3D ear tip beyond nozzle collar neatly inside turned procedural foam tip stem
  const tipOrigin = new THREE.Vector3(0.00212 * sx, -0.00429, -0.00522);
  const tipAxis = new THREE.Vector3(0.42505 * sx, -0.34017, -0.83882).normalize();
  {
    const pos = geo.attributes.position;
    const smoothMask = new Uint8Array(pos.count);
    const flankMask = new Uint8Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      if (
        (px * sx > 0.0045 && Math.abs(py) < 0.004 && pz > 0.0035 && pz < 0.0085) ||
        (px * sx < -0.0035 && Math.abs(py - 0.0014) < 0.0025 && pz > -0.0035 && pz < 0.0) ||
        (py < -0.0052 && pz > 0.004 && Math.abs(px) < 0.005)
      ) {
        flankMask[i] = 1;
      }
      const dx = px - tipOrigin.x;
      const dy = py - tipOrigin.y;
      const dz = pz - tipOrigin.z;
      const s = dx * tipAxis.x + dy * tipAxis.y + dz * tipAxis.z;
      const rx = dx - s * tipAxis.x;
      const ry = dy - s * tipAxis.y;
      const rz = dz - s * tipAxis.z;
      const rp = Math.hypot(rx, ry, rz);
      if (s > -0.0075 && s < 0.0020 && rp < 0.0165) {
        smoothMask[i] = 1;
      }
      if (s > -0.0018 && rp < 0.0088) {
        const u = Math.min(1.0, (s + 0.0018) / 0.0018);
        const t = u * u * (3 - 2 * u);
        const sNew = Math.min(s, 0.0004);
        const rpTarget = Math.min(rp, 0.0007);
        const rpNew = rp * (1 - t) + rpTarget * t;
        const sc = rp > 1e-7 ? rpNew / rp : 0.0;
        pos.setXYZ(
          i,
          tipOrigin.x + sNew * tipAxis.x + rx * sc,
          tipOrigin.y + sNew * tipAxis.y + ry * sc,
          tipOrigin.z + sNew * tipAxis.z + rz * sc,
        );
      }
    }
    if (geo.index) {
      const idx = geo.index;
      const nbrs = new Array(pos.count);
      for (let i = 0; i < pos.count; i++) {
        if (smoothMask[i] || flankMask[i]) nbrs[i] = new Set();
      }
      for (let t = 0; t < idx.count; t += 3) {
        const a = idx.getX(t);
        const b = idx.getX(t + 1);
        const c = idx.getX(t + 2);
        if (nbrs[a]) { nbrs[a].add(b); nbrs[a].add(c); }
        if (nbrs[b]) { nbrs[b].add(a); nbrs[b].add(c); }
        if (nbrs[c]) { nbrs[c].add(a); nbrs[c].add(b); }
      }
      const tmp = new Float32Array(pos.count * 3);
      for (let pass = 0; pass < 22; pass++) {
        for (let i = 0; i < pos.count; i++) {
          if (!smoothMask[i] || !nbrs[i] || nbrs[i].size === 0) continue;
          let sxAvg = 0, syAvg = 0, szAvg = 0;
          for (const j of nbrs[i]) {
            sxAvg += pos.getX(j);
            syAvg += pos.getY(j);
            szAvg += pos.getZ(j);
          }
          const inv = 1 / nbrs[i].size;
          tmp[i * 3] = pos.getX(i) * 0.60 + (sxAvg * inv) * 0.40;
          tmp[i * 3 + 1] = pos.getY(i) * 0.60 + (syAvg * inv) * 0.40;
          tmp[i * 3 + 2] = pos.getZ(i) * 0.60 + (szAvg * inv) * 0.40;
        }
        for (let i = 0; i < pos.count; i++) {
          if (!smoothMask[i] || nbrs[i].size === 0) continue;
          pos.setXYZ(i, tmp[i * 3], tmp[i * 3 + 1], tmp[i * 3 + 2]);
        }
      }
      for (let pass = 0; pass < 6; pass++) {
        for (let i = 0; i < pos.count; i++) {
          if (!flankMask[i] || nbrs[i].size === 0) continue;
          let sxAvg = 0, syAvg = 0, szAvg = 0;
          for (const j of nbrs[i]) {
            sxAvg += pos.getX(j);
            syAvg += pos.getY(j);
            szAvg += pos.getZ(j);
          }
          const inv = 1 / nbrs[i].size;
          tmp[i * 3] = pos.getX(i) * 0.60 + (sxAvg * inv) * 0.40;
          tmp[i * 3 + 1] = pos.getY(i) * 0.60 + (syAvg * inv) * 0.40;
          tmp[i * 3 + 2] = pos.getZ(i) * 0.60 + (szAvg * inv) * 0.40;
        }
        for (let i = 0; i < pos.count; i++) {
          if (!flankMask[i] || nbrs[i].size === 0) continue;
          pos.setXYZ(i, tmp[i * 3], tmp[i * 3 + 1], tmp[i * 3 + 2]);
        }
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }

  const shell = new THREE.Mesh(geo, shellMat || mats.budShell);
  shell.name = 'X4_BudShell';
  shell.updateMatrixWorld(true);
  root.add(shell);

  // Double-sided temporary proxy for raycast projection without mutating shared material culling
  const rayProxy = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
  );
  rayProxy.updateMatrixWorld(true);

  function makeLocalRayProxy(srcGeo, seedPt, outNorm, padRadius, fallbackProxy) {
    const pos = srcGeo.attributes.position;
    const idx = srcGeo.index;
    const n = outNorm.clone().normalize();
    const subPos = [];
    const padSq = padRadius * padRadius;
    const triCount = idx ? idx.count / 3 : pos.count / 3;
    for (let t = 0; t < triCount; t++) {
      const i0 = idx ? idx.getX(t * 3) : t * 3;
      const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      const inds = [i0, i1, i2];
      let keep = false;
      for (let k = 0; k < 3; k++) {
        const vi = inds[k];
        const dx = pos.getX(vi) - seedPt.x;
        const dy = pos.getY(vi) - seedPt.y;
        const dz = pos.getZ(vi) - seedPt.z;
        const axial = dx * n.x + dy * n.y + dz * n.z;
        const px = dx - axial * n.x;
        const py = dy - axial * n.y;
        const pz = dz - axial * n.z;
        if (px * px + py * py + pz * pz <= padSq && Math.abs(axial) <= 0.015) {
          keep = true;
          break;
        }
      }
      if (keep) {
        subPos.push(
          pos.getX(i0), pos.getY(i0), pos.getZ(i0),
          pos.getX(i1), pos.getY(i1), pos.getZ(i1),
          pos.getX(i2), pos.getY(i2), pos.getZ(i2),
        );
      }
    }
    if (subPos.length === 0) {
      return { proxy: fallbackProxy, dispose: () => {} };
    }
    const subGeo = new THREE.BufferGeometry();
    subGeo.setAttribute('position', new THREE.Float32BufferAttribute(subPos, 3));
    const subMesh = new THREE.Mesh(subGeo, fallbackProxy.material);
    subMesh.updateMatrixWorld(true);
    return { proxy: subMesh, dispose: () => subGeo.dispose() };
  }

  const collarPts = [
    new THREE.Vector2(0.00420, -0.0016),
    new THREE.Vector2(0.00450, -0.0009),
    new THREE.Vector2(0.00435, -0.0004),
    new THREE.Vector2(0.00375, -0.0001),
  ];
  const collarGeo = new THREE.LatheGeometry(collarPts, 48);
  collarGeo.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(new Float32Array(collarGeo.attributes.position.count * 3), 3),
  );
  const collarMesh = new THREE.Mesh(collarGeo, mats.caseShell);
  collarMesh.position.copy(tipOrigin).addScaledVector(tipAxis, 0.00035);
  collarMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tipAxis);
  root.add(collarMesh);

  const earTip = buildTurnedEarTip(mats.earTip, mats.boreDark);
  earTip.position.copy(tipOrigin).addScaledVector(tipAxis, -0.0006);
  earTip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tipAxis);
  root.add(earTip);

  {
    const seed = new THREE.Vector3(0.0, 0.0074, 0.0092);
    const norm = new THREE.Vector3(-0.08 * sx, 0.48, 0.87);
    const loc = makeLocalRayProxy(geo, seed, norm, Math.max(0.00225, 0.00165) + 0.0025, rayProxy);
    root.add(buildProjectedGrille(loc.proxy, seed, norm, 0.00225, 0.00165, mats.grille, mats.grilleRim));
    loc.dispose();
  }
  {
    const seed = new THREE.Vector3(0.0, -0.0056, 0.0098);
    const norm = new THREE.Vector3(-0.08 * sx, -0.34, 0.94);
    const loc = makeLocalRayProxy(geo, seed, norm, Math.max(0.00215, 0.00160) + 0.0025, rayProxy);
    root.add(buildProjectedGrille(loc.proxy, seed, norm, 0.00215, 0.00160, mats.grille, mats.grilleRim));
    loc.dispose();
  }

  {
    const seed = new THREE.Vector3(0.0, -0.0074, 0.0080);
    const norm = new THREE.Vector3(0.0, -0.45, 0.89);
    const loc = makeLocalRayProxy(geo, seed, norm, Math.hypot(0.0034, 0.00110) * 0.55 + 0.0025, rayProxy);
    root.add(buildProjectedDecal(loc.proxy, seed, norm, new THREE.Vector3(0, 1, 0), 0.0034, 0.00110, 0.00016, mats.chinVent));
    loc.dispose();
  }

  {
    const seed = new THREE.Vector3(0.0066 * sx, 0.0010, 0.0046);
    const norm = new THREE.Vector3(0.85 * sx, 0.0, 0.52);
    const loc = makeLocalRayProxy(geo, seed, norm, Math.hypot(0.00205, 0.0078) * 0.55 + 0.0025, rayProxy);
    root.add(buildProjectedDecal(loc.proxy, seed, norm, new THREE.Vector3(0, 1, 0), 0.00205, 0.0078, 0.00018, side === 'L' ? mats.logoVertL : mats.logoVertR));
    loc.dispose();
  }

  // Raised tactile alignment dot beside SONY wordmark on Right bud (sony_black_1.png parity)
  if (side === 'R') {
    const seed = new THREE.Vector3(0.0069 * sx, 0.0012, 0.0023);
    const norm = new THREE.Vector3(0.90 * sx, 0.0, 0.44).normalize();
    const loc = makeLocalRayProxy(geo, seed, norm, 0.0020, rayProxy);
    const tHit = snapToShell(loc.proxy, seed, norm);
    loc.dispose();
    const dotGeo = new THREE.SphereGeometry(0.00048, 16, 12);
    const dotMesh = new THREE.Mesh(dotGeo, shellMat || mats.budShell);
    dotMesh.scale.set(1.0, 0.90, 1.0);
    dotMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tHit.norm);
    dotMesh.position.copy(tHit.pos).addScaledVector(tHit.norm, 0.00008);
    root.add(dotMesh);
  }

  for (const [seed, norm, rad, lift, mat, rim, flat] of [
    [new THREE.Vector3(-0.0026 * sx, 0.0053, -0.0026), new THREE.Vector3(0.04 * sx, 0.33, -0.94), 0.00052, 0.00002, mats.gold, mats.portRim, true],
    [new THREE.Vector3(0.0006 * sx, 0.0053, -0.0026), new THREE.Vector3(0.20 * sx, 0.35, -0.91), 0.00052, 0.00002, mats.gold, mats.portRim, true],
    [new THREE.Vector3(-0.0051 * sx, 0.0014, -0.0016), new THREE.Vector3(-0.72 * sx, 0.08, -0.68), 0.00014, 0.00009, mats.pinhole, null, false],
    [new THREE.Vector3(-0.0036 * sx, 0.0022, -0.0035), new THREE.Vector3(-0.28 * sx, 0.24, -0.93), 0.00062, 0.00003, mats.sensor, mats.portRim, true],
    [new THREE.Vector3(-0.0044 * sx, -0.0018, -0.0041), new THREE.Vector3(-0.48 * sx, 0.05, -0.87), 0.00086, 0.00003, mats.sensor, mats.portRim, true],
  ]) {
    const loc = makeLocalRayProxy(geo, seed, norm, rad * 1.15 + 0.0020, rayProxy);
    root.add(buildProjectedDisc(loc.proxy, seed, norm, rad, lift, mat, rim, flat));
    loc.dispose();
  }

  rayProxy.material.dispose();
  return outer;
}
