export function disposeObjectGeometries(rootObject) {
  const unique = new Set();
  rootObject.traverse((obj) => {
    if (obj.geometry) unique.add(obj.geometry);
  });
  for (const g of unique) g.dispose();
}
