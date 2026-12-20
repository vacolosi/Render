import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const home = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const root = process.env.SETS || path.resolve(home, "..");
const published = fs.existsSync(
  path.join(root, "The Sun Vault/Monsoon/flight.js"),
);
const read = (f) => fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "");
const locations = {
  loft: root,
  temple: path.join(root, published ? "The Sun Vault/Monsoon" : "Monsoon"),
  orbit: path.join(root, published ? "Far Passage/Deep Field" : "Passage4"),
};
function adapt(id, name, s) {
  if (name === "set.js")
    return s.replace(
      "scene.add(object);",
      "object.userData.editor=name;scene.add(object);",
    );
  if (name === "station.js")
    return s
      .replace(
        "scene.add(hull);",
        'hull.userData.editor="station";wheel.userData.editor="wheel";scene.add(hull);',
      )
      .replace(
        "return t=>{wheel.rotation.z=t*.041;hull.rotation.y=-.41+.011*t}",
        "return (t,p)=>{wheel.rotation.z=t*.041*p.spin+p.wheelAngle;hull.rotation.y=-.41+.011*t+p.hullAngle}",
      );
  if (name === "planets.js")
    return s
      .replace(
        "scene.add(globe);",
        'globe.userData.editor="earth";scene.add(globe);',
      )
      .replace(
        "scene.add(limb);",
        'limb.userData.editor="earth";scene.add(limb);',
      )
      .replace(
        "scene.add(gas);",
        'gas.userData.editor="saturn";scene.add(gas);',
      );
  if (name === "sky.js")
    return s.replace(
      "scene.add(stars);",
      'stars.userData.editor="stars";scene.add(stars);',
    );
  if (name === "pads.js")
    return s.replace(
      "scene.add(mesh);",
      'mesh.userData.editor="lilies";scene.add(mesh);',
    );
  if (name === "visibility.js")
    return s
      .replace(
        "for(const page of asset.pages)pages.push({...page,box:",
        `
  if(scale>4||scale>.9&&z>6){
   const id=(scale>4?'lion':z<10?'roots':z<12?'stump':'bank')+(x<0?'L':'R');
   mesh.userData.editor=proxy.userData.editor=id;proxy.userData.shadowProxy=true;
  }
  for(const page of asset.pages)pages.push({...page,mesh,local:page.box,box:`,
      )
      .replace(
        "  const {width:w,height:h}=target;",
        `
  const tex=selector.material.uniforms.meta.value,n=pages.length;
  for(let i=0;i<n;i++){
   const p=pages[i];if(!p.mesh.userData.editor)continue;
   p.mesh.updateMatrixWorld();
   p.box.copy(p.local).applyMatrix4(p.mesh.matrixWorld);
   p.box.min.toArray(tex.image.data,i*4);p.box.max.toArray(tex.image.data,(i+n)*4);
  }
  tex.needsUpdate=true;
  const {width:w,height:h}=target;`,
      );
  if (name === "solver.js")
    return s
      .replace(
        "cloud.add(points);",
        "points.userData.source=o;cloud.add(points);",
      )
      .replace(
        "scene.updateMatrixWorld();\n  u.sunDir",
        "scene.updateMatrixWorld();for(const p of cloud.children)p.visible=p.userData.source.visible;\n  u.sunDir",
      );
  if (!["room.js", "flight.js"].includes(name)) return s;
  s = "import {connect,cameraRig} from 'meridian';let P;\n" + s;
  if (id === "loft") {
    s = s
      .replace(
        "Math.min(devicePixelRatio,1.5,Math.sqrt(2560000/(innerWidth*innerHeight)))",
        "1",
      )
      .replace("active?1.10:1.03", "(active?1.10:1.03)*Math.pow(2,P.ev)");
    s =
      s.slice(0, s.indexOf(" if(location.hash==='#capture')")) +
      `
  connect(scene,cam,renderer,(t,p)=>{
   P=p;sunLevel=p.sun;shafts=p.shafts;ambient.intensity=p.ambient;
   if(enabled!==!!p.bounce||bulb!==!!p.lamp){enabled=!!p.bounce;bulb=!!p.lamp;relight(true)}
   shot(t/15);cameraRig(cam,p);
   if(p.focus>0)focus=p.focus;
   for(const fn of drapes)fn(t);
   draw(t,1/30);
  });
 }).catch(e=>parent.postMessage({type:"error",meridian:1,reason:String(e)},"*"));`;
  } else if (id === "orbit") {
    s = s
      .replace("spin(time);", "spin(time,P);")
      .replace(
        "camera.updateProjectionMatrix();camera.updateMatrixWorld();",
        "cameraRig(camera,P);",
      )
      .replace(
        "uniforms:{depth:",
        "uniforms:{gain:{value:1},bloomGain:{value:1},depth:",
      )
      .replace(
        "uniform vec3 sun;",
        "uniform vec3 sun;uniform float gain,bloomGain;",
      )
      .replace("bloom*1.37", "bloom*1.37*bloomGain")
      .replace("c*=.81;", "c*=.81*gain;");
    s =
      s.slice(0, s.indexOf(" if(location.hash==='#capture')")) +
      `
  connect(scene,camera,renderer,(t,p,objects)=>{
    P=p;P.hullAngle=objects.station.ry*Math.PI/180;P.wheelAngle=objects.wheel.rz*Math.PI/180;
    light.intensity=p.key;rim.intensity=p.rim;fill.intensity=p.fill;
    quad.material.uniforms.gain.value=Math.pow(2,p.ev);quad.material.uniforms.bloomGain.value=p.bloom;
    draw(t);
  });
 }launch();`;
  } else {
    s = s
      .replace("const uni={focus:", "const uni={gainEV:{value:1},focus:")
      .replace(
        "uniform float blend,focus;",
        "uniform float gainEV,blend,focus;",
      )
      .replace("c=max(c-.003", "c=max(c*gainEV-.003")
      .replace(
        "  uni.focus.value=orbit.enabled?",
        `
   cameraRig(camera,P);sun.intensity*=P.sun;glow.intensity*=P.altar;uni.gainEV.value=2**P.ev;
   uni.focus.value=P.focus|| (orbit.enabled?`,
      )
      .replace("distanceTo(orbit.target):0;", "distanceTo(orbit.target):0);");
    s =
      s.slice(0, s.indexOf(" let exposure;")) +
      `
   pollen.userData.editor="pollen";
   connect(scene,camera,renderer,(t,p)=>{
    P=p;pan=p.pan;lampOffset=p.offset;uni.airOn.value=p.mist;uni.multiOn.value=p.scatter;
    uni.waterOn.value=p.water;transmission.value=p.leaves;indirect.value=p.bounce;
    draw(t);
   });
  }launch();`;
  }
  return s;
}
for (const [id, dir] of Object.entries(locations)) {
  if (process.argv[2] && id !== process.argv[2]) continue;
  const file = id === "loft" ? "room.js" : "flight.js";
  const output = await build({
    entryPoints: [path.join(dir, file)],
    bundle: true,
    write: false,
    minify: true,
    nodePaths: [path.join(home, "node_modules")],
    loader: { ".jpg": "dataurl", ".png": "dataurl", ".bin": "binary" },
    plugins: [
      {
        name: "studio",
        setup(ctx) {
          ctx.onResolve({ filter: /^meridian$/ }, () => ({
            path: path.join(home, "sources/engine.js"),
          }));
          ctx.onLoad({ filter: /\.js$/ }, (args) =>
            path.dirname(args.path) === dir
              ? {
                  contents: adapt(
                    id,
                    path.basename(args.path),
                    read(args.path),
                  ),
                  loader: "js",
                }
              : undefined,
          );
        },
      },
    ],
  });
  let shell =
    '<!doctype html><meta charset="utf-8"><body><script>/*bundle*/</script>';
  if (id === "loft") {
    const assets = {};
    for (const [key] of JSON.parse(read(path.join(dir, "set.json")))) {
      const folder = path.join(dir, "models", key),
        g = JSON.parse(read(path.join(folder, key + ".gltf")));
      for (const x of [...g.images, ...g.buffers]) {
        const mime = x.uri.endsWith(".bin")
          ? "application/octet-stream"
          : x.uri.endsWith(".png")
            ? "image/png"
            : "image/jpeg";
        x.uri =
          "data:" +
          mime +
          ";base64," +
          fs
            .readFileSync(path.join(folder, decodeURIComponent(x.uri)))
            .toString("base64");
      }
      assets[key] = g;
    }
    shell = read(path.join(dir, "shell.html")).replace(
      "<!--assets-->",
      () =>
        '<script type="application/json" id="models">' +
        JSON.stringify(assets).replaceAll("<", "\\u003c") +
        "</script>",
    );
  }
  shell = shell
    .replace(
      "<body>",
      "<body><style>body{margin:0!important;background:#0d1014!important;overflow:hidden;display:grid;place-items:center;height:100vh}#ui,#loading{display:none!important}canvas{display:block}</style>",
    )
    .replace("/*bundle*/", () =>
      output.outputFiles[0].text.replaceAll("</script", "<\\/script"),
    );
  fs.writeFileSync(path.join(home, "runtime", id + ".html"), shell);
  console.log(id, shell.length);
}
