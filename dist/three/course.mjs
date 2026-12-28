import { STAGES } from '../adventure.mjs';

// The engine measures distance in 32nds of a metre. Positive x is forward,
// positive side is right. The renderer maps these to -Z and +X respectively.
export const UNIT = 32;
export const BANK = 142;
const routes = [
  [0, 32, -32, 0],
  [0, 42, 92, 10, -66, -12],
  null,
  [0, -48, -78, -6, 70, 108, 6, -42],
  [0, 42, 119, 27, -62, -109, -18, 48, 97, 0],
  null,
  [0, -68, -112, -36, 62, 119, 48, -34, -92, -8, 65],
  null,
  [0, 45, 103, 18, -79, -126, -45, 61, 124, 34, -60, 0],
];
function islands(level, i) {
  if (level.vehicle)
    return {
      ...level,
      name: { 2: 'Central Avenue', 5: 'Tech Park dash', 7: 'Exchange circuit' }[i] ?? level.name,
      depth: true,
    };
  let end = 0;
  const platforms = level.platforms.map((p, j) => {
    const gap = j ? p.x - level.platforms[j - 1].x - level.platforms[j - 1].w : 0;
    const x = end + gap,
      w = Math.round(p.w * 1.24) + 24;
    end = x + w;
    const half = j === 0 ? 126 : i < 2 ? 105 : j === level.platforms.length - 1 ? 111 : p.slide ? 79 : 91;
    return { ...p, x, w, side: routes[i][j], half };
  });
  const onIsland = (pos) => platforms[level.platforms.findIndex((b) => pos >= b.x && pos <= b.x + b.w)];
  const checkpoints = level.checkpoints.map((c) => {
    const b = onIsland(c.x + c.w / 2),
      mid = b.x + b.w / 2;
    return {
      ...c,
      x: mid - c.w / 2,
      side: b.side,
      half: b.half,
      spawn: { ...c.spawn, x: mid - 13, side: b.side },
    };
  });
  let gateIndex = 0;
  const hazards = level.hazards.map((h) => {
    const b = onIsland(h.x + h.w / 2);
    return {
      ...h,
      // Stagger the second arch and shorten the final course's cycle.
      timing: h.timing
        ? i === 8
          ? { period: 3.32, on: 1.65, phase: 0.35 }
          : { ...h.timing, phase: h.timing.phase + 0.38 * gateIndex++ }
        : undefined,
      x: b.x + (b.w - h.w) / 2,
      side: b.side,
      half: h.timing ? b.half : 22,
      sweep: h.motion ? b.half * 0.72 : 0,
      motion: null,
    };
  });
  // Place the three feathers along the actual flight arcs. Wider turns reward
  // lining up the bird before takeoff, without forcing a particular jump height.
  const feathers = [0, 1, 2].map((j) => {
    const k = Math.round(((platforms.length - 2) * j) / 2);
    const a = platforms[k],
      b = platforms[k + 1];
    return {
      x: (a.x + a.w + b.x) / 2 + 10,
      y: Math.min(a.y, b.y) - (b.x - a.x - a.w > 110 ? 94 : 76),
      side: (a.side + b.side) / 2,
    };
  });
  return {
    ...level,
    depth: true,
    width: end,
    start: { x: 64, y: 318, side: 0 },
    platforms,
    checkpoints,
    hazards,
    feathers,
    goal: { ...level.goal, x: end - 86, side: platforms.at(-1).side, half: 49 },
  };
}
export const ISLANDS = STAGES.map(islands);

// A continuous centre line keeps the road, camera and cars on the same bend.
export const centre = (x) => Math.sin(x / 490) * 174 - Math.sin(x / 960) * 266 + Math.sin(x / 221) * 32;
export const bend = (x) => Math.atan((centre(x + 2) - centre(x - 2)) / 4);
export function lanes(road) {
  for (const [i, z] of road.pads.entries()) Object.assign(z, { side: i % 2 ? -70 : 64, half: 62 });
  for (const [i, z] of road.mud.entries()) Object.assign(z, { side: i % 2 ? 57 : -53, half: 78 });
  for (const [i, z] of road.feathers.entries()) z.side = [-57, 57, -46][i];
  return road;
}
