import { scanned } from "./scans.js";
import { digits, motion } from "./acting.js";
import { portrait, conversation } from "./expression.js";
import { grasp } from "./contact.js";
import * as T from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { canvasMap } from "./alpine.js";
let maps, rigs;
export async function finishes(pack) {
  if (!maps)
    maps = (async () => {
      const src = await pack("tapsurfaces"),
        loader = new T.TextureLoader();
      return Promise.all(
        Object.values(src).map((a) =>
          Promise.all(
            a.map(async (url, i) => {
              const m = await loader.loadAsync(url);
              m.wrapS = m.wrapT = T.RepeatWrapping;
              m.anisotropy = 8;
              if (!i) m.colorSpace = T.SRGBColorSpace;
              return m;
            }),
          ),
        ),
      );
    })();
  const bank = await maps;
  return (i, color, roughness = 1, strength = 0.7) => {
    const [map, normalMap, arm, disp] = bank[i];
    const mat = new T.MeshStandardMaterial({
      color,
      map,
      normalMap,
      roughnessMap: arm,
      aoMap: arm,
      aoMapIntensity: 0.81,
      roughness,
      normalScale: new T.Vector2(strength, strength),
    });
    mat.userData.finish = i;
    if (disp) {
      mat.displacementMap = disp;
      mat.displacementScale = 0.031;
      mat.displacementBias = -0.015;
    }
    return mat;
  };
}
const V = (...v) => new T.Vector3(...v),
  Q = () => new T.Quaternion(),
  { sin, cos, PI } = Math;
