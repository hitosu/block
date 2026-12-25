import { showcase } from "./showpieces.js";
import { paperLantern } from "./forms.js";
import { signSize } from "./shops.js";
import { recordShop } from "./records.js";
import { stage as comedyStage } from "./comedy.js";
import { gallery } from "./workshops.js";
import { install } from "./exhibits.js";
import { fitArcade } from "./arcade.js";
import { counter } from "./counters.js";
import { ornament, prop, vessel } from "./props.js";
import { palette } from "./art.js";
export const machines = [],
  stock = [];
const dark = 0x191827,
  metal = 0x57637a,
  wood = 0x78423e;

export function interiorSign(shop, x, w, place, light) {
  const { id, kind } = shop;
  const signY = ["ink", "barber", "books"].includes(shop.kind)
    ? 2.59
    : shop.key === "volt"
      ? 2.43
      : kind === "arcade" || shop.exhibit !== undefined
        ? 2.31
        : 2.17;
  const [span, height] = signSize(
    shop,
    w * 0.78,
    ["ink", "barber", "books"].includes(shop.kind)
      ? 0.5
      : kind === "arcade"
        ? 0.42
        : shop.key === "volt"
          ? 0.56
          : 0.78,
  );
  // Recess the light into the upper trim so it cannot obscure the artwork.
  const stripY = signY + height / 2 + 0.054;
  place(
    "panel",
    x,
    signY + 0.03,
    -2.797,
    span + 0.06,
    height + 0.12,
    0.05,
    dark,
  );
  place("panel", x, signY, -2.76, span, height, 0.03, 0xffffff, 32 + id * 2);
  place("bar", x, stripY, -2.765, span - 0.06, 0.036, 0.036, 0xffdfba, -2);
  light(x, stripY, -2.57, 0xffdfba, 3.55, 0.8);
}

