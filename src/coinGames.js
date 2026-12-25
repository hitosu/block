import * as T from "three";
import { canvas } from "./art.js";

const verbs = [
  "Switch lane",
  "Fire",
  "Dive",
  "Hit the beat",
  "Jump",
  "Drop crystal",
  "Counter",
  "Putt",
  "Drop mail",
  "Ignite",
];
const cyan = "#65fff6",
  pink = "#ff467b",
  gold = "#ffdf70",
  ink = "#11132e",
  white = "#fffbee";
const rand = (n) => Math.floor(Math.random() * n);
export function coinGame(unit, material) {
  const id = unit.game,
    idle = material.map;
  const c = canvas(128, 96),
    live = new T.CanvasTexture(c.canvas);
  live.magFilter = live.minFilter = T.NearestFilter;
  live.generateMipmaps = false;
  material.addEventListener?.("dispose", () => {
    idle.dispose();
    live.dispose();
  });
  const sky = c.createLinearGradient(0, 12, 0, 80);
  sky.addColorStop(0, ink);
  sky.addColorStop(
    1,
    [
      "#ae3775",
      "#513270",
      "#046a79",
      "#6e2d78",
      "#963958",
      "#155562",
      "#672b57",
      "#3e3579",
      "#359db6",
      "#712460",
    ][id],
  );
  let g,
    last,
    best = 0;
  const box = (x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  };
  function dot(x, y, r, col) {
    for (let k = -r; k <= r; k++) {
      const w = Math.floor(Math.sqrt(r * r - k * k));
      box(x - w, y + k, w * 2 + 1, 1, col);
    }
  }
  function label(str, x, y, color = white) {
    c.fillStyle = color;
    c.font = "bold 10px monospace";
    c.textAlign = "center";
    c.fillText(str, x, y, 124);
  }
  function next() {
    g.start = g.now;
    g.aim = rand(2);
    g.target = 32 + rand(65);
    g.shot = null;
    g.hit = false;
    g.offset = rand(100);
  }
  function resolve(win) {
    g.score += Number(win);
    g.round++;
    g.result = win;
    g.until = g.now + 0.56;
    best = Math.max(best, g.score);
  }
  function paint(press) {
    const t = g.now - g.start,
      step = t / ((id === 6 ? 3 : 2.55) - g.round * 0.14);
    const y = 45 + 24 * Math.sin(g.offset + t * 3.1);
    const age = g.shot == null ? 0 : t - g.shot;
    box(0, 0, 128, 96, sky);
    for (let i = 0; i < 33; i++)
      box(
        (i * 71 + 128 - (Math.floor(g.now * 17) % 128)) % 128,
        15 + ((i * i * 13) % 61),
        1,
        1,
        "#5b6198",
      );
    if ([0, 4, 6, 8, 9].includes(id)) {
      if (id === 4) dot(96, 34, 14, "#f68c76");
      for (let i = 0; i < 15; i++) {
        const x = i * 10 - Math.floor(step * 10),
          h = (i * 17) % 23;
        box(x, 76 - h, 9, h + 4, "#241c41");
        for (let j = 0; j < h - 6; j += 6)
          box(x + 2, 79 - h + j, 3, 2, j % 4 ? gold : pink);
      }
    }
    if (id === 0) {
      if (press) g.lane = 1 - g.lane;
      box(28, 14, 72, 63, "#2b2354");
      for (let i = 0; i < 6; i++)
        box(63, 14 + ((i * 12 + step * 60) % 65), 2, 6, white);
      for (const [lane, h, col] of [
        [g.lane, 65, cyan],
        [g.aim, 18 + step * 47, pink],
      ]) {
        const u = 36 + lane * 36;
        box(u, h - 7, 19, 14, col);
        box(u + 3, h - 4, 13, 5, ink);
        box(u - 2, h + 5, 23, 3, col);
      }
      if (step >= 1) resolve(g.lane !== g.aim);
    } else if (id === 1) {
      const h = 22 + g.target * 0.46;
      for (let j = -7; j <= 7; j++)
        box(8, y + j, 19 - Math.abs(j) * 2, 1, cyan);
      box(29, y, 83, 1, "#376580");
      dot(106, h, 9, pink);
      dot(104, h - 2, 4, gold);
      if (press) {
        box(23, y - 1, 89, 3, white);
        resolve(Math.abs(y - h) < 10);
      }
    } else if (id === 2) {
      if (press) g.lane = 1 - g.lane;
      const h = 29 + g.lane * 35;
      dot(24, h, 8, gold);
      dot(28, h - 2, 2, ink);
      box(10, h - 4, 6, 9, pink);
      for (let i = 0; i < 4; i++)
        dot(124 - step * 100 + i * 8, 29 + 35 * g.aim, 3, cyan);
      box(119 - step * 100, 25 + 35 * (1 - g.aim), 11, 11, pink);
      if (step >= 1) resolve(g.lane === g.aim);
    } else if (id === 3) {
      box(12, 56, 104, 14, "#246373");
      box(12, 62, 104, 2, cyan);
      const u = 35 + g.aim * 53,
        h = 17 + step * 61;
      dot(u, h, 6, pink);
      box(u + 4, h - 14, 2, 14, pink);
      box(u + 5, h - 14, 7, 4, pink);
      if (press) resolve(Math.abs(h - 63) < 8);
    } else if (id === 4) {
      if (press && (g.shot == null || age > 1.32)) g.shot = t;
      const h =
        65 -
        (g.shot != null
          ? 32 * Math.sin(Math.PI * Math.min(1, (t - g.shot) / 1.32))
          : 0);
      box(0, 68, 128, 10, "#555283");
      box(25, h - 11, 19, 11, gold);
      box(36, h - 16, 11, 11, gold);
      box(37, h - 19, 3, 4, gold);
      box(44, h - 19, 3, 4, gold);
      box(43, h - 13, 2, 2, ink);
      box(13, h - 8, 13, 3, gold);
      const u = 124 - 115 * step;
      box(u, 54, 11, 14, pink);
      if (u < 46 && u > 14 && h >= 54) resolve(false);
      else if (step >= 1) resolve(true);
    } else if (id === 5 || id === 8) {
      const mail = id === 8,
        wind = g.aim ? 1 : -1;
      const plane = mail
        ? 64 + 51 * Math.sin(t * 2.6 - 1.57)
        : 64 + 51 * Math.sin(t * 2.8 + g.offset);
      const u =
        g.shot != null
          ? g.lock + (mail ? wind * Math.min(1, age / 0.38) * 15 : 0)
          : plane;
      const h = 26 + age * 100;
      box(g.target - 13, 66, 26, 8, cyan);
      box(g.target - 10, 66, 20, 4, ink);
      if (mail) {
        label(wind > 0 ? "WIND >>" : "<< WIND", 64, 49, cyan);
        box(plane - 15, 20, 30, 4, white);
        box(plane - 5, 15, 7, 15, pink);
        box(u - 6, h, 12, 7, gold);
        box(u - 2, h + 2, 4, 3, pink);
      } else
        for (let i = -7; i <= 7; i++)
          box(
            u - 7 + Math.abs(i),
            h + i,
            15 - 2 * Math.abs(i),
            1,
            i < 0 ? white : pink,
          );
      if (press && g.shot == null) {
        g.shot = t;
        g.lock = u;
      }
      if (h >= 64) resolve(Math.abs(u - g.target) < 12);
    } else if (id === 6) {
      const go = t > 1 + g.target * 0.009;
      for (const sign of [-1, 1]) {
        const u = 64 + sign * (go ? 19 : 34),
          col = sign > 0 ? pink : cyan;
        box(u - 10, 39, 20, 26, col);
        box(u - 6, 28, 12, 10, white);
        box(u - 5, 31, 10, 3, col);
        box(u - (sign === 1 ? 19 : 1), 42, 20, 8, col);
      }
      label(go ? "NOW!" : "WAIT", 64, 24, go ? gold : white);
      if (press) resolve(go);
      else if (t > 1.43 + g.target * 0.009) resolve(false);
    } else if (id === 7) {
      const power = g.shot == null ? 55 + 45 * Math.sin(3 * t - 1.57) : g.lock,
        target = 63 + g.target * 0.52;
      box(0, 70, 128, 7, "#5b6692");
      box(target - 6, 69, 13, 4, ink);
      box(target, 43, 2, 26, white);
      box(target, 43, 11, 6, pink);
      box(13, 23, power, 4, gold);
      box(target - 8, 21, 16, 2, cyan);
      if (press && g.shot == null) {
        g.shot = t;
        g.lock = power;
      }
      const f = Math.min(1, age * 1.9);
      dot(13 + (g.lock || 0) * f, 65 - 31 * Math.sin(Math.PI * f), 4, white);
      if (f === 1) resolve(Math.abs(13 + g.lock - target) < 9);
    } else {
      const h = 76 - step * 61;
      dot(64, g.target * 0.4 + 12, 11, "#55385e");
      dot(64, g.target * 0.4 + 12, 8, ink);
      box(63, h, 2, 14, pink);
      dot(64, h, 3, gold);
      if (press) {
        for (let j = 0; j < 18; j++)
          dot(
            64 + 19 * Math.sin(j * 2.8),
            h + 19 * Math.cos(j * 2.8),
            2,
            j % 2 ? pink : gold,
          );
        resolve(Math.abs(h - g.target * 0.4 - 12) < 10);
      }
    }
    if (!g.until && step >= 1 && !(g.shot != null && [5, 7, 8].includes(id)))
      resolve(false);
    box(0, 0, 128, 13, ink);
    label(
      Math.min(5, g.round + Number(!g.until)) + "/5    PTS " + g.score,
      64,
      10,
    );
    box(0, 80, 128, 16, ink);
    label(
      g.until ? (g.result ? "HIT!" : "MISS") : verbs[id].toUpperCase(),
      64,
      91,
      g.until && !g.result ? pink : cyan,
    );
    live.needsUpdate = true;
  }
  unit.press = () => {
    const now = performance.now() / 1000;
    if (!g || g.done) {
      g = { now, round: 0, score: 0, lane: 0 };
      next();
      material.map = live;
      unit.hint = verbs[id];
      paint(false);
      return true;
    }
    if (!g.until) {
      g.now = now;
      paint(true);
    }
    return false;
  };
  return () => {
    if (!g) return;
    g.now = performance.now() / 1000;
    if (g.done) {
      if (g.now - g.done > 4) {
        material.map = idle;
        g = null;
        unit.hint = null;
      }
      return;
    }
    if (g.now - last < 1 / 40) return;
    last = g.now;
    if (g.until) {
      if (g.now < g.until) return;
      if (g.round === 5) {
        g.done = g.now;
        unit.hint = "Play again";
        box(0, 0, 128, 96, ink);
        label(
          [
            "TRY AGAIN",
            "WARMING UP",
            "KEEP GOING",
            "NICE RUN",
            "SO CLOSE!",
            "FLAWLESS!",
          ][g.score],
          64,
          84,
          pink,
        );
        label(unit.title, 64, 32, cyan);
        label("SCORE " + g.score + " / 5", 64, 49, gold);
        label("BEST " + best, 64, 65);
        live.needsUpdate = true;
        return;
      }
      g.until = 0;
      next();
    }
    paint(false);
  };
}
