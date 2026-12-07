import * as THREE from "three";
import { GLTFLoader } from "../lib/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "../lib/addons/loaders/DRACOLoader.js";
import { clampUnitRange } from "./dimensions.js";
import { disposeObjectGeometries } from "./geometryUtils.js";
import { createHeadphoneMaterials } from "./materials.js";
import { createModelBandTextTexture } from "./textures.js";

const PHONE_GLB_URL = new URL("./wh1000xm4_phones.glb", import.meta.url).href;
const DRACO_DECODER_URL = new URL("../lib/draco/", import.meta.url).href;

// Exact collar hinge pivots & surface decal anchors measured from remeshed wh1000xm4_phones.glb
const LEFT_COLLAR_PIVOT = new THREE.Vector3(0.7657, 1.17, -0.0020);
const RIGHT_COLLAR_PIVOT = new THREE.Vector3(-0.7665, 1.17, 0.0036);

function makeBasisQuaternion(normalVec) {
  const n = normalVec.clone().normalize();
  const up = Math.abs(n.y) > 0.96 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
  const xAxis = new THREE.Vector3().crossVectors(up, n).normalize();
  const yAxis = new THREE.Vector3().crossVectors(n, xAxis).normalize();
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, n));
  return { n, xAxis, yAxis, q };
}

function makeOrientedPlane(name, width, height, normalVec, posVec, material, opts = {}) {
  const segX = opts.segX || 8;
  const segY = opts.segY || 4;
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  if (opts.curveDepth) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      const u = pos.getX(i) / (width * 0.5);
      pos.setZ(i, pos.getZ(i) - opts.curveDepth * u * u);
    }
    geo.computeVertexNormals();
  }
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  const { n, q } = makeBasisQuaternion(normalVec);
  mesh.quaternion.copy(q);
  mesh.position.copy(posVec).addScaledVector(n, opts.offset ?? 0.003);
  mesh.renderOrder = opts.renderOrder ?? 4;
  return mesh;
}

function makeOvalEarwellDisc(name, posVec, normalVec, material) {
  const geo = new THREE.CircleGeometry(1, 48);
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  const { n, q } = makeBasisQuaternion(normalVec);
  mesh.quaternion.copy(q);
  mesh.scale.set(0.115, 0.195, 1);
  mesh.position.copy(posVec).addScaledVector(n, 0.008);
  mesh.renderOrder = 5;
  return mesh;
}

function makeMicVent(name, posVec, normalVec, materials) {
  const group = new THREE.Group();
  group.name = name;
  const { n, q } = makeBasisQuaternion(normalVec);
  group.quaternion.copy(q);
  group.position.copy(posVec).addScaledVector(n, 0.0012);

  const bezelGeo = new THREE.CylinderGeometry(1, 1, 1, 24);
  bezelGeo.rotateX(Math.PI / 2);
  const bezel = new THREE.Mesh(bezelGeo, materials.metallicAccentMaterial);
  bezel.name = `${name}Bezel`;
  bezel.scale.set(0.022, 0.008, 0.0025);

  const grilleGeo = new THREE.CylinderGeometry(1, 1, 1, 24);
  grilleGeo.rotateX(Math.PI / 2);
  const grille = new THREE.Mesh(grilleGeo, materials.micGrilleMaterial);
  grille.name = `${name}Grille`;
  grille.scale.set(0.017, 0.005, 0.0030);
  grille.position.z = 0.0005;

  group.add(bezel, grille);
  return group;
}

function makeUsbPort(posVec, normalVec, materials) {
  const group = new THREE.Group();
  group.name = "usbPort";
  const { n, q } = makeBasisQuaternion(normalVec);
  group.quaternion.copy(q);
  group.position.copy(posVec).addScaledVector(n, 0.0008);

  const collarGeo = new THREE.CylinderGeometry(1, 1, 1, 24);
  collarGeo.rotateX(Math.PI / 2);
  const collar = new THREE.Mesh(collarGeo, materials.usbMetalLinerMaterial);
  collar.scale.set(0.026, 0.011, 0.0020);

  const boreGeo = new THREE.CylinderGeometry(1, 1, 1, 24);
  boreGeo.rotateX(Math.PI / 2);
  const bore = new THREE.Mesh(boreGeo, materials.recessedCavityMaterial);
  bore.scale.set(0.019, 0.007, 0.0025);
  bore.position.z = 0.0004;

  group.add(collar, bore);
  return group;
}

