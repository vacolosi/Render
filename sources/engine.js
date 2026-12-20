import * as T from "three";
const send = (type, data = {}) =>
  parent.postMessage({ meridian: 1, type, ...data }, "*");
window.addEventListener("error", (e) => send("error", { reason: e.message }));
window.addEventListener("unhandledrejection", (e) =>
  send("error", { reason: String(e.reason) }),
);
export function cameraRig(camera, p) {
  camera.rotateY((-p.yaw * Math.PI) / 180);
  camera.rotateX((p.pitch * Math.PI) / 180);
  camera.rotateZ((p.roll * Math.PI) / 180);
  camera.translateX(p.truck);
  camera.translateY(p.lift);
  camera.translateZ(-p.dolly);
  camera.zoom = p.zoom;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
export function connect(scene, camera, renderer, render) {
  const roots = new Map(),
    base = new WeakMap(),
    extra = new Map(),
    ray = new T.Raycaster();
  const canvas = renderer.domElement;
  function register(o, id) {
    if (!roots.has(id)) roots.set(id, []);
    roots.get(id).push(o);
    base.set(o, {
      pos: o.position.clone(),
      rotation: o.rotation.clone(),
      scale: o.scale.clone(),
    });
  }
  scene.traverse((o) => {
    if (o.userData.editor) register(o, o.userData.editor);
  });
  function syncExtras(spec) {
    for (const [id, o] of extra)
      if (!(id in spec)) {
        scene.remove(o);
        o.geometry?.dispose();
        o.material?.dispose();
        roots.delete(id);
        extra.delete(id);
      }
    for (const [id, s] of Object.entries(spec))
      if (!extra.has(id)) {
        const o =
          s.kind === "lamp"
            ? new T.PointLight()
            : new T.Mesh(
                s.kind === "sphere"
                  ? new T.SphereGeometry(0.5, 40, 24)
                  : new T.BoxGeometry(),
                new T.MeshStandardMaterial(),
              );
        o.userData.editor = id;
        o.receiveShadow = true;
        o.castShadow = !!o.isMesh;
        if (o.isLight) o.layers.enable(5);
        scene.add(o);
        extra.set(id, o);
        register(o, id);
      }
  }
  let last = "",
    record,
    stream,
    parts = [];
  function apply(data) {
    syncExtras(data.extras);
    const key = JSON.stringify(data.objects);
    if (key === last) return;
    last = key;
    renderer.shadowMap.needsUpdate = true;
    for (const [id, group] of roots) {
      const s = data.objects[id];
      if (!s) continue;
      for (const obj of group) {
        const origin = base.get(obj);
        obj.position.copy(origin.pos).add(new T.Vector3(s.x, s.y, s.z));
        obj.rotation.copy(origin.rotation);
        obj.rotation.x += (s.rx * Math.PI) / 180;
        obj.rotation.y += (s.ry * Math.PI) / 180;
        obj.rotation.z += (s.rz * Math.PI) / 180;
        obj.scale.copy(origin.scale).multiplyScalar(s.scale);
        obj.visible = !!s.visible;
        if (extra.has(id)) {
          if (obj.isLight) {
            obj.intensity = s.energy;
            obj.color.set(s.color);
          } else {
            obj.material.color.set(s.color);
            obj.material.roughness = s.rough;
            obj.material.metalness = s.metal;
          }
        }
        obj.updateMatrixWorld(true);
      }
    }
  }
  function project(id) {
    const obj = roots.get(id)?.[0];
    if (!obj || !obj.visible) return null;
    const p = obj.getWorldPosition(new T.Vector3());
    if (obj.isMesh && !obj.userData.primaryCut && !extra.has(id))
      new T.Box3().setFromObject(obj).getCenter(p);
    const depth = p.distanceTo(camera.position);
    p.project(camera);
    return p.z <= 1 && p.z >= -1
      ? { x: 0.5 + p.x * 0.5, y: 0.5 - p.y * 0.5, depth }
      : null;
  }
  function start() {
    if (record?.state === "recording") return;
    stream = canvas.captureStream(30);
    parts = [];
    record = new MediaRecorder(stream, {
      mimeType: "video/webm",
      videoBitsPerSecond: 14000000,
    });
    record.ondataavailable = (e) => parts.push(e.data);
    record.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      send("video", { blob: new Blob(parts, { type: "video/webm" }) });
    };
    record.start();
  }
  addEventListener("message", (e) => {
    if (e.source !== parent || !e.data?.meridian) return;
    const m = e.data;
    try {
      if (m.type === "frame") {
        apply(m);
        render(m.time, m.values, m.objects);

        if (m.capture === "movie") {
          const frame = new VideoFrame(canvas, {
            timestamp: m.timestamp,
            alpha: "discard",
          });
          parent.postMessage({ meridian: 1, type: "capture", frame }, "*", [
            frame,
          ]);
        } else if (m.capture === "still")
          canvas.toBlob((blob) => send("capture", { blob }), "image/png");
        send("drawn", {
          anchor: project(m.selected),
          width: canvas.width,
          height: canvas.height,
        });
      } else if (m.type === "pick") {
        ray.setFromCamera({ x: m.x * 2 - 1, y: 1 - m.y * 2 }, camera);
        ray.layers.enableAll();
        const list = [...roots.values()]
          .flat()
          .filter((o) => o.visible && !o.userData.shadowProxy);
        let o = ray.intersectObjects(list, true)[0]?.object;
        while (o && !o.userData.editor) o = o.parent;
        send("picked", { id: o?.userData.editor });
      } else if (m.type === "record") start();
      else if (m.type === "stop") record?.stop();
    } catch (err) {
      send("error", { reason: String(err) });
    }
  });
  window.onkeydown = null;
  canvas.onpointerdown = canvas.onpointermove = canvas.ondblclick = null;
  send("ready", { ids: [...roots.keys()] });
}
