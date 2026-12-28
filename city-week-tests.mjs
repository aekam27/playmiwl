import { finishTransfer } from './ride-test-helpers.mjs';
import assert from 'node:assert/strict';
import { City, CITY_SAVE, towers, dist } from './dist/roam.mjs';
import { OfficeWeek, OFFICE_SAVE } from './dist/office.mjs';
import { TENURE } from './dist/tenure.mjs';
import { CAREER } from './dist/career.mjs';
import { APPRAISAL } from './dist/appraisal.mjs';
const memory = new Map();
const store = { getItem: (k) => memory.get(k), setItem: (k, v) => memory.set(k, v) };
let m = new City(store);
const step = (ticks, keys = '') => {
  for (let t = 0; t < ticks * 2; t++)
    m.step(1 / 120, {
      forward: +keys.includes('w') - keys.includes('s'),
      side: +keys.includes('d') - keys.includes('a'),
      turn: +keys.includes('l') - keys.includes('j'),
      boost: keys.includes(' '),
      action: !t && keys.includes('e'),
      fly: !t && keys.includes('f'),
      up: keys.includes('u'),
      down: keys.includes('q'),
    });
};
const diag = () =>
  JSON.stringify([
    m.story.week.name,
    m.story.week.page,
    m.story.week.checkpoint,
    m.mode,
    m.office?.site.id,
    m.office?.p ?? m.p,
    m.yaw,
    m.action,
    m.story.week.confirmations,
  ]);
