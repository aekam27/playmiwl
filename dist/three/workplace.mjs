import {
  T,
  group,
  block,
  bar,
  ball,
  post,
  rounded,
  ring,
  bake,
  pi,
  clamp,
  damp,
  glow,
  shadow,
  angleTo,
  buildStep,
} from './mesh.mjs';
import { texture, decal, sign, mix, bell } from './surface.mjs';
import { emblem, poster } from './prints.mjs';
import { hasMarquee } from './landmarks.mjs';
import { Performance } from './acting.mjs';
import {
  plant,
  chair,
  employee,
  lamp,
  computer,
  station,
  serverBank,
  breakArea,
  mug,
  papers,
} from './furniture.mjs';
import { officeBlock } from './city.mjs';
import { citySky } from './glass.mjs';
import { parkedVehicle } from './traffic.mjs';
import { buildBramble, buildBiscuit } from './bramble.mjs';
import { buildByte } from './byte.mjs';
import { buildPip, buildVesper } from './vesper.mjs';
import {
  cabinBack,
  cabinFront,
  liftAt,
  liftDepth,
  lobbyFurniture,
  pods,
  meetingAt,
  seatAt,
} from '../visit.mjs';

const navy = 0x12253d,
  metal = 0x536578,
  copper = 0xd29a54,
  walnut = 0x8d4f2e,
  mint = 0x73ffe4,
  gold = 0xffd57c,
  cream = 0xffecc1;
