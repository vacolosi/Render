import { complexion } from "./complexion.js";
import * as T from "three/webgpu";
const { sin, cos, exp, abs, PI } = Math;
const ease = T.MathUtils.smoothstep;
// Bind-space landmarks in millimetres. Eye height, lip line, half eye spacing,
// centre line, mouth half width and relative eye scale.
const marks = [
  [1444, 1386, 35, 6, 28, 1],
  [1650, 1571, 40, -1, 40, 1],
  [1562, 1491, 34, -1, 24, 1],
  [1667, 1598, 31, 0, 29, 1],
  [1661, 1597, 30, 0, 27, 1],
  [1551, 1489, 37, 0, 27, 1.52],
  [1590, 1510, 40, 0, 34, 1],
  [1639, 1558, 35, 0, 32, 1],
  [1680, 1610, 35, 0, 34, 1],
  [1549, 1491, 34, 0, 25, 1.42],
  [1386, 1324, 34, 0, 30, 1],
  [1558, 1496, 32, -1, 24, 1],
  [1597, 1512, 39, 0, 33, 1],
];
const bell = (x, w) => exp(-(x * x) / (w * w));
const V = (...a) => new T.Vector3(...a);
export function conversation(i, t) {
  const group = Math.floor((i - 3) / 2),
    u = t * (0.93 + 0.12 * cos(group * 1.2)) + group * 1.72;
  const phrase = sin(1.13 * u + 0.71 * sin(0.74 * u)) + 0.26 * cos(2.11 * u);
  const speaking = ease((i % 2 ? 1 : -1) * phrase, -0.07, 0.38);
  const listen = ease((i % 2 ? -1 : 1) * phrase, 0.16, 0.86);
  const beat = 0.5 + 0.5 * sin(4.54 * u + 0.72 * sin(1.7 * u) + i * 0.71);
  const nod = listen * Math.pow(beat, 3);
  const pause = ease(sin(3.72 * u + i) + 0.34 * cos(u * 6.1), -0.91, -0.27);
  const talk =
    speaking *
    pause *
    (0.5 +
      0.29 * sin(21.5 * t + i + 0.85 * cos(7 * u)) +
      0.19 * sin(34.1 * t + i));
  const smile =
    ease(sin(u * 0.91 + group * 0.73) + 0.19 * cos(2.8 * u), 0.27, 1.08) *
    (0.52 + 0.45 * listen);
  const glance = ease(cos(1.28 * u + i) + 0.21 * cos(3.21 * u), 0.7, 1.14);
  const time = t + i * 1.311,
    cycle = 3.4 + 0.62 * sin(i * 4.3);
  const at = time % cycle;
  const blink =
    bell(at - 1.17, 0.071) +
    bell(at - 2.11, 0.061) * ease(sin(time * 1.4 + i), 0.71, 0.96);
  return { speaking, listen, beat, nod, talk, smile, glance, blink };
}
export function portrait(model, bones, type, index) {
  let skin;
  model.traverse((o) => {
    if (o.isSkinnedMesh) skin = o;
  });
  const geo = (skin.geometry = skin.geometry.clone());
  const p = geo.attributes.position,
    head = bones.Head.getWorldPosition(V());
  const [eyes, lips, spacing, centre, half, eyeSize] = marks[type];
  const keys = ["Blink", "Jaw", "Smile", "Brows"].map((name) => {
    const attr = new T.Float32BufferAttribute(new Float32Array(p.count * 3), 3);
    attr.name = name;
    return attr;
  });
  const wide =
    [1, 0.86, 0.97, 0.94, 0.96, 0.9, 1, 1, 1, 0.92, 0.97, 1, 0.91][type] *
    (1 + 0.051 * sin(5 * index));
  const tall = 1 + 0.038 * cos(4.17 * index);
  const color =
    geo.attributes.color ||
    new T.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3);
  const hairTone = {
    10: [0.59, 0.4, 0.31],
    12: [0.26, 0.33, 0.41],
    13: [1.75, 1.52, 1.4],
    16: [0.42, 0.37, 0.34],
    18: [0.69, 0.51, 0.41],
  }[index];
  let front = -Infinity;
  for (let j = 0; j < p.count; j++) {
    const y = 1000 * p.getY(j),
      z = p.getZ(j),
      x = 1000 * p.getX(j) - centre;
    if (y < lips - 115) continue;
    const w = ease(y, lips - 115, lips - 34),
      a = abs(x);
    const xx = (centre + x * (1 + (wide - 1) * w)) * 0.001;
    const yy = (y + (y - lips) * (tall - 1) * w) * 0.001;
    const f = ease(z - head.z, 0.006, 0.067);
    const socket = bell(a - spacing, 17) * bell(y - eyes, 14 * eyeSize) * f;
    const zz =
      z +
      f *
        (0.008 * sin(index * 2.41) * bell(x, 14) * bell(y - lips - 24, 19) -
          0.006 *
            cos(index * 1.36) *
            bell(a - 41, 21) *
            bell(y - lips - 16, 29));
    p.setXYZ(j, xx, yy, zz);
    if (abs(y - eyes) < 7 && a < 50) front = Math.max(front, zz);
    if (hairTone) {
      const hair =
        ease(y, eyes + 30, eyes + 66) +
        ease(a, 65, 95) * ease(y, lips + 3, eyes + 4);
      const h = Math.min(1, hair + (1 - f) * w) * ease(y, eyes - 14, eyes + 26);
      for (let k = 0; k < 3; k++)
        color.array[3 * j + k] *= 1 + (hairTone[k] - 1) * h;
    }
    if (f < 0.001) continue;
    const lid = (y - eyes) / eyeSize;
    keys[0].setXYZ(
      j,
      0,
      -0.001 * eyeSize * (lid + 2) * socket * 0.93,
      -0.0016 * socket,
    );
    const jaw =
      f *
      bell(x, 42) *
      bell(y - lips + 18, 35) *
      (1 - ease(y, lips - 6, lips + 4));
    keys[1].setXYZ(j, 0, -0.01 * jaw, -0.0035 * jaw);
    const corner = f * bell(a - half, 15) * bell(y - lips, 14);
    keys[2].setXYZ(
      j,
      0.004 * Math.sign(x) * corner,
      0.006 * corner + 0.003 * f * bell(a - 38, 22) * bell(y - lips - 29, 15),
      -0.002 * corner,
    );
    keys[3].setXYZ(
      j,
      0,
      0.0052 *
        f *
        bell(a - spacing, 23) *
        bell(y - eyes - 21, 11) *
        (x > 0 ? 1 : 0.7),
      0,
    );
  }
  geo.setAttribute("color", color);
  skin.material.vertexColors = true;
  geo.morphTargetsRelative = true;
  geo.morphAttributes.position = keys;
  skin.updateMorphTargets();
  if ([7, 12, 17].includes(index) && Number.isFinite(front)) {
    const frame = new T.Group(),
      metal = new T.MeshStandardMaterial({
        color: index === 7 ? 0x281e14 : 0x886244,
        metalness: 0.47,
        roughness: 0.33,
      });
    const add = (geom, x, y, z) => {
      const obj = new T.Mesh(geom, metal);
      obj.position.set(x, y, z);
      frame.add(obj);
      return obj;
    };
    const r = spacing * wide * 0.001;
    for (const side of [-1, 1]) {
      add(new T.TorusGeometry(0.024, 0.0017, 7, 36), side * r, 0, 0).scale.set(
        1.13,
        0.88,
        1,
      );
      add(
        new T.BoxGeometry(0.003, 0.003, 0.109),
        side * (r + 0.029),
        0.006,
        -0.052,
      ).rotation.y = -side * 0.11;
    }
    add(
      new T.BoxGeometry(Math.max(0.008, 2 * r - 0.051), 0.003, 0.003),
      0,
      0.004,
      0,
    );
    frame.position.set(
      centre * 0.001,
      (lips + (eyes - lips) * tall) * 0.001,
      front + 0.006,
    );
    bones.Head.attach(frame);
  }
  const gaze = complexion(
    skin,
    index,
    centre * 0.001,
    (lips + (eyes - lips) * tall) * 0.001,
    spacing * wide * 0.001,
    eyeSize,
    head.z,
  );
  return (s, t) => {
    gaze(t, s);
    const m = skin.morphTargetInfluences;
    m[0] = Math.min(1, s.blink + 0.11 * s.smile);
    m[1] = s.talk;
    m[2] = s.smile;
    m[3] = s.speaking * s.beat * 0.76 + s.nod * 0.32;
  };
}
