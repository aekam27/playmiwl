import { memories, roast } from './report-lines.mjs';

// The v1 link is a case number and a legal playthrough. Replay decisions to
// reconstruct both sides of a challenge, including all the branching dialogue.
export const CASES = 6;
export const MORNING = 8;
export const FINISH = 11;
export const pickCase = () => Math.floor(Math.random() * CASES);
// One quick case for everyone on the same local day. Existing careers,
// in-progress tabs and explicit challenges keep their original case.
export function dailyCase(date = new Date()) {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
  return [0, 4, 2, 3, 1, 5][((day % CASES) + CASES) % CASES];
}
const files = [
  {
    title: 'The stolen patch',
    work: 'fixed the night shuttle app',
    detail: 'I fixed the shuttle app at 6:12 this morning.',
    demo: 'The 12:01 booking stays on screen. Even the driver claps.',
    receipt: 'Fix midnight rollover',
    clue: 'a booking at 00:01',
    offer: 'Orbit Pay',
    shift: 'Orbit Pay just bought Nightjar. The welcome email and the layoff list came in the same thread.',
  },
  {
    title: 'The missing riders',
    work: 'found 42 missing riders',
    detail: 'I found 42 night workers hiding behind one Excel filter.',
    demo: 'One click. All 42 names pop up. Someone in the back yells, “That’s me!”',
    receipt: 'Unhide 42 passengers',
    clue: 'row 43 of the manifest',
    offer: 'Loop Transit',
    shift: 'Nightjar just cut the whole data team. Someone left the “We’re hiring!” banner up.',
  },
  {
    title: 'The midnight refund',
    work: 'stopped double fares',
    detail: 'I stopped the app charging people twice for one ride.',
    demo: 'You tap twice. One fare. The CFO asks if you can do that with his EMIs.',
    receipt: 'Deduplicate fare retries',
    clue: 'two debits for ride #17',
    offer: 'Mint Mile',
    shift:
      'A new director just asked everyone to reapply for their own job. Vesper is already interviewing my chair.',
  },
];
export const scenario = (seed) => files[seed % files.length];
const clip = (n) => Math.min(100, Math.max(0, n));
const pick = (title, reply, effects = {}) => ({ title, reply, ...effects });
const beat = (channel, who, headline, line, aside, options, kind = 'chat') => ({
  channel,
  who,
  headline,
  line,
  aside,
  options,
  kind,
});
const nameOf = (id) => (id === 11 ? 'Ren' : 'Rue');
const other = (id) => (id === 11 ? 0 : 11);
const loyalty = (s) => s.bond[s.ally];
// Version 1 links include settled bonuses and friend histories. Replay them
// under their original rules. Version 2 uses the same 11 decision slots.
export const CURRENT = 2;
const cases = [
  {
    time: '06:12',
    chair: 'Security',
    twist: 'Vesper says screenshots can be edited.',
    need: 'Security wants an edit log.',
    proof: 'An edit log or a second source',
    break: 'No original or independent log. Case closed.',
  },
  {
    time: '06:47',
    chair: 'Operations',
    twist: '“Show me a rider who was actually there.”',
    need: 'Ops wants a rider or a second source.',
    proof: 'A rider or a second source',
    break: '“This tells me who saved it. Who was on the bus?”',
  },
  {
    time: '05:58',
    chair: 'Finance',
    twist: '“Who approved that refund? Let’s see two records.”',
    need: 'Finance needs two records.',
    proof: 'Two matching records',
    break: '“One record? That’s half a refund.”',
  },
  {
    time: '06:32',
    chair: 'IT',
    twist: 'IT rolled back last night’s server. On purpose.',
    need: 'Server rollback! Keep a screenshot or get the log.',
    proof: 'A copy off the server',
    break: 'IT restored the backup from before your fix.',
  },
  {
    time: '06:03',
    chair: 'Legal',
    twist: 'Legal wants an independent witness. Vesper volunteers.',
    need: 'Legal needs consent for demos. Call your friend.',
    proof: 'An independent check',
    break: '“Who else verified this?” Silence.',
  },
  {
    time: '07:09',
    chair: 'The founder',
    twist: '“No slides. We’re a hands-on company.”',
    need: 'Only clickable slides or a live fix, says the founder.',
    proof: 'A working link',
    break: 'The founder clicks the screenshot. Twice.',
  },
];
export const originalTime = (s) => (s.v === 1 ? '06:12' : cases[s.seed].time);
export function trustNeeded(s) {
  if (s.v === 1) return 2;
  // Ren has a deposit due. Rue is the carer on weekends. The same offer
  // puts different people under very different amounts of pressure.
  const personal = s.seed < 3 === (s.ally === 11);
  return 2 + Number(personal && s.code[6] !== '0');
}
const backed = (s) => loyalty(s) >= trustNeeded(s);
export function headsUp(s) {
  if (s.v === 1) return '';
  if (s.code[0] === '0' && s.code.length === 3) return 'IT froze my access after that comment.';
  if (s.code.length === 4 && s.seed === 4) return 'Call for consent, or get the log for Legal.';
  return cases[s.seed].need;
}
export function review(s) {
  const policy = cases[s.seed];
  const original = !!s.proof,
    screenshot = !!s.receipt,
    log = s.code[4] === '2';
  const record = original || (screenshot && s.context);
  const friend = backed(s);
  const passenger = s.ally === 0 && friend;
  const access = s.code[0] === '2',
    late = s.code[5] === '1',
    invited = !!(Number(s.code[3]) & 4);
  const sources = +original + +screenshot + +log + Number(!!s.context && !log && friend) + +late;
  const evidence = !!(
    record &&
    [original || log, passenger || log || late, sources >= 2, screenshot, log || invited, access][s.seed]
  );
  // A rehearsed demo still needs a working machine. Friendly operations
  // staff keep a local copy. Edit access or an evening rehearsal also works.
  const offline = s.seed === 3 || s.code[0] === '0';
  const localCopy = !!(access || late || (friend && s.context));
  const restored = s.seed === 3 && log;
  const block =
    s.seed === 3 && !log
      ? 'Backup log missing'
      : s.seed === 4 && s.code[4] !== '1'
        ? 'No consent'
        : offline && !localCopy && !restored
          ? 'Access frozen'
          : '';
  const demo = !!((s.demo || (access && s.context) || (late && original)) && !block);
  const detail = !record ? 'Missing author record' : evidence ? policy.proof : policy.proof + ' needed';
  // A trusted friend can testify honestly but cannot testify to something
  // they did not personally see. Ren was at the desk. Rue rode the bus.
  const mismatch = (s.seed === 0 && s.ally !== 11) || (s.seed === 1 && s.ally !== 0);
  const witness = friend && !mismatch;
  return { evidence, demo, friend, detail, policy, block, witness };
}

