import { Bills, week, month, validPlan, validLoan, deposit } from './bills.mjs';
// Harbour City money is earned in play. One integer is one game rupee.
export const salary = [12000, 18000, 27000, 40000, 60000, 90000, 130000];
export const deliveryFee = 6000,
  signingBonus = 12000;
export const catalog = {
  bike: [
    { name: 'Sprint kit', cost: 24000, detail: 'Quicker starts, gold wheel trim and 10% more top speed.' },
    {
      name: 'Apex kit',
      cost: 56000,
      detail: 'Sharper turns, stronger brakes and a racing tail. 15% faster than stock.',
    },
  ],
  car: [
    { name: 'Sport kit', cost: 36000, detail: 'Quicker starts, gold wheel trim and 10% more top speed.' },
    {
      name: 'GT kit',
      cost: 85000,
      detail: 'Better grip, stronger brakes and a rear wing. 15% faster than stock.',
    },
  ],
  home: [
    {
      name: 'Harbour House',
      cost: 480000,
      detail: 'A walk-in waterfront home with a driveway and one extra workday for each new plan.',
    },
  ],
};
export const tune = [
  { speed: 1, accel: 1, grip: 1, brake: 1 },
  { speed: 1.1, accel: 1.18, grip: 1, brake: 1 },
  { speed: 1.15, accel: 1.3, grip: 1.18, brake: 1.25 },
];
const ink = new Intl.NumberFormat('en-IN');
export const money = (n) => (n < 0 ? '−' : '') + '₹' + ink.format(Math.abs(n));
export const change = (n) => (n > 0 ? '+' : '') + money(n);
const safe = (n, limit = 1e12) => (Number.isSafeInteger(n) && n >= 0 && n <= limit ? n : 0);

// Salary is paid at the old rate through the third week. The signed review
// sets the next rate. Reconstructing a save never posts another payment.
export function compensation(s, decision) {
  const before = s.rate;
  const { to, from, excellent, warning, fired, score } = decision;
  const clean = !warning && !fired && !score.risks;
  const onTarget = score.work >= s.thresholds.work || score.trust >= s.thresholds.trust;
  const merit = clean && to === from && onTarget;
  const next = fired
    ? 0
    : to !== from
      ? salary[to]
      : merit
        ? Math.min(salary[to] * 1.2, before + salary[to] * 0.05)
        : before;
  const earned = excellent ? before : clean && onTarget ? Math.round(before / 4) : 0;
  const pledge = s.firstOption?.[3] ?? s.lastOption?.[3];
  const shared = pledge ? Math.round(earned * pledge.share) : 0;
  const fund = shared ? pledge.fund : '';
  const bonus = earned - shared;
  const total = (s.previous?.pay.total ?? 0) + before * 3 + bonus;
  return { before, next, delta: next - before, bonus, shared, fund, total };
}

