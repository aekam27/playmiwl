import {
  T,
  pi,
  tau,
  group,
  ball,
  ring,
  bar,
  rounded,
  bake,
  clamp,
  damp,
  rng,
  compact,
  lean,
} from './mesh.mjs';
import { surface, texture, drawMesh, patch } from './surface.mjs';
import { form, pipe, stitch, sides } from './cast.mjs';
import { plumage, crest } from './plumage.mjs';

const ebony = 0x20141a,
  gold = 0xeaa854;
let amber, down;
function eyeMap() {
  return (amber ??= texture(320, 320, (c, w) => {
    const random = rng(714);
    const grad = c.createRadialGradient(160, 160, 0, 160, 160, 160);
    for (const [at, col] of [
      [0, '#1a090b'],
      [0.43, '#200b0c'],
      [0.49, '#7c2c0d'],
      [0.66, '#bf5c16'],
      [0.827, '#8c3307'],
      [0.96, '#481810'],
      [1, '#270f0b'],
    ])
      grad.addColorStop(at, col);
    c.fillStyle = grad;
    c.fillRect(0, 0, w, w);
    c.translate(160, 160);
    for (let i = 0; i < 680; i++) {
      c.rotate(tau / 680);
      c.lineWidth = random() * 2.2 + 0.42;
      c.strokeStyle = i % 3 ? '#ffa43260' : '#44190d82';
      c.beginPath();
      c.moveTo(78 + random() * 19, 0);
      c.quadraticCurveTo(121, random() * 12 - 6, 118 + 28 * random(), 2);
      c.stroke();
    }
    const lid = c.createLinearGradient(0, -155, 0, 155);
    lid.addColorStop(0, '#19090bfa');
    lid.addColorStop(0.41, '#22090ed8');
    lid.addColorStop(0.66, '#3d110923');
    lid.addColorStop(1, '#ffad1336');
    c.fillStyle = lid;
    c.fillRect(-160, -160, 320, 320);
  }));
}
let disk;
function face(g) {
  if (disk) return drawMesh(g, disk.geometry, disk.material);
  // Heart-shaped facial disk. The cleft above the bridge of the spectacles
  // deepens near the edge of the disk and flows into the orange brow.
  const geo = surface(lean ? 40 : compact ? 56 : 112, lean ? 22 : compact ? 30 : 52, (u, v) => {
    const a = u * tau,
      r = Math.sin(pi * v),
      x = r * Math.sin(a),
      y = r * Math.cos(a);
    const notch = Math.exp(-Math.abs(x) * 15) * Math.max(0, y) ** 5;
    const soft = 0.0021 * Math.sin(63 * a) * r ** 8;
    return [
      x * (0.524 - 0.021 * y),
      -0.029 + (0.392 + soft) * y - 0.12 * notch,
      0.124 + 0.395 * Math.cos(pi * v) + 0.078 * y - 0.072 * notch,
    ];
  });
  down ??= texture(1024, 256, (c, w, h) => {
    const random = rng(2454);
    const base = c.createLinearGradient(0, 0, 0, h * 0.57);
    base.addColorStop(0, '#fff3d7');
    base.addColorStop(0.49, '#ffeac9');
    base.addColorStop(0.82, '#ffe3bf');
    base.addColorStop(1, '#df9257');
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 18000; i++) {
      const x = random() * w,
        y = random() * 152 - 3;
      const f = 5 + random() * 10;
      c.beginPath();
      c.moveTo(x, y);
      c.strokeStyle = i % 3 ? '#fff8dc79' : '#ac5c2938';
      c.lineWidth = 0.31 + random() * 0.841;
      c.lineTo(x + 2 * Math.sin(x * 0.039) + random() * 4 - 2, y + f);
      c.stroke();
    }
    // Radial strands merge orange contour feathers into the cream mask at
    // the brow. The heart-shaped border stays in place through every turn.
    for (let i = 0; i < w; i++) {
      const a = Math.min(i, w - i) / w;
      const y = 38 + 53 * (1 - Math.exp(-a * 27)) + 33 * Math.min(1, a * 3.4);
      const shade = c.createLinearGradient(i, y - 5, i, y + 50);
      shade.addColorStop(0, '#df6516');
      shade.addColorStop(0.69, '#f67a0d');
      shade.addColorStop(1, '#fc8b15');
      c.fillStyle = shade;
      c.fillRect(i, y, 1, h - y);
      for (let j = 0; j < 11; j++) {
        const sy = y + random() * 48 - 4;
        c.strokeStyle = j % 3 ? '#ffb34187' : '#991d006a';
        c.lineWidth = 0.5 + random();
        c.beginPath();
        c.moveTo(i, sy);
        c.lineTo(i + (i > w / 2 ? 1 : -1) * random() * 9, sy + 7 + random() * 19);
        c.stroke();
      }
    }
    for (const s of sides) {
      const a = s < 0 ? 0.744 : 0.256;
      const shade = c.createRadialGradient(w * a, 38, 10, w * a, 38, 54);
      shade.addColorStop(0, '#80301875');
      shade.addColorStop(1, '#83391100');
      c.fillStyle = shade;
      c.fillRect(w * a - 54, 0, 108, 116);
    }
  });
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  const painted = drawMesh(
    g,
    geo,
    lean
      ? new T.MeshLambertMaterial({ map: down })
      : new T.MeshStandardMaterial({ map: down, bumpMap: down, bumpScale: 0.0045, roughness: 0.91 }),
  );
  disk = { geometry: painted.geometry, material: painted.material };
}
function eye(head, s) {
  const g = group(head, s * 0.191, -0.006, 0.46);
  g.rotation.y = s * 0.376;
  ball(g, 0xba7247, 0, 0.011, -0.019, 0.163, 0.155, 0.081);
  ball(g, 0xffefd8, 0, 0, 0, 0.156, 0.149, 0.079);
  const gaze = group(g, -s * 0.014, 0.001, 0.065);
  const lens = new T.SphereGeometry(1, compact ? 20 : 36, compact ? 14 : 24);
  const p = lens.attributes.position,
    uv = lens.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + 0.5 * p.getX(i), 0.5 + 0.5 * p.getY(i));
  const iris = drawMesh(
    gaze,
    lens,
    lean
      ? new T.MeshLambertMaterial({ map: eyeMap() })
      : new T.MeshStandardMaterial({ map: eyeMap(), roughness: 0.43 }),
  );
  iris.scale.set(0.083, 0.102, 0.037);
  ball(gaze, 0x1c0c0b, 0, 0.017, 0.028, 0.05, 0.063, 0.017, 'paint');
  ball(gaze, 0xfffff1, -0.025, 0.057, 0.046, 0.024, 0.022, 0.009, 'light');
  ball(gaze, 0xffe1a3, 0.036, -0.046, 0.042, 0.008, 0.009, 0.003, 'light');
  // A lid rotates across the curved eye so the blink also works in profile.
  const lid = group(g);
  const edge = (a, b) => [
    0.17 * Math.cos(a),
    0.156 * Math.sin(a) * Math.sin(b),
    0.12 * Math.sin(a) * Math.cos(b),
  ];
  patch(lid, 0xe9b47d, 'wood', 30, 15, (u, v) => edge(pi * u, pi * v), true);
  const lash = Array.from({ length: 23 }, (_, j) => edge((pi * j) / 22, 0));
  pipe(lid, 0x5b2819, lash, 0.009, 'wood', 22);
  bake(lid);
  const brow = group(g);
  form(
    brow,
    0x62260f,
    [
      [s * -0.141, 0.059, 0.036],
      [s * -0.095, 0.13, 0.054],
      [s * -0.024, 0.163, 0.026],
      [s * 0.061, 0.161, 0.003],
      [s * 0.142, 0.085, -0.012],
    ],
    [0.008, 0.014, 0.016, 0.007, 0.001],
    0.78,
    'wood',
    17,
    8,
  );
  for (const o of [brow, gaze, g]) bake(o);
  return (blink, look, focus, expression) => {
    const { wide = 0, doubt = 0, squint = 0, side = 0, up = 0, wink = 0 } = expression || {};
    const shut = Math.max(blink, clamp(squint + (s > 0 ? wink : 0), 0, 1));
    lid.rotation.x = -1.235 + shut * 2.432;
    gaze.position.x = -s * 0.021 + clamp(look * 0.025 + side * 0.049, -0.06, 0.06);
    gaze.position.y = 0.003 + focus * 0.014 + 0.036 * up;
    const scale = 1 - 0.27 * wide + 0.07 * squint;
    gaze.scale.set(scale, scale, 1);
    brow.position.y = 0.007 * focus + 0.037 * wide + 0.055 * s * doubt - 0.02 * squint;
    brow.rotation.z = -0.205 * doubt + s * (squint * 0.22 - 0.09 * wide);
  };
}
function glasses(g) {
  for (const s of sides) {
    const lens = group(g, s * 0.202, -0.028, 0.569);
    lens.rotation.y = s * 0.399;
    // A continuous bent wire with flatter top and gently cambered sides.
    const frame = [];
    for (let j = 0; j <= 64; j++) {
      const a = (tau * j) / 64;
      const soft = (n) => Math.sign(n) * Math.abs(n) ** 0.456;
      const y = soft(Math.sin(a));
      const x = soft(Math.cos(a)) * (0.174 + 0.008 * y);
      frame.push([x, 0.131 * y + 0.006 * x * s, -0.239 * x * x]);
    }
    pipe(lens, ebony, frame, 0.0142, 'paint', 72);
    // Narrow highlights in the polished rim, clear glass and brass hinge pins.
    const glass = drawMesh(
      lens,
      new T.SphereGeometry(1, compact ? 16 : 24, compact ? 10 : 16),
      lean
        ? new T.MeshBasicMaterial({ color: 0xb9dcf7, transparent: true, opacity: 0.074, depthWrite: false })
        : new T.MeshPhongMaterial({
            color: 0x95ccfc,
            transparent: true,
            opacity: 0.057,
            depthWrite: false,
            specular: 0xffffff,
            shininess: 79,
          }),
      false,
      false,
    );
    glass.scale.set(0.162, 0.123, 0.021);
    rounded(lens, 0x19121b, 0.183 * s, 0.052, 0, 0.041, 0.042, 0.048, 0.011, 'paint');
    ball(lens, 0xe3bf84, 0.187 * s, 0.053, 0.025, 0.006, 0.006, 0.005, 'metal');
    bake(lens);
    form(
      g,
      ebony,
      [
        [s * 0.351, 0.024, 0.493],
        [s * 0.41, 0.012, 0.411],
        [s * 0.508, 0.031, 0.158],
        [s * 0.526, 0.016, -0.014],
        [s * 0.494, -0.054, -0.121],
      ],
      [0.017, 0.022, 0.021, 0.016, 0.009],
      0.71,
      'paint',
      20,
      9,
    );
    bar(g, 0xdaac61, [s * 0.43, 0.017, 0.364], [s * 0.435, 0.018, 0.351], 0.021, 0.022, 'metal');
  }
  pipe(
    g,
    0x241619,
    [
      [-0.047, 0.032, 0.623],
      [-0.022, 0.051, 0.635],
      [0, 0.056, 0.639],
      [0.022, 0.051, 0.635],
      [0.047, 0.032, 0.623],
    ],
    0.014,
    'paint',
  );
}
function bill(g) {
  const top = group(g, 0, -0.086, 0.536);
  form(
    top,
    0xffa415,
    [
      [0, 0.039, -0.042],
      [0, 0.009, 0.044],
      [0, -0.015, 0.079],
      [0, -0.061, 0.119],
      [0, -0.105, 0.124],
    ],
    [0.046, 0.062, 0.062, 0.041, 0.005],
    0.909,
    'paint',
    22,
    18,
  );
  for (const s of sides) {
    ball(top, 0x84411c, s * 0.037, 0.027, 0.081, 0.0064, 0.009, 0.005);
    pipe(
      top,
      0x882e11,
      [
        [s * 0.046, -0.001, 0.021],
        [s * 0.041, -0.041, 0.074],
        [s * 0.021, -0.083, 0.106],
        [0, -0.109, 0.121],
      ],
      0.0033,
      'wood',
    );
  }
  bake(top);
  const jaw = group(g, 0, -0.105, 0.541);
  form(
    jaw,
    0xd85909,
    [
      [0, 0.004, -0.039],
      [0, -0.003, 0.034],
      [0, -0.054, 0.087],
      [0, -0.084, 0.106],
    ],
    [0.039, 0.045, 0.024, 0.002],
    0.79,
    'paint',
  );
  bake(jaw);
  return jaw;
}

