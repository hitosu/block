import more from "./assets/sleeves.png";
import { cue } from "./records.js";
import * as T from "three";
import { turntable } from "./turntable.js";
import { loadSprites } from "./cast.js";
import art from "./assets/vinyl.png";
export function vinylDisplays(scene, shops) {
  const r = shops.find((s) => s.vinyl)?.vinyl;
  if (!r) return () => {};
  const extra = loadSprites(more),
    atlas = loadSprites(art),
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
  const covers = r.sleeves.map(({ point, size }) =>
    plane(point, size, size, atlas),
  );
  function hang() {
    covers.forEach((mesh, i) => {
      const id = r.sleeves[i].design,
        k = id % 8,
        cols = id < 8 ? 3 : 4,
        rows = id < 8 ? 3 : 2;
      mesh.material.map = id < 8 ? atlas : extra;
      const uv = mesh.geometry.attributes.uv;
      for (let j = 0; j < 4; j++)
        uv.setXY(
          j,
          ((k % cols) + 0.015 + (j % 2) * 0.97) / cols,
          1 - (Math.floor(k / cols) + 0.015 + (j >> 1) * 0.97) / rows,
        );
      uv.needsUpdate = true;
    });
  }
  hang();
  r.speakers.forEach((p) => plane(p, 0.332, 0.332, atlas, 8));
  const spin = turntable(scene, r, yaw, atlas, extra);
  return (camera, time) => {
    if (r.refresh(camera, time)) hang();
    const now = performance.now();
    if (r.queue?.length && now >= r.until) cue(r, r.queue.shift());
    if (camera.position.distanceToSquared(r.point) > 400) return;
    const playing = now < r.until;
    spin(now, playing);
    covers.forEach((m, i) =>
      m.material.color.setScalar(
        playing ? (r.sleeves[i].design === r.track ? 1.32 : 0.54) : 0.94,
      ),
    );
  };
}
