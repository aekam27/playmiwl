// Shared by the 120 Hz simulation and WebGL. All coordinates here are
// in simulation units. A path is locked when an order is issued.
const pi = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const COURT = { center: 238, radius: 207, half: 106, near: 156, far: 320 };
export const TILES = [-1, 1].flatMap((d) =>
  [-1, 1].map((s) => ({
    side: s * COURT.half * 0.5,
    x: COURT.center + d * 41,
    name: (d > 0 ? 'Far ' : 'Near ') + (s > 0 ? 'right' : 'left'),
  })),
);
export const stepRadius = 29;
export const attacks = {
  bramble: [
    { call: 'Biscuit, fetch!', warning: 1.42, kind: 'charge', duration: 1.39, dir: 1 },
    { call: 'Pounce on him!', warning: 1.24, kind: 'pounce', duration: 0.91, slam: 63, dir: -1 },
    { call: 'Circle back, Biscuit!', warning: 1.35, kind: 'flank', duration: 1.47, dir: 1 },
    { call: 'Straight through!', warning: 1.16, kind: 'charge', duration: 1.14, dir: -1 },
    { call: 'Give it everything!', warning: 1.19, kind: 'pounce', duration: 0.77, slam: 81, dir: 1 },
  ],
  vesper: [
    { call: 'Pip, sweep low!', warning: 1.4, kind: 'swing', duration: 1.72, dir: -1 },
    { call: 'Pull the strings high!', warning: 1.29, kind: 'swing', duration: 1.48, high: true, dir: 1 },
    { call: 'Drop like a hammer!', warning: 1.22, kind: 'drop', duration: 0.94, slam: 71, dir: -1 },
    { call: 'Wind him up again!', warning: 1.38, kind: 'whirl', duration: 1.65, dir: 1 },
    { call: 'Cut the strings!', warning: 1.05, kind: 'drop', duration: 0.77, slam: 83, dir: -1 },
  ],
};
export const bossZ = (id) => (id === 'byte' ? -4.16 : 0);
export function constrain(p, id) {
  // The circular plinths are solid. Resolve only the radial part of the
  // velocity so running into a curved edge slides along it naturally.
  const center = COURT.center - bossZ(id) * 32;
  for (const [cx, r, inside] of [
    [COURT.center, COURT.radius - 8, true],
    [center, id === 'byte' ? 49 : id === 'vesper' ? 57 : 67, false],
  ]) {
    const dx = p.x + 13 - cx,
      side = p.side;
    const len = Math.hypot(dx, side);
    if (inside ? len <= r : len >= r) continue;
    const nx = len ? dx / len : -1,
      ns = len ? side / len : 0;
    p.x = cx + r * nx - 13;
    p.side = ns * r;
    const along = nx * p.vx + ns * p.vs;
    if (inside ? along > 0 : along < 0) {
      p.vx -= along * nx;
      p.vs -= along * ns;
    }
  }
}
function polar(angle, r, y = 0) {
  return { x: COURT.center - r * Math.cos(angle), side: r * Math.sin(angle), lift: y };
}
const radius = (p) => Math.hypot(p.x - COURT.center, p.side);
const bearing = (p) => Math.atan2(p.side, COURT.center - p.x);
export function approach(start, end, u, fly) {
  const a = bearing(start),
    b = bearing(end) - a;
  const f = u * u * (3 - 2 * u);
  return polar(
    a + Math.atan2(Math.sin(b), Math.cos(b)) * f,
    radius(start) * (1 - f) + radius(end) * f,
    start.lift * (1 - f) + end.lift * f + (fly ? 28 : 0) * Math.sin(u * pi),
  );
}
export function strike(pass, p, assist) {
  const { kind, dir, slam } = pass;
  const aim = { x: p.x + 13, side: p.side },
    angle = bearing(aim),
    r = radius(aim);
  const swing = kind === 'swing' || kind === 'whirl';
  const extent = kind === 'whirl' ? 2.67 : kind === 'swing' ? 1.9 : kind === 'flank' ? 1.53 : 1.07;
  const duration = pass.duration * (assist ? 1.17 : 1);
  const span = Math.min(163, Math.sqrt(Math.max(0, 212 ** 2 - r * r)));
  const sample = (u) => {
    if (slam) {
      const k = kind === 'drop' ? 1 - (1 - u) ** 3 : u * (1.28 - 0.28 * u);
      return polar(
        angle + dir * extent * (1 - k),
        r + (180 - r) * (1 - k),
        kind === 'drop' ? 122 * (1 - u * u * u) : 96 * Math.sin(pi * u),
      );
    }
    const f = 1 - 2 * u * u * (3 - 2 * u);
    if (kind === 'charge') {
      // A tangent run past the plinth. Bend the ends for a target at
      // the rim, keeping the entire run on the marble.
      const s = dir * f * span,
        drift = f * f * Math.max(0, r - 141);
      const x = (r - drift) * Math.cos(angle) - s * Math.sin(angle);
      return { x: COURT.center - x, side: (r - drift) * Math.sin(angle) + s * Math.cos(angle), lift: 0 };
    }
    const arc = angle + dir * extent * f;
    const wide = kind === 'whirl' ? clamp(r + f * 56, 57, COURT.radius - 8) : r + (185 - r) * f * f;
    return polar(
      arc,
      wide,
      swing ? (pass.high ? 82 : 4) + Math.abs(f) ** 3 * 51 : Math.max(0, 14 * (1 - Math.abs(f) * 2)),
    );
  };
  const points = Array.from({ length: 65 }, (_, i) => sample(i / 64));
  return { aim, angle, r, points, start: points[0], end: points[64], sample, duration, slam, swing, kind };
}
// Cues use the closest point on the same curve the character actually
// follows. A side step out of range cancels the jump prompt.
export function arrival(g) {
  const { path, player: p } = g;
  if (!path || g.id === 'byte') return Infinity;
  const clock = g.phase === 'order' ? 0 : g.clock;
  const dx = p.x + 13;
  if (path.slam)
    return Math.hypot(path.aim.x - dx, path.aim.side - p.side) <= path.slam + 7
      ? path.duration - clock
      : Infinity;
  let dist = stepRadius ** 2,
    index = -1;
  for (let i = 0; i < path.points.length; i++) {
    const pt = path.points[i],
      d = (pt.x - dx) ** 2 + (pt.side - p.side) ** 2;
    if (d <= dist) {
      dist = d;
      index = i;
    }
  }
  return index < 0 ? Infinity : (index / 64) * path.duration - clock;
}
export const impactRadius = (g) => g.path.slam * clamp(g.clock / 0.235, 0, 1);
export function place(g, pt) {
  g.runnerX = pt.x;
  g.runnerSide = pt.side;
  g.runnerY = g.floor - pt.lift;
}
export function fight(g) {
  const { phase, path, player: p, clock } = g;
  if (phase === 'order') {
    const staging = Math.min(1, clock / (g.warning * 0.66));
    place(g, approach(g.from, path.start, staging, g.id === 'vesper'));
    if (staging === 1 && !g.primed) {
      g.primed = true;
      g._emit(g.id === 'bramble' ? 'growl' : 'crank');
    }
    if (clock >= g.warning) {
      g.phase = 'run';
      g.clock = 0;
      g._emit(g.id === 'bramble' ? 'bark' : 'swoop');
    }
  }
  if (!g.announced && g.cue) {
    g.announced = true;
    g._emit('jumpCue');
  }
  if (g.phase === 'impact') {
    // A landing sends a low, expanding shock front across the floor.
    const r = impactRadius(g),
      d = Math.hypot(p.x + 13 - g.runnerX, p.side - g.runnerSide);
    if (d < r + 8 && d > r - 19 && p.y + p.h > g.floor - 21) g.caught();
    else if (g.clock >= 0.32) g.dodge();
    return;
  }
  if (g.phase !== 'run') return;
  const u = Math.min(1, g.clock / path.duration);
  place(g, path.sample(u));
  if (path.slam) {
    if (u >= 1) {
      g.phase = 'impact';
      g.clock = 0;
      g._emit('slam');
    }
    return;
  }
  if (
    Math.hypot(p.x + 13 - g.runnerX, p.side - g.runnerSide) < stepRadius &&
    p.y + p.h > g.runnerY - 31 &&
    p.y + 4 < g.runnerY
  )
    g.caught();
  else if (u >= 1) g.dodge();
}
