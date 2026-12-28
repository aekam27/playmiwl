import { OfficeDay } from './office-day.mjs';
import { names, signedGroups, influence } from './alliances.mjs';

// A shift runs through midnight until the last shuttle at 4 AM. Wall time
// never enters the save. Payroll and bills keep their own milestone ledger.
const start = 450,
  cutoff = 1680,
  sunset = 1080;
export const meetings = [
  { at: 540, title: 'Team stand-up', contact: 15 },
  { at: 660, title: 'Project handover', contact: 16 },
];
const opening = {
  dinner: 1110,
  cocktail: 1200,
  cooler: 1200,
  dance: 1200,
  party: 1410,
  gossip: 1410,
  leak: 1410,
};
const duration = {
  dinner: 90,
  cocktail: 40,
  cooler: 25,
  dance: 60,
  party: 120,
  gossip: 35,
  leak: 35,
  chai: 20,
  spar: 15,
};
const count = (v, max = 1e8) => (Number.isSafeInteger(v) && v >= 0 && v <= max ? v : 0);
export function timeLabel(minutes) {
  const h = Math.floor(minutes / 60) % 24;
  return (h % 12 || 12) + ':' + String(Math.floor(minutes) % 60).padStart(2, '0') + (h < 12 ? ' AM' : ' PM');
}
const maskCount = (v) => (v & 1) + ((v >> 1) & 1);
const wakeAt = (minutes, drinks) =>
  Math.max(drinks >= 3 ? 735 : drinks === 2 ? 610 : start, Math.floor(minutes) + 7 * 60 - 1440);

