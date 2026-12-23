import * as T from "three";
let seed = 791;
export function checkpointArt() {
  const start = seed;
  return () => {
    seed = start;
  };
}
export function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
export const pick = (a) => a[Math.floor(rand() * a.length)];
export function canvas(w, h = w) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d");
}
export const palette = ["#68eaff", "#ff668e", "#ffb869", "#be9aff", "#89ffcf"];
export function atlas() {
  const c = canvas(2048);
  function rect(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function tile(i) {
    c.setTransform(1, 0, 0, 1, (i % 4) * 512, Math.floor(i / 4) * 256);
    rect(0, 0, 512, 256, "#141523");
  }
  for (let i = 20; i <= 24; i++) {
    tile(i);
    const grad = c.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, "#734838");
    grad.addColorStop(0.24, "#ffebbd");
    grad.addColorStop(1, "#b57f60");
    rect(0, 0, 512, 256, grad);
    for (let j = 0; j < 95; j++)
      rect(rand() * 512, 0, rand() * 14, 256, "#4c22200b");
    for (let j = 0; j < 40; j++)
      rect(rand() * 512, 256, rand() * 60, -rand() * 85, "#25152744");
    if (i % 2)
      for (let j = 0; j < 120; j += 10) rect(0, j, 512, 4, "#34273688");
    for (let x = 0; x < 520; x += 128) rect(x, 0, 8, 256, "#181923");
    rect(0, 54, 512, 7, "#24212b");
  }
  tile(25);
  for (let j = 0; j < 256; j += 8) {
    rect(0, j, 512, 7, "#384151");
    rect(0, j, 512, 1, "#576076");
  }
  tile(26);
  for (let j = 0; j < 3; j++) {
    rect(0, j * 86, 512, 76, "#eaffff");
    for (let x = 10; x < 500; x += 43) {
      rect(x, j * 86 + 14, 29, 55, pick(palette));
      rect(x + 6, j * 86 + 6, 17, 8, "#394159");
      rect(x, j * 86 + 26, 29, 15, "#ffffffbb");
    }
  }
  tile(27);
  for (let y = 0; y < 256; y += 12)
    for (let x = 0; x < 512; x += 12)
      rect(
        x,
        y,
        10,
        5,
        rand() < 0.25 ? pick(["#819db6", "#ffecd0", "#bce7ef"]) : "#243045",
      );
  tile(28);
  rect(0, 0, 512, 256, "#59616a");
  c.scale(2, 1);
  for (let r = 116; r > 0; r -= 7) {
    c.strokeStyle = "#171b27";
    c.lineWidth = 4;
    c.beginPath();
    c.arc(128, 128, r, 0, 7);
    c.stroke();
  }
  const a = new T.CanvasTexture(c.canvas);
  a.anisotropy = 4;
  return a;
}
