import assert from 'node:assert/strict';
import { City, CITY_SAVE, towers } from './dist/roam.mjs';
import { OFFICE_SAVE } from './dist/office.mjs';
import { APPRAISAL } from './dist/appraisal.mjs';
import { schemes, stations } from './dist/plot-lines.mjs';
import { influence } from './dist/alliances.mjs';

function game(change = {}, week) {
  const data = new Map([[CITY_SAVE, JSON.stringify({ clock: { day: 1, now: 480, locked: 0 }, ...change })]]);
  if (week) data.set(OFFICE_SAVE, JSON.stringify(week));
  return new City({ getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) });
}
function reload(m) {
  m.save();
  return new City(m.storage);
}
function move(m, x, z, upper = true) {
  const r = m.office;
  r.upper = upper;
  r.cleared = true;
  r.height = Number(upper);
  Object.assign(r.p, { x, z, y: 0, vx: 0, vz: 0 });
  m.syncInside();
}
function sit(m) {
  move(m, 0, 34);
  m.step(1 / 120, { action: true });
  assert(m.story.dialogue);
}
const person = (m, id) => m.people.roster.get(id);
const trust = (m, id, n) => m.after.trust(person(m, id), n);
function prove(m, daily = false) {
  m.enter(m.story.site);
  if (m.plots.current.tip === null) {
    move(m, 3, 3.4, false);
    assert(m.plots.inspect());
  }
  for (const { x, z } of stations) {
    move(m, x, z);
    assert(m.plots.inspect());
  }
  if (!daily) {
    sit(m);
    if (m.story === m.review) m.story.respond(0);
  }
  const file = m.plots.here,
    answer = schemes[file.kind].answer;
  const count = m.people.fallout.history.length;
  assert(!m.plots.expose(1 - answer, daily));
  assert.equal(m.people.fallout.history.length, count);
  assert(m.plots.expose(answer, daily));
  assert(!m.plots.expose(answer, daily));
  assert.equal(m.people.fallout.history.length, count + 1);
  return m.people.fallout.history.at(-1);
}
function first() {
  const m = game();
  assert(m.people.alliances.reply(0));
  prove(m);
  m.story.respond(0);
  return m;
}

let m = game();
assert(m.people.alliances.reply(0));
trust(m, 20, 0);
m.people.alliances.form([{ ids: [0, 16, 20], sign: -1 }], 'meeting');
let e = prove(m);
assert.deepEqual(e.orders, ['demoted', 'demoted']);
assert.equal(e.ally, 20);
assert.equal(e.tie, 'signer');
assert.equal(e.target, 11);
assert(!person(m, 20).demoted);
assert(!m.people.fallout.answer('public'));
assert.equal(m.people.alliances.active.oppose.length, 0);
m = reload(m);
assert.equal(m.people.fallout.history.length, 1);
assert.deepEqual(m.plots.signed(0), e.groups);
m.story.respond(0);
assert.deepEqual(m.people.alliances.minutes[0], e.groups);
assert.equal(influence(m.people.alliances.minutes[0]), 1);
assert(!m.people.fallout.answer('proof'));
assert.equal(m.plots.action, undefined);
m.enter(towers[3]);
assert.deepEqual(
  m.plots.sofa.map((p) => p.staffId),
  [20, 11],
);
assert.match(m.plots.sofa[0].whisper, /Rue demoted/);
assert(!m.plots.inspect());
move(m, 2.95, 3.4, false);
assert.equal(m.action, 'Listen in');
m.step(1 / 120, { action: true });
assert(m.events.some(([event]) => event === 'inspectRevenge'));
assert(!m.plots.inspect());
m = reload(m);
assert(m.people.fallout.pending.heard);
assert(m.people.fallout.answer('proof'));
assert(!m.people.fallout.answer('proof'));
assert.equal(person(m, 11).trust, 4);
assert.deepEqual(m.people.alliances.active.defend, [11, 15]);
assert.match(m.people.fallout.testimony(11, true), /name out/);
assert.deepEqual(reload(m).people.fallout.history, m.people.fallout.history);

// A demoted employee loses their personal vote, but may co-sign. A second
// proven forgery under a different lead ends that coworker's employment.
m = first();
assert(m.people.fallout.answer('private'));
assert.equal(person(m, 11).trust, 3);
trust(m, 0, -3);
assert(!m.people.panel.critics.includes(0));
assert.notEqual(m.clock.host(1).id, 16);
assert(m.switchStory(1));
trust(m, 20, -1);
m.people.alliances.form([{ ids: [0, 20], sign: -1 }], 'meeting');
assert.deepEqual(m.people.alliances.active.oppose, [20, 0]);
e = prove(m);
assert.deepEqual(e.orders, ['demoted', 'fired']);
assert.equal(e.repeat[1], true);
m.story.respond(0);
m = reload(m);
assert(person(m, 0).fired && person(m, 0).a.fired);
assert(!m.people.begin(person(m, 0), true));
assert(!m.pool.contacts.some((p) => p.id === 0));
assert.equal(trust(m, 0, 4), 0);
m.clock.day++;
assert(!Object.values(m.people.alliances.proposal).flat().includes(0));
assert.deepEqual(
  m.people.fallout.history.map((e) => e.orders),
  [
    ['demoted', 'demoted'],
    ['demoted', 'fired'],
  ],
);
m.story.restart();
assert.equal(m.people.fallout.history.length, 2);
m.shuttle.restart();
assert(!person(m, 0).fired && !person(m, 0).a.fired && !person(m, 16).demoted);
assert.equal(m.people.fallout.history.length, 0);

