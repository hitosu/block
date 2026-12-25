import barText from "../dialogue/bar.txt";
import storyText from "../dialogue/stories.txt";
import petText from "../dialogue/petting.txt";
import rebootText from "../dialogue/reboot.txt";
import duelText from "../dialogue/duel.txt";
import flowerText from "../dialogue/flowers.txt";
import greetingsText from "../dialogue/greetings.txt";
import serviceText from "../dialogue/service.txt";
import skiesText from "../dialogue/skies.txt";
import micText from "../dialogue/mic.txt";
import streetText from "../dialogue/street.txt";
import scuffleText from "../dialogue/scuffle.txt";
import pairsText from "../dialogue/pairs.txt";
import tradesText from "../dialogue/trades.txt";
import cafeText from "../dialogue/cafe.txt";
import { speech } from "./sound.js";
import * as T from "three";
import { random, shuffle } from "./routes.js";

const rows = (text) =>
  text
    .trim()
    .split(/\r?\n/)
    .map((row) => row.split("|"));
export const thanks = flowerText.trim().split(/\r?\n/);
import resultsText from "../dialogue/results.txt";
const results = rows(resultsText);
const outcomes = [
  "true",
  "wobble",
  "clock",
  "eclipse",
  "dance",
  "miss",
  "fox",
  "lock",
  "radio",
  "static",
  "cut",
  "ink",
  "route",
  "wrong",
  "foam",
  "match",
  "mixed",
];
const draws = results.map((row) => deck(row.length, Math.random));
export function resultLine(name) {
  const index = outcomes.indexOf(name);
  return { row: 359 + index, line: draws[index]() };
}
import fittingText from "../dialogue/fitting.txt";
const fittingLines = rows(fittingText);
const bar = rows(barText);
const stories = rows(storyText);
const petLines = rows(petText);
const rebootLines = rows(rebootText);
export const gestures = ["Rock", "Paper", "Scissors"];
const duelLines = rows(duelText);
const greetings = rows(greetingsText),
  service = rows(serviceText),
  skies = rows(skiesText),
  mic = rows(micText),
  street = rows(streetText),
  scuffle = rows(scuffleText),
  pairLines = rows(pairsText),
  tradeLines = rows(tradesText),
  cafe = rows(cafeText);

// Preserve the simulation's row IDs, including the extended street pool.
export function dialogueLine(id, line, seated = false, greeting = false) {
  if (id >= 359) return results[id - 359][line];
  if (id >= 356) return fittingLines[id - 356][line];
  if (id >= 332) return bar[id - 332][line];
  if (id === "story") return stories[Math.floor(line / 7)][line % 7];
  if (id === "flowers") return thanks[line];
  if (greeting) return greetings[id][line];
  if (id >= 329) return petLines[id - 329][line];
  if (id === 328) return gestures[line] + "!";
  if (id === 327) return rebootLines[0][line];
  if (id >= 324) return duelLines[id - 324][line];
  if (id >= 320) return scuffle[id - 320][line];
  if (id >= 288) return street[id - 288 + 64][line];
  if (id >= 256) return skies[id - 256][line];
  if (id >= 224) return mic[id - 224][line];
  if (id >= 192) return service[id - 192][line];
  if (id >= 128) return tradeLines[id - 128][line];
  if (id >= 64) return pairLines[id - 64][line];
  return (seated ? cafe : street)[id][line];
}

export const bubbleWidths = [240, 368, 480, 704];
const width = bubbleWidths.at(-1),
  mid = width / 2;
export function drawCaption(c, text) {
  c.clearRect(0, 0, width, 120);
  c.font = "600 35px system-ui";
  const size = c.measureText(text).width + 48;
  const span = bubbleWidths.find((w) => w >= size) ?? width;
  const left = mid - span / 2 + 5,
    right = mid + span / 2 - 5;
  c.fillStyle = "#15162799";
  c.strokeStyle = "#ffbe9c";
  c.lineWidth = 3;
  c.lineJoin = "round";
  c.beginPath();
  c.moveTo(left + 31, 4);
  c.arcTo(right, 4, right, 96, 31);
  c.arcTo(right, 96, left, 96, 31);
  c.lineTo(mid + 20, 96);
  c.lineTo(mid, 117);
  c.lineTo(mid - 20, 96);
  c.arcTo(left, 96, left, 4, 31);
  c.arcTo(left, 4, right, 4, 31);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = "#fff6ea";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, mid, 50, span - 48);
  return span;
}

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
const drawStory = deck(stories.length, Math.random);
export const farewellPause = 3;
const bubbleTime = 2.8;
const drawBar = deck(bar.length, Math.random);
export function barConversation() {
  const row = drawBar();
  return timedLines(332 + row, bar[row], true);
}
export const seatedPause = () => 1.8 + Math.random() * 2.4;

