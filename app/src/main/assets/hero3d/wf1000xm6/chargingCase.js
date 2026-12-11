import * as THREE from 'three';
import { WF6_CASE } from './dimensions.js';
import { buildLoftedMeshGeometry, buildStadiumLookup, weldSeamNormals } from './geometryUtils.js';

function createStadiumShape2D(A, B, segs = 32) {
  const shape = new THREE.Shape();
  const r = Math.min(A, B);
  const sx = Math.max(0, A - r);
  shape.moveTo(-sx, -r);
  shape.lineTo(sx, -r);
  shape.absarc(sx, 0, r, -Math.PI / 2, Math.PI / 2, false, segs);
  shape.lineTo(-sx, r);
  shape.absarc(-sx, 0, r, Math.PI / 2, (Math.PI * 3) / 2, false, segs);
  return shape;
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const quintic = (t) => t * t * t * (t * (t * 6 - 15) + 10);

function mountTrayTemplate(holder, trayTemplate, mats, C) {
  while (holder.children.length) holder.remove(holder.children[0]);
  const trayClone = trayTemplate.clone();
  trayClone.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry = o.geometry.clone();
    o.geometry.computeVertexNormals();
    const col = o.geometry.getAttribute('color');
    const vCount = o.geometry.getAttribute('position').count;
    const occ = new Float32Array(vCount);
    if (col) {
      for (let i = 0; i < vCount; i++) occ[i] = 1 - col.getX(i);
      o.geometry.deleteAttribute('color');
    }
    o.geometry.setAttribute('aOcc', new THREE.BufferAttribute(occ, 1));
    o.material = mats.caseDeck;
  });
  trayClone.position.set(0, C.trayShiftY, 0);
  trayClone.scale.set(3.00 / 3.08, 1.0, 1.24 / 1.325);
  holder.add(trayClone);

  // Recessed metallic gold charging pins inside left & right cradle wells (sony_gallery_06 / 12)
  for (const xSign of [-1, 1]) {
    for (const [dx, dz] of [[-0.09, -0.22], [0.09, -0.22]]) {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.12, 16), mats.gold);
      pin.position.set(1.48 * xSign + dx, 1.90, dz);
      holder.add(pin);
    }
  }
}

function smoothPerimeterNormals(geo, ringCount, segCount, passes = 2) {
  const norm = geo.attributes.normal;
  const stride = segCount + 1;
  const tmp = new Float32Array(norm.count * 3);
  for (let p = 0; p < passes; p++) {
    for (let r = 0; r <= ringCount; r++) {
      for (let s = 0; s <= segCount; s++) {
        const sPrev = s === 0 ? segCount - 1 : s - 1;
        const sNext = s === segCount ? 1 : s + 1;
        const i0 = r * stride + sPrev;
        const i1 = r * stride + s;
        const i2 = r * stride + sNext;
        const nx = norm.getX(i0) * 0.25 + norm.getX(i1) * 0.50 + norm.getX(i2) * 0.25;
        const ny = norm.getY(i0) * 0.25 + norm.getY(i1) * 0.50 + norm.getY(i2) * 0.25;
        const nz = norm.getZ(i0) * 0.25 + norm.getZ(i1) * 0.50 + norm.getZ(i2) * 0.25;
        const len = Math.hypot(nx, ny, nz) || 1;
        tmp[i1 * 3] = nx / len;
        tmp[i1 * 3 + 1] = ny / len;
        tmp[i1 * 3 + 2] = nz / len;
      }
    }
    for (let i = 0; i < norm.count; i++) norm.setXYZ(i, tmp[i * 3], tmp[i * 3 + 1], tmp[i * 3 + 2]);
  }
  norm.needsUpdate = true;
}

/**
 * Builds Sony WF-1000XM6 upright flat-top/bottom monolith charging case (61.6 x 41.1 x 26.5 mm, cm units)
 * with straight uninterrupted parting seam, tiny pinhole LED, rear USB-C/button, solid hinge knuckle,
 * and deep twin-dome + V-divider open lid interior.
 */
