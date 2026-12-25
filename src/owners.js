import * as rocker from "./assets/rocker.png";
import * as aquarist from "./assets/aquarist.png";
import * as postal from "./assets/postal.png";
import * as gardener from "./assets/gardener.png";
import * as dj from "./assets/dj.png";
import * as galaxy from "./assets/galaxy.png";
import * as pirate from "./assets/pirate.png";
import * as salvager from "./assets/salvager.png";
import * as melon from "./assets/melon.png";
import * as iceCream from "./assets/icecream.png";
import { salon, workstation } from "./salons.js";
import * as optics from "./assets/optics.png";
import * as chips from "./assets/chips.png";
import * as wash from "./assets/wash.png";
import * as cleaner from "./assets/cleaner.png";
import * as armorer from "./assets/armorer.png";
import * as pharmacist from "./assets/pharmacist.png";
import * as T from "three";
import { caption } from "./dialogue.js";
import { loadSprites } from "./cast.js";
import { shops } from "./shops.js";
import * as staff2 from "./assets/staff-2.png";
import * as staff3 from "./assets/staff-3.png";
import * as staff4 from "./assets/staff-4.png";
import * as staff5 from "./assets/staff-5.png";
import * as staff6 from "./assets/staff-6.png";
import * as staff7 from "./assets/staff-7.png";
import * as staff8 from "./assets/staff-8.png";
import * as staff9 from "./assets/staff-9.png";
import * as staff10 from "./assets/staff-10.png";
import * as staff11 from "./assets/staff-11.png";
import * as staff12 from "./assets/staff-12.png";
import * as staff15 from "./assets/staff-15.png";
import * as staff16 from "./assets/staff-16.png";
import * as staff18 from "./assets/staff-18.png";
import * as staff21 from "./assets/staff-21.png";
import * as staff22 from "./assets/staff-22.png";
import * as staff23 from "./assets/staff-23.png";
import * as staff24 from "./assets/staff-24.png";
import * as staff26 from "./assets/staff-26.png";
import * as staff27 from "./assets/staff-27.png";
import * as staff28 from "./assets/staff-28.png";
import * as staff29 from "./assets/staff-29.png";
import * as staff30 from "./assets/staff-30.png";
import * as staff31 from "./assets/staff-31.png";
import * as staff33 from "./assets/staff-33.png";
import * as staff34 from "./assets/staff-34.png";
import * as staff42 from "./assets/staff-42.png";
import * as staff43 from "./assets/staff-43.png";
import * as staff45 from "./assets/staff-45.png";
import * as staff47 from "./assets/staff-47.png";
import * as staff48 from "./assets/staff-48.png";
import * as staff52 from "./assets/staff-52.png";
import * as staff54 from "./assets/staff-54.png";
import * as staff55 from "./assets/staff-55.png";
import * as staff56 from "./assets/staff-56.png";
import * as staff58 from "./assets/staff-58.png";
import * as staff62 from "./assets/staff-62.png";
import * as staff63 from "./assets/staff-63.png";
import * as staff64 from "./assets/staff-64.png";
import * as staff65 from "./assets/staff-65.png";
import * as staff66 from "./assets/staff-66.png";
import * as staff68 from "./assets/staff-68.png";
import * as staff69 from "./assets/staff-69.png";
import * as staff71 from "./assets/staff-71.png";
import * as staff72 from "./assets/staff-72.png";
import * as staff73 from "./assets/staff-73.png";
import * as staff75 from "./assets/staff-75.png";
import * as chef0 from "./assets/staff-90.png";
import * as chef1 from "./assets/staff-91.png";
import * as chef2 from "./assets/staff-92.png";
import * as chef3 from "./assets/staff-93.png";
import * as chef4 from "./assets/staff-94.png";
import * as chef5 from "./assets/staff-95.png";
import * as cafeViews0 from "./assets/staff-96.png";
import * as cafeViews1 from "./assets/staff-97.png";
import * as grillViews from "./assets/staff-98.png";
import * as cook from "./assets/cook.png";
import * as tailorFront from "./assets/tailor-front.png";
import * as tailorBack from "./assets/tailor-back.png";
import * as tailor from "./assets/tailor.png";
// Four action poses followed by a profile and a rear view per tenant.
const staffByShop = {
  2: staff2, // Watch Repair
  3: staff3, // Fresh fish market
  4: staff4, // Matcha latte
  5: staff5, // Taiyaki
  6: staff6, // Shrimp tempura
  7: staff7, // Citrus highball bar
  8: staff8, // Onigiri
  9: staff9, // Butcher shop
  10: staff10, // Chashu rice
  11: staff11, // Star parfait
  12: staff12, // Drone Repair
  15: staff15, // Curios & Antiques
  16: staff16, // Boba tea black pearls
  18: staff18, // Flower Market
  21: staff21, // Gyoza
  22: staff22, // Salt bread
  23: staff23, // Synths
  24: staff24, // Eel rice
  26: staff26, // Curry rice
  27: staff27, // Camera Shop
  28: staff28, // Katsu sandwich
  29: staff29, // Scallops
  30: staff30, // Dance Studio
  31: staff31, // Candied apples
  33: staff33, // Bookshop
  34: staff34, // Takoyaki
  42: staff42, // Dango
  43: staff43, // Rainbow crepe
  45: staff45, // Jasmine tea
  47: staff47, // Crystal jelly
  48: staff48, // Retro Radio
  52: staff52, // Warm sake bar
  54: staff54, // Fox soba
  55: staff55, // Fried chicken
  56: staff56, // Egg toast
  58: staff58, // Salmon nigiri
  62: staff62, // Pork buns
  63: staff63, // Potato croquettes
  64: staff64, // Bamboo rice
  65: staff65, // Chili wontons
  66: staff66, // Corn dogs
  68: staff68, // Okonomiyaki
  69: staff69, // Mochi sweets
  71: staff71, // Print Gallery
};
const fullLength = new Set([2, 12, 15, 18, 23, 27, 30, 33, 48, 71]);
const exhibits = [staff72, staff73, aquarist, staff75, gardener];
const kitchens = [chef0, chef1, chef2, chef3, chef4, chef5];
const counterPortraits = new Map([
  [0, optics],
  [1, armorer],
  [2, chips],
  [3, salvager],
  [4, wash],
  [5, cleaner],
  [6, pharmacist],
]);
function design(shop) {
  if (shop.key === "volt") return rocker;
  if (shop.exhibit !== undefined) return exhibits[shop.exhibit];
  if (shop.kind === "post") return postal;
  if (shop.kind === "cloth") return tailor;
  if (shop.kind === "skewer") return cook;
  if (shop.kind === "cafe") return kitchens[Math.floor(shop.id / 12)];
  if (shop.kind === "record") return dj;
  if (shop.dish === 34) return galaxy;
  if (shop.kind === "melon") return melon;
  if (shop.dish === 28) return pirate;
  if (shop.dish === 27) return iceCream;
  return counterPortraits.get(shop.ware) ?? staffByShop[shop.id];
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
      ((interrupted && pet.elapsed > 0) ||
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
    if (shop.pet && !interrupted) {
      const perch = shop.perch.clone().sub(host).dot(side);
      const direction = perch >= center ? 1 : -1;
      const reach = perch - direction * 0.37;
      // Wait out a short order, but never begin a greeting as the cat leaves.
      if (!pet.elapsed && pet.cat.wait < 3.5 + Math.abs(reach - here) / 1.25)
        return;
      target = reach;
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
// Each worker has their own sheet, independent of visiting residents.
export function shopkeepers(scene, plane, shared, vertex, fragment) {
  const employees = shops
    .filter((s) => s.kind !== "arcade" && !s.mic)
    .map((shop) => {
      const cafe = shop.kind === "cafe";
      if (shop.station)
        return workstation(scene, plane, shared, vertex, fragment, shop);
      if (shop.chair)
        return salon(scene, plane, shared, vertex, fragment, shop);
      const sheet = design(shop);
      const waist =
        sheet === pirate ||
        sheet === melon ||
        sheet === iceCream ||
        sheet === counterPortraits.get(shop.ware) ||
        (sheet === staffByShop[shop.id] && !fullLength.has(shop.id));
      const sewing = sheet === tailor;
      const special = sewing || sheet === cook;
      const rearMap = sewing && loadSprites(tailorBack.default);
      const kitchen = kitchens.indexOf(sheet);
      const views = sewing
        ? tailorFront
        : cafe
          ? kitchen < 3
            ? cafeViews0
            : cafeViews1
          : sheet === cook
            ? grillViews
            : sheet;
      const sideMap = loadSprites(views.default);
      const map = loadSprites(sheet.default);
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
      body.userData.design = map.uuid;
      scene.add(body);
      const h = shop.fitting
        ? 1.41
        : shop.kind === "nails"
          ? 1.44
          : shop.kind === "ink"
            ? 1.58
            : 1.76 + 0.062 * (shop.id % 3);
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
        if (shop.refill)
          frame = shop.refill < 1.6 ? 1 : shop.refill < 2.9 ? 2 : 3;
        let flip = false;
        stroll?.(t, working, camera);
        body.position.copy(shop.rack || stroll ? atCounter : host);
        body.userData.action = working
          ? "work"
          : shop.pet?.elapsed
            ? "pet"
            : "idle";
        if (
          sheet === gardener ||
          sheet === dj ||
          sheet === galaxy ||
          (waist && !shop.laundry)
        ) {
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
          frame = Number(using);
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
          frame = reach ? 2 : job ? 1 : 0;
          body.userData.action = job
            ? job.collect
              ? "returnLaundry"
              : "acceptLaundry"
            : "idle";
        }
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
        let art = turned ? views : sheet;
        let active = turned ? sideMap : map;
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
          if (cafe) frame = (kitchen % 3) + (rear ? 3 : 0);
          else if (sheet === cook) frame = Number(rear);
          else
            frame =
              (sheet === aquarist || sheet === rocker ? 2 : 4) + Number(rear);
          flip = !rear && Math.sin(angle) > 0;
        }
        body.userData.view = turned ? (rear ? "back" : "side") : "front";
        body.material.uniforms.sheet.value = active;
        const [l, t0, r, b] = art.cells[frame];
        const ratio =
          ((r - l) * active.image.width) / ((b - t0) * active.image.height);
        rect.set(flip ? r : l, 1 - b, (flip ? -1 : 1) * (r - l), b - t0);
        // Only seated rigs and delivery animations change silhouette height.
        const baseline =
          sewing && art !== tailor
            ? art.cells[frame - (frame % 2)]
            : sheet.cells[0];
        const factor =
          sewing || (!turned && (special || cafe))
            ? (b - t0) / (baseline[3] - baseline[1])
            : 1;
        const visibleFraction = waist ? 0.63 : 1;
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
