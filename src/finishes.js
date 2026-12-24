import * as T from "three";
import { canvas } from "./art.js";

// One set per scene. The normal scene disposal pass owns all material maps.
const cache = new WeakMap();
export function finishMap(scene, type) {
  if (!cache.has(scene)) cache.set(scene, new Map());
  const maps = cache.get(scene);
  if (maps.has(type)) return maps.get(type);
  const width = type === "tire" ? 1024 : 512,
    height = type === "tire" ? 128 : 512;
  const c = canvas(width, height);
  let seed = 73;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const image = c.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    const scratch = random() * 24;
    for (let x = 0; x < width; x++) {
      const a = x / width,
        b = y / height,
        i = (y * width + x) * 4;
      const grain = random() - 0.5;
      let value = 220 + grain * 32;
      if (type === "wood") {
        const f =
          y +
          0.021 * x +
          6 * Math.sin(x * 0.011 + y * 0.022) +
          3 * Math.sin(0.045 * y + 0.025 * x);
        value =
          192 +
          27 * Math.sin(f * 0.29) +
          14 * Math.sin(f * 1.31) +
          10 * Math.cos(f * 2.4) +
          grain * 34;
      } else if (type === "metal") {
        value = 198 + scratch + 18 * Math.sin(a * 9 + b * 3) + grain * 25;
      } else if (type === "weave") {
        value =
          135 +
          50 * Math.cos(x * 0.49) * Math.cos(y * 0.49) +
          28 * Math.cos((x + y) * 0.98) +
          grain * 60;
      } else if (type === "leather") {
        value =
          175 +
          28 *
            Math.sin(y * 0.33 + Math.cos(x * 0.43)) *
            Math.cos(x * 0.37 + Math.sin(y * 0.27)) +
          grain * 48;
      } else if (type === "tire") {
        const step = (x + Math.abs(y - height * 0.5) * 0.58) % 16;
        value = (step < 3 ? 54 : step < 5 ? 240 : 171) + grain * 31;
        if (Math.abs(y - 32) < 4 || Math.abs(y - 96) < 4) value = 206;
      } else if (type === "porcelain") {
        value =
          234 + grain * 13 + 9 * Math.sin(8 * a + 3 * b) * Math.cos(12 * b);
      } else if (type === "dial" || type === "stars") {
        value = 56 + grain * 17 + 46 * (1 - Math.hypot(a - 0.5, b - 0.5) * 2);
      } else if (type === "glass") {
        const r = Math.hypot(a - 0.5, b - 0.5);
        value =
          207 -
          220 * r +
          18 * Math.sin(149 * r) +
          48 * Math.cos(a * 6 - b * 4) +
          grain * 6;
      }
      image.data[i] = image.data[i + 1] = image.data[i + 2] = value;
      image.data[i + 3] = 255;
    }
  }
  c.putImageData(image, 0, 0);
  if (type === "metal" || type === "paint" || type === "wood") {
    for (let n = 0; n < 250; n++) {
      c.fillStyle = random() < 0.45 ? "#11172734" : "#ffffff70";
      c.fillRect(
        random() * 512,
        random() * 512,
        2 + random() * (type === "paint" ? 8 : 34),
        random() * 1.6,
      );
    }
    c.strokeStyle = "#201a2b4d";
    c.lineWidth = 5;
    c.strokeRect(2, 2, 508, 508);
  }
  if (type === "dial" || type === "stars") {
    c.translate(256, 256);
    if (type === "stars")
      for (let i = 0; i < 330; i++) {
        c.fillStyle = i % 5 ? "#ccdeff" : "#ffdf9a";
        c.fillRect(
          random() * 512 - 256,
          random() * 512 - 256,
          random() * 3 + 1,
          2,
        );
      }
    c.strokeStyle = "#f4b670";
    for (const r of [230, 233, 245]) {
      c.beginPath();
      c.arc(0, 0, r, 0, 2 * Math.PI);
      c.stroke();
    }
    for (let i = 0; i < 60; i++) {
      c.fillStyle = "#ffdb98";
      c.fillRect(-1.5, -228, 3, i % 5 ? 8 : 17);
      c.rotate(Math.PI / 30);
    }
    if (type === "dial") {
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = "bold 36px Georgia";
      for (let i = 1; i <= 12; i++)
        c.fillText(
          i,
          184 * Math.sin((i * Math.PI) / 6),
          -184 * Math.cos((i * Math.PI) / 6),
        );
      c.font = "bold 16px monospace";
      c.fillText("KASUMI", 0, -82);
      c.fillText("AUTOMATIC", 0, 91);
    }
  }
  const map = new T.CanvasTexture(c.canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  map.name = type;
  maps.set(type, map);
  return map;
}
