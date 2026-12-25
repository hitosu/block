import { connect } from "./routes.js";

// Fixed service and seating waypoints remain reserved. Steer between them
// on the pavement, where walkers can actually change lanes.
const gap = 0.6;
export function passable(from, x, z, walkers) {
  return walkers.every(({ sprite, guest }) => {
    if (guest?.stage === "meal" || !sprite.visible) return true;
    const p = sprite.position;
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    return d >= gap * gap || d >= (p.x - from.x) ** 2 + (p.z - from.z) ** 2;
  });
}
// The customer at the counter counts towards capacity. The fifth spot
// is only a place to notice a full queue, never a reserved position.
export const queueLimit = 4;
export function queueFull(shop) {
  return shop.queue?.length >= queueLimit;
}
export function joinQueue(v) {
  const q = v.stop.queue;
  if (queueFull(v.stop)) return false;
  q.push(v);
  v.stage = "queue";
  v.elapsed = 0;
  return true;
}
export function queueSpot(shop, index) {
  const { entry: p, normal: n } = shop;
  const depth = index * 0.94 - (shop.chair ? 0.34 : 0.78);
  return [p.x + n.x * depth, p.z + n.z * depth];
}

// Segment vs. the same body-padded boxes used for street collisions.
function clearPath(a, [x, z], walls) {
  const dx = x - a.x,
    dz = z - a.z;
  for (const [l, r, b, t] of walls) {
    if (
      Math.max(a.x, x) < l ||
      Math.min(a.x, x) > r ||
      Math.max(a.z, z) < b ||
      Math.min(a.z, z) > t
    )
      continue;
    if (!dx || !dz) return false;
    const x1 = (l - a.x) / dx,
      x2 = (r - a.x) / dx,
      z1 = (b - a.z) / dz,
      z2 = (t - a.z) / dz;
    if (
      Math.max(Math.min(x1, x2), Math.min(z1, z2)) <=
      Math.min(Math.max(x1, x2), Math.max(z1, z2))
    )
      return false;
  }
  return true;
}
// Project onto the street for routing only. A walker stepping out can
// merge diagonally instead of visiting the perpendicular projection first.
export function streetRoute(start, end, walls) {
  const [x, z] = start;
  const dx = x - 32 * Math.round(x / 32),
    dz = z - 16 - 32 * Math.round((z - 16) / 32);
  if (Math.min(Math.abs(dx), Math.abs(dz)) < 1.85)
    return [start, ...connect(start, end)];
  const lane =
    Math.abs(dx) < Math.abs(dz)
      ? [x - dx + Math.sign(dx) * 1.15, z]
      : [x, z - dz + Math.sign(dz) * 1.15];
  const path = connect(lane, end);
  const [u, v] = path[0];
  const length = Math.hypot(u - lane[0], v - lane[1]);
  const from = { x, z };
  // Join within the first few metres so a long route cannot graze the
  // frontage, and retain the straight exit if a fixture blocks the turn.
  for (const reach of [6, 3, 1.5]) {
    const k = length > reach ? reach / length : 1;
    const join = [lane[0] + (u - lane[0]) * k, lane[1] + (v - lane[1]) * k];
    if (!clearPath(from, join, walls)) continue;
    if (k === 1) return [start, ...path];
    return [start, join, ...path];
  }
  return [start, lane, ...path];
}
export function shopApproach(v, walls) {
  const { stop: s, a } = v;
  if (!s || v.goal === "meet") return;
  const count = s.queue?.length ?? 0;
  if (v.approach && count === v.lineSize) return v.approach;
  if (!v.approach && Math.hypot(a.x - s.entry.x, a.z - s.entry.z) > 8) return;
  const target = v.group ? v.path[0] : queueSpot(s, Math.max(2, count));
  if (!v.approach && !clearPath(a, target, walls)) return;
  v.lineSize = count;
  v.approach = target;
  a.next = a.route.length - 1;
  return target;
}
// A rain stop is a detour. Keep the route, its current node and the
// original destination intact while walking to and from the awning.
export function rainStops(shops, walkers, walls) {
  const slots = [];
  for (const shop of shops) {
    if (!shop.awning) continue;
    const { origin, normal: n, entry } = shop;
    for (const u of [-2.56, -1.43, 1.43, 2.56]) {
      const x = origin.x + n.z * u + n.x * 0.73;
      const z = origin.z - n.x * u + n.z * 0.73;
      if (
        Math.abs(x) > 34 ||
        Math.abs(z) > 50 ||
        Math.hypot(x - entry.x, z - entry.z) < 1.25 ||
        (shop.entrance &&
          Math.hypot(x - shop.entrance.point[0], z - shop.entrance.point[1]) <
            1.1) ||
        !clearPath({ x, z }, [x + n.x, z + n.z], walls)
      )
        continue;
      slots.push({ point: [x, z], yaw: Math.atan2(n.x, n.z) });
    }
  }
  return (a, rain, dt, player) => {
    let stop = a.shelter;
    if (stop) {
      const d = Math.hypot(a.x - stop.target[0], a.z - stop.target[1]);
      stop.elapsed += dt;
      if (stop.returning) {
        if (d < 0.56 || stop.elapsed > 6) return (a.shelter = null);
      } else {
        if (d < 0.12) stop.waiting = true;
        if (rain < 0.68 || (!stop.waiting && stop.elapsed > 7)) {
          stop.slot.busy = false;
          stop.target = stop.resume;
          stop.returning = true;
          stop.waiting = false;
          stop.elapsed = 0;
        }
      }
      return stop;
    }
    if (rain < 0.68) {
      a.rainDelay = undefined;
      return;
    }
    const v = a.guest;
    if (
      rain < 0.82 ||
      a.transit ||
      a.wait > 0 ||
      a.chat ||
      a.sprite.userData.conversation ||
      a.carry > 0 ||
      a.buying ||
      (v &&
        (v.stage !== "street" ||
          v.group ||
          v.approach ||
          v.invited ||
          v.rush ||
          v.pickupOrder ||
          !["shopping", "takeout"].includes(v.goal)))
    )
      return;
    a.rainDelay ??= 0.15 + Math.random() * 2.4;
    if ((a.rainDelay -= dt) > 0) return;
    a.rainDelay = 0.8;
    let best,
      distance = 8;
    for (const slot of slots) {
      if (slot.busy) continue;
      const [x, z] = slot.point;
      const d = Math.hypot(x - a.x, z - a.z);
      if (
        d >= distance ||
        Math.hypot(x - player.x, z - player.z) < 0.85 ||
        !clearPath(a, slot.point, walls) ||
        walkers.some((b) => a !== b && Math.hypot(x - b.x, z - b.z) < 0.75)
      )
        continue;
      best = slot;
      distance = d;
    }
    if (!best) return;
    best.busy = true;
    a.rainDelay = Infinity;
    return (a.shelter = {
      slot: best,
      target: best.point,
      resume: [a.x, a.z],
      elapsed: 0,
    });
  };
}

