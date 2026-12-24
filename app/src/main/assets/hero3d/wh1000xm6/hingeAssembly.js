import * as THREE from '../lib/three.module.min.js';
import {
  buildLoftedGeometry,
  clampUnitRange,
  evalSuperellipse,
  weldPolarSeamNormals,
} from "./geometryUtils.js";
import { createEarcupAssembly } from "./earcup.js";

function createUpperStemGeometry(sideSign, dims) {
  const heightSegments = 14;
  const radialSegments = 40;
  const baseRadiusX = dims.sliderRadius * dims.sliderScaleX;
  const baseRadiusZ = dims.sliderRadius * dims.sliderScaleZ;
  const cutSlope = Math.tan(dims.hingeCutTiltRadians);

  const geom = buildLoftedGeometry({
    ringCount: heightSegments,
    segmentCount: radialSegments,
    fillVertex(_r, _s, uCoord, vCoord, positions, uvs) {
      const theta = uCoord * Math.PI * 2;
      const pt = evalSuperellipse(Math.cos(theta), Math.sin(theta), baseRadiusX, baseRadiusZ, 2 / 2.6);
      const cutY = -(dims.sliderBaseExposedLength - 0.0094) - sideSign * pt.x * cutSlope * 0.85;
      positions.push(pt.x, THREE.MathUtils.lerp(0.012, cutY, vCoord), pt.y);
      uvs.push(uCoord, vCoord);
    },
  });
  weldPolarSeamNormals(geom, heightSegments, radialSegments);
  return geom;
}

function createScarfGrooveGeometry(sideSign, dims, offsetY, bandHeight = 0.0018, insetScale = 0.985) {
  const rX = dims.sliderRadius * dims.sliderScaleX * insetScale;
  const rZ = dims.sliderRadius * dims.sliderScaleZ * insetScale;
  const cutSlope = Math.tan(dims.hingeCutTiltRadians);
  const segs = 40;
  const geom = buildLoftedGeometry({
    ringCount: 2,
    segmentCount: segs,
    flipWinding: true,
    fillVertex(_r, _s, uCoord, vCoord, positions, uvs) {
      const theta = uCoord * Math.PI * 2;
      const pt = evalSuperellipse(Math.cos(theta), Math.sin(theta), rX, rZ, 2 / 2.6);
      positions.push(pt.x, -sideSign * pt.x * cutSlope * 0.85 + offsetY + (vCoord - 0.5) * bandHeight, pt.y);
      uvs.push(uCoord, vCoord);
    },
  });
  weldPolarSeamNormals(geom, 2, segs);
  return geom;
}

/**
 * 360-degree diagonal brushed stainless scarf-joint collar with fixed outward winding.
 */
function createScarfCollarGeometry(sideSign, dims) {
  const rX = dims.sliderRadius * dims.sliderScaleX * 1.012;
  const rZ = dims.sliderRadius * dims.sliderScaleZ * 1.012;
  const cutSlope = Math.tan(dims.hingeCutTiltRadians);
  const segs = 56;
  const profile = [
    { dy: -0.0090, s: 0.985 },
    { dy: -0.0078, s: 1.000 },
    { dy: 0.0, s: 1.008 },
    { dy: 0.0078, s: 1.000 },
    { dy: 0.0090, s: 0.985 },
  ];
  const geom = buildLoftedGeometry({
    ringCount: profile.length - 1,
    segmentCount: segs,
    flipWinding: true,
    fillVertex(rIdx, _s, uCoord, vCoord, positions, uvs) {
      const theta = uCoord * Math.PI * 2;
      const p = profile[rIdx];
      const pt = evalSuperellipse(Math.cos(theta), Math.sin(theta), rX * p.s, rZ * p.s, 2 / 2.6);
      positions.push(pt.x, -sideSign * pt.x * cutSlope * 0.85 + p.dy, pt.y);
      uvs.push(uCoord * 2.0, vCoord);
    },
  });
  weldPolarSeamNormals(geom, profile.length - 1, segs);
  return geom;
}

