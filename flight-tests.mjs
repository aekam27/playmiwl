import assert from 'node:assert/strict';
import { SkyRush, flightStage, hoops, maxScore, scoreTarget } from './dist/three/flight.mjs';
import { GameEngine } from './dist/platformer.mjs';
import { ISLANDS } from './dist/three/course.mjs';
import { Race } from './dist/race.mjs';
import { BossBattle } from './dist/boss.mjs';
import { Profile } from './dist/profile.mjs';

// Replay using only digital movement keys and boost. No teleports or score edits.
for (const hz of [30, 60, 120]) {
  const game = new SkyRush();
  let steps = 0;
  while (game.mode === 'playing' && steps++ < hz * 70) {
    const p = game.player,
      next = hoops[game.next];
    const axis = (n, v) => (Math.abs(n - v * 0.1) < 0.33 ? 0 : Math.sign(n - v * 0.1));
    game.step(1 / hz, {
      steer: next ? axis(next.side - p.side, p.vs) : 0,
      forward: next ? axis(next.y - p.y, p.vy) : 0,
      jump: true,
    });
    assert.ok(p.fuel >= 0 && p.fuel <= 1);
    assert.ok(p.y >= 1 && p.y < 13 && Math.abs(p.side) < 9);
  }
  assert.equal(game.mode, 'cleared');
  assert.equal(game.player.x, flightStage.length);
  assert.equal(game.hits, 30);
  assert.equal(game.longest, 30);
  assert.equal(game.perfect, 30);
  assert.equal(game.score, maxScore);
  assert.equal(game.events.filter((e) => e.points).length, 30);
  assert.equal(scoreTarget('#flight/' + game.score), game.score);
  game.retry();
  assert.equal(game.score, 0);
  assert.equal(game.next, 0);
  assert.equal(game.events.length, 0);
  assert.equal(game.stageAttempts, 2);
  while (game.mode === 'playing') game.step(1 / hz, {});
  assert.ok(game.hits < 10 && game.hits > 0);
  assert.ok(game.events.some((e) => e.type === 'miss'));
  assert.equal(game.next, 30);
}
for (const invalid of [
  '#flight/-1',
  '#flight/5',
  '#flight/55550',
  '#flight/40/3',
  '#flight/20e2',
  '#flight/NaN',
])
  assert.equal(scoreTarget(invalid), 0);
const low = new SkyRush(),
  high = new SkyRush();
for (const game of [low, high]) {
  game.player.fuel = 0.1;
  for (let i = 0; i < 57; i++) game.step(1 / 60, { forward: game === low ? -1 : 1 });
}
assert.ok(low.player.fuel > high.player.fuel + 0.04);
assert.ok(low.player.vx > high.player.vx);

const run = new GameEngine(ISLANDS);
run.selectLevel(0);
const start = run.player.x;
for (let i = 0; i < 15; i++) run.step(1 / 60, { dashPressed: i === 0 });
assert.ok(run.player.x - start > 47 && run.player.x - start < 50);
const end = run.player.x;
run.step(1 / 60, { dashPressed: true });
assert.equal(run.player.x, end);
run.retry();
assert.equal(run.dashWait, 0);
for (let i = 0; i < 52; i++) run.step(1 / 60, { forward: 1 });
for (let i = 0; i < 20; i++) run.step(1 / 60, { forward: 1, jump: true });
const aim = run.landing();
assert.ok(aim);
// Stop on the first physics tick of contact instead of running out a display frame.
for (let i = 0; i < 100 && !run.player.grounded; i++) run.step(1 / 120, { forward: 1, jump: true });
assert.equal(run.player.y + 32, aim.y);
assert.ok(Math.abs(aim.x - run.player.x - 13) <= run.player.vx / 120);
const fight = new BossBattle('bramble', 3, {}, true);
fight.step(1 / 60, { steer: 1, dashPressed: true });
assert.ok(fight.dashWait > 0);
for (const index of [2, 5]) {
  const race = new Race(ISLANDS[index]);
  const p = race.player;
  Object.assign(p, { vx: 420, fuel: 0.15, side: 12 });
  Object.assign(race.rival, { x: 300, side: 13 });
  for (let i = 0; i < 48; i++) race.charge(1 / 120, { right: true });
  assert.ok(p.fuel > 0.2 && race.events.some((e) => e.type === 'draft'));
  const before = p.fuel;
  for (let i = 0; i < 35; i++) race.charge(1 / 120, { steer: 1, left: true });
  race.charge(1 / 120, { right: true });
  assert.ok(p.fuel > before + 0.2 && race.events.some((e) => e.type === 'slide'));
}
const data = new Map(),
  storage = { setItem: (k, v) => data.set(k, v), getItem: (k) => data.get(k) };
const profile = new Profile(storage, {}, true);
profile.skyBest = 8400;
profile.save();
assert.equal(new Profile(storage, {}, true).skyBest, 8400);
assert.equal(new Profile(storage).skyBest, 0);
console.log(
  'Sky Rush, low flight, scores, challenge links, dash, landing prediction, drafting and drifting passed.',
);
