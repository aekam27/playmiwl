import assert from 'node:assert/strict';
import { City, CITY_SAVE } from './dist/roam.mjs';
import { OFFICE_SAVE } from './dist/office.mjs';
import { CAREER } from './dist/career.mjs';
import { APPRAISAL } from './dist/appraisal.mjs';

// Start with pre-chapter saves. The signed vote and current friendships
// are separate, so talking to people afterwards cannot change the job.
function city(lead, trust = [], extra = {}) {
  const memory = new Map();
  const storage = { getItem: (k) => memory.get(k), setItem: (k, v) => memory.set(k, v) };
  storage.setItem(
    OFFICE_SAVE,
    JSON.stringify({
      day: 4,
      page: 'won',
      answers: [0, 1, 0, 0, 0],
      records: [{ seconds: 24, hits: 1 }],
    }),
  );
  storage.setItem(
    CITY_SAVE,
    JSON.stringify({
      activeStory: APPRAISAL,
      cases: [0, 1].map(() => ({ phase: 4, ending: 0, first: 0 })),
      people: { records: trust.map((trust, i) => ({ id: 11 + i, trust, beat: 38, first: 0, last: 0 })) },
      review: { exhibit: 0, reply: lead ? 1 : 0, friends: [], critics: lead ? [] : [11] },
      ...extra,
    }),
  );
  return new City(storage);
}
function start(lead, trust, extra) {
  const m = city(lead, trust, extra);
  assert.equal(m.review.result.promoted, lead);
  assert(m.switchStory(CAREER));
  assert.equal(m.story, m.career);
  assert.equal(m.story.lead, lead);
  return m;
}
function sit(m) {
  m.enter(m.destination);
  const r = m.office;
  r.upper = r.cleared = r.week.passage = true;
  r.height = 1;
  Object.assign(r.p, { x: 0, z: 34 });
  m.step(1 / 120, { action: true });
  assert(m.career.dialogue);
}
function reload(m) {
  m.save();
  return new City(m.storage);
}
const pending = city(true, [], {
  activeStory: CAREER,
  review: { exhibit: 0 },
  career: { lead: true, filed: true },
});
assert(!pending.review.done && !pending.switchStory(CAREER));
assert.notEqual(pending.activeStory, CAREER);
assert.equal(pending.career.snapshot(), undefined);
const bad = { lead: true, plan: [0, -1, 3], help: 7, decision: 1, filed: true, final: { answer: 1 } };
const invalid = start(true, [], { career: bad }).career;
assert.deepEqual(invalid.plan, [0, null, null]);
assert.equal(invalid.help, 1);
assert(!invalid.filed && !invalid.done && invalid.decision === null);
assert.equal(start(false, [], { career: bad }).career.chapter, 0);
const duplicate = start(false, [], {
  career: { lead: false, decision: 0, pins: [2, 2, 5], filed: true },
}).career;
assert.deepEqual(duplicate.pins, [2]);
assert(!duplicate.filed);

