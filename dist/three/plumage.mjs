import { T, pi, tau, rng, bake, group, ball, rounded, damp, compact, lean, software } from './mesh.mjs';
import { texture, drawMesh } from './surface.mjs';
import { sides, form, pipe } from './cast.mjs';

const V = T.Vector3,
  amber = 0xf8841f,
  flame = 0xf36a0c;

// Fine barbs fan away from the shaft. Only the fibre grain is painted.
// Each feather has its own curved spine, tapered edges and rounded underside.
let barbMap;
function fibres() {
  return (barbMap ??= texture(192, 384, (c, w, h) => {
    const random = rng(5567);
    const light = c.createLinearGradient(0, 0, 0, h);
    light.addColorStop(0, '#dca585');
    light.addColorStop(0.24, '#ecbb9c');
    light.addColorStop(0.63, '#ffebd5');
    light.addColorStop(1, '#ffcb93');
    c.fillStyle = light;
    c.fillRect(0, 0, w, h);
    for (const s of sides)
      for (let i = 0; i < 1650; i++) {
        const x = 96 + s * random() * 101,
          y = random() * 560 - 44;
        const d = (151 - y * 0.157) * (0.36 + 0.77 * random());
        c.lineWidth = 0.4 + random() * 1.83;
        c.strokeStyle = i % 3 ? 'rgba(255,249,227,.41)' : 'rgba(86,34,20,.32)';
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + s * 16, y - 0.26 * d, x + s * (17 + 24 * random()), y - d);
        c.stroke();
      }
  }));
}
// Combine a whole feather tract into a single indexed mesh per moving joint.
export class Plumes {
  constructor() {
    this.position = [];
    this.uv = [];
    this.index = [];
    this.colors = [];
  }
  add(tint, axis, pts, width, thick, pointed = false, steps = 8) {
    const line = new T.CatmullRomCurve3(pts.map((p) => new V(...p)));
    const color = new T.Color(tint);
    const start = this.position.length / 3;
    const sections = software ? 3 : lean ? 4 : compact ? 5 : 8;
    if (lean) steps = Math.max(3, Math.ceil(steps * 0.37));
    else if (compact) steps = Math.max(4, Math.ceil(steps * 0.57));
    const wide = new V(...axis).normalize(),
      normal = new V(),
      cross = new V(),
      point = new V();
    for (let j = 0; j <= steps; j++) {
      const f = j / steps;
      const t = 0.5 - 0.5 * Math.cos(pi * f);
      const center = line.getPoint(t);
      const forward = line.getTangent(t);
      normal.crossVectors(forward, wide).normalize();
      cross.crossVectors(normal, forward);
      wide.copy(cross);
      const r = Math.sin(pi * Math.pow(t, pointed ? 0.82 : 1.02)) ** (pointed ? 0.88 : 0.81);
      const shine = 0.72 + 0.54 * t;
      for (let k = 0; k < sections; k++) {
        const a = (k * tau) / sections,
          across = Math.cos(a),
          up = Math.sin(a);
        point
          .copy(center)
          .addScaledVector(cross, r * width * across)
          .addScaledVector(normal, r * thick * up);
        this.position.push(point.x, point.y, point.z);
        this.uv.push(0.5 + 0.494 * across, 1 - t);
        this.colors.push(color.r * shine, color.g * shine, color.b * shine);
        if (j === steps) continue;
        const i = start + j * sections + k,
          next = start + j * sections + ((k + 1) % sections);
        this.index.push(i, next, i + sections, next, next + sections, i + sections);
      }
    }
  }
  build(parent, centre) {
    const geo = new T.BufferGeometry();
    for (const [name, data, n] of [
      ['position', this.position, 3],
      ['uv', this.uv, 2],
      ['color', this.colors, 3],
    ])
      geo.setAttribute(name, new T.Float32BufferAttribute(data, n));
    geo.setIndex(this.index);
    geo.computeVertexNormals();
    // Blend the normals of the short undercoat with the round body. This
    // keeps broad highlights continuous across the rows of tiny barbs.
    if (centre !== undefined) {
      const { position, normal } = geo.attributes;
      const up = new V(),
        n = new V();
      for (let i = 0; i < position.count; i++) {
        up.fromBufferAttribute(position, i);
        up.y = (up.y - centre) * 1.22;
        up.normalize();
        n.fromBufferAttribute(normal, i).lerp(up, 0.42).normalize();
        normal.setXYZ(i, n.x, n.y, n.z);
      }
    }
    const map = fibres();
    if (lean) return drawMesh(parent, geo, new T.MeshLambertMaterial({ map, vertexColors: true }));
    return drawMesh(
      parent,
      geo,
      new T.MeshStandardMaterial({
        map,
        vertexColors: true,
        bumpMap: map,
        bumpScale: 0.006,
        roughness: 0.88,
        emissive: 0x421203,
        emissiveIntensity: 0.42,
      }),
    );
  }
}

