import { pub, makePub, pubTour } from "./pub.js";
import { layout } from "./director.js";
import { lensDefaults } from "./film.js";
import { alpine, retreat, generate, climate } from "./alpine.js";
import * as T from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
window.MeridianGPU = T;
window.packs = {};
export const props = {
  mid_century_lounge_chair: "Lounge chair",
  modern_coffee_table_01: "Coffee table",
  potted_plant_01: "Ficus",
  potted_plant_02: "Houseplant",
  side_table_01: "Side table",
  antique_ceramic_vase_01: "Ceramic vase",
  desk_lamp_arm_01: "Task lamp",
  sofa_02: "Sofa",
  portable_cassette_player: "Cassette deck",
  vintage_cabinet_01: "Cabinet",
};
export const shapes = {
  cube: "Box",
  sphere: "Sphere",
  cylinder: "Cylinder",
  arch: "Arch",
  floor: "Ground",
  torus: "Torus",
  cone: "Cone",
  wall: "Wall",
  terrain: "Terrain",
  lamp: "Point light",
  spot: "Spotlight",
};
export const V = (a) => new T.Vector3(...a);
export const looks = {
  Clay: ["#c58566", 0.75, 0],
  Chalk: ["#eee5d6", 0.86, 0],
  Brass: ["#e6ad59", 0.24, 1],
  Chrome: ["#ecefff", 0.13, 1],
  Lagoon: ["#266966", 0.3, 0.15],
  Oak: ["#ffffff", 0.57, 0, "wood"],
  Plaster: ["#e2dad1", 0.86, 0, "stone"],
  Glass: ["#b3dede", 0.07, 0, null, 0.82],
};
const cache = new Map();
function once(k, get) {
  if (!cache.has(k))
    cache.set(
      k,
      get().catch((e) => {
        cache.delete(k);
        throw e;
      }),
    );
  return cache.get(k);
}
function pack(k) {
  if (
    !Object.hasOwn(props, k) &&
    ![
      "tapstreet",
      "regulars",
      "supper",
      "identities", "lifecast",
      "tapcast",
      "tapsurfaces",
      "cedar",
      "wood",
      "stone",
      "earth",
      "jungle",
      "apartment",
      "station",
    ].includes(k)
  )
    throw Error("Unknown asset");
  return once(
    k,
    () =>
      new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "library/" + k + ".js";
        script.onload = () => resolve(window.packs[k] || window["Pack_" + k]);
        script.onerror = () => reject(Error("Cannot load " + k));
        document.head.append(script);
      }),
  );
}
export function base(name = "Untitled world") {
  return {
    meridian: 2,
    layout: { ...layout },
    film: { ...lensDefaults },
    climate: { ...climate },
    name,
    nodes: [],
    files: {},
    view: { eye: [5, 3.2, 7], aim: [0, 1, 0], fov: 42 },
    env: {
      sky: "#a5bbce",
      sun: "#fff1ce",
      power: 3.7,
      azimuth: 40,
      height: 47,
      fill: 0.65,
      exposure: 1,
      fog: 0,
      shadow: true,
      span: 22,
    },
    path: [],
    duration: 10,
  };
}
export function item(
  kind,
  name,
  p = [0, 0, 0],
  s = [1, 1, 1],
  yaw = 0,
  mat = null,
) {
  return {
    id: crypto.randomUUID(),
    kind,
    name:
      name || props[kind] || shapes[kind] || alpine[kind] || pub[kind] || kind,
    p,
    s,
    r: [0, yaw, 0],
    visible: true,
    mat,
    light: { color: "#ffdcad", power: 45, range: 10 },
  };
}
export function paint(n, key) {
  const [color, rough, metal, tex, glass] = looks[key];
  n.mat = { color, rough, metal, tex, glass: glass || 0, glow: 0, tile: 1 };
}
export const key = (eye, aim, fov = 42) => ({ eye, aim, fov });
export const names = {
  empty: "Blank world",
  culpeper: "The Culpeper",
  kiri: "Kiri • Rain House",
  gallery: "Solstice",
  loft: "After the Rain",
  orbit: "Far Passage",
  temple: "The Sun Vault",
};
export function template(type) {
  const d = base(type === "empty" ? "Untitled world" : names[type]);
  function add(k, p, s, y, m, name) {
    const n = item(k, name, p, s, y);
    if (m) paint(n, m);
    d.nodes.push(n);
    return n;
  }
  if (type === "culpeper") return pubTour(d, add, key);
  if (type === "kiri") {
    retreat(d, add, key);
    return d;
  }
  if (type === "gallery") {
    Object.assign(d.env, {
      sky: "#e6d0ae",
      azimuth: -58,
      height: 34,
      fill: 0.39,
      power: 3.25,
      exposure: 0.84,
    });
    add(
      "floor",
      [0, -0.08, 0],
      [16, 0.16, 12],
      0,
      "Oak",
      "Oak floor",
    ).mat.tile = 5;
    add(
      "wall",
      [0, 3, -3.6],
      [15, 6, 0.2],
      0,
      "Plaster",
      "Gallery wall",
    ).mat.color = "#c6906a";
    for (const x of [-4, 0, 4])
      add("arch", [x, 0, -2], [2, 2, 1.35], 0, "Chalk", "Limestone arch");
    add(
      "cylinder",
      [0, 1.94, -3.37],
      [2.2, 0.09, 2.2],
      0,
      "Brass",
      "Solar disc",
    ).r[0] = 90;
    add(
      "cylinder",
      [0, 0.025, 0.1],
      [4.85, 0.05, 4.85],
      0,
      "Lagoon",
      "Circular rug",
    );
    add("mid_century_lounge_chair", [-0.91, 0.06, 0.42], [1.4, 1.4, 1.4], 27);
    add("mid_century_lounge_chair", [1, 0.06, -0.34], [1.4, 1.4, 1.4], -42);
    add("side_table_01", [0.27, 0.06, 0.78], [0.93, 0.93, 0.93], 0);
    add("antique_ceramic_vase_01", [0.27, 0.57, 0.78], [0.72, 0.72, 0.72]);
    add("potted_plant_01", [-2.53, 0, -0.86], [1.66, 1.66, 1.66]);
    add("potted_plant_02", [2.7, 0, 0.58], [1.68, 1.68, 1.68]);
    d.path = [
      key([-3.5, 1.25, 5.6], [0, 1.06, 0], 39),
      key([0.84, 1.55, 5.9], [0, 1.08, 0], 41),
      key([3.6, 2.17, 3.8], [0, 0.95, 0.1], 38),
    ];
  } else if (type === "loft") {
    add("apartment", [0, 0, 0], undefined, 0, null, "Apartment shell");
    for (const [k, x, z, h, y, s] of [
      ["mid_century_lounge_chair", 0.83, -1.49, 0, -0.86, 0.86],
      ["potted_plant_01", 2.19, -2.34, 0, 0.4, 1.29],
      ["potted_plant_02", -2.19, -2.27, 0, 0.17, 1.17],
      ["side_table_01", 1.86, -0.93, 0, 0.13, 1],
      ["antique_ceramic_vase_01", 1.96, -0.99, 0.551, -0.2, 0.58],
      ["vintage_cabinet_01", -2.61, -0.19, 0, 1.5708, 0.92],
      ["sofa_02", 2.51, 1.39, 0, -1.5708, 1.08],
    ])
      add(k, [x, h, z], [s, s, s], (y * 180) / Math.PI);
    Object.assign(d.env, {
      sky: "#eff7ff",
      fill: 0.78,
      azimuth: 160,
      height: 22,
      power: 4.5,
      span: 12,
    });
    d.path = [
      key([-1.63, 1.26, 2.78], [0.47, 1.1, -1.8], 53),
      key([-0.62, 1.36, 1.35], [0.64, 1.1, -2.1], 58),
      key([0.16, 1.14, 0.61], [0.98, 0.86, -1.7], 49),
    ];
  } else if (type === "orbit") {
    add("station", undefined, undefined, 0, null, "Orbital station");
    add("earth", [-24, -17, -53], [35, 35, 35], 0, null, "Earth");
    add("stars", undefined, undefined, 0, null, "Star field");
    Object.assign(d.env, {
      sky: "#02040b",
      power: 6,
      fill: 0.32,
      azimuth: 122,
      height: 26,
    });
    d.path = [
      key([-6, 2, 18], [-1, 0, 0], 36),
      key([0, 1, 12], [0, 0, 0], 41),
      key([7, 2, 7], [0, 0, 0], 46),
    ];
  } else if (type === "temple") {
    add("jungle", undefined, undefined, 0, null, "Rainforest & ruins");
    for (const dir of [-1, 1]) {
      const side = dir < 0 ? " W" : " E";
      for (const [name, p] of [
        ["Guardian", [3.28 * dir, 2.946, 1.5]],
        ["Roots", [3.56 * dir, -0.135, 8 + dir * 0.38]],
        ["Far roots", [3.17 * dir, -0.14, 13.87]],
        ["Stump", [2.13 * dir, 0.26, 10.7 + dir * 0.57]],
      ]) {
        add("scan:" + name + side, p, undefined, 0, null, name + side);
      }
    }
    add(
      "floor",
      [0, 0.01, 4],
      [32, 0.1, 30],
      0,
      "Lagoon",
      "Still pool",
    ).mat.rough = 0.14;
    add("lamp", [0, 3.24, -3.1], undefined, 0, null, "Altar fire").light = {
      color: "#ff8126",
      power: 92,
      range: 5,
    };
    Object.assign(d.env, {
      sky: "#769f93",
      sun: "#ffe5ad",
      power: 6,
      fill: 0.26,
      azimuth: -43,
      height: 53,
      span: 35,
      fog: 0.033,
    });
    d.path = [
      key([-0.8, 0.55, 16], [0, 1.7, 0], 46),
      key([0.5, 2, 11], [0, 3.2, 0], 52),
      key([0, 3, 6], [0, 3.9, -2], 47),
    ];
  }
  if (d.path.length) d.view = structuredClone(d.path[1]);
  return d;
}
const material = () =>
  new T.MeshStandardMaterial({ color: 0xd5d9df, roughness: 0.55 });
