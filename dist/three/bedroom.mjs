import { wingGrip } from './grip.mjs';
import { T, group, bake, block, ball, post, rounded, ring, bar, pi, glow, shadow } from './mesh.mjs';
import { patch } from './surface.mjs';
import { steam } from './espresso.mjs';
import { alarmClock } from './alarm.mjs';
import { artwork, prints, pinnedPhoto } from './prints.mjs';
import { bed, vanity, wardrobe, counter, flat } from '../house.mjs';
import { stops } from '../routine.mjs';
import { bite, sip } from './home-motion.mjs';
import { mirror } from './vanity.mjs';

const timber = 0x9b5434,
  edge = 0x60342d,
  maple = 0xe39b5d,
  ivory = 0xffedcd,
  bronze = 0xffbb5c,
  ink = 0x193347,
  pine = 0x145663,
  blue = 0x17828a,
  rose = 0xdb6042;
const sides = [-1, 1];

function print(g, x) {
  rounded(g, edge, x, 2.65, -8.11, 3.38, 1.49, 0.13, 0.05);
  block(g, bronze, x, 2.65, -8.038, 3.26, 1.37, 0.026, 'metal');
  artwork(g, prints.harbour, x, 2.65, -8.015, 3.12, 1.23);
}

function sleepingArea(g, owned) {
  const { x, z, w, d } = bed,
    cloth = owned ? 0x245584 : pine;
  // Tufted headboard, mattress piping, soft pillows and a folded quilt.
  rounded(g, edge, x, 0.32, -z, w, 0.39, d, 0.09);
  rounded(g, maple, x, 0.54, -z, w + 0.04, 0.09, d, 0.04);
  rounded(g, ivory, x, 0.755, -z, w - 0.04, 0.4, d - 0.05, 0.18);
  rounded(g, cloth, x, 0.75, -z, w - 0.01, 0.034, d - 0.018, 0.017);
  rounded(g, timber, x, 1.07, -7.89, w + 0.22, 1.74, 0.29, 0.11);
  rounded(g, cloth, x, 1.26, -7.73, w, 0.99, 0.24, 0.11);
  for (let i = -3; i <= 3; i++) ball(g, bronze, x + 0.38 * i, 1.44, -7.601, 0.032, 0.032, 0.016, 'metal');
  for (const s of sides) {
    rounded(g, owned ? 0x588da5 : 0x52aaa5, x + 0.79 * s, 1.24, -7.22, 1.15, 0.78, 0.41, 0.17).rotation.x =
      -0.27;
    rounded(g, ivory, x + s * 0.6, 1.075, -6.76, 1.36, 0.32, 1.05, 0.159).rotation.z = s * 0.045;
  }
  rounded(g, cloth, x, 0.97, -5.08, 2.93, 0.385, 2.38, 0.155);
  for (let j = 0; j < 8; j++) {
    rounded(g, owned ? 0x33698f : 0x1c7d83, x - 1.223 + 0.35 * j, 1.102, -5.07, 0.365, 0.195, 2.21, 0.09);
  }
  for (const q of [4.19, 4.32, 4.44]) {
    rounded(g, q === 4.32 ? bronze : ivory, x, 1.171, -q, 2.795, 0.077, 0.055, 0.022);
  }
  rounded(g, ivory, x, 1.14, -6.035, 2.88, 0.235, 0.38, 0.103);
  rounded(g, 0xffab50, x, 1.205, -5.88, 2.82, 0.09, 0.115, 0.044);
  // Raise the hem over the tucked wings as the owl settles. The
  // quilt and its edging share the same cross section.
  const cover = group(g, x, 1.144, -4.48);
  function panel(start, end, col, offset = 0) {
    patch(cover, col, 'wood', 44, 22, (u, v) => {
      const dx = (u - 0.5) * 2.78,
        q = start + v * (end - start);
      const height =
        0.838 * Math.exp(-((dx / 0.851) ** 2.0)) * Math.sin(Math.min(1, q * 0.79) * pi * 0.5) ** 2;
      const folds = 0.018 * Math.cos(dx * 25 + q * 0.88);
      return [dx, 0.116 + height + folds + offset, -q];
    });
  }
  panel(0, 1.55, owned ? 0x4276a5 : 0x238a92);
  panel(1.32, 1.555, ivory, 0.015);
  panel(1.3, 1.36, bronze, 0.025);
  bake(cover);
  // Woven rug and bedside lamp.
  block(g, 0x743d42, x + 0.51, 0.06, -5.27, 4.71, 0.024, 4.42);
  // Woven lozenges and tassels around the exposed edges of the rug.
  for (let i = -10; i <= 10; i++) {
    for (const side of sides) {
      const tone = i % 2 ? 0xe7b355 : 0xe47951;
      block(g, tone, x + 0.51 + i * 0.193, 0.077, -5.27 + side * 1.83, 0.115, 0.006, 0.115).rotation.y =
        pi / 4;
      block(g, tone, x + 0.51 + side * 1.96, 0.077, -5.27 + i * 0.172, 0.115, 0.006, 0.115).rotation.y =
        pi / 4;
      for (let j = 0; j < 2; j++)
        block(g, ivory, x + 0.51 + i * 0.209 + j * 0.087, 0.062, -5.27 + side * 2.238, 0.047, 0.014, 0.125);
    }
  }
  for (let i = -1; i <= 1; i++)
    for (const s of sides) {
      block(g, i ? maple : ivory, x + 0.51 + s * (2.16 + i * 0.058), 0.078, -5.27, 0.026, 0.008, 4.16);
      block(g, i ? maple : ivory, x + 0.51, 0.078, -5.27 + s * (2.01 + i * 0.058), 4.4, 0.008, 0.024);
    }
  rounded(g, edge, -1.94, 0.575, -7.27, 0.86, 1.05, 0.95, 0.061);
  for (const h of [0.354, 0.81]) {
    rounded(g, timber, -1.94, h, -6.778, 0.73, 0.38, 0.07, 0.024);
    ball(g, bronze, -1.94, h, -6.7, 0.055, 0.046, 0.04, 'metal');
  }
  rounded(g, maple, -1.94, 1.1, -7.27, 0.94, 0.09, 1.02, 0.032);
  // Hang the light above the table so the striker can clear both bells.
  rounded(g, ink, -1.94, 2.86, -8.065, 0.205, 0.36, 0.14, 0.035);
  bar(g, bronze, [-1.94, 2.9, -8.04], [-1.94, 2.9, -7.62], 0.035, 0.035, 'metal');
  post(g, bronze, -1.94, 2.86, -7.62, 0.045, 0.042, 0.164, 12, 'metal');
  post(g, 0xffcb83, -1.94, 2.63, -7.62, 0.375, 0.22, 0.41, 28, 'light');
  for (const [y, r] of [
    [2.425, 0.375],
    [2.835, 0.22],
  ])
    ring(g, timber, -1.94, y, -7.62, r, 0.021).rotation.x = pi / 2;
  print(g, x);
  return { clock: alarmClock(g), cover, light: glow(g, -1.94, 2.58, -7.4, 0xff9935, 2.26, 0.38) };
}

