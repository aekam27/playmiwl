import assert from 'node:assert/strict';
import { City, CITY_SAVE } from './dist/roam.mjs';
import { OFFICE_SAVE } from './dist/office.mjs';
import { APPRAISAL } from './dist/appraisal.mjs';
import { stands, requiredTrust, tactic } from './dist/pressure.mjs';
import { start, fill, sit, reload } from './tenure-fixtures.mjs';

const records = (values) => values.map((trust, i) => ({ id: 11 + i, trust, assigned: true, met: true }));
function game(values) {
  const data = new Map();
  data.set(
    OFFICE_SAVE,
    JSON.stringify({
      day: 4,
      page: 'won',
      answers: [0, 1, 1, 0, 0],
      records: [{ seconds: 20, hits: 1, first: true }],
    }),
  );
  data.set(
    CITY_SAVE,
    JSON.stringify({
      activeStory: APPRAISAL,
      clock: { day: 1, now: 480, locked: 9 },
      people: { records: records(values) },
      cases: [0, 1].map(() => ({ phase: 4, ending: 2, first: 0, played: 4, mistakes: 1 })),
    }),
  );
  return new City({ getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) });
}
function resume(m) {
  m.save();
  return new City(m.storage);
}
function takeSeat(m) {
  if (m.office?.site !== m.story.site) m.enter(m.story.site);
  const r = m.office;
  r.height = 1;
  r.upper = r.cleared = true;
  Object.assign(r.p, { x: 0, z: 34, y: 0 });
  m.step(1 / 120, { action: true });
  assert(m.story.dialogue);
}
function vote(m) {
  takeSeat(m);
  m.review.respond(0);
  m.review.respond(0);
  return m.review.result.winner;
}
const pressure = (m) => m.story.pressure;
const person = (m, id = 11) => m.people.roster.get(id);
// Friends, not every colleague, are targeted. No artificial critic.
let m = game([1, -1]);
assert(!pressure(m).pending);
assert(!pressure(m).back(11));
vote(m);
assert.deepEqual(m.review.record.critics, []);

// Older reviews already in progress cannot retroactively lose a friend.
m = game([2]);
m.save();
const legacy = JSON.parse(m.storage.getItem(CITY_SAVE));
legacy.review = { exhibit: 0 };
m.storage.setItem(CITY_SAVE, JSON.stringify(legacy));
m = new City(m.storage);
assert(!pressure(m).pending);
takeSeat(m);
m.review.respond(0);
assert.equal(m.review.result.winner, 'Miwl');
assert.deepEqual(m.review.record.friends, [11]);

// Everything else equal, a trusted friend keeps Miwl's job prospects
// alive. Leaving a wavering friend on their own can cost the deciding vote.
for (const [trust, back, win] of [
  [2, false, false],
  [2, true, true],
  [3, false, true],
  [4, false, true],
]) {
  m = game([trust]);
  const p = pressure(m);
  assert(p.pending);
  assert.equal(tactic(p.rows[0]).type, 'Bribe');
  assert(!p.back(13));
  if (back) assert(p.back(11));
  assert.equal(vote(m), win ? 'Miwl' : 'Vesper');
  assert.equal(person(m).trust, win ? trust : -2);
  assert.equal(stands(p.rows[0]), win);
  assert.equal(m.review.record[win ? 'friends' : 'critics'][0], 11);
  assert(!p.back(11));
  assert.match(p.testimony(11, win), win ? /turned it down/ : /took the bonus/);
  const saved = p.snapshot();
  const result = m.review.result;
  m.after.trust(person(m), win ? -4 : 4);
  m = resume(m);
  assert.deepEqual(pressure(m).snapshot(), saved);
  assert.deepEqual(m.review.result, result);
}

