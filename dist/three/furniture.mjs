import {
  T,
  software,
  shadow,
  pi,
  group,
  bar,
  post,
  rounded,
  ring,
  block,
  ball,
  glow,
  bake,
  angleTo,
  damp,
} from './mesh.mjs';
import { Performance, blinkAt, noticed } from './acting.mjs';
import { mouth } from './cast.mjs';
import { mix, bell } from './surface.mjs';
const brass = 0xd8934c,
  navy = 0x13233b;
export { plant, computer, papers, lamp, mug };
function plant(g, x, z, size = 1) {
  const pot = group(g, x, 0, z);
  pot.scale.setScalar(size);
  post(pot, 0xb65e3d, 0, 0.36, 0, 0.31, 0.45, 0.72, 24, 'paint');
  post(pot, brass, 0, 0.68, 0, 0.46, 0.46, 0.087, 26, 'metal');
  post(pot, 0x392c2b, 0, 0.73, 0, 0.405, 0.404, 0.018);
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4;
    const y = 0.92 + ((i * 17) % 7) * 0.13;
    const reach = 1.88 - y * 0.79;
    const x = Math.sin(a) * reach,
      z = Math.cos(a) * reach;
    bar(pot, 0x355635, [0, 0.72, 0], [x * 0.62, y, z * 0.62], 0.019, 0.009);
    const leaf = ball(
      pot,
      [0x16655d, 0x408c54, 0x235249, 0x42ac7d][i % 4],
      x * 0.68,
      y + 0.09,
      z * 0.68,
      0.19,
      0.54,
      0.052,
    );
    leaf.rotation.set(1.07 - (i % 4) * 0.215, a, 0, 'YXZ');
  }
  bake(pot);
}
function computer(g, x, y, z, angle, combine = false) {
  const desk = group(g, x, y, z);
  desk.rotation.y = angle;
  rounded(desk, 0x131e30, 0, 0.62, 0, 1.12, 0.78, 0.088, 0.056, 'metal');
  block(desk, 0x3c5770, 0, 0.23, 0, 0.132, 0.38, 0.12, 'metal');
  block(desk, 0x526680, 0, 0.02, 0, 0.57, 0.04, 0.36, 'metal');
  block(desk, 0x0e3462, 0, 0.62, 0.05, 1.06, 0.69, 0.008, 'light');
  block(desk, 0x6394ae, 0, 0.916, 0.056, 1.05, 0.061, 0.01, 'light');
  for (let i = 0; i < 9; i++) {
    const width = ((i * 3) % 7) * 0.05 + 0.15;
    block(
      desk,
      [0xf9af62, 0x70f7d7, 0x74baff][i % 3],
      -0.445 + width * 0.5,
      0.81 - i * 0.058,
      0.057,
      width,
      0.023,
      0.01,
      'light',
    );
    block(desk, 0x3094ac, 0.15 + i * 0.035, 0.352 + i * 0.02, 0.058, 0.021, 0.05 + i * 0.04, 0.01, 'light');
  }
  block(desk, navy, 0, 0.023, 0.41, 0.83, 0.039, 0.3);
  for (let a = 0; a < 4; a++) block(desk, 0x657187, 0, 0.047, 0.32 + a * 0.06, 0.73, 0.008, 0.033);
  mug(desk, 0.773, 0.01, 0.325);
  if (!combine) return bake(desk, false);
  // Monitors and keyboards never move relative to their workstation.
  // Move their raw parts into its single material pass before baking.
  desk.updateMatrix();
  for (const part of [...desk.children]) {
    part.applyMatrix4(desk.matrix);
    g.add(part);
  }
  g.remove(desk);
}
function mug(g, x, y, z) {
  post(g, 0x15979b, x, y + 0.126, z, 0.103, 0.12, 0.252, 23, 'paint');
  post(g, 0x3a2019, x, y + 0.25, z, 0.105, 0.105, 0.009, 23);
  ring(g, 0x15979b, x + 0.127, y + 0.14, z, 0.072, 0.022, 'paint');
}
function lamp(g, x, z, h) {
  post(g, brass, x, h + 0.017, z, 0.167, 0.133, 0.049, 24, 'metal');
  bar(g, brass, [x, h, z], [x - 0.11, h + 0.63, z], 0.025, 0.021, 'metal');
  post(g, 0xffac4c, x - 0.12, h + 0.69, z, 0.247, 0.121, 0.224, 24, 'paint');
  post(g, 0xffe7a1, x - 0.12, h + 0.582, z, 0.23, 0.222, 0.013, 25, 'light');
  glow(g, x - 0.12, h + 0.517, z, 0xff941c, 1.35, 0.58);
}
function papers(g, x, y, z) {
  for (let j = 0; j < 5; j++) {
    block(g, j === 0 ? 0xf1ac37 : 0xffecc3, x, y + 0.008 + j * 0.018, z, 0.42, 0.017, 0.565).rotation.y =
      0.23 + j * 0.063;
  }
  block(g, 0x1f3b55, x, y + 0.103, z, 0.226, 0.01, 0.068).rotation.y = 0.47;
}