function washstand(g) {
  const { x, z, w, d } = vanity;
  for (let a = -3; a <= 3; a++)
    for (let j = 0; j < 7; j++)
      block(g, (a + j) % 3 ? 0x52969b : 0x52828a, x + 0.371 * a, 1.08 + j * 0.373, -8.14, 0.36, 0.366, 0.09);
  rounded(g, pine, x, 0.55, -z, w, 1.02, d, 0.07);
  for (const s of sides) {
    rounded(g, blue, x + 0.608 * s, 0.55, -6.855, 1.14, 0.87, 0.06, 0.035);
    bar(g, bronze, [x + 0.29 * s, 0.74, -6.793], [x + 0.29 * s, 0.51, -6.793], 0.033, 0.033, 'metal');
  }
  rounded(g, ivory, x, 1.096, -z, w + 0.1, 0.163, d + 0.095, 0.052);
  post(g, 0xffffff, x, 1.237, -7.36, 0.35, 0.525, 0.225, 32);
  post(g, 0x9cbcb7, x, 1.355, -7.36, 0.45, 0.456, 0.015, 32);
  ring(g, 0xfaf9de, x, 1.35, -7.36, 0.48, 0.042, undefined, 36).rotation.x = pi / 2;
  post(g, bronze, x, 1.443, -7.87, 0.056, 0.056, 0.53, 12, 'metal');
  bar(g, bronze, [x, 1.698, -7.87], [x, 1.69, -7.45], 0.066, 0.046, 'metal');
  for (let i = 0; i < 2; i++) {
    const u = x - 0.98 + 0.24 * i;
    post(g, i ? rose : ivory, u, 1.36, -7.52, 0.096, 0.111, 0.37, 16);
    post(g, ink, u, 1.595, -7.52, 0.044, 0.041, 0.12);
  }
  for (let i = 0; i < 3; i++)
    rounded(g, i === 1 ? rose : ivory, x + 0.875, 1.26 + 0.131 * i, -7.46, 0.54, 0.134, 0.66, 0.06);
  const splash = group(g, x, 1.4, -7.45);
  post(splash, 0x94eaff, 0, 0.131, 0, 0.027, 0.021, 0.32, 8, 'light');
  bake(splash);
  const drops = Array.from({ length: 12 }, () => {
    const p = group(splash);
    ball(p, 0xa6f9ff, 0, 0, 0, 0.032, 0.046, 0.031, 'light');
    return bake(p, false);
  });
  return (f) => {
    splash.visible = f > 0.1 && f < 0.9;
    if (!splash.visible) return;
    for (const [i, drop] of drops.entries()) {
      const t = (f * 4 + i * 0.29) % 1;
      drop.position.set(
        0.35 * t * Math.sin(4 * i),
        0.68 * 4 * t * (1 - t),
        0.2 + t * (0.44 + 0.21 * Math.cos(3 * i)),
      );
    }
  };
}

