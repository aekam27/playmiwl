import assert from 'node:assert/strict';
import { City, CITY_SAVE } from './dist/roam.mjs';
import { firms, STARTUP } from './dist/companies.mjs';
import { careerFacts } from './dist/first-shift.mjs';
import { makeReport } from './dist/survival-card.mjs';
import { week } from './dist/bills.mjs';

let m, e, v;
function use(city) {
  m = city;
  e = m.employment;
  v = e.venture;
}
function launch(rival = 0, friend = false) {
  const data = new Map();
  use(new City({ getItem: (k) => data.get(k), setItem: (k, x) => data.set(k, x) }));
  if (rival) assert.ok(e.sign(rival).accepted);
  if (friend) m.after.trust(m.people.roster.get(11), 3);
  assert.ok(e.sign(STARTUP).accepted);
  use(m);
  assert.equal(v.previous, rival);
  assert.equal(v.bank, 0);
  assert.equal(v.stake, 10000);
}
function restore() {
  const copy = new City(m.storage);
  assert.deepEqual(copy.employment.venture, v);
  assert.deepEqual(copy.employment.history, e.history);
  assert.equal(copy.wallet.net, m.wallet.net);
  assert.equal(copy.wallet.salary, m.wallet.salary);
  assert.equal(copy.wallet.bills.total, m.wallet.bills.total);
  assert.equal(copy.employment.awaiting, e.awaiting);
  use(copy);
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
  assert.ok(r.seated && e.dialogue);
}
function book(action, id = 0) {
  assert.ok(e.manage(action, id));
  assert.equal(e.site.id, v.meeting.site);
  assert.equal(m.destination, e.site);
  assert.equal(e.manage(action, id), false);
  assert.equal(e.sign(0), false);
  assert.equal(e.hire(11, 0), false);
  restore();
  if (!m.office?.seated) assert.equal(e.manage('reply', 0), false);
  sit();
  assert.equal(m.office.upstairsGate, false);
}
function choose(...choices) {
  for (const choice of choices) {
    const net = m.wallet.net;
    assert.ok(e.respond(choice));
    assert.equal(m.wallet.net, net);
    restore();
  }
}
function finish() {
  assert.ok(v.meeting?.result);
  assert.equal(e.manage('reply', 0), false);
  assert.equal(e.respond(2), false);
  choose(0);
  assert.equal(v.meeting, null);
  assert.equal(e.manage('leave'), false);
}
function bid(id, pick, win = true) {
  book('client', id);
  choose(pick);
  assert.equal(v.meeting.result.ok, win);
  finish();
  assert.equal(e.manage('client', 1), false);
}
function pay(pick = 0) {
  sit();
  const before = v.bank,
    bank = v.retained,
    share = v.dividend,
    cash = m.wallet.net,
    bills = m.wallet.bills.forecast(week);
  assert.ok(e.respond(pick));
  assert.equal(v.bank, before + bank);
  const r = e.lastPay;
  assert.equal(r.amount, r.receipts - r.wages + r.bonus + share);
  assert.equal(m.wallet.net, cash + r.amount - bills);
  restore();
  assert.ok(e.respond(0));
  assert.equal(e.respond(0), false);
  restore();
}

// Previous employer, matching leaders, re-tenders and loss of an account.
launch(2, true);
assert.equal(e.manage('buy'), false);
assert.equal(e.manage('pitch'), false);
assert.equal(e.manage('client', 4), false);
assert.equal(e.manage('client', -1), false);
assert.equal(e.manage('reply', 1), false);
bid(0, 2, false);
assert.equal(v.count, 0);
assert.equal(v.misses[0], 1);
assert.match(v.lastResult.title, /Loop Transit/);
pay(1);
assert.ok(e.hire(11, 1));
book('client', 0);
assert.equal(e.voices[0].p.id, 11);
assert.equal(v.contest(0, e.team).bonus, 3);
choose(2);
finish();
assert.equal(v.weekly, 16000);
assert.equal(e.wages, 8000);
pay(2);
pay(1);
assert.equal(e.lastPay.business.lost, 'Harbour General');
assert.equal(v.count, 0);
assert.equal(v.weekly, 0);
assert.equal(v.bank, 25600);
assert.equal(v.dividend, 0);
bid(0, 0);
restore();

