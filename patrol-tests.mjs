import { finishTransfer } from './ride-test-helpers.mjs';
import assert from 'node:assert/strict';
import { City, CITY_SAVE, towers } from './dist/roam.mjs';
import { venues } from './dist/after-hours.mjs';

function street(mode, x = -115, z = 0, yaw = Math.PI / 2) {
  const data = new Map();
  const m = new City({ getItem: (key) => data.get(key), setItem: (k, v) => data.set(k, v) });
  m.mode = mode;
  m.yaw = yaw;
  m.pin = towers[4];
  if (m.ride) Object.assign(m.ride, { x, z, yaw });
  Object.assign(m.p, { x, z });
  return m;
}
function frames(m, n, input = {}) {
  for (let i = 0; i < n; i++) m.step(1 / 120, input);
}
const turbo = { forward: 1, boost: true };

function pullOver(m) {
  assert(m.patrol.chase);
  const before = m.wallet.bills.fines;
  frames(m, 1, { action: true });
  if (m.speed > 0) assert.equal(m.wallet.bills.fines, before, 'No charge until stopped');
  frames(m, 134);
  assert.equal(m.patrol.chase, null);
}

// The turning buses at both junctions used to meet the player nose first
// and lock up, even on the centre line with space in the next lane.
for (const mode of ['walk', 'car', 'bike']) {
  const m = street(mode, -116, 234);
  frames(m, mode === 'walk' ? 720 : 380, turbo);
  assert(m.p.x > -70 && Math.abs(m.p.z - 234) < 0.1, mode + ' crosses Harbour Walk');
  const union = street(mode, 314, 78, -Math.PI / 2);
  frames(union, mode === 'walk' ? 2800 : 1100, turbo);
  assert(union.p.x < 85, mode + ' passes the bus turning at Union Street');
}
for (const b of towers)
  for (const side of [-1, 1]) {
    const m = street('car', b.x + side * 6, b.z + 13.5, (-side * Math.PI) / 2);
    assert(!m.rideBlocked(m.p, m.car));
    m.dismount();
    finishTransfer(m);
    assert.equal(m.mode, 'walk', b.building + ' tight parking');
    assert(!m.blocked(m.p, 0.48, 0, null, true));
    assert.equal(m.near, m.car);
  }
