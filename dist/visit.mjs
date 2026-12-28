// Walk from street level to today's meeting. Coordinates are in metres,
// with +z going into the building. Art and physics share the same plan.
export const visits = [
  {
    building: 'North Gate',
    floor: 7,
    suite: 'Operations',
    meeting: 'Route review',
    host: 'Bramble',
    colour: 0x28c9b3,
    sky: 0,
    friend: 'Nia',
    side: -1,
    role: 'Dispatch',
    tip: 'I’ll open the garage exit. You can leave before Bramble.',
    perk: 'Head start in the rally',
  },
  {
    building: 'Night Depot',
    floor: 11,
    suite: 'Byte Tech',
    meeting: 'Incident review',
    host: 'Byte',
    colour: 0x8792ff,
    sky: 1,
    friend: 'Sam',
    side: 1,
    role: 'IT support',
    tip: 'Byte took the main road. My bike’s by the service exit. Take it!',
    perk: 'Head start on the bike',
  },
  {
    building: 'Backup Vault',
    floor: 16,
    suite: 'Bookings',
    meeting: 'Demo rehearsal',
    host: 'Vesper',
    colour: 0xf88e62,
    sky: 2,
    friend: 'Ari',
    side: -1,
    role: 'Quality team',
    tip: 'I saw Pip run the test. If anyone stops you on the way to the demo, I’ll back you up.',
    perk: 'Cover for one mistake',
  },
  {
    building: 'Meridian',
    floor: 24,
    suite: 'Night Desk',
    meeting: 'A private word',
    host: 'Pip',
    colour: 0x56c3fb,
    sky: 0,
    friend: 'Jo',
    side: 1,
    role: 'Night shift',
    tip: 'Those messages about you were cruel. I’ll sign for the shuttle. My whole team takes it.',
    perk: 'One signed reply before takeoff',
  },
  {
    building: 'The Exchange',
    floor: 32,
    suite: 'Executive',
    meeting: 'Badge check',
    host: 'Byte',
    colour: 0xffc257,
    sky: 2,
    friend: 'Kai',
    side: -1,
    role: 'Board clerk',
    tip: 'I’ll put the original log on the screen. That gives you longer to answer Byte.',
    perk: 'Extra time for each claim',
  },
];
export const pods = [-1, 1].flatMap((s) => [21.1, 28.4].map((z) => ({ x: 4.6 * s, z, w: 4.62, d: 3.7 })));
export const liftAt = 13.5,
  liftDepth = 4.6,
  entrance = 0,
  meetingAt = 32.3,
  seatAt = 35.35;
export const cabinFront = liftAt - liftDepth / 2,
  cabinBack = liftAt + liftDepth / 2;
export const lobbyFurniture = [
  { x: -5.4, z: 6, w: 5.6, d: 2.6 },
  { x: 5.7, z: 6, w: 4.6, d: 3.2 },
  ...[-1, 1].flatMap((s) =>
    [-2.1, 1.65, 9.8].map((z) => ({ x: s * (z < 0 ? 4.8 : z === 1.65 ? 7.8 : 3.7), z, w: 1.25, d: 1.25 })),
  ),
];
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const ease = (n) => {
  const a = clamp(n, 0, 1);
  return a * a * (3 - 2 * a);
};
const approach = (a, b, amount) => a + clamp(b - a, -amount, amount);
const gap = (p, x, z) => Math.hypot(p.x - x, p.z - z);
// Crossing the threshold changes coordinate systems. Both sides must
// accept the same centre positions, including a slide along either jamb.
const visitorRadius = 0.43,
  halfOpening = 2;
