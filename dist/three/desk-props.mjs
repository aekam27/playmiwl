import { T, group, block, ball, post, rounded, bar, ring, bake, pi, rng, clamp } from './mesh.mjs';
import { texture, decal, sign, bell } from './surface.mjs';

const ink = 0x182a43,
  teal = 0x078981,
  brass = 0xf6b04b,
  cream = 0xffefc5;
export const unit = (v) => clamp(v, 0, 1);
export function smooth(v) {
  v = unit(v);
  return v * v * (3 - 2 * v);
}
export const arc = (v) => 4 * unit(v) * (1 - unit(v));

function print(g, x, y, z, w, h, paint) {
  const image = texture(768, Math.round((768 * h) / w), paint);
  image.userData.shared = false;
  const face = decal(g, image, x, y, z, w, h);
  face.material.depthWrite = true;
  return face;
}
function fork(g, x, z) {
  const f = group(g, x, 0, z);
  bar(f, 0xbad4e1, [0, 0, -0.14], [0, 0, 0.06], 0.017, 0.011, 'metal');
  for (let j = -1; j <= 1; j++) block(f, 0xd7e8ec, 0.027 * j, 0, 0.115, 0.013, 0.018, 0.102, 'metal');
  block(f, 0xbad4e1, 0, 0, 0.076, 0.071, 0.022, 0.038, 'metal');
  bake(f);
  return f;
}

