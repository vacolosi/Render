import { sweep } from "./sweep.js";
import { pub } from "./pub.js";
import {
  shots,
  design,
  field,
  connectFields,
  layout,
  settings,
} from "./director.js";
import { listen, monitor } from "./rain.js";
import { alpine, season, skies } from "./alpine.js";
import { engine } from "./engine.js";
import {
  template,
  names,
  props,
  shapes,
  looks,
  item,
  paint,
  base,
} from "./worlds.js";
import { download, readFile, validate, store, restore } from "./io.js";
import { exportShot } from "./export.js";
const $ = (id) => document.getElementById(id),
  all = (q) => [...document.querySelectorAll(q)],
  one = (q) => document.querySelector(q);
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const svg = (n) => icons[n] || "",
  btn = (n, label, attrs = "") =>
    '<button title="' + label + '" ' + attrs + ">" + svg(n) + "</button>";
document.body.innerHTML = document.body.innerHTML.replace(
  /@([A-Za-z0-9]+)/g,
  (_, k) => svg(k),
);
let api,
  d,
  active = "",
  tab = "models",
  mode = "translate",
  busy = true,
  time = 0,
  playing = false,
  epoch = 0,
  frame = -1,
  tempView = null,
  edit = null,
  timer,
  autosave,
  locked = false,
  textureKey,
  rendering = false;
const sets = {
  ...alpine,
  station: "Orbital station",
  earth: "Earth",
  apartment: "Loft shell",
  jungle: "Rainforest",
  stars: "Star field",
};
const selections = new WeakMap(),
  undo = [],
  redo = [],
  selected = () => d.nodes.find((n) => n.id === active),
  light = (n) => ["lamp", "spot"].includes(n?.kind);
const fmt = (v) => +v.toFixed(3);
const dialog = one("dialog");
function toast(msg) {
  $("toast").hidden = false;
  $("toast").textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => ($("toast").hidden = true), 3900);
}
function modal(title, body) {
  if (dialog.open) dialog.close();
  one("dialog span").textContent = title;
  $("content").innerHTML = body;
  dialog.showModal();
}
$("close").onclick = () => dialog.close();
function loading(text) {
  busy = !!text;
  document.body.classList.toggle("busy", busy);
  $("loading").hidden = !busy;
  $("loading").textContent = text || "";
}
function snapshot() {
  const { files, ...data } = d;
  const entry = { ...structuredClone(data), files: { ...files } };
  selections.set(entry, active);
  return entry;
}
function controls() {
  $("undo").disabled = !undo.length;
  $("redo").disabled = !redo.length;
  $("delete").disabled = $("copy").disabled = $("frame").disabled = !selected();
  $("showGrid").classList.toggle("on", !!d.grid);
  all("[data-mode]").forEach((b) =>
    b.classList.toggle("on", mode === b.dataset.mode),
  );
  $("play").disabled = $("scrub").disabled = d.path.length < 2;
}
function save() {
  controls();
  $("status").textContent = "Saving…";
  clearTimeout(autosave);
  autosave = setTimeout(async () => {
    try {
      await store(d);
      $("status").textContent = "Saved locally";
    } catch {
      $("status").textContent = "Save a file";
    }
  }, 240);
  document.title = d.name + " • Meridian Studio";
}
function remember() {
  undo.push(snapshot());
  if (undo.length > 42) undo.shift();
  redo.length = 0;
}
async function update(label, fn) {
  if (busy) return;
  stop();
  remember();
  loading(label);
  try {
    await fn();
    await api.sync(d);
  } catch (e) {
    console.error(e);
    d = undo.pop();
    active = "";
    await api.sync(d);
    toast(e.message);
  } finally {
    loading();
    refresh();
  }
}
async function travel(from, to) {
  if (busy || !from.length) return;
  stop();
  to.push(snapshot());
  d = from.pop();
  active = selections.get(d) || "";
  loading("Restoring world…");
  try {
    await api.sync(d);
  } finally {
    loading();
    refresh();
  }
}
function refresh() {
  if (!selected()) active = "";
  $("title").value = d.name;
  api.view(d.view);
  api.spline(d.path, d.guide);
  api.select(active, mode);
  api.clean(false);
  tree();
  inspector();
  shelf();
  transport();
  save();
}
function reset(data) {
  return update("Building world…", () => {
    d = data;
    time = 0;
    frame = -1;
    active = "";
    tab = "models";
    $("find").value = $("query").value = "";
  });
}
function templates() {
  modal(
    "New world",
    '<div class="templates">' +
      Object.entries(names)
        .map(
          ([k, name]) =>
            '<button data-template="' +
            k +
            '">' +
            (k === "empty"
              ? '<div class="grow"></div>' +
                svg("Plus") +
                '<div class="grow"></div>'
              : '<img src="media/' + k + '.jpg">') +
            name +
            "</button>",
        )
        .join("") +
      "</div><p>Starting a world replaces the local autosave. Save a project file first to keep a separate copy. Undo works until reload.</p>",
  );
  all("[data-template]").forEach(
    (b) =>
      (b.onclick = () => {
        dialog.close();
        const next = template(b.dataset.template);
        next.grid = b.dataset.template === "empty";
        reset(next);
      }),
  );
}
$("new").onclick = templates;
$("title").onchange = (e) => {
  remember();
  d.name = e.target.value.trim() || "Untitled";
  e.target.value = d.name;
  save();
};
$("undo").onclick = () => travel(undo, redo);
$("redo").onclick = () => travel(redo, undo);
$("save").onclick = () =>
  download(
    new Blob([JSON.stringify(d)], { type: "application/json" }),
    d.name + ".world.json",
  );