export const entryLimit = halfOpening - visitorRadius;
const walls = (z) => [-1, 1].map((s) => ({ x: s * (halfOpening + 4.05), z, w: 8.1, d: 0.27 }));
const ground = [
  ...walls(entrance),
  ...lobbyFurniture,
  { x: -6.07, z: -5.67, w: 2.44, d: 1.16 },
  ...[-1, 1].map((s) => ({ x: s * 7.8, z: -2.63, w: 3.71, d: 2.2 })),
];
const upstairs = [
  ...pods,
  ...walls(meetingAt),
  { x: 0, z: 38.35, w: 6.8, d: 4.6 },
  { x: 0, z: seatAt, w: 0.92, d: 1.11 },
  ...[-1, 1].map((s) => ({ x: s === -1 ? -9.33 : 7.7, z: 31.35, w: 1.2, d: 1.2 })),
];
// Slide along the near face of a wall rather than stopping both axes.
// One fixed step is always shorter than the collision radius.
function move(p, axis, dt, solids) {
  const other = axis === 'x' ? 'z' : 'x',
    v = axis === 'x' ? 'vx' : 'vz';
  p[axis] += p[v] * dt;
  for (const wall of solids) {
    if (wall.commuting) continue;
    const dx = wall.w / 2 + visitorRadius,
      dz = wall.d / 2 + visitorRadius;
    if (
      Math.abs(p[other] - wall[other]) + 1e-7 >= (axis === 'x' ? dz : dx) ||
      Math.abs(p[axis] - wall[axis]) + 1e-7 >= (axis === 'x' ? dx : dz)
    )
      continue;
    p[axis] = wall[axis] + Math.sign(p[axis] - wall[axis]) * (axis === 'x' ? dx : dz);
    p[v] = 0;
  }
}
export class OfficeVisit {
  constructor(week, gentle = false, reduced = false) {
    this.week = week;
    this.site = visits[Math.min(4, week.day)];
    this.gentle = gentle;
    this.reduced = reduced;
    this.visit = true;
    this.events = [];
    this.time = this.stop = this.grace = this.door = this.meetingDoor = 0;
    this.started = false;
    this.seated = week.arrival === 'table' || week.page !== 'choice';
    this.upper = this.seated || week.arrival === 'office';
    this.height = this.upper ? 1 : 0;
    this.side = this.site.side;
    this.friend = { x: this.side * 4.1, z: 25.55, w: 0.73, d: 0.65 };
    this.plaza = [...ground, { x: 8.03, z: -6.73, w: week.day === 1 ? 8.48 : 4.28, d: 2.2 }];
    this.walls = [
      ...upstairs,
      ...[-1, 1].map((s) => ({ x: s * 8.79, z: 17.31, w: 1.21, d: 1.22 })),
      this.friend,
    ];
    this.p = {
      x: 0,
      z: this.seated ? seatAt : this.upper ? 17.35 : week.arrival === 'lobby' ? 6.5 : -7.3,
      y: 0,
      vx: 0,
      vz: 0,
      vy: 0,
    };
    this.cleared = week.passage || this.seated || week.day === 3;
    this.dogX = 0;
    this.carDoor = this.exitDoor = 0;
    this.ride = null;
  }
  get cleared() {
    return this.passed || !!this.week.invited;
  }
  set cleared(value) {
    this.passed = value;
  }
  get floor() {
    return Math.round(this.site.floor * this.height);
  }
  get level() {
    return this.floor ? 'L' + this.floor : 'G';
  }
  get tipContact() {
    return this.friend.commuting
      ? this.arrival?.walkers.find((a) => a.id === this.friend.staffId && a.desk)
      : this.friend;
  }
  get nearFriend() {
    const coworker = this.tipContact;
    return this.upper && !!coworker && gap(this.p, coworker.x, coworker.z) < 2.28;
  }
  get upstairsGate() {
    return (
      this.upper && !this.cleared && this.p.z > 25.7 && (this.week.day === 4 || Math.abs(this.p.x) < 2.42)
    );
  }
  get byLift() {
    return Math.abs(this.p.x) < 2.25 && (this.upper ? this.p.z <= 16.85 : this.p.z >= 8.35);
  }
  get atSeat() {
    return this.upper && this.p.z > 32.88 && Math.abs(this.p.x) < 3.48;
  }
  get location() {
    return this.ride
      ? 'Lift'
      : !this.upper
        ? this.p.z < 0
          ? 'Plaza'
          : 'Lobby'
        : this.p.z > meetingAt
          ? 'Meeting room'
          : this.site.suite;
  }
  get target() {
    if (!this.upper)
      return { x: 0, z: this.p.z < -0.5 ? 0 : Math.abs(this.p.x) > 2.5 && this.p.z < 4 ? 3.27 : 10.56 };
    const z = this.p.z;
    if (Math.abs(this.p.x) > 7.26 && z < 30.8)
      return { x: this.p.x, z: this.week.day === 4 && !this.cleared ? 27.07 : 31.08 };
    if (Math.abs(this.p.x) > 2.2 && z < 30.8) return { x: 0, z: z < 19 ? 18 : z < 26.7 ? 24.8 : 31.1 };
    return { x: 0, z: z < 31 ? meetingAt : seatAt - 0.38 };
  }
  get action() {
    if (this.ride) return 'Riding';
    if (this.byLift) return this.upper ? 'Go down' : 'Lift to L' + this.site.floor;
    if (this.atSeat) return 'Sit down';
    if (this.nearFriend) return 'Talk';
    if (this.upstairsGate) return ['Jump', 'Wait', 'Talk to Pip', '', 'Show pass'][this.week.day];
    return 'Jump';
  }
  get task() {
    const s = this.site;
    if (this.ride)
      return [
        'Glass lift',
        this.ride.up ? 'Going up to ' + s.suite + ' on level ' + s.floor + '.' : 'Returning to the lobby.',
      ];
    if (this.byLift)
      return this.upper
        ? ['Return lift', 'Move forward to stay on this floor.']
        : [
            'Take the lift to ' + s.suite,
            'Ride to level ' + s.floor + ' for your meeting with ' + s.host + '.',
          ];
    if (!this.upper)
      return this.p.z < 0
        ? ['Enter ' + s.building, 'Meet ' + s.host + ' upstairs in ' + s.suite + '.']
        : ['Find the lift', 'Walk through reception to the gold circle.'];
    if (this.atSeat) return [s.meeting, 'Take your seat across from ' + s.host + '.'];
    if (this.nearFriend)
      return [
        s.friend + ' · ' + s.role,
        this.week.helped ? s.perk : 'Talk to ' + s.friend + ' before the meeting.',
      ];
    if (this.upstairsGate)
      return [
        ['Bramble sent Biscuit', 'Time your jump or take an outside aisle.'],
        ['Byte is spreading a rumour', 'Stand still until the chatter stops, or go around.'],
        ['Vesper ordered Pip to block you', 'Talk to Pip or use the outside aisle.'],
        null,
        ['Byte locked the gate', 'Show Security your pass to reach the hearing.'],
      ][this.week.day];
    if (this.p.z > 30) return ['Meet ' + s.host, 'Walk through the glass doors to the empty chair.'];
    return [
      s.meeting + ' with ' + s.host,
      this.week.helped
        ? 'Meet ' + s.host + ' through the glass doors.'
        : 'Optional · Talk to ' + s.friend + ' at the ' + (s.side < 0 ? 'left' : 'right') + ' desk.',
    ];
  }
  checkpoint(place) {
    this.week.arrival = place;
    this.week.save();
  }
  clear(msg) {
    this.cleared = this.week.passage = true;
    this.week.save();
    this.events.push(['dodged', msg]);
  }
  board() {
    this.ride = { up: !this.upper, startX: this.p.x, startZ: this.p.z, clock: 0 };
    this.p.vx = this.p.vz = 0;
    this.events.push(['lift']);
  }
  travel(dt) {
    const r = this.ride,
      p = this.p;
    const before = r.clock,
      t = (r.clock += dt * (this.reduced ? 2.5 : 1));
    // Open, board, close, accelerate and brake, then step through the opposite doors.
    const boarding = ease((t - 0.24) / 0.78),
      leaving = ease((t - 2.84) / 0.66);
    const previous = ease(t / 0.38) - ease((t - 1.05) / 0.39),
      next = ease((t - 2.64) / 0.35) - ease((t - 3.51) / 0.37);
    this.carDoor = r.up ? previous : next;
    this.exitDoor = r.up ? next : previous;
    this.height = r.up ? ease((t - 1.44) / 1.2) : 1 - ease((t - 1.44) / 1.2);
    p.x = r.startX * (1 - boarding);
    p.z = r.startZ + (liftAt - r.startZ) * boarding + (r.up ? 3.93 : -5.6) * leaving;
    p.vz = (r.up ? 1 : -1) * ((boarding > 0 && boarding < 1) || (leaving > 0 && leaving < 1) ? 4.6 : 0);
    if (before < 2.64 && t >= 2.64) this.events.push(['ding']);
    if (t >= 3.88) {
      this.upper = r.up;
      this.ride = null;
      p.vz = 0;
      this.checkpoint(this.upper ? 'office' : 'lobby');
    }
  }
  stand() {
    if (!this.seated || this.week.page !== 'choice') return;
    this.seated = false;
    this.p.z = 33.98;
    this.meetingDoor = 1;
    this.checkpoint('office');
  }
  step(dt, side, forward, action) {
    if (this.seated) return;
    const p = this.p,
      w = this.week;
    this.time += dt;
    this.dogX = 1.97 * Math.sin(this.time * (this.gentle ? 2 : 3.07));
    if (this.ride) return this.travel(dt);
    this.started ||= !!(side || forward || action);
    this.grace = Math.max(0, this.grace - dt);
    if (action && p.y === 0) {
      if (this.byLift) return this.board();
      if (this.atSeat) {
        Object.assign(p, { x: 0, z: seatAt, vx: 0, vz: 0 });
        this.seated = true;
        this.checkpoint('table');
        this.events.push(['hello']);
        return;
      }
      if (this.nearFriend) {
        w.contacts |= 1 << w.day;
        w.save();
        this.events.push(['tip', this.site.friend + ' · “' + this.site.tip + '”']);
      } else if (this.upstairsGate && w.day === 2)
        this.clear('Pip · “He said to stop you. Go. I’ll take the heat.”');
      else if (this.upstairsGate && w.day === 4)
        this.clear(
          w.ally
            ? 'Pip confirms your badge.'
            : w.timestamp
              ? 'Your timestamp checks out.'
              : 'The driver vouches for you.',
        );
      else if (this.action === 'Jump') {
        p.vy = 7.1;
        this.events.push(['jump']);
      }
    }
    const step = 1 - Math.exp(-dt * 19),
      speed = 5.95 / Math.max(1, Math.hypot(side, forward));
    p.vx += (side * speed - p.vx) * step;
    p.vz += (forward * speed - p.vz) * step;
    p.y = Math.max(0, p.y + p.vy * dt);
    p.vy = p.y ? p.vy - 20 * dt : 0;
    const walls = this.upper ? this.walls : this.plaza;
    move(p, 'x', dt, walls);
    move(p, 'z', dt, walls);
    p.x = clamp(p.x, -9.18, 9.18);
    p.z = this.upper
      ? clamp(p.z, this.frontLimit ?? cabinBack + 0.46, this.backLimit ?? 36)
      : clamp(p.z, -8.5, cabinFront - 0.46);
    this.door = approach(this.door, Math.abs(p.z) < 3.5 && Math.abs(p.x) < 3 ? 1 : 0, dt * 3.4);
    this.meetingDoor = approach(
      this.meetingDoor,
      Math.abs(p.z - meetingAt) < 3.45 && Math.abs(p.x) < 3 ? 1 : 0,
      dt * 3.4,
    );
    if (!this.upper) {
      if (p.z > 1 && w.arrival !== 'lobby') this.checkpoint('lobby');
      if (p.z < -1 && w.arrival === 'lobby') this.checkpoint('street');
      return;
    }
    if (this.cleared) return;
    if (w.day === 0) {
      if (!this.grace && gap(p, this.dogX, 28.4) < 0.96 && p.y < 0.68) {
        p.z = 26.45;
        p.vz = 0;
        this.grace = 1.8;
        this.events.push(['bark', 'Biscuit! Jump, dodge or use the side aisle.']);
      }
    } else if (Math.abs(p.x) < (w.day === 4 ? 10 : 2.4) && p.z >= 27.35) {
      p.z = 27.35;
      p.vz = 0;
    }
    if (w.day === 1 && this.upstairsGate) {
      this.stop = side || forward || p.y ? 0 : this.stop + dt;
      if (this.stop > 0.84) this.clear('The rumour faded. Byte has nothing to quote.');
    } else this.stop = 0;
    if (!this.cleared && p.z > 29.45)
      this.clear(w.day === 0 ? 'Security cleared. Good boy.' : 'You took the quiet way round.');
  }
}
