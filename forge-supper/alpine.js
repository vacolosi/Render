import * as T from "three/webgpu";
import {
  uniform,
  positionLocal,
  uv,
  vec2,
  vec3,
  vec4,
  reflector,
  screenUV,
  texture,
  sin,
  cos,
  fract,
  floor,
  dot,
  length,
  smoothstep,
  exp,
  mix,
  float,
  attribute,
} from "three/tsl";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export const alpine = {
  lodge: "Cedar pavilion",
  mountains: "Mountain valley",
  grove: "Cedar grove",
  spring: "Hot spring",
  garden: "Moss garden",
  beacon: "Stone lantern",
  momiji: "Autumn maple",
};
export const climate = {
  rain: 0,
  wind: 0,
  steam: 0,
  wet: 0,
  cloud: 0,
  speed: 1,
};
export const skies = {
  storm: ["#93aebb", "#d0e6ff", 1.1, 32, 0.32, 0.022, 1, 0.8, 1, 1, 0.78],
  dawn: ["#ffdfb4", "#ffbf76", 3.7, 13, 0.4, 0.014, 0, 0.28, 0.75, 0.6, 0.6],
  clear: ["#a8cce4", "#fff1cc", 4.4, 52, 0.55, 0.006, 0, 0.43, 0.4, 0.03, 0.13],
  dusk: [
    "#3d577a",
    "#7c96e7",
    0.46,
    19,
    0.18,
    0.018,
    0.42,
    0.36,
    0.85,
    0.93,
    0.56,
  ],
};
export function season(d, name) {
  const [sky, sun, power, height, fill, fog, rain, wind, steam, wet, cloud] =
    skies[name];
  Object.assign(d.env, { sky, sun, power, height, fill, fog });
  Object.assign(d.climate, { rain, wind, steam, wet, cloud });
}
export function retreat(d, add, key) {
  d.duration = 16;
  d.ease = true;
  Object.assign(d.film, {
    blur: 0.25,
    contact: 0.86,
    bounce: 0.29,
    glow: 0.17,
    vignette: 0.38,
    warmth: -0.12,
  });
  d.climate = { ...climate };
  season(d, "storm");
  Object.assign(d.env, { azimuth: -56, exposure: 1.09, span: 31 });
  for (const k of ["mountains", "grove", "garden", "lodge"]) add(k);
  add("spring", [-1.76, 0, 4.48]);
  add("momiji", [-6.25, -0.24, 3.9], [1.05, 1.05, 1.05], 30);
  add("momiji", [6.42, -0.28, -0.73], [0.76, 0.76, 0.76], -75);
  for (const [x, y, z] of [
    [1.16, 0.21, 7.02],
    [3.56, 0.18, 4.18],
    [-4.92, 0.12, 2.32],
    [-5.3, 0.12, 6.83],
    [3.82, 0.46, 1.1],
  ]) {
    add("beacon", [x, y, z]);
  }
  for (const [x, y, z, p, r] of [
    [-2.35, 2.46, -2.3, 43, 5.8],
    [3.12, 2.54, -3.6, 32, 5.65],
    [-3.95, 1, -4.37, 12, 3.3],
    [1.16, 0.78, 7.02, 3, 1.96],
    [3.56, 0.78, 4.18, 4, 2.2],
    [-4.92, 0.72, 2.32, 2, 2.4],
  ]) {
    const lamp = add(
      p > 40 ? "spot" : "lamp",
      [x, p > 40 ? 2.18 : y, z],
      undefined,
      0,
      null,
      "Amber light",
    );
    lamp.light = {
      color: "#ffb566",
      power: p > 40 ? 19 : p,
      range: r,
      shadow: p > 40,
      angle: 66,
    };
    if (p > 40) {
      const fill = add(
        "lamp",
        [x, 2.52, z],
        undefined,
        0,
        null,
        "Paper lantern",
      );
      fill.light = { color: "#ffc373", power: 17, range: 5.7 };
    }
  }
  add(
    "mid_century_lounge_chair",
    [-3.78, 0.48, -1.69],
    [1.14, 1.14, 1.14],
    118,
  );
  add(
    "mid_century_lounge_chair",
    [-0.55, 0.48, -2.39],
    [1.14, 1.14, 1.14],
    -64,
  );
  add("antique_ceramic_vase_01", [-2.66, 0.83, -2.24], [0.7, 0.7, 0.7], 16);
  add("potted_plant_01", [-4.68, 0.46, -3.7], [1.66, 1.66, 1.66]);
  add("potted_plant_02", [4.54, 0.46, -0.84], [1.38, 1.38, 1.38]);
  d.path = [
    key([7.35, 2.32, 13.5], [0.05, 1.87, -0.24], 40),
    key([2.8, 1.48, 11.2], [-0.55, 1.85, -0.55], 42),
    key([-0.42, 1.29, 8.45], [-0.38, 1.76, -1.4], 48),
    key([0.87, 1.45, 5.52], [0.18, 1.64, -1.52], 52),
    key([2.05, 1.92, 2.83], [0.32, 1.55, -2.32], 58),
    key([1.9, 1.8, 0.85], [-0.94, 1.32, -2.1], 56),
    key([1.1, 1.75, -0.67], [-2.57, 1.35, -2.52], 57),
  ];
  const numbered = {};
  for (const n of d.nodes)
    if (
      ["beacon", "momiji", "lamp", "mid_century_lounge_chair"].includes(
        n.kind,
      ) &&
      n.name !== "Paper lantern"
    ) {
      numbered[n.kind] = (numbered[n.kind] || 0) + 1;
      n.name += " " + String(numbered[n.kind]).padStart(2, "0");
    }
  d.view = key([4.66, 1.69, 11.8], [-0.16, 1.93, -0.32], 42);
}
const PI = Math.PI,
  V = (x, y, z) => new T.Vector3(x, y, z),
  C = (c) => new T.Color(c);
