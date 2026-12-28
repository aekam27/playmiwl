// The workday runs on the city's fixed clock. Outdoor coordinates use
// the street grid. Upstairs, coordinates are local to the active suite.
const tau = Math.PI * 2;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const facing = (dx, dz) => Math.atan2(dx, -dz);
const range = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const visitors = ['byte', 'bramble', 'bramble', 'vesper', 'vesper'];
const titles = { byte: 'Byte', bramble: 'Bramble', vesper: 'Vesper' };
const remarks = {
  bramble: ['Miwl. How many meetings can one little bus need?', 'Biscuit can smell overtime. So can I.'],
  vesper: [
    'A little advice, Miwl. Let the senior people present.',
    'Pip, take a note. Miwl is here to see me again.',
  ],
  byte: [
    'I hear you’re collecting screenshots, Miwl.',
    'Miwl! Did you see what they said about you in chat?',
  ],
};
// These optional answers never choose the meeting reply on Miwl's behalf.
export const encounters = [
  {
    line: 'Miwl! Just tell me who was at that stop. Off the record.',
    replies: ['Ask for the full log', 'Keep Pip out of it'],
    responses: [
      '“Fine. Check the garage log.” You get an earlier start.',
      '“No names, then?” Dispatch saves extra turbo for you.',
    ],
    news: ['Miwl got Byte to open the log.', 'Miwl wouldn’t name the rider.'],
  },
  {
    line: 'Too late, Miwl. Byte’s already on his way. Want a lift?',
    replies: ['Ask for the gate key', 'Call the bike crew'],
    responses: [
      '“All right. Take the service exit.” You get a head start.',
      '“You think a bike can catch him?” The crew tops up your turbo.',
    ],
    news: ['Bramble gave Miwl the gate key.', 'The bike crew is backing Miwl.'],
  },
  {
    line: 'Biscuit’s on patrol. I hope you brought a backup.',
    replies: ['Offer Biscuit a treat', 'Ask for a witness'],
    responses: [
      '“Just one.” Biscuit will wait while you pass.',
      '“Bring whoever you like.” A colleague will cover a mistake.',
    ],
    news: ['Even Biscuit likes Miwl now.', 'Miwl asked someone to watch the demo.'],
  },
  {
    line: 'They locked you out of chat, Miwl. Who’s going to sign now?',
    replies: ['Ask the night crew', 'Request the flight map'],
    responses: [
      '“They signed already?” A rider joins the petition.',
      '“Good luck up there.” Your receiver can reach wider rings.',
    ],
    news: ['Miwl got another signature in person.', 'Miwl found the rooftop relay.'],
  },
  {
    line: 'You can still let me speak for you, Miwl. Last chance.',
    replies: ['Request equal time', 'Back up the evidence'],
    responses: [
      '“Very well.” The clerk grants more time per claim.',
      '“Another copy?” Moonshield will recharge one claim sooner.',
    ],
    news: ['Miwl asked for equal time at the hearing.', 'Miwl has a backup of the evidence.'],
  },
];

