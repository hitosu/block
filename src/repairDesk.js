import { caption, deck } from "./dialogue.js";
import { finishMap } from "./finishes.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { canvas } from "./art.js";

export function repairDesk(scene, shop) {
  const d = shop.demo,
    root = new T.Group();
  root.position.copy(d.point);
  root.rotation.y = Math.atan2(shop.normal.x, shop.normal.z);
  scene.add(root);
  const dark = 0x455978,
    amber = 0xffbb53,
    green = 0x52ffcc,
    ivory = 0xffdfaa;
  const enamel = canvas(128);
  const reflection = enamel.createLinearGradient(0, 0, 0, 128);
  [
    "#ffdab0",
    "#ffffff",
    "#bacadd",
    "#e8e8e0",
    "#9c9eb8",
    "#62587a",
    "#c49180",
  ].forEach((tone, i) => reflection.addColorStop(i / 6, tone));
  enamel.fillStyle = reflection;
  enamel.fillRect(0, 0, 128, 128);
  const matcap = new T.CanvasTexture(enamel.canvas);
  const highlight = new T.Color(amber);
  function part(parent, color, w, h, l, x, y, z) {
    const mesh = new T.Mesh(
      new RoundedBoxGeometry(w, h, l, 2, 0.012),
      color === green || color === amber
        ? new T.MeshBasicMaterial({ color })
        : new T.MeshMatcapMaterial({
            color,
            matcap,
            map: finishMap(
              scene,
              color === dark || color === ivory ? "paint" : "metal",
            ),
          }),
    );
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  const pitch = 0.187;
  const panel = part(root, dark, 0.716, 0.768, 0.084, -0.195, 0.436, -0.044);
  panel.rotation.x = -0.44;
  part(root, 0x78869c, 1.145, 0.09, 0.68, 0, 0.045, 0);
  part(root, 0x394956, 0.58, 0.36, 0.17, -0.195, 0.24, -0.21);
  function face(parent, w, h, x, y, z, c) {
    const map = new T.CanvasTexture(c.canvas);
    map.colorSpace = T.SRGBColorSpace;
    const mesh = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map }),
    );
    parent.add(mesh);
    mesh.position.set(x, y, z);
    return mesh;
  }
  const label = canvas(640, 80);
  const meter = face(panel, 0.61, 0.076, 0, 0.313, 0.043, label);
  const keys = [],
    traces = [];
  part(panel, 0x30465c, 0.59, 0.59, 0.014, 0, -0.034, 0.05);
  for (const side of [-1, 1]) {
    part(panel, 0xb38c5e, 0.042, 0.028, 0.012, side * 0.3, -0.034, 0.069);
    const c = canvas(64, 112);
    c.fillStyle = "#071020";
    c.fillRect(0, 0, 64, 112);
    c.fillStyle = side < 0 ? "#60ffdb" : "#ffbf57";
    c.beginPath();
    c.moveTo(9, 19);
    c.lineTo(56, 56);
    c.lineTo(9, 93);
    c.fill();
    face(panel, 0.045, 0.08, side * 0.326, -0.034, 0.08, c);
    for (const y of [-0.335, 0.254])
      part(panel, 0xb89469, 0.024, 0.024, 0.012, side * 0.326, y, 0.044);
  }
  // Each copper trace runs from north to east (elbow) or south (straight).
  function traceMap(bend) {
    const c = canvas(256);
    c.strokeStyle = "white";
    c.lineWidth = 28;
    c.beginPath();
    c.moveTo(128, 0);
    if (bend) {
      c.lineTo(128, 85);
      c.quadraticCurveTo(128, 128, 171, 128);
      c.lineTo(256, 128);
    } else c.lineTo(128, 256);
    c.stroke();
    for (const [x, y] of [[128, 22], bend ? [234, 128] : [128, 234]]) {
      c.beginPath();
      c.arc(x, y, 21, 0, 7);
      c.fillStyle = "white";
      c.fill();
      c.clearRect(x - 6, y - 6, 12, 12);
    }
    return new T.CanvasTexture(c.canvas);
  }
  const maps = [traceMap(false), traceMap(true)];
  const pcb = canvas(256);
  pcb.drawImage(finishMap(scene, "paint").image, 0, 0, 256, 256);
  pcb.translate(128, 128);
  for (let n = 0; n < 4; n++) {
    pcb.rotate(Math.PI / 2);
    pcb.strokeStyle = "#809da8";
    pcb.lineWidth = 3;
    for (let j = 0; j < 4; j++) {
      const x = 40 + j * 13;
      pcb.beginPath();
      pcb.moveTo(x, 124);
      pcb.lineTo(x, 90 - j * 9);
      pcb.lineTo(x + 18, 72 - j * 9);
      pcb.lineTo(125, 72 - j * 9);
      pcb.stroke();
      pcb.fillStyle = "#f7eee4";
      pcb.fillRect(x - 4, 105, 8, 13);
    }
    pcb.fillStyle = "#2e4254";
    pcb.fillRect(86, 86, 23, 23);
    pcb.fillStyle = "#edeed0";
    pcb.fillRect(91, 91, 6, 6);
  }
  const board = new T.CanvasTexture(pcb.canvas);
  board.name = "Neko printed circuit";
  for (let i = 0; i < 9; i++) {
    const key = part(
      panel,
      0x245157,
      0.177,
      0.177,
      0.039,
      ((i % 3) - 1) * pitch,
      (1 - Math.floor(i / 3)) * pitch - 0.034,
      0.077,
    );
    key.material.map = board;
    const trace = new T.Mesh(
      new T.PlaneGeometry(0.179, 0.179),
      new T.MeshBasicMaterial({ map: maps[0], alphaTest: 0.4 }),
    );
    key.add(trace);
    trace.position.z = 0.021;
    keys.push(key);
    traces.push(trace);
  }
  const dock = part(root, 0x808da4, 0.377, 0.13, 0.44, 0.36, 0.146, 0.026);
  const charge = part(dock, amber, 0.256, 0.014, 0.01, 0, 0, 0.221);
  const serial = canvas(480, 92);
  serial.fillStyle = "#12202e";
  serial.fillRect(0, 0, 480, 92);
  serial.fillStyle = "#e8bd78";
  serial.font = "bold 50px monospace";
  serial.fillText("NK-09", 16, 62);
  for (let i = 200; i < 455; i += 7)
    serial.fillRect(i, 21, ((i * 17) % 5) + 1, 48);
  face(dock, 0.25, 0.048, 0, -0.035, 0.222, serial);
  const grille = canvas(960, 54);
  grille.fillStyle = "#313a50";
  grille.fillRect(0, 0, 960, 54);
  grille.fillStyle = "#101726";
  for (let i = 0; i < 27; i++) grille.fillRect(37 + 12 * i, 11, 6, 32);
  grille.fillStyle = "#ffb056";
  for (let i = 0; i < 9; i++) {
    grille.beginPath();
    grille.moveTo(696 + i * 26, 8);
    grille.lineTo(710 + i * 26, 8);
    grille.lineTo(687 + i * 26, 46);
    grille.lineTo(673 + i * 26, 46);
    grille.fill();
  }
  grille.font = "bold 31px monospace";
  grille.fillText("NK / SERVICE", 381, 38);
  face(root, 1.087, 0.061, 0, 0.045, 0.341, grille);
  const wire = new T.CatmullRomCurve3([
    new T.Vector3(0.153, 0.407, 0.034),
    new T.Vector3(0.171, 0.303, 0.157),
    new T.Vector3(0.179, 0.14, 0.295),
    new T.Vector3(0.212, 0.131, 0.302),
    new T.Vector3(0.213, 0.146, 0.244),
  ]);
  const lead = new T.Mesh(
    new T.TubeGeometry(wire, 32, 0.011, 8),
    new T.MeshBasicMaterial({
      map: finishMap(scene, "paint"),
      color: 0xff8845,
    }),
  );
  root.add(lead);
  const pulse = new T.Mesh(
    new T.SphereGeometry(0.019, 12, 8),
    new T.MeshBasicMaterial({ color: green }),
  );
  root.add(pulse);
  // The service bot folds down into the charger when it loses power.
  part(root, 0x537288, 0.118, 0.216, 0.112, 0.36, 0.296, 0.02);
  const head = part(root, ivory, 0.342, 0.27, 0.263, 0.36, 0.394, 0.044);
  const bezel = part(head, dark, 0.313, 0.204, 0.052, 0, 0.004, 0.13);
  const eyes = canvas(360, 218);
  const glass = face(bezel, 0.286, 0.173, 0, 0, 0.027, eyes);
  const ears = [];
  for (const side of [-1, 1]) {
    const ear = part(
      head,
      ivory,
      0.082,
      0.14,
      0.103,
      side * 0.12,
      0.15,
      -0.032,
    );
    part(ear, 0xc55b47, 0.044, 0.092, 0.01, 0, 0.012, 0.052);
    ears.push(ear);
    part(head, 0xd16848, 0.045, 0.128, 0.121, side * 0.168, 0.006, 0.003);
    part(dock, ivory, 0.105, 0.059, 0.116, side * 0.09, 0.091, 0.101);
  }
  const speaker = new T.Object3D();
  speaker.scale.y = 0.53;
  speaker.userData.owner = shop.id;
  const say = caption(scene),
    nextLine = deck(4, Math.random);
  const ray = new T.Raycaster();
  ray.far = 3.85;
  root.updateMatrixWorld(true);
  d.switches = {
    keys,
    head,
    hover: -1,
    hit(origin, direction) {
      ray.set(origin, direction);
      const hit = ray.intersectObjects(d.online ? [head] : keys, d.online)[0];
      if (!hit) return;
      return {
        index: d.online ? 9 : keys.indexOf(hit.object),
        label: d.online ? "Try another circuit" : "Rotate circuit",
        score: hit.distance * 0.14,
      };
    },
  };
  let circuit, reply, started, lastFace, lastTurn;
  function refresh() {
    d.online = circuit.connected;
    label.fillStyle = "#081728";
    label.fillRect(0, 0, 640, 80);
    label.fillStyle = d.online ? "#61ffd1" : "#ffd391";
    label.textAlign = "center";
    label.font = "bold 46px monospace";
    label.fillText(
      d.online ? "NEKO  /  ONLINE" : "ROUTE POWER  >  NEKO",
      320,
      56,
    );
    meter.material.map.needsUpdate = true;
    charge.material.color.setHex(d.online ? green : amber);
    traces.forEach((trace, i) => {
      trace.material.map = maps[Number(circuit.bends[i])];
      trace.material.color.setHex(circuit.live.has(i) ? green : 0xe7a568);
    });
  }
  function reset() {
    circuit = d.circuit = repairCircuit(circuit?.design);
    keys.forEach(
      (key, i) => (key.rotation.z = (-circuit.turns[i] * Math.PI) / 2),
    );
    reply = lastTurn = null;
    say();
    refresh();
  }
  reset();
  d.turn = (index, player, now) => {
    if (d.online) {
      if (!player || index !== 9 || now - started < 1000) return false;
      reset();
      return true;
    }
    if (!player) index = circuit.hint();
    if (!keys[index]) return false;
    lastTurn = index;
    circuit.rotate(index);
    refresh();
    if (d.online) {
      started = now;
      reply = nextLine();
    }
    return true;
  };
  return (camera) => {
    if (camera.position.distanceToSquared(d.point) > 18 ** 2) {
      if (reply != null) say();
      return;
    }
    const now = performance.now(),
      t = now * 0.001,
      age = d.online ? (now - started) * 0.001 : 0;
    const wake = T.MathUtils.smoothstep(age, 0.18, 0.72);
    const hint = !d.online && now - d.at > 5200 ? circuit.hint() : -1;
    keys.forEach((key, i) => {
      const target = (-circuit.turns[i] * Math.PI) / 2;
      const u = lastTurn === i ? T.MathUtils.smoothstep(now - d.at, 0, 190) : 1;
      key.rotation.z = target + ((1 - u) * Math.PI) / 2;
      key.position.z = 0.077 + 0.036 * Math.sin(u * Math.PI);
      key.material.color.setHex(d.switches.hover === i ? 0x81c9f1 : 0x468989);
      if (i === hint)
        key.material.color.lerp(highlight, 0.23 + 0.2 * Math.sin(t * 4));
      if (circuit.live.has(i))
        traces[i].material.color
          .setHex(green)
          .multiplyScalar(0.86 + 0.14 * Math.sin(6 * t - circuit.live.get(i)));
    });
    pulse.visible = d.online;
    if (d.online) wire.getPoint((age * 1.25) % 1, pulse.position);
    head.position.y = 0.351 + wake * (0.092 + 0.007 * Math.sin(t * 4));
    head.rotation.x = 0.22 * (1 - wake) - 0.07 * wake;
    head.rotation.z = wake * (age < 1.6 ? 0.17 : 0.055 * Math.sin(t * 2));
    head.material.color.setHex(d.switches.hover === 9 ? 0xfff9de : ivory);
    ears.forEach(
      (ear, i) =>
        (ear.rotation.z =
          (i ? 1 : -1) * (-1.08 + wake * (0.86 + 0.12 * Math.sin(t * 6 + i)))),
    );
    const blink = age > 1 && age % 3.2 < 0.14;
    const faceId = wake < 0.4 ? -1 : blink ? 0 : age < 1.7 ? 1 : 2;
    if (lastFace !== faceId) {
      lastFace = faceId;
      eyes.fillStyle = "#071523";
      eyes.fillRect(0, 0, 360, 218);
      eyes.fillStyle = eyes.strokeStyle = faceId < 0 ? "#ff9c63" : "#69ffe6";
      eyes.shadowColor = eyes.fillStyle;
      eyes.shadowBlur = 16;
      eyes.lineWidth = 13;
      eyes.lineCap = "round";
      for (const x of [97, 263]) {
        eyes.beginPath();
        if (faceId === 2) eyes.ellipse(x, 91, 17, 35, 0, 0, 7);
        else {
          eyes.moveTo(x - 31, 99);
          eyes.quadraticCurveTo(
            x,
            faceId === 1 ? 36 : faceId === -1 ? 119 : 99,
            x + 31,
            99,
          );
        }
        eyes.stroke();
      }
      eyes.beginPath();
      eyes.moveTo(144, 140);
      eyes.quadraticCurveTo(162, 160, 180, 139);
      eyes.quadraticCurveTo(198, 160, 216, 140);
      eyes.stroke();
      eyes.shadowBlur = 0;
      eyes.fillStyle = "rgba(0,0,0,.23)";
      for (let i = 0; i < 218; i += 5) eyes.fillRect(0, i, 360, 2);
      glass.material.map.needsUpdate = true;
    }
    if (reply != null && age > 0.63) {
      if (age < 3.9) {
        head.getWorldPosition(speaker.position);
        say({ sprite: speaker }, 327, reply, camera, false, false, true);
      } else {
        say();
        reply = null;
      }
    }
  };
}