// The author's name is printed on the slide. A second sheet actually curls
// away from the screen, so the exposed letters track the player's fingertip.
function slide(root, author, time) {
  const board = group(root, 0, 1.26, 1.21);
  board.scale.setScalar(0.8);
  rounded(board, ink, 0, 0, 0, 1.63, 1.01, 0.105, 0.063, 'metal');
  block(board, 0xd8ae6f, 0, -0.475, -0.01, 1.64, 0.039, 0.12, 'metal');
  rounded(board, 0x48536a, 0, -0.49, 0.115, 1.7, 0.063, 0.48, 0.029, 'metal');
  bake(board);
  const graph = print(board, 0, 0, 0.058, 1.533, 0.887, (c, w, h) => {
    c.fillStyle = '#fff2d3';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#10545b';
    c.fillRect(0, 0, w, 84);
    c.font = '900 46px Arial';
    c.fillStyle = '#fbf1d7';
    c.fillText('NIGHTJAR   /   NIGHT BUS', 26, 59);
    c.strokeStyle = '#bfd8ca';
    c.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.moveTo(38, 136 + i * 54);
      c.lineTo(w - 30, 136 + i * 54);
      c.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const height = [46, 81, 53, 69, 106, 102, 141, 165][i];
      c.fillStyle = i === 7 ? '#ea7e42' : '#218f89';
      c.fillRect(294 + i * 56, 277 - height, 43, height);
    }
    c.fillStyle = '#eaae41';
    c.beginPath();
    c.roundRect(39, 164, 193, 90, 13);
    c.fill();
    c.fillStyle = '#18324b';
    for (let i = 0; i < 4; i++) c.fillRect(54 + i * 44, 180, 35, 36);
    for (const x of [80, 195]) {
      c.beginPath();
      c.arc(x, 252, 20, 0, pi * 2);
      c.fill();
    }
    c.strokeStyle = '#92460b60';
    c.lineWidth = 9;
    c.beginPath();
    c.arc(682, 195, 74, 0.28, 5.98);
    c.stroke();
    c.fillStyle = '#91441a8a';
    c.beginPath();
    c.arc(740, 265, 15, 0, pi * 2);
    c.fill();
    c.fillStyle = '#092f37';
    c.font = 'bold 74px Arial';
    c.textAlign = 'center';
    c.fillText((author?.toUpperCase() || 'MIWL') + '  ·  ' + time, w / 2, h - 44);
  });
  graph.renderOrder = 1;
  const paper = print(board, 0, -0.238, 0.073, 1.34, 0.365, (c, w, h) => {
    c.fillStyle = '#ffce4b';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#612c20';
    c.font = '900 117px Arial';
    c.textAlign = 'center';
    c.fillText(author ? 'MIWL' : 'VESPER', w / 2, h * 0.7);
    c.fillStyle = '#fff0a9';
    c.beginPath();
    c.moveTo(w - 86, h);
    c.lineTo(w, h - 86);
    c.lineTo(w - 86, h - 86);
    c.fill();
    c.fillStyle = '#d78d2a';
    c.beginPath();
    c.moveTo(w - 86, h);
    c.lineTo(w, h - 86);
    c.lineTo(w, h);
    c.fill();
  });
  paper.geometry.dispose();
  paper.geometry = new T.PlaneGeometry(1.34, 0.365, 34, 3);
  const pos = paper.geometry.attributes.position;
  const rest = pos.array.slice();
  paper.material.side = T.DoubleSide;
  paper.rotation.z = -0.045;
  paper.renderOrder = 2;
  // The boss's name flies back to him. Keep the same curled mesh so a
  // drag, release, slap and slow slide down the beak are one motion.
  const stampHead = group(root);
  rounded(stampHead, 0x612923, 0, 0, 0, 1.59, 0.29, 0.23, 0.052);
  post(stampHead, 0x973927, 0, 0.22, 0, 0.087, 0.138, 0.24, 18);
  ball(stampHead, 0xc34d2a, 0, 0.35, 0, 0.217, 0.142, 0.16, 'paint');
  block(stampHead, 0x211d2c, 0, -0.147, 0, 1.52, 0.064, 0.222);
  bake(stampHead, false);
  const rating = sign(root, '', 0, 1.467, 1.38, 1.48, 0.291, '#fff0c8', '#ae302a');
  rating.renderOrder = 4;
  const mic = group(root);
  post(mic, ink, 0, -0.09, 0, 0.064, 0.079, 0.39, 16);
  ball(mic, 0x18596d, 0, 0.162, 0, 0.132, 0.146, 0.132, 'metal');
  for (let i = -1; i <= 1; i++)
    ring(mic, i ? 0x599aaf : brass, 0, 0.162 + i * 0.056, 0, i ? 0.12 : 0.136, 0.012, 'metal').rotation.x =
      pi / 2;
  block(mic, 0x54ffe5, 0, -0.066, 0.068, 0.034, 0.068, 0.012, 'light');
  bake(mic, false);
  const focus = group(root);
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) {
      block(focus, 0x68ffd7, 0.592 * sx, sy * 0.426, 0, 0.208, 0.026, 0.02, 'light');
      block(focus, 0x68ffd7, 0.685 * sx, sy * 0.356, 0, 0.025, 0.155, 0.02, 'light');
    }
  bake(focus, false);
  let last = -1;
  return (shot, t) => {
    const { pull = 0, age, credit, kind } = shot;
    const mirror = kind === 'mirror';
    const followX = shot.handX || 0,
      followY = shot.handY || 0;
    mic.visible = kind === 'vote';
    if (mic.visible) {
      const flight = smooth(shot.progress || 0);
      const x =
        followX * (1 - flight) + (shot.action === 2 ? -0.95 : shot.action === 0 ? -0.551 : 0) * flight;
      mic.position.set(
        -0.75 + x * 0.55,
        1.14 + followY * 0.69 * (1 - flight) + 0.59 * arc(flight) + 0.129 * flight,
        1.54 - 0.63 * flight,
      );
      mic.rotation.set(-0.31, 0, 0.21 - 0.54 * x + pi * 2 * flight);
    }
    focus.visible = kind === 'post' && pull === 1 && !shot.reduced;
    if (focus.visible) {
      focus.position.set(0.84 * followX, 1.264 + 0.39 * followY, 1.37);
      focus.rotation.x = -0.16;
      focus.scale.setScalar(1 + Math.sin(t * 6) * 0.019 - 0.16 * arc(shot.progress || 0));
    }
    const stamp = mirror ? smooth((shot.progress || 0) * 1.83) : 0;
    const keepName = mirror && shot.action !== 1;
    const verdict = kind === 'verdict';
    const mark = verdict && (shot.reduced || age >= 1.666);
    const hit = verdict && !shot.reduced ? bell(age - 1.68, 0.068) : 0;
    stampHead.visible = verdict && !shot.reduced && age > 1.27 && age < 2.04;
    rating.visible = mark;
    if (stampHead.visible) {
      const lift = age < 1.667 ? 1 - smooth((age - 1.27) / 0.397) : smooth((age - 1.667) / 0.366);
      stampHead.position.set(0.25 * lift, 1.59 + 2.1 * lift, 1.499);
      stampHead.rotation.z = 0.074 + lift * 0.42;
    }
    if (mark) {
      rating.updateLabel(credit ? 'MEETS EXPECTATIONS' : 'TEAM PLAYER');
      rating.rotation.z = 0.074;
      rating.scale.setScalar(1 + 0.114 * hit);
    }
    const p = mirror
      ? 0
      : kind === 'post'
        ? pull
        : kind === 'vote'
          ? smooth(shot.progress || 0) * (shot.won ? 1 : 0)
          : credit
            ? 1
            : 0;
    const slap = kind === 'post' && !p ? 1 - smooth((age - 0.1) / 0.32) : 0;
    const shake = kind === 'post' ? bell(age - 0.44, 0.12) : 0;
    const push = kind === 'post' && shot.resolved ? arc(shot.progress) : 0;
    board.rotation.set(
      -0.16 + shake * 0.046 - 0.082 * push + hit * 0.083,
      0.014 * Math.sin(t) + 0.083 * (shot.gazeX || 0),
      -0.035 * shake + 0.086 * push * (shot.mood || 0),
    );
    paper.visible = p < 0.999;
    paper.position.x = paper.rotation.y = paper.rotation.x = 0;
    let curl = p;
    paper.position.y = -0.238 + slap * 0.29 - 0.5 * smooth((p - 0.84) * 6);
    paper.rotation.z = -0.048 + slap * 0.28 + p * p * 0.21;
    paper.position.z = 0.1 + slap * 0.94;
    if (mirror) {
      const away = keepName ? 1 + 1.36 * stamp : 1 - stamp;
      paper.position.x = 0.868 * away;
      paper.position.y += 0.33 * away + arc(stamp) * 0.2;
      paper.rotation.z += 0.216 * away + 0.036 * Math.sin(t * 3);
      paper.position.z += away * 0.398;
    }
    if (kind === 'post' && shot.peeledAt !== undefined) {
      const sec = age - shot.peeledAt;
      const flight = unit(sec / 0.34);
      const flick = arc(flight);
      const slide = smooth((sec - 0.59) / 1.13);
      const drop = smooth((sec - 1.85) / 0.34);
      const shakeOff = Math.sin(31 * sec) * bell(sec - 0.76, 0.18);
      curl = 1 - smooth(flight);
      paper.visible = sec < 2.185;
      paper.position.set(
        1.026 * flight + 0.056 * shakeOff + 0.51 * drop,
        -0.728 + 1.82 * flight + 0.677 * flick - slide * 0.492 - 2.11 * drop,
        0.107 - 0.326 * flight + 0.32 * flick + 0.41 * drop,
      );
      paper.rotation.set(
        -0.333 * flick,
        0.125 * shakeOff - 0.14 * flight,
        0.16 - 0.62 * flick - 0.34 * flight + 0.12 * shakeOff + 0.31 * slide - 1.04 * drop,
      );
    }
    if (last === curl) return;
    last = curl;
    for (let i = 0; i < pos.count; i++) {
      const x = rest[3 * i],
        y = rest[3 * i + 1];
      const edge = 0.67 - curl * 1.6;
      const d = Math.max(0, x - edge + (curl ? y * 0.31 : 0));
      const angle = Math.min(2.55, d / 0.105);
      pos.setXYZ(
        i,
        x - d + 0.105 * Math.sin(angle) + Math.max(0, d - 0.268) * Math.cos(angle),
        y + d * d * 0.16,
        0.105 * (1 - Math.cos(angle)) + 0.46 * Math.max(0, d - 0.268),
      );
    }
    pos.needsUpdate = true;
  };
}