function evalLowerTonguePoint(theta, vCoord, sideSign, dims) {
  const rX = dims.sliderRadius * dims.sliderScaleX;
  const rZ = dims.sliderRadius * dims.sliderScaleZ;
  const capsuleWeight = Math.min(1, vCoord / 0.30);
  const smoothCapsule = capsuleWeight * capsuleWeight * (3 - 2 * capsuleWeight);
  const tipRoundFactor = vCoord > 0.88 ? Math.sqrt(Math.max(0, 1 - Math.pow((vCoord - 0.88) / 0.12, 2))) : 1;
  const halfX = THREE.MathUtils.lerp(rX, dims.yokeTongueThicknessX / 2, smoothCapsule) * tipRoundFactor;
  const halfZ = THREE.MathUtils.lerp(rZ, dims.yokeTongueWidthZ / 2, smoothCapsule) * tipRoundFactor;
  const pt = evalSuperellipse(Math.cos(theta), Math.sin(theta), halfX, halfZ, 2 / 2.6);
  const topScarfY = -0.0094 - sideSign * pt.x * Math.tan(dims.hingeCutTiltRadians) * 0.85;
  return { x: pt.x, y: THREE.MathUtils.lerp(topScarfY, -dims.yokeTongueLength, vCoord), z: pt.y };
}

function createLowerHingeStemGeometry(sideSign, dims) {
  const radialSegs = 40;
  const geom = buildLoftedGeometry({
    ringCount: 24,
    segmentCount: radialSegs,
    fillVertex(_hIdx, _aIdx, uCoord, vCoord, positions, uvs) {
      const p = evalLowerTonguePoint(uCoord * Math.PI * 2, vCoord, sideSign, dims);
      positions.push(p.x, p.y, p.z);
      uvs.push(uCoord, vCoord);
    },
  });
  weldPolarSeamNormals(geom, 24, radialSegs);
  return geom;
}