// Each pilot has its own joints but the same seeded feather surfaces.
// Keep only immutable geometries and materials here, never a scene node.
const coats = new Map();
// Overlap successive rows down the head and chest. The small offsets in the
// rows and the changing growth direction prevent a visible seam at the back.
export function plumage(g, head, helmet = false) {
  const key = head ? (helmet ? 'pilot' : 'head') : 'chest';
  const coat = coats.get(key);
  if (coat) {
    return drawMesh(g, coat.geometry, coat.material);
  }
  const rand = rng(head ? 704 : 496);
  const feathers = new Plumes();
  const w = head ? 0.505 : 0.43,
    h = head ? 0.419 : 0.344,
    d = head ? 0.45 : 0.414;
  const y = head ? 0 : 0.482;
  const strand = rng(177);
  const xyz = (a, b, offset) => [
    (w + offset) * Math.cos(b) * Math.sin(a),
    y + (h + offset) * Math.sin(b),
    (d + offset) * Math.cos(b) * Math.cos(a),
  ];
  const tones = [0xff9228, 0xff8c23, 0xff770e, 0xf47d14, 0xff9123, 0xff7112];
  for (let i = 0; i < 8; i++) {
    const b = 1.352 - i * 0.305;
    const count = Math.round((head ? 34 : 31) * Math.cos(0.79 * b) * (software ? 0.68 : 1));
    if (helmet && b > 0.22) continue;
    for (let j = 0; j < count; j++) {
      const a = tau * ((j + (i % 2 ? 0.46 : 0) + rand() * 0.27) / count);
      const lat = b + rand() * 0.156;
      const front = Math.cos(a);
      if (head && front > 0.44 && b < 0.95) continue;
      const light = !head && front > 0.81 && b > 0.12 && rand() > 0.56;
      const col = light ? (rand() > 0.39 ? 0xffb446 : 0xffc371) : tones[Math.floor(rand() * tones.length)];
      const sway = (rand() - 0.5) * 0.153 + Math.sin(a) * (head ? 0.195 : 0.111);
      const length = (head ? 0.521 : 0.425) + rand() * 0.198;
      const axis = [Math.cos(a), 0, -Math.sin(a)];
      const curl = 0.043 + rand() * 0.024;
      const tip = xyz(a + sway, lat - length, curl);
      tip[1] -= 0.018;
      feathers.add(
        col,
        axis,
        [
          xyz(a, lat, -0.044),
          xyz(a + sway * 0.34, lat - length * 0.35, 0.017),
          xyz(a + sway * 0.65, lat - length * 0.714, curl * 0.717),
          tip,
        ],
        (0.052 + 0.026 * rand()) * (head ? 1.06 : 0.97),
        0.016 + 0.009 * rand(),
        false,
        8,
      );
    }
  }
  // The long swept locks at the temples and the crown break up the outline.
  if (head && !helmet) {
    for (const s of sides) {
      for (let j = 0; j < 15; j++) {
        const a = 0.921 + j * 0.094;
        for (let k = 0; k < 2; k++) {
          const b = 0.631 + rand() * 0.241 - k * 0.342;
          const start = xyz(s * a, b, 0.014);
          const tip = xyz(s * (a + 0.617), b - 0.437, 0.11);
          tip[1] += 0.033 + rand() * 0.097;
          feathers.add(
            j % 3 ? flame : amber,
            [Math.cos(a), 0.2, -s * Math.sin(a)],
            [start, xyz(s * (a + 0.174), b - 0.093, 0.056), xyz(s * (a + 0.427), b - 0.343, 0.082), tip],
            0.044 + rand() * 0.027,
            0.026,
            true,
            11,
          );
        }
      }
      for (let i = 0; i < 6; i++) {
        const t = i / 5;
        feathers.add(
          i % 2 ? 0xff8c19 : 0xff7618,
          [0, 0.91, 0.61],
          [
            [s * 0.013, 0.232, 0.373 - 0.069 * i],
            [s * 0.116, 0.372 + 0.082 * t, 0.262 - 0.06 * i],
            [s * 0.309, 0.372 + 0.082 * t, 0.132 - 0.083 * i],
            [s * (0.394 + 0.153 * rand()), 0.394 + 0.133 * t, 0.016 - 0.096 * i],
          ],
          0.045,
          0.029,
          true,
          12,
        );
        const width = 0.397 + 0.139 * strand();
        feathers.add(
          0xffa633,
          [0, 0.91, 0.61],
          [
            [s * 0.115, 0.323 + 0.08 * t, 0.26 - 0.06 * i],
            [s * 0.246, 0.402 + 0.089 * t, 0.201 - 0.08 * i],
            [s * (width - 0.045), 0.412 + 0.078 * t, 0.086 - 0.092 * i],
            [s * width, 0.439 + 0.114 * t, 0.018 - 0.096 * i],
          ],
          0.013,
          0.008,
          true,
          9,
        );
      }
    }
  }
  if (!head)
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.065;
      feathers.add(
        i % 2 ? amber : flame,
        [1, 0, 0],
        [
          [x, 0.374, -0.296],
          [x * 1.5, 0.348, -0.47],
          [x * 1.5, 0.228, -0.564],
          [x, 0.163 + i * i * 0.017, -0.592],
        ],
        0.081,
        0.039,
        false,
        9,
      );
    }
  const mesh = feathers.build(g, y);
  coats.set(key, { geometry: mesh.geometry, material: mesh.material });
  return mesh;
}