function hearing(s, f, who) {
  const { evidence, demo, friend, detail, policy, block, witness } = review(s);
  const voice = friend
    ? s.ally === 11
      ? 'I saw the fix go in.'
      : 'I was on that bus.'
    : '“It was Vesper.” Your friend looks away.';
  const failedDemo =
    block === 'Backup log missing'
      ? 'The server rolled back. Nobody saved the backup log.'
      : block === 'No consent'
        ? 'Legal pulls the plug. “Did you get permission to show those names?”'
        : block
          ? '“Access denied.” Vesper offers to share his screen.'
          : 'The demo opens on “How to share my screen”.';
  const confide = friend
    ? s.seed === 0
      ? 'Rue backs me. Security wants someone who saw the edit.'
      : 'Ren backs me. Ops needs someone who rode the bus.'
    : s.code[6] === '1'
      ? 'The group chat goes quiet.'
      : 'The empty chair says enough.';
  return beat(
    policy.chair + ' · You’re live',
    who,
    friend ? who + ' unmutes.' : who + ' switches sides.',
    policy.twist,
    voice,
    [
      {
        ...pick(
          'Show proof',
          evidence
            ? 'They zoom in. Vesper discovers a network issue.'
            : !s.proof && !(s.receipt && s.context)
              ? '“Who made the original?” Nobody can prove it.'
              : policy.break,
          { credit: evidence, work: evidence ? 12 : 0, visibility: 6 },
        ),
        detail,
      },
      {
        ...pick('Go live', demo ? f.demo : failedDemo, {
          credit: demo,
          peer: demo ? 2 : 1,
          work: demo ? 10 : 2,
          rest: -6,
        }),
        detail: block || (demo ? 'Local build' : 'Untested build'),
      },
      {
        ...pick('Pass the mic', witness ? who + ' says my name. Three times. Finally, it sticks.' : confide, {
          credit: witness,
          rest: 12,
          trust: 1,
        }),
        detail: who + (witness ? ' was there' : friend ? ' missed it' : ' went quiet'),
      },
    ],
    'vote',
  );
}

