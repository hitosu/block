import { coinGame } from "./coinGames.js";
import { finishMap } from "./finishes.js";
import * as T from "three";
import { canvas } from "./art.js";
import { random, shuffle } from "./routes.js";
import { loadSprites } from "./cast.js";
import art from "./assets/arcade.png";
const names = [
  "Redline",
  "Orbit Jet",
  "Koi Dive",
  "Beat Relay",
  "Roof Cat",
  "Crystal Drop",
  "Iron Clash",
  "Moon Putt",
  "Sky Mail",
  "Fire Bloom",
];
const colors = [
  "#ff513d",
  "#49ddff",
  "#ff974b",
  "#ff59ae",
  "#ffce69",
  "#4affbc",
  "#698aff",
  "#b6ff61",
  "#ffbf44",
  "#ff648c",
];

export function fitArcade(shop, x, w, pos, obstacle, light) {
  const count =
    w < 5 ? 3 + Math.floor(random() * 2) : 5 + Math.floor(random() * 3);
  const mode = Math.floor(random() * 3);
  shop.host = pos(x, 0, -2);
  shop.cabinets = shuffle(names.map((_, i) => i))
    .slice(0, count)
    .map((game, i) => {
      const k = (2 * i) / (count - 1) - 1,
        u = (k * (w - 1.32)) / 2;
      const depth =
        2.29 -
        (mode === 0
          ? 0.38 * k * k
          : mode === 1
            ? 0.31 * (i % 2)
            : 0.18 * (1 + k));
      const angle = -k * (0.07 + random() * 0.11);
      const normal = shop.normal
        .clone()
        .applyAxisAngle(new T.Vector3(0, 1, 0), angle);
      const base = pos(x + u, 0, -depth);
      const point = base.clone().addScaledVector(normal, 0.25);
      point.y = 1.19;
      obstacle(x + u, -depth, 0.82, 0.95);
      light(
        x + u,
        1.35,
        -depth + 0.35,
        parseInt(colors[game].slice(1), 16),
        1.95,
        0.54,
      );
      return { game, title: names[game], base, normal, point, u, depth, angle };
    });
}

