import { ReviewPressure } from './pressure.mjs';
import { appraisal } from './plots.mjs';
import { signedGroups, influence } from './alliances.mjs';
import { validPlan, week } from './bills.mjs';
import { compensation, salary, money } from './wallet.mjs';
import { CityRoute } from './city-route.mjs';
import { projects, boardProjects, effects } from './projects.mjs';

export const TENURE = 5;
export const ranks = ['Analyst', 'Team Lead', 'Head of Delivery', 'Director', 'Vice President', 'COO', 'CEO'];
const top = ranks.length - 1;
const deskTips = [
  'I found a faster route through approvals. Delivery +1.',
  'I can take one day of work. You have five days to assign.',
  'I got the night crew behind your decision. Trust +1.',
  'I put the original minutes on file. A leak won’t cost you support.',
];
const halls = [
  ['I can get this signed today if we skip the team meeting.', 'Get it signed now', 'Consult the team'],
  [
    'Finance wants to lock the plan. We could ask for some breathing room.',
    'File the originals',
    'Ask for more time',
  ],
  ['The team is asking for more time. What do I tell Finance?', 'Hold the deadline', 'Give them more time'],
  [
    'The directors are comparing your numbers with what the staff said.',
    'File the originals',
    'Invite a staff delegate',
  ],
];
const hallResponses = [
  ['Delivery +1 · Trust −1', 'Trust +1 · Delivery −1'],
  ['The full plan is protected against leaks.', 'Trust +1 · Delivery −1'],
  ['Delivery +1 · Trust −1', 'Trust +1 · Delivery −1'],
  ['A critic can’t undermine verified minutes.', 'Trust +1 · A leak could still cost you support.'],
];
const index = (n, size) => (Number.isInteger(n) && n >= 0 && n < size ? n : null);
const flag = (mask, i) => Number(!!(mask & (1 << i)));
const host = { pip: 'Pip', byte: 'Byte', vesper: 'Vesper', bramble: 'Bramble' };
export function impact(key) {
  const [work, trust, risk] = effects[key];
  const part = (name, n) => (n ? name + (n > 0 ? ' +' : ' −') + Math.abs(n) : '');
  return [part('Delivery', work), part('Trust', trust), risk ? 'Misconduct +1' : '']
    .filter(Boolean)
    .join(' · ');
}