export function crest(g, helmet) {
  const hair = group(g, 0, helmet ? 0.407 : 0.227, helmet ? -0.134 : 0.264);
  const f = new Plumes();
  const locks = [
    [
      [0, 0, 0],
      [-0.085, 0.142, -0.023],
      [-0.264, 0.168, -0.175],
      [-0.405, 0.227, -0.289],
    ],
    [
      [0.013, 0, 0.004],
      [0.127, 0.147, -0.059],
      [0.282, 0.161, -0.204],
      [0.384, 0.261, -0.304],
    ],
    [
      [0.016, 0.046, -0.078],
      [0.074, 0.213, -0.119],
      [-0.006, 0.347, -0.253],
      [-0.117, 0.372, -0.395],
    ],
    [
      [-0.02, 0.036, 0.033],
      [-0.065, 0.238, -0.069],
      [-0.201, 0.293, -0.174],
      [-0.233, 0.398, -0.21],
    ],
    [
      [-0.041, 0.021, -0.154],
      [-0.137, 0.196, -0.296],
      [-0.338, 0.245, -0.432],
      [-0.417, 0.301, -0.49],
    ],
    [
      [0.009, 0.022, -0.094],
      [0.142, 0.229, -0.182],
      [0.172, 0.299, -0.263],
      [0.174, 0.324, -0.36],
    ],
    [
      [0.023, 0.063, -0.002],
      [0.081, 0.147, 0.021],
      [0.142, 0.194, -0.054],
      [0.222, 0.196, -0.11],
    ],
  ];
  locks.forEach((points, i) => {
    const axis = i === 2 || i === 5 ? [1, 0, 0.1] : [0.03, 0.36, 1];
    f.add(
      [0xff7a0b, 0xff9515, 0xff9217, 0xff7513, amber, 0xff8914, 0xff7212][i],
      axis,
      points,
      0.079,
      0.048,
      true,
      13,
    );
    // Sunlit wisps run over each larger lock.
    const pts = points.map(([x, y, z], j) => [x - 0.023 * j, y + 0.02 * j, z + 0.023]);
    f.add(0xffb034, axis, pts, 0.024, 0.013, true, 11);
    for (const s of sides) {
      const flyaway = points.map(([x, y, z], j) => [
        x + s * 0.031 * j,
        y + (j === 3 ? 0.019 * j : 0.055) * Math.sin(i + s * 2.28),
        z + 0.03 + 0.013 * Math.sin(i + 2 * j),
      ]);
      f.add(s < 0 ? 0xff9a23 : 0xffbd5a, axis, flyaway, 0.009, 0.006, true, 10);
    }
  });
  if (helmet) hair.scale.set(0.71, 0.68, 0.64);
  f.build(hair);
  return hair;
}

