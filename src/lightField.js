// Keep this function self-contained so the portable build can run it in a
// blob worker without fetching another script from a file: URL.
export function bake(lights) {
  const w = 160,
    h = 40,
    d = 216;
  const data = new Uint8Array(w * h * d * 4);
  for (const { p, color, r, s, glow } of lights) {
    const X = p.x * 2 + w / 2,
      Y = p.y * 2,
      Z = p.z * 2 + d / 2,
      R = 2 * r;
    for (let z = Math.max(0, Math.floor(Z - R)); z <= Z + R && z < d; z++)
      for (let y = Math.max(0, Math.floor(Y - R)); y <= Y + R && y < h; y++)
        for (let x = Math.max(0, Math.floor(X - R)); x <= X + R && x < w; x++) {
          const f = 1 - Math.hypot(x - X, y - Y, z - Z) / R;
          if (f <= 0) continue;
          let i = 4 * (x + w * (y + h * z));
          if (glow === 4.6 && Y > y) {
            const depth = (Y - y) / 2;
            const spread = Math.hypot(X - x, Z - z) / (1 + depth * 0.94);
            data[i + 3] = Math.round(
              255 *
                Math.exp(-spread * spread * 1.8) *
                Math.max(0, 1 - depth / 5.4),
            );
          }
          const power = f * f * s * 198;
          for (const c of color) {
            data[i] = Math.min(255, data[i] + power * c * c);
            i++;
          }
        }
  }
  return { data, w, h, d };
}

export async function lightField(lights) {
  const input = lights.map(({ p, color, r, s, glow }) => ({
    p: { x: p.x, y: p.y, z: p.z },
    color: [...color],
    r,
    s,
    glow,
  }));
  if (typeof Worker === "undefined") return bake(input);
  let url, worker;
  try {
    const source = `onmessage = ({data}) => {
      const field = (${bake.toString()})(data);
      postMessage(field, [field.data.buffer]);
    };`;
    url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
    worker = new Worker(url, { name: "Block lighting" });
    return await new Promise((resolve, reject) => {
      worker.onmessage = ({ data }) => resolve(data);
      worker.onmessageerror = reject;
      worker.onerror = (event) => {
        event.preventDefault();
        reject(event);
      };
      worker.postMessage(input);
    });
  } catch {
    // Some embedded browsers disallow blob workers.
    return bake(input);
  } finally {
    worker?.terminate();
    if (url) URL.revokeObjectURL(url);
  }
}