// A cycle is three weeks, then the board. Arrival and real time never advance it.
// Rebuild the ladder from signed choices. Saved ranks cannot skip a review.
export class Tenure extends CityRoute {
  constructor(city, towers, data) {
    super();
    this.city = city;
    this.towers = towers;
    this.id = TENURE;
    this.reset();
    if (
      !city.career.done ||
      !data ||
      data.lead !== city.career.lead ||
      data.payroll !== city.career.ending.id
    )
      return;
    if (Array.isArray(data.archive)) {
      for (const item of data.archive) {
        this.restore(item);
        if (!this.done) return;
        this.archive();
      }
    }
    this.restore(data.current);
  }
  reset() {
    this.city.plots?.clear(appraisal);
    const wallet = this.city.wallet;
    if (wallet) wallet.previous += wallet.careerPay;
    this.records = [];
    this.executiveTerms = 0;
    this.begin();
  }
  begin() {
    this.pressure = new ReviewPressure(this.city, this.reviewNo);
    this.first = this.last = null;
    this.days = [0, 0, 0];
    this.filed = false;
    this.homeDay = false;
    this.openingPlan = 1;
    this.conduct = 0;
    this.absences = 0;
    this.custody = 0;
    this.hall = [null, null, null, null];
    this.help = 0;
    this.final = null;
    this.scene = null;
  }
  restore(item) {
    if (!item || typeof item !== 'object') return;
    this.first = index(item.first, 3);
    const choice = (i) => index(item.hall?.[i], 2);
    this.hall[0] = choice(0);
    const help = index(item.help, 16) ?? 0;
    if (this.first !== null) {
      this.homeDay = item.homeDay === true;
      this.openingPlan = validPlan(item.openingPlan) ? item.openingPlan : 1;
      this.hall[1] = choice(1);
      this.help = help & 3;
      if (
        Array.isArray(item.days) &&
        item.days.length === 3 &&
        this.costs.every((n, i) => index(item.days[i], n + 1) !== null) &&
        item.days[0] + item.days[1] + item.days[2] <= this.budget
      ) {
        this.days = [...item.days];
        this.filed = item.filed === true && this.left === 0;
      }
    }
    if (this.filed) {
      this.last = index(item.last, 3);
      this.hall[2] = choice(2);
    }
    if (this.last !== null) this.hall[3] = choice(3);
    this.help = help & ((1 << (this.chapter + 1)) - 1);
    if (this.chapter !== 3) return;
    this.pressure.restore(item.pressure, index(item.pitch, 2) !== null);
    if (index(item.pitch, 2) === null) return;
    const { ally, critic } = item;
    if (
      [ally, critic].some((id) => id !== null && !this.city.people.roster.has(id)) ||
      (ally !== null && ally === critic)
    )
      return;
    this.conduct = index(item.conduct, 3) ?? 0;
    this.absences = index(item.absences, 3) ?? 0;
    this.custody = index(item.custody, 3) ?? 0;
    this.final = this.verdict(item.pitch, ally, critic, signedGroups(this.city.people.roster, item.groups));
    if (this.final.fired && Number.isSafeInteger(item.gapCost) && item.gapCost > 0)
      this.final.gapCost = item.gapCost;
  }
  get inputs() {
    const { first, days, filed, last, hall, help } = this;
    const input = {
      first,
      days,
      filed,
      last,
      hall,
      help,
      homeDay: this.homeDay,
      openingPlan: this.openingPlan,
    };
    const pressure = this.pressure.snapshot();
    if (pressure) input.pressure = pressure;
    if (this.final) {
      const { pitch, ally, critic } = this.final;
      Object.assign(input, { pitch, ally, critic });
      if (this.final.groups) input.groups = this.final.groups;
      if (this.conduct) input.conduct = this.conduct;
      if (this.absences) input.absences = this.absences;
      if (this.custody) input.custody = this.custody;
      if (this.final.gapCost) input.gapCost = this.final.gapCost;
    }
    return input;
  }
  snapshot() {
    if (!this.city.career.done) return;
    return {
      lead: this.city.career.lead,
      payroll: this.city.career.ending.id,
      archive: this.records.map((r) => r.inputs),
      current: this.inputs,
    };
  }
  get previous() {
    return this.records.at(-1);
  }
  get rate() {
    return this.previous?.pay.next || salary[this.rank];
  }
  get rank() {
    return this.previous ? (this.previous.fired ? 0 : this.previous.to) : this.city.career.lead ? 2 : 1;
  }
  get warning() {
    return !!this.previous?.warning;
  }
  get role() {
    if (this.final?.fired) return 'Dismissed';
    return ranks[this.final?.to ?? this.rank];
  }
  get nextRole() {
    return this.rank === top ? 'Renewal' : ranks[this.rank + 1];
  }
  get project() {
    const terms = this.executiveTerms;
    if (this.rank === top && terms % 3 !== 2)
      return boardProjects[(terms - Math.floor(terms / 3)) % boardProjects.length];
    return projects[this.records.length % projects.length];
  }
  get title() {
    return this.project.name;
  }
  get chapter() {
    return this.last !== null ? 3 : this.filed ? 2 : this.first !== null ? 1 : 0;
  }
  get done() {
    return !!this.final;
  }
  get board() {
    return this.chapter === 1;
  }
  get reviewNo() {
    return this.records.length + 1;
  }
  get weekNo() {
    return 3 * this.records.length + Math.min(3, this.chapter + 1);
  }
  get assignment() {
    return this.project.weeks[this.chapter];
  }
  get site() {
    return this.towers[this.assignment?.site ?? 4];
  }
  get destination() {
    return this.done ? null : this.site;
  }
  get headline() {
    return this.final?.label ?? this.assignment?.title ?? 'Performance appraisal';
  }
  get hostName() {
    return host[this.assignment?.actor ?? 'bramble'];
  }
  get week() {
    return {
      day: this.site.id,
      name:
        this.chapter === 3
          ? 'Review ' + this.reviewNo
          : 'Week ' + this.weekNo + ' · ' + (this.chapter + 1) + '/3',
      page: this.done ? 'won' : 'choice',
      helped: !!flag(this.help, this.chapter),
      persistent: !!this.city.storage,
      answers: [],
    };
  }
  get nextTitle() {
    if (!this.done) return this.week.name + ' · ' + this.headline;
    return this.final.fired
      ? 'Take a new job as Analyst'
      : 'Start week ' + (this.weekNo + 1) + ' · ' + this.role;
  }
  get hint() {
    if (this.done) return this.final.reason;
    return (
      this.headline +
      ' · ' +
      this.site.building +
      ' · L' +
      this.site.floor +
      '. ' +
      (this.week.helped
        ? this.coworkerHint
        : 'Ask ' +
          this.site.friend +
          ' at the ' +
          (this.site.side < 0 ? 'left' : 'right') +
          ' desk. ' +
          this.coworkerHint)
    );
  }
  get gossip() {
    if (this.done)
      return [
        this.final.label + '.',
        this.final.fired
          ? 'HR collected Miwl’s badge.'
          : this.final.warning
            ? 'They’ve given Miwl three weeks to turn this around.'
            : 'The board signed the decision this morning.',
      ];
    return [
      this.warning ? 'Miwl’s on a final warning.' : 'Miwl’s leading the new project. Did you hear?',
      this.chapter === 0 ? 'The board reviews everyone every three weeks.' : this.firstOption[2],
    ];
  }
  hallRecord(i) {
    return halls[i][this.hall[i] + 1] + ' · ' + hallResponses[i][this.hall[i]];
  }
  deskRecord(i) {
    return (
      this.towers[this.project.weeks[i]?.site ?? 4].friend +
      ' · ' +
      (i === 1 && this.homeDay ? 'Six days to assign with desk support and the home office.' : deskTips[i])
    );
  }
  get hallOffer() {
    const [line, ...replies] = halls[this.chapter];
    return { line, replies, responses: hallResponses[this.chapter] };
  }
  get coworkerHint() {
    if (this.board && this.homeDay) return 'I can help too. You have six days, including the home office.';
    return deskTips[this.chapter];
  }
  coworker(r) {
    if (this.done || r?.site !== this.site || this.city.job) return r?.site.tip;
    this.help |= 1 << this.chapter;
    this.refresh();
    return this.coworkerHint;
  }
  checkIn(person) {
    const r = this.city.office;
    if (r?.upper && r.friend === person.a && person.trust > 0) this.coworker(r);
  }
  get firstOption() {
    return this.project.weeks[0].options[this.first];
  }
  get lastOption() {
    return this.project.weeks[2].options[this.last];
  }
  get budget() {
    return 4 + flag(this.help, 1) + Number(this.homeDay);
  }
  get left() {
    return this.budget - this.days[0] - this.days[1] - this.days[2];
  }
  get costs() {
    // The first call changes how much work remains for the team.
    const emphasis = effects[this.firstOption[0]][0];
    return emphasis >= 2 ? [2, 3, 1] : emphasis <= 0 ? [3, 2, 1] : [2, 2, 2];
  }
  get covered() {
    return this.first !== null && this.days[2] === this.costs[2];
  }
  get sealed() {
    return this.hall[1] === 0 || this.covered || !!flag(this.help, 3) || this.hall[3] === 0;
  }
  get thresholds() {
    return {
      work: this.rank < 2 ? 4 : this.rank < 5 ? 5 : 6,
      trust: this.rank < 4 ? 4 : this.rank === 4 ? 5 : 6,
    };
  }
  get carry() {
    if (this.previous) return 0;
    return 1 - this.city.career.ending.id;
  }
  get groups() {
    return this.done
      ? this.final.groups
      : (this.city.plots?.signed(appraisal) ?? this.city.people.alliances.active);
  }
  get ally() {
    return this.city.people.roster.get(this.done ? this.final.ally : this.pressure.panel.friends[0]);
  }
  get critic() {
    return this.city.people.roster.get(this.done ? this.final.critic : this.pressure.panel.critics[0]);
  }
  get voices() {
    const voices = [];
    if (this.chapter !== 3 || this.done) return voices;
    if (this.ally)
      voices.push({ p: this.ally, kind: 'friend', line: 'I saw Miwl do the work.', effect: 'Trust +1' });
    if (this.critic)
      voices.push({
        p: this.critic,
        kind: 'gossip',
        enemy: 'Vesper',
        line: 'I sent the worst part.',
        effect: this.sealed ? 'Originals on file' : 'Trust −1',
      });
    return voices;
  }
  totals(ally, critic, pitch = null, groups = this.groups) {
    let work = flag(this.help, 0) + Number(pitch === 0) - Number(this.hall[1] === 1);
    let trust =
      this.carry +
      flag(this.help, 2) +
      Number(pitch === 1) +
      Number(this.hall[3] === 1) +
      Number(this.hall[1] === 1);
    if (this.openingPlan === 0) work--;
    if (this.openingPlan === 2) trust++;
    trust -= this.done ? this.absences : (this.city.clock?.penalty ?? this.absences);
    let risks = this.done ? this.conduct : (this.city.after?.pending ?? this.conduct);
    for (const option of [this.firstOption, this.lastOption]) {
      if (!option) continue;
      const [d, t, f] = effects[option[0]];
      work += d;
      trust += t;
      risks += f;
    }
    for (const i of [0, 2]) {
      const trade = this.hall[i] === null ? 0 : this.hall[i] === 0 ? 1 : -1;
      work += trade;
      trust -= trade;
    }
    if (this.first !== null) {
      work += this.planPoints(0) + Number(this.covered);
      trust += this.planPoints(1) + Number(this.covered);
    }
    trust += Number(ally !== null) - Number(critic !== null && !this.sealed);
    trust += influence(groups, this.sealed);
    return { work, trust, risks };
  }
  planPoints(i) {
    return this.days[i] === this.costs[i] ? 3 : this.days[i] > 0 ? 1 : 0;
  }
  get score() {
    return this.final?.score ?? this.totals(this.ally?.id ?? null, this.critic?.id ?? null);
  }
  get rules() {
    return (
      (this.rank === top ? 'Renewal' : 'Promotion') +
      ' needs both targets and no misconduct. Below 3 delivery or 1 trust means ' +
      (this.warning ? 'dismissal.' : this.rank ? 'demotion and a warning.' : 'a final warning.') +
      ' Two findings cost you the job.'
    );
  }
  verdict(pitch, ally, critic, groups = this.groups) {
    const score = this.totals(ally, critic, pitch, groups);
    const { work, trust, risks } = score;
    const from = this.rank;
    const failing = work < 3 || trust < 1;
    const fired = risks >= 2 || (failing && this.warning);
    const warning = !fired && failing;
    const excellent = !risks && work >= this.thresholds.work && trust >= this.thresholds.trust;
    const to = fired ? null : Math.max(0, Math.min(top, from + (excellent ? 1 : failing ? -1 : 0)));
    const low = work < 3 ? 'Delivery fell below 3.' : 'Team trust fell below 1.';
    let label, reason;
    if (fired) {
      label = 'Fired';
      reason =
        (risks >= 2 ? 'The audit confirmed two acts of misconduct.' : low + ' This was your final warning.') +
        ' Your badge is deactivated. A new Analyst contract is available.';
    } else if (failing) {
      label = from ? 'Demoted to ' + ranks[to] : 'Final warning';
      reason =
        low +
        ' Another poor review will cost you your job. Meet the minimums next time to clear the warning.';
    } else if (excellent) {
      label = from === top ? 'CEO mandate renewed' : 'Promoted to ' + ranks[to];
      reason =
        from === top
          ? 'The directors back another term. You still answer to the board.'
          : to === top
            ? 'The board has elected you CEO. The next decision belongs to you.'
            : 'You reached both targets with a clean record. ' +
              (to === 2 ? 'Vesper hands you the team.' : 'The board approved your promotion.');
    } else {
      label = from === top ? 'CEO under scrutiny' : 'Retained as ' + ranks[from];
      reason =
        (risks
          ? 'One misconduct finding blocked a clean review.'
          : work < this.thresholds.work
            ? 'Delivery fell short of ' + this.thresholds.work + '.'
            : 'Team trust fell short of ' + this.thresholds.trust + '.') +
        (this.warning ? ' Your warning is cleared.' : ' You keep your role.');
    }
    const workPlan = this.project.weeks[1].tasks
      .map((task, i) => task + ' ' + this.days[i] + '/' + this.costs[i])
      .join(' · ');
    const decisions = [
      this.firstOption[1],
      workPlan,
      this.lastOption[1],
      pitch ? 'Staff feedback' : 'Delivery log',
    ];
    const pay = compensation(this, { to, from, excellent, warning, fired, score });
    return {
      pay,
      conduct: this.conduct,
      absences: this.absences,
      custody: this.custody,
      label,
      reason,
      from,
      to,
      warning,
      fired,
      excellent,
      score,
      ally,
      critic,
      groups,
      sealed: this.sealed,
      pitch,
      decisions,
      ...(this.pressure.rows.length ? { pressure: this.pressure.rows } : {}),
      number: this.reviewNo,
      title: this.title,
    };
  }
  get opening() {
    if (this.warning) return 'Final warning. Another poor appraisal means dismissal.';
    if (this.previous?.fired) return 'A fresh badge. You’re starting over as an Analyst.';
    if (!this.previous) {
      const payroll = this.city.career.ending;
      return (
        payroll.title +
        ' · ' +
        (this.carry === 1
          ? 'Payroll earned you 1 trust.'
          : this.carry === -1
            ? 'Payroll cost you 1 trust.'
            : 'Payroll still divides the team.')
      );
    }
    const earlier = this.records.findLast((r) => r.title === this.title);
    if (earlier) return 'Last time you chose “' + earlier.decisions[2] + '”. ' + earlier.label + '.';
    if (this.rank === top) return 'The board will review your mandate in three weeks.';
    if (this.rank < 2) return 'Vesper still signs off on your work. Your team will remember this call.';
    return this.previous.label + '. Your team is looking to you for a decision.';
  }
  buildScene() {
    if (this.done)
      return {
        actor: 'bramble',
        title: this.final.label,
        quote: this.final.fired
          ? 'HR needs your badge, Miwl.'
          : this.final.to === top
            ? 'Miwl, the company is in your hands.'
            : this.final.warning
              ? 'We need to see a change in the next three weeks.'
              : 'The board has signed the decision.',
        detail: this.final.reason,
        options: [],
      };
    if (this.chapter === 3) {
      return {
        actor: 'bramble',
        title: 'Make your case',
        quote: 'What should go on the record?',
        detail: this.lastOption[2],
        options: [
          ['Show the delivery log', 'Delivery +1'],
          ['Share staff feedback', 'Trust +1'],
        ],
      };
    }
    const scene = this.assignment;
    const mid = this.project.weeks[1];
    const detail = [this.opening, this.firstOption?.[2], this.covered ? mid.covered : mid.missed][
      this.chapter
    ];
    return {
      ...scene,
      detail,
      quote: scene.quote.replace(
        'four days',
        this.budget === 6 ? 'six days' : this.budget === 5 ? 'five days' : 'four days',
      ),
      options:
        scene.options?.map(([key, text, , pledge]) => [
          text,
          impact(key) + (pledge ? ' · Give ' + pledge.share * 100 + '% of bonus' : ''),
        ]) ?? [],
    };
  }
  get talk() {
    return (this.scene ??= this.buildScene());
  }
  get dialogue() {
    const r = this.city.office;
    return r?.seated && !r.sideOffer && !this.city.job && r.site === this.site && (!this.done || r.celebrate)
      ? this.talk
      : null;
  }
  adjust(task, delta) {
    if (
      !this.board ||
      !this.dialogue ||
      index(task, 3) === null ||
      Math.abs(delta) !== 1 ||
      !Number.isInteger(delta)
    )
      return;
    if (delta > 0 ? !this.left || this.days[task] >= this.costs[task] : !this.days[task]) return;
    this.days[task] += delta;
    this.saveDraft();
  }
  undo() {
    if (!this.board || !this.dialogue) return;
    this.days.fill(0);
    this.saveDraft();
  }
  saveDraft() {
    this.refresh();
    this.city.events.push(['click']);
    this.city.save();
  }
  submit() {
    if (!this.board || !this.dialogue || this.left) return;
    this.filed = true;
    this.advance();
  }
  respond(i) {
    if (index(i, 3) === null || !this.dialogue?.options[i]) return;
    if (this.chapter === 3) {
      this.pressure.settle();
      this.conduct = this.city.after.pending;
      this.absences = this.city.clock.penalty;
      this.custody = this.city.clock.custody;
      this.city.clock.custody = 0;
      this.final = this.verdict(i, this.ally?.id ?? null, this.critic?.id ?? null);
      this.city.after.pending = 0;
      this.city.clock.penalty = 0;
      if (this.final.fired) {
        this.city.clock.off = true;
        this.final.gapCost = this.city.wallet.bills.post(2 * week, 'Job search');
      }
      this.city.office.celebrate = true;
      this.refresh();
      const { excellent, fired, warning } = this.final;
      this.city.events.push([excellent ? 'win' : fired || warning ? 'hit' : 'ding']);
      this.city.save();
      return;
    }
    const [, trust, risks] = effects[this.assignment.options[i][0]];
    this.city.people.projectChoice(this.site.id, risks ? -1 : Math.sign(trust));
    if (this.chapter === 0) {
      this.first = i;
      this.homeDay = this.city.wallet.home;
      this.openingPlan = this.city.wallet.bills.plan;
    } else this.last = i;
    this.advance();
  }
  archive() {
    if (this.rank === top) this.executiveTerms++;
    this.records.push({ ...this.final, inputs: this.inputs });
    this.begin();
  }
  next() {
    const m = this.city;
    if (!this.done || m.story !== this || m.job || m.transition || m.office?.ride || m.people.current)
      return false;
    this.archive();
    m.plots.clear(appraisal);
    this.advance();
    return true;
  }
  advance() {
    const m = this.city;
    m.leaveSeat(false);
    m.pin = null;
    m.life.resetEncounter();
    this.pressure.plan();
    this.refresh();
    if (this.chapter) m.employment?.payday(this.rate, 4);
    const cost = this.chapter ? m.wallet.bills.post(week, 'Workweek') : 0;
    const pay = this.chapter
      ? 'Pay +' +
        money(m.wallet.salary) +
        ' · Bills ' +
        money(cost) +
        ' · ' +
        (m.wallet.overdue ? money(m.wallet.overdue) + ' overdue · ' : '')
      : this.week.name + ' · ';
    m.message(pay + this.site.building + ' · L' + this.site.floor, this.chapter ? 'ding' : 'start');
    m.save();
  }
  refresh() {
    this.scene = null;
    const { work, trust, risks } = this.score;
    const topic = [
      this.role,
      this.headline,
      this.done ? (this.final.fired ? 'Out' : this.role) : 'W' + this.weekNo,
      this.done
        ? 'Review ' + this.reviewNo
        : this.chapter === 3
          ? 'Appraisal'
          : 'Review in ' + (3 - this.chapter) + ' wk',
      null,
      [
        ['Delivery', work + ' / ' + this.thresholds.work],
        ['Trust', trust + ' / ' + this.thresholds.trust],
        ['Misconduct', risks + ' / 2'],
      ],
    ];
    for (const r of this.city.rooms) {
      const here = r.site === this.site;
      r.speaker = here ? this.talk.actor : null;
      r.briefing = here ? topic : undefined;
    }
    this.city.dirty = true;
  }
  enter(r) {
    r.sideOffer = false;
    r.celebrate = !!(r.seated && this.done && r.site === this.site);
    if (r.site === this.site && !this.city.job) r.returning = false;
  }
  indoor() {
    return false;
  }
  tick() {}
}