// Low-backed swivel chair. Keep the back low enough for Miwl's scarf.
export function chair(g, x, z, yaw = 0, colour = 0x154953) {
  const rig = group(g, x, 0, z);
  rig.rotation.y = yaw;
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * pi) / 5;
    const X = Math.sin(a) * 0.37,
      Z = Math.cos(a) * 0.37;
    bar(rig, navy, [0, 0.16, 0], [X, 0.103, Z], 0.046, 0.031, 'metal');
    ball(rig, 0x142035, X, 0.074, Z, 0.062, 0.074, 0.052);
  }
  post(rig, 0x91a9b4, 0, 0.3, 0, 0.061, 0.051, 0.34, 12, 'metal');
  rounded(rig, colour, 0, 0.506, 0, 0.935, 0.18, 0.79, 0.075);
  rounded(rig, colour, 0, 0.871, -0.39, 0.91, 0.78, 0.124, 0.071).rotation.x = -0.1;
  block(rig, brass, 0, 0.904, -0.463, 0.85, 0.063, 0.023, 'metal');
  for (const s of [-1, 1]) {
    block(rig, navy, s * 0.444, 0.607, 0, 0.051, 0.36, 0.08);
    rounded(rig, 0x152233, s * 0.444, 0.816, 0, 0.108, 0.071, 0.54, 0.038);
  }
  bake(rig, false);
  shadow(rig, 1.71, 1.36).position.y = 0.027;
  return rig;
}

// A shared rig for seated staff, receptionists and street pedestrians.
// The crowd renderer samples these joints into instanced meshes.
// Solve in the torso's coordinates. The elbow stays bent and the palm
// follows a turning muzzle without world-matrix walks or per-frame meshes.
const palmTarget = new T.Vector3();
function coverMouth(arm, elbow, head, s, strength) {
  const p = palmTarget
    .set(s * 0.112, -0.122, 0.434)
    .applyQuaternion(head.quaternion)
    .add(head.position)
    .sub(arm.position);
  reach(arm, elbow, p, strength);
}

export function reach(arm, elbow, p, strength) {
  const a = 0.265,
    b = 0.316;
  const bend = Math.acos(T.MathUtils.clamp((p.lengthSq() - a * a - b * b) / (2 * a * b), -1, 1));
  const raise =
    Math.atan2(Math.hypot(p.x, p.z), -p.y) - Math.atan2(b * Math.sin(bend), a + b * Math.cos(bend));
  arm.rotation.set(
    mix(arm.rotation.x, -raise, strength),
    mix(0, Math.atan2(p.x, p.z), strength),
    arm.rotation.z * (1 - strength),
    'YXZ',
  );
  elbow.rotation.x = mix(elbow.rotation.x, 0.12 - bend, strength);
}