function lunch(root) {
  const tray = group(root),
    random = rng(63);
  rounded(tray, 0x078076, 0, 0, 0, 1.02, 0.135, 0.65, 0.067, 'paint');
  rounded(tray, 0xffdf99, 0, 0.078, 0, 0.99, 0.052, 0.627, 0.023);
  const breads = [];
  for (const x of [-0.223, 0.192]) {
    const bread = group(tray);
    breads.push(bread);
    post(bread, 0xd16e20, x, 0.112, 0, 0.214, 0.21, 0.05, 30);
    post(bread, 0xffbb54, x, 0.15, 0, 0.212, 0.209, 0.028, 30);
    for (let j = 0; j < 17; j++) {
      const r = random() * 0.18,
        theta = random() * pi * 2;
      ball(
        bread,
        j % 3 ? 0x9b481c : 0x6f7a30,
        x + r * Math.cos(theta),
        0.166,
        r * Math.sin(theta),
        0.011 + random() * 0.014,
        0.004,
        0.012,
      );
    }
    bake(bread);
  }
  const tools = [fork(tray, -0.16, 0.215), fork(tray, 0.24, 0.215)];
  bake(tray);
  sign(tray, 'FROM MUM', 0, 0.036, 0.331, 0.67, 0.134, '#fff5d1', '#973c36');
  return (shot) => {
    const angle = shot.slide || 0,
      bounce = shot.resolved ? arc(shot.progress) : 0;
    tray.position.set(angle * 0.98, 0.968 + 0.065 * bounce, 1.63 - Math.abs(angle) * 0.57);
    tray.rotation.set(0.06, 0.14 * angle, -0.057 * bounce);
    for (const [i, bread] of breads.entries()) {
      const f = shot.resolved && shot.action === i ? unit((shot.progress - 0.18) / 0.77) : 0;
      const rise = arc(f);
      bread.position.set((i ? 1 : -1) * rise * 0.094, rise * 0.918, -0.11 * rise);
      // Flip around the centre of the paratha and land it back in the box.
      const turn = pi * 2 * smooth(f);
      bread.rotation.x = turn;
      bread.position.y += 0.14 * (1 - Math.cos(turn));
      bread.position.z -= 0.14 * Math.sin(turn);
    }
    for (const [i, f] of tools.entries()) {
      f.rotation.y = pi / 2;
      f.rotation.x = -bounce * (0.4 + i * 0.4);
      f.rotation.z = (i ? -1 : 1) * 0.74 * bounce;
      f.position.y = 0.187 + 0.14 * bounce * (1 + i * 0.5);
    }
  };
}

