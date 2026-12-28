import { byteRider } from './byte.mjs';
import { patch, spline } from './surface.mjs';
import { owl, buildOwl, grip } from './miwl.mjs';
export { owl };
import { buildCoupe } from './coupe.mjs';
import {
  T,
  group,
  bar,
  post,
  ball,
  block,
  rounded,
  ring,
  bake,
  glow,
  pi,
  tau,
  damp,
  buildStep,
} from './mesh.mjs';
const brass = 0xf4ae4d;
const sides = [-1, 1];
function tire(parent, x, z, r) {
  const axle = group(parent, x, r, z),
    hub = group(axle);
  hub.rotation.y = pi / 2;
  const w = r * 0.57;
  ring(hub, 0x151726, 0, 0, 0, r * 0.75, r * 0.25, 'wood', 28);
  post(hub, 0x3d3732, 0, 0, 0, r * 0.21, r * 0.21, w * 0.77, 18, 'metal').rotation.x = pi / 2;
  ring(hub, 0x302724, 0, 0, 0, r * 0.556, r * 0.072, 'metal', 36);
  for (const s of sides) {
    ring(hub, 0xbdc5d0, 0, 0, s * w * 0.412, r * 0.6, r * 0.059, 'metal', 24);
    for (let i = 0; i < 14; i++) {
      const a = (i * pi) / 7;
      bar(
        hub,
        0xc6b49c,
        [r * 0.16 * Math.sin(a + 0.45), r * 0.16 * Math.cos(a + 0.45), s * w * 0.32],
        [r * 0.55 * Math.sin(a), r * 0.55 * Math.cos(a), s * w * 0.42],
        r * 0.021,
        r * 0.017,
        'metal',
        5,
      );
    }
    ball(hub, brass, 0, 0, s * w * 0.45, r * 0.18, r * 0.18, 0.045, 'metal');
  }
  for (let k = 0; k < 25; k++) {
    let a = (k * tau) / 25;
    block(
      hub,
      0x282c39,
      Math.sin(a) * r * 0.956,
      Math.cos(a) * r * 0.956,
      0,
      r * 0.156,
      r * 0.09,
      w * 0.724,
    ).rotation.z = -a;
  }
  bake(hub);
  return axle;
}
export function ride(scene, type, npc = false, ghost = false, rival) {
  return buildStep(buildRide(scene, type, npc, ghost, rival), true);
}
export function* buildRide(scene, type, npc = false, ghost = false, rival) {
  if (type === 'rally') return yield* buildCoupe(scene, npc, ghost, rival);
  const root = group(scene),
    chassis = group(root),
    driver = group(chassis),
    wheels = [];
  const paint = npc ? 0x892ad7 : 0x089991;
  const redGlass = 0xff2b19,
    steel = 0xaebdca,
    slate = 0x1d2231;
  let pilot;
  const leather = 0x663722;
  for (const z of [-0.77, 0.77]) {
    wheels.push(tire(root, 0, z, 0.368));
    yield;
    const front = z < 0;
    // Dished mudguards follow the tread with space for suspension travel.
    patch(chassis, paint, 'paint', 22, 9, (u, v) => {
      const a = (u - 0.5) * (front ? 1.6 : 1.373) + (front ? -0.06 : 0.081);
      const x = (v - 0.5) * 0.282,
        r = 0.478 - 0.034 * (x / 0.14) ** 2;
      return [x, 0.372 + r * Math.cos(a), z + r * Math.sin(a)];
    });
  }
  {
    for (const s of sides) {
      yield;
      bar(chassis, steel, [s * 0.124, 0.37, -0.77], [s * 0.124, 0.661, -0.66], 0.058, 0.061, 'metal');
      bar(chassis, brass, [s * 0.124, 0.37, -0.77], [s * 0.124, 1.147, -0.476], 0.048, 0.052, 'metal');
      bar(chassis, slate, [s * 0.125, 0.35, 0.77], [s * 0.115, 0.473, -0.22], 0.061, 0.075, 'metal');
      bar(chassis, paint, [s * 0.165, 0.38, 0.24], [s * 0.154, 1, -0.5], 0.058);
      bar(chassis, paint, [s * 0.165, 0.38, 0.24], [s * 0.13, 0.82, 0.538], 0.055);
      bar(chassis, steel, [s * 0.214, 0.524, 0.046], [s * 0.214, 0.835, 0.91], 0.066, 0.082, 'metal');
      bar(chassis, 0x191619, [s * 0.214, 0.831, 0.904], [s * 0.214, 0.846, 0.944], 0.069, 0.062);
      bar(chassis, steel, [s * 0.214, 0.764, 0.74], [s * 0.214, 0.827, 0.897], 0.089, 0.093, 'metal');
      for (let i = 0; i < 3; i++) {
        const z = 0.483 + i * 0.063,
          y = 0.719 + i * 0.023;
        bar(chassis, slate, [s * 0.3, y - 0.042, z - 0.019], [s * 0.3, y + 0.032, z + 0.012], 0.009);
      }
      bar(chassis, slate, [s * 0.126, 0.435, 0.531], [s * 0.126, 0.775, 0.297], 0.039, 0.039, 'metal');
      const spring = Array.from({ length: 54 }, (_, j) => [
        s * 0.126 + 0.056 * Math.cos(j * 0.71),
        0.44 + (0.31 * j) / 53,
        0.529 - (0.217 * j) / 53 + 0.058 * Math.sin(j * 0.71),
      ]);
      spline(chassis, brass, 'metal', spring, 0.014, 62, 5);
      for (let k = 0; k < 6; k++)
        rounded(chassis, 0x918074, 0.186 * s, 0.544 + k * 0.035, -0.164, 0.114, 0.018, 0.284, 0.008, 'metal');
      post(chassis, steel, s * 0.236, 0.492, -0.044, 0.105, 0.102, 0.072, 22, 'metal').rotation.z = pi / 2;
      post(chassis, 0x584638, s * 0.281, 0.492, -0.044, 0.074, 0.076, 0.021, 22, 'metal').rotation.z = pi / 2;
      // Foot pegs and talons on either side of the engine.
      bar(chassis, steel, [s * 0.123, 0.477, 0.147], [s * 0.387, 0.477, 0.147], 0.021, 0.021, 'metal');
      if (rival !== 'Byte')
        bar(driver, 0xec8722, [s * 0.274, 0.884, 0.126], [s * 0.311, 0.551, 0.089], 0.072, 0.045);
      ball(chassis, 0xffe0a2, s * 0.237, 0.873, -0.238, 0.027, 0.096, 0.223, 'paint');
      ball(chassis, paint, s * 0.258, 0.853, -0.208, 0.019, 0.045, 0.136, 'paint');
      bar(chassis, slate, [0, 1.1, -0.48], [s * 0.406, 1.174, -0.441], 0.039);
    }
    rounded(chassis, slate, 0, 0.55, -0.047, 0.437, 0.369, 0.48, 0.088, 'metal');
    ball(chassis, paint, 0, 0.847, -0.229, 0.257, 0.193, 0.411, 'paint');
    rounded(chassis, leather, 0, 0.864, 0.31, 0.373, 0.147, 0.836, 0.065);
    rounded(chassis, paint, 0, 0.841, 0.71, 0.388, 0.109, 0.567, 0.047, 'paint').rotation.x = -0.13;
    rounded(chassis, redGlass, 0, 0.831, 0.994, 0.232, 0.095, 0.054, 0.03, 'light');
    glow(chassis, 0, 0.86, 1.05, redGlass, 0.56);
    ball(chassis, paint, 0, 1.037, -0.601, 0.173, 0.169, 0.142, 'paint');
    ring(chassis, brass, 0, 1.037, -0.697, 0.129, 0.021, 'metal');
    ball(chassis, 0xffefbb, 0, 1.037, -0.706, 0.129, 0.131, 0.068, 'light');
    glow(chassis, 0, 1.037, -0.79, 0xffcf62, 0.658, 0.64);
    yield;
    if (rival === 'Byte') pilot = byteRider(chassis);
    else if (!ghost) {
      grip(driver, true);
      pilot = yield* buildOwl(driver, true);
      pilot.root.scale.setScalar(0.698);
      pilot.root.position.set(0, 0.716, 0.092);
    }
  }
  yield;
  bake(driver);
  bake(chassis);
  const flares = [];
  for (const x of [-0.214, 0.214]) {
    const jet = group(chassis, x, 0.846, 0.961);
    bar(jet, 0x7fffff, [0, 0, 0], [0, 0, 0.74], 0.087, 0.006, 'light');
    glow(jet, 0, 0, 0.08, 0x21dfff, 0.79);
    flares.push(bake(jet, false));
  }
  let spring = 0,
    vSpring = 0,
    lastGround = true;
  function animate(p, t, dt) {
    if (p.grounded && !lastGround) vSpring -= Math.min(1.28, (p.impact || 0) * 1.85);
    lastGround = p.grounded;
    // Integrate the suspension independently of the display refresh.
    for (let remaining = dt; remaining > 0; remaining -= 1 / 120) {
      const step = Math.min(remaining, 1 / 120);
      vSpring += (-spring * 235 - vSpring * 16) * step;
      spring += vSpring * step;
    }
    const turn = p.steer || 0;
    const load = Math.min(1, Math.abs(p.vx || 0) / 215) * (p.reduced ? 0.36 : 1);
    const pitch = p.braking ? -0.067 : p.turbo ? 0.049 : 0;
    chassis.position.y = spring + (p.reduced ? 0 : 0.006 * Math.sin(t * 26) * load);
    chassis.rotation.z = damp(chassis.rotation.z, turn * -0.4 * load, 10, dt);
    chassis.rotation.x = damp(chassis.rotation.x, pitch * load, 8, dt);
    const h = p.transfer;
    if (h && !p.reduced) {
      // Roll towards the supporting boot, then take the rider's weight.
      const lean = Math.sin(Math.PI * T.MathUtils.smoothstep(h.seatTime, 0.26, 0.84));
      chassis.rotation.z = -0.123 * h.side * lean;
      chassis.position.y -= 0.033 * Math.sin(Math.PI * T.MathUtils.smoothstep(h.seatTime, 0.66, 0.93));
    }
    wheels.forEach((w) => {
      // Spin around the local axle *after* leaning into the corner.
      w.rotation.order = 'YZX';
      w.rotation.x = (-p.wheel * 11) / (32 * 0.368);
      w.rotation.y = w.position.z < 0 ? -turn * 0.19 : 0;
      w.rotation.z = chassis.rotation.z;
      w.position.x = -Math.sin(chassis.rotation.z) * 0.368;
      w.position.y = 0.368 * (0.25 + 0.75 * Math.cos(chassis.rotation.z));
    });
    flares.forEach((j) => {
      j.visible = !!(p.turbo || p.flash);
      j.scale.z = 0.7 + 0.2 * Math.cos(t * 48);
    });
    driver.visible = p.occupied !== false;
    if (driver.visible) pilot?.animate(p, t, dt, false);
  }
  return { root, animate, chassis, wheels, pilot };
}
