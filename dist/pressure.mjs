// A review gets one round of approaches. The first panel hears two peers.
// Later boards have a single individual witness slot.
const tactics = [
  {
    boss: 'vesper',
    name: 'Vesper',
    type: 'Bribe',
    price: '₹25,000 spot bonus',
    finding: 'credited Vesper with the launch for ₹25,000.',
    offer: 'Put my name on the launch. I can get ₹25,000 into your next payslip.',
    doubt: 'My deposit is due on Friday. That would cover the whole thing.',
    help: 'Put their launch credit in writing',
    reply: 'The launch plan has my name on it now. Thanks for giving me credit.',
    loyal: 'Vesper offered me a bonus for changing the credits. I turned it down. Miwl led that launch.',
    turned: 'I took the bonus. I told the panel the launch was Vesper’s idea.',
  },
  {
    boss: 'byte',
    name: 'Byte',
    type: 'Threat',
    price: 'A cropped incident chat',
    finding: 'backed Byte’s cropped incident chat.',
    offer: 'Back Miwl and I’ll send HR that screenshot. The bit where you approved the outage.',
    doubt: 'I approved a test. He’s cropped out the word “sandbox”.',
    help: 'Send HR the full incident thread',
    reply: 'You sent HR the whole thread. They can see I only approved the test.',
    loyal: 'Byte threatened me with a cropped chat. I brought the whole thread. Miwl fixed the outage.',
    turned: 'Byte had a screenshot that could cost me my job. I gave him the version he wanted.',
  },
  {
    boss: 'bramble',
    name: 'Bramble',
    type: 'Threat',
    price: 'Every weekend on call',
    offer: 'Tell the board Miwl missed the handover. Unless you fancy working every weekend.',
    doubt: 'I look after my dad on Saturdays. I can’t lose that time.',
    help: 'Get the duty rota signed',
    reply: 'Scheduling confirmed my weekends are safe. Thank you for chasing that.',
    loyal: 'Bramble threatened to take my weekends. I’m still signing. Miwl made the handover.',
    turned: 'I couldn’t risk my weekends. I told the board Miwl left us without a handover.',
  },
  {
    boss: 'vesper',
    name: 'Vesper',
    type: 'Bribe',
    price: 'A fast track to team lead',
    offer: 'Give me the board’s vote and I’ll put you first in line for my next team lead role.',
    doubt: 'I’ve been waiting two years for that interview. He knows it.',
    help: 'Nominate them on their own merits',
    reply: 'You put me forward for an independent interview. That means a lot.',
    loyal: 'Vesper dangled a lead role. I’d rather earn it. Miwl has my vote.',
    turned: 'I was afraid I’d miss my chance. I traded my endorsement for an interview.',
  },
];
export const tactic = (row) => tactics[row.kind];
export const requiredTrust = (row) => (row.kind === 3 ? 4 : 3);
export const stands = (row) => row.trust + Number(row.backed) >= requiredTrust(row);
export const pressureSummary = (roster, row) => {
  const offer = tactic(row);
  return (
    roster.get(row.id).name +
    ' · ' +
    offer.name +
    ' · ' +
    offer.type +
    ' · Trust ' +
    (row.trust > 0 ? '+' : '') +
    row.trust +
    (row.backed ? ' +1 backup' : '') +
    ' · ' +
    (stands(row) ? 'Stood by Miwl' : row.again ? 'Betrayed Miwl again' : 'Switched sides')
  );
};
export class ReviewPressure {
  constructor(city, period) {
    this.city = city;
    this.period = period;
    this.rows = [];
    this.closed = false;
    this.seen = false;
    this.visit = null;
  }
  get active() {
    const s = this.city.story;
    return s?.pressure === this && !s.done && !this.closed && (this.period === 0 ? s.ready : s.chapter === 3);
  }
  get pending() {
    return this.active && this.rows.length > 0;
  }
  get backed() {
    return this.rows.find((row) => row.backed);
  }
  get count() {
    return this.period ? 1 : 2;
  }
  kind(i) {
    return (this.period + i) % tactics.length;
  }
  person(row) {
    return this.city.people.roster.get(row.id);
  }
  plan() {
    if (!this.active) return;
    const { panel, fallout } = this.city.people;
    // Once approached, a friend still has to decide even if the player
    // befriends someone else. Discharged staff cannot cast a vote.
    const keep = this.rows.filter((row) => !this.person(row).fired && !this.person(row).demoted);
    if (keep.length !== this.rows.length) {
      this.rows = keep;
      this.visit = null;
      this.city.dirty = true;
    }
    for (const id of panel.friends) {
      if (this.rows.length >= this.count) break;
      if (this.rows.some((r) => r.id === id)) continue;
      const kind = this.rows.some((r) => r.kind === this.kind(0)) ? this.kind(1) : this.kind(0);
      const again =
        fallout.history.some((e) => e.target === id && e.turned) ||
        this.city.tenure?.records.some((record) => record.pressure?.some((r) => r.id === id && !stands(r))) ||
        (this.period > 0 &&
          this.city.review.pressure.rows.some(
            (r) => r.id === id && this.city.review.pressure.closed && !stands(r),
          ));
      this.rows.push({ id, kind, again: !!again, backed: false });
      this.seen = false;
      this.city.dirty = true;
    }
  }
  preview(row) {
    return this.closed ? row : { ...row, trust: this.person(row).trust };
  }
  read() {
    if (!this.pending || this.seen) return;
    this.seen = true;
    this.react();
    this.city.save();
  }
  back(id) {
    if (!this.pending || this.backed) return false;
    const row = this.rows.find((r) => r.id === id);
    if (!row || this.person(row).fired || this.person(row).demoted) return false;
    row.backed = true;
    this.seen = true;
    this.react();
    this.city.events.push(['ding']);
    this.city.save();
    return true;
  }
  react() {
    const m = this.city;
    if (!this.visit || m.office?.site !== m.story.site || m.office.upper || m.office.p.x < 0.8) return;
    const [friend, rival] = this.visit;
    const row = this.rows.find((r) => r.id === friend.staffId);
    this.until = m.time + 8;
    friend.attentive = true;
    friend.private = true;
    friend.whisper = row.backed
      ? tactic(row).reply
      : stands(this.preview(row))
        ? 'You can count on me, Miwl.'
        : 'I need a minute to think.';
    rival.whisper = 'Miwl. I didn’t hear you come in.';
    rival.yaw = -1.15;
    m.life.lastChat = m.life.bubble = null;
  }
  // Capture live friendship exactly once, before the panel hears anyone.
  // Use the existing critic and ally rules instead of awarding a second vote.
  settle() {
    if (!this.active) return;
    this.plan();
    const m = this.city;
    this.rows = this.rows.map((row) => this.preview(row));
    this.closed = true;
    this.visit = null;
    if (!this.rows.length) return;
    const lost = this.rows.filter((row) => !stands(row));
    if (lost.length) {
      m.people.alliances.form([{ ids: lost.map((row) => row.id), sign: 0 }], 'meeting');
      for (const row of lost) {
        const p = this.person(row);
        m.after.trust(p, Math.min(-2 - p.trust, 0));
      }
    }
    m.people.rank();
    m.story.refresh();
    m.events.push([lost.length ? 'hit' : 'ding']);
    m.dirty = true;
  }
  // The people actually approached get their panel places, even when
  // more colleagues tie for the strongest friend or critic.
  get panel() {
    const current = this.city.people.panel;
    if (!this.closed || !this.rows.length) return current;
    if (this.lastPanel === current) return this.seats;
    const eligible = this.rows.filter((row) => !this.person(row).fired && !this.person(row).demoted);
    const seats = (positive) => {
      const ids = eligible.filter((r) => stands(r) === positive).map((r) => r.id);
      const rest = current[positive ? 'friends' : 'critics'].filter(
        (id) => !eligible.some((r) => r.id === id),
      );
      return ids.concat(rest).slice(0, 2);
    };
    this.lastPanel = current;
    return (this.seats = { friends: seats(true), critics: seats(false) });
  }
  finding(id) {
    const row = this.rows.find((r) => r.id === id);
    if (this.closed && row && !stands(row)) return tactic(row).finding;
  }
  testimony(id, positive) {
    if (!this.closed) return;
    const row = this.rows.find((r) => r.id === id);
    if (row && stands(row) === positive) return positive ? tactic(row).loyal : tactic(row).turned;
  }
  get sofa() {
    const m = this.city,
      r = m.office;
    if (!this.pending || !r || r.site !== m.story.site || r.upper || r.seated || r.ride || m.job) return null;
    if (this.seen) return this.until > m.time && r.p.x > 0.65 ? this.visit : null;
    if (!this.visit) {
      const row = this.rows.find((r) => !stands(this.preview(r))) ?? this.rows[0],
        p = this.person(row),
        t = tactic(row);
      this.visit = [
        { x: 4.95, z: 6.1, staffId: p.id, style: p.style, seated: true, name: p.name, whisper: t.doubt },
        { x: 6.65, z: 5.05, boss: t.boss, name: t.name, yaw: -1.85, steps: 0, motion: 0, whisper: t.offer },
      ];
    }
    return this.visit;
  }
  snapshot() {
    if (!this.rows.length && !this.closed) return;
    return { closed: this.closed, seen: this.seen, rows: this.rows.map((r) => ({ ...r })) };
  }
  restore(data, signed) {
    if (!Array.isArray(data?.rows) || data.rows.length > this.count || (signed && data.closed !== true))
      return;
    const rows = [];
    for (const r of data.rows) {
      if (
        !this.city.people.roster.has(r?.id) ||
        (!signed && !this.city.people.known.has(r.id)) ||
        ![this.kind(0), ...(this.count === 2 ? [this.kind(1)] : [])].includes(r.kind) ||
        rows.some((row) => row.id === r.id || row.kind === r.kind || (r.backed === true && row.backed))
      )
        return;
      const row = { id: r.id, kind: r.kind, again: r.again === true, backed: r.backed === true };
      if (data.closed === true) {
        if (!Number.isInteger(r.trust) || Math.abs(r.trust) > 4) return;
        row.trust = r.trust;
      }
      rows.push(row);
    }
    this.rows = rows;
    this.seen = data.seen === true;
    this.closed = data.closed === true;
  }
}
