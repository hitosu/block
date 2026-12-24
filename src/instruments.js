import { soundEvent } from "./sound.js";
// Inputs are local to each instrument. Nothing pauses the street simulation.
const manuals = {
  optics: ["Borrow telephoto lens"],
  watch: ["Wind the clock"],
  junk: ["Wake the fox"],
  keys: ["Try patch A", "Try patch B", "Try patch C"],
  camera: ["Set 3 s shutter"],
  dance: ["Launch the light show"],
  books: ["Follow the courier", "Open the envelope"],
  bike: ["Spin the wheel"],
  radio: ["Tune down", "Listen", "Tune up"],
  pharmacy: ["Check pulse"],
  salvage: ["Start charging", "Disconnect"],
  chips: ["Read next sector"],
  repair: ["Bridge left", "Bridge centre", "Bridge right"],
};
const variants = [
  ["Align moon", "Align planet"],
  manuals.camera,
  ["Read next panel"],
  ["Arm oscillator", "Mix signals", "Clear scope"],
];
export const controls = (s) => variants[s.variant] ?? manuals[s.kind];
export function operate(s, index, player) {
  const d = s.demo,
    now = performance.now();
  if (d.capture || (!player && now - (d.lastPlayer ?? -Infinity) < 14000))
    return false;
  if (player) d.lastPlayer = now;
  d.pick = index;
  const kind = s.kind;
  if (kind === "camera") {
    d.capture = { at: now + 3000, player, tick: 0 };
  } else if (kind === "radio") {
    d.frequency = ((d.frequency ?? 2) + index - 1 + 5) % 5;
  } else if (kind === "books") {
    d.page =
      s.variant === 2
        ? ((d.page ?? -1) + 1) % 4
        : d.page == null || d.page > 2
          ? index + 1
          : 3 + (d.page - 1) * 2 + index;
  } else if (kind === "salvage") {
    if (!index) {
      d.charge = undefined;
      d.connected = now;
    } else if (d.connected != null) {
      d.charge = (now - d.connected) / 28;
      d.connected = null;
    }
  } else if (kind === "repair") {
    if (d.bits === 7) d.bits = [1, 2, 4][Math.floor(Math.random() * 3)];
    else d.bits ^= [3, 7, 6][index];
  } else if (kind === "watch" && s.variant === 0) {
    d.orbit ??= [0, 2];
    d.orbit[index] = (d.orbit[index] + 1) % 6;
  } else if (s.variant === 3) {
    d.mix = index === 2 ? 0 : index === 0 ? 1 : Math.min(4, (d.mix ?? 1) + 1);
  } else if (kind === "chips") {
    if (!player && d.reading) return false;
    d.memory = (d.memory + 1 + Math.floor(Math.random() * 0xffffffff)) >>> 0;
    d.reading = player;
  } else if (kind === "optics" && player) d.zoom = true;
  return true;
}
export function cameras(shops, camera) {
  const studios = shops.filter((s) => s.kind === "camera" && s.demo);
  const optics = shops.find((s) => s.kind === "optics")?.demo;
  return {
    before() {
      const zoom = optics?.zoom ? 1.85 : 1;
      if (camera.zoom !== zoom) {
        camera.zoom = zoom;
        camera.updateProjectionMatrix();
      }
    },
    after(source) {
      for (const s of studios) {
        const d = s.demo,
          q = d.capture;
        if (!q) continue;
        const origin = q.player ? camera.position : d.point;
        const remaining = Math.ceil((q.at - performance.now()) / 1000);
        if (remaining > 0) {
          if (q.tick !== remaining) soundEvent(origin, "cameraTick");
          q.tick = remaining;
          continue;
        }
        const size = Math.min(source.height, source.width);
        const frame = document.createElement("canvas");
        frame.width = frame.height = 312;
        frame.getContext("2d").drawImage(
          source,
          (source.width - size) / 2,
          (source.height - size) / 2,
          size,
          size,
          0,
          0,
          312,
          312,
        );
        d.photo = frame;
        d.capture = null;
        soundEvent(origin, "shutter");
        d.revision = (d.revision ?? 0) + 1;
      }
    },
  };
}
const story = [
  ["A courier knocks.", "You signed for this", "letter tomorrow."],
  ["His route ends", "inside a mirror.", "You hear a knock."],
  ["Your own handwriting.", "DO NOT FOLLOW ME.", "P.S. Feed the cat."],
  ["He hands you the bag.", "Your shift starts", "yesterday."],
  ["The mirror opens.", "On the other side,", "you are still asleep."],
  ["You chase him.", "Your shadow stays", "to finish the letter."],
  ["The envelope purrs.", "A tiny invoice falls", "out. Rent, nine lives."],
];
export function instrumentFace(c, s, age) {
  const d = s.demo,
    k = s.kind,
    n = d.count,
    now = performance.now();
  const aqua = "#8affeb",
    gold = "#ffcb77",
    pink = "#ff78a1";
  const text = (str, y, size = 22, color = aqua) => {
    c.fillStyle = color;
    c.textAlign = "center";
    c.font = "bold " + size + "px monospace";
    c.fillText(str, 156, y, 290);
  };
  const shade = (y = 0, h = 312) => {
    c.fillStyle = "#090f20ea";
    c.fillRect(0, y, 312, h);
  };
  function line(x, y, X, Y, color, width = 3) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.stroke();
  }
  c.save();
  if (k === "books" && (n || s.variant !== 2)) {
    if (s.variant === 2) {
      const j = d.page;
      c.filter = "grayscale(1) contrast(1.4)";
      c.drawImage(c.canvas, 0, 0, 312, 312);
      c.filter = "none";
      for (let i = 0; i < 38; i++) {
        const a = (i * 6.28) / 38;
        line(
          156 + 180 * Math.sin(a),
          156 + 180 * Math.cos(a),
          156 + 124 * Math.sin(a),
          156 + 124 * Math.cos(a),
          "#fff",
          2,
        );
      }
      shade(215, 97);
      text(
        [
          "I stole a second.",
          "Then another.",
          "The city froze.",
          "Except the clocks.",
        ][j],
        256,
        22,
        "white",
      );
      text("NIGHT THIEF   " + (j + 1) + "/4", 291, 16, pink);
    } else {
      c.fillStyle = "#f0dbb0";
      c.fillRect(0, 0, 312, 312);
      text("❖", 60, 25, "#943e2c");
      story[d.page ?? 0].forEach((l, i) =>
        text(l, 114 + i * 33, 20, "#392333"),
      );
      text(d.page > 2 ? "↻ START AGAIN" : "◆", 245, 18, "#943e2c");
    }
  } else if (k === "camera") {
    if (d.capture) {
      const remaining = Math.max(1, Math.ceil((d.capture.at - now) / 1000));
      text(String(remaining), 202, 138, gold);
    } else if (d.photo) {
      c.drawImage(d.photo, 0, 0);
    } else {
      for (const x of [23, 289])
        for (const y of [23, 289]) {
          line(x, y, x + (x < 100 ? 1 : -1) * 36, y, aqua);
          line(x, y, x, y + (y < 100 ? 1 : -1) * 36, aqua);
        }
      text("SELF TIMER", 155, 26);
      text("3 SEC", 197, 18, gold);
    }
  } else if (k === "radio") {
    for (let i = 0; i <= 40; i++) {
      const x = 24 + i * 6.6;
      line(x, 89, x, i % 5 ? 66 : 44, gold, 2);
    }
    const needle = 30 + (d.frequency ?? 2) * 63;
    line(needle, 22, needle, 110, pink, 6);
    text(
      [
        "87.9 · Ferry closed",
        "91.1 · Lost drone",
        "94.3 · Night market",
        "98.2 · Cats on strike",
        "103.5 · Rooftop rain",
      ][d.frequency ?? 2],
      175,
      30,
      gold,
    );
    const listening = n && d.pick === 1 && age < 4.85;
    text(listening ? (age < 0.85 ? "TUNING" : "ON AIR") : "READY", 262, 32);
  } else if (k === "salvage") {
    const power =
      d.connected != null ? (now - d.connected) / 28 : (d.charge ?? 0);
    shade(170, 142);
    c.fillStyle = power > 100 ? pink : aqua;
    c.fillRect(25, 190, Math.min(262, power * 2.62), 14);
    text(
      power > 100
        ? "TRIPPED"
        : power >= 90 && d.connected == null
          ? "CELL SAVED"
          : Math.floor(power) + "%   TARGET 90–100",
      244,
      21,
      gold,
    );
  } else if (k === "pharmacy" && !n) {
    text("PULSE", 132, 36);
    text("USE CUFF", 197, 23, gold);
  } else if (k === "pharmacy" && n) {
    shade();
    const bpm = 68 + ((n * 7) % 13);
    text("PULSE    " + bpm + " BPM", 61, 25);
    for (let i = 0; i <= 12; i++)
      line(12 + i * 24, 86, 12 + i * 24, 230, "#193549", 1);
    for (let i = 0; i <= 6; i++)
      line(12, 86 + i * 24, 300, 86 + i * 24, "#193549", 1);
    // Scroll one continuous trace at the rate shown on the display.
    const phase = (Math.min(age, 6) * bpm) / 60;
    c.beginPath();
    for (let j = 0; j <= 288; j++) {
      const x = (j / 110 + phase) % 1;
      const peak = (at, spread) => Math.exp(-(((x - at) / spread) ** 2));
      const y =
        165 - 9 * peak(0.17, 0.045) + 14 * peak(0.32, 0.022) -
        64 * peak(0.37, 0.022) + 28 * peak(0.42, 0.025) -
        19 * peak(0.68, 0.085);
      c.lineTo(12 + j, y);
    }
    c.strokeStyle = aqua;
    c.lineWidth = 4;
    c.lineJoin = "round";
    c.stroke();
    text("SIMULATED READING", 277, 18, gold);
  } else if (k === "keys" && s.variant === 3) {
    for (let i = 0; i < 312; i += 24) {
      line(i, 0, i, 312, "#1a3743", 1);
      line(0, i, 312, i, "#1a3743", 1);
    }
    for (let j = 0; j < 300; j++) {
      const f = (x) =>
        150 +
        (d.mix ? 36 * Math.sin(x * 0.05 + age * 4) : 0) +
        (d.mix ? 28 * Math.sin(d.mix * x * 0.07 + age * 6) : 0);
      line(j + 5, f(j), j + 6, f(j + 1), pink);
    }
    text("OSC × " + (d.mix ?? 0), 49);
    text(d.mix ? "SIGNAL" : "STANDBY", 280, 21);
  }
  c.restore();
}
