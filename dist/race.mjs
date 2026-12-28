import { commute, moveTraffic } from './three/streets.mjs';
import { lanes, BANK, bend } from './three/course.mjs';
// Time trial. Coordinates are shared with the platformer, at 120 Hz.
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
// Keep 2D replays on their original tuning. Accelerate the 3D rally car
// and its rival together. Scale vertical acceleration with speed squared
// to keep the flight arcs aligned with the hills and pickups.
const rally3D = {
  base: 59,
  speed: 567,
  power: 710,
  gravity: 1914,
  drag: 0.0015,
  boost: 560,
  extra: 216,
  pad: 73,
  brake: 1450,
  engine: 1.35,
};
const rides = {
  rally: { base: 59, speed: 420, power: 390, gravity: 1050, drag: 0.0015, boost: 307 },
  bike: { base: 49, speed: 447, power: 465, gravity: 866, drag: 0.0017, boost: 290 },
};

function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function course(level) {
  const rng = random(level.seed);
  const hills = [
    { x: 0, y: 309 },
    { x: 375, y: 309 },
  ];
  // Smooth half-cosine curves meet with a common horizontal tangent.
  while (hills.at(-1).x < level.length - 450) {
    const crest = hills.length % 2 === 0;
    hills.push({ x: hills.at(-1).x + 220 + rng() * 185, y: crest ? 217 + 65 * rng() : 324 + 30 * rng() });
  }
  const end = hills.at(-1);
  hills.push({ x: end.x + 285, y: 310 }, { x: level.length + 1250, y: 310 });
  const pads = [],
    mud = [],
    feathers = [];
  for (let i = 2; i < hills.length - 2; i += 2) {
    const valley = hills[i + 1];
    if (i % 6 === 2) pads.push({ x: valley.x - 28, w: 116 });
    if (i % 6 === 4 && valley.x < level.length - 400) mud.push({ x: valley.x - 80, w: 119 });
  }
  const height = (x) => {
    let lo = 0,
      hi = hills.length - 1;
    while (hi - lo > 1) {
      const mid = (hi + lo) >> 1;
      if (x < hills[mid].x) hi = mid;
      else lo = mid;
    }
    const l = hills[lo],
      r = hills[hi];
    const s = clamp((x - l.x) / (r.x - l.x), 0, 1);
    return l.y + (r.y - l.y) * (0.5 - 0.5 * Math.cos(Math.PI * s));
  };
  for (const pct of [0.21, 0.51, 0.82]) {
    const x = level.length * pct;
    feathers.push({ x, y: height(x) - 61 });
  }
  return { height, hills, pads, mud, feathers };
}

