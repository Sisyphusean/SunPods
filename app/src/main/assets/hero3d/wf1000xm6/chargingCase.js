import * as THREE from 'three';

const DEG2RAD = Math.PI / 180;
const UV_SCALE = 40.0;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h); };
const smax = (a, b, k) => -smin(-a, -b, k);

function createStadiumShape2D(halfW, halfH, cornerR, segs = 32) {
  const shape = new THREE.Shape();
  const r = Math.max(1e-4, Math.min(halfW, halfH, cornerR));
  const sx = Math.max(0, halfW - r);
  const sy = Math.max(0, halfH - r);
  shape.moveTo(-sx, -halfH); shape.lineTo(sx, -halfH);
  if (sy > 1e-5) {
    shape.absarc(sx, -sy, r, -Math.PI / 2, 0, false, segs); shape.lineTo(halfW, sy);
    shape.absarc(sx, sy, r, 0, Math.PI / 2, false, segs);
  } else shape.absarc(sx, 0, r, -Math.PI / 2, Math.PI / 2, false, segs);
  shape.lineTo(-sx, halfH);
  if (sy > 1e-5) {
    shape.absarc(-sx, sy, r, Math.PI / 2, Math.PI, false, segs); shape.lineTo(-halfW, -sy);
    shape.absarc(-sx, -sy, r, Math.PI, Math.PI * 1.5, false, segs);
  } else shape.absarc(-sx, 0, r, Math.PI / 2, Math.PI * 1.5, false, segs);
  return shape;
}

function createStadiumPath2D(halfW, halfH, cornerR, segs = 28) {
  const p = new THREE.Path();
  const r = Math.max(1e-4, Math.min(halfW, halfH, cornerR));
  const sx = Math.max(0, halfW - r);
  const sy = Math.max(0, halfH - r);
  p.moveTo(-sx, -halfH); p.lineTo(sx, -halfH);
  if (sy > 1e-5) {
    p.absarc(sx, -sy, r, -Math.PI / 2, 0, false, segs); p.lineTo(halfW, sy);
    p.absarc(sx, sy, r, 0, Math.PI / 2, false, segs);
  } else p.absarc(sx, 0, r, -Math.PI / 2, Math.PI / 2, false, segs);
  p.lineTo(-sx, halfH);
  if (sy > 1e-5) {
    p.absarc(-sx, sy, r, Math.PI / 2, Math.PI, false, segs); p.lineTo(-halfW, -sy);
    p.absarc(-sx, -sy, r, Math.PI, Math.PI * 1.5, false, segs);
  } else p.absarc(-sx, 0, r, Math.PI / 2, Math.PI * 1.5, false, segs);
  return p;
}

