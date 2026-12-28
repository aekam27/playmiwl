import { exchanges } from './backseat-lines.mjs';

const bounded = (n) => Math.max(-3, Math.min(3, n));
const pairKey = (a, b) => (a < b ? a + '/' + b : b + '/' + a);
const pairName = (score) =>
  score <= -2
    ? 'Rivals'
    : score < 0
      ? 'Strained'
      : score === 0
        ? 'Civil'
        : score === 1
          ? 'Getting along'
          : 'Allies';
const rotation = {
  morning: ['demo', 'rota', 'kettle', 'outage', 'ratings'],
  out: ['dinner', 'karaoke', 'ratings', 'kettle', 'rota'],
  home: ['karaoke', 'outage', 'kettle', 'ratings', 'demo'],
};
const signed = (n) => (n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '±0');

// Two individual trust scores and a separate relationship between the
// passengers. Positive numbers on the latter mean they work well together.
function result(story, answer) {
  const quiet = answer === 2;
  const minor = story.calm || (story.repair && answer === 1);
  const other = minor ? 0 : -2;
  return {
    trust: quiet ? [0, 0] : answer === 0 ? [1, other] : [other, 1],
    bond: quiet ? (story.quietTension ? -1 : story.repair ? 2 : 1) : minor ? 1 : -1,
  };
}

