import { passengerStop, movePassengers } from './passenger-motion.mjs';
import { OfficeArrival } from './office-arrival.mjs';
import { venues } from './after-hours.mjs';
import { meetings } from './workday.mjs';

// Each address is a permanent stop on the waterfront. Neighbours can
// share a stop but keep their own seat and relationship history.
export const homes = [
  [39, 'Coral Row', 0xcc7053],
  [17, 'Lime Court', 0x177876],
  [-14, 'Marina Walk', 0x365897],
  [-53, 'Pier House', 0x9f536d],
  [86, 'Anchor Place', 0x486599],
  [119, 'Sunset Row', 0xbc6f34],
  [152, 'Lake View', 0x39796b],
  [-80, 'Blue Wharf', 0x41667b],
].map(([x, building, color], i) => ({
  x,
  building,
  color,
  z: -18.4,
  w: 9.6,
  d: 4.8,
  h: 6.6 + (i % 3) * 2.62,
  stop: { x, z: -10.2, building, lane: 0 },
}));
export const address = (id) =>
  homes[id === 11 ? 0 : id === 0 ? 1 : (id * 5 + Math.floor(id / 32) * 3 + 2) % homes.length];
export const nights = [venues[1], venues[0], venues[5], venues[3]];
const distance = (p, q) => Math.hypot(q.x - p.x, q.z - p.z);
const labels = { pickup: 'Pick up', office: 'Office', meet: 'Board', out: 'Arrive', drop: 'Drop off' };
const stages = ['pickup', 'office', 'meet', 'out', 'venue', 'return', 'drop'];