function normalizeShapeUVs(geo) {
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) { uv[i * 2] = pos.getX(i) / UV_SCALE; uv[i * 2 + 1] = pos.getY(i) / UV_SCALE; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

function buildNotchedStadiumRimRing(outerA, outerB, innerA, innerB, y, faceUp, notchHalfW, notchDepthFromOuter, segs = 40) {
  const rOut = Math.min(outerA, outerB); const sxOut = Math.max(0, outerA - rOut);
  const shape = new THREE.Shape();
  if (faceUp) {
    const ny = outerB - notchDepthFromOuter;
    shape.moveTo(-sxOut, -outerB);
    for (let i = 1; i <= 24; i++) shape.lineTo(-sxOut + (2 * sxOut * i) / 24, -outerB);
    shape.absarc(sxOut, 0, rOut, -Math.PI / 2, Math.PI / 2, false, segs);
    shape.lineTo(notchHalfW, outerB); shape.lineTo(notchHalfW, ny); shape.lineTo(-notchHalfW, ny); shape.lineTo(-notchHalfW, outerB);
    shape.lineTo(-sxOut, outerB); shape.absarc(-sxOut, 0, rOut, Math.PI / 2, Math.PI * 1.5, false, segs);
  } else {
    const ny = -(outerB - notchDepthFromOuter);
    shape.moveTo(-sxOut, -outerB); shape.lineTo(-notchHalfW, -outerB); shape.lineTo(-notchHalfW, ny); shape.lineTo(notchHalfW, ny); shape.lineTo(notchHalfW, -outerB);
    shape.lineTo(sxOut, -outerB); shape.absarc(sxOut, 0, rOut, -Math.PI / 2, Math.PI / 2, false, segs);
    shape.lineTo(-sxOut, outerB); shape.absarc(-sxOut, 0, rOut, Math.PI / 2, Math.PI * 1.5, false, segs);
  }
  const hole = new THREE.Path();
  const rIn = Math.min(innerA, innerB); const sxIn = Math.max(0, innerA - rIn);
  const bayRimZ = -(outerB - notchDepthFromOuter - 0.55);
  if (faceUp) {
    const iy = -bayRimZ;
    hole.moveTo(-sxIn, -innerB); hole.absarc(-sxIn, 0, rIn, Math.PI * 1.5, Math.PI * 0.5, true, segs);
    hole.lineTo(-(notchHalfW + 0.45), innerB);
    if (iy < innerB) { hole.lineTo(-(notchHalfW + 0.45), iy); hole.lineTo(notchHalfW + 0.45, iy); hole.lineTo(notchHalfW + 0.45, innerB); }
    hole.lineTo(sxIn, innerB); hole.absarc(sxIn, 0, rIn, Math.PI * 0.5, -Math.PI * 0.5, true, segs); hole.closePath();
  } else {
    hole.moveTo(-sxIn, -innerB); hole.absarc(-sxIn, 0, rIn, Math.PI * 1.5, Math.PI * 0.5, true, segs);
    hole.lineTo(sxIn, innerB); hole.absarc(sxIn, 0, rIn, Math.PI * 0.5, -Math.PI * 0.5, true, segs);
    hole.lineTo(notchHalfW + 0.45, -innerB);
    if (bayRimZ > -innerB) { hole.lineTo(notchHalfW + 0.45, bayRimZ); hole.lineTo(-(notchHalfW + 0.45), bayRimZ); hole.lineTo(-(notchHalfW + 0.45), -innerB); }
    hole.closePath();
  }
  shape.holes.push(hole);
  const geo = new THREE.ShapeGeometry(shape, segs);
  normalizeShapeUVs(geo);
  geo.rotateX(faceUp ? -Math.PI / 2 : Math.PI / 2);
  geo.translate(0, y, 0);
  geo.computeVertexNormals();
  return geo;
}

function sampleStadiumPerimeter(A, B, straightSegs, arcSegs, inset = 0, exactRearSplitX = null) {
  const sx = Math.max(0, A - B); const r = Math.max(0.05, B - inset);
  const pts = []; let arcS = 0;
  const push = (x, z, nx, nz, s) => pts.push({ x, z, nx, nz, s });
  for (let i = 0; i <= straightSegs; i++) { const t = i / straightSegs; push(-sx + 2 * sx * t, r, 0, 1, arcS + 2 * sx * t); }
  arcS += 2 * sx;
  for (let i = 1; i <= arcSegs; i++) { const t = i / arcSegs; const a = Math.PI * 0.5 - Math.PI * t; push(sx + r * Math.cos(a), r * Math.sin(a), Math.cos(a), Math.sin(a), arcS + Math.PI * r * t); }
  arcS += Math.PI * r;
  const rearXs = [];
  for (let i = 1; i <= straightSegs; i++) rearXs.push(sx - 2 * sx * (i / straightSegs));
  if (exactRearSplitX != null && exactRearSplitX > 0 && exactRearSplitX < sx) { rearXs.push(exactRearSplitX, -exactRearSplitX); rearXs.sort((a, b) => b - a); }
  const rearUnique = [];
  for (const x of rearXs) if (!rearUnique.length || Math.abs(x - rearUnique[rearUnique.length - 1]) > 1e-4) rearUnique.push(x);
  for (const x of rearUnique) push(x, -r, 0, -1, arcS + (sx - x));
  arcS += 2 * sx;
  for (let i = 1; i <= arcSegs; i++) { const t = i / arcSegs; const a = -Math.PI * 0.5 - Math.PI * t; push(-sx + r * Math.cos(a), r * Math.sin(a), Math.cos(a), Math.sin(a), arcS + Math.PI * r * t); }
  return pts;
}

function buildStadiumBandGeo(A, B, rings, opts = {}) {
  const straightSegs = opts.straightSegs ?? 28; const arcSegs = opts.arcSegs ?? 56;
  const skipNotch = opts.skipNotch ?? null; const flipWinding = opts.flipWinding ?? false;
  const useArcV = opts.useArcV ?? false;
  const exactSplitX = skipNotch ? skipNotch.halfW : null;
  const perimRef = sampleStadiumPerimeter(A, B, straightSegs, arcSegs, 0, exactSplitX);
  const segCount = perimRef.length - 1; const stride = segCount + 1;
  const ringV = new Array(rings.length).fill(0);
  if (useArcV) { ringV[0] = rings[0].y; for (let r = 1; r < rings.length; r++) ringV[r] = ringV[r - 1] + Math.hypot(rings[r].y - rings[r - 1].y, (rings[r].inset ?? 0) - (rings[r - 1].inset ?? 0)); }
  const positions = []; const normals = []; const uvs = []; const indices = [];
  for (let r = 0; r < rings.length; r++) {
    const cfg = rings[r];
    const perim = sampleStadiumPerimeter(A, B, straightSegs, arcSegs, cfg.inset, exactSplitX);
    const nl0 = Math.hypot(cfg.nr, cfg.ny) || 1; const nr = cfg.nr / nl0; const ny = cfg.ny / nl0;
    for (let s = 0; s <= segCount; s++) {
      const p = perim[s];
      const nl = Math.hypot(p.nx * nr, ny, p.nz * nr) || 1;
      positions.push(p.x, cfg.y, p.z);
      normals.push((p.nx * nr) / nl, ny / nl, (p.nz * nr) / nl);
      uvs.push(p.s / UV_SCALE, (useArcV ? ringV[r] : cfg.y) / UV_SCALE);
    }
  }
  for (let r = 0; r < rings.length - 1; r++) {
    const yMid = 0.5 * (rings[r].y + rings[r + 1].y);
    for (let s = 0; s < segCount; s++) {
      if (skipNotch) {
        const xm = 0.5 * (perimRef[s].x + perimRef[s + 1].x);
        const zm = 0.5 * (perimRef[s].z + perimRef[s + 1].z);
        if (zm < skipNotch.zMax && Math.abs(xm) < skipNotch.halfW && yMid >= skipNotch.yMin && yMid <= skipNotch.yMax) continue;
      }
      const a = r * stride + s; const b = a + stride; const c = b + 1; const d = a + 1;
      if (!flipWinding) indices.push(a, d, b, b, d, c); else indices.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function buildEndCapWall(sideSign, sx, r, y0, y1, arcSegs = 64) {
  const pos = []; const nor = []; const uv = []; const idx = [];
  const a0 = sideSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
  const a1 = sideSign > 0 ? -Math.PI * 0.5 : -Math.PI * 1.5;
  for (let iy = 0; iy <= 2; iy++) {
    const y = y0 + (y1 - y0) * (iy / 2);
    for (let i = 0; i <= arcSegs; i++) {
      const t = i / arcSegs; const a = a0 + (a1 - a0) * t;
      pos.push(sideSign * sx + r * Math.cos(a), y, r * Math.sin(a));
      nor.push(Math.cos(a), 0, Math.sin(a));
      uv.push((t * Math.PI * r) / UV_SCALE, y / UV_SCALE);
    }
  }
  const stride = arcSegs + 1;
  for (let iy = 0; iy < 2; iy++) for (let i = 0; i < arcSegs; i++) {
    const a = iy * stride + i; const b = a + stride; const c = b + 1; const d = a + 1;
    idx.push(a, d, b, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

function buildTunnelWallFromPoints(pts2d, zFront, zBack, flip = false) {
  const pos = []; const uv = []; const idx = []; let perim = 0;
  for (let i = 0; i < pts2d.length; i++) {
    const p = pts2d[i];
    if (i > 0) perim += Math.hypot(p.x - pts2d[i - 1].x, p.y - pts2d[i - 1].y);
    pos.push(p.x, p.y, zFront); uv.push(perim / UV_SCALE, 0);
    pos.push(p.x, p.y, zBack); uv.push(perim / UV_SCALE, Math.abs(zBack - zFront) / UV_SCALE);
  }
  for (let i = 0; i < pts2d.length - 1; i++) {
    const a = i * 2; const b = a + 1; const c = a + 3; const d = a + 2;
    if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}

function buildStadiumHeightfield(Ain, Bin, evalY, opts = {}) {
  const nx = opts.nx ?? 112; const nz = opts.nz ?? 52; const flipNormal = opts.flipNormal ?? false;
  const sx = Math.max(0, Ain - Bin);
  const zHalf = (x) => Math.abs(x) <= sx ? Bin : Math.sqrt(Math.max(0, Bin * Bin - Math.pow(Math.min(Bin, Math.abs(x) - sx), 2)));
  const pos = []; const uv = []; const idx = [];
  for (let ix = 0; ix <= nx; ix++) {
    const x = Math.sin((ix / nx - 0.5) * Math.PI) * Ain;
    const zh = Math.max(1e-3, zHalf(x));
    for (let iz = 0; iz <= nz; iz++) {
      const z = ((iz / nz) * 2 - 1) * zh;
      pos.push(x, evalY(x, z, zh), z);
      uv.push((x + Ain) / UV_SCALE, (z + Bin) / UV_SCALE);
    }
  }
  const stride = nz + 1;
  for (let ix = 0; ix < nx; ix++) for (let iz = 0; iz < nz; iz++) {
    const a = ix * stride + iz; const b = a + stride; const c = b + 1; const d = a + 1;
    if (!flipNormal) idx.push(a, d, b, b, d, c); else idx.push(a, b, d, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}

function applyVertexOcc(geo, occFn) {
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const o = clamp(occFn(pos.getX(i), pos.getY(i), pos.getZ(i)), 0, 1);
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = o;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

function createStadiumAoCollarTex(quadHalfW, quadHalfH, innerHW, innerHH, innerR, featherMm) {
  const w = 256; const h = Math.max(64, Math.round(w * (quadHalfH / quadHalfW)));
  if (typeof document === 'undefined') {
    const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1, THREE.RGBAFormat); t.needsUpdate = true; return t;
  }
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d'); const img = ctx.createImageData(w, h);
  const sx = Math.max(0, innerHW - innerR); const sy = Math.max(0, innerHH - innerR);
  for (let py = 0; py < h; py++) {
    const y = (0.5 - (py + 0.5) / h) * 2 * quadHalfH;
    for (let px = 0; px < w; px++) {
      const x = ((px + 0.5) / w - 0.5) * 2 * quadHalfW;
      const sdf = Math.hypot(Math.max(0, Math.abs(x) - sx), Math.max(0, Math.abs(y) - sy)) - innerR;
      const a = sdf >= -0.02 && sdf <= featherMm ? (sdf < 0 ? 1.0 : Math.pow(1.0 - clamp(sdf / featherMm, 0, 1), 1.85)) : 0;
      img.data[(py * w + px) * 4 + 3] = Math.round(clamp(a, 0, 1) * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; tex.needsUpdate = true; return tex;
}

export function buildWf6Case(specs = {}, materials = {}) {
  const cd = specs.case_dims_mm || {};
  const A = cd.half_width_A ?? 30.80; const B = cd.half_depth_B ?? 13.25; const H = cd.height_y ?? 41.10;
  const sx = Math.max(0, A - B); const wallT = cd.wall_thickness ?? 2.05;
  const A_in = A - wallT; const B_in = B - wallT;
  const botFillet = cd.corner_radii_mm?.bottom_edge_fillet ?? 1.35;
  const topFillet = cd.corner_radii_mm?.top_edge_fillet ?? 1.35;
  const lipChamfer = cd.corner_radii_mm?.parting_lip_chamfer ?? 0.28;
  const crownRise = Math.min(0.10, cd.stadium_crown_profile?.top_crown_rise_mm ?? 0.10);
  const ySplit = cd.lid_split_plane_y ?? 25.42; const baseTop = cd.base_height_y ?? 25.30;
  const lidStart = cd.lid_start_y ?? 25.55; const innerDeckY = cd.inner_deck_y ?? 24.25; const lidCeilingY = cd.lid_ceiling_y ?? 39.70;
  const hingeCfg = cd.hinge_geometry || {};
  const pivotPos = hingeCfg.pivot_pos_mm ?? [0.0, ySplit, -11.90];
  const notchW = hingeCfg.rear_notch_width_x ?? 13.60; const barrelW = notchW - 0.14; const notchHalfW = notchW * 0.5;
  const notchBaseY = ySplit - ((hingeCfg.rear_notch_base_drop_y ?? 1.60) - 0.12);
  const notchLidY = ySplit + (hingeCfg.rear_notch_lid_rise_y ?? 1.60);
  const bayDepth = 2.65; const maxOpenRad = (hingeCfg.open_angle_deg_max ?? 102.0) * DEG2RAD;
  const barrelR = Math.min(1.28, B + pivotPos[2] - 0.05);
  const usbX = cd.usb_c_recess?.center_mm?.[0] ?? 0.0; const usbY = cd.usb_c_recess?.center_mm?.[1] ?? 10.60;
  const usbW = cd.usb_c_recess?.outer_width_x ?? 9.10; const usbH = cd.usb_c_recess?.outer_height_y ?? 3.30;
  const usbR = cd.usb_c_recess?.corner_radius ?? 1.65; const usbDepth = cd.usb_c_recess?.recess_depth_z ?? 3.60;
  const usbWall = cd.usb_c_recess?.bezel_wall_thickness ?? 0.28;
  const tongueDims = cd.usb_c_recess?.tongue_dims_xyz_mm ?? [6.60, 0.65, 2.80];
  const pairX = cd.pairing_button_ring?.center_mm?.[0] ?? -11.20; const pairY = cd.pairing_button_ring?.center_mm?.[1] ?? 10.60;
  const pairCapR = cd.pairing_button_ring?.cap_radius_mm ?? 2.25; const pairOutR = cd.pairing_button_ring?.ring_outer_radius_mm ?? 2.52;
  const pairDepth = cd.pairing_button_ring?.ring_recess_depth_mm ?? 0.22;
  const ledX = cd.front_led?.center_mm?.[0] ?? 0.0; const ledY = cd.front_led?.center_mm?.[1] ?? 22.00;
  const ledR = (cd.front_led?.width_mm ?? 1.15) * 0.5;

  const matBody = materials.body; const matLipClean = materials.lipClean || matBody;
  const matWell = materials.innerWell || matBody; const matWellAo = materials.innerWellAo || matWell;
  const matSeam = materials.seamGroove || matWell; const matPairRing = materials.pairingRing || matSeam;
  const matPinWell = materials.pinWell || matSeam; const matHinge = materials.hingeMetal || matBody;
  const matUsbBezel = materials.usbBezel || matHinge; const matUsbTongue = materials.usbTongue || matSeam;
  const matUsbCavity = materials.usbCavity || matSeam; const matBronze = materials.bronzePin;
  const matLedOff = materials.ledOff; const matLedOn = materials.ledOn; const matLidLogo = materials.lidLogo;
  const ownedTex = [];

  const group = new THREE.Group(); group.name = 'WF6_ChargingCase';
  const baseGroup = new THREE.Group(); baseGroup.name = 'WF6_CaseBase'; group.add(baseGroup);

  const botCapGeo = new THREE.ShapeGeometry(createStadiumShape2D(A - botFillet, B - botFillet, B - botFillet, 36), 36);
  normalizeShapeUVs(botCapGeo); botCapGeo.rotateX(Math.PI / 2); botCapGeo.computeVertexNormals();
  baseGroup.add(new THREE.Mesh(botCapGeo, matBody));

  const botRings = [];
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI * 0.5; botRings.push({ y: botFillet * (1 - Math.cos(a)), inset: botFillet * (1 - Math.sin(a)), nr: Math.sin(a), ny: -Math.cos(a) }); }
  baseGroup.add(new THREE.Mesh(buildStadiumBandGeo(A, B, botRings, { straightSegs: 32, arcSegs: 64, useArcV: true }), matBody));

  const baseWallTopY = baseTop - lipChamfer;
  baseGroup.add(new THREE.Mesh(buildEndCapWall(-1, sx, B, botFillet, baseWallTopY, 64), matBody));
  baseGroup.add(new THREE.Mesh(buildEndCapWall(1, sx, B, botFillet, baseWallTopY, 64), matBody));

  const frontWallShape = new THREE.Shape();
  frontWallShape.moveTo(-sx, botFillet); frontWallShape.lineTo(sx, botFillet); frontWallShape.lineTo(sx, baseWallTopY); frontWallShape.lineTo(-sx, baseWallTopY); frontWallShape.closePath();
  const ledHole = new THREE.Path(); ledHole.absarc(ledX, ledY, ledR + 0.06, 0, Math.PI * 2, true); frontWallShape.holes.push(ledHole);
  const frontWallGeo = new THREE.ShapeGeometry(frontWallShape, 28); normalizeShapeUVs(frontWallGeo); frontWallGeo.translate(0, 0, B); frontWallGeo.computeVertexNormals();
  baseGroup.add(new THREE.Mesh(frontWallGeo, matBody));

  const ledCollarPts = [];
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2; ledCollarPts.push(new THREE.Vector2(ledX + Math.cos(a) * (ledR + 0.06), ledY + Math.sin(a) * (ledR + 0.06))); }
  baseGroup.add(new THREE.Mesh(buildTunnelWallFromPoints(ledCollarPts, B + 0.004, B - 0.24, true), matSeam));

  const ledCapGeo = new THREE.SphereGeometry(ledR + 0.05, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
  ledCapGeo.rotateX(Math.PI / 2); ledCapGeo.scale(1, 1, 0.12);
  const ledMesh = new THREE.Mesh(ledCapGeo, matLedOff); ledMesh.position.set(ledX, ledY, B - 0.16);
  baseGroup.add(ledMesh);

  const ledAoTex = createStadiumAoCollarTex(ledR + 0.48, ledR + 0.48, ledR + 0.055, ledR + 0.055, ledR + 0.055, 0.36); ownedTex.push(ledAoTex);
  materials.ledAo.map = ledAoTex; materials.ledAo.needsUpdate = true;
  const ledAoMesh = new THREE.Mesh(new THREE.PlaneGeometry((ledR + 0.48) * 2, (ledR + 0.48) * 2), materials.ledAo);
  ledAoMesh.position.set(ledX, ledY, B + 0.010); ledAoMesh.renderOrder = 2; baseGroup.add(ledAoMesh);

  const rFillet = 0.08;
  const rearWallShape = new THREE.Shape();
  rearWallShape.moveTo(-sx, botFillet); rearWallShape.lineTo(sx, botFillet); rearWallShape.lineTo(sx, baseWallTopY);
  rearWallShape.lineTo(notchHalfW + rFillet, baseWallTopY); rearWallShape.quadraticCurveTo(notchHalfW, baseWallTopY, notchHalfW, baseWallTopY - rFillet);
  rearWallShape.lineTo(notchHalfW, notchBaseY + rFillet); rearWallShape.quadraticCurveTo(notchHalfW, notchBaseY, notchHalfW - rFillet, notchBaseY);
  rearWallShape.lineTo(-(notchHalfW - rFillet), notchBaseY); rearWallShape.quadraticCurveTo(-notchHalfW, notchBaseY, -notchHalfW, notchBaseY + rFillet);
  rearWallShape.lineTo(-notchHalfW, baseWallTopY - rFillet); rearWallShape.quadraticCurveTo(-notchHalfW, baseWallTopY, -(notchHalfW + rFillet), baseWallTopY);
  rearWallShape.lineTo(-sx, baseWallTopY); rearWallShape.closePath();
  rearWallShape.holes.push(new THREE.Path(createStadiumPath2D(usbW * 0.5, usbH * 0.5, usbR, 36).getPoints(96).map((p) => new THREE.Vector2(p.x - usbX, p.y + usbY)).reverse()));
  const pairHole = new THREE.Path(); pairHole.absarc(-pairX, pairY, pairOutR + 0.09, 0, Math.PI * 2, true); rearWallShape.holes.push(pairHole);
  const rearWallGeo = new THREE.ShapeGeometry(rearWallShape, 64); normalizeShapeUVs(rearWallGeo); rearWallGeo.rotateY(Math.PI); rearWallGeo.translate(0, 0, -B); rearWallGeo.computeVertexNormals();
  baseGroup.add(new THREE.Mesh(rearWallGeo, matBody));

  // Recessed USB-C port (brushed stainless sleeve + cavity + 12-pin tongue + AO collar)
  const usbcGroup = new THREE.Group(); usbcGroup.position.set(usbX, usbY, -B); baseGroup.add(usbcGroup);
  const usbOuterPts = createStadiumPath2D(usbW * 0.5, usbH * 0.5, usbR, 32).getPoints(96);
  const usbInnerShape = createStadiumShape2D(usbW * 0.5 - usbWall, usbH * 0.5 - usbWall, Math.max(0.2, usbR - usbWall), 32);
  const usbInnerPts = usbInnerShape.getPoints(96);
  const bezelShape = createStadiumShape2D(usbW * 0.5, usbH * 0.5, usbR, 32);
  bezelShape.holes.push(createStadiumPath2D(usbW * 0.5 - usbWall, usbH * 0.5 - usbWall, Math.max(0.2, usbR - usbWall), 32));
  const bezelGeo = new THREE.ShapeGeometry(bezelShape, 32);
  const bp = bezelGeo.attributes.position; const buv = new Float32Array(bp.count * 2);
  for (let i = 0; i < bp.count; i++) { buv[i * 2] = (bp.getX(i) + usbW * 0.5) / usbW; buv[i * 2 + 1] = (bp.getY(i) + usbH * 0.5) / usbH; }
  bezelGeo.setAttribute('uv', new THREE.BufferAttribute(buv, 2)); bezelGeo.rotateY(Math.PI); bezelGeo.translate(0, 0, -0.008);
  usbcGroup.add(new THREE.Mesh(bezelGeo, matUsbBezel));

  const sleevePts = usbInnerPts.map((p) => new THREE.Vector2(-p.x, p.y));
  const sleeveGeo = buildTunnelWallFromPoints(sleevePts, -0.008, usbDepth * 0.84, true);
  const suv = sleeveGeo.attributes.uv; for (let i = 0; i < suv.count; i++) suv.setXY(i, suv.getX(i) * 8.0, suv.getY(i) * 10.0); suv.needsUpdate = true;
  usbcGroup.add(new THREE.Mesh(sleeveGeo, matUsbBezel));
  usbcGroup.add(new THREE.Mesh(buildTunnelWallFromPoints(sleevePts, usbDepth * 0.82, usbDepth, true), matUsbCavity));
  const cavBackGeo = new THREE.ShapeGeometry(usbInnerShape, 32); cavBackGeo.rotateY(Math.PI); cavBackGeo.translate(0, 0, usbDepth);
  usbcGroup.add(new THREE.Mesh(cavBackGeo, matUsbCavity));

  const outerFlangePts = usbOuterPts.map((p) => new THREE.Vector2(-p.x, p.y));
  usbcGroup.add(new THREE.Mesh(buildTunnelWallFromPoints(outerFlangePts, 0.02, 0.25, true), matSeam));
  const usbAoTex = createStadiumAoCollarTex(usbW * 0.5 + 0.68, usbH * 0.5 + 0.68, usbW * 0.5 + 0.02, usbH * 0.5 + 0.02, usbR + 0.02, 0.55); ownedTex.push(usbAoTex);
  materials.usbAo.map = usbAoTex; materials.usbAo.needsUpdate = true;
  const usbAoMesh = new THREE.Mesh(new THREE.PlaneGeometry((usbW * 0.5 + 0.68) * 2, (usbH * 0.5 + 0.68) * 2), materials.usbAo);
  usbAoMesh.rotation.y = Math.PI; usbAoMesh.position.set(0, 0, -0.012); usbAoMesh.renderOrder = 2; usbcGroup.add(usbAoMesh);

  const tongueGeo = new THREE.ExtrudeGeometry(createStadiumShape2D(tongueDims[0] * 0.5, tongueDims[1] * 0.5, tongueDims[1] * 0.42, 16), { depth: tongueDims[2], bevelEnabled: true, bevelSegments: 3, bevelSize: 0.06, bevelThickness: 0.06, curveSegments: 16 });
  tongueGeo.translate(0, 0, 0.65);
  const tp = tongueGeo.attributes.position; const tuv = new Float32Array(tp.count * 2);
  for (let i = 0; i < tp.count; i++) { tuv[i * 2] = (tp.getX(i) + tongueDims[0] * 0.5) / tongueDims[0]; tuv[i * 2 + 1] = clamp((tp.getZ(i) - 0.60) / 0.85, 0, 1); }
  tongueGeo.setAttribute('uv', new THREE.BufferAttribute(tuv, 2));
  usbcGroup.add(new THREE.Mesh(tongueGeo, matUsbTongue));

  // Pairing button ring (96-seg machined chamfer + resin cap)
  const pairGroup = new THREE.Group(); pairGroup.position.set(pairX, pairY, -B); baseGroup.add(pairGroup);
  const pairBacking = new THREE.Mesh(new THREE.CircleGeometry(pairOutR + 0.02, 64), matPairRing);
  pairBacking.rotation.y = Math.PI; pairBacking.position.z = pairDepth; pairGroup.add(pairBacking);
  const outerRingPts = []; for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2; outerRingPts.push(new THREE.Vector2(Math.cos(a) * pairOutR, Math.sin(a) * pairOutR)); }
  pairGroup.add(new THREE.Mesh(buildTunnelWallFromPoints(outerRingPts, 0.03, pairDepth, false), matPairRing));
  const rimChamfGeo = new THREE.LatheGeometry([new THREE.Vector2(pairOutR, 0.045), new THREE.Vector2(pairOutR + 0.03, 0.015), new THREE.Vector2(pairOutR + 0.095, 0.0)], 64);
  rimChamfGeo.rotateX(Math.PI / 2); rimChamfGeo.computeVertexNormals();
  pairGroup.add(new THREE.Mesh(rimChamfGeo, matLipClean));
  const pairAoTex = createStadiumAoCollarTex(pairOutR + 0.44, pairOutR + 0.44, pairOutR + 0.03, pairOutR + 0.03, pairOutR + 0.03, 0.36); ownedTex.push(pairAoTex);
  materials.pairAo.map = pairAoTex; materials.pairAo.needsUpdate = true;
  const pairAoMesh = new THREE.Mesh(new THREE.PlaneGeometry((pairOutR + 0.44) * 2, (pairOutR + 0.44) * 2), materials.pairAo);
  pairAoMesh.rotation.y = Math.PI; pairAoMesh.position.set(0, 0, -0.011); pairAoMesh.renderOrder = 2; pairGroup.add(pairAoMesh);
  const capGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0, 0.002), new THREE.Vector2(pairCapR - 0.14, 0.002), new THREE.Vector2(pairCapR - 0.075, 0.012),
    new THREE.Vector2(pairCapR - 0.025, 0.038), new THREE.Vector2(pairCapR, 0.072), new THREE.Vector2(pairCapR, pairDepth - 0.01), new THREE.Vector2(0, pairDepth - 0.01),
  ], 64);
  capGeo.rotateX(Math.PI / 2); capGeo.computeVertexNormals();
  pairGroup.add(new THREE.Mesh(capGeo, matBody));

  // Parting lips, seam backing strip & rim shelf
  const baseLipRings = [];
  for (let i = 0; i <= 4; i++) { const a = (i / 4) * Math.PI * 0.5; baseLipRings.push({ y: baseWallTopY + lipChamfer * Math.sin(a), inset: lipChamfer * (1 - Math.cos(a)), nr: Math.cos(a), ny: Math.sin(a) }); }
  baseGroup.add(new THREE.Mesh(buildStadiumBandGeo(A, B, baseLipRings, { straightSegs: 40, arcSegs: 64, useArcV: true, skipNotch: { halfW: notchHalfW, zMax: -B + 1.0, yMin: notchBaseY - 0.5, yMax: baseTop + 0.5 } }), matLipClean));
  baseGroup.add(new THREE.Mesh(buildStadiumBandGeo(A, B, [{ y: innerDeckY + 0.1, inset: 0.65, nr: 1, ny: 0 }, { y: baseTop - 0.015, inset: 0.65, nr: 1, ny: 0 }], { straightSegs: 40, arcSegs: 64, skipNotch: { halfW: notchHalfW, zMax: -B + 2.8, yMin: notchBaseY - 1.0, yMax: baseTop + 1.0 } }), matSeam));
  const closedSeamStrip = new THREE.Mesh(buildStadiumBandGeo(A, B, [{ y: baseTop - 0.015, inset: 0.292, nr: 1, ny: 0 }, { y: lidStart + 0.015, inset: 0.292, nr: 1, ny: 0 }], { straightSegs: 40, arcSegs: 64, skipNotch: { halfW: notchHalfW, zMax: -B + 1.0, yMin: notchBaseY - 0.5, yMax: lidStart + 0.5 } }), matSeam);
  baseGroup.add(closedSeamStrip);
  baseGroup.add(new THREE.Mesh(buildNotchedStadiumRimRing(A - lipChamfer, B - lipChamfer, A_in, B_in, baseTop, true, notchHalfW, bayDepth - lipChamfer, 64), matLipClean));
  const baseInnerRimGeo = buildStadiumBandGeo(A_in, B_in, [{ y: innerDeckY, inset: 0, nr: -1, ny: 0 }, { y: baseTop - 0.14, inset: 0, nr: -1, ny: 0 }], { straightSegs: 28, arcSegs: 48, flipWinding: true, skipNotch: { halfW: notchHalfW + 0.5, zMax: -B_in + 0.5, yMin: innerDeckY - 0.5, yMax: baseTop + 0.5 } });
  applyVertexOcc(baseInnerRimGeo, (_x, y) => 0.72 + 0.14 * clamp((y - innerDeckY) / Math.max(0.1, baseTop - 0.14 - innerDeckY), 0, 1));
  baseGroup.add(new THREE.Mesh(baseInnerRimGeo, matWellAo));
  baseGroup.add(new THREE.Mesh(buildStadiumBandGeo(A_in, B_in, [{ y: baseTop - 0.14, inset: 0, nr: -1, ny: 0 }, { y: baseTop - 0.04, inset: -0.05, nr: -0.7, ny: 0.7 }, { y: baseTop, inset: -0.14, nr: 0, ny: 1 }], { straightSegs: 28, arcSegs: 48, flipWinding: true, useArcV: true, skipNotch: { halfW: notchHalfW + 0.5, zMax: -B_in + 0.5, yMin: innerDeckY - 0.5, yMax: baseTop + 0.5 } }), matLipClean));

  // Sculpted twin peanut wells + 4 bronze charging pogo pins (zero tray GLB!)
  const wellCenterX = 13.8; const wellRx = 10.4; const wellRz = 8.4;
  const alcCenterX = 21.5; const alcCenterZ = 0.8; const alcRx = 6.2; const alcRz = 6.0;
  const mainWellDepth = 12.6; const alcDepth = 10.0;
  const smoothBowl = (u, depth) => u >= 1.0 ? 0 : depth * (1.0 - smoothstep(0.68, 1.0, u)) * (0.32 + 0.68 * Math.sqrt(Math.max(0, 1.0 - 0.76 * u * u)));
  const evalSingleWell = (x, z, sxSign) => Math.min(mainWellDepth, smax(smoothBowl(Math.hypot((x - sxSign * wellCenterX) / wellRx, z / wellRz), mainWellDepth), smoothBowl(Math.hypot((x - sxSign * alcCenterX) / alcRx, (z - alcCenterZ) / alcRz), alcDepth), 0.85));
  const evalWellY = (x, z) => { let y = innerDeckY - Math.max(evalSingleWell(x, z, -1), evalSingleWell(x, z, 1)); if (z < -B_in + 0.65) y = Math.max(y, innerDeckY - 0.05); return y; };
  const trayGeo = buildStadiumHeightfield(A_in, B_in, evalWellY, { nx: 120, nz: 56 });
  const pinCoords = [[-7.2, -1.75], [-7.2, 1.55], [7.2, -1.75], [7.2, 1.55]];
  applyVertexOcc(trayGeo, (x, y, z) => {
    const df = clamp((innerDeckY - y) / mainWellDepth, 0, 1);
    let occ = 1.0 - 0.28 * Math.pow(df, 0.72);
    const dEdge = clamp(Math.hypot(Math.max(0, Math.abs(x) - Math.max(0, A_in - B_in)), z) / B_in, 0, 1);
    occ *= 1.0 - 0.14 * smoothstep(0.86, 1.0, dEdge) * (1.0 - df);
    for (const [px, pz] of pinCoords) { const dp = Math.hypot(x - px, z - pz); if (dp < 2.2) occ *= 0.74 + 0.26 * smoothstep(0.85, 2.2, dp); }
    return occ;
  });
  baseGroup.add(new THREE.Mesh(trayGeo, matWellAo));

  for (const [px, pz] of pinCoords) {
    const py = evalWellY(px, pz); const eps = 0.25;
    const nrm = new THREE.Vector3(-(evalWellY(px + eps, pz) - evalWellY(px - eps, pz)) / (2 * eps), 1, -(evalWellY(px, pz + eps) - evalWellY(px, pz - eps)) / (2 * eps)).normalize();
    const pg = new THREE.Group(); pg.position.set(px, py, pz); pg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), nrm);
    const wr = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 1.08, 0.26, 20), matPinWell); wr.position.y = -0.02; pg.add(wr);
    const pm = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.42, 8, 16), matBronze); pm.position.y = 0.22; pg.add(pm);
    baseGroup.add(pg);
  }

  // Flush satin brushed-metal barrel hinge & sealed pocket bay
  const bayBackZ = -B + bayDepth; const bayWallH = baseTop - notchBaseY;
  const bayLeft = new THREE.Mesh(new THREE.PlaneGeometry(bayDepth + 0.04, bayWallH + 0.16), matSeam);
  bayLeft.rotation.y = Math.PI / 2; bayLeft.position.set(-notchHalfW - 0.02, notchBaseY + bayWallH * 0.5 - 0.04, -B + bayDepth * 0.5 + 0.14); baseGroup.add(bayLeft);
  const bayRight = new THREE.Mesh(new THREE.PlaneGeometry(bayDepth + 0.04, bayWallH + 0.16), matSeam);
  bayRight.rotation.y = -Math.PI / 2; bayRight.position.set(notchHalfW + 0.02, notchBaseY + bayWallH * 0.5 - 0.04, -B + bayDepth * 0.5 + 0.14); baseGroup.add(bayRight);
  const bayFloor = new THREE.Mesh(new THREE.BoxGeometry(notchW + 0.36, 0.40, bayDepth), matSeam);
  bayFloor.position.set(0, notchBaseY - 0.38, -B + bayDepth * 0.5 + 0.14); baseGroup.add(bayFloor);
  const bayBack = new THREE.Mesh(new THREE.PlaneGeometry(notchW + 1.02, bayWallH + 0.36), matSeam);
  bayBack.rotation.y = Math.PI; bayBack.position.set(0, notchBaseY + bayWallH * 0.5 - 0.12, bayBackZ); baseGroup.add(bayBack);
  const bayInner = new THREE.Mesh(new THREE.BoxGeometry(notchW + 0.94, baseTop - innerDeckY + 0.05, 0.56), matWell);
  bayInner.position.set(0, 0.5 * (innerDeckY + baseTop), bayBackZ + 0.28); baseGroup.add(bayInner);

  const barrelGeo = new THREE.CylinderGeometry(barrelR, barrelR, notchW + 0.08, 64, 1, true);
  barrelGeo.rotateZ(Math.PI / 2); barrelGeo.computeVertexNormals();
  const barrel = new THREE.Mesh(barrelGeo, matHinge); barrel.position.set(pivotPos[0], pivotPos[1], pivotPos[2]); baseGroup.add(barrel);
  const capGeoHinge = new THREE.CircleGeometry(barrelR - 0.02, 32);
  for (const s of [-1, 1]) {
    const ec = new THREE.Mesh(capGeoHinge, matSeam); ec.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    ec.position.set(s * (notchHalfW - 0.01), pivotPos[1], pivotPos[2]); baseGroup.add(ec);
  }

  // Lid pivot & articulated lid shell (37.8% lid ratio, flat top deck, smooth gull-wing domes)
  const lidPivot = new THREE.Group(); lidPivot.position.set(pivotPos[0], pivotPos[1], pivotPos[2]); group.add(lidPivot);
  const lidInner = new THREE.Group(); lidInner.position.set(-pivotPos[0], -pivotPos[1], -pivotPos[2]); lidPivot.add(lidInner);

  const lidWallBotY = lidStart + lipChamfer; const lidWallTopY = H - topFillet;
  const lidLipRings = [];
  for (let i = 0; i <= 4; i++) { const a = (i / 4) * Math.PI * 0.5; lidLipRings.push({ y: lidStart + lipChamfer * (1 - Math.cos(a)), inset: lipChamfer * (1 - Math.sin(a)), nr: Math.sin(a), ny: -Math.cos(a) }); }
  lidInner.add(new THREE.Mesh(buildStadiumBandGeo(A, B, lidLipRings, { straightSegs: 40, arcSegs: 64, useArcV: true, skipNotch: { halfW: notchHalfW, zMax: -B + 1.0, yMin: lidStart - 0.5, yMax: notchLidY + 0.5 } }), matLipClean));
  lidInner.add(new THREE.Mesh(buildEndCapWall(-1, sx, B, lidWallBotY, lidWallTopY, 64), matBody));
  lidInner.add(new THREE.Mesh(buildEndCapWall(1, sx, B, lidWallBotY, lidWallTopY, 64), matBody));

  const lidFrontShape = new THREE.Shape();
  lidFrontShape.moveTo(-sx, lidWallBotY); lidFrontShape.lineTo(sx, lidWallBotY); lidFrontShape.lineTo(sx, lidWallTopY); lidFrontShape.lineTo(-sx, lidWallTopY); lidFrontShape.closePath();
  const lidFrontGeo = new THREE.ShapeGeometry(lidFrontShape, 20); normalizeShapeUVs(lidFrontGeo); lidFrontGeo.translate(0, 0, B); lidFrontGeo.computeVertexNormals();
  lidInner.add(new THREE.Mesh(lidFrontGeo, matBody));

  const lidRearShape = new THREE.Shape();
  lidRearShape.moveTo(-sx, lidWallBotY); lidRearShape.lineTo(-(notchHalfW + rFillet), lidWallBotY);
  lidRearShape.quadraticCurveTo(-notchHalfW, lidWallBotY, -notchHalfW, lidWallBotY + rFillet);
  lidRearShape.lineTo(-notchHalfW, notchLidY - rFillet); lidRearShape.quadraticCurveTo(-notchHalfW, notchLidY, -(notchHalfW - rFillet), notchLidY);
  lidRearShape.lineTo(notchHalfW - rFillet, notchLidY); lidRearShape.quadraticCurveTo(notchHalfW, notchLidY, notchHalfW, notchLidY - rFillet);
  lidRearShape.lineTo(notchHalfW, lidWallBotY + rFillet); lidRearShape.quadraticCurveTo(notchHalfW, lidWallBotY, notchHalfW + rFillet, lidWallBotY);
  lidRearShape.lineTo(sx, lidWallBotY); lidRearShape.lineTo(sx, lidWallTopY); lidRearShape.lineTo(-sx, lidWallTopY); lidRearShape.closePath();
  const lidRearGeo = new THREE.ShapeGeometry(lidRearShape, 64); normalizeShapeUVs(lidRearGeo); lidRearGeo.rotateY(Math.PI); lidRearGeo.translate(0, 0, -B); lidRearGeo.computeVertexNormals();
  lidInner.add(new THREE.Mesh(lidRearGeo, matBody));

  const lidBayTop = new THREE.Mesh(new THREE.PlaneGeometry(notchW + 0.04, bayDepth), matSeam);
  lidBayTop.rotation.x = Math.PI / 2; lidBayTop.position.set(0, notchLidY, -B + bayDepth * 0.5); lidInner.add(lidBayTop);
  const lidHingeTab = new THREE.Mesh(new THREE.BoxGeometry(barrelW - 0.14, 1.25, 1.08), matHinge);
  lidHingeTab.position.set(0, pivotPos[1] + 0.85, pivotPos[2] + 0.62); lidInner.add(lidHingeTab);

  const topFilletRings = [];
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI * 0.5; topFilletRings.push({ y: lidWallTopY + topFillet * Math.sin(a), inset: topFillet * (1 - Math.cos(a)), nr: Math.cos(a), ny: Math.sin(a) }); }
  lidInner.add(new THREE.Mesh(buildStadiumBandGeo(A, B, topFilletRings, { straightSegs: 32, arcSegs: 64, useArcV: true }), matBody));

  const topDeckA = A - topFillet; const topDeckB = B - topFillet; const topDeckSx = Math.max(0, topDeckA - topDeckB);
  const evalTopDeckY = (x, z) => H + crownRise * (1.0 - smoothstep(0.0, 1.0, clamp(Math.hypot(Math.max(0, Math.abs(x) - topDeckSx), z) / topDeckB, 0, 1)));
  const topDeckGeo = buildStadiumHeightfield(topDeckA, topDeckB, evalTopDeckY, { nx: 96, nz: 44 });
  const tpp = topDeckGeo.attributes.position; const tnn = topDeckGeo.attributes.normal;
  for (let i = 0; i < tpp.count; i++) {
    const b = smoothstep(0.84, 1.0, Math.hypot(Math.max(0, Math.abs(tpp.getX(i)) - topDeckSx), tpp.getZ(i)) / topDeckB);
    if (b > 0) { const nx = tnn.getX(i) * (1 - b); const ny = tnn.getY(i) * (1 - b) + b; const nz = tnn.getZ(i) * (1 - b); const iv = 1 / (Math.hypot(nx, ny, nz) || 1); tnn.setXYZ(i, nx * iv, ny * iv, nz * iv); }
  }
  tnn.needsUpdate = true;
  lidInner.add(new THREE.Mesh(topDeckGeo, matBody));

  const wmGeo = new THREE.PlaneGeometry(cd.top_wordmark?.width_mm ?? 17.5, cd.top_wordmark?.height_mm ?? 3.4, 12, 3);
  wmGeo.rotateX(-Math.PI / 2);
  const wmp = wmGeo.attributes.position;
  for (let i = 0; i < wmp.count; i++) wmp.setY(i, evalTopDeckY(wmp.getX(i), wmp.getZ(i)) + 0.04);
  wmGeo.computeVertexNormals();
  const logoMesh = new THREE.Mesh(wmGeo, matLidLogo); logoMesh.renderOrder = 3; lidInner.add(logoMesh);

  const lidWallT = cd.inner_lid_liner?.wall_thickness ?? 1.95;
  const lidA_in = A - lidWallT; const lidB_in = B - lidWallT;
  lidInner.add(new THREE.Mesh(buildNotchedStadiumRimRing(A - lipChamfer, B - lipChamfer, lidA_in, lidB_in, lidStart, false, notchHalfW, bayDepth - lipChamfer, 64), matLipClean));
  const lidInnerRimGeo = buildStadiumBandGeo(lidA_in, lidB_in, [{ y: lidStart + 0.14, inset: 0, nr: -1, ny: 0 }, { y: lidStart + 1.05, inset: 0, nr: -1, ny: 0 }], { straightSegs: 28, arcSegs: 48, flipWinding: true, skipNotch: { halfW: notchHalfW + 0.5, zMax: -lidB_in + 0.5, yMin: lidStart - 0.5, yMax: lidStart + 1.5 } });
  applyVertexOcc(lidInnerRimGeo, (_x, y) => 0.86 - 0.14 * clamp((y - (lidStart + 0.14)) / 0.91, 0, 1));
  lidInner.add(new THREE.Mesh(lidInnerRimGeo, matWellAo));
  lidInner.add(new THREE.Mesh(buildStadiumBandGeo(lidA_in, lidB_in, [{ y: lidStart, inset: -0.14, nr: 0, ny: -1 }, { y: lidStart + 0.04, inset: -0.05, nr: -0.7, ny: -0.7 }, { y: lidStart + 0.14, inset: 0, nr: -1, ny: 0 }], { straightSegs: 28, arcSegs: 48, flipWinding: true, useArcV: true, skipNotch: { halfW: notchHalfW + 0.5, zMax: -lidB_in + 0.5, yMin: lidStart - 0.5, yMax: lidStart + 1.5 } }), matLipClean));
  const lidBayInner = new THREE.Mesh(new THREE.BoxGeometry(notchW + 0.94, 1.02, 0.56), matWell);
  lidBayInner.position.set(0, lidStart + 0.51, bayBackZ + 0.28); lidInner.add(lidBayInner);

  const dCx = 13.8; const dRad = [12.5, 11.2, 8.8]; const lidDeckY = lidStart + 0.95;
  const maxDomeRise = Math.max(8.5, lidCeilingY - lidDeckY - 0.15);
  const smoothDome = (u) => u >= 1.0 ? 0 : maxDomeRise * (1.0 - smoothstep(0.58, 1.0, u)) * (0.28 + 0.72 * Math.sqrt(Math.max(0, 1.0 - 0.72 * u * u)));
  const evalLidCeilingY = (x, z) => {
    const combined = smax(smoothDome(Math.hypot((x + dCx) / dRad[0], z / dRad[2])), smoothDome(Math.hypot((x - dCx) / dRad[0], z / dRad[2])), 1.25);
    const vSpread = Math.exp(-Math.pow(x / 4.4, 2)) * (0.42 + 0.58 * smoothstep(1.5, 9.0, Math.abs(z)));
    return lidDeckY + Math.max(0, combined - 3.2 * vSpread * smoothstep(0.0, 4.5, combined));
  };
  const lidLinerGeo = buildStadiumHeightfield(lidA_in, lidB_in, evalLidCeilingY, { nx: 120, nz: 56, flipNormal: true });
  applyVertexOcc(lidLinerGeo, (x, y, z) => {
    const rf = clamp((y - lidDeckY) / maxDomeRise, 0, 1);
    let occ = 1.0 - 0.26 * Math.pow(rf, 0.72);
    occ *= 1.0 - 0.12 * Math.exp(-Math.pow(x / 3.8, 2)) * smoothstep(2.0, 9.0, Math.abs(z));
    const dEdge = clamp(Math.hypot(Math.max(0, Math.abs(x) - Math.max(0, lidA_in - lidB_in)), z) / lidB_in, 0, 1);
    occ *= 1.0 - 0.14 * smoothstep(0.86, 1.0, dEdge) * (1.0 - rf);
    return occ;
  });
  lidInner.add(new THREE.Mesh(lidLinerGeo, matWellAo));

  // Seated earbud anchor groups inside the cradle tray (mm coordinates)
  const anchors = [
    { side: 'L', pos: [-14.2, 24.4, 0.0], rot: [-1.57, 0.0, -1.50] },
    { side: 'R', pos: [14.2, 24.4, 0.0], rot: [-1.57, 0.0, 1.50] },
  ].map((a) => {
    const node = new THREE.Group();
    node.name = `WF6_Seat_${a.side}`;
    node.position.set(a.pos[0], a.pos[1], a.pos[2]);
    node.rotation.set(a.rot[0], a.rot[1], a.rot[2], 'XYZ');
    baseGroup.add(node);
    return { side: a.side, node, y: a.pos[1], bud: null };
  });

  group.updateMatrixWorld(true);
  const initBox = new THREE.Box3().setFromObject(group);
  if (Math.abs(initBox.min.y) > 1e-4) group.position.y -= initBox.min.y;

  function setLidAngle(rad = 0) {
    const clamped = clamp(Number.isFinite(rad) ? rad : 0, 0, maxOpenRad);
    lidPivot.rotation.x = -clamped;
    const retract = smoothstep(0.0, 0.04, clamped);
    closedSeamStrip.position.y = -0.36 * retract;
    closedSeamStrip.visible = retract < 0.99;
    lidPivot.updateMatrixWorld(true);
  }

  return {
    group,
    lidPivot,
    ledMesh,
    anchors,
    setLidAngle,
    dispose() { for (const t of ownedTex) t.dispose(); },
  };
}
