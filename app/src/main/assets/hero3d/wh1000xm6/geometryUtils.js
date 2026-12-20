import * as THREE from '../lib/three.module.min.js';

export function clampUnitRange(rawValue) {
  if (!Number.isFinite(rawValue)) {
    return 0;
  }
  return Math.min(1, Math.max(0, rawValue));
}

export function evalSuperellipse(cosVal, sinVal, halfA, halfB, exponentPower = 2 / 2.4) {
  return {
    x: Math.sign(cosVal) * Math.pow(Math.abs(cosVal), exponentPower) * halfA,
    y: Math.sign(sinVal) * Math.pow(Math.abs(sinVal), exponentPower) * halfB,
  };
}

export function createStadiumShape(lengthTotal, widthTotal, vertical = false) {
  const halfStraight = Math.max(0.0002, (lengthTotal - widthTotal) / 2);
  const endRadius = widthTotal / 2;
  const shape = new THREE.Shape();

  if (vertical) {
    shape.moveTo(-endRadius, -halfStraight);
    shape.lineTo(-endRadius, halfStraight);
    shape.absarc(0, halfStraight, endRadius, Math.PI, 0, true);
    shape.lineTo(endRadius, -halfStraight);
    shape.absarc(0, -halfStraight, endRadius, 0, -Math.PI, true);
  } else {
    shape.moveTo(-halfStraight, -endRadius);
    shape.lineTo(halfStraight, -endRadius);
    shape.absarc(halfStraight, 0, endRadius, -Math.PI / 2, Math.PI / 2, false);
    shape.lineTo(-halfStraight, endRadius);
    shape.absarc(-halfStraight, 0, endRadius, Math.PI / 2, (Math.PI * 3) / 2, false);
  }
  return shape;
}

export function normalizePlanarUVs(geometry, halfW, halfH) {
  const pos = geometry.getAttribute("position");
  const uv = new Float32Array(pos.count * 2);
  const invW = halfW > 1e-6 ? 0.5 / halfW : 1;
  const invH = halfH > 1e-6 ? 0.5 / halfH : 1;
  for (let i = 0; i < pos.count; i += 1) {
    uv[i * 2] = Math.min(1, Math.max(0, pos.getX(i) * invW + 0.5));
    uv[i * 2 + 1] = Math.min(1, Math.max(0, pos.getY(i) * invH + 0.5));
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geometry;
}

export function weldPolarSeamNormals(surfaceGeometry, ringSteps, radialSegments) {
  const normalAttribute = surfaceGeometry.attributes.normal;
  if (!normalAttribute) return;
  const seamStartNormal = new THREE.Vector3();
  const seamEndNormal = new THREE.Vector3();
  const averagedNormal = new THREE.Vector3();

  const ringStride = radialSegments + 1;
  for (let ringIndex = 0; ringIndex <= ringSteps; ringIndex += 1) {
    const startVertexIndex = ringIndex * ringStride;
    const endVertexIndex = ringIndex * ringStride + radialSegments;

    seamStartNormal.fromBufferAttribute(normalAttribute, startVertexIndex);
    seamEndNormal.fromBufferAttribute(normalAttribute, endVertexIndex);
    averagedNormal.addVectors(seamStartNormal, seamEndNormal);

    if (averagedNormal.lengthSq() > 1e-10) {
      averagedNormal.normalize();
      normalAttribute.setXYZ(startVertexIndex, averagedNormal.x, averagedNormal.y, averagedNormal.z);
      normalAttribute.setXYZ(endVertexIndex, averagedNormal.x, averagedNormal.y, averagedNormal.z);
    }
  }
  normalAttribute.needsUpdate = true;
}

export function buildLoftedGeometry({
  ringCount,
  segmentCount,
  fillVertex,
  flipWinding = false,
  bottomCapCenter = null,
  topCapCenter = null,
}) {
  const ringStride = segmentCount + 1;
  const ringVertices = (ringCount + 1) * ringStride;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let ringIndex = 0; ringIndex <= ringCount; ringIndex += 1) {
    const vCoord = ringCount > 0 ? ringIndex / ringCount : 0;
    for (let segIndex = 0; segIndex <= segmentCount; segIndex += 1) {
      const uCoord = segIndex / segmentCount;
      fillVertex(ringIndex, segIndex, uCoord, vCoord, positions, uvs);
    }
  }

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
      if (flipWinding) {
        indices.push(bottomCenterIdx, segIndex + 1, segIndex);
      } else {
        indices.push(bottomCenterIdx, segIndex, segIndex + 1);
      }
    }
  }

  if (topCapCenter) {
    const topRingOffset = ringCount * ringStride;
    const topCenterIdx = positions.length / 3;
    positions.push(topCapCenter[0], topCapCenter[1], topCapCenter[2]);
    uvs.push(0.5, 0.5);
    for (let segIndex = 0; segIndex < segmentCount; segIndex += 1) {
      if (flipWinding) {
        indices.push(topCenterIdx, topRingOffset + segIndex, topRingOffset + segIndex + 1);
      } else {
        indices.push(topCenterIdx, topRingOffset + segIndex + 1, topRingOffset + segIndex);
      }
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
