import assert from 'node:assert/strict';
import { City, CITY_SAVE, towers } from './dist/roam.mjs';
import { OFFICE_SAVE } from './dist/office.mjs';
import { APPRAISAL } from './dist/appraisal.mjs';
import { signedGroups } from './dist/alliances.mjs';
import { ready, start, review, reload } from './tenure-fixtures.mjs';

function game(city = {}, week) {
  const data = new Map([[CITY_SAVE, JSON.stringify(city)]]);
  if (week) data.set(OFFICE_SAVE, JSON.stringify(week));
  return new City({ getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) });
}
function resume(m) {
  m.save();
  return new City(m.storage);
}
function sit(m) {
  m.enter(m.destination);
  const r = m.office;
  r.upper = r.cleared = r.week.passage = true;
  r.height = 1;
  Object.assign(r.p, { x: 0, z: 34 });
  m.step(1 / 120, { action: true });
  assert(m.story.dialogue);
}
const trust = (m, id, value) => m.after.trust(m.people.roster.get(id), value);
const both = { defend: [11, 15], oppose: [0, 16] };
const reverse = { defend: [0, 16], oppose: [11, 15] };
let m = game(),
  a = m.people.alliances;
assert.equal(a.active, null);
assert(!a.reply(-1));
assert(a.reply(0));
assert.deepEqual(a.active, both);
assert(!a.reply(1));
assert.equal(m.people.roster.get(11).trust, 1);
assert.equal(m.people.roster.get(0).trust, -1);
trust(m, 16, 1);
assert.deepEqual(a.active, { defend: both.defend, oppose: [] });
trust(m, 16, -1);
assert.deepEqual(a.active, both);
m = resume(m);
a = m.people.alliances;
assert.equal(a.today.answer, 0);
assert.match(a.recall(15, 1), /night shift/);
assert.match(a.recall(16, 1), /bonus/);
assert.deepEqual(a.active, both);
assert(!a.open);
m.clock.day++;
assert(a.reply(2));
assert.equal(a.active, null);
assert.equal(a.today.answer, 2);

// Two known coworkers react the same way in a meeting and a third joins later.
m = game();
for (const id of [11, 15, 0, 16]) trust(m, id, 0);
m.people.commit(0, 0);
a = m.people.alliances;
assert.equal(a.minutes[0], null);
assert.deepEqual(a.active, { defend: [15, 11], oppose: [16, 0] });
trust(m, 19, 0);
trust(m, 20, 0);
m.people.commit(1, 1);
assert.deepEqual(a.minutes[1], { defend: [15, 11], oppose: [16, 0] });
assert.deepEqual(a.active, { defend: [15, 11, 19], oppose: [16, 0, 20] });
assert.deepEqual(resume(m).people.alliances.minutes[1], a.minutes[1]);
assert.equal(signedGroups(m.people.roster, { defend: [0, 11], oppose: [0, 16] }), null);
assert.equal(signedGroups(m.people.roster, { defend: [11], oppose: [] }), null);
assert.equal(signedGroups(m.people.roster, { defend: [11, 1500000], oppose: [] }), null);
m.shuttle.restart();
assert.equal(a.active, null);
assert(a.minutes.every((x) => !x));

// Siding with Rue on the way to work creates two opposing groups on arrival.
const car = { x: 15.42, z: -8.92, yaw: -1.43 };
m = game({
  mode: 'car',
  car,
  pos: { ...car, y: 0 },
  clock: { day: 1, now: 485, locked: 0 },
  pool: { day: 1, trip: { ids: [11, 0], index: 0, stage: 'office', site: 0, venue: null } },
  people: { records: [11, 0].map((id) => ({ id, met: true, assigned: true, trust: 0 })) },
});
assert(m.rideTalk.backseat.answer(1));
m.mode = 'walk';
m.pool.cancel();
m.enter(towers[0]);
assert.deepEqual(m.people.alliances.active, reverse);
assert.match(m.people.alliances.recall(11, 0), /sided with Rue/);
assert(m.people.alliances.circles.every((g) => g.source === 'car'));
assert(m.clock.attend(0));
const minutes = m.clock.statement(0);
assert.match(minutes, /Rue & Dina/);
assert.match(minutes, /Ren & Rae/);
assert(!m.clock.attend(0));
trust(m, 15, 1);
assert.equal(resume(m).clock.statement(0), minutes);

// A real conversation can persuade a reluctant co-signer to withdraw.
m = game();
assert(m.people.alliances.reply(0));
assert(m.people.begin(m.people.roster.get(16), true));
assert(m.people.answer(m.people.exchange.flip));
assert(m.people.answer(m.people.exchange.flip));
assert.deepEqual(m.people.alliances.active.oppose, []);

// Same project history, same exhibit and same call. The extra signatures
// decide whether the Team ballot gives Miwl the deciding second vote.
function ballot(objection, answer = 0) {
  const m = game(
    {
      clock: { locked: 0 },
      activeStory: APPRAISAL,
      cases: [0, 1].map(() => ({ phase: 4, ending: 2, first: 0, mistakes: 1, played: 4 })),
    },
    { day: 4, page: 'won', answers: [0, 1, 1, 0, 0], records: [{ seconds: 20, first: true, hits: 1 }] },
  );
  assert(!m.review.pip);
  assert(m.people.alliances.reply(0));
  if (!objection) trust(m, 16, 1);
  sit(m);
  m.story.respond(0);
  m.story.respond(answer);
  assert(m.review.done);
  assert.deepEqual(m.review.record.friends, []);
  assert.deepEqual(m.review.record.critics, []);
  return m;
}
m = ballot(false);
assert.equal(m.review.result.winner, 'Miwl');
const result = m.review.result;
trust(m, 16, -3);
trust(m, 11, -4);
assert.deepEqual(resume(m).review.result, result);
m = ballot(true);
assert.equal(m.review.result.winner, 'Vesper');
assert.deepEqual(m.review.record.groups, both);
assert.deepEqual(resume(m).review.record, m.review.record);
const audited = ballot(true, 1).review;
assert(audited.audited);
assert.match(audited.ballots[2].reason, /Objection overturned/);

// The payroll case changes on both career paths. Filing locks the signatures.
for (const lead of [true, false]) {
  m = ready(lead, {
    clock: { locked: 0 },
    career: { lead, decision: 0, plan: [1, 0, 2], pins: [0, 2], filed: true },
  });
  const score = () => (lead ? m.career.staffing.checked : m.career.evidence.score);
  const baseline = score();
  assert(m.people.alliances.reply(0));
  assert.equal(score(), baseline);
  trust(m, 16, 1);
  assert.equal(score(), baseline + 1);
  sit(m);
  m.career.respond(0);
  assert(m.career.done);
  trust(m, 16, -1);
  assert.equal(score(), baseline + 1);
  assert.deepEqual(resume(m).career.final, m.career.final);
}

// A joint objection can hold back the next promotion. Get the originals
// from the desk contact and keep both teams on file after moving up.
for (const originals of [false, true]) {
  m = start(true, { clock: { locked: 0 } });
  assert(m.people.alliances.reply(0));
  const signed = review(m, 0, [2, 2, 0], 1, 1, originals ? [3] : []);
  assert.deepEqual(signed.groups, both);
  assert.equal(signed.sealed, originals);
  assert.equal(signed.to, originals ? 3 : 2);
  trust(m, 16, 1);
  m = reload(m);
  assert(m.tenure.next());
  assert.deepEqual(reload(m).tenure.records[0].groups, both);
}
console.log(
  'Office alliances, carpool recruitment, signed meetings, payroll and close promotion votes passed.',
);
