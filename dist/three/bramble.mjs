import {
  buildStep,
  T,
  group,
  ball,
  bar,
  post,
  ring,
  jewel,
  bake,
  pi,
  tau,
  damp,
  clamp,
  rng,
} from './mesh.mjs';
import { patch } from './surface.mjs';
import {
  sides,
  walkingLegs,
  gold,
  cream,
  eyes,
  mouth,
  lathe,
  stitch,
  form,
  pelt,
  pipe,
  hoop,
  velvet,
  trackHead,
} from './cast.mjs';

const robe = 0x581241,
  wine = 0x8d1835,
  fur = 0xbaa9a0,
  charcoal = 0x392532;
function tail(throne) {
  const g = group(throne, 0.534, 1.093, 0.575);
  const center = new T.CatmullRomCurve3(
    [
      [0, 0, 0],
      [0.323, -0.081, 0.337],
      [0.399, -0.32, 0.629],
      [0.27, -0.625, 0.933],
      [-0.23, -0.792, 1.243],
    ].map((p) => new T.Vector3(...p)),
  );
  const up = new T.Vector3(1, 0, 0);
  for (let j = 0; j < 7; j++)
    patch(g, j % 2 ? 0xb0adb5 : 0x2b2129, 'wood', 16, 6, (u, v) => {
      const f = (j + v) / 7,
        rad = 0.257 * (1 + 0.263 * Math.sin(pi * f)) * Math.sqrt(1 - f ** 18);
      const dir = center.getTangentAt(f),
        across = new T.Vector3().crossVectors(dir, up).normalize();
      const axis = new T.Vector3().crossVectors(across, dir);
      return center
        .getPointAt(f)
        .addScaledVector(axis, rad * Math.cos(u * tau))
        .addScaledVector(across, rad * Math.sin(u * tau))
        .toArray();
    });
  bake(g);
  return g;
}

