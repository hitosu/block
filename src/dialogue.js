import skiesPage from "./assets/dialogue-skies0.png";
import micPage from "./assets/dialogue-mic0.png";
import servicePage from "./assets/dialogue-service0.png";
import trades0 from "./assets/dialogue-trades0.png";
import trades1 from "./assets/dialogue-trades1.png";
import pairs0 from "./assets/dialogue-pairs0.png";
import pairs1 from "./assets/dialogue-pairs1.png";
import lengths from "./lineLengths.json";
import greetings3 from "./assets/dialogue-greetings3.png";
import greetings2 from "./assets/dialogue-greetings2.png";
import { speech } from "./sound.js";
import greetings1 from "./assets/dialogue-greetings1.png";
import greetings from "./assets/dialogue-greetings0.png";
import * as T from "three";
import street0 from "./assets/dialogue-street0.png";
import street1 from "./assets/dialogue-street1.png";
import street2 from "./assets/dialogue-street2.png";
import scufflePage from "./assets/dialogue-scuffle0.png";
import cafe from "./assets/dialogue-cafe0.png";
import { random, shuffle } from "./routes.js";

export function deck(count, rng = random) {
  let order = [],
    i = 0;
  return () => {
    if (i === order.length) {
      const next = shuffle(
        Array.from({ length: count }, (_, i) => i),
        rng,
      );
      if (next[0] === order.at(-1)) [next[0], next[1]] = [next[1], next[0]];
      if (next.every((x, k) => x === order[k]))
        [next[1], next[2]] = [next[2], next[1]];
      order = next;
      i = 0;
    }
    return order[i++];
  };
}
// Greeting rows 100 through 107 are reserved for new table companions.
// Keep the invitation shuffle independent of pedestrian routes.
const invitation = deck(32, Math.random);
export const joinRequest = () => 400 + invitation();
export const cafeDeck = deck(32),
  streetDeck = deck(lengths.street.length);
// Couriers, technicians, artists and neighbors, in cast order.
const types = [
  2, 0, 0, 3, 3, 1, 1, 1, 3, 3, 3, 1, 2, 0, 1, 2, 1, 1, 1, 1, 2, 2, 3, 3, 0, 3,
  0, 2, 0, 2, 0, 1, 1, 1, 1, 1, 3, 3, 3, 0, 2, 3, 1, 0, 2, 1, 3, 3, 2, 0,
];
const pairs = Array.from({ length: 16 }, () => deck(4));
export function exchange(actors, seated = false) {
  const [a, b] = actors.map((a) => types[a.sprite.userData.resident]);
  const group = a * 4 + b;
  const specific = random() < 0.43;
  const id = specific
    ? group * 4 + pairs[group]()
    : seated
      ? cafeDeck()
      : streetDeck();
  const sizes = lengths[specific ? "pairs" : seated ? "cafe" : "street"][id];
  // The third street sheet follows the sky lines on page 14.
  const row = specific ? 64 + id : id >= 64 ? 288 + (id - 64) : id;
  return timedLines(row, sizes, seated);
}
const trades =
  "watch drone barber junk repair flower ink movie keys camera dance books cloth bike record post radio nails arcade gallery".split(
    " ",
  );
