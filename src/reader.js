import { paperbacks } from "./paperbacks.js";
import { canvas } from "./art.js";

// The faces used by the raycaster are the actual printed choice rows.
export function reader(d, { box, face, action, updates }) {
  const paper = "#ffedd3",
    gold = "#ffc68a",
    mint = "#72f4da",
    ink = "#101727";
  const page = canvas(960, 720);
  const screen = face(page, 1.28, 0.96, 0, 0.51, 0.043);
  box(0x454b62, 1.34, 1.02, 0.08, 0, 0.51, 0);
  const keys = paperbacks.map((_, i) => {
    const c = canvas(864, 82);
    const m = action(face(c, 1.152, 82 / 750, 0, 0, 0.045), i);
    return { c, m };
  });
  let book, passage, hover;
  const finished = new Set();
  function label(c, str, x, y, font, color) {
    c.fillStyle = color;
    c.font = font;
    c.textBaseline = "middle";
    c.fillText(str, x, y);
  }
  function row(i, on) {
    const { c, m } = keys[i];
    const name = d.buttons[i];
    if (!name) return;
    c.fillStyle = on ? mint : "#202d42";
    c.fillRect(0, 0, 864, 82);
    label(
      c,
      on ? "▶" : book ? "◆" : String(i + 1).padStart(2, "0"),
      23,
      42,
      "bold 32px monospace",
      on ? ink : gold,
    );
    label(c, name, 96, 42, "600 36px sans-serif", on ? ink : paper);
    if (!book && finished.has(i))
      label(c, "READ", 745, 42, "bold 26px monospace", on ? ink : mint);
    m.material.map.needsUpdate = true;
  }
  function open(next, index = 0) {
    book = next;
    passage = book?.pages[index];
    if (passage?.length === 1) finished.add(paperbacks.indexOf(book));
    page.fillStyle = ink;
    page.fillRect(0, 0, 960, 720);
    page.fillStyle = gold;
    page.fillRect(0, 0, 12, 720);
    label(
      page,
      "紙風   /   NIGHT EDITIONS",
      48,
      41,
      "bold 26px monospace",
      mint,
    );
    label(
      page,
      !book
        ? finished.size + " / 6 READ"
        : passage.length === 1
          ? "THE END"
          : "FICTION",
      729,
      41,
      "bold 25px monospace",
      gold,
    );
    label(
      page,
      book?.title ?? "Choose a story",
      48,
      104,
      "bold 53px Georgia, serif",
      paper,
    );
    if (book) {
      const font = "39px Georgia, serif";
      let line = "",
        y = 181;
      page.font = font;
      for (const word of passage[0].split(" ")) {
        if (page.measureText(line + word).width > 858) {
          label(page, line, 48, y, font, paper);
          line = "";
          y += 48;
        }
        line += word + " ";
      }
      label(page, line, 48, y, font, paper);
    }
    d.buttons = !book
      ? paperbacks.map((b) => b.title)
      : passage.length === 1
        ? ["Read again", "Bookshelf"]
        : [passage[1], passage[3], "Bookshelf"];
    keys.forEach(({ m }, i) => {
      m.visible = i < d.buttons.length;
      m.position.y =
        0.51 + (360 - (646 - 92 * (d.buttons.length - 1 - i))) / 750;
      row(i, false);
    });
    screen.material.map.needsUpdate = true;
    hover = -1;
    if(d.switches)d.switches.hover=-1;
  }
  open();
  d.use = (i, player) => {
    if (!player || !d.buttons[i]) return false;
    if (!book) open(paperbacks[i]);
    else if (i === d.buttons.length - 1) open();
    else open(book, passage.length === 1 ? 0 : passage[2 + i * 2]);
    return true;
  };
  updates.push(() => {
    const pick = d.switches.hover;
    if (pick === hover) return;
    if (hover >= 0) row(hover, false);
    if (pick >= 0) row(pick, true);
    hover = pick;
  });
}
