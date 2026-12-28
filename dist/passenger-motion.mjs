import { doorSwing } from './boarding.mjs';

const pi = Math.PI;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (n) => Math.min(1, Math.max(0, n));
const ease = (n, a, b) => {
  const t = clamp((n - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const turn = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Car coordinates match the mesh. +Z is the rear bumper. Lay out the
// route once when the handbrake comes on, even for a two-person stop.
function approach(start, side, stance, free) {
  const end = { x: side * stance, z: 0.645 };
  const points = [start];
  const rear = start.z > -0.43 ? 1 : -1;
  if (start.x * side < 1.19) {
    // Try the other bumper when a wall or parked bike blocks the short way.
    const clear = (sign) =>
      free(side * 1.52, sign * 2.6, 0.34) &&
      free(0, sign * 2.6, 0.34) &&
      free(-side * 1.52, sign * 2.6, 0.34);
    const z = 2.6 * (!clear(rear) && clear(-rear) ? -rear : rear);
    if (start.x * side < -1.19 && (start.z - z) * z < 0) points.push({ x: -side * 1.63, z });
    points.push({ x: side * 1.52, z });
  }
  points.push(end);
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1],
      q = points[i];
    const d = Math.max(0.001, distance(p, q));
    p.dx = (q.x - p.x) / d;
    p.dz = (q.z - p.z) / d;
    p.until = length += d;
    p.round = i + 1 < points.length ? Math.min(0.78, d * 0.44, distance(q, points[i + 1]) * 0.44) : 0;
  }
  return { points, length };
}

// Integrate a linear change of heading around each corner. The same
// distance drives the feet so a short walk never plays a full run cycle.
function pavement(r, walk) {
  const { points, length } = r.path;
  const f = walk < 0.16 ? (walk * walk) / 0.32 : walk > 0.84 ? 0.84 - (1 - walk) ** 2 / 0.32 : walk - 0.08;
  const d = (f / 0.84) * length;
  let i = 0;
  while (i + 2 < points.length && d > points[i].until + points[i].round) i++;
  const p = points[i],
    q = points[i + 1];
  const a = d - p.until,
    b = p.round && Math.max(0, (a + p.round) / (2 * p.round));
  const dx = b ? (q.dx - p.dx) * b : 0,
    dz = b ? (q.dz - p.dz) * b : 0;
  r.x = q.x + p.dx * a + p.round * b * dx;
  r.z = q.z + p.dz * a + p.round * b * dz;
  r.stride = (r.enter ? d : length - d) * 5.28;
  r.pace = Math.min(1, length * 1.6, walk * 6.25, (1 - walk) * 6.25);
  const heading = Math.atan2(p.dx + dx, p.dz + dz) + (r.enter ? 0 : pi);
  const face = r.enter ? turn(r.waitYaw, heading, ease(walk, 0, 0.24)) : heading;
  r.yaw = turn(face, pi + r.side * 0.9, ease(walk, 0.69, 1));
}

function sample(r, time) {
  const u = (r.u = clamp((time - r.walkTime) / r.boardTime));
  r.walk = clamp(time / r.walkTime);
  r.open = ease(u, 0.13, 0.375) * (1 - ease(u, 0.485, 0.84));
  r.sit = ease(u, 0.42, 0.796);
  const side = r.side;
  if (r.walk < 1) {
    pavement(r, r.walk);
    r.y = 0.056;
  } else {
    r.pace = 0;
    const pull = ease(u, 0.128, 0.323),
      step = ease(u, 0.355, 0.676),
      back = ease(u, 0.535, 0.853);
    const slip = 1 - r.swing / 1.08;
    r.x = side * (mix(r.stance + 0.156 * pull, 0.647, step) - 0.303 * back);
    r.z = 0.645 + 0.071 * pull - 0.36 * ease(u, 0.31, 0.52) + 0.572 * back;
    r.y = 0.056 + 0.34655 * ease(u, 0.37, 0.702) + (0.104 + 0.15 * slip) * Math.sin(pi * step);
    r.stride = 0;
    r.yaw =
      pi +
      side * (0.9 - 0.76 * ease(u, 0.21, 0.43) - 0.59 * ease(u, 0.46, 0.673) + 0.514 * ease(u, 0.704, 0.977));
  }
  const { v, c, s } = r;
  r.guard.x = v.x + c * r.x - s * r.z;
  r.guard.z = v.z - s * r.x - c * r.z;
}

export function passengerStop(pool, ids, enter) {
  const m = pool.city,
    v = m.car,
    t = pool.trip,
    c = Math.cos(v.yaw),
    s = Math.sin(v.yaw);
  const free = (x, z, r) => !m.obstacle({ x: v.x + c * x - s * z, z: v.z - s * x - c * z }, r, 0, false, v);
  const atCurb = ids.map((id) => {
    const q = pool.waiting(id),
      dx = q.x - v.x,
      dz = q.z - v.z;
    return { id, x: dx * c - dz * s, z: -dx * s - dz * c };
  });
  // Pick the nearer clear side before anyone sits down. Keep the actual
  // seats across a save and a change of drop-off order.
  if (enter && !pool.aboard.length) {
    const first = atCurb[0],
      second = atCurb[1];
    let side = (second ? first.x - second.x : first.x) > 0.01 ? 1 : -1;
    if (!free(side * 1.38, 0.66, 0.37) && free(-side * 1.38, 0.66, 0.37)) side *= -1;
    t.right = side === 1 ? first.id : (t.ids[1] ?? null);
  }
  const riders = atCurb.map((start, i) => {
    const side = pool.seatSide(start.id);
    const stance = free(side * 1.35, 0.65, 0.34) ? 1.35 : 1.19;
    const path = approach(start, side, stance, free);
    const walkTime = Math.max(0.32, Math.min(1.92, 0.156 + path.length / 3.67));
    const r = {
      id: start.id,
      v,
      c,
      s,
      enter,
      side,
      stance,
      path,
      walkTime,
      waitYaw: Math.atan2(-start.x, -start.z),
      boardTime: 1.63,
      delay: i * 0.152,
      swing: Math.min(1.08, doorSwing(free, side)),
      guard: { c: 1, s: 0, radius: 0.43, rx: 0.43, rz: 0.43, w: 0.43, d: 0.43 },
    };
    sample(r, enter ? 0 : walkTime + r.boardTime);
    return r;
  });
  const length = Math.max(...riders.map((r) => r.delay + r.walkTime + r.boardTime));
  return {
    enter,
    ids,
    riders,
    [-1]: riders.find((r) => r.side === -1),
    [1]: riders.find((r) => r.side === 1),
    t: 0,
    length,
    duration: m.settings.reduced ? 0.42 : length,
  };
}

export function movePassengers(a, dt, events) {
  a.t += dt;
  const elapsed = Math.min(1, a.t / a.duration) * a.length;
  for (const r of a.riders) {
    const before = r.u;
    const clock = elapsed - r.delay;
    sample(r, a.enter ? clock : r.walkTime + r.boardTime - clock);
    if (a.enter ? before < 0.13 && r.u >= 0.13 : before > 0.84 && r.u <= 0.84) events.push(['unlatch']);
    if (a.enter ? before < 0.84 && r.u >= 0.84 : before > 0.13 && r.u <= 0.13) events.push(['shutDoor']);
  }
  return a.t >= a.duration;
}
