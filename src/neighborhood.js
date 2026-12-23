import { tryDemo } from "./showpieces.js";
import { pullPrint } from "./workshops.js";
import { cue } from "./records.js";
import { activate } from "./exhibits.js";
import { projectionVisible } from "./planetarium.js";
import { connect, lane, random, shuffle, choose } from "./routes.js";
import { soundEvent } from "./sound.js";

// Include the pavement immediately in front of a counter, but never the
// adjacent unit, the room behind it or the opposite side of the street.
export function shopAt(shops, player) {
  return shops.find(({ entry, normal, frontage, kind }) => {
    const x = player.x - entry.x,
      z = player.z - entry.z;
    const depth = -x * normal.x - z * normal.z;
    return (
      depth >= -1.5 &&
      depth < (kind === "cafe" ? 3.66 : 3) &&
      Math.abs(x * normal.z - z * normal.x) < (frontage ?? 7.33) / 2
    );
  });
}

// A rush needs overlapping arrival times, not just a shared destination.
// Use walking distance along the street network, including turns.
function eta(v, destination) {
  let from = [v.a.x, v.a.z],
    distance = 0;
  for (const to of connect(from, destination)) {
    distance += Math.hypot(to[0] - from[0], to[1] - from[1]);
    from = to;
  }
  return distance / v.a.speed;
}

export function rushHours(stalls, visitors, visit, first) {
  let previous = first,
    remaining = 32;
  return (dt, camera) => {
    remaining -= dt;
    if (remaining > 0) return;
    remaining = 6;
    const free = visitors.filter(
      (v) =>
        v.stage === "street" &&
        !v.group &&
        ["shopping", "takeout"].includes(v.goal) &&
        !v.pickupOrder &&
        !v.a.chat &&
        !v.a.sprite.userData.conversation &&
        !v.rush &&
        !v.invited,
    );
    if (free.length < 3) return;
    let best,
      score = Infinity;
    for (const shop of stalls) {
      if (shop === previous || shop.queue?.length) continue;
      const destination = lane(shop);
      const walkers = free
        .map((v) => ({ v, t: eta(v, destination) }))
        .filter((o) => o.t < 32)
        .sort((a, b) => a.t - b.t);
      for (let i = 0; i + 2 < walkers.length; i++) {
        const wave = walkers
          .slice(i, i + 4)
          .filter((o) => o.t - walkers[i].t < 8);
        if (wave.length < 3) continue;
        const cost =
          shop.entry.distanceTo(camera.position) +
          wave.at(-1).t * 0.55 -
          wave.length * 6 +
          random() * 6;
        if (cost < score) {
          best = { shop, wave };
          score = cost;
        }
      }
    }
    if (!best) return;
    previous = best.shop;
    remaining = 44 + random() * 22;
    for (const { v } of best.wave) {
      visit(v, previous);
      v.rush = true;
    }
  };
}

const activities = {
  comedy: "watch",
  dance: "watch",
  movie: "watch",
  keys: "listen",
  record: "listen",
  books: "browse",
  gallery: "browse",
  flower: "browse",
  camera: "browse",
  arcade: "play",
};

