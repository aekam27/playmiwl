import { rng, group, bake, post, ring, rounded, bar, block, ball, pi } from './mesh.mjs';
import { sign, texture, decal } from './surface.mjs';
import { venues, venueBlocks } from '../after-hours.mjs';
import { employee } from './furniture.mjs';

const ink = 0x19243e,
  cream = 0xffe8c0,
  brass = 0xd79447;
const palette = [0x4769f1, 0xd54cab, 0x804eda, 0x235bb4, 0x259fa7];
// Hand-drawn harbour panorama behind the dining room windows and the rooftop DJ.
function harbourLights(g, shell, dawn) {
  const random = rng(7701);
  const sky = texture(1536, 384, (c, w, h) => {
    const glow = c.createLinearGradient(0, 0, 0, h);
    const ramp = dawn
      ? ['#352658', '#ac4ddf', '#ff716b', '#ffbc57']
      : ['#041736', '#0b3765', '#107e9a', '#ea9ca6'];
    ramp.forEach((tone, i) => glow.addColorStop(i / 3, tone));
    c.fillStyle = glow;
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 310; j++) {
      c.fillStyle = '#ffeeda';
      const x = random() * w,
        y = random() * h,
        r = 1.6 * random();
      c.fillRect(x, y, r, r);
    }
    c.fillStyle = dawn ? '#ffdc7f' : '#ffefd4';
    c.beginPath();
    c.arc(w * (dawn ? 0.5 : 0.57), dawn ? 179 : 126, dawn ? 83 : 29, 0, 2 * pi);
    c.fill();
    for (let k = 0; k < 2; k++) {
      for (let x = 0; x < w;) {
        const width = 12 + Math.floor(random() * 34);
        const y = 265 - random() * 93 + k * 48 - random() * 69;
        c.fillStyle = k ? '#101b37' : dawn ? '#844575' : '#1b4264';
        c.fillRect(x, y, width, 350 - y);
        if (random() < 0.43) {
          c.fillRect(x + width * 0.42, y - 16, 5, 24);
          c.fillRect(x + width * 0.46, y - 33, 1.6, 35);
          c.fillStyle = '#ff9782';
          c.fillRect(x + width * 0.46 - 1, y - 33, 3, 2);
        }
        for (let j = x + 3; j < x + width - 2; j += 6)
          for (let a = y + 7; a < 330; a += 8) {
            if (random() < 0.59) continue;
            c.fillStyle = random() > 0.36 ? '#ffde84' : '#b6e3ff';
            c.fillRect(j, a, 3.4, 4);
          }
        x += width + random() * 3;
      }
    }
    c.fillStyle = '#1a315a';
    c.fillRect(0, 323, w, 61);
    for (let j = 0; j < 1100; j++) {
      const x = random() * w;
      c.fillStyle = j % 3 === 0 ? '#ffc06f91' : '#54e9ffa8';
      c.fillRect(x, 323 + random() ** 1.6 * 59, random() * 15, 1.2);
    }
  });
  sky.userData.shared = false;
  decal(g, sky, 0, 2.65, -8.44, 20, 5);
  for (let j = -4; j <= 4; j++) {
    if (j === 0) continue;
    block(shell, ink, 2.31 * j, 2.62, -8.35, 0.068, 5.21, 0.18);
  }
  for (const side of [-1, 1]) {
    for (const height of [1.5, 1.62])
      block(shell, brass, side * 7.79, height, -7.77, 4.4, 0.036, 0.067, 'metal');
    for (let j = 0; j < 9; j++) post(shell, ink, side * (5.55 + j * 0.56), 0.82, -7.77, 0.038, 0.038, 1.63);
  }
}
function* build(root, v, i) {
  const g = group(root, v.x, 0, -v.z);
  const shell = group(g),
    neon = group(g);
  const club = i === 0 || i === 3,
    dining = i === 1 || i === 5;
  const color = v.light;
  block(shell, club ? 0x201936 : dining ? 0x654236 : 0x46556d, 0, 0.001, -7, 46, 0.048, 51);
  for (const wall of venueBlocks[i]) {
    const x = wall.x - v.x,
      z = v.z - wall.z;
    if (wall.h < 6) continue;
    block(shell, x === 0 ? v.wall : 0x233350, x, wall.h * 0.5, z, wall.w, wall.h, wall.d);
    block(shell, ink, x, wall.h + 0.24, z, wall.w + 0.48, 0.47, wall.d + 0.32);
    if (!x) continue;
    for (let y = 2.6; y < wall.h - 0.8; y += 3.15) {
      block(shell, v.wall, x, y - 1.47, z, 8.12, 0.26, 27.2);
      for (let j = -2; j <= 2; j++)
        block(
          shell,
          (i + j) % 2 ? 0xffcb7a : 0x67aabc,
          x + j * 1.46,
          y,
          z + 13.52,
          1.04,
          1.68,
          0.09,
          'light',
        );
      for (let j = -6; j <= 6; j++)
        block(
          shell,
          (i + j) % 2 ? 0x49809e : 0xffcc7e,
          x - Math.sign(x) * 4.02,
          y,
          z + j * 1.95,
          0.09,
          1.76,
          1.56,
          'light',
        );
    }
  }
  yield;
  // Back bar, canopies and the plaza.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const x = s * (3.52 + j * 2.31);
      block(shell, ink, x, 3.42, -9.87, 2.12, 6.5, 0.36);
      block(shell, club ? palette[j] : dining ? 0xffbc6c : 0x7aacbc, x, 3.22, -9.59, 1.8, 5.22, 0.2, 'light');
      for (let k = 0; k < 4; k++) block(shell, v.wall, x, 1.63 + k * 1.39, -9.46, 1.98, 0.12, 0.18);
    }
    block(shell, ink, s * 1.07, 2, -9.91, 2.13, 3.98, 0.41);
    block(shell, color, s * 0.21, 1.86, -9.62, 0.09, 1.21, 0.11, 'light');
    post(shell, ink, s * 14, 2.46, 6, 0.11, 0.081, 4.91, 12);
    ball(shell, color, s * 14, 5.01, 6, 0.39, 0.38, 0.39, 'light');
    // Tables, candles and dining chairs or a speaker stack.
    const x = s * 10;
    if (club) {
      rounded(shell, ink, x, 1.89, -1.5, 2.58, 3.76, 2.48, 0.17);
      for (const y of [1.12, 2.76]) {
        ring(shell, color, x, y, -0.238, 0.71, 0.095, 'light', 24);
        ball(shell, 0x424570, x, y, -0.24, 0.59, 0.59, 0.24);
        ball(shell, ink, x, y, -0.081, 0.34, 0.34, 0.175);
      }
    } else {
      post(shell, brass, x, 0.62, -1.5, 0.36, 0.17, 1.2);
      post(shell, cream, x, 1.23, -1.5, 1.36, 1.36, 0.12, 24);
      for (let j = 0; j < 4; j++) {
        const a = j * pi * 0.5;
        const tx = x + Math.sin(a) * 1.75,
          tz = -1.5 + Math.cos(a) * 1.75;
        post(shell, v.wall, tx, 0.4, tz, 0.39, 0.51, 0.8);
        post(shell, 0xfdf6df, x + 0.93 * Math.sin(a), 1.32, -1.5 + 0.93 * Math.cos(a), 0.29, 0.31, 0.06, 16);
      }
      post(shell, brass, x, 1.58, -1.5, 0.15, 0.06, 0.6);
      ball(shell, 0xffed98, x, 1.93, -1.5, 0.12, 0.17, 0.12, 'light');
    }
  }
  yield;
  if (i === 3 || i === 5) harbourLights(g, shell, i === 3);
  if (i === 1) {
    for (let j = -4; j <= 4; j++) {
      const x = j * 2.09,
        base = 3.23 + (j % 2) * 0.5;
      block(shell, 0x621b23, x, 2.61, -8.62, 2.07, 5.22, 0.13);
      for (let k = -3; k <= 3; k++) block(shell, brass, x + 0.245 * k, 2.61, -8.5, 0.034, 5.2, 0.09);
      bar(shell, brass, [x, 6.43, -5.8], [x, base, -5.8], 0.02, 0.02);
      post(shell, 0x753322, x, base, -5.8, 0.116, 0.392, 0.42, 14);
      post(shell, brass, x, base - 0.203, -5.8, 0.404, 0.402, 0.062, 14);
      ball(shell, 0xffdf88, x, base - 0.235, -5.8, 0.22, 0.22, 0.22, 'light');
    }
    for (const s of [-1, 1]) {
      for (const x of [3.35, 5.95])
        for (let k = 0; k < 3; k++) {
          const pos = s * x;
          block(shell, 0x35192b, pos, 2.27 + k * 0.48, -5.42, 0.33, 0.51, 0.36);
          ball(shell, 0xffb347, pos, 2.24 + k * 0.48, -5.21, 0.077, 0.077, 0.073, 'light');
        }
    }
  }
  const bench = i === 3 ? 1.18 : i === 5 ? 0.92 : 2;
  block(shell, ink, 0, bench / 2, -8, 11, bench, 2);
  block(shell, color, 0, bench - 0.1, -6.95, 10.85, 0.11, 0.11, 'light');
  block(shell, i === 1 ? 0x8b482c : v.wall, 0, bench * 0.5, -6.94, 10, bench * 0.4, 0.09);
  if (i !== 3 && i !== 5)
    for (let j = -4; j <= 4; j++) post(shell, j % 2 ? cream : color, j, 2.23, -7.63, 0.13, 0.084, 0.44);
  block(shell, ink, 0, 5.55, -9, 16, 2.63, 0.72);
  for (const y of [4.21, 6.91]) block(shell, color, 0, y, -8.6, 16.45, 0.092, 0.12, 'light');
  sign(g, v.building.toUpperCase(), 0, 5.54, -8.61, 15.5, 2.39, '#' + color.toString(16).padStart(6, '0'));
  yield;
  if (club) {
    for (let a = -4; a <= 4; a++)
      for (let j = -4; j <= 4; j++) {
        block(
          shell,
          i === 3 ? ((a + j) % 2 ? 0x241841 : 0x442071) : palette[(a * a + j * j + i) % 5],
          a * 1.47,
          0.028,
          j * 1.47,
          1.42,
          0.034,
          1.42,
          'light',
        );
      }
    if (i === 3) {
      for (let j = -4; j <= 4; j++) {
        block(shell, 0xbd77ff, 1.47 * j, 0.058, 0, 0.044, 0.015, 13.2, 'light');
        block(shell, 0x9977ff, 0, 0.058, j * 1.47, 13.2, 0.015, 0.046, 'light');
      }
      for (let j = -13; j <= 13; j++) {
        const h = 0.36 + Math.sin(j * 83) * 0.28;
        block(neon, j % 3 ? 0xf36feb : 0x4cd3ff, j * 0.34, 0.47, -6.69, 0.195, h, 0.04, 'light');
      }
    }
    for (let j = 0; j < (i === 3 ? 2 : 5); j++)
      ring(
        neon,
        j % 2 ? color : 0xb8eeff,
        0,
        0.067 + j * 0.001,
        0,
        1.47 + j * 1.17,
        0.043,
        'light',
        48,
      ).rotation.x = pi / 2;
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++)
        bar(shell, color, [s * (5 + i), 0.08, -8], [s * (9 + i), 8, -8], 0.089, 0.082, 'light');
  } else {
    for (const side of [-1, 1])
      for (let j = 0; j < 4; j++) {
        const x = side * (3.2 + j * 2.95);
        post(shell, brass, x, 3.3, -8.94, 0.163, 0.133, 6.6);
        block(shell, cream, x, 6.6, -8.94, 0.53, 0.38, 0.53);
      }
    block(shell, v.wall, 0, 6.98, -8.6, 27, 0.52, 3.75);
    ring(shell, color, 0, 0.072, 0, 4.98, 0.09, 'light', 56).rotation.x = pi / 2;
    for (let j = 0; j < 11; j++)
      block(shell, i === 4 ? 0x7dbff8 : 0xfbd27e, 0, 0.03, 5.97 + j * 1.06, 4 - 0.11 * j, 0.03, 0.13);
  }
  if (dining || club) {
    for (const s of [-1, 1]) {
      bar(shell, ink, [s * 14, 5.15, 6], [0, 7.88, -8], 0.034, 0.034);
      for (let j = 1; j < 16; j++) {
        ball(
          shell,
          j % 3 ? 0xffd394 : color,
          s * 14 * (1 - j / 16),
          5.02 + j * 0.17,
          6 - j * 0.875,
          0.123,
          0.193,
          0.123,
          'light',
        );
      }
    }
  }
  yield;
  bake(shell);
  bake(neon);
  return { g, neon, club };
}
export function* eastbank(parent, city) {
  const buildings = [];
  for (const [i, v] of venues.entries()) {
    buildings.push(yield* build(parent, v, i));
    yield;
  }
  const crowd = group(parent);
  const dancers = [];
  return (t) => {
    let near = null,
      approach = false;
    const p = city.after.game?.origin ?? city.p;
    for (const [i, v] of venues.entries()) {
      const { g, neon, club } = buildings[i],
        d = Math.hypot(p.x - v.x, p.z - v.z);
      g.visible = d < 182;
      if (d < 56) approach = true;
      if (d < 34) near = v;
      if (club && d < 55 && !city.settings.reduced) {
        const pulse = Math.sin((i === 3 ? 13.1 : 10.93) * t);
        if (i === 3) neon.scale.y = 1 + 0.41 * pulse;
        else neon.scale.setScalar(0.84 + 0.13 * pulse);
      }
    }
    if (approach && dancers.length < 8) {
      do {
        const holder = group(crowd);
        dancers.push({ holder, act: employee(holder, 0, 0, dancers.length % 5) });
      } while (near && dancers.length < 8);
    }
    crowd.visible = !!near;
    if (!near) return;
    const club = near.id === 13 || near.id === 16;
    const open = city.clock.now >= (near.id === 16 ? 1410 : 1200);
    crowd.position.set(near.x, 0.06, -near.z);
    for (const [j, { holder, act }] of dancers.entries()) {
      const s = j % 2 ? -1 : 1;
      const d = club ? 3.5 + (j % 3) * 1.1 : 7 + (j % 3);
      holder.position.set(s * d, 0, j < 2 ? -6.82 : 3.2 - Math.floor(j / 2) * 2.6);
      holder.rotation.y = j < 2 ? 0 : -s * 0.92 + 0.23 * Math.sin(t + j);
      holder.visible = club ? open || j < 2 : j < 5;
      if (!holder.visible) continue;
      act(t + j, false, {
        dance: club && open && !city.settings.reduced,
        gesture: 0.61,
        turn: 0.13 * Math.cos(t + j),
      });
    }
  };
}

