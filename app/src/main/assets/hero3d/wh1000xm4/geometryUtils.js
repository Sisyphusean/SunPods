import * as THREE from "three";

export function clampUnitRange(value) {
  return Math.max(0, Math.min(1, value));
}

export function evalSuperellipse(sinTheta, cosTheta, semiAxisA, semiAxisB, powerExponent = 2 / 2.2) {
  return {
    x: semiAxisA * Math.sign(sinTheta) * Math.pow(Math.abs(sinTheta), powerExponent),
    y: semiAxisB * Math.sign(cosTheta) * Math.pow(Math.abs(cosTheta), powerExponent),
  };
}

export function createStadiumShape(lengthTotal, widthTotal, centered = true) {
  const halfStraight = Math.max(0.0005, (lengthTotal - widthTotal) / 2);
  const endRadius = widthTotal / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-halfStraight, -endRadius);
  shape.lineTo(halfStraight, -endRadius);
  shape.absarc(halfStraight, 0, endRadius, -Math.PI / 2, Math.PI / 2, false);
  shape.lineTo(-halfStraight, endRadius);
  shape.absarc(-halfStraight, 0, endRadius, Math.PI / 2, Math.PI * 1.5, false);
  if (!centered) {
    shape.translate(lengthTotal / 2, 0);
  }
  return shape;
}

export function weldPolarSeamNormals(geometry, ringCount, segmentCount) {
  const normalAttr = geometry.attributes.normal;
  const ringStride = segmentCount + 1;
  const averagedNormal = new THREE.Vector3();

  for (let ringIndex = 0; ringIndex <= ringCount; ringIndex += 1) {
    const seamStartIndex = ringIndex * ringStride;
    const seamEndIndex = ringIndex * ringStride + segmentCount;
    averagedNormal.set(
      normalAttr.getX(seamStartIndex) + normalAttr.getX(seamEndIndex),
      normalAttr.getY(seamStartIndex) + normalAttr.getY(seamEndIndex),
      normalAttr.getZ(seamStartIndex) + normalAttr.getZ(seamEndIndex),
    );
    if (averagedNormal.lengthSq() > 1e-12) {
      averagedNormal.normalize();
      normalAttr.setXYZ(seamStartIndex, averagedNormal.x, averagedNormal.y, averagedNormal.z);
      normalAttr.setXYZ(seamEndIndex, averagedNormal.x, averagedNormal.y, averagedNormal.z);
    }
  }
  normalAttr.needsUpdate = true;
}

export function buildLoftedGeometry({
  ringCount,
  segmentCount,
  flipWinding = false,
  fillVertex,
  bottomCapCenter = null,
  topCapCenter = null,
}) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const ringStride = segmentCount + 1;

  for (let ringIndex = 0; ringIndex <= ringCount; ringIndex += 1) {
    const vCoord = ringIndex / ringCount;
    for (let segIndex = 0; segIndex <= segmentCount; segIndex += 1) {
      const uCoord = segIndex / segmentCount;
      fillVertex(ringIndex, segIndex, uCoord, vCoord, positions, uvs);
    }
  }

  const ringVertices = positions.length / 3;

  for (let ringIndex = 0; ringIndex < ringCount; ringIndex += 1) {
    for (let segIndex = 0; segIndex < segmentCount; segIndex += 1) {
      const vertexA = ringIndex * ringStride + segIndex;
      const vertexB = (ringIndex + 1) * ringStride + segIndex;
      const vertexC = (ringIndex + 1) * ringStride + segIndex + 1;
      const vertexD = ringIndex * ringStride + segIndex + 1;

      if (flipWinding) {
        indices.push(vertexA, vertexB, vertexD);
        indices.push(vertexB, vertexC, vertexD);
      } else {
        indices.push(vertexA, vertexD, vertexB);
        indices.push(vertexB, vertexD, vertexC);
      }
    }
  }

  if (bottomCapCenter) {
    const bottomCenterIdx = ringVertices;
    positions.push(bottomCapCenter[0], bottomCapCenter[1], bottomCapCenter[2]);
    uvs.push(0.5, 0.5);
    for (let segIndex = 0; segIndex < segmentCount; segIndex += 1) {
      indices.push(bottomCenterIdx, segIndex, segIndex + 1);
    }
  }

  if (topCapCenter) {
    const topRingOffset = ringCount * ringStride;
    const topCenterIdx = positions.length / 3;
    positions.push(topCapCenter[0], topCapCenter[1], topCapCenter[2]);
    uvs.push(0.5, 0.5);
    for (let segIndex = 0; segIndex < segmentCount; segIndex += 1) {
      indices.push(topCenterIdx, topRingOffset + segIndex + 1, topRingOffset + segIndex);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  if (positions.length > 0) {
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geometry.computeVertexNormals();
  }
  return geometry;
}

export function disposeObjectGeometries(rootObject) {
  const uniqueGeometries = new Set();
  rootObject.traverse((descendant) => {
    if (descendant.geometry) {
      uniqueGeometries.add(descendant.geometry);
    }
  });
  for (const geometry of uniqueGeometries) {
    geometry.dispose();
  }
}