$("open").onclick = () => $("project").click();
$("project").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const doc = JSON.parse(await file.text());
    if (doc.version === 1)
      return toast("Open this .meridian.json in Sequence.");
    await reset(validate(doc));
  } catch (err) {
    toast(err.message);
  }
};
function tree() {
  $("count").textContent = d.nodes.length;
  $("tree").innerHTML =
    '<div data-id="" class="row special ' +
    (!active ? "active" : "") +
    '">' +
    svg("Sun") +
    "World settings</div>" +
    d.nodes
      .filter((n) =>
        n.name.toLowerCase().includes($("find").value.toLowerCase()),
      )
      .map(
        (n) =>
          '<div data-id="' +
          n.id +
          '" class="row ' +
          (n.id === active ? "active " : "") +
          (n.visible ? "" : "dim") +
          '">' +
          svg(
            light(n) || n.kind === "beacon"
              ? "Lightbulb"
              : ["terrain", "mountains"].includes(n.kind)
                ? "Mountain"
                : ["grove", "momiji", "garden"].includes(n.kind)
                  ? "TreePine"
                  : "Box",
          ) +
          "<span>" +
          esc(n.name) +
          "</span>" +
          btn(n.visible ? "Eye" : "EyeOff", "Toggle visibility") +
          "</div>",
      )
      .join("");
}
function select(id) {
  stop();
  active = id || "";
  api.select(active, mode);
  tree();
  controls();
  inspector();
  one(".row.active")?.scrollIntoView({ block: "nearest" });
}
$("tree").onclick = (e) => {
  const row = e.target.closest(".row");
  if (!row) return;
  const id = row.dataset.id;
  if (e.target.closest("button")) {
    remember();
    const n = d.nodes.find((n) => n.id === id);
    n.visible = !n.visible;
    api.apply(n);
    api.select(active);
    tree();
    save();
  } else select(id);
};
$("tree").ondblclick = (e) => {
  if (e.target.closest("[data-id]")) focus();
};
$("find").oninput = tree;
$("world").onclick = () => select("");
$("delete").onclick = () => {
  if (selected())
    update("Removing object…", () => {
      d.nodes = d.nodes.filter((n) => n.id !== active);
      active = "";
    });
};
$("copy").onclick = () => {
  if (selected())
    update("Duplicating…", () => {
      const n = structuredClone(selected());
      n.id = crypto.randomUUID();
      n.name += " copy";
      n.p[0] += 0.6;
      d.nodes.push(n);
      active = n.id;
    });
};
function focus() {
  if (!selected()) return;
  stop();
  api.focus(active);
  capture();
}
$("frame").onclick = focus;
function tool(m) {
  mode = m;
  api.select(active, m);
  controls();
}
all("[data-mode]").forEach((b) => (b.onclick = () => tool(b.dataset.mode)));
$("showGrid").onclick = () => {
  d.grid = !d.grid;
  api.grid.visible = d.grid;
  api.draw();
  save();
};
$("big").onclick = () => {
  const on = document.body.classList.toggle("focus");
  $("big").innerHTML = svg(on ? "Minimize" : "Maximize");
};
$("space").onclick = () => {
  const local = api.gizmo.space === "world";
  api.gizmo.setSpace(local ? "local" : "world");
  $("space").innerHTML = svg("Globe") + (local ? " Local" : " World");
};
$("snap").onclick = () => {
  const on = $("snap").classList.toggle("on");
  api.gizmo.setTranslationSnap(on ? 0.25 : null);
  api.gizmo.setScaleSnap(on ? 0.25 : null);
  api.gizmo.setRotationSnap(on ? Math.PI / 12 : null);
};
function prop(k, label, v, min, max, step = 0.01) {
  const attr = ' data-field="' + k + '" aria-label="' + label + '"';
  let input;
  if (typeof v === "boolean")
    input = '<input type="checkbox" ' + attr + (v ? " checked" : "") + ">";
  else if (typeof v === "string")
    input = '<input type="color" ' + attr + ' value="' + v + '">';
  else {
    const a =
      attr +
      ' min="' +
      min +
      '" max="' +
      max +
      '" step="' +
      step +
      '" value="' +
      fmt(v) +
      '"';
    input =
      '<input type="range" ' +
      a +
      ' style="--v:' +
      (100 * (v - min)) / (max - min) +
      '%"><input type="number" ' +
      a +
      ">";
  }
  return '<div class="prop"><label>' + label + "</label>" + input + "</div>";
}
const group = (name, icon, content, extra = "") =>
  '<div class="group">' +
  svg(icon) +
  name +
  '<div class="grow"></div>' +
  extra +
  '</div><div class="fields">' +
  content +
  "</div>";
