import * as T from "three";
import scraps from "./assets/scraps.png";
import { loadSprites } from "./cast.js";
import { roadDistance } from "./streetLife.js";

// Newspaper, receipt, flyer, wire, envelope, transit pass, wrapper, poster, lead.
const sizes = [0.37, 0.19, 0.245, 0.21, 0.25, 0.14, 0.2, 0.285, 0.225];
const radius = 14;
const tau = Math.PI * 2;

export function streetWind(scene, walls, shader, random = Math.random) {
  const pieces = Array.from({ length: 36 }, (_, i) => {
    // Three sets of nine share the same size and wind response by category.
    const kind = i % sizes.length;
    const tile = i % (3 * sizes.length);
    return {
      tile,
      size: sizes[kind] * (0.85 + random() * 0.3),
      drag:
        kind === 3 || kind === 8
          ? 0.23
          : kind === 5
            ? 0.48
            : 0.72 + random() * 0.53,
      point: new T.Vector3(),
      velocity: new T.Vector2(),
      active: false,
    };
  });
  const map = loadSprites(scraps);
  const geometry = new T.PlaneGeometry(1, 1, 4, 4);
  const material = shader(
    `
    attribute vec3 scrap;
    varying vec2 st;
    varying float fade;
    void main(){
      st=(vec2(mod(scrap.x,3.),8.-floor(scrap.x/3.))+.01+.98*uv)/vec2(3.,9.);
      fade=scrap.y;
      vec3 local=position;
      local.z=abs(position.x)*.055+scrap.z*uv.y*uv.y;
      p=(instanceMatrix*vec4(local,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    `
    uniform sampler2D scraps;
    varying vec2 st;
    varying float fade;
    void main(){
      vec4 tex=texture2D(scraps,st);
      if(tex.a<.45) discard;
      vec3 light=vec3(.44,.45,.55)+irradiance(p)*.8;
      gl_FragColor=vec4(haze(tex.rgb*light),fade);
    }`,
    { side: T.DoubleSide, transparent: true, depthWrite: false },
  );
  material.uniforms = { ...material.uniforms, scraps: { value: map } };
  material.forceSinglePass = true;
  const mesh = new T.InstancedMesh(geometry, material, pieces.length);
  const data = new T.InstancedBufferAttribute(
    new Float32Array(pieces.length * 3),
    3,
  );
  geometry.setAttribute("scrap", data);
  mesh.frustumCulled = false;
  mesh.name = "Windblown scraps";
  scene.add(mesh);
  const pose = new T.Object3D();
  const wind = new T.Vector2(),
    from = wind.clone(),
    to = wind.clone();
  let remaining = 0,
    transition = 0,
    last;
  // Exclude shop interiors once, outside the per-piece update.
  const barriers = walls.filter(
    ([l, r, b, t]) =>
      roadDistance({ x: (l + r) / 2, z: (b + t) / 2 }) <=
      2.8 + Math.max(r - l, t - b) / 2,
  );
  // The street grid includes the intersections. Leave room for the entire
  // silhouette at kerbs and boundary gates. Wall boxes already include padding.
  function clear(p) {
    return (
      Math.abs(p.x) < 34.25 &&
      Math.abs(p.z) < 50.25 &&
      roadDistance(p) < 2.8 &&
      !barriers.some(([l, r, b, t]) => p.x > l && p.x < r && p.z > b && p.z < t)
    );
  }
  function spawn(piece, eye, initial) {
    for (let attempt = 0; attempt < 16; attempt++) {
      const a = random() * tau;
      const r = initial
        ? Math.sqrt(1 + random() * (radius * radius - 1))
        : radius - 0.45;
      const p = piece.point.set(
        eye.x + r * Math.cos(a),
        0.009,
        eye.z + r * Math.sin(a),
      );
      if (!clear(p)) continue;
      piece.yaw = random() * tau;
      piece.phase = random() * tau;
      piece.velocity.set(0, 0);
      piece.spin = 0;
      piece.curl = 0;
      piece.active = true;
      return;
    }
  }
  const direction = new T.Vector2();
  let alongX = 0,
    alongZ = 0,
    strength = 0;
  function travelAt(x, z) {
    return last - (x * alongX + z * alongZ) * 0.23;
  }
  function sampleWind(x, z, phase, out, travel = travelAt(x, z)) {
    const time = last;
    const gust = Math.max(
      0,
      0.54 +
        0.42 * Math.sin(travel * 1.23) +
        0.28 * Math.sin(travel * 2.43 + phase * 0.35) +
        0.14 * Math.sin(travel * 4.1 + phase),
    );
    // Buildings shield the crosswind. Open intersections admit both axes.
    const gapX = Math.abs(x - 32 * Math.round(x / 32));
    const gapZ = Math.abs(z - 16 - 32 * Math.round((z - 16) / 32));
    const shelterX = T.MathUtils.smoothstep(gapZ, 2.5, 6);
    const shelterZ = T.MathUtils.smoothstep(gapX, 2.5, 6);
    const eddy =
      0.19 * Math.sin(time * 0.87 + x * 0.34 + z * 0.37 + phase * 0.23);
    const airX = alongX * (1 - 0.88 * shelterX) + alongZ * eddy;
    const airZ = alongZ * (1 - 0.88 * shelterZ) - alongX * eddy;
    out.set(airX, airZ);
    return gust;
  }
  function ventWind(point, out) {
    const gust = sampleWind(point.x, point.z, 0, out);
    // Buoyant steam responds even to a breeze too weak to move wet litter.
    return out.multiplyScalar(strength * (0.31 + 0.93 * gust));
  }
  return (eye, time) => {
    const initial = last === undefined;
    const dt = initial ? 0 : T.MathUtils.clamp(time - last, 0, 0.1);
    last = time;
    remaining -= dt;
    if (remaining <= 0) {
      from.copy(wind);
      const angle = random() * tau;
      const speed =
        !initial && from.lengthSq() > 0 && random() < 0.26
          ? 0
          : 0.65 + random() * 1.35;
      to.set(Math.cos(angle) * speed, Math.sin(angle) * speed);
      transition = 0;
      remaining = 6 + random() * 9;
    }
    transition += dt;
    wind.lerpVectors(from, to, T.MathUtils.smoothstep(transition, 0, 1.7));
    if (transition >= 1.7) wind.copy(to);
    // Gusts move down the street. Nearby scraps feel the same pulse.
    strength = wind.length();
    alongX = strength ? wind.x / strength : 0;
    alongZ = strength ? wind.y / strength : 0;
    let count = 0;
    for (const piece of pieces) {
      const { point: p, drag, size, tile } = piece;
      if (!piece.active) spawn(piece, eye, initial);
      if (!piece.active) continue;
      const x = p.x,
        z = p.z,
        v = piece.velocity;
      const travel = travelAt(x, z);
      const gust = sampleWind(x, z, piece.phase, direction, travel);
      const airX = direction.x,
        airZ = direction.y;
      const push = strength * gust * drag;
      // Static friction holds damp paper and heavy cable between gusts.
      const force = push * Math.hypot(airX, airZ);
      const friction = v.lengthSq() < 0.0025 ? 0.27 : 0.12;
      const drive = force > friction ? push * (1 - 0.1 / force) : 0;
      const response = 1 - Math.exp(-dt * (drive ? 4.5 : 7));
      v.x += (airX * drive - v.x) * response;
      v.y += (airZ * drive - v.y) * response;
      if (!strength || (!drive && v.lengthSq() < 0.0009)) v.set(0, 0);
      // A blocked component loses momentum. Weak tangential forces cannot
      // keep a piece sliding endlessly along the curb.
      p.x += v.x * dt;
      if (!clear(p)) {
        p.x = x;
        v.x = 0;
        if (Math.abs(v.y) < 0.18) v.y = 0;
      }
      p.z += v.y * dt;
      if (!clear(p)) {
        p.z = z;
        v.y = 0;
        if (Math.abs(v.x) < 0.18) {
          v.x = 0;
          p.x = x;
        }
      }
      const distance = Math.hypot(p.x - eye.x, p.z - eye.z);
      if (distance >= radius) {
        piece.active = false;
        continue;
      }
      const moved = Math.hypot(p.x - x, p.z - z);
      const speed = dt > 0 ? moved / dt : 0;
      const twist = Math.sin(piece.phase + travel * 1.9);
      piece.spin += (twist * 1.6 - piece.spin) * (1 - Math.exp(-dt * 3));
      piece.yaw += piece.spin * moved * drag;
      // Only a strong gust lifts a loose edge. At rest the sheet settles.
      const lift = drag > 0.6 ? T.MathUtils.smoothstep(speed, 0.62, 1.65) : 0;
      piece.curl += (lift - piece.curl) * (1 - Math.exp(-dt * 10));
      if (piece.curl < 0.002 || !strength) piece.curl = 0;
      pose.position.set(p.x, p.y + piece.curl * size * 0.14, p.z);
      pose.rotation.set(
        -Math.PI / 2,
        piece.yaw,
        0.19 * piece.curl * twist,
        "YXZ",
      );
      pose.scale.setScalar(size);
      pose.updateMatrix();
      mesh.setMatrixAt(count, pose.matrix);
      data.setXYZ(
        count++,
        tile,
        T.MathUtils.smoothstep(radius - distance, 0, 2.4),
        0.32 * piece.curl,
      );
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = data.needsUpdate = true;
    return ventWind;
  };
}
