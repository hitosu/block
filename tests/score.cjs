const { chromium } = require("playwright-core");
const fs = require("node:fs");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const page = await b.newPage();
    const src = fs.readFileSync("src/sound.js", "utf8");
    await page.addScriptTag({
      content: src.slice(
        src.indexOf("function nightMusic()"),
        src.indexOf("let street, score;"),
      ),
    });
    const data = await page.evaluate(
      async (clip) => {
        window.night = clip;
        window.audio = new OfflineAudioContext(1, 305 * 24000, 24000);
        window.master = audio.destination;
        const starts = [];
        const play = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start = function (t) {
          starts.push(t);
          play.call(this, t);
        };
        const decode = OfflineAudioContext.prototype.decodeAudioData;
        let ready;
        const loaded = new Promise((r) => (ready = r));
        OfflineAudioContext.prototype.decodeAudioData = async function (bytes) {
          const buffer = await decode.call(this, bytes);
          ready();
          return buffer;
        };
        const tick = nightMusic();
        await loaded;
        await new Promise((r) => setTimeout(r, 10));
        for (let i = 0; i < 3050; i++) tick(i / 10, false, false);
        if (starts.length !== 1 || Math.abs(starts[0] - 50.65) > 0.1)
          throw Error("Unexpected music schedule " + starts);
        const samples = (await audio.startRendering()).getChannelData(0);
        const rms = (a, b) =>
          Math.sqrt(
            samples.slice(24000 * a, 24000 * b).reduce((s, v) => s + v * v, 0) /
              ((b - a) * 24000),
          );
        const levels = [rms(0, 50), rms(51, 290), rms(292, 305)];
        if (
          !levels.every((v) => v > 0.001) ||
          levels[1] / levels[0] > 1.6 ||
          levels[1] / levels[0] < 0.6
        )
          throw Error("Music levels " + levels);
        return { levels, starts };
      },
      "data:audio/mpeg;base64," +
        fs.readFileSync("src/audio/night.mp3").toString("base64"),
    );
    console.log(data);
  } finally {
    await b.close();
  }
})();
