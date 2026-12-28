import { T, pi, tau, group, rng, damp, compact, lean } from './mesh.mjs';
import { texture, surface, drawMesh } from './surface.mjs';

// A repeating loop of two yarn strands. Texture and bump share the same
// stitch coordinates along the collar, tails and tassels.
let wool;
function knit() {
  if (wool) return wool;
  wool = texture(256, 256, (c, w, h) => {
    const rand = rng(56);
    c.fillStyle = '#59071d';
    c.fillRect(0, 0, w, h);
    for (let y = -64; y <= h + 64; y += 64)
      for (let x = -32; x <= w + 32; x += 32) {
        const n = (x / 32) % 2 === 0 ? 1 : -1;
        for (let i = 0; i < 38; i++) {
          const u = i / 38;
          const px = x - 12 + u * 25;
          const py = y + n * u * 9;
          const dx = rand() * 6 - 3;
          c.strokeStyle =
            i < 3
              ? '#390412'
              : i > 32
                ? '#7b081b'
                : i > 23
                  ? '#c41031'
                  : i > 14
                    ? '#e52a45'
                    : i > 7
                      ? '#fc5560'
                      : '#b8142d';
          c.lineWidth = 1 + rand() * 1.6;
          c.beginPath();
          c.moveTo(px, py);
          c.bezierCurveTo(px + n * 9 + dx, py + 26, px - n * 8 + dx, py + 38, px - n * 15, py + 61);
          c.stroke();
        }
      }
    for (let i = 0; i < 2600; i++) {
      const x = rand() * w,
        y = rand() * h;
      c.strokeStyle = i % 3 ? '#ffd19963' : '#410717a9';
      c.lineWidth = rand() * 1.27;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + rand() * 6 - 3, y + rand() * 13);
      c.stroke();
    }
  });
  wool.wrapS = wool.wrapT = T.RepeatWrapping;
  return wool;
}
const seam = (geo, u, v) => {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u * uv.getX(i), v * uv.getY(i));
  return geo;
};
function streamer(g, mat, side) {
  const rows = 34,
    around = 14;
  const geo = seam(
    surface(around, rows, () => [0, 0, 0]),
    2.13,
    6.41,
  );
  const mesh = drawMesh(g, geo, mat);
  mesh.frustumCulled = false;
  const p = geo.attributes.position;
  // Keep a rounded rectangular section through the folds of the scarf.
  const shape = Array.from({ length: around + 1 }, (_, i) => {
    const a = (tau * i) / around;
    const soft = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.72);
    return [soft(Math.cos(a)) * 0.109, soft(Math.sin(a)) * 0.023];
  });
  const fringe = group(g);
  for (let j = -3; j <= 3; j++) {
    const length = 0.157 + 0.066 * Math.cos(j * 4 + side) ** 2;
    const cord = surface(6, 9, (u, v) => {
      const r = 0.013 * (1 - 0.66 * v ** 3);
      return [
        v * length,
        j * 0.031 * (1 + 0.44 * v) + 0.016 * Math.sin(j * 2.32 + v * 5) * v + r * Math.cos(u * tau),
        0.016 * Math.sin(j * 3 + v * 6) * v + r * Math.sin(u * tau),
      ];
    });
    drawMesh(fringe, cord, mat);
  }
  const k = side === 1 ? 1 : 0.911;
  let wave = 0;
  return (dt, speed, running, turn) => {
    wave += dt * (4.2 + speed * 6.16);
    const phase = wave + 0.453 * side;
    // The two ends are attached at the knot. The ripple propagates outward
    // with increasing amplitude and bends away from the direction of travel.
    for (let i = 0; i <= rows; i++) {
      const u = i / rows;
      const f = phase - u * 6.75;
      const x = k * u * (0.844 + 0.16 * speed);
      const y =
        u *
          (0.166 * side +
            0.081 * speed +
            0.092 -
            0.133 * (1 - speed) +
            0.094 * Math.sin(f) +
            0.057 * Math.sin(f * 0.48 + side)) +
        0.03 * Math.sin(u * pi * 1.45) * side;
      const z =
        0.046 * side * u + u * (0.068 * Math.cos(f * 0.69 + side) + turn * 0.123 * u + 0.132 * running);
      const twist = 0.36 * Math.sin(u * 4 + phase * 0.61) + side * 0.061;
      const sn = Math.sin(twist),
        cs = Math.cos(twist);
      for (let j = 0; j <= around; j++) {
        const [w, d] = shape[j];
        p.setXYZ(i * (around + 1) + j, x, y + cs * w - sn * d, z + sn * w + cs * d);
      }
      if (i === rows) {
        fringe.position.set(x, y, z);
        fringe.rotation.set(twist, 0.037 * turn, 0.197 * Math.sin(f + 1.3));
      }
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  };
}
export function scarf(body) {
  const map = knit();
  const mat = lean
    ? new T.MeshLambertMaterial({ map, side: T.DoubleSide })
    : new T.MeshStandardMaterial({
        map,
        bumpMap: map,
        bumpScale: 0.002,
        roughness: 0.92,
        emissive: 0x25010a,
        side: T.DoubleSide,
      });
  for (const sign of [-1, 1]) {
    const loop = surface(compact ? 9 : 18, compact ? 48 : 112, (u, v) => {
      const a = v * tau,
        b = u * tau;
      const r = 0.453 + 0.08 * Math.cos(b) + 0.012 * Math.sin(3 * a + sign);
      return [
        r * Math.sin(a),
        0.841 +
          sign * 0.039 +
          0.065 * Math.sin(b) -
          0.042 * Math.cos(a) -
          0.046 * Math.sin(a * 2 + 0.63 * sign),
        r * 0.98 * Math.cos(a),
      ];
    });
    drawMesh(body, seam(loop, 1.92, 16), mat);
  }
  const knot = group(body, -0.304, 0.859, -0.346);
  const tie = new T.SphereGeometry(1, 24, 18);
  const fold = drawMesh(knot, seam(tie, 1.89, 1.51), mat);
  fold.scale.set(0.136, 0.124, 0.138);
  const ribbons = group(knot);
  const ends = [streamer(ribbons, mat, -1), streamer(ribbons, mat, 1)];
  let wind = 0,
    bend = 0;
  return (dt, speed, turn, running, tucked = false) => {
    // Tuck the loose ends into Miwl’s jacket when the back seats are in use.
    ribbons.scale.x = damp(ribbons.scale.x, tucked ? 0.24 : 1, 10, dt);
    wind = damp(wind, speed, 6, dt);
    bend = damp(bend, turn, 5, dt);
    ribbons.rotation.order = 'YXZ';
    ribbons.rotation.y = pi - 0.378 - 0.764 * wind + 0.197 * bend;
    ribbons.rotation.z = 0.02 + 0.074 * wind;
    for (const move of ends) move(dt, wind, running, bend);
  };
}
