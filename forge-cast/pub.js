import {streetScene,consoleTable} from "./street.js";
import { counter, path, length } from "./horseshoe.js";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { crowd, finishes } from "./taproom.js";
import * as T from "three/webgpu";
import { reflector, float } from "three/tsl";
import {
  geometry,
  glow,
  std,
  mesh,
  pineTip,
  inst,
  canvasMap,
} from "./alpine.js";
const P = Math.PI,
  S = Math.sin,
  C = Math.cos,
  V = (...a) => new T.Vector3(...a);
export const pub = {
  taproom: "Victorian pub",
  tapbar: "Backlit bar",
  taptables: "Dining room",
  taplights: "Pendant lights",
  taptree: "Christmas tree",
  tapfoliage: "Window garden",
  tappeople: "Evening crowd",
};
const commonX = -2.12;
const lampLocations = [
  [0.75, 2.45],
  [0.75, -0.72],
  [1.97, -4.61],
  [4.18, -5.47],
  [6.05, -4.06],
  [6.15, -1.79],
  [6.24, 1.35],
  [-2.12, 2],
  [-2.12, -1.77],
  [-1.85, -6.41],
  [8.32, -6.15],
  [9.03, 1.22],
  [10.81, 4.36],
  [8.92, -2.07],
  [3.75, -7.12],
  [3.56, 3.81],
  [10.46, -0.63],
  [10.46, 2.67],
];
const lamps = lampLocations.map(([x, z], i) =>
  i < 7 ? [x - 1.1, z + 1.7] : [x, z],
);
export function pubTour(d, add, key) {
  d.duration = 40.84;
  d.tour = true;
  Object.assign(d.env, {
    sky: "#131b22",
    fill: 0.197,
    exposure: 1.01,
    power: 0,
    shadow: false,
    fog: 0.012,
  });
  Object.assign(d.film, {
    contact: 0.94,
    bounce: 0.47,
    glow: 0.083,
    vignette: 0.29,
    warmth: -0.04,
    blur: 0.074,
  });
  for (const k of Object.keys(pub))
    add(
      k,
      k === "taptree"
        ? [-1.54, 0, 7.26]
        : k === "tapbar"
          ? [-1.1, 0, 1.7]
          : [0, 0, 0],
    );
  for (const [i, [x, z]] of lamps.entries()) {
    const n = add(
      "lamp",
      [x, 2.32, z],
      undefined,
      0,
      null,
      "Opal pendant " + (i + 1),
    );
    n.light = { color: "#ffd69f", power: i === 4 ? 7 : 6.6, range: 4.95 };
    if ([1, 7, 8].includes(i)) {
      n.light.power = 3.25;
      const key = add(
        "spot",
        [x, 2.29, z],
        undefined,
        0,
        null,
        "Pool of light",
      );
      key.light = {
        color: "#ffe8c6",
        power: 7.35,
        range: 4.3,
        angle: 63,
        shadow: true,
      };
    }
  }
  for (const [x, y, z, p, col] of [
    [8.48, 2.52, 6.58, 7, 0xffd390],
    [3.34, 2.18, 1.7, 5, 0xffce94],
    [3.34, 2.23, -0.69, 5, 0xffcb85],
    [-4.78, 2.25, -3.55, 3, 0x9dccff],
    [-4.78, 2.2, 2.32, 4, 0xc4dafa],
    [-3.39,1.18,8.02,1.85,0xffaa4c],
    [-1.51, 1.78, 7.92, 5, 0xffaf63],
    [6.81, 2.48, 6.6, 6, 0xffc588],
    [-4.51, 2.12, -7.72, 5.4, 0xb9daff],
    [-4.78, 2.35, 1.12, 3.8, 0xffe2cd],
    [-2.14, 1.11, 2.29, 0.58, 0xffb05b],
    [-2.13, 1.12, -0.83, 0.66, 0xffba68],
    [-2.12, 1.19, -3.79, 0.59, 0xffb663],
    [-4.91, 1.82, -0.9, 3.05, 0x9ec4df],
    [0.79, 1.58, 2.48, 1.23, 0xffdeaa],
    [3.11, 1.51, -3.1, 2.6, 0xffd09c],
    [4.75, 1.94, 2.67, 4.8, 0xffcc91],
    [5.79, 1.89, 0.43, 2.35, 0xffdbb2],
    [7.2, 4.69, 7.53, 13, 0xffc67a],
    [9.91, 3.1, 7.46, 8.9, 0xffce90],
    [4.96, 5.4, 6.2, 8, 0xffdfa3],
    [2.26, 1.73, 3.6, 7, 0xffbc67],
    [3.89, 1.84, 3.63, 7.5, 0xffbe5c],
    [3.08, 2.1, 1.85, 5, 0xffdf8c],
    [0.27, 1.83, -8, 5, 0xf5ad7c],
  ]) {
    const n = add("lamp", [x, y, z], undefined, 0, null, "Local fill");
    n.light = {
      color: "#" + col.toString(16),
      range: p < 1 ? 1.75 : 4.75,
      power: p,
    };
  }
  // Equal-time control points with heading relative to the street.
  function pose([x, z, yaw, pitch = 0, fov = 75, h = 1.61]) {
    const a = (yaw * P) / 180;
    return key(
      [x, h, z],
      [x + S(a) * 3.4, h + pitch * 0.059, z - C(a) * 3.4],
      fov,
    );
  }
  // Seconds in the phone clip, rounded to the nearest second.
  d.ease = false;
  d.path = [
    [-3.38, 7.58, 104, 7, 78],
    [-3.19, 7.17, 84, 6, 78],
    [-2.96, 6.74, 66, 5, 78],
    [-2.71, 6.23, 49, 4, 79],
    [-2.56, 5.79, 38, 3, 80],
    [-2.52, 5.39, 33, 2, 81],
    [-2.62, 4.98, 27, 0, 82],
    [-2.77, 4.78, 18, -2, 82],
    [-2.94, 4.55, 9, -3, 82],
    [-3.29, 4.14, 1, -4, 82],
    [-3.77, 3.43, 3, -2, 82],
    [-3.93, 2.52, 8, -1, 82],
    [-4.02, 1.39, 13, -2, 82],
    [-4.12, 0.12, 16, -3, 82],
    [-4.2, -1.23, 17, -4, 82],
    [-4.21, -2.59, 15, -3, 82],
    [-4.12, -3.88, 11, -2, 82],
    [-4, -4.98, 6, 0, 82],
    [-3.74, -5.65, 15, 1, 82],
    [-2.94, -5.76, 54, 1, 83],
    [-1.62, -5.68, 82, -1, 84],
    [-0.12, -5.63, 94, -1, 84],
    [1.68, -5.56, 89, 0, 84],
    [3.59, -5.28, 76, 1, 84],
    [5.29, -4.79, 113, 0, 85],
    [6.42, -3.81, 157, 3, 85],
    [7.06, -2.09, 170, 6, 76],
    [6.91, -1.31, 189, 5, 79],
    [5.98, -3.14, 220, 1, 84],
    [5.12, -4.27, 231, 2, 84],
    [3.46, -4.88, 258, 0, 84],
    [1.63, -5.22, 275, -1, 84],
    [0.03, -5.48, 279, -1, 84],
    [-1.51, -5.62, 265, -1, 83],
    [-3.12, -5.51, 236, -2, 83],
    [-3.95, -4.34, 202, -3, 83],
    [-4.08, -2.46, 181, -3, 82],
    [-4.09, -0.39, 176, -3, 82],
    [-4, 1.71, 170, -2, 81],
    [-3.81, 3.52, 160, 0, 80],
    [-3.38, 4.95, 161, 2, 80],
    [-3.04, 5.68, 172, 3, 79],
  ].map(pose);
  d.view = pose([7.06, -2.09, 170, 6, 76]);

  return d;
}
function printBoard(r, title, lines, w = 768, h = 940) {
  const t = canvasMap(w, h, (c) => {
    c.fillStyle = "#1c1e1b";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#beb596";
    c.lineWidth = 3;
    c.strokeRect(14, 14, w - 28, h - 28);
    c.strokeRect(22, 22, w - 44, h - 44);
    c.textAlign = "center";
    c.fillStyle = "#efebd5";
    c.font = "bold " + Math.min(74, (w / title.length) * 1.21) + "px Georgia";
    c.fillText(title, w * 0.5, 110);
    c.fillStyle = "#cbbd92";
    c.font = "italic 32px Georgia";
    c.fillText("Commercial Street    •    E1", w / 2, 168);
    c.fillRect(54, 200, w - 108, 1);
    lines.forEach((s, i) => {
      c.save();
      c.translate(w / 2, 255 + (i * (h - 285)) / lines.length);
      c.rotate(0.021 * (r() - 0.5));
      c.font = s[0] === "*" ? "bold 35px Georgia" : "italic 31px Georgia";
      c.fillStyle = s[0] === "*" ? "#e8d39d" : "#ece8d9";
      c.fillText(s.replace("*", ""), 0, 0);
      c.restore();
    });
    for (let i = 0; i < 120000; i++) {
      c.fillStyle = r() < 0.5 ? "#eff4ec0b" : "#11130c20";
      c.fillRect(r() * w, r() * h, r() * 5, 2);
    }
  });
  return new T.MeshBasicMaterial({ map: t, color: 0x9d896f });
}
function make(g, tex, seed) {
  const tools = geometry(g, seed),
    { box, emit, rod, rand: r } = tools;
  const timber = tex(2, 0xbc997e, 0.74, 0.42),
    dark = tex(2, 0x765849, 0.67, 0.54),
    oak = tex(2, 0xf3dcc4, 0.82, 0.59),
    iron = std(0x191c1a, 0.43, 0.41),
    brass = std(0xc69d5f, 0.24, 0.76),
    cream = std(0xc2b396, 0.48),
    black = std(0x111416);
  const wire = (a, b, m = iron, r = 0.008) => rod(m, V(...a), V(...b), r, r, 6);
  const panel = (m, x, y, z, w, h, a = 0) => {
    const o = mesh(g, new T.PlaneGeometry(w, h), m, x, y, z);
    o.rotation.y = a;
    o.noShadow = true;
    return o;
  };
  const ball = (m, x, y, z, a, b = a, d = a) =>
    emit(new T.SphereGeometry(1, 10, 8).scale(a, b, d), m, x, y, z);
  const turn = (m, x, y, z, pts, n = 18) =>
    emit(
      new T.LatheGeometry(
        pts.map(([a, b]) => new T.Vector2(a, b)),
        n,
      ),
      m,
      x,
      y,
      z,
    );
  return {
    ...tools,
    r,
    timber,
    dark,
    oak,
    iron,
    brass,
    cream,
    black,
    wire,
    panel,
    ball,
    turn,
  };
}
function room(g, t) {
  const {
    box,
    emit,
    wire,
    panel,
    timber,
    dark,
    oak,
    iron,
    brass,
    cream,
    black,
    r,
    finish,
  } = make(g, t, 538);
  const plaster = t(1, 0xc5b39c, 0.96, 0.55),
    brick = t(0, 0xe6c8b6, 1, 0.86),
    ceiling = t(3, 0x222624, 0.51, 0.26),
    floor = t(6, 0xad9484, 1, 0.72);
  const glass = new T.MeshPhysicalMaterial({
    color: 0x7292a1,
    metalness: 0.55,
    roughness: 0.15,
    transparent: true,
    opacity: 0.18,
    side: T.DoubleSide,
    depthWrite: false,
  });
  box(dark, 2.93, -0.095, 0, 17.3, 0.12, 17.3);
  const boards = new T.PlaneGeometry(17.19, 17.21);
  const coords = boards.attributes.uv;
  for (let j = 0; j < 4; j++)
    coords.setXY(j, coords.getY(j) * 8.6, coords.getX(j) * 7.66);
  mesh(g, boards, floor, 2.93, 0, 0).rotation.x = -P / 2;
  // Octagonal tile apron and black slate keys along the bar.
  for (let i = 0; i < 40; i++)
    for (let j = 0; j < 75; j++) {
      const x = -0.61 + i * 0.194,
        z = -4.35 + j * 0.194;
      const dist = Math.hypot(x - 3.08, Math.min(0, z + 0.62));
      if (z > 8.4 || (x > 3.08 && z > 6.68)) continue;
      if (dist > 3.55 || dist < 2.13) continue;
      box(cream, x, 0.002, z, 0.192, 0.006, 0.192);
      box(black, x + 0.096, 0.006, z + 0.096, 0.067, 0.003, 0.067, 0, P / 4);
    }
  // Split every crossing member at the stairwell. Landing top coincides with tread 21.
  for (let i = 0; i < 77; i++) {
    const z = -8.48 + i * 0.224;
    if (z < 2.06) box(ceiling, 2.93, 3.974, z, 17.16, 0.083, 0.221);
    else {
      box(ceiling, 0.05, 3.974, z, 11.4, 0.083, 0.221);
      box(ceiling, 10.95, 3.974, z, 1.11, 0.083, 0.221);
    }
  }
  for (let i = -2; i <= 4; i++) {
    const cut = i >= 3;
    box(
      ceiling,
      i * 2.55,
      3.81,
      cut ? -3.275 : 0,
      0.197,
      0.26,
      cut ? 10.55 : 17.1,
      0.012,
    );
  }
  for (const z of [-8, -4, 0]) {
    box(ceiling, 2.93, 3.726, z, 17.12, 0.32, 0.274, 0.016);
    box(iron, 2.93, 3.55, z, 17.13, 0.033, 0.31);
  }
  for (const x of [5.77, 10.42])
    box(ceiling, x, 3.86, 5.3, 0.2, 0.41, 6.55, 0.012);
  box(ceiling, 8.1, 3.86, 2.0, 4.78, 0.41, 0.24, 0.01);
  box(ceiling, 0, 3.726, 4.38, 11.60, 0.32, 0.274, 0.016);
  box(ceiling, 10.97, 3.726, 4.38, 1.05, 0.32, 0.274, 0.016);
  box(oak, 8.1, 4.115, 2, 4.7, 0.14, 0.2);
  box(limeWall(), 8.02, 5.63, 1.85, 5.4, 3.46, 0.12);
  function limeWall() {
    return std(0xcdaf87, 0.89);
  }
  box(plaster, 2.94, 2, 8.6, 17.23, 4, 0.2);
  box(brick, 8.52, 2.61, 8.48, 6.04, 5.22, 0.13);
  box(brick, 5.66, 1.81, 7.54, 0.19, 3.62, 2.02);
  const lime = std(0xc6a578, 0.92);
  box(lime, 7.55, 6.27, 8.49, 8.07, 2.2, 0.15);
  box(lime, 11.41, 5.55, 5.12, 0.18, 3.73, 6.93);
  box(lime, 3.24, 5.56, 5.12, 0.18, 3.71, 6.9);
  box(lime, 4.6, 5.67, 1.85, 2.94, 3.5, 0.13);
  box(ceiling, 7.36, 7.37, 5.07, 8.41, 0.21, 6.92);
  box(timber, 7.6, 5.21, 8.385, 7.93, 0.105, 0.088);
  for (const x of [4.35, 6.02, 7.7, 9.38, 10.95]) {
    box(oak, x, 6.21, 8.38, 1.27, 1.5, 0.061);
    box(dark, x, 6.21, 8.32, 1.17, 1.4, 0.045);
    box(glow(0xffc677, 0.72), x, 6.21, 8.285, 1.06, 1.29, 0.025);
    box(timber, x, 6.21, 8.26, 0.055, 1.3, 0.04);
    box(timber, x, 6.21, 8.25, 1.12, 0.055, 0.04);
  }
  box(oak, 4.5, 3.987, 6.51, 2.72, 0.132, 4.02);
  box(iron, 5.81, 3.89, 6.53, 0.12, 0.19, 4.04);
  // Upper guardrail ends where the flight meets the landing.
  for (let j = 0; j <= 21; j++)
    wire(
      [5.8, 4.04, 2.04 + j * 0.238],
      [5.8, 5.06, 2.04 + j * 0.238],
      iron,
      0.016,
    );
  wire([5.8, 5.06, 2.04], [5.8, 5.06, 7.08], oak, 0.046);
  for (let k = 0; k <= 21; k++)
    wire(
      [5.8 + k * 0.219, 4.06, 2.04],
      [5.8 + k * 0.219, 5.05, 2.04],
      iron,
      0.012,
    );
  box(oak, 8.1, 5.05, 2.04, 4.7, 0.067, 0.073);
  box(timber, 8.1, 4.07, 2.04, 4.7, 0.135, 0.13);
  box(brick, 11.43, 2, 6.81, 0.17, 4, 3.47);
  for (const [x, y] of [
    [7.36, 4.22],
    [10.63, 2.75],
    [5.31, 5.65],
  ]) {
    box(brass, x, y, 8.32, 0.16, 0.26, 0.12, 0.014);
    box(glow(0xffd991, 6.8), x, y + 0.04, 8.22, 0.127, 0.224, 0.107, 0.02);
  }

  box(timber, 3.26, 1.85, 6.84, 4.96, 3.7, 0.22);
  for (let j = 0; j < 12; j++) {
    const x = 1.04 + 0.405 * j;
    box(dark, x, 1.78, 6.708, 0.374, 3.51, 0.062, 0.009);
    for (const y of [0.32, 1.12, 2.78, 3.42])
      box(oak, x, y, 6.66, 0.378, 0.045, 0.04, 0.005);
  }
  const wall = new T.PlaneGeometry(11.35, 4, 570, 200);
  const uv = wall.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) * 5.49, uv.getY(i) * 1.935);
  mesh(g, wall, brick, 0, 2, 8.485).rotation.y = P;
  const window = (x, z, L, along) => {
    const trim = std(0x57544a, 0.42, 0.24);
    const seg = (m, u, y, w, h, d, a = 0) =>
      box(
        m,
        x + (along ? a : u),
        y,
        z + (along ? u : a),
        along ? d : w,
        h,
        along ? w : d,
      );
    seg(timber, 0, 0.39, L, 0.78, 0.195);
    seg(glass, 0, 2.15, L, 2.7, 0.016);
    seg(iron, 0, 3.71, L, 0.57, 0.28);
    for (let y of [0.14, 0.78, 2.78, 3.31]) seg(dark, 0, y, L, 0.095, 0.209);
    for (let i = 0; i <= Math.round(L / 0.49); i++) {
      const f = i / Math.round(L / 0.49);
      seg(
        i % 5 ? trim : dark,
        (f - 0.5) * L,
        2.11,
        i % 5 ? 0.028 : 0.127,
        2.78,
        i % 5 ? 0.046 : 0.15,
      );
    }
    seg(trim, 0, 1.99, L, 0.034, 0.05);
    seg(oak, 0, 0.978, L, 0.066, 0.42, along ? 0.23 : 0.21);
  };
  const reflected = reflector({ bounces: false, resolutionScale: 0.4 });
  const glazing = new T.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
  });
  glazing.colorNode = reflected.rgb.mul(0.76);
  glazing.opacityNode = float(0.25);
  const image = panel(glazing, -5.52, 2.1, 0.08, 16.84, 2.51, P / 2);
  image.add(reflected.target);
  glazing.addEventListener("dispose", () => reflected.dispose());
  // Pressed steel window stools. A rolled lip around the seat and paired
  // diagonal gussets catch the reflected light from the street.
  const zinc = std(0xa49c8e, 0.36, 0.68),
    patina = std(0x655f55, 0.48, 0.52);
  for (let j = 0; j < 13; j++) {
    const z = -6.86 + j * 1.125 + 0.083 * S(j * 13),
      x = -4.97 + 0.064 * C(5 * j),
      a = 0.26 * S(j * 2.3);
    const pt = (u, y, v) => [
      x + u * C(a) + v * S(a),
      y,
      z + v * C(a) - u * S(a),
    ];
    const metal = j % 4 === 0 ? patina : zinc;
    box(metal, x, 0.727, z, 0.345, 0.045, 0.345, 0.018, a);
    box(patina, x, 0.751, z, 0.286, 0.009, 0.286, 0.004, a);
    box(black, x, 0.756, z, 0.092, 0.004, 0.023, 0.001, a);
    for (const q of [-1, 1]) {
      for (const h of [-1, 1]) {
        const foot = pt(0.213 * q, 0.018, 0.213 * h);
        wire(foot, pt(0.138 * q, 0.714, 0.138 * h), metal, 0.019);
        box(black, ...foot, 0.045, 0.032, 0.045, 0.005, a);
        wire(
          pt(0.159 * q, 0.547, 0.159 * h),
          pt(0.05 * q, 0.709, 0.142 * h),
          metal,
          0.009,
        );
      }
      wire(
        pt(0.192 * q, 0.22, -0.192),
        pt(0.192 * q, 0.22, 0.192),
        metal,
        0.012,
      );
      wire(
        pt(-0.192, 0.22, 0.192 * q),
        pt(0.192, 0.22, 0.192 * q),
        metal,
        0.012,
      );
    }
    if (j % 2 === 0) {
      box(iron, -5.393, 0.926, z, 0.394, 0.03, 0.029);
      wire([-5.55, 0.63, z], [-5.21, 0.926, z], iron, 0.015);
    }
  }
  window(-5.61, 0.08, 16.9, true);

  window(-1.69, -8.44, 3.62, false);
  window(3.95, -8.44, 3.84, false);
  for (let i = 0; i < 2; i++) {
    const x = 0.6 + i * 0.94;
    box(glass, x, 1.65, -8.44, 0.94, 2.18, 0.032);
    box(timber, x, 0.32, -8.43, 0.94, 0.64, 0.09);
    for (const y of [0.68, 1.41, 2.13, 2.76, 3.43])
      box(oak, x, y, -8.43, 0.96, 0.07, 0.115);
    for (const a of [-1, 1])
      box(timber, x + 0.44 * a, 1.72, -8.42, 0.076, 3.43, 0.12);
    wire(
      [x + 0.31 * (1 - i * 2), 1, -8.31],
      [x + 0.31 * (1 - i * 2), 1.38, -8.31],
      brass,
      0.019,
    );
  }
  box(iron, 1.07, 3.69, -8.43, 2, 0.57, 0.18);
  box(glow(0x39bb91, 1.5), 1.07, 3.02, -8.32, 0.48, 0.16, 0.05);
  // Two glazed leaves in the chamfer facing the tables.
  const D=(m,u,y,v,w,h,d)=>box(m,7.732+u*C(.269)-v*S(.269),y,-7.924+u*S(.269)+v*C(.269),w,h,d,.006,-.269)
  for(const side of [-1,1]){
    const u=side*.484
    D(glass,u,1.626,.078,.95,2.13,.035)
    D(timber,u,.359,.08,.962,.701,.109)
    D(dark,u,.358,.14,.75,.50,.02)
    D(oak,u,.358,.157,.665,.433,.021)
    for(const y of [.712,1.355,2.019,2.67])D(oak,u,y,.118,.963,.08,.125)
    for(const j of [-1,1])D(oak,u+.44*j,.5+ .85,.12,.089,2.7,.155)
    D(timber,u,1.69,.129,.045,1.94,.079)
    D(brass,side*.136,1.13,.21,.086,.396,.029)
    D(brass,side*.136,1.13,.276,.038,.304,.037)
    for(const y of [1,1.26])D(brass,side*.136,y,.242,.04,.041,.103)
    D(glass,u,3,.063,.962,.62,.034)
  }
  D(dark,0,2.77,.124,2.24,.133,.27)
  D(timber,0,3.63,0,1.99,.73,.186)
  D(black,0,3.015,.142,.57,.239,.081)
  D(glow(0x1cbda9,1.8),0,3.015,.191,.51,.175,.022)
  D(cream,0,3.015,.206,.077,.124,.012)
  D(black,0,.013,.39,1.93,.02,.809)
  for(let i=0;i<9;i++){
    if(i>=2&&i<6)continue;
    const x = 5.86 + i * 0.468,
      z = -8.44 + i * 0.129;
    box(timber, x, 1.8, z, 0.075, 3.62, 0.13);
    if (i < 8) {
      box(glass, x + 0.234, 2.14, z + 0.064, 0.49, 2.71, 0.025, 0, -0.269);
      for (const y of [0.36, 1, 2.65, 3.64])
        box(
          timber,
          x + 0.234,
          y,
          z + 0.064,
          0.503,
          y < 0.5 ? 0.78 : y > 3 ? 0.74 : 0.079,
          0.15,
          0,
          -0.269,
        );
    }
  }
  window(11.46, -0.195, 10.72, true);
  for (const x of [-5.46, -3.53])
    box(timber, x, 1.79, -8.39, 0.145, 3.63, 0.19);
  box(timber, -4.49, 3.24, -8.45, 2, 0.57, 0.14);
  // Inner doors and glazed return of the entrance lobby
  for (const x of [-5.46, -3.53]) {
    box(oak, x, 1.64, -7.29, 0.11, 3.28, 0.135, 0.007);
    box(glass, x, 1.74, -7.855, 0.028, 2.24, 1.06);
    box(timber, x, 0.32, -7.855, 0.089, 0.64, 1.06);
    for (const y of [0.66, 1.34, 2.03, 2.66, 3.18])
      box(timber, x, y, -7.855, 0.096, 0.065, 1.06);
  }
  box(oak, -4.49, 2.71, -7.29, 2, 0.135, 0.135);
  box(glass, -4.49, 2.99, -7.29, 1.9, 0.44, 0.029);
  for (let j = -3; j <= 3; j++)
    box(timber, -4.49 + j * 0.31, 2.99, -7.29, 0.034, 0.44, 0.07);
  box(timber, -4.49, 3.2, -7.29, 2, 0.097, 0.14);
  box(black, -4.49, 0.012, -7.83, 1.82, 0.012, 1.17);
  for (const side of [-1, 1]) {
    const x = -4.49 + side * 0.58;
    box(glass, x, 1.66, -6.96, 0.92, 2.18, 0.03, 0, -side * 0.89);
    for (const y of [0.32, 0.68, 1.32, 1.99, 2.65])
      box(
        timber,
        x,
        y,
        -6.96,
        0.96,
        y < 0.4 ? 0.63 : 0.084,
        0.09,
        0.006,
        -side * 0.89,
      );
    wire(
      [x - side * 0.19, 1.04, -6.655],
      [x - side * 0.19, 1.44, -6.655],
      brass,
      0.017,
    );
    for (const d of [-0.45, 0.45])
      box(
        timber,
        x + d * 0.63,
        1.38,
        -6.96 + d * side * 0.777,
        0.09,
        2.7,
        0.087,
        0.008,
        -side * 0.89,
      );
  }
  const exit = glow(0x24a770, 1.34);
  box(exit, -4.45, 2.94, -7.18, 0.52, 0.17, 0.08);
  box(glow(0xe8ffe7, 1.9), -4.35, 2.94, -7.134, 0.089, 0.125, 0.01);
  for (const [x, z] of [
    [-0.3, 5.83],
    [10.56, 3.04],
    [5.68, 1.6],
  ]) {
    wire([x, 0, z], [x, 3.84, z], iron, 0.088);
    for (const y of [0.07, 0.86, 3.28, 3.51])
      wire([x, y - 0.04, z], [x, y + 0.04, z], brass, 0.115);
  }
  // Stair flight rises left on the plan. Spindles follow each tread.
  // Continuous oak flight, clear access beyond its lowest tread.
  for (let i = 0; i < 21; i++) {
    let x = 10.08 - i * 0.211,
      y = 0.193 * (i + 1);
    box(dark, x, y - 0.105, 7.78, 0.217, 0.197, 1.32);
    box(oak, x, y - 0.01, 7.78, 0.237, 0.021, 1.35, 0.004);
    for (let d of [-0.05, 0.05])
      wire([x + d, y, 7.1], [x + d, y + 0.97 - d * 0.915, 7.1], iron, 0.012);
  }
  for (let h of [-0.15, 0.02, 0.89, 1.02])
    wire(
      [10.187, 0.08 + h, 7.1],
      [5.775, 4.098 + h, 7.1],
      h > 1 ? oak : iron,
      h > 1 ? 0.049 : 0.023,
    );
  emit(
    new T.BoxGeometry(5.99, 0.29, 0.151).rotateZ(-0.741),
    ceiling,
    7.98,
    1.936,
    7.1,
  );
  box(iron, 10.16, 0.61, 7.11, 0.098, 1.22, 0.098, 0.01);
  box(timber, 6.45, 1.28, 7.62, 1.35, 2.56, 0.95, 0.013);
  for (let i = 0; i < 6; i++)
    box(dark, 6.45, 0.12 + i * 0.421, 7.134, 1.36, 0.036, 0.048);
  for (let x of [10.61, 11.25]) {
    box(dark, x, 1.22, 6.4, 0.58, 2.44, 0.53, 0.01);
    for (let h = 0.23; h < 2.36; h += 0.33)
      box(timber, x, h, 6.12, 0.54, 0.041, 0.079);
  }
  // The last window bay turns out towards the wider side seating.
  for (let i = 0; i < 4; i++) {
    let x = 9.84 + 0.46 * i,
      z = -7.18 + 0.46 * i;
    box(glass, x, 2.16, z, 0.66, 2.78, 0.024, 0, -P / 4);
    box(timber, x, 0.38, z, 0.66, 0.76, 0.11, 0, -P / 4);
    box(iron, x, 3.75, z, 0.66, 0.53, 0.16, 0, -P / 4);
    box(timber, x - 0.23, 1.88, z - 0.23, 0.082, 3.76, 0.083);
    for (let y of [0.78, 1.98, 2.76])
      box(timber, x, y, z, 0.66, 0.053, 0.084, 0, -P / 4);
  }

  const menu = printBoard(r, "THE CULPEPER", [
    "*FROM THE KITCHEN",
    "Sourdough   •   Cultured butter",
    "Oysters   •   Shallot vinegar",
    "Beef pie   •   Winter greens",
    "Fish and chips   •   Tartare",
    "*TODAY ON TAP",
    "Pale ale     /     Porter     /     Cider",
    "*SUNDAY ROAST",
    "12 — 5",
    "Ask us about the roof garden",
  ]);
  box(dark, -2.87, 2.32, 8.45, 1.78, 2.14, 0.098, 0.023);
  panel(menu, -2.87, 2.32, 8.385, 1.69, 2.05, P);
  const sign = printBoard(r, "THE CULPEPER", [
    "*SPITALFIELDS",
    "WINTER  •  E1",
    "*ALES  &  WINES",
    "Ask us about the specials",
  ]);
  consoleTable(make(g,t,393));streetScene(make(g,t,961));
  panel(sign, 6.29, 1.57, 7.1, 0.88, 1.24, P);
  finish();
}
function bar(g, t) {
  const {
    r,
    box,
    wire,
    ball,
    turn,
    panel,
    timber,
    dark,
    oak,
    iron,
    brass,
    cream,
    black,
    finish,
    emit,
  } = make(g, t, 61);
  const top = t(5, 0xd3cec8, 0.38, 0.24),
    led = glow(0xffcf91, 4),
    line = glow(0xffdb9b, 1.4);
  const wash = canvasMap(256, 512, (c, w, h) => {
    const l = c.createLinearGradient(0, 0, 0, h);
    l.addColorStop(0, "#ffebc4ef");
    l.addColorStop(0.074, "#ffdcb95a");
    l.addColorStop(0.33, "#ffc28f1c");
    l.addColorStop(1, "#ffa47500");
    c.fillStyle = l;
    c.fillRect(0, 0, w, h);
  });
  const lightPool = new T.MeshBasicMaterial({
    map: wash,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  counter(
    { box, wire, emit, brass, timber, dark, oak, black, iron },
    { g, top, led, lightPool },
  );
  for (let side of [1, -1]) {
    const rack = new T.Group();
    rack.position.set(4.18 - side * 5.496, 0, 3.08);
    rack.scale.set(side, 1, 0.555);
    g.add(rack);
    shelves(rack, t, side);
  }
  function shelves(g, t, side) {
    const { r, box, wire, panel, timber, dark, brass, finish } = make(
      g,
      t,
      311 + side,
    );
    box(timber, 5.23, 0.51, -0.8, 0.69, 1.02, 7.83);
    if (side === 1) {
      const mirror = reflector({ bounces: false, resolutionScale: 0.4 }),
        m = new T.MeshBasicNodeMaterial();
      m.colorNode = mirror.rgb.mul(0.6);
      const o = panel(m, 5.496, 2.29, -0.8, 7.78, 2.65, -P / 2);
      o.add(mirror.target);
      m.addEventListener("dispose", () => mirror.dispose());
    } else box(dark, 5.49, 2.3, -0.8, 0.02, 2.63, 7.78);
    for (let i = 0; i < 8; i++) {
      const z = -4.7 + i * 1.11;
      box(dark, 5.29, 2.24, z, 0.43, 2.69, 0.038);
      box(brass, 5.048, 2.24, z, 0.032, 2.69, 0.051);
    }
    const profiles = [
      [
        [0, 0],
        [0.038, 0.002],
        [0.041, 0.009],
        [0.041, 0.183],
        [0.039, 0.193],
        [0.016, 0.222],
        [0.013, 0.248],
        [0.013, 0.287],
        [0.014, 0.294],
        [0, 0.294],
      ],
      [
        [0, 0],
        [0.046, 0.005],
        [0.046, 0.14],
        [0.042, 0.155],
        [0.015, 0.173],
        [0.014, 0.221],
        [0, 0.221],
      ],
    ];
    // A frosted strip behind each row puts light between bottle silhouettes.
    const opal = canvasMap(512, 128, (c, w, h) => {
      const l = c.createLinearGradient(0, 0, 0, h);
      for (const [p, col] of [
        [0, "#281807"],
        [0.22, "#503510"],
        [0.52, "#9f6724"],
        [0.79, "#ffd06d"],
        [0.95, "#fff4ca"],
        [1, "#ffe595"],
      ])
        l.addColorStop(p, col);
      c.fillStyle = l;
      c.fillRect(0, 0, w, h);
      for (let k = 0; k < 90; k++) {
        c.fillStyle =
          "rgba(60,25,2," + (0.035 + 0.16 * (0.5 + 0.5 * S(k * 43))) + ")";
        c.fillRect((k * 97) % 512, 0, 2 + (k % 6), h);
      }
    });
    const luminous = new T.MeshBasicMaterial({
      map: opal,
      color: new T.Color(2.25, 2.08, 1.72),
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
    const transmission = canvasMap(256, 128, (c, w, h) => {
      const l = c.createLinearGradient(0, 0, 0, h);
      for (const [p, col] of [
        [0, "#492501"],
        [0.42, "#1a0802"],
        [0.69, "#5a2705"],
        [0.91, "#ffac31"],
        [1, "#7a3105"],
      ])
        l.addColorStop(p, col);
      c.fillStyle = l;
      c.fillRect(0, 0, w, h);
      for (const j of [16, 46, 112, 178, 227]) {
        c.fillStyle = "#ffe7a050";
        c.fillRect(j, 0, 4, h);
      }
    });
    const luminousLip = glow(0xffdfa2, 6.7);

    const poses = [[], []],
      labels = [],
      caps = [];
    for (let i = 0; i < 6; i++) {
      const y = 1.02 + i * 0.428;
      box(timber, 5.237, y, -0.81, 0.47, 0.047, 7.85, 0.006);
      panel(luminous, 5.404, y + 0.208, -0.81, 7.77, 0.365, -P / 2);
      box(luminousLip, 5.27, y + 0.024, -0.81, 0.34, 0.009, 7.8);
      box(line, 5.004, y - 0.019, -0.81, 0.012, 0.012, 7.79);
      wire([5.019, y + 0.095, -4.71], [5.019, y + 0.095, 3.09], brass, 0.007);
      for (let j = 0; j < 7; j++)
        for (let k = 0; k < 9; k++) {
          if (r() < 0.19) continue;
          const z =
              -4.59 + j * 1.11 + k * 0.11 + 0.011 * S(j * 13 + k * 39 + i * 6),
            x = 5.12 + r() * 0.19,
            f = 0.82 + r() * 0.46,
            a = r() < 0.26 ? 1 : 0,
            col = (p) => new T.Color(p[Math.floor(r() * p.length)]);
          poses[a].push([
            x,
            y + 0.03,
            z,
            1,
            f,
            1,
            0,
            0,
            0,
            col([
              0xb57a1f, 0x552914, 0x4b711c, 0x9eccd5, 0xa56921, 0x182517,
              0x183538, 0xa4ab77,
            ]),
          ]);
          labels.push([
            x,
            y + 0.03 + 0.095 * f,
            z,
            a ? 0.047 : 0.042,
            f * (0.06 + r() * 0.042),
            a ? 0.047 : 0.042,
            0,
            0,
            0,
            col([0xffffda, 0xb97845, 0x312c28, 0xffeed9, 0xdee2d1, 0xae3423]),
          ]);
          caps.push([
            x,
            y + 0.03 + f * (a ? 0.22 : 0.29),
            z,
            0.015,
            0.024,
            0.015,
            0,
            0,
            0,
            col([0xc0923c, 0x24201f, 0x8b1417]),
          ]);
        }
    }
    profiles.forEach((p, i) =>
      inst(
        g,
        new T.LatheGeometry(
          p.map((v) => new T.Vector2(...v)),
          14,
        ),
        new T.MeshStandardMaterial({
          roughness: 0.11,
          metalness: 0.24,
          emissive: 0xffe8c1,
          emissiveMap: transmission,
          emissiveIntensity: i === 0 ? 0.76 : 1.24,
        }),
        poses[i],
      ),
    );
    const labelMap = canvasMap(256, 96, (c) => {
      c.fillStyle = "white";
      c.fillRect(0, 0, 256, 96);
      c.fillStyle = "#35281e";
      c.font = "bold 16px Georgia";
      for (let i = 0; i < 2; i++) {
        c.fillText("LONDON", i * 128 + 23, 39);
        for (let y of [7, 11, 57, 64, 69, 86])
          c.fillRect(i * 128 + 16, y, 90, 2);
      }
    });
    inst(
      g,
      new T.CylinderGeometry(1, 1, 1, 20, 1, true),
      new T.MeshStandardMaterial({
        map: labelMap,
        emissive: 0x745337,
        emissiveMap: labelMap,
        roughness: 0.63,
      }),
      labels,
    );
    inst(g, new T.CylinderGeometry(1, 1, 1, 14), brass, caps);
    finish();
  }
  const badges = ["E1", "ALE", "IPA", "PALE", "PILS"].map(
    (name, i) =>
      new T.MeshStandardMaterial({
        map: canvasMap(192, 192, (c) => {
          c.fillStyle = ["#e9dbbe", "#714034", "#d1b778", "#133635", "#ded7bf"][
            i
          ];
          c.fillRect(0, 0, 192, 192);
          c.fillStyle = c.strokeStyle = i % 2 ? "#faeecd" : "#262822";
          c.lineWidth = 4;
          c.beginPath();
          c.arc(96, 96, 83, 0, 2 * P);
          c.stroke();
          c.textAlign = "center";
          c.font = "bold 42px Georgia";
          c.fillText(name, 96, 112);
          c.font = "18px Georgia";
          c.fillText("LONDON", 96, 58);
          c.fillText("✦", 96, 150);
        }),
      }),
  );
  for (let z of [-1.84, -0.5, 1.77]) {
    wire([1.71, 1.53, z - 0.38], [1.71, 1.53, z + 0.38], brass, 0.039);
    for (let a of [-1, 1])
      turn(brass, 1.71, 1.14, z + a * 0.345, [
        [0.066, 0],
        [0.063, 0.021],
        [0.043, 0.038],
        [0.035, 0.38],
        [0, 0.4],
      ]);
    for (let i = -2; i < 3; i++) {
      let u = z + i * 0.146;
      wire([1.63, 1.52, u], [1.84, 1.52, u], brass, 0.019);
      wire([1.84, 1.52, u], [1.84, 1.44, u], iron, 0.009);
      wire([1.78, 1.52, u], [1.8, 1.65, u], black, 0.016);
      ball(brass, 1.624, 1.53, u, 0.012, 0.06, 0.06);
      const badge = mesh(
        g,
        new T.CircleGeometry(0.051, 28),
        badges[i + 2],
        1.61,
        1.53,
        u,
      );
      badge.rotation.y = -P / 2;
    }
  }
  for (let z of [-1.36, 0.52, 2.63]) {
    wire([6.65, 1.53, z - 0.38], [6.65, 1.53, z + 0.38], brass, 0.039);
    for (let a of [-1, 1])
      turn(brass, 6.65, 1.14, z + a * 0.345, [
        [0.066, 0],
        [0.063, 0.021],
        [0.043, 0.038],
        [0.035, 0.38],
        [0, 0.4],
      ]);
    for (let i = -2; i < 3; i++) {
      let u = z + i * 0.146;
      wire([6.73, 1.52, u], [6.52, 1.52, u], brass, 0.019);
      wire([6.52, 1.52, u], [6.52, 1.44, u], iron, 0.009);
      wire([6.58, 1.52, u], [6.56, 1.65, u], black, 0.016);
      ball(brass, 6.736, 1.53, u, 0.012, 0.06, 0.06);
      const badge = mesh(
        g,
        new T.CircleGeometry(0.051, 28),
        badges[i + 2],
        6.75,
        1.53,
        u,
      );
      badge.rotation.y = P / 2;
    }
  }
  const goblet = glassMat();
  for (let z of [-1.3, 1.38]) {
    box(timber, 2.04, 2.68, z, 0.69, 0.071, 2.18, 0.013);
    for (let a of [-1, 1])
      wire([2.04, 2.7, z + a], [2.04, 3.9, z + a], brass, 0.012);
    for (let j = 0; j < 17; j++) {
      let u = z + j * 0.122 - 1;
      turn(
        goblet,
        2,
        2.64,
        u,
        [
          [0, 0],
          [0.039, 0],
          [0.004, -0.012],
          [0.004, -0.096],
          [0.043, -0.12],
          [0.046, -0.15],
          [0.032, -0.21],
        ],
        10,
      );
    }
  }
  const ceramic = std(0xece6d9, 0.22),
    wine = std(0x1c2b19, 0.13),
    pint = glassMat();
  for (let z of [-0.46, 1.81, 3.55]) {
    box(timber, 6.685, 1.209, z, 0.266, 0.13, 0.373, 0.009);
    for (let i = 0; i < 3; i++) {
      const u = z + i * 0.111 - 0.111;
      turn(i === 2 ? ceramic : wine, 6.638, 1.252, u, [
        [0.043, 0],
        [0.043, 0.136],
        [0.015, 0.19],
        [0.013, 0.265],
        [0, 0.266],
      ]);
      turn(cream, 6.638, 1.314, u, [
        [0.044, 0],
        [0.044, 0.069],
      ]);
      turn(brass, 6.638, 1.5, u, [
        [0.016, 0],
        [0.016, 0.021],
        [0, 0.021],
      ]);
      turn(pint, 6.938, 1.137, u, [
        [0, 0],
        [0.035, 0],
        [0.039, 0.095],
        [0.037, 0.095],
        [0.035, 0.01],
        [0, 0.01],
      ]);
    }
  }

  for (let z of [-2.35, -1.09, 0.37, 2.72]) {
    box(timber, 1.675, 1.209, z, 0.266, 0.13, 0.373, 0.009);
    for (let i = 0; i < 3; i++) {
      const u = z + i * 0.111 - 0.111;
      turn(i === 2 ? ceramic : wine, 1.722, 1.252, u, [
        [0.043, 0],
        [0.043, 0.136],
        [0.015, 0.19],
        [0.013, 0.265],
        [0, 0.266],
      ]);
      turn(cream, 1.722, 1.314, u, [
        [0.044, 0],
        [0.044, 0.069],
      ]);
      turn(brass, 1.722, 1.5, u, [
        [0.016, 0],
        [0.016, 0.021],
        [0, 0.021],
      ]);
      turn(pint, 1.422, 1.137, u, [
        [0, 0],
        [0.035, 0],
        [0.039, 0.095],
        [0.037, 0.095],
        [0.035, 0.01],
        [0, 0.01],
      ]);
    }
  }
  for (let i = 0; i < 5; i++) {
    const [x, z] = path(11.01 + i * 0.156);
    turn(pint, x, 1.143, z, [
      [0, 0],
      [0.034, 0],
      [0.043, 0.152],
      [0.04, 0.152],
      [0.033, 0.006],
      [0, 0.006],
    ]);
  }
  box(timber, 4.18, 1.72, 0.39, 1.01, 3.45, 0.09);
  panel(
    printBoard(r, "ON TAP", [
      "*LONDON PALE",
      "Porter   /   Cider",
      "*HOUSE LAGER",
      "Ask for a taste",
    ]),
    4.18,
    2.14,
    0.334,
    0.91,
    1.15,
    P,
  );
  for (let x of [3.65, 4.71]) box(brass, x, 1.74, 0.39, 0.035, 3.45, 0.08);
  for (let i = 0; i < 4; i++) {
    const [x, z] = path(12.52 + i * 0.38, 1.67);
    turn(brass, x, 1.14, z, [
      [0.068, 0],
      [0.06, 0.045],
      [0.031, 0.062],
      [0.026, 0.26],
      [0.04, 0.28],
      [0, 0.29],
    ]);
    wire([x, 1.39, z], [x, 1.65, z + 0.094], dark, 0.028);
    ball(black, x, 1.655, z + 0.094, 0.036, 0.063, 0.036);
    ball(brass, x, 1.35, z - 0.04, 0.073, 0.073, 0.024);
    ball(cream, x, 1.35, z - 0.059, 0.056, 0.056, 0.015);
  }
  const board = printBoard(
    r,
    "THE CULPEPER",
    [
      "*DRAUGHT     /     KEG     /     CASK",
      "Lager      •      Stout      •      Pale Ale",
    ],
    1050,
    444,
  );
  panel(board, 1.39, 3.31, 0.24, 3.53, 0.81, -P / 2);
  finish();
}
function glassMat() {
  return new T.MeshStandardMaterial({
    color: 0xe7f3ff,
    transparent: true,
    opacity: 0.28,
    roughness: 0.08,
    depthWrite: false,
    side: T.DoubleSide,
  });
}

function dining(g, t) {
  const {
    box,
    wire,
    turn,
    ball,
    r,
    timber,
    dark,
    oak,
    cream,
    black,
    brass,
    finish,
  } = make(g, t, 442);
  const glass = glassMat(),
    ale = std(0xe78d23, 0.18),
    foam = std(0xffecc1),
    wine = std(0x5e1223, 0.21),
    leaf = std(0x425125),
    flame = glow(0xffba51, 12),
    wax = glow(0xffb95b, 1.28);
  ale.emissive.setHex(0x421801);
  const worn = t(4, 0xfff5de, 0.56, 0.56);
  worn.color.multiplyScalar(1.68);
  function chair(x, z, a) {
    const post = (u, v, b, h) =>
      wire(
        [x + u * C(a) + v * S(a), b, z + v * C(a) - u * S(a)],
        [x + u * 0.9 * C(a) + v * S(a), h, z + v * C(a) - u * 0.9 * S(a)],
        dark,
        0.023,
      );
    for (const u of [-0.193, 0.193])
      for (const v of [-0.19, 0.19]) post(u, v, 0, v > 0 ? 0.919 : 0.45);
    box(timber, x, 0.452, z, 0.453, 0.055, 0.44, 0.023, a);
    for (let i = -3; i < 4; i++) post(i * 0.047, 0.19, 0.46, 0.87);
    for (let y of [0.87, 0.61, 0.187])
      box(
        timber,
        x + 0.19 * S(a),
        y,
        z + 0.19 * C(a),
        0.426,
        y > 0.8 ? 0.094 : 0.034,
        0.042,
        0.01,
        a,
      );
  }
  function glassware(x, z, y) {
    const k = r();
    if (k < 0.5) {
      turn(glass, x, y, z, [
        [0, 0],
        [0.033, 0],
        [0.036, 0.05],
        [0.044, 0.142],
        [0.042, 0.157],
        [0.04, 0.157],
        [0.04, 0.145],
      ]);
      let h = 0.033 + r() * 0.106;
      turn(ale, x, y, z, [
        [0, 0.006],
        [0.03, 0.006],
        [0.031 + h * 0.067, h],
        [0, h],
      ]);
      turn(foam, x, y + h, z, [
        [0.03 + h * 0.067, 0],
        [0.031 + h * 0.067, 0.007],
        [0, 0.008],
      ]);
    } else if (k < 0.84) {
      turn(glass, x, y, z, [
        [0, 0],
        [0.035, 0.003],
        [0.004, 0.009],
        [0.003, 0.087],
        [0.042, 0.115],
        [0.044, 0.139],
        [0.033, 0.194],
      ]);
      turn(wine, x, y, z, [
        [0, 0.088],
        [0.04, 0.116],
        [0.041, 0.13],
        [0, 0.13],
      ]);
    } else
      turn(glass, x, y, z, [
        [0, 0],
        [0.037, 0.001],
        [0.041, 0.098],
        [0.039, 0.098],
        [0.036, 0.01],
        [0, 0.01],
      ]);
  }
  for (const [x, z, n] of [
    [commonX, -0.43, 10],
    [8.32, -6.15, 2],
    [8.84, -2.07, 3],
    [8.84, 1.26, 3],
    [8.84, 4.68, 3],
    [3.75, -7.22, 2],
    [-1.89, -7.44, 2],
  ]) {
    const len = n * 0.784;
    for (let i = -2; i <= 2; i++)
      box(worn, x + i * 0.225, 0.752, z, 0.223, 0.066, len, 0.005);
    for (let sign of [-1, 1]) {
      box(dark, x + 0.465 * sign, 0.665, z, 0.064, 0.14, len - 0.15);
      for (let j of [-1, 1])
        box(
          timber,
          x + 0.457 * sign,
          0.36,
          z + j * (len / 2 - 0.16),
          0.086,
          0.719,
          0.094,
          0.007,
        );
      for (let i = 0; i < n; i++) {
        const u = z + (i + 0.5 - n / 2) * 0.784 + (r() - 0.5) * 0.015,
          v = x + (0.307 + r() * 0.042 - 0.021) * sign;
        chair(
          x + sign * (0.934 + r() * 0.017),
          u,
          (sign * P) / 2 + r() * 0.15 - 0.075,
        );
        if (sign < 0 && i % 3 === 0 && n === 10) {
        } else if (r() < 0.49) {
          turn(
            cream,
            v,
            0.787,
            u,
            [
              [0.041, 0],
              [0.091, 0.003],
              [0.135, 0.021],
              [0.132, 0.025],
              [0.091, 0.011],
              [0, 0.01],
            ],
            26,
          );
          for (let a of [-1, 1])
            box(
              brass,
              v,
              0.794,
              u + 0.166 * a,
              0.214,
              0.009,
              0.017,
              0.004,
              r() * 0.17,
            );
        } else if (r() < 0.57)
          box(cream, v, 0.788, u, 0.22, 0.005, 0.31, 0, r() * 0.54);
        glassware(x + sign * (0.16 + r() * 0.17), u + 0.291, 0.787);
        if (r() < 0.64) glassware(x + sign * 0.198, u - 0.268, 0.787);
        if (sign === 1) {
          turn(wax, x, 0.786, u, [
            [0.044, 0],
            [0.042, 0.082],
            [0, 0.082],
          ]);
          ball(flame, x, 0.883, u, 0.008, 0.024, 0.008);
          if (i % 3 === 0) {
            turn(timber, x, 0.79, u + 0.252, [
              [0.043, 0],
              [0.058, 0.105],
              [0.028, 0.169],
              [0.029, 0.189],
            ]);
            for (let j = 0; j < 10; j++) {
              let a = x + r() * 0.23 - 0.115,
                b = 1.08 + r() * 0.21,
                c = u + 0.252 + r() * 0.27 - 0.135;
              wire([x, 0.94, u + 0.252], [a, b, c], leaf, 0.002);
              ball(leaf, a, b, c, 0.017, 0.036, 0.015);
            }
          }
        }
      }
    }
  }
  for (let z = -7; z < 7; z += 0.7) if (r() < 0.54) glassware(-5.31, z, 1.012);
  for (let z of [-6.48, -2.83, 0.13, 3.96, 6.58]) {
    turn(timber, -5.293, 1.013, z, [
      [0.076, 0],
      [0.102, 0.165],
      [0.108, 0.187],
      [0, 0.187],
    ]);
    for (let i = 0; i < 38; i++) {
      let x = -5.29 + r() * 0.31 - 0.155,
        u = z + r() * 0.39 - 0.195,
        y = 1.25 + r() * 0.431;
      wire([-5.29, 1.13, z], [x, y, u], leaf, 0.003);
      ball(leaf, x, y, u, 0.027, 0.081, 0.022);
    }
  }
  const ink = canvasMap(384, 512, (c, w, h) => {
    c.fillStyle = "#eddfc6";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#2c342f";
    c.textAlign = "center";
    c.font = "bold 29px Georgia";
    c.fillText("THE CULPEPER", 192, 61);
    c.font = "italic 18px Georgia";
    c.fillText("Spitalfields    /    Winter", 192, 93);
    for (let y = 125; y < 476; y += 23) {
      c.fillRect(34, y, 144 + r() * 125, 3);
      c.fillRect(321, y, 22, 4);
    }
  });
  const menu = new T.MeshStandardMaterial({ map: ink, roughness: 0.79 });
  for (let i of [0, 3, 6, 9]) {
    const o = mesh(
      g,
      new T.PlaneGeometry(0.212, 0.286),
      menu,
      -2.49,
      0.794,
      -3.959 + i * 0.784,
    );
    o.rotation.order = "YXZ";
    o.rotation.x = -P / 2;
    o.rotation.y = P / 2 + (r() - 0.5) * 0.45;
  }

  finish();
}
function lights(g, t) {
  const { wire, ball, box, turn, brass, iron, r, finish } = make(g, t, 386);
  const light = glow(0xffda9d, 6),
    paper = glow(0xffd89e, 2.8);
  paper.side = T.DoubleSide;
  for (const [idx, [x, z]] of lamps.entries()) {
    wire([x, 3.95, z], [x, 2.49, z], iron, 0.011);
    turn(brass, x, 2.51, z, [
      [0.053, 0],
      [0.055, 0.107],
      [0.029, 0.122],
      [0.021, 0.289],
    ]);
    if (idx < 7) {
      turn(
        paper,
        x,
        2.287,
        z,
        [
          [0.257, 0],
          [0.251, 0.042],
          [0.218, 0.122],
          [0.142, 0.19],
          [0.058, 0.224],
        ],
        40,
      );
      turn(
        brass,
        x,
        2.28,
        z,
        [
          [0.26, 0],
          [0.26, 0.016],
          [0.254, 0.019],
        ],
        40,
      );
      ball(light, x, 2.325, z, 0.061);
    } else {
      for (let i = 0; i < 9; i++) {
        let a = (i * P * 2) / 9,
          u = x + 0.54 * C(a),
          v = z + 0.54 * S(a),
          y = 2.36 + 0.119 * (i % 3);
        wire([x, 2.538, z], [u, y, v], brass, 0.013);
        wire([u, y, v], [u, y + 0.079, v], brass, 0.025);
        ball(light, u, y + 0.121, v, 0.045, 0.066, 0.045);
      }
    }
  }
  const bulbs = [];
  for (let j = 0; j < 3; j++) {
    let last;
    for (let i = 0; i <= 426; i++) {
      const [bx, bz] = path((length * i) / 426, 1.21 + j * 0.055 + r() * 0.035),
        x = bx - 1.1,
        z = bz + 1.7;
      const y =
        2.97 -
        0.094 * Math.abs(S(i * 0.074)) +
        0.034 * S(i * 0.51 + j) +
        r() * 0.04;
      if (last) wire(last, [x, y, z], iron, 0.003);
      last = [x, y, z];
      if (r() < 0.7) bulbs.push([x, y, z, 0.013, 0.016, 0.013]);
    }
  }
  inst(g, new T.SphereGeometry(1, 6, 5), glow(0xffedbf, 12), bulbs);
  finish();
}
function greens(g, t, tree) {
  const { wire, r, brass, timber, finish } = make(g, t, 351);
  const branches = [],
    bulbs = [],
    fruit = [];
  function pine(x, y, z, w, h) {
    wire([x, y, z], [x, y + h, z], timber, 0.044);
    for (let i = 0; i < 32; i++) {
      const f = i / 32;
      for (let j = 0; j < 12; j++) {
        let a = i * 2.4 + j * 0.524 + r() * 0.26,
          d = w * (1 - 0.87 * f) * (0.7 + r() * 0.38),
          v = y + h * f;
        for (let k = 0; k < 6; k++) {
          let l = (d * (k + 0.72)) / 6;
          branches.push([
            x + S(a) * l,
            v + 0.14 * r(),
            z + C(a) * l,
            0.27 + d * 0.35,
            0.19 + d * 0.23,
            1,
            r() * 2,
            a - P / 2,
            r() * 0.6 - 0.15,
          ]);
        }
        if (r() < 0.58)
          bulbs.push([x + S(a) * d, v, z + C(a) * d, 0.015, 0.018, 0.015]);
        else if (r() < 0.31)
          fruit.push([x + S(a) * d, v, z + C(a) * d, 0.046, 0.046, 0.046]);
      }
    }
  }
  if (tree) pine(0, 0.19, 0, 1.03, 3.49);
  else
    for (let i = -7; i <= 7; i += 2) {
      for (let j = 0; j < 31; j++)
        branches.push([
          -5.32 + r() * 0.2,
          3.26 - r() ** 2 * 0.69,
          i + r() * 1.68 - 0.84,
          0.49,
          0.26,
          1,
          r(),
          1.57,
          r() * 3,
        ]);
    }
  inst(
    g,
    new T.PlaneGeometry(),
    new T.MeshStandardMaterial({
      map: pineTip(54),
      side: T.DoubleSide,
      alphaTest: 0.44,
      roughness: 0.73,
      color: 0x7c9850,
    }),
    branches,
  );
  if (bulbs.length) {
    inst(g, new T.SphereGeometry(1, 8, 6), glow(0xffde9d, 8), bulbs);
    inst(g, new T.SphereGeometry(1, 12, 9), brass, fruit);
  }
  finish();
}

let street;
async function night(g, pack) {
  if (!street) {
    const data = new HDRLoader().parse(
      Uint8Array.fromBase64(await pack("tapstreet")).buffer,
    );
    street = new T.DataTexture(
      data.data,
      data.width,
      data.height,
      T.RGBAFormat,
      data.type,
    );
    street.colorSpace = data.colorSpace;
    street.flipY = true;
    street.generateMipmaps = true;
    street.minFilter = T.LinearMipmapLinearFilter;
    street.magFilter = T.LinearFilter;
    street.needsUpdate = true;
  }
  const sky = mesh(
    g,
    new T.SphereGeometry(34, 96, 48),
    new T.MeshBasicMaterial({
      map: street,
      side: T.BackSide,
      fog: false,
      color: new T.Color(0.39, 0.46, 0.56),
    }),
    0,
    1.54,
    0,
  );
  sky.scale.x = -1;
  sky.rotation.y = 0.86;
  sky.noShadow = true;
}
export async function makePub(kind, pack) {
  const g = new T.Group(),
    t = await finishes(pack);
  if (kind === "taproom") await night(g, pack);
  if (kind === "tappeople") await crowd(g, pack);
  else
    ({
      taproom: room,
      tapbar: bar,
      taptables: dining,
      taplights: lights,
      taptree: greens,
      tapfoliage: greens,
    })[kind](g, t, kind === "taptree");
  return g;
}



