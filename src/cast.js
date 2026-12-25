import { seed, shuffledFor } from "./routes.js";
import * as m62 from "./assets/motion/62.png";
import * as m63 from "./assets/motion/63.png";
import * as m64 from "./assets/motion/64.png";
import * as m65 from "./assets/motion/65.png";
import * as m50 from "./assets/motion/50.png";
import * as m51 from "./assets/motion/51.png";
import * as m52 from "./assets/motion/52.png";
import * as m53 from "./assets/motion/53.png";
import * as m54 from "./assets/motion/54.png";
import * as m55 from "./assets/motion/55.png";
import * as m56 from "./assets/motion/56.png";
import * as m57 from "./assets/motion/57.png";
import * as m58 from "./assets/motion/58.png";
import * as m59 from "./assets/motion/59.png";
import * as m60 from "./assets/motion/60.png";
import * as m61 from "./assets/motion/61.png";
import * as closeup11 from "./assets/closeup-11.png";
import * as closeup12 from "./assets/closeup-12.png";
import * as closeup13 from "./assets/closeup-13.png";
import * as closeup0 from "./assets/closeup-0.png";
import * as closeup1 from "./assets/closeup-1.png";
import * as closeup2 from "./assets/closeup-2.png";
import * as closeup3 from "./assets/closeup-3.png";
import * as closeup4 from "./assets/closeup-4.png";
import * as closeup5 from "./assets/closeup-5.png";
import * as closeup6 from "./assets/closeup-6.png";
import * as closeup7 from "./assets/closeup-7.png";
import * as closeup8 from "./assets/closeup-8.png";
import * as closeup9 from "./assets/closeup-9.png";
import * as closeup10 from "./assets/closeup-10.png";
import * as m43 from "./assets/motion/43.png";
import * as m44 from "./assets/motion/44.png";
import * as m45 from "./assets/motion/45.png";
import * as m47 from "./assets/motion/47.png";
import * as m48 from "./assets/motion/48.png";
import * as m49 from "./assets/motion/49.png";
import * as m46 from "./assets/motion/46.png";
import * as m39 from "./assets/motion/39.png";
import * as m40 from "./assets/motion/40.png";
import * as m41 from "./assets/motion/41.png";
import * as m42 from "./assets/motion/42.png";
import * as m36 from "./assets/motion/36.png";
import * as m37 from "./assets/motion/37.png";
import * as m38 from "./assets/motion/38.png";
import * as m35 from "./assets/motion/35.png";
import * as m34 from "./assets/motion/34.png";
import * as m33 from "./assets/motion/33.png";
import * as m32 from "./assets/motion/32.png";
import * as T from "three";
import * as m0 from "./assets/motion/0.png";
import * as m1 from "./assets/motion/1.png";
import * as m2 from "./assets/motion/2.png";
import * as m3 from "./assets/motion/3.png";
import * as m4 from "./assets/motion/cat.png";
import * as m5 from "./assets/motion/5.png";
import * as m6 from "./assets/motion/6.png";
import * as m7 from "./assets/motion/7.png";
import * as m8 from "./assets/motion/8.png";
import * as m9 from "./assets/motion/9.png";
import * as m10 from "./assets/motion/10.png";
import * as m11 from "./assets/motion/11.png";
import * as m12 from "./assets/motion/12.png";
import * as m13 from "./assets/motion/13.png";
import * as m14 from "./assets/motion/14.png";
import * as m15 from "./assets/motion/15.png";
import * as m16 from "./assets/motion/16.png";
import * as m17 from "./assets/motion/17.png";
import * as m18 from "./assets/motion/18.png";
import * as m19 from "./assets/motion/19.png";
import * as m20 from "./assets/motion/20.png";
import * as m21 from "./assets/motion/21.png";
import * as m22 from "./assets/motion/22.png";
import * as m23 from "./assets/motion/23.png";
import * as m24 from "./assets/motion/24.png";
import * as m25 from "./assets/motion/25.png";
import * as m26 from "./assets/motion/26.png";
import * as m27 from "./assets/motion/27.png";
import * as m28 from "./assets/motion/28.png";
import * as m29 from "./assets/motion/29.png";
import * as m30 from "./assets/motion/30.png";
import * as m31 from "./assets/motion/31.png";
import * as profile from "./assets/rain-stride.png";
import cat from "./assets/night.png";
export const spriteMaps = new Map();
export function loadSprites(url) {
  if (spriteMaps.has(url)) return spriteMaps.get(url);
  const map = new T.TextureLoader().load(url);
  spriteMaps.set(url, map);
  map.premultiplyAlpha = true;
  return map;
}
const rain = loadSprites(profile.default),
  resting = loadSprites(cat);
