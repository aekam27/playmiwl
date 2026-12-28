// A contract is a place in the city. The brief, client and payroll all belong
// to the employer on Miwl's signed offer, even after a reload.
export const firms = [
  {
    name: 'Nightjar Labs',
    tag: 'NJ',
    tint: '#80e9db',
    pitch: 'Your first desk. Your old projects and promotion track stay here.',
  },
  {
    name: 'Orbit Pay',
    tag: 'OP',
    tint: '#90bfff',
    site: 7,
    actor: 'pip',
    client: 'Pip',
    pitch: 'Payments · Fix payday for people who can’t afford a delay.',
  },
  {
    name: 'Loop Transit',
    tag: 'LT',
    tint: '#ffcf81',
    site: 11,
    actor: 'bramble',
    client: 'Bramble',
    pitch: 'Mobility · Get a city home after the last train.',
  },
  {
    name: 'Mint Mile',
    tag: 'MM',
    tint: '#cea6ff',
    site: 8,
    actor: 'byte',
    client: 'Byte',
    pitch: 'Retail tech · Keep the promises your sales team makes.',
  },
  {
    name: 'Last Bus',
    tag: 'LB',
    tint: '#ffb69a',
    site: 10,
    actor: 'pip',
    client: 'Pip',
    pitch: 'Your own startup · Win night routes, hire friends and make payroll.',
  },
];
export const STARTUP = 4;
export const positions = ['Engineering', 'Operations', 'Sales'];
export const pitches = [
  ['Ask for 5%', 0, 'Keep it modest. HR already has the form.'],
  ['Ask for 15%', 2, 'Bring a colleague or proof of delivery.'],
  ['Ask for 25%', 4, 'Make the case for a retention raise.'],
];
export const offers = [
  ['Accept 12%', 0, 'Sign the standard offer.'],
  ['Counter at 25%', 2, 'Pitch the value of your work.'],
  ['Counter at 35%', 4, 'Ask for the top of the band.'],
];
export const rates = [
  [5, 15, 25],
  [12, 25, 35],
];

