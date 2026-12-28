import assert from 'node:assert/strict';
import { City, CITY_SAVE, towers } from './dist/roam.mjs';
import { OFFICE_SAVE } from './dist/office.mjs';
import { APPRAISAL } from './dist/appraisal.mjs';
import { schemes, stations, schemeFor } from './dist/plot-lines.mjs';
import { signedGroups, influence } from './dist/alliances.mjs';
import { ready, start, reload, sit, fill } from './tenure-fixtures.mjs';

const day = { day: 1, now: 480, locked: 0 };
function game(change = {}, week) {
  const data = new Map([[CITY_SAVE, JSON.stringify({ clock: day, ...change })]]);
  if (week) data.set(OFFICE_SAVE, JSON.stringify(week));
  return new City({ getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) });
}
function resume(m) {
  m.save();
  return new City(m.storage);
}
function move(m, x, z, up = true) {
  const r = m.office;
  r.upper = up;
  r.height = Number(up);
  r.cleared = true;
  Object.assign(r.p, { x, z, y: 0, vx: 0, vz: 0, vy: 0 });
  m.syncInside();
}
function collect(m, i) {
  const p = stations[i];
  move(m, p.x, p.z);
  assert.equal(m.action, p.action);
  m.step(1 / 120, { action: true });
  assert(m.plots.here.mask & (1 << i));
  assert(!m.plots.inspect());
}
function boardroom(m) {
  move(m, 0, 34);
  m.step(1 / 120, { action: true });
  assert(m.story.dialogue);
}
function prove(m) {
  const f = m.plots.here;
  const answer = schemes[f.kind].answer;
  assert(!m.plots.expose(1 - answer));
  assert(!f.exposed);
  assert(m.plots.expose(answer));
  assert(!m.plots.expose(answer));
  assert(f.exposed);
}
function investigate(m) {
  m.enter(m.story.site);
  collect(m, 1);
  collect(m, 0);
  assert(!m.plots.expose(schemes[m.plots.current.kind].answer));
  boardroom(m);
}

assert.equal(new Set(Array.from({ length: 16 }, (_, i) => schemeFor(i))).size, schemes.length);
let m = game();
assert.equal(m.plots.current, null);
assert(m.people.alliances.reply(0));
assert.equal(m.plots.current.tip, 11);
assert.equal(m.plots.current.kind, 0);
assert(!m.plots.inspect());
m.enter(towers[2]);
assert.equal(m.plots.here, null);
m.enter(towers[0]);
move(m, 0, 3.5, false);
m.step(1 / 120);
assert(m.events.some(([, message]) => message?.includes(schemes[0].warning)));
assert(!m.plots.inspect());
collect(m, 0);
m = resume(m);
assert.equal(m.plots.here.mask, 1);
boardroom(m);
assert(!m.plots.expose(0));
m.leaveSeat(false);
collect(m, 1);
boardroom(m);
prove(m);
m = resume(m);
assert.equal(m.plots.here.exposed, true);
assert(!m.plots.expose(0));
m.story.respond(0);
const signed = m.people.alliances.minutes[0];
assert.deepEqual(signed.exposed, { ids: [0, 16], kind: 0 });
assert.equal(influence(signed), 1);
assert.equal(m.people.meetings[0][1], null);
assert.deepEqual(resume(m).people.alliances.minutes[0], signed);
m.shuttle.restart();
assert(m.plots.files.every((f) => !f));

// Without an ally, only listening to the actual pair unlocks the records.
m = game();
assert(m.people.alliances.reply(0));
m.after.trust(m.people.roster.get(11), -2);
m.enter(towers[0]);
assert.equal(m.plots.current.tip, null);
assert.deepEqual(
  m.plots.sofa.map((p) => p.staffId),
  [0, 16],
);
move(m, stations[0].x, stations[0].z);
assert(!m.plots.inspect());
move(m, 2.9, 3.5, false);
assert.equal(m.action, 'Listen');
assert(m.plots.inspect());
assert(!m.plots.inspect());
assert(m.plots.current.heard);
collect(m, 0);
collect(m, 1);
assert(m.plots.expose(0, true));
assert(m.clock.attend(0));
assert.match(m.clock.statement(0), /lost their objection/);
assert.equal(resume(m).clock.statement(0), m.clock.statement(0));

