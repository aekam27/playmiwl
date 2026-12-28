// Distances in metres. An offset of zero follows the avenue between towers. Steering
// and lift act in its local frame, so the flight stays playable on a phone.
const clamp = (v, a, b) => Math.max(a, Math.min(v, b));
const approach = (v, target, dt, rate) => target + (v - target) * Math.exp(-dt * rate);
export const stream = (x) => 6 * Math.sin(x / 39) - 3 * Math.sin(x / 19) + 9 * Math.sin(x / 77);
export const sectors = ['Central Ave', 'Tech Park', 'Exchange Sq'];
const lines = [
  [
    [0, 5.8],
    [1.8, 6.3],
    [4.6, 7.5],
    [2.2, 5.4],
    [-2.3, 4.2],
    [-5, 6.1],
    [-2.6, 8.9],
    [1.6, 8.1],
    [4, 5.2],
    [0.8, 3.2],
  ],
  [
    [-3.5, 4.4],
    [-5.6, 7.9],
    [-1.4, 9.8],
    [3.9, 8.1],
    [5, 4.6],
    [0.4, 3],
    [-4.7, 4.4],
    [-3.2, 8.7],
    [2, 10.2],
    [5.7, 6.9],
  ],
  [
    [1.7, 3.3],
    [-3.7, 4.2],
    [-5, 8.6],
    [0.4, 10.3],
    [5.9, 7.9],
    [3.5, 3.7],
    [-2.2, 3.1],
    [-5.5, 7.8],
    [-0.7, 10.1],
    [3.6, 6.2],
  ],
];
export const hoops = lines.flatMap((line, zone) =>
  line.map(([side, y], i) => ({
    x: 28 + zone * 320 + i * 32,
    side,
    y,
    zone,
    radius: i === 9 ? 2.82 : 3.01 - zone * 0.26,
  })),
);
export const flightStage = {
  index: -1,
  name: 'Sky Rush',
  world: 0,
  depth: true,
  flight: true,
  length: hoops.at(-1).x + 20,
};
export const multiplier = (chain) => Math.min(5, 1 + Math.floor(chain / 3));
export const maxScore = hoops.reduce((total, gate, i) => total + 280 * multiplier(i + 1), 0);
export function scoreTarget(hash) {
  const match = /^#flight\/(\d{1,5})$/.exec(hash);
  const score = match ? Number(match[1]) : 0;
  return score <= maxScore && score % 20 === 0 ? score : 0;
}
export class SkyRush {
  constructor() {
    this.flight = true;
    this.stageAttempts = 0;
    this.retry();
  }
  setAssist(enabled) {
    this.assist = !!enabled;
  }
  retry() {
    this.stageAttempts++;
    this.mode = 'playing';
    this.player = {
      x: 0,
      side: 0,
      y: 5.8,
      vx: 16,
      vy: 0,
      vs: 0,
      fuel: 0.76,
      grounded: false,
      turbo: false,
    };
    this.elapsed =
      this.score =
      this.next =
      this.hits =
      this.perfect =
      this.chain =
      this.longest =
      this.surge =
      this.drag =
        0;
    this.events = [];
    this.started = false;
    this.result = null;
    this.targetX = this.targetY = 0;
    this.exhausted = false;
  }
  get zone() {
    return Math.min(2, Math.floor(this.next / 10));
  }
  get progress() {
    return this.player.x / flightStage.length;
  }
  step(dt, input = {}) {
    if (this.mode !== 'playing' || !Number.isFinite(dt) || dt <= 0) return;
    this.started = true;
    let left = Math.min(0.1, dt);
    while (left > 1e-8 && this.mode === 'playing') {
      const t = Math.min(1 / 120, left);
      left -= t;
      this.fly(t, input);
    }
  }
  fly(t, input) {
    const p = this.player,
      gate = hoops[this.next];
    this.elapsed += t;
    this.surge = Math.max(0, this.surge - t);
    this.drag = Math.max(0, this.drag - t);
    if (!input.jump || p.fuel > 0.23) this.exhausted = false;
    const boost = !!input.jump && !this.exhausted && p.fuel > 0;
    if (boost !== p.turbo && boost) this.events.push({ type: 'rush' });
    p.turbo = boost;
    // Cutting low over the avenue refills the boost. Diving trades height for speed.
    const skim = p.y < 2.1;
    p.fuel = clamp(p.fuel + t * ((skim ? 0.16 : 0) + (boost ? -0.39 : 0.019)), 0, 1);
    if (!p.fuel) this.exhausted = true;
    const speed =
      (19.6 + this.zone * 3.7 + (boost ? 9.6 : 0) + this.surge * 5.2 - this.drag * 6.5) *
      (this.assist ? 0.83 : 1);
    p.vx = approach(p.vx, speed - p.vy * 0.36, t, 4.6);
    const steering = clamp(input.steer || 0, -1, 1),
      lift = clamp(input.forward || 0, -1, 1);
    let side = steering * 11.8,
      up = lift * 9.6;
    // Close misses pull slightly into the opening. Steering against the pull
    // always wins. With gentle controls the useful radius is a little larger.
    if (gate) {
      const gap = gate.x - p.x,
        dx = gate.side - p.side,
        dy = gate.y - p.y;
      const ease = clamp(1 - gap / 15, 0, 1) * clamp((this.assist ? 4.8 : 3.2) - Math.hypot(dx, dy), 0, 1);
      side += ease * dx * 1.46 * (1 - Math.abs(steering));
      up += ease * dy * 1.46 * (1 - Math.abs(lift));
    }
    p.vs = approach(p.vs, side, t, steering ? 8.1 : 11.6);
    p.vy = approach(p.vy, up, t, lift ? 7.9 : 10.8);
    const oldX = p.x,
      oldSide = p.side,
      oldY = p.y;
    p.side = clamp(p.side + p.vs * t, -8.45, 8.45);
    p.y = clamp(p.y + p.vy * t, 1.08, 12.4);
    if (p.side === oldSide) p.vs = 0;
    if (p.y === oldY) p.vy = 0;
    p.x = Math.min(flightStage.length, p.x + p.vx * t);
    if (gate && p.x >= gate.x) {
      // Intersect the movement segment with the plane of the ring.
      const u = (gate.x - oldX) / (p.x - oldX);
      const miss = Math.hypot(oldSide + (p.side - oldSide) * u - gate.side, oldY + (p.y - oldY) * u - gate.y);
      this.pass(gate, miss);
    }
    if (p.x === flightStage.length) this.mode = 'cleared';
  }
  pass(gate, miss) {
    const p = this.player,
      hit = miss <= gate.radius + (this.assist ? 0.42 : 0),
      center = miss < 1.1;
    let points = 0;
    if (hit) {
      this.hits++;
      this.chain++;
      this.longest = Math.max(this.chain, this.longest);
      if (center) this.perfect++;
      points = ((center ? 200 : 100) + (p.turbo ? 80 : 0)) * multiplier(this.chain);
      this.score += points;
      p.fuel = Math.min(1, p.fuel + (center ? 0.37 : 0.21));
      this.surge = center ? 0.84 : 0.42;
    } else {
      this.chain = 0;
      this.drag = 0.68;
    }
    this.result = {
      type: !hit ? 'miss' : center ? 'bullseye' : 'hoop',
      index: this.next++,
      points,
      time: this.elapsed,
      boost: p.turbo,
    };
    this.events.push(this.result);
  }
}
