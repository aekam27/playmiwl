import { T, group, pi, rng, bake, bar, block, post, ball, glow } from './mesh.mjs';
import { sign } from './surface.mjs';
import { streetX, streetSurface } from './streets.mjs';
import { UNIT as U } from './course.mjs';
import { citySky, wallMaterial } from './glass.mjs';
import { traffic, parkedVehicle } from './traffic.mjs';
import { stream, flightStage } from './flight.mjs';

const sides = [-1, 1];
const signs = [
  'NIGHT DESK',
  'MERIDIAN',
  'OPERATIONS',
  'NORTH GATE',
  'DISPATCH',
  'SKYLINE',
  'FINANCE',
  'BOARDROOM',
  'BYTE TECH',
  'BOOKINGS',
  'THE EXCHANGE',
  'PLAZA 12',
];
const trim = [0x7deeee, 0xecd3a6, 0x8abcff, 0xed927f, 0xd8c3fd, 0x5cffed];
const shades = [0xa3bbc9, 0x90c6e4, 0xe5d8cb, 0x719ebe, 0xa1e8f5, 0xc1aedb];
const ink = 0x122139,
  steel = 0x465974,
  alloy = 0x91a4b3;
const pick = (rand, list) => list[Math.floor(rand() * list.length)];

// All geometry in a block shares a small set of buffers and materials.
// Points are (east, height, distance along the avenue) in metres.
export class Batch {
  constructor() {
    this.xyz = [];
    this.uv = [];
    this.color = [];
    this.index = [];
    this.c = new T.Color();
  }
  face(a, b, c, d, hex, light = 1, w = 1, h = 1, x = 0, y = 0) {
    const off = this.xyz.length / 3;
    const col = this.c.set(hex).multiplyScalar(light);
    for (const p of [a, b, c, d]) {
      this.xyz.push(p[0], p[1], -p[2]);
      this.color.push(col.r, col.g, col.b);
    }
    this.uv.push(x, y, x + w, y, x + w, y + h, x, y + h);
    this.index.push(off, off + 1, off + 2, off, off + 2, off + 3);
  }
  box(x, y, z, w, h, d, color) {
    const l = x - w / 2,
      r = x + w / 2,
      b = y - h / 2,
      t = y + h / 2,
      f = z - d / 2,
      k = z + d / 2;
    this.face([l, b, f], [r, b, f], [r, t, f], [l, t, f], color);
    this.face([r, b, k], [l, b, k], [l, t, k], [r, t, k], color, 0.84);
    this.face([l, b, k], [l, b, f], [l, t, f], [l, t, k], color, 0.72);
    this.face([r, b, f], [r, b, k], [r, t, k], [r, t, f], color, 0.87);
    this.face([l, t, f], [r, t, f], [r, t, k], [l, t, k], color, 1.29);
    this.face([l, b, k], [r, b, k], [r, b, f], [l, b, f], color, 0.46);
  }
  build(g, mat) {
    if (!this.index.length) return;
    const geo = new T.BufferGeometry();
    geo.setIndex(this.index);
    geo.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(this.color, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, mat);
    g.add(mesh);
    return mesh;
  }
}
function tower(city, g, x, z, w, d, base, high, near, side, id) {
  const { air, rand, windows, details: b } = city;
  const frame = pick(rand, [0x334b6f, 0x4b5370, 0x395268, 0x46627e, 0x3c405b]);
  const accent = trim[id % trim.length],
    skin = pick(rand, shades);
  const pitch = 2.79 + rand() * 0.98;
  const span = 1.58 + rand() * 0.97;
  const label = signs[id % signs.length];
  function curtain(width, depth, y, t, c) {
    const cut = Math.min(depth, width) * (id % 3 === 1 ? 0.165 : 0.045);
    const offsets = [
      [-width / 2 + cut, -depth / 2],
      [width / 2 - cut, -depth / 2],
      [width / 2, -depth / 2 + cut],
      [width / 2, depth / 2 - cut],
      [width / 2 - cut, depth / 2],
      [-width / 2 + cut, depth / 2],
      [-width / 2, depth / 2 - cut],
      [-width / 2, -depth / 2 + cut],
    ];
    const height = Math.max(1, Math.round((t - y) / pitch)) / 16;
    const start = Math.floor(rand() * 15) / 16;
    let u = Math.floor(rand() * 24) / 24;
    for (let i = 0; i < 8; i++) {
      const [a, f] = offsets[i],
        [l, r] = offsets[(i + 1) % 8];
      const panels = Math.max(1, Math.round(Math.hypot(l - a, r - f) / span)) / 24;
      windows.face(
        [x + a, y, z + f],
        [x + l, y, z + r],
        [x + l, t, z + r],
        [x + a, t, z + f],
        c,
        i % 2 ? 0.61 : 1,
        panels,
        height,
        u,
        start,
      );
      u += panels;
    }
    if (near) b.box(x, t + 0.09, z, width + 0.14, 0.28, depth + 0.14, frame);
  }
  const lobby = base + 4.85;
  const top = base + high;
  const shift = near && id % 3 !== 0;
  const tier = shift ? top - high * 0.22 : top;
  curtain(w, d, near ? lobby : base, tier, skin);
  if (!near) return;
  if (shift) {
    curtain(w * 0.78, d * 0.8, tier, top, skin);
    b.box(x, tier + 0.33, z, w * 0.8, 0.18, d * 0.82, accent);
  }
  const run = tier - lobby;
  // Deep fins, chamfered corners and setback mechanical floors.
  for (const a of sides) {
    const wall = x + a * w * 0.5;
    for (const s of sides) {
      const position = z + s * (id % 3 === 1 ? 0.334 : 0.455) * d;
      b.box(wall, lobby + run / 2, position, 0.34, run, 0.415, frame);
      if (id % 2 === 0) b.box(wall + a * 0.19, lobby + run / 2, position, 0.065, run, 0.099, accent);
    }
    if (id % 4 === 1 || id % 4 === 2)
      for (let j = -2; j <= 2; j++) {
        b.box(wall, lobby + run / 2, z + j * d * 0.136, 0.35, run, 0.182, frame);
        b.box(x + j * w * 0.144, lobby + run / 2, z + (a * d) / 2, 0.192, run, 0.34, frame);
      }
  }
  const bands = id % 4 === 3 ? 2 : 5;
  for (let i = 0; i < run / pitch - 0.6; i += bands) {
    const y = lobby + (i * run) / Math.round(run / pitch);
    b.box(x, y, z, w + 0.19, 0.265, d + 0.19, frame);
    if (i === 0 || id % 5 === 3) b.box(x, y + 0.195, z, w + 0.21, 0.055, d + 0.21, accent);
  }
  const roofW = shift ? w * 0.78 : w,
    roofD = shift ? d * 0.8 : d;
  b.box(x, top + 0.36, z, roofW + 0.16, 0.15, roofD + 0.16, accent);
  if (air && top < 14) {
    b.box(x, top + 0.47, z, roofW, 0.11, roofD, 0x293e57);
    for (const s of sides) {
      b.box(x + roofW * 0.485 * s, top + 0.68, z, 0.176, 0.435, roofD, steel);
      b.box(x, top + 0.68, z + roofD * 0.485 * s, roofW, 0.435, 0.176, steel);
      for (const a of sides) {
        b.box(x + roofW * 0.48 * s, top + 0.96, z + roofD * 0.48 * a, 0.198, 0.245, 0.198, 0xff5d57);
        b.box(x + roofW * 0.22 * s, top + 0.71, z + roofD * 0.286 * a, 2.549, 0.514, 1.85, steel);
        for (let j = -3; j <= 3; j++)
          b.box(x + roofW * 0.22 * s + j * 0.31, top + 0.974, z + roofD * 0.286 * a, 0.205, 0.069, 1.65, ink);
      }
    }
  }
  b.box(x, top + 1.12, z, w * 0.44, 2.16, d * 0.39, steel);
  for (const s of sides) {
    b.box(x + s * w * 0.17, top + 2.35, z, w * 0.082, 0.48, d * 0.32, ink);
    b.box(x + s * w * 0.17, top + 2.59, z, w * 0.074, 0.07, d * 0.31, alloy);
  }
  if (id % 3 === 1) {
    b.box(x, top + 4.66, z, 0.16, 9.42, 0.16, alloy);
    b.box(x, top + 9.42, z, 0.296, 0.359, 0.296, 0xff655a);
  }
  curtain(w - 0.18, d - 0.18, base, lobby, 0xfff4e1);
  if (!air) {
    const wall = x - (side * w) / 2;
    b.box(wall, base + 3.57, z, 3.55, 0.35, d * 0.65, ink);
    b.box(wall - side * 1.78, base + 3.54, z, 0.104, 0.077, d * 0.65, 0xffe2af);
    for (let j = -3; j <= 3; j++) {
      b.box(wall - side * 0.19, base + 1.75, z + j * d * 0.126, 0.43, 3.5, 0.234, steel);
      b.box(wall - side * 0.43, base + 2.18, z + j * d * 0.126, 0.037, 2.51, 0.066, 0xffe8ad);
    }
    b.box(wall - side * 0.13, base + 1.67, z, 0.19, 3.4, 3.46, 0x172e46);
    for (const s of sides) b.box(wall - side * 0.27, base + 1.24, z + s * 0.29, 0.08, 0.9, 0.072, alloy);
  }
  const y = air ? Math.min(top - 2, 7 + (id % 4) * 3.24) : base + 4.665;
  const wallX = x - (side * w) / 2;
  if (y > lobby || !air) {
    const plaque = sign(
      g,
      label,
      wallX - side * 0.416,
      y,
      -z,
      air ? 9.5 : 6.71,
      air ? 1.74 : 1.22,
      '#' + accent.toString(16).padStart(6, '0'),
      '#0a1b33',
    );
    plaque.rotation.y = (-side * pi) / 2;
  }
}
function bridge(city, g, at, y, word) {
  const { details: b, windows, route } = city;
  const x = route.x(at),
    span = 40;
  for (const s of sides) {
    windows.face(
      [x - span / 2, y, at + s * 1.8],
      [x + span / 2, y, at + s * 1.8],
      [x + span / 2, y + 3.2, at + s * 1.8],
      [x - span / 2, y + 3.2, at + s * 1.8],
      0xbce7ff,
      1,
      0.91,
      1 / 16,
    );
    for (let i = -9; i <= 9; i++) b.box(x + i * 2, y + 1.6, at + s * 1.81, 0.138, 3.22, 0.15, 0x3a5371);
  }
  for (const yy of [y, y + 3.2]) {
    b.box(x, yy, at, span, 0.317, 3.93, ink);
    b.box(x, yy, at - 1.975, span, 0.077, 0.103, 0x84e7ff);
  }
  for (let i = -8; i <= 8; i++) b.box(x + i * 2, y - 0.17, at, 0.045, 0.04, 2.3, 0xffdaa1);
  if (word) sign(g, word, x, y + 1.56, -at + 2.018, 8.57, 1.64, '#ffe7b0', '#112843');
}
function trafficLights(city, g, at, id) {
  const { route, details: b } = city;
  const x = route.x(at),
    y = route.y(at);
  for (const s of sides) {
    b.box(x + 10.12 * s, y + 3, at, 0.145, 6.1, 0.145, steel);
    b.box(x + s * 6.52, y + 5.99, at, 7.37, 0.13, 0.17, steel);
    for (const delta of [3.27, 6.15]) {
      b.box(x + s * delta, y + 5.381, at, 0.565, 1.35, 0.423, ink);
      for (let j = 0; j < 3; j++)
        post(
          g,
          j === 0 ? 0x5affbb : j === 2 ? 0x732127 : 0x604935,
          x + s * delta,
          y + 5.01 + j * 0.37,
          -at + 0.217,
          0.145,
          0.145,
          0.083,
          12,
          'light',
        ).rotation.x = pi / 2;
      glow(g, x + s * delta, y + 5.02, -at + 0.34, 0x36ffac, 1.28, 0.47);
    }
  }
  sign(
    g,
    ['CENTRAL AVE', 'PLAZA 12', 'NORTH GATE', 'UNION SQ', 'TECH PARK'][id % 5],
    x + 7.87,
    y + 5.38,
    -at + 0.204,
    2.71,
    0.65,
    '#f4ffe8',
    '#006359',
  );
}
function streetProps(city, g, at, s, i) {
  const { details: b, route } = city;
  const x = route.x(at) + s * 10.36,
    y = route.y(at);
  b.box(x, y + 2.91, at, 0.114, 5.78, 0.114, steel);
  b.box(x, y + 0.526, at, 0.248, 1.06, 0.248, ink);
  bar(g, 0x586574, [x, y + 5.551, -at], [x - s * 1.7, y + 6.25, -at], 0.075, 0.057, 'metal', 6);
  b.box(x - s * 1.91, y + 6.23, at, 0.842, 0.122, 0.372, ink);
  b.box(x - s * 1.91, y + 6.16, at, 0.781, 0.05, 0.31, 0xffe9ac);
  glow(g, x - s * 1.91, y + 6.13, -at, 0xffc579, 2.81, 0.64);
  // Backlit kiosks and planters frame each lobby.
  const k = at + 4.1,
    kx = route.x(k) + s * 11.23,
    ky = route.y(k);
  if (i % 3 === 0) {
    b.box(kx, ky + 1.36, k, 0.98, 2.43, 0.32, ink);
    b.box(kx, ky + 1.56, k - 0.19, 0.83, 1.816, 0.044, 0x146392);
    for (let j = 0; j < 5; j++)
      b.box(kx, ky + 1.46 + 0.126 * j, k - 0.217, j % 2 ? 0.51 : 0.653, 0.037, 0.02, 0xbbf1ff);
    b.box(kx, ky + 1.088, k - 0.224, 0.473, 0.206, 0.023, 0xffc361);
  } else {
    b.box(kx, ky + 0.412, k, 1.194, 0.604, 2.12, 0x526172);
    b.box(kx, ky + 0.655, k, 1.231, 0.087, 2.17, 0xd1b47d);
    for (const side of [-1, 0, 1])
      ball(g, side === 0 ? 0x167155 : 0x27584f, kx, ky + 0.83, -k + 0.57 * side, 0.51, 0.573, 0.544);
  }
}