const sides = [-1, 1];
const tint = (n) => '#' + n.toString(16).padStart(6, '0');
export function glass(g, x, y, z, w, h, angle = 0, opacity = 0.15) {
  const pane = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      color: 0x78cafa,
      transparent: true,
      opacity,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  // A single flat pane has no overlapping front/back surfaces to sort.
  // Avoid compiling another back-face pass whenever a lobby opens.
  pane.material.forceSinglePass = true;
  pane.position.set(x, y, z);
  pane.rotation.y = angle;
  g.add(pane);
  return pane;
}
function frames(g, x, z, width, h, angle = 0, panes = 5) {
  const f = group(g, x, 0, z);
  f.rotation.y = angle;
  glass(f, 0, h / 2, 0, width, h, 0, 0.087);
  for (let i = 0; i <= panes; i++) {
    const a = (i / panes - 0.5) * width;
    block(f, navy, a, h / 2, 0, 0.117, h, 0.133, 'metal');
    block(f, 0xb19269, a, h / 2, 0.072, 0.025, h, 0.019, 'metal');
  }
  for (const y of [0.14, h - 0.9]) block(f, navy, 0, y, 0, width, 0.113, 0.142, 'metal');
  for (const y of [1.08, 1.176]) block(f, 0x95d7df, 0, y, 0.032, width, 0.032, 0.021);
  return bake(f, false);
}
function doors(parent, z, label, accent, entry, city = false) {
  const g = group(parent, 0, 0, -z);
  const panels = [];
  const readers = entry ? group(g) : null;
  for (const s of sides) {
    frames(g, s * 6.08, 0, 8.1, 6.6, 0, 4);
    const pane = group(g, s, 0, 0);
    glass(pane, 0, 1.851, 0.05, 2, 3.71, 0, 0.31);
    for (const a of sides) {
      block(pane, navy, a * 0.972, 1.85, 0.05, 0.057, 3.7, 0.1, 'metal');
      block(pane, accent, a * 0.971, 1.85, 0.113, 0.028, 3.69, 0.009, 'light');
    }
    for (const h of [0.1, 1.08, 1.176, 3.56])
      block(pane, h === 1.08 ? accent : metal, 0, h, 0.065, 2, 0.054, 0.094, 'metal');
    bar(pane, copper, [-s * 0.21, 0.817, 0.174], [-s * 0.21, 2.18, 0.174], 0.038, 0.038, 'metal');
    panels.push(bake(pane, false));
    block(g, navy, s * 2.119, 2.234, 0, 0.231, 4.47, 0.316, 'metal');
    block(g, accent, s * 2.119, 2.234, 0.172, 0.061, 4.47, 0.017, 'light');
    if (entry) {
      // Flush badge readers and recessed guide tracks, clear of the footpath.
      const x = s * 2.45;
      block(g, navy, x, 1.31, 0.238, 0.31, 0.62, 0.144, 'metal');
      block(g, metal, x, 1.305, 0.318, 0.25, 0.424, 0.028);
      for (let i = 0; i < 3; i++)
        block(g, cream, x, 1.27 + i * 0.052, 0.34, 0.122 + i * 0.031, 0.018, 0.017, 'light');
      block(readers, mint, x, 1.544, 0.337, 0.21, 0.054, 0.024, 'light');
      block(g, metal, s * 1.96, 0.014, 0.043, 3.91, 0.024, 0.136, 'metal');
      block(g, navy, s * 1.96, 0.031, 0.045, 3.91, 0.011, 0.042);
      for (let i = 0; i < 10; i++) block(g, walnut, s * (2.45 + i * 0.126), 2.53, 0, 0.08, 5.06, 0.32);
      block(g, 0xffdb96, s * 3.82, 2.455, 0.086, 0.083, 4.81, 0.19, 'light');
      glow(g, s * 3.82, 2.9, 0.281, accent, 2, 0.21);
    }
  }
  block(g, navy, 0, 4.18, 0.016, 5.43, 1.062, 0.325, 'metal');
  const plaque = sign(g, label.toUpperCase(), 0, 4.175, 0.191, 5.18, 0.906, tint(accent));
  if (entry) {
    block(g, navy, 0, 3.63, 0.224, 0.72, 0.112, 0.15, 'metal');
    ball(readers, mint, 0, 3.617, 0.304, 0.131, 0.028, 0.032, 'light');
    bake(readers, false, false);
    block(g, navy, 0, 5.124, 0.788, 11.2, 0.29, 2.271, 'metal');
    block(g, accent, 0, 5.089, 1.946, 11.18, 0.054, 0.063, 'light');
    for (let i = -3; i <= 3; i++) post(g, cream, 1.439 * i, 4.966, 1.58, 0.122, 0.122, 0.05, 16, 'light');
    if (city) {
      block(g, navy, 0, 6.05, 0, 20.26, 1.69, 0.29);
      block(g, metal, 0, 5.32, 0.159, 20.29, 0.253, 0.205, 'metal');
    } else {
      for (let i = -6; i <= 6; i++) {
        block(g, navy, i * 1.66, 11.3, 0, 1.65, 12.28, 0.3, 'window');
        block(g, metal, i * 1.66 - 0.802, 11.3, 0.193, 0.085, 12.28, 0.165, 'metal');
      }
      for (let j = 0; j < 4; j++) block(g, metal, 0, 5.32 + 3.19 * j, 0.159, 21.55, 0.253, 0.205, 'metal');
    }
  }
  bake(g, false);
  return (fraction, cameraZ, storyLabel) => {
    if (!entry) plaque.updateLabel((storyLabel || label).toUpperCase());
    // Cut away the wall only while it sits between the owl and the lens.
    g.visible = cameraZ < z + 0.05;
    if (readers) readers.visible = fraction > 0.018;
    // Accelerate out of the seal and brake into the stop.
    const slide = T.MathUtils.smoothstep(fraction, 0, 1);
    panels.forEach((p, i) => (p.position.x = sides[i] * (1 + slide * 1.96)));
  };
}
function deck(g, min, max, accent, lobby = false) {
  const mid = -(min + max) / 2,
    d = max - min;
  const frame = group(g);
  block(frame, 0x272c42, 0, -0.177, mid, 20.3, 0.291, d);
  const rows = Math.round(d / 1.7);
  for (let j = 0; j < rows; j++) {
    const z = -min - (d * (j + 0.5)) / rows;
    for (let i = -5; i <= 5; i++) {
      const k = ((i + 6) * 3 + j) % 4;
      const color = lobby
        ? [0x596975, 0x65747e, 0x566876, 0x647683][k]
        : [0x294860, 0x25455d, 0x2b4e63, 0x24435a][k];
      block(frame, color, i * 1.826, -0.044, z, 1.81, 0.085, d / rows - 0.013, lobby ? 'stone' : 'carpet');
    }
  }
  for (const s of sides) {
    frames(g, s * 10.04, mid, d, 6.96, (s * pi) / 2, Math.round(d / 2.32));
    block(frame, navy, s * 10.03, 0.27, mid, 0.26, 0.526, d);
    block(frame, copper, s * 10.03, 0.555, mid, 0.29, 0.046, d, 'metal');
    block(frame, accent, s * 9.851, 0.074, mid, 0.055, 0.06, d, 'light');
    block(frame, accent, s * 1.834, 0.003, mid, 0.037, 0.01, d, 'light');
    block(frame, copper, s * 1.92, 0.005, mid, 0.074, 0.01, d, 'metal');
    block(frame, walnut, s * 8.382, -0.001, mid, 3.18, 0.012, d, 'walnut');
    for (let j = 0; j < 9; j++) block(frame, 0x573522, s * (6.79 + j * 0.36), 0.004, mid, 0.012, 0.011, d);
  }
  block(frame, 0x1b2940, 0, 6.94, mid, 20.22, 0.192, d);
  for (let z = min + 1; z < max; z += 2.64) {
    block(frame, 0x38455c, 0, 6.793, -z, 20, 0.117, 0.12, 'metal');
    for (const s of sides) {
      block(frame, 0xfff1cf, s * 5.4, 6.7, -z, 6.68, 0.056, 0.225, 'light');
      block(frame, accent, s * 9.832, 6.61, -z, 0.061, 0.134, 0.24, 'light');
    }
  }
  bake(frame, false);
}
function chandelier(g, z, r) {
  for (const s of sides) {
    bar(g, copper, [s * r, 6.85, z], [s * r, 5.653, z], 0.021, 0.021, 'metal');
  }
  ring(g, copper, 0, 5.631, z, r, 0.109, 'metal', 64).rotateX(pi / 2);
  ring(g, cream, 0, 5.583, z, r, 0.079, 'light', 64).rotateX(pi / 2);
}
function plaza(g, site) {
  const art = group(g);
  for (let j = 0; j < 7; j++)
    for (let i = -6; i <= 6; i++)
      block(art, (i * j) % 2 ? 0x596a7d : 0x61758a, i * 1.58, -0.047, (j + 0.5) * 1.36, 1.561, 0.092, 1.34);
  for (const s of sides) {
    block(art, navy, s * 7.8, 0.295, 2.63, 3.643, 0.602, 2.15, 'metal');
    block(art, copper, s * 7.8, 0.594, 2.63, 3.698, 0.054, 2.196, 'metal');
    for (let j = -2; j <= 2; j++) {
      ball(
        art,
        j % 2 ? 0x32715d : 0x368272,
        s * 7.8 + j * 0.672,
        0.824,
        2.63,
        0.599,
        0.45 + 0.25 * (j % 2),
        0.758,
      );
      for (let n = 0; n < 6; n++)
        ball(
          art,
          n % 2 ? 0xff8b56 : 0xfcde83,
          s * 7.8 + j * 0.675 + Math.cos(n) * 0.329,
          1.033 + Math.sin(j + n) * 0.187,
          3.07 + 0.21 * Math.sin(n * 4),
          0.089,
          0.085,
          0.081,
        );
    }
    for (let j = 0; j < 4; j++) {
      const x = 4.09 + j * 1.57;
      post(art, navy, s * x, 0.54, 8.8, 0.124, 0.099, 1.08, 18, 'metal');
      post(art, site.colour, s * x, 1.008, 8.8, 0.11, 0.116, 0.088, 18, 'light');
    }
    block(art, site.colour, s * 2.47, 0.005, 4.73, 0.045, 0.01, 9.47, 'light');
  }
  block(art, navy, 0, 0.004, 0.89, 4.69, 0.014, 1.82);
  block(art, site.colour, 0, 0.014, 1.722, 4.6, 0.016, 0.034, 'light');
  const directory = group(g, -6.07, 0, 5.667);
  directory.rotation.y = 0.44;
  rounded(directory, navy, 0, 1.571, 0, 2.62, 3.151, 0.289, 0.131, 'metal');
  sign(directory, site.building.toUpperCase(), 0, 2.641, 0.165, 2.401, 0.51, tint(site.colour));
  for (const [i, label] of [
    'G   RECEPTION',
    site.floor + '   ' + site.suite.toUpperCase(),
    'NIGHT LINE',
  ].entries())
    sign(directory, label, 0, 1.992 - i * 0.557, 0.165, 2.06, 0.362, i === 1 ? '#ffdd9a' : '#bdece9');
  bake(directory, false);
  const v = parkedVehicle(site.building === 'Night Depot' ? 'bus' : 'taxi');
  v.position.set(8.03, 0.023, 6.73);
  v.rotation.y = -pi / 2;
  g.add(v);
  bake(art, false);
}
// The guided week prepares one room up front. The open city can prepare
// the same scene in small pieces as its entrance approaches.
function finish(build) {
  return buildStep(build, true);
}
function reception(g, site) {
  return finish(buildLobby(g, site, false));
}
export function* buildLobby(g, site, city = true) {
  deck(g, 0, cabinFront, site.colour, true);
  yield;
  if (!city) plaza(g, site);
  const title = city && hasMarquee(site) ? site.suite + '   /   L' + site.floor : site.building;
  const entry = doors(g, 0, title, site.colour, true, city);
  yield;
  const a = group(g);
  const cx = lobbyFurniture[0].x;
  shadow(g, 7.54, 2.71, true).position.set(cx, 0.028, -5.42);
  shadow(g, 5.62, 2.57, true).position.set(5.68, 0.029, -6.81);
  shadow(g, 2.65, 1.92).position.set(5.7, 0.029, -5.04);
  rounded(a, 0x1a394c, cx, 0.572, -5.38, 5.57, 1.149, 1.34, 0.147, 'metal');
  for (let i = 0; i < 35; i++) block(a, walnut, cx - 2.58 + i * 0.152, 0.613, -4.704, 0.095, 1, 0.077);
  block(a, copper, cx, 0.143, -4.64, 5.31, 0.057, 0.048, 'metal');
  rounded(a, 0xecd6ae, cx, 1.19, -5.38, 5.694, 0.133, 1.47, 0.057);
  sign(a, 'RECEPTION', cx, 0.69, -4.6, 2.48, 0.452, '#fff2cc');
  sign(
    a,
    'LIFT   ↑',
    city ? -3.69 : -3.395,
    2.89,
    city ? -cabinFront + 0.246 : -7.41,
    1.616,
    0.39,
    tint(site.colour),
  );
  computer(a, cx - 1.46, 1.27, -5.38, pi + 0.29);
  lamp(a, cx + 1.873, -5.13, 1.27);
  yield;
  const receptionDesk = group(g, 0, 0.32, 0);
  const receptionist = employee(receptionDesk, cx + 0.26, -6.35, 3, 0.21);
  rounded(a, 0x21445d, 5.68, 0.42, -6.75, 4.24, 0.656, 1.464, 0.17);
  rounded(a, 0x20576b, 5.68, 0.938, -7.26, 4.24, 1.417, 0.396, 0.14);
  for (let j = -1; j <= 1; j++)
    rounded(a, 0x328688, 5.68 + 1.32 * j, 0.763, -6.637, 1.31, 0.211, 1.054, 0.09);
  post(a, navy, 5.7, 0.281, -5.04, 0.168, 0.114, 0.562, 16, 'metal');
  post(a, copper, 5.7, 0.575, -5.04, 0.818, 0.824, 0.08, 32, 'metal');
  mug(a, 5.942, 0.627, -4.823);
  papers(a, 5.431, 0.627, -4.94);
  yield;
  const nearEntrance = group(g);
  for (const p of lobbyFurniture.slice(2)) {
    const parent = p.z === 1.65 ? nearEntrance : g;
    plant(parent, p.x, -p.z, 1.14);
    shadow(parent, 1.82, 1.63).position.set(p.x, 0.027, -p.z);
    yield;
  }
  for (const s of sides) {
    block(a, 0x19344c, s * 6.12, 3.438, -cabinFront, 7.824, 6.89, 0.23);
    for (let i = 0; i < 29; i++)
      block(a, walnut, s * (2.43 + i * 0.266), 3.438, -cabinFront + 0.158, 0.181, 6.863, 0.133);
    block(a, site.colour, s * 2.29, 2.29, -cabinFront + 0.211, 0.051, 4.58, 0.02, 'light');
  }
  if (city) {
    emblem(a, site, -3.69, 3.98, -cabinFront + 0.26, 1.48);
    poster(a, (site.id + 2) % 4, -6.17, 2.79, -cabinFront + 0.3, 2.07);
    poster(a, (site.id + 3) % 4, 7.5, 2.79, -cabinFront + 0.3, 2.07);
  }
  sign(
    a,
    site.floor + '   ' + site.suite.toUpperCase(),
    city ? 4.43 : 5.9,
    3.102,
    -cabinFront + 0.234,
    city ? 3.24 : 4.224,
    0.743,
  );
  chandelier(a, -5.53, 2.65);
  bake(a, false);
  return (r, t, z) => {
    entry(r.door, z);
    nearEntrance.visible = z < 3.4 || z > 8.8;
    receptionDesk.visible = !r.staff?.[17]?.fired && !r.staff?.[17]?.commuting;
    const talking = r.chat && r.chat === r.staff?.[17];
    receptionist(t, !r.reduced && r.p.z > 3 && r.p.z < 6, {
      impact: r.staff?.[17]?.impact,
      braced: true,
      ...(talking ? r.chatPose : null),
      gesture: talking ? 1 : 0,
      reduced: r.reduced,
      gaze: clamp(Math.atan2(r.p.x - cx, 6.35 - r.p.z) - 0.21, -0.78, 0.78),
    });
  };
}
// A shared, preprinted strip. Floor changes shift four UVs and never
// repaint text or allocate/upload another texture while the lift moves.
let floors;
function floorDisplay(frame) {
  floors ??= texture(512, 384, (c) => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold 49px monospace';
    for (let i = 0; i < 48; i++) {
      const x = (i % 8) * 64,
        y = Math.floor(i / 8) * 64;
      c.fillStyle = '#0b1b2a';
      c.fillRect(x, y, 64, 64);
      c.fillStyle = '#75ffe2';
      c.fillText(i ? String(i) : 'G', x + 32, y + 35, 54);
    }
  });
  const label = decal(frame, floors, 1.32, 3.876, 0.174, 0.611, 0.61);
  label.material.transparent = false;
  label.material.alphaTest = 0;
  label.material.depthWrite = true;
  let previous = -1;
  const uv = label.geometry.attributes.uv;
  return (floor) => {
    if (previous === floor) return;
    previous = floor;
    const x = (floor % 8) / 8,
      y = 1 - Math.floor(floor / 8) / 6;
    for (let j = 0; j < 4; j++)
      uv.setXY(j, x + (0.019 + 0.962 * (j % 2)) / 8, y - (0.019 + 0.962 * (j >> 1)) / 6);
    uv.needsUpdate = true;
  };
}

