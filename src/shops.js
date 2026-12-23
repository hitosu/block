import * as volt from "./assets/volt.png";
import * as micSign from "./assets/openmic.png";
import { selectShops } from "./routes.js";
import * as experiences from "./assets/signs-experiences.png";
import { seed } from "./routes.js";
import * as alternatives from "./assets/signs-alternatives.png";
import * as menu0 from "./assets/signs-food0.png";
import * as menu1 from "./assets/signs-food1.png";
import * as menu2 from "./assets/signs-food2.png";
import * as extra from "./assets/signs-extra.png";
import * as vertical0 from "./assets/blades-0.png";
import * as vertical1 from "./assets/blades-1.png";
import * as vertical2 from "./assets/blades-2.png";
import { destinationPlate } from "./doors.js";
import * as T from "three";
import { canvas } from "./art.js";

import * as block0 from "./assets/signs-0.png";
import * as block1 from "./assets/signs-1.png";
import * as block2 from "./assets/signs-2.png";
import * as block3 from "./assets/signs-3.png";
import * as block4 from "./assets/signs-4.png";
import * as block5 from "./assets/signs-5.png";

// Each group of twelve is one block, ordered by street frontage.
// Brand, public name, trade, food atlas index, merchandise atlas index.
const roster = `霞堂|Reclaimed optical implants|optics|-1|0
金魚|Goldfish Noodles|cafe|-1|-1
月輪|Watch Repair|watch|-1|-1
青葉|Fresh fish market|fishmonger|-1|7
緑茶|Matcha latte|food|0|-1
飛燕|Taiyaki|food|1|-1
海風|Shrimp tempura|food|2|-1
香水|Citrus highball bar|bar|3|-1
音箱|Onigiri|food|4|-1
黒鉄|Butcher shop|butcher|-1|8
灯火|Chashu rice|food|5|-1
南星|Star parfait|food|6|-1
零号|Drone Repair|drone|-1|-1
月雨|Moon Rain Coffee|cafe|-1|-1
青刃|Barbershop|barber|-1|-1
古道|Curios & Antiques|junk|-1|-1
双葉|Boba tea black pearls|boba|7|10
電光|Electronics Repair|repair|-1|-1
花鳥|Flower Market|flower|-1|-1
紫苑|Tattoo Studio|ink|-1|-1
星影|Cinema|movie|-1|-1
夜市|Gyoza|dumpling|8|-1
小麦|Salt bread|bread|9|-1
銀河|Synths|keys|-1|-1
水月|Eel rice|food|10|-1
朝霧|Breakfast Club|cafe|-1|-1
天文|Curry rice|food|11|-1
光学|Camera Shop|camera|-1|-1
木工|Katsu sandwich|food|12|-1
潮騒|Scallops|food|13|-1
舞姫|Dance Studio|dance|-1|-1
細工|Candied apples|food|14|-1
白波|Bubble Wash laundromat|washer|-1|4
紙風|Bookshop|books|-1|-1
太鼓|Takoyaki|food|15|-1
黒猫|Midnight Dry Cleaning|cleaner|-1|5
虹糸|Tailor|cloth|-1|-1
赤龍|Dragon Udon|cafe|-1|-1
美空|Cycle Repair|bike|-1|-1
蓄音|Vinyl Shop|record|-1|-1
電池|Rebuilt drone parts|salvage|-1|3
薬草|Green Cross pharmacy|pharmacy|-1|6
星座|Dango|food|16|-1
千色|Rainbow crepe|food|17|-1
林檎|Melon bubble tea|melon|18|11
茶花|Jasmine tea|food|19|-1
手紙|Post Office|post|-1|-1
宝石|Crystal jelly|food|20|-1
骨董|Retro Radio|radio|-1|-1
火鳥|Firebird Grill|cafe|-1|-1
桜爪|Nail Salon|nails|-1|-1
彩夜|Arcade|arcade|-1|-1
緋月|Warm sake bar|bar|21|-1
鉄人|Secondhand cyber arms|limb|-1|1
白狐|Fox soba|food|22|-1
閃光|Fried chicken|food|23|-1
音速|Egg toast|food|24|-1
串焼|Yakitori|skewer|25|-1
深海|Salmon nigiri|sushi|26|-1
甘雪|Ice cream|food|27|-1
風鈴|Cold noodles|food|28|-1
雷門|Thunder Ramen|cafe|-1|-1
銀糸|Pork buns|food|29|-1
青空|Potato croquettes|food|30|-1
竹林|Bamboo rice|food|31|-1
炎神|Chili wontons|food|32|-1
飛行|Corn dogs|food|33|-1
宇宙|Galaxy cocktail bar|bar|34|-1
夏祭|Okonomiyaki|food|35|-1
月見|Mochi sweets|mochi|36|9
水晶|Salvaged neural chips|chips|-1|2
絵巻|Print Gallery|gallery|-1|-1`;
const templates = roster.split("\n").map((s, id) => {
  const [jp, name, kind, meal, stock] = s.split("|");
  const dish = Number(meal),
    ware = Number(stock);
  const hue =
    [184, 338, 41, 270, 156, 12, 215, 320][id % 8] + Math.floor(id / 8) * 1.55;
  const color = new T.Color().setHSL(hue / 360, 0.99, 0.71, T.SRGBColorSpace);
  const bar = kind === "bar";
  const counter = [10, 24, 26, 29, 34, 54, 58, 60, 64, 68].includes(id);
  const format =
    kind === "cafe"
      ? "cafe"
      : bar
        ? "bar"
        : counter
          ? "counter"
          : dish >= 0
            ? "takeout"
            : ware >= 0
              ? "market"
              : "shop";
  return {
    id,
    dish,
    ware,
    format,
    jp,
    name,
    kind,
    tint: color.getHex(),
    css: "#" + color.getHexString(),
    flicker: id % 7 === 0 || id === 50,
  };
});
// Alternative tenants can share a fitted unit, its activity and its owner rig.
// Supply a unique key, template ID, public name, brand and sign texture URL.
export const shopCatalog = templates.map(({ id, jp, name }) => ({
  key: id,
  template: id,
  jp,
  name,
}));
[
  [2, "星時計", "Astral Clockworks", 0xffba72],
  [27, "写真館", "Summit Photo Studio", 0x87cdfe],
  [33, "漫画屋", "After Hours Manga", 0xff6087],
  [23, "電子音", "Pulse Synth Lab", 0x76dfff],
  [19, "虎墨", "Tiger Ink", 0xff7845],
  [39, "海音", "Ocean Vinyl", 0x56c9ec],
  [18, "苔庭", "Moss Garden", 0x8af5ae],
  [71, "版画", "Woodblock Prints", 0xff9855],
].forEach(([template, jp, name, tint], variant) =>
  shopCatalog.push({
    template,
    jp,
    name,
    tint,
    css: "#" + tint.toString(16),
    key: "alt" + variant,
    variant,
  }),
);
shopCatalog.push({
  template: 23,
  key: "volt",
  name: "Volt Strings",
  jp: "電弦",
  sign: volt,
  tint: 0xff488e,
  css: "#ff488e",
});
const club = {
  template: 30,
  key: "mic",
  name: "Open Mic",
  kind: "comedy",
  jp: "漫才",
  sign: micSign,
  tint: 0xff705c,
  css: "#ff705c",
};
const attractions = [
  [2, "星座館", "Midnight Planetarium", 0x99adff, 0],
  [27, "瞬写", "Instant Portraits", 0xff78b4, 1],
  [71, "海月", "Jellyfish Aquarium", 0x52e9ff, 2],
  [15, "占い", "Moon Oracle", 0xe88fff, 4],
  [18, "盆栽", "Bonsai Nursery", 0x8de685, 6],
].map(([template, jp, name, tint, tile], exhibit) => ({
  template,
  jp,
  name,
  tint,
  tile,
  exhibit,
  key: "exhibit" + exhibit,
  css: "#" + tint.toString(16),
}));
shopCatalog.push(...attractions, club);
// Rotate two of the five installations without displacing cafes or the arcade.
export let shops;
export function resetShops() {
  shops = selectShops(
    templates,
    shopCatalog.filter((s) => s.exhibit === undefined && s !== club),
  );
  if (seed !== "classic") {
    const code = parseInt(seed.replace("-", ""), 36) || 0;
    if (code % 3 === 1)
      shops[club.template] = { ...templates[club.template], ...club };
    const first = code % 5,
      second = (first + 1 + (Math.floor(code / 5) % 4)) % 5;
    for (const a of [attractions[first], attractions[second]]) {
      const id = a.template;
      shops[id] = { ...templates[id], ...a };
    }
  }
}
resetShops();
// Each illustration sheet has two storefronts per row. Keep the main sign
// and the perpendicular blade on adjacent tiles for the facade shader.
const sheets = [block0, block1, block2, block3, block4, block5];
const blades = [vertical0, vertical1, vertical2];
const menus = [menu0, menu1, menu2];

