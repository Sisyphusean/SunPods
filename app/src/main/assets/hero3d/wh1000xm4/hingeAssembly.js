import * as THREE from "three";
import { HEADPHONE_DIMENSIONS, clampUnitRange } from "./dimensions.js";
import { buildLoftedGeometry, evalSuperellipse } from "./geometryUtils.js";
import { createEarcupAssembly } from "./earcup.js";

function createFlaredShoulderGeometry(sideSign) {
  // Compact flared WH-1000XM4 shoulder housing bearing the horizontal SONY logo.
  const heightSteps = 12;
  const radialSegments = 32;
  const topRadiusX = HEADPHONE_DIMENSIONS.sliderRadius * HEADPHONE_DIMENSIONS.sliderScaleX * 1.15;
  const topRadiusZ = HEADPHONE_DIMENSIONS.sliderRadius * HEADPHONE_DIMENSIONS.sliderScaleZ * 1.04;
  const botRadiusX = HEADPHONE_DIMENSIONS.shoulderThicknessX * 0.52;
  const botRadiusZ = HEADPHONE_DIMENSIONS.shoulderWidthZ * 0.56;
  const shoulderH = HEADPHONE_DIMENSIONS.shoulderHeightY;

  return buildLoftedGeometry({
    ringCount: heightSteps,
    segmentCount: radialSegments,
    fillVertex(_r, _s, uCoord, vCoord, positions, uvs) {
      const theta = uCoord * Math.PI * 2;
      const flareEase = Math.pow(vCoord, 0.72);
      const rX = THREE.MathUtils.lerp(topRadiusX, botRadiusX, flareEase);
      const rZ = THREE.MathUtils.lerp(topRadiusZ, botRadiusZ, flareEase);
      const pt = evalSuperellipse(Math.cos(theta), Math.sin(theta), rX, rZ, 2 / 2.8);
      const outerPull = sideSign * 0.008 * Math.sin(vCoord * Math.PI * 0.7);
      positions.push(pt.x + outerPull, -vCoord * shoulderH, pt.y);
      uvs.push(uCoord, vCoord);
    },
  });
}

function createHorizontalSonyWordmark(sideSign, materials) {
  const logoGeometry = new THREE.PlaneGeometry(0.114, 0.040);
  logoGeometry.rotateY(sideSign * (Math.PI / 2));
  const logoMesh = new THREE.Mesh(logoGeometry, materials.wordmarkMaterial);

  logoMesh.position.set(
    sideSign * (HEADPHONE_DIMENSIONS.shoulderThicknessX * 0.56 + 0.007),
    -HEADPHONE_DIMENSIONS.shoulderHeightY * 0.58,
    0,
  );
  logoMesh.name = "sonyWordmark";
  return logoMesh;
}

function createHorseshoeYokeGeometry(sideSign) {
  // Flush WH-1000XM4 sculpted yoke hugging tightly inside the earcup upper curve (no wide air gap).
  const spanZ = HEADPHONE_DIMENSIONS.yokeSpanHalfZ;
  const dropY = HEADPHONE_DIMENSIONS.yokeDropY;
  const cupPinY = -dropY - HEADPHONE_DIMENSIONS.earcupHalfHeightY * 0.48;
  const inwardShiftX = -sideSign * 0.018;

  const yokeCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(inwardShiftX * 0.4, cupPinY, spanZ),
      new THREE.Vector3(inwardShiftX * 0.15, cupPinY + 0.15, spanZ * 0.92),
      new THREE.Vector3(0, -0.028, spanZ * 0.56),
      new THREE.Vector3(0, -0.008, 0),
      new THREE.Vector3(0, -0.028, -spanZ * 0.56),
      new THREE.Vector3(inwardShiftX * 0.15, cupPinY + 0.15, -spanZ * 0.92),
      new THREE.Vector3(inwardShiftX * 0.4, cupPinY, -spanZ),
    ],
    false,
    "centripetal",
    0.5,
  );

  const curveSteps = 44;
  const radialSteps = 18;
  const centerScratch = new THREE.Vector3();
  const tangentScratch = new THREE.Vector3();
  const sideX = new THREE.Vector3(1, 0, 0);
  const normalScratch = new THREE.Vector3();

  return buildLoftedGeometry({
    ringCount: curveSteps,
    segmentCount: radialSteps,
    fillVertex(ringIndex, _seg, uCoord, vCoord, positions, uvs) {
      yokeCurve.getPointAt(vCoord, centerScratch);
      yokeCurve.getTangentAt(vCoord, tangentScratch);
      normalScratch.crossVectors(tangentScratch, sideX).normalize();

      const midBulge = Math.sin(vCoord * Math.PI);
      const halfThickX = THREE.MathUtils.lerp(HEADPHONE_DIMENSIONS.yokeArmHalfThick, 0.024, 1 - midBulge);
      const halfWidthN = THREE.MathUtils.lerp(HEADPHONE_DIMENSIONS.yokeArmHalfWidth, 0.030, 1 - midBulge);
      const theta = uCoord * Math.PI * 2;
      const pt = evalSuperellipse(Math.cos(theta), Math.sin(theta), halfThickX, halfWidthN, 2 / 2.6);

      const wx = centerScratch.x + pt.x;
      const wy = centerScratch.y + normalScratch.y * pt.y;
      const wz = centerScratch.z + normalScratch.z * pt.y;
      positions.push(wx, wy, wz);
      uvs.push(uCoord, vCoord * 4);
    },
  });
}

