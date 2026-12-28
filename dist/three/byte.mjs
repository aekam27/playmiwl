import { T, buildStep, group, ball, bar, post, block, ring, rounded, bake, pi, damp, glow } from './mesh.mjs';
import { sides, form, eyes, mouth, pipe, pelt, trackHead, walkingLegs } from './cast.mjs';
const purple = 0x482059,
  hood = 0x351b47,
  cyan = 0x35ffe5,
  pink = 0xff37c5,
  black = 0x170e2c,
  lime = 0xc1e926;

function laptop(g) {
  const lid = group(g, 0, 0.812, 1.074);
  lid.rotation.x = 0.249;
  rounded(lid, 0x26112a, 0, 0.445, 0, 1.636, 0.963, 0.11, 0.047, 'metal');
  rounded(lid, 0x56234f, 0, 0.446, 0.048, 1.608, 0.948, 0.045, 0.022);
  rounded(lid, 0x102039, 0, 0.439, -0.063, 1.551, 0.879, 0.021, 0.009);
  ring(lid, pink, 0, 0.493, 0.083, 0.215, 0.023, 'light').scale.y *= 0.804;
  for (let j = -1; j <= 1; j++) ball(lid, 0xffb2ce, j * 0.09, 0.493, 0.091, 0.019, 0.02, 0.019, 'light');
  bar(lid, pink, [-0.056, 0.332, 0.079], [-0.141, 0.218, 0.079], 0.037, 0.006, 'light');
  glow(lid, 0, 0.49, 0.137, pink, 1.026, 0.36);
  // A live terminal is visible from behind Byte.
  const rows = [];
  for (let j = 0; j < 11; j++) {
    const line = group(lid, -0.643, 0.074 + j * 0.069, -0.079);
    for (let i = 0; i < 4; i++)
      block(
        line,
        (i + j) % 3 ? cyan : pink,
        0.148 + 0.307 * i,
        0,
        0,
        0.117 + 0.139 * Math.cos(j + i) ** 2,
        0.019,
        0.009,
        'light',
      );
    rows.push(bake(line, false, false));
  }
  rounded(g, 0x271739, 0, 0.792, 0.639, 1.626, 0.067, 1.017, 0.031, 'metal');
  for (let i = -6; i <= 6; i++)
    for (let j = 0; j < 4; j++) block(g, black, i * 0.11, 0.844, 0.64 + j * 0.099, 0.096, 0.028, 0.081);
  for (let i = -5; i <= 5; i++) block(g, cyan, i * 0.128, 0.795, 1.153, 0.083, 0.008, 0.012, 'light');
  bake(lid);
  return (t) =>
    rows.forEach((r, i) => (r.scale.x = 0.5 + 0.5 * Math.cos(i + Math.floor(t * 4 + i * 0.121)) ** 2));
}
const green = 0x95cc27;
function byteHead(shoulders) {
  const head = group(shoulders, 0, 1.328, 0);
  pelt(head, green, 0, 0, 0, 0.931, 0.736, 0.842, 'scale');
  pelt(head, lime, 0, -0.213, 0.43, 0.874, 0.389, 0.623, 'scale');
  const grin = [];
  for (let i = 0; i <= 20; i++) {
    const x = (i - 10) * 0.078;
    grin.push([x, -0.257 + 0.317 * x * x, 0.438 + 0.611 * Math.sqrt(1 - (x / 0.89) ** 2)]);
  }
  pipe(head, 0x48272d, grin, 0.019, 'wood', 26);
  for (let i = 0; i < 10; i++) {
    const a = 0.158 + 0.254 * i,
      b = 0.255 + 0.283 * i;
    form(
      head,
      i % 3 === 0 ? 0x12c9b2 : 0x17aaae,
      [
        [0, 0.624 * Math.sin(a), 0.674 * Math.cos(a)],
        [0, 0.887 * Math.sin(b), 0.944 * Math.cos(b)],
        [0, 1.061 * Math.sin(b) - 0.034, 1.141 * Math.cos(b) - 0.216],
      ],
      [0.162, 0.177, 0.119, 0.013, 0.002],
      0.713,
      'wood',
      9,
      10,
    );
  }
  for (let i = -1; i <= 1; i++)
    pipe(
      head,
      i === 0 ? 0x26182f : 0x824172,
      Array.from({ length: 21 }, (_, j) => [
        Math.cos((pi * j) / 20) * 0.995,
        Math.sin((pi * j) / 20) * 0.898,
        0.048 + i * 0.069,
      ]),
      0.062,
      'metal',
      28,
    );
  for (const s of sides) {
    pelt(head, 0x7cc224, s * 0.441, 0.217, 0.536, 0.423, 0.386, 0.358, 'scale');
    form(
      head,
      0x34b491,
      [
        [s * 0.131, 0.296, 0.964],
        [s * 0.396, 0.473, 0.874],
        [s * 0.726, 0.504, 0.648],
        [s * 0.838, 0.458, 0.432],
      ],
      [0.041, 0.081, 0.053, 0.001],
    );
    ball(head, 0x514b15, s * 0.147, -0.071, 0.984, 0.029, 0.036, 0.044);
    for (let j = 0; j < 11; j++) {
      const a = j * 2.45;
      ball(
        head,
        0x73a627,
        s * (0.558 + 0.066 * Math.sin(a)),
        -0.111 + 0.051 * Math.cos(a),
        0.886 - j * 0.004,
        0.016,
      );
    }
    for (const [x, r, h, c] of [
      [0.921, 0.402, 0.237, black],
      [1.061, 0.356, 0.133, 0x713577],
      [1.139, 0.286, 0.091, 0x281a41],
    ]) {
      post(head, c, s * x, 0.047, 0, r, r, h, 36, 'metal').rotation.z = pi / 2;
    }
    ring(head, pink, s * 1.193, 0.048, 0, 0.238, 0.026, 'light', 38).rotation.y = pi / 2;
    glow(head, s * 1.214, 0.048, 0, pink, 0.831, 0.348);
  }
  const blink = eyes(head, 0.41, 0.157, 0.804, 0.249);
  pipe(
    head,
    black,
    [
      [1.068, -0.116, 0.077],
      [1.087, -0.314, 0.442],
      [0.733, -0.312, 0.891],
    ],
    0.03,
    'wood',
  );
  ball(head, pink, 0.718, -0.312, 0.929, 0.091, 0.043, 0.051, 'light');
  bake(head);
  return { head, blink, speak: mouth(head, -0.256, 1.044, 0.23, 0.11) };
}

