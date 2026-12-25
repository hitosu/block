import * as T from "three";
import { canvas } from "./art.js";
import { loadSprites } from "./cast.js";
import dryerKeys from "./assets/dryerKeys.png";
import styles from "./assets/styles.png";
import flash from "./assets/flashInk.png";
import { finishMap } from "./finishes.js";
import { soundEvent } from "./sound.js";

const blue = "#72f6ff",
  pink = "#ff82b2",
  gold = "#ffd183",
  mint = "#74ffb5";
const clock = () => performance.now() / 1000;
function print(c, str, x, y, size, color, width = c.canvas.width - 6) {
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = color;
  c.font = "bold " + size + "px monospace";
  c.fillText(str, x, y, width);
}
function display(scene, p, n, width, height, res = 256, alpha = false) {
  const c = canvas(res, Math.round((res * height) / width)),
    map = new T.CanvasTexture(c.canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  const m = new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.MeshBasicMaterial({ map, transparent: alpha, depthWrite: !alpha }),
  );
  m.position.copy(p);
  m.rotation.y = Math.atan2(n.x, n.z);
  scene.add(m);
  return { c, m, refresh: () => (map.needsUpdate = true) };
}
function casing(scene, p, n, w, h, depth, type = "metal") {
  const body = new T.Mesh(
    new T.BoxGeometry(w, h, depth),
    new T.MeshBasicMaterial({ map: finishMap(scene, type), color: 0x776985 }),
  );
  body.position.copy(p);
  body.rotation.y = Math.atan2(n.x, n.z);
  scene.add(body);
  return body;
}

// A second illuminated frame stays visible when the client fills the mirror.
export function studio({ s, scene, at, target, updates }) {
  const barber = s.kind === "barber",
    n = s.normal,
    art = loadSprites(barber ? styles : flash);
  const center = s.host.clone().lerp(s.chair, 0.5);

  const gap = (center.x - s.mirror.x) * n.z - (center.z - s.mirror.z) * n.x;
  const p = at(
    s.mirror,
    gap + Math.sign(gap) * (barber ? 1.04 : 1.32),
    1.54,
    0.116,
  );
  casing(scene, at(p, 0, p.y, -0.058), n, 0.99, 1.37, 0.105, "paint");
  const { c, refresh } = display(scene, p, n, 0.94, 1.32, 512);
  let motif = s.variant === 4 ? 0 : barber ? 0 : 2,
    shade = 0,
    trim = 0,
    changed = clock(),
    last = -1;
  // Tint the selected cell once, separately from the animated frame and its glow.
  const portrait = canvas(428);
  let previousCell;
  const labels = barber ? ["CUT", "TINT", "FINISH"] : ["FLASH", "INK", "FRAME"];
  const adjust = (i) => {
    s.react?.(barber ? "cut" : "ink");
    if (i === 0) motif = (motif + 1) % 4;
    if (i === 1) shade = (shade + 1) % 4;
    if (i === 2) trim = (trim + 1) % 4;
    changed = clock();
    last = -1;
  };
  const actions = barber
    ? ["Try a haircut", "Change hologram tint", "Fit accessories"]
    : ["Select tattoo", "Change ink", "Layer a border"];
  target(at(p, 0, p.y + 0.09, 0), 0.46, actions[0], () => adjust(0));
  labels.forEach((l, i) =>
    target(at(p, (i - 1) * 0.29, p.y - 0.49, 0), 0.153, actions[i], () =>
      adjust(i),
    ),
  );
  updates.push(() => {
    if (!art.image) return;
    const frame = Math.min(14, Math.floor((clock() - changed) * 20));
    if (frame === last) return;
    last = frame;
    const color = [blue, pink, gold, mint][shade];
    c.fillStyle = "#0c1222";
    c.fillRect(0, 0, 512, 720);
    c.strokeStyle = color;
    c.lineWidth = 3;
    c.strokeRect(9, 9, 494, 700);
    print(
      c,
      barber ? "HAIR  /  PROJECTION" : "INK  /  PREVIEW",
      256,
      45,
      24,
      color,
    );
    c.save();
    c.translate(256, 298);
    c.strokeStyle = color + "60";
    c.lineWidth = 2;
    for (let i = 0; i < 60; i++) {
      c.rotate(Math.PI / 30);
      c.beginPath();
      c.moveTo(0, 218);
      c.lineTo(0, i % 5 ? 223 : 232);
      c.stroke();
    }
    if (!barber && trim) {
      c.save();
      c.shadowColor = color;
      c.shadowBlur = 8;
      c.strokeStyle = color;
      for (let j = 0; j < 12; j++) {
        c.rotate(Math.PI / 6);
        c.beginPath();
        if (trim === 1) c.ellipse(0, -158, 42, 68, 0, 0, 7);
        if (trim === 2) {
          c.moveTo(-36, -172);
          c.lineTo(0, -224);
          c.lineTo(36, -172);
        }
        if (trim === 3) c.arc(0, -180, 42, 0, 7);
        c.stroke();
      }
      c.restore();
    }
    const size = !barber && trim ? 312 : 428;
    const cell = motif + 4 * trim + 16 * shade;
    if (previousCell !== cell) {
      const cols = barber ? 4 : 2;
      const w = art.image.width / cols,
        h = art.image.height / cols;
      const row = barber ? trim : Math.floor(motif / 2);
      portrait.fillStyle = "black";
      portrait.fillRect(0, 0, 428, 428);
      portrait.drawImage(
        art.image,
        w * (motif % cols),
        row * h,
        w,
        h,
        0,
        0,
        428,
        428,
      );
      portrait.globalCompositeOperation = "multiply";
      portrait.fillStyle = color;
      portrait.fillRect(0, 0, 428, 428);
      portrait.globalCompositeOperation = "source-over";
      previousCell = cell;
    }
    c.globalCompositeOperation = "screen";
    const fraction = frame / 14;
    if (frame > 0)
      c.drawImage(
        portrait.canvas,
        0,
        0,
        428,
        428 * fraction,
        -size / 2,
        -size / 2,
        size,
        size * fraction,
      );
    c.restore();
    if (frame < 14) {
      c.fillStyle = color;
      c.fillRect(38, 83 + frame * 30, 436, 3);
    }
    for (let j = 0; j < 113; j++) {
      c.fillStyle = "#04061536";
      c.fillRect(18, 68 + j * 4, 476, 1);
    }
    labels.forEach((l, i) => {
      const x = 256 + (i - 1) * 158;
      c.fillStyle = "#263149";
      c.fillRect(x - 73, 557, 146, 122);
      print(c, l, x, 598, 26, color, 139);
      print(c, "0" + ([motif, shade, trim][i] + 1), x, 643, 22, "white");
    });
    refresh();
  });
}