function random(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
const clock = uniform(0),
  wind = uniform(0),
  rain = uniform(0),
  wet = uniform(0);
function canvasMap(w, h, paint) {
  const a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  paint(a.getContext("2d"), w, h);
  const t = new T.CanvasTexture(a);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
let texPromise;
async function textures(pack) {
  if (!texPromise)
    texPromise = (async () => {
      const sources = await Promise.all([
        pack("cedar"),
        pack("wood"),
        pack("stone"),
      ]);
      const loader = new T.TextureLoader();
      const arr = await Promise.all(
        [
          ...sources[0],
          ...sources[1].slice(0, 2),
          ...sources[2].slice(0, 2),
        ].map(async (s, i) => {
          const t = await loader.loadAsync(s);
          t.wrapS = t.wrapT = T.RepeatWrapping;
          t.anisotropy = 6;
          if (!(i % 2)) t.colorSpace = T.SRGBColorSpace;
          return t;
        }),
      );
      return (i, color, roughness = 0.82, bump = 1) =>
        new T.MeshStandardMaterial({
          color,
          map: arr[i * 2],
          normalMap: arr[i * 2 + 1],
          normalScale: new T.Vector2(bump, bump),
          roughness,
        });
    })();
  return texPromise;
}
const std = (color, r = 0.7, m = 0) =>
  new T.MeshStandardMaterial({ color, roughness: r, metalness: m });
const glow = (color, v = 1) =>
  new T.MeshBasicMaterial({ color: C(color).multiplyScalar(v) });
function mesh(g, geo, mat, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, mat);
  o.position.set(x, y, z);
  g.add(o);
  return o;
}
function geometry(g, seed) {
  const bins = new Map(),
    rand = random(seed),
    matrix = new T.Matrix4(),
    q = new T.Quaternion();
  function emit(geo, m, x, y, z, rot) {
    const uv = geo.attributes.uv;
    if (m.map && uv) {
      const a = rand(),
        b = rand();
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, uv.getX(i) + a, uv.getY(i) + b);
    }
    if (rot) geo.applyQuaternion(rot);
    geo.translate(x, y, z);
    if (!bins.has(m)) bins.set(m, []);
    bins.get(m).push(geo.index ? geo.toNonIndexed() : geo);
  }
  function box(m, x, y, z, w, h, d, bevel = 0, yaw = 0) {
    const geo = bevel
      ? new RoundedBoxGeometry(
          w,
          h,
          d,
          1,
          Math.min(bevel, w * 0.24, h * 0.24, d * 0.24),
        )
      : new T.BoxGeometry(w, h, d);
    if (m.map) {
      const { uv, normal: n, position: p } = geo.attributes;
      for (let i = 0; i < p.count; i++) {
        const a = Math.abs(n.getX(i)) > 0.7 ? p.getZ(i) : p.getX(i),
          b = Math.abs(n.getY(i)) > 0.7 ? p.getZ(i) : p.getY(i);
        uv.setXY(i, (h > w ? b : a) * 0.39, (h > w ? a : b) * 0.72);
      }
    }
    if (yaw) geo.rotateY(yaw);
    emit(geo, m, x, y, z);
  }
  function rod(m, a, b, r, top = r, sides = 8) {
    const delta = b.clone().sub(a),
      p = a.clone().lerp(b, 0.5);
    emit(
      new T.CylinderGeometry(top, r, delta.length(), sides),
      m,
      p.x,
      p.y,
      p.z,
      q.setFromUnitVectors(V(0, 1, 0), delta.normalize()),
    );
  }
  function finish() {
    for (const [m, geos] of bins) {
      mesh(g, mergeGeometries(geos), m);
      for (const geo of geos) geo.dispose();
    }
  }
  return { box, rod, emit, finish, rand };
}
function paper() {
  const r = random(246);
  return canvasMap(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#f5c283";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 15000; i++) {
      ctx.fillStyle = r() < 0.5 ? "#ffefd816" : "#71553715";
      ctx.fillRect(r() * w, r() * h, 1, 1 + r() * 3);
    }
    const grad = ctx.createRadialGradient(115, 120, 2, 128, 128, 188);
    grad.addColorStop(0, "#ffe5b3df");
    grad.addColorStop(0.68, "#b3551311");
    grad.addColorStop(1, "#441d06a0");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
}
function pavilion(g, tex) {
  stillLife(g, tex);
  const { box, rod, emit, finish, rand } = geometry(g, 827);
  const cedar = tex(3, 0xac7654, 0.53, 0.26),
    pale = tex(3, 0xe4bb86, 0.48, 0.25),
    oak = tex(3, 0x704333, 0.44, 0.2),
    beam = tex(3, 0x432f28, 0.56, 0.34),
    slate = tex(4, 0x363b3d, 0.34, 0.4),
    metal = std(0x1b2226, 0.38, 0.5),
    linen = tex(4, 0xdec6a2, 0.93, 0.16);
  const screens = [1, 1.75, 2.65, 0.68].map(
    (f) =>
      new T.MeshBasicMaterial({
        map: paper(),
        color: C(0xffce98).multiplyScalar(f),
      }),
  );
  const strip = glow(0xffb85c, 5),
    black = std(0x211c1c),
    brass = std(0xbc8549, 0.4, 0.68);
  const glass = rainyGlass();
  box(slate, 0, 0.02, -2.2, 11.63, 0.58, 7.13, 0.025);
  box(beam, 0, 0.328, -2.16, 11.83, 0.14, 7.46, 0.018);
  for (let i = 0; i < 32; i++)
    box(
      i < 8 ? cedar : pale,
      0,
      0.423,
      1.47 - i * 0.234,
      11.77,
      0.057,
      0.229,
      0.005,
    );
  box(strip, 0, 0.27, 1.52, 11.42, 0.014, 0.016);
  for (let j = 0; j < 3; j++)
    box(
      slate,
      2.1,
      0.11 + j * 0.107,
      2.44 - j * 0.32,
      2.25,
      0.17,
      0.345,
      0.018,
    );
  for (const x of [-5.44, -3.84, -1.62, 0.72, 3.34, 5.44]) {
    for (const z of [-5.26, 0])
      box(beam, x, 1.993, z, 0.14, 3.12, 0.158, 0.006);
  }
  for (const x of [-5.44, 5.44])
    for (const z of [-1.56, -3.44]) box(beam, x, 1.97, z, 0.15, 3, 0.15, 0.006);
  for (const z of [0, -5.29])
    for (const y of [0.5, 3.12, 3.49])
      box(beam, 0, y, z, 11.11, 0.1, 0.17, 0.004);
  function screen(x, z, width, f, front = false) {
    box(screens[f], x, 1.79, z, width, 2.57, 0.025);
    if (!front) return;
    for (let i = 0; i <= 6; i++)
      box(
        oak,
        x + width * (i / 6 - 0.5),
        1.79,
        z + 0.028,
        i === 0 || i === 6 ? 0.045 : 0.014,
        2.63,
        0.024,
      );
    for (let i = 0; i <= 8; i++)
      box(oak, x, 0.52 + i * 0.318, z + 0.034, width, 0.018, 0.02);
  }
  for (let i = 0; i < 8; i++)
    screen(-4.76 + 1.36 * i, -5.28, 1.36, [0, 1, 2, 1, 3, 0, 1, 0][i], true);
  for (const x of [-4.65, 4.42]) {
    screen(x, 0.025, 1.58, x < 0 ? 0 : 1, true);
    for (let i = 0; i < 14; i++)
      box(beam, x - 0.76 + i * 0.117, 1.79, 0.123, 0.046, 2.64, 0.078);
  }
  for (const x of [-2.67, -0.47]) {
    box(glass, x, 1.81, 0.03, 2.13, 2.52, 0.015);
    for (const y of [0.61, 3.03]) box(metal, x, y, 0.04, 2.16, 0.034, 0.037);
    box(beam, x, 1.81, 0.04, 0.043, 2.47, 0.048);
  }
  for (const s of [-1, 1]) {
    box(glass, s * 5.43, 1.84, -2.6, 0.024, 2.62, 5.23);
    for (let i = 0; i < 19; i++)
      box(cedar, s * 5.46, 1.84, -5.1 + i * 0.11, 0.087, 2.64, 0.055);
    for (const y of [0.54, 3.11, 3.47])
      box(beam, s * 5.43, y, -2.64, 0.16, 0.12, 5.44);
  }
  for (let i = 0; i < 54; i++)
    box(cedar, 0, 3.48, 1.76 - i * 0.154, 13.38, 0.09, 0.148);
  for (let i = 0; i < 21; i++)
    box(beam, -6.5 + i * 0.65, 3.384, -2.29, 0.095, 0.145, 8.22);
  for (const x of [-5.44, -3.84, -1.62, 0.72, 3.34, 5.44])
    box(beam, x, 3.29, -2.31, 0.155, 0.18, 8.34);
  for (const z of [-0.15, -4.95]) box(strip, 0, 3.26, z, 10.74, 0.024, 0.027);
  // Sloped zinc roof, raised seams, deep fascia and rain gutters.
  for (const s of [-1, 1]) {
    const tilt = -s * 0.225,
      z = -2.36 + s * 2.24;
    const slab = (m, x, y, w, h) =>
      emit(new T.BoxGeometry(w, h, 4.67).rotateX(-tilt), m, x, y, z);
    slab(metal, 0, 4.065, 13.94, 0.23);
    for (let i = 0; i < 39; i++)
      slab(slate, -6.82 + i * 0.36, 4.202, 0.028, 0.052);
    box(metal, 0, 3.514, -2.36 + s * 4.48, 14.07, 0.24, 0.16, 0.014);
    box(cedar, 0, 3.381, -2.36 + s * 4.46, 13.99, 0.046, 0.11);
  }
  box(metal, 0, 4.72, -2.36, 14.1, 0.176, 0.19, 0.029);
  for (const x of [-6.8, 6.8]) {
    for (let i = 0; i < 47; i++) {
      const y = 3.44 - i * 0.069;
      emit(
        new T.TorusGeometry(0.049, 0.007, 5, 12).rotateY(((i % 2) * PI) / 2),
        brass,
        x,
        y,
        2.1,
      );
    }
  }
  // Tatami, joinery, tokonoma and low living room.
  for (let i = 0; i < 5; i++) {
    box(linen, -4.28 + i * 0.95, 0.466, -2.53, 0.937, 0.026, 3.23, 0.003);
    box(beam, -4.75 + i * 0.95, 0.48, -2.53, 0.025, 0.005, 3.2);
  }
  box(oak, -2.23, 0.786, -2.35, 1.91, 0.085, 1.08, 0.025);
  for (const x of [-2.95, -1.54]) box(black, x, 0.625, -2.35, 0.12, 0.3, 0.94);
  box(beam, 2.25, 0.77, -4.62, 5.34, 0.62, 1.05, 0.015);
  for (let i = 0; i < 42; i++)
    box(cedar, -0.29 + i * 0.124, 0.78, -4.07, 0.075, 0.53, 0.047);
  box(pale, 2.25, 1.115, -4.63, 5.45, 0.092, 1.16, 0.012);
  box(linen, 2.18, 2.12, -4.95, 2.78, 1.88, 0.074);
  emit(new T.CircleGeometry(0.542, 60), std(0xad4028), 2.18, 2.18, -4.9);
  for (let j = 0; j < 7; j++)
    box(beam, 2.18, 1.62 + j * 0.046, -4.888, 2.78, 0.02, 0.007);
  for (const [x, y, z, r] of [
    [-2.35, 2.5, -2.3, 0.43],
    [3.08, 2.55, -3.58, 0.35],
    [-4.46, 1.21, -4.57, 0.26],
  ]) {
    rod(black, V(x, 3.5, z), V(x, y, z), 0.008);
    emit(
      new T.SphereGeometry(r, 38, 22).scale(1, 1.06, 1),
      screens[2],
      x,
      y,
      z,
    );
    for (let j = -10; j <= 10; j++)
      emit(
        new T.TorusGeometry(
          Math.sqrt(1 - (j / 11) ** 2) * r,
          0.004,
          4,
          42,
        ).rotateX(PI / 2),
        cedar,
        x,
        y + j * r * 0.096,
        z,
      );
    for (const s of [-1, 1])
      rod(beam, V(x, y + s * r, z), V(x, y + s * r * 1.08, z), r * 0.22);
  }
  for (let i = 0; i < 3; i++) {
    const x = -2.06 + 0.26 * i,
      z = -2.18 - 0.23 * i;
    rod(black, V(x, 0.83, z), V(x, 0.842, z), 0.107, 0.11, 28);
    rod(linen, V(x, 0.844, z), V(x, 0.938, z), 0.047, 0.06, 32);
    rod(oak, V(x, 0.938, z), V(x, 0.94, z), 0.052, 0.052, 32);
  }
  finish();
}
function lantern(g, tex) {
  const { box, finish } = geometry(g, 3),
    m = tex(4, 0x494443),
    b = std(0x171818),
    l = glow(0xffac55, 2.4);
  box(m, 0, 0.06, 0, 0.52, 0.12, 0.52, 0.027);
  box(m, 0, 0.255, 0, 0.22, 0.3, 0.22, 0.02);
  box(m, 0, 0.425, 0, 0.45, 0.077, 0.45, 0.009);
  box(l, 0, 0.599, 0, 0.295, 0.31, 0.295);
  for (const x of [-0.16, 0.16])
    for (const z of [-0.16, 0.16]) box(b, x, 0.601, z, 0.033, 0.32, 0.033);
  box(m, 0, 0.794, 0, 0.55, 0.084, 0.55, 0.02);
  box(m, 0, 0.86, 0, 0.37, 0.058, 0.37, 0.013);
  finish();
}
const { sin: S, cos: K, abs: A, max: M, min: N } = Math;
function noise(x, z) {
  const p = Math.floor(x),
    q = Math.floor(z),
    f = (a) => a * a * (3 - 2 * a),
    u = f(x - p),
    v = f(z - q);
  function h(i, j) {
    const a = S(i * 127.1 + j * 311.7) * 43758.545;
    return a - Math.floor(a);
  }
  return (
    (1 - v) * ((1 - u) * h(p, q) + u * h(p + 1, q)) +
    v * ((1 - u) * h(p, q + 1) + u * h(p + 1, q + 1))
  );
}
function height(x, z, cfg) {
  const d = Math.hypot(x, z),
    f = N(1, M(0, (d - 10) / 28));
  const seed = (cfg.seed - 77) * 0.009;
  let h = 1.5;
  for (let k = 0; k < 6; k++)
    h +=
      (noise(x * 0.023 * 2 ** k + 14 + seed, z * 0.023 * 2 ** k + 34) - 0.38) *
      32 *
      0.52 ** k;
  return (
    -0.26 +
    f * (h + M(0, d - 20) * 0.21) * cfg.relief +
    M(0, N(1, (d - 7) / 5)) * (noise(x * 0.34, z * 0.34) - 0.5) * 1.6
  );
}
function valley(g, tex, cfg) {
  const terrain = new T.PlaneGeometry(230, 230, 280, 280).rotateX(-PI / 2),
    { position: p, uv } = terrain.attributes;
  const colors = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    p.setY(i, height(x, z, cfg));
    uv.setXY(i, x * 0.17, z * 0.17);
    colors.push(
      ...C(0x54614f)
        .lerp(C(0x91a29b), noise(x * 0.085, z * 0.085))
        .toArray(),
    );
  }
  terrain.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  terrain.computeVertexNormals();
  const m = tex(1, 0xb0baa8);
  m.vertexColors = true;
  mesh(g, terrain, m);
}
function inst(g, geo, m, poses, cast = false) {
  const o = new T.InstancedMesh(geo, m, poses.length);
  const dummy = new T.Object3D();
  poses.forEach(([x, y, z, w, h, d, rx, ry, rz, tint], i) => {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(rx || 0, ry || 0, rz || 0, "YXZ");
    dummy.updateMatrix();
    o.setMatrixAt(i, dummy.matrix);
    if (tint) o.setColorAt(i, C(tint));
  });
  o.casts = cast;
  g.add(o);
  return o;
}
function pineTip(seed, whole = false) {
  const rnd = random(seed);
  return canvasMap(whole ? 320 : 512, whole ? 768 : 256, (c, w, h) => {
    function line(x, y, u, v, weight, col) {
      c.strokeStyle = col;
      c.lineWidth = weight;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(u, v);
      c.stroke();
    }
    function branch(x, y, len, dir, level) {
      const dx = K(dir) * len,
        dy = S(dir) * len;
      line(x, y, x + dx, y + dy, M(0.8, len * 0.013), "#555848");
      const count = level ? 17 : 36;
      const col = ["#82957c", "#a4b39b", "#697a69", "#b3c5ad"][
        Math.floor(rnd() * 4)
      ];
      for (let i = 1; i <= count; i++) {
        const p = (i + rnd()) / (count + 1),
          l = len * (0.37 - 0.27 * p) * (0.44 + 0.74 * rnd()),
          side = i % 2 ? -1 : 1,
          angle = dir + side * (0.6 + rnd() * 0.72);
        const a = x + p * dx,
          b = y + p * dy;
        if (level) branch(a, b, l, angle, level - 1);
        else
          line(
            a,
            b,
            a + K(angle) * l,
            b + S(angle) * l,
            whole ? 1.4 : 2.15,
            col,
          );
      }
    }
    if (whole) {
      line(w * 0.5, h, w * 0.5, 0, 4, "#5e5146");
      for (let j = 0; j < 155; j++) {
        const y = rnd() * 0.92;
        branch(
          w * 0.5,
          h * y,
          5 + w * 0.48 * Math.pow(y, 0.68) * (0.42 + 0.63 * rnd()),
          (j % 2 ? PI : 0) + (j % 2 ? -1 : 1) * (0.17 + rnd() * 0.36),
          1,
        );
      }
    } else branch(4, 125, 485, -0.02, 2);
  });
}
function forest(g, tex, cfg) {
  const rnd = random(cfg.seed),
    trunks = [],
    boughs = [],
    back = [],
    bark = tex(0, 0x756653);
  function tree(x, z, h, r) {
    const y = height(x, z, cfg) - 0.5;
    trunks.push([x, y + h * 0.5, z, r, h, r, 0, rnd() * 6, 0]);
    for (let i = 0; i < 102; i++) {
      const a = i * 2.39996 + rnd() * 0.61,
        v = 0.15 + (0.85 * i) / 102,
        l = ((1.35 + rnd() * 1.32) * (0.12 + (1 - v) ** 0.59) * h) / 12;
      boughs.push([
        x + K(a) * l * 0.43,
        y + h * v,
        z - S(a) * l * 0.43,
        l,
        l * 0.63,
        1,
        1.06 + rnd() * 0.77,
        a,
        -0.39 + rnd() * 0.58,
        C(0x224236).lerp(C(0x698358), rnd() * 0.5 + v * 0.39),
      ]);
    }
  }
  for (let i = 0; i < 1350 * cfg.density; i++) {
    const a = rnd() * 2 * PI,
      r = 17 + rnd() ** 0.87 * 72,
      x = r * S(a),
      z = r * K(a),
      h = 5 + rnd() * 12;
    for (let j = 0; j < 2; j++)
      back.push([
        x,
        height(x, z, cfg) + h * 0.44,
        z,
        h * (0.34 + 0.22 * rnd()),
        h,
        1,
        0,
        a + j * 1.57,
        0,
        C(0x122b27).lerp(C(0x475f4d), rnd()),
      ]);
  }
  for (let i = 0; i < 64 * cfg.density; i++) {
    const a = i * 2.4,
      r = 11.5 + rnd() * 10,
      x = r * S(a),
      z = r * K(a);
    if (z > 0 && x > -7 && x < 10) continue;
    tree(x, z, 10 + rnd() * 11, 0.13 + rnd() * 0.25);
  }
  for (const [x, z] of [
    [-7.55, 6],
    [-8, 1],
    [8.2, 4],
    [7.3, 6.5],
    [-7.8, -4],
  ])
    tree(x, z, 13 + rnd() * 6, 0.235);
  inst(g, new T.CylinderGeometry(0.08, 1, 1, 9), bark, trunks, true);
  for (const [poses, map] of [
    [back, pineTip(31, true)],
    [boughs, pineTip(101)],
  ]) {
    const mat = new T.MeshBasicNodeMaterial({
      map,
      side: T.DoubleSide,
      alphaTest: 0.4,
    });
    mat.positionNode = positionLocal.add(
      vec3(
        wind
          .mul(sin(clock.mul(1.3).add(uv().x.mul(1.2))))
          .mul(0.034)
          .mul(uv().x),
        0,
        0,
      ),
    );
    inst(g, new T.PlaneGeometry(1, 1, 3, 1), mat, poses);
  }
}
function garden(g, tex, cfg) {
  const { box, finish, rand } = geometry(g, 821),
    stones = [],
    blades = [];
  const { mat: path, plane } = wetWalk(tex(4, 0x575c60, 0.24, 0.35)),
    rock = tex(2, 0x737f6a, 0.69, 0.82);
  plane.rotation.x = -PI / 2;
  plane.position.y = 0.159;
  g.add(plane);
  for (let j = 0; j < 14; j++) {
    const z = 2.99 + j * 0.873,
      x = 2.07 + 0.029 * j * j;
    box(
      path,
      x,
      0.038,
      z,
      1.93 + rand() * 0.17,
      0.235,
      0.849,
      0.036,
      0.04 * rand() - 0.015,
    );
  }
  for (let i = 0; i < 1300; i++) {
    const x = (rand() - 0.5) * 27,
      z = -9 + rand() * 25;
    if (
      (z < 1.55 && z > -6 && A(x) < 6) ||
      (z > 1.25 && z < 7.56 && x > -4.94 && x < 1) ||
      (z > 2.4 && A(x - 2.05 - 0.039 * (z - 3) ** 2) < 1.18)
    )
      continue;
    const r = 0.08 + rand() ** 4 * 0.7,
      y = height(x, z, cfg);
    stones.push([
      x,
      y,
      z,
      r,
      r * (0.45 + 0.52 * rand()),
      r * 0.82,
      rand() * 0.52,
      rand() * 6,
      rand() * 0.4,
      C(0x797c67).lerp(C(0xf1ede6), rand()),
    ]);
    for (let j = 0; j < 11; j++) {
      const a = rand() * 6.28,
        h = 0.18 + rand() * 0.43;
      blades.push([
        x + 0.43 + rand() * 0.18,
        y + 0.17 + rand() * 0.09,
        z + 0.22 * rand(),
        0.026 + rand() * 0.062,
        h,
        0.02,
        0.3 + rand(),
        a,
        rand() - 0.5,
        C(0x304329).lerp(C(0x859543), rand()),
      ]);
    }
  }
  const geo = new T.DodecahedronGeometry(1, 1),
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    p.setXYZ(
      i,
      x * (0.82 + 0.36 * noise(y * 3, z * 3)),
      y * (0.84 + 0.19 * noise(x * 4, z * 4)),
      z,
    );
  }
  geo.computeVertexNormals();
  inst(g, geo, rock, stones, true);
  const blade = new T.PlaneGeometry(1, 1, 1, 4),
    b = blade.attributes.position;
  for (let i = 0; i < b.count; i++) {
    const t = b.getY(i) + 0.5;
    b.setXYZ(i, b.getX(i) * (1 - t ** 2), t, t * t * 14);
  }
  const m = new T.MeshStandardNodeMaterial({
    side: T.DoubleSide,
    roughness: 0.62,
  });
  m.positionNode = positionLocal.add(
    vec3(sin(clock.mul(1.9)).mul(wind).mul(uv().y).mul(0.35), 0, 0),
  );
  inst(g, blade, m, blades);
  finish();
}
function maple(g, tex, cfg) {
  const { rod, finish, rand } = geometry(g, 318 + cfg.seed),
    poses = [],
    bark = tex(0, 0x4f4034);
  function split(a, b, r, level) {
    rod(bark, a, b, r, r * 0.67, 7);
    const axis = b.clone().sub(a);
    if (level) {
      for (let i = 0; i < 3; i++) {
        const angle = rand() * PI * 2,
          dir = axis
            .clone()
            .normalize()
            .multiplyScalar(0.57)
            .add(V(K(angle) * 0.94, rand() * 0.8 - 0.25, S(angle) * 0.94))
            .normalize();
        const p = a.clone().lerp(b, 0.58 + 0.42 * rand());
        split(
          p,
          p
            .clone()
            .addScaledVector(dir, axis.length() * (0.64 + rand() * 0.23)),
          r * 0.61,
          level - 1,
        );
      }
    } else {
      const tint = C(0x8b1912)
        .lerp(C(0xe76218), rand())
        .lerp(C(0x5f7f38), 1 - cfg.autumn);
      for (let j = 0; j < 54; j++) {
        const p = a
            .clone()
            .lerp(b, rand())
            .add(
              V(
                rand() - 0.5,
                rand() * 0.48 - 0.24,
                rand() - 0.5,
              ).multiplyScalar(0.78),
            ),
          r = 0.082 + rand() * 0.134;
        poses.push([
          ...p.toArray(),
          r,
          r,
          1,
          0.45 + rand() * 1.35,
          rand() * PI * 2,
          rand() - 0.5,
          tint.clone().multiplyScalar(0.65 + rand()),
        ]);
      }
    }
  }
  split(V(0, 0, 0), V(0.32, 2.57, 0.07), 0.165, 5);
  const leaf = new T.Shape();
  for (let j = 0; j <= 14; j++) {
    const a = (j * PI) / 7 - PI / 2,
      r = j % 2 ? 0.168 : 0.48;
    leaf.lineTo(K(a) * r, S(a) * r);
  }
  const mat = new T.MeshStandardNodeMaterial({
    side: T.DoubleSide,
    roughness: 0.65,
    emissive: 0x441303,
  });
  mat.positionNode = positionLocal.add(
    vec3(
      sin(clock.mul(1.5)).mul(wind).mul(0.23),
      cos(clock.mul(2)).mul(0.14).mul(wind),
      0,
    ),
  );
  inst(g, new T.ShapeGeometry(leaf), mat, poses, true);
  finish();
}

