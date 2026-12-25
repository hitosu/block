const { chromium } = require("playwright-core");
const fs = require("node:fs");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage();
    let workers = 0;
    page.on("worker", () => workers++);
    const result = await page.evaluate(
      async (source) => {
        const url = URL.createObjectURL(
          new Blob([source], { type: "text/javascript" }),
        );
        const { bake, lightField } = await import(url);
        URL.revokeObjectURL(url);
        const lights = Array.from({ length: 720 }, (_, i) => ({
          p: { x: (i % 80) - 40, y: i % 9, z: ((i * 31) % 108) - 54 },
          color: [0.6, 0.43, 1],
          r: 2 + (i % 6),
          s: 1.1,
          glow: i % 4 ? 0 : 4.6,
        }));
        const begin = performance.now();
        const field = await lightField(lights);
        const sync = performance.now();
        const expected = bake(lights);
        const end = performance.now();
        window.Worker = undefined;
        const backup = await lightField(lights);
        return {
          equal: [field, backup].every(
            ({ data }) =>
              data.length === expected.data.length &&
              data.every((value, index) => value === expected.data[index]),
          ),
          bytes: field.data.byteLength,
          workerMs: sync - begin,
          mainMs: end - sync,
        };
      },
      fs.readFileSync("src/lightField.js", "utf8"),
    );
    assert.equal(workers, 1);
    assert.equal(result.equal, true);
    console.log(result);
  } finally {
    await browser.close();
  }
})();
