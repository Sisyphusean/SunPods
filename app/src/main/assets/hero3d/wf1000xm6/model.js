import * as THREE from 'three';
import { GLTFLoader } from '../lib/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from '../lib/addons/loaders/DRACOLoader.js';
import { BH, WF6_BUD, WF6_CASE, WF6_HERO } from './dimensions.js';
import { clamp01, disposeGroupGeometries, smooth01 } from './geometryUtils.js';
import { createWf6Materials } from './materials.js';
import { createWf6Earbud } from './earbud.js';
import { createWf6ChargingCase } from './chargingCase.js';

const BUD_GLB_URL = new URL('./wf1000xm6_bud.glb', import.meta.url).href;
const TRAY_GLB_URL = new URL('./wf1000xm6_case_tray.glb', import.meta.url).href;
const BRAND_ATLAS_URL = new URL('../c710n_marks.png', import.meta.url).href;
const DRACO_DECODER_URL = new URL('../lib/draco/', import.meta.url).href;

let fallbackLoader = null;
function getLoader(ctx) {
  if (ctx && ctx.loader) return ctx.loader;
  if (!fallbackLoader) {
    // Module-level singleton DRACOLoader (never disposed so subsequent device switches stay alive)
    const draco = new DRACOLoader().setDecoderPath(DRACO_DECODER_URL).setDecoderConfig({ type: 'wasm' });
    fallbackLoader = new GLTFLoader().setDRACOLoader(draco);
  }
  return fallbackLoader;
}

