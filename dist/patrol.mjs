import { Pursuit, trace } from './pursuit.mjs';
import { money } from './wallet.mjs';

// Harbour City's arcade rules. Dispatch races have their own closed course.
export const speedLimit = 110;
export const dailyLimit = 3;
const rules = {
  speed: { label: 'Speeding', warning: 'Slow down', fine: 500, grace: 2 },
  lane: { label: 'Wrong-way driving', short: 'Wrong way', warning: 'Keep right', fine: 750, grace: 1.4 },
  crash: { label: 'High-speed rear-end crash', short: 'Collision', fine: 1500 },
  drinks: {
    label: 'Driving after drinking',
    short: 'Drink-driving',
    warning: 'Stop and take a cab',
    fine: 3000,
    grace: 1.5,
  },
};
const valid = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0);
const nearest = (values, n) => values.reduce((d, v) => (Math.abs(n - v) < Math.abs(d) ? n - v : d), Infinity);

// The yellow divider marks the centre. Give turns, passing, parking and
// reversing room, and don't issue a ticket for straddling a lane marking.
function wrongWay(m, east, north) {
  const dx = nearest(east, m.p.x),
    dz = nearest(north, m.p.z);
  if (Math.abs(dx) < 11 && Math.abs(dz) < 11) return false;
  if (Math.abs(dx) > 1.35 && Math.abs(dx) < 7.4) return Math.sign(dx) * m.p.vz < -12;
  if (Math.abs(dz) > 1.35 && Math.abs(dz) < 7.4) return Math.sign(dz) * m.p.vx > 12;
  return false;
}

