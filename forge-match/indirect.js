import { patina, portrait } from "./patina.js";
import * as T from "three/webgpu";
import {
  texture3D,
  positionWorld,
  normalWorldGeometry,
  vec3,
  uniform,
  step,
} from "three/tsl";
import { dimensions, origin, spacing } from "./transport.js";
import { bakePub } from "./pub-bake.js";

export function pubLighting() {
  const [w, h, d] = dimensions;
  const field = new T.Data3DTexture(null, w * 6, h, d);
  field.minFilter = field.magFilter = T.LinearFilter;
  const gain = uniform(0),
    cache = new WeakMap();
  const n = normalWorldGeometry;
  const q = positionWorld
    .add(n.mul(0.17))
    .sub(vec3(...origin))
    .div(vec3(...dimensions.map((x) => x * spacing)))
    .clamp(0.008, 0.992);
  // Sample one lobe per axis, renormalizing trilinear weights near solids.
  function lobe(k, axis) {
    const u = q.x.add(k).add(step(0, axis).oneMinus()).div(6);
    const t = texture3D(field, vec3(u, q.y, q.z));
    const linear = t.rgb.mul(2).div(t.a.max(0.15)).mul(axis);
    return linear.mul(linear);
  }
  const bounced = lobe(0, n.x).add(lobe(2, n.y)).add(lobe(4, n.z)).mul(gain);
  let signature,
    valid = false;
  function prepare(doc) {
    const nodes = doc.nodes;
    valid = ["taproom", "tapbar", "taptables"].every((kind) => {
      const group = nodes.filter((o) => o.kind === kind && o.visible);
      const p = kind === "tapbar" ? [-1.1, 0, 1.7] : [0, 0, 0];
      return (
        group.length === 1 &&
        p.every(
          (v, i) =>
            group[0].p[i] === v && group[0].s[i] === 1 && !group[0].r[i],
        )
      );
    });
    if (!valid && !field.image.data) {
      field.image.data = new Uint8Array(w * h * d * 24);
      field.needsUpdate = true;
    }
    if (!valid) return;
    const key = JSON.stringify(
      nodes
        .filter((o) => o.light)
        .map((o) => [o.kind, o.visible, o.p, o.light]),
    );
    if (signature === key) return;
    const start = performance.now();
    const { data, stats } = bakePub(nodes);
    field.image.data = data;
    field.needsUpdate = true;
    signature = key;
    console.info(
      "Pub GI",
      JSON.stringify(stats),
      Math.round(performance.now() - start),
      "ms",
    );
  }
  function shade(m) {
    if (m.isMeshStandardNodeMaterial && m.userData.skin) {
      m.setupLightMap = () => new T.IrradianceNode(bounced);
      return m;
    }
    if (
      !m.isMeshStandardMaterial ||
      m.isMeshPhysicalMaterial ||
      m.isNodeMaterial ||
      m.transparent ||
      m.lightMap
    )
      return m;
    if (!cache.has(m)) {
      const mat = new T.MeshStandardNodeMaterial();
      T.MeshStandardMaterial.prototype.copy.call(mat, m);
      if (m.userData.portrait) portrait(mat);
      if (m.userData.finish !== undefined) patina(mat, m.userData.finish);
      mat.setupLightMap = () => new T.IrradianceNode(bounced);
      cache.set(m, mat);
    }
    return cache.get(m);
  }
  return {
    prepare,
    shade,
    update(doc) {
      gain.value = valid ? (doc.film.indirect ?? 1.5) : 0;
    },
  };
}
