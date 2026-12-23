import * as T from "three";
import dust from "./assets/scuffle.png";
import { soundEvent } from "./sound.js";
import { caption, deck } from "./dialogue.js";

const duration = 6.6;
const faceOff = 2;
// Walking cats use 79% of standing height. Dust fills about 89% of its cell.
const puffSize = (0.54 * 0.79 * 1.3) / 0.89;

// Zigzag along the approach, leaving room to run back in opposite directions.
function tumble(pair, origin, distance, rng) {
  const along = new T.Vector3(
    pair[0].x - pair[1].x,
    0,
    pair[0].z - pair[1].z,
  ).normalize();
  const across = new T.Vector3(-along.z, 0, along.x);
  const from = origin.clone(),
    to = origin.clone();
  let start = 0,
    end = 0,
    side = 1,
    voice = 1;
  const cues = ["swat", "hiss", "swat", "fightMeow"];
  return (t, position) => {
    const launch = t >= end;
    while (t >= end) {
      from.copy(to);
      start = end;
      end += 0.23 + rng() * 0.34;
      if (rng() < 0.76) side *= -1;
      to.copy(origin)
        .addScaledVector(
          along,
          side * Math.min(1.2, distance * 0.32) * (0.25 + rng() * 0.75),
        )
        .addScaledVector(across, (rng() - 0.5) * 0.82);
    }
    const u = T.MathUtils.smoothstep(t, start, end);
    position.lerpVectors(from, to, u);
    position.y += 0.08 * Math.sin(Math.PI * u);
    if (launch && t < duration - 0.32) {
      // One accent per leap, with a breath between volleys.
      if (!cues.length) {
        cues.push("swat", null, "swat");
        if (rng() < 0.5) cues.push("hiss", "swat", "fightMeow");
        else cues.push("fightMeow", "swat", "hiss");
      }
      const cue = cues.pop();
      if (cue === "fightMeow") voice = 1 - voice;
      if (cue) soundEvent(position, cue, pair[voice].sprite);
    }
    for (const cat of pair) {
      const spread = 1 - 0.6 * T.MathUtils.smoothstep(t, 0, 0.15);
      cat.x = position.x + (cat.scuffleStop[0] - origin.x) * spread;
      cat.z = position.z + (cat.scuffleStop[1] - origin.z) * spread;
    }
  };
}

// Keep both detours in one open street. The midpoint and the retreat
// then stay on pavement even at the outer edge of the block.
function lane(a, b) {
  for (const axis of ["x", "z"]) {
    const offset = axis === "x" ? 0 : 16;
    const center = offset + 32 * Math.round((a[axis] - offset) / 32);
    if (Math.max(Math.abs(a[axis] - center), Math.abs(b[axis] - center)) < 2.4)
      return true;
  }
  return false;
}

function puff(scene) {
  const map = new T.TextureLoader().load(dust);
  map.colorSpace = T.SRGBColorSpace;
  map.repeat.set(1 / 3, 1 / 3);
  const cloud = new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false }));
  cloud.name = "Cat scuffle";
  cloud.visible = false;
  scene.add(cloud);
  function draw(t) {
    const frame = Math.floor(t * 12) % 9;
    map.offset.set((frame % 3) / 3, (2 - Math.floor(frame / 3)) / 3);
  }
  return { cloud, draw };
}

