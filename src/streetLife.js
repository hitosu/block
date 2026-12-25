import { purchase } from "./counters.js";
import { lane, choose, random, connect } from "./routes.js";
import * as T from "three";
import drinks, { cells as labels, aspect } from "./assets/drinks.png";
import { catIds, feline, loadSprites } from "./cast.js";
import { streetRoute } from "./footTraffic.js";
import { walls } from "./district.js";
import { machines } from "./retail.js";
import { shops } from "./shops.js";
import * as cats from "./assets/cats.png";
import * as moreCats from "./assets/cats-extra.png";
import { soundEvent } from "./sound.js";

export const MAX_LITTER = 48;
export { feline };
const catPoses = [cats, moreCats].map(sheet => ({
  map: loadSprites(sheet.default),
  frames: sheet.cells,
  aspect: sheet.aspect,
}));

// Follow one side of each street, easing out from intersections and back
// towards the next turn. The outer roads have storefronts on one side only.
export function catPath(start, end, rng = Math.random) {
  const path = [start];
  for (const to of connect(start, end)) {
    const from = path.at(-1);
    const axis = Math.abs(to[0] - from[0]) > Math.abs(to[1] - from[1]) ? 0 : 1;
    const across = 1 - axis;
    const length = Math.abs(to[axis] - from[axis]);
    if (length > 7) {
      const origin = across * 16;
      const center = origin + 32 * Math.round((from[across] - origin) / 32);
      const outer = Math.abs(center) === 32 + origin;
      const side = outer ? -Math.sign(center) : rng() < 0.5 ? -1 : 1;
      const inset = Math.min(4, length / 3);
      const steps = Math.ceil((length - 2 * inset) / 10);
      for (let j = 0; j <= steps; j++) {
        const d = inset + ((length - 2 * inset) * j) / steps;
        const point = [];
        point[axis] = from[axis] + Math.sign(to[axis] - from[axis]) * d;
        point[across] = center + side * (1.9 + rng() * 0.94);
        path.push(point);
      }
    }
    path.push(to);
  }
  return path;
}

// Enter each block from its surrounding roads. Cats choose a new stop
// after landing and use intersections instead of cutting through buildings.
export function catTrip(previous, start) {
  const club = shops.find((s) => s.mic);
  const departure =
    previous && lane(previous, previous.mic?.stool ?? previous.perch);
  if (
    club &&
    previous &&
    previous !== club &&
    !club.mic.player &&
    !club.mic.comic &&
    random() < 0.08
  ) {
    const stool = club.mic.stool,
      n = club.normal;
    const road = lane(club, stool);
    const approach = stool.clone().addScaledVector(n, 1.32);
    const route = [
      ...catPath(departure, road),
      [approach.x, approach.z],
      [stool.x, stool.z, 9.3, Math.atan2(n.x, n.z), stool.y],
      [approach.x, approach.z],
      road,
    ];
    route.destination = club;
    return route;
  }
  const raid = !!previous && random() < 0.18;
  const next = choose(
    shops.filter(
      (s) =>
        s.perch &&
        s !== previous &&
        (!raid ||
          [2, 4, 10, 13, 23, 29].includes(s.dish) ||
          s.kind === "fishmonger" ||
          s.kind === "butcher"),
    ),
  );
  const { perch: p, normal: n } = next;
  const mouth = p.clone().addScaledVector(n, 1.18);
  const road = lane(next, p);
  const from = departure ?? start ?? lane(next, p, -1.7);
  const route = [
    ...catPath(from, road),
    [mouth.x, mouth.z, 0.38, 0],
    [p.x, p.z, raid ? 1.15 : 0, 0, p.y],
    [mouth.x, mouth.z, raid ? 0 : 0.3, 0],
    road,
  ];
  route.destination = next;
  route.raid = raid;
  return route;
}
export function errands(i, start, previous) {
  if (feline(i)) return catTrip(null, i === 4 ? [0.56, 8.25] : start);
  if (i < 32 || i > 35) return;
  const m = choose(
    machines.filter(
      (m) =>
        m !== previous &&
        Math.hypot(m.stop.x - start[0], m.stop.z - start[1]) > 13,
    ),
  );
  const shop = shops[m.id],
    n = shop.normal,
    road = lane(shop, m.stop);
  const path = streetRoute(start,road,walls);
  path.machine = m;
  path.purchaseIndex = path.length;
  path.push([m.stop.x, m.stop.z, 3.6, Math.atan2(-n.x, -n.z)], road);
  return path;
}
// Each completed rest is a new decision, even when the pose stays the same.
export function perchChoice(roll = random()) {
  if (roll < 0.35) return { sleep: true, seconds: 12 };
  if (roll < 0.7) return { sleep: false, seconds: 6 };
  return { sleep: false, seconds: 0 };
}

