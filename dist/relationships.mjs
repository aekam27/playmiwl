import { Fallout } from './fallout.mjs';
import { Alliances } from './alliances.mjs';
import { careerTalk } from './career-talk.mjs';
import { conversations, testimony, reactions } from './conversations.mjs';

const first =
  'Rue Leo Ash May Remy Sid Uma Jules Kit Vic Cleo Ren Sol Noor Ezra Rae Dina Mo Izzy Lou Finn Tess Evie Joelle Ori Gus Sky Wynn Arielle'.split(
    ' ',
  );
const last =
  'Park Shah Lu Roy Moss Khan Das Silva Bell Yu Vale Kim West Fox Reed Li Cole Hart Gray Lin Pike Cruz Day Lau King Malik Wu Diaz Gill'.split(
    ' ',
  );
const choice = (x) => x === 0 || x === 1;
const bound = (x) => Math.max(-4, Math.min(4, x));
const slot = (w) =>
  w.page === 'won' ? 8 : w.day === 5 ? (w.page === 'board' ? 7 : 6) : w.page === 'board' ? 5 : w.day;
const enemies = [
  'Bramble',
  'Byte',
  'Vesper',
  'Byte',
  'Byte',
  'Bramble',
  'Bramble',
  'Byte',
  'Byte',
  'Vesper',
  'Vesper',
  'Byte',
  'Vesper',
];
const short = (name) => name.split(' ')[0];
const nextTopic = (id, day) =>
  (id % 32 === 23 ? careerTalk[day - 43] : null) ?? conversations[(id * 5 + day * 7) % conversations.length];
export function standing(score) {
  return [
    'Working against you',
    'Gossip',
    'Gossip',
    'Wary',
    'Coworker',
    'Warming up',
    'Friend',
    'Friend',
    'Close friend',
  ][score + 4];
}
export const side = (value) => (value >= 2 ? 'friend' : value <= -2 ? 'gossip' : 'neutral');
function values(id) {
  // Some people value discretion. Others want a public correction.
  return id % 2 ? [0, 1, 0, 0, 1] : [1, 0, 0, 1, 0];
}

// Slots belong to physical people, independent of spawn order, culling
// and nickname. A street employee keeps the same ID through the doors.
function register(city, towers) {
  const roster = new Map();
  for (const b of towers) {
    const zone = city.life.blocks[b.id],
      floor = city.life.floors[b.id];
    const staff = (city.rooms[b.id].staff = []);
    const add = (i, a, role, area, style = a.style, name) => {
      const id = b.id * 32 + i;
      a.name = name ?? first[(i + b.id * 3) % first.length] + ' ' + last[(b.id + i * 2) % last.length];
      a.staffId = id;
      staff[i] = a;
      const person = { id, a, name: a.name, first: short(a.name), b, area, role, style, trust: 0 };
      roster.set(id, person);
      return person;
    };
    zone.all.forEach((a, i) =>
      add(i, a, ['Night shift', 'Operations', 'Facilities', 'Dispatch', 'Payroll'][i % 5], 'street'),
    );
    floor.down = [
      ...floor.lobby.map((a, i) => add(13 + i, a, i ? 'Facilities' : 'Office services', 'lobby')),
      ...floor.colleagues.map((a, i) => add(15 + i, a, i ? 'Night shift' : 'Scheduling', 'lobby', 1 + i)),
      add(17, { x: -5.14, z: 6.35, desk: true }, 'Reception', 'lobby', 3),
    ];
    floor.up = [
      add(18, floor.courier, 'Internal mail', 'office'),
      ...floor.desks
        .flat()
        .map((a, i) =>
          add(19 + i, a, b.suite, 'office', a.k === 1 ? (a.side < 0 ? 3 : 5) : a.side < 0 ? 0 : 2),
        ),
      add(23, city.rooms[b.id].friend, b.id >= 5 ? b.suite : b.role, 'office', b.day, b.friend),
    ];
    for (const s of [-1, 1]) {
      const right = Number(s === 1);
      // In IT the second row is a server bank. The night desk has sofas
      // instead of rear cubicles and its private boardroom has no panel.
      if (b.day !== 1) {
        const sofa = b.day === 3;
        const a = {
          x: 4.6 * s + (sofa ? (right ? 0.813 : -0.97) : -0.844),
          z: sofa ? 29.193 : 27.92,
          desk: true,
          side: s,
          k: 0,
          rear: true,
        };
        floor.up.push(
          add(24 + right, a, sofa ? 'Night shift' : b.suite, 'office', (sofa ? 4 : 1) + right * 2),
        );
      }
      if (b.day !== 3)
        floor.up.push(
          add(
            26 + right,
            { x: s * 3.006, z: 37.543, desk: true, panel: true, side: s },
            'Review panel',
            'office',
            2 + s,
          ),
        );
    }
  }
  return roster;
}

