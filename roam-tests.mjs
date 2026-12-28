import { finishTransfer } from './ride-test-helpers.mjs';
import assert from 'node:assert/strict';
import { City, CITY_SAVE, towers, coast, volumes, dist, contains, routeFrom } from './dist/roam.mjs';
import { visibility } from './dist/three/harbour.mjs';
import { clearance } from './dist/three/roam-view.mjs';

const memory = new Map([['one-more-try.office.week.v1', 'story-unchanged']]);
const store = { getItem: (key) => memory.get(key), setItem: (key, value) => memory.set(key, value) };
let game;
const frames = (n, input = {}) => {
  for (let i = 0; i < n; i++) game.step(1 / 120, input);
};
const tap = (key) => frames(1, { [key]: true });
function roundTrip(b) {
  const m = game;
  frames(360, { forward: 1 });
  assert.equal(m.office.site, b);
  assert(m.office.byLift);
  tap('action');
  frames(480);
  assert(m.office.upper);
  assert.equal(m.p.y, b.level);
  frames(178, { forward: 1 });
  if (b.day === 1) frames(116);
  else tap('action');
  frames(213, { forward: 1 });
  assert(m.office.atSeat, b.building);
  tap('action');
  assert(m.office.seated);
  const room = m.office;
  if (m.story.dialogue) room.sideOffer = true;
  tap('action');
  assert(!room.seated);
  assert.equal(m.job.from, b);
  frames(425, { forward: -1 });
  assert(room.byLift);
  tap('action');
  frames(482);
  assert.equal(m.p.y, 0);
  frames(217, { forward: -1 });
  frames(40);
  assert.equal(m.office, null);
  assert(m.p.z < b.z);
}
// Test a free-flight approach at each corner of a delivery. The player
// can set a new heading by dragging without entering another scene.
function flyTo(goal) {
  let budget = 1700;
  const { p } = game;
  while (dist(p, goal) > 1.25 && budget-- > 0) {
    game.yaw = Math.atan2(goal.x - p.x, goal.z - p.z);
    frames(1, { forward: Math.min(1, dist(p, goal) * 0.21) });
  }
  assert(budget > 0, JSON.stringify([goal, p]));
  frames(72);
}
function delivery(b) {
  const { job: j, p } = game;
  tap('fly');
  frames(142);
  if (!b.sky) {
    while (p.y > 5.6) frames(1, { down: true });
    frames(100);
    assert(p.y < 5 && p.y > 3.35);
  }
  for (const [index, goal] of j.route.entries()) {
    if (b.sky) {
      for (let i = 0; i < 90; i++) {
        const error = goal.y - p.y - 1 - p.vy * 0.11;
        frames(1, { up: error > 0.31, down: error < -0.31 });
      }
    }
    flyTo(goal);
    assert.equal(j.next, index + 1, b.building);
  }
  flyTo({ x: j.to.x, z: j.to.z - 4 });
  tap('fly');
  frames(172);
  assert.equal(game.mode, 'walk');
  game.yaw = 0;
  frames(124, { forward: 1 });
  assert.equal(game.office?.site, j.to);
  assert.equal(game.job, null);
  assert(game.completed & (1 << b.id));
  assert(game.best[b.id] > 0);
  game.save();
}
assert.equal(towers.length, 12);
for (const b of towers) {
  game = new City(store);
  game.office = null;
  game.mode = 'walk';
  Object.assign(game.p, { x: b.x, z: b.z - 4.2, y: 0, vx: 0, vz: 0, vy: 0 });
  for (const q of routeFrom(b)) assert(!volumes.some((o) => contains(o, q, 3)));
  roundTrip(b);
  delivery(b);
}
game = new City(store);
assert.equal(game.done, 12);
assert.equal(game.entries, 4095);
assert.equal(memory.get('one-more-try.office.week.v1'), 'story-unchanged');
console.log(
  'All twelve street entrances, lift round trips, office encounters, meetings, deliveries and personal bests passed.',
);
for (const rate of [30, 60, 120]) {
  const run = (s, input) => {
    for (let f = 0; f < Math.round(s * rate); f++) frames(120 / rate, input);
  };
  for (const [key, direction] of [
    ['car', -1],
    ['bike', 1],
  ]) {
    game = new City(store);
    game.office = null;
    game.mode = 'walk';
    game.yaw = 0;
    const vehicle = game[key];
    Object.assign(game.p, { x: vehicle.x, z: vehicle.z - 2.8, y: 0, vx: 0, vz: 0 });
    assert.equal(game.near, vehicle);
    tap('action');
    finishTransfer(game);
    assert.equal(game.ride, vehicle);
    run(1.3, { forward: 1, boost: 1 });
    assert(direction * game.p.x > 15);
    assert(Math.abs(game.speed) > 22);
    tap('action');
    run(1.41);
    finishTransfer(game);
    assert.equal(game.mode, 'walk');
    assert.equal(game.near, vehicle);
    const spot = { x: vehicle.x, z: vehicle.z };
    game.save();
    game = new City(store);
    assert(dist(game[key], spot) < 0.01);
    assert.equal(game.near, game[key]);
    tap('action');
    finishTransfer(game);
    tap('fly');
    frames(1);
    finishTransfer(game);
    run(2);
    assert.equal(game.mode, 'air');
    assert(game.p.y > 6);
    assert(dist(game[key], spot) < 0.01);
    memory.delete(CITY_SAVE);
  }
  game = new City(store);
  tap('fly');
  run(1);
  run(2, { up: true, forward: 1 });
  run(0.33);
  assert(game.p.y > towers[0].roof);
  assert(game.p.z > 15);
  tap('fly');
  run(1.5);
  assert.equal(game.mode, 'walk');
  assert.equal(game.roof, towers[0].roof);
  game.save();
  game = new City(store);
  assert.equal(game.roof, towers[0].roof);
  run(6, { forward: 1 });
  assert.equal(game.mode, 'air');
  tap('fly');
  run(3);
  assert.equal(game.mode, 'walk');
  assert.equal(game.p.y, 0);
  memory.delete(CITY_SAVE);
}
game = new City();
frames(36, { side: 1 });
tap('action');
finishTransfer(game);
frames(960, { forward: 1, boost: 1 });
assert(game.p.x < coast.right);
assert(game.p.z < coast.top);
assert(Number.isFinite(game.speed));
assert(clearance({ x: 0, z: 14, y: 0 }, 0, -1, 7, 3) < 1);
assert.equal(clearance({ x: 0, z: 14, y: 45 }, 0, -1, 7, 3), 7);
game = new City();
tap('fly');
frames(430, { forward: 1 });
assert(game.p.z < 15);
assert(game.p.y < 10, 'The façade cannot teleport Miwl to the roof');
frames(151, { side: 1, forward: 1 });
assert(Math.abs(game.p.x) > 5);
// A moving bus should fade only while crossing the player's view.
const bus = { x: 0, z: 2.7, yaw: Math.PI / 2, w: 2.22, d: 8.48, kind: 'bus' };
const lens = { x: 0, y: 2.94, z: 0.23 },
  spawn = { x: 0, y: 0, z: 5.14 };
