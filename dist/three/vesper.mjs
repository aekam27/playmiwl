import {
  buildStep,
  group,
  bar,
  ball,
  ring,
  jewel,
  rounded,
  block,
  bake,
  pi,
  tau,
  damp,
  clamp,
} from './mesh.mjs';
import { patch } from './surface.mjs';
import {
  gold,
  dark,
  sides,
  cream,
  form,
  pipe,
  stitch,
  regalia,
  palm,
  velvet,
  eyes,
  mouth,
  pelt,
  trackHead,
  hoop,
} from './cast.mjs';
const plum = 0x291938,
  navy = 0x102e3c,
  teal = 0x116056,
  black = 0x211727;
function boots(g) {
  const legs = [];
  for (const s of sides) {
    const leg = group(g, 0.34 * s, 1.303, 0);
    leg.rotation.z = s * 0.153;
    form(
      leg,
      0x35213f,
      [
        [0, 0.147, 0.043],
        [0, -0.227, 0.013],
        [0, -0.605, 0.118],
        [0, -1.061, -0.016],
      ],
      [0.223, 0.209, 0.154, 0.131, 0.097],
    );
    pipe(
      leg,
      0x995169,
      [
        [0.142 * s, 0.044, 0.183],
        [0.117 * s, -0.31, 0.146],
        [0.091 * s, -0.603, 0.233],
        [0.097 * s, -0.949, 0.092],
      ],
      0.012,
      'wood',
    );
    const shoe = group(leg, 0, -1.134, 0.045);
    shoe.rotation.y = s * 0.384;
    form(
      shoe,
      0x402733,
      [
        [0, 0.426, 0.06],
        [0, 0.134, -0.029],
        [0, 0.013, 0.04],
        [0, -0.027, 0.216],
        [0, -0.039, 0.447],
      ],
      [0.16, 0.136, 0.133, 0.161, 0.053],
      0.894,
    );
    ball(shoe, 0x241323, 0, -0.074, 0.208, 0.17, 0.099, 0.339);
    rounded(shoe, black, 0, -0.095, -0.063, 0.248, 0.165, 0.23, 0.021);
    for (const y of [0.21, 0.383]) hoop(shoe, gold, 0, y, 0.026, 0.156, 0.014);
    rounded(shoe, gold, 0, 0.242, 0.177, 0.171, 0.139, 0.026, 0.01, 'metal');
    block(shoe, black, 0, 0.242, 0.197, 0.128, 0.086, 0.016);
    bake(shoe);
    bake(leg);
    legs.push({ leg, shoe, s });
  }
  return legs;
}
function* cape(g) {
  const cloak = group(g, 0, 2.589, -0.063);
  const rows = [
    [-2.319, 1.502, 0.963, -0.612],
    [-2.211, 1.452, 0.97, -0.593],
    [-1.942, 1.261, 0.907, -0.533],
    [-1.422, 1.038, 0.742, -0.487],
    [-0.67, 0.883, 0.576, -0.314],
    [-0.32, 0.816, 0.491, -0.211],
    [-0.086, 0.677, 0.482, -0.068],
    [0.056, 0.332, 0.339, 0],
  ];
  const opening = 0.962;
  velvet(cloak, teal, rows, 11, 0.078, 'wood', tau - opening * 2, opening);
  for (const s of sides) {
    const edge = rows.map(([y, x, d, z]) => [s * (x * 0.816), y, d * 0.571 + z]);
    pipe(cloak, gold, edge, 0.034);
    const border = rows.map(([y, x, d, z]) => [s * x * 0.905, y, d * 0.41 + z]);
    pipe(cloak, 0xedae4e, border, 0.018);
  }
  for (const y of [0, 1]) {
    const [h, w, d, z] = rows[y];
    const points = Array.from({ length: 57 }, (_, i) => {
      const a = opening + (i * (tau - 2 * opening)) / 56,
        k = 1 + 0.078 * Math.cos(11 * a + y * 0.1) * (1.3 - y / 7);
      return [Math.sin(a) * w * k, h, z + d * Math.cos(a) * k];
    });
    pipe(cloak, gold, points, y ? 0.016 : 0.035, 'metal', 72);
    if (y) stitch(cloak, points, 0.024, 0.147);
  }
  yield;
  // Gold feather embroidery follows the same pleats as the cape, including
  // the return folds visible from the front.
  const thread = (a, v, offset) => {
    const [y, w, d, z] = rows[1].map((n, i) => n + (rows[2][i] - n) * v);
    const q = (1 + v) / 7;
    const fold = 1 + 0.078 * Math.cos(11 * a + q * 0.7) * (1.3 - q) + offset;
    return [Math.sin(a) * w * fold, y, z + d * Math.cos(a) * fold];
  };
  for (let j = 0; j < 15; j++) {
    if (j === 5 || j === 10) yield;
    const a = opening + ((j + 0.5) * (tau - 2 * opening)) / 15;
    const surface = j < 2 || j > 12 ? -0.018 : 0.018;
    for (const s of sides) {
      const design = [
        [0, 0.08],
        [0.052, 0.27],
        [0.056, 0.49],
        [0.031, 0.52],
        [0.024, 0.396],
      ];
      pipe(
        cloak,
        gold,
        design.map(([da, v]) => thread(a + s * da, v, surface)),
        0.011,
        'metal',
        9,
      );
    }
    const [x, y, z] = thread(a, 0.638, surface);
    jewel(cloak, 0xffb947, x, y, z, 0.028, 0.087, 0.03, 'metal').rotation.y = a;
  }
  // The insignia and the back pleats move together at the shoulder seam.
  const sigil = group(cloak, 0, -1.143, -1.289);
  sigil.rotation.x = 0.445;
  ring(sigil, gold, 0, 0, 0, 0.329, 0.023, 'metal');
  jewel(sigil, 0xffbc5d, 0, 0, 0, 0.12, 0.49, 0.044, 'metal');
  for (const s of sides)
    for (let i = 0; i < 3; i++)
      pipe(
        sigil,
        gold,
        [
          [0, 0.074 - 0.142 * i, 0],
          [s * 0.242, 0.17 - 0.142 * i, -0.041],
          [s * (0.57 - 0.061 * i), 0.305 - 0.142 * i, 0.042],
        ],
        0.022,
      );
  bake(sigil);
  yield;
  bake(cloak);
  return cloak;
}
function* raven(g) {
  const head = group(g, 0, 2.983, 0.079);
  pelt(head, 0x281e46, 0, 0.002, -0.082, 0.639, 0.541, 0.653);
  for (const s of sides) {
    for (let j = 0; j < 9; j++) {
      const y = 0.298 - j * 0.075;
      form(
        head,
        [0x382955, 0x291f46, 0x452c65][j % 3],
        [
          [s * 0.381, y, 0.082],
          [s * 0.536, y - 0.06, -0.142],
          [s * (0.794 - 0.017 * j), y - 0.112, -0.556],
          [s * (0.867 - 0.016 * j), y - 0.086, -0.733],
        ],
        [0.145, 0.138, 0.097, 0.042, 0.001],
        0.62,
        'wood',
        9,
        8,
      );
    }
    form(
      head,
      plum,
      [
        [0, 0.304, 0.357],
        [s * 0.162, 0.549, 0.329],
        [s * 0.476, 0.615, 0.253],
        [s * 0.729, 0.539, 0.166],
      ],
      [0.142, 0.124, 0.074, 0.001],
      0.717,
    );
    form(
      head,
      0x4b3265,
      [
        [s * 0.037, 0.139, 0.616],
        [s * 0.232, 0.242, 0.583],
        [s * 0.476, 0.302, 0.364],
        [s * 0.688, 0.27, -0.112],
      ],
      [0.061, 0.097, 0.071, 0.001],
      0.9,
    );
  }
  yield;
  const blink = eyes(head, 0.285, 0.074, 0.464, 0.203);
  // Curved upper mandible and a separate hinged lower beak.
  const bill = group(head, 0, -0.095, 0.464);
  patch(bill, 0x392b44, 'wood', 28, 20, (u, v) => {
    const r = 0.324 * (1 - v ** 2.62),
      a = tau * u;
    return [r * Math.cos(a), r * (Math.sin(a) > 0 ? 0.551 : 0.127) * Math.sin(a) - 0.242 * v ** 4, 0.855 * v];
  });
  pipe(
    bill,
    0xb69476,
    [
      [0, 0.182, 0.026],
      [0, 0.143, 0.473],
      [0, 0.093, 0.61],
      [0, -0.074, 0.786],
      [0, -0.228, 0.848],
    ],
    0.01,
    'wood',
  );
  for (const s of sides) {
    ball(bill, 0x100f19, s * 0.138, 0.116, 0.316, 0.034, 0.025, 0.06);
    form(
      bill,
      0x201323,
      [
        [s * 0.314, -0.02, 0.03],
        [s * 0.224, -0.046, 0.391],
        [0, -0.143, 0.747],
      ],
      [0.019, 0.021, 0.001],
    );
  }
  const jaw = group(bill);
  form(
    jaw,
    0x231932,
    [
      [0, -0.093, -0.022],
      [0, -0.113, 0.228],
      [0, -0.117, 0.511],
      [0, -0.129, 0.716],
    ],
    [0.276, 0.25, 0.17, 0.008],
    0.283,
  );
  yield;
  const crown = group(head, 0, -0.278, 0);
  regalia(crown);
  bake(jaw);
  bake(bill);
  bake(head);
  return (game, t, dt, yaw) => {
    const act = game.acting;
    const smug = act?.smug || 0,
      check = act?.check || 0;
    trackHead(head, yaw + 0.54 * (act?.neck || 0), t, dt, 1.08);
    const talk = act
      ? act.syllable * 0.53
      : game.phase === 'order'
        ? 0.177 + 0.117 * Math.sin(game.clock * 18)
        : 0.012;
    const shock = Math.max(game.shock || 0, act?.shock || 0);
    head.rotation.x = 0.11 + 0.05 * Math.sin(t * 3) + (act?.gesture || 0) * 0.128;
    jaw.rotation.x = damp(jaw.rotation.x, talk + shock * 0.59 + check * 0.17, 24, dt);
    // Office close-ups: a late blink, the crown lifting off the head
    // and a slack jaw give the caught-in-the-act double take its timing.
    head.rotation.z += shock * 0.3 - (act?.hush || 0) * 0.17;
    head.rotation.x += 0.47 * check - shock * 0.29 - 0.21 * smug + 0.21 * (act?.lean || 0);
    head.rotation.z += 0.16 * smug - 0.22 * check;
    crown.position.y = -0.278 + (game.crownLift || 0) * 0.41 + 0.114 * (act?.recoil || 0);
    crown.rotation.z = shock * -0.24 + (game.wobble || 0) - 0.12 * smug + 0.18 * check;
    blink(t + 0.74, act, shock);
  };
}
export function vesper(g) {
  return buildStep(buildVesper(g), true);
}
export function* buildVesper(g) {
  const legs = boots(g);
  yield;
  const cloak = yield* cape(g);
  velvet(
    g,
    navy,
    [
      [0.773, 0.706, 0.469],
      [1.041, 0.633, 0.384],
      [1.573, 0.442, 0.357],
      [1.86, 0.482, 0.365],
      [2.326, 0.617, 0.425],
      [2.561, 0.493, 0.307],
    ],
    7,
    0.045,
    'wood',
    5.51,
    0.386,
  );
  yield;
  pelt(g, 0x61263f, 0, 1.922, 0, 0.44, 0.724, 0.391);
  for (let i = 0; i < 5; i++) {
    const y = 2.113 - i * 0.166;
    for (const s of sides) ball(g, gold, s * 0.166, y, 0.373, 0.039, 0.038, 0.043, 'metal');
    pipe(
      g,
      gold,
      [
        [-0.169, y, 0.363],
        [0, y - 0.039, 0.405],
        [0.171, y, 0.363],
      ],
      0.011,
    );
  }
  yield;
  for (const s of sides) {
    const hem = [
      [s * 0.644, 0.61, 0.241],
      [s * 0.315, 1.26, 0.33],
      [s * 0.243, 1.62, 0.357],
      [s * 0.357, 2.157, 0.368],
      [s * 0.58, 2.433, 0.296],
    ];
    pipe(g, gold, hem, 0.021);
    stitch(
      g,
      hem.map(([x, y, z]) => [x + s * 0.055, y, z - 0.011]),
      0.016,
      0.069,
    );
    for (let i = 0; i < 6; i++) {
      const x = 0.305 + i * 0.052,
        y = 2.74 - 0.063 * i;
      form(
        g,
        [plum, 0x372959, 0x35224c][i % 3],
        [
          [s * 0.158, y, -0.017],
          [s * x, y + 0.036, 0.267],
          [s * (x + 0.274), y - 0.056, 0.242],
          [s * (x + 0.427), y - 0.191, 0.276],
        ],
        [0.112, 0.136, 0.103, 0.052, 0.002],
        0.56,
      );
    }
    yield;
  }
  for (let j = 0; j < 3; j++) ball(g, 0xaf2443, 0, 2.28 - j * 0.084, 0.452, 0.167 + j * 0.028, 0.147, 0.076);
  ring(g, gold, 0, 2.456, 0.53, 0.157, 0.031, 'metal');
  jewel(g, 0xff264e, 0, 2.456, 0.54, 0.143, 0.181, 0.124, 'paint');
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16;
    ball(g, 0xffca77, 0.177 * Math.sin(a), 2.456 + 0.179 * Math.cos(a), 0.556, 0.018, 0.018, 0.021, 'metal');
  }
  yield;
  const look = yield* raven(g);
  form(
    g,
    navy,
    [
      [0.493, 2.305, 0],
      [0.927, 1.849, 0.06],
      [0.642, 1.677, 0.267],
    ],
    [0.215, 0.159, 0.173],
  );
  yield;
  palm(g, cream, 0.526, 1.63, 0.281, 1, 0.706);
  const arm = group(g, -0.5, 2.383, 0);
  form(
    arm,
    navy,
    [
      [0, 0, 0],
      [-0.419, -0.079, 0.25],
      [-0.889, -0.123, 0.593],
      [-1.197, -0.093, 0.792],
    ],
    [0.234, 0.184, 0.17, 0.208],
  );
  for (const d of [0.81, 0.97])
    bar(
      arm,
      gold,
      [-1.2 * d, -0.102, 0.794 * d],
      [-1.2 * d - 0.033, -0.102, 0.794 * d + 0.018],
      0.218,
      0.218,
      'metal',
      20,
    );
  palm(arm, cream, -1.356, -0.104, 0.914, -1, 1.146);
  const control = group(arm, -1.39, -0.298, 1.019);
  for (let i = 0; i < 2; i++) {
    const h = group(control);
    h.rotation.y = (i * pi) / 2;
    rounded(h, 0x69381c, 0, 0, 0, 1.073, 0.1, 0.097, 0.027);
    for (const s of sides) rounded(h, gold, s * 0.494, 0, 0, 0.084, 0.112, 0.107, 0.012, 'metal');
    bake(h);
  }
  jewel(control, gold, 0, 0.059, 0, 0.127, 0.089, 0.12, 'metal');
  yield;
  bake(control);
  bake(arm);
  yield;
  bake(g);
  const act = (game, t, dt, yaw) => {
    look(game, t, dt, yaw);
    const haul = game.phase === 'order',
      sweep = game.phase === 'run';
    const pull = sweep ? Math.sin((pi * game.clock) / game.path.duration) : 0;
    arm.rotation.z = damp(
      arm.rotation.z,
      (haul
        ? -0.687
        : sweep
          ? game.pass.high
            ? -0.846
            : game.pass.slam
              ? 0.289
              : 0.033
          : game.phase === 'reflect'
            ? -0.996
            : -0.227) +
        0.054 * Math.cos(t * 3.2),
      9,
      dt,
    );
    arm.rotation.y = damp(
      arm.rotation.y,
      0.454 + pull * game.pass.dir * 0.293 + Math.sin(t * 1.8) * 0.082 + clamp(yaw * 0.22, -0.418, 0.418),
      7,
      dt,
    );
    control.rotation.y = 0.51 + Math.sin(t * 3.21) * 0.23 + pull * 0.67;
    control.rotation.z = -arm.rotation.z + 0.061 * Math.cos(t * 5);
    const flinch = game.acting?.shock || 0;
    const brag = game.acting?.smug || 0;
    arm.rotation.x =
      -0.39 * flinch - (game.acting?.gesture || 0) * 0.17 - 0.35 * brag + 0.39 * (game.acting?.check || 0);
    control.rotation.x = 0.78 * flinch + (game.wobble || 0) - 0.5 * brag;
    cloak.rotation.x = 0.056 + 0.058 * Math.sin(t * 2) + (sweep ? 0.098 : 0);
    cloak.rotation.z = 0.046 * Math.sin(t * 2.47) - 0.18 * flinch + 0.18 * brag;
    if (game.motion !== undefined) {
      for (const { s, leg, shoe } of legs) {
        leg.rotation.x = 0.48 * s * game.motion * Math.sin(game.stride);
        shoe.rotation.x = -leg.rotation.x * 0.68;
      }
      cloak.rotation.x += 0.17 * game.motion;
    }
  };
  act.hand = control;
  return act;
}

