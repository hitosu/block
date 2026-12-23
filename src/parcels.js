import * as T from "three";
import { canvas } from "./art.js";

// Four packing styles, five views. Draw on paper in local face coordinates.
function stamp(c, style, front) {
  const tape = ["#ead6a5", "#ab4b32", "#397d80", "#de9136"][style];
  c.fillStyle = tape;
  c.fillRect(0.4, 0, 0.2, 0.24);
  if (style === 1 || style === 3) c.fillRect(0, 0.41, 1, 0.1);
  c.fillStyle = "#fff1d6";
  c.fillRect(0.065, 0.28, 0.34, 0.49);
  c.fillStyle = "#48312e";
  if (front) {
    for (let i = 0; i < 3; i++)
      c.fillRect(0.09, 0.33 + i * 0.063, 0.25 - i * 0.046, 0.026);
    for (let i = 0; i < 10; i++)
      c.fillRect(0.09 + 0.028 * i, 0.56, i % 3 ? 0.011 : 0.022, 0.14);
  } else {
    c.strokeStyle = "#7d3925";
    c.lineWidth = 0.025;
    c.strokeRect(0.1, 0.37, 0.26, 0.27);
    c.beginPath();
    c.moveTo(0.1, 0.37);
    c.lineTo(0.23, 0.52);
    c.lineTo(0.36, 0.37);
    c.stroke();
  }
  c.fillStyle = style % 2 ? "#343947" : "#95362a";
  for (const u of [0.73, 0.86]) {
    c.fillRect(u - 0.016, 0.65, 0.032, 0.18);
    c.beginPath();
    c.moveTo(u, 0.53);
    c.lineTo(u - 0.061, 0.68);
    c.lineTo(u + 0.061, 0.68);
    c.fill();
  }
  c.fillRect(0.67, 0.86, 0.25, 0.029);
}
function parcelAtlas() {
  const c = canvas(5 * 256, 4 * 192);
  for (let style = 0; style < 4; style++)
    for (let i = 0; i < 5; i++) {
      const side = Math.sin((i * Math.PI) / 4),
        face = Math.abs(Math.cos((i * Math.PI) / 4));
      const w = 174 * face,
        d = 128 * side,
        x = 128 - (w + d) / 2;
      const h = 132,
        rise = 20 * side,
        back = 20 * face;
      c.save();
      c.translate(i * 256, style * 192);
      function panel(a, b, u, v, x, y, color, paint) {
        c.save();
        c.transform(a, b, u, v, x, y);
        c.fillStyle = color;
        c.fillRect(0, 0, 1, 1);
        c.strokeStyle = "#452c27";
        c.lineWidth = 0.016;
        c.strokeRect(0, 0, 1, 1);
        if (paint) paint();
        c.restore();
      }
      const pale = style === 2;
      panel(
        w,
        rise,
        -d,
        back,
        x + d,
        57 - rise - back,
        pale ? "#fff3d7" : "#f1c38b",
        () => {
          c.fillStyle = ["#ead6a5", "#ab4b32", "#397d80", "#de9136"][style];
          c.fillRect(0.4, 0, 0.2, 1);
          c.fillStyle = "#674a3d";
          c.fillRect(0.495, 0, 0.01, 1);
        },
      );
      if (w > 1)
        panel(w, rise, 0, h, x, 57 - rise, pale ? "#e6dcc6" : "#ce925a", () =>
          stamp(c, style, i < 2),
        );
      if (d > 1)
        panel(d, -back, 0, h, x + w, 57, pale ? "#baa38a" : "#9c6039", () =>
          stamp(c, style, false),
        );
      c.restore();
    }
  const map = new T.CanvasTexture(c.canvas);
  map.premultiplyAlpha = true;
  return map;
}
export function parcels(scene, shop, shared, vertex, fragmentShader) {
  const map = parcelAtlas();
  function parcel(point, style, width) {
    const rect = new T.Vector4();
    const mesh = new T.Mesh(
      new T.PlaneGeometry(width, width * 0.75),
      new T.ShaderMaterial({
        vertexShader: vertex.replace("#define CHARACTER", ""),
        fragmentShader,
        uniforms: { ...shared, sheet: { value: map }, rect: { value: rect } },
      }),
    );
    mesh.name = "Postal parcel";
    scene.add(mesh);
    return (camera, visible = true) => {
      mesh.visible =
        visible && camera.position.distanceToSquared(point) < 19 ** 2;
      if (!mesh.visible) return;
      const yaw = Math.atan2(
        camera.position.x - point.x,
        camera.position.z - point.z,
      );
      const delta = yaw - Math.atan2(shop.normal.x, shop.normal.z);
      const sector = Math.round((Math.acos(Math.cos(delta)) * 4) / Math.PI);
      const flip = Math.sin(delta) < 0;
      rect.set(
        (sector + Number(flip)) / 5,
        (3 - style) / 4,
        (flip ? -1 : 1) / 5,
        1 / 4,
      );
      mesh.rotation.y = yaw;
      mesh.position.copy(point);
      mesh.position.y += width * 0.365;
    };
  }
  const decor = shop.parcels.map(({ point, style, width }) =>
    parcel(point, style, width),
  );
  const flight = shop.dropPoint.clone(),
    handoff = parcel(flight, 0, 0.43);
  return (camera, p, active) => {
    decor.forEach((show) => show(camera));
    flight.copy(p);
    handoff(camera, active);
  };
}
