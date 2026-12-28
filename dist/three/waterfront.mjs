import { group, bake, block, ball, post, rounded, pi, damp, buildStep } from './mesh.mjs';
import { sign, texture, decal } from './surface.mjs';
import { home, flat, local, facing, parking } from '../house.mjs';

import { bedroom } from './bedroom.mjs';
import { dressingRoom } from './vanity.mjs';
const charcoal = 0x1d3242,
  oak = 0xb46234,
  gold = 0xffdb89,
  ivory = 0xffe7bd;
const sides = [-1, 1];
function plant(g, x, z, h) {
  post(g, ivory, x, 0.28 * h, z, 0.24 * h, 0.33 * h, 0.57 * h, 12);
  post(g, 0x462320, x, 0.57 * h, z, 0.29 * h, 0.29 * h, 0.025, 12);
  for (let i = 0; i < 9; i++) {
    const a = (2 * pi * i) / 9;
    const leaf = ball(
      g,
      [0x468f65, 0x255f56, 0x9cbb60][i % 3],
      x + h * 0.2 * Math.sin(a),
      (0.78 + (i % 3) * 0.09) * h,
      z + h * 0.2 * Math.cos(a),
      0.11 * h,
      0.36 * h,
      0.13 * h,
    );
    leaf.rotation.z = -0.78 * Math.sin(a);
    leaf.rotation.x = 0.78 * Math.cos(a);
  }
}
// Panoramic glass uses two small shared textures. The blend follows the
// same moon fraction as the skyline, including during the overnight time lapse.
function waterfrontView(night) {
  return texture(640, 288, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, night ? '#121636' : '#4789bd');
    sky.addColorStop(0.62, night ? '#544574' : '#ffe0ae');
    sky.addColorStop(1, night ? '#273665' : '#6aaab6');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = night ? '#ffefc6' : '#fff2bc';
    ctx.beginPath();
    ctx.arc(night ? 149 : 418, night ? 56 : 138, night ? 24 : 45, 0, 2 * pi);
    ctx.fill();
    if (night)
      for (let i = 0; i < 81; i++)
        ctx.fillRect((439 * i) % w, 10 + ((i * i * 7) % 124), 1 + (i % 2), 1 + (i % 2));
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 33; i++) {
        const x = i * 21 + j * 9,
          height = 31 + ((i * 47 + j * 15) % 87),
          y = 202 - height + j * 14;
        ctx.fillStyle = night ? (j ? '#182342' : '#353359') : j ? '#50889e' : '#87a6b1';
        ctx.fillRect(x, y, 19, 215 - y);
        if (i % 3 === 0) ctx.fillRect(x + 8, y - 17, 2, 18);
        ctx.fillStyle = night ? '#ffce82' : '#b9e1e6';
        for (let r = 0; r < height - 8; r += 7)
          for (let col = 0; col < 3; col++)
            if ((i * r + col + r) % 5 > 1) ctx.fillRect(x + 3 + col * 5, y + 5 + r, 2, 3);
      }
    ctx.fillStyle = night ? '#11254a' : '#518dab';
    ctx.fillRect(0, 210, w, h - 210);
    for (let i = 0; i < 164; i++) {
      ctx.fillStyle = night ? (i % 3 ? '#4067a7' : '#e0ae7e') : '#bfe3e1';
      ctx.fillRect((i * 53) % w, 212 + ((i * 19) % 76), 3 + (i % 11), 1);
    }
  });
}
let views;
function windows(g) {
  views ??= [waterfrontView(false), waterfrontView(true)];
  const panes = [];
  for (const s of sides) {
    for (const [i, map] of views.entries()) {
      const pane = decal(g, map, s * (6.198 - 0.014 * i), 2.13, -4.2, 5.13, 2.31);
      pane.rotation.y = (-s * pi) / 2;
      if (i) {
        pane.renderOrder = 2;
        pane.material.alphaTest = 0;
        panes.push(pane);
      } else {
        pane.material.transparent = false;
        pane.material.depthWrite = true;
      }
    }
    for (let k = -2; k <= 2; k++) block(g, charcoal, s * 6.15, 2.13, -4.2 + k * 1.29, 0.074, 2.37, 0.082);
    block(g, charcoal, s * 6.15, 2.79, -4.2, 0.065, 0.07, 5.2);
  }
  return (moon) => {
    for (const p of panes) p.material.opacity = moon;
  };
}

export function waterfront(parent, city) {
  const homes = new Map();
  return (dt, solar, owl) => {
    for (const door of [flat, home]) {
      if (!homes.has(door) && Math.hypot(city.p.x - door.x, city.p.z - door.z) < 150)
        homes.set(door, build(parent, city, door));
      homes.get(door)?.(dt, solar, owl);
    }
  };
}

