import * as T from "three";

// Painted silvered glass. One static mask per salon, no secondary camera.
export function salonMirror(scene, shop) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const c = canvas.getContext("2d");
  const cool = shop.kind === "barber";
  const tint = c.createLinearGradient(0, 0, 208, 256);
  tint.addColorStop(0, cool ? "#8aadcd" : "#d999ae");
  tint.addColorStop(0.48, cool ? "#496475" : "#947582");
  tint.addColorStop(1, "#24344b");
  c.fillStyle = tint;
  c.fillRect(0, 0, 256, 256);
  c.filter = "blur(5px)";
  c.fillStyle = "#1323419a";
  c.fillRect(48, 33, 155, 164);
  c.fillStyle = cool ? "#9af6ff90" : "#ffdfac9a";
  c.fillRect(54, 47, 144, 22);
  c.fillRect(61, 83, 52, 68);
  c.fillRect(127, 83, 59, 68);
  c.fillStyle = "#ffd2aa88";
  c.fillRect(12, 155, 237, 4);
  for (const x of [25, 41, 158, 180, 198, 222]) {
    c.fillStyle = "#28243898";
    c.fillRect(x, 126, 12, 29);
    c.fillRect(x + 4, 119, 5, 10);
  }
  c.filter = "none";
  c.transform(1, 0, -0.52, 1, 0, 0);
  for (const [x, w] of [
    [114, 10],
    [132, 36],
    [237, 7],
  ]) {
    c.fillStyle = "#ecffff2c";
    c.fillRect(x, 0, w, 256);
  }
  const glass = new T.Mesh(
    new T.CircleGeometry(0.536, 48),
    new T.ShaderMaterial({
      uniforms: { room: { value: new T.CanvasTexture(canvas) } },
      vertexShader: `
        varying vec3 ray;
        varying vec2 surface;
        void main() {
          surface = uv;
          // The glass is a rigid plane. Express the incident ray in its local axes.
          vec4 world = modelMatrix * vec4(position, 1.);
          ray = (world.xyz - cameraPosition) * mat3(modelMatrix);
          gl_Position = projectionMatrix * viewMatrix * world;
        }
      `,
      fragmentShader: `
        uniform sampler2D room;
        varying vec3 ray;
        varying vec2 surface;
        void main() {
          vec3 reflected = reflect(normalize(ray), vec3(0., 0., 1.));
          // Keep the whole circular aperture inside the painting even at grazing angles.
          vec2 sampleUV = .5 + .34 * (surface - .5) + .32 * reflected.xy;
          vec3 color = texture2D(room, sampleUV).rgb;
          float rim = smoothstep(.45, .5, length(surface - .5));
          gl_FragColor = vec4(color * (1. - .18 * rim), 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  if(shop.fitting)glass.scale.set(.8,1.57,1);
  glass.position.copy(shop.mirror);
  glass.lookAt(shop.mirror.clone().add(shop.normal));
  scene.add(glass);
}