export class Relationships {
  constructor(city, towers, saved) {
    this.city = city;
    this.roster = register(city, towers);
    this.alliances = new Alliances(this);
    this.fallout = new Fallout(this);
    this.reset();
    if (!saved) return;
    for (const item of Array.isArray(saved.records) ? saved.records : []) {
      const p = this.roster.get(item?.id);
      if (!p || this.known.has(p.id) || !Number.isInteger(item.trust)) continue;
      // A project may introduce a named desk contact before a conversation.
      if (item.assigned === true) {
        if (p.id % 32 !== 23 && !item.met) continue;
        p.met = item.met === true;
      } else {
        if (
          !Number.isSafeInteger(item.beat) ||
          item.beat < 0 ||
          !choice(item.first) ||
          !(item.last === null || choice(item.last))
        )
          continue;
        p.memory = { beat: item.beat, first: item.first, last: item.last };
      }
      p.trust = bound(item.trust);
      if (Number.isInteger(item.reaction) && Math.abs(item.reaction) <= 17) p.reaction = item.reaction;
      this.known.set(p.id, p);
    }
    for (let i = 0; i < testimony.length; i++) {
      const record = saved.meetings?.[i];
      if (!Array.isArray(record)) continue;
      const friend = this.known.get(record[0]),
        gossip = this.known.get(record[1]);
      this.meetings[i] = [friend?.id ?? null, friend === gossip ? null : (gossip?.id ?? null)];
    }
    this.fallout.restore(saved.fallout);
    this.alliances.restore(saved.alliances);
    this.coverUsed = saved.coverUsed === true;
    this.spoke = saved.spoke === true && this.meetings[5]?.[0] != null;
    this.rank();
  }
  reset() {
    this.alliances.reset();
    this.fallout.reset();
    this.city.plots?.clear();
    for (const p of this.roster.values()) {
      p.trust = 0;
      p.memory = null;
      p.reaction = 0;
    }
    this.known = new Map();
    this.meetings = [];
    this.coverUsed = this.spoke = false;
    this.end();
    this.rank();
  }
  snapshot() {
    return {
      records: Array.from(this.known.values(), (p) => ({
        id: p.id,
        trust: p.trust,
        ...(p.memory ?? { assigned: true }),
        ...(p.met ? { met: true } : {}),
        reaction: p.reaction,
      })),
      meetings: this.meetings,
      alliances: this.alliances.snapshot(),
      fallout: this.fallout.snapshot(),
      coverUsed: this.coverUsed,
      spoke: this.spoke,
    };
  }
  get beat() {
    if (this.city.employment?.away)
      return 100000 + this.city.employment.totalWeeks * 5 + this.city.employment.firm;
    if (this.city.tenure && this.city.story === this.city.tenure) {
      const s = this.city.tenure;
      return 51 + s.records.length * 5 + (s.done ? 4 : s.chapter);
    }
    if (this.city.story === this.city.career) {
      const s = this.city.career;
      return s.done ? 49 + s.branch : 43 + s.branch * 3 + s.chapter;
    }
    if (this.city.story === this.city.review) return this.city.review.done ? 42 : 41;
    if (this.city.story.id) return 24 + this.city.story.id * 6 + this.city.story.phase;
    const w = this.city.story.week;
    return w.page === 'won' ? 8 + this.city.done : slot(w);
  }
  get open() {
    const m = this.city,
      r = m.office;
    return (
      m.mode === 'walk' &&
      !m.transition &&
      !r?.seated &&
      !r?.presenting &&
      !m.desk?.active &&
      !m.lunch?.here &&
      !r?.ride &&
      !m.story.floor &&
      !m.story.hearing &&
      (r ? r.p.y : m.p.y) < 0.1 &&
      !r?.upstairsGate
    );
  }
  // Small groups in one room. Do not offer to speak through a floor,
  // a glass wall, or to passengers while driving.
  nearby() {
    if (!this.open) return [];
    const m = this.city,
      r = m.office,
      q = r?.p ?? m.p,
      out = [];
    const add = (p, d) => {
      if (p.fired || p.a.commuting || m.pool?.away(p.id)) return;
      if (d > (p.a.desk || p.a.seated ? 4.35 : p.area === 'street' ? 4.55 : 3.7)) return;
      if (r?.upper && !!p.a.panel !== q.z > 32.3) return;
      out.push({ p, d });
    };
    if (r) {
      const floor = m.life.floors[r.site.id];
      const sofa = m.plots?.sofa;
      if (r.upper && r.arrival && q.z < 32.3) {
        for (const a of r.arrival.walkers) {
          const d = Math.hypot(q.x - a.x, q.z - a.z);
          if (a.desk && d <= 4.35) out.push({ p: this.roster.get(a.id), d });
        }
      }
      for (const p of r.upper ? floor.up : floor.down) {
        if (sofa && (floor.colleagues.includes(p.a) || sofa.some((visitor) => visitor.staffId === p.id)))
          continue;
        add(p, Math.hypot(q.x - p.a.x, q.z - p.a.z));
      }
      if (!r.upper) {
        const a = m.life.blocks[r.site.id].entry;
        if (a.z >= r.site.z) add(this.roster.get(a.staffId), Math.hypot(m.p.x - a.x, m.p.z - a.z));
      }
    } else {
      for (const { b, all, entry } of m.life.blocks) {
        if (Math.abs(q.x - b.x) > 20 || Math.abs(q.z - b.z - 21) > 32) continue;
        for (const a of all) {
          if (a === entry && a.z >= b.z) continue;
          add(this.roster.get(a.staffId), Math.hypot(q.x - a.x, q.z - a.z));
        }
      }
    }
    return out.sort((a, b) => a.d - b.d).map((item) => item.p);
  }
  get talking() {
    if (this.remote) return null;
    if (this.current?.a.commuting)
      return this.city.office?.arrival?.walkers.find((a) => a.id === this.current.id && a.desk);
    return this.current?.a;
  }
  begin(p, remote = false) {
    if (!p || p.fired || !this.open || (remote ? this.known.get(p.id) !== p : !this.nearby().includes(p)))
      return false;
    this.release();
    this.remote = remote;
    this.current = p;
    this.change = '';
    if (!remote) {
      const m = this.city;
      const q = m.office?.p ?? m.p;
      q.vx = q.vz = 0;
      if (p.a.route && !p.a.seated && !p.a.commuting) p.a.listening = p.area === 'street' ? m.p : q;
      if (m.office) m.office.chat = this.talking;
    }
    return true;
  }
  release() {
    this.gesture = null;
    if (this.talking) this.talking.listening = null;
    if (this.city.office) this.city.office.chat = null;
    this.current = null;
  }
  end() {
    this.release();
    this.remote = false;
    this.change = '';
  }
  get exchange() {
    const p = this.current;
    if (!p) return null;
    const day = this.beat,
      mem = p.memory;
    const round = mem?.beat === day ? (mem.last === null ? 1 : 2) : 0;
    const q = nextTopic(p.id, day);
    const line = round === 2 ? q.ending[mem.last] : round ? q.follow[mem.first] : q.question;
    const options = round === 2 ? [] : round ? q.replies : q.answers;
    const flip = (p.id + day + round) % 2;
    let note = '';
    if (!round && mem)
      note =
        p.trust <= -2
          ? 'I remember what happened last time. '
          : p.trust >= 2
            ? 'Miwl, I know I can ask you. '
            : '';
    if (round === 2) {
      note =
        p.trust >= 2
          ? 'Will speak up for Miwl.'
          : p.trust <= -2
            ? 'Passing rumours to ' +
              (this.city.story === this.city.career || this.city.story === this.city.tenure
                ? 'Vesper'
                : this.city.story === this.city.review
                  ? 'Byte'
                  : enemies[this.city.story.id ? this.city.story.at : day]) +
              '.'
            : 'Still making up their mind.';
      if (this.city.employment?.away)
        note =
          p.trust >= 2
            ? 'Miwl can count on me.'
            : p.trust <= -2
              ? 'I don’t trust the new plan.'
              : 'Give it another week.';
      if (day >= 8 && (!this.city.story.id || this.city.story.done))
        note =
          p.trust >= 2
            ? 'Ready to help with deliveries.'
            : p.trust <= -2
              ? 'Sharing delivery routes with the bosses.'
              : this.city.story.id
                ? 'The team remembers what you did.'
                : 'The shuttle is safe. The team remembers this week.';
    }
    return {
      round,
      line: round === 0 ? note + line : line,
      note: round === 2 ? note : '',
      options: flip ? [...options].reverse() : options,
      flip,
    };
  }
  answer(i) {
    const p = this.current,
      e = this.exchange;
    if (!p || !choice(i) || !e.options[i] || !this.open) return false;
    const selected = i ^ e.flip;
    this.gesture = null;
    if (!e.round) p.memory = { beat: this.beat, first: selected, last: null };
    else p.memory.last = selected;
    const old = p.trust;
    p.trust = bound(old + (selected ? -1 : 1));
    this.change = p.trust > old ? 'Trust +1' : p.trust < old ? 'Trust −1' : '';
    p.reaction = 0;
    this.known.delete(p.id);
    this.known.set(p.id, p);
    this.rank();
    if (this.city.story === this.city.career || this.city.story === this.city.tenure) {
      if (e.round && !this.remote) this.city.story.checkIn(p);
      this.city.story.refresh();
    }
    this.city.dirty = true;
    this.city.events.push([selected ? 'click' : 'ding']);
    return true;
  }
  get team() {
    // Pip speaks directly at the table. The other two keep their city contacts.
    return [5, 8].map((id) => this.roster.get(this.city.rooms[id].friend.staffId));
  }
  manage(day, workload, choice) {
    for (const [index, p] of this.team.entries()) {
      const change = day === 0 ? (workload[index === 0 ? 0 : 2] > 1 ? -1 : 0) : choice === 0 ? 1 : -1;
      this.known.set(p.id, p);
      if (!change) continue;
      p.trust = bound(p.trust + change);
      p.reaction = change * (14 + day);
    }
    this.rank();
    this.city.dirty = true;
  }
  projectChoice(site, change) {
    if (!change) return;
    const p = this.roster.get(this.city.rooms[site].friend.staffId);
    this.known.set(p.id, p);
    p.trust = bound(p.trust + change);
    p.reaction = 17 * change;
    this.rank();
  }
  rank() {
    // Resolve ties in favour of the last person Miwl talked to. Recompute
    // only on a trust change, never in the meeting's animation loop.
    const staff = [...this.known.values()].reverse().filter((p) => !p.fired && !p.demoted);
    const strongest = (sign) =>
      staff
        .filter((p) => sign * p.trust >= 2)
        .sort((a, b) => sign * (b.trust - a.trust))
        .slice(0, 2)
        .map((p) => p.id);
    this.alliances.refresh();
    this.panel = { friends: strongest(1), critics: strongest(-1) };
    this.friend = this.roster.get(this.panel.friends[0]) ?? null;
    this.gossip = this.roster.get(this.panel.critics[0]) ?? null;
    this.fallout.recruit();
    this.city.story?.pressure?.plan();
  }
  get preview() {
    if (this.city.employment?.away) return -1;
    if (
      this.city.story === this.city.review ||
      this.city.story === this.city.career ||
      this.city.story === this.city.tenure
    )
      return -1;
    if (this.city.story.id)
      return this.city.story.phase === 2 || this.city.story.done ? -1 : this.city.story.at;
    const w = this.city.story.week;
    if (w.page === 'choice') return w.day;
    if (w.page === 'board' && w.day === 4) return 5;
    if (this.city.story.collect) return 6;
    return -1;
  }
  get delivery() {
    const m = this.city;
    return m.office?.seated && !m.job && !m.story.dialogue;
  }
  deliveryLines() {
    const enemy = ['Bramble', 'Byte', 'Vesper', 'Vesper', 'Byte'][this.city.office.site.day];
    const lines = [];
    if (this.friend)
      lines.push({
        p: this.friend,
        kind: 'friend',
        line: 'Miwl has my vote. I’ll get Dispatch to widen the checkpoints.',
        effect: 'Wider delivery markers',
      });
    if (this.gossip)
      lines.push({
        p: this.gossip,
        kind: 'gossip',
        enemy,
        line: enemy + ', I sent you Miwl’s route. Scramble the signal.',
        effect: 'Less room at each marker',
      });
    return lines;
  }
  // Lock the cast when Miwl answers. A later change of heart must not
  // reroll a race on reload, award a second signature or erase a witness.
  commit(at, index) {
    if (at < 0) return;
    this.alliances.lineUp(at);
    const opposition = this.alliances.opponent?.id ?? null;
    const withdrawn = this.alliances.minutes[at]?.exposed?.ids.includes(opposition);
    this.meetings[at] = [this.alliances.advocate?.id ?? null, withdrawn ? null : opposition];
    if (at === 7 || at === 9 || at === 10 || at === 12)
      for (const p of this.known.values()) {
        if (p.fired) continue;
        const sign = (at === 7 ? (p.id % 2 ? 0 : 1) === index : index === 0) ? 1 : -1;
        p.trust = bound(p.trust + sign);
        p.reaction = sign * (at + 1);
      }
    if (at < 5)
      for (const p of this.known.values()) {
        if (p.fired) continue;
        const sign = values(p.id)[at] === index ? 1 : -1;
        p.trust = bound(p.trust + sign);
        p.reaction = sign * (at + 1);
      }
    this.alliances.react(at);
    this.rank();
    this.city.dirty = true;
  }
  get voice() {
    return this.known.get(this.meetings[5]?.[0]);
  }
  get cover() {
    return this.known.get(this.meetings[2]?.[0]);
  }
  lines(at, recorded = false) {
    if (!testimony[at]) return [];
    const people = recorded
      ? (this.meetings[at] ?? []).map((id) => this.known.get(id))
      : [this.alliances.advocate, this.alliances.opponent];
    return people.flatMap((p, i) =>
      p
        ? [
            {
              p,
              kind: i ? 'gossip' : 'friend',
              line: testimony[at][i][0],
              effect: testimony[at][i][1],
              enemy: enemies[at],
            },
          ]
        : [],
    );
  }
  remember(p) {
    const memory = p.memory;
    const q = nextTopic(p.id, memory.beat);
    return memory.last === null ? q.answers[memory.first] : q.replies[memory.last];
  }
  reaction(p, w) {
    if (!p.reaction) return '';
    const at = Math.abs(p.reaction) - 1;
    if (at >= 7) {
      const action = {
        7: 'your incident update',
        9: 'your report',
        10: 'your response to Vesper',
        12: 'your demo decision',
        13: 'the extra workload',
        14: 'your choice on the late shift',
        15: 'your decision about credit',
        16: 'your project decision',
      }[at];
      return action ? (p.reaction > 0 ? 'Backed ' : 'Questioned ') + action + '.' : '';
    }
    w = this.city.shuttle.week;
    if (!choice(w.answers[at])) return '';
    return (p.reaction > 0 ? 'Approved · ' : 'Disagreed · ') + reactions[at][w.answers[at]];
  }
  overheard(actor, turn, speaker) {
    const lobby = this.city.rideTalk?.backseat.lobby(actor, turn, speaker);
    if (lobby) return lobby;
    const ride = this.city.rideTalk?.latest(actor.staffId);
    if (ride?.filed === this.city.clock?.day && ride?.sign && speaker)
      return this.city.rideTalk.testimony(ride.id, ride.sign > 0 ? 'friend' : 'gossip');
    if (this.city.employment?.away) return this.city.employment.gossip[speaker ? 1 : 0];
    if (this.city.story === this.city.tenure) {
      const p = this.known.get(actor.staffId);
      if (this.city.tenure.done) return '';
      if (p?.trust <= -2) return 'Vesper only needs one bad week. I’ve sent him the messages.';
      if (p?.trust >= 2) return 'I’ll tell the directors what Miwl did for us.';
      return '';
    }
    if (this.city.story === this.city.career) {
      const p = this.known.get(actor.staffId);
      if (this.city.career.done) return '';
      if (p?.trust <= -2) return 'Vesper asked me to send him everything Miwl is working on.';
      if (p?.trust >= 2)
        return this.city.career.lead
          ? 'I can check another slip for Miwl.'
          : 'If they call a hearing, I’ll back Miwl up.';
      return '';
    }
    if (this.city.story === this.city.review) {
      if (this.city.review.done) return '';
      const p = this.known.get(actor.staffId);
      if (p?.trust <= -2) return 'Byte wants the short version. I left Miwl’s name out of it.';
      if (p?.trust >= 2) return 'I told the panel what Miwl did for me. I’ll say it again.';
      return '';
    }
    if (this.city.story.id) {
      const guest = this.known.get(actor.staffId);
      if (guest?.trust <= -2)
        return 'I’ve already sent ' + enemies[this.city.story.at] + ' a copy of Miwl’s message.';
      if (guest?.trust >= 2) return 'Miwl stayed late to help me. I’ll back him up.';
      return '';
    }
    if (this.beat >= 8) {
      const guest = this.known.get(actor.staffId);
      if (guest?.trust <= -2) return 'Vesper wants to know where Miwl’s headed. Send him the route.';
      if (guest?.trust >= 2) return 'Miwl saved that bus for all of us. I’ll take his side.';
      return '';
    }
    const p = this.known.get(actor.staffId);
    if (p?.trust <= -2)
      return 'I’ll tell ' + enemies[this.beat] + ' what Miwl’s up to. Keep this between us.';
    if (p?.trust >= 2) return 'Say what you like. Miwl had my back. I’m backing him.';
    if (speaker) {
      if (turn % 3 === 0 && this.gossip) return 'I heard. Nobody asked Miwl for his side.';
      if (turn % 3 === 2 && this.friend) return 'Good. It’s about time someone did.';
      return '';
    }
    if (turn % 3 === 0 && this.gossip)
      return this.gossip.name + ' is feeding ' + enemies[this.beat] + ' stories about Miwl.';
    if (turn % 3 === 2 && this.friend) return this.friend.name + ' just stood up for Miwl in the team chat.';
    return '';
  }
}
