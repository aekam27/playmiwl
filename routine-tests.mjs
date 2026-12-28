import assert from 'node:assert/strict';
import { City, CITY_SAVE, towers, dist } from './dist/roam.mjs';
import { home, flat, world, parking, homeCollision, bed } from './dist/house.mjs';

function game(seed, reduced = false) {
  const data = new Map();
  if (seed) data.set(CITY_SAVE, JSON.stringify(seed));
  return new City({ getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) }, { reduced });
}
const run = (m, frames, input = {}) => {
  for (let t = 0; t < frames; t++) m.step(1 / 120, input);
};
function activate(m, label) {
  assert.equal(m.action, label);
  run(m, 1, { action: true });
  for (let k = 0; k < 1600 && (m.routine.busy || m.transition || m.parking); k++) run(m, 1);
  assert(!m.routine.busy && !m.transition);
}
function reload(m) {
  m.save();
  return new City(m.storage, m.settings);
}
function inside(m) {
  assert(m.atHome);
  assert(!homeCollision(m.p, 0.48, m.residence));
}

for (const owned of [false, true]) {
  const door = owned ? home : flat,
    bays = parking(door);
  let m = game(owned ? { wallet: { deliveries: 100, purchases: ['home'] } } : null, owned);
  if (owned) {
    assert(m.clock.evening());
    assert(m.routine.goHome());
    assert.equal(m.porchDoor, home);
    activate(m, 'Enter');
    inside(m);
    activate(m, 'Sleep');
  } else m.routine.firstMorning();
  const startDay = m.clock.day;
  const balance = m.wallet.balance,
    bills = m.wallet.bills.days;
  m = reload(m);
  inside(m);
  assert(m.routine.inBed);
  assert.equal(m.clock.now, 450);
  assert.equal(m.residence, door);
  assert(!m.after.canTravel);
  run(m, 46);
  assert.equal(m.clock.now, 450);
  assert.equal(m.routine.closedEyes, 1);
  activate(m, 'Get up');
  assert(!m.clock.report);
  assert.equal(m.routine.sleeping, 0);
  // Interrupted assisted walks give the controls back without a time charge.
  run(m, 1, { action: true });
  run(m, 8, { side: 1 });
  assert(!m.routine.busy);
  assert.equal(m.routine.done, 0);
  for (const [i, label] of ['Wash up', 'Get dressed', 'Breakfast'].entries()) {
    activate(m, label);
    m = reload(m);
    inside(m);
    assert.equal(m.routine.done, (2 << i) - 1);
    assert.equal(Math.floor(m.clock.now), [458, 463, 471][i]);
  }
  activate(m, 'Head out');
  assert(!m.atHome);
  assert.equal(m.pin, m.clock.site);
  assert.equal(m.near, m.car);
  for (const [i, v] of m.vehicles.entries()) assert(dist(v, bays[i]) < 0.01);
  m = reload(m);
  assert(m.routine.active);
  activate(m, 'Drive');
  assert(m.routine.road.length > 0);
  assert.equal(m.ride, m.car);
  if (!owned) {
    run(m, 462, { forward: 1 });
    run(m, 16);
    assert(m.routine.arrival);
    activate(m, 'Park');
    assert.equal(m.mode, 'walk');
    assert(dist(m.car, m.routine.parkingSpot) < 1);
    m = reload(m);
    for (let k = 0; k < 1200 && !m.office; k++) run(m, 1, { forward: 1 });
    assert.equal(m.office?.site, towers[0]);
    assert(!m.routine.active);
    assert(m.clock.attend(0));
    assert(m.clock.attend(1));
  } else {
    run(m, 64, { forward: 1 });
    assert(m.car.z < bays[0].z - 1);
    activate(m, 'Park');
  }
  assert(m.clock.evening());
  assert(m.routine.goHome());
  assert(!m.office);
  assert.equal(m.action, 'Enter');
  // Enter using the actual controls rather than the helper path.
  run(m, 81, { forward: 1 });
  run(m, 44);
  inside(m);
  assert.equal(m.action, 'Sleep');
  run(m, 1, { action: true });
  while (m.routine.walk) run(m, 1);
  run(m, Math.floor(m.routine.motion.duration * 60));
  assert.equal(m.routine.sleeping, 1);
  assert(m.routine.displayTime > m.clock.now);
  assert(!m.clock.sleep());
  m = reload(m);
  inside(m);
  assert.equal(m.clock.day, startDay);
  activate(m, 'Sleep');
  assert.equal(m.clock.day, startDay + 1);
  assert.equal(m.clock.woke, 450);
  assert.equal(m.wallet.balance, balance);
  assert.equal(m.wallet.bills.days, bills);
  assert.equal(m.routine.done, 0);
  m = reload(m);
  assert(m.routine.inBed);
  assert.equal(m.clock.day, startDay + 1);
  assert.equal(m.clock.woke, 450);
  // Rush out without using the bathroom or the kitchen.
  activate(m, 'Get up');
  run(m, 60, { side: 1 });
  run(m, 210, { forward: -1 });
  assert(!m.atHome);
  assert(m.routine.active);
  assert.equal(m.routine.done, 0);
}

const legacy = game({
  pos: { ...world(home, bed.x, bed.z), y: 0 },
  mode: 'walk',
  wallet: { deliveries: 100, purchases: ['home'] },
});
assert(legacy.porch && !legacy.atHome);
assert.equal(legacy.porchDoor, home);
const moving = game({ wallet: { deliveries: 100 } });
assert(moving.routine.goHome());
activate(moving, 'Enter');
assert.equal(moving.residence, flat);
assert(moving.wallet.buy('home', 0));
assert.equal(moving.residence, home);
assert.equal(moving.porchDoor, home);
assert.equal(reload(moving).porchDoor, home);
for (const amount of [2, 3]) {
  let m = game({ clock: { now: 1260, drinks: amount, attended: 3 }, after: { intro: true } });
  assert(m.routine.goHome());
  activate(m, 'Enter');
  activate(m, 'Sleep');
  assert.equal(m.clock.woke, amount === 2 ? 610 : 735);
  assert.equal(m.clock.penalty, amount - 1);
  m = reload(m);
  activate(m, 'Get up');
  assert.equal(m.clock.totalMissed, amount - 1);
  assert.equal(m.clock.day, 2);
  assert.equal(m.clock.drinks, 0);
}
const turn = game({ clock: { now: 1679 } });
run(turn, 240);
assert(turn.routine.inBed);
assert.equal(turn.clock.day, 2);
assert.equal(turn.clock.woke, 660);
const old = game({ pos: { x: 4, y: 0, z: 10 }, mode: 'walk', clock: { now: 647 }, routine: { done: -7 } });
old.routine.firstMorning();
assert.equal(old.clock.now, 647);
assert(!old.atHome);
assert.equal(old.routine.done, 0);
console.log(
  'Both front doors, sleep and reload, getting ready, driving to the office, morning shortcuts, late alarms and moving house passed.',
);