// The riders Miwl is trying to save wait beside the marked lanes.
function shelter(piece, route, stop) {
  const side = Math.sign(stop.side),
    d = stop.x / U + 3.23;
  const platform = group(piece, route.x(d) + side * 11.37, route.y(d) + 0.156, -d);
  platform.rotation.y = (-side * pi) / 2;
  block(platform, 0x153549, 0, 0.031, 0, 5.7, 0.167, 2.47);
  block(platform, 0x146662, 0, 2.8, 0, 5.77, 0.252, 2.66);
  block(platform, 0x95ffee, 0, 2.693, 1.306, 5.701, 0.064, 0.048, 'light');
  block(platform, 0x204756, 0, 1.31, -0.964, 5.431, 2.639, 0.09, 'window');
  for (const s of [-1, 0, 1]) {
    block(platform, ink, s * 2.63, 1.38, -0.89, 0.087, 2.79, 0.112, 'metal');
    block(platform, 0x4ca4a1, s * 2.61, 1.34, -0.829, 0.027, 2.562, 0.027, 'light');
  }
  block(platform, 0x42c9bd, 0, 0.559, -0.471, 4.124, 0.116, 0.489, 'paint');
  sign(platform, 'NIGHT LINE', 0, 2.391, -0.796, 2.79, 0.433, '#ffe48a');
  for (let i = 0; i < 3; i++) {
    const coat = [0x324474, 0x7a374d, 0x13535c][i],
      fur = [0xf39145, 0xc1a397, 0xa292bf][i];
    const rider = group(platform, 1.366 * (i - 1), 0.117, 0.351 + i * 0.139);
    rider.rotation.y = side * 0.4 + (i - 1) * 0.41;
    ball(rider, coat, 0, 0.69, 0, 0.277, 0.364, 0.235);
    ball(rider, fur, 0, 1.193, 0, 0.372, 0.364, 0.33);
    for (const a of sides) {
      ball(rider, fur, a * 0.239, 1.469, 0, 0.113, i === 1 ? 0.272 : 0.142, 0.115);
      ball(rider, 0xffeed2, a * 0.136, 1.237, 0.278, 0.138, 0.152, 0.096);
      ball(rider, ink, a * 0.121, 1.241, 0.364, 0.059, 0.082, 0.034);
      bar(rider, 0x24223b, [a * 0.113, 0.133, 0], [a * 0.113, 0.431, 0], 0.072, 0.086);
      ball(rider, 0x131930, a * 0.115, 0.088, 0.041, 0.122, 0.078, 0.163);
      ball(rider, coat, a * 0.246, 0.664, 0, 0.084, 0.236, 0.112);
    }
    block(rider, 0xeac887, 0, 0.81, 0.222, 0.033, 0.213, 0.016);
    block(rider, 0xacecfc, 0, 0.674, 0.235, 0.139, 0.13, 0.023);
    block(rider, ink, 0.3, 0.321, 0.094, 0.367, 0.281, 0.097);
    ball(rider, 0x403139, 0, 1.129, 0.336, 0.057, 0.047, 0.046);
    bake(rider, false);
  }
  bake(platform, false);
}

