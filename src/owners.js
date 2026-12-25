import * as rocker from "./assets/rocker.png";
import * as aquarist from "./assets/aquarist.png";
import * as postal from "./assets/postal.png";
import * as gardener from "./assets/gardener.png";
import * as dj from "./assets/dj.png";
import * as galaxy from "./assets/galaxy.png";
import * as pirate from "./assets/pirate.png";
import * as melon from "./assets/melon.png";
import * as iceCream from "./assets/icecream.png";
import * as turn0 from "./assets/owners-turn0.png";
import * as turn1 from "./assets/owners-turn1.png";
import * as turn2 from "./assets/owners-turn2.png";
import * as turn3 from "./assets/owners-turn3.png";
import * as turn4 from "./assets/owners-turn4.png";
import * as turn5 from "./assets/owners-turn5.png";
import * as turn6 from "./assets/owners-turn6.png";
import * as hosts from "./assets/owners-exhibit.png";
import { salon, workstation } from "./salons.js";
import * as optics from "./assets/optics.png";
import * as chips from "./assets/chips.png";
import * as wash from "./assets/wash.png";
import * as cleaner from "./assets/cleaner.png";
import * as line0 from "./assets/owners-kitchen0.png";
import * as line1 from "./assets/owners-kitchen1.png";
import * as line2 from "./assets/owners-kitchen2.png";
import * as line3 from "./assets/owners-kitchen3.png";
import * as line4 from "./assets/owners-kitchen4.png";
import * as line5 from "./assets/owners-kitchen5.png";
import * as line6 from "./assets/owners-kitchen6.png";
import * as traders from "./assets/owners-market0.png";
import * as daily from "./assets/owners-market1.png";
import * as T from "three";
import { caption } from "./dialogue.js";
import { loadSprites } from "./cast.js";
import { shops } from "./shops.js";
import * as crew0 from "./assets/owners-0.png";
import * as crew1 from "./assets/owners-1.png";
import * as crew2 from "./assets/owners-2.png";
import * as crew3 from "./assets/owners-3.png";
import * as crew4 from "./assets/owners-4.png";
import * as crew5 from "./assets/owners-5.png";
import * as crew6 from "./assets/owners-6.png";

import * as crew8 from "./assets/owners-8.png";
import * as crew9 from "./assets/owners-9.png";
import * as crew10 from "./assets/owners-10.png";
import * as crew11 from "./assets/owners-11.png";
import * as chef0 from "./assets/chef-0.png";
import * as chef1 from "./assets/chef-1.png";
import * as chef2 from "./assets/chef-2.png";
import * as chef3 from "./assets/chef-3.png";
import * as chef4 from "./assets/chef-4.png";
import * as chef5 from "./assets/chef-5.png";

import * as cook from "./assets/cook.png";
import * as tailorFront from "./assets/tailor-front.png";
import * as tailorBack from "./assets/tailor-back.png";
import * as tailor from "./assets/tailor.png";
const angles = [turn0, turn1, turn2, turn3, turn4, turn5, turn6];
// Original owner atlas order stays stable across tenant changes.
const turnIndex = shops
  .filter(
    (s) =>
      !["arcade", "barber", "ink", "nails", "repair", "movie", "bike"].includes(
        s.kind,
      ),
  )
  .map((s) => s.id);
const crew = [
  crew0,
  crew1,
  crew2,
  crew3,
  crew4,
  crew5,
  crew6,
  null,
  crew8,
  crew9,
  crew10,
  crew11,
];
const kitchens = [chef0, chef1, chef2, chef3, chef4, chef5];
const specialties = {
  barber: true,
  nails: true,
  repair: true,
  ink: true,
  skewer: cook,
  cloth: tailor,
};
const lineup = shops
  .filter((s) => s.kind !== "cafe" && !specialties[s.kind])
  .map((s) => s.id);