export const roster = [
  ["Echo", 1.7, 1.28, m0],
  ["Ronin", 1.93, 1.09, m1],
  ["Fox courier", 1.72, 1.85, m2],
  ["Rain", 2.11, 1.05, m3],
  ["Circuit cat", 0.54, 2.42, m4],
  ["Parcel drone", 0.72, 2.25, m5],
  ["Clinic bot", 0.69, 1.68, m6],
  ["Police drone", 0.65, 2.9, m7],
  ["Chef", 1.82, 0.96, m8],
  ["Florist", 1.74, 0.91, m9],
  ["Frog grocer", 1.21, 1.06, m10],
  ["CRT host", 2.02, 1.21, m11],
  ["Punk", 1.79, 1.36, m12],
  ["Shark bouncer", 2.12, 1.03, m13],
  ["Astronaut", 1.74, 1.25, m14],
  ["DJ", 1.87, 1.48, m15],
  ["Mechanic", 1.72, 1.35, m16],
  ["Doctor", 1.83, 1.52, m17],
  ["Repair unit", 1.53, 0.79, m18],
  ["Bear carpenter", 2.03, 1.11, m19],
  ["Raven", 2.02, 1.19, m20],
  ["Mist", 1.81, 0.99, m21],
  ["Oni", 1.95, 1.32, m22],
  ["Tanuki", 1.31, 0.92, m23],
  ["Rider", 1.83, 1.66, m24],
  ["Grandmother", 1.57, 0.68, m25],
  ["Conductor", 1.72, 1.43, m26],
  ["Lizard photographer", 1.78, 1.12, m27],
  ["Officer", 1.92, 1.33, m28],
  ["Bunny", 1.69, 1.27, m29],
  ["Pilot", 1.46, 1.17, m30],
  ["Android", 1.85, 1.72, m31],
  ["Foundry", 2.09, 1.23, m32],
  ["Cobalt", 1.83, 1.29, m33],
  ["Old Steel", 2.09, 1.14, m34],
  ["Violet", 1.83, 1.31, m35],
  ["Pepper", 0.5, 1.8, m36],
  ["Ginger", 0.51, 2, m37],
  ["Mochi", 0.49, 1.9, m38],
  ["Maple", 1.52, 1.38, m39],
  ["Stereo", 1.72, 1.45, m40],
  ["Sage", 1.86, 0.97, m41],
  ["Drizzle", 1.44, 1.24, m42],
  ["Iris", 1.71, 1.55, m43],
  ["Reed", 1.95, 1.2, m44],
  ["Brass", 1.88, 1.08, m45],
  ["Ember", 1.78, 1.4, m46],
  ["Grove", 1.54, 1.01, m47, true],
  ["Static", 1.12, 1.26, m48, true],
  ["Ripple", 1.3, 1.15, m49, true],
  ["Slicker", 1.67, 1.22, m50],
  ["Gouda", 1.59, 0.94, m51],
  ["Inspector", 1.94, 1.34, m52],
  ["Sprout", 1.71, 1.56, m53],
  ["Relay", 1.8, 1.17, m54],
  ["Wisteria", 1.56, 0.76, m55],
  ["Glacier", 1.89, 1.44, m56],
  ["Dash", 1.76, 1.79, m57],
  ["Diesel", 1.91, 1.02, m58],
  ["Scarlet", 1.75, 1.51, m59],
  ["Terrapin", 1.37, 0.89, m60],
  ["Shuffle", 1.78, 1.37, m61],
  ["Snowcap", 0.51, 1.91, m62],
  ["Mackerel", 0.49, 2.17, m63],
  ["Bowtie", 0.52, 1.96, m64],
  ["Truffle", 0.5, 2.24, m65],
].map(([name, height, speed, sheet, spirit = false]) => ({
  spirit,
  name,
  height,
  speed,
  map: loadSprites(sheet.default),
  frames: sheet.cells,
}));

