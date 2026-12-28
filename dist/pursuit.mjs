import { footprint, trafficSize } from './road-contact.mjs';

export const decisionTime = 3.5;
export const escapeGap = 46;
export const breakTime = 1.5;
export const catchTime = 1.6;
const catchGap = 10.5;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const bounded = (v, max) => (Number.isFinite(v) ? clamp(v, 0, max) : 0);
const pose = ({ x, z, yaw }) => ({ x, z, yaw });
const valid = (v) => v && [v.x, v.z, v.yaw].every(Number.isFinite);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Keep a short breadcrumb trail even before dispatch so a unit joining
// the pursuit just after a turn can take the same intersection.
export function trace(path, ride) {
  const last = path.at(-1);
  if (last && distance(last, ride) < 1.2) return;
  if (last && distance(last, ride) > 6) path.length = 0;
  path.push(pose(ride));
  if (path.length > 80) path.shift();
}

function dispatch(m, path) {
  const size = trafficSize('patrol');
  const v = m.ride;
  const speed = clamp(Math.abs(m.speed) - 1, 12, 32);
  function place(p, i) {
    if (distance(p, v) < 12 || m.rideBlocked(p, size)) return;
    path.splice(0, i);
    return { ...size, ...pose(p), speed };
  }
  for (let i = path.length - 1; i >= 0; --i) {
    if (distance(path[i], v) < 18) continue;
    const unit = place(path[i], i + 1);
    if (unit) return unit;
    if (distance(path[i], v) > 25) break;
  }
  // The saved game may have no trail, or traffic may occupy it.
  for (const gap of [18, 15, 23, 12, 28]) {
    for (const offset of [0, 0.18, -0.18, 0.35, -0.35, 0.75, -0.75, 1.57, -1.57, Math.PI]) {
      const yaw = v.yaw + offset;
      const unit = place({ x: v.x - gap * Math.sin(yaw), z: v.z - gap * Math.cos(yaw), yaw }, path.length);
      if (unit) return unit;
    }
  }
}

// Pursuit runs in world coordinates, in the same fixed steps as the rider.
// Aim a few metres down the driven path, slowing for bends and traffic.
function follow(m, chase, dt) {
  const { unit: u, path } = chase;
  trace(path, m.ride);
  const gap = distance(u, m.ride);
  const look = Math.min(6, 2.8 + u.speed * 0.1);
  while (path.length && distance(u, path[0]) < look) path.shift();
  const target = path[0] ?? m.ride;
  const angle = wrap(Math.atan2(target.x - u.x, target.z - u.z) - u.yaw);
  const yaw = wrap(u.yaw + clamp(angle, -2.8 * dt, 2.8 * dt));
  const topSpeed = m.mode === 'bike' ? 36 : 33;
  // Leave room to back out after a crash. Brake before reaching a
  // stationary driver instead of pinning them against the other car.
  const reserve = !chase.fleeing && m.speed < 5 ? 12 : 5.5;
  const closing = Math.sqrt(2 * 36 * Math.max(0, gap - reserve));
  const limit = Math.min(
    Math.max(0, (gap - 5) * 6),
    Math.max(0, m.speed) + closing,
    topSpeed / (1 + Math.abs(angle) * 1.9),
  );
  u.speed += clamp(limit - u.speed, -44 * dt, 11 * dt);
  const body = footprint(u, { x: u.x, z: u.z, yaw });
  body.x += body.s * u.speed * dt;
  body.z += body.c * u.speed * dt;
  let hit = m.rideContact(body, u);
  for (let n = 0; hit && n < 4; n++) {
    const impact = Math.max(0, -body.s * hit.x - body.c * hit.z);
    u.speed *= 1 - Math.min(1, impact) ** 4;
    body.x += hit.x * (hit.depth + 1e-6);
    body.z += hit.z * (hit.depth + 1e-6);
    hit = m.rideContact(body, u);
  }
  if (!hit) Object.assign(u, { x: body.x, z: body.z, yaw });
  else u.speed = 0;
  return distance(u, m.ride);
}

// A cruiser on the opposite side of a building cannot make an arrest.
function clearPath(m, u) {
  const v = m.ride;
  for (let i = 1; i < 12; i++) {
    const q = { x: v.x + ((u.x - v.x) * i) / 12, z: v.z + ((u.z - v.z) * i) / 12 };
    if (m.obstacle(q, 0.24, 0.7, false, v)) return false;
  }
  return true;
}

export class Pursuit {
  static start(m, path, code, speed) {
    const unit = dispatch(m, path);
    if (!unit) return null;
    return new Pursuit(m, { unit, path, code, speed });
  }
  static resume(m, data) {
    if (!valid(data.unit) || distance(data.unit, m.ride) > 180) return null;
    const size = trafficSize('patrol');
    if (m.rideBlocked(data.unit, size)) {
      // A repaired save may have moved another vehicle into the unit's spot.
      data = { ...data, unit: dispatch(m, []), path: [] };
      if (!data.unit) return null;
    }
    m.speed = Number.isFinite(data.velocity) ? clamp(data.velocity, -10, 60) : 0;
    return new Pursuit(m, data);
  }
  constructor(m, data) {
    this.code = data.code;
    this.speed = Math.round(bounded(data.speed, 240));
    this.unit = { ...trafficSize('patrol'), ...pose(data.unit), speed: bounded(data.unit.speed, 36) };
    this.path = Array.isArray(data.path) ? data.path.slice(-80).filter(valid).map(pose) : [];
    this.gap = distance(this.unit, m.ride);
    this.time = bounded(data.time, decisionTime);
    this.close = bounded(data.close, catchTime);
    this.lost = bounded(data.lost, breakTime);
    this.pulling = data.pulling === true;
    this.still = 0;
  }
  get fleeing() {
    return this.time >= decisionTime;
  }
  step(m, dt, gas) {
    this.gap = follow(m, this, dt);
    if (this.pulling) return m.speed === 0 ? 'stop' : null;
    // Braking to a standstill is also cooperation. A momentary bump
    // or releasing the accelerator to take a corner is not a surrender.
    if (!this.fleeing) {
      this.still = !gas && Math.abs(m.speed) < 0.5 ? this.still + dt : 0;
      if (this.still >= 0.8) return 'stop';
      if (gas && !m.braking) this.time = Math.min(decisionTime, this.time + dt);
      return null;
    }
    this.lost = this.gap >= escapeGap ? this.lost + dt : 0;
    if (this.lost >= breakTime) return 'escape';
    this.close =
      this.gap <= catchGap && clearPath(m, this.unit) ? this.close + dt : Math.max(0, this.close - dt * 2);
    if (this.close >= catchTime) return 'caught';
    return null;
  }
}
