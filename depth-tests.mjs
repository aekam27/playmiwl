import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GameEngine } from './dist/platformer.mjs';
import { Profile, SAVE } from './dist/profile.mjs';
import { BossBattle, COURT, TILES } from './dist/boss.mjs';
import { Race, challengeCode, decodeChallenge } from './dist/race.mjs';
import { RenderScale, deviceBudget, gameContext } from './dist/three/quality.mjs';
import { ISLANDS, BANK } from './dist/three/course.mjs';

// Each tuple records a group of keys held for a number of 60 Hz frames.
// No positions are injected into the campaign. Replays include moving islands,
// waiting for gates, steering for feathers and the final flag's two retries.
const routes = JSON.parse(readFileSync('depth-routes.json', 'utf8'));
const data = new Map([[SAVE, JSON.stringify({ version: 2, muted: true })]]);
const store = { getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) };
const profile = new Profile(store, {}, true);
const original = data.get(SAVE);
assert.equal(profile.muted, false);
for (const level of ISLANDS) {
  const race = !!level.vehicle;
  const game = race ? new Race(level) : new GameEngine(ISLANDS);
  if (!race) {
    game.selectLevel(level.index);
    for (let k = 0; k < (level.requiredRetries || 0); k++) game.retry();
    for (const b of level.platforms) assert.ok(Number.isFinite(b.side) && b.half > 0);
  }
  for (const [keys, ticks] of routes[level.index]) {
    const input = {
      right: keys.includes('w'),
      left: keys.includes('s'),
      steer: Number(keys.includes('d')) - Number(keys.includes('a')),
      jump: keys.includes('j'),
    };
    for (let n = 0; n < ticks; n++) {
      game.step(1 / 60, input);
      const p = game.player;
      assert.ok(Number.isFinite(p.side) && Number.isFinite(p.y));
      if (race) assert.ok(Math.abs(p.side) < BANK);
    }
  }
  assert.equal(game.mode, level.index === 8 ? 'won' : 'cleared', level.name);
  assert.equal(game.feathers, 7, level.name + ' has three reachable feathers');
  profile.finish(level, game);
  if (race) {
    assert.equal(game.log.length % 4, 0);
    const replay = new Race(level, game.log);
    replay.step(0.05, { right: true });
    assert.equal(replay.shadow.side, game.log[7]);
    assert.ok(replay.player.side < 0 && replay.rival.side > 0);
  } else {
    assert.equal(game.deaths, 0);
    assert.equal(game.checkpointIndex, level.checkpoints.length - 1);
    const resumed = new GameEngine(ISLANDS);
    resumed.selectLevel(level.index);
    resumed.resume({ checkpoint: game.checkpointIndex, attempts: 2, feathers: 5, seconds: 4 });
    const post = level.checkpoints.at(-1);
    assert.equal(resumed.player.side, post.spawn.side);
    assert.equal(resumed.player.x, post.spawn.x);
    assert.equal(resumed.feathers, 5);
  }
}
profile.save();
const saved = new Profile(store, {}, true);
assert.equal(saved.gold, 27);
assert.equal(saved.records[2].log[3], -38);
assert.equal(data.get(SAVE), original);
assert.equal(new Profile(store).muted, true);
const strafe = new GameEngine(ISLANDS);
strafe.selectLevel(0);
for (let i = 0; i < 120 && !strafe.deaths; i++) strafe.step(1 / 60, { steer: -1 });
assert.equal(strafe.deaths, 1);
assert.equal(strafe.player.side, 0);
assert.equal(strafe.player.vs, 0);

const bumper = new Race(ISLANDS[2]);
Object.assign(bumper.player, { x: 320, side: -8, vx: 350 });
Object.assign(bumper.rival, { x: 407, side: 0, vx: 220 });
bumper.step(1 / 120, { right: true });
assert.ok(bumper.events.some((e) => e.type === 'bump'));
assert.ok(bumper.player.vx < bumper.rival.vx);
assert.ok(bumper.rival.x - bumper.player.x >= 92 - 1e-6);
const lanes = new Race(ISLANDS[2]);
for (let i = 0; i < 85; i++) lanes.step(1 / 60, { right: true, steer: 1 });
assert.ok(lanes.player.side > 0 && lanes.player.side < BANK);
lanes.step(1 / 60, { left: true, jump: true });
assert.ok(lanes.player.braking && !lanes.player.turbo);
lanes.step(1 / 60, { right: true });
assert.ok(!lanes.player.braking);

