import * as T from "three";
import { loadSprites } from "./cast.js";
import artwork from "./assets/parcels.png";

export function parcels(scene, shop, shared, vertex, fragmentShader) {
  const map = loadSprites(artwork);
  function parcel(point, style, width) {
    // Each 256x160 cell has five pixels of padding below the box.
    const rect = new T.Vector4(
      (style % 4) / 4,
      (2 - Math.floor(style / 4)) / 3,
      1 / 4,
      1 / 3,
    );
    const mesh = new T.Mesh(
      new T.PlaneGeometry(width, (width * 160) / 256),
      new T.ShaderMaterial({
        vertexShader: vertex.replace("#define CHARACTER", ""),
        fragmentShader,
        uniforms: { ...shared, sheet: { value: map }, rect: { value: rect } },
      }),
    );
    mesh.name = "Postal parcel";
    scene.add(mesh);
    return (camera, visible = true, scale = 1, current = style) => {
      rect.x = (current % 4) / 4;
      rect.y = (2 - Math.floor(current / 4)) / 3;
      mesh.visible =
        visible &&
        !!map.image &&
        camera.position.distanceToSquared(point) < 19 ** 2;
      if (!mesh.visible) return;
      const yaw = Math.atan2(
        camera.position.x - point.x,
        camera.position.z - point.z,
      );
      mesh.rotation.y = yaw;
      mesh.position.copy(point);
      mesh.scale.setScalar(scale);
      mesh.position.y += (scale * width * 75) / 256;
    };
  }
  const decor = shop.parcels.map(({ point, style, width }) =>
    parcel(point, style, width),
  );
  const flight = shop.dropPoint.clone(),
    handoff = parcel(flight, 0, 0.43);
  return (camera, p, active) => {
    decor.forEach((show, i) =>
      show(camera, true, shop.parcels[i].scale, shop.parcels[i].style),
    );
    flight.copy(p);
    handoff(camera, active);
  };
}
