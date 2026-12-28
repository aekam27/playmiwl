import { finishTransfer } from './ride-test-helpers.mjs';
import assert from 'node:assert/strict';
import { City, CITY_SAVE, towers } from './dist/roam.mjs';
import { venues } from './dist/after-hours.mjs';

function game(seed) {
  const storage = new Map();
  if (seed) storage.set(CITY_SAVE, JSON.stringify(seed));
  return new City({ getItem: (k) => storage.get(k), setItem: (k, v) => storage.set(k, v) });
}
let m = game();
function reload() {
  m.save();
  m = new City(m.storage, m.settings);
}
function tick(seconds, forward = 0) {
  for (let k = 0; k < seconds * 120; k++) m.step(1 / 120, { forward });
}
function atStop() {
  const bay = m.pool.bay;
  Object.assign(m.car, { x: bay.x, z: bay.z, yaw: 0 });
  Object.assign(m.p, { x: bay.x, z: bay.z, y: 0, vx: 0, vz: 0 });
  m.mode = 'car';
  m.speed = m.yaw = 0;
  assert(m.pool.canStop);
  m.step(1 / 120, { action: true });
  assert.equal(m.rideTalk.current, null);
  tick(4);
  finishTransfer(m);
}
function say(match) {
  const talk = m.rideTalk,
    question = talk.current;
  const index = question.options.findIndex((x) => match.test(x));
  assert.notEqual(index, -1, question.line);
  assert(talk.answer(index));
  assert(!talk.answer(index));
  assert(talk.current.record);
  assert.equal(talk.words(talk.current.record), question.options[index]);
  return talk.current.record;
}
const score = (id) => m.people.roster.get(id).trust;
const crew = [11, 0];

// The two initial riders have opposite values. The regular carpool
// still pays its on-time trust bonus independently of the dialogue.
m.routine.firstMorning();
assert(m.pool.start(crew));
assert.equal(m.rideTalk.current, null);
assert(!m.rideTalk.answer(0));
m.clock.report = false;
atStop();
assert.equal(m.rideTalk.current.p.id, 11);
assert(!m.rideTalk.answer(-1));
assert(!m.rideTalk.answer(3));
assert(!m.rideTalk.answer('0'));
tick(0.4, 1);
m.rideTalk.focus = true;
const time = m.clock.now,
  parked = { ...m.car };
tick(2, 1);
assert.equal(m.clock.now, time);
assert.deepEqual(m.car, parked);
const protectedSource = say(/edit history/);
assert.equal(protectedSource.change, 1);
m.rideTalk.focus = false;
reload();
assert.equal(m.rideTalk.current, null);
assert.equal(score(11), 1);
atStop();
assert.equal(m.rideTalk.current.p.id, 0);
const leak = say(/Friday off/);
assert.equal(leak.change, -3);
assert.equal(m.rideTalk.pending.length, 2);
assert.equal(m.people.gossip.id, 0);
atStop();
assert.equal(m.rideTalk.current, null);
assert.equal(m.people.friend.id, 11);
assert.equal(score(0), -2);
assert.equal(m.clock.host(0).trust, 0);
m.enter(towers[1]);
assert.equal(m.rideTalk.pending.length, 2);
m.enter(towers[0]);
assert.equal(m.rideTalk.pending.length, 0);
assert.equal(m.clock.host(0).trust, 1);
assert.equal(m.clock.host(1).trust, -1);
assert.match(m.rideTalk.testimony(0, 'gossip'), /Friday off/);
assert.match(m.rideTalk.testimony(11, 'friend'), /version seven/);
assert.match(m.rideTalk.atMeeting(m.clock.host(1)), /Friday off/);
assert.equal(m.rideTalk.testimony(0, 'friend'), undefined);
const cast = m.people.lines(0);
assert.deepEqual(
  cast.map((row) => row.p.id),
  crew,
);
assert.equal(m.review.peers.friends[0], 11);
assert.equal(m.review.peers.critics[0], 0);
const log = m.rideTalk.snapshot(),
  relationships = m.people.snapshot();