// Privacy settings can hide both hardware details and the GPU name.
const hidden = { getExtension: () => null };
const desktop = deviceBudget(hidden, {});
const phone = deviceBudget(hidden, { maxTouchPoints: 5 });
const small = deviceBudget(hidden, { deviceMemory: 4 });
const fallback = deviceBudget(
  { getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 1 }), getParameter: () => 'ANGLE (Google SwiftShader)' },
  { hardwareConcurrency: 8 },
);
const oldLaptop = deviceBudget(
  {
    getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 1 }),
    getParameter: () => 'ANGLE (Intel, Intel(R) UHD Graphics 620)',
  },
  { hardwareConcurrency: 8, deviceMemory: 8 },
);
assert.ok(oldLaptop.lean && !oldLaptop.shadow && !oldLaptop.software);
assert.ok(deviceBudget(hidden, { hardwareConcurrency: 4 }).lean);
assert.ok(deviceBudget(hidden, { hardwareConcurrency: 6 }).compact);
assert.ok(!desktop.compact && phone.compact && !phone.lean);
assert.ok(small.lean && fallback.software && !fallback.shadow);
assert.ok(desktop.pixels > phone.pixels && phone.pixels > small.pixels && small.pixels > fallback.pixels);
const requests = [];
const canvas = {
  getContext(type, options) {
    assert.equal(type, 'webgl2');
    requests.push(options);
    return options.failIfMajorPerformanceCaveat ? null : hidden;
  },
};
assert.equal(gameContext(canvas, true), hidden);
assert.deepEqual(
  requests.map((o) => o.antialias),
  [true, false],
);
assert.ok(requests[0].failIfMajorPerformanceCaveat);
requests.length = 0;
assert.equal(gameContext(canvas, false), hidden);
assert.equal(requests.length, 1);
assert.equal(gameContext({ getContext: () => null }, true), null);

