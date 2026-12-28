import { group, block, rounded, ring, post, bar, glow, bake, T } from './mesh.mjs';
import { reports } from '../presentation.mjs';
import { brass, gold, ivory, navy, oval, disc, lettering } from './sign-shop.mjs';

const teal = 0x087977,
  onyx = 0x261827,
  sides = [-1, 1];
const full = reports.shuttle.values.reduce((sum, check) => sum + parseInt(check, 10), 0) + ' RIDERS';

// Faces sit in staggered rows behind the sill. The whole row moves as
// one piece, except the paw that's slowly slipping down the windscreen.
function commuter(g, x, y, z, fur, kind, tilt) {
  const bunny = kind === 'rabbit',
    stag = kind === 'stag',
    owl = kind === 'owl',
    striped = kind === 'badger',
    glasses = owl || stag || kind === 'bear',
    awake = kind === 'fox' || bunny || owl;
  oval(g, fur, x, y, z, 0.68, 0.64, 0.46);
  for (const s of sides) {
    if (stag) {
      bar(g, brass, [x + s * 0.34, y + 0.34, z], [x + s * 0.65, y + 0.83, z], 0.071, 0.028);
      bar(g, brass, [x + s * 0.51, y + 0.61, z], [x + s * 0.41, y + 0.86, z], 0.05, 0.018);
    }
    if (bunny) {
      for (const a of [0, 1])
        oval(
          g,
          a ? 0xf89494 : fur,
          x + 0.33 * s,
          y + 0.64,
          z + a * 0.13,
          0.187 - a * 0.094,
          0.57 - a * 0.13,
          0.15 - a * 0.082,
        ).rotation.z = -0.34 * s;
    } else if (kind === 'bear' || stag) {
      oval(g, fur, x + 0.54 * s, y + 0.4, z, 0.23, 0.22, 0.15);
      oval(g, 0x884e43, x + 0.54 * s, y + 0.4, z + 0.089, 0.143, 0.14, 0.094);
    } else {
      for (const a of [0, 1])
        bar(
          g,
          a ? 0xc4775e : fur,
          [x + 0.38 * s, y + 0.34, z + a * 0.18],
          [x + 0.67 * s, y + 0.77 - a * 0.09, z + a * 0.095],
          0.28 - a * 0.16,
          0.025,
        );
    }
    const cx = x + s * 0.245,
      cy = y + 0.073 + tilt * s;
    oval(g, striped ? 0x453541 : ivory, cx, cy, z + 0.343, 0.302, 0.278, 0.118).rotation.z = -s * 0.26;
    if (awake) {
      oval(g, onyx, cx + 0.041, cy, z + 0.458, 0.09, 0.134, 0.045);
      oval(g, ivory, cx + 0.061, cy + 0.059, z + 0.502, 0.033);
    } else {
      oval(g, striped ? ivory : onyx, cx, cy - 0.053, z + 0.47, 0.151, 0.034, 0.03).rotation.z = s * 0.24;
    }
    if (glasses || striped) ring(g, striped ? gold : onyx, cx, cy, z + 0.468, 0.233, 0.029, 'wood', 16);
    bar(
      g,
      onyx,
      [cx - s * 0.09, cy + 0.193, z + 0.438],
      [cx + s * 0.094, cy + 0.231 - s * tilt, z + 0.388],
      0.046,
      0.021,
    );
    if (!owl) oval(g, ivory, x + s * 0.106, y - 0.138, z + 0.397, 0.157, 0.121, 0.12);
  }
  oval(g, owl ? gold : onyx, x, y - 0.062, z + 0.528, 0.117, owl ? 0.14 : 0.084, 0.082);
  if (!owl) {
    oval(g, onyx, x, y - 0.316, z + 0.41, 0.128, 0.139, 0.06);
    oval(g, 0xfb7c6e, x, y - 0.376, z + 0.461, 0.079, 0.053, 0.024);
  }
}