export function employee(g, x, z, i, yaw = 0, sitting = false, task = 'idle', joints = null) {
  const detailed = sitting || task === 'passenger';
  const root = group(g, x, sitting ? 0.39 : 0, z);
  root.rotation.y = yaw;
  const suit = task === 'cosigner' ? 0x186465 : [0x384982, 0x8d304f, 0x146563, 0x58395d, 0x425674][i % 5];
  const fur = [0xf19541, 0xc9a192, 0x9085c1, 0xbd7132, 0x8695af][i % 5];
  const torso = group(root),
    body = group(torso),
    head = group(torso, 0, 1.233, 0),
    face = software && (task === 'desk' || task === 'passenger') ? group(head) : head,
    eyes = group(face, 0, 0.02, 0.0),
    pupils = group(eyes),
    brows = group(face, 0, 0.193, 0),
    smile = group(face, 0, -0.143, 0.411),
    legs = [],
    ink = 0x15172e;
  for (const s of [-1, 1]) {
    const leg = group(root, s * 0.143, 0.52, 0);
    if (sitting) {
      bar(leg, navy, [0, 0, 0], [0, -0.12, 0.261], 0.112, 0.094);
      bar(leg, navy, [0, -0.12, 0.261], [0, -0.633, 0.29], 0.094, 0.078);
      ball(leg, ink, 0, -0.633, 0.349, 0.112, 0.081, 0.186);
    } else {
      bar(leg, navy, [0, 0.04, 0], [0, -0.229, 0.025], 0.108, 0.091);
      const shin = group(leg, 0, -0.215, 0.023);
      bar(shin, navy, [0, 0, 0.001], [0, -0.211, -0.033], 0.091, 0.076);
      ball(shin, ink, 0, -0.225, 0.016, 0.115, 0.083, 0.171);
      ball(shin, 0x704941, 0, -0.266, 0.038, 0.112, 0.03, 0.169);
      legs.push({ leg, shin, s });
      bake(shin, false);
    }
    bake(leg, false);
    const h = i % 3 === 1 ? 0.28 : 0.147;
    ball(head, fur, s * 0.246, 0.276, 0, 0.122, h, 0.117).rotation.z = -s * 0.27;
    ball(head, 0xf4a398, s * 0.255, 0.284, 0.076, 0.071, h * 0.741, 0.037).rotation.z = -s * 0.27;
    ball(eyes, 0xffebc9, s * 0.139, -0.008, 0.279, 0.161, 0.168, 0.091);
    ball(pupils, ink, s * 0.137, -0.002, 0.358, 0.08, 0.1, 0.041, 'paint');
    if (detailed) {
      ball(pupils, 0xae5825, s * 0.137, -0.018, 0.374, 0.066, 0.074, 0.036, 'paint');
      ball(pupils, ink, s * 0.137, 0.004, 0.391, 0.052, 0.069, 0.029, 'paint');
    }
    ball(pupils, 0xffffff, s * 0.137 - 0.026, 0.038, detailed ? 0.412 : 0.391, 0.025, 0.025, 0.014, 'light');
    ball(head, 0xff9b84, s * 0.217, -0.092, 0.312, 0.066, 0.027, 0.04);
    if (i % 2 === 1) ring(head, navy, s * 0.15, 0.024, 0.393, 0.136, 0.012, 'metal');
  }
  ball(body, suit, 0, 0.681, 0, 0.31, 0.397, 0.266);
  bar(body, 0xfff1d4, [0, 0.796, 0.222], [0, 0.948, 0.129], 0.068, 0.148);
  block(body, 0xffb647, 0, 0.746, 0.265, 0.067, 0.256, 0.034);
  block(body, 0xe0fffa, 0.16, 0.701, 0.244, 0.132, 0.112, 0.026);
  ball(head, fur, 0, 0, 0, 0.397, 0.38, 0.347);
  ball(head, 0xffedcb, 0, -0.116, 0.332, 0.156, 0.092, 0.073);
  ball(head, 0x412237, 0, -0.065, 0.399, 0.058, 0.046, 0.032);
  const speak = mouth(face, -0.143, 0.408, 0.081, 0.058);
  const upright = ['witness', 'cosigner', 'passenger'].includes(task);
  if (i % 2 === 1) block(head, navy, 0, 0.046, 0.397, 0.063, 0.022, 0.023);
  for (const s of [-1, 1]) {
    bar(body, 0x83d8ce, [s * 0.155, 0.942, 0.124], [s * 0.047, 0.672, 0.27], 0.014);
    bar(brows, 0x4d2f34, [s * 0.207, -0.008, 0.292], [s * 0.08, 0.012, 0.319], 0.021, 0.016);
    bar(smile, 0x502339, [0, 0, 0], [s * 0.087, 0.026, -0.014], 0.009, 0.007);
    if (i % 2 === 1) bar(head, navy, [s * 0.28, 0.037, 0.392], [s * 0.361, 0.07, 0.064], 0.011);
  }
  rounded(body, 0xe6fffa, 0, 0.594, 0.274, 0.156, 0.155, 0.02, 0.015);
  block(body, suit, 0, 0.623, 0.288, 0.129, 0.033, 0.014);
  for (let k = 0; k < 3; k++)
    ball(head, fur, (k - 1) * 0.063, 0.363 + 0.021 * k, 0.037, 0.056, 0.081, 0.072).rotation.z = -0.33;
  bake(body, false);
  bake(head, false);
  bake(eyes, false);
  bake(pupils, false);
  bake(brows, false);
  bake(smile, false);
  const arms = [-1, 1].map((s) => {
    const arm = group(torso, s * 0.278, 0.864, 0);
    const elbow = group(arm, 0, -0.265, 0);
    ball(arm, suit, 0, -0.122, 0, 0.112, 0.213, 0.112);
    bar(elbow, suit, [0, 0.044, 0], [0, -0.229, 0], 0.098, 0.078);
    bar(elbow, 0xffedd1, [0, -0.215, 0], [0, -0.26, 0], 0.082, 0.081);
    ball(elbow, fur, 0, -0.314, 0.038, 0.092, 0.104, 0.109);
    if (detailed) ball(elbow, fur, -0.062 * s, -0.311, 0.085, 0.063, 0.071, 0.052);
    if (s === 1 && task === 'walk') {
      if (i % 3 === 0) {
        rounded(elbow, 0x81492e, 0.051, -0.556, 0, 0.172, 0.343, 0.47, 0.033);
        block(elbow, 0xffb85b, 0.143, -0.47, 0, 0.017, 0.055, 0.096);
        ring(elbow, 0x653426, 0.04, -0.375, 0, 0.067, 0.015).rotation.y = pi / 2;
      } else if (i % 3 === 1) {
        const coffee = group(elbow, 0, -0.328, 0.027);
        coffee.rotation.x = 1.44;
        post(coffee, 0xfffbec, 0, 0.07, 0.018, 0.086, 0.111, 0.266, 12);
        post(coffee, 0x176963, 0, 0.055, 0.018, 0.099, 0.106, 0.132, 12);
        post(coffee, navy, 0, 0.21, 0.018, 0.119, 0.11, 0.04, 12);
        bake(coffee, false);
      } else {
        block(elbow, 0xffb445, 0, -0.227, 0.073, 0.392, 0.066, 0.476);
        block(elbow, 0xffefcd, 0, -0.262, 0.072, 0.364, 0.022, 0.449);
      }
    }
    if (task === 'desk' && s === 1 && i % 2 === 1) {
      rounded(elbow, navy, 0.06, -0.312, 0.063, 0.047, 0.232, 0.139, 0.017);
      block(elbow, 0x62dbd4, 0.034, -0.315, 0.066, 0.012, 0.188, 0.116);
    }
    bake(elbow, false);
    bake(arm, false);
    return { arm, elbow, s };
  });
  if (!sitting && task !== 'passenger') shadow(g, 1.34, 1.18).position.set(x, 0.031, z);
  if (joints) Object.assign(joints, { root, torso, head, arms, legs });
  const own = new Performance(i);
  let recovering = false;
  return (t, hello = false, a = null, performance = own, behind = false) => {
    // Five small face meshes are fully occluded when looking at the
    // back of a head. They rejoin the rig as soon as a chair swivels.
    if (face !== head) face.visible = !behind;
    const impact = a?.impact;
    if (recovering) {
      root.rotation.set(0, yaw, 0);
      root.position.y = sitting ? 0.39 : 0;
    }
    recovering = !!impact;
    const time = t + performance.seed * 1.371;
    const act = performance.update(t, a);
    const { voice, gesture, mood, shock, amused, attention, hush, nod, lean, catchEye, side } = act;
    const pleased = Math.max(0, mood),
      upset = Math.max(0, -mood);
    const chuckle = amused * (0.52 + 0.48 * Math.sin(time * 22));
    const intake = voice * bell(act.age - 0.133, 0.096);
    const settle = gesture - act.syllable * 0.26;
    const disagree = upset * Math.sin(15 * act.age) * Math.exp(-2.5 * Math.max(0, act.age - 0.35));
    const dart = act.eyes - 0.46 * act.neck;
    const grin = 0.38 + 0.76 * pleased - 1.19 * upset + 0.37 * amused + 0.44 * lean + 0.95 * catchEye;
    speak(act.syllable + 0.88 * shock + 0.63 * chuckle, grin);
    smile.scale.y = Math.abs(grin) < 0.06 ? 0.06 : grin;
    smile.rotation.z = 0.17 * hush - 0.09 * upset + side * 0.31 * lean;
    pupils.position.set(0.062 * dart, 0.012 * voice + 0.022 * shock - 0.018 * nod, -0.006 * dart * dart);
    pupils.scale.set(1 - 0.21 * shock, 1 - 0.32 * shock, 1);
    brows.position.y =
      0.193 + 0.054 * shock + 0.032 * gesture + 0.014 * attention - 0.019 * upset + 0.023 * intake;
    brows.rotation.z = 0.25 * upset - 0.19 * hush - 0.12 * gesture + side * (0.29 * lean - 0.32 * catchEye);
    brows.position.y += 0.031 * catchEye - 0.016 * lean;
    const pace = a?.motion ?? 0,
      stride = a?.steps ?? 0,
      talk = (a?.gesture ?? 0) * (0.4 + 0.6 * gesture);
    const cycle = (time * 1.27) % 13;
    const glance =
      a?.speaking || a?.listening
        ? 0
        : task === 'desk'
          ? Math.max(0, Math.min(1, (cycle - 7.3) * 2, (11.9 - cycle) * 2))
          : 0;
    const phone = i % 2 === 1 ? glance : 0;
    const type =
      task === 'desk'
        ? (1 - Math.max(voice, attention)) * (1 - glance) * (0.63 + 0.37 * Math.cos(time * 3.3))
        : 0;
    const turn = act.turn + glance * (i % 2 === 1 ? 0.36 : -0.72);
    torso.position.y = pace * (0.028 - 0.028 * Math.cos(stride * 2)) + 0.008 * Math.sin(time * 2.3);
    torso.position.z = task === 'desk' ? 0.119 - 0.089 * glance : 0;
    torso.rotation.y = turn + 0.108 * pace * Math.sin(stride) + talk * 0.085 * Math.sin(time * 3.56);
    torso.rotation.z = 0.034 * pace * Math.cos(stride);
    torso.rotation.x = 0.085 * gesture + 0.096 * hush - 0.16 * shock - 0.052 * upset + 0.049 * chuckle;
    torso.rotation.z += 0.056 * (attention - voice) + 0.049 * chuckle;
    torso.position.y += 0.067 * shock + 0.027 * chuckle + 0.019 * intake;
    torso.rotation.x += 0.064 * attention - 0.092 * intake;
    torso.rotation.z -= side * (0.18 * lean - 0.118 * shock);
    torso.rotation.x += 0.092 * lean - 0.046 * catchEye;
    torso.position.y -= 0.049 * lean;
    if (task === 'desk' && side) {
      torso.rotation.x *= 0.24;
      torso.rotation.z *= 0.38;
      torso.position.z -= 0.081 * lean;
    }
    head.rotation.y = hello
      ? 0.08
      : turn * 0.72 + Math.sin(time * 1.32) * (0.19 - 0.13 * pace) * (1 - 0.84 * Math.max(attention, voice));
    head.rotation.x = sitting
      ? 0.182 - 0.19 * glance + 0.065 * Math.sin(time * 3.11)
      : 0.04 * Math.sin(time * 3) + talk * 0.085 * Math.sin(time * 5.1);
    if (upright && sitting) head.rotation.x -= 0.19;
    else if (sitting) head.rotation.x -= Math.max(voice, attention) * 0.17;
    head.rotation.z = hello ? 0.11 * Math.cos(time * 5) : 0.035 * Math.sin(time * 2) + phone * 0.13;
    head.rotation.y += act.neck * 0.73 + 0.24 * disagree;
    head.rotation.z += 0.18 * upset - 0.13 * attention + 0.14 * hush + 0.094 * settle * (i % 2 ? 1 : -1);
    head.rotation.x +=
      0.26 * nod + 0.08 * act.syllable - 0.17 * shock - 0.15 * chuckle + 0.088 * pleased * gesture;
    head.rotation.z += side * (0.14 * lean - 0.19 * catchEye);
    head.rotation.x += 0.075 * lean - 0.17 * catchEye;
    if (task === 'desk' && side) head.rotation.x -= 0.114 * lean + 0.145 * catchEye;
    const squeeze = a?.suppress || 0;
    if (squeeze) {
      head.rotation.x += 0.225 * squeeze;
      torso.position.y += 0.048 * squeeze * Math.sin(28 * act.age);
    }
    eyes.scale.y =
      (1 - 0.95 * blinkAt(t, performance.seed)) *
      Math.max(
        0.18,
        1 + 0.21 * shock - 0.21 * upset - 0.39 * amused - 0.18 * lean + 0.14 * catchEye - 0.32 * squeeze,
      );
    for (const { leg, shin, s } of legs) {
      const phase = stride + (s === 1 ? pi : 0);
      const bend = pace * (0.12 + 0.76 * Math.max(0, Math.cos(phase)));
      leg.rotation.x = pace * 0.63 * Math.sin(phase) - bend * 0.45;
      shin.rotation.x = bend;
    }
    for (const { arm, elbow, s } of arms) {
      const prop = task === 'walk' && s === 1;
      const lift = task === 'desk' && s === 1 ? phone : 0;
      const swing = -s * pace * Math.sin(stride);
      arm.rotation.order = 'XYZ';
      arm.rotation.y = 0;
      arm.rotation.z = s * (0.119 + lift * 0.38 + talk * 0.22);
      arm.rotation.x = sitting
        ? -0.82 - 0.19 * type + 0.13 * glance
        : -0.09 + 0.48 * swing * (prop ? 0.25 : 1);
      elbow.rotation.x = sitting
        ? -0.94 + type * 0.129 * Math.sin(time * 18 + s * 1.57) - lift * 1.54
        : -0.23 + 0.056 * swing;
      if (prop) {
        if (i % 3 === 0) {
          arm.rotation.z = 0.26;
          elbow.rotation.x = 0.055;
        } else {
          arm.rotation.x = -0.24 + 0.06 * swing;
          elbow.rotation.x = i % 3 === 1 ? -1.2 : -1.47;
        }
      } else if (!sitting) {
        if (s === -1 && a?.raise) {
          arm.rotation.z -= a.raise * 2.05;
          elbow.rotation.x -= a.raise * 0.13;
        }
        if (s === -1 && hello && !a?.speaking) arm.rotation.z = -2.4 + 0.3 * Math.sin(time * 8);
        else elbow.rotation.x -= talk * (0.98 + 0.31 * Math.sin(time * 5.28 + s));
      } else if (task === 'chat' || voice > 0.001) {
        arm.rotation.x = mix(arm.rotation.x, -0.53, voice);
        elbow.rotation.x = mix(
          elbow.rotation.x,
          -0.71 - talk * (0.5 + 0.39 * Math.sin(time * 4.3 + s)),
          voice,
        );
      }
      if (!prop) {
        const lead = s === (task === 'walk' || i % 2 ? -1 : 1);
        const accent = gesture * (lead ? 1 : 0.26);
        arm.rotation.z += s * (0.43 * accent + 0.44 * shock + 0.24 * pleased * voice);
        arm.rotation.x -= 0.49 * accent + 0.48 * shock;
        elbow.rotation.x -= 0.56 * accent + 0.51 * shock;
        // Whisper into a cupped hand, or try to stifle a laugh after
        // the other speaker's line. Leave occupied hands on their props.
        const cover = lead ? Math.min(1, Math.max(hush, amused, squeeze)) : 0;
        if (cover > 0.005) coverMouth(arm, elbow, head, s, cover);
        else if (side && catchEye && !lead) {
          // A little open-palm "Who, me?" as the whisper stops.
          arm.rotation.z += s * 0.91 * catchEye;
          elbow.rotation.x -= 0.84 * catchEye;
        }
      }
      if (a?.boxing) {
        const punch = s === 1 ? a.punch : 0;
        arm.rotation.x = -0.6 - (a.low ? 0.46 : 1.25) * punch;
        arm.rotation.z = s * 0.23;
        elbow.rotation.x = -1.6 + 1.51 * punch;
        torso.rotation.y += punch * 0.13;
        torso.position.y -= a.low ? 0.19 * punch : 0;
      } else if (a?.dance) {
        arm.rotation.z = s * (1.39 + 0.86 * Math.sin(time * 5.46 + s));
        elbow.rotation.x = -0.95 + 0.49 * Math.cos(time * 5.46);
        torso.rotation.z = 0.18 * Math.sin(time * 5.46);
        torso.position.y = 0.04 * Math.abs(Math.sin(time * 5.46));
      }
    }
    if (impact) {
      const { down, shock, age, calm } = impact;
      const scramble = calm ? 0 : shock;
      const duck = sitting || a.braced || calm;
      if (!duck) {
        root.rotation.set(1.5 * down, yaw, 0.16 * scramble, 'YXZ');
        root.position.y = 0.34 * down + 0.22 * scramble;
        for (const { leg, shin, s } of legs) {
          leg.rotation.x -= down * (0.43 + s * 0.26 * Math.sin(age * 7));
          shin.rotation.x += down * 0.43;
        }
      }
      torso.position.y -= duck ? 0.248 * down : 0;
      torso.rotation.x += duck ? 0.39 * down - 0.25 * scramble : 0;
      torso.rotation.z += 0.23 * scramble;
      head.rotation.x += 0.22 * scramble;
      for (const { arm, elbow, s } of arms) {
        arm.rotation.z += s * (1.18 * scramble + 0.69 * down);
        elbow.rotation.x -= 0.77 * scramble;
      }
    }
  };
}
export function station(g, pod, i, executive = false, room = null) {
  const s = Math.sign(pod.x),
    x = pod.x,
    z = -pod.z;
  const desk = group(g, x, 0, z);
  const panel = executive ? 0x895037 : [0x22627a, 0x376884, 0x17766e, 0x465579][i];
  block(desk, 0x242d42, 0, 0.099, 0, pod.w, 0.196, pod.d);
  // Felt partitions, brushed caps and a pinboard.
  for (const a of [-1, 1]) {
    block(desk, panel, 0, 0.781, a * 1.773, 4.62, 1.43, 0.14);
    block(desk, 0xaeccce, 0, 1.54, a * 1.773, 4.63, 0.094, 0.155, 'metal');
    block(desk, 0x172f45, 0, 0.255, a * 1.773, 4.62, 0.104, 0.149, 'metal');
    for (let n = 0; n < 3; n++) {
      const x = -1.79 + n * 0.38;
      block(
        desk,
        [0xf8d974, 0xf59b7c, 0x8cdceb][n],
        x,
        1.19 + Math.sin(n + i) * 0.061,
        1.854,
        0.27,
        0.28,
        0.009,
      ).rotation.z = 0.084 * (n - 1);
    }
  }
  block(desk, panel, s * 2.222, 0.78, 0, 0.156, 1.42, 3.581);
  block(desk, 0x9aabbc, s * 2.222, 1.54, 0, 0.177, 0.084, 3.59, 'metal');
  block(desk, 0xb17a4c, 0, 0.938, -0.842, 4.4, 0.15, 1.61, 'walnut');
  block(desk, 0xecd29d, 0, 0.97, -0.034, 4.43, 0.047, 0.024);
  for (const a of [-1, 1]) {
    block(desk, 0x3d5663, a * 1.83, 0.525, -0.83, 0.563, 0.746, 1.074);
    for (let j = 0; j < 3; j++)
      block(desk, brass, a * 1.83, 0.323 + j * 0.202, -0.284, 0.212, 0.039, 0.062, 'metal');
  }
  computer(desk, -0.844, 1.02, -0.776, 0.14, true);
  computer(desk, 0.904, 1.02, -0.821, -0.12, true);
  papers(desk, 1.378, 1.02, -0.376);
  if (i % 2 || executive) lamp(desk, -1.78, -0.589, 1.03);
  else
    for (let j = 0; j < 4; j++)
      block(
        desk,
        [0x489397, 0xd48438, 0xaf596f, 0x273d5f][j],
        -1.97 + j * 0.14,
        1.32,
        -0.834,
        0.106,
        0.51 + j * 0.04,
        0.412,
      );
  bake(desk, false);
  const chairs = [group(desk, -0.844, 0, 0.594), group(desk, 0.886, 0, 0.739)];
  chair(chairs[0], 0, 0, pi + 0.05);
  chair(chairs[1], 0, 0, pi - 0.34);
  shadow(desk, 6.1, 5.13, true).position.y = 0.023;
  const left = group(chairs[0]),
    right = group(chairs[1]);
  const slot = i % 2 === 0 ? 19 + i : 24 + Number(s === 1);
  const typist = employee(left, 0, -0.114, i, pi, true, 'desk');
  const colleague = i % 2 === 0 ? employee(right, 0, -0.171, i + 3, pi - 0.14, true, 'desk') : null;
  const graph = group(desk, -0.51, 1.51, -0.672);
  for (let j = 0; j < 4; j++)
    block(graph, 0x64e8b8, 0.041 * j, 0.034 * j, 0, 0.026, 0.11 + 0.04 * j, 0.019, 'light');
  bake(graph, false);
  let turn = 0,
    previous = 0;
  return (t) => {
    left.visible = !room?.staff?.[slot]?.fired && !room?.staff?.[slot]?.commuting;
    right.visible = !room?.staff?.[slot + 1]?.fired && !room?.staff?.[slot + 1]?.commuting;
    const guest = room?.chat;
    const active =
      guest?.desk &&
      !guest.place?.guest &&
      guest.side === s &&
      !!(guest.place?.rear ?? guest.rear) === !!(i % 2) &&
      !guest.panel;
    const speaker = room?.deskTalk;
    const chat = speaker?.side === s && colleague && !guest;
    const dt = Math.max(0, t - previous);
    turn = damp(turn, +!!chat, 6, dt);
    previous = t;
    const atDesk = (k) => {
      const impact = room?.staff?.[slot + k]?.impact;
      if (impact) return { impact, shock: impact.shock, mood: -1, reduced: room.reduced };
      const swivel = chairs[k];
      const facing = active && (guest.place?.k ?? guest.k) === k;
      const yaw = facing
        ? angleTo(
            pi - k * 0.14,
            Math.atan2(room.p.x - x - swivel.position.x, pod.z - swivel.position.z - room.p.z),
          )
        : 0;
      // The chair carries most of a turn away from the keyboard. The
      // remaining angle is shared by the torso and head, in that order.
      const speaking = !!chat && speaker.k === k;
      const seen = chat && !room.reduced ? noticed(room.whisperAge || 0, speaking) : 0;
      const seat = facing
        ? yaw * 0.75
        : !room?.reduced && colleague && !guest
          ? (k ? 1 : -1) * turn * (1.62 + 0.14 * seen)
          : 0;
      swivel.rotation.y = room?.reduced ? seat : damp(swivel.rotation.y, seat, 8, dt);
      if (facing) return { ...room.chatPose, turn: (yaw - seat) / 1.72, gesture: 1, reduced: room.reduced };
      if (active && colleague)
        return { listening: true, line: guest, gaze: k ? 0.93 : -0.93, reduced: room.reduced };
      if (turn < 0.01) return null;
      return {
        turn: turn * (k ? 1 : -1) * (room.reduced ? 0.78 : 0.47),
        speaking,
        line: speaker,
        listening: !!chat && !speaking,
        whisper: true,
        aside: k ? -1 : 1,
        sharedAge: room.whisperAge,
        gesture: speaking ? turn : 0,
        gaze: (k ? -1 : 1) * (speaking ? 0.26 : 0.18),
        reduced: room.reduced,
      };
    };
    const behind = software && room?.arrival && room.p.z < pod.z - 1 && !guest && !chat && turn < 0.01;
    if (left.visible) typist(t, false, atDesk(0), undefined, behind && Math.abs(chairs[0].rotation.y) < 0.05);
    if (right.visible)
      colleague?.(t + 0.96, false, atDesk(1), undefined, behind && Math.abs(chairs[1].rotation.y) < 0.05);
    graph.scale.y = 0.82 + 0.34 * Math.sin(t * 1.7 + i);
  };
}

