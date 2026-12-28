import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STAGES, dailyRace } from './dist/adventure.mjs';
import { GameEngine } from './dist/platformer.mjs';
import { Profile, SAVE } from './dist/profile.mjs';
import { Race, challengeCode, decodeChallenge } from './dist/race.mjs';
import { RewardSession } from './dist/reward-state.mjs';

// Tuples in the fixture record the keys held and number of 60 Hz frames.
// Replaying these against the shipping levels never sets positions or velocities.
const routes = JSON.parse(readFileSync('adventure-routes.json', 'utf8'));
const data = new Map();
const store = { setItem: (k, v) => data.set(k, v), getItem: (k) => data.get(k) };
const profile = new Profile(store);
const awards = new RewardSession({ storage: store });
function drive(s, hz, smart, ghost) {
  const r = new Race(s, ghost);
  r.step(0.1, {});
  assert.equal(r.elapsed, 0);
  for (let i = 0; i < 60 * hz && r.mode === 'playing'; i++) {
    const p = r.player;
    const mud = r.road.mud.some((m) => m.x - p.x < 118 && m.x > p.x - 105);
    r.step(1 / hz, { right: true, jump: smart && (mud || p.fuel > 0.38) });
    assert.ok(Number.isFinite(p.angle) && Number.isFinite(p.y) && p.fuel >= 0 && p.fuel <= 1);
  }
  assert.equal(r.mode, 'cleared');
  return r;
}
for (const s of STAGES) {
  let g;
  if (s.vehicle) {
    g = drive(s, 60, true);
    assert.ok(g.ahead);
    const basic = drive(s, 60, false);
    assert.ok(g.elapsed < basic.elapsed);
    assert.ok(g.events.some((e) => e.type === 'pad'));
    assert.ok(g.events.some((e) => e.type === 'land'));
    assert.ok(basic.events.some((e) => e.type === 'mud'));
    for (const hz of [30, 120]) assert.ok(Math.abs(drive(s, hz, true).elapsed - g.elapsed) < 0.5);
    const replay = new Race(s, g.log);
    replay.step(0.08, { right: true });
    assert.ok(replay.shadow.x >= 90);
    replay.retry();
    assert.equal(replay.elapsed, 0);
    assert.equal(replay.stageAttempts, 2);
  } else {
    g = new GameEngine(STAGES);
    g.selectLevel(s.index);
    if (s.requiredRetries) {
      g.retry();
      g.retry();
    }
    for (const [buttons, frames] of routes[s.index]) {
      for (let i = 0; i < frames; i++)
        g.step(1 / 60, {
          jump: buttons.includes('j'),
          right: buttons.includes('r'),
          left: buttons.includes('l'),
        });
    }
    assert.equal(g.deaths, 0);
    assert.equal(g.checkpointIndex, s.checkpoints.length - 1);
    assert.equal(g.mode, s.index === 8 ? 'won' : 'cleared');
    for (const [index, cp] of s.checkpoints.entries()) {
      const test = new GameEngine(STAGES);
      test.selectLevel(s.index);
      test.resume({ checkpoint: index, attempts: 4, feathers: 1, seconds: 1.8 });
      for (let i = 0; i < 320; i++) test.step(1 / 60, {});
      assert.equal(test.deaths, 0);
      assert.equal(test.player.x, cp.spawn.x);
      assert.equal(test.stageAttempts, 4);
      assert.equal(test.feathers, 1);
    }
  }
  assert.equal(g.feathers, 7, s.name + ' has three reachable feathers');
  assert.ok(profile.finish(s, g));
  profile.save();
  awards.completeLevel(s.index, s.index === 8 ? 'win' : 'clear');
  assert.equal(!!awards.runAward, s.index === 8);
}
assert.equal(profile.gold, 27);
assert.equal(profile.records.filter((r) => r.cup).length, 3);
const gift = awards.reveal();
profile.remember(gift.id);
profile.remember(gift.id);
profile.run = { index: 6, checkpoint: 1, attempts: 3, feathers: 5, seconds: 2.7 };
profile.save();
const restored = new Profile(store);
assert.deepEqual(restored.cards, [gift.id]);
assert.deepEqual(restored.run, profile.run);
assert.equal(restored.gold, 27);
const air = new GameEngine(STAGES);
air.selectLevel(1);
for (let i = 0; i < 18; i++) air.step(1 / 60, { jump: true });
air.step(1 / 60, {});
air.step(1 / 60, { jump: true });
assert.equal(air.event.type, 'flap');
assert.equal(air.wing, false);
air.step(1 / 60, {});
air.step(1 / 60, { jump: true });
assert.ok(air.player.vy > -300);
console.log(
  'Nine adventure stages, 27 feathers, all checkpoints, double jumps, three race wins, ghosts, progress and album passed.',
);
for (const vehicle of ['bike', 'rally']) {
  const daily = dailyRace(vehicle, 21000);
  const a = drive(daily, 60, true),
    b = drive(dailyRace(vehicle, 21000), 60, true);
  assert.deepEqual(a.log, b.log);
  assert.equal(a.feathers, 0);
  assert.notDeepEqual(a.road.hills, new Race(dailyRace(vehicle, 21001)).road.hills);
  profile.finish(daily, a);
  assert.equal(profile.best(daily).best, a.elapsed);
  assert.equal(profile.best(dailyRace(vehicle, 21001)).best, 0);
  assert.deepEqual(decodeChallenge(challengeCode(daily, a.elapsed)), {
    vehicle,
    day: 21000,
    time: Math.round(a.elapsed * 100) / 100,
  });
}
for (const bad of [
  '#race/boat/zzz/9876',
  '#race/bike/zzz/1',
  '#race/rally/aaa/9999x',
  '#race/bike/---/2111',
  '',
]) {
  assert.equal(decodeChallenge(bad), null);
}
data.set(SAVE, '{"version":2,"run":{"index":33},"cards":["fake"],"records":[{"mask":756}]}');
assert.equal(new Profile(store).run, null);
assert.equal(new Profile(store).gold, 0);
const denied = new Profile({
  getItem() {
    throw Error('denied');
  },
  setItem() {
    throw Error('denied');
  },
});
denied.save();
assert.equal(denied.persistent, false);
console.log('Daily course stability and rollover, share links, invalid data and denied storage passed.');
