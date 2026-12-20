import * as THREE from '../lib/three.module.min.js';
import {
  HEADPHONE_DIMENSIONS,
  buildLoftedGeometry,
  clampUnitRange,
  evalSuperellipse,
} from './geometryUtils.js';
import { createEarcupAssembly } from './earcup.js';

function evalYokeTonguePoint(verticalProgress, thetaRadians, dims) {
  const tongueLength = dims.yokeTongueLength;
  const widthZ = dims.yokeTongueWidthZ;
  const thicknessX = dims.yokeTongueThicknessX;
  const localY = THREE.MathUtils.lerp(0.012, -tongueLength, verticalProgress);
  const capsuleWeight = Math.min(1, verticalProgress / 0.32);
  const smoothCapsule = capsuleWeight * capsuleWeight * (3 - 2 * capsuleWeight);
  const tipRoundFactor = verticalProgress > 0.88
    ? Math.sqrt(Math.max(0, 1 - Math.pow((verticalProgress - 0.88) / 0.12, 2)))
    : 1;

  const halfThicknessX = THREE.MathUtils.lerp(dims.sliderRadius, thicknessX / 2, smoothCapsule) * tipRoundFactor;
  const halfWidthZ = THREE.MathUtils.lerp(dims.sliderRadius, widthZ / 2, smoothCapsule) * tipRoundFactor;
  const pt = evalSuperellipse(Math.cos(thetaRadians), Math.sin(thetaRadians), halfThicknessX, halfWidthZ, 2 / 2.6);
  return { x: pt.x, y: localY, z: pt.y, halfThicknessX, halfWidthZ };
}

function createYokeTongueGeometry(dims) {
  return buildLoftedGeometry({
    ringCount: 28,
    segmentCount: 36,
    fillVertex(_hi, _ai, uCoord, vProg, positions, uvs) {
      const p = evalYokeTonguePoint(vProg, uCoord * Math.PI * 2, dims);
      positions.push(p.x, p.y, p.z);
      uvs.push(uCoord, vProg);
    },
  });
}

