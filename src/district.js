import entrancesArt from "./assets/entrances.png";
import { loadSprites } from "./cast.js";
import { canvas } from "./art.js";
import { doorLink } from "./doors.js";
import { tenants, seed } from "./routes.js";
import { props } from "./props.js";
import { retail, machines, stock } from "./retail.js";
import { shops, signSize } from "./shops.js";
import { diningRoom } from "./interior.js";
import { forms } from "./forms.js";
import * as T from "three";
import { rand, pick, palette } from "./art.js";

export const gates = [],
  entrances = [],
  restingPlaces = [],
  walls = [],
  lights = [],
  vents = [];
const iron = 0x192030,
  trim = 0x374051,
  black = 0x101421,
  pink = 0xff684b;
const rgb = (c) => new T.Color(c).convertLinearToSRGB();
export function district(scene, material, cableMaterial) {
  for (const list of [
    gates,
    entrances,
    restingPlaces,
    walls,
    lights,
    vents,
    machines,
    stock,
    props,
  ])
    list.length = 0;
  const signs = (scene.userData.signs = []);
  const blockers = (scene.userData.signBlockers = []);
  const shapes = forms(),
    batches = new Map(),
    wire = [],
    obj = new T.Object3D();
  let origin,
    angle,
    finish = 0;
  function frame(x = 0, z = 0, a = 0) {
    origin = new T.Vector3(x, 0, z);
    finish = Math.abs(Math.round(x * 19 + z * 41)) % 16;
    angle = a;
  }
  const up = new T.Vector3(0, 1, 0);
  function pos(x, y, z) {
    return new T.Vector3(x, y, z).applyAxisAngle(up, angle).add(origin);
  }
  function steamGrate(x) {
    const z = 2.18;
    vents.push(pos(x, 0.12, z));
    place("panel", x, 0.007, z, 0.93, 0.012, 0.63, 0x080b12);
    for (const side of [-1, 1]) {
      place("panel", x, 0.019, z + side * 0.282, 0.91, 0.022, 0.06, 0x87919a);
      place("panel", x + side * 0.423, 0.019, z, 0.064, 0.022, 0.51, 0x747d88);
      for (const end of [-1, 1])
        place(
          "panel",
          x + end * 0.42,
          0.032,
          z + side * 0.282,
          0.031,
          0.006,
          0.031,
          trim,
        );
    }
    for (let n = -4; n <= 4; n++)
      place("panel", x + n * 0.09, 0.019, z, 0.048, 0.017, 0.51, 0x49505c);
  }
  function place(
    kind,
    x,
    y,
    z,
    w = 1,
    h = 1,
    d = 1,
    c = iron,
    id = -1,
    tilt = 0,
    turn = 0,
  ) {
    obj.position.copy(pos(x, y, z));
    obj.rotation.set(tilt, angle + turn, 0, "YXZ");
    obj.scale.set(w, h, d);
    obj.updateMatrix();
    // Negative IDs below -9 select a world-scaled surface tile.
    if (id === -1) {
      let surface = 5;
      if (kind === "roof") surface = 8;
      else if (kind === "block" && h > 3)
        surface = 10 + [0, 1, 2, 3, 4, 5, 7, 12, 13, 15][finish % 10];
      else if (kind === "panel" && Math.max(w, d) > 1 && h > 1)
        surface = 10 + finish;
      else if (kind === "panel" && w > 2 && d > 1)
        surface = 10 + [4, 7, 8, 9, 11, 13][(finish + (y > 2 ? 1 : 0)) % 6];
      else if (
        [0x8b2e39, 0xa7443e].includes(c) ||
        kind === "awning" ||
        kind === "curtain"
      )
        surface = 4;
      else if (
        [0x684039, 0x692337, 0x754637, 0x432d37, 0x935039, 0x78423e].includes(c)
      )
        surface = 3;
      else if (kind === "case" && w > 1) surface = 2;
      id = -10 - surface;
    }
    // Register the actual textured face, including both sides of blade signs.
    if (id >= 32 && id < 176) {
      const normal = new T.Vector3(0, 0, 1).applyQuaternion(obj.quaternion);
      signs.push({
        normal,
        center: obj.position.clone().addScaledVector(normal, d / 2),
        width: w,
        height: h,
        shop: shops[Math.floor((id - 32) / 2)],
      });
    } else if (
      (kind === "block" ||
        kind === "panel" ||
        kind === "roof" ||
        kind === "awning") &&
      Math.max(w, h, d) > 2
    ) {
      // The awning profile is authored above street level, far from its pivot.
      const shape = shapes[kind];
      if (!shape.boundingBox) shape.computeBoundingBox();
      blockers.push(shape.boundingBox.clone().applyMatrix4(obj.matrix));
    }
    const key = kind;
    if (!batches.has(key)) batches.set(key, { kind, instances: [] });
    batches.get(key).instances.push([obj.matrix.clone(), rgb(c), id]);
  }
  function obstacle(x, z, w, d) {
    const p = pos(x, 0, z);
    if (Math.abs(Math.sin(angle)) > 0.5) [w, d] = [d, w];
    walls.push([
      p.x - w / 2 - 0.27,
      p.x + w / 2 + 0.27,
      p.z - d / 2 - 0.27,
      p.z + d / 2 + 0.27,
    ]);
  }
  function light(x, y, z, c, r, s = 1, glow = 0) {
    lights.push({ p: pos(x, y, z), color: rgb(c), r, s, glow });
  }
  function cable(a, b, sag) {
    let prev = a;
    for (let j = 1; j <= 20; j++) {
      const t = j / 20,
        p = a.clone().lerp(b, t);
      p.y -= 4 * t * (1 - t) * sag;
      wire.push(...prev.toArray(), ...p.toArray());
      prev = p;
    }
  }
  const slots = tenants(shops);
  function shop(slot, h, corner) {
    const entry = slots[slot],
      i = entry.id,
      col = entry.tint;
    finish = (i * 7 + slot * 4 + 3) % 16;
    delete entry.entrance;
    entry.slot = slot;
    entry.origin = pos(0, 0, 0);
    entry.normal = pos(0, 0, 1).sub(entry.origin);
    entry.entry = pos(-corner * 1.48, 0, 0);
    if (entry.kind === "cafe") {
      entry.host = pos(0, 0, -2.97);
      diningRoom(place, light, obstacle, pos, entry, i % 2 === 1 && i < 36);
    } else retail(entry, corner, place, obstacle, light, pos);
    // A separate stream keeps sign placement independent of foot traffic.
    let hash = 2166136261;
    for (const ch of seed + "/" + slot + "/" + entry.key)
      hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
    if (entry.entrance) {
      const door = entry.entrance;
      const number = entrances.length + 1;
      const index =
        (number * 5 +
          ([...seed].reduce((a, c) => a * 31 + c.charCodeAt(0), 0) % 12)) %
        12;
      const geo = new T.PlaneGeometry(1.06, 2.12);
      const uv = geo.attributes.uv;
      for (let i = 0; i < 4; i++)
        uv.setXY(
          i,
          ((index % 6) + 0.01 + uv.getX(i) * 0.98) / 6,
          (1 - Math.floor(index / 6) + 0.01 + uv.getY(i) * 0.98) / 2,
        );
      const panel = new T.Mesh(
        geo,
        new T.MeshBasicMaterial({
          map: loadSprites(entrancesArt),
          color: 0xafaac4,
        }),
      );
      panel.position.copy(door.center);
      panel.rotation.y = angle;
      const c = canvas(256, 96);
      c.fillStyle = "#152238";
      c.fillRect(0, 0, 256, 96);
      c.strokeStyle = c.fillStyle = "#ffdfa2";
      c.lineWidth = 3;
      c.strokeRect(5, 5, 246, 86);
      c.textAlign = "center";
      c.font = "bold 76px monospace";
      c.fillText(String(number).padStart(2, "0"), 128, 74);
      const plate = new T.Mesh(
        new T.PlaneGeometry(0.55, 0.205),
        new T.MeshBasicMaterial({ map: new T.CanvasTexture(c.canvas) }),
      );
      plate.position.copy(door.center).y = 2.435;
      plate.rotation.y = angle;
      scene.add(panel, plate);
      entrances.push(door);
    }
    const offset = rand(),
      height = rand();
    const mount = (hash >>> 0) % 10;
    const center = -corner * 1.48;
    let bladeX;
    if (mount < 6) {
      entry.mount = "facade";
      const [span, h] = signSize(
        entry,
        (corner ? 3.23 : 4.32) + offset * (corner ? 0.46 : 1.36),
        1.04,
      );
      const x = center + (height - 0.5) * (corner ? 0.29 : 0.85);
      place("sign", x, 3.71, 0.26, span + 0.13, h + 0.09, 0.43, black);
      place("sign", x, 3.71, 0.49, span, h, 0.03, 0xffffff, 32 + 2 * i);
      light(x, 3.71, 0.51, col, 4.8, 1.04, 0);
    } else {
      // Use vertical illustrations only when the tenant has a matching blade.
      const vertical =
        entry.variant === undefined &&
        entry.exhibit === undefined &&
        !entry.sign &&
        entry.dish < 0 &&
        entry.ware < 0;
      entry.mount = vertical ? "vertical" : "projecting";
      const sx = corner
        ? -corner * 1.93
        : (offset < 0.5 ? -1 : 1) * (1.46 + Math.abs(offset - 0.5) * 1.5);
      bladeX = sx;
      const sy = vertical ? 4.44 + height * 0.86 : 3.66 + height * 0.36;
      const [width, h] = vertical
        ? signSize(entry, 1.18, 2.36, true)
        : signSize(entry, 2.21 + offset * 0.42, 0.92);
      const z = 0.62 + width * 0.5;
      for (const side of [-1, 1]) {
        place("panel", sx, sy + side * h * 0.32, 0.4, 0.1, 0.085, 0.8);
      }
      place(
        "case",
        sx,
        sy,
        z,
        width + 0.08,
        h + 0.08,
        0.21,
        black,
        -1,
        0,
        Math.PI / 2,
      );
      for (const side of [-1, 1]) {
        place(
          "sign",
          sx + side * 0.12,
          sy,
          z,
          width,
          h,
          0.025,
          0xffffff,
          32 + 2 * i + Number(vertical),
          0,
          (side * Math.PI) / 2,
        );
        light(sx + side * 0.14, sy, z, col, 3.6, 0.6, 0);
      }
    }
    for (let x of [-3.45, 3.36]) {
      place("rod", x, h * 0.5, 0.13, 0.13, h, 0.14, trim);
      for (let y = 1; y < h; y += 2)
        place("rod", x, y, 0.13, 0.19, 0.08, 0.18, iron);
    }
    place("elbow", 3.36, 2.22, 0, 1, 1, 1, 0x735053);
    for (let y = 5.6; y < h - 0.5; y += 3) {
      place("panel", 0, y - 1.17, 0.09, 7.25, 0.16, 0.25, iron);
      for (let x of [-1.64, 1.56]) {
        place("panel", x, y, 0.12, 2.55, 1.56, 0.2, black);
        const lit = rand() < 0.54;
        place(
          "panel",
          x,
          y,
          0.23,
          2.36,
          1.39,
          0.04,
          lit ? 0xe4edf8 : 0x313f5a,
          20 + Math.floor(rand() * 5),
        );
        place("panel", x, y - 0.8, 0.28, 2.67, 0.1, 0.51, trim);
        if (lit) light(x, y, 0.44, 0xffce95, 2.5, 0.32, 1.7);
      }
      if (y >= 6 || !(bladeX > 0)) {
        place("case", 2.1, y - 1.25, 0.37, 1.11, 0.72, 0.55, 0x515666);
        place("fan", 2.25, y - 1.25, 0.66, 0.61, 0.61, 0.04, 0xffffff, 28);
      }
      if (
        rand() < 0.46 &&
        !(y < 6 && entry.mount === "vertical" && bladeX < 0)
      ) {
        place("block", -1.52, y - 0.93, 0.56, 3.18, 0.15, 1.14, trim);
        place("bar", -1.52, y - 0.06, 1.1, 3.18, 0.067, 0.06);
        for (let x = -3; x <= 0; x += 0.25)
          place("rod", x, y - 0.5, 1.1, 0.032, 0.88, 0.033);
      }
    }
  }
  let block = 0;
  for (const cx of [-16, 16])
    for (const cz of [-32, 0, 32]) {
      frame(cx, cz);
      place("block", 0, 0.045, 0, 25.7, 0.09, 25.7, 0x465063, -3);
      const base = 12 * block++;
      obstacle(0, 0, 14.66, 14.66);
      for (let j = -1; j <= 1; j++)
        for (let k = -1; k <= 1; k++) {
          const h = 7.3 + 3 * Math.floor(rand() * 4);
          const x = cx + j * 7.33,
            z = cz + k * 7.33;
          frame(x, z);
          const rise = 3.08;
          place(
            "block",
            0,
            (h + rise) / 2,
            0,
            7.33,
            h - rise,
            7.33,
            pick([0x3c4356, 0x414251, 0x2c374c, 0x54404a]),
          );
          place("block", 0, h, 0, 7.51, 0.23, 7.51, iron);
          if ((j + k + cz / 32) % 2 === 0) {
            place("roof", 0, h + 0.74, 0, 7.52, 1.58, 7.52, 0x354258);
            place("roof", 0, h + 0.49, 0, 7.68, 1.19, 7.68, iron);
          } else {
            place("drum", 0.6, h + 1.36, 0, 2.21, 2.48, 2.21, trim);
            for (let y of [0.27, 1.1, 2.53])
              place("drum", 0.6, h + y, 0, 2.3, 0.092, 2.3, iron);
            place("globe", 0.6, h + 2.59, 0, 2.25, 0.54, 2.25, iron);
          }
          place("rod", -1.7, h + 2.71, 0, 0.09, 5.4, 0.09);
          for (let n = 0; n < 4; n++)
            place(
              "bar",
              -1.7,
              h + 4.24 + n * 0.28,
              0,
              1.83 - n * 0.32,
              0.038,
              0.038,
            );
          for (let side of [-1, 1]) {
            if (j === side) {
              frame(x + j * 3.665, z, (side * Math.PI) / 2);
              shop(base + (Math.abs(x) < 10 ? 0 : 3) + k + 1, h, -k * side);
            }
            if (k === side) {
              frame(x, z + k * 3.665, side === 1 ? 0 : Math.PI);
              shop(base + (side < 0 ? 6 : 9) + j + 1, h, j * side);
            }
          }
        }
      for (let f = 0; f < 4; f++) {
        const a = (f * Math.PI) / 2;
        frame(cx + 11 * Math.sin(a), cz + 11 * Math.cos(a), a);
        place("panel", 0, 0.1, 1.8, 25.65, 0.13, 0.14, 0x687183);
        for (let x of [-10.86, -3, 3, 10.86]) {
          place("bollard", x, 0.09, 1.61, 1, 1, 1, trim);
          place("drum", x, 0.75, 1.61, 0.133, 0.051, 0.133, 0xf5bb52);
          obstacle(x, 1.61, 0.13, 0.13);
        }
        const u = f % 2 ? 4 : -4;
        place("rod", u, 3.64, 1.58, 0.136, 7.28, 0.136);
        obstacle(u, 1.58, 0.14, 0.14);
        place("drum", u, 0.59, 1.58, 0.24, 1.1, 0.24);
        for (let y of [0.18, 1.1, 3.96, 4.21])
          place("drum", u, y, 1.58, 0.26, 0.07, 0.26, trim);
        place("arm", u, 0, 0, 1, 1, 1, trim);
        place("lamp", u, 4.66, 2.72, 1, 1, 1, trim);
        place("globe", u, 4.666, 2.72, 0.54, 0.136, 0.54, 0xfff6cd, -2);
        light(u, 4.65, 2.72, 0xffe7b8, 6.6, 1.19, 4.6);
        for (let n = 0; n < 3; n++) {
          place("bar", u, 6.2 + n * 0.47, 1.58, 1.26, 0.09, 0.12);
          cable(
            pos(u, 6.2 + n * 0.47, 1.58),
            pos(u + rand() * 4, 7.4 + n, 10.2),
            1 + rand(),
          );
          cable(pos(-11, 7.7 + n, 0.2), pos(u, 6.2 + n * 0.47, 1.58), 1.16);
        }
        if (f === 3 && cx === 16) steamGrate(7.38);
        steamGrate(-u);
      }
    }
  frame();
  let gate = 0;
  // Close the four outer streets with warehouse facades and service gates.
  for (let j = 0; j < 4; j++) {
    const a = (j * Math.PI) / 2;
    const depth = j % 2 ? 35 : 51,
      width = j % 2 ? 52 : 36;
    for (let u = -width + 4; u < width; u += 8) {
      frame(
        u * Math.cos(a) - depth * Math.sin(a),
        -u * Math.sin(a) - depth * Math.cos(a),
        a,
      );
      const h = 7 + rand() * 13;
      place("block", 0, h / 2, -3, 8, h, 6, trim);
      if (u === [-16, -24, -16, -24][j]) {
        const spot = pos(0.89, 0.31, 0.32);
        restingPlaces.push([spot.x, spot.z, a]);
        place(
          "panel",
          0.89,
          1.82,
          0.055,
          5,
          3.64,
          0.11,
          0x525369,
          -20 - [0, 2, 4, 7][j],
        );
        place("awning", 0.89, 0.35, 0, 5.1, 1, 1.4, trim);
        obstacle(0.89, 0.32, 1.8, 0.55);
      } else
        place(
          "panel",
          0.89,
          1.8,
          0.07,
          5,
          3.6,
          0.13,
          0xffffff,
          240 + ((gate * 7 + Math.floor(gate / 16) * 2) % 16),
        );
      // Keep the first doorway clear of the perpendicular boundary wall.
      const doorX = u === -width + 4 ? -1.34 : -2.49;
      const threshold = pos(doorX, 0, 0.46),
        road = pos(doorX, 0, 3);
      const ordinal = (u + width - 4) / 8;
      gates.push({
        ...doorLink(seed, j, ordinal),
        key: j + "-" + ordinal,
        ordinal,
        center: pos(doorX, 1.28, 0.31),
        normal: road.clone().sub(threshold).normalize(),
        side: j,
        point: [threshold.x, threshold.z],
        road: [road.x, road.z],
      });
      place("case", doorX, 1.33, 0.12, 1.69, 2.69, 0.24, black);
      place(
        "case",
        doorX,
        1.28,
        0.26,
        1.44,
        2.48,
        0.09,
        gate % 2 ? 0x3b505c : 0x75453d,
      );
      place("panel", doorX, 1.91, 0.33, 1, 0.51, 0.04, 0xb7c1ba, 21);
      place(
        "panel",
        doorX,
        2.96,
        0.19,
        1.74,
        0.435,
        0.04,
        0xffffff,
        176 + gate++,
      );
      place("rod", doorX + 0.51, 1.14, 0.38, 0.053, 0.42, 0.05, 0xffb245);
      place("case", doorX + 0.97, 1.39, 0.24, 0.12, 0.21, 0.13, black);
      place(
        "globe",
        doorX + 0.97,
        1.43,
        0.31,
        0.063,
        0.063,
        0.031,
        0xff4656,
        -2,
      );
      place("panel", 0, 3.8, 0.44, 7.8, 0.21, 1, iron);
      place("bar", 0, 3.62, 0.81, 1.88, 0.09, 0.1, 0xffedad, -2);
      light(0, 3.62, 0.81, 0xffcb88, 5, 0.96, 0);
      for (let y = 5.6; y < h - 0.6; y += 3) {
        place(
          "panel",
          0,
          y,
          0.12,
          6.75,
          1.32,
          0.21,
          rand() > 0.5 ? 0x99bedc : 0x363c53,
          21,
        );
        place("panel", 0, y - 0.83, 0.12, 7.83, 0.14, 0.52);
      }
    }
  }
  frame();
  for (let z of [-28, 34]) {
    place("case", 0, 10, z, 103, 1.23, 3.2);
    for (let x = -48; x <= 48; x += 32) {
      place("rod", x, 4.8, z, 1.3, 9.6, 1.3, trim);
      place("pier", x, 8.73, z, 1, 1, 1, trim);
      obstacle(x, z, 1.3, 1.3);
    }
    for (let y of [9.5, 10.54, 11.22])
      place("panel", 0, y, z, 103, 0.12, 3.45, trim);
    for (let x = -49; x < 50; x += 2)
      place("panel", x, 10.9, z, 0.08, 0.79, 3.4);
  }
  const groups = [];
  let total = 0;
  for (const { kind, instances } of batches.values()) {
    const base = shapes[kind];
    const g = new T.BufferGeometry();
    g.setIndex(base.index);
    for (const name of ["position", "normal", "uv"])
      g.setAttribute(name, base.attributes[name]);
    const mesh = new T.InstancedMesh(g, material, instances.length);
    const data = [];
    instances.forEach(([m, c, t], i) => {
      mesh.setMatrixAt(i, m);
      data.push(c.r, c.g, c.b, t);
    });
    g.setAttribute(
      "paint",
      new T.InstancedBufferAttribute(new Float32Array(data), 4),
    );
    base.computeBoundingSphere();
    const bounds = instances.map(([matrix]) =>
      base.boundingSphere.clone().applyMatrix4(matrix),
    );
    mesh.frustumCulled = false;
    total += instances.length;
    groups.push({ mesh, bounds, instances, data, paint: g.attributes.paint });
    scene.add(mesh);
  }
  const lines = new T.BufferGeometry();
  lines.setAttribute("position", new T.Float32BufferAttribute(wire, 3));
  const cables = new T.LineSegments(
    lines,
    cableMaterial ?? new T.LineBasicMaterial({ color: 0x171a27 }),
  );
  cables.name = "Overhead cables";
  scene.add(cables);

  // Pack only visible instances for each pass, including the reflected view.
  return (camera, frustum) => {
    let drawn = 0;
    for (const { mesh, bounds, instances, data, paint } of groups) {
      let n = 0;
      for (let i = 0; i < bounds.length; i++) {
        const b = bounds[i];
        if (
          b.radius < 0.6 &&
          b.center.distanceToSquared(camera.position) > 2304
        )
          continue;
        if (!frustum.intersectsSphere(b)) continue;
        mesh.setMatrixAt(n, instances[i][0]);
        paint.setXYZW(
          n++,
          data[4 * i],
          data[4 * i + 1],
          data[4 * i + 2],
          data[4 * i + 3],
        );
      }
      drawn += n;
      mesh.count = n;
      mesh.visible = n > 0;
      if (!n) continue;
      for (const a of [paint, mesh.instanceMatrix]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n * a.itemSize);
        a.needsUpdate = true;
      }
    }
    return drawn + "/" + total;
  };
}