function closet(g) {
  const { x, z, w, d } = wardrobe;
  rounded(g, edge, x, 1.74, -z, w, 3.4, d, 0.09);
  block(g, 0x383144, x, 1.71, -6.79, w - 0.21, 3.12, 0.08);
  block(g, maple, x, 2.77, -6.72, 2.86, 0.096, 0.17);
  for (let j = 0; j < 5; j++) {
    const a = x + 0.46 * (j - 2),
      col = [rose, blue, ivory, 0x3662ad, bronze][j];
    rounded(g, col, a, 3, -6.68, 0.38, 0.266, 0.18, 0.063);
    bar(g, bronze, [a, 2.65, -6.69], [a, 2.45, -6.69], 0.023, 0.023, 'metal');
    rounded(g, col, a, 1.85, -6.66, 0.427, 1.26, 0.18, 0.093);
    block(g, ivory, a, 2.07, -6.54, 0.038, 0.72, 0.024);
  }
  for (const h of [0.45, 0.908]) {
    rounded(g, timber, x, h, -6.66, w - 0.2, 0.421, 0.32, 0.038);
    block(g, bronze, x, h, -6.47, 0.75, 0.046, 0.067, 'metal');
  }
  const panels = sides.map((s) => {
    const o = group(g, x, 1.97, -6.43);
    rounded(o, maple, 0, 0, 0, 1.469, 2.49, 0.132, 0.053);
    for (let j = -4; j <= 4; j++)
      block(o, j % 2 ? timber : 0xb86a3e, j * 0.144, 0, 0.073, 0.109, 2.32, 0.06, 'walnut');
    rounded(o, bronze, -s * 0.543, 0, 0.151, 0.064, 0.48, 0.081, 0.028, 'metal');
    if (s === 1) pinnedPhoto(o, 0.078, 0.394, 0.119, 0.718);
    return bake(o);
  });
  return (f) => panels.forEach((p, i) => (p.position.x = x + sides[i] * (0.748 + 0.84 * Math.sin(f * pi))));
}

