import {
  turnTrain,
  dialCode,
  decodeDial,
  solutions,
  starts,
} from "./clockTrain.js";
import * as T from "three";
import { soundEvent } from "./sound.js";
import { canvas } from "./art.js";
const brass = 0xeeb152,
  aqua = 0x61ffdc,
  dim = 0x3a4058,
  red = 0xff5364;
const random = (n) => Math.floor(Math.random() * n);
const time = () => performance.now() / 1000;

// Three spoke groups can be slack, true or overtight. The axle stays fixed.
export function balance(s, wheel, { box, disc, text, action, updates }) {
  const d = s.demo;
  let tension,
    spin = -10,
    phase = 0;
  const trueWheel = () => tension.every((v) => v === 1);
  function reset() {
    tension = [0, 1, 2].map(() => random(2) * 2);
    d.buttons[0] = "Test spin";
  }
  reset();
  d.use = (i, player) => {
    if (!player) i = 0;
    if (trueWheel() && player) reset();
    else if (i) tension[i - 1] = (tension[i - 1] + 1) % 3;
    if (trueWheel()) {
      d.buttons[0] = "Fit another wheel";
      if (player) s.react?.("true");
    } else if (player && !i) s.react?.("wobble");
    phase = wheel.rotation.z;
    spin = time();
    return true;
  };
  box(dim, 0.87, 0.15, 0.075, 0, 0.494, 0);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.278;
    const key = action(box(brass, 0.245, 0.123, 0.046, x, 0.494, 0.054), i + 1);
    const lamps = ["−", "◆", "+"].map((v, j) =>
      text(
        v,
        0.071,
        0.09,
        (j - 1) * 0.073,
        0,
        0.028,
        key,
        "#14172a",
        ["#ff9750", "#6affcd", "#ff5271"][j],
      ),
    );
    updates.push(() => {
      const state = tension[i];
      lamps.forEach((m, j) =>
        m.material.color.setScalar(j === state ? 2.2 : 0.21),
      );
      d.buttons[i + 1] = trueWheel()
        ? "Fit another wheel"
        : ["Tighten spokes", "True · adjust tension", "Release tension"][state];
    });
  }
  for (const sign of [-1, 1])
    box(dim, 0.023, 0.95, 0.025, sign * 0.418, 0.02, -0.07);
  const led = disc(red, 0.033, 0.014, 0, 0, 0.172, undefined, true);
  updates.push(() => {
    const t = Math.min(1, (time() - spin) / 3.5);
    wheel.rotation.z = phase + Math.PI * 6 * (1 - (1 - t) ** 3);
    wheel.rotation.y = tension.reduce(
      (a, v, i) =>
        a + (v - 1) * 0.085 * Math.sin(wheel.rotation.z * (i + 1) + i),
      0,
    );
    led.material.color.setHex(trueWheel() ? aqua : red);
  });
}

