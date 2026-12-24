import { pharmacy } from "./pharmacy.js";
import enamel from "./assets/enamel.png";
import pollen from "./assets/pollen.png";
import insects from "./assets/pollinators.png";
import { ceramics, foxMask } from "./antiques.js";
import { finishMap } from "./finishes.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { canvas } from "./art.js";
import { instrumentFace } from "./instruments.js";
import { loadSprites } from "./cast.js";
import art from "./assets/showroom.png";

const ink = 0x41475b,
  steel = 0x939cba,
  cream = 0xffe4b2,
  brass = 0xeea853,
  teal = 0x55ffe2,
  pink = 0xff577d,
  wood = 0xa64b32;
export function shopInstrument(scene, s) {
  const d = s.demo,
    root = new T.Group(),
    hits = [],
    updates = [],
    controls = [];
  root.position.copy(d.point);
  root.rotation.y = Math.atan2(s.normal.x, s.normal.z);
  scene.add(root);
  const c = canvas(96),
    g = c.createLinearGradient(0, 0, 24, 96);
  ["#8587be", "#fffefa", "#d7c6cf", "#78667c", "#554456", "#ffbc87"].forEach(
    (col, i) => g.addColorStop(i / 5, col),
  );
  c.fillStyle = g;
  c.fillRect(0, 0, 96, 96);
  const matcap = new T.CanvasTexture(c.canvas);

  function add(m, x, y, z, parent = root) {
    parent.add(m);
    m.position.set(x, y, z);
    return m;
  }
  function mesh(geo, color, x, y, z, parent, lit = false) {
    const type =
      color === wood
        ? s.kind === "junk"
          ? "porcelain"
          : "wood"
        : color === cream
          ? "porcelain"
          : color === ink
            ? "paint"
            : "metal";
    return add(
      new T.Mesh(
        geo,
        lit
          ? new T.MeshBasicMaterial({ color })
          : new T.MeshMatcapMaterial({
              color,
              matcap,
              map: finishMap(scene, type),
            }),
      ),
      x,
      y,
      z,
      parent,
    );
  }
  function box(color, w, h, b, x, y, z, parent, lit) {
    return mesh(
      new RoundedBoxGeometry(w, h, b, 1, 0.019),
      color,
      x,
      y,
      z,
      parent,
      lit,
    );
  }
  function disc(color, r, b, x, y, z, parent, lit) {
    const m = mesh(
      new T.CylinderGeometry(r, r, b, 32),
      color,
      x,
      y,
      z,
      parent,
      lit,
    );
    m.rotation.x = Math.PI / 2;
    return m;
  }
  function globe(color, r, x, y, z, parent, lit) {
    return mesh(new T.SphereGeometry(r, 20, 14), color, x, y, z, parent, lit);
  }
  function face(ctx, w, h, x, y, z, parent) {
    const map = new T.CanvasTexture(ctx.canvas);
    map.colorSpace = T.SRGBColorSpace;
    const plane = add(
      new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map })),
      x,
      y,
      z,
      parent,
    );
    return plane;
  }
  function text(title, w, h, x, y, z, parent, bg = "#121627", fg = "#a5fff4") {
    const ctx = canvas(384, Math.round((384 * h) / w));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 384, ctx.canvas.height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = fg;
    ctx.font = "900 " + Math.round(ctx.canvas.height * 0.66) + "px monospace";
    ctx.fillText(title, 192, ctx.canvas.height * 0.5, 356);
    return face(ctx, w, h, x, y, z, parent);
  }
  function action(m, i = 0) {
    hits.push(m);
    m.userData.pick = i;
    controls.push({ m, i, color: m.material.color.clone() });
    return m;
  }
  function key(title, i, x, y, z, w = 0.23, tilt = -0.58) {
    const m = action(box(steel, w, 0.12, 0.063, x, y, z), i);
    m.rotation.x = tilt;
    text(title, w - 0.022, 0.094, 0, 0, 0.033, m);
    updates.push((age) => {
      m.position.z = z - (d.pick === i && age < 0.16 ? 0.018 : 0);
    });
    return m;
  }
  function display(w, h, x, y, z, tilt = 0) {
    const ctx = canvas(624);
    ctx.scale(2, 2);
    const m = face(ctx, w, h, x, y, z);
    m.rotation.x = tilt;
    const sheet = s.variant === 2 ? loadSprites(art) : null;
    let last;
    updates.push((age) => {
      if (sheet && !sheet.image) return;
      const animate =
        d.capture ||
        (s.kind === "radio" && d.pick === 1 && age < 4.85) ||
        ((s.kind === "pharmacy" || s.variant === 3) && age < 6);
      const id = [
        d.count,
        d.revision,
        animate ? 1 + Math.floor(age * 20) : 0,
      ].join("/");
      if (last === id) return;
      last = id;
      ctx.fillStyle = "#0a1421";
      ctx.fillRect(0, 0, 312, 312);
      if (sheet) {
        const img = sheet.image,
          tw = img.width / 4,
          th = img.height / 4;
        const tile = s.variant === 2 ? [15, 2, 4, 8][d.page ?? 0] : d.tile;
        ctx.drawImage(
          img,
          (tile % 4) * tw + 3,
          Math.floor(tile / 4) * th + 3,
          tw - 6,
          th - 6,
          0,
          0,
          312,
          312,
        );
      }
      instrumentFace(ctx, s, age);
      m.material.map.needsUpdate = true;
    });
    return m;
  }
  function dial(i, x, y, z, r = 0.094) {
    const m = action(disc(steel, r, 0.09, x, y, z), i);
    const scale = canvas(160);
    scale.translate(80, 80);
    for (let j = -6; j <= 6; j++) {
      scale.save();
      scale.rotate(j * 0.38);
      scale.fillStyle = "#fcdea2";
      scale.fillRect(-2, -78, 4, j % 3 ? 7 : 13);
      scale.restore();
    }
    const ticks = face(scale, r * 2.72, r * 2.72, x, y, z - 0.029);
    ticks.material.alphaTest = 0.3;
    disc(ink, r * 0.82, 0.012, 0, 0.051, 0, m).rotation.x = 0;
    box(teal, 0.012, 0.008, r * 0.57, 0, 0.059, -r * 0.49, m, true);
    updates.push(() => {
      m.rotation.y = d.pick === i ? d.count * 0.82 : 0;
    });
    return m;
  }
  const lab = s.variant === 3;
  if (s.kind === "keys") {
    box(ink, 1.09, 0.115, 0.66, 0, 0.06, 0);
    for (const sign of [-1, 1])
      box(wood, 0.055, 0.18, 0.68, sign * 0.53, 0.09, 0);
    const names = lab ? ["ARM", "MIX", "CLEAR"] : ["A", "B", "C"];
    for (let i = 0; i < 15; i++) {
      const m = action(
        box(cream, 0.061, 0.058, 0.27, (i - 7) * 0.065, 0.136, 0.185),
        Math.floor(i / 5),
      );
      updates.push((age) => {
        m.position.y =
          0.136 - (age < 0.25 && d.pick === Math.floor(i / 5) ? 0.016 : 0);
      });
      if (i < 14 && ![2, 6].includes(i % 7))
        action(
          box(ink, 0.036, 0.05, 0.17, (i - 6.5) * 0.065, 0.187, 0.129),
          Math.floor(i / 5),
        );
    }
    box(steel, 1, 0.17, 0.27, 0, 0.192, -0.128);
    const strip = canvas(1024, 100);
    strip.fillStyle = "#263647";
    strip.fillRect(0, 0, 1024, 100);
    strip.fillStyle = "#b9ece9";
    strip.font = "bold 39px monospace";
    strip.fillText(lab ? "PULSE   /   LAB-03" : "SYNTH   /   K-15", 39, 64);
    for (let j = 0; j < 44; j++)
      strip.fillRect(538 + j * 10, 28, 3, j % 5 ? 23 : 45);
    face(strip, 0.96, 0.092, 0, 0.209, 0.008);
    box(steel, 0.98, 0.152, 0.078, 0, 0.375, -0.202);

    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.318;
      key(names[i], i, x, 0.289, -0.041, 0.245, -0.95);
      dial(i, x, 0.395, -0.13, 0.066);
      box(ink, 0.14, 0.16, 0.1, x, 0.345, -0.204);
    }
    if (lab) {
      box(ink, 0.83, 0.46, 0.105, 0, 0.68, -0.233);
      display(0.764, 0.397, 0, 0.68, -0.178);
      for (let i = 0; i < 2; i++) {
        const cable = new T.CatmullRomCurve3([
          new T.Vector3(0.41, 0.78 - i * 0.08, -0.21),
          new T.Vector3(0.54, 0.54 - i * 0.04, -0.11),
          new T.Vector3(0.44, 0.27, -0.12 - i * 0.06),
        ]);
        mesh(
          new T.TubeGeometry(cable, 16, 0.012, 6, false),
          i ? pink : teal,
          0,
          0,
          0,
        );
      }
    } else {
      const bars = Array.from({ length: 18 }, (_, i) =>
        box(
          i % 3 ? teal : pink,
          0.036,
          0.1,
          0.026,
          (i - 8.5) * 0.049,
          0.29,
          -0.26,
          root,
          true,
        ),
      );
      updates.push((age) =>
        bars.forEach((m, i) => {
          m.scale.y =
            age < 1.8 ? 0.4 + Math.abs(Math.sin(i * 1.7 + age * 9)) * 2 : 0.18;
          m.position.y = 0.28 + 0.05 * m.scale.y;
        }),
      );
    }
  } else if (s.kind === "radio") {
    box(wood, 1.04, 0.59, 0.45, 0, 0.295, -0.04);
    box(brass, 0.97, 0.508, 0.028, 0, 0.3, 0.188);
    box(ink, 0.94, 0.48, 0.026, 0, 0.3, 0.209);
    box(
      0xb9915f,
      0.339,
      0.434,
      0.006,
      -0.27,
      0.3,
      0.226,
      root,
      true,
    ).material.map = finishMap(scene, "weave");
    for (let i = 0; i < 11; i++)
      box(wood, 0.31, 0.018, 0.03, -0.27, 0.104 + i * 0.037, 0.233);
    display(0.52, 0.296, 0.169, 0.377, 0.228);
    dial(0, -0.011, 0.14, 0.247, 0.072);
    key("AIR", 1, 0.17, 0.14, 0.245, 0.16, 0);
    dial(2, 0.35, 0.14, 0.247, 0.072);
    const antenna = box(steel, 0.016, 0.52, 0.016, -0.32, 0.776, -0.18);
    antenna.rotation.z = -0.37;
    globe(cream, 0.023, -0.228, 1.02, -0.18);
  } else if (s.kind === "camera") {
    box(ink, 1.01, 0.58, 0.41, 0, 0.31, -0.035).material.map = finishMap(
      scene,
      "leather",
    );
    text(
      "K-35   /   1:2.8",
      0.309,
      0.05,
      -0.273,
      0.575,
      0.176,
      root,
      "#35354a",
      "#ffdb98",
    );
    box(steel, 1.025, 0.092, 0.42, 0, 0.575, -0.035);
    box(steel, 1.025, 0.062, 0.42, 0, 0.039, -0.035);
    for (const [i, r] of [0.219, 0.188, 0.156, 0.124, 0.094].entries())
      action(
        disc(
          [steel, ink, steel, ink, 0x295586][i],
          r,
          0.045,
          -0.25,
          0.302,
          0.192 + 0.032 * i,
        ),
      );
    disc(teal, 0.023, 0.012, -0.281, 0.339, 0.346, root, true);
    action(display(0.436, 0.436, 0.232, 0.295, 0.174));
    const flash = box(cream, 0.247, 0.097, 0.15, 0, 0.67, -0.047);
    key("TIMER", 0, 0.29, 0.636, 0.118, 0.267);
    updates.push(() => {
      flash.material.color.setHex(d.capture ? pink : cream);
    });
  } else if (s.kind === "books") {
    const manga = s.variant === 2;
    const book = add(new T.Group(), 0, 0.365, -0.024);
    book.rotation.x = -0.51;
    box(wood, 0.44, 0.36, 0.28, 0, 0.18, -0.184);
    for (const sign of [-1, 1]) {
      const page = add(new T.Group(), 0, 0, 0, book);
      page.rotation.y = -sign * 0.12;
      box(
        manga ? ink : wood,
        0.527,
        0.742,
        0.046,
        sign * 0.262,
        0,
        -0.068,
        page,
      );
      action(
        box(cream, 0.502, 0.7, 0.08, sign * 0.255, 0, 0, page),
        sign === -1 || manga ? 0 : 1,
      );
    }
    const artPage = display(0.458, 0.598, 0, 0, 0);
    book.children[0].add(artPage);
    artPage.position.set(-0.255, 0.016, 0.043);
    const note = text(
      manga ? "TURN PAGE" : "OPEN",
      0.34,
      0.08,
      0.252,
      0.034,
      0.05,
      book.children[1],
    );
    if (!manga)
      text("FOLLOW", 0.34, 0.08, -0.252, -0.297, 0.05, book.children[0]);
    const right = book.children[1];
    const print = canvas(384, 420);
    print.fillStyle = "#f0dbb0";
    print.fillRect(0, 0, 384, 420);
    print.fillStyle = "#392333";
    print.font = "bold 35px serif";
    print.textAlign = "center";
    const words = manga
      ? ["NIGHT", "THIEF", "夜盗"]
      : ["RETURN", "TO SENDER", "✉"];
    words.forEach((word, j) => print.fillText(word, 192, 112 + j * 74));
    face(print, 0.435, 0.456, 0.255, 0.085, 0.045, right);
    note.position.y = -0.24;
    updates.push((age) => {
      right.rotation.y = -0.12 - (age < 0.5 ? 0.53 * Math.sin(age * 6.28) : 0);
    });
  } else if (s.kind === "bike") {
    const rubber = 0x91929e,
      alloy = 0xdce5ff;
    const wheel = add(new T.Group(), 0, 0, 0);
    box(ink, 0.55, 0.055, 0.43, 0, -0.428, 0);
    for (const side of [-1, 1]) {
      box(brass, 0.052, 0.43, 0.046, 0, -0.196, side * 0.117);
      disc(alloy, 0.048, 0.028, 0, 0, side * 0.145);
    }
    disc(ink, 0.025, 0.345, 0, 0, 0);
    for (const [r, t, color] of [
      [0.35, 0.045, rubber],
      [0.316, 0.018, alloy],
      [0.33, 0.003, brass],
    ]) {
      const rim = action(
        mesh(new T.TorusGeometry(r, t, 12, 64), color, 0, 0, 0, wheel),
      );
      if (color === brass) rim.position.z = 0.04;
      if (color === rubber) rim.material.map = finishMap(scene, "tire");
    }
    for (let i = 0; i < 12; i++) {
      const spoke = action(box(alloy, 0.008, 0.627, 0.009, 0, 0, 0, wheel));
      spoke.rotation.z = (i * Math.PI) / 12;
    }
    for (const side of [-1, 1])
      box(
        side === 1 ? brass : pink,
        0.083,
        0.03,
        0.022,
        0,
        side * 0.253,
        0,
        wheel,
        true,
      );
    action(disc(alloy, 0.063, 0.145, 0, 0, 0, wheel));
    const pick = action(disc(ink, 0.398, 0.065, 0, 0, 0));
    pick.visible = false;
    let phase = 0,
      at = -Infinity,
      angle = 0;
    updates.push((age) => {
      if (at !== d.at) {
        phase = angle;
        at = d.at;
      }
      angle = phase + 6 * Math.PI * (1 - (1 - Math.min(age / 3.5, 1)) ** 3);
      wheel.rotation.z = angle;
    });
  } else if (s.kind === "watch") {
    const astro = s.variant === 0;
    box(wood, 0.884, 0.092, 0.36, 0, 0.046, 0);
    disc(brass, 0.407, 0.17, 0, 0.463, 0);
    disc(ink, 0.376, 0.188, 0, 0.463, 0);
    const dialFace = mesh(
      new T.CircleGeometry(astro ? 0.373 : 0.31, 72),
      astro ? 0x809ada : 0xffdfae,
      0,
      0.463,
      astro ? 0.095 : 0.11,
      root,
      true,
    );
    dialFace.material.map = finishMap(scene, astro ? "stars" : "dial");
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6;
      box(
        cream,
        0.015,
        0.048,
        0.018,
        0.34 * Math.sin(angle),
        0.463 + 0.34 * Math.cos(angle),
        0.103,
      ).rotation.z = -angle;
    }
    if (astro) {
      const bodies = [0, 1].map((i) => {
        const radius = 0.175 + 0.105 * i;
        mesh(new T.TorusGeometry(radius, 0.006, 6, 48), brass, 0, 0.463, 0.111);
        key(i ? "PLANET" : "MOON", i, i ? 0.19 : -0.19, 0.093, 0.221);
        return action(
          globe(i ? pink : cream, 0.047 + i * 0.016, 0, 0, 0.132),
          i,
        );
      });
      const sun = globe(brass, 0.083, 0, 0.463, 0.14, root, true);
      updates.push(() => {
        const orbit = d.orbit ?? [0, 2];
        bodies.forEach((m, i) => {
          const a = (orbit[i] * Math.PI) / 3,
            r = 0.175 + 0.105 * i;
          m.position.set(r * Math.cos(a), 0.463 + r * Math.sin(a), 0.132);
        });
        sun.material.color.setHex(orbit[0] === orbit[1] ? 0x211830 : brass);
      });
    } else {
      action(disc(ink, 0.307, 0.008, 0, 0.463, 0.105));
      const hands = [0.274, 0.181].map((len, i) => {
        const h = add(new T.Group(), 0, 0.463, 0.13 + 0.021 * i);
        box(i ? brass : cream, 0.018 + 0.01 * i, len, 0.012, 0, len / 2, 0, h);
        return h;
      });
      disc(brass, 0.035, 0.035, 0, 0.463, 0.161);
      dial(0, 0.384, 0.134, 0.185, 0.075);
      updates.push((age) =>
        hands.forEach(
          (h, i) =>
            (h.rotation.z =
              (i ? 1.05 : -1.05) -
              (Math.PI *
                2 *
                (d.count - (age < 1.8 ? (1 - age / 1.8) ** 3 : 0))) /
                (i ? 12 : 1)),
        ),
      );
    }
  } else if (s.kind === "junk") {
    box(wood, 0.65, 0.136, 0.44, 0, 0.068, 0);
    text("稲荷", 0.25, 0.092, 0, 0.071, 0.221, root, "#8e262c", "#ffdb92");
    ceramics(root, d.pottery);
    box(brass, 0.66, 0.014, 0.45, 0, 0.121, 0);
    box(ink, 0.666, 0.026, 0.457, 0, 0.015, 0);
    const head = add(new T.Group(), 0, 0.535, 0);
    const tail = add(new T.Group(), 0.103, 0.197, -0.06);
    const plume = action(globe(0xe64823, 0.111, 0.105, 0.12, 0, tail));
    plume.scale.set(1, 1.84, 0.86);
    plume.rotation.z = -0.53;
    globe(cream, 0.079, 0.184, 0.257, 0, tail).scale.y = 1.32;
    const bib = mesh(
      new T.TorusGeometry(0.153, 0.028, 12, 36),
      0xb22029,
      0,
      0.323,
      0,
    );
    bib.rotation.x = Math.PI / 2;
    bib.scale.y = 0.94;
    action(globe(cream, 0.24, 0, 0.27, 0)).scale.set(0.72, 1, 0.66);
    const ears = [],
      eyes = [];
    for (const side of [-1, 1]) {
      const ear = action(
        mesh(
          new T.ConeGeometry(0.129, 0.32, 4),
          0xeb4924,
          0.155 * side,
          0.18,
          0,
          head,
        ),
      );
      ear.rotation.z = -side * 0.35;
      ears.push(ear);
      const inside = mesh(
        new T.ConeGeometry(0.074, 0.217, 4),
        0x882038,
        0,
        0.002,
        0.053,
        ear,
      );
      inside.scale.z = 0.72;
      const eye = action(
        globe(ink, 0.032, side * 0.103, 0.015, 0.184, head, true),
      );
      eyes.push(eye);
      globe(0x25142e, 0.012, 0, 0, 0.026, eye, true).scale.y = 1.65;
      globe(cream, 0.007, -0.009, 0.013, 0.032, eye, true);
      action(globe(cream, 0.083, 0.099 * side, 0.165, 0.112)).scale.y = 0.65;
    }
    const mask = action(globe(0xffffff, 0.25, 0, 0, 0, head));
    mask.material.map = foxMask();
    mask.scale.set(1.12, 0.84, 0.79);
    action(globe(cream, 0.124, 0, -0.068, 0.157, head)).scale.set(
      1.25,
      0.61,
      1,
    );
    globe(ink, 0.031, 0, -0.045, 0.279, head);
    globe(brass, 0.041, 0, 0.296, 0.172);
    box(ink, 0.046, 0.005, 0.006, 0, 0.291, 0.212);
    updates.push((age) => {
      const awake = age < 3.6;
      tail.rotation.z = awake ? -0.14 + 0.28 * Math.sin(age * 7) : 0.1;
      head.rotation.z = awake ? 0.2 * Math.sin(age * 4) : 0;
      head.rotation.x = awake ? 0 : 0.22;
      eyes.forEach((e) => {
        e.scale.y = awake ? 1 : 0.12;
        e.material.color.setHex(awake ? 0xffc133 : ink);
      });
      ears.forEach(
        (e, i) => (e.rotation.x = awake ? 0.28 * Math.cos(13 * age + i) : 0),
      );
    });
  } else if (s.kind === "optics") {
    disc(steel, 0.268, 0.09, 0, 0.046, 0).rotation.x = 0;
    box(brass, 0.075, 0.46, 0.091, 0, 0.28, 0);
    const tube = add(new T.Group(), 0, 0.533, 0);
    tube.rotation.x = -0.23;
    for (const [i, r] of [0.169, 0.178, 0.19, 0.201, 0.208].entries())
      action(disc(i % 2 ? brass : ink, r, 0.138, 0, 0, (i - 2) * 0.118, tube));
    const lens = action(disc(0x398dcb, 0.172, 0.02, 0, 0, 0.355, tube, true));
    lens.material.map = finishMap(scene, "glass");
    disc(ink, 0.113, 0.009, 0, 0, 0.37, tube);
    disc(0x4857b0, 0.078, 0.01, 0, 0, 0.38, tube, true);
    disc(ink, 0.057, 0.012, 0, 0, 0.39, tube);
    globe(teal, 0.024, -0.061, 0.068, 0.364, tube, true);
    updates.push(() => {
      const on = d.zoom;
      tube.position.z = on ? 0.075 : 0;
      lens.material.color.setHex(on ? teal : 0x398dcb);
    });
  } else if (s.kind === "dance") {
    box(ink, 0.71, 0.094, 0.57, 0, 0.047, 0);
    const rig = add(new T.Group(), 0, 0.097, 0);
    for (const side of [-1, 1])
      box(steel, 0.066, 0.4, 0.105, side * 0.285, 0.199, 0, rig);
    const lamp = add(new T.Group(), 0, 0.381, 0, rig);
    action(disc(ink, 0.256, 0.4, 0, 0, 0, lamp));
    action(disc(steel, 0.23, 0.04, 0, 0, 0.2, lamp));
    const glass = action(disc(pink, 0.196, 0.026, 0, 0, 0.23, lamp, true));
    glass.material.map = finishMap(scene, "glass");
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      disc(
        cream,
        0.02,
        0.014,
        0.143 * Math.sin(a),
        0.143 * Math.cos(a),
        0.247,
        lamp,
        true,
      );
    }
    disc(ink, 0.074, 0.018, 0, 0, 0.245, lamp);
    const beam = mesh(
      new T.CylinderGeometry(0.75, 0.186, 2.05, 24, 1, true),
      pink,
      0,
      0,
      1.27,
      lamp,
      true,
    );
    beam.rotation.x = Math.PI / 2;
    beam.material.transparent = true;
    beam.material.depthWrite = false;
    beam.material.opacity = 0.135;
    beam.material.blending = T.AdditiveBlending;
    updates.push((age) => {
      beam.visible = age < 7;
      rig.rotation.y = age < 7 ? Math.sin(age * 3) * 0.85 : 0;
      lamp.rotation.x = age < 7 ? -0.69 + 0.48 * Math.cos(age * 4) : -0.32;
      glass.material.color.setHSL(
        (d.count * 0.23 + Math.min(age, 7) * 0.24) % 1,
        0.93,
        0.55,
      );
      beam.material.color.copy(glass.material.color);
    });
  } else if (s.kind === "pharmacy") {
    pharmacy(d, {
      box,
      mesh,
      disc,
      text,
      face,
      action,
      display,
      updates,
      root,
    });
  } else if (s.kind === "salvage") {
    const atlas = loadSprites(insects);
    box(ink, 1.1, 0.092, 0.58, 0, 0.046, 0);
    const now = () => performance.now() / 1000;
    const glow = canvas(64);
    const halo = glow.createRadialGradient(32, 32, 0, 32, 32, 32);
    halo.addColorStop(0, "white");
    halo.addColorStop(0.32, "rgba(255,255,255,.85)");
    halo.addColorStop(0.65, "rgba(255,255,255,.24)");
    halo.addColorStop(1, "rgba(255,255,255,0)");
    glow.fillStyle = halo;
    glow.fillRect(0, 0, 64, 64);
    const glowMap = new T.CanvasTexture(glow.canvas);
    // The dragonfly's wings extend into its neighbours' transparent margins.
    // Follow the gaps in the 960 x 320 sheet without stretching the artwork.
    const seams = [
      [0, 301, 663],
      [60, 301, 663],
      [76, 311, 649],
      [94, 315, 643],
      [109, 315, 647],
      [126, 310, 656],
      [142, 316, 660],
      [166, 320, 644],
      [320, 320, 640],
    ];
    const pads = [];
    // Project the motif across the convex face without a seam at the pole.
    function decorate(m, texture, column = 0, columns = 1) {
      const { normal, uv } = m.geometry.attributes;
      for (let j = 0; j < uv.count; j++)
        uv.setXY(
          j,
          (column + 0.5 + 0.48 * normal.getX(j)) / columns,
          0.5 + 0.48 * normal.getZ(j),
        );
      m.material.map = loadSprites(texture);
      return m;
    }
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.345,
        y = i === 1 ? 0.48 : 0.29;
      const color = [0xffbc31, teal, pink][i];
      const stem = disc(brass, 0.027, y, x, y / 2, 0);
      stem.rotation.x = 0;
      const pad = action(disc(steel, 0.092, 0.045, x, y, 0), i);
      pad.rotation.x = 0;
      const petals = [];
      for (let j = 0; j < 7; j++) {
        const pivot = add(new T.Group(), x, y + 0.041, 0);
        pivot.rotation.order = "YXZ";
        pivot.rotation.y = (j * 2 * Math.PI) / 7;
        const rim = globe(brass, 0.05, 0, 0, 0.083, pivot);
        rim.scale.set(0.84, 0.2, 1.61);
        const petal = action(
          decorate(globe(0xffffff, 0.05, 0, 0, 0.083, pivot), enamel, i, 3),
          i,
        );
        petal.scale.set(0.8, 0.25, 1.55);
        petals.push(pivot);
      }
      const eye = action(
        decorate(globe(0xffffff, 0.052, x, y + 0.042, 0, root, true), pollen),
        i,
      );
      eye.rotation.x = 0.62;
      const geo = new T.PlaneGeometry(0.34, 0.34, 1, seams.length - 1);
      const { uv, position } = geo.attributes;
      seams.forEach(([row, left, right], k) => {
        const edges = [0, left, right, 960];
        for (const side of [0, 1]) {
          const col = edges[i + side],
            vertex = k * 2 + side;
          uv.setXY(vertex, col / 960, 1 - row / 320);
          position.setXY(
            vertex,
            (col / 320 - i - 0.5) * 0.34,
            (0.5 - row / 320) * 0.34,
          );
        }
      });
      const bug = action(
        add(
          new T.Mesh(
            geo,
            new T.MeshBasicMaterial({
              map: atlas,
              alphaTest: 0.45,
              side: T.DoubleSide,
            }),
          ),
          x,
          y + 0.18,
          0,
        ),
        i,
      );
      const trail = Array.from({ length: 8 }, (_, j) => {
        const material = new T.SpriteMaterial({
          map: glowMap,
          color,
          transparent: true,
          depthWrite: false,
          opacity: 0.68 * (1 - j / 8) ** 1.5,
        });
        return add(new T.Sprite(material), x, y, 0);
      });
      pads.push({ bug, eye, petals, trail, x, y });
    }
    updates.push(() => {
      const clock = now();
      pads.forEach(({ bug, eye, petals, trail, x, y }, i) => {
        const t = clock - (d.launch?.[i] ?? -Infinity) / 1000;
        const flying = t < 8;
        const lift = flying ? Math.min(1, t, 8 - t) : 0;
        const all = pads.every(
          (_, j) => clock - (d.launch?.[j] ?? -Infinity) / 1000 < 8,
        );
        eye.scale.setScalar(1 + lift * 0.55);
        petals.forEach((p, j) => {
          // Local +Z points outwards. Positive pitch would push the tip below the dock.
          const open = -0.14 + 0.06 * Math.sin(clock * 4 + j);
          p.rotation.x = T.MathUtils.lerp(-0.62, open, lift);
        });
        function path(point, u) {
          const f = u > 0 && u < 8 ? Math.min(1, u, 8 - u) : 0;
          const phase = f ? u * [2.4, 3.2, 1.6][i] + i * 2.1 : 0;
          point.set(
            x + f * (0.39 * Math.sin(phase) - x * 0.8),
            y +
              0.18 +
              0.012 * Math.sin(clock * 3 + i) +
              f * (0.48 + 0.12 * Math.sin(phase * (i === 1 ? 2 : 1))),
            f * (0.19 + 0.24 * Math.cos(phase)),
          );
        }
        path(bug.position, t);
        bug.rotation.z = lift * 0.24 * Math.cos(clock * 4 + i);
        bug.scale.x = 1 - lift * 0.19 * (1 + Math.sin(clock * 38));
        trail.forEach((dot, j) => {
          dot.visible = flying;
          if (!flying) return;
          path(dot.position, t - 0.046 * (j + 1));
          dot.scale.setScalar(lift * (1 - j / 12) * (all ? 0.084 : 0.054));
        });
      });
    });
  }
  root.updateMatrixWorld(true);
  const ray = new T.Raycaster();
  ray.far = 3.85;
  const switches = (d.switches = {
    hover: -1,
    keys: hits,
    hit(origin, dir) {
      if (!root.visible) return;
      ray.set(origin, dir);
      const hit = ray
        .intersectObjects(hits, false)
        .find((h) => h.object.visible);
      if (!hit) return;
      const index = hit.object.userData.pick;
      if (s.kind === "pharmacy") {
        if (index === 1 && !d.readySlip) return;
        if (index === 0 && performance.now() - d.at < 4600) return;
      }
      return {
        index,
        label:
          index === 1 && s.kind === "pharmacy"
            ? "Take printout"
            : d.buttons[index],
        score: hit.distance * 0.14,
      };
    },
  });
  let hover = -1;
  return (camera) => {
    root.visible = camera.position.distanceToSquared(d.point) < 22 ** 2;
    if (!root.visible) return;
    if (hover !== switches.hover) {
      hover = switches.hover;
      for (const { m, i, color } of controls) {
        m.material.color.copy(color);
        if (hover === i) m.material.color.lerp(new T.Color(0xffbf4a), 0.57);
      }
    }
    const age = (performance.now() - d.at) / 1000;
    for (const animate of updates) animate(age, camera);
  };
}