export class Workday {
  constructor(city, towers, data) {
    this.city = city;
    this.towers = towers;
    this.day = count(data?.day) || 1;
    this.now = Math.max(start, count(data?.now, cutoff));
    this.drinks = count(data?.drinks, 20);
    this.attended = count(data?.attended, 3);
    this.statements = meetings.map((_, i) => {
      const record = data?.statements?.[i];
      const groups = signedGroups(city.people.roster, record?.groups);
      return groups && this.attended & (1 << i)
        ? {
            groups,
            host: city.people.roster.has(record.host) ? record.host : null,
            change: [-1, 1].includes(record.change) ? record.change : 0,
          }
        : null;
    });
    this.missed = count(data?.missed, 3) & ~this.attended;
    this.repaired = count(data?.repaired, 3) & this.missed;
    this.penalty = count(data?.penalty, 2);
    // Keep the most recent custody-related absence on the next review.
    // 1 = covered, 2 = followed up. It carries no extra point deduction.
    this.custody = count(data?.custody, 2);
    this.totalMissed = count(data?.totalMissed);
    this.streak = count(data?.streak);
    this.locked = Number.isInteger(data?.locked) && towers[data.locked] ? data.locked : null;
    this.woke = count(data?.woke, 825);
    this.lastDrinks = count(data?.lastDrinks, 20);
    this.bedtime = count(data?.bedtime, cutoff);
    this.report = !!data?.report;
    this.invited = !!data?.invited;
    this.inviter = city.people.roster.has(data?.inviter) ? data.inviter : null;
    this.off = !!data?.off || !city.wallet.employed;
    this.today = new OfficeDay(this, data?.today);
  }
  snapshot() {
    const {
      day,
      drinks,
      attended,
      missed,
      repaired,
      penalty,
      totalMissed,
      streak,
      locked,
      woke,
      lastDrinks,
      bedtime,
      report,
      invited,
      inviter,
      off,
    } = this;
    return {
      day,
      now: Math.floor(this.now),
      today: this.today.snapshot(),
      custody: this.custody,
      statements: this.statements,
      drinks,
      attended,
      missed,
      repaired,
      penalty,
      totalMissed,
      streak,
      locked,
      woke,
      lastDrinks,
      bedtime,
      report,
      invited,
      inviter,
      off,
    };
  }
  get hour() {
    return (this.now / 60) % 24;
  }
  get label() {
    return timeLabel(this.now);
  }
  get period() {
    return this.periodAt(this.now);
  }
  periodAt(minutes) {
    const h = (minutes / 60) % 24;
    return h < 5
      ? 'Late night'
      : h < 8
        ? 'Sunrise'
        : h < 12
          ? 'Morning'
          : h < 17
            ? 'Afternoon'
            : h < 19
              ? 'Sunset'
              : 'Night';
  }
  get site() {
    return this.towers[this.locked] ?? this.city.story.site ?? this.towers[0];
  }
  get pending() {
    return this.off || !this.city.wallet.employed ? 0 : 3 & ~(this.attended | this.missed);
  }
  get next() {
    return this.pending & 1 ? meetings[0] : this.pending & 2 ? meetings[1] : null;
  }
  host(i) {
    const { roster } = this.city.people;
    const base = 32 * this.site.id;
    const host = roster.get(base + meetings[i].contact);
    if (!host.fired && !host.demoted) return host;
    const local = [base + 19 + i, base + 13 + i, base + 21 + i].map((id) => roster.get(id));
    return local.find((p) => !p.fired && !p.demoted) ?? roster.get(base + 23);
  }
  recordedHost(i) {
    return this.city.people.roster.get(this.statements[i]?.host) ?? this.host(i);
  }
  get atOffice() {
    return this.city.office?.site === this.site;
  }
  get wake() {
    return wakeAt(this.now, this.drinks);
  }
  get tired() {
    if (this.today.prep.coffee) return 0;
    return this.lastDrinks >= 2 && this.woke ? Math.max(0, 1 - (this.now - this.woke) / 45) : 0;
  }
  get socialDay() {
    return this.city.wallet.bills.days + this.day - 1;
  }
  get closing() {
    return this.now >= cutoff;
  }
  get canSkip() {
    const m = this.city;
    return (
      !m.job &&
      !m.routine?.locked &&
      !m.desk?.active &&
      !m.lunch?.active &&
      !m.story.race &&
      !m.transition &&
      !m.people.current &&
      !m.after.game &&
      m.mode === 'walk' &&
      !m.roof &&
      !m.office?.ride &&
      !m.office?.seated &&
      !m.office?.presenting &&
      !m.story.inHearing &&
      !m.story.floor
    );
  }
  get canSleep() {
    return this.now >= sunset && this.canSkip;
  }
  get canJoin() {
    return this.canSkip && this.atOffice && !!this.pending;
  }
  get makeup() {
    return this.missed & ~this.repaired;
  }
  get friend() {
    return this.city.people.roster.get(this.inviter) ?? this.city.people.friend ?? this.city.after.guest;
  }
  get wakeRisk() {
    if (!this.city.wallet.employed) return '';
    const n = meetings.filter((slot) => this.wake >= slot.at + 30).length;
    return n === 2
      ? 'Both meetings at risk'
      : n === 1
        ? 'Stand-up at risk'
        : this.wake >= 540
          ? 'Tight commute'
          : 'On time';
  }
  preview(kind) {
    const begins = Math.max(this.now, opening[kind] ?? 0);
    const end = Math.min(cutoff, begins + (duration[kind] ?? 0));
    const drinks = Math.min(20, this.drinks + Number(kind === 'cocktail'));
    return { begins, end, drinks, wake: wakeAt(end, drinks) };
  }
  // Commit the elapsed time with the purchase so quitting a scene cannot
  // undo just the drinks. The entire rhythm round has a single time cost.
  outing(kind) {
    const { end, drinks } = this.preview(kind);
    if (kind === 'party' || kind === 'dinner' || kind === 'dance') this.today.night = kind;
    this.drinks = drinks;
    this.advance(end, false);
  }
  lock() {
    this.locked = this.site.id;
  }
  invite(announce) {
    if (this.invited) return;
    this.inviter = this.friend.id;
    this.invited = true;
    if (announce)
      this.city.message(
        this.friend.first + ' · “Off the Clock at eight? Bring your dancing shoes.”  ·  Tap the clock',
        'ding',
      );
  }
  mark(i) {
    const flag = 1 << i;
    if (!(this.pending & flag)) return;
    this.attended |= flag;
    this.today.recaps[i] = this.today.context;
    const m = this.city,
      groups = m.plots.dailyStatement();
    if (!groups) return;
    const host = this.host(i);
    const delta = influence(groups);
    const member = groups.defend.includes(host.id) || groups.oppose.includes(host.id);
    const change = delta && !member ? m.after.trust(host, delta) : 0;
    this.statements[i] = { groups, change, host: host.id };
  }
  statement(i) {
    const r = this.statements[i];
    if (!r) return '';
    const { groups: g, change } = r,
      roster = this.city.people.roster;
    return [
      g.defend.length &&
        names(roster, g.defend) + (i ? ' confirm your handover.' : ' show who did the work.'),
      g.exposed
        ? names(roster, g.exposed.ids) + ' lost their objection when Miwl showed both records.'
        : g.oppose.length &&
          names(roster, g.oppose) + (i ? ' dispute your figures.' : ' back Vesper’s account.'),
      change && this.recordedHost(i).first + ' · Trust ' + (change > 0 ? '+1' : '−1'),
    ]
      .filter(Boolean)
      .join(' ');
  }
  meetingMessage(i) {
    return [this.city.rideTalk?.atMeeting(this.host(i)), this.statement(i)].filter(Boolean).join(' ') || null;
  }
  advance(to, announce = true) {
    if (to <= this.now) return;
    const was = this.now;
    this.now = Math.min(cutoff, to);
    if (Math.floor(was) === Math.floor(this.now)) return;
    if (this.pending)
      for (const [i, slot] of meetings.entries()) {
        const flag = 1 << i;
        if (!(this.pending & flag)) continue;
        if (this.now >= slot.at && this.atOffice && !this.city.job && !this.city.after.game) {
          this.lock();
          this.mark(i);
          if (announce) {
            const recap = this.today.line(i) || 'Attended at ' + this.site.building;
            this.city.message(this.meetingMessage(i) ?? slot.title + ' · ' + recap, 'ding');
          }
        } else if (this.now >= slot.at + 30) {
          this.lock();
          this.missed |= flag;
          this.totalMissed++;
          this.penalty = Math.min(2, this.penalty + 1);
          const host = this.host(i);
          this.city.after.trust(host, -1);
          const msg = 'Missed ' + slot.title + ' · ' + host.first + ' had to cover for you.';
          if (announce) this.city.message(msg, 'hit');
        } else if (announce && was < slot.at && this.now >= slot.at) {
          this.city.message(slot.title + ' at ' + this.site.building + ' · 30 min left', 'ding');
        }
      }
    if (was < sunset && this.now >= sunset) this.invite(announce);
    this.city.dirty = true;
  }
  attend(i) {
    const flag = 1 << i;
    if (!this.canJoin || !(flag & this.pending) || meetings[i] !== this.next) return false;
    this.lock();
    this.advance(Math.max(this.now, meetings[i].at), false);
    this.mark(i);
    this.advance(this.now + 20, false);
    this.city.save();
    return true;
  }
  // A proper story meeting at the table also counts as an in-person morning.
  boardroom() {
    if (!this.pending || !this.atOffice || this.city.job || !this.city.office?.seated) return;
    this.lock();
    for (let i = 0; i < meetings.length; i++) this.mark(i);
    this.advance(Math.max(this.now, 680), false);
    this.city.dirty = true;
  }
  followUp() {
    if (!this.atOffice || !this.makeup || !this.canSkip) return false;
    const i = this.makeup & 1 ? 0 : 1;
    this.repaired |= 1 << i;
    if (this.custody && this.today.held & (1 << i) && !(this.today.held & this.makeup)) this.custody = 2;
    this.city.after.trust(this.host(i), 1);
    this.penalty = Math.max(0, this.penalty - 1);
    this.advance(this.now + 45, false);
    this.city.save();
    return true;
  }
  evening() {
    if (!this.canSkip || this.now >= sunset) return false;
    this.advance(sunset, false);
    this.city.save();
    return true;
  }
  commute() {
    const m = this.city,
      b = this.site;
    if (!m.after.canTravel) return false;
    const spot = [0, 1, -1, 2, -2, 4, -4]
      .map((dx) => ({ x: b.x + dx, z: b.z - 3.15 }))
      .find((q) => !m.blocked(q, 0.5, 0, null, false));
    if (!m.after.transfer(spot, false)) return false;
    this.today.route = 'shuttle';
    this.advance(this.now + 10, false);
    m.pin = b;
    m.save();
    return true;
  }
  sleep() {
    if (!this.canSleep) return false;
    const m = this.city;
    // Step out of the office before catching the shuttle home.
    if (m.office) {
      m.office.returning = false;
      m.office = null;
    }
    m.after.outcome = null;
    if (this.attended === 3) this.streak++;
    else if (!this.off) this.streak = 0;
    const wake = this.wake;
    this.lastDrinks = this.drinks;
    this.bedtime = Math.floor(this.now);
    m.people.fallout.endDay(this.day);
    this.day++;
    this.now = start;
    this.woke = wake;
    this.drinks = 0;
    this.locked = this.inviter = null;
    this.attended = this.missed = this.repaired = 0;
    this.statements = [null, null];
    this.today = new OfficeDay(this, { previous: this.today.night });
    this.invited = false;
    this.report = true;
    this.off = !m.wallet.employed;
    m.after.invite = m.after.covered = false;
    m.pool?.reset();
    m.routine.settle();
    this.advance(wake, false);
    if (this.missed) {
      this.lock();
      const record =
        'Day ' +
        this.day +
        ' · Woke at ' +
        this.label +
        '. ' +
        meetings
          .filter((_, i) => this.missed & (1 << i))
          .map((slot) => 'Missed ' + slot.title)
          .join(' · ') +
        ' at ' +
        this.site.building +
        '.';
      m.after.note(record);
    } else m.save();
    return true;
  }
  tick(dt) {
    const m = this.city;
    if (
      this.report ||
      m.desk?.active ||
      m.lunch?.active ||
      m.people.current ||
      m.office?.seated ||
      m.office?.presenting ||
      m.story.race ||
      m.story.inHearing ||
      m.story.floor
    )
      return;
    if (this.now < cutoff) {
      this.advance(this.now + dt);
      if (this.closing && !this.canSleep)
        m.message('Last shuttle · Finish your trip and get back on foot to head home.');
    }
    if (this.closing && this.canSleep) this.sleep();
  }
  get missedCount() {
    return maskCount(this.missed);
  }
}
