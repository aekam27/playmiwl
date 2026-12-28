// The payroll witnesses remember the same conversations as the rest of the office.
export const careerTalk = [
  {
    question: 'I can check the overtime sheets. Will I have to cover the phones as well?',
    answers: ['Ask Dev to cover calls', 'Put both jobs on the rota'],
    follow: ['Could you put that in writing?', 'There’s no time to do both. Can I hand one off?'],
    replies: ['Send the team a clear handover', 'Tell them to sort it out'],
    ending: ['Now I can double-check a payslip for you.', 'I’ll work to the rota. That’s all I can promise.'],
  },
  {
    question: 'Everyone says the late shift is voluntary. Why are the same people always on it?',
    answers: ['Look at the last four rotas', 'Tell them it builds character'],
    follow: [
      'It’s three weekends in a row. Is that fair?',
      'My family thinks I live here. Can you cover a shift?',
    ],
    replies: ['Arrange relief and share the shift', 'Make it a condition of promotion'],
    ending: ['I found someone to cover. The team can breathe.', 'Next time I’m going straight to HR.'],
  },
  {
    question: 'There’s only room for one signature on the release. Who gets credit for the checks?',
    answers: ['Attach the full roster', 'Leave everyone else off'],
    follow: [
      'Can you show who checked which work?',
      'Pip is on probation. Can you at least credit his tests?',
    ],
    replies: ['Put the original register on file', 'Keep it between us'],
    ending: ['I’ll give Finance an unedited copy.', 'That’s what Vesper used to say.'],
  },
  {
    question: 'I saw Vesper approve the hold. If I tell you, will my name show up in the team chat?',
    answers: ['Offer a confidential statement', 'Ask for a public accusation'],
    follow: ['Can we go to Legal together?', 'I’m afraid he’ll cancel my shifts.'],
    replies: ['Arrange a private appointment', 'Forward the message to Byte'],
    ending: ['You can count on my statement.', 'So much for confidentiality.'],
  },
  {
    question: 'Byte asked me to delete the original batch receipt. Where should I send it?',
    answers: ['Keep the original with Legal', 'Give Byte the only copy'],
    follow: ['He’ll ask who signed it.', 'Then who can verify the timestamp?'],
    replies: ['Log the signer and time with Legal', 'Just save a screenshot'],
    ending: ['The original receipt is safe.', 'A screenshot won’t hold up.'],
  },
  {
    question: 'Vesper booked a private meeting before your hearing. He wants to preview the evidence.',
    answers: ['Ask for an independent clerk', 'Give him the originals'],
    follow: ['Shall we seal the copies?', 'What if he edits them again?'],
    replies: ['File an untouched copy with Legal', 'Leave the folder with Vesper'],
    ending: ['The evidence is sealed. I’ll stand by it.', 'I hope you kept a backup.'],
  },
];