export class Patrol {
  constructor(city, data, east, north, station) {
    this.city = city;
    this.station = station;
    this.east = east;
    this.north = north;
    this.day = city.clock.day;
    this.tickets = data?.day === this.day ? valid(data.tickets) % dailyLimit : 0;
    this.arrests = valid(data?.arrests);
    this.bookFight = data?.bookFight === true;
    this.cited = data?.cited === true && !!city.ride;
    this.clear = 0;
    this.notice = null;
    this.path = [];
    this.chase =
      city.ride && !city.story.race && Object.hasOwn(rules, data?.chase?.code)
        ? Pursuit.resume(city, data.chase)
        : null;
    this.resetWarning();
  }
  snapshot() {
    const { day, tickets, arrests, bookFight, cited } = this;
    const chase = this.chase ? { ...this.chase, velocity: this.city.speed } : undefined;
    return { day, tickets, arrests, bookFight, cited, chase };
  }
  resetWarning() {
    this.warning = null;
    this.elapsed = 0;
  }
  tick(dt) {
    const m = this.city;
    if (this.day !== m.clock.day) {
      this.day = m.clock.day;
      this.tickets = 0;
      this.cited = false;
    }
    if (this.notice && (this.notice.time -= dt) <= 0) this.notice = null;
    if (!m.ride || m.story.race || m.transition) {
      this.resetWarning();
      this.chase = null;
      this.path.length = 0;
      this.cited = false;
      this.notice = null;
    }
  }
  get arrestRisk() {
    return this.chase?.code === 'drinks' || this.tickets + 1 >= dailyLimit;
  }
  get charge() {
    return rules[this.chase.code];
  }
  drive(dt, gas, rearEnd) {
    const m = this.city;
    if (!m.ride || m.transition || m.story.race) return;
    if (this.chase) {
      const outcome = this.chase.step(m, dt, gas);
      if (outcome) this.resolve(outcome);
      return;
    }
    trace(this.path, m.ride);
    const speed = Math.round(3.6 * Math.hypot(m.p.vx, m.p.vz));
    const code =
      m.clock.drinks && speed > 5
        ? 'drinks'
        : rearEnd && gas > 0
          ? 'crash'
          : speed > speedLimit
            ? 'speed'
            : gas > 0 && wrongWay(m, this.east, this.north)
              ? 'lane'
              : null;
    if (!code) {
      this.resetWarning();
      if ((this.clear += dt) >= 1) this.cited = false;
      return;
    }
    this.clear = 0;
    // One continuous offence gets one ticket, even through a reload.
    if (this.cited && code !== 'crash') return;
    const rule = rules[code];
    if (this.warning !== rule) {
      this.warning = rule;
      this.elapsed = 0;
    }
    this.elapsed += dt;
    if (this.elapsed < (rule.grace ?? 0)) return;
    this.resetWarning();
    this.chase = Pursuit.start(m, this.path, code, speed);
    if (!this.chase) return;
    this.path = [];
    this.notice = null;
    this.chase.pulling = !!m.parking;
    m.parking = m.launchAfterParking = false;
    m.dirty = true;
  }
  resolve(outcome) {
    const m = this.city,
      rule = this.charge;
    const { code, speed, fleeing } = this.chase;
    const arrest = fleeing || this.arrestRisk;
    this.chase = null;
    this.clear = 0;
    this.cited = true;
    if (outcome === 'escape') {
      m.clock.today.incident = 'escape';
      this.notice = { text: 'Lost the patrol', escape: true, time: 4 };
      m.after.note('Escaped the patrol · ' + rule.label + ' · No fine');
      return;
    }
    const violation = rule.label + (code === 'speed' ? ' · ' + speed + ' km/h' : '');
    const detail = fleeing
      ? (outcome === 'caught' ? 'Caught fleeing' : 'Surrendered after fleeing') + ' · ' + violation
      : violation;
    this.tickets++;
    const entry = m.after.file(detail, rule.fine, arrest);
    if (arrest) {
      const why = fleeing || code === 'drinks' ? detail : 'Third ticket today · ' + detail;
      this.book(why + ' · ' + money(rule.fine) + ' fine', fleeing);
    } else {
      m.clock.today.incident = 'stop';
      this.notice = { text: rule.label + ' · Paid ' + money(rule.fine), time: 4 };
      m.events.push(['hit']);
    }
    m.after.note(entry);
  }
  book(reason, fled = false) {
    const m = this.city,
      ride = m.ride,
      b = this.station;
    const missed = m.clock.totalMissed,
      start = m.clock.now;
    this.chase = null;
    this.path.length = 0;
    this.bookFight = this.cited = false;
    this.notice = null;
    this.resetWarning();
    this.arrests++;
    this.tickets = 0;
    m.office = null;
    m.pool.cancel(false);
    m.rideTalk.reset();
    m.routine.commuting = false;
    m.parking = m.launchAfterParking = m.turbo = m.braking = false;
    m.steer = m.roof = 0;
    m.mode = 'walk';
    // Release beside the impound bay. Never spawn in a parked ride.
    // Stay outside the Visit trigger so Ride works immediately after release.
    const curb = b.z - 8;
    if (ride) {
      for (const offset of [3, -3, 6, -6]) {
        const bay = { x: b.x + offset, z: curb, yaw: Math.PI };
        if (m.rideBlocked(bay, ride)) continue;
        Object.assign(ride, bay);
        break;
      }
    }
    const spots = ride ? [0, -2.6, 2.6].map((dx) => ({ x: b.x + dx, z: curb })) : [{ x: b.x, z: curb }];
    const release =
      spots.find((q) => !m.blocked(q, 0.5, 0, null, false)) ??
      [5, -5, 8, -8].map((dx) => ({ x: b.x + dx, z: curb })).find((q) => !m.blocked(q, 0.5, 0, null, false));
    m.after.transfer(release, false);
    const prior = m.clock.missed;
    m.clock.advance(start + 60, false);
    const { today } = m.clock;
    today.incident = fled ? 'caught' : 'custody';
    const lostSlots = m.clock.missed & ~prior;
    if (lostSlots) {
      today.held |= lostSlots;
      m.clock.custody = 1;
    }
    const lost = Math.round(m.clock.now - start);
    const count = m.clock.totalMissed - missed;
    const line =
      reason +
      ' · ' +
      lost +
      ' min in custody.' +
      (count ? ' You missed ' + count + (count === 1 ? ' meeting.' : ' meetings.') : '') +
      (ride ? ' Your ' + ride.type + ' is parked outside.' : '') +
      (m.clock.drinks ? ' Take the free shuttle in After hours until you sleep.' : '');
    m.after.outcome = { kind: 'custody', line };
    m.events.push(['hit']);
    m.dirty = true;
  }
}