export function serverBank(g, pod) {
  const rack = group(g, pod.x, 0, -pod.z);
  const diodes = group(rack);
  block(rack, navy, 0, 0.124, 0, 4.58, 0.224, 3.623, 'metal');
  for (let j = -1; j <= 1; j++) {
    const x = 1.49 * j;
    rounded(rack, 0x121829, x, 1.41, -0.19, 1.417, 2.662, 3.147, 0.085, 'metal');
    block(rack, 0x85c4ff, x, 2.611, 1.402, 1.334, 0.036, 0.015, 'light');
    for (let i = 0; i < 9; i++) {
      const y = 0.406 + i * 0.247;
      block(rack, 0x304563, x, y, 1.407, 1.312, 0.196, 0.039, 'metal');
      for (let n = 0; n < 6; n++) block(rack, 0x091c33, x - 0.547 + n * 0.104, y, 1.431, 0.059, 0.146, 0.02);
      block(diodes, i % 3 ? 0x51ffe6 : 0xffbe75, x + 0.347, y, 1.444, 0.057, 0.047, 0.033, 'light');
      block(rack, 0xa898ff, x + 0.498, y, 1.444, 0.057, 0.047, 0.033, 'light');
    }
    for (let n = 0; n < 4; n++)
      block(rack, 0x536587, x - 0.46 + n * 0.303, 2.762, -0.147, 0.143, 0.021, 2.1, 'metal');
  }
  bake(rack, false);
  bake(diodes, false);
  return (t) => {
    diodes.visible = Math.sin(8 * t) > -0.49;
  };
}
export function breakArea(g, pod, i, room) {
  const seating = group(g, pod.x, 0, -pod.z);
  rounded(seating, 0x203852, 0, 0.269, -0.973, 4.56, 0.496, 1.362, 0.13);
  rounded(seating, 0x146977, 0, 0.981, -1.426, 4.48, 1.227, 0.362, 0.143);
  for (let j = -1; j <= 1; j++) {
    rounded(seating, 0x2d8595, 1.379 * j, 0.54, -0.843, 1.35, 0.204, 0.97, 0.074);
    const x = 1.389 * j;
    rounded(
      seating,
      j === 0 ? 0xee9976 : 0xffce6e,
      x + 0.465,
      0.924,
      -1.089,
      0.486,
      0.54,
      0.217,
      0.084,
    ).rotation.z = -0.25;
  }
  for (const s of [-1, 1]) {
    const x = s * 1.169;
    post(seating, navy, x, 0.339, 0.634, 0.183, 0.084, 0.677, 18, 'metal');
    post(seating, 0xc38851, x, 0.664, 0.634, 0.959, 0.961, 0.121, 38);
    mug(seating, x - 0.279, 0.736, 0.47);
    post(seating, 0xffeace, x + 0.24, 0.736, 0.781, 0.22, 0.235, 0.036, 25);
    ball(seating, 0xbb6031, x + 0.24, 0.818, 0.781, 0.16, 0.082, 0.13);
    ring(seating, 0xffcc97, x + 0.24, 0.862, 0.781, 0.103, 0.04).rotation.x = pi / 2;
  }
  bake(seating, false);
  const occupant = group(seating);
  const pose = employee(occupant, i === 1 ? -0.97 : 0.813, -0.793, 3 + i, -0.22, true);
  return (t) => {
    const person = room?.staff?.[i === 1 ? 24 : 25];
    occupant.visible = !person?.fired && !person?.commuting;
    pose(
      t,
      false,
      person?.impact
        ? { impact: person.impact, shock: person.impact.shock }
        : room?.chat?.rear && room.chat.side === Math.sign(pod.x)
          ? { ...room.chatPose, gesture: 1, reduced: room.reduced }
          : null,
    );
  };
}
