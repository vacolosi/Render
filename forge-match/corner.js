import * as T from "three/webgpu";
import { std } from "./alpine.js";
export function corner({
  box,
  wire,
  oak,
  timber,
  dark,
  turn,
  emit,
  r,
  finish,
}) {
  // Cooler white oak at the window reveal.
  oak = oak.clone();
  timber = timber.clone();
  dark = dark.clone();
  for (const m of [oak, timber, dark]) {
    m.color.multiply(new T.Color(0.47, 0.93, 1.55));
    m.displacementMap = null;
  }
  // Recessed panels and a trailing fig in front of the joinery.
  box(timber, -4.71, 1.96, 8.385, 1.74, 3.92, 0.136);
  for (let j = 0; j < 3; j++)
    for (let k = 0; k < 4; k++) {
      const x = -5.26 + j * 0.55,
        y = 0.48 + k * 0.958;
      box(dark, x, y, 8.304, 0.505, 0.883, 0.04, 0.01);
      box(oak, x, y, 8.278, 0.454, 0.823, 0.036, 0.016);
      for (const s of [-1, 1]) {
        box(timber, x + s * 0.234, y, 8.244, 0.021, 0.857, 0.026, 0.009);
        box(timber, x, y + s * 0.42, 8.244, 0.467, 0.025, 0.026, 0.008);
      }
    }
  turn(dark, -4.49, 0, 7.91, [
    [0.17, 0],
    [0.25, 0.44],
    [0.27, 0.46],
    [0.27, 0.51],
    [0.23, 0.51],
  ]);
  const leaves = [0x39552c, 0x294023, 0x566e32, 0x305333].map((c) =>
    std(c, 0.47),
  );
  for (let i = 0; i < 18; i++) {
    let a = [-4.49, 0.45, 7.91],
      h = 0.5 + r() * 1.54,
      dx = r() * 1.21 - 0.6;
    for (let j = 1; j <= 10; j++) {
      const b = [
        -4.49 + (dx * j) / 10 + 0.056 * Math.sin(i + j * 0.91),
        0.45 + (h * j) / 10,
        7.9 + 0.102 * Math.cos(i + j * 0.68),
      ];
      wire(a, b, dark, 0.011 - 0.00066 * j);
      if (j > 3) {
        const angle = (j % 2 ? 1 : -1) * (0.49 + r() * 0.96);
        const leaf = new T.PlaneGeometry(2, 2, 6, 12);
        const size = 0.62 + 0.57 * r();
        const p = leaf.attributes.position;
        for (let k = 0; k < p.count; k++) {
          const u = p.getX(k),
            v = p.getY(k),
            w = Math.max(0.01, 1 - v * v) ** 0.8 * (1 + 0.34 * v);
          p.setXYZ(
            k,
            0.042 * u * w * size,
            0.093 * (v - 1) * size,
            (0.013 * u * u * w + 0.024 * v * v + 0.004 * Math.sin(6 * v)) *
              size,
          );
        }
        leaf.computeVertexNormals();
        leaves[(i + j) % 4].side = T.DoubleSide;
        emit(leaf.rotateY(i * 0.81).rotateZ(angle), leaves[(i + j) % 4], ...b);
      }
      a = b;
    }
  }
  finish();
}
