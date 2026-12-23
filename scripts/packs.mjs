import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import { relative, sep } from "node:path";
import { textures } from "../textures.mjs";

const limit = 2 * 1024 * 1024;
const assetId = (path) => relative("src", path).split(sep).join("/");
function category(id) {
  if (id.endsWith(".mp3")) return "audio";
  if (id.startsWith("assets/motion/")) return "motion";
  if (/^assets\/(signs|blades)/.test(id)) return "signs";
  if (id.startsWith("assets/dialogue-")) return "dialogue";
  if (/^assets\/(owners|chef|closeup|booth)/.test(id)) return "people";
  return "art";
}

// Web packs concatenate compressed files unchanged. Portable packs use classic
// scripts because browsers restrict fetch and WebGL image access on file URLs.
async function writePack(group, entries, web) {
  const bytes = web
    ? Buffer.concat(entries.map(([, data]) => data))
    : Buffer.from(
        "Object.assign(window.blockAssets," +
          JSON.stringify(
            Object.fromEntries(
              entries.map(([id, data]) => [
                id,
                "data:" +
                  (group === "audio" ? "audio/mpeg" : "image/webp") +
                  ";base64," +
                  data.toString("base64"),
              ]),
            ),
          ) +
          ");",
      );
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
  const file = group + "-" + hash + (web ? ".bin" : ".js");
  await fs.writeFile("dist/packs/" + file, bytes);
  return {
    file,
    size: bytes.length,
    parts: web ? entries.map(([id, data]) => [id, data.length]) : undefined,
  };
}

export function mediaPacks(web) {
  return {
    name: "media-packs",
    setup(build) {
      const assets = new Map();
      function register(path, data) {
        const id = assetId(path);
        assets.set(id, data);
        return "window.blockAssets[" + JSON.stringify(id) + "]";
      }
      textures.setup(build, register);
      build.onLoad({ filter: /\.mp3$/ }, async ({ path }) => ({
        contents: "export default " + register(path, await fs.readFile(path)),
        loader: "js",
      }));
      build.onEnd(async (result) => {
        if (result.errors.length) return;
        await fs.mkdir("dist/packs", { recursive: true });
        // Stable order keeps filenames independent of parallel encoder timing.
        const groups = new Map();
        for (const path of Object.keys(result.metafile.inputs).sort()) {
          const id = assetId(path);
          if (!assets.has(id)) continue;
          const group = category(id);
          if (!groups.has(group)) groups.set(group, []);
          groups.get(group).push([id, assets.get(id)]);
        }
        const files = [];
        for (const [group, entries] of groups) {
          let batch = [],
            size = 0;
          for (const entry of entries) {
            const length = entry[1].length;
            if (batch.length && size + length > limit) {
              files.push(await writePack(group, batch, web));
              batch = [];
              size = 0;
            }
            batch.push(entry);
            size += length;
          }
          files.push(await writePack(group, batch, web));
        }
        await fs.writeFile(
          "dist/packs.js",
          "loadPacks(" + JSON.stringify(files) + ");",
        );
        const current = new Set(files.map(({ file }) => file));
        for (const file of await fs.readdir("dist/packs")) {
          if (
            /^(art|audio|dialogue|motion|people|signs)-[a-f0-9]{16}\.(bin|js)$/.test(
              file,
            ) &&
            !current.has(file)
          )
            await fs.unlink("dist/packs/" + file);
        }
        console.log(
          "Built",
          files.length,
          web ? "web packs" : "portable packs",
        );
      });
    },
  };
}
