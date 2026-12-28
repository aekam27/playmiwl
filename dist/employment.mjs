import { isHearing } from './boardroom.mjs';
import { Venture } from './venture.mjs';
import { integration, clients } from './venture-stories.mjs';
import { CityRoute } from './city-route.mjs';
import { salary, money } from './wallet.mjs';
import { ranks } from './tenure.mjs';
import { week } from './bills.mjs';
import { firms, positions, pitches, offers, rates, STARTUP, assignment } from './companies.mjs';

export const EMPLOYMENT = 6;
const valid = (x, n) => Number.isInteger(x) && x >= 0 && x < n;
const wage = (base, premium) => Math.round((base * (100 + premium)) / 100);
const bounded = (n) => Math.max(0, Math.min(6, n));
const choice = (i) => valid(i, 3);

// The contract log is part of the city save. Only the decisions and the facts
// at signing are persisted. Replaying it derives rates, payouts and staffing
// without repeating any relationship changes, expenses or calendar ticks.
export class Employment extends CityRoute {
  constructor(city, towers, data) {
    super();
    this.city = city;
    this.towers = towers;
    this.id = EMPLOYMENT;
    this.firm = 0;
    this.venture = null;
    this.events = [];
    this.history = [];
    this.team = [];
    this.alumni = new Map();
    this.earned = 0;
    this.outlay = 0;
    this.premiums = [0, 0, 0, 0];
    this.asked = new Set();
    this.level = 0;
    this.turn = 0;
    this.totalWeeks = 0;
    this.homeStory = 0;
    this.lastReview = null;
    this.resetCycle();
    if (data?.v === 1 && Array.isArray(data.events))
      for (const event of data.events) {
        if (!this.record(event)) break;
      }
    this.awaiting = !!data?.awaiting && !!this.lastPay && !this.venture?.meeting;
    this.help = !!data?.help && this.away;
    this.hall = [choice(data?.reply) && data.reply < 2 ? data.reply : null];
  }
  resetCycle() {
    this.awaiting = false;
    this.points = 0;
    this.trust = 0;
    this.warning = false;
    this.fired = false;
    this.draw = null;
    this.lastPay = null;
    this.lastReview = null;
    this.help = false;
    this.hall = [null];
    this.visitors = null;
  }
  snapshot() {
    if (!this.events.length) return;
    return { v: 1, events: this.events, help: this.help, reply: this.hall[0], awaiting: this.awaiting };
  }
  get away() {
    return !!this.firm;
  }
  get founder() {
    return this.firm === STARTUP;
  }
  get employer() {
    return firms[this.firm];
  }
  get title() {
    return this.employer.name;
  }
  get displaced() {
    return !!this.venture?.board.ousted;
  }
  get role() {
    if (this.displaced) return 'Ousted founder';
    return !this.away
      ? this.city.wallet.baseRole
      : this.founder
        ? this.venture.acquired
          ? 'Group CEO'
          : this.venture.round
            ? 'Founder & CEO'
            : 'Founder'
        : this.fired
          ? 'Dismissed'
          : ranks[this.level];
  }
  get rank() {
    if (this.away) return this.founder || this.fired ? 0 : this.level;
    return Math.max(0, ranks.indexOf(this.city.wallet.baseRole));
  }
  get base() {
    return this.away ? salary[this.level] : this.city.wallet.baseSalary;
  }
  get salary() {
    if (this.displaced) return 0;
    if (this.founder) return this.draw ?? this.retainer;
    if (this.away && this.fired) return 0;
    return wage(this.base, this.premiums[this.firm]);
  }
  get retainer() {
    return 12000 + this.team.length * 6000 - this.wages + (this.venture?.dividend ?? 0);
  }
  get wages() {
    return this.team.reduce((n, h) => n + h.pay, 0);
  }
  get leverage() {
    const m = this.city,
      s = m.firstShift.state,
      w = m.wallet;
    return Math.max(
      0,
      Math.min(
        6,
        Number(!!s?.credit || !!m.firstShift.bonus) +
          Number(!!s?.proof || !!m.firstShift.street?.proof) +
          Math.min(2, [...m.people.known.values()].filter((p) => !p.fired && p.trust >= 2).length) +
          w.projectCount +
          Number(m.review.done) +
          Number(this.totalWeeks > 0) +
          Number(!!this.lastReview?.good) -
          Math.min(2, m.clock.penalty),
      ),
    );
  }
  get blocked() {
    const m = this.city;
    if (
      m.job ||
      m.story.race ||
      m.pool?.trip ||
      m.transition ||
      m.office?.ride ||
      m.mode !== 'walk' ||
      m.routine.busy
    )
      return 'Finish your trip or step out of your vehicle first.';
    if (m.story.inHearing || m.story.floor || m.people.current || m.after.game)
      return 'Finish the current interaction first.';
    return '';
  }
  get moveBlock() {
    return this.blocked || (this.venture?.meeting ? 'Finish your meeting under Growth first.' : '');
  }
  terms(to, i) {
    const stay = to === this.firm;
    if (!valid(to, firms.length) || !choice(i) || to === STARTUP || (!stay && !to)) return null;
    const plan = stay ? pitches : offers;
    const base = stay ? this.base : salary[this.rank];
    const rate = Math.min(60, (stay ? this.premiums[to] : 0) + rates[+!stay][i]);
    const blocked =
      this.moveBlock ||
      (stay && (!base || this.fired) ? 'You need a job to negotiate a raise.' : '') ||
      (this.asked.has(to)
        ? 'Next negotiation opens after a paid Nightjar milestone or your next company review.'
        : '') ||
      (stay && rate === this.premiums[to] ? 'You’re at the top of this salary band.' : '');
    const need = plan[i][1];
    return {
      name: plan[i][0],
      note: plan[i][2],
      amount: wage(base, rate),
      rate,
      need,
      ok: this.leverage >= need,
      blocked,
    };
  }
  // A move remembers the contacts left at that employer. The roster keeps its
  // original IDs so carpool conversations and loyalty still refer to them.
  sign(to, i = 0) {
    if (this.moveBlock || !valid(to, firms.length) || !choice(i) || (to === STARTUP && this.founder))
      return false;
    const stay = to === this.firm;
    const terms = stay || (to !== 0 && to !== STARTUP) ? this.terms(to, i) : null;
    if (terms?.blocked || (!terms && i !== 0)) return false;
    const m = this.city;
    const event = {
      kind: stay ? 'raise' : 'move',
      company: to,
      pick: i,
      level: this.rank,
      points: Math.max(0, this.leverage),
    };
    event.base = this.base;
    if (!stay) {
      event.contacts = [...m.people.known.keys()];
      event.path = this.away ? this.homeStory : m.activeStory;
    }
    if (!this.record(event)) return false;
    const signed = this.history.at(-1);
    if (!stay && signed.accepted) {
      if (m.office?.seated) m.leaveSeat(false);
      m.clock.locked = null;
      m.clock.off = !m.wallet.employed;
      m.switchStory(this.away ? EMPLOYMENT : m.route(this.homeStory) ? this.homeStory : 0);
    }
    m.events.push([signed.accepted ? 'win' : 'hit']);
    m.save();
    return signed;
  }
  // Nightjar base pay is still derived from the signed story records. Apply
  // the negotiated difference only to future cheques, never to past ones.
  payday(base, reason) {
    if (this.away || (!this.events.length && !this.premiums[0])) return;
    this.record({ kind: 'pay', base, reason });
  }
  candidates() {
    const m = this.city;
    return [...this.alumni]
      .filter(([id]) => !this.team.some((h) => h.id === id))
      .map(([id, from]) => {
        const p = m.people.roster.get(id);
        return { p, from, eligible: !p.fired && p.trust >= 2 };
      })
      .sort((a, b) => Number(b.eligible) - Number(a.eligible) || b.p.trust - a.p.trust);
  }
  hire(id, slot) {
    if (
      !this.founder ||
      this.displaced ||
      this.moveBlock ||
      !choice(slot) ||
      this.team.some((h) => h.slot === slot)
    )
      return false;
    const person = this.candidates().find((c) => c.p.id === id && c.eligible);
    if (!person) return false;
    const m = this.city;
    if (!this.record({ kind: 'hire', id, slot, trust: person.p.trust })) return false;
    // Reopening the company shouldn't allow farming trust with repeat offers.
    if (!this.events.slice(0, -1).some((e) => e.kind === 'hire' && e.id === id)) m.after.trust(person.p, 1);
    m.events.push(['win']);
    this.refresh();
    m.save();
    return true;
  }
  // Trust is fixed when the board is called. A close friend or two
  // coworkers can resist pressure. A staff member wins ties.
  get allies() {
    const hired = new Set(this.team.map((h) => h.id));
    return [...this.city.people.known.values()]
      .filter((p) => p.trust >= 2 && !p.fired)
      .sort((a, b) => b.trust - a.trust || Number(hired.has(b.id)) - Number(hired.has(a.id)) || a.id - b.id)
      .slice(0, 2)
      .map((p) => ({ id: p.id, trust: p.trust, name: p.first }));
  }
  get boardBrief() {
    const v = this.venture;
    return v && !v.meeting && !this.awaiting && v.board.required(v) ? v.board.brief(v, this.allies) : null;
  }
  // Appointments use the ordinary city objective, lift and boardroom.
  // A response cannot be submitted remotely from the management panel.
  manage(action, pick = 0) {
    const v = this.venture,
      m = this.city;
    if (!v || m.story !== this || this.blocked || (action === 'reply' && !this.dialogue)) return false;
    // Check the deadline on live bookings only. Older saves may contain
    // valid paid weeks and signed contracts beyond a new board deadline.
    if (v.board.required(v) && ['pitch', 'buy', 'client'].includes(action)) return false;
    const event = { kind: 'venture', action, pick };
    if (isHearing(action)) event.allies = this.allies.map(({ id, trust }) => ({ id, trust }));
    if (!this.record(event)) return false;
    if (action === 'reply' && v.meeting.kind === 'board' && v.meeting.opening === 1 && !v.meeting.result) {
      m.after.trust(m.people.roster.get(v.meeting.allies[0].id), 1);
    }
    const result = v.meeting?.result;
    if (action !== 'reply') {
      this.awaiting = false;
      m.clock.locked = null;
      m.pin = null;
      m.life.resetEncounter();
      if (m.office) {
        if (m.office.site !== this.site && m.office.seated) m.leaveSeat(false);
        m.office.returning = m.office.site !== this.site;
        m.office.sideOffer = false;
      }
    }
    m.events.push([result ? (result.ok ? 'win' : 'hit') : 'ding']);
    this.refresh();
    m.save();
    return true;
  }
  record(e) {
    if (!e || typeof e !== 'object') return false;
    const { kind, company: to, pick: i } = e;
    const m = this.city;
    let row;
    if (this.venture?.meeting && kind !== 'venture') return false;
    if (kind === 'move' || kind === 'raise') {
      const stay = kind === 'raise';
      if (
        !valid(to, firms.length) ||
        !valid(e.level, ranks.length) ||
        !choice(i) ||
        !valid(e.points, 7) ||
        stay !== (to === this.firm) ||
        (stay && (this.founder || this.fired))
      )
        return false;
      if (!Number.isSafeInteger(e.base) || e.base < 0 || e.base > salary.at(-1) * 1.2) return false;
      const special = !stay && (to === 0 || to === STARTUP);
      if ((!special && this.asked.has(to)) || (special && i !== 0)) return false;
      if (
        !stay &&
        (!Array.isArray(e.contacts) ||
          !valid(e.path, EMPLOYMENT) ||
          e.contacts.some((id) => !m.people.roster.has(id)))
      )
        return false;
      const approved = special || e.points >= (stay ? pitches : offers)[i][1];
      if (!special) this.asked.add(to);
      const previous = this.firm;
      if (approved) {
        if (!stay) {
          if (!this.founder)
            for (const id of e.contacts) if (!this.alumni.has(id)) this.alumni.set(id, previous);
          this.team = [];
          this.firm = to;
          this.venture = this.founder ? new Venture(previous) : null;
          this.level = e.level;
          this.homeStory = e.path;
          this.turn = 0;
          this.resetCycle();
        }
        if (!special) this.premiums[to] = Math.min(60, (stay ? this.premiums[to] : 0) + rates[+!stay][i]);
      }
      const result = approved
        ? stay
          ? 'Raise approved'
          : to === STARTUP
            ? 'Founded Last Bus'
            : to === 0
              ? 'Rejoined Nightjar Labs'
              : 'Joined ' + firms[to].name
        : stay
          ? 'Raise declined'
          : 'Offer withdrawn';
      row = { kind, title: result, company: to, accepted: approved, previous };
      if (approved && to !== STARTUP && to !== 0) row.rate = this.salary;
      if (approved && stay && to === 0 && Number.isInteger(e.base)) row.rate = wage(e.base, this.premiums[0]);
    } else if (kind === 'pay') {
      if (this.away || !Number.isSafeInteger(e.base) || e.base <= 0 || e.base > 156000 || !valid(e.reason, 5))
        return false;
      const amount = wage(e.base, this.premiums[0]) - e.base;
      this.earned += amount;
      this.asked.clear();
      row = {
        kind,
        title:
          ['Shuttle week', 'Friday Deploy', 'The Stolen Demo', 'Payroll', 'Workweek'][e.reason] +
          ' · negotiated pay',
        amount,
        company: 0,
      };
    } else if (kind === 'hire') {
      if (
        !this.founder ||
        this.displaced ||
        !this.alumni.has(e.id) ||
        !choice(e.slot) ||
        !valid(e.trust, 5) ||
        e.trust < 2 ||
        this.team.some((h) => h.id === e.id || h.slot === e.slot)
      )
        return false;
      const pay = e.trust >= 3 ? 8000 : 10000;
      const p = m.people.roster.get(e.id);
      this.team.push({ id: e.id, slot: e.slot, pay, from: this.alumni.get(e.id) });
      this.draw = null;
      this.visitors = null;
      row = { kind, title: p.name + ' joined · ' + positions[e.slot], company: STARTUP };
    } else if (kind === 'venture') {
      if (!this.venture) return false;
      let allies;
      if (isHearing(e.action)) {
        if (
          !Array.isArray(e.allies) ||
          e.allies.length > 2 ||
          e.allies.some((a) => !m.people.roster.has(a?.id) || !valid(a.trust, 5) || a.trust < 2) ||
          new Set(e.allies.map((a) => a.id)).size !== e.allies.length
        )
          return false;
        allies = e.allies.map(({ id, trust }) => ({ id, trust, name: m.people.roster.get(id).first }));
      }
      const outcome = this.venture.act(e.action, i, this.team, allies);
      if (!outcome) return false;
      row = { ...outcome, kind, company: STARTUP, week: this.turn + 1 };
    } else if (kind === 'work') {
      if (
        !this.away ||
        this.displaced ||
        this.fired ||
        !choice(i) ||
        !valid(e.absent, 3) ||
        !valid(e.conduct, 3) ||
        !valid(e.help, 3) ||
        !valid(e.support, 4)
      )
        return false;
      row = this.settle(e);
    } else return false;
    row.firmName = firms[row.company].name;
    if (!row.internal) this.history.push(row);
    this.events.push(e);
    return true;
  }
  get task() {
    if (this.venture?.acquired)
      return integration[(this.turn - this.venture.acquired.week) % integration.length];
    return assignment(this.firm, this.turn);
  }
  get lead() {
    return this.team.find((h) => h.slot === this.task.skill);
  }
  get support() {
    if (!this.founder) return Number(!!this.city.people.friend);
    return this.team.filter((h) => this.city.people.roster.get(h.id).trust >= 2).length;
  }
  project(i, stats) {
    const [title, detail, delivery, morale] = this.task.choices[i];
    const work = delivery + Number(stats.help > 0);
    const trust = morale + Number(stats.help > 1) + Number(stats.support > 0) - stats.absent;
    const receipts = this.founder
      ? 12000 +
        delivery * 4500 +
        this.team.length * 6000 +
        (this.lead ? 12000 : 0) +
        stats.support * 1200 +
        stats.help * 1200
      : 0;
    return { title, detail, work, trust, receipts };
  }
  get context() {
    const m = this.city;
    return {
      absent: Math.min(2, m.clock.penalty),
      conduct: Math.min(2, m.after.pending),
      help: +this.help + Number(this.hall[0] === 1),
      support: this.support,
    };
  }
  settle(e) {
    const { title, work, trust, receipts } = this.project(e.pick, e);
    const before = this.salary,
      founder = this.founder;
    this.points += work;
    this.trust += trust;
    this.totalWeeks++;
    this.turn++;
    const row = {
      kind: 'work',
      company: this.firm,
      title,
      week: this.turn,
      work,
      trust,
      receipts,
      wages: this.wages,
      team: this.team.map((h) => ({ ...h })),
      bonus: 0,
    };
    if (this.turn % 3 === 0) {
      const good = this.points >= 6 && this.trust >= 4 && !e.conduct,
        bad = this.points < 3 || this.trust < 0 || e.conduct >= 2;
      this.asked.clear();
      if (founder) {
        row.label = good ? 'Contract expanded' : bad ? 'Lost a client' : 'Contract renewed';
        row.bonus = good ? 12000 : bad ? -6000 : 0;
      } else if (bad && (this.warning || e.conduct >= 2)) {
        this.fired = true;
        row.label = 'Fired';
      } else if (bad) {
        row.label = this.level === 0 ? 'Final warning' : 'Demoted';
        this.level = bounded(this.level - 1);
      } else if (good) {
        row.bonus = before;
        row.label = this.level === 6 ? 'CEO renewed' : 'Promoted';
        this.level = bounded(this.level + 1);
      } else row.label = 'Retained';
      this.warning = bad;
      row.review = { good, label: row.label, work: this.points, trust: this.trust, bonus: row.bonus };
      this.lastReview = row.review;
      this.points = this.trust = 0;
    }
    if (founder) {
      row.business = this.venture.settle(row);
      if (row.business.lost) row.label = 'Lost ' + row.business.lost;
      else if (row.bonus < 0) row.label = 'Service penalty';
      if (row.review) row.review.label = row.label;
    }
    const earned = founder ? receipts + row.business.dividend : before;
    row.amount = earned + row.bonus - row.wages - (row.pledge ?? 0);
    this.earned += earned + Math.max(0, row.bonus);
    this.outlay += row.wages + Math.max(0, -row.bonus) + (row.pledge ?? 0);
    this.draw = founder ? earned - row.wages : null;
    row.next = this.salary;
    row.before = before;
    this.help = false;
    this.hall = [null];
    this.lastPay = row;
    return row;
  }