function breakfast(g) {
  const { x, z, w, d } = counter;
  rounded(g, pine, x, 0.545, -z, w, 1.025, d, 0.066);
  for (let j = 0; j < 10; j++) block(g, blue, x - 0.86 + j * 0.19, 0.58, -2.47, 0.104, 0.84, 0.07);
  rounded(g, maple, x, 1.08, -z, w + 0.142, 0.171, d + 0.11, 0.068, 'walnut');
  // The same coffee brand as the machine at work.
  const bag = group(g, 5.022, 1.165, -3.592);
  bag.rotation.y = -0.4;
  rounded(bag, pine, 0, 0.312, 0, 0.396, 0.62, 0.221, 0.025);
  block(bag, bronze, 0, 0.591, 0.114, 0.392, 0.048, 0.017);
  block(bag, ivory, 0, 0.302, 0.115, 0.371, 0.379, 0.013);
  artwork(bag, prints.coffeeBag, 0, 0.302, 0.124, 0.35);
  bake(bag, false);
  post(g, ivory, 4.48, 1.173, -3.34, 0.32, 0.374, 0.068, 32);
  const bread = group(g);
  rounded(bread, 0x9e4e1e, 0, 0, 0, 0.46, 0.11, 0.43, 0.05);
  rounded(bread, 0xf5b961, 0, 0.046, 0, 0.39, 0.048, 0.36, 0.021);
  rounded(bread, 0xffe17a, -0.027, 0.083, 0, 0.134, 0.035, 0.123, 0.017).rotation.y = 0.39;
  bake(bread);
  const crumbs = Array.from({ length: 7 }, (_, i) => {
    const crumb = group(g);
    block(crumb, i % 2 ? maple : 0xffdc88, 0, 0, 0, 0.033, 0.035, 0.025);
    return bake(crumb, false);
  });
  const mug = group(g);
  post(mug, rose, 0, 0, 0, 0.132, 0.164, 0.353, 20);
  post(mug, 0x6b351d, 0, 0.181, 0, 0.135, 0.135, 0.015, 20);
  ring(mug, 0xffd297, 0, 0.18, 0, 0.156, 0.011).rotation.x = pi / 2;
  ring(mug, rose, -0.18, 0.008, 0, 0.088, 0.028);
  bake(mug);
  post(g, ivory, 5.4, 1.295, -3.07, 0.249, 0.424, 0.236, 24);
  for (let k = 0; k < 5; k++)
    ball(
      g,
      [bronze, rose, 0x8dba53][k % 3],
      5.4 + 0.21 * Math.sin(k * 2.36),
      1.44 + k * 0.034,
      -3.07 + 0.187 * Math.cos(k * 2.36),
      0.161,
    );
  const vapor = steam(g);
  // Move the actual breakfast from the counter to Miwl's beak. Resolve the
  // contact in room space after his turn, including the hop from hot chai.
  const beak = new T.Vector3();
  const hold = wingGrip();
  const smooth = T.MathUtils.smoothstep;
  return (t, owl, f, eaten, calm, tired) => {
    const lift = bite(f),
      drink = sip(f);
    if (lift || drink) {
      owl.head.localToWorld(beak.set(0, -0.146, 0.652));
      g.worldToLocal(beak);
    }
    bread.visible = !eaten && f < 0.406;
    bread.position.set(4.49, 1.269, -3.33);
    bread.rotation.set(1.24 * lift, 0.36 - 0.63 * lift, -0.31 * lift, 'YXZ');
    const size = 1 - 0.37 * smooth(f, 0.27, 0.306) - 0.63 * smooth(f, 0.35, 0.406);
    bread.scale.setScalar(Math.max(0.001, size));
    if (lift) {
      bread.position.lerp(beak, lift);
      bread.position.x += 0.069 * lift;
      bread.position.y += 0.19 * Math.sin(lift * pi) - 0.123 * lift * size;
      bread.position.z += 0.086 * lift;
    }
    crumbs.forEach((crumb, i) => {
      const u = (f - 0.275 - 0.074 * (i % 2)) / 0.105;
      crumb.visible = !calm && u > 0 && u < 1;
      if (!crumb.visible) return;
      crumb.position.copy(beak);
      crumb.position.x += u * (i - 3) * 0.113;
      crumb.position.y += u * (0.46 - 1.16 * u);
      crumb.position.z += 0.095 + u * 0.27;
      crumb.rotation.z = i + u * 8;
      crumb.scale.setScalar(1 - u * u);
    });
    const shake = !calm && tired ? 0.022 * Math.sin(f * 87) * drink : 0;
    mug.position.set(4.41, 1.348, -2.745);
    mug.rotation.set(-0.39 * drink, -0.27 * drink, 2 * shake, 'YXZ');
    if (drink) {
      mug.position.lerp(beak, drink);
      mug.position.x -= 0.089 * drink;
      mug.position.y += 0.145 * Math.sin(pi * drink) - 0.154 * drink + shake;
      mug.position.z += 0.135 * drink;
    }
    if (f) {
      for (const { s, lift: wing } of owl.limbs) {
        if (s === 1) hold(wing, bread, 0.14, -0.043, smooth(f, 0, 0.096) * (1 - smooth(f, 0.35, 0.45)));
        else hold(wing, mug, -0.19, 0.008, smooth(f, 0.36, 0.49) * (1 - smooth(f, 0.91, 1)));
      }
    }
    vapor(t, 4.41, 1.543, -2.745, calm ? 0 : 1 - smooth(drink, 0, 0.24));
  };
}

