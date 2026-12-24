import * as THREE from 'three';
import { GLTFLoader } from '../lib/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from '../lib/addons/loaders/DRACOLoader.js';
import { WF6_SPECS, WF6_ANCHORS, WF6_CASE, WF6_HERO, WF6_LIGHTING } from './dimensions.js';
import { clamp01, disposeGroupGeometries, smooth01 } from './geometryUtils.js';
import { createSonyWordmarkTexture } from './textures.js';
import {
  WF6_V2_FINISHES,
  WF6_ADAPTER_FINISHES,
  WF6_ADAPTER_KEYS,
  createResinGrainTextures,
  createMaterialSet,
  applyV2Finish,
} from './materials.js';
import { buildWf6BudPair } from './earbud.js';
import { buildWf6Case } from './chargingCase.js';

// Drops wf1000xm6_case_tray.glb & c710n_marks.png completely — loads ONLY 100 KB wf1000xm6_bud.glb!
const BUD_GLB_URL = new URL('./wf1000xm6_bud.glb', import.meta.url).href;
const DRACO_DECODER_URL = new URL('../lib/draco/', import.meta.url).href;
const MM_TO_CM = 0.1;

let fallbackLoader = null;
function getLoader(ctx) {
  if (ctx && ctx.loader) return ctx.loader;
  if (!fallbackLoader) {
    // Module-level singleton DRACOLoader (NEVER call draco.dispose())
    const draco = new DRACOLoader().setDecoderPath(DRACO_DECODER_URL).setDecoderConfig({ type: 'wasm' });
    fallbackLoader = new GLTFLoader().setDRACOLoader(draco);
  }
  return fallbackLoader;
}