function* aviator(head) {
  const leather = 0x592b20,
    trim = 0x9e5831;
  const cap = group(head);
  // The fittings are rigid. Bake them with the cap so lifting the helmet
  // never adds independent draw calls for each buckle or goggle.
  function fit(part) {
    part.updateMatrix();
    for (const mesh of part.children.slice()) {
      mesh.applyMatrix4(part.matrix);
      cap.add(mesh);
    }
    cap.remove(part);
  }
  const edge = (a) => 0.16 + 0.39 * Math.cos(a) - 0.481 * Math.exp(-((Math.cos(a) * 3.56) ** 2));
  const shell = (a, b, r = 0) => [
    (0.584 + r) * Math.cos(b) * Math.sin(a),
    0.018 + (0.491 + r) * Math.sin(b),
    (0.565 + r) * Math.cos(b) * Math.cos(a) - 0.021,
  ];
  patch(cap, leather, 'wood', 96, 26, (u, v) => {
    const a = u * tau;
    return shell(a, edge(a) * (1 - v) + (pi / 2) * v);
  });
  const outline = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn((tau * i) / n));
  pipe(
    cap,
    0x381d15,
    outline(72, (a) => shell(a, edge(a), 0.003)),
    0.024,
    'wood',
    96,
  );
  const welt = outline(72, (a) => shell(a, edge(a) + 0.044, 0.008));
  // At low resolution the separate thread knots project to less than
  // one pixel. Keep the gold seam with a single narrow strip instead.
  if (lean) pipe(cap, 0xfac483, welt, 0.005, 'metal', 76);
  else stitch(cap, welt, 0.006, 0.025, 0xfac483);
  yield;
  for (const a of [0, 0.94, -0.94, pi, pi + 0.94, pi - 0.94]) {
    const seam = Array.from({ length: 18 }, (_, i) =>
      shell(a, edge(a) + ((1.555 - edge(a)) * i) / 17, 0.003),
    );
    pipe(cap, trim, seam, 0.009, 'wood', 18);
    if (!lean) stitch(cap, seam, 0.0056, 0.024);
  }
  yield;
  const band = (a, c) => shell(a, 0.44 + 0.177 * Math.cos(a) + c, 0.019);
  patch(cap, 0x441f1a, 'wood', 64, 6, (u, v) => band(u * tau, (v - 0.5) * 0.228));
  for (const s of sides) {
    pipe(
      cap,
      0x975a32,
      outline(64, (a) => band(a, s * 0.109)),
      0.009,
      'wood',
      84,
    );
    const snap = group(cap, s * 0.591, 0.004, -0.02);
    snap.rotation.y = pi * 0.5 * s;
    ball(snap, gold, 0, 0, 0, 0.085, 0.085, 0.029, 'metal');
    ring(snap, 0xffdd89, 0, 0, 0.014, 0.079, 0.008, 'metal');
    ball(snap, 0xb2773a, 0, 0, 0.03, 0.059, 0.059, 0.009, 'metal');
    fit(snap);
    const clip = group(cap, ...band(2.54 * s, 0));
    clip.rotation.y = 2.54 * s;
    clip.rotation.x = -0.24;
    rounded(clip, gold, 0, 0, 0.019, 0.119, 0.152, 0.027, 0.016, 'metal');
    rounded(clip, leather, 0, 0, 0.038, 0.075, 0.105, 0.023, 0.011);
    bar(clip, gold, [0, 0.073, 0.049], [0, -0.031, 0.049], 0.009, 0.009, 'metal');
    fit(clip);
    const lens = group(cap, s * 0.208, 0.358, 0.347);
    lens.rotation.set(-0.647, s * 0.468, s * 0.074, 'YXZ');
    ball(lens, 0x351a15, 0, 0, 0, 0.207, 0.183, 0.064);
    ring(lens, trim, 0, 0, 0.037, 0.164, 0.023, 'wood', 40);
    ring(lens, 0xe2a35b, 0, 0, 0.052, 0.147, 0.021, 'metal', 42);
    ring(lens, 0xffdf93, 0, 0, 0.072, 0.135, 0.008, 'metal', 44);
    ball(lens, 0x473c47, 0, 0, 0.053, 0.136, 0.136, 0.054, 'window');
    pipe(
      lens,
      0xbacfea,
      [
        [-0.109, 0.048, 0.077],
        [-0.08, 0.087, 0.078],
        [-0.018, 0.114, 0.083],
        [0.029, 0.11, 0.085],
      ],
      0.005,
    );
    rounded(lens, gold, s * 0.206, 0, 0.022, 0.081, 0.112, 0.06, 0.012, 'metal');
    rounded(lens, leather, s * 0.21, 0, 0.047, 0.062, 0.076, 0.036, 0.007);
    fit(lens);
    yield;
  }
  pipe(
    cap,
    0x45201b,
    [
      [-0.1, 0.359, 0.379],
      [0, 0.361, 0.413],
      [0.1, 0.359, 0.379],
    ],
    0.034,
    'wood',
  );
  bake(cap);
  return cap;
}

