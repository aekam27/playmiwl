// The first two lines are addressed to another passenger. Only the third
// asks the driver. Each ending has a reply from both people and an office scene.
export const exchanges = {
  demo: (a, b) => ({
    title: 'One slot on stage',
    lines: [
      `${b}, let Pip demo the fix. Vesper already promised him the slot.`,
      `He promised me too, ${a}. I was up till three fixing it.`,
      'Pip’s review is tomorrow. Miwl, who gets the mic?',
    ],
    sides: ['Keep the promise to Pip.', 'Give the mic to whoever fixed it.'],
    replies: [
      ['I’ll tell Pip to bring his laptop.', 'Fine. He can take the questions, too.'],
      ['I’ll be the one breaking it to Pip, then.', 'Thank you. I’ll show them the failed build first.'],
      ['Wait. Can Pip show the bug?', 'And I’ll fix it live. That might actually work.'],
    ],
    office: [
      `${a} puts Pip on stage. ${b} refuses to brief him.`,
      `${b} runs the demo. ${a} takes Pip’s complaint to Vesper.`,
      `${a} cues Pip and ${b} fixes the bug live. They split the applause.`,
    ],
  }),
  rota: (a, b) => ({
    title: 'The Sunday shift',
    lines: [
      `${b}, don’t post that rota. The new hire asked to swap Sundays.`,
      `With me, again? ${a}, that’s the founder’s nephew.`,
      'His mum’s in hospital. Miwl, what’s fair here?',
    ],
    sides: ['Keep the swap private.', 'Put every swap on the rota.'],
    replies: [
      ['I’ll keep his family out of it.', 'Convenient. Who keeps my Sunday free?'],
      ['He’ll never ask for help again.', 'I’ll show the hours. No names.'],
      ['I can take this Sunday.', 'I’ll take the next one. Let’s go tell him.'],
    ],
    office: [
      `${a} leaves the swap off the rota. ${b} asks HR to check it.`,
      `${b} shares the hours. ${a} asks to move teams.`,
      `${a} and ${b} put their names down for alternate Sundays.`,
    ],
  }),
  outage: (a, b) => ({
    title: 'Six missing minutes',
    lines: [
      `${b}, give Byte till lunch to explain that gap in the logs.`,
      `You said that yesterday, ${a}. Six minutes just vanished.`,
      'A bad clock can do that. Miwl, do we escalate?',
    ],
    sides: ['Check the server clock first.', 'Call the incident lead now.'],
    replies: [
      ['Give me ten minutes with the backup.', 'I’m keeping a copy somewhere safe.'],
      ['You’re putting my name on a hunch.', 'I’ll open the incident. Stay on the call?'],
      ['Still waiting on that clock check.', 'And I’m still waiting for the truth.'],
    ],
    quietTension: true,
    office: [
      `${a} checks the backup while ${b} files a separate report.`,
      `${b} calls the incident lead. ${a} disputes the timeline.`,
      `${a} and ${b} bring two different timelines to the review.`,
    ],
  }),
  ratings: (a, b) => ({
    title: 'The leaked ratings',
    lines: [
      `${b}, close that sheet. Those ratings were sent to us by mistake.`,
      `Look at yours, ${a}. Vesper cut it after you asked about pay.`,
      'If we use this, someone gets fired. Miwl?',
    ],
    sides: ['Delete it and warn HR.', 'Challenge the change with evidence.'],
    replies: [
      ['I’ll ask HR to recall the email.', 'So he gets away with it again.'],
      ['I wish you’d let me decide that.', 'I’ll black out everyone else’s scores.'],
      ['I could ask for my own review notes.', 'I’ll come with you. No spreadsheet needed.'],
    ],
    office: [
      `${a} gets the email recalled. ${b} stops sharing leads with ${a}.`,
      `${b} contests the rating. ${a} refuses to sign the appeal.`,
      `${b} goes with ${a} to get the original review notes.`,
    ],
  }),
  dinner: (a, b) => ({
    title: 'The empty chair',
    lines: [
      `${b}, the founder saved you a seat. Go pitch that idea.`,
      `Our idea, ${a}. Why did he only invite me?`,
      'There’s one chair. Miwl, should we take it?',
    ],
    sides: ['Take the seat. Pitch for both.', 'Ask for a second chair.'],
    replies: [
      ['One of us gets in. That’s a start.', 'Better hope they remember both names.'],
      ['He could give our slot to Vesper.', 'I’ll pull up a chair myself.'],
      ['Maybe we send him the pitch now?', 'Two names at the top. Done.'],
    ],
    office: [
      `${b} gets the follow-up meeting. ${a} wants to know why the invite never came.`,
      `${b} insists on two seats. ${a} blames the delay on ${b}.`,
      `${a} and ${b} present a joint proposal with both names on it.`,
    ],
  }),
  karaoke: (a, b) => ({
    title: 'Karaoke strategy',
    calm: true,
    lines: [
      `${b}, Vesper signed us up for a duet. Again.`,
      `Relax, ${a}. I’ve got the quarterly numbers set to music.`,
      'He knows one chord. Miwl, pick our song.',
    ],
    sides: ['Do a love song to the printer.', 'Sing the quarterly numbers.'],
    replies: [
      ['“I gave you paper, you gave me pain…”', 'That’s going on my out-of-office.'],
      ['I’ll do the harmony.', 'Everyone sing the losses in brackets!'],
      ['Shall we just hum?', 'Great. Our first fully redacted performance.'],
    ],
    office: [
      `${a} and ${b} serenade the jammed printer. Even Finance joins in.`,
      `${b} sings the forecast and ${a} takes the high notes.`,
      `${a} and ${b} hum their way through Vesper’s team warm-up.`,
    ],
  }),
  kettle: (a, b) => ({
    title: 'Chai with the boss',
    calm: true,
    lines: [
      `${b}, the founder finally asked what I do here.`,
      `Please tell me you said “your job”, ${a}.`,
      'I made him chai. Miwl, what do I say next time?',
    ],
    sides: ['Walk him through your work.', 'Ask if he’s hiring a CEO.'],
    replies: [
      ['I’ll bring the prototype.', 'I’ll make the chai this time.'],
      ['You two are trouble.', 'And I’ll film the interview.'],
      ['I’ll ask what he does here.', 'Save me a seat for that conversation.'],
    ],
    office: [
      `${a} shows the founder the prototype. ${b} backs up the numbers.`,
      `${b} prints a CEO badge for ${a}. They take turns wearing it.`,
      `${a} and ${b} get the founder to spend a shift on support.`,
    ],
  }),
  patch: (a, b) => ({
    title: 'Clearing the air',
    lines: [
      `${b}, I’m sorry. I shouldn’t have used Miwl to win that argument.`,
      `Then tell the team that, ${a}. They heard one side.`,
      'Can we sort this out here, Miwl?',
    ],
    sides: ['An apology here is enough.', 'Set the record straight at work.'],
    replies: [
      ['I was hoping you’d say that.', 'Two votes to one. Again.'],
      ['I’ll do it. Don’t make me regret this.', 'Good. I’ll be there to hear it.'],
      ['I’ll tell them we both got it wrong.', 'Let’s tell them together.'],
    ],
    office: [
      `${b} refuses to pair with ${a} until the team hears an apology.`,
      `${a} corrects the story. ${b} asks for a fresh start.`,
      `${a} and ${b} clear the air together and take the same shift.`,
    ],
    repair: true,
  }),
  buddy: (a, b) => ({
    title: 'A favour between friends',
    calm: true,
    lines: [
      `${b}, you covered my last two late shifts. I owe you.`,
      `Teach me that deployment trick, ${a}. Then we’re even.`,
      'Miwl, how do we sneak training past Bramble?',
    ],
    sides: ['Book a quiet hour after lunch.', 'Make it a team workshop.'],
    replies: [
      ['I’ll reserve the little room.', 'I’ll bring the broken build.'],
      ['I’ll make a cheat sheet.', 'I know three interns who’d love this.'],
      ['Pair up on the next deploy?', 'Perfect. I’ll drive the keyboard.'],
    ],
    office: [
      `${a} helps ${b} ship a first solo release.`,
      `${a} and ${b} run a workshop for the interns.`,
      `${a} and ${b} ship the new build together.`,
    ],
  }),
};
