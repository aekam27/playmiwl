import { CityRoute } from './city-route.mjs';
import { OfficeWeek } from './office.mjs';
import { assignment, riders } from './assignments.mjs';
import { visits, seatAt } from './visit.mjs';
import { DispatchRace } from './city-race.mjs';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const slot = (n, max) => (Number.isInteger(n) && n >= 0 && n <= max ? n : 0);
const signedRoute = {
  actor: 'driver',
  title: 'The driver’s log',
  quote: 'I counted twelve in the queue. Here’s the original sheet, signed by me.',
  detail: 'The board is about to close. Beat Bramble back to The Exchange and ask for another vote.',
  options: [['Take the signed count', 'Follow the gold marker to the roadster.']],
};
// All the rings are over streets, including the corners of the route.
// Any order works. The map and compass suggest the shortest next hop.
export const petition = [
  [-15, 84, 10],
  [-31, 83, 13],
  [-33, 103, 17],
  [-33, 124, 22],
  [-33, 144, 26],
  [-31, 157, 27],
  [-14, 156, 24],
  [3, 156, 22],
  [20, 156, 19],
  [33, 153, 17],
  [33, 134, 21],
  [33, 113, 23],
  [33, 94, 19],
  [35, 78, 16],
  [55, 78, 19],
  [78, 78, 21],
  [98, 78, 19],
  [99, 99, 16],
].map(([x, z, y], i) => ({ x, z, y, i, building: riders[i] || 'Night shift' }));