let hazeTex;
function vapor(g, count, seed, hot) {
  if (!hazeTex)
    hazeTex = canvasMap(192, 192, (c, w, h) => {
      const data = c.createImageData(w, h);
      for (let j = 0; j < w * h; j++) {
        const x = (j % w) / w,
          y = Math.floor(j / w) / h;
        let f = 0;
        for (let i = 0; i < 5; i++)
          f += noise(x * 3 * 2 ** i, y * 3 * 2 ** i) * 0.56 ** i;
        data.data.set(
          [
            255,
            255,
            255,
            Math.min(
              255,
              255 *
                M(0, f - 0.43) *
                M(0, 1 - 4 * ((x - 0.5) ** 2 + (y - 0.5) ** 2)) ** 2,
            ),
          ],
          j * 4,
        );
      }
      c.putImageData(data, 0, 0);
    });
  const rnd = random(seed);
  for (let i = 0; i < count; i++) {
    const a = i * 2.4,
      r = 22 + rnd() * 25,
      phase = rnd(),
      width = hot ? 1.8 + rnd() * 2.3 : 22 + rnd() * 22;
    const x = hot ? (rnd() - 0.5) * 5 : K(a) * r,
      y = hot ? 0.16 : 3 + rnd() * 11,
      z = hot ? (rnd() - 0.5) * 4.2 : S(a) * r;
    const o = new T.Sprite(
      new T.SpriteMaterial({
        map: hazeTex,
        color: hot ? 0xcad8db : 0xb9cfd7,
        transparent: true,
        depthWrite: false,
        rotation: rnd() * 0.41 - 0.2,
      }),
    );
    o.raycast = () => {};
    o.renderOrder = 2;
    g.add(o);
    o.animate = (t, c) => {
      const p = (phase + t * (hot ? 0.1 : 0.013)) % 1;
      o.position.set(
        x + (p - 0.5) * c.wind * (hot ? 1.74 : 16),
        y + p * (hot ? 1.24 : 3),
        z + 0.33 * S(t * 0.23 + a),
      );
      o.scale.set(width * (0.79 + p * 0.53), width * (hot ? 0.42 : 0.25), 1);
      o.material.opacity =
        (hot ? c.steam * 0.093 : c.cloud * 0.57) * S(p * PI) ** 2;
      o.visible = o.material.opacity > 0.002;
    };
  }
}
function pool(g, tex) {
  const { box, finish, rand } = geometry(g, 234),
    m = tex(4, 0x565e62, 0.25, 0.46),
    lip = tex(3, 0x8e623b, 0.25, 0.3);
  m.wetSurface = lip.wetSurface = true;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++)
      box(
        m,
        0 + (0.5 + i - 4) * 0.725,
        0.072,
        s * 2.58,
        0.717,
        0.39,
        0.33,
        0.019,
      );
    for (let i = 0; i < 7; i++)
      box(m, s * 2.74, 0.072, (i - 3) * 0.68, 0.32, 0.39, 0.675, 0.019);
    box(lip, s * 2.56, 0.158, 0, 0.055, 0.124, 4.95);
  }
  box(m, 0, -0.54, 0, 5.3, 0.08, 5.28);
  const material = new T.MeshBasicNodeMaterial();
  const reflect = reflector({ resolutionScale: 0.72 });
  const st = uv().mul(27),
    id = floor(st),
    a = fract(sin(dot(id, vec2(27.16, 11.5))).mul(815.58));
  const p = fract(clock.mul(1.27).add(a)),
    local = fract(st).sub(0.5),
    rad = length(local);
  const ripple = sin(rad.mul(50).sub(p.mul(21)))
    .mul(exp(rad.mul(-5)))
    .mul(smoothstep(0, 0.09, p))
    .mul(float(1).sub(p))
    .mul(rain);
  const shift = vec2(
    sin(st.y.mul(6.5).add(clock.mul(1.57))).add(cos(st.x.mul(2).add(clock))),
    cos(st.x.mul(3.2).add(st.y.mul(8)).sub(clock.mul(2.7))),
  );
  reflect.uvNode = screenUV
    .flipX()
    .add(shift.mul(0.0018))
    .add(local.mul(ripple).mul(0.137));
  material.colorNode = reflect.rgb
    .mul(vec3(0.58, 0.72, 0.74))
    .add(vec3(0.011, 0.045, 0.047))
    .add(ripple.abs().mul(0.15));
  const o = mesh(g, new T.PlaneGeometry(5.39, 5.02), material, 0, 0.158, 0);
  o.rotation.x = -PI / 2;
  o.add(reflect.target);
  o.noShadow = true;
  material.addEventListener("dispose", () => reflect.dispose());
  vapor(g, 29, 381, true);
  finish();
}
function rainField() {
  const g = new T.Group(),
    geo = new T.BufferGeometry(),
    count = 9200,
    rnd = random(887);
  const xyz = new Float32Array(count * 6),
    points = Array.from({ length: count }, () => [
      rnd() * 29 - 14.5,
      rnd() * 15,
      rnd() * 28 - 10,
      6 + rnd() * 5,
      0.058 + rnd() * 0.16,
    ]);
  const attr = new T.BufferAttribute(xyz, 3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute("position", attr);
  const lines = new T.LineSegments(
    geo,
    new T.LineBasicMaterial({
      color: 0xb8d6e1,
      transparent: true,
      depthWrite: false,
      opacity: 0.19,
    }),
  );
  lines.frustumCulled = false;
  lines.raycast = () => {};
  lines.renderOrder = 4;
  g.add(lines);
  vapor(g, 45, 21, false);
  const updates = [];
  g.children.forEach((o) => {
    if (o.animate) updates.push(o.animate);
  });
  const tmp = V(0, 0, 0),
    inv = new T.Matrix4();
  g.advance = (t, c, cover) => {
    updates.forEach((fn) => fn(t, c));
    lines.visible = c.rain > 0;
    if (!lines.visible) return;
    if (cover) {
      cover.updateMatrixWorld();
      inv.copy(cover.matrixWorld).invert();
    }
    let n = 0;
    for (let i = 0; i < count * N(1, c.rain); i++) {
      const [x0, y0, z, v, l] = points[i],
        x = x0 + c.wind * S(t * 0.6 + z * 0.15) * 1.45,
        y = (y0 - ((t * v) % 15) + 15) % 15;
      if (cover && y < 4.1) {
        tmp.set(x, y, z).applyMatrix4(inv);
        if (
          A(tmp.x) < 6.97 &&
          tmp.z < 2.13 &&
          tmp.z > -6.94 &&
          tmp.y < 3.55 + 0.225 * (4.5 - A(tmp.z + 2.37))
        )
          continue;
      }
      xyz[n++] = x;
      xyz[n++] = y;
      xyz[n++] = z;
      xyz[n++] = x - l * 0.145 * c.wind;
      xyz[n++] = y + l;
      xyz[n++] = z;
    }
    geo.setDrawRange(0, n / 3);
    attr.needsUpdate = true;
    lines.material.opacity = 0.082 + c.rain * 0.048;
  };
  return g;
}
export function weatherSystem(scene) {
  let atmosphere,
    updates = [],
    roof,
    wetMaterials = [],
    outdoor = false,
    active = false,
    last = 0;
  function configure(doc, roots) {
    updates = [];
    wetMaterials = [];
    roof = null;
    outdoor = false;
    for (const n of doc.nodes) {
      const o = roots.get(n.id);
      if (!o) continue;
      if (n.kind === "lodge") roof = o;
      if (alpine[n.kind]) outdoor = true;
      o.traverse((c) => {
        if (c.animate) updates.push(c.animate);
        if (c.material?.wetSurface) wetMaterials.push(c.material);
      });
    }
    set(last, doc);
  }
  function set(t, doc) {
    const c = doc.climate || climate;
    active = !!(c.rain || c.cloud || (outdoor && (c.wind || c.steam)));
    last = t;
    t *= c.speed;
    clock.value = t;
    wind.value = c.wind;
    rain.value = c.rain;
    wet.value = c.wet;
    if ((c.rain || c.cloud) && !atmosphere) {
      atmosphere = rainField();
      scene.add(atmosphere);
    }
    if (atmosphere) {
      atmosphere.visible = !!(c.rain || c.cloud);
      if (atmosphere.visible)
        atmosphere.advance(t, c, roof?.visible ? roof : null);
    }
    for (const fn of updates) fn(t, c);
    for (const m of wetMaterials) {
      m.roughness = 0.78 - 0.645 * c.wet;
      m.metalness = 0.28 * c.wet;
    }
  }
  function shelter(eye) {
    if (!roof?.visible) return 0;
    const p = roof.worldToLocal(eye.clone());
    return M(
      0,
      N(
        1,
        (2.1 - p.z) / 2.4,
        (6.2 - A(p.x)) / 1.4,
        (p.z + 6.4) / 1.2,
        (4.1 - p.y) / 1.1,
      ),
    );
  }
  return {
    configure,
    set,
    shelter,
    get moving() {
      return active;
    },
  };
}
export async function generate(kind, pack, cfg) {
  const tex = await textures(pack),
    g = new T.Group();
  ({
    mountains: valley,
    grove: forest,
    garden,
    lodge: pavilion,
    beacon: lantern,
    spring: pool,
    momiji: maple,
  })[kind](g, tex, cfg);
  return g;
}

function rainyGlass() {
  const rnd = random(817);
  const drops = canvasMap(768, 768, (c, w, h) => {
    for (let j = 0; j < 2350; j++) {
      const x = rnd() * w,
        y = rnd() * h,
        r = 0.33 + rnd() ** 4 * 2.72;
      c.fillStyle = "#cde7ff66";
      c.beginPath();
      c.ellipse(x, y, r, r * 1.37, 0, 0, PI * 2);
      c.fill();
      c.fillStyle = "#fffeeccc";
      c.beginPath();
      c.ellipse(x, y + r * 0.6, r * 0.65, r * 0.27, 0, 0, PI * 2);
      c.fill();
    }
  });
  const mat = new T.MeshPhysicalNodeMaterial({
    color: 0x96babf,
    roughness: 0.35,
    metalness: 0.14,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const field = uv().mul(vec2(1.1, 1.45));
  const cell = floor(field.x.mul(23)),
    r = fract(sin(cell.mul(49.314)).mul(443.72));
  const x = fract(
    field.x.mul(23).add(sin(field.y.mul(23).add(r.mul(8))).mul(0.053)),
  ).sub(0.5);
  const y = fract(field.y.add(clock.mul(r.mul(0.16).add(0.08))).add(r.mul(8)));
  const stream = exp(x.abs().mul(-43))
    .mul(exp(y.mul(-7)))
    .mul(rain);
  mat.opacityNode = float(0.085)
    .add(texture(drops, field).a.mul(wet).mul(0.36))
    .add(stream.mul(0.32));
  drops.wrapS = drops.wrapT = T.RepeatWrapping;
  return mat;
}
function wetWalk(m) {
  const mat = new T.MeshStandardNodeMaterial({
    map: m.map,
    normalMap: m.normalMap,
    color: 0x797f82,
    normalScale: new T.Vector2(0.28, 0.28),
  });
  const mirrored = reflector({ resolutionScale: 0.44 });
  const puddle = texture(m.map, uv().mul(1.7)).r;
  const grain = texture(m.normalMap, uv()).xy.sub(0.5);
  mirrored.uvNode = screenUV
    .flipX()
    .add(grain.mul(0.054))
    .add(
      sin(uv().yx.mul(107).add(clock.mul(4)))
        .mul(0.0012)
        .mul(rain),
    );
  mat.roughnessNode = float(0.86).sub(wet.mul(0.68));
  mat.emissiveNode = mirrored.rgb
    .mul(smoothstep(0.08, 0.38, puddle).mul(0.29).add(0.032))
    .mul(wet);
  mat.addEventListener("dispose", () => mirrored.dispose());
  return { mat, plane: mirrored.target };
}
function stillLife(g, tex) {
  const { box, rod, emit, finish, rand } = geometry(g, 748);
  const blue = std(0x394946, 0.26),
    clay = tex(4, 0xac6643),
    black = std(0x231f1d, 0.34, 0.26),
    linen = std(0xd9cbab),
    bamboo = std(0xab6937),
    green = std(0x6d6827);
  // Wheel-thrown tea service with a bent handle, short spout and saucer.
  const lathe = (mat, x, y, z, pts) =>
    emit(
      new T.LatheGeometry(
        pts.map((p) => new T.Vector2(...p)),
        32,
      ),
      mat,
      x,
      y,
      z,
    );
  lathe(black, -2.45, 0.83, -2.67, [
    [0.082, 0],
    [0.136, 0.046],
    [0.129, 0.136],
    [0.062, 0.17],
    [0.031, 0.18],
    [0.018, 0.202],
    [0, 0.209],
  ]);
  emit(
    new T.TorusGeometry(0.121, 0.009, 8, 32, PI).rotateY(0.23),
    bamboo,
    -2.45,
    0.959,
    -2.67,
  );
  rod(black, V(-2.34, 0.9, -2.67), V(-2.24, 1, -2.67), 0.046, 0.019, 18);
  box(bamboo, -2.14, 0.839, -2.05, 0.43, 0.012, 0.16, 0.004, 0.15);
  for (const z of [-2.034, -2.01])
    box(black, -2.14, 0.849, z, 0.32, 0.007, 0.006, 0.002, 0.15);
  for (let j = 0; j < 4; j++)
    box(
      j % 2 ? clay : linen,
      3.62,
      1.188 + j * 0.057,
      -4.55,
      0.58,
      0.054,
      0.37,
      0.005,
      j * 0.15,
    );
  for (const [x, h, r] of [
    [0.45, 0.43, 0.17],
    [0.84, 0.27, 0.146],
    [3.12, 0.33, 0.14],
  ]) {
    const z = -4.47,
      y = 1.165;
    lathe(blue, x, y, z, [
      [0.092, 0],
      [r, 0.12],
      [r * 0.88, h * 0.7],
      [0.048, h * 0.86],
      [0.05, h],
      [0.035, h],
      [0.034, h - 0.047],
    ]);
    if (h < 0.4) continue;
    for (let j = 0; j < 8; j++) {
      let p = V(x, y + h - 0.04, z);
      for (let i = 0; i < 5; i++) {
        const a = p
          .clone()
          .add(
            V(
              (rand() - 0.51) * 0.23,
              0.14 * rand() + 0.04,
              (rand() - 0.5) * 0.13,
            ),
          );
        rod(bamboo, p, a, 0.004, 0.003, 5);
        if (i > 0)
          emit(
            new T.SphereGeometry(0.069, 8, 5)
              .scale(0.33, 1, 0.12)
              .rotateZ(rand() * 2 - 1),
            green,
            ...a.toArray(),
          );
        p = a;
      }
    }
  }
  finish();
}

export {
  geometry,
  textures as texKit,
  glow,
  std,
  mesh,
  pineTip,
  inst,
  canvasMap,
};
