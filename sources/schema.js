const worlds = [
  {
    id: "temple",
    title: "The Sun Vault",
    type: "Jungle temple",
    duration: 16,
    start: 0,
    accent: "#69cbb3",
    unit: 1,
    objects: {
      lionL: "West guardian",
      lionR: "East guardian",
      lilies: "Water lilies",
      rootsL: "West roots",
      rootsR: "East roots",
      bankL: "Left bank",
      bankR: "Right bank",
      stumpL: "Left stump",
      stumpR: "Right stump",
      pollen: "Pollen",
    },
    lighting: {
      sun: ["Sun strength", 1, 0, 2],
      pan: ["Sun direction", 0, -7, 7],
      altar: ["Altar glow", 1, 0, 4],
      offset: ["Altar position", 0, -0.83, 0.83],
      mist: ["Mist density", 1, 0, 2],
      leaves: ["Transmission", 1, 0, 2],
      water: ["Water surface", 1],
      scatter: ["Scattering", 1],
      bounce: ["Indirect light", 1],
    },
  },
  {
    id: "loft",
    title: "After the Rain",
    type: "City apartment",
    duration: 15,
    start: 16,
    accent: "#e4aa75",
    unit: 0.5,
    objects: {
      mid_century_lounge_chair: "Lounge chair",
      sofa_02: "Sofa",
      side_table_01: "Side table",
      antique_ceramic_vase_01: "Ceramic vase",
      vintage_cabinet_01: "Cabinet",
      potted_plant_01: "Window plant",
      potted_plant_02: "Corner plant",
    },
    lighting: {
      sun: ["Daylight", 1, 0, 1.35],
      ambient: ["Ambient fill", 0.68, 0, 2],
      shafts: ["Window rays", 1, 0, 2.5],
      lamp: ["Reading lamp", 1],
      bounce: ["Indirect light", 1],
    },
  },
  {
    id: "orbit",
    title: "Far Passage",
    type: "Orbital station",
    duration: 24,
    start: 31,
    accent: "#9e98ff",
    unit: 2,
    objects: {
      station: "Space station",
      wheel: "Habitat ring",
      earth: "Earth",
      saturn: "Gas giant",
      stars: "Star field",
    },
    lighting: {
      key: ["Sun strength", 9.3, 0, 20],
      fill: ["Earth fill", 0.59, 0, 3],
      rim: ["Rim light", 1.65, 0, 5],
      bloom: ["Bloom", 1, 0, 3],
      spin: ["Ring speed", 1, -5, 5],
    },
  },
];
const lens = {
  ev: ["Exposure", 0, -3, 3, "EV"],
  zoom: ["Optical zoom", 1, 0.5, 4, "×"],
  focus: ["Focus · 0 auto", 0, 0, 20, "m"],
  truck: ["Truck", 0, -8, 8, "m"],
  lift: ["Lift", 0, -8, 8, "m"],
  dolly: ["Dolly", 0, -12, 12, "m"],
  yaw: ["Yaw", 0, -180, 180, "°"],
  pitch: ["Pitch", 0, -90, 90, "°"],
  roll: ["Roll", 0, -180, 180, "°"],
};
const transform = {
  x: ["X", 0, -1000, 1000],
  y: ["Y", 0, -1000, 1000],
  z: ["Z", 0, -1000, 1000],
  rx: ["X", 0, -360, 360],
  ry: ["Y", 0, -360, 360],
  rz: ["Z", 0, -360, 360],
  scale: ["Scale", 1, 0.01, 10, "×"],
  visible: ["Visible", 1],
};
const surface = {
  metal: ["Metallic", 0, 0, 1],
  rough: ["Roughness", 0.5, 0, 1],
  energy: ["Power", 25, 0, 500],
};
const defaults = (defs) =>
  Object.fromEntries(Object.entries(defs).map(([k, d]) => [k, d[1]]));
function newScene(w) {
  return {
    values: defaults({ ...lens, ...w.lighting }),
    objects: Object.fromEntries(
      Object.keys(w.objects).map((k) => [k, defaults(transform)]),
    ),
    keys: {},
    extras: {},
  };
}
function newProject() {
  return { version: 1, name: "Three Worlds", scenes: worlds.map(newScene) };
}
function evaluate(s, t) {
  const data = {
    values: { ...s.values },
    objects: structuredClone(s.objects),
    extras: s.extras,
  };
  for (const [path, track] of Object.entries(s.keys)) {
    const [id, k] = path.split("."),
      dest = id === "scene" ? data.values : data.objects[id];
    if (!dest || !track.length) continue;
    const i = track.findIndex((f) => f.t >= t);
    if (i <= 0) dest[k] = track[i === 0 ? 0 : track.length - 1].v;
    else {
      const a = track[i - 1],
        b = track[i],
        p = (t - a.t) / (b.t - a.t);
      dest[k] = a.v + (b.v - a.v) * p * p * (3 - 2 * p);
    }
  }
  return data;
}
function validate(p) {
  if (p.version !== 1 || typeof p.name !== "string" || p.scenes?.length !== 3)
    throw Error();
  const fresh = newProject();
  fresh.name = p.name.slice(0, 48);
  for (const [i, w] of worlds.entries()) {
    const a = p.scenes[i],
      s = fresh.scenes[i];
    const def = { scene: { ...lens, ...w.lighting } };
    for (const [id, e] of Object.entries(a.extras)) {
      if (
        !/^add\d+$/.test(id) ||
        !["box", "lamp", "sphere"].includes(e.kind) ||
        typeof e.name !== "string" ||
        !/^#[a-f0-9]{6}$/i.test(a.objects[id].color)
      )
        throw Error();
      s.extras[id] = { name: e.name.slice(0, 35), kind: e.kind };
      s.objects[id] = { color: a.objects[id].color };
    }
    for (const id of Object.keys(s.objects))
      def[id] = s.extras[id] ? { ...transform, ...surface } : transform;
    const safe = (v, d) => {
      if (!Number.isFinite(v) || v < (d[2] ?? 0) || v > (d[3] ?? 1))
        throw Error();
      return v;
    };
    for (const [id, props] of Object.entries(def))
      for (const [k, d] of Object.entries(props)) {
        (id === "scene" ? s.values : s.objects[id])[k] = safe(
          (id === "scene" ? a.values : a.objects[id])[k],
          d,
        );
        const path = id + "." + k,
          frames = a.keys[path];
        if (frames?.length) {
          let last = -1;
          s.keys[path] = frames.map((f) => {
            const t = safe(f.t, ["", 0, 0, w.duration]);
            if (t <= last) throw Error();
            last = t;
            return { t, v: safe(f.v, d) };
          });
        }
      }
  }
  return fresh;
}
