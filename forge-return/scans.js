import { clone } from "three/addons/utils/SkeletonUtils.js";
import { motion } from "./acting.js";
import * as T from "three/webgpu";
import { FBXLoader } from "three/addons/loaders/FBXLoader.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { conversation } from "./expression.js";
const V = (...p) => new T.Vector3(...p),
  Q = () => new T.Quaternion(),
  rot = (x, y, z) => Q().setFromEuler(new T.Euler(x, y, z));
const { sin, cos, exp } = Math;
function server(g, i = 1) {
  g.updateMatrixWorld(true);
  const bones = {};
  g.traverse((b) => {
    if (!b.isBone || bones[b.name]) return;
    const bind = b.getWorldQuaternion(Q());
    bones[b.name] = {
      b,
      bind,
      q: b.quaternion.clone(),
      p: b.position.clone(),
      inv: b.parent.getWorldQuaternion(Q()).invert(),
      world: b.getWorldPosition(V()),
    };
  });
  function bend(n, x, y, z) {
    const a = bones[n];
    if (a)
      a.b.quaternion
        .copy(a.inv)
        .multiply(rot(x, y, z))
        .multiply(a.bind);
  }
  function move(n, x, y, z) {
    const a = bones[n];
    a.b.position.copy(a.p).add(V(x, y, z).applyQuaternion(a.inv));
  }
  function point(n, next, x, y, z) {
    const a = bones[n],
      axis = bones[next].world.clone().sub(a.world).normalize();
    a.b.quaternion
      .copy(a.b.parent.getWorldQuaternion(Q()).invert())
      .multiply(g.parent.getWorldQuaternion(Q()))
      .multiply(Q().setFromUnitVectors(axis, V(x, y, z).normalize()))
      .multiply(a.bind);
  }
  return (t) => {
    const { beat, nod, glance, talk, blink, smile } = conversation(i, t);
    const take = motion(i, t),
      seated = i >= 3,
      phase = i * 3.7,
      flow = sin(0.67 * t + phase),
      lean = seated ? 0.135 + 0.061 * flow : 0;
    const check = 0.5 + 0.5 * sin(1.41 * t + phase + 0.4 * cos(2 * t));
    bend(
      "Spine1",
      lean + 0.059 + 0.018 * cos(t * 2),
      0.068 * sin(t * 1.3 + phase),
      0.023 * cos(t + phase),
    );
    bend(
      "Head",
      take.nod * 0.7 -
        lean * 0.76 +
        0.04 +
        (seated ? 0.11 : 0.24) * check ** 3 +
        0.097 * nod,
      take.yaw * 0.69 +
        0.093 * sin(t * 0.89 + phase) +
        0.29 * glance * cos(phase),
      take.roll * 0.8 + 0.035 * cos(t * 1.46 + phase),
    );
    bend("Bn_Jaw", 0.012 + 0.132 * talk, 0, 0);
    for (const s of [-1, 1]) {
      const side = s > 0 ? "Left" : "Right",
        n = s > 0 ? "L_" : "R_";
      bend(
        "Bn_Eye_" + side,
        0.03 + 0.18 * check ** 4,
        0.078 * Math.tanh(9 * sin(t * 2.5)) - 0.14 * glance - s * 0.026,
        0,
      );
      bend("Bn_EyeLids_" + side, 0.51 * blink + 0.08 * check ** 4, 0, 0);
      move(
        "Bn_Eyebrow_" + side,
        0,
        0.28 * smile + 0.12 * beat - 0.08 * blink,
        0,
      );
      move(
        "Bn_LipCorner_" + side,
        s * 0.21 * smile,
        0.31 * smile - 0.12 * talk,
        0.041 * talk,
      );
      const work = 0.5 + 0.5 * cos(2 * t + s * 1.4 + phase);
      if (seated) {
        point(n + "Thigh", n + "Calf", s * 0.115, -0.072, 1);
        point(n + "Calf", n + "Foot", s * 0.05, -1, -0.185 + 0.06 * sin(i));
        point(n + "Foot", n + "Toe0", s * 0.08, -0.83, 1);
        const accent =
          (s === (i % 3 === 0 ? 1 : -1) ? 1 : 0.16) * (0.24 + 0.76 * beat);
        if ((i % 4 === 1 || i % 4 === 3) && s === (i % 3 === 0 ? -1 : 1)) {
          point(n + "UpperArm", n + "Forearm", s * 0.17, -1, -0.18);
          point(n + "Forearm", n + "Hand", -0.47 * s, -0.47, 1);
        } else
          take.arm(
            s,
            (x, y, z) =>
              point(
                n + "UpperArm",
                n + "Forearm",
                s * 0.16 + x * 0.21,
                -1,
                0.49 + z * 0.28 + 0.12 * flow,
              ),
            (x, y, z) =>
              point(
                n + "Forearm",
                n + "Hand",
                -0.22 * s + x * 0.29,
                0.043 +
                  Math.min(0.86, y) * accent * (0.5 + 0.45 * flow) +
                  0.04 * work,
                0.85 + 0.15 * z,
              ),
            true,
          );
      } else {
        point(n + "UpperArm", n + "Forearm", s * 0.21, -1, 0.32 + 0.24 * work);
        point(
          n + "Forearm",
          n + "Hand",
          -s * (0.24 + 0.22 * work),
          0.11 + 0.18 * work,
          1,
        );
      }
      bend(n + "Hand", 0.14, 0, -s * 0.16);
      for (const [j, f] of [
        "Index",
        "Middle",
        "Ring",
        "Pinky",
        "Thumb",
      ].entries()) {
        for (let k = 1; k <= 3; k++)
          bend(
            n + f + k,
            0,
            s * (j === 4 ? 0.13 : 0.018),
            -s *
              (0.11 + 0.033 * j + 0.21 * work + 0.044 * sin(t * 3 + j)) *
              (k === 3 ? 0.52 : 1),
          );
      }
    }
    return { blink, smile, beat, talk };
  };
}
// Coordinates in centimetres on the posed OBJ. Work in the tilted eye plane.
function caller(g) {
  const meshes = [];
  g.traverse((o) => {
    if (!o.isMesh) return;
    const geom = o.geometry,
      p = geom.attributes.position;
    const shapes = Array.from(
      { length: 9 },
      () => new T.BufferAttribute(new Float32Array(3 * p.count), 3),
    );
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        u = 0.966 * (x + 10.8) + 0.258 * (y - 171),
        v = 0.966 * (y - 171) - 0.258 * (x + 10.8);
      const mask = T.MathUtils.smoothstep(z, 4, 8);
      const bell = (a, b, r, h) =>
        mask * exp(-(((u - a) / r) ** 2 + ((v - b) / h) ** 2));
      for (let j = 0; j < 2; j++) {
        const s = 2 * j - 1,
          e = bell(3.13 * s, 0.08, 1.67, 0.83);
        shapes[j].setXYZ(i, 0.26 * v * e, -1.33 * v * e, -0.09 * e);
        shapes[2 + j].setXYZ(i, 0, 0.32 * bell(3.15 * s, 1.95, 2.1, 1.03), 0);
      }
      const chin =
        bell(0, -8.1, 4.6, 3.5) * T.MathUtils.smoothstep(-6.1, -5.4, -12 - v);
      shapes[4].setXYZ(i, 0.09 * chin, -0.5 * chin, -0.13 * chin);
      const cheek = bell(Math.sign(u) * 2.45, -6, 1.7, 1.5);
      shapes[5].setXYZ(i, 0.15 * Math.sign(u) * cheek, 0.32 * cheek, 0);
      const neck =
        T.MathUtils.smoothstep(y, 151, 164) *
        (1 - T.MathUtils.smoothstep(Math.abs(x + 9), 8, 13));
      shapes[6].setXYZ(i, 0, -0.04 * z * neck, 0.04 * (y - 156) * neck);
      const wave =
        T.MathUtils.smoothstep(x, 17, 26) * T.MathUtils.smoothstep(y, 146, 168);
      shapes[7].setXYZ(
        i,
        -0.069 * (y - 152) * wave,
        0.069 * (x - 34) * wave,
        0,
      );
      const eye = bell(3.13, 0.04, 1.1, 0.64) + bell(-3.13, 0.04, 1.1, 0.64);
      shapes[8].setXYZ(i, 0.11 * eye, 0.024 * eye, 0);
    }
    geom.morphTargetsRelative = true;
    geom.morphAttributes.position = shapes;
    o.updateMorphTargets();
    meshes.push(o);
  });
  return (t) => {
    const { blink, beat, nod, smile, talk, glance } = conversation(8, t);
    for (const m of meshes)
      m.morphTargetInfluences.splice(
        0,
        9,
        blink,
        0.97 * blink,
        beat * 0.45 + smile * 0.45,
        0.37 * beat + 0.42 * smile,
        talk,
        smile,
        nod + 0.42 * sin(2 * t),
        sin(5 * t) * (0.25 + 0.75 * glance),
        Math.tanh(7 * sin(t * 1.8)),
      );
    g.rotation.z = 0.01 * sin(t * 1.15);
    g.rotation.y = 0.042 * cos(t * 0.93);
  };
}
export async function scanned(parent, pack, shade, cast) {
  let source, faceMat;
  const data = await pack("lifecast"),
    loader = new T.TextureLoader();
  const players = await Promise.all(
    ["v", "c"].map(async (key) => {
      const b = data[key],
        buf = Uint8Array.fromBase64(b.geo).buffer,
        v = key === "v";
      const model = v
        ? new FBXLoader().parse(buf, "")
        : new OBJLoader().parse(new TextDecoder().decode(buf));
      const [map, normalMap] = await Promise.all(
        [b.map, b.normal].map((url) => loader.loadAsync(url)),
      );
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      const mat = new T.MeshStandardMaterial({
        map,
        normalMap,
        normalScale: new T.Vector2(0.47, 0.47),
        roughness: 0.57,
      });
      model.traverse((o) => {
        if (o.isMesh) {
          o.material = Array.isArray(o.material)
            ? [new T.MeshBasicMaterial({ visible: false }), mat]
            : mat;
          o.frustumCulled = false;
          o.castShadow = o.receiveShadow = true;
        }
      });
      if (v) source = clone(model);
      else faceMat = mat;
      const play = v ? server(model) : caller(model);
      const root = new T.Group();
      root.add(model);
      root.name = v ? "Vivian • bar" : "Camilo • guest";
      root.position.set(...(v ? [1.26, 0, 2.52] : [6.52, 0, 4.23]));
      root.rotation.y = v ? -1.53 : -2.46;
      root.scale.setScalar(v ? 0.00965 : 0.01015);
      const shadow = new T.Mesh(new T.PlaneGeometry(1, 0.87), shade);
      shadow.position.copy(root.position);
      shadow.position.y = 0.009;
      shadow.rotation.x = -Math.PI / 2;
      parent.add(root, shadow);
      play(0);
      return play;
    }),
  );
  players.push(await diners(parent, pack, shade, cast, source, faceMat));
  return (t) => players.forEach((fn) => fn(t));
}
function secondHead(src) {
  const data = new Float32Array(Uint8Array.fromBase64(src).buffer),
    geo = new T.BufferGeometry();
  for (const [key, size, offset] of [
    ["position", 3, 0],
    ["uv", 2, 3],
    ["normal", 3, 5],
  ]) {
    const a = new Float32Array((data.length / 8) * size);
    for (let i = 0; i < data.length / 8; i++)
      for (let j = 0; j < size; j++) a[i * size + j] = data[i * 8 + j + offset];
    geo.setAttribute(key, new T.BufferAttribute(a, size));
  }
  const p = geo.attributes.position;
  geo.morphTargetsRelative = true;
  geo.morphAttributes.position = Array.from(
    { length: 4 },
    () => new T.BufferAttribute(new Float32Array(3 * p.count), 3),
  );
  const [lid, mouth, brows, smile] = geo.morphAttributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const fall = (a, b, w, h) =>
      T.MathUtils.smoothstep(z, 4, 8) *
      exp(-(((Math.abs(x) - a) / w) ** 2 + ((y - b) / h) ** 2));
    lid.setXYZ(i, 0, -1.43 * y * fall(3.1, 0, 1.65, 0.85), 0);
    mouth.setXYZ(
      i,
      0,
      -0.64 * fall(0, -8.5, 5, 2.8),
      -0.16 * fall(0, -9, 4, 3),
    );
    brows.setXYZ(i, 0, 0.37 * fall(3.25, 1.92, 2.5, 1.1), 0);
    smile.setXYZ(
      i,
      Math.sign(x) * 0.19 * fall(2.8, -6, 1, 2),
      0.31 * fall(2.8, -6, 1.7, 1.6),
      0,
    );
  }
  return geo;
}
async function diners(parent, pack, shade, cast, source, faceMat) {
  const kit = await pack("supper"),
    headGeo = secondHead(kit.head),
    loader = new T.TextureLoader(),
    poses = [];
  const body = source.getObjectByName("Vivian_geo");
  const torso = body.geometry.clone(),
    idx = [],
    pt = V();
  source.updateMatrixWorld(true);
  for (let k = 0; k < torso.attributes.position.count; k += 3) {
    body.getVertexPosition(k, pt).applyMatrix4(body.matrixWorld);
    if (pt.y < 155 || Math.abs(pt.x) > 14) idx.push(k, k + 1, k + 2);
  }
  torso.setIndex(idx);
  const maps = await Promise.all(kit.maps.map((s) => loader.loadAsync(s)));
  for (let i = 3; i < cast.length; i++) {
    const [, x, z, yaw] = cast[i],
      male = [4, 5, 7, 10, 11, 14, 15, 17, 19, 22, 23, 26, 27, 30].includes(i);
    const g = clone(source),
      root = new T.Group(),
      scale = (male ? 0.00996 : 0.00942) + 0.00033 * sin(i * 28);
    const mat = body.material.clone();
    mat.map = maps[i % maps.length];
    mat.map.colorSpace = T.SRGBColorSpace;
    mat.roughness = 0.68;
    g.traverse((o) => {
      if (!o.isMesh) return;
      o.material = mat;
      o.frustumCulled = true;
      if (male) {
        if (o.name === "Vivian_geo") o.geometry = torso;
        else o.visible = false;
      }
      o.boundingSphere = new T.Sphere(V(0, 0, 0), 220);
    });
    const play = server(g, i);
    let head;
    if (male) {
      const bone = g.getObjectByName("Head");
      head = new T.Mesh(headGeo, faceMat);
      const mount = new T.Group();
      mount.quaternion.copy(bone.getWorldQuaternion(Q()).invert());
      mount.position.copy(bone.worldToLocal(V(0.2, 169, 6.4)));
      head.scale.set(0.98 + 0.08 * cos(i * 3), 1 + 0.054 * sin(i), 1);
      mount.add(head);
      bone.add(mount);
    }
    const spine = g.getObjectByName("Spine2");
    if (male) {
      const cloth = new T.MeshStandardMaterial({
        roughness: 0.94,
        color: [
          0x263039, 0x723831, 0x29413d, 0x242329, 0x465260, 0x433735, 0x253941,
        ][i % 7],
      });
      const jumper = new T.Mesh(
        new T.LatheGeometry(
          [
            [0, -35],
            [15, -35],
            [16.3, -28],
            [18.1, -10],
            [19, 2],
            [17.7, 8],
            [11.4, 12],
            [8.4, 13.5],
            [8.3, 17],
            [6, 17],
            [5, 13],
          ].map((p) => new T.Vector2(...p)),
          32,
        ),
        cloth,
      );
      jumper.scale.z = 0.778;
      jumper.position.copy(spine.worldToLocal(V(0.5, 138, 3.75)));
      jumper.quaternion.copy(spine.getWorldQuaternion(Q()).invert());
      spine.add(jumper);
      const neck = new T.Mesh(
        new T.CylinderGeometry(6.4, 6.7, 9, 20),
        new T.MeshStandardMaterial({ color: 0x985e45 }),
      );
      neck.position.set(0, -13, -2);
      head.add(neck);
      if ([5, 11, 15, 17].includes(i)) {
        const wool = new T.MeshStandardMaterial({
          roughness: 1,
          color: i === 11 ? 0x7a4c32 : 0x242934,
        });
        const cap = new T.Mesh(
          new T.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, 1.57),
          wool,
        );
        cap.position.set(0, 4, 0.2);
        cap.scale.set(9.5, 11.7, 12.7);
        head.add(cap);
        const hem = new T.Mesh(
          new T.CylinderGeometry(9.43, 9.64, 3.7, 32),
          wool,
        );
        hem.position.set(0, 4.3, 0.2);
        hem.scale.z = 1.35;
        head.add(hem);
      }
      if (i % 3 === 1) {
        const rim = new T.MeshStandardMaterial({
          color: 0x2d2925,
          roughness: 0.34,
        });
        for (const side of [-1, 1]) {
          const ring = new T.Mesh(new T.TorusGeometry(2.57, 0.17, 7, 28), rim);
          ring.scale.y = 0.78;
          ring.position.set(side * 3.38, 0, 12.36);
          head.add(ring);
          const arm = new T.Mesh(new T.BoxGeometry(0.23, 0.22, 11.8), rim);
          arm.position.set(side * 7.1, 0.45, 6.68);
          arm.rotation.y = -side * 0.2;
          head.add(arm);
        }
        const bridge = new T.Mesh(new T.BoxGeometry(1.9, 0.24, 0.31), rim);
        bridge.position.set(0, 0.54, 12.4);
        head.add(bridge);
      }
    }

    root.add(g);
    root.scale.set(
      scale * (male ? 1.11 : 1) * (0.99 + 0.058 * sin(i * 9)),
      scale,
      scale,
    );
    root.rotation.y = yaw;
    root.position.set(x, 0.584 - scale * 97, z);
    const contact = new T.Mesh(new T.PlaneGeometry(0.83, 0.88), shade);
    contact.position.set(x, 0.011, z);
    contact.rotation.x = -Math.PI / 2;
    parent.add(root, contact);
    poses.push((t) => {
      const state = play(t);
      if (head)
        head.morphTargetInfluences.splice(
          0,
          4,
          state.blink,
          state.talk,
          state.beat * 0.45 + state.smile * 0.5,
          state.smile,
        );
    });
  }
  return (t) => {
    for (const pose of poses) pose(t);
  };
}
