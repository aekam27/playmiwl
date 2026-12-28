// Eastbank extends the original street grid by two full blocks.
export const eastEdge = 318,
  mapWidth = eastEdge + 120;
export const venues = [
  ['Off the Clock', 'Club', 'Dance floor, cocktails & zero-proof drinks', 198, 27, 'C', 0x983585, 0xfc6ecd],
  ['Saffron Room', 'Dinner', 'Chef’s table · seasonal tasting menu', 264, 27, 'S', 0x8b3832, 0xffb959],
  ['Last Bench', 'Campus', 'College friends, chai & friendly sparring', 198, 105, 'U', 0x25535e, 0x86f6bb],
  ['Daybreak Terrace', 'After-party', 'Late-night sets & conversations', 264, 105, 'A', 0x47388b, 0xb18cff],
  ['East Precinct', 'Police', 'Case files & community service', 198, 183, 'P', 0x284e89, 0x85cbff],
  ['Salt & Star', 'Dinner', 'Harbour dining · candlelit supper', 264, 183, 'D', 0x135870, 0x65edf1],
].map(([building, type, meeting, x, z, code, wall, light], i) => ({
  id: 13 + i,
  building,
  type,
  meeting,
  x,
  z,
  code,
  wall,
  light,
}));
const disc = (x, z, radius, h) => ({ x, z, radius, w: 2 * radius, d: 2 * radius, h });
function seating(x, z) {
  return [
    disc(x, z, 1.36, 2.1),
    ...[-1, 1].flatMap((s) => [disc(x + s * 1.75, z, 0.51, 0.8), disc(x, z + s * 1.75, 0.51, 0.8)]),
  ];
}
export const venueBlocks = venues.map(({ x, z }, i) => [
  { x, z: z + 15, w: 29, d: 10, h: i === 0 ? 12 : 8 },
  ...[-1, 1].flatMap((s) => [
    { x: x + s * 19, z: z + 14, w: 8, d: 27, h: 13 + ((i * 7 + s + 2) % 5) * 3 },
    disc(x + s * 14, z - 6, 0.11, 5),
    ...(i === 0 || i === 3
      ? [{ x: x + s * 10, z: z + 1.5, w: 2.58, d: 2.48, h: 3.77 }]
      : seating(x + s * 10, z + 1.5)),
  ]),
  { x, z: z + 8, w: 11, d: 2, h: 1.65 },
]);
export const districtWalls = venueBlocks.flat();
export const nearVenue = (p) => venues.find((v) => Math.abs(p.x - v.x) < 5.7 && Math.abs(p.z - v.z) < 5.7);
const num = (v, max = 1e8) => (Number.isSafeInteger(v) && v >= 0 && v <= max ? v : 0);
const lines = [
  'My degree arrived. My landlord liked the envelope more than the degree.',
  'My laptop and I are both on probation. It gets more paid breaks.',
  'I’m going to put “survived this meeting” on my CV.',
];
const standingChange = (delta) =>
  delta ? 'Trust ' + (delta > 0 ? '+' : '') + delta + '.' : 'Trust is at its limit.';