export function movement(
  s,
  { root, add, mesh, disc, box, text, action, updates },
) {
  const d = s.demo;
  let marks,
    from,
    at = -10,
    run = 0,
    last = time(),
    previous;
  function reset() {
    let n;
    do n = starts[random(starts.length)];
    while (n === previous);
    previous = n;
    marks = from = decodeDial(n);
    run = 0;
    at = -10;
  }
  reset();
  d.use = (i, player) => {
    if (!dialCode(marks)) {
      if (!player) return false;
      reset();
    } else {
      if (!player) i = solutions[dialCode(marks)].move;
      from = marks;
      marks = turnTrain(marks, i);
      at = time();
      if (!dialCode(marks) && player) s.react?.("clock");
    }
    return true;
  };
  const gears = Array.from({ length: 5 }, (_, i) => {
    const x = (i - 2) * 0.141;
    const g = add(new T.Group(), x, 0.463, 0.16);
    const slot = i > 0 && i < 4;
    if (slot) {
      box(aqua, 0.011, 0.035, 0.008, x, 0.56, 0.163, root, true);
      box(brass, 0.015, 0.061, 0.009, 0, 0.038, 0.031, g, true);
      disc(aqua, 0.012, 0.01, 0, 0.058, 0.04, g, true);
    }
    const shape = new T.Shape();
    for (let j = 0; j < 48; j++) {
      const angle = (2 * Math.PI * (j - 0.5 + (i % 2) * 2)) / 48,
        r = j % 4 < 2 ? 0.078 : 0.061;
      shape[j ? "lineTo" : "moveTo"](Math.cos(angle) * r, Math.sin(angle) * r);
    }
    shape.closePath();
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3,
        hole = new T.Path();
      hole.absarc(
        0.04 * Math.cos(a),
        0.04 * Math.sin(a),
        0.014,
        0,
        2 * Math.PI,
      );
      shape.holes.push(hole);
    }
    mesh(
      new T.ExtrudeGeometry(shape, {
        curveSegments: 4,
        depth: 0.014,
        bevelThickness: 0.002,
        bevelSize: 0.002,
        bevelSegments: 1,
      }),
      i % 2 ? 0xffae74 : 0xffde94,
      0,
      0,
      0,
      g,
    );
    const hub = disc(dim, 0.022, 0.02, 0, 0, 0.02, g, true);
    if (slot) {
      const hit = action(disc(dim, 0.081, 0.01, 0, 0, -0.013, g), i - 1);
      hit.material.transparent = true;
      hit.material.opacity = 0.001;
      hit.material.depthWrite = false;
    }
    return { hub, g };
  });
  const pend = add(new T.Group(), 0, 0.355, 0.17);
  box(brass, 0.012, 0.157, 0.012, 0, -0.079, 0, pend);
  disc(brass, 0.039, 0.018, 0, -0.157, 0, pend);
  const sign = ["ALL TO XII", "TICK  ·  TOCK"].map((v, i) =>
    text(
      v,
      0.39,
      0.061,
      0,
      0.703,
      0.135,
      root,
      "#20192a",
      i ? "#7fffe5" : "#ffcf76",
    ),
  );
  updates.push(() => {
    const now = time(),
      dt = Math.min(0.08, now - last);
    last = now;
    const u = Math.min(1, (now - at) / 0.19);
    const solved = !dialCode(marks);
    if (solved && u === 1) run += dt;
    pend.rotation.z = 0.64 * Math.sin(6 * run);
    sign[0].visible = !solved;
    sign[1].visible = solved;
    gears.forEach(({ g, hub }, i) => {
      const k = i - 1,
        slot = k >= 0 && k < 3;
      const v = slot ? from[k] + (marks[k] - from[k]) * u * u * (3 - 2 * u) : 0;
      g.rotation.z = (-v * Math.PI) / 2 + (i % 2 ? -1 : 1) * run * 1.9;
      if (slot) {
        d.buttons[k] = solved
          ? "Rebuild movement"
          : marks[k] % 4
            ? "Turn gear " + i + " · linked"
            : "Turn gear " + i + " · free";
      }
      hub.material.color.setHex(
        slot && d.switches.hover === k
          ? 0xffea92
          : solved || (slot && marks[k] % 4 === 0)
            ? aqua
            : slot
              ? red
              : dim,
      );
    });
  });
}