// Front-facing rest poses share the walk cycle's world height and foot anchor.
const portraits = new Map();
for (const [sheet, ids] of [
  [closeup0, [16, 18, 19, 32]],
  [closeup1, [35, 40, 41, 46]],
  [closeup2, [30, 39, 43, 45]],
  [closeup3, [0, 1, 2, 3]],
  [closeup4, [8, 9, 10, 11]],
  [closeup5, [12, 13, 14, 15]],
  [closeup6, [17, 20, 21, 22]],
  [closeup7, [23, 24, 25, 26]],
  [closeup8, [27, 28, 29, 31]],
  [closeup9, [33, 34, 42, 44]],
  [closeup10, [47, 48, 49]],
  [closeup11, [50, 51, 52, 53]],
  [closeup12, [54, 55, 56, 57]],
  [closeup13, [58, 59, 60, 61]],
]) {
  const texture = loadSprites(sheet.default);
  ids.forEach((id, col) =>
    portraits.set(id, { texture, rect: sheet.cells[col] }),
  );
}

// Pose atlases hold four cats each, in this order.
export const catIds = [4, 36, 37, 38, 62, 63, 64, 65];
export const feline = (id) => catIds.includes(id);
export const isWalker = (id) =>
  Number.isInteger(id) && id >= 0 && id < roster.length &&
  !(id >= 5 && id <= 7) && !feline(id);
const walkers = roster.filter((_, id) => isWalker(id));
const cats = catIds.map(id => roster[id]);
export const cast = roster.slice(0, 42);

// Keep identities separate from routes. Only the artwork fixture uses fixed casts.
export function openingCast(code = seed) {
  const pool = code === "classic" ? walkers : shuffledFor(walkers, "visitors/" + code);
  const pets = code === "classic" ? cats : shuffledFor(cats, "cats/" + code);
  let next = 0, cat = 0;
  for (let slot = 0; slot < cast.length; slot++) {
    if (isWalker(slot)) cast[slot] = pool[next++];
    else if (feline(slot)) cast[slot] = pets[cat++];
  }
  return cast;
}
// Camera-relative octants. The left three angles mirror the right three.
export function strideFrame(i, diff, pace, time, moving) {
  const { map, frames } = roster[i];
  const sector = ((Math.round((diff * 4) / Math.PI) % 8) + 8) % 8;
  const angle = Math.min(sector, 8 - sector);
  const phase =
    i >= 5 && i <= 7
      ? Math.floor(time * 7) % 4
      : moving
        ? Math.floor(pace * (i === 4 ? 6 : 3.15)) % 4
        : 1;
  if (i === 4 && !moving)
    return [
      resting,
      [101 / 1254, 1 - 790 / 1254, 216 / 1254, 291 / 1254],
      216 / 291,
    ];
  if (i === 3 && moving && angle === 2) {
    const n = Math.floor(pace * 6.3) % 8,
      x = n % 4;
    return [
      rain,
      [
        (x + (sector < 4 ? 1 : 0)) / 4,
        n < 4 ? 0.51 : 0.018,
        (sector < 4 ? -1 : 1) / 4,
        0.49,
      ],
      887 / 869,
    ];
  }
  const portrait = !moving && angle === 0 && portraits.get(i);
  const texture = portrait ? portrait.texture : map;
  const [l, t, r, b] = portrait ? portrait.rect : frames[phase * 5 + angle];
  // The spirits' source profiles face left.
  const flip = sector > 4 !== (roster[i].spirit && angle > 0 && angle < 4);
  return [
    texture,
    [flip ? r : l, 1 - b, (flip ? -1 : 1) * (r - l), b - t],
    (((r - l) / (b - t)) * texture.image?.width) / texture.image?.height || 1,
  ];
}
