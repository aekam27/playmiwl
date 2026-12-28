import { visits } from './visit.mjs';
import { reportFor } from './assignments.mjs';

// Keep the save key so a player partway through the original office week
// can continue with their choices, allies and completed days intact.
export const OFFICE_SAVE = 'one-more-try.office.week.v1';
export const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
export const people = {
  bramble: 'Bramble · Operations director',
  byte: 'Byte · Tech lead',
  vesper: 'Vesper · Project manager',
  pip: 'Pip · Junior analyst',
};
const talks = [
  {
    actor: 'bramble',
    title: 'Zero passengers?',
    quote: 'The midnight shuttle has zero bookings. On Friday I’m cutting it.',
    detail:
      'Miwl saw Pip at the stop in the rain. Pip shakes his head. He’s still on probation. Bramble is driving to the depot to cancel tonight’s run.',
    options: [
      ['Stay quiet', 'Protect Pip’s name. He can check one stop while you drive.'],
      ['Speak up', '“Pip was there.” Race Bramble for the log yourself.'],
    ],
  },
  {
    actor: 'byte',
    title: 'The cropped screenshot',
    quote: 'Miwl broke the booking app. Look at the error under his name.',
    detail:
      'Miwl had to pay for a taxi. Now the team chat is blaming him. Byte is on his way to erase the original. Grab a bike and beat him to the backup.',
    options: [
      ['Reply to everyone', '“You cropped it.” Byte will know you’re coming.'],
      ['Hold back', 'Keep the timestamp. Catch Byte by surprise.'],
    ],
  },
  {
    actor: 'vesper',
    title: 'One name on the slide',
    quote: 'Pip just follows orders. Drop his name and I’ll show the board your fix.',
    detail:
      'The backup proves Pip was right. Bookings close an hour early. Fix the cutoff with him, then get to the demo room before Vesper presents.',
    options: [
      ['Speak up for Pip', '“He found it. Put both our names on the report.”'],
      ['Let it slide', 'Vesper will let you straight into the demo room.'],
    ],
  },
  {
    actor: 'pip',
    title: 'Behind your back',
    quote: 'I forwarded Byte’s post too. I’m sorry. They’ve taken you off the project.',
    detail:
      'Vesper presented the fix without Miwl. His team chat is locked. Fly between the office towers and ask twelve riders to sign a petition for the board.',
    options: [
      ['Listen first', '“I’m hurt. Will you ask the first two riders to sign?”'],
      ['Go on record', 'Report the rumour. Reach all twelve riders yourself.'],
    ],
  },
  {
    actor: 'byte',
    title: 'Locked out',
    quote: 'Security, pull Miwl’s badge. He changed the cutoff himself.',
    detail: 'The directors meet upstairs in ten minutes.',
    options: [
      ['Use the evidence', 'Strike one of Byte’s claims before the hearing.'],
      ['Take the long way', 'Ask Dispatch for extra time to challenge each lie.'],
    ],
  },
];
const outcomes = [
  'The driver saw a queue. Operations suspended the bus anyway.',
  'The original screenshot showed an early booking cutoff.',
  'Twelve bookings went through at 11:45 pm. Vesper took credit.',
  'The board received twelve signed replies from the night shift.',
  'Byte’s claims fell apart in the hearing.',
  'The driver signed the count. The board reopened the vote.',
];
export const lift = 43;
export const checkpointAt = (index) => 7 + 12 * index;
const bounded = (n, limit) => (Number.isInteger(n) && n >= 0 && n <= limit ? n : 0);
const decision = (actor, title, quote, detail, options) => ({ actor, title, quote, detail, options });
export class OfficeWeek {
  constructor(storage) {
    this.storage = storage;
    this.persistent = !!storage;
    let s;
    try {
      s = JSON.parse(storage?.getItem(OFFICE_SAVE));
    } catch {}
    this.reset();
    if (
      !s ||
      !Array.isArray(s.answers) ||
      s.answers.length > 5 ||
      !s.answers.every((a) => a === 0 || a === 1) ||
      (s.page === 'mission' && s.day === 2) ||
      !['choice', 'mission', 'floor', 'board', 'test', 'won'].includes(s.page)
    )
      return;
    const day = bounded(s.day, 5);
    if (
      (s.page === 'test' && day !== 2) ||
      s.day !== day ||
      (day >= 5 && s.page === 'choice') ||
      (day < 4 && ['board', 'won'].includes(s.page)) ||
      s.answers.length !== (s.page === 'choice' ? day : Math.min(day + 1, 5))
    )
      return;
    this.day = day;
    this.contacts = bounded(s.contacts, 31) & ((1 << (day + 1)) - 1);
    this.passage = s.passage === true;
    this.arrival = ['street', 'lobby', 'office', 'table'].includes(s.arrival) ? s.arrival : this.startAt;
    this.page = s.page;
    this.answers = s.answers.slice();
    if (this.page === 'floor' && day !== 2) {
      this.page = 'mission';
      this.legacy = bounded(s.files, 3);
    } else this.legacy = bounded(s.legacy, 3);
    this.checkpoint = this.page === 'floor' ? bounded(s.checkpoint ?? s.files, 3) : 0;
    this.retries = bounded(s.retries, 999999);
    this.confirmations = bounded(s.confirmations, 12);
    if (day === 3 && s.page === 'floor')
      this.confirmations = this.legacy * 3 + (this.answers[3] === 0 ? 2 : 0);
    for (let i = 0; i < this.count; i++) {
      const r = s.records?.[i];
      if (r && Number.isFinite(r.seconds) && r.seconds >= 0 && r.seconds < 1e6)
        this.records[i] = { seconds: r.seconds, hits: bounded(r.hits, 30), first: r.first === true };
    }
    this.cutoff = bounded(s.cutoff, 6);
    this.losses = bounded(s.losses, 999999);
    this.coverUsed = s.coverUsed === true;
    this.ariUsed = s.ariUsed === true;
    this.saves = bounded(s.saves, 5);
    this.closing = s.closing === 1 ? 1 : 0;
  }
  reset() {
    this.cutoff = this.day = this.checkpoint = this.losses = this.saves = this.closing = 0;
    this.ariUsed = false;
    this.coverUsed = false;
    this.page = 'choice';
    this.arrival = this.startAt;
    this.contacts = 0;
    this.passage = false;
    this.answers = [];
    this.records = [];
    this.retries = this.confirmations = this.legacy = 0;
  }
  get startAt() {
    // The bike finishes at Bookings. The following morning Miwl is
    // already at work when Pip asks for a private word.
    return this.day === 2 || this.day === 3 ? 'office' : 'street';
  }
  get helped() {
    return !!(this.contacts & (1 << this.day));
  }
  save() {
    const {
      day,
      page,
      answers,
      checkpoint,
      records,
      confirmations,
      retries,
      legacy,
      losses,
      saves,
      closing,
      coverUsed,
      cutoff,
    } = this;
    if (this.persistent)
      try {
        this.storage.setItem(
          OFFICE_SAVE,
          JSON.stringify({
            arrival: this.arrival,
            contacts: this.contacts,
            passage: this.passage,
            ariUsed: this.ariUsed,
            day,
            page,
            answers,
            checkpoint,
            records,
            confirmations,
            retries,
            legacy,
            losses,
            saves,
            closing,
            coverUsed,
            cutoff,
          }),
        );
      } catch {
        this.persistent = false;
      }
  }
  get name() {
    return weekdays[this.day] || 'Friday · Overtime';
  }
  get ally() {
    return this.answers[3] === 0 || (this.answers[0] === 0 && this.answers[2] === 0);
  }
  get timestamp() {
    return this.answers[1] === 1;
  }
  get support() {
    if (this.day !== 2) return null;
    if (this.answers[2] === 0 && !this.coverUsed) return 'Pip';
    return this.helped && !this.ariUsed ? 'Ari' : null;
  }
  get response() {
    return this.answers[2] === 0
      ? 'Twelve bookings! Pip has your back. Vesper blocks the demo room.'
      : 'Twelve bookings! Vesper will open the door. ' +
          (this.support === 'Ari' ? 'Ari will cover for you.' : 'Pip won’t cover for you.');
  }
  get assists() {
    return (
      this.saves +
      visits.filter((_, i) => i !== 2 && this.contacts & (1 << i)).length +
      Number(this.answers[0] === 0) +
      Number(this.answers[3] === 0) +
      Number(this.day >= 4 && (this.ally || !this.timestamp)) +
      Number(this.page === 'won' && this.closing === 1)
    );
  }
  get count() {
    return this.day + Number(this.page === 'board' || this.page === 'won');
  }
  get scene() {
    if (this.page === 'test')
      return decision(
        'pip',
        'Fix the cutoff',
        'We clock out at 11:30 pm. Give us ten minutes to book. The driver needs ten minutes to print the route before midnight.',
        'The app closes at 10:30 pm. Try a new cutoff for the twelve riders.',
        [],
      );
    const a = this.answers;
    if (this.page === 'board') {
      if (this.day === 5)
        return decision(
          'bramble',
          'One more hearing',
          'The driver signed it. What did we get wrong?',
          'The bus had twelve riders. The dashboard counted completed bookings. Nobody could book after the cutoff.',
          [['Speak up', 'Show the before and after test. Name everyone who helped.']],
        );
      return decision(
        'bramble',
        'The deciding vote',
        'Twelve riders and not one booking. Why should I pay for that bus?',
        this.ally
          ? 'Pip puts his notebook beside yours. “I can tell them what we tested.”'
          : 'Pip has gone back to his desk. Vesper is already asking the board to vote.',
        [
          ['Speak up', 'Show how twelve bookings failed before the fix.'],
          this.ally
            ? ['Give Pip the floor', 'Let him run the demo. Back him up with your report.']
            : ['Stay silent', 'Wait for Vesper to tell the board what happened.'],
        ],
      );
    }
    if (this.page === 'won')
      return decision(
        'pip',
        'Twelve seats home',
        this.closing
          ? 'That’s the first time anyone’s let me present. Look, the bus is here!'
          : 'They put both our names on the fix. Save me a seat by the window?',
        (this.day === 5 ? 'The appeal passed. ' : 'The board voted to keep the shuttle. ') +
          'Miwl watches twelve confirmations come in. He closes his laptop in time to catch the bus too.',
        [],
      );
    const talk = { ...talks[this.day] };
    if (this.day === 1 && a[0] === 1)
      talk.detail =
        'HR called Pip in. The bus is gone. Now Byte is heading to the backup vault to erase the original. Take the bike and get there first.';
    if (this.day === 3 && a[2] === 0)
      talk.detail =
        'Vesper cut your slide after you defended Pip. Pip kept a copy. With team chat locked, fly across downtown and ask twelve riders to sign for a new hearing.';
    if (this.day === 3 && this.helped)
      talk.options = [
        ['Listen first', '“I’m hurt. Jo signed. Could you find two more riders?”'],
        ['Go on record', 'Report the rumour. Find the eleven remaining riders yourself.'],
      ];
    if (this.day === 4) {
      talk.detail = this.ally
        ? 'Pip steps between you and Security. “He wasn’t even on the project then.” He hands you the approval thread. Your badge stays on.'
        : this.timestamp
          ? 'The timestamp you saved puts the change before your first day. Security hands your badge back.'
          : 'Nobody steps in. Security takes your badge. The shuttle driver gets you a visitor pass and offers to help.';
      if (!this.ally && !this.timestamp)
        talk.options = [
          ['Challenge Byte', 'Challenge all four claims on the hearing floor.'],
          talk.options[1],
        ];
    }
    return talk;
  }
  choose(index) {
    if (!Number.isInteger(index) || !['choice', 'board'].includes(this.page) || !this.scene.options[index])
      return false;
    if (this.page === 'choice') {
      this.answers.push(index);
      this.page = this.day === 2 ? 'test' : 'mission';
      if (this.day === 3) this.confirmations = (index ? 0 : 2) + Number(this.helped);
    } else if (!index || this.ally) {
      this.closing = index;
      this.page = 'won';
    } else {
      this.day = 5;
      this.page = 'mission';
      this.coverUsed = false;
      this.losses++;
    }
    this.save();
    return true;
  }
  // A shift must end before booking closes, with time left for dispatch.
  // The app offers quarter-hour slots from 10:30 pm to midnight.
  testCutoff(slot) {
    if (this.page !== 'test' || !Number.isInteger(slot) || slot < 0 || slot > 6) return;
    this.cutoff = slot;
    const minutesLeft = 90 - slot * 15;
    let feedback;
    if (minutesLeft > 20) feedback = 'Too early. The night shift needs until 11:40 pm.';
    else if (minutesLeft < 10) feedback = 'Too late. Dispatch needs ten minutes before midnight.';
    if (feedback) this.losses++;
    else this.page = 'floor';
    this.save();
    return feedback;
  }
  setback() {
    if (this.page !== 'mission') return;
    this.losses++;
    this.retries++;
    this.save();
  }
  confirm(count) {
    if (this.day !== 3 || this.page !== 'mission') return;
    const signed = Math.min(12, count);
    if (signed > this.confirmations) {
      this.confirmations = signed;
      this.save();
    }
  }
  resolve(stage, game) {
    if (this.page !== 'mission' || stage.day !== this.day || game.mode !== 'cleared') return;
    const result = reportFor(stage, game);
    if (stage.flight) this.confirm(stage.bank + game.hits);
    if (result.passed) this.complete(result.stat);
    else this.setback();
    return result;
  }
  complete(stat) {
    this.records[this.day] = stat;
    this.checkpoint = this.retries = this.legacy = 0;
    this.coverUsed = false;
    if (this.day >= 4) this.page = 'board';
    else {
      this.day++;
      this.passage = false;
      this.arrival = this.startAt;
      this.page = 'choice';
    }
    this.save();
  }
  get journal() {
    return outcomes.slice(0, this.count).map((line, d) => {
      const r = this.records[d];
      if (r) {
        const time = r.seconds.toFixed(2) + ' s';
        if (d === 0 && r.hits)
          line = 'You checked ' + r.hits + ' of 3 stops. The booking log still read zero.';
        if (d === 1) line = 'You beat Byte to the vault in ' + time + '. ' + line;
        if (d === 3 && r.hits >= 18) line += ' The extra support bought time for the hearing.';
        if (d === 4) line = 'You challenged ' + r.hits + ' lies on the hearing floor.';
        if (d === 5) line = 'You won the appeal race in ' + time + '. ' + line;
      } else if (d === 3) line = 'The full conversation showed who ordered the cutoff.';
      else if (d === 4) line = 'Dispatch counted twelve riders.';
      if (this.contacts & (1 << d)) line += ' ' + visits[d].friend + ' · ' + visits[d].perk + '.';
      return [weekdays[d] || 'Overtime', d === 5 ? 'Appeal' : talks[d].options[this.answers[d]][0], line];
    });
  }
}

