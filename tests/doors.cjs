const { chromium } = require("playwright-core");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 540, height: 340 },
    });
    page.on("pageerror", console.error);
    await page.goto(
      pathToFileURL("dist/index.html").href + "#seed=AB1-C23&door=0-0&mute=1",
    );
    const ready = async () => {
      await page.waitForSelector("canvas[data-pose]", { timeout: 60000 });
      assert.equal(
        await page.locator("#sound").getAttribute("aria-pressed"),
        "false",
      );
      const [x, z, yaw] = JSON.parse(
        await page.locator("canvas").getAttribute("data-pose"),
      );
      assert.ok(Math.abs(x) < 34 && Math.abs(z) < 50);
      console.log(page.url(), x, z, yaw);
      return [x, z, yaw];
    };
    const enter = async () => {
      await page.mouse.click(270, 170);
      await page.waitForFunction(() => document.pointerLockElement);
      await page.evaluate(() =>
        document.dispatchEvent(new MouseEvent("mousemove", { movementX: 785 })),
      );
      await page.waitForFunction(
        () =>
          !document.querySelector("#service").hidden &&
          document
            .querySelector("#service")
            .textContent.includes("Enter BLOCK"),
      );
      const label = await page.locator("#service").textContent();
      if (label.endsWith("W27-FN6")) {
        await page.keyboard.down("s");
        await page.waitForFunction(()=>JSON.parse(document.querySelector("canvas").dataset.pose)[1]>-48.25);
        await page.keyboard.up("s");
        await page.evaluate(()=>document.dispatchEvent(new MouseEvent("mousemove",{movementY:-43})));
        await page.waitForFunction(()=>!document.querySelector("#service").hidden);
        await page.screenshot({ path: "tests/door-preview.png" });
      }
      await Promise.all([
        page.waitForEvent("load"),
        page.mouse.click(270, 170),
      ]);
      const pose = await ready();
      assert.ok(label.endsWith(await page.locator("#blockCode").textContent()));
      return pose;
    };
    const initial = await ready();
    await enter();
    assert.deepEqual(await enter(), initial);
  } finally {
    await browser.close();
  }
})();