for (const b of venues) {
  const m = street('walk');
  for (const sign of [-1, 1]) {
    assert(
      !m.blocked({ x: b.x + sign * 11.95, z: b.z + 3.45 }, 0.48, 0, null, false),
      'Open space between chairs',
    );
    assert(m.blocked({ x: b.x + sign * 10, z: b.z + 1.5 }, 0.48, 0, null, false), 'Table or speaker');
  }
}
for (const mode of ['car', 'bike']) {
  const m = street(mode);
  m.loops = m.traffic = [];
  frames(m, 260, turbo);
  assert(m.patrol.warning);
  frames(m, 120, { forward: -1 });
  assert.equal(m.wallet.bills.fines, 0, 'Correcting speed avoids a ticket');
  frames(m, 440, turbo);
  assert.equal(m.patrol.chase.code, 'speed');
  assert.equal(m.action, 'Pull over');
  assert.equal(m.wallet.bills.fines, 0, 'Dispatch does not issue a fine');
  pullOver(m);
  assert.equal(m.mode, mode);
  assert.equal(m.speed, 0);
  assert.equal(m.wallet.bills.fines, 500, 'One charge for continuous speeding');
  assert.equal(m.after.cases.length, 1);
  assert.equal(m.after.pending, 0, 'A ticket is not a fight');
  m.save();
  const reload = new City(m.storage);
  assert.equal(reload.patrol.tickets, 1);
  assert.equal(reload.clock.today.incident, 'stop');
  assert.equal(reload.clock.today.route, mode);
  assert.equal(reload.clock.custody, 0);
  assert.equal(reload.wallet.bills.fines, 500);
  assert.equal(reload.after.openCases, 1);
  reload.clock.day++;
  frames(reload, 1);
  assert.equal(reload.patrol.tickets, 0);
  assert.equal(reload.after.openCases, 1, 'Day change keeps the case history');

  const wrong = street(mode, -85, 2.7);
  wrong.loops = wrong.traffic = [];
  frames(wrong, 330, { forward: 1 });
  assert.equal(wrong.patrol.chase.code, 'lane');
  pullOver(wrong);
  assert.equal(wrong.wallet.bills.fines, 750);
  const right = street(mode, -85, -2.7);
  right.loops = right.traffic = [];
  frames(right, 330, { forward: 1 });
  assert.equal(right.patrol.chase, null);
  assert.equal(right.wallet.bills.fines, 0);

  const drunk = street(mode);
  drunk.clock.drinks = 1;
  frames(drunk, 220, { forward: 1 });
  assert.equal(drunk.action, 'Surrender');
  pullOver(drunk);
  assert.equal(drunk.patrol.arrests, 1);
  assert.equal(drunk.wallet.bills.fines, 3000);
  assert.equal(drunk.mode, 'walk');
  assert.equal(drunk.near, drunk[mode]);
  assert(!drunk.blocked(drunk.p, 0.48, 0, null, true));
  assert.equal(drunk.after.outcome.kind, 'custody');
  const resumed = new City(drunk.storage);
  assert.equal(resumed.patrol.arrests, 1);
  assert.equal(resumed.wallet.bills.fines, 3000);
  assert.equal(resumed.near, resumed[mode]);
}
const a = street('car');
a.loops = a.traffic = [];
a.clock.now = 535;
for (let i = 0; i < 3; i++) {
  Object.assign(a.car, { x: -100, z: 0 });
  Object.assign(a.p, { x: -100, z: 0 });
  a.speed = 0;
  frames(a, 440, turbo);
  assert.equal(a.action, i < 2 ? 'Pull over' : 'Surrender');
  pullOver(a);
  if (i < 2) frames(a, 450);
}
assert.equal(a.after.openCases, 3);
assert.equal(a.patrol.arrests, 1);
assert(a.clock.missed, 'Custody can cost a meeting');
assert.equal(a.clock.today.held, a.clock.missed);
assert.equal(a.clock.today.incident, 'custody');
assert.equal(new City(a.storage).clock.custody, 1);
assert.equal(a.mode, 'walk');
assert.equal(a.after.pending, 0);
assert.equal(a.wallet.bills.fines, 1500);
assert.equal(a.near, a.car);
a.after.outcome = null;
a.step(1 / 120, { action: true });
frames(a, 55);
assert.equal(a.mode, 'car', 'The released driver can collect the car immediately');
assert.equal(JSON.parse(a.storage.getItem(CITY_SAVE)).patrol.arrests, 1);

