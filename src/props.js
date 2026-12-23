import * as T from "three";
import { canvas } from "./art.js";
import containers, { cells } from "./assets/containers.png";

// All loose merchandise and small decorations are flat illustrations.
// Paint five views once, then mirror the three oblique views in the shader.
export const props = [];
// Use the support surface as the origin. The atlas cells are tightly
// trimmed, so changing the illustration never changes the contact height.
export function vessel(pos, normal, x, base, z, height, index) {
  const [l, t, r, b] = cells[index];
  const width = (height * (r - l)) / (b - t);
  props.push({
    point: pos(x, base + height * 0.5, z),
    normal,
    size: height,
    width,
    index,
  });
}
export function prop(point, normal, size, parts) {
  props.push({ point, normal, size, parts });
}
export function ornament(pos, normal, type, x, y, z, w, h, color) {
  prop(pos(x, y, z), normal, Math.max(w, h) * 1.12, [
    [type, 0, 0, 0, w, h, w, color],
  ]);
}
function drawPart(ctx, [type, x, y, z, w, h, d, color, lit, tilt], cos, sin) {
  const ink =
    typeof color === "string"
      ? color
      : "#" + color.toString(16).padStart(6, "0");
  const side = Math.abs(sin),
    front = Math.abs(cos);
  let width = front * w + side * d;
  if (type === "ring") width = w * Math.max(0.12, front);
  if (type === "drum" && tilt) {
    width = w * front + h * side;
    h = d;
    type = "globe";
  }
  if (["globe", "rod", "drum", "pendant", "lantern", "stripe"].includes(type))
    width = w;
  ctx.save();
  ctx.translate(x * cos + z * sin, -y);
  if (tilt === Math.PI) ctx.rotate(tilt);
  const grad = ctx.createLinearGradient(-width / 2, 0, width / 2, 0);
  for (const [p, c] of [
    [0, "#222035"],
    [0.16, ink],
    [0.26, "#efdcce"],
    [0.33, ink],
    [0.73, ink],
    [1, "#17152c"],
  ])
    grad.addColorStop(p, c);
  ctx.fillStyle = lit === -2 ? ink : grad;
  ctx.strokeStyle = "#171422";
  ctx.lineWidth = 0.009;
  ctx.beginPath();
  if (type === "ring" || type === "globe" || type === "lantern") {
    ctx.ellipse(0, 0, width / 2, h / 2, 0, 0, Math.PI * 2);
    if (type === "ring") {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.026;
      ctx.stroke();
      ctx.restore();
      return;
    }
  } else if (type === "roof" || type === "lamp" || type === "pendant") {
    for (const [a, b] of [
      [-0.5, 0.32],
      [-0.23, -0.32],
      [-0.1, -0.32],
      [-0.1, -0.5],
      [0.1, -0.5],
      [0.1, -0.32],
      [0.23, -0.32],
      [0.5, 0.32],
    ])
      ctx.lineTo(a * width, b * h);
    ctx.closePath();
  } else
    ctx.roundRect(
      -width / 2,
      -h / 2,
      width,
      h,
      Math.min(0.025, width * 0.2, h * 0.2),
    );
  ctx.fill();
  ctx.stroke();
  ctx.clip();
  if (type === "lantern") {
    ctx.fillStyle = "#ffcc77";
    ctx.fillRect(-width * 0.12, -h * 0.4, width * 0.24, h * 0.8);
    ctx.fillStyle = "#430d2580";
    for (let i = -6; i <= 6; i++)
      ctx.fillRect(-width / 2, (h * i) / 14, width, 0.012);
  }
  if (type === "stripe") {
    ctx.rotate(-0.55);
    for (let i = -6; i <= 6; i++) {
      ctx.fillStyle = ["#ef3344", "#fff6e7", "#4a95ff"][(i + 6) % 3];
      ctx.fillRect(-h, i * 0.103, 2 * h, 0.105);
    }
  }
  ctx.restore();
  if (type === "pendant") {
    ctx.fillStyle = "#fff2cb";
    ctx.beginPath();
    ctx.ellipse(x, -y + h * 0.32, w * 0.49, h * 0.145, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
export function smallProps(scene, uniforms, common) {
  const catalog = new Map();
  const ids = props.map(({ parts, size, index }) => {
    if (index !== undefined) return -1 - index;
    const key = JSON.stringify([parts, size]);
    if (!catalog.has(key))
      catalog.set(key, { parts, size, index: catalog.size });
    return catalog.get(key).index;
  });
  const cols = 32,
    rows = Math.ceil((catalog.size * 5) / cols),
    px = Math.min(128, Math.floor(4096 / rows));
  const ctx = canvas(cols * px, rows * px);
  for (const { parts, size, index } of catalog.values()) {
    for (let a = 0; a < 5; a++) {
      const n = index * 5 + a,
        c = Math.cos((a * Math.PI) / 4),
        s = Math.sin((a * Math.PI) / 4);
      ctx.save();
      ctx.translate(((n % cols) + 0.5) * px, (Math.floor(n / cols) + 0.5) * px);
      ctx.beginPath();
      ctx.rect(2 - px / 2, 2 - px / 2, px - 4, px - 4);
      ctx.clip();
      ctx.scale(px / size, px / size);
      const depth = (p) => p[3] * c - p[1] * s;
      for (const part of [...parts].sort((a, b) => depth(a) - depth(b)))
        drawPart(ctx, part, c, s);
      ctx.restore();
    }
  }
  const map = new T.CanvasTexture(ctx.canvas);
  const vessels = new T.TextureLoader().load(containers);
  vessels.premultiplyAlpha = true;
  map.premultiplyAlpha = true;
  const geometry = new T.PlaneGeometry();
  const tile = new T.InstancedBufferAttribute(
    new Float32Array(props.length * 4),
    4,
  );
  geometry.setAttribute("tile", tile);
  const mesh = new T.InstancedMesh(
    geometry,
    new T.ShaderMaterial({
      uniforms: {
        ...uniforms,
        details: { value: map },
        vessels: { value: vessels },
        crops: {
          value: cells.map(
            ([l, t, r, b]) => new T.Vector4(l, 1 - b, r - l, b - t),
          ),
        },
        grid: { value: new T.Vector2(cols, rows) },
      },
      vertexShader: `attribute vec4 tile;uniform vec2 grid;varying vec2 v; varying vec3 p; varying float emit;
 uniform vec4 crops[16];
 void main(){
  vec3 center=instanceMatrix[3].xyz;
  vec2 dir=normalize(cameraPosition.xz-center.xz+vec2(.00001));
  if(tile.z<0.){
    vec4 crop=crops[int(-tile.z-1.)];
    v=crop.xy+uv*crop.zw;
    emit=-1.;
    vec2 offset=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
    p=center+vec3(dir.y*offset.x,offset.y,-dir.x*offset.x);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    return;
  }
  float angle=atan(tile.x*dir.y-tile.y*dir.x,dot(tile.xy,dir));
  float sector=mod(floor(angle*1.27323954+.5),8.);
  float n=tile.z*5.+min(sector,8.-sector);
  vec2 cell=vec2(mod(n,grid.x),grid.y-1.-floor(n/grid.x));
  v=(cell+vec2(sector>4.?1.-uv.x:uv.x,uv.y))/grid;
  emit=tile.w;
  p=center+vec3(dir.y*position.x,position.y,-dir.x*position.x)*instanceMatrix[0].x;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  vec4 pivot=projectionMatrix*viewMatrix*vec4(center,1.);
  if(pivot.w>0.)gl_Position.z=gl_Position.w*(pivot.z/pivot.w);
 }`,
      fragmentShader:
        common +
        `uniform sampler2D details,vessels;varying vec2 v;varying float emit;
 void main(){
  vec4 tex=emit<0.?texture2D(vessels,v):texture2D(details,v);
  if(tex.a<.42)discard;
  vec3 color=tex.rgb/tex.a;
  gl_FragColor=vec4(haze(color*mix(vec3(.59)+irradiance(p)*.85,vec3(1.),max(emit,0.))),1.);
 }`,
    }),
    props.length,
  );
  mesh.name = "Small prop sprites";
  mesh.frustumCulled = false;
  scene.add(mesh);
  const matrix = new T.Matrix4(),
    sphere = new T.Sphere();
  return (view, frustum) => {
    mesh.count = 0;
    for (let i = 0; i < props.length; i++) {
      const { point, size, normal, parts, width } = props[i];
      if (
        point.distanceToSquared(view.position) > 26 ** 2 ||
        !frustum.intersectsSphere(sphere.set(point, size * 0.72))
      )
        continue;
      const j = mesh.count++;
      mesh.setMatrixAt(
        j,
        matrix.makeScale(width ?? size, size, size).setPosition(point),
      );
      tile.setXYZW(
        j,
        normal.x,
        normal.z,
        ids[i],
        parts && ["pendant", "lantern", "stripe"].includes(parts[0][0]) ? 1 : 0,
      );
    }
    mesh.instanceMatrix.needsUpdate = tile.needsUpdate = true;
  };
}