const until = (test, keys, ticks = 600) => {
  for (let n = 0; n < ticks; n++) {
    if (test()) return;
    step(1, keys);
  }
  assert.fail(keys + ' ' + diag());
};
function reload() {
  const p = { ...m.p },
    w = m.story.week;
  m.save();
  m = new City(store);
  assert.equal(m.story.week.page, w.page);
  assert.deepEqual(m.story.week.answers, w.answers);
  assert(dist(m.p, p) < 0.1, diag());
}
function meeting(id, helper = false, chat = null) {
  const b = towers[id];
  if (!m.office) {
    assert(dist(m.p, b) < 14, diag());
    const dx = b.x - m.p.x;
    step(Math.round((Math.abs(dx) * 60) / 6.85), dx < 0 ? 'a' : 'd');
    step(18);
    until(() => m.office, 'w');
  }
  assert.equal(m.office.site, b);
  until(() => m.office.byLift, 'w');
  step(244, 'e');
  assert(m.office.upper, diag());
  until(() => m.office.p.z >= 24.64, 'w');
  step(18);
  if (helper) {
    until(() => m.office.nearFriend, b.side === 1 ? 'd' : 'a');
    step(18, 'e');
    assert(m.story.week.helped);
    if (chat !== null) {
      const social = m.people;
      assert(social.begin(social.roster.get(m.office.friend.staffId)));
      for (let i = 0; i < 2; i++) assert(social.answer(chat ^ social.exchange.flip));
      social.end();
    }
    until(() => Math.abs(m.office.p.x) < 0.32, b.side === 1 ? 'a' : 'd');
    step(15);
  }
  until(() => m.office.p.z > 26.37, 'w');
  if (b.day === 1) step(62);
  else step(1, 'we');
  until(() => m.office.atSeat, 'w');
  step(25, 'e');
  assert(m.story.dialogue, diag());
}
function leave() {
  step(213, 's');
  assert(m.office.byLift, diag());
  step(244, 'e');
  step(143, 's');
  step(18);
  assert(!m.office, diag());
}
function boardRace() {
  const dir = m.story.vehicle === m.car ? 'a' : 'd';
  step(17, dir);
  step(10);
  step(30, 'e');
  finishTransfer(m);
  assert(m.story.ready, diag());
}
function race(save = false) {
  step(40, 'w ');
  assert(m.story.race, diag());
  if (save) reload();
  for (let n = 0; n < 1800 && m.story.race; n++)
    step(1, 'w ' + (m.story.race.markers[m.story.race.next]?.side === 1 ? 'd' : 'a'));
  step(38);
  finishTransfer(m);
  assert.equal(m.mode, 'walk', diag());
  if (m.story.id) assert.equal(m.story.phase, 3);
  else assert.equal(m.story.week.records.at(-1).hits, 3);
}
function flightTo(x, z) {
  if (m.mode !== 'air') step(82, 'f');
  const point = { x, z };
  for (let i = 0; i < 500 && dist(point, m.p) > 3.25; i++) {
    // Same heading changes as dragging on the canvas.
    m.yaw = Math.atan2(x - m.p.x, z - m.p.z);
    step(1, 'w');
  }
  step(65);
  assert(dist(point, m.p) < 1.1, diag());
}
function land() {
  step(182, 'f');
  assert.equal(m.mode, 'walk', diag());
  m.yaw = 0;
}
function week(appeal, socialize = false, continuing = false) {
  if (!continuing) {
    memory.clear();
    m = new City(store);
  }
  if (socialize) {
    // Talk to the two commuters outside North Gate before going inside.
    step(50, 'w');
    step(14);
    const pair = m.life.blocks[0].pair;
    for (const [i, a] of pair.entries()) {
      const person = m.people.roster.get(a.staffId);
      assert(m.people.begin(person));
      assert(m.people.answer(m.people.exchange.flip ^ i));
      assert(m.people.answer(m.people.exchange.flip ^ i));
      m.people.end();
    }
  }
  meeting(0, true);
  reload();
  assert(m.story.dialogue);
  m.story.respond(+appeal);
  if (socialize) assert.deepEqual(m.people.meetings[0], [11, 12]);
  leave();
  boardRace();
  race(true);
  assert.equal(m.story.week.day, 1);
  meeting(1);
  m.story.respond(1);
  leave();
  boardRace();
  race();
  meeting(2, true);
  m.story.respond(+appeal);
  assert.equal(m.story.week.page, 'test');
  m.story.test(0);
  assert(m.story.feedback);
  m.story.test(5);
  assert(m.story.floor);
  until(() => m.office.p.z < 25.75, 's');
  step(15);
  step(1, 'e');
  assert.equal(m.story.week.checkpoint, 2, diag());
  reload();
  step(75);
  assert.equal(m.story.week.checkpoint, 3, diag());
  if (!appeal) {
    step(57, 'w');
    step(1, 'e');
    assert(m.story.gate, diag());
  }
  until(() => m.office.atSeat, 'w');
  step(8, 'e');
  assert.equal(m.story.week.day, 3, diag());
  leave();
  flightTo(0, 86);
  land();
  meeting(3, true);
  m.story.respond(+appeal);
  leave();
  step(72, 'f');
  step(1, 'e');
  until(() => m.story.week.confirmations >= 5, 'w', 1600);
  step(30);
  reload();
  step(1, 'e');
  until(() => m.story.week.confirmations === 12, 'w', 2400);
  step(61);
  flightTo(m.p.x, 156);
  flightTo(0, 164);
  land();
  meeting(4, true);
  m.story.respond(0);
  assert(m.story.inHearing);
  const waves = m.story.stage.waves;
  step(socialize ? 448 : 350);
  assert(m.story.week.retries > 0);
  step(1, 'f');
  assert.equal(m.story.claim, 1);
  reload();
  assert.equal(m.story.claim, 1);
  for (let i = 1; i < waves; i++) {
    const target = m.story.pad;
    for (let n = 0; n < 220 && !m.story.onPad; n++) {
      const dx = target.x - m.office.p.x,
        dz = target.z - m.office.p.z;
      step(
        1,
        (Math.abs(dx) < 0.36 ? '' : dx > 0 ? 'd' : 'a') + (Math.abs(dz) < 0.36 ? '' : dz > 0 ? 'w' : 's'),
      );
    }
    assert(m.story.onPad, diag());
    step(42);
  }
  assert.equal(m.story.week.page, 'board', diag());
  until(() => m.office.atSeat, 'w');
  step(10, 'e');
  m.story.respond(1);
  if (appeal) {
    assert(m.story.collect, diag());
    leave();
    flightTo(-33, 156);
    flightTo(-33, 0);
    flightTo(0, 8);
    land();
    meeting(0);
    assert.equal(m.story.dialogue.actor, 'driver');
    m.story.respond(0);
    leave();
    boardRace();
    race();
    meeting(4);
    m.story.respond(0);
  }
  assert.equal(m.story.week.page, 'won', diag());
  assert.equal(m.story.week.journal.length, appeal ? 6 : 5);
  reload();
  assert.equal(m.story.dialogue.actor, 'pip');
  if (continuing) return;
  m.leaveSeat(false);
  leave();
  const parked = { ...m.bike };
  m.story.restart();
  reload();
  assert.equal(m.story.week.page, 'choice');
  assert.equal(m.story.week.day, 0);
  assert.equal(dist(parked, m.bike), 0);
}
week(false);
week(true);
week(false, true);
console.log(
  'Three continuous city weeks, meeting decisions, both races, demo, signatures, hearing, appeal, saves and free exploration passed.',
);