export function elevator(parent, site) {
  const cabin = group(parent, 0, 0, -liftAt);
  const faces = [];
  block(cabin, navy, 0, -0.119, 0, 4.61, 0.231, liftDepth, 'metal');
  block(cabin, 0x684638, 0, 0.001, 0, 4.08, 0.008, liftDepth - 0.058);
  block(cabin, navy, 0, 4.351, 0, 4.66, 0.294, liftDepth);
  for (const s of sides) {
    block(cabin, cream, s * 1.689, 4.172, 0, 0.122, 0.094, liftDepth, 'light');
    block(cabin, site.colour, s * 1.918, 0.026, 0, 0.026, 0.023, liftDepth, 'light');
    frames(cabin, s * 2.133, 0, liftDepth, 4.234, (s * pi) / 2, 2);
    block(cabin, copper, s * 2.005, 1.116, 0, 0.068, 0.063, liftDepth, 'metal');
    const frame = group(cabin, 0, 0, (s * liftDepth) / 2);
    for (const side of sides) {
      block(frame, metal, side * 1.977, 2.141, 0, 0.493, 4.27, 0.3, 'metal');
      block(frame, gold, side * 1.756, 2.078, 0.154, 0.043, 4.1, 0.029, 'light');
      block(frame, navy, side * 1.987, 1.39, 0.166, 0.223, 0.544, 0.046, 'metal');
      for (let j = 0; j < 2; j++)
        ball(frame, j === 0 ? mint : gold, side * 1.987, 1.3 + j * 0.18, 0.212, 0.058, 0.058, 0.023, 'light');
    }
    block(frame, metal, 0, 3.878, 0, 4.424, 0.807, 0.302, 'metal');
    sign(
      frame,
      s > 0 ? 'LIFT   ↑   ' + site.floor : site.suite.toUpperCase(),
      -0.349,
      3.876,
      0.171,
      2.58,
      0.646,
    );
    const display = floorDisplay(frame);
    // Reflected strips roll across the brushed panels as they retract.
    const gleam = group(frame);
    for (const side of sides) {
      block(gleam, 0xb5d0da, side * 0.865, 1.733, 0.068, 0.054, 3.423, 0.017, 'metal');
      block(gleam, 0x89a1b7, side * 0.942, 1.733, 0.068, 0.023, 3.423, 0.017, 'metal');
    }
    bake(gleam, false, false);
    const parts = sides.map((a) => {
      const side = group(frame, a * 0.856, 0, 0);
      block(side, 0x4a667b, 0, 1.736, 0, 1.702, 3.47, 0.093, 'metal');
      for (let k = 0; k < 6; k++)
        block(side, 0x9ea9ad, a * (0.523 + k * 0.052), 1.733, 0.063, 0.017, 3.438, 0.023, 'metal');
      block(side, mint, -a * 0.789, 1.737, 0.059, 0.026, 3.36, 0.027, 'light');
      return bake(side, false);
    });
    bake(frame, false);
    faces.push((d, cam, floor) => {
      frame.visible = cam <= (s === 1 ? cabinFront : cabinBack) + 0.04;
      if (!frame.visible) return;
      display(floor);
      gleam.visible = d < 0.72;
      gleam.scale.x = 1 + d * 1.61;
      parts.forEach((o, i) => (o.position.x = sides[i] * (0.856 + d * 1.693)));
    });
  }
  bake(cabin, false);
  return (r, z) => {
    cabin.visible = r.p.z < cabinBack + 0.04;
    const floor = Math.round(site.floor * r.height);
    faces[0](r.exitDoor, z, floor);
    faces[1](r.carDoor, z, floor);
  };
}