export function choreography(s, { box, text, action, updates, root }) {
  const d = s.demo;
  const stage = root.worldToLocal(s.host.clone());
  const pads = [],
    colors = [0xf15288, 0x62ecdd, 0xffb441];
  const wallX = stage.x + Math.sign(stage.x || 1) * 1.02;
  const wallY = stage.y + 1.1;
  const wallZ = stage.z - 1.02;
  box(dim, 0.74, 0.345, 0.16, wallX, wallY, wallZ);
  const startKey = action(
    box(aqua, 0.68, 0.28, 0.045, wallX, wallY, wallZ + 0.102, root, true),
    0,
  );
  text("▶ START", 0.61, 0.21, 0, 0, 0.025, startKey, "#102135", "#92ffeb");
  const status = ["WATCH", "YOUR TURN"].map((label, i) =>
    text(
      label,
      0.65,
      0.24,
      wallX,
      wallY,
      wallZ + 0.084,
      root,
      "#102135",
      i ? "#92ffeb" : "#ffcc82",
    ),
  );
  let steps = [],
    start = 0,
    cursor = 0,
    miss = -10,
    flash = -10,
    sounded = -1;
  d.show = -Infinity;
  const ready = () => steps.length && time() - start >= steps.length * 0.78;
  function active(state) {
    startKey.visible = !state;
    for (const { pad, beam, base, strip } of pads)
      pad.visible = beam.visible = base.visible = strip.visible = state;
  }
  function extend(delay) {
    steps.push(random(3));
    cursor = 0;
    start = time() + delay;
    sounded = -1;
  }
  d.use = (i, player) => {
    if (!player) return false;
    if (!steps.length) {
      if (i !== 0) return false;
      d.show = -Infinity;
      miss = -10;
      extend(1.25);
      active(true);
      return true;
    }
    if (!ready() || !i) return false;
    flash = time();
    soundEvent(s.host, "danceStep", i - 1);
    if (steps[cursor] !== i - 1) {
      miss = flash;
      s.react?.("miss");
    } else if (++cursor < steps.length) return true;
    else if (steps.length < 6) {
      extend(0.85);
      return true;
    } else {
      s.react?.("dance");
      d.show = performance.now();
    }
    steps = [];
    active(false);
    return true;
  };
  for (let i = 0; i < 3; i++) {
    const x = stage.x + (i - 1) * 0.61;
    const z = stage.z + 0.74;
    const height = i === 1 ? 0.83 : 1.05;
    const base = box(dim, 0.48, 0.055, 0.24, x, stage.y + 0.21, z);
    const strip = box(
      colors[i],
      0.39,
      0.015,
      0.15,
      x,
      stage.y + 0.245,
      z,
      root,
      true,
    );
    const pad = action(
      box(dim, 0.41, 0.34, 0.028, x, stage.y + height, z, root, true),
      i + 1,
    );
    const beam = box(
      colors[i],
      0.27,
      height - 0.41,
      0.012,
      x,
      stage.y + height / 2 + 0.04,
      z,
      root,
      true,
    );
    beam.material.transparent = true;
    beam.material.opacity = 0.08;
    beam.material.depthWrite = false;
    pad.material.transparent = true;
    pad.material.opacity = 0.74;
    const sign = text(
      ["◀", "▲", "▶"][i],
      0.32,
      0.28,
      0,
      0,
      0.017,
      pad,
      "#162038",
      "#ffffff",
    );
    pads.push({ pad, sign, beam, base, strip });
  }
  active(false);
  const lights = Array.from({ length: 6 }, (_, i) =>
    box(dim, 0.083, 0.044, 0.023, (i - 2.5) * 0.108, 0.06, 0.291, root, true),
  );
  updates.push((age, camera) => {
    if (steps.length && s.host.distanceToSquared(camera.position) > 36) {
      steps = [];
      active(false);
    }
    const t = time(),
      beat = (t - start) / 0.78,
      show = (performance.now() - d.show) / 1000;
    status[0].visible = !!steps.length && !ready();
    status[1].visible = !!ready();
    const cue =
      steps.length && beat >= 0 && !ready() && beat % 1 < 0.79
        ? steps[Math.floor(beat)]
        : -1;
    if (cue >= 0 && cue != null && sounded !== Math.floor(beat)) {
      sounded = Math.floor(beat);
      soundEvent(s.host, "danceStep", cue);
    }
    d.step =
      cue < 0 || cue == null
        ? 0
        : (cue - 1) * Math.sin((Math.PI * (beat % 1)) / 0.79);
    d.jump = cue === 1 ? 0.17 * Math.sin((Math.PI * (beat % 1)) / 0.79) : 0;
    d.buttons[0] = "Start dance lesson";
    for (let i = 0; i < 3; i++) {
      const on =
        i === cue ||
        (show < 7 && Math.floor(show * 5) % 3 === i) ||
        (t - flash < 0.25 && d.pick === i + 1);
      pads[i].beam.material.opacity = on ? 0.34 : 0.065;
      pads[i].pad.material.color.setHex(
        t - miss < 0.5
          ? red
          : on
            ? colors[i]
            : d.switches.hover === i + 1
              ? brass
              : dim,
      );
      pads[i].sign.material.color.setHex(on ? 0xffffff : colors[i]);
      d.buttons[i + 1] = !steps.length
        ? "Start dance lesson"
        : !ready()
          ? "Watch the steps"
          : "Repeat step " + (cursor + 1) + " / " + steps.length;
    }
    lights.forEach((m, i) =>
      m.material.color.setHex(
        t - miss < 1
          ? red
          : show < 7
            ? aqua
            : i >= steps.length
              ? dim
              : i < cursor
                ? aqua
                : brass,
      ),
    );
  });
}
// A tiny translucent fox-fire mask. All the vessels share the texture.
function foxFire() {
  const c = canvas(128);
  const halo = c.createRadialGradient(64, 64, 14, 64, 64, 64);
  halo.addColorStop(0, "#ffffffa0");
  halo.addColorStop(1, "#ffffff00");
  c.fillStyle = halo;
  c.fillRect(0, 0, 128, 128);
  c.fillStyle = "white";
  c.shadowColor = "white";
  c.shadowBlur = 9;
  c.fill(
    new Path2D(
      "M64 97 Q24 81 33 61 Q24 42 29 25 L51 46 Q64 41 77 46 L99 25 Q104 42 95 61 Q104 81 64 97",
    ),
  );
  c.shadowBlur = 0;
  for (const side of [-1, 1]) {
    c.save();
    c.translate(64, 62);
    c.scale(side, 1);
    c.fillStyle = "#162138";
    c.fill(
      new Path2D(
        "M6 9 Q16 9 26 -3 Q23 15 6 9 M12 -7 L18 -15 L15 -5 Z M3 19 L0 23 L0 19 Z",
      ),
    );
    c.fillStyle = "#8d5989";
    c.fill(new Path2D("M20 -13 L32 -29 L30 -8 Z M12 14 L23 11 L19 16 Z"));
    c.restore();
  }
  return new T.CanvasTexture(c.canvas);
}
export function relics(s, vases, { action, updates, root }) {
  const d = s.demo;
  const map = foxFire();
  const collected = new Set();
  const spirits = vases.map((v, i) => {
    action(v, i + 1);
    d.buttons[i + 1] = "Release " + d.pottery[i].style + " spirit";
    const mote = new T.Sprite(
      new T.SpriteMaterial({
        map,
        color: [aqua, 0x88aaff, brass, 0xff82bb][i],
        transparent: true,
        depthWrite: false,
      }),
    );
    root.add(mote);
    const from = v.position.clone();
    v.geometry.computeBoundingSphere();
    from.y += v.geometry.boundingSphere.radius + 0.035;
    const to = new T.Vector3((i - (vases.length - 1) / 2) * 0.18, 1.02, 0.12);
    return { mote, from, to, at: -10 };
  });
  let wake = -20;
  d.use = (i, player) => {
    if (!player) {
      if (collected.size) return false;
      i = 0;
    }
    if (i === 0) {
      wake = time();
      if (collected.size === vases.length) {
        s.react?.("fox");
        d.blessing = wake;
        collected.clear();
      }
    } else if (!collected.has(i)) {
      collected.add(i);
      spirits[i - 1].at = time();
    } else return false;
    return true;
  };
  updates.push(() => {
    const now = time(),
      blessed = now - (d.blessing ?? -10) < 5;
    d.awake = now - wake < 3.6 || blessed;
    d.buttons[0] =
      collected.size === vases.length
        ? "Offer spirits to the fox"
        : "Wake the fox · " + collected.size + "/" + vases.length + " spirits";
    spirits.forEach(({ mote, from, to, at }, i) => {
      const found = collected.has(i + 1),
        t = Math.min(1, Math.max(0, now - at));
      mote.position.lerpVectors(from, to, t);
      if (!found && !blessed) mote.position.copy(from);
      mote.position.y +=
        0.038 * Math.sin(now * 3 + i) + Math.sin(Math.PI * t) * 0.4;
      if (blessed) {
        const a = now * 2.6 + (i * 6.28) / spirits.length;
        mote.position.set(
          0.54 * Math.sin(a),
          0.65 + 0.38 * Math.sin(a * 2),
          0.41 * Math.cos(a),
        );
      }
      mote.material.rotation = 0.2 * Math.sin(now * 3 + i);
      mote.scale.setScalar(
        blessed ? 0.32 : found ? 0.245 : 0.14 + 0.023 * Math.sin(now * 4),
      );
      d.buttons[i + 1] = found
        ? "Spirit collected"
        : "Release " + d.pottery[i].style + " spirit";
    });
  });
}