// An isolated late frame should not reduce detail. Alternating short and
// long frames are unpleasant even when the mean is close to 60 FPS.
const uneven = new RenderScale(desktop);
for (let n = 0; n < 240; n++) uneven.update(n === 65 ? 0.16 : 1 / 60);
assert.equal(uneven.level, 0);
for (let n = 0; n < 110; n++) uneven.update(n % 4 === 0 ? 0.034 : 0.012);
assert.ok(uneven.pressure > 0);
for (let n = 0; n < 300; n++) uneven.update(0.08);
assert.equal(uneven.pressure, 3);
assert.equal(uneven.fit(desktop.pixels), fallback.pixels);
const floor = uneven.level;
uneven.update(3);
for (let n = 0; n < 360; n++) uneven.update(1 / 60);
assert.equal(uneven.level, floor);
uneven.update(0);
for (let n = 0; n < 360; n++) uneven.update(1 / 60);
assert.equal(uneven.level, floor);
for (let n = 0; n < 200; n++) uneven.update(1 / 60);
assert.equal(uneven.level, floor - 1);
const fourCore = new RenderScale(
  deviceBudget(
    { getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 1 }), getParameter: () => 'SwiftShader' },
    { hardwareConcurrency: 4 },
  ),
);
assert.equal(fourCore.level, 3);
assert.equal(new RenderScale(deviceBudget(hidden, { hardwareConcurrency: 4 })).level, 0);
for (let n = 0; n < 2300; n++) fourCore.update(1 / 60);
assert.equal(fourCore.level, 0);
const cpuOnly = new RenderScale(fallback);
assert.equal(cpuOnly.pressure, 2);
for (let n = 0; n < 300; n++) cpuOnly.update(1 / 12);
assert.equal(cpuOnly.value, 0.68);
assert.equal(cpuOnly.pressure, 3);
assert.equal(cpuOnly.fit(fallback.pixels), fallback.pixels);
for (let n = 0; n < 2300; n++) cpuOnly.update(1 / 60);
assert.equal(cpuOnly.value, 1);
assert.equal(cpuOnly.pressure, 0);
const capped = new RenderScale(desktop);
for (let n = 0; n < 1200; n++) capped.update(1 / 30);
assert.equal(capped.level, 3);
assert.equal(capped.fit(desktop.pixels), desktop.pixels);
const stalled = new RenderScale();
const severe = new RenderScale(desktop);
for (let n = 0; n < 7; n++) severe.update(0.7);
assert.ok(severe.pressure > 0);
for (let n = 0; n < 6; n++) stalled.update(0.055);
assert.equal(stalled.value, 1);
assert.ok(stalled.update(0.055) < 1);
// Missed frames at a level boundary must not trigger repeated canvas resizes.
const resolution = new RenderScale();
const tick = (frames, fps) => {
  for (let i = 0; i < frames; i++) resolution.update(1 / fps);
};
tick(60, 60);
resolution.update(0.06);
tick(180, 60);
assert.equal(resolution.value, 1);
tick(90, 30);
assert.ok(resolution.value < 1 && resolution.value > 0.68);
tick(500, 30);
assert.equal(resolution.value, 0.68);
resolution.reset();
tick(300, 60);
assert.equal(resolution.value, 0.68);
tick(3600, 60);
assert.equal(resolution.value, 1);
console.log('Brake response and adaptive rendering passed.');
console.log(
  '3D campaign, 27 feathers, lateral falls, checkpoints, steering, bumpers, ghosts and separate 2D saves passed.',
);

const rally = new Race(ISLANDS[2]),
  oldRally = new Race({ ...ISLANDS[2], depth: false });