export class Backseat {
  constructor(talk, saved) {
    this.talk = talk;
    this.city = talk.city;
    this.reset();
    const m = this.city;
    const validPair = (ids) =>
      Array.isArray(ids) &&
      ids.length === 2 &&
      ids[0] !== ids[1] &&
      ids.every((id) => m.people.known.has(id));
    const score = (n) => Number.isInteger(n) && Math.abs(n) <= 3;
    if (Array.isArray(saved?.pairs))
      for (const pair of saved.pairs) {
        if (validPair(pair?.ids) && score(pair.bond))
          this.pairs.set(pairKey(...pair.ids), { ids: pair.ids, bond: pair.bond });
      }
    if (Array.isArray(saved?.history))
      for (const r of saved.history.slice(-24)) {
        if (
          !validPair(r?.ids) ||
          !Number.isInteger(r.day) ||
          r.day < 1 ||
          r.day > m.clock.day ||
          typeof r.leg !== 'string' ||
          !Object.hasOwn(rotation, r.leg) ||
          typeof r.topic !== 'string' ||
          !Object.hasOwn(exchanges, r.topic) ||
          ![0, 1, 2].includes(r.answer) ||
          !score(r.before) ||
          !score(r.bond) ||
          !Array.isArray(r.changes) ||
          r.changes.length !== 2 ||
          this.history.some((h) => h.day === r.day && h.leg === r.leg)
        )
          continue;
        const expected = result(this.story(r), r.answer);
        if (
          bounded(r.before + expected.bond) !== r.bond ||
          !r.changes.every(
            (v, i) =>
              Number.isInteger(v) &&
              (expected.trust[i] < 0 ? v <= 0 && v >= expected.trust[i] : v >= 0 && v <= expected.trust[i]),
          )
        )
          continue;
        const filed =
          Number.isInteger(r.filed) &&
          r.filed >= r.day + (r.leg === 'morning' ? 0 : 1) &&
          r.filed <= m.clock.day &&
          m.people.roster.has(r.host);
        const { ids, day, leg, topic, answer, before, bond, changes } = r;
        this.history.push({
          ids,
          day,
          leg,
          topic,
          answer,
          before,
          bond,
          changes,
          filed: filed ? r.filed : null,
          host: filed ? r.host : null,
          effect: filed && [-1, 0, 1].includes(r.effect) ? r.effect : 0,
        });
        this.pairs.set(pairKey(...ids), { ids, bond });
      }
  }
  reset() {
    this.pairs = new Map();
    this.history = [];
    this.session = null;
  }
  snapshot() {
    return { pairs: [...this.pairs.values()], history: this.history };
  }
  bond(ids) {
    return this.pairs.get(pairKey(...ids))?.bond ?? 0;
  }
  names(ids) {
    const [a, b] = ids.map((id) => this.city.people.roster.get(id));
    return a.first === b.first ? [a.name, b.name] : [a.first, b.first];
  }
  label(ids, bond = this.bond(ids)) {
    return this.names(ids).join(' & ') + ' · ' + pairName(bond);
  }
  story(r) {
    return exchanges[r.topic](...this.names(r.ids));
  }
  words(r) {
    return r.answer === 2
      ? 'Miwl stayed silent.'
      : 'Miwl backed ' + this.names(r.ids)[r.answer] + ' · “' + this.story(r).sides[r.answer] + '”';
  }
  // At the minimum score, another contested decision still splits the pair.
  divided(r) {
    return r.bond < r.before || r.bond === -3;
  }
  changes(r) {
    const names = this.names(r.ids);
    const trust = r.changes.some(Boolean)
      ? 'Trust · ' + names.map((name, i) => name + ' ' + signed(r.changes[i])).join(' · ')
      : 'Trust unchanged';
    return (
      trust + ' · ' + pairName(r.bond) + (r.before === r.bond ? '' : ' (' + signed(r.bond - r.before) + ')')
    );
  }
  latest(id) {
    return this.history.findLast((r) => r.ids.includes(id));
  }
  // Plan once per leg, even if the camera or HUD asks several times a frame.
  start(trip, leg) {
    const day = this.city.clock.day;
    if (this.history.some((r) => r.day === day && r.leg === leg)) return { trip, leg, done: true };
    const ids = [...trip.ids];
    const recent = this.history.filter((r) => r.ids.includes(ids[0]) && r.ids.includes(ids[1]));
    const last = recent.at(-1);
    const before = this.bond(ids);
    let topic;
    if (last && last.answer !== 2 && before < 0 && last.topic !== 'patch' && this.divided(last)) {
      topic = 'patch';
      // The coworker Miwl backed is the one who needs to apologise.
      if (ids[0] !== last.ids[last.answer]) ids.reverse();
    } else {
      if (ids[0] % 2 < ids[1] % 2 || (ids[0] % 2 === ids[1] % 2 && day % 2 === 0)) ids.reverse();
      if (before >= 2 && !recent.slice(-3).some((r) => r.topic === 'buddy')) topic = 'buddy';
      else {
        const topics = rotation[leg],
          index = (day - 1) % topics.length;
        const pool = [...topics.slice(index), ...topics.slice(0, index)];
        topic = pool.find((t) => !recent.slice(-3).some((r) => r.topic === t)) ?? pool[0];
      }
    }
    const draft = { ids, day, leg, topic, before };
    const story = this.story(draft),
      names = this.names(ids);
    const options = [...story.sides.map((text, i) => names[i] + ' · ' + text), 'Stay silent'];
    return { trip, ...draft, names, story, options, turn: 0, seconds: 0, lines: story.lines };
  }
  get active() {
    if (!this.talk.riding) return null;
    const { pool } = this.city,
      trip = pool.trip,
      leg = this.talk.leg;
    if (trip.ids.length !== 2 || pool.aboard.length !== 2) return null;
    if (this.session?.trip !== trip || this.session.leg !== leg) this.session = this.start(trip, leg);
    return this.session.done ? null : this.session;
  }
  get current() {
    const s = this.active;
    if (!s || s.solo) return null;
    const p = this.city.people.roster.get(s.ids[s.turn % 2]);
    return {
      group: s,
      p,
      topic: s.topic,
      leg: s.leg,
      line: s.lines[s.turn],
      record: s.record,
      options: s.options,
    };
  }
  // Speech has a separate clock. Looking back pauses traffic and the
  // workday, but the other passenger can still reply. No time limit to vote.
  tick(dt, speaking) {
    const s = this.active;
    if (!s || s.solo) return false;
    if (s.finished) {
      if (s.record && !this.talk.focus) s.done = true;
      return false;
    }
    s.seconds += dt;
    if (s.seconds < Math.max(3.1, s.lines[s.turn].length / 13) || (speaking && s.seconds < 12)) return false;
    if (s.turn < s.lines.length - 1) this.listen(s.turn + 1);
    else {
      s.finished = true;
      if (s.record && !this.talk.focus) s.done = true;
    }
    return true;
  }
  listen(turn) {
    const s = this.active;
    if (!s || !Number.isInteger(turn) || !s.lines[turn]) return;
    s.turn = turn;
    s.seconds = 0;
    s.finished = false;
    s.play = (s.play ?? 0) + 1;
  }
  answer(answer) {
    const s = this.active;
    if (!s || s.solo || s.record || ![0, 1, 2].includes(answer)) return false;
    const { ids, day, leg, topic, before } = s,
      m = this.city;
    const outcome = result(s.story, answer);
    const changes = ids.map((id, i) => m.after.trust(m.people.roster.get(id), outcome.trust[i]));
    const bond = bounded(before + outcome.bond);
    const r = { ids, day, leg, topic, answer, before, bond, changes, filed: null, host: null, effect: 0 };
    this.pairs.set(pairKey(...ids), { ids, bond });
    this.history.push(r);
    if (this.history.length > 24) this.history.shift();
    s.record = r;
    s.lines = s.story.replies[answer];
    this.listen(0);
    m.events.push([this.divided(r) ? 'click' : 'ding']);
    m.after.note(this.label(ids) + ' · ' + this.words(r));
    return true;
  }
  // The next check-in resolves individual and shared reports in one save.
  arrive() {
    const m = this.city,
      c = m.clock,
      reports = [];
    for (const r of this.history) {
      if (r.filed || (r.day === c.day && r.leg !== 'morning')) continue;
      const slot = r.leg === 'morning' ? 0 : 1;
      const swap = r.ids.includes(c.host(slot).id) && !r.ids.includes(c.host(1 - slot).id);
      const host = c.host(swap ? 1 - slot : slot);
      r.filed = c.day;
      r.host = host.id;
      // Allies co-sign the work. Rivals escalate a split decision. If both
      // meeting leads rode along, neither has to judge their own argument.
      const effect = this.divided(r) ? (r.bond <= -2 && r.answer !== 2 ? -1 : 0) : r.bond >= 2 ? 1 : 0;
      if (effect && !r.ids.includes(host.id)) r.effect = m.after.trust(host, effect);
      m.people.alliances.atOffice(r, this.divided(r));
      reports.push(r);
    }
    return reports;
  }
  summary(r) {
    if (!r.filed) return this.label(r.ids, r.bond) + ' · See how they handle it at work.';
    const line = this.story(r).office[r.answer];
    return r.effect
      ? line +
          ' ' +
          this.city.people.roster.get(r.host).first +
          (r.effect > 0 ? ' got a joint plan' : ' got conflicting reports') +
          ' · Trust ' +
          signed(r.effect)
      : line;
  }
  atMeeting(host) {
    const r = this.history.findLast((r) => r.filed === this.city.clock.day && r.host === host.id);
    return r && this.summary(r);
  }
  // On the next pass by the lift the two leads compare what they heard.
  lobby(actor, turn, side) {
    const c = this.city.clock;
    if (!c.atOffice || turn % 3 !== 1 || actor.staffId !== c.host(side).id) return;
    const r = this.history.findLast((r) => r.filed === c.day);
    if (!r) return;
    const [a, b] = this.names(r.ids);
    if (r.ids.includes(actor.staffId)) {
      const name = r.ids[0] === actor.staffId ? b : a;
      return this.divided(r)
        ? 'I’ve asked for a different shift from ' + name + '. For now.'
        : name + ' and I can cover that together.';
    }
    if (!side)
      return r.answer === 2
        ? 'Miwl left ' + a + ' and ' + b + ' to talk it out. Did that work?'
        : 'Miwl backed ' + this.names(r.ids)[r.answer] + ' in the car. How did that go down?';
    if (r.bond <= -2 && this.divided(r)) return 'I can’t even get them on the same call anymore.';
    if (r.bond >= 2 && !this.divided(r))
      return 'They’re a team now. They’ve already asked for their next project together.';
    return this.divided(r)
      ? 'They sent me separate notes. Two very different stories.'
      : 'I just saw them sharing notes over chai.';
  }
  recall(id) {
    const r = this.latest(id);
    if (!r || r.filed !== this.city.clock.day) return;
    const i = r.ids.indexOf(id),
      name = this.names(r.ids)[1 - i];
    if (r.answer === 2)
      return this.divided(r)
        ? name + ' and I still don’t agree. We’ll have to sort it out.'
        : 'Thanks for letting ' + name + ' and me work that out in the car.';
    if (r.answer === i) return 'Thanks for backing me in the car with ' + name + '. I won’t forget.';
    return this.divided(r)
      ? 'You sided with ' + name + ' in the car. That stung.'
      : 'You and ' + name + ' might be onto something.';
  }
}
