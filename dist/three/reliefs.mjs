import { group, block, post, bar, rounded, ring, bake, pi, tau } from './mesh.mjs';
import { spline, patch } from './surface.mjs';
import { brass, gold, ivory, navy, disc, oval, cut, lettering } from './sign-shop.mjs';

const sides = [-1, 1],
  apricot = 0xff7a49,
  teal = 0x36daca,
  violet = 0xbf8bff;

function files(g) {
  for (const [i, text] of ['FINAL', 'FINAL 2', 'USE THIS ONE'].entries()) {
    const x = i * 0.182 - 0.182,
      y = 0.813 - i * 0.62,
      z = 0.113 + i * 0.139;
    const colour = [0xe8794c, 0xffb54d, 0xffdd86][i];
    rounded(g, colour, x, y - 0.508, z, 2.83, 1.112, 0.119, 0.055);
    rounded(g, colour, x - 0.401, y + 0.095, z, 2.028, 0.362, 0.109, 0.044);
    lettering(g, text, x - 0.412, y + 0.04, z + 0.071, 1.836, 0.393, '#192033', '#ffdc8b');
    if (i === 2) lettering(g, 'PIP', x + 0.903, y - 0.535, z + 0.072, 0.581, 0.369);
  }
}

function crescent(g, x, y, z, r) {
  const path = [];
  for (let i = 0; i <= 26; i++) {
    const a = (0.254 + (1.492 * i) / 26) * pi;
    path.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
  }
  for (let i = 1; i <= 18; i++) {
    const a = (1.603 - (1.206 * i) / 19) * pi;
    path.push([x + (0.454 + 0.793 * Math.cos(a)) * r, y + 0.774 * Math.sin(a) * r]);
  }
  cut(g, gold, path, z, 0.12, 0.014, 'light');
}
function sync(g) {
  crescent(g, -0.629, 0.511, 0.132, 0.766);
  ring(g, teal, 1.151, 0.007, 0.163, 0.336, 0.087, 'paint');
  post(g, teal, 0.62, -0.072, 0.317, 0.461, 0.588, 0.946, 24, 'paint').scale.z = 0.541;
  post(g, 0x633c38, 0.62, 0.401, 0.318, 0.529, 0.545, 0.031, 24).scale.z = 0.548;
  for (const x of [0.421, 0.786])
    spline(
      g,
      ivory,
      'light',
      [
        [x, 0.546, 0.32],
        [x - 0.06, 0.752, 0.32],
        [x + 0.038, 0.979, 0.321],
        [x, 1.179, 0.321],
      ],
      0.035,
    );
  lettering(g, 'QUICK SYNC', 0, -0.988, 0.202, 2.968, 0.501);
  // One warm meeting room over reception, only visible after sunset.
  const room = group(g, -0.016, 5.327, -0.199);
  block(room, 0xffc478, 0, 0, 0, 3.466, 2.424, 0.032, 'light');
  for (const x of [-1.74, 0, 1.74]) block(room, navy, x, 0, 0.091, 0.108, 2.532, 0.124);
  for (const s of sides) block(room, navy, 0, s * 1.24, 0.091, 3.561, 0.115, 0.126);
  for (const x of [-1.17, -0.596, 0.762, 1.23]) {
    oval(room, 0x754534, x, -0.319, 0.068, 0.147, 0.168, 0.042);
    oval(room, 0x754534, x, -0.732, 0.073, 0.238, 0.344, 0.041);
  }
  block(room, navy, 0, -0.975, 0.081, 3.377, 0.511, 0.067);
  bake(room, false, false);
  return (m, t, moon) => {
    room.visible = moon > 0.16;
  };
}
function pay(g) {
  block(g, brass, 0, 1.214, 0.232, 3.076, 0.122, 0.178, 'metal');
  for (const [x, r, label] of [
    [-0.591, 1, 'CTC'],
    [1.049, 0.507, 'IN HAND'],
  ]) {
    const y = -1.193 + r;
    const chain = y + 1.178 * r;
    block(g, gold, x, (1.214 + chain) / 2, 0.209, 0.066, 1.214 - chain, 0.067, 'metal');
    ring(g, brass, x, y + 1.079 * r, 0.204, 0.144 * r, 0.042 * r, 'metal');
    post(g, brass, x, y + 0.846 * r, 0.258, 0.873 * r, 0.283 * r, 0.326 * r, 6, 'metal').scale.z = 0.446;
    post(g, 0xffb854, x, y - 0.092 * r, 0.301, 0.521 * r, 0.714 * r, 1.547 * r, 6, 'light').scale.z =
      0.183 * r;
    post(g, brass, x, y - 0.878 * r, 0.317, 0.39 * r, 0.739 * r, 0.259 * r, 6, 'metal').scale.z = 0.47;
    for (const s of sides)
      bar(
        g,
        brass,
        [x + s * 0.467 * r, y - 0.822 * r, 0.467],
        [x + s * 0.637 * r, y + 0.679 * r, 0.467],
        0.044 * r,
      );
    lettering(g, label, x, y - 0.024 * r, 0.556, r === 1 ? 1.234 : 1.08, r === 1 ? 0.506 : 0.298);
  }
}
function budget(g) {
  const copper = 0xf48a52;
  for (let i = 0; i < 3; i++) {
    const h = [0.731, 1.217, 1.774][i];
    const x = -1.13 + 0.692 * i;
    block(g, copper, x, -1.205 + h * 0.5, 0.219, 0.439, h, 0.342, 'metal');
    block(g, 0xffba72, x, -1.24 + h, 0.232, 0.455, 0.086, 0.362, 'light');
  }
  block(g, copper, 0.946, -0.839, 0.201, 0.447, 0.722, 0.329, 'metal');
  block(g, navy, 0.946, 0.301, 0.124, 0.423, 1.389, 0.13);
  for (let j = 0; j < 6; j++)
    for (const s of sides)
      block(g, apricot, 0.946 + s * 0.209, -0.292 + j * 0.297, 0.246, 0.035, 0.166, 0.04, 'light');
  block(g, apricot, 0.946, 1.282, 0.241, 0.446, 0.051, 0.052, 'light');
  for (const s of sides) {
    bar(g, ivory, [0.531, 0.032, 0.5], [1.584, 0.033 + s * 0.44, 0.5], 0.119, 0.018, 'metal');
    bar(g, brass, [0.143, 0.033 - s * 0.221, 0.491], [0.527, 0.029, 0.51], 0.067);
    ring(g, 0xe84539, -0.023, 0.033 - s * 0.329, 0.529, 0.201, 0.069, 'paint');
  }
  disc(g, navy, 0.53, 0.031, 0.578, 0.086, 0.106);
}
function receipts(g) {
  for (const s of sides) {
    const x = s * 0.829;
    rounded(g, brass, x, 0.965, 0.144, 1.554, 0.433, 0.246, 0.089, 'metal');
    block(g, navy, x, 0.951, 0.267, 1.331, 0.16, 0.08);
    block(g, ivory, x, 0.043, 0.326, 1.266, 1.782, 0.077);
    patch(g, ivory, 'wood', 8, 12, (u, v) => [
      x + 1.266 * (u - 0.5),
      -0.843 - 0.348 * Math.sin((1 - v) * pi * 0.678),
      0.369 + 0.407 * (1 - v) ** 2,
    ]);
    lettering(g, 'ORIGINAL', x, 0.569, 0.371, 1.169, 0.308, '#b22826', '#ffefce', true);
    lettering(g, '# 0881', x, 0.23, 0.371, 1.153, 0.262, '#122137', '#ffefce');
    for (let i = 0; i < 4; i++) {
      block(g, navy, x - 0.163, -0.083 - i * 0.139, 0.367, 0.543, 0.03, 0.016);
      block(g, navy, x + 0.338, -0.083 - i * 0.139, 0.367, 0.178, 0.03, 0.016);
    }
  }
}
function queue(g) {
  const pts = [];
  for (let i = 0; i <= 42; i++) {
    const a = (i * tau) / 42;
    pts.push([1.091 * Math.sin(a), -0.347 + 0.367 * Math.sin(a * 2), 0.231 + 0.103 * Math.cos(a)]);
  }
  spline(
    g,
    violet,
    'paint',
    [
      [-1.089, 0.319, 0.256],
      [-1.48, -0.065, 0.279],
      [-1.35, -0.46, 0.251],
      ...pts.slice(31),
      ...pts.slice(1),
    ],
    0.071,
    58,
    7,
  );
  spline(
    g,
    violet,
    'paint',
    [
      [-1.12, 0.442, 0.219],
      [-0.73, 0.873, 0.27],
      [0, 0.972, 0.265],
      [0.74, 0.873, 0.27],
      [1.12, 0.442, 0.219],
    ],
    0.214,
  );
  for (const s of sides) {
    oval(g, violet, s * 1.046, 0.479, 0.276, 0.424, 0.274, 0.313, 'paint').rotation.z = s * 0.27;
    oval(g, navy, s * 1.002, 0.342, 0.293, 0.297, 0.157, 0.274).rotation.z = s * 0.27;
    bar(g, gold, [s * 1.292, 0.94, 0.15], [s * 1.428, 1.142, 0.15], 0.046, 0.02, 'light');
    bar(g, gold, [s * 1.434, 0.794, 0.15], [s * 1.657, 0.84, 0.15], 0.046, 0.02, 'light');
  }
  lettering(g, 'YOU’RE NEXT', 0, -1.123, 0.187, 2.886, 0.446);
}
function legal(g) {
  post(g, brass, 0, -0.044, 0.193, 0.103, 0.079, 2.263, 16, 'metal');
  post(g, brass, 0, -1.142, 0.211, 0.571, 0.339, 0.177, 16, 'metal').scale.z = 0.431;
  bar(g, gold, [-1.222, 1.127, 0.233], [1.222, 0.625, 0.233], 0.077, 0.077, 'metal');
  disc(g, brass, 0, 0.878, 0.328, 0.217, 0.128, 'metal');
  disc(g, ivory, 0, 0.878, 0.421, 0.099, 0.089, 'light');
  for (const s of sides) {
    const x = 1.069 * s,
      y = -0.542 - s * 0.216;
    for (const a of sides) bar(g, gold, [x, y + 1.395, 0.252], [x + a * 0.528, y, 0.341], 0.024);
    cut(
      g,
      brass,
      [
        [x - 0.584, y],
        [x - 0.33, y - 0.231],
        [x + 0.33, y - 0.231],
        [x + 0.584, y],
      ],
      0.351,
      0.18,
      0.021,
      'metal',
    );
    if (s === 1) {
      rounded(g, 0xb35a33, x, y + 0.317, 0.421, 0.874, 0.621, 0.279, 0.069);
      ring(g, brass, x, y + 0.621, 0.411, 0.167, 0.04, 'metal');
      block(g, gold, x, y + 0.394, 0.566, 0.873, 0.057, 0.031, 'light');
      block(g, brass, x, y + 0.302, 0.594, 0.167, 0.21, 0.044, 'metal');
    } else {
      block(g, ivory, x, y + 0.366, 0.411, 0.487, 0.679, 0.077).rotation.z = -0.149;
      for (let k = 0; k < 3; k++)
        block(g, navy, x, y + 0.219 + k * 0.14, 0.478, 0.271, 0.037, 0.019).rotation.z = -0.149;
      disc(g, apricot, x + 0.134, y + 0.117, 0.478, 0.071, 0.028);
    }
  }
}
function nightCrew(g) {
  crescent(g, 0, 0.582, 0.129, 0.527);
  for (const s of sides) {
    bar(g, 0xdfe8f8, [s * 0.565, -0.167, 0.163], [s * 1.117, 0.693, 0.161], 0.092, 0.121, 'metal');
    ring(g, ivory, 0.575 * s, -0.106, 0.183, 0.163, 0.071, 'metal', 16);
    for (const a of sides)
      bar(
        g,
        ivory,
        [s * 1.111, 0.636, 0.162],
        [s * 1.388 + a * 0.194, 1.018 - 0.121 * a * s, 0.161],
        0.118,
        0.087,
        'metal',
      );
    ring(g, brass, 0.957 * s, -0.589, 0.189, 0.098, 0.028, 'metal', 16);
  }
  block(g, brass, 0, -0.441, 0.134, 2.956, 0.077, 0.163, 'metal');
  for (const [i, c] of [teal, apricot, violet].entries()) {
    const x = (i - 1) * 0.957;
    rounded(g, c, x, -0.943, 0.247, 0.731, 0.446, 0.342, 0.071, 'paint');
    block(g, ivory, x, -0.844, 0.422, 0.748, 0.066, 0.051);
    block(g, brass, x, -0.937, 0.471, 0.131, 0.204, 0.043, 'metal');
  }
  block(g, brass, 0, -1.217, 0.263, 3.066, 0.097, 0.486, 'metal');
}
function lastCall(g) {
  disc(g, brass, -0.312, 0.257, 0.204, 1.135, 0.292, 'metal');
  disc(g, ivory, -0.312, 0.257, 0.371, 1.022, 0.085, 'light');
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12;
    block(
      g,
      navy,
      -0.312 + 0.847 * Math.sin(a),
      0.257 + 0.847 * Math.cos(a),
      0.429,
      0.061,
      0.158,
      0.041,
    ).rotation.z = -a;
  }
  for (const [a, r] of [
    [-0.108, 0.804],
    [1.047, 0.598],
  ])
    bar(
      g,
      navy,
      [-0.312, 0.257, 0.441],
      [-0.312 + r * Math.sin(a), 0.257 + r * Math.cos(a), 0.441],
      0.061,
      0.035,
    );
  disc(g, apricot, -0.312, 0.257, 0.482, 0.103, 0.087);
  lettering(g, 'LAST CALL', -0.312, -1.152, 0.162, 2.01, 0.44);
  rounded(g, teal, 1.068, -0.52, 0.443, 1.16, 0.676, 0.296, 0.096, 'paint');
  for (const s of sides) {
    disc(g, navy, 1.068 + s * 0.367, -0.821, 0.521, 0.155, 0.149);
    disc(g, gold, 1.068 + s * 0.367, -0.821, 0.611, 0.077, 0.066, 'metal');
  }
  for (let j = -1; j <= 1; j++) block(g, navy, 1.068 + 0.331 * j, -0.403, 0.618, 0.27, 0.293, 0.088);
  for (let i = 0; i < 2; i++)
    block(g, gold, 0.152 - i * 0.127, -0.502 - i * 0.184, 0.568, 0.413 + i * 0.174, 0.045, 0.031, 'light');
}
const designs = {
  'Backup Vault': files,
  Meridian: sync,
  'Lantern House': pay,
  'Aster Works': budget,
  'The Ledger': receipts,
  'Signal Point': queue,
  'Harbour Hall': legal,
  Southbank: nightCrew,
  'Civic Tower': lastCall,
};

export function relief(parent, b) {
  const g = group(parent, 6.027, 3.567, 0.432);
  rounded(g, brass, 0, 0, -0.168, 3.817, 3.34, 0.231, 0.108, 'metal');
  rounded(g, navy, 0, 0, -0.072, 3.708, 3.217, 0.125, 0.058, 'paint');
  for (const s of sides) {
    block(g, b.colour, 0, 1.521 * s, 0.018, 3.289, 0.032, 0.037, 'light');
    for (const a of sides) disc(g, gold, s * 1.727, a * 1.419, 0.018, 0.049, 0.068);
  }
  const update = designs[b.building]?.(g);
  bake(g, false, false);
  return update;
}