reload();
m.rideTalk.arrive();
assert.deepEqual(m.rideTalk.snapshot(), log);
assert.deepEqual(m.people.snapshot(), relationships);
m.shuttle.restart();
assert.equal(m.rideTalk.history.length, 0);
assert.equal(m.people.known.size, 0);

// Switching passengers only offers people in the car. Staying quiet
// and leaving a question unanswered are both free of penalties.
m = game();
m.routine.putCars();
assert(m.pool.start(crew));
atStop();
assert(!m.rideTalk.next());
atStop();
assert(m.rideTalk.next());
assert.equal(m.rideTalk.current.p.id, 0);
assert.equal(say(/quiet/).sign, 0);
assert.equal(score(0), 0);
assert(m.rideTalk.next());
assert.equal(m.rideTalk.current.p.id, 11);
m.pool.cancel();
assert.equal(m.rideTalk.current, null);
assert(!m.rideTalk.answer(2));
assert(m.pool.start(crew));
atStop();
atStop();
assert.deepEqual(m.rideTalk.riders, [11]);
assert.equal(m.rideTalk.pending.length, 0);
m.startJob(towers[1]);
assert.equal(m.rideTalk.current, null);

// The club and dinner lead to different stories. A passenger can ask
// for an apology on the drive home. Their account survives the alarm.
m = game({ clock: { now: 1080, attended: 3 } });
assert(m.pool.start(crew, venues[0]));
m.board(m.car);
tick(4);
finishTransfer(m);
assert.equal(m.rideTalk.current.topic, 'party');
assert.equal(say(/clip/).sign, -1);
assert(m.rideTalk.next());
assert.equal(m.rideTalk.current.p.id, 0);
say(/finish/);
atStop();
assert(!m.rideTalk.current);
tick(0.7, 1);
assert(m.pool.atVenue);
assert(m.pool.returnRide());
tick(0.7, 1);
m.step(1 / 120, { action: true });
tick(4);
finishTransfer(m);
assert.equal(m.pool.stage, 'drop');
assert.equal(m.rideTalk.current.topic, 'repair');
const apology = say(/put it right/);
assert.equal(apology.sign, 1);
assert.equal(m.rideTalk.pending.length, 0);
atStop();
assert.equal(m.rideTalk.current.p.id, 0);
atStop();
assert(!m.rideTalk.current);
m.dismount();
finishTransfer(m);
assert(m.clock.sleep());
reload();
assert.equal(m.rideTalk.pending.length, 2);
m.clock.report = false;
m.enter(m.clock.site);
assert.equal(m.rideTalk.pending.length, 0);
assert.match(m.rideTalk.atMeeting(m.clock.host(0)), /clip/);
assert.match(m.rideTalk.atMeeting(m.clock.host(1)), /giving him another chance/);
assert.equal(m.rideTalk.testimony(11, 'gossip'), undefined);

// A friend can keep a risky confession private. A stranger repeats it.
function ride(id, trust, stage, day = 1) {
  const car = { x: 15, z: -9, yaw: 0 };
  m = game({
    clock: { day, now: 1200 },
    pos: { ...car, y: 0 },
    mode: 'car',
    car,
    people: { records: [{ id, trust, met: true, assigned: true }] },
    pool: { day, trip: { stage, index: 0, ids: [id], venue: 14, site: 0 } },
  });
}
ride(0, 2, 'drop');
assert.equal(m.rideTalk.current.topic, 'confidence');
assert.equal(say(/replaced/).sign, 1);
ride(0, 0, 'drop');
assert.equal(say(/replaced/).sign, -1);
ride(11, 0, 'out');
assert.equal(m.rideTalk.current.topic, 'dinner');
for (const [id, sign] of [
  [0, -1],
  [11, 1],
]) {
  ride(id, 0, 'drop', id === 0 ? 4 : 2);
  assert.equal(m.rideTalk.current.topic, 'credit');
  assert.equal(say(/in private/).sign, sign);
}
m = game({
  rideTalk: { history: [null, {}, { topic: '__proto__', id: 0 }, { topic: 'rollback', id: 11, answer: 3 }] },
});
assert.deepEqual(m.rideTalk.history, []);
console.log(
  'Car conversations, loyalty, gossip, meeting testimony, overnight memory, boundaries and save recovery passed.',
);
