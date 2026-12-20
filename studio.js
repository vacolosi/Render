"use strict";
let job;
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)],
  el = (id) => document.getElementById(id);
document.body.innerHTML = document.body.innerHTML.replace(
  /@([A-Za-z0-9]+)/g,
  (_, n) => icons[n] || "",
);
const button = (n, title, attrs = "") =>
  '<button title="' + title + '" ' + attrs + ">" + icons[n] + "</button>";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  round = (v) => Math.round(v * 10000) / 10000;
const storage = "meridian.edit.1",
  undo = [],
  redo = [],
  slots = [],
  points = [10, 6, 10];
let project = newProject(),
  index = 0,
  t = 10,
  sel = "scene",
  tool = 0,
  playing = false,
  loop = false,
  dirty = true,
  recording = false,
  stamp = 0,
  timer,
  anchor;
try {
  const data = localStorage.getItem(storage);
  if (data) project = validate(JSON.parse(data));
} catch {}
const w = () => worlds[index],
  scene = () => project.scenes[index],
  slot = () => slots[index],
  values = () => evaluate(scene(), t);
const nameOf = (id) =>
  id === "scene"
    ? "Scene settings"
    : w().objects[id] || scene().extras[id]?.name;
const safe = (str) =>
  str.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const pad = (n) => String(n).padStart(2, "0"),
  globalT = () => t + w().start;
