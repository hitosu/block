// Opposite exits use the inverse step on the ring of six-digit base-36 codes.
export function doorLink(seed, side, ordinal) {
  const size = 36 ** 6;
  // The edge selects the neighbour. The ordinal only selects the arrival door.
  const step = ((1 + 16 * (side % 2)) * 1315423911) % size;
  const value = parseInt(seed.replace("-", ""), 36) % size;
  const destination = (value + size + (side < 2 ? step : -step)) % size;
  const raw = destination.toString(36).toUpperCase().padStart(6, "0");

  return {
    code: raw.slice(0, 3) + "-" + raw.slice(3),
    door: ((side + 2) % 4) + "-" + ordinal,
  };
}

// Fourteen-segment display plus two diagonal strokes for 1 and S.
// The zero is slashed so that destination codes never rely on O/0 guessing.
const strokes = {
  a: [0, 0, 44, 0],
  b: [44, 0, 44, 38],
  c: [44, 38, 44, 76],
  d: [44, 76, 0, 76],
  e: [0, 76, 0, 38],
  f: [0, 38, 0, 0],
  g: [0, 38, 22, 38],
  h: [22, 38, 44, 38],
  i: [22, 0, 22, 38],
  j: [22, 38, 22, 76],
  k: [0, 0, 22, 38],
  l: [44, 0, 22, 38],
  m: [0, 76, 22, 38],
  n: [44, 76, 22, 38],
  p: [0, 17, 22, 0],
  q: [0, 27, 44, 49],
};
const letters = {
  0: "abcdeflm",
  1: "pij",
  2: "abghed",
  3: "abcdgh",
  4: "fghbc",
  5: "afghcd",
  6: "afedcgh",
  7: "abc",
  8: "abcdefgh",
  9: "abcdfgh",
  A: "abcefgh",
  B: "aijbchd",
  C: "afed",
  D: "aijbcd",
  E: "afghed",
  F: "afegh",
  G: "afedch",
  H: "bcefgh",
  I: "aijd",
  J: "bcde",
  K: "fegln",
  L: "fed",
  M: "febckl",
  N: "febckn",
  O: "abcdef",
  P: "abfegh",
  Q: "abcdefn",
  R: "abfeghn",
  S: "afqcd",
  T: "aij",
  U: "febcd",
  V: "feml",
  W: "febcmn",
  X: "klmn",
  Y: "klj",
  Z: "almd",
  "-": "gh",
};
export function destinationPlate(ctx, code) {
  ctx.fillStyle = "#323c4e";
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = "#070c17";
  ctx.fillRect(10, 7, 492, 114);
  ctx.fillStyle = "#28313a";
  for (let y = 12; y < 120; y += 5)
    for (let x = 14; x < 500; x += 5) ctx.fillRect(x, y, 1, 1);
  ctx.save();
  ctx.translate(84, 26);
  for (const char of code) {
    for (const [id, [x, y, u, v]] of Object.entries(strokes)) {
      const lit = letters[char].includes(id);
      if (!lit && (id === "p" || id === "q")) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.atan2(v - y, u - x));
      const len = Math.hypot(u - x, v - y);
      ctx.fillStyle = lit ? "#ffce78" : "#211e21";
      if (lit) {
        ctx.shadowColor = "#ff6400";
        ctx.shadowBlur = 9;
      }
      ctx.beginPath();
      ctx.moveTo(1, 0);
      ctx.lineTo(5, -4);
      ctx.lineTo(len - 5, -4);
      ctx.lineTo(len - 1, 0);
      ctx.lineTo(len - 5, 4);
      ctx.lineTo(5, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.translate(60, 0);
  }
  ctx.restore();
  ctx.strokeStyle = "#63f4ed";
  ctx.lineWidth = 7;
  ctx.shadowBlur = 8;
  ctx.shadowColor = "#00daff";
  for (const x of [23, 42]) {
    ctx.beginPath();
    ctx.moveTo(x, 45);
    ctx.lineTo(x + 13, 64);
    ctx.lineTo(x, 83);
    ctx.stroke();
  }
}
