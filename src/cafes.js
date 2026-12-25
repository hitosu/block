import { streetRoute, joinQueue, queueFull, queueSpot } from "./footTraffic.js";
import { tryDemo } from "./showpieces.js";
import { comedy } from "./comedy.js";
import { soundEvent } from "./sound.js";
import {
  activityStop,
  startActivity,
  rushHours,
  shopAt,
  watchProjection,
} from "./neighborhood.js";
import { courier } from "./delivery.js";
import { shops } from "./shops.js";
import { seed, local, lane, shuffle, choose, random } from "./routes.js";
import { placeSetting, preloadSeats } from "./booths.js";
import {
  caption,
  consultation,
  exchange,
  storytelling,
  barConversation,
  seatedPause,
  deck,
  farewellPause,
  serviceVoices,
  speakerVisible,
} from "./dialogue.js";
import { purchase } from "./counters.js";

const soloSeconds = 30;

// Sheet neighbours share an atlas, never a timetable.
export function cafeVisits(scene, actors, walls) {
  const serving = deck(24, Math.random);
  const dining = shops.filter((s) => s.kind === "cafe" || s.format === "bar");
  const owners = new Map(
    scene.children
      .filter((o) => o.userData.owner !== undefined)
      .map((sprite) => [sprite.userData.owner, { sprite }]),
  );
  const club = shops.find((s) => s.mic),
    show = comedy(scene, club);
  let nextShow = 1;
  const stops = shops.filter((s) => !dining.includes(s));
  // Food counters participate in both the walk-up queue and seat reservations.
  const tables = [
    ...dining,
    ...stops.filter((s) => s.format === "counter"),
  ].flatMap((shop) =>
    (shop.kind === "cafe" ? [-1, 1] : [0]).map((table) => ({
      shop,
      table,
      guests: [],
      say: caption(scene),
    })),
  );
  scene.userData.seats = [];
  for (const shop of shops) {
    const groups = tables.filter((g) => g.shop === shop);
    for (const group of groups)
      for (const dir of [-1, 1]) {
        const n = shop.normal,
          booth = group.table !== 0;
        const [x, z] = booth
          ? local(shop, group.table * 1.94 + dir * 0.87, 0.98)
          : local(shop, shop.stoolCenter + dir * shop.stoolOffset, 0.56);
        const point = shop.origin.clone().set(x, booth ? 0.421 : 0.69, z);
        scene.userData.seats.push({
          point,
          group,
          dir,
          yaw: booth ? Math.atan2(dir * n.z, -dir * n.x) : Math.atan2(n.x, n.z),
          available: () =>
            !group.player &&
            !group.guests.some((v) => v.dir === dir && v.stage === "meal"),
          leave() {
            group.player = null;
            if (booth) shop.playerMeal = null;
            if (group.guests.some((v) => v.stage === "meal"))
              group.linger = 4 + random() * 3;
          },
          join() {
            group.linger = null;
            // An approaching guest can yield an empty chair to the player.
            const pending = group.guests.find((v) => v.dir === dir);
            if (pending) {
              group.guests.splice(group.guests.indexOf(pending), 1);
              pending.group = null;
              if (pending.stage === "street") decide(pending);
              else if (pending.stage === "entering") {
                pending.stage = "leaving";
                pending.nodes = pending.path
                  .slice(
                    0,
                    Math.max(1, pending.path.length - pending.nodes.length),
                  )
                  .reverse();
              }
            }
            if (booth) {
              const [x, z] = local(
                shop,
                group.table * 1.94 + dir * 0.219,
                1.075,
              );
              shop.playerMeal = {
                variant: (shop.ordersPlaced = (shop.ordersPlaced ?? 0) + 1) % 8,
                state: "waiting",
                origin: point.clone().set(x, 0.885, z),
              };
            }
            // Joining a chat-only diner also places an order for them.
            group.chatOnly = false;
            group.askToJoin = false;
            group.resting = false;
            group.rollIn = 5;
            group.clock = 0;
            group.story = null;
          },
        });
      }
  }
  preloadSeats();
  const sheets = [
    [0, 1],
    [2, 3],
    ...Array.from({ length: 12 }, (_, i) => {
      const a = 8 + (i % 6) + 12 * Math.floor(i / 6);
      return [a, a + 6];
    }),
  ];
  const seats = new Map(
    [
      ...sheets,
      [32, 33],
      [34, 35],
      [39, 40],
      [41, 42],
      [43, 44],
      [45, 46],
      [47, 48],
      [49],
    ].flatMap((pair, sheet) =>
      pair.map((id, bottom) => [id, { sheet, bottom }]),
    ),
  );
  function changeGuest(v, id) {
    Object.assign(v, seats.get(id), {
      last: null,
      stop: null,
    });
    decide(v);
  }
  const guests = sheets.flatMap((ids, sheet) =>
    ids.map((id, bottom) => {
      const a = actors[id],
        v = (a.guest = { a, sheet, bottom, nodes: [], stage: "free" });
      v.setting = placeSetting(v, scene);
      return v;
    }),
  );
  for (const a of actors.slice(39)) {
    const v = (a.guest = {
      a,
      ...seats.get(a.identity),
      nodes: [],
      stage: "free",
    });
    v.setting = placeSetting(v, scene);
    guests.push(v);
  }
  const stalls = stops.filter((s) => s.format === "takeout");
  const popular = choose(
    stalls
      .slice()
      .sort(
        (a, b) =>
          Math.hypot(a.entry.x, a.entry.z - 10) -
          Math.hypot(b.entry.x, b.entry.z - 10),
      )
      .slice(0, 2),
  );
  const rush = rushHours(stalls, guests, visit, popular);
  const meetingLine = caption(scene);
  let meeting = null,
    nextMeeting = 10;
  function endMeeting() {
    meetingLine();
    meeting = null;
    nextMeeting = 48 + random() * 50;
  }
  function travel(v, goal, end) {
    // Detach both before deciding again: decide() itself calls travel().
    if (meeting?.pair.includes(v)) {
      const partner = meeting.pair.find((other) => other !== v);
      endMeeting();
      decide(partner);
    }
    v.invited = false;
    v.approach = null;
    const { a } = v,
      start = [a.x, a.z];
    a.route = streetRoute(start, end, walls);
    // A fresh route has not taken a step yet. A second invitation this tick
    // must not immediately take the released partner as well.
    a.streetWalking = false;
    a.next = 1;
    a.wait = 0;
    v.goal = goal;
    v.stage = "street";
    v.nodes = [];
    a.sprite.userData.goal = goal;
  }
  function reserve(v, g, sitting = false) {
    const { shop, table } = g,
      stool = !table;
    if (!g.guests.length)
      Object.assign(g, {
        clock: 0,
        story: null,
        barChat: null,
        chatOnly: false,
        prefersSolo: !sitting && !g.player && random() < 0.2,
        served: false,
        chats: null,
        closing: false,
      });
    const dir = g.player
      ? -g.player.dir
      : g.guests.length
        ? -g.guests[0].dir
        : choose([-1, 1]);
    const u = table * 1.94 + dir * 0.54;
    const path = (
      shop.format === "counter"
        ? [
            [shop.stoolCenter + dir * shop.stoolOffset, -1.25],
            [shop.stoolCenter + dir * shop.stoolOffset, -0.24],
            [shop.stoolCenter + dir * (shop.stoolOffset - 0.25), 0.56],
          ]
        : stool
          ? [
              [shop.stoolCenter + dir * 0.33, -2.4],
              [shop.stoolCenter + dir * 0.33, 0.56],
              [shop.stoolCenter + dir * (shop.stoolOffset - 0.25), 0.56],
            ]
          : [
              [dir * 0.27, -2.43],
              [dir * 0.27, 0.3],
              [dir * 0.27, 2.01],
              [u, 2.01],
              [u, 0.995],
            ]
    ).map(([x, d]) => local(shop, x, d));
    Object.assign(v, {
      dir,
      path,
      group: g,
      stop: shop,
      pose: 0,
      drinkWait: 0,
      eatingTime: 0,
      portionTaken: false,
    });
    g.guests.push(v);
    travel(v, stool ? shop.format : "cafe", lane(shop, shop.entry, dir * 0.84));
    if (sitting) {
      v.stage = "meal";
      [v.a.x, v.a.z] = path.at(-1);
    }
  }
  function visit(v, shop) {
    v.stop = shop;
    shop.queue ??= [];
    travel(
      v,
      shop.mic
        ? "comedy"
        : shop.cabinets
          ? "arcade"
          : shop.parcels
            ? v.pickupOrder
              ? "collectParcel"
              : "dropParcel"
            : shop.laundry
              ? v.pickupOrder
                ? "collectLaundry"
                : "dropLaundry"
              : ["takeout", "counter"].includes(shop.format)
                ? "takeout"
                : "shopping",
      lane(shop, shop.entry, random() * 2 - 1),
    );
  }
  let player;
  function destination(list) {
    if (!player) return choose(list);
    const weights = list.map((item) => {
      const p = (item.shop ?? item).entry;
      return (
        1 +
        0.25 * Math.max(0, 1 - Math.hypot(p.x - player.x, p.z - player.z) / 16)
      );
    });
    let ticket = random() * weights.reduce((a, b) => a + b, 0);
    return list.find((_, i) => (ticket -= weights[i]) < 0) ?? list.at(-1);
  }
  function decide(v, turnedAway = false) {
    if (!turnedAway && v.pickupOrder && v.pickupOrder.remaining <= 0)
      return visit(v, v.pickupOrder.shop);
    const available = tables.filter(
      (g) =>
        g.shop !== v.stop &&
        !g.player &&
        g.linger == null &&
        (!g.guests.length ||
          (!g.prefersSolo &&
            !g.closing &&
            g.guests.length === 1 &&
            g.clock < 9)),
    );
    const open = available.filter((g) => g.guests.length);
    if (
      v.sheet !== null &&
      available.length &&
      (v.last === "shopping" || random() < 0.35)
    ) {
      reserve(
        v,
        destination(open.length && random() < 0.84 ? open : available),
      );
    } else {
      const options = stops.filter(
        (s) => s !== v.stop && !(s.dropPoint && v.pickupOrder),
      );
      visit(v, destination(options));
    }
  }
  // A reproducible camera fixture for artists. Regular seeds scatter all guests.
  if (seed === "classic") {
    for (const i of [2, 3, 5, 6, 10, 13]) {
      const shop = shops[[13, 49, 1, 37, 25, 61][(i - 2) % 6]];
      const g = tables.find(
        (t) => t.shop === shop && t.table === (i < 8 ? -1 : 1),
      );
      guests.filter((v) => v.sheet === i).forEach((v) => reserve(v, g, true));
    }
  }
  const initial = shuffle(
    guests.filter((v) => v.stage === "free" && v.a.identity < 39),
  );
  const extra = guests.filter((v) => v.a.identity >= 39);
  extra.forEach((v, i) =>
    i < 2
      ? visit(v, choose(stops.filter((s) => s.cabinets)))
      : i === 2
        ? visit(
            v,
            stops.find((s) => s.parcels),
          )
        : decide(v),
  );
  initial.sort(
    (a, b) =>
      Math.hypot(a.a.x - popular.entry.x, a.a.z - popular.entry.z) -
      Math.hypot(b.a.x - popular.entry.x, b.a.z - popular.entry.z),
  );
  const venues = shuffle(dining);
  for (const [i, v] of initial.entries()) {
    if (i >= 4 + venues.length && i < 6 + venues.length)
      visit(v, stops.filter((s) => s.laundry)[i - 4 - venues.length]);
    else if (i < 4) {
      // Stagger the first wave along the pavement, never inside the kiosk.
      const [x, z] = lane(popular);
      const n = popular.normal;
      const side =
        (i % 2 ? 1 : -1) * (1.8 + Math.floor(i / 2) * 2.6 + random());
      v.a.x = x + n.z * side;
      v.a.z = z - n.x * side;
      visit(v, popular);
      v.rush = true;
    } else if (i < 4 + venues.length && seed !== "classic") {
      const g = choose(tables.filter((t) => t.shop === venues[i - 4]));
      reserve(v, g);
    } else decide(v);
  }

  const voices = serviceVoices(scene);
  const dome = shops.find((s) => s.exhibit === 0);
  const astronomer = dome && owners.get(dome.id)?.sprite;
  let lastProjection = 0;
  const deliver = courier(scene, actors[5], guests, stops, voices.speak);
  function arrive(v) {
    if (v.arrive) return v.arrive();
    if (v.stage === "receiving") return true;
    if (v.stage === "street") {
      if (v.a.next !== v.a.route.length - 1) return false;
      if (v.goal === "meet") {
        v.stage = "meeting";
        return true;
      }
      const direct = !!v.approach;
      v.approach = null;
      const invited = v.invited;
      v.invited = false;
      if (v.group) {
        v.stage = "entering";
        v.nodes = v.path.slice(direct ? 1 : 0);
        return true;
      }
      v.rush = false;
      if (queueFull(v.stop)) {
        // Keep a pending collection for the next trip.
        decide(v, true);
        return true;
      }
      if (v.stop.cabinets || v.stop.mic || v.stop.exhibit === 0) {
        if (!startActivity(v)) decide(v);
        return true;
      }
      if ((invited || random() < 0.65) && startActivity(v)) return true;
      joinQueue(v);
      return true;
    }
    if (v.stage === "queue" || v.stage === "shopping" || v.stage === "meeting")
      return true;
    if (activityStop(v)) return true;
    v.nodes.shift();
    if (!v.nodes.length) {
      if (v.stage === "entering") {
        v.stage = "meal";
        v.group.askToJoin = Boolean(v.group.player);
        // Only guests who actually sit down with the player can skip food.
        v.group.chatOnly = Boolean(
          v.group.table && v.group.player && random() < 0.15,
        );
      } else if (v.stage === "leaving") {
        if (v.group) {
          const g = v.group;
          g.guests.splice(g.guests.indexOf(v), 1);
          if (g.player && !g.guests.length) {
            g.resting = true;
            g.rollIn = 20 + 5;
          }
          v.group = null;
          v.last = "meal";
        } else v.last = "shopping";
        decide(v);
      }
    }
    return true;
  }
  function line(shop, dt, camera) {
    shop.speak?.();
    const q = shop.queue;
    if (!q?.length) return;
    const { entry: p, normal: n } = shop;
    for (const [i, v] of q.entries()) {
      const a = v.a;
      const target = queueSpot(shop, i);
      v.nodes = [target];
      if (Math.hypot(a.x - target[0], a.z - target[1]) > 0.02) continue;
      a.yaw = Math.atan2(-n.x, -n.z);
      if (i || shop.refill || a.sprite.userData.conversation) continue;
      if (shop.dropPoint) {
        const clerk = owners.get(shop.id)?.sprite.position;
        if (
          clerk &&
          Math.hypot(clerk.x - shop.host.x, clerk.z - shop.host.z) > 0.025
        )
          continue;
      }
      v.stage = "shopping";
      shop.customer = true;
      v.elapsed += dt;
      if (shop.demo && v.elapsed <= dt) tryDemo(shop);
      if (shop.duel && v.elapsed <= dt)
        shop.duel.play(Math.floor(Math.random() * 3), true);
      if (
        shop.fitting &&
        performance.now() - (shop.fitting.last ?? -Infinity) > 14000 &&
        v.elapsed >= 3 &&
        v.elapsed - dt < 3
      ) {
        shop.fitting.look = (shop.fitting.look + 1) % 4;
        soundEvent(shop.fitting.point, "cloth");
      }
      if (shop.dropPoint) {
        if (v.elapsed <= dt)
          voices.speak(
            owners.get(shop.id)?.sprite,
            (shop.parcels ? 2 : 4) + Number(!!v.pickupOrder),
          );
        shop.exchange = {
          customer: a.sprite,
          collect: !!v.pickupOrder,
          elapsed: v.elapsed,
        };
        if (v.elapsed < 2.15) continue;
        shop.exchange = null;
        if (v.pickupOrder) {
          v.pickupOrder = null;
        } else v.pickupOrder = { shop, remaining: 45 };
      } else if (!shop.front) {
        const host = owners.get(shop.id);
        a.yaw = Math.atan2(shop.host.x - a.x, shop.host.z - a.z);
        const chat = (v.consultation ??= consultation(
          shop.exhibit ?? shop.kind,
        ));
        const turn = chat.line(v.elapsed);
        if (turn < 4) {
          const say = (shop.speak ??= caption(scene));
          if (
            turn >= 0 &&
            !(host.sprite.userData.nextReply > performance.now()) &&
            !(a.sprite.userData.nextReply > performance.now())
          )
            say(
              turn % 2 ? host : { sprite: a.sprite },
              chat.id,
              turn,
              camera,
              false,
              false,
              true,
            );
          continue;
        }
        v.consultation = null;
      } else {
        if (v.collect && v.elapsed <= dt) voices.speak(a.sprite, 0);
        if (v.elapsed < 2.15) continue;
      }
      if (
        shop.front &&
        !purchase(
          shop,
          a.sprite,
          choose(shop.slots.filter((slot) => !slot.empty)),
        )
      )
        continue;
      if (shop.front)
        voices.speak(owners.get(shop.id)?.sprite, shop.dish >= 0 ? 6 : 7);
      if (!v.collect && (shop.front || shop.dropPoint))
        voices.speak(a.sprite, 8, shop.front ? 1.15 : 0);
      shop.customer = false;
      q.shift();
      if (v.collect) {
        v.collect();
        break;
      }
      v.stage = "leaving";
      const offset =
        shop.format === "takeout" ? 0.87 : shop.front ? 0.53 : 0.36;
      v.nodes = [
        [p.x + n.z * offset, p.z - n.x * offset],
        [p.x + n.z * offset + n.x * 1.25, p.z - n.x * offset + n.z * 1.25],
      ];
      break;
    }
  }
  // Shared by player tables, the open mic and quiet storefronts.
  function redirectWalker(shop, group) {
    const passing = guests.filter(
      (v) =>
        (!group || v.sheet !== null) &&
        v.a.streetWalking &&
        !v.a.transit &&
        v.a.wait <= 0 &&
        !v.a.sprite.userData.conversation &&
        v.stage === "street" &&
        !v.rush &&
        !v.invited &&
        ["shopping", "takeout", "meet"].includes(v.goal) &&
        !v.pickupOrder &&
        !v.group &&
        !v.a.chat,
    );
    if (!passing.length) return false;
    const distance = ({ a }) =>
      (a.x - shop.entry.x) ** 2 + (a.z - shop.entry.z) ** 2;
    const visitor = passing.reduce((a, b) =>
      distance(a) <= distance(b) ? a : b,
    );
    if (group) reserve(visitor, group);
    else visit(visitor, shop);
    visitor.invited = true;
    return true;
  }
  let watchedShop,
    quiet = 0;
  function fillQuietShop(dt) {
    const shop = shopAt(shops, player);
    if (shop !== watchedShop) {
      watchedShop = shop;
      quiet = 0;
    }
    if (!shop) return;
    if (
      guests.some(
        (v) =>
          v.stop === shop &&
          (v.invited ||
            !["street", "meeting", "departing", "receiving"].includes(v.stage)),
      )
    ) {
      quiet = 0;
      return;
    }
    quiet += dt;
    if (quiet <= 8 + 1e-8) return;
    let group;
    if (
      dining.includes(shop) ||
      (shop.format === "counter" &&
        tables.some((g) => g.shop === shop && g.player))
    ) {
      const free = tables.filter((g) => g.shop === shop && !g.guests.length);
      group =
        free.find((g) => g.player && !g.resting) ?? free.find((g) => !g.player);
      if (!group) return;
    }
    if (
      shop.mic &&
      guests.some(
        (v) => v.stop === shop && v.goal === "comedy" && v.stage === "street",
      )
    )
      return;
    if (redirectWalker(shop, group)) quiet = 0;
  }
  function invite(g, dt) {
    if (!g.player || g.guests.length) return;
    g.rollIn -= dt;
    if (g.rollIn > 1e-8) return;
    g.resting = false;
    g.rollIn += 5;
    if (random() < 0.3) redirectWalker(g.shop, g);
  }
  function serveCounter(shop, seated, dt, leaving) {
    const food = shop.format === "counter";
    for (const v of seated) {
      if (food && v.portionTaken) continue;
      v.drinkWait = Math.max(0, v.drinkWait - dt);
      if (!food && leaving && Math.random() >= 0.4) continue;
      if (leaving || v.drinkWait <= 0) {
        const [x, z] = local(
          shop,
          shop.stoolCenter + v.dir * shop.stoolOffset,
          0.56,
        );
        const distance = (slot) =>
          (slot.origin.x - x) ** 2 + (slot.origin.z - z) ** 2;
        const slot = shop.slots
          .filter((slot) => !slot.empty)
          .sort((a, b) => distance(a) - distance(b))[0];
        // An empty counter costs a turn. Departure replaces the next turn.
        if (food) {
          // Wait for a real serving. No repeat orders or takeaway roll.
          if (slot && purchase(shop, v.a.sprite, slot)) v.portionTaken = true;
        } else {
          if (!leaving) v.drinkWait = 10 + Math.random() * 10;
          if (slot) purchase(shop, v.a.sprite, slot);
        }
      }
    }
  }
  function dine(g, dt, camera) {
    invite(g, dt);
    const { shop, guests } = g;
    g.say();
    // The player's order belongs to this sitting, independent of the NPC meal cycle.
    if (g.player && shop.playerMeal?.state === "waiting" && !shop.task)
      shop.task = { elapsed: 0, group: g, table: g.table };
    if (!guests.length || g.closing) return;
    const seated = guests.filter((v) => v.stage === "meal");
    if (!seated.length) return;
    if (g.table && !g.chatOnly && !g.served && !shop.task)
      shop.task = { elapsed: 0, group: g, table: g.table };
    // A reservation alone does not interrupt a conversation at the bar.
    if (
      shop.format === "bar" &&
      !g.player &&
      seated.length === 1 &&
      g.linger == null
    ) {
      const chat = (g.barChat ??= barConversation());
      const turn = chat.line(g.clock);
      const v = seated[0],
        host = owners.get(shop.id);
      v.pose = turn >= 0 && turn < 4 && turn % 2 === 0 ? 2 : 0;
      if (
        turn >= 0 &&
        turn < 4 &&
        host &&
        !(host.sprite.userData.nextReply > performance.now()) &&
        !(v.a.sprite.userData.nextReply > performance.now())
      )
        g.say(turn % 2 ? host : v.a, chat.id, turn, camera, true, false, true);
      g.clock += dt;
      const leaving =
        guests.length === 1 && g.clock >= chat.duration + farewellPause;
      serveCounter(shop, seated, dt, leaving);
      if (leaving) leaveTable(g, v);
      return;
    }
    if (seated.length !== guests.length) {
      if (!g.table) serveCounter(shop, seated, dt, false);
      return;
    }
    if (!g.chats && seated.length === 2) {
      const actors = seated.map((v) => v.a);
      // Draw consecutive scripts from the shuffled decks to avoid repeats.
      g.chats = [exchange(actors, true), exchange(actors, true)];
      g.secondAt = g.chats[0].duration + 3 * seatedPause();
      g.clock = 0;
    }
    const companion = g.player && seated.length === 1;
    const story = companion && (g.story ??= storytelling(g.askToJoin));
    const t = (g.clock += dt);
    let chat,
      line = -1,
      finished;
    if (story) {
      if (story.update(t)) line = story.line ?? 0;
      finished = story.done;
    } else if (seated.length === 2) {
      const second = g.secondAt;
      chat = g.chats[Number(t >= second)];
      const elapsed = t >= second ? t - second : t;
      line = chat.line(elapsed);
      finished = t >= second + chat.duration + farewellPause;
    } else finished = t >= soloSeconds;
    // A busy kitchen can outlast a conversation. Independent diners stay for food.
    const waitingForFood =
      ((g.table && !g.player) || shop.format === "counter") &&
      seated.some((v) => v.eatingTime < 1);
    const leaving =
      g.linger != null ? (g.linger -= dt) <= 0 : finished && !waitingForFood;
    if (!g.table) serveCounter(shop, seated, dt, leaving);
    for (const [k, v] of seated.entries()) {
      const talk = line >= 0 && (companion || (line < 4 && line % 2 === k));
      if (talk && companion) {
        if (!(v.a.sprite.userData.nextReply > performance.now())) {
          if (story.request != null)
            g.say(
              v.a,
              Math.floor(story.request / 4),
              story.request % 4,
              camera,
              true,
              true,
            );
          else g.say(v.a, "story", line, camera, true);
        }
      } else if (talk) g.say(v.a, chat.id, line, camera, true);
      v.pose = talk
        ? 2
        : ((g.served && g.table) || v.portionTaken) &&
            (t + v.dir * 1.4) % 5.2 < 2.05
          ? 1
          : 0;
      if (v.pose === 1) v.eatingTime += dt;
      if (leaving) leaveTable(g, v);
    }
  }
  function leaveTable(g, v) {
    g.linger = null;
    g.closing = true;
    v.stage = "leaving";
    v.nodes = v.path.slice(0, -1).reverse();
    const n = g.shop.normal;
    const [x, z] = v.nodes.at(-1);
    const pull =
      (x - g.shop.origin.x) * n.x + (z - g.shop.origin.z) * n.z - 1.25;
    v.nodes[v.nodes.length - 1] = [x - pull * n.x, z - pull * n.z];
    v.setting.clear();
    v.a.shade.visible = true;
  }
  function rendezvous(dt, camera) {
    if (!meeting) {
      nextMeeting -= dt;
      if (nextMeeting > 0) return;
      const free = shuffle(
        guests.filter(
          (v) =>
            !v.a.sprite.userData.conversation &&
            v.stage === "street" &&
            !v.a.shelter &&
            !v.approach &&
            !v.rush &&
            !v.invited &&
            v.goal !== "arcade" &&
            !v.stop?.dropPoint &&
            !v.pickupOrder &&
            !v.a.chat &&
            !v.group &&
            v.a.next === 1,
        ),
      );
      if (free.length < 2) return;
      const pair = free.slice(0, 2),
        place = choose(shops);
      pair.forEach((v, i) => {
        v.stop = null;
        travel(v, "meet", lane(place, place.entry, i ? 0.86 : -0.86));
      });
      meeting = { pair, t: 0, id: exchange(pair.map((v) => v.a)) };
    }
    const { pair, id } = meeting;
    if (!pair.every((v) => v.stage === "meeting")) return;
    if (pair.some((v) => v.a.sprite.userData.conversation)) {
      meetingLine();
      return;
    }
    const [a, b] = pair.map((v) => v.a);
    a.yaw = Math.atan2(b.x - a.x, b.z - a.z);
    b.yaw = a.yaw + Math.PI;
    meeting.t += dt;
    const line = id.line(meeting.t);
    if (line < 0 || (line === 4 && meeting.t < id.duration + farewellPause))
      return meetingLine();
    if (line < 4) meetingLine(pair[line % 2].a, id.id, line, camera);
    else {
      endMeeting();
      pair.forEach(decide);
    }
  }
  function update(dt, camera) {
    player = camera.position;
    voices.update(camera, dt);
    if (
      astronomer &&
      lastProjection !== dome.display.value &&
      performance.now() - dome.display.since < 2200 &&
      camera.position.distanceToSquared(dome.display.point) < 49 &&
      !(astronomer.userData.nextReply > performance.now()) &&
      speakerVisible(scene, astronomer, camera)
    ) {
      lastProjection = dome.display.value;
      voices.describeSky(astronomer, dome.display);
    }
    for (const v of guests) {
      if (v.pickupOrder) v.pickupOrder.remaining -= dt;
      if (v.switchIn != null) watchProjection(v, dt, scene, camera);
      if (v.stage === "play" && v.a.wait > 0 && (v.beep -= dt) <= 0) {
        const c = v.stop.cabinets[v.stop.audience.get(v)];
        soundEvent(c.point, "arcade", c.game);
        v.beep = 1.9 + random() * 2.6;
      }
    }
    const occupied = club?.mic.player;
    show(camera, dt);
    if (club?.mic.player && !occupied) {
      nextShow = 0;
      // A comic still walking to the microphone can take a listening spot.
      for (const [v, spot] of club.audience ?? []) {
        if (spot !== 0 || v.a.wait > 0 || club.mic.comic === v) continue;
        club.audience.delete(v);
        if (!startActivity(v)) {
          v.stage = "leaving";
          v.nodes = [local(club, club.mic.performerX, -1.25)];
        }
        break;
      }
    }
    if (club && (club.mic.recruit || (nextShow -= dt) <= 0)) {
      const mic = club.mic;
      mic.recruit = false;
      // Invite one performer first. As soon as the stage is taken, fill
      // both listening spots from the nearest walkers, not from other shops.
      const live = mic.player || mic.comic;
      const capacity = live ? (mic.comic?.a && !mic.comic.cat ? 3 : 2) : 1;
      nextShow = live ? 1 : 6;
      const audience = guests.filter(
        (v) =>
          v.stop === club &&
          (v.stage === "watch" ||
            (v.stage === "street" && v.goal === "comedy")),
      );
      for (let i = audience.length; i < capacity; i++)
        if (!redirectWalker(club)) break;
    }
    fillQuietShop(dt);
    rush(dt, camera);
    rendezvous(dt, camera);
    for (const shop of stops) line(shop, dt, camera);
    for (const shop of dining) {
      const t = shop.task;
      if (!t) continue;
      t.elapsed += dt;
      if (t.elapsed >= 5.9 && !t.delivered) {
        t.delivered = true;
        const diners =
          !t.group.chatOnly && t.group.guests.some((v) => v.stage === "meal");
        const order = t.group.player && shop.playerMeal?.state === "waiting";
        if (diners) t.group.served = true;
        if (order) shop.playerMeal.state = "ready";
        if (diners || order) t.line = 448 + serving();
      }
      if (t.line !== undefined) {
        const say = (shop.serveCaption ??= caption(scene));
        const host = owners.get(shop.id);
        if (
          t.elapsed < 8.1 &&
          host &&
          !(host.sprite.userData.nextReply > performance.now())
        )
          say(host, Math.floor(t.line / 4), t.line % 4, camera, false, true);
        else say();
      }
      if (t.elapsed >= 10) shop.task = null;
    }
    for (const g of tables) dine(g, dt, camera);
  }
  return {
    update,
    arrive,
    deliver,
    changeGuest,
    seated: (v, camera) => v.setting.show(camera),
  };
}