export function storytelling(invited) {
  let next = 2,
    start = -Infinity;
  return {
    advance(now) {
      start = now;
      if (invited && this.request == null && this.line == null) {
        this.request = joinRequest();
      } else {
        this.request = null;
        if (this.line == null || this.last) {
          this.line = drawStory() * 7;
          this.last = false;
        } else this.line++;
        this.last = this.line % 7 === 6;
      }
      this.done = false;
      next = this.last
        ? Infinity
        : now +
          bubbleTime +
          (this.request != null ? 1 + Math.random() : 3 + Math.random() * 3.5);
    },
    update(now) {
      if (now >= next) this.advance(now);
      this.done = this.last && now >= start + bubbleTime + farewellPause;
      return now < start + bubbleTime;
    },
  };
}
// Greeting rows 100 through 107 are reserved for new table companions.
const invitation = deck(32, Math.random);
export const joinRequest = () => 400 + invitation();
export const cafeDeck = deck(32),
  streetDeck = deck(street.length);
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
  const sizes = (specific ? pairLines : seated ? cafe : street)[id];
  // Extra street conversations occupy rows 288 onward.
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
  return timedLines(128 + row, tradeLines[row], false);
}
function timedLines(id, sizes, seated) {
  let t = seated ? 1.5 : 0;
  const windows = sizes.map((text) => {
    const start = t;
    const end = start + 1.32 + text.length * 0.052 + random() * 0.42;
    t = end + (seated ? seatedPause() : 0.22 + random() * 0.93);
    return [start, end];
  });
  return {
    id,
    duration: windows.at(-1)[1],
    line(time) {
      if (time >= this.duration) return 4;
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
  canvas.width = width;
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
  let key, voiced, span;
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
    if (!a) {
      voiced = undefined;
      return;
    }
    const p = a.sprite.position,
      d = camera.position.distanceTo(p);
    if (d > 10) return;
    const tile =
      typeof id === "string"
        ? id + line
        : ((greeting ? 1024 : seated ? 512 : 0) + id) * 4 + line;
    if (!a.purring && voiced !== tile && !(greeting && (id === 8 || id === 24)))
      speech(p, a.sprite.userData.resident ?? a.sprite.userData.owner ?? 0);
    voiced = tile;
    if (!speakerVisible(scene, a.sprite, camera)) return;
    if (key !== tile) {
      const c = canvas.getContext("2d");
      span = drawCaption(c, dialogueLine(id, line, seated, greeting));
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
    bubble.scale.set((w * width) / 512, (w * 120) / 512, 1);
    if (greeting && id >= 356) {
      // Keep the visible part of the canvas inside the frame at a workbench.
      const p = bubble.position.applyMatrix4(camera.matrixWorldInverse);
      const m = camera.projectionMatrix.elements;
      const x = Math.max(0, (-0.97 * p.z) / m[0] - (w * span) / 1024);
      p.x = T.MathUtils.clamp(p.x, -x, x);
      p.y = Math.min(p.y, (-0.97 * p.z) / m[5] - bubble.scale.y / 2);
      p.applyMatrix4(camera.matrixWorld);
    }
  };
}
// Event-specific lines begin at row 192.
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
      // Sky commentary begins at row 256.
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
            !a.shelter &&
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
    if (line < 0 || (line === 4 && t < id.duration + farewellPause))
      return say();
    if (line < 4) say(pair[line % 2], id.id, line, cam);
    else {
      say();
      pair.forEach((a) => (a.chat = false));
      pair = null;
      t = -25 - random() * 30;
    }
  };
}
