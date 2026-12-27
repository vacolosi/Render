import * as T from "three/webgpu";
export async function heads(pack, animate) {
  const kit = await pack("identities");
  return Promise.all(
    kit.map(async ({ r, map }) => {
      const radii = new Uint16Array(Uint8Array.fromBase64(r).buffer),
        p = [],
        uv = [],
        ix = [];
      for (let i = 0; i <= 92; i++)
        for (let j = 0; j <= 112; j++) {
          const a = (j / 56 - 1) * Math.PI,
            k = i * 113 + j,
            d = radii[k] / 1000;
          p.push(Math.sin(a) * d, 13.6 - (i / 92) * 27.4, Math.cos(a) * d);
          uv.push(j / 112, 1 - i / 92);
          if (i < 92 && j < 112)
            ix.push(k, k + 113, k + 1, k + 1, k + 113, k + 114);
        }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      geo.setIndex(ix);
      geo.computeVertexNormals();
      const tex = await new T.TextureLoader().loadAsync(map);
      tex.colorSpace = T.SRGBColorSpace;
      return new T.Mesh(
        animate(geo),
        new T.MeshStandardMaterial({ map: tex, roughness: 0.71 }),
      );
    }),
  );
}
// Tapered locks share a brushed fibre atlas, with three densities.
const fibres = [];
function strands(i) {
  const j = i % 3;
  if (fibres[j]) return fibres[j];
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#c8c8c8";
  g.fillRect(0, 0, 512, 256);
  for (let k = 0; k < 720; k++) {
    const x = (k * 512) / 720,
      v = 120 + Math.floor(128 * (0.5 + 0.5 * Math.sin(k * 46.23 + j)));
    g.strokeStyle = "rgb(" + [v, v, v] + ")";
    g.lineWidth = 1.12;
    g.beginPath();
    g.moveTo(x, 0);
    g.bezierCurveTo(x + 16, 85, x - 8, 147, x, 256);
    g.stroke();
  }
  const t = new T.CanvasTexture(c);
  t.wrapS = T.RepeatWrapping;
  t.anisotropy = 4;
  return (fibres[j] = t);
}
export function hair(mount, i, long) {
  const mat = new T.MeshStandardMaterial({
    color: (long
      ? [0x3f2719, 0x231718, 0x956136, 0x66281a]
      : [0x221c1a, 0x301d14, 0x1c1614])[i % (long ? 4 : 3)],
    map: strands(i),
    bumpMap: strands(i),
    bumpScale: 0.0013,
    roughness: 0.43 + 0.037 * (i % 5),
  });
  function tuft(x, y, z, w, h, d, t) {
    const o = new T.Mesh(new T.SphereGeometry(1, 14, 10), mat);
    const p = o.geometry.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const a = p.getY(k),
        taper = 1 - 0.39 * Math.max(0, -a) ** 2;
      p.setXYZ(
        k,
        p.getX(k) * taper + 0.13 * a * a * Math.sin(i + x),
        a,
        p.getZ(k) * taper - 0.12 * a * a,
      );
    }
    o.geometry.computeVertexNormals();
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.z = t;
    mount.add(o);
  }
  tuft(0, 7.6, -1, 8.55, 6.8, 10, 0.04);
  if (long) tuft(0, 10, -3.5, 8.7, 5.7, 10, 0.06);
  if (long) {
    tuft(0, 0, -7.8, 9, 15, 6, 0);
    if (i === 85 || i === 116) {
      tuft(0, 6.1, -6.4, 9.44, 10.25, 9.8, .02);
      // Gather the locks into a knot above the neck, clear of the scanned scalp.
      if(i===85){
        tuft(0, 6.6, -13.4, 9.5, 9.2, 8.1, .07);
        tuft(0, 9.7, -17.8, 6.4, 5.6, 5.1, -.4);
        for(let j=-3;j<=3;j++)
          tuft(j*1.8, 7.6, -17.4, 2.6, 6.9, 3.4, -.26);
      }
      for(let j=-4;j<=4;j++)
        tuft(j*1.82, -1.6, -11+j*j*.15, 2.65, 14.4+1.75*Math.cos(j*1.34), 4.52, .043*j);
    }
    for (let side of [-1, 1])
      for (let j = 0; j < 5; j++)
        tuft(
          side * (7.55 + 0.65 * Math.sin(j)),
          0.3 - j * 0.34,
          4 - j * 2.2,
          2.2,
          11 + (i % 6),
          3.5,
          side * 0.09,
        );
  } else
    for (let j = -3; j <= 3; j++)
      tuft(
        j * 1.94,
        9.2 - j * j * 0.31,
        3.7,
        2.85,
        3.8 + (i % 3) * 0.52,
        5.7,
        (i % 2 ? 1 : -1) * 0.67,
      );
}
export function fabric(mat, i) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 256, 256);
  for (let j = 0; j < 256; j += 32) {
    ctx.fillStyle = "rgba(12,12,18,.43)";
    ctx.fillRect(0, j, 256, 10);
    if (i % 2) ctx.fillRect(j, 0, 10, 256);
    ctx.fillStyle = "rgba(0,0,0,.62)";
    ctx.fillRect(0, j + 13, 256, 2);
  }
  mat.map = new T.CanvasTexture(c);
  mat.map.wrapS = T.RepeatWrapping;
  mat.map.repeat.x = 2;
}
