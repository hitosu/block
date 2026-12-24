import { exhibition } from "./exhibition.js";
const tracks = [
  "Tidal Glass",
  "After Closing",
  "Westbound",
  "Blue Drift",
  "Two Carp",
  "Rain Signal",
  "Night Flight",
  "Pink Lagoon",
  "Voltage",
  "Sunset Drive",
  "Bass Stack",
  "Bullet Line",
  "Red Thunder",
  "Sea Breeze",
  "Extra Life",
  "Petal Waltz",
];
export function cue(r, index) {
  const now = performance.now();
  if (index === undefined && now < r.until) {
    r.until = now;
    return;
  }
  const choices = r.sleeves.filter((s) => s.design !== r.track);
  r.track = index ?? choices[Math.floor(Math.random() * choices.length)].design;
  r.started = now;
  r.until = now + 10000;
}
export function recordShop(shop, x, w, place, plinth, pos) {
  shop.layout = "record";
  shop.host = pos(x, 0, -2.29);
  const ocean = shop.variant !== undefined,
    wood = 0x553039,
    trim = ocean ? 0x77ffec : 0xffbd67;
  const top = plinth(
    x,
    -1.68,
    w < 5 ? 1.21 : 1.88,
    0.81,
    0.65,
    ocean ? 0x193947 : wood,
  );
  const r = (shop.vinyl = {
    normal: shop.normal,
    point: pos(x, top + 0.01, -1.68),
    sleeves: [],
    speakers: [],
    track: -1,
    until: 0,
  });
  const size = w < 5 ? 0.54 : 0.73,
    step = size + 0.046;
  for (const side of [-1, 1]) {
    const u = x + side * (w < 5 ? 1.31 : 2.02);
    plinth(u, -1.81, step * 2 + 0.05, 1.75, 0.43, wood);
    for (const row of [0, 1]) {
      const y = 1.87 - size / 2 - row * step;
      for (const col of [-1, 1]) {
        r.sleeves.push({
          point: pos(u + (col * step) / 2, y, -1.57),
          size,
        });
      }
      place(
        "bar",
        u,
        y - size / 2 - 0.012,
        -1.54,
        step * 2,
        0.019,
        0.052,
        trim,
        -2,
      );
    }
    const sx = x + side * (w < 5 ? 0.406 : 0.72);
    place("case", sx, 0.608, -1.337, 0.34, 0.34, 0.06, wood);
    r.speakers.push(pos(sx, 0.608, -1.3));
  }
  place(
    "bar",
    x,
    top - 0.11,
    -1.32,
    w < 5 ? 1.14 : 1.78,
    0.02,
    0.027,
    trim,
    -2,
  );
  r.refresh = exhibition(r.point, r.sleeves, tracks);
}
