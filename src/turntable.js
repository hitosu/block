import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { canvas } from "./art.js";
import { finishMap } from "./finishes.js";

function texture(c) {
  const map = new T.CanvasTexture(c.canvas);
  map.anisotropy = 4;
  return map;
}

// Dimensions below are millimetres in the deck's local frame.
function faceplate() {
  const c = canvas(2080, 1120);
  c.scale(2, 2);
  const g = c.createLinearGradient(0, 0, 320, 560);
  ["#545e71", "#202a3a", "#354254", "#141928"].forEach((v, i) =>
    g.addColorStop(i / 3, v),
  );
  c.fillStyle = g;
  c.fillRect(0, 0, 1040, 560);
  for (let i = 0; i < 1120; i++) {
    c.fillStyle =
      "rgba(178,209,241," + (0.024 + 0.02 * Math.sin(i * 135.23)) + ")";
    c.fillRect(0, i / 2, 1040, 0.5);
  }
  function text(str, x, y, size = 11, color = "#c8d6de") {
    c.fillStyle = color;
    c.font = "bold " + size + "px monospace";
    c.fillText(str, x, y);
  }
  for (const x of [17, 1023])
    for (const y of [17, 543]) {
      c.fillStyle = "#111722";
      c.beginPath();
      c.arc(x, y, 7, 0, 7);
      c.fill();
      c.fillStyle = "#8898ac";
      c.fillRect(x - 4, y - 1, 8, 2);
    }
  c.fillStyle = "#121824";
  c.fillRect(773, 0, 244, 560);
  c.fillStyle = "#374559";
  c.fillRect(776, 0, 238, 560);
  c.fillStyle = "#0d1321";
  c.fillRect(787, 19, 216, 264);
  text("OCEAN", 35, 47, 24, "#affff6");
  text("DIRECT DRIVE", 36, 63);
  text("DD—33", 35, 79, 13);
  text("STROBE", 24, 214);
  text("33  ••", 24, 231);
  text("45  •", 24, 247);
  text("START", 39, 452);
  text("STOP", 42, 526);
  text("TONE ARM", 627, 36);
  text("OUTPUT  //  L + R", 802, 44, 13, "#94ffe7");
  text("LEVEL", 810, 411);
  text("CUE", 899, 411);
  text("GAIN", 966, 411);
  text("PITCH   ±8", 805, 312);
  for (let j = -8; j <= 8; j++) {
    c.fillStyle = j ? "#a5b4bf" : "#ff8669";
    c.fillRect(891 - (j % 2 ? 9 : 17), 345 + j * 5, j % 2 ? 9 : 17, 1);
  }
  c.fillStyle = "#0b111f";
  c.fillRect(898, 299, 9, 92);
  for (let j = 0; j < 4; j++) {
    c.fillStyle = "#101726";
    c.fillRect(788 + j * 55, 435, 51, 65);
  }
  text("01      02      03      04", 800, 519);
  text("QUARTZ LOCK    /    33⅓ RPM", 595, 532);
  return texture(c);
}

function lacquer() {
  const c = canvas(1024);
  c.translate(512, 512);
  c.fillStyle = "#0a0c18";
  c.fillRect(-512, -512, 1024, 1024);
  for (let i = 160; i < 505; i++) {
    c.strokeStyle = [208, 304, 410, 483].some((n) => Math.abs(i - n) < 3)
      ? "#080a12"
      : i % 3
        ? "#17192b"
        : "#363b50";
    c.beginPath();
    c.arc(0, 0, i, 0, 7);
    c.stroke();
  }
  // Sparse asymmetric marks move with the pressing.
  for (let i = 0; i < 58; i++) {
    const start = i * 2.39;
    c.strokeStyle = "#8f9ec344";
    c.beginPath();
    c.arc(0, 0, 185 + ((i * 47) % 301), start, start + 0.15);
    c.stroke();
  }
  return texture(c);
}

