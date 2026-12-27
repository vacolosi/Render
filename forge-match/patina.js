import * as T from "three/webgpu";
import {
  texture,
  positionWorld,
  normalWorldGeometry,
  materialColor,
  materialRoughness,
  vec2,
  vec3,
  normalView,
  positionViewDirection,
} from "three/tsl";

// Metre-scale marks independent of the scan UVs and segment boundaries.
// Red holds wiped edges and scratches, green contains deposits, blue oxide.
let atlas;
function wear() {
  if (atlas) return atlas;
  let seed = 314;
  const r = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d");
  g.fillStyle = "#000";
  g.fillRect(0, 0, 1024, 1024);
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 2300; i++) {
    const x = r() * 1024,
      y = r() * 1024,
      a = 2 + r() ** 4 * 90;
    const grad = g.createRadialGradient(x, y, 0, x, y, a);
    grad.addColorStop(0, "#00003c");
    grad.addColorStop(1, "#00000000");
    g.fillStyle = grad;
    g.fillRect(x - a, y - a, a * 2, a * 2);
  }
  for (let i = 0; i < 1600; i++) {
    const x = r() * 1024,
      y = r() * 1024;
    g.strokeStyle = "#cc00008a";
    g.lineWidth = 0.33 + 0.95 * r();
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 80 * r() ** 4, y + 9 * r() - 4);
    g.stroke();
  }
  for (let i = 0; i < 42; i++) {
    const x = 30 + r() * 964,
      y = 30 + r() * 964,
      a = r() * 6.28;
    g.strokeStyle = "#00ec0099";
    for (let j = 0; j < 9; j++) {
      g.beginPath();
      g.lineWidth = r() * 1.7;
      g.arc(x, y, 17 + r() * 3, a + j * 0.24, a + j * 0.24 + r() * 2.1);
      g.stroke();
    }
    for (let j = 0; j < 12; j++) {
      g.beginPath();
      g.strokeStyle = "#57000055";
      g.lineWidth = 0.75;
      g.ellipse(x + 21, y + 15, 2 + j * 0.88, 5 + j * 1.32, a, 0.25, 4.1);
      g.stroke();
    }
  }
  atlas = new T.CanvasTexture(c);
  atlas.wrapS = atlas.wrapT = T.RepeatWrapping;
  atlas.anisotropy = 4;
  return atlas;
}
export function patina(mat, kind) {
  const p = positionWorld,
    n = normalWorldGeometry.abs();
  const coord = vec2(p.x.add(p.z.mul(n.x)), p.z.mul(n.y).add(p.y));
  const marks = texture(wear(), coord.mul(0.46));
  const stain = texture(wear(), coord.mul(0.163).add(0.37))
    .b.mul(0.66)
    .add(marks.b.mul(0.34));
  const stone = kind === 0 || kind === 1;
  const deposit = kind === 4 || kind === 5 ? marks.g.mul(n.y) : 0;
  const scratch = marks.r.mul(stone ? 0 : 0.31);
  const dirt = stain.mul(kind === "brass" ? 0.58 : 0.32).add(deposit);
  mat.colorNode = materialColor.rgb
    .mul(vec3(1).sub(vec3(0.34, 0.4, 0.45).mul(dirt)))
    .add(scratch.mul(0.12));
  mat.roughnessNode = materialRoughness
    .add(dirt.mul(0.38))
    .sub(scratch.mul(0.48))
    .clamp(0.11, 1);
}
export function glazingOpacity() {
  const fresnel = normalView.dot(positionViewDirection).abs().oneMinus().pow(5);
  const residue = texture(wear(), positionWorld.zy.mul(0.47));
  return fresnel
    .mul(0.52)
    .add(0.16)
    .add(residue.b.mul(0.14))
    .add(residue.r.mul(0.11));
}

// Preserve textile and eyebrow detail in the same atlas as the face.
export function portrait(mat) {
  const base = materialColor.rgb;
  const skin = base.r
    .sub(base.b)
    .smoothstep(0.025, 0.14)
    .mul(base.g.smoothstep(0.035, 0.19));
  const rim = normalView.dot(positionViewDirection).abs().oneMinus().pow(3);
  mat.colorNode = base.mul(vec3(1).add(vec3(0.085, 0.025, 0.012).mul(skin)));
  mat.roughnessNode = materialRoughness.mul(skin.mul(-0.17).add(1));
  mat.emissiveNode = base
    .mul(vec3(0.083, 0.037, 0.024))
    .mul(skin)
    .mul(rim.add(0.3));
}
