import * as THREE from '../lib/three.module.min.js';
import {
  clampUnitRange,
  disposeObjectGeometries,
  resolveFinishId,
  resolveHeadphoneDimensions,
} from './geometryUtils.js';
import { createDedicatedHeadphoneMaterials } from './materials.js';
import { createHeadbandAssembly } from './headband.js';
import { createSideAssembly } from './hingeAssembly.js';

export function createWh1000Xm5Model(initialColorway = 'black', options = {}) {
  const dims = resolveHeadphoneDimensions(options.specs || null);
  const rootGroup = new THREE.Group();
  rootGroup.name = 'sonyWh1000Xm5';

  const anchorGroup = new THREE.Group();
  anchorGroup.name = 'wh1000xm5Anchor';
  rootGroup.add(anchorGroup);

  const materials = createDedicatedHeadphoneMaterials(initialColorway, options);
  const { headbandAssembly, leftTipAnchor, rightTipAnchor, setFlex } = createHeadbandAssembly(materials, dims);
  const leftSide = createSideAssembly(1, leftTipAnchor, materials, dims);
  const rightSide = createSideAssembly(-1, rightTipAnchor, materials, dims);

  anchorGroup.add(headbandAssembly, leftSide.sideAssembly, rightSide.sideAssembly);

  rootGroup.updateMatrixWorld(true);
  const neutralBox = new THREE.Box3().setFromObject(anchorGroup);
  anchorGroup.position.y = -neutralBox.min.y;
  rootGroup.updateMatrixWorld(true);

  function setColorTarget(finishId) {
    materials.applyColorTarget(resolveFinishId(finishId));
  }

  function applyLinearColors(finishObj) {
    materials.applyLinearColors(finishObj);
  }

  function setSliderExtension(ratio) {
    leftSide.setExtension(ratio);
    rightSide.setExtension(ratio);
  }

  function setEarcupSwivel(ratio) {
    leftSide.setSwivel(ratio);
    rightSide.setSwivel(ratio);
  }

  function setHeadbandFlex(ratio) {
    const clamped = clampUnitRange(ratio);
    const nextAnchors = setFlex(clamped);
    leftSide.updateTipAnchor(nextAnchors.leftTipAnchor);
    rightSide.updateTipAnchor(nextAnchors.rightTipAnchor);
  }

  function dispose() {
    const extraMats = new Set();
    rootGroup.traverse((o) => {
      if (o.material?.userData?.wh5Owned) extraMats.add(o.material);
    });
    disposeObjectGeometries(rootGroup);
    for (const m of extraMats) m.dispose();
    materials.dispose();
  }

  return {
    rootGroup,
    group: rootGroup,
    leftCup: leftSide.earcupGroup,
    rightCup: rightSide.earcupGroup,
    materials,
    setColorTarget,
    updateFinish: setColorTarget,
    applyLinearColors,
    setSliderExtension,
    setEarcupSwivel,
    setHeadbandFlex,
    dispose,
    parts: {
      headbandAssembly,
      leftSide,
      rightSide,
    },
  };
}
