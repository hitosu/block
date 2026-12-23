const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright-core");

(async () => {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      userAgent: "Mozilla/5.0 (Android 14) Mobile",
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      window.requests = [];
      let active = null;
      Object.defineProperty(document, "fullscreenElement", {
        get: () => active,
      });
      Element.prototype.requestFullscreen = async () => {
        requests.push(navigator.userActivation.isActive);
        if (window.denyFullscreen) throw Error("Unavailable");
        active = document.documentElement;
        document.dispatchEvent(new Event("fullscreenchange"));
      };
      document.exitFullscreen = async () => {
        active = null;
        document.dispatchEvent(new Event("fullscreenchange"));
      };
      screen.orientation.lock = async (mode) => {
        requests.push(mode);
        throw Error("Rotation disabled");
      };
    });
    await page.goto(pathToFileURL("dist/index.html").href + "#seed=AAA-004");
    assert.equal(
      await page.getByRole("link", { name: "HITOSU" }).getAttribute("href"),
      "https://hitosu.github.io/",
    );
    await page.tap("#start");
    await page.waitForSelector("canvas[data-pose]", { timeout: 120000 });
    assert.deepEqual(await page.evaluate(() => requests), [true, "landscape"]);
    const canvas = page.locator("canvas[data-pose]");
    const dimensions = () =>
      canvas.evaluate((c) => [c.clientWidth, c.clientHeight]);
    assert.deepEqual(await dimensions(), [844, 390]);
    assert.equal(
      await canvas.evaluate((c) => getComputedStyle(c).webkitTapHighlightColor),
      "rgba(0, 0, 0, 0)",
    );
    await page.tap("#mapButton");
    assert.equal(await page.locator("#blockMap .north").textContent(), "N →");
    const stick = await page.locator("#stick").boundingBox();
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, touchPoints) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    const a = { x: stick.x + 54, y: stick.y + 54, id: 1 };
    const b = { x: 180, y: 540, id: 2 };
    await touch("touchStart", [a, b]);
    await touch("touchMove", [
      { ...a, x: a.x + 35 },
      { ...b, y: b.y - 85 },
    ]);
    await page.waitForFunction(() => {
      const [, z, yaw] = JSON.parse(
        document.querySelector("canvas").dataset.pose,
      );
      return z < 10.68 && yaw > 0.2;
    });
    await touch("touchEnd", []);
    await page.tap("#full");
    await page.waitForFunction(
      () => document.querySelector("canvas").clientWidth === 390,
    );
    await page.evaluate(() => (window.denyFullscreen = true));
    await page.tap("#full");
    await page.waitForFunction(
      () => document.querySelector("canvas").clientWidth === 844,
    );
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForFunction(
      () => !document.body.classList.contains("sideways"),
    );
    assert.deepEqual(await dimensions(), [844, 390]);
    assert.deepEqual(errors, []);
    console.log(
      "Mobile fullscreen, orientation fallback, map and gestures passed.",
    );
  } finally {
    await browser.close();
  }
})();