function calendar(s) {
  const tasks = [
    ['Cover a call for ' + nameOf(s.ally), '15 min'],
    ['Prep a live demo', '15 min'],
    [s.seed < 3 ? 'Mandatory fun pre-sync' : 'Align on meeting culture', '30 min'],
  ];
  const options = Array.from({ length: 8 }, (_, mask) => {
    const cover = !!(mask & 1),
      demo = !!(mask & 2),
      hr = !!(mask & 4);
    const minutes = 15 * (Number(cover) + Number(demo) + 2 * Number(hr));
    const ot = Math.max(0, minutes - 30);
    return {
      ...pick(
        'Send RSVPs',
        [
          cover ? nameOf(s.ally) + ' gets a proper breakfast.' : '',
          demo ? 'Demo ready.' : '',
          hr ? 'Fun moved to Sunday.' : 'HR sends the recording.',
          !minutes ? 'You have tea while it’s hot. A company first.' : '',
        ]
          .filter(Boolean)
          .join(' '),
        {
          trust: +cover,
          work: demo ? 13 : 0,
          visibility: hr ? 7 : 0,
          rest: minutes === 0 ? 12 : minutes === 15 ? 6 : ot ? -ot / 2 : 0,
          minutes: ot,
          demo,
        },
      ),
      duration: minutes,
    };
  });
  return {
    ...beat(
      'Calendar · 30 min free',
      'HR',
      s.seed < 3 ? 'A meeting about meetings.' : 'Mandatory fun. Tonight.',
      s.seed < 3
        ? '“Let’s schedule a pre-sync to reduce calls.”'
        : '“We respect your evenings. See you at 9 pm.”',
      'Drag or tap to book. Over 30 min? Overtime.',
      options,
      'agenda',
    ),
    tasks,
  };
}
function receipt(s) {
  const cards = [
    pick('Miwl · ' + originalTime(s), 'Pinned my edit. Vesper just requested access.', {
      proof: true,
      work: 16,
      rest: 5,
    }),
    pick('Vesper · 07:28', 'His PDF. Author — “Visionary”. I need a backup.', { visibility: 3 }),
    pick('Miwl · 07:31', 'Cropped out my name. Lovely shot of the battery.', { work: 5 }),
  ];
  const labels = [
    scenario(s.seed).receipt + ' · edit history',
    'FINAL_final_really.pdf · exported',
    'Screen capture · cropped',
  ];
  const sorted = cards.map((card, i) => ({ ...card, detail: labels[i] }));
  if (s.seed >= 3) sorted.reverse();
  const offset = s.v === 1 ? s.seed : s.seed + Number(s.code[0]) + 2 * Number(s.code[1]);
  sorted.unshift(...sorted.splice((offset % 3) + 1));
  return beat(
    'IT · Retention policy',
    'Miwl',
    'Save my ' + originalTime(s) + ' edit.',
    '“We retain all records.”',
    'Pull it out of the shredder or tap to pin.',
    sorted,
    'files',
  );
}
function offer(s) {
  const f = scenario(s.seed),
    friend = nameOf(s.ally);
  return beat(
    'What if · three months later',
    'Miwl',
    'Your exit interview?',
    f.shift,
    'Rent’s due Friday. ' + f.offer + ' wants a call.',
    [
      pick(
        'Stay. Ask to lead.',
        s.credit
          ? 'The founder still remembers your demo. You get an interview.'
          : 'You get a meeting with Vesper. His calendar calls it “flight risk”.',
        { route: 0, visibility: 6, rest: -5 },
      ),
      pick(
        'Try ' + f.offer,
        backed(s)
          ? friend + ' wrote you a reference. The recruiter actually read it.'
          : '“We work hard and play hard.” The last bus leaves before either ends.',
        { route: 1, rest: 4, visibility: backed(s) ? 8 : 2 },
      ),
      pick(
        'Quit. Start Last Bus.',
        backed(s)
          ? friend + ' offers to help. You own 100% of a company worth ₹0.'
          : 'You are founder, finance, and the entire customer support queue.',
        { route: 2, work: 6, rest: -8, minutes: 120 },
      ),
    ],
  );
}
function negotiate(s) {
  const f = scenario(s.seed),
    friend = nameOf(s.ally);
  const leverage = s.credit || (s.demo && backed(s));
  if (s.route === 0)
    return beat(
      'What if · performance review',
      'Vesper',
      'A promotion, technically.',
      'Title today. Pay next year. Can you train my favourite?',
      leverage ? 'The founder remembers your fix.' : 'The project has someone else’s name on it.',
      [
        pick(
          'Get pay in writing',
          leverage
            ? 'HR finds a 25% raise in the same budget that was “locked”.'
            : 'HR forwards your email to Vesper. His favourite gets the chair.',
          { hike: leverage ? 25 : 0, lead: leverage, rest: -3 },
        ),
        pick(
          'Title only',
          '“Acting Lead” arrives in your signature. You’re still acting on your old salary.',
          { lead: true, hike: 0, minutes: 120, visibility: 9 },
        ),
        pick(
          'Train their pick',
          'Vesper gives them the title. You make it to your friend’s birthday before the cake.',
          { hike: 3, rest: 16, trust: 1 },
        ),
      ],
    );
  if (s.route === 1)
    return beat(
      'What if · ' + f.offer,
      'HR',
      '“What’s your current CTC?”',
      'Our salary is competitive. We can’t say with whom.',
      '12% offer. ' + (leverage ? 'Your work sample made the shortlist.' : 'They want a stronger reference.'),
      [
        pick(
          'Ask for 35% and lead',
          leverage
            ? 'The recruiter calls back. “Approved. Please act surprised.”'
            : 'The offer expires. Nightjar keeps you on the same desk.',
          { hike: leverage ? 35 : 0, lead: leverage, stay: !leverage, rest: -6 },
        ),
        pick(
          'Switch for 12%',
          'You hand in your notice. IT disables your account halfway through “Thank y…”.',
          { hike: 12, rest: 8 },
        ),
        pick(
          'Go remote',
          '8% more money. Two fewer commutes. Your team sends you a petition to stay forever.',
          { hike: 8, trust: 1, rest: 15 },
        ),
      ],
    );
  return beat(
    'What if · Last Bus',
    'Miwl',
    'Our first paying client.',
    'One salary. My landlord wants a stake.',
    'Assets · One spreadsheet. “Definitely profitable”.',
    [
      pick('Split with ' + friend, friend + ' joins as co-founder. You work the first route together.', {
        hike: -50,
        lead: true,
        trust: 2,
        work: 9,
        rest: 8,
      }),
      pick(
        'Sell to ' + f.offer,
        leverage
          ? 'They buy the route and hire you as its director.'
          : 'Due diligence stalls. You drive the first route yourself for free.',
        { hike: leverage ? 40 : -100, lead: leverage, sold: leverage, minutes: 180, rest: -9 },
      ),
      pick('Drive nights', 'A queue forms at the stop. Turns out the night shift really did need that bus.', {
        hike: 0,
        lead: true,
        work: 14,
        minutes: 300,
        rest: -13,
      }),
    ],
  );
}
function finale(s) {
  const friend = nameOf(s.ally);
  return beat(
    'What if · Friday, 6:01 pm',
    s.lead ? 'Pip' : friend,
    s.lead ? 'You’re the boss now.' : 'Your turn to hit Send.',
    'I fixed the booking bug. Can I present it on Monday?',
    'Same coffee stain. This time you have the sticky note.',
    [
      pick('Give them the stage', 'The room applauds. This time the right person hears it.', {
        work: 9,
        trust: s.lead ? 0 : 1,
        kind: true,
        minutes: 45,
        rest: 4,
      }),
      pick(
        'Take the credit',
        '“Humbled to announce…” You stop typing for a second. You sound exactly like him.',
        { visibility: 18, trust: -3, toxic: true, hike: s.hike + 5, rest: -12 },
      ),
      pick(
        'Send it. Log off.',
        'The founder replies “Seen”. You and Mum get ice cream before the shop closes.',
        { rest: 16, kind: true, visibility: 3 },
      ),
    ],
    'mirror',
  );
}
export function scene(s) {
  const f = scenario(s.seed),
    friend = nameOf(s.ally),
    extra = nameOf(other(s.ally));
  switch (s.code.length) {
    case 0:
      return beat(
        'Vesper · Workfeed · 7:30 am',
        'Vesper',
        'Day one. He stole my slide.',
        '“I ' + f.work + '. Couldn’t have done it without me.”  #OneTeam',
        'Peel off his name.',
        [
          pick('“Nice slide, sir. Mine.”', 'The CEO liked it. Unliked it. Liked it again.', {
            visibility: 16,
            rest: -9,
          }),
          pick('Screenshot it', 'New folder “Just in case”. Day one, 7:31 am.', {
            receipt: true,
            work: 5,
            rest: 4,
          }),
          pick('Flatter for access', 'Access granted. “Like it from your personal account too.”', {
            visibility: 7,
            work: 4,
            rest: -3,
          }),
        ],
        'post',
      );
    case 1:
      return beat(
        'Mum · Lunch plans',
        'Miwl',
        'Mum packed two forks.',
        '“In case you make a friend.”',
        'Slide the paratha to a friend.',
        [
          pick('Ren', 'Ren saw you working. “I’ll bring curd.”', { ally: 11, trust: 1, rest: 6 }),
          pick('Rue', 'Rue rode the bus. She saved a photo of ' + f.clue + '.', {
            ally: 0,
            trust: 1,
            work: 5,
          }),
        ],
        'lunch',
      );
    case 2:
      return receipt(s);
    case 3:
      return calendar(s);
    case 4:
      return beat(
        'Byte · Disappearing message',
        'Byte',
        '“Between us, obviously.”',
        'Look what ' + friend + ' said. Forward it before they delete it.',
        'A word’s missing. Get the full chat on record.',
        [
          pick('Forward it', 'Four forwards later, I’m leaving to pursue music.', {
            trust: -2,
            visibility: 12,
            rest: -9,
          }),
          pick('Call ' + friend + ' · 30 min', '“I said NEVER.” Full chat saved. Byte goes offline.', {
            trust: 1,
            work: 5,
            minutes: 30,
            context: true,
          }),
          pick('Get ' + extra + '’s log', extra + ' saved the log. Byte wasn’t even signed in.', {
            peer: 1,
            work: 8,
            rest: -4,
            context: true,
          }),
        ],
        'gossip',
      );
    case 5:
      return beat(
        'Mum · Voice note',
        'Mum',
        'Dinner or “tiny edits”?',
        'Did you make a friend? I need both forks back.',
        'HR attached 46 slides. “EOD pls.”',
        [
          pick('Call Mum', '“Right. Then we’re having two desserts.”', { rest: 22 }),
          pick('Work late', 'Slide 46 has an animated bus. Mum sends a photo of my empty chair.', {
            minutes: 180,
            rest: -16,
            work: 15,
            visibility: 6,
          }),
          pick('Invite ' + friend, '“Can I bring dessert?” Mum wants to know if they’re single.', {
            trust: 1,
            rest: 10,
            minutes: 30,
          }),
        ],
        'phone',
      );
    case 6:
      return beat(
        s.seed < 3 ? 'Private · a bribe' : 'Private · a threat',
        friend,
        'Vesper got to ' + friend + '.',
        s.seed < 3
          ? 'He’ll cover my rent deposit if I say it’s his slide.'
          : 'If I back you, I’m on weekends. I take Dad to dialysis on Saturdays.',
        s.code[4] === '0'
          ? 'You forwarded the rumour. ' + friend + ' remembers.'
          : s.code[3] % 2
            ? 'You covered their call. Will they back you?'
            : 'The founder wants a name. Who goes on record?',
        [
          pick('Protect ' + friend, friend + ' sends a single heart.', {
            trust: 1,
            rest: -5,
            minutes: 60,
          }),
          pick('Show the chat', friend + ' turns their phone face down.', {
            trust: -2,
            visibility: 15,
            rest: -9,
          }),
          pick('I’ll go first', 'I straighten a tie I forgot to wear.', {
            rest: 8,
            visibility: 4,
          }),
        ],
        'pressure',
      );
    case 7: {
      if (s.v === CURRENT) return hearing(s, f, friend);
      const evidence = s.proof || (s.receipt && s.context);
      const live = s.demo || (s.context && backed(s));
      const friendLine = backed(s)
        ? s.ally === 11
          ? '“I saw Miwl fix it. Check the original.”'
          : '“I was on that bus. Miwl did the work.”'
        : '“It was Vesper’s idea.” The mic goes silent.';
      return beat(
        'All-hands · You’re unmuted',
        friend,
        backed(s) ? friend + ' backs you.' : friend + ' sides with Vesper.',
        friendLine,
        (s.proof
          ? 'Original pinned. '
          : s.receipt && s.context
            ? 'Chat matches screenshot. '
            : 'No verified edit. ') + (live ? 'Demo ready.' : 'Demo untested.'),
        [
          pick(
            'Show my evidence',
            evidence
              ? s.proof
                ? '“Miwl, 06:12.” Vesper suddenly has Wi-Fi issues.'
                : 'The founder asks Vesper to share his screen. He can’t.'
              : '“Interesting.” The founder closes the file without scrolling.',
            { credit: evidence, work: evidence ? 12 : 0, visibility: 6 },
          ),
          pick(
            'Run it live',
            live ? f.demo : 'The projector shows my search for “how to mirror projector”.',
            { credit: live, peer: live ? 2 : 1, work: live ? 10 : 2, rest: -6 },
          ),
          pick(
            'Let ' + friend + ' speak',
            backed(s)
              ? friend + ' keeps saying my name until they fix the minutes.'
              : 'The recap thanks Vesper twice. I log off at five.',
            { credit: backed(s), rest: 12, trust: 1 },
          ),
        ],
        'vote',
      );
    }
    case 8:
      return offer(s);
    case 9:
      return negotiate(s);
    case 10:
      return finale(s);
  }
}

