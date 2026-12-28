import { T, group, pi, shadow, angleTo, software } from './mesh.mjs';
import { employee, reach } from './furniture.mjs';
import { bell, mix } from './surface.mjs';

const ease = T.MathUtils.smoothstep;
const pulse = (u, a, b) => Math.sin(pi * ease(u, a, b));
const point = new T.Vector3();

// Keep the same face, hands, legs and outfit from the curb through the
// ride. On the road the whole rig inherits the car's sprung transform.
export function passenger(scene, style) {
  const g = group(scene),
    rig = {};
  const act = employee(g, 0, 0, style, 0, false, 'passenger', rig);
  const shade = shadow(g, 1.34, 1.18);
  return { g, act, rig, shade };
}

export function posePassenger(actor, car, side, r, calm) {
  const {
    g,
    shade,
    rig: { head, torso, legs, arms },
  } = actor;
  const u = r ? r.u : 1,
    sit = r ? r.sit : 1,
    scale = 0.98 - 0.235 * sit;
  g.scale.setScalar(scale);
  if (r) {
    g.position.set(r.x, r.y, r.z);
    g.rotation.y = r.yaw;
  } else {
    g.position.set(side * 0.344, 0.40255, 0.928);
    g.rotation.y = pi + side * 0.064;
  }
  shade.visible = !!r && u < 0.6;
  if (shade.visible) {
    shade.position.y = 0.026;
    shade.material.opacity = 0.61 * (1 - ease(u, 0.34, 0.6));
  }
  // Lower a shoulder to unlatch, duck past the door jamb, then turn
  // back to pull the door in. Delay the head a little on each change.
  const dip = calm ? 0 : pulse(u, 0.014, 0.355);
  const duck = calm ? 0 : pulse(u, 0.318, 0.692);
  const pull = calm ? 0 : pulse(u, 0.571, 0.946);
  const land = calm || !r ? 0 : bell(u - 0.739, 0.061);
  torso.rotation.x += 0.25 * dip + 0.375 * duck + 0.295 * pull + 0.086 * land;
  torso.rotation.z += side * (0.084 * dip - 0.13 * duck - 0.018 * pull);
  torso.position.y -= 0.061 * dip + 0.067 * duck + 0.04 * land;
  head.rotation.x += 0.132 * dip + 0.138 * pull - 0.21 * duck + 0.111 * land;
  head.rotation.y += side * (-0.29 * duck - 0.334 * pull);
  head.rotation.z += side * (-0.148 * dip + 0.058 * land);
  for (const { s, leg, shin } of legs) {
    // The leading foot steps over the sill first. The trailing foot
    // carries the weight until the hips clear the side of the car.
    // Both legs are hidden by the upholstered seat once the door closes.
    leg.visible = !software || u < 0.86;
    if (!leg.visible) continue;
    const lead = s === side;
    const step = lead ? pulse(u, 0.29, 0.595) : pulse(u, 0.447, 0.78);
    const foot = ease(u, lead ? 0.327 : 0.486, lead ? 0.66 : 0.785);
    leg.rotation.x += -1.21 * step - 1.376 * foot;
    shin.rotation.x += 0.94 * step + 1.36 * foot;
    leg.rotation.z = s * step * 0.266;
    leg.rotation.y = -side * step * 0.449;
  }
  for (const { s, arm, elbow } of arms) {
    const outer = s === -side;
    const brace = outer ? 0.12 : 0.715;
    arm.rotation.x -= 0.719 * sit + brace * duck;
    elbow.rotation.x -= 0.687 * sit + 0.592 * duck;
    if (!r || u <= 0 || u >= 1) continue;
    // Use the moving panel itself as the target, including on a narrow
    // kerb where its hinge can only open a fraction of the normal angle.
    const weight = outer
      ? ease(u, 0.185, 0.294) * (1 - ease(u, 0.804, 0.936))
      : ease(u, 0.004, 0.121) * (1 - ease(u, 0.24, 0.36));
    if (!weight) continue;
    const panel = car.doors[side].panel;
    point.set(side * (outer ? 0.49 : 0.88), outer ? 0.623 : 0.532, outer ? 0.42 : 0.342);
    torso.worldToLocal(panel.localToWorld(point)).sub(arm.position);
    reach(arm, elbow, point, weight);
  }
}

// Follow the door that is actually moving. Pull wider for a pair and
// keep the regular driving camera tracking underneath throughout the stop.
export function framePassengers(view, lens, aim, tight, clearance, dt) {
  const m = view.city,
    v = m.car;
  if (m.settings.reduced || m.mode !== 'car' || m.office || m.rideTalk.focus) {
    view.stopView = null;
    return;
  }
  const stop = m.pool.animation;
  if (stop) {
    if (view.stopView !== stop) {
      view.stopSweep = null;
      view.stopView = stop;
      view.stopHome = m.pool.stage === 'drop';
    }
    view.stopTail = 1;
  } else if ((view.stopTail -= dt * 1.47) <= 0) {
    view.stopView = null;
    return;
  }
  const a = view.stopView,
    r = a.riders[0];
  const pair = a.riders.length > 1;
  const close = ease(r.walk, 0.32, 1);
  const easeOut = a.enter || view.stopHome;
  const enterWeight =
    ease(a.t, 0, a.enter ? Math.min(1.26, r.walkTime + 0.26) : 0.65) *
    ease(a.duration - a.t, easeOut ? -0.68 : 0, easeOut ? 0.33 : Math.min(1.26, r.walkTime + 0.28));
  const f = stop ? enterWeight : ease(view.stopTail * 0.68, 0, 1.01) * Number(easeOut);
  const start = Math.atan2(lens.position.x - v.x, lens.position.z + v.z);
  const approachSide = r.path.points[0].x < 0 ? -1 : 1;
  const target = -v.yaw + (pair ? r.side * 0.19 : mix(approachSide * 0.18, r.side * 2.14, close));
  const arc = angleTo(start, target);
  if (view.stopSweep === null) view.stopSweep = arc;
  view.stopSweep += angleTo(view.stopSweep, arc);
  const angle = start + view.stopSweep * f;
  const dx = Math.sin(angle),
    dz = Math.cos(angle);
  const road = Math.hypot(lens.position.x - v.x, lens.position.z + v.z);
  const radius = mix(road, (pair ? 6.3 : 5.16) + tight * 1.56 + (1 - close) * (1.88 + 1.65 * tight), f);
  const height = mix(lens.position.y, (pair ? 3.54 : 2.46) + tight * 0.61 + 1.04 * (1 - close), f);
  let length = clearance(m.p, -dx, dz, radius, height);
  // The apartment entrance canopy projects beyond the collision wall.
  if (dz > 0 && v.z > -14.35 && v.z < -6.2) length = Math.min(length, Math.max(1.45, (14.35 + v.z) / dz));
  const short = 1 - length / radius;
  lens.position.set(v.x + dx * length, height + 3.2 * short, -v.z + dz * length);
  const follow = pair ? 0 : 0.48;
  const focus = 1 - (1 - f) ** 2;
  aim.x = mix(aim.x, v.x + (Math.cos(v.yaw) * r.x - Math.sin(v.yaw) * r.z) * follow, focus);
  aim.y = mix(aim.y, 0.911 + 0.135 * r.sit, focus);
  aim.z = mix(aim.z, -v.z - (-Math.sin(v.yaw) * r.x - Math.cos(v.yaw) * r.z) * follow, focus);
  lens.lookAt(aim);
  lens.fov = mix(lens.fov, (pair ? 45 : 38) + tight * 23 + short * 20 + 16 * (1 - close), f);
}
