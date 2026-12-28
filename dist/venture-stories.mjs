// A client buys one additional route beyond the original hospital retainer.
// Each offer sets a service score, weekly fee and one-time setup cost.
const bid = (name, service, weekly, cost = 0) => ({ name, service, weekly, cost });
export const clients = [
  {
    name: 'Harbour General',
    contact: 'Ira · Night supervisor',
    skill: 1,
    target: 4,
    icon: 'health',
    need: 'A guaranteed ride after the last handover',
    quote:
      'Our nurses clock out at 2. Last Tuesday the bus clocked out at 1:59. Who waits for the last nurse?',
    bids: [
      bid('Hold a shared van until handover', 4, 10000),
      bid('Sell reserved seats on the 1:59', 1, 21000),
      bid('Run two shifts with a standby driver', 3, 16000),
    ],
  },
  {
    name: 'Dialtone',
    contact: 'Sam · Support director',
    skill: 0,
    target: 5,
    icon: 'headset',
    need: 'Dispatch that follows a late support call',
    quote:
      'Our agents can’t tell an angry customer to wrap it up because the bus is here. Can you dispatch from our queue?',
    bids: [
      bid('Send a spreadsheet every Monday', 1, 24000),
      bid('Let the floor lead call the van', 5, 12000),
      bid('Connect live call status to dispatch', 4, 20000, 8000),
    ],
  },
  {
    name: 'Quay Airport',
    contact: 'Noor · Ground operations',
    skill: 1,
    target: 7,
    icon: 'flight',
    need: 'Pickups that move with delayed flights',
    quote: 'Flight 406 is always late. The crew shuttle is always on time. You see our problem.',
    bids: [
      bid('Keep a van on standby at arrivals', 6, 26000, 24000),
      bid('Price a five-minute wait per flight', 2, 31000),
      bid('Pool late crews on the next run', 5, 15000),
    ],
  },
  {
    name: 'Keel Studios',
    contact: 'Lou · Producer',
    skill: 2,
    target: 8,
    icon: 'film',
    need: 'One invoice for shoots at six locations',
    quote:
      'We made a film about the future. Our transport budget is still six envelopes of cash. Can you fix that?',
    bids: [
      bid('Offer each crew a separate discount', 2, 36000),
      bid('Give production a single monthly pass', 6, 18000),
      bid('Build one booking desk for the studio', 6, 32000, 35000),
    ],
  },
  {
    name: 'West Pier Union',
    contact: 'Jay · Union rep',
    skill: 2,
    target: 9,
    icon: 'port',
    need: 'A fair fare for every dock worker',
    quote:
      'Executives get door-to-door rides. The loaders walk two kilometres. How much would it cost to put everyone on the same bus?',
    bids: [
      bid('Cross-subsidise one fare for everyone', 6, 22000),
      bid('Put low-floor buses on every shift', 7, 42000, 50000),
      bid('Keep a VIP tariff and add a survey', 2, 49000),
    ],
  },
];

export const rivals = [
  {
    actor: 'vesper',
    voice: 'Vesper',
    tactic: 'Vesper pasted our route into his deck. He even left your cursor in.',
    edge: 2,
  },
  {
    actor: 'pip',
    voice: 'Pip',
    tactic: 'Orbit Pay is offering cashback on every ticket. The refund form takes six weeks.',
    edge: 0,
  },
  {
    actor: 'bramble',
    voice: 'Bramble',
    tactic: 'Bramble sent his dog to guard the depot. He sent a much better bus to the demo.',
    edge: 1,
  },
  {
    actor: 'byte',
    voice: 'Byte',
    tactic: 'Byte says you only have one driver. Apparently he heard it from your other driver.',
    edge: 2,
  },
];

