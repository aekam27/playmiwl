import { OfficeRoutine } from './office-routine.mjs';
import { Lunch } from './lunch.mjs';

// One running joke per workday. Setup, prop, gossip and payoff use the
// same pick. Returning to a save never rerolls it or changes a vote.
const material = [
  {
    prop: 'calendar',
    breakfast: 'An invite just landed in my toast.',
    road: 'A quick sync. With 46 people.',
    lift: 'This could’ve been a staircase.',
    chat: ['Miwl declined the pre-sync.', 'He’s in a meeting to explain why.'],
    meeting: [
      'We need a smaller group. All 46 of us agree.',
      'We cut the meeting in half. Both halves are tomorrow.',
    ],
  },
  {
    prop: 'snack',
    breakfast: 'Free breakfast at work. Mum packed backup.',
    road: 'Is that the last samosa?',
    lift: 'Somebody pressed every floor. I smell chutney.',
    chat: ['Miwl got there before the samosas.', 'So did the entire finance team.'],
    meeting: ['We split one samosa eight ways.', 'Finance wants the other half of the chutney back.'],
  },
  {
    prop: 'mail',
    breakfast: 'Someone replied all to a fire drill.',
    road: '“Please remove me” just hit 200 replies.',
    lift: 'No signal. Best floor so far.',
    chat: ['Miwl just muted the fire drill thread.', 'He’s the only one who got out.'],
    meeting: ['IT has asked everyone to stop replying all.', 'Six hundred people replied “OK”.'],
  },
  {
    prop: 'badge',
    breakfast: 'New seating plan. I share a desk with a fern.',
    road: 'My desk needs a reservation now.',
    lift: 'The fern got a window seat.',
    chat: ['Miwl booked desk 4B.', 'That’s the printer. It’s on leave.'],
    meeting: [
      'Facilities found me a chair. The desk is in another tower.',
      'The fern got permanent seating.',
    ],
  },
  {
    prop: 'calendar',
    breakfast: 'My leave request has a meeting invite.',
    road: 'Three approvals for one Friday.',
    lift: 'Even the buttons say “pending”.',
    chat: ['Miwl asked for Friday off.', 'They want him on a call to hand over Thursday.'],
    meeting: [
      'My leave got approved. I’m covering for myself.',
      'They sent the handover invite to my out-of-office.',
    ],
  },
  {
    prop: 'mail',
    breakfast: 'Everyone wants the final version.',
    road: 'FINAL_v8 is gaining on me.',
    lift: 'Floor 3. Final. Final. Use this one.',
    chat: ['Miwl found the final deck.', 'Which one? There’s a whole family.'],
    meeting: [
      'Vesper presented the attachment marked DO NOT USE.',
      'The final deck is now called “Please open this one”.',
    ],
  },
  {
    prop: 'badge',
    breakfast: 'IT says my face has expired.',
    road: 'Prove I’m not a robot? I’m an owl.',
    lift: 'Face ID recognised my glasses.',
    chat: ['Miwl needs a password reset.', 'They emailed the link to his locked account.'],
    meeting: ['IT sent a code to my old phone.', 'The old phone got promoted to security lead.'],
  },
  {
    prop: 'snack',
    breakfast: 'Team lunch. I’m carrying an emergency spoon.',
    road: 'We’ve voted on lunch three times.',
    lift: 'HR called the lift a food delivery platform.',
    chat: ['Miwl voted for biryani.', 'HR has added a fourth option. A walk.'],
    meeting: [
      'The lunch poll ended in a tie. We ate the biscuits.',
      'The biscuits are coming out of the team budget.',
    ],
  },
  {
    prop: 'calendar',
    breakfast: 'Focus day. All meetings cancelled.',
    road: 'That’s my third focus-day invite.',
    lift: 'Practising my “you’re on mute” face.',
    chat: ['Miwl blocked out two quiet hours.', 'The rest of us got invited to watch.'],
    meeting: [
      'Everyone took a minute of silence for focus day.',
      'We used the quiet hour to plan the next one.',
    ],
  },
  {
    prop: 'badge',
    breakfast: 'The office dress code says “be yourself”.',
    road: 'Why is everyone wearing navy?',
    lift: 'Just tucked in my feathers.',
    chat: ['Miwl wore his red scarf for the team photo.', 'Great. We can find him in the org chart.'],
    meeting: [
      'Team photo done. Someone blinked. Both times it was me.',
      'They used my badge photo. I was three haircuts younger.',
    ],
  },
];

