// Each exchange has two decisions. The second question remembers the first
// answer. We alternate left and right in the UI independently of trust.
export const conversations = [
  {
    question: 'I waited forty minutes for the shuttle. Can you prove I was there without using my name?',
    answers: ['Show just the queue count', 'Put your name in the report'],
    follow: [
      'Thanks. My badge number is still in the photo.',
      'I could lose a shift over this. Can you pull the photo?',
    ],
    replies: ['Hide the badge and resend', 'Leave it for the directors'],
    ending: [
      'Now I can show the others how to do it safely.',
      'That photo is already in the managers’ chat.',
    ],
  },
  {
    question: 'I found two versions of the same rota. Bramble wants the shorter one on his desk.',
    answers: ['Compare the shifts together', 'Give him the short one'],
    follow: [
      'Three people disappeared from the night shift. Who tells them?',
      'Those missing shifts are my team’s overtime.',
    ],
    replies: ['Take it to payroll with you', 'Let your team chase it'],
    ending: [
      'Payroll just put our hours back. I owe you one.',
      'We worked those hours, Miwl. I won’t forget this.',
    ],
  },
  {
    question: 'Byte says I deleted a ticket. All I did was move it to the night queue.',
    answers: ['Check the edit history', 'Close it as your mistake'],
    follow: [
      'The log backs me up. Can you tell the team?',
      'My manager already saw that. Can you correct the record?',
    ],
    replies: ['Send the log to the team', 'Let the blame stick'],
    ending: ['Someone finally read the whole thread.', 'So much for hearing my side.'],
  },
  {
    question: 'My last bus leaves in ten minutes. Vesper just added another rehearsal.',
    answers: ['Cover your part tonight', 'Tell Vesper you’re leaving'],
    follow: [
      'I left notes in the deck. Can I still present tomorrow?',
      'He’s already given you my slides. Can we split them?',
    ],
    replies: ['Keep your slot on the agenda', 'Take the whole presentation'],
    ending: ['See you at the front of the room tomorrow.', 'Enjoy the applause for my work.'],
  },
  {
    question: 'Everyone’s forwarding that clip of Pip freezing on a call. Have you seen it?',
    answers: ['Ask them to take it down', 'Send it to my group too'],
    follow: [
      'He’s hiding in the stairwell. Want to check on him?',
      'Pip saw the laughing faces. What do we tell him?',
    ],
    replies: ['Go and talk to Pip', 'Tell him to toughen up'],
    ending: ['He’s coming back to his desk. Thanks for going first.', 'That could’ve been any of us, Miwl.'],
  },
  {
    question: 'My badge failed at the door. Bramble thinks I was late again.',
    answers: ['Vouch for your arrival', 'Mark you late anyway'],
    follow: [
      'Reception has the entry time. Can we get it in writing?',
      'The badge reader was down. Will you check the desk log?',
    ],
    replies: ['File a correction together', 'Leave it on your record'],
    ending: ['The warning is gone. I can breathe again.', 'One more warning and I lose the night shift.'],
  },
  {
    question: 'The directors want a single name on our cost estimate. We both did the sums.',
    answers: ['Ask them to credit the team', 'Use my name alone'],
    follow: ['They want one person to answer questions too.', 'Then why am I fielding every hard question?'],
    replies: ['Split the questions with you', 'Send all the questions your way'],
    ending: [
      'Good. I’ll bring the receipts, you do the figures.',
      'All the risk and none of the credit. Got it.',
    ],
  },
  {
    question: 'I sent a draft to the wrong group. Can we fix it before the morning briefing?',
    answers: ['Recall it with you', 'Show Byte the mistake'],
    follow: ['Two people opened it. What should I say?', 'Now Byte wants a name for his incident report.'],
    replies: ['Explain how we fixed it', 'Pin the whole thing on you'],
    ending: ['I’ll double-check the list next time. Thank you.', 'I should’ve handled it alone.'],
  },
  {
    question: 'My trainee spotted a double charge. The manager wants it written off quietly.',
    answers: ['Keep the trainee’s evidence', 'Delete the note'],
    follow: [
      'The rider is still waiting for a refund.',
      'I kept a copy. We can still get the rider’s money back.',
    ],
    replies: ['Help request the refund', 'Let the rider pay twice'],
    ending: ['Refund approved. The trainee is beaming.', 'I’ll find someone else to help our riders.'],
  },
  {
    question: 'I need to swap a shift to collect my kid. Nobody wants to ask Bramble.',
    answers: ['Offer a shift swap', 'Flag you as unavailable'],
    follow: ['Can we change it before payroll runs?', 'That could cost me a day’s pay. Can you amend it?'],
    replies: ['Walk it over to payroll', 'Let payroll dock the day'],
    ending: ['I’ll return the favour when you need it.', 'I needed a hand, Miwl. Just this once.'],
  },
  {
    question: 'My name vanished from the launch notes. Vesper says the list is final.',
    answers: ['Look up the first draft', 'Sign off on the list'],
    follow: [
      'There I am, just under Pip. Will you say something?',
      'I wrote the original. Will you stand by that?',
    ],
    replies: ['Restore the missing credit', 'Give Vesper the credit'],
    ending: [
      'My mum just saw my name on the screen!',
      'Next time Vesper asks about you, I’ll remember that.',
    ],
  },
  {
    question: 'Someone put taxi fares under my login. I take the bus, Miwl.',
    answers: ['Compare the receipt times', 'Forward the accusation'],
    follow: [
      'I was logged out by then. Can we clear this up?',
      'My account is frozen. The receipts have the real times.',
    ],
    replies: ['Get the charges reversed', 'Stay out of it'],
    ending: ['They unlocked my account. I can finish my shift.', 'I’ll be here all night explaining this.'],
  },
];

