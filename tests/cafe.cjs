const { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await p.goto(
      require("node:url").pathToFileURL("dist/index.html").href +
        "?seed=classic",
    );
    await p.evaluate(() => {
      document.documentElement.dataset.seed = "classic";
      const script = document.createElement("script");
      script.src = "city.min.js";
      document.body.append(script);
    });
    await p.waitForSelector("canvas[data-pose]");
    await p.waitForSelector("#menu", { state: "detached" });
    await p.mouse.click(700, 350);
    await p.keyboard.down("w");
    await p.waitForFunction(
      () => JSON.parse(document.querySelector("canvas").dataset.pose)[1] < 0.2,
    );
    await p.keyboard.up("w");
    await p.mouse.move(307, 366);
    async function shot(n) {
      await p.waitForTimeout(640);
      console.log(await p.locator("canvas").getAttribute("data-pose"));
      await p.screenshot({ path: "tests/cafe" + n + ".png" });
    }
    await shot(1);
    await p.keyboard.down("w");
    await p.waitForFunction(
      () => JSON.parse(document.querySelector("canvas").dataset.pose)[0] < -2.8,
    );
    await p.keyboard.up("w");
    await shot(2);
    await p.keyboard.down("w");
    await p.waitForFunction(
      () =>
        JSON.parse(document.querySelector("canvas").dataset.pose)[0] < -5.37,
      undefined,
      { timeout: 5000 },
    );
    await p.keyboard.up("w");
    await p.mouse.move(39, 397);
    await shot(3);
  } finally {
    await browser.close();
  }
})();
