import { aquarium } from "./aquarium.js";
import { planetarium, switchHologram } from "./planetarium.js";
import { garden } from "./workshops.js";
import * as T from "three";
import { canvas } from "./art.js";
import { soundEvent } from "./sound.js";
import { roster } from "./cast.js";

const scenes = [
  ["Switch hologram", 1.9, 1.5],
  ["Print a street portrait", 1.05, 1.28],
  ["Feed the jellyfish", 2.42, 1.15],
  ["Draw a fortune", 1.39, 1.12],
  ["Water the bonsai", 1.85, 1.12],
];
export function install(s, x, w, hand, place, plinth, light, pos) {
  const id = s.exhibit,
    [label, width, height] = scenes[id];
  const u = x - hand * w * 0.125,
    z = -1.96,
    y = 1.17;
  const point = pos(u, y, z + 0.12);
  s.display = {
    label,
    width,
    height,
    point,
    value: 0,
    since: -Infinity,
    normal: s.normal,
  };
  s.host = pos(x + hand * w * 0.286, 0, -1.65);
  const frame = [0x393164, 0x923853, 0x194663, 0x5f284b, 0x684039][id];
  if (id === 0) {
    const d = s.display;
    d.point = pos(u, 1.34, -1.92);
    d.backdrop = pos(x, 1.45, -2.805);
    d.span = w - 0.17;
    switchHologram(d);
    plinth(u, -1.92, 1.36, 0.42, 1.23, frame);
    place("rod", u, 0.59, -1.92, 1.21, 0.064, 1.21, 0x161b37);
    light(u, 1.32, -1.92, 0x6799ff, 2.65, 0.82);
    return;
  }
  if (id === 2) {
    const d = s.display;
    d.width = w < 5 ? 2.32 : 3.48;
    d.height = 1.28;
    d.depth = 1.12;
    d.center = pos(u, y, z);
    d.point = pos(u, y, z + d.depth / 2);
    d.ends = [-1, 1].map((side) => ({
      point: pos(u + (side * d.width) / 2, y, z),
      normal: pos(u + side, y, z).sub(d.center),
    }));
    plinth(
      u,
      z,
      d.width + 0.08,
      y - d.height / 2 - 0.14,
      d.depth + 0.06,
      0x14283e,
    );
    for (const side of [-1, 1]) {
      const edge = y + (side * d.height) / 2;
      place(
        "case",
        u,
        edge,
        z,
        d.width + 0.06,
        0.075,
        d.depth + 0.06,
        0x14283e,
      );
      place(
        "bar",
        u,
        edge,
        z + d.depth / 2 + 0.035,
        d.width,
        0.012,
        0.012,
        s.tint,
        -2,
      );
      for (const end of [-1, 1])
        place(
          "rod",
          u + (side * d.width) / 2,
          y,
          z + (end * d.depth) / 2,
          0.024,
          d.height,
          0.024,
          0x457c95,
        );
    }
    light(u, y, z + 0.65, s.tint, 2.5, 0.48);
    return;
  }
  if (id === 4) {
    const d = s.display;
    d.flip = hand < 0;
    d.trees = [];
    const step = w < 5 ? 0.69 : 0.9;
    const low = plinth(u, z, step * 3, 0.39, 0.58, frame);
    for (const row of [0, 1]) {
      const base = low + row * 0.72;
      if (row) place("case", u, base - 0.038, z, step * 3, 0.076, 0.46, frame);
      place(
        "bar",
        u,
        base - 0.054,
        z + 0.24,
        step * 2.96,
        0.014,
        0.02,
        0xffd68c,
        -2,
      );
      for (const col of [-1, 0, 1]) {
        const title = [
          "juniper",
          "ginkgo",
          "wisteria",
          "pine",
          "maple",
          "cherry",
        ][d.trees.length];
        d.trees.push({
          point: pos(u + col * step, base + 0.31, z + 0.1),
          width: step,
          height: 0.68,
          title,
          since: -Infinity,
          count: 0,
        });
      }
    }
    for (const sign of [-1, 1])
      place(
        "rod",
        u + sign * step * 1.45,
        1.13,
        z - 0.17,
        0.05,
        2,
        0.05,
        frame,
      );
    d.point = d.trees[1].point;
    light(u, 2, z + 0.32, 0xffdc9c, 2.6, 0.66);
    return;
  }
  plinth(u, z, width + 0.15, y - height / 2 - 0.16, 0.57, frame);
  place("case", u, y, z, width + 0.14, height + 0.14, 0.2, frame);
  for (const sign of [-1, 1])
    place(
      "curtain",
      u + sign * (width * 0.5 + 0.23),
      -2.6,
      -2,
      0.44,
      1.72,
      0.12,
      frame,
    );
  light(u, y, z + 0.23, s.tint, 2.9, 0.68);
}
export function activate(s, actor, selection, witnessed = false) {
  const d = s.display,
    now = performance.now();
  if (now - d.since < 900) return;
  if (s.exhibit === 0) switchHologram(d, !actor || witnessed);
  if (d.trees) {
    const tree = selection ?? d.trees[d.value % d.trees.length];
    tree.since = now;
    tree.count = (tree.count + 1) % 5;
  }
  d.value++;
  d.subject = actor?.userData.resident;
  d.since = now;
  if (!d.plan) soundEvent(d.point, "installation", s.exhibit);
}