// Finish the top of the room for the raised indoor camera. The roof
// replaces this cutaway trim as soon as Miwl is out on Quay Road.
function cornice(parent, rent) {
  const g = group(parent);
  const paint = rent ? 0xb9d5c5 : 0xffdfad;
  block(g, paint, 0, 5.856, -8.29, 13, 4.2, 0.2);
  block(g, rent ? 0x20495a : charcoal, 0, 5.935, -8.165, 12.92, 4.14, 0.08);
  for (let i = -21; i <= 21; i++) block(g, 0x345967, i * 0.29, 5.927, -8.116, 0.07, 4.1, 0.047);
  // Recessed warm light above the picture rail.
  for (const [h, depth, height, col] of [
    [3.663, 0.14, 0.052, oak],
    [3.765, 0.26, 0.146, charcoal],
    [3.869, 0.17, 0.063, 0xffdd94],
    [4.01, 0.35, 0.155, oak],
    [4.122, 0.35, 0.064, charcoal],
  ]) {
    const finish = col === 0xffdd94 ? 'light' : 'wood';
    block(g, col, 0, h, -8.183 + depth / 2, 12.82, height, depth, finish);
    for (const s of sides) block(g, col, s * (6.307 - depth / 2), h, -4.11, depth, height, 8.22, finish);
  }
  for (const s of sides) {
    block(g, ivory, s * 6.4, 5.82, -4.21, 0.2, 4.2, 8.42);
    block(g, charcoal, s * 6.285, 5.89, -4.21, 0.08, 4, 8.42);
  }
  return bake(g, false);
}

