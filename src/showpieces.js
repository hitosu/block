import { memoryTerminal } from "./memoryTerminal.js";
import { repairDesk } from "./repairDesk.js";
import wrapping from "./assets/wrapping.png";
import { controls, operate, instrumentFace } from "./instruments.js";
import instruments from "./assets/guitars.png";
import * as flowers from "./assets/flowers.png";
import * as moss from "./assets/moss.png";
import express from "./assets/cinema-express.png";
import tides from "./assets/cinema-tides.png";
import garden from "./assets/cinema-garden.png";
import circuit from "./assets/cinema-circuit.png";
import signal from "./assets/cinema-signal.png";
import * as T from "three";
import { canvas } from "./art.js";
import { loadSprites } from "./cast.js";
import art from "./assets/showroom.png";
import { soundEvent } from "./sound.js";

const tiles = {
  watch: 0,
  junk: 2,
  keys: 5,
  camera: 6,
  dance: 7,
  books: 8,
  bike: 9,
  radio: 10,
  pharmacy: 12,
  optics: 13,
  salvage: 1,
  chips: 11,
  repair: 11,
};
export function showcase(s, x, w, hand, pos, place) {
  if (s.key === "volt") return;
  if (s.kind === "flower" && s.exhibit === undefined) {
    s.demo = { gardens: [], stems: [], tile: 3, count: 0, at: -Infinity };
    return;
  }
  const info = controls(s);
  if (!info || s.exhibit !== undefined) return;
  const tile = tiles[s.kind],
    label = info[0];
  if (s.kind === "chips") {
    s.demo = { tile, buttons: info, count: 0, at: -Infinity, memory: 0 };
    return;
  }
  if (s.kind === "repair") {
    s.demo = { tile, buttons: info, count: 0, at: -Infinity, bits: 2 };
    return;
  }
  const size = w < 5 ? 0.73 : 1.06;
  const side = s.station ? 1 : -hand;
  const u = x + side * (w * 0.5 - size * 0.5 - 0.24);
  const z = s.station ? -1.77 : -1.24;
  const y = s.format === "market" ? 1.79 : 1.87;
  place("case", u, y, z, size + 0.068, size + 0.068, 0.075, 0x271a22);
  for (const edge of [-1, 1])
    place(
      "rod",
      u + edge * size * 0.37,
      (y + 3) / 2,
      z,
      0.017,
      3 - y,
      0.017,
      0x9e703f,
    );
  s.demo = {
    tile: s.variant === 2 ? 15 : tile,
    label,
    buttons: info,
    tools: [],
    point: pos(u, y, z + 0.044),
    size,
    at: -Infinity,
    count: 0,
  };
}
export function tryDemo(s, index) {
  const d = s.demo;
  if (d.gardens) {
    if (performance.now() - d.at < 250) return;
    const visitor = index == null;
    index ??= Math.floor(Math.random() * d.gardens.length);
    if (d.gift || d.stems.length === 3) return;
    if (visitor && d.stems.length) return;
    d.from = d.selected ?? 0;
    d.selected = index;
    d.at = performance.now();
    d.count++;
    if (s.variant !== 6 && !visitor) {
      d.stems.push(index);
    }
    soundEvent(d.gardens[index], "demo", d);
    return;
  }
  if (d.drones) {
    const drone =
      index == null ? d.drones.find((a) => !a.flying) : d.drones[index];
    if (!drone || drone.flying) return;
    drone.flying = true;
    drone.elapsed = 0;
    d.count++;
    soundEvent(drone.point, "demo", d);
    return;
  }
  if (performance.now() - d.at < (d.guitars ? 850 : 205)) return;
  if (
    d.buttons &&
    !operate(
      s,
      index ?? Math.floor(Math.random() * d.buttons.length),
      index != null,
    )
  )
    return;
  d.at = performance.now();
  d.count++;
  if (d.guitars) {
    d.selected = index ?? Math.floor(Math.random() * d.guitars.length);
    d.beat = [170, 150, 135, 180][d.selected];
    soundEvent(d.guitars[d.selected].point, "guitar", d);
    return;
  }
  soundEvent(
    d.point,
    "demo",
    s.kind === "keys" && s.variant !== 3 ? { ...d, count: d.pick } : d,
  );
}
// One nine-shot reel per set. Cut times are seconds from the start of a loop.
const reels = [
  [express, [1.1, 2, 2.45, 3.3, 3.8, 4.45, 5.05, 6.25, 7.95]],
  [tides, [1.55, 2.5, 3.3, 4.45, 5.1, 5.95, 6.55, 7.85, 9.6]],
  [garden, [1.3, 2.4, 3.55, 4.2, 4.75, 5.45, 6.5, 7.35, 9.15]],
  [circuit, [0.95, 1.65, 2.5, 3, 3.4, 3.75, 4.2, 4.95, 6.45]],
  [signal, [1.5, 2.65, 4.1, 4.65, 5.6, 6.95, 7.6, 8.35, 10.2]],
];
function previewMonitors(scene, shop) {
  const geometry = new T.PlaneGeometry(0.68, 0.51);
  const monitors = shop.monitors.map((point, index) => {
    const film = (shop.slot + index) % reels.length;
    const [url, cuts] = reels[film];
    const reel = loadSprites(url);
    reel.anisotropy = 4;
    const screen = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        uniforms: {
          film: { value: reel },
          frame: { value: 0 },
          exposure: { value: 1 },
        },
        vertexShader: `varying vec2 v; void main(){
        v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
        fragmentShader: `
        varying vec2 v;
        uniform sampler2D film;
        uniform float frame,exposure;
        void main(){
          vec2 p=v*2.-1.;
          float edge=length(max(abs(p)-vec2(.83,.78),0.)*vec2(1.3,1.));
          if(edge>.22)discard;
          vec2 uv=.5+p*(.432+.022*dot(p,p));
          vec2 cell=vec2(mod(frame,3.),2.-floor(frame/3.));
          vec3 color=texture2D(film,(uv+cell)/3.).rgb;
          float scan=1.-.095*(1.+cos(v.y*540.))*(1.-smoothstep(.002,.007,fwidth(v.y)));
          float glass=.09*pow(max(0.,p.y-.2*p.x),4.);
          color=(color*1.14+.018)*scan*(1.-.145*dot(p,p))+glass;
          gl_FragColor=vec4(mix(color*exposure,vec3(.045,.043,.066),smoothstep(.16,.21,edge)),1.);
        }`,
      }),
    );
    screen.name = "Cinema preview";
    screen.position.copy(point);
    screen.rotation.y = Math.atan2(shop.normal.x, shop.normal.z);
    scene.add(screen);
    const { frame, exposure } = screen.material.uniforms;
    return { point, film, cuts, frame, exposure };
  });
  shop.playTrailer = (index) => {
    const { point, film } = monitors[index];
    shop.trailer = { point, film, index, frame: 0 };
  };
  return (_, time) => {
    const track = shop.trailer;
    if (!track) return;
    track.start ??= time;
    const at = time - track.start;
    for (const [index, { cuts, frame, exposure }] of monitors.entries()) {
      const duration = cuts.at(-1);
      if (index !== track.index || at >= duration) {
        frame.value = 0;
        exposure.value = 1;
        if (index === track.index) shop.trailer = null;
        continue;
      }
      track.frame = frame.value = cuts.findIndex((end) => end > at);
      exposure.value =
        0.22 + 0.78 * Math.min(1, at / 0.18, (duration - at) / 0.32);
    }
  };
}
function gardenDisplay(scene, { demo, normal, variant }) {
  const sheet = variant === 6 ? moss : flowers;
  const map = loadSprites(sheet.default);
  // Anchor each plant at the bottom of its bowl.
  const frames = sheet.cells.map(([l, t, r, b]) => {
    const w = (r - l) * sheet.aspect,
      h = b - t,
      span = Math.max(w, h);
    const geo = new T.PlaneGeometry(w / span, h / span);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, l + uv.getX(i) * (r - l), 1 - b + uv.getY(i) * h);
    const bloom = geo.clone(),
      v = bloom.attributes.uv;
    for (let j = 0; j < v.count; j++)
      if (v.getY(j) < 1 - t - 0.001) v.setY(j, 1 - t - h * 0.67);
    return { geo, bloom, height: h / span };
  });
  const make = (size) => {
    const mesh = new T.Mesh(
      frames[0].geo,
      new T.MeshBasicMaterial({ map, alphaTest: 0.46 }),
    );
    mesh.scale.setScalar(size);
    mesh.material.color.setScalar(0.77);
    scene.add(mesh);
    return mesh;
  };
  const pots = frames.map(({ geo }) => {
    const mesh = make(0.64);
    mesh.geometry = geo;
    return mesh;
  });
  const swarm = variant === 6;
  const extras = Array.from({ length: swarm ? 24 : 3 }, () => {
    if (!swarm) return make(0.1);
    const fly = new T.Mesh(
      new T.SphereGeometry(0.013, 6, 4),
      new T.MeshBasicMaterial({ color: 0xdfff69 }),
    );
    scene.add(fly);
    return fly;
  });
  // Fold the paper in front of the cut stems along its printed neckline.
  const paper = new T.MeshBasicMaterial({
    map: loadSprites(wrapping),
    alphaTest: 0.51,
    color: 0xe5d6cc,
  });
  const tie = new T.Mesh(new T.PlaneGeometry(0.196, 0.196), paper);
  const fold = tie.clone();
  const edge = [
    [0, 0.23],
    [0.31, 0.36],
    [0.49, 0.43],
    [0.65, 0.35],
    [1, 0.2],
  ];
  const geo = new T.PlaneGeometry(0.196, 0.196, 4);
  for (let i = 0; i < 10; i++) {
    const [x, y] = edge[i % 5],
      v = i < 5 ? 1 - y : 0;
    geo.attributes.uv.setXY(i, x, v);
    geo.attributes.position.setXY(i, (x - 0.5) * 0.196, (v - 0.5) * 0.196);
  }
  fold.geometry = geo;
  scene.add(tie, fold);

  const destination = new T.Vector3();
  return (camera, time) => {
    const now = performance.now(),
      age = (now - demo.at) / 1000;
    if (demo.stems.length < 3 && age >= 14) demo.stems.length = 0;
    if (demo.gift && (now - demo.gift.at >= 1850 || !demo.gift.actor.visible))
      demo.gift = null;
    const gift = demo.gift,
      stems = gift?.stems ?? demo.stems;
    const t = gift ? (now - gift.at) / 1000 : 0;
    const progress = T.MathUtils.smoothstep(t, 0, 0.55);
    const size = gift ? 1 - T.MathUtils.smoothstep(t, 1.45, 1.85) : 1;
    if (gift) {
      destination
        .copy(gift.actor.position)
        .sub(camera.position)
        .applyQuaternion(camera.quaternion.clone().invert());
      destination.z += 0.19;
      destination.y += 0.04;
    }
    function carry(mesh, x, y, z, angle) {
      mesh.position
        .set(
          x + progress * (destination.x - 0.15),
          y +
            progress * (destination.y + 0.15) +
            0.15 * Math.sin(progress * Math.PI),
          z + progress * (destination.z + 0.44),
        )
        .applyQuaternion(camera.quaternion)
        .add(camera.position);
      mesh.quaternion.copy(camera.quaternion);
      mesh.rotateZ(angle);
    }
    tie.visible = fold.visible = !!stems.length && size > 0;
    if (tie.visible) {
      for (const layer of [tie, fold]) {
        carry(
          layer,
          0.154,
          -0.164 - 0.02 * (1 - size),
          layer === tie ? -0.448 : -0.414,
          0.23,
        );
        layer.scale.setScalar(size * (layer === tie ? 1 : 0.924));
      }
    }
    extras.forEach((m, j) => {
      if (swarm) {
        const a = demo.gardens[demo.from ?? 0],
          b = demo.gardens[demo.selected ?? 0];
        const t = Math.min(1, Math.max(0, (age - j * 0.039) / 1.54));
        const f = j * 2.4 + time * (0.68 + (j % 4) * 0.18);
        m.position.lerpVectors(a, b, t * t * (3 - 2 * t));
        m.position.y +=
          0.48 + 0.19 * Math.cos(f * 1.3) + Math.sin(t * Math.PI) * 0.93;
        m.position.x += 0.25 * Math.cos(f);
        m.position.z += 0.28 * Math.sin(f);
        m.scale.setScalar(0.68 + 0.47 * Math.sin(f * 3));
        return;
      }
      const index = stems[j];
      m.visible = index != null && size > 0;
      if (!m.visible) return;
      const angle =
        (j === 2 || stems.length === 1 ? 0 : j === 1 ? -0.46 : 0.46) + 0.23;
      m.geometry = frames[index].bloom;
      carry(
        m,
        0.15 - 0.09 * Math.sin(angle) * size,
        -0.165 + 0.081 * Math.cos(angle) * size - (j === 2 ? 0.017 : 0),
        -0.443 + j * 0.01,
        angle,
      );
      m.scale.set(0.13 * size, 0.102 * size, 1);
    });
    pots.forEach((mesh, i) => {
      const base = demo.gardens[i];
      mesh.visible = !!base;
      if (!base) return;
      mesh.position.copy(base);
      mesh.position.y += 0.32 * frames[i].height;
      mesh.rotation.y = Math.atan2(
        camera.position.x - base.x,
        camera.position.z - base.z,
      );
      mesh.material.color.setScalar(
        0.77 + (demo.selected === i ? Math.max(0, 1 - age) * 0.6 : 0),
      );
    });
  };
}
export function showroom(scene, shops) {
  const sheet = loadSprites(art);
  const screens = shops
    .filter((s) => s.demo && !s.demo.drones)
    .map((s) => {
      if (s.kind === "chips") return memoryTerminal(scene, s);
      if (s.kind === "repair") return repairDesk(scene, s);
      if (s.demo.gardens) return gardenDisplay(scene, s);
      if (s.demo.guitars) {
        const map = loadSprites(instruments);
        const meshes = s.demo.guitars.map(({ point, size }, i) => {
          // Keep the flared tips of the V inside its own atlas cell.
          const edges = [0, 384, 747, 1166, 1536];
          const width = edges[i + 1] - edges[i];
          const geo = new T.PlaneGeometry((size * width) / 1024, size);
          const uv = geo.attributes.uv;
          for (let j = 0; j < uv.count; j++)
            uv.setX(j, (edges[i] + uv.getX(j) * width) / 1536);
          const mesh = new T.Mesh(
            geo,
            new T.MeshBasicMaterial({ map, alphaTest: 0.52 }),
          );
          mesh.position.copy(point);
          mesh.rotation.y = Math.atan2(s.normal.x, s.normal.z);
          scene.add(mesh);
          return mesh;
        });
        return () => {
          const t = (performance.now() - s.demo.at) / 1000;
          meshes.forEach((m, i) => {
            const playing = s.demo.selected === i && t < 1.4;
            m.material.color.setScalar(playing ? 0.98 : 0.68);
            m.rotation.z = playing
              ? 0.04 * Math.sin(t * 29) * (1 - t / 1.4)
              : 0;
          });
        };
      }
      const d = s.demo,
        c = canvas(312),
        map = new T.CanvasTexture(c.canvas);
      const m = new T.Mesh(
        new T.PlaneGeometry(d.size, d.size),
        new T.MeshBasicMaterial({ map, color: 0xdcdce3 }),
      );
      m.position.copy(d.point);
      m.rotation.y = Math.atan2(s.normal.x, s.normal.z);
      scene.add(m);
      let last;
      return (camera) => {
        if (!sheet.image || camera.position.distanceToSquared(d.point) > 350)
          return;
        const age = (performance.now() - d.at) / 1000,
          t = Math.min(1, age / 1.8);
        const alive =
          d.capture ||
          d.connected != null ||
          ((s.kind === "pharmacy" || s.variant === 3) && age < 6);
        const frame = [
          d.count,
          d.revision,
          alive ? Math.floor(performance.now() / 66) : Math.floor(t * 24),
        ].join("-");
        if (last === frame) return;
        last = frame;
        const i = d.tile,
          n = d.count,
          img = sheet.image;
        const tile =
          i === 3 && n % 2
            ? 14
            : i === 8 || i === 15
              ? [8, 15, 2, 4][((i === 15 ? 1 : 0) + n) % 4]
              : i;
        const w = img.width / 4,
          h = img.height / 4;
        function draw() {
          c.drawImage(
            img,
            (tile % 4) * w + 3,
            Math.floor(tile / 4) * h + 3,
            w - 6,
            h - 6,
            0,
            0,
            312,
            312,
          );
        }
        c.save();
        if ([7, 13].includes(i))
          c.filter = "hue-rotate(" + ((n * 74 + t * 360) % 360) + "deg)";
        if (i === 9 && age < 0.7) c.translate(Math.sin(age * 40) * 6, 0);
        draw();
        c.restore();
        if (i === 0 && s.variant !== 0) {
          for (const [length, r] of [
            [108, 1],
            [70, 1 / 12],
          ]) {
            c.save();
            c.translate(156, 156);
            c.rotate((n + Math.max(t - 1, -n) + 2) * Math.PI * 2 * r + 0.45);
            c.fillStyle = "#241521";
            c.fillRect(-6, -length, 12, length + 19);
            c.fillStyle = "#fff6ca";
            c.fillRect(-2, -length, 4, length + 19);
            c.restore();
          }
        } else if (i === 10) {
          c.fillStyle = "#fff799";
          c.fillRect(98 + (d.frequency ?? 2) * 29, 141, 4, 35);
        } else if (i === 2 && age < 1.8) {
          c.shadowBlur = 18;
          c.shadowColor = "#ff0000";
          c.fillStyle = "#ffe63e";
          for (const x of [107, 207]) {
            c.beginPath();
            c.ellipse(x, 168, 17, 6, 0, 0, 7);
            c.fill();
          }
          c.shadowBlur = 0;
        } else if (i === 6 && age < 0.5) {
          c.fillStyle = "rgba(255,250,224," + (1 - 2 * age) + ")";
          c.fillRect(0, 0, 312, 312);
        } else if (i === 5 && age < 1.8) {
          c.fillStyle = "#ffcb77";
          for (let j = 0; j < 16; j++)
            c.fillRect(
              22 + j * 17,
              279,
              11,
              -12 - 47 * Math.abs(Math.sin(22 * t + j)),
            );
        }
        instrumentFace(c, s, age);
        map.needsUpdate = true;
      };
    });
  for (const s of shops)
    if (s.monitors) screens.push(previewMonitors(scene, s));
  return (camera, time) => screens.forEach((draw) => draw(camera, time));
}