function inspector() {
  const n = selected(),
    e = d.env;
  let html = "";
  if (!n) {
    html =
      '<div class="title">' +
      svg("Globe") +
      "World settings</div>" +
      group(
        "Atmosphere",
        "Mountain",
        '<div class="skies">' +
          Object.keys(skies)
            .map((k) => '<button data-sky="' + k + '">' + k + "</button>")
            .join("") +
          "</div>" +
          prop("climate.rain", "Rain", d.climate.rain, 0, 1) +
          prop("climate.wind", "Wind", d.climate.wind, 0, 1.5) +
          prop("climate.steam", "Steam", d.climate.steam, 0, 1) +
          prop("climate.cloud", "Valley mist", d.climate.cloud, 0, 1) +
          prop("climate.wet", "Wet stone", d.climate.wet, 0, 1) +
          prop("climate.speed", "Time scale", d.climate.speed, 0, 2) +
          '<label class="prop">End weather<select id="transition" title="Blend to this preset over the camera path">' +
          ["hold", ...Object.keys(skies)]
            .map(
              (k) =>
                "<option " +
                (k === d.transition ? "selected" : "") +
                ' value="' +
                k +
                '">' +
                (k === "hold" ? "No change" : k) +
                "</option>",
            )
            .join("") +
          "</select></label>",
      ) +
      (api.renderer.backend.isWebGPUBackend
        ? group(
            "Cinematic rendering",
            "Aperture",
            prop("film.enabled", "Film pass", d.film.enabled) +
              prop("film.contact", "Contact AO", d.film.contact, 0, 1) +
              (d.nodes.some(n=>n.kind==="taproom") ? prop("film.indirect","Pub indirect",d.film.indirect ?? 1.5,0,3) : "") +
              prop("film.bounce", "Screen bounce", d.film.bounce, 0, 2) +
              prop("film.glow", "Halation", d.film.glow, 0, 0.7) +
              prop("film.warmth", "Warmth", d.film.warmth, -1, 1) +
              prop("film.vignette", "Vignette", d.film.vignette, 0, 0.8) +
              prop("film.blur", "Lens blur", d.film.blur, 0, 5) +
              prop("film.focus", "Focus · 0 auto", d.film.focus, 0, 80, 0.1),
          )
        : "") +
      group(
        "Environment",
        "Sun",
        prop("env.sky", "Background", e.sky) +
          prop("env.exposure", "Exposure", e.exposure, 0.05, 4) +
          prop("env.fill", "Studio fill", e.fill, 0, 3) +
          prop("env.fog", "Haze", e.fog, 0, 0.18, 0.001) +
          '<button data-action="probe" title="Capture local reflections at the current camera">' +
          svg("Orbit") +
          (d.probe ? "Recapture reflections" : "Capture reflections") +
          "</button>" +
          (d.probe
            ? '<button data-action="studio">Restore studio reflections</button>'
            : ""),
      ) +
      group(
        "Sun & shadows",
        "Lightbulb",
        prop("env.sun", "Sun color", e.sun) +
          prop("env.power", "Intensity", e.power, 0, 15) +
          prop("env.azimuth", "Azimuth °", e.azimuth, -180, 180, 1) +
          prop("env.height", "Elevation °", e.height, 1, 90, 1) +
          prop("env.shadow", "Cast shadows", e.shadow) +
          prop("env.span", "Coverage", e.span, 4, 110, 1),
      ) +
      group(
        "Lens",
        "Camera",
        prop("view.fov", "Field of view", api.camera.fov, 5, 140, 0.5) +
          '<button data-action="camera">' +
          svg("Plus") +
          " Add camera point</button>",
      );
  } else {
    html =
      '<div class="title">' +
      svg(light(n) ? "Lightbulb" : "Box") +
      '<input id="rename" maxlength="70" aria-label="Object name" value="' +
      esc(n.name) +
      '"></div>';
    html += group(
      "Transform",
      "Move",
      ["p", "r", "s"]
        .map(
          (k, i) =>
            '<div class="fieldname">' +
            ["Position", "Rotation °", "Scale"][i] +
            (i === 2
              ? btn(
                  "Link",
                  "Link scale axes",
                  'id="lock" class="' + (locked ? "on" : "") + '"',
                )
              : "") +
            '</div><div class="xyz">' +
            n[k]
              .map(
                (v, j) =>
                  "<label>" +
                  "XYZ"[j] +
                  '<input type="number" data-field="' +
                  k +
                  "." +
                  j +
                  '" value="' +
                  fmt(v) +
                  '" step="' +
                  (i === 1 ? 1 : 0.01) +
                  '"></label>',
              )
              .join("") +
            "</div>",
        )
        .join(""),
      btn("RotateCcw", "Reset transform", 'data-action="zero"'),
    );
    if (light(n))
      html += group(
        "Emitter",
        "Lightbulb",
        prop("light.color", "Color", n.light.color) +
          prop("light.power", "Intensity", n.light.power, 0, 800, 0.5) +
          prop("light.range", "Distance", n.light.range, 0, 100) +
          (n.kind === "spot"
            ? prop("light.angle", "Cone °", n.light.angle ?? 38, 8, 84, 1) +
              prop("light.shadow", "Shadows", !!n.light.shadow)
            : ""),
      );
    else if (n.kind !== "stars" && !pub[n.kind] && !alpine[n.kind]) {
      const m = n.mat;
      html += group(
        "Material",
        "SwatchBook",
        !m
          ? '<p>Using the original surfaces. Choose a preset or create a material for this object.</p><button data-action="custom">Create material</button>'
          : prop("mat.color", "Base color", m.color) +
              prop("mat.rough", "Roughness", m.rough, 0, 1) +
              prop("mat.metal", "Metallic", m.metal, 0, 1) +
              prop("mat.glass", "Transmission", m.glass, 0, 1) +
              prop("mat.glow", "Emission", m.glow, 0, 10) +
              prop("mat.tile", "UV repeat", m.tile, 0.05, 20, 0.05) +
              ["base", "normal", "roughness"]
                .map(
                  (k, i) =>
                    '<div class="prop"><label>' +
                    ["Albedo", "Normal", "Roughness"][i] +
                    '</label><button data-map="' +
                    k +
                    '">' +
                    (m[k] ? "Replace" : m.tex ? "Override" : "Load") +
                    " " +
                    svg("Upload") +
                    "</button>" +
                    (m[k]
                      ? btn("X", "Clear texture", 'data-clear="' + k + '"')
                      : "") +
                    "</div>",
                )
                .join(""),
        btn("RotateCcw", "Restore original surfaces", 'data-action="original"'),
      );
      html +=
        '<div class="fields"><button data-action="materials">' +
        svg("Palette") +
        " Browse materials</button></div>";
    }
  }
  $("props").innerHTML = html;
  if (n)
    $("rename").onchange = (e) => {
      remember();
      n.name = e.target.value.trim() || "Object";
      tree();
      save();
    };
  if ($("lock"))
    $("lock").onclick = () =>
      $("lock").classList.toggle("on", (locked = !locked));
}
function syncFields() {
  const n = selected();
  all("[data-field]").forEach((a) => {
    const [k, j] = a.dataset.field.split("."),
      v = (["view", "film", "env", "climate"].includes(k) ? d : n)?.[k]?.[j];
    if (typeof v !== "number") return;
    if (a !== document.activeElement) a.value = fmt(v);
    if (a.type === "range")
      a.style.setProperty("--v", (100 * (v - a.min)) / (a.max - a.min) + "%");
  });
}
$("props").oninput = (e) => {
  if (e.target.id === "transition") {
    stop();
    remember();
    d.transition = e.target.value;
    save();
    return;
  }
  const a = e.target;
  if (!a.dataset.field) return;
  if (a.type === "number" && !Number.isFinite(a.valueAsNumber)) return;
  stop();
  if (edit !== a) {
    remember();
    edit = a;
  }
  const n = selected(),
    [k, j] = a.dataset.field.split("."),
    v =
      a.type === "color"
        ? a.value
        : a.type === "checkbox"
          ? a.checked
          : Math.max(
              a.min || -100000,
              Math.min(a.max || 100000, a.valueAsNumber),
            );
  if (k === "view") {
    d.view.fov = v;
    api.view(d.view);
  } else if (k === "film") {
    d.film[j] = v;
    api.draw();
  } else if (k === "climate") {
    d.climate[j] = v;
    api.animate(api.elapsed);
    api.draw();
  } else if (k === "env") {
    d.env[j] = v;
    api.light(d.env);
  } else {
    if (k === "s" && locked) {
      const factor = v / (n.s[j] || 1);
      n.s = n.s.map((x) => x * factor);
    }
    n[k][j] = v;
    api.apply(n);
  }
  syncFields();
  save();
};
$("props").addEventListener("change", () => {
  edit = null;
});
$("props").onfocusout = () => {
  edit = null;
  queueMicrotask(syncFields);
};
function mat(key, id = active) {
  const n = d.nodes.find((x) => x.id === id);
  if (!n || light(n) || n.kind === "stars" || pub[n.kind] || alpine[n.kind])
    return toast("Select a mesh first.");
  select(id);
  remember();
  if (key) paint(n, key);
  else n.mat = null;
  api.apply(n);
  inspector();
  save();
}
$("props").onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const { action, map, clear } = b.dataset,
    n = selected();
  if (b.dataset.sky) {
    stop();
    remember();
    season(d, b.dataset.sky);
    api.light(d.env);
    api.animate(api.elapsed);
    inspector();
    save();
    return;
  }
  if (map) {
    textureKey = map;
    $("image").click();
  }
  if (clear) {
    remember();
    delete n.mat[clear];
    api.apply(n);
    inspector();
    save();
  }
  if (action === "probe" || action === "studio") {
    const pos = action === "probe" ? api.read().eye : null;
    remember();
    try {
      api.reflections(pos);
      d.probe = pos;
      inspector();
      save();
    } catch (error) {
      console.error(error);
      toast("Reflection capture failed");
      api.reflections(null);
      d.probe = null;
    }
  }
  if (action === "materials") switchTab("materials");
  if (action === "camera") addPoint();
  if (action === "custom") mat("Chalk");
  if (action === "original") mat(null);
  if (action === "zero") {
    remember();
    Object.assign(n, { p: [0, 0, 0], s: [1, 1, 1], r: [0, 0, 0] });
    api.apply(n);
    syncFields();
    save();
  }
};
$("image").onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  await update("Reading texture…", async () => {
    const file = await readFile(f),
      img = new Image();
    img.src = file.data;
    await img.decode();
    const k = crypto.randomUUID();
    d.files[k] = file;
    selected().mat[textureKey] = k;
  });
};
function switchTab(k) {
  tab = k;
  $("query").value = "";
  shelf();
  $("shelf").scrollLeft = 0;
}
all("[data-tab]").forEach((b) => (b.onclick = () => switchTab(b.dataset.tab)));
$("add").onclick = () => switchTab("build");
$("path").onclick = () => switchTab("camera");
$("query").oninput = shelf;
function shelf() {
  const camera = tab === "camera",
    box = $("shelf");
  all("[data-tab]").forEach((b) =>
    b.classList.toggle("on", b.dataset.tab === tab),
  );
  $("query").parentElement.hidden = camera;
  $("import").hidden = camera;
  box.className = camera ? "camera" : "";
  if (camera) {
    box.innerHTML =
      '<div class="flex"><button class="primary" data-cam="new">' +
      svg("Plus") +
      ' Add view</button><label>Duration <input id="duration" type="number" min="1" max="180" step=".5" value="' +
      d.duration +
      '"> s</label><button data-cam="ease" class="' +
      (d.ease ? "on" : "") +
      '">Ease</button><button data-cam="guide" class="' +
      (d.guide ? "on" : "") +
      '">' +
      svg("Spline") +
      ' Show spline</button><span class="type">Orbit to compose · Capture two or more views</span></div><div class="keys">' +
      d.path
        .map(
          (k, i) =>
            '<div class="keybox ' +
            (frame === i ? "on" : "") +
            '" data-index="' +
            i +
            '"><button data-cam="goto">' +
            svg("Camera") +
            " View " +
            (i + 1) +
            " · " +
            fmt(k.fov) +
            '°</button><div class="flex">' +
            btn("ChevronLeft", "Move earlier", 'data-cam="left"') +
            btn("SquarePen", "Edit point coordinates", 'data-cam="edit"') +
            btn("Replace", "Replace with viewport", 'data-cam="replace"') +
            btn("Trash2", "Remove view", 'data-cam="remove"') +
            btn("ChevronRight", "Move later", 'data-cam="right"') +
            "</div></div>",
        )
        .join("") +
      "</div>";
    $("duration").onchange = (e) => {
      stop();
      remember();
      d.duration = Math.max(1, Math.min(180, +e.target.value || 10));
      shelf();
      transport();
      save();
    };
    return;
  }
  const library =
    tab === "build"
      ? shapes
      : tab === "materials"
        ? Object.fromEntries(Object.keys(looks).map((k) => [k, k]))
        : {
            ...Object.fromEntries(
              Object.entries(d.files)
                .filter(([, f]) => ["glb", "gltf", "obj"].includes(f.ext))
                .map(([id, f]) => [id, f.name]),
            ),
            ...props,
            ...sets,
          };
  box.innerHTML =
    Object.entries(library)
      .filter(([, name]) =>
        name.toLowerCase().includes($("query").value.toLowerCase()),
      )
      .map(([k, name]) => {
        const preview =
          Object.hasOwn(sets, k) && !Object.hasOwn(alpine, k)
            ? '<img draggable="false" src="media/' +
              {
                apartment: "loft",
                jungle: "temple",
                earth: "orbit",
                stars: "orbit",
                station: "orbit",
              }[k] +
              '.jpg">'
            : tab === "materials"
              ? '<div class="swatch"><i style="--tone:' +
                looks[k][0] +
                '"></i></div>'
              : d.files[k] || ["lamp", "spot"].includes(k)
                ? '<div class="swatch">' +
                  svg(d.files[k] ? "Boxes" : "Lightbulb") +
                  "</div>"
                : '<img draggable="false" src="thumbs/' + k + '.jpg">';
        return (
          '<button class="card" draggable="true" data-key="' +
          k +
          '" title="' +
          esc(name) +
          '">' +
          preview +
          "<span>" +
          esc(name) +
          "</span></button>"
        );
      })
      .join("") || "<p>No matching assets</p>";
}
function place(kind, point) {
  const pos = point || [0, 0, 0];
  const [s, h] = {
    wall: [[4, 3, 0.14], 1.5],
    floor: [[10, 0.14, 10], -0.07],
    terrain: [[1, 1, 1], 0],
    arch: [[1, 1, 1], 0],
    lamp: [[1, 1, 1], 2.5],
    spot: [[1, 1, 1], 3],
  }[kind] || [[1, 1, 1], Object.hasOwn(shapes, kind) ? 0.5 : 0];
  const n = item(
    kind,
    d.files[kind]?.name || sets[kind],
    [pos[0], h, pos[2]],
    s,
  );
  if (Object.hasOwn(shapes, kind) && !light(n))
    paint(n, kind === "terrain" ? "Lagoon" : "Chalk");
  d.nodes.push(n);
  active = n.id;
  $("find").value = "";
  mode = "translate";
}
async function insert(kind, p) {
  await update("Loading asset…", () => place(kind, p));
  one(".row.active")?.scrollIntoView({ block: "nearest" });
}
async function importFiles(files, p) {
  if (!files.length) return;
  await update("Importing geometry…", async () => {
    let i = 0;
    for (const f of files) {
      const k = crypto.randomUUID(),
        data = await readFile(f);
      if (!["obj", "glb", "gltf"].includes(data.ext))
        throw Error("Load image maps in the material inspector.");
      d.files[k] = data;
      place(k, [(p?.[0] || 0) + i++ * 1.4, 0, p?.[2] || 0]);
    }
    tab = "models";
  });
  if (!p && selected()) focus();
}
$("import").onclick = () => $("source").click();
$("source").onchange = (e) => {
  importFiles([...e.target.files]);
  e.target.value = "";
};
$("shelf").ondragstart = (e) => {
  const key = e.target.closest(".card")?.dataset.key;
  if (key) e.dataTransfer.setData("meridian/asset", key);
};
$("view").ondragover = (e) => {
  e.preventDefault();
  $("view").classList.add("drop");
};
$("view").ondragleave = () => $("view").classList.remove("drop");
$("view").ondrop = (e) => {
  e.preventDefault();
  $("view").classList.remove("drop");
  const p = api.pick(e.clientX, e.clientY, true),
    k = e.dataTransfer.getData("meridian/asset");
  if (e.dataTransfer.files.length)
    return importFiles([...e.dataTransfer.files], p);
  if (Object.hasOwn(looks, k))
    return mat(k, api.pick(e.clientX, e.clientY) || active);
  if (
    Object.hasOwn(shapes, k) ||
    Object.hasOwn(props, k) ||
    Object.hasOwn(sets, k) ||
    Object.hasOwn(d.files, k)
  )
    insert(k, p);
};
$("shelf").onwheel = (e) => {
  if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && e.target.type !== "number") {
    $("shelf").scrollLeft += e.deltaY;
    e.preventDefault();
  }
};
$("shelf").onclick = (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const { key, cam } = btn.dataset;
  if (key) return tab === "materials" ? mat(key) : insert(key);
  if (cam === "new") return addPoint();
  if (!cam) return;
  const i = +btn.closest("[data-index]")?.dataset.index;
  if (cam === "edit") {
    stop();
    const point = d.path[i];
    modal(
      "Edit camera point " + (i + 1),
      ["eye", "aim"]
        .map(
          (k) =>
            "<strong>" +
            (k === "eye" ? "Camera position" : "Look at") +
            '</strong><div class="xyz">' +
            point[k]
              .map(
                (v, j) =>
                  "<label>" +
                  "XYZ"[j] +
                  '<input data-vec="' +
                  k +
                  '" type="number" step=".01" value="' +
                  v +
                  '"></label>',
              )
              .join("") +
            "</div>",
        )
        .join("") +
        '<label>Field of view ° <input id="lens" type="number" min="5" max="140" value="' +
        point.fov +
        '"></label><button id="applyPoint">Apply view</button>',
    );
    $("applyPoint").onclick = () => {
      const coords = (k) =>
        all('[data-vec="' + k + '"]').map((a) => a.valueAsNumber);
      const v = {
        eye: coords("eye"),
        aim: coords("aim"),
        fov: $("lens").valueAsNumber,
      };
      if (
        ![...v.eye, ...v.aim, v.fov].every(Number.isFinite) ||
        v.fov < 5 ||
        v.fov > 140 ||
        v.eye.every((n, j) => v.aim[j] === n)
      ) {
        $("applyPoint").textContent = "Check coordinates and lens (5° to 140°)";
        return;
      }
      remember();
      d.path[i] = v;
      dialog.close();
      api.view(v);
      capture();
      frame = i;
      changedPath();
    };
    return;
  }
  if (cam === "replace") {
    remember();
    d.path[i] = api.read();
    stop();
    frame = i;
  } else {
    stop();
    if (cam === "goto") {
      api.view(d.path[i]);
      capture();
      frame = i;
      shelf();
      return;
    }
    remember();
    if (cam === "ease") d.ease = !d.ease;
    if (cam === "guide") d.guide = !d.guide;
    if (cam === "remove") {
      d.path.splice(i, 1);
      frame = -1;
    }
    if (cam === "left" || cam === "right") {
      frame = Math.max(
        0,
        Math.min(d.path.length - 1, i + (cam === "left" ? -1 : 1)),
      );
      d.path.splice(frame, 0, d.path.splice(i, 1)[0]);
    }
  }
  changedPath();
};
function addPoint() {
  const v = api.read();
  stop();
  remember();
  d.path.push(v);
  frame = d.path.length - 1;
  tab = "camera";
  changedPath();
  $("shelf").scrollLeft = $("shelf").scrollWidth;
}
function changedPath() {
  time = 0;
  api.spline(d.path, d.guide);
  shelf();
  transport();
  save();
}
function capture() {
  if (playing) return;
  tempView = null;
  api.clean(false);
  d.view = api.read();
  frame = -1;
  syncFields();
  save();
}
function transport() {
  $("scrub").value = time;
  $("scrub").style.setProperty("--v", time * 100 + "%");
  one("output").textContent = (time * d.duration).toFixed(2) + "s";
  $("play").innerHTML = svg(playing ? "Pause" : "Play");
}
function stop() {
  playing = false;
  if (tempView) {
    api.view(tempView);
    tempView = null;
    api.clean(false);
  }
  transport();
}
function preview(f) {
  if (!tempView) {
    tempView = api.read();
    api.clean(true);
  }
  time = f;
  api.seek(f);
  transport();
}
$("play").onclick = () => {
  if (playing) {
    playing = false;
    transport();
    return;
  }
  if (time >= 1) time = 0;
  playing = true;
  epoch = performance.now() - d.duration * time * 1000;
  preview(time);
};
$("start").onclick = () => {
  stop();
  time = 0;
  if (d.path.length > 1) preview(0);
  transport();
};
$("scrub").oninput = (e) => {
  playing = false;
  preview(+e.target.value);
};
let lastNow = 0;
function loop(now) {
  const dt = Math.max(0, Math.min(0.1, (now - lastNow) / 1000));
  lastNow = now;
  requestAnimationFrame(loop);
  if (rendering || busy) return;
  if (playing) {
    const f = Math.min(1, Math.max(0, (now - epoch) / (1000 * d.duration)));
    if (f === 1) playing = false;
    preview(f);
  }
  if (!tempView && api.moving && d.climate.speed > 0 && !document.hidden)
    api.animate(api.elapsed + dt);
  api.render();
  if (sound) monitor(api.shelter, api.actualWeather);
}
$("export").onclick = () => {
  playing = false;
  transport();
  modal(
    "Export world",
    '<p>Save a clean image or render the camera path at a fixed frame rate. Choose a stereo weather track for WebM.</p><label>Width <select id="width"><option>720</option><option selected>1280</option><option>1920</option><option>2560</option><option>3840</option><option>800</option><option>1080</option></select></label> <label>Format <select id="format"><option value="0">Viewport</option><option value="1.77777778">16 ∶ 9</option><option value="2.352941176">2.35 ∶ 1</option><option value="1">Square</option><option value=".5625">Portrait</option></select></label><br><label>FPS <select id="fps"><option>30</option><option>24</option><option>60</option></select></label> <label>Shutter <select id="samples"><option value="1">Sharp</option><option value="2">' + (d.tour && d.path.length===165 ? '259° · adaptive 2–4 samples' : '180° · 2 samples') + '</option><option value="4">' + (d.tour && d.path.length===165 ? '259°' : '180°') + ' · 4 samples</option></select></label><br><label><input id="audioTrack" type="checkbox" ' +
      (window.AudioEncoder && (d.climate.rain || d.climate.wind)
        ? "checked"
        : "") +
      ' > Stereo weather audio</label><button id="still">' +
      svg("Image") +
      ' Current view · PNG</button><button id="movie" ' +
      (d.path.length < 2 ? "disabled" : "") +
      ">" +
      svg("Film") +
      " Camera path · WebM</button>",
  );
  for (const name of ["still", "movie"])
    $(name).onclick = async () => {
      const width = +$("width").value,
        options = {
          audio: $("audioTrack").checked,
          fps: +$("fps").value,
          ratio: +$("format").value,
          samples: +$("samples").value,
        };
      modal(
        "Rendering " + d.name,
        '<progress></progress><p id="progress">Preparing…</p><button id="cancel">Cancel</button>',
      );
      $("cancel").onclick = () => dialog.close();
      rendering = true;
      try {
        await exportShot(
          api,
          d,
          width,
          name === "movie",
          (f) => {
            if (!dialog.open) throw Error("Cancelled");
            one("progress").value = f;
            $("progress").textContent = Math.round(f * 100) + "%";
          },
          options,
        );
      } catch (e) {
        toast(e.message);
        console.error(e);
      } finally {
        rendering = false;
        dialog.close();
        api.clean(!!tempView);
        if (tempView) api.seek(time);
      }
    };
};
$("help").onclick = () =>
  modal(
    "World builder",
    "Landscape creates terrain and vegetation. Director builds a camera path from the current view. World controls weather and the film pass.<hr>Drag a library asset onto the ground or click to add at the origin. Drop a material onto a mesh. Drag to orbit, right-drag to pan and scroll to dolly.<hr>V · Select &nbsp; W · Move &nbsp; E · Rotate &nbsp; R · Scale<br>F · Frame selection &nbsp; G · Grid &nbsp; Tab · Enlarge<br>Ctrl D · Duplicate &nbsp; Ctrl Z / Y · Undo / redo<br>Ctrl S · Save world &nbsp; Ctrl O · Open world<hr>In Camera, add a view, orbit, then add another. Use Replace to update a point. Space previews the path. Escape restores the editing view.<br><br>Imports support static uncompressed GLB, embedded glTF and OBJ. Save a world file before switching projects.",
  );