const previous = new Map();
export function consultation(kind) {
  const i = typeof kind === "number" ? 20 + kind : trades.indexOf(kind);
  if (i < 0) throw Error("Missing dialogue for " + kind);
  const alternate = previous.has(kind) ? !previous.get(kind) : random() < 0.5;
  previous.set(kind, alternate);
  const row =
    i >= 19 ? 38 + 2 * (i - 19) + Number(alternate) : i + (alternate ? 19 : 0);
  return timedLines(128 + row, lengths.trades[row], false);
}
function timedLines(id, sizes, seated) {
  let t = seated ? 1.5 : 0;
  const windows = sizes.map((size) => {
    const start = t;
    const end = start + 1.32 + size * 0.052 + random() * 0.42;
    t = end + (seated ? 1 + random() * 1.7 : 0.22 + random() * 0.93);
    return [start, end];
  });
  return {
    id,
    line(time) {
      if (time >= windows[3][1]) return 4;
      return windows.findIndex(([start, end]) => time >= start && time < end);
    },
  };
}
// Each speaker keeps an independent deck. Lead with a trade-specific line.
export function greetingDeck(role) {
  if (role === 16) {
    const draw = deck(16);
    return () => 256 + draw();
  }
  const special = Array.from(
    { length: 8 },
    (_, i) => role * 4 + (i % 4) + (i >= 4 ? 64 : 0),
  );
  const pool =
    role === 8
      ? []
      : role === 9
        ? Array.from({ length: 32 }, (_, i) => 224 + i)
        : [
            ...Array.from({ length: 96 }, (_, i) => 128 + i),
            ...Array.from({ length: 128 }, (_, i) => 272 + i),
          ];
  const lines = [...special, ...pool];
  const next = deck(lines.length);
  // Swap the first draw into the role vocabulary, preserving the permutation.
  const opening = next();
  const trade = Math.floor(random() * special.length);
  [lines[opening], lines[trade]] = [lines[trade], lines[opening]];
  let first = true;
  return () => {
    const id = lines[first ? opening : next()];
    first = false;
    return id;
  };
}
const pages = [
  street0,
  street1,
  cafe,
  greetings,
  greetings1,
  greetings2,
  greetings3,
  pairs0,
  pairs1,
  trades0,
  trades1,
  servicePage,
  micPage,
  skiesPage,
  street2,
  scufflePage,
].map((url) => {
  const img = new Image();
  img.src = url;
  return img;
});
export const dialogueReady = Promise.all(pages.map((img) => img.decode()));
// Test the speaker, never the oversized caption quad. Keep the whole line
// readable when only its edge overlaps a doorway or the wall behind a bench.
const sight = new T.Ray(),
  sample = new T.Vector3(),
  hit = new T.Vector3();