function clubChair(g) {
  const leather = 0x8c232a;
  // Rolled arms, a button-tufted back with brass nailheads and a piped seat.
  ball(g, 0x521828, 0, 0.606, -0.152, 1.31, 0.399, 1.118);
  ball(g, leather, 0, 0.872, 0.086, 1.33, 0.321, 1.229);
  ball(g, leather, 0, 1.94, -0.754, 1.337, 1.538, 0.485);
  for (const s of sides) {
    const x = s * 1.14;
    ball(g, 0xa53237, x, 2.395, -0.557, 0.364, 1.057, 0.586).rotation.z = -s * 0.219;
    ball(g, leather, x, 1.162, 0.084, 0.326, 0.556, 1.195);
    for (const z of [-0.728, 0.826]) {
      const leg = lathe(
        g,
        0x964f27,
        [
          [0, 0.124],
          [0.046, 0.14],
          [0.087, 0.105],
          [0.218, 0.078],
          [0.298, 0.125],
          [0.432, 0.135],
          [0.668, 0.154],
        ],
        'metal',
        20,
      );
      leg.position.set(x * 0.883, 0, z);
      for (const y of [0.048, 0.276, 0.39]) hoop(g, gold, x * 0.883, y, z, 0.112, 0.018);
    }
    const roll = post(g, 0xa52e30, x, 1.474, 0.367, 0.321, 0.32, 1.483, 28);
    roll.rotation.x = pi / 2;
    ball(g, leather, x, 1.47, 1.116, 0.326, 0.327, 0.125);
    let contour = [];
    for (let i = 0; i <= 15; i++) {
      const a = 1.5 * pi + (tau * i) / 15,
        r = 0.254 - (0.105 * i) / 15;
      contour.push([x + s * r * Math.cos(a), 1.473 + r * Math.sin(a), 1.22]);
    }
    pipe(g, 0x4a1626, contour, 0.024, 'wood', 26);
    stitch(
      g,
      contour.map(([x, y, z]) => [x, y, z + 0.022]),
      0.026,
      0.081,
    );
    const edging = [
      [x, 1.62, -0.06],
      [x * 1.159, 2.454, 0.036],
      [x * 1.222, 3.13, -0.143],
      [x * 0.832, 3.326, -0.433],
      [0, 3.445, -0.56],
    ];
    pipe(g, 0xffb059, edging, 0.021);
    for (const z of [-0.39, -0.665, -0.94]) {
      for (let j = 0; j < 3; j++) ball(g, gold, x * 0.92, 2.07 + j * 0.35, z, 0.032, 0.032, 0.032, 'metal');
    }
  }
  for (let i = -3; i <= 3; i++)
    for (let j = 0; j < 5; j++) {
      const x = 0.317 * i,
        y = 1.342 + 0.405 * j + (i % 2 ? 0.191 : 0);
      const z = 0.486 * Math.sqrt(Math.max(0.015, 1 - (x / 1.34) ** 2 - ((y - 1.94) / 1.54) ** 2));
      for (const s of sides) {
        ball(g, 0x661522, x, y, -0.754 + s * z, 0.073, 0.07, 0.018);
        ball(g, gold, x, y, -0.754 + s * (z + 0.02), 0.029, 0.029, 0.019, 'metal');
      }
    }
  // The chair's back carries a brass inlaid sunburst and wooden frame.
  for (const s of sides)
    pipe(
      g,
      0xa26031,
      [
        [s * 1.05, 0.29, -0.728],
        [s * 1.17, 1.701, -1.005],
        [s * 1.017, 2.966, -0.846],
        [0, 3.429, -0.779],
      ],
      0.062,
    );
  ring(g, gold, 0, 1.93, -1.232, 0.49, 0.025, 'metal', 48);
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12;
    jewel(
      g,
      gold,
      0.31 * Math.sin(a),
      1.93 + 0.31 * Math.cos(a),
      -1.239,
      0.04,
      0.163,
      0.027,
      'metal',
    ).rotation.z = -a;
  }
  jewel(g, 0xffac42, 0, 1.93, -1.25, 0.124, 0.161, 0.034, 'metal');
  bake(g);
}
function raccoon(body) {
  const head = group(body, 0, 1.563, 0.221);
  pelt(head, fur, 0, 0, 0, 0.934, 0.651, 0.715);
  pelt(head, cream, 0, -0.206, 0.172, 0.976, 0.394, 0.632);
  const rand = rng(901);
  for (const s of sides) {
    const ear = group(head, 0.55 * s, 0.409, -0.086);
    ear.rotation.z = -s * 0.443;
    form(
      ear,
      fur,
      [
        [0, -0.142, 0],
        [0, 0.221, 0],
        [0, 0.536, -0.015],
      ],
      [0.339, 0.297, 0.232, 0.132, 0.002],
      0.674,
    );
    form(
      ear,
      0x4b2a33,
      [
        [0, 0.016, 0.175],
        [0, 0.213, 0.174],
        [0, 0.436, 0.062],
      ],
      [0.201, 0.21, 0.145, 0.064, 0.001],
      0.386,
    );
    bake(ear);
    pelt(head, charcoal, s * 0.383, 0.044, 0.537, 0.468, 0.251, 0.207).rotation.z = -s * 0.227;
    form(
      head,
      cream,
      [
        [s * 0.067, 0.179, 0.725],
        [s * 0.231, 0.317, 0.688],
        [s * 0.518, 0.333, 0.565],
        [s * 0.801, 0.106, 0.382],
        [s * 0.952, -0.001, 0.181],
      ],
      [0.037, 0.071, 0.043, 0.022, 0.002],
      1,
    );
    // The expression comes from the sloping lids, temple tufts and arched brows.
    for (let j = 0; j < 16; j++) {
      const q = j / 15,
        y = 0.13 - q * 0.508;
      const x = 0.991 + 0.093 * rand() - 0.077 * Math.abs(q - 0.5);
      form(
        head,
        j < 5 ? charcoal : j < 8 ? fur : cream,
        [
          [s * 0.63, y + 0.04, 0.212],
          [s * 0.876, y - 0.037, 0.171],
          [s * x, y + 0.016, 0.133 - rand() * 0.168],
        ],
        [0.084, 0.074, 0.039, 0.001],
        0.77,
        'wood',
        6,
        6,
      );
    }
    for (let j = 0; j < 5; j++) {
      form(
        head,
        0xbca49e,
        [
          [s * 0.289, 0.526, 0.079],
          [s * 0.41, 0.59, -0.125],
          [s * (0.41 + 0.07 * j), 0.587 - 0.015 * j, -0.34],
        ],
        [0.094, 0.057, 0.001],
        0.71,
        'wood',
        7,
        6,
      );
    }
    pelt(head, 0xffefdc, 0.172 * s, -0.178, 0.689, 0.261, 0.157, 0.166);
    for (let j = -1; j <= 1; j++) {
      pipe(
        head,
        0xedd3a5,
        [
          [s * 0.31, -0.21 + j * 0.036, 0.813],
          [s * 0.72, -0.201 + j * 0.087, 0.718],
          [s * 1.033, -0.24 + j * 0.122, 0.546],
        ],
        0.005,
        'wood',
        9,
      );
      ball(head, 0x825851, s * (0.234 + 0.049 * j), -0.153 + (j === 0 ? -0.034 : 0), 0.85, 0.011);
    }
  }
  const blink = eyes(head, 0.326, 0.061, 0.731, 0.198, 'lazy');
  ball(head, 0x2c1721, 0, -0.085, 0.852, 0.143, 0.097, 0.108, 'paint');
  ball(head, 0xfcd6bc, -0.044, -0.029, 0.94, 0.029, 0.012, 0.013, 'light');
  pipe(
    head,
    0x582730,
    [
      [-0.255, -0.276, 0.81],
      [-0.132, -0.307, 0.829],
      [0, -0.31, 0.809],
      [0.19, -0.282, 0.814],
      [0.331, -0.222, 0.82],
    ],
    0.015,
    'wood',
  );
  bake(head);
  return { head, blink, speak: mouth(head, -0.303, 0.814, 0.174, 0.105) };
}
function teacup(hand) {
  const tea = group(hand, -0.069, 0.033, 0.255);
  lathe(
    tea,
    0xfff4da,
    [
      [0.002, 0],
      [0.018, 0.116],
      [0.046, 0.14],
      [0.067, 0.105],
      [0.087, 0.113],
      [0.128, 0.174],
      [0.178, 0.208],
      [0.261, 0.225],
      [0.292, 0.249],
      [0.301, 0.224],
      [0.264, 0.207],
    ],
    'wood',
  );
  post(tea, 0x7f2c10, 0, 0.268, 0, 0.219, 0.219, 0.01, 32);
  for (const [y, r] of [
    [0.052, 0.129],
    [0.239, 0.222],
    [0.298, 0.239],
  ])
    hoop(tea, gold, 0, y, 0, r, 0.012);
  ring(tea, gold, 0.254, 0.186, 0, 0.092, 0.023, 'metal');
  for (let j = 0; j < 14; j++) {
    const a = (tau * j) / 14;
    jewel(tea, gold, 0.202 * Math.sin(a), 0.197, 0.202 * Math.cos(a), 0.031, 0.047, 0.031, 'metal');
  }
  bake(tea);
  return tea;
}
function seated(g) {
  clubChair(group(g));
  // Crossed legs extend out over the seat with a gold-edged dressing gown.
  for (const s of sides) {
    const y = s === 1 ? 1.329 : 1.127;
    const knee = [-0.411 + (s === 1 ? -0.059 : 0.115), y, 1.155];
    ball(g, robe, ...knee, 0.281, 0.292, 0.286);
    const paw = s === 1 ? [-1.014, 0.705, 1.518] : [-0.26, 0.177, 1.555];
    form(g, robe, [[s * 0.306, 1.254, 0.148], [-0.044, y, 0.737], knee], [0.37, 0.373, 0.33, 0.279], 0.928);
    form(g, 0x7c6267, [knee, [(knee[0] + paw[0]) * 0.5, y * 0.63, 1.383], paw], [0.248, 0.222, 0.153], 0.922);
    ball(g, 0x584047, ...paw, 0.204, 0.14, 0.222);
    for (let i = -1; i <= 1; i++)
      ball(g, 0x503940, paw[0] + i * 0.086, paw[1] - 0.037, paw[2] + 0.171, 0.067, 0.09, 0.107);
  }
  velvet(
    g,
    robe,
    [
      [0.733, 0.828, 0.612, 0.543],
      [0.891, 0.857, 0.631, 0.526],
      [1.13, 0.83, 0.621, 0.492],
      [1.33, 0.724, 0.554, 0.233],
    ],
    11,
    0.042,
    'wood',
  );
  // Gold braid follows the cloth over the crossed knees.
  const hem = [
    [-0.759, 1.308, 1.186],
    [-0.724, 1.223, 1.317],
    [-0.546, 1.147, 1.391],
    [-0.198, 1.104, 1.329],
    [0.081, 1.045, 1.134],
    [0.402, 0.941, 1.074],
    [0.681, 0.879, 0.919],
  ];
  pipe(g, gold, hem, 0.019);
  stitch(
    g,
    hem.map(([x, y, z]) => [x, y + 0.039, z + 0.024]),
    0.011,
    0.049,
    0xffcc80,
  );
}
export function bramble(g, walking = false) {
  return buildStep(buildBramble(g, walking), true);
}
export function* buildBramble(g, walking = false) {
  const brush = tail(g);
  yield;
  const stride = walking ? walkingLegs(g, robe, gold) : null;
  if (walking) {
    brush.position.z = -0.42;
    velvet(
      g,
      robe,
      [
        [0.76, 0.797, 0.598],
        [0.94, 0.813, 0.597],
        [1.23, 0.794, 0.596],
        [1.5, 0.74, 0.532],
      ],
      10,
      0.033,
      'wood',
    );
    ring(g, gold, 0, 0.785, 0, 0.786, 0.028, 'metal').rotation.x = pi / 2;
  } else seated(g);
  yield;
  const body = group(g, 0, 1.15, 0.129);
  pelt(body, robe, 0, 0.528, 0, 0.801, 0.813, 0.644);
  for (const s of sides) {
    const lapel = [
      [s * 0.612, 1.026, 0.21],
      [s * 0.438, 0.881, 0.559],
      [s * 0.193, 0.683, 0.674],
      [s * 0.019, 0.51, 0.66],
      [s * 0.254, 0.182, 0.579],
    ];
    pipe(body, 0x37122d, lapel, 0.115, 'wood');
    pipe(
      body,
      gold,
      lapel.map(([x, y, z]) => [x + s * 0.071, y, z + 0.076]),
      0.013,
    );
    stitch(
      body,
      lapel.map(([x, y, z]) => [x, y, z + 0.104]),
      0.017,
      0.078,
    );
  }
  ball(body, wine, 0, 0.916, 0.546, 0.212, 0.249, 0.144);
  form(
    body,
    0xa5283c,
    [
      [0.011, 0.982, 0.664],
      [0.012, 0.837, 0.694],
      [-0.056, 0.69, 0.704],
    ],
    [0.091, 0.12, 0.007],
  );
  pipe(
    body,
    gold,
    [
      [-0.704, 0.4, 0.236],
      [0, 0.368, 0.671],
      [0.64, 0.292, 0.591],
      [0.765, -0.094, 0.845],
    ],
    0.034,
  );
  form(
    body,
    gold,
    [
      [0.765, -0.042, 0.845],
      [0.77, -0.162, 0.89],
      [0.779, -0.343, 0.925],
    ],
    [0.041, 0.092, 0.142],
  );
  yield;
  const { head, blink, speak } = raccoon(body);
  yield;
  const order = group(body, -0.574, 0.82, 0.115),
    sip = group(body, 0.601, 0.797, 0.187);
  for (const [s, arm] of [
    [-1, order],
    [1, sip],
  ]) {
    yield;
    form(
      arm,
      robe,
      [
        [0, 0, 0],
        [s * 0.321, -0.106, 0.253],
        [s * 0.401, -0.314, 0.641],
      ],
      [0.226, 0.273, 0.259, 0.241],
    );
    bar(arm, gold, [s * 0.392, -0.289, 0.578], [s * 0.406, -0.318, 0.656], 0.248, 0.25, 'metal', 22);
    for (let i = 0; i < 18; i++) {
      const a = (tau * i) / 18;
      jewel(
        arm,
        0xffbc60,
        s * 0.377 + 0.259 * Math.sin(a),
        -0.286 + 0.255 * Math.cos(a),
        0.538 + 0.032 * Math.cos(a),
        0.018,
        0.018,
        0.036,
        'metal',
      );
    }
    bar(arm, cream, [s * 0.404, -0.314, 0.653], [s * 0.425, -0.348, 0.735], 0.194, 0.171, 'wood', 20);
    ball(arm, charcoal, s * 0.422, -0.356, 0.819, 0.187, 0.169, 0.192);
    for (let j = 0; j < 4; j++)
      ball(arm, charcoal, s * (0.326 + j * 0.065), -0.447, 0.927, 0.054, 0.108, 0.077);
  }
  form(
    order,
    charcoal,
    [
      [-0.36, -0.313, 0.826],
      [-0.446, -0.253, 1.064],
      [-0.534, -0.247, 1.236],
    ],
    [0.085, 0.069, 0.048, 0.004],
  );
  yield;
  const cup = teacup(group(sip, 0.387, -0.375, 0.783));
  yield;
  for (const obj of [body, order, sip, g]) bake(obj);
  let point = 0;
  return (game, t, dt, yaw) => {
    const act = game.acting;
    const emphasis = act?.gesture || 0;
    const gasp = act?.shock || 0;
    const scoff = act?.amused || 0;
    point = damp(
      point,
      act ? 0.41 * act.voice + 0.61 * emphasis : game.phase === 'order' || game.phase === 'run' ? 1 : 0,
      7,
      dt,
    );
    trackHead(head, yaw + 0.39 * (act?.neck || 0), t, dt, 1.08);
    const startle = game.phase === 'reflect' ? Math.sin((pi * game.clock) / 0.58) : 0;
    head.rotation.x =
      0.089 +
      0.061 * Math.sin(t * 2.34) -
      0.124 * point -
      0.249 * startle -
      0.28 * gasp +
      0.17 * (act?.nod || 0);
    const cough = scoff ? scoff * Math.pow(Math.sin(13 * act.age), 4) : 0;
    head.rotation.z += 0.13 * scoff - 0.15 * gasp - 0.16 * cough;
    head.rotation.x += 0.148 * cough;
    body.rotation.x = -0.146 * startle - 0.115 * gasp + 0.078 * emphasis;
    body.rotation.y = damp(body.rotation.y, clamp(yaw * 0.23, -0.34, 0.34), 5, dt);
    body.position.y = 1.15 + 0.019 * Math.sin(3 * t) + 0.059 * cough;
    order.rotation.x = -0.099 - point * 0.602 - 0.39 * gasp;
    order.rotation.y = 0.091 + point * (0.142 - clamp(yaw, -1, 1) * 0.68);
    // The evidence catches him halfway through a sip. He pulls back,
    // then steadies the cup while attempting to carry on.
    const tilt = (1 - point) * (0.5 + 0.5 * Math.cos(1.88 * t)) + 0.316 * startle + 0.44 * gasp;
    sip.rotation.set(-0.127 - 0.611 * tilt, -0.169 - 0.369 * tilt, 0.12 * tilt);
    cup.rotation.x = 0.148 + 0.478 * tilt;
    cup.rotation.z = (game.wobble || 0) + 0.22 * cough;
    sip.rotation.z += 0.23 * gasp - 0.5 * cup.rotation.z;
    speak((act?.syllable || 0) + 0.94 * gasp + 0.32 * scoff + 0.29 * cough, scoff);
    brush.rotation.y = (walking ? pi : 0) + 0.128 * Math.sin(2.746 * t);
    if (stride) {
      stride(game);
      body.rotation.z = 0.05 * game.motion * Math.sin(game.stride);
      order.rotation.x += 0.29 * game.motion * Math.sin(game.stride);
    }
    blink(t, act, startle);
  };
}

