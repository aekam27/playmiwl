import { T, ball, group, rounded, block, bar, ring, bake, pi, angleTo, clamp, damp } from './mesh.mjs';
import { mix, bell } from './surface.mjs';
import { artwork, prints } from './prints.mjs';
import { bed, world, local, facing } from '../house.mjs';
import { stops } from '../routine.mjs';
import { wingGrip } from './grip.mjs';

const smooth = T.MathUtils.smoothstep;
const washTurn = (f) => smooth(f, 0.31, 0.64);
export const bite = (f) => smooth(f, 0.06, 0.26) * (1 - smooth(f, 0.36, 0.46));
export const sip = (f) => smooth(f, 0.43, 0.62) * (1 - smooth(f, 0.7, 0.94));

// Exact solution for a damped spring over a render interval. The pass
// can swing past vertical and settle even if a laptop drops some frames.
export class Pendulum {
  angle = 0;
  rate = 0;
  step(target, dt) {
    const offset = this.angle - target;
    const v = (this.rate + 7 * offset) / 16;
    const c = Math.cos(16 * dt),
      s = Math.sin(16 * dt),
      decay = Math.exp(-7 * dt);
    this.angle = target + decay * (offset * c + v * s);
    this.rate = decay * (this.rate * c - (16 * offset + 7 * v) * s);
    return this.angle;
  }
}

function staffPass(bag) {
  const card = group(bag, 0, 0.585, 0.506);
  rounded(card, 0x103344, 0, -0.142, 0, 0.292, 0.256, 0.031, 0.015);
  block(card, 0xffecd0, 0, -0.151, 0.017, 0.256, 0.189, 0.009);
  block(card, 0x21b5a9, 0, -0.074, 0.024, 0.253, 0.042, 0.009);
  artwork(card, prints.graduate, -0.062, -0.16, 0.023, 0.11);
  block(card, 0x103344, 0.058, -0.123, 0.024, 0.092, 0.018, 0.008);
  for (let i = 0; i < 7; i++)
    block(card, 0x103344, 0.018 + i * 0.014, -0.19, 0.024, i % 2 ? 0.009 : 0.005, 0.061, 0.008);
  block(card, 0xffcb63, 0, -0.022, 0.021, 0.071, 0.054, 0.022, 'metal');
  bake(card, false);
  return card;
}