export function createWf6Model(ctx, initialColorway = 'black') {
  const { patched, merge, makeFinishCopy } = ctx;
  const ov = ctx.DEBUG && ctx.overrides ? ctx.overrides : null;
  const HERO = ov && merge ? merge(WF6_HERO, ov.HERO) : WF6_HERO;
  const BUD = ov && merge ? merge(WF6_BUD, ov.BUD) : WF6_BUD;
  const CASE = ov && merge ? merge(WF6_CASE, ov.CASE) : WF6_CASE;

  const mats = createWf6Materials(patched, initialColorway);
  const { M, FINISHES, KEYS } = mats;

  const budsRoot = new THREE.Group();
  budsRoot.name = 'WF6_BudsRoot';

  const pivotR = new THREE.Group();
  pivotR.name = 'WF6_PivotR';
  const pivotL = new THREE.Group();
  pivotL.name = 'WF6_PivotL';
  budsRoot.add(pivotR, pivotL);

  const kase = createWf6ChargingCase(mats.M, null);
  kase.root.name = 'WF6_CaseRoot';
  kase.root.add(kase.spin);
  kase.root.matrixAutoUpdate = false;

  const caseScale = (HERO.caseScale * 6.48) / (2 * CASE.A);
  const CASE_REST_MAT = new THREE.Matrix4()
    .makeTranslation(0, HERO.caseDy, 0)
    .multiply(ctx.caseRest || new THREE.Matrix4())
    .multiply(new THREE.Matrix4().makeScale(caseScale, caseScale, caseScale));
  kase.root.matrix.copy(CASE_REST_MAT);

  let budR = null;
  let budL = null;
  const pivotRestR = new THREE.Vector3();
  const pivotRestL = new THREE.Vector3();
  const budInvR = new THREE.Matrix4();
  const budInvL = new THREE.Matrix4();
  let loadedReady = false;
  let lastPoseSt = null;
  let lastPoseActive = false;

  const LID_OPEN = (CASE.lidOpenDeg * Math.PI) / 180;
  const pair = { R: 0, L: 0 };
  const _vUp = new THREE.Vector3(0, 1, 0);
  const _p0 = new THREE.Vector3();
  const _p1 = new THREE.Vector3();
  const _s0 = new THREE.Vector3();
  const _s1 = new THREE.Vector3();
  const _q0 = new THREE.Quaternion();
  const _q1 = new THREE.Quaternion();
  const _m0 = new THREE.Matrix4();
  const _mRootInv = new THREE.Matrix4();
  const _mDrop = new THREE.Matrix4();
  const _mDropScale = new THREE.Matrix4();

  const loader = getLoader(ctx);
  const loadGlb = (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej));
  const loadBrandImg = () => {
    if (typeof Image === 'undefined') return Promise.resolve(null);
    return new Promise((res) => {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = BRAND_ATLAS_URL;
    });
  };

  const ready = Promise.all([loadGlb(BUD_GLB_URL), loadGlb(TRAY_GLB_URL), loadBrandImg()]).then(([budGltf, trayGltf, brandImg]) => {
    if (brandImg) mats.setBrandAtlas(brandImg);
    const budTemplate = budGltf.scene;
    const trayTemplate = trayGltf.scene;

    // 1. Mount Pass 16 hero freestanding earbuds built from H3D bud shell + raycast details
    budR = createWf6Earbud('R', mats.M, budTemplate, mats.M.budShell);
    budL = createWf6Earbud('L', mats.M, budTemplate, mats.M.budShell);

    budL.scale.setScalar(HERO.scale);
    budL.position.set(HERO.posL[0], HERO.posL[1] + HERO.dy, HERO.posL[2]);
    budL.rotation.set(HERO.rotL[0], HERO.rotL[1], HERO.rotL[2], 'XYZ');

    budR.scale.setScalar(HERO.scale);
    budR.position.set(HERO.posR[0], HERO.posR[1] + HERO.dy, HERO.posR[2]);
    budR.rotation.set(HERO.rotR[0], HERO.rotR[1], HERO.rotR[2], 'XYZ');

    pivotR.add(budR);
    pivotL.add(budL);

    for (const [pivot, bud] of [[pivotR, budR], [pivotL, budL]]) {
      pivot.updateMatrixWorld(true);
      const center = new THREE.Box3().setFromObject(bud).getCenter(new THREE.Vector3()).sub(pivot.position);
      center.y = 0;
      bud.position.sub(center);
      pivot.position.add(center);
    }
    pivotRestR.copy(pivotR.position);
    pivotRestL.copy(pivotL.position);
    budInvR.compose(budR.position, budR.quaternion, budR.scale).invert();
    budInvL.compose(budL.position, budL.quaternion, budL.scale).invert();

    // 2. Mount sculpted H3D cradle tray and cloned seated buds inside open wells (avoids re-running H3D smoothing/raycasts)
    kase.mountTray(trayTemplate);
    for (const an of kase.anchors) {
      const src = an.side === 'L' ? budL : budR;
      const seatedBud = src.clone(true);
      seatedBud.position.set(0, 0, 0);
      seatedBud.rotation.set(0, 0, 0);
      seatedBud.scale.setScalar(CASE.budSeat.scale);
      seatedBud.userData.inCase = true;
      an.node.add(seatedBud);
      an.bud = seatedBud;
    }

    loadedReady = true;
    budTemplate.traverse((o) => {
      if (!o.isMesh) return;
      if (o.geometry) o.geometry.dispose();
      const matsArr = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of matsArr) { if (m && typeof m.dispose === 'function') m.dispose(); }
    });
    trayTemplate.traverse((o) => {
      if (!o.isMesh) return;
      if (o.geometry) o.geometry.dispose();
      const matsArr = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of matsArr) { if (m && typeof m.dispose === 'function') m.dispose(); }
    });
    if (lastPoseSt) {
      applyPose(lastPoseSt, lastPoseActive);
    }
  });

  function applyFinish(f, cname) {
    mats.applyFinish(f, cname);
  }

  const finishCopy = makeFinishCopy
    ? makeFinishCopy(FINISHES, KEYS)
    : (name, from) => {
        const src = from || FINISHES[name] || FINISHES.black;
        return Object.fromEntries(KEYS.map((k) => [k, src[k].slice()]));
      };

  function applyPose(st, active) {
    lastPoseSt = st ? { ...st } : null;
    lastPoseActive = active;
    budsRoot.visible = active && loadedReady && (st.model === 'buds' || (st.caseProgress !== undefined && st.caseProgress < 0.72));
    kase.root.visible = active && loadedReady && (st.model === 'case' || (st.caseProgress !== undefined && st.caseProgress > 0.0005));
    if (!active || !loadedReady) return;

    const a = ((st.angle || 0) * Math.PI) / 180;
    if (st.caseProgress === undefined) {
      kase.root.matrix.copy(CASE_REST_MAT);
      pivotR.position.copy(pivotRestR);
      pivotR.rotation.set(0, a, 0);
      pivotR.scale.set(1, 1, 1);
      pivotL.position.copy(pivotRestL);
      pivotL.rotation.set(0, -a, 0);
      pivotL.scale.set(1, 1, 1);
      kase.spin.rotation.y = a;
      kase.lid.rotation.x = -LID_OPEN * (st.lid || 0);
      for (const an of kase.anchors) {
        an.node.position.y = an.y - CASE.budSeat.drop * (1 - Math.min(1, (st.lid || 0) * 1.6)) + (pair[an.side] || 0);
        an.node.visible = true;
      }
      budsRoot.visible = st.model === 'buds';
      kase.root.visible = st.model === 'case';
      return;
    }

    const p = clamp01(st.caseProgress);
    if (p <= 0.0005) {
      kase.root.visible = false;
      kase.root.matrix.copy(CASE_REST_MAT);
      pivotR.position.copy(pivotRestR);
      pivotR.rotation.set(0, a, 0);
      pivotR.scale.set(1, 1, 1);
      pivotL.position.copy(pivotRestL);
      pivotL.rotation.set(0, -a, 0);
      pivotL.scale.set(1, 1, 1);
      budsRoot.visible = true;
      return;
    }

    if (p >= 0.72) {
      const lidT = smooth01(clamp01((1 - p) / 0.28));
      kase.root.matrix.copy(CASE_REST_MAT);
      kase.spin.rotation.y = a;
      kase.lid.rotation.x = -LID_OPEN * lidT;
      for (const an of kase.anchors) {
        an.node.position.y = an.y - CASE.budSeat.drop * (1 - Math.min(1, lidT * 1.6)) + (pair[an.side] || 0);
        an.node.visible = true;
      }
      kase.root.visible = true;
      budsRoot.visible = false;
      return;
    }

    const liftT = smooth01(clamp01((0.72 - p) / 0.58));
    const dropT = smooth01(clamp01((0.58 - p) / 0.44));

    kase.root.matrix.copy(CASE_REST_MAT);
    kase.spin.rotation.y = a;
    kase.lid.rotation.x = -LID_OPEN;
    for (const an of kase.anchors) {
      an.node.position.y = an.y + (pair[an.side] || 0);
      an.node.visible = false;
    }
    kase.root.updateMatrixWorld(true);
    budsRoot.updateWorldMatrix(true, false);
    _mRootInv.copy(budsRoot.matrixWorld).invert();

    const arcSin = Math.sin(Math.PI * liftT);
    for (const an of kase.anchors) {
      if (!an.bud) continue;
      const isR = an.side === 'R';
      const pivot = isR ? pivotR : pivotL;
      const rest = isR ? pivotRestR : pivotRestL;
      const inv = isR ? budInvR : budInvL;
      const spinAng = isR ? a : -a;
      _m0.copy(an.bud.matrixWorld).multiply(inv).premultiply(_mRootInv);
      _m0.decompose(_p0, _q0, _s0);
      _p1.copy(rest);
      _q1.setFromAxisAngle(_vUp, spinAng);
      _s1.set(1, 1, 1);
      pivot.position.lerpVectors(_p0, _p1, liftT);
      pivot.position.y += arcSin * (isR ? 1.45 : 0.70);
      pivot.position.z += arcSin * (isR ? 0.85 : 0.90);
      pivot.quaternion.slerpQuaternions(_q0, _q1, liftT);
      pivot.scale.lerpVectors(_s0, _s1, liftT);
    }

    const sDrop = 1 - 0.35 * dropT;
    _mDropScale.makeScale(sDrop, sDrop, sDrop);
    _mDrop.makeTranslation(0, -5.2 * dropT, 0).multiply(CASE_REST_MAT).multiply(_mDropScale);
    kase.root.matrix.copy(_mDrop);
    kase.root.visible = dropT < 0.995;
    budsRoot.visible = true;
  }

  return {
    buds: { root: budsRoot, pivotL, pivotR, get budL() { return budL; }, get budR() { return budR; } },
    kase,
    handlesCaseProgress: true,
    precompileClosedBoth: true,
    FINISHES,
    KEYS,
    finishCopy,
    applyFinish,
    applyPose,
    LID_OPEN,
    ready,
    M,
    BUD,
    CASE,
    BH,
    pair,
    setClayMode: mats.setClayMode,
    dispose() {
      disposeGroupGeometries(budsRoot);
      disposeGroupGeometries(kase.root);
      mats.dispose();
    },
  };
}