// Follow both tech threads in the same city, including the original
// garage, lift, flight and Archive routes. Save in the middle of each.
memory.clear();
m = new City(store);
assert(m.switchStory(1));
meeting(0);
m.story.respond(0);
leave();
flightTo(32, 8);
flightTo(66, 8);
land();
meeting(1, true);
m.story.test(2);
assert.equal(m.story.mistakes, 1);
reload();
m.story.test(1);
leave();
boardRace();
race(true);
meeting(2, true);
m.story.respond(0);
assert.equal(m.story.phase, 4);
assert.equal(m.story.ending, 0);
reload();
assert(m.story.dialogue);
assert(m.switchStory(2));
step(10, 'e');
assert.equal(m.story.dialogue.actor, 'vesper');
m.story.respond(0);
leave();
flightTo(33, 86);
flightTo(0, 86);
land();
meeting(3);
m.story.test(0);
m.story.test(1);
reload();
assert.equal(m.story.network, 2);
m.story.test(1);
m.story.test(0);
m.story.test(0);
leave();
step(72, 'f');
step(1, 'e');
until(() => m.story.sent >= 2, 'w', 1200);
step(30);
reload();
step(1, 'e');
until(() => m.story.phase === 3, 'w', 1800);
step(61);
flightTo(m.p.x, 156);
flightTo(0, 164);
land();
meeting(4);
m.story.respond(0);
assert.equal(m.story.ending, 0);
assert(m.switchStory(0));
reload();
assert.equal(m.story.week.day, 0);
assert.equal(m.story.week.page, 'choice');
assert.equal(m.stories[1].phase, 4);
assert.equal(m.stories[2].phase, 4);
console.log(
  'Friday Deploy and The Stolen Demo completed in one city with bike, relays, three reloads and an intact shuttle week.',
);

// Finish the remaining project on the same save, then travel from the
// Exchange to Harbour Hall without skipping the street, lift or badge.
assert.equal(m.review.next.id, 0);
assert(!m.switchStory(APPRAISAL));
leave();
flightTo(-33, 156);
flightTo(-33, 0);
flightTo(0, 8);
land();
week(false, false, true);
assert.equal(m.review.next.id, APPRAISAL);
assert(m.switchStory(m.review.next.id));
assert.equal(m.destination, towers[9]);
leave();
flightTo(-66, 164);
land();
meeting(9, true);
assert(m.review.minutes);
assert.equal(m.story.dialogue.actor, 'bramble');
m.story.respond(1);
reload();
assert.equal(m.story.dialogue.actor, 'vesper');
m.story.respond(1);
assert(m.review.result.promoted);
reload();
assert(m.review.result.promoted);
m.leaveSeat(false);
leave();
assert.equal(m.review.count, 3);
assert.equal(m.destination, null);
console.log(
  'All three projects, Harbour Hall appraisal, saved promotion and free exploration completed on one city save.',
);

// Follow both branches off the same real projects. Use the same lift,
// gates, desk interactions and streets as every other office visitor.
assert(m.switchStory(CAREER));
assert(m.career.lead);
flightTo(-33, 156);
flightTo(-33, 78);
flightTo(-66, 86);
land();
meeting(5, true, 0);
assert.equal(m.people.friend.name, 'Bea');
m.career.pick(0);
m.career.pick(1);
reload();
assert.deepEqual(m.career.plan, [0, 1, null]);
m.career.pick(2);
m.career.submit();
leave();
flightTo(33, 78);
flightTo(33, 156);
flightTo(66, 164);
land();
meeting(8, true, 1);
m.career.respond(0);
leave();
flightTo(99, 156);
flightTo(132, 164);
land();
meeting(7, true, 1);
m.career.respond(0);
reload();
assert.equal(m.career.ending.id, 0);
assert.equal(m.career.staffing.checked, 12);
assert.equal(m.career.journal.length, 3);
assert(m.switchStory(APPRAISAL));
m.review.restart();
assert(!m.switchStory(CAREER));
leave();
flightTo(99, 156);
flightTo(-33, 156);
flightTo(-66, 164);
land();
meeting(9, true, 1);
assert.equal(m.people.gossip.name, 'Al');
m.review.respond(0);
m.review.respond(0);
assert.equal(m.review.result.winner, 'Vesper');
assert(m.switchStory(CAREER));
assert(!m.career.lead);
leave();
flightTo(-33, 156);
flightTo(99, 156);
flightTo(99, 78);
flightTo(132, 86);
land();
meeting(6, true);
m.career.respond(1);
leave();
flightTo(99, 78);
flightTo(66, 86);
land();
meeting(2, true);
m.career.pick(3);
reload();
assert.deepEqual(m.career.pins, [3]);
m.career.pick(0);
m.career.submit();
leave();
flightTo(33, 78);
flightTo(33, 156);
flightTo(-33, 156);
flightTo(-66, 164);
land();
meeting(9);
m.career.respond(0);
reload();
assert.equal(m.career.ending.id, 0);
assert.equal(m.review.result.winner, 'Vesper');
m.leaveSeat(false);
leave();
assert.equal(m.destination, null);
console.log(
  'Both three-day careers completed on foot and by air with colleagues, saved drafts, leadership and grievance outcomes.',
);

