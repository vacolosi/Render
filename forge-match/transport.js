// All distances in metres. Each grid cell holds a diffuse reflector or air.
// The six incident irradiance lobes per probe are packed along the X axis.
export const dimensions = [72, 32, 72],
  origin = [-6, -0.5, -9],
  spacing = 0.25;
const [W, H, D] = dimensions,
  plane = W * H,
  N = plane * D,
  count = 64;
const steps = [1, -1, W, -W, plane, -plane];
const directions = Array.from({ length: count }, (_, k) => {
  const y = 1 - ((k + 0.5) * 2) / count,
    r = Math.sqrt(1 - y * y),
    a = k * 2.39996323;
  return [r * Math.cos(a), y, r * Math.sin(a)];
});
export function solve(solid, colors, lights, passes = 4) {
  const face = new Int32Array(N * 6);
  const cells = [0],
    normals = [0],
    reflectance = [0],
    air = [];
  for (let z = 1; z < D - 1; z++)
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const i = x + y * W + z * plane;
        if (!solid[i]) {
          air.push(i);
          continue;
        }
        for (let a = 0; a < 6; a++) {
          const j = i + steps[a];
          if (solid[j]) continue;
          face[i * 6 + a] = cells.length;
          cells.push(j);
          normals.push(a);
          reflectance.push(solid[i]);
        }
      }
  // DDA returns the first visible face. A zero denotes sky or an unobstructed segment.
  function trace(i, x, y, z, limit) {
    const sx = x > 0 ? 1 : -1,
      sy = y > 0 ? W : -W,
      sz = z > 0 ? plane : -plane;
    const dx = Math.abs(1 / x),
      dy = Math.abs(1 / y),
      dz = Math.abs(1 / z);
    let tx = 0.5 * dx,
      ty = 0.5 * dy,
      tz = 0.5 * dz;
    for (let k = 0; k < W + H + D; k++) {
      let a;
      if (tx < ty && tx < tz) {
        if (tx >= limit) return 0;
        i += sx;
        tx += dx;
        a = sx > 0 ? 1 : 0;
      } else if (ty < tz) {
        if (ty >= limit) return 0;
        i += sy;
        ty += dy;
        a = sy > 0 ? 3 : 2;
      } else {
        if (tz >= limit) return 0;
        i += sz;
        tz += dz;
        a = sz > 0 ? 5 : 4;
      }
      if (solid[i]) return face[i * 6 + a];
    }
    return 0;
  }
  const links = new Int32Array(N * count);
  for (const i of air)
    for (let r = 0; r < count; r++) {
      const d = directions[r];
      links[i * count + r] = trace(i, d[0], d[1], d[2], Infinity);
    }
  // Cosine-weighted quadrature normalized to preserve a constant radiance field.
  const weights = steps.map((_, a) => {
    const v = directions.map((d) => Math.max(0, d[a >> 1] * (a % 2 ? -1 : 1)));
    const total = v.reduce((x, y) => x + y);
    return v.map((x) => x / total);
  });
  const base = new Float32Array(cells.length * 3);
  for (let f = 1; f < cells.length; f++) {
    const i = cells[f],
      a = normals[f],
      rho = colors[reflectance[f]];
    const x = (i % W) + 0.5,
      y = (Math.floor(i / W) % H) + 0.5,
      z = Math.floor(i / plane) + 0.5;
    for (const l of lights) {
      const dx = l.x - x,
        dy = l.y - y,
        dz = l.z - z;
      const r2 = (dx * dx + dy * dy + dz * dz) * spacing ** 2;
      if (r2 >= l.range ** 2 || r2 < 0.002) continue;
      const inv = spacing / Math.sqrt(r2);
      const cosine = (a < 2 ? dx : a < 4 ? dy : dz) * inv * (a % 2 ? -1 : 1);
      if (cosine <= 0 || (l.cone && dy * inv < l.cone)) continue;
      if (trace(i, dx, dy, dz, 0.999)) continue;
      const energy =
        (l.power * cosine * (1 - (r2 / l.range ** 2) ** 2) ** 2) /
        Math.max(0.2, r2);
      for (let c = 0; c < 3; c++) base[f * 3 + c] += energy * rho[c] * l.rgb[c];
    }
  }
  // Successive diffuse transfers. Only reflected energy enters the probe volume.
  let prev = base;
  const energies = [];
  for (let p = 1; p < passes; p++) {
    const next = base.slice();
    let gain = 0;
    for (let f = 1; f < cells.length; f++) {
      const w = weights[normals[f]],
        rho = colors[reflectance[f]],
        offset = cells[f] * count;
      for (let k = 0; k < count; k++)
        if (w[k]) {
          const j = 3 * links[offset + k];
          for (let c = 0; c < 3; c++)
            next[f * 3 + c] += rho[c] * w[k] * prev[j + c];
        }
      gain += next[f * 3 + 1] - prev[f * 3 + 1];
    }
    energies.push(gain);
    prev = next;
  }
  // Square-root encoding gives dark surfaces more precision. Alpha records validity.
  const data = new Uint8Array(N * 6 * 4);
  for (const i of air) {
    for (let a = 0; a < 6; a++) {
      let R = 0,
        G = 0,
        B = 0;
      const w = weights[a];
      for (let k = 0; k < count; k++) {
        const j = links[i * count + k] * 3;
        R += prev[j] * w[k];
        G += prev[j + 1] * w[k];
        B += prev[j + 2] * w[k];
      }
      const u = 4 * ((i - (i % W)) * 6 + (i % W) + a * W);
      data[u] = Math.min(255, Math.round(127.5 * Math.sqrt(R)));
      data[u + 1] = Math.min(255, Math.round(127.5 * Math.sqrt(G)));
      data[u + 2] = Math.min(255, Math.round(127.5 * Math.sqrt(B)));
      data[u + 3] = 255;
    }
  }
  return {
    data,
    stats: {
      probes: air.length,
      faces: cells.length - 1,
      passes,
      rays: air.length * count,
      energies,
    },
  };
}

export function roomGrid(sample) {
  const solid = new Uint8Array(N);
  for (let z = 0; z < D; z++)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = x + y * W + z * plane;
        solid[i] =
          !x || !y || !z || x === W - 1 || y === H - 1 || z === D - 1
            ? 1
            : sample(
                origin[0] + (x + 0.5) * spacing,
                origin[1] + (y + 0.5) * spacing,
                origin[2] + (z + 0.5) * spacing,
              );
      }
  return solid;
}