export function sorting({ scene, s, at, target, updates }, gates) {
  const codes = [...new Set(gates.map((g) => g.code))];
  if (codes.length < 2) return;
  const n = s.normal,
    base = s.parcels[0].point.clone(),
    y = base.y;
  // The left end of the counter stays clear of customer handoffs.
  const p = at(base, 0.15, y + 0.03, 0);
  casing(scene, p, n, 1.04, 0.064, 0.44);
  const belt = display(scene, at(p, 0, y + 0.065, 0), n, 1, 0.421);
  belt.m.rotateX(-Math.PI / 2);
  const { c, refresh } = belt;
  const parcel = s.parcels[0].point;
  const tag = display(scene, at(p, 0, y + 0.22, 0.176), n, 0.39, 0.13);
  let swapped = false,
    score = 0,
    answer = 0,
    start = 0,
    wrong = -1,
    last = -1,
    route = [],
    flying = false;
  const pads = [0, 1].map((i) => {
    const q = at(p, (i - 0.5) * 0.51, y - 0.098, 0.318);
    casing(scene, at(q, 0, q.y, -0.037), n, 0.493, 0.216, 0.069);
    const button = display(scene, q, n, 0.464, 0.185);
    function tally() {
      const a = button.c;
      a.fillStyle = "#111931";
      a.fillRect(0, 64, 256, 40);
      print(a, "STREAK  " + score, 128, 81, 21, "white");
      button.refresh();
    }
    const key = target(q, 0.235, "", () => {
      if (flying) return;
      if (answer !== i) {
        wrong = clock() + 0.7;
        s.react?.("wrong");
        score = 0;
        pads.forEach((pad) => pad.tally());
        return;
      }
      start = clock();
      swapped = false;
      flying = true;
      score++;
      s.react?.("route");
      soundEvent(p, "sorter");
    });
    return { button, key, tally };
  });
  function load() {
    const j = Math.floor(Math.random() * codes.length);
    route = [
      codes[j],
      codes[
        (j + 1 + Math.floor(Math.random() * (codes.length - 1))) % codes.length
      ],
    ];
    answer = Math.floor(Math.random() * 2);
    pads.forEach(({ button, key, tally }, i) => {
      key.label = "Route to " + route[i];
      const a = button.c;
      a.fillStyle = "#111931";
      a.fillRect(0, 0, 256, 104);
      print(a, route[i], 128, 40, 43, i ? gold : blue);
      tally();
    });
    tag.c.fillStyle = "#fce4b9";
    tag.c.fillRect(0, 0, 256, 88);
    print(tag.c, "TO   " + route[answer], 128, 34, 36, "#25182a");
    for (let j = 0; j < 60; j++)
      tag.c.fillRect(19 + j * 3.6, 59, (j % 3) + 1, 18);
    tag.refresh();
  }
  load();
  updates.push(() => {
    const t = clock(),
      frame = flying ? Math.floor((t - start) * 30) : 0;
    if (last === frame && wrong < 0) return;
    last = frame;
    let u = flying ? Math.min(1, (t - start) / 1.4) : 0;
    if (u >= 0.56 && !swapped) {
      swapped = true;
      load();
      s.parcels[0].style =
        (s.parcels[0].style + 1 + Math.floor(Math.random() * 11)) % 12;
    }
    if (u === 1) {
      flying = false;
      u = 0;
    }
    const sign = answer ? 1 : -1;
    const x =
      u < 0.56
        ? sign * 0.29 * Math.min(1, u * 2.25)
        : (-sign * 0.29 * (1 - u)) / 0.44;
    parcel.copy(at(p, x, y + 0.068, 0));
    tag.m.position.copy(at(parcel, 0, y + 0.22, 0.168));
    const scale =
      u < 0.42
        ? 1
        : u < 0.56
          ? 1 - (u - 0.42) / 0.14
          : Math.min(1, (u - 0.56) / 0.2);
    s.parcels[0].scale = scale;
    tag.m.scale.setScalar(scale);
    tag.m.visible = scale > 0.6;
    c.fillStyle = "#15202c";
    c.fillRect(0, 0, 256, 110);
    for (let i = -1; i < 14; i++) {
      const j = i * 20 + sign * ((frame * 3) % 20);
      const g = c.createLinearGradient(j, 0, j + 19, 0);
      g.addColorStop(0, "#373d50");
      g.addColorStop(0.48, "#9196ab");
      g.addColorStop(1, "#303141");
      c.fillStyle = g;
      c.fillRect(j, 2, 18, 103);
    }
    belt.refresh();
    pads.forEach(({ button }, i) =>
      button.m.material.color.setHex(
        wrong > t ? 0xff4646 : flying && answer === i ? 0x66ffaa : 0xffffff,
      ),
    );
    if (wrong < t) wrong = -1;
  });
}

