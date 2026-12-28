import { cabinBack, cabinFront, liftAt, pods } from './visit.mjs';
import { footprint, slide } from './road-contact.mjs';

const pi = Math.PI;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t, from, to) => {
  const k = clamp((t - from) / (to - from), 0, 1);
  return k * k * (3 - 2 * k);
};
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// The open ends of the two front pods can each take a visiting worker.
// Use real desk assignments first, including the second row on floors
// where it consists of desks rather than sofa seats or server racks.
function workplace(person, site) {
  const a = person.a;
  if (person.b !== site || !a.desk || !a.side || a.panel || (a.rear && site.day === 3)) return;
  const pod = pods[(a.side === 1 ? 2 : 0) + Number(!!a.rear)];
  return { side: a.side, x: a.x, z: pod.z - (a.k ? 0.568 : 0.48), k: a.k, rear: !!a.rear };
}

function walkTo(a, x, z, speed, dt) {
  const dx = x - a.x,
    dz = z - a.z,
    d = Math.hypot(dx, dz);
  const target = Math.min(speed, Math.sqrt(2 * 22 * d), 8 * d);
  a.speed += clamp(target - a.speed, -26 * dt, 20 * dt);
  if (d < 0.003) return;
  const f = Math.min(1, (a.speed * dt) / d);
  a.x += dx * f;
  a.z += dz * f;
}

function animate(a, beforeX, beforeZ, dt, face) {
  const dx = a.x - beforeX,
    dz = a.z - beforeZ,
    dist = Math.hypot(dx, dz);
  const moving = dist > dt * 0.2;
  const heading = face ?? (moving ? Math.atan2(dx, -dz) : a.yaw);
  a.yaw += turn(a.yaw, heading) * (1 - Math.exp(-dt * (a.seat ? 10 : 15)));
  // Cap cadence at a run and let the stride lengthen at sprint speed.
  a.steps += Math.min(dist * (4.14 + 0.07 * a.style), dt * (14.42 + 0.34 * a.style));
  const pace = (1 - a.seat) * clamp(dist / Math.max(0.001, dt * 2.34), 0, 1);
  a.motion += (pace - a.motion) * (1 - Math.exp(-dt * 21));
}

