const { chromium } = require("playwright-core"),
  { pathToFileURL } = require("url"),
  fs = require("fs"),
  assert = require("assert");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-gpu", "--use-angle=d3d11"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => {
      console.log("ERR", e.stack.slice(0, 260));
      errors.push(e.message);
    });
    p.on("console", (m) => {
      if (["warning", "error"].includes(m.type()))
        console.log(m.type(), m.text().slice(0, 160));
    });
    const wait = async () => {
      await p.waitForSelector("#loading[hidden]", {
        state: "attached",
        timeout: 22000,
      });
      await p.waitForTimeout(500);
    };
    const click = async (s) => p.locator(s).first().click();
    const shot = (k) => p.screenshot({ path: k + ".jpg", quality: 94 });
    const file = async (s) => {
      const d = p.waitForEvent("download", { timeout: 18000 });
      await click(s);
      const f = await d,
        loc = await f.path();
      console.log(f.suggestedFilename(), fs.statSync(loc).size);
      return loc;
    };
    await p.goto(pathToFileURL(process.argv[2] || "index.html").href);
    await wait();
    await shot("Worlds");
    assert.equal(await p.locator("#count").textContent(), "24");
    await click("[data-sky=dawn]");
    await wait();
    assert.equal(
      await p.locator('[data-field="climate.rain"]').first().inputValue(),
      "0",
    );
    await shot("Dawn");
    await click("[data-sky=dusk]");
    await wait();
    assert.equal(
      await p.locator('[data-field="env.sky"]').inputValue(),
      "#3d577a",
    );
    await shot("Dusk");
    await click("[data-sky=storm]");
    await wait();
    assert.equal(
      await p.locator('[data-field="climate.rain"]').first().inputValue(),
      "1",
    );
    await click("#landscape");
    await p.locator("#seed").fill("161");
    await p.locator("#density").fill("0.55");
    await click("#applyLand");
    await wait();
    await p.selectOption("#transition", "dusk");
    await click("#director");
    await click("[data-move=zoom]");
    await click("#generateShot");
    await p.waitForTimeout(540);
    await p.keyboard.press("Escape");
    const state = JSON.parse(fs.readFileSync(await file("#save"), "utf8"));
    assert.equal(state.transition, "dusk");
    assert.equal(state.layout.seed, 161);
    assert.equal(state.path.length, 9);
    await click("#undo");
    await wait();
    await click("#undo");
    await wait();
    await click("#listen");
    await p.waitForTimeout(200);
    await click("#listen");
    await p.reload();
    await wait();
    console.log("Weather, procedural layers and director passed");

    await click("[data-tab=camera]");
    await shot("Camera");
    await click("[data-tab=models]");
    await click("[data-action=probe]");
    await wait();
    await click("[data-action=studio]");
    console.log(await p.locator("#badge").textContent());
    await click("#new");
    await click("[data-template=empty]");
    await wait();
    await click("[data-tab=build]");
    await click("[data-key=floor]");
    await wait();
    await p.dragAndDrop("[data-key=cube]", "canvas");
    await wait();
    console.log("objects", await p.locator("#count").textContent());
    await click("[data-tab=materials]");
    await click("[data-key=Oak]");
    await wait();
    await click("[data-map=base]");
    await p.setInputFiles("#image", {
      name: "test.jpg",
      mimeType: "image/jpeg",
      buffer: fs.readFileSync("media/loft.jpg"),
    });
    await wait();
    await click("#copy");
    await wait();
    await click("#undo");
    await wait();
    await click("#redo");
    await wait();
    await p.locator('[data-field="p.0"]').fill("2");
    await p.keyboard.press("Enter");
    await shot("Edit");
    await click("[data-tab=models]");
    await p.setInputFiles("#source", {
      name: "test.obj",
      mimeType: "text/plain",
      buffer: Buffer.from("v 0 0 0\nv 1 0 0\nv 0 2 0\nf 1 2 3"),
    });
    await wait();
    await p.setInputFiles("#source", {
      name: "sample.glb",
      mimeType: "model/gltf-binary",
      buffer: fixture(),
    });
    await wait();
    await click("[data-tab=camera]");
    await click("[data-cam=new]");
    const r = await p.locator("canvas").boundingBox();
    await p.mouse.move(r.x + 100, r.y + 100);
    await p.mouse.down();
    await p.mouse.move(r.x + 205, r.y + 135, { steps: 8 });
    await p.mouse.up();
    await click("[data-cam=new]");
    await click("[data-cam=edit]");
    await p.locator("#lens").fill("38");
    await click("#applyPoint");
    await p.locator("#duration").fill("1");
    await p.keyboard.press("Enter");
    await click("#play");
    await p.waitForTimeout(1200);
    await shot("Shot");
    const loc = await file("#save"),
      doc = JSON.parse(fs.readFileSync(loc, "utf8"));
    console.log(
      doc.nodes.map((n) => [n.name, n.p]),
      doc.path,
      doc.duration,
      Object.keys(doc.files).length,
    );
    assert.equal(doc.nodes.length, 5);
    assert.notDeepEqual(doc.path[0].eye, doc.path[1].eye);
    await click("#export");
    fs.copyFileSync(await file("#still"), "still.png");
    await click("#export");
    fs.copyFileSync(await file("#movie"), "camera.webm");
    await p.setInputFiles("#project", loc);
    await wait();
    await p.reload();
    await wait();
    console.log("reloaded", await p.locator("#count").textContent());
    assert.equal(await p.locator("#count").textContent(), "5");
    for (const k of ["loft", "orbit", "temple", "gallery"]) {
      await click("#new");
      await click("[data-template=" + k + "]");
      await wait();
      console.log(k, await p.locator("#count").textContent());
      if (k === "temple")
        assert.equal(await p.locator("#count").textContent(), "11");
      await shot("world" + k);
    }
    assert.equal(errors.length, 0);
    console.log("PASS");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.log(String(e).slice(0, 600));
  process.exitCode = 1;
});
function fixture() {
  const binary = Buffer.from(
    new Float32Array([-1, 0, 0, 1, 0, 0, 0, 1, 0]).buffer,
  );
  const json = JSON.stringify({
    asset: { version: "2.0" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    buffers: [{ byteLength: 36 }],
    bufferViews: [{ buffer: 0, byteLength: 36 }],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: 3,
        type: "VEC3",
        min: [-1, 0, 0],
        max: [1, 1, 0],
      },
    ],
  });
  const chunk = Buffer.from(json.padEnd(Math.ceil(json.length / 4) * 4));
  const words = (...v) => Buffer.from(new Uint32Array(v).buffer);
  return Buffer.concat([
    words(
      0x46546c67,
      2,
      chunk.length + binary.length + 28,
      chunk.length,
      0x4e4f534a,
    ),
    chunk,
    words(binary.length, 0x004e4942),
    binary,
  ]);
}
