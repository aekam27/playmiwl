import { schemes } from './plot-lines.mjs';
import { cabinBack, cabinFront } from './visit.mjs';

// The dining room occupies the front wing above reception. Its glass
// walkway crosses the light well beside the lift, well clear of the cab.
export const cafeDoor = { left: 2.4, right: 5.3, z: cabinBack, end: cabinFront };
export const cafeFront = 3.9;
export const counter = { x: 3.09, z: 5.33, w: 1.36, d: 2.96 };
export const bench = { x: 7.5, z: 8.87 };
export const stool = { x: bench.x, z: bench.z - 1.54, w: 0.89, d: 0.85 };
export const guests = [-1, 1].map((s) => ({ x: bench.x + s * 1.04, z: bench.z + 1.28 }));
export const cafeAisle = 4.49;
export const pickup = { x: cafeAisle, z: counter.z + 0.43 };
export const join = { x: bench.x, z: stool.z - 1.23 };
const edge = cabinBack + 0.03;
// Continuous side walls prevent entering through the lift or a window.
export const cafeWalls = [
  { x: (cafeDoor.left - 10) / 2, z: edge / 2, w: 10 + cafeDoor.left, d: edge },
  { x: (cafeDoor.right + 10) / 2, z: (edge + cabinFront) / 2, w: 10 - cafeDoor.right, d: edge - cabinFront },
  counter,
  stool,
  {
    x: (cafeDoor.right + 10) / 2,
    z: (cabinFront + bench.z - 1) / 2,
    w: 10 - cafeDoor.right,
    d: cabinFront - bench.z + 1,
  },
];
export const inCafe = (p) => p.x > cafeDoor.left && p.z < cabinBack;
const smooth = (n) => (n <= 0 ? 0 : n >= 1 ? 1 : n * n * (3 - 2 * n));
const mask = (i) => 1 << i;
const shortName = (people, id) => people.roster.get(id)?.first;
const tasks = ['shuttle', 'demo', 'deploy', 'review'];

