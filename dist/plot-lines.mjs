// The paper copy is what the group plans to submit. The archive is the
// contemporaneous record. Each discrepancy can be argued from these two alone.
export const schemes = [
  {
    title: 'The empty shuttle',
    claim: 'Our sheet shows no night riders. Miwl made up the numbers.',
    warning: 'They’re passing off a filtered passenger list as the full night shift.',
    whispers: [
      'Leave the night filter off. The sheet looks empty.',
      'Good. Bramble will say Miwl invented those riders.',
    ],
    documents: [
      ['Dispatch · Print 04', 'Route N7 · All shifts', '0 bookings. Request submitted by Miwl.'],
      ['Dispatch · Export 04', 'Route N7 · Day shift only', '12 night riders excluded from this export.'],
    ],
    question: 'What did they hide from Bramble?',
    options: ['The export left out the night shift.', 'They changed the route number.'],
    answer: 0,
    reason: 'Both records say N7. The printout hid the filter that excluded twelve night riders.',
    response: 'I thought nobody would check the export settings.',
  },
  {
    title: 'The missing handover',
    claim: 'His batch came in at 17:16. That’s sixteen minutes late.',
    warning: 'They’re moving the handover time so you take the blame for a delay.',
    whispers: ['Change the time to after the deadline.', 'I’ll sign it. Everyone already thinks he’s late.'],
    documents: [
      ['Handover · Batch 62', 'Deadline 17:00', 'Miwl sent the batch at 17:16. Delivery late.'],
      ['Gateway · Batch 62', 'Deadline 17:00', 'Received from Miwl at 16:42. Processed at 17:16.'],
    ],
    question: 'Which time matters?',
    options: ['The deadline changed after submission.', 'They used processing time as delivery time.'],
    answer: 1,
    reason: 'The gateway had the batch at 16:42. They copied the later processing time into the complaint.',
    response: 'We used the later time. It looked worse on paper.',
  },
  {
    title: 'The stolen fix',
    claim: 'Vesper wrote fix 318. We have his name on the release notes.',
    warning: 'Someone reassigned your patch to Vesper. Check who actually wrote it.',
    whispers: ['Put Vesper in the author field before you print.', 'He approved it. Close enough, right?'],
    documents: [
      ['Release notes · Fix 318', 'Author · Vesper', 'Reviewed by Vesper. Checkout restored.'],
      ['Version history · Fix 318', 'Author · Miwl', 'Approved by Vesper. Checkout restored.'],
    ],
    question: 'What proves who did the work?',
    options: ['Checkout was never restored.', 'The approver replaced the original author.'],
    answer: 1,
    reason: 'Miwl wrote fix 318. Vesper approved it. The release notes credited the same person twice.',
    response: 'Vesper asked for visibility. We gave him the whole fix.',
  },
  {
    title: 'A cropped reply',
    claim: 'Miwl approved a customer rollout. We have his exact reply.',
    warning: 'They cropped a message from you. Look for the line that came before it.',
    whispers: [
      'Just print the part where he says “Go ahead.”',
      'Leave out the bit about testing. Byte can take it from here.',
    ],
    documents: [
      ['Incident log · Message 88', '“Release to customers?”', 'Miwl · “Go ahead.”'],
      ['Team thread · Message 88', '“Test on the sandbox only?”', 'Miwl · “Go ahead.”'],
    ],
    question: 'What did Miwl approve?',
    options: ['Only a test in the sandbox.', 'A rollout to every customer.'],
    answer: 0,
    reason: 'Message 88 approved a sandbox test. They replaced the question and kept Miwl’s reply.',
    response: 'All right, we changed the question. That wasn’t his release approval.',
  },
  {
    title: 'A vote that never happened',
    claim: 'Eight people voted against Miwl. We brought their signatures.',
    warning: 'They’re using an old attendance sheet to make a complaint look unanimous.',
    whispers: [
      'All eight names are on the sheet. Call it unanimous.',
      'I’ll cover the heading before I make a copy.',
    ],
    documents: [
      ['Team resolution · Sheet 21', 'Eight votes against Miwl', 'Eight signatures attached.'],
      [
        'Meeting archive · Sheet 21',
        'Eight people present',
        'Attendance only. Motion withdrawn before voting.',
      ],
    ],
    question: 'What do the signatures prove?',
    options: ['Eight people voted to promote Miwl.', 'They attended the meeting. No vote took place.'],
    answer: 1,
    reason: 'Sheet 21 belongs to the attendance register. The motion never came to a vote.',
    response: 'We passed the attendance sheet around before anyone could object.',
  },
  {
    title: 'The duplicate payout',
    claim: 'Miwl paid the same person twice. Both transfers are right here.',
    warning: 'They’re calling a rejected payroll retry a second payment from your account.',
    whispers: [
      'Keep both rows. Take out the status column.',
      'Two transfers with his initials. Finance will freeze the batch.',
    ],
    documents: [
      ['Payroll summary · Batch 12', 'Miwl · Two payments', 'Transfer A · ₹8,000  /  Transfer B · ₹8,000'],
      ['Bank receipts · Batch 12', 'Net transfer · ₹8,000', 'A settled. B rejected as a duplicate.'],
    ],
    question: 'Which line clears Miwl?',
    options: ['The second transfer was rejected.', 'Both transfers went to different employees.'],
    answer: 0,
    reason: 'The summary hid the status column. Only transfer A ever settled.',
    response: 'We saw the rejection. We just didn’t include it.',
  },
  {
    title: 'The edited scorecard',
    claim: 'Six out of ten. Miwl missed his target. We have the final scorecard.',
    warning: 'The review packet leaves out your recovery work. Look for a second version.',
    whispers: [
      'Use the first draft. It puts him below target.',
      'I’ll label it final before the panel gets here.',
    ],
    documents: [
      ['Team scorecard · Draft 2', 'Final · 6 of 10 checks', 'Recovery work excluded.'],
      [
        'Project archive · Revision 3',
        'Signed · 9 of 10 checks',
        'Three recovery checks approved after Draft 2.',
      ],
    ],
    question: 'What should the panel correct?',
    options: ['The target was lowered to six checks.', 'They submitted an old draft as the final score.'],
    answer: 1,
    reason: 'The target stayed at ten. Revision 3 includes three approved checks their copy left out.',
    response: 'We knew about the revision. The first draft helped our candidate.',
  },
];

export function schemeFor(slot, reviewNo = 1) {
  if (slot === 15) return [6, 4, 1, 2, 3][(reviewNo - 1) % 5];
  return [0, 1, 2, 3, 4, 4, 0, 3, 1, 2, 2, 3, 4, 6, 5][slot];
}

export const stations = [
  { label: 'Print tray', action: 'Take copy', side: 'left', x: -3.2, z: 18.36 },
  { label: 'Archive', action: 'Check log', side: 'right', x: 3.2, z: 18.36 },
];
