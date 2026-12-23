import instruments from "./assets/guitars.png";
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

const guide = {
  watch: [0, "Wind the clock"],
  drone: [1, "Run flight check"],
  junk: [2, "Wake the fox"],
  flower: [3, "Change arrangement"],
  keys: [5, "Try a synth patch"],
  camera: [6, "Test shutter"],
  dance: [7, "Cue stage lights"],
  books: [8, "Browse covers"],
  bike: [9, "Test bicycle bell"],
  radio: [10, "Tune the radio"],
  limb: [11, "Test the grip"],
  pharmacy: [12, "Check the kit"],
  optics: [13, "Try a lens"],
  salvage: [1, "Check the battery"],
  chips: [11, "Scan memory"],
  repair: [11, "Test circuits"],
};
export function showcase(s, x, w, hand, pos, place) {
  if (s.key === "volt") return;
  const info = guide[s.kind];
  if (!info || s.exhibit !== undefined) return;
  const [tile, label] = info;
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
    point: pos(u, y, z + 0.044),
    size,
    at: -Infinity,
    count: 0,
  };
  if (s.variant === 6) s.demo.gardens = [];
}
export function tryDemo(s, index) {
  const d = s.demo;
  if (performance.now() - d.at < 850) return;
  d.at = performance.now();
  d.count++;
  if (d.guitars) {
    d.selected = index ?? Math.floor(Math.random() * d.guitars.length);
    d.beat = [170, 150, 135, 180][d.selected];
    soundEvent(d.guitars[d.selected].point, "guitar", d);
    return;
  }
  soundEvent(d.point, "demo", d);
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
function mossGarden(scene, { demo, normal }) {
  const map = loadSprites(moss.default);
  // Each cutout is anchored at the bottom of its bowl. The hanging panel
  // previews the first pedestal and cycles the entire collection.
  const frames = moss.cells.map(([l, t, r, b]) => {
    const w = (r - l) * moss.aspect,
      h = b - t,
      span = Math.max(w, h);
    const geo = new T.PlaneGeometry(w / span, h / span);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, l + uv.getX(i) * (r - l), 1 - b + uv.getY(i) * h);
    return { geo, height: h / span };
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
  const panel = make(demo.size * 0.91);
  panel.position.copy(demo.point);
  panel.rotation.y = Math.atan2(normal.x, normal.z);
  return (camera) => {
    const selected = demo.count % frames.length;
    panel.geometry = frames[selected].geo;
    pots.forEach((mesh, i) => {
      const base = demo.gardens[(i + frames.length - selected) % frames.length];
      mesh.visible = !!base;
      if (!base) return;
      const frame = frames[i];
      mesh.position.copy(base);
      mesh.position.y += mesh.scale.y * frame.height * 0.5;
      mesh.rotation.y = Math.atan2(
        camera.position.x - base.x,
        camera.position.z - base.z,
      );
    });
  };
}
export function showroom(scene, shops) {
  const sheet = loadSprites(art);
  const screens = shops
    .filter((s) => s.demo)
    .map((s) => {
      if (s.demo.gardens) return mossGarden(scene, s);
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
        const frame = d.count * 100 + Math.floor(t * 24);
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
        if (i === 0) {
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
          c.fillRect(98 + (n % 5) * 29, 141, 4, 35);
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
        } else if ([1, 11, 12].includes(i) && n) {
          c.fillStyle = "#0a182b";
          c.fillRect(30, 254, 252, 28);
          for (let j = 0; j < t * (8 + (n % 5)); j++) {
            c.fillStyle = j > 8 ? "#f8d263" : "#6bfbe5";
            c.fillRect(35 + j * 20, 259, 16, 18);
          }
          if (t < 1) {
            c.fillStyle = "#78ffef";
            c.fillRect(12, t * 250, 288, 4);
          }
        }
        map.needsUpdate = true;
      };
    });
  for (const s of shops)
    if (s.monitors) screens.push(previewMonitors(scene, s));
  return (camera, time) => screens.forEach((draw) => draw(camera, time));
}
