import { T, pi, group, block, bake, angleTo, damp, software } from './mesh.mjs';
import { chair } from './furniture.mjs';
import { mix } from './surface.mjs';

const ease = T.MathUtils.smoothstep;
const pulse = (t, a, b) => Math.sin(pi * ease(t, a, b));

// The open end of a pod is a hot desk. A chair and laptop are shared
// between floors, and only built if a visitor actually needs them.
function hotDesk(scene) {
  const g = group(scene);
  const stool = chair(g, 0, 0, pi, 0x2a626a);
  stool.scale.setScalar(0.9);
  const pc = group(g, 0, 1.045, -1.014);
  block(pc, 0x283447, 0, 0, 0, 0.755, 0.045, 0.474);
  block(pc, 0x516e86, 0, 0.026, 0.043, 0.637, 0.009, 0.212);
  const lid = group(pc, 0, 0.229, -0.248);
  lid.rotation.x = -0.13;
  block(lid, 0x12243b, 0, 0, 0, 0.75, 0.453, 0.034);
  block(lid, 0x227084, 0, 0, 0.02, 0.684, 0.384, 0.006, 'light');
  for (let j = 0; j < 4; j++)
    block(
      lid,
      j % 2 ? 0xffcb76 : 0xb9fbef,
      -0.12 + 0.03 * j,
      0.117 - 0.073 * j,
      0.024,
      0.28 + 0.06 * j,
      0.018,
      0.006,
      'light',
    );
  bake(lid, false);
  bake(pc, false);
  return { g, stool };
}

function poseCommuter(actor, a, room, t, calm, turn) {
  const {
    g,
    act,
    shade,
    rig: { torso, head, legs, arms },
  } = actor;
  const b = room.site;
  const seat = a.seat;
  const clock = a.ride?.clock ?? 0;
  const height = a.ride ? room.height : room.arrival.upstairs ? 1 : 0;
  const look = calm ? 0 : pulse(clock, 1.09, 2.79);
  const nod = calm ? 0 : pulse(clock, 1.71 + 0.145 * a.seatKey, 2.16 + 0.145 * a.seatKey);
  const settle = calm ? 0 : pulse(a.progress, 0.12, 0.92);
  const reach = calm ? 0 : pulse(clock, 1.25 + 0.24 * a.seatKey, 2.46 + 0.21 * a.seatKey);
  const wave =
    calm || !room.arrival.upstairs ? 0 : pulse(room.arrival.floorTime, a.delay ?? 0, (a.delay ?? 0) + 0.82);
  const talking = room.chat === a;
  const whisper = room.arrival.city.life.bubble?.actor;
  const speaking = whisper?.staffId === a.id;
  const time = t + 0.46 * a.id;
  const typing = calm || talking ? 0 : ease(a.progress, 0.6, 1) * (0.68 + 0.32 * Math.cos(time * 3.1));
  const gaze = turn * 0.19 - a.lane * 0.16 * look + a.lane * 0.24 * wave;
  g.position.set(b.x + a.x, b.level * height + 0.044 + 0.34 * seat, -b.z - a.z);
  g.rotation.set(0, a.yaw + 0.76 * turn, 0);
  g.scale.setScalar(0.98);
  shade.visible = seat < 0.99;
  shade.position.y = 0.026;
  shade.material.opacity = 0.61 * (1 - seat);
  act(
    t,
    false,
    {
      motion: calm ? 0 : a.motion,
      steps: a.steps,
      turn: gaze,
      gaze: gaze * 1.44,
      raise: wave * (a.lane < 0 ? 0.79 + 0.11 * Math.sin(t * 13) : 0.19),
      mood: 0.48 + 0.3 * look,
      reduced: calm,
      speaking,
      line: speaking ? whisper : null,
      gesture: speaking ? 0.55 : 0,
      impact: a.impact,
      braced: a.seat > 0,
      shock: a.impact?.shock,
      ...(talking ? room.chatPose : null),
    },
    undefined,
    a.desk && !talking && Math.abs(turn) < 0.05 && room.p.z < a.z - 0.85,
  );
  // A glance at the indicator, a slightly delayed nod and a sleeve
  // adjustment. The feet stay on the cabin floor as the lift brakes.
  head.rotation.x +=
    -0.115 * look + 0.203 * nod + 0.097 * seat + 0.095 * settle + (a.lane > 0 ? 0.183 * wave : 0);
  torso.rotation.x += 0.14 * settle + 0.07 * typing + 0.047 * nod;
  torso.position.y -= 0.075 * settle;
  torso.position.z += 0.119 * seat;
  for (const { s, leg, shin } of legs) {
    leg.visible = !(software && a.desk);
    leg.rotation.z = leg.rotation.y = 0;
    if (seat) {
      leg.rotation.x = mix(leg.rotation.x, -1.25, seat);
      shin.rotation.x = mix(shin.rotation.x, 1.23, seat);
      leg.rotation.z = s * 0.077 * seat;
    }
  }
  for (const { s, arm, elbow } of arms) {
    if (reach) {
      arm.rotation.x -= reach * (s === a.lane ? 0.34 : 0.79);
      arm.rotation.y -= s * reach * 0.58;
      elbow.rotation.x -= reach * (s === a.lane ? 1.8 : 0.73);
    }
    if (seat && !talking) {
      arm.rotation.x = mix(arm.rotation.x, -0.82 - 0.19 * typing, seat);
      elbow.rotation.x = mix(
        elbow.rotation.x,
        -0.94 + 0.132 * typing * Math.sin(time * 18 + (s * pi) / 2),
        seat,
      );
    }
  }
}