export async function create(kind, files, batch = {}) {
  if (Object.hasOwn(pub, kind)) return makePub(kind, pack);
  if (Object.hasOwn(alpine, kind))
    return generate(kind, pack, batch.layout || layout);
  if (Object.hasOwn(props, kind) || files[kind]) {
    const source = await once("model" + kind, async () => {
      const data = files[kind];
      if (data?.ext === "obj") {
        const obj = new OBJLoader().parse(
          new TextDecoder().decode(decode(data.data)),
        );
        if (!obj.children.length) throw Error("No OBJ geometry found");
        return obj;
      }
      const gltf = data ? decode(data.data) : await pack(kind);
      return (await new GLTFLoader().parseAsync(gltf, "")).scene;
    });
    return clone(source);
  }
  const g = new T.Group();
  if (kind === "jungle" || kind.startsWith("scan:")) {
    if (!batch.parts?.has(kind)) {
      const main = new T.Group(),
        parts = new Map();
      const mod = await pack("jungle");
      await mod.make(main, { value: 0 });
      main.traverse((o) => {
        o.layers.set(0);
        o.customDepthMaterial = undefined;
        o.onBeforeRender = () => {};
        if (o.material?.isShaderMaterial) o.material = material();
      });
      for (const c of [...main.children])
        if (c.scanPages && c.scale.x > 0.9) {
          main.remove(c);
          c.position.set(0, 0, 0);
          parts.set("scan:" + c.name, c);
        }
      parts.set("jungle", main);
      batch.parts = parts;
    }
    const part = batch.parts.get(kind);
    if (!part) throw Error("Missing scan " + kind);
    batch.parts.delete(kind);
    return part;
  }
  if (["apartment", "station"].includes(kind)) {
    const mod = await pack(kind);
    await mod.make(g, { value: 0 });
    g.traverse((o) => {
      o.layers.set(0);
      if (o.isMesh) {
        o.customDepthMaterial = undefined;
        o.onBeforeRender = () => {};
        if (o.material?.isShaderMaterial) o.material = material();
      }
    });
    return g;
  }
  if (kind === "stars") {
    const xyz = [];
    for (let i = 0; i < 6500; i++)
      xyz.push(
        ...new T.Vector3().randomDirection().multiplyScalar(480).toArray(),
      );
    return new T.Points(
      new T.BufferGeometry().setAttribute(
        "position",
        new T.Float32BufferAttribute(xyz, 3),
      ),
      new T.PointsMaterial({
        size: 1.1,
        sizeAttenuation: false,
        color: 0xb4ccff,
      }),
    );
  }
  if (kind === "lamp" || kind === "spot") {
    const light =
      kind === "lamp"
        ? new T.PointLight()
        : new T.SpotLight(0xffffff, 50, 10, 0.57, 0.44);
    if (light.target) {
      light.target.position.set(0, -1, 0);
      light.add(light.target);
    }
    g.add(light);
    return g;
  }
  let geo,
    mat = material();
  switch (kind) {
    case "terrain": {
      geo = new T.PlaneGeometry(20, 20, 128, 128).rotateX(-Math.PI / 2);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          z = p.getZ(i);
        p.setY(
          i,
          0.45 * Math.sin(x * 0.65) * Math.cos(z * 0.74) +
            0.18 * Math.sin(z * 1.6 + x) +
            0.04 * Math.cos(x * 4 + z * 3),
        );
      }
      geo.computeVertexNormals();
      break;
    }
    case "arch": {
      const a = new T.Shape();
      a.moveTo(-1, 0);
      a.lineTo(-1, 2.5);
      a.lineTo(1, 2.5);
      a.lineTo(1, 0);
      a.lineTo(0.78, 0);
      a.absarc(0, 1.24, 0.78, 0, Math.PI, false);
      a.lineTo(-0.78, 0);
      a.closePath();
      geo = new T.ExtrudeGeometry(a, {
        depth: 0.42,
        bevelThickness: 0.014,
        bevelSize: 0.012,
        bevelSegments: 3,
        curveSegments: 48,
      });
      break;
    }
    case "earth":
    case "sphere":
      geo = new T.SphereGeometry(0.5, 72, 48);
      if (kind === "earth") {
        mat.map = await texture(await pack("earth"), true);
        mat.color.set(0xffffff);
      }
      break;
    case "torus":
      geo = new T.TorusGeometry(0.4, 0.1, 32, 80);
      break;
    case "cone":
      geo = new T.ConeGeometry(0.5, 1, 60);
      break;
    case "cylinder":
      geo = new T.CylinderGeometry(0.5, 0.5, 1, 72);
      break;
    default:
      geo = new RoundedBoxGeometry(1, 1, 1, 2, 0.012);
  }
  return new T.Mesh(geo, mat);
}
export function decode(data) {
  return Uint8Array.fromBase64(data.slice(data.indexOf(",") + 1)).buffer;
}
export async function texture(url, srgb = false) {
  const tex = await new T.TextureLoader().loadAsync(url);
  tex.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}
export async function maps(m, files) {
  const arr =
    m.tex && ["wood", "stone"].includes(m.tex) ? [...(await pack(m.tex))] : [];
  for (const [i, k] of ["base", "normal", "roughness"].entries())
    if (files[m[k]]) arr[i] = files[m[k]].data;
  return Promise.all(arr.map((url, i) => (url ? texture(url, i === 0) : null)));
}
