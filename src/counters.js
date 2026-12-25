import { finishDrink, updateVision } from "./drinksVision.js";
import { parcels } from "./parcels.js";
import washers from "./assets/washers.png";
import * as T from "three";
import * as food from "./assets/takeout.png";
import * as plates from "./assets/meals.png";
import * as goods from "./assets/wares.png";
import { loadSprites } from "./cast.js";
import { shops } from "./shops.js";
import { vessel } from "./props.js";

// Four drawings in both orientations. Interleave mirrored servings so even
// a short display gets a mix, and keep the chosen side throughout pickup.
const servingsPerDish = 4;
const mirrored = [false, true, false, true, true, false, true, false];

export function counter(shop, x, w, hand, place, pos, plinth, obstacle, ring) {
  const { format, ware, dish, tint } = shop;
  const bar = format === "bar",
    laundry = [4, 5].includes(ware),
    market = format === "market";
  const serve = bar || format === "counter";
  const style = (shop.slot + shop.id) % 4;
  const depth = serve ? 1.61 : [1.61, 1.67, 1.57, 1.64][style];
  const span = w * (bar ? 0.83 : market ? 0.71 : 0.63);
  const metal = 0x687280,
    wood = bar ? 0x532630 : market ? metal : 0x834334;
  const top = plinth(x, -depth, span, 0.88, 0.47, wood);
  // Keep the middle open for the customer, with side returns only on wide bays.
  if (!serve && w > 5) {
    const wings = market
      ? [-1, 1]
      : style === 0
        ? []
        : style === 1
          ? [-hand]
          : style === 2
            ? [hand]
            : [-1, 1];
    for (const sign of wings) {
      if ((shop.kind === "limb" || shop.demo?.buttons) && sign === -hand)
        continue;
      const u = x + sign * (span * 0.5 + 0.24),
        length = market ? 0.91 : 0.62;
      plinth(
        u,
        -depth + length * 0.5 - 0.2,
        0.43,
        length + 0.02,
        length + 0.45,
        wood,
      );
      if (market)
        place(
          "bar",
          u,
          1.08,
          -depth + length * 0.5 - 0.2,
          0.32,
          0.035,
          length,
          tint,
          -2,
        );
    }
  }
  place("bar", x, 0.86, -depth + 0.24, span * 0.94, 0.035, 0.024, tint, -2);
  shop.stoolCenter = x;
  shop.stoolOffset = bar ? 0.82 : span * 0.38;
  const side = hand * span * 0.23;
  shop.host = pos(x + side, 0, -depth - 0.45);
  shop.idleSpan = span * 0.27;
  shop.rack = pos(x - side * 0.36, 0, -2.025);
  shop.front = pos(x, 1.023, -depth + 0.06);
  shop.back = pos(x - side, 1.34, -2.57);
  if (market && !laundry) {
    shop.back = pos(x - hand * span * 0.245, 1.34, -2.655);
    shop.shelfScale = Math.min(0.84, (span * 0.16) / 0.49);
  }
  shop.perch = pos(x + hand * span * 0.15, top, -depth - 0.035);
  if (!laundry)
    place(
      "case",
      bar ? x : x - hand * span * 0.16,
      1.3,
      -2.655,
      bar ? span : span * 0.68,
      0.08,
      0.29,
      wood,
    );
  if (!bar && !laundry && style !== 0) {
    const u = x + hand * (span * 0.33);
    const rows = market ? 3 : style;
    for (let i = 0; i < rows; i++) {
      const y = 0.52 + i * 0.59;
      place("case", u, y, -2.62, span * 0.26, 0.05, 0.32, metal);
      const row = ware === 2 || ware === 3 ? 8 : 12;
      vessel(
        pos,
        shop.normal,
        u,
        y + 0.025,
        -2.6,
        0.29,
        row + ((i + shop.id) % 4),
      );
    }
  }
  if (serve)
    for (const sign of [-1, 1]) {
      const u = x + sign * shop.stoolOffset;
      place("stool", u, 0.11, -0.56, 1, 1, 1, metal);
      obstacle(u, -0.56, 0.4, 0.4);
    }
  shop.goods = [];
  function put(u, y, z, index, scale = 1) {
    shop.goods.push({ point: pos(u, y, z), index, scale });
  }
  const index = dish >= 0 ? 16 + dish : ware;
  if (bar) {
    for (let row = 0; row < 2; row++) {
      if (row) place("case", x, 1.825, -2.57, span, 0.06, 0.38, wood);
      for (let k = -5; k <= 5; k++)
        vessel(
          pos,
          shop.normal,
          x + k * span * 0.084,
          row ? 1.855 : 1.34,
          -2.58,
          0.29 + 0.035 * Math.cos(k * 3 + shop.id + row),
          (5 + k + row * 3 + shop.id) % 8,
        );
    }
    place("bar", x, 1.87, -2.39, span, 0.036, 0.045, tint, -2);
  } else if (laundry) {
    shop.washers = pos(x, 0.83, -2.79);
  } else {
    for (let k = -1; k <= 1; k++)
      put(
        x + hand * span * [-0.415, -0.075, 0.095][k + 1],
        1.34,
        shop.shelfScale ? -2.655 : -2.61,
        index,
        shop.shelfScale ?? 0.84,
      );
    if (ware === 6) {
      for (const width of [0.16, 0.65])
        place(
          "bar",
          x + hand * w * 0.33,
          2.03,
          0.23,
          width,
          0.81 - width,
          0.07,
          0x2dff87,
          -2,
        );
    }
    if (dish >= 0 && dish % 3 === 1) {
      place("case", x, 2.43, -1.8, span, 0.22, 0.56, metal);
      place("bar", x, 2.31, -1.58, span, 0.05, 0.05, 0xffcb80, -2);
    }
  }
  if (laundry) {
    shop.laundry = true;
    shop.dropPoint = shop.front;
    shop.front = null;
    return;
  }
  shop.product = index;
  const offsets = span >= 4 ? [-0.32, 0, 0.32] : [-0.195, 0.195];
  shop.perch = pos(
    x + (offsets.length === 3 ? hand * span * 0.16 : 0),
    top,
    -depth,
  );
  shop.places = offsets.map((offset) =>
    pos(x + span * offset, top, -depth + 0.06),
  );
}
export function purchase(s, buyer, slot = s.slots?.find((v) => !v.empty)) {
  if (!slot || slot.empty || !s.slots.includes(slot)) return false;
  slot.empty = true;
  if (buyer) {
    slot.flight = { buyer, t: 0 };
    if (buyer.userData.resident === 5)
      buyer.userData.deliveryVariant = slot.variant;
  }
  s.pending.push(slot);
  s.refill ||= 0.001;
  s.sales = (s.sales || 0) + 1;
  return true;
}
// Serving profiles follow the dish, so changing the garnish never changes
// the angle of its plate. Upright items use their full illustrated height.
const lowPlates = new Set([1, 8, 11, 13, 16, 24, 25, 26, 35]);
const bowls = new Set([2, 5, 9, 10, 12, 15, 20, 22, 23, 28, 29, 30, 32, 36]);

