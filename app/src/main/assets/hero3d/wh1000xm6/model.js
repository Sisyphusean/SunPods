import * as THREE from '../lib/three.module.min.js';
import { HEADPHONE_DIMENSIONS } from "./dimensions.js";
import { clampUnitRange, disposeObjectGeometries } from "./geometryUtils.js";
import { createHeadphoneMaterials } from "./materials.js";
import { createHeadbandAssembly } from "./headband.js";
import { createSideAssembly } from "./hingeAssembly.js";

export function createWh1000Xm6Model(initialColorway = "black", options = {}) {
  const rootGroup = new THREE.Group();
  rootGroup.name = "sonyWh1000Xm6";

  const modelAnchorGroup = new THREE.Group();
  modelAnchorGroup.name = "wh1000xm6Anchor";
  rootGroup.add(modelAnchorGroup);

  const dims = HEADPHONE_DIMENSIONS;
  const materials = createHeadphoneMaterials(initialColorway, options);
  const { headbandAssembly, leftTipAnchor, rightTipAnchor, setFlex } = createHeadbandAssembly(materials, dims);
  const leftSide = createSideAssembly(1, leftTipAnchor, materials, dims);
  const rightSide = createSideAssembly(-1, rightTipAnchor, materials, dims);

  modelAnchorGroup.add(headbandAssembly, leftSide.sideAssembly, rightSide.sideAssembly);

  rootGroup.updateMatrixWorld(true);
  const neutralBoundingBox = new THREE.Box3().setFromObject(modelAnchorGroup);
  modelAnchorGroup.position.y = -neutralBoundingBox.min.y;
  rootGroup.updateMatrixWorld(true);

  return {
    rootGroup,
    materials,
    setColorTarget: (name) => materials.applyColorwayTarget(name),
    applyLinearColors: (f) => materials.applyLinearColors(f),
    setSliderExtension: (v) => { leftSide.setExtension(v); rightSide.setExtension(v); },
    setEarcupSwivel: (v) => { leftSide.setSwivel(v); rightSide.setSwivel(v); },
    setFold: (v) => { leftSide.setFold(v); rightSide.setFold(v); },
    setHeadbandFlex: (v) => {
      const updated = setFlex(clampUnitRange(v));
      leftSide.updateTipAnchor(updated.leftTipAnchor);
      rightSide.updateTipAnchor(updated.rightTipAnchor);
    },
    dispose: () => {
      disposeObjectGeometries(rootGroup);
      materials.dispose();
    },
    parts: { headbandAssembly, leftSide, rightSide },
  };
}
