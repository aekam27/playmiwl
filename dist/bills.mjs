// Fictional Harbour City contracts. A month is four five-day workweeks.
export const week = 5,
  month = 4 * week,
  rent = 5000,
  deposit = 96000,
  principal = 384000;
export const loans = [
  { title: '12 months', count: 12, emi: 36000 },
  { title: '8 months', count: 8, emi: 51000 },
];
export const plans = [
  {
    title: 'Bus & packed lunch',
    food: 250,
    travel: 150,
    utilities: 150,
    impact: 'Long commute · Delivery −1',
  },
  { title: 'Everyday', food: 500, travel: 350, utilities: 250, impact: 'Regular commute · No score change' },
  { title: 'Team lunches', food: 900, travel: 550, utilities: 350, impact: 'Time with coworkers · Trust +1' },
].map((p) => ({ ...p, daily: p.food + p.travel + p.utilities }));
export const validPlan = (i) => Number.isInteger(i) && i >= 0 && i < plans.length;
export const validLoan = (i) => Number.isInteger(i) && i >= 0 && i < loans.length;
const integer = (v, max = 1e9) => (Number.isSafeInteger(v) && v >= 0 && v <= max ? v : 0);
const sources = [
  'Shuttle week',
  'Friday Deploy',
  'The Stolen Demo',
  'Payroll',
  'Workweek',
  'Delivery',
  'Job search',
  'Last Bus',
  'Company week',
];

// Count days at each budget so changing the budget can never reprice history.
// Only paid milestones and job loss advance the clock. No timers or offline bills.
export class Bills {
  constructor(data) {
    this.fines = integer(data?.fines, 1e12);
    this.outings = integer(data?.outings, 1e12);
    this.plan = validPlan(data?.plan) ? data.plan : 1;
    this.counts = plans.map((_, i) => integer(data?.counts?.[i]));
    this.days = this.counts.reduce((a, b) => a + b);
    this.expenses = this.counts.reduce((n, days, i) => n + days * plans[i].daily, 0);
    this.rentEnd = null;
    this.loanID = null;
    this.closed = null;
    this.last = null;
    if (sources.includes(data?.last?.source)) {
      const { source, living, housing, span } = data.last;
      this.last = { source, living: integer(living), housing: integer(housing), span: integer(span, 10) };
    }
  }
  move(id, saved) {
    this.rentEnd = saved ? integer(saved.rentEnd, this.days) : this.days;
    if (!validLoan(id)) return;
    this.loanID = id;
    if (
      Number.isInteger(saved?.closed) &&
      saved.closed >= 0 &&
      saved.closed < this.term.count &&
      saved.closed <= this.billed
    )
      this.closed = saved.closed;
  }
  get renting() {
    return this.rentEnd === null;
  }
  get daily() {
    return plans[this.plan].daily;
  }
  get term() {
    return loans[this.loanID];
  }
  get rentTotal() {
    return Math.floor((this.rentEnd ?? this.days) / week) * rent;
  }
  get billed() {
    return this.term
      ? (this.closed ?? Math.min(this.term.count, Math.floor((this.days - this.rentEnd) / month)))
      : 0;
  }
  get remaining() {
    return !this.term || this.closed !== null ? 0 : this.term.count - this.billed;
  }
  get payoff() {
    return this.remaining ? (this.remaining * principal) / this.term.count : 0;
  }
  get interestSaved() {
    return this.remaining ? this.remaining * this.term.emi - this.payoff : 0;
  }
  get loanTotal() {
    if (!this.term) return 0;
    const prepayment =
      this.closed === null ? 0 : (principal * (this.term.count - this.closed)) / this.term.count;
    return this.term.emi * this.billed + prepayment;
  }
  get total() {
    return this.expenses + this.rentTotal + this.loanTotal + this.fines + this.outings;
  }
  get dueIn() {
    if (this.renting) return week - (this.days % week);
    if (this.remaining) return month - ((this.days - this.rentEnd) % month);
    return null;
  }
  get due() {
    return this.renting ? rent : this.remaining ? this.term.emi : 0;
  }
  housingIn(days) {
    if (this.renting) return rent * Math.floor(((this.days % week) + days) / week);
    if (!this.remaining) return 0;
    return (
      Math.min(this.remaining, Math.floor((((this.days - this.rentEnd) % month) + days) / month)) *
      this.term.emi
    );
  }
  forecast(days) {
    return days * this.daily + this.housingIn(days);
  }
  post(span, source) {
    const living = span * this.daily,
      housing = this.housingIn(span);
    this.last = { source, span, living, housing };
    this.counts[this.plan] += span;
    this.expenses += living;
    this.days += span;
    return living + housing;
  }
  snapshot() {
    const { plan, counts, rentEnd, loanID, closed, last } = this;
    return {
      plan,
      counts: [...counts],
      rentEnd,
      loanID,
      closed,
      last,
      fines: this.fines,
      outings: this.outings,
    };
  }
}
