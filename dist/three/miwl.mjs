import { group, ball, bake, pi, damp, angleTo, clamp, buildStep } from './mesh.mjs';
import { sides, form } from './cast.mjs';
import { Plumes, plumage, wing, foot, dressing } from './plumage.mjs';
import { scarf } from './scarf.mjs';
import { owlet } from './owlet.mjs';
import { Gait } from './gait.mjs';
import { bell } from './surface.mjs';

// The driver has fixed points of contact in the chassis coordinate system.
// Its head and scarf can move while the feather tips curl around the grips.
export function grip(parent, bike) {
  for (const s of sides) {
    if (bike) {
      form(
        parent,
        0xf27715,
        [
          [s * 0.184, 0.982, 0.098],
          [s * 0.293, 0.851, 0.042],
          [s * 0.306, 0.652, 0.082],
          [s * 0.306, 0.551, 0.094],
        ],
        [0.134, 0.123, 0.093, 0.073],
      );
      const boot = foot(parent);
      boot.position.set(s * 0.305, 0.563, 0.085);
      boot.rotation.y = pi;
      boot.scale.setScalar(0.813);
    }
    const wrist = bike ? [0.376, 1.177, -0.446] : [0.281, 0.827, -0.281];
    const [x, y, z] = wrist;
    const shoulder = bike ? [0.272, 1.17, 0.117] : [0.313, 0.835, 0.101];
    form(
      parent,
      0xf07c1a,
      [
        [s * shoulder[0], shoulder[1], shoulder[2]],
        [s * (x + 0.034), y + 0.026, z * 0.461],
        [s * x, y + 0.037, z],
      ],
      [0.125, 0.134, 0.083],
    );
    const sleeve = new Plumes();
    for (let j = -2; j <= 2; j++) {
      const a = x + j * 0.035;
      sleeve.add(
        j % 2 ? 0xff9221 : 0xffac38,
        [1, 0, 0],
        [
          [s * (a - 0.046), shoulder[1], shoulder[2]],
          [s * a, y + 0.135 - 0.007 * j * j, z * 0.315],
          [s * a, y + 0.112, z + 0.024],
          [s * a, y + 0.067, z - 0.048],
          [s * a, y - 0.026, z - 0.06],
        ],
        0.047,
        0.043,
        false,
        12,
      );
      sleeve.add(
        0xff871b,
        [0, 1, 0],
        [
          [s * x, y, z + 0.026],
          [s * (x + 0.116), y + j * 0.044, z * 0.449],
          [s * (x + 0.139), y + j * 0.037, z * 0.117],
          [s * (x + 0.109), y + j * 0.04, 0.092],
        ],
        0.053,
        0.029,
        false,
        8,
      );
    }
    sleeve.build(parent);
    if (s === 1) {
      const pad = dressing(parent);
      pad.rotation.set(-0.523, 1.277, -0.296);
      pad.scale.setScalar(0.784);
      pad.position.set(x + 0.153, y + 0.013, z * 0.39);
    }
  }
}