// The satchel sits on two straps. The badge and brass luggage fob are
// hinged independently so the front and rear views both show inertia.
export function workKit(owl) {
  const { body, gait } = owl;
  const bag = group(body);
  rounded(bag, 0x472930, 0, 0.514, -0.424, 0.64, 0.517, 0.25, 0.082);
  rounded(bag, 0xad542e, 0, 0.522, -0.519, 0.597, 0.447, 0.143, 0.055);
  rounded(bag, 0xd97e42, 0, 0.649, -0.589, 0.635, 0.21, 0.056, 0.024);
  for (const s of [-1, 1]) {
    rounded(bag, 0x713529, s * 0.202, 0.515, -0.607, 0.067, 0.308, 0.036, 0.017);
    block(bag, 0xffcf70, s * 0.202, 0.5, -0.633, 0.089, 0.076, 0.022, 'metal');
    block(bag, 0x421f21, s * 0.202, 0.5, -0.646, 0.054, 0.043, 0.009);
    block(bag, 0xffcf70, s * 0.202, 0.487, -0.653, 0.011, 0.043, 0.009, 'metal');
    bar(bag, 0x8a4130, [s * 0.209, 0.693, -0.435], [s * 0.383, 0.802, -0.114], 0.045, 0.044);
    bar(bag, 0x124c64, [s * 0.34, 0.771, 0.191], [s * 0.021, 0.585, 0.506], 0.026, 0.025);
  }
  for (let i = -6; i <= 6; i++) block(bag, 0xf0ae6e, i * 0.045, 0.574, -0.618, 0.027, 0.008, 0.005);
  const card = staffPass(bag);
  const fob = group(bag, 0, 0.594, -0.643);
  ring(fob, 0xe7ab54, 0, -0.046, 0, 0.044, 0.01, 'metal', 18);
  // Enamel owl with two raised brass eyes on the zipper pull.
  ball(fob, 0x103947, 0, -0.16, 0, 0.093, 0.099, 0.025);
  for (const s of [-1, 1]) {
    block(fob, 0x103947, 0.062 * s, -0.097, 0, 0.051, 0.079, 0.024).rotation.z = 0.35 * s;
    ring(fob, 0xffc163, 0.036 * s, -0.141, -0.022, 0.03, 0.009, 'light', 16);
  }
  block(fob, 0xffb93c, 0, -0.176, -0.026, 0.028, 0.028, 0.009, 'light').rotation.z = pi / 4;
  bake(fob, false);
  bake(bag);
  // A handful of drops follow the splash from the basin. Their coordinates
  // are relative to the body so this works in either apartment.
  const splash = group(body);
  const drops = Array.from({ length: 12 }, (_, i) => {
    const g = group(splash);
    ball(g, i % 3 ? 0x73ddf3 : 0xe3faff, 0, 0, 0, 0.036, 0.061, 0.035, 'light');
    return bake(g, false);
  });
  function dress(a, velocity) {
    const kind = a.motion?.kind,
      f = a.progress;
    const u = Math.sin(f * pi),
      stretch = kind === 'wake' ? Math.sin(Math.max(0, (f - 0.37) / 0.63) * pi) : 0;
    const comic = !a.city.settings.reduced;
    const theme = a.city.clock.today;
    const soggy = theme.context === 'tired' || theme.context === 'party';
    if (comic && kind === 'wash')
      velocity.expression = { squint: bell(f - 0.6, 0.105) * 0.9, wide: bell(f - 0.77, 0.085) };
    if (comic && kind === 'eat')
      velocity.expression = { wide: bell(f - 0.73, 0.08), squint: bell(f - 0.3, 0.077) * 0.82 };
    if (comic && kind === 'dress')
      velocity.expression = {
        doubt: bell(f - 0.7, 0.18),
        up: bell(f - 0.51, 0.12) - 0.95 * bell(f - 0.742, 0.084),
        squint: 0.86 * bell(f - 0.813, 0.035),
        wide: 0.56 * bell(f - 0.885, 0.037),
      };
    if (comic && kind === 'wake')
      velocity.expression = soggy
        ? { squint: 0.55 * bell(f - 0.78, 0.23) }
        : { squint: 0.84 * bell(f - 0.62, 0.1), wide: bell(f - 0.83, 0.08) };
    splash.visible = comic && kind === 'wash' && f > 0.23 && f < 0.87;
    if (splash.visible) {
      for (const [i, drop] of drops.entries()) {
        const v = (f - 0.23 - (i % 3) * 0.053 - Math.floor(i / 6) * 0.243) / 0.29;
        drop.visible = v >= 0 && v < 1;
        const side = i % 2 ? -1 : 1;
        drop.position.set(
          side * (0.17 + v * (0.63 + 0.13 * (i % 3))),
          1.024 + v * (2.83 + (i % 4) * 0.24 - 3.99 * v),
          0.434 + v * 0.35,
        );
        drop.rotation.z = -side * (v - 0.39) * 3.1;
      }
    }
    velocity.rest = a.closedEyes;
    if (velocity.peek) {
      velocity.rest *= 1 - 0.59 * velocity.peek;
      velocity.expression = { side: velocity.peek, wink: 1, doubt: 0.84 * velocity.peek };
    }
    velocity.stretch = stretch;
    velocity.groom = kind === 'wash' ? u * (0.83 + 0.17 * Math.sin(f * 28)) * (1 - 0.61 * washTurn(f)) : 0;
    velocity.change = kind === 'dress' ? u : 0;
    const dressed = !!(a.done & 2) || (kind === 'dress' && f > 0.48);
    velocity.casual = !!(a.sleeping > 0.21 || (a.city.atHome && a.city.clock.woke && !dressed));
    bag.visible = !!dressed && !velocity.casual;
    if (velocity.rest) velocity.tired = 0;
    if (comic && kind === 'dress' && bag.visible) {
      const land = bell(f - 0.673, 0.049);
      bag.position.y =
        0.44 * (1 - T.MathUtils.smoothstep(f, 0.48, 0.651)) - 0.079 * land + 0.082 * bell(f - 0.735, 0.05);
      bag.rotation.z = -0.345 * Math.sin((f - 0.48) * 19) * Math.exp(-7 * (f - 0.48));
    } else bag.position.y = bag.rotation.z = 0;
  }
  const swing = new Pendulum();
  let lastHeading,
    bank = 0,
    stop = 0;
  function follow(a, velocity, dt) {
    const heading = owl.root.rotation.y;
    const delta = lastHeading == null ? 0 : angleTo(lastHeading, heading);
    lastHeading = heading;
    if (velocity.reduced || !bag.visible) {
      bank = stop = swing.angle = swing.rate = 0;
      card.rotation.set(0, 0, 0);
      fob.rotation.set(0, 0, 0);
      return;
    }
    const walking = velocity.grounded && !a.motion && !a.city.transition;
    const run = walking ? Math.min(gait.speed / 6, 1) : 0;
    const yawRate = dt > 0 ? clamp(delta / (dt * 9), -1, 1) : 0;
    bank = damp(bank, run * yawRate, 13, dt);
    stop = damp(stop, walking ? Math.max(0, -gait.load) : 0, 19, dt);
    if (walking) {
      bag.position.y = 0.022 * gait.weight - 0.44 * gait.bounce + 0.042 * stop;
      bag.rotation.z = 0.055 * gait.swing - 0.032 * gait.support + 0.162 * bank;
    }
    const twist = swing.step(0.29 * gait.support - 0.71 * bank - 1.53 * bag.rotation.z, dt);
    const lift = 0.58 * stop + 0.12 * gait.bounce + 0.132 * run;
    card.rotation.set(-lift, 0.23 * twist, twist, 'ZXY');
    fob.rotation.set(0.12 + 0.59 * lift, -0.43 * twist, -0.84 * twist, 'ZXY');
    // Throw the outside wing out on a hard pivot. Only move the rig,
    // leaving travel, the grounded feet and the camera on their usual path.
    if (walking && !a.city.desk.active && !a.city.lunch.active) {
      owl.body.rotation.z -= 0.082 * bank;
      owl.face.neck.rotation.z += 0.066 * bank;
      owl.face.frames.position.y -= 0.052 * stop;
      for (const { s, lift } of owl.limbs)
        lift.shoulder.rotation.z += 0.62 * Math.max(0, -s * bank) + 0.32 * stop;
    }
  }
  return { dress, follow, bag };
}

