/** A small, deterministic platformer. Coordinates are in a 960 × 420 world. */
export const WORLD = Object.freeze({ width: 960, height: 420 });

const freezeLevel = (level) => {
  for (const list of [level.platforms, level.hazards, level.checkpoints]) {
    for (const item of list) {
      if (item.spawn) Object.freeze(item.spawn);
      if (item.motion) Object.freeze(item.motion);
      if (item.timing) Object.freeze(item.timing);
      Object.freeze(item);
    }
    Object.freeze(list);
  }
  Object.freeze(level.start);
  Object.freeze(level.goal);
  return Object.freeze(level);
};

export const LEVELS = Object.freeze([
  freezeLevel({
    name: 'A little courage',
    subtitle: 'You don’t have to see the whole way. Just take the next jump.',
    platforms: [
      { x: 0, y: 350, w: 220, h: 70 },
      { x: 280, y: 330, w: 200, h: 90 },
      { x: 540, y: 300, w: 170, h: 120 },
      { x: 770, y: 350, w: 190, h: 70 },
    ],
    hazards: [],
    start: { x: 42, y: 318 },
    checkpoints: [{ x: 385, y: 270, w: 34, h: 60, spawn: { x: 390, y: 298 } }],
    goal: { x: 895, y: 290, w: 38, h: 60 },
  }),
  freezeLevel({
    name: 'One step higher',
    subtitle: 'A new angle. A little patience. Another try.',
    platforms: [
      { x: 0, y: 350, w: 180, h: 70 },
      { x: 240, y: 300, w: 135, h: 120 },
      { x: 435, y: 250, w: 130, h: 170 },
      { x: 625, y: 300, w: 125, h: 120 },
      { x: 815, y: 350, w: 145, h: 70 },
    ],
    hazards: [],
    start: { x: 38, y: 318 },
    checkpoints: [{ x: 480, y: 190, w: 34, h: 60, spawn: { x: 490, y: 218 } }],
    goal: { x: 895, y: 290, w: 38, h: 60 },
  }),
  freezeLevel({
    name: 'Still going',
    subtitle: 'Not the first try. Your next one.',
    platforms: [
      { x: 0, y: 350, w: 205, h: 70 },
      { x: 265, y: 325, w: 220, h: 95 },
      { x: 545, y: 280, w: 180, h: 140 },
      { x: 785, y: 330, w: 175, h: 90 },
    ],
    hazards: [
      { x: 360, y: 309, w: 30, h: 16 },
      { x: 875, y: 314, w: 24, h: 16 },
    ],
    start: { x: 40, y: 318 },
    checkpoints: [{ x: 600, y: 220, w: 34, h: 60, spawn: { x: 610, y: 248 } }],
    goal: { x: 918, y: 270, w: 32, h: 60 },
  }),
  freezeLevel({
    name: 'Less floor. Same idea.',
    subtitle: 'Smaller landing spots. Take a breath before the next one.',
    platforms: [
      { x: 0, y: 350, w: 165, h: 70 },
      { x: 225, y: 315, w: 90, h: 105 },
      { x: 375, y: 280, w: 90, h: 140 },
      { x: 525, y: 250, w: 100, h: 170 },
      { x: 685, y: 295, w: 90, h: 125 },
      { x: 835, y: 350, w: 125, h: 70 },
    ],
    hazards: [],
    start: { x: 35, y: 318 },
    checkpoints: [{ x: 555, y: 190, w: 34, h: 60, spawn: { x: 560, y: 218 } }],
    goal: { x: 915, y: 290, w: 32, h: 60 },
  }),
  freezeLevel({
    name: 'The problem moved',
    subtitle: 'Orange patrols have a route. Watch it. Then make yours.',
    platforms: [
      { x: 0, y: 350, w: 205, h: 70 },
      { x: 265, y: 325, w: 220, h: 95 },
      { x: 545, y: 280, w: 180, h: 140 },
      { x: 785, y: 330, w: 175, h: 90 },
    ],
    hazards: [
      { x: 365, y: 309, w: 26, h: 16, motion: { axis: 'x', distance: 18, period: 2.8 } },
      { x: 880, y: 314, w: 24, h: 16, motion: { axis: 'x', distance: 12, period: 2.4 } },
    ],
    start: { x: 40, y: 318 },
    checkpoints: [{ x: 600, y: 220, w: 34, h: 60, spawn: { x: 610, y: 248 } }],
    goal: { x: 925, y: 270, w: 28, h: 60 },
  }),
  freezeLevel({
    name: 'Wait for it',
    subtitle: 'Striped gates blink off. Waiting is also a move.',
    platforms: [
      { x: 0, y: 350, w: 220, h: 70 },
      { x: 280, y: 330, w: 200, h: 90 },
      { x: 540, y: 300, w: 170, h: 120 },
      { x: 770, y: 350, w: 190, h: 70 },
    ],
    hazards: [
      { x: 365, y: 150, w: 18, h: 180, timing: { period: 4, on: 1.7, phase: 0 } },
      { x: 846, y: 170, w: 18, h: 180, timing: { period: 4.4, on: 1.9, phase: 0.5 } },
    ],
    start: { x: 42, y: 318 },
    checkpoints: [{ x: 425, y: 270, w: 34, h: 60, spawn: { x: 430, y: 298 } }],
    goal: { x: 915, y: 290, w: 32, h: 60 },
  }),
  freezeLevel({
    name: 'A smaller margin',
    subtitle: 'Narrow ledges. One patrol. No points for rushing.',
    platforms: [
      { x: 0, y: 350, w: 165, h: 70 },
      { x: 225, y: 300, w: 100, h: 120 },
      { x: 385, y: 260, w: 170, h: 160 },
      { x: 615, y: 300, w: 110, h: 120 },
      { x: 790, y: 340, w: 170, h: 80 },
    ],
    hazards: [
      { x: 455, y: 244, w: 24, h: 16, motion: { axis: 'x', distance: 16, period: 2.5 } },
      { x: 860, y: 324, w: 28, h: 16 },
    ],
    start: { x: 35, y: 318 },
    checkpoints: [{ x: 637, y: 240, w: 34, h: 60, spawn: { x: 642, y: 268 } }],
    goal: { x: 925, y: 280, w: 28, h: 60 },
  }),
  freezeLevel({
    name: 'One more, for real',
    subtitle: 'Everything you learned. Still unlimited attempts.',
    platforms: [
      { x: 0, y: 350, w: 160, h: 70 },
      { x: 220, y: 310, w: 110, h: 110 },
      { x: 390, y: 280, w: 190, h: 140 },
      { x: 640, y: 310, w: 110, h: 110 },
      { x: 810, y: 350, w: 150, h: 70 },
    ],
    hazards: [
      { x: 465, y: 100, w: 18, h: 180, timing: { period: 3.6, on: 1.8, phase: 0.4 } },
      { x: 875, y: 334, w: 22, h: 16, motion: { axis: 'x', distance: 14, period: 2 } },
    ],
    start: { x: 35, y: 318 },
    checkpoints: [{ x: 528, y: 220, w: 34, h: 60, spawn: { x: 533, y: 248 } }],
    goal: { x: 930, y: 290, w: 26, h: 60 },
  }),
  freezeLevel({
    name: 'The stubborn flag',
    subtitle: 'The narrow route. Also, this flag insists on two retries. Yes, really.',
    requiredRetries: 2,
    platforms: [
      { x: 0, y: 350, w: 145, h: 70 },
      { x: 210, y: 295, w: 105, h: 125 },
      { x: 380, y: 250, w: 200, h: 170 },
      { x: 645, y: 300, w: 95, h: 120 },
      { x: 810, y: 350, w: 150, h: 70 },
    ],
    hazards: [
      { x: 455, y: 70, w: 18, h: 180, timing: { period: 3.4, on: 1.9, phase: 0.3 } },
      { x: 875, y: 334, w: 26, h: 16, motion: { axis: 'x', distance: 16, period: 1.8 } },
    ],
    start: { x: 32, y: 318 },
    checkpoints: [{ x: 530, y: 190, w: 34, h: 60, spawn: { x: 535, y: 218 } }],
    goal: { x: 931, y: 290, w: 25, h: 60 },
  }),
]);