function firstDayRumour(m, area, turn) {
  const s = m.firstShift?.state;
  if (!s || m.clock.day !== 1 || turn % 3 !== 0 || m.story !== m.shuttle) return;
  if (m.firstShift.street) {
    const a = m.firstShift.street;
    if (a.proof) return ['Did Miwl just steal a slide?', 'Yeah. From the guy who stole it.'];
    return a.reviewed
      ? ['Did Vesper thank Miwl?', 'He tagged himself twice.']
      : ['Vesper worked all night?', 'Yeah. Finding “Replace All”.'];
  }
  const friend = s.ally === 11 ? 'Ren' : 'Rue';
  if (s.code.length >= 8) {
    if (s.betrayed) return ['Did ' + friend + ' really switch sides?', 'Miwl wants his fork back.'];
    return s.credit
      ? ['Miwl got the credit!', 'Vesper lost his Wi-Fi. Right on cue.']
      : ['Did Vesper thank Miwl?', 'He tagged himself twice.'];
  }
  if (s.code.length < 3) return;
  if (area === 'street' && s.code[4] === '0')
    return ['Did you get that forward?', 'Three times. I’m in the lift group too.'];
  if (s.code[0] === '0') return ['The CEO liked Miwl’s comment.', 'Check again. Wait. Check again.'];
  if (s.code[0] === '2') return ['Miwl buttered up Vesper.', 'He saved the paratha for ' + friend + '.'];
  return ['Vesper says we’re a family.', 'So why is Miwl taking screenshots?'];
}
function gossip(w, answers, area, turn) {
  const a = w.answers;
  if (w.page === 'won')
    return w.closing
      ? ['Miwl gave Pip the floor!', 'I heard the whole board applauded.']
      : ['Miwl saved the midnight shuttle.', 'Save him the window seat.'];
  if (w.day === 5) return ['Miwl lost the vote?', 'The driver kept a signed copy. There’s still time.'];
  if (answers[w.day] != null && (turn % 2 === 0 || (area === 'desk' && turn === 1)))
    return [encounters[w.day].news[answers[w.day]], 'Keep your voice down. Here he comes.'];
  if (area === 'street' && turn % 2 === 0)
    return [
      ['Is that Miwl from Operations?', 'He saw the queue. Bramble says it was empty.'],
      ['Byte says Miwl broke the app.', 'I saw that post. Half the screen was missing.'],
      ['Miwl’s got the original screenshot.', 'Then why is Vesper taking all the credit?'],
      ['They locked Miwl out of chat.', 'I’m still signing his petition. You?'],
      ['Miwl got twelve signatures!', 'I hope the board lets him speak.'],
    ][w.day];
  return [
    a[0] === 1
      ? ['Miwl named Pip in there.', 'HR already called him in.']
      : a[0] === 0
        ? ['Miwl kept Pip’s name out of it.', 'Good. Pip’s still on probation.']
        : ['Miwl is looking into that empty bus.', 'Empty? I waited in the rain for it!'],
    a[0] === 0
      ? ['Miwl protected Pip. Did you hear?', 'Byte’s blaming Miwl in the team chat.']
      : ['Miwl named Pip at the review.', 'Now Byte’s trying to pin it on Miwl.'],
    a[1] === 1
      ? ['Miwl kept the timestamp.', 'So the bug was there before he joined.']
      : ['Miwl called out Byte in front of everyone.', 'The full screenshot proves he was right.'],
    a[2] === 0
      ? ['Miwl stood up for Pip.', 'Vesper cut his slide anyway.']
      : ['Miwl let Vesper drop Pip’s name.', 'Pip stayed late to find that bug.'],
    w.ally
      ? ['Pip says he’ll speak up for Miwl.', 'I thought he only listened to Vesper.']
      : ['Miwl might have to face Byte alone.', 'He’s got twelve riders behind him.'],
  ][w.day];
}

