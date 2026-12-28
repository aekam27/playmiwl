import assert from 'node:assert/strict';
import { City, CITY_SAVE } from './dist/roam.mjs';
import { EMPLOYMENT } from './dist/employment.mjs';
import { STARTUP, firms } from './dist/companies.mjs';
import { careerFacts } from './dist/first-shift.mjs';
import { week } from './dist/bills.mjs';

function fresh() {
  const data = new Map();
  return new City({ getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) });
}
function reload(m) {
  const next = new City(m.storage);
  assert.equal(next.wallet.net, m.wallet.net);
  assert.equal(next.wallet.income, m.wallet.income);
  assert.equal(next.wallet.salary, m.wallet.salary);
  assert.equal(next.wallet.bills.total, m.wallet.bills.total);
  assert.deepEqual(next.employment.history, m.employment.history);
  assert.deepEqual(next.employment.team, m.employment.team);
  assert.equal(next.activeStory, m.activeStory);
  return next;
}
function bond(m, id, amount) {
  const p = m.people.roster.get(id);
  m.after.trust(p, amount);
  return p;
}
function meet(m) {
  const e = m.employment;
  if (m.office?.site !== e.site) m.enter(e.site);
  const r = m.office;
  r.height = 1;
  r.upper = r.cleared = r.week.passage = true;
  Object.assign(r.p, { x: 0, z: 34, y: 0 });
  m.step(1 / 120, { action: true });
  assert.ok(e.dialogue);
}
function work(m, choice) {
  const e = m.employment;
  const before = m.wallet.net,
    bills = m.wallet.bills.forecast(week);
  meet(m);
  assert.ok(e.respond(choice));
  const row = e.lastPay;
  if (!e.fired) assert.equal(m.wallet.net, before + row.amount - bills);
  assert.ok(e.respond(0)); // close the payslip
  assert.equal(e.respond(0), false);
  return row;
}

// A pre-offers career still has its original job and can leave a project mid-story.
let m = fresh();
assert.ok(m.switchStory(2));
assert.equal(JSON.parse(m.storage.getItem(CITY_SAVE)).employment, undefined);
m = reload(m);
assert.equal(m.employment.title, 'Nightjar Labs');
assert.equal(m.wallet.salary, 12000);
assert.ok(m.employment.sign(0).accepted);
assert.equal(m.wallet.income, 0);
assert.equal(m.wallet.salary, 12600);
assert.equal(m.employment.sign(0), false);
m.stories[1].played = 1;
m.save();
m.save();
assert.equal(m.wallet.income, 12600);
assert.equal(m.employment.earned, 600);
m = reload(m);
const oldIncome = m.wallet.income;
assert.equal(m.employment.sign(1, 2).accepted, false);
assert.equal(m.employment.sign(1), false);
assert.equal(m.activeStory, 2);
assert.equal(m.wallet.income, oldIncome);
assert.equal(m.employment.sign(8), false);
assert.equal(m.employment.sign(2, -1), false);
const prior = m.mode;
m.mode = 'car';
assert.equal(m.employment.sign(STARTUP), false);
m.mode = prior;
bond(m, 11, 3);
bond(m, 0, 2);
assert.equal(m.employment.terms(0, 1).ok, true);
assert.equal(m.employment.sign(0, 1).rate, 14400);
assert.equal(m.wallet.income, oldIncome);
assert.ok(m.employment.sign(2, 1).accepted);
assert.equal(m.story, m.employment);
assert.equal(m.activeStory, EMPLOYMENT);
assert.equal(m.switchStory(0), false);
assert.equal(m.wallet.salary, 15000);
assert.equal(m.story.site.id, 11);
m = reload(m);
assert.equal(m.story.title, 'Loop Transit');
assert.equal(m.employment.sign(0).accepted, true);
assert.equal(m.activeStory, 2);
assert.equal(m.wallet.salary, 14400);
assert.equal(m.wallet.income, oldIncome);
assert.equal(m.stories[1].played, 1);
m = reload(m);

// Each competing employer has its own client and office in the city.
const offices = new Set(),
  clients = new Set();
for (const f of [1, 2, 3]) {
  const game = fresh();
  assert.ok(game.employment.sign(f).accepted);
  assert.equal(game.story.site.id, firms[f].site);
  offices.add(game.story.site.id);
  clients.add(game.story.task.title);
  assert.equal(work(game, 0).amount, 13440);
  reload(game);
}
assert.equal(offices.size, 3);
assert.equal(clients.size, 3);

