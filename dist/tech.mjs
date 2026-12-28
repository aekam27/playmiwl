import { CityRoute } from './city-route.mjs';
import { DispatchRace } from './city-race.mjs';
import { petition } from './city-week.mjs';

export const threads = [
  {
    id: 0,
    title: 'The Last Shuttle',
    from: 'Bramble · Operations',
    subject: '“Zero bookings. Give me one reason to keep the midnight shuttle.”',
    route: 'Five days · Racing, Sky Rush & a board vote',
  },
  {
    id: 1,
    title: 'Friday Deploy',
    from: 'Byte · #incident',
    subject: '“Checkout is down. Pip pushed last. I’ve tagged him in the incident.”',
    route: 'On call · Restore checkout & race Byte',
  },
  {
    id: 2,
    title: 'The Stolen Demo',
    from: 'Pip · Direct message',
    subject: '“Six weekends building this and Vesper just deleted our names from the slides.”',
    route: 'Demo day · Catch a bug & fly the build across town',
  },
];
const path = [
  [0, 1, 2],
  [2, 3, 4],
];
const labels = [
  ['The 5:59 alert', 'Stop the outage', 'Beat Byte', 'The postmortem', 'Checkout restored'],
  ['Slide one', 'The double order', 'Ship the fix', 'Showtime', 'Demo complete'],
];
const opening = [
  {
    actor: 'bramble',
    title: 'One minute to the weekend',
    quote: 'One in two payments is failing. Byte says Pip broke checkout. Who’s telling the customer?',
    detail:
      'Pip’s first release just went live. His name is already in the company chat. He messages you privately. “I changed the receipt font.”',
    options: [
      ['Take incident lead', 'Keep names out of it. Pip can help you read the logs.'],
      ['Send the release history', 'Put every change on record. Byte will know what you’re looking for.'],
    ],
  },
  {
    actor: 'vesper',
    title: 'One name on the title slide',
    quote: 'I’ll present. You two can handle the questions in chat.',
    detail:
      'You built the ordering app with Pip. Your demo is in ten minutes. A customer just sent a video of one tap turning into two orders.',
    options: [
      ['Ask for a joint demo', 'Pip joins the call. Vesper gets a head start on his own pitch.'],
      ['Keep the version history', 'Save the authors’ names quietly. Pip thinks you’ve given in.'],
    ],
  },
];
const support = [
  [
    'Nia caught the first failed payment at 5:54. It happened before Pip’s release.',
    'Sam saved a second trace. The switch changed one minute before the spike.',
    'The reviewer who approved the change was Byte.',
  ],
  [
    'Ari saw the duplicate orders after the phone lost its signal.',
    'Jo says to send an order while offline, then tap again before reconnecting.',
    'Kai has the original contributor list.',
  ],
];
// Derive this hint from the persisted queue so a reload restores the same test.
const orderHints = [
  '',
  'Offline. Place the order, then retry while it’s pending.',
  'No response. What does a worried customer do next?',
  'Two requests queued. Reconnect to see what happens.',
  'Two orders went through. Which fix prevents a duplicate after a retry?',
];
const hallway = [
  [
    [
      'The last person to ship owns the outage. We agree, right?',
      'Ask when errors began',
      'Ask for the raw log',
    ],
    [
      'The backup is about to rotate. Do you really need that old trace?',
      'Reserve the bike',
      'Ask for a faster route',
    ],
    [
      'Leave me out of your report. We both know what happens to troublemakers.',
      'Keep a local copy',
      'Send a copy to Pip',
    ],
  ],
  [
    ['Vesper already sent the deck. Are you going to make a scene?', 'Save the draft', 'Call the QA team'],
    ['Do you need all those tests? Just put the phone on Wi-Fi.', 'Ask for a relay', 'Get the roof map'],
    [
      'The directors have a minute. They won’t have time for both of you.',
      'Invite Pip anyway',
      'Bring the change log',
    ],
  ],
];
const chatter = [
  [
    ['They named Pip before checking a single log.', 'Miwl’s still here. His dinner’s getting cold.'],
    ['Byte cropped the first alert out of the screenshot.', 'Miwl asked for the whole timeline.'],
    ['Miwl got checkout working again.', 'Now Byte wants the incident log.'],
    ['They’re writing up the outage.', 'Think they’ll apologise to Pip?'],
  ],
  [
    ['Vesper put himself on the title slide.', 'Miwl and Pip built the whole thing.'],
    ['One customer got charged twice.', 'Miwl’s testing the app with the signal off.'],
    ['The demo room still has the old build.', 'Miwl’s flying the fix to the rooftop relays.'],
    ['They’re about to go live.', 'Will Pip get to show his own work?'],
  ],
];
const endings = [
  [
    [
      'A correction in public',
      'Byte edits the original post. “I was wrong about Pip.” The team adds a rollback check and hands Miwl the evening off.',
    ],
    [
      'The missing minute',
      'The timeline clears Pip. The customer gets an explanation, but the correction lands after the whole office has gone home.',
    ],
    [
      'Green on the dashboard',
      'Checkout is back. Byte leaves his accusation pinned. Pip quietly asks for a transfer off the on-call team.',
    ],
  ],
  [
    [
      'Two names on the screen',
      'Pip runs the demo. One order appears, the customer applauds and both authors get the credit. Vesper has to introduce them.',
    ],
    [
      'A paper trail',
      'Vesper starts without you. The saved build history forces a correction in the minutes. Pip asks to present together next time.',
    ],
    [
      'A perfect demo for Vesper',
      'The fix works. Vesper takes the applause and sends you a calendar invite to fix the next bug on Saturday.',
    ],
  ],
];
const valid = (x, max) => (Number.isInteger(x) && x >= 0 && x <= max ? x : 0);
const either = (x) => (x === 0 || x === 1 ? x : null);

