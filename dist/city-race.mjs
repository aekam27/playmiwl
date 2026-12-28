import { tune } from './wallet.mjs';
// The dispatch routes follow the road grid in metres. Sample both drivers
// by distance so bends, wheel rotation and timing agree at any frame rate.
const pi = Math.PI;
const mix = (a, b, t) => a + (b - a) * t;
const limit = (x, a, b) => Math.max(a, Math.min(b, x));
const move = (a, b, d) => a + limit(b - a, -d, d);
const line = (a, b, t) => ({ x: mix(a.x, b.x, t), z: mix(a.z, b.z, t) });
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function smoothRoute(points) {
  const path = [{ ...points[0], at: 0 }];
  function add(p) {
    const a = path.at(-1),
      len = gap(a, p);
    if (len < 0.001) return;
    a.yaw = Math.atan2(p.x - a.x, p.z - a.z);
    path.push({ ...p, at: a.at + len, yaw: a.yaw });
  }
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1],
      b = points[i],
      c = points[i + 1];
    const radius = Math.min(11, gap(a, b) * 0.46, gap(b, c) * 0.46);
    const enter = line(b, a, radius / gap(a, b)),
      exit = line(b, c, radius / gap(b, c));
    add(enter);
    for (let j = 1; j <= 24; j++) {
      const t = j / 24;
      add(line(line(enter, b, t), line(b, exit, t), t));
    }
  }
  add(points.at(-1));
  return path;
}

export function sample(path, at, offset = 0) {
  let low = 0,
    high = path.length - 1;
  while (high - low > 1) {
    const i = (high + low) >> 1;
    if (path[i].at <= at) low = i;
    else high = i;
  }
  const a = path[low],
    b = path[high];
  const t = limit((at - a.at) / (b.at - a.at), 0, 1);
  const yaw = a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * t;
  return { x: mix(a.x, b.x, t) + offset * Math.cos(yaw), z: mix(a.z, b.z, t) - offset * Math.sin(yaw), yaw };
}

export class DispatchRace {
  constructor(stage, start, target, saved) {
    this.stage = stage;
    this.start = start;
    this.target = target;
    // Approach the finish from the west and pull onto the curb, clear of
    // the doors and the vehicle for the following morning.
    const end = { x: target.x - 4, z: target.z - 7.2 };
    const road = target.z - 15,
      alternate = road + (road === 156 ? -78 : 78);
    const retry = start.retry;
    const bends = retry
      ? [
          [target.x + 33, road],
          [target.x + 33, alternate],
          [target.x - 33, alternate],
          [target.x - 33, road],
        ]
      : stage.day === 0
        ? [
            [-33, 0],
            [-33, 78],
            [33, 78],
            [33, 0],
          ]
        : stage.day === 1
          ? [
              [99, 0],
              [99, 156],
              [33, 156],
              [33, 78],
            ]
          : [
              [-33, 0],
              [-33, 156],
            ];
    const dir = retry || stage.day === 1 ? 1 : -1;
    this.path = smoothRoute([
      start,
      { x: start.x + dir * 6, z: start.z },
      ...bends.map(([x, z]) => ({ x, z })),
      { x: end.x - 7, z: end.z },
      end,
    ]);
    this.length = this.path.at(-1).at;
    this.markers = [0.21, 0.5, 0.77].map((fraction, i) => {
      const at = this.length * fraction,
        side = i === 1 ? 1 : -1;
      return { ...sample(this.path, at, side * 1.75), at, side };
    });
    const ok = (n, max) => (Number.isFinite(n) && n >= 0 && n <= max ? n : 0);
    this.at = ok(saved?.at, this.length);
    this.enemy = ok(saved?.enemy, this.length);
    this.elapsed = ok(saved?.elapsed, 1e6);
    this.speed = ok(saved?.speed, 43);
    this.fuel = saved ? ok(saved.fuel, 5) : 2.4;
    this.lane = limit(Number(saved?.lane) || 0, -1.75, 1.75);
    this.scans = ok(saved?.scans, 3);
    this.first = saved?.first === true;
    this.next = this.markers.filter((o) => o.at <= this.at).length;
    this.enemySpeed = ok(saved?.enemySpeed, 38);
    this.rival = sample(this.path, this.enemy, -4.35);
  }
  snapshot() {
    const { at, enemy, elapsed, speed, fuel, lane, scans, enemySpeed } = this;
    return { at, enemy, elapsed, speed, fuel, lane, scans, enemySpeed, first: this.first };
  }
  place(m) {
    const v = m.ride;
    const lane = this.lane * Math.min(1, this.at / 15, (this.length - this.at) / 17);
    const { x, z, yaw } = sample(this.path, this.at, lane);
    Object.assign(v, { x, z, yaw });
    m.speed = this.speed;
    m.yaw = yaw;
    Object.assign(m.p, { x, z, y: 0, vx: this.speed * Math.sin(yaw), vz: this.speed * Math.cos(yaw), vy: 0 });
    this.rival = sample(this.path, this.enemy, -4.35);
  }
  // Look into the next bend and slow both riders before the turn.
  // The timed line is before the pull-in so stopping cannot change a win.
  cap(at) {
    const before = sample(this.path, at - 6).yaw,
      after = sample(this.path, at + 13).yaw;
    return 40 - 25 * Math.min(1, Math.abs(Math.sin(after - before)));
  }
  step(m, dt, i) {
    const a = this.stage;
    this.elapsed += dt;
    const bike = a.day === 1;
    const kit = tune[m.wallet?.level[bike ? 'bike' : 'car'] ?? 0];
    const line = this.length - 18;
    const arriving = this.at >= line;
    const turbo = (m.turbo = !!(!arriving && (i.boost || i.up) && this.fuel > 0 && i.forward > 0));
    if (turbo) this.fuel = Math.max(0, this.fuel - dt);
    m.braking = i.forward < 0;
    m.steer += (i.side - m.steer) * (1 - Math.exp(-12 * dt));
    this.lane = move(this.lane, limit(i.side * 2, -1.75, 1.75), dt * 5.9 * kit.grip);
    const top = bike ? 26 : 23;
    const target =
      limit(i.forward * 1.45, 0, 1) * Math.min(this.cap(this.at), (top + (turbo ? 12 : 0)) * kit.speed);
    if (arriving) {
      m.braking = true;
      this.speed = Math.min(Math.max(3, this.speed), Math.sqrt(36 * (this.length - this.at)));
    } else
      this.speed = move(
        this.speed,
        target,
        dt * (m.braking || target < this.speed ? 32 * kit.brake : (turbo ? 21 : 14) * kit.accel),
      );
    const last = this.at;
    const distance = Math.min(this.length - this.at, this.speed * dt);
    this.at += distance;
    m.ride.roll += distance;
    if (this.elapsed > a.headStart / 155) {
      const limit = Math.min(this.cap(this.enemy), top * a.pace);
      this.enemySpeed = move(this.enemySpeed, limit, dt * (limit < this.enemySpeed ? 32 : 14));
      this.enemy = Math.min(this.length, this.enemy + this.enemySpeed * dt);
    }
    if (last < line && this.at >= line) this.first = this.enemy < this.at;
    this.place(m);
    const marker = this.markers[this.next];
    if (marker && this.at >= marker.at) {
      this.next++;
      if (this.lane * marker.side > 0.46) {
        this.scans++;
        this.fuel = Math.min(5, this.fuel + 1.55);
        m.events.push(['ding']);
      } else m.events.push(['click']);
    }
    return this.at >= this.length;
  }
}