export function retail(shop, corner, place, obstacle, light, pos) {
  const { id, tint, kind } = shop;
  const x = -corner * 1.48,
    w = corner ? 4.29 : 7.29;
  shop.frontage = w;
  const hand = corner || (id % 2) * 2 - 1;
  const has = (list) => list.split(" ").includes(kind);
  const layout =
    shop.format !== "shop"
      ? shop.format
      : has("barber nails ink")
        ? "studio"
        : has("repair drone tools radio watch bike limb battery wood")
          ? "workshop"
          : has("gallery jewel crystal mask kite orbit star scope")
            ? "gallery"
            : has("arcade dance movie keys drum phones")
              ? "stage"
              : has("tree herb flower pet fish fruit")
                ? "garden"
                : has("books speaker toys data camera paint board")
                  ? "aisles"
                  : "boutique";
  shop.layout = layout;
  shop.displaySpan = w * 0.32 - 0.81;
  const merch = x + hand * (w * 0.25);

  shop.host = pos(merch, 0, -1.47);
  const wall = [0x473044, 0x294456, 0x574143, 0x32374c, 0x254844][id % 5];
  const accent = palette[id % 5];
  place("panel", x, 1.53, -2.89, w, 3.15, 0.15, wall);
  obstacle(x, -2.89, w, 0.15);
  place("panel", x, 3.04, -1.46, w, 0.12, 3, metal);
  place("panel", x, 0.095, -1.45, w, 0.025, 2.96, wall);
  for (const side of [-1, 1]) {
    const sx = x + side * (w * 0.5 - 0.065);
    place("panel", sx, 1.54, -1.45, 0.13, 3.1, 2.94, wall);
    obstacle(sx, -1.45, 0.13, 2.94);
    place("rod", sx, 1.47, 0.02, 0.18, 2.85, 0.18, metal);
    place("rod", sx, 1.57, 0.125, 0.035, 2.15, 0.035, tint, -2);
  }
  place("panel", 0, 2.86, 0, 7.26, 0.54, 0.29, wall);
  if (corner) {
    place("panel", corner * 2.14, 1.47, 0, 2.97, 2.93, 0.22, wall);
    obstacle(corner * 2.14, 0, 2.97, 0.22);
    const u = corner * 1.44;
    place("case", u, 1.19, 0.145, 1.2, 2.22, 0.085, dark);
    place("case", u, 2.435, 0.148, 0.58, 0.226, 0.084, metal);
    place("bar", u, 2.56, 0.193, 0.54, 0.018, 0.06, 0xffdeaa, -2);
    const foot = pos(u, 0, 0.49),
      road = pos(u, 0, 5);
    shop.entrance = {
      point: [foot.x, foot.z],
      road: [road.x, road.z],
      center: pos(u, 1.19, 0.195),
      normal: shop.normal,
    };
  }
  shop.awning = id % 3 !== 0;
  if (shop.awning)
    place("awning", 0, 0, 0, 6.72, 1, 0.9, [wall, wood, dark][id % 3]);
  else
    for (const j of [0, 1, 2])
      place(
        "case",
        0,
        2.68 + j * 0.125,
        0.35,
        6.93,
        0.09,
        0.89 - j * 0.18,
        wall,
      );
  place("bar", x, 2.61, 0.24, w * 0.76, 0.047, 0.047, tint, -2);
  interiorSign(shop, x, w, place, light);
  const lamp = (u, z, color) => {
    place("rod", u, 2.83, z, 0.022, 0.34, 0.022, metal);
    ornament(pos, shop.normal, "pendant", u, 2.55, z, 0.53, 0.34, color);
    light(u, 2.44, z, color, 4.2, 0.94, 0.75);
  };
  if (kind === "drone") lamp(x, -1.34, tint);
  else {
    lamp(merch, -1.06, shop.dish >= 0 ? 0xffb362 : tint);
    if (!corner) lamp(x - hand * 1.69, -1.47, 0xffdeab);
  }
  light(x, 2.61, 0.24, tint, 3.85, 0.48);
  function plinth(u, z, width, height, depth, color = wall) {
    place("case", u, 0.1 + height / 2, z, width, height, depth, color);
    place("case", u, 0.1 + height, z, width + 0.04, 0.086, depth + 0.04, wood);
    obstacle(u, z, width + 0.04, depth + 0.04);
    return 0.1 + height + 0.086 / 2;
  }
  function ring(u, y, z, d, c, emit = -1) {
    place("ring", u, y, z, d, d, d, c, emit, Math.PI / 2);
  }
  function item(u, y, z, s, j) {
    if (kind === "keys") {
      stock.push({
        index: 32 + ((j + Math.round(y * 3)) % 4),
        point: pos(u, y, z),
        size: 0.55 * s,
        normal: shop.normal,
        angle: 0,
      });
      return;
    }
    if (kind === "books") {
      const model = (j + Math.round(y * 3)) % 4;
      const size = [0.39, 0.31, 0.36, 0.34][model] * s;
      stock.push({
        index: 24 + model,
        point: pos(u, y + size * 0.5, z),
        size,
        normal: shop.normal,
        angle: z > -2.3 ? Math.PI / 2 : 0,
      });
      return;
    }
    if (kind === "watch") {
      const model = (j + Math.round(y * 3)) % 4;
      const size = [0.31, 0.37, 0.29, 0.34][model] * s;
      stock.push({
        index: 20 + model,
        point: pos(u, y + size / 2, z),
        size,
        normal: shop.normal,
        angle: 0,
      });
      return;
    }
    const goods = {
      bike: [0, 1, 2, 3],
      tools: [2],
      repair: [2],
      radio: [5],
      arcade: [7],
      dumpling: [8],
      sushi: [9],
      skewer: [10],
      bread: [11],
      barber: [12],
      nails: [13],
      camera: [14],
      tree: [15],
    }[kind];
    if (goods) {
      const index = kind === "bike" ? (z > -1 ? 2 + (j % 2) : j % 3) : goods[0];
      const size = [
        0.4, 0.41, 0.26, 0.28, 0.29, 0.31, 0.46, 0.46, 0.24, 0.23, 0.18, 0.25,
        0.24, 0.19, 0.25, 0.45,
      ][index];
      stock.push({
        index,
        point: pos(u, y + size * 0.5, z),
        size,
        normal: shop.normal,
        angle: index < 2 ? Math.PI / 2 : ((j % 3) - 1) * 0.52,
      });
      return;
    }
    const paint = palette[(j + id) % 5];
    const parts = [];
    const part = (form, a, b, c, l, h, d, color = paint, lit = -1, angle = 0) =>
      parts.push([form, a, b - 0.36, c, l, h, d, color, lit, angle]);
    const ring = (cx, cy, cz, diameter, color) =>
      part(
        "ring",
        (cx - u) / s,
        (cy - y) / s,
        (cz - z) / s,
        diameter / s,
        diameter / s,
        0.05,
        color,
        -2,
      );
    if (has("gallery post cloth")) {
      if (kind === "gallery") {
        part("case", 0, 0.23, 0, 0.56, 0.46, 0.07, wood);
        part("panel", 0, 0.23, 0.039, 0.49, 0.39, 0.01, dark);
        part("globe", 0.08, 0.29, 0.051, 0.15, 0.15, 0.02, tint, -2);
        part("roof", -0.06, 0.15, 0.07, 0.31, 0.18, 0.031, paint);
      } else
        for (let k = 0; k < 3; k++) {
          part(
            "case",
            0,
            k * 0.098 + 0.055,
            0,
            0.47,
            0.093,
            0.29,
            kind === "post" ? 0xbb966b : palette[(j + k + 2) % 5],
          );
          if (kind === "post")
            part(
              "case",
              0.08,
              k * 0.098 + 0.055,
              0,
              0.052,
              0.096,
              0.296,
              0xe9ca99,
            );
        }
    } else if (kind === "limb") {
      part("drum", 0, 0.12, 0, 0.18, 0.24, 0.2, metal);
      part("case", 0, 0.32, 0, 0.24, 0.2, 0.14, dark);
      for (let k = -2; k < 3; k++)
        part(
          "rod",
          0.052 * k,
          0.46 - 0.021 * Math.abs(k),
          0,
          0.041,
          0.17 - 0.023 * Math.abs(k),
          0.046,
          paint,
        );
      part("globe", 0, 0.32, 0.08, 0.08, 0.08, 0.04, tint, -2);
    } else if (kind === "fish") {
      part("case", 0, 0.05, 0, 0.58, 0.1, 0.28, dark);
      part("panel", 0, 0.24, -0.114, 0.56, 0.39, 0.035, 0x196aa1);
      part("globe", 0, 0.26, 0, 0.32, 0.17, 0.13, 0xff9742);
      part("roof", -0.19, 0.24, 0, 0.13, 0.16, 0.08, paint);
      part("globe", 0.081, 0.28, 0.062, 0.031, 0.031, 0.031, dark);
      part("bar", 0, 0.44, 0, 0.58, 0.035, 0.07, 0x80efff, -2);
    } else if (kind === "board" || kind === "skate") {
      part("globe", 0, 0.27, 0, 0.206, 0.559, 0.071, paint);
      part("rod", 0, 0.27, 0.036, 0.017, 0.488, 0.018, tint, -2);
      if (kind === "skate")
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            part(
              "globe",
              a * 0.1,
              0.27 + b * 0.17,
              0.08,
              0.082,
              0.082,
              0.082,
              dark,
            );
    } else if (has("data speaker")) {
      part("case", 0, 0.24, 0, 0.69, 0.46, 0.38, metal);
      if (kind === "data")
        part("case", 0, 0.245, 0.21, 0.55, 0.36, 0.055, paint, -2);
      if (kind === "speaker")
        part("drum", 0, 0.24, 0.22, 0.32, 0.08, 0.32, dark, -1, Math.PI / 2);
    } else if (has("watch compass glasses neon phones orbit washer")) {
      const dia = 0.48 * s;
      if (has("watch compass washer"))
        part("drum", 0, 0.29, 0, 0.51, 0.12, 0.51, dark, -1, Math.PI / 2);
      const pair = kind === "glasses";
      for (const a of pair ? [-0.225, 0.225] : [0])
        ring(
          u + a * s,
          y + 0.29 * s,
          z + 0.08 * s,
          dia * (pair ? 0.78 : 1),
          paint,
          -2,
        );
      if (pair) part("bar", 0, 0.29, 0, 0.48, 0.038, 0.038, metal);
      if (has("watch compass"))
        part("rod", 0, 0.37, 0.11, 0.025, 0.17, 0.025, paint, -2);
      if (has("orbit"))
        part("globe", 0, 0.29, 0.08, 0.16, 0.16, 0.16, paint, -2);
      if (kind === "phones")
        for (const a of [-0.24, 0.24])
          part("globe", a, 0.21, 0, 0.14, 0.27, 0.15);
    } else if (has("tree flower herb pet")) {
      part("drum", 0, 0.126, 0, 0.32, 0.24, 0.32, wood);
      for (let k = -1; k <= 1; k++) {
        part("rod", k * 0.09, 0.35, 0, 0.018, 0.25, 0.018, 0x46865a);
        part(
          "globe",
          k * 0.1,
          0.55 - 0.06 * Math.abs(k),
          0,
          0.22,
          0.22,
          0.24,
          kind === "flower" ? paint : 0x418563,
        );
      }
    } else if (has("skewer dumpling bread fruit sushi ice mochi shell")) {
      part("drum", 0, 0.04, 0, 0.54, 0.065, 0.54, dark);
      if (kind === "skewer") part("rod", 0, 0.33, 0, 0.023, 0.61, 0.023, wood);
      for (let k = -1; k <= 1; k++)
        part(
          "globe",
          kind === "skewer" ? 0 : k * 0.145,
          kind === "skewer" ? 0.31 + k * 0.14 : 0.15,
          0,
          kind === "bread" ? 0.29 : 0.148,
          kind === "sushi" ? 0.089 : 0.15,
          0.18,
          [0xe5a457, 0xff795d, 0xffdaa1][k + 1],
        );
    } else if (kind === "scope") {
      part("case", 0, 0.22, 0, 0.5, 0.32, 0.22, dark);
      part("drum", 0, 0.22, 0.16, 0.24, 0.28, 0.24, metal, -1, Math.PI / 2);
      ring(u, y + 0.22 * s, z + 0.31 * s, 0.2 * s, tint, -2);
    } else if (has("flute wood keys tools paint ink nails chime")) {
      for (let k = 0; k < 5; k++) {
        const h = kind === "nails" ? 0.15 : 0.26 + 0.13 * Math.cos(j + k);
        part(
          has("keys wood") ? "case" : "rod",
          -0.22 + k * 0.11,
          h * 0.5,
          0,
          0.09,
          h,
          0.09,
          palette[(j + k) % 5],
        );
        if (kind === "nails")
          part("rod", -0.22 + k * 0.11, h + 0.056, 0, 0.05, 0.11, 0.05, dark);
      }
    } else if (has("lamp umbrella rocket star kite crystal jewel")) {
      part("rod", 0, 0.24, 0, 0.04, 0.45, 0.04, metal);
      part(
        has("lamp umbrella") ? "lamp" : "roof",
        0,
        0.46,
        0,
        0.7,
        kind === "rocket" ? 0.58 : 0.29,
        0.7,
        paint,
        -2,
      );
      if (has("crystal jewel kite"))
        part("roof", 0, 0.207, 0, 0.7, 0.24, 0.7, tint, -1, Math.PI);
    } else if (has("mask toys")) {
      part("globe", 0, 0.27, 0, 0.42, 0.5, 0.32, paint);
      part("case", 0, 0.29, 0.143, 0.32, 0.079, 0.045, tint, -2);
      if (kind === "toys")
        for (const a of [-0.17, 0.17])
          part("globe", a, 0.48, 0, 0.16, 0.16, 0.16, paint);
    } else if (!has("kettle pots drum")) {
      vessel(pos, shop.normal, u, y, z, s * 0.33, 12 + ((j + id) % 4));
      return;
    } else {
      part("drum", 0, 0.17, 0, 0.24, 0.33 + 0.06 * Math.sin(j), 0.24, paint);
      part("drum", 0, 0.15, 0, 0.253, 0.091, 0.253, 0xffd5a2);
    }
    prop(pos(u, y + 0.36 * s, z), shop.normal, 0.97 * s, parts);
  }
  const service = layout === "studio" || ["repair"].includes(kind);
  const opposite = x - hand * w * 0.29;
  const width = corner ? 1.25 : 2.35;
  const shelf = (u, z, span, count, levels) => {
    for (let row = 0; row < levels; row++) {
      const h = 0.58 + row * 0.65;
      place("case", u, h, z, span, 0.07, 0.43, wood);
      for (let j = 0; j < count; j++)
        item(u + ((j + 0.5) / count - 0.5) * span, h + 0.035, z, 0.79, j + row);
    }
    obstacle(u, z, span, 0.43);
  };
  const desk = (u, z, span) => {
    const top = plinth(u, z, span, 0.915, 0.76);
    place("bar", u, 0.77, z + 0.39, span * 0.92, 0.024, 0.024, tint, -2);
    shop.perch = pos(u, top, z + 0.065);
  };
  showcase(shop);
  const instrument = shop.demo?.buttons && !has("bike repair chips");
  function stageInstrument(u, z) {
    const top = plinth(u, z, kind === "dance" ? 0.8 : 1.16, 0.8, 0.78, metal);
    shop.demo.point = pos(u, top, z);
  }
  const role = ["movie", "bike", "repair"].indexOf(kind);
  if (shop.key === "volt") {
    shop.layout = "gallery";
    shop.host = pos(x, 0, -1.9);
    const colors = [0x5decff, 0xff5093, 0xffb839, 0x43ffae];
    const size = corner ? 1.24 : 1.51;
    const guitars = [
      "Frostbite",
      "Sakura Drive",
      "Road Hazard",
      "Ghost Vine",
    ].map((name, i) => {
      const u =
        x +
        Math.sign(i - 1.5) * (w * 0.205 + (i === 0 || i === 3 ? w * 0.15 : 0));
      const trim = colors[i];
      place("case", u, 1.26, -2.72, size * 0.43, size + 0.16, 0.1, 0x151424);
      place(
        "bar",
        u,
        1.26 + size * 0.5,
        -2.65,
        size * 0.4,
        0.024,
        0.04,
        trim,
        -2,
      );
      place(
        "bar",
        u,
        1.26 - size * 0.5,
        -2.65,
        size * 0.4,
        0.024,
        0.04,
        trim,
        -2,
      );
      const top = plinth(u, -2.42, size * 0.4, 0.28, 0.43, 0x1e1924);
      for (let j = -2; j <= 2; j++)
        place(
          "bar",
          u,
          top - 0.18 + j * 0.032,
          -2.19,
          size * 0.34,
          0.012,
          0.014,
          0x786c7d,
        );
      return { point: pos(u, 1.26, -2.57), label: "Play " + name, size };
    });
    shop.demo = { guitars, count: 0, at: -Infinity, point: guitars[0].point };
  } else if (shop.exhibit !== undefined) {
    install(shop, x, w, hand, place, plinth, light, pos);
  } else if (kind === "comedy") {
    comedyStage(shop, x, w, place, light, pos);
  } else if (kind === "gallery") {
    gallery(shop, x, w, place, plinth, pos);
  } else if (kind === "record") {
    recordShop(shop, x, w, place, plinth, pos);
  } else if (kind === "cloth") {
    const stand = x + hand * w * 0.296,
      mirrorX = x - hand * w * 0.33;
    shop.host = pos(x - hand * 0.34, 0, -1.79);
    obstacle(x - hand * 0.34, -1.79, 1.23, 0.87);
    shop.mirror = pos(mirrorX, 1.14, -2.714);
    place(
      "ring",
      mirrorX,
      1.14,
      -2.72,
      0.92,
      0.07,
      1.79,
      0xffca80,
      -2,
      Math.PI / 2,
    );
    shop.fitting = {
      point: pos(stand, 0.98, -0.83),
      look: 0,
      sash: 0,
      fabric: 0,
      rail: [],
      presets: [],
    };
    plinth(stand, -0.83, 0.83, 0.085, 0.75, wood);
    const count = corner ? 3 : 5;
    const spacing = corner ? 0.48 : 0.55;
    const span = (count - 1) * spacing + 0.66;
    // Leave room for the end posts and sleeves inside the wall trim.
    const rail = x + hand * ((w - span) * 0.5 - 0.26);
    place("case", rail, 1.84, -2.49, span + 0.1, 0.038, 0.04, 0xbc8648);
    for (const sign of [-1, 1])
      place(
        "rod",
        rail + sign * span * 0.5,
        1,
        -2.49,
        0.047,
        1.68,
        0.047,
        metal,
      );
    for (let i = 0; i < count; i++)
      shop.fitting.rail.push(
        pos(rail + (i - (count - 1) * 0.5) * spacing, 1.86, -2.49),
      );
    stock.push({
      index: 36,
      point: pos(stand, 0.228, -0.83),
      normal: shop.normal,
      size: 1.48,
      angle: 0,
      fitting: shop.fitting,
    });
    shop.fitting.rail.forEach((point, i) => {
      const size = corner ? 0.64 : 0.71;
      const outfit = { look: i % 4, sash: 0, fabric: i === 4 ? 3 : 0 };
      shop.fitting.presets.push({
        outfit,
        center: point.clone().setY(point.y - size / 2),
        width: spacing,
        height: size,
        label:
          "Try on " +
          [
            "crane haori",
            "floral kimono",
            "street jacket",
            "long coat",
            "violet haori",
          ][i],
      });
      stock.push({
        index: 40 + outfit.look,
        point,
        normal: shop.normal,
        size,
        angle: 0,
        fitting: outfit,
      });
    });
    lamp(stand, -0.84, 0xffc984);
    light(mirrorX, 1.77, -2.58, 0xffbf80, 1.8, 0.52);
  } else if (kind === "post") {
    const top = plinth(x, -1.64, w * 0.68, 0.86, 0.59, 0x344866);
    shop.host = pos(x, 0, -2.11);
    shop.idleSpan = Math.min(0.86, w * 0.17);
    shop.dropPoint = pos(x, top, -1.53);
    shop.parcels = [];
    const add = (u, y, z, style, width) =>
      shop.parcels.push({ point: pos(u, y, z), style, width });
    // The first parcel rides on the manual sorter.
    add(x - w * 0.24, top, -1.64, 8, 0.49);
    add(x + w * 0.24, top, -1.64, 7, 0.49);
    for (const sign of [-1, 1]) {
      const count = corner ? 2 : 3,
        center = x + sign * w * 0.29;
      for (let r = 0; r < 3; r++) {
        const y = 0.47 + r * 0.56;
        place("case", center, y, -2.63, count * 0.51, 0.066, 0.4, wood);
        for (let k = 0; k < count; k++)
          add(
            center + (k - (count - 1) / 2) * 0.49,
            y + 0.033,
            -2.61,
            (k + r * count + (sign > 0 ? 6 : 0)) % 12,
            0.39 + 0.045 * ((k + r) % 3),
          );
      }
    }
  } else if (kind === "drone") {
    // Each dock has its own departure lane, even in a corner unit.
    const drones = [];
    const dock = (u, z, top, side) => {
      const size = 0.29;
      place("drum", u, top + 0.022, z, 0.51, 0.044, 0.51, dark);
      place("drum", u, top + 0.046, z, 0.46, 0.008, 0.46, tint, -2);
      const point = pos(u, top + 0.05 + size / 2, z);
      const i = drones.length;
      const flight = {
        point,
        home: point.clone(),
        flying: false,
        elapsed: 0,
        side,
        duration: 6.4 + i * 0.56,
        target: pos(
          x + side * w * (i === 1 ? 0.27 : 0.1),
          1.98 + (i % 2) * 0.37,
          z > -1 ? -2.12 : -0.46,
        ),
      };
      drones.push(flight);
      stock.push({
        index: 4,
        point,
        size,
        normal: shop.normal,
        angle: -side * 0.42,
        flight,
      });
    };
    desk(merch, -0.48, width);
    for (const dir of [-1, 1])
      dock(merch + hand * dir * width * 0.26, -0.48, shop.perch.y, hand);
    shop.perch = null;
    for (const z of [-0.56, -1.95])
      dock(
        opposite,
        z,
        plinth(opposite, z, 0.76, z > -1 ? 0.67 : 0.96, 0.72, metal),
        -hand,
      );
    shop.demo = { drones, tile: 1, count: 0, point: drones[0].point };
  } else if (kind === "arcade") {
    fitArcade(shop, x, w, pos, obstacle, light);
  } else if (role >= 0) {
    const stage = role === 0,
      bench = role === 2;
    const base = stage ? 0.185 : 0.11;
    const center = stage ? x - w / 2 + 1.02 : x;
    const depth = stage ? -0.8 : -1.71;
    const target = center + (stage ? 0.31 : bench ? 0.36 : 0.35);
    if (stage) place("case", center, 0.137, depth, 1.66, 0.09, 0.94, wood);
    const top = bench ? plinth(target, -1.71, 1.08, 0.59, 0.8, metal) : base;
    const h = [1.46, 0.91, 0.39][role];
    shop.host = pos(center - (stage ? 0.31 : 0.5), 0, depth + 0.03);
    shop.station = { role, target: pos(target, top, depth) };
    if (role === 1) shop.demo.point = pos(target, top + h / 2, depth);
    if (bench) {
      const u = x + w / 2 - 0.83;
      const y = plinth(u, -0.58, 1.18, 0.78, 0.74, metal);
      shop.demo.point = pos(u, y, -0.58);
    }
    if (role !== 1)
      stock.push({
        index: 28 + role,
        point: pos(target, top + h * 0.5, depth),
        normal: shop.normal,
        size: h,
        angle: bench ? Math.PI / 2 : 0,
      });
    if (stage) obstacle(center, depth, 1.66, 0.94);
    else obstacle(x, -1.68, 2.26, 0.79);
    if (stage) {
      const count = corner ? 3 : 5,
        span = w * 0.83;
      place("case", x, 0.63, -2.55, span, 0.08, 0.48, wood);
      obstacle(x, -2.55, span, 0.48);
      shop.monitors = [];
      for (let i = 0; i < count; i++) {
        const u = x + ((i + 0.5) / count - 0.5) * span;
        const paint = [0x285054, 0x823936, 0x514560, 0x364760, 0x786044][i];
        for (const sign of [-1, 1])
          place("panel", u + sign * 0.29, 0.706, -2.56, 0.12, 0.072, 0.3, dark);
        place("case", u, 1.045, -2.56, 0.9, 0.61, 0.435, paint);
        place("panel", u, 1.045, -2.33, 0.84, 0.545, 0.046, 0x272330);
        for (const y of [1.21, 1.104]) {
          place(
            "drum",
            u + 0.338,
            y,
            -2.3,
            0.088,
            0.045,
            0.088,
            0xa68c70,
            -1,
            Math.PI / 2,
          );
          place(
            "bar",
            u + 0.338,
            y + 0.017,
            -2.274,
            0.009,
            0.029,
            0.005,
            0xffefc9,
          );
        }
        for (let j = 0; j < 7; j++)
          place(
            "bar",
            u + 0.338,
            0.85 + j * 0.023,
            -2.304,
            0.109,
            0.011,
            0.009,
            0x070912,
          );
        place(
          "bar",
          u + 0.338,
          1.025,
          -2.303,
          0.044,
          0.011,
          0.009,
          0x6effbc,
          -2,
        );
        shop.monitors.push(pos(u - 0.064, 1.045, -2.304));
      }
    } else shelf(x, -2.57, w * 0.68, corner ? 3 : 5, 1);
  } else if (shop.format !== "shop") {
    counter(shop, x, w, hand, place, pos, plinth, obstacle, ring);
    if (instrument) stageInstrument(x - hand * (w * 0.5 - 0.92), -0.56);
    else if (kind === "chips") {
      shop.demo.point = pos(x - hand * (w / 2 - 0.145), 1.56, -0.83);
      shop.demo.normal = pos(hand, 0, 0).sub(shop.origin);
    } else if (kind === "limb") {
      const u = x - hand * (w * 0.5 - 0.92);
      const top = plinth(u, -0.56, 1.16, 0.79, 0.77, metal);
      shop.duelPoint = pos(u, top, -0.56);
      place("bar", u, top - 0.14, -0.165, 1.02, 0.026, 0.02, 0x52efda, -2);
    }
  } else if (service) {
    shop.host = pos(x, 0, -1.58);
    const mirrorX = x - hand * (kind === "barber" ? 0.45 : 0.83);
    if (kind === "barber") {
      shop.chair = pos(mirrorX, 0, -1.72);
      obstacle(mirrorX, -1.72, 1.64, 0.94);
      place("case", mirrorX, 0.83, -2.63, 1.48, 0.072, 0.28, wood);
    } else if (kind === "ink") {
      shop.chair = pos(x - 0.34, 0, -1.63);
      shop.host = pos(x + 0.39, 0, -1.52);
      obstacle(x, -1.61, 1.62, 0.7);
    } else if (kind === "nails") {
      shop.chair = pos(x - 0.46, 0, -1.54);
      shop.host = pos(x + 0.5, 0, -1.54);
      obstacle(x, -1.61, 1.9, 0.72);
      shop.tableTop = pos(x, 0.71, -1.54);
      place("case", x, 0.68, -1.54, 0.59, 0.06, 0.84, wood);
      place("bar", x, 0.642, -1.54, 0.55, 0.022, 0.8, tint, -2);
      for (const side of [-1, 1])
        for (const edge of [-1, 1])
          place(
            "rod",
            x + side * 0.23,
            0.38,
            -1.54 + edge * 0.33,
            0.05,
            0.55,
            0.05,
            metal,
          );
      item(x - 0.12, 0.71, -1.23, 0.56, 1);
      item(x + 0.09, 0.71, -1.22, 0.51, 2);
    } else obstacle(x, -1.58, 1.76, 0.57);
    if (layout === "studio") {
      ring(mirrorX, 1.43, -2.72, 1.14, tint, -2);
      place(
        "drum",
        mirrorX,
        1.43,
        -2.74,
        1.07,
        0.04,
        1.07,
        0x80919e,
        -1,
        Math.PI / 2,
      );
      shop.mirror = pos(mirrorX, 1.43, -2.714);
      if (kind === "barber")
        ornament(
          pos,
          shop.normal,
          "stripe",
          x + hand * 1.86,
          1.65,
          0.23,
          0.22,
          1.2,
          0xff5861,
        );
    }
    if (!shop.chair) desk(merch, -0.42, width * 0.76);

    if (kind === "repair") shelf(opposite, -2.48, 1.28, 2, 2);
  } else if (kind === "books") {
    // Both readers use the clear centre of the back wall, even in corner units.
    shop.demo.point = pos(x, 0.96, -2.76);
    const aisle = w * 0.32;
    shop.host = pos(x + hand * aisle, 0, -1.67);
    for (const side of [-1, 1]) {
      const u = x + side * aisle;
      shelf(u, -2.55, corner ? 1.05 : 2.08, corner ? 2 : 4, 3);
      const length = side === hand ? 0.68 : 1.79;
      const top = plinth(u, -0.31 - length / 2, 0.68, 0.63, length, wood);
      for (let j = 0; j < (side === hand ? 1 : 3); j++)
        item(u, top, -0.64 - j * 0.56, 0.82, j);
    }
  } else if (shop.variant !== undefined && !shop.demo?.gardens) {
    shop.host = pos(x, 0, -1.74);
    const span = w * 0.33;
    for (const side of [-1, 1]) {
      const u = x + side * span;
      if (instrument && side === -hand) {
        stageInstrument(u, -0.71);
        shelf(u, -2.49, corner ? 1.03 : 1.64, corner ? 2 : 3, 2);
      } else if (shop.variant === 5 || side === hand) {
        shelf(u, -2.49, corner ? 1.03 : 1.64, corner ? 2 : 3, 3);
        const top = plinth(u, -0.77, 0.78, 0.71, 0.87, metal);
        item(u, top, -0.77, 0.93, 1);
      } else {
        for (let i = 0; i < 3; i++) {
          const z = -0.49 - i * 0.83;
          const top = plinth(u, z, 0.66, 0.46 + i * 0.29, 0.62);
          item(u, top, z, 0.84, i);
        }
      }
      place("bar", u, 2.48, -1.44, 0.045, 0.045, 2.03, tint, -2);
      light(u, 2.46, -1.44, tint, 2.25, 0.47);
    }
  } else if (layout === "stage") {
    place("case", x, 0.137, -1.93, w * 0.77, 0.09, 1.54, wood);
    shop.host = pos(x, 0, -1.69);
    for (const sign of [-1, 1]) {
      const u = x + sign * w * 0.34;
      place("bar", u, 1.42, -2.38, 0.09, 2.39, 0.08, tint, -2);
      const top = plinth(u, -1.69, 0.63, 0.86, 0.63);
      if (kind !== "dance") item(u, top, -1.69, 0.92, sign > 0 ? 1 : 0);
    }
    if (instrument)
      stageInstrument(
        kind === "dance" ? x - hand * (w / 2 - 0.64) : opposite,
        -0.6,
      );
    if (kind !== "dance") desk(x + hand * w * 0.24, -0.62, width * 0.74);
  } else if (layout === "gallery" || layout === "garden") {
    for (const sign of [-1, 1])
      for (let k = 0; k < (corner ? 2 : 3); k++) {
        const u = x + sign * (w * 0.36 - 0.17 * k),
          z = -0.42 - k * (corner ? 1.49 : 0.94);
        const high = 0.51 + 0.26 * ((k + id + (sign > 0 ? 1 : 0)) % 3);
        const top = plinth(
          u,
          z,
          0.72,
          high,
          0.61,
          layout === "garden" ? wood : metal,
        );
        if (shop.demo?.gardens) shop.demo.gardens.push(pos(u, top, z));
        else item(u, high + 0.144, z, 1, k + 1);
      }
    shop.host = pos(x, 0, -1.91);
  } else if (layout === "workshop") {
    if (instrument) stageInstrument(opposite, -0.65);
    desk(merch, -0.48, width);
    item(merch + hand * 0.26, 1.06, -0.59, 0.8, 1);
    const end = x + hand * (w * 0.5 - 0.52);
    plinth(end, -1.68, 0.52, 0.82, 1.37, metal);
    item(end, 0.964, -1.97, 0.7, 1);
    if (kind !== "bike")
      shelf(opposite, -2.42, corner ? 1.18 : 2, corner ? 1 : 3, 2);
    place("panel", merch, 1.33, -2.76, width, 0.93, 0.06, metal);
    for (let k = -2; k <= 2; k++)
      place(
        "rod",
        merch + k * width * 0.17,
        1.35,
        -2.69,
        0.027,
        0.71,
        0.031,
        dark,
      );
  } else if (kind === "junk" && !shop.display) {
    stageInstrument(opposite, -0.75);
    desk(merch, -0.6, width);
    const displayItem = (index, u, y, z, size, angle = 0) =>
      stock.push({
        index,
        point: pos(u, y + size / 2, z),
        normal: shop.normal,
        size,
        angle,
      });
    displayItem(
      21,
      merch + hand * width * 0.27,
      1.058,
      -0.6,
      0.395,
      -hand * 0.3,
    );
    displayItem(25, merch - hand * width * 0.27, 1.058, -0.6, 0.285);
    const span = w * 0.84;
    shop.demo.pottery = [];
    const rows = corner
      ? [
          [24, 5, 20, 27],
          [14, "jade", "cobalt", 23],
        ]
      : [
          [24, 5, "jade", 20, 27, 14],
          [13, "cobalt", 23, 22, "ivory"],
        ];
    rows.forEach((row, j) => {
      const y = 0.61 + 0.67 * j;
      place("case", x, y, -2.485, span, 0.078, 0.48, wood);
      place("bar", x, y - 0.016, -2.24, span, 0.01, 0.013, 0xca9852);
      row.forEach((index, k) => {
        const u = x + ((k + 0.5) / row.length - 0.5) * span;
        if (typeof index === "string")
          shop.demo.pottery.push({
            style: index,
            point: pos(u, y + 0.039, -2.48),
          });
        else
          displayItem(
            index,
            u,
            y + 0.039,
            -2.48,
            {
              24: 0.395,
              5: 0.31,
              20: 0.29,
              27: 0.34,
              14: 0.32,

              23: 0.375,
              13: 0.24,
              22: 0.29,
            }[index],
            k % 2 ? 0.43 : -0.25,
          );
      });
    });
    obstacle(x, -2.485, span, 0.48);
    for (const side of [-1, 1]) {
      const u = x + side * (span / 2 - 0.032);
      place("case", u, 0.89, -2.49, 0.065, 1.61, 0.45, wood);
    }
    const stand = plinth(opposite, -1.76, 0.65, 0.69, 0.59, wood);
    shop.demo.pottery.push({
      style: "blossom",
      point: pos(opposite, stand, -1.76),
    });
  } else if (layout === "aisles") {
    shop.host = pos(x, 0, -1.95);
    for (const sign of [-1, 1]) {
      const u = x + sign * w * 0.32;
      if (instrument && sign === -hand) {
        stageInstrument(u, -0.67);
        const top = plinth(u, -1.75, 0.68, 0.66, 0.66);
        item(u, top, -1.75, 0.83, 1);
        continue;
      }
      plinth(u, -1.41, 0.62, 0.56, 2.11);
      for (let j = 0; j < 3; j++) item(u, 0.71, -0.67 - j * 0.73, 0.83, j);
    }
    shelf(x, -2.49, w * 0.81, corner ? 4 : 6, 2);
  } else {
    desk(merch, -0.6, width);
    item(merch, 1.06, -0.59, 0.8, 0);
    shelf(x - hand * 0.43, -2.46, w * 0.65, corner ? 3 : 5, id % 2 ? 2 : 3);
    if (instrument) stageInstrument(opposite, -0.75);
    else {
      plinth(opposite, -0.99, 0.74, 0.64, 0.71);
      item(opposite, 0.784, -0.99, 0.91, 1);
    }
  }
  if (kind === "bike") {
    const display = x - hand * 1.15;
    stock.push({
      index: 0,
      point: pos(display, 0.62, -1.52),
      size: 1.02,
      normal: shop.normal,
      angle: Math.PI / 2,
    });
    obstacle(display, -1.52, 1.54, 0.37);
  }
  if (shop.dish >= 0 && id % 3 !== 0) {
    for (const k of [-1, 1]) {
      const u = x + k * w * 0.346;
      place("rod", u, 2.55, 0.32, 0.02, 0.25, 0.02);
      paperLantern(place, u, 2.17, 0.32, 0.38, 0.57, tint);
      light(u, 2.17, 0.32, tint, 2.9, 0.64, 0.69);
    }
    for (let k = -2; k <= 2; k++)
      place("curtain", x + k * 0.55, 0, 0, 0.54, 1, 0.48, wall);
  }
  if (corner) {
    const m = corner * 2.84;
    place("case", m, 0.95, 0.47, 0.89, 1.72, 0.64, wall);
    place(
      "panel",
      m,
      0.95,
      0.8,
      0.86,
      1.68,
      0.025,
      0xffffff,
      220 + ((Math.floor(id / 3) + Math.floor(id / 12)) % 4),
    );
    light(m, 1.28, 0.89, 0x91e7ff, 2.7, 0.8, 1.4);
    obstacle(m, 0.47, 0.9, 0.68);
    machines.push({
      id,
      center: pos(m, 0.41, 0.85),
      stop: pos(m, 0, 1.99),
      button: pos(m, 0.86, 0.85),
    });
  }
}