export function atStation(m, view, velocity) {
  const a = m.routine,
    kind = a.motion?.kind,
    f = a.progress,
    front = facing(m.residence);
  if (a.sleeping || kind === 'wake' || kind === 'sleep') view.face = front;
  else if (kind === 'wash') view.face = pi - front - 0.077 + 2.697 * washTurn(f) + 0.081 * Math.cos(f * 21);
  else if (kind === 'dress') view.face = pi - front + Math.PI * T.MathUtils.smoothstep(f, 0.19, 0.79);
  else if (kind === 'eat') view.face = front + 1.12 - 1.42 * (bite(f) + sip(f));
  else if (!m.settings.reduced && !a.busy && velocity) {
    const point = stops[a.next]?.point;
    if (!point) return;
    const goal = world(m.residence, ...point);
    const x = goal.x - m.p.x,
      z = m.p.z - goal.z;
    const bearing = angleTo(view.face, Math.atan2(x, z));
    if (Math.abs(bearing) < 1.85 && Math.hypot(x, z) > 0.42)
      velocity.attention = T.MathUtils.clamp(bearing * 1.48, -1, 1);
  }
}

const reach = wingGrip();
// The glasses slip when the bag lands. Keep the same feather touching
// the outside rim through the push, even as the head turns and tilts.
export function straightenGlasses(owl, f, strength = 1) {
  if (f <= 0 || f >= 1 || strength <= 0) return;
  const grip = smooth(f, 0.19, 0.445) * (1 - smooth(f, 0.64, 0.955)) * strength;
  const slip = smooth(f, 0.02, 0.34) * (1 - smooth(f, 0.46, 0.635)) * strength;
  const lift = bell(f - 0.637, 0.059) * strength;
  const { frames, neck, jaw, tuft } = owl.face;
  frames.position.y += -0.081 * slip + 0.026 * lift;
  neck.rotation.x += 0.146 * slip - 0.146 * lift;
  neck.rotation.z += 0.12 * grip;
  jaw.rotation.x += 0.24 * slip;
  tuft.rotation.x += 0.23 * lift;
  const arm = owl.limbs[0];
  reach(arm.lift, frames, 0.368 * arm.s, -0.048, grip, 0.506);
}

