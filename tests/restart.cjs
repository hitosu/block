const { chromium } = require("playwright-core");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 960, height: 540 },
    });
    page.setDefaultTimeout(90000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    let release;
    const pending = new Promise((resolve) => {
      release = resolve;
    });
    await page.route("**/title.webp", async (route) => {
      await pending;
      await route.continue();
    });
    await page.goto(process.argv[2] || pathToFileURL("dist/index.html").href, {
      waitUntil: "domcontentloaded",
    });
    assert.ok(await page.isVisible("#menu"));
    assert.ok(await page.isHidden("#home"));
    assert.ok(await page.isHidden("#sound"));
    assert.equal(
      await page
        .locator("#menu")
        .evaluate((el) => getComputedStyle(el).backgroundColor),
      "rgb(6, 9, 22)",
    );
    release();
    await page.waitForLoadState();
    await page.fill("#seed", "ABC-123");
    await page.click("#start");
    await page.waitForSelector("canvas[data-pose]");
    await page.waitForSelector("#menu", { state: "detached" });
    await page.evaluate(() => {
      window.original = [
        window.cityAudio,
        window.blockAssets,
        document.querySelector("canvas[data-pose]"),
      ];
    });
    const requests = [];
    page.on("request", (r) => {
      if (
        ["document", "script", "xhr", "fetch"].includes(r.resourceType()) &&
        !r.url().startsWith("blob:")
      )
        requests.push(r.url());
    });
    for (const code of ["MNG-004", "MNG-004"]) {
      await page.click("#home");
      assert.ok(await page.isHidden("#home"));
      assert.equal(new URL(page.url()).hash, "");
      await page.fill("#seed", code);
      await page.click("#start");
      await page.waitForSelector("#travel", { state: "hidden" });
      assert.equal(new URL(page.url()).hash, "#seed=" + code);
      assert.ok(
        await page.evaluate(() => {
          const [audio, assets, canvas] = window.original;
          return (
            audio === window.cityAudio &&
            assets === window.blockAssets &&
            canvas === document.querySelector("canvas[data-pose]") &&
            canvas.dataset.pose === "[0,10.75,0]"
          );
        }),
      );
      await page.keyboard.down("ArrowRight");
      await page.waitForFunction(
        () => JSON.parse(window.original[2].dataset.pose)[2] < 0,
      );
      await page.keyboard.up("ArrowRight");
    }
    assert.deepEqual(requests, []);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