export function displays(scene, shops) {
  const jobs = shops
    .filter((s) => s.display)
    .map((s) => {
      if (s.exhibit === 0) return planetarium(scene, s.display);
      if (s.exhibit === 2) return aquarium(scene, s.display);
      if (s.display.trees) return garden(scene, s);
      const d = s.display,
        c = canvas(Math.round((224 * d.width) / d.height), 224),
        w = c.canvas.width;
      const texture = new T.CanvasTexture(c.canvas);
      texture.generateMipmaps = false;
      texture.minFilter = T.LinearFilter;
      const screen = new T.Mesh(
        new T.PlaneGeometry(d.width, d.height),
        new T.MeshBasicMaterial({ map: texture, color: 0xdcdce8 }),
      );
      screen.position.copy(d.point);
      screen.rotation.y = Math.atan2(s.normal.x, s.normal.z);
      scene.add(screen);
      let previous = -1,
        portrait = 0;
      const line = (x, y, a, b, color, size = 1) => {
        c.strokeStyle = color;
        c.lineWidth = size;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(a, b);
        c.stroke();
      };
      const disc = (x, y, r, color) => {
        c.fillStyle = color;
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
      };
      const gold = "#ffd58e",
        rose = "#ff89b9";
      return (camera, t) => {
        const tick = Math.floor(t * 12);
        if (
          previous === tick ||
          camera.position.distanceToSquared(d.point) > 18 ** 2
        )
          return;
        previous = tick;
        const age = (performance.now() - d.since) / 1000,
          v = d.value;
        const bg = c.createLinearGradient(0, 0, 0, 224);
        bg.addColorStop(0, "#0b0e2c");
        bg.addColorStop(
          1,
          ["#643376", "#803655", "#07677b", "#54203d", "#285548"][s.exhibit],
        );
        c.fillStyle = bg;
        c.fillRect(0, 0, w, 224);
        for (let i = 0; i < 70; i++)
          disc(
            (i * 83) % w,
            (i * 71 + t * 3) % 224,
            0.8 + 0.45 * Math.sin(t + i),
            "#ffffff89",
          );
        if (s.exhibit === 1) {
          if (portrait !== v || !d.photo) {
            const people = scene.children.filter(
              (o) =>
                o.userData.resident !== undefined &&
                !(o.userData.resident >= 4 && o.userData.resident <= 7) &&
                !(o.userData.resident >= 36 && o.userData.resident <= 38),
            );
            people.sort(
              (a, b) =>
                a.position.distanceToSquared(d.point) -
                b.position.distanceToSquared(d.point),
            );
            d.photo =
              roster[
                d.subject ??
                  people[v % Math.min(people.length, 4)]?.userData.resident ??
                  0
              ];
            portrait = v;
          }
          c.fillStyle = "#fff0df";
          c.fillRect(15, 12, w - 30, 200);
          c.fillStyle = age < 0.22 ? "#fff" : "#37314f";
          c.fillRect(22, 19, w - 44, 165);
          const { map, frames } = d.photo;
          if (map.image && age > 0.22) {
            const [l, a, r, b] = frames[5],
              img = map.image,
              H = img.height * (b - a) * 0.65,
              W = img.width * (r - l),
              scale = Math.min(155 / H, (w - 46) / W);
            c.drawImage(
              img,
              l * img.width,
              a * img.height,
              W,
              H,
              (w - W * scale) / 2,
              184 - H * scale,
              W * scale,
              H * scale,
            );
          }
        } else if (s.exhibit === 3) {
          c.save();
          c.translate(w / 2, 112);
          c.rotate(Math.min(age, 1) * Math.PI * 2);
          c.fillStyle = "#301d44";
          c.fillRect(-54, -88, 108, 176);
          c.strokeStyle = gold;
          c.lineWidth = 3;
          c.strokeRect(-51, -85, 102, 170);
          for (let i = 0; i < 8; i++) {
            c.rotate(Math.PI / 4);
            line(0, 17, 0, 39, gold, 2);
          }
          disc(0, 0, 20, gold);
          disc(7, 0, 17, "#301d44");
          for (let i = 0; i < 1 + (v % 5); i++)
            disc(12 * (i - (v % 5) / 2), -61, 3, rose);
          c.restore();
        }
        texture.needsUpdate = true;
      };
    });
  return (cam, t) => jobs.forEach((f) => f(cam, t));
}