const costume = [
  "woman-in-sweater",
  "teacher",
  "business-woman",
  "businessman",
  "man",
  "woman",
  "elderly-man",
  "man-in-t-shirt",
  "mechanic",
  "female-athlete",
  "elderly-woman",
  "female-mechanic",
  "fisherman",
];
// A slot is measured from the first place setting, not the camera.
const cast = [
  [8, 4.96, 1.38, 1.62],
  [7, 2.34, 0.82, -1.48],
  [2, 1.98, 4.05, 3.1],
  [0, -3.05, -3.96, 1.57, 1],
  [12, -1.19, -3.96, -1.57, 1],
  [10, -3.05, -2.39, 1.47, 1],
  [9, -1.19, -2.39, -1.56, 1],
  [3, -3.05, -0.82, 1.49, 1],
  [2, -1.19, -0.82, -1.62, 1],
  [4, -3.05, 0.75, 1.58, 1],
  [0, -1.19, 0.75, -1.53, 1],
  [11, -3.05, 2.31, 1.53, 1],
  [5, -1.19, 2.31, -1.52, 1],
  [4, 7.91, 4.68, 1.54, 1],
  [10, 9.77, 4.68, -1.55, 1],
  [1, 7.39, -6.54, 1.56, 1],
  [3, 9.25, -6.54, -1.54, 1],
  [1, -2.82, -7.05, 1.58, 1],
  [0, -0.96, -7.05, -1.5, 1],
  ...[
    [-2.07, 8.84],
    [1.26, 8.84],
    [5.464, 8.84],
    [-7.612, 3.75],
    [-2.854, 8.84],
    [2.044, 8.84],
  ].flatMap(([z, x]) => [
    [0, x - 0.93, z, 1.52, 1],
    [1, x + 0.93, z, -1.52, 1],
  ]),
  // Occupy alternate gaps in the communal table, then the far window.
  ...[-3.176, -1.608, -0.04, 1.528, 3.096].flatMap((z) => [
    [0, -3.05, z, 1.57, 1],
    [1, -1.19, z, -1.57, 1],
  ]),
  // Standing conversation pairs, with a central path for the camera.
  ...[
    [-0.22, -0.96, 0.63],
    [-0.24, -0.2, 2.52],
    [-0.19, 0.93, 0.39],
    [-0.25, 1.78, 2.65],
    [-0.23, 2.88, 0.62],
    [-0.21, 3.72, 2.49],
    [-0.19, 4.59, 0.28],
    [-0.27, 5.51, 2.77],
    [6.35, -0.14, -0.62],
    [6.44, 0.67, -2.42],
    [6.48, 2.06, -0.49],
    [6.4, 2.98, -2.58],
    [1.13, -3.28, 1.18],
    [1.98, -3.75, -0.54],
    [3.09, -3.9, 1.04],
    [3.95, -3.77, -1.16],
    [6.36, 5.43, -0.38],
    [6.46, 6.26, -2.39],
  ].map(([x, z, yaw]) => [0, x, z, yaw, 0]),
  ...[3.88,4.664,5.448].flatMap(z=>[[0,-3.05,z,1.53,1],[1,-1.19,z,-1.62,1]]),
  ...[[8.32,-5.76],[-1.89,-7.832],[3.75,-6.828],[8.84,-1.286],[8.84,.476],[8.84,3.896]].flatMap(([x,z])=>[[0,x-.93,z,1.55,1],[0,x+.93,z,-1.52,1]]),
  ...[1,2,7,11,12].map((j,k)=>[0,-4.97,-6.86+j*1.125+.083*Math.sin(j*13),-1.48+(k%2?.51:-.26),2]),
  [0,-2.91,6.41,.17,1],  ...[
   [-2.03,6.14,-2.1],
   [1.38,-6.35,1.24],[2.11,-6.26,-1.11],[3.42,-6.12,1.12],[4.16,-6.1,-1.4],
   [5.11,-5.96,.92],[7.54,-3.75,1.61],[8.47,-3.6,-1.65],
   [-4.57,4.92,-.45],[-4.69,-4.08,-.89],[-.74,5.87,-1.73],[-4.47,5.79,-1.14],
   [-.57,-4.64,1.45],[.2,-4.58,-1.02],[.79,-4.69,.89],[1.47,-4.66,-1.23],
   [2.35,-4.43,1.65],[3.21,-4.39,-1.4],[4.03,-4.22,1.19],[4.87,-4.15,-1.68],
   [5.68,-6.22,.47],[5.19,-6.85,1.2],[6.24,-6.98,-1.24],
   [7.7,-4.67,1.43],[8.51,-4.55,-1.58],[9.22,-4.92,-.37],
   [7.41,3.01,-1.38],[7.37,1.89,-1.86],[7.58,.02,-2.46]
  ].map(([x,z,a])=>[0,x,z,a,0]),
  [0,-2.66,7.47,-2.73,1],
  // Street rail and the standing groups either side of the door.
  ...[[-4.77,3.48,-.91],[-4.69,2.68,-2.49],[-4.79,.24,.52],
      [-4.72,-.62,2.32],[-4.8,-2.72,-.28],[-4.71,-3.42,-2.45],
      [-3.65,-6.61,.68],[-3.39,-7.31,2.95],[-1.98,-4.78,1.83],
      [-1.24,-4.79,-1.29],[.31,-6.49,1.91],[.92,-6.88,-1.11],
      [6.06,-2.49,.68],[6.29,-1.71,2.94],[-.72,6.57,-2.9]
    ].map(([x,z,a])=>[0,x,z,a,0]),

];
function performer(model, index, [type, x, z, yaw, seated]) {
  const pivot = new T.Group();
  pivot.add(model);
  model.updateMatrixWorld(true);
  const bones = {},
    basis = {},
    rot = {},
    pos = {};
  model.traverse((o) => {
    if (o.isSkinnedMesh) {
      o.frustumCulled = false;
      o.material = o.material.clone();
      o.material.side = T.FrontSide;
      o.material.roughness = 1;
      const dye = {
        4: 0x626e8e,
        6: 0x715e78,
        10: 0x618aba,
        11: 0x948380,
        12: 0x805d8a,
        13: 0x9f6844,
        14: 0x606271,
        15: 0x766c8c,
        16: 0x7a565b,
        17: 0x394759,
        18: 0x915376,
      }[index];
      if (dye) {
        o.geometry = o.geometry.clone();
        const pt = o.geometry.attributes.position,
          colors = new Float32Array(pt.count * 3),
          d = new T.Color(dye),
          white = new T.Color();
        const col = new T.Color();
        for (let i = 0; i < pt.count; i++) {
          let a = 0;
          for (let j = 0; j < 4; j++) {
            const k = o.geometry.attributes.skinIndex.getComponent(i, j);
            const bone = o.skeleton.bones[k].name;
            if (/Spine|Hips|Arm|Shoulder/.test(bone))
              a += o.geometry.attributes.skinWeight.getComponent(i, j);
          }
          a = Math.min(1, a * 1.18);
          col
            .copy(white)
            .lerp(d, a)
            .toArray(colors, i * 3);
        }
        o.geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
        o.material.vertexColors = true;
      }
      o.material.color.set([0xece6df, 0xcacccd, 0xeadacc, 0xc5c6d0][index % 4]);
    }
    if (!o.isBone) return;
    const n = o.name;
    bones[n] = o;
    basis[n] = o.quaternion.clone();
    rot[n] = o.getWorldQuaternion(Q());
    pos[n] = o.getWorldPosition(V());
  });
  const face = portrait(model, bones, type, index);
  const s = seated ? 1.005 + 0.045 * sin(index * 43) : 1;
  const phase = index * 2.399,
    tone = 0.88 + 0.14 * cos(phase);
  const height = seated
    ? 0.564 - ((pos.LeftUpLeg.y + pos.RightUpLeg.y) / 2) * s
    : 0;
  pivot.scale.setScalar(s);
  pivot.position.set(x, height, z);
  pivot.rotation.y = 0;
  const q = Q(),
    e = new T.Euler();
  function bend(n, a, b, c) {
    bones[n].quaternion
      .copy(basis[n])
      .multiply(q.setFromEuler(e.set(a, b, c, "YXZ")));
  }
  // Express a rest-to-target swing in the rotating parent's local coordinates.
  function aim(n, child) {
    const joint = bones[n],
      axis = pos[child].clone().sub(pos[n]).normalize(),
      dir = V(),
      parent = Q(),
      goal = Q();
    return (dx, dy, dz) => {
      goal
        .setFromUnitVectors(axis, dir.set(dx, dy, dz).normalize())
        .multiply(rot[n]);
      joint.parent.getWorldQuaternion(parent);
      if (pivot.parent)
        parent.premultiply(pivot.parent.getWorldQuaternion(q).invert());
      joint.quaternion.copy(parent.invert()).multiply(goal);
    };
  }
  const limbs = [
    ["Left", 1],
    ["Right", -1],
  ].map(([side, sign]) => {
    const thigh = aim(side + "UpLeg", side + "Leg"),
      shin = aim(side + "Leg", side + "Foot");
    const foot = bones[side + "Foot"],
      upper = aim(side + "Arm", side + "ForeArm"),
      lower = aim(side + "ForeArm", side + "Hand");
    if (seated) {
      thigh(sign * 0.113, -0.04, 1);
      shin(sign * 0.06, -1, -0.14 + 0.19 * cos(phase + sign));
      foot.quaternion
        .copy(foot.parent.getWorldQuaternion(Q()).invert())
        .multiply(rot[side + "Foot"]);
    }
    return { sign, upper, lower, side };
  });
  const serves = index === 2;
  const walk = serves ? new T.AnimationMixer(model) : null;
  const action = walk?.clipAction(model.animations[0]).play();
  const armBones = serves
    ? Object.keys(bones)
        .filter((n) => /Arm$|Hand$/.test(n))
        .map((n) => [bones[n], Q()])
    : [];
  const drink = index === 1 || [3, 5, 8, 9, 11, 14, 16, 18].includes(index);
  const mug = new T.Group();
  if (drink) {
    const layer = (top, foot, h, y, mat) => {
      const o = new T.Mesh(
        new T.CylinderGeometry(top, foot, h, 20),
        new T.MeshStandardMaterial(mat),
      );
      o.position.y = y;
      mug.add(o);
    };
    layer(0.041, 0.032, 0.145, 0, {
      roughness: 0.08,
      color: 0xe2edee,
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
    });
    layer(0.038, 0.03, 0.117, -0.01, {
      roughness: 0.19,
      color: index % 3 === 0 ? 0x431605 : 0xd2760b,
      emissive: index % 3 === 0 ? 0x120600 : 0x682700,
    });
    layer(0.039, 0.038, 0.011, 0.054, { color: 0xffe6bd });
    const rim = new T.Mesh(
      new T.TorusGeometry(0.0406, 0.0011, 6, 36),
      new T.MeshStandardMaterial({
        color: 0xe5d9ce,
        metalness: 0.5,
        roughness: 0.13,
      }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.072;
    mug.add(rim);
    const base = rim.clone();
    base.scale.setScalar(0.8);
    base.position.y = -0.071;
    mug.add(base);
    pivot.add(mug);
  }
  const grip = drink
    ? grasp(model, pos, rot, bones, pivot, mug, s, height, index)
    : null;
  const articulate = digits(model, bones, basis, pos, index, drink);
  function play(t) {
    // Root yaw is applied after solving the limbs in actor space.
    pivot.rotation.y = 0;
    const state = conversation(index, t);
    face(state, t);
    articulate(t, state);
    const take = motion(index, t);
    const u = t * tone + phase,
      breath = sin(1.91 * u),
      turn = sin(0.83 * u) * 0.086 + 0.17 * state.glance * sin(1.75 * u);
    const emphasis = state.speaking * (0.2 + 0.8 * state.beat),
      look = state.glance;
    const stride = serves
      ? T.MathUtils.smoothstep(t, 14.94, 15.46) *
        (1 - T.MathUtils.smoothstep(t, 19.74, 20.26))
      : 0;
    const glide = serves ? Math.min(1, Math.max(0, (t - 15.2) / 4.8)) : 0;
    if (serves) {
      pivot.position.z = 4.02 - glide * 5.53;
      action.setEffectiveWeight(stride);
      walk.setTime(4.8 * glide);
      for (const [b, v] of armBones) v.copy(b.quaternion);
    }
    const lean = seated
      ? 0.155 + 0.045 * cos(u * 0.86)
      : 0.115 + 0.087 * sin(0.97 * u);
    bend("Spine02", lean, 0.075 * sin(0.9 * u), 0.034 * cos(0.77 * u));
    bend("Spine01", 0.013 * breath, 0.07 * cos(0.65 * u), 0.025 * sin(u));
    bend("Spine", -0.025, turn * 0.37, 0.018 * cos(1.1 * u));
    bend("neck", -lean * 0.59 + 0.19 * look, turn, 0.018 * sin(u));
    bend(
      "Head",
      take.nod +
        0.095 * state.nod +
        0.036 * sin(4.83 * u) * emphasis +
        0.086 * look -
        0.033 * state.smile,
      take.yaw + 0.055 * cos(2.1 * u),
      0.04 * cos(1.4 * u),
    );
    for (const { sign: a, side, upper, lower } of limbs) {
      const wave = 0.5 + 0.5 * sin(2.7 * u + a),
        active = a === (index % 2 ? 1 : -1) ? emphasis : 0.15 * look;
      if (grip && a === -1) {
        grip(t, state, { upper, lower }, seated);
        continue;
      }
      if (seated && a === 1 && index % 3 !== 0) {
        upper(0.13, -1, 0.024);
        lower(-0.42, -0.73, 1);
      } else take.arm(a, upper, lower, seated);
      bend(
        side + "Hand",
        0.08 * wave,
        0.11 * a * cos(u),
        a * (0.12 + 0.42 * active),
      );
    }
    for (const [b, v] of armBones) b.quaternion.slerp(v, stride);
    pivot.rotation.y = yaw + (seated || serves ? 0 : 0.15 * cos(0.78 * u));
    if (serves)
      pivot.rotation.y +=
        1.54 *
        (1 -
          T.MathUtils.smoothstep(t, 14.5, 15.3) +
          T.MathUtils.smoothstep(t, 19.94, 20.59));
  }
  play(0);
  return { pivot, play };
}
export async function crowd(g, pack) {
  if (!rigs)
    rigs = (async () => {
      const data = Object.assign(
        {},
        ...(await Promise.all([pack("tapcast"), pack("regulars")])),
      );
      return Promise.all(
        costume.map(async (key) => {
          const file = await new GLTFLoader().parseAsync(
            Uint8Array.fromBase64(data[key]).buffer,
            "",
          );
          file.scene.animations = file.animations;
          return file.scene;
        }),
      );
    })();
  const sources = await rigs;
  const pool = canvasMap(128, 128, (c) => {
    const d = c.createRadialGradient(64, 64, 2, 64, 64, 64);
    d.addColorStop(0, "#000e");
    d.addColorStop(0.48, "#0008");
    d.addColorStop(1, "#0000");
    c.fillStyle = d;
    c.fillRect(0, 0, 128, 128);
  });
  const shade = new T.MeshBasicMaterial({
    map: pool,
    transparent: true,
    depthWrite: false,
  });
  const real = await scanned(g, pack, shade, cast);
  const players = cast.map((actor, i) => {
    if (i === 1 || i >= 3) return () => {};
    const { pivot, play } = performer(clone(sources[actor[0]]), i, actor);
    const shadow = new T.Mesh(new T.PlaneGeometry(1.13, 0.93), shade);
    shadow.position.set(actor[1], 0.009, actor[2]);
    shadow.rotation.x = -PI / 2;
    g.add(pivot, shadow);
    return (t) => {
      play(t);
      shadow.position.z = pivot.position.z;
    };
  });
  g.userData.pubTick = (t) => {
    real(t);
    for (const play of players) play(t);
  };
}




