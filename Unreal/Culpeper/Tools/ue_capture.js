import * as T from "three/webgpu";
import { create } from "./forge-match/worlds.js";
import { residual } from "./forge-match/handheld.js";
import { phoneGain } from "./forge-match/walk.js";
const { Vector3: V, Matrix4: M, Quaternion: Q } = T;
const coords = (a) => new T.CatmullRomCurve3(a.map((v) => new V(...v)));
function camera(doc) {
  const eye = coords(doc.path.map((k) => k.eye)),
    aim = coords(doc.path.map((k) => k.aim));
  const c = new T.PerspectiveCamera();
  return Array.from({ length: Math.round(30 * doc.duration) }, (_, frame) => {
    const t = frame / (30 * doc.duration),
      p = t * (doc.path.length - 1),
      i = Math.floor(p),
      f = p - i;
    c.position.copy(eye.getPoint(t));
    c.lookAt(aim.getPoint(t));
    const u = t * (residual.length - 1),
      k = Math.floor(u);
    const filter = (j, a) =>
      0.66 * residual[j][a] +
      0.17 *
        (residual[Math.max(0, j - 1)][a] +
          residual[Math.min(residual.length - 1, j + 1)][a]);
    const [pan, tilt, roll] = [0, 1, 2].map((a) =>
      T.MathUtils.lerp(filter(k, a), filter(k + 1, a), u - k),
    );
    c.rotateY(-pan * 0.76);
    c.rotateX(tilt * 0.84);
    c.rotateZ(roll * 0.77);
    c.updateMatrixWorld();
    return {
      matrix: c.matrixWorld.toArray(),
      fov: T.MathUtils.lerp(
        doc.path[i].fov,
        doc.path[i + 1].fov,
        f * f * (3 - 2 * f),
      ),
      gain: phoneGain(frame / 30),
    };
  });
}
window.capture = async (doc) => {
  const meta = {
    camera: camera(doc),
    lights: doc.nodes.filter((n) => n.visible && n.light),
    geometry: [],
    materials: [],
    groups: [],
    actors: [],
  };
  const tex = new Map(),
    geo = new Map(),
    mat = new Map(),
    pieces = [];
  let size = 0,
    buffered = 0;
  async function flush() {
    const b = new Blob(pieces.splice(0));
    for (let i = 0; i < b.size; i += 2097152)
      await window.consume(
        new Uint8Array(await b.slice(i, i + 2097152).arrayBuffer()).toBase64(),
      );
    buffered = 0;
  }
  function raw(a) {
    const rec = [size, a.byteLength];
    pieces.push(a);
    size += a.byteLength;
    buffered += a.byteLength;
    return rec;
  }
  function geometry(g) {
    if (geo.has(g)) return geo.get(g);
    const id = meta.geometry.length,
      rec = {};
    for (const key of [
      "position",
      "normal",
      "uv",
      "color",
      "skinWeight",
      "skinIndex",
    ]) {
      const a = g.attributes[key];
      if (!a) continue;
      if (!a.isInterleavedBufferAttribute && a.array instanceof Float32Array)
        rec[key] = raw(a.array);
      else {
        const data = new Float32Array(a.count * a.itemSize);
        for (let j = 0; j < data.length; j++)
          data[j] = a.getComponent(Math.floor(j / a.itemSize), j % a.itemSize);
        rec[key] = raw(data);
      }
    }
    if (g.index) rec.index = raw(new Uint32Array(g.index.array));
    meta.geometry.push(rec);
    geo.set(g, id);
    return id;
  }
  function material(m) {
    if (mat.has(m)) return mat.get(m);
    const r = {
      color: m.color?.toArray() || [1, 1, 1],
      metal: m.metalness ?? 0,
      rough: m.roughness ?? 0.72,
      alpha: m.opacity,
      clip: m.alphaTest,
      emission: m.emissive
        ?.clone()
        .multiplyScalar(m.emissiveIntensity)
        .toArray() || [0, 0, 0],
      unlit: !!m.isMeshBasicMaterial,
    };
    for (const key of ["map", "normalMap", "roughnessMap", "alphaMap"]) {
      const t = m[key];
      if (!t?.image || t.isDataTexture) continue;
      if (!tex.has(t)) tex.set(t, "t" + tex.size);
      r[key] = tex.get(t);
      if (key === "map") {
        r.flip = t.flipY;
        r.repeat = t.repeat.toArray();
      }
    }
    const id = meta.materials.push(r) - 1;
    mat.set(m, id);
    return id;
  }
  const groups = [];
  for (const n of doc.nodes.filter(
    (n) => n.visible && n.kind.startsWith("tap"),
  )) {
    const g = await create(n.kind, {});
    g.position.fromArray(n.p);
    g.scale.fromArray(n.s);
    g.rotation.set(...n.r.map((v) => (v * Math.PI) / 180));
    g.userData.pubTick?.(0);
    g.updateMatrixWorld(true);
    const group = { name: n.kind, meshes: [] };
    meta.groups.push(group);
    const visit = (o, actor) => {
      if (
        !o.isMesh ||
        (o.geometry.type === "SphereGeometry" &&
          o.geometry.parameters.radius === 34)
      )
        return;
      const materials = Array.isArray(o.material) ? o.material : [o.material];
      if (
        materials.every(
          (m) =>
            m.isMeshBasicNodeMaterial ||
            !m.visible ||
            (m.transparent && m.isMeshBasicMaterial && m.depthWrite === false),
        )
      )
        return;
      const rec = {
        geo: geometry(o.geometry),
        mat: materials.map((m) => (m.visible ? material(m) : -1)),
        spans: Array.isArray(o.material) ? o.geometry.groups : [],
        matrix: o.matrixWorld.toArray(),
      };
      if (o.isInstancedMesh) {
        rec.instances = raw(o.instanceMatrix.array.slice(0, o.count * 16));
        if (o.instanceColor)
          rec.tint = raw(o.instanceColor.array.slice(0, o.count * 3));
      }
      if (actor) {
        if (o.isSkinnedMesh) {
          rec.bones = o.skeleton.bones.map((b, i) => actor.joint(b, o, i));
        } else rec.bones = [actor.joint(o)];
        actor.meshes.push(rec);
      } else group.meshes.push(rec);
    };
    if (n.kind === "tappeople") {
      for (const root of g.children) {
        if (root.isMesh && root.material.transparent) continue;
        const jointList = [],
          index = new Map();
        const actor = {
          meshes: [],
          joint(b, o, i) {
            const key = b.uuid + (o?.uuid || "");
            if (!index.has(key)) {
              index.set(key, jointList.length);
              jointList.push({ b, o, i });
            }
            return index.get(key);
          },
        };
        root.traverseVisible((o) => visit(o, actor));
        if (actor.meshes.length) {
          groups.push(jointList);
          meta.actors.push({ meshes: actor.meshes, count: jointList.length });
        }
      }
      const joints = groups.flat(),
        p = new V(),
        q = new Q(),
        s = new V(),
        mx = new M();
      console.log("actors", groups.length, "joints", joints.length);
      meta.samples = 410;
      meta.motion = size;
      for (let f = 0; f < meta.samples; f++) {
        g.userData.pubTick(Math.min(f / 10, doc.duration));
        g.updateMatrixWorld(true);
        const block = new Float32Array(joints.length * 10);
        let j = 0;
        for (const { b, o, i } of joints) {
          if (o)
            mx.copy(o.matrixWorld)
              .multiply(o.bindMatrixInverse)
              .multiply(b.matrixWorld)
              .multiply(o.skeleton.boneInverses[i])
              .multiply(o.bindMatrix);
          else mx.copy(b.matrixWorld);
          mx.decompose(p, q, s);
          p.toArray(block, j);
          q.normalize().toArray(block, j + 3);
          s.toArray(block, j + 7);
          j += 10;
        }
        raw(block);
        if (buffered > 8e6) await flush();
      }
    } else g.traverseVisible((o) => visit(o, null));
    await flush();
    console.log(n.kind, group.meshes.length, "bytes", size);
  }
  for (const [t, id] of tex) {
    const c = document.createElement("canvas");
    c.width = t.image.width;
    c.height = t.image.height;
    const ctx = c.getContext("2d");
    if (!t.flipY) {
      ctx.translate(0, c.height);
      ctx.scale(1, -1);
    }
    ctx.drawImage(t.image, 0, 0);
    const data = new Uint8Array(
      await (await new Promise((resolve) => c.toBlob(resolve))).arrayBuffer(),
    );
    await window.png(id, data.toBase64());
  }
  console.log("textures", tex.size);
  return meta;
};