// Each run uses every setup once and alternates props, even across
// workweeks. Always follow the first morning's envelopes with a new prop.
const runs = [
  [0, 3, 7, 2, 9, 1, 4, 6, 8, 5],
  [7, 6, 4, 1, 5, 8, 3, 0, 9, 2],
  [3, 8, 6, 2, 0, 1, 4, 9, 7, 5],
  [4, 7, 9, 0, 6, 5, 8, 1, 3, 2],
  [1, 4, 3, 7, 2, 6, 0, 9, 8, 5],
  [9, 5, 8, 1, 6, 4, 7, 3, 0, 2],
];

const fallout = {
  caught: {
    chat: ['Miwl tried to outrun the police.', 'He finally got that one-on-one with a senior officer.'],
    lift: 'Good. No flashing lights in here.',
    meeting: ['“What’s blocking you?” A patrol car.', 'Vesper wants a timeline. The dashcam has one.'],
    report: 'I ran from the police. HR still marked it as a career break.',
  },
  stop: {
    chat: ['Miwl got a traffic ticket.', 'Finance says it’s his first deliverable with a deadline.'],
    lift: 'The lift has no speed limit. I checked.',
    meeting: [
      'Finance rejected my travel expense in record time.',
      'Apparently “urgent” doesn’t go on the claim form.',
    ],
    report: 'Got a traffic ticket. Fastest feedback I’ve had all year.',
  },
  escape: {
    chat: ['Miwl lost a police cruiser.', 'How come the calendar invite still caught him?'],
    lift: 'Doors closing. Finally.',
    meeting: ['I lost the patrol. The stand-up found me.', 'Vesper would like to know my shortcut.'],
    report: 'Outran a police car. Still couldn’t escape a quick sync.',
  },
  custody: {
    chat: ['Miwl was at East Precinct.', 'At least someone got his full statement.'],
    lift: 'I’ve had enough small rooms for today.',
    meeting: [
      'I said I was held up. HR asked for the case number.',
      'The precinct sent better minutes than we did.',
    ],
    report: 'Spent time in custody. They let me finish a sentence.',
  },
  party: {
    chat: ['Did you see Miwl on the dance floor?', 'I did. He’s still doing it at the copier.'],
    lift: 'My knees just remembered last night.',
    meeting: [
      'I said “next slide” and did the move from last night.',
      'Someone made my dance the new loading icon.',
    ],
    report: 'Last night I cleared the dance floor. Today I cleared my calendar.',
  },
  dinner: {
    chat: ['Miwl went out for a fancy dinner.', 'The bill came with a payment plan.'],
    lift: 'I’m still full. Mostly of regret.',
    meeting: [
      'The dinner receipt has its own appendix.',
      'Finance asked who ordered the decorative parsley.',
    ],
    report: 'Dinner was five courses. The expense claim is six.',
  },
  tired: {
    chat: ['Miwl made it in after last night?', 'Physically, yes.'],
    lift: 'Could we do one floor at a time?',
    meeting: ['I tried to unmute my coffee.', 'I’ve switched to water. My laptop has too.'],
    report: 'I set six alarms. My manager made it seven.',
  },
};
const commute = {
  bike: ['Miwl’s helmet is still on.', 'He’s seen the meeting agenda.'],
  air: ['Miwl flew to work.', 'Facilities wants a parking permit for the roof.'],
  pool: ['Miwl brought half the meeting in his car.', 'The other half joined from the car park.'],
  car: ['Miwl found a parking spot.', 'Quick, get it in writing.'],
  shuttle: ['Miwl took the shuttle.', 'He’s doing user research.'],
};
const arrivals = {
  stop: '“Finance saw your ticket. Nice try.”',
  escape: '“Someone here outran a police car?”',
  custody: '“You gave the police a status update first?”',
  caught: '“No sirens in the meeting, please.”',
  party: '“The dance floor legend is here.”',
  dinner: '“Did you bring those leftovers?”',
  tired: '“Coffee’s on your desk. Both of them.”',
  car: '“You found parking? Teach us.”',
  bike: '“Nice bike. Is the helmet for the meeting?”',
  pool: '“Good. The car park delegation is here.”',
  air: '“Next time, use the roof entrance.”',
  shuttle: '“Our shuttle runs? Quick, tell Bramble.”',
};
const pick = (value, options) => (typeof value === 'string' && Object.hasOwn(options, value) ? value : null);
const night = ['dance', 'party', 'dinner'];