// Share the hearing model's scales, headset and facial rig. The bike has
// its own seated pose so the wrists and feet stay on the controls.
export function byteRider(chassis) {
  const g = group(chassis, 0, 0, 0);
  const shoulders = group(g, 0, 1.22, 0.08);
  shoulders.scale.setScalar(0.365);
  shoulders.rotation.y = pi;
  const { head, blink } = byteHead(shoulders);
  pelt(shoulders, purple, 0, 0, 0, 0.77, 0.91, 0.68);
  ball(shoulders, hood, 0, 0.57, -0.36, 0.78, 0.41, 0.53);
  ring(shoulders, pink, 0, 0.63, 0, 0.66, 0.04, 'light').rotation.x = pi * 0.5;
  for (const s of sides) {
    form(
      g,
      hood,
      [
        [s * 0.12, 1.05, 0.16],
        [s * 0.25, 0.86, -0.09],
        [s * 0.32, 0.58, 0.122],
      ],
      [0.153, 0.122, 0.068],
    );
    ball(g, black, s * 0.318, 0.548, 0.09, 0.088, 0.076, 0.144);
    ball(g, lime, s * 0.318, 0.55, -0.015, 0.079, 0.058, 0.064);
    form(
      g,
      purple,
      [
        [s * 0.16, 1.36, 0.01],
        [s * 0.332, 1.19, -0.132],
        [s * 0.35, 1.167, -0.406],
      ],
      [0.13, 0.105, 0.067],
    );
    ball(g, lime, s * 0.35, 1.173, -0.446, 0.091, 0.085, 0.087);
    for (let i = -1; i <= 1; i++)
      bar(g, green, [s * 0.35 + i * 0.036, 1.19, -0.487], [s * 0.35 + i * 0.036, 1.134, -0.51], 0.018, 0.014);
    pipe(
      g,
      pink,
      [
        [s * 0.227, 1.307, 0.067],
        [s * 0.422, 1.218, -0.134],
        [s * 0.417, 1.187, -0.35],
      ],
      0.01,
      'light',
    );
  }
  const tail = group(g, 0, 1.04, 0.324);
  const coil = [
    [0, 0, 0],
    [0.102, 0.033, 0.211],
  ];
  for (let i = 0; i < 32; i++) {
    const r = 0.212 - i * 0.0061,
      a = -2.04 + i * 0.259;
    coil.push([0.204 + r * Math.cos(a), 0.222 + r * Math.sin(a), 0.298 + 0.001 * i]);
  }
  form(tail, green, coil, [0.075, 0.061, 0.051, 0.04, 0.027, 0.012], 1, 'wood', 52, 10);
  bake(shoulders);
  bake(tail);
  bake(g);
  return {
    animate(p, t, dt) {
      blink(t);
      shoulders.rotation.x = damp(shoulders.rotation.x, p.turbo ? -0.435 : -0.253, 9, dt);
      head.rotation.x = -shoulders.rotation.x * 0.48 + 0.03 * Math.sin(t * 4);
      head.rotation.y = 0.37 * Math.sin(t * 1.84) - p.steer * 0.25;
      tail.rotation.z = 0.085 * Math.sin(t * 4.38);
      tail.rotation.x = p.turbo ? -0.24 : 0;
    },
  };
}

