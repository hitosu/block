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
    if (s.parcels) {
      const neighbours = [...new Set(gates.map((g) => g.code))];
      for (const [i, parcel] of s.parcels.slice(0, 2).entries()) {
        const dest = neighbours[(i + s.slot) % neighbours.length];
        const p = at(parcel.point, 0, parcel.point.y + 0.16, 0.18);
        const c = canvas(256, 128),
          map = new T.CanvasTexture(c.canvas);
        const slip = new T.Mesh(
          new T.PlaneGeometry(0.39, 0.195),
          new T.MeshBasicMaterial({ map }),
        );
        slip.position.copy(p);
        slip.rotation.y = Math.atan2(n.x, n.z);
        slip.visible = false;
        scene.add(slip);
        let start = -Infinity;
        target(p, 0.24, "Postmark for " + dest, () => {
          start = performance.now();
          c.fillStyle = "#ffe9c4";
          c.fillRect(0, 0, 256, 128);
          c.fillStyle = "#36253b";
          c.font = "bold 19px monospace";
          c.fillText("AIR MAIL   →", 12, 27);
          c.font = "bold 40px monospace";
          c.fillText(dest, 12, 74);
          for (let j = 0; j < 52; j++)
            c.fillRect(12 + j * 3, 87, 1 + ((j * 13) % 5 > 1), 25);
          c.strokeStyle = c.fillStyle = "#b92337";
          c.lineWidth = 5;
          c.beginPath();
          c.arc(209, 66, 38, 0, 7);
          c.stroke();
          c.font = "bold 20px monospace";
          c.fillText("PAID", 184, 73);
          map.needsUpdate = true;
        });
        updates.push(() => {
          const t = (performance.now() - start) / 1000;
          slip.visible = t < 5;
          slip.position.y =
            p.y + 0.32 + 0.11 * Math.sin(Math.min(1, t * 3) * Math.PI);
        });
      }
    }
    if (s.dials)
      for (const dial of s.dials) {
        const soap = s.ware === 4;
        target(
          dial.point,
          0.34,
          soap
            ? "Add bubbles"
            : dial.frozen
              ? "Resume dryer"
              : "Stop this drum",
          () => {
            if (soap) dial.effect.value = performance.now();
            else dial.frozen = !dial.frozen;
          },
        );
        const button = targets.at(-1);
        if (!soap)
          updates.push(() => {
            button.label = dial.frozen ? "Resume dryer" : "Stop this drum";
          });
      }
    if (s.mirror && !s.fitting) {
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
      const nails = s.kind === "nails",
        barber = s.kind === "barber",
        tiger = s.variant === 4;
      let atTime = -Infinity,
        last = -1,
        pattern = 0;
      const polish = [];
      const start = () => {
        atTime = performance.now();
        last = -1;
        pattern++;
      };
      if (nails) {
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
      } else
        target(
          s.mirror,
          0.51,
          barber
            ? "Steam up the mirror"
            : tiger
              ? "Reveal tiger stripes"
              : "Trace a neon lotus",
          start,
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
        if (nails) {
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
        } else if (barber) {
          c.fillStyle = "rgba(219,245,255," + Math.min(0.85, t * 2) + ")";
          c.fillRect(-192, -192, 384, 384);
          c.globalCompositeOperation = "destination-out";
          c.lineWidth = 13;
          c.strokeStyle = "black";
          if (t > 0.6) {
            for (const x of [-48, 48]) {
              c.beginPath();
              c.arc(x, -40, 11, 0, 7);
              c.fill();
            }
            c.beginPath();
            c.arc(0, 0, 94, 0.3, 0.3 + Math.min(1, t - 0.6) * 2.54);
            c.stroke();
          }
        } else {
          c.strokeStyle = tiger
            ? "#ffbf58"
            : pattern % 2
              ? "#ff83cc"
              : "#6bf6ff";
          c.lineWidth = 6;
          c.shadowBlur = 12;
          c.shadowColor = c.strokeStyle;
          if (tiger) {
            for (const sign of [-1, 1])
              for (let i = 0; i < Math.min(5, t * 3); i++) {
                c.beginPath();
                c.moveTo(sign * (137 - i * 9), -99 + i * 45);
                c.quadraticCurveTo(
                  sign * 60,
                  -88 + i * 44,
                  sign * 24,
                  -35 + i * 35,
                );
                c.lineTo(sign * 91, -95 + i * 46);
                c.stroke();
              }
          } else {
            for (let i = 0; i < Math.min(13, t * 7); i++) {
              c.beginPath();
              c.ellipse(0, 67, 32, 84, 0, 0, 7);
              c.stroke();
              c.rotate((2 * Math.PI) / 13);
            }
          }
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
        const t = (performance.now() - s.demo.at) / 1000;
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