export class TechStory extends CityRoute {
  constructor(city, towers, id, data = {}) {
    super();
    this.city = city;
    this.towers = towers;
    this.id = id;
    this.title = threads[id].title;
    this.demo = id === 2;
    this.track = path[id - 1];
    this.airGoal = 6;
    this.load(data ?? {});
  }
  load(data) {
    this.phase = valid(data.phase, 4);
    this.first = either(data.first);
    if (this.phase > 0 && this.first === null) this.phase = 0;
    this.ending = valid(data.ending, 2);
    this.played = valid(data.played, 7);
    this.mistakes = valid(data.mistakes, 99);
    this.network = valid(data.network, 4);
    this.clue = valid(data.clue, 7);
    this.hall = Array.from({ length: 3 }, (_, i) => either(data.hall?.[i]));
    this.sent = valid(data.sent, this.airGoal);
    if (this.demo && this.phase === 2 && this.sent === this.airGoal) this.phase = 3;
    this.retry = this.phase === 2 && data.retry === true;
    this.losses = valid(data.losses, 999);
    this.feedback = '';
    this.guiding = this.waitForGas = false;
    this.race = null;
    this.updateStage();
    if (
      this.id === this.city.activeStory &&
      this.start &&
      data.race &&
      typeof data.race === 'object' &&
      !this.city.job &&
      this.city.ride === this.vehicle
    ) {
      this.race = new DispatchRace(this.stage, this.start, this.finish, data.race);
      this.race.place(this.city);
    }
  }
  snapshot() {
    const { phase, first, ending, played, mistakes, network, clue, hall, sent, retry, losses } = this;
    return {
      phase,
      first,
      ending,
      played,
      mistakes,
      network,
      clue,
      hall,
      sent,
      retry,
      losses,
      race: this.race?.snapshot(),
    };
  }
  get chapter() {
    return this.phase === 0 ? 0 : this.phase <= 2 ? 1 : 2;
  }
  get at() {
    return (this.demo ? 10 : 7) + this.chapter;
  }
  get done() {
    return this.phase === 4;
  }
  get site() {
    return this.towers[this.track[this.chapter]];
  }
  get finish() {
    return this.towers[this.track[2]];
  }
  get headline() {
    return this.done ? this.outcome[0] : labels[this.id - 1][this.phase];
  }
  get outcome() {
    return endings[this.id - 1][this.ending];
  }
  get week() {
    return {
      name: this.demo ? 'Demo day' : 'On call',
      day: this.site.id,
      page: this.done ? 'won' : this.phase === 2 ? 'mission' : this.phase === 1 ? 'lab' : 'choice',
      helped: !!(this.clue & (1 << this.chapter)),
      confirmations: this.sent,
      ally: this.first === 0,
      timestamp: this.first === 1,
      persistent: !!this.city.storage,
      answers: [],
      losses: this.losses + this.mistakes,
      assists: this.city.people.friend ? 1 : 0,
    };
  }
  get hallOffer() {
    const [line, ...replies] = hallway[this.id - 1][this.chapter];
    const responses =
      this.chapter === 1
        ? this.demo
          ? ['A rooftop operator relays one packet for you.', 'Your receiver reaches a wider area.']
          : ['The bike is ready early.', 'The crew saves an extra burst of turbo.']
        : this.chapter === 0
          ? [support[this.id - 1][0], support[this.id - 1][1]]
          : ['You saved a copy for the meeting.', 'Pip has a copy of the evidence.'];
    return { line, replies, responses };
  }
  get gossip() {
    if (this.done) return [this.outcome[0] + '.', this.outcome[1].split('. ')[0] + '.'];
    return chatter[this.id - 1][this.phase];
  }
  get assisted() {
    return this.city.people.meetings[this.demo ? 11 : 8]?.[0] != null;
  }
  get leaked() {
    return this.city.people.meetings[this.demo ? 11 : 8]?.[1] != null;
  }
  get evidence() {
    const witness =
      this.city.people.alliances.advocate || this.city.people.meetings[this.demo ? 10 : 7]?.[0] != null;
    const rumour =
      this.city.people.alliances.opponent || this.city.people.meetings[this.demo ? 10 : 7]?.[1] != null;
    const contested =
      this.city.people.alliances.active?.oppose.length && !this.city.people.alliances.active.defend.length;
    return !!(
      this.city.plots?.signed(this.at)?.exposed ||
      (witness && !contested) ||
      this.hall[2] != null ||
      this.clue & 4 ||
      (!rumour && (this.first === 1 || this.mistakes === 0))
    );
  }
  get talk() {
    if (this.phase === 0) {
      const intro = opening[this.id - 1],
        show = this.city.desk?.show;
      if (!show?.prepared) return intro;
      if (this.demo)
        return {
          ...intro,
          title: show.defended ? 'Your name is back. What about Pip?' : 'One name on the title slide',
          quote: show.defended
            ? 'Fine, Miwl. Surely Pip can just watch from chat?'
            : 'Thanks for rehearsing my demo. I’ll take it from here.',
          detail: 'Your chart shows two orders from one customer. You and Pip have ten minutes to fix it.',
        };
      return {
        ...intro,
        quote:
          (show.defended ? 'Miwl’s' : 'Vesper’s') +
          ' chart puts the first failure three minutes before Pip shipped. Who’s telling the customer?',
        detail: 'Pip messages you privately. “I changed the receipt font.”',
      };
    }
    if (this.phase === 1)
      return {
        actor: this.demo ? 'pip' : 'byte',
        title: this.demo ? 'Can you make it fail?' : 'What broke checkout?',
        quote: this.demo
          ? this.first === 0
            ? 'I’m on the call. Try it with a bad connection.'
            : 'You kept the first draft? I thought you’d given up on us.'
          : 'Just roll back Pip’s release and send the all-clear.',
        detail: this.demo
          ? 'Reproduce two orders from one customer, then fix the retry.'
          : 'Check when the failures started. Pick one change to undo.',
        options: [],
      };
    if (this.phase === 2) return null;
    if (this.done)
      return {
        actor: this.ending === 2 ? (this.demo ? 'vesper' : 'byte') : 'pip',
        title: this.outcome[0],
        quote:
          this.ending === 2
            ? 'Good work, Miwl. Same time next weekend?'
            : this.demo
              ? 'They finally know who built it.'
              : 'I can turn my phone off now. Thank you.',
        detail: this.outcome[1],
        options: [],
      };
    const evidence = this.evidence;
    return this.demo
      ? {
          actor: 'bramble',
          title: 'You’re sharing your screen',
          quote: 'Vesper says he built this himself. Anything to add?',
          detail:
            (this.first === 1
              ? 'The original slides are still in your history. '
              : 'Pip is waiting on the call. ') +
            (evidence
              ? 'You can prove who fixed the double order.'
              : 'Nobody has backed your account yet. Look for Kai or save the draft in the hallway.'),
          options: [
            ['Bring Pip on stage', 'Show the failed retry and credit both authors.'],
            ['Hand the demo to Vesper', 'Save the launch. Let him tell the story.'],
          ],
        }
      : {
          actor: 'vesper',
          title: 'The incident report',
          quote: '“Human error by a junior engineer.” Sign here and go home.',
          detail:
            'Checkout is healthy. ' +
            (evidence
              ? 'You have a witness or a clean timeline. The retry switch was live before Pip shipped.'
              : 'The original post is still circulating. Ari or a hallway copy could back you up.'),
          options: [
            ['Publish the timeline', 'Show the first failed payment and clear Pip’s name.'],
            ['Sign and log off', 'Leave Byte’s version in the report.'],
          ],
        };
  }
  get dialogue() {
    const r = this.city.office;
    return r?.seated && !r.sideOffer && !this.city.job && r.site === this.site && (!this.done || r.celebrate)
      ? this.talk
      : null;
  }
  get destination() {
    if (this.done) return null;
    if (this.race) return this.finish;
    return this.start ?? this.nextRing ?? this.site;
  }
  get nextRing() {
    return this.stage?.flight ? petition[this.sent] : null;
  }
  get rings() {
    return this.stage?.flight ? petition.slice(this.sent, this.airGoal) : [];
  }
  get ringBonus() {
    return (
      this.city.people.alliances.weight(11) * 0.45 +
      (this.hall[1] === 1 ? 1.15 : 0) -
      (this.leaked ? 0.65 : 0)
    );
  }
  get fuelBonus() {
    return (this.assisted ? 1 : 0) + (this.hall[1] === 1 ? 1.1 : 0);
  }
  updateStage() {
    this.stage =
      this.phase !== 2
        ? null
        : this.demo
          ? { flight: true, goal: 'Relay the corrected build', name: 'Ship the fix' }
          : {
              day: 1,
              vehicle: 'bike',
              rival: 'Byte',
              goal: 'Beat Byte to the incident log',
              name: 'Backup race',
              headStart: (this.hall[1] === 0 ? 130 : 0) + (this.first === 0 ? 68 : 0),
              pace:
                0.97 -
                this.city.people.alliances.weight(8) * 0.022 +
                (this.leaked ? 0.055 : 0) +
                (this.mistakes ? 0.018 : 0) -
                Math.min(3, this.losses) * 0.075,
            };
  }
  refresh() {
    this.updateStage();
    const m = this.city;
    for (const r of m.rooms) {
      const idx = this.track.indexOf(r.site.id);
      r.speaker = r.site === this.site ? (this.talk?.actor ?? null) : null;
      r.briefing =
        idx < 0
          ? undefined
          : this.demo
            ? [
                this.title,
                ['Demo rehearsal', 'Offline test', 'Live demo'][idx],
                this.phase < 2 ? '2×' : '1×',
                'Order count',
              ]
            : [
                this.title,
                ['Incident room', 'Checkout logs', 'Postmortem'][idx],
                this.phase < 2 ? '51%' : '0.2%',
                'Payments failed',
              ];
    }
    if (this.phase === 2) m.rooms[this.site.id].cleared = true;
    m.dirty = true;
  }
  enter(r) {
    r.sideOffer = false;
    r.celebrate = this.done && r.seated;
    if (!this.city.job && r.site === this.site) r.returning = this.phase === 2;
  }
  get coworkerHint() {
    return support[this.id - 1][this.chapter];
  }
  coworker(r) {
    if (r.site !== this.site || this.city.job || this.done) return r.site.tip;
    this.clue |= 1 << this.chapter;
    this.city.dirty = true;
    return this.coworkerHint;
  }
  get hint() {
    if (this.done) return this.outcome[1];
    if (this.phase === 2)
      return this.demo
        ? 'Fly through six gold relays to send the build to The Exchange.'
        : 'Find the teal bike at Night Depot and beat Byte to Backup Vault.';
    const name = this.talk.actor;
    return (
      'Meet ' +
      name[0].toUpperCase() +
      name.slice(1) +
      ' at ' +
      this.site.building +
      ' · L' +
      this.site.floor +
      '.'
    );
  }
  get labHint() {
    if (this.feedback) return this.feedback;
    if (this.demo && this.network) return orderHints[this.network];
    if (this.week.helped || this.hall[0] != null || this.city.people.friend) return support[this.id - 1][1];
    return this.demo
      ? 'One customer. Two taps. The phone has a patchy signal.'
      : 'Find the change just before the spike.';
  }
  // The checkout exercise runs entirely inside the fictional meeting.
  // Two different taps are queued while offline. Reconnecting reproduces
  // the bug, then the player picks how to handle a repeated order.
  test(i) {
    if (!this.dialogue || this.phase !== 1 || !Number.isInteger(i) || i < 0 || i > 2) return;
    const m = this.city;
    this.feedback = '';
    let solved = false,
      error = false;
    if (!this.demo) {
      solved = i === 1;
      if (!solved) {
        error = true;
        this.feedback =
          i === 0
            ? 'The payment graph stayed flat for nine minutes after that change.'
            : 'Pip shipped after the first failure. Check the minute before the spike.';
      }
    } else if (this.network === 4) {
      if (i === 0) solved = true;
      else {
        error = true;
        this.feedback = 'A retry can arrive after the button unlocks. Track the order itself.';
      }
    } else if (i === 0) {
      if (this.network === 0) {
        this.network = 1;
      } else if (this.network === 3) {
        this.network = 4;
      } else {
        this.feedback = 'No duplicate. Try sending twice while offline.';
        this.network = 0;
      }
    } else if (i === 1) {
      if (this.network === 0)
        this.feedback = 'One order went through normally. Try switching the signal off.';
      else this.network = Math.min(this.network + 1, 3);
    } else return;
    if (solved) {
      m.people.commit(this.at, 0);
      this.phase = 2;
      this.sent = this.demo ? Number(this.hall[1] === 0) + Number(this.assisted) : 0;
      this.refresh();
      m.leaveSeat(false);
      if (this.start) this.valet();
      m.message(
        this.demo
          ? 'One order, even on retry. Fly the build to the gold relays.'
          : 'Errors fell to 0.2%. Get the bike and save the incident log.',
        'win',
      );
    } else {
      if (error) this.mistakes = Math.min(99, this.mistakes + 1);
      m.events.push([error ? 'hit' : 'click']);
    }
    m.dirty = true;
  }
  respond(i) {
    if (!this.dialogue?.options[i] || !Number.isInteger(i)) return;
    const m = this.city;
    const verdict = this.evidence;
    m.people.commit(this.at, i);
    m.pin = null;
    if (this.phase === 0) {
      this.first = i;
      this.phase = 1;
      m.leaveSeat(false);
      this.refresh();
      m.message(this.hint, 'start');
    } else if (this.phase === 3) {
      this.ending = i === 1 ? 2 : verdict ? 0 : 1;
      this.played |= 1 << this.ending;
      this.phase = 4;
      m.office.celebrate = true;
      this.refresh();
      m.events.push(['win']);
    }
  }
  resolveRace(a) {
    if (!a.first) {
      this.losses = Math.min(999, this.losses + 1);
      return { passed: false, title: 'Byte reached the archive first' };
    }
    this.phase = 3;
    return { passed: true, detail: 'Incident log secured. Take it to the review upstairs.' };
  }
  indoor() {
    return false;
  }
  tick() {
    const m = this.city,
      q = this.nextRing;
    if (!q || m.job || m.office || m.mode !== 'air') return;
    if (
      Math.hypot(m.p.x - q.x, m.p.z - q.z) >= 4.1 + this.ringBonus ||
      Math.abs(m.p.y + 1 - q.y) >= 3.7 + this.ringBonus
    )
      return;
    m.dirty = true;
    if (++this.sent === this.airGoal) {
      this.phase = 3;
      this.guiding = false;
      this.refresh();
      m.message('Build delivered. Land at The Exchange and take the lift.', 'win');
    } else m.message('Build relay ' + this.sent + ' / ' + this.airGoal, 'ding');
  }
  restart() {
    const at = this.demo ? 10 : 7;
    this.city.review.reset();
    this.city.people.meetings.fill(null, at, at + 3);
    this.city.people.alliances.minutes.fill(null, at, at + 3);
    this.city.plots.clear(at, at + 3);
    this.load({ played: this.played });
    this.refresh();
    this.city.pin = null;
    if (this.city.office) this.city.office.returning = this.city.office.site !== this.site;
    this.city.life.resetEncounter();
    this.city.save();
  }
}
