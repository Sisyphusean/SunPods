// SunPods hero: Sony WH-1000XM4C (2026 YY3013 refresh) over-ear headphones + carry case.
//
// Powered by dedicated wh1000xm4c/ modules & CAD-sharpened wh1000xm4c_phones.glb (zero edits to wh1000xm4/):
//   - 3 official colorways: black (WH1000XM4C/B), silver (WH1000XM4C/S), lavender (WH1000XM4C/V)
//   - Bright brushed platinum-silver SONY wordmarks & enlarged silver mic surrounds on all 3 finishes
//   - True physical stepped horseshoe yoke straddle cowls w/ rounded tongue tips + recessed horseshoe seam
//   - Symmetrical CAD-beveled elliptical touch plateau, straight 10/2 o'clock headband collar grooves,
//     inner recessed slider track & rectangular fold-hinge pocket
//   - Headband "WH-1000XM4" text & Left NFC N-Mark omitted; Left rim function button relabelled NC/AMB
//   - Upgraded carry case with official vector Clarendon SONY zipper pull, neutral base maps for Silver & Lavender,
//     coordinated fabric sheen, softer draping ribbon loop, and exterior rear slip pocket

import { clampUnitRange } from './wh1000xm4/dimensions.js';
import { createXm4cCarryCaseModel } from './wh1000xm4c/carryCase.js';
import { createWh1000Xm4cModel } from './wh1000xm4c/model.js';

const COLORWAYS = ['black', 'silver', 'lavender'];

function resolveXm4cColorway(name) {
  const k = String(name || 'black').trim().toLowerCase().replace(/[\s_-]+/g, '');
  if (k === 'lavender' || k === 'violet' || k === 'purple' || k === 'lilac') return 'lavender';
  if (k === 'silver' || k === 'platinumsilver' || k === 'platinum') return 'silver';
  return 'black';
}