// Look up the original choice labels, including the calendar's bitmask.
// The two players share exactly the same state up to the first difference.
export function firstDifference(mine, rival) {
  if (
    mine.seed !== rival.seed ||
    mine.v !== rival.v ||
    mine.code.length !== rival.code.length ||
    !isScored(mine)
  )
    return null;
  const i = [...mine.code].findIndex((value, k) => value !== rival.code[k]);
  if (i < 0) return null;
  const beat = scene(replay(mine.seed, mine.code.slice(0, i), mine.v));
  const label = (value) =>
    beat.tasks
      ? beat.tasks
          .filter((_, j) => value & (1 << j))
          .map(([title]) => title)
          .join(' + ') || 'Keep the slot free'
      : beat.options[Number(value)].title;
  return { turn: i + 1, title: beat.headline, me: label(mine.code[i]), friend: label(rival.code[i]) };
}

export function begin(seed, v = CURRENT) {
  if (![1, CURRENT].includes(v) || !Number.isInteger(seed) || seed < 0 || seed >= CASES) return null;
  return {
    seed,
    v,
    code: '',
    bond: { 0: 0, 11: 0 },
    ally: 11,
    work: 8,
    rest: 68,
    visibility: 10,
    minutes: 0,
    hike: 0,
  };
}
export function answer(s, index) {
  if (!s || !Number.isInteger(index)) return null;
  const choice = scene(s)?.options[index];
  if (!choice) return null;
  const n = { ...s, code: s.code + index, bond: { ...s.bond } };
  for (const flag of [
    'ally',
    'proof',
    'demo',
    'context',
    'receipt',
    'credit',
    'route',
    'lead',
    'hike',
    'stay',
    'sold',
    'toxic',
    'kind',
  ])
    if (choice[flag] !== undefined) n[flag] = choice[flag];
  for (const k of ['work', 'visibility', 'rest', 'minutes']) n[k] += choice[k] || 0;
  n.rest = clip(n.rest);
  n.bond[n.ally] += choice.trust || 0;
  n.bond[other(n.ally)] += choice.peer || 0;
  if (n.code.length === 7) n.betrayed = !backed(n);
  return n;
}
export function replay(seed, code, v = CURRENT) {
  if (typeof code !== 'string' || code.length > FINISH || /[^0-7]/.test(code)) return null;
  let state = begin(seed, v);
  for (const digit of code) state = answer(state, Number(digit));
  return state;
}
export function linkFor(s) {
  if (!isScored(s) || !replay(s.seed, s.code, s.v)) return null;
  return '#survival/v' + s.v + '/' + s.seed + '/' + s.code;
}
export function challenger(hash) {
  const match =
    typeof hash === 'string' && /^#survival\/v([12])\/([0-5])\/([0-7]{8}(?:[0-7]{3})?)$/.exec(hash);
  if (!match || (match[1] === '1' && match[3].length !== FINISH)) return null;
  return replay(Number(match[2]), match[3], Number(match[1]));
}
export const award = (s) => (s?.credit ? 1500 : 0);
export const percent = (x) => (x > 0 ? '+' : '') + x + '%';
export const timeSpent = (t) =>
  t < 60 ? t + ' min' : Math.floor(t / 60) + 'h' + (t % 60 ? ' ' + (t % 60) + 'm' : '');