export function catPose(a, moving, from, to, nearSide, cats = []) {
  const up = !!to[4],
    down = !!from[4];
  const club = a.route.destination;
  // Entering the jump segment reserves the perch through landing back
  // on the floor. Actors advance in order, even on simultaneous arrivals.
  if (
    up &&
    !moving &&
    cats.some(
      (other) =>
        other !== a &&
        other.route.destination === club &&
        (other.route[other.next]?.[4] || other.route[other.next - 1]?.[4]),
    )
  ) {
    a.next = a.route.length - 1;
    a.wait = 0;
    a.h = 0;
    return;
  }
  if (club?.mic && up && !moving && !a.route.checked) {
    // Recheck only at the foot of the stage. Never reserve it across town.
    a.route.checked = true;
    if (
      club.mic.comic ||
      club.mic.player ||
      [...(club.audience?.values() ?? [])].includes(0)
    ) {
      a.next = a.route.length - 1;
      return;
    }
  }
  if (down && club?.mic && !a.route.performed) {
    a.route.performed = true;
    if (
      !club.mic.comic &&
      !club.mic.player &&
      ![...(club.audience?.values() ?? [])].includes(0)
    )
      club.mic.start({ a, cat: true });
    else a.wait = 0;
  }
  if (down && !moving && a.wait <= 0 && !a.route.raid && !club?.mic) {
    const choice = perchChoice();
    a.route.sleep = choice.sleep;
    a.wait += choice.seconds;
    if (choice.seconds && club?.idleSpan && !a.route.petChecked) {
      a.route.petChecked = true;
      if (!club.pet && Math.random() < 0.6)
        club.pet = {
          cat: a,
          route: a.route,
          elapsed: 0,
          line: Math.floor(Math.random() * 4),
          reply: Math.floor(Math.random() * 4),
        };
    }
  }
  let pose = -1;
  if ((moving || a.wait <= 0) && (up || down)) {
    const t = Math.min(
      1,
      Math.hypot(a.x - from[0], a.z - from[1]) /
        Math.hypot(to[0] - from[0], to[1] - from[1]),
    );
    a.h =
      T.MathUtils.lerp(from[4] || 0.108, to[4] || 0.108, t) +
      Math.sin(t * Math.PI) * 0.56;
    pose = up ? 2 : 3;
  } else if (a.wait > 0) {
    a.h = down ? from[4] : 0;
    const route = a.route;
    if (down && route.raid && !route.tried && a.wait <= 0.78) {
      route.tried = true;
      const shop = route.destination;
      const ready = shop.slots.filter((slot) => !slot.empty);
      ready.sort(
        (l, r) =>
          l.origin.distanceToSquared(shop.perch) -
          r.origin.distanceToSquared(shop.perch),
      );
      if (ready.length && purchase(shop, a.sprite, ready[0])) {
        route.stolen = true;
        soundEvent(shop.perch, "meow", a.sprite);
      }
    }
    pose = down && route.sleep ? 1 : 0;
  } else a.h = 0;
  if (pose < 0) return;
  const breed = catIds.indexOf(a.identity);
  const sheet = catPoses[Math.floor(breed / 4)];
  const [l, t, r, b] = sheet.frames[pose * 4 + breed % 4];
  const flip = nearSide && pose >= 2;
  return [
    sheet.map,
    [flip ? r : l, 1 - b, (flip ? -1 : 1) * (r - l), b - t],
    ((r - l) * sheet.aspect) / (b - t),
    [0.84, 0.425, 0.87, 0.87][pose],
    ["sit", "sleep", "jump", "land"][pose],
  ];
}