function driver(x) {
  return {
    x,
    y: 309,
    side: 0,
    vs: 0,
    steer: 0,
    vx: 0,
    vy: 0,
    angle: 0,
    grounded: true,
    wheel: 0,
    fuel: 1,
    turbo: false,
    pad: -1,
    bog: -1,
    stuck: 0,
    air: 0,
    flash: 0,
    impact: 0,
    time: 0,
  };
}
const GHOST_RATE = 20;
export class Race {
  constructor(level, ghost) {
    this.level = level;
    this.stats = level.depth && level.vehicle === 'rally' ? rally3D : rides[level.vehicle];
    this.depth = !!level.depth;
    this.stride = this.depth ? 4 : 3;
    this.road = this.depth ? lanes(course(level)) : course(level);
    this.ghost = ghost;
    this.stageAttempts = 0;
    this.retry();
  }
  retry() {
    this.elapsed = 0;
    this.mode = 'playing';
    this.stageAttempts++;
    this.traffic = this.depth ? commute(this.level) : [];
    this.scans = this.stop = 0;
    this.player = driver(90 + (this.level.headStart || 0));
    this.rival = driver(205);
    this.passSide = 0;
    this.lastContact = -1;
    if (this.depth) {
      this.rival.side = 57;
      this.player.side = -38;
      Object.assign(this.player, { draft: 0, drift: 0, drifting: false });
      this.passed = false;
      this.lastPass = -4;
      this.lastSlide = -4;
    }
    this.log = [];
    this.feathers = 0;
    this.events = [];
    this.started = false;
    this.record();
  }
  get ahead() {
    return this.rival.time
      ? !!this.player.time && this.player.time <= this.rival.time
      : this.player.x >= this.rival.x;
  }
  get progress() {
    return (this.player.x - 90) / (this.level.length - 90);
  }
  record() {
    // Store a bounded, sampled path. Drawing never feeds back into the simulation.
    if (this.log.length >= this.stride * GHOST_RATE * 120) return;
    const p = this.player;
    this.log.push(Math.round(p.x), Math.round(p.y), Math.round(p.angle * 1000));
    if (this.depth) this.log.push(Math.round(p.side));
  }
  get shadow() {
    const a = this.ghost;
    if (!a) return null;
    const n = this.elapsed * GHOST_RATE,
      i = Math.floor(n) * this.stride;
    if (i + 2 * this.stride > a.length) return null;
    const mix = (j) => a[i + j] + (a[i + j + this.stride] - a[i + j]) * (n % 1);
    return {
      x: mix(0),
      y: mix(1),
      side: this.depth ? mix(3) : 0,
      angle: mix(2) / 1000,
      wheel: mix(0) / 11,
      impact: 0,
    };
  }
  step(dt, input) {
    if (this.mode !== 'playing' || !Number.isFinite(dt) || dt <= 0) return;
    if (!this.started && !input.right) return;
    this.started = true;
    let left = Math.min(dt, 0.1);
    while (left > 1e-8 && this.mode === 'playing') {
      const t = Math.min(left, 1 / 120);
      left -= t;
      this.elapsed += t;
      const npc = this.rival;
      if (this.depth) {
        const p = this.player;
        // Choose a passing side before reaching the other driver. Keep that
        // decision through the overtake, even if the player changes lanes.
        if (Math.abs(npc.x - p.x) > 246) this.passSide = 0;
        else if (!this.passSide) this.passSide = Math.sign(npc.side - p.side) || 1;
        const line = 65 * Math.cos(npc.x / 415);
        const target = this.passSide
          ? clamp(p.side + this.passSide * (this.level.vehicle === 'bike' ? 56 : 86), -103, 103)
          : line;
        this.charge(t, input);
        this.steer(npc, t, clamp((target - npc.side) / 39, -1, 1));
        this.steer(this.player, t, input.steer || 0);
      }
      // The computer rider follows the same road and spends the same turbo.
      const boost = this.elapsed > 1.6 && (this.elapsed % 5.1 > 3.9 || (npc.pad >= 0 && npc.flash > 0.32));
      this.drive(npc, t, true, false, boost, this.level.pace);
      this.drive(this.player, t, input.right, input.left, input.jump, 1);
      const zone = this.level.stops?.[this.stop];
      if (zone && this.player.x >= zone.x) {
        // A stop spans both the takeoff and the landing on a hill.
        const missed = this.player.x > zone.x + zone.w;
        if (missed || Math.abs(this.player.side - zone.side) <= zone.half) {
          if (!missed) {
            this.scans++;
            this.player.fuel = Math.min(1, this.player.fuel + 0.32);
          }
          this.stop++;
          this.events.push({ type: missed ? 'bypass' : 'scan', name: zone.name });
        }
      }
      if (this.depth) {
        this.contact();
        moveTraffic(this,t);
        if (!this.passed && this.player.x > npc.x + 12) {
          this.passed = true;
          if (this.elapsed - this.lastPass > 3 && this.elapsed - this.lastContact > 0.63 && !npc.time) {
            this.events.push({ type: 'pass', x: this.player.x, y: this.player.y });
            this.lastPass = this.elapsed;
          }
        } else if (this.player.x < npc.x - 49) this.passed = false;
      }
      if (this.elapsed * GHOST_RATE >= this.log.length / this.stride) this.record();
      if (this.player.time) this.mode = 'cleared';
    }
  }
  // Sitting in the rival's wake builds turbo. Brake into a corner at speed
  // to rotate the rear end, then straighten up to cash in the slide.
  charge(dt, input) {
    const p = this.player,
      r = this.rival;
    const dx = r.x - p.x;
    const inWake =
      dx > (this.level.vehicle === 'rally' ? 118 : 78) &&
      dx < 455 &&
      this.elapsed - this.lastContact > 0.18 &&
      Math.abs(p.side - r.side) < (this.level.vehicle === 'rally' ? 56 : 43) &&
      Math.abs(p.y - r.y) < 90 &&
      p.vx > 195 &&
      input.right &&
      !input.jump;
    const last = p.draft;
    p.draft = clamp(last + dt * (inWake ? 2.7 : -4), 0, 1);
    if (inWake) {
      p.fuel = Math.min(1, p.fuel + dt * p.draft * 0.36);
      if (p.draft === 1 && last < 1) this.events.push({ type: 'draft' });
    }
    p.drifting = !!(
      p.grounded &&
      input.left &&
      Math.abs(input.steer) > 0.45 &&
      p.vx > this.stats.speed * 0.45 &&
      Math.abs(p.side) < BANK - 25
    );
    if (p.drifting) p.drift += dt;
    else if (p.drift > 0) {
      if (p.drift >= 0.24 && this.elapsed - this.lastSlide > 0.82 && Math.abs(p.side) < BANK - 25) {
        p.fuel = Math.min(1, p.fuel + Math.min(0.46, 0.13 + p.drift * 0.52));
        p.flash = Math.max(p.flash, 0.39);
        this.lastSlide = this.elapsed;
        this.events.push({ type: 'slide', x: p.x, y: p.y });
      }
      p.drift = 0;
    }
  }
  contact() {
    const a = this.player,
      b = this.rival;
    if (a.time || b.time || Math.abs(a.y - b.y) > 46) return;
    const bike = this.level.vehicle === 'bike',
      width = bike ? 31 : 61,
      length = bike ? 76 : 116;
    const dx = Math.abs(a.x - b.x),
      dy = Math.abs(a.side - b.side);
    if (dx >= length || dy >= width) return;
    const bound = BANK - (bike ? 12 : 22);
    if (length - dx < width - dy) {
      // Bumper contact exchanges momentum along the road. Time and progress
      // never jump ahead when the player nudges the rival from behind.
      const [front, rear] = a.x > b.x ? [a, b] : [b, a];
      rear.x = front.x - length;
      const impulse = Math.max(0, rear.vx - front.vx) * 0.55;
      rear.vx -= impulse;
      front.vx += impulse;
      b.vs += this.passSide * 18;
    } else {
      const [left, right] = a.side < b.side ? [a, b] : [b, a];
      left.side = clamp((left.side + right.side - width) / 2, -bound, bound - width);
      right.side = left.side + width;
      const impulse = Math.max(0, left.vs - right.vs) * 0.7;
      left.vs -= impulse;
      right.vs += impulse;
    }
    if (this.elapsed - this.lastContact > 0.55) {
      this.lastContact = this.elapsed;
      this.events.push({ type: 'bump', x: a.x, y: a.y - 13 });
    }
  }
  steer(p, t, axis) {
    if (p.time) return;
    const engine = this.stats.engine ?? 1;
    const grip = (p.grounded ? (p.stuck ? 3 : p.drifting ? 5.3 : 10) : 1.8) * engine;
    const drift = ((bend(p.x + 20) - bend(p.x - 20)) * p.vx * p.vx) / 40;
    const target = clamp(axis, -1, 1) * Math.min(197 * engine, p.vx * 1.16);
    p.vs += (target - p.vs) * Math.min(1, t * grip) - drift * t * 0.52;
    p.side += p.vs * t;
    p.steer += (axis - p.steer) * Math.min(1, t * 9);
    const bound = BANK - (this.level.vehicle === 'bike' ? 12 : 22);
    if (Math.abs(p.side) > bound) {
      p.side = Math.sign(p.side) * bound;
      p.vs = 0;
      p.vx *= 1 - t * 0.72;
    }
  }
  drive(p, t, gas, brake, boost, pace) {
    if (p.time) return;
    const { height, pads, mud, feathers } = this.road;
    const { base, speed, power, gravity, drag, boost: amp } = this.stats;
    const mine = p === this.player;
    const emit = (type) => {
      if (mine) this.events.push({ type, x: p.x, y: p.y });
    };
    p.flash = Math.max(0, p.flash - t);
    p.impact = Math.max(0, p.impact - t * 5);
    p.stuck = Math.max(0, p.stuck - t);
    p.braking = !!brake;
    p.turbo = !!boost && !brake && p.fuel >= t * 0.47;
    if (p.turbo) p.fuel = Math.max(0, p.fuel - t * 0.47);
    const pitch = Math.sin(p.angle);
    const pedal = gas && !brake ? power * pace : 0;
    const thrust = (p.grounded ? pedal : 0.1 * pedal) + (p.turbo ? amp : 0);
    const resistance = p.drifting ? 92 : brake ? (this.stats.brake ?? 815) : gas ? 0 : 73;
    const downhill = p.grounded ? pitch * 335 * (this.stats.engine ?? 1) ** 2 : 0;
    const accel = thrust + downhill - resistance - p.vx * p.vx * drag - (p.stuck ? 254 : 0);
    const max =
      speed * pace + (p.turbo ? (this.stats.extra ?? 160) : 0) + (p.flash ? (this.stats.pad ?? 54) : 0);
    p.vx = clamp(p.vx + accel * t, 0, Math.max(max, p.vx - t * 176));
    p.x += p.vx * t;
    p.wheel += (p.vx * t) / 11;
    const back = height(p.x - base / 2),
      front = height(p.x + base / 2);
    const y = (back + front) / 2,
      axis = Math.atan2(front - back, base);
    p.vy += gravity * t;
    p.y += p.vy * t;
    if (p.y >= y - 0.018) {
      if (!p.grounded && p.air > 0.14) {
        p.impact = clamp(p.vy / 370, 0.25, 1);
        p.fuel = Math.min(1, p.fuel + Math.min(0.24, p.air * 0.27));
        emit('land');
      }
      p.air = 0;
      p.grounded = true;
      p.y = y;
      p.vy = p.vx * Math.tan(axis);
      p.angle = axis;
      for (let i = p.pad + 1; i < pads.length; i++) {
        const zone = pads[i];
        if (p.x < zone.x) break;
        if (p.x > zone.x + zone.w || (this.depth && Math.abs(zone.side - p.side) > zone.half + 7)) continue;
        p.pad = i;
        p.flash = 0.8;
        p.fuel = Math.min(1, p.fuel + 0.46);
        p.vx += 42 * (this.stats.engine ?? 1);
        emit('pad');
      }
      for (let i = p.bog + 1; i < mud.length; i++) {
        const zone = mud[i];
        if (p.x < zone.x) break;
        if (p.x > zone.x + zone.w || (this.depth && Math.abs(zone.side - p.side) > zone.half + 7)) continue;
        p.bog = i;
        if (!p.turbo && p.vx > 270) {
          p.vx *= 0.57;
          p.stuck = 0.5;
          emit('mud');
        } else emit('clean');
      }
    } else {
      p.grounded = false;
      p.air += t;
      const target = clamp(Math.atan2(p.vy, p.vx + 1), -0.65, 0.7);
      p.angle += (target - p.angle) * Math.min(1, 6 * t);
    }
    if (mine && this.level.index >= 0)
      for (const [i, f] of feathers.entries()) {
        if (
          !(this.feathers & (1 << i)) &&
          Math.abs(f.x - p.x) < 42 &&
          Math.abs(f.y - p.y + 34) < 56 &&
          (!this.depth || Math.abs(f.side - p.side) < 44)
        ) {
          this.feathers |= 1 << i;
          emit('feather');
        }
      }
    if (p.x >= this.level.length) {
      p.x = this.level.length;
      p.time = this.elapsed;
    }
  }
}

// Links only contain the fixed course identifier, ride and centisecond target.
// Use a URL fragment so no profile or race data goes to the server.
export function challengeCode(stage, seconds) {
  return '#race/' + stage.vehicle + '/' + stage.day.toString(36) + '/' + Math.round(seconds * 100);
}
export function decodeChallenge(hash) {
  const m = /^#race\/(bike|rally)\/([0-9a-z]{2,4})\/([0-9]{4,6})$/.exec(hash);
  if (!m) return null;
  const day = parseInt(m[2], 36),
    time = Number(m[3]) / 100;
  if (day < 1000 || day > 100000 || time < (m[1] === 'rally' ? 11 : 14) || time > 3600) return null;
  return { vehicle: m[1], day, time };
}