// Change course over metres traveled, never per frame or while standing still.
export function walkingOffset(a, target, rng = Math.random) {
  const pick = () => 0.15 + rng() * 1.95;
  let lane = a.laneChoice;
  if (lane?.target !== target || a.pace >= lane.end) {
    const start = a.pace;
    lane = a.laneChoice = {
      target,
      from: lane?.target === target ? lane.to : pick(),
      to: pick(),
      start,
      end: start + 6 + rng() * 8,
    };
  }
  const u = (a.pace - lane.start) / (lane.end - lane.start);
  return lane.from + (lane.to - lane.from) * u * u * (3 - 2 * u);
}

export function walk(a, walkers, player, walls, dx, dz, step, dist) {
  const approach = a.shelter?.target ?? a.guest?.approach,
    target = approach ?? a.route[a.next],
    fullStep = step,
    dt = step / a.speed;
  const [ox, oz] = a.route[a.next - 1] ?? [a.x, a.z];
  const vx = target[0] - ox,
    vz = target[1] - oz;
  const length = Math.hypot(vx, vz);
  const forwardX = dx / dist,
    forwardZ = dz / dist;
  let yaw = Math.atan2(dx, dz);
  let side = 0,
    nearest = 1.52;
  const nearby = [];
  function watch(b) {
    const x = b.x - a.x,
      z = b.z - a.z;
    if (x * x + z * z > 6.25) return;
    nearby.push(b);
    const ahead = x * forwardX + z * forwardZ;
    const lateral = x * forwardZ - z * forwardX;
    if (ahead > 0 && ahead < nearest && Math.abs(lateral) < 0.68) {
      nearest = ahead;
      side = lateral > 0.09 ? -1 : 1;
    }
  }
  watch(player);
  for (const b of walkers) if (b !== a && b.guest?.stage !== "meal") watch(b);

  // Steer in the fixed frame of this street segment. A moving bearing to
  // the destination would change the apparent passing side on every step.
  if (a.passing?.target !== target) a.passing = null;
  const cruising =
    !approach && length > 5 && dist > 1.25 && dx * vx + dz * vz > 0;
  if (cruising) {
    const fx = vx / length,
      fz = vz / length;
    const lateral = (x, z) => x * fz - z * fx;
    const cross = lateral(a.x - ox, a.z - oz);
    const along = dx * fx + dz * fz;
    const taper = Math.min(1, Math.max(0, (along - 1.25) / 3));
    const preferred = walkingOffset(a, target) * taper;
    const lane = Math.min(
      preferred,
      Math.max(
        0,
        Math.abs(fz) > 0.9
          ? 33.65 - ox * Math.sign(fz)
          : 49.65 + oz * Math.sign(fx),
      ),
    );
    const ahead = (b) => (b.x - a.x) * fx + (b.z - a.z) * fz;
    const offset = (b) => lateral(b.x - a.x, b.z - a.z);
    const leader = a.passing?.who;
    if (
      leader &&
      (!nearby.includes(leader) ||
        ahead(leader) < -0.95 ||
        Math.abs(offset(leader)) > 1.65)
    )
      a.passing = null;
    if (!a.passing && along > 2) {
      let closest = 2.2;
      for (const b of nearby) {
        const distance = ahead(b);
        if (distance <= 0 || distance >= closest || Math.abs(offset(b)) > 0.76)
          continue;
        // The overtaken walker keeps their line until the other is clear.
        if (b.passing?.who === a && Math.cos(b.yaw - yaw) > 0.6) continue;
        if (
          b.streetWalking &&
          b.speed > a.speed &&
          Math.cos(b.yaw - yaw) > 0.95 &&
          distance > 0.9
        )
          continue;
        closest = distance;
        let sign = offset(b) > 0.08 ? -1 : 1;
        const limit = (x, z) => Math.abs(x) > 33.85 || Math.abs(z) > 49.85;
        if (limit(b.x + sign * fz * 0.9, b.z - sign * fx * 0.9)) sign = -sign;
        // A crossing walker must not drag us down their street.
        const parallel =
          b !== player && Math.abs(Math.cos(b.yaw - Math.atan2(fx, fz))) > 0.78;
        a.passing = { target, who: b, sign, parallel, line: cross + offset(b) };
      }
    }
    let drift = lane - cross;
    if (a.passing) {
      const { who, sign } = a.passing;
      side = sign;
      // Hold a full shoulder of clearance even when the centres line up.
      const line = a.passing.parallel ? cross + offset(who) : a.passing.line;
      const bypass = Math.max(-2.1, Math.min(2.1, line + sign * 0.88));
      drift = sign * Math.max(sign * drift, sign * (bypass - cross));
      const following =
        who !== player && who.streetWalking && Math.cos(who.yaw - yaw) > 0.4;
      if (following && Math.abs(offset(who)) < 0.68 && ahead(who) > 0) {
        // Ease off before contact, including when the leader is also
        // moving sideways and only part of their stride goes forward.
        const room = Math.hypot(who.x - a.x, who.z - a.z) - 0.86;
        const pace = Math.max(
          0.35 * who.speed,
          who.speed + room * (room < 0 ? 2.1 : 0.85),
        );
        step *= Math.min(1, pace / a.speed);
      }
    }
    const steer = Math.max(-1.1, Math.min(1.1, drift * 1.2));
    const desired = Math.atan(steer);
    if (a.laneTarget !== target) {
      a.laneTarget = target;
      a.steer = desired;
    }
    const turn = (2.8 * step) / a.speed;
    a.steer += Math.max(-turn, Math.min(turn, desired - a.steer));
    yaw = Math.atan2(fx, fz) + a.steer;
    if (along < 1.25) yaw = Math.atan2(dx, dz);
  } else a.passing = null;
  function tryStep(angle) {
    const x = a.x + step * Math.sin(yaw + angle),
      z = a.z + step * Math.cos(yaw + angle);
    for (const b of nearby) {
      const d = (x - b.x) ** 2 + (z - b.z) ** 2;
      if (d < gap * gap && d < (a.x - b.x) ** 2 + (a.z - b.z) ** 2)
        return false;
    }
    const road = Math.min(
      Math.abs(x - Math.round(x / 32) * 32),
      Math.abs(z - 16 - Math.round((z - 16) / 32) * 32),
    );
    if (road > 4.98 && Math.abs(x) < 32 && Math.abs(z) < 48) return false;
    if (
      (angle || a.passing || approach) &&
      (Math.abs(x) > 34 ||
        Math.abs(z) > 50 ||
        road > 4.5 ||
        (road > 2.9 &&
          walls.some(([l, r, b, t]) => x > l && x < r && z > b && z < t)))
    )
      return false;
    a.blocked = 0;
    a.x = x;
    a.z = z;
    a.yaw = yaw + angle;
    a.pace += step;
    return true;
  }
  if (
    !cruising &&
    side &&
    dist > 1 &&
    tryStep(side * Math.min(1.12, (1.56 - nearest) * 1.28))
  )
    return true;
  if (tryStep(0)) return true;
  if (a.passing) {
    for (const angle of [0.38, 0.72, 1.15, -0.72, -1.15]) {
      if (tryStep(side * angle)) return true;
    }
    // No space to pass. Follow instead of alternating left and right.
    yaw = Math.atan2(dx, dz);
    step = Math.min(step, Math.max(0, nearest - 0.64));
    if (step > 0 && tryStep(0)) return true;
    // In a crowd a clear path may require a step perpendicular to the
    // route. Wait briefly before yielding so followers don't oscillate.
    a.blocked = (a.blocked ?? 0) + dt;
    if (a.blocked > 0.45) {
      step = fullStep;
      for (const angle of [1.58, -1.58, 2, -2]) {
        if (tryStep(side * angle)) {
          a.passing = null;
          return true;
        }
      }
    }
    return false;
  }
  for (const angle of [0.72, -0.72, 1.2, -1.2, 1.58, -1.58, 2, -2])
    if (tryStep((side || 1) * angle)) return true;
  return false;
}
