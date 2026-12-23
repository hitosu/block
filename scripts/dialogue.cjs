const fs = require("node:fs");
const { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
  });
  try {
    const page = await browser.newPage();
    const lengths = {};
    for (const [name, count] of [
      ["greetings", 124],
      ["service", 31],
      ["skies", 6],
      ["mic", 32],
      ["street", 72],
      ["scuffle", 4],
      ["pairs", 64],
      ["trades", 50],
      ["cafe", 32],
    ]) {
      const lines = fs
        .readFileSync("dialogue/" + name + ".txt", "utf8")
        .replace(/^\uFEFF/, "")
        .trim()
        .split(/\r?\n/)
        .map((row) => row.split("|"));
      if (name !== "greetings")
        lengths[name] = lines.map((row) => row.map((line) => line.length));
      if (lines.length !== count || lines.some((row) => row.length !== 4))
        throw Error(name + " invalid dialogue");
      for (let start = 0; start < count; start += 32) {
        const data = await page.evaluate(
          (rows) => {
            const canvas = document.createElement("canvas");
            canvas.width = 2048;
            canvas.height = rows.length * 120;
            const c = canvas.getContext("2d");
            rows.flat().forEach((line, i) => {
              c.save();
              c.translate((i % 4) * 512, Math.floor(i / 4) * 120);
              c.fillStyle = "#15162799";
              c.strokeStyle = "#ffbe9c";
              c.lineWidth = 3;
              c.beginPath();
              c.lineJoin = "round";
              c.moveTo(36, 4);
              c.arcTo(507, 4, 507, 96, 31);
              c.arcTo(507, 96, 5, 96, 31);
              c.lineTo(276, 96);
              c.lineTo(256, 117);
              c.lineTo(236, 96);
              c.arcTo(5, 96, 5, 4, 31);
              c.arcTo(5, 4, 507, 4, 31);
              c.closePath();
              c.fill();
              c.stroke();
              c.fillStyle = "#fff6ea";
              c.font = "600 35px system-ui";
              c.textAlign = "center";
              c.fillText(line, 256, 63, 470);
              c.restore();
            });
            return canvas.toDataURL().split(",")[1];
          },
          lines.slice(start, start + 32),
        );
        fs.writeFileSync(
          "src/assets/dialogue-" + name + start / 32 + ".png",
          Buffer.from(data, "base64"),
        );
      }
    }
    fs.writeFileSync("src/lineLengths.json", JSON.stringify(lengths));
  } finally {
    await browser.close();
  }
})();
