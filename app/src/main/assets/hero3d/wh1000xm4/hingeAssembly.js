import * as THREE from "three";
import { HEADPHONE_DIMENSIONS, clampUnitRange } from "./dimensions.js";
import { buildLoftedGeometry, evalSuperellipse } from "./geometryUtils.js";
import { createEarcupAssembly } from "./earcup.js";

function evaluateShoulderPoint(vCoord, theta, sideSign) {
  const topHalfX = HEADPHONE_DIMENSIONS.shoulderTopThickX * 0.5;
  const topHalfZ = HEADPHONE_DIMENSIONS.shoulderTopWidthZ * 0.5;
  const botHalfX = HEADPHONE_DIMENSIONS.shoulderBotThickX * 0.5;
  const botHalfZ = HEADPHONE_DIMENSIONS.shoulderBotWidthZ * 0.5;
  const shoulderH = HEADPHONE_DIMENSIONS.shoulderHeightY;

  // Concave bell-flare transition from slim headband seam (0.252) to sculpted SONY collar (0.365), flush at v=0.
  const easeV = Math.pow(vCoord, 1.22);
  const rZ = THREE.MathUtils.lerp(topHalfZ, botHalfZ, easeV);
  const rX = THREE.MathUtils.lerp(topHalfX, botHalfX, Math.pow(vCoord, 0.85));

  const cosTheta = Math.cos(theta);
  const sinTheta = Math.sin(theta);
  const pt = evalSuperellipse(cosTheta, sinTheta, rX, rZ, 2 / 3.0);

  // Match headband inner flatten at seam (v=0) and tuck inner face cleanly over the upper cup dome.
  const isInner = sideSign > 0 ? cosTheta < 0 : cosTheta > 0;
  let xPos = pt.x;
  if (isInner) {
    const innerScale = THREE.MathUtils.lerp(0.78 - 0.14 * Math.abs(sinTheta), 0.72, easeV);
    xPos = -sideSign * rX * Math.pow(Math.abs(cosTheta), 0.90) * innerScale;
  }

  // Sweep gently inward toward the upper-outer earcup bevel so the bridge hugs the top of the cup seamlessly.
  const centerX = -sideSign * 0.032 * easeV;
  const centerZ = 0.010 * easeV;

  // Curved lower saddle arch hugging the tall oval earcup top, dipping smoothly into fork arms at +-Z.
  const saddleDip = 0.072 * sinTheta * sinTheta * easeV;
  const yPos = -vCoord * shoulderH - saddleDip;

  return new THREE.Vector3(xPos + centerX, yPos, pt.y + centerZ);
}

function createFlaredShoulderGeometry(sideSign) {
  const heightSteps = 24;
  const radialSegments = 40;

  return buildLoftedGeometry({
    ringCount: heightSteps,
    segmentCount: radialSegments,
    fillVertex(_r, _s, uCoord, vCoord, positions, uvs) {
      const point = evaluateShoulderPoint(vCoord, uCoord * Math.PI * 2, sideSign);
      positions.push(point.x, point.y, point.z);
      uvs.push(uCoord, vCoord);
    },
  });
}

function createShoulderSonyWordmark(sideSign, materials) {
  // Stamp SONY wordmark crisp and centered-high (vTop=0.26, vBot=0.58, widthHalf=0.145) on wide flared collar.
  const vTop = 0.26;
  const vBot = 0.58;
  const widthHalf = 0.145;
  const surfaceOffset = 0.0022;
  const rowSteps = 6;
  const colSteps = 14;

  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let rowIdx = 0; rowIdx <= rowSteps; rowIdx += 1) {
    const rowFrac = rowIdx / rowSteps;
    const vCoord = THREE.MathUtils.lerp(vTop, vBot, rowFrac);
    const easeV = Math.pow(vCoord, 1.22);
    const halfZ = THREE.MathUtils.lerp(
      HEADPHONE_DIMENSIONS.shoulderTopWidthZ * 0.5,
      HEADPHONE_DIMENSIONS.shoulderBotWidthZ * 0.5,
      easeV,
    );

    for (let colIdx = 0; colIdx <= colSteps; colIdx += 1) {
      const uFrac = colIdx / colSteps;
      const zLocal = sideSign > 0
        ? (0.5 - uFrac) * 2 * widthHalf
        : (uFrac - 0.5) * 2 * widthHalf;
      const zRatio = THREE.MathUtils.clamp(zLocal / Math.max(1e-4, halfZ), -0.90, 0.90);
      const sinSuper = Math.sign(zRatio) * Math.pow(Math.abs(zRatio), 1.5);
      const baseAngle = Math.asin(sinSuper);
      const theta = sideSign > 0 ? baseAngle : Math.PI - baseAngle;

      const surfacePt = evaluateShoulderPoint(vCoord, theta, sideSign);
      const thetaEps = 0.01;
      const vEps = 0.01;
      const dTheta = evaluateShoulderPoint(vCoord, theta + thetaEps, sideSign).sub(surfacePt);
      const dV = evaluateShoulderPoint(Math.min(1, vCoord + vEps), theta, sideSign).sub(surfacePt);
      const normal = new THREE.Vector3().crossVectors(dTheta, dV).normalize();
      if (normal.x * sideSign < 0) normal.negate();

      surfacePt.addScaledVector(normal, surfaceOffset);

      positions.push(surfacePt.x, surfacePt.y, surfacePt.z);
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(uFrac, 1 - rowFrac);
    }
  }

  const stride = colSteps + 1;
  for (let r = 0; r < rowSteps; r += 1) {
    for (let c = 0; c < colSteps; c += 1) {
      const a = r * stride + c;
      const b = (r + 1) * stride + c;
      const cIdx = r * stride + c + 1;
      const d = (r + 1) * stride + c + 1;
      indices.push(a, b, cIdx, b, d, cIdx);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);

  const mesh = new THREE.Mesh(geo, materials.wordmarkMaterial);
  mesh.name = "sonyWordmark";
  return mesh;
}

