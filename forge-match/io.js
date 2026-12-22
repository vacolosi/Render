import { pub } from "./pub.js";
import { layout, settings } from "./director.js";
import { lensDefaults } from "./film.js";
import { alpine, climate } from "./alpine.js";
import { base, props, shapes, decode } from "./worlds.js";
const db = new Promise((resolve, reject) => {
  const req = indexedDB.open(
    location.pathname.endsWith("/Culpeper-Sweep.html")
      ? "meridian.culpeper.sweep"
      : location.pathname.endsWith("/Culpeper-Match.html")
      ? "meridian.culpeper.match"
      : location.pathname.endsWith("/Culpeper-Scan.html")
        ? "meridian.culpeper.scan"
        : location.pathname.endsWith("/Culpeper-Arc.html")
          ? "meridian.culpeper.arc"
          : location.pathname.endsWith("/Culpeper-Live.html")
            ? "meridian.culpeper.live"
            : location.pathname.endsWith("/Culpeper-Evening.html")
              ? "meridian.culpeper.evening"
              : location.pathname.endsWith("/Culpeper.html")
                ? "meridian.culpeper"
                : "meridian.worlds",
    1,
  );
  req.onupgradeneeded = () => req.result.createObjectStore("projects");
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});
export async function store(d) {
  const tx = (await db).transaction("projects", "readwrite");
  tx.objectStore("projects").put(d, "current");
  return new Promise((res, rej) => {
    tx.oncomplete = res;
    tx.onabort = () => rej(tx.error);
  });
}
export async function restore() {
  const req = (await db)
    .transaction("projects")
    .objectStore("projects")
    .get("current");
  return new Promise((res, rej) => {
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}
export function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export async function readFile(f) {
  const ext = f.name.split(".").pop().toLowerCase();
  const data = await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(f);
  });
  const file = { ext, name: f.name.slice(0, 80), data };
  checkFile(file);
  return file;
}
function checkFile({ data, name, ext }) {
  if (
    typeof name !== "string" ||
    typeof data !== "string" ||
    !data.startsWith("data:") ||
    !data.includes(";base64,")
  )
    throw Error("Invalid embedded file");
  if (
    ["jpg", "jpeg", "png", "webp"].includes(ext) &&
    /^data:image\/(png|webp|jpeg);/.test(data)
  )
    return;
  if (ext === "obj") return;
  if (!["gltf", "glb"].includes(ext))
    throw Error(
      "Choose GLB, embedded glTF or OBJ geometry, or a PNG, JPEG or WebP texture.",
    );
  const buf = decode(data),
    view = new DataView(buf);
  const g = JSON.parse(
    new TextDecoder().decode(
      ext === "glb" ? new Uint8Array(buf, 20, view.getUint32(12, true)) : buf,
    ),
  );
  if (!g.asset || g.asset.version !== "2.0") throw Error("Use glTF 2.0");
  for (const entry of [...(g.buffers || []), ...(g.images || [])])
    if (entry.uri && !/^data:/i.test(entry.uri))
      throw Error(
        "Pack textures and buffers into a single GLB before importing.",
      );
}
export function validate(d) {
  const check = (v) => {
    if (!v) throw Error("Invalid Meridian world");
  };
  check(
    d?.meridian === 2 &&
      typeof d.name === "string" &&
      Array.isArray(d.nodes) &&
      Array.isArray(d.path),
  );
  const vec = (v) =>
    Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
  const col = (c) => /^#[0-9a-f]{6}$/i.test(c);
  const id = (k) => typeof k === "string" && /^[a-f0-9-]{36}$/.test(k);
  const seen = new Set();
  if (d.probe) check(vec(d.probe));
  for (const [k, f] of Object.entries(d.files)) {
    check(id(k));
    checkFile(f);
  }
  for (const n of d.nodes) {
    check(
      id(n.id) &&
        !seen.has(n.id) &&
        typeof n.name === "string" &&
        typeof n.visible === "boolean",
    );
    seen.add(n.id);
    check(typeof n.kind === "string");
    check(
      Object.hasOwn(pub, n.kind) ||
        Object.hasOwn(alpine, n.kind) ||
        Object.hasOwn(props, n.kind) ||
        Object.hasOwn(shapes, n.kind) ||
        ["apartment", "station", "earth", "stars", "jungle"].includes(n.kind) ||
        /^scan:(Guardian|Roots|Far roots|Stump) [WE]$/.test(n.kind) ||
        (id(n.kind) && !!d.files[n.kind]),
    );
    check(
      [n.p, n.s, n.r].every(vec) &&
        col(n.light.color) &&
        [n.light.power, n.light.range].every(Number.isFinite),
    );
    if (n.mat) {
      const m = n.mat;
      check(
        col(m.color) &&
          [m.rough, m.metal, m.glow, m.tile, m.glass].every(Number.isFinite),
      );
      for (const k of ["base", "normal", "roughness"])
        if (m[k]) check(id(m[k]) && !!d.files[m[k]]);
    }
  }
  if (d.transition !== undefined)
    check(["hold", "storm", "clear", "dawn", "dusk"].includes(d.transition));
  d.layout = { ...layout, ...d.layout };
  for (const [k, [, a, b]] of Object.entries(settings))
    check(Number.isFinite(d.layout[k]) && d.layout[k] >= a && d.layout[k] <= b);
  d.film = { ...lensDefaults, ...d.film };
  for (const k in lensDefaults)
    check(
      k === "enabled"
        ? typeof d.film[k] === "boolean"
        : Number.isFinite(d.film[k]) && Math.abs(d.film[k]) <= 120,
    );
  d.climate = { ...climate, ...d.climate };
  for (const k in climate)
    check(
      Number.isFinite(d.climate[k]) && d.climate[k] >= 0 && d.climate[k] <= 3,
    );
  for (const [k, v] of Object.entries(base().env))
    check(
      typeof v === "string"
        ? col(d.env[k])
        : typeof v === "boolean"
          ? typeof d.env[k] === "boolean"
          : Number.isFinite(d.env[k]),
    );
  for (const k of [...d.path, d.view])
    check(vec(k.eye) && vec(k.aim) && k.fov >= 5 && k.fov <= 140);
  check(Number.isFinite(d.duration) && d.duration >= 1 && d.duration <= 180);
  return d;
}