// Keep playing the same save. Recover the job Vesper took at the first review.
assert(m.switchStory(TENURE));
assert.equal(m.tenure.role, 'Team Lead');
flightTo(-33, 156);
flightTo(-33, 0);
flightTo(0, 8);
land();
meeting(0);
m.tenure.respond(0);
leave();
flightTo(-33, 0);
flightTo(-33, 78);
flightTo(-66, 86);
land();
meeting(5, true);
m.tenure.adjust(0, 1);
reload();
assert.deepEqual(m.tenure.days, [1, 0, 0]);
for (const i of [0, 1, 1, 2]) m.tenure.adjust(i, 1);
m.tenure.submit();
leave();
flightTo(-33, 78);
flightTo(33, 78);
flightTo(33, 156);
flightTo(66, 164);
land();
meeting(8);
m.tenure.respond(2);
leave();
flightTo(33, 156);
flightTo(0, 164);
land();
meeting(4);
m.tenure.respond(1);
reload();
assert.equal(m.tenure.role, 'Head of Delivery');
assert.equal(m.review.result.winner, 'Vesper');
assert(m.tenure.next());
leave();
reload();
assert.equal(m.tenure.weekNo, 4);
assert.equal(m.destination, towers[1]);
console.log(
  'Three working weeks, four towers, a promotion over Vesper and the next cycle passed in the same city.',
);

// Old standalone saves have no city entry. Import all stages, including a
// meeting at the table, a partially cleared demo and overtime.
for (const [day, page, arrival] of [
  [0, 'choice', 'table'],
  [0, 'mission', 'table'],
  [1, 'mission', 'street'],
  [2, 'test', 'table'],
  [2, 'floor', 'office'],
  [3, 'mission', 'office'],
  [4, 'mission', 'table'],
  [4, 'board', 'table'],
  [5, 'mission', 'street'],
  [5, 'won', 'table'],
]) {
  memory.clear();
  const w = new OfficeWeek(store);
  Object.assign(w, {
    day,
    page,
    arrival,
    answers: Array(Math.min(5, day + Number(page !== 'choice'))).fill(1),
    confirmations: day === 3 ? 8 : 0,
    checkpoint: page === 'floor' ? 2 : 0,
    losses: 4,
  });
  w.save();
  m = new City(store);
  assert.equal(m.story.week.page, page);
  assert.equal(m.story.week.day, day);
  assert.equal(m.story.week.losses, 4);
  assert.equal(m.story.week.confirmations, w.confirmations);
  assert.equal(m.story.week.checkpoint, w.checkpoint);
  if (m.story.start) assert(dist(m.story.vehicle, m.story.start) < 0.1);
  if (page === 'choice' || page === 'test' || page === 'board') assert(m.story.dialogue);
  if (day === 5 && page === 'mission') assert.equal(m.story.destination, towers[0]);
  if (page === 'won') assert.equal(m.story.destination, null);
  reload();
}

// Existing district progress takes precedence over a standalone meeting
// checkpoint. Finishing or cancelling a delivery leaves the week available.
memory.clear();
m = new City(store);
m.startJob(towers[8]);
m.job.next = 1;
m.save();
let w = new OfficeWeek(store);
w.day = 2;
w.answers = [0, 1];
w.arrival = 'table';
w.save();
m = new City(store);
assert.equal(m.job.from, towers[8]);
assert.equal(m.job.next, 1);
assert.equal(m.story.week.day, 2);
assert.equal(m.office, null);
assert.equal(m.destination, m.job.route[1]);
m.job = null;
assert.equal(m.destination, towers[2]);

// A lost race offers a new lap from this curb. No return to the menu,
// across-town reset or duplicate choice is required.
memory.clear();
w = new OfficeWeek(store);
w.choose(1);
m = new City(store);
boardRace();
step(40, 'w');
until(() => !m.story.race, 'w', 2400);
assert.equal(m.story.week.retries, 1);
assert(m.story.retry);
assert(m.story.ready);
assert(dist(m.p, towers[1]) < 12);
step(1);
reload();
race();
assert.deepEqual(m.story.week.answers, [1]);
assert.equal(m.story.week.day, 1);

// Getting out during a dispatch frees up movement. Walk or fly back to
// the marked garage, call the car and pick up the route again.
memory.clear();
w = new OfficeWeek(store);
w.choose(0);
m = new City(store);
boardRace();
step(77, 'w');
step(145, 'f');
assert(!m.story.race);
assert.equal(m.mode, 'air');
flightTo(0, 8);
land();
step(10, 'a');
step(12);
assert(m.story.recall, diag());
step(40, 'e');
finishTransfer(m);
assert(m.story.ready, diag());
race();
assert.equal(m.story.week.day, 1);
m.save();
assert(memory.has(CITY_SAVE) && memory.has(OFFICE_SAVE));
console.log('Legacy save import, delivery priority, in-place rematches and interrupted routes passed.');