export function createWf6Model(ctx, initialColorway = 'black') {
  const { patched, merge, makeFinishCopy } = ctx;
  const ov = ctx.DEBUG && ctx.overrides ? ctx.overrides : null;
  const HERO = ov && merge ? merge(WF6_HERO, ov.HERO) : WF6_HERO;
  const CASE = ov && merge ? merge(WF6_CASE, ov.CASE) : WF6_CASE;
  const initKey = initialColorway === 'silver' ? 'silver' : 'black';

  const grainTextures = createResinGrainTextures();
  const matSet = createMaterialSet(patched, initKey, grainTextures);
  // Pure-white deterministic vector SONY mask shared across BOTH lid AND buds (zero brass cast on Silver!)
  const wordmarkMaskTex = createSonyWordmarkTexture('#ffffff');
  matSet.lidLogo.map = wordmarkMaskTex;
  matSet.lidLogo.needsUpdate = true;

  const caseAsm = buildWf6Case(WF6_SPECS, matSet);
  const caseMmGroup = new THREE.Group();
  caseMmGroup.name = 'WF6_CaseMmToCm';
  caseMmGroup.scale.setScalar(MM_TO_CM);
  caseMmGroup.add(caseAsm.group);

  const kaseRoot = new THREE.Group();
  kaseRoot.name = 'WF6_CaseRoot';
  const kaseSpin = new THREE.Group();
  kaseSpin.name = 'WF6_CaseSpin';
  kaseSpin.add(caseMmGroup);
  kaseRoot.add(kaseSpin);
  kaseRoot.matrixAutoUpdate = false;

  const caseScale = (HERO.caseScale * 6.48) / (2 * CASE.A);
  const CASE_REST_MAT = new THREE.Matrix4()
    .makeTranslation(0, HERO.caseDy, 0)
    .multiply(ctx.caseRest || new THREE.Matrix4())
    .multiply(new THREE.Matrix4().makeScale(caseScale, caseScale, caseScale));
  kaseRoot.matrix.copy(CASE_REST_MAT);

  const kase = {
    root: kaseRoot,
    spin: kaseSpin,
    lid: caseAsm.lidPivot,
    anchors: caseAsm.anchors,
    setLidAngle: caseAsm.setLidAngle,
  };

  const budsRoot = new THREE.Group();
  budsRoot.name = 'WF6_BudsRoot';
  const pivotR = new THREE.Group(); pivotR.name = 'WF6_PivotR';
  const pivotL = new THREE.Group(); pivotL.name = 'WF6_PivotL';
  budsRoot.add(pivotR, pivotL);

  let budPair = null;
  let budR = null; let budL = null;
  const pivotRestR = new THREE.Vector3();
  const pivotRestL = new THREE.Vector3();
  const budInvR = new THREE.Matrix4();
  const budInvL = new THREE.Matrix4();
  let loadedReady = false;
  let currentColor = initKey;
  let lastPoseSt = null;
  let lastPoseActive = false;

  const LID_OPEN = (CASE.lidOpenDeg * Math.PI) / 180;
  const _vUp = new THREE.Vector3(0, 1, 0);
  const _p0 = new THREE.Vector3(); const _p1 = new THREE.Vector3();
  const _s0 = new THREE.Vector3(); const _s1 = new THREE.Vector3();
  const _q0 = new THREE.Quaternion(); const _q1 = new THREE.Quaternion();
  const _m0 = new THREE.Matrix4(); const _mRootInv = new THREE.Matrix4();
  const _mDrop = new THREE.Matrix4(); const _mDropScale = new THREE.Matrix4();

  const loader = getLoader(ctx);
  const ready = new Promise((res, rej) => loader.load(BUD_GLB_URL, res, undefined, rej)).then((budGltf) => {
    budPair = buildWf6BudPair(patched, budGltf.scene, WF6_SPECS, WF6_ANCHORS, matSet, wordmarkMaskTex, currentColor);

    const wrapMm = (obj, side) => {
      const g = new THREE.Group();
      g.name = `WF6_BudWrap_${side}`;
      g.scale.setScalar(MM_TO_CM);
      g.add(obj);
      return g;
    };

    budL = wrapMm(budPair.leftBud, 'L');
    budR = wrapMm(budPair.rightBud, 'R');
    budL.scale.multiplyScalar(HERO.scale);
    budL.position.set(HERO.posL[0], HERO.posL[1] + HERO.dy, HERO.posL[2]);
    budL.rotation.set(HERO.rotL[0], HERO.rotL[1], HERO.rotL[2], 'XYZ');
    budR.scale.multiplyScalar(HERO.scale);
    budR.position.set(HERO.posR[0], HERO.posR[1] + HERO.dy, HERO.posR[2]);
    budR.rotation.set(HERO.rotR[0], HERO.rotR[1], HERO.rotR[2], 'XYZ');

    pivotR.add(budR);
    pivotL.add(budL);
    for (const [pivot, bud] of [[pivotR, budR], [pivotL, budL]]) {
      pivot.updateMatrixWorld(true);
      const c = new THREE.Box3().setFromObject(bud).getCenter(new THREE.Vector3()).sub(pivot.position);
      c.y = 0;
      bud.position.sub(c);
      pivot.position.add(c);
    }
    pivotRestR.copy(pivotR.position);
    pivotRestL.copy(pivotL.position);
    budInvR.compose(budR.position, budR.quaternion, budR.scale).invert();
    budInvL.compose(budL.position, budL.quaternion, budL.scale).invert();

    // Clone seated buds directly into the case's mm-space cradle anchors
    for (const an of caseAsm.anchors) {
      const src = an.side === 'L' ? budPair.leftBud : budPair.rightBud;
      const seated = src.clone(true);
      seated.position.set(0, 0, 0);
      seated.rotation.set(0, 0, 0);
      seated.scale.setScalar(CASE.budSeat.scale);
      seated.userData.inCase = true;
      an.node.add(seated);
      an.bud = seated;
    }

    // Dispose raw GLB template resources (do NOT call draco.dispose()!)
    budGltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry?.dispose();
      const arr = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of arr) m?.dispose?.();
    });

    loadedReady = true;
    if (lastPoseSt) { applyPose(lastPoseSt, lastPoseActive); lastPoseSt = null; }
  });

  function setColorTarget(name) {
    currentColor = name === 'silver' ? 'silver' : 'black';
    applyV2Finish(matSet, currentColor);
    if (budPair) budPair.updateFinish(currentColor);
  }

  function applyFinish(f, cname) {
    if (cname && WF6_V2_FINISHES[cname]) { setColorTarget(cname); return; }
    if (!f) return;
    const t = Array.isArray(f.t) ? clamp01(f.t[0]) : (currentColor === 'silver' ? 1 : 0);
    const b = WF6_V2_FINISHES.black; const s = WF6_V2_FINISHES.silver;
    const lerp = (a, c) => a + (c - a) * t;
    const lerpArr = (col, a, c) => col.setRGB(lerp(a[0], c[0]), lerp(a[1], c[1]), lerp(a[2], c[2]), THREE.LinearSRGBColorSpace);

    const isSilver = t > 0.5;
    currentColor = isSilver ? 'silver' : 'black';
    const outerMap = isSilver ? grainTextures.speckleSilverMap : grainTextures.speckleBlackMap;
    const innerMap = isSilver ? grainTextures.speckleSilverInnerMap : grainTextures.speckleBlackInnerMap;
    if (matSet.body.map !== outerMap) { matSet.body.map = outerMap; matSet.body.needsUpdate = true; }
    if (matSet.bodySmooth.map !== outerMap) { matSet.bodySmooth.map = outerMap; matSet.bodySmooth.needsUpdate = true; }
    if (matSet.innerWell.map !== innerMap) { matSet.innerWell.map = innerMap; matSet.innerWell.needsUpdate = true; }
    if (matSet.innerWellAo.map !== innerMap) { matSet.innerWellAo.map = innerMap; matSet.innerWellAo.needsUpdate = true; }

    lerpArr(matSet.body.color, b.bodyLin, s.bodyLin);
    lerpArr(matSet.bodySmooth.color, b.bodySmoothLin, s.bodySmoothLin);
    lerpArr(matSet.lipClean.color, b.lipCleanLin, s.lipCleanLin);
    lerpArr(matSet.innerWell.color, b.innerWellLin, s.innerWellLin);
    lerpArr(matSet.innerWellAo.color, b.innerWellLin, s.innerWellLin);
    lerpArr(matSet.seamGroove.color, b.seamLin, s.seamLin);
    lerpArr(matSet.pairingRing.color, b.pairingRingLin, s.pairingRingLin);
    lerpArr(matSet.pinWell.color, b.pinWellLin, s.pinWellLin);
    lerpArr(matSet.hingeMetal.color, b.hingeMetalLin, s.hingeMetalLin);
    matSet.hingeMetal.anisotropy = lerp(b.hingeAnisotropy, s.hingeAnisotropy);
    lerpArr(matSet.usbBezel.color, b.usbBezelLin, s.usbBezelLin);
    lerpArr(matSet.bronzePin.color, b.bronzePinLin, s.bronzePinLin);
    lerpArr(matSet.ledOff.color, b.ledOffLin, s.ledOffLin);
    lerpArr(matSet.lidLogo.color, b.logoLin, s.logoLin);
    matSet.lidLogo.metalness = lerp(b.logoMetalness, s.logoMetalness);
    matSet.lidLogo.roughness = lerp(b.logoRoughness, s.logoRoughness);
    matSet.usbAo.opacity = lerp(b.aoUsbOpacity, s.aoUsbOpacity);
    matSet.pairAo.opacity = lerp(b.aoPairOpacity, s.aoPairOpacity);
    matSet.ledAo.opacity = lerp(b.aoLedOpacity, s.aoLedOpacity);
    if (budPair) budPair.updateFinishBlend(t);
  }

  const finishCopy = makeFinishCopy
    ? makeFinishCopy(WF6_ADAPTER_FINISHES, WF6_ADAPTER_KEYS)
    : (name, from) => {
        const src = from || WF6_ADAPTER_FINISHES[name] || WF6_ADAPTER_FINISHES.black;
        return Object.fromEntries(WF6_ADAPTER_KEYS.map((k) => [k, src[k].slice()]));
      };

  function applyPose(st, active) {
    if (!loadedReady) {
      lastPoseSt = st ? { ...st } : null;
      lastPoseActive = active;
      budsRoot.visible = false;
      kaseRoot.visible = false;
      return;
    }
    if (!active) {
      budsRoot.visible = false;
      kaseRoot.visible = false;
      return;
    }
    const a = ((st.angle || 0) * Math.PI) / 180;
    if (st.caseProgress === undefined || st.caseProgress === null) {
      kaseRoot.matrix.copy(CASE_REST_MAT);
      pivotR.position.copy(pivotRestR); pivotR.rotation.set(0, a, 0); pivotR.scale.set(1, 1, 1);
      pivotL.position.copy(pivotRestL); pivotL.rotation.set(0, -a, 0); pivotL.scale.set(1, 1, 1);
      kaseSpin.rotation.y = a;
      const lidRatio = st.lid || 0;
      caseAsm.setLidAngle(LID_OPEN * lidRatio);
      const showInside = lidRatio > 0.01;
      for (const an of caseAsm.anchors) {
        an.node.position.y = an.y - CASE.budSeat.drop * 10 * (1 - Math.min(1, lidRatio * 1.6));
        an.node.visible = showInside;
      }
      budsRoot.visible = st.model === 'buds';
      kaseRoot.visible = st.model === 'case';
      return;
    }

    const p = clamp01(st.caseProgress);
    if (p <= 0.0005) {
      kaseRoot.visible = false; kaseRoot.matrix.copy(CASE_REST_MAT);
      pivotR.position.copy(pivotRestR); pivotR.rotation.set(0, a, 0); pivotR.scale.set(1, 1, 1);
      pivotL.position.copy(pivotRestL); pivotL.rotation.set(0, -a, 0); pivotL.scale.set(1, 1, 1);
      budsRoot.visible = true;
      return;
    }
    if (p >= 0.72) {
      const lidT = smooth01((1 - p) / 0.28);
      kaseRoot.matrix.copy(CASE_REST_MAT);
      kaseSpin.rotation.y = a;
      caseAsm.setLidAngle(LID_OPEN * lidT);
      const showInside = lidT > 0.01;
      for (const an of caseAsm.anchors) {
        an.node.position.y = an.y - CASE.budSeat.drop * 10 * (1 - Math.min(1, lidT * 1.6));
        an.node.visible = showInside;
      }
      kaseRoot.visible = true;
      budsRoot.visible = false;
      return;
    }

    const liftT = smooth01((0.72 - p) / 0.58);
    const dropT = smooth01((0.58 - p) / 0.44);
    kaseRoot.matrix.copy(CASE_REST_MAT);
    kaseSpin.rotation.y = a;
    caseAsm.setLidAngle(LID_OPEN);
    for (const an of caseAsm.anchors) { an.node.position.y = an.y; an.node.visible = false; }
    kaseRoot.updateMatrixWorld(true);
    budsRoot.updateWorldMatrix(true, false);
    _mRootInv.copy(budsRoot.matrixWorld).invert();

    const arcSin = Math.sin(Math.PI * liftT);
    for (const an of caseAsm.anchors) {
      if (!an.bud) continue;
      const isR = an.side === 'R';
      const pivot = isR ? pivotR : pivotL;
      const rest = isR ? pivotRestR : pivotRestL;
      const inv = isR ? budInvR : budInvL;
      _m0.copy(an.bud.matrixWorld).multiply(inv).premultiply(_mRootInv);
      _m0.decompose(_p0, _q0, _s0);
      _p1.copy(rest); _q1.setFromAxisAngle(_vUp, isR ? a : -a); _s1.set(1, 1, 1);
      pivot.position.lerpVectors(_p0, _p1, liftT);
      pivot.position.y += arcSin * (isR ? 1.45 : 0.70);
      pivot.position.z += arcSin * (isR ? 0.85 : 0.90);
      pivot.quaternion.slerpQuaternions(_q0, _q1, liftT);
      pivot.scale.lerpVectors(_s0, _s1, liftT);
    }

    const sDrop = 1 - 0.35 * dropT;
    _mDropScale.makeScale(sDrop, sDrop, sDrop);
    _mDrop.makeTranslation(0, -5.2 * dropT, 0).multiply(CASE_REST_MAT).multiply(_mDropScale);
    kaseRoot.matrix.copy(_mDrop);
    kaseRoot.visible = dropT < 0.995;
    budsRoot.visible = true;
  }

  return {
    buds: { root: budsRoot, pivotL, pivotR, get budL() { return budL; }, get budR() { return budR; } },
    kase,
    handlesCaseProgress: true,
    precompileClosedBoth: true,
    FINISHES: WF6_ADAPTER_FINISHES,
    KEYS: WF6_ADAPTER_KEYS,
    LIGHTING: WF6_LIGHTING,
    finishCopy,
    applyFinish,
    setColorTarget,
    applyPose,
    LID_OPEN,
    ready,
    CASE,
    dispose() {
      disposeGroupGeometries(budsRoot);
      disposeGroupGeometries(kaseRoot);
      budPair?.dispose();
      caseAsm.dispose();
      matSet.dispose();
      grainTextures.dispose();
      wordmarkMaskTex.dispose();
    },
  };
}