function shredder(root) {
  const rail = group(root, 0, 1.07, 1.38);
  rounded(rail, ink, 0, 0, 0, 1.4, 0.37, 0.48, 0.065, 'metal');
  rounded(rail, 0x607891, 0, 0.16, 0, 1.44, 0.065, 0.52, 0.031, 'metal');
  block(rail, 0x0a1421, 0, 0.193, -0.014, 1.12, 0.017, 0.121);
  for (let i = -9; i <= 9; i++)
    block(rail, i % 2 ? 0x90aabb : 0xe2e7e6, i * 0.052, 0.19, -0.013, 0.027, 0.036, 0.102, 'metal');
  sign(rail, 'HR  •  SHRED', 0, 0, 0.245, 0.87, 0.168, '#ffc086', '#532a31');
  const paper = group(rail);
  rounded(paper, cream, 0, 0.322, 0, 0.86, 0.648, 0.02, 0.008);
  for (let j = 0; j < 4; j++)
    block(paper, 0x43797d, -0.05, 0.09 + 0.062 * j, 0.015, 0.49 + (j % 2) * 0.12, 0.021, 0.01);
  const mark = sign(paper, '', 0, 0.454, 0.024, 0.786, 0.208, '#162c48', '#f8eac6');
  const scan = group(paper);
  block(scan, 0x06aaae, 0, 0, 0.03, 0.882, 0.018, 0.009, 'light');
  block(scan, 0xbfffff, 0, 0.003, 0.037, 0.921, 0.006, 0.008, 'light');
  for (const s of [-1, 1]) block(scan, 0x0aa996, s * 0.47, 0, 0.01, 0.036, 0.053, 0.016, 'light');
  bake(scan, false);
  const pin = group(paper, 0.25, 0.29, 0.046);
  post(pin, 0xe74832, 0, 0, 0, 0.054, 0.051, 0.082, 18).rotation.x = pi / 2;
  ball(pin, 0xff6340, 0, 0, 0.046, 0.066, 0.066, 0.044);
  bake(pin);
  bake(paper);
  bake(rail);
  const strips = Array.from({ length: 13 }, (_, i) => {
    const g = group(root);
    block(g, i % 3 ? cream : 0xfcd066, 0, 0, 0, 0.039, 0.284, 0.009);
    return bake(g, false);
  });
  return (shot, t) => {
    const r = shot.reel || 0;
    rail.position.y = 1.07 + Math.sin(t * 46) * 0.004 * (shot.manual ? 0 : 1);
    const stop = shot.resolved ? smooth(shot.progress * 2) : 0;
    const grip = shot.grip || 0;
    paper.position.set(
      (shot.drift || 0) * 0.34,
      0.211 - (shot.manual ? 0 : 0.373 * r * r) * (1 - stop) + 0.36 * grip + 0.175 * stop,
      0.078 * grip,
    );
    paper.rotation.x = -0.12;
    paper.rotation.z = 0.025 * Math.sin(4 * t) + 0.086 * stop - 0.26 * (shot.drift || 0);
    scan.visible = !shot.resolved;
    scan.position.y = shot.manual ? 0.31 : 0.102 + 0.35 * r;
    pin.visible = !!shot.resolved;
    mark.updateLabel(shot.file || '');
    for (const [i, p] of strips.entries()) {
      const phase = (r + i * 0.146) % 1;
      p.visible = !shot.manual && !shot.resolved;
      p.position.set((i - 6) * 0.072, 1.135 + phase * 0.34 - phase * phase * 0.68, 1.57 + 0.65 * phase);
      p.rotation.set(i * 0.73 + phase * 6, 0.62 * Math.sin(12 * i + phase), phase * Math.sin(i) * 0.65);
    }
  };
}