function createCurvedSonyWordmark(sideSign, materials, dims) {
  const patchW = 0.036;
  const patchH = 0.114;
  const yCenter = -dims.yokeTongueLength * 0.255;
  const yMin = yCenter - patchH * 0.5;
  const yMax = yCenter + patchH * 0.5;
  const zHalf = patchW * 0.5;

  const uSegs = 12;
  const vSegs = 16;
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  const surfaceOffset = 0.00055;

  const sampleSurfaceX = (y, z) => {
    const vProg = THREE.MathUtils.clamp((0.012 - y) / (0.012 + dims.yokeTongueLength), 0, 0.88);
    const capsuleWeight = Math.min(1, vProg / 0.32);
    const smoothCapsule = capsuleWeight * capsuleWeight * (3 - 2 * capsuleWeight);
    const halfX = THREE.MathUtils.lerp(dims.sliderRadius, dims.yokeTongueThicknessX / 2, smoothCapsule);
    const halfZ = THREE.MathUtils.lerp(dims.sliderRadius, dims.yokeTongueWidthZ / 2, smoothCapsule);
    const pExp = 2.6;
    const zNorm = Math.min(0.96, Math.abs(z) / Math.max(1e-5, halfZ));
    const xAbs = halfX * Math.pow(Math.max(0, 1 - Math.pow(zNorm, pExp)), 1 / pExp);
    return sideSign * (xAbs + surfaceOffset);
  };

  for (let vi = 0; vi <= vSegs; vi += 1) {
    const v = vi / vSegs;
    const y = THREE.MathUtils.lerp(yMin, yMax, v);
    for (let ui = 0; ui <= uSegs; ui += 1) {
      const u = ui / uSegs;
      const z = sideSign > 0
        ? THREE.MathUtils.lerp(zHalf, -zHalf, u)
        : THREE.MathUtils.lerp(-zHalf, zHalf, u);
      const x = sampleSurfaceX(y, z);
      positions.push(x, y, z);
      const eps = 0.002;
      const dzX = (sampleSurfaceX(y, z + eps) - sampleSurfaceX(y, z - eps)) / (2 * eps);
      const dyX = (sampleSurfaceX(y + eps, z) - sampleSurfaceX(y - eps, z)) / (2 * eps);
      const nVec = new THREE.Vector3(sideSign, -sideSign * dyX, -sideSign * dzX).normalize();
      normals.push(nVec.x, nVec.y, nVec.z);
      uvs.push(u, v);
    }
  }

  const stride = uSegs + 1;
  for (let vi = 0; vi < vSegs; vi += 1) {
    for (let ui = 0; ui < uSegs; ui += 1) {
      const a = vi * stride + ui;
      const b = (vi + 1) * stride + ui;
      const c = vi * stride + ui + 1;
      const d = (vi + 1) * stride + ui + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);

  const logoMat = sideSign > 0 ? materials.leftWordmarkMaterial : materials.rightWordmarkMaterial;
  const logoMesh = new THREE.Mesh(geo, logoMat);
  logoMesh.name = 'sonyWordmark';
  return logoMesh;
}

export function createSideAssembly(sideSign, tipAnchor, materials, dims = HEADPHONE_DIMENSIONS) {
  const sideLabel = sideSign > 0 ? 'left' : 'right';
  const sideAssembly = new THREE.Group();
  sideAssembly.name = `${sideLabel}SideAssembly`;
  const defaultDown = new THREE.Vector3(0, -1, 0);

  function updateTipAnchor(nextAnchor) {
    sideAssembly.position.copy(nextAnchor.position);
    sideAssembly.quaternion.setFromUnitVectors(defaultDown, nextAnchor.downwardTangent);
  }
  updateTipAnchor(tipAnchor);

  const sliderTrackGroup = new THREE.Group();
  sliderTrackGroup.name = `${sideLabel}SliderTrack`;
  sideAssembly.add(sliderTrackGroup);

  const sliderArmGeo = new THREE.CylinderGeometry(dims.sliderRadius, dims.sliderRadius, 1, 36);
  const sliderArm = new THREE.Mesh(sliderArmGeo, materials.upperSliderSleeveMaterial);
  sliderArm.name = 'sliderArm';
  sideAssembly.add(sliderArm);

  const seamRingGeo = new THREE.CylinderGeometry(
    dims.sliderRadius * 0.965,
    dims.sliderRadius * 0.965,
    dims.sliderSeamThickness * 1.15,
    40,
  );
  const seamRingMesh = new THREE.Mesh(seamRingGeo, materials.seamMaterial);
  seamRingMesh.position.y = -dims.sliderBaseExposedLength;
  seamRingMesh.name = `${sideLabel}SwivelSeam`;

  const swivelPivot = new THREE.Group();
  swivelPivot.name = 'swivelPivot';
  swivelPivot.position.y = -dims.sliderBaseExposedLength;

  const tiltPivot = new THREE.Group();
  tiltPivot.name = 'tiltPivot';

  const swivelKnuckleGeo = new THREE.SphereGeometry(dims.sliderRadius * 0.60, 20, 14);
  const swivelKnuckle = new THREE.Mesh(swivelKnuckleGeo, materials.sliderStemMaterial);
  swivelKnuckle.name = 'swivelKnuckle';

  const yokeTongue = new THREE.Mesh(createYokeTongueGeometry(dims), materials.sliderStemMaterial);
  yokeTongue.name = 'yokeTongue';

  const slotCollarGeo = buildLoftedGeometry({
    ringCount: 14,
    segmentCount: 32,
    fillVertex(_hi, _ai, uCoord, vProg, positions, uvs) {
      const vp = THREE.MathUtils.lerp(0.60, 1.0, vProg);
      const p = evalYokeTonguePoint(vp, uCoord * Math.PI * 2, dims);
      const gapX = 0.0018;
      const gapZ = 0.0028;
      const scaleZ = (p.halfWidthZ + gapZ) / Math.max(1e-4, p.halfWidthZ);
      const scaleX = (p.halfThicknessX + gapX) / Math.max(1e-4, p.halfThicknessX);
      positions.push(p.x * scaleX - sideSign * 0.015, p.y - 0.005, p.z * scaleZ);
      uvs.push(uCoord, vProg);
    },
  });
  const yokeSlotCollar = new THREE.Mesh(slotCollarGeo, materials.recessedCavityMaterial);
  yokeSlotCollar.name = `${sideLabel}YokeSlotCollar`;

  const sonyWordmarkMesh = createCurvedSonyWordmark(sideSign, materials, dims);

  const { earcupGroup, earcupTouchPlateau, earcupShell, earpadCushion, acousticScrim } = createEarcupAssembly(
    sideSign,
    materials,
    dims,
  );

  const sweepPivot = new THREE.Group();
  sweepPivot.name = 'sweepPivot';
  sweepPivot.position.set(-sideSign * 0.172, -0.175, 0);
  earcupGroup.position.set(0, -0.325, 0);
  sweepPivot.add(earcupGroup);

  tiltPivot.add(swivelKnuckle, yokeSlotCollar, yokeTongue, sonyWordmarkMesh, sweepPivot);
  swivelPivot.add(tiltPivot);
  sliderTrackGroup.add(seamRingMesh, swivelPivot);

  function setExtension(extensionRatio) {
    const clamped = clampUnitRange(extensionRatio);
    const travel = clamped * dims.sliderMaxExtension;
    const topY = dims.sliderTopAnchorY + 0.025;
    const bottomY = -(dims.sliderBaseExposedLength + travel);
    sliderArm.scale.set(1, topY - bottomY, 1);
    sliderArm.position.y = (topY + bottomY) / 2;
    sliderTrackGroup.position.y = -travel;
  }

  function setSwivel(swivelRatio) {
    const clamped = clampUnitRange(swivelRatio);
    const neutral = 1 - clamped;
    swivelPivot.rotation.y = -sideSign * clamped * dims.earcupFlatFoldAngleRadians;
    tiltPivot.rotation.z = -sideSign * dims.earcupInwardTiltRadians * neutral;
    tiltPivot.rotation.x = -0.45 * clamped;
    sweepPivot.rotation.x = dims.earcupForwardSweepRadians * neutral;
    sweepPivot.rotation.z = -sideSign * dims.earcupSweepInwardTiltRadians * neutral;
  }

  setExtension(0);
  setSwivel(0);

  return {
    sideAssembly,
    earcupGroup,
    sliderArm,
    swivelPivot,
    tiltPivot,
    sweepPivot,
    earcupTouchPlateau,
    earcupShell,
    earpadCushion,
    acousticScrim,
    setExtension,
    setSwivel,
    updateTipAnchor,
  };
}