// Side streets, striped crossings and platforms continue far below the
// flight path. Pedestrian bridges stay clear of the entire flight envelope.
function cityBlock(city, g, start, id) {
  const { route, air, rand, wall, solid } = city;
  const piece = group(g),
    detail = (city.details = new Batch()),
    windows = (city.windows = new Batch());
  for (const s of sides) {
    for (let k = 0; k < 2; k++) {
      const z = start + 12.9 + 24 * k,
        w = rand() * 9 + 16,
        length = 22 + rand() * 1.56;
      let edge = s * route.x(z);
      for (let i = -12; i <= 12; i += 3) edge = Math.max(edge, s * route.x(z + i));
      const x = s * (edge + w * 0.5 + (air ? 11.42 : 13.21) + rand() * 1.6);
      const code = (id * 4 + k * 2 + (s > 0 ? 1 : 0)) % 100;
      const terrace = air && (code % 9 === 0 || code % 11 === 5);
      const high = terrace ? -route.y(z) - 4 : air ? 65 + Math.floor(rand() * 57) : 19 + rand() * 48;
      const base = route.y(z) - (air ? 0.68 : 1.041);
      tower(city, piece, x, z, w, length, base, high, true, s, code);
      if (!air && !city.stops.some((q) => Math.sign(q.side) === s && Math.abs(q.x / U - z) < 10))
        streetProps(city, piece, z - 5.215, s, code);
      const far = s * (edge + w + 30 + rand() * 8);
      tower(city, piece, far, z + rand() * 8, 23, 23, -40, 88 + rand() * 101, false, s, code + 10);
    }
    const d = start + 56;
    for (let j = 0; j < 3; j++) {
      const x = route.x(d) + s * (16 + j * 8),
        y = route.y(d);
      detail.box(x, y - 0.165, d, 8.1, 0.252, 16, 0x313848);
      detail.box(x, y - 0.004, d, 4.1, 0.043, 0.081, 0xdeb163);
    }
    if (!air)
      for (let k = 0; k < 24; k++) {
        const u = start + k * 2 + 1;
        const slab = route.x(u - 1),
          delta = route.x(u + 1) - slab;
        const near = route.y(u - 1) + 0.158,
          far = route.y(u + 1) + 0.158;
        const edge = slab + s * 9.64;
        detail.face(
          [edge, near, u - 1],
          [edge + s * 11, near, u - 1],
          [edge + s * 11 + delta, far, u + 1],
          [edge + delta, far, u + 1],
          k % 2 ? 0x687181 : 0x646e7e,
        );
        detail.face(
          [edge, near - 0.22, u - 1],
          [edge, near, u - 1],
          [edge + delta, far, u + 1],
          [edge + delta, far - 0.22, u + 1],
          k % 6 < 3 ? 0xaeb4b6 : 0x93a0ad,
        );
        detail.face(
          [edge, near + 0.01, u - 1],
          [edge + 1.65 * s, near + 0.01, u - 1],
          [edge + 1.65 * s, near + 0.01, u - 0.971],
          [edge, near + 0.01, u - 0.971],
          0x3e4a66,
        );
      }
  }
  if (air) {
    for (let k = 0; k < 16; k++) {
      const z = start + 4 * k,
        a = route.x(z),
        b = route.x(z + 4),
        h = route.y(z),
        t = route.y(z + 4);
      function strip(l, r, offset, color, end = 1) {
        const x = a + (b - a) * end,
          y = h + (t - h) * end;
        detail.face(
          [a + l, h + offset, z],
          [a + r, h + offset, z],
          [x + r, y + offset, z + 4 * end],
          [x + l, y + offset, z + 4 * end],
          color,
        );
      }
      strip(-21, 21, -0.16, 0x424757);
      strip(-9.83, 9.83, 0, 0x222939);
      strip(-0.16, 0.16, 0.032, 0xe5af55);
      for (const s of sides) {
        for (const l of [3.16, 6.32]) strip(s * l - 0.076, s * l + 0.076, 0.04, 0x96a5b2, 0.57);
        strip(9.53 * s, 9.78 * s, 0.07, 0xffdb94);
        if (k % 3 === 0) detail.box(a + 9.51 * s, h + 0.066, z, 0.315, 0.163, 0.616, 0xffcea6);
      }
    }
    if (id % 2 === 0)
      bridge(
        city,
        piece,
        start + 16,
        id % 4 === 0 ? -5.35 : 17.68,
        id % 4 === 0 ? null : signs[(id + 1) % signs.length],
      );
  } else {
    trafficLights(city, piece, start + 47, id);
    for (const stop of city.stops) {
      if (stop.x / U >= start && stop.x / U < start + 64) shelter(piece, route, stop);
    }
    if (id % 2 === 1) bridge(city, piece, start + 9, 7.971, signs[(id + 1) % signs.length]);
  }
  windows.build(piece, wall);
  detail.build(piece, solid);
  bake(piece, false, false);
  return { piece, start };
}