export function catScuffles(scene, cats, rng = Math.random) {
  const { cloud, draw } = puff(scene);
  let cooldown = 20,
    pair,
    move,
    age = 0;
  return (dt) => {
    if (!pair) {
      if ((cooldown -= dt) > 0) return;
      cooldown = 6;
      if (rng() > 0.35) return;
      const free = cats.filter(
        (a) =>
          a.wait <= 0 &&
          !a.h &&
          !a.route[a.next].retreat &&
          !a.route.stolen &&
          !a.route.destination?.mic &&
          !a.sprite.userData.conversation &&
          !a.route[a.next][4] &&
          !a.route[a.next - 1]?.[4],
      );
      let best = 34;
      for (const [i, a] of free.entries())
        for (const b of free.slice(i + 1)) {
          const d = Math.hypot(a.x - b.x, a.z - b.z);
          if (d > 1.6 && d < best && lane(a, b)) {
            pair = [a, b];
            best = d;
          }
        }
      if (!pair) return;
      const [a, b] = pair,
        x = (a.x + b.x) / 2,
        z = (a.z + b.z) / 2;
      cloud.position.set(x, puffSize * 0.47, z);
      move = tumble(pair, cloud.position.clone(), best, rng);
      pair.forEach((cat) => {
        const dx = ((cat.x - x) * 2) / best,
          dz = ((cat.z - z) * 2) / best;
        const nose = (cat.height ?? 0.52) * 0.79 * 0.74;
        const stop = [
          x + dx * nose,
          z + dz * nose,
          Infinity,
          Math.atan2(-dx, -dz),
        ];
        const back = [cat.x, cat.z];
        back.retreat = true;
        cat.route.splice(cat.next, 0, stop, back);
        cat.scuffleStop = stop;
      });
      age = null;
    }
    if (!pair.every((a) => a.route[a.next - 1] === a.scuffleStop)) return;
    if (age === null) {
      age = -faceOff;
      for (const cat of pair)
        soundEvent(cat.sprite.position, "yowl", cat.sprite);
    } else age += dt;
    if (age < 0) {
      for (const cat of pair) cat.sprite.userData.action = "yowl";
      return;
    }
    cloud.visible = age < duration;
    if (cloud.visible) {
      move(Math.min(age, duration - 0.16), cloud.position);
      draw(age);
      cloud.scale.setScalar(
        puffSize *
          (1 + 0.04 * Math.sin(age * 37)) *
          Math.min(1, age * 8, (duration - age) * 8),
      );
      for (const a of pair) {
        a.sprite.userData.action = "scuffle";
        if (age > 0.12 && age < duration - 0.12) a.sprite.visible = false;
      }
      return cloud.position;
    }
    for (const a of pair) {
      a.wait = 0;
      delete a.scuffleStop;
    }
    pair = null;
    cooldown = 45 + rng() * 40;
  };
}

// Borrow the street conversation pause so crowds, couriers and doors
// leave each spectator's original route intact.
export function fightAudience(scene, walkers, rng = Math.random) {
  const say = caption(scene),
    line = deck(16, rng);
  const watching = new Set(),
    sight = new T.Ray(),
    hit = new T.Vector3();
  let scan = 0,
    nextLine = 0.55,
    speaker,
    remark,
    remaining;
  const distance = (a) => a.sprite.position.distanceToSquared(sight.origin);
  function clear(a) {
    const eye = a.sprite.position;
    sight.direction.subVectors(eye, sight.origin).normalize();
    return !scene.userData.signBlockers?.some(
      (box) =>
        sight.intersectBox(box, hit) &&
        hit.distanceToSquared(sight.origin) < distance(a),
    );
  }
  return (point, camera, dt) => {
    if (point) sight.origin.copy(point);
    for (const a of watching) {
      if (
        !point ||
        a.sprite.userData.conversation ||
        distance(a) > 49 ||
        !clear(a)
      ) {
        a.chat = false;
        watching.delete(a);
      }
    }
    if (!point) {
      if (speaker) say();
      speaker = null;
      scan = 0;
      nextLine = 0.55;
      return;
    }
    if ((scan -= dt) <= 0 && watching.size < 3) {
      scan = 0.4;
      const near = walkers
        .filter(
          (a) =>
            a.streetWalking &&
            !a.chat &&
            !a.transit &&
            !a.wait &&
            !a.sprite.userData.conversation &&
            !a.buying &&
            !a.guest?.group &&
            !a.guest?.rush &&
            !a.guest?.pickupOrder &&
            a.guest?.goal !== "meet" &&
            distance(a) < 25 &&
            distance(a) > 1 &&
            clear(a),
        )
        .sort((a, b) => distance(a) - distance(b));
      for (const a of near.slice(0, 3 - watching.size)) {
        watching.add(a);
        a.chat = "scuffle";
      }
    }
    for (const a of watching) a.yaw = Math.atan2(point.x - a.x, point.z - a.z);
    if (watching.size && (nextLine -= dt) <= 0) {
      nextLine = 2.8 + rng() * 1.1;
      if (rng() < 0.65) {
        speaker = [...watching][Math.floor(rng() * watching.size)];
        remark = line();
        remaining = 2.4;
      }
    }
    if (!speaker) return;
    if (!watching.has(speaker) || (remaining -= dt) <= 0) {
      say();
      speaker = null;
    } else say(speaker, 320 + Math.floor(remark / 4), remark % 4, camera);
  };
}
