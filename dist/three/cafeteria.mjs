import {
  T,
  group,
  block,
  rounded,
  bar,
  post,
  ring,
  ball,
  pi,
  bake,
  shadow,
  glow,
  damp,
  angleTo,
  dispose,
} from './mesh.mjs';
import { mix, bell, sign } from './surface.mjs';
import { chair, employee, plant, mug } from './furniture.mjs';
import { wingGrip } from './grip.mjs';
import { artwork, prints } from './prints.mjs';
import { glass } from './workplace.mjs';
import { counter, bench, stool, guests, cafeDoor, cafeFront, pickup } from '../lunch.mjs';

const smooth = T.MathUtils.smoothstep;
const teal = 0x12615c,
  ink = 0x1f2434,
  wood = 0xa54c25,
  honey = 0xffb330,
  cream = 0xffedcb,
  brass = 0xd9934d;
const sides = [-1, 1];
function samosa(g, x, y, z, yaw) {
  const crust = post(g, 0xfe9b2e, x, y + 0.106, z, 0.176, 0.023, 0.21, 3);
  crust.rotation.y = yaw;
  for (let i = 0; i < 3; i++) {
    const a = yaw + (i * 2 * pi) / 3;
    bar(
      g,
      0xfec868,
      [x + Math.sin(a) * 0.158, y + 0.012, z + Math.cos(a) * 0.158],
      [x, y + 0.222, z],
      0.016,
      0.012,
    );
  }
  ball(g, 0x429547, x + 0.043, y + 0.19, z + 0.027, 0.058, 0.012, 0.031);
}
function dish(g, x, y, z, food = true) {
  post(g, cream, x, y + 0.025, z, 0.205, 0.31, 0.057, 28, 'paint');
  ring(g, 0x307d77, x, y + 0.055, z, 0.278, 0.011).rotateX(pi / 2);
  if (!food) return;
  ball(g, 0xffe2a9, x, y + 0.083, z, 0.165, 0.107, 0.16);
  for (let n = 0; n < 10; n++) {
    const a = n * 2.4;
    ball(
      g,
      [0x70b049, 0xe6572f, 0xffc348][n % 3],
      x + Math.cos(a) * 0.148,
      y + 0.091 + 0.04 * Math.sin(n * 4),
      z + Math.sin(a) * 0.15,
      0.05,
      0.043,
      0.058,
    );
  }
}
// The office camera is on the kitchen side of the door. The upper
// sign and lintel lift out of shot as Miwl crosses the threshold.
function walkway(parent) {
  const { left, right, z, end } = cafeDoor;
  const bridge = group(parent),
    mid = (left + right) / 2,
    width = right - left;
  const span = z - end;
  block(bridge, ink, mid, -0.101, -end - span / 2, width, 0.2, span);
  block(bridge, teal, mid, 0, -end - span / 2, width - 0.12, 0.021, span);
  const doorway = group(bridge, mid, 0, -z);
  sign(doorway, 'CAFETERIA', 0, 3.01, 0.126, 2.76, 0.54, '#ffe0a3', '#095047');
  block(doorway, brass, 0, 3.01, 0, 3.02, 0.675, 0.211, 'metal');
  block(doorway, honey, 0, 2.648, 0.084, 2.96, 0.039, 0.163, 'light');
  bake(doorway, false);
  // Close behind Miwl before the office beyond the bridge is culled.
  const panels = sides.map((s) => {
    const door = group(doorway);
    block(door, teal, 0, 1.34, 0, width / 2, 2.68, 0.092);
    for (const edge of sides)
      block(door, brass, edge * (width / 4 - 0.032), 1.34, 0.054, 0.048, 2.68, 0.026, 'metal');
    for (const y of [0.17, 0.22, 2.45]) block(door, honey, 0, y, 0.055, width / 2, 0.027, 0.026, 'light');
    block(door, ink, 0, 1.66, 0.061, 1.01, 1.26, 0.028);
    block(door, 0x3a928e, 0, 1.66, 0.08, 0.923, 1.17, 0.022);
    bar(door, brass, [-s * 0.529, 0.76, 0.14], [-s * 0.529, 1.63, 0.14], 0.041);
    return bake(door, false);
  });
  const mat = sign(bridge, 'CAFETERIA', mid, 0.026, -z + 0.51, 2.45, 0.74, '#ffdc82', '#123837');
  mat.rotation.x = -pi / 2;
  for (const side of sides) {
    const x = side === 1 ? right : left;
    glass(bridge, x, 0.59, -end - span / 2, span, 1.18, pi / 2, 0.24);
    for (const h of [0.15, 1.19]) block(bridge, brass, x, h, -end - span / 2, 0.081, 0.059, span, 'metal');
    for (let i = 0; i <= 3; i++) block(bridge, ink, x, 0.61, -end - (i * span) / 3, 0.089, 1.22, 0.096);
    block(bridge, ink, x, 1.39, -z, 0.129, 2.78, 0.149);
    block(bridge, honey, x, 1.39, -z + 0.081, 0.041, 2.73, 0.029, 'light');
    block(bridge, brass, x - side * 0.112, 0.011, -end - span / 2, 0.076, 0.018, span, 'metal');
    for (let i = 0; i < 3; i++)
      block(
        bridge,
        0xffc256,
        mid + side * 0.196,
        0.019,
        -z + 1.48 + 0.64 * i,
        0.49,
        0.014,
        0.084,
        'light',
      ).rotation.y = side * 0.53;
  }
  bake(bridge, false);
  return (r) => {
    bridge.visible = r.p.z < 20.8 && r.p.x > -3 && !r.ride;
    doorway.visible = bridge.visible && r.p.z < 15.15;
    if (doorway.visible) {
      const open = r.reduced ? Number(r.p.z > end) : smooth(r.p.z, end, 13.86);
      for (let i = 0; i < panels.length; i++) {
        panels[i].position.x = sides[i] * width * (0.25 + open * 0.53);
        panels[i].visible = open < 0.999;
      }
    }
  };
}
function room(parent) {
  const floor = group(parent);
  const center = bench.x;
  // A tiled floor and full-height windows wrap the dining room. All
  // architectural trim shares the same static batches as the furniture.
  const left = cafeDoor.left,
    right = 10.04,
    back = cafeDoor.end;
  const depth = back - cafeFront + 2.5,
    mid = (left + right) / 2;
  block(floor, ink, mid, -0.097, -back + depth / 2, right - left, 0.2, depth);
  block(floor, brass, mid, 0.006, -back + depth / 2, right - left, 0.012, depth);
  const dx = (right - left) / 10,
    dz = depth / 10;
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 10; j++)
      block(
        floor,
        (i + j) % 2 ? 0xba8060 : 0xf3ce94,
        left + dx * (i + 0.5),
        0.014,
        -back + dz * (j + 0.5),
        dx - 0.014,
        0.015,
        dz - 0.014,
        'wood',
      );
  for (const x of [left, right]) {
    glass(floor, x, 3.28, -back + depth / 2, depth, 6.56, pi / 2, 0.1);
    for (let i = 0; i <= 5; i++)
      block(floor, ink, x, 3.27, -back + (i * depth) / 5, 0.106, 6.56, 0.083, 'metal');
    for (const y of [0.36, 1.24, 5.2])
      block(floor, brass, x, y, -back + depth / 2, 0.118, 0.065, depth, 'metal');
    block(floor, teal, x, 0.16, -back + depth / 2, 0.11, 0.31, depth);
  }
  block(floor, ink, mid, 6.62, -back + depth / 2, right - left, 0.137, depth);
  const dining = group(floor, center, 0, -bench.z);
  block(dining, 0x103739, 0.16, 3.26, -2.29, 4.79, 6.52, 0.14);
  for (let i = 0; i < 26; i++) {
    const x = (i - 12.5) * 0.184 + 0.16;
    block(dining, wood, x, 3.34, -2.19, 0.117, 6.42, 0.095);
  }
  for (const y of [1.64, 4.11, 5.48]) block(dining, 0xffba59, 0.16, y, -2.117, 4.71, 0.038, 0.047, 'light');
  block(dining, teal, 0.16, 3.05, -2.118, 4.72, 1.87, 0.07);
  // Striped sunshade, with the same cream and orange as the street cafe.
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 0.36 + 0.16;
    const color = i % 2 ? cream : 0xe04b27;
    block(dining, color, x, 4.204, -1.847, 0.36, 0.09, 0.68).rotation.x = 0.29;
    block(dining, color, x, 4.007, -1.529, 0.36, 0.23, 0.081);
    ball(dining, color, x, 3.903, -1.529, 0.18, 0.083, 0.055);
  }
  rounded(dining, ink, 0, 0.266, -1.48, 4.73, 0.476, 1.16, 0.16);
  rounded(dining, teal, 0, 0.55, -1.45, 4.74, 0.239, 1.12, 0.112);
  for (let i = 0; i < 14; i++)
    rounded(dining, 0x207772, (i - 6.5) * 0.331, 1.02, -1.91, 0.323, 1.1, 0.26, 0.114);
  block(dining, brass, 0, 1.59, -1.92, 4.86, 0.069, 0.126, 'metal');
  chair(floor, stool.x, -stool.z, pi, honey);
  for (const s of sides) {
    const x = 1.06 * s;
    post(dining, ink, x, 0.49, 0, 0.104, 0.091, 0.93, 14, 'metal');
    post(dining, ink, x, 0.064, 0, 0.38, 0.38, 0.074, 24, 'metal');
    const cx = 1.46 * s;
    bar(dining, ink, [cx, 3.54, -0.25], [cx, 6.89, -0.25], 0.021);
    post(dining, brass, cx, 3.6, -0.25, 0.118, 0.09, 0.253, 16, 'metal');
    post(dining, 0xbf452a, cx, 3.35, -0.25, 0.455, 0.151, 0.358, 32);
    post(dining, 0xffdb86, cx, 3.159, -0.25, 0.425, 0.45, 0.042, 32, 'light');
    glow(dining, cx, 3.12, -0.25, 0xff9a34, 1.72, 0.26);
    dish(dining, x, 1.08, -0.543);
    mug(dining, x + s * 0.52, 1.08, -0.38);
    rounded(dining, 0x75372a, x, 1.054, -0.47, 1.42, 0.032, 0.844, 0.015);
  }
  rounded(dining, wood, 0, 0.94, 0, 4.28, 0.17, 1.958, 0.08);
  rounded(dining, brass, 0, 1.012, 0, 4.303, 0.042, 1.99, 0.02, 'metal');
  rounded(dining, 0xfac688, 0, 1.035, 0, 4.26, 0.038, 1.936, 0.017, 'wood');
  shadow(dining, 5.81, 3.37, true).position.set(0, 0.045, 0);
  for (const s of sides) {
    const x = 1.731 * s;
    post(dining, 0x37654c, x, 1.168, 0.29, 0.113, 0.155, 0.255, 20);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.39;
      const leaf = ball(
        dining,
        i % 2 ? 0x53af68 : 0x276c45,
        x + Math.sin(a) * 0.104,
        1.39,
        0.29 + Math.cos(a) * 0.104,
        0.055,
        0.153,
        0.039,
      );
      leaf.rotation.z = -0.71 * Math.sin(a);
      leaf.rotation.x = 0.71 * Math.cos(a);
    }
  }
  const board = group(dining, 0.16, 3.215, -2.006);
  rounded(board, ink, 0, 0, 0, 3.81, 0.82, 0.14, 0.067);
  sign(board, 'OUT OF OFFICE', 0, 0, 0.08, 3.69, 0.718, '#ffcf65', '#213234');
  for (const s of sides) bar(board, ink, [s * 1.38, 0.39, 0], [s * 1.38, 3.13, 0], 0.022);
  bake(board, false);
  plant(floor, 9.595, -7.39, 0.62);
  // Service counter with a warming lamp, stacked plates, chai and a
  // matching menu board. +Z faces the customer in local coordinates.
  const barTop = group(floor, counter.x, 0, -counter.z);
  barTop.rotation.y = pi / 2;
  rounded(barTop, teal, 0, 0.52, 0, 2.91, 0.987, 1.25, 0.081);
  for (let i = 0; i < 21; i++) block(barTop, 0x2a8571, (i - 10) * 0.132, 0.51, 0.634, 0.072, 0.85, 0.047);
  rounded(barTop, 0xffd3a2, 0, 1.034, 0, 2.98, 0.137, 1.384, 0.066);
  block(barTop, brass, 0, 0.97, 0.662, 2.86, 0.042, 0.046, 'metal');
  block(barTop, teal, 0, 1.91, -0.544, 2.85, 1.71, 0.113);
  block(barTop, brass, 0, 1.29, -0.476, 2.85, 0.04, 0.018);
  block(barTop, brass, 0, 2.044, -0.473, 2.675, 1.17, 0.022, 'metal');
  artwork(barTop, prints.tea, 0, 2.044, -0.452, 2.61);
  block(barTop, ink, 0, 2.838, -0.2, 3.03, 0.167, 0.924);
  // Brace the canopy from the back to keep the menu and hand-off clear.
  for (const s of sides)
    bar(barTop, brass, [s * 1.38, 2.23, -0.471], [s * 1.38, 2.77, 0.183], 0.033, 0.033, 'metal');
  block(barTop, 0xffe391, 0, 2.74, 0, 2.74, 0.039, 0.291, 'light');
  for (let i = 0; i < 5; i++) dish(barTop, -1.03, 1.102 + i * 0.046, 0, false);
  post(barTop, brass, 1.026, 1.467, -0.034, 0.221, 0.232, 0.725, 22, 'metal');
  post(barTop, ink, 1.026, 1.84, -0.034, 0.245, 0.183, 0.077, 20);
  bar(barTop, ink, [1.026, 1.34, 0.16], [1.026, 1.34, 0.34], 0.052);
  sign(barTop, 'PICK UP', 0, 0.56, 0.687, 1.74, 0.414);
  shadow(floor, 2.07, 3.8).position.set(counter.x, 0.045, -counter.z);
  bake(barTop, false);
  bake(dining, false);
  bake(floor, false);
}
function meal(g) {
  const tray = group(g);
  rounded(tray, 0xb83923, 0, 0, 0, 1.367, 0.071, 0.772, 0.034);
  rounded(tray, 0xffc35b, 0, 0.041, 0, 1.307, 0.028, 0.706, 0.013);
  dish(tray, 0.107, 0.06, 0.03);
  mug(tray, -0.426, 0.058, 0.116);
  for (let i = 0; i < 2; i++) {
    const x = -0.218 + i * 0.694;
    post(tray, cream, x, 0.094, -0.218, 0.099, 0.12, 0.079, 16);
    post(tray, i ? 0xac2918 : 0x5d8b25, x, 0.135, -0.218, 0.101, 0.104, 0.007, 16);
  }
  bake(tray, false);
  const snacks = sides.map((s) => {
    const piece = group(g);
    samosa(piece, 0, 0, 0, s * 0.61);
    return bake(piece, false);
  });
  const bite = group(g);
  ball(bite, 0xffbb47, 0, 0, 0, 0.124, 0.101, 0.111);
  bar(bite, 0xc5dfed, [0, 0, 0], [-0.342, 0, -0.066], 0.018, 0.023, 'metal');
  bake(bite, false);
  return { tray, snacks, bite };
}

