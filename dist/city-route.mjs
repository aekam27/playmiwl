import { DispatchRace } from './city-race.mjs';
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// The bike uses the same bay, steering and checkpoint rules on both jobs.
export class CityRoute {
  get vehicle() {
    return this.stage?.vehicle === 'bike' ? this.city.bike : this.city.car;
  }
  get start() {
    if (!this.stage?.vehicle || this.collect) return null;
    const b = this.retry ? this.finish : this.stage.day === 5 ? this.towers[0] : this.site;
    const east = !this.retry && this.stage.day === 1;
    return {
      x: b.x + (east ? 4 : -4),
      z: b.z - 7.2,
      yaw: ((east || this.retry ? 1 : -1) * Math.PI) / 2,
      building: b.building,
      retry: this.retry,
    };
  }
  get ready() {
    const m = this.city;
    return (
      this.start &&
      !m.job &&
      !m.pin &&
      !m.pool?.trip &&
      !m.transition &&
      !this.race &&
      m.ride === this.vehicle &&
      distance(m.p, this.start) < 0.7
    );
  }
  get recall() {
    const m = this.city;
    return (
      this.start &&
      !m.job &&
      !m.pin &&
      !m.pool?.trip &&
      !m.office &&
      m.mode === 'walk' &&
      m.p.y < 0.15 &&
      distance(m.p, this.start) < 4.6 &&
      distance(this.vehicle, this.start) >= 0.7
    );
  }
  valet() {
    const m = this.city,
      a = this.start,
      v = this.vehicle;
    if (!a || m.ride === v) return false;
    const other = v === m.car ? m.bike : m.car;
    // Leave a clear boarding space even if a player parked a second ride
    // on the garage exit before this meeting.
    if (distance(other, a) < 3.5) {
      const parking = { x: a.x + (this.stage.day === 1 && !this.retry ? -8 : 8), z: a.z };
      if (m.rideBlocked(parking, other)) return false;
      Object.assign(other, parking);
    }
    if (m.rideBlocked(a, v)) return false;
    Object.assign(v, { x: a.x, z: a.z, yaw: a.yaw });
    m.dirty = true;
    return true;
  }
  drive(dt, i) {
    const m = this.city;
    if (this.waitForGas) {
      if (i.forward > 0.1 && !i.action && !i.fly) return true;
      this.waitForGas = false;
    }
    if (!this.race && this.ready && i.forward > 0.1 && !i.action && !i.fly && !m.parking) {
      this.race = new DispatchRace(this.stage, this.start, this.finish);
      this.race.fuel += this.fuelBonus;
      m.events.push(['start']);
      m.dirty = true;
    }
    if (!this.race) return false;
    if (i.action || i.fly) {
      this.race = null;
      m.message('Route paused. Return to the starting bay to try again.');
      m.dirty = true;
      return false;
    }
    const a = this.race;
    if (a.step(m, dt, i)) {
      this.race = null;
      const result = this.resolveRace(a);
      this.retry = !result.passed;
      this.refresh();
      m.speed = m.steer = m.p.vx = m.p.vz = 0;
      m.braking = true;
      m.turbo = false;
      m.message(
        result.passed ? result.detail : result.title + ' · Stop, then accelerate for a rematch.',
        result.passed ? 'win' : 'hit',
      );
      if (result.passed) {
        m.dismount(true);
        if (m.transition) {
          const dest = m.transition.to;
          m.transition.exitYaw =
            this === m.shuttle && m.firstShift.street && a.stage.day <= 1
              ? Math.atan2(this.site.x - dest.x, this.site.z - dest.z)
              : 0;
        }
      } else this.waitForGas = true;
    }
    return true;
  }
}
