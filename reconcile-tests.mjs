import assert from 'node:assert/strict';
import { City, CITY_SAVE, towers } from './dist/roam.mjs';
import { OFFICE_SAVE } from './dist/office.mjs';
import { APPRAISAL } from './dist/appraisal.mjs';
import { schemes, stations } from './dist/plot-lines.mjs';
import { evidenceFor, reception, reunion } from './dist/reconcile.mjs';

function game(review = false) {
  const data = new Map();
  const save = { clock: { now: 480, day: 1, locked: 0 } };
  if (review) {
    Object.assign(save, {
      activeStory: APPRAISAL,
      cases: [0, 1].map(() => ({ phase: 4, ending: 2, first: 0, played: 4, mistakes: 1 })),
    });
    data.set(
      OFFICE_SAVE,
      JSON.stringify({
        day: 4,
        page: 'won',
        answers: [0, 1, 1, 0, 0],
        records: [{ seconds: 20, first: true, hits: 1 }],
      }),
    );
  }
  data.set(CITY_SAVE, JSON.stringify(save));
  const m = new City({ getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) });
  assert(m.people.alliances.reply(0));
  m.enter(m.story.site);
  return m;
}
const incident = (m) => m.people.fallout.history[0];
const repair = (m) => m.people.fallout.repair;
const person = (m, id) => m.people.roster.get(id);
function reload(m) {
  m.save();
  return new City(m.storage);
}
function move(m, { x, z }, upper = false) {
  const r = m.office;
  r.upper = upper;
  r.cleared = true;
  r.height = Number(upper);
  Object.assign(r.p, { x, z, y: 0, vx: 0, vz: 0 });
  m.syncInside();
}
function sit(m) {
  move(m, { x: 0, z: 34 }, true);
  m.step(1 / 120, { action: true });
  assert(m.story.dialogue);
}
function prove(m, daily, meeting = 0) {
  for (const p of stations) {
    move(m, p, true);
    assert(m.plots.inspect());
  }
  if (!daily) {
    sit(m);
    if (m.story === m.review) m.story.respond(0);
  }
  assert(m.plots.expose(schemes[m.plots.here.kind].answer, daily));
  if (daily) assert(m.clock.attend(meeting));
  else m.story.respond(0);
}
function betrayal(review = false) {
  const m = game(review);
  prove(m, !review);
  assert(m.people.fallout.answer('silence'));
  assert(incident(m).turned);
  return reload(m);
}
function reconcile(m, e = incident(m)) {
  assert(repair(m).track(e));
  move(m, reception);
  assert(m.plots.inspect());
  move(m, reunion);
  assert(repair(m).show(e, evidenceFor(e).correct));
}
let m = betrayal();
let e = incident(m);
const original = m.clock.statement(0);
assert.equal(e.repair, undefined);
assert.equal(repair(m).reminder, e);
assert.deepEqual(m.people.alliances.active.oppose, [e.ally, e.target]);
assert(!repair(m).report(e, true));
assert(!repair(m).show(e, 1));
// An existing betrayal can be reopened. Miwl needs the certified copy
// even if he tries to talk the friend round from the sofa first.
assert(repair(m).track(e));
move(m, reunion);
assert.notEqual(m.action, 'Show proof');
assert(!repair(m).show(e, 1));
m = reload(m);
e = incident(m);
assert.equal(repair(m).active, e);
move(m, reception);
assert.equal(m.action, 'Get record');
m.step(1 / 120, { action: true });
assert(m.events.some(([name, at]) => name === 'inspectRepair' && at === 'collect'));
assert.equal(e.repair.stage, 'found');
assert(!m.plots.inspect());
assert(!repair(m).show(e, 1));
assert(repair(m).track(e, false));
m = reload(m);
e = incident(m);
assert(!repair(m).active);
assert(repair(m).track(e));
m.enter(towers[3]);
move(m, reunion);
assert.equal(m.plots.sofa[0].staffId, e.target);
assert(m.plots.sofa[1].vacant);
assert.equal(m.action, 'Show proof');
assert(m.plots.inspect());
assert(!repair(m).show(e, 0));
assert.equal(person(m, e.target).trust, e.after);
assert(!repair(m).witnesses[0]);
assert(repair(m).show(e, 1));
assert(!repair(m).show(e, 1));
assert(!repair(m).track(e));
assert.equal(person(m, e.target).trust, 2);
assert.deepEqual(m.people.alliances.active.defend, [e.target, 15]);
assert.equal(m.people.alliances.active.oppose.length, 0);
assert.equal(m.people.fallout.testimony(e.target, false), undefined);
assert.match(m.people.fallout.testimony(e.target, true), /backing Miwl/);
assert(!repair(m).report(e));
assert(!repair(m).report(e, true));
assert(!person(m, e.ally).demoted);
m = reload(m);
e = incident(m);
assert.equal(repair(m).witnesses[0], e);
m.enter(m.clock.site);
m.after.trust(person(m, e.target), -1);
assert(!repair(m).report(e, true));
assert(!repair(m).witnesses[0]);
m.after.trust(person(m, e.target), 1);
assert(repair(m).report(e, true));
assert(!repair(m).report(e, true));
assert.equal(m.clock.attended, 3);
assert.match(m.people.fallout.testimony(e.target, true), /withdrew/);
assert.equal(e.repair.venue, 'Project handover');
assert.equal(e.repair.order, 'Demoted');
assert.equal(m.clock.statement(0), original);
assert.deepEqual(m.clock.statements[1].groups.defend, [e.target, 15]);
assert.deepEqual(reload(m).people.fallout.history, m.people.fallout.history);
m = reload(m);
e = incident(m);
assert(person(m, e.ally).demoted);
assert(!person(m, e.target).demoted);
assert(!person(m, e.link).fired);
assert(!repair(m).witnesses[0]);
assert(!repair(m).reminder);
assert(!m.people.panel.critics.includes(e.ally));
// The decision is a real first finding. A subsequent forgery and
// subsequent reload must both leave the instigator out of the office.
m.after.trust(person(m, 20), -2);
m.people.alliances.form([{ ids: [20, e.ally], sign: -1 }], 'meeting');
prove(m, false);
assert(person(m, e.ally).fired);
m = reload(m);
assert(person(m, e.ally).fired);
assert.equal(incident(m).repair.order, 'Demoted');
assert.equal(m.people.fallout.history[1].orders[1], 'fired');
m.shuttle.restart();
assert(!person(m, e.ally).fired && !person(m, e.ally).demoted);
assert(!repair(m).active);
assert(!repair(m).witnesses[0]);