function company(parent) {
  const seats = guests.map(({ x, z }, i) => {
    const holder = group(parent, x, 0, -z);
    const tag = sign(holder, '', 0, 2.395, 0.077, 1.49, 0.372, '#172230', '#ffcc49');
    const person = group(holder);
    let style, pose;
    return (who, l, t, calm) => {
      holder.visible = !!who;
      if (!who) return;
      if (who.style !== style) {
        if (pose) dispose(person);
        style = who.style;
        pose = employee(person, 0, 0, style, i ? -0.27 : 0.27, true, 'witness');
      }
      const chosen = l.active && l.aim === i;
      tag.visible = chosen && l.phase === 'share' && !l.line;
      if (tag.visible) tag.updateLabel(who.first.toUpperCase());
      const speaking = !!l.line && l.speaker === i;
      const whisper = l.done && !!l.line;
      const side = i ? -1 : 1;
      const hush = whisper && speaking;
      const idle = 0.5 + 0.5 * Math.sin(t * 1.32 + i * pi);
      const glance = l.sitting ? 0 : idle * 0.67;
      const chuckle = !whisper && l.line ? bell(l.elapsed - 1.08, 0.53) : 0;
      pose(t, false, {
        reduced: calm,
        turn: side * (glance * 0.65 + (hush ? 0.12 : 0)),
        gaze: side * (glance * 0.52 + (!speaking && l.line ? 0.79 : 0)),
        line: l.line?.text,
        speaking,
        listening: l.sitting && !speaking,
        whisper: hush,
        aside: whisper ? side : 0,
        sharedAge: l.elapsed,
        gesture: hush ? 0.5 : 1,
        mood: whisper ? -0.54 : 0.6,
        laugh: chuckle,
        suppress: speaking || calm ? 0 : chuckle,
        shock:
          l.phase === 'pass' && chosen
            ? bell(l.elapsed - 0.48, 0.15)
            : whisper && !speaking
              ? bell(l.elapsed - 0.25, 0.2)
              : 0,
      });
    };
  });
  return (pair, l, t, calm) => seats.forEach((animate, i) => animate(pair[i], l, t, calm));
}
const sideOf = (l) => ((l.line ? l.speaker : l.aim) ? 1 : -1);
export function faceLunch(l, p) {
  p.heading = l.phase === 'take' ? -pi / 2 : pi;
  if (p.reduced) return;
  const surprise = l.line && l.done ? bell(l.elapsed - 0.4, 0.22) : 0;
  p.expression = {
    wide: surprise,
    side: sideOf(l) * 0.51,
    up: l.line ? 0.08 : -0.34,
    squint: l.line && !l.done ? bell(l.elapsed - 1, 0.35) : 0,
  };
}

