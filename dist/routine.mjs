import { home, flat, world, local, facing, parking } from './house.mjs';
import { timeLabel } from './workday.mjs';

// Positions are on the floor beside the furniture, never inside it. Only
// the character rig moves onto the mattress, so every saved pose is safe.
const bedside = [-1.77, 5.43];
export const stops = {
  enter: { point: [0, 1.38], label: 'Enter', title: 'Open the front door' },
  sleep: { point: bedside, label: 'Sleep', title: 'Turn in for the night', seconds: 5.6 },
  wake: { point: bedside, label: 'Get up', title: 'Good morning, Miwl', seconds: 1.74 },
  wash: { point: [0.24, 6.12], label: 'Wash up', title: 'Freshen up at the basin', minutes: 8, seconds: 2.3 },
  dress: {
    // Stand a little left of centre, in line with the clear aisle to breakfast.
    point: [3.24, 5.97],
    label: 'Get dressed',
    title: 'Pick up your office kit',
    minutes: 5,
    seconds: 2.1,
  },
  eat: {
    point: [3.14, 3.1],
    label: 'Breakfast',
    title: 'Toast and a cup of chai',
    minutes: 8,
    seconds: 2.44,
  },
  leave: { point: [0, 1.2], label: 'Head out', title: 'Walk out to the driveway' },
  driveway: { point: [11.3, 0.49], label: 'To rides', title: 'Driveway →' },
};
const morning = ['wash', 'dress', 'eat'];
const roomGoals = {
  wash: 'Wash at the basin',
  dress: 'Get dressed at the wardrobe',
  eat: 'Breakfast at the counter',
  leave: 'Head outside',
};
const firstDay = {
  wake: ['Day one', 'First job. Fifth alarm.'],
  wash: ['Cold water', 'Warm regards.'],
  dress: ['Smart casual', 'Panic formal.'],
  eat: ['Breakfast', 'One slice. Twelve unread emails.'],
  leave: ['Vesper put his name on my slide.', 'I haven’t even clocked in.'],
};
const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const smooth = (v) => {
  const f = Math.max(0, Math.min(1, v));
  return f * f * (3 - 2 * f);
};
const moving = (i) => Math.hypot(i.forward, i.side) > 0.18;
export class Routine {
  constructor(city, data) {
    this.city = city;
    this.done = Number.isInteger(data?.done) && data.done >= 0 && data.done <= 7 ? data.done : 0;
    this.commuting = !!data?.commuting;
    // Keep the first-day prompts on a reload, even for saves made during
    // the old automatic morning. Never resume a walk or board a vehicle.
    this.opening =
      data?.opening === true &&
      city.clock.day === 1 &&
      !!city.firstShift.street &&
      city.story === city.shuttle &&
      !city.office &&
      !city.job &&
      city.atHome;
    // Resume at the last stable interaction. No time, missed slot or
    // purchase is replayed if the browser closes in the middle of a pose.
    this.motion = null;
    this.walk = null;
    if (this.inBed) city.yaw = facing(this.door);
    // Upgrade the original stationary bike only while resuming that intro.
    if (
      data?.opening &&
      this.door === flat &&
      (this.opening || this.active) &&
      city.mode === 'walk' &&
      city.bike.yaw === 0 &&
      distance(city.bike, world(flat, 9.4, 3.5)) < 0.01
    )
      Object.assign(city.bike, parking(flat)[1]);
  }
  get door() {
    return this.city.residence;
  }
  get inBed() {
    return this.city.clock.report && this.city.atHome;
  }
  get busy() {
    return !!(this.walk || this.motion);
  }
  get locked() {
    return this.inBed || this.busy;
  }
  get progress() {
    return this.motion ? Math.min(1, this.motion.t / this.motion.duration) : 0;
  }
  get sleeping() {
    switch (this.motion?.kind) {
      case 'sleep':
        return smooth((this.progress - 0.04) / 0.25);
      case 'wake':
        return 1 - smooth((this.progress - 0.15) / 0.78);
      default:
        return +this.inBed;
    }
  }
  get closedEyes() {
    if (this.motion?.kind === 'sleep') return smooth((this.progress - 0.22) * 11);
    if (this.motion?.kind === 'wake') return 1 - smooth(this.progress * 5);
    return +this.inBed;
  }
  get displayTime() {
    const c = this.city.clock;
    return this.motion?.kind === 'sleep'
      ? c.now + (1440 + c.wake - c.now) * smooth((this.progress - 0.28) / 0.69)
      : c.now;
  }
  get active() {
    return this.commuting && this.city.pin === this.city.clock.site && !this.city.job && !this.city.office;
  }
  get outsideHome() {
    const m = this.city;
    if (
      !this.active ||
      m.mode !== 'walk' ||
      m.atHome ||
      m.transition ||
      m.pool?.trip ||
      m.people.current ||
      m.after.game ||
      m.roof ||
      distance(m.p, this.door) > 20
    )
      return;
    // Only offer the pair while both rides are in the home parking area.
    if (!m.vehicles.every((v) => distance(v, this.door) < 16)) return;
    const { x, z } = local(m.p, this.door);
    if (z < -4 || z > 9) return;
    if (x > 5 && x < 18) return 'driveway';
    if (x >= -3 && x <= 5 && z <= 0) return 'porch';
  }
  get driveway() {
    return this.outsideHome === 'driveway';
  }
  get parkingSpot() {
    const b = this.city.clock.site;
    return { x: b.x, z: b.z - (this.door === flat && b.row === 0 ? 21.72 : 7.45) };
  }
  get arrival() {
    const m = this.city;
    return (
      this.active && distance(m.p, m.clock.site) < (m.firstShift.street && !m.firstShift.resolved ? 30 : 26)
    );
  }
  // Approach via the nearest north/south avenue. Keep the route on the
  // street grid instead of drawing a straight line through office blocks.
  get road() {
    const m = this.city,
      returning = m.pin === this.door && !m.job;
    const bay = m.mode === 'car' ? m.pool?.bay : null;
    if (!m.ride || (!bay && !returning && !this.active)) return null;
    const end =
      bay ??
      (returning
        ? this.door === flat
          ? world(flat, 0, -3.48)
          : world(this.door, 9.4, -1.6)
        : this.parkingSpot);
    const lane = bay?.lane ?? (returning ? (this.door === flat ? 0 : 234) : m.clock.site.z - 15);
    const p = m.p,
      dx = end.x - p.x,
      dz = lane - p.z;
    const avenue = Math.max(-99, Math.min(297, Math.round((p.x + 33) / 66) * 66 - 33));
    const street = Math.max(0, Math.min(234, Math.round(p.z / 78) * 78));
    const way = [];
    if (bay && Math.abs(dx) < 27 && Math.abs(dz) < 30) return [end];
    // Leave a recessed venue straight out to the street before turning.
    if (bay && Math.abs(dz) > 16 && Math.abs(dz) < 30) return [{ x: p.x, z: lane }, end];
    if (bay && Math.abs(dz) <= 16 && Math.abs(dx) > 32 && Math.abs(end.z - lane) > 8)
      return [{ x: end.x - Math.sign(dx) * 18, z: lane }, end];
    if (Math.abs(dz) > 16) {
      if (Math.abs(p.x - avenue) > 7) way.push({ x: avenue, z: street });
      way.push({ x: avenue, z: lane });
    } else if (Math.abs(dx) > 24 && Math.abs(end.z - p.z) > 11)
      way.push({ x: end.x - Math.sign(dx) * 12, z: lane });
    way.push(end);
    return way;
  }
  snapshot() {
    const state = { done: this.done, commuting: this.active };
    if (this.opening) state.opening = true;
    return state;
  }
  putCars() {
    const spots = parking(this.door);
    this.city.vehicles.forEach((v, i) => Object.assign(v, spots[i]));
  }
  settle() {
    const m = this.city;
    this.opening = false;
    this.done = 0;
    this.commuting = false;
    this.walk = this.motion = null;
    m.after.transfer(world(this.door, ...bedside), false);
    m.yaw = facing(this.door);
    this.putCars();
  }
  firstMorning(opening = false) {
    const m = this.city;
    if (!m.after.firstVisit || m.clock.report) return;
    m.clock.report = true;
    m.clock.woke = m.clock.now;
    this.settle();
    this.opening = opening;
    if (opening) m.events.push(['alarm']);
    m.save();
  }
  goHome() {
    const m = this.city;
    if (!m.clock.canSkip || this.locked) return false;
    if (m.atHome) return m.clock.canSleep && this.start('sleep');
    if (m.office) {
      m.office.returning = false;
      m.office = null;
    }
    this.commuting = false;
    m.after.outcome = null;
    m.after.transfer(world(this.door, 0, -1.79), false);
    m.yaw = facing(this.door);
    m.pin = this.door;
    this.putCars();
    m.save();
    return true;
  }
  get next() {
    const m = this.city;
    if (this.motion) return this.motion.kind;
    if (this.walk) return this.walk.kind;
    if (this.inBed) return 'wake';
    if (m.job || m.story.race || m.people.current || m.transition || m.office || m.mode !== 'walk') return;
    if (!m.atHome) {
      if (this.outsideHome === 'porch') return 'driveway';
      return m.porch && m.porchDoor === this.door && !m.near ? 'enter' : undefined;
    }
    if (m.clock.canSleep) return 'sleep';
    const p = local(m.p, this.door);
    const available = this.stations;
    // Walk up to any station to change the order, or follow the next prompt.
    const close = available.find((name) => {
      const [x, z] = stops[name].point;
      return Math.hypot(x - p.x, z - p.z) < 1.04;
    });
    if (close) return close;
    if (!this.done && !m.clock.woke && this.door === home) return;
    if (m.clock.woke && p.z < 1.24 && Math.abs(p.x) < 1.6) return 'leave';
    return available[0] ?? 'leave';
  }
  get action() {
    return stops[this.next]?.label;
  }
  // Allow a direct tap on any unfinished station, even out of order.
  get stations() {
    const m = this.city;
    if (!m.atHome || this.locked || !m.clock.canSkip || m.clock.canSleep) return [];
    return morning.filter((_, i) => !(this.done & (1 << i)));
  }
  hint(touch) {
    const m = this.city,
      c = m.clock,
      kind = this.next;
    const station = stops[kind];
    if (!station) return;
    if (kind === 'driveway')
      return [station.title, this.walk ? 'Move to take over' : 'Walk right to pick your ride.'];
    if (this.opening && firstDay[kind]) {
      if (this.motion || kind === 'wake' || (this.walk && kind === 'leave')) return firstDay[kind];
      if (this.walk) return [roomGoals[kind], 'Move to take over'];
      const [x, z] = station.point;
      const p = local(m.p, this.door);
      const angle = Math.atan2(x - p.x, z - p.z);
      const arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][(8 + Math.round((angle * 4) / Math.PI)) % 8];
      const near = Math.hypot(x - p.x, z - p.z) < 1.04;
      const goal = (near ? '' : arrow + '  ') + roomGoals[kind];
      if (kind === 'leave') return [goal, 'Your car and bike are outside.'];
      const use = touch ? 'tap ' + station.label : 'press E';
      return [
        goal,
        near ? (touch ? 'Tap ' + station.label : 'Press E to interact') : 'Walk to the ring or ' + use,
      ];
    }
    if (kind === 'wake') {
      const n = c.missedCount;
      return [
        n === 2 ? 'Slept through both meetings' : n ? 'Missed the stand-up' : 'Good morning, Miwl',
        n
          ? (n === 2 ? c.host(0).first + ' and ' + c.host(1).first : c.host(0).first) +
            ' covered for you. Check the clock.'
          : c.off
            ? 'A quiet morning at home.'
            : c.site.building + ' · Stand-up at 9 AM',
      ];
    }
    if (kind === 'sleep')
      return [
        this.motion ? 'Good night, Miwl' : station.title,
        'Alarm · ' + timeLabel(c.wake) + (c.wakeRisk ? ' · ' + c.wakeRisk : ''),
      ];
    if (kind === 'enter') return [this.door.building, 'Walk through the sliding doors.'];
    if (c.day === 1 && m.firstShift?.state?.code.length === 3 && !c.off) {
      const lines = {
        wash: 'Cold water. Warmest regards.',
        dress: 'Smart casual. Panic formal.',
        eat: 'Chai for me. Two parathas for lunch.',
      };
      if (kind === 'leave') return ['First commute', 'Head out to your car or bike for North Gate.'];
      if (lines[kind])
        return [
          lines[kind],
          this.motion
            ? {
                wash: 'Even the tap has no chill.',
                dress: 'Laptop, charger, emotional baggage.',
                eat: 'Chai hotter than the team chat.',
              }[kind]
            : station.minutes + ' min · ' + (this.walk ? 'Walking over…' : station.label + ' to continue.'),
        ];
    }
    if (c.today.running && kind === 'eat')
      return [
        c.today.breakfast,
        this.motion
          ? c.site.building + ' · ' + (c.next?.title ?? 'Packed and ready')
          : station.minutes + ' min · ' + station.label + ' to continue.',
      ];
    if (kind === 'leave')
      return [
        'Ready to go',
        c.off ? 'Your rides are outside.' : 'Drive to ' + c.site.building + ' or take the bike.',
      ];
    return [
      station.title,
      station.minutes +
        ' min · ' +
        (this.walk
          ? 'Walking over…'
          : this.motion
            ? 'Getting ready…'
            : 'Walk over or use ' + station.label + '.'),
    ];
  }
  // Use collision-tested waypoints for optional assisted walking. Directional
  // input always gives control back, including on the way to the car.
  path(goal) {
    const m = this.city,
      door = this.door;
    const nodes = [
      m.p,
      goal,
      ...[
        [0, 1.2],
        [0, 3.2],
        [-1.7, 3.12],
        [-1.72, 5.9],
        [3.1, 5.85],
        [3, 1.3],
        [0, -1.75],
        [9.4, -1.75],
        [9.4, 0.4],
        [13.5, 0.4],
      ].map((a) => world(door, ...a)),
    ];
    const from = [-1],
      queue = [0];
    for (const i of queue) {
      const a = nodes[i];
      for (let j = 1; j < nodes.length; j++) {
        if (from[j] !== undefined) continue;
        const b = nodes[j],
          n = Math.ceil(distance(a, b) / 0.085);
        let clear = true;
        for (let k = 1; k <= n; k++) {
          const p = { x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n };
          if (m.blocked(p, 0.48, 0, null, true)) {
            clear = false;
            break;
          }
        }
        if (!clear) continue;
        from[j] = i;
        if (j === 1) {
          const points = [];
          for (let v = 1; v; v = from[v]) points.unshift(nodes[v]);
          return points;
        }
        queue.push(j);
      }
    }
  }
  start(kind = this.next) {
    const m = this.city;
    if (!kind || this.busy || (kind !== this.next && !this.stations.includes(kind))) return false;
    if (kind === 'wake') {
      this.pose(kind);
      return true;
    }
    if (!m.clock.canSkip) return false;
    if (kind === 'leave') this.putCars();
    const target =
      kind === 'leave'
        ? this.opening && !m.pool.trip
          ? stops.driveway.point
          : [local(m.car, this.door).x, 0.49]
        : stops[kind].point;
    return this.walkTo(kind, world(this.door, ...target));
  }
  takeRide(kind) {
    const m = this.city;
    if (!this.driveway || this.busy || !m.clock.canSkip || !['bike', 'car'].includes(kind)) return false;
    const v = m[kind];
    if (m.near === v && distance(v, m.p) < 2.6) {
      m.board(v);
      return true;
    }
    const q = local(v, this.door);
    const curb = Math.max(2.3, (Math.abs(Math.cos(v.yaw)) * v.d) / 2 + 0.8);
    return this.walkTo(kind, world(this.door, q.x, q.z - curb));
  }
  walkTo(kind, target) {
    const m = this.city;
    const points = this.path(target);
    if (!points) {
      m.message('Move into the open and try again.');
      return false;
    }
    this.walk = { kind, points, elapsed: 0, align: morning.includes(kind) && distance(m.p, target) < 1.04 };
    m.look = m.pitch = 0;
    m.yaw = facing(this.door);
    return true;
  }
  depart() {
    const m = this.city;
    this.opening = false;
    if (!m.job && !m.story.race && !m.clock.off && (!m.pin || m.pin === this.door) && m.clock.now < 1080) {
      m.pin = m.clock.site;
      this.commuting = true;
    }
    m.dirty = true;
  }
  pose(kind) {
    const m = this.city;
    this.walk = null;
    Object.assign(m.p, { vx: 0, vz: 0, vy: 0, y: 0 });
    if (kind === 'car' || kind === 'bike') {
      if (m.near === m[kind]) m.board(m.near);
      return;
    }
    if (kind === 'enter' || kind === 'leave' || kind === 'driveway') {
      m.save();
      return;
    }
    this.motion = { kind, t: 0, duration: m.settings.reduced ? 0.48 : stops[kind].seconds };
    m.events.push([kind === 'wake' ? 'hello' : kind === 'sleep' ? 'bed' : kind]);
  }
  tick(dt, i) {
    const m = this.city,
      c = m.clock;
    if (this.walk && ((!this.walk.align && moving(i)) || (this.walk.elapsed += dt) > 9)) {
      this.walk = null;
      return false;
    }
    if (this.walk) {
      const { points, kind } = this.walk,
        goal = points[0],
        p = m.p;
      const pace = m.atHome ? (this.opening ? 5.1 : 3.75) : 5.8;
      const speed = Math.min(distance(p, goal) / dt, pace);
      const angle = Math.atan2(goal.x - p.x, goal.z - p.z);
      Object.assign(p, { vx: Math.sin(angle) * speed, vz: Math.cos(angle) * speed, y: 0, vy: 0 });
      const inside = m.atHome;
      m.move(dt);
      if (!inside && m.atHome) {
        if (m.pin === this.door) m.pin = null;
        m.events.push(['hello']);
      }
      if (inside && !m.atHome) this.depart();
      if (distance(p, goal) < 0.004) {
        points.shift();
        if (!points.length) this.pose(kind);
      } else if (!p.vx && !p.vz) {
        this.walk = null;
      }
      return true;
    }
    if (this.motion) {
      const a = this.motion;
      a.t += dt;
      if (a.t >= a.duration) {
        this.motion = null;
        if (a.kind === 'sleep') {
          if (c.sleep()) m.events.push([c.missed ? 'alarm' : 'ding']);
        } else {
          if (a.kind === 'wake') c.report = false;
          else {
            this.done |= 1 << morning.indexOf(a.kind);
            c.advance(c.now + stops[a.kind].minutes);
          }
          m.save();
        }
      }
      return true;
    }
    if (this.inBed) {
      if (i.action || moving(i) || i.jump) this.start('wake');
      return true;
    }
    return false;
  }
}