// Each choice has a delivery value and a cost or benefit to team trust.
// The same work becomes a priced client contract when Miwl owns Last Bus.
const brief = (title, quote, skill, choices) => ({ title, quote, skill, choices });
const pay = [
  brief(
    'The vanishing payslip',
    'We paid the entire company in reward points. Finance says it’s technically a benefit.',
    0,
    [
      ['Roll back before lunch', 'Restore cash first. Audit the cause tomorrow.', 3, 0],
      ['Pair with the payroll team', 'Write the fix together and explain the delay.', 2, 2],
      ['Call it a wellness pilot', 'Legal would like a word.', 0, -2],
    ],
  ),
  brief(
    'Someone else’s bonus',
    'The CEO got a second bonus. His assistant got an email about gratitude.',
    1,
    [
      ['Reconcile every transfer', 'Put the night shift first.', 2, 2],
      ['Quietly fix the VIP accounts', 'The backlog lands on support.', 3, -1],
      ['Wait for a complaint', 'Keep the calendar clear and hope for silence.', 0, 0],
    ],
  ),
  brief('The zero fee launch', 'The banner says zero fees. The code says zero fees before fees.', 2, [
    ['Rewrite the banner', 'Tell the partner what changed.', 2, 2],
    ['Launch and apologise later', 'Win today. Fund refunds tomorrow.', 3, -2],
    ['Delay until next quarter', 'The team gets its weekend back.', 0, 1],
  ]),
];
const transit = [
  brief('The ghost bus', 'Our dashboard says the bus arrived. The people in the rain disagree.', 1, [
    ['Send a relief bus', 'Cover both stops now.', 3, 1],
    ['Interview the riders', 'Map the missing pickup point.', 1, 3],
    ['Close the ticket', 'Mark all passengers as remote.', 0, -2],
  ]),
  brief(
    'A free ride for the board',
    'The directors want a private shuttle. It is currently full of nurses.',
    2,
    [
      ['Give the board a taxi code', 'Keep the night route intact.', 2, 2],
      ['Give the bus to the board', 'The sponsor renews. Riders walk.', 3, -2],
      ['Reschedule the meeting', 'The night crew gets another quiet shift.', 1, 1],
    ],
  ),
  brief(
    'The last connection',
    'A one-minute delay costs people an hour at the interchange. Our app calls it a scenic break.',
    0,
    [
      ['Ship a live connection alert', 'Make dispatch call waiting drivers.', 3, 1],
      ['Test it with the late crew', 'Run a supervised trial.', 2, 2],
      ['Hide the timetable', 'The delay vanishes from the KPI.', 0, -1],
    ],
  ),
];
const shop = [
  brief(
    'Buy one, get a meeting',
    'The app sold a thousand kettles. We own twelve. Sales already ordered a cake.',
    2,
    [
      ['Stop the campaign', 'Call customers and offer real delivery slots.', 2, 2],
      ['Keep taking preorders', 'Support inherits the queue.', 3, -1],
      ['Change the word “in stock”', 'Someone screenshots the old site.', 0, -2],
    ],
  ),
  brief('Returns are up 800%', 'One customer found the refund button. Several thousand followed.', 0, [
    ['Fix the duplicate refund', 'Roll out a tested patch.', 3, 1],
    ['Publish a postmortem', 'The team learns how it broke.', 1, 3],
    ['Remove the button', 'Someone tags the founder.', 0, -2],
  ]),
  brief('The annual surprise sale', 'It happens every year. We have been surprised every year.', 1, [
    ['Staff a proper rota', 'Share weekend cover fairly.', 2, 2],
    ['Ask for one heroic weekend', 'Make everyone stay until close.', 3, -1],
    ['Send a motivational GIF', 'The queue keeps growing.', 0, 0],
  ]),
];
const startup = [
  brief(
    'Our first hospital run',
    'The night shift needs a ride at 2 AM. The hospital wants live tracking and a discount. We have a laptop and a kettle.',
    1,
    [
      ['Share the route with a depot', 'Split the margin and cover every stop.', 2, 2],
      ['Promise door-to-door pickup', 'A bigger contract. A very long night.', 3, -1],
      ['Pilot one ward', 'Learn the route before scaling.', 1, 3],
    ],
  ),
  brief(
    'The double booking',
    'Two factories booked the same minibus. The calendar has suggested a group hug.',
    0,
    [
      ['Build a dispatch queue', 'One route, two timed pickups.', 3, 1],
      ['Refund the smaller client', 'Keep the promise you can fulfil.', 1, 2],
      ['Send both confirmations', 'Hope nobody compares pickup times.', 0, -2],
    ],
  ),
  brief(
    'The first big renewal',
    'A client offers an exclusive contract if we drop the very shift that helped us start.',
    2,
    [
      ['Negotiate shared stops', 'Keep both customers on a common route.', 2, 2],
      ['Take the exclusive deal', 'Cash now. The original riders lose out.', 3, -2],
      ['Keep the original route', 'Grow slowly with the night staff.', 1, 3],
    ],
  ),
  brief(
    'A driver calls in sick',
    'One van down. The client’s annual offsite is, unbelievably, a bus ride away.',
    1,
    [
      ['Hire a backup driver', 'Save the trip and let the driver rest.', 2, 2],
      ['Drive it yourself', 'Land the booking. Everyone else works late.', 3, -1],
      ['Cancel by email', 'The client replies all.', 0, -1],
    ],
  ),
  brief(
    'The investor demo',
    'They want an AI route planner by Friday. We have a map, a pencil and a surprisingly good driver.',
    0,
    [
      ['Build with the drivers', 'Test a route suggestion against real stops.', 3, 1],
      ['Pitch the manual pilot', 'Show the route and report honest numbers.', 2, 2],
      ['Stage the whole demo', 'The investor asks for a second run.', 0, -2],
    ],
  ),
  brief(
    'The name on the cheque',
    'An investor wants only the founder on the launch slide. Vesper would be proud.',
    2,
    [
      ['Credit the whole team', 'Keep your people and negotiate together.', 2, 3],
      ['Take the spotlight', 'Secure the deal at the team’s expense.', 3, -2],
      ['Walk away', 'Keep your independence.', 1, 1],
    ],
  ),
];
export function assignment(firm, week) {
  const book = [null, pay, transit, shop, startup][firm];
  return book[week % book.length];
}
