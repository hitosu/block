import sharp from "sharp";
import { readdir, readFile } from "node:fs/promises";
const rows = [];
for (const file of await readdir("dist/packs")) {
  if (!file.endsWith(".js") || file.startsWith("audio")) continue;
  const body = await readFile("dist/packs/" + file, "utf8");
  const data = JSON.parse(
    body.slice(body.indexOf("{"), body.lastIndexOf("}") + 1),
  );
  for (const [id, url] of Object.entries(data)) {
    const buffer = Buffer.from(url.split(",")[1], "base64");
    const [src, out] = await Promise.all([
      sharp("src/" + id).metadata(),
      sharp(buffer).metadata(),
    ]);
    rows.push({
      name: id.replace("assets/", ""),
      w: src.width,
      h: src.height,
      x: out.width,
      y: out.height,
      bytes: buffer.length,
    });
  }
}
console.log(JSON.stringify(rows.sort((a, b) => b.bytes - a.bytes)));
