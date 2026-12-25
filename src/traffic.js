import { choose, shuffle, random } from "./routes.js";
import { streetRoute } from "./footTraffic.js";
import { gates, entrances, walls } from "./district.js";
import { isWalker, roster } from "./cast.js";
import { errands } from "./streetLife.js";

// Reuse the actor slot, including its shadow, instead of adding/removing meshes.
export function gateTraffic(actors, visits) {
  const active = new Set(actors.map((a) => a.identity));
  const reserve = shuffle([...roster.keys()].filter((id) => isWalker(id) && !active.has(id)));
  let wait = 12,
    walker;
  return (dt) => {
    if (!reserve.length || !gates.length) return;
    if (walker) {
      const a = walker;
      if (a.next < a.route.length) return;
      if (a.transit === "departing") {
        const entry = choose(
          entrances.length && random() < 0.5
            ? entrances.filter((g) => g !== a.exit)
            : gates.filter(
                (g) => a.exit.side == null || g.side === (a.exit.side + 2) % 4,
              ),
        );
        const id = reserve.shift(),
          person = roster[id];
        reserve.push(a.identity);
        const [x, z] = entry.point;
        const n = entry.normal;
        const outside = [x + n.x * 1.12, z + n.z * 1.12];
        Object.assign(a, {
          x,
          z,
          offset: 0,
          pace: 0,
          identity: id,
          speed: person.speed,
          height: person.height,
          frames: person.frames,
          route: [entry.point, outside],
          next: 1,
          transit: "arriving",
        });
        a.sprite.name = person.name;
        Object.assign(a.sprite.userData, {
          resident: id,
          greetings: undefined,
          goal: "arriving",
        });
      } else {
        a.transit = null;
        if (a.guest) visits.changeGuest(a.guest, a.identity);
        else {
          a.route = errands(32, [a.x, a.z]);
          a.next = 1;
        }
        walker = null;
        wait = 16 + random() * 21;
      }
      return;
    }
    wait -= dt;
    if (wait > 0) return;
    wait = 3;
    const free = actors.filter((a, i) => {
      if (
        a.wait > 0 ||
        a.shelter ||
        a.chat ||
        a.sprite.userData.conversation ||
        a.carry > 0 ||
        a.buying
      )
        return false;
      const v = a.guest;
      return v
        ? v.stage === "street" &&
            !v.approach &&
            !v.pickupOrder &&
            !v.group &&
            !v.rush &&
            !v.invited &&
            ["shopping", "takeout"].includes(v.goal)
        : i >= 32 && i <= 35 && a.next < a.route.purchaseIndex;
    });
    if (!free.length) return;
    const a = (walker = choose(free));
    const distance = (g) => Math.hypot(g.road[0] - a.x, g.road[1] - a.z);
    a.exit = choose(
      [...(entrances.length && random() < 0.5 ? entrances : gates)]
        .sort((l, r) => distance(l) - distance(r))
        .slice(0, 3),
    );
    const start = [a.x, a.z];
    a.route = [...streetRoute(start, a.exit.road, walls), a.exit.point];
    a.next = 1;
    a.transit = "departing";
    if (a.guest) a.guest.stage = "departing";
    a.sprite.userData.goal = "departing";
  };
}
