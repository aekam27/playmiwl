import assert from 'node:assert/strict';
import { City, CITY_SAVE } from './dist/roam.mjs';
import { STARTUP } from './dist/companies.mjs';
import { equityVotes } from './dist/boardroom.mjs';
import { careerFacts } from './dist/first-shift.mjs';
import { makeReport } from './dist/survival-card.mjs';

let m, e, v, board;
function use(city) {
  m = city;
  e = m.employment;
  v = e.venture;
  board = v?.board;
}
function reload() {
  const copy = new City(m.storage);
  assert.deepEqual(copy.employment.venture, v);
  assert.deepEqual(copy.employment.history, e.history);
  assert.deepEqual(copy.employment.team, e.team);
  assert.equal(copy.wallet.salary, m.wallet.salary);
  assert.equal(copy.wallet.net, m.wallet.net);
  assert.equal(copy.wallet.bills.total, m.wallet.bills.total);
  use(copy);
}
function bond(id, delta) {
  m.after.trust(m.people.roster.get(id), delta);
  m.save();
}
function launch() {
  const data = new Map();
  use(new City({ getItem: (key) => data.get(key), setItem: (key, x) => data.set(key, x) }));
  bond(11, 0);
  assert.ok(e.sign(STARTUP).accepted);
  use(m);
  assert.equal(e.manage('board'), false);
  assert.equal(e.manage('recall'), false);
  assert.equal(e.manage('appeal'), false);
}
function sit() {
  if (m.office?.site !== e.site) m.enter(e.site);
  const r = m.office;
  if (!r.seated) {
    r.height = 1;
    r.upper = true;
    Object.assign(r.p, { x: 0, z: 34, y: 0 });
    m.step(1 / 120, { action: true });
  }
  assert.ok(e.dialogue);
  assert.equal(r.upstairsGate, false);
}
function book(action, id = 0) {
  assert.ok(e.manage(action, id), action);
  reload();
  if (!m.office?.seated) assert.equal(e.manage('reply', 0), false);
  sit();
}
function choose(...indices) {
  for (const i of indices) {
    assert.ok(e.respond(i), e.headline + ' reply ' + i);
    reload();
  }
}
function deal(action, id, ...steps) {
  book(action, id);
  choose(...steps);
  assert.ok(v.meeting.result.ok);
  choose(0);
}
function pay() {
  sit();
  choose(0);
  assert.ok(e.awaiting);
  choose(0);
}
function seed(offer = 1) {
  launch();
  deal('client', 0, 0);
  pay();
  deal('pitch', 0, 0, 1, offer);
  assert.equal(board.remaining(v), 5);
}
function series(offer = 1) {
  deal('client', 1, 2);
  pay();
  deal('client', 2, 0);
  pay();
  deal('pitch', 0, 1, 0, offer);
  assert.equal(board.remaining(v), 2);
}
function report() {
  return makeReport('https://example.org/', null, careerFacts(m));
}

assert.deepEqual([5063, 5999, 6000, 7499, 7500, 10000].map(equityVotes), [0, 0, 1, 1, 2, 2]);
seed(0);
book('board');
assert.equal(m.office.speaker, 'bramble');
assert.equal(e.respond(1), false);
assert.ok(e.manage('leave'));
assert.ok(board.pending);
book('board');
choose(0);
assert.equal(m.office.speaker, 'vesper');
assert.equal(e.manage('leave'), false);
assert.equal(e.sign(0), false);
choose(0);
assert.equal(board.last.score, 4);
assert.equal(board.pending, false);
assert.equal(e.manage('reply', 0), false);
choose(0);
assert.equal(e.manage('board'), false);
series();
assert.equal(v.stake, 6375);
book('board');
assert.equal(m.office.speaker, 'byte');
choose(0, 0, 0);
assert.deepEqual(board.last.votes, [true, false, false, true, true]);
assert.equal(e.role, 'Founder & CEO');
assert.match(report().text, /held on/);

