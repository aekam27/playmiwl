// The verdict is a callback, not a random personality roll. Start with a
// specific move the player made, then let the result supply the punchline.
const say = (title, quote, stamp) => ({ title, quote, stamp });
const name = (s) => (s.ally === 11 ? 'Ren' : 'Rue');

function future(s) {
  const friend = name(s);
  const ending = Number(s.code[10]);
  const punch = (title, credited, left, seal) => say(title, ending === 0 ? credited : left, seal);
  if (s.toxic) {
    const lines = [
      'I swore I’d never be my boss. Then they let me edit the slide.',
      'I changed companies. The office villain came with me. It’s me.',
      'I founded a company to escape Vesper. Guess who I turned into?',
    ];
    return say('Vesper 2.0', lines[s.stay ? 0 : s.route], 'Circle of life');
  }
  if (s.route === 2) {
    if (s.sold)
      return punch(
        'Exit Interview',
        'I sold the company. Pip still got the mic.',
        'I sold the business. I kept my evening.',
        'Deal closed',
      );
    if (s.hike === -100)
      return punch(
        'Unpaid CEO',
        'I gave Pip the spotlight. It’s all I can afford.',
        'My startup pays in exposure. I went out for ice cream.',
        'Payday pending',
      );
    if (s.hike === -50)
      return punch(
        'Co-founder',
        friend + ' got half my salary. Pip got the applause.',
        'I split my pay with ' + friend + '. Mum still paid for dessert.',
        'Split the bill',
      );
    return punch(
      'Bus Stop CEO',
      'I gave Pip the stage. I’m on the night bus. Driving it.',
      'I quit to escape my boss. My new boss texts at 2 am. It’s me.',
      'Self-employed',
    );
  }
  if (s.route === 1) {
    if (s.stay)
      return punch(
        'Flight Risk',
        'I asked for 35%. I got my old chair and another meeting.',
        'My offer expired. So did my willingness to stay late.',
        'Still here',
      );
    if (s.hike === 8)
      return punch(
        'Remote Royalty',
        'I got 8% and a commute from my bed to my desk.',
        'I gained 8% and two hours. Mum booked both.',
        'Camera off',
      );
    if (s.hike === 12)
      return punch(
        'New Joiner',
        'Up 12%. My old laptop logged out before I could say bye.',
        'I left for 12% more. Mostly I left at six.',
        'Access revoked',
      );
    return punch(
      'Salary Shark',
      'They found 35% in the budget. I found the unmute button for Pip.',
      'I got 35% more. I still left before the cake melted.',
      'Offer signed',
    );
  }
  if (s.hike === 25)
    return punch(
      'Paper Trail',
      'Got my 25% in writing. Put Pip’s name in writing too.',
      'I got the raise. Mum got the first scoop.',
      'Signed copy',
    );
  if (s.lead)
    return punch(
      'Title Inflation',
      'My title got promoted. My salary is still on probation.',
      '“Acting Lead.” At six I stopped acting.',
      'Budget frozen',
    );
  if (s.hike === 3)
    return punch(
      'The Trainer',
      'I trained my new boss. My 3% raise is still in training.',
      'I took the 3%. At least I got a corner piece of cake.',
      'Knowledge transfer',
    );
  return punch(
    'Acting Adult',
    'I missed the promotion. I still gave the right person credit.',
    'Vesper’s favourite got the chair. I got two scoops.',
    'No hard feelings',
  );
}