export class OfficeDay {
  constructor(c, data) {
    this.clock = c;
    this.prep = new OfficeRoutine(c, data?.prep);
    this.lunch = new Lunch(c, data?.lunch);
    this.route = pick(data?.route, commute);
    this.incident = pick(data?.incident, fallout);
    this.night = night.includes(data?.night) ? data.night : null;
    this.previous = night.includes(data?.previous) ? data.previous : null;
    this.held = Number.isInteger(data?.held) ? data.held & c.missed : 0;
    this.recaps = [0, 1].map((i) => pick(data?.recaps?.[i], fallout));
  }
  snapshot() {
    const { route, incident, night, previous, held, recaps } = this;
    return {
      route,
      incident,
      night,
      previous,
      held,
      recaps: recaps.slice(),
      prep: this.prep.snapshot(),
      lunch: this.lunch.snapshot(),
    };
  }
  get theme() {
    const { city, day } = this.clock;
    // Each ten-day block visits every setup once. Change order between
    // blocks and careers, without needing a random generator in the view.
    const n = Math.max(0, day - 2),
      block = Math.floor(n / material.length);
    const seed = city.firstShift?.state?.seed ?? 0;
    const run = runs[(seed + block) % runs.length];
    return material[run[n % material.length]];
  }
  get context() {
    return (
      this.incident ??
      (this.clock.lastDrinks >= 2
        ? 'tired'
        : this.previous === 'dinner'
          ? 'dinner'
          : this.previous
            ? 'party'
            : null)
    );
  }
  get running() {
    return !this.clock.off && this.clock.day > 1;
  }
  get breakfast() {
    if (this.context === 'tired') return 'The kettle is shouting.';
    if (this.context === 'party') return 'Why is there glitter in my chai?';
    if (this.context === 'dinner') return 'Lunch is last night’s leftovers.';
    return this.theme.breakfast;
  }
  get report() {
    return fallout[this.context]?.report;
  }
  get greeting() {
    const c = this.clock;
    if (c.off) return null;
    if (c.makeup) {
      const i = c.makeup & 1 ? 0 : 1;
      const line =
        this.held & (1 << i) ? '“I covered. The precinct called.”' : '“Can you send me those notes?”';
      return c.host(i).first + ' · ' + line + ' Tap the clock to catch up.';
    }
    if (!c.pending) return null;
    const line = arrivals[this.context ?? (this.running ? this.route : null)];
    return line
      ? line + ' Tap the clock for ' + c.next.title + '.'
      : 'Morning meetings · Tap the clock to join early or take the lift to your assignment.';
  }
  get lift() {
    if (this.held & this.clock.makeup) return 'If anyone asks, I was in a very long queue.';
    if (this.held & this.clock.repaired) return 'Caught up. This time it was my idea.';
    return fallout[this.context]?.lift ?? (this.running ? this.theme.lift : null);
  }
  rumour(area, turn) {
    const { clock: c } = this;
    if (c.off || turn !== Number(area === 'desk')) return;
    if (this.held && area !== 'street') {
      const i = (this.held & c.makeup || this.held) & 1 ? 0 : 1,
        host = c.host(i).first;
      if (this.held & c.makeup)
        return [host + ' had to cover for Miwl.', 'He was giving a statement. At East Precinct.'];
      return ['Miwl got the notes back to ' + host + '.', 'HR can stop refreshing the police file.'];
    }
    if (this.context) return fallout[this.context].chat;
    if (area === 'street' && this.route && this.running) return commute[this.route];
    if (this.running) return this.theme.chat;
  }
  line(i) {
    const c = this.clock;
    if (this.held & (1 << i))
      return c.repaired & (1 << i) ? 'Notes delivered after custody.' : 'East Precinct had me double-booked.';
    if (!(c.attended & (1 << i))) return '';
    return fallout[this.recaps[i]]?.meeting[i] ?? (this.running ? this.theme.meeting[i] : '');
  }
}
