const fs = require("fs"),
  path = require("path"),
  { chromium } = require("playwright-core");
(async () => {
  const out = process.argv[2],
    dir = path.join(out, "SourceArt");
  fs.mkdirSync(path.join(dir, "Textures"), { recursive: true });
  fs.mkdirSync(path.join(out, "Saved"), { recursive: true });
  const fd = fs.openSync(path.join(out, "Saved", "mesh.bin"), "w");
  require("esbuild").buildSync({
    entryPoints: ["ue_capture.js"],
    bundle: true,
    outfile: "ue_capture.bin.js",
  });
  fs.writeFileSync(
    "ue_scene.html",
    '<!doctype html><script src="ue_capture.bin.js"></script>',
  );
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage();
    p.on("pageerror", (e) => console.error(e.message.slice(0, 250)));
    p.on("console", (m) => {
      if (m.type() === "log") console.log(m.text().slice(0, 200));
    });
    await p.exposeFunction("consume", (s) =>
      fs.writeSync(fd, Buffer.from(s, "base64")),
    );
    await p.exposeFunction("png", (id, s) => {
      if (!/^t\d+$/.test(id)) throw Error("invalid");
      fs.writeFileSync(
        path.join(dir, "Textures", id + ".png"),
        Buffer.from(s, "base64"),
      );
    });
    await p.goto(require("url").pathToFileURL("ue_scene.html").href);
    const meta = await p.evaluate(
      (d) => capture(d),
      require("./Culpeper-Match.world.json"),
    );
    fs.writeFileSync(
      path.join(out, "Saved", "capture.json"),
      JSON.stringify(meta),
    );
    fs.writeFileSync(path.join(dir, "Walk.json"), JSON.stringify(meta.camera));
  } finally {
    fs.closeSync(fd);
    await browser.close();
  }
})().catch((e) => {
  console.error(String(e).slice(0, 700));
  process.exitCode = 1;
});