export function turntable(scene, r, yaw, atlas, extra) {
  const base = new T.Group();
  base.position.copy(r.point);
  base.position.y -= 0.01;
  base.rotation.y = yaw + Math.PI;
  base.scale.setScalar(0.001);
  scene.add(base);
  const metal = finishMap(scene, "metal");
  function part(parent, geometry, color, x, y, z, map = null) {
    const m = new T.Mesh(geometry, new T.MeshBasicMaterial({ color, map }));
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  function box(parent, w, h, d, color, x, y, z, map = metal) {
    return part(
      parent,
      new RoundedBoxGeometry(w, h, d, 2, Math.min(6, h * 0.35)),
      color,
      x,
      y,
      z,
      map,
    );
  }
  function drum(parent, radius, h, color, x, y, z, map = metal) {
    return part(
      parent,
      new T.CylinderGeometry(radius, radius, h, 64),
      color,
      x,
      y,
      z,
      map,
    );
  }
  function surface(parent, geo, map, x, y, z) {
    const m = part(parent, geo, 0xffffff, x, y, z, map);
    m.rotation.x = -Math.PI / 2;
    return m;
  }
  box(base, 1054, 56, 574, 0x202331, 0, 28, 0);
  box(base, 1050, 13, 570, 0x8997ac, 0, 57, 0);
  surface(base, new T.PlaneGeometry(1040, 560), faceplate(), 0, 64, 0);
  const start = drum(base, 29, 10, 0xff866a, -463, 70, 208, null);
  drum(base, 24, 13, 0x99a6b4, -463, 73, 208);
  for (const x of [306, 454]) {
    drum(base, 30, 9, 0x131822, x, 69, 64);
    drum(base, 24, 26, 0xcad9ed, x, 85, 64);
    box(base, 3, 2, 15, 0x182435, x, 99, 53);
  }
  box(base, 36, 13, 18, 0xdedeee, 382, 73, 65);
  for (let i = 0; i < 4; i++)
    box(
      base,
      44,
      10,
      56,
      [0x52bfb9, 0x5acbd6, 0xff9269, 0xf86184][i],
      293 + i * 55,
      70,
      187,
      null,
    );
  const meter = canvas(400, 432);
  const display = texture(meter);
  surface(base, new T.PlaneGeometry(200, 216), display, 375, 65, -115);
  drum(base, 252, 16, 0x111523, -185, 73, 0);
  drum(base, 248, 12, 0xb6c6dc, -185, 86, 0);
  const rotor = new T.Group();
  rotor.name = "Vinyl platter";
  rotor.position.set(-185, 93, 0);
  base.add(rotor);
  const rim = canvas(1024);
  rim.translate(512, 512);
  for (let i = 0; i < 144; i++) {
    rim.rotate(Math.PI / 72);
    rim.fillStyle = i % 12 ? "#333845" : "#ff8162";
    rim.fillRect(-5, 474, 10, 32);
  }
  surface(
    rotor,
    new T.RingGeometry(231, 248, 96),
    texture(rim),
    0,
    0,
    0,
  ).material.transparent = true;
  surface(rotor, new T.CircleGeometry(237, 96), lacquer(), 0, 1, 0);
  const label = surface(rotor, new T.CircleGeometry(80, 64), atlas, 0, 2, 0);
  const uv = label.geometry.attributes.uv,
    original = uv.clone();
  drum(base, 9, 18, 0xe2eaf8, -185, 104, 0);
  const shine = canvas(512);
  const glint = shine.createConicGradient(0.32, 256, 256);
  for (let i = 0; i <= 8; i++)
    glint.addColorStop(i / 8, i % 4 === 1 ? "#798fbb60" : "#19162900");
  shine.fillStyle = glint;
  shine.fillRect(0, 0, 512, 512);
  const reflection = surface(
    base,
    new T.RingGeometry(82, 236, 96),
    texture(shine),
    -185,
    96,
    0,
  );
  reflection.material.transparent = true;
  reflection.material.depthWrite = false;
  drum(base, 60, 22, 0x141822, 139, 76, -165);
  drum(base, 49, 38, 0x8999b1, 139, 102, -165);
  const arm = new T.Group();
  base.add(arm);
  arm.position.set(139, 134, -165);
  drum(arm, 29, 40, 0x2e354a, 0, 0, 0);
  drum(arm, 20, 8, 0xb2c1d2, 0, 22, 0);
  box(arm, 13, 13, 430, 0xe2edff, 0, 0, 140);
  box(arm, 45, 40, 51, 0x202738, 0, 0, -69);
  box(arm, 36, 22, 63, 0x394256, 0, -5, 355);
  box(arm, 28, 21, 38, 0xf66b48, 0, -26, 363);
  box(arm, 22, 4, 5, 0xfcfcdd, 0, 7, 370);
  let idleQueue,
    lastTrack,
    lastMeter = -Infinity;
  return (now, playing) => {
    const elapsed = Math.max(
      0,
      (Math.min(now, r.until) - (r.started ?? 0)) * 0.001,
    );
    rotor.rotation.y = (-elapsed * Math.PI * 10) / 9;
    const progress = Math.min(1, elapsed * 0.1);
    const lift = playing
      ? Math.min(1, elapsed * 3)
      : Math.max(0, 1 - (now - r.until) * 0.003);
    arm.rotation.y = -(0.02 + (0.48 + 0.34 * progress) * lift);
    arm.rotation.x = -0.065 * (1 - lift);
    start.material.color.setHex(playing ? 0x75ffe6 : 0xff7560);
    if (lastTrack !== r.track) {
      lastTrack = r.track;
      const id = r.track < 0 ? r.sleeves[0].design : r.track;
      const cols = id < 8 ? 3 : 4,
        rows = id < 8 ? 3 : 2,
        k = id % 8;
      label.material.map = id < 8 ? atlas : extra;
      for (let i = 0; i < uv.count; i++)
        uv.setXY(
          i,
          ((k % cols) + 0.015 + 0.97 * original.getX(i)) / cols,
          1 -
            (Math.floor(k / cols) + 0.015 + 0.97 * (1 - original.getY(i))) /
              rows,
        );
      uv.needsUpdate = true;
    }
    const queue = playing ? null : (r.queue ?? []).join(",");
    if (!playing && queue === idleQueue) return;
    if (playing && now - lastMeter < 65 && idleQueue === null) return;
    idleQueue = queue;
    lastMeter = now;
    meter.fillStyle = "#090f1c";
    meter.fillRect(0, 0, 400, 432);
    meter.font = "bold 34px monospace";
    meter.fillStyle = "#9ffff4";
    meter.fillText(
      playing
        ? "PLAY   " +
            (10 - Math.floor(elapsed)).toString().padStart(2, "0") +
            " s"
        : "STANDBY",
      14,
      46,
    );
    for (let i = 0; i < 12; i++) {
      const height = playing
        ? 8 +
          4 * Math.sin(i * 1.7 + elapsed * 8) +
          3 * Math.cos(i * 0.4 - elapsed * 13)
        : 0;
      for (let j = 0; j < 15; j++) {
        meter.fillStyle =
          j >= height
            ? "#172433"
            : j > 11
              ? "#ff6959"
              : j > 8
                ? "#ffc974"
                : "#54f8cd";
        meter.fillRect(12 + i * 32, 326 - j * 17, 26, 13);
      }
    }
    for (let i = 0; i < 5; i++) {
      const id = r.queue?.[i];
      meter.fillStyle =
        id === undefined ? "#253143" : "hsl(" + id * 71 + " 85% 65%)";
      meter.fillRect(12 + i * 77, 370, 66, 36);
    }
    display.needsUpdate = true;
  };
}
