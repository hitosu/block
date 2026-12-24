import * as T from "three";
import * as trees from "./assets/bonsai.png";
import prints from "./assets/prints.png";
import { loadSprites } from "./cast.js";
import { canvas } from "./art.js";
import { soundEvent } from "./sound.js";

function surface(scene, shop, point, size, transparent = false) {
  const c = canvas(448);
  const map = new T.CanvasTexture(c.canvas);
  const mesh = new T.Mesh(
    new T.PlaneGeometry(size, size),
    new T.MeshBasicMaterial({ map, transparent, alphaTest: 0.05 }),
  );
  mesh.position.copy(point);
  mesh.rotation.y = Math.atan2(shop.normal.x, shop.normal.z);
  scene.add(mesh);
  return { c, map, mesh };
}
export function garden(scene, s) {
  const sheet = loadSprites(trees.default);
  const pots = s.display.trees.map((tree) => ({
    ...surface(scene, s, tree.point, 0.62, true),
    tree,
    last: -1,
  }));
  return (camera, t) => {
    if (!sheet.image || camera.position.distanceToSquared(s.entry) > 300)
      return;
    pots.forEach(({ c, map, tree, last }, i) => {
      const age = (performance.now() - tree.since) / 1000;
      if (age > 2 && last === tree.since) return;
      if (age > 2) pots[i].last = tree.since;
      const [l, a, r, b] = trees.cells[(i + 3) % 6],
        img = sheet.image;
      const w = (r - l) * img.width,
        h = (b - a) * img.height;
      const scale = (386 + tree.count * 14) / Math.max(w, h);
      c.clearRect(0, 0, 448, 448);
      c.drawImage(
        img,
        l * img.width,
        a * img.height,
        w,
        h,
        (448 - w * scale) / 2,
        448 - h * scale,
        w * scale,
        h * scale,
      );
      if (age < 2) {
        c.fillStyle = "#aeedff";
        for (let k = 0; k < 23; k++) {
          c.beginPath();
          c.ellipse(
            58 + ((k * 61) % 330),
            (age * 360 + k * 97) % 340,
            3,
            8,
            0,
            0,
            7,
          );
          c.fill();
        }
      }
      if (tree.count >= 3) {
        c.fillStyle = "#fff7b3";
        for (let k = 0; k < 8; k++) {
          const x = 105 + ((k * 73) % 224),
            y = 90 + ((k * 37) % 128);
          c.fillRect(x - 7, y, 16, 2);
          c.fillRect(x, y - 7, 2, 16);
        }
      }
      map.needsUpdate = true;
    });
  };
}

export function gallery(s, x, w, place, plinth, pos) {
  const small = w < 5,
    size = small ? 0.62 : 0.84;
  s.host = pos(x, 0, -2.26);
  const top = plinth(x, -1.66, 1.21, 0.76, 0.68, 0x432b29);
  const press = (s.press = {
    point: pos(x, top + 0.007, -1.66),
    options: [],
    since: -Infinity,
    index: 0,
  });
  for (const side of [-1, 1]) {
    const u = x + side * (small ? 1.24 : 2);
    plinth(u, -1.93, size + 0.14, 0.29, 0.52, 0x54332c);
    for (const row of [0, 1]) {
      const y = top - 0.43 + size * 0.5 + row * (size + 0.11);
      place("case", u, y, -1.95, size + 0.12, size + 0.12, 0.1, 0x341e27);
      place("panel", u, y, -1.89, size + 0.071, size + 0.071, 0.016, 0xe7c59b);
      const title = ["Pier Six", "Rain Nap", "The Diver", "Lantern Lane"][
        press.options.length
      ];
      press.options.push({ point: pos(u, y, -1.87), size, title });
    }
  }
}
export function pullPrint(s, index) {
  const p = s.press,
    now = performance.now();
  if (now - p.since < 1500) return;
  if (s.variant === 7 && index == null && Number.isFinite(p.since)) {
    p.ink = ((p.ink ?? 0) + 1) % 3;
  } else p.index = index ?? (p.index + 1) % 4;
  p.since = now;
  soundEvent(p.point, "press");
}
export function printRoom(scene, shops) {
  const shop = shops.find((s) => s.press);
  if (!shop) return () => {};
  const p = shop.press,
    art = loadSprites(prints);
  const { c, map, mesh: desk } = surface(scene, shop, p.point, 0.63);
  desk.rotation.set(-Math.PI / 2, desk.rotation.y, 0, "YXZ");
  const frames = p.options.map(({ point, size }) =>
    surface(scene, shop, point, size),
  );
  let last,
    loaded = false;
  return (camera) => {
    if (!art.image || camera.position.distanceToSquared(p.point) > 400) return;
    if (!loaded) {
      const img = art.image,
        h = img.height / 2,
        w = img.width / 2;
      frames.forEach(({ c, map }, i) => {
        c.drawImage(
          img,
          w * (i % 2) + 3,
          h * (i >> 1) + 3,
          w - 6,
          h - 6,
          0,
          0,
          448,
          448,
        );
        map.needsUpdate = true;
      });
      loaded = true;
    }
    const age = performance.now() - p.since;
    const stage = Math.min(4, Math.floor(age / 350));
    if (last === stage + p.index * 5) return;
    last = stage + p.index * 5;
    c.fillStyle = "#f6e5c0";
    c.fillRect(0, 0, 448, 448);
    if (stage) {
      c.filter = [
        "none",
        "grayscale(1) contrast(1.6)",
        "sepia(.8)",
        "none",
        "none",
      ][stage];
      c.drawImage(frames[p.index].c.canvas, 16, 16, 416, 416);
      c.filter = "none";
      if (shop.variant === 7 && p.ink) {
        c.save();
        c.globalCompositeOperation = "color";
        c.fillStyle = p.ink === 1 ? "#243f90" : "#d54421";
        c.fillRect(16, 16, 416, 416);
        c.restore();
      }
    }
    if (stage === 4) {
      c.fillStyle = "#ad2319";
      c.fillRect(365, 358, 49, 53);
      c.strokeStyle = "#ffe6be";
      c.lineWidth = 4;
      c.strokeRect(371, 364, 37, 41);
      c.strokeRect(381, 374, 17, 21);
    }
    map.needsUpdate = true;
  };
}