addEventListener("keydown", (e) => {
  if (busy || dialog.open || rendering) return;
  const k = e.key.toLowerCase();
  if (e.target.matches("input:not([type=range])")) {
    if (k === "enter") e.target.blur();
    return;
  }
  if (e.ctrlKey || e.metaKey) {
    const id = {
      s: "save",
      o: "open",
      n: "new",
      d: "copy",
      z: e.shiftKey ? "redo" : "undo",
      y: "redo",
    }[k];
    if (id) {
      e.preventDefault();
      $(id).click();
    }
    return;
  }
  if (k === "escape") {
    if (tempView) stop();
    else if (document.body.classList.contains("focus")) $("big").click();
    else select("");
    return;
  }
  const id = {
    f: "frame",
    g: "showGrid",
    tab: "big",
    " ": "play",
    delete: "delete",
  }[k];
  if (id) {
    e.preventDefault();
    $(id).click();
  } else if (["v", "w", "e", "r"].includes(k))
    tool({ v: "", w: "translate", e: "rotate", r: "scale" }[k]);
});
function bind() {
  let down,
    dragging = false;
  const a = api.canvas;
  a.addEventListener(
    "pointerdown",
    (e) => {
      if (playing) {
        playing = false;
        transport();
      }
      down = [e.clientX, e.clientY];
      dragging = false;
    },
    true,
  );
  a.addEventListener("pointerup", (e) => {
    if (
      !dragging &&
      down &&
      !e.button &&
      Math.hypot(down[0] - e.clientX, down[1] - e.clientY) < 3
    )
      select(api.pick(e.clientX, e.clientY));
    down = null;
  });
  api.orbit.addEventListener("end", () => {
    if (!dragging && !playing && !busy && !rendering) capture();
  });
  api.gizmo.addEventListener("mouseDown", () => {
    dragging = true;
    remember();
  });
  api.gizmo.addEventListener("objectChange", () => {
    const n = selected(),
      o = api.gizmo.object;
    if (!n || !o) return;
    n.p = o.position.toArray();
    n.r = o.rotation
      .toArray()
      .slice(0, 3)
      .map((x) => (180 * x) / Math.PI);
    n.s = o.scale.toArray();
    syncFields();
    api.draw();
  });
  api.gizmo.addEventListener("mouseUp", () => {
    const n = selected();
    if (n) api.apply(n);
    save();
  });
}
function landscape() {
  const cfg = d.layout || layout;
  modal(
    "Generate landscape",
    "<p>Set the terrain and vegetation for this world. Matching terrain, cedar and garden layers use the same ground height.</p>" +
      Object.entries(settings)
        .map(([k, [name, a, b, step]]) => field(k, name, cfg[k], a, b, step))
        .join("") +
      '<div class="checks">' +
      ["mountains", "grove", "garden", "momiji"]
        .map(
          (k) =>
            '<label><input type="checkbox" data-layer="' +
            k +
            '" ' +
            (d.nodes.some((n) => n.kind === k) ||
            (!d.nodes.some((n) =>
              ["mountains", "grove", "garden", "momiji"].includes(n.kind),
            ) &&
              k !== "momiji")
              ? "checked"
              : "") +
            "> " +
            alpine[k] +
            "</label>",
        )
        .join("") +
      '</div><p>Checked layers are regenerated. Unchecked landscape layers are removed. You can undo this change.</p><button id="applyLand">' +
      svg("Mountain") +
      " Generate</button>",
  );
  connectFields();
  $("applyLand").onclick = () => {
    const layers = all("[data-layer]:checked").map((el) => el.dataset.layer);
    const cfg = Object.fromEntries(
      Object.keys(settings).map((k) => [k, +$(k).value]),
    );
    dialog.close();
    update("Growing landscape…", () => {
      d.layout = cfg;
      d.nodes = d.nodes.filter(
        (n) =>
          !["mountains", "grove", "garden", "momiji"].includes(n.kind) ||
          layers.includes(n.kind),
      );
      for (const k of layers)
        if (!d.nodes.some((n) => n.kind === k))
          d.nodes.push(
            item(k, alpine[k], k === "momiji" ? [-4, 0, -1] : [0, 0, 0]),
          );
      active = "";
    });
  };
}
function motionDesigner() {
  const v = api.read();
  modal(
    "Design a camera move",
    '<p>The move starts at this view. Frame an object first to use its center as the point of interest.</p><div class="motions">' +
      Object.entries(shots)
        .map(
          ([k, name]) =>
            '<button data-move="' +
            k +
            '">' +
            svg(k === "arc" ? "Orbit" : "Video") +
            name +
            "</button>",
        )
        .join("") +
      "</div>" +
      field("extent", "Travel %", 55, 5, 100, 1) +
      field("seconds", "Seconds", Math.min(40, d.duration), 2, 40, 0.5) +
      '<p>The new spline replaces the camera path. Undo restores the previous one.</p><button id="generateShot">Create and preview</button>',
  );
  let move = "arc";
  const mark = () =>
    all("[data-move]").forEach((b) =>
      b.classList.toggle("chosen", b.dataset.move === move),
    );
  all("[data-move]").forEach(
    (b) =>
      (b.onclick = () => {
        move = b.dataset.move;
        mark();
      }),
  );
  mark();
  connectFields();
  $("generateShot").onclick = () => {
    stop();
    remember();
    d.path = design(v, move, +$("extent").value / 100);
    d.duration = +$("seconds").value;
    d.ease = true;
    frame = -1;
    dialog.close();
    switchTab("camera");
    changedPath();
    $("play").click();
  };
}
$("director").onclick = motionDesigner;
$("landscape").onclick = landscape;
let sound = false;
$("listen").onclick = async () => {
  try {
    sound = !sound;
    await listen(sound);
    $("listen").classList.toggle("on", sound);
    $("listen").innerHTML = svg(sound ? "Volume2" : "VolumeX");
    if (sound && !d.climate.rain && !d.climate.wind)
      toast("Raise rain or wind to hear the weather.");
  } catch (e) {
    sound = false;
    toast(e.message);
  }
};

