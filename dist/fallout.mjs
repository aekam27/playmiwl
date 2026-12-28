import { Reconciliation, rumourType } from './reconcile.mjs';
import { signedGroups } from './alliances.mjs';
import { canAlter, appraisal } from './plots.mjs';
import { schemeFor } from './plot-lines.mjs';

const replies = ['private', 'public', 'proof', 'silence'];
const score = (n) => Number.isInteger(n) && Math.abs(n) <= 4;
const validDay = (day) => Number.isSafeInteger(day) && day > 0;
const scripts = [
  {
    claim: 'Someone said you gave HR my name to save your own job. Did you?',
    pitch: 'He named you as his source. Pull your support before HR calls.',
    doubt: 'Then why did HR send me a copy with the name blacked out?',
    proof: 'Show the redacted report',
    evidence: 'The copy HR received has no witness name. The black bar is on the original.',
    cleared: 'You kept my name out of it. I’ll tell the others I saw the original.',
  },
  {
    claim: 'I heard you asked for my shifts to go to someone more “loyal”. Is that true?',
    pitch: 'Check next week’s rota. Miwl has already given away your shifts.',
    doubt: 'That rota looks old. Where’s the approval stamp?',
    proof: 'Send the signed rota',
    evidence: 'The rumour came from an unsigned draft. Scheduling kept every shift on the final rota.',
    cleared: 'There’s my name on every shift. I owe you one.',
  },
  {
    claim: 'People are saying you called my work “dead weight” in your report.',
    pitch: 'He wrote “dead weight” next to your project. Still want to vouch for him?',
    doubt: 'Was that about my work? He said the old approval process was slowing us down.',
    proof: 'Show the full paragraph',
    evidence: 'Miwl called the extra approval step “dead weight” and credited the team for cutting it.',
    cleared: 'They cut out the line where you thanked us. I’ll bring the whole page.',
  },
  {
    claim: 'Did you ask the panel to take my name off the promotion list?',
    pitch: 'He took your name off the shortlist. Don’t let him use your endorsement.',
    doubt: 'That’s the attendance list. Has anyone seen the nominations?',
    proof: 'Open the nomination receipt',
    evidence:
      'The sheet going around lists who attended. The panel received Miwl’s nomination for his friend.',
    cleared: 'You actually put me forward. My name stays on your statement.',
  },
];

export function rumour(entry) {
  return scripts[rumourType(entry)];
}
export function retaliation(entry, roster) {
  const subject = roster.get(entry.link);
  const order = entry.orders[entry.groups.exposed.ids.indexOf(entry.link)];
  return 'Miwl got ' + subject.first + ' ' + order + '. ' + rumour(entry).pitch;
}
export function consequence(entry, i) {
  return entry.orders[i] === 'fired'
    ? entry.repeat[i]
      ? 'Second finding'
      : 'Led the forgery'
    : 'Junior role · No solo vote';
}
export function motive(entry, roster) {
  const source = roster.get(entry.link).first;
  return {
    signer: 'signed the objection with ' + source,
    ride: 'became friends with ' + source + ' on the commute',
    past: 'backed ' + source + ' at an earlier meeting',
    shift: 'worked the same shift as ' + source,
    office: 'worked with ' + source + ' at ' + roster.get(entry.link).b.building,
  }[entry.tie];
}