const faded = visibility(bus, spawn, lens);
assert(faded >= 0.25 && faded < 1, 'Solid traffic must remain visible through the cutaway');
assert.equal(visibility({ ...bus, z: 10 }, spawn, lens), 1);
assert.equal(visibility(bus, { ...spawn, y: 12 }, lens), 1);

// A player flush against the inside jamb must be able to keep walking
// straight through the same gap on the street side, in either direction.
game = new City();
for (const b of towers) {
  for (const x of [-1.57, 1.57]) {
    game.enter(b);
    Object.assign(game.office.p, { x, z: 1.32, vx: 0, vz: 0 });
    game.syncInside();
    frames(124, { forward: -1 });
    assert(!game.office && game.p.z < b.z - 4, b.building + ' edge exit ' + x);
    frames(172, { forward: 1 });
    assert.equal(game.office?.site, b);
  }
}
game = new City();
game.enter(towers[0]);
Object.assign(game.bike, { x: 1.1, z: 13.76, yaw: 0 });
Object.assign(game.office.p, { x: 1.1, z: 1.32 });
game.syncInside();
frames(100, { forward: -1 });
assert(game.office, 'Do not drop Miwl into a bike blocking the right door');
frames(31, { side: -1 });
frames(110, { forward: -1 });
assert(!game.office && game.p.z < 11, 'Sidestep and leave by the clear half of the door');

