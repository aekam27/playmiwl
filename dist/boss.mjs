import {
  COURT,
  TILES,
  attacks,
  strike,
  constrain,
  arrival,
  place,
  approach,
  fight,
  bossZ,
} from './three/combat.mjs';
export { COURT, TILES };
import { GameEngine } from './platformer.mjs';

// Both views share the floor height. The 3D battle uses the circular court in combat.mjs.
export const FLOOR = 320;
export const BOSSES = {
  bramble: {
    index: -2,
    world: 0,
    id: 'bramble',
    name: 'Baron Bramble',
    tip: 'Jump over Biscuit',
    hint: 'Jump on cue or reflect a charge with Moonshield.',
    victory: 'Biscuit has decided to take a nap.',
  },
  vesper: {
    index: -3,
    world: 1,
    id: 'vesper',
    name: 'Lord Vesper',
    tip: 'Watch the strings',
    hint: 'Jump over low sweeps. Stay down when Pip flies high.',
    victory: 'The strings snapped. Pip finally gets to call the shots.',
  },
  byte: {
    index: -4,
    world: 2,
    id: 'byte',
    name: 'Byte',
    tip: 'Don’t believe Byte',
    hint: 'Dodge the gossip. Stand on the glowing check mark.',
    victory: 'Miwl checked the facts. Byte has gone offline.',
  },
};
export const STORY_BOSSES = { 1: 'bramble', 4: 'vesper', 8: 'byte' };
export const DIVIDE = 179;
const room = {
  width: 520,
  wing: true,
  start: { x: 122, y: FLOOR - 32 },
  platforms: [{ x: 0, y: FLOOR, w: 520, h: 100 }],
  checkpoints: [],
  hazards: [],
  // This arena ends after the last dodge. There is no reachable flag.
  goal: { x: 600, y: 0, w: 0, h: 0 },
};
const charges = [
  { call: 'Biscuit, get him!', warning: 1.15, speed: 260 },
  { call: 'Get that owl!', warning: 1.02, speed: 310 },
  { call: 'Pounce, Biscuit!', warning: 1.28, speed: 329, lift: 19 },
  { call: 'Again! Chop chop!', warning: 0.85, speed: 353 },
  { call: 'One last pounce!', warning: 1.07, speed: 382, lift: 28 },
];
const sweeps = [
  { call: 'Pip, sweep low!', warning: 1.3, speed: 245 },
  { call: 'Fly high, Pip!', warning: 1.1, speed: 275, high: true },
  { call: 'Down low. Now!', warning: 1.13, speed: 302 },
  { call: 'Another low sweep!', warning: 0.95, speed: 343 },
  { call: 'Take to the air!', warning: 0.88, speed: 380, high: true },
];
const rumors = [
  { call: 'I heard LEFT is safe!', side: 'right', warning: 2.5 },
  { call: 'Pip says go RIGHT!', side: 'left', warning: 2.12 },
  { call: 'They say LEFT wins!', side: 'right', warning: 1.86 },
  { call: 'Trust me. Go LEFT!', side: 'right', warning: 1.62 },
  { call: 'Everyone went RIGHT!', side: 'left', warning: 1.44 },
];
const left = 28,
  right = 340;

