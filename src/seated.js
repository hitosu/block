import * as pair0 from "./assets/booth-0.png";
import * as pair1 from "./assets/booth-1.png";
import * as pair2 from "./assets/booth-2.png";
import * as pair3 from "./assets/booth-3.png";
import * as pair4 from "./assets/booth-4.png";
import * as pair5 from "./assets/booth-5.png";
import * as pair6 from "./assets/booth-6.png";
import * as pair7 from "./assets/booth-7.png";
import * as pair8 from "./assets/booth-8.png";
import * as pair9 from "./assets/booth-9.png";
import * as pair10 from "./assets/booth-10.png";
import * as pair11 from "./assets/booth-11.png";
import * as pair12 from "./assets/booth-12.png";
import * as pair13 from "./assets/booth-13.png";
import * as pair14 from "./assets/booth-14.png";
import * as pair15 from "./assets/booth-15.png";
import * as pair16 from "./assets/booth-16.png";
import * as pair17 from "./assets/booth-17.png";
import * as pair18 from "./assets/booth-18.png";
import * as pair20 from "./assets/booth-20.png";
import * as pair21 from "./assets/booth-21.png";
import * as pair19 from "./assets/booth-19.png";
import * as pair22 from "./assets/booth-22.png";
import * as pair23 from "./assets/booth-23.png";
import * as pair24 from "./assets/booth-24.png";
import * as pair25 from "./assets/booth-25.png";
import * as pair26 from "./assets/booth-26.png";
import * as pair27 from "./assets/booth-27.png";
export const pairs = [
  pair0,
  pair1,
  pair2,
  pair3,
  pair4,
  pair5,
  pair6,
  pair7,
  pair8,
  pair9,
  pair10,
  pair11,
  pair12,
  pair13,
  pair14,
  pair15,
  pair16,
  pair17,
  pair18,
  pair19,
  pair20,
  pair21,
  pair22,
  pair23,
  pair24,
  pair25,
  pair26,
  pair27,
];

export const initialSeats = [
  [0, 1],
  [2, 3],
  ...Array.from({ length: 12 }, (_, i) => {
    const a = 8 + (i % 6) + 12 * Math.floor(i / 6);
    return [a, a + 6];
  }),
];
export const seating = new Map(
  [
    ...initialSeats,
    [32, 33],
    [34, 35],
    [39, 40],
    [41, 42],
    [43, 44],
    [45, 46],
    [47, 48],
    [49],
    ...Array.from({ length: 6 }, (_, i) => [50 + 2 * i, 51 + 2 * i]),
  ].flatMap((pair, sheet) =>
    pair.map((id, bottom) => [id, { sheet, bottom }]),
  ),
);