// Single daily tray. Partial lunches resume on foot at the chair. Conversation
// and trust commit together only when a snack reaches its recipient.
export class Lunch {
  constructor(clock, data) {
    this.clock = clock;
    const validSite = (i) => Number.isInteger(i) && !!clock.city.rooms[i];
    const b = data?.brief;
    this.brief =
      validSite(b?.site) && tasks.includes(b.task) && Number.isInteger(b.slot) && b.slot >= -1 && b.slot < 16
        ? {
            site: b.site,
            task: b.task,
            slot: b.slot,
            opening: b.opening === true,
            report: b.report === true,
            won: b.won === true,
            mic: b.mic === true,
          }
        : null;
    this.given = Number.isInteger(data?.given) ? data.given & 3 : 0;
    this.tray = validSite(data?.tray) ? data.tray : null;
    this.phase = null;
    this.elapsed = this.aim = 0;
  }
  get city() {
    return this.clock.city;
  }
  snapshot() {
    return { brief: this.brief, given: this.given, tray: this.tray };
  }
  remember() {
    const m = this.city;
    const report = m.desk.show;
    this.brief = {
      site: m.office.site.id,
      task: report.prepared ? m.desk.task : m.desk.assignment,
      slot: m.plots.slot,
      opening: m.story === m.shuttle && m.shuttle.week.day === 0,
      report: report.prepared,
      won: report.prepared && report.defended,
      mic: report.prepared && report.mic,
    };
  }
  get here() {
    const r = this.city.office;
    return !!r?.upper && !r.ride && inCafe(r.p);
  }
  get enabled() {
    const m = this.city,
      r = m.office;
    return (
      !!r?.upper &&
      !r.seated &&
      !r.presenting &&
      !r.ride &&
      !m.desk.active &&
      !m.people.current &&
      !m.story.hearing &&
      !m.story.floor &&
      !m.job
    );
  }
  get active() {
    return this.phase !== null && this.room === this.city.office;
  }
  get sitting() {
    return this.active && this.phase !== 'take';
  }
  get done() {
    return this.given === 3;
  }
  get carrying() {
    return this.here && this.tray === this.city.office.site.id && !this.done;
  }
  get seat() {
    if (!this.sitting) return 0;
    if (this.phase === 'sit') return smooth(this.elapsed / 0.54);
    if (this.phase === 'stand') return this.fromSeat * (1 - smooth(this.elapsed / 0.46));
    return 1;
  }
  get available() {
    if (!this.here || !this.enabled || this.active || this.city.office.p.y > 0 || this.done) return;
    const { x, z } = this.city.office.p;
    if (!this.carrying && x < 5.45 && z < counter.z + 2.18) return 'take';
    if (this.carrying && x > 5.62 && z > 4.1 && Math.hypot(x - stool.x, z - stool.z) < 2.76) return 'sit';
  }
  get action() {
    if (!this.active) return { take: 'Get lunch', sit: 'Join table' }[this.available];
    if (this.phase === 'share') return 'Pass samosa';
    if (this.phase === 'finish') return 'Stand up';
    return '';
  }
  // Use the same employees who run stand-up and handover downstairs.
  // Keep their seats stable for the visit, and never bring back fired staff.
  group() {
    const m = this.city,
      r = m.office,
      b = r.site;
    const opposed = m.people.alliances.active?.oppose;
    const ally = m.people.fallout.pending?.ally;
    const last = this.brief?.site === b.id ? m.plots.files[this.brief.slot] : null;
    const ok = (p) =>
      p &&
      !p.fired &&
      !m.pool.away(p.id) &&
      !p.demoted &&
      !opposed?.includes(p.id) &&
      !last?.ids.includes(p.id) &&
      p.id !== ally;
    if (this.table === r && this.pair.length === 2 && this.pair.every(ok)) return this.pair;
    const staff = m.people.roster;
    const people = [15, 16, 13, 14, 17, 1, 4, 7, 9, 2, 6].map((i) => staff.get(b.id * 32 + i));
    this.pair = people.filter(ok).slice(0, 2);
    this.table = r;
    return this.pair;
  }
  get station() {
    if (!this.enabled || !this.here) return;
    if (this.done || this.carrying) return stool;
    return counter;
  }
  get invited() {
    const r = this.city.office;
    return this.enabled && !this.done && this.brief?.site === r.site.id;
  }
  hint(touch) {
    if (!this.enabled) return;
    const r = this.city.office;
    const { x, z } = r.p;
    if (!this.here) {
      if (this.invited && r.returning) {
        if (z > 18.35) return ['↓ Lunch by the lift', 'Back down the main aisle. Take the right entrance.'];
        if (x < 2.86)
          return [
            'Cafeteria →',
            r.byLift ? 'Turn right for lunch or ride down.' : 'Walk right beside the lift.',
          ];
        if (x > 4.86) return ['← Cafeteria', 'Follow the gold arrows by the coffee machine.'];
        return ['↓ Cafeteria', 'Walk down the glass walkway.'];
      }
      if (this.done && r.returning && z < 18.35 && x > 2.24)
        return ['← Lift', 'Walk left to ride downstairs.'];
      return;
    }
    if (this.active) {
      switch (this.phase) {
        case 'take':
          return ['Two samosas and chai', 'Careful. That chutney is live.'];
        case 'sit':
          return ['Lunch break', 'Somebody saved you a seat.'];
        case 'pass':
          return [this.given ? 'One more samosa…' : 'Pass the samosa', 'Keep it on the plate.'];
        case 'finish':
          return [this.result || 'Lunch break', this.lead || 'Stand up when you’re ready.'];
        case 'stand':
          return ['Back to work', 'Go left, then up the glass walkway.'];
        case 'share': {
          const p = this.group()[this.aim];
          if (!p) return ['Lunch break', 'The team had to run. Stand up to leave.'];
          return [
            (this.aim ? '→  ' : '←  ') + 'Share with ' + p.first,
            touch ? 'Tap a coworker to pass a samosa.' : 'A / D to aim · E to pass a samosa',
          ];
        }
      }
    }
    if (this.done) {
      if (x > 4.86) return ['← Leave the booth', 'Walk left toward the counter.'];
      return ['↑ Back to the office', 'Cross the walkway, then turn left for the lift.'];
    }
    if (this.available === 'take') return ['Grab a tray', touch ? 'Tap Get lunch.' : 'E to get lunch.'];
    if (this.available === 'sit')
      return ['The gossip table', touch ? 'Tap Join table.' : 'E to sit with the team.'];
    if (this.carrying) {
      if (z > 7.42) return ['↓ Past the counter', 'Turn right at the yellow chair.'];
      if (z < 5.45) return ['↑ Join the team', 'Move closer to the yellow chair.'];
      return ['Join the team →', 'Walk right to the yellow chair.'];
    }
    return [z > 7.5 ? '↓ Lunch counter' : '← Lunch counter', 'Pick up a tray by the window.'];
  }
  recap() {
    const m = this.city,
      b = this.brief;
    if (!b || b.site !== m.office.site.id)
      return this.clock.attended
        ? this.clock.today.theme.meeting[0]
        : 'They booked a meeting to cut down on meetings.';
    if (b.task === 'deploy') return 'Pip shipped three minutes AFTER the crash. Impressive time travel.';
    if (b.task === 'demo') return 'One customer. Two orders. Vesper called it growth.';
    if (b.won) return 'Vesper wearing his own name tag on his beak? That’s my new profile picture.';
    if (b.report && !b.mic) return 'Byte muted you. Then asked if you had anything to add.';
    if (b.opening) {
      if (!m.firstShift.credited) return 'You made the deck. Vesper did the hardest part. Typing his name.';
      if (m.shuttle.week.answers[0] === 0) return 'You covered for Pip. He’s saved you the big samosa.';
      if (m.shuttle.week.answers[0] === 1) return 'Pip saw his name in the minutes. He’s gone quiet.';
      return 'Bramble counted zero riders. Twelve people would like a word.';
    }
    return this.clock.today.theme.meeting[0];
  }
  // A lead can open the existing evidence search. It never manufactures
  // signatures, awards evidence or changes the outcome of a closed meeting.
  gossip() {
    const m = this.city,
      people = m.people,
      revenge = people.fallout.pending;
    const name = (id) => shortName(people, id);
    if (revenge) {
      revenge.heard = true;
      this.lead = 'Check the revenge message.';
      return (
        name(revenge.ally) +
        ' is feeding ' +
        name(revenge.target) +
        ' a story about you. Check your messages.'
      );
    }
    const live = m.plots.here;
    const last = this.brief?.site === m.office.site.id ? m.plots.files[this.brief.slot] : null;
    const file = live || last;
    if (file) {
      const who = file.ids.map(name).join(' and ');
      const issue = schemes[file.kind].title.toLowerCase();
      if (file.exposed) return who + ' got caught. They’re still arguing over who hit Print.';
      if (live) {
        live.heard = true;
        live.alerted = true;
        this.lead =
          live.mask === 3
            ? 'Bring both records to the meeting.'
            : live.mask === 1
              ? 'Check the archive by the lift.'
              : 'Check the print tray by the lift.';
        return who + ' are behind “' + issue + '”. ' + this.lead;
      }
      return who + ' filed “' + issue + '” before you spoke. Watch them next time.';
    }
    const critic = people.alliances.opponent;
    if (critic && !critic.fired)
      return critic.first + ' has been pushing back on your work. Keep the originals.';
    if (this.brief?.task === 'demo')
      return 'Vesper sent a solo invite for your joint demo. Save the version history.';
    if (this.brief?.task === 'deploy')
      return 'Byte’s blaming Pip for checkout. Take a copy of the first alert.';
    if (this.brief?.opening) return 'Byte’s cropping the timestamps off your screenshot. Save the original.';
    return 'Nobody’s plotting today. Unless you count the person who booked a 1 pm sync.';
  }
  change(phase) {
    this.phase = phase;
    this.elapsed = 0;
    this.city.dirty = true;
  }
  leave() {
    if (!this.sitting || this.phase === 'stand') return;
    this.fromSeat = this.seat;
    this.line = null;
    this.change('stand');
  }
  deliver() {
    const m = this.city;
    const peer = this.group()[this.aim];
    if (!peer || this.given & mask(this.aim)) {
      this.leave();
      return;
    }
    this.given |= mask(this.aim);
    const line = this.done ? this.gossip() : this.recap();
    const change = m.after.trust(peer, 1);
    this.result = peer.first + (change ? ' · Trust +1' : ' · Lunch buddy');
    this.line = {
      actor: { ...guests[this.aim], name: this.result },
      local: true,
      height: 2.24,
      type: 'lunch',
      text: line,
    };
    this.speaker = this.aim;
    if (!this.done) this.aim = 1 - this.aim;
    this.change(this.done ? 'finish' : 'share');
    m.events.push(['ding']);
    m.save();
  }
  step(dt, i) {
    const m = this.city,
      r = m.office;
    if (!this.active) {
      if (this.tray !== null && (!r.upper || r.site.id !== this.tray || (!this.done && !this.here))) {
        this.tray = null;
        m.dirty = true;
      }
      const kind = i.action && this.available;
      if (!kind) return false;
      if (this.group().length < 2) {
        m.message('Everyone’s out. Try the next office.');
        return true;
      }
      this.room = r;
      this.aim = this.given === 1 ? 1 : 0;
      this.line = this.lead = null;
      this.armed = false;
      m.life.bubble = null;
      r.p.vx = r.p.vz = 0;
      this.change(kind);
      m.events.push(['click']);
      return true;
    }
    this.elapsed += dt;
    const phase = this.phase;
    if (phase === 'take') {
      if (this.elapsed >= 1.02) {
        this.tray = r.site.id;
        this.change(null);
        m.events.push(['ding']);
      }
    } else if (phase === 'stand') {
      if (this.elapsed >= 0.46) this.change(null);
    } else if (i.back) this.leave();
    else if (phase === 'sit') {
      if (this.elapsed >= 0.54) this.change('share');
    } else if (phase === 'pass') {
      if (this.elapsed >= 0.58) this.deliver();
    } else {
      if (Math.abs(i.forward) < 0.25) this.armed = true;
      if (this.armed && Math.abs(i.forward) > 0.5) {
        this.leave();
        return true;
      }
      if (phase === 'finish') {
        if (i.action) this.leave();
      } else {
        const target = Number.isInteger(i.guest)
          ? i.guest
          : i.side > 0.35
            ? 1
            : i.side < -0.35
              ? 0
              : this.aim;
        if ((target === 0 || target === 1) && !(this.given & mask(target))) {
          this.aim = target;
          if (i.action) {
            this.line = null;
            this.change('pass');
            m.events.push(['click']);
          }
        }
      }
    }
    return true;
  }
}
