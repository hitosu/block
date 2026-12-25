import { sorting, studio, wash } from "./extraRooms.js";
import * as T from "three";
import { canvas } from "./art.js";
import { soundEvent } from "./sound.js";

// Register the objects already in the room so taps and centre-ray actions agree.
export function roomActions(scene, shops, gates) {
  const targets = [],
    updates = [];
  function target(point, radius, label, run) {
    targets.push({
      point,
      radius,
      label,
      run: () => {
        run();
        soundEvent(point, "cloth");
      },
    });
    return targets.at(-1);
  }
  for (const s of shops) {
    const n = s.normal,
      axis = new T.Vector3(n.z, 0, -n.x);
    const at = (p, x, y, z) =>
      p.clone().addScaledVector(axis, x).addScaledVector(n, z).setY(y);
    // Ocean Vinyl: a stack of records can be queued while a side plays.
    if (s.variant === 5 && s.vinyl) {
      const r = s.vinyl;
      r.queue = [];
      r.speakers.forEach((point, i) => {
        const action = () => {
          if (i) r.queue.length = 0;
          else if (r.track >= 0 && r.queue.length < 5) r.queue.push(r.track);
        };
        target(point, 0.18, "", action);
        const button = targets.at(-1);
        updates.push(() => {
          button.label = i
            ? "Clear queue · " + r.queue.length
            : r.track < 0
              ? "Pick a record first"
              : "Queue this side · " + r.queue.length + "/5";
        });
      });
    }
    const room = { scene, s, at, target, updates };
    if (s.parcels) sorting(room, gates);
    if (s.dials) wash(room);
    if (s.mirror && !s.fitting && s.kind !== "nails") studio(room);
    if (s.mirror && s.kind === "nails") {
      const c = canvas(384),
        map = new T.CanvasTexture(c.canvas);
      const sheet = new T.Mesh(
        new T.PlaneGeometry(0.94, 0.94),
        new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
      );
      sheet.position.copy(s.mirror).addScaledVector(n, 0.012);
      sheet.rotation.y = Math.atan2(n.x, n.z);
      scene.add(sheet);
      sheet.visible = false;
      let atTime = -Infinity,
        last = -1;
      const polish = [];
      const start = () => {
        atTime = performance.now();
        last = -1;
      };
      for (const [j, color] of ["#ff5296", "#6afafa"].entries())
        target(
          at(s.tableTop, j ? 0.09 : -0.12, 0.8, 0.31),
          0.126,
          j ? "Paint aqua" : "Paint rose",
          () => {
            if (polish.length === 5) polish.length = 0;
            polish.push(color);
            start();
          },
        );
      updates.push(() => {
        const t = (performance.now() - atTime) / 1000;
        sheet.visible = t < 8;
        if (!sheet.visible) return;
        sheet.material.opacity = Math.min(1, 8 - t);
        const frame = Math.floor(Math.min(t, 2) * 22);
        if (frame === last) return;
        last = frame;
        c.clearRect(0, 0, 384, 384);
        c.save();
        c.beginPath();
        c.arc(192, 192, 190, 0, 7);
        c.clip();
        c.translate(192, 192);
        c.fillStyle = "#171431bb";
        c.fillRect(-192, -192, 384, 384);
        for (let j = 0; j < 5; j++) {
          c.fillStyle = polish[j] ?? "#ebd4cb";
          const x = -136 + j * 58,
            y = -62 + 14 * Math.abs(2 - j);
          c.beginPath();
          c.roundRect(x, y, 43, 91, 19);
          c.fill();
          c.fillStyle = "#ffffffa6";
          c.fillRect(x + 9, y + 18, 6, 30);
        }
        c.restore();
        map.needsUpdate = true;
      });
    }
    if (s.kind === "dance") {
      const group = new T.Group();
      scene.add(group);
      for (let j = 0; j < 2; j++) {
        const beam = new T.Mesh(
          new T.ConeGeometry(0.66, 2.53, 20, 1, true),
          new T.MeshBasicMaterial({
            color: j ? 0xfd5499 : 0x51dafa,
            transparent: true,
            opacity: 0.22,
            depthWrite: false,
            blending: T.AdditiveBlending,
          }),
        );
        group.add(beam);
      }
      updates.push(() => {
        const t = (performance.now() - s.demo.show) / 1000;
        group.visible = t < 9;
        if (!group.visible) return;
        group.children.forEach((beam, j) => {
          const a = (j ? 1 : -1) * (0.41 + 0.36 * Math.sin(t * 2.6));
          beam.position.copy(
            at(
              s.host,
              (j ? 1 : -1) * 0.85 - 1.265 * Math.sin(a),
              2.69 - 1.265 * Math.cos(a),
              0.17,
            ),
          );
          beam.rotation.set(0, Math.atan2(n.x, n.z), -a, "YXZ");
        });
      });
    }
  }
  return { targets, update: () => updates.forEach((fn) => fn()) };
}
