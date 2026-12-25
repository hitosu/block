import { canvas } from "./art.js";
import { loadSprites } from "./cast.js";
import sheet0 from "./assets/manga0.png";
import sheet1 from "./assets/manga1.png";
import sheet2 from "./assets/manga2.png";
import sheet3 from "./assets/manga3.png";
import sheet4 from "./assets/manga4.png";
import sheet5 from "./assets/manga5.png";
import sheet6 from "./assets/manga6.png";
import sheet7 from "./assets/manga7.png";

export function mangaReader(d, { box, face, action, updates }) {
  const covers = [
    sheet0,
    sheet1,
    sheet2,
    sheet3,
    sheet4,
    sheet5,
    sheet6,
    sheet7,
  ].map(loadSprites);
  const page = canvas(960, 720);
  const screen = face(page, 1.28, 0.96, 0, 0.51, 0.043);
  box(0x454b62, 1.34, 1.02, 0.08, 0, 0.51, 0);
  let volume = -1,
    node = 0,
    dirty = true,
    hover = -1;
  const buttons = covers.map((_, i) => {
    const c = canvas(320);
    const m = action(face(c, 1, 1, 0, 0, 0.046), i);
    return { m, c };
  });
  function panel(c, book, id, x, y, size) {
    const image = covers[book].image;
    if (!image) return;
    const w = image.width / 4,
      h = image.height / 4;
    c.drawImage(
      image,
      w * (id % 4) + 4,
      h * Math.floor(id / 4) + 4,
      w - 8,
      h - 8,
      x,
      y,
      size,
      size,
    );
  }
  function key(i, x, y, size, label, book, id) {
    const b = buttons[i];
    b.m.visible = true;
    b.m.position.set((x - 480) / 750, 0.51 + (360 - y) / 750, 0.046);
    b.m.scale.set(size / 750, size / 750, 1);
    Object.assign(b, { book, id });
    d.buttons[i] = label;
  }
  function layout() {
    buttons.forEach((b) => (b.m.visible = false));
    d.buttons = [];
    if (volume < 0) {
      covers.forEach((_, i) =>
        key(
          i,
          135 + 230 * (i % 4),
          240 + 240 * Math.floor(i / 4),
          218,
          "▸",
          i,
          15,
        ),
      );
    } else {
      const end = node >= 7;
      if (!end) {
        key(0, 790, 165, 264, "▸", volume, node * 2 + 1);
        key(1, 790, 441, 264, "▸", volume, node * 2 + 2);
      }
      key(end ? 0 : 2, 720, 635, 100, "↶", -1, 0);
      key(end ? 1 : 3, 860, 635, 100, "▦", -1, 1);
    }
    dirty = true;
    if (d.switches) d.switches.hover = -1;
  }
  layout();
  d.use = (i, player) => {
    if (!player || !buttons[i]?.m.visible) return false;
    const b = buttons[i];
    if (b.book >= 0) {
      if (volume < 0) {
        volume = b.book;
        node = 0;
      } else node = b.id;
    } else if (b.id === 1 || !node) volume = -1;
    else node = Math.floor((node - 1) / 2);
    layout();
    return true;
  };
  updates.push(() => {
    if (covers.some((t) => !t.image)) return;
    if (dirty) {
      page.fillStyle = "#111325";
      page.fillRect(0, 0, 960, 720);
      page.fillStyle = "#f37663";
      for (let i = 0; i < 2; i++) page.fillRect(26, i ? 696 : 18, 908, 5);
      if (volume >= 0) panel(page, volume, node, 18, 55, 610);
      screen.material.map.needsUpdate = true;
    }
    if (!dirty && hover === d.switches.hover) return;
    hover = d.switches.hover;
    buttons.forEach(({ m, c, book, id }, i) => {
      if (!m.visible) return;
      c.fillStyle = i === hover ? "#66ffe6" : "#453953";
      c.fillRect(0, 0, 320, 320);
      if (book >= 0) {
        panel(c, book, id, 12, 12, 296);
        if (i !== hover) {
          c.fillStyle = "#10092018";
          c.fillRect(12, 12, 296, 296);
        }
      } else {
        c.fillStyle = i === hover ? "#111325" : "#ffe8ce";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.font = "bold 230px sans-serif";
        c.fillText(d.buttons[i], 160, 158);
      }
      m.material.map.needsUpdate = true;
    });
    dirty = false;
  });
}
