import assert from 'node:assert/strict';
import { OfficeWeek, OfficeRun, OFFICE_SAVE } from './dist/office.mjs';
import { OfficeVisit, visits, cabinBack, cabinFront, meetingAt, seatAt } from './dist/visit.mjs';
import { assignment } from './dist/assignments.mjs';

function start(day, changes = {}) {
  const old = { day, answers: Array(day).fill(1), page: 'choice', ...changes };
  const saves = new Map([[OFFICE_SAVE, JSON.stringify(old)]]);
  return new OfficeWeek({ getItem: (k) => saves.get(k), setItem: (k, v) => saves.set(k, v) });
}
function walk(v, seconds, side = 0, forward = 0, key = false) {
  for (let n = 0; n < Math.round(seconds * 120); n++) v.step(1 / 120, side, forward, key && !n);
}
function press(v) {
  walk(v, 1 / 120, 0, 0, true);
}
function ride(v, up) {
  assert(v.byLift);
  press(v);
  const target = up ? 'office' : 'lobby';
  assert.equal(v.ride.up, up);
  let last = v.height;
  let frames = 0;
  while (v.ride && frames++ < 500) {
    v.step(1 / 120, -1, 1, true);
    assert(up ? v.height >= last : v.height <= last);
    if (v.height > 0 && v.height < 1) {
      assert.equal(v.carDoor + v.exitDoor, 0);
      assert(v.p.z > cabinFront && v.p.z < cabinBack);
      const reload = new OfficeWeek(v.week.storage);
      assert.notEqual(reload.arrival, target);
    }
    last = v.height;
  }
  assert(!v.ride);
  assert.equal(v.upper, up);
  assert.equal(v.week.arrival, target);
  assert.equal(new OfficeWeek(v.week.storage).arrival, target);
}
for (const reduced of [true, false])
  for (let day = 0; day < 5; day++) {
    const w = start(day);
    const r = new OfficeVisit(w, false, reduced);
    assert.equal(r.site, visits[day]);
    if (!r.upper) {
      walk(r, 2.1, 0, 1);
      assert.equal(w.arrival, 'lobby');
      walk(r, 1.6, 0, 1);
      ride(r, true);
    }
    assert.equal(r.floor, r.site.floor);
    walk(r, 1.23, 0, 1);
    walk(r, 0.48, r.side);
    walk(r, 0.14);
    assert(r.nearFriend, day);
    press(r);
    press(r);
    assert.equal(w.contacts, 1 << day);
    assert(new OfficeWeek(w.storage).helped);
    walk(r, 0.48, -r.side);
    walk(r, 0.18);
    walk(r, 0.48, 0, 1);
    assert.equal(r.upstairsGate, day !== 3);
    if (day === 1) {
      walk(r, 0.7, 0, 1);
      assert(!r.cleared);
      walk(r, 0.38);
      walk(r, 0.14, 0, 1);
      walk(r, 0.59);
      assert(!r.cleared);
      walk(r, 0.36);
      assert(r.cleared);
    } else if (day === 2 || day === 4) {
      walk(r, 0.75, 0, 1);
      assert(!r.cleared);
      press(r);
      assert(r.cleared);
    }
    walk(r, 2.2, 0, 1, day === 0);
    assert(r.cleared);
    assert(r.atSeat);
    assert(r.p.z > meetingAt && r.p.z < seatAt);
    assert(Math.abs(r.p.x) < 0.6, 'No sideways movement at a desk or the table');
    press(r);
    assert(r.seated);
    const resumed = new OfficeWeek(w.storage);
    const visit = new OfficeVisit(resumed);
    assert(visit.seated);
    assert.equal(resumed.arrival, 'table');
    visit.stand();
    assert(!visit.seated);
    walk(visit, 3.45, 0, -1);
    ride(visit, false);
    walk(visit, 3, 0, -1);
    assert.equal(resumed.arrival, 'street');
    assert.equal(resumed.answers.length, day);
    walk(visit, 4, 0, 1);
    ride(visit, true);
    walk(visit, 4, 0, 1);
    press(visit);
    assert(visit.seated);
    assert(resumed.helped);
    assert(resumed.choose(1));
    if (day < 2) assert(assignment(resumed).headStart > 0);
    if (day === 2) {
      assert.equal(resumed.testCutoff(5), undefined);
      const run = new OfficeRun(resumed);
      assert.equal(resumed.support, 'Ari');
      run.fail(run.blocks[0]);
      assert.equal(resumed.support, null);
      assert.equal(new OfficeWeek(w.storage).support, null);
    }
    if (day === 3) assert.equal(resumed.confirmations, 1);
    if (day === 4) assert(assignment(resumed).grace > 1);
    resumed.complete({ seconds: 1, hits: 0, first: true });
    assert(resumed.journal[day][2].includes(visits[day].friend));
    assert.equal(resumed.helped, day === 4);
    if (day < 4) assert(!resumed.passage && resumed.arrival !== 'table');
  }
const entry = new OfficeVisit(start(0));
walk(entry, 0.97, 1, 0);
walk(entry, 2, 0, 1);
assert(entry.p.z < 0, 'The glass wall blocks entry beside the doors');
const corner = new OfficeVisit(start(1, { arrival: 'office' }));
walk(corner, 0.88, -1);
walk(corner, 1.5, 0, 1);
assert(corner.p.z < 19 && corner.p.x < -4, 'A desk cannot push Miwl across a cubicle');
walk(corner, 0.55, -1);
walk(corner, 2.23, 0, 1);
assert(corner.cleared && !corner.week.helped, 'Outside aisle bypasses gossip');
walk(corner, 0.61, 0, 1);
assert(corner.p.z < meetingAt, 'Glass partitions have real door openings');
const old = start(1, { arrival: 'invalid', contacts: 255 });
assert.equal(old.contacts, 0);
assert.equal(old.arrival, 'street');
const week = start(2, { contacts: 4 });
week.choose(0);
week.testCutoff(5);
const duo = new OfficeRun(week);
duo.fail(duo.blocks[0]);
assert.equal(week.support, 'Ari');
duo.fail(duo.blocks[1]);
assert.equal(week.support, null);
assert.equal(week.saves, 2);
week.reset();
assert.equal(week.contacts, 0);
console.log(
  'Five office visits, lift round trips, desk collisions, coworkers, meetings, alternate aisles, reduced motion and reloads passed.',
);
