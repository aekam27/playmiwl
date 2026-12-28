// A little music box score, effects and a continuous two-oscillator motor.
// Audio is unlocked by a deliberate gesture and falls back to silent play.
export class Sound {
  constructor(profile) {
    this.profile = profile;
    this.beat = 0;
  }
  // Opening a direct challenge link can skip the normal Start gesture.
  // Allocate the device while loading the scene, then leave it silent and
  // disconnected until a deliberate input calls unlock().
  prepare() {
    if (this.ctx || this.idle || this.profile.muted || !this.profile.settings.sfx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    try {
      const ctx = new Ctx();
      this.idle = ctx;
      if (ctx.state === 'running') ctx.suspend().catch(() => {});
    } catch {}
  }
  unlock() {
    try {
      if (!this.ctx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        this.ctx = this.idle?.state === 'suspended' ? this.idle : new Ctx();
        if (this.idle && this.idle !== this.ctx) this.idle.close().catch(() => {});
        this.idle = null;
        this.master = this.ctx.createGain();
        this.master.connect(this.ctx.destination);
        this.score = this.ctx.createGain();
        this.score.connect(this.master);
        this.fx = this.ctx.createGain();
        this.fx.connect(this.master);
        this.motor = this.ctx.createGain();
        this.motor.gain.value = 0;
        this.motor.connect(this.fx);
        // Band-limited wind rises with forward speed and the rush of a dive.
        const ctx = this.ctx,
          buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        this.noise = buffer;
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1;
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;
        this.air = ctx.createBiquadFilter();
        this.air.type = 'bandpass';
        this.air.Q.value = 0.83;
        this.wind = ctx.createGain();
        this.wind.gain.value = 0;
        noise.connect(this.air).connect(this.wind).connect(this.fx);
        noise.start();
        this.voices = ['triangle', 'sine'].map((type) => {
          const o = this.ctx.createOscillator();
          o.type = type;
          o.connect(this.motor);
          o.start();
          return o;
        });
        this.sync();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch {}
  }
  sync() {
    if (!this.master) return;
    const t = this.ctx.currentTime,
      p = this.profile;
    this.master.gain.setTargetAtTime(p.muted || document.hidden ? 0 : 0.55, t, 0.025);
    this.score.gain.setTargetAtTime(p.settings.music ? 1 : 0, t, 0.023);
    this.fx.gain.setTargetAtTime(p.settings.sfx ? 1 : 0, t, 0.023);
  }
  tone(f, to, delay, length, volume, type = 'sine', bus = this.fx) {
    if (!bus) return;
    const c = this.ctx,
      o = c.createOscillator(),
      a = c.createGain(),
      t = c.currentTime + delay;
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(to, t + length);
    a.gain.setValueAtTime(0.0001, t);
    a.gain.exponentialRampToValueAtTime(volume, t + Math.min(0.026, length * 0.3));
    a.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(a);
    a.connect(bus);
    o.start(t);
    o.stop(t + length + 0.01);
  }
  // A short sweep of filtered noise adds the air pressure of a passing wing,
  // tyres on gravel and the rim of each ring going past the listener.
  sweep(from, to, duration, volume, bus = this.fx) {
    if (!this.noise) return;
    const ctx = this.ctx,
      t = ctx.currentTime;
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    source.buffer = this.noise;
    filter.type = 'bandpass';
    filter.Q.value = 1.16;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + duration);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + duration * 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    source.connect(filter).connect(gain).connect(bus);
    source.start(t, Math.random() * 0.91, duration);
  }
  play(event, chain = 0) {
    if (!this.ctx || this.profile.muted) return;
    if (event === 'gunshot') {
      this.sweep(4600, 310, 0.124, 0.48);
      this.tone(175, 47, 0, 0.17, 0.21, 'triangle');
      this.tone(730, 218, 0.047, 0.045, 0.048, 'square');
      return;
    }
    if (event === 'gunHit') {
      this.tone(590, 1260, 0.04, 0.089, 0.055);
      this.tone(1680, 1340, 0.105, 0.093, 0.041);
      return;
    }
    if (event === 'beat' || event === 'terraceBeat') {
      const fast = event === 'terraceBeat';
      const eighth = 1.15 / (fast ? 4.8 : 4);
      this.tone(158, 49, 0, 0.25, 0.21, 'triangle');
      this.tone(92, 59, eighth, 0.2, 0.155, 'triangle');
      this.tone(126, 48, eighth * 2, 0.21, 0.16, 'triangle');
      this.sweep(5750, 1270, 0.123, 0.059);
      const f = [73.415, 87.307, 98, 65.406][(this.danceBeat = (this.danceBeat ?? 0) + 1) % 4];
      for (const [j, n] of (fast ? [1, 4, 2, 6] : [1, 3, 1.5, 4]).entries()) {
        this.tone(n * f, n * f, eighth * j, 0.36, j % 2 ? 0.058 : 0.13, 'triangle', this.score);
        this.tone(n * 1.5 * f, n * 1.5 * f, eighth * (j + 0.5), 0.172, 0.043, 'sine', this.score);
      }
      return;
    }
    if (!this.profile.settings.sfx) return;
    if (event === 'unlatch' || event === 'footPeg') {
      this.sweep(3650, 770, 0.062, 0.117);
      this.tone(492, 162, 0, 0.053, 0.079, 'triangle');
      this.tone(241, 84, 0.044, 0.089, event === 'unlatch' ? 0.093 : 0.046, 'triangle');
      return;
    }
    if (event === 'shutDoor') {
      this.sweep(812, 135, 0.135, 0.231);
      this.tone(138, 47, 0, 0.203, 0.16, 'triangle');
      this.tone(583, 187, 0.028, 0.056, 0.064, 'triangle');
      return;
    }
    if (event === 'stamp') {
      this.tone(114, 43, 0, 0.135, 0.115, 'triangle');
      this.sweep(1830, 225, 0.08, 0.066);
      return;
    }
    if (event === 'like' || event === 'fanfare') {
      const seq = event === 'like' ? [659, 421, 880] : [392, 494, 588, 784];
      seq.forEach((freq, i) =>
        this.tone(freq, freq * 1.14, i * (event === 'like' ? 0.315 : 0.074), 0.184, 0.083, 'triangle'),
      );
      return;
    }
    if (event === 'slap') {
      this.sweep(3840, 430, 0.093, 0.22);
      this.tone(283, 68, 0, 0.126, 0.16, 'triangle');
      this.tone(521, 954, 0.058, 0.114, 0.07);
      return;
    }
    if (event === 'flip') {
      this.tone(290, 882, 0, 0.126, 0.068);
      this.tone(512, 103, 0.162, 0.141, 0.08, 'triangle');
      this.sweep(1824, 3947, 0.143, 0.036);
      return;
    }
    if (event === 'reviewStamp') {
      this.sweep(1380, 143, 0.155, 0.19);
      this.tone(119, 44, 0, 0.151, 0.173, 'triangle');
      this.tone(384, 288, 0.166, 0.137, 0.077, 'triangle');
      this.tone(291, 159, 0.307, 0.349, 0.064, 'triangle');
      return;
    }
    if (event === 'shutter') {
      this.sweep(4380, 235, 0.134, 0.19);
      this.tone(198, 67, 0.065, 0.117, 0.104, 'triangle');
      return;
    }
    if (event === 'splutter') {
      this.tone(201, 86, 0, 0.09, 0.12, 'triangle');
      this.sweep(1830, 440, 0.298, 0.147);
      for (const [i, hz] of [502, 916, 639].entries())
        this.tone(hz, hz * 1.77, 0.088 + i * 0.071, 0.094, 0.052);
      return;
    }
    if (event === 'backspace') {
      this.sweep(3070, 724, 0.114, 0.041);
      this.tone(342, 127, 0, 0.053, 0.053, 'triangle');
      return;
    }
    if (event === 'shred') {
      this.sweep(2487, 396, 0.4, 0.068);
      this.tone(104, 77, 0, 0.36, 0.044, 'triangle');
      return;
    }
    if (event === 'wifi') {
      this.tone(740, 741, 0, 0.145, 0.063);
      this.tone(468, 459, 0.14, 0.194, 0.056);
      this.tone(373, 331, 0.285, 0.319, 0.064);
      return;
    }
    if (event === 'peel') {
      this.sweep(825, 3341, 0.219, 0.107);
      this.tone(405, 814, 0.167, 0.12, 0.073, 'triangle');
      return;
    }
    if (event === 'folder') {
      this.sweep(1334, 106, 0.104, 0.095);
      this.tone(140, 66, 0.091, 0.166, 0.148, 'triangle');
      return;
    }
    if (event === 'message') {
      this.tone(669, 720, 0, 0.086, 0.066);
      this.tone(942, 986, 0.078, 0.175, 0.067);
      return;
    }
    if (event === 'pin') {
      this.sweep(1450, 230, 0.074, 0.123);
      this.tone(288, 171, 0, 0.084, 0.096, 'triangle');
      return;
    }
    if (event === 'setback') {
      this.tone(310, 295, 0, 0.24, 0.092, 'triangle');
      this.tone(260, 196, 0.16, 0.57, 0.083, 'triangle');
      return;
    }
    if (event === 'wash') {
      this.sweep(3300, 1810, 1.84, 0.052);
      for (const [i, hz] of [720, 932, 780, 1127, 805].entries())
        this.tone(hz, hz * 1.49, 0.32 + i * 0.246, 0.09, 0.04);
      return;
    }
    if (event === 'dress') {
      this.sweep(290, 1020, 0.43, 0.042);
      this.tone(550, 680, 1, 0.105, 0.061, 'triangle');
      this.tone(820, 836, 1.11, 0.23, 0.041);
      return;
    }
    if (event === 'eat') {
      for (const i of [0, 1]) this.tone(1285 - i * 89, 1270 - i * 88, 0.15 + 1.76 * i, 0.227, 0.032);
      return;
    }
    if (event === 'bed') {
      for (const [i, hz] of [392, 329.63, 261.63, 196].entries()) this.tone(hz, hz, 0.38 * i, 1.03, 0.061);
      return;
    }
    if (event === 'alarm') {
      for (const beat of [0, 0.16, 0.47, 0.63]) {
        this.tone(740, 740, beat, 0.137, 0.066, 'triangle');
        this.tone(1109, 1109, beat, 0.137, 0.032);
      }
      return;
    }
    if (event === 'lift') {
      this.tone(63, 112, 0, 0.64, 0.072, 'triangle');
      this.sweep(165, 540, 0.4, 0.09);
      return;
    }
    if (event === 'ding') {
      this.tone(784, 784, 0, 0.69, 0.14);
      this.tone(622, 622, 0.15, 0.87, 0.09);
      return;
    }
    if (event === 'brake') {
      // A short two-note horn when a commuter has to yield.
      this.tone(390, 377, 0, 0.21, 0.064, 'triangle');
      this.tone(489, 477, 0, 0.19, 0.041, 'sawtooth');
      return;
    }
    if (event === 'hoop' || event === 'bullseye') {
      const note = [523, 659, 784, 988, 1047, 1318][Math.min(5, Math.floor(chain / 2))];
      this.sweep(2031, 121, 0.34, 0.24);
      this.tone(note, note, 0, 0.47, 0.127);
      this.tone(note * 1.5, note * 1.5, 0.07, 0.31, 0.077);
      if (event === 'bullseye') this.tone(note * 2, note * 2, 0.138, 0.46, 0.064);
      return;
    }
    if (event === 'flap') this.sweep(707, 148, 0.28, 0.34);
    if (event === 'dash' || event === 'rush' || event === 'pass') {
      this.sweep(165, 2408, 0.39, 0.46);
      this.tone(98, 396, 0, 0.48, 0.094, 'triangle');
      this.tone(196, 792, 0.053, 0.35, 0.048);
      return;
    }
    if (event === 'growl') {
      this.tone(109, 51, 0, 0.39, 0.106, 'triangle');
      this.tone(151, 88, 0.027, 0.31, 0.058, 'sawtooth');
      return;
    }
    if (event === 'crank') {
      for (let i = 0; i < 4; i++) {
        this.tone(881 + 131 * i, 432 + i * 129, 0.075 * i, 0.096, 0.052, 'triangle');
        this.tone(188, 99, 0.075 * i, 0.095, 0.088);
      }
      return;
    }
    if (event === 'slam') {
      this.tone(179, 31, 0, 0.55, 0.33, 'triangle');
      this.tone(85, 22, 0.049, 0.542, 0.223);
      this.tone(453, 81, 0, 0.112, 0.077, 'sawtooth');
      return;
    }
    if (event === 'bark') {
      for (const delay of [0, 0.135]) {
        this.tone(266, 82, delay, 0.18, 0.2, 'triangle');
        this.tone(375, 112, delay, 0.115, 0.052, 'sawtooth');
      }
      return;
    }
    if (event === 'swoop') return this.tone(795, 159, 0, 0.34, 0.1, 'triangle');
    const notes = {
      miss: [293, 196],
      draft: [330, 494, 659],
      slide: [698, 880, 1047],
      shield: [659, 988, 1318, 1976],
      reflect: [988, 1318, 1568, 1976],
      jumpCue: [880, 1175],
      caught: [185, 139],
      dodged: [659, 988, 1318],
      order: [392, 330],
      click: [630],
      start: [440, 659, 880],
      checkpoint: [523, 659, 784],
      feather: [880, 1320, 1760],
      pad: [440, 880],
      clear: [392, 494, 587, 784],
      win: [392, 494, 587, 784, 988, 1175, 1568],
      clean: [784, 988],
      bump: [98, 62],
      land: [140],
      flap: [420, 780],
      jump: [370],
      mud: [125, 82],
      death: [310, 220, 155],
      deniedgoal: [294, 220],
      hello: [587, 494, 659],
      tip: [659, 784, 988],
    }[event];
    if (!notes) return;
    notes.forEach((f, i) =>
      this.tone(
        f,
        event === 'jump' ? 800 : event === 'land' ? 48 : f,
        i * (notes.length >= 4 ? 0.11 : 0.067),
        notes.length === 1 ? 0.205 : 0.5,
        0.13,
        ['jump', 'mud', 'land', 'bump'].includes(event) ? 'triangle' : 'sine',
      ),
    );
  }
  // Drive the sweep from the audio clock so it stays continuous even on
  // lower frame rates. Fade out and retire both oscillators on pause.
  pursuitSound(chase) {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    if (!chase || this.profile.muted || !this.profile.settings.sfx || document.hidden) {
      if (!this.siren) return;
      const { level, wail, sweep } = this.siren;
      level.gain.setTargetAtTime(0, now, 0.032);
      wail.stop(now + 0.18);
      sweep.stop(now + 0.18);
      this.siren = null;
      return;
    }
    if (!this.siren) {
      const wail = ctx.createOscillator(),
        sweep = ctx.createOscillator();
      const pitch = ctx.createGain(),
        level = ctx.createGain();
      wail.type = 'triangle';
      wail.frequency.value = 940;
      pitch.gain.value = 325;
      level.gain.value = 0;
      sweep.connect(pitch).connect(wail.frequency);
      wail.connect(level).connect(this.fx);
      sweep.start();
      wail.start();
      this.siren = { level, wail, sweep };
    }
    const { level, sweep } = this.siren;
    const near = 1 / (1 + (chase.gap / 29) ** 2);
    sweep.frequency.setTargetAtTime(chase.fleeing && chase.gap < 22 ? 2.7 : 0.74, now, 0.11);
    level.gain.setTargetAtTime((chase.pulling ? 0.042 : 0.139) * near, now, 0.073);
  }
  tick(game, stage, active) {
    if (!this.ctx || !this.motor) return;
    const t = this.ctx.currentTime;
    this.pursuitSound(active && stage?.pursuit);
    const racing = active && stage?.vehicle && game.started;
    const rpm = racing ? game.player.vx / (520 * (game.stats.engine ?? 1)) : 0;
    const in3D = active && stage?.depth && !game.battle;
    const flying = active && game.flight;
    const player = game?.player;
    const rush =
      active && game.depth && game.phase === 'run'
        ? Math.sin((Math.PI * game.clock) / game.path.duration) ** 2
        : 0;
    // Only sound the next gate, and only while Miwl can hear it.
    const gate =
      in3D && !stage.vehicle && !flying && stage.hazards?.length
        ? game.hazards.find((h) => h.timing && h.x + h.w > player.x && h.x - player.x < 243)
        : null;
    if (gate && this.gateX === gate.x && this.profile.settings.sfx && !this.profile.muted) {
      if (gate.warning && !this.wasWarning) {
        this.tone(688, 391, 0, 0.127, 0.097, 'triangle');
        this.tone(688, 391, 0.138, 0.128, 0.091, 'triangle');
      }
      if (this.wasActive && !gate.active) this.tone(391, 842, 0, 0.259, 0.102);
      if (!this.wasActive && gate.active) this.tone(905, 126, 0, 0.199, 0.052, 'sawtooth');
    }
    this.gateX = gate?.x;
    this.wasWarning = gate?.warning;
    this.wasActive = gate?.active;
    const airspeed = flying
      ? Math.min(1, player.vx / 35)
      : in3D
        ? racing
          ? rpm
          : Math.min(1, Math.hypot(player.vx, player.vy, player.vs) / 650)
        : rush;
    this.air.frequency.setTargetAtTime(170 + airspeed * 480, t, 0.12);
    this.wind.gain.setTargetAtTime(airspeed ** 2 * (player?.turbo ? 0.135 : 0.069), t, 0.09);
    if (in3D && !racing && this.airborne && player.grounded) this.tone(124, 43, 0, 0.13, 0.078, 'triangle');
    this.airborne = in3D && !racing && !player.grounded;
    if (racing && player.drifting && t >= (this.skidAt || 0)) {
      this.sweep(1680, 570, 0.18, 0.19);
      this.skidAt = t + 0.102;
    }
    if (racing && in3D && player.turbo && !this.wasBoosting) this.sweep(213, 1972, 0.47, 0.37);
    this.wasBoosting = racing && player.turbo;
    if (racing) {
      const gear = in3D ? Math.floor(Math.min(rpm * 4, 3)) : 0;
      const freq =
        (stage.vehicle === 'bike' ? 63 : 42) +
        rpm * (in3D ? 119 : 58) -
        gear * 18 +
        (game.player.turbo ? 19 : 0);
      this.voices[0].frequency.setTargetAtTime(freq, t, 0.05);
      this.voices[1].frequency.setTargetAtTime(freq * 1.51, t, 0.04);
    }
    this.motor.gain.setTargetAtTime(racing ? 0.034 + rpm * 0.038 : 0, t, 0.046);
    if (!active || !this.profile.settings.music || this.profile.muted || t < this.next) return;
    if (['dance', 'party'].includes(stage?.activity)) return;
    const n = this.beat++ % 32;
    const root = [196, 146.83, 164.81, 130.81][Math.floor(n / 8)];
    const notes = [1, 2, 3, 5, 4, 3, 2, 3];
    const f = root * notes[n % 8];
    if (n % 4 === 0) this.tone(root, root, 0, 2.8, 0.068, 'sine', this.score);
    this.tone(f, f, 0, racing ? 0.62 : 1.43, n % 2 ? 0.028 : 0.049, 'sine', this.score);
    if (active && (stage.depth || game.depth)) {
      const quick = flying || racing || game.battle;
      if (quick && n % 4 === 0) this.tone(132, 38, 0, 0.31, 0.21, 'sine', this.score);
      if (quick && n % 4 === 2) this.sweep(2630, 811, 0.136, 0.069, this.score);
      if (quick && n % 2) this.sweep(7230, 5180, 0.076, 0.039, this.score);
      if (n % 8 === 0) {
        this.tone(root * 1.5, root * 1.51, 0.028, 2.01, 0.037, 'triangle', this.score);
        this.tone(root * 0.5, root * 0.5, 0, 2.12, 0.112, 'sine', this.score);
      }
    }
    this.next =
      t +
      (flying
        ? game.player.turbo
          ? 0.183
          : 0.232
        : game.battle && game.depth
          ? 0.244
          : racing
            ? 0.218
            : 0.41);
  }
}
