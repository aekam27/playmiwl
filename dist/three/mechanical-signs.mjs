import { group, block, ring, rounded, bar, glow, bake, rng, T, pi, tau } from './mesh.mjs';
import { spline, patch } from './surface.mjs';
import { lathe } from './cast.mjs';
import { brass, gold, ivory, navy, disc, oval, cut, lettering } from './sign-shop.mjs';

const sides = [-1, 1],
  smooth = T.MathUtils.smoothstep;

function rack(g, x, w, h) {
  const z = x ? 1.842 : 2.194,
    y = x ? 1.962 : 1.47;
  rounded(g, 0x211f3b, x, 0.5 + h / 2, z / 2 + 0.118, w, h, z, 0.206, 'paint');
  rounded(g, 0x7460a6, x, 0.5 + h / 2, z, w - 0.072, h - 0.063, 0.347, 0.15, 'metal');
  rounded(g, 0x282044, x, 0.5 + h / 2, z + 0.163, w - 0.41, h - 0.412, 0.163, 0.081);
  for (const s of sides) {
    for (const top of [0, 1])
      disc(g, gold, x + s * (w / 2 - 0.193), 0.711 + top * (h - 0.432), z + 0.191, 0.065, 0.036, 'metal');
    if (!x) rounded(g, brass, s * 1.251, 1.425, z + 0.35, 0.118, 0.91, 0.154, 0.055, 'metal');
  }
  const row = (k, base) => {
    block(g, 0x100d24, x, base, z + 0.243, w - 0.53, 0.305, 0.058);
    block(g, 0x39345f, x, base, z + 0.28, w - 0.586, 0.198, 0.047, 'paint');
    for (let i = 0; i < 3; i++) {
      const on = (i + k + Math.sign(x)) % 3 !== 0;
      disc(
        g,
        on ? (i === 1 ? 0xff8749 : 0xffd079) : 0x725476,
        x + (0.396 - 0.199 * i) * Math.sign(x || 1) * (x ? 1 : 2),
        base,
        z + 0.334,
        0.056,
        0.046,
        'light',
      );
    }
  };
  for (let k = 0; k < (x ? 5 : 2); k++) row(k, h + 0.04 - k * 0.37);
  if (x) row(6, 0.982);
  disc(g, navy, x, y, z + 0.275, 0.681, 0.109);
  ring(g, 0xb38982, x, y, z + 0.366, 0.633, 0.042, 'metal');
  const fan = group(g, x, y, z + 0.383);
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6;
    const blade = oval(
      fan,
      0x9689cb,
      0.36 * Math.cos(a),
      0.36 * Math.sin(a),
      0,
      0.272,
      0.109,
      0.061,
      'paint',
    );
    blade.rotation.z = a + 0.381;
  }
  bake(fan, false, false);
  for (const s of sides)
    bar(g, brass, [x - 0.466, y - s * 0.466, z + 0.48], [x + 0.466, y + s * 0.466, z + 0.48], 0.028);
  disc(g, gold, x, y, z + 0.509, 0.14, 0.089, 'metal');
  return fan;
}

