import { tryDemo } from "./showpieces.js";
import { pullPrint } from "./workshops.js";
import { cue } from "./records.js";
import { Ray, Vector3 } from "three";
import { activate } from "./exhibits.js";
import { gates } from "./district.js";
import { machines } from "./retail.js";
import {
  caption,
  resultLine,
  deck,
  greetingDeck,
  speakerVisible,
  thanks,
} from "./dialogue.js";
import { feline } from "./streetLife.js";
import { blockNames } from "./names.js";
import { purchase } from "./counters.js";
import { shops } from "./shops.js";
import { soundEvent } from "./sound.js";

const menu = [
  "Koi noodles",
  "Moon roast",
  "Sunrise rice",
  "Dragon udon",
  "Firebird skewers",
  "Thunder ramen",
];
// Keep item names tied to the illustrated stock, independent of storefront branding.
const wares = [
  "an optical implant",
  "a cybernetic hand",
  "a neural chip",
  "a drone",
  null,
  null,
  "a box of medicine",
  "fresh fish",
  "sliced beef",
  "mochi",
  "bubble tea",
  "melon bubble tea",
];
const dishes = [
  "a matcha latte",
  "taiyaki",
  "shrimp tempura",
  "a citrus highball",
  "onigiri",
  "chashu rice",
  "a star parfait",
  "bubble tea",
  "gyoza",
  "salt bread",
  "eel rice",
  "curry rice",
  "a katsu sandwich",
  "scallops",
  "candied apples",
  "takoyaki",
  "dango",
  "a rainbow crepe",
  "melon bubble tea",
  "jasmine tea",
  "crystal jelly",
  "warm sake",
  "soba",
  "fried chicken",
  "egg toast",
  "yakitori",
  "salmon nigiri",
  "ice cream",
  "cold noodles",
  "pork buns",
  "potato croquettes",
  "bamboo rice",
  "chili wontons",
  "corn dogs",
  "a galaxy cocktail",
  "okonomiyaki",
  "mochi",
];
export function productName(index) {
  if (index >= 64)
    return [
      "ramen",
      "coffee and a croissant",
      "egg fried rice",
      "udon",
      "chicken skewers",
      "spicy ramen",
    ][index - 64];
  return index >= 16 ? dishes[index - 16] : wares[index];
}
export function servicePrompt(
  camera,
  scene,
  turn = () => {},
  travel = () => {},
) {
  const nameOf = blockNames();
  const seats = scene.userData.seats;
  let seat, previous;
  function stand() {
    if (!seat) return;
    camera.position.copy(previous);
    seat.leave();
    seat = null;
  }
  function sit(target) {
    if (!target.available()) return;
    previous = camera.position.clone();
    seat = target;
    seat.group.player = seat;
    seat.join();
    camera.position.copy(seat.point);
    camera.position.y += 0.79;
    turn(seat.yaw, seat.group.table ? -0.06 : -0.16);
  }
  const talkers = scene.children.filter(
    (o) =>
      o.userData.salon !== undefined ||
      o.userData.sleeper !== undefined ||
      o.userData.resident !== undefined ||
      o.userData.owner !== undefined,
  );
  const flowers = shops.find(
    (s) => s.kind === "flower" && s.variant !== 6 && s.demo?.gardens,
  )?.demo;
  const gratitude = deck(thanks.length, Math.random);
  const say = caption(scene);
  const ray = new Vector3(),
    diff = new Vector3();
  const sight = new Ray(camera.position, ray);
  function signName() {
    let nearest = 18,
      name;
    for (const { normal, center, width, height, shop } of scene.userData
      .signs || []) {
      const dot = normal.dot(ray);
      if (dot >= -0.001) continue;
      diff.subVectors(center, camera.position);
      const depth = normal.dot(diff) / dot;
      if (depth <= 0 || depth >= nearest) continue;
      diff.addScaledVector(ray, -depth);
      if (
        Math.abs(diff.y) > height / 2 ||
        Math.abs(diff.x * normal.z - diff.z * normal.x) > width / 2
      )
        continue;
      nearest = depth;
      name = shop.name;
    }
    if (!name) return;
    for (const box of scene.userData.signBlockers) {
      if (
        sight.intersectBox(box, diff) &&
        diff.distanceToSquared(camera.position) < (nearest - 0.04) ** 2
      )
        return;
    }
    return name;
  }
  let current,
    reply,
    noteUntil = 0;
  for (const actor of talkers) {
    const shop = shops[actor.userData.owner];
    if (!shop) continue;
    shop.react = (name) => {
      const now = performance.now();
      if (reply?.actor === actor && reply.result === name && now < reply.end)
        return;
      reply = {
        actor,
        result: name,
        ...resultLine(name),
        end: now + 5200,
        pending: true,
      };
    };
  }
  const duel = shops.find((s) => s.duel)?.duel;
  const fortune = deck(32, Math.random);
  const cinemas = shops.filter((s) => s.monitors);
  const demos = shops.filter((s) => s.demo);
  const optics = demos.find((s) => s.kind === "optics")?.demo;
  const club = shops.find((s) => s.mic);
  const printer = shops.find((s) => s.press);
  const vinyl = shops.find((s) => s.vinyl)?.vinyl;
  const installations = shops.filter((s) => s.display);
  const tailor = shops.find((s) => s.fitting),
    fitting = tailor?.fitting;
  const games = shops.flatMap((s) => s.cabinets || []);
  function trigger(target) {
    if (target?.removeLens) optics.zoom = false;
    else if (target?.duel) target.duel.play(target.index);
    else if (target?.cinema) target.cinema.playTrailer(target.index);
    else if (target?.demo) tryDemo(target.demo, target.index);
    else if (target?.cheer) target.cheer();
    else if (target?.mic) target.mic.start();
    else if (target?.printer) pullPrint(printer, target.index, camera);
    else if (target?.vinyl) cue(vinyl, target.index);
    else if (target?.fitting) {
      const part = target.part ?? 0,
        key = ["look", "sash", "fabric"][part];
      if (target.preset) Object.assign(fitting, target.preset.outfit);
      else fitting[key] = (fitting[key] + 1) % 4;
      fitting.last = performance.now();
      const actor = talkers.find((o) => o.userData.owner === tailor.id);
      if (actor)
        reply = {
          actor,
          row: 356 + part,
          line: fitting[key],
          end: fitting.last + 5200,
          pending: true,
        };
      soundEvent(fitting.point, "cloth");
    } else if (target?.installation) {
      const s = target.installation,
        prev = s.display.value;
      activate(s, undefined, target.tree);
      if (s.exhibit === 3 && s.display.value !== prev) {
        const draw = fortune();
        const index = 432 + draw % 16 + (draw >= 16 ? 512 * 4 : 0);
        reply = {
          actor: talkers.find((o) => o.userData.owner === s.id),
          row: Math.floor(index / 4),
          line: index % 4,
          end: performance.now() + 3100,
        };
      }
    } else if (target?.gate) {
      travel(target.gate);
    } else if (target?.game) {
      if (target.game.press())
        soundEvent(target.game.point, "arcade", target.game.game);
      else soundEvent(target.game.point, "cloth");
    } else target?.m?.vend();
  }
  function focus(tap) {
    if (optics?.zoom)
      return { removeLens: true, label: "Remove telephoto lens" };
    if (tap) {
      camera.updateMatrixWorld();
      ray
        .set(tap.x, tap.y, 0.5)
        .unproject(camera)
        .sub(camera.position)
        .normalize();
    } else camera.getWorldDirection(ray);
    if (seat && ray.y > 0.95) return { stand: true, label: "Stand up" };
    let hit;
    function test(point, radius, action) {
      diff.subVectors(point, camera.position);
      const depth = diff.dot(ray);
      if (depth <= 0 || depth > 3.85) return;
      const off = diff.addScaledVector(ray, -depth).length();
      if (off > radius) return;
      const score = off / radius + 0.14 * depth;
      if (!hit || score < hit.score) hit = { ...action, score };
    }
    function panel(center, n, width, height, action) {
      const dot = ray.dot(n);
      if (dot >= -0.05) return;
      const t = diff.subVectors(center, camera.position).dot(n) / dot;
      if (t <= 0 || t > 3.85) return;
      diff.addScaledVector(ray, -t);
      if (
        Math.abs(diff.y) > height / 2 ||
        Math.abs(diff.x * n.z - diff.z * n.x) > width / 2
      )
        return;
      if (!hit || t * 0.14 < hit.score) hit = { ...action, score: t * 0.14 };
    }
    if (!seat) {
      hit = duel?.hit(camera.position, ray);
      for (const activity of scene.userData.activities ?? [])
        test(activity.point, activity.radius, {
          activity,
          label: activity.label,
        });
      for (const cinema of cinemas)
        cinema.monitors.forEach((point, index) =>
          panel(point, cinema.normal, 0.68, 0.51, {
            cinema,
            index,
            label: "Play trailer",
          }),
        );
      for (const demo of demos) {
        if (demo.demo.switches) {
          const pick = demo.demo.switches.hit(camera.position, ray);
          if (pick && (!hit || pick.score < hit.score)) hit = { demo, ...pick };
          continue;
        }
        if (demo.demo.gardens) {
          if (demo.demo.stems.length === 3 || demo.demo.gift) continue;
          demo.demo.gardens.forEach((p, index) =>
            test(p.clone().setY(p.y + 0.28), 0.32, {
              demo,
              index,
              label:
                demo.variant === 6
                  ? "Lure fireflies here"
                  : "Pick " +
                    [
                      "peonies",
                      "sunflowers",
                      "irises",
                      "roses",
                      "lilies",
                      "hydrangeas",
                    ][index] +
                    " · " +
                    ((demo.demo.stems.length % 3) + 1) +
                    "/3",
            }),
          );
          continue;
        }
        if (demo.demo.drones) {
          demo.demo.drones.forEach(({ point, flying }, index) => {
            if (!flying)
              test(point, 0.235, { demo, index, label: "Flight check" });
          });
          continue;
        }
        if (demo.demo.guitars) {
          demo.demo.guitars.forEach(({ point, size, label }, index) =>
            panel(point, demo.normal, size * 0.42, size, {
              demo,
              index,
              label,
            }),
          );
          continue;
        }
        if (demo.kind === "bike")
          test(demo.demo.point, 0.39, {
            demo,
            index: 0,
            label: demo.demo.buttons[0],
          });
      }
      if (
        club &&
        !club.mic.comic &&
        ![...(club.audience?.values() ?? [])].includes(0)
      )
        test(club.mic.point, 0.47, { mic: club.mic, label: "Tell a joke" });
      if (printer) {
        const { point, options } = printer.press;
        if (performance.now() - printer.press.since >= 1500)
          test(point, 0.43, { printer, label: "Take print" });
        options.forEach(({ point, size, title }, index) =>
          panel(point, printer.normal, size, size, {
            printer,
            index,
            label: "Print " + title,
          }),
        );
      }
      if (vinyl) {
        for (const { design: index, point, size, title } of vinyl.sleeves)
          panel(point, vinyl.normal, size, size, {
            vinyl,
            index,
            label: "Play " + title,
          });
        const playback = {
          vinyl,
          label:
            performance.now() < vinyl.until
              ? "Stop record"
              : "Play next record",
        };
        // Keep the centre-ray tolerance and include the outer start button.
        test(vinyl.point, 0.38, playback);
        if (ray.y < -0.05) {
          const t = (vinyl.point.y + 0.06 - camera.position.y) / ray.y;
          const n = vinyl.normal;
          diff.copy(camera.position).addScaledVector(ray, t).sub(vinyl.point);
          if (
            t > 0 &&
            t <= 3.85 &&
            Math.abs(diff.dot(n)) <= 0.287 &&
            Math.abs(diff.x * n.z - diff.z * n.x) <= 0.527 &&
            (!hit || t * 0.14 < hit.score)
          )
            hit = { ...playback, score: t * 0.14 };
        }
      }
      if (fitting) {
        for (const preset of fitting.presets)
          panel(preset.center, tailor.normal, preset.width, preset.height, {
            fitting,
            preset,
            label: preset.label,
          });
        test(fitting.point, 0.29, { fitting, label: "Change outfit" });
        test(fitting.point.clone().setY(1.31), 0.23, {
          fitting,
          part: 1,
          label: "Fit another belt",
        });
        test(fitting.point.clone().setY(1.55), 0.19, {
          fitting,
          part: 2,
          label: "Change fabric",
        });
      }
      for (const installation of installations) {
        const { normal, point, width, height, label } = installation.display;
        if (installation.exhibit === 0)
          test(point, 0.79, { installation, label });
        else if (installation.display.trees) {
          for (const tree of installation.display.trees)
            panel(tree.point, normal, tree.width, tree.height, {
              installation,
              tree,
              label: "Water " + tree.title,
            });
        } else {
          panel(point, normal, width, height, { installation, label });
          for (const end of installation.display.ends ?? [])
            panel(end.point, end.normal, installation.display.depth, height, {
              installation,
              label,
            });
        }
      }
      for (const gate of gates)
        panel(gate.center, gate.normal, 1.44, 2.48, {
          gate,
          label: "Enter BLOCK " + gate.code,
        });
      for (const game of games)
        panel(game.point, game.normal, 0.78, 1.55, {
          game,
          label: game.hint ?? game.title,
        });
    }
    const meal = seat?.group.shop.playerMeal;
    if (meal?.state === "ready") {
      const point = meal.origin.clone();
      point.y += 0.08;
      test(point, 0.2, {
        meal,
        label: "Eat " + menu[Math.floor(seat.group.shop.id / 12)],
      });
    }
    if (!seat)
      for (const target of seats) {
        if (
          !target.available() ||
          camera.position.distanceToSquared(target.point) > 2.85 ** 2
        )
          continue;
        const { shop } = target.group;
        if (
          diff.subVectors(camera.position, shop.origin).dot(shop.normal) < -3.35
        )
          continue;
        test(target.point, target.group.table ? 0.48 : 0.58, {
          seat: target,
          label: "Sit down",
        });
      }
    for (const m of machines)
      if (!m.busy)
        test(m.button, 0.78, {
          m,
          label: m.cooldown ? "Not ready" : "Get a drink",
        });
    for (const shop of shops)
      for (const slot of shop.slots || []) {
        if (slot.empty || !slot.ready) continue;
        const point = slot.origin.clone();
        point.y += 0.13;
        const name = productName(shop.product);
        test(point, 0.32, { shop, slot, label: "Take " + name });
      }
    for (const actor of talkers) {
      if (!actor.visible) continue;
      if (flowers?.stems.length === 3) {
        const point = actor.position.clone();
        point.y += actor.scale.y * 0.17;
        if (
          point.distanceToSquared(camera.position) < 3.85 ** 2 &&
          speakerVisible(scene, actor, camera)
        )
          test(point, Math.max(0.35, Math.min(0.65, actor.scale.y * 0.37)), {
            actor,
            gift: true,
            label: "Give bouquet",
          });
        continue;
      }
      if (actor.userData.salon !== undefined) continue;
      if (actor.userData.sleeper !== undefined) {
        test(actor.position, 0.6, { actor, row: 16, label: "Talk" });
        continue;
      }
      if (club?.mic.comic?.a?.sprite === actor) {
        test(actor.position, club.mic.comic.cat ? 0.38 : 0.86, {
          cheer: club.mic.cheer,
          label: "Cheer up",
        });
        continue;
      }
      const { resident, owner } = actor.userData,
        cat = resident !== undefined && feline(resident);
      const shop = shops[owner];
      const row = shop
        ? ({
            tea: 15,
            keys: 12,
            record: 12,
            barber: 10,
            nails: 11,
            bar: 13,
            fishmonger: 14,
            repair: 6,
            bike: 6,
            drone: 6,
          }[[0, 7, 18, 19].includes(shop.dish) ? "tea" : shop.kind] ??
          (shop.kind === "cafe" ? 7 : shop.dish >= 0 ? 4 : 5))
        : cat
          ? 8
          : resident >= 5 && resident <= 7
            ? 9
            : resident % 4;
      const point = actor.position.clone();
      point.y += actor.scale.y * (cat ? 0 : 0.27);
      test(point, cat ? 0.36 : 0.46, {
        actor,
        row,
        label: (cat ? "Pet " : "Talk to ") + nameOf(actor.userData),
      });
    }
    if (
      !seat &&
      club?.mic.contains(camera.position) &&
      !club.mic.comic &&
      ![...(club.audience?.values() ?? [])].includes(0)
    )
      return { mic: club.mic, label: "Tell a joke" };
    return hit || (seat ? { stand: true, label: "Stand up" } : null);
  }
  function music(shop, now) {
    if (now < noteUntil) return;
    noteUntil = now + 1800;
    if (shop.vinyl) {
      if (performance.now() >= shop.vinyl.until) cue(shop.vinyl);
    } else soundEvent(shop.host, "melody");
    const origin = shop.host.clone();
    origin.y = 1.4;
    origin.project(camera);
    document.querySelector("#note").animate(
      [
        {
          transform:
            "translate(" +
            origin.x * document.body.clientWidth * 0.5 +
            "px," +
            -origin.y * document.body.clientHeight * 0.5 +
            "px) scale(.4)",
          opacity: 0,
        },
        { opacity: 1, offset: 0.25 },
        { opacity: 1, offset: 0.78 },
        { transform: "translate(-50%,10%) scale(2.7)", opacity: 0 },
      ],
      { duration: 950, easing: "ease-in" },
    );
  }
  const button = document.querySelector("#service");
  const label = button.querySelector("span");

  function begin(tap) {
    if (document.getElementById("menu")) return;
    current = focus(tap);
    if (current?.activity) return current.activity.run();
    if (current?.meal) {
      current.meal.state = "eating";
      current.meal.flight = { buyer: camera, t: 0 };
      soundEvent(current.meal.origin, "cafe");
      button.hidden = true;
      return;
    }
    if (current?.stand) return stand();
    if (current?.seat) return sit(current.seat);
    if (
      current?.removeLens ||
      current?.duel ||
      current?.cinema ||
      current?.demo ||
      current?.cheer ||
      current?.mic ||
      current?.printer ||
      current?.vinyl ||
      current?.fitting ||
      current?.installation ||
      current?.m ||
      current?.gate ||
      current?.game
    ) {
      trigger(current);
      return;
    }
    if (current?.actor) {
      const { actor, row } = current;
      const now = performance.now();
      const { resident, action } = actor.userData;
      if (
        resident !== undefined &&
        !feline(resident) &&
        (resident < 5 || resident > 7) &&
        [
          "street",
          "chat",
          "conversation",
          "meeting",
          "queue",
          "carry",
        ].includes(action)
      ) {
        actor.userData.conversation = {
          x: camera.position.x,
          z: camera.position.z,
          remaining: 5,
        };
      }
      if (current.gift) {
        flowers.gift = { actor, at: now, stems: flowers.stems };
        flowers.stems = [];
        const purring = resident !== undefined && feline(resident);
        if (purring) actor.userData.purrUntil = now + 2500;
        actor.userData.nextReply = now + 3000;
        reply = {
          actor,
          row: "flowers",
          line: gratitude(),
          purring,
          end: now + 3000,
        };
        button.hidden = true;
        return;
      }
      const group = seat?.group;
      if (
        group?.story &&
        group.guests.some((v) => v.stage === "meal" && v.a.sprite === actor)
      ) {
        group.story.advance(group.clock);
        return;
      }
      if (now < (actor.userData.nextReply ?? 0)) return;
      actor.userData.nextReply = now + 2250;
      let index;
      if (row === 8) {
        const purr = action === "sleep" || Math.random() < 0.5;
        // Match the synthesized call to the same line in the caption atlas.
        index = purr ? 24 * 4 + 1 : 8 * 4 + Math.floor(Math.random() * 4);
        if (purr) actor.userData.purrUntil = now + 2000;
        else soundEvent(actor.position, "meow", actor);
      } else {
        const draw = (actor.userData.greetings ??= greetingDeck(row));
        index = draw();
      }
      reply = {
        actor,
        row: Math.floor(index / 4),
        line: index % 4,
        end: now + 2250,
      };
      if (row === 12) music(shops[actor.userData.owner], performance.now());
      return;
    }
    if (current?.shop && purchase(current.shop, camera, current.slot)) {
      soundEvent(current.shop.host, current.shop.kind);
      button.hidden = true;
    }
  }
  button.onclick = () => begin();
  const onKey = (event) => {
    if (event.code === "KeyE" && !event.repeat) begin();
  };
  window.addEventListener("keydown", onKey);
  function update(now) {
    // Give players looking down at a device time to look back at its owner.
    if (
      reply?.pending &&
      now < reply.end &&
      speakerVisible(scene, reply.actor, camera)
    ) {
      reply.pending = false;
      reply.end = now + 2900;
    }
    if (reply && now < reply.end && !reply.pending && reply.actor.visible)
      say(
        { sprite: reply.actor, purring: reply.purring },
        reply.row,
        reply.line,
        camera,
        false,
        true,
      );
    else if (reply && (!reply.pending || now >= reply.end)) {
      say();
      reply = null;
    }
    if (reply?.pending) say();
    current = focus();
    for (const s of demos)
      if (s.demo.switches)
        s.demo.switches.hover = current?.demo === s ? current.index : -1;
    if (duel) duel.hover = current?.duel ? current.index : -1;
    const title = (!current || current.stand) && signName();
    if (title && !current) current = { label: title };
    button.disabled = !!title && !current?.stand;
    button.hidden = !current;
    if (current && label.textContent !== current.label)
      label.textContent = current.label;
  }
  return Object.assign(update, {
    vend: () => trigger(focus()),
    tap: (x, y) => begin({ x, y }),
    stand,
    dispose() {
      for (const shop of shops) delete shop.react;
      window.removeEventListener("keydown", onKey);
      button.onclick = null;
      button.hidden = true;
    },
    getSeat: () => seat,
  });
}
