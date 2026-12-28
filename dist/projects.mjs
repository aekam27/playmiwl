// Each project plays across three offices. The middle week is a work plan.
// Each option has a scoring key, the action and a consequence for the next meeting.
export const effects = {
  deliver: [2, 0, 0],
  defend: [0, 2, 0],
  share: [1, 1, 0],
  push: [3, -2, 0],
  delay: [-1, 3, 0],
  falsify: [3, -1, 1],
};
const decision = (site, actor, title, quote, ...options) => ({ site, actor, title, quote, options });
const plan = (site, actor, title, quote, tasks, covered, missed) => ({
  site,
  actor,
  title,
  quote,
  tasks,
  covered,
  missed,
});

export const projects = [
  {
    name: 'The invisible shift',
    weeks: [
      decision(
        0,
        'pip',
        'Off the clock',
        'The new time clock signs us out when the last shuttle leaves. We’re still upstairs closing tickets.',
        ['deliver', 'Patch tonight’s clock', 'New hours count again. Last week’s hours are still missing.'],
        [
          'defend',
          'Rebuild the shifts with the crew',
          'The crew found six extra shifts. Finance wants the raw punches.',
        ],
        ['falsify', 'Sign the false timesheets', 'The dashboard is green. Pip kept the real sign-out times.'],
      ),
      plan(
        5,
        'bramble',
        'Six missing shifts',
        'Payroll locks on Friday. Where will you spend four days?',
        ['Fix the time clock', 'Reconcile pay', 'Audit badge logs'],
        'The gate logs prove the team worked late.',
        'Without badge logs, Finance calls the hours voluntary.',
      ),
      decision(
        8,
        'vesper',
        'A convenient exception',
        'I can release the money today. Just make the night crew sign away any future claims.',
        ['falsify', 'Backdate their consent', 'Pip finds his signature on a waiver he never saw.'],
        [
          'deliver',
          'Issue a one-off payroll correction',
          'The six shifts clear tonight. The waiver stays unsigned.',
        ],
        [
          'defend',
          'Get a permanent overtime agreement',
          'The crew gets written protection. Finance needs another pay run.',
        ],
      ),
    ],
  },
  {
    name: 'A bot on the night desk',
    weeks: [
      decision(
        1,
        'byte',
        'Zero open tickets',
        'The new support bot closed every ticket in the queue. It also told a stranded rider to walk home.',
        ['defend', 'Put agents back on the hotline', 'A rider calls back. Three other complaints surface.'],
        [
          'push',
          'Keep the bot and double the quota',
          'The queue shrinks. The night agents stop taking breaks.',
        ],
        ['deliver', 'Route urgent calls to humans', 'Emergencies reach an agent. Refunds are piling up.'],
      ),
      plan(
        2,
        'pip',
        'Teach it to escalate',
        'I found a whole folder of calls marked resolved. We only have one sprint to make this safe.',
        ['Train the classifier', 'Coach agents', 'Replay missed calls'],
        'The replay catches a second stranded rider.',
        'A second rider’s complaint goes straight to the board.',
      ),
      decision(
        3,
        'bramble',
        'The savings slide',
        'Finance wants two fewer agents. How do we explain the bot’s results?',
        ['deliver', 'Show wait times and cap the rollout', 'The pilot survives with a smaller remit.'],
        ['falsify', 'Count abandoned calls as resolved', 'Customer Support contests the report in writing.'],
        ['defend', 'Bring the night agents to the board', 'The team keeps two seats while the launch waits.'],
      ),
    ],
  },
  {
    name: 'The stack ranking',
    weeks: [
      decision(
        6,
        'vesper',
        'One name by lunch',
        'Every team owes me a bottom performer. Put Pip down. His name is already in an incident report.',
        ['falsify', 'Invent a missed deadline', 'Pip requests the release history.'],
        ['defend', 'Ask the team for peer reviews', 'Three colleagues volunteer to explain Pip’s work.'],
        ['deliver', 'Rank work against published goals', 'The release log shows who fixed the outage.'],
      ),
      plan(
        7,
        'bramble',
        'A smaller budget',
        'We can still save a position if we cut the right costs before Finance closes.',
        ['Cancel unused tools', 'Arrange transfers', 'Trace project credit'],
        'Pip’s name is finally on the release.',
        'Vesper claims Pip never shipped anything.',
      ),
      decision(
        11,
        'pip',
        'My badge turned red',
        'My access stopped during lunch. Can you tell me whether I still have a job?',
        ['defend', 'Appeal the ranking in person', 'HR suspends the list pending a fair review.'],
        ['share', 'Move Pip to a funded vacancy', 'Pip keeps his job on another team.'],
        [
          'push',
          'Leave the post vacant to save budget',
          'Finance signs off. Nobody volunteers to cover Pip.',
        ],
      ),
    ],
  },
  {
    name: 'The midnight migration',
    weeks: [
      decision(
        2,
        'byte',
        'Two live checkouts',
        'Both payment systems are live. If we switch now, some riders might get charged twice.',
        [
          'share',
          'Move one route and monitor it',
          'The pilot clears, but a duplicate charge appears in the old queue.',
        ],
        [
          'delay',
          'Freeze the switch and call every rider',
          'Passengers get a warning. The vendor starts billing overtime.',
        ],
        ['falsify', 'Remove duplicate charges from the report', 'The bank’s copy still has both payments.'],
      ),
      plan(
        1,
        'byte',
        'The rollback window',
        'One team, two systems, and a last bus full of people who need their cards to work.',
        ['Patch checkout', 'Staff the hotline', 'Compare bank files'],
        'The bank confirms the exact refund list.',
        'The bank freezes a batch of disputed fares.',
      ),
      decision(
        10,
        'vesper',
        'Who pays the fee?',
        'The processor charges us for refunds. We can bury that fee in next month’s fare.',
        [
          'push',
          'Keep the team all night to avoid fees',
          'Every refund clears. Two engineers request leave.',
        ],
        ['defend', 'Waive all affected fares', 'Riders get home for free. Finance delays the next rollout.'],
        ['deliver', 'Run a targeted refund batch', 'The duplicate charges clear before the morning run.'],
      ),
    ],
  },
  {
    name: 'Borrowed brilliance',
    weeks: [
      decision(
        3,
        'pip',
        'The missing byline',
        'I built the accessible booking screen. The award submission credits Vesper. It closes in an hour.',
        [
          'defend',
          'Pull the submission until it is fair',
          'The design team backs Pip. The judges grant a short extension.',
        ],
        [
          'falsify',
          'Confirm that Vesper built it alone',
          'Vesper gets the spotlight. The commit history says otherwise.',
        ],
        [
          'deliver',
          'Send a working build with the commit log',
          'The judges want a live demo and a list of contributors.',
        ],
      ),
      plan(
        8,
        'pip',
        'Room for one speaker',
        'They gave us one demo slot. We need a build that works for screen reader users.',
        ['Fix keyboard focus', 'Rehearse with Pip', 'Run a rider test'],
        'A rider books a trip unaided on stage.',
        'The live demo stalls at the seat picker.',
      ),
      decision(
        6,
        'vesper',
        'The acceptance speech',
        'The panel wants a name. We can still get a sponsor if you let me collect the award.',
        [
          'deliver',
          'Send the release team’s recorded demo',
          'The sponsor accepts the evidence and funds the release.',
        ],
        ['defend', 'Give Pip the mic', 'Pip reads every contributor’s name before time runs out.'],
        ['falsify', 'Claim you designed it yourself', 'Pip sends the original sketches to the judges.'],
      ),
    ],
  },
  {
    name: 'A city without signal',
    weeks: [
      decision(
        8,
        'byte',
        'The network is down',
        'The morning shuttle is waiting. No signal, no QR tickets, and three hundred people in line.',
        [
          'push',
          'Send the drivers out on split shifts',
          'The queue moves. A second shift is about to miss its break.',
        ],
        [
          'deliver',
          'Switch to offline passes',
          'The first bus leaves. Inspectors need a way to check copies.',
        ],
        ['defend', 'Let passengers board on trust', 'The platform clears. Finance wants a headcount.'],
      ),
      plan(
        0,
        'bramble',
        'The paper route',
        'The backup network won’t be up until Monday. We need a workable weekend service.',
        ['Print route lists', 'Schedule relief', 'Test offline scans'],
        'The offline reader spots reused tickets.',
        'A stack of photocopied passes circulates downtown.',
      ),
      decision(
        9,
        'bramble',
        'A missing day of fares',
        'Our loss estimate lands on the front page tomorrow. Which figure goes in?',
        ['falsify', 'Report a normal day of sales', 'The city auditor asks for the missing receipts.'],
        ['defend', 'Publish the gaps and protect drivers', 'No driver is disciplined for the outage.'],
        ['deliver', 'Reconcile route counts and bank totals', 'The city accepts a revised estimate.'],
      ),
    ],
  },
  {
    name: 'The quiet merger',
    weeks: [
      decision(
        11,
        'vesper',
        'Two teams, one product',
        'The other company has the same app. Their team heard about the merger from a job listing.',
        [
          'share',
          'Agree on a single release plan',
          'Both offices agree on the launch. Half the roles still overlap.',
        ],
        [
          'defend',
          'Guarantee interviews for both teams',
          'People stay for interviews. The launch date is under pressure.',
        ],
        ['falsify', 'Promise jobs already cut from the plan', 'The signed staffing plan leaks before lunch.'],
      ),
      plan(
        6,
        'pip',
        'The handover',
        'The old team is leaving on Friday. Only they know how to run the weekend service.',
        ['Unify the releases', 'Pair both teams', 'Test the fallback'],
        'The merged service survives its first outage.',
        'A forgotten weekend job takes both apps offline.',
      ),
      decision(
        7,
        'bramble',
        'The last invoice',
        'The merger bonus depends on closing this week. The outgoing team still has unused leave.',
        ['defend', 'Ring-fence the leave payments', 'Staff get written guarantees before closing.'],
        ['push', 'Order a weekend handover', 'The deadline holds. Both teams lose another weekend.'],
        [
          'deliver',
          'Pay out leave from the merger budget',
          'The deal closes with a smaller bonus.',
          { share: 0.5, fund: 'Leave payments' },
        ],
      ),
    ],
  },
];

