import * as T from "three/webgpu";
const { PI, sin, cos } = Math;
export const run = 9.11,
  center = 4.18,
  nose = -2.32,
  radius = 2.54,
  length = run + 7.34 + PI * radius;
export function path(u, x = 1.64) {
  const angle = Math.max(0, Math.min(PI, (u - run) / radius));
  return [
    center - (center - x) * cos(angle),
    nose +
      Math.max(0, run - u, u - run - radius * PI) -
      (center - x) * sin(angle),
    angle,
  ];
}
export function counter(tools, mats) {
  const { emit, wire, box, brass, timber, dark, oak, black, iron } = tools;
  const { top, led, lightPool } = mats;
  function sweep(m, x, y, w, h, start = 0, end = length) {
    const p = [],
      uv = [],
      idx = [],
      n = Math.max(2, Math.ceil((end - start) * 10));
    for (let face = 0; face < 4; face++)
      for (let i = 0; i <= n; i++) {
        let u = start + ((end - start) * i) / n,
          k = p.length / 3;
        for (let j = 0; j < 2; j++) {
          const [a, b] = [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ][(face + j) % 4];
          const [X, Z] = path(u, x + (a * w) / 2);
          p.push(X, y + (b * h) / 2, Z);
          uv.push(
            m === lightPool ? u / length : u * 0.51,
            m === lightPool ? 1 - j : j * (face % 2 ? h : w),
          );
        }
        if (i) idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    m.side = T.DoubleSide;
    if (m === lightPool) {
      geo.clearGroups();
      geo.setDrawRange(18 * n, 6 * n);
      const obj = new T.Mesh(geo, m);
      mats.g.add(obj);
    } else emit(geo, m, 0, 0, 0);
  }
  for (const [x, y, w, h, m] of [
    [1.72, 0.52, 0.53, 1.04, dark],
    [1.47, 0.12, 0.24, 0.21, timber],
    [1.39, 0.23, 0.1, 0.048, oak],
    [1.43, 0.94, 0.16, 0.13, timber],
    [1.34, 1.01, 0.08, 0.018, led],
    [1.64, 1.051, 0.78, 0.085, dark],
    [1.64, 1.109, 0.79, 0.053, top],
    [1.65, 1.14, 0.4, 0.009, black],
    [1.21, 0.17, 0.043, 0.043, brass],
    [1.29, 2.996, 0.042, 0.044, iron],
    [1.29, 2.955, 0.038, 0.014, brass],
  ])
    sweep(m, x, y, w, h);
  sweep(lightPool, 1.317, 0.588, 0.002, 0.824);
  const count = 32,
    d = length / count;
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) * d;
    const band = (m, x, y, w, h, l) =>
      sweep(m, x, y, w, h, u - l / 2, u + l / 2);
    band(timber, 1.431, 0.57, 0.082, 0.594, d - 0.11);
    for (const s of [-1, 1]) {
      band(oak, 1.398, 0.57 + s * 0.271, 0.04, 0.025, d - 0.14);
      const [X, Z, a] = path(u + (s * (d - 0.165)) / 2, 1.398);
      box(oak, X, 0.57, Z, 0.04, 0.53, 0.027, 0.005, -a);
    }
    band(brass, 1.3, 0.17, 0.2, 0.025, 0.028);
    if (i % 2 === 0) {
      const [x, z] = path(u, 1.29);
      wire([x, 3, z], [x, 3.92, z], brass, 0.008);
    }
  }
  for (const x of [1.64, 6.72])
    box(timber, x, 0.54, x === 1.64 ? 6.77 : 5.02, 0.57, 1.08, 0.052, 0.01);
}
