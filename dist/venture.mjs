import { Board, isHearing, controlTerms } from './boardroom.mjs';
import { firms, STARTUP } from './companies.mjs';
import { money } from './wallet.mjs';
import { clients, rivals, rounds } from './venture-stories.mjs';

const valid = (i, n) => Number.isInteger(i) && i >= 0 && i < n;
const cap = (value, max) => Math.max(0, Math.min(max, value));
const sum = (values) => values.reduce((total, x) => total + x, 0);
const ticket = [15, 25];
const stages = ['First route', 'Local operator', 'City network', 'Market leader'];
export const pct = (basis) => basis / 100 + '%';

// Everything below is derived from the signed employment events. No account
// balances, offer prices or investor decisions are read from the save.
export class Venture {
  constructor(previous) {
    this.previous = previous;
    this.board = new Board();
    this.rival = firms[previous];
    this.opponent = rivals[previous];
    this.bank = 0;
    this.stake = 10000;
    this.raised = 0;
    this.round = 0;
    this.weeks = 0;
    this.rep = 0;
    this.fees = clients.map(() => 0);
    this.misses = clients.map(() => 0);
    this.lastBid = this.lastPitch = -1;
    this.meeting = null;
    this.invitations = new Set();
    this.acquired = null;
    this.lastResult = null;
    this.version = 0;
  }
  get count() {
    return this.fees.filter(Boolean).length;
  }
  get stage() {
    return this.acquired ? 'Combined group' : stages[Math.min(this.count, 3)];
  }
  get weekly() {
    return sum(this.fees) + (this.acquired?.income ?? 0);
  }
  // One fifth of route income is distributed. The founder only receives
  // their share. Investor cheques and reserves can never fund personal bills.
  get dividend() {
    return Math.floor((this.weekly * this.stake) / 50000);
  }
  get retained() {
    return this.weekly - Math.floor(this.weekly / 5);
  }
  get investor() {
    return rounds[this.round];
  }
  get price() {
    return 395000 - this.count * 25000 - this.rep * 5000;
  }
  get mixedPrice() {
    return this.price - 60000;
  }
  get home() {
    return this.acquired ? (this.rival.site ?? 0) : firms[STARTUP].site;
  }
  get site() {
    return this.meeting?.site ?? (this.board.ousted ? this.board.description(this).site : this.home);
  }
  get roundBlock() {
    const r = this.investor;
    if (this.acquired) return 'Fundraising closed after the merger.';
    if (!r) return 'Both rounds are closed.';
    if (this.lastPitch === this.weeks) return 'Complete a paid week to pitch again.';
    const need = [];
    if (this.count < r.clients) need.push(r.clients === 1 ? 'one client' : r.clients + ' clients');
    if (this.weeks < r.weeks) need.push(r.weeks === 1 ? 'one paid week' : r.weeks + ' paid weeks');
    if (this.rep < r.rep) need.push('reputation ' + r.rep);
    return need.length ? 'Needs ' + need.join(' and ') + '.' : '';
  }
  get buyBlock() {
    if (this.acquired) return 'Already acquired.';
    if (this.count < 3 || this.weeks < 4 || this.rep < 2)
      return 'Win 3 routes, complete 4 paid weeks and reach reputation 2.';
    if (this.bank < this.mixedPrice)
      return 'Earn or raise another ' + money(this.mixedPrice - this.bank) + ' for the minimum bid.';
    return '';
  }
  clientBlock(id) {
    if (!valid(id, clients.length) || this.acquired || this.fees[id]) return 'Already signed.';
    if (this.lastBid === this.weeks) return 'Complete a paid week for another bid.';
    const need = id - 1;
    return this.count < need
      ? 'Win ' + need + (need === 1 ? ' other route' : ' other routes') + ' first.'
      : '';
  }
  // The incumbent protects its specialty and cuts prices as it loses share.
  contest(id, team) {
    const c = clients[id],
      lead = team.find((h) => h.slot === c.skill);
    const defence = Number(this.opponent.edge === c.skill && id >= 2) + Number(this.count >= 3);
    const target = c.target + defence;
    const bonus = this.rep + Number(!!lead) * 2 + this.misses[id];
    return {
      target,
      bonus,
      lead,
      defence,
      offers: c.bids.map((b) => ({ ...b, score: b.service + bonus, affordable: this.bank >= b.cost })),
    };
  }
  description(kind, id) {
    if (isHearing(kind)) return kind === this.board.kind && id === 0 ? this.board.description(this) : null;
    if (this.board.ousted) return null;
    if (kind === 'client' && !this.clientBlock(id)) {
      const c = clients[id];
      return { kind, id, name: c.name, actor: 'client-' + id, host: c.contact, site: firms[STARTUP].site };
    }
    if (kind === 'pitch' && !this.roundBlock) {
      const r = this.investor;
      return { kind, id: this.round, name: r.name + ' pitch', actor: r.actor, host: r.fund, site: r.site };
    }
    if (kind === 'buy' && !this.buyBlock) {
      return {
        kind,
        id: this.previous,
        name: 'Buy ' + this.rival.name,
        actor: this.opponent.actor,
        host: this.opponent.voice + ' · ' + this.rival.name,
        site: this.rival.site ?? 0,
      };
    }
    return null;
  }
  // In the 3D meeting room only. All other UI can schedule or leave a meeting.
  act(action, pick, team, allies) {
    const m = this.meeting;
    if (action === 'reply') {
      if (!m || m.result || !valid(pick, 3)) return null;
      if (isHearing(m.kind)) return this.board.reply(this, m, pick);
      if (m.kind === 'client') return this.bid(m.id, pick, team);
      if (m.kind === 'pitch') return this.pitch(m, pick);
      return this.buy(pick);
    }
    if (action === 'leave') {
      if (!m || (isHearing(m.kind) && m.step && !m.result)) return null;
      this.meeting = null;
      if (this.board.ousted) this.invitations.add(this.site);
      this.version++;
      if (m.kind === 'pitch' && !m.result && m.step > 0) {
        this.lastPitch = this.weeks;
        return { title: 'Pitch withdrawn', note: m.host + ' will meet again after a paid week.' };
      }
      return { internal: true };
    }
    if (m) return null;
    const slot = this.description(action, pick);
    if (!slot) return null;
    if (isHearing(action)) {
      if (!allies) return null;
      slot.allies = allies;
    }
    this.invitations.add(slot.site);
    this.meeting = { ...slot, step: 0, confidence: 0 };
    this.version++;
    return { internal: true };
  }
  finish(title, quote, note, ok = true) {
    this.version++;
    const result = { title, quote, note, ok };
    this.meeting.result = this.lastResult = result;
    return result;
  }
  bid(id, pick, team) {
    const c = clients[id],
      duel = this.contest(id, team),
      b = duel.offers[pick];
    if (!b.affordable) return null;
    this.lastBid = this.weeks;
    if (b.score < duel.target) {
      this.misses[id] = cap(this.misses[id] + 1, 3);
      return this.finish(
        this.rival.name + ' kept the route',
        'You missed the reason we called. Come back with a plan for the people riding the bus.',
        c.name +
          ' · ' +
          b.score +
          ' of ' +
          duel.target +
          ' points. No setup fee. Rematch bonus +' +
          this.misses[id] +
          '. Try again after a paid week.',
        false,
      );
    }
    this.bank -= b.cost;
    this.fees[id] = b.weekly;
    return this.finish(
      c.name + ' signed',
      'I’ve called ' + this.rival.name + '. They can send us their final invoice.',
      money(b.weekly) +
        '/week from the next payday.' +
        (b.cost ? ' Setup cost ' + money(b.cost) + '.' : '') +
        ' Last Bus now serves ' +
        this.count +
        ' of ' +
        clients.length +
        ' routes.',
    );
  }
  get pitchBonus() {
    return Number(this.rep >= 2) + Number(this.count >= 3);
  }
  pitch(m, pick) {
    const r = this.investor;
    if (m.step < 2) {
      const answer = r.questions[m.step].answers[pick];
      m.confidence += answer[2];
      m.step++;
      this.version++;
      if (m.step === 2) {
        this.lastPitch = this.weeks;
        if (m.confidence + this.pitchBonus < r.target)
          return this.finish(
            'The fund passed',
            'Great energy, Miwl. I need to see what customers pay and how you’ll keep them.',
            'Conviction ' +
              (m.confidence + this.pitchBonus) +
              '/' +
              r.target +
              '. Keep your equity. Deliver another week before trying again.',
            false,
          );
      }
      return { internal: true };
    }
    if (pick === 2)
      return this.finish(
        'Declined the term sheet',
        'The best time to raise money is when you can say no.',
        'No cash or shares changed hands. Revisit the offer after another paid week.',
      );
    const amount = r.offers[pick];
    this.bank += amount;
    this.raised += amount;
    this.stake = this.afterSale(ticket[pick]);
    this.round++;
    this.board.fund(this);
    return this.finish(
      r.name + ' funded',
      'The wire is through. We’ll be on the next board call. Yes, even the one at 7 AM.',
      r.fund +
        ' invested ' +
        money(amount) +
        ' for ' +
        ticket[pick] +
        '%. You own ' +
        pct(this.stake) +
        '. Vote due after paid week ' +
        this.board.deadline +
        '. Check Growth.',
    );
  }
  afterSale(percent) {
    return Math.round((this.stake * (100 - percent)) / 100);
  }
  buy(pick) {
    if (pick === 2)
      return this.finish(
        'Talks paused',
        'I’ll keep the board seat warm.',
        'No funds moved. Reopen talks when you’re ready.',
      );
    const cost = pick === 0 ? this.price : this.mixedPrice;
    if (cost > this.bank) return null;
    const organisation = this.rival.name;
    this.bank -= cost;
    if (pick === 1) this.stake = this.afterSale(10);
    this.acquired = {
      week: this.weeks,
      price: cost,
      shares: pick === 1 ? 10 : 0,
      income: 30000,
      won: this.count,
    };
    this.fees = this.fees.map((fee) => fee || 8000);
    return this.finish(
      'You bought ' + organisation,
      'Last time you were here, I signed your exit form. Today you sign for the whole company.',
      money(cost) +
        ' paid. You own ' +
        pct(this.stake) +
        ' of Last Bus. All five routes and ' +
        organisation +
        '’s operations now bring in ' +
        money(this.weekly) +
        '/week. Lead the integration here.',
    );
  }
  // Paid weeks settle existing contracts first. A lost account stops paying
  // next week. Replaying old founder work with no bids doesn't mint money.
  settle(row) {
    const weekly = this.weekly,
      dividend = this.dividend,
      retained = this.retained;
    this.bank += retained;
    this.weeks++;
    row.pledge = this.board.pledge;
    this.board.pledge = 0;
    const good = row.work >= 2 && row.trust >= 1;
    this.rep = cap(this.rep + (good ? 1 : row.work === 0 || row.trust < 0 ? -1 : 0), 5);
    let lost = '';
    if (row.bonus < 0 && this.count && !this.acquired) {
      const id = this.fees.indexOf(Math.max(...this.fees));
      lost = clients[id].name;
      this.fees[id] = 0;
      this.lastResult = {
        title: lost + ' left',
        note: this.rival.name + ' won the renewal. Bid again to win it back.',
        ok: false,
      };
    }
    return { weekly, dividend, retained, lost, bank: this.bank };
  }
  get headline() {
    const m = this.meeting;
    return (
      m.result?.title ??
      (m.kind === 'pitch' ? (rounds[m.id].questions[m.step]?.title ?? 'The term sheet') : m.name)
    );
  }
  talk(team) {
    const m = this.meeting,
      r = m.result;
    const base = { actor: m.actor, host: m.host, title: this.headline };
    if (r)
      return {
        ...base,
        quote: r.quote,
        detail: r.note,
        options: [
          [
            this.board.ousted
              ? this.board.proof
                ? 'Return to HQ'
                : 'Find Pip at Harbour Hall'
              : 'Back to business',
            this.board.ousted
              ? 'Follow the marker. Your shares and team are intact.'
              : this.acquired
                ? 'Lead the combined team.'
                : 'Return to the weekly contract at Southbank.',
          ],
        ],
      };
    if (isHearing(m.kind)) return { ...base, ...this.board.talk(this, m) };
    if (m.kind === 'client') {
      const c = clients[m.id],
        { target, bonus, offers } = this.contest(m.id, team);
      return {
        ...base,
        quote: c.quote,
        detail:
          this.rival.name +
          ' sets the bar at ' +
          target +
          ' points. ' +
          (bonus ? 'Your +' + bonus + ' is included. ' : '') +
          'Pay setup only if you win.',
        options: offers.map((b) => [
          b.name,
          b.score +
            (b.score === 1 ? ' pt · ' : ' pts · ') +
            money(b.weekly) +
            '/week' +
            (b.cost ? ' · Setup ' + money(b.cost) : '') +
            (b.affordable ? '' : ' · Short of cash'),
          !b.affordable,
        ]),
      };
    }
    if (m.kind === 'pitch') {
      const fund = rounds[m.id],
        q = fund.questions[m.step];
      if (q)
        return {
          ...base,
          quote: q.quote,
          detail:
            fund.name +
            ' · ' +
            (m.step + 1) +
            '/2 · Conviction ' +
            (m.confidence + this.pitchBonus) +
            '/' +
            fund.target +
            ' · ' +
            this.count +
            ' signed · ' +
            money(this.weekly) +
            '/week.',
          options: q.answers.map(([label, caption]) => [label, caption]),
        };
      return {
        ...base,
        quote: 'You have a deal. How much of Last Bus are you willing to sell?',
        detail:
          'Investors can force a CEO vote. You need 3 of 5. Ownership earns a seat at 60% and another at 75%.',
        options: [
          ...fund.offers.map((v, i) => [
            'Raise ' + money(v) + ' for ' + ticket[i] + '%',
            'Keep ' + controlTerms(this.afterSale(ticket[i])) + '.',
          ]),
          ['Pass for now', 'Keep ' + pct(this.stake) + '. No money changes hands.'],
        ],
      };
    }
    return {
      ...base,
      quote:
        'When you left, we had a farewell cake. I’m starting to think we should have offered you a raise.',
      detail:
        'Acquire ' +
        this.rival.name +
        ' and run both teams from here. Company cash ' +
        money(this.bank) +
        '. Signing is final.',
      options: [
        [
          'Buy for ' + money(this.price),
          this.bank >= this.price
            ? 'Cash only. Keep ' + controlTerms(this.stake) + '.'
            : 'Need ' + money(this.price - this.bank) + ' more.',
          this.bank < this.price,
        ],
        ['Pay ' + money(this.mixedPrice) + ' plus 10%', 'Keep ' + controlTerms(this.afterSale(10)) + '.'],
        ['Walk away', 'Keep bidding against your old team.'],
      ],
    };
  }
}
