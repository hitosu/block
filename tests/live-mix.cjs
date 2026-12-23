const { chromium } = require("playwright-core");
const { pathToFileURL } = require("node:url");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 720, height: 450 } });
    p.on("pageerror", (e) => console.log(e.message));
    await p.addInitScript(() => {
      const connect = AudioNode.prototype.connect;
      const links = new WeakMap();
      const meters = (window.meters = {});
      function meter(name, node) {
        if (!node || meters[name]) return;
        const m = (meters[name] = node.context.createAnalyser());
        m.fftSize = 4096;
        connect.call(node, m);
      }
      AudioNode.prototype.connect = function (dest, ...args) {
        links.set(this, dest);
        if (dest instanceof AudioDestinationNode) meter("out", this);
        if (
          this instanceof StereoPannerNode &&
          dest instanceof GainNode &&
          links.get(dest) instanceof GainNode
        )
          meter("score", dest);
        return connect.call(this, dest, ...args);
      };
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.loop) {
          const n = Math.round(this.buffer.duration);
          meter(
            String(n),
            n === 13 ? links.get(links.get(links.get(this))) : links.get(this),
          );
        }
        return start.apply(this, args);
      };
    });
    await p.goto(pathToFileURL("dist/index.html").href);
    await p.fill("#seed", "AAA-004");
    await p.click("#start");
    await p.waitForSelector("canvas[data-pose]", { timeout: 90000 });
    const levels = await p.evaluate(async () => {
      const totals = {};
      for (let i = 0; i < 40; i++) {
        await new Promise((r) => setTimeout(r, 150));
        for (const [name, m] of Object.entries(meters)) {
          const a = new Float32Array(m.fftSize);
          m.getFloatTimeDomainData(a);
          totals[name] =
            (totals[name] || 0) +
            a.reduce((s, v) => s + v * v, 0) / a.length / 40;
        }
      }
      return Object.fromEntries(
        Object.entries(totals).map(([k, v]) => [k, 10 * Math.log10(v)]),
      );
    });
    console.log(levels);
    if (!(
      levels["32"] > levels["13"] &&
      levels.score > levels["13"] &&
      levels.out > -65
    ))
      throw Error("Missing voice or music layer");
  } finally {
    await b.close();
  }
})();
