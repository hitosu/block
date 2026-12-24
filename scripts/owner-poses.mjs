import fs from "node:fs";
import sharp from "sharp";
import { build } from "esbuild";
import { textures } from "../textures.mjs";
fs.mkdirSync("tmp/tests", { recursive: true });
const source = fs.readFileSync("src/owners.js", "utf8");
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd() + "/src",
    contents:
      source
        .slice(0, source.indexOf("// Each worker"))
        .replace(/^import .*from .*?(salons|cast)\.js.*$/gm, "") +
      `
export const refs=shops.filter(s=>!["arcade","barber","ink","nails","repair","movie","bike"].includes(s.kind)).map(s=>{
 s.laundry=s.kind==="washer"||s.kind==="cleaner";
 const [sheet,n]=design(s);
 return [s.id,sheet.default,sheet.cells,s.laundry?n*4:n,s.name];
})`,
  },
  bundle: true,
  write: false,
  format: "cjs",
  plugins: [textures],
  loader: { ".mp3": "empty" },
});
const m = {};
new Function("module", "document", "matchMedia", outputFiles[0].text)(
  m,
  { documentElement: { dataset: { seed: "classic" } } },
  () => ({}),
);
let items = [];
for (const [id, data, cells, n, name] of m.exports.refs) {
  const img = sharp(Buffer.from(data.split(",")[1], "base64"));
  const { width, height } = await img.metadata();
  const [l, t, r, b] = cells[n];
  const input = await img
    .extract({
      left: Math.floor(l * width),
      top: Math.floor(t * height),
      width: Math.floor((r - l) * width),
      height: Math.floor((b - t) * height),
    })
    .resize(126, 192, { fit: "contain", background: "#646673" })
    .png()
    .toBuffer();
  items.push({
    input,
    left: (items.length % 5) * 128,
    top: Math.floor(items.length / 5) * 194,
  });
  if (items.length === 10 || id === 71) {
    await sharp({
      create: { width: 640, height: 388, channels: 3, background: "#646673" },
    })
      .composite(items)
      .png()
      .toFile(
        "tmp/tests/ref" +
          Math.floor(m.exports.refs.findIndex((r) => r[0] === id) / 10) +
          ".png",
      );
    items = [];
  }
}
console.log(m.exports.refs.map((r) => r[0]).join(","));