// Rejected bids, pitches, cancelled meetings and term sheet refusals carry
// no cash. Test both the menu path and the actual meeting-room responses.
launch(3);
book('client', 1);
assert.equal(e.dialogue.options[2][2], true);
assert.equal(e.respond(2), false);
assert.equal(v.bank, 0);
assert.equal(e.manage('leave'), true);
bid(0, 0);
pay();
book('pitch');
assert.equal(e.site.id, 4);
assert.equal(m.passes & (1 << 4), 0);
choose(1, 0);
assert.equal(v.meeting.result.ok, false);
finish();
assert.equal(v.round, 0);
assert.equal(v.raised, 0);
assert.equal(e.manage('pitch'), false);
pay();
book('pitch');
choose(0);
assert.ok(e.manage('leave'));
assert.equal(e.manage('pitch'), false);
pay();
book('pitch');
choose(0, 1, 2);
finish();
assert.equal(v.raised, 0);
assert.equal(v.stake, 10000);
assert.equal(e.manage('pitch'), false);

// Cash acquisition against each of the four companies. On every step the
// entire contract log is replayed, including mid-pitch and after settlement.
for (const former of [0, 1, 2, 3]) {
  launch(former);
  bid(0, 0);
  pay();
  assert.equal(v.bank, 8000);
  const cash = m.wallet.net;
  book('pitch');
  choose(0, 1, 0);
  assert.equal(v.raised, 80000);
  assert.equal(v.bank, 88000);
  assert.equal(m.wallet.net, cash);
  assert.equal(m.wallet.buy('bike', 0), false);
  assert.equal(v.dividend, 1700);
  finish();
  bid(1, 2);
  assert.equal(v.bank, 80000);
  pay();
  // Loop defends Operations, so use a rematch for the airport if needed.
  if (former === 2) pay();
  bid(2, 0);
  pay();
  book('pitch');
  assert.equal(e.site.id, 3);
  choose(1, 0, 1);
  assert.equal(v.stake, 6375);
  assert.equal(v.raised, 300000);
  finish();
  assert.equal(e.manage('pitch'), false);
  if (former !== 2) {
    assert.equal(e.manage('buy'), false);
    pay();
  }
  book('buy');
  assert.equal(e.site.id, firms[former].site ?? 0);
  const before = v.bank,
    price = v.price;
  choose(0);
  assert.equal(v.bank, before - price);
  assert.equal(v.count, 5);
  assert.equal(v.weekly, 102000);
  assert.equal(m.wallet.role, 'Group CEO');
  finish();
  assert.equal(e.manage('buy'), false);
  assert.equal(e.manage('client', 0), false);
  assert.equal(e.site.id, firms[former].site ?? 0);
  assert.equal(e.task.title, 'My old badge works again');
  pay();
  assert.equal(v.bank, before - price + 81600);
  assert.equal(e.task.title, 'Two pay bands, one desk');
  const report = makeReport('https://example.org/', null, careerFacts(m));
  assert.ok(report.line.includes(firms[former].name));
  assert.equal(report.tag, 'Last Bus · 5 paid weeks');
  assert.equal(report.stats[3][1], '63.75%');
  const net = m.wallet.net;
  assert.ok(e.sign(0).accepted);
  use(m);
  assert.equal(v, null);
  assert.equal(m.wallet.net, net);
  restore();
  assert.ok(e.sign(STARTUP).accepted);
  use(m);
  assert.equal(v.bank, 0);
  assert.equal(v.count, 0);
  assert.equal(m.wallet.role, 'Founder');
}

// A patient founder can bootstrap the deal or walk away. Funds constrain
// keyboard answers as well as disabled controls.
launch();
bid(0, 0);
pay();
bid(1, 1);
pay();
bid(2, 2);
pay();
pay();
bid(3, 1);
pay();
bid(4, 0);
pay();
assert.equal(v.raised, 0);
assert.equal(v.bank, 190400);
book('buy');
assert.equal(e.respond(0), false);
choose(2);
finish();
assert.equal(v.acquired, null);
book('buy');
choose(1);
finish();
assert.equal(v.stake, 9000);
assert.equal(v.bank, 5400);
assert.equal(v.acquired.shares, 10);
assert.equal(v.count, 5);
const state = JSON.parse(m.storage.getItem(CITY_SAVE));
state.employment.events.push({ kind: 'venture', action: 'reply', pick: 0, bank: 9999999 });
state.employment.venture = { bank: 99999999 };
m.storage.setItem(CITY_SAVE, JSON.stringify(state));
restore();
console.log(
  'Founder bids, payroll, funding and dilution, rejected deals, four takeovers, integration, bootstrapping and replay passed.',
);