export function biscuit(g) {
  return buildStep(buildBiscuit(g), true);
}
export function* buildBiscuit(g) {
  const tan = 0xd58a4d,
    muzzle = 0xffdeb2,
    root = group(g, 0, 0.543, 0),
    legs = [];
  pelt(root, tan, 0, 0.007, -0.121, 0.386, 0.39, 0.59);
  pelt(root, muzzle, 0, -0.027, 0.167, 0.323, 0.363, 0.367);
  const head = group(root, 0, 0.276, 0.398);
  const nub = group(root, 0, 0.026, -0.576);
  form(
    nub,
    tan,
    [
      [0, 0, 0],
      [0, 0.04, -0.208],
      [0.029, 0.186, -0.224],
      [0.048, 0.195, -0.117],
    ],
    [0.079, 0.087, 0.053, 0.037, 0.001],
  );
  bake(nub);
  pelt(head, tan, 0, 0.039, 0, 0.479, 0.427, 0.426);
  pelt(head, 0xffeddb, 0, 0.121, 0.224, 0.086, 0.312, 0.187);
  yield;
  const jaw = group(head, 0, -0.183, 0.261);
  pelt(jaw, muzzle, 0, -0.05, 0.116, 0.287, 0.151, 0.233);
  ball(jaw, 0x5a2726, 0, 0.045, 0.134, 0.266, 0.048, 0.196);
  ball(jaw, 0xf37d80, 0, 0.028, 0.293, 0.114, 0.034, 0.107);
  const collar = group(root, 0, 0.126, 0.341);
  collar.rotation.x = -0.357;
  post(collar, 0x782e69, 0, 0, 0, 0.429, 0.425, 0.138, 32);
  for (const y of [-0.066, 0.066]) hoop(collar, 0xd88943, 0, y, 0, 0.427, 0.012);
  for (let j = 0; j < 14; j++)
    ball(
      collar,
      gold,
      0.427 * Math.cos((j * tau) / 14),
      0,
      0.427 * Math.sin((j * tau) / 14),
      0.018,
      0.018,
      0.018,
      'metal',
    );
  for (const s of sides) {
    for (const d of sides) {
      bar(collar, gold, [s * 0.436, d * 0.058, -0.078], [s * 0.436, d * 0.058, 0.078], 0.011, 0.011, 'metal');
      bar(collar, gold, [s * 0.436, -0.058, d * 0.078], [s * 0.436, 0.058, d * 0.078], 0.011, 0.011, 'metal');
    }
    bar(collar, gold, [s * 0.441, 0, -0.079], [s * 0.446, 0, 0.034], 0.009, 0.009, 'metal');
  }
  const tag = group(collar, 0, -0.124, 0.438);
  post(tag, 0xf4ae47, 0, 0, 0, 0.085, 0.085, 0.026, 22, 'metal').rotation.x = pi / 2;
  ring(tag, 0xffda85, 0, 0, 0.015, 0.081, 0.009, 'metal');
  ball(tag, 0x80511c, 0, -0.014, 0.019, 0.034, 0.025, 0.009);
  for (const x of [-0.031, 0, 0.031]) ball(tag, 0x80511c, x, 0.023 - Math.abs(x) * 0.33, 0.018, 0.012);
  yield;
  const ears = [];
  for (const s of sides) {
    const ear = group(head, 0.286 * s, 0.286, -0.025);
    form(
      ear,
      0x995128,
      [
        [0, 0, 0],
        [s * 0.094, 0.062, 0.052],
        [s * 0.173, -0.042, 0.096],
        [s * 0.123, -0.177, 0.124],
      ],
      [0.121, 0.126, 0.117, 0.026, 0.003],
      0.719,
    );
    ears.push(bake(ear));
    pelt(head, muzzle, s * 0.164, -0.094, 0.354, 0.199, 0.202, 0.179).rotation.z = 0.36 * s;
    for (let j = 0; j < 5; j++)
      ball(
        head,
        0x885034,
        s * (0.103 + 0.035 * j),
        -0.096 - 0.033 * (j % 2),
        0.528 - 0.005 * Math.abs(j - 2),
        0.009,
      );
    form(
      head,
      0x7f4127,
      [
        [s * 0.05, 0.154, 0.436],
        [s * 0.141, 0.217, 0.414],
        [s * 0.259, 0.232, 0.364],
        [s * 0.332, 0.191, 0.27],
      ],
      [0.046, 0.056, 0.043, 0.007],
      0.79,
    );
    form(
      jaw,
      0xfff6dd,
      [
        [s * 0.125, -0.033, 0.322],
        [s * 0.128, 0.042, 0.315],
        [s * 0.116, 0.102, 0.299],
      ],
      [0.042, 0.033, 0.005],
    );
    for (const d of [-1, 1]) {
      const limb = group(root, s * 0.223, -0.022, d === 1 ? 0.214 : -0.439);
      pelt(limb, tan, 0, -0.102, 0, 0.169, d === 1 ? 0.183 : 0.216, 0.181);
      const shin = group(limb, 0, -0.217, 0);
      form(
        shin,
        tan,
        [
          [0, 0.024, 0],
          [0, -0.143, d === 1 ? -0.042 : 0.057],
          [0, -0.234, 0.011],
        ],
        [0.129, 0.113, 0.088],
      );
      ball(shin, muzzle, 0, -0.207, 0.058, 0.131, 0.091, 0.153);
      for (let j = -1; j <= 1; j++) {
        ball(shin, muzzle, j * 0.074, -0.233, 0.151, 0.051, 0.061, 0.081);
        ball(shin, 0x54332a, j * 0.074, -0.258, 0.214, 0.019, 0.019, 0.028);
      }
      bake(shin);
      bake(limb);
      legs.push({ limb, shin, s, d });
    }
  }
  yield;
  const blink = eyes(head, 0.173, 0.135, 0.34, 0.114, 'dog');
  ball(head, 0x291d26, 0, 0.038, 0.491, 0.133, 0.094, 0.094, 'paint');
  for (const s of sides) ball(head, 0x150d1a, 0.06 * s, 0.049, 0.571, 0.03, 0.026, 0.016);
  yield;
  for (const item of [tag, collar, jaw, head, root]) bake(item);
  let cycle = 0;
  return (game, t, dt, yaw = 0) => {
    const run = game.phase === 'run',
      rest = game.phase === 'rest',
      order = game.phase === 'order';
    const wind = order ? clamp(game.clock / game.warning, 0, 1) : 0;
    const leap = (game.pass.slam && run) || game.phase === 'reflect';
    const trot = order ? Math.sin(pi * Math.min(1, wind / 0.66)) : 0;
    const rate = run ? 22 : rest ? 14 : 6 + 13 * trot;
    cycle += dt * rate;
    const pace = run ? 1 : rest ? 0.64 * Math.max(0, 1 - game.clock * 3) : 0.79 * trot,
      stance = wind ** 3;
    root.position.y =
      0.543 + 0.064 * pace * Math.abs(Math.sin(cycle)) - 0.082 * stance + 0.009 * Math.sin(t * 6);
    root.rotation.x = 0.108 * stance + (run ? 0.086 * Math.sin(cycle) : 0.01);
    head.rotation.x = -0.067 + 0.062 * Math.cos(cycle) - 0.15 * stance;
    const perk = game.perk || 0;
    head.rotation.y = damp(head.rotation.y, clamp(yaw, -0.72, 0.72), 11, dt);
    head.rotation.z = 0.052 * Math.sin(t * 3) + 0.38 * perk;
    head.rotation.x -= 0.21 * perk;
    jaw.rotation.x = damp(
      jaw.rotation.x,
      run ? 0.5 : order ? 0.09 + 0.35 * Math.max(0, Math.sin(cycle * 2)) : 0.029,
      15,
      dt,
    );
    tag.rotation.x = 0.19 * pace * Math.sin(cycle * 1.6);
    nub.rotation.y = (0.49 + 0.36 * perk) * Math.cos(cycle * 1.3);
    ears.forEach(
      (ear, i) =>
        (ear.rotation.x = -pace * (0.217 + 0.289 * Math.sin(cycle + i * 0.42)) + perk * (i ? 0.63 : -0.42)),
    );
    for (const { limb, shin, s, d } of legs) {
      const step = Math.sin(cycle + s * 0.61 + (d === 1 ? 0 : pi));
      limb.rotation.x = (leap ? -0.79 * d : step * 0.818 * pace) + 0.531 * stance * d;
      shin.rotation.x = 0.63 * pace * Math.max(0, d * step) - 0.597 * stance * d;
    }
    blink(t + 0.48, game.acting, perk);
  };
}
