import { roomGrid, solve, origin, spacing } from "./transport.js";

// Linear diffuse albedos. The room boundary, dark oak, plaster, brick,
// tile, dining wood, dark ceiling, and a subdued window reveal.
const albedo = [
  null,
  [0.03, 0.03, 0.03],
  [0.24, 0.105, 0.052],
  [0.63, 0.51, 0.36],
  [0.4, 0.155, 0.089],
  [0.71, 0.64, 0.53],
  [0.43, 0.24, 0.125],
  [0.105, 0.09, 0.077],
  [0.12, 0.16, 0.21],
];

export const diningTables = [
  [-2.12, 0.746, 13],
  [8.32, -6.15, 2],
  [8.84, -2.07, 3],
  [8.84, 1.26, 3],
  [8.84, 4.68, 3],
  [3.75, -7.22, 2],
  [-1.89, -7.44, 2],
];
export function pubCell(x, y, z) {
  const stair = x > 5.75 && x < 10.45 && z > 2;
  if (x < -5.61 || x > 11.46 || z < -8.44 || z < x - 17.05)
    return y < 0.85 ? 2 : 8;
  if (z > 8.45) return x > 5.5 ? 4 : 3;
  if (y > 7.25) return 7;
  if (y > 4.04 && !stair && !(x > 3.1 && x < 5.75 && z > 2)) return 1;
  if (!stair && y > 3.73 && y < 4.04) return 7;
  if (z > 7.05 && x > 5.75 && x < 10.2 && y < (10.25 - x) * 0.91) return 2;
  const radius = Math.hypot(x - 3.08, Math.min(0, z + 0.62));
  if (y < 0) return radius < 3.55 && radius > 2.13 ? 5 : 6;
  if ((z < 6.7 || x < 3.08) && radius > 2.13 && radius < 2.95 && y < 1.14)
    return y > 0.97 ? 3 : 2;
  if (Math.abs(x - 3.08) < 0.62 && z > 2.15 && z < 6.63 && y < 3.58) return 2;
  if (x > 0.8 && x < 5.75 && z > 6.68 && y < 3.7) return 2;
  if (y > 0.58 && y < 0.81)
    for (const [X, Z, n] of diningTables)
      if (Math.abs(x - X) < 0.57 && Math.abs(z - Z) < 0.392 * n) return 6;
  return 0;
}

export function bakePub(nodes, passes = 4) {
  const lights = nodes
    .filter((n) => n.visible && ["spot", "lamp"].includes(n.kind))
    .map((n) => {
      const [x, y, z] = n.p.map((v, i) => (v - origin[i]) / spacing);
      const rgb = n.light.color
        .slice(1)
        .match(/../g)
        .map((c) => (parseInt(c, 16) / 255) ** 2.2);
      return {
        x,
        y,
        z,
        rgb,
        range: n.light.range,
        power: n.light.power,
        cone: n.kind === "spot" ? Math.cos((n.light.angle * Math.PI) / 180) : 0,
      };
    });
  return solve(roomGrid(pubCell), albedo, lights, passes);
}
