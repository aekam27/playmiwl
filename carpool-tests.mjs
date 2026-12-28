import { finishTransfer } from './ride-test-helpers.mjs';
import assert from 'node:assert/strict';
import { City, CITY_SAVE, towers } from './dist/roam.mjs';
import { venues } from './dist/after-hours.mjs';
import { address, homes } from './dist/carpool.mjs';
import { home, flat } from './dist/house.mjs';

function game(seed) {
  const save = new Map();
  if (seed) save.set(CITY_SAVE, JSON.stringify(seed));
  return new City({ getItem: (k) => save.get(k), setItem: (k, v) => save.set(k, v) });
}
let m = game();
function frames(n, forward = 0, side = 0, action = false) {
  for (let i = 0; i < n * 2; i++) m.step(1 / 120, { forward, side, action: i === 0 && action });
}
const interact = (label, n = 254, finish = true) => {
  assert.equal(m.action, label);
  frames(n, 0, 0, true);
  if (finish) finishTransfer(m);
};
const reload = () => {
  m.save();
  m = new City(m.storage);
};
const turn = (n) => {
  frames(Math.abs(n), 0, Math.sign(n));
  frames(37);
};
const trust = (id) => m.people.roster.get(id).trust;
const crew = [11, 0];
const [club, dinner, , terrace, , harbour] = venues;

// A full day replayed with movement and action inputs, including waiting
// for the bus to cross the Saffron Room entrance.
m.routine.firstMorning();
assert(!m.pool.start([]));
assert(!m.pool.start([11, 11]));
assert(!m.pool.start([11, 0, 15]));
assert(!m.pool.start([50000]));
assert(m.pool.start([0, 11]));
assert(!m.pool.start([0]));
assert.equal(m.pool.address, address(11));
frames(8);
interact('Get up', 142);
interact('Wash up', 196);
interact('Get dressed', 208);
interact('Breakfast', 251);
interact('Head out', 277);
interact('Drive', 43);
assert.equal(m.routine.road.at(-1).building, address(11).building);
frames(77, 1);
interact('Pick up', 145);
assert.deepEqual(m.pool.aboard, [11]);
assert.equal(m.pool.address, address(0));
frames(128, 1);
interact('Pick up', 187);
assert.deepEqual(m.pool.aboard, crew);
assert.equal(m.pool.site, towers[0]);
frames(83, 1);
interact('Office', 186);
assert(!m.pool.trip);
assert.deepEqual(m.pool.morning, crew);
assert.equal(m.clock.today.route, 'pool');
assert.equal(trust(11), 1);
assert.equal(trust(0), 1);
for (let i = 0; i < 13 && !m.office; i++) frames(41, 1);
frames(23);
assert(m.pool.afterWork);
assert(m.clock.evening());
assert.equal(m.clock.attended, 3);
assert(!m.pool.start(crew, terrace));
assert(m.pool.start(crew, dinner));
frames(10);
frames(246, -1);
interact('Drive', 259);
assert.equal(m.pool.stage, 'out');
turn(91);
frames(602, 1);
frames(54, -1);
frames(2);
turn(-48);
frames(120, 1);
interact('Arrive', 246);
frames(63, 1);
assert(m.pool.atVenue);
assert.equal(m.after.place, dinner);
assert.equal(m.wallet.balance, 0);
assert(m.after.act(2));
frames(160);
assert(m.after.game.seated);
assert.equal(m.pool.companion.id, 0);
m.after.finish('leave');
assert(!m.after.act(2));
assert.equal(m.wallet.balance, 0);
assert(m.pool.returnRide());
frames(60, 1);
interact('Drive', 245);
assert.equal(m.pool.stage, 'drop');
frames(136, -1);
frames(80);
turn(-47);
frames(596, 1);
// The westbound return ride crossed into the oncoming lane. Stop for
// the patrol first. Guests and the drop-off should still be there.
assert.equal(m.patrol.chase?.code, 'lane');
interact('Pull over', 50);
assert.equal(m.wallet.bills.fines, 750);
assert.deepEqual(m.pool.aboard, crew);
interact('Drop off', 244);
assert.deepEqual(m.pool.aboard, [0]);
assert.equal(trust(11), 3);
turn(-7);
frames(117, 1);
interact('Drop off', 206);
assert.deepEqual(m.pool.home, crew);
assert.equal(trust(0), 2);
assert(!m.pool.available);
assert.equal(m.pin, flat);
assert.equal(m.mode, 'car');
turn(99);
frames(191, 1);
interact('Park', 91);
frames(32, 1);
frames(20);
assert(m.atHome);
interact('Sleep', 464);
assert.equal(m.clock.day, 2);
assert(!m.pool.trip);
assert.deepEqual(m.pool.home, []);
assert.deepEqual(m.pool.morning, []);
reload();
assert(m.pool.welcomeUsed);
assert.equal(trust(11), 3);