game = new City();
game.loops = game.traffic = [];
Object.assign(game.p, { x: 21.75, z: 8.5 });
frames(138, { forward: 1 });
assert(game.p.z > 14, 'Keep walking when brushing the edge of a lamppost');
assert(!game.blocked({ x: 206, z: 28.5 }, 0.48, 0, null, false), 'Clear pavement beside club speaker');
assert(game.blocked({ x: 208, z: 28.5 }, 0.48, 0, null, false), 'Speaker remains solid');

function driving(type, x, z, yaw) {
  game = new City();
  game.loops = [];
  game.traffic = [];
  game.mode = type;
  game.yaw = yaw;
  Object.assign(game.p, { x, z });
  Object.assign(game.ride, { x, z, yaw });
}
for (const type of ['car', 'bike']) {
  driving(type, 1, 0, Math.PI / 2);
  game.traffic = [{ ...bus, x: 16 }];
  frames(300, { forward: 1 });
  assert(game.p.x > 30 && Math.abs(game.p.z) < 1e-6, type + ' passes in the next lane');

  driving(type, 1, 2.7, Math.PI / 2);
  game.traffic = [{ ...bus, x: 16 }];
  frames(260, { forward: 1, boost: true });
  assert(Math.abs(game.p.x + (bus.d + game.ride.d) / 2 - 16) < 0.001, 'Stop at the actual bumper');
  frames(100, { forward: -1 });
  assert(game.p.x < 8, type + ' can reverse after contact');

  // The side recess is open up to the actual lift, on both sides of the tower.
  for (const side of [-1, 1]) {
    driving(type, side * 13, 28.5, (-side * Math.PI) / 2);
    frames(210, { forward: 1 });
    assert(Math.abs(side * game.p.x - 2.33 - game.ride.d / 2) < 0.001, type + ' reaches the lift glass');
  }

  const sideClearance = game.ride.w / 2 + 0.14;
  driving(type, -8, 58.065 + sideClearance, Math.PI / 2 + 0.075);
  game.speed = 9;
  frames(160, { forward: 1 });
  assert(game.p.x > 5 && game.p.z > 58.065 + game.ride.w / 2, 'Brush the facade without stalling');
  const startZ = game.p.z;
  frames(36, { side: -1, forward: 1 });
  assert(game.p.z > startZ + 0.25, type + ' can steer away from the wall');
}

game = new City();
Object.assign(game.p, { x: -13, z: 28.5 });
game.yaw = Math.PI / 2;
frames(220, { forward: 1 });
assert(Math.abs(game.p.x + 2.81) < 0.001, 'Walk to the glass inside the recess');
frames(68, { forward: -1 });
tap('fly');
frames(360, { up: true });
assert(game.p.y > 20 && game.p.y < towers[0].roof, 'The underside of the roof stops ascent');
frames(340, { down: true });
assert.equal(game.mode, 'walk');
assert.equal(game.p.y, 0);
Object.assign(game.p, { x: -6, z: 28.5, y: towers[0].roof + 3, vx: 0, vz: 0, vy: 0 });
game.mode = 'air';
frames(90, { down: true });
assert.equal(game.mode, 'walk');
assert.equal(game.p.y, towers[0].roof, 'The slab above the recess still supports roof landings');