export class Fallout {
  constructor(people) {
    this.people = people;
  }
  get city() {
    return this.people.city;
  }
  reset() {
    this.history = [];
    this.repair = new Reconciliation(this);
    this.visitors = null;
    for (const p of this.people.roster.values()) {
      p.demoted = p.fired = p.a.fired = false;
    }
  }
  // Rebuild status in filing order. A saved UI label or a second read of a
  // decision can never promote a first offence to a second finding.
  apply(entry) {
    const { roster } = this.people,
      { ids, kind } = entry.groups.exposed;
    const repeat = ids.map((id) => roster.get(id).demoted);
    const orders = ids.map((id, i) => {
      const p = roster.get(id);
      const fired = repeat[i] || (i === 0 && kind >= 4);
      p.fired = p.a.fired = fired;
      p.demoted = !fired;
      return fired ? 'fired' : 'demoted';
    });
    this.history.push({ ...entry, repeat, orders });
    return this.history.at(-1);
  }
  restore(data) {
    if (!Array.isArray(data)) return;
    const { roster, known } = this.people;
    // Replay retaliation decisions between forgeries, so a later second
    // offence has the same outcome before and after loading a save.
    const decisions = new Map();
    const applyDue = () => {
      for (const record of decisions.get(this.history.length) ?? []) this.repair.discipline(record);
      decisions.delete(this.history.length);
    };
    for (const item of data) {
      applyDue();
      const groups = signedGroups(roster, item?.groups);
      if (
        !groups?.exposed ||
        !validDay(item.day) ||
        !Number.isInteger(item.slot) ||
        item.slot < 0 ||
        item.slot > appraisal ||
        (item.slot === appraisal && !validDay(item.period)) ||
        schemeFor(item.slot, item.period) !== groups.exposed.kind ||
        groups.exposed.ids.some((id) => !canAlter(id) || !known.has(id) || roster.get(id).fired)
      )
        continue;
      const { day, slot, period, ally, target, tie, link, reply, before, after } = item;
      const entry = this.apply({ day, slot, period: slot === appraisal ? period : 0, groups });
      if (
        !groups.exposed.ids.includes(link) ||
        !roster.has(ally) ||
        roster.get(ally).fired ||
        groups.exposed.ids.includes(ally) ||
        groups.defend.includes(ally) ||
        !['signer', 'ride', 'past', 'shift', 'office'].includes(tie)
      )
        continue;
      Object.assign(entry, { ally, tie, link });
      if (
        !known.has(target) ||
        target === ally ||
        groups.exposed.ids.includes(target) ||
        roster.get(target).fired
      )
        continue;
      Object.assign(entry, {
        target,
        heard: item.heard === true,
        sent: validDay(item.sent) && item.sent >= day ? item.sent : day,
      });
      if (replies.includes(reply) && score(before) && score(after) && (reply !== 'proof' || entry.heard))
        Object.assign(entry, {
          reply,
          before,
          after,
          turned: item.turned === true,
          unread: item.unread === true,
        });
      this.repair.restore(entry, item.repair, decisions, data.length);
    }
    applyDue();
  }
  snapshot() {
    return this.history.map(({ orders, repeat, ...entry }) => {
      if (entry.repair) {
        const { order, ...repair } = entry.repair;
        entry.repair = repair;
      }
      return entry;
    });
  }
  lookup(f, slot) {
    if (!f?.exposed || !Number.isInteger(f.ruling)) return;
    const e = this.history[f.ruling];
    if (!e) return;
    if (
      e.slot === slot &&
      e.period === f.period &&
      e.groups.exposed.kind === f.kind &&
      e.groups.exposed.ids.every((id, i) => f.ids[i] === id)
    )
      return e;
  }
  accomplice(groups) {
    const { roster, alliances } = this.people;
    const ids = groups.exposed.ids;
    const available = (id) => {
      const p = roster.get(id);
      return p && !p.fired && !p.demoted && p.trust <= 0 && !groups.defend.includes(id) && !ids.includes(id);
    };
    const signer = groups.oppose.find(available);
    if (signer !== undefined) return { ally: signer, tie: 'signer', link: ids[0] };
    for (const row of [...this.city.rideTalk.backseat.history].reverse()) {
      const link = row.ids.find((id) => ids.includes(id)),
        ally = row.ids.find(available);
      if (row.bond > 0 && link !== undefined && ally !== undefined) return { ally, tie: 'ride', link };
    }
    for (const old of [...alliances.minutes].reverse()) {
      const link = old?.oppose.find((id) => ids.includes(id)),
        ally = old?.oppose.find(available);
      if (link !== undefined && ally !== undefined) return { ally, tie: 'past', link };
    }
    // On a first exposure there may only be two signers. Look for a real
    // shift mate in the same building before falling back to a colleague.
    for (const sameShift of [true, false])
      for (const link of ids) {
        const source = roster.get(link);
        for (const p of roster.values())
          if (p.b === source.b && available(p.id) && (!sameShift || p.role === source.role))
            return { ally: p.id, tie: sameShift ? 'shift' : 'office', link };
      }
    return {};
  }
  file(f, slot, active) {
    const groups = signedGroups(this.people.roster, { ...active, exposed: { kind: f.kind, ids: f.ids } });
    if (!groups?.exposed || this.lookup(f, slot)) return;
    const m = this.city,
      a = this.people.alliances;
    f.ruling = this.history.length;
    const entry = this.apply({
      day: m.clock.day,
      slot,
      period: f.period,
      groups,
      ...this.accomplice(groups),
    });
    // Keep the original signatures on this finding, never on a future vote.
    a.circles = a.circles
      .map((c) => ({ ...c, ids: c.ids.filter((id) => !f.ids.includes(id)) }))
      .filter((c) => c.ids.length >= 2);
    this.people.rank();
    if (this.people.roster.get(m.after.guestId)?.fired) m.after.guestId = m.after.guest.id;
    if (this.people.roster.get(m.clock.inviter)?.fired) m.clock.inviter = null;
    if (m.pool.trip?.ids.some((id) => this.people.roster.get(id).fired)) m.pool.cancel(false);
    return entry;
  }
  get pending() {
    const last = this.history.at(-1);
    return last?.target !== undefined && !last.reply ? last : null;
  }
  get notice() {
    const last = this.history.at(-1);
    return this.pending ?? (last?.unread ? last : null);
  }
  // A friend gets the message first. A coworker who spoke up and already
  // trusts Miwl can also be targeted. With nobody to turn, the ally waits.
  recruit() {
    const e = this.history.at(-1);
    if (!e || e.ally === undefined || e.target !== undefined) return;
    const { roster, friend } = this.people;
    const target =
      friend?.id ?? e.groups.defend.find((id) => !roster.get(id).fired && roster.get(id).trust > 0);
    if (target === undefined || e.ally === target) return;
    e.target = target;
    e.sent = this.city.clock?.day ?? e.day;
    e.heard = false;
    this.city.dirty = true;
  }
  get sofa() {
    const e = this.pending,
      m = this.city,
      r = m.office;
    if (!e || e.heard || !r || r.upper || r.seated || r.ride || m.job) return null;
    if (this.visitors?.entry !== e || this.visitors.site !== r.site) {
      const seats = m.life.floors[r.site.id].colleagues;
      const script = rumour(e);
      this.visitors = {
        entry: e,
        site: r.site,
        people: [e.ally, e.target].map((id, i) => {
          const p = this.people.roster.get(id);
          return {
            x: seats[i].x,
            z: seats[i].z,
            seated: true,
            staffId: id,
            style: p.style,
            name: p.name,
            whisper: i ? script.doubt : retaliation(e, this.people.roster),
          };
        }),
      };
    }
    return this.visitors.people;
  }
  // Keep the same two people on the sofa until Miwl leaves reception.
  // They react in the scene even when the player closes the message.
  get conversation() {
    const m = this.city,
      r = m.office;
    if (!r || r.upper || r.ride || r.site !== this.visitors?.site) this.visitors = null;
    return this.visitors?.entry.heard ? this.visitors.people : null;
  }
  get reacting() {
    return !!this.conversation && this.visitors.until > this.city.time;
  }
  listen() {
    if (!this.sofa) return false;
    this.pending.heard = true;
    this.visitors.until = this.city.time + 7.7;
    const [ally, friend] = this.visitors.people;
    ally.whisper = 'Look who’s here. Let’s finish this later.';
    friend.whisper = 'Miwl, did you see my message?';
    friend.attentive = true;
    this.city.life.lastChat = null;
    this.city.save();
    return true;
  }
  get canReply() {
    const m = this.city;
    return (
      !!this.pending &&
      (!m.office?.seated || m.story.week.page === 'won') &&
      !m.story.race &&
      !m.job &&
      !m.people.current
    );
  }
  answer(reply) {
    if (!this.canReply || !replies.includes(reply) || (reply === 'proof' && !this.pending.heard))
      return false;
    this.resolve(reply);
    this.city.save();
    return true;
  }
  resolve(reply, unread = false) {
    const e = this.pending;
    if (!e) return;
    const { roster, alliances: a } = this.people,
      m = this.city,
      p = roster.get(e.target),
      ally = roster.get(e.ally);
    const right = reply === (p.id % 2 ? 'private' : 'public');
    const delta = reply === 'proof' ? 2 : right ? 1 : reply === 'silence' ? -4 : -3;
    e.reply = reply;
    e.before = p.trust;
    m.after.trust(p, delta);
    e.after = p.trust;
    e.unread = unread;
    e.turned = p.trust <= 0 && delta < 0 && ally.trust <= 0;
    if (e.turned) {
      m.after.trust(ally, -1);
      a.form([{ ids: [ally.id, p.id], sign: -1 }], 'revenge');
    } else if (reply === 'proof') {
      // Confiding in a friend can put a broken pair back together.
      const partner = e.groups.defend.find(
        (id) => id !== p.id && !roster.get(id).fired && roster.get(id).trust >= 0,
      );
      if (partner !== undefined && p.trust >= 2) a.form([{ ids: [p.id, partner], sign: 1 }], 'meeting');
    }
    if (this.visitors?.entry === e) {
      this.visitors.until = m.time + 7.7;
      const [a, b] = this.visitors.people;
      a.whisper = e.turned
        ? 'Good. Vesper’s waiting for our signatures.'
        : delta < 0
          ? 'Think it over. You know where to find me.'
          : 'All right. I’ll leave you out of it.';
      b.whisper = e.turned
        ? 'I’m signing with you.'
        : delta < 0
          ? 'I need some time to think.'
          : 'I’m standing by Miwl. Tell Vesper that.';
      b.attentive = !e.turned;
      m.life.lastChat = null;
    }
    m.life.bubble = null;
    m.story.refresh();
    if (!unread) m.events.push([delta > 0 ? 'ding' : 'hit']);
    else
      m.message(
        p.first + ' · ' + (e.turned ? '“I’m signing the objection.”' : '“I wish you’d called.”'),
        'hit',
      );
    m.dirty = true;
  }
  beforeMeeting() {
    const e = this.pending,
      plots = this.city.plots;
    if (e && this.lookup(plots.files[plots.slot], plots.slot) !== e) this.resolve('silence', true);
  }
  endDay(day) {
    if (this.pending && day > this.pending.sent) this.resolve('silence', true);
  }
  testimony(id, positive) {
    const e = this.history.findLast((row) => row.reply && row.target === id);
    if (!e) return;
    if (e.repair?.stage === 'witness')
      return positive
        ? 'I checked the original. Signing that objection was a mistake. I’m backing Miwl.'
        : undefined;
    if (e.repair?.stage === 'filed')
      return positive
        ? this.people.roster.get(e.ally).first +
            ' showed me an edited copy. I saw the original and withdrew my objection.'
        : undefined;
    if (positive && e.reply === 'proof') return rumour(e).cleared;
    if (positive && e.after > e.before)
      return 'Someone tried to turn me against Miwl. He heard me out. I’ll sign.';
    if (!positive && e.turned)
      return this.people.roster.get(e.ally).first + ' warned me about Miwl. I’m withdrawing my support.';
  }
}