// Local +Z is Miwl's nose. The pose depends on the simulation and never on
// the camera, so rotating past a cheek cannot mirror the owl or his bandage.
export function owl(parent, pilot = false, helmet = pilot) {
  return buildStep(buildOwl(parent, pilot, helmet), true);
}
export function* buildOwl(parent, pilot = false, helmet = pilot) {
  const root = group(parent),
    body = group(root);
  ball(body, 0xef7417, 0, 0.482, 0, 0.436, 0.344, 0.414);
  plumage(body, false);
  const face = yield* owlet(body, helmet);
  yield;
  const collar = group(body),
    wrap = scarf(collar);
  const limbs = pilot ? [] : sides.map((s) => ({ s, leg: foot(root), lift: wing(body, s) }));
  const gait = new Gait();
  bake(body);
  let wingPhase = 0,
    pitch = 0,
    roll = 0;
  let heading = pilot ? pi : 0.604,
    pace = 0,
    open = 0,
    flapTime = 0;
  let crouch = 0,
    impact = 0,
    brace = 0,
    landTime = 1,
    effort = 0,
    sweep = 0,
    drop = 0,
    bank = 0,
    wasAir = false,
    wind = 0;
  function animate(p, t, dt, waiting, battle = false, focus = pi) {
    const dash = p.dash ? Math.sin(pi * p.dash) : 0;
    const vx = (p.vx || 0) + (p.dashX || 0) * dash * 440,
      vs = (p.vs || 0) + (p.dashSide || 0) * dash * 440,
      vy = p.vy || 0;
    const speed = Math.hypot(vx, vs);
    const glide = !!p.glide;
    const calm = !!p.reduced;
    const slant = clamp(vs / 240, -1, 1);
    const air = !pilot && !p.grounded;
    const target =
      p.heading ??
      (glide
        ? pi - (p.glideYaw || 0) - 0.385 * slant
        : pilot
          ? pi
          : waiting
            ? battle
              ? pi
              : 0.604
            : speed > 4
              ? Math.atan2(vs, -vx)
              : battle
                ? focus
                : heading);
    const turn = angleTo(heading, target);
    heading = waiting || p.align ? target : heading + turn * (1 - Math.exp(-dt * 13));
    root.rotation.y = heading;

    if (!air && wasAir) {
      landTime = 0;
      impact = calm ? 0 : clamp(0.21 + Math.max(0, drop) / 465, 0.21, 1);
    }
    if (air && (!wasAir || vy < drop - 130)) {
      flapTime = 0;
      wingPhase = 1.42;
      impact = 0;
    }
    wasAir = air;
    drop = vy;
    flapTime += dt;
    landTime += dt;
    const distance = p.travel ?? (speed * dt) / 32;
    gait.update(distance, p.travelTime ?? dt, !pilot && !air, calm);
    const run = clamp(gait.speed / 6.7, 0, 1);
    pace = damp(pace, run, air ? 21 : 15, dt);
    open = damp(open, air ? 1 : 0.51 * dash, air || dash ? 17 : 12, dt);
    pitch = damp(pitch, air ? clamp(vy / 485, -1, 1) : 0, 10, dt);
    roll = damp(roll, air ? (glide ? 0.78 : 0.42) * slant : 0, 9, dt);
    const power = glide
      ? clamp(0.19 + Math.min(1, flapTime * 2) * 0.12 - pitch * 0.64 + (p.turbo ? 0.28 : 0), 0, 1)
      : 0;
    effort = damp(effort, power, 7, dt);
    wingPhase += dt * (glide ? 6.2 + 5.3 * effort : 8);
    // Bank into the turn. Heading east in a straight line is not a turn.
    const corner = pilot ? (p.steer || 0) * clamp(speed / 185, 0, 1) : glide ? slant : turn * 0.62;
    bank = damp(bank, clamp(corner, -1, 1), 10, dt);
    // Foot contact, compression and rebound are separate beats. This
    // envelope also plays at 30 Hz without a fixed number of frames.
    const contact = landTime * 19;
    crouch = impact * contact * Math.exp(1 - contact);
    // Bring the feet forward before touching a roof or the ground. Use
    // descent speed so a dive starts flaring higher than a short jump.
    const untilGround = air && vy > 8 && p.altitude != null ? (p.altitude * 32) / vy : Infinity;
    brace = damp(brace, calm ? 0 : clamp((0.34 - untilGround) / 0.23, 0, 1), 19, dt);
    const spring = impact * Math.sin(landTime * 26) * Math.exp(-landTime * 9);
    wind = damp(wind, Math.max(clamp(speed / (pilot ? 550 : 232), 0, 1), open * 0.83), 9, dt);
    const step = gait.swing;
    const push = calm ? 0 : gait.load * (1 - open);
    // First stroke is a lift. Subsequent upstrokes fold at the wrist.
    const beat = glide
      ? Math.sin(wingPhase) * (0.17 + 0.64 * effort + 0.48 * Math.exp(-flapTime * 4.5))
      : p.soaring
        ? 0.76 * Math.sin(t * 8 + pi)
        : Math.sin(flapTime * 15.72 - 0.84) * (0.197 + 0.985 * Math.exp(-flapTime * 3.8)) -
          0.111 * clamp(vy / 542, -1, 1);
    sweep = damp(sweep, beat, 17, dt);
    const breath = 0.012 * Math.sin(t * 3.26);
    const bounce = calm ? gait.bounce * 0.42 : gait.bounce;
    const lift = glide && !calm ? -0.093 * sweep * open : 0;
    body.position.y = breath + bounce + lift - 0.078 * crouch - 0.081 * spring - 0.03 * Math.abs(push);
    body.position.x = -0.034 * gait.support * (1 - open);
    body.rotation.order = 'ZXY';
    body.rotation.set(
      0.247 * dash +
        0.114 * pace +
        0.114 * push +
        (glide ? 0.29 : 0.164) * open +
        0.23 * pitch -
        0.24 * brace +
        0.072 * crouch +
        (pilot ? 0.073 : 0),
      -0.087 * step * pace,
      0.068 * gait.support - (pilot ? -0.08 : 0.144) * bank + roll,
    );
    body.scale.set(1 + crouch * 0.054, 1 - 0.039 * crouch + 0.004 * Math.sin(t * 3.26), 1 + crouch * 0.04);
    const look =
      p.attention ??
      (waiting
        ? 0.261 * Math.sin(t * 1.147)
        : clamp(turn * 0.54, -0.64, 0.64) - (pilot || glide ? 0.53 : 0.12) * bank);
    const tilt = air ? clamp(-vy / 532, -1, 1) : waiting ? 0.285 * Math.sin(t * 1.56) : 0;
    const hello = pilot && !calm && p.greeting;
    const wink = hello ? bell(hello - 0.81, 0.067) : 0;
    face.pose(
      t,
      dt,
      p.glance ? look + p.glance : look,
      tilt,
      pace,
      beat * open,
      crouch,
      p.tired,
      p.rest,
      hello ? { wink, side: 0.6 * hello, wide: bell(hello - 0.62, 0.115) } : p.expression,
      calm,
    );
    if (!calm) {
      face.neck.position.y = 0.944 - 0.49 * bounce - 0.037 * spring;
      face.neck.rotation.z -= 0.046 * gait.support + roll * 0.36;
      face.neck.rotation.x += -0.069 * push + 0.09 * spring + 0.18 * brace;
      face.frames.position.y += 0.026 * push - 0.024 * spring;
      face.tuft.rotation.x += 0.29 * spring - 0.135 * push;
    } else face.neck.position.y = 0.944;
    if (pilot && !calm) {
      // The hands stay on the grips. Look through a bend, keeping the
      // eyes closer to level as the bike leans over underneath the rider.
      const tuck = p.bike ? clamp(speed / 570, 0, 1) : 0;
      body.rotation.x += 0.23 * tuck;
      body.position.y -= 0.045 * tuck;
      face.neck.rotation.x -= 0.19 * tuck;
      face.neck.rotation.z -= (p.bike ? 0.32 : 0.065) * bank;
      face.neck.rotation.y -= 0.16 * bank;
    }
    if (hello) {
      const peek = hello * hello;
      face.neck.rotation.y += 0.48 * peek + 0.33 * Math.sin(pi * hello);
      face.neck.rotation.z -= 0.088 * peek + 0.13 * wink;
      face.neck.rotation.x += 0.115 * wink;
      face.jaw.rotation.x += 0.23 * peek + Math.sin(pi * peek) * 0.43;
      face.frames.position.y += 0.05 * bell(hello - 0.68, 0.101);
    }
    if (pilot && (p.checkMirror || p.recoil)) {
      const lookBack = p.checkMirror || 0,
        load = p.recoil || 0;
      body.rotation.x += 0.17 * load;
      body.rotation.y += 0.19 * lookBack;
      face.neck.rotation.y += 0.88 * lookBack;
      face.neck.rotation.z -= 0.17 * lookBack;
      face.neck.rotation.x += load * 0.22 - 0.17 * lookBack;
      face.jaw.rotation.x += 0.35 * lookBack;
      face.frames.position.y += load * 0.043;
    }
    collar.visible = !p.casual;
    if (p.groom) body.rotation.x += p.groom * 0.28;
    if (p.stretch) body.rotation.x -= p.stretch * 0.168;
    wrap(dt, wind, bank, pace, p.tucked);

    const fold = air || dash || p.altitude == null ? open * (1 - brace) : 0;
    for (const { s, leg, lift } of limbs) {
      gait.foot(leg, s, fold, crouch);
      lift.animate(open, pace, step, beat, bank, dt);
      if (!calm) {
        leg.position.z += 0.098 * brace;
        leg.rotation.x -= 0.15 * brace;
        lift.shoulder.rotation.z += 0.43 * brace + 0.45 * crouch + 0.31 * Math.max(-push, 0);
        lift.shoulder.rotation.x += 0.33 * step * s * pace;
        lift.hand.rotation.z += 0.17 * spring;
      }
      if (p.stretch || p.groom || p.change) {
        const arms = p.stretch || p.groom || p.change;
        lift.shoulder.rotation.z += (p.stretch ? 2.41 : p.change ? 1.45 : 1.76) * arms;
        lift.shoulder.rotation.y -= p.groom ? 1.97 * arms : 0;
        lift.hand.rotation.z += p.groom ? 1.55 * arms : 0;
        lift.hand.scale.x += arms * (p.groom ? 0.04 : 0.32);
      } else if (p.boxing || p.sip) {
        const arm = s === 1 ? p.jab || 0 : 0,
          guard = p.guard || 0;
        lift.shoulder.rotation.z = -0.72 + 0.74 * arm + 0.73 * guard;
        lift.shoulder.rotation.y = -1.36 - 0.31 * guard;
        lift.hand.rotation.z = 0.89 + 0.23 * guard - 0.9 * arm;
        lift.hand.rotation.y = -0.32 + 0.32 * arm;
        lift.wrist.rotation.y = 0;
        lift.hand.scale.x = 0.74 + 0.26 * arm;
        if (p.sip && s === 1) lift.shoulder.rotation.z = -0.68 + 0.6 * p.sip;
      } else if (p.dance) {
        const phase = p.dance;
        lift.shoulder.rotation.z = 0.05 + 0.7 * Math.sin(phase + s);
        lift.hand.rotation.z = 0.26 * Math.cos(phase + s);
        lift.hand.scale.x = 0.84;
        leg.position.y += 0.135 * Math.max(0, s * Math.sin(phase));
        leg.position.x += 0.053 * Math.cos(phase);
        body.rotation.z = 0.135 * Math.cos(phase);
      }
    }
  }
  return { root, body, head: face.head, animate, tips: limbs.map((l) => l.lift.tip), face, limbs, gait };
}