const PHYSICS = Object.freeze({
  speed: 250,
  acceleration: 2600,
  friction: 3000,
  airFriction: 1700,
  gravity: 1500,
  jumpSpeed: 550,
  releasedJumpSpeed: 225,
  terminalSpeed: 850,
  coyoteTime: 0.11,
  bufferTime: 0.14,
  step: 1 / 120,
});
const EPSILON = 0.00001;
const overlap = (a, b) =>
  (b.half == null || Math.abs(a.side - b.side) < b.half + 7) &&
  a.x < b.x + b.w &&
  a.x + a.w > b.x &&
  a.y < b.y + b.h &&
  a.y + a.h > b.y;
const approach = (value, target, change) =>
  value < target ? Math.min(target, value + change) : Math.max(target, value - change);

export class GameEngine {
  constructor(levels = LEVELS) {
    this.levels = levels;
    this.assist = false;
    this.trace = [];
    this.reset();
  }

  get level() {
    return this.levels[this.levelIndex];
  }
  get stageRetries() {
    return this.stageAttempts - 1;
  }
  get retriesRemaining() {
    return Math.max(0, (this.level.requiredRetries || 0) - this.stageRetries);
  }

  // Predict a landing at the current horizontal speed. Include the half-step
  // from semi-implicit Euler and sample sliding ledges at touchdown time.
  landing() {
    const p = this.player;
    if (!this.level.depth || p.grounded) return null;
    const g = PHYSICS.gravity;
    const v = p.vy + PHYSICS.step * g * 0.5;
    let hit = null;
    for (const b of this.level.platforms) {
      const d = v * v + 2 * g * (b.y - p.y - p.h);
      if (d < 0) continue;
      const t = (Math.sqrt(d) - v) / g;
      if (t < 0 || t > 1.1 || t >= (hit?.t ?? Infinity)) continue;
      const left = b.x + (b.slide || 0) * Math.sin((this.levelTime + t) * 1.8);
      const x = p.x + 13 + p.vx * t,
        side = p.side + p.vs * t;
      if (x >= left && x <= left + b.w && Math.abs(side - b.side) <= b.half) hit = { x, y: b.y, side, t };
    }
    return hit;
  }