export function wash({ s, scene, at, target, updates }) {
  const n = s.normal,
    soap = s.ware === 4;
  const base = s.washers;
  let overflow = -20,
    win = -20;
  const puddle = soap
    ? display(scene, at(base, 0, 0.129, 2.5), n, 2.8, 1.42, 384, true)
    : null;
  if (puddle) {
    puddle.m.rotateX(-Math.PI / 2);
    const c = puddle.c;
    for (let i = 0; i < 170; i++) {
      const a = i * 2.4,
        r = Math.sqrt(i / 170);
      const x = 192 + 155 * r * Math.cos(a),
        y = 97 + 75 * r * Math.sin(a),
        size = 8 + (i % 9) * 1.43;
      const g = c.createRadialGradient(x - 3, y - 3, 1, x, y, size);
      g.addColorStop(0, "#fffaffbb");
      g.addColorStop(0.45, "#79dff699");
      g.addColorStop(0.92, "#e3ffffda");
      g.addColorStop(1, "#b5d7ff00");
      c.fillStyle = g;
      c.fillRect(x - size, y - size, size * 2, size * 2);
    }
    puddle.refresh();
    updates.push(() => {
      const age = clock() - overflow;
      puddle.m.visible = age < 8;
      if (age >= 8) return;
      puddle.m.scale.setScalar(Math.min(1, age * 0.65));
      puddle.m.material.opacity = Math.min(1, (8 - age) * 0.4);
    });
  }
  const buttons = !soap && loadSprites(dryerKeys);
  const icons = ["TEE", "SOCK", "CAP"];
  const value = (d, i) => Math.floor(d.clock.value * (0.84 + 0.08 * i) + i) % 3;
  const row = s.dials.map((d, i) => {
    const p = at(s.dropPoint, (i - 1) * 0.86, 0.73, 0.204);
    casing(scene, at(p, 0, p.y, -0.046), n, 0.86, 0.3, 0.084, "paint");
    const sign = display(scene, p, n, 0.813, 0.259);
    let last = "";
    const activate = () => {
      const now = clock();
      if (soap) {
        if (now - overflow < 8) return;
        d.effect.value = performance.now();
        soundEvent(p, "suds");
        if (s.dials.every((q) => performance.now() - q.effect.value < 6600)) {
          overflow = now;
          s.react?.("foam");
        }
      } else {
        if (now - win < 3) return;
        d.frozen = !d.frozen;
        if (
          s.dials.every((q) => q.frozen) &&
          new Set(s.dials.map(value)).size === 1
        ) {
          s.react?.("match");
          win = now;
          soundEvent(p, "select");
        } else if (s.dials.every((q) => q.frozen)) s.react?.("mixed");
      }
    };
    const key = target(d.point, 0.35, "", activate);
    const second = target(p, 0.35, "", activate);
    const bubbles = [];
    if (soap) {
      const map = canvas(64),
        g = map.createRadialGradient(23, 20, 2, 32, 32, 31);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.22, "#9edbff40");
      g.addColorStop(0.8, "#ffc4ea66");
      g.addColorStop(0.93, "#9effffdd");
      g.addColorStop(1, "#ffffff00");
      map.fillStyle = g;
      map.fillRect(0, 0, 64, 64);
      const mat = new T.SpriteMaterial({
        map: new T.CanvasTexture(map.canvas),
        transparent: true,
        depthWrite: false,
      });
      for (let k = 0; k < 12; k++) {
        const m = new T.Sprite(mat);
        scene.add(m);
        bubbles.push(m);
      }
    }
    return () => {
      const now = clock(),
        age = now - overflow,
        j = value(d, i),
        success = now - win < 3;
      const left = Math.max(
        0,
        6.6 - (performance.now() - d.effect.value) / 1000,
      );
      if (soap) {
        key.label = age < 8 ? "Foam overflow!" : "Add bubbles";
        bubbles.forEach((m, k) => {
          m.visible = left > 0 || age < 8;
          if (!m.visible) return;
          const t = (now * 0.46 + k * 0.627) % 1;
          m.position.copy(
            at(
              d.point,
              0.32 * Math.sin(k * 71 + now * 2),
              0.89 + t * 1.41,
              0.19 + t * 0.42,
            ),
          );
          m.scale.setScalar((0.08 + 0.035 * (k % 4)) * Math.sin(Math.PI * t));
        });
      } else
        key.label = success
          ? "Matched!"
          : d.frozen
            ? "Resume dryer"
            : "Catch " + icons[j].toLowerCase();
      second.label = key.label;
      const id = soap
        ? age < 8
          ? "overflow"
          : Math.ceil(left * 4)
        : j + "/" + success + "/" + d.frozen;
      if (id === last || (!soap && !buttons.image)) return;
      last = id;
      const c = sign.c;
      c.fillStyle = "#12172a";
      c.fillRect(0, 0, 256, 83);
      if (soap) {
        print(
          c,
          age < 8 ? "OVERFLOW!" : left ? "FOAM" : "FILL ALL THREE",
          128,
          29,
          26,
          age < 8 ? pink : blue,
        );
        for (let k = 0; k < 12; k++) {
          c.fillStyle = age < 8 ? pink : k < left * 1.8 ? mint : "#293951";
          c.fillRect(14 + 19 * k, 54, 15, 13);
        }
      } else {
        const size = d.frozen && !success ? 74 : 82;
        const cell = buttons.image.width / 3;
        c.drawImage(
          buttons.image,
          j * cell,
          0,
          cell,
          buttons.image.height,
          43 - size / 2,
          41 - size / 2,
          size,
          size,
        );
        print(
          c,
          success ? "JACKPOT" : icons[j],
          161,
          29,
          30,
          success ? mint : "white",
          156,
        );
        print(
          c,
          success ? "MATCHED" : d.frozen ? "HELD" : "MATCH 3",
          161,
          59,
          19,
          d.frozen ? mint : blue,
        );
      }
      sign.refresh();
    };
  });
  updates.push(() => {
    if (clock() - win >= 3 && win > 0) {
      s.dials.forEach((d) => (d.frozen = false));
      win = -20;
    }
    row.forEach((draw) => draw());
  });
}
