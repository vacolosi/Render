import * as T from "three/webgpu";
import {
  texture,
  uv,
  uniform,
  positionGeometry as pos,
  vec2,
  vec3,
  float,
  mix,
  normalMap,
  attribute,
} from "three/tsl";
let noise;
function grain() {
  if (noise) return noise;
  const arr = new Uint8Array(512 * 512 * 4);
  let seed = 573;
  for (let i = 0; i < arr.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    arr[i] = seed >>> 24;
  }
  noise = new T.DataTexture(arr, 512, 512);
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.generateMipmaps = true;
  noise.minFilter = T.LinearMipmapLinearFilter;
  noise.magFilter = T.LinearFilter;
  noise.needsUpdate = true;
  return noise;
}
// Per-triangle UV derivatives let the painted irises move across each
// character's own atlas without moving the brows and eyelids.
export function complexion(mesh, index, cx, eyeY, space, size, depth) {
  const geo = mesh.geometry,
    p = geo.attributes.position,
    tex = geo.attributes.uv;
  const data = new Float32Array(p.count * 4),
    score = new Float32Array(p.count);
  const ids = geo.index?.array;
  for (let i = 0; i < (ids?.length || p.count); i += 3) {
    const a = ids ? ids[i] : i,
      b = ids ? ids[i + 1] : i + 1,
      c = ids ? ids[i + 2] : i + 2;
    if (Math.abs(p.getY(a) - eyeY) > 0.048 || p.getZ(a) < depth) continue;
    const x1 = p.getX(b) - p.getX(a),
      x2 = p.getX(c) - p.getX(a),
      y1 = p.getY(b) - p.getY(a),
      y2 = p.getY(c) - p.getY(a);
    const D = x1 * y2 - y1 * x2;
    if (Math.abs(D) < 1e-9) continue;
    const u = tex.getX(a),
      v = tex.getY(a),
      u1 = tex.getX(b) - u,
      u2 = tex.getX(c) - u,
      v1 = tex.getY(b) - v,
      v2 = tex.getY(c) - v;
    const jac = [
      (u1 * y2 - u2 * y1) / D,
      (v1 * y2 - v2 * y1) / D,
      (x1 * u2 - x2 * u1) / D,
      (x1 * v2 - x2 * v1) / D,
    ];
    if (jac.some((n) => Math.abs(n) > 3)) continue;
    for (const j of [a, b, c])
      if (Math.abs(D) > score[j]) {
        data.set(jac, 4 * j);
        score[j] = Math.abs(D);
      }
  }
  geo.setAttribute("eyeAtlas", new T.BufferAttribute(data, 4));
  const old = mesh.material,
    mat = new T.MeshStandardNodeMaterial();
  mat.userData.skin = true;
  mat.vertexColors = true;
  mat.side = old.side;
  const offset = uniform(new T.Vector2()),
    J = attribute("eyeAtlas", "vec4");
  const landmark = uniform(new T.Vector4(cx, eyeY, depth, space)),
    extent = uniform(new T.Vector2(0.015 * size, 0.0076 * size));
  const x = pos.x.sub(landmark.x),
    y = pos.y.sub(landmark.y),
    front = pos.z.sub(landmark.z).smoothstep(0.016, 0.064);
  const eye = vec2(x.abs().sub(landmark.w).div(extent.x), y.div(extent.y));
  const iris = eye.length().smoothstep(0.38, 1.14).oneMinus().mul(front);
  const shift = J.xy.mul(offset.x).add(J.zw.mul(offset.y)).mul(iris);
  const base = texture(old.map, uv().sub(shift)).rgb.mul(uniform(old.color));
  const face = vec2(x.div(0.084), y.add(0.028).div(0.109))
    .length()
    .smoothstep(0.66, 1.06)
    .oneMinus()
    .mul(front);
  const skin = face.mul(base.r.sub(base.b).smoothstep(0.012, 0.1));
  const fine = texture(grain(), pos.xy.mul(2.17).add(pos.z.mul(0.42))).rgb.sub(
    0.5,
  );
  const blush = texture(grain(), pos.xy.mul(0.076)).r.sub(0.5);
  const tint = vec3(1.055, 1.009, 0.995)
    .add(blush.mul(vec3(0.083, 0.042, 0.028)))
    .add(fine.x.mul(0.097));
  mat.colorNode = base.mul(mix(vec3(1), tint, skin));
  const rough = old.roughnessMap ? texture(old.roughnessMap).g : float(0.72);
  mat.roughnessNode = mix(
    mix(rough, float(.52).sub(blush.mul(.13)).add(fine.z.mul(.21)), skin),
    float(0.21),
    iris,
  );
  if (old.normalMap)
    mat.normalNode = normalMap(
      texture(old.normalMap).rgb.add(fine.mul(vec3(0.17, 0.17, 0)).mul(skin)),
    );
  const highlight = eye
    .sub(offset.div(extent))
    .sub(vec2(-0.15, 0.25))
    .length()
    .smoothstep(0.025, 0.135)
    .oneMinus();
  mat.emissiveNode = vec3(0.57, 0.49, 0.36)
    .mul(highlight)
    .mul(iris)
    .add(base.mul(skin).mul(vec3(0.033, 0.016, 0.009)));
  mesh.material = mat;
  return (time, state) => {
    const t = time + index * 3.7,
      k = Math.floor(t / 1.51),
      u = T.MathUtils.smoothstep(t % 1.51, 0.02, 0.108);
    const aim = (rate, phase) =>
      T.MathUtils.lerp(
        Math.sin((k - 1) * rate + phase),
        Math.sin(k * rate + phase),
        u,
      );
    const amt = (1 - state.blink) * size;
    offset.value.set(
      (0.00225 * aim(2.31, index) + 0.00033 * Math.sin(15 * t)) * amt,
      (0.0011 * aim(3.76, 1) - 0.0029 * state.glance) * amt,
    );
  };
}