function createSideControlsRig(materials) {
  // Sleek rounded capsule Power & CUSTOM pills, flush status LED, and flush 3.5mm jack on left rim.
  const pwrPos = new THREE.Vector3(-0.3600, -0.8753, -0.3848);
  const { n: pwrN, xAxis: tangent, q: pwrQ } = makeBasisQuaternion(new THREE.Vector3(-0.0745, -0.3763, -0.9235));

  const powerButton = new THREE.Group();
  powerButton.name = "powerButton";
  powerButton.position.copy(pwrPos).addScaledVector(pwrN, 0.0035);
  powerButton.quaternion.copy(pwrQ);

  const powerCapGeo = new THREE.CapsuleGeometry(0.009, 0.036, 8, 16);
  powerCapGeo.rotateZ(Math.PI / 2);
  const powerButtonCap = new THREE.Mesh(powerCapGeo, materials.buttonMaterial);
  powerButtonCap.name = "powerButtonCap";
  powerButtonCap.scale.set(1, 1, 0.55);
  powerButton.add(powerButtonCap);

  const statusLed = new THREE.Mesh(new THREE.CircleGeometry(0.006, 16), materials.statusLedMaterial);
  statusLed.name = "statusLed";
  statusLed.position.copy(pwrPos).addScaledVector(tangent, 0.044).addScaledVector(pwrN, 0.0020);
  statusLed.quaternion.copy(pwrQ);

  const customPos = new THREE.Vector3(-0.3165, -0.7631, -0.4014);
  const { n: customN, q: customQ } = makeBasisQuaternion(new THREE.Vector3(-0.0510, -0.1615, -0.9855));
  const customButton = new THREE.Group();
  customButton.name = "customButton";
  customButton.position.copy(customPos).addScaledVector(customN, 0.0030);
  customButton.quaternion.copy(customQ);

  const customCapGeo = new THREE.CapsuleGeometry(0.009, 0.052, 8, 16);
  customCapGeo.rotateZ(Math.PI / 2);
  const customCap = new THREE.Mesh(customCapGeo, materials.buttonMaterial);
  customCap.scale.set(1, 1, 0.55);
  customButton.add(customCap);

  const jackPos = new THREE.Vector3(-0.4296, -1.1579, 0.0011);
  const { n: jackN, q: jackQ } = makeBasisQuaternion(new THREE.Vector3(0.1225, -0.9924, -0.0086));
  const audioJack = new THREE.Group();
  audioJack.name = "audioJack";
  audioJack.position.copy(jackPos).addScaledVector(jackN, 0.0008);
  audioJack.quaternion.copy(jackQ);

  const jackRingGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.0020, 24);
  jackRingGeo.rotateX(Math.PI / 2);
  const jackRing = new THREE.Mesh(jackRingGeo, materials.satinMetalMaterial);
  const jackBoreGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.0025, 24);
  jackBoreGeo.rotateX(Math.PI / 2);
  const jackBore = new THREE.Mesh(jackBoreGeo, materials.recessedCavityMaterial);
  jackBore.position.z = 0.0004;
  audioJack.add(jackRing, jackBore);

  return { powerButton, statusLed, customButton, audioJack };
}

function createRimSlotRig(sideSign, pivotPos, materials) {
  const sideLabel = sideSign > 0 ? "left" : "right";
  const sideAssembly = new THREE.Group();
  sideAssembly.name = `${sideLabel}SideAssembly`;
  sideAssembly.position.copy(pivotPos);

  const foldPivot = new THREE.Group();
  foldPivot.name = "foldPivot";
  const swivelPivot = new THREE.Group();
  swivelPivot.name = "swivelPivot";
  const cupHolder = new THREE.Group();
  cupHolder.name = `${sideLabel}CupHolder`;

  swivelPivot.add(cupHolder);
  foldPivot.add(swivelPivot);
  sideAssembly.add(foldPivot);

  let currentExtension = 0;
  let currentSwivel = 0;
  let currentFold = 0;

  function applyArticulation() {
    // Keep neutral pose strictly at rest (0 offset when fold == 0 & swivel == 0).
    const stowSlide = (sideSign > 0 ? 0.095 : 0.055) * currentFold;
    foldPivot.position.set(-sideSign * stowSlide * 0.25, -stowSlide * 0.85 - currentExtension * 0.14, 0);

    // Level the baked ~22 deg resting cup cant during swivel/fold so cups lie flat face-up inside the case.
    const flattenT = clampUnitRange(Math.max(currentSwivel, currentFold) / 0.85);
    cupHolder.rotation.set(0, 0, sideSign * 0.387 * flattenT);

    const sideFoldAngle = sideSign > 0 ? THREE.MathUtils.degToRad(116) : THREE.MathUtils.degToRad(27);
    foldPivot.rotation.set(0, 0, -sideSign * currentFold * sideFoldAngle);
    swivelPivot.rotation.set(0, -sideSign * currentSwivel * Math.PI * 0.52, 0);
  }

  return {
    sideAssembly,
    foldPivot,
    swivelPivot,
    cupHolder,
    earcupShell: null,
    setExtension(v) {
      currentExtension = clampUnitRange(v);
      applyArticulation();
    },
    setSwivel(v) {
      currentSwivel = clampUnitRange(v);
      applyArticulation();
    },
    setFold(v) {
      currentFold = clampUnitRange(v);
      applyArticulation();
    },
  };
}