function meetings(root) {
  const files = [];
  for (let i = 0; i < 10; i++) {
    const g = group(root);
    const col = [0x276c84, 0xeca330, 0xd75c44, 0x405170][i % 4];
    rounded(g, col, 0, 0, 0, 0.93, 0.131, 0.62, 0.018);
    block(g, cream, 0, 0.007, 0.008, 0.9, 0.093, 0.609);
    block(g, col, 0, 0, 0.317, 0.93, 0.124, 0.02);
    for (const side of [-1, 1]) ball(g, brass, side * 0.38, 0, 0.335, 0.022, 0.022, 0.009, 'metal');
    bake(g);
    sign(g, ['SYNC', 'PRE-SYNC', 'QUICK CALL', 'TOUCH BASE', 'RECAP'][i % 5], 0, 0, 0.334, 0.55, 0.105);
    files.push(g);
  }
  return (shot) => {
    const n = shot.folders ?? 0;
    for (let i = 0; i < files.length; i++) {
      const g = files[i],
        v = unit(n - i);
      g.visible = v > 0;
      if (!v) continue;
      const fly = 1 - v;
      const toss = (shot.toss || 0) * (0.46 + 0.08 * i);
      g.position.set(
        -0.71 + toss * (i % 2 ? 0.33 : -0.33) + Math.sin(6.6 * i) * 0.054 + fly * 1.57,
        0.954 + 1.53 * toss + 0.137 * i + fly * 0.45 + 0.58 * arc(v),
        1.24 + 0.03 * Math.sin(i) - fly * 0.53,
      );
      g.rotation.set(-fly * 0.84, 0.18 * Math.sin(i * 8.5), -0.32 * arc(v) + toss * (i % 2 ? -0.57 : 0.67));
    }
  };
}