// Stops use shop-local coordinates relative to the opening. Keep the
// center aisle open and give each watcher a separate standing position.
export function startActivity(v) {
  const s = v.stop,
    type = s.display ? "watch" : activities[s.kind];
  if (!type) return false;
  const crowd = (s.audience ??= new Map());
  const spot = (
    s.mic?.comic || s.mic?.player
      ? [-1, 1]
      : s.cabinets
        ? shuffle(s.cabinets.map((_, i) => i))
        : [0, -1, 1]
  ).find((i) => ![...crowd.values()].includes(i));
  if (spot === undefined) return false;
  crowd.set(v, spot);
  const { normal: n, entry: p } = s;
  const side = spot || choose([-1, 1]);
  const node = (x, d, seconds, look) => [
    p.x + n.z * x - n.x * d,
    p.z - n.x * x - n.z * d,
    seconds,
    Math.atan2(-n.x + n.z * look, -n.z - n.x * look),
  ];
  v.stage = type;
  v.nodes = [node(spot * 0.75, -0.55, 0, 0)];
  if (s.mic) {
    const target = node(
      spot ? spot * 0.9 : s.mic.performerX,
      spot ? 0.08 : 1.76,
      spot ? 19 + Math.random() * 10 : 18.3,
      -spot * 0.52,
    );
    if (!spot) {
      v.nodes[0] = node(s.mic.performerX, -0.55, 0, 0);
      target[3] += Math.PI;
    }
    v.nodes.push(target);
  } else if (type === "browse") {
    const span = s.displaySpan;
    for (const dir of crowd.size === 1 ? [side, -side] : [side]) {
      v.nodes.push(
        node(dir * span, 0.45, 2 + random() * 2, 3 * dir),
        node(dir * span, 1.17, 3 + random() * 4, 2 * dir),
      );
    }
  } else if (type === "play") {
    const c = s.cabinets[spot];
    v.nodes = [
      node(c.u, -0.55, 0, 0),
      node(c.u, c.depth - 1.03, 7 + random() * 7, -Math.tan(c.angle)),
    ];
  } else {
    v.nodes.push(
      node(
        spot * 0.83,
        0.15 + Math.abs(spot) * 0.36,
        9 + random() * 12,
        -spot * 0.4,
      ),
    );
  }
  return true;
}
export function watchProjection(v, dt, scene, camera) {
  if (v.stage !== "watch" || v.a.wait <= 0 || v.switchIn == null) return;
  if ((v.switchIn -= dt) > 0) return;
  const s = v.stop;
  if (s?.exhibit !== 0 || !s.audience?.has(v)) return;
  // Give the astronomer time to finish responding to the previous change.
  if (performance.now() - s.display.since < 2200) return;
  activate(
    s,
    v.a.sprite,
    undefined,
    projectionVisible(scene, camera, s.display.point),
  );
  delete v.switchIn;
}
export function activityStop(v) {
  if (!v.stop?.audience?.has(v)) return false;
  const [, , seconds, yaw] = v.nodes.shift();
  if (seconds) {
    v.a.yaw = yaw;
    v.a.wait = seconds;
    if (v.stop.mic && v.stop.audience.get(v) === 0) v.stop.mic.start(v);
    if (v.stop.exhibit === 0) v.switchIn = 1.5 + Math.random() * 1.5;
    else if (v.stop.display) activate(v.stop, v.a.sprite);
    if (v.stop.demo) tryDemo(v.stop);
    if (v.stop.press) pullPrint(v.stop);
    if (v.stop.vinyl) {
      if (performance.now() >= v.stop.vinyl.until) cue(v.stop.vinyl);
    } else if (v.stage === "listen" && !v.stop.demo?.guitars)
      soundEvent(v.stop.host, "melody");
    if (v.stage === "play") v.beep = 0;
    // Stay on this point until the timer runs out.
    v.nodes.unshift([v.a.x, v.a.z, 0, yaw]);
  }
  if (!v.nodes.length) {
    const spot = v.stop.audience.get(v);
    // Do not release the last listener until another has actually arrived.
    if (
      spot &&
      (v.stop.mic?.player || v.stop.mic?.comic) &&
      ![...v.stop.audience].some(
        ([other, place]) => place && other !== v && other.a.wait > 0,
      )
    ) {
      v.a.wait = 1;
      v.nodes.push([v.a.x, v.a.z, 0, yaw]);
      return true;
    }
    const u =
      v.stop.mic && !spot ? v.stop.mic.performerX : v.stop.cabinets?.[spot].u;
    delete v.switchIn;
    v.stop.audience.delete(v);
    const { entry: p, normal: n } = v.stop;
    v.stage = "leaving";
    v.nodes = [
      [p.x + n.z * (u ?? 0), p.z - n.x * (u ?? 0)],
      [
        p.x + n.x * 0.85 + n.z * (u ?? spot * 0.68),
        p.z + n.z * 0.85 - n.x * (u ?? spot * 0.68),
      ],
    ];
  }
  return true;
}
