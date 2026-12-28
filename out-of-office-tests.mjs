import assert from 'node:assert/strict';
import { City, CITY_SAVE } from './dist/roam.mjs';

function game(extra = {}, settings = {}) {
  const data = new Map([
    [
      CITY_SAVE,
      JSON.stringify({
        routine: { done: 7 },
        firstShift: { seed: 0, v: 2, code: '00271200', seen: 3 },
        mode: 'walk',
        pos: { x: 0, z: 5, y: 0, yaw: 0 },
        clock: { day: 2, now: 486, locked: 0 },
        ...extra,
      }),
    ],
  ]);
  return new City(
    { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value) },
    settings,
  );
}
function frames(m, n) {
  for (let i = 0; i < n; i++) m.step(1 / 120, {});
}
function targets(g) {
  const list = [];
  g.targets((actor, x, y, z) => list.push({ actor, x, y, z }));
  return list;
}
function locate(g, id) {
  return targets(g).find((t) => t.actor.staffId === id);
}
function snapshot(m) {
  m.save();
  return JSON.parse(m.storage.getItem(CITY_SAVE));
}

// A street hit pauses one person, never their wardrobe mates. Neither the
// weapon nor an active impact belongs in a new or existing career save.
{
  const m = game();
  assert(!m.gun);
  const before = snapshot(m);
  m.toggleGun();
  const g = m.gun;
  assert(g.armed);
  const friend = locate(g, 11);
  const { actor } = friend;
  assert(g.fire(friend));
  assert.equal(g.rounds, 5);
  assert(!g.fire(locate(g, 12)));
  assert(actor.impact);
  assert(!locate(g, 11));
  assert(locate(g, 12));
  assert.equal(g.stars, 1);
  assert.deepEqual(snapshot(m), before);
  assert(!new City(m.storage).gun);
  frames(m, 57);
  assert.equal(actor.impact.down, 1);
  assert.equal(actor.x, friend.x);
  frames(m, 230);
  assert(!actor.impact);
  assert(locate(g, 11));
  frames(m, 48);
  assert.equal(g.stars, 0);
  m.toggleGun();
  assert(!m.gun);
}

// Holding fire empties six rounds, then the same weapon reloads.
{
  const m = game();
  m.toggleGun();
  const g = m.gun;
  const miss = { x: 0, y: 1, z: 10 };
  assert(!g.fire({}));
  for (let left = 5; left >= 0; left--) {
    assert(g.fire(miss));
    assert.equal(g.rounds, left);
    assert(!g.shot.hit);
    frames(m, 32);
  }
  assert.equal(g.stars, 3);
  assert(!g.fire(miss));
  frames(m, 95);
  assert.equal(g.rounds, 6);
  assert(g.fire(miss));
  m.mode = 'air';
  g.step(1 / 120);
  assert(!g.fire(miss));
  assert.equal(g.stars, 0);
  assert.equal(g.rounds, 6);
}

// Check both the simulation validation and the trace used by aim assist.
{
  const m = game();
  m.toggleGun();
  const g = m.gun;
  const person = locate(g, 11);
  assert.equal(g.trace(person.x, person.y, person.z), 1);
  assert(g.trace(0, 1, 24) < 0.7, 'tower wall');
  m.traffic.push({ x: 1.15, z: 8.4, yaw: Math.PI / 2, w: 2.2, d: 8.4, kind: 'bus' });
  assert(g.trace(person.x, person.y, person.z) < 0.5);
  assert(g.fire(person));
  assert(!g.shot.hit);
  assert(!person.actor.impact);
  assert(g.shot.z < 8.4);
}

// Lobby, lift and open-plan floor must never share targets.
{
  const m = game({ inside: 0, room: { x: 0, z: 2 } });
  m.toggleGun();
  const g = m.gun;
  assert(!locate(g, 18));
  const receptionist = locate(g, 17);
  assert(g.fire(receptionist));
  assert(receptionist.actor.impact);
  m.office.board();
  frames(m, 1);
  assert(!receptionist.actor.impact);
  assert(!g.armed);
  assert(!g.fire(receptionist));
  frames(m, 520);
  assert(m.office.upper);
  assert(g.armed);
  assert(!locate(g, 17));
  const desk = locate(g, 20);
  assert(g.trace(desk.x, desk.y, desk.z) < 1, 'cubicle partition');
  const boss = targets(g).find((t) => t.actor.boss);
  assert(g.fire(boss));
  assert(boss.actor.impact);
  m.toggleGun();
  assert(!boss.actor.impact);
  assert.equal(g.hits.size, 0);
}

// Returning riders take over their real workstations. A hit on the
// replacement must leave the hidden base rig and saved carpool alone.
{
  const m = game(
    {
      inside: 0,
      up: true,
      room: { x: 0, z: 20.45 },
      pool: { day: 2, morning: [20], arrival: { site: 0, upstairs: true } },
    },
    { reduced: true },
  );
  m.toggleGun();
  const g = m.gun;
  const people = targets(g).filter((t) => t.actor.staffId === 20);
  assert.equal(people.length, 1);
  const rider = people[0];
  assert.equal(rider.actor, m.office.arrival.walkers[0]);
  const before = snapshot(m);
  assert(g.fire(rider));
  assert(rider.actor.impact.calm);
  assert(!m.people.roster.get(20).a.impact);
  assert.deepEqual(snapshot(m), before);
  frames(m, 210);
  assert(!rider.actor.impact);
  assert(rider.actor.desk);
}
console.log('Out of Office passed · street, cover, reloads, lift, office, riders, recovery and saves.');