const swears = [
  'Cut the bullshit. I’m done covering for you.',
  'What the hell is your problem?',
  'Piss off. I’m taking my lunch break.',
];
export class AfterHours {
  constructor(city, data, returning) {
    this.city = city;
    this.firstVisit = !returning;
    this.intro = data ? !!data.intro : returning;
    this.path = num(data?.path, 2);
    this.pending = num(data?.pending, 2);
    this.incidents = num(data?.incidents);
    this.cleared = Math.min(this.incidents, num(data?.cleared));
    this.required = num(data?.required);
    this.swears = num(data?.swears);
    this.visits = num(data?.visits, 63);
    this.invite = !!data?.invite;
    this.covered = this.invite && data?.covered === true;
    this.jokes = num(data?.jokes);
    this.nights = num(data?.nights);
    this.best = num(data?.best, 12);
    this.decisions = Array.isArray(data?.decisions)
      ? data.decisions.slice(0, 10000).map((v) => (v === 0 || v === 1 ? v : null))
      : [];
    this.log = (Array.isArray(data?.log) ? data.log : [])
      .filter((v) => typeof v === 'string' && v.length <= 300)
      .slice(-24);
    this.cases = (Array.isArray(data?.cases) ? data.cases : [])
      .filter((v) => typeof v === 'string' && v.length <= 170)
      .slice(-25);
    this.lastSocial = new Map(
      (data?.lastSocial instanceof Array ? data.lastSocial : [])
        .filter((a) => Array.isArray(a) && Number.isInteger(a[0]) && Number.isInteger(a[1]))
        .slice(-360),
    );
    this.game = null;
    this.outcome = null;
    this.guestId = this.city.people.roster.has(data?.guestId) ? data.guestId : 11;
    this.guestId = this.guest.id;
  }
  snapshot() {
    const {
      intro,
      path,
      pending,
      incidents,
      cleared,
      required,
      swears,
      visits,
      invite,
      covered,
      jokes,
      nights,
      best,
      decisions,
      log,
      cases,
      guestId,
    } = this;
    return {
      intro,
      path,
      pending,
      incidents,
      cleared,
      required,
      swears,
      visits,
      invite,
      covered,
      jokes,
      nights,
      best,
      decisions,
      log,
      cases,
      guestId,
      lastSocial: [...this.lastSocial],
    };
  }
  get place() {
    const m = this.city;
    return !m.job &&
      !m.office &&
      m.mode === 'walk' &&
      !m.transition &&
      !m.story.race &&
      !m.roof &&
      m.p.y < 0.2
      ? (nearVenue(m.p) ?? null)
      : null;
  }
  goBack() {
    if (!this.canTravel) return false;
    const m = this.city;
    const spot = [0, 2, -2, 5, -5]
      .map((x) => ({ x, z: 5.14 }))
      .find((q) => !m.blocked(q, 0.5, 0, null, false));
    return this.transfer(spot);
  }
  get guest() {
    const { roster } = this.city.people;
    const guest = roster.get(this.guestId);
    return guest.fired ? [...roster.values()].find((p) => !p.fired) : guest;
  }
  get openCases() {
    return this.incidents - this.cleared;
  }
  get canTravel() {
    const m = this.city;
    return (
      !m.job &&
      !m.routine?.locked &&
      !m.office &&
      !m.transition &&
      !m.people.current &&
      m.mode === 'walk' &&
      !m.story.race &&
      !this.game &&
      !m.roof
    );
  }
  get swear() {
    return swears[this.swears % swears.length];
  }
  get joke() {
    return lines[this.jokes % lines.length];
  }
  note(text) {
    this.log.push(text);
    if (this.log.length > 24) this.log.shift();
    this.city.save();
    return text;
  }
  trust(person, delta) {
    const social = this.city.people;
    if (person.fired) return 0;
    const previous = person.trust;
    person.trust = Math.max(-4, Math.min(4, person.trust + delta));
    person.met = true;
    social.known.set(person.id, person);
    social.rank();
    return person.trust - previous;
  }
  chooseGuest(id) {
    const m = this.city;
    if ((id !== 11 && !m.people.known.has(id)) || m.people.roster.get(id)?.fired) return;
    this.guestId = id;
    m.save();
  }
  arrive(v) {
    if (!this.canTravel || !venues.includes(v)) return false;
    const m = this.city;
    const spot = [0, 3, -3, 5, -5]
      .map((dx) => ({ x: v.x + dx, z: v.z - 3.3 }))
      .find((q) => !m.blocked(q, 0.5, 0, null, false));
    return this.transfer(spot);
  }
  transfer(spot, save = true) {
    if (!spot) return false;
    const m = this.city;
    m.pool?.cancel(false);
    m.pin = null;
    m.look = m.pitch = m.yaw = m.speed = 0;
    Object.assign(m.p, spot, { y: 0, vx: 0, vy: 0, vz: 0 });
    m.life.resetEncounter();
    if (save) m.save();
    return true;
  }
  meet(person, kind) {
    const m = this.city;
    if (!person || m.people.current !== person || m.people.remote || this.game) return false;
    const day = m.clock.socialDay;
    if (kind === 'joke') {
      if (this.lastSocial.get(person.id) === day) return false;
      const line = this.joke;
      this.jokes++;
      this.lastSocial.set(person.id, day);
      const delta = this.trust(person, 1);
      return this.note('“' + line + '” ' + person.first + ' laughs. ' + standingChange(delta));
    }
    if (kind === 'swear') {
      const line = this.swear;
      this.swears++;
      const delta = this.trust(person, -2);
      return this.note(
        '“' + line + '”  ' + person.first + ' goes quiet. ' + standingChange(delta) + ' Word gets around.',
      );
    }
    if (kind !== 'fight') return false;
    const penalty = this.trust(person, -3);
    this.pending = Math.min(2, this.pending + 1);
    const entry = this.file('Fight with ' + person.name + ' at ' + person.b.building, 8000, true);
    m.patrol.bookFight = true;
    this.start('fight', person, person.b);
    this.game.penalty = penalty;
    this.note(entry);
    return true;
  }
  file(reason, fine, arrest) {
    const m = this.city;
    this.incidents++;
    this.required = m.wallet.deliveries + 1;
    m.wallet.bills.fines += fine;
    const entry =
      'Case ' +
      this.incidents +
      ' · Day ' +
      m.clock.day +
      ' · ' +
      reason +
      ' · ₹' +
      fine.toLocaleString('en-IN') +
      ' fine' +
      (arrest ? ' · Arrest' : '');
    this.cases.push(entry);
    if (this.cases.length > 25) this.cases.shift();
    return entry;
  }
  service() {
    const m = this.city;
    if (this.place !== venues[4] || !this.openCases || m.wallet.deliveries < this.required) return false;
    this.cleared = this.incidents;
    this.note('East Precinct signed off your community delivery. Cases closed. HR still has the report.');
    return true;
  }
  get choices() {
    const v = this.place;
    if (!v) return [];
    const choices = [
      [
        ['dance', 'Dance with the crew', 0],
        ['cocktail', 'Order a whisky & ginger highball', 850],
        ['cooler', 'Get a lime cooler', 350],
      ],
      [
        ['dinner', 'Share the saffron tasting menu', 4200],
        ['dinner', 'Book a private chef’s table', 7400],
      ],
      [
        ['chai', 'Split a chai and catch up', 150],
        ['spar', 'Friendly sparring practice', 0],
      ],
      this.invite
        ? [
            ['party', 'Join the after-party', this.covered ? 0 : 1200],
            ['gossip', 'Hear the rumour, keep it quiet', 0],
            ['leak', 'Forward the rumour to Vesper', 0],
          ]
        : [],
      [],
      [
        ['dinner', 'Candlelit harbour supper', 3200],
        ['dinner', 'Order the five-course menu', 5800],
      ],
    ][v.id - 13];
    if (this.city.pool?.welcome) choices.push(['dinner', 'Welcome supper · company tab', 0]);
    return choices;
  }
  act(i) {
    const v = this.place,
      option = this.choices[i],
      m = this.city,
      w = m.wallet;
    if (!option || this.game || !Number.isInteger(i) || m.people.current || w.balance < option[2])
      return false;
    const [kind, title, cost] = option,
      p = this.guest;
    if (m.clock.closing) return false;
    if (m.pool?.atVenue) {
      if (kind === 'dinner' && cost === 0) m.pool.welcomeUsed = true;
      m.pool.visited();
    }
    m.clock.outing(kind);
    w.bills.outings += cost;
    this.visits |= 1 << (v.id - 13);
    if (v === venues[0]) this.invite = true;
    if (kind === 'dance' || kind === 'party' || kind === 'spar') {
      this.start(kind, p, v);
      if (kind === 'party') this.covered = this.invite = false;
      this.note(title + ' at ' + v.building + ' with ' + p.name + (cost ? ' · ₹1,200' : ''));
      return true;
    }
    const remark = {
      dinner:
        cost === 0
          ? '“So this is where the team budget goes!” ' +
            p.first +
            ' puts the phones away. For once, nobody talks about work.'
          : v === venues[5]
            ? i
              ? 'The last boat leaves as dessert lands. ' +
                p.first +
                ' says, “If I open my laptop now, throw it in the harbour.”'
              : 'You both turn off work alerts. Over ravioli, ' +
                p.first +
                ' tells you about the job they nearly quit before you joined.'
            : i
              ? 'Between courses, ' +
                p.first +
                ' admits Vesper had picked a favourite before interviews even started. You both agree to compare notes.'
              : '“For that price, I thought the plate would come home with us.” ' +
                p.first +
                ' laughs and offers to back you in the next meeting.',
      chai: 'You sit on the steps where you used to revise for finals. “Remember when the scariest thing in our lives was a group project?”',
      gossip: 'You delete a screenshot about Pip’s pay. “Someone should get to tell their own story.”',
      leak: 'Vesper shares your message with the whole team. Your name is still at the top.',
      cocktail:
        m.clock.drinks >= 3
          ? '“Why is the dance floor tilting?” ' +
            p.first +
            ' books a ride home. Your morning meetings are in trouble.'
          : m.clock.drinks === 2
            ? '“Did I just snooze tomorrow’s alarm?” ' + p.first + ' points at the morning calendar.'
            : '“Tomorrow’s meeting is with my alarm.” The DJ slips you an invite to Daybreak Terrace.',
      cooler: '“Looks like a cocktail, costs less than parking.” You get an invite to Daybreak Terrace.',
    }[kind];
    const first = this.lastSocial.get(p.id) !== m.clock.socialDay;
    const change =
      kind === 'leak'
        ? Math.max(-2, -4 - p.trust)
        : first
          ? Math.min(4 - p.trust, kind === 'dinner' && i === 1 ? 2 : 1)
          : 0;
    if (v === venues[3]) this.covered = this.invite = false;
    if (['cocktail', 'cooler', 'dinner', 'chai'].includes(kind)) {
      this.start(kind, p, v);
      this.game.social = true;
      this.game.menu = title;
      this.game.remark = remark;
      this.game.price = cost;
      this.game.seated = kind === 'dinner';
      this.game.change = change;
    }
    if (change) {
      this.trust(p, change);
      this.lastSocial.set(p.id, m.clock.socialDay);
    }
    const record = this.note(
      title +
        ' · ' +
        p.first +
        '. ' +
        remark +
        (change ? ' Trust ' + (change > 0 ? '+' : '') + change + '.' : ''),
    );
    return this.game ? true : record;
  }
  start(kind, person, spot) {
    const fight = kind === 'fight' || kind === 'spar';
    const origin = fight && kind === 'fight' ? { x: spot.x, z: spot.z - 3.9 } : spot;
    this.game = {
      kind,
      fight,
      person,
      origin,
      t: 0,
      round: 0,
      hp: 3,
      rival: 3,
      hit: 0,
      feedback: '',
      acted: false,
      move: -1,
      stamp: -10,
      pain: -10,
      stun: -10,
    };
    this.outcome = null;
  }
  get target() {
    const g = this.game;
    return g.fight
      ? [1, 2, 2, 1, 2, 1][g.round % 6]
      : (g.kind === 'party' ? [2, 0, 2, 1, 1, 0, 1, 2, 0, 0, 2, 1] : [0, 1, 2, 0, 2, 1, 1, 0, 2, 1, 2, 0])[
          g.round
        ];
  }
  get cue() {
    const g = this.game;
    if (!g) return '';
    if (g.social) return g.menu;
    if (g.fight)
      return g.t < 1.35
        ? this.target === 1
          ? 'High swing · Block'
          : 'Low swing · Dodge'
        : g.opening
          ? 'Opening · Jab now!'
          : 'Recover';
    return ['Left', 'Right', 'Spin'][this.target];
  }
  move(i) {
    const g = this.game;
    if (!g || ![0, 1, 2].includes(i)) return;
    if (g.social) return this.finish('leave');
    if (g.fight) {
      if (g.t < 1.35) {
        if (g.t < 0.38 || g.acted) return;
        g.acted = true;
        g.move = i;
        g.stamp = g.t;
      } else if (g.opening && i === 0 && g.t < 2.4) {
        g.rival--;
        g.opening = false;
        g.stun = g.t;
        g.move = 0;
        g.stamp = g.t;
        g.feedback = 'Counter landed';
        this.city.events.push(['ding']);
      }
    } else if (!g.acted) {
      g.acted = true;
      g.move = i;
      g.stamp = g.t;
      const good = this.target === i && Math.abs(g.t - 0.75) < 0.24;
      if (good) g.hit++;
      g.feedback = good ? 'On beat!' : this.target !== i ? 'Other move' : g.t < 0.75 ? 'Early' : 'Late';
      this.city.events.push([good ? 'ding' : 'click']);
    }
  }
  tick(dt) {
    const g = this.game;
    if (!g) return;
    const prev = g.t;
    g.t += dt * (g.kind === 'party' ? 1.2 : 1);
    if (g.social) return;
    if (g.fight) {
      if (prev < 1.35 && g.t >= 1.35) {
        g.opening = g.move === this.target;
        if (!g.opening) {
          g.hp--;
          g.pain = g.t;
        }
        g.feedback = g.opening ? 'Counter!' : 'Ouch!';
        this.city.events.push([g.opening ? 'click' : 'hit']);
      }
      if (g.t > 2.72) {
        if (!g.hp || !g.rival) return this.finish(!g.hp ? 'loss' : 'win');
        this.resetRound(g, 2.72);
      }
    } else {
      if (g.t >= 0.75 && prev < 0.75) this.city.events.push([g.kind === 'party' ? 'terraceBeat' : 'beat']);
      if (g.t >= 1.15) {
        if (g.round === 11) return this.finish(g.hit >= 7 ? 'win' : 'loss');
        this.resetRound(g, 1.15);
      }
    }
  }
  resetRound(g, span) {
    g.round++;
    g.t -= span;
    g.move = -1;
    g.stamp = g.pain = g.stun = -10;
    g.opening = g.acted = false;
    g.feedback = '';
  }
  finish(result) {
    const g = this.game;
    if (!g) return;
    if (g.social) {
      this.game = null;
      this.city.save();
      return;
    }
    const win = result === 'win',
      p = g.person;
    let line;
    if (g.fight) {
      const practice = g.kind === 'spar';
      line =
        (result === 'leave' ? 'You walked away.' : win ? 'Miwl won the round.' : 'Miwl took a tumble.') +
        (practice
          ? ' Friendly practice. No police record.'
          : ' East Precinct filed a report. ' +
            standingChange(g.penalty) +
            ' HR misconduct +1 · Fine ₹8,000.');
    } else {
      if (win && g.kind === 'dance') this.covered = true;
      this.nights++;
      this.best = Math.max(g.hit, this.best);
      const earns = win && p.trust < 4 && this.lastSocial.get(p.id) !== this.city.clock.socialDay;
      if (earns) {
        this.trust(p, 1);
        this.lastSocial.set(p.id, this.city.clock.socialDay);
      }
      line =
        g.hit +
        '/12 on beat. ' +
        (win ? '“I think my knees just got promoted.”' : '“I was doing the spreadsheet shuffle.”') +
        (earns ? ' ' + p.first + ' · Trust +1.' : '') +
        (g.kind === 'dance'
          ? this.covered
            ? ' You’re on the list at Daybreak Terrace. The crew covered your ₹1,200 entry.'
            : ' The crew invited you to Daybreak Terrace.'
          : ' The last song ends as the sun comes up.');
    }
    this.game = null;
    if (g.kind === 'fight') this.city.patrol.book(line);
    else this.outcome = { line, kind: g.kind };
    this.note(this.outcome.line);
  }
}