// A real friend gets priority over a new ally. A different set of suspects
// must be investigated from scratch. Save data cannot bind an innocent name.
m = game();
assert(m.people.alliances.reply(0));
m.after.trust(m.people.roster.get(20), 3);
m.enter(towers[0]);
assert.equal(m.plots.current.tip, 20);
collect(m, 0);
collect(m, 1);
m.people.alliances.form(
  [
    { ids: [11, 15], sign: -1 },
    { ids: [0, 16], sign: 1 },
  ],
  'meeting',
);
assert.equal(m.plots.current, null);
m.after.trust(m.people.roster.get(11), -1);
assert.equal(m.plots.current.mask, 0);
const wrong = { defend: [11, 15], oppose: [0, 16], exposed: { kind: 1, ids: [0, 15] } };
assert(!signedGroups(m.people.roster, wrong).exposed);
const modified = JSON.parse(m.storage.getItem(CITY_SAVE));
modified.plots[0] = { ids: [0, 16], mask: 1, kind: 0, tip: 11, exposed: true };
assert(!game(modified).plots.current.exposed);

// Force the very same close call. Possessing the file or getting the
// contradiction wrong does not strike the objection. Presenting it does.
function promotion(expose) {
  const m = game(
    {
      activeStory: APPRAISAL,
      cases: [0, 1].map(() => ({ phase: 4, ending: 2, first: 0, played: 4, mistakes: 1 })),
    },
    { day: 4, page: 'won', answers: [0, 1, 1, 0, 0], records: [{ seconds: 20, first: true, hits: 1 }] },
  );
  assert(m.people.alliances.reply(0));
  investigate(m);
  assert(!m.plots.canPresent());
  m.story.respond(0);
  assert(m.plots.canPresent());
  assert(!m.plots.expose(0));
  if (expose) prove(m);
  m.story.respond(0);
  assert(!m.plots.canPresent());
  return m;
}
assert.equal(promotion(false).review.result.winner, 'Vesper');
m = promotion(true);
assert.equal(m.review.result.winner, 'Miwl');
assert.match(m.review.ballots[2].reason, /Forgery exposed/);
assert(!('tip' in m.review.record.groups.exposed));
m.after.trust(m.people.roster.get(16), 3);
assert.deepEqual(resume(m).review.record, m.review.record);
assert.deepEqual(resume(m).review.result, m.review.result);
m.review.restart();
assert(!m.plots.files[13]);

// Payroll, tech and the long-running review archive use the same evidence
// rules while retaining the names on each signed decision.
for (const lead of [true, false]) {
  m = ready(lead, { clock: day, career: { lead, decision: 0, plan: [1, 0, 2], pins: [0, 2], filed: true } });
  assert(m.people.alliances.reply(0));
  const score = () => (lead ? m.career.staffing.checked : m.career.evidence.score);
  const before = score();
  investigate(m);
  prove(m);
  assert.equal(score(), before + 1);
  m.career.respond(0);
  assert.deepEqual(resume(m).career.final, m.career.final);
}
for (const activeStory of [1, 2]) {
  m = game({ activeStory });
  assert(m.people.alliances.reply(0));
  investigate(m);
  const slot = m.plots.slot;
  prove(m);
  m.story.respond(0);
  assert(m.people.alliances.minutes[slot].exposed);
  assert(!m.plots.current?.exposed);
  m.story.restart();
  assert(!m.plots.files[slot]);
}
m = start(true, { clock: day });
assert(m.people.alliances.reply(0));
sit(m);
m.tenure.respond(0);
sit(m);
fill(m.tenure, [2, 2, 0]);
sit(m);
m.tenure.respond(1);
investigate(m);
const before = m.tenure.score.trust;
prove(m);
assert.equal(m.tenure.score.trust, before + 1);
m.tenure.respond(1);
assert.equal(m.tenure.final.to, 3);
m = reload(m);
assert(m.tenure.next());
assert(!m.plots.files[15]);
assert.equal(reload(m).tenure.records[0].groups.exposed.kind, 6);
console.log('Private tips, eavesdropping, evidence, close votes, project resets and signed reviews passed.');