  /** Single source of truth for drawing and collision. Retry restarts the rhythm. */
  get platforms() {
    return this.level.platforms.map((p) =>
      p.slide ? { ...p, x: p.x + p.slide * Math.sin(this.levelTime * 1.8) } : p,
    );
  }

  // Restore only the last safe landing. No player coordinates come from storage.
  resume({ checkpoint, attempts, feathers, seconds }) {
    this.checkpointIndex = checkpoint;
    this.stageAttempts = attempts;
    this.feathers = feathers;
    this.elapsed = seconds;
    this._spawn();
  }

  get hazards() {
    return this.level.hazards.map((h) => {
      const result = { ...h, active: true, warning: false };
      if (h.motion)
        result[h.motion.axis] +=
          Math.sin((this.levelTime * Math.PI * 2) / h.motion.period) * h.motion.distance;
      // A short dwell while the carriage reverses leaves room to slip past.
      if (h.sweep)
        result.side += (h.sweep * Math.tanh(1.4 * Math.sin(this.levelTime * 2.3))) / Math.tanh(1.4);
      if (h.timing) {
        const phase = (this.levelTime + h.timing.phase) % h.timing.period;
        result.active = phase < h.timing.on;
        result.warning = !result.active && h.timing.period - phase < 0.35;
        result.untilToggle = result.active ? h.timing.on - phase : h.timing.period - phase;
      }
      return result;
    });
  }

  reset() {
    this.feathers = 0;
    this.levelIndex = 0;
    this.mode = 'ready';
    this.attempts = 1;
    this.stageAttempts = 1;
    this.deaths = 0;
    this.elapsed = 0;
    this.checkpointIndex = -1;
    this.event = null;
    this.trace = [];
    this._spawn();
  }

  start() {
    if (this.mode !== 'ready') return false;
    this.mode = 'playing';
    this._emit('start');
    return true;
  }

  /** Manual retry keeps the earned checkpoint and does not count as a death. */
  retry() {
    if (this.mode === 'won') return false;
    this.attempts += 1;
    this.stageAttempts += 1;
    this.mode = 'playing';
    this._spawn();
    this._emit('retry');
    return true;
  }

  nextLevel() {
    if (this.mode !== 'cleared') return false;
    if (this.levelIndex + 1 >= this.levels.length) return false;
    this.feathers = 0;
    this.levelIndex += 1;
    this.stageAttempts = 1;
    this.checkpointIndex = -1;
    this.mode = 'playing';
    this.trace = [];
    this._spawn();
    this._emit('start');
    return true;
  }

  selectLevel(index) {
    if (!Number.isInteger(index) || index < 0 || index >= this.levels.length) return false;
    this.feathers = 0;
    this.levelIndex = index;
    this.stageAttempts = 1;
    this.checkpointIndex = -1;
    this.mode = 'playing';
    this.trace = [];
    this._spawn();
    this._emit('start');
    return true;
  }

  setAssist(value) {
    this.assist = Boolean(value);
  }

  raiseShield() {
    if (this.mode !== 'playing' || !this.level.wing || this.recharge || this.shield > 0) return false;
    this.shield = 2;
    this.recharge = 1;
    return true;
  }

