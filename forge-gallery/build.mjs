import { build } from "esbuild";
import * as THREE from "three/webgpu";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const home = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(home);
fs.mkdirSync("library", { recursive: true });
const root = process.env.SETS || path.dirname(home),
  prod = fs.existsSync(path.join(root, "The Sun Vault/Monsoon/flight.js"));
const temple = path.join(root, prod ? "The Sun Vault/Monsoon" : "Monsoon"),
  orbit = path.join(root, prod ? "Far Passage/Deep Field" : "Passage4");
const read = (f) => fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "");
const save = (k, v) =>
  fs.writeFileSync(
    "library/" + k + ".js",
    "window.packs." + k + "=" + JSON.stringify(v),
  );
const url = (f) =>
  "data:" +
  (f.endsWith(".bin")
    ? "application/octet-stream"
    : f.endsWith(".png")
      ? "image/png"
      : "image/jpeg") +
  ";base64," +
  fs.readFileSync(f).toString("base64");
if (!fs.existsSync("library/cedar.js") || process.argv[2] === "packs")
  save(
    "cedar",
    ["bark_brown_02", "forest_ground_04", "mossy_rock"].flatMap((k) =>
      ["Diffuse", "nor_gl"].map((a) => url(path.join(temple, k + a + ".jpg"))),
    ),
  );
const common = {
  bundle: true,
  minify: true,
  loader: { ".bin": "binary", ".jpg": "dataurl", ".png": "dataurl" },
  nodePaths: [path.join(home, "node_modules")],
};
if (!["ui", "thumb", "gallery"].includes(process.argv[2])) {
  for (const key of fs.readdirSync(path.join(root, "models"))) {
    const dir = path.join(root, "models", key),
      file = path.join(dir, key + ".gltf");
    if (!fs.existsSync(file)) continue;
    const g = JSON.parse(read(file));
    for (const part of [...g.buffers, ...g.images])
      part.uri = url(path.join(dir, decodeURIComponent(part.uri)));
    save(key, g);
  }
  save(
    "wood",
    ["Diffuse", "nor_gl", "Rough"].map((x) =>
      url(path.join(root, "textures/wood_floor_worn" + x + ".jpg")),
    ),
  );
  save(
    "stone",
    ["Diffuse", "nor_gl", "Rough"].map((x) =>
      url(path.join(root, "textures/grey_plaster" + x + ".jpg")),
    ),
  );
  save("earth", url(path.join(orbit, "earth.jpg")));
  let loft = read(path.join(root, "room.js"));
  loft =
    loft
      .slice(0, loft.indexOf("const scene="))
      .split("\n")
      .filter((l) =>
        /RoundedBoxGeometry|import \* as T|nearField|textures\/|limewash|district|outside/.test(
          l,
        ),
      )
      .join("\n") +
    "export function make(scene){" +
    loft
      .slice(loft.indexOf("let seed=47;"), loft.indexOf("const scars=wear"))
      .replace("const updateGI=bake(surfaces,sun);", "")
      .replace(
        "outside(box,round,wallMap,wallNormal);",
        "outside(box,round,wallMap,wallNormal);district(scene);",
      )
      .replaceAll("scene.add(sun);", "")
      .replaceAll("scene.add(ambient);", "") +
    "}";
  for (const [key, dir, contents] of [
    ["apartment", root, loft],
    ["station", orbit, "export {outpost as make} from './station.js'"],
    ["jungle", temple, "export {garden as make} from './garden.js'"],
  ]) {
    await build({
      ...common,
      stdin: { contents, resolveDir: dir },
      outfile: "library/" + key + ".js",
      globalName: "Pack_" + key,
      plugins: [
        {
          name: "shared",
          setup(c) {
            c.onResolve({ filter: /^three$/ }, () => ({
              path: "gpu",
              namespace: "shared",
            }));
            c.onLoad({ filter: /.*/, namespace: "shared" }, () => ({
              contents:
                "export const {" +
                Object.keys(THREE).join(",") +
                "}=window.MeridianGPU",
            }));
            c.onLoad({ filter: /district\.js$/ }, (args) => {
              let src = read(args.path);
              src =
                src.slice(0, src.indexOf("const dome=")) +
                src.slice(src.indexOf("function facade"));
              src =
                src.slice(0, src.indexOf("const eye=")) +
                src.slice(src.indexOf("for(let j=-6"));
              src =
                src.slice(0, src.indexOf("const mat=new T.ShaderMaterial")) +
                "const mat=new T.MeshStandardMaterial({map:k<4?facade(k):null,roughness:.95,emissive:0x292b33});" +
                src.slice(src.indexOf("const batch=new"));
              return {
                contents:
                  src.slice(0, src.indexOf("blocks.overrideMaterial")) +
                  "scene.add(...blocks.children.slice());}",
              };
            });
            c.onLoad({ filter: /transmission\.js$/ }, () => ({
              contents:
                "export const transmission={value:1};export function leafLight(){}",
            }));
            c.onLoad({ filter: /visibility\.js$/ }, () => ({
              contents: `import * as T from 'three'
 export function hierarchy(scene){
 return {add(asset,material,x,y,z,scale,turn){
 const g=asset.g
 
 const o=new T.Mesh(g,material);o.position.set(x,y,z);o.rotation.y=turn;o.scale.setScalar(scale);o.castShadow=o.receiveShadow=true
 o.scanPages=asset.pages;o.name=(scale>4?'Guardian':z<10?'Roots':z<12?'Stump':'Far roots')+(x<0?' W':' E')
 scene.add(o)
 }}
 }`,
            }));
          },
        },
      ],
    });
  }
}
await build({
  ...common,
  entryPoints: [
    process.argv[2] === "thumb" ? "forge-gallery/thumbnail.js" : "forge-gallery/editor.js",
  ],
  outfile:
    process.argv[2] === "thumb"
      ? "thumb.js"
      : process.argv[2] === "gallery"
        ? "gallery-world.js"
        : process.argv[2] === "scan"
          ? "scan-world.js"
          : "world.js",
  plugins: [
    {
      name: "addons",
      setup(c) {
        c.onResolve({ filter: /^three$/ }, () => ({
          path: fileURLToPath(import.meta.resolve("three/webgpu")),
        }));
        c.onResolve({ filter: /^three\/addons\// }, (args) => ({
          path: fileURLToPath(import.meta.resolve(args.path)),
        }));
        c.onResolve({ filter: /^three\/webgpu$/ }, () => ({
          path: fileURLToPath(import.meta.resolve("three/webgpu")),
        }));
      },
    },
  ],
});