// The projection screen uses the current day's evidence.
function presentation(g, week, x, y, z, scale = 1) {
  const day = week.day;
  const draw = (c, w, h, topic) => {
    if (topic) {
      const [title, heading, value, metric, votes, progress] = topic;
      const danger = value === '51%' || value === '2×';
      const ink = danger ? '#ff987b' : '#7bf5db';
      c.fillStyle = '#0b1e35';
      c.fillRect(0, 0, w, h);
      c.fillStyle = ink;
      c.fillRect(0, 0, 15, h);
      c.font = 'bold 33px Arial';
      c.fillText(title.toUpperCase(), 60, 78);
      c.font = 'bold 66px Arial';
      c.fillStyle = '#ffe6b2';
      c.fillText(heading, 56, 164, 910);
      c.font = 'bold 106px Arial';
      c.fillStyle = '#fff';
      c.fillText(value, 55, 348, 370);
      c.font = 'bold 38px Arial';
      c.fillText(metric, 60, 416, 379);
      if (votes || progress) {
        const labels = progress ? progress.map((row) => row[0]) : ['Operations', 'Engineering', 'Team'];
        for (const [i, label] of labels.entries()) {
          const y = 247 + i * 76;
          c.fillStyle = '#18344b';
          c.fillRect(473, y - 45, 490, 65);
          c.font = 'bold 33px Arial';
          c.fillStyle = '#e0effa';
          c.fillText(label, 498, y);
          c.fillStyle = progress ? ink : !votes.length ? '#ffdb8e' : votes[i] ? '#7bf5db' : '#ff987b';
          c.fillText(
            progress ? progress[i][1] : !votes.length ? 'Open' : votes[i] ? 'Miwl' : 'Vesper',
            782,
            y,
            160,
          );
        }
        return;
      }
      for (let i = 0; i < 13; i++) {
        const n = (i < 6 ? !danger : danger) ? 146 + (i % 4) * 15 : 12 + (i % 3) * 8;
        c.fillStyle = ink;
        c.fillRect(475 + i * 39, 413 - n, 28, n);
      }
      return;
    }
    const colour = '#74edd9';
    c.fillStyle = '#092237';
    c.fillRect(0, 0, w, h);
    c.fillStyle = colour;
    c.fillRect(0, 0, 15, h);
    c.font = 'bold 32px Arial';
    c.fillText('NIGHT LINE    /    ' + (day >= 4 ? 'BOARD REVIEW' : week.name.toUpperCase()), 61, 76);
    c.fillStyle = '#ffdf9c';
    c.font = 'bold 70px Arial';
    c.fillText(
      ['Route review', 'Incident log', 'Cutoff test', 'Night shift', 'The hearing', 'Appeal'][day],
      58,
      165,
    );
    const total = day >= 4 ? '12 / 12' : day === 0 ? '0' : day === 1 ? '10:30' : day === 2 ? '12' : '11:45';
    c.fillStyle = '#ffffff';
    c.font = 'bold 108px Arial';
    c.fillText(total, 56, 342);
    c.font = 'bold 37px Arial';
    c.fillText(
      ['Bookings', 'App closed', 'Test riders', 'Last booking', 'Riders signed', 'Riders signed'][day],
      61,
      415,
    );
    for (let i = 0; i < 12; i++) {
      const n = [90, 126, 62, 138, 91, 121, 156, 78, 93, 190, 160, 230][i];
      c.fillStyle = i === 11 ? '#ffdb89' : colour;
      c.fillRect(482 + i * 39, 412 - n, 28, n);
    }
    c.fillStyle = '#88bed9';
    c.fillRect(480, 421, 461, 3);
  };
  const slide = texture(1024, 512, draw);
  slide.userData.shared = false;
  block(g, navy, x, y, z, 5.64 * scale, 2.88 * scale, 0.135, 'metal');
  decal(g, slide, x, y, z + 0.08, 5.465 * scale, 2.735 * scale);
  let current;
  return (topic) => {
    if (current === topic) return;
    current = topic;
    draw(slide.image.getContext('2d'), 1024, 512, topic);
    slide.needsUpdate = true;
  };
}
function* boardroom(g, week, site, staff, r) {
  const parts = group(g);
  const z = -37.543;
  frames(g, 0, -42.9, 20, 7, 0, 8);
  for (const s of sides) {
    plant(g, s === -1 ? -9.33 : 7.7, -31.35, s === -1 ? 0.81 : 1.35);
    plant(g, s * 4.5, -41.45, 1.24);
    for (let i = 0; i < 14; i++)
      block(parts, walnut, s * (6.72 + i * 0.222), 3.472, -42.73, 0.141, 6.9, 0.287);
  }
  chandelier(parts, z, 2.62);
  yield;
  const oldBoard = group(g);
  const screen = presentation(oldBoard, week, 0, 3.74, -42.38);
  bake(oldBoard, false);
  staff.push(() => {
    oldBoard.visible = !r.projecting;
    if (oldBoard.visible) screen(r.briefing);
  });
  rounded(parts, 0x512e2b, 0, 0.881, z, 5.504, 0.208, 2.816, 0.191);
  rounded(parts, copper, 0, 0.941, z, 5.506, 0.033, 2.82, 0.025, 'metal');
  rounded(parts, 0xb57441, 0, 1.002, z, 5.492, 0.089, 2.801, 0.08);
  rounded(parts, 0x185361, 0, 1.046, z, 3.311, 0.019, 1.207, 0.009);
  for (const s of sides) {
    yield;
    block(parts, navy, s * 1.817, 0.443, z, 0.266, 0.883, 1.808, 'metal');
    papers(parts, s * 1.442, 1.048, z + s * 0.67);
    mug(parts, s * 0.912, 1.051, z + s * 0.774);
    const laptop = group(parts, s * 2.115, 1.058, z);
    laptop.rotation.y = (pi * s) / 2;
    block(laptop, 0x3e5264, 0, 0.019, 0, 0.82, 0.037, 0.468, 'metal');
    block(laptop, 0x466d85, 0, 0.291, -0.182, 0.82, 0.541, 0.042, 'metal').rotation.x = -0.27;
    ball(laptop, cream, 0, 0.287, -0.216, 0.069, 0.063, 0.017, 'light');
    bake(laptop, false);
    chair(g, s * 3.03, z, (-s * pi) / 2);
    if (week.day !== 3) {
      const place = group(g);
      const pose = employee(place, s * 3.006, z, 2 + s, (-s * pi) / 2, true);
      let attention = 0;
      staff.push((t, dt) => {
        const voice = r.testifying;
        const scene = r.cast;
        const speaker = scene?.witness;
        const toward = speaker
          ? Math.atan2(-z - speaker.z, Math.max(0.4, 3 - s * speaker.x))
          : scene?.present > 0.12 || r.verdict
            ? 0.6
            : -0.56;
        const interrupt = scene?.offender;
        const side = interrupt === 'byte' ? -1 : 1;
        const same = interrupt && s === side;
        const target =
          (r.seated || r.presenting) && !r.reduced
            ? s *
              (interrupt ? (same ? -0.69 : -0.25) + 0.57 * scene.laugh : clamp(toward, -0.96, 0.96) * 0.56)
            : 0;
        attention = damp(attention, target, s === 1 ? 4 : 7, dt);
        place.visible =
          !r.staff?.[s === 1 ? 27 : 26]?.fired &&
          !r.staff?.[s === 1 ? 27 : 26]?.commuting &&
          (r.seated && r.debate ? s === 1 : voice?.style !== 2 + s);
        pose(
          t,
          false,
          r.chat?.panel && r.chat.side === s
            ? { ...r.chatPose, turn: s * 0.39, gesture: 1, reduced: r.reduced }
            : {
                turn: attention,
                listening: !!scene,
                line: scene?.line,
                mood: scene?.mood,
                shock: (scene?.shock || 0) * (s === 1 ? 0.74 : 0.46),
                laugh: scene?.laugh * (same ? 0.74 : s === 1 ? 0.86 : 0.32) || 0,
                suppress: same ? scene.laugh : 0,
                gaze: interrupt ? -s * (0.41 * (scene.interruption?.smug || 0) - scene.laugh * 0.89) : 0,
                reduced: r.reduced,
              },
        );
      });
    }
  }
  chair(g, 0, -seatAt, pi, 0x995434);
  shadow(g, 8.1, 4.54, true).position.set(0, 0.035, z);
  bake(parts, false);
}
export function actor(parent, id, x, z, yaw = 0) {
  return finish(buildActor(parent, id, x, z, yaw));
}
export function* buildActor(parent, id, x, z, yaw = 0) {
  const npc = group(parent, x, 0, z);
  const scale = { bramble: 0.672, vesper: 0.62, byte: 0.733, pip: 1.35, biscuit: 0.757 }[id];
  npc.scale.setScalar(scale);
  npc.rotation.y = yaw;
  const act = yield* {
    bramble: buildBramble,
    vesper: buildVesper,
    byte: buildByte,
    pip: buildPip,
    biscuit: buildBiscuit,
  }[id](npc);
  const shade = shadow(parent, id === 'bramble' ? 3.8 : 2.13, 2.06);
  shade.position.set(x, 0.036, z);
  return (t, dt, phase = 'idle', delta = 0, facing = yaw, reaction) => {
    npc.position.x = shade.position.x = x + delta;
    npc.rotation.y += angleTo(npc.rotation.y, facing) * (1 - Math.exp(-dt * 12));
    act(
      { phase, pass: { dir: 1 }, clock: t % 4.2, warning: 1.4, ...reaction },
      t,
      dt,
      reaction?.look ?? -0.113,
    );
  };
}
function* obstacle(g, r) {
  const day = r.week.day;
  if (day === 3 || (r.cleared && r.site.id === undefined)) return () => {};
  const rig = group(g, 0, 0, -28.4);
  if (day === 0) {
    const dog = yield* buildActor(rig, 'biscuit', 0, 0);
    let last = 0;
    return (t, dt) => {
      rig.visible = !r.cleared;
      const jump = !r.reduced && r.grace > 1.32 ? Math.sin((pi * (1.8 - r.grace)) / 0.48) : 0;
      rig.position.y = 0.22 * jump;
      const facing = r.dogX > last ? pi / 2 : -pi / 2;
      const close = r.reduced ? 0 : bell(r.p.z - 26.45, 1.23);
      const look = angleTo(facing, Math.atan2(r.p.x - r.dogX, 28.4 - r.p.z));
      dog(t, dt, 'run', r.dogX, facing, {
        pass: { dir: 1, slam: jump > 0.35 },
        perk: close,
        look: clamp(look, -0.81, 0.81) * close,
      });
      last = r.dogX;
    };
  }
  if (day === 2) {
    const puppet = yield* buildActor(rig, 'pip', 0, 0);
    const lines = group(rig);
    for (const s of sides)
      bar(lines, gold, [s * 0.412, 0.715, 0], [s * 1.397, 6.827, 0], 0.009, 0.009, 'light');
    bake(lines, false);
    return (t, dt) => {
      rig.visible = r.speaker !== 'pip';
      lines.visible = !r.cleared;
      rig.position.x = damp(rig.position.x, r.cleared ? 1.423 : 0, 8, dt);
      const tug = r.reduced || r.cleared ? 0 : bell(r.p.z - 25.3, 1.1);
      puppet(t, dt, r.cleared ? 'idle' : 'order', 0, 0, {
        tug,
        look: clamp(Math.atan2(r.p.x - rig.position.x, 28.4 - r.p.z), -0.68, 0.68),
      });
    };
  }
  const security = day === 4;
  const colour = security ? 0xff845b : 0xff7bae;
  for (const s of sides) {
    const x = s * 1.982;
    block(rig, navy, x, 0.917, 0, 0.291, 1.834, 0.39, 'metal');
    block(rig, colour, x, 1.537, 0.196, 0.185, 0.352, 0.031, 'light');
    glow(rig, x, 1.56, 0.22, colour, 2, 0.438);
    if (security) block(rig, colour, s * 4.921, 0.822, 0, 9.78, 0.065, 0.05, 'light');
  }
  block(rig, colour, 0, 0.493, 0, 4, 0.092, 0.057, 'light');
  block(rig, colour, 0, 1.657, 0, 4, 0.088, 0.057, 'light');
  sign(rig, security ? 'BADGE CHECK' : 'TEAM CHAT', 0, 1.105, 0.066, 3.731, 0.767, tint(colour), '#331736');
  bake(rig, false);
  const progress = group(rig, -1.92, 0, 0);
  block(progress, mint, 1.92, 1.661, 0.057, 3.84, 0.118, 0.068, 'light');
  bake(progress, false);
  return (t, dt) => {
    progress.scale.x = clamp(r.stop / 0.84, 0.001, 1);
    rig.position.y = damp(rig.position.y, r.cleared ? -2 : 0, 10, dt);
  };
}
function suite(g, r) {
  return finish(buildSuite(g, r));
}
export function* buildSuite(g, r) {
  const { week, site } = r,
    staff = [];
  const hall = group(g),
    meeting = group(g);
  deck(g, cabinBack, 43, site.colour);
  yield;
  const doorsAt = doors(g, meetingAt, site.meeting, site.colour, false);
  for (const [i, p] of pods.entries()) {
    yield;
    if (week.day === 1 && i % 2 === 1) staff.push(serverBank(hall, p));
    else if (week.day === 3 && i % 2 === 1) staff.push(breakArea(hall, p, i, r));
    else staff.push(station(hall, p, i, week.day >= 4, r));
    if (week.day === 2 && i % 2 === 1) {
      const board = group(hall, p.x, 0, -p.z + 1.769);
      rounded(board, 0x10384b, 0, 2.094, 0, 3.788, 1.376, 0.102, 0.054, 'metal');
      block(board, 0x94c4cf, 0, 2.093, 0.062, 3.737, 1.282, 0.032);
      for (let j = 0; j < 3; j++) {
        const x = (j - 1) * 1.237;
        sign(board, ['TO DO', 'TEST', 'DONE'][j], x, 2.54, 0.103, 1.173, 0.266);
        for (let k = 0; k < 4 - j; k++)
          block(
            board,
            [0xfdb852, 0xe7767d, 0x64e7bb][j],
            x - 0.271 + 0.514 * (k % 2),
            2.182 - Math.floor(k / 2) * 0.411,
            0.106,
            0.402,
            0.331,
            0.022,
          ).rotation.z = -0.13 + 0.11 * k;
      }
      bake(board, false);
    }
  }
  yield;
  const helper = group(hall);
  const friend = employee(helper, r.friend.x, -r.friend.z, week.day, -r.side * 0.92);
  const label = sign(
    hall,
    site.friend.toUpperCase() + '  ·  TIP',
    r.friend.x,
    2.18,
    -r.friend.z,
    2.163,
    0.453,
    '#90fff0',
    '#073a43',
  );
  const plaque = group(g);
  yield;
  // The top of Planning's budget bar has found a second job as a doorstop.
  if (site.building === 'Aster Works') {
    block(plaque, 0xf48a52, 2.49, 0.169, -meetingAt + 0.463, 0.447, 0.329, 0.91, 'metal').rotation.y = -0.25;
  }
  for (const s of sides) {
    for (let j = 0; j < 11; j++)
      block(plaque, walnut, s * (3.172 + j * 0.241), 2.94, -meetingAt, 0.159, 5.87, 0.26);
    block(plaque, site.colour, s * 5.83, 2.71, -meetingAt + 0.1, 0.054, 5.417, 0.039, 'light');
    sign(
      plaque,
      s === 1 ? 'L' + site.floor : site.suite.toUpperCase(),
      s * 4.386,
      2.85,
      -meetingAt + 0.185,
      2.671,
      0.599,
    );
    plant(g, s * 8.79, -17.31, 1.201);
  }
  for (let k = 0; k < 3; k++) chandelier(plaque, -18.622 - k * 5.747, 1.493);
  bake(plaque, false);
  yield;
  // Switchable privacy glass clears as Miwl walks up the aisle. The
  // occupants and their shadows can sleep until the room is visible.
  const privacy = r.backLimit ? glass(g, 0, 1.88, -meetingAt - 0.04, 20, 3.76, 0, 1) : null;
  if (privacy) {
    privacy.material.color.setHex(0x497080);
    privacy.renderOrder = -1;
  }
  const panel = [];
  yield* boardroom(meeting, week, site, panel, r);
  const hosts = group(meeting);
  yield;
  const speakers = new Map();
  function* prepareSpeaker() {
    const name = r.speaker || week.scene.actor;
    if (!speakers.has(name)) {
      const rig = group(hosts);
      let animate;
      if (name.startsWith('client-') || name === 'driver') {
        const style = name === 'driver' ? 3 : Number(name.slice(7));
        const client = employee(rig, 0, -39.707, style, 0, true, 'witness');
        animate = (t, dt, mode, step, turn) => {
          client(t, false, {
            ...r.cast,
            listening: r.cast?.testimony,
            turn: turn * 0.48,
            gesture: r.cast?.speaking ? 0.8 : 0,
            reduced: r.reduced,
          });
        };
      } else {
        animate = yield* buildActor(rig, name, 0, -39.707);
      }
      speakers.set(name, { rig, animate });
    }
    for (const [id, cast] of speakers) cast.rig.visible = id === name;
    return speakers.get(name).animate;
  }
  let speaking = r.speaker || week.scene.actor;
  let animateSpeaker = yield* prepareSpeaker();
  yield;
  const guard = yield* obstacle(g, r);
  const host = new Performance(3);
  let wobble = 0,
    speed = 0;
  return (t, dt, z) => {
    doorsAt(r.meetingDoor, r.cutaway ? Infinity : z, r.briefing?.[1]);
    plaque.visible = !r.cutaway && z < meetingAt + 0.05;
    hall.visible = !r.backLimit || z < 33 || !!r.chat || (!!r.cutaway && !r.projecting);
    if (hall.visible) staff.forEach((f, i) => f(t + i * 0.7, dt));
    if (privacy) {
      privacy.material.opacity = 1 - T.MathUtils.smoothstep(z, 22, 27.8);
      privacy.visible = privacy.material.opacity > 0 && !r.cutaway;
      meeting.visible = !privacy.visible || privacy.material.opacity < 1;
    }
    if (meeting.visible) panel.forEach((f, i) => f(t + (i + staff.length) * 0.7, dt));
    helper.visible = !r.friend.commuting;
    if (helper.visible)
      friend(t, r.nearFriend && !r.reduced, {
        impact: r.friend.impact,
        ...(r.chat === r.friend ? r.chatPose : null),
        gesture: r.chat === r.friend ? 1 : 0,
        gaze: r.nearFriend
          ? clamp(Math.atan2(r.p.x - r.friend.x, r.friend.z - r.p.z) + r.side * 0.92, -1, 1)
          : 0,
        reduced: r.reduced,
      });
    const contact = r.tipContact;
    label.visible = !!contact && !contact.impact && !week.helped;
    if (label.visible) label.position.set(contact.x, contact.desk ? 2.45 : 2.18, -contact.z);
    guard(t, dt);
    hosts.visible = !r.atLunch;
    if (!meeting.visible || !hosts.visible) return;
    const scene = r.cast;
    const name = r.speaker || week.scene.actor;
    const offended = scene?.offender === name;
    const focus = scene?.witness || r.p;
    const angle = clamp(Math.atan2(focus.x, 39.707 - focus.z), -1.48, 1.48);
    const acting = host.update(t, {
      ...scene,
      listening: scene?.testimony,
      gaze: scene?.offender && !offended ? (scene.offender === 'byte' ? -1 : 1) * 0.88 : angle,
      interruption: offended ? scene.interruption : null,
      laugh: offended ? 0 : scene?.laugh,
      reduced: r.reduced,
      mood: scene ? -scene.mood : 0,
      whisper: (r.speaker || week.scene.actor) === 'byte',
    });
    // A loose crown or a cup of tea trails the initial recoil.
    if (!scene) wobble = speed = 0;
    else
      for (let left = dt; left > 0; left -= 1 / 120) {
        const h = Math.min(left, 1 / 120);
        speed += ((0.32 * acting.shock - wobble) * 284 - speed * 9) * h;
        wobble += speed * h;
      }
    if (speaking !== name) {
      speaking = name;
      animateSpeaker = finish(prepareSpeaker());
    }
    animateSpeaker(
      t,
      dt,
      (scene ? acting.gesture > 0.31 : r.upstairsGate) ? 'order' : 'idle',
      0,
      angle * 0.43,
      {
        acting,
        look: angle * 0.48,
        wobble,
        crownLift: Math.max(0, wobble),
        tug: acting.shock * 0.69,
      },
    );
  };
}