export const rounds = [
  {
    name: 'Seed',
    fund: 'Perch Capital',
    actor: 'bramble',
    site: 4,
    weeks: 1,
    clients: 1,
    rep: 0,
    target: 4,
    offers: [80000, 140000],
    questions: [
      {
        title: 'One slide. No buzzwords.',
        quote: 'I’ve seen 40 decks this week. Tell me why someone actually pays for your bus.',
        answers: [
          ['Show the signed routes', 'Walk through the recurring invoices.', 2],
          ['Call it AI for roads', 'The AI is currently a very tired owl.', -1],
          ['Tell the story of the last nurse', 'Show the problem through a rider’s eyes.', 1],
        ],
      },
      {
        title: 'Where will the first cheque go?',
        quote: 'My dog has a nicer chair than your dispatcher. What are you spending on first?',
        answers: [
          ['Hire a head of vision', 'Mostly to stare out of windows.', -1],
          ['Buy cover for late pickups', 'Price the backup shift against a new route.', 2],
          ['Give the team better equipment', 'Replace the laptop that runs dispatch.', 1],
        ],
      },
    ],
  },
  {
    name: 'Series A',
    fund: 'Meridian Ventures',
    actor: 'byte',
    site: 3,
    weeks: 3,
    clients: 3,
    rep: 2,
    target: 5,
    offers: [140000, 220000],
    questions: [
      {
        title: 'Can a rival copy this?',
        quote: 'Your old company has our number too. Why can’t they take every client back tomorrow?',
        answers: [
          ['Promise a price war', 'Keep cutting fares until someone blinks.', -1],
          ['Bring the shift schedules', 'Show how one van can cover three clients.', 2],
          ['Open the renewal log', 'Explain how you respond when a trip goes wrong.', 1],
        ],
      },
      {
        title: 'Show us the real numbers',
        quote: 'Did you count your own staff as passengers? My analyst has a very inconvenient calculator.',
        answers: [
          ['Reconcile the bank deposits', 'Separate paid routes from demo rides.', 2],
          ['Present app downloads', 'Include every time Mum reinstalled it.', -1],
          ['Share a customer reference', 'Let a buyer explain what they renewed.', 1],
        ],
      },
    ],
  },
];

// After closing, these operating decisions take place at the acquired HQ.
export const integration = [
  {
    title: 'My old badge works again',
    skill: 1,
    quote: 'Security gave me my old visitor pass. This time they need my signature on the building lease.',
    choices: [
      ['Keep both dispatch teams', 'Pair the two night managers for a month.', 2, 3],
      ['Merge the rosters tonight', 'One schedule. A hundred missed calls.', 3, -2],
      ['Visit the night shift first', 'Learn which stops the official map missed.', 1, 3],
    ],
  },
  {
    title: 'Two pay bands, one desk',
    skill: 2,
    quote:
      'My old teammate just found out the person sitting next to her gets twice the salary. Her job is to train him.',
    choices: [
      ['Publish common pay bands', 'Bring both teams onto a single ladder.', 2, 2],
      ['Call it a retention strategy', 'Finance celebrates. The group chat explodes.', 3, -2],
      ['Open a confidential review', 'Let staff appeal before the next payroll.', 1, 2],
    ],
  },
  {
    title: 'The migration window',
    skill: 0,
    quote:
      'The old app has a million bookings. The new one has a button labelled “Import everything”. It has never been pressed.',
    choices: [
      ['Test one depot first', 'Keep a rollback ready for the night crew.', 3, 2],
      ['Press it before the demo', 'Send a prayer to the server room.', 1, -2],
      ['Keep both apps for a week', 'Buy time for a careful migration.', 2, 1],
    ],
  },
  {
    title: 'The first joint appraisal',
    skill: 1,
    quote:
      'Two senior managers want the credit for a route a junior analyst saved. This feels oddly familiar.',
    choices: [
      ['Bring the analyst into the room', 'Give them the mic and the route bonus.', 2, 3],
      ['Put my name on the slide', 'Win a very familiar round of applause.', 3, -2],
      ['Check the original handover', 'Publish the names of everyone who helped.', 2, 2],
    ],
  },
];
