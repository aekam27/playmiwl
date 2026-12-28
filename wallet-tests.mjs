import assert from 'node:assert/strict';
import { City, CITY_SAVE, towers } from './dist/roam.mjs';
import { CAREER } from './dist/career.mjs';
import { home, bays } from './dist/house.mjs';
import { DispatchRace } from './dist/city-race.mjs';
import { compensation, money } from './dist/wallet.mjs';
import { ready, start, reload, sit, fill, review } from './tenure-fixtures.mjs';

function check(m, balance, salary) {
  assert.equal(m.wallet.balance, balance);
  assert.equal(m.wallet.income, m.wallet.balance + m.wallet.spent + m.wallet.bills.total - m.wallet.overdue);
  assert.equal(m.wallet.salary, salary);
  for (let i = 0; i < 2; i++) {
    const after = reload(m);
    assert.equal(after.wallet.balance, balance);
    assert.equal(after.wallet.salary, salary);
    assert.deepEqual(after.wallet.snapshot(), m.wallet.snapshot());
    m = after;
  }
  return m;
}
const cash = new City().wallet;
assert.equal(cash.balance, 0);
assert.equal(cash.salary, 12000);
assert.equal(money(130000), '₹1,30,000');
assert(!cash.buy('car', 0));
assert(!cash.buy('toString', 0));
assert(!cash.buy(['bike'], 0));
// Migration pays the three original projects, first appraisal and payroll once.
assert.equal(ready(true, { career: null, review: null }).wallet.balance, 36000);
const replay = ready(true, { review: null, career: null, cases: [{ played: 7 }, { played: 2 }] });
assert(!replay.review.ready);
assert.equal(replay.wallet.balance, 36000);
replay.save();
assert.equal(new City(replay.storage).wallet.balance, 36000);
check(start(false), 54000, 18000);
let m = check(start(), 75000, 27000);
const run = (help) =>
  start(true, {
    career: {
      lead: true,
      plan: [0, 1, 2],
      filed: true,
      help,
      decision: 0,
      final: { answer: 1, ally: null, critic: null },
    },
  });
check(run(1), 87000, 27000);
check(run(0), 75000, 27000);
// A partial plan and repeated visits never post a second payment.
sit(m);
m.tenure.respond(0);
m = check(m, 91500, 27000);
sit(m);
m.tenure.adjust(0, 1);
m.tenure.undo();
m = check(m, 91500, 27000);
fill(m.tenure, [2, 2, 0]);
m = check(m, 108000, 27000);
sit(m);
m.tenure.respond(1);
m = check(m, 124500, 27000);
sit(m);
m.tenure.respond(1);
assert.equal(m.tenure.final.pay.bonus, 6750);
m = check(m, 131250, 28350);
assert(m.tenure.next());
sit(m);
m.tenure.respond(0);
check(m, 149100, 28350);
const good = { to: 2, from: 2, score: { work: 7, trust: 3, risks: 0 } };
assert.equal(compensation({ thresholds: { work: 5, trust: 4 }, rate: 32400 }, good).next, 32400);
assert.equal(
  compensation(
    { thresholds: { work: 5, trust: 4 }, rate: 27000 },
    { ...good, score: { ...good.score, risks: 1 } },
  ).bonus,
  0,
);

// Both a warning and dismissal have a cost. Even after firing, property
// and prior earnings remain, and a new contract starts on base pay.
m = start();
assert(m.wallet.buy('car', 0));
assert(!m.wallet.buy('car', 0));
assert(!m.wallet.buy('car', 1));
assert(!m.wallet.buy('home', 0));
m = check(m, 39000, 27000);
assert.equal(review(m, 1, [1, 2, 1], 2, 1).pay.delta, -9000);
m = check(m, 88500, 18000);
assert(m.tenure.next());
assert(review(m, 0, [1, 2, 1], 2, 1).fired);
m = check(m, 90000, 0);
assert.equal(m.wallet.level.car, 1);
assert(m.wallet.buy('bike', 0));
assert.equal(m.wallet.salary, 0);
assert.equal(m.wallet.balance, 66000);
assert(m.tenure.next());
m = check(m, 66000, 12000);
sit(m);
m.tenure.respond(2);
check(m, 67500, 12000);
assert(m.switchStory(CAREER));
m.career.restart();
assert.equal(m.wallet.balance, 67500);
assert.equal(new City(m.storage).wallet.balance, 67500);
m = start();
assert(review(m, 2, [2, 1, 1], 0, 1).fired);
check(m, 103500, 0);