const isScored = (s) => s?.code?.length === FINISH || (s?.v === CURRENT && s?.code?.length === MORNING);
export const grade = (s) => {
  if (!isScored(s)) return null;
  const friends = Object.values(s.bond).filter((x) => x >= 2).length;
  if (s.code.length === MORNING) {
    // Score the eight actual moves before the optional future. Pay and
    // appraisal rewards enter the comparison only in the longer challenge.
    const score = clip(
      Math.round(
        Math.min(s.work * 0.54, 25) +
          Math.min(9, s.visibility * 0.28) +
          0.24 * s.rest +
          (s.credit ? 22 : 0) +
          (s.betrayed ? 0 : 12) +
          4 * friends,
      ),
    );
    return {
      score,
      friends,
      credit: s.credit ? 'Miwl' : 'Vesper',
      friend: nameOf(s.ally),
      minutes: s.minutes,
      wellbeing: s.rest,
      betrayals: Number(s.betrayed),
      company: 'Nightjar Labs',
      job: 'Day one',
      ...roast(s),
    };
  }
  const pay = Math.max(0, Math.min(20, 10 + s.hike / 4));
  const score = clip(
    Math.round(
      Math.min(20, s.work * 0.35) +
        Math.min(10, s.visibility * 0.3) +
        s.rest * 0.2 +
        pay +
        friends * 5 +
        (s.credit ? 10 : 0) +
        (s.betrayed ? 0 : 4) +
        (s.kind ? 6 : 0),
    ),
  );
  const company =
    s.stay || s.route === 0
      ? 'Nightjar Labs'
      : s.route === 2 && !s.sold
        ? 'Last Bus'
        : scenario(s.seed).offer;
  const job =
    s.route === 2 && !s.sold
      ? s.hike === -100
        ? 'Unpaid founder'
        : s.hike < 0
          ? 'Co-founder'
          : 'Founder'
      : s.sold
        ? 'Director'
        : s.lead
          ? 'Team lead'
          : s.stay || s.route === 0
            ? 'Passed over'
            : 'New hire';
  const title = s.toxic
    ? 'Vesper 2.0'
    : s.route === 2 && !s.sold
      ? 'Bus Stop CEO'
      : s.rest < 40 || s.minutes >= 300
        ? 'Burnout Legend'
        : friends === 2
          ? 'Office Favourite'
          : s.credit && s.proof
            ? 'Receipt Keeper'
            : s.betrayed
              ? 'Lone Owl'
              : s.hike > 20
                ? 'Salary Negotiator'
                : s.rest >= 85
                  ? 'Boundary Boss'
                  : 'Quiet Climber';
  const quote = s.toxic
    ? 'I beat office politics by becoming office politics.'
    : s.route === 2 && !s.sold
      ? 'I quit my job. My new boss is me, and he texts at midnight.'
      : s.betrayed
        ? s.credit
          ? 'I got my name back. My lunch buddy returned the fork.'
          : 'Mum packed two forks. I ate alone.'
        : s.rest < 40 || s.minutes >= 300
          ? 'My out-of-office reply is a cry for help.'
          : s.lead && !s.hike
            ? 'My title got a promotion. My salary sends its regards.'
            : s.credit
              ? s.proof
                ? 'My manager took credit. I took the version history.'
                : 'I got my name on the slide. Mum got both forks back.'
              : s.minutes
                ? 'I gave them my evening. They gave me a meeting about it.'
                : 'I left work on time. HR is still investigating.';
  return {
    score,
    friends,
    company,
    job,
    title,
    quote,
    ...(s.v === CURRENT ? roast(s) : {}),
    hike: s.hike,
    wellbeing: s.rest,
    minutes: s.minutes,
    betrayals: Number(s.betrayed),
    credit: s.credit ? 'Miwl' : 'Vesper',
    friend: nameOf(s.ally),
  };
};

export function dayMemories(s) {
  const file = receipt(s).options[Number(s.code[2])];
  return memories(s, file, cases[s.seed].chair);
}
