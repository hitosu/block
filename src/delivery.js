import { joinQueue } from "./footTraffic.js";
import { choose, connect, lane, random, spawnPoint } from "./routes.js";

// The courier uses the same queue and stock transaction as a pedestrian.
export function courier(scene, a, guests, stops, speak) {
  const sources = stops.filter((s) => s.slots?.length);
  const owners = new Map(
    scene.children
      .filter((o) => o.userData.owner !== undefined)
      .map((o) => [o.userData.owner, o]),
  );
  const v = (a.guest = { a, stage: "patrol", nodes: [] });
  let recipient, walker, exit, parcel;
  function fly(stage, points) {
    v.stage = stage;
    v.nodes = points;
  }
  function goal() {
    const start = [a.x, a.z];
    if (random() < 0.24) {
      fly("patrol", connect(start, spawnPoint()));
      return;
    }
    const busy = sources.filter((s) => s !== v.stop && s.queue?.length);
    v.stop = choose(
      busy.length && random() < 0.6
        ? busy
        : sources.filter((s) => s !== v.stop),
    );
    v.stop.queue ??= [];
    fly("approach", connect(start, lane(v.stop, v.stop.entry)));
  }
  // Keep both types in rotation even on routes with few nearby recipients.
  let lastRecipient,
    streak = 0;
  function destination() {
    const start = [a.x, a.z];
    const available = guests.filter(
      (g) =>
        !g.a.sprite.userData.conversation &&
        g.stage === "street" &&
        !g.a.shelter &&
        !g.approach &&
        !g.invited &&
        !g.group &&
        !g.a.chat &&
        g.goal !== "meet" &&
        Math.hypot(g.a.x - a.x, g.a.z - a.z) < 24,
    );
    const person =
      available.length > 0 &&
      (streak >= 2 ? lastRecipient === "owner" : random() < 0.55);
    const kind = person ? "resident" : "owner";
    streak = lastRecipient === kind ? streak + 1 : 1;
    lastRecipient = kind;
    if (person) {
      walker = choose(available);
      recipient = walker.a.sprite;
      walker.stage = "receiving";
      walker.nodes = [[walker.a.x, walker.a.z]];
      exit = [walker.a.x, walker.a.z];
      const path = connect(start, exit);
      const [x, z] = path.at(-2) || start;
      const scale = 0.92 / Math.max(1, Math.hypot(x - exit[0], z - exit[1]));
      path[path.length - 1] = [
        exit[0] + (x - exit[0]) * scale,
        exit[1] + (z - exit[1]) * scale,
      ];
      fly("delivery", path);
    } else {
      const shop = choose(sources.filter((s) => s !== v.stop));
      recipient = owners.get(shop.id);
      exit = lane(shop, shop.entry);
      const p = shop.entry.clone().addScaledVector(shop.normal, -0.35);
      fly("delivery", [...connect(start, exit), [p.x, p.z]]);
    }
  }
  v.collect = () => {
    a.wait = 0.58;
    fly("pickup", [lane(v.stop, v.stop.entry)]);
  };
  v.arrive = () => {
    if (v.stage === "queue" || v.stage === "shopping") return true;
    v.nodes.shift();
    if (v.nodes.length) return true;
    switch (v.stage) {
      case "approach":
        if (!joinQueue(v)) goal();
        break;
      case "pickup":
        destination();
        break;
      case "delivery":
        a.yaw = Math.atan2(
          recipient.position.x - a.x,
          recipient.position.z - a.z,
        );
        parcel = v.stop.sendParcel(a.sprite, recipient);
        speak(a.sprite, 1);
        speak(recipient, 9, 1.12);
        a.wait = 0.68;
        fly("handoff", [[a.x, a.z]]);
        break;
      case "handoff":
        if (walker) {
          walker.stage = "street";
          walker.nodes = [];
          walker = null;
        }
        parcel = null;
        fly("return", [exit]);
        break;
      default:
        goal();
    }
    return true;
  };
  a.wait = 0;
  goal();
  return (camera, dt) => parcel?.(camera, dt);
}
