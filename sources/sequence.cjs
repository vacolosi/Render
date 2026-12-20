const { chromium } = require("playwright-core"),
  fs = require("fs"),
  { pathToFileURL } = require("url");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-gpu", "--use-angle=d3d11"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    p.on("pageerror", (e) => console.log(e.message.slice(0, 220)));
    p.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(-160));
    });
    await p.goto(pathToFileURL("sequence.html").href);
    await p.waitForFunction(() => el("loading").hidden);
    await p.click("#export");
    await p.selectOption("#quality", process.argv[2] || "800");
    p.on("download", async (d) => {
      await d.saveAs("Three Worlds.webm");
      console.log("SAVED", fs.statSync("Three Worlds.webm").size);
    });
    await p.click("#content button:first-of-type");
    for (let i = 0; i < 150; i++) {
      await p.waitForTimeout(3000);
      let msg = await p.evaluate(() =>
        job
          ? [job.n, el("progress").textContent, slot().busy]
          : [null, el("toast").textContent],
      );
      console.log(msg);
      if (msg[0] === null) {
        await p.waitForTimeout(2000);
        break;
      }
    }
  } finally {
    await browser.close();
  }
})().catch((e) => console.log(String(e).slice(0, 240)));