for (const yaw of [0, Math.PI / 2, Math.PI]) {
  const m = street('car', 0, 0, 0);
  m.loops = [];
  m.traffic = [{ x: 0, z: 15, kind: 'sedan', yaw, w: 1.74, d: 4.28, speed: 0 }];
  m.speed = 24;
  frames(m, 130, { forward: 1 });
  if (yaw === 0) pullOver(m);
  else assert.equal(m.patrol.chase, null);
  assert.equal(
    m.wallet.bills.fines,
    yaw === 0 ? 1500 : 0,
    'Only a hard same-direction rear-end crash counts',
  );
}
// Real traffic, no shortcuts or mocks. Both vehicles can outrun a
// pursuing unit, be caught at cruising speed, or surrender midway.
for (const mode of ['car', 'bike']) {
  const run = street(mode);
  frames(run, 460, turbo);
  const unit = run.patrol.chase.unit;
  const start = unit.x;
  assert(start < run.p.x - 12);
  frames(run, 426, { ...turbo, fly: true });
  assert.equal(run.mode, mode, 'Cannot ditch the vehicle to bypass a stop');
  assert.equal(run.action, 'Surrender');
  assert(unit.x > start + 90 && unit.x < run.p.x, 'Patrol drives in the world');
  assert.equal(run.rideBlocked(unit, unit), false);
  run.save();
  const resume = new City(run.storage);
  assert(resume.patrol.chase.fleeing, 'Reload preserves the decision');
  assert.equal(resume.speed, run.speed);
  assert.equal(resume.patrol.chase.unit.x, unit.x);
  for (const escape of [run, resume]) {
    frames(escape, 395, turbo);
    assert.equal(escape.patrol.chase, null);
    assert(escape.patrol.notice?.escape);
    assert.equal(escape.clock.today.incident, 'escape');
    assert.equal(escape.patrol.arrests, 0);
    assert.equal(escape.after.openCases, 0);
    assert.equal(escape.wallet.bills.fines, 0);
    frames(escape, 132, turbo);
    assert.equal(escape.patrol.warning, null, 'No repeat stop while completing the same run');
  }

  // Brake for Central Ave, steer north, then accelerate away. The unit
  // must round the corner itself and stay out of every traffic footprint.
  const turn = street(mode, -113);
  frames(turn, 425, turbo);
  const cop = turn.patrol.chase.unit;
  for (let i = 0; i < 480; i++) {
    const { x, z } = cop,
      speed = turn.speed;
    const steer = turn.p.x > (mode === 'bike' ? 22 : 20) ? -5 * turn.yaw + (33 - turn.p.x) * 0.135 : 0;
    const forward = turn.p.z > 9 || speed < 17 ? 1 : speed > 19 ? -1 : 0;
    frames(turn, 1, { forward, boost: turn.p.z > 9, side: Math.max(-1, Math.min(1, steer)) });
    assert(Math.hypot(cop.x - x, cop.z - z) < 0.32, 'No teleport across a corner');
    assert(!turn.rideBlocked(cop, cop), 'Cruiser respects street collision bounds');
  }
  assert(Math.abs(cop.x - 33) < 2 && cop.z > 30 && Math.abs(cop.yaw) < 0.2, 'Patrol followed the turn');

  const caught = street(mode);
  frames(caught, 430, turbo);
  frames(caught, 480, { forward: 1 });
  assert(caught.patrol.chase.close > 0);
  assert.equal(caught.wallet.bills.fines, 0);
  frames(caught, 180, { forward: 1 });
  assert.equal(caught.patrol.chase, null);
  assert.equal(caught.mode, 'walk');
  assert.equal(caught.near, caught[mode]);
  assert.equal(caught.patrol.arrests, 1);
  assert.equal(caught.clock.today.incident, 'caught');
  assert.equal(caught.wallet.bills.fines, 500);
  assert.equal(caught.after.cases.length, 1);
  assert.match(caught.after.cases[0], /Caught fleeing/);

  const coast = street(mode);
  frames(coast, 450, turbo);
  frames(coast, 740);
  assert.equal(coast.patrol.chase, null);
  assert.equal(coast.patrol.arrests, 0, 'Letting the vehicle coast to a stop is cooperation');
  assert.equal(coast.wallet.bills.fines, 500);

  const surrender = street(mode);
  frames(surrender, 880, turbo);
  pullOver(surrender);
  assert.match(surrender.after.cases[0], /Surrendered after fleeing/);
  assert.equal(surrender.patrol.arrests, 1);
  assert.equal(surrender.wallet.bills.fines, 500);
}
const wall = street('bike', 0, 8, 0);
wall.speed = 27;
frames(wall, 80, { forward: 1 });
assert.equal(wall.after.incidents, 0, 'No fine for brushing a wall');
console.log(
  'City junctions, tight exits, outdoor tables, police pursuits, escapes, fines, custody, recovery and saves passed.',
);
