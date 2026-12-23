import * as T from "three";

export function paperLantern(place, x, y, z, width, height, tint) {
  const shell = height - 0.068;
  place("lantern", x, y, z, width / 0.45, shell / 0.62, width / 0.45, tint, -6);
  for (const side of [-1, 1]) {
    const rim = y + side * (shell / 2 + 0.012);
    place("drum", x, rim, z, width * 0.54, 0.044, width * 0.54, 0x301923);
    place(
      "drum",
      x,
      rim - side * 0.011,
      z,
      width * 0.55,
      0.008,
      width * 0.55,
      0xb88545,
    );
  }
}

// Curved profiles are authored in local meters. The instance transform
// supplies the placement and, for reusable parts, the final dimensions.
function profile(points, segments = 16) {
  return new T.LatheGeometry(
    points.map(([r, y]) => new T.Vector2(r, y)),
    segments,
  );
}

function casing(radius, bevel, segments = 2) {
  const path = new T.Shape();
  const m = 0.5 - bevel;
  for (let i = 0; i < 4; i++) {
    const x = i === 0 || i === 3 ? m - radius : radius - m;
    const y = i < 2 ? m - radius : radius - m;
    path.absarc(x, y, radius, (i * Math.PI) / 2, ((i + 1) * Math.PI) / 2);
  }
  path.closePath();
  const g = new T.ExtrudeGeometry(path, {
    depth: 1 - 2 * bevel,
    bevelEnabled: !!bevel,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 1,
    curveSegments: segments,
  });
  g.translate(0, 0, bevel - 0.5);
  const { position, uv } = g.attributes;
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, position.getX(i) + 0.5, position.getY(i) + 0.5);
  return g;
}

function tube(points, r) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  return new T.TubeGeometry(curve, 16, r, 8, false);
}

// Sweep a fabric strip along a cross section with a scalloped bottom edge.
function cloth(rows, folds, amplitude, scallop) {
  const points = [],
    indices = [],
    uv = [],
    steps = folds * 6;
  rows.forEach(([y, z], j) => {
    for (let k = 0; k <= steps; k++) {
      const u = k / steps,
        wave = Math.sin(Math.PI * u * folds) ** 2;
      points.push(
        u - 0.5,
        y - (j === rows.length - 1 ? scallop * wave : 0),
        z + amplitude * wave,
      );
      uv.push(u, j / (rows.length - 1));
      const a = j * (steps + 1) + k;
      if (j && k) {
        const v = a - steps - 2;
        indices.push(v, a - 1, a, v, a, v + 1);
      }
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function forms() {
  return {
    panel: casing(0.018, 0, 1),
    case: casing(0.087, 0.025),
    sign: casing(0.076, 0, 3),
    block: casing(0.07, 0, 1).rotateX(-Math.PI / 2),
    tower: new T.CylinderGeometry(0.405, 0.5, 1, 12),
    roof: new T.CylinderGeometry(0.22, 0.735, 1, 4, 1, false, Math.PI / 4),
    drum: new T.CylinderGeometry(0.5, 0.5, 1, 12),
    rod: new T.CylinderGeometry(0.5, 0.5, 1, 8),
    bar: new T.CylinderGeometry(0.5, 0.5, 1, 8).rotateZ(Math.PI / 2),
    globe: new T.SphereGeometry(0.5, 16, 10),
    ring: new T.TorusGeometry(0.47, 0.03, 6, 20).rotateX(Math.PI / 2),
    fan: new T.CircleGeometry(0.5, 20),
    can: profile(
      [
        [0, 0],
        [0.42, 0],
        [0.5, 0.09],
        [0.5, 0.6],
        [0.24, 0.74],
        [0.24, 0.92],
        [0.29, 0.93],
        [0.29, 1],
        [0, 1],
      ],
      10,
    ),
    pier: profile([
      [0.65, -1],
      [0.67, -0.53],
      [0.83, 0.04],
      [1.25, 0.47],
      [1.55, 0.77],
      [0, 0.77],
    ]),
    bowl: profile([
      [0, 0],
      [0.061, 0],
      [0.063, 0.023],
      [0.122, 0.071],
      [0.148, 0.136],
      [0.139, 0.136],
      [0.112, 0.08],
      [0.052, 0.033],
      [0, 0.03],
    ]),
    stool: profile([
      [0, 0],
      [0.194, 0],
      [0.188, 0.038],
      [0.074, 0.075],
      [0.047, 0.12],
      [0.035, 0.16],
      [0.035, 0.49],
      [0.129, 0.56],
      [0.129, 0.58],
      [0, 0.58],
    ]),
    cushion: profile(
      [
        [0, 0],
        [0.17, 0],
        [0.201, 0.019],
        [0.203, 0.081],
        [0.189, 0.108],
        [0.137, 0.12],
        [0, 0.127],
      ],
      20,
    ),
    lantern: profile(
      [
        [0, -0.31],
        [0.107, -0.31],
        [0.156, -0.277],
        [0.196, -0.21],
        [0.218, -0.12],
        [0.225, 0],
        [0.218, 0.12],
        [0.196, 0.21],
        [0.156, 0.277],
        [0.107, 0.31],
        [0, 0.31],
      ],
      32,
    ),
    bollard: profile(
      [
        [0, 0],
        [0.104, 0],
        [0.104, 0.054],
        [0.07, 0.078],
        [0.062, 0.69],
        [0.071, 0.721],
        [0.055, 0.765],
        [0, 0.79],
      ],
      12,
    ),
    lamp: profile(
      [
        [0, 0],
        [0.28, 0],
        [0.325, 0.033],
        [0.318, 0.066],
        [0.24, 0.121],
        [0.152, 0.205],
        [0.062, 0.229],
        [0, 0.229],
      ],
      24,
    ),
    arm: tube(
      [
        [0, 4.03, 1.58],
        [0, 4.53, 1.75],
        [0, 4.86, 2.12],
        [0, 4.99, 2.54],
        [0, 4.96, 2.72],
        [0, 4.87, 2.72],
      ],
      0.042,
    ),
    elbow: tube(
      [
        [0, 0, 0.13],
        [0, 0.73, 0.13],
        [-0.04, 0.89, 0.13],
        [-0.19, 1, 0.13],
        [-0.94, 1, 0.13],
        [-1.12, 1.11, 0.13],
        [-1.18, 1.49, 0.13],
      ],
      0.074,
    ),
    awning: cloth(
      [
        [3.22, 0.02],
        [3.2, 0.32],
        [3.14, 0.63],
        [3.05, 0.86],
        [2.93, 1.05],
        [2.8, 1.16],
        [2.75, 1.18],
        [2.66, 1.18],
      ],
      14,
      0.015,
      0.085,
    ),
    curtain: cloth(
      [
        [2.67, 0.8],
        [2.48, 0.79],
        [2.13, 0.81],
        [2.06, 0.82],
      ],
      3,
      0.032,
      0.025,
    ),
    brace: tube(
      [
        [0, 2.04, 0.28],
        [0, 2.31, 0.74],
        [0, 2.75, 1.16],
      ],
      0.024,
    ),
  };
}
