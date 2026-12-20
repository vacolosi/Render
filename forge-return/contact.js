import * as T from "three/webgpu";
const V = (...a) => new T.Vector3(...a),
  Q = () => new T.Quaternion();
const { cos, sin, PI } = Math,
  step = T.MathUtils.smoothstep;
function frame(dir, up) {
  const x = V().crossVectors(up, dir).normalize(),
    y = V().crossVectors(dir, x).normalize();
  return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, dir));
}
// Author a curved grip in the original rest space. The thumb stays outside
// the cylinder on the opposing side. Multi-bone fingers keep their weights.
export function grasp(model, pos, rot, bones, pivot, mug, s, height, index) {
  let skin;
  model.traverse((o) => {
    if (o.isSkinnedMesh) skin = o;
  });
  const p = skin.geometry.attributes.position,
    origin = pos.RightHand;
  const axis = origin.clone().sub(pos.RightForeArm).normalize();
  const basis = frame(axis, V(0, 0, 1)),
    inv = basis.clone().invert();
  const v = V();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).sub(origin).applyQuaternion(inv);
    if (
      v.z < 0.015 ||
      v.z > 0.23 ||
      Math.abs(v.x) > 0.105 ||
      Math.abs(v.y) > 0.11
    )
      continue;
    const oldZ = v.z;
    const t = Math.min(2.55, Math.max(0, v.z - 0.055) / 0.047);
    const f = step(v.z, 0.015, 0.087) * (1 - step(v.y, 0.032, 0.062));
    const r = 0.047 - 0.52 * v.x;
    v.x += f * (0.045 - r * cos(t) - v.x);
    v.z += f * (0.055 + r * sin(t) - v.z);
    // Keep the thumb on the far side of the vessel and wrap fingertips around the near side.
    const thumb = step(v.y, 0.018, 0.044) * step(oldZ, 0.031, 0.076);
    v.z -= thumb * 0.058;
    v.x += thumb * 0.016;
    const x = v.x - 0.047,
      z = v.z - 0.063,
      d = Math.max(0.0001, Math.hypot(x, z));
    const limit = 0.0435 + 0.058 * v.y;
    if (d < limit) {
      const phi = Math.atan2(z, x);
      v.x = 0.047 + cos(phi) * limit;
      v.z = 0.063 + sin(phi) * limit;
    }
    v.applyQuaternion(basis).add(origin);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  p.needsUpdate = true;
  const wrist = bones.RightHand,
    delta = inv.multiply(rot.RightHand);
  const A = pos.RightArm.distanceTo(pos.RightForeArm),
    B = origin.distanceTo(pos.RightForeArm);
  const prev = Q(),
    local = Q(),
    up = V(0, 1, 0),
    side = V(1, 0, 0);
  return (t, state, arm, seated) => {
    const shoulder = pivot.worldToLocal(bones.RightArm.getWorldPosition(V()));
    const period = 8.5 + 1.7 * cos(index * 3.7),
      time = (t + index * 1.941) % period;
    const lift = step(time, 0.45, 1.67) * (1 - step(time, 3.46, 4.84));
    const show = lift * (0.71 + 0.29 * state.beat);
    const tilt = -show * (0.074 + 0.064 * state.speaking);
    const goal = V(
      -0.124 + 0.026 * lift,
      ((seated ? 0.866 : 1.22) - height) / s + 0.14 * show,
      (seated ? 0.441 : 0.416) - 0.093 * lift,
    );
    const hand = Q().setFromAxisAngle(side, tilt);
    const offset = V(0.047, 0.002, 0.063).applyQuaternion(hand);
    const line = goal.sub(offset).sub(shoulder);
    const d = T.MathUtils.clamp(
      line.length(),
      Math.abs(A - B) + 0.01,
      A + B - 0.003,
    );
    line.normalize();
    const pole = V(-0.46, -1, -0.26);
    pole.addScaledVector(line, -pole.dot(line)).normalize();
    const start = (A * A - B * B + d * d) / (2 * d);
    const elbow = line
      .clone()
      .multiplyScalar(start)
      .addScaledVector(pole, Math.sqrt(Math.max(0, A * A - start * start)));
    const fore = line.clone().multiplyScalar(d).sub(elbow);
    arm.upper(elbow.x, elbow.y, elbow.z);
    arm.lower(fore.x, fore.y, fore.z);
    wrist.parent.getWorldQuaternion(prev);
    pivot.getWorldQuaternion(local);
    wrist.quaternion
      .copy(prev.invert())
      .multiply(local)
      .multiply(hand)
      .multiply(delta);
    mug.position
      .copy(pivot.worldToLocal(wrist.getWorldPosition(v)))
      .add(offset);
    mug.quaternion.copy(hand);
  };
}