// A two-door stop should not change the seat of the second rider when
// the first one gets out. Older trips can have no saved seating plan.
for (const reduced of [false, true]) {
  const car = { x: 39, z: -10.2, yaw: Math.PI / 2 };
  m = game({ mode: 'car', pos: car, car, clock: { day: 1, now: 486 } });
  m.settings.reduced = reduced;
  assert(m.pool.start(crew));
  assert(m.pool.stop());
  const a = m.pool.animation;
  assert.equal(a.riders[0].side, 1);
  assert.equal(a.duration === 0.42, reduced);
  assert(!m.pool.stop());
  const xy = [m.car.x, m.car.z];
  const seen = new Set();
  let elapsed = 0;
  while (m.pool.animation && elapsed < 4) {
    m.step(1 / 120, { forward: 1, action: true });
    elapsed += 1 / 120;
    assert.deepEqual([m.car.x, m.car.z], xy);
    if (a.riders[0].open > 0.2) seen.add('open');
    if (a.riders[0].sit > 0.99) seen.add('sit');
  }
  assert.deepEqual([...seen], ['open', 'sit']);
  if (!reduced) assert(elapsed < a.duration * 0.8);
  assert.deepEqual(m.pool.aboard, [11]);
  reload();
  assert.equal(m.pool.seatSide(11), 1);
  assert.equal(m.pool.seatSide(0), -1);
  const bay = m.pool.bay;
  Object.assign(m.p, { x: bay.x, z: bay.z });
  Object.assign(m.car, { x: bay.x, z: bay.z });
  assert(m.pool.stop());
  const far = m.pool.animation.riders[0];
  assert.equal(far.side, -1);
  assert(far.path.points.length >= 4);
  while (m.pool.animation) {
    m.step(1 / 60);
    if (far.walk < 1) assert(Math.abs(far.x) > 1.16 || Math.abs(far.z) > 2.16);
  }
  assert.deepEqual(m.pool.aboard, crew);
}
m = game();

