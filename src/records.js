// Original four-bar previews. Each beat is divided into four ticks.
const tracks = [
  ["Tidal Glass", 84, 62, [0, 5, 9, 12, 16, 14, 9, 5], [0, -5, -3, -5]],
  [
    "After Closing",
    92,
    60,
    [15, 14, 10, 7, 3, 5, 7, 10, 14, 12],
    [0, 5, 3, -2],
  ],
  ["Westbound", 124, 57, [0, 12, 7, 10, 12, 15, 14, 12, 7], [0, 3, 5, 7]],
  ["Blue Drift", 72, 65, [7, 14, 12, 3, 10, 7], [0, -2, -4, -2]],
  ["Two Carp", 97, 62, [12, 7, 5, 0, 5, 7, 14, 12, 7], [0, 5, 7, 5]],
  ["Rain Signal", 117, 59, [0, 0, 7, 12, 15, 10, 7, 3], [0, -2, 3, -5]],
  ["Night Flight", 79, 60, [4, 7, 11, 14, 12, 7, 4], [0, -3, -5, -7]],
  ["Pink Lagoon", 106, 64, [9, 7, 4, 7, 12, 14, 16, 12, 9], [0, -5, 2, -5]],
];
export function cue(r, index) {
  const now = performance.now();
  if (index === undefined && now < r.until) {
    r.until = now;
    return;
  }
  r.track = index ?? (r.track + 1) % tracks.length;
  r.started = now;
  r.phrase = 0;
  r.tick = -1;
  r.period = 15000 / tracks[r.track][1];
  r.until = now + r.period * 64;
}
export function recordSound(r, note) {
  const now = performance.now();
  if (now >= r.until) return false;
  const k = Math.floor((now - r.started) / r.period);
  if (k === r.tick) return true;
  r.tick = k;
  const [, bpm, base, melody, bass] = tracks[r.track];
  const hz = (n) => 440 * 2 ** ((base + n - 69) / 12);
  if (k % 4 === 0) note(r.point, hz(bass[k >> 4] - 24), 0.65, 0.13, "triangle");
  if (k % 8 === 4) note(r.point, hz(bass[k >> 4] - 5), 0.52, 0.042);
  const mask = [0x4949, 0x4925, 0x5555, 0x1111, 0x2525, 0x5a55, 0x9145, 0x494a][
    r.track
  ];
  if (mask & (1 << (k % 16))) {
    const f = hz(melody[r.phrase++ % melody.length]);
    note(
      r.point,
      f,
      bpm < 90 ? 1.1 : 0.58,
      0.076,
      r.track % 2 ? "triangle" : "sine",
    );
    note(r.point, f * 2.003, 0.22, 0.018);
  }
  if (bpm > 100 && k % 4 === 0) note(r.point, 138, 0.18, 0.08, "sine", 0, 0.32);
  return true;
}
export function recordShop(shop, x, w, place, plinth, pos) {
  shop.layout = "record";
  shop.host = pos(x, 0, -2.29);
  const ocean = shop.variant !== undefined,
    wood = 0x553039,
    trim = ocean ? 0x77ffec : 0xffbd67;
  const top = plinth(
    x,
    -1.68,
    w < 5 ? 1.21 : 1.88,
    0.81,
    0.65,
    ocean ? 0x193947 : wood,
  );
  const r = (shop.vinyl = {
    normal: shop.normal,
    point: pos(x, top + 0.01, -1.68),
    sleeves: [],
    speakers: [],
    track: -1,
    until: 0,
  });
  const size = w < 5 ? 0.54 : 0.73,
    step = size + 0.046;
  for (const side of [-1, 1]) {
    const u = x + side * (w < 5 ? 1.31 : 2.02);
    plinth(u, -1.81, step * 2 + 0.05, 1.75, 0.43, wood);
    for (const row of [0, 1]) {
      const y = 1.87 - size / 2 - row * step;
      for (const col of [-1, 1]) {
        const i = r.sleeves.length;
        r.sleeves.push({
          point: pos(u + (col * step) / 2, y, -1.57),
          size,
          title: tracks[i][0],
        });
      }
      place(
        "bar",
        u,
        y - size / 2 - 0.012,
        -1.54,
        step * 2,
        0.019,
        0.052,
        trim,
        -2,
      );
    }
    const sx = x + side * (w < 5 ? 0.406 : 0.72);
    place("case", sx, 0.608, -1.337, 0.34, 0.34, 0.06, wood);
    r.speakers.push(pos(sx, 0.608, -1.3));
  }
  place(
    "bar",
    x,
    top - 0.11,
    -1.32,
    w < 5 ? 1.14 : 1.78,
    0.02,
    0.027,
    trim,
    -2,
  );
}