function createConformedSonyWordmark(sideSign, materials, dims) {
  const vStart = 0.20;
  const vEnd = 0.54;
  const thetaSpread = 0.44;
  const centerTheta = sideSign > 0 ? 0.0 : Math.PI;
  const radialOffset = 0.0011;
  const segU = 10;
  const segV = 14;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= segV; iv += 1) {
    const vFrac = iv / segV;
    const vCoord = THREE.MathUtils.lerp(vEnd, vStart, vFrac);
    for (let iu = 0; iu <= segU; iu += 1) {
      const uFrac = iu / segU;
      const theta = centerTheta + (0.5 - uFrac) * 2.0 * thetaSpread;
      const p = evalLowerTonguePoint(theta, vCoord, sideSign, dims);
      const nLen = Math.hypot(p.x, p.z) || 1;
      const ox = THREE.MathUtils.lerp(p.x / nLen, sideSign, 0.55);
      const oz = THREE.MathUtils.lerp(p.z / nLen, 0, 0.55);
      const oLen = Math.hypot(ox, oz) || 1;
      positions.push(p.x + (ox / oLen) * radialOffset, p.y, p.z + (oz / oLen) * radialOffset);
      uvs.push(uFrac, vFrac);
    }
  }
  const stride = segU + 1;
  for (let iv = 0; iv < segV; iv += 1) {
    for (let iu = 0; iu < segU; iu += 1) {
      const a = iv * stride + iu;
      const b = (iv + 1) * stride + iu;
      const c = (iv + 1) * stride + iu + 1;
      const d = iv * stride + iu + 1;
      indices.push(a, d, b, b, d, c);
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();

  const logoMesh = new THREE.Mesh(geom, sideSign > 0 ? materials.leftWordmarkMaterial : materials.rightWordmarkMaterial);
  logoMesh.name = "sonyWordmark";
  return logoMesh;
}

export function createSideAssembly(sideSign, tipAnchor, materials, dims) {
  const sideLabel = sideSign > 0 ? "left" : "right";
  const sideAssembly = new THREE.Group();
  sideAssembly.name = `${sideLabel}SideAssembly`;
  const defaultDownwardAxis = new THREE.Vector3(0, -1, 0);

  function updateTipAnchor(nextTipAnchor) {
    sideAssembly.position.copy(nextTipAnchor.position);
    sideAssembly.quaternion.setFromUnitVectors(defaultDownwardAxis, nextTipAnchor.downwardTangent);
  }
  updateTipAnchor(tipAnchor);

  const sliderTrackGroup = new THREE.Group();
  sliderTrackGroup.name = `${sideLabel}SliderTrack`;
  sideAssembly.add(sliderTrackGroup);

  const sliderArmGeo = new THREE.CylinderGeometry(dims.sliderRadius, dims.sliderRadius, 1, 32);
  sliderArmGeo.scale(dims.sliderScaleX, 1, dims.sliderScaleZ);
  const sliderArm = new THREE.Mesh(sliderArmGeo, materials.sliderBrushedMaterial);
  sliderArm.name = "sliderArm";
  sideAssembly.add(sliderArm);

  const upperStemMesh = new THREE.Mesh(createUpperStemGeometry(sideSign, dims), materials.sliderBrushedMaterial);
  sliderTrackGroup.add(upperStemMesh);

  const foldPivot = new THREE.Group();
  foldPivot.name = "foldPivot";
  foldPivot.position.y = -dims.sliderBaseExposedLength;

  const swivelPivot = new THREE.Group();
  swivelPivot.name = "swivelPivot";
  const tiltPivot = new THREE.Group();
  tiltPivot.name = "tiltPivot";

  const upperGrooveMesh = new THREE.Mesh(createScarfGrooveGeometry(sideSign, dims, 0.00915, 0.0026, 0.994), materials.scarfGrooveMaterial);
  const lowerGrooveMesh = new THREE.Mesh(createScarfGrooveGeometry(sideSign, dims, -0.00915, 0.0026, 0.994), materials.scarfGrooveMaterial);
  const scarfCollarMesh = new THREE.Mesh(createScarfCollarGeometry(sideSign, dims), materials.scarfCollarBrushedMaterial);
  scarfCollarMesh.name = "scarfHingeCollar";

  const swivelKnuckleGeo = new THREE.SphereGeometry(dims.sliderRadius * 0.72, 22, 14);
  swivelKnuckleGeo.scale(dims.sliderScaleX, 0.82, dims.sliderScaleZ);
  const swivelKnuckleMesh = new THREE.Mesh(swivelKnuckleGeo, materials.scarfGrooveMaterial);
  const yokeTongue = new THREE.Mesh(createLowerHingeStemGeometry(sideSign, dims), materials.sliderBrushedMaterial);

  const slotCollarGeom = buildLoftedGeometry({
    ringCount: 10,
    segmentCount: 32,
    fillVertex(_r, _s, uCoord, vCoord, positions, uvs) {
      const t = THREE.MathUtils.lerp(0.62, 1.0, vCoord);
      const p = evalLowerTonguePoint(uCoord * Math.PI * 2, t, sideSign, dims);
      positions.push(p.x * 1.12 - sideSign * 0.0095, p.y - 0.004 * vCoord, p.z * 1.18);
      uvs.push(uCoord, vCoord);
    },
  });
  weldPolarSeamNormals(slotCollarGeom, 10, 32);
  const slotCollarMesh = new THREE.Mesh(slotCollarGeom, materials.yokeSlotCavityMaterial);

  const lipRingSpecs = [
    { t: 0.72, scaleX: 1.09, scaleZ: 1.15, radOff: 0.0, ao: 0.42 },
    { t: 0.66, scaleX: 1.12, scaleZ: 1.18, radOff: 0.0020, ao: 0.88 },
    { t: 0.625, scaleX: 1.14, scaleZ: 1.20, radOff: 0.0035, ao: 1.00 },
    { t: 0.605, scaleX: 1.10, scaleZ: 1.16, radOff: 0.0010, ao: 0.78 },
  ];
  const lipSegs = 36;
  const lipGeom = buildLoftedGeometry({
    ringCount: lipRingSpecs.length - 1,
    segmentCount: lipSegs,
    flipWinding: true,
    fillVertex(rIdx, _sIdx, uCoord, vCoord, positions, uvs) {
      const spec = lipRingSpecs[rIdx];
      const pt = evalLowerTonguePoint(uCoord * Math.PI * 2, spec.t, sideSign, dims);
      const nLen = Math.hypot(pt.x, pt.z) || 1;
      positions.push(
        pt.x * spec.scaleX + (pt.x / nLen) * spec.radOff - sideSign * 0.0068,
        pt.y - 0.0015 * (spec.t - 0.62),
        pt.z * spec.scaleZ + (pt.z / nLen) * spec.radOff,
      );
      uvs.push(uCoord, vCoord);
    },
  });
  {
    const colors = new Float32Array(lipGeom.getAttribute("position").count * 3);
    const stride = lipSegs + 1;
    for (let rIdx = 0; rIdx < lipRingSpecs.length; rIdx += 1) {
      const ao = lipRingSpecs[rIdx].ao;
      for (let sIdx = 0; sIdx <= lipSegs; sIdx += 1) {
        const vi = (rIdx * stride + sIdx) * 3;
        colors[vi] = colors[vi + 1] = colors[vi + 2] = ao;
      }
    }
    lipGeom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  }
  weldPolarSeamNormals(lipGeom, lipRingSpecs.length - 1, lipSegs);
  const slotLipMesh = new THREE.Mesh(lipGeom, materials.yokeSlotLipMaterial);

  const sonyWordmarkMesh = createConformedSonyWordmark(sideSign, materials, dims);
  const { earcupGroup, touchFaceMesh, earcupShell, earpadCushion, acousticScrim } = createEarcupAssembly(sideSign, materials, dims);
  const sweepPivot = new THREE.Group();
  sweepPivot.name = "sweepPivot";
  sweepPivot.position.set(-sideSign * 0.165, -0.158, 0);
  earcupGroup.position.set(0, -0.356, 0);
  sweepPivot.add(earcupGroup);

  tiltPivot.add(upperGrooveMesh, lowerGrooveMesh, scarfCollarMesh, swivelKnuckleMesh, yokeTongue, slotCollarMesh, slotLipMesh, sonyWordmarkMesh, sweepPivot);
  swivelPivot.add(tiltPivot);
  foldPivot.add(swivelPivot);
  sliderTrackGroup.add(foldPivot);

  let currentExtension = null;
  function setExtension(extensionRatio) {
    const clampedExtension = clampUnitRange(extensionRatio);
    if (clampedExtension === currentExtension) return;
    currentExtension = clampedExtension;
    const travelOffset = clampedExtension * dims.sliderMaxExtension;
    const topAnchorY = dims.sliderTopAnchorY;
    const bottomSwivelY = -(dims.sliderBaseExposedLength + travelOffset);
    sliderArm.scale.set(1, topAnchorY - bottomSwivelY, 1);
    sliderArm.position.y = (topAnchorY + bottomSwivelY) / 2;
    sliderTrackGroup.position.y = -travelOffset;
  }

  let currentSwivel = 0;
  let currentFold = 0;
  function applyArticulation() {
    const neutralFactor = 1 - Math.max(currentSwivel, currentFold);
    foldPivot.rotation.z = -sideSign * currentFold * dims.earcupFoldInwardAngleRadians;
    foldPivot.rotation.x = 0;
    swivelPivot.rotation.y = -sideSign * currentSwivel * dims.earcupFlatFoldAngleRadians;
    tiltPivot.rotation.z = 0;
    tiltPivot.rotation.x = 0;
    sweepPivot.rotation.x = dims.earcupForwardSweepRadians * neutralFactor;
    sweepPivot.rotation.z = -sideSign * (dims.earcupSweepInwardTiltRadians + dims.earcupInwardTiltRadians) * neutralFactor;
  }

  setExtension(0);
  applyArticulation();

  return {
    sideAssembly,
    earcupGroup,
    sliderArm,
    swivelPivot,
    foldPivot,
    tiltPivot,
    sweepPivot,
    touchFaceMesh,
    earcupShell,
    earpadCushion,
    acousticScrim,
    setExtension,
    setSwivel(v) {
      const next = clampUnitRange(v);
      if (next === currentSwivel) return;
      currentSwivel = next;
      applyArticulation();
    },
    setFold(v) {
      const next = clampUnitRange(v);
      if (next === currentFold) return;
      currentFold = next;
      applyArticulation();
    },
    updateTipAnchor,
  };
}