export function roast(s) {
  if (s.code.length === 11) return future(s);
  const f = name(s);
  const [reply, , , calendar, chat, dinner, pressure, finale] = s.code;
  const backed = !s.betrayed;
  const won = !!s.credit;
  const seal = ['Mic was on', 'Screenshotted', 'Top fan'][reply];
  const time = s.minutes >= 180 ? 'Still online' : s.minutes ? 'After hours' : 'Logged off';
  if (calendar === '7' && backed && dinner !== '1')
    return say(
      'Calendar Victim',
      'I worked overtime to attend a meeting about work-life balance.',
      'Mandatory fun',
    );
  if (!backed && chat === '0') {
    if (pressure === '1')
      return say(
        'Office Radio',
        won
          ? 'I got the credit. My private chat got a wider audience.'
          : 'I forwarded one rumour. Now I’m the source.',
        'Forwarded',
      );
    if (finale === '2')
      return say(
        'Hot Mic',
        'I forwarded the rumour. ' + f + ' forwarded my call to voicemail.',
        'Left on read',
      );
    if (dinner === '2')
      return say('Awkward Plus-One', 'I invited ' + f + ' to dinner. I’d already served the gossip.', time);
    if (reply === '2')
      return say(
        'Top Fan',
        won
          ? 'Flattered my boss. Lost ' + f + '. Won the slide. Quite a morning.'
          : 'I buttered up my boss. ' + f + ' saw right through the toast.',
        seal,
      );
    return say(
      'Gossip Intern',
      won
        ? 'My name is on the slide and all over the group chat.'
        : 'I shared the rumour. ' + f + ' stopped sharing lunch.',
      seal,
    );
  }
  if (!backed && pressure === '1') {
    if (dinner === '1')
      return say('Night Shift', 'I worked on 46 slides. ' + f + ' only remembered the chat I showed.', time);
    if (calendar & 1)
      return say(
        'Cover Story',
        'I covered for ' + f + '. Then I put our chat on a projector.',
        'Trust issues',
      );
    if (finale === '2')
      return say('Dead Air', 'I shared our chat. ' + f + ' shared a long, meaningful silence.', 'Mic off');
    if (won) return say('Lone Owl', 'Got my name on the slide. ' + f + ' gave me back the fork.', seal);
    return say(
      'Team Player',
      'Mum packed two forks. My work bestie used one to stab me in the back.',
      'Trust issues',
    );
  }
  if (!backed) {
    if (won)
      return say(
        'Solo Act',
        'I came with ' + f + '. I won with a ' + (finale === '1' ? 'demo.' : 'paper trail.'),
        seal,
      );
    if (dinner === '0')
      return say('Mum’s Favourite', f + ' switched sides. Mum asked if I wanted seconds.', time);
    return say('Table for One', f + ' left me on read. Mum still wants the second fork back.', seal);
  }
  if (dinner === '1') {
    if (calendar & 4)
      return say('Burnout Legend', 'I RSVP’d yes to fun. Slide 46 and I had a lovely evening.', seal);
    if (finale === '1')
      return say(
        'Demo After Dark',
        won
          ? 'My demo worked. The sun and I missed each other again.'
          : 'I worked late. My demo left on time.',
        time,
      );
    if (won) return say('EOD Survivor', 'I got the credit. Mum sent a photo of my empty chair.', seal);
    return say('Overtime Donor', 'I made 46 edits. Vesper made one. His name.', time);
  }
  if (finale === '2') {
    if (!won)
      return say('Wrong Witness', f + ' had my back. Unfortunately, ' + f + ' wasn’t there.', 'Almost');
    if (calendar & 1)
      return say('Call Swap', 'I covered one call for ' + f + '. ' + f + ' saved my whole career.', time);
    if (dinner === '2')
      return say('Dinner Diplomacy', f + ' said my name three times. Mum asked if we’re dating.', seal);
    return say('Lunch Lobbyist', 'I gave ' + f + ' a paratha. Best investment of my career.', 'Two forks');
  }
  if (finale === '1') {
    if (won && !s.demo)
      return say('Freestyle Demo', 'Zero rehearsal. One working demo. Nobody touch anything.', seal);
    if (won && chat === '1')
      return say('Tech Support', 'I called ' + f + '. The demo worked. I’m calling before every demo.', time);
    if (won) return say('Demo Survivor', 'The live demo worked. Nobody was more surprised than me.', seal);
    if (s.seed === 4 && chat !== '1')
      return say('Permission Denied', 'My demo had everything. Except consent.', 'Legal says hi');
    if (s.seed === 3 && chat !== '2')
      return say('Backup Plan', 'IT rolled back the server. Can they do my morning next?', seal);
    return s.demo
      ? say('Demo Victim', 'I rehearsed the demo. I forgot to rehearse “Access denied”.', time)
      : say('Loading…', 'I clicked Go Live. My career started buffering.', seal);
  }
  if (!won) {
    if (!s.proof && !s.receipt) return say('Crop Expert', 'My evidence had everything except my name.', seal);
    if (calendar === '0')
      return say('Boundary Boss', 'Vesper took the credit. I took my tea while it was hot.', time);
    return say(
      'Quiet Climber',
      f +
        ' backed me. ' +
        ['Security', 'Ops', 'Finance', 'IT', 'Legal', 'The founder'][s.seed] +
        ' backed the boss.',
      seal,
    );
  }
  if (reply === '0')
    return say(
      'Reply-All Risk',
      'The CEO liked my comment. Unliked it. Liked it again. I aged six years.',
      seal,
    );
  if (reply === '1')
    return say(
      'Receipt Keeper',
      chat === '2'
        ? 'My boss brought a speech. I brought screenshots and a log.'
        : 'Vesper took the credit. I took a screenshot. Guess who won?',
      time,
    );
  return say('Office Favourite', 'I flattered my boss into giving me access. To my own work.', seal);
}

// Print the actual turning points, including the file after shuffling.
// These short lines distinguish even two runs with identical scores.
export function memories(s, file, chair) {
  const f = name(s);
  const [post, , , cal, rumour, home, pressure, mic, route, deal, friday] = s.code;
  const other = f === 'Ren' ? 'Rue' : 'Ren';
  const row = (...items) => items.join('  ·  ');
  const lines = [
    row(
      chair,
      ['Spoke up', 'Screenshot', 'Flattery'][post],
      'Lunch with ' + f,
      file.proof ? 'Original' : file.title.startsWith('Vesper') ? 'Boss’s PDF' : 'Cropped pic',
    ),
    row(
      ['Free slot', 'Cover', 'Prep', 'Cover + prep', 'HR', 'Cover + HR', 'Prep + HR', 'All invites'][cal],
      ['Forwarded', 'Called ' + f, other + '’s log'][rumour],
      ['Called Mum', '46 edits', 'Invited ' + f][home],
      ['Shielded ' + f, 'Shared chat', 'Went first'][pressure],
      ['Proof', 'Demo', 'Witness'][mic],
    ),
  ];
  if (friday !== undefined)
    lines.push(
      row(
        [
          ['Asked for pay', 'Title only', 'Trained the boss'],
          ['Asked for 35%', 'Switched for 12%', 'Went remote'],
          ['Split with ' + f, 'Pitched a sale', 'Drove nights'],
        ][route][deal],
        ['Gave credit', 'Took credit', 'Logged off'][friday],
      ),
    );
  return lines;
}