function phone(root) {
  const device = group(root);
  rounded(device, ink, 0, 0, 0, 0.51, 0.87, 0.082, 0.041, 'metal');
  rounded(device, 0x1da590, 0, 0, 0.039, 0.457, 0.8, 0.035, 0.016, 'light');
  ball(device, cream, 0, 0.1, 0.066, 0.131, 0.131, 0.022);
  ring(device, teal, 0, 0.11, 0.09, 0.062, 0.026).scale.set(0.044, 0.082, 0.031);
  const screen = sign(device, 'MUM', 0, -0.16, 0.063, 0.412, 0.118);
  block(device, ink, 0, 0.344, 0.062, 0.12, 0.022, 0.013);
  bake(device);
  const keyboard = group(root, 0.203, 0.916, 1.136);
  rounded(keyboard, ink, 0, 0, 0, 1.076, 0.06, 0.481, 0.025, 'metal');
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < 10; i++) {
      block(
        keyboard,
        i === 9 ? 0xffb047 : 0x94eee8,
        (i - 4.5) * 0.098,
        0.042,
        r * 0.105 - 0.161,
        0.084,
        0.025,
        0.087,
        'light',
      );
    }
  block(keyboard, cream, 0, 0.042, 0.153, 0.491, 0.024, 0.068);
  bake(keyboard);
  const lid = group(keyboard, 0, 0.072, -0.232);
  rounded(lid, ink, 0, 0.249, 0, 1.091, 0.515, 0.055, 0.032, 'metal');
  rounded(lid, 0x164766, 0, 0.245, 0.022, 1.015, 0.449, 0.025, 0.019);
  block(lid, 0x74ffda, 0, 0.12, 0.038, 0.78, 0.021, 0.004, 'light');
  bake(lid);
  sign(lid, 'EOD PLS', 0, 0.282, 0.047, 0.879, 0.223, '#ffe4a9', '#613345');
  const strike = block(group(keyboard), 0xff8c39, 0, 0, 0, 0.087, 0.016, 0.086, 'light').parent;
  bake(strike);
  return (shot, t) => {
    const ringing = shot.kind === 'gossip';
    keyboard.visible = !ringing;
    const settling = smooth(shot.progress || 0);
    const pull = unit(Math.max(-(shot.handY || 0), -(shot.handX || 0))) * 0.87;
    const closed = shot.resolved
      ? pull + (Number(shot.action === 0) - pull) * smooth(shot.progress / 0.43)
      : pull;
    lid.rotation.x = -0.18 + closed * 1.73;
    strike.visible = shot.age < 2.64 && closed < 0.77;
    const key = Math.floor(shot.age * 19);
    strike.position.set((((key * 7) % 10) - 4.5) * 0.098, 0.063, (key % 3) * 0.105 - 0.161);
    const shake = ringing || t % 2 < 0.42 ? 0.032 * Math.sin(63 * t) : 0;
    const snatch = ringing ? shot.pull || 0 : 0;
    device.position.set(
      (ringing ? 0.18 : -0.46) + shake + 0.15 * snatch,
      1.296 + Math.abs(shake) + snatch * 0.19,
      1.02,
    );
    device.rotation.set(-0.275, 0.31 + shake, (ringing ? -0.23 : 0.23) + shake - snatch * 0.53);
    const handX = (shot.handX || 0) * (1 - settling);
    const handY = (shot.handY || 0) * (1 - settling);
    if (ringing && shot.pull === 1) {
      device.position.x +=
        handX * 0.91 + (shot.action === 0 ? -1.68 : shot.action === 2 ? 1.68 : -0.66) * settling;
      device.position.y += handY * 0.71 + 0.54 * settling;
      device.rotation.z += handX * 0.34 + 0.28 * handY;
    } else if (!ringing) {
      device.position.x += Math.max(0, handX) * 1.11 + (shot.action === 2 ? 1.34 : 0) * settling;
      device.position.y += 0.24 * arc(settling);
    }
    screen.updateLabel(ringing ? (shot.pull === 1 ? 'CALL' : '99+') : 'MUM');
  };
}

