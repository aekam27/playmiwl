import { meetings } from './workday.mjs';

// Each stolen excerpt refers to the same document as the original rumour.
// Keep the evidence with that incident even when the project changes.
const records = [
  {
    title: 'HR intake',
    copy: 'Witness · ██████. “That’s your name under there.”',
    original: 'Anonymous at source. Witness field locked before submission. No name received.',
    question: 'Did HR cover up my name?',
    answers: ['HR erased your name after filing.', 'The field was locked before I sent it.'],
    correct: 1,
    apology: 'I kept checking my phone for a call from HR. I should’ve asked you to sit down with me.',
    order: 'Tell them HR hid the name. Leave out the part about the field being locked.',
  },
  {
    title: 'Shift rota',
    copy: 'Draft 3 · Your shifts reassigned. “Miwl wants somebody loyal.”',
    original: 'Signed rota 4 · All your shifts retained. Draft 3 rejected by Scheduling.',
    question: 'Which rota are we working next week?',
    answers: ['The signed one keeps every shift.', 'I got them to approve draft 3.'],
    correct: 0,
    apology: 'I’d already called home about losing those hours. I took it out on you.',
    order: 'Use the draft. If they see the signed rota, we lose a signature.',
  },
  {
    title: 'Project review',
    copy: 'Team review · “…dead weight…”',
    original: '“Our second approval was dead weight. Thanks to the team for cutting it.”',
    question: 'What did you want off the project?',
    answers: ['The team that handled approvals.', 'One unnecessary approval step.'],
    correct: 1,
    apology: 'I heard those two words every time I walked past your desk. You actually thanked us.',
    order: 'Send just those two words. Crop the bit where Miwl gave the team credit.',
  },
  {
    title: 'Promotion panel',
    copy: 'Panel attendance · Your name missing. “Miwl pulled your nomination.”',
    original: 'Nomination received · Submitted by Miwl. Candidates do not attend the panel.',
    question: 'Why isn’t my name on that sheet?',
    answers: ['Only the panel members signed in.', 'Your nomination came in too late.'],
    correct: 0,
    apology: 'You put me up for promotion and I tried to sink yours. I owe you an apology.',
    order: 'Call the attendance list a shortlist. Keep the nomination receipt out of it.',
  },
];
export const rumourType = (e) => [0, 1, 2, 0, 3, 1, 3][e.groups.exposed.kind];
export const evidenceFor = (e) => records[rumourType(e)];
export const reception = { x: -4.6, z: 3.54 };
export const reunion = { x: 3.8, z: 3.54 };
const validScore = (n) => Number.isInteger(n) && Math.abs(n) <= 4;
export class Reconciliation {
  constructor(fallout) {
    this.fallout = fallout;
    this.tracked = null;
    this.visit = null;
  }
  get city() {
    return this.fallout.city;
  }
  person(id) {
    return this.fallout.people.roster.get(id);
  }
  // A new falling-out with the same person needs its own evidence.
  available(e) {
    return (
      !!e?.turned &&
      this.person(e.target)?.fired === false &&
      this.fallout.history.findLast((row) => row.target === e.target && row.turned) === e
    );
  }
  get active() {
    return this.available(this.tracked) ? this.tracked : null;
  }
  get reminder() {
    const last = this.fallout.history.at(-1);
    return this.active ?? (last?.turned && !last.repair && this.available(last) ? last : null);
  }
  get lobby() {
    const m = this.city,
      r = m.office;
    if (!this.tracked || !r || r.upper || r.seated || r.ride || m.job || m.story.race) return null;
    // Time-limited conversations get the sofa first.
    const pending = this.fallout.pending;
    if (pending && !pending.heard) return null;
    return this.active;
  }
  get sofa() {
    const e = this.lobby;
    if (e?.repair.stage !== 'found') return null;
    const m = this.city,
      site = m.office.site;
    if (this.visit?.entry !== e || this.visit.site !== site) {
      const seat = m.life.floors[site.id].colleagues[0],
        p = this.person(e.target);
      this.visit = {
        entry: e,
        site,
        seats: [
          {
            x: seat.x,
            z: seat.z,
            seated: true,
            staffId: p.id,
            name: p.name,
            style: p.style,
            private: true,
            whisper: 'You came. Can I see the original?',
            attentive: true,
          },
          { vacant: true },
        ],
      };
    }
    return this.visit.seats;
  }
  // Stay for the reply after the dialog closes. Clear the private seat
  // as soon as Miwl leaves, or another visitor needs it.
  get thankYou() {
    const m = this.city,
      r = m.office,
      v = this.visit;
    if (!v?.until) return null;
    if (
      r?.site !== v.site ||
      r.upper ||
      r.ride ||
      r.p.x < 0 ||
      m.time > v.until ||
      this.fallout.pending ||
      this.person(v.entry.target).fired
    ) {
      this.visit = null;
      return null;
    }
    return v.seats;
  }
  target(bySofa) {
    const e = this.lobby;
    if (!e) return null;
    const q = this.city.office.p;
    if (e.repair.stage === 'asked' && Math.hypot(q.x - reception.x, q.z - reception.z) < 2.2)
      return 'collect';
    return bySofa && this.sofa ? 'reconcile' : null;
  }
  get canTalk() {
    const m = this.city;
    return !m.job && !m.story.race && !m.office?.ride && (!m.office?.seated || m.story.week.page === 'won');
  }
  track(e, on = true) {
    if (
      !this.available(e) ||
      !this.canTalk ||
      (!on && e !== this.active) ||
      (e.repair && !['asked', 'found'].includes(e.repair.stage))
    )
      return false;
    if (this.tracked?.repair) this.tracked.repair.paused = true;
    e.repair ??= { stage: 'asked' };
    e.unread = false;
    e.repair.paused = !on;
    this.tracked = on ? e : null;
    this.visit = null;
    this.fallout.visitors = null;
    this.city.life.bubble = null;
    this.city.save();
    return true;
  }
  interact(at) {
    const m = this.city,
      e = this.active;
    if (!e || m.plots.target !== at || !['collect', 'reconcile'].includes(at)) return false;
    if (at === 'collect') e.repair.stage = 'found';
    m.office.p.vx = m.office.p.vz = 0;
    m.life.bubble = null;
    m.events.push(['ding'], ['inspectRepair', at]);
    m.save();
    return true;
  }
  show(e, answer) {
    const m = this.city;
    if (!e || e !== this.active || m.plots.target !== 'reconcile' || answer !== evidenceFor(e).correct)
      return false;
    const friend = this.person(e.target),
      a = this.fallout.people.alliances,
      before = friend.trust;
    const after = Math.max(2, before);
    e.repair = { stage: 'witness', before, after };
    this.tracked = null;
    this.visit.until = m.time + 7.7;
    this.visit.seats[0].whisper = 'I got it wrong. Let me stand up for you this time.';
    m.life.lastChat = null;
    // Withdraw the false objection. A willing former co-signer can return
    // without pulling anyone out of a newer alliance.
    const partner = e.groups.defend.find(
      (id) =>
        id !== e.target &&
        !this.person(id).fired &&
        this.person(id).trust >= 0 &&
        !a.circles.some((c) => c.ids.includes(id)),
    );
    const opposed = a.circles.some((c) => c.sign < 0 && c.ids.includes(e.target));
    const defending = a.circles.some((c) => c.sign > 0 && c.ids.includes(e.target));
    if (!defending && partner !== undefined) a.form([{ ids: [e.target, partner], sign: 1 }], 'meeting');
    else if (opposed) a.form([{ ids: [e.target], sign: 0 }], 'meeting');
    m.after.trust(friend, after - before);
    m.life.bubble = null;
    m.story.refresh();
    m.events.push(['win']);
    m.save();
    return true;
  }
  canTestify(e) {
    return e?.repair?.stage === 'witness' && this.available(e) && this.person(e.target).trust >= 2;
  }
  get witnesses() {
    return this.fallout.history.filter((e) => this.canTestify(e)).reverse();
  }
  venue(daily) {
    const m = this.city,
      r = m.office,
      s = m.story;
    if (daily) return m.clock.canJoin ? m.clock.next.title : null;
    if (
      !r?.seated ||
      m.job ||
      s.done ||
      s.week.page === 'won' ||
      m.plots.slot < 0 ||
      !s.dialogue ||
      (s === m.review && s.round !== 1)
    )
      return null;
    if (s === m.review || s === m.tenure) return 'Appraisal';
    return s === m.career ? 'Payroll review' : 'Project meeting';
  }
  // File separately from the original forgery. Only the person whose
  // instructions the witness supplied is subject to this decision.
  discipline(e) {
    const p = this.person(e.ally);
    const order = p.fired ? 'Already dismissed' : p.demoted ? 'Already demoted' : 'Demoted';
    if (!p.fired) p.demoted = true;
    e.repair.order = order;
  }
  report(e, daily = false) {
    const m = this.city,
      venue = this.venue(daily);
    if (!venue || !this.canTestify(e)) return false;
    Object.assign(e.repair, { stage: 'filed', day: m.clock.day, venue, at: this.fallout.history.length });
    this.discipline(e);
    this.fallout.people.alliances.form([{ ids: [e.ally], sign: 0 }], 'meeting');
    this.fallout.people.rank();
    m.story.refresh();
    m.events.push(['win']);
    if (daily) m.clock.attend(meetings.indexOf(m.clock.next));
    else m.save();
    return true;
  }
  restore(e, data, decisions, count) {
    if (!e.turned || !data || e.reply === 'proof' || e.after > 0 || e.before < e.after) return;
    const { stage, before, after, day, venue, at } = data;
    if (stage === 'asked' || stage === 'found') {
      e.repair = { stage, paused: data.paused === true };
      if (!e.repair.paused) this.tracked = e;
      return;
    }
    if (!['witness', 'filed'].includes(stage) || !validScore(before) || after !== Math.max(2, before)) return;
    e.repair = { stage: 'witness', before, after };
    if (
      stage !== 'filed' ||
      !Number.isSafeInteger(day) ||
      day < e.sent ||
      !['Project meeting', 'Appraisal', 'Payroll review', ...meetings.map((slot) => slot.title)].includes(
        venue,
      ) ||
      !Number.isInteger(at) ||
      at < this.fallout.history.length ||
      at > count
    )
      return;
    Object.assign(e.repair, { stage, day, venue, at });
    if (!decisions.has(at)) decisions.set(at, []);
    decisions.get(at).push(e);
  }
}
