import { payroll } from './plots.mjs';
import { signedGroups, influence } from './alliances.mjs';
import { money, signingBonus } from './wallet.mjs';
import { CityRoute } from './city-route.mjs';

export const CAREER = 4;
export const crew = ['Bea', 'Pip', 'Dev'];
export const jobs = ['Check hours', 'Test payroll', 'Call riders'];
const routes = [
  [5, 8, 7],
  [6, 2, 9],
];
const titles = [
  ['Assign the shifts', 'A night off', 'Sign the pay run'],
  ['The weekend order', 'Find the originals', 'The grievance'],
];
const choices = [
  ['Take the late shift', 'Keep everyone late'],
  ['Get written approval', 'Save the draft quietly'],
];
const closings = [
  ['Credit the team', 'Sign for all twelve'],
  ['Challenge Vesper', 'Take the private deal'],
];
const desk = [
  [
    'I reconciled another timesheet. You can put my initials on it.',
    'I arranged a relief shift. Nobody has to do this alone.',
    'I filed the signed register. Byte can’t bury your checks.',
  ],
  [
    'I saw Vesper approve the hold. I’ll confirm it to Legal.',
    'I kept the original batch receipt. Check the time and the signer.',
    'I sealed the evidence. Nobody can edit it now.',
  ],
];
const hall = [
  [
    [
      'A lead who asks for help on day one? What will the directors think?',
      'Ask for a payroll check',
      'Book a relief shift',
    ],
    [
      'I promised Finance the numbers by six. What do you need?',
      'Give us a second reviewer',
      'Let them go home early',
    ],
    [
      'Let me send the board your numbers. You can stay off the email.',
      'Copy in the full team',
      'Ask for a last check',
    ],
  ],
  [
    [
      'Vesper keeps saying you volunteered for this. Anything I should know?',
      'Ask for a witness',
      'Request a sealed record',
    ],
    [
      'Byte offered to tidy up the logs before Legal sees them.',
      'Keep the originals',
      'Ask who saw the order',
    ],
    ['Give me the file, Miwl. No need to involve Legal.', 'Register it with Legal', 'Call a witness'],
  ],
];
const news = [
  [
    ['Miwl has a team now.', 'Twelve missing overtime payments on his first day.'],
    ['Pip worked through dinner again.', 'Let’s see if Miwl sends them home.'],
    ['Finance wants a name on the release.', 'I hope he remembers who checked the hours.'],
  ],
  [
    ['Vesper got the job and Miwl got the weekend.', 'Guess whose name is on the hold.'],
    ['Byte posted a screenshot of Miwl’s login.', 'He cut off the part with the approval.'],
    ['Vesper booked a closed meeting with Legal.', 'What did Miwl put in that file?'],
  ],
];
const answers = [
  ['The team catches the shuttle', 'One more pay run', 'An empty desk'],
  ['The order goes on record', 'The quiet deal', 'A warning on file'],
];
const index = (n, max) => (Number.isInteger(n) && n >= 0 && n < max ? n : null);
const reply = (n) => index(n, 2);
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