  _spawn() {
    this.shield = 0;
    this.recharge = 0;
    this._floor = null;
    this.wing = false;
    this.levelTime = 0;
    const spawn =
      this.checkpointIndex >= 0 ? this.level.checkpoints[this.checkpointIndex].spawn : this.level.start;
    this.player = {
      x: spawn.x,
      y: spawn.y,
      side: spawn.side ?? 0,
      vs: 0,
      w: 26,
      h: 32,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
    };
    this._coyote = this.assist ? 0.16 : PHYSICS.coyoteTime;
    if (this.level.depth) {
      this.dashWait = 0;
      Object.assign(this.player, { dash: 0, dashX: 0, dashSide: 0 });
    }
    this._jumpBuffer = 0;
    this._wasJumpHeld = false;
    this._traceTimer = 0;
  }

  _emit(type, data = {}) {
    this.event = { type, levelIndex: this.levelIndex, checkpointIndex: this.checkpointIndex, ...data };
  }

  _die(cause) {
    const { x, y } = this.player;
    this.deaths += 1;
    this.attempts += 1;
    this.stageAttempts += 1;
    this._spawn();
    this._emit('death', { cause, x, y });
  }

  _jump() {
    this.wing = !!this.level.wing;
    this.player.vy = -(PHYSICS.jumpSpeed + (this.assist ? 30 : 0));
    this.player.grounded = false;
    this._coyote = 0;
    this._jumpBuffer = 0;
    this._emit('jump', { x: this.player.x, y: this.player.y });
  }

  /**
   * Input is level-based; jumpPressed is an optional edge supplied by the UI.
   * Splitting dt internally keeps collision stable at 60 Hz as well as 120 Hz.
   * Long tab suspensions are intentionally discarded rather than fast-forwarded.
   */
  step(dt, input = {}) {
    if (this.mode !== 'playing' || !Number.isFinite(dt) || dt <= 0) return;
    // A dash carries the player about 1.5 metres on top of normal running.
    // It never bypasses the collision tests or grants extra airtime.
    if (this.level.depth && input.dashPressed && !this.dashWait) {
      const p = this.player;
      const x = input.forward ?? Number(!!input.right) - Number(!!input.left);
      const side = input.steer || 0;
      const len = Math.hypot(x, side);
      p.dashX = len ? x / len : 1;
      p.dashSide = len ? side / len : 0;
      p.dash = 1;
      this.dashWait = 1.12;
      this._emit('dash', { x: p.x + 13, y: p.y + 17 });
    }
    const held = Boolean(input.jump);
    const pressed = Boolean(input.jumpPressed) || (held && !this._wasJumpHeld);
    this._wasJumpHeld = held;
    if (pressed) this._jumpBuffer = this.assist ? 0.19 : PHYSICS.bufferTime;
    let remaining = Math.min(dt, 0.1);
    while (remaining > EPSILON && this.mode === 'playing') {
      const slice = Math.min(remaining, PHYSICS.step);
      const died = this._tick(slice, input, held);
      remaining -= slice;
      if (died) break; // The respawn is stationary for the rest of this render frame.
    }
  }