function buildFinishes(THREE) {
  const tmp = new THREE.Color();
  const toLin = (hexOrCss) => {
    tmp.set(hexOrCss);
    return [tmp.r, tmp.g, tmp.b];
  };

  return {
    black: {
      // P0-8: Deep smooth carbon obsidian black matching xm4c_primary_image_black.png (zero dusty slate wash!)
      shell: [0.011, 0.012, 0.0135],
      touchFace: [0.0125, 0.0135, 0.015],
      leather: [0.009, 0.010, 0.0115],
      leatherSheen: toLin('#24272d'),
      slider: [0.013, 0.014, 0.0155],
      micBezel: [0.86, 0.76, 0.64],          // P0-3: lustrous warm champagne-gold metallic mic bezel!
      brandingAccent: [0.86, 0.76, 0.64],    // P0-4: lustrous warm champagne-gold metallic SONY foil!
      portChamfer: [0.011, 0.012, 0.0135],
      usbBezel: [0.10, 0.11, 0.12],
      button: [0.0125, 0.0135, 0.015],
      micGrille: [0.055, 0.055, 0.062],      // P0-3: readable dark metallic woven acoustic grille!
      scrimTint: [0.014, 0.015, 0.017],
      scrimSheen: toLin('#14161a'),
      seam: [0.004, 0.0045, 0.0055],
      pinhole: [0.003, 0.003, 0.004],
      irBezel: [0.010, 0.011, 0.013],
      irDie: [0.011, 0.010, 0.009],
      sideVentCollar: [0.012, 0.013, 0.015],
      rimLabel: toLin('#c6cad2'),
      // P0-9: Rich charcoal carry case + true dark satin matte-black zipper pull!
      caseFabric: [0.92, 0.92, 0.95],
      casePiping: [0.82, 0.82, 0.85],
      caseFelt: [0.76, 0.76, 0.79],
      caseDivider: [0.68, 0.68, 0.71],
      caseSheen: toLin('#22252b'),
      zipperTrim: [0.042, 0.044, 0.050],
      zipperTape: [0.020, 0.021, 0.024],
      zipperTeeth: [0.055, 0.058, 0.064],
      caseCable: [0.020, 0.021, 0.023],
      caseAdapter: [0.018, 0.019, 0.021],
    },
    silver: {
      // P0-8: Authentic warm-neutral silky Platinum Silver (R>=G>B, zero greenish-grey clay!)
      shell: [0.58, 0.578, 0.568],
      touchFace: [0.595, 0.592, 0.582],
      leather: [0.51, 0.506, 0.495],
      leatherSheen: toLin('#b8b4ac'),
      slider: [0.56, 0.558, 0.548],
      micBezel: [0.88, 0.78, 0.60],          // P0-3: lustrous warm champagne-gold metallic mic bezel!
      brandingAccent: [0.88, 0.78, 0.60],    // P0-4: lustrous warm champagne-gold metallic SONY foil!
      portChamfer: [0.535, 0.532, 0.522],
      usbBezel: [0.16, 0.17, 0.18],
      button: [0.545, 0.542, 0.532],
      micGrille: [0.095, 0.092, 0.095],      // P0-3: readable fine dark metallic woven grille on Silver!
      scrimTint: [0.40, 0.398, 0.390],
      scrimSheen: toLin('#85827c'),
      seam: [0.16, 0.158, 0.154],
      pinhole: [0.06, 0.06, 0.062],
      irBezel: [0.14, 0.138, 0.134],
      irDie: [0.020, 0.018, 0.016],
      sideVentCollar: [0.55, 0.548, 0.538],
      rimLabel: toLin('#686560'),            // P1-4: subtle authentic Sony warm-grey silkscreen!
      caseFabric: [0.58, 0.578, 0.568],
      casePiping: [0.52, 0.518, 0.508],
      caseFelt: [0.53, 0.528, 0.518],
      caseDivider: [0.46, 0.458, 0.448],
      caseSheen: toLin('#95928c'),
      zipperTrim: [0.54, 0.53, 0.50],
      zipperTape: [0.34, 0.338, 0.33],
      zipperTeeth: [0.42, 0.418, 0.41],
      caseCable: [0.018, 0.019, 0.021],
      caseAdapter: [0.016, 0.017, 0.019],
    },
    lavender: {
      // P0-8: Rich velvety dusty-iris Lavender matching xm4c_primary_image_lavender.png + coordinated lavender scrim!
      shell: [0.320, 0.255, 0.515],
      touchFace: [0.332, 0.266, 0.530],
      leather: [0.275, 0.218, 0.455],
      leatherSheen: toLin('#9682c4'),
      slider: [0.305, 0.244, 0.495],
      micBezel: [0.88, 0.78, 0.60],          // P0-3: lustrous warm champagne-gold metallic mic bezel!
      brandingAccent: [0.88, 0.78, 0.60],    // P0-4: lustrous warm champagne-gold metallic SONY foil!
      portChamfer: [0.295, 0.236, 0.475],
      usbBezel: [0.16, 0.16, 0.19],
      button: [0.302, 0.242, 0.485],
      micGrille: [0.090, 0.082, 0.105],      // P0-3: readable fine dark metallic woven grille on Lavender!
      scrimTint: [0.24, 0.20, 0.38],
      scrimSheen: toLin('#72629a'),
      seam: [0.10, 0.082, 0.168],
      pinhole: [0.060, 0.050, 0.092],
      irBezel: [0.11, 0.095, 0.165],
      irDie: [0.020, 0.018, 0.024],
      sideVentCollar: [0.305, 0.244, 0.495],
      rimLabel: toLin('#2d2542'),
      caseFabric: [0.42, 0.36, 0.58],
      casePiping: [0.36, 0.31, 0.51],
      caseFelt: [0.38, 0.33, 0.53],
      caseDivider: [0.32, 0.28, 0.46],
      caseSheen: toLin('#7d6ea6'),
      zipperTrim: [0.48, 0.44, 0.56],
      zipperTape: [0.23, 0.19, 0.35],
      zipperTeeth: [0.31, 0.27, 0.43],
      caseCable: [0.020, 0.018, 0.024],
      caseAdapter: [0.018, 0.016, 0.022],
    },
  };
}

const HERO0 = {
  rot: [-54, 7, 0],
  scale: 2.04,
  pos: [0.0, -0.04, 0.0],
  ext: 0.0,
};
const CASEREST0 = {
  yaw: -30,
  tilt: 44,
  roll: 0,
  scale: 1.48,
  pos: [0.0, -0.02, 0.0],
};
const CASEOPEN0 = {
  yaw: -22,
  tilt: 24,
  roll: 0,
  scale: 0.96,
  pos: [-0.26, -0.74, 0.0],
};