// In the courtyard, x is distance toward the throne and side is left/right.
// Renderer, touch input and collision use the same units as the island game.
const targets = [1, 2, 3, 1, 0];
const encounters = {
  bramble: { tip: 'Dodge Biscuit’s charge', hint: 'Dodge the charge. Jump over the shockwave.' },
  vesper: { tip: 'Escape the sweep', hint: 'Jump the low sweep. Stay down when Pip swings high.' },
  byte: {
    tip: 'Find the true signal',
    hint: 'Ignore Byte. Move onto the teal check mark before the gossip lands.',
  },
};
export class BossBattle extends GameEngine {
  constructor(id, waves = 5, source = {}, depth = false) {
    super([
      depth
        ? {
            ...room,
            walkSpeed: 216,
            start: { x: COURT.center - 13 - (id === 'byte' ? 23 : 129), y: FLOOR - 32 },
            depth: true,
          }
        : room,
    ]);
    this.bossZ = bossZ(id);
    this.floor = FLOOR;
    this.depth = depth;
    this.battle = true;
    this.id = id;
    this.foe = depth ? { ...BOSSES[id], ...encounters[id] } : BOSSES[id];
    this.passes =
      depth && attacks[id] ? attacks[id] : id === 'byte' ? rumors : id === 'vesper' ? sweeps : charges;
    this.waves = waves;
    this.feathers = source.feathers ?? 0;
    this.checkpointIndex = source.checkpoint ?? -1;
    this.stageAttempts = source.attempts ?? 1;
    this.elapsed = source.seconds ?? 0;
    this.start();
    this.prepare();
  }
  prepare() {
    this.phase = 'ready';
    this.done = 0;
    this.clock = 0;
    this.path = this.depth && this.id !== 'byte' ? strike(this.pass, this.player, this.assist) : null;
    this.runnerX = this.path?.start.x ?? right;
    this.runnerSide = this.path?.start.side ?? 0;
    this.runnerY = FLOOR;
    this.primed = false;
    if (this.path) {
      this.runnerX = COURT.center - 38;
      this.runnerSide = this.id === 'vesper' ? -78 : 81;
      this.runnerY = FLOOR - (this.id === 'vesper' ? 9 : 0);
    }
    this.direction = -1;
    this.held = false;
    this.trace = [];
    this.jumping = 0;
    this.announced = false;
    this.event = null;
    this.levelTime = 0;
  }
  retry() {
    // Adventure checkpoints belong to the outside stage. The safe spawn for this
    // encounter is the room’s own spawn, even on a browser reload.
    const checkpoint = this.checkpointIndex;
    this.checkpointIndex = -1;
    super.retry();
    this.checkpointIndex = checkpoint;
    this.prepare();
  }
  raiseShield() {
    if (!['ready', 'order', 'run', 'impact'].includes(this.phase) || !super.raiseShield()) return false;
    this.recharge = 2;
    // Cover a full order even in gentle mode. A completed round always
    // clears any remaining time, so a charge can reflect only one attack.
    this.shield = this.depth ? 4.15 : 3.5;
    return true;
  }
  get safeTile() {
    return targets[this.done % targets.length];
  }
  get currentTile() {
    const p = this.player;
    return Number(p.side > 0) + 2 * Number(p.x + 13 > COURT.center);
  }
  get onTile() {
    const target = TILES[this.safeTile],
      p = this.player;
    return (
      this.currentTile === this.safeTile &&
      Math.abs(p.side - target.side) <= COURT.half * 0.5 &&
      Math.abs(p.x + 13 - target.x) <= 41
    );
  }
  get crossingTime() {
    return arrival(this);
  }
  moveInCourt() {
    constrain(this.player, this.id);
    if (this.phase === 'ready') {
      this.order();
      return;
    }
    if (this.phase === 'rest' || this.phase === 'reflect') {
      const bounce = this.phase === 'reflect';
      const u = Math.min(1, this.clock / (bounce ? 0.58 : (this.restDuration ?? 0.69)));
      if (this.path) {
        if (bounce) {
          const pt = approach(this.returnFrom, this.path.start, u, false);
          pt.lift += 81 * Math.sin(u * Math.PI);
          place(this, pt);
        } else {
          place(this, { ...this.returnFrom, lift: this.returnFrom.lift * (1 - u) });
        }
      }
      if (u === 1) {
        if (bounce) this.dodge();
        else this.order();
      }
      return;
    }
    if (this.id === 'byte') {
      if (this.clock >= this.warning) {
        if (this.onTile) this.dodge();
        else this.caught();
      }
      return;
    }
    fight(this);
  }
  rememberRunner() {
    this.returnFrom = { x: this.runnerX, side: this.runnerSide, lift: FLOOR - this.runnerY };
  }
  get pass() {
    return this.passes[Math.min(this.done, this.waves - 1)];
  }
  get line() {
    if (this.phase === 'reflect')
      return this.id === 'byte'
        ? 'Message bounced?!'
        : this.id === 'bramble'
          ? 'Biscuit, come back!'
          : 'Who pulled that?!';
    if (this.id === 'vesper')
      return (
        {
          ready: 'Pip obeys my every word.',
          caught: 'Just as I ordered.',
          rest: 'Again, Pip!',
          won: 'My strings!',
        }[this.phase] || this.pass.call
      );
    if (this.id === 'byte')
      return (
        {
          ready: 'Psst… heard the news?',
          caught: 'You fell for it!',
          rest: 'New rumor incoming…',
          won: 'Who leaked the truth?!',
        }[this.phase] || this.pass.call
      );
    switch (this.phase) {
      case 'ready':
        return this.deaths ? 'Tea break over?' : 'Oh, look. An owl.';
      case 'caught':
        return 'Good boy, Biscuit!';
      case 'rest':
        return 'You missed.';
      case 'won':
        return 'Biscuit? …Biscuit?!';
      default:
        return this.pass.call;
    }
  }
  get speed() {
    if (this.path) {
      const { points, duration } = this.path;
      return (
        points.reduce(
          (d, p, i) => (i ? d + Math.hypot(p.side - points[i - 1].side, p.x - points[i - 1].x) : 0),
          0,
        ) / duration
      );
    }
    return (this.pass.speed ?? 0) * (this.assist ? 0.78 : 1);
  }
  get warning() {
    return this.pass.warning + (this.assist ? 0.23 : 0) + (this.depth && this.id === 'byte' ? 0.47 : 0);
  }
  get cue() {
    if (this.id === 'byte' || this.pass.high || !['order', 'run'].includes(this.phase)) return false;
    const eta = this.depth
      ? this.crossingTime
      : ((this.player.x + 13 - this.runnerX) * this.direction) / this.speed;
    const wait = this.phase === 'order' ? this.warning - this.clock : 0;
    return eta >= 0 && wait + eta < (this.depth ? 0.416 : 0.49);
  }
  get cueText() {
    if (this.phase === 'reflect') return 'Reflected!';
    if (this.phase === 'caught') return this.id === 'byte' ? 'Fake news!' : 'Caught!';
    if (this.phase === 'rest') return this.id === 'byte' ? 'Fact checked!' : 'Nice dodge!';
    if (this.phase === 'won') return 'You did it!';
    if (this.phase === 'ready') return '';
    if (this.shield > 0) return 'Moonshield!';
    if (this.depth) {
      if (this.id === 'byte') return this.onTile ? 'Hold here!' : TILES[this.safeTile].name + '!';
      if (this.phase === 'impact') return 'Shockwave!';
      if (this.pass.high) return 'Stay low!';
      if (this.cue) return 'Jump!';
      if (this.crossingTime === Infinity || this.crossingTime < 0) return 'Path clear';
      if (this.pass.slam) return 'Leave the circle!';
      return this.id === 'vesper' ? 'Dodge the sweep!' : 'Sidestep!';
    }
    if (this.id === 'byte') return 'Go ' + this.pass.side + '!';
    if (this.pass.high) return 'Stay low!';
    if (this.cue) return 'Jump!';
    return (this.player.x + 13 - this.runnerX) * this.direction > 0 ? 'Get ready…' : '';
  }
  caught() {
    if (this.depth) this.rememberRunner();
    if (this.shield > 0) {
      this.phase = 'reflect';
      this.clock = 0;
      this.reflectX = this.runnerX;
      this.reflectY = this.runnerY;
      this._emit('reflect');
      return;
    }
    this.phase = 'caught';
    this.clock = 0;
    this._emit('caught', { x: this.player.x + 13, y: this.player.y });
  }
  dodge() {
    if (this.depth) this.rememberRunner();
    if (this.phase !== 'reflect') this.recharge = Math.max(0, this.recharge - 1);
    this.shield = 0;
    this.done++;
    this.clock = 0;
    this.phase = this.done === this.waves ? 'won' : 'rest';
    if (this.phase === 'won') this.mode = 'cleared';
    this._emit('dodged', { x: this.player.x + 13, y: this.player.y });
  }
  order() {
    if (this.depth && this.id !== 'byte') {
      this.from = { x: this.runnerX, side: this.runnerSide, lift: FLOOR - this.runnerY };
      this.path = strike(this.pass, this.player, this.assist);
      this.primed = false;
    }
    this.phase = 'order';
    this.clock = 0;
    this.announced = false;
    this._emit('order', { line: this.pass.call });
  }
  step(dt, input = {}) {
    if (this.mode !== 'playing' || !Number.isFinite(dt) || dt <= 0) return;
    let left = Math.min(dt, 0.1);
    while (left > 1e-8 && this.mode === 'playing') {
      const delta = Math.min(1 / 120, left);
      this.advance(delta, input);
      if (input.jumpPressed) input = { ...input, jumpPressed: false };
      left -= delta;
      if (this.phase === 'ready') break;
    }
  }
  advance(dt, input) {
    this.clock += dt;
    if (this.phase === 'caught') {
      if (this.clock >= 0.68) {
        this.retry();
        this.deaths++;
        this._emit('death', { cause: this.id, x: this.player.x, y: this.player.y });
      }
      return;
    }
    // A tap clears a ground charge even on short touch input. Allow an extra
    // flap as in the rest of the adventure, but never repeat a held button.
    if (input.jumpPressed || (input.jump && !this.held)) this.jumping = 0.25;
    this.held = !!input.jump;
    this.jumping = Math.max(0, this.jumping - dt);
    super.step(dt, { ...input, jump: !!input.jump || this.jumping > 0 });
    if (this.depth) {
      this.moveInCourt();
      return;
    }
    const p = this.player;
    if (p.x < 78 || p.x > 254) {
      p.x = Math.max(78, Math.min(p.x, 254));
      p.vx = 0;
    }
    if (this.phase === 'ready') {
      this.order();
      return;
    }
    if (this.phase === 'reflect') {
      const t = Math.min(1, this.clock / 0.54);
      const origin = this.direction < 0 ? right : left;
      this.runnerX = this.reflectX + (origin - this.reflectX) * t;
      this.runnerY = this.reflectY + (FLOOR - this.reflectY) * t - 53 * Math.sin(t * Math.PI);
      if (t === 1) this.dodge();
      return;
    }
    if (this.phase === 'rest') {
      if (this.clock >= 0.56) this.order();
      return;
    }
    if (this.id === 'byte') {
      if (this.clock >= this.warning) {
        const side = p.x + 13 < DIVIDE ? 'left' : 'right';
        if (side === this.pass.side) this.dodge();
        else this.caught();
      }
      return;
    }
    if (this.pass.high) this.runnerY = FLOOR - 85 * Math.min(1, this.clock * 3);
    if (this.phase === 'order' && this.clock >= this.warning) {
      this.phase = 'run';
      this.clock = 0;
      this._emit(this.id === 'bramble' ? 'bark' : 'swoop');
    }
    if (!this.announced && this.cue) {
      this.announced = true;
      this._emit('jumpCue');
    }
    if (this.phase !== 'run') return;
    this.runnerX += this.speed * this.direction * dt;
    const progress = Math.max(0, Math.min(1, (this.runnerX - left) / (right - left)));
    this.runnerY = FLOOR - (this.pass.high ? 85 : (this.pass.lift || 0) * Math.sin(progress * Math.PI));
    // Generous inset keeps a scarf tip or a stray ear from costing the player a try.
    if (Math.abs(p.x + 13 - this.runnerX) < 29 && p.y + p.h > this.runnerY - 30 && p.y + 4 < this.runnerY) {
      this.caught();
      return;
    }
    if (this.runnerX <= left || this.runnerX >= right) {
      this.runnerX = this.direction === -1 ? left : right;
      this.runnerY = FLOOR;
      this.direction *= -1;
      this.dodge();
    }
  }
}