// Reviews unlock a fresh negotiation. Poor delivery can lead to dismissal,
// but the earned money and the option of finding a different job survive.
m = fresh();
assert.ok(m.employment.sign(1).accepted);
assert.equal(m.employment.sign(1), false);
work(m, 1);
work(m, 0);
const promoted = work(m, 0);
assert.equal(promoted.label, 'Promoted');
assert.equal(promoted.bonus, 13440);
assert.equal(m.wallet.salary, 20160);
assert.equal(m.wallet.role, 'Team Lead');
assert.ok(m.employment.sign(1, 1).accepted);
assert.equal(m.wallet.salary, 22860);
m = reload(m);
work(m, 2);
work(m, 2);
assert.equal(work(m, 2).label, 'Demoted');
work(m, 2);
work(m, 2);
assert.equal(work(m, 2).label, 'Fired');
assert.equal(m.wallet.salary, 0);
assert.equal(m.employment.sign(1), false);
m = reload(m);
assert.ok(m.employment.sign(3).accepted);
assert.equal(m.clock.off, false);
assert.equal(m.wallet.role, 'Analyst');

// An offer without contacts is playable. Contacts made after founding
// aren't silently turned into former coworkers.
m = fresh();
assert.ok(m.employment.sign(STARTUP).accepted);
bond(m, 3, 3);
assert.deepEqual(m.employment.candidates(), []);
assert.equal(m.employment.hire(3, 0), false);
assert.equal(work(m, 0).amount, 21000);
m = reload(m);

// Actual alumni from two employers, independent hiring decisions and payroll.
m = fresh();
bond(m, 11, 3);
bond(m, 0, 1);
assert.ok(m.employment.sign(1).accepted);
bond(m, 3, 2);
bond(m, 6, 3);
assert.ok(m.employment.sign(STARTUP).accepted);
assert.equal(m.wallet.role, 'Founder');
assert.equal(m.employment.alumni.get(3), 1);
assert.equal(m.employment.alumni.get(11), 0);
assert.equal(m.employment.hire(0, 0), false);
assert.ok(m.employment.hire(11, 1));
assert.equal(m.employment.hire(11, 0), false);
assert.equal(m.employment.hire(3, 1), false);
assert.equal(m.employment.hire(3, 3), false);
assert.equal(m.employment.wages, 8000);
assert.equal(m.wallet.income, 0);
m = reload(m);
meet(m);
assert.equal(m.employment.lead.id, 11);
assert.equal(m.employment.voices[0].p, m.people.roster.get(11));
assert.deepEqual(m.employment.lounge.map((p) => p.staffId).slice(0, 1), [11]);
assert.ok(m.employment.respond(0));
assert.equal(m.employment.lastPay.receipts, 40200);
assert.equal(m.employment.lastPay.amount, 32200);
assert.equal(m.employment.outlay, 8000);
assert.equal(m.wallet.net, 32200 - m.wallet.bills.total);
m = reload(m);
assert.equal(m.employment.awaiting, true);
const paid = m.wallet.net;
assert.equal(m.employment.respond(1), false);
assert.ok(m.employment.respond(0));
assert.equal(m.wallet.net, paid);
assert.ok(m.employment.hire(3, 0));
assert.ok(m.employment.hire(6, 2));
assert.equal(m.employment.wages, 26000);
assert.equal(work(m, 0).wages, 26000);
assert.equal(work(m, 0).label, 'Contract expanded');
assert.equal(m.employment.outlay, 60000);
const report = careerFacts(m);
assert.equal(report.title, 'Founder');
assert.equal(report.company, 'Last Bus');
assert.equal(report.hike, '3');
assert.equal(report.bonus, 26000);
assert.ok(m.wallet.buy('bike', 0));
m = reload(m);
assert.equal(m.wallet.level.bike, 1);
assert.ok(m.employment.sign(0).accepted);
assert.equal(m.employment.team.length, 0);
assert.equal(m.wallet.role, 'Analyst');
m = reload(m);
assert.equal(m.wallet.level.bike, 1);
assert.equal(m.people.roster.get(11).trust, 4);

// Malformed tail events cannot manufacture wages or replace an earlier salary.
const storage = m.storage;
const bad = JSON.parse(storage.getItem(CITY_SAVE));
bad.employment.events.push(
  { kind: 'pay', base: 9999999, reason: 0 },
  { kind: 'hire', id: 999999, slot: 1, trust: 3 },
);
bad.employment.earned = 99999999;
storage.setItem(CITY_SAVE, JSON.stringify(bad));
reload(m);
console.log(
  'Salary negotiation, employers, office reviews, dismissal, founder payroll, hiring, career reports and save recovery passed.',
);