export function* servers(g) {
  const fans = [rack(g, 0, 3.532, 4.462)];
  rounded(g, 0x062932, 0, 3.302, 2.512, 3.042, 1.186, 0.212, 0.097);
  lettering(g, 'ALL GOOD', 0, 3.306, 2.632, 2.926, 1.016, '#99ffb2', '#0c3432');
  for (const s of sides) {
    yield;
    fans.push(rack(g, s * 2.97, 2.313, 3.886));
    block(g, brass, s * 2.893, 0.816, 2.202, 0.698, 0.177, 0.344, 'metal');
    for (const k of [0, 1]) {
      const u = 4.532 + 0.193 * k;
      spline(
        g,
        k ? 0xff7829 : navy,
        'paint',
        [
          [s * 3.051, 4.077, 0.89],
          [s * u, 3.802, 1.248],
          [s * u, 1.493, 1.61],
          [s * 3.844, 0.189, 1.88],
          [s * (2.724 + 0.332 * k), 0.341, 2.142],
          [s * (2.724 + 0.332 * k), 0.833, 2.202],
        ],
        0.106,
        22,
        8,
      );
    }
    block(g, brass, s * 4.653, 2.193, 1.557, 0.508, 0.196, 0.425, 'metal');
    bar(g, navy, [s * 2.667, 3.837, 0.651], [s * 0.585, 5.697, 0.651], 0.175);
  }
  yield;
  const check = [
    [-1.876, 5.55],
    [-1.315, 6.093],
    [-0.472, 5.288],
    [1.49, 7.129],
    [2.042, 6.55],
    [-0.476, 4.246],
  ];
  cut(g, navy, check, 1.584, 1.34, 0.158, 'paint');
  cut(g, brass, check, 2.303, 0.252, 0.095, 'metal');
  cut(g, 0x67ffa9, check, 2.536, 0.067, 0.011, 'light');
  glow(g, 0.661, 5.963, 2.649, 0x38fa98, 3.39, 0.215);
  yield;
  const puffs = Array.from({ length: 5 }, () => {
    const puff = group(g);
    oval(puff, 0x796780, 0, 0, 0, 0.45, 0.413, 0.41);
    oval(puff, 0x544969, -0.226, -0.098, 0.044, 0.304, 0.291, 0.253);
    oval(puff, 0xb794ac, 0.14, 0.132, 0.121, 0.228, 0.247, 0.185);
    return bake(puff, false, false);
  });
  const spark = group(g, 3.28, 4.311, 1.418);
  for (let i = -2; i <= 2; i++)
    bar(
      spark,
      i % 2 ? 0xff8026 : ivory,
      [0.149 * i, 0.178, 0],
      [0.443 * i, 1.03 - 0.117 * i * i, 0],
      0.052,
      0.009,
      'light',
    );
  glow(spark, 0, 0.137, 0, 0xff9a3c, 1.457, 0.732);
  bake(spark, false, false);
  return (m, t) => {
    const phase = t % 5.1,
      wobble = smooth(phase, 1, 1.72) * (1 - smooth(phase, 1.72, 2.06));
    fans[0].rotation.z = -4.1 * t;
    fans[1].rotation.z = 5.2 * t;
    // Whole turns on either side of the stall keep the restart continuous.
    fans[2].rotation.z = tau * (Math.min(phase / 1.94, 1) * 2 + smooth(phase, 3.694, 5.1));
    fans[2].position.x = 2.97 + 0.096 * wobble * Math.sin(phase * 47);
    spark.visible = phase > 1.68 && phase < 1.968;
    spark.scale.setScalar(0.003 + Math.sin(pi * smooth(phase, 1.68, 1.968)));
    for (const [i, puff] of puffs.entries()) {
      const u = (phase - 1.746 - i * 0.238) / 2.283;
      puff.visible = u > 0 && u < 1;
      if (!puff.visible) continue;
      puff.position.set(3.28 + 0.32 * Math.sin(6 * u) + u * 0.649, 4.333 + 3.363 * u, 1.214 + 0.264 * u);
      puff.scale.setScalar(Math.sin(u * pi) * (0.67 + 0.98 * u));
    }
  };
}