// The friend with the strongest relationship is approached first. Some
// friends value discretion while others want the record corrected in public.
for (const answer of ['private', 'public']) {
  m = game();
  assert(m.people.alliances.reply(0));
  trust(m, 22, 3);
  e = prove(m, true);
  assert.equal(e.target, 22);
  assert(m.clock.attend(0));
  assert(m.people.fallout.answer(answer));
  assert.equal(person(m, 22).trust, answer === 'private' ? 0 : 4);
  assert.equal(e.turned, answer === 'private');
  assert.equal(m.clock.statements[0].groups.exposed.kind, 0);
  assert.equal(m.people.fallout.history.length, 1);
}
// A later objection belongs to the new group, even if both meetings
// happen at the same office on the same morning.
m = game();
m.people.alliances.reply(0);
e = prove(m, true);
assert(m.clock.attend(0));
const morning = m.clock.statement(0);
assert(m.people.fallout.answer('silence'));
assert.deepEqual(m.plots.current.ids, [e.ally, 11]);
assert.equal(m.plots.current.mask, 0);
assert(m.clock.attend(1));
assert.equal(m.clock.statements[1].groups.exposed, undefined);
assert.deepEqual(m.clock.statements[1].groups.oppose, [e.ally, 11]);
assert.equal(reload(m).clock.statement(0), morning);

// No available friend means no invented contact and no forced loss.
m = game();
m.people.alliances.reply(0);
trust(m, 11, -2);
e = prove(m, true);
assert(!m.people.fallout.pending);
trust(m, 21, 2);
assert.equal(m.people.fallout.pending.target, 21);
assert(!m.people.fallout.answer('made-up'));
assert(m.people.fallout.answer('public'));
assert(e.turned);
assert.deepEqual(m.people.alliances.active.oppose, [e.ally, 21]);

// The identical appraisal with one extra hearing. A rumour can cost Miwl
// the next Team vote. Nothing can rewrite the review he already won.
function panel(answer, backFriend = false) {
  let m = game(
    {
      activeStory: APPRAISAL,
      cases: [0, 1].map(() => ({ phase: 4, ending: 2, first: 0, played: 4, mistakes: 1 })),
      after: { guestId: 0 },
      clock: { now: 480, day: 1, locked: 0, inviter: 0 },
    },
    { day: 4, page: 'won', answers: [0, 1, 1, 0, 0], records: [{ seconds: 20, first: true, hits: 1 }] },
  );
  assert(m.people.alliances.reply(0));
  const e = prove(m);
  assert.deepEqual(e.orders, ['fired', 'demoted']);
  assert.notEqual(m.after.guest.id, 0);
  assert.notEqual(m.clock.friend.id, 0);
  assert(!m.people.panel.critics.includes(0));
  m.story.respond(0);
  const result = m.review.result;
  assert.equal(result.winner, 'Miwl');
  m = reload(m);
  assert.deepEqual(m.review.result, result);
  assert.equal(m.people.fallout.pending.target, 11);
  if (answer) assert(m.people.fallout.answer(answer));
  assert.deepEqual(reload(m).review.result, result);
  m.leaveSeat(false);
  m.review.restart();
  if (backFriend) assert(m.review.pressure.back(11));
  sit(m);
  assert.equal(m.people.fallout.pending, null);
  if (!answer) assert(m.people.fallout.notice.unread);
  if (answer !== 'private') {
    assert.deepEqual(m.people.alliances.active.oppose, [e.ally, 11]);
    assert.equal(m.people.gossip.id, 11);
    assert.match(m.people.fallout.testimony(11, false), /withdrawing/);
  }
  m.story.respond(0);
  m.story.respond(0);
  return reload(m).review.result.winner;
}
assert.equal(panel('private', true), 'Miwl');
assert.equal(panel('private'), 'Vesper');
assert.equal(panel('silence'), 'Vesper');
assert.equal(panel(null), 'Vesper');

m = first();
m.people.fallout.endDay(1);
assert(m.people.fallout.pending);
m.people.fallout.endDay(2);
assert.equal(m.people.fallout.notice.reply, 'silence');
assert.equal(person(m, 11).trust, -2);
m.people.fallout.endDay(3);
assert.equal(person(m, 11).trust, -2);
// A damaged or mismatched decision cannot dismiss a random coworker.
m.save();
const saved = JSON.parse(m.storage.getItem(CITY_SAVE));
saved.people.fallout[0].groups.exposed.ids = [0, 15];
assert.equal(game(saved).people.fallout.history.length, 0);
delete saved.people.fallout;
assert(!game(saved).people.fallout.notice);
console.log(
  'HR sanctions, revenge, trust, eavesdropping, repeat offences and changed appraisal votes passed.',
);