export function dressing(g) {
  const pad = group(g);
  rounded(pad, 0xd88755, 0, 0, 0, 0.224, 0.092, 0.021, 0.032);
  rounded(pad, 0xffc78c, 0, 0, 0.008, 0.217, 0.086, 0.016, 0.026);
  rounded(pad, 0xffd79b, 0, 0, 0.019, 0.085, 0.085, 0.012, 0.009);
  for (const s of sides)
    for (let i = 0; i < 2; i++)
      for (let j = -1; j < 2; j++)
        ball(pad, 0xa86a3d, s * (0.064 + 0.021 * i), j * 0.02, 0.016, 0.0051, 0.0051, 0.002);
  return bake(pad);
}

export function wing(body, side) {
  const socket = group(body, side * 0.429, 0.675, 0.143);
  socket.scale.x = side;
  const shoulder = group(socket);
  const hand = group(shoulder, 0.176, -0.013, 0.038);
  const wrist = group(hand, 0.31, 0, 0.046);
  const leading = new Plumes(),
    secondary = new Plumes(),
    primary = new Plumes();
  ball(shoulder, 0xf88119, 0.133, 0.032, -0.034, 0.211, 0.103, 0.192);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 6; i++) {
      const a = (i - 2.5) / 2.5;
      const z = a * 0.194 - 0.028;
      const rise = Math.sqrt(1 - 0.91 * a * a);
      const x = 0.067 * j - 0.033;
      leading.add(
        [0xffad27, 0xff9018, 0xff7d0c, 0xff8115][j],
        [0, 0, 1],
        [
          [x - 0.085, 0.031 * rise, z],
          [x + 0.037, 0.139 * rise, z + 0.007],
          [x + 0.137, 0.158 * rise, z - 0.023],
          [x + 0.233, 0.136 * rise, z - 0.047],
        ],
        0.068,
        0.037,
        false,
        9,
      );
    }
  for (let i = 0; i < 9; i++) {
    const u = i / 8,
      z = 0.125 - u * 0.429;
    secondary.add(
      i % 2 ? 0xff9223 : 0xffab28,
      [0, 0, 1],
      [
        [0.009, 0.039, z * 0.27],
        [0.136, 0.053, z * 0.72],
        [0.38 - u * 0.11, 0.036, z - 0.025],
        [0.519 - u * 0.209, -0.01, z - 0.114],
      ],
      0.088,
      0.052,
      false,
      9,
    );
    primary.add(
      i % 2 ? 0xff8f16 : 0xffae2c,
      [0, 0, 1],
      [
        [-0.154, -0.024, z * 0.29],
        [0.183, -0.022, z * 0.69],
        [0.481 - u * 0.255, -0.038, z - u * 0.088],
        [0.741 - u * 0.472, 0.026 + u * 0.033, z + 0.039 - u * 0.242],
      ],
      0.087,
      0.037,
      false,
      11,
    );
  }
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 7; i++) {
      const z = 0.115 - i * 0.061;
      secondary.add(
        i % 2 ? amber : flame,
        [0, 0, 1],
        [
          [0.069, 0.043, z * 0.56],
          [0.117 + 0.089 * j, 0.086, z * 0.697],
          [0.249 + 0.083 * j, 0.105, z],
          [0.358 + 0.087 * j - 0.023 * i, 0.086, z - 0.058],
        ],
        0.069,
        0.036,
        true,
        7,
      );
    }
  if (side === -1) {
    const pad = dressing(shoulder);
    pad.position.set(0.113, 0.179, 0.021);
    pad.rotation.set(-1.05, 0.14, 1.432, 'YXZ');
  }
  leading.build(shoulder);
  secondary.build(hand);
  primary.build(wrist);
  bake(shoulder);
  const tip = group(wrist, 0.695, 0.02, 0.145);
  let forearm = 0,
    primaries = 0;
  const animate = (open, pace, stride, beat, bank, dt) => {
    // The elbow follows the shoulder and the long primaries follow the
    // elbow. Flex the tips on recovery and spread them for the power stroke.
    forearm = damp(forearm, beat, 21, dt);
    primaries = damp(primaries, forearm, 16, dt);
    const recovery = Math.max(0, beat - primaries) * open;
    shoulder.rotation.order = 'ZXY';
    shoulder.rotation.z = -1.463 + 1.599 * open + beat * open * 0.611 + side * stride * pace * 0.235;
    shoulder.rotation.y = 0.245 * (1 - open) + 0.106 + pace * 0.238;
    shoulder.rotation.x = 0.206 + open * (0.112 + side * bank * 0.104);
    shoulder.rotation.z += side * bank * open * 0.114;
    hand.rotation.z = open * (forearm * 0.39 - beat * 0.17) - 0.121 * (1 - open);
    hand.rotation.y = (1 - open) * 0.39 + 0.109 + recovery * 0.44;
    wrist.rotation.y = (1 - open) * 0.492 + recovery * 0.55;
    wrist.rotation.x = open * (forearm - primaries) * 0.84;
    wrist.rotation.z = open * (primaries * 0.62 - forearm * 0.4 - 0.125) - recovery * 0.52;
    hand.scale.x = 0.503 + 0.497 * open;
    wrist.scale.x = 0.78 + 0.22 * open - recovery * 0.115;
  };
  return { tip, animate, shoulder, hand, wrist };
}

export function foot(parent) {
  const g = group(parent);
  ball(g, 0xc7590d, 0, 0.081, -0.027, 0.101, 0.112, 0.096);
  ball(g, 0xff951d, 0, 0.023, 0.018, 0.126, 0.075, 0.132);
  for (let i = -1; i <= 1; i++) {
    const toe = group(g, i * 0.077, 0.004, 0.081);
    toe.rotation.y = i * 0.179;
    ball(toe, 0xf28a19, 0, 0, 0, 0.054, 0.062, 0.117);
    for (const z of [0.027, 0.053])
      pipe(
        toe,
        0xcf6519,
        [
          [-0.045, 0.021, z],
          [0, 0.059 - z * 0.112, z],
          [0.045, 0.021, z],
        ],
        0.0036,
        'wood',
        7,
      );
    form(
      toe,
      0x432324,
      [
        [0, 0.002, 0.077],
        [0, -0.007, 0.117],
        [0, -0.031, 0.132],
        [0, -0.044, 0.119],
      ],
      [0.023, 0.019, 0.014, 0.002],
      1,
      'paint',
      6,
      7,
    );
    bake(toe);
  }
  return bake(g);
}