export function speakerVisible(scene, sprite, camera) {
  if (sprite.visible === false) return false;
  camera.updateMatrixWorld();
  for (const height of [0.32, 0.08]) {
    sample.copy(sprite.position);
    sample.y += height * sprite.scale.y;
    sight.origin.copy(camera.position);
    sight.direction.subVectors(sample, sight.origin);
    const distance = sight.direction.length();
    sight.direction.normalize();
    sample.project(camera);
    if (
      Math.abs(sample.x) > 1 ||
      Math.abs(sample.y) > 1 ||
      Math.abs(sample.z) > 1
    )
      continue;
    if (
      !scene.userData.signBlockers?.some(
        (box) =>
          box.min.y < 3 &&
          sight.intersectBox(box, hit) &&
          hit.distanceToSquared(sight.origin) < (distance - 0.025) ** 2,
      )
    )
      return true;
  }
  return false;
}
export function caption(scene) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 120;
  const map = new T.CanvasTexture(canvas);
  const bubble = new T.Sprite(
    new T.SpriteMaterial({
      map,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    }),
  );
  bubble.renderOrder = 10000;
  bubble.visible = false;
  scene.add(bubble);
  let key, voiced;
  return (
    a,
    id,
    line,
    camera,
    seated = false,
    greeting = false,
    shopTalk = false,
  ) => {
    bubble.visible = false;
    if (!a) return;
    const p = a.sprite.position,
      d = camera.position.distanceTo(p);
    const page =
      pages[
        greeting
          ? 3 + Math.floor(id / 32)
          : id >= 64
            ? 7 + Math.floor((id - 64) / 32)
            : seated
              ? 2
              : Math.floor(id / 32)
      ];
    if (d > 10 || !page.naturalWidth) return;
    const tile = pages.indexOf(page) * 128 + (id % 32) * 4 + line;
    if (voiced !== tile && !(greeting && (id === 8 || id === 24)))
      speech(p, a.sprite.userData.resident ?? a.sprite.userData.owner ?? 0);
    voiced = tile;
    if (!speakerVisible(scene, a.sprite, camera)) return;
    if (key !== tile) {
      const c = canvas.getContext("2d");
      c.clearRect(0, 0, 512, 120);
      c.drawImage(page, line * 512, (id % 32) * 120, 512, 120, 0, 0, 512, 120);
      map.needsUpdate = true;
      key = tile;
    }
    bubble.visible = true;
    bubble.position.set(
      p.x,
      greeting || shopTalk
        ? p.y + a.sprite.scale.y * 0.5 + 0.22
        : seated
          ? 1.94
          : a.height + 0.42,
      p.z,
    );
    const w = T.MathUtils.clamp(d * 0.39, 1.15, 2.2);
    bubble.scale.set(w, (w * 120) / 512, 1);
  };
}
// Event-specific lines use the page following the two trade pages.
export function serviceVoices(scene) {
  const draws = [12, 12, 8, 8, 8, 8, 12, 8, 12, 8, 4].map((n) =>
    deck(n, Math.random),
  );
  const start = [0, 12, 24, 32, 40, 48, 56, 68, 76, 88, 120];
  const skyLines = Array.from({ length: 6 }, () => deck(4, Math.random));
  const active = new Map(),
    free = [];
  let eye;
  function speak(sprite, role, delay = 0) {
    if (!sprite || !eye || sprite.position.distanceToSquared(eye) > 100) return;
    enqueue(sprite, start[role] + draws[role](), delay);
  }
  function enqueue(sprite, id, delay) {
    const say = active.get(sprite)?.say ?? free.pop() ?? caption(scene);
    active.set(sprite, { say, id, time: -delay });
  }
  return {
    speak,
    describeSky(sprite, display) {
      if (display.plan) return speak(sprite, 10);
      // The sky page follows the 128 service and 128 open mic lines.
      const row = display.variant;
      enqueue(sprite, 256 + row * 4 + skyLines[row](), 0);
    },
    update(camera, dt) {
      eye = camera.position;
      for (const [sprite, event] of active) {
        const { say, id } = event;
        event.time += dt;
        if (
          !sprite.visible ||
          sprite.userData.conversation ||
          sprite.userData.nextReply > performance.now() ||
          event.time > 1.72
        ) {
          say();
          free.push(say);
          active.delete(sprite);
        } else if (event.time >= 0)
          say(
            { sprite },
            192 + Math.floor(id / 4),
            id % 4,
            camera,
            false,
            false,
            true,
          );
        else say();
      }
    },
  };
}
export function streetTalk(scene, actors) {
  const say = caption(scene);
  let pair,
    t = -9,
    id;
  return (cam, dt) => {
    t += dt;
    if (t < 0) return;
    if (!pair) {
      const free = shuffle(
        actors.filter(
          (a) =>
            !a.sprite.userData.conversation &&
            !a.chat &&
            a.guest?.stage === "street" &&
            a.guest.goal !== "meet" &&
            a.wait <= 0 &&
            Math.min(
              Math.abs(a.x - 32 * Math.round(a.x / 32)),
              Math.abs(a.z - 16 - 32 * Math.round((a.z - 16) / 32)),
            ) < 2.2,
        ),
      );
      free.sort(
        (a, b) =>
          cam.position.distanceToSquared(a.sprite.position) -
          cam.position.distanceToSquared(b.sprite.position),
      );
      for (const a of free) {
        const b = free.find((b) => {
          const d = Math.hypot(a.x - b.x, a.z - b.z);
          return d > 1.1 && d < 2.45;
        });
        if (!b) continue;
        pair = [a, b];
        t = 0;
        id = exchange(pair);
        a.yaw = Math.atan2(b.x - a.x, b.z - a.z);
        b.yaw = a.yaw + Math.PI;
        a.chat = b.chat = true;
        break;
      }
      if (!pair) {
        t = -0.65;
        return;
      }
    }
    if (pair.some((a) => a.sprite.userData.conversation)) {
      say();
      pair.forEach((a) => (a.chat = false));
      pair = null;
      t = -25;
      return;
    }
    const line = id.line(t);
    if (line < 0) return say();
    if (line < 4) say(pair[line % 2], id.id, line, cam);
    else {
      say();
      pair.forEach((a) => (a.chat = false));
      pair = null;
      t = -25 - random() * 30;
    }
  };
}