function envelope(root) {
  const g = group(root);
  rounded(g, 0xd88b38, 0, 0, 0, 0.96, 0.51, 0.077, 0.038);
  for (let j = 0; j < 3; j++) block(g, cream, 0, 0.25 + j * 0.025, 0, 0.875, 0.06, 0.033);
  for (const x of [-1, 1]) bar(g, 0x99501e, [x * 0.476, 0.23, 0.041], [0, -0.059, 0.041], 0.009);
  const tag = sign(g, '', 0, -0.035, 0.046, 0.84, 0.186);
  bake(g);
  return (shot) => {
    tag.updateLabel(shot.bribe ? 'BONUS' : 'WEEKENDS');
    const slip = smooth(shot.age * 1.7);
    const settled = smooth(shot.progress || 0);
    const dx = (shot.handX || 0) * (1 - settled),
      dy = (shot.handY || 0) * (1 - settled);
    const p = settled;
    const shield = !shot.resolved || shot.action === 0,
      project = shot.action === 1;
    g.position.set(
      1.1 - slip * 0.98 + dx * 0.83 + p * (shield ? 1.07 : project ? 0 : -1.02),
      1.17 + dy * 0.73 + arc(slip) * 0.23 + arc(p) * (shield ? 0.74 : 0.24) + (project ? 0.31 * p : 0),
      1.18 - 0.33 * (1 - slip) + (project ? 0.46 : -0.3) * p,
    );
    g.rotation.set(-0.39 + 0.33 * p, -0.14, 0.15 + 0.27 * (1 - slip) - dx * 0.32 - p * 0.32);
  };
}
// A single instanced burst keeps the little metallic paper scraps cheap
// on phone GPUs. Their launch and fall follow the same clock as the actors.
function celebration(scene) {
  const rand = rng(1907);
  const bits = new T.InstancedMesh(
    new T.BoxGeometry(0.04, 0.081, 0.009),
    new T.MeshStandardMaterial({ roughness: 0.32, metalness: 0.19 }),
    54,
  );
  const temp = new T.Object3D();
  const rows = Array.from({ length: bits.count }, (_, i) => {
    bits.setColorAt(i, new T.Color([0x3af6da, 0xffcf57, 0xfe6682, 0xa2ccff][i % 4]));
    return {
      dir: i % 2 ? -1 : 1,
      v: 1.61 + rand() * 2,
      h: 4 + rand() * 2.2,
      z: rand(),
      spin: rand() * 13,
      lag: rand() * 0.36,
    };
  });
  bits.frustumCulled = false;
  scene.add(bits);
  return (shot) => {
    const loud = shot.kind === 'verdict' && shot.credit;
    const cheer = shot.kind === 'post' && shot.resolved && shot.action !== 1;
    const time = loud ? shot.age - 0.31 : cheer ? shot.progress * 1.21 : -1;
    bits.visible = !shot.reduced && time > 0 && time < 2.18;
    if (!bits.visible) return;
    for (const [i, d] of rows.entries()) {
      const u = Math.max(0, time - d.lag);
      const spread = loud ? 1 : 0.73;
      temp.position.set(
        (loud ? -0.76 : 0.81) + d.dir * d.v * u * spread,
        0.99 + d.h * u * spread - 4.46 * u * u * spread,
        d.z + 0.21 + 0.38 * u,
      );
      temp.rotation.set(d.spin * u, u * 11, d.dir * (i + u * d.spin));
      temp.scale.setScalar(unit(u * 12) * (1 - smooth((u - 0.86) / 0.62)));
      temp.updateMatrix();
      bits.setMatrixAt(i, temp.matrix);
    }
    bits.instanceMatrix.needsUpdate = true;
  };
}