export function pip(g) {
  return buildStep(buildPip(g), true);
}
export function* buildPip(g) {
  const red = 0xde293d,
    claret = 0x881c32,
    face = 0xffc08a;
  const body = group(g, 0, 0.414, 0);
  const arms = [],
    boots = [],
    hands = [];
  velvet(
    body,
    claret,
    [
      [-0.077, 0.236, 0.187],
      [0.092, 0.173, 0.138],
      [0.305, 0.131, 0.144],
      [0.366, 0.176, 0.16],
    ],
    6,
    0.061,
  );
  for (let j = 0; j < 7; j++) {
    const a = group(body);
    a.rotation.y = (tau * j) / 7;
    form(
      a,
      j % 2 ? black : claret,
      [
        [0, 0, 0.156],
        [0, -0.052, 0.211],
        [0, -0.155, 0.236],
      ],
      [0.115, 0.073, 0.001],
      0.37,
      'wood',
      8,
      7,
    );
    form(
      a,
      j % 2 ? claret : red,
      [
        [0, 0.338, 0.086],
        [0, 0.302, 0.155],
        [0, 0.206, 0.217],
      ],
      [0.086, 0.101, 0.002],
      0.51,
      'wood',
      7,
      7,
    );
    bake(a);
  }
  for (let j = 0; j < 2; j++) {
    const y = 0.061 + 0.121 * j;
    ball(body, gold, 0, y, 0.176, 0.049, 0.047, 0.02, 'metal');
    for (const s of sides)
      bar(body, dark, [-0.019, y + s * 0.02, 0.197], [0.019, y - s * 0.02, 0.197], 0.007);
  }
  const head = group(body, 0, 0.56, 0);
  pelt(head, red, 0, 0, 0, 0.36, 0.303, 0.293);
  ball(head, face, 0, -0.06, 0.064, 0.332, 0.219, 0.259);
  yield;
  const blink = eyes(head, 0.134, 0.017, 0.26, 0.118);
  const smile = [];
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 0.034,
      y = -0.147 + 0.042 * (x / 0.17) ** 2,
      z = 0.314 - x * x * 1.2;
    smile.push([x, y, z]);
    if (i % 2) bar(head, dark, [x - 0.011, y + 0.019, z], [x + 0.011, y - 0.019, z + 0.004], 0.0057);
  }
  pipe(head, dark, smile, 0.008, 'wood');
  const speak = mouth(head, -0.146, 0.315, 0.083, 0.05);
  ball(head, 0xd21826, 0, -0.054, 0.334, 0.036, 0.025, 0.026, 'paint');
  yield;
  const bells = [];
  for (const s of sides) {
    const hat = group(head);
    form(
      hat,
      s === 1 ? red : black,
      [
        [0, 0.145, -0.05],
        [s * 0.246, 0.212, -0.138],
        [s * 0.438, 0.112, -0.191],
        [s * 0.516, -0.018, -0.143],
      ],
      [0.204, 0.176, 0.14, 0.074, 0.007],
    );
    stitch(
      hat,
      [
        [0.094 * s, 0.323, -0.171],
        [0.241 * s, 0.348, -0.18],
        [0.412 * s, 0.248, -0.193],
        [0.491 * s, 0.119, -0.177],
        [0.51 * s, 0.023, -0.152],
      ],
      0.009,
      0.041,
      cream,
    );
    const bell = group(hat, s * 0.513, -0.016, -0.142);
    ball(bell, gold, 0, -0.021, 0, 0.062, 0.062, 0.062, 'metal');
    hoop(bell, 0x9c541f, 0, -0.021, 0, 0.061, 0.007);
    bells.push(bake(bell));
    bake(hat);
    form(
      head,
      black,
      [
        [s * 0.168, 0.217, 0.095],
        [s * 0.243, 0.331, 0.055],
        [s * 0.211, 0.419, 0.023],
        [s * 0.132, 0.45, 0.016],
      ],
      [0.079, 0.071, 0.033, 0.001],
    );
    form(
      head,
      red,
      [
        [s * 0.264, -0.069, 0],
        [s * 0.36, -0.043, 0.008],
        [s * 0.477, 0.053, -0.038],
      ],
      [0.096, 0.062, 0.001],
    );
    form(
      head,
      dark,
      [
        [s * 0.017, 0.036, 0.334],
        [s * 0.131, 0.103, 0.322],
        [s * 0.263, 0.167, 0.173],
      ],
      [0.021, 0.032, 0.008],
    );
    ball(head, 0xc6333a, s * 0.224, -0.088, 0.255, 0.054, 0.057, 0.012).rotation.y = s * 0.59;
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      ball(
        head,
        cream,
        s * (0.224 + 0.044 * Math.cos(a)),
        -0.088 + 0.053 * Math.sin(a),
        0.258 - 0.029 * Math.cos(a),
        0.006,
      );
    }
    const arm = group(body, s * 0.126, 0.236, 0.011);
    bar(arm, 0xb66f38, [0, 0, 0], [s * 0.209, -0.093, 0.124], 0.034, 0.034);
    ball(arm, 0xca7941, s * 0.094, -0.044, 0.06, 0.053);
    ball(arm, claret, s * 0.169, -0.082, 0.1, 0.069);
    hands.push(palm(arm, cream, s * 0.242, -0.103, 0.138, s, 0.465));
    arms.push(bake(arm));
    const leg = group(body, s * 0.11, -0.044, 0);
    bar(leg, 0xb96c39, [0, 0, 0], [0, -0.256, 0], 0.041, 0.037);
    ball(leg, 0xdf9255, 0, -0.108, 0, 0.064);
    form(
      leg,
      black,
      [
        [0, -0.186, 0],
        [0, -0.293, 0.007],
        [s * 0.039, -0.317, 0.101],
        [s * 0.107, -0.283, 0.171],
        [s * 0.13, -0.199, 0.178],
      ],
      [0.076, 0.079, 0.086, 0.043, 0.004],
    );
    hoop(leg, gold, 0, -0.194, 0, 0.076, 0.014);
    boots.push(bake(leg));
  }
  yield;
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.044;
    form(
      head,
      i % 2 ? 0xd82021 : 0xff4130,
      [
        [x * 0.69, 0.162, 0.188],
        [x, 0.265, 0.175],
        [x * 1.31 + 0.012, 0.357, 0.124],
        [x * 1.56 + 0.073, 0.482 - 0.032 * Math.abs(i), 0.069],
      ],
      [0.064, 0.061, 0.044, 0.021, 0.001],
      0.641,
      'wood',
      10,
      9,
    );
  }
  form(
    head,
    0xf73226,
    [
      [0, 0.208, 0.208],
      [0.01, 0.337, 0.111],
      [0.103, 0.462, 0.044],
    ],
    [0.098, 0.059, 0.002],
  );
  stitch(
    head,
    [
      [0, 0.284, 0.131],
      [0, 0.312, 0],
      [0, 0.232, -0.207],
      [0, 0, -0.294],
      [0, -0.232, -0.184],
    ],
    0.011,
    0.046,
    0xffce84,
  );
  yield;
  bake(body);
  bake(head);
  const act = (game, t, dt, yaw = 0) => {
    const high = game.pass.high,
      run = game.phase === 'run',
      haul = game.phase === 'order';
    const tension = haul ? 0.95 : run ? 0.76 : 0.234;
    const acting = game.acting;
    const tug = game.tug || 0;
    const jump = acting?.shock || 0;
    body.rotation.x = 0.017 + 0.086 * Math.cos(t * 4) - 0.17 * jump;
    body.rotation.z = -0.25 * tug;
    head.rotation.y = clamp(yaw, -0.88, 0.88) + 0.16 * Math.sin(t * 4.44);
    head.rotation.x = -0.54 * tug + 0.23 * (acting?.nod || 0) - 0.26 * jump;
    head.rotation.z = 0.16 * Math.sin(t * 3.37) + 0.42 * tug;
    speak((acting?.syllable || 0) + jump + 0.88 * tug);
    for (const [i, s] of sides.entries()) {
      const pull = s === 1 ? tug * 1.44 : (acting?.gesture || 0) * 1.18;
      arms[i].rotation.z = damp(
        arms[i].rotation.z,
        s * (tension + pull + jump * 0.73) + 0.266 * Math.sin(t * 6.271),
        12,
        dt,
      );
      boots[i].rotation.x = damp(
        boots[i].rotation.x,
        s * (run ? 1.012 : 0.222) * Math.cos(t * (run ? 10 : 4)) + (high ? 0.26 : 0),
        12,
        dt,
      );
      bells[i].rotation.z = 0.65 * Math.cos(t * 9 + s) - 1.14 * tug;
    }
    blink(t + 0.1, acting, tug);
  };
  act.hands = hands;
  return act;
}