export function byte(g, walking = false) {
  return buildStep(buildByte(g, walking), true);
}
export function* buildByte(g, walking = false) {
  const terminal = walking ? null : laptop(g);
  const stride = walking ? walkingLegs(g, hood, cyan) : null;
  yield;
  const back = group(g, 0, 0, -0.248);
  const coil = [];
  for (let i = 0; i <= 38; i++) {
    const a = -1.97 + i * 0.239,
      r = 0.746 - i * 0.0172;
    coil.push([1.104 + r * Math.cos(a), 1.081 + r * Math.sin(a), -0.183 + 0.0026 * i]);
  }
  const points = [[0, 0.355, 0.162], [0.477, 0.213, -0.103], ...coil];
  form(back, green, points, [0.221, 0.191, 0.137, 0.124, 0.103, 0.095, 0.081, 0.023], 1, 'wood', 84, 16);
  pipe(
    back,
    0x14a997,
    points.map(([x, y, z], i) => [x, y, z - 0.2 + i * 0.0037]),
    0.042,
    'wood',
    83,
  );
  bake(back);
  yield;
  const shoulders = group(g, 0, 1.051, 0);
  pelt(shoulders, purple, 0, 0.172, -0.031, 0.746, 0.858, 0.646);
  const cowl = ring(shoulders, 0x612574, 0, 0.778, -0.036, 0.663, 0.192, 'wood', 44);
  cowl.rotation.x = pi * 0.56;
  ball(shoulders, hood, 0, 0.706, -0.461, 0.747, 0.569, 0.421);
  for (const y of [0.617, 0.752])
    pipe(
      shoulders,
      0x702578,
      [
        [-0.672, y, -0.43],
        [0, y - 0.131, -0.854],
        [0.672, y, -0.43],
      ],
      0.037,
      'wood',
    );
  const hands = [];
  const reach = new T.Vector3(-0.064, -0.526, 0.657).normalize(),
    ear = new T.Vector3(),
    headsetTurn = new T.Quaternion();
  yield;
  for (const s of sides) {
    if (!walking) {
      form(
        g,
        hood,
        [
          [s * 0.316, 0.491, 0],
          [s * 0.972, 0.461, 0.231],
          [s * 1.164, 0.431, 0.349],
          [s * 0.871, 0.318, 0.72],
          [s * 0.204, 0.219, 0.799],
        ],
        [0.344, 0.322, 0.293, 0.254, 0.195],
      );
      form(
        g,
        lime,
        [
          [s * 0.437, 0.199, 0.769],
          [s * 0.106, 0.201, 0.866],
          [-s * 0.43, 0.162, 1.026],
          [-s * 0.739, 0.123, 1.052],
        ],
        [0.155, 0.141, 0.113, 0.083, 0.01],
      );
      pipe(
        g,
        pink,
        [
          [s * 1.191, 0.322, 0.643],
          [s * 0.912, 0.424, 0.933],
          [s * 0.66, 0.421, 0.987],
        ],
        0.017,
        'light',
      );
    }
    pipe(
      shoulders,
      pink,
      [
        [s * 0.359, 0.68, 0.497],
        [s * 0.326, 0.417, 0.592],
        [s * 0.334, 0.172, 0.623],
      ],
      0.014,
      'light',
    );
    const sleeve = group(shoulders, s * 0.527, 0.465, 0);
    const upper = group(sleeve, -s * 0.527, -0.465, 0);
    form(
      upper,
      purple,
      [
        [s * 0.527, 0.465, 0],
        [s * 0.82, 0.181, 0.294],
        [s * 0.811, -0.014, 0.512],
        [s * 0.601, -0.059, 0.681],
      ],
      [0.235, 0.204, 0.193, 0.176],
    );
    pipe(
      upper,
      cyan,
      [
        [s * 0.669, 0.516, 0.086],
        [s * 0.872, 0.32, 0.281],
        [s * 0.982, 0.114, 0.508],
      ],
      0.021,
      'light',
    );
    const wrist = group(upper, s * 0.591, -0.061, 0.657);
    wrist.rotation.y = -s * 0.784;
    ring(wrist, cyan, 0, 0, 0, 0.153, 0.024, 'light');
    pelt(wrist, green, 0, 0, 0.112, 0.143, 0.118, 0.156, 'scale');
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.089;
      form(
        wrist,
        lime,
        [
          [x, 0, 0.118],
          [x, -0.008, 0.253],
          [x, -0.102, 0.301],
          [x, -0.136, 0.299],
        ],
        [0.058, 0.052, 0.044, 0.008],
      );
    }
    if (walking && s === 1) {
      rounded(wrist, black, 0, 0.19, 0.222, 0.37, 0.57, 0.067, 0.044);
      block(wrist, cyan, 0, 0.196, 0.184, 0.33, 0.49, 0.014, 'light');
      ball(wrist, pink, -0.095, 0.39, 0.26, 0.042, 0.041, 0.01, 'light');
    }
    bake(upper);
    hands.push({ wrist: bake(wrist), sleeve, lift: 0 });
  }
  yield;
  const { head, blink, speak } = byteHead(shoulders);
  yield;
  bake(shoulders);
  bake(g);
  return (game, t, dt, yaw) => {
    terminal?.(t);
    stride?.(game);
    const act = game.acting;
    const jolt = act?.shock || 0;
    const boast = act?.gesture || 0;
    const hush = act?.hush || 0;
    const laugh = act?.amused || 0;
    const press = act?.press || 0,
      smug = act?.smug || 0,
      check = act?.check || 0;
    blink(t, act);
    speak((act?.syllable || 0) + jolt + laugh * 0.45, laugh + smug);
    trackHead(head, yaw + 0.48 * (act?.neck || 0), t, dt, 0.72);
    head.rotation.x =
      0.193 +
      0.045 * Math.sin(4 * t) +
      (act ? -0.14 * act.voice + 0.14 * act.nod : game.phase === 'order' ? -0.147 : 0) -
      0.29 * jolt +
      0.27 * press -
      0.18 * smug +
      0.36 * check;
    head.rotation.z += 0.15 * hush - 0.15 * boast - 0.17 * smug + 0.23 * check;
    shoulders.rotation.x = 0.137 * hush - 0.14 * jolt + 0.126 * press - 0.076 * smug;
    shoulders.rotation.z = 0.087 * (act?.lean || 0) - 0.113 * check;
    back.rotation.y = Math.sin(t * 2.28) * 0.091;
    shoulders.position.y = (walking ? 1.52 : 1.051) + 0.014 * Math.sin(t * 3.715);
    if (walking) {
      shoulders.rotation.y = 0.115 * game.motion * Math.sin(game.stride);
      back.position.y = 0.45;
      back.rotation.y += 0.3;
    }
    hands.forEach((hand, i) => {
      const { wrist, sleeve } = hand;
      // Cup a hand by the mic, then suddenly get very busy typing.
      const whisper =
        i === 0 && (act ? hush > 0.1 : game.phase === 'order' && game.clock < game.warning * 0.57);
      const type = act ? (1 - act.voice) * (1 - act.attention) : 1;
      // Double tap mute with one hand, then check the headset as
      // though it was a hardware issue all along.
      const jab = i === 1 ? press : 0;
      const headset = i === 0 ? T.MathUtils.smoothstep(check, 0.06, 0.76) : 0;
      sleeve.rotation.set(0, 0, 0);
      sleeve.rotation.z = (i ? 1 : -1) * (0.27 * jolt + 0.13 * boast);
      sleeve.rotation.x = hand.lift = damp(
        hand.lift,
        whisper
          ? -1.42
          : walking
            ? i === 1
              ? -0.53
              : 0.42 * game.motion * Math.sin(game.stride)
            : -0.32 * boast - 0.55 * jolt + 0.38 * jab - 0.21 * smug,
        9,
        dt,
      );
      // Target the moving earpiece in shoulder space. Keep the wrist
      // aligned with the forearm as the hand comes around the face.
      sleeve.scale.setScalar(1);
      if (headset > 0) {
        ear.set(-1.245, 0.044, 0.18).applyQuaternion(head.quaternion).add(head.position).sub(sleeve.position);
        const length = ear.length();
        headsetTurn.setFromUnitVectors(reach, ear.normalize());
        sleeve.quaternion.slerp(headsetTurn, headset);
        sleeve.scale.setScalar(1 + headset * (T.MathUtils.clamp(length / 1.03, 0.91, 1.16) - 1));
      }
      wrist.rotation.y = (i === 0 ? 1 : -1) * 0.784 - 0.86 * headset;
      wrist.rotation.x = damp(
        wrist.rotation.x,
        whisper
          ? -0.462
          : 0.079 + type * 0.17 * Math.cos(t * 19 + i * pi) - 0.22 * jolt + 0.68 * headset + 0.57 * jab,
        22,
        dt,
      );
    });
  };
}