export function cafeteria(scene) {
  const floor = group(scene);
  const path = walkway(floor),
    cafe = group(floor);
  room(cafe);
  const { tray, snacks, bite } = meal(cafe);
  const hold = wingGrip(),
    staff = company(cafe);
  const pt = new T.Vector3();
  let look = 0;
  return (m, rig, owl, shade, t, dt) => {
    const r = m.office,
      l = m.lunch;
    floor.visible = !!r?.upper && !r.ride && r.p.z < 21 && r.p.x > -3 && !r.seated;
    if (!floor.visible) return;
    const b = r.site;
    floor.position.set(b.x, b.level, -b.z);
    const calm = m.settings.reduced;
    path(r);
    cafe.visible = r.p.z < 14.6 && r.p.x > 2.4;
    if (!cafe.visible) return;
    staff(l.group(), l, t, calm);
    const { seat, phase, elapsed: a } = l;
    const serving = phase === 'take';
    const seated = l.sitting;
    const pass = phase === 'pass' ? smooth(a, 0.05, 0.55) : 0;
    const carry = l.carrying || serving || seated;
    const eat = calm || phase !== 'finish' ? 0 : smooth(a, 0.42, 0.93) * (1 - smooth(a, 1.25, 1.64));
    const hop = calm ? 0 : Math.sin(pi * seat);
    const close = serving ? smooth(a, 0, 0.3) * (1 - smooth(a, 0.78, 1.02)) : 0;
    const lift = serving ? smooth(a, 0.3, 0.73) : carry ? 1 : 0;
    const bounce = l.line && !l.done && !calm ? bell(a - 1.17, 0.56) * Math.sin(a * 20) : 0;
    look = damp(look, seated ? sideOf(l) * seat : 0, 10, dt);
    if (l.active) {
      rig.position.x = mix(rig.position.x, b.x + (serving ? pickup.x : stool.x), serving ? close : seat);
      rig.position.z = mix(rig.position.z, -b.z - (serving ? counter.z : stool.z), serving ? close : seat);
      rig.position.y += 0.568 * seat + 0.24 * hop;
      shade.position.x = rig.position.x;
      shade.position.z = rig.position.z;
      shade.material.opacity *= 1 - 0.74 * seat;
      owl.body.rotation.x += 0.136 * seat + 0.13 * Math.sin(pi * pass) - 0.1 * eat;
      owl.body.rotation.y -= 0.18 * look;
      owl.face.neck.rotation.y -= 0.34 * look;
      owl.face.neck.rotation.x += 0.19 * close + 0.095 * seat - 0.27 * eat + 0.073 * bounce;
      owl.face.jaw.rotation.x += 0.34 * eat + 0.12 * Math.abs(bounce);
      owl.face.frames.position.y += 0.034 * bounce;
      for (const { leg } of owl.limbs) {
        leg.rotation.x -= 0.58 * seat;
        leg.position.z += 0.27 * seat;
        leg.position.y += 0.058 * hop;
      }
    }
    // The tray follows the real heading while walking. Set it down as the
    // chair catches Miwl, then release both wings for the pass.
    const yaw = owl.root.rotation.y;
    const angle = -pi / 2 + angleTo(-pi / 2, yaw) * lift;
    const dock = l.done ? 1 : seat;
    tray.rotation.y = angle + angleTo(angle, pi) * dock;
    tray.position.set(
      mix(counter.x + 0.33, rig.position.x - b.x + Math.sin(yaw) * 0.78, lift),
      mix(1.152, rig.position.y - b.level + 0.94 + 0.026 * Math.sin(t * 8) * (calm ? 0 : 1), lift) +
        0.114 * bell(a - 0.63, 0.17) * close,
      mix(-counter.z, rig.position.z + b.z + Math.cos(yaw) * 0.78, lift),
    );
    tray.position.lerp(pt.set(bench.x, 1.108, -bench.z + 0.47), dock);
    tray.visible = !l.done || l.tray === r.site.id;
    for (const { s, lift: arm } of owl.limbs) {
      const push = phase === 'pass' && s === -sideOf(l) ? Math.sin(pi * pass) : 0;
      const weight = serving ? smooth(a, 0.08, 0.32) : l.done ? seat : carry ? 1 : 0;
      if (weight) hold(arm, tray, s * 0.589, 0.071, weight * (1 - seat * 0.43), -0.06);
      if (push) hold(arm, tray, s * 0.57, 0.203, push, 0.27);
    }
    for (let i = 0; i < 2; i++) {
      const s = sides[i],
        snack = snacks[i];
      const served = (l.given & (1 << i)) !== 0;
      snack.visible = !served || l.tray === r.site.id;
      const u = served ? 1 : phase === 'pass' && l.aim === i ? pass : 0;
      snack.position
        .set(-0.2 - s * 0.246, 0.111, -0.058)
        .applyAxisAngle(T.Object3D.DEFAULT_UP, tray.rotation.y)
        .add(tray.position);
      snack.position.lerp(pt.set(bench.x + s * 0.981, 1.206, -bench.z - 0.384), u);
      snack.position.y += (calm ? 0.12 : 0.47) * Math.sin(pi * u);
      snack.rotation.z = calm ? 0 : s * 0.24 * Math.sin(pi * u);
      snack.rotation.y = calm ? 0 : u * pi * 1.3;
    }
    bite.visible = eat > 0;
    if (bite.visible) {
      owl.head.localToWorld(pt.set(0, -0.146, 0.65));
      floor.worldToLocal(pt);
      bite.position.copy(tray.position);
      bite.position.y += 0.17;
      bite.position.lerp(pt, eat);
      bite.rotation.y = pi;
      for (const { s, lift: arm } of owl.limbs) if (s === -1) hold(arm, bite, -0.29, 0.018, eat);
    }
  };
}
export function frameLunch(m, lens, aim, tight) {
  const { site: b, p } = m.office;
  const l = m.lunch,
    seat = l.seat;
  if (m.desk.active || m.people.talking || p.z > 18.1 || p.x < 1.54) return;
  const room = smooth(p.x, 1.54, 2.8) * (1 - smooth(p.z, 15.3, 17.4));
  const eye = lens.position;
  const close =
    l.phase === 'take' && !m.settings.reduced
      ? smooth(l.elapsed, 0, 0.27) * (1 - smooth(l.elapsed, 0.74, 1.02))
      : 0;
  const walk = 1 - smooth(p.z, 7.21, 13.9);
  const x = mix(p.x, 6.16, 0.34 * walk);
  eye.x = mix(eye.x, b.x + x + 0.36 * walk, room);
  eye.y = mix(eye.y, b.level + 4.46 + 0.58 * walk, room);
  eye.z = mix(eye.z, -b.z - Math.max(0.86, p.z - 4.93 - tight * 0.65), room);
  aim.x = mix(aim.x, b.x + x - 0.24 * walk, room);
  aim.y = mix(aim.y, b.level + 0.79 + 0.15 * walk, room);
  aim.z = mix(aim.z, -b.z - p.z - 0.37, room);
  const weight = seat + close;
  const line =
    l.line && !m.settings.reduced && l.sitting
      ? smooth(l.elapsed, 0, 0.39) * (1 - smooth(l.elapsed, 2.13, 3.25))
      : 0;
  const drift = line * sideOf(l);
  eye.x = mix(
    eye.x,
    b.x + (close ? counter.x + 2.63 + tight * 0.26 : bench.x + 0.33 - 0.22 * tight + drift * 0.87),
    weight,
  );
  eye.y = mix(eye.y, b.level + (close ? 2.71 : 4.46 + 0.12 * tight - 0.94 * line), weight);
  eye.z = mix(
    eye.z,
    -b.z - (close ? counter.z - 3.18 - 0.41 * tight : bench.z - 4.72 - tight * 0.14 + line * 1.34),
    weight,
  );
  aim.x = mix(aim.x, b.x + (close ? counter.x + 0.34 - 0.48 * tight : bench.x + drift * 0.23), weight);
  aim.y = mix(aim.y, b.level + (close ? 1.36 : 1.48 + 0.18 * line), weight);
  aim.z = mix(aim.z, -b.z - (close ? counter.z : bench.z + 0.7 * line), weight);
  lens.lookAt(aim);
  lens.fov = mix(
    lens.fov,
    mix(55 + tight * 18, close ? 43 + tight * 39 : 43 + tight * 27 + line * tight * 8, weight),
    room,
  );
}
