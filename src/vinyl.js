import { cue } from "./records.js";
import * as T from "three";
import { canvas } from "./art.js";
import { loadSprites } from "./cast.js";
import art from "./assets/vinyl.png";
export function vinylDisplays(scene, shops) {
  const r = shops.find((s) => s.vinyl)?.vinyl;
  if (!r) return () => {};
  const atlas = loadSprites(art),
    yaw = Math.atan2(r.normal.x, r.normal.z);
  function plane(point, width, height, map, index) {
    const geo = new T.PlaneGeometry(width, height);
    if (index !== undefined) {
      const uv = geo.attributes.uv;
      for (let i = 0; i < 4; i++)
        uv.setXY(
          i,
          ((index % 3) + 0.015 + uv.getX(i) * 0.97) / 3,
          (2 - Math.floor(index / 3) + 0.015 + uv.getY(i) * 0.97) / 3,
        );
    }
    const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ map }));
    mesh.position.copy(point);
    mesh.rotation.y = yaw;
    scene.add(mesh);
    return mesh;
  }
  const covers = r.sleeves.map(({ point, size }, i) =>
    plane(point, size, size, atlas, i),
  );
  r.speakers.forEach((p) => plane(p, 0.332, 0.332, atlas, 8));
  const c = canvas(512, 256),
    map = new T.CanvasTexture(c.canvas);
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  plane(r.point, 1.03, 0.515, map).rotation.set(-Math.PI / 2, yaw, 0, "YXZ");
  function circle(x, y, d, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, d, 0, Math.PI * 2);
    c.fill();
  }
  let last = -Infinity;
  return (camera) => {
    const now = performance.now();
    if (r.queue?.length && now >= r.until) cue(r, r.queue.shift());
    if (now - last < 55 || camera.position.distanceToSquared(r.point) > 400)
      return;
    last = now;
    const playing = now < r.until,
      t = playing ? (now - r.started) * 0.001 : 0;
    covers.forEach((m, i) =>
      m.material.color.setScalar(
        playing ? (i === r.track ? 1.32 : 0.54) : 0.94,
      ),
    );
    c.fillStyle = "#1b1b28";
    c.fillRect(0, 0, 512, 256);
    circle(172, 128, 122, "#bbb2ac");
    circle(172, 128, 116, "#0c0b16");
    for (let d = 43; d < 114; d += 4) {
      c.strokeStyle = "#292939";
      c.beginPath();
      c.arc(172, 128, d, 0, 7);
      c.stroke();
    }
    c.save();
    c.translate(172, 128);
    c.rotate(t * 3.49);
    circle(
      0,
      0,
      40,
      [
        "#ff644c",
        "#bc96ee",
        "#ffb851",
        "#798fff",
        "#f44839",
        "#f95ea2",
        "#ffffbb",
        "#fc98a6",
      ][Math.max(0, r.track)],
    );
    circle(0, 0, 6, "white");
    c.fillStyle = "#271d35";
    c.fillRect(-21, 14, 42, 6);
    c.restore();
    circle(346, 49, 29, "#080913");
    circle(346, 49, 20, "#949295");
    c.save();
    c.translate(346, 49);
    c.rotate(playing ? Math.min(1, t * 2) * (0.7 + t * 0.013) : 0.12);
    c.fillStyle = "#c7ced8";
    c.fillRect(-5, 0, 10, 177);
    c.fillStyle = "#ef805d";
    c.fillRect(-12, 148, 24, 34);
    c.restore();
    for (let i = 0; i < 7; i++)
      for (
        let j = 0;
        j < (playing ? 6 + 4 * Math.sin(i * 4 + t * 11) : 1);
        j++
      ) {
        c.fillStyle = j > 7 ? "#ff755a" : "#48efcf";
        c.fillRect(402 + i * 13, 174 - j * 14, 10, 10);
      }
    for (let i = 0; i < 3; i++) circle(417 + 31 * i, 218, 12, "#d6d3c9");
    if (r.queue)
      r.queue.forEach((track, j) =>
        circle(
          395 + j * 23,
          25,
          8,
          [
            "#ff644c",
            "#bc96ee",
            "#ffb851",
            "#798fff",
            "#f44839",
            "#f95ea2",
            "#ffffbb",
            "#fc98a6",
          ][track],
        ),
      );
    map.needsUpdate = true;
  };
}