// The camera follows Miwl's floor. The cab stays in the same coordinates
// while the lobby, windows and destination floor move relative to it.
export function workplace(root, r, view) {
  const { site, p } = r;
  const { lens, owl, shade, key, warm, floorLight, scene } = view;
  citySky(root, scene, site.sky, false);
  const outside = group(root),
    ground = group(root),
    upper = group(root);
  const cars = officeBlock(outside, site.sky, site.floor);
  const lobby = reception(ground, site);
  const lift = elevator(root, site);
  const desks = suite(upper, r);
  const floorHeight = site.floor * 3.51;
  const returnSign = decal(
    upper,
    texture(512, 128, (c) => {
      c.fillStyle = '#23374c';
      c.fillRect(0, 0, 512, 128);
      c.fillStyle = '#ffe2a9';
      c.textAlign = 'center';
      c.font = 'bold 66px Arial';
      c.fillText('↓   LIFT   ↓', 256, 89);
    }),
    0,
    0.021,
    -16.579,
    2.52,
    0.698,
  );
  returnSign.material.map.userData.shared = false;
  returnSign.rotation.x = -pi / 2;
  const marker = group(root);
  ring(marker, gold, 0, 0.045, 0, 1.022, 0.036, 'light', 56).rotateX(pi / 2);
  for (const s of sides)
    block(marker, gold, s * 0.178, 0.036, 0, 0.449, 0.033, 0.121, 'light').rotation.y = -s * 0.483;
  bake(marker, false);
  const arrows = group(root);
  for (let j = 0; j < 5; j++)
    for (const s of sides)
      block(arrows, cream, s * 0.091, 0.043, -0.957 * j, 0.247, 0.017, 0.064, 'light').rotation.y =
        -s * 0.454;
  bake(arrows, false);
  let x = p.x,
    z = p.z,
    seatTime = r.seated ? 1 : 0,
    fromX = x,
    fromZ = z;
  view.rim.color.set([0x96cfee, 0x9bb8ff, 0xffe3b7][site.sky]);
  lens.far = 155;
  const aim = new T.Vector3();
  return (t, dt, w, h, box) => {
    const seated = r.seated,
      ride = r.ride,
      up = r.upper;
    const tight = clamp((1.22 - w / h) * 1.36, 0, 1);
    const height = r.height;
    ground.position.y = outside.position.y = -height * floorHeight;
    upper.position.y = (1 - height) * floorHeight;
    ground.visible = height < 0.24;
    upper.visible = height > 0.78;
    if (ground.visible) lobby(r, t, p.z);
    if (upper.visible) desks(t, dt, p.z);
    lift(r, p.z);
    if (height < 0.8) cars(r.reduced ? 0 : t);
    x = damp(x, p.x, 13, dt);
    z = damp(z, p.z, 16, dt);
    const target = r.target;
    const dx = target.x - p.x,
      dz = target.z - p.z,
      d = Math.hypot(dx, dz);
    arrows.position.set(p.x, 0.006, -p.z);
    arrows.rotation.y = -Math.atan2(dx, dz);
    arrows.scale.z = Math.min(1, d / 5.7);
    arrows.visible = !seated && !ride && d > 1.6 && !r.upstairsGate;
    marker.visible = !ride && !seated;
    // Keep the focus at the lift or chair once past the corresponding doorway.
    marker.position.set(0, 0, up ? -seatAt + 0.86 : -cabinFront + 1.339);
    if (!r.reduced) marker.scale.setScalar(0.962 + Math.sin(t * 3.33) * 0.051);
    const velocity = { grounded: p.y === 0, vx: p.vz * 32, vs: p.vx * 32, vy: -p.vy * 32 };
    const facing = r.nearFriend ? Math.atan2(r.friend.x - p.x, p.z - r.friend.z) : pi;
    owl.animate(velocity, t, dt, seated || !r.started, true, facing);
    // Hop onto the chair in the same room as the player approaches.
    // Saved meetings and reduced motion go directly to the seated pose.
    if (!seated) {
      fromX = p.x;
      fromZ = p.z;
    }
    seatTime = seated ? (r.reduced ? 1 : Math.min(1, seatTime + dt / 0.39)) : 0;
    const blend = seatTime * seatTime * (3 - 2 * seatTime);
    owl.root.position.set(
      mix(fromX, p.x, blend),
      p.y + blend * 0.569 + Math.sin(pi * seatTime) * 0.417,
      -mix(fromZ, p.z, blend),
    );
    if (seated) owl.root.rotation.y = pi + blend * (-0.46 + 0.056 * Math.sin(t * 1.534));
    shade.position.set(p.x, 0.029, -p.z);
    shade.material.opacity = seated ? 0.19 : 0.79 - p.y * 0.228;
    key.target.position.set(0, 0, -p.z - 1.84);
    key.position.set(5.61, 9.03, -p.z + 4.18);
    warm.position.set(p.x - 2.04, 3.14, -p.z + 1.24);
    warm.intensity = 9;
    floorLight.position.set(0, 2.59, up ? -39 : -10.33);
    floorLight.color.set(site.colour);
    floorLight.intensity = 11;
    if (seated) {
      const ratio = Math.min(box.width / 6.66, box.height / 4.57);
      const finalDistance = Math.hypot(6.22, 3.77 - 1.328, 37.28 - 33.06);
      lens.position.set(
        mix(fromX * 0.85, 6.22, blend),
        mix(3.65 + 0.946 * tight, 3.77, blend),
        mix(-fromZ + 4.854 + tight * 1.105, -33.06, blend),
      );
      aim.set(fromX * 0.76 * (1 - blend), mix(1.46, 1.328, blend), mix(-fromZ - 2.41, -37.28, blend));
      lens.fov = mix(52 + 13 * tight, (2 * Math.atan(h / (2 * ratio * finalDistance)) * 180) / pi, blend);
      lens.lookAt(aim);
      lens.setViewOffset(
        w,
        h,
        (w / 2 - box.left - box.width / 2) * blend,
        (h / 2 - box.top - box.height / 2) * blend,
        w,
        h,
      );
    } else {
      lens.clearViewOffset();
      const liftView =
        ride && !r.reduced ? Math.min(easeIn(ride.clock - 0.71), easeIn(3.34 - ride.clock)) : 0;
      const entry = clamp(-z / 6, 0, 1);
      const top = clamp((z - 15.74) / 2.97, 0, 1);
      const base = 3.585 - 1.143 * entry + top * 1.406 + tight * 0.946;
      const close = clamp((z - 31.6) / 2.68, 0, 1);
      lens.fov = 52 + 13 * tight - 4 * liftView;
      lens.position.set(
        x * (0.85 + 0.147 * tight) + entry * 2.69 * (1 - tight) + liftView * 1.53,
        mix(base - 1.34 * close, 2.22, liftView),
        -z + mix(5.416 + 1.105 * tight - 0.562 * close, 4.08, liftView),
      );
      lens.lookAt(
        x * (0.756 + 0.199 * tight) - liftView * (1.45 - 0.99 * tight),
        0.942 + 0.501 * entry + 0.518 * close + 0.02 * liftView,
        -z - 2.41 - 1.52 * entry + liftView * 2.17,
      );
    }
    lens.updateProjectionMatrix();
    lens.updateMatrixWorld();
    view.dot.set(target.x, 1.35, -target.z).project(lens);
  };
}
function easeIn(t) {
  const x = clamp(t * 1.66, 0, 1);
  return x * x * (3 - 2 * x);
}