function person(id, route, pace = 1.48, index = 0) {
  const [x, z, wait = 0] = route[index],
    next = route[(index + 1) % route.length];
  return {
    id,
    style: id % 5,
    route,
    index,
    x,
    z,
    wait,
    pace,
    yaw: facing(next[0] - x, next[1] - z),
    steps: id * 1.71,
    motion: 0,
    gesture: 0,
  };
}
function move(a, dt, look = null, avoid = null, target = null) {
  if (a.impact) {
    a.motion = 0;
    return;
  }
  if (a.listening) {
    look = a.listening;
    target = null;
  }
  const next = target ?? a.route[(a.index + 1) % a.route.length];
  let dx = next[0] - a.x,
    dz = next[1] - a.z;
  const d = Math.hypot(dx, dz);
  let step = 0;
  if (look) {
    dx = look.x - a.x;
    dz = look.z - a.z;
  } else if (a.wait > 0 && !target) a.wait -= dt;
  else if (d < 0.035) {
    a.index = (a.index + 1) % a.route.length;
    a.wait = next[2] || 0;
  } else {
    step = Math.min(a.pace * dt, d);
    a.x += (step * dx) / d;
    a.z += (step * dz) / d;
  }
  // Give way instead of adding artificial collision walls to the aisles.
  if (avoid) {
    const gap = range(a, avoid);
    if (gap < 1.06) {
      const f = Math.min(2.6 * dt, 1.06 - gap) / Math.max(0.01, gap);
      a.x += (a.x - avoid.x) * f;
      a.z += (a.z - avoid.z) * f;
    }
  }
  const angle = facing(dx, dz) - a.yaw;
  if (dx || dz) a.yaw += clamp(Math.atan2(Math.sin(angle), Math.cos(angle)), -dt * 5.2, dt * 5.2);
  a.motion += (+(step > 0) - a.motion) * (1 - Math.exp(-dt * 13));
  a.steps = (a.steps + (step * tau) / (a.boss ? 1.69 : 1.42)) % tau;
  a.gesture += ((look ? 1 : 0) - a.gesture) * (1 - Math.exp(-dt * 7));
}
function block(b) {
  const route = (points) => points.map(([x, z, wait]) => [x + b.x, z + b.z, wait]);
  const id = b.id * 13;
  const walkers = [];
  // Two directions of foot traffic between the planters and the kerb.
  for (const side of [-1, 1]) {
    const lane = side < 0 ? 13.46 : 14.83,
      front = side < 0 ? -4.09 : -5.68;
    const circuit = route([
      [-lane, front],
      [lane, front],
      [lane, 20],
      [lane, 47 + side],
      [-lane, 47 + side],
      [-lane, 20],
    ]);
    if (side < 0) circuit.reverse();
    for (let k = 0; k < 4; k++) {
      const a = person(
        id + (4 * (side + 1)) / 2 + k,
        circuit,
        1.43 + side * 0.175,
        [0, 1, 3, 4][k] + Number(side < 0),
      );
      // Offset walkers along the long edges, keeping their spacing intact.
      const start = circuit[a.index],
        end = circuit[(a.index + 1) % 6];
      const f = 0.12 + ((0.04 + k * 0.31 + b.id * 0.19) % 0.76);
      a.x = start[0] + (end[0] - start[0]) * f;
      a.z = start[1] + (end[1] - start[1]) * f;
      walkers.push(a);
    }
  }
  const entry = person(
    id + 8,
    route([
      [11.7, -4.89],
      [1.02, -4.89],
      [1.02, 3.26],
      [1.72, 7.61, 4.7],
      [-1.55, 7.61],
      [-1.07, 3.45],
      [-1.07, -4.89],
      [-11.68, -4.89, 2.3],
      [-1.1, -4.89],
      [10.9, -4.89, 1.7],
    ]),
    1.55,
    b.id % 10,
  );
  const chats = [-1, 1].map((side, i) =>
    person(
      id + 9 + i,
      route([
        [side * 9.81, -3.52],
        [side * 11.82, -3.52],
        [side * 11.82, 15.42, 2.15],
        [side * 11.54, 34, 1.9],
        [side * 11.47, -3.52],
      ]),
      1.4,
    ),
  );
  // Two colleagues chatting just off the main approach.
  const pair = [0, 1].map((k) =>
    person(
      id + 11 + k,
      route([
        [2.38 + 1.36 * k, -3.23 - 0.05 * k, 8.3],
        [7.03 + 1.36 * k, -3.23 - 0.05 * k, 6.8],
      ]),
      1.22,
    ),
  );
  pair.forEach((a, i) => (a.yaw = facing(pair[1 - i].x - a.x, pair[1 - i].z - a.z)));
  return { b, entry, walkers, chats, pair, all: [...walkers, entry, ...chats, ...pair] };
}
function office(b) {
  const base = 14 + b.id * 5,
    s = -b.side;
  const visitor = person(
    base,
    [
      [s * 1.34, 23.4],
      [s * 1.34, 18.64, 1.3],
      [s * 1.37, 24.65],
      [s * 5.95, 24.65, 2.45],
      [s * 1.37, 24.65],
    ],
    1.62,
  );
  visitor.boss = visitors[b.day];
  visitor.name = titles[visitor.boss];
  const courier = person(
    base + 1,
    [
      [-s * 1.56, 18.39],
      [-s * 1.56, 24.29],
      [-s * 6.33, 24.29, 2.4],
      [-s * 7.93, 24.13],
      [-s * 7.93, 18.61, 1.6],
    ],
    1.35,
  );
  const lobby = [
    person(
      base + 2,
      [
        [-4.65, 3.46, 4.48],
        [-1.55, 3.46],
        [-1.55, 8.36, 2.8],
        [-1.55, 3.46],
      ],
      1.21,
    ),
    person(
      base + 3,
      [
        [4.98, 3.48, 1.21],
        [1.83, 3.43],
        [1.83, 8.4, 1.2],
        [1.83, 3.43],
      ],
      1.46,
    ),
  ];
  const colleagues = [
    person(base + 4, [
      [4.95, 5.93],
      [4.95, 5.93],
    ]),
    person(base + 5, [
      [6.37, 5.93],
      [6.37, 5.93],
    ]),
  ];
  colleagues.forEach((a, i) => {
    a.seated = true;
    a.yaw = i ? -0.48 : 0.48;
  });
  const desks = [-1, 1].map((side) =>
    [0, 1].map((k) => ({
      x: side * 4.6 + (k === 1 ? 0.886 : -0.844),
      z: 20.58,
      desk: true,
      side,
      k,
    })),
  );
  return { visitor, courier, lobby, colleagues, desks };
}

