import * as T from "three";
import { canvas } from "./art.js";

function flower(c, x, y, r, color) {
  c.save();
  c.translate(x, y);
  c.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    c.rotate((2 * Math.PI) / 5);
    c.beginPath();
    c.ellipse(0, -r * 0.55, r * 0.34, r * 0.54, 0, 0, 7);
    c.fill();
  }
  c.fillStyle = "#f3bf5e";
  c.beginPath();
  c.arc(0, 0, r * 0.27, 0, 7);
  c.fill();
  c.restore();
}
function glaze(c) {
  const wash = c.createLinearGradient(0, 0, 0, 512);
  for (const [y, col] of [
    [0, "#491d4066"],
    [0.28, "#ffffee41"],
    [0.54, "#ffa97209"],
    [1, "#320e2377"],
  ])
    wash.addColorStop(y, col);
  c.fillStyle = wash;
  c.fillRect(0, 0, c.canvas.width, 512);
  const map = new T.CanvasTexture(c.canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
export function foxMask() {
  const c = canvas(1024, 512);
  c.fillStyle = "#ee552b";
  c.fillRect(0, 0, 1024, 512);
  c.translate(256, 256);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.fillStyle = "#fff0cf";
    c.beginPath();
    c.moveTo(-1, -156);
    c.bezierCurveTo(33, -124, 23, -65, 60, -72);
    c.bezierCurveTo(116, -87, 104, -110, 156, -107);
    c.bezierCurveTo(110, -57, 165, 1, 207, 46);
    c.quadraticCurveTo(240, 110, 300, 256);
    c.lineTo(-1, 256);
    c.fill();
    c.fillStyle = "#b42328";
    c.beginPath();
    c.moveTo(29, -8);
    c.quadraticCurveTo(44, -52, 118, -64);
    c.quadraticCurveTo(89, 28, 29, -8);
    c.fill();
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.ellipse(113, 15 + 17 * i, 33 - 6 * i, 5, -0.33, 0, 7);
      c.fill();
    }
    c.fillStyle = "#862235";
    c.beginPath();
    c.ellipse(51, -66, 18, 6, -0.63, 0, 7);
    c.fill();
    flower(c, 196, -44, 30, "#ffc25a");
    flower(c, 234, -7, 18, "#fff3da");
    c.restore();
  }
  flower(c, 0, -98, 28, "#cb2631");
  c.fillStyle = "#ec9b29";
  c.beginPath();
  c.moveTo(0, -60);
  c.lineTo(10, -40);
  c.lineTo(0, -17);
  c.lineTo(-10, -40);
  c.fill();
  c.resetTransform();
  return glaze(c);
}
export function ceramics(root, items) {
  return items.map(({ style, point }) => {
    const jar = style === "jade",
      tall = style === "blossom";
    const c = canvas(768, 512);
    const [bg, ink] = {
      jade: ["#2a776e", "#f2c96b"],
      cobalt: ["#e3e6d9", "#173773"],
      ivory: ["#ffe0b4", "#ae3825"],
      blossom: ["#142957", "#ff97ae"],
    }[style];
    c.fillStyle = bg;
    c.fillRect(0, 0, 768, 512);
    for (const y of [8, 39, 107, 126, 390, 404, 466, 495]) {
      c.fillStyle = "#f6b95b";
      c.fillRect(0, y, 768, 7);
      c.fillStyle = ink;
      c.fillRect(0, y + 8, 768, 3);
    }
    c.strokeStyle = ink;
    for (let i = 0; i < 12; i++) {
      const x = i * 64;
      flower(c, x + 32, 76, 17, ink);
      for (let j = 0; j < 3; j++) {
        c.lineWidth = 4;
        c.beginPath();
        c.arc(x + 32, 452, 11 + j * 9, Math.PI, 2 * Math.PI);
        c.stroke();
      }
    }
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(i * 192, 360);
      c.strokeStyle = tall ? "#deb062" : ink;
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(0, 11);
      c.bezierCurveTo(30, -86, 127, -18, 175, -178);
      c.stroke();
      for (const [x, y, r] of [
        [47, -51, 31],
        [97, -84, 23],
        [151, -144, 33],
        [31, -152, 13],
        [158, -26, 15],
      ])
        flower(c, x, y, r, ink);
      c.restore();
    }
    const radii = jar
      ? [
          0.086, 0.09, 0.132, 0.146, 0.147, 0.144, 0.133, 0.112, 0.099, 0.127,
          0.04,
        ]
      : tall
        ? [
            0.068, 0.076, 0.107, 0.125, 0.113, 0.076, 0.044, 0.043, 0.046,
            0.074, 0.067,
          ]
        : [
            0.074, 0.091, 0.134, 0.143, 0.139, 0.123, 0.081, 0.054, 0.051,
            0.067, 0.06,
          ];
    const h = jar ? 0.31 : tall ? 0.59 : 0.45;
    const profile = radii.map((r, j) => new T.Vector2(r, (h * j) / 10));
    profile.push(
      new T.Vector2(jar ? 0 : 0.046, h - 0.014),
      new T.Vector2(0, h - 0.067),
    );
    const body = new T.Mesh(
      new T.LatheGeometry(profile, 40),
      new T.MeshMatcapMaterial({
        map: glaze(c),
        matcap: root.children[0].material.matcap,
      }),
    );
    root.add(body);
    body.geometry.translate(0, -h / 2, 0);
    body.position.copy(root.worldToLocal(point.clone()));
    body.position.y += h / 2;
    return body;
  });
}