export function district(parent, scene, lens, world, race) {
  const air = !race;
  const street = race ? streetSurface(race.road) : null;
  const route = race
    ? {
        x: (d) => streetX(d * U) / U,
        y: (d) => (309 - street.height(d * U)) / U,
      }
    : { x: stream, y: (d) => -30 - 5 * Math.sin(d * 0.012) };
  const index = air ? 0 : world;
  const daylight = citySky(parent, scene, index, air);
  lens.far = air ? 245 : 185;
  const city = {
    route,
    air,
    stops: race?.level.stops || [],
    rand: rng(1804 + index),
    wall: wallMaterial(index),
    solid: new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  };
  const length = air ? flightStage.length : race.level.length / U;
  const blocks = [];
  for (let start = -83, i = 0; start < length + lens.far; start += 64, i++)
    blocks.push(cityBlock(city, parent, start, i));
  const drive = traffic(parent, route, race);
  return function draw(at, time) {
    for (const { piece, start } of blocks)
      piece.visible = start + 64 > at - 31 && start < at + (air ? 215 : 157);
    daylight(at);
    drive(at, time);
  };
}

// The view from the plaza, lift and conference windows. Reuse the
// avenue's curtain walls, vehicles and lighting across the street.
export function officeBlock(g, index, storeys) {
  const world = { air: false, rand: rng(184 + storeys), windows: new Batch(), details: new Batch() };
  const b = world.details;
  for (const s of sides) {
    for (let i = 0; i < 5; i++) {
      const z = -8 + i * 17;
      tower(
        world,
        g,
        s * (35 + world.rand() * 4),
        z,
        15,
        14,
        0,
        18 + world.rand() * 64 + storeys * 2.45,
        true,
        s,
        3 + i + (s + 1) * 3,
      );
    }
    for (let i = 0; i < 4; i++) {
      tower(
        world,
        g,
        s * (11 + i * 16),
        70,
        14,
        16,
        -4,
        29 + world.rand() * 69 + storeys * 2.08,
        false,
        s,
        i,
      );
    }
    tower(world, g, s * 13.5, 55, 13, 12, 0, 23 + world.rand() * 44 + storeys * 2.65, true, s, 7 + s);
    const x = 20.1 * s;
    b.box(x, -0.26, 18, 19.6, 0.26, 124, 0x29374d);
    for (const j of [-2, -1, 0, 1, 2])
      for (let k = -9; k < 15; k++)
        b.box(x + j * 3.15, -0.122, k * 5, 0.072, 0.014, j === 0 ? 5 : 2.62, j ? 0xe6e2d9 : 0xf1ac45);
    for (let i = -3; i <= 5; i++) {
      const z = i * 10;
      b.box(s * 10.27, 2.23, z, 0.115, 4.57, 0.115, ink);
      b.box(s * 10.27, 4.38, z, 0.48, 0.73, 0.48, 0xffeca0);
      b.box(s * 10.27, 4.8, z, 0.63, 0.139, 0.63, ink);
    }
  }
  b.box(0, -0.25, 46, 150, 0.25, 98, 0x364359);
  world.windows.build(g, wallMaterial(index));
  b.build(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
  // Keep light traffic on both sides of the glass shaft.
  const drive = traffic(g, { x: () => -20.1, y: () => -0.13 }, null);
  const right = group(g, 20.1, -0.1, 0);
  const fleet = ['taxi', 'sedan', 'bus', 'van', 'cab', 'sedan', 'taxi', 'bus'].map((k, i) => {
    const v = parkedVehicle(k, true);
    right.add(v);
    v.position.x = i % 2 === 0 ? -2 : 2;
    v.rotation.y = i % 2 === 0 ? pi : 0;
    return v;
  });
  return (t) => {
    drive(-6, t);
    fleet.forEach(
      (v, i) =>
        (v.position.z =
          21 - ((i * 11.8 + t * (8 + (i % 3))) % 86) * (i % 2 === 0 ? -1 : 1) + (i % 2 === 0 ? -86 : 0)),
    );
  };
}