export class CityLife {
  constructor(m, towers, saved) {
    this.city = m;
    this.blocks = towers.map(block);
    this.floors = towers.map(office);
    this.answers = Array.from({ length: 5 }, (_, day) => {
      const value = saved?.life?.answers?.[day];
      return value === 0 || value === 1 ? value : null;
    });
    this.coverUsed = saved?.life?.coverUsed === true;
    this.resetEncounter();
    this.streetClock = 0;
  }
  get perk() {
    const s = this.city.story;
    return s.id ? s.hall[s.chapter] : (this.answers[s.week.day] ?? null);
  }
  resetEncounter() {
    this.bubble = null;
    this.engaged = false;
    this.spoken = false;
    this.result = 0;
    this.nearTime = 0;
    this.elapsed = 0;
    this.lastChat = null;
  }
  reset() {
    this.coverUsed = false;
    this.answers.fill(null);
    this.resetEncounter();
  }
  get canAnswer() {
    const m = this.city,
      w = m.story.week,
      r = m.office;
    return (
      this.engaged &&
      !!this.bubble?.choices &&
      !!r?.upper &&
      !r.seated &&
      !r.ride &&
      !m.job &&
      r.site.id === w.day &&
      (w.page === 'choice' || w.page === 'lab') &&
      this.perk === null &&
      range(r.p, this.bubble.actor) < 4.35
    );
  }
  answer(index) {
    if (!this.canAnswer || !(index === 0 || index === 1)) return false;
    const m = this.city,
      r = m.office,
      d = r.site.id;
    if (m.story.id) m.story.hall[m.story.chapter] = index;
    else this.answers[d] = index;
    if (m.story === m.career || m.story === m.tenure) m.story.refresh();
    this.result = 4.4;
    this.bubble = {
      actor: this.bubble.actor,
      text: (m.story.hallOffer ?? encounters[d]).responses[index],
      type: 'reply',
      local: true,
    };
    m.dirty = true;
    m.events.push(['ding']);
    return true;
  }
  chatter(people, area, dt, local = false) {
    if (this.lastChat !== people) {
      this.lastChat = people;
      this.elapsed = 0;
    }
    this.elapsed += dt;
    const turn = Math.floor(this.elapsed / 11) + Number(area === 'desk');
    const beat = this.elapsed % 11;
    const side = beat < 3.7 ? 0 : 1;
    if (
      beat > 7.6 ||
      beat < 0.19 ||
      people[0].fired ||
      people[1].fired ||
      people[0].commuting ||
      people[1].commuting ||
      people[side].impact ||
      people[side].vacant
    ) {
      this.bubble = null;
      return;
    }
    const w = this.city.story.week;
    const actor = people[side];
    if (this.bubble?.actor !== actor || this.bubble?.turn !== turn)
      this.bubble = {
        actor,
        type: 'gossip',
        local,
        turn,
        text:
          actor.whisper ||
          this.city.people.overheard(actor, turn, side) ||
          this.city.clock.today.rumour(area, turn)?.[side] ||
          firstDayRumour(this.city, area, turn)?.[side] ||
          this.city.story.gossip?.[side] ||
          gossip(w, this.answers, area, turn)[side],
      };
  }
  streets(dt) {
    const m = this.city,
      p = m.p;
    let nearby;
    for (const zone of this.blocks) {
      const { b, entry, walkers, chats, pair } = zone;
      const close = Math.abs(p.x - b.x) < 32 && Math.abs(p.z - b.z - 21) < 41 && p.y < 4;
      const avoid = close ? p : null;
      for (const a of walkers) move(a, dt, null, avoid);
      for (const a of chats) move(a, dt, null, avoid);
      move(entry, dt, null, avoid);
      const arrival = m.pool.arrival;
      if (arrival?.site === b && !arrival.upstairs && !m.office?.ride) {
        arrival.giveWay(entry, dt, true);
        for (const a of walkers) arrival.giveWay(a, dt, true);
      }
      for (let i = 0; i < 2; i++) {
        const a = pair[i],
          other = pair[1 - i];
        const talking = a.wait > 0;
        if (talking && !a.listening && !other.listening) a.wait -= dt;
        move(a, dt, talking ? other : null, avoid);
      }
      if (
        close &&
        !m.office &&
        m.mode === 'walk' &&
        !m.transition &&
        p.z < b.z &&
        pair[0].wait > 0 &&
        range(p, pair[0]) < 7.65
      )
        nearby = zone;
    }
    this.nearby = nearby;
  }
  step(dt) {
    const m = this.city,
      r = m.office;
    m.pool.arrival?.step(dt);
    // Street traffic runs at 30 Hz. The renderer smooths it between ticks.
    this.streetClock += dt;
    if (this.streetClock >= 1 / 30 - 1e-9) {
      this.streets(this.streetClock);
      this.streetClock = 0;
    }
    if (m.people.talking || m.desk?.active) {
      this.bubble = null;
      this.lastChat = null;
      if (r) {
        const f = this.floors[r.site.id];
        r.deskTalk = null;
        if (r.upper) {
          move(f.courier, dt, null, r.p);
          move(f.visitor, dt, null, r.p);
        } else for (const a of f.lobby) move(a, dt, null, r.p);
      }
      return;
    }
    const location = r ? r.site.id * 2 + Number(r.upper) : -1;
    if (location !== this.location || r?.ride || r?.seated || r?.presenting || m.lunch?.here) {
      this.location = location;
      this.resetEncounter();
    }
    if (!r) {
      if (this.nearby && m.mode === 'walk' && !m.transition) this.chatter(this.nearby.pair, 'street', dt);
      else {
        this.bubble = null;
        this.elapsed = 0;
      }
      return;
    }
    const floor = this.floors[r.site.id];
    r.deskTalk = null;
    const p = r.p;
    // Give the courier's usual route a head start while the team
    // rides up, so the courier isn't standing in the open lift.
    if (r.ride?.up && r.arrival && !r.arrival.upstairs) move(floor.courier, dt);
    if (r.ride || r.seated || r.presenting || m.lunch?.here) return;
    if (!r.upper) {
      for (const a of floor.lobby) {
        move(a, dt, null, p);
        if (r.arrival && !r.arrival.upstairs) r.arrival.giveWay(a, dt);
      }
      if (p.z > 1.25 && p.z < 7.7 && p.x > -0.7)
        this.chatter(m.plots?.sofa ?? floor.colleagues, 'lobby', dt, true);
      else this.bubble = null;
      return;
    }
    const a = floor.visitor;
    move(floor.courier, dt, null, p);
    if (r.arrival && !r.arrival.complete) {
      r.arrival.giveWay(floor.courier, dt);
      r.arrival.giveWay(a, dt);
    }
    const d = range(p, a);
    const relevant =
      p.z > 16.95 &&
      p.z < 26.27 &&
      !r.upstairsGate &&
      Math.abs(p.x) < 2.2 &&
      !m.story.floor &&
      !m.story.hearing &&
      !r.returning &&
      !r.nearFriend;
    if (a.impact) {
      this.bubble = null;
      this.engaged = false;
      a.motion = 0;
      return;
    }
    if (!relevant || d > 7.55) {
      this.bubble = null;
      this.engaged = false;
      this.result = 0;
      if (p.z > 27 || p.z < 16.91) this.spoken = false;
    }
    if (relevant && !this.spoken && d < 7.55) {
      this.engaged = true;
      // Approach along the clear centre aisle. Keep Miwl's lane open.
      const goal = { x: -r.side * 1.31, z: clamp(p.z + 1.94, 18.53, 25.16) };
      const across = Math.abs(a.x) > 1.59 && a.z > 23;
      const target = across ? { x: goal.x, z: 24.65 } : goal;
      if (range(a, target) > 0.31) {
        a.index = 1;
        a.wait = 0;
        move(a, dt, null, p, [target.x, target.z]);
      } else move(a, dt, p, p);
      if (d < 4.28) {
        this.nearTime += dt;
        if (this.result > 0 && this.result <= dt) {
          this.spoken = true;
          this.bubble = null;
        }
        this.result = Math.max(0, this.result - dt);
        const w = m.story.week,
          offer =
            r.site.id === w.day && (w.page === 'choice' || w.page === 'lab') && !m.job && this.perk === null;
        if (!this.result && !this.spoken) {
          const encounter = m.story.hallOffer ?? encounters[w.day];
          const line = offer
            ? encounter.line
            : m.story.id
              ? m.story.done
                ? 'You made quite an impression up there, Miwl.'
                : 'I saw what you posted in the team chat.'
              : w.page === 'won'
                ? 'Miwl. I hear the shuttle’s running again.'
                : remarks[a.boss][Number(w.day > 1)];
          if (this.bubble?.text !== line)
            this.bubble = {
              actor: a,
              type: 'rival',
              text: line,
              local: true,
              choices: offer ? encounter.replies : null,
            };
          if (!offer && this.nearTime > 4.8) this.spoken = true;
        }
      } else this.bubble = null;
    } else {
      if (this.spoken) this.bubble = null;
      move(a, dt, null, p);
    }
    if (
      (!this.bubble || this.bubble.type === 'gossip') &&
      !m.story.floor &&
      !m.story.hearing &&
      p.z >= 17 &&
      p.z < 22.5 &&
      !r.byLift
    ) {
      const caseFile = m.plots?.here;
      if (
        caseFile &&
        !caseFile.exposed &&
        (caseFile.heard || caseFile.tip !== null) &&
        caseFile.mask !== 3 &&
        p.z < 20.5
      ) {
        this.bubble = null;
        return;
      }
      const pair = floor.desks[p.x > 0.35 ? 1 : 0];
      this.chatter(pair, 'desk', dt, true);
      r.deskTalk = this.bubble?.actor;
    }
  }
}