async function init() {
  loading("Starting graphics…");
  api = await engine($("view"));
  $("badge").textContent =
    (api.renderer.backend.isWebGPUBackend ? "WebGPU" : "WebGL 2") +
    "  /  Perspective";
  try {
    const existing = await restore();
    if (existing) d = validate(existing);
  } catch (e) {
    console.warn(e);
  }
  if (!d && location.pathname.endsWith("/Culpeper-Sweep.html"))
    d = sweep(template("culpeper"));
  d ??= template(
    location.pathname.endsWith("/Culpeper.html") ||
      location.pathname.endsWith("/Culpeper-Match.html") ||
      location.pathname.endsWith("/Culpeper-Scan.html") ||
      location.pathname.endsWith("/Culpeper-Arc.html") ||
      location.pathname.endsWith("/Culpeper-Live.html") ||
      location.pathname.endsWith("/Culpeper-Evening.html")
      ? "culpeper"
      : "kiri",
  );
  loading("Opening " + d.name + "…");
  try {
    await api.sync(d);
  } catch (e) {
    toast("Could not restore world. " + e.message);
    console.error(e);
    d = base();
    d.grid = true;
    await api.sync(d);
  }
  bind();
  refresh();
  loading();
  requestAnimationFrame(loop);
}
init().catch((e) => {
  console.error(e);
  $("loading").textContent = e.message;
});