// Earn the entire purchase price in play. Upgrade only the owned vehicles.
function executive() {
  let m = start();
  for (const [first, days, last] of [
    [0, [2, 3, 0], 1],
    [2, [2, 3, 0], 0],
    [2, [2, 3, 0], 1],
    [0, [2, 2, 1], 2],
  ]) {
    assert(review(m, first, days, last, 1, [0, 1, 2, 3]).excellent);
    if (m.wallet.role !== 'CEO') assert(m.tenure.next());
  }
  return check(m, 817000, 130000);
}
m = executive();
// Load an old career file from before the wallet existed.
const old = JSON.parse(m.storage.getItem(CITY_SAVE));
delete old.wallet;
for (const item of [...old.tenure.archive, old.tenure.current]) delete item.homeDay;
m.storage.setItem(CITY_SAVE, JSON.stringify(old));
m = check(new City(m.storage), 943000, 130000);
assert(m.tenure.next());
review(m, 1, [2, 3, 0], 0, 1, [0, 1, 2, 3]);
m.tenure.next();
const pledged = review(m, 2, [3, 2, 0], 2, 1, [0, 1, 2, 3]);
assert.equal(pledged.pay.fund, 'Wage fund');
assert.equal(pledged.pay.bonus, 0);
assert.equal(pledged.pay.shared, pledged.pay.before);
check(m, m.wallet.balance, m.wallet.salary);
m = executive();
const steps = (n, i = {}) => {
  for (let j = 0; j < n; j++) m.step(1 / 120, i);
};
m.office = null;
m.yaw = 0;
m.mode = 'walk';
m.pin = home;
Object.assign(m.p, { x: 13, y: 0, z: 242, vx: 0, vy: 0, vz: 0 });
steps(120, { forward: 1 });
assert(!m.atHome && m.porch);
steps(1, { action: true });
assert(m.events.some((e) => e[0] === 'property'));
assert(m.wallet.buy('home', 0));
assert(!m.wallet.buy('home', 0));
for (const id of ['car', 'bike']) {
  assert(m.wallet.buy(id, 0));
  assert(!m.wallet.buy(id, 0));
  assert(m.wallet.buy(id, 1));
  assert(!m.wallet.buy(id, 2));
}
m = check(m, 136000, 130000);
assert.equal(m.pin, home);
steps(90, { forward: 1 });
assert(m.atHome && !m.pin);
steps(1, { action: true });
steps(80, { fly: true });
assert(m.atHome);
m = check(m, 136000, 130000);
assert(m.atHome);
for (const [i, v] of m.vehicles.entries()) {
  assert.equal(v.x, bays[i].x);
  assert.equal(v.z, bays[i].z);
}
steps(136, { forward: -1 });
assert(!m.atHome);
assert(m.tenure.next());
sit(m);
m.tenure.respond(1);
assert.equal(m.tenure.budget, 5);
sit(m, true);
assert.equal(m.tenure.budget, 6);
fill(m.tenure, [2, 3, 1]);
m = check(m, 385000, 130000);
assert(m.tenure.filed && m.tenure.homeDay);
m = executive();
m.tenure.next();
sit(m);
m.tenure.respond(1);
assert(m.wallet.buy('home', 0));
m = reload(m);
assert.equal(m.tenure.budget, 4, 'Buying mid-project never changes the existing plan');

// Repeat jobs pay each time. Old saves can only prove the unique deliveries.
m = start(true, { completed: 3 });
assert.equal(m.wallet.balance, 87000);
for (let i = 0; i < 2; i++) {
  m.startJob(towers[0]);
  m.job.next = m.job.route.length;
  m.enter(m.job.to);
  m = check(m, 91900 + i * 4900, 27000);
}
m = start(true, {
  wallet: { balance: 9999999, deliveries: -7, purchases: ['car', 'car', 'home', 'bogus', 'bike'] },
});
assert.deepEqual(m.wallet.level, { car: 1, home: 0, bike: 1 });
assert.equal(m.wallet.balance, 15000);

function speed(id, level) {
  const m = executive();
  for (let i = 0; i < level; i++) assert(m.wallet.buy(id, i));
  m.office = null;
  m.mode = id;
  m.loops = [];
  m.traffic = [];
  Object.assign(m[id], { x: -33, z: 50, yaw: 0 });
  Object.assign(m.p, { x: -33, z: 50, vx: 0, vy: 0, vz: 0, y: 0 });
  for (let i = 0; i < 310; i++) m.drive(1 / 120, { forward: 1, side: 0 });
  const city = m.speed;
  const race = (m.story.race = new DispatchRace(
    { day: id === 'bike' ? 1 : 0, pace: 1 },
    { x: 0, z: 6 },
    towers[1],
  ));
  assert(!m.wallet.buy('home', 0));
  for (let i = 0; i < 60; i++) race.step(m, 1 / 120, { forward: 1, side: 0 });
  return [city, race.speed, race.enemySpeed];
}
for (const id of ['bike', 'car']) {
  const stock = speed(id, 0),
    sport = speed(id, 1),
    pro = speed(id, 2);
  for (let i = 0; i < 2; i++) assert(stock[i] < sport[i] && sport[i] < pro[i], id + ' tuning');
  assert.equal(stock[2], pro[2]);
}
console.log(
  'Paydays, raises, bonuses, pledges, dismissal, rehire, savings, upgrades, property and save recovery passed.',
);