// [spoken line, consequence] for each side of the room, by mission.
export const testimony = [
  [
    ['I saw the queue too. Miwl, use our reserve tank.', 'One extra second of turbo'],
    ['Bramble, I sent you Miwl’s route. Take the shortcut.', 'Bramble drives faster'],
  ],
  [
    ['Miwl didn’t break it. I saved a boost for the bike.', 'One extra second of turbo'],
    ['Byte, Miwl is heading to the vault. Take the service road.', 'Byte rides faster'],
  ],
  [
    ['I saw Miwl test it with Pip. I’ll vouch for them.', 'Cover for one mistake'],
    ['Vesper, I queued the post about Miwl. Say when.', 'The rumour spreads sooner'],
  ],
  [
    ['I ride that bus. Put my name on Miwl’s petition.', 'One more signature'],
    ['Byte, I found Miwl’s relay. Cut the signal.', 'Fly closer to each ring'],
  ],
  [
    ['Let Miwl finish. I brought the original time sheet.', '0.8 s more per claim'],
    ['Byte, challenge the clock while Miwl is speaking.', '0.5 s less per claim'],
  ],
  [
    ['I counted twelve too. Let me give the board my copy.', 'A witness at the vote'],
    ['Bramble, I told the directors that Miwl made up the queue.', 'The board hears a false count'],
  ],
  [
    ['Miwl has the signed sheet. Get the car ready!', 'One extra second of turbo'],
    ['Bramble, Miwl is coming. Beat him back to the board.', 'Bramble drives faster'],
  ],
  [
    ['I worked with Pip. Let’s check the error graph first.', 'A witness for the report'],
    ['Byte, I told the team Pip broke checkout.', 'The accusation spreads'],
  ],
  [
    ['The spike starts at 5:54. I’ll prep the bike.', 'One extra second of turbo'],
    ['Byte, I sent you the route to the archive.', 'Byte rides faster'],
  ],
  [
    ['I saw the switch go live before Pip’s change.', 'A witness for Pip'],
    ['Vesper, I’ve got everyone blaming Pip.', 'You need proof to clear Pip'],
  ],
  [
    ['I have the original slides with both names.', 'A witness to authorship'],
    ['Vesper, I told the client this was your idea.', 'Your credit is in doubt'],
  ],
  [
    ['I tested the app offline. Let me relay a copy.', 'One relay covered'],
    ['Byte, weaken the uplink before the demo.', 'Fly closer to the relays'],
  ],
  [
    ['I watched Miwl and Pip build this together.', 'A witness for the demo'],
    ['Vesper, I told the directors you built it.', 'You need proof of authorship'],
  ],
];

export const reactions = [
  ['You protected Pip’s identity.', 'You told the room who was there.'],
  ['You challenged Byte in public.', 'You kept the timestamp private.'],
  ['You put Pip’s name back.', 'You let Vesper take the credit.'],
  ['You heard Pip out.', 'You reported the rumour.'],
  ['You used the evidence.', 'You asked Dispatch for more time.'],
];