function toast(msg) {
  el("toast").textContent = msg;
  el("toast").hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (el("toast").hidden = true), 3200);
}
function save() {
  try {
    localStorage.setItem(storage, JSON.stringify(project));
    el("saved").innerHTML = icons.Check + "Saved locally";
  } catch {
    el("saved").textContent = "Use Ctrl S to save";
  }
  document.title = "Meridian Studio • " + project.name;
  el("undo").disabled = !undo.length;
  el("redo").disabled = !redo.length;
}
function snapshot() {
  undo.push(structuredClone(project));
  if (undo.length > 80) undo.shift();
  redo.length = 0;
}
function travel(src, dest) {
  if (!src.length) return;
  pause();
  dest.push(project);
  project = src.pop();
  if (!nameOf(sel)) sel = "scene";
  refresh();
}
el("undo").onclick = () => travel(undo, redo);
el("redo").onclick = () => travel(redo, undo);
el("name").onchange = (e) => {
  snapshot();
  project.name = e.target.value.trim() || "Untitled";
  e.target.value = project.name;
  save();
};
function download(blob, ext, full = false) {
  if (!blob?.size)
    return toast("Empty capture. Try again after playback starts.");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download =
    project.name +
    (ext === "json" ? ".meridian" : full ? " - Sequence" : " - " + w().title) +
    "." +
    ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
el("save").onclick = () =>
  download(
    new Blob([JSON.stringify(project, null, 2)], { type: "application/json" }),
    "json",
  );
el("open").onclick = () => el("file").click();
el("file").onchange = async (e) => {
  try {
    const file = e.target.files[0];
    if (!file) return;
    const next = validate(JSON.parse(await file.text()));
    pause();
    snapshot();
    project = next;
    go(0, 0);
    toast("Opened " + file.name);
  } catch {
    toast("Could not open this project. Check the Meridian JSON file.");
  }
  e.target.value = "";
};
function modal(title, body, options = []) {
  $("dialog span").textContent = title;
  el("content").innerHTML = body;
  for (const [icon, label, fn] of options) {
    const b = document.createElement("button");
    b.innerHTML = icons[icon] + label;
    b.onclick = () => {
      $("dialog").close();
      fn();
    };
    el("content").append(b);
  }
  $("dialog").showModal();
}
el("close").onclick = () => $("dialog").close();
el("help").onclick = () =>
  modal(
    "Studio controls",
    "V &nbsp; Select a prop in the picture<br>W / E / R &nbsp; Move, rotate or scale selection<br>C &nbsp; Look around · Shift-drag to pan<br>Wheel &nbsp; Zoom lens · G &nbsp; Thirds · F &nbsp; Focus view<br>Space &nbsp; Play · ← / → &nbsp; Step one frame<br>Ctrl Z / Y &nbsp; Undo / redo · Ctrl S &nbsp; Save file<hr>Click a diamond to set a key. Move the playhead and edit the same property to animate it. Click a filled diamond to remove that key. Changes are offsets from the original shot.",
  );
function post(type, data = {}) {
  slot().frame.contentWindow.postMessage({ meridian: 1, type, ...data }, "*");
}
function go(i, time) {
  if (recording) pause();
  points[index] = t;
  index = i;
  t = time;
  sel = "scene";
  anchor = null;
  el("search").value = "";
  stamp = 0;
  if (!slot()) {
    const frame = document.createElement("iframe");
    frame.src = "runtime/" + w().id + ".html";
    frame.title = w().title;
    slots[i] = { frame, ready: false, busy: false };
    el("frames").append(frame);
  }
  slots.forEach(
    (s, k) => (s.frame.style.visibility = k === i ? "visible" : "hidden"),
  );
  el("loading").hidden = false;
  el("loading").textContent = "Opening " + w().title + "…";
  el("size").textContent = "";
  $("#label span").textContent = w().title + "   /   Camera 01";
  refresh();
}
addEventListener("message", (e) => {
  const s = slots.find((x) => x && x.frame.contentWindow === e.source),
    m = e.data;
  if (!s || !m?.meridian) return;
  if (m.type === "capture") return accept(m);
  if (m.type === "video" || m.type === "png") {
    download(m.blob, m.type === "png" ? "png" : "webm");
    return;
  }
  if (m.type === "ready") {
    s.ready = true;
    dirty = true;
  }
  if (m.type === "drawn" || m.type === "error") s.busy = false;
  if (s !== slot()) return;
  if (m.type === "error") {
    if (job) return finish(job, m.reason);
    pause();
    el("loading").hidden = false;
    el("loading").textContent = m.reason;
    console.error(m.reason);
  }
  if (m.type === "picked") select(nameOf(m.id) ? m.id : "scene");
  if (m.type === "drawn") {
    el("loading").hidden = true;
    el("size").textContent = m.width + " × " + m.height;
    anchor = m.anchor;
    pivot();
  }
});
function pivot() {
  const a = anchor,
    p = el("pivot");
  p.hidden = sel === "scene" || !a || playing || tool === 4;
  if (!p.hidden) {
    p.style.left = a.x * 100 + "%";
    p.style.top = a.y * 100 + "%";
    all("#pivot i").forEach((n) => (n.hidden = tool !== 1));
  }
}
function play() {
  if (document.activeElement?.matches("input")) document.activeElement.blur();
  if (playing) return pause();
  if (t >= w().duration) {
    if (index === 2 && !loop) go(0, 0);
    else t = 0;
  }
  playing = true;
  stamp = 0;
  el("play").innerHTML = icons.Pause;
  pivot();
}
function pause() {
  playing = false;
  el("play").innerHTML = icons.Play;
  if (recording) {
    post("stop");
    recording = false;
    document.body.classList.remove("record");
    el("export").innerHTML =
      icons.ArrowUpFromLine + " Export " + icons.ChevronDown;
  }
  pivot();
}
function tick(now) {
  requestAnimationFrame(tick);
  const s = slot();
  if (!s?.ready || s.busy) return;
  if (job) return captureTick(s);
  if (playing && el("loading").hidden) {
    if (stamp) t += Math.min((now - stamp) / 1000, 0.5);
    stamp = now;
    if (t >= w().duration) {
      t = w().duration;
      if (recording || (!loop && index === 2)) pause();
      else if (loop) t = 0;
      else return go(index + 1, 0);
    }
    sync();
  }
  if (dirty) {
    dirty = false;
    s.busy = true;
    post("frame", { time: t, selected: sel, ...values() });
  }
}
function seek(v) {
  pause();
  v = clamp(v, 0, 55);
  const i = v >= 31 ? 2 : v >= 16 ? 1 : 0;
  if (i !== index) go(i, v - worlds[i].start);
  else {
    t = v - w().start;
    sync();
  }
}
el("play").onclick = play;
el("loop").onclick = () => el("loop").classList.toggle("on", (loop = !loop));
el("prev").onclick = () =>
  seek(t > 0.05 ? w().start : worlds[Math.max(0, index - 1)].start);
el("skip").onclick = () => seek(w().start + w().duration);
el("back").onclick = () => seek((Math.round(globalT() * 30) - 1) / 30);
el("next").onclick = () => seek((Math.round(globalT() * 30) + 1) / 30);
function tree() {
  const s = scene(),
    data = values(),
    q = el("search").value.toLowerCase();
  el("tree").innerHTML =
    ["scene", ...Object.keys(s.extras), ...Object.keys(w().objects)]
      .filter((id) => nameOf(id).toLowerCase().includes(q))
      .map((id) => {
        const visible = id === "scene" || data.objects[id].visible;
        return (
          '<div class="row ' +
          (id === sel ? "active " : "") +
          (visible ? "" : "dim") +
          '" data-id="' +
          id +
          '">' +
          icons[
            id === "scene"
              ? "Sun"
              : s.extras[id]?.kind === "lamp"
                ? "Lightbulb"
                : "Box"
          ] +
          "<span>" +
          safe(nameOf(id)) +
          "</span>" +
          (id === "scene"
            ? ""
            : button(visible ? "Eye" : "EyeOff", "Toggle visibility")) +
          "</div>"
        );
      })
      .join("") || '<div class="title">No matches</div>';
}
el("search").oninput = tree;
el("tree").onclick = (e) => {
  const row = e.target.closest(".row");
  if (!row) return;
  const id = row.dataset.id;
  if (e.target.closest("button")) {
    pause();
    snapshot();
    scene().objects[id].visible = +!scene().objects[id].visible;
    tree();
    sync();
    save();
  } else select(id);
};
function select(id) {
  sel = id;
  anchor = null;
  tree();
  inspect();
  sync();
  pivot();
}
function add(kind) {
  pause();
  snapshot();
  const s = scene(),
    id = "add" + Date.now(),
    [x, y, z, scale] = [
      [0, 2.35, 2.2, 0.7],
      [0.3, 0.75, -0.75, 0.4],
      [0, 1, 6, 1.2],
    ][index];
  s.extras[id] = {
    kind,
    name:
      { box: "Cube", sphere: "Sphere", lamp: "Point light" }[kind] +
      " " +
      pad(Object.keys(s.extras).length + 1),
  };
  s.objects[id] = {
    ...defaults(transform),
    ...defaults(surface),
    x,
    y,
    z,
    scale,
    color: kind === "lamp" ? "#ffcc88" : "#eeeeee",
  };
  el("search").value = "";
  select(id);
  setTool(1);
  save();
  el("tree").scrollTop = 0;
}
el("add").onclick = () =>
  modal("Add to " + w().title, "", [
    ["Box", "Cube", () => add("box")],
    ["Circle", "Sphere", () => add("sphere")],
    ["Lightbulb", "Point light", () => add("lamp")],
  ]);
function clearKeys() {
  for (const path in scene().keys)
    if (path.startsWith(sel + ".")) delete scene().keys[path];
}
el("reset").onclick = () => {
  pause();
  snapshot();
  clearKeys();
  const s = scene();
  if (sel === "scene") s.values = newScene(w()).values;
  else
    Object.assign(
      s.objects[sel],
      defaults(transform),
      s.extras[sel] ? { ...defaults(surface), color: "#ffffff" } : {},
    );
  refresh();
};
function inspect() {
  const s = scene(),
    extra = s.extras[sel],
    isScene = sel === "scene";
  let html =
    '<div class="title">' +
    icons[isScene ? "Globe" : extra?.kind === "lamp" ? "Lightbulb" : "Box"] +
    "<div><strong>" +
    safe(nameOf(sel)) +
    '</strong><span class="type">' +
    (isScene
      ? w().type
      : extra
        ? "Added object"
        : "Original object · offsets") +
    "</span></div></div>";
  function group(label, icon, defs, keys = Object.keys(defs)) {
    html +=
      '<div class="group">' +
      icons[icon] +
      label +
      '</div><div class="fields">';
    for (const k of keys) {
      const [title, , min, max, unit] = defs[k],
        attr =
          ' min="' +
          min +
          '" max="' +
          max +
          '" step="0.01" aria-label="' +
          title +
          '"';
      html +=
        '<div class="prop" data-k="' +
        k +
        '"><label>' +
        title +
        (unit ? " " + unit : "") +
        "</label>" +
        (min == null
          ? '<input type="checkbox" aria-label="' + title + '">'
          : '<input type="range"' +
            (min === -1000
              ? attr
                  .replace("-1000", -10 * w().unit)
                  .replace("1000", 10 * w().unit)
              : attr) +
            '><input type="number"' +
            attr +
            ">" +
            button("Diamond", "Add or remove keyframe", 'class="key"')) +
        "</div>";
    }
    html += "</div>";
  }
  if (isScene) {
    group(
      "Camera",
      "Camera",
      lens,
      index === 2 ? ["ev", "zoom"] : ["ev", "zoom", "focus"],
    );
    group("Lighting & environment", "Sun", w().lighting);
    group("Camera motion", "Move", lens, [
      "truck",
      "lift",
      "dolly",
      "yaw",
      "pitch",
      "roll",
    ]);
  } else {
    group("Position", "Move", transform, ["x", "y", "z"]);
    group("Rotation °", "Rotate3d", transform, ["rx", "ry", "rz"]);
    group("Object", "Box", transform, ["scale", "visible"]);
    if (extra) {
      group(
        extra.kind === "lamp" ? "Point light" : "Material",
        "Sun",
        surface,
        extra.kind === "lamp" ? ["energy"] : ["metal", "rough"],
      );
      html +=
        '<div class="fields"><div class="prop"><label>Color</label><input type="color" value="' +
        s.objects[sel].color +
        '"></div><button id="remove">' +
        icons.Trash2 +
        "Delete object</button></div>";
    }
  }
  el("ins").innerHTML = html;
  if (extra)
    el("remove").onclick = () => {
      pause();
      snapshot();
      clearKeys();
      delete s.extras[sel];
      delete s.objects[sel];
      sel = "scene";
      refresh();
    };
}
function keyAt(track) {
  return track?.findIndex((f) => Math.abs(t - f.t) < 0.0001) ?? -1;
}
function read(k, d = values()) {
  return (sel === "scene" ? d.values : d.objects[sel])[k];
}
function write(k, v, force = false) {
  const s = scene(),
    path = sel + "." + k,
    def = (
      sel === "scene"
        ? { ...lens, ...w().lighting }
        : { ...transform, ...surface }
    )[k];
  v = round(clamp(v, def[2] ?? 0, def[3] ?? 1));
  if (force || s.keys[path]) {
    const track = (s.keys[path] ??= []),
      i = keyAt(track);
    if (i >= 0) track[i].v = v;
    else {
      track.push({ t: round(t), v });
      track.sort((a, b) => a.t - b.t);
      markers();
    }
  } else (sel === "scene" ? s.values : s.objects[sel])[k] = v;
}
function sync() {
  dirty = true;
  const d = values(),
    n = Math.round(globalT() * 30);
  $("output").textContent =
    "00:00:" + pad(Math.floor(n / 30)) + ":" + pad(n % 30);
  el("head").style.left = (globalT() / 55) * 100 + "%";
  all("[data-k]").forEach((row) => {
    const k = row.dataset.k,
      v = read(k, d),
      a = row.firstElementChild.nextSibling;
    if (a.type === "checkbox") {
      a.checked = !!v;
      return;
    }
    a.value = v;
    a.style.setProperty("--v", (100 * (v - a.min)) / (a.max - a.min) + "%");
    const num = a.nextSibling;
    if (num !== document.activeElement) num.value = Number(v.toFixed(3));
    const track = scene().keys[sel + "." + k];
    row.lastElementChild.className =
      "key" + (track ? " has" : "") + (keyAt(track) >= 0 ? " at" : "");
  });
}
let editing;
function change(e) {
  const a = e.target;
  if (!a.matches("input")) return;
  pause();
  if (editing !== a) {
    snapshot();
    editing = a;
  }
  if (a.type === "color") scene().objects[sel].color = a.value;
  else {
    const k = a.parentElement.dataset.k;
    if (a.type === "number" && !Number.isFinite(a.valueAsNumber)) return;
    write(k, a.type === "checkbox" ? +a.checked : +a.value);
    if (k === "visible") tree();
  }
  save();
  sync();
}
el("ins").oninput = change;
el("ins").onchange = (e) => {
  editing = null;
  if (e.target.type === "number")
    e.target.value = read(e.target.parentElement.dataset.k);
};
el("ins").onfocusout = () => {
  editing = null;
  queueMicrotask(sync);
};
el("ins").onclick = (e) => {
  if (!e.target.closest(".key")) return;
  pause();
  snapshot();
  const k = e.target.closest(".prop").dataset.k,
    path = sel + "." + k,
    tr = scene().keys[path],
    i = keyAt(tr);
  if (i < 0) write(k, read(k), true);
  else {
    const v = tr.splice(i, 1)[0].v;
    if (!tr.length) {
      delete scene().keys[path];
      write(k, v);
    }
  }
  markers();
  sync();
  save();
};
function times() {
  return [
    ...new Set(
      project.scenes.flatMap((s, i) =>
        Object.values(s.keys)
          .flat()
          .map((f) => f.t + worlds[i].start),
      ),
    ),
  ].sort((a, b) => a - b);
}
function markers() {
  const arr = times();
  el("keys").innerHTML = [0, 16, 31, 55, ...arr]
    .map(
      (v, i) =>
        '<i class="' +
        (i > 3 ? "real" : "") +
        '" data-time="' +
        v +
        '" style="left:' +
        (v / 55) * 100 +
        '%"></i>',
    )
    .join("");
  el("prevKey").disabled = el("nextKey").disabled = !arr.length;
}
el("prevKey").onclick = () =>
  seek(
    times()
      .reverse()
      .find((v) => v < globalT() - 0.0001) ?? times().at(-1),
  );
el("nextKey").onclick = () =>
  seek(times().find((v) => v > globalT() + 0.0001) ?? times()[0]);
for (let j = 0; j < 55; j += 5)
  el("ruler").innerHTML +=
    '<span style="left:' + (100 * j) / 55 + '%">' + pad(j) + "s</span>";
worlds.forEach((world, i) => {
  el("scenes").innerHTML +=
    '<button class="scene" data-i="' +
    i +
    '"><img src="media/' +
    world.id +
    '.jpg"><div><strong>' +
    world.title +
    '</strong><span class="type">' +
    world.type +
    " · " +
    world.duration +
    "s</span></div></button>";
  el("clips").innerHTML +=
    '<div class="clip" style="flex:' +
    world.duration +
    ";--c:" +
    world.accent +
    '"><strong>' +
    pad(i + 1) +
    " &nbsp; " +
    world.title +
    "<span>" +
    world.duration +
    's</span></strong><div class="strip" style="background-image:url(media/' +
    world.id +
    '-strip.jpg)"></div></div>';
});
all(".scene").forEach(
  (b, i) =>
    (b.onclick = () => {
      pause();
      go(i, points[i]);
    }),
);
function refresh() {
  el("name").value = project.name;
  for (const q of [".scene", ".clip"])
    all(q).forEach((b, i) => b.classList.toggle("active", i === index));
  tree();
  inspect();
  markers();
  sync();
  save();
  pivot();
}
const line = el("timeline");
function scrub(e) {
  const r = line.getBoundingClientRect();
  seek(Math.round((55 * 30 * (e.clientX - r.x)) / r.width) / 30);
}
line.onpointerdown = (e) => {
  line.setPointerCapture(e.pointerId);
  if (e.target.dataset.time) seek(+e.target.dataset.time);
  else scrub(e);
};
line.onpointermove = (e) => {
  if (line.hasPointerCapture(e.pointerId)) scrub(e);
};
const stage = el("stage"),
  tools = ["Select", "Move", "Rotate", "Scale", "Camera"];
function setTool(i) {
  tool = i;
  all("#tools button").forEach((b, j) => b.classList.toggle("on", j === i));
  el("hint").textContent = [
    "Select",
    "Move · Shift for depth",
    "Rotate",
    "Scale",
    "Look · Shift to pan",
  ][i];
  stage.style.cursor = ["default", "move", "crosshair", "ns-resize", "grab"][i];
  pivot();
}
["MousePointer2", "Move", "Rotate3d", "Scaling", "ScanEye"].forEach(
  (n, i) => (el("tools").innerHTML += button(n, tools[i] + "  " + "VWERC"[i])),
);
all("#tools button").forEach((b, i) => (b.onclick = () => setTool(i)));
let drag, wheelEnd;
stage.onpointerdown = (e) => {
  if (recording || !slot().ready) return;
  pause();
  if (tool === 4 && sel !== "scene") select("scene");
  stage.setPointerCapture(e.pointerId);
  drag = {
    x: e.clientX,
    y: e.clientY,
    orig: values(),
    axis: e.target.dataset.axis,
  };
};
stage.onpointermove = (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x,
    dy = drag.y - e.clientY;
  if (!drag.moved && Math.hypot(dx, dy) < 3) return;
  if (!drag.moved) {
    snapshot();
    drag.moved = true;
  }
  const add = (k, delta) => write(k, read(k, drag.orig) + delta);
  const unit = (w().unit * 4) / stage.clientHeight;
  if (sel === "scene") {
    if (tool === 3) add("zoom", dy * 0.01);
    else if (e.shiftKey || tool === 1) {
      add("truck", -dx * unit);
      add("lift", -dy * unit);
    } else {
      add("yaw", -dx * 0.09);
      add("pitch", -dy * 0.09);
    }
  } else if (tool === 2) {
    add("ry", dx * 0.45);
    add("rx", -dy * 0.45);
  } else if (tool === 3) add("scale", dy * 0.01);
  else if (e.shiftKey || drag.axis === "z") add("z", (-dy - dx) * unit);
  else {
    if (drag.axis !== "y") add("x", dx * unit);
    if (drag.axis !== "x") add("y", dy * unit);
  }
  sync();
};
stage.onpointerup = (e) => {
  if (!drag) return;
  if (!drag.moved && tool !== 4) {
    const r = stage.getBoundingClientRect();
    post("pick", {
      x: (e.clientX - r.left) / r.width,
      y: (e.clientY - r.top) / r.height,
    });
  }
  drag = null;
  save();
};
stage.onpointercancel = () => {
  drag = null;
  save();
};
stage.onwheel = (e) => {
  e.preventDefault();
  if (recording) return;
  pause();
  if (sel !== "scene") select("scene");
  if (!wheelEnd) snapshot();
  clearTimeout(wheelEnd);
  wheelEnd = setTimeout(() => (wheelEnd = null), 400);
  write("zoom", read("zoom") * Math.exp(-e.deltaY * 0.001));
  sync();
  save();
};
el("guides").onclick = () => {
  el("grid").hidden = !el("grid").hidden;
  el("guides").classList.toggle("on", !el("grid").hidden);
};
el("expand").onclick = () => {
  const big = document.body.classList.toggle("focus");
  el("expand").innerHTML = icons[big ? "Minimize" : "Maximize"];
};
addEventListener("keydown", (e) => {
  if ($("dialog").open) return;
  const k = e.key.toLowerCase();
  if (recording) {
    if (k === " " || k === "escape") pause();
    e.preventDefault();
    return;
  }
  if (e.ctrlKey || e.metaKey) {
    const action = {
      s: "save",
      o: "open",
      z: e.shiftKey ? "redo" : "undo",
      y: "redo",
    }[k];
    if (action) {
      e.preventDefault();
      el(action).click();
    }
    return;
  }
  if (e.target.matches("input:not([type=range]):not([type=checkbox])")) {
    if (k === "enter") e.target.blur();
    return;
  }
  if (k === "escape") {
    if (document.body.classList.contains("focus")) el("expand").click();
    else select("scene");
    return;
  }
  const action = {
    " ": "play",
    arrowleft: "back",
    arrowright: "next",
    g: "guides",
    f: "expand",
    delete: "remove",
  }[k];
  if (action) {
    e.preventDefault();
    el(action)?.click();
  } else if ("vwerc".includes(k)) setTool("vwerc".indexOf(k));
});
new ResizeObserver(() => (dirty = true)).observe(stage);
setTool(0);
go(0, 10);
requestAnimationFrame(tick);
