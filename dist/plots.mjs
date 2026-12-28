import { schemes, schemeFor, stations } from './plot-lines.mjs';

// Slots 0–12 are the existing project meetings. A signed appraisal, payroll
// decision or recurring review keeps its own copy after the live file closes.
export const promotion = 13,
  payroll = 14,
  appraisal = 15;
// These are the contacts who supply the originals for the story. They can
// sign a motion, but the two authors of a doctored copy come from the staff.
export const canAlter = (id) => id % 32 !== 23;
const bit = (n) => 1 << n;
const match = (file, group) =>
  group?.oppose.length >= 2 && file?.ids.every((id) => group.oppose.includes(id));
function pair(roster, ids) {
  return Array.isArray(ids) && ids.length === 2 && ids[0] !== ids[1] && ids.every((id) => roster.has(id));
}
export function signedExposure(roster, groups, proof) {
  if (
    !Number.isInteger(proof?.kind) ||
    !schemes[proof.kind] ||
    !pair(roster, proof.ids) ||
    !match(proof, groups)
  )
    return;
  return { kind: proof.kind, ids: [...proof.ids] };
}
export function finding(roster, proof) {
  const [a, b] = proof.ids.map((id) => roster.get(id).name);
  return a + ' and ' + b + ' · Objection struck. ' + schemes[proof.kind].reason;
}
export class OfficePlots {
  constructor(city, saved) {
    this.city = city;
    this.files = Array(16).fill(null);
    const roster = city.people.roster;
    if (Array.isArray(saved))
      for (let slot = 0; slot < this.files.length; slot++) {
        const f = saved[slot];
        if (
          !pair(roster, f?.ids) ||
          ![0, 1, 2, 3].includes(f.mask) ||
          f.kind !== schemeFor(slot, city.tenure.reviewNo) ||
          (slot === appraisal && f.period !== city.tenure.reviewNo)
        )
          continue;
        const tip = roster.has(f.tip) && !f.ids.includes(f.tip) ? f.tip : null;
        const heard = f.heard === true;
        if (f.mask && tip === null && !heard) continue;
        this.files[slot] = {
          ids: f.ids,
          tip,
          alerted: f.alerted === true,
          kind: f.kind,
          period: slot === appraisal ? f.period : 0,
          heard,
          mask: f.mask,
          exposed: f.mask === 3 && f.exposed === true,
          ruling: Number.isInteger(f.ruling) ? f.ruling : undefined,
          daily: f.daily === true,
        };
      }
    this.visitors = null;
  }
  clear(from = 0, to = this.files.length) {
    this.files.fill(null, from, to);
    this.visitors = null;
  }
  get slot() {
    const m = this.city,
      s = m.story;
    if (s.done) return -1;
    if (s === m.review) return promotion;
    if (s === m.career) return s.chapter === 2 ? payroll : -1;
    if (s === m.tenure) return s.chapter === 3 ? appraisal : -1;
    return m.people.preview;
  }
  // The original conspirators must still be on the same objection. A new
  // recruit cannot be blamed for a forgery that happened before they joined.
  get current() {
    const m = this.city,
      a = m.people.alliances,
      g = a.active;
    const slot = this.slot;
    if (slot < 0) return null;
    let file = this.files[slot];
    if (m.people.fallout.lookup(file, slot)) return file;
    if (!g?.oppose.length) return null;
    if (!match(file, g) || !file.ids.every(canAlter)) {
      const authors = g.oppose.filter(canAlter).slice(0, 2);
      if (authors.length !== 2) return null;
      const period = slot === appraisal ? m.tenure.reviewNo : 0;
      file = this.files[slot] = {
        ids: authors,
        kind: schemeFor(slot, period),
        period,
        tip: null,
        alerted: false,
        heard: false,
        mask: 0,
        exposed: false,
      };
      m.dirty = true;
    }
    if (!file.exposed && m.people.roster.get(file.tip)?.fired && !file.mask) file.tip = null;
    if (file.tip === null && !file.exposed) {
      const ally = g.defend.find((id) => m.people.roster.get(id).trust > 0);
      const informant = m.people.friend?.id ?? ally;
      if (informant !== undefined) {
        file.tip = informant;
        m.dirty = true;
      }
    }
    return file;
  }
  get here() {
    const m = this.city;
    return m.office && !m.job && !m.story.floor && !m.story.inHearing && m.office.site === m.story.site
      ? this.current
      : null;
  }
  warn() {
    const m = this.city,
      f = this.here;
    if (!f || f.alerted || f.tip === null || f.exposed || f.heard || m.office.upper || m.office.ride) return;
    f.alerted = true;
    m.dirty = true;
    m.message(m.people.roster.get(f.tip).first + ' · “' + schemes[f.kind].warning + '”', 'ding');
  }
  get sofa() {
    const m = this.city,
      r = m.office;
    if (!r || r.upper || r.ride || r.seated) {
      this.visitors = null;
      m.people.fallout.visitors = null;
      return null;
    }
    const reunion = m.people.fallout.repair.sofa ?? m.people.fallout.repair.thankYou;
    if (reunion) return reunion;
    const revenge = m.people.fallout.sofa;
    if (revenge) return revenge;
    if (m.people.fallout.reacting) return m.people.fallout.conversation;
    const hires = m.employment?.lounge;
    if (hires) return hires;
    const f = this.here;
    if (!f || f.exposed) {
      const visit = m.firstShift?.visit;
      if (visit) return visit;
    }
    const pressure = m.story.pressure?.sofa;
    if (pressure && (!f || f.exposed || f.heard || f.tip !== null)) return pressure;
    if (!f || f.exposed || f.mask || (f.heard && this.visitors?.file !== f))
      return m.people.fallout.conversation;
    if (this.visitors?.file !== f) {
      const seats = m.life.floors[r.site.id].colleagues;
      this.visitors = {
        file: f,
        people: f.ids.map((id, i) => {
          const p = m.people.roster.get(id);
          return {
            x: seats[i].x,
            z: seats[i].z,
            seated: true,
            staffId: id,
            name: p.name,
            style: p.style,
            whisper: schemes[f.kind].whispers[i],
          };
        }),
      };
    }
    return this.visitors.people;
  }
  get target() {
    const r = this.city.office;
    if (!r || r.ride || r.seated || r.byLift || r.p.y > 0.1 || this.city.people.current) return null;
    const bySofa = !r.upper && Math.hypot(r.p.x - 4.65, r.p.z - 5.6) < 3.85;
    const repair = this.city.people.fallout.repair.target(bySofa);
    if (repair) return repair;
    if (bySofa && this.city.people.fallout.repair.thankYou) return null;
    if (bySofa && this.city.people.fallout.sofa) return 'revenge';
    if (!r.upper && this.city.people.fallout.reacting) return null;
    if (bySofa && this.sofa?.[1]?.shift) return !this.city.firstShift.resolved ? 'firstDay' : null;
    if (bySofa && this.sofa?.[1]?.boss) return this.city.story.pressure.backed ? null : 'pressure';
    const f = this.here;
    if (!f || f.exposed) return null;
    if (!r.upper) return !f.heard && bySofa && this.sofa ? 'listen' : null;
    if (!f.heard && f.tip === null) return null;
    const i = r.p.x < 0 ? 0 : 1,
      p = stations[i];
    return !(f.mask & bit(i)) && Math.hypot(r.p.x - p.x, r.p.z - p.z) < 1.95 ? i : null;
  }
  get action() {
    const at = this.target;
    if (at === 'firstDay') return this.city.firstShift.street ? 'Grab slide' : 'Confront';
    if (at === 'pressure') return 'Step in';
    if (at === 'collect') return 'Get record';
    if (at === 'reconcile') return 'Show proof';
    if (at === 'revenge') return 'Listen in';
    return at === 'listen' ? 'Listen' : stations[at]?.action;
  }
  inspect() {
    const at = this.target;
    if (at === null) return false;
    if (at === 'firstDay') {
      const m = this.city;
      m.office.p.vx = m.office.p.vz = 0;
      m.life.bubble = null;
      if (m.firstShift.street) return m.firstShift.grab();
      m.events.push(['inspectFirstDay']);
      return true;
    }
    if (at === 'pressure') {
      const m = this.city;
      m.office.p.vx = m.office.p.vz = 0;
      m.events.push(['inspectPressure']);
      return true;
    }
    if (at === 'collect' || at === 'reconcile') return this.city.people.fallout.repair.interact(at);
    const m = this.city,
      f = this.here;
    if (at === 'revenge') {
      if (!m.people.fallout.listen()) return false;
    } else if (at === 'listen') {
      f.heard = true;
      const people = this.visitors.people;
      people[0].whisper = 'He’s right there. Put the paper away.';
      people[1].whisper = 'We’ll finish this upstairs.';
    } else f.mask |= bit(at);
    m.office.p.vx = m.office.p.vz = 0;
    m.life.bubble = null;
    m.events.push(['ding'], [at === 'revenge' ? 'inspectRevenge' : 'inspectPlot']);
    m.dirty = true;
    return true;
  }
  get instruction() {
    const m = this.city,
      r = m.office;
    if (!r || r.seated || r.ride || m.people.current) return;
    const e = m.people.fallout.repair.lobby;
    if (e && !r.byLift) {
      const name = m.people.roster.get(e.target).first;
      if (e.repair.stage === 'asked')
        return ['←  Get the original for ' + name, 'Collect it at the left reception desk.'];
      return ['Show ' + name + ' the original  →', 'Meet at the sofa on the right.'];
    }
    if (!r.upper && m.people.fallout.repair.thankYou && !r.byLift)
      return ['Witness ready', 'Call your friend at a meeting or appraisal.'];
    if (!r.upper && m.people.fallout.reacting) return;
    if (m.people.fallout.sofa && !r.byLift) {
      const p = m.people.roster.get(m.people.fallout.pending.target);
      return this.target === 'revenge'
        ? ['Hear what they’re saying', 'Press E or tap Listen in.']
        : [p.first + ' is being pulled aside', 'Head to the sofa on the right.'];
    }
    if (!r.upper && !r.byLift && this.sofa?.[1]?.boss) {
      if (this.sofa[1].shift) {
        if (m.firstShift.street)
          return m.firstShift.resolved
            ? ['Slide secured', r.p.x > 2.1 ? '↖ Back to the lift on the left.' : '↑ Straight to the lift.']
            : [
                'That’s your slide!',
                this.target === 'firstDay' ? 'Press E or tap Grab slide.' : 'Head right to the sofa →',
              ];
        if (m.firstShift.resolved) return ['Route review upstairs', 'Take the lift when you’re ready.'];
        return [
          'Vesper pulled ' + m.people.roster.get(this.sofa[0].staffId).first + ' aside',
          this.target === 'firstDay' ? 'Press E or tap Confront.' : 'Walk to the sofa on your right.',
        ];
      }
      if (m.story.pressure.seen)
        return [
          m.story.pressure.backed ? 'Backup arranged' : 'Time to decide',
          'Take the lift when you’re ready.',
        ];
      const [friend, boss] = this.sofa;
      return [
        boss.name + ' corners ' + m.people.roster.get(friend.staffId).first,
        this.target === 'pressure' ? 'Press E or tap Step in.' : 'Go to the sofa on the right.',
      ];
    }
    const f = this.here;
    if (!f || f.exposed) return;
    const target = this.target;
    if (target === 'listen') return ['Overhear the conversation', 'Listen quietly by the sofa.'];
    if (!r.upper && !r.byLift && f.tip === null && !f.heard)
      return ['Whispers in reception', 'Move toward the sofa on the right.'];
    if (!r.upper || r.p.z > 22.4 || r.p.z < 16.9 || (!f.mask && !f.heard && f.tip === null)) return;
    if (f.mask === 3)
      return ['Both records secured', 'Take your seat and present the evidence before answering.'];
    if (target !== null) return [stations[target].label, 'Press E or tap ' + this.action + '.'];
    const i = f.mask === 1 ? 1 : 0;
    return [
      (i ? '→  ' : '←  ') + stations[i].label + ' · ' + (f.mask ? '1' : '0') + '/2',
      'Check the ' + stations[i].side + ' cubicle beside the lift.',
    ];
  }
  // Stay keyed to the original meeting even if the story advances before
  // Relationships.commit logs its witnesses.
  signed(slot) {
    const g = this.city.people.alliances.active,
      f = this.files[slot];
    const filed = this.city.people.fallout.lookup(f, slot);
    if (filed) return filed.groups;
    if (!f?.exposed || !match(f, g)) return g;
    return { ...g, exposed: { kind: f.kind, ids: [...f.ids] } };
  }
  // Archive a stand-up finding with that attendance record. A new
  // objection at handover or at the boardroom gets its own signers.
  dailyStatement() {
    const f = this.here,
      slot = this.slot;
    if (!f?.exposed || !f.daily) return this.city.people.alliances.active;
    const groups = this.signed(slot);
    this.clear(slot, slot + 1);
    return groups;
  }
  canPresent(daily = false) {
    const m = this.city,
      r = m.office,
      s = m.story;
    if (!r || r.ride || !this.here) return false;
    if (daily) return m.clock.canJoin;
    return r.seated && !!s.dialogue && (s !== m.review || s.round === 1);
  }
  expose(answer, daily = false) {
    const m = this.city,
      f = this.here;
    if (!f || f.exposed || f.mask !== 3 || !this.canPresent(daily) || answer !== schemes[f.kind].answer)
      return false;
    const group = m.people.alliances.active;
    if (m.people.fallout.pending) m.people.fallout.resolve('silence', true);
    f.exposed = true;
    f.daily = daily;
    m.people.fallout.file(f, this.slot, group);
    m.story.refresh();
    m.events.push(['win']);
    m.save();
    return true;
  }
}
