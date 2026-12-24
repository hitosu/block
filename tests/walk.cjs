require("node:fs").mkdirSync("tmp/tests", { recursive: true });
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
      hasTouch: true,
      viewport: { width: 1060, height: 610 },
    });
    const errors = [];
    page.on("console", (m) => {
      if (m.type() === "error") {
        errors.push(m.text());
        console.log(m.text());
      }
    });
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e);
    });
    await page.goto(pathToFileURL("dist/index.html").href);
    await page.screenshot({ path: "tmp/tests/title.png" });
    const input = page.locator("#seed");
    const first = await input.inputValue();
    assert.match(first, /^[A-Z0-9]{3}-[A-Z0-9]{3}$/);
    await page.click("#reroll");
    assert.notEqual(first, await input.inputValue());
    await input.fill("m7q4z2");
    await page.evaluate(() => {
      const button = document.querySelector("#start");
      window.loadingSteps = [];
      new MutationObserver(() => {
        const match = /^LOADING (\d+)%$/.exec(button.textContent);
        if (match) window.loadingSteps.push(Number(match[1]));
      }).observe(button, { childList: true });
      button.click();
      if (
        !button.disabled ||
        button.textContent !== "LOADING 0%" ||
        !button.closest("[aria-busy=true]")
      )
        throw Error("Missing loading state");
    });
    await page.waitForSelector("canvas[data-pose]");
    await page.waitForSelector("#menu", { state: "detached" });
    const steps = await page.evaluate(() => window.loadingSteps);
    assert.equal(steps[0], 0);
    assert.ok(steps.some((n) => n > 0 && n < 10));
    assert.ok(steps.includes(70));
    assert.ok(steps.some((n) => n > 10 && n < 100));
    assert.equal(steps.at(-1), 100);
    assert.deepEqual(
      steps,
      [...steps].sort((a, b) => a - b),
    );
    assert.equal(
      await page.locator("canvas").getAttribute("data-seed"),
      "M7Q-4Z2",
    );
    const capture = async (name) => {
      await page.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r())),
          ),
      );
      return page.screenshot({ path: "tmp/tests/" + name + ".png" });
    };
    const position = () =>
      page.locator("canvas").getAttribute("data-pose").then(JSON.parse);
    const start = await capture("start");
    const initial = await position();
    await page.keyboard.press("Tab");
    const map = page.locator("#blockMap");
    assert.equal(await map.isVisible(), true);
    assert.equal(await map.locator(".building span").count(), 72);
    await page.screenshot({ path: "tmp/tests/map.png" });
    for (const exit of ["?", "Enter", "Tab", "Escape"]) {
      await page.keyboard.press("?");
      await page.keyboard.type("RcAdEx");
      assert.equal(await map.locator(".matchCount").textContent(), "0/72");
      await page.keyboard.press("Backspace");
      assert.equal(await map.locator(".mapSearch").textContent(), "RcAdE");
      assert.equal(await map.locator(".matchCount").textContent(), "1/72");
      assert.equal(
        await map.locator(".building span:not(.dimmed)").textContent(),
        "Arcade",
      );
      await page.keyboard.press(exit);
      assert.ok(await map.isVisible());
      assert.equal(await map.locator(".dimmed").count(), 0);
      assert.equal(await map.locator(".mapSearch").isVisible(), false);
    }
    assert.deepEqual(await position(), initial);
    await page.keyboard.press("Tab");
    assert.equal(await map.isVisible(), false);
    await page.locator("#mapButton").tap();
    assert.equal(await map.isVisible(), true);

    assert.deepEqual(errors, []);
    assert.ok(start.length > 90000);
    await page.keyboard.down("w");
    await page.waitForTimeout(1050);
    await page.keyboard.up("w");
    await page.mouse.move(680, 300);
    await page.mouse.click(680, 300);
    const waitForLock = (state) =>
      page.waitForFunction(
        (expected) =>
          (document.pointerLockElement === document.querySelector("canvas")) ===
          expected,
        state,
        { timeout: 4000 },
      );
    await waitForLock(true);
    await page.mouse.move(453, 300, { steps: 3 });

    await capture("walk");
    const moved = await position();
    assert.ok(moved[1] < initial[1] && moved[2] > 0.5);
    assert.equal(await map.isVisible(), true);
    await page.keyboard.press("Tab");
    await page.mouse.move(320, 150, { steps: 3 });
    await capture("windows");
    await page.waitForTimeout(850);
    await capture("windows-later");
    await page.mouse.move(453, 300, { steps: 3 });
    await capture("return");
    await page.keyboard.press("Escape");
    await waitForLock(false);
    await page.mouse.move(710, 290);
    await page.waitForTimeout(250);
    assert.ok(Math.abs((await position())[2] - moved[2]) < 0.001);
    await page.keyboard.press("r");
    await page.waitForFunction(
      () => JSON.parse(document.querySelector("canvas").dataset.pose)[2] === 0,
    );
    assert.deepEqual(await position(), initial);
    assert.equal(
      await page.locator("#sound").getAttribute("aria-pressed"),
      "true",
    );
    await page.click("#sound");
    assert.equal(
      await page.locator("#sound").getAttribute("aria-pressed"),
      "false",
    );
    await page.click("#sound");
    assert.equal(await page.locator("#sound").getAttribute("class"), "on");
    await page.setViewportSize({ width: 390, height: 790 });
    console.log(
      "Visible geometry",
      await page.locator("canvas").getAttribute("data-drawn"),
    );
    await page.touchscreen.tap(202, 320);
    await capture("portrait");
    await page.tap("#mapButton");
    await capture("mobile-map");
    assert.equal(await map.locator(".building").count(), 6);

    const stick = await page.locator("#stick").boundingBox();
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, touchPoints) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    const a = { x: stick.x + 54, y: stick.y + 54, id: 1 },
      b = { x: 290, y: 341, id: 2 };
    await touch("touchStart", [a, b]);
    await touch("touchMove", [
      { ...a, y: a.y - 35 },
      { ...b, x: 205 },
    ]);
    await page.waitForFunction(
      () => {
        const [, z, yaw] = JSON.parse(
          document.querySelector("canvas").dataset.pose,
        );
        return z < 10.68 && yaw > 0.2;
      },
      null,
      { timeout: 5000 },
    );
    await touch("touchEnd", []);
    assert.equal(await map.isVisible(), true);
    await page.tap("#mapButton");
    assert.equal(await map.isVisible(), false);
    await page.tap("#reset");
    await page.waitForFunction(
      () => JSON.parse(document.querySelector("canvas").dataset.pose)[2] === 0,
    );
    await page
      .context()
      .grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.click("#blockCode");
    assert.equal(
      await page.evaluate(() => navigator.clipboard.readText()),
      new URL("#seed=M7Q-4Z2", page.url()).href,
    );
    assert.equal(new URL(page.url()).hash, "#seed=M7Q-4Z2");
    await page.click("#home");
    await page.waitForSelector("#menu");
    assert.equal(await input.inputValue(), "M7Q-4Z2");
    assert.equal(new URL(page.url()).hash, "");
    await capture("mobile-title");
    await page.close();
    await require("./population.cjs")(browser);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