function idleLook(phase) {
  if (phase < 1.43) return 0;
  if (phase < 2.49) return -0.61;
  if (phase < 2.87) return -0.34;
  if (phase < 5.58) return 0.05;
  if (phase < 7.11) return 0.72;
  if (phase < 9.42) return 0;
  return phase < 10.04 ? -0.36 : 0;
}

export function* owlet(body, helmet) {
  const neck = group(body, 0, 0.944, 0.028);
  const head = group(neck, 0, 0.237, 0);
  ball(head, 0xf57511, 0, 0, 0, 0.505, 0.404, 0.438);
  const coat = plumage(head, true, helmet);
  const tuft = crest(head, helmet);
  face(head);
  yield;
  const eyes = sides.map((s) => eye(head, s));
  yield;
  const frames = group(head);
  glasses(frames);
  bake(frames);
  yield;
  const jaw = bill(head);
  const cap = helmet ? yield* aviator(head) : null;
  bake(head);
  let look = 0,
    follow = 0,
    nod = 0,
    blink = 0;
  return {
    head,
    neck,
    frames,
    jaw,
    tuft,
    cap,
    coat,
    pose(t, dt, turn, focus, run, beat, land, tired = 0, rest = 0, expression, reduced = false) {
      // An owl fixes on a point, looks elsewhere and holds there. Let the
      // pupils find the next mark just before the head catches up.
      const phase = t % 11.83;
      const available =
        expression || reduced || rest ? 0 : (1 - 0.79 * run) * (1 - Math.min(1, Math.abs(turn) * 1.5));
      const target = clamp(turn + available * idleLook(phase), -1, 1);
      look = damp(look, target, 34, dt);
      follow = damp(follow, look, 9.2, dt);
      nod = damp(nod, focus, 9, dt);
      const close = Math.max(
        0,
        1 - Math.abs(phase - 2.75) * 12,
        1 - Math.abs(phase - 5.58) * 11,
        1 - Math.abs(phase - 8.96) * 11,
        reduced ? 0 : 0.87 - Math.abs(phase - 9.18) * 13,
      );
      frames.position.y = 0;
      frames.visible = rest < 0.36;
      const yawn = tired * Math.max(0, Math.cos(t * 1.42)) ** 4;
      blink = damp(blink, Math.max(Math.sqrt(close), land, 0.32 * tired + 0.58 * yawn), 49, dt);
      for (const move of eyes)
        move(Math.max(blink, rest), (look + 0.85 * (look - follow)) * (1 - rest), nod, expression);
      jaw.rotation.x = 0.063 + yawn * 0.4 + run * 0.19 + 0.043 * Math.cos(5 * t);
      neck.rotation.y = (follow * 0.405 + 0.019 * Math.sin(t * 1.841)) * (1 - rest) + rest * 0.13;
      neck.rotation.z = 0.029 * Math.cos(t * 2.29) - turn * 0.087 - 0.148 * available * follow;
      neck.rotation.x = -0.059 - 0.116 * nod - 0.042 * run + 0.176 * land + 0.12 * tired + 0.076 * yawn;
      neck.rotation.x += rest * 0.22;
      jaw.rotation.x *= 1 - rest;
      tuft.rotation.x = -0.121 * run + 0.072 * Math.cos(t * 3.71) + 0.073 * beat;
    },
  };
}
