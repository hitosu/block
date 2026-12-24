import { vessel } from "./props.js";
import { paperLantern } from "./forms.js";
// Ground floor in local shop coordinates. Positive Z points out to the street.
export function diningRoom(place, light, obstacle, pos, shop, coffee) {
  shop.layout = "cafe";
  const wood = [0x652334, 0x684039, 0x364545, 0x692337, 0x4e273b, 0x263a52][
      Math.floor(shop.id / 12)
    ],
    brass = 0xcc8747;
  place("panel", 0, 1.6, -3.66, 7.4, 3.2, 0.18, wood);
  place("panel", 0, 3.1, -1.85, 7.36, 0.21, 3.72, 0x50323b);
  place("panel", 0, 0.09, -1.81, 7.34, 0.04, 3.67, 0x754637);
  for (let j = -9; j <= 9; j++)
    place("bar", 0, 0.11, -1.8 + j * 0.19, 7.29, 0.012, 0.012, 0x321d29);
  place("panel", 0, 2.84, 0.03, 7.29, 0.62, 0.27, wood);
  place("bar", 0, 2.53, 0.19, 7.26, 0.055, 0.055, brass);
  // Split the kitchen counter so the chef can walk into the aisle.
  for (const side of [-1, 1]) {
    place("case", side * 1.94, 0.55, -2.55, 2.74, 0.96, 0.22, wood);
    place("case", side * 1.94, 1.05, -2.55, 2.8, 0.09, 0.36, brass);
    obstacle(side * 1.94, -2.55, 2.8, 0.36);
  }
  obstacle(0, -3.29, 7.33, 0.71);
  shop.host = pos(1.16, 0, -2.96);
  shop.front = pos(1.16, 1.096, -2.55);
  shop.back = pos(0.75, 1.13, -3.27);
  shop.product = 64 + Math.floor(shop.id / 12);
  shop.goods = [];
  place("panel", 0, 1.9, -3.51, 6.49, 1.66, 0.06, 0xf4c89f, 21);
  for (let level = 0; level < 2; level++) {
    const y = 1.1 + level * 0.68;
    place("case", 0, y, -3.32, 6.61, 0.055, 0.36, wood);
    for (let k = -12; k <= 12; k++) {
      if (level === 0 && Math.abs(k - 3) <= 1) continue;
      vessel(
        pos,
        shop.normal,
        k * 0.25,
        y + 0.0275,
        -3.32,
        0.27 + 0.08 * Math.cos(k * 5 + level),
        (12 + k + level * 3 + shop.id) % 8,
      );
    }
  }
  place("bar", 0, 2.69, -2.86, 5.94, 0.055, 0.065, 0xffb777, -2);
  light(0, 2.69, -2.86, 0xffb777, 4, 0.95);
  for (const s of [-1, 1]) {
    const x = s * 1.94;
    place("panel", s * 3.57, 1.56, -1.78, 0.17, 3.15, 3.72, wood);
    obstacle(s * 3.56, -1.78, 0.18, 3.73);
    for (const col of [0.83, 3.21])
      place("rod", s * col, 1.5, 0, 0.15, 3, 0.15, wood);
    place("panel", s * 3.42, 1.52, 0, 0.51, 3, 0.2, wood);
    place("case", s * 2.2, 0.425, 0, 2.78, 0.68, 0.17, wood);
    obstacle(s * 2.24, -0.72, 2.85, 1.77);
    for (let j = 0; j < 17; j++)
      place(
        "rod",
        s * (0.92 + j * 0.14),
        0.41,
        0.1,
        0.043,
        0.61,
        0.043,
        0xc38855,
      );
    place("case", s * 2.07, 0.76, 0.02, 2.62, 0.078, 0.32, brass);
    for (const dir of [-1, 1]) {
      place("case", x + dir * 0.87, 0.269, -0.98, 0.49, 0.304, 0.54, 0x8b2e39);
      place("case", x + dir * 1.175, 0.74, -0.99, 0.12, 1.12, 0.57, wood);
      place("case", x + dir * 1.1, 0.97, -0.99, 0.07, 0.53, 0.55, 0xa7443e);
      vessel(
        pos,
        shop.normal,
        x + dir * 0.24,
        0.885,
        -0.73,
        0.18,
        12 + ((shop.id + dir + 2) % 4),
      );
    }
    place("case", x, 0.835, -0.99, 0.79, 0.1, 1.11, 0x935039);
    place("rod", x, 0.465, -0.99, 0.145, 0.78, 0.145, wood);
    vessel(pos, shop.normal, x, 0.885, -0.69, 0.22, shop.id % 8);
    place("rod", x, 2.77, -0.65, 0.023, 0.61, 0.023);
    place("lamp", x, 2.409, -0.65, 1, 1, 1, wood);
    place("globe", x, 2.396, -0.65, 0.49, 0.13, 0.49, 0xffdea2, -2);
    light(x, 2.396, -0.65, 0xffbb73, 3.7, 1.03, 1.1);
    place("rod", s * 3.12, 2.59, 0.34, 0.022, 0.48, 0.022);
    paperLantern(place, s * 3.12, 2.06, 0.34, 0.45, 0.62, 0xff643b);
    light(s * 3.12, 2.06, 0.34, 0xff7241, 2, 0.65, 1.4);
  }
}