// Keep positions relative to the entrance, including while outdoors.
// City, lobby and office use the same axes. Only the lift changes height.
export class OfficeArrival {
  constructor(city, site, ids, stop, save) {
    this.city = city;
    this.day = city.clock.day;
    this.site = site;
    this.parked = footprint(city.car);
    this.room = city.rooms[site.id];
    this.door = 0;
    this.floorTime = save?.upstairs ? 10 : 0;
    const first = Math.min(...ids);
    const seats = ids.map((id) => workplace(city.people.roster.get(id), site));
    this.upstairs = save?.upstairs === true;
    const people = ids.map((id, i) => {
      const rider = stop?.riders.find((r) => r.id === id);
      const entry = save?.walkers?.[i];
      const person = city.people.roster.get(id);
      const point = rider?.guard;
      const x = point ? point.x - site.x : entry?.x;
      const z = point ? point.z - site.z : entry?.z;
      const lane =
        entry?.lane === 1 || entry?.lane === -1
          ? entry.lane
          : ids.length === 1
            ? x > 0
              ? 1
              : -1
            : i
              ? 1
              : -1;
      return {
        id,
        staffId: id,
        style: person.style % 5,
        seatKey: id === first ? 0 : 1,
        lane,
        departing: !!point || !!entry?.departing,
        x: Number.isFinite(x) ? clamp(x, -29, 29) : lane,
        z: Number.isFinite(z) ? clamp(z, -32, 31) : 0,
        yaw: rider ? rider.yaw - city.car.yaw : pi,
        steps: rider?.stride ?? 0,
        motion: 0,
        speed: 0,
        seat: 0,
        progress: 0,
        guard: point ?? { c: 1, s: 0, radius: 0.43, rx: 0.43, rz: 0.43, w: 0.43, d: 0.43 },
      };
    });
    if (!save && people.length === 2 && people[0].x > people[1].x) {
      people[0].lane = 1;
      people[1].lane = -1;
    }
    this.walkers = people;
    for (const [i, a] of people.entries()) {
      const side = seats[1 - i] && !seats[i] ? -seats[1 - i].side : a.lane;
      a.place = seats[i] ?? { side, x: side * 2.84, z: 20.37, guest: true };
      a.side = a.place.side;
      if (this.upstairs) {
        this.settle(a);
      } else if (city.office === this.room) {
        a.x = a.lane * 1.14;
        a.z = clamp(this.room.p.z + 0.58, 0.2, 10.35);
      }
      city.people.roster.get(a.id).a.commuting = true;
      this.world(a);
    }
    this.room.arrival = this;
  }
  snapshot() {
    return {
      site: this.site.id,
      upstairs: this.upstairs,
      walkers: this.walkers.map((a) => ({ x: a.x, z: a.z, lane: a.lane, departing: a.departing })),
    };
  }
  release() {
    for (const a of this.walkers) delete this.city.people.roster.get(a.id).a.commuting;
    this.room.arrival = null;
  }
  world(a) {
    a.guard.x = a.x + this.site.x;
    a.guard.z = a.z + this.site.z;
  }
  // Don't pull the player onto a rail. Keep pace up to the entrance,
  // narrow the group through the doors and wait if Miwl pauses.
  follow(a, dt) {
    const m = this.city,
      b = this.site,
      p = m.p;
    const z = p.z - b.z,
      x = p.x - b.x;
    const waiting = m.transition || m.mode !== 'walk';
    const lead = a.lane > 0 ? 0.46 : 0.88;
    const narrow = ease(a.z, -7, -2);
    const width = 1.09 + 0.36 * (1 - narrow);
    const center = mix(clamp(x, -10, 10), clamp(x, -0.39, 0.39), narrow);
    let lane = a.lane * width + center;
    const beside = Math.abs(lane - x);
    const offset = lead + (1 - ease(beside, 0.34, 1.06)) * 0.91;
    let goal = z + offset + clamp(p.vz * 0.109, -0.44, 0.75);
    // If parked across the road, wait beyond the end of the bumper
    // until the driver catches up. Turn around the corner before
    // moving laterally, even with the car parked side-on.
    if (a.departing) {
      const car = this.parked;
      const edge = Math.min(-1.02, car.z - b.z + car.rz + 0.56);
      if (a.z < edge - 0.12) {
        const dx = a.x - (car.x - b.x);
        if (Math.abs(dx) > car.rx - 0.5) lane = car.x - b.x + Math.sign(dx) * (car.rx + 0.54);
        else lane = a.x;
      }
      if (goal >= edge && a.z >= edge - 0.12) a.departing = false;
      goal = Math.max(edge, goal);
    }
    if (!waiting) {
      const targetZ = clamp(goal, a.z < -3 ? -29 : -3, cabinFront - 0.82 - 0.8 * (1 - ease(beside, 0.25, 1)));
      walkTo(a, lane, targetZ, Math.max(3.7, Math.hypot(p.vx, p.vz) + 1.9), dt);
      if (a.z < -0.3) {
        const v = m.car;
        this.world(a);
        if (Math.abs(a.guard.x - v.x) < 3 && Math.abs(a.guard.z - v.z) < 3) {
          slide(a.guard, 0.385, v);
          a.x = a.guard.x - b.x;
          a.z = a.guard.z - b.z;
        }
      }
    }
    this.world(a);
    if (Math.abs(a.z) < 2.78) this.door = Math.max(this.door, ease(2.78 - Math.abs(a.z), 0, 1.55));
    if (waiting || a.speed < 0.24) return Math.atan2(x - a.x, a.z - z);
  }
  // The lift's clock already accounts for reduced motion. Walk through
  // only while the corresponding pair of doors is retracted.
  ride(a, ride, i) {
    if (a.ride !== ride) {
      a.ride = ride;
      a.startX = a.x;
      a.startZ = a.z;
    }
    const t = ride.clock,
      lag = i * 0.065;
    // A driver standing to one side of the button panel leaves the
    // nearest rider room to get through first.
    const near = a.lane * ride.startX > 0.78;
    const board = ease(t, near ? 0.114 : 0.18 + lag, near ? 0.876 : 1.016 + lag);
    const leave = ease(t, 2.86 + lag, 3.54 + lag);
    const slot = a.lane * 1.065;
    const cabin = liftAt + 0.23 + 0.14 * i;
    a.x = mix(a.startX, slot, board) + a.lane * 0.19 * leave;
    a.z = mix(a.startZ, cabin, board) + (cabinBack + 2.32 - cabin) * leave;
    const face = ease(t, 0.82 + lag, 1.39 + lag) * (1 - ease(t, 2.45 + lag, 2.98 + lag));
    return a.lane * (pi - face * (pi + 0.138));
  }
  exit(a) {
    a.x = a.lane * 1.255;
    a.z = cabinBack + 2.32;
    a.yaw = pi;
    a.speed = 0;
    a.ride = null;
    const swap = this.walkers.every((w) => w.lane !== w.side);
    a.delay = a.lane === a.side ? (a.lane > 0 ? 0.164 : 0.028) : swap ? (a.lane > 0 ? 0.447 : 0) : 0.29;
    a.crossZ = swap && a.lane < 0 ? 19.72 : 18.79;
  }
  settle(a) {
    a.x = a.place.x;
    a.z = a.place.z;
    a.seat = a.progress = 1;
    a.yaw = pi;
    a.motion = a.speed = 0;
    a.desk = true;
  }
  findDesk(a, dt) {
    const dest = a.place,
      s = dest.side;
    if (this.floorTime < a.delay) return pi;
    const outside = Math.abs(dest.x) > 4.7;
    const aisle = s * 1.56;
    const row = outside ? dest.z - 0.87 : dest.z - 0.163;
    if (!a.corner) {
      const across = a.lane !== s;
      if (across && a.x * s < 1.28) {
        // Leave the lift apron clear for the other person turning out.
        walkTo(a, aisle, a.crossZ, 3.85, dt);
      } else {
        walkTo(a, aisle, row, 3.6, dt);
        if (a.z > row - 0.22) a.corner = true;
      }
      return;
    }
    const atChair = dest.x - s * 0.334;
    if (!a.progress) {
      const z = outside ? mix(row, dest.z - 0.15, ease(a.x * s, 4.28, 5.24)) : row;
      walkTo(a, atChair, z, 3.14, dt);
      if (Math.hypot(a.x - atChair, a.z - z) < 0.066) {
        a.startX = a.x;
        a.startZ = a.z;
        a.progress = 0.001;
      }
      return;
    }
    a.progress = Math.min(1, a.progress + dt / 0.915);
    const t = a.progress;
    a.seat = ease(t, 0.19, 0.71);
    a.x = mix(a.startX, dest.x, ease(t, 0, 0.66));
    a.z = mix(a.startZ, dest.z, ease(t, 0.42, 1));
    if (t === 1) this.settle(a);
    return pi + s * 1.38 * (1 - ease(t, 0.02, 0.71));
  }
  // People sharing a doorway or an aisle make space on approach.
  // Only the pedestrians next to this entrance are checked.
  giveWay(person, dt, street = false) {
    if (person.commuting || person.listening || this.complete) return;
    const origin = street ? this.site.x : 0;
    const x = person.x - origin,
      z = person.z - (street ? this.site.z : 0);
    for (const a of this.walkers) {
      if (a.seat || Math.abs(a.x - x) > 1.26 || Math.abs(a.z - z) > 2.44) continue;
      const edge = street && Math.abs(z) < 0.84 ? 1.55 : 2.76;
      // Upstairs the open path is between the commuters, away from
      // the partitions. At reception it is outside their two lanes.
      const aisle = this.upstairs && (z < 23.56 || z > 25.83);
      const side = aisle ? -a.side : Math.sign(x) || a.lane;
      if (this.upstairs && (Math.abs(a.x) > 1.86 || z < 18.7 || a.z < 18.28)) continue;
      const space = this.upstairs ? 1.08 : 1.16;
      const to = clamp(a.x + side * space, -edge, edge);
      if (side * (to - x) > 0) person.x += clamp(to - x, -dt * 3.4, dt * 3.4);
    }
  }
  step(dt) {
    const m = this.city,
      r = m.office,
      here = r === this.room;
    if (
      m.pool.trip ||
      m.clock.day !== this.day ||
      m.clock.now >= 1080 ||
      m.job ||
      m.atHome ||
      this.walkers.some((a) => m.people.roster.get(a.id).fired) ||
      (!this.upstairs &&
        ((r && !here) || m.mode !== 'walk' || Math.hypot(m.p.x - this.site.x, m.p.z - this.site.z) > 34))
    ) {
      m.pool.endArrival();
      return;
    }
    if (this.upstairs && this.floorTime < 4) this.floorTime += dt;
    if (this.complete) return;
    this.door = 0;
    if (here && r.upper && !this.upstairs) {
      this.upstairs = true;
      for (const a of this.walkers) this.exit(a);
    }
    this.complete = true;
    for (let i = 0; i < this.walkers.length; i++) {
      const a = this.walkers[i];
      if (a.desk) continue;
      if (a.impact && !r?.ride) {
        a.motion = a.speed = 0;
        this.complete = false;
        continue;
      }
      const x = a.x,
        z = a.z;
      let face;
      if (this.upstairs) face = this.findDesk(a, dt);
      else if (here && r.ride?.up) face = this.ride(a, r.ride, i);
      else face = this.follow(a, dt);
      animate(a, x, z, dt, face);
      if (!a.desk) this.complete = false;
    }
    if (this.complete) m.dirty = true;
  }
}
