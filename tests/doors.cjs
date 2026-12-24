require("node:fs").mkdirSync("tmp/tests", { recursive: true });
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
    const errors = [];
    page.on("pageerror", (error) => {
      errors.push(error.message);
      console.error(error);
    });
    const layout = async () => {
      await page.keyboard.press("Tab");
      const labels = await page
        .locator("#blockMap .building span")
        .allTextContents();
      assert.equal(labels.length, 72);
      assert.equal(
        await page.locator("#blockMap strong").textContent(),
        await page.locator("#blockCode").textContent(),
      );
      await page.keyboard.press("Tab");
      return labels;
    };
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
      if (!(await page.evaluate(() => !!document.pointerLockElement)))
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
        await page.waitForFunction(
          () =>
            JSON.parse(document.querySelector("canvas").dataset.pose)[1] >
            -48.25,
        );
        await page.keyboard.up("s");
        await page.evaluate(() =>
          document.dispatchEvent(
            new MouseEvent("mousemove", { movementY: -43 }),
          ),
        );
        await page.waitForFunction(
          () => !document.querySelector("#service").hidden,
        );
        await page.screenshot({ path: "tmp/tests/door-preview.png" });
      }
      const expected = label.slice(-7);
      if (expected === "AB1-C23") await page.keyboard.press("e");
      else await page.mouse.click(270, 170);
      await page.waitForFunction(
        (code) =>
          document.querySelector("canvas")?.dataset.seed === code &&
          document.querySelector("#travel").hidden,
        expected,
      );
      assert.equal(
        await page.locator("#travel strong").textContent(),
        "BLOCK " + expected,
      );
      const hash = new URLSearchParams(new URL(page.url()).hash.slice(1));
      assert.equal(hash.get("seed"), expected);
      assert.equal(hash.get("mute"), "1");
      assert.equal(hash.get("door"), expected === "AB1-C23" ? "0-0" : "2-0");
      assert.ok(
        await page.evaluate(
          () =>
            document.pointerLockElement === window.initialCanvas &&
            !!window.initialCanvas,
        ),
      );
      const pose = await ready();
      await page.evaluate(() =>
        document.dispatchEvent(new MouseEvent("mousemove", { movementX: 20 })),
      );
      await page.waitForFunction(
        (yaw) =>
          JSON.parse(document.querySelector("canvas").dataset.pose)[2] <
          yaw - 0.07,
        pose[2],
      );
      await page.evaluate(() =>
        document.dispatchEvent(new MouseEvent("mousemove", { movementX: -20 })),
      );
      assert.ok(label.endsWith(await page.locator("#blockCode").textContent()));
      return pose;
    };
    await page.waitForSelector("#menu", { state: "detached", timeout: 60000 });
    const initial = await ready();
    const original = await layout();
    await page.evaluate(() => {
      window.initialCanvas = document.querySelector("canvas");
    });
    const loads = [];
    page.on("request", (r) => {
      if (["script", "document", "fetch"].includes(r.resourceType()))
        loads.push(r.url());
    });
    await enter();
    const copied = await page.evaluate(async () => {
      let link;
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: async (value) => {
            link = value;
          },
        },
      });
      document.getElementById("blockCode").click();
      return link;
    });
    const destination = new URL(page.url());
    destination.search = "";
    destination.hash =
      "seed=" + new URLSearchParams(destination.hash.slice(1)).get("seed");
    assert.equal(copied, destination.href);
    await page.waitForFunction(
      (code) => document.getElementById("blockCode").textContent === code,
      new URLSearchParams(destination.hash.slice(1)).get("seed"),
    );
    assert.notDeepEqual(await layout(), original);
    assert.deepEqual(await enter(), initial);
    assert.deepEqual(await layout(), original);
    await page.keyboard.down("w");
    await page.waitForFunction(
      (z) =>
        JSON.parse(document.querySelector("canvas").dataset.pose)[1] > z + 0.1,
      initial[1],
    );
    await page.keyboard.up("w");
    assert.deepEqual(errors, []);
    assert.deepEqual(loads, []);
  } finally {
    await browser.close();
  }
})();