export class Wallet {
  constructor(city, data) {
    this.city = city;
    this.milestones = safe(data?.milestones, 31);
    this.payroll = [18000, 27000].includes(data?.payroll) ? data.payroll : 0;
    this.previous = safe(data?.previous);
    this.deliveries = Math.max(city.done, safe(data?.deliveries, 1e7));
    this.purchases = [];
    this.spent = 0;
    this.level = { car: 0, bike: 0, home: 0 };
    this.bills = new Bills(data?.bills);
    // Old saves start at today's balance. No back rent or retroactive charges.
    this.sync(false);
    // Only accept sequential, affordable items. A saved balance or vehicle
    // stat is never trusted over the actual purchases and earned income.
    if (Array.isArray(data?.purchases)) {
      for (const id of data.purchases.slice(0, 5)) {
        const loan = id === 'home' ? data.bills?.loanID : null;
        this.install(id, validLoan(loan) ? loan : null, true, data.bills);
      }
    }
  }
  sync(charge = true) {
    const m = this.city;
    m.review.completed.forEach((done, i) => {
      // A replay may have an unlocked ending even while its current run is unfinished.
      if ((done || m.stories[i].played) && !(this.milestones & (1 << i))) {
        this.milestones |= 1 << i;
        if (charge) {
          m.employment?.payday(salary[0], i);
          this.bills.post(i === 0 ? week : 1, ['Shuttle week', 'Friday Deploy', 'The Stolen Demo'][i]);
        }
      }
    });
    if (m.review.result?.promoted) this.milestones |= 8;
    if (!this.payroll && m.career.done) {
      this.payroll = salary[m.career.lead ? 2 : 1];
      if (charge) {
        m.employment?.payday(this.payroll, 3);
        this.bills.post(3, 'Payroll');
      }
    }
    if (m.career.ending?.soloBonus) this.milestones |= 16;
  }
  get projectCount() {
    const flags = this.milestones;
    return Number(!!(flags & 1)) + Number(!!(flags & 2)) + Number(!!(flags & 4));
  }
  get personalBonus() {
    return this.milestones & 16 ? signingBonus : 0;
  }
  get firstBonus() {
    return this.milestones & 8 ? salary[0] : 0;
  }
  get careerPay() {
    const t = this.city.tenure;
    if (!this.city.career.done) return 0;
    return t.final?.pay.total ?? (t.previous?.pay.total ?? 0) + t.chapter * t.rate;
  }
  get income() {
    return (
      (this.city.employment?.earned ?? 0) +
      (this.city.firstShift?.bonus ?? 0) +
      this.projectCount * salary[0] +
      this.firstBonus +
      this.personalBonus +
      this.payroll +
      this.deliveries * deliveryFee +
      this.previous +
      this.careerPay
    );
  }
  get employed() {
    return this.city.employment?.founder || this.salary > 0;
  }
  get salary() {
    return this.city.employment?.salary ?? this.baseSalary;
  }
  get role() {
    return this.city.employment?.role ?? this.baseRole;
  }
  get baseSalary() {
    const { review, career, tenure: t } = this.city;
    if (career.done) return t.final?.pay.next ?? t.rate;
    if (review.done) return salary[career.lead ? 2 : 1];
    return salary[0];
  }
  get baseRole() {
    const { review, career, tenure } = this.city;
    return career.done
      ? tenure.role
      : review.done
        ? career.lead
          ? 'Head of Delivery'
          : 'Team Lead'
        : 'Analyst';
  }
  get net() {
    return this.income - (this.city.employment?.outlay ?? 0) - this.spent - this.bills.total;
  }
  get balance() {
    return Math.max(0, this.net);
  }
  get overdue() {
    return Math.max(0, -this.net);
  }
  get monthNet() {
    return 4 * this.salary - this.bills.forecast(month);
  }
  get canShop() {
    const m = this.city;
    return !m.transition && !m.story.race && !m.office?.ride && !m.routine?.locked;
  }
  budget(id) {
    if (!validPlan(id)) return false;
    this.bills.plan = id;
    this.city.save();
    return true;
  }
  payOff(quote) {
    const b = this.bills;
    if (!this.canShop || !b.remaining || quote !== b.payoff || this.balance < quote) return false;
    b.closed = b.billed;
    this.city.events.push(['win']);
    this.city.save();
    return true;
  }
  deliver() {
    this.deliveries++;
    return this.bills.post(1, 'Delivery');
  }
  get pressure() {
    if (this.overdue) return money(this.overdue) + ' overdue · New earnings pay bills first';
    if (!this.employed) return 'No salary · ' + money(this.bills.forecast(month)) + ' due over four weeks';
    if (this.monthNet < 0) return money(-this.monthNet) + ' short over four weeks at this salary';
    return '';
  }
  get home() {
    return this.level.home === 1;
  }
  package(id) {
    return typeof id === 'string' && Object.hasOwn(catalog, id) ? catalog[id][this.level[id]] : null;
  }
  install(id, loan = null, restoring = false, saved) {
    const item = this.package(id);
    if (!item) return false;
    if (loan !== null && (id !== 'home' || !validLoan(loan) || (!restoring && !this.salary))) return false;
    const price = loan === null ? item.cost : deposit;
    // Purchases happened before later bills. Restore the assets even if
    // those bills have since used all remaining income and left arrears.
    if (price > (restoring ? this.income - this.spent : this.balance)) return false;
    if (id === 'home') this.bills.move(loan, saved);
    this.purchases.push(id);
    this.level[id]++;
    this.spent += price;
    return true;
  }
  buy(id, level, loan = null) {
    const m = this.city;
    const moving = id === 'home' && m.atHome;
    if (!this.canShop || level !== this.level[id] || !this.install(id, loan)) return false;
    if (moving) m.routine.goHome();
    m.events.push(['ding']);
    m.save();
    return true;
  }
  snapshot() {
    const { milestones, payroll, previous, deliveries, purchases } = this;
    return { milestones, payroll, previous, deliveries, purchases, bills: this.bills.snapshot() };
  }
}