// Keep two friends' cases independent. The older friend can testify first.
m = betrayal();
reconcile(m);
m.after.trust(person(m, 19), 4);
for (const id of [20, 21, 22]) m.after.trust(person(m, id), -1);
m.people.alliances.form([{ ids: [20, 21, 22], sign: -1 }], 'meeting');
prove(m, true, 1);
assert(m.people.fallout.answer('silence'));
const second = m.people.fallout.history[1];
assert.equal(second.ally, 22);
assert.equal(second.target, 19);
reconcile(m, second);
m = reload(m);
assert.deepEqual(
  repair(m).witnesses.map((e) => e.target),
  [19, 11],
);
sit(m);
assert(repair(m).report(incident(m)));
assert(!person(m, 22).demoted);
assert.deepEqual(
  repair(m).witnesses.map((e) => e.target),
  [19],
);
assert(repair(m).report(repair(m).witnesses[0]));
assert.equal(repair(m).witnesses.length, 0);
assert.deepEqual(reload(m).people.fallout.history, m.people.fallout.history);
assert(person(reload(m), 22).demoted);
assert(!person(reload(m), 19).demoted);

// A project hearing and an appraisal can hear the same witness. Only
// one may file, and the original votes retain the original signatories.
m = betrayal();
reconcile(m);
sit(m);
assert.equal(repair(m).venue(false), 'Project meeting');
assert(repair(m).report(incident(m)));
assert(!repair(m).report(incident(m)));
m.story.respond(0);
assert.equal(reload(m).clock.statement(0), original);
// An unprotected friend can change sides a second time. The earlier
// private message stays saved, but the friend won't testify against Sid.
m = betrayal(true);
m.leaveSeat(false);
reconcile(m);
m.review.restart();
assert(m.review.pressure.rows[0].again);
sit(m);
m.story.respond(0);
assert(!repair(m).report(incident(m)));
assert.equal(person(m, 11).trust, -2);
m.story.respond(0);
assert.equal(reload(m).review.result.winner, 'Vesper');
assert(!person(m, incident(m).ally).demoted);
for (const reconcileFirst of [false, true]) {
  m = betrayal(true);
  const result = m.review.result;
  m.leaveSeat(false);
  if (reconcileFirst) {
    assert.equal(evidenceFor(incident(m)).title, 'Promotion panel');
    reconcile(m);
    assert.deepEqual(reload(m).review.result, result);
  }
  m.review.restart();
  if (reconcileFirst) assert(m.review.pressure.back(11));
  sit(m);
  assert(!repair(m).report(incident(m)));
  m.story.respond(0);
  assert.equal(repair(m).report(incident(m)), reconcileFirst);
  if (reconcileFirst) assert.equal(incident(m).repair.venue, 'Appraisal');
  m.story.respond(0);
  m = reload(m);
  assert.equal(m.review.result.winner, reconcileFirst ? 'Miwl' : 'Vesper');
  assert.equal(person(m, incident(m).ally).demoted, reconcileFirst);
}
m = game();
prove(m, true);
assert(m.people.fallout.answer('private'));
assert(!repair(m).track(incident(m)));
assert(!repair(m).report(incident(m), true));
console.log(
  'Reconciliation, certified originals, witness testimony, new votes and preserved decisions passed.',
);