  _tick(dt, input, held) {
    const p = this.player;
    this.elapsed += dt;
    this.shield = Math.max(0, this.shield - dt);
    const floor = this.level.platforms[this._floor];
    const shift =
      floor?.slide && p.grounded
        ? floor.slide * (Math.sin((this.levelTime + dt) * 1.8) - Math.sin(this.levelTime * 1.8))
        : 0;
    this.levelTime += dt;
    const terrain = this.platforms;
    p.x += shift;
    if (p.grounded) this._coyote = this.assist ? 0.16 : PHYSICS.coyoteTime;
    else this._coyote = Math.max(0, this._coyote - dt);

    if (this._jumpBuffer > 0 && this._coyote > 0) this._jump();
    else if (this._jumpBuffer > 0 && this.wing) {
      // A second press gives one real flap. Holding jump never repeats it.
      this.wing = false;
      p.vy = this.assist ? -515 : -475;
      this._jumpBuffer = 0;
      this._emit('flap', { x: p.x, y: p.y });
    }
    this._jumpBuffer = Math.max(0, this._jumpBuffer - dt);
    if (!held && p.vy < -PHYSICS.releasedJumpSpeed) p.vy = -PHYSICS.releasedJumpSpeed;

    const direction = input.forward ?? Number(Boolean(input.right)) - Number(Boolean(input.left));
    let extra = 0;
    if (this.level.depth) {
      this.dashWait = Math.max(0, this.dashWait - dt);
      p.dash = Math.max(0, p.dash - dt / 0.22);
      extra = 440 * Math.sin(p.dash * Math.PI) ** 2;
      const strafe = Math.max(-1, Math.min(1, input.steer || 0));
      p.vs = approach(p.vs, strafe * (this.level.walkSpeed ?? 188), (p.grounded ? 1380 : 960) * dt);
      const before = p.side;
      p.side += (p.vs + p.dashSide * extra) * dt;
      for (const q of terrain) {
        if (overlap(p, q) && Math.abs(before - q.side) >= q.half + 7) {
          p.side = before;
          p.vs = 0;
          break;
        }
      }
    }
    if (direction) {
      p.facing = direction;
      p.vx = approach(p.vx, direction * (this.level.walkSpeed ?? PHYSICS.speed), PHYSICS.acceleration * dt);
    } else {
      p.vx = approach(p.vx, 0, (p.grounded ? PHYSICS.friction : PHYSICS.airFriction) * dt);
    }

    const forwardSpeed = p.vx + (extra ? p.dashX * extra : 0);
    p.x += forwardSpeed * dt;
    for (const platform of terrain) {
      if (!overlap(p, platform)) continue;
      if (forwardSpeed > 0) p.x = platform.x - p.w;
      else if (forwardSpeed < 0) p.x = platform.x + platform.w;
      p.vx = 0;
    }
    if (p.x < 0) {
      p.x = 0;
      p.vx = 0;
    }
    if (p.x + p.w > (this.level.width || WORLD.width)) {
      p.x = (this.level.width || WORLD.width) - p.w;
      p.vx = 0;
    }

    p.vy = Math.min(PHYSICS.terminalSpeed, p.vy + PHYSICS.gravity * dt);
    const oldY = p.y;
    p.y += p.vy * dt;
    p.grounded = false;
    for (const platform of terrain) {
      if (!overlap(p, platform)) continue;
      if (p.vy >= 0 && oldY + p.h <= platform.y + EPSILON) {
        p.y = platform.y - p.h;
        p.vy = 0;
        p.grounded = true;
        this.wing = false;
        this._floor = terrain.indexOf(platform);
      } else if (p.vy < 0 && oldY >= platform.y + platform.h - EPSILON) {
        p.y = platform.y + platform.h;
        p.vy = 0;
      }
    }

    // Small inset hitbox makes drawn spike tips less punishing than solid blocks.
    const hurtbox = { side: p.side, x: p.x + 4, y: p.y + 3, w: p.w - 8, h: p.h - 5 };
    for (const hazard of this.hazards) {
      if (!this.shield && hazard.active && overlap(hurtbox, hazard)) {
        this._die(this.level.depth && hazard.timing ? 'laser' : hazard.sweep ? 'saw' : 'spike');
        return true;
      }
    }
    if (p.y > WORLD.height + (this.level.depth ? 90 : 12)) {
      this._die('pit');
      return true;
    }

    // Sweep authored pickups in simulation time, independent of display rate.
    for (const [i, f] of (this.level.feathers || []).entries()) {
      if (
        !(this.feathers & (1 << i)) &&
        Math.hypot(p.x + 13 - f.x, p.y + 15 - f.y, p.side - (f.side ?? 0)) < (this.level.depth ? 46 : 31)
      ) {
        this.feathers |= 1 << i;
        this.recharge = 0;
        if (this.level.depth) this.dashWait = 0;
        this._emit('feather', f);
      }
    }
    for (let index = 0; index < this.level.checkpoints.length; index += 1) {
      if (index > this.checkpointIndex && overlap(p, this.level.checkpoints[index])) {
        this.checkpointIndex = index;
        this._emit('checkpoint', { x: p.x, y: p.y });
      }
    }

    if (overlap(p, this.level.goal)) {
      if (this.retriesRemaining > 0) {
        const failedAttempt = this.stageAttempts;
        this._die('stubborn-flag');
        this._emit('deniedgoal', {
          failedAttempt,
          nextAttempt: this.stageAttempts,
          retriesRemaining: this.retriesRemaining,
        });
        return true;
      }
      this.mode = this.levelIndex === this.levels.length - 1 ? 'won' : 'cleared';
      p.vx = 0;
      this._emit(this.mode === 'won' ? 'win' : 'clear');
      return false;
    }
    // A buffered press on the way down fires on the exact landing frame.
    if (p.grounded && this._jumpBuffer > 0) this._jump();
    this._traceTimer += dt;
    if (this._traceTimer >= 0.075) {
      this._traceTimer = 0;
      this.trace.push({ x: p.x + p.w / 2, y: p.y + p.h / 2 });
      if (this.trace.length > 32) this.trace.shift();
    }
    return false;
  }
}
