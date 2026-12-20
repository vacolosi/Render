const { chromium } = require("playwright-core"),
  { pathToFileURL } = require("url");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-gpu", "--use-angle=d3d11"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 840, height: 520 } });
    let count = 0;
    p.on("pageerror", (e) => console.log("ERR", e.stack.slice(0, 450)));
    p.on("console", (m) => {
      if (["warning", "error"].includes(m.type()) && count++ < 12)
        console.log(m.type(), m.text().slice(0, 170));
    });
    await p.goto(pathToFileURL("probe.html").href);
    await p.waitForFunction(() => window.api);
    console.log(
      "webgpu",
      await p.evaluate(() => api.renderer.backend.isWebGPUBackend),
    );
    for (const k of []) {
      try {
        await p.evaluate((k) => debug(k), k);
        await p.waitForTimeout(750);
        await p.evaluate(() => {
          api.draw();
          api.render();
        });
        await p.waitForTimeout(300);
        await p.screenshot({ path: "test" + k + ".jpg" });
        console.log(k);
      } catch (e) {
        console.log(String(e).slice(0, 360));
      }
    }
    await p.setViewportSize({ width: 192, height: 142 });
    await p.waitForTimeout(350);
    for (const k of ["mid_century_lounge_chair"]) {
      await p.evaluate((k) => thumbs(k), k);
      await p.waitForTimeout(850);
      await p.evaluate(() => {
        api.draw();
        api.render();
      });
      await p.waitForTimeout(250);
      await p.screenshot({ path: "thumbs/" + k + ".jpg" });
      console.log(k);
    }
  } finally {
    await b.close();
  }
})().catch((e) => console.log(String(e).slice(0, 400)));
