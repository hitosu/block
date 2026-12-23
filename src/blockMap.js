import { shops } from "./shops.js";
import { seed } from "./routes.js";

export function blockMap(camera) {
  const panel = document.querySelector("#blockMap");
  const toggle = document.querySelector("#mapButton");
  const grid = panel.querySelector(".streets");
  const arrow = panel.querySelector(".location");
  const search = panel.querySelector(".mapSearch");
  const count = panel.querySelector(".matchCount");
  let wide;
  // On a wide screen north points right. Rotate the streets, never the type.
  function project(x, z) {
    return wide ? [-z, x] : [x, z];
  }
  const labels = new Map();
  let query = null;
  function filter(value) {
    query = value;
    panel.classList.toggle("searching", value !== null);
    search.textContent = value || "Find a shop";
    const term = value?.toLowerCase() || "";
    let matches = 0;
    for (const [shop, label] of labels) {
      const match = shop.name.toLowerCase().includes(term);
      label.classList.toggle("dimmed", !match);
      if (match) matches++;
    }
    count.textContent = matches + "/" + labels.size;
    if (value) search.scrollLeft = search.scrollWidth;
  }
  let nearest;
  function layout() {
    wide = getComputedStyle(panel).getPropertyValue("--cols").trim() === "3";
    panel.querySelector("strong").textContent = seed;
    labels.clear();
    nearest = null;
    grid.querySelectorAll(".building").forEach((node) => node.remove());
    const groups = new Map();
    for (const shop of shops) {
      const [x, y] = project(shop.origin.x, shop.origin.z);
      const [nx, ny] = project(shop.normal.x, shop.normal.z);
      const cx = Math.round((x - 16) / 32) * 32 + 16;
      // The longer axis has centres at -32, 0, 32.
      const bx = wide ? Math.round(x / 32) * 32 : cx;
      const by = wide
        ? Math.round((y - 16) / 32) * 32 + 16
        : Math.round(y / 32) * 32;
      const key = bx + "," + by;
      if (!groups.has(key)) {
        const node = document.createElement("div");
        node.className = "building";
        node.style.gridColumn = 1 + (bx + (wide ? 32 : 16)) / 32;
        node.style.gridRow = 1 + (by + (wide ? 16 : 32)) / 32;
        groups.set(key, node);
        grid.append(node);
      }
      const label = document.createElement("span");
      label.textContent = shop.name;
      labels.set(shop, label);
      const horizontal = Math.abs(ny) > 0.5;
      const index = Math.round((horizontal ? x - bx : y - by) / 7.33) + 1;
      label.style.gridColumn = horizontal
        ? 1 + 2 * index + " / span 2"
        : nx < 0
          ? "1 / span 3"
          : "4 / span 3";
      label.style.gridRow = horizontal ? (ny < 0 ? 1 : 5) : 2 + index;
      label.dataset.side = horizontal
        ? ny < 0
          ? "top"
          : "bottom"
        : nx < 0
          ? "left"
          : "right";
      label.style.setProperty("--neon", shop.css);
      groups.get(key).append(label);
    }
    panel.querySelector(".north").textContent = wide ? "N →" : "↑ N";
    filter(query);
    locate();
  }
  function locate() {
    let nearby,
      best = 4.6 ** 2;
    for (const [shop, label] of labels) {
      const distance =
        (camera.position.x - shop.entry.x) ** 2 +
        (camera.position.z - shop.entry.z) ** 2;
      if (distance < best) {
        best = distance;
        nearby = label;
      }
    }
    if (nearby !== nearest) {
      nearest?.classList.remove("nearby");
      nearest = nearby;
      nearest?.classList.add("nearby");
    }
    const [x, y] = project(camera.position.x, camera.position.z);
    arrow.style.left =
      "clamp(0px," + (50 + (100 * x) / (wide ? 96 : 64)) + "%,100%)";
    arrow.style.top =
      "clamp(0px," + (50 + (100 * y) / (wide ? 64 : 96)) + "%,100%)";
    arrow.style.transform =
      "translate(-50%,-50%) rotate(" +
      ((wide ? Math.PI / 2 : 0) - camera.rotation.y) +
      "rad)";
  }
  function show(open) {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (open) layout();
    else {
      labels.clear();
      nearest = null;
      filter(null);
    }
  }
  new ResizeObserver(() => {
    if (!panel.hidden) layout();
  }).observe(document.body);
  toggle.onclick = () => show(panel.hidden);

  return {
    get open() {
      return !panel.hidden;
    },
    get query() {
      return query;
    },
    filter,
    show,
    locate,
  };
}
