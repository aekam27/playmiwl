import assert from 'node:assert/strict';
import { Bills, loans, plans, week, month, principal } from './dist/bills.mjs';
import { start, sit, fill, reload } from './tenure-fixtures.mjs';

// Renter, owner, and both contracts over their whole lifetime.
for (const [i, plan] of plans.entries()) {
  const b = new Bills({ plan: i });
  const estimate = b.forecast(month);
  for (let day = 1; day <= month; day++) {
    assert.equal(b.post(1, 'Delivery'), plan.daily + (day % week ? 0 : 5000));
  }
  assert.equal(b.total, estimate);
  assert.equal(b.rentTotal, 20000);
  b.move(null);
  assert.equal(b.forecast(month), plan.daily * month);
  assert.equal(b.dueIn, null);
}
for (const [id, loan] of loans.entries()) {
  const b = new Bills();
  b.post(week, 'Workweek');
  b.move(id);
  assert.equal(b.dueIn, month);
  assert.equal(b.payoff, principal);
  const quote = b.forecast(month);
  for (let j = 1; j <= loan.count; j++) {
    for (let i = 0; i < month - 1; i++) b.post(1, 'Delivery');
    assert.equal(b.dueIn, 1);
    assert.equal(b.forecast(1), b.post(1, 'Delivery'));
    assert.equal(b.billed, j);
    assert.equal(b.remaining, loan.count - j);
    assert.equal(b.total, 5000 + 5 * 1100 + j * quote);
  }
  assert.equal(b.remaining, 0);
  assert.equal(b.due, 0);
  assert.equal(b.loanTotal, loan.count * loan.emi);
  assert.equal(b.payoff, 0);
  assert.equal(b.forecast(month), 22000);
}
let m = start(),
  w = m.wallet;
assert.equal(w.balance, 75000);
assert.equal(w.bills.days, 0);
assert(!w.buy('home', 0, 0));
assert(!w.budget(-1));
assert(!w.budget('0'));
sit(m);
m.tenure.respond(0);
sit(m);
fill(m.tenure, [2, 2, 0]);
assert.equal(w.balance, 108000);
assert(!w.buy('home', 0, 2));
assert(!w.buy('car', 0, 0));
assert(w.buy('home', 0, 0));
assert(!w.buy('home', 0, 0));
assert.equal(w.balance, 12000);
assert.equal(w.bills.dueIn, 20);
assert(!w.payOff(384000));
m = reload(m);
w = m.wallet;
assert.equal(w.bills.rentTotal, 10000);
assert.equal(w.bills.due, 36000);
assert.equal(w.balance, 12000);
const before = w.net;
w.deliver();
w.budget(0);
w.deliver();
w.budget(2);
w.deliver();
assert.equal(w.net - before, 18000 - 1100 - 550 - 1800);
assert.equal(reload(m).wallet.net, w.net);
assert.equal(w.bills.dueIn, 17);

m = start(true, { wallet: { deliveries: 100 } });
w = m.wallet;
assert(w.buy('home', 0, 1));
const old = w.bills.payoff;
for (let i = 0; i < 20; i++) w.deliver();
assert.equal(w.bills.payoff, 336000);
assert(!w.payOff(old));
assert.equal(w.bills.interestSaved, 21000);
assert(w.payOff(w.bills.payoff));
assert(!w.payOff(0));
assert.equal(w.bills.loanTotal, 387000);
assert.equal(reload(m).wallet.balance, w.balance);
assert.equal(reload(m).wallet.bills.due, 0);

m = start(true, { wallet: { deliveries: 90, purchases: ['home'] } });
w = m.wallet;
assert(w.home);
assert.equal(w.bills.due, 0);
assert.equal(w.bills.total, 0);
assert.equal(reload(m).wallet.bills.due, 0);

// Buy on the last payday, lose the job and carry arrears to a lower-paid role.
const current = {
  first: 2,
  days: [2, 1, 1],
  last: 0,
  filed: true,
  hall: [null, null, null, null],
  help: 0,
  pitch: null,
  ally: null,
  critic: null,
};
m = start(true, { tenure: { lead: true, payroll: 0, archive: [], current } });
w = m.wallet;
assert(w.buy('home', 0, 0));
assert(w.buy('car', 0));
assert(w.buy('bike', 0));
assert.equal(w.balance, 0);
sit(m);
m.tenure.respond(1);
assert(m.tenure.final.fired);
assert.equal(w.salary, 0);
assert.equal(w.overdue, 11000);
assert.equal(w.bills.dueIn, 10);
m = reload(m);
w = m.wallet;
assert.equal(w.overdue, 11000);
assert.equal(w.bills.days, 10);
assert(w.home);
assert.equal(w.level.car, 1);
assert(!w.buy('bike', 1));
assert(m.tenure.next());
assert.equal(w.monthNet, -10000);
assert(w.budget(0));
assert.equal(w.monthNet, 1000);
w.deliver();
assert.equal(w.overdue, 5550);
w.deliver();
assert.equal(w.overdue, 100);
w.deliver();
assert.equal(w.balance, 5350);
assert.equal(reload(m).wallet.net, 5350);
for (let i = 0; i < 7; i++) w.deliver();
assert.equal(w.bills.billed, 1);
assert.equal(reload(m).wallet.net, 7500);
const testPlan = (plan) => {
  const m = start();
  m.wallet.budget(plan);
  sit(m);
  m.tenure.respond(0);
  m.wallet.budget(1);
  return reload(m).tenure.score;
};
const normal = testPlan(1);
assert.equal(testPlan(0).work, normal.work - 1);
assert.equal(testPlan(2).trust, normal.trust + 1);
console.log(
  'Rent, both EMI schedules, payoff, existing owners, dismissal, arrears, rehire and budget effects passed.',
);
