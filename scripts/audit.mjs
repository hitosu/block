import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { textures } from "../textures.mjs";
let read;
textures.setup({
  onLoad(_, fn) {
    read = fn;
  },
});
const root = path.resolve("src/assets");
const cards = [];
// A review hint, since white hair and fabric are also legitimate outlines.
async function whiteEdges(buf) {
  const {
    data,
    info: { width },
  } = await sharp(buf)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let edges = 0,
    white = 0;
  const row = width * 4;
  for (let i = row; i < data.length - row; i += 4) {
    if (
      data[i + 3] < 128 ||
      Math.min(
        data[i - 1],
        data[i + 7],
        data[i - row + 3],
        data[i + row + 3],
      ) >= 128
    )
      continue;
    edges++;
    const low = Math.min(data[i], data[i + 1], data[i + 2]);
    if (low > 197 && Math.max(data[i], data[i + 1], data[i + 2]) - low < 16)
      white++;
  }
  return ((100 * white) / Math.max(edges, 1)).toFixed(2);
}
fs.mkdirSync("tmp/tests/atlas", { recursive: true });
let sheet = [],
  names = [],
  n = 0;
async function save() {
  const base = "tmp/tests/alpha-" + n++;
  const png = await sharp({
    create: {
      width: 1080,
      height: 180 * Math.ceil(sheet.length / 6),
      channels: 4,
      background: "#00000000",
    },
  })
    .composite(sheet)
    .png()
    .toBuffer();
  fs.writeFileSync(base + ".png", png);
  await sharp(png)
    .flatten({ background: "#412045" })
    .png()
    .toFile(base + "-dark.png");
  console.log(base, names.join(" "));
  sheet = [];
  names = [];
}
for (const name of fs
  .readdirSync(root, { recursive: true })
  .filter((f) => f.endsWith(".png") && !f.startsWith("dialogue-"))
  .sort()) {
  const file = path.join(root, name);
  if (!(await sharp(file).metadata()).hasAlpha) continue;
  if (name === "owners-7.png") continue; // superseded by owners-market1
  const res = await read({ path: file });
  const buf = Buffer.from(res.contents.split(",")[1].split('"')[0], "base64");
  if (!(await sharp(buf).metadata()).hasAlpha) continue;
  const url = "atlas/" + cards.length + ".webp";
  fs.writeFileSync("tmp/tests/" + url, buf);
  cards.push(
    `<a href="${url}"><img loading="lazy" src="${url}" alt="${name}"><span>${name} · bright edge ${await whiteEdges(buf)}%</span></a>`,
  );
  const input = await sharp(buf)
    .resize(180, 180, { fit: "contain", background: "#00000000" })
    .png()
    .toBuffer();
  const j = sheet.length;
  sheet.push({ input, left: (j % 6) * 180, top: Math.floor(j / 6) * 180 });
  names.push(name.replace(".png", ""));
  if (sheet.length === 30) await save();
}
if (sheet.length) await save();

fs.writeFileSync(
  "tmp/tests/sprites.html",
  `<!doctype html><meta charset=utf-8><title>BLOCK • Sprites</title>
<style>body{background:#19191f;color:white;font:16px system-ui;margin:0}
header{position:sticky;top:0;background:#19191f;padding:1em}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(var(--size,350px),1fr));gap:16px;padding:16px}
a{color:white;text-decoration:none}img{background:var(--bg,repeating-conic-gradient(#555 0 25%,#333 0 50%) 0/24px 24px);width:100%;aspect-ratio:1;object-fit:contain}button{margin-left:8px;padding:5px}</style>
<header>BLOCK · ${cards.length} sprite sheets
<button onclick="document.body.style.removeProperty('--bg')">Checkerboard</button>
<button onclick="document.body.style.setProperty('--bg','#070716')">Night</button>
<button onclick="document.body.style.setProperty('--bg','#28746a')">Teal</button>
<button onclick="document.body.style.setProperty('--bg','#fff')">White</button>
<input type=range min=200 max=1400 value=350 oninput="document.body.style.setProperty('--size',this.value+'px')"></header>
<main>${cards.join("")}</main>`,
);