// Two equal links, each pivoting about its first pin. The stamp stays
// square to the paper even as the elbow folds on the downstroke.
const reach = 2.71;
function link(g, z) {
  const arm = group(g, 0, 0, z);
  rounded(arm, brass, reach / 2, 0, 0, reach, 0.47, 0.36, 0.104, 'metal');
  block(arm, navy, reach / 2, 0, 0.184, reach - 0.1, 0.26, 0.041);
  for (const x of [0, reach]) {
    disc(arm, brass, x, 0, 0, 0.366, 0.453, 'metal');
    disc(arm, navy, x, 0, 0.216, 0.246, 0.138);
    disc(arm, gold, x, 0, 0.31, 0.126, 0.123, 'metal');
  }
  return bake(arm, false, false);
}
export function* approval(g) {
  const random = rng(742);
  block(g, navy, -3.51, 2.081, 0.739, 1.121, 4.159, 1.182);
  rounded(g, brass, -3.51, 2.799, 1.262, 0.865, 3.008, 0.577, 0.094, 'metal');
  for (let j = 0; j < 6; j++) disc(g, navy, -3.51, 1.637 + j * 0.469, 1.567, 0.101, 0.113);
  const left = link(g, 1.716),
    right = link(g, 1.211);
  yield;
  const pile = group(g, 0.49, 0, 0.038);
  for (let i = 0; i < 21; i++) {
    const page = block(
      pile,
      [0xffe3ad, 0xd5a069, 0xffefce][i % 3],
      0.18 * (random() - 0.5),
      0.062 + i * 0.115,
      1.411,
      6.09 + 0.26 * random(),
      0.113,
      2.636,
    );
    page.rotation.y = 0.072 * (random() - 0.5);
    page.rotation.z = 0.014 * (random() - 0.5);
  }
  const sheet = group(pile, 0, 2.31, 2.854);
  // Rolled lower edge and clip hold the decision in front of the stack.
  block(sheet, ivory, 0, -0.936, 0, 5.46, 1.916, 0.092);
  patch(sheet, ivory, 'wood', 12, 6, (u, v) => [
    (u - 0.5) * 5.46,
    -2.18 + 0.29 * v + 0.06 * Math.sin(10 * u) * (1 - v),
    0.046 + 0.159 * (1 - v) ** 2,
  ]);
  lettering(sheet, 'PENDING', 0, -1.043, 0.062, 4.91, 1.025, '#bc241a', '#ffefce', true).rotation.z = 0.117;
  rounded(sheet, navy, 0, -0.067, 0.051, 0.978, 0.532, 0.274, 0.062);
  for (const s of sides) block(sheet, brass, s * 0.46, -0.066, 0.201, 0.05, 0.561, 0.052, 'metal');
  spline(
    sheet,
    brass,
    'metal',
    [
      [-0.28, -0.18, 0.221],
      [-0.24, 0.389, 0.254],
      [0, 0.525, 0.258],
      [0.24, 0.389, 0.254],
      [0.28, -0.18, 0.221],
    ],
    0.043,
  );
  bake(sheet, false, false);
  bake(pile, false, false);
  yield;
  const stamp = group(g, 0.49, 0, 1.74);
  rounded(stamp, 0x831f22, 0, 0.095, 0, 4.34, 0.193, 1.383, 0.09);
  rounded(stamp, brass, 0, 0.406, 0, 4.551, 0.562, 1.639, 0.146, 'metal');
  block(stamp, gold, 0, 0.628, 0.824, 4.223, 0.061, 0.054, 'light');
  for (const s of sides) disc(stamp, navy, s * 1.863, 0.369, 0.825, 0.073, 0.047);
  lathe(
    stamp,
    brass,
    [
      [0.62, 0.8],
      [0.83, 0.73],
      [0.86, 0.549],
      [1.23, 0.55],
      [1.285, 0.44],
    ],
    'metal',
    28,
  );
  lathe(
    stamp,
    0xc02a22,
    [
      [1.2, 0.585],
      [1.32, 0.502],
      [1.681, 0.529],
      [2.19, 0.857],
      [2.462, 0.93],
      [2.701, 0.91],
      [2.977, 0.714],
      [3.112, 0.462],
      [3.22, 0],
    ],
    'paint',
    32,
  );
  ring(stamp, gold, 0, 1.214, 0, 0.575, 0.067, 'metal').rotation.x = pi / 2;
  disc(stamp, navy, 0, 0.946, 0.39, 0.287, 0.409);
  disc(stamp, gold, 0, 0.946, 0.619, 0.188, 0.11, 'metal');
  bake(stamp, false, false);
  yield;
  const ticks = group(g, 0.49, 2.33, 2.53);
  for (const s of sides)
    for (let i = 0; i < 3; i++)
      bar(
        ticks,
        i % 2 ? ivory : 0xffaf30,
        [s * (2.683 + i * 0.194), 0.62 - i * 0.231, 0],
        [s * (3.024 + i * 0.509), 1.59 - i * 0.539, 0],
        0.079,
        0.014,
        'light',
      );
  bake(ticks, false, false);
  let last = -1;
  return (m, t, moon, audible) => {
    const phase = t % 3.8,
      delta = phase - 1.33;
    const strike = smooth(phase, 0.958, 1.33) - smooth(phase, 1.682, 2.916);
    const hit = delta > 0 ? Math.sin(27 * delta) * Math.exp(-7.7 * delta) : 0;
    const lift = 1.424 * (1 - strike) + 0.277 * smooth(phase, 0.38, 0.95) * (1 - smooth(phase, 0.95, 1.33));
    pile.scale.y = 1 - 0.063 * hit;
    sheet.rotation.x = -0.117 - 0.219 * hit;
    ticks.visible = delta >= 0 && delta < 0.32;
    ticks.position.y = 2.33 + Math.max(0, delta) * 0.687;
    stamp.position.y = pile.scale.y * 2.423 + lift;
    const dx = 4,
      dy = stamp.position.y + 0.946 - 3.86;
    const a = Math.atan2(dy, dx),
      bend = Math.acos(Math.hypot(dx, dy) / (2 * reach));
    left.position.set(-3.51, 3.86, 1.716);
    left.rotation.z = a + bend;
    right.position.set(-3.51 + reach * Math.cos(a + bend), 3.86 + reach * Math.sin(a + bend), 1.211);
    right.rotation.z = a - bend;
    if (audible && last >= 0 && last < 1.33 && delta >= 0 && delta < 0.16) m.events.push(['stamp']);
    last = audible ? phase : -1;
  };
}