export class Carpool {
  constructor(city, data) {
    this.city = city;
    this.welcomeUsed = data?.welcomeUsed === true;
    this.reset();
    if (data?.day !== city.clock.day) return;
    this.morning = this.valid(data.morning) ? data.morning : [];
    this.home = this.valid(data.home) ? data.home : [];
    const t = data.trip;
    if (
      !t &&
      this.morning.length &&
      data.arrival?.site === city.clock.site.id &&
      city.mode === 'walk' &&
      !this.evening &&
      !this.morning.some((id) => city.people.roster.get(id).fired)
    )
      this.arrival = new OfficeArrival(city, city.clock.site, this.morning, null, data.arrival);
    if (
      !t ||
      city.job ||
      city.story.race ||
      !this.valid(t.ids) ||
      t.ids.some((id) => this.city.people.roster.get(id).fired) ||
      !stages.includes(t.stage) ||
      !Number.isInteger(t.site) ||
      !city.clock.towers[t.site] ||
      !Number.isInteger(t.index) ||
      t.index < 0 ||
      t.index >= t.ids.length ||
      (t.index && !['pickup', 'drop'].includes(t.stage))
    )
      return;
    if (['pickup', 'office'].includes(t.stage)) {
      if (this.morning.length || t.venue !== null) return;
    } else {
      if (!nights.some((v) => v.id === t.venue)) return;
      // Each completed drop is durable even if the player ends the trip.
      if (
        this.home.length !== (t.stage === 'drop' ? t.index : 0) ||
        this.home.some((id, i) => id !== t.ids[i])
      )
        return;
    }
    this.trip = {
      stage: t.stage,
      ids: t.ids,
      right: t.ids.includes(t.right) ? t.right : (t.ids[1] ?? null),
      index: t.index,
      site: t.site,
      venue: t.venue,
      terrace: t.terrace === true && t.stage === 'return' && city.after.invite,
    };
    this.pin();
    if (city.mode === 'car') this.boarded();
  }
  valid(ids) {
    return (
      Array.isArray(ids) &&
      ids.length >= 1 &&
      ids.length <= 2 &&
      new Set(ids).size === ids.length &&
      ids.every((id) => this.city.people.roster.has(id))
    );
  }
  endArrival() {
    this.arrival?.release();
    this.arrival = null;
  }
  reset() {
    this.endArrival();
    this.morning = [];
    this.home = [];
    this.trip = this.animation = null;
  }
  snapshot() {
    return {
      day: this.city.clock.day,
      welcomeUsed: this.welcomeUsed,
      morning: this.morning,
      arrival: this.arrival?.snapshot(),
      home: this.home,
      trip: this.trip,
    };
  }
  get evening() {
    return this.city.clock.now >= 1080;
  }
  get afterWork() {
    const m = this.city;
    return this.morning.length > 0 && !this.trip && !this.evening && m.clock.atOffice && m.clock.canSkip;
  }
  get available() {
    const m = this.city;
    return (
      !this.trip &&
      !m.job &&
      !m.story.race &&
      !m.transition &&
      !m.routine.busy &&
      !m.people.current &&
      !m.after.game &&
      !m.office?.ride &&
      !m.office?.seated &&
      !m.story.inHearing &&
      !m.story.floor &&
      !m.roof &&
      ['car', 'walk'].includes(m.mode) &&
      !m.clock.closing &&
      !m.clock.drinks &&
      (this.evening ? !this.home.length : !this.morning.length && !m.clock.off)
    );
  }
  get contacts() {
    const { people, clock } = this.city;
    return [
      ...new Set([
        ...this.morning,
        11,
        0,
        clock.inviter,
        ...people.known.keys(),
        clock.host(0)?.id,
        clock.host(1)?.id,
      ]),
    ]
      .map((id) => people.roster.get(id))
      .filter((p) => p && !p.fired);
  }
  get stage() {
    return this.trip?.stage;
  }
  get site() {
    return this.city.clock.towers[this.trip?.site];
  }
  get venue() {
    return this.trip && nights.find((v) => v.id === this.trip.venue);
  }
  get crew() {
    return (this.trip?.ids ?? []).map((id) => this.city.people.roster.get(id));
  }
  get aboard() {
    const t = this.trip;
    if (!t) return [];
    if (t.stage === 'pickup') return t.ids.slice(0, t.index);
    if (t.stage === 'drop') return t.ids.slice(t.index);
    return ['office', 'out'].includes(t.stage) ? t.ids : [];
  }
  seatSide(id) {
    return id === (this.trip.right ?? this.trip.ids[1]) ? 1 : -1;
  }
  away(id) {
    return this.trip?.ids.includes(id);
  }
  names(ids = this.trip?.ids) {
    return ids?.map((id) => this.city.people.roster.get(id).first).join(' & ');
  }
  get address() {
    return address(this.trip.ids[this.trip.index]);
  }
  get atVenue() {
    return !!this.venue && this.venue === this.city.after.place && ['venue', 'return'].includes(this.stage);
  }
  get companion() {
    return this.crew.find((p) => p.id !== this.city.after.guestId);
  }
  get welcome() {
    return this.atVenue && this.venue.type === 'Dinner' && !this.welcomeUsed;
  }
  pin() {
    const m = this.city;
    m.pin =
      this.stage === 'drop'
        ? m.residence
        : ['out', 'venue', 'return'].includes(this.stage)
          ? this.venue
          : this.site;
  }
  start(ids, venue) {
    const m = this.city,
      c = m.clock,
      evening = this.evening,
      contacts = this.contacts;
    if (!this.available || !this.valid(ids) || ids.some((id) => !contacts.some((p) => p.id === id)))
      return false;
    if (evening && (!nights.includes(venue) || (venue === venues[3] && !m.after.invite))) return false;
    const site = evening && m.office ? m.office.site : c.site;
    // Keep the parked car for the return journey. The team meets at the
    // office entrance if Miwl left the car elsewhere.
    ids = [...ids];
    for (const id of ids) m.after.trust(m.people.roster.get(id), 0);
    if (evening) {
      this.endArrival();
      m.after.guestId = ids[0];
      if (m.office) m.office.returning = true;
    } else {
      c.lock();
      if (m.atHome) m.routine.putCars();
      ids.sort((a, b) => distance(m.car, address(a).stop) - distance(m.car, address(b).stop));
    }
    this.trip = {
      stage: evening ? 'meet' : 'pickup',
      ids,
      site: site.id,
      index: 0,
      venue: evening ? venue.id : null,
    };
    this.pin();
    m.save();
    if (m.mode === 'car' && this.stage === 'meet' && this.canStop && Math.abs(m.speed) < 0.1) this.stop();
    return true;
  }
  cancel(save = true) {
    if (!this.trip) return;
    this.trip = this.animation = null;
    this.city.pin = null;
    if (save) this.city.after.note('Carpool ended. Everyone arranged their own ride.');
  }
  get bay() {
    const m = this.city,
      v = this.venue;
    if (this.stage === 'pickup' || this.stage === 'drop') return this.address.stop;
    if (this.stage === 'office')
      return { ...m.routine.parkingSpot, building: this.site.building, lane: this.site.z - 15 };
    if (this.stage === 'meet') {
      const s = this.site;
      return { x: s.x, z: s.z - 7.45, lane: s.z - 15, building: s.building };
    }
    if (this.stage === 'out') return { x: v.x, z: v.z - 8, lane: v.z - 27, building: v.building };
    return null;
  }
  get destination() {
    if (!this.trip) return;
    const m = this.city;
    if (this.stage === 'venue') return this.venue;
    if (m.mode !== 'car') return { x: m.car.x, z: m.car.z, building: 'Miwl’s car' };
    return this.bay;
  }
  get atCar() {
    const m = this.city;
    return (
      this.trip &&
      !m.office &&
      !m.atHome &&
      m.mode === 'walk' &&
      !m.transition &&
      m.p.y < 0.15 &&
      distance(m.p, m.car) < 4.08
    );
  }
  // The prompt accounts for stopping distance at the current speed.
  // A late press in the bay still stops inside it, even with turbo.
  get approach() {
    const m = this.city,
      b = this.bay;
    if (!b) return;
    const dx = b.x - m.car.x,
      dz = b.z - m.car.z;
    const along = (dx * Math.sin(m.car.yaw) + dz * Math.cos(m.car.yaw)) * Math.sign(m.speed);
    return { along, distance: Math.hypot(dx, dz), radius: this.stage === 'out' ? 5.4 : 7 };
  }
  braking(rate) {
    if (!this.trip || this.city.mode !== 'car' || this.stage === 'meet') return rate;
    const near = this.approach;
    if (!near || near.distance > near.radius) return rate;
    return Math.max(rate, this.city.speed ** 2 / (2 * Math.max(1.3, near.along + 1)));
  }
  get canStop() {
    if (!this.trip || this.city.mode !== 'car' || this.animation) return false;
    if (this.stage === 'meet') return distance(this.city.car, this.site) < 27;
    const near = this.approach;
    if (!near) return false;
    const travel = this.city.speed ** 2 / (2 * 43);
    return (
      near.distance < near.radius ||
      near.distance ** 2 + travel * (travel - 2 * near.along) < near.radius ** 2
    );
  }
  get action() {
    if (!this.trip) return;
    if (this.animation) return this.animation.enter ? 'Boarding' : 'Arriving';
    if (this.atVenue && this.stage === 'venue') return 'Visit';
    if (this.atCar) return this.city.clock.drinks ? 'Call cabs' : 'Drive';
    if (this.canStop) return labels[this.stage];
  }
  get hint() {
    if (!this.trip) return;
    const m = this.city,
      t = this.trip,
      v = this.venue;
    if (m.office)
      return [
        this.names() + ' · Meet outside',
        m.office.upper ? 'Take the lift to the lobby.' : 'Walk out to the car.',
      ];
    if (this.animation) {
      const ids = this.animation.ids;
      const line = this.animation.enter
        ? ids.length === 1
          ? 'Getting in'
          : 'Everyone’s getting in'
        : t.stage === 'out'
          ? 'Meet at the door'
          : t.stage === 'office'
            ? 'Time to clock in'
            : 'See you tomorrow!';
      return [this.names(ids), line];
    }
    if (this.stage === 'return' && m.clock.drinks)
      return ['Cabs for the crew', 'Open Carpool or go to the car to call cabs.'];
    if (this.stage === 'venue')
      return [
        v.building + ' · ' + this.names(),
        this.atVenue ? 'Visit with your crew · R for drop-offs' : 'Walk to the entrance with your crew.',
      ];
    if (m.mode !== 'car')
      return [
        this.stage === 'return'
          ? t.terrace
            ? 'Drive to Daybreak Terrace'
            : 'Take everyone home'
          : 'Carpool · ' + this.names(),
        this.atCar
          ? 'Drive · Your crew will join you.'
          : 'Get into your car · ' + Math.round(distance(m.p, m.car)) + ' m',
      ];
    const b = this.bay;
    if (!b) return [this.names(), 'Getting back into the car'];
    const d = Math.round(distance(m.car, b)),
      near = this.canStop;
    const title = {
      pickup: 'Pick up ' + this.names([t.ids[t.index]]) + ' · ' + b.building,
      drop: 'Drop off ' + this.names([t.ids[t.index]]) + ' · ' + b.building,
      office: 'To work · ' + b.building,
      meet: 'Meet ' + this.names() + ' · ' + b.building,
      out: v?.building + ' · ' + this.names(),
    }[t.stage];
    const sub = near
      ? 'Press E or tap ' + labels[t.stage] + ' to stop'
      : d + ' m · ' + (this.aboard.length ? this.names(this.aboard) + ' aboard' : 'Follow the gold route');
    return [title, sub];
  }
  // Keep waiting groups on the nearest pavement, clear of traffic.
  waiting(id) {
    const t = this.trip,
      m = this.city,
      i = t.ids.indexOf(id),
      offset = (i - (t.ids.length - 1) * 0.5) * 1.6;
    if (t.stage === 'drop') return { x: address(id).x + offset * 0.44, z: -16.1 };
    if (t.stage === 'pickup') return { x: address(id).x + offset, z: -14.75 };
    if (t.stage === 'out' || t.stage === 'venue' || t.stage === 'return')
      return { x: this.venue.x + offset, z: this.venue.z - 1.9 };
    const car = m.car;
    if (t.stage === 'office') {
      const c = Math.cos(car.yaw),
        s = Math.sin(car.yaw);
      const lead = (this.site.x - car.x) * s + (this.site.z - car.z) * c >= 0 ? 2.62 : -2.62;
      const side = this.seatSide(id) * 1.52;
      return { x: car.x + c * side + s * lead, z: Math.min(this.site.z - 1.35, car.z - s * side + c * lead) };
    }
    if (t.stage === 'meet' && distance(car, this.site) > 27)
      return { x: this.site.x + offset, z: this.site.z - 2.2 };
    const road = this.site.z - 15,
      curb = road + (car.z < road ? -10.65 : 10.65);
    const beside = Math.abs(curb - car.z) < 2.4;
    return { x: car.x + offset + (beside ? (car.x > this.site.x ? -3.7 : 3.7) : 0), z: curb };
  }
  boarded() {
    if (!this.trip || this.city.mode !== 'car') return;
    if (this.stage === 'meet' && this.canStop) this.stop();
    else if (this.stage === 'return' || this.stage === 'venue') this.animate(this.trip.ids, true);
  }
  returnRide(terrace = false) {
    if (!['venue', 'return'].includes(this.stage)) return false;
    const m = this.city;
    if (m.clock.drinks) {
      this.cancel(false);
      m.pin = m.residence;
      m.after.note('Everyone took a cab. The parking service will bring the car home.');
      return m.routine.goHome();
    }
    this.trip.stage = 'return';
    this.trip.terrace = terrace && m.after.invite;
    m.yaw = Math.atan2(m.car.x - m.p.x, m.car.z - m.p.z);
    m.look = 0;
    m.save();
    return true;
  }
  visited() {
    if (!this.atVenue) return;
    this.trip.stage = 'return';
    this.city.yaw = Math.atan2(this.city.car.x - this.city.p.x, this.city.car.z - this.city.p.z);
    this.city.look = 0;
  }
  animate(ids, enter) {
    const m = this.city;
    m.speed = m.p.vx = m.p.vz = m.steer = 0;
    m.parking = m.braking = m.turbo = m.launchAfterParking = false;
    this.animation = passengerStop(this, ids, enter);
  }
  stop() {
    if (!this.canStop) return false;
    const t = this.trip;
    const ids = ['pickup', 'drop'].includes(t.stage)
      ? t.ids.slice(t.index).filter((id) => address(id) === this.address)
      : t.ids;
    this.animate(ids, ['pickup', 'meet'].includes(t.stage));
    return true;
  }
  tick(dt, input) {
    const a = this.animation;
    if (!a) return false;
    const hurry = !this.city.settings.reduced && (input?.forward || input?.side);
    if (!movePassengers(a, dt * (hurry ? 1.36 : 1), this.city.events)) return true;
    this.animation = null;
    const t = this.trip,
      m = this.city,
      c = m.clock;
    let line;
    if (t.stage === 'pickup') {
      t.index += a.ids.length;
      line = this.names(a.ids) + ' aboard';
      if (t.index === t.ids.length) {
        t.stage = 'office';
        t.index = 0;
        line = this.names() + ' aboard · Next stop, ' + this.site.building;
      }
    } else if (t.stage === 'office') {
      this.morning = t.ids;
      c.today.route = 'pool';
      const timely = c.now < meetings[0].at + 30;
      let gained = false;
      if (timely) for (const rider of this.crew) if (m.after.trust(rider, 1)) gained = true;
      line =
        this.names() + (gained ? ' · On time · Trust +1' : timely ? ' · At the office' : ' · Late to work');
      this.arrival = new OfficeArrival(m, this.site, t.ids, a);
      this.trip = null;
      m.pin = c.site;
      m.routine.commuting = true;
      m.dismount();
    } else if (t.stage === 'meet') {
      t.stage = 'out';
      this.pin();
      line = this.names() + ' aboard · Next stop, ' + this.venue.building;
    } else if (t.stage === 'out') {
      t.stage = 'venue';
      m.after.guestId = t.ids[0];
      m.dismount();
      if (m.transition)
        m.transition.exitYaw = Math.atan2(this.venue.x - m.transition.to.x, this.venue.z - m.transition.to.z);
      else t.stage = 'out';
    } else if (t.stage === 'return' || t.stage === 'venue') {
      if (t.terrace) {
        t.terrace = false;
        t.stage = 'out';
        t.venue = venues[3].id;
      } else t.stage = 'drop';
      t.ids.sort((a, b) => distance(m.car, address(a).stop) - distance(m.car, address(b).stop));
      this.pin();
    } else if (t.stage === 'drop') {
      for (const id of a.ids) m.after.trust(m.people.roster.get(id), 1);
      t.index += a.ids.length;
      this.home = t.ids.slice(0, t.index);
      line = this.names(a.ids) + ' · “Text me when you get home.”';
      if (t.index === t.ids.length) {
        this.trip = null;
        m.pin = m.residence;
        line = 'Everyone’s home · Your turn · ' + m.residence.building;
      }
    }
    if (line) {
      m.message(line, 'ding');
      m.after.note(line);
    } else m.save();
    return true;
  }
}