export function onMattress(m, rig, owl, shade) {
  const a = m.routine,
    k = a.sleeping;
  owl.root.rotation.order = 'YXZ';
  owl.root.rotation.x = 0;
  if (owl.alarm) {
    const { recoil, peek, kick } = owl.alarm;
    owl.face.neck.rotation.y += 0.51 * peek;
    owl.face.neck.rotation.x += 0.16 * recoil - 0.12 * peek;
    owl.face.neck.rotation.z -= 0.181 * peek + 0.09 * recoil;
    owl.face.tuft.rotation.x += 0.26 * kick;
    owl.face.jaw.rotation.x += 0.19 * recoil;
    owl.body.position.y += 0.054 * recoil;
  }
  if (m.atHome && a.motion && !m.settings.reduced) {
    const f = a.progress,
      kind = a.motion.kind;
    const context = m.clock.today.context;
    const sleepy = context === 'tired' || context === 'party';
    // After a night out he nods off a second time. Cold water produces
    // a delayed double take and the first sip finally wakes him up.
    const nod = kind === 'wake' && sleepy ? bell(f - 0.789, 0.078) : 0;
    const chill = sleepy ? 0.43 * bell(f - 0.795, 0.043) : 0;
    const cold = kind === 'wash' ? bell(f - 0.615, 0.147) + chill : 0;
    // Catch his own eye above the basin before ducking into the splash.
    const peek = kind === 'wash' ? smooth(f, 0.03, 0.17) * (1 - smooth(f, 0.33, 0.465)) : 0;
    const weight = kind === 'dress' ? bell(f - 0.68, 0.061) : 0;
    const hot = kind === 'eat' ? bell(f - 0.737, 0.069) * (sleepy ? 1.39 : 1) : 0;
    const crunch = kind === 'eat' ? bell(f - 0.269, 0.036) + 0.8 * bell(f - 0.35, 0.031) : 0;
    const yawn = kind === 'wake' ? bell(f - 0.62, 0.119) : 0;
    const strut = kind === 'dress' && context === 'party' ? Math.sin(f * 35) * bell(f - 0.72, 0.19) : 0;
    owl.body.rotation.x += 0.32 * nod;
    owl.body.rotation.z += 0.22 * strut;
    owl.face.neck.rotation.x += 0.5 * nod - 0.76 * peek;
    owl.face.neck.rotation.y += strut * 0.37;
    const bounce = kind === 'dress' ? bell(f - 0.525, 0.085) : 0;
    const startled = cold + hot;
    owl.face.neck.rotation.z += cold * 0.38 * Math.sin(f * 51) - 0.139 * hot;
    owl.face.neck.rotation.x += weight * 0.26 - hot * 0.274 - 0.22 * yawn + 0.13 * crunch;
    // The frames land just behind his eyes opening, then settle on the bridge.
    const slide = kind === 'wake' ? 0.154 * (1 - smooth(f, 0.12, 0.224)) - 0.046 * bell(f - 0.247, 0.03) : 0;
    owl.face.frames.position.y = 0.116 * startled + slide;
    owl.face.jaw.rotation.x += 0.67 * hot + 0.3 * cold + 0.83 * yawn + 0.54 * crunch;
    owl.face.tuft.rotation.x += 0.33 * startled;
    owl.body.rotation.z += weight * 0.157 + 0.081 * Math.sin(35 * f) * hot;
    rig.position.y += 0.217 * bounce + 0.197 * hot - 0.07 * weight;
    for (const { s, leg, lift } of owl.limbs) {
      leg.rotation.x += s * 0.64 * (bounce + hot);
      lift.shoulder.rotation.z += 0.79 * (hot + weight) + Math.max(0, s * strut) * 1.3;
    }
    if (kind === 'dress') straightenGlasses(owl, (f - 0.56) / 0.429);
  }
  if (!k) return;
  const q = world(m.residence, bed.x, 5.45);
  const arc = Math.sin(pi * k);
  const rest = T.MathUtils.smoothstep(k, 0.45, 1);
  rig.position.x = mix(m.p.x, q.x, k);
  rig.position.y = 1.21 * k + arc * 0.67 + 0.019 * Math.sin(m.time * 2.87) * k;
  rig.position.z = -mix(m.p.z, q.z, k);
  owl.root.rotation.y = facing(m.residence);
  owl.root.rotation.x = -1.088 * rest;
  shade.position.set(
    rig.position.x,
    mix(0.095, 1.231, rest),
    rig.position.z - 0.37 * k * m.residence.direction,
  );
  shade.material.opacity = 0.53 - 0.37 * arc;
}

