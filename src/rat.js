import * as T from "three";
import profile from "./assets/rat.png";
import views from "./assets/rat-views.png";
import { loadSprites } from "./cast.js";
import { roadDistance } from "./streetLife.js";

export function crossings(vents, walls) {
  const p = new T.Vector3(),
    routes = [];
  for (const from of vents)
    for (const to of vents) {
      const length = from.distanceTo(to);
      if (length < 2 || length > 13) continue;
      const steps = Math.ceil(length / 0.09);
      for (let i = 0; i <= steps; i++) {
        p.lerpVectors(from, to, i / steps);
        if (
          roadDistance(p) > 2.88 ||
          walls.some(([l, r, b, t]) => p.x > l && p.x < r && p.z > b && p.z < t)
        )
          break;
        if (i === steps) routes.push({ from, to, length });
      }
    }
  return routes;
}
export function sewerRat(scene, vents, walls) {
  const routes = crossings(vents, walls),
    side = loadSprites(profile),
    angles = loadSprites(views);
  const geometry = new T.PlaneGeometry(1, 1),
    uv = geometry.attributes.uv;
  const rat = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({ map: side, alphaTest: 0.57, color: 0xb7b2c2 }),
  );
  rat.visible = false;
  rat.name = "Gutter rat";
  scene.add(rat);
  let next = 6 + Math.random() * 13,
    run;
  return (camera, time) => {
    if (!run) {
      if (time < next) return;
      const nearby = routes.filter(
        ({ from }) => from.distanceToSquared(camera.position) < 144,
      );
      if (!nearby.length) {
        next = time + 2;
        return;
      }
      const route = nearby[Math.floor(Math.random() * nearby.length)];
      run = {
        ...route,
        start: time,
        duration: route.length / (2.4 + Math.random() * 0.8) + 0.22,
      };
    }
    const { from, to, start, duration } = run;
    const dt = time - start;
    if (dt >= duration) {
      run = null;
      rat.visible = false;
      next = time + 22 + Math.random() * 48;
      return;
    }
    const t = T.MathUtils.clamp((dt - 0.11) / (duration - 0.22), 0, 1);
    rat.position.lerpVectors(from, to, t);
    const yaw = Math.atan2(
      camera.position.x - rat.position.x,
      camera.position.z - rat.position.z,
    );
    const direction = Math.atan2(to.x - from.x, to.z - from.z);
    const sector = (Math.round(((direction - yaw) * 4) / Math.PI) + 8) % 8;
    const view = Math.min(sector, 8 - sector),
      profile = view === 2,
      frame = Math.floor(dt * 18) % 4;
    const cols = profile ? 2 : 4,
      row = profile ? frame >> 1 : view > 2 ? view - 1 : view;
    const foot = profile
      ? [0.71, 0.78, 0.75, 0.75][frame]
      : [
          [0.84, 0.94, 0.89, 0.9],
          [0.75, 0.8, 0.75, 0.71],
          null,
          [0.71, 0.73, 0.71, 0.71],
          [0.76, 0.85, 0.79, 0.8],
        ][view][frame];
    const width = [0.199, 0.328, 0.44, 0.328, 0.199][view],
      height = width * (profile ? 2 / 3 : 1);
    rat.position.y =
      0.022 +
      (foot - 0.5) * height -
      0.27 * (1 - T.MathUtils.smoothstep(Math.min(dt, duration - dt), 0, 0.18));
    rat.rotation.y = yaw;
    rat.scale.set(width, height, 1);
    rat.material.map = profile ? side : angles;
    for (let j = 0; j < 4; j++)
      uv.setXY(
        j,
        ((frame % cols) + ((j % 2 === 1) !== sector > 4 ? 0.994 : 0.006)) /
          cols,
        1 - (row + (j < 2 ? 0.006 : 0.994)) / cols,
      );
    uv.needsUpdate = true;
    rat.visible = !!rat.material.map.image;
  };
}
