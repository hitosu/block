import { caption, deck } from "./dialogue.js";
import { finishMap } from "./finishes.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { canvas } from "./art.js";

export function repairDesk(scene, shop) {
  const d = shop.demo,
    root = new T.Group();
  root.position.copy(d.point);
  root.rotation.y = Math.atan2(shop.normal.x, shop.normal.z);
  scene.add(root);
  const dark = 0x111b29,
    amber = 0xffbb53,
    green = 0x52ffcc,
    red = 0xff526b;
  function part(parent, color, w, h, l, x, y, z) {
    const mesh = new T.Mesh(
      new RoundedBoxGeometry(w, h, l, 2, 0.012),
      new T.MeshBasicMaterial({
        color,
        map:
          color === red || color === green || color === amber
            ? null
            : finishMap(scene, color === dark ? "paint" : "metal"),
      }),
    );
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  part(root, 0x293548, 1.12, 0.12, 0.68, 0, 0.06, 0);
  const panel = part(root, dark, 1.1, 0.6, 0.1, 0, 0.4, -0.225);
  panel.rotation.x = -0.16;
  const screen = canvas(768, 120),
    map = new T.CanvasTexture(screen.canvas);
  map.colorSpace = T.SRGBColorSpace;
  const title = new T.Mesh(
    new T.PlaneGeometry(1, 0.156),
    new T.MeshBasicMaterial({ map }),
  );
  panel.add(title);
  title.position.set(0, 0.19, 0.052);
  const keys = [],
    bridges = [],
    lights = [];
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.34;
    part(panel, 0x34495e, 0.29, 0.34, 0.012, x, -0.08, 0.053);
    for (const sign of [-1, 1]) {
      part(
        panel,
        0xdda569,
        0.028,
        0.086,
        0.024,
        x,
        -0.08 + 0.125 * sign,
        0.069,
      );
      part(panel, amber, 0.053, 0.047, 0.03, x, -0.08 + 0.081 * sign, 0.075);
    }
    const pivot = new T.Group();
    panel.add(pivot);
    pivot.position.set(x, -0.161, 0.097);
    bridges.push(part(pivot, green, 0.032, 0.17, 0.036, 0, 0.082, 0));
    lights.push(part(root, green, 0.25, 0.016, 0.033, x, 0.126, -0.019));
    const key = part(root, 0x385667, 0.296, 0.095, 0.22, x, 0.162, 0.156);
    const c = canvas(256, 160);
    c.fillStyle = "#0e2131";
    c.fillRect(0, 0, 256, 160);
    c.font = "bold 60px monospace";
    c.textAlign = "center";
    c.fillStyle = "#ccfcff";
    c.fillText(["1+2", "ALL", "2+3"][i], 128, 102);
    const label = new T.CanvasTexture(c.canvas);
    label.colorSpace = T.SRGBColorSpace;
    const face = new T.Mesh(
      new T.PlaneGeometry(0.253, 0.175),
      new T.MeshBasicMaterial({ map: label }),
    );
    face.rotation.x = -Math.PI / 2;
    face.position.y = 0.048;
    key.add(face);
    keys.push(key);
  }
  root.updateMatrixWorld(true);
  const ray = new T.Raycaster();
  ray.far = 3.85;
  d.switches = {
    keys,
    hover: -1,
    hit(origin, direction) {
      ray.set(origin, direction);
      const hit = ray.intersectObjects(keys, false)[0];
      if (!hit) return;
      const index = keys.indexOf(hit.object);
      return {
        index,
        label: d.bits === 7 ? "New circuit" : d.buttons[index],
        score: hit.distance * 0.14,
      };
    },
  };
  const say = caption(scene),
    nextLine = deck(4, Math.random);
  const speaker = new T.Object3D();
  speaker.position.copy(d.point).addScaledVector(shop.normal, -0.16);
  speaker.position.y += 0.41;
  speaker.scale.y = 0.67;
  speaker.userData.owner = shop.id;
  let previous, reply;
  return (camera) => {
    if (previous !== 7 && d.bits === 7)
      reply = { line: nextLine(), until: performance.now() + 3000 };
    if (reply && d.bits === 7 && performance.now() < reply.until)
      say({ sprite: speaker }, 327, reply.line, camera, false, false, true);
    else if (reply) {
      say();
      reply = null;
    }
    if (previous !== d.bits) {
      previous = d.bits;
      screen.fillStyle = "#071018";
      screen.fillRect(0, 0, 768, 120);
      screen.fillStyle = d.bits === 7 ? "#52ffcc" : "#ffcf85";
      screen.font = "bold 53px monospace";
      screen.textAlign = "center";
      screen.fillText(
        d.bits === 7 ? "ANDROID ONLINE" : "CLOSE ALL CIRCUITS",
        384,
        81,
      );
      map.needsUpdate = true;
    }
    keys.forEach((key, i) => {
      const on = d.bits & (1 << i),
        bridge = bridges[i];
      bridge.parent.rotation.z = on ? 0 : -0.57;
      bridge.material.color.setHex(on ? green : red);
      lights[i].material.color.copy(bridge.material.color);
      key.material.color.setHex(d.switches.hover === i ? amber : 0x385667);
      key.position.y =
        d.pick === i && performance.now() - d.at < 150 ? 0.137 : 0.162;
    });
  };
}