// Friday's floor vote shares the boardroom glazing, table finish and
// colleagues with the walkable office. The tiles use the usual combat space.
export function hearingRoom(g, scene) {
  citySky(g, scene, 2, false);
  const room = group(g),
    members = [];
  const wall = frames(room, 0, -10.3, 23, 10, 0, 10);
  const back = group(room);
  presentation(back, { day: 4 }, 0, 4.96, -10, 1.24);
  for (let x = -6; x <= 6; x++)
    for (let z = -6; z <= 6; z++)
      block(room, (x + z) % 2 ? 0x284861 : 0x294960, x * 1.76, -0.097, z * 1.76, 1.746, 0.181, 1.746);
  ring(room, gold, 0, 0.009, 0, 6.425, 0.026, 'light', 96).rotation.x = pi / 2;
  const gallery = [];
  for (const s of sides) {
    const wing = group(room);
    frames(wing, s * 11.01, 0, 20.44, 10, (s * pi) / 2, 8);
    plant(wing, s * 9.784, -6.421, 1.61);
    const groupAt = group(wing, s * 7.98, 0, -2.68);
    groupAt.rotation.y = -s * 1.141;
    rounded(groupAt, walnut, 0, 0.946, 0, 6.33, 0.177, 1.37, 0.131);
    block(groupAt, copper, 0, 0.964, 0.69, 6.246, 0.047, 0.018, 'metal');
    block(groupAt, navy, 0, 0.467, -0.283, 5.965, 0.917, 0.306, 'metal');
    for (let i = -1; i <= 1; i++) {
      chair(groupAt, i * 1.963, -1.089);
      members.push(employee(groupAt, i * 1.963, -1.089, 2 + i + s, 0, true));
      papers(groupAt, i * 1.963, 1.042, 0);
      mug(groupAt, i * 1.963 + 0.538, 1.042, 0.123);
    }
    sign(groupAt, s === 1 ? 'OPERATIONS' : 'DIRECTORS', 0, 0.514, -0.112, 2.981, 0.511);
    bake(groupAt, false);
    for (let i = 0; i < 10; i++) block(back, walnut, s * (5.15 + i * 0.232), 4.74, -10.1, 0.146, 9.48, 0.255);
    sign(back, 'THE EXCHANGE', s * 6.31, 2.99, -9.911, 3.422, 0.639);
    gallery.push({ wing, s });
  }
  bake(back, false);
  bake(room, false);
  return (t, lens) => {
    for (const act of members) act(t);
    for (const { s, wing } of gallery) wing.visible = s * lens.x < 6.13;
    wall.visible = back.visible = lens.z > -8;
  };
}