export function* shuttleSign(g) {
  const body = group(g);
  for (const s of sides) {
    rounded(g, navy, 2.62 * s, 0.61, 0.94, 1, 1.18, 1.3, 0.29);
    block(g, brass, s * 2.62, 0.26, 0.91, 1.23, 0.15, 1.58, 'metal');
    bar(g, brass, [s * 2.62, 0.04, 0.32], [s * 2.62, 0.61, 1.93], 0.12, 0.12, 'metal');
  }
  rounded(body, teal, 0, 2.94, 1.08, 7.08, 4.92, 1.9, 0.49, 'paint');
  rounded(body, 0xffd793, 0, 4.03, 1.15, 7.1, 3.82, 1.97, 0.5, 'paint');
  rounded(body, brass, 0, 3.46, 1.22, 6.82, 3.23, 2.01, 0.39, 'metal');
  rounded(body, navy, 0, 3.46, 1.32, 6.66, 3.08, 1.94, 0.37);
  // Recess the glass and riders behind a raised frame.
  rounded(body, 0x1b334a, 0, 3.47, 1.85, 6.49, 2.88, 0.96, 0.31);
  const back = group(body, 0, 0, 2.394),
    front = group(body, 0, 0, 2.556);
  yield;
  for (const x of [-2.34, -0.8, 0.78, 2.31]) {
    oval(back, x > 0 ? 0x79605e : 0x566889, x, 2.86, -0.031, 0.779, 0.826, 0.321);
    for (const s of sides)
      block(back, ivory, x + 0.139 * s, 3.34, 0.264, 0.319, 0.225, 0.072).rotation.z = s * 0.441;
    post(back, 0xce493f, x, 3.16, 0.301, 0.094, 0.062, 0.399, 6);
  }
  commuter(back, -2.34, 3.94, 0, 0xbb7443, 'bear', 0.038);
  commuter(back, -0.8, 3.94, 0, 0xef6528, 'fox', -0.047);
  commuter(back, 0.78, 3.94, 0, 0xca8653, 'stag', 0.033);
  commuter(back, 2.31, 3.94, 0, 0x956046, 'owl', -0.037);
  bake(back, false, false);
  yield;
  commuter(front, -1.65, 2.939, 0, 0x924842, 'cat', 0.069);
  commuter(front, 0, 2.91, 0, 0xb7b9b4, 'badger', -0.03);
  commuter(front, 1.66, 2.921, 0, 0xffd5bb, 'rabbit', 0.047);
  for (const s of [-1, 0, 1]) {
    const x = s * 1.66;
    oval(front, 0x405782, x, 2.267, -0.01, 0.826, 0.413, 0.392);
    for (const a of sides)
      block(front, ivory, x + 0.165 * a, 2.39, 0.297, 0.36, 0.187, 0.058).rotation.z = a * 0.51;
    post(front, 0xd34843, x, 2.348, 0.298, 0.086, 0.071, 0.227, 5);
  }
  bake(front, false, false);
  yield;
  const hand = group(body, 0.782, 3.13, 3.097);
  oval(hand, 0xd09063, 0, 0, 0, 0.225, 0.21, 0.071);
  oval(hand, 0x925345, 0, -0.02, 0.064, 0.117, 0.097, 0.032);
  for (let i = -2; i <= 2; i++)
    oval(hand, 0xedac79, i * 0.119, 0.235 - i * i * 0.038, 0, 0.067, 0.125, 0.082).rotation.z = -i * 0.41;
  bake(hand, false, false);
  // One lightly tinted pane over the passengers, with a glint along its edge.
  const pane = new T.Mesh(
    new T.PlaneGeometry(6.405, 2.42),
    new T.MeshBasicMaterial({
      color: 0x83d6ff,
      transparent: true,
      opacity: 0.073,
      depthWrite: false,
    }),
  );
  pane.position.set(0, 3.579, 3.203);
  body.add(pane);
  for (const y of [3.779, 4.12])
    block(body, 0xb9edf3, -2.996, y, 3.216, 0.253, 0.047, 0.018, 'light').rotation.z = 0.641;
  // Rolled sides, window moulding and a cream V across the nose.
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const z = 0.48 + i * 0.59;
      rounded(body, navy, 3.555 * s, 3.52, z, 0.075, 2.4, 0.48, 0.037, 'window');
    }
    rounded(body, teal, s * 3.35, 3.525, 2.29, 0.39, 3.523, 1.35, 0.18, 'paint');
    for (const y of [2.67, 3.35, 4.03, 4.59]) disc(body, brass, s * 3.357, y, 2.976, 0.044, 0.048, 'metal');
    block(body, brass, 3.232 * s, 3.508, 2.963, 0.076, 3.11, 0.048, 'metal');
    bar(body, navy, [3.34 * s, 4.41, 2.56], [3.972 * s, 4.209, 2.21], 0.07);
    rounded(body, navy, 3.97 * s, 3.75, 2.21, 0.424, 1.076, 0.442, 0.178);
    rounded(body, brass, 3.97 * s, 3.75, 2.405, 0.275, 0.83, 0.093, 0.046, 'metal');
    block(body, ivory, s * 1.81, 1.951, 2.98, 3.276, 0.181, 0.082, 'paint').rotation.z = s * 0.23;
  }
  yield;
  rounded(body, teal, 0, 1.56, 2.28, 7.088, 1.669, 1.407, 0.345, 'paint');
  rounded(body, ivory, 0, 2.29, 2.564, 6.951, 0.238, 1.327, 0.107, 'paint');
  rounded(body, navy, 0, 1.433, 2.962, 2.917, 0.928, 0.152, 0.072);
  for (let i = -6; i <= 6; i++) block(body, gold, i * 0.212, 1.43, 3.068, 0.077, 0.787, 0.062, 'metal');
  rounded(body, 0xcacacf, 0, 0.829, 2.354, 7.24, 0.46, 1.608, 0.198, 'metal');
  block(body, navy, 0, 0.788, 3.163, 6.846, 0.11, 0.04);
  for (const s of sides) {
    for (const [r, c, d] of [
      [0.585, navy, 2.92],
      [0.514, brass, 3.01],
      [0.406, ivory, 3.107],
    ])
      disc(body, c, s * 2.45, 1.655, d, r, 0.164, c === ivory ? 'light' : 'metal');
    ring(body, gold, s * 2.45, 1.655, 3.196, 0.36, 0.037, 'light');
    glow(body, s * 2.45, 1.655, 3.242, 0xffbf46, 2.34, 0.47);
    rounded(body, brass, 1.732 * s, 0.836, 3.153, 0.211, 0.592, 0.207, 0.076, 'metal');
    bar(body, navy, [s * 1.39, 2.347, 3.132], [s * 0.734, 2.572, 3.12], 0.036);
    block(body, navy, s * 1.49, 2.469, 3.123, 1.675, 0.062, 0.067).rotation.z = -s * 0.151;
  }
  rounded(body, ivory, 0, 5.47, 1.761, 7.099, 1.552, 2.46, 0.437, 'paint');
  rounded(body, brass, 0, 5.46, 2.963, 5.623, 1.355, 0.182, 0.082, 'metal');
  const board = lettering(body, '0 RIDERS', 0, 5.465, 3.07, 5.386, 1.187);
  for (const x of [-2.3, 0, 2.3]) {
    oval(body, brass, x, 6.19, 2.58, 0.255, 0.331, 0.247, 'metal');
    oval(body, 0xffb433, x, 6.228, 2.711, 0.18, 0.223, 0.171, 'light');
  }
  yield;
  bake(body, false, false);
  // The display reflects the proof in the actual career, even after a reload.
  return (m, t) => {
    const proved = m.firstShift.street?.reviewed && m.firstShift.credited;
    board.updateLabel(
      proved || (m.desk.job === 'shuttle' && m.desk.rows === 3 && m.desk.show.finished) ? full : '0 RIDERS',
    );
    const sway = Math.sin(t * 2.73),
      slip = T.MathUtils.smoothstep(t % 4, 0.21, 2.41) - T.MathUtils.smoothstep(t % 4, 3.4, 3.88);
    body.position.y = 0.039 * sway;
    body.rotation.z = 0.007 * sway;
    front.position.x = 0.073 * sway;
    back.position.x = -0.059 * sway;
    back.position.y = 0.051 * Math.sin(1.68 * t);
    hand.position.y = 3.443 - 0.689 * slip;
    hand.rotation.z = 0.33 - 0.37 * slip;
  };
}