export function createWf6ChargingCase(mats, trayTemplate = null) {
  const C = WF6_CASE;
  const spin = new THREE.Group();
  spin.name = 'WF6_CaseSpin';
  const base = new THREE.Group();
  base.name = 'WF6_CaseBase';
  spin.add(base);

  const evalOuter = buildStadiumLookup(C.A, C.B, C.B);
  const innerA = C.A - C.wall;
  const innerB = C.B - C.wall;
  const evalInner = buildStadiumLookup(innerA, innerB, innerB);
  const segCount = 240;

  // Rear hinge U-step profile (100% straight horizontal front seam with zero thumb notch)
  const seamProfileAt = (x, z) => {
    if (z >= -0.80) return { y: C.yP, gapLocal: C.gap };
    const t = clamp01((C.hingeHalfW + C.hingeRamp * 0.5 - Math.abs(x)) / C.hingeRamp);
    const q = quintic(t);
    return { y: C.yP - (C.yP - C.hingeBot) * q, gapLocal: C.gap };
  };

  // 1. Monolithic upright lower base wall + flat bottom cap (tight crisp ~0.6mm bottom chamfer)
  const yBotEnd = C.yP - C.gap * 0.5;
  const baseYs = [];
  for (let i = 0; i <= 5; i++) baseYs.push(C.bevel * Math.sin((i / 5) * Math.PI * 0.5));
  for (let i = 1; i <= 8; i++) baseYs.push(C.bevel + (yBotEnd - 0.028 - C.bevel) * (i / 8));
  baseYs.push(yBotEnd - 0.014, yBotEnd);

  const basePos = [];
  const baseUv = [];
  const baseCol = [];
  const baseIdx = [];
  const stride = segCount + 1;
  const rTopStart = baseYs.length - 3;

  for (let r = 0; r < baseYs.length; r++) {
    const yNom = baseYs[r];
    let insetBase = 0;
    if (yNom < C.bevel) {
      const k = 1 - yNom / C.bevel;
      insetBase = C.bevel * (1 - Math.sqrt(Math.max(0, 1 - k * k)));
    } else if (r >= rTopStart) {
      const frac = (r - rTopStart) / 2;
      const k = 1 - (1 - frac);
      insetBase = 0.014 * (1 - Math.sqrt(Math.max(0, 1 - k * k)));
    }
    for (let s = 0; s <= segCount; s++) {
      const u = s / segCount;
      const [px, pz] = evalOuter(u, insetBase);
      let y = yNom;
      if (yNom > 1.80) {
        const sp = seamProfileAt(px, pz);
        const yBotLocal = sp.y - sp.gapLocal * 0.5;
        if (r === baseYs.length - 1) y = yBotLocal;
        else if (r === baseYs.length - 2) y = yBotLocal - 0.008;
        else if (r === baseYs.length - 3) y = yBotLocal - 0.016;
        else {
          const sRemap = (yNom - 1.80) / (yBotEnd - 0.016 - 1.80);
          y = 1.80 + sRemap * ((yBotLocal - 0.016) - 1.80);
        }
      }
      basePos.push(px, y, pz);
      baseUv.push(u, r / (baseYs.length - 1));
      baseCol.push(0.0, 0.0, 0.0);
    }
  }
  for (let r = 0; r < baseYs.length - 1; r++) {
    for (let s = 0; s < segCount; s++) {
      const a = r * stride + s;
      const b = (r + 1) * stride + s;
      const c = (r + 1) * stride + (s + 1);
      const d = r * stride + (s + 1);
      baseIdx.push(a, b, d, b, c, d);
    }
  }
  const baseWallGeo = new THREE.BufferGeometry();
  baseWallGeo.setAttribute('position', new THREE.Float32BufferAttribute(basePos, 3));
  baseWallGeo.setAttribute('uv', new THREE.Float32BufferAttribute(baseUv, 2));
  baseWallGeo.setAttribute('color', new THREE.Float32BufferAttribute(baseCol, 3));
  baseWallGeo.setIndex(baseIdx);
  baseWallGeo.computeVertexNormals();
  weldSeamNormals(baseWallGeo, baseYs.length - 1, segCount);
  smoothPerimeterNormals(baseWallGeo, baseYs.length - 1, segCount, 3);
  base.add(new THREE.Mesh(baseWallGeo, mats.caseShell));

  const botShape = createStadiumShape2D(C.A - C.bevel + 0.002, C.B - C.bevel + 0.002, 48);
  const botCapGeo = new THREE.ShapeGeometry(botShape);
  botCapGeo.rotateX(Math.PI / 2);
  botCapGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(botCapGeo.attributes.position.count * 3), 3));
  base.add(new THREE.Mesh(botCapGeo, mats.caseShell));

  // 2. 360-degree recessed dark parting seam core following rear U-hinge
  const seamGrooveGeo = buildLoftedMeshGeometry({
    ringCount: 2,
    segCount,
    flipWinding: true,
    evalPoint: (_r, _s, u, v) => {
      const [px, pz] = evalOuter(u, 0.026);
      const sp = seamProfileAt(px, pz);
      const y = (sp.y - sp.gapLocal * 0.5 - 0.018) + v * (sp.gapLocal + 0.036);
      return [px, y, pz];
    },
  });
  weldSeamNormals(seamGrooveGeo, 2, segCount);
  base.add(new THREE.Mesh(seamGrooveGeo, mats.seamRing));

  // 3. Flush dead-front horizontal pill LED window, recessed rear USB-C port, and hairline pairing ring
  const ledWinShape = createStadiumShape2D(0.068, 0.015, 12);
  const ledMesh = new THREE.Mesh(new THREE.ShapeGeometry(ledWinShape), mats.led);
  ledMesh.position.set(0, C.yP - 0.34, C.B + 0.0022);
  ledMesh.renderOrder = 4;
  base.add(ledMesh);

  const usbcY = C.usb.y;
  const usbInnerShape = createStadiumShape2D(0.362, 0.100, 16);
  const usbOuterShape = createStadiumShape2D(0.388, 0.118, 16);
  usbOuterShape.holes.push(usbInnerShape);

  const usbRim = new THREE.Mesh(new THREE.ShapeGeometry(usbOuterShape), mats.usbcMetal);
  usbRim.rotation.y = Math.PI;
  usbRim.position.set(0, usbcY, -C.B - 0.002);
  usbRim.renderOrder = 3;
  base.add(usbRim);

  const usbVoid = new THREE.Mesh(new THREE.ShapeGeometry(usbInnerShape), mats.usbcCavity);
  usbVoid.rotation.y = Math.PI;
  usbVoid.position.set(0, usbcY, -C.B - 0.003);
  usbVoid.renderOrder = 4;
  base.add(usbVoid);

  const usbTongue = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.044), mats.usbcTongue);
  usbTongue.rotation.y = Math.PI;
  usbTongue.position.set(0, usbcY, -C.B - 0.0045);
  usbTongue.renderOrder = 5;
  base.add(usbTongue);

  const btnX = C.button.x;
  const btnRingGeo = new THREE.RingGeometry(0.148, 0.172, 48);
  btnRingGeo.rotateY(Math.PI);
  const btnGroove = new THREE.Mesh(btnRingGeo, mats.btnRing);
  btnGroove.position.set(btnX, usbcY, -C.B - 0.002);
  btnGroove.renderOrder = 3;
  base.add(btnGroove);

  const btnCapGeo = new THREE.CircleGeometry(0.149, 48);
  btnCapGeo.rotateY(Math.PI);
  btnCapGeo.translate(btnX, usbcY, -C.B - 0.001);
  btnCapGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(btnCapGeo.attributes.position.count * 3), 3));
  const btnCap = new THREE.Mesh(btnCapGeo, mats.caseShell);
  btnCap.renderOrder = 4;
  base.add(btnCap);

  // 4. Wide solid rear hinge knuckle bridging base and lid (zero light leak, sony_gallery_06 / 12)
  const hingeBaseGeo = new THREE.BoxGeometry(C.hinge.w + 0.10, C.hinge.h + 0.08, C.hinge.r * 2.4);
  hingeBaseGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(hingeBaseGeo.attributes.position.count * 3), 3));
  const hingeBase = new THREE.Mesh(hingeBaseGeo, mats.caseShell);
  hingeBase.position.set(0, C.yP - 0.16, -C.B + C.hinge.r * 1.10);
  base.add(hingeBase);

  const hingePin = new THREE.Mesh(
    new THREE.CylinderGeometry(C.hinge.r, C.hinge.r, C.hinge.w + 0.04, 32),
    mats.hingeMetal,
  );
  hingePin.rotation.z = Math.PI / 2;
  hingePin.position.set(0, C.yP - 0.02, -C.B + C.hinge.r * 0.92);
  base.add(hingePin);

  // Inner well perimeter bezel sealing base wall to cradled tray
  const deckLipGeo = buildLoftedMeshGeometry({
    ringCount: 1,
    segCount: 128,
    flipWinding: true,
    evalPoint: (_r, _s, u, v) => {
      const [px, pz] = v < 0.5 ? evalOuter(u, 0.025) : evalInner(u, 0.02);
      const yBase = pz < -0.80 && Math.abs(px) < 0.86 ? 2.45 : yBotEnd - 0.005;
      return [px, v < 0.5 ? yBase : yBotEnd - 0.03, pz];
    },
  });
  deckLipGeo.setAttribute('aOcc', new THREE.BufferAttribute(new Float32Array(deckLipGeo.attributes.position.count).fill(0.18), 1));
  base.add(new THREE.Mesh(deckLipGeo, mats.caseDeck));

  const trayHolder = new THREE.Group();
  trayHolder.name = 'WF6_H3DTray';
  if (trayTemplate) mountTrayTemplate(trayHolder, trayTemplate, mats, C);
  base.add(trayHolder);

  // 5. Articulated Upright Flat-Top Lid pivoted cleanly at (0, yP, -B)
  const lidPivot = new THREE.Group();
  lidPivot.name = 'WF6_CaseLid';
  lidPivot.position.set(0, C.yP, -C.B);
  spin.add(lidPivot);

  const lidOuter = new THREE.Group();
  lidOuter.position.set(0, -C.yP, C.B);
  lidPivot.add(lidOuter);

  const yLidStart = C.yP + C.gap * 0.5;
  const lidRings = [];
  lidRings.push({ y: yLidStart, inset: 0.014, lipStep: 0.0 });
  lidRings.push({ y: yLidStart + 0.008, inset: 0.006, lipStep: 0.008 });
  lidRings.push({ y: yLidStart + 0.016, inset: 0.0, lipStep: 0.016 });
  for (let i = 1; i <= 5; i++) {
    const f = i / 5;
    lidRings.push({ y: yLidStart + 0.016 + ((C.H - C.bevel) - (yLidStart + 0.016)) * f, inset: 0.0, wallFrac: f });
  }
  for (let i = 1; i <= 6; i++) {
    const t = i / 6;
    const ang = t * Math.PI * 0.5;
    lidRings.push({
      y: (C.H - C.bevel) + C.bevel * Math.sin(ang),
      inset: C.bevel * (1 - Math.cos(ang)),
    });
  }

  const lidGeo = buildLoftedMeshGeometry({
    ringCount: lidRings.length - 1,
    segCount,
    flipWinding: true,
    evalPoint: (r, _s, u) => {
      const cfg = lidRings[r];
      const [px, pz] = evalOuter(u, cfg.inset);
      let y = cfg.y;
      if (r <= 7) {
        const sp = seamProfileAt(px, pz);
        const drop = (sp.y + sp.gapLocal * 0.5) - yLidStart;
        if (cfg.lipStep !== undefined) {
          y = yLidStart + drop + cfg.lipStep;
        } else if (cfg.wallFrac !== undefined) {
          const blend = Math.max(0, 1 - cfg.wallFrac * 2.5);
          y = yLidStart + 0.016 + drop * blend + cfg.wallFrac * ((C.H - C.bevel) - (yLidStart + 0.016));
        }
      }
      return [px, y, pz];
    },
  });
  lidGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(lidGeo.attributes.position.count * 3), 3));
  weldSeamNormals(lidGeo, lidRings.length - 1, segCount);
  smoothPerimeterNormals(lidGeo, lidRings.length - 1, segCount, 3);
  lidOuter.add(new THREE.Mesh(lidGeo, mats.caseShell));

  const topCapShape = createStadiumShape2D(C.A - C.bevel + 0.002, C.B - C.bevel + 0.002, 48);
  const topCapGeo = new THREE.ShapeGeometry(topCapShape);
  topCapGeo.rotateX(-Math.PI / 2);
  topCapGeo.translate(0, C.H, 0);
  topCapGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(topCapGeo.attributes.position.count * 3), 3));
  lidOuter.add(new THREE.Mesh(topCapGeo, mats.caseShell));

  const logoMesh = new THREE.Mesh(new THREE.PlaneGeometry(C.logo.w, C.logo.h), mats.logoHoriz);
  logoMesh.rotation.x = -Math.PI / 2;
  logoMesh.position.set(0, C.H + 0.003, -0.02);
  logoMesh.renderOrder = 4;
  lidOuter.add(logoMesh);

  // Open-lid bottom lip bezel matching outer wall finish cleanly without perimeter hairline seam
  const lidInnerRing = buildLoftedMeshGeometry({
    ringCount: 1,
    segCount: 128,
    flipWinding: false,
    evalPoint: (_r, _s, u, v) => {
      const [x, z] = v < 0.5 ? evalOuter(u, -0.002) : evalInner(u, -0.015);
      const yStart = z < -0.80 && Math.abs(x) < 0.88 ? C.hingeBot + C.gap * 0.5 : yLidStart;
      return [x, v < 0.5 ? yStart : yLidStart, z];
    },
  });
  lidInnerRing.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(lidInnerRing.attributes.position.count * 3), 3));
  lidOuter.add(new THREE.Mesh(lidInnerRing, mats.caseShell));

  // Deep sculpted twin-dome + smooth front V-divider interior cavity (sony_gallery_05 / 06)
  const lidH = C.H - C.yP;
  const cavCeilingY = C.yP + lidH - 0.14;
  const maxCavY = C.yP + lidH - 0.04;
  const evalTongueMask = (px, pz, rimSmooth) => {
    const tZ = Math.max(0, Math.min(1, (pz + 0.12) / (innerB + 0.12)));
    const frontSmooth = tZ * tZ * (3 - 2 * tZ);
    const hw = 0.42 + 0.52 * tZ;
    return Math.exp(-(px * px) / (hw * hw)) * frontSmooth * rimSmooth;
  };
  const lidCavityDome = buildLoftedMeshGeometry({
    ringCount: 40,
    segCount: 128,
    flipWinding: false,
    evalPoint: (_r, _s, u, v) => {
      const radScale = Math.cos(Math.pow(v, 1.65) * Math.PI * 0.5);
      const yBase = yLidStart + (cavCeilingY - yLidStart) * Math.sin(Math.min(1, v * 1.24) * Math.PI * 0.5);
      const [bx, bz] = evalInner(u, -0.015);
      const px = bx * radScale;
      const pz = bz * radScale;

      const rT = Math.max(0, Math.min(1, (v - 0.12) / 0.22));
      const rimSmooth = rT * rT * (3 - 2 * rT);
      const tongueMask = evalTongueMask(px, pz, rimSmooth);
      const vDip = 0.54 * (lidH - 0.16) * tongueMask;

      const dL = (px + 1.28) * (px + 1.28) + (pz + 0.04) * (pz + 0.04);
      const dR = (px - 1.28) * (px - 1.28) + (pz + 0.04) * (pz + 0.04);
      const domeLift = 0.22 * (lidH - 0.16) * (Math.exp(-dL / 1.55) + Math.exp(-dR / 1.55)) * rimSmooth * (1.0 - tongueMask);
      const y = Math.max(yLidStart, Math.min(maxCavY, yBase - vDip + domeLift));
      return [px, y, pz];
    },
  });
  {
    const dPos = lidCavityDome.getAttribute('position');
    const dUv = lidCavityDome.getAttribute('uv');
    const dOcc = new Float32Array(dPos.count);
    for (let i = 0; i < dPos.count; i++) dOcc[i] = Math.min(0.32, 0.28 * Math.pow(dUv.getY(i), 1.5));
    lidCavityDome.setAttribute('aOcc', new THREE.BufferAttribute(dOcc, 1));
  }
  lidOuter.add(new THREE.Mesh(lidCavityDome, mats.caseLidInner));

  // 6. Seated earbud anchor slots inside open wells
  const anchors = ['L', 'R'].map((side) => {
    const xSign = side === 'L' ? -1 : 1;
    const node = new THREE.Group();
    node.name = `WF6_Seat_${side}`;
    node.position.set(C.budSeat.pos[0] * xSign, C.budSeat.pos[1], C.budSeat.pos[2]);

    const qY = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), C.budSeat.yaw * xSign);
    const qZ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), C.budSeat.roll * xSign);
    const qX = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), C.budSeat.pitch);
    node.quaternion.copy(qX).multiply(qZ).multiply(qY);

    base.add(node);
    return { side, node, y: C.budSeat.pos[1], bud: null };
  });

  return {
    root: new THREE.Group(),
    spin,
    base,
    lid: lidPivot,
    trayHolder,
    anchors,
    parts: { hingeBase, hingePin, ledMesh, btnCap, logoMesh },
    mountTray: (tmpl) => mountTrayTemplate(trayHolder, tmpl, mats, C),
  };
}