// Both branches are tied to the signed decision. Only the current assignment
// and its choices are saved. The player cannot select the other reporting line.
export class Career extends CityRoute {
  constructor(city, towers, data) {
    super();
    this.city = city;
    this.towers = towers;
    this.id = CAREER;
    this.reset();
    if (!city.review.done || !data || data.lead !== this.lead) return;
    this.decision = reply(data.decision);
    if (this.lead) {
      this.plan = this.plan.map((_, i) => index(data.plan?.[i], 3));
    } else if (this.decision !== null && Array.isArray(data.pins)) {
      this.pins = [...new Set(data.pins.filter((n) => index(n, 4) !== null))].slice(0, 2);
    }
    this.filed = data.filed === true && this.completeBoard;
    if (this.lead && !this.filed) this.decision = null;
    this.hall = this.hall.map((_, i) => (i <= this.chapter ? reply(data.hall?.[i]) : null));
    this.help = index(data.help, 8) & ((1 << (this.chapter + 1)) - 1);
    if (this.chapter === 2 && reply(data.final?.answer) !== null) {
      const who = (id) => (city.people.roster.has(id) ? id : null);
      const ally = who(data.final.ally),
        critic = who(data.final.critic);
      this.final = {
        answer: data.final.answer,
        ally,
        critic: critic === ally ? null : critic,
        groups: signedGroups(city.people.roster, data.final.groups),
      };
    }
  }
  reset() {
    this.city.plots?.clear(payroll);
    this.city.tenure?.reset();
    this.decision = null;
    this.filed = false;
    this.plan = [null, null, null];
    this.pins = [];
    this.final = null;
    this.hall = [null, null, null];
    this.help = 0;
  }
  snapshot() {
    if (!this.city.review.done) return;
    const { lead, decision, filed, plan, pins, final, hall, help } = this;
    return { lead, decision, filed, plan, pins, final, hall, help };
  }
  get lead() {
    return !!this.city.review.result?.promoted;
  }
  get branch() {
    return this.lead ? 0 : 1;
  }
  get title() {
    return this.lead ? 'Your first team' : 'Under Vesper';
  }
  get role() {
    return this.lead ? 'Head of Delivery' : 'Reporting to Vesper';
  }
  get message() {
    return this.lead
      ? 'Pip · “You’re my boss now. Can I tell you what’s really happening on the night shift?”'
      : 'Vesper · “First job for you this weekend. Come alone. Leave your laptop.”';
  }
  get chapter() {
    // The two milestones happen in opposite order for the two jobs.
    return Number(this.filed) + Number(this.decision !== null);
  }
  get done() {
    return !!this.final;
  }
  get board() {
    return !this.done && this.chapter === (this.lead ? 0 : 1);
  }
  get site() {
    return this.towers[routes[this.branch][this.chapter]];
  }
  get destination() {
    return this.done ? null : this.site;
  }
  get headline() {
    return this.done ? this.ending.title : titles[this.branch][this.chapter];
  }
  get week() {
    return {
      day: this.site.id,
      name: this.done ? 'After hours' : 'Day ' + (this.chapter + 1) + ' / 3',
      page: this.done ? 'won' : 'choice',
      helped: !!(this.help & (1 << this.chapter)),
      persistent: !!this.city.storage,
      answers: [],
    };
  }
  get hint() {
    if (this.done) return this.ending.line;
    return (
      this.headline +
      ' · ' +
      this.site.building +
      ' · L' +
      this.site.floor +
      '. Ask ' +
      this.site.friend +
      ' at the ' +
      (this.site.side < 0 ? 'left' : 'right') +
      ' desk for help before sitting down.'
    );
  }
  get hostName() {
    return (this.lead ? ['Pip', 'Pip', 'Bramble'] : ['Vesper', 'Byte', 'Bramble'])[this.chapter];
  }
  get contacts() {
    return routes[this.branch].map((i) => this.towers[i].friend);
  }
  hallSummary(i) {
    return hall[this.branch][i][1 + this.hall[i]];
  }
  get hallOffer() {
    const [line, ...replies] = hall[this.branch][this.chapter];
    const bonus = this.lead ? 'One more payslip checked.' : 'A second witness will back your account.';
    const shield = this.lead
      ? 'The team gets a breather. Morale +1.'
      : 'The original is protected against leaks.';
    const other = this.lead ? 'The signed copy stops a leak.' : bonus;
    return {
      line,
      replies,
      responses: this.lead
        ? this.chapter === 2
          ? [other, bonus]
          : [bonus, shield]
        : this.chapter === 0
          ? [bonus, shield]
          : [shield, bonus],
    };
  }
  get gossip() {
    return this.done ? [this.ending.title + '.', this.ending.news] : news[this.branch][this.chapter];
  }
  get coworkerHint() {
    return desk[this.branch][this.chapter];
  }
  coworker(r) {
    if (r?.site !== this.site || this.done || this.city.job) return r?.site.tip;
    this.help |= 1 << this.chapter;
    this.refresh();
    return this.coworkerHint;
  }
  // Each office’s local witness can also help in person
  // through a conversation. Asking twice never stacks their contribution.
  checkIn(person) {
    const r = this.city.office;
    if (
      this.done ||
      this.city.job ||
      !r?.upper ||
      r.site !== this.site ||
      person.a !== r.friend ||
      person.trust < 1
    )
      return;
    this.coworker(r);
  }
  get groups() {
    return this.done
      ? this.final.groups
      : (this.city.plots?.signed(payroll) ?? this.city.people.alliances.active);
  }
  get ally() {
    return this.done ? this.city.people.roster.get(this.final.ally) : this.city.people.friend;
  }
  get critic() {
    return this.done ? this.city.people.roster.get(this.final.critic) : this.city.people.gossip;
  }
  get sealed() {
    const h = this.hall;
    return !!(this.help & 4) || (this.lead ? h[2] === 0 : h[0] === 1 || h[1] === 0 || h[2] === 0);
  }
  get leaked() {
    return !!this.critic && !this.sealed;
  }
  get fileStatus() {
    return this.sealed ? 'Sealed' : !this.leaked ? 'Open' : this.filed ? 'Leaked' : 'At risk';
  }
  get voices() {
    if (this.done || this.chapter !== 2) return [];
    const lines = [];
    if (this.ally)
      lines.push({
        p: this.ally,
        kind: 'friend',
        line: this.lead
          ? 'I checked one more slip. Put me on the register.'
          : 'I saw the order before Byte posted that screenshot.',
        effect: this.lead ? 'One extra check' : 'Corroborates the order',
      });
    if (this.critic)
      lines.push({
        p: this.critic,
        kind: 'gossip',
        enemy: 'Vesper',
        line: 'I sent you the file before the meeting.',
        effect: this.sealed
          ? 'Original protected'
          : this.lead
            ? 'One check disputed'
            : 'One point of evidence disputed',
      });
    return lines;
  }