// A little work desk by the side window, with Miwl's first laptop.
function desk(g, plant, owned) {
  rounded(g, timber, -5.57, 0.58, -1.89, 1.18, 1.04, 2.48, 0.058);
  rounded(g, maple, -5.57, 1.113, -1.89, 1.28, 0.116, 2.57, 0.041);
  rounded(g, ink, -5.38, 1.19, -1.84, 0.682, 0.074, 1.014, 0.036);
  rounded(g, ink, -5.75, 1.54, -1.84, 0.075, 0.69, 1.016, 0.035).rotation.z = 0.12;
  for (let j = 0; j < 6; j++)
    block(
      g,
      j % 3 ? 0x6fefd1 : bronze,
      -5.704 + 0.01 * j,
      1.77 - j * 0.075,
      -1.915,
      0.019,
      0.033,
      0.32 + ((j * 5) % 4) * 0.127,
      'light',
    );
  for (let i = 0; i < 4; i++)
    rounded(
      g,
      [ink, ivory, rose, blue][i],
      -5.44,
      1.23 + i * 0.092,
      -2.706,
      0.74,
      0.092,
      0.493,
      0.023,
    ).rotation.y = 0.056 * i;
  const pot = group(g, 0, 1.17, 0);
  plant(pot, -5.59, -0.929, 0.49);
  bake(pot);
  if (owned) {
    post(g, bronze, -5.42, 1.83, -2.67, 0.089, 0.216, 0.478, 18, 'metal');
    post(g, ink, -5.42, 1.58, -2.67, 0.184, 0.184, 0.083, 14);
  }
}

export function* bedroom(g, city, door, plant) {
  const owned = door !== flat;
  const { clock, light, cover } = sleepingArea(g, owned);
  yield;
  const tap = washstand(g),
    glass = mirror(g, vanity.x, bronze);
  yield;
  const sliders = closet(g);
  yield;
  const meal = breakfast(g);
  yield;
  desk(g, plant, owned);
  for (const o of [bed, vanity, wardrobe, counter]) {
    const s = shadow(g, o.w * 1.41, o.d * 1.45, true);
    s.position.set(o.x, 0.083, -o.z);
  }
  const marker = group(g);
  ring(marker, 0xffe197, 0, 0.091, 0, 0.55, 0.024, 'light', 44).rotation.x = pi / 2;
  ring(marker, 0xfff6ce, 0, 0.089, 0, 0.634, 0.009, 'light', 44).rotation.x = pi / 2;
  bake(marker, false);
  return (solar, cut, owl) => {
    const a = city.routine,
      kind = a.motion?.kind,
      t = city.time,
      f = a.progress;
    const next = a.next;
    if (cut) owl.mirror = glass;
    marker.visible = !!(cut && !a.busy && !a.inBed && next);
    if (marker.visible) {
      const [x, z] = stops[next].point;
      marker.position.set(x, 0, -z);
      marker.scale.setScalar(city.settings.reduced ? 1 : 1 + 0.055 * Math.sin(t * 3.1));
    }
    clock(a.displayTime, owl.alarm);
    const tuck = Math.max(0, Math.min(1, (a.sleeping - 0.77) * 4.35));
    cover.visible = tuck > 0;
    cover.scale.y = Math.max(
      0.001,
      tuck * (1 + 0.026 * Math.sin(t * 2.87) + 0.073 * (owl.alarm?.recoil ?? 0)),
    );
    light.material.opacity = 0.14 + 0.27 * solar.moon;
    sliders(kind === 'dress' ? f : 0);
    tap(kind === 'wash' ? f : 0);
    const mood = city.clock.today.context;
    meal(
      t,
      owl,
      kind === 'eat' ? f : 0,
      a.done & 4,
      city.settings.reduced,
      mood === 'tired' || mood === 'party',
    );
  };
}
