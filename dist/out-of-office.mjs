import { pods, cabinBack, cabinFront, meetingAt } from './visit.mjs';

const range = 24;
const partitions = pods.flatMap((p) => [
  { x: p.x, z: p.z - 1.773, w: p.w, d: 0.14, h: 1.58 },
  { x: p.x, z: p.z + 1.773, w: p.w, d: 0.14, h: 1.58 },
  { x: p.x + Math.sign(p.x) * 2.22, z: p.z, w: 0.16, d: 3.61, h: 1.58 },
]);
const lerp = (x, y, t) => x + (y - x) * t;
const clamp = (x) => Math.max(0, Math.min(x, 1));

// Fraction of the shot before the first intersection with a rotated
// obstacle. All coordinates are relative to the floor the owl stands on.
function cover(o, p, dx, dz, y, dy, f) {
  const x = p.x - o.x,
    z = p.z - o.z;
  const c = o.yaw ? Math.cos(o.yaw) : 1,
    s = o.yaw ? Math.sin(o.yaw) : 0;
  const sx = x * c - z * s,
    sz = x * s + z * c;
  const vx = dx * c - dz * s || 1e-9,
    vz = dx * s + dz * c || 1e-9;
  const w = o.w / 2,
    d = o.d / 2;
  const x1 = (-w - sx) / vx,
    x2 = (w - sx) / vx,
    z1 = (-d - sz) / vz,
    z2 = (d - sz) / vz;
  const enter = Math.max(0, Math.min(x1, x2), Math.min(z1, z2));
  const leave = Math.min(f, Math.max(x1, x2), Math.max(z1, z2));
  if (enter > leave) return f;
  const top = o.h ?? 1.65;
  if (y + dy * enter < top) return enter;
  return dy < 0 && y + dy * leave < top ? (top - y) / dy : f;
}