export function createWH1000XM4C(ctx) {
  const { THREE, smooth, merge, makeFinishCopy, patched } = ctx;
  const ov = ctx.DEBUG && ctx.overrides ? ctx.overrides : null;
  const HERO = ov ? merge(HERO0, ov.HERO) : HERO0;
  const CASEREST = ov ? merge(CASEREST0, ov.CASEREST) : CASEREST0;
  const CASEOPEN = ov ? merge(CASEOPEN0, ov.CASEOPEN) : CASEOPEN0;

  const rad = (d) => d * Math.PI / 180;
  const lerp = (a, b, t) => a + (b - a) * t;

  const FINISHES = buildFinishes(THREE);
  const KEYS = Object.keys(FINISHES.black);

  const decorateStudioMaterial = (mat) => patched(mat, mat.isMeshBasicMaterial ? 'wh4c-basic' : 'wh4c-pbr', {}, {}, {
    vertex: false,
    rim: false,
    aces: true,
    basic: !!mat.isMeshBasicMaterial,
  });

  const headphoneModel = createWh1000Xm4cModel('black', {
    decorateMaterial: decorateStudioMaterial,
    loader: ctx.loader,
    renderer: ctx.renderer || null,
  });
  const carryCaseModel = createXm4cCarryCaseModel('black', {
    decorateMaterial: decorateStudioMaterial,
    renderer: ctx.renderer || null,
  });

  const centerNeutral = new THREE.Vector3(0, 0.975, 0);
  const centerFolded = new THREE.Vector3(0, 0.975, 0);
  let activeKey = 'black';
  let lastLinear = null;

  const ready = headphoneModel.ready.then(() => {
    headphoneModel.setSliderExtension(HERO.ext);
    headphoneModel.setEarcupSwivel(0);
    headphoneModel.setFold(0);
    headphoneModel.rootGroup.updateMatrixWorld(true);
    new THREE.Box3().setFromObject(headphoneModel.rootGroup).getCenter(centerNeutral);

    headphoneModel.setSliderExtension(0);
    headphoneModel.setEarcupSwivel(0.92);
    headphoneModel.setFold(0.88);
    headphoneModel.rootGroup.updateMatrixWorld(true);
    new THREE.Box3().setFromObject(headphoneModel.rootGroup).getCenter(centerFolded);

    headphoneModel.setSliderExtension(HERO.ext);
    headphoneModel.setEarcupSwivel(0);
    headphoneModel.setFold(0);

    setColorTarget(activeKey);
    if (lastLinear) applyFinish(lastLinear);
  });

  const budsRoot = new THREE.Group();
  budsRoot.name = 'wh1000xm4c_phones';
  const hpHolder = new THREE.Group();
  hpHolder.name = 'wh1000xm4c_hpHolder';
  hpHolder.add(headphoneModel.rootGroup);
  budsRoot.add(hpHolder);

  const kaseRoot = new THREE.Group();
  kaseRoot.name = 'wh1000xm4c_case';
  const kaseSpin = new THREE.Group();
  kaseSpin.name = 'wh1000xm4c_caseSpin';
  const kaseTilt = new THREE.Group();
  kaseTilt.name = 'wh1000xm4c_caseTilt';
  kaseTilt.add(carryCaseModel.rootGroup);
  kaseSpin.add(kaseTilt);
  kaseRoot.add(kaseSpin);

  const seatedPose = carryCaseModel.getSeatedHeadphonePose();
  const qHeroBase = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(rad(HERO.rot[1]), rad(HERO.rot[0]), rad(HERO.rot[2]), 'ZXY'),
  );
  const qCaseRest = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(rad(CASEREST.tilt), rad(CASEREST.yaw), rad(CASEREST.roll), 'YXZ'),
  );
  const qCaseOpen = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(rad(CASEOPEN.tilt), rad(CASEOPEN.yaw), rad(CASEOPEN.roll), 'YXZ'),
  );

  const vAxisY = new THREE.Vector3(0, 1, 0);
  const vHeroCenter = new THREE.Vector3(HERO.pos[0], HERO.pos[1], HERO.pos[2]);
  const vOffset = new THREE.Vector3();
  const vCurCenter = new THREE.Vector3();
  const vCenterSeated = new THREE.Vector3();
  const vCenterCur = new THREE.Vector3();
  const vPosSeated = new THREE.Vector3();
  const vScaleSeated = new THREE.Vector3();
  const qSpinY = new THREE.Quaternion();
  const qCur = new THREE.Quaternion();
  const qHeroWorld = new THREE.Quaternion();
  const qSeatedWorld = new THREE.Quaternion();
  const qSeatedLocal = new THREE.Quaternion().setFromEuler(seatedPose.rotation);
  const mSeatedLocal = new THREE.Matrix4().compose(seatedPose.position, qSeatedLocal, new THREE.Vector3(1, 1, 1));
  const mCaseSpin = new THREE.Matrix4();
  const mCaseTilt = new THREE.Matrix4();
  const mSeatedWorld = new THREE.Matrix4();

  let toolOverride = false;

  function setCaseStageTransform(posVec, tiltQuat, scale, spinRad) {
    kaseSpin.position.copy(posVec);
    kaseSpin.rotation.y = spinRad;
    kaseTilt.quaternion.copy(tiltQuat);
    kaseTilt.scale.setScalar(scale);
  }

  function heroWorldQuat(spinRad) {
    qSpinY.setFromAxisAngle(vAxisY, spinRad);
    return qHeroWorld.multiplyQuaternions(qSpinY, qHeroBase);
  }

  function computeSeatedTransform(casePosX, casePosY, casePosZ, tiltQuat, scale, spinRad) {
    mCaseSpin.makeRotationY(spinRad);
    mCaseTilt.compose(vOffset.set(0, 0, 0), tiltQuat, vScaleSeated.set(scale, scale, scale));
    mSeatedWorld.makeTranslation(casePosX, casePosY, casePosZ)
      .multiply(mCaseSpin)
      .multiply(mCaseTilt)
      .multiply(mSeatedLocal);
    mSeatedWorld.decompose(vPosSeated, qSeatedWorld, vScaleSeated);
  }

  function applyUnpackKinematics(tLift, curCenterOut) {
    const unfoldT = smooth(clampUnitRange((tLift - 0.05) / 0.65));
    const extT = smooth(clampUnitRange((tLift - 0.35) / 0.65));
    headphoneModel.setSliderExtension(lerp(0, HERO.ext, extT));
    headphoneModel.setEarcupSwivel(0.92 * (1 - unfoldT));
    headphoneModel.setFold(0.88 * (1 - unfoldT));
    curCenterOut.lerpVectors(centerFolded, centerNeutral, unfoldT);
    return unfoldT;
  }

  function applyPose(st, active) {
    if (toolOverride) return;

    budsRoot.visible = false;
    kaseRoot.visible = false;
    if (!active) return;

    const a = rad(st.angle);
    const hasProgress = st.caseProgress !== undefined && st.caseProgress !== null;
    const p = hasProgress ? clampUnitRange(st.caseProgress) : (st.model === 'case' ? 1 : 0);
    const legacyCaseWithLid = !hasProgress && st.model === 'case';

    if (legacyCaseWithLid) {
      const lid = clampUnitRange(st.lid);
      const tLid = smooth(lid);
      const cX = lerp(CASEREST.pos[0], CASEOPEN.pos[0], tLid);
      const cY = lerp(CASEREST.pos[1], CASEOPEN.pos[1], tLid);
      const cZ = lerp(CASEREST.pos[2], CASEOPEN.pos[2], tLid);
      const cS = lerp(CASEREST.scale, CASEOPEN.scale, tLid);
      const qLidCase = qCur.slerpQuaternions(qCaseRest, qCaseOpen, tLid);
      setCaseStageTransform(vCurCenter.set(cX, cY, cZ), qLidCase, cS, a);
      carryCaseModel.setOpenAmount(lid);
      carryCaseModel.setOpacity(1);
      kaseRoot.visible = true;

      if (lid > 0.015) {
        headphoneModel.setSliderExtension(0);
        headphoneModel.setEarcupSwivel(0.92);
        headphoneModel.setFold(0.88);
        computeSeatedTransform(cX, cY, cZ, qLidCase, cS, a);
        hpHolder.position.copy(vPosSeated);
        hpHolder.quaternion.copy(qSeatedWorld);
        hpHolder.scale.copy(vScaleSeated);
        budsRoot.visible = true;
      }
      return;
    }

    if (p <= 0.0005) {
      kaseRoot.visible = false;
      carryCaseModel.setOpenAmount(0);
      carryCaseModel.setOpacity(1);

      headphoneModel.setSliderExtension(HERO.ext);
      headphoneModel.setEarcupSwivel(0);
      headphoneModel.setFold(0);

      heroWorldQuat(a);
      vOffset.copy(centerNeutral).multiplyScalar(HERO.scale).applyQuaternion(qHeroWorld);
      hpHolder.position.copy(vHeroCenter).sub(vOffset);
      hpHolder.quaternion.copy(qHeroWorld);
      hpHolder.scale.setScalar(HERO.scale);
      budsRoot.visible = true;
      return;
    }

    const tOpen = smooth(clampUnitRange((1 - p) / 0.28));
    const tExit = smooth(clampUnitRange((0.30 - p) / 0.28));
    const tLift = smooth(clampUnitRange((0.74 - p) / 0.58));

    const caseX = lerp(CASEREST.pos[0], CASEOPEN.pos[0], tOpen);
    const caseY = lerp(CASEREST.pos[1], CASEOPEN.pos[1], tOpen) - 1.35 * tExit;
    const caseZ = lerp(CASEREST.pos[2], CASEOPEN.pos[2], tOpen) - 1.15 * tExit;
    const caseScale = lerp(CASEREST.scale, CASEOPEN.scale, tOpen) * (1 - 0.12 * tExit);
    const qCase = qCur.slerpQuaternions(qCaseRest, qCaseOpen, tOpen);

    setCaseStageTransform(vCurCenter.set(caseX, caseY, caseZ), qCase, caseScale, a);
    carryCaseModel.setOpenAmount(tOpen);
    carryCaseModel.setOpacity(1 - tExit);
    kaseRoot.visible = tExit < 0.995;

    if (tOpen <= 0.015 && p > 0.98) return;

    computeSeatedTransform(caseX, caseY, caseZ, qCase, caseScale, a);
    vOffset.copy(centerFolded).multiplyScalar(vScaleSeated.x).applyQuaternion(qSeatedWorld);
    vCenterSeated.copy(vPosSeated).add(vOffset);

    heroWorldQuat(a);
    applyUnpackKinematics(tLift, vCenterCur);

    const arcSin = Math.sin(Math.PI * tLift);
    vCurCenter.lerpVectors(vCenterSeated, vHeroCenter, tLift);
    vCurCenter.y += 0.65 * arcSin;
    vCurCenter.z += 0.95 * arcSin;

    qCur.slerpQuaternions(qSeatedWorld, qHeroWorld, tLift);
    const curScale = lerp(vScaleSeated.x, HERO.scale, tLift);
    vOffset.copy(vCenterCur).multiplyScalar(curScale).applyQuaternion(qCur);

    hpHolder.position.copy(vCurCenter).sub(vOffset);
    hpHolder.quaternion.copy(qCur);
    hpHolder.scale.setScalar(curScale);
    budsRoot.visible = true;
  }

  function setColorTarget(name) {
    activeKey = resolveXm4cColorway(name);
    // P0-10: Use neutral light 'white' base map for BOTH Silver AND Lavender so neither inherits warm beige!
    const baseKey = activeKey === 'black' ? 'black' : 'white';
    headphoneModel.setColorTarget(baseKey);
    carryCaseModel.setColorTarget(baseKey);
    applyFinish(FINISHES[activeKey]);
  }

  function applyFinish(f) {
    if (!f) return;
    lastLinear = f;
    headphoneModel.applyLinearColors(f);
    carryCaseModel.applyLinearColors(f);
  }

  const finishCopy = makeFinishCopy(FINISHES, KEYS);

  return {
    buds: { root: budsRoot },
    kase: { root: kaseRoot },
    headphoneModel,
    carryCaseModel,
    FINISHES,
    KEYS,
    HERO,
    COLORWAYS,
    centerNeutral,
    centerFolded,
    applyUnpackKinematics,
    handlesCaseProgress: true,
    precompileClosedBoth: true,
    finishCopy,
    applyFinish,
    setColorTarget,
    applyPose,
    ready,
    setToolOverride: (on) => { toolOverride = !!on; },
    dispose: () => {
      headphoneModel.dispose();
      carryCaseModel.dispose();
    },
  };
}