// A draft is editable and saved. It has no effect on trust until sent.
let m = start(true);
const verdict = m.review.result;
m.career.pick(1);
assert.deepEqual(m.career.plan, [null, null, null]);
sit(m);
m.career.pick(0);
m.career.pick(0);
m.career.submit();
assert.equal(m.career.chapter, 0);
assert.equal(m.career.staffing.double, 1);
assert.equal(m.people.known.size, 0);
m = reload(m);
assert.deepEqual(m.career.plan, [0, 0, null]);
m.career.undo();
for (const n of [0, 1, 2]) m.career.pick(n);
assert.deepEqual(m.career.staffing, { matches: 3, double: 0, checked: 10, morale: 3 });
m.career.submit();
m = reload(m);
assert.equal(m.career.chapter, 1);
assert.equal(m.destination.friend, 'Dev');
assert.deepEqual(
  m.people.team.map((p) => [p.name, p.trust, p.memory]),
  [
    ['Bea', 0, null],
    ['Dev', 0, null],
  ],
);
const [bea] = m.people.team;
assert(m.people.begin(bea, true));
for (let i = 0; i < 2; i++) assert(m.people.answer(m.people.exchange.flip));
m.people.end();
assert.equal(m.people.friend, bea);
assert.equal(m.career.help, 0);
sit(m);
m.career.respond(0);
assert.deepEqual(
  m.people.team.map((p) => p.trust),
  [3, 1],
);
sit(m);
m.career.respond(0);
assert.equal(m.career.ending.id, 0);
assert.equal(m.career.staffing.checked, 12);
assert.deepEqual(
  m.people.team.map((p) => p.trust),
  [4, 2],
);
const happy = m.career.ending;
m.career.respond(1);
m = reload(m);
assert.deepEqual(m.career.ending, happy);
assert.deepEqual(m.review.result, verdict);
assert.equal(m.destination, null);
assert.equal(m.career.journal.length, 3);
assert.equal(m.career.week.page, 'won');
m.leaveSeat(false);
m.career.restart();
assert.equal(m.career.chapter, 0);
assert.deepEqual(m.review.result, verdict);
assert.deepEqual(
  m.people.team.map((p) => p.trust),
  [4, 2],
);

function leadRun(plan, late, sign, help = false) {
  const m = start(true);
  sit(m);
  if (help) m.career.coworker(m.office);
  for (const p of plan) m.career.pick(p);
  m.career.submit();
  sit(m);
  m.career.respond(late);
  sit(m);
  m.career.respond(sign);
  return reload(m);
}
const spread = [0, 1, 2];
assert.equal(leadRun(spread, 0, 0).career.ending.id, 1);
assert.equal(leadRun(spread, 0, 1).career.ending.title, 'Weekend rework');
assert.equal(leadRun(spread, 0, 1, true).career.ending.title, 'A bonus for one');
const overloaded = leadRun([0, 0, 0], 1, 1);
assert.equal(overloaded.career.ending.title, 'An empty desk');
assert.match(overloaded.career.ending.line, /Bea/);
assert.deepEqual(
  overloaded.people.team.map((p) => p.trust),
  [-3, -2],
);
assert.equal(overloaded.career.final.critic, overloaded.people.team[0].id);

// Originals are in different positions depending on how Miwl got the order.
function hearing(decision, pins, trust = [], legal = false, answer = 0) {
  let m = start(false, trust);
  sit(m);
  m.career.respond(decision);
  assert.equal(m.career.chapter, 1);
  sit(m);
  m.career.pick(pins[0]);
  m.career.submit();
  m = reload(m);
  assert.deepEqual(m.career.pins, [pins[0]]);
  m.career.pick(pins[1]);
  m.career.pick([0, 1, 2, 3].find((i) => !pins.includes(i)));
  assert.deepEqual(m.career.pins, pins);
  m.career.submit();
  sit(m);
  if (legal) m.career.coworker(m.office);
  m.career.respond(answer);
  const outcome = m.career.ending;
  m = reload(m);
  assert.deepEqual(m.career.ending, outcome);
  assert.equal(m.review.result.winner, 'Vesper');
  return m;
}
assert.equal(hearing(0, [1, 2]).career.ending.id, 0);
assert.equal(hearing(1, [3, 0]).career.ending.id, 0);
assert.equal(hearing(1, [3, 0], [-2]).career.ending.id, 2);
assert.equal(hearing(1, [3, 0], [-2], true).career.ending.id, 0);
assert.equal(hearing(1, [3, 0], [-2, 2]).career.ending.id, 0);
assert.equal(hearing(0, [1, 0], [2]).career.ending.id, 0);
assert.equal(hearing(0, [0, 3], [2]).career.ending.id, 2);
m = hearing(1, [2, 1], [], false, 1);
assert.equal(m.career.ending.id, 1);
assert(m.switchStory(APPRAISAL));
m.review.restart();
assert(!m.switchStory(CAREER));
assert.equal(reload(m).career.final, null);
console.log('Both careers, team trust, staffing, grievances, leaks, replays and save recovery passed.');