// Directions are clockwise from north. A turn always preserves the tile shape.
// The templates guarantee a solution, but any continuous route is accepted.
const layouts = [
  [3, 0, 1, 2, 5],
  [3, 6, 7, 8, 5],
  [3, 4, 1, 2, 5],
  [3, 4, 7, 8, 5],
  [3, 0, 1, 4, 7, 8, 5],
  [3, 6, 7, 4, 1, 2, 5],
  [3, 0, 1, 4, 5],
  [3, 6, 7, 4, 5],
];
export function repairCircuit(previous) {
  const design =
    previous == null
      ? Math.floor(Math.random() * layouts.length)
      : (previous + 1 + Math.floor(Math.random() * (layouts.length - 1))) %
        layouts.length;
  const path = layouts[design],
    bends = Array.from({ length: 9 }, () => Math.random() < 0.5),
    turns = Array(9).fill(0);
  const delta = [-3, 1, 3, -1];
  for (const [k, i] of path.entries()) {
    const a = k === 0 ? 3 : delta.indexOf(path[k - 1] - i),
      b = k === path.length - 1 ? 1 : delta.indexOf(path[k + 1] - i);
    bends[i] = Math.abs(a - b) !== 2;
    turns[i] = (a + 1) % 4 === b ? a : b;
  }
  const solution = turns.slice();
  const live = new Map();
  function trace() {
    live.clear();
    let i = 3,
      entry = 3;
    while (!live.has(i)) {
      const a = turns[i] % 4,
        b = (a + (bends[i] ? 1 : 2)) % 4;
      if (entry !== a && entry !== b) return false;
      live.set(i, live.size);
      const exit = entry === a ? b : a;
      if (i === 5 && exit === 1) return true;
      if ((exit === 1 && i % 3 === 2) || (exit === 3 && i % 3 === 0))
        return false;
      i += delta[exit];
      if (i < 0 || i >= 9) return false;
      entry = (exit + 2) % 4;
    }
    return false;
  }
  turns.forEach((_, i) => (turns[i] = Math.floor(Math.random() * 4)));
  // Start with a powered input and a visible break near the supply.
  turns[3] = solution[3];
  for (const i of path.slice(1, 4)) turns[i] = (solution[i] + 3) % 4;
  // A scrambled elbow can accidentally complete a shorter route.
  if (trace()) turns[path[1]] = (solution[path[1]] + 2) % 4;
  return {
    design,
    turns,
    bends,
    live,
    connected: trace(),
    hint() {
      return path.find(
        (i) => (turns[i] - solution[i]) % (bends[i] ? 4 : 2) !== 0,
      );
    },
    rotate(i) {
      turns[i]++;
      this.connected = trace();
    },
  };
}
