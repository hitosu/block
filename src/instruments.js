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
  ["Expose a triptych"],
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
    d.capture = { at: now + 3000, frames: [] };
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
    d.memory++;
    d.reading = player;
  } else if (kind === "optics" && player) d.zoom = now + 6800;
  return true;
}
export function cameras(shops, camera) {
  const studios = shops.filter((s) => s.kind === "camera" && s.demo);
  const optics = shops.find((s) => s.kind === "optics")?.demo;
  return {
    before() {
      const zoom = performance.now() < optics?.zoom ? 1.85 : 1;
      if (camera.zoom !== zoom) {
        camera.zoom = zoom;
        camera.updateProjectionMatrix();
      }
    },
    after(source) {
      for (const s of studios) {
        const d = s.demo,
          q = d.capture;
        if (!q || performance.now() < q.at) continue;
        const strip = s.variant === 1;
        const h = Math.min(source.height, source.width),
          w = strip ? h / 3 : h;
        const frame = document.createElement("canvas");
        frame.width = strip ? 104 : 312;
        frame.height = 312;
        frame
          .getContext("2d")
          .drawImage(
            source,
            (source.width - w) / 2,
            (source.height - h) / 2,
            w,
            h,
            0,
            0,
            frame.width,
            312,
          );
        q.frames.push(frame);
        q.at += 750;
        if (q.frames.length === (strip ? 3 : 1)) {
          d.photos = q.frames;
          d.capture = null;
        }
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
  if (k === "books" && n) {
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
      shade();
      text("RETURN TO SENDER", 47, 24, gold);
      story[d.page].forEach((l, i) => text(l, 107 + i * 35, 20, "#fff8df"));
      text(d.page > 2 ? "↻   START AGAIN" : "FOLLOW   /   OPEN", 269, 19, pink);
    }
  } else if (k === "watch" && s.variant === 0) {
    shade();
    text("LUNAR LOCK", 32, 19);
    [66, 102].forEach((r, j) => {
      c.beginPath();
      c.arc(156, 151, r, 0, 7);
      c.strokeStyle = "#719bb2";
      c.stroke();
      const a = ((d.orbit ?? [0, 2])[j] * Math.PI) / 3;
      c.fillStyle = j ? pink : gold;
      c.beginPath();
      c.arc(156 + r * Math.cos(a), 151 + r * Math.sin(a), 13 + j * 4, 0, 7);
      c.fill();
    });
    text(
      d.orbit && d.orbit[0] === d.orbit[1]
        ? "ECLIPSE"
        : "MOON     /     PLANET",
      292,
      19,
      gold,
    );
  } else if (k === "camera") {
    if (d.photos) d.photos.forEach((img, j) => c.drawImage(img, j * 104, 0));
    if (d.capture) {
      shade(104, 98);
      text(
        "FRAME " +
          (d.capture.frames.length + 1) +
          "  /  " +
          Math.max(1, Math.ceil((d.capture.at - now) / 1000)),
        167,
        31,
      );
    }
  } else if (k === "radio") {
    shade(219, 93);
    text(
      [
        "87.9 · Ferry closed",
        "91.1 · Lost drone",
        "94.3 · Night market",
        "98.2 · Cats on strike",
        "103.5 · Rooftop rain",
      ][d.frequency ?? 2],
      257,
      21,
      gold,
    );
    text("−       ON AIR       +", 294, 20);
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
    text("START   /   CUT", 286, 21);
  } else if (k === "pharmacy" && n) {
    shade();
    text(
      "PULSE    " + (72 + Math.round(8 * Math.sin(age * 2))) + " BPM",
      61,
      23,
    );
    for (let j = 0; j < 300; j++) {
      const x = (j + age * 110) % 92;
      line(
        6 + j,
        162,
        6 + j,
        162 + Math.sin(x * 0.32) * Math.exp(-(((x - 40) / 9) ** 2)) * 77,
        aqua,
        1.5,
      );
    }
    text("SIMULATED READING", 277, 18, gold);
  } else if (k === "keys" && s.variant === 3) {
    shade();
    for (let j = 0; j < 300; j++) {
      const f = (x) =>
        150 +
        36 * Math.sin(x * 0.05 + age * 4) +
        28 * Math.sin((d.mix ?? 0) * x * 0.07 + age * 6);
      line(j + 5, f(j), j + 6, f(j + 1), pink);
    }
    text("OSC × " + (d.mix ?? 0), 49);
    text("ARM    MIX    CLEAR", 280, 21);
  }
  c.restore();
}