export function arrivingCrew(scene) {
  const desks = [];
  const turns = [0, 0];
  let last = 0;
  return (arrival, m, t, pose, lens) => {
    for (const item of desks) if (item) item.g.visible = false;
    if (!arrival || m.after.game) return;
    const { room, site: b, upstairs, walkers } = arrival;
    if (
      upstairs &&
      (m.office !== room || !room.upper || room.atLunch || room.seated || room.projecting || room.p.z > 32)
    )
      return;
    const dt = Math.max(0, t - last);
    last = t;
    for (let i = 0; i < walkers.length; i++) {
      const a = walkers[i],
        dest = a.place;
      if (
        room.chat?.place &&
        room.chat !== a &&
        Math.hypot(lens.position.x - b.x - a.x, lens.position.z + b.z + a.z) <
          (lens.aspect < 0.9 ? 7.2 : 4.55)
      )
        continue;
      const face = room.chat === a ? angleTo(pi, Math.atan2(room.p.x - a.x, a.z - room.p.z)) : 0;
      const turn = (turns[i] = m.settings.reduced ? face : damp(turns[i], face, 8, dt));
      if (dest.guest) {
        const { g, stool } = (desks[i] ??= hotDesk(scene));
        g.visible = upstairs || (!!a.ride && room.height > 0.68);
        if (g.visible) {
          g.position.set(b.x + dest.x, b.level, -b.z - dest.z);
          stool.rotation.y = pi + a.side * 1.25 * (1 - a.seat) + turn * 0.76;
          stool.position.z = 0.08 + 0.208 * (1 - a.seat);
        }
      }
      poseCommuter(pose(a.style, a.seatKey, false), a, room, t, m.settings.reduced, turn);
    }
  };
}

// Let everyone fit through the same doors, even on portrait screens.
// The wide shot releases as soon as the player walks down the aisle.
export function frameArrival(room, lens, aim) {
  const group = room.arrival;
  if (room.chat || room.reduced || room.atLunch || room.seated || room.presenting || group.floorTime > 3.42)
    return;
  const ride = room.ride;
  const t = ride?.up ? ride.clock : 0;
  const lift = ease(t, 0.46, 1.27) * (1 - ease(t, 2.55, 3.56));
  const office =
    (ride?.up ? ease(t, 2.87, 3.88) : room.upper && !ride && group.upstairs ? 1 : 0) *
    (1 - ease(group.floorTime, 2.34, 3.42)) *
    (1 - ease(room.p.z, 18, 21)) *
    (1 - ease(Math.abs(room.p.x), 0.36, 1.94));
  if (!lift && !office) return;
  const b = room.site;
  function shot(weight, height, z, targetY, targetZ, fov) {
    const y = b.level * room.height;
    lens.position.x = mix(lens.position.x, b.x, weight);
    lens.position.y = mix(lens.position.y, y + height, weight);
    lens.position.z = mix(lens.position.z, -b.z - z, weight);
    aim.x = mix(aim.x, b.x, weight);
    aim.y = mix(aim.y, y + targetY, weight);
    aim.z = mix(aim.z, -b.z - targetZ, weight);
    lens.fov = mix(lens.fov, fov, weight);
  }
  const portrait = 1 - ease(lens.aspect, 0.47, 1.32);
  if (lift) shot(lift, 1.9, 10.06, 0.97, 13.68, 43 + 54 * portrait);
  if (office) shot(office, 4.93 + portrait, 13.86 - portrait, 0.93, 19.36, 53 + 51 * portrait);
  lens.lookAt(aim);
}