// Targeted cases use the same boarding and parking logic at the curb.
function park() {
  const goal = m.pool.bay;
  const spot = [0, 1, -1, 2, -2, 3, -3, 4, -4]
    .map((dx) => ({ ...goal, x: goal.x + dx }))
    .find((spot) => !m.blocked(spot, 2.16, 0, m.car, false));
  assert(spot, goal.building);
  m.yaw = 0;
  Object.assign(m.car, { x: spot.x, z: spot.z, yaw: 0 });
  Object.assign(m.p, { x: spot.x, z: spot.z, y: 0, vx: 0, vz: 0 });
  m.mode = 'car';
  m.speed = 0;
  assert(m.pool.canStop);
}
for (const h of homes) {
  assert(m.blocked(h, 0.48, 0, null, false));
  assert(!m.blocked(h.stop, 2.16, 0, m.car, false));
}
function startNight(venue, ids = crew) {
  assert(m.pool.start(ids, venue));
  m.board(m.car);
  frames(226);
  finishTransfer(m);
  assert.equal(m.pool.stage, 'out');
  assert.deepEqual(m.pool.aboard, ids);
  enterVenue(venue);
}
function enterVenue(v) {
  park();
  interact('Arrive');
  frames(40, 1);
  assert.equal(m.after.place, v);
  assert.equal(m.pool.venue, v);
  assert(m.pool.atVenue);
}
function backToCar(terrace = false) {
  assert(m.pool.returnRide(terrace));
  frames(40, 1);
  interact('Drive');
}
m = game({ clock: { now: 1090 }, wallet: { deliveries: 100, purchases: ['home'] } });
assert.equal(m.residence, home);
startNight(club);
m.after.chooseGuest(0);
assert(m.after.act(0));
for (let i = 0; i < 960 && m.after.game; i++) {
  if (m.after.game.t > 0.68) m.after.move(m.after.target);
  m.step(1 / 60);
}
assert(m.after.covered);
backToCar(true);
assert.equal(m.pool.stage, 'out');
enterVenue(terrace);
assert(m.after.act(0));
m.after.finish('leave');
backToCar();
assert.equal(m.pool.stage, 'drop');
park();
interact('Drop off', 23, false);
assert(m.pool.animation);
reload();
assert.equal(m.pool.stage, 'drop');
assert.deepEqual(m.pool.aboard, crew);
interact('Drop off');
reload();
assert.deepEqual(m.pool.aboard, [0]);
const firstTrust = trust(11);
assert.equal(firstTrust, 1);
park();
interact('Drop off');
reload();
assert.equal(trust(11), firstTrust);
assert.equal(m.pin, home);
assert(!m.pool.start(crew, club));

m = game({ clock: { now: 1100 }, wallet: { deliveries: 10 } });
startNight(club, [0]);
assert(m.after.act(1));
m.after.finish('leave');
assert.equal(m.clock.drinks, 1);
assert(m.pool.returnRide());
assert(!m.pool.trip);
assert.equal(m.mode, 'walk');
assert.equal(m.porchDoor, flat);
assert.equal(m.clock.drinks, 1);
assert(!m.pool.start([0], dinner));

m = game({ clock: { now: 1100 } });
startNight(harbour);
assert(m.after.act(2));
reload();
assert.equal(m.pool.stage, 'return');
assert(!m.pool.welcome);
backToCar();
park();
interact('Drop off');
m.pool.cancel();
assert(!m.pool.start(crew, club));
reload();
assert.deepEqual(m.pool.home, [11]);

m = game({ clock: { now: 581, missed: 1, locked: 7 } });
assert(m.pool.start(crew));
park();
interact('Pick up');
reload();
assert.equal(m.pool.aboard.length, 1);
park();
interact('Pick up');
assert.equal(m.pool.site.id, 7);
park();
interact('Office');
assert.equal(trust(0), 0);
assert.equal(trust(11), 0);
assert.equal(m.pin, towers[7]);
assert.equal(m.pool.arrival.room, m.rooms[7]);

