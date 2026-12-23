import { walk } from "../src/footTraffic.js";
import assert from "node:assert/strict";
const player = { x: 24, z: 30 };
function actor(identity, z, speed, goal = 45) {
  return {
    identity,
    x: 0,
    z,
    pace: 0,
    speed,
    route: [
      [0, z],
      [0, goal],
    ],
    next: 1,
    streetWalking: true,
    yaw: goal > z ? 0 : Math.PI,
  };
}
function run(pair, dt) {
  let min = Infinity,
    turn = 0;
  for (let t = 0; t < 13; t += dt) {
    for (const a of pair) {
      const [x, z] = a.route[1],
        dx = x - a.x,
        dz = z - a.z,
        dist = Math.hypot(dx, dz);
      const prior = a.yaw;
      a.streetWalking = walk(a, pair, player, [], dx, dz, a.speed * dt, dist);
      if (t > 0)
        turn = Math.max(turn, Math.acos(Math.min(1, Math.cos(a.yaw - prior))));
      min = Math.min(
        min,
        Math.hypot(pair[0].x - pair[1].x, pair[0].z - pair[1].z),
      );
    }
  }
  assert.ok(pair.every((a) => a.pace > 10));
  assert.ok(min >= 0.6);
  assert.ok(turn < 0.4);
}
for (const dt of [1 / 60, 0.12]) {
  const line = [actor(0, 1, 0.98), actor(11, 0, 1.46)];
  run(line, dt);
  assert.ok(line[1].z > line[0].z + 2);
  run([actor(8, 0, 1.23), actor(2, 8, 1.33, -40)], dt);
}

// Every pair of preferred lanes, from shoulder-to-shoulder to catching up.
for (let i = 0; i < 11; i++)
  for (let j = 0; j < 11; j++)
    for (const spacing of [0.61, 1.3, 3])
      for (const speed of [1.12, 1.65]) {
        run([actor(i, spacing, 1.1), actor(j + 11, 0, speed)], 1 / 30);
      }
