// Run from the studio root with the local Culpeper library installed.
const { chromium } = require("playwright-core");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-gpu", "--use-angle=d3d11"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1600, height: 960 },
    });
    page.setDefaultTimeout(120000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.text().includes("Pub GI")) console.log(m.text());
      if (m.type() === "error" || /GPUValidationError/.test(m.text()))
        errors.push(m.text().slice(0, 200));
    });
    await page.goto(pathToFileURL("Culpeper-Sweep.html").href);
    await page.waitForFunction(() => document.getElementById("loading").hidden);
    await page.keyboard.press("Escape");
    const change = (selector, value) =>
      page
        .locator(selector)
        .first()
        .evaluate(
          (input, value) => {
            input.value = value;
            input.dispatchEvent(new Event("input", { bubbles: true }));
          },
          value,
          { timeout: 12000 },
        );
    for (const t of [0, 9, 19]) {
      for (const state of ["off", "on", "repeat"]) {
        await change('[data-field="film.indirect"]', state === "off" ? 0 : 1.5);
        await change("#scrub", t / 24);
        await page.click("#export");
        await page.selectOption("#width", "1920");
        await page.selectOption("#format", "1.77777778");
        const ready = page.waitForEvent("download");
        await page.click("#still");
        const file = "gi-" + t + "-" + state + ".png";
        await (await ready).saveAs(file);
        console.log(file);
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