// Walk from the saved carpool through the real entrance. Include a pair
// crossing over to opposite desks, a lone rider and a rear workstation.
for (const ids of [crew, [20, 19], [21, 20], [24, 25], [0], [23, 18]]) {
  const car = { x: -1.85, z: -6.72, yaw: 0 };
  m = game({
    routine: { done: 7 },
    mode: 'car',
    car,
    pos: { ...car, y: 0 },
    clock: { day: 2, now: 486, locked: 0 },
    pool: { day: 2, trip: { ids, stage: 'office', index: 0, site: 0, venue: null } },
  });
  const reduced = ids.length === 1;
  m.settings.reduced = m.rooms[0].reduced = reduced;
  assert(m.pool.stop());
  const leaving = m.pool.animation;
  while (m.pool.animation) m.step(1 / 60);
  const group = m.pool.arrival;
  assert(group);
  assert.deepEqual(
    group.walkers.map((a) => a.id),
    ids,
  );
  for (const [i, a] of group.walkers.entries()) {
    assert.equal(a.guard, leaving.riders[i].guard);
    assert(m.people.roster.get(a.id).a.commuting);
  }
  finishTransfer(m);
  frames(76, 1);
  frames(84);
  assert(group.walkers.every((a) => a.motion < 0.02 && Math.abs(a.z + towers[0].z - m.p.z) < 1.1));
  for (let i = 0; i < 275 && !m.office; i++) frames(1, 1);
  assert.equal(m.office, group.room);
  frames(32, 1);
  frames(68);
  assert(group.walkers.every((a) => a.z > 1 && a.z < 7 && a.motion < 0.02));
  if (ids === crew) {
    reload();
    assert.equal(m.office.arrival, m.pool.arrival);
    assert.deepEqual(
      m.pool.arrival.walkers.map((a) => a.id),
      ids,
    );
  }
  for (let i = 0; i < 92 && !m.office.byLift; i++) frames(1, 1);
  assert(m.office.byLift);
  frames(1, 0, 0, true);
  const r = m.office,
    team = m.pool.arrival;
  assert(r.ride?.up);
  let halfway = false;
  while (r.ride) {
    m.step(1 / 60);
    if (r.height > 0.1 && r.height < 0.9) {
      halfway = true;
      for (const a of team.walkers) {
        assert.equal(a.ride, r.ride);
        assert(a.z > 11.2 && a.z < 15.8 && Math.abs(a.x) < 1.6);
      }
    }
  }
  assert(halfway && r.upper);
  let sits = false;
  for (let i = 0; i < 420 && !team.complete; i++) {
    m.step(1 / 60);
    const [a, b] = team.walkers;
    if (b) assert(Math.hypot(a.x - b.x, a.z - b.z) > 0.7, 'The two desk paths overlap');
    if (a.seat > 0 && a.seat < 1) sits = true;
  }
  assert(sits && team.complete);
  r.cleared = true; // Allow conversations beyond the story gate on the second row.
  for (const a of team.walkers) {
    const coworker = m.people.roster.get(a.id);
    assert(a.desk && a.seat === 1 && a.x === a.place.x && a.z === a.place.z);
    if (coworker.a.desk) assert.equal(a.x, coworker.a.x);
    else assert(a.place.guest);
    Object.assign(r.p, { x: a.side * 1.46, z: a.z });
    m.syncInside();
    assert.deepEqual(
      m.people.nearby().filter((p) => p === coworker),
      [coworker],
    );
    assert(m.people.begin(coworker));
    assert.equal(m.people.talking, a);
    assert.equal(r.chat, a);
    m.people.end();
  }
  reload();
  assert(m.pool.arrival.walkers.every((a) => a.desk));
  m.pool.reset();
  assert(!m.office.arrival);
  assert(ids.every((id) => !m.people.roster.get(id).a.commuting));
}
m = game();
const neighbour = [...m.people.roster.values()].find((x) => x.id !== 11 && address(x.id) === address(11));
m.after.trust(neighbour, 0);
assert(m.pool.start([11, neighbour.id]));
park();
interact('Pick up');
assert.equal(m.pool.stage, 'office');
m.startJob(towers[0]);
assert(!m.pool.trip);
assert(!m.pool.available);
m = game();
assert(m.pool.start([0]));
assert(m.clock.commute());
assert(!m.pool.trip);
for (const invalid of [
  { ids: [11, 11] },
  { ids: [-1] },
  { index: 2 },
  { site: 50 },
  { stage: 'bogus' },
  { stage: 'out', venue: 4 },
]) {
  m = game({
    pool: { day: 1, trip: { ids: crew, stage: 'pickup', index: 0, venue: null, site: 0, ...invalid } },
  });
  assert(!m.pool.trip);
}
console.log(
  'Carpool passed · full commute, dinner, club and terrace, late arrivals, cabs, reloads and both homes.',
);