// Geometry and atlas use the same source rectangle, before atlas packing.
function artwork(shop, vertical) {
  const { id, sign, tile, variant, ware, dish } = shop;
  if (vertical) return [blades[Math.floor(id / 24)], id % 24, 6, 4];
  if (sign) return [sign, 0, 1, 1, sign === volt ? 0.68 : 1];
  if (tile !== undefined) return [experiences, tile, 2, 4];
  if (variant !== undefined) return [alternatives, variant, 2, 4];
  if (ware >= 0) return [extra, ware, 2, 6];
  if (dish >= 0) return [menus[Math.floor(dish / 12)], dish % 12, 2, 6];
  return [sheets[Math.floor(id / 12)], id % 12, 2, 6];
}
export function signSize(shop, maxWidth, maxHeight, vertical = false) {
  const [sheet, , cols, rows, crop = 1] = artwork(shop, vertical);
  const ratio = (sheet.aspect * rows) / (cols * crop);
  const h = Math.min(maxHeight, maxWidth / ratio);
  return [h * ratio, h];
}
function tileOrigin(tile) {
  return [(tile % 8) * 512, Math.floor(tile / 8) * 128];
}
const signImages = new Map();
export function signAtlas(gates) {
  const ctx = canvas(4096, 3072);
  ctx.fillStyle = "#090e19";
  ctx.fillRect(0, 0, 4096, 3072);
  const map = new T.CanvasTexture(ctx.canvas);
  map.anisotropy = 4;
  const faces = shops.flatMap((shop) => {
    const tiles = [[2 * shop.id, artwork(shop, false)]];
    if (shop.mount === "vertical")
      tiles.push([2 * shop.id + 1, artwork(shop, true)]);
    return tiles;
  });
  const images = new Map();
  map.userData.ready = Promise.all(
    [...new Set(faces.map(([, [sheet]]) => sheet))].map(async (sheet) => {
      if (!signImages.has(sheet)) {
        const image = new Image();
        image.src = sheet.default;
        signImages.set(
          sheet,
          image.decode().then(() => image),
        );
      }
      images.set(sheet, await signImages.get(sheet));
    }),
  ).then(() => {
    for (const [tile, [sheet, cell, cols, rows, crop = 1]] of faces) {
      const image = images.get(sheet),
        sw = image.width / cols,
        sh = image.height / rows;
      const vertical = tile % 2;
      ctx.save();
      ctx.translate(...tileOrigin(tile));
      if (vertical) {
        ctx.translate(512, 0);
        ctx.rotate(Math.PI / 2);
      }
      ctx.drawImage(
        image,
        (cell % cols) * sw,
        (Math.floor(cell / cols) + (1 - crop) / 2) * sh,
        sw,
        sh * crop,
        0,
        0,
        vertical ? 128 : 512,
        vertical ? 512 : 128,
      );
      ctx.restore();
    }
    for (let n = 0; n < gates.length; n++) {
      ctx.save();
      ctx.translate(...tileOrigin(144 + n));
      destinationPlate(ctx, gates[n].code);
      ctx.restore();
    }
    map.needsUpdate = true;
  });
  return map;
}
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
export function brightness(shop, t) {
  if (!shop.flicker || reduced.matches) return 1;
  const x = (t + shop.id * 0.72) % (5.3 + (shop.id % 5));
  return (
    1 -
    0.78 * Math.exp(-((x - 0.38) ** 2) / 0.013) -
    0.48 * Math.exp(-((x - 0.77) ** 2) / 0.007)
  );
}
