import sharp from "sharp";
import { basename } from "node:path";

// Find the quietest transparent gutter near each nominal grid division.
// Normalize every frame to the baseline and center of its own silhouette.
function bounds(alpha, w, h, cols, rows) {
  function spans(size, count, hist) {
    const edge = [0];
    for (let i = 1; i < count; i++) {
      const mid = (i * size) / count,
        span = (size / count) * 0.24;
      let best = Infinity,
        cut = 0;
      for (let j = Math.ceil(mid - span); j <= mid + span; j++) {
        const score = hist[j] + Math.abs(j - mid) * 0.1;
        if (score < best) {
          best = score;
          cut = j;
        }
      }
      edge.push(cut);
    }
    edge.push(size);
    return edge.slice(1).map((hi, i) => [edge[i], hi]);
  }
  const ys = new Uint16Array(h);
  for (let i = 0; i < alpha.length; i++)
    if (alpha[i] > 145) ys[Math.floor(i / w)]++;
  return spans(h, rows, ys).flatMap(([top, bottom]) => {
    const xs = new Uint16Array(w);
    for (let j = top; j < bottom; j++)
      for (let i = 0; i < w; i++) if (alpha[j * w + i] > 145) xs[i]++;
    return spans(w, cols, xs).map(([l, r]) => {
      while (xs[l] < 5 && l < r - 1) l++;
      while (xs[r - 1] < 5 && r > l + 1) r--;
      let t = bottom,
        b = top;
      for (let j = top; j < bottom; j++) {
        let n = 0;
        for (let i = l; i < r; i++) if (alpha[j * w + i] > 145) n++;
        if (n > 5) {
          t = Math.min(t, j);
          b = j + 1;
        }
      }
      return [l / w, t / h, r / w, b / h];
    });
  });
}
// Diagonal tails and paws overlap neighboring rectangular cells. Separate
// connected silhouettes first, then pack with transparent mip padding.
async function packSilhouettes(input, w, h) {
  const pixels = await input.ensureAlpha().raw().toBuffer();
  const tags = new Int32Array(w * h),
    stack = new Int32Array(w * h);
  const parts = [];
  let tag = 0;
  for (let i = 0; i < w * h; i++) {
    if (tags[i] || pixels[4 * i + 3] < 92) continue;
    let count = 0,
      n = 1,
      l = w,
      r = 0,
      t = h,
      b = 0;
    stack[0] = i;
    tags[i] = ++tag;
    while (n) {
      const k = stack[--n],
        x = k % w,
        y = Math.floor(k / w);
      l = Math.min(l, x);
      r = Math.max(r, x);
      t = Math.min(t, y);
      b = Math.max(b, y);
      count++;
      for (const j of [k - 1, k + 1, k - w, k + w]) {
        if (
          j < 0 ||
          j >= w * h ||
          tags[j] ||
          pixels[j * 4 + 3] < 92 ||
          Math.abs((j % w) - x) > 1
        )
          continue;
        tags[j] = tag;
        stack[n++] = j;
      }
    }
    if (count > 4000) parts.push({ l, r, t, b, tag });
  }
  if (parts.length !== 16)
    throw Error("Expected 16 separate sprites, found " + parts.length);
  const output = Buffer.alloc(w * h * 4);
  for (const { l, r, t, b, tag } of parts) {
    const cx = Math.floor(((l + r) * 2) / w),
      cy = Math.floor(((t + b) * 2) / h);
    const scale = Math.min(1, (w / 4 - 22) / (r - l), (h / 4 - 22) / (b - t));
    for (let y = 0; y <= (b - t) * scale; y++)
      for (let x = 0; x <= (r - l) * scale; x++) {
        const k = (t + Math.round(y / scale)) * w + l + Math.round(x / scale);
        if (tags[k] !== tag) continue;
        const j =
          (Math.round(((cy + 0.5) * h) / 4 - ((b - t) * scale) / 2) + y) * w +
          Math.round(((cx + 0.5) * w) / 4 - ((r - l) * scale) / 2) +
          x;
        output.writeUInt32LE(pixels.readUInt32LE(k * 4), j * 4);
      }
  }
  return sharp(output, { raw: { width: w, height: h, channels: 4 } });
}
// Suppress a light matte only where a translucent rim touches air on
// one side and a dark ink contour on the other. Keep white interiors.
function cleanRim(p, width) {
  const stride = width * 4;
  for (let i = stride * 3; i < p.length - stride * 3; i += 4) {
    if (p[i + 3] < 20 || p[i + 3] > 247) continue;
    const low = Math.min(p[i], p[i + 1], p[i + 2]);
    if (low < 158 || Math.max(p[i], p[i + 1], p[i + 2]) - low > 36) continue;
    for (const d of [4, -4, stride, -stride]) {
      if (p[i - d + 3] > 125) continue;
      const j = i + d * 3;
      if (p[j + 3] < 210 || Math.max(p[j], p[j + 1], p[j + 2]) > 142) continue;
      p[i + 3] = Math.min(p[i + 3], Math.max(0, (193 - low) * 3));
      break;
    }
  }
}
export const textures = {
  name: "sprites",
  setup(build, register) {
    build.onLoad({ filter: /\.png$/ }, async ({ path }) => {
      let image = sharp(path);
      const { width, height } = await image.metadata();
      if (["booth-16.png", "owners-exhibit.png"].includes(basename(path))) {
        const rgba = await image.ensureAlpha().raw().toBuffer();
        const booth = basename(path) === "booth-16.png";
        for (let i = 3; i < rgba.length; i += 4) {
          const alpha = rgba[i];
          let mask = (alpha - 223) * 15;
          if (!booth) {
            // Registration crosses in the gutters of the five-column atlas.
            const col = (((i >> 2) % width) * 5) / width;
            if (Math.abs(col - Math.round(col)) < 0.046) mask = 0;
          }
          if (booth) {
            // This pair has a neutral paper halo even in near-opaque gaps.
            // Preserve warm red panda fur and skin by testing all three channels.
            const white = Math.min(rgba[i - 3], rgba[i - 2], rgba[i - 1]);
            const pandaFace =
              i < width * height * 2 &&
              ((i >> 2) / width) % (height / 4) < height * 0.086;
            const fur = pandaFace ? (alpha - 242) * 50 : 0;
            mask = Math.min(
              (alpha - 232) * 24,
              Math.max(fur, (204 - white) * 12),
            );
          }
          rgba[i] = Math.max(0, Math.min(255, mask));
        }
        if (!booth) {
          // Remove the last isolated paper pixels bordering the cutout.
          // Inspect the original neighbours so the mask cannot spread into hair.
          const source = Buffer.from(rgba);
          const row = 4 * width;
          for (let i = 3 * row; i < source.length - 3 * row; i += 4) {
            if (
              source[i + 3] === 0 ||
              Math.min(source[i], source[i + 1], source[i + 2]) < 172
            )
              continue;
            const lo = Math.min(source[i], source[i + 1], source[i + 2]);
            const paper =
              lo > 196 &&
              Math.max(source[i], source[i + 1], source[i + 2]) - lo < 18;
            let edge = 255;
            for (let j = 1; j <= (paper ? 3 : 1); j++) {
              edge = Math.min(
                edge,
                source[i + 3 - 4 * j],
                source[i + 3 + 4 * j],
                source[i + 3 - row * j],
                source[i + 3 + row * j],
              );
            }
            rgba[i + 3] = Math.min(source[i + 3], edge);
          }
        }
        image = sharp(rgba, { raw: { width, height, channels: 4 } });
      }
      if (basename(path) === "stock-books.png") {
        // The atlas has translucent paper in the gutters.
        const rgba = await image.ensureAlpha().raw().toBuffer();
        for (let i = 3; i < rgba.length; i += 4)
          rgba[i] = Math.max(0, Math.min(255, (rgba[i] - 187) * 5));
        image = sharp(rgba, { raw: { width, height, channels: 4 } });
      }
      if (basename(path) === "stock-equipment.png") {
        const rgba = await image.ensureAlpha().raw().toBuffer();
        for (let i = 0; i < rgba.length; i += 4) {
          const low = Math.min(...rgba.subarray(i, i + 3)),
            high = Math.max(...rgba.subarray(i, i + 3));
          if (high - low < 14 && low > 178)
            rgba[i + 3] = Math.max(0, (210 - low) * 8);
        }
        image = sharp(rgba, { raw: { width, height, channels: 4 } });
      }
      const motion = /[\\/]motion[\\/]/.test(path);
      // Foundry was painted on a light matte. Key it before detecting gutters.
      if (motion && basename(path) === "32.png") {
        const rgba = await image.ensureAlpha().raw().toBuffer();
        const marked = new Uint8Array(width * height),
          queue = new Int32Array(width * height);
        let head = 0,
          tail = 0;
        // Seed neutral matte islands as well as the outside. Arms, hoses
        // and fingers enclose pockets disconnected from the sheet border.
        for (let k = 0; k < marked.length; k++) {
          const i = k * 4;
          const low = Math.min(rgba[i], rgba[i + 1], rgba[i + 2]);
          const high = Math.max(rgba[i], rgba[i + 1], rgba[i + 2]);
          const rowY = ((Math.floor(k / width) * 4) / height) % 1;
          if (
            k === 0 ||
            (low >= 207 && high - low <= 14 && rowY > 0.2 && rowY < 0.8)
          ) {
            marked[k] = 1;
            queue[tail++] = k;
          }
        }
        while (head < tail) {
          const k = queue[head++],
            i = k * 4;
          const white = Math.min(rgba[i], rgba[i + 1], rgba[i + 2]);
          if (white < 159) continue;
          for (const j of [k - width, k + width, k + 1, k - 1])
            if (j >= 0 && j < marked.length && !marked[j]) {
              marked[j] = 1;
              queue[tail++] = j;
            }
          rgba[i + 3] = Math.min(rgba[i + 3], Math.max(0, (185 - white) * 10));
        }
        image = sharp(rgba, { raw: { width, height, channels: 4 } });
      }
      const cat = basename(path) === "cats.png",
        stock =
          basename(path) === "resting.png" ||
          basename(path).startsWith("stock-");
      const containers = basename(path) === "containers.png";
      if (cat || basename(path) === "drinks.png")
        image = await packSilhouettes(image, width, height);
      const dining = basename(path).startsWith("dining-");
      let frames = [];
      const garden = ["moss.png", "flowers.png"].includes(basename(path));
      if (garden) {
        const alpha = await image
          .clone()
          .extractChannel("alpha")
          .raw()
          .toBuffer();
        frames = bounds(alpha, width, height, 3, 2);
      }
      const work =
        /^(barber|bear|mechanic|ink|cook|tailor(?:-front|-back)?)\.png$/.test(
          basename(path),
        );
      const wardrobe = basename(path) === "wardrobe.png";
      const closeup = basename(path).startsWith("closeup-");
      const booth = basename(path).startsWith("booth-"),
        meals = basename(path) === "meals.png";
      const laundry = basename(path) === "laundry-staff.png";
      const workers = basename(path) === "workers.png";
      const salon = workers || basename(path).startsWith("salon-");
      const clients = basename(path).startsWith("clients-");
      const portrait =
        /^(dj|galaxy|pirate|icecream|melon|optics|chips|wash|cleaner|gardener|bonsai|postal)\.png$/.test(
          basename(path),
        );
      const chef = portrait || basename(path).startsWith("chef-");
      const social = basename(path).startsWith("social-");
      const owner = basename(path).startsWith("owners-");
      const takeaway = basename(path) === "takeout.png";
      const merchandise = basename(path) === "wares.png";
      if (
        containers ||
        takeaway ||
        basename(path) === "drinks.png" ||
        merchandise ||
        meals ||
        laundry ||
        salon ||
        clients ||
        wardrobe ||
        closeup ||
        booth ||
        work ||
        chef ||
        social ||
        owner ||
        motion ||
        dining ||
        cat ||
        stock ||
        basename(path) === "seated.png"
      ) {
        const pixels = await image.ensureAlpha().raw().toBuffer();
        cleanRim(pixels, width);
        // In all four grill poses the near-white matte behind the smoke is
        // almost opaque. Restrict the key to the grill, away from the towel.
        if (basename(path) === "cook.png") {
          for (let y = 0; y < height; y++) {
            const v = ((2 * y) / height) % 1;
            if (v < 0.21 || v > 0.5) continue;
            for (let x = 0; x < width; x++) {
              const u = ((2 * x) / width) % 1;
              if (u < 0.36 || u > 0.72) continue;
              const i = (y * width + x) * 4;
              const lo = Math.min(pixels[i], pixels[i + 1], pixels[i + 2]);
              const saturation =
                Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) - lo;
              const smoke = Math.min(
                1,
                (lo - 165) / 48,
                (55 - saturation) / 30,
              );
              if (smoke > 0) pixels[i + 3] *= 1 - 0.6 * smoke;
            }
          }
        }
        image = sharp(pixels, { raw: { width, height, channels: 4 } });
        const alpha = await image
          .clone()
          .extractChannel("alpha")
          .raw()
          .toBuffer();
        if (alpha.filter((a) => a < 64).length < width * height * 0.08)
          throw Error("Missing transparent gutters: " + path);
        if (
          owner &&
          alpha.filter((a) => a > 32 && a < 235).length > width * height * 0.18
        )
          throw Error("Unexpected translucent background in " + path);
        frames = bounds(
          alpha,
          width,
          height,
          basename(path) === "closeup-10.png"
            ? 3
            : takeaway
              ? 12
              : work
                ? 2
                : chef
                  ? 3
                  : motion || owner || stock
                    ? 5
                    : 4,
          merchandise ? 9 : meals ? 6 : closeup
            ? 1
            : salon
              ? workers || basename(path).endsWith("guests.png")
                ? 6
                : 3
              : clients
                ? 5
                : takeaway
                  ? 13
                  : wardrobe ||
                      laundry ||
                      work ||
                      chef ||
                      basename(path) === "booth-21.png"
                    ? 2
                    : dining || social
                      ? 3
                      : 4,
        );
        // Twelve columns, four servings per dish. The final row only holds mochi.
        if (takeaway) frames.length = 37 * 4;
        if (frames.some(([l, t, r, b]) => r - l < (takeaway ? 0.015 : 0.04) || b - t < (takeaway ? 0.015 : merchandise || meals ? 0.024 : 0.05)))
          console.warn("Check grid", path);
      }
      if (basename(path) === "aquarist.png") {
        // Sheet rows are staggered. Keep the feet clear of the lower bells.
        frames = [
          [180, 2, 494, 595],
          [689, 0, 1054, 595],
          [179, 604, 432, 1222],
          [701, 604, 1014, 1224],
        ].map(([l, t, r, b]) => [l / width, t / height, r / width, b / height]);
      }
      if (basename(path) === "rocker.png") {
        // Match the same standing centre and shoe line across the two front poses.
        frames = [
          [89, 0, 541, 604],
          [680, 0, 1160, 604],
          [201, 606, 485, 1245],
          [720, 606, 1076, 1245],
        ].map(([l, t, r, b]) => [l / width, t / height, r / width, b / height]);
      }
      const signs =
        /^(condos|signs-|blades-|scuffle|rocker|aquarist|guitars|cinema|washers|doors|surfaces|clouds)/.test(
          basename(path),
        );
      // Keep the shortest portrait on each sheet legible at conversation distance.
      const portraitScale = closeup
        ? Math.max(
            1,
            850 / Math.min(...frames.map(([, t, , b]) => (b - t) * height)),
          )
        : 1;
      // Cap the sheet, not the source. Leave enough pixels per view for close inspection.
      const name = basename(path);
      const small = /^manga[0-7]\.png$/.test(name)
        ? 768
        : {
            "wrapping.png": 384,
            "rat.png": 320,
            "rat-views.png": 448,
          }[name];
      const compactWidth =
        (takeaway ? 1920 : small) ??
        {
          "scraps.png": 384,
          "containers.png": 960,
          "drinks.png": 960,
          "stock-clocks.png": 1000,
          "stock-style.png": 1000,
          "stock-food.png": 1000,
          "stock-tech.png": 1000,
          "stock-books.png": 1000,
          "stock-equipment.png": 1100,
          "washers.png": 1152,
          "flowers.png": 1248,
          "moss.png": 1152,
          "scuffle.png": 1024,
        }[name] ??
        (name.startsWith("cinema-") ? 1152 : undefined);
      const data = await image
        .resize({
          width:
            compactWidth ??
            (garden ||
            closeup ||
            motion ||
            booth ||
            basename(path) === "rain-stride.png"
              ? Math.ceil(width * portraitScale)
              : portrait || salon || clients || laundry || work || containers
                ? 1536
                : signs
                  ? 2048
                  : owner ||
                      chef ||
                      takeaway ||
                      meals ||
                      stock ||
                      cat ||
                      /^(wares|drinks|sleepers|wardrobe)\.png$/.test(
                        basename(path),
                      )
                    ? 1280
                    : 896),
          withoutEnlargement: !closeup,
        })
        .webp({
          quality: small
            ? 76
            : compactWidth
              ? 89
              : garden ||
                  signs ||
                  portrait ||
                  containers ||
                  closeup ||
                  motion ||
                  booth
                ? 95
                : owner || chef || stock || takeaway
                  ? 92
                  : 89,
          effort: 2,
        })
        .toBuffer();
      const source = register
        ? register(path, data)
        : JSON.stringify("data:image/webp;base64," + data.toString("base64"));
      return {
        loader: "js",
        contents:
          "export default " +
          source +
          ";export const cells=" +
          JSON.stringify(frames) +
          ";export const aspect=" +
          width / height,
      };
    });
  },
};