// A pair that fits side by side at an angle must also fit after reloading.
const angle = Math.PI / 4;
const carSpot = { x: 12, z: -8, yaw: angle };
const bikeSpot = { x: 12 + 1.6 * Math.cos(angle), z: -8 - 1.6 * Math.sin(angle), yaw: angle };
const resume = new City({
  getItem: () => JSON.stringify({ mode: 'car', pos: carSpot, car: carSpot, bike: bikeSpot }),
});
assert.equal(resume.car.x, carSpot.x);
assert.equal(resume.bike.x, bikeSpot.x);
assert(resume.blocked({ ...carSpot, yaw: -angle }, 0, 0, resume.car, false), 'Turned nose hits the bike');
console.log('Door edges, walking clearance, passing, reversing, sliding and angled parking passed.');

// Turn and reverse repeatedly against live traffic. A rotating vehicle
// must never be trapped inside a commuter's changing footprint.
for (const type of ['car', 'bike']) {
  game = new City();
  game.board(game[type]);
  finishTransfer(game);
  let seed = 421;
  const rand = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 460; i++) {
    frames(30, { forward: rand() > 0.15 ? 1 : -1, side: rand() * 2 - 1, turn: rand() * 2 - 1 });
    assert(!game.blocked(game.p, 0, 0, game.ride, false), type + ' clearance');
  }
}
game = new City();
game.mode = 'air';
Object.assign(game.p, { x: -18.55, z: 49, y: 8.5 });
tap('fly');
frames(285);
assert.equal(game.mode, 'walk');
assert.equal(game.p.y, 0);
assert(!game.blocked(game.p, 0.48, 0, null, false), 'Land beside the planter');

// Complete the introductory trip by bike, from meeting to destination,
// using only ordinary controls. Preserve a mid-route save and its timer.
memory.delete(CITY_SAVE);
game = new City(store);
frames(416, { forward: 1 });
tap('action');
frames(490);
frames(160, { forward: 1 });
frames(1, { forward: 1, action: true });
frames(219, { forward: 1 });
tap('action');
frames(62);
assert(game.story.dialogue);
game.office.sideOffer = true;
tap('action');
frames(15);
frames(418, { forward: -1 });
tap('action');
frames(493);
frames(284, { forward: -1 });
assert.equal(game.near, game.bike);
tap('action');
frames(89);
finishTransfer(game);
frames(247, { forward: 1 });
assert.equal(game.job.next, 1);
game.save();
const restore = new City(store);
assert.equal(restore.mode, 'bike');
assert.equal(restore.job.next, 1);
assert.equal(restore.job.elapsed, game.job.elapsed);
assert.equal(restore.bike.x, game.bike.x);
frames(67, { forward: 1 });
tap('action');
frames(181);
finishTransfer(game);
frames(82, { turn: -1 });
frames(32, { side: 1 });
frames(264, { forward: 1 });
assert.equal(game.office?.site, towers[1]);
assert.equal(game.job, null);
assert.equal(game.completed, 1);
game.save();
game = new City(store);
assert.equal(game.office.site, towers[1]);
assert.ok(game.bike.x > 63);
const parked = game.bike.x;
game.car.x = 3.35;
game.car.z = 7.84;
game.save();
game = new City(store);
assert.equal(game.car.x, 3.35);
assert.equal(game.bike.x, parked);
assert.doesNotThrow(() =>
  new City({
    getItem() {
      throw Error('disabled');
    },
  }).save(),
);
assert.doesNotThrow(() => new City({ getItem: () => '{invalid data' }));
console.log(
  'Boarding, steering, parking, boost, rooftop landings, walk-off flight, lens clearance, bounds and storage checks passed.',
);