  get completeBoard() {
    return this.lead ? this.plan.every((v) => v !== null) : this.pins.length === 2;
  }
  get workload() {
    return crew.map((_, i) => this.plan.filter((n) => n === i).length);
  }
  get staffing() {
    const matches = this.plan.filter((n, i) => i === n).length;
    const double = this.workload.reduce((n, count) => n + Math.max(0, count - 1), 0);
    const h = this.hall;
    const rest = Number(!!(this.help & 2)) + Number(h[0] === 1) + Number(h[1] === 1);
    const support = Number(!!(this.help & 1)) + Number(h[0] === 0) + Number(h[1] === 0) + Number(h[2] === 1);
    const overtime = this.decision === 1;
    const checked =
      4 +
      2 * matches +
      support +
      (overtime ? 3 : this.decision === 0 ? 1 : 0) +
      Number(!!this.ally) -
      Number(this.leaked) +
      influence(this.groups, this.sealed);
    return {
      matches,
      double,
      checked: clamp(checked, 0, 12),
      morale: clamp(3 - double + rest + (overtime ? -2 : Number(this.decision === 0)), 0, 5),
    };
  }
  get exhibits() {
    const order =
      this.decision === 0
        ? ['18:04 · Signed email', 'Vesper approves a hold on batch 12.']
        : ['18:04 · Version history', 'Vesper adds “Freeze batch 12” to the plan.'];
    const crop = ['18:15 · Team chat', 'Byte posts a crop of Miwl’s login.'];
    const run = ['18:09 · Batch receipt', 'Rule 86 holds twelve payments. Ref 12.'];
    const hearsay = ['18:23 · Forwarded DM', '“I heard Vesper asked Finance to do it.”'];
    return this.decision === 0 ? [crop, order, run, hearsay] : [run, hearsay, crop, order];
  }
  get evidence() {
    const h = this.hall;
    const sources = this.decision === 0 ? [1, 2] : [3, 0];
    const originals = this.pins.filter((i) => sources.includes(i)).length;
    const witness = !!this.ally || !!(this.help & 1) || h[0] === 0 || h[1] === 1 || h[2] === 1;
    const score = Math.max(
      0,
      2 * originals +
        Number(this.decision === 0) +
        Number(witness) +
        Number(!!(this.help & 2)) -
        Number(this.leaked) +
        influence(this.groups, this.sealed),
    );
    return { originals, witness, score, strong: originals > 0 && score >= 4 };
  }
  get ending() {
    if (!this.done) return null;
    const fast = this.final.answer === 1;
    if (this.lead) {
      const { checked, morale } = this.staffing;
      const missing = 12 - checked;
      const flag = 'Finance flags ' + missing + (missing === 1 ? ' unchecked slip.' : ' unchecked slips.');
      if (morale <= 1) {
        const who = crew[this.workload.indexOf(Math.max(...this.workload))];
        const payroll = !missing
          ? 'Everyone gets paid, but the team is exhausted.'
          : fast
            ? flag
            : checked + ' riders get paid tonight. The rest have to wait.';
        return {
          id: 2,
          title: answers[0][2],
          line: who + ' asks to transfer off the night shift. ' + payroll,
          news: who + ' asked for a transfer.',
        };
      }
      if (fast && missing)
        return {
          id: 2,
          title: 'Weekend rework',
          line: flag + ' Your team loses the weekend rechecking payroll.',
          news: 'There goes the weekend.',
        };
      if (fast)
        return {
          id: 1,
          title: 'A bonus for one',
          soloBonus: true,
          line:
            'The crew gets paid. You take the ' +
            money(signingBonus) +
            ' bonus alone. Pip starts looking for a different team.',
          news: 'Only Miwl got the bonus.',
        };
      if (missing)
        return {
          id: 1,
          title: answers[0][1],
          line:
            checked +
            ' riders are paid tonight. You book another run and explain the delay to ' +
            (missing === 1 ? 'the last rider.' : 'the remaining ' + missing + ' riders.'),
          news: 'They booked a second run.',
        };
      return {
        id: 0,
        title: answers[0][0],
        line: 'All twelve are paid. Your team’s names are on the release and Pip makes the last shuttle.',
        news: 'Pip got to go home on time.',
      };
    }
    const id = fast ? 1 : this.evidence.strong ? 0 : 2;
    return {
      id,
      title: answers[1][id],
      line: [
        'The hold is traced to Vesper. All twelve workers get their overtime. Legal makes him retract the warning in front of the team.',
        'Vesper releases the money and drops your warning. He takes the credit and keeps you on weekend duty.',
        'The panel can’t verify the order. Vesper blames your login. The crew has to wait for pay and you get a written warning.',
      ][id],
      news: [
        'Vesper had to correct the record.',
        'Miwl is back on weekend duty.',
        'Vesper blamed Miwl after all.',
      ][id],
    };
  }
  get talk() {
    if (this.done)
      return {
        actor: 'bramble',
        title: this.ending.title,
        quote: this.lead
          ? 'They’ll remember how you ran your first week.'
          : this.ending.id === 0
            ? 'We’ve seen the original. Vesper, correct that email.'
            : 'You still report to Vesper on Monday.',
        detail: this.ending.line,
        options: [],
      };
    if (this.lead) {
      if (this.chapter === 0) {
        const [, outage, demo] = this.city.stories;
        const callback =
          outage.ending === 2
            ? 'I took the blame for checkout. Can I trust you as my boss?'
            : demo.ending === 0
              ? 'We shared that demo stage. Now you’re my boss.'
              : 'You cleared my name after checkout. Now I need your help.';
        return {
          actor: 'pip',
          title: 'Who owns each job?',
          quote: callback + ' Twelve shuttle riders are missing overtime pay.',
          detail: 'Assign each task. Specialists check two more slips. A second job costs one morale.',
          options: [],
        };
      }
      if (this.chapter === 1) {
        const busiest = crew[this.workload.indexOf(Math.max(...this.workload))];
        return {
          actor: 'pip',
          title: 'The last shuttle is waiting',
          quote: this.staffing.double
            ? (busiest === 'Pip' ? 'I’m' : busiest + ' is') +
              ' covering more than one job. Can someone take the late shift?'
            : 'We’ve all worked two weekends. Can we take the shuttle home tonight?',
          detail:
            'Bramble wants twelve verified payments. Check in with Bea and Dev in your notebook between meetings.',
          options: [
            ['Cover the shift yourself', 'Check one more slip. Morale +1.'],
            ['Keep everyone late', 'Check three more slips. Morale −2.'],
          ],
        };
      }
      return {
        actor: 'bramble',
        title: 'Whose name goes on the release?',
        quote: 'Sign all twelve under your name and the bonus is yours.',
        detail:
          'Unchecked slips can trigger a weekend audit. If morale falls to 1 or 0, someone asks for a transfer.',
        options: [
          ['Credit the whole team', 'Pay verified claims now. Personally handle any delay.'],
          [
            'Sign for all twelve',
            'Claim ' + money(signingBonus) + ' once. Unchecked claims can trigger an audit.',
          ],
        ],
      };
    }
    if (this.chapter === 0)
      return {
        actor: 'vesper',
        title: 'Keep this off email',
        quote: 'Freeze the night crew’s overtime. I need a better quarter. Say you found duplicates.',
        detail:
          'Vesper sends you the draft. Your login is on the batch, and twelve people are waiting for pay.',
        options: [
          ['Ask for written approval', 'Secure his signature. He’ll know you’re collecting proof.'],
          ['Stay quiet and save the draft', 'Keep the version history before he edits it.'],
        ],
      };
    if (this.chapter === 1)
      return {
        actor: 'byte',
        title: 'Whose order was it?',
        quote:
          this.decision === 0
            ? 'Vesper forwarded your request to me. I sent Legal a screenshot of your login.'
            : 'Vesper says you ordered the freeze. Your login is right here, Miwl.',
        detail: this.week.helped
          ? 'Ari saved the receipt. Pair it with Vesper’s original instruction.'
          : 'Pin two records that prove who ordered the hold and that it ran.',
        options: [],
      };
    return {
      actor: 'bramble',
      title: 'The door is closed',
      quote: 'Vesper will release the money if you withdraw the grievance. Do you want a hearing?',
      detail: this.evidence.strong
        ? 'Your case is strong enough for a public correction.'
        : !this.evidence.originals
          ? 'Neither record is an original. A witness alone can’t prove who ordered the hold.'
          : this.leaked
            ? 'The file leaked. Ask Al for a sealed copy before you answer.'
            : !this.evidence.witness
              ? 'You need more proof. A friend can testify for you.'
              : 'The panel needs more than one original and a witness.',
      options: [
        [
          'Request a public hearing',
          'Challenge your boss on the record. A weak case risks a written warning.',
        ],
        ['Accept Vesper’s deal', 'Secure the pay and drop the complaint. Vesper tells the story.'],
      ],
    };
  }
  get dialogue() {
    const r = this.city.office;
    return r?.seated && !r.sideOffer && !this.city.job && r.site === this.site && (!this.done || r.celebrate)
      ? this.talk
      : null;
  }
  pick(n, row) {
    if (!this.board || !this.dialogue || index(n, this.lead ? 3 : 4) === null) return;
    if (this.lead) {
      const task = row ?? this.plan.indexOf(null);
      if (index(task, 3) === null) return;
      this.plan[task] = this.plan[task] === n ? null : n;
    } else if (this.pins.includes(n)) this.pins = this.pins.filter((x) => x !== n);
    else if (this.pins.length < 2) this.pins.push(n);
    else return;
    this.refresh();
    this.city.events.push(['click']);
    this.city.save();
  }
  undo() {
    if (!this.board || !this.dialogue) return;
    if (this.lead) this.plan.fill(null);
    else this.pins = [];
    this.refresh();
    this.city.save();
  }
  submit() {
    if (!this.board || !this.dialogue || !this.completeBoard) return;
    if (this.lead) this.city.people.manage(0, this.workload);
    this.filed = true;
    this.advance();
  }
  respond(i) {
    if (reply(i) === null || !this.dialogue?.options[i]) return;
    if (this.chapter === 2) {
      this.final = {
        answer: i,
        ally: this.ally?.id ?? null,
        critic: this.critic?.id ?? null,
        groups: this.groups,
      };
      if (this.lead) this.city.people.manage(2, this.workload, i);
      this.city.office.celebrate = true;
      this.refresh();
      this.city.events.push([this.ending.id === 0 ? 'win' : this.ending.id === 1 ? 'ding' : 'hit']);
      this.city.save();
    } else {
      if (this.lead) this.city.people.manage(1, this.workload, i);
      this.decision = i;
      this.advance();
    }
  }
  advance() {
    const m = this.city;
    m.leaveSeat(false);
    m.pin = null;
    m.life.resetEncounter();
    this.refresh();
    m.message(this.headline + ' · ' + this.site.building + ' · L' + this.site.floor, 'start');
    m.save();
  }
  get journal() {
    const rows = [];
    const order = [this.lead ? 1 : 0, 2];
    if (this.decision !== null)
      rows.push([
        order[0],
        choices[this.branch][this.decision],
        this.lead
          ? this.decision
            ? 'Three more checks. Morale −2.'
            : 'One more check. Morale +1.'
          : this.decision
            ? 'Kept Vesper’s draft.'
            : 'Vesper confirmed the order in writing.',
      ]);
    if (this.filed)
      rows.push([
        this.lead ? 0 : 1,
        this.lead ? 'Team assignments' : 'Evidence filed',
        this.lead
          ? this.plan.map((n, i) => crew[n] + ' · ' + jobs[i]).join(' / ')
          : this.pins.map((i) => this.exhibits[i][0]).join(' / '),
      ]);
    if (this.done) rows.push([order[1], closings[this.branch][this.final.answer], this.ending.line]);
    return rows.sort((a, b) => a[0] - b[0]);
  }
  refresh() {
    for (const room of this.city.rooms) {
      const here = room.site === this.site;
      room.speaker = here ? this.talk.actor : null;
      room.briefing = here
        ? [
            this.role,
            this.headline,
            this.lead ? this.staffing.checked + '/12' : this.pins.length + '/2',
            this.lead ? 'Slips verified' : 'Exhibits',
            null,
            this.lead
              ? crew.map((name, i) => [name, this.workload[i] + (this.workload[i] === 1 ? ' job' : ' jobs')])
              : [
                  ['Hearing', this.done ? 'Closed' : this.chapter === 2 ? 'Ready' : 'Open'],
                  ['Records', this.pins.length + (this.filed ? ' filed' : ' pinned')],
                  ['File', this.fileStatus],
                ],
          ]
        : undefined;
    }
    this.city.dirty = true;
  }
  enter(r) {
    r.sideOffer = false;
    r.celebrate = this.done && r.seated && r.site === this.site;
    if (r.site === this.site && !this.city.job) r.returning = false;
  }
  restart() {
    this.reset();
    this.refresh();
    this.city.life.resetEncounter();
    if (this.city.office) this.city.office.returning = this.city.office.site !== this.site;
    this.city.save();
  }
  indoor() {
    return false;
  }
  tick() {}
}
