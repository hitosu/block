import * as T from "three";
import { canvas } from "./art.js";

// The chamber wraps around the Y axis. The heart uses planar UVs on both faces.
export function pharmacyFinishes() {
  let seed = 671;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function map(c, name) {
    const m = new T.CanvasTexture(c.canvas);
    m.name = "Green Cross / " + name;
    m.anisotropy = 4;
    return m;
  }
  function enamel(w, h, colors) {
    const c = canvas(w, h);
    const paint = c.createLinearGradient(0, 0, 0, h);
    colors.forEach((v, i) => paint.addColorStop(i / (colors.length - 1), v));
    c.fillStyle = paint;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < w * h * 0.11; i++) {
      c.fillStyle = i % 2 ? "#ffffff28" : "#130f272b";
      c.fillRect(random() * w, random() * h, random() * 2 + 1, 1);
    }
    for (let i = 0; i < w * 0.7; i++) {
      const x = random() * w,
        y = (i % 2 ? 0 : h) + (i % 2 ? 1 : -1) * random() ** 3 * h * 0.12;
      c.fillStyle = i % 3 ? "#1717245d" : "#fae6b478";
      c.fillRect(x, y, random() * 8, random() * 4);
    }
    return c;
  }
  function bolt(c, x, y, r) {
    for (const [f, a, b] of [
      ["#171523", 0, r],
      ["#abb4be", -1, r * 0.72],
      ["#545263", 1, r * 0.59],
    ]) {
      c.fillStyle = f;
      c.beginPath();
      c.arc(x, y + a, b, 0, 7);
      c.fill();
    }
    c.fillStyle = "#202232";
    c.fillRect(x - r * 0.5, y - 1, r, 2);
  }
  function plate(w, h, light) {
    const c = enamel(
      w,
      h,
      light
        ? ["#fff6d6", "#9e907a", "#ddd4bf", "#706057"]
        : ["#718097", "#172237", "#33465d", "#080e1a"],
    );
    c.lineWidth = 3;
    c.strokeStyle = "#131824";
    c.strokeRect(7, 7, w - 14, h - 14);
    c.strokeStyle = "#ffffff73";
    c.strokeRect(10, 10, w - 20, h - 20);
    for (const x of [24, w - 24])
      for (const y of [22, h - 22]) bolt(c, x, y, 9);
    if (h > 200) {
      c.fillStyle = "#184947";
      c.fillRect(48, 58, w - 96, 78);
      c.font = "bold 42px monospace";
      c.fillStyle = "#f2edd7";
      c.fillText("+ GREEN CROSS", 70, 111, w - 140);
      for (let j = 0; j < 12; j++) {
        c.fillStyle = "#ffedcf";
        c.fillRect(67, 177 + j * 14, w - 134, 8);
        c.fillStyle = "#241c23";
        c.fillRect(67, 176 + j * 14, w - 134, 6);
      }
      c.font = "bold 29px monospace";
      c.fillText("RX  /  09", 64, h - 64);
    } else {
      for (let j = 0; j < 10; j++) {
        c.fillStyle = "#121b2b";
        c.fillRect(w * 0.425 + j * 12, 32, 7, h - 64);
      }
      c.font = "bold 26px monospace";
      c.fillStyle = "#a7e6d0";
      c.fillText("GC   //   09", w * 0.65, h * 0.65);
    }
    return map(c, light ? "ivory enamel" : "powder coat");
  }
  const glass = canvas(1024, 384);
  glass.fillStyle = "#65f8ed0b";
  glass.fillRect(0, 0, 1024, 384);
  for (const [x, width] of [
    [86, 44],
    [335, 9],
    [362, 34],
    [650, 12],
    [858, 55],
  ]) {
    const g = glass.createLinearGradient(x, 0, x + width, 0);
    g.addColorStop(0, "#ddffff00");
    g.addColorStop(0.25, "#e8fffeba");
    g.addColorStop(1, "#bbebff00");
    glass.fillStyle = g;
    glass.fillRect(x, 0, width, 384);
  }
  for (const x of [135, 391, 647, 903]) {
    glass.fillStyle = "#dcffff";
    for (let j = 0; j < 33; j++)
      glass.fillRect(x, 32 + j * 10, j % 4 === 0 ? 25 : 10, 2);
  }
  glass.fillStyle = "#a0fff9";
  glass.fillRect(0, 9, 1024, 3);
  glass.fillRect(0, 372, 1024, 3);
  const red = enamel(512, 512, [
    "#6a071f",
    "#ff6754",
    "#d51839",
    "#800c24",
    "#ff5441",
    "#610619",
  ]);
  red.lineCap = "round";
  for (const sign of [-1, 1]) {
    red.save();
    red.translate(256, 256);
    red.scale(sign, 1);
    for (const [col, w] of [
      ["#4b0619", 17],
      ["#ffad61", 7],
      ["#ffe6a0", 2],
    ]) {
      red.strokeStyle = col;
      red.lineWidth = w;
      for (let j = 0; j < 3; j++) {
        red.beginPath();
        red.moveTo(40, -45 + j * 41);
        red.lineTo(119 + j * 17, -45 + j * 41);
        red.lineTo(167 + j * 17, -93 + j * 41);
        red.lineTo(248, -93 + j * 41);
        red.stroke();
      }
      red.beginPath();
      red.moveTo(24, 51);
      red.lineTo(24, 128);
      red.lineTo(90, 194);
      red.stroke();
    }
    bolt(red, 114, -123, 16);
    bolt(red, 85, 90, 11);
    red.restore();
  }
  const band = enamel(1024, 96, ["#141c28", "#8e97a2", "#233348", "#111523"]);
  for (let j = 0; j < 32; j++) {
    band.fillStyle = j % 8 ? "#192336" : "#f8c57c";
    band.fillRect(32 * j, 12, 13, 72);
    if (j % 4 === 2) bolt(band, 32 * j + 16, 48, 10);
  }
  return {
    glass: map(glass, "graduated glass"),
    heart: map(red, "circuit enamel"),
    band: map(band, "retaining collar"),
    base: plate(1024, 112, false),
    shell: plate(512, 512, true),
    printer: plate(512, 112, true),
  };
}
