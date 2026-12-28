// All four transfers use distances in the vehicle's frame. X points right,
// Z towards the rear bumper. The street simulation uses north-positive Z.
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (n) => Math.max(0, Math.min(1, n));
const ease = (n) => n * n * (3 - 2 * n);
const ramp = (t, a, b) => ease(clamp((t - a) / (b - a)));

export function doorSwing(free, side) {
  // Test the swept outer edge once, while parked. A kerb or a parked
  // neighbour can restrict the swing independently of the exit point.
  let swing = 1.29;
  for (let a = 0.16; a <= 1.29; a += 0.14) {
    if (!free(side * (0.82 + 1.06 * Math.sin(a)), 1.06 * Math.cos(a) - 0.515, 0.105)) {
      swing = Math.max(0.23, a - 0.13);
      break;
    }
  }
  return swing;
}

export function transfer(city, v, destination) {
  const board = !destination,
    bike = v === city.bike;
  const from = { ...city.p },
    to = destination ?? v;
  const ground = destination ?? from;
  const c = Math.cos(v.yaw),
    s = Math.sin(v.yaw);
  const dx = ground.x - v.x,
    dz = ground.z - v.z;
  const x = c * dx - s * dz,
    z = -s * dx - c * dz;
  const free = (x, z, r) =>
    !city.obstacle({ x: v.x + c * x - s * z, z: v.z - s * x - c * z }, r, 0, false, v);
  // A player beside a bumper can use either side. Never force them to
  // walk through the bonnet just because the other handle is nearer.
  const reach = bike ? 0.78 : 1.55;
  const back = bike ? 0.22 : 0.56;
  let side = x < 0 ? -1 : 1;
  if (Math.abs(x) < v.w / 2 && !free(side * reach, back, 0.4) && free(-side * reach, back, 0.4)) side *= -1;
  const tight = !free(side * reach, back, 0.36);
  const stance = side * (tight ? reach - 0.16 : reach);
  const along = tight ? back * 0.54 : back;
  const swing = bike ? 0 : doorSwing(free, side);
  const corner = Math.abs(x) < v.w / 2 + 0.32 && Math.abs(z) > v.d / 2;
  const turnX = side * (v.w / 2 + 0.54);
  const turnZ = Math.sign(z) * (v.d / 2 + 0.52);
  const before = corner ? Math.hypot(turnX - x, turnZ - z) : 0;
  const after = Math.hypot(stance - (corner ? turnX : x), along - (corner ? turnZ : z));
  const distance = before + after;
  const approach = Math.min(0.93, distance / 4.85);
  const motion = bike ? 1.48 : 1.55;
  const duration = city.settings.reduced ? 0.38 : approach + motion;
  const h = {
    from,
    to,
    board,
    v,
    bike,
    side,
    c,
    s,
    x,
    z,
    stance,
    along,
    swing,
    turnX,
    turnZ,
    corner: before / Math.max(0.001, distance),
    approach,
    motion,
    duration,
    yaw: city.yaw,
    t: 0,
  };
  sampleTransfer(h);
  return h;
}

// Evaluate the same poses in reverse on exit, including the foot plants.
// One simulation clock drives the hinge, contact points and suspension.
export function sampleTransfer(h) {
  const { v, bike, side, approach, motion, stance, along, corner } = h;
  const t = ((h.board ? h.t : h.duration - h.t) * (motion + approach)) / h.duration;
  const u = (h.seatTime = clamp((t - approach) / motion));
  const walk = (h.walk = approach ? ramp(t, 0, approach) : 1);
  let x, z, y;
  if (walk < 1) {
    const first = walk < corner;
    const fraction = first ? walk / corner : (walk - corner) / (1 - corner);
    x = first ? mix(h.x, h.turnX, fraction) : mix(corner ? h.turnX : h.x, stance, fraction);
    z = first ? mix(h.z, h.turnZ, fraction) : mix(corner ? h.turnZ : h.z, along, fraction);
    y = 0;
  } else if (bike) {
    const mount = ramp(u, 0.38, 0.818);
    x = stance * (1 - mount);
    z = mix(along, 0.092, mount) + 0.066 * Math.sin(Math.PI * mount);
    y = 0.716 * ramp(u, 0.34, 0.68) + 0.116 * Math.sin(Math.PI * ramp(u, 0.47, 0.82));
  } else {
    const step = ramp(u, 0.32, 0.714);
    const pull = ramp(u, 0.105, 0.31) * (1 - ramp(u, 0.33, 0.53));
    x = (stance + side * 0.167 * pull) * (1 - step);
    z = mix(along, 0.134, ramp(u, 0.36, 0.67)) + pull * 0.185;
    y = 0.371 * ramp(u, 0.351, 0.607) + 0.103 * Math.sin(Math.PI * ramp(u, 0.42, 0.731));
    if (h.swing < 0.92) y += 0.25 * (1 - h.swing / 0.92) * Math.sin(Math.PI * step);
  }
  h.open = bike ? 0 : ramp(u, 0.105, 0.37) * (1 - ramp(u, 0.63, 0.94));
  h.height = y;
  h.worldX = v.x + h.c * x - h.s * z;
  h.worldZ = v.z - h.s * x - h.c * z;
  return h;
}
