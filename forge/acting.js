import * as T from "three/webgpu";
import { clips } from "./gesture.js";
import { observations } from "./observations.js";
const V = (...v) => new T.Vector3(...v),
  { sin, cos, PI } = Math,
  { lerp, smoothstep } = T.MathUtils;
function sample(frames, k) {
  const i = Math.floor(k),
    a = frames[i],
    b = frames[Math.min(i + 1, frames.length - 1)];
  return a.map((v, j) => lerp(v, b[j], k - i));
}
export function motion(i, t) {
  const group = Math.floor((i - 3) / 2),
    clip = clips[i % 2];
  const sec = (t * (0.93 + 0.08 * sin(group * 5)) + 21 + group * 3.947) % 15;
  const a = sample(clip, 24 * (1.01 + sec));
  if (sec > 14) {
    const b = sample(clip, 24 * (sec - 14 + 0.01));
    a.forEach((v, j) => (a[j] = lerp(v, b[j], smoothstep(sec, 14, 15))));
  }
  const b = observations[i % observations.length];
  const u = (t + i * 0.742) % (3.3 + b.length / 12);
  const v = sample(b, Math.min(b.length - 1, u * 12)),
    w = sin(PI * Math.min(1, (u * 12) / (b.length - 1))) ** 2;
  return {
    roll: a[15] * 0.14 + v[2] * w * 0.56,
    nod: (a[14] - 0.05) * 0.32 - v[1] * w * 0.5,
    yaw: a[12] * 0.38 + v[0] * w * 0.62,
    arm(sign, upper, lower, seated) {
      const j = sign === 1 ? 0 : 6,
        k = sign === 1 ? 3 : 4;
      upper(
        sign * Math.max(0.123, sign * a[j] * 0.67),
        Math.min(-0.31, a[j] + a[j + 1] - 0.25 - sign * a[j]),
        Math.max(0.135, a[j + 2] * 0.76 + 0.19) + 0.14 * v[k] * w,
      );
      lower(
        a[j + 3] * 0.64 - sign * 0.145,
        Math.max(
          seated ? 0.085 : -0.55,
          a[j + 4] * 0.93 + 0.18 + v[k + 2] * w * 0.46,
        ),
        Math.max(0.36, a[j + 5]),
      );
    },
  };
}
// Rigs with articulated fingers use their phalanges. Others use five
// independently weighted bend shapes in each hand's palm coordinates.
export function digits(model, bones, basis, pos, index, holding) {
  let mesh;
  model.traverse((o) => {
    if (o.isSkinnedMesh) mesh = o;
  });
  const geo = mesh.geometry,
    p = geo.attributes.position,
    drivers = [];
  for (const [name, sign] of [
    ["Left", 1],
    ["Right", -1],
  ]) {
    const hand = name + "Hand",
      grip = holding && sign < 0;
    if (bones[hand + "Index1"] && !grip) {
      for (const [k, finger] of [
        "Pinky",
        "Ring",
        "Middle",
        "Index",
        "Thumb",
      ].entries())
        for (let j = 1; j <= 3; j++) {
          const key = hand + finger + j;
          drivers.push([
            sign,
            k,
            (value) =>
              bones[key].quaternion
                .copy(basis[key])
                .multiply(
                  new T.Quaternion().setFromAxisAngle(
                    V(0, 0, 1),
                    sign * value * (k === 4 ? 0.13 : 0.26),
                  ),
                ),
          ]);
        }
      continue;
    }
    const store = Array.from(
      { length: 5 },
      () => new Float32Array(3 * p.count),
    );
    const origin = pos[hand],
      dist = origin
        .clone()
        .sub(pos[name + "ForeArm"])
        .normalize();
    const lateral = V(0, 0, 1).cross(dist).normalize(),
      up = dist.clone().cross(lateral);
    const v = V(),
      axis = grip ? V(0.047, 0, 0.063) : V(),
      out = V();
    for (let j = 0; j < p.count; j++) {
      v.fromBufferAttribute(p, j).sub(origin);
      const z = v.dot(dist),
        x = v.dot(lateral),
        y = v.dot(up);
      if (z < 0.035 || z > 0.206 || Math.abs(x) > 0.112 || Math.abs(y) > 0.079)
        continue;
      const k = Math.min(4, Math.max(0, Math.round((y + 0.036) / 0.021)));
      const f = smoothstep(z, k === 4 ? 0.032 : 0.061, k === 4 ? 0.094 : 0.154);
      if (grip) {
        const a = 0.092 * f * (k === 4 ? -1 : 1);
        out
          .copy(lateral)
          .multiplyScalar((z - axis.z) * a)
          .addScaledVector(dist, -(x - axis.x) * a);
      } else {
        const d = Math.max(0, z - (k === 4 ? 0.03 : 0.062));
        out
          .copy(lateral)
          .multiplyScalar(-sign * f * d * 0.52)
          .addScaledVector(dist, -d * f * 0.23)
          .addScaledVector(up, (k - 2) * f * 0.0024);
      }
      out.toArray(store[k], 3 * j);
    }
    store.forEach((arr, k) => {
      const attr = new T.BufferAttribute(arr, 3);
      attr.name = hand + k;
      const n = geo.morphAttributes.position.push(attr) - 1;
      drivers.push([
        sign,
        k,
        (value) => (mesh.morphTargetInfluences[n] = value),
      ]);
    });
  }
  mesh.updateMorphTargets();
  return (t, s) => {
    for (const [sign, k, set] of drivers) {
      const u = t * (2.7 + 0.23 * k) + index * 1.42 + sign;
      const curl =
        0.34 +
        0.17 * sin(u + k * 0.57) +
        0.125 * cos(1.8 * u + 0.63 * k) +
        0.23 * s.listen -
        0.18 * s.beat * s.speaking;
      set(Math.max(0, curl));
    }
  };
}