const atlas = loadSprites(drinks);
const drinksList = labels.map(([l, t, r, b], i) => {
  const map = atlas.clone();
  map.offset.set(l, 1 - b);
  map.repeat.set(r - l, b - t);
  map.needsUpdate = true;
  // The last four labels were painted on oversized cans. Keep both
  // can styles the same diameter, with a shorter body on the second set.
  if (i < 4 || i >= 12) return { map, h: i < 4 ? 0.168 : 0.146, w: 0.078 };
  const h = i < 8 ? 0.224 : 0.21;
  return { map, h, w: (h * aspect * (r - l)) / (b - t) };
});
function dress(sprite, type, fallen = false) {
  const { map, w, h } = drinksList[type];
  sprite.material.map = map;
  sprite.material.rotation = fallen ? Math.PI / 2 : 0;
  sprite.scale.set(w, h, 1);
}
function container() {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: drinksList[0].map,
      depthWrite: false,
      transparent: true,
      color: 0xc5c7cf,
    }),
  );
  sprite.visible = false;
  return sprite;
}
export function roadDistance({ x, z }) {
  return Math.min(
    Math.abs(x - 32 * Math.round(x / 32)),
    Math.abs(z - 16 - 32 * Math.round((z - 16) / 32)),
  );
}

export function bottlePocket(discard) {
  const due = [];
  const forward = new T.Vector3(),
    point = new T.Vector3();
  const view = new T.Frustum(),
    matrix = new T.Matrix4();
  const bounds = new T.Sphere(point, 0.12);
  let clock = 0,
    nextDrop = 0;
  return {
    collect(type = 0) {
      if (due.length === 10) due.shift();
      due.push({ type, time: clock + 36 });
    },
    update(camera, dt) {
      clock += dt;
      if (
        !due.length ||
        clock < due[0].time ||
        clock < nextDrop ||
        roadDistance(camera.position) > 4.1
      )
        return;
      camera.getWorldDirection(forward);
      forward.y = 0;
      forward.normalize();
      view.setFromProjectionMatrix(
        matrix.multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        ),
      );
      for (const angle of [0, 0.7, -0.7, 1.2, -1.2]) {
        point
          .copy(forward)
          .applyAxisAngle(T.Object3D.DEFAULT_UP, angle)
          .multiplyScalar(-0.68)
          .add(camera.position);
        const { x, z } = point;
        if (Math.abs(x) > 34 || Math.abs(z) > 50 || roadDistance(point) > 4.1)
          continue;
        if (walls.some(([l, r, b, t]) => x > l && x < r && z > b && z < t))
          continue;
        point.y = roadDistance(point) > 3.15 ? 0.131 : 0.041;
        if (view.intersectsSphere(bounds)) continue;
        discard(point, due.shift().type);
        soundEvent(point, "drop");
        nextDrop = clock + 1;
        break;
      }
    },
  };
}
export function vending(scene) {
  const pool = [];
  let oldest = 0;
  function discard(p, type, fallen = true) {
    let sprite = pool[oldest];
    if (!sprite) {
      sprite = container();
      sprite.name = "Litter";
      scene.add(sprite);
      pool.push(sprite);
    }
    oldest = (oldest + 1) % MAX_LITTER;
    dress(sprite, type, fallen);
    sprite.visible = true;
    sprite.position.copy(p);
    sprite.position.y =
      (roadDistance(p) > 3.15 ? 0.09 : 0) +
      (fallen ? sprite.scale.x : sprite.scale.y) / 2;
  }
  const pocket = bottlePocket(discard);
  for (const m of machines) {
    const can = container();
    let label = m.id % 16;
    function dispense(sprite) {
      label = (label + 1 + Math.floor(Math.random() * 15)) % 16;
      dress(sprite, label);
      return label;
    }
    m.dispense = dispense;
    let playerLabel;
    can.visible = false;

    scene.add(can);
    m.vend = () => {
      if (m.cooldown) {
        if (!m.buzz) {
          m.buzz = 0.22;
          soundEvent(m.button, "denied");
        }
        return;
      }
      if (m.busy || m.player) return;
      m.cooldown = 3;
      m.player = 0.001;
      playerLabel = dispense(can);
      can.visible = true;
      can.position.copy(m.center);
      soundEvent(m.center, "vend");
    };
    m.update = (camera, dt) => {
      m.buzz = Math.max(0, (m.buzz || 0) - dt);
      m.cooldown = Math.max(0, (m.cooldown || 0) - dt);
      if (!m.player) return;
      m.player += dt;
      const t = Math.min(1, m.player / 0.56);
      can.position
        .set(0, -0.09, -0.33)
        .applyQuaternion(camera.quaternion)
        .add(camera.position)
        .lerp(m.center, 1 - t * t);
      can.position.y += Math.sin(t * Math.PI) * 0.35;
      can.visible = t < 1;
      if (t >= 1) {
        m.player = 0;
        pocket.collect(playerLabel);
      }
    };
    const p = m.center.clone().lerp(m.stop, 0.32);
    p.addScaledVector(
      shops[m.id].normal.clone().cross(new T.Vector3(0, 1, 0)),
      0.39,
    );
    discard(p, label, false);
  }
  function interact(a, i, dt) {
    if (i < 32 || i > 35) return;
    const m = a.route.machine;
    if (!a.drink) {
      a.drink = container();
      scene.add(a.drink);
    }
    const buying = a.next === a.route.purchaseIndex + 1 && a.wait > 0;
    if (buying && (m.player || m.cooldown || (m.busy && m.busy !== a))) {
      a.wait = 3.6;
      return;
    }
    if (m.busy === a && !buying) m.busy = null;
    if (buying && !a.buying) {
      m.busy = a;
      a.label = m.dispense(a.drink);
      soundEvent(m.center, "select");
      a.dispensed = false;
    }
    a.buying = buying;
    a.drink.visible = false;
    if (buying && a.wait < 2.4 && !a.dispensed) {
      a.dispensed = true;
      a.carry = 8;
      soundEvent(m.center, "vend");
    }
    if (a.carry > 0) {
      if (buying && a.wait > 1.15) {
        a.drink.visible = true;
        a.drink.position.copy(m.center);
      } else if (buying && a.wait > 0.68) {
        const u = (1.15 - a.wait) / 0.47;
        a.drink.visible = true;
        a.drink.position.copy(m.center).lerp(a.sprite.position, u);
        a.drink.position.y += Math.sin(Math.PI * u) * 0.24;
      } else {
        a.carry -= dt;
        if (a.carry <= 0.48) {
          if (!a.release) a.release = a.sprite.position.clone();
          const t = Math.min(1, 1 - a.carry / 0.48);
          a.drink.visible = true;
          a.drink.position.copy(a.release);
          a.drink.position.x += 0.68 * t * Math.cos(a.yaw);
          a.drink.position.z -= 0.68 * t * Math.sin(a.yaw);
          a.drink.position.y = 0.09 + (1 - t) * (a.release.y - 0.09 + 1.42 * t);
          a.drink.material.rotation = t * 4.71;
          if (a.carry <= 0) {
            discard(a.drink.position, a.label);
            soundEvent(a.drink.position, "drop");
            a.release = null;
            a.drink.visible = false;
            a.drink.material.rotation = 0;
          }
        }
      }
    }
    if (buying) a.sprite.userData.action = "buy";
    if (a.carry > 0 && !buying)
      a.sprite.userData.action = a.release ? "throw" : "carry";
  }
  return {
    interact,
    update(camera, dt) {
      for (const m of machines) m.update(camera, dt);
      pocket.update(camera, dt);
    },
  };
}