export function counters(
  scene,
  plane,
  shared,
  vertexShader,
  fragmentShader,
  foodVertex,
  shadowMaterial,
) {
  const maps = [goods, food, plates].map((sheet) => ({
    map: loadSprites(sheet.default),
    cells: sheet.cells,
  }));
  const ticks = [];
  const laundryArt = loadSprites(washers);
  const face = new T.PlaneGeometry(1.08, 1.44);
  for (const shop of shops.filter((s) => s.washers)) {
    for (const side of [-1, 0, 1]) {
      const dial = {
        clock: { value: 0 },
        effect: { value: -Infinity },
        foam: { value: 0 },
        frozen: false,
      };
      (shop.dials ??= []).push(dial);
      ticks.push((cam, dt) => {
        if (!dial.frozen) dial.clock.value += dt;
        dial.foam.value = Math.max(
          0,
          1 - (performance.now() - dial.effect.value) / 6600,
        );
      });
      const panel = new T.Mesh(
        face,
        new T.ShaderMaterial({
          uniforms: {
            art: { value: laundryArt },
            time: dial.clock,
            foam: dial.foam,
            style: { value: shop.ware === 4 ? 0 : 1 },
            phase: { value: side + 1 + 3 * (shop.ware - 4) },
          },
          vertexShader: `varying vec2 v;
        void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
          fragmentShader: `
        uniform sampler2D art;
        uniform float time,phase,style,foam;
        varying vec2 v;
        vec3 face(vec2 uv){return texture2D(art,vec2((uv.x+style)*.5,uv.y)).rgb;}
        void main(){
          // Pixel coordinates of the two portholes in a 680x453 reference.
          vec2 size=vec2(340.,453.);
          vec2 center=vec2(mix(175.,157.,style),220.);
          vec2 p=v*size-center;
          float r=length(p);
          vec3 col=face(v);
          // Ease into a short stop before tumbling in the opposite direction.
          float cycle=time*(.113+.019*mod(phase*5.,4.))+phase*.377;
          float stroke=clamp((fract(cycle)-.06)/.88,0.,1.);
          float angle=(1.-cos(6.283185*stroke))*(3.7+.33*phase);
          float c=cos(angle),s=sin(angle);
          vec2 rotated=mat2(c,s,-s,c)*p;
          vec3 fabric=face((center+rotated)/size);
          // Keep the hinge, reflected neon and chrome fixed on the glass.
          float mask=(1.-smoothstep(69.,79.,r))*(1.-smoothstep(64.,69.,p.x));
          float reflection=smoothstep(42.,71.,r)*smoothstep(0.,58.,p.y);
          col=mix(col,fabric,mask*(1.-reflection));
          if(foam>0.&&r<75.){
            for(int i=0;i<17;i++){
              float j=float(i);
              vec2 centre=vec2(49.*sin(7.*j+time*.87),mod(24.*time+j*37.,143.)-74.);
              float d=length(p-centre)/(5.+9.*fract(j*.36));
              col+=mask*foam*vec3(.53,.84,.93)*(.18*(1.-smoothstep(.8,1.,d))+.67*(1.-smoothstep(.04,.18,abs(d-.91))));
            }
          }
          gl_FragColor=vec4(col*vec3(.80,.776,.83),1.);
        }`,
        }),
      );
      panel.name = "Laundry wall";
      panel.position.copy(shop.washers);
      panel.rotation.y = Math.atan2(shop.normal.x, shop.normal.z);
      panel.translateX(1.08 * side);
      dial.point = panel.position.clone();
      scene.add(panel);
    }
  }
  for (const s of shops.filter((s) => s.front || s.dropPoint)) {
    function item(point, index, scale = 1) {
      const { map, cells } = maps[index >= 64 ? 2 : Number(index >= 16)];
      const cafe = index >= 64;
      const meal = index >= 16;
      const flat = index === 7 || index === 8 || index === 2;
      const lift = cafe
        ? index === 68
          ? 0.78
          : 0.9
        : flat
          ? 0.85
          : lowPlates.has(index - 16)
            ? 0.58
            : bowls.has(index - 16)
              ? 0.8
              : 1;
      const first =
        (cafe ? index - 64 : meal ? index - 16 : index) * servingsPerDish;
      const rect = new T.Vector4();
      const mesh = new T.Mesh(
        plane,
        new T.ShaderMaterial({
          vertexShader: meal || flat ? foodVertex : vertexShader,
          fragmentShader,
          uniforms: { ...shared, sheet: { value: map }, rect: { value: rect } },
        }),
      );
      mesh.name = s.name + " stock";
      scene.add(mesh);
      const shadow = meal || flat ? new T.Mesh(plane, shadowMaterial) : null;
      if (shadow) scene.add(shadow);
      return (cam, show, variant = 0, flight = null) => {
        mesh.visible =
          show &&
          !!map.image &&
          point.distanceToSquared(cam.position) < 19 ** 2;
        if (shadow) shadow.visible = mesh.visible && !flight;
        if (!mesh.visible) return false;
        const view = Math.atan2(
          cam.position.x - point.x,
          cam.position.z - point.z,
        );
        const [l, t, r, b] = cells[first + (variant % servingsPerDish)];
        const ratio =
          ((r - l) * map.image.width) / ((b - t) * map.image.height);
        // Keep the whole rotated footprint inside the shelf, even from the side.
        const h = Math.min(0.32, (cafe ? 0.35 : 0.49) / ratio) * scale;
        const flip = mirrored[variant];
        rect.set(flip ? r : l, 1 - b, (flip ? -1 : 1) * (r - l), b - t);
        mesh.scale.set(
          h * ratio * (s.kind === "melon" && meal ? 0.83 : 1),
          h,
          1,
        );
        mesh.position.copy(point);
        if (meal || flat) {
          const support = point.y;
          const progress = flight
            ? T.MathUtils.smoothstep(flight.t, 0, 0.32)
            : 0;
          const depth = Math.min(
            h * Math.sqrt(1 - lift * lift) * 1.18,
            scale === 1 ? 0.35 : 0.25,
          );
          const height = h * T.MathUtils.lerp(lift, 1, progress);
          const run = depth * (1 - progress);
          mesh.scale.y = Math.hypot(height, run);
          mesh.rotation.set(-Math.atan2(run, height), view, 0, "YXZ");
          mesh.position.y += height / 2;
          if (shadow.visible) {
            shadow.position.copy(point).y = support + 0.003;
            shadow.rotation.set(-Math.PI / 2, view, 0, "YXZ");
            shadow.scale.set(
              mesh.scale.x * 1.17,
              Math.max(depth, mesh.scale.x * 0.48),
              1,
            );
          }
        } else {
          mesh.position.y += h / 2 - 0.009;
          mesh.rotation.y = view;
        }
        return true;
      };
    }
    if (s.dropPoint) {
      const point = s.dropPoint.clone();
      const hands = s.host.clone().addScaledVector(s.normal, 0.28).setY(1.22);
      const post =
        s.parcels && parcels(scene, s, shared, vertexShader, fragmentShader);
      const dirty = !post && item(point, 4),
        clean = !post && item(point, 5);

      let lastJob,
        batch = 0;
      ticks.push((cam) => {
        const job = s.exchange;
        if (job && job !== lastJob) batch = (batch + 1) % mirrored.length;
        lastJob = job;
        if (job) {
          const from = job.collect ? hands : job.customer.position;
          const to = job.collect ? job.customer.position : hands;
          const t = job.elapsed;
          if (t < 0.55) point.lerpVectors(from, s.dropPoint, t / 0.55);
          else
            point.lerpVectors(
              s.dropPoint,
              to,
              Math.max(0, Math.min(1, (t - 1.25) / 0.55)),
            );
          if (t < 0.55 || t > 1.25)
            point.y +=
              0.18 *
              Math.max(
                0,
                Math.sin((Math.PI * (t < 0.55 ? t : t - 1.25)) / 0.55),
              );
        }
        if (post) return post(cam, point, !!job && job.elapsed < 1.8);
        dirty(cam, !!job && !job.collect && job.elapsed < 1.8, batch);
        clean(cam, !!job && job.collect && job.elapsed < 1.8, batch);
      });
      continue;
    }
    let showParcel;
    s.sendParcel = (from, to) => {
      const parcelPoint = (s.parcelPoint ??= from.position.clone());
      showParcel ??= item(parcelPoint, s.product);
      let elapsed = 0;
      return (camera, dt) => {
        elapsed += dt;
        const t = Math.min(1, elapsed / 0.5);
        parcelPoint.lerpVectors(from.position, to.position, t * t);
        parcelPoint.y += 0.14 + 0.32 * Math.sin(Math.PI * t);
        showParcel(camera, t < 1, from.userData.deliveryVariant);
      };
    };
    s.pending = [];
    const servings = s.product >= 0;
    const first = servings
      ? (s.slot + (s.dish >= 0 ? s.dish : s.product)) % mirrored.length
      : 0;
    s.slots = (s.places || [s.front]).map((origin, i) => {
      const point = origin.clone();
      const reach = origin.clone().addScaledVector(s.normal, -0.48).setY(0);
      return {
        origin,
        point,
        reach,
        variant: servings ? (first + i) % mirrored.length : 0,
        show: item(point, s.product),
        empty: false,
      };
    });
    let next = (first + s.slots.length) % mirrored.length;
    const back = item(s.back, s.product, s.shelfScale ?? 0.94);
    const display = s.goods.map(({ point, index, scale }) =>
      item(point, index, scale),
    );
    const end = new T.Vector3();
    function transfer({ origin, flight }, point, cam, dt, arc = 0.32) {
      flight.t += dt;
      const u = Math.min(1, flight.t / 0.5);
      if (flight.buyer.isCamera)
        end
          .set(0, -0.075, -0.36)
          .applyQuaternion(cam.quaternion)
          .add(cam.position);
      else end.copy(flight.buyer.position).y += 0.14;
      point.lerpVectors(origin, end, u * u);
      point.y += Math.sin(Math.PI * u) * arc;
      return u >= 1;
    }
    if (s.kind === "cafe") {
      const point = new T.Vector3();
      const show = item(point, s.product, 0.62);
      ticks.push((cam, dt) => {
        const meal = s.playerMeal;
        if (meal?.state === "ready") point.copy(meal.origin);
        if (meal?.flight && transfer(meal, point, cam, dt, 0.09)) {
          meal.flight = null;
          meal.state = "eaten";
        }
        show(
          cam,
          meal?.state === "ready" || meal?.state === "eating",
          meal?.variant,
          meal?.flight,
        );
      });
    }
    ticks.push((cam, dt) => {
      if (s.refill) {
        s.refill += dt;
        if (s.refill >= 3.5) {
          const slot = s.pending.shift();
          if (servings) {
            slot.variant = next;
            // Reserve a different serving for the next refill, even in a queue.
            do next = (next + 1) % mirrored.length;
            while (s.slots.some((other) => other.variant === next));
          }
          slot.empty = false;
          s.refill = s.pending.length ? 0.001 : 0;
          s.restocked = (s.restocked || 0) + 1;
        }
      }
      for (const slot of s.slots) {
        const { point, origin, flight } = slot;
        if (flight && transfer(slot, point, cam, dt)) {
          finishDrink(cam, s, flight.buyer);
          slot.flight = null;
          point.copy(origin);
        }
        slot.ready =
          slot.show(
            cam,
            !!slot.flight || !slot.empty,
            slot.variant,
            slot.flight,
          ) && !slot.empty;
      }
      back(cam, !s.refill || s.refill < 1.54, s.kind === "cafe" ? next : first);
      display.forEach((show, i) =>
        show(cam, true, (first + i + 1) % mirrored.length),
      );
    });
  }
  return (cam, dt) => {
    updateVision(cam, dt);
    ticks.forEach((run) => run(cam, dt));
  };
}