// Camera anchors use the same local axes as the furniture. The small
// home and the waterfront house face opposite sides of the street.
export function frameRoom(m, lens, aim, follow, roomView, tight, x, y, z) {
  const a = m.routine,
    d = m.residence,
    q = local(m.p, d);
  const k = a.sleeping;
  const close = follow(
    'closeHome',
    !m.settings.reduced && a.motion && ['dress', 'wash', 'eat'].includes(a.motion.kind)
      ? smooth(a.progress, 0, 0.23) * (1 - smooth(a.progress, 0.8, 1))
      : 0,
  );
  const portrait = tight * 1.32;
  // Look partway down the aisle. Keep the ring and Miwl together on a
  // narrow screen without rotating the camera or changing the walking axes.
  const next = m.atHome && !a.motion && !a.inBed && stops[a.next]?.point;
  const pan = follow('homePan', next ? T.MathUtils.clamp(next[0] - q.x, -4, 4) * tight * 0.38 : 0);
  const lead = follow('homeLead', next ? T.MathUtils.clamp(next[1] - q.z, -3, 2) * 0.39 : 0);
  const track = world(d, q.x * (0.64 + 0.24 * tight) + pan, q.z + lead - (6.62 + portrait));
  const target = world(d, q.x * (0.71 + 0.26 * tight) + pan, q.z + 0.61 + lead);
  const bedside = world(d, -2.59, 3.36 - portrait * 1.17);
  const focus = world(d, bed.x + 0.39 + 0.62 * tight, 6.48);
  const side = a.motion?.kind === 'eat' ? -1.95 : -2.16;
  const closePos = world(d, q.x + side, q.z - 2.92 - portrait * 0.43);
  const closeAim = world(d, q.x + 0.19, q.z + 0.16);
  const blend = (from, base, near, sleep) => mix(from, mix(mix(base, near, close), sleep, k), roomView);
  lens.position.set(
    blend(x, track.x, closePos.x, bedside.x),
    blend(y, 5.75 + 0.53 * portrait, 2.24, 3.83 + 0.61 * portrait),
    blend(z, -track.z, -closePos.z, -bedside.z),
  );
  aim.set(
    blend(aim.x, target.x, closeAim.x, focus.x),
    blend(aim.y, 1.02, 1, 1.694),
    blend(aim.z, -target.z, -closeAim.z, -focus.z),
  );
}
