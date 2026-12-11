import * as THREE from 'three';

export function clamp01(v) {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

export function smooth01(t) {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

/**
 * Evaluates a stadium (pill with straight flat middle and semi-circular ends) at perimeter parameter u in [0, 1).
 * A = half width (X), B = half depth (Z). Supports cornerR <= B (default cornerR = B gives full semi-circular ends).
 */
export function buildStadiumLookup(A, B, cornerR = B) {
  const r = Math.max(1e-4, Math.min(B, cornerR));
  const sx = Math.max(0, A - r);
  const sz = Math.max(0, B - r);
  const arcLen = (Math.PI * r) / 2;
  const segs = [sz, arcLen, 2 * sx, arcLen, 2 * sz, arcLen, 2 * sx, arcLen, sz];
  const total = segs.reduce((a, b) => a + b, 0);
  const cum = [0];
  for (const s of segs) cum.push(cum[cum.length - 1] + s / total);

  return function evalAt(u, inset = 0) {
    const aNow = Math.max(1e-4, A - inset);
    const bNow = Math.max(1e-4, B - inset);
    const rNow = Math.max(1e-4, Math.min(bNow, r - inset));
    const sxNow = Math.max(0, aNow - rNow);
    const szNow = Math.max(0, bNow - rNow);
    const uu = ((u % 1) + 1) % 1;
    let k = 0;
    while (k < 8 && uu >= cum[k + 1]) k++;
    const t = (uu - cum[k]) / Math.max(1e-9, cum[k + 1] - cum[k]);
    const arc = (cx, cz, a0) => {
      const ang = a0 + (t * Math.PI) / 2;
      return [cx + rNow * Math.cos(ang), cz + rNow * Math.sin(ang)];
    };
    switch (k) {
      case 0: return [aNow, szNow * t];
      case 1: return arc(sxNow, szNow, 0);
      case 2: return [sxNow - 2 * sxNow * t, bNow];
      case 3: return arc(-sxNow, szNow, Math.PI / 2);
      case 4: return [-aNow, szNow - 2 * szNow * t];
      case 5: return arc(-sxNow, -szNow, Math.PI);
      case 6: return [-sxNow + 2 * sxNow * t, -bNow];
      case 7: return arc(sxNow, -szNow, 1.5 * Math.PI);
      default: return [aNow, -szNow + szNow * t];
    }
  };
}

/**
 * Generates an indexed BufferGeometry by evaluating ring rings across v in [0..ringCount] and perimeter segments [0..segCount].
 * Optional cap centers close the ends cleanly without UV pinching or degenerate seams.
 */
export function buildLoftedMeshGeometry({
  ringCount,
  segCount,
  evalPoint,
  flipWinding = false,
  bottomCap = null,
  topCap = null,
}) {
  const stride = segCount + 1;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let r = 0; r <= ringCount; r++) {
    const v = ringCount > 0 ? r / ringCount : 0;
    for (let s = 0; s <= segCount; s++) {
      const u = s / segCount;
      const p = evalPoint(r, s, u, v);
      positions.push(p[0], p[1], p[2]);
      uvs.push(u, v);
    }
  }

  for (let r = 0; r < ringCount; r++) {
    for (let s = 0; s < segCount; s++) {
      const a = r * stride + s;
      const b = (r + 1) * stride + s;
      const c = (r + 1) * stride + (s + 1);
      const d = r * stride + (s + 1);
      if (flipWinding) {
        indices.push(a, b, d, b, c, d);
      } else {
        indices.push(a, d, b, b, d, c);
      }
    }
  }

  if (bottomCap) {
    const cIdx = positions.length / 3;
    positions.push(bottomCap[0], bottomCap[1], bottomCap[2]);
    uvs.push(0.5, 0);
    for (let s = 0; s < segCount; s++) {
      if (flipWinding) indices.push(cIdx, s + 1, s);
      else indices.push(cIdx, s, s + 1);
    }
  }

  if (topCap) {
    const cIdx = positions.length / 3;
    positions.push(topCap[0], topCap[1], topCap[2]);
    uvs.push(0.5, 1);
    const base = ringCount * stride;
    for (let s = 0; s < segCount; s++) {
      if (flipWinding) indices.push(cIdx, base + s, base + s + 1);
      else indices.push(cIdx, base + s + 1, base + s);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function weldSeamNormals(geo, ringCount, segCount) {
  const norm = geo.attributes.normal;
  const stride = segCount + 1;
  for (let r = 0; r <= ringCount; r++) {
    const i0 = r * stride;
    const i1 = r * stride + segCount;
    const nx = (norm.getX(i0) + norm.getX(i1)) * 0.5;
    const ny = (norm.getY(i0) + norm.getY(i1)) * 0.5;
    const nz = (norm.getZ(i0) + norm.getZ(i1)) * 0.5;
    const len = Math.hypot(nx, ny, nz) || 1;
    norm.setXYZ(i0, nx / len, ny / len, nz / len);
    norm.setXYZ(i1, nx / len, ny / len, nz / len);
  }
  norm.needsUpdate = true;
}

/**
 * Computes distance-from-border signed field for a 2D stadium contour (positive outside, negative inside).
 */
export function sdStadium2D(x, z, A, B) {
  const straightHalf = Math.max(0, A - B);
  const clampedX = Math.max(-straightHalf, Math.min(straightHalf, x));
  return Math.hypot(x - clampedX, z) - B;
}

export function disposeGroupGeometries(root) {
  root.traverse((obj) => {
    if (obj.isMesh && obj.geometry) {
      obj.geometry.dispose();
    }
  });
}
