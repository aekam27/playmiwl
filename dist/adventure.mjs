import { LEVELS } from './platformer.mjs';

export const worlds = [
  { name: 'Moonwood', art: 'valley' },
  { name: 'Crystal Hollow', art: 'grotto' },
  { name: 'Sunspire', art: 'summit' },
];
export const trails = [
  { name: 'Stardust', need: 0, color: '#ffcd63' },
  { name: 'Aurora', need: 6, color: '#46ffcf' },
  { name: 'Iris', need: 12, color: '#d995ff' },
  { name: 'Ember', need: 18, color: '#ff7250' },
  { name: 'Starlight', need: 27, color: '#ebfbff' },
];

// Each step gives the gap, width, height from the sky and a terrain feature.
// The same geometry feeds rendering, pickups, checkpoint spawns and collisions.
function path(name, tip, steps, picks) {
  const platforms = [{ x: 0, y: 350, w: 205, h: 70 }],
    checkpoints = [],
    hazards = [];
  for (const [gap, w, y, kind] of steps) {
    const last = platforms.at(-1),
      x = last.x + last.w + gap,
      cx = x + w / 2;
    platforms.push({ x, y, w, h: kind === 'drift' ? 42 : 420 - y, slide: kind === 'drift' ? 33 : 0 });
    if (kind === 'save')
      checkpoints.push({ x: cx - 21, y: y - 64, w: 42, h: 64, spawn: { x: cx - 13, y: y - 32 } });
    if (kind === 'gate')
      hazards.push({
        x: cx - 9,
        y: y - 205,
        w: 18,
        h: 205,
        timing: { period: 3.45, on: 1.75, phase: 0.35 },
      });
    if (kind === 'spike' || kind === 'patrol')
      hazards.push({
        x: cx - 16,
        y: y - 21,
        w: 32,
        h: 21,
        motion: kind === 'patrol' ? { axis: 'x', distance: 25, period: 2.9 } : null,
      });
  }
  const end = platforms.at(-1),
    width = end.x + end.w;
  const feathers = picks.map(([step, dx, dy]) => ({
    x: platforms[step].x + dx,
    y: platforms[step].y - dy,
  }));
  return {
    name,
    tip,
    platforms,
    hazards,
    checkpoints,
    feathers,
    width,
    wing: true,
    start: { x: 42, y: 318 },
    goal: { x: width - 70, y: end.y - 68, w: 42, h: 68 },
  };
}

export const STAGES = [
  {
    ...LEVELS[0],
    width: 960,
    wing: true,
    tip: 'Reach the orange flag',
    feathers: [
      { x: 250, y: 239 },
      { x: 511, y: 216 },
      { x: 745, y: 191 },
    ],
  },
  path(
    'Second wind',
    'Jump again in midair to cross wide gaps',
    [
      [80, 155, 308],
      [158, 184, 266, 'save'],
      [85, 115, 302],
      [155, 144, 251],
      [110, 170, 308],
    ],
    [
      [1, -38, 76],
      [2, -61, 126],
      [4, -49, 121],
    ],
  ),
  { name: 'Firefly rally', vehicle: 'rally', seed: 7152, length: 7460, pace: 0.85 },
  path(
    'Drifting stones',
    'Ride the moving ledges',
    [
      [92, 134, 315, 'drift'],
      [112, 160, 263],
      [88, 217, 310, 'spike'],
      [105, 148, 291, 'save'],
      [131, 108, 249, 'drift'],
      [135, 146, 268],
      [89, 165, 315],
    ],
    [
      [1, 11, 92],
      [3, 110, 124],
      [6, -49, 130],
    ],
  ),
  path(
    'Crystal crossing',
    'Jump over red crystals. Green lanterns save your spot.',
    [
      [80, 230, 327, 'patrol'],
      [96, 112, 280],
      [83, 156, 245, 'save'],
      [132, 125, 277, 'drift'],
      [115, 233, 317, 'patrol'],
      [125, 118, 281],
      [150, 136, 226, 'save'],
      [95, 205, 271, 'spike'],
      [85, 168, 320],
    ],
    [
      [1, 115, 122],
      [4, 34, 140],
      [7, -45, 114],
    ],
  ),
  { name: 'Cavern dash', vehicle: 'bike', seed: 8177, length: 8950, pace: 0.92 },
  path(
    'Through the mist',
    'Cross the light gates when they turn green',
    [
      [113, 143, 293],
      [92, 238, 323, 'gate'],
      [110, 150, 256, 'save'],
      [110, 134, 304, 'drift'],
      [138, 117, 258],
      [135, 234, 294, 'patrol'],
      [100, 145, 254, 'save'],
      [124, 249, 280, 'gate'],
      [119, 126, 300, 'drift'],
      [140, 172, 318],
    ],
    [
      [1, -28, 90],
      [5, -22, 122],
      [9, 69, 136],
    ],
  ),
  { name: 'Sunrise circuit', vehicle: 'rally', seed: 8448, length: 10950, pace: 1.025 },
  {
    ...path(
      'The stubborn flag',
      'The flag opens on try 3. Falls and retries count.',
      [
        [115, 141, 296],
        [155, 222, 243, 'patrol'],
        [120, 169, 281, 'save'],
        [123, 115, 305, 'drift'],
        [127, 231, 261, 'gate'],
        [129, 121, 228],
        [128, 231, 294, 'patrol'],
        [130, 99, 245, 'drift'],
        [120, 163, 255, 'save'],
        [116, 212, 295, 'spike'],
        [134, 169, 326],
      ],
      [
        [2, -38, 118],
        [6, -58, 122],
        [8, 0, 124],
      ],
    ),
    requiredRetries: 2,
  },
].map((stage, i) => ({ ...stage, index: i, world: Math.floor(i / 3) }));

export function dailyRace(vehicle, day = Math.floor(Date.now() / 86400000)) {
  return {
    name: 'Daily race',
    vehicle,
    world: day % 3,
    index: -1,
    day,
    seed: day * 31 + 213,
    length: 10200,
    pace: 0.96,
  };
}

export const count = (bits) => (bits & 1) + ((bits >> 1) & 1) + ((bits >> 2) & 1);
export const formatTime = (t) =>
  t >= 60 ? Math.floor(t / 60) + 'm ' + (t % 60).toFixed(1) + 's' : t.toFixed(2) + 's';