// The board brings these matters directly to the CEO.
export const boardProjects = [
  {
    name: 'The buyout vote',
    weeks: [
      decision(
        11,
        'bramble',
        'The shareholder call',
        'A buyer will double the share price if we close the night routes. The crew is listening, CEO.',
        ['defend', 'Guarantee the night network', 'The union backs you. Two investors threaten to leave.'],
        [
          'deliver',
          'Negotiate a route guarantee into the price',
          'The buyer wants proof the routes can pay for themselves.',
        ],
        ['falsify', 'Hide the closure clause', 'The buyer’s lawyer kept a signed copy.'],
      ),
      plan(
        7,
        'vesper',
        'The price of control',
        'The directors want numbers before the vote. I’d start with the routes nobody sees.',
        ['Model the offer', 'Meet the drivers', 'Price a counterbid'],
        'A cooperative offers to keep every route.',
        'There is just one bidder at the table.',
      ),
      decision(
        9,
        'bramble',
        'Call the vote',
        'The casting vote is yours. What will you tell the board?',
        [
          'deliver',
          'Approve a deal with binding service terms',
          'The buyer accepts the operating conditions.',
        ],
        ['defend', 'Keep the company independent', 'The crew celebrates. The board asks for a savings plan.'],
        ['falsify', 'Record an absent director as voting yes', 'The chair demands a roll call.'],
      ),
    ],
  },
  {
    name: 'The executive bonus',
    weeks: [
      decision(
        5,
        'pip',
        'A bonus bigger than payroll',
        'Your bonus pays for a year of night shifts. The drivers are voting on a strike downstairs.',
        [
          'deliver',
          'Offer a costed shift allowance',
          'Finance agrees to a smaller pool. Drivers want a written formula.',
          { share: 0.5, fund: 'Shift allowance' },
        ],
        ['falsify', 'Hide the bonus in a vendor invoice', 'An accountant forwards the invoice to the union.'],
        [
          'defend',
          'Put your bonus into the wage fund',
          'The drivers pause the strike. They still need a long-term settlement.',
          { share: 1, fund: 'Wage fund' },
        ],
      ),
      plan(
        3,
        'pip',
        'One last negotiation',
        'Both sides gave us until Monday. Nobody believes a handshake will hold.',
        ['Cost the pay deal', 'Hold a staff vote', 'Verify pay bands'],
        'The pay audit exposes an unpaid grade.',
        'A second pay dispute erupts at the depot.',
      ),
      decision(
        0,
        'bramble',
        'The picket line',
        'The buses are parked outside your office. Can you get them moving before the first shift?',
        ['push', 'Use managers as temporary drivers', 'The buses run. The union walks out of talks.'],
        ['defend', 'Join the drivers at the gate', 'The strike ends with a promise of open negotiations.'],
        ['deliver', 'Sign a staged wage agreement', 'The depot accepts a funded increase.'],
      ),
    ],
  },
];