// The code is deliberately session-only. Hits belong to the live
// character, never the colleague's saved relationship or case file.
export class OutOfOffice {
  constructor(city, scenery) {
    this.city = city;
    this.scenery = scenery;
    this.hits = new Set();
    this.rounds = 6;
    this.heat = this.cooldown = this.count = 0;
    this.siren = { gap: 42, fleeing: true };
  }
  get armed() {
    const m = this.city,
      r = m.office;
    return (
      m.mode === 'walk' &&
      !m.atHome &&
      !m.routine.locked &&
      !m.transition &&
      !m.pool.animation &&
      !m.after.game &&
      !m.people.current &&
      !m.clock.report &&
      !m.story.race &&
      !m.story.dialogue &&
      !m.story.inHearing &&
      !m.story.floor &&
      !m.desk.active &&
      !m.lunch.active &&
      (!r
        ? !m.roof
        : !r.ride && !r.seated && !r.presenting && (!r.upper || (r.p.z >= cabinBack && r.p.z < meetingAt)))
    );
  }
  get stars() {
    return Math.ceil(this.heat);
  }
  reset() {
    for (const a of this.hits) delete a.impact;
    this.hits.clear();
    this.shot = this.focus = null;
    this.heat = this.cooldown = 0;
    this.rounds = 6;
  }
  step(dt) {
    if (!this.armed) {
      if (this.focus || this.shot || this.hits.size || this.heat || this.rounds !== 6) this.reset();
      return;
    }
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (!this.cooldown && !this.rounds) {
      this.rounds = 6;
      this.city.events.push(['unlatch']);
    }
    if (this.shot && (this.shot.age += dt) > 0.69) this.shot = null;
    if (!this.shot) this.heat = Math.max(0, this.heat - dt * 0.52);
    this.siren.gap = 62 - this.heat * 13;
    for (const a of this.hits) {
      const hit = a.impact;
      hit.age += dt;
      if (hit.age >= hit.duration) {
        delete a.impact;
        this.hits.delete(a);
        continue;
      }
      const t = hit.age;
      hit.shock = Math.sin(Math.PI * clamp(t / 0.41));
      const fall = clamp((t - 0.055) / 0.34),
        rise = clamp((hit.duration - t) / 0.49);
      hit.down = fall * fall * (3 - 2 * fall) * (rise * rise * (3 - 2 * rise));
    }
  }
  // Enumerate only the current room and its actual cast. The lobby
  // actors and carpool walkers can replace the usual roster positions.
  targets(add) {
    const m = this.city,
      r = m.office;
    const visit = (a, site = r?.site) => {
      if (!a || a.commuting || a.fired || a.vacant || a.panel || a.impact || m.pool.away(a.staffId)) return;
      const x = a.x + (site?.x ?? 0),
        z = a.z + (site?.z ?? 0);
      const d = (x - m.p.x) ** 2 + (z - m.p.z) ** 2;
      if (d > range ** 2 || d < 0.16) return;
      const y = (r?.upper ? r.site.level : 0) + (a.boss || a.seated || a.desk ? 1.52 : 1.1);
      add(a, x, y, z, d);
    };
    if (!r) {
      for (const zone of m.life.blocks) {
        if (Math.abs(zone.b.x - m.p.x) > range + 34 || Math.abs(zone.b.z + 21 - m.p.z) > range + 32) continue;
        for (const a of zone.all) if (a !== zone.entry || a.z < zone.b.z) visit(a);
      }
    } else {
      const floor = m.life.floors[r.site.id];
      if (r.upper) {
        for (const person of floor.up) visit(person.a);
        visit(floor.visitor);
      } else {
        const pair = m.plots.sofa;
        const entry = m.life.blocks[r.site.id].entry;
        if (entry.z >= r.site.z) visit(entry, null);
        for (const person of floor.down) if (!pair || !floor.colleagues.includes(person.a)) visit(person.a);
        if (pair) for (const a of pair) if (!m.people.roster.get(a.staffId)?.a.commuting) visit(a);
      }
    }
    const team = m.pool.arrival;
    if (team && (r ? r === team.room && team.upstairs === r.upper : !team.upstairs)) {
      for (const a of team.walkers) if (r || a.z < 0) visit(a, team.site);
    }
  }
  // Cover applies both to assisted shots and to directly aimed taps.
  trace(x, y, z) {
    const m = this.city,
      r = m.office;
    const p = r?.p ?? m.p;
    const dx = x - m.p.x,
      dz = z - m.p.z,
      start = p.y + 1.03,
      dy = y - m.p.y - 1.03;
    let f = 1;
    if (r) {
      const near = r.upper ? cabinBack : 0,
        far = r.upper ? meetingAt : cabinFront;
      if (dx) f = Math.min(f, ((dx < 0 ? -9.7 : 9.7) - p.x) / dx);
      if (dz) f = Math.min(f, ((dz < 0 ? near : far) - p.z) / dz);
      if (r.upper) {
        for (const o of partitions) f = cover(o, p, dx, dz, start, dy, f);
        if (r.site.day === 1)
          for (const o of [pods[1], pods[3]]) f = cover({ ...o, h: 2.58 }, p, dx, dz, start, dy, f);
      }
    } else {
      for (const o of this.scenery) {
        if (Math.abs(o.x - p.x) > range + o.w * 0.5 || Math.abs(o.z - p.z) > range + o.d * 0.5) continue;
        f = cover(o, p, dx, dz, start, dy, f);
      }
      for (const v of m.vehicles) f = cover(v, p, dx, dz, start, dy, f);
      for (const v of m.traffic)
        if (Math.abs(v.x - p.x) < 30 && Math.abs(v.z - p.z) < 30) f = cover(v, p, dx, dz, start, dy, f);
    }
    return clamp(f);
  }
  fire({ actor, x, y, z } = {}) {
    if (!this.armed || this.cooldown || !Number.isFinite(x + y + z)) return false;
    const m = this.city,
      p = m.p;
    const dist = Math.hypot(x - p.x, z - p.z);
    const f = Math.min(this.trace(x, y, z), range / Math.max(0.001, dist));
    let target = null;
    if (actor && f >= 0.999)
      this.targets((a, tx, ty, tz) => {
        if (a === actor && Math.hypot(tx - x, ty - y, tz - z) < 0.7) target = a;
      });
    const heading = Math.atan2(x - p.x, p.z - z);
    this.rounds--;
    this.cooldown = this.rounds ? 0.245 : 1.04;
    this.heat = Math.min(3, this.heat + (target ? 0.86 : 0.46));
    this.shot = {
      age: 0,
      heading,
      hit: !!target,
      x: lerp(p.x, x, f),
      y: lerp(p.y + 1.03, y, f),
      z: lerp(p.z, z, f),
      number: ++this.count,
    };
    m.events.push(['gunshot']);
    if (target) {
      target.impact = {
        age: 0,
        shock: 0,
        down: 0,
        heading,
        duration: target.desk || target.seated ? 1.65 : 2.16,
        calm: !!m.settings.reduced,
      };
      this.hits.add(target);
      if (m.life.bubble?.actor === target) m.life.bubble = null;
      m.events.push(['gunHit']);
    }
    return true;
  }
}