// Pose the same articulated owl in front of the venue or office. The normal
// street, people, vehicles and lights remain in the scene throughout play.
export function closeup(view) {
  const { scene, city: m, rig, owl, shade, lens } = view;
  const guests = new Map();
  const table = group(scene);
  post(table, brass, 0, 0.55, 0, 0.1, 0.32, 1.1);
  post(table, brass, 0, 0.067, 0, 0.34, 0.47, 0.134, 24);
  post(table, 0x78263f, 0, 1.03, 0, 0.92, 0.98, 0.15, 36);
  post(table, cream, 0, 1.11, 0, 0.926, 0.936, 0.035, 36);
  for (const s of [-1, 1]) {
    post(table, 0x591722, s * 1.44, 0.32, -0.1, 0.36, 0.31, 0.64, 24);
    const chair = group(table, s * 1.44, 0, -0.1);
    chair.rotation.y = -s * 0.91;
    rounded(chair, 0x7d243b, 0, 1.04, -0.43, 0.92, 0.94, 0.19, 0.094);
    block(chair, brass, 0, 1.47, -0.45, 0.91, 0.035, 0.166);
    bar(chair, brass, [-0.36, 0.19, 0.41], [0.36, 0.19, 0.41], 0.028, 0.028);
    for (const side of [-1, 1])
      bar(chair, brass, [side * 0.36, 0.19, 0.41], [side * 0.27, 0.51, 0.04], 0.021, 0.021);
    post(table, 0xc55b46, s * 1.44, 0.64, -0.1, 0.48, 0.47, 0.09, 24);
    const x = s * 0.55;
    post(table, 0xfffcf0, x, 1.146, 0, 0.278, 0.22, 0.047, 24);
    ring(table, 0xe4ad52, x, 1.173, 0, 0.246, 0.009, 'light', 30).rotation.x = pi / 2;
    ball(table, 0xe08a32, x, 1.204, 0, 0.15, 0.082, 0.126);
    for (let j = 0; j < 4; j++)
      ball(table, j % 2 ? 0xf13b25 : 0x5f9937, x + s * 0.15, 1.22, 0.035 + j * 0.038, 0.045, 0.037, 0.046);
    post(table, 0x982337, s * 0.385, 1.26, -0.42, 0.092, 0.056, 0.26);
    post(table, brass, s * 0.385, 1.39, -0.42, 0.094, 0.093, 0.01);
    bar(table, brass, [s * 0.31, 1.15, -0.15], [s * 0.31, 1.15, 0.15], 0.022, 0.018);
  }
  post(table, brass, 0, 1.21, 0, 0.1, 0.15, 0.16);
  post(table, cream, 0, 1.43, 0, 0.069, 0.071, 0.32, 16);
  ball(table, 0xffbc4c, 0, 1.66, 0, 0.049, 0.106, 0.049, 'light');
  bake(table);
  const extra = group(table);
  post(extra, 0x591722, 0, 0.32, -1.35, 0.36, 0.31, 0.64, 24);
  post(extra, 0xc55b46, 0, 0.64, -1.35, 0.48, 0.47, 0.09, 24);
  rounded(extra, 0x7d243b, 0, 1.04, -1.78, 0.92, 0.94, 0.19, 0.094);
  block(extra, brass, 0, 1.47, -1.8, 0.91, 0.035, 0.166);
  post(extra, 0xfffcf0, 0, 1.146, -0.561, 0.278, 0.22, 0.047, 24);
  ring(extra, 0xe4ad52, 0, 1.173, -0.561, 0.246, 0.009, 'light', 30).rotation.x = pi / 2;
  ball(extra, 0xe08a32, 0, 1.204, -0.56, 0.15, 0.082, 0.126);
  bake(extra);
  const mug = group(rig);
  post(mug, 0xffc362, 0, 0, 0, 0.092, 0.117, 0.23, 18);
  post(mug, 0xffe7a6, 0, 0.12, 0, 0.107, 0.107, 0.021, 18);
  bar(mug, 0xf75886, [0, 0.12, 0], [0.04, 0.29, 0], 0.012, 0.012);
  bake(mug);
  const pulse = (t, width) => (t < 0 || t > width ? 0 : Math.sin((pi * t) / width));
  return (t, dt) => {
    const a = m.after,
      g = a.game;
    for (const { holder } of guests.values()) holder.visible = false;
    table.visible = !!g?.seated;
    extra.visible = table.visible && m.pool.atVenue && !!m.pool.companion;
    mug.visible = !!g?.social && !g.seated;
    if (!g) return;
    const { origin, person, move } = g;
    const x = origin.x,
      z = -origin.z,
      y = g.fight && g.kind === 'fight' ? 0.035 : 0.07;
    const style = (person.style % 5) + (g.seated ? 5 : 0);
    if (!guests.has(style)) {
      const holder = group(scene);
      guests.set(style, { holder, act: employee(holder, 0, 0, style % 5, 0, !!g.seated) });
    }
    const { holder, act } = guests.get(style);
    holder.visible = true;
    const age = g.t - g.stamp,
      hit = pulse(g.t - g.stun, 0.48),
      pain = pulse(g.t - g.pain, 0.51);
    const strike = pulse(g.t - 1.08, 0.54),
      jab = move === 0 ? pulse(age, 0.44) : 0;
    const guard = move === 1 ? Math.min(1, Math.max(0, (1.87 - g.t) * 6)) : 0;
    const dodge = move === 2 ? pulse(g.t - 0.93, 0.85) : 0;
    const sway = t * (g.kind === 'party' ? 6.55 : 5.46);
    const factor = m.settings.reduced ? 0 : 1;
    if (g.social) {
      const sip = g.seated ? 0 : Math.max(0, Math.sin(g.t * 1.63)) ** 2;
      const angle = g.seated ? 0.91 : 0.42;
      table.position.set(x, y, z);
      rig.position.set(x - (g.seated ? 1.43 : 1.03), y + (g.seated ? 0.56 : 0), z - 0.14);
      owl.animate({ grounded: true, sip }, t, dt, false, true, angle);
      owl.root.rotation.y = angle + 0.048 * Math.sin(2 * t);
      mug.position.set(0.77 - 0.44 * sip, 0.79 + 0.25 * sip, 0.35 + 0.47 * sip);
      mug.rotation.z = -sip * 0.33;
      holder.position.set(x + (g.seated ? 1.41 : 1.16), y, z - 0.14);
      holder.rotation.set(0, -angle, 0);
      const round = Math.floor(g.t / 3.4);
      act(t, false, {
        speaking: round % 2 === 0,
        listening: round % 2 === 1,
        line: round,
        mood: person.trust >= 0 ? 0.84 : -0.35,
        gaze: -0.37,
        laugh: round % 2 === 1 ? pulse((g.t % 3.4) - 0.68, 0.91) : 0,
        reduced: m.settings.reduced,
        gesture: 0.77,
        turn: 0.12 * Math.sin(t),
      });
    } else if (g.fight) {
      rig.position.set(x - 1.04 + 0.69 * jab - 0.33 * pain - 0.22 * dodge, y, z - 0.91 * dodge);
      owl.animate({ grounded: true, boxing: true, jab, guard }, t, dt, false, true, pi * 0.5);
      owl.root.rotation.y = pi * 0.5 - 0.26 + 0.31 * jab;
      rig.rotation.z = 0.25 * pain - 0.13 * jab;
      holder.position.set(x + 1.02 - 0.68 * strike + 0.39 * hit, y, z);
      holder.rotation.set(0, -pi * 0.5 + 0.23, 0.26 * strike - 0.22 * hit);
      act(t, false, {
        boxing: true,
        punch: strike,
        low: a.target === 2,
        motion: 0.18,
        steps: t * 4,
        shock: hit,
        mood: -0.88,
        reduced: m.settings.reduced,
      });
    } else {
      const tap = pulse(age, 0.66);
      rig.position.set(
        x - 0.82 + (move === 0 ? -0.51 : move === 1 ? 0.51 : 0) * tap,
        y + 0.14 * Math.abs(Math.sin(sway)) + 0.18 * tap,
        z,
      );
      owl.animate({ grounded: true, dance: sway }, t, dt, false, true, 0);
      owl.root.rotation.y =
        0.22 + 0.41 * Math.sin(sway) + (move === 2 ? pi * 2 * Math.min(1, age / 0.65) * factor : 0);
      holder.position.set(x + 1.13 + 0.26 * Math.sin(sway), y, z - 0.51);
      holder.rotation.set(0, -0.45, 0);
      act(t, false, {
        dance: true,
        motion: 0.68,
        steps: sway,
        gaze: -0.62,
        mood: 1,
        laugh: tap,
        reduced: m.settings.reduced,
      });
    }
    shade.position.set(rig.position.x, y + 0.026, rig.position.z);
    const distance = Math.max(g.seated ? 5.85 : 5, (g.seated ? 5.33 : 4.84) / lens.aspect);
    lens.position.set(
      x + factor * 1.1 * Math.sin(t * 0.66),
      y + (g.seated ? 2.45 : 1.64) + factor * 0.22 * Math.cos(t * 1.2),
      z + distance,
    );
    lens.clearViewOffset();
    lens.fov = 46;
    lens.lookAt(x, y + (g.seated ? 1.21 : 0.84), z);
    lens.updateProjectionMatrix();
    lens.updateMatrixWorld();
  };
}