// Physical reactions travel up from the post in world space. For the
// reply-all gag, reverse the CEO's heart and send it right back up.
function reactions(scene) {
  const line = new T.Shape();
  line.moveTo(0, -0.1);
  line.bezierCurveTo(-0.04, -0.064, -0.15, 0.019, -0.087, 0.077);
  line.bezierCurveTo(-0.052, 0.108, -0.012, 0.073, 0, 0.052);
  line.bezierCurveTo(0.012, 0.073, 0.052, 0.108, 0.087, 0.077);
  line.bezierCurveTo(0.15, 0.019, 0.04, -0.064, 0, -0.1);
  const g = new T.ExtrudeGeometry(line, {
    depth: 0.022,
    bevelEnabled: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    bevelSegments: 2,
    curveSegments: 8,
  });
  const material = new T.MeshStandardMaterial({
    color: 0xff3774,
    metalness: 0.23,
    roughness: 0.29,
    emissive: 0x78172e,
  });
  const hearts = new T.InstancedMesh(g, material, 6);
  hearts.frustumCulled = false;
  const tr = new T.Object3D();
  scene.add(hearts);
  return (shot) => {
    const { kind, age: a, progress: p = 0, action } = shot;
    const likes =
      kind === 'post' && (shot.resolved ? action !== 1 : a > 0.57 && a < 2.72 && !(shot.pull > 0));
    const lunch = kind === 'lunch' && shot.resolved;
    hearts.visible = !shot.reduced && (likes || lunch);
    if (!hearts.visible) return;
    const undo = shot.resolved && kind === 'post' && action === 0;
    hearts.count = undo || lunch ? 1 : 6;
    for (let i = 0; i < hearts.count; i++) {
      const phase = undo
        ? p < 0.33
          ? smooth(p * 3)
          : p < 0.66
            ? 1 - smooth((p - 0.33) * 3)
            : smooth((p - 0.66) * 3)
        : lunch
          ? p
          : unit(shot.resolved ? p * 1.6 - i * 0.103 : (a - 0.57) * 0.95 - i * 0.19);
      const angle = phase * 4 + i;
      const scale = undo ? 0.3 + 0.95 * phase : Math.sqrt(arc(phase)) * (lunch ? 0.92 : 0.73 + i * 0.047);
      tr.position.set(
        lunch ? (action ? 0.99 : -0.99) : 0.41 + 0.134 * Math.sin(angle),
        lunch ? 1.04 + 1.25 * phase : 1.52 + 1.18 * phase,
        1.08 - 0.32 * phase,
      );
      tr.scale.setScalar(scale);
      tr.rotation.set(0.12, Math.sin(angle) * 0.52, Math.cos(angle) * 0.23);
      tr.updateMatrix();
      hearts.setMatrixAt(i, tr.matrix);
    }
    hearts.instanceMatrix.needsUpdate = true;
  };
}
export function deskProps(scene) {
  const react = reactions(scene);
  const celebrate = celebration(scene);
  const models = new Map();
  const factories = { lunch, shredder, meetings, phone, envelope };
  return (shot, t) => {
    react(shot);
    celebrate(shot);
    const name =
      shot.kind === 'mirror'
        ? 'mirror' + shot.who + shot.time
        : {
            post: 'slide',
            vote: 'slide',
            verdict: 'slide',
            files: 'shredder',
            agenda: 'meetings',
            lunch: 'lunch',
            phone: 'phone',
            gossip: 'phone',
            pressure: 'envelope',
          }[shot.kind];
    const token = name === 'slide' ? name + shot.time : name;
    for (const [key, item] of models) item.root.visible = key === token;
    if (!name) return;
    if (!models.has(token)) {
      const root = group(scene);
      models.set(token, {
        root,
        animate:
          name === 'slide' || shot.kind === 'mirror'
            ? slide(root, shot.kind === 'mirror' ? shot.who : null, shot.time)
            : factories[name](root),
      });
    }
    models.get(token).animate(shot, t);
  };
}
