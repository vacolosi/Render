import * as T from "three/webgpu";
// Vertex data is immutable and shared. Each instance streams a compact index
// prefix only when the projected error crosses a page's LOD threshold.
export function pagesFor(o, source) {
  const geo = new T.BufferGeometry(),
    v = new T.Vector3();
  for (const [name, a] of Object.entries(o.geometry.attributes))
    geo.setAttribute(name, a);
  const pages = source.map(({ levels, errors }) => {
    const box = new T.Box3();
    for (const i of levels[0])
      box.expandByPoint(v.fromBufferAttribute(geo.attributes.position, i));
    return {
      levels,
      errors,
      bounds: box.getBoundingSphere(new T.Sphere()),
      lod: -1,
    };
  });
  const count = pages.reduce((n, p) => n + p.levels[0].length, 0);
  const ix = new T.BufferAttribute(new Uint32Array(count), 1).setUsage(
    T.DynamicDrawUsage,
  );
  geo.setIndex(ix);
  geo.computeBoundingSphere();
  o.geometry = geo;
  const world = new T.Sphere(),
    frustum = new T.Frustum(),
    vp = new T.Matrix4();
  return (camera, height) => {
    const focal = height * 0.5 * camera.projectionMatrix.elements[5];
    const scale = o.matrixWorld.getMaxScaleOnAxis();
    frustum.setFromProjectionMatrix(
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      camera.coordinateSystem,
    );
    let changed = false;
    for (const p of pages) {
      world.copy(p.bounds).applyMatrix4(o.matrixWorld);
      const px =
        (scale * focal) /
        Math.max(0.05, world.center.distanceTo(camera.position) - world.radius);
      let level = 0;
      if (!frustum.intersectsSphere(world)) level = 2;
      else
        for (let l = 2; l > 0; l--) {
          if (p.errors[l] * px < (p.lod >= l ? 1.28 : 0.94)) {
            level = l;
            break;
          }
        }
      if (level !== p.lod) {
        changed = true;
        p.lod = level;
      }
    }
    if (changed) {
      let end = 0;
      for (const p of pages) {
        const arr = p.levels[p.lod];
        ix.array.set(arr, end);
        end += arr.length;
      }
      geo.setDrawRange(0, end);
      ix.clearUpdateRanges();
      ix.addUpdateRange(0, end);
      ix.needsUpdate = true;
    }
    return [geo.drawRange.count, count];
  };
}