function createYokePinBoss(sideSign, pinZ, materials) {
  const pinY = -HEADPHONE_DIMENSIONS.yokeDropY - HEADPHONE_DIMENSIONS.earcupHalfHeightY * 0.48;
  const pinGroup = new THREE.Group();
  pinGroup.position.set(-sideSign * 0.014, pinY + 0.010, pinZ);

  const sleeveGeo = new THREE.CylinderGeometry(0.024, 0.022, 0.036, 20);
  sleeveGeo.rotateX(Math.PI / 2);
  const sleeveMesh = new THREE.Mesh(sleeveGeo, materials.matteShellMaterial);

  const endCapGeo = new THREE.CylinderGeometry(0.017, 0.017, 0.010, 20);
  endCapGeo.rotateX(Math.PI / 2);
  const endCapMesh = new THREE.Mesh(endCapGeo, materials.satinMetalMaterial);
  endCapMesh.position.z = Math.sign(pinZ) * 0.018;

  pinGroup.add(sleeveMesh, endCapMesh);
  return pinGroup;
}

export function createSideAssembly(sideSign, tipAnchor, materials) {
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

  const sliderArmGeometry = new THREE.CylinderGeometry(
    HEADPHONE_DIMENSIONS.sliderRadius,
    HEADPHONE_DIMENSIONS.sliderRadius,
    1,
    28,
  );
  sliderArmGeometry.scale(HEADPHONE_DIMENSIONS.sliderScaleX, 1, HEADPHONE_DIMENSIONS.sliderScaleZ);
  const sliderArm = new THREE.Mesh(sliderArmGeometry, materials.satinMetalMaterial);
  sliderArm.name = "sliderArm";
  sideAssembly.add(sliderArm);

  const shoulderGroup = new THREE.Group();
  shoulderGroup.name = `${sideLabel}ShoulderHousing`;
  const shoulderMesh = new THREE.Mesh(createFlaredShoulderGeometry(sideSign), materials.sliderStemMaterial);
  shoulderMesh.name = `${sideLabel}ShoulderMesh`;
  const sonyWordmarkMesh = createHorizontalSonyWordmark(sideSign, materials);
  shoulderGroup.add(shoulderMesh, sonyWordmarkMesh);
  sliderTrackGroup.add(shoulderGroup);

  const foldPivot = new THREE.Group();
  foldPivot.name = "foldPivot";
  foldPivot.position.y = -HEADPHONE_DIMENSIONS.sliderBaseExposedLength - HEADPHONE_DIMENSIONS.shoulderHeightY;

  const swivelPivot = new THREE.Group();
  swivelPivot.name = "swivelPivot";

  const tiltPivot = new THREE.Group();
  tiltPivot.name = "tiltPivot";

  const hingeCollarGeometry = new THREE.CylinderGeometry(0.038, 0.040, 0.018, 24);
  hingeCollarGeometry.scale(0.84, 1, 1.32);
  const hingeCollarMesh = new THREE.Mesh(hingeCollarGeometry, materials.seamMaterial);
  hingeCollarMesh.name = "yokeSwivelCollar";

  const yokeForkMesh = new THREE.Mesh(createHorseshoeYokeGeometry(sideSign), materials.matteShellMaterial);
  yokeForkMesh.name = `${sideLabel}HorseshoeYoke`;

  const frontBoss = createYokePinBoss(sideSign, HEADPHONE_DIMENSIONS.yokeSpanHalfZ, materials);
  frontBoss.name = `${sideLabel}YokeFrontBoss`;
  const rearBoss = createYokePinBoss(sideSign, -HEADPHONE_DIMENSIONS.yokeSpanHalfZ, materials);
  rearBoss.name = `${sideLabel}YokeRearBoss`;

  const { earcupGroup, touchFaceMesh, earcupShell, earpadCushion, acousticScrim } = createEarcupAssembly(
    sideSign,
    materials,
  );
  const sweepPivot = new THREE.Group();
  sweepPivot.name = "sweepPivot";
  sweepPivot.position.set(-sideSign * 0.088, -0.065, 0);
  earcupGroup.position.set(0, -0.228, 0);
  sweepPivot.add(earcupGroup);

  tiltPivot.add(hingeCollarMesh, yokeForkMesh, frontBoss, rearBoss, sweepPivot);
  swivelPivot.add(tiltPivot);
  foldPivot.add(swivelPivot);
  sliderTrackGroup.add(foldPivot);

  let currentExtension = null;

  function setExtension(extensionRatio) {
    const clampedExtension = clampUnitRange(extensionRatio);
    if (clampedExtension === currentExtension) return;
    currentExtension = clampedExtension;
    const travelOffset = clampedExtension * HEADPHONE_DIMENSIONS.sliderMaxExtension;
    const topAnchorY = HEADPHONE_DIMENSIONS.sliderTopAnchorY;
    const bottomSwivelY = -(HEADPHONE_DIMENSIONS.sliderBaseExposedLength + travelOffset);

    sliderArm.scale.set(1, topAnchorY - bottomSwivelY, 1);
    sliderArm.position.y = (topAnchorY + bottomSwivelY) / 2;
    sliderTrackGroup.position.y = -travelOffset;
  }

  let currentSwivel = 0;
  let currentFold = 0;

  function applyArticulation() {
    const neutralFactor = 1 - Math.max(currentSwivel, currentFold);
    // Asymmetric stowage mimics real WH-1000XM4: one cup swivels flat while the opposite folds into the headband curve.
    const sideFoldAngle =
      sideSign > 0
        ? HEADPHONE_DIMENSIONS.earcupFoldInwardAngleRadians * 0.60
        : HEADPHONE_DIMENSIONS.earcupFoldInwardAngleRadians * 1.15;
    foldPivot.rotation.z = -sideSign * currentFold * sideFoldAngle;
    foldPivot.rotation.x = sideSign * 0.16 * currentFold;
    swivelPivot.rotation.y =
      -sideSign * currentSwivel * HEADPHONE_DIMENSIONS.earcupFlatFoldAngleRadians;
    tiltPivot.rotation.z =
      -sideSign * HEADPHONE_DIMENSIONS.earcupInwardTiltRadians * neutralFactor;
    tiltPivot.rotation.x = -0.10 * currentSwivel * (1 - currentFold * 0.85);
    sweepPivot.rotation.x =
      HEADPHONE_DIMENSIONS.earcupForwardSweepRadians * neutralFactor;
    sweepPivot.rotation.z =
      -sideSign * HEADPHONE_DIMENSIONS.earcupSweepInwardTiltRadians * neutralFactor;
  }

  function setSwivel(swivelRatio) {
    const nextSwivel = clampUnitRange(swivelRatio);
    if (nextSwivel === currentSwivel) return;
    currentSwivel = nextSwivel;
    applyArticulation();
  }

  function setFold(foldRatio) {
    const nextFold = clampUnitRange(foldRatio);
    if (nextFold === currentFold) return;
    currentFold = nextFold;
    applyArticulation();
  }

  setExtension(0);
  applyArticulation();

  return {
    sideAssembly,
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
    setSwivel,
    setFold,
    updateTipAnchor,
  };
}
