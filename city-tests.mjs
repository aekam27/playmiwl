import assert from 'node:assert/strict';
import { dailyRace } from './dist/adventure.mjs';
import { assignment } from './dist/assignments.mjs';
import { Race } from './dist/race.mjs';
import { ISLANDS, UNIT } from './dist/three/course.mjs';
import { streetSurface, streetX, streetBend } from './dist/three/streets.mjs';

// Restore the exact fleet at the start of each attempt. Traffic is
// simulated in fixed physics steps independently of the render rate.
const jobs = [0, 1, 5].map((day) => assignment({ day, answers: [1, 0], records: [], legacy: 0, retries: 0 }));
function run(stage, hz) {
  const game = new Race(stage);
  const fleet = structuredClone(game.traffic);
  assert.ok(fleet.length >= 4);
  const surface = streetSurface(game.road);
  let movedAside = false;
  for (let frame = 0; frame < hz * 50 && game.mode === 'playing'; frame++) {
    const p = game.player;
    const nearest = game.traffic.find((c) => c.x > p.x);
    game.step(1 / hz, {
      right: true,
      jump: true,
      steer: nearest ? Math.max(-1, Math.min(1, (nearest.lane * 96 - p.side - 0.1 * p.vs) / 23)) : 0,
    });
    assert.ok(Number.isFinite(streetX(p.x)) && Number.isFinite(streetBend(p.x)));
    assert.ok(
      Math.abs(surface.altitude(p.x, game.road.height(p.x)) - (309 - surface.height(p.x)) / UNIT) < 1e-6,
    );
    for (const car of game.traffic) {
      if (Math.abs(p.x - car.x) < 90) {
        assert.ok(Math.abs(car.side - p.side) > 50, 'Commuter keeps clear');
        if (car.yield > 0.5) movedAside = true;
      }
      assert.ok(Math.abs(car.side) <= 187);
      assert.ok(Math.abs(car.turn) <= 0.19);
    }
  }
  assert.ok(movedAside);
  assert.equal(game.mode, 'cleared');
  const brakes = game.events.filter((e) => e.type === 'brake').length;
  if (stage.index >= 0) assert.equal(brakes, 0);
  else assert.ok(brakes > 0 && brakes <= fleet.length);
  game.retry();
  assert.deepEqual(game.traffic, fleet);
  assert.equal(game.elapsed, 0);
}
for (const hz of [30, 60, 120]) {
  for (const s of [...jobs, ...ISLANDS.filter((s) => s.vehicle)]) run(s, hz);
  for (const vehicle of ['bike', 'rally']) {
    const stage = dailyRace(vehicle, 21000);
    assert.deepEqual(new Race(stage).traffic, []);
    run({ ...stage, depth: true }, hz);
  }
}
function straight(hz) {
  const game = new Race(jobs[0]);
  for (let i = 0; i < hz * 5; i++) game.step(1 / hz, { right: true, jump: true });
  return game.traffic;
}
assert.deepEqual(straight(30), straight(120));
console.log(
  'City traffic, passing clearance, road heights, retries and untouched 2D races passed at 30, 60 and 120 Hz.',
);
