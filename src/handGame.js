import { finishMap } from "./finishes.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { canvas } from "./art.js";
import { caption, deck, gestures as names } from "./dialogue.js";
import { soundEvent } from "./sound.js";

const result = ["DRAW", "WIN", "LOSE"];
const colors = ["#ffd483", "#66ffe2", "#ff799f"];
const duration = 1750;

export function handGame(scene, shop) {
  const base = new T.Group();
  base.position.copy(shop.duelPoint);
  base.rotation.y = Math.atan2(shop.normal.x, shop.normal.z);
  scene.add(base);
  const metal = canvas(128);
  const sheen = metal.createLinearGradient(0, 0, 34, 128);
  for (const [p, color] of [
    [0, "#678dca"],
    [0.22, "#fff9ed"],
    [0.42, "#b6a7aa"],
    [0.53, "#574760"],
    [0.76, "#9a7783"],
    [1, "#ffd29b"],
  ])
    sheen.addColorStop(p, color);
  metal.fillStyle = sheen;
  metal.fillRect(0, 0, 128, 128);
  const cap = new T.CanvasTexture(metal.canvas);
  cap.colorSpace = T.SRGBColorSpace;
  const finish = (color) =>
    new T.MeshMatcapMaterial({
      color,
      matcap: cap,
      map: finishMap(
        scene,
        color === 0xffecd2
          ? "porcelain"
          : color === 0xe1a965
            ? "metal"
            : "paint",
      ),
    });
  const dark = finish(0x303344),
    brass = finish(0xe1a965),
    shell = finish(0xffecd2);
  const neon = new T.MeshBasicMaterial({ color: 0x67ffec });
  function mount(parent, part, x, y, z) {
    parent.add(part);
    part.position.set(x, y, z);
    return part;
  }
  function box(parent, mat, w, h, d, x, y, z, r = 0.008) {
    return mount(
      parent,
      new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat),
      x,
      y,
      z,
    );
  }
  function cylinder(parent, mat, r, h, x, y, z) {
    return mount(
      parent,
      new T.Mesh(new T.CylinderGeometry(r, r, h, 24), mat),
      x,
      y,
      z,
    );
  }
  function label(parent, w, h, x, y, z) {
    const c = canvas(512, Math.round((512 * h) / w));
    const map = new T.CanvasTexture(c.canvas);
    map.colorSpace = T.SRGBColorSpace;
    mount(
      parent,
      new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map })),
      x,
      y,
      z,
    );
    return (title, fg, bg, font) => {
      const height = c.canvas.height;
      c.fillStyle = bg;
      c.fillRect(0, 0, 512, height);
      c.font = "900 " + font + "px system-ui";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = fg;
      c.fillText(title, 256, height * 0.48, 482);
      map.needsUpdate = true;
    };
  }
  box(base, dark, 1.12, 0.093, 0.67, 0, 0.045, 0, 0.034);
  for (const sign of [-1, 1]) {
    box(base, brass, 0.028, 0.025, 0.56, 0.52 * sign, 0.095, 0);
    for (let j = 0; j < 5; j++)
      box(
        base,
        j === 0 ? neon : brass,
        0.114,
        0.009,
        0.025,
        sign * 0.361,
        0.095,
        -0.25 + j * 0.043,
      );
  }
  cylinder(base, brass, 0.194, 0.054, 0, 0.119, -0.147);
  cylinder(base, dark, 0.163, 0.11, 0, 0.186, -0.147);
  cylinder(base, neon, 0.167, 0.015, 0, 0.209, -0.147);
  cylinder(base, brass, 0.098, 0.09, 0, 0.266, -0.147);
  const wrist = mount(base, new T.Group(), 0, 0.306, -0.147);
  const palm = mount(wrist, new T.Group(), 0, 0, 0);
  box(palm, dark, 0.308, 0.275, 0.11, 0, 0.126, 0, 0.049);
  box(palm, shell, 0.283, 0.224, 0.07, 0, 0.123, 0.045, 0.032);
  for (let i = -1; i <= 1; i++)
    box(palm, brass, 0.019, 0.121, 0.012, i * 0.048, 0.118, 0.082);
  const joints = [];
  // Each finger bends at the knuckle and two shorter phalanges.
  for (let i = 0; i < 5; i++) {
    const thumb = i === 4;
    const root = mount(
      palm,
      new T.Group(),
      thumb ? 0.14 : (i - 1.5) * 0.079,
      thumb ? 0.077 : 0.265 - (i === 0 ? 0.022 : 0),
      thumb ? 0.047 : 0,
    );
    const lengths = thumb
      ? [0.077, 0.078, 0.063]
      : [0.122, 0.09, 0.071].map((l) => l * [0.75, 0.94, 1, 0.93][i]);
    const chain = [];
    let parent = root;
    for (const [j, len] of lengths.entries()) {
      const hinge = mount(parent, new T.Group(), 0, j ? lengths[j - 1] : 0, 0);
      chain.push(hinge);
      cylinder(hinge, brass, 0.029, 0.068, 0, 0, 0).rotation.z = Math.PI / 2;
      box(hinge, shell, 0.064, len - 0.009, 0.061, 0, len * 0.54, 0, 0.019);
      box(hinge, dark, 0.03, len * 0.39, 0.006, 0, len * 0.54, 0.031);
      parent = hinge;
    }
    joints.push({ root, chain });
  }
  const consoleFace = mount(base, new T.Group(), 0, 0.158, 0.197);
  consoleFace.rotation.x = -0.72;
  box(consoleFace, dark, 1.06, 0.343, 0.062, 0, 0, 0, 0.023);
  const display = label(consoleFace, 0.95, 0.09, 0, 0.093, 0.033);
  const pads = names.map((name, i) => {
    const x = (i - 1) * 0.336;
    const rim = new T.MeshBasicMaterial({ color: 0x55a59b });
    box(consoleFace, rim, 0.313, 0.155, 0.035, x, -0.055, 0.044, 0.015);
    const key = box(
      consoleFace,
      dark,
      0.298,
      0.141,
      0.046,
      x,
      -0.055,
      0.065,
      0.012,
    );
    const paint = label(key, 0.28, 0.117, 0, 0, 0.024);
    return { key, rim, paint, name, style: -1 };
  });
  base.updateMatrixWorld(true);
  const ray = new T.Raycaster();
  ray.far = 3.85;
  const keys = pads.map((p) => p.key);
  const clerk = scene.children.find((o) => o.userData.owner === shop.id);
  const speaker = new T.Object3D();
  speaker.position.copy(base.position).addScaledVector(shop.normal, -0.147);
  speaker.position.y += 0.44;
  speaker.scale.y = 0.55;
  speaker.userData.owner = shop.id;
  const say = caption(scene),
    responses = result.map(() => deck(4, Math.random));
  let last = "",
    round,
    comment;
  const game = {
    hover: -1,
    keys,
    hit(origin, direction) {
      ray.set(origin, direction);
      const hit = ray.intersectObjects(keys, false)[0];
      if (!hit) return;
      const index = keys.indexOf(hit.object);
      return {
        duel: game,
        index,
        label: game.busy ? "Choosing…" : names[index],
        score: hit.distance * 0.14,
      };
    },
    play(index, visitor = false) {
      const now = performance.now();
      if (
        game.busy ||
        !names[index] ||
        (visitor &&
          (game.hover >= 0 || now - (round?.start ?? -Infinity) < 9500))
      )
        return;
      round = {
        start: now,
        pick: index,
        arm: Math.floor(Math.random() * 3),
      };
      game.busy = true;
      game.outcome = null;
      comment = null;
      say();
      soundEvent(base.position, "demo", { tile: 11, count: index + 1 });
    },
    update(camera) {
      const now = performance.now(),
        elapsed = now - (round?.start ?? -Infinity);
      if (game.busy && elapsed >= duration) {
        game.busy = false;
        const outcome = (game.outcome = (round.pick - round.arm + 3) % 3);
        comment = { line: responses[outcome](), replyAt: now + 1450 };
        soundEvent(base.position, "demo", { tile: 0, count: 1 });
      }
      if (comment && now < comment.replyAt) {
        say({ sprite: speaker }, 328, round.arm, camera, false, false, true);
      } else if (comment && now < comment.replyAt + 2750 && clerk?.visible) {
        say(
          { sprite: clerk },
          324 + game.outcome,
          comment.line,
          camera,
          false,
          false,
          true,
        );
      } else if (comment) {
        comment = null;
        say();
      }
      base.visible = base.position.distanceToSquared(camera.position) < 225;
      if (!base.visible) return;
      const active = elapsed < 8500;
      const time = Math.min(1, elapsed / duration),
        swing = game.busy
          ? Math.sin(Math.PI * 3 * Math.min(1, time / 0.84)) ** 2
          : 0;
      const open = T.MathUtils.smoothstep(time, 0.81, 1);
      const close = T.MathUtils.smoothstep(time, 0, 0.15);
      wrist.rotation.x = 0.08 + 0.59 * swing;
      wrist.rotation.z = 0.12 * swing;
      wrist.position.y = 0.306 + 0.044 * swing;
      for (const [i, { root, chain }] of joints.entries()) {
        const extended =
          round?.arm === 1 || (round?.arm === 2 && (i === 2 || i === 3));
        const curl = active
          ? close * (1 - (extended ? open : 0))
          : 0.13 + 0.08 * Math.sin(now * 0.002 + i * 0.45);
        if (i === 4) {
          root.rotation.set(
            0.14 + curl * 0.76,
            -0.15 + curl * 0.9,
            -0.84 + curl * 1.46,
          );
          chain[0].rotation.x = 0.16;
          chain[1].rotation.x = 0.12 + curl * 0.53;
          chain[2].rotation.x = 0.2 + curl * 0.47;
        } else {
          root.rotation.z =
            (1.5 - i) * 0.095 * (1 - curl) +
            (active && round.arm === 2
              ? open * (i === 2 ? 0.21 : i === 3 ? -0.21 : 0)
              : 0);
          chain[0].rotation.x = 1.33 * curl;
          chain[1].rotation.x = 1.55 * curl;
          chain[2].rotation.x = 1.09 * curl;
        }
      }
      const choice = active ? round.pick : -1;
      const title = game.busy
        ? ["ROCK", "PAPER", "SCISSORS", "SHOOT!"][
            Math.min(3, Math.floor(time * 3.6))
          ]
        : active
          ? result[game.outcome]
          : "CHOOSE A HAND";
      if (last !== title) {
        display(
          title,
          !game.busy && active ? colors[game.outcome] : "#ffe5aa",
          "#0b1121",
          42,
        );
        last = title;
      }
      pads.forEach((p, i) => {
        const style =
          !game.busy && game.hover === i
            ? 2
            : choice === i
              ? 1
              : game.busy
                ? 3
                : 0;
        if (style === p.style) return;
        p.style = style;
        p.key.position.z = style === 1 && game.busy ? 0.048 : 0.065;
        const tint = ["#79ebdd", "#ffc667", "#aaffee", "#565c70"][style];
        p.rim.color.set(tint);
        p.paint(
          p.name.toUpperCase(),
          style === 1 || style === 2 ? "#111426" : tint,
          style === 1 || style === 2 ? tint : "#101625",
          89,
        );
      });
    },
  };
  return game;
}
