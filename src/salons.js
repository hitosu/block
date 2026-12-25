import * as projectionist from "./assets/staff-80.png";
import * as mechanic from "./assets/staff-81.png";
import * as technician from "./assets/staff-82.png";
import * as tattoos from "./assets/salon-inkguests.png";
import * as artist from "./assets/salon-inkhost.png";
import * as T from "three";
import { loadSprites } from "./cast.js";
import { random } from "./routes.js";
import * as barber from "./assets/salon-barberhost.png";
import * as bear from "./assets/salon-bearhost.png";
import * as haircuts from "./assets/salon-barberguests.png";
import * as manicures from "./assets/salon-bearguests.png";

function actor(scene, plane, shared, vertex, fragment, sheet, name) {
  const texture = loadSprites(sheet.default),
    rect = new T.Vector4();
  const sprite = new T.Mesh(
    plane,
    new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: { ...shared, sheet: { value: texture }, rect: { value: rect } },
    }),
  );
  sprite.name = name;
  scene.add(sprite);
  function show(camera, point, yaw, row, h, left = false, reach = 0) {
    const image = texture.image;
    sprite.visible =
      !!image && camera.position.distanceToSquared(point) < 27 ** 2;
    if (!sprite.visible) return;
    const view = Math.atan2(
      camera.position.x - point.x,
      camera.position.z - point.z,
    );
    const angle = yaw - view;
    const sector = Math.round((Math.acos(Math.cos(angle)) * 4) / Math.PI);
    const col = Math.min(3, sector);
    if (sheet === tattoos) sprite.material.uniforms.backrest.value = col === 3;
    const flipped = Math.sin(angle) < 0 !== left;
    const [l, t, r, b] = sheet.cells[row * 4 + col];
    // The close-up pass may have bound a reconstructed frame last draw.
    sprite.material.uniforms.sheet.value = texture;
    rect.set(flipped ? r : l, 1 - b, (flipped ? -1 : 1) * (r - l), b - t);
    sprite.scale.set(
      (h * (r - l) * image.width) / ((b - t) * image.height),
      h,
      1,
    );
    sprite.position.copy(point);
    sprite.position.y = 0.111 + h * 0.5;
    // The center of a profile crop includes the outstretched arms.
    sprite.position.x += Math.sin(yaw) * reach;
    sprite.position.z += Math.cos(yaw) * reach;
    sprite.rotation.y = view;
  }
  return { sprite, show };
}

export function salon(scene, plane, shared, vertex, fragment, shop) {
  const ink = shop.kind === "ink",
    hair = shop.kind === "barber",
    n = shop.normal;
  const staff = actor(
    scene,
    plane,
    shared,
    vertex,
    fragment,
    ink ? artist : hair ? barber : bear,
    shop.name + " owner",
  );
  const guest = actor(
    scene,
    plane,
    shared,
    vertex,
    fragment,
    ink ? tattoos : hair ? haircuts : manicures,
    shop.name + " client",
  );
  if (ink) {
    guest.sprite.material.defines = { TATTOO_CHAIR: 1 };
    guest.sprite.material.uniforms.backrest = { value: false };
  }
  if (shop.tableTop) {
    for (const { sprite } of [staff, guest]) {
      const mat = sprite.material;
      mat.defines = { MANICURE: 1 };
      mat.uniforms.tabletop = { value: shop.tableTop };
      mat.uniforms.span = {
        value:
          Math.abs(n.x) > 0.5
            ? new T.Vector2(0.42, 0.295)
            : new T.Vector2(0.295, 0.42),
      };
    }
  }
  const data = staff.sprite.userData;
  data.owner = shop.id;
  data.design = shop.kind;
  data.client = 0;
  guest.sprite.userData.salon = shop.id;
  const front = Math.atan2(n.x, n.z);
  const chairYaw = front + (ink ? 0 : hair ? Math.PI : Math.PI / 2);
  const right = ink && new T.Vector3();
  let visited = false,
    awaySince = null;
  return (camera, time) => {
    if (camera.position.distanceToSquared(shop.chair) < 36) {
      visited = true;
      awaySince = null;
    } else if (visited) {
      awaySince ??= time;
      if (time - awaySince >= 15) {
        data.client = (data.client + 1 + Math.floor(random() * 5)) % 6;
        visited = false;
      }
    }
    guest.sprite.userData.client = data.client;
    guest.show(
      camera,
      shop.chair,
      chairYaw,
      data.client,
      ink ? 1.44 : hair ? 1.51 : 1.26,
      false,
      ink ? 0 : hair ? 0.09 : 0.105,
    );
    if (hair) {
      // Dwell behind the chair and at each temple, then cross behind again.
      const beat = time / 4.6,
        side = [0, 1, 0, -1, 0],
        i = Math.floor(beat) % 4;
      const turn = T.MathUtils.lerp(
        side[i],
        side[i + 1],
        T.MathUtils.smoothstep(beat % 1, 0.68, 1),
      );
      const a = front + turn * 1.53;
      shop.host.copy(shop.chair);
      shop.host.x += 0.56 * Math.sin(a);
      shop.host.z += 0.56 * Math.cos(a);
    }
    const yaw = Math.atan2(
      shop.chair.x - shop.host.x,
      shop.chair.z - shop.host.z,
    );
    const frame = [0, 1, 2, 1][Math.floor(time * (hair ? 3.6 : 2.1)) % 4];
    data.action = ink ? "tattoo" : hair ? "cut" : "polish";
    staff.show(
      camera,
      shop.host,
      yaw,
      frame,
      ink ? 1.39 : hair ? 1.76 : 1.38,
      !hair && !ink,
      hair ? 0.1 : 0.095,
    );
    if (ink) {
      // Each actor keeps its own pose, but both seats share the screen's
      // horizontal axis even when viewed from very close above.
      right.set(1, 0, 0).applyQuaternion(camera.quaternion);
      guest.sprite.rotation.y = staff.sprite.rotation.y = Math.atan2(
        -right.z,
        right.x,
      );
    }
  };
}

export function workstation(scene, plane, shared, vertex, fragment, shop) {
  const { role, target } = shop.station;
  const staff = actor(
    scene,
    plane,
    shared,
    vertex,
    fragment,
    [projectionist, mechanic, technician][role],
    shop.name + " owner",
  );
  const data = staff.sprite.userData;
  Object.assign(data, { owner: shop.id, design: shop.kind });
  return (camera, time) => {
    const yaw = Math.atan2(target.x - shop.host.x, target.z - shop.host.z);
    const phase = Math.floor(time * (shop.customer ? 2.9 : 1.7)) % 2;
    data.action = ["thread", "tighten", "solder"][role];
    staff.show(
      camera,
      shop.host,
      yaw,
      phase,
      [1.73, 1.13, 1.58][role],
      false,
      [0.11, 0.2, 0.17][role],
    );
    if (role === 0) staff.sprite.position.y += 0.074;
  };
}
