const { chromium } = require("playwright-core"),
  fs = require("fs"),
  { pathToFileURL } = require("url"),
  assert = require("node:assert");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-gpu", "--use-angle=d3d11"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    p.on("pageerror", (e) => console.log("ERROR", e.message.slice(0, 180)));
    p.on("console", (m) => {
      if (m.type() === "error") console.log("ERROR", m.text().slice(-160));
    });
    await p.goto(pathToFileURL(process.argv[2] || "sequence.html").href);
    const wait = async () => {
      await p.waitForFunction(
        () => slot()?.ready && !slot().busy && !dirty && el("loading").hidden,
        null,
        { timeout: 35000 },
      );
      await p.waitForTimeout(260);
    };
    const click = (s) => p.locator(s).first().click({ timeout: 3000 });
    const snap = (name) => p.screenshot({ path: name + ".jpg", quality: 92 });
    async function get(selector) {
      const d = p.waitForEvent("download", { timeout: 12000 });
      await click(selector);
      const a = await d;
      const file = await a.path();
      console.log(a.suggestedFilename(), fs.statSync(file).size);
      return file;
    }
    await wait();
    await snap("Preview");
    for (let i = 0; i < 3; i++) {
      if (i) {
        await p.locator(".scene").nth(i).click();
        await wait();
        await snap("ui" + i);
      }
      console.log(i, await p.locator("#size").textContent());
      if (i === 1) {
        const r = await p.locator("#stage").boundingBox(),
          x = r.x + r.width * 0.62,
          y = r.y + r.height * 0.65;
        await p.mouse.click(x, y);
        await p.waitForTimeout(400);
        console.log("Picked:", await p.evaluate(() => sel));
        assert.equal(await p.evaluate(() => sel), "mid_century_lounge_chair");
        await p.keyboard.press("w");
        await p.mouse.move(x, y);
        await p.mouse.down();
        await p.mouse.move(x + 42, y, { steps: 6 });
        await p.mouse.up();
        await wait();
        assert(await p.evaluate(() => read("x") > 0));
        await click("#undo");
        await wait();
        assert.equal(await p.evaluate(() => read("x")), 0);
        await click("[data-id=scene]");
        await wait();
      }
      const before = await p.locator("#stage").screenshot();
      await click(".key");
      await click("#next");
      await p.locator("[data-k=ev] input[type=number]").fill("1");
      await p.keyboard.press("Enter");
      await wait();
      assert.equal(await p.locator(".real").count(), 2 * (i + 1));
      assert(!before.equals(await p.locator("#stage").screenshot()));
      await click("#undo");
      await click("#redo");
      await click("#add");
      await click("#content button");
      await wait();
      console.log("added", await p.evaluate(() => anchor));
      await click("#remove");
      await click("#undo");
      await wait();
      await click("#redo");
      await wait();
    }
    const file = await get("#save");
    await click("#export");
    await get("#content button:nth-of-type(3)");
    await wait();
    await click("#export");
    await click("#content button:nth-of-type(4)");
    await p.waitForTimeout(1800);
    await get("#export");
    await p.setInputFiles("#file", file);
    await wait();
    assert.equal(await p.locator(".real").count(), 6);
    await p.reload();
    await wait();
    assert.equal(await p.locator(".real").count(), 6);
    console.log("PASS");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.log(String(e).slice(0, 450));
  process.exitCode = 1;
});
