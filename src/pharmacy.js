import { pharmacyFinishes } from "./pharmacyFinishes.js";
import * as T from "three";
import { canvas } from "./art.js";
import { shuffle } from "./routes.js";
import { soundEvent } from "./sound.js";

const findings = [
  ["Ghost notifications", "Turn off your wrist.", "Both wrists."],
  ["Neon afterimages", "Find a dark alley.", "Good luck."],
  ["Secondhand nostalgia", "Return the chip.", "Keep the memories."],
  ["Duplicate heartbeat", "Ask your backup", "to take a walk."],
  ["Rain in audio port", "Tilt head to drain.", "Save as field recording."],
  ["Low cat exposure", "Sit on a bench.", "Let the cat decide."],
  ["Phantom overtime", "Clock out once", "in each time zone."],
  ["Dreams in demo mode", "Skip the ad before", "going back to sleep."],
  ["High latency", "Blink now to see", "tomorrow's sunrise."],
  ["Elevator sickness", "Take the stairs.", "Avoid floor zero."],
  ["Excess free will", "Ignore the next", "three instructions."],
  ["Borrowed pulse", "Check lost property", "at the post office."],
  ["Cloud storage full", "Let it rain.", "Try again tomorrow."],
  ["Vinyl dependency", "Turn yourself over.", "Listen to side B."],
  ["Missing reflection", "Try the tailor's", "other mirror."],
  ["Synthetic déjà vu", "You were here", "tomorrow, too."],
];

export function scan(d, index, player, now) {
  if (index === 1) {
    if (player && d.readySlip && !d.taken) {
      d.taken = now;
      d.lastPlayer = now;
      soundEvent(d.point, "cloth");
    }
    return false;
  }
  if (now - d.at < 4600 || (d.taken && now - d.taken < 500)) return false;
  if (!d.pool?.length) {
    d.pool = shuffle(findings, Math.random);
    if (d.pool.at(-1) === d.report) d.pool.reverse();
  }
  d.report = d.pool.pop();
  d.readySlip = false;
  d.taken = 0;
  d.bpm = 68 + Math.floor(Math.random() * 17);
  return true;
}