// Each strip is uploaded once. Only its horizontal texture offset changes.
export function reel(id) {
  const c = canvas(8 * 128, 96),
    ink = "#11132e",
    sun = "#ffce60",
    ice = "#6dfaff",
    pink = "#ff4873",
    white = "#fff8dc",
    tint = colors[id];
  const box = (x, y, w, h, color) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const dot = (x, y, r, color) => {
    for (let i = -r; i <= r; i++) {
      const d = Math.round(Math.sqrt(r * r - i * i));
      box(x - d, y + i, 2 * d + 1, 1, color);
    }
  };
  for (let f = 0; f < 8; f++) {
    c.save();
    c.translate(f * 128, 0);
    c.beginPath();
    c.rect(0, 0, 128, 96);
    c.clip();
    const wave = Math.sin((f * Math.PI) / 4),
      jump = f * (8 - f);
    const sky = c.createLinearGradient(0, 0, 0, 96);
    sky.addColorStop(0, id === 8 ? "#2889c7" : ink);
    sky.addColorStop(
      1,
      [
        "#d42e7c",
        "#56389d",
        "#028a91",
        "#822a95",
        "#ba597d",
        "#178980",
        "#945675",
        "#49468a",
        "#fff1a8",
        "#7e275b",
      ][id],
    );
    box(0, 0, 128, 96, sky);
    for (let i = 0; i < 45; i++)
      box(
        (i * 77 + 128 - f * 2) % 128,
        (i * i * 13) % 95,
        1 + (i % 2),
        1,
        i % 2 ? ice : white,
      );
    function skyline(y) {
      for (let i = 0; i < 15; i++) {
        const x = i * 10 - f,
          h = 5 + ((i * 17) % 23);
        box(x, y - h, 9, h, ink);
        for (let j = 2; j < h; j += 5)
          box(x + 2, y - h + j, 4, 1, j % 2 ? pink : ice);
      }
    }
    if (id === 0) {
      dot(64, 31, 22, sun);
      skyline(49);
      for (let j = 0; j < 48; j++) {
        box(60 - j * 2, 48 + j, 8 + j * 4, 1, ink);
        for (const d of [-1, 1]) {
          box(63 + d * (4 + j * 2), 48 + j, 3, 1, pink);
          if ((j - 2 * f + 16) % 16 < 8) box(63 + d * j, 48 + j, 2, 1, white);
        }
      }
      const x = 64 + wave * 20;
      box(x - 12, 65, 24, 8, pink);
      box(x - 10, 67, 20, 6, ink);
      box(x - 19, 72, 38, 13, "#e62742");
      box(x - 18, 80, 36, 6, ink);
      for (const d of [-14, 7]) {
        box(x + d, 75, 8, 3, sun);
        box(x + d, 85, 6, 3, ice);
      }
    } else if (id === 1 || id === 8) {
      for (let i = 0; i < 5; i++) {
        const x = (i * 39 + 192 - f * 24) % 192,
          y = ((i * 37) % 81) + 9;
        if (id === 1) {
          dot(x, y, 9, "#be578c");
          dot(x - 3, y + 3, 5, "#663681");
          box(x, y - 6, 5, 2, pink);
        } else {
          dot(x, y, 7, white);
          box(x - 11, y, 25, 5, white);
        }
      }
      const y = 48 + wave * 21;
      box(5, y - 2, 19, 5, pink);
      box(20, y - 4, 30, 9, tint);
      box(33, y - 7, 11, 6, white);
      for (let i = 0; i < 14; i++) box(24 + i, y - 15 + i, 4, 31 - i * 2, tint);
      if (id === 1) box(54 + f * 10, y, 15, 2, sun);
      else {
        box(50, y - 10, 2, 21, ink);
        box(28, 52 + f * 6, 12, 8, white);
        box(32, 55 + f * 6, 4, 2, pink);
      }
    } else if (id === 2) {
      for (let i = 0; i < 16; i++) {
        const x = i * 9;
        box(x, 88 - ((i * 7) % 24), 4, 38, "#30d9ac");
        dot(x, (200 + i * 17 - f * 5) % 100, 2, ice);
      }
      const y = 44 + wave * 14;
      for (let i = 0; i < 45; i++)
        dot(
          81 - i,
          y + Math.sin(i * 0.1 + f * 0.785) * i * 0.23,
          Math.round(11 * Math.sin(((i + 7) / 52) * Math.PI)),
          i % 17 < 10 ? "#ff663d" : white,
        );
      dot(80, y, 7, tint);
      dot(81, y - 2, 2, ink);
      dot(36, y + 8 * wave, 6, tint);
      dot(97, y - 6, 3, ice);
    } else if (id === 3 || id === 5) {
      for (let i = 0; i < 6; i++) {
        const x = 12 + i * 21;
        box(x - 9, 0, 19, 96, "#141939");
        for (let j = 0; j < 3; j++) {
          const y =
            id === 3
              ? (i * 13 + j * 36 + f * 4) % 108
              : j === 0
                ? 6 + f * 8
                : 94 - j * 16 + (i % 2) * 8;
          const color = [pink, ice, sun, tint][(i + j) % 4];
          if (id === 3) {
            dot(x - 3, y, 5, color);
            box(x + 1, y - 12, 2, 13, color);
            box(x + 2, y - 12, 5, 3, color);
          } else {
            for (let k = -7; k <= 7; k++)
              box(x - 7 + Math.abs(k), y + k, 15 - 2 * Math.abs(k), 1, color);
            box(x - 2, y - 4, 3, 4, white);
          }
        }
      }
      if (id === 3) box(0, 81, 128, 3, f % 2 ? pink : white);
    } else if (id === 4) {
      dot(92, 25, 18, sun);
      skyline(96);
      for (let i = 0; i < 3; i++) box(i * 72 - f * 9, 74, 48, 25, ink);
      const y = 60 - jump * 2;
      box(44, y, 26, 15, ink);
      box(62, y - 10, 16, 16, ink);
      box(63, y - 15, 4, 6, ink);
      box(74, y - 15, 4, 6, ink);
      box(73, y - 6, 3, 3, sun);
      for (let i = 0; i < 15; i++) box(43 - i, y + wave * i * 0.5, 4, 4, ink);
    } else if (id === 6) {
      skyline(76);
      box(0, 76, 128, 20, ink);
      for (const d of [-1, 1]) {
        const x = 64 + d * (33 - jump * 0.55),
          color = d < 0 ? ice : pink;
        box(x - 12, 40, 24, 25, color);
        box(x - 8, 26, 16, 13, white);
        box(x - 7, 31, 14, 5, ink);
        box(x - 10, 47, 20, 9, ink);
        for (const a of [-1, 1]) box(x + a * 9 - 4, 65, 9, 15, color);
        box(x - 10 - d * (d < 0 ? f : 8 - f) * 2, 39, 21, 11, white);
        box(x - 22, 9, 44 - f * 3, 4, color);
      }
      dot(64, 43, Math.round(jump * 0.45), sun);
    } else if (id === 7) {
      dot(99, 24, 15, ice);
      dot(96, 24, 11, "#4073c7");
      for (let x = 0; x < 128; x++)
        box(x, 80 + Math.sin(x / 15) * 5, 1, 24, "#bdc4e2");
      box(103, 48, 2, 35, white);
      box(105, 49, 13, 7, pink);
      box(93, 80, 14, 3, ink);
      dot(9 + 13 * f, 75 - jump * 3, 4, white);
    } else {
      skyline(96);
      for (let i = 0; i < 3; i++) {
        const r = ((f + i * 3) % 8) * 4;
        for (let k = 0; k < 18; k++) {
          const a = (k * Math.PI) / 9;
          box(
            25 + i * 39 + r * Math.cos(a),
            30 + 17 * (i % 2) + r * Math.sin(a),
            3,
            3,
            [sun, pink, ice][i],
          );
        }
      }
      for (let i = 0; i < 4; i++)
        box(58 - i * 4, 56 + i * 10, 12 + i * 8, 7, ink);
    }
    for (let j = 1; j < 96; j += 2) box(0, j, 128, 1, "#0b07192b");
    c.restore();
  }
  return c.canvas;
}
export function arcadeDisplays(scene, shops) {
  const atlas = loadSprites(art),
    screens = [];
  const profile = new T.Shape();
  const points = [
    [-0.38, 0.11],
    [0.32, 0.11],
    [0.32, 0.86],
    [0.48, 0.95],
    [0.48, 1.05],
    [0.2, 1.11],
    [0.13, 1.69],
    [0.36, 1.76],
    [0.36, 2.03],
    [-0.38, 2.03],
  ];
  for (const [i, [z, y]] of points.entries())
    profile[i ? "lineTo" : "moveTo"](-z, y);
  profile.closePath();
  const body = new T.ExtrudeGeometry(profile, {
    depth: 0.75,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  })
    .translate(0, 0, -0.375)
    .rotateY(Math.PI / 2);
  for (const unit of shops.flatMap((s) => s.cabinets || [])) {
    const { game, base, normal } = unit;
    const g = new T.Group();
    g.position.copy(base);
    g.rotation.y = Math.atan2(normal.x, normal.z);
    scene.add(g);
    const shade = new T.Color(colors[game])
      .multiplyScalar(0.19)
      .addScalar(0.035);
    g.add(
      new T.Mesh(body, [
        new T.MeshBasicMaterial({
          color: shade,
          map: finishMap(scene, "paint"),
        }),
        new T.MeshBasicMaterial({
          color: 0x30283e,
          map: finishMap(scene, "metal"),
        }),
      ]),
    );
    function face(w, h, y, z, map, tilt = 0, side = 0, brightness = 0.86) {
      const mesh = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({
          map,
          color: new T.Color().setScalar(brightness),
        }),
      );
      mesh.position.set(side * 0.39, y, z);
      mesh.rotation.set(tilt, (side * Math.PI) / 2, 0);
      g.add(mesh);
      return mesh.material;
    }
    function tile(h = 1) {
      const texture = atlas.clone();
      texture.repeat.set(0.49, h * 0.196);
      texture.offset.set(
        0.005 + (game % 2) * 0.5,
        0.998 - Math.floor(game / 2) * 0.2 - h * 0.196,
      );
      texture.needsUpdate = true;
      return texture;
    }
    const poster = tile();
    face(0.65, 0.62, 0.49, 0.334, poster, 0, 0, 0.52);
    for (const sign of [-1, 1])
      face(0.59, 0.61, 0.51, -0.025, poster, 0, sign, 0.48);
    // Titles end at different heights on the ten painted posters.
    const titleHeight = [
      0.6, 0.54, 0.77, 0.8, 0.62, 0.6, 0.52, 0.54, 0.56, 0.92,
    ];
    face(0.72, 0.23, 1.9, 0.374, tile(titleHeight[game]));
    const screen = new T.CanvasTexture(reel(game));
    screen.magFilter = screen.minFilter = T.NearestFilter;
    screen.generateMipmaps = false;
    screen.repeat.x = 0.125;
    const tick = coinGame(
      unit,
      face(0.65, 0.49, 1.4, 0.19, screen, -Math.atan(0.07 / 0.58)),
    );
    screens.push({ game, screen, tick });
    const c = canvas(320, 110);
    c.fillStyle = "#211931";
    c.fillRect(0, 0, 320, 110);
    c.fillStyle = colors[game];
    for (const y of [3, 103]) c.fillRect(0, y, 320, 4);
    for (const [x, y, r] of [
      [71, 50, 29],
      [181, 42, 15],
      [223, 39, 15],
      [265, 36, 15],
      [189, 81, 15],
      [231, 78, 15],
      [273, 75, 15],
    ]) {
      for (const [offset, size, col] of [
        [4, r + 4, "#080516"],
        [0, r, y > 60 ? "#dddfea" : colors[game]],
        [-6, r * 0.32, "#fff"],
      ]) {
        c.fillStyle = col;
        c.beginPath();
        c.arc(x + offset, y + offset, size, 0, 7);
        c.fill();
      }
    }
    face(
      0.74,
      0.28,
      1.095,
      0.34,
      new T.CanvasTexture(c.canvas),
      -Math.atan(0.28 / 0.06),
    );
  }
  return (t) => {
    for (const { game, screen, tick } of screens) {
      tick();
      screen.offset.x = (Math.floor(t * (6 + (game % 4)) + game) % 8) / 8;
    }
  };
}