// A second round brings the vote forward. Preserve the merged company even
// when a sale to the previous owners takes Miwl below the last threshold.
seed();
series();
pay();
deal('buy', 0, 1);
assert.equal(v.stake, 5063);
pay();
assert.ok(board.required(v));
assert.equal(e.role, 'Group CEO');
const company = [v.stake, v.bank, v.weekly, v.count, v.home, v.weeks, m.wallet.net];
const salary = m.wallet.salary;
sit();
assert.equal(e.respond(1), false);
assert.equal(e.manage('client', 1), false);
assert.ok(e.talk.title.includes('Vesper'));
choose(0, 0, 0);
assert.deepEqual(board.last.votes, [false, false, false, true, true]);
assert.ok(e.displaced);
assert.equal(m.wallet.role, 'Ousted founder');
assert.equal(m.wallet.salary, 0);
assert.match(report().line, /Vesper/);
choose(0);
assert.equal(e.site.id, 9);
assert.equal(m.office.seated, false);
assert.equal(m.destination, e.site);
bond(11, 2);
assert.equal(e.hire(11, 1), false);
bond(11, -2);
assert.equal(e.manage('recall'), false);
assert.equal(e.manage('board'), false);
assert.equal(e.manage('buy'), false);
sit();
choose(0);
assert.equal(e.dialogue.actor, 'pip');
assert.equal(e.respond(1), false);
assert.equal(e.respond(2), false);
choose(0, 0);
assert.equal(e.site.id, v.home);
assert.equal(e.manage('appeal'), false);
sit();
choose(0, 0, 0);
assert.ok(board.ousted);
assert.equal(board.proof, null);
assert.equal(board.pledge, 0);
assert.equal(e.site.id, 9);
// No friends or spare cash required for a solo comeback. The driver's
// guarantee comes out of the next personal payslip exactly once.
deal('appeal', 0, 0);
deal('recall', 0, 2);
assert.deepEqual(board.last.votes, [false, false, true, true, true]);
assert.equal(e.role, 'Group CEO');
assert.equal(m.wallet.salary, salary);
assert.match(report().line, /won back/);
assert.deepEqual([v.stake, v.bank, v.weekly, v.count, v.home, v.weeks, m.wallet.net], company);
assert.equal(e.manage('recall'), false);
const expenses = e.outlay;
pay();
assert.equal(e.lastPay.pledge, 6000);
assert.equal(e.outlay - expenses, 6000);
pay();
assert.equal(e.lastPay.pledge, 0);
assert.equal(e.outlay - expenses, 6000);

// Same holding and defence. A close friend or two friends can tip the
// decision. Only testimony recorded at the invitation determines the result.
for (const trust of [[2], [3], [2, 2]]) {
  seed();
  series();
  assert.equal(v.stake, 5625);
  trust.forEach((n, i) => bond(i ? 0 : 11, n));
  book('board');
  assert.equal(e.voices.length, 1);
  choose(0);
  bond(11, -4);
  reload();
  choose(0, 0);
  assert.equal(board.last.won, trust.length === 2 || trust[0] >= 3);
  if (board.ousted) {
    bond(11, 4);
    deal('appeal', 0, 1);
    assert.equal(board.proof.witness.id, 11);
    bond(11, -4);
    reload();
    book('recall');
    assert.equal(e.respond(2), false);
    choose(1, 0);
    assert.equal(board.pledge, 0);
    assert.equal(board.last.score, 3);
  }
  assert.equal(board.ousted, false);
}

// Protecting a weaker ally raises trust once. A secret ballot works too.
seed(0);
series();
bond(11, 2);
book('board');
choose(1);
assert.equal(m.people.roster.get(11).trust, 3);
assert.equal(v.meeting.allies[0].trust, 2);
choose(0, 0);
assert.equal(m.people.roster.get(11).trust, 3);
assert.deepEqual(board.last.votes, [true, false, true, false, true]);
seed(0);
series();
bond(11, 2);
book('board');
choose(0, 2, 0);
assert.deepEqual(board.last.votes, [true, false, true, true, false]);

// A hired friend keeps their role and wages while Vesper has the keys.
// Their signature can win the recall without a driver guarantee.
seed();
series();
bond(11, 2);
assert.ok(e.hire(11, 1));
const team = structuredClone(e.team);
book('board');
choose(2, 0, 0);
assert.ok(e.displaced);
assert.equal(board.last.score, 1);
assert.deepEqual(e.team, team);
assert.equal(e.manage('pitch'), false);
deal('appeal', 0, 1);
deal('recall', 0, 1);
assert.deepEqual(e.team, team);
assert.equal(board.pledge, 0);
pay();
assert.equal(e.lastPay.wages, team[0].pay);

// Pre-board saves can contain additional work after the new deadline.
// Rebuild the entire log, ignore invented totals and refuse malformed votes.
seed();
for (let i = 0; i < 5; i++) pay();
assert.equal(e.manage('client', 1), false);
assert.equal(e.manage('pitch'), false);
const data = JSON.parse(m.storage.getItem(CITY_SAVE));
const log = data.employment.events;
const work = log.filter((a) => a.kind === 'work').at(-1);
log.push(work, work);
data.employment.board = { ousted: true };
log.push({
  kind: 'venture',
  action: 'board',
  pick: 0,
  allies: [
    { id: 11, trust: 4 },
    { id: 11, trust: 4 },
  ],
});
m.storage.setItem(CITY_SAVE, JSON.stringify(data));
use(new City(m.storage));
assert.equal(v.weeks, 8);
assert.ok(board.required(v));
assert.equal(v.meeting, null);
assert.equal(board.ousted, false);
assert.equal(e.events.length, log.length - 1);
book('board');
choose(2, 0, 0);
assert.equal(board.last.score, 2);
assert.equal(e.displaced, true);
assert.equal(e.manage('client', 1), false);
assert.ok(e.sign(0).accepted);
use(m);
assert.equal(v, null);
reload();
console.log(
  'CEO challenges, dilution, loyalty, testimony, removal, appeals, payroll, legacy saves and vote replay passed.',
);