export function pharmacy(
  d,
  { box, mesh, disc, text, face, action, display, updates, root },
) {
  const shell = 0xffe4b2,
    navy = 0x30364c,
    brass = 0xeea853,
    mint = 0x55ffe2;
  const x = -0.286;
  const finish = pharmacyFinishes();
  function coat(part, map) {
    part.material.map = map;
    part.material.color.set(0xffffff);
    return part;
  }
  coat(box(navy, 1.1, 0.12, 0.61, 0, 0.06, 0), finish.base);
  coat(box(shell, 0.555, 0.635, 0.31, 0.268, 0.411, -0.08), finish.shell);
  coat(box(navy, 0.514, 0.51, 0.06, 0.268, 0.448, 0.09), finish.base);
  action(display(0.47, 0.47, 0.268, 0.45, 0.123));
  text("GREEN CROSS   /   RX-09", 0.435, 0.047, 0.26, 0.16, 0.345);
  function drum(color, r, h, y, lit) {
    const m = disc(color, r, h, x, y, 0, root, lit);
    m.rotation.x = 0;
    return m;
  }
  for (const y of [0.148, 0.7]) {
    coat(drum(navy, 0.246, 0.064, y), finish.band);
    drum(brass, 0.25, 0.013, y);
    drum(mint, 0.214, 0.014, y < 0.4 ? y + 0.036 : y - 0.036, true);
  }
  const tube = coat(
    mesh(
      new T.CylinderGeometry(0.215, 0.215, 0.48, 48, 1, true),
      0x98faff,
      x,
      0.423,
      0,
    ),
    finish.glass,
  );
  action(tube);
  Object.assign(tube.material, {
    transparent: true,
    opacity: 0.74,
    depthWrite: false,
    side: T.DoubleSide,
  });
  for (const sign of [-1, 1]) {
    box(brass, 0.018, 0.49, 0.018, x + sign * 0.186, 0.42, -0.12);
    box(mint, 0.007, 0.445, 0.006, x + sign * 0.186, 0.42, -0.107, root, true);
  }
  const heart = new T.Group();
  heart.position.set(x, 0.418, 0);
  root.add(heart);
  // Two enamel lobes meet at a polished mechanical hub.
  const shape = new T.Shape();
  shape.moveTo(0, -0.128);
  shape.bezierCurveTo(-0.062, -0.069, -0.185, 0.011, -0.121, 0.1);
  shape.bezierCurveTo(-0.08, 0.152, -0.023, 0.112, 0, 0.078);
  shape.bezierCurveTo(0.023, 0.112, 0.08, 0.152, 0.121, 0.1);
  shape.bezierCurveTo(0.185, 0.011, 0.062, -0.069, 0, -0.128);
  const core = mesh(
    new T.ExtrudeGeometry(shape, {
      depth: 0.048,
      bevelThickness: 0.023,
      bevelSize: 0.012,
      bevelSegments: 6,
    }),
    0xff375a,
    0,
    0,
    -0.024,
    heart,
  );
  const { position, uv: heartUV } = core.geometry.attributes;
  for (let i = 0; i < heartUV.count; i++)
    heartUV.setXY(i, 0.5 + position.getX(i) / 0.32, 0.5 + position.getY(i) / 0.32);
  coat(core, finish.heart);
  core.name = "Green Cross pulse";
  for (const sign of [-1, 1]) {
    disc(brass, 0.056, 0.012, 0, 0.013, sign * 0.051, heart);
    disc(navy, 0.045, 0.014, 0, 0.013, sign * 0.059, heart);
    box(mint, 0.059, 0.018, 0.006, 0, 0.013, sign * 0.068, heart, true);
    box(mint, 0.018, 0.059, 0.006, 0, 0.013, sign * 0.068, heart, true);
  }
  const beam = mesh(
    new T.TorusGeometry(0.193, 0.004, 8, 48),
    mint,
    x,
    0.2,
    0,
    root,
    true,
  );
  beam.rotation.x = Math.PI / 2;
  const pad = action(box(brass, 0.445, 0.115, 0.08, x, 0.105, 0.31));
  pad.rotation.x = -0.36;
  text("SCAN   +", 0.39, 0.084, 0, 0, 0.042, pad, "#183444", "#98ffe8");
  coat(box(shell, 0.54, 0.112, 0.18, 0.26, 0.161, 0.254), finish.printer);
  box(navy, 0.497, 0.012, 0.046, 0.26, 0.22, 0.264);
  const paper = canvas(768, 576);
  const slip = action(face(paper, 0.45, 0.3375, 0.26, 0.22, 0.264), 1);
  slip.visible = false;
  const uv = slip.geometry.attributes.uv;
  const home = slip.position.clone(),
    target = new T.Vector3();
  let printed;
  function print() {
    paper.fillStyle = "#fff4d9";
    paper.fillRect(0, 0, 768, 576);
    paper.fillStyle = "#006359";
    paper.fillRect(0, 0, 768, 100);
    paper.textAlign = "center";
    paper.fillStyle = "white";
    paper.font = "bold 49px monospace";
    paper.fillText("+ GREEN CROSS / " + d.bpm + " BPM", 384, 69);
    paper.font = "bold 53px monospace";
    paper.fillStyle = "#a83243";
    paper.fillText(d.report[0], 384, 198, 713);
    paper.fillStyle = "#152541";
    paper.font = "bold 47px monospace";
    paper.fillText(d.report[1], 384, 312, 716);
    paper.fillText(d.report[2], 384, 379, 716);
    paper.fillRect(36, 434, 696, 3);
    for (let i = 0; i < 78; i++)
      paper.fillRect(42 + i * 5, 474, 1 + (((i * i) % 7) % 4), 58);
    paper.font = "bold 32px monospace";
    paper.fillText("SIM / " + String(d.count).padStart(4, "0"), 586, 517);
    slip.material.map.needsUpdate = true;
  }
  updates.push((age, camera) => {
    const running = age < 3.6;
    const phase = running ? ((age * d.bpm) / 60 + 288 / 110) % 1 : 0;
    const beat = running
      ? Math.exp(-(((phase - 0.37) / 0.075) ** 2)) +
        0.45 * Math.exp(-(((phase - 0.65) / 0.08) ** 2))
      : 0;
    heart.scale.setScalar(0.94 + 0.18 * beat);
    const t = performance.now() / 1000;
    heart.position.y = 0.418 + 0.012 * Math.sin(t * 2);
    heart.rotation.y =
      0.32 * Math.sin(t * 1.5) + (running ? (Math.PI * 2 * age) / 3.6 : 0);
    beam.visible = running;
    beam.position.y = 0.422 - 0.195 * Math.cos(age * 5.236);
    const travel = d.taken ? (performance.now() - d.taken) / 460 : 0;
    slip.visible = !!d.report && age > 3.6 && travel < 1;
    d.readySlip = slip.visible && age >= 4.5 && !d.taken;
    if (!slip.visible) return;
    if (printed !== d.count) {
      print();
      printed = d.count;
    }
    const feed = Math.min(1, (age - 3.6) / 0.9);
    slip.scale.setScalar(1 - travel * 0.96);
    slip.scale.y *= feed;
    slip.position.copy(home);
    slip.position.y += 0.16875 * feed;
    if (uv.getY(2) !== Math.fround(1 - feed)) {
      uv.setY(2, 1 - feed);
      uv.setY(3, 1 - feed);
      uv.needsUpdate = true;
    }
    if (travel) {
      root.worldToLocal(target.copy(camera.position));
      slip.position.lerp(target, travel * 0.97);
      slip.position.y += 0.1 * Math.sin(travel * Math.PI);
    }
  });
}
