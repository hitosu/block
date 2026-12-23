import sharp from "sharp";
import { mediaPacks } from "./scripts/packs.mjs";
import { context } from "esbuild";
import { watch } from "node:fs";
import { promises as fs } from "node:fs";
import { execFileSync } from "node:child_process";

execFileSync(process.execPath, ["scripts/dialogue.cjs"], { stdio: "inherit" });
await fs.mkdir("dist", { recursive: true });
const html = () => fs.copyFile("src/index.html", "dist/index.html");
await html();
await fs.copyFile("src/assets/hitosu.webp", "dist/hitosu.webp");
await fs.copyFile("src/assets/preview.jpg", "dist/preview.jpg");
await fs.copyFile("src/audio/CREDITS.md", "dist/audio-credits.md");
await sharp("src/assets/title.png")
  .webp({ quality: 92 })
  .toFile("dist/title.webp");
for (const file of ["menu.js", "menu.css"]) {
  const copy = () => fs.copyFile("src/" + file, "dist/" + file);
  await copy();
  if (process.argv.includes("--serve")) watch("src/" + file, copy);
}
await fs.copyFile(new URL("../LICENSE", import.meta.resolve("three")), "dist/three-license.txt");
const build = await context({
  entryPoints: ["src/main.js"],
  bundle: true,
  metafile: true,
  plugins: [mediaPacks(process.argv.includes("--web"))],
  minify: true,
  outfile: "dist/city.min.js",
});
if (process.argv.includes("--serve")) {
  watch("src/index.html", html);
  await build.watch();
  console.log(
    await build.serve({ servedir: "dist", host: "127.0.0.1", port: 8080 }),
  );
} else {
  await build.rebuild();
  await build.dispose();
}