assert.equal(rally.stats.speed, oldRally.stats.speed * 1.35);
assert.equal(Math.round(rally.stats.speed * 0.31), 176);
assert.equal(new Race(ISLANDS[5]).stats.speed, 447);
assert.equal(decodeChallenge(challengeCode({ day: 21000, vehicle: 'rally' }, 13.26)).time, 13.26);
const axis = (delta) => (Math.abs(delta) > 12 ? Math.sign(delta) : 0);
const distance = (p) => Math.hypot(p.side, p.x + 13 - COURT.center);
const padsInput = (p, t) => ({ steer: axis(t.side - p.side), forward: axis(t.x - p.x - 13) });
for (const hz of [30, 60, 120])
  for (const id of ['bramble', 'vesper', 'byte']) {
    // Approach the platform, then walk a complete circuit using tangent
    // inputs. Check that the narrow strip behind Byte is traversable too.
    const lap = new BossBattle(id, 5, {}, true);
    lap.raiseShield();
    const p = lap.player,
      center = COURT.center - lap.bossZ * 32;
    const angle = () => Math.atan2(p.side, center - p.x - 13);
    const clearance = { bramble: 67, vesper: 57, byte: 49 }[id];
    for (let n = 0; n < hz * 0.59; n++) lap.step(1 / hz, { forward: 1 });
    assert.ok(Math.abs(center - p.x - 13 - clearance) < 1e-6);
    let turns = 0;
    for (let n = 0; n < hz * 4 && turns < 2 * Math.PI; n++) {
      const a = angle();
      lap.step(1 / hz, { steer: Math.cos(a), forward: Math.sin(a) });
      const diff = angle() - a;
      turns += Math.atan2(Math.sin(diff), Math.cos(diff));
      assert.ok(Math.hypot(center - p.x - 13, p.side) >= clearance - 1e-6);
      assert.ok(distance(p) <= COURT.radius - 8 + 1e-6);
    }
    assert.ok(turns >= Math.PI * 2);
    assert.equal(lap.deaths, 0);
    const still = new BossBattle(id, 5, {}, true);
    const tick = (game, input) => game.step(1 / hz, input);
    tick(still, {});
    const start = still.path?.start;
    for (let n = 0; n < hz * 5 && !still.deaths; n++) tick(still, {});
    assert.equal(still.deaths, 1, id + ' should catch a stationary player');
    assert.equal(still.phase, 'ready');
    assert.ok(still.raiseShield());
    for (let n = 0; n < hz * 5 && !still.done; n++) tick(still, {});
    assert.equal(still.done, 1);
    assert.equal(still.deaths, 1);
    if (start) {
      assert.ok(Math.hypot(still.returnFrom.x - start.x, still.returnFrom.side - start.side) < 1e-6);
      // Sidestep the original line by moving in depth, right up to the plinth.
      const sideStep = new BossBattle(id, 1, {}, true);
      for (let i = 0; i < hz * 4 && sideStep.mode === 'playing'; i++) {
        tick(sideStep, { forward: 1 });
        if (i === hz) assert.equal(sideStep.cueText, 'Path clear');
        assert.ok(distance(sideStep.player) >= (id === 'bramble' ? 67 : 57) - 1e-6);
      }
      assert.equal(sideStep.done, 1);
      assert.equal(sideStep.deaths, 0);
    }
    for (const assist of [false, true]) {
      const game = new BossBattle(id, 5, {}, true);
      game.setAssist(assist);
      const pads = new Set(),
        seen = new Set();
      for (let n = 0; n < hz * 25 && game.mode === 'playing' && !game.deaths; n++) {
        const p = game.player;
        const target = TILES[game.safeTile];
        tick(game, id === 'byte' ? padsInput(p, target) : { jump: game.cue });
        assert.ok(distance(p) <= COURT.radius - 8 + 1e-6);
        if (id === 'byte' && game.onTile && game.phase === 'order') pads.add(game.currentTile);
        if (game.path) {
          if (game.phase === 'impact') seen.add('impact');
          if (game.pass.high) assert.equal(game.cue, false);
          if (game.phase !== 'run') continue;
          const path = game.path;
          seen.add(game.pass.high ? 'high' : path.kind);
          const hit = path.sample(path.slam ? 1 : 0.5);
          assert.ok(Math.hypot(hit.side - path.aim.side, hit.x - path.aim.x) < 1e-6);
          const at = path.sample(game.clock / path.duration);
          assert.ok(Math.hypot(at.side - game.runnerSide, at.x - game.runnerX) < 1e-6);
        }
      }
      assert.equal(game.mode, 'cleared', id + ' ' + hz + 'hz, assist ' + assist + ', wave ' + game.done);
      assert.equal(game.done, 5);
      if (id === 'byte') assert.equal(pads.size, 4);
      else
        assert.deepEqual(
          [...seen],
          id === 'bramble'
            ? ['charge', 'pounce', 'impact', 'flank']
            : ['swing', 'high', 'drop', 'impact', 'whirl'],
        );
    }
  }
// A correct horizontal choice on the wrong depth row must lose the round.
const wrongRow = new BossBattle('byte', 5, {}, true);
for (let n = 0; n < 240 && !wrongRow.deaths; n++) {
  wrongRow.step(1 / 60, padsInput(wrongRow.player, TILES[3]));
  if (n === 90) assert.equal(wrongRow.currentTile, 3);
}
assert.equal(wrongRow.deaths, 1);

const gates = new GameEngine(ISLANDS);
gates.selectLevel(6);
const { period, on, phase } = gates.level.hazards[0].timing;
for (const [time, active, warning] of [
  [on - 0.02, true, false],
  [on + 0.01, false, false],
  [period - 0.21, false, true],
  [period + 0.02, true, false],
]) {
  gates.levelTime = time - phase;
  const gate = gates.hazards[0];
  assert.equal(gate.active, active);
  assert.equal(gate.warning, warning);
  assert.ok(gate.untilToggle > 0);
}
assert.notEqual(gates.hazards[0].timing.phase, gates.hazards[2].timing.phase);
console.log('Laser timing, charges, sweeps, shockwaves, pads, sidesteps, jumps and reflections passed.');