  get chapter() {
    return 0;
  }
  get phase() {
    return 3;
  }
  get site() {
    return this.towers[this.venture?.site ?? this.employer.site ?? 0];
  }
  get destination() {
    return this.site;
  }
  get headline() {
    if (this.venture?.meeting) return this.venture.headline;
    const brief = this.boardBrief;
    if (brief) return brief.title;
    return this.fired ? 'Find a new job' : this.awaiting ? 'Week ' + this.turn + ' paid' : this.task.title;
  }
  get hostName() {
    return (
      this.venture?.meeting?.host ??
      this.boardBrief?.host ??
      (this.venture?.acquired ? this.venture.opponent.voice : this.employer.client)
    );
  }
  get hint() {
    return this.fired
      ? 'Open Job offers in your wallet.'
      : (this.venture?.meeting?.name ?? this.title) +
          ' · ' +
          this.site.building +
          ' · L' +
          this.site.floor +
          '. Take the chair in the meeting room.';
  }
  get week() {
    return {
      day: this.site.id,
      name: this.title + ' · W' + (this.turn + (this.awaiting ? 0 : 1)),
      page: 'choice',
      helped: this.help,
      persistent: !!this.city.storage,
      answers: [],
      journal: [],
    };
  }
  get hallOffer() {
    return {
      line: 'We could skip the handover. What could possibly go wrong?',
      replies: ['Take the shortcut', 'Get a second opinion'],
      responses: ['No handover this week.', 'The second check is in. Delivery gets a boost.'],
    };
  }
  get coworkerHint() {
    return 'I checked the client numbers. Delivery +1.';
  }
  coworker(r) {
    if (r.site !== this.site || this.awaiting) return r.site.tip;
    this.help = true;
    this.refresh();
    return this.coworkerHint;
  }
  get gossip() {
    if (this.displaced)
      return ['Vesper changed the Wi-Fi password.', 'Pip saved a copy of the original vote.'];
    if (this.venture?.board.pending)
      return ['Why is Vesper meeting our investors?', 'I saw his name on a CEO badge.'];
    if (this.venture?.board.last?.recall)
      return ['Miwl got the company back.', 'Pip’s printer deserves a raise.'];
    if (this.venture?.acquired)
      return ['Remember when Miwl handed in his badge?', 'Now he owns ' + this.venture.rival.name + '.'];
    if (this.venture?.count)
      return [
        'We’re bidding against ' + this.venture.rival.name + '.',
        'Miwl took ' + this.venture.count + ' routes already.',
      ];
    return this.founder
      ? ['Miwl used to take the last shuttle.', 'Now he signs our paycheques.']
      : ['The new hire came from Nightjar Labs.', 'I heard they negotiated the offer.'];
  }
  get voices() {
    if (this.awaiting || !this.founder) return [];
    const meeting = this.venture.meeting;
    if (meeting) {
      if (isHearing(meeting.kind)) {
        const voice = this.venture.board.voice(meeting);
        return voice
          ? [{ ...voice, kind: 'friend', p: this.city.people.roster.get(voice.id), board: true }]
          : [];
      }
      if (meeting.result || meeting.kind !== 'client') return [];
      const client = clients[meeting.id],
        lead = this.team.find((h) => h.slot === client.skill);
      return lead
        ? [
            {
              p: this.city.people.roster.get(lead.id),
              kind: 'friend',
              line: client.need + '. I can handle that.',
              effect: positions[lead.slot] + ' · +2 bid points',
            },
          ]
        : [];
    }
    if (this.boardBrief) return [];
    return this.team.map((h) => {
      const p = this.city.people.roster.get(h.id);
      return {
        p,
        kind: 'friend',
        line:
          p.trust < 2
            ? 'We need to talk about the hours.'
            : h === this.lead
              ? 'Leave this part to me. We did it together before.'
              : 'I’ve got your back on this one.',
        effect:
          positions[h.slot] +
          ' · ' +
          money(h.pay) +
          ' / week' +
          (h === this.lead ? ' · +₹12,000 contract' : ''),
      };
    });
  }
  get lounge() {
    const m = this.city;
    if (!this.founder || m.office?.site.id !== this.venture.home || !this.team.length) return null;
    const here = this.team.filter((h) => !m.pool.away(h.id));
    if (!here.length) return null;
    const key = here.map((h) => h.id).join('-') + '/' + this.turn + '/' + this.venture.home;
    if (key !== this.visitors?.key) {
      const guests = here.slice(0, 2).map((h, i) => {
        const p = m.people.roster.get(h.id);
        return {
          x: i ? 6.1 : 4.95,
          z: i ? 5.2 : 6.1,
          staffId: p.id,
          seated: true,
          name: p.name,
          style: p.style,
          whisper:
            p.trust < 2
              ? 'We need a proper weekend off.'
              : i
                ? 'I still have my old coffee mug.'
                : 'First we shared a desk. Now we run Last Bus.',
        };
      });
      if (guests.length === 1) guests.push(m.life.floors[this.venture.home].colleagues[1]);
      this.visitors = { key, guests };
    }
    return this.visitors.guests;
  }
  get talk() {
    if (this.venture?.meeting) return this.venture.talk(this.team);
    const brief = this.boardBrief;
    if (brief) return brief;
    const actor = this.venture?.acquired ? this.venture.opponent.actor : this.employer.actor;
    if (this.awaiting || this.fired) {
      const r = this.lastPay;
      return {
        actor,
        title: r.label ?? 'Week ' + this.turn + ' paid',
        quote: this.fired
          ? 'Your badge has been turned off. Your contacts and payslips are still yours.'
          : this.founder
            ? r.business.lost
              ? this.venture.rival.name + ' took the account. We can bid to win it back.'
              : this.venture.acquired
                ? 'The two teams made payroll together.'
                : 'The team is paid. Check Growth for the next route or pitch.'
            : 'Payroll has cleared. Your next brief is waiting.',
        detail:
          (this.founder ? money(r.receipts) + ' sales − ' + money(r.wages) + ' wages. ' : '') +
          (r.business?.weekly
            ? money(r.business.dividend) + ' dividend · ' + money(r.business.retained) + ' retained. '
            : '') +
          (r.pledge ? 'Driver pledge −' + money(r.pledge) + '. ' : '') +
          (r.bonus ? 'Review ' + money(r.bonus) + '. ' : '') +
          money(r.amount) +
          ' earned before bills. ' +
          (this.fired ? 'Choose Job offers to work again.' : this.role + ' · ' + money(r.next) + ' / week.'),
        options: [
          [
            this.fired
              ? 'Leave the meeting'
              : this.venture?.board.required(this.venture)
                ? 'Prepare for the vote'
                : 'Start week ' + (this.turn + 1),
            this.fired
              ? 'Open Job offers from the wallet.'
              : this.venture?.board.pending
                ? this.venture.board.warning(this.venture) + ' · Open Growth for details.'
                : this.task.title,
          ],
        ],
      };
    }
    const a = this.task;
    const next = (this.turn % 3) + 1;
    return {
      actor,
      title: a.title,
      quote: a.quote,
      detail:
        (this.founder
          ? positions[a.skill] +
            (this.venture.acquired ? ' · Integration · ' : ' contract · ') +
            money(this.wages) +
            ' team wages. '
          : this.role + ' · ' + money(this.salary) + ' / week. ') +
        (this.venture?.board.pledge ? 'Driver pledge −' + money(this.venture.board.pledge) + '. ' : '') +
        'Week ' +
        next +
        '/3 · Delivery ' +
        this.points +
        '/6 · Trust ' +
        this.trust +
        '/4.' +
        (this.warning ? (this.founder ? ' Service at risk.' : ' Final warning.') : ''),
      options: a.choices.map((_, i) => {
        const x = this.project(i, this.context);
        return [
          x.title,
          x.detail +
            ' ' +
            (this.founder
              ? money(x.receipts - this.wages + this.venture.dividend - this.venture.board.pledge) + ' net · '
              : '') +
            'Delivery +' +
            x.work +
            ' · Trust ' +
            (x.trust >= 0 ? '+' : '') +
            x.trust,
        ];
      }),
    };
  }
  get dialogue() {
    const r = this.city.office;
    return r?.seated && !r.sideOffer && !this.city.job && r.site === this.site ? this.talk : null;
  }
  respond(i) {
    const m = this.city;
    if (m.story !== this || !this.dialogue || !choice(i)) return false;
    if (this.venture?.meeting) {
      if (this.venture.meeting.result) return i === 0 && this.manage('leave');
      return this.manage('reply', i);
    }
    if (this.awaiting || this.fired) {
      if (i !== 0) return false;
      this.awaiting = false;
      m.leaveSeat(false);
      m.office.returning = this.fired;
      m.life.resetEncounter();
      this.refresh();
      m.save();
      return true;
    }
    if (this.boardBrief) return i === 0 && this.manage(this.venture.board.kind);
    const mood = this.task.choices[i][3];
    if (!this.record({ kind: 'work', pick: i, ...this.context })) return false;
    this.awaiting = true;
    m.wallet.bills.post(week, this.founder ? 'Last Bus' : 'Company week');
    m.clock.penalty = 0;
    m.clock.custody = 0;
    if (this.turn % 3 === 0) m.after.pending = 0;
    if (this.fired) {
      m.clock.off = true;
      m.wallet.bills.post(week * 2, 'Job search');
    }
    for (const hire of this.team) m.after.trust(m.people.roster.get(hire.id), Math.sign(mood));
    m.events.push([this.fired ? 'hit' : 'ding']);
    this.refresh();
    m.save();
    return true;
  }
  enter(r) {
    r.sideOffer = false;
    if (r.site === this.site && !this.city.job) r.returning = false;
  }
  indoor() {
    return false;
  }
  tick() {}
  refresh() {
    if (this.city.story !== this || !this.away) return;
    const topic = [
      this.title,
      this.headline,
      this.role,
      this.week.name,
      null,
      [
        ['Delivery', this.points + ' / 6'],
        ['Trust', this.trust + ' / 4'],
        [this.founder ? 'Team' : 'Salary', this.founder ? String(this.team.length) : money(this.salary)],
      ],
    ];
    const v = this.venture;
    if (v && (v.meeting || v.acquired || v.count)) {
      topic[0] = v.meeting?.host ?? (v.acquired ? v.rival.name : 'Last Bus');
      topic[2] = this.displaced ? 'Vesper · CEO' : v.acquired ? 'Group CEO' : (v.meeting?.name ?? v.stage);
      topic[5] = [
        ['Routes', v.count + ' / ' + clients.length],
        ['Weekly', money(v.weekly)],
        ['Cash', money(v.bank)],
      ];
    }
    const brief = this.boardBrief;
    if (v && (brief || isHearing(v.meeting?.kind))) {
      topic[0] = v.meeting?.host ?? brief.host;
      topic[2] = 'Last Bus · Board';
      topic[5] = [
        ['Ownership', v.stake / 100 + '%'],
        ['Majority', '3 / 5'],
        ['CEO', this.displaced ? 'Vesper' : 'Miwl'],
      ];
    }
    for (const room of this.city.rooms) {
      const here = room.site === this.site;
      room.speaker = here
        ? (v?.meeting?.actor ?? brief?.actor ?? (v?.acquired ? v.opponent.actor : this.employer.actor))
        : null;
      room.briefing = here ? topic : undefined;
    }
    this.city.dirty = true;
  }
}