function createSwivelPartingCollarGeometry(sideSign) {
  // Smooth flush-diameter slider collar transition matching shoulderTopWidthZ (zero pinched cylinder).
  const vStops = [
    { v: 0.002, inset: 0.0006 },
    { v: 0.032, inset: 0.0006 },
    { v: 0.038, inset: -0.0014 },
    { v: 0.062, inset: -0.0014 },
    { v: 0.068, inset: 0.0006 },
    { v: 0.074, inset: 0.0006 },
  ];
  const radialSegments = 40;

  return buildLoftedGeometry({
    ringCount: vStops.length - 1,
    segmentCount: radialSegments,
    fillVertex(ringIdx, _s, uCoord, _vCoord, positions, uvs) {
      const stop = vStops[ringIdx];
      const theta = uCoord * Math.PI * 2;
      const pt = evaluateShoulderPoint(stop.v, theta, sideSign);
      const radialScale = 1 + stop.inset * 10;
      positions.push(pt.x * radialScale, pt.y, pt.z * (1 + stop.inset * 3.5));
      uvs.push(uCoord, ringIdx / (vStops.length - 1));
    },
  });
}

function createHangerCrescentGeometry(sideSign) {
  // Slim rounded fork arms tucked completely flush inside the cup bevel (no lateral blades in Front/Back).
  const spanZ = HEADPHONE_DIMENSIONS.yokeSpanHalfZ;
  const cupPinY = -0.398;
  const tipX = -sideSign * 0.068;
  const midX = -sideSign * 0.048;
  const upperX = -sideSign * 0.026;

  const yokeCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(tipX, cupPinY, spanZ + 0.004),
      new THREE.Vector3(midX, -0.290, spanZ * 0.72 + 0.006),
      new THREE.Vector3(upperX, -0.210, spanZ * 0.36 + 0.008),
      new THREE.Vector3(upperX, -0.185, 0.008),
      new THREE.Vector3(upperX, -0.210, -spanZ * 0.36 + 0.008),
      new THREE.Vector3(midX, -0.290, -spanZ * 0.72 + 0.006),
      new THREE.Vector3(tipX, cupPinY, -spanZ + 0.004),
    ],
    false,
    "centripetal",
    0.5,
  );

  const curveSteps = 48;
  const radialSteps = 20;
  const centerScratch = new THREE.Vector3();
  const tangentScratch = new THREE.Vector3();
  const sideX = new THREE.Vector3(1, 0, 0);
  const normalScratch = new THREE.Vector3();

  return buildLoftedGeometry({
    ringCount: curveSteps,
    segmentCount: radialSteps,
    fillVertex(_r, _s, uCoord, vCoord, positions, uvs) {
      yokeCurve.getPointAt(vCoord, centerScratch);
      yokeCurve.getTangentAt(vCoord, tangentScratch).normalize();
      normalScratch.crossVectors(tangentScratch, sideX).normalize();

      const endDist = Math.min(vCoord, 1 - vCoord);
      const pillZone = 0.07;
      const capFactor =
        endDist < pillZone
          ? 0.04 + 0.96 * Math.sin((endDist / pillZone) * Math.PI * 0.5)
          : 1.0;

      const halfThickX = HEADPHONE_DIMENSIONS.yokeArmHalfThick * capFactor;
      const halfWidthN = HEADPHONE_DIMENSIONS.yokeArmHalfWidth * capFactor;
      const theta = uCoord * Math.PI * 2;
      const pt = evalSuperellipse(Math.cos(theta), Math.sin(theta), halfThickX, halfWidthN, 2 / 2.6);

      positions.push(
        centerScratch.x + pt.x,
        centerScratch.y + normalScratch.y * pt.y,
        centerScratch.z + normalScratch.z * pt.y,
      );
      uvs.push(uCoord, vCoord * 4);
    },
  });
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

  // Broad stainless slider blade hidden flush until extended.
  const sliderArmGeometry = new THREE.CylinderGeometry(
    HEADPHONE_DIMENSIONS.sliderRadius,
    HEADPHONE_DIMENSIONS.sliderRadius,
    1,
    24,
  );
  sliderArmGeometry.scale(HEADPHONE_DIMENSIONS.sliderScaleX, 1, HEADPHONE_DIMENSIONS.sliderScaleZ);
  const sliderArm = new THREE.Mesh(sliderArmGeometry, materials.sliderStemMaterial);
  sliderArm.name = "sliderArm";
  sideAssembly.add(sliderArm);

  // Stepped folding hinge + slider seam collar at y = -sliderBaseExposedLength.
  const foldPivot = new THREE.Group();
  foldPivot.name = "foldPivot";
  foldPivot.position.y = -HEADPHONE_DIMENSIONS.sliderBaseExposedLength;

  const swivelPivot = new THREE.Group();
  swivelPivot.name = "swivelPivot";

  const shoulderGroup = new THREE.Group();
  shoulderGroup.name = `${sideLabel}ShoulderHousing`;
  const shoulderMesh = new THREE.Mesh(createFlaredShoulderGeometry(sideSign), materials.matteShellMaterial);
  shoulderMesh.name = `${sideLabel}ShoulderMesh`;
  const swivelPartingCollarMesh = new THREE.Mesh(
    createSwivelPartingCollarGeometry(sideSign),
    materials.seamMaterial,
  );
  swivelPartingCollarMesh.name = `${sideLabel}SwivelPartingCollar`;
  const sonyWordmarkMesh = createShoulderSonyWordmark(sideSign, materials);
  shoulderGroup.add(shoulderMesh, swivelPartingCollarMesh, sonyWordmarkMesh);

  const yokeForkMesh = new THREE.Mesh(createHangerCrescentGeometry(sideSign), materials.matteShellMaterial);
  yokeForkMesh.name = `${sideLabel}HangerCrescent`;

  // Tilt pivot sits at the fork pin axis (~10 o'clock / ~2 o'clock) so fork tips stay locked onto the oval bevel.
  const tiltPivot = new THREE.Group();
  tiltPivot.name = "tiltPivot";
  tiltPivot.position.set(0, -0.398, 0);

  const { earcupGroup, touchFaceMesh, earcupShell, earpadCushion, acousticScrim } = createEarcupAssembly(
    sideSign,
    materials,
  );
  const sweepPivot = new THREE.Group();
  sweepPivot.name = "sweepPivot";
  sweepPivot.position.set(-sideSign * 0.125, 0, 0.010);
  earcupGroup.position.set(0, -0.278, 0);
  sweepPivot.add(earcupGroup);

  tiltPivot.add(sweepPivot);
  swivelPivot.add(shoulderGroup, yokeForkMesh, tiltPivot);
  foldPivot.add(swivelPivot);
  sliderTrackGroup.add(foldPivot);

  let currentExtension = 0;
  let currentSwivel = 0;
  let currentFold = 0;

  function updateSliderGeometry(extRatio, foldRatio) {
    const travelOffset = extRatio * HEADPHONE_DIMENSIONS.sliderMaxExtension;
    const stowSlide = (sideSign > 0 ? 0.12 : 0.06) * foldRatio;
    const topAnchorY = HEADPHONE_DIMENSIONS.sliderTopAnchorY;
    const bottomSwivelY = -(HEADPHONE_DIMENSIONS.sliderBaseExposedLength + travelOffset + stowSlide);

    sliderArm.scale.set(1, topAnchorY - bottomSwivelY, 1);
    sliderArm.position.y = (topAnchorY + bottomSwivelY) / 2;
    sliderTrackGroup.position.y = -travelOffset;
    foldPivot.position.y = -(HEADPHONE_DIMENSIONS.sliderBaseExposedLength + stowSlide);
  }

  function setExtension(extensionRatio) {
    const clampedExtension = clampUnitRange(extensionRatio);
    if (clampedExtension === currentExtension) return;
    currentExtension = clampedExtension;
    updateSliderGeometry(currentExtension, currentFold);
  }

  function applyArticulation() {
    const neutralFactor = clampUnitRange(1 - Math.max(currentSwivel, currentFold) / 0.85);
    updateSliderGeometry(currentExtension, currentFold);
    // Asymmetric WH-1000XM4 case fold (at fold=0.88, swivel=0.92) with stowSlide = (0.12 / 0.06) * fold (0 when fold=0):
    // sideSign < 0 folds 31.5 deg (27.7 deg actual) into 10:00 upper-left bay; sideSign > 0 folds 117 deg (103.0 deg actual) into 4:30 lower-right bay,
    // guaranteeing minClr >= 0.030 and clean fit inside the 1.05 x 1.28 elongated case at rotZ = -1.35..-1.50.
    const sideFoldAngle =
      sideSign > 0
        ? THREE.MathUtils.degToRad(117)
        : THREE.MathUtils.degToRad(31.5);
    foldPivot.rotation.z = -sideSign * currentFold * sideFoldAngle;
    foldPivot.rotation.x = 0;
    swivelPivot.rotation.y =
      -sideSign * currentSwivel * HEADPHONE_DIMENSIONS.earcupFlatFoldAngleRadians;
    tiltPivot.rotation.z =
      -sideSign * HEADPHONE_DIMENSIONS.earcupInwardTiltRadians * neutralFactor;
    tiltPivot.rotation.x = 0;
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