export const instructions = {
  dog: 'Jump over Biscuit or slip past him',
  cart: 'Jump the trolley or go around',
  gate: 'Speak up with your evidence',
  rumour: 'Stay still. Let the rumour pass.',
};
export class OfficeRun {
  constructor(week, gentle = false) {
    this.week = week;
    this.gentle = gentle;
    this.events = [];
    this.time = 0;
    this.hits = 0;
    this.target = { x: 0, z: lift, name: 'Demo room' };
    const kinds = ['dog', 'rumour', week.answers[2] === 0 ? 'gate' : null];
    this.blocks = kinds.map((kind, i) => {
      const z = checkpointAt(i) + 6;
      return { kind, z, front: z, x: 0, cleared: i < week.checkpoint - 1, armed: false, phase: 0 };
    });
    this.restore();
  }
  restore() {
    const i = this.week.checkpoint;

    this.p = { x: 0, z: i ? checkpointAt(i - 1) : 0, y: 0, vx: 0, vy: 0, vz: 0 };
    this.started = false;
    this.stop = 0;
    this.recovery = 0;
    if (i)
      Object.assign(this.blocks[i - 1], {
        armed: false,
        front: this.blocks[i - 1].z,
        phase: 0,
        cleared: false,
      });
  }
  get obstacle() {
    const b = this.blocks[this.week.checkpoint - 1];
    return b?.kind && !b.cleared && (b.kind === 'gate' || this.p.z >= b.z - 5.55) ? b : null;
  }
  get action() {
    return this.obstacle?.kind === 'gate' ? 'Speak up' : 'Jump';
  }
  fail(b) {
    const w = this.week;
    if (w.support) {
      const name = w.support;
      this.events.push(['shield', name + ' steps in. “He checked this with me.”']);
      if (name === 'Pip') w.coverUsed = true;
      else w.ariUsed = true;
      w.saves++;
      b.cleared = true;
    } else {
      w.losses++;
      this.hits++;
      this.events.push([
        'caught',
        b.kind === 'rumour'
          ? 'The rumour spread. Stop moving next time.'
          : b.kind === 'dog'
            ? 'Biscuit caught you. Jump as he gets close.'
            : 'Paperwork piled up. One more try.',
      ]);
      this.restore();
      this.recovery = 0.55;
    }
    w.save();
  }
  step(dt, side, forward, action) {
    const w = this.week;
    if (w.page !== 'floor') return;
    const p = this.p;
    if (this.recovery > 0) {
      this.recovery -= dt;
      return;
    }
    if (!this.started && !side && !forward && !action) return;
    this.started = true;
    this.time += dt;
    const ease = 1 - Math.exp(-dt * 16);
    const mag = Math.max(1, Math.hypot(side, forward));
    p.vx += ((side / mag) * 6.8 - p.vx) * ease;
    p.vz += ((forward / mag) * 7.35 - p.vz) * ease;
    this.stop = side || forward || action ? 0 : this.stop + dt;
    const b = this.blocks[w.checkpoint - 1];
    if (action && this.action === 'Speak up') {
      b.cleared = true;
      this.events.push(['reflect', '“We tested it together.” · Miwl']);
    } else if (action && p.y === 0 && this.obstacle?.kind !== 'rumour') {
      p.vy = 8.65;
      this.events.push(['jump']);
    }
    p.y += p.vy * dt;
    p.vy -= 21 * dt;
    if (p.y <= 0) {
      p.y = 0;
      p.vy = 0;
    }
    p.x = Math.max(-4.12, Math.min(4.12, p.x + p.vx * dt));
    p.z = Math.max(
      w.checkpoint ? checkpointAt(w.checkpoint - 1) : 0,
      Math.min(this.target.z, p.z + p.vz * dt),
    );
    const help = this.gentle || this.hits >= 2;
    for (const block of this.blocks) {
      const pace = block.kind === 'dog' ? 2.06 : 1.58;
      block.x = 4.25 * Math.sin(this.time * pace * (help ? 0.65 : 1) + block.z);
    }
    if (b?.kind && !b.cleared) {
      const d = b.z - p.z;
      if (b.kind === 'gate') p.z = Math.min(p.z, b.z - 0.91);
      else if (b.kind === 'rumour') {
        if (!b.armed && d < 5.55) {
          b.armed = true;
          this.events.push(['order']);
        }
        if (b.armed) {
          b.phase += dt;
          b.front = b.z - Math.max(0, b.phase - (help ? 1.35 : 0.77)) * (help ? 3 : 4.8);
          if (b.front - p.z <= 0.42) {
            if (this.stop >= (help ? 0.04 : 0.105) && p.y === 0) {
              b.cleared = true;
              this.events.push(['dodged', 'You let the rumour die out.']);
            } else return this.fail(b);
          }
        }
      } else if (
        Math.abs(d) < 0.77 &&
        Math.abs(b.x - p.x) < (b.kind === 'dog' ? 1.12 : 1.34) &&
        p.y < (help ? 0.54 : 0.92)
      )
        return this.fail(b);
      else if (d < -0.8) b.cleared = true;
    }
    if (w.checkpoint < 3 && p.z >= checkpointAt(w.checkpoint)) {
      w.checkpoint++;
      w.save();
      this.hits = 0;
      this.events.push(['checkpoint']);
    }
    if (Math.abs(p.x) < (help ? 1.67 : 1.18) && lift - p.z < 0.88) {
      w.complete({ seconds: Math.round(this.time * 100) / 100, hits: 0, first: false });
      this.events.push(['clear']);
    }
  }
}
