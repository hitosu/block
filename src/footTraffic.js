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
export function walk(a, walkers, player, walls, dx, dz, step, dist) {
  const target = a.route[a.next],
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
  const cruising = length > 5 && dist > 1.25 && dx * vx + dz * vz > 0;
  if (cruising) {
    const fx = vx / length,
      fz = vz / length;
    const lateral = (x, z) => x * fz - z * fx;
    const cross = lateral(a.x - ox, a.z - oz);
    const along = dx * fx + dz * fz;
    const taper = Math.min(1, Math.max(0, (along - 1.25) / 3));
    const preferred = (0.38 + ((a.identity * 7) % 11) * 0.092) * taper;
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
      (angle || a.passing) &&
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