export function createWh1000Xm4Model(initialColorway = "black", options = {}) {
  const rootGroup = new THREE.Group();
  rootGroup.name = "sonyWh1000Xm4";

  const modelAnchorGroup = new THREE.Group();
  modelAnchorGroup.name = "wh1000xm4Anchor";
  rootGroup.add(modelAnchorGroup);

  const materials = createHeadphoneMaterials(initialColorway, options);
  const decorate = typeof options.decorateMaterial === "function" ? options.decorateMaterial : (m) => m;

  const bandDecalTex = createModelBandTextTexture("WH-1000XM4", "#ffffff");
  const bandDecalMat = decorate(
    new THREE.MeshStandardMaterial({
      color: materials.nfcBadgeMaterial.color.clone(),
      map: bandDecalTex,
      transparent: true,
      alphaTest: 0.12,
      roughness: 0.45,
      metalness: 0.10,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );

  const headbandAssembly = new THREE.Group();
  headbandAssembly.name = "headbandAssembly";

  const leftSide = createRimSlotRig(1, LEFT_COLLAR_PIVOT, materials);
  const rightSide = createRimSlotRig(-1, RIGHT_COLLAR_PIVOT, materials);
  modelAnchorGroup.add(headbandAssembly, leftSide.sideAssembly, rightSide.sideAssembly);

  const materialMap = {
    mat_shell: materials.matteShellMaterial,
    mat_touchface: materials.touchFaceMaterial,
    mat_leather: materials.leatheretteMaterial,
    mat_scrim: materials.acousticScrimMaterial,
    mat_mic_gold: materials.metallicAccentMaterial,
  };

  let loader = options.loader;
  let ownedDraco = null;
  if (!loader) {
    ownedDraco = new DRACOLoader().setDecoderPath(DRACO_DECODER_URL).setDecoderConfig({ type: "wasm" });
    loader = new GLTFLoader().setDRACOLoader(ownedDraco);
  }

  const ready = new Promise((resolve, reject) => {
    loader.load(
      PHONE_GLB_URL,
      (gltf) => {
        const scene = gltf.scene;
        const hbNode = scene.getObjectByName("headband");
        const lcNode = scene.getObjectByName("left_cup");
        const rcNode = scene.getObjectByName("right_cup");

        for (const node of [hbNode, lcNode, rcNode]) {
          if (!node) continue;
          node.traverse((child) => {
            if (!child.isMesh) return;
            const slotName = child.material?.name || "";
            if (materialMap[slotName]) {
              child.material.dispose();
              child.material = materialMap[slotName];
            }
          });
        }

        if (hbNode) {
          hbNode.position.set(0, 0, 0);
          headbandAssembly.add(hbNode);
          // Model number WH-1000XM4 decals on both outer temples
          headbandAssembly.add(
            makeOrientedPlane(
              "headbandModelLabelLeft",
              0.145,
              0.026,
              new THREE.Vector3(0.9492, 0.3108, -0.0145),
              new THREE.Vector3(0.7905, 1.342, -0.0068),
              bandDecalMat,
              { offset: 0.0028, curveDepth: 0.002 },
            ),
            makeOrientedPlane(
              "headbandModelLabelRight",
              0.145,
              0.026,
              new THREE.Vector3(-0.9492, 0.3108, -0.0145),
              new THREE.Vector3(-0.7905, 1.342, -0.0068),
              bandDecalMat,
              { offset: 0.0028, curveDepth: 0.002 },
            ),
          );
        }

        if (lcNode) {
          lcNode.position.set(0, 0, 0);
          leftSide.cupHolder.add(lcNode);
          leftSide.earcupShell = lcNode;

          leftSide.cupHolder.add(
            makeOvalEarwellDisc(
              "earwellScrimLeft",
              new THREE.Vector3(-0.3610, -0.6847, 0.0080),
              new THREE.Vector3(-0.9219, 0.3875, -0.0011),
              materials.acousticScrimMaterial,
            ),
            makeMicVent(
              "micVentLeft",
              new THREE.Vector3(0.0624, -0.2809, 0.0007),
              new THREE.Vector3(0.9988, -0.0480, -0.0014),
              materials,
            ),
            makeOrientedPlane(
              "sonyWordmarkLeft",
              0.215,
              0.054,
              new THREE.Vector3(0.9999, 0.0119, -0.0100),
              new THREE.Vector3(0.0694, -0.1253, -0.0036),
              materials.wordmarkMaterial,
              { offset: 0.0045, curveDepth: 0.004, renderOrder: 6 },
            ),
            makeOrientedPlane(
              "nfcLogoLeft",
              0.038,
              0.038,
              new THREE.Vector3(0.9228, -0.3853, -0.0005),
              new THREE.Vector3(0.7303, 0.3134, 0.008).sub(LEFT_COLLAR_PIVOT),
              materials.nfcBadgeMaterial,
              { offset: 0.0035, renderOrder: 6 },
            ),
          );
          const { powerButton, statusLed, customButton, audioJack } = createSideControlsRig(materials);
          leftSide.cupHolder.add(powerButton, statusLed, customButton, audioJack);
        }

        if (rcNode) {
          rcNode.position.set(0, 0, 0);
          rightSide.cupHolder.add(rcNode);
          rightSide.earcupShell = rcNode;

          rightSide.cupHolder.add(
            makeOvalEarwellDisc(
              "earwellScrimRight",
              new THREE.Vector3(0.3641, -0.6907, 0.0092),
              new THREE.Vector3(0.9217, 0.3877, -0.0070),
              materials.acousticScrimMaterial,
            ),
            makeMicVent(
              "micVentRight",
              new THREE.Vector3(-0.0611, -0.2814, 0.0),
              new THREE.Vector3(-0.9985, -0.0524, 0.0139),
              materials,
            ),
            makeOrientedPlane(
              "sonyWordmarkRight",
              0.215,
              0.054,
              new THREE.Vector3(-0.9999, 0.0115, 0.0037),
              new THREE.Vector3(-0.0685, -0.1244, 0.0011),
              materials.wordmarkMaterial,
              { offset: 0.0045, curveDepth: 0.004, renderOrder: 6 },
            ),
            makeUsbPort(
              new THREE.Vector3(0.4318, -1.1578, 0.0003),
              new THREE.Vector3(-0.1129, -0.9936, 0.0007),
              materials,
            ),
          );
        }

        rootGroup.updateMatrixWorld(true);
        if (ownedDraco) {
          ownedDraco.dispose();
          ownedDraco = null;
        }
        resolve();
      },
      undefined,
      reject,
    );
  });

  function applyLinearColors(finishObj) {
    materials.applyLinearColors(finishObj);
    if (finishObj.nfc) {
      bandDecalMat.color.setRGB(finishObj.nfc[0], finishObj.nfc[1], finishObj.nfc[2]);
    }
  }

  return {
    rootGroup,
    materials,
    ready,
    applyLinearColors,
    setSliderExtension(v) {
      leftSide.setExtension(v);
      rightSide.setExtension(v);
    },
    setEarcupSwivel(v) {
      leftSide.setSwivel(v);
      rightSide.setSwivel(v);
    },
    setFold(v) {
      leftSide.setFold(v);
      rightSide.setFold(v);
    },
    setHeadbandFlex() {},
    dispose() {
      disposeObjectGeometries(rootGroup);
      materials.dispose();
      bandDecalMat.dispose();
      bandDecalTex.dispose();
      if (ownedDraco) ownedDraco.dispose();
    },
    parts: {
      headbandAssembly,
      leftSide,
      rightSide,
    },
  };
}
