import * as T from "three/webgpu";
import { FBXLoader } from "three/addons/loaders/FBXLoader.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { conversation } from "./expression.js";
const V = (...p) => new T.Vector3(...p),
  Q = () => new T.Quaternion(),
  rot = (x, y, z) => Q().setFromEuler(new T.Euler(x, y, z));
const { sin, cos, exp } = Math;
function server(g) {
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
    const { beat, nod, glance, talk, blink, smile } = conversation(1, t);
    const check = 0.5 + 0.5 * sin(1.41 * t + 0.4 * cos(2 * t));
    bend(
      "Spine1",
      0.059 + 0.018 * cos(t * 2),
      0.068 * sin(t * 1.3),
      0.023 * cos(t),
    );
    bend(
      "Head",
      0.04 + 0.24 * check ** 3 + 0.097 * nod,
      0.19 * sin(t * 1.2) - 0.18 * glance,
      0.052 * cos(t * 1.46),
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
      const work = 0.5 + 0.5 * cos(2 * t + s * 1.4);
      point(n + "UpperArm", n + "Forearm", s * 0.21, -1, 0.32 + 0.24 * work);
      point(
        n + "Forearm",
        n + "Hand",
        -s * (0.24 + 0.22 * work),
        0.11 + 0.18 * work,
        1,
      );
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
export async function scanned(parent, pack, shade) {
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
      const play = v ? server(model) : caller(model);
      const root = new T.Group();
      root.add(model);
      root.name = v ? "Vivian • bar" : "Camilo • guest";
      root.position.set(...(v ? [2.36, 0, 0.82] : [0.66, 0, -1.12]));
      root.rotation.y = v ? -1.53 : -0.48;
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
  return (t) => players.forEach((fn) => fn(t));
}
