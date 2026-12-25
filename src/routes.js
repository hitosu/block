// Roads run along x = -32, 0, 32 and z = -48, -16, 16, 48.
export let seed =
  document.documentElement.dataset.seed ||
  new URLSearchParams(location.search || location.hash.slice(1)).get("seed") ||
  String(crypto.getRandomValues(new Uint32Array(1))[0]);
let state;
export function setSeed(code) {
  seed = code;
  state = 2166136261;
  for (const c of seed) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
}
setSeed(seed);
export function random() {
  state = (Math.imul(1664525, state) + 1013904223) >>> 0;
  return state / 4294967296;
}
export const choose = (list) => list[Math.floor(random() * list.length)];
export function shuffle(list, rng = random) {
  const copy = [...list];
  for (let j = copy.length - 1; j > 0; j--) {
    const k = Math.floor(rng() * (j + 1));
    [copy[j], copy[k]] = [copy[k], copy[j]];
  }
  return copy;
}
export function shuffledFor(list, code) {
  let state = 7;
  for (const c of code) state = Math.imul(state, 31) + c.charCodeAt(0);
  return shuffle(list, () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  });
}
export function tenants(shops) {
  if (seed === "classic") return [...shops];
  const cafes = shuffle(shops.filter((s) => s.kind === "cafe"));
  const retail = shuffle(shops.filter((s) => s.kind !== "cafe"));
  const slots = cafes.map((_, i) => i * 12 + choose([1, 4, 7, 10]));
  return shops.map((_, i) => (slots.includes(i) ? cafes.pop() : retail.pop()));
}
// Positive u follows local shop X. Depth is positive inside.
export function local(shop, u, depth) {
  const { x, z } = shop.origin,
    n = shop.normal;
  return [x + n.z * u - n.x * depth, z - n.x * u - n.z * depth];
}
export function lane(shop, anchor = shop.entry, offset = 0) {
  const n = shop.normal;
  const depth =
    (anchor.x - shop.origin.x) * n.x + (anchor.z - shop.origin.z) * n.z;
  return [
    anchor.x + n.x * (5 - depth) + offset * n.x,
    anchor.z + n.z * (5 - depth) + offset * n.z,
  ];
}
export function connect(a, b) {
  const [x, z] = a,
    [u, v] = b;
  const vertical = Math.abs(x - 32 * Math.round(x / 32)) < 3;
  const target = Math.abs(u - 32 * Math.round(u / 32)) < 3;
  if (vertical !== target) return [vertical ? [x, v] : [u, z], b];
  if (vertical) {
    if (Math.abs(x - u) < 4) return [[x, v], b];
    const cross = 16 + 32 * Math.round(((z + v) * 0.5 - 16) / 32);
    return [[x, cross], [u, cross], b];
  }
  if (Math.abs(z - v) < 4) return [[u, z], b];
  const cross = 32 * Math.round((x + u) / 64);
  return [[cross, z], [cross, v], b];
}
export function spawnPoint() {
  return random() < 0.5
    ? [choose([-32, 0, 32]) + random() * 3 - 1.5, random() * 96 - 48]
    : [random() * 64 - 32, choose([-48, -16, 16, 48]) + random() * 3 - 1.5];
}

// Keep dense atlas and simulation indices independent of the tenant identity.
// A singleton consumes no randomness so existing block codes stay stable.
export function selectShops(templates, catalog, rng = random) {
  const keys = new Set();
  const pools = templates.map(() => []);
  for (const item of catalog) {
    if (keys.has(item.key) || !pools[item.template])
      throw Error("Invalid tenant " + item.key);
    keys.add(item.key);
    pools[item.template].push(item);
  }
  const result = templates.map((unit) => {
    const pool = pools[unit.id];
    if (!pool.length) throw Error("Empty shop pool " + unit.id);
    const tenant =
      pool[
        pool.length === 1 || seed === "classic"
          ? 0
          : Math.floor(rng() * pool.length)
      ];
    return { ...unit, ...tenant, id: unit.id };
  });
  if (!result.some((s) => s.kind === "arcade")) {
    const candidate = catalog.find(
      (t) => (t.kind ?? templates[t.template].kind) === "arcade",
    );
    if (!candidate) throw Error("Block requires an arcade");
    const i = candidate.template;
    result[i] = { ...templates[i], ...candidate, id: i };
  }
  return result;
}