function build(parent, city, door) {
  const g = group(parent, door.x, 0, -door.z),
    rent = door === flat;
  g.rotation.y = facing(door);
  const shell = group(g),
    facade = group(g),
    inside = group(g),
    trim = cornice(g, rent),
    doors = [];
  block(shell, 0x6a8174, 4.25, 0.002, -4.25, 23.54, 0.04, 10.5);
  block(shell, 0x434755, 0, 0.009, -4.2, 13.28, 0.05, 8.62);
  const timber = [0xd18a58, 0xd99768, 0xd08d62, 0xe3a16a, 0xd89863];
  for (let i = 0; i < 30; i++) {
    let edge = -6.455;
    for (let j = 0; edge < 6.45; j++) {
      const size = Math.min(6.455 - edge, j ? 3.99 : 1.04 + ((i * 1.53) % 3.75));
      block(
        inside,
        timber[(i * 3 + j * 7) % 5],
        edge + size / 2,
        0.019,
        -0.14 - i * 0.28,
        Math.max(0.001, size - 0.008),
        0.043,
        0.274,
        'walnut',
      );
      edge += size;
    }
  }
  block(shell, rent ? 0xb9d5c5 : 0xffdfad, 0, 1.89, -8.29, 13, 3.74, 0.2);
  for (const s of sides) {
    block(shell, ivory, s * 6.4, 1.86, -4.21, 0.2, 3.72, 8.42);
    block(shell, charcoal, s * 6.41, 2.13, -4.2, 0.27, 2.46, 5.44);
    for (let j = 0; j < 4; j++)
      block(shell, 0xffbe6c, s * 6.42, 2.13, -2.25 - j * 1.3, 0.28, 2.28, 1.19, 'light');
    // The interior faces catch reflections from the harbour.
    for (let j = 0; j < 4; j++) {
      const z = -2.25 - j * 1.3;
      block(inside, 0xffb288, s * 6.25, 2.13, z, 0.06, 2.28, 1.19, 'light');
      block(inside, 0x4e9ba4, s * 6.22, 1.37, z, 0.04, 0.76, 1.19);
      block(inside, 0xffde98, s * 6.21, 1.78, z, 0.03, 0.038, 1.19, 'light');
      block(inside, 0x376982, s * 6.235, 2.96, z, 0.04, 0.64, 1.19);
    }
    block(inside, oak, s * 6.18, 0.89, -4.2, 0.31, 0.09, 5.47);
    block(inside, charcoal, s * 6.156, 3.38, -4.2, 0.26, 0.115, 5.52);
    for (let j = 0; j < 4; j++) {
      block(
        inside,
        j === 3 ? oak : 0xc08959,
        s * 6.05,
        3.278 - 0.091 * j,
        -4.2,
        0.173,
        0.035,
        5.32,
      ).rotation.z = -0.33 * s;
    }
    for (const t of [-1, 1]) block(inside, ivory, s * 5.96, 3.136, -4.2 + t * 2.31, 0.016, 0.421, 0.032);
    block(inside, oak, s * 6.254, 0.18, -4.17, 0.095, 0.24, 8.31);
    // Inset picture windows with brass trim and alternating cedar slats.
    block(facade, rent ? 0x17566a : charcoal, s * 3.92, 1.91, -0.02, 5.13, 3.82, 0.27);
    for (let i = 0; i < 3; i++) {
      block(
        facade,
        i === 0 ? 0xffc573 : 0xffdf9d,
        s * (2.72 + i * 1.02),
        1.87,
        0.14,
        0.964,
        2.74,
        0.05,
        'light',
      );
      block(facade, 0x985344, s * (2.72 + i * 1.02), 0.86, 0.18, 0.95, 1.05, 0.05);
      block(facade, 0x47616a, s * (2.72 + i * 1.02), 2.79, 0.18, 0.95, 0.75, 0.04);
    }
    block(facade, charcoal, s * 3.75, 2.4, 0.2, 3.07, 0.075, 0.05);
    block(facade, ivory, s * 3.75, 0.44, 0.22, 3.33, 0.12, 0.45);
    for (let j = 0; j < 7; j++)
      block(facade, j % 2 ? 0xc97e44 : oak, s * (5.4 + j * 0.16), 1.89, 0.18, 0.128, 3.75, 0.21);
    for (let j = 0; j < 4; j++) block(facade, oak, s * (1.48 + j * 0.178), 1.89, 0.18, 0.145, 3.75, 0.21);
    block(facade, gold, s * 1.78, 2.13, 0.39, 0.15, 0.64, 0.18, 'light');
    for (const d of [-1, 1]) block(facade, charcoal, s * 1.78, 2.13 + d * 0.35, 0.39, 0.23, 0.12, 0.22);
    const door = group(facade);
    block(door, 0x20495a, 0, 1.64, -0.11, 1.39, 3.26, 0.13, 'metal');
    for (let i = 0; i < 4; i++) block(door, 0x487482, 0, 0.5 + i * 0.69, -0.033, 1.17, 0.61, 0.04, 'window');
    block(door, gold, -s * 0.48, 1.45, 0.06, 0.062, 0.72, 0.09, 'metal');
    doors.push(bake(door));
  }
  block(facade, charcoal, 0, 3.47, 0.12, 3.02, 0.63, 0.42);
  const plaque = sign(facade, 'FOR SALE', 0, 3.47, 0.342, 2.6, 0.52);
  block(facade, oak, 0, 3.86, -4, 14.26, 0.28, 9.98);
  block(facade, charcoal, 0, 4.09, -4, 14.4, 0.24, 10.03);
  block(facade, gold, 0, 3.96, 1.027, 14.24, 0.042, 0.035, 'light');
  block(facade, rent ? 0x247589 : 0x78412d, -2.4, 4.63, -4.47, 8.12, 0.94, 6.91);
  block(facade, 0x244354, -2.4, 4.67, -0.978, 7.84, 0.63, 0.11);
  for (let i = 0; i < 10; i++)
    block(facade, 0xffce8d, -5.86 + i * 0.77, 4.68, -0.902, 0.684, 0.48, 0.05, 'light');
  block(facade, charcoal, -2.4, 5.16, -4.44, 8.76, 0.19, 7.46);
  for (let i = 0; i < 4; i++) block(shell, 0xdac6ad, 0, 0.02, 0.36 + i * 0.56, 3.04, 0.046, 0.51);
  for (const b of parking(door)) {
    const { x, z } = local(b, door);
    block(shell, 0x475163, x, 0.012, -3.52, 4.02, 0.066, 8.45);
    if (!rent) for (const s of sides) block(shell, 0xeccf91, x + 1.83 * s, 0.056, -3.62, 0.056, 0.013, 7.48);
    block(shell, 0xedb769, x, 0.13, -Math.max(6.63, z + 1.22), 1.96, 0.21, 0.22);
  }
  bake(shell);
  bake(facade);
  // Passing the house in traffic only needs its exterior. Assemble the
  // furniture in small steps on approach, before the front doors open.
  function* interior() {
    plant(inside, 5.72, -1.19, 1.19);
    const furnish = yield* bedroom(inside, city, door, plant);
    yield;
    const view = windows(inside);
    yield;
    bake(inside);
    inside.traverse((node) => {
      if (!node.userData.mirror) node.layers.enable(dressingRoom);
    });
    return (solar, cut, owl) => {
      furnish(solar, cut, owl);
      view(solar.moon);
    };
  }
  const setup = interior();
  let room;
  let slide = 0;
  return (dt, solar, owl) => {
    const p = city.p,
      d = Math.hypot(p.x - door.x, p.z - door.z);
    g.visible = d < 142;
    if (!g.visible) return;
    const owned = city.residence === door;
    plaque.updateLabel(rent ? 'QUAY FLATS' : owned ? 'MIWL’S HOME' : 'FOR SALE');
    const cut = owned && city.atHome;
    trim.visible = cut;
    facade.visible = !cut;
    if (!room && owned && (cut || (city.mode === 'walk' && d < 28))) {
      room = buildStep(setup, cut);
    }
    slide = damp(slide, owned && d < 4 && city.mode === 'walk' ? 1 : 0, 8, dt);
    // Once the solid front doors close, the street camera cannot see the
    // furnishings. Keep the room ready without drawing it through the wall.
    inside.visible = !!room && owned && (cut || (city.mode === 'walk' && d < 4) || slide > 0.002);
    if (inside.visible) room(solar, cut, owl);
    doors.forEach((o, i) => (o.position.x = sides[i] * (0.69 + slide * 1.35)));
  };
}