export class CityWeek extends CityRoute {
  constructor(city, towers, saved) {
    super();
    this.title = 'The Last Shuttle';
    this.id = 0;
    this.airGoal = 12;
    this.city = city;
    this.towers = towers;
    const w = (this.week = new OfficeWeek(city.storage));
    const state = saved?.story;
    const progress = state?.day === w.day && state.page === w.page ? state : {};
    this.mask = slot(progress.mask, 2 ** petition.length - 1);
    this.signed = progress.signed === true;
    this.retry = progress.retry === true;
    this.claim = slot(progress.claim, 3);
    this.cool = slot(progress.cool, 2);
    this.elapsed = Number.isFinite(progress.elapsed) ? clamp(progress.elapsed, 0, 99999) : 0;
    this.timer = this.still = this.safe = 0;
    this.gate = progress.gate === true;
    this.feedback = '';
    this.race = null;
    this.guiding = false;
    this.refresh();
    if (this.stage?.boss && this.claim >= this.stage.waves) this.claim = 0;
    // Import an existing week once. A saved location in the city always
    // wins over the old standalone game's approximate arrival checkpoint.
    if (!saved && w.page !== 'won' && (w.arrival !== 'street' || w.day || w.page !== 'choice')) {
      const site = this.site;
      Object.assign(city.p, { x: site.x, z: site.z - 5 });
      if (!this.start && !this.stage?.flight && w.arrival !== 'street') {
        city.enter(site);
        const r = city.office;
        r.upper = w.arrival !== 'lobby';
        r.height = +r.upper;
        r.seated = !!this.talk && w.arrival === 'table';
        r.p.z = r.seated ? seatAt : r.upper ? 17.4 : 4;
        city.syncInside();
        city.events.length = 0;
      }
    }
    if (this.start && !city.job && city.ride === this.vehicle && progress.race) {
      this.race = new DispatchRace(this.stage, this.start, this.finish, progress.race);
      this.race.place(city);
    } else if (this.start && !saved) this.valet();
    if (city.office && ![1, 2].includes(saved?.activeStory)) {
      this.enter(city.office);
      if (w.page === 'won' && city.office.seated) city.office.celebrate = saved?.room?.celebrate === true;
    }
  }
  get site() {
    const w = this.week;
    return this.towers[this.collect ? 0 : Math.min(w.day, 4)];
  }
  get collect() {
    return this.week.day === 5 && this.week.page === 'mission' && !this.signed;
  }
  get finish() {
    return this.towers[this.week.day === 5 ? 4 : this.week.day + 1];
  }
  get talk() {
    if (this.collect) return signedRoute;
    const w = this.week;
    const social = this.city.people;
    if (w.page === 'choice' && this.city.firstShift) return this.city.firstShift.meeting(w.day, w.scene);
    if (w.page === 'board' && w.day === 4 && !w.ally && social.alliances.advocate) {
      const talk = w.scene;
      return {
        ...talk,
        detail: social.alliances.advocate.name + ' has a copy of the test and asks to speak for you.',
        options: [
          talk.options[0],
          ['Stay silent', 'Let ' + social.alliances.advocate.name + ' put the evidence on the record.'],
        ],
      };
    }
    if (w.page === 'won' && social.spoke && social.voice) {
      return {
        ...w.scene,
        detail:
          social.voice.name +
          ' showed the board the twelve bookings while Miwl stayed silent. The night shuttle is safe.',
      };
    }
    return ['choice', 'board', 'test', 'won'].includes(w.page) ? w.scene : null;
  }
  get dialogue() {
    const r = this.city.office;
    return r?.seated &&
      !r.sideOffer &&
      !this.city.job &&
      r.site === this.site &&
      (this.week.page !== 'won' || r.celebrate)
      ? this.talk
      : null;
  }
  get active() {
    const { office: r, job } = this.city;
    return !job && r?.site === this.site && r.upper && !r.ride && !r.seated;
  }
  get floor() {
    return this.week.page === 'floor' && this.active;
  }
  get hearing() {
    return this.stage?.boss && this.active;
  }
  get pad() {
    return { x: [-1.23, 1.23, -1.23, 1.23][this.claim], z: [33.48, 30.85, 30.85, 33.48][this.claim] };
  }
  get onPad() {
    return distance(this.city.office.p, this.pad) < 1.03;
  }
  get duration() {
    return 3.75 + this.stage.grace + (this.city.settings.gentle ? 1.8 : 0);
  }
  get inHearing() {
    return this.hearing && this.city.office.p.z > 28.8;
  }
  get ringBonus() {
    return (
      this.city.people.alliances.weight(3) * 0.45 +
      (this.city.life.perk === 1 ? 1.6 : 0) -
      (this.city.people.meetings[3]?.[1] != null ? 0.65 : 0)
    );
  }
  get rings() {
    return petition.filter((o) => !(this.mask & (1 << o.i)));
  }
  get nextRing() {
    let best = Infinity,
      next;
    for (const o of petition)
      if (!(this.mask & (1 << o.i))) {
        const d = distance(this.city.p, o);
        if (d < best) {
          best = d;
          next = o;
        }
      }
    return next;
  }
  get destination() {
    if (this.week.page === 'won') return null;
    if (this.race) return this.finish;
    if (this.start) return this.start;
    if (this.stage?.flight) return this.week.confirmations < 12 ? this.nextRing : this.finish;
    return this.site;
  }
  get headline() {
    const w = this.week;
    if (w.page === 'won') return 'Shuttle saved';
    if (this.collect) return 'The driver’s log';
    return this.stage?.name ?? (w.page === 'floor' ? 'Live demo' : w.scene.title);
  }
  snapshot() {
    const {
      week: { day, page },
      mask,
      signed,
      claim,
      cool,
      elapsed,
      retry,
      race,
    } = this;
    return { day, page, mask, signed, claim, cool, elapsed, retry, gate: this.gate, race: race?.snapshot() };
  }
  refresh() {
    const w = this.week,
      m = this.city;
    this.stage = w.page === 'mission' ? assignment(w, m.settings.gentle) : null;
    if (this.stage?.vehicle && w.day < 2 && m.life.answers[w.day] === 0) this.stage.headStart += 130;
    if (this.stage?.boss && m.life.answers[4] === 0) this.stage.grace += 0.9;
    const [friend, gossip] = m.people.meetings[w.day === 5 ? 6 : w.day] ?? [];
    const group = m.people.alliances.weight(w.day === 5 ? 6 : w.day);
    if (this.stage?.vehicle) this.stage.pace -= group * 0.022;
    if (this.stage?.vehicle && gossip != null) this.stage.pace += 0.045;
    if (this.stage?.boss)
      this.stage.grace += group * 0.45 + (friend != null ? 0.8 : 0) - (gossip != null ? 0.5 : 0);
    const r = m.rooms[this.site.id];
    if (w.page !== 'won') {
      if (w.passage || (w.page !== 'choice' && !this.collect)) r.cleared = true;
      if (w.helped && w.day < 5) m.tips |= 1 << w.day;
    }
    for (const room of m.rooms) {
      room.briefing = undefined;
      room.speaker = room === r ? (this.talk?.actor ?? null) : null;
    }
    m.dirty = true;
  }
  enter(r) {
    r.sideOffer = r.celebrate = false;
    if (this.stage?.flight && this.week.confirmations === 12 && r.site === this.finish && !this.city.job) {
      this.complete(petition.length - this.rings.length);
    }
    if (r.site === this.site && !this.city.job) {
      r.week.ally = this.week.ally;
      r.week.timestamp = this.week.timestamp;
      if ((this.stage?.vehicle && !this.collect) || this.stage?.flight) r.returning = true;
      if (this.week.page === 'floor' || this.stage?.boss) r.returning = false;
    }
  }
  coworker(r) {
    const w = this.week;
    if (r.site !== this.site || w.day > 4 || w.page === 'won' || this.city.job) return r.site.tip;
    if (!w.helped) {
      w.contacts |= 1 << w.day;
      if (this.stage?.flight) w.confirm(w.confirmations + 1);
      w.save();
      this.refresh();
    }
    return visits[w.day].tip;
  }
  respond(index) {
    const m = this.city,
      w = this.week,
      r = m.office;
    if (!this.dialogue || !this.dialogue.options[index]) return;
    const at = m.people.preview;
    const speak = at === 5 && index === 1 && !w.ally && !!m.people.alliances.advocate;
    if (this.collect) this.signed = true;
    else if (!w.choose(speak ? 0 : index)) return;
    m.people.commit(at, index);
    if (speak) m.people.spoke = true;
    if (at === 3 && m.people.meetings[at][0] != null)
      w.confirm(w.confirmations + 1 + Number(m.people.alliances.weight(at) > 0));
    if (w.day === 3 && m.life.perk === 0) w.confirm(w.confirmations + 1);
    m.pin = null;
    this.feedback = '';
    this.refresh();
    if (w.page === 'won') {
      r.celebrate = true;
      m.events.push(['win']);
      return;
    }
    if (w.page === 'test') return;
    m.leaveSeat(false);
    r.returning = !this.stage?.boss;
    this.timer = this.still = this.elapsed = 0;
    if (this.start) this.valet();
    m.message(
      this.collect
        ? 'The vote failed. Meet the driver at North Gate for a signed count.'
        : m.firstShift.street && w.day === 0
          ? 'Bramble’s off to cancel the bus. Race him!'
          : this.stage.brief,
      'start',
    );
  }
  test(slot) {
    if (this.week.page !== 'test' || !this.dialogue) return;
    this.feedback = this.week.testCutoff(slot);
    if (this.week.page !== 'floor') return;
    this.city.leaveSeat(false);
    this.city.office.returning = false;
    this.city.message(this.week.response, 'ding');
    this.refresh();
  }
  complete(hits = 0) {
    const w = this.week;
    w.complete({ seconds: Math.round(this.elapsed * 100) / 100, hits, first: false });
    this.elapsed = this.timer = this.still = this.claim = this.cool = 0;
    this.guiding = false;
    this.city.pin = null;
    this.refresh();
    this.city.message(w.journal.at(-1)[2], 'win');
  }
  restart() {
    const m = this.city;
    this.race = null;
    this.gate = this.guiding = this.waitForGas = false;
    this.feedback = '';
    this.still = this.safe = this.cool = 0;
    m.review.reset();
    m.life.reset();
    m.pool?.cancel(false);
    m.rideTalk?.reset();
    m.people.reset();
    this.week.reset();
    this.week.save();
    this.signed = this.retry = false;
    this.mask = this.elapsed = this.timer = this.claim = this.cool = 0;
    m.pin = null;
    for (const b of this.towers.slice(0, 5)) {
      m.passes &= ~(1 << b.id);
      const room = m.rooms[b.id];
      room.week.passage = room.cleared = b.day === 3 || (room === m.office && room.upper && room.p.z > 27);
      room.week.contacts = 0;
      room.stop = 0;
    }
    this.refresh();
    m.save();
  }
  get fuelBonus() {
    const m = this.city;
    // A trusted witness can fill the reserve before the first depot race.
    // The tank holds five seconds, including the standard 2.4 second charge.
    return Math.min(
      2.6,
      (m.life.perk === 1 ? 1.45 : 0) +
        (m.people.meetings[this.week.day === 5 ? 6 : this.week.day]?.[0] != null ? 1 : 0) +
        (this.week.day === 0 && m.firstShift?.witness ? 1 : 0),
    );
  }
  resolveRace(a) {
    return this.week.resolve(a.stage, {
      mode: 'cleared',
      elapsed: a.elapsed,
      scans: a.scans,
      ahead: a.first,
    });
  }
  // Only replace the seat interaction during the live demo or hearing.
  // The same lift, coworkers and free movement remain accessible.
  indoor(r, dt, i) {
    if (this.floor) return this.demo(r, dt, i);
    if (this.hearing) return this.hear(r, dt, i);
    return false;
  }
  advance(n, msg) {
    this.week.checkpoint = n;
    this.week.save();
    this.city.message(msg, 'ding');
    this.timer = this.still = 0;
    this.city.dirty = true;
  }
  caught(r, kind) {
    const w = this.week,
      m = this.city;
    const coworker = !m.people.coverUsed && m.people.cover;
    const name = coworker?.name ?? w.support ?? (m.life.perk === 1 && !m.life.coverUsed ? 'A witness' : null);
    if (name) {
      if (coworker) m.people.coverUsed = true;
      else if (name === 'Pip') w.coverUsed = true;
      else if (name === 'Ari') w.ariUsed = true;
      else m.life.coverUsed = true;
      w.saves++;
      this.advance(kind === 'dog' ? 1 : 3, name + ' steps in. “We tested it together.”');
    } else {
      w.losses++;
      w.save();
      this.safe = 2;
      this.timer = this.still = 0;
      r.p.vz = 0;
      m.message(
        kind === 'dog'
          ? 'Biscuit caught you! Get to the teal circle while he backs off.'
          : 'The rumour spread. Stand still to let it pass.',
        'caught',
      );
    }
  }
  demo(r, dt, i) {
    const w = this.week,
      p = r.p;
    this.elapsed += dt;
    this.safe = Math.max(0, this.safe - dt);
    const cp = w.checkpoint;
    const sit = r.atSeat && i.action;
    if (cp === 0) {
      if (this.city.life.perk !== 0 && !this.safe && distance(p, { x: r.dogX, z: 28.4 }) < 1.06 && p.y < 0.69)
        this.caught(r, 'dog');
      else if (p.z < 27.1) this.advance(1, 'Get to the teal circle and send the test to Pip.');
    } else if (cp === 1 && distance(p, { x: 0, z: 25.35 }) < 2 && i.action) {
      this.advance(2, 'Byte is posting again. Stand still.');
      return true;
    } else if (cp === 2) {
      this.timer += dt;
      this.still = i.forward || i.side || p.y ? 0 : this.still + dt;
      if (this.still > 0.92)
        this.advance(
          3,
          w.answers[2] === 0
            ? 'Vesper blocks the door. Bring the evidence.'
            : 'Pip is ready. Take your seat for the demo.',
        );
      else if (
        this.timer >
        (r.gentle ? 4.2 : 2.7) +
          0.4 * this.city.people.alliances.weight(2) -
          (this.city.people.meetings[2]?.[1] != null ? 0.65 : 0)
      )
        this.caught(r, 'rumour');
    } else if (cp === 3) {
      if (w.answers[2] === 0 && !this.gate) {
        if (p.z > 30.51 && Math.abs(p.x) < 2.4) {
          p.z = 30.51;
          p.vz = Math.min(0, p.vz);
        }
        if (i.action && p.z > 28.6 && Math.abs(p.x) < 2.4) {
          this.gate = true;
          this.city.message('“We tested it together.” · Miwl', 'reflect');
          return true;
        }
      } else if (sit) {
        this.complete();
        this.gate = false;
        r.returning = true;
        return true;
      }
    }
    if (sit && cp < 3 && !p.y) {
      p.vy = 7.1;
      this.city.events.push(['jump']);
    }
    return sit;
  }
  hear(r, dt, i) {
    const m = this.city;
    if (!this.inHearing) return false;
    const reflect = i.fly && !this.cool;
    this.elapsed += dt;
    this.timer += dt;
    this.still = this.onPad ? this.still + dt : 0;
    if (this.still > 0.48 || reflect) {
      this.cool = reflect ? (m.life.perk === 1 ? 1 : 2) : Math.max(0, this.cool - 1);
      const reply = this.stage.claims[this.claim][1];
      this.timer = this.still = 0;
      if (++this.claim === this.stage.waves) this.complete(this.claim);
      else m.message(reply, reflect ? 'reflect' : 'ding');
      m.dirty = true;
    } else if (this.timer >= this.duration) {
      this.week.setback();
      this.refresh();
      this.timer = this.still = 0;
      this.cool = 0;
      m.message('Byte repeats the lie. Hold the teal check or use Moonshield.', 'hit');
    }
    return r.atSeat && i.action;
  }
  tick(dt) {
    const m = this.city;
    if (!this.stage?.flight || m.job || m.office || m.mode !== 'air') {
      this.guiding = false;
      return;
    }
    this.elapsed += dt;
    const next = this.nextRing;
    const extra = this.ringBonus;
    if (next && distance(next, m.p) < 4.1 + extra && Math.abs(m.p.y + 1 - next.y) < 3.7 + extra) {
      this.mask |= 1 << next.i;
      this.week.confirm(this.week.confirmations + 1);
      const done = this.week.confirmations === 12;
      if (done) this.guiding = false;
      const left = this.rings.length;
      m.message(
        done
          ? left
            ? 'Twelve signed! Enter The Exchange, or collect all 18 for extra hearing time.'
            : 'Extra hearing time earned! Deliver at The Exchange.'
          : next.building + ' signed · ' + this.week.confirmations + '/12',
        'ding',
      );
      m.dirty = true;
    }
  }
}