// Two live approaches, one intervention. Check the lobby interaction,
// the deadline, a reload before sitting, and another mid-meeting.
m = game([2, 2]);
m.enter(m.review.site);
Object.assign(m.office.p, { x: 3.4, z: 3.5 });
assert.equal(m.action, 'Step in');
assert.equal(m.plots.sofa[1].boss, 'vesper');
assert.equal(m.plots.sofa[0].staffId, 12);
m.step(1 / 120, { action: true });
assert(m.events.some(([id]) => id === 'inspectPressure'));
pressure(m).read();
assert.equal(tactic(pressure(m).rows[1]).boss, 'byte');
assert(pressure(m).back(11));
assert(!pressure(m).back(12));
m = resume(m);
assert(!pressure(m).back(12));
assert.equal(pressure(m).backed.id, 11);
takeSeat(m);
assert.deepEqual(m.review.peers, { friends: [11], critics: [12] });
assert.equal(person(m, 12).trust, -2);
m.review.respond(0);
m = resume(m);
assert.equal(m.review.witness.id, 11);
assert.equal(m.review.voices[1].p.id, 12);
m.leaveSeat(false);
m.after.trust(person(m, 12), 1);
takeSeat(m);
assert.equal(person(m, 12).trust, -1);
assert.equal(pressure(m).rows[0].trust, 2);
m.review.respond(0);
assert.deepEqual(m.review.record.critics, [12]);

// Relationships can still be strengthened anywhere up to sitting down.
m = game([2]);
pressure(m).read();
m.after.trust(person(m), 1);
assert.equal(vote(m), 'Miwl');
m = game([3]);
m.after.trust(person(m), -1);
assert.equal(vote(m), 'Vesper');
m = game([2]);
person(m).demoted = true;
m.people.rank();
assert(!pressure(m).pending);
assert(!pressure(m).back(11));
m = game([2]);
person(m).fired = true;
m.people.rank();
assert(!pressure(m).pending);
assert(!pressure(m).back(11));

// Complete an actual week plan rather than writing an outcome into the save.
function toBoard(m) {
  const t = m.tenure;
  sit(m);
  t.respond(0);
  sit(m);
  fill(t, [2, 2, 0]);
  sit(m);
  t.respond(1);
  assert.equal(t.chapter, 3);
}
for (const [trust, back] of [
  [2, false],
  [2, true],
  [3, false],
]) {
  m = start(true, { people: { records: records([trust]) } });
  assert(!pressure(m).pending);
  toBoard(m);
  assert.equal(tactic(pressure(m).rows[0]).boss, 'byte');
  if (back) assert(pressure(m).back(11));
  m = reload(m);
  sit(m);
  m.tenure.respond(1);
  const loyal = trust === 3 || back;
  assert.equal(m.tenure.final.ally, loyal ? 11 : null);
  assert.equal(m.tenure.final.critic, loyal ? null : 11);
  assert.equal(m.tenure.final.to, loyal ? 3 : 2);
  assert.equal(m.tenure.final.score.trust, loyal ? 4 : 2);
  const old = m.tenure.final.pressure;
  assert(m.tenure.next());
  m = reload(m);
  assert.deepEqual(m.tenure.records[0].pressure, old);
  assert(!pressure(m).pending);
  if (!loyal) {
    m.after.trust(person(m), 4);
    toBoard(m);
    assert.equal(tactic(pressure(m).rows[0]).boss, 'bramble');
    assert(pressure(m).rows[0].again);
    sit(m);
    m.tenure.respond(1);
    assert.equal(m.tenure.final.critic, 11);
    assert.equal(person(m).trust, -2);
    assert(m.tenure.next());
    m.after.trust(person(m), 5);
    toBoard(m);
    const offer = pressure(m).rows[0];
    assert.equal(requiredTrust(offer), 4);
    assert(!stands(pressure(m).preview(offer)));
    assert(pressure(m).back(11));
    sit(m);
    m.tenure.respond(1);
    assert.equal(reload(m).tenure.final.ally, 11);
  }
}
console.log(
  'Lobby offers, live loyalty checks, protection, repeated betrayals and signed appraisal history passed.',
);
