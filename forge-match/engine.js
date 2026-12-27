import {phoneGain} from "./walk.js";
import {pubLighting} from "./indirect.js";
import {residual} from "./handheld.js";
import { film } from "./film.js";
import { weatherSystem, skies, season } from "./alpine.js";
import { pagesFor } from "./stream.js";
import * as T from "three/webgpu";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { V, key, create, maps } from "./worlds.js";
const rad = Math.PI / 180;
export async function engine(host) {
  const indirect = pubLighting();
  let refresh;
  const renderer = new T.WebGPURenderer({
    antialias: true,
    preserveDrawingBuffer: true,
  });
  await renderer.init();
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.025, 1200);
  const canvas = renderer.domElement;
  host.append(canvas);
  const orbit = new OrbitControls(camera, canvas),
    gizmo = new TransformControls(camera, canvas);
  const helper = gizmo.getHelper(),
    grid = new T.GridHelper(100, 100, 0x718699, 0x89929a);
  grid.material.transparent = true;
  grid.material.opacity = 0.34;
  grid.position.y = 0.004;
  gizmo.setSize(0.78);
  scene.add(helper, grid);
  const env = new RoomEnvironment(),
    gen = new T.PMREMGenerator(renderer);
  scene.environment = gen.fromScene(env, 0.04).texture;
  env.dispose();
  const weather = weatherSystem(scene);
  let elapsed = 0,
    frameClimate = null,
    transitioning = false;
  function animate(t, shot = false) {
    elapsed = t;
    const transitioningNow = shot && Object.hasOwn(skies, current.transition);
    if (transitioningNow) {
      const e = { env: { ...current.env }, climate: { ...current.climate } };
      season(e, current.transition);
      const f = Math.min(1, Math.max(0, t / current.duration)),
        w = f * f * (3 - 2 * f);
      for (const k of ["sky", "sun"])
        e.env[k] = new T.Color(current.env[k]).lerp(new T.Color(e.env[k]), w);
      for (const k of ["height", "power", "fill", "fog"])
        e.env[k] = T.MathUtils.lerp(current.env[k], e.env[k], w);
      for (const k of ["rain", "wind", "steam", "cloud", "wet"])
        e.climate[k] = T.MathUtils.lerp(current.climate[k], e.climate[k], w);
      light(e.env);
      weather.set(t, e);
      frameClimate = e.climate;
    } else {
      if (transitioning) light(current.env);
      weather.set(t, current);
      frameClimate = null;
    }
    transitioning = transitioningNow;
    if (weather.moving || current?.tour || shot) draw();
  }
  let finish;
  const studio = scene.environment;
  let probe = null;
  function reflections(point) {
    scene.environment = studio;
    if (probe) {
      probe.dispose();
      probe = null;
    }
    if (point) {
      const previous = preview;
      clean(true);
      try {
        paintFrame();
        probe = gen.fromScene(scene, 0.015, 0.08, 800, {
          position: V(point),
          size: 128,
        });
        scene.environment = probe.texture;
      } finally {
        clean(previous);
      }
    }
    draw();
  }
  const sun = new T.DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00022;
  sun.shadow.normalBias = 0.013;
  sun.shadow.radius = 2;
  scene.add(sun, sun.target);
  const markers = new T.Group();
  scene.add(markers);
  const ray = new T.Raycaster(),
    roots = new Map();
  let dirty = true,
    active = "",
    mode = "",
    current,
    preview = false;
  function draw() {
    dirty = true;
  }
  function size() {
    if (!host.clientHeight) return;
    renderer.setPixelRatio(Math.min(1.5, devicePixelRatio));
    renderer.setSize(host.clientWidth, host.clientHeight);
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.updateProjectionMatrix();
    draw();
  }
  new ResizeObserver(size).observe(host);
  size();
  orbit.addEventListener("change", draw);
  gizmo.addEventListener("change", draw);
  gizmo.addEventListener("dragging-changed", (e) => (orbit.enabled = !e.value));
  // Resize all mirrors before the first pass can bind a sibling's old texture.
  let lastWidth, lastHeight;
  function paintFrame() {
    if (lastWidth !== canvas.width || lastHeight !== canvas.height) {
      lastWidth = canvas.width;
      lastHeight = canvas.height;
      scene.traverse(({pubReflection: mirror}) => {
        if (!mirror) return;
        const scale = mirror.resolutionScale;
        for (const target of mirror.renderTargets.values())
          target.setSize(Math.round(lastWidth * scale), Math.round(lastHeight * scale));
      });
    }
    if(current) indirect.update(current);
    if(current?.tour && path?.length===165) renderer.toneMappingExposure=current.env.exposure*(preview?phoneGain(elapsed):1);
    for (const o of roots.values())
      o.children[0]?.userData.pubTick?.(elapsed, camera);
    camera.updateMatrixWorld();
    let count = 0,
      total = 0;
    for (const o of roots.values())
      if (o.visible && o.streams.length) {
        o.updateMatrixWorld(true);
        for (const stream of o.streams) {
          const [a, b] = stream(camera, canvas.height);
          count += a;
          total += b;
        }
      }
    const info = document.getElementById("budget");
    if (info) {
      info.hidden = !total;
      if (total)
        info.textContent =
          Math.round(count / 3000) +
          "k / " +
          Math.round(total / 3000) +
          "k scan triangles";
    }
    if (current?.film?.enabled && renderer.backend.isWebGPUBackend) {
      finish ??= film(renderer, scene, camera);
      finish(current.film, orbit.target, current.tour && current.nodes.some(n => n.kind === "taproom"));
    } else renderer.render(scene, camera);
  }
  function render() {
    if (dirty) {
      dirty = false;
      paintFrame();
    }
  }
  function view(v) {
    camera.position.fromArray(v.eye);
    camera.fov = v.fov;
    camera.updateProjectionMatrix();
    orbit.target.fromArray(v.aim);
    orbit.update();
    draw();
  }
  function read() {
    return key(camera.position.toArray(), orbit.target.toArray(), camera.fov);
  }
  function light(e) {
    if (!scene.background) scene.background = new T.Color();
    scene.background.set(e.sky);
    if (e.fog) {
      scene.fog ??= new T.FogExp2(e.sky, e.fog);
      scene.fog.color.set(e.sky);
      scene.fog.density = e.fog;
    } else scene.fog = null;
    sun.color.set(e.sun);
    sun.intensity = e.power;
    sun.position.setFromSphericalCoords(
      44,
      (90 - e.height) * rad,
      e.azimuth * rad,
    );
    sun.castShadow = !!e.shadow;
    const a = e.span * 0.5;
    Object.assign(sun.shadow.camera, {
      left: -a,
      right: a,
      top: a,
      bottom: -a,
      near: 0.5,
      far: 110,
    });
    sun.shadow.camera.updateProjectionMatrix();
    renderer.toneMappingExposure = e.exposure;
    scene.environmentIntensity = e.fill;
    draw();
  }
  function select(id, tool = mode) {
    active = id;
    mode = tool;
    gizmo.detach();
    const o = roots.get(active);
    if (o && o.visible && mode && !preview) {
      gizmo.setMode(mode);
      gizmo.attach(o);
    }
    draw();
  }
  function disposeMat(o) {
    o.userData.custom?.dispose();
    for (const tex of o.userData.maps || []) tex?.dispose();
    o.userData.maps = null;
    o.userData.custom = null;
  }
  function remove(id) {
    const o = roots.get(id);
    if (!o) return;
    scene.remove(o);
    roots.delete(id);
    disposeMat(o);
    o.traverse((c) => {
      if (!o.userData.shared) {
        c.geometry?.dispose();
        for (const m of [c.userData.original || c.material].flat())
          m?.dispose();
      }
    });
    if (active === id) select("");
    draw();
  }
  function apply(n, syncing=false) {
    if (!syncing && (n.light || n.kind.startsWith("tap"))) {
      clearTimeout(refresh);
      refresh=setTimeout(()=>{ indirect.prepare(current); draw(); },300);
    }
    const o = roots.get(n.id);
    if (!o) return;
    o.position.fromArray(n.p);
    o.scale.fromArray(n.s);
    o.rotation.set(...n.r.map((x) => x * rad));
    o.visible = n.visible;
    const l = o.userData.light;
    if (l) {
      l.color.set(n.light.color);
      l.intensity = n.light.power;
      l.distance = n.light.range;
      if (l.isSpotLight) {
        l.angle = (n.light.angle ?? 38) * rad;
        l.castShadow = !!n.light.shadow;
        l.shadow.mapSize.set(1024, 1024);
        l.shadow.normalBias = 0.006;
        l.shadow.bias = -0.00017;
        l.shadow.camera.near = 0.18;
        l.shadow.radius = 2.6;
      }
    }
    const m = n.mat,
      u = o.userData;
    if (!m && u.custom) {
      o.traverse((c) => {
        if (c.isMesh) c.material = c.userData.original;
      });
      disposeMat(o);
      u.signature = null;
    }
    if (m) {
      if (!u.custom) {
        u.custom = new T.MeshPhysicalMaterial({ side: T.DoubleSide });
        o.traverse((c) => {
          if (c.isMesh) c.material = u.custom;
        });
      }
      const mat = u.custom;
      mat.color.set(m.color);
      mat.emissive.set(m.color);
      mat.emissiveIntensity = m.glow;
      mat.roughness = m.rough;
      mat.metalness = m.metal;
      mat.transmission = m.glass;
      mat.thickness = 0.12;
      mat.ior = 1.48;
      const sig = [m.tex, m.base, m.normal, m.roughness].join("|");
      if (u.signature !== sig) {
        u.signature = sig;
        u.pending = maps(m, current.files).then((arr) => {
          if (u.signature !== sig || u.custom !== mat) {
            arr.forEach((x) => x?.dispose());
            return;
          }
          for (const tex of u.maps || []) tex?.dispose();
          u.maps = arr;
          [mat.map = null, mat.normalMap = null, mat.roughnessMap = null] = arr;
          for (const tex of arr) tex?.repeat.setScalar(m.tile);
          mat.needsUpdate = true;
          draw();
        });
      }
      for (const tex of u.maps || []) tex?.repeat.setScalar(m.tile);
    }
    draw();
  }
  async function sync(d) {
    current = d;
    clearTimeout(refresh);
    indirect.prepare(d);
    light(d.env);
    const batch = { layout: d.layout },
      signature = JSON.stringify(d.layout);
    for (const [id, o] of roots)
      if (o.layout && o.layout !== signature) remove(id);
    for (const id of roots.keys())
      if (!d.nodes.some((n) => n.id === id)) remove(id);
    for (const n of d.nodes) {
      if (!roots.has(n.id)) {
        const model = await create(n.kind, d.files, batch),
          o = new T.Group();
        o.userData.shared = !!(d.files[n.kind] || window.packs[n.kind]?.asset);
        o.add(model);
        o.userData.node = n.id;
        if (["mountains", "grove", "garden", "momiji"].includes(n.kind))
          o.layout = signature;
        o.streams = [];
        model.traverse((c) => {
          if (c.scanPages) o.streams.push(pagesFor(c, c.scanPages));
          if (c.isMesh) {
            c.receiveShadow = true;
            c.castShadow =
              !c.noShadow &&
              !c.material.isMeshBasicMaterial &&
              !c.material.transparent &&
              (!c.isInstancedMesh || !!c.casts);
            if (n.kind.startsWith("tap")) c.material = indirect.shade(c.material);
            c.userData.original = c.material;
          }
          if (c.isLight) o.userData.light = c;
        });
        if (o.userData.light) {
          const pin = new T.Mesh(
            new T.OctahedronGeometry(0.105),
            new T.MeshBasicMaterial({ color: 0xffd594, wireframe: true }),
          );
          pin.visible = !preview;
          o.userData.pin = pin;
          o.add(pin);
        }
        roots.set(n.id, o);
        scene.add(o);
      }
      apply(n,true);
      await roots.get(n.id).userData.pending;
    }
    select(active);
    weather.configure(d, roots);
    reflections(d.probe);
    draw();
  }
  function pick(x, y, ground = false) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        ((x - r.x) / r.width) * 2 - 1,
        1 - ((y - r.y) / r.height) * 2,
      ),
      camera,
    );
    if (ground)
      return ray.ray
        .intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), new T.Vector3())
        ?.toArray();
    const hit = ray
      .intersectObjects(
        [...roots.values()].filter((o) => o.visible),
        true,
      )
      .find(
        (h) =>
          h.object.isMesh &&
          h.object.visible &&
          h.object.material.colorWrite !== false,
      );
    let o = hit?.object;
    while (o && !o.userData.node) o = o.parent;
    return o?.userData.node;
  }
  function focus(id) {
    const o = roots.get(id);
    if (!o) return;
    const b = new T.Box3().setFromObject(o),
      center = b.getCenter(new T.Vector3()),
      radius = Math.max(0.6, b.getSize(new T.Vector3()).length() * 0.73);
    view(
      key(
        center
          .clone()
          .addScaledVector(
            camera.getWorldDirection(new T.Vector3()),
            -radius / Math.tan((camera.fov * rad) / 2),
          )
          .toArray(),
        center.toArray(),
        camera.fov,
      ),
    );
  }
  let curve, aim, path;
  function spline(keys, show) {
    path = keys;
    for (const c of [...markers.children]) {
      markers.remove(c);
      c.geometry.dispose();
      c.material.dispose();
    }
    markers.visible = show && !preview;
    curve = aim = null;
    if (keys.length >= 2) {
      curve = new T.CatmullRomCurve3(keys.map((k) => V(k.eye)));
      aim = new T.CatmullRomCurve3(keys.map((k) => V(k.aim)));
      markers.add(
        new T.Line(
          new T.BufferGeometry().setFromPoints(curve.getPoints(160)),
          new T.LineBasicMaterial({ color: 0x43ffd4 }),
        ),
      );
      keys.forEach((k, i) => {
        const p = new T.Mesh(
          new T.SphereGeometry(0.075),
          new T.MeshBasicMaterial({ color: 0xffbd76 }),
        );
        p.position.fromArray(k.eye);
        markers.add(p);
      });
    }
    draw();
  }
  function seek(f) {
    animate(f * current.duration, true);
    if (!curve) return;
    if (current.ease)
      f = f - (0.76 * Math.sin(2 * Math.PI * f)) / (2 * Math.PI);
    const t = current.tour
        ? f
        : curve.getLength() < 1e-6
          ? f
          : curve.getUtoTmapping(f),
      p = t * (path.length - 1),
      i = Math.min(path.length - 2, Math.floor(p)),
      a = p - i;
    view(
      key(
        curve.getPoint(t).toArray(),
        aim.getPoint(t).toArray(),
        T.MathUtils.lerp(path[i].fov, path[i + 1].fov, a * a * (3 - 2 * a)),
      ),
    );

    if(current.tour && path.length===165){
      const u=t*(residual.length-1),k=Math.min(residual.length-2,Math.floor(u));
      // A symmetric filter preserves the timing of the phone's orientation track.
      const filtered = (j,axis) => .66 * residual[j][axis] + .17 * (
        residual[Math.max(0,j-1)][axis] + residual[Math.min(j+1,residual.length-1)][axis]
      );
      const [pan,tilt,roll]=[0,1,2].map(axis =>
        T.MathUtils.lerp(filtered(k,axis), filtered(k+1,axis), u-k)
      );
      camera.rotateY(-pan*.76);camera.rotateX(tilt*.84);camera.rotateZ(roll*.77);
      camera.updateMatrixWorld();
    }
  }
  function clean(v) {
    preview = v;
    if (!v && transitioning) animate(elapsed);
    grid.visible = !v && !!current.grid;
    markers.visible = !v && !!current.guide;
    for (const o of roots.values())
      if (o.userData.pin) o.userData.pin.visible = !v;
    select(active);
    draw();
  }
  return {
    get actualWeather() {
      return frameClimate || current.climate;
    },
    get shelter() {
      return weather.shelter(camera.position);
    },
    animate,
    get elapsed() {
      return elapsed;
    },
    get moving() {
      return weather.moving || !!current?.tour;
    },
    reflections,
    paintFrame,
    renderer,
    scene,
    canvas,
    orbit,
    gizmo,
    roots,
    render,
    draw,
    view,
    read,
    sync,
    apply,
    select,
    light,
    pick,
    focus,
    spline,
    seek,
    clean,
    grid,
    markers,
    camera,
  };
}

