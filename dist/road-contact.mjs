// Road traffic meshes and the simulation share the same body dimensions.
const sedan = { w: 1.74, d: 4.28 };
const van = { w: 1.88, d: 4.82 };
const bus = { w: 2.22, d: 8.48 };
export const trafficSize = (kind) => (kind === 'bus' ? bus : kind === 'van' ? van : sedan);

// World +z is forward at yaw zero. rx/rz bound the rotated rectangle
// cheaply, so only close neighbours need the four separating-axis tests.
export function footprint(size, pose = size) {
  const yaw = pose.yaw ?? size.yaw ?? 0;
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const w = size.w / 2,
    d = size.d / 2;
  return {
    radius: size.radius,
    x: pose.x,
    z: pose.z,
    c,
    s,
    w,
    d,
    rx: w * Math.abs(c) + d * Math.abs(s),
    rz: w * Math.abs(s) + d * Math.abs(c),
  };
}

// Return the shortest push that puts a beside b. Touching is allowed.
export function contact(a, b) {
  const dx = a.x - b.x,
    dz = a.z - b.z;
  if (Math.abs(dx) >= a.rx + b.rx || Math.abs(dz) >= a.rz + b.rz) return null;
  if (b.radius) {
    const hit = discContact(b, b.radius, a);
    return hit && { x: -hit.x, z: -hit.z, depth: hit.depth };
  }
  const parallel = Math.abs(a.c * b.c + a.s * b.s);
  const across = Math.abs(a.s * b.c - a.c * b.s);
  const sideA = dx * a.c - dz * a.s,
    noseA = dx * a.s + dz * a.c;
  const sideB = dx * b.c - dz * b.s,
    noseB = dx * b.s + dz * b.c;
  const ax = a.w + b.w * parallel + b.d * across - Math.abs(sideA);
  const az = a.d + b.d * parallel + b.w * across - Math.abs(noseA);
  const bx = b.w + a.w * parallel + a.d * across - Math.abs(sideB);
  const bz = b.d + a.d * parallel + a.w * across - Math.abs(noseB);
  const depth = Math.min(ax, az, bx, bz);
  if (depth <= 1e-8) return null;
  if (depth === bx) return normal(b.c, -b.s, sideB, depth);
  if (depth === bz) return normal(b.s, b.c, noseB, depth);
  if (depth === ax) return normal(a.c, -a.s, sideA, depth);
  return normal(a.s, a.c, noseA, depth);
}

function normal(x, z, offset, depth) {
  return offset < 0 ? { x: -x, z: -z, depth } : { x, z, depth };
}

// The circle can be the player beside a vehicle or a round prop beside
// the car. Resolve from the nearest point on the other body in either case.
function discContact(p, r, b) {
  const { x, z, s, c, w, d } = b;
  const side = (p.x - x) * c - (p.z - z) * s;
  const nose = (p.x - x) * s + (p.z - z) * c;
  const u = side - Math.max(-w, Math.min(w, side));
  const v = nose - Math.max(-d, Math.min(d, nose));
  const distance = Math.hypot(u, v);
  if (distance >= r) return null;
  if (distance > 0)
    return { x: (u * c + v * s) / distance, z: (v * c - u * s) / distance, depth: r - distance };
  // When loading in an overlap, use the nearest clear side.
  return w - Math.abs(side) < d - Math.abs(nose)
    ? normal(c, -s, side, w - Math.abs(side) + r)
    : normal(s, c, nose, d - Math.abs(nose) + r);
}

export function slide(p, r, o) {
  if (o.radius) {
    const dx = p.x - o.x,
      dz = p.z - o.z;
    const length = Math.hypot(dx, dz);
    if (!length) return;
    const scale = (r + o.radius + 1e-6) / length;
    p.x = o.x + dx * scale;
    p.z = o.z + dz * scale;
    return;
  }
  const hit = discContact(p, r, footprint(o));
  if (!hit) return;
  p.x += hit.x * (hit.depth + 1e-6);
  p.z += hit.z * (hit.depth + 1e-6);
}

// A walking circle just outside both faces can still clear the corner.
export function touches(p, r, o) {
  const dx = Math.abs(p.x - o.x) - o.w / 2;
  if (dx >= r) return false;
  if (o.radius) return (p.x - o.x) ** 2 + (p.z - o.z) ** 2 < (r + o.radius) ** 2;
  const dz = Math.abs(p.z - o.z) - o.d / 2;
  return dz < r && (dx <= 0 || dz <= 0 || dx * dx + dz * dz < r * r);
}