const cooks = [line0, line1, line2, line3, line4, line5, line6];
// Fraction of standing height visible in each working pose, by sheet and column.
// Use head and shoulder proportions, not the width of a raised hand or tray.
const workingHeight = [
  [1, 1, 1, 1, 1],
  [0.79, 0.73, 0.78, 0.77, 0.76],
  [1, 1, 1, 1, 1],
  [0.75, 0.62, 0.73, 0.75, 0.78],
  [0.75, 0.74, 0.76, 0.71, 0.73],
  [0.77, 0.74, 0.78, 0.76, 0.76],
  [0.66, 0.67, 0.68, 0.66, 0.69],
];
const cooksByShop = [
  ...lineup.filter((id) => shops[id].dish >= 0 && ![21, 22, 58].includes(id)),
  3,
  9,
];
const counterPortraits = new Map([
  [0, optics],
  [2, chips],
  [4, wash],
  [5, cleaner],
]);
function design(shop) {
  if (shop.key === "volt") return [rocker, 0];
  if (shop.parcels) return [postal, 0];
  if (shop.exhibit === 2) return [aquarist, 0];
  if (shop.exhibit === 4) return [gardener, 0];
  if (shop.kind === "record") return [dj, 0];
  if (shop.dish === 34) return [galaxy, 0];
  if (shop.kind === "melon") return [melon, 0];
  if (shop.dish === 28) return [pirate, 0];
  if (shop.dish === 27) return [iceCream, 0];
  if (shop.display) return [hosts, shop.exhibit];
  const n = lineup.indexOf(shop.id);
  if (n < 0)
    return [specialties[shop.kind] || kitchens[Math.floor(shop.id / 12)], 0];
  if (counterPortraits.has(shop.ware))
    return [counterPortraits.get(shop.ware), 0];
  if (shop.ware >= 0 && shop.ware <= 6)
    return [
      shop.ware < 4 ? traders : daily,
      shop.ware < 4 ? shop.ware : shop.ware - 4,
    ];
  const k = cooksByShop.indexOf(shop.id);
  if (k >= 0) return [cooks[Math.floor(k / 5)], k % 5];
  if (Math.floor(n / 5) === 7) return [daily, 4];
  return [crew[Math.floor(n / 5)], n % 5];
}
// Only counters with a clear strip behind them opt in. Keep the service
// anchor fixed so the handoff and restock paths still end at the same point.
function idleWalk(scene, shop, body, position) {
  const { host, normal, idleSpan } = shop;
  const side = host.clone().set(normal.z, 0, -normal.x);
  const center = (shop.dropPoint ?? shop.front).clone().sub(host).dot(side);
  let last,
    wait = 1 + ((shop.id * 1.73) % 6),
    target = null,
    phase = 0;
  const offset = () =>
    (position.x - host.x) * side.x + (position.z - host.z) * side.z;
  let say;
  return (time, busy, camera) => {
    const dt =
      last === undefined ? 0 : Math.max(0, Math.min(0.12, time - last));
    last = time;
    body.userData.step = 0;
    body.rotation.z = 0;
    const pet = shop.pet;
    const interrupted =
      busy ||
      shop.queue?.length ||
      shop.exchange ||
      performance.now() < body.userData.nextReply;
    if (
      pet &&
      (interrupted ||
        pet.route !== pet.cat.route ||
        pet.cat.wait <= 0 ||
        pet.elapsed >= 3.3)
    ) {
      shop.pet = null;
      target = null;
      wait = 1;
      say?.();
    }
    if (shop.refill) {
      wait = 4;
      target = null;
      return;
    }
    const here = offset();
    if (shop.pet) {
      const perch = shop.perch.clone().sub(host).dot(side);
      const direction = perch >= center ? 1 : -1;
      target = perch - direction * 0.37;
      if (Math.abs(target - here) < 0.015) {
        const t = (pet.elapsed += dt);
        const blend = Math.max(0, Math.min(1, t * 3, (3.3 - t) * 3));
        const stroke = Math.sin(t * 6);
        body.rotation.z = -direction * blend * (0.145 + 0.02 * stroke);
        body.userData.step = -blend * (0.084 + 0.012 * stroke);
        const sprite = pet.cat.sprite;
        say ??= caption(scene);
        if (t < 1.65)
          say(
            { sprite: body },
            329 + Number(pet.route.sleep),
            pet.line,
            camera,
            false,
            false,
            true,
          );
        else {
          if (!pet.purred) {
            sprite.userData.purrUntil = performance.now() + 1700;
            pet.purred = true;
          }
          say(
            { sprite, purring: true },
            331,
            pet.reply,
            camera,
            false,
            false,
            true,
          );
        }
        return;
      }
    } else if (busy || shop.queue?.length || shop.exchange) {
      target = 0;
      wait = 3;
    } else if (performance.now() < body.userData.nextReply) {
      wait = 2;
      target = null;
      return;
    } else if ((wait -= dt) > 0) return;
    else if (target === null) {
      const direction = here > center ? -1 : 1;
      target = center + direction * idleSpan * (0.22 + Math.random() * 0.68);
    }
    const delta = target - here;
    const stride = Math.min(
      Math.abs(delta),
      dt * (shop.queue?.length || busy ? 1.65 : shop.pet ? 1.25 : 0.68),
    );
    position.addScaledVector(side, Math.sign(delta) * stride);
    if (stride >= Math.abs(delta)) {
      target = null;
      wait = busy || shop.queue?.length ? 3 : 3 + Math.random() * 6;
      phase = 0;
    } else {
      phase += stride * 8;
      body.userData.step = 0.016 * Math.abs(Math.sin(phase));
    }
  };
}
// Each worker has their own sheet or column, independent of visiting residents.
export function shopkeepers(scene, plane, shared, vertex, fragment) {
  const maps = new Map();
  const employees = shops
    .filter((s) => s.kind !== "arcade" && !s.mic)
    .map((shop) => {
      const cafe = shop.kind === "cafe";
      const special = specialties[shop.kind];
      if (shop.station)
        return workstation(scene, plane, shared, vertex, fragment, shop);
      if (shop.chair)
        return salon(scene, plane, shared, vertex, fragment, shop);
      const [original, n] = design(shop);
      const sheet = original;
      const index = turnIndex.indexOf(shop.id);
      const waist =
        sheet === pirate ||
        sheet === melon ||
        sheet === iceCream ||
        sheet === counterPortraits.get(shop.ware);
      const portrait =
        sheet === postal ||
        sheet === gardener ||
        sheet === galaxy ||
        waist ||
        sheet === dj;
      const sewing = sheet === tailor;
      const rearMap = sewing && loadSprites(tailorBack.default);
      const views = sewing
        ? tailorFront
        : portrait
          ? sheet
          : sheet === aquarist || sheet === rocker
            ? sheet
            : shop.display
              ? hosts
              : angles[Math.floor(index / 10)];
      const sideBase = shop.display
        ? 10 + n
        : Math.floor((index % 10) / 5) * 10 + (index % 5);
      const sideMap = loadSprites(views.default);
      if (!maps.has(sheet)) maps.set(sheet, loadSprites(sheet.default));
      const map = maps.get(sheet);
      const rect = new T.Vector4();
      const body = new T.Mesh(
        plane,
        new T.ShaderMaterial({
          vertexShader: vertex,
          fragmentShader: fragment,
          defines: {
            WALL_CONTACT: 1,
            STAFF: 1,
            ...(sheet === cook || sheet === chef3 ? { STEAM: 1 } : {}),
          },
          transparent: sheet === cook || sheet === chef3,
          uniforms: {
            ...shared,
            sheet: { value: map },
            rect: { value: rect },
            wallNormal: { value: shop.normal },
            wallOffset: { value: 0 },
          },
        }),
      );
      body.name = shop.name + " owner";
      body.userData.owner = shop.id;
      if (cafe || shop.dish >= 0 || shop.kind === "butcher")
        shop.cookPosition = body.position;
      body.userData.design =
        Array.from(maps.keys()).indexOf(sheet) + ":" + Math.max(0, n % 5);
      scene.add(body);
      const h = shop.fitting
        ? 1.41
        : shop.kind === "nails"
          ? 1.44
          : shop.kind === "ink"
            ? 1.58
            : 1.76 + 0.062 * (shop.id % 3);
      // Several sheets switch from head-to-toe artwork to counter-height crops.
      // Pin those poses to the same crown line instead of stretching to the floor.
      const crop = workingHeight[cooks.indexOf(sheet)]?.[n % 5] ?? 1;
      const atCounter = shop.host.clone();
      const stroll =
        shop.idleSpan && !special && !shop.fitting
          ? idleWalk(scene, shop, body, atCounter)
          : null;
      return (camera, t) => {
        const { normal, host } = shop;
        const task = shop.task;
        const working =
          (shop.press && performance.now() - shop.press.since < 1550) ||
          shop.refill ||
          task ||
          shop.customer;
        const clock = t * (working ? 4.1 : 2.3) + shop.id * 0.79;
        let frame = [0, 1, 2, 3, 2, 1][Math.floor(clock) % 6];
        if (!working && (shop.front || clock % 15 > 10)) frame = 0;
        if (shop.refill && crop)
          frame = shop.refill < 1.6 ? 1 : shop.refill < 2.9 ? 2 : 3;
        let flip = false;
        stroll?.(t, working, camera);
        body.position.copy(shop.rack || stroll ? atCounter : host);
        body.userData.action = working
          ? "work"
          : shop.pet?.elapsed
            ? "pet"
            : "idle";
        if (portrait && sheet !== postal && !shop.laundry) {
          if (sheet === gardener) {
            const age = performance.now() - shop.display.since;
            frame = age < 340 ? 1 : age < 1510 ? 2 : age < 2160 ? 3 : 0;
            flip = shop.display.flip;
            body.userData.action = frame ? "water" : "idle";
          } else if (sheet === dj) {
            const r = shop.vinyl;
            frame =
              performance.now() < r.until
                ? performance.now() - r.started < 850
                  ? 3
                  : 1 + (Math.floor(clock * 0.65) % 2)
                : 0;
            body.userData.action = frame ? "listen" : "idle";
          } else if (sheet === optics || sheet === chips) {
            frame = shop.refill ? 2 : working ? 1 : 0;
          } else if (!shop.refill)
            frame = working
              ? [1, 2, 3, 3, 2, 1][Math.floor(clock * 0.45) % 6]
              : 0;
        } else if (sheet === rocker) {
          const elapsed = performance.now() - shop.demo.at;
          frame = Number(elapsed < 4000);
          if (frame) body.userData.action = "strum";
        } else if (shop.display) {
          const elapsed = performance.now() - shop.display.since;
          const using = elapsed < 2200;
          frame = sheet === aquarist ? Number(using) : n + (using ? 5 : 0);
          body.userData.action = using
            ? ["observe", "print", "feed", "read", "water"][shop.exhibit]
            : "idle";
        } else if (cafe) {
          frame = working ? 1 + (Math.floor(clock) % 2) : 0;
          if (task) {
            const { elapsed, table } = task;
            const d = Math.min(
              4.05,
              Math.max(0, Math.min(elapsed - 3, 10 - elapsed) * 1.45),
            );
            const u = 1.16 - Math.min(d, 1.16) + table * Math.max(0, d - 2.11);
            const depth = 2.96 - Math.min(0.95, Math.max(0, d - 1.16));
            body.position.copy(shop.origin).addScaledVector(normal, -depth);
            body.position.x += normal.z * u;
            body.position.z -= normal.x * u;
            if (elapsed >= 3) {
              frame = d >= 4.04 ? 5 : 3 + (Math.floor(clock) % 2);
              const dir = (d < 1.16 ? -1 : table) * (elapsed > 6.5 ? -1 : 1);
              flip =
                dir * normal.z * (camera.position.z - body.position.z) +
                  dir * normal.x * (camera.position.x - body.position.x) <
                0;
            }
            body.userData.action =
              elapsed < 3 ? "cook" : frame === 5 ? "serve" : "deliver";
          }
        } else if (shop.parcels) {
          const job = shop.exchange;
          const reaching =
            job &&
            (job.collect
              ? job.elapsed < 0.9
              : job.elapsed > 0.9 && job.elapsed < 1.8);
          frame = reaching
            ? job.collect
              ? 2
              : 1
            : job && job.elapsed > 1.82
              ? 3
              : 0;
          body.userData.action = job
            ? job.collect
              ? "returnParcel"
              : "acceptParcel"
            : "idle";
        } else if (shop.laundry) {
          const job = shop.exchange;
          const t = job?.elapsed;
          const reach = job && t < 1.8 && (job.collect ? t < 0.9 : t > 0.9);
          frame = n * 4 + (reach ? 2 : job ? 1 : 0);
          body.userData.action = job
            ? job.collect
              ? "returnLaundry"
              : "acceptLaundry"
            : "idle";
        } else if (!special) frame = frame * 5 + (n % 5);
        if (shop.refill && shop.rack) {
          const t = shop.refill,
            goal = shop.pending[0].reach;
          if (t < 1.4) body.position.copy(atCounter).lerp(shop.rack, t / 1.4);
          else
            body.position
              .copy(shop.rack)
              .lerp(goal, Math.min(1, (t - 1.4) / 1.65));
          if (t > 3.05) atCounter.copy(goal);
          flip = t < 1.4;
          body.userData.action = "restock";
        }
        body.visible =
          !!map.image &&
          camera.position.distanceToSquared(body.position) < 27 ** 2;
        if (!body.visible) return;
        // The shop-facing plane follows the worker. Preserve vertical depth so
        // the counter hides the legs and the shelves stay behind the face.
        body.material.uniforms.wallOffset.value =
          body.position.dot(normal) - 0.025;
        const view = Math.atan2(
          camera.position.x - body.position.x,
          camera.position.z - body.position.z,
        );
        const angle = view - Math.atan2(normal.x, normal.z);
        const facing = Math.cos(angle);
        const observing = body.userData.action === "observe" && facing > 0.08;
        if (observing) {
          flip =
            (shop.display.point.x - host.x) * normal.z -
              (shop.display.point.z - host.z) * normal.x <
            0;
        }
        const turned =
          !observing && facing < 0.5 && !(cafe && task && task.elapsed >= 3);
        const rear = facing < -0.69;
        const postalSide = shop.parcels && !portrait && turned && !rear;
        let art = turned && !postalSide ? views : sheet;
        let active = turned && !postalSide ? sideMap : map;
        if (sewing) {
          // Same sewing cycle around the chair. The original four poses
          // show the front diagonal. Other angles have two key poses each.
          const octant = (Math.round((angle * 4) / Math.PI) + 8) % 8;
          const direction = Math.min(octant, 8 - octant);
          const fromBehind = direction >= 3;
          const diagonal = direction === 1;
          art = diagonal ? sheet : fromBehind ? tailorBack : views;
          active = diagonal ? map : fromBehind ? rearMap : sideMap;
          if (!diagonal)
            frame =
              (direction === 2 || direction === 4 ? 2 : 0) +
              Number(frame === 1 || frame === 2);
          flip = octant > 0 && octant <= 4;
          body.userData.octant = octant;
        }
        if (!active.image) {
          body.visible = false;
          return;
        }
        if (turned && !sewing) {
          frame =
            sheet === aquarist || sheet === rocker
              ? rear
                ? 3
                : 2
              : portrait
                ? rear
                  ? 5
                  : 4
                : postalSide
                  ? n + (frame === n ? 5 : 10)
                  : sideBase + (rear ? 5 : 0);
          flip =
            !rear &&
            (postalSide && frame === n + 10
              ? Math.sin(angle) < 0
              : Math.sin(angle) > 0);
        }
        body.userData.view = turned ? (rear ? "back" : "side") : "front";
        body.material.uniforms.sheet.value = active;
        const [l, t0, r, b] = art.cells[frame];
        const ratio =
          ((r - l) * active.image.width) / ((b - t0) * active.image.height);
        rect.set(flip ? r : l, 1 - b, (flip ? -1 : 1) * (r - l), b - t0);
        const cropped = !turned && crop < 1 && frame >= 5;
        // One source-pixel scale per animation. A bowed head changes the
        // silhouette bounds, never the size of the workbench or the person.
        const ref =
          special || cafe
            ? 0
            : shop.laundry
              ? n * 4
              : (frame % 5) + (cropped ? 10 : 0);
        // Anchor the furniture to the upright pose of the same camera angle.
        const baseline = sewing
          ? art.cells[art === tailor ? 0 : frame - (frame % 2)]
          : turned
            ? art.cells[frame]
            : sheet.cells[ref];
        const relative = (b - t0) / (baseline[3] - baseline[1]);
        // Multi-owner full-body sheets were drawn at independent row sizes.
        const factor = special || cafe || cropped ? relative : 1;
        // Waist portraits end at the apron. Keep the same head
        // height as the full-length vendor even in profile.
        const visibleFraction = waist ? 0.63 : cropped ? crop : 1;
        const height = h * visibleFraction * factor;
        body.scale.set(height * ratio, height, 1);
        body.position.y =
          (shop.layout === "stage" &&
          !shop.display &&
          shop.variant === undefined
            ? 0.185
            : 0.114) +
          height * 0.5 +
          h * (1 - visibleFraction) +
          (body.userData.step || 0);
        if (shop.kind === "dance" && shop.demo) {
          body.position.x += normal.z * (shop.demo.step || 0) * 0.55;
          body.position.z -= normal.x * (shop.demo.step || 0) * 0.55;
          body.position.y += shop.demo.jump || 0;
        }
        if (sheet === rocker) {
          const beat = (performance.now() - shop.demo.at) / shop.demo.beat;
          body.rotation.z =
            !turned && frame === 1 ? 0.035 * Math.sin(beat * Math.PI) : 0;
        }
        body.rotation.y = Math.atan2(
          camera.position.x - body.position.x,
          camera.position.z - body.position.z,
        );
      };
    });
  return (camera, t) => employees.forEach((run) => run(camera, t));
}
