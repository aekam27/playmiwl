import { ReviewPressure } from './pressure.mjs';
import { promotion } from './plots.mjs';
import { signedGroups, influence } from './alliances.mjs';
import { CityRoute } from './city-route.mjs';

export const APPRAISAL = 3;
const choice = (v) => (v === 0 || v === 1 ? v : null);
const fields = ['Operations', 'Engineering', 'Team'];
const seat = 'Head of Delivery';

// The three existing saves are the record of work. A replay replaces its
// own entry and never earns a second point for the same achievement.
export class Appraisal extends CityRoute {
  constructor(city, site, saved) {
    super();
    this.city = city;
    this.site = site;
    this.id = APPRAISAL;
    this.title = 'Performance appraisal';
    this.chapter = 0;
    this.reset();
    if (!this.ready || !saved) return;
    this.hall[0] = choice(saved.hall);
    this.minutes = saved.minutes === true;
    this.exhibit = choice(saved.exhibit);
    this.pressure.restore(saved.pressure, this.exhibit !== null && choice(saved.reply) !== null);
    // A review already underway on an older save has passed the deadline.
    if (this.exhibit !== null && !saved.pressure) this.pressure.closed = true;
    if (this.exhibit === null || choice(saved.reply) === null) return;
    // Keep who actually signed the review. Later conversations cannot
    // change a filed decision, including after a reload.
    const used = new Set();
    const restore = (ids) => {
      if (!Array.isArray(ids) || ids.length > 2) return null;
      for (const id of ids) {
        if (used.has(id) || !city.people.roster.has(id)) return null;
        used.add(id);
      }
      return ids;
    };
    const friends = restore(saved.friends),
      critics = restore(saved.critics);
    if (friends && critics)
      this.record = {
        friends,
        critics,
        reply: saved.reply,
        groups: signedGroups(city.people.roster, saved.groups),
        custody: saved.custody === 1 || saved.custody === 2 ? saved.custody : 0,
      };
  }
  reset() {
    this.city.plots?.clear(promotion);
    this.city.career?.reset();
    this.pressure = new ReviewPressure(this.city, 0);
    this.record = null;
    this.verdict = null;
    this.exhibit = null;
    this.hall = [null];
    this.minutes = false;
  }
  snapshot() {
    return {
      minutes: this.minutes,
      hall: this.hall[0],
      exhibit: this.exhibit,
      pressure: this.pressure.snapshot(),
      ...this.record,
    };
  }
  get completed() {
    const [bus, outage, demo] = this.city.stories;
    return [bus.week.page === 'won', outage.done, demo.done];
  }
  get count() {
    return this.completed.filter(Boolean).length;
  }
  get ready() {
    return this.completed.every(Boolean);
  }
  get next() {
    return this.city.stories[this.completed.indexOf(false)] ?? this;
  }
  get done() {
    return !!this.record;
  }
  get round() {
    return this.done ? 2 : this.exhibit === null ? 0 : 1;
  }
  get hostName() {
    return this.round === 1 ? 'Vesper' : 'Bramble';
  }
  get week() {
    return {
      day: this.site.id,
      name: 'Appraisal',
      page: this.done ? 'won' : this.exhibit === null ? 'choice' : 'challenge',
      persistent: !!this.city.storage && this.city.shuttle.week.persistent,
      helped: this.minutes,
      answers: [],
    };
  }
  get destination() {
    return this.done ? null : this.site;
  }
  get headline() {
    return this.done
      ? this.result.winner + ' · ' + seat
      : this.exhibit === null
        ? 'One open role'
        : 'Who led the work?';
  }
  get hint() {
    if (this.done) return this.result.winner + ' won the promotion. The signed ballots are in your notebook.';
    return 'Meet ' + this.hostName + ' at Harbour Hall · L5. Two votes win the promotion.';
  }
  get hallOffer() {
    return {
      line: 'Byte and I wrote the summary. Do we really need to send the originals?',
      replies: ['Attach the bus minutes', 'Copy the panel on every log'],
      responses: [
        'Operations has the signed minutes. You can use your slot for the release logs.',
        'The panel sees the full thread. A leaked edit can’t block Engineering.',
      ],
    };
  }
  get coworkerHint() {
    return 'I filed the signed minutes. Operations can see who saved the shuttle.';
  }
  coworker(r) {
    if (r.site !== this.site || this.done || this.city.job) return r.site.tip;
    this.minutes = true;
    this.city.dirty = true;
    return this.coworkerHint;
  }
  get gossip() {
    if (this.done)
      return this.result.promoted
        ? ['Miwl got the job!', 'First thing he did was put the team on the release notes.']
        : ['They gave it to Vesper.', 'Guess who he asked to cover his first weekend?'];
    return [
      'Miwl or Vesper? There’s only one opening.',
      'I saw Byte taking Vesper to lunch before the vote.',
    ];
  }
  // Feed one story into the next, whichever order the player chooses.
  callback(id) {
    const [bus, outage, demo] = this.completed;
    if (id !== 2 && demo)
      return this.city.stories[2].ending === 2
        ? 'Vesper is using your demo in his promotion pitch.'
        : 'Pip kept the demo credits for your review.';
    if (id !== 1 && outage)
      return this.city.stories[1].ending === 2
        ? 'Pip’s transfer request is still on your desk.'
        : 'Pip kept a copy of the report that cleared him.';
    if (id !== 0 && bus)
      return this.city.shuttle.week.day === 5
        ? 'The driver who saved the vote has nominated you for promotion.'
        : 'The night crew put your name forward for Head of Delivery.';
    return 'You and Vesper are up for the same promotion.';
  }
  // Players can open this file before the panel convenes. Report only
  // completed outcomes, never the default ending of an unfinished story.
  get file() {
    const [bus, outage, demo] = this.city.stories;
    const w = bus.week;
    return [
      w.page === 'won'
        ? (w.day === 5 ? 'Saved the bus on appeal' : 'Saved twelve seats') +
          (w.answers[2] === 0 ? ' · Gave Pip credit' : ' · Let Vesper take credit')
        : 'Save the shuttle and document the riders.',
      outage.done
        ? ['Cleared Pip publicly', 'Cleared Pip in the report', 'Left Pip blamed'][outage.ending] +
          (outage.mistakes ? ' · Retried rollback' : ' · First try')
        : 'Restore checkout and decide who takes the blame.',
      demo.done
        ? ['Shared the stage', 'Corrected the credits later', 'Vesper took credit'][demo.ending] +
          (demo.mistakes ? ' · Retried fix' : ' · First try')
        : 'Fix duplicate orders and settle the credits.',
    ];
  }
  get pip() {
    const [bus, outage, demo] = this.city.stories;
    return Number(bus.week.answers[2] === 0) + Number(outage.ending !== 2) + Number(demo.ending !== 2) >= 2;
  }
  get groups() {
    return this.done
      ? this.record.groups
      : (this.city.plots?.signed(promotion) ?? this.city.people.alliances.active);
  }
  get audited() {
    return this.hall[0] === 1 || this.record?.reply === 1;
  }
  get peers() {
    return this.record ?? this.pressure.panel;
  }
  get message() {
    if (this.ready) return 'HR · “Bring one attachment. Vesper has already met with Byte.”';
    const id = this.next.id;
    if (this.next.week.page !== 'choice' || (id ? this.next.phase : this.next.week.day))
      return 'Your next project is waiting. Pick up where you left off.';
    if (id === 1) return 'Pip · “I’m on the last shuttle. Why is my name in the incident channel?”';
    if (id === 2)
      return this.city.stories[1].ending === 2
        ? 'Pip · “They kept my name on the incident and took it off the demo.”'
        : 'Pip · “You cleared my name. Now Vesper’s taken both our names off the slides.”';
    return 'Pip · “I’m still at the office. Did you hear they’re cutting our ride home?”';
  }
  get proof() {
    const w = this.city.shuttle.week;
    if (this.exhibit === 0) return 'You submitted the twelve riders’ petition.';
    if (this.minutes || this.hall[0] === 0) return 'Legal filed the signed shuttle minutes.';
    if (w.day === 5) return 'The driver signed your appeal.';
    if (w.records[0]?.hits > 0) return 'Your stop scans prove who counted the riders.';
    if (w.records[3]?.hits >= 18) return 'All eighteen replies name you.';
    if (w.contacts & 1) return 'Nia vouched for your passenger count.';
    return '';
  }
  get leak() {
    return this.peers.critics.length > 0 && !this.audited;
  }
  get techPoints() {
    const [, outage, demo] = this.city.stories;
    return (
      Number(outage.ending !== 2) +
      Number(demo.ending !== 2) +
      Number(!outage.mistakes && !demo.mistakes) +
      Number(this.exhibit === 1) +
      Number(this.record?.reply === 1)
    );
  }
  get witness() {
    return this.city.people.roster.get(this.peers.friends[0] ?? this.groups?.defend[0]);
  }
  get voices() {
    if (this.round !== 1) return [];
    const witness = this.witness;
    const critic = this.city.people.roster.get(this.peers.critics[0]);
    const voices = [];
    if (witness)
      voices.push({
        p: witness,
        kind: 'friend',
        line: 'I saw who stayed to fix it.',
        effect: 'Ready to testify',
      });
    if (critic)
      voices.push({
        p: critic,
        kind: 'gossip',
        enemy: 'Byte',
        line: 'I cut Miwl out of the thread.',
        effect: this.leak ? 'Blocks Engineering unless challenged' : 'The panel has the original',
      });
    return voices;
  }
  get ballots() {
    const { friends, critics, reply } = this.peers;
    const sponsor = this.witness?.name ?? (this.pip ? 'Pip' : null);
    const called = reply === 0 && !!sponsor;
    const support =
      friends.length +
      Number(this.pip) +
      Number(called) -
      critics.length +
      influence(this.groups, this.audited);
    const critic = this.city.people.roster.get(critics[0]);
    const tech = this.techPoints;
    const team = [this.pip ? 'Pip +1' : 'Pip abstains'];
    if (friends.length) team.push('Friends +' + friends.length);
    if (critics.length) team.push('Critics −' + critics.length);
    if (this.groups?.defend.length) team.push('Joint statement +1');
    if (this.groups?.exposed) team.push('Forgery exposed · objection withdrawn');
    else if (this.groups?.oppose.length)
      team.push(this.audited ? 'Objection overturned' : 'Joint objection −1');
    if (called) team.push(sponsor + ' spoke +1');
    if (!friends.length && !critics.length && !called && !this.groups) team.push('No peer feedback');
    // The missed slot already costs host trust. Keep the reason on the
    // signed review without taking another point for the same absence.
    const custody = this.record?.custody ?? this.city.clock?.custody;
    if (custody) team.push(custody === 2 ? 'Caught up after custody' : 'Host covered during custody');
    const votes = [
      [
        !!this.proof,
        this.proof ||
          (this.done ? 'Vesper signed the only report in the file.' : 'Missing the rider petition.'),
      ],
      [
        !this.leak && tech >= 3,
        this.leak
          ? critic.name + ' ' + (this.pressure.finding(critic.id) ?? 'sent Byte an edited log.')
          : tech >= 3
            ? reply === 1
              ? 'The audit verified your work.'
              : 'Your fixes passed the panel’s checks.'
            : tech + ' of 3 checks · ' + (this.done ? 'Byte backed Vesper' : 'More proof needed'),
      ],
      [support >= 2, team.join(' · ')],
    ];
    return votes.map(([yes, reason], i) => ({ name: fields[i], yes, reason }));
  }
  get result() {
    if (!this.done) return null;
    if (!this.verdict) {
      const votes = this.ballots;
      const total = votes.filter((v) => v.yes).length;
      const promoted = total >= 2;
      this.verdict = {
        votes,
        total,
        promoted,
        winner: promoted ? 'Miwl' : 'Vesper',
        split: Math.max(total, 3 - total) + '–' + Math.min(total, 3 - total),
      };
    }
    return this.verdict;
  }
  get talk() {
    if (this.done) {
      const { promoted, split } = this.result;
      return {
        actor: 'bramble',
        title: promoted ? 'Miwl gets the promotion' : 'Vesper gets the promotion',
        quote: promoted
          ? 'The vote is ' + split + '. Miwl, you’re our new Head of Delivery.'
          : 'By ' + split + ', the panel has named Vesper Head of Delivery.',
        detail: promoted
          ? 'Your first act as lead is to put every contributor’s name on the launch email.'
          : 'Vesper forwards you the congratulations email. “Can you cover my weekend shift?”',
        options: [],
      };
    }
    if (this.exhibit === null)
      return {
        actor: 'bramble',
        title: 'One promotion. Two names.',
        quote: 'The bus runs. Checkout works. The demo shipped. Vesper says he led all three.',
        detail:
          'Two of three votes win Head of Delivery. You can attach one document before the panel meets.',
        options: [
          [
            'Show the rider petition',
            this.proof
              ? 'Operations already has proof. Confirm it in person.'
              : 'Show Operations who saved the night shuttle.',
          ],
          ['Submit both release logs', 'Link the outage and demo fixes to Miwl. Add one Engineering check.'],
        ],
      };
    const sponsor = this.witness?.name ?? (this.pip ? 'Pip' : null);
    return {
      actor: 'vesper',
      title: 'Who really led the work?',
      quote: 'Miwl closed tickets. I led the project.',
      detail: this.leak
        ? this.pressure.finding(this.peers.critics[0])
          ? 'A witness changed their account. You can challenge it with the original logs.'
          : 'Byte has an edited log. You get one reply.'
        : 'One reply left. Get three technical checks or two net endorsements to win that vote.',
      options: [
        [
          sponsor ? 'Call ' + sponsor : 'Let the team vote',
          sponsor
            ? 'Add one endorsement to the team vote.'
            : 'No sponsor yet. Stand up to talk to a coworker first.',
        ],
        [
          'Challenge Byte’s version',
          this.groups?.oppose.length && !this.groups.exposed && !this.audited
            ? 'Overturn the group’s objection and check the original logs.'
            : this.leak
              ? 'Stop the leak and add one Engineering check.'
              : 'Read the archive aloud for one Engineering check.',
        ],
      ],
    };
  }
  get dialogue() {
    const r = this.city.office;
    return r?.seated && !r.sideOffer && !this.city.job && r.site === this.site && (!this.done || r.celebrate)
      ? this.talk
      : null;
  }
  respond(i) {
    if (choice(i) === null || this.done || !this.dialogue) return;
    const m = this.city;
    this.pressure.settle();
    if (this.exhibit === null) {
      this.exhibit = i;
      m.events.push(['ding']);
    } else {
      this.record = { ...this.peers, reply: i, groups: this.groups, custody: m.clock.custody };
      m.clock.custody = 0;
      m.office.celebrate = true;
      m.events.push([this.result.promoted ? 'win' : 'hit']);
    }
    this.refresh();
    m.save();
  }
  refresh() {
    const m = this.city;
    for (const room of m.rooms) {
      const here = room.site === this.site;
      room.speaker = here ? this.talk.actor : null;
      room.briefing = !here
        ? undefined
        : [
            this.title,
            seat,
            this.result?.winner ?? 'Miwl',
            this.done ? this.result.split + ' · Appointed' : 'vs Vesper',
            this.result?.votes.map((v) => v.yes) ?? [],
          ];
    }
    m.dirty = true;
  }
  enter(r) {
    r.sideOffer = false;
    r.celebrate = this.done && r.seated && r.site === this.site;
    if (r.site === this.site && !this.city.job) r.returning = false;
  }
  restart() {
    this.reset();
    this.pressure.plan();
    this.refresh();
    this.city.life.resetEncounter();
    this.city.save();
  }
  indoor() {
    return false;
  }
  tick() {}
}
