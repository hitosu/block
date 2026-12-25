import * as T from "three";
import { loadSprites, roster } from "./cast.js";
import * as food from "./assets/meals.png";
import { pairs } from "./seated.js";
import { local } from "./routes.js";
// Hip contact measured up from the sole in each seated profile. Clothes
// and tails may hang below the seat. Keep the anchor fixed during gestures.
const hips = [
  [0.25, 0.25],
  [0.3, 0.3],
  [0.25, 0.28],
  [0.28, 0.25],
  [0.25, 0.26],
  [0.23, 0.26],
  [0.24, 0.27],
  [0.23, 0.28],
  [0.28, 0.29],
  [0.28, 0.29],
  [0.28, 0.26],
  [0.22, 0.26],
  [0.29, 0.31],
  [0.28, 0.3],
  [0.33, 0.31],
  [0.3, 0.34],
  [0.31, 0.35],
  [0.29, 0.24],
  [0.31, 0.29],
  [0.32, 0.32],
  [0.12, 0.12],
  [0.12],
  [0.28, 0.3],
  [0.3, 0.29],
  [0.29, 0.29],
  [0.28, 0.3],
  [0.26, 0.29],
  [0.3, 0.28],
];
const catalog = new Map();
export function preloadSeats() {
  for (const sheet of pairs)
    if (!catalog.has(sheet)) catalog.set(sheet, loadSprites(sheet.default));
}
function illustrated(guest, sheet, scene, name) {
  if (!catalog.has(sheet)) catalog.set(sheet, loadSprites(sheet.default));
  const source = guest.a.sprite;
  const mesh = new T.Mesh(
    source.geometry,
    new T.ShaderMaterial({
      uniforms: {
        ...source.material.uniforms,
        sheet: { value: catalog.get(sheet) },
        rect: { value: new T.Vector4() },
      },
      vertexShader: source.material.vertexShader,
      fragmentShader: source.material.fragmentShader,
    }),
  );
  mesh.visible = false;
  mesh.name = name;
  scene.add(mesh);
  return mesh;
}
function frame(mesh, sheet, index, flip, height) {
  const [l, t, r, b] = sheet.cells[index],
    image = mesh.material.uniforms.sheet.value.image;
  mesh.visible = !!image;
  mesh.material.uniforms.rect.value.set(
    flip ? r : l,
    1 - b,
    (flip ? -1 : 1) * (r - l),
    b - t,
  );
  if (!image) return;
  mesh.scale.set(
    (height * (r - l) * image.width) / ((b - t) * image.height),
    height,
    1,
  );
}
export function placeSetting(guest, scene) {
  const sheet = pairs[guest.sheet];
  if (!catalog.has(sheet)) catalog.set(sheet, loadSprites(sheet.default));
  const meal = illustrated(guest, food, scene, "Table setting");
  const { a } = guest;
  return {
    clear() {
      meal.visible = false;
    },
    show(camera) {
      const sheet = pairs[guest.sheet];
      const { group, dir } = guest,
        bar = group.table === 0;
      const mesh = a.sprite,
        center = group.table * 1.94,
        n = group.shop.normal;
      const [x, z] = local(
        group.shop,
        bar
          ? group.shop.stoolCenter + dir * group.shop.stoolOffset
          : center + dir * 0.71,
        bar ? 0.56 : 0.995,
      );
      const view = Math.atan2(camera.position.x - x, camera.position.z - z);
      const angle = Math.atan2(-dir * n.z, dir * n.x) - view;
      const cos = Math.cos(angle);
      const col = cos > 0.72 ? 0 : cos > -0.38 ? 1 : cos > -0.88 ? 2 : 3;
      const action =
        col >= 2 ? 0 : guest.pose === 2 ? 4 : guest.pose === 1 ? 6 : 0;
      const index = (guest.bottom ? 8 : 0) + col + action;
      const spirit = roster[a.identity].spirit;
      const height = spirit ? a.height * 0.86 : 1.39 + (a.height - 1.7) * 0.22;
      a.walkMaterial ??= mesh.material;
      mesh.material = a.walkMaterial;
      if (!a.seatMaterial) {
        const m = a.walkMaterial;
        a.seatMaterial = new T.ShaderMaterial({
          vertexShader: m.vertexShader,
          fragmentShader: m.fragmentShader,
          defines: { WALL_CONTACT: 1, SEATED: 1 },
          uniforms: {
            ...m.uniforms,
            wallNormal: { value: new T.Vector3() },
            wallOffset: { value: 0 },
          },
        });
      }
      mesh.material = a.seatMaterial;
      const u = mesh.material.uniforms,
        normal = u.wallNormal.value;
      // At the bar keep opaque pixels in front of the stool's 0.129 m rim.
      // Transparent gaps still reveal the post between the guest's legs.
      if (bar) normal.set(Math.sin(view), 0, Math.cos(view));
      else normal.set(-dir * n.z, 0, dir * n.x);
      u.wallOffset.value = x * normal.x + z * normal.z + (bar ? 0.14 : -0.32);
      mesh.material.uniforms.sheet.value = catalog.get(sheet);
      frame(
        mesh,
        sheet,
        index,
        (spirit ? Math.sin(angle) > 0 : Math.sin(angle) < 0) &&
          col !== 0 &&
          col !== 3,
        height,
      );
      const base =
        (bar ? 0.69 : 0.421) - height * hips[guest.sheet][Number(guest.bottom)];
      mesh.position.set(x, base + height / 2, z);
      mesh.rotation.y = view;
      mesh.userData.action = ["listen", "eat", "talk"][guest.pose];
      a.shade.visible = false;
      meal.visible = false;
      if (bar || !group.served) return;
      const dish = Math.floor(group.shop.id / 12),
        size = [0.16, 0.175, 0.16, 0.155, 0.125, 0.162][dish];
      const variant = (a.identity + (dir > 0 ? 1 : 0)) % 4;
      frame(meal, food, dish * 4 + variant, dir > 0, size);
      if (!meal.visible) return;
      const scale = Math.min(1, 0.33 / meal.scale.x);
      meal.scale.multiplyScalar(scale);
      const [mx, mz] = local(group.shop, center + dir * 0.219, 1.075);
      meal.position.set(mx, 0.885 + meal.scale.y / 2, mz);
      meal.rotation.y = Math.atan2(
        camera.position.x - meal.position.x,
        camera.position.z - meal.position.z,
      );
    },
  };
}
