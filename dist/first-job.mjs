// Each page keeps its own choice, even if the corresponding assignment is replayed.
export const offer = {
  title: 'First job. Wrong floor.',
  text: 'I’m Miwl, 23. I graduated on Friday. On Monday I gave my joining speech to a lift full of people going to the dentist.',
  second:
    'Nightjar Labs is a startup with twelve desks and one working charger. My first assignment? Prove the night shift still needs its shuttle. Vesper’s favourite already has the meeting slot.',
  answers: [
    [
      'Share my lunch with Ren',
      'Ren slides over a chair. “You brought two forks?” I tell him Mum was optimistic.',
      11,
    ],
    [
      'Ask Rue who missed the last ride',
      'Rue gives me the night crew’s names. My very first spreadsheet has people in it.',
      0,
    ],
  ],
};
export function accept(a, i) {
  const reply = offer.answers[i];
  if (!reply || a.intro || !Number.isInteger(i)) return false;
  a.intro = true;
  a.path = i + 1;
  a.guestId = reply[2];
  const delta = a.trust(a.guest, 1);
  return a.note(reply[1] + ' ' + a.guest.first + (delta ? ' · Trust +1.' : ' · Already at full trust.'));
}
const entry = (id, title, text, answers) => ({ id, title, text, answers });
export function pages(a) {
  const m = a.city,
    w = m.wallet,
    out = [];
  if (a.intro)
    out.push(
      entry(
        0,
        'The spare chair',
        'Vesper saved the seat beside the founder for his badminton partner. My laptop and I share a stool. Mum texts, “Found your people yet?”',
        [
          [
            'Save a seat for the night shift',
            'Rue sits beside me. “Look at us. A whole department on one stool.”',
            0,
          ],
          [
            'Take Ren to the campus canteen',
            'Ren meets me at Last Bench. The owner remembers my order and my unpaid tab.',
            11,
            150,
          ],
        ],
      ),
    );
  if (w.milestones & 1)
    out.push(
      entry(
        1,
        'The first payslip',
        'I wanted to frame it. The landlord wanted most of it. At home Dad is still wearing the cracked glasses he wore at my graduation.',
        [
          [
            'Send Dad new frames',
            'He calls twice to show me how sharp the TV looks. Ren covers the end of my shift.',
            11,
            900,
          ],
          [
            'Call home on the bus',
            'Rue lends me her earphones. Dad says I look tired. I blame the camera.',
            0,
          ],
        ],
      ),
    );
  if (w.milestones & 2)
    out.push(
      entry(
        2,
        'Four missed calls',
        'I spent my sister’s birthday fixing checkout. The last message is a photo of my empty chair with a little party hat on it.',
        [
          [
            'Get the train home with a cake',
            'We cut it at midnight. Ren insists on joining the singing on video. His mic should be illegal.',
            11,
            1200,
          ],
          ['Swap a shift with May', 'Saturday is ours. I make breakfast. The smoke alarm sings first.', 3],
        ],
      ),
    );
  if (w.milestones & 4)
    out.push(
      entry(
        3,
        'Guess who made the slides',
        'The demo gets a standing ovation. Someone has cropped my name out of the team photo. I type a spectacular reply. My thumb hovers.',
        [
          [
            'Send the original and thank the team',
            'May puts it back on the wall. I print a second one for Mum.',
            3,
          ],
          [
            'Let Ren read the draft in private',
            'We laugh until the last bus goes. I save the original and delete the rant.',
            11,
          ],
        ],
      ),
    );
  if (m.review.done)
    out.push(
      m.review.result?.promoted
        ? entry(
            4,
            'The chair is mine',
            'The founder hands me a new badge. Ren stops mid-joke when I walk into the kitchen. Am I the boss he’s afraid of now?',
            [
              ['Give Ren the floor at stand-up', 'He finishes the joke. Unfortunately it is about me.', 11],
              [
                'Buy breakfast for night shift',
                'Rue makes a toast with burnt toast. A perfect first speech.',
                0,
                1600,
              ],
            ],
          )
        : entry(
            4,
            'Reporting to Vesper',
            'His promotion email mentions “selfless teamwork.” My calendar has a new meeting called Fix my slides. For once I walk home in silence.',
            [
              [
                'Ask May to witness handovers',
                'She saves the approval trail. I finally sleep through a notification.',
                3,
              ],
              [
                'Meet Ren at Last Bench',
                'He lets me be angry for ten minutes. Then we do terrible impressions of the board.',
                11,
              ],
            ],
          ),
    );
  if (m.career.done)
    out.push(
      entry(
        5,
        'The empty bed',
        'My flatmate got a job overseas. His last act was labelling every shelf “Miwl”. The flat feels enormous.',
        [
          [
            'Invite the team over for noodles',
            'Ren brings six folding chairs. Everyone stays until the last train.',
            11,
            650,
          ],
          ['Go walking with Rue', 'We plan to walk every week, even when things are good.', 0],
        ],
      ),
    );
  if (a.nights)
    out.push(
      entry(
        6,
        'The Monday group chat',
        'Someone made a sticker of me dancing. The founder just used it to approve a budget.',
        [
          ['Make it my profile picture', 'Ren names the move “quarterly growth”.', 11],
          [
            'Ask May to keep the rest private',
            'May takes the clips down. We agree that phones stay in bags next time.',
            3,
          ],
        ],
      ),
    );
  if ((w.bills.days > 0 && w.overdue) || a.decisions[7] != null)
    out.push(
      entry(
        7,
        'Card declined',
        'The cashier quietly puts the shopping back. I tell my friends I’ve discovered intermittent fasting. They see right through it.',
        [
          [
            'Tell Ren the truth',
            'He sends his packed lunch recipes. We agree to use the bus. Budget changed to Bus & packed lunch.',
            11,
            0,
            0,
          ],
          [
            'Walk a delivery route with Rue',
            'Rue shows me the loading entrances. I can pick up a paid delivery at the office.',
            0,
          ],
        ],
      ),
    );
  for (const r of m.tenure.final ? [...m.tenure.records, m.tenure.final] : m.tenure.records) {
    const high = r.excellent;
    const text = r.fired
      ? 'My badge flashes red. I stand outside with a desk plant and two weeks of bills. Dad calls. “Bring the plant. We have room for both of you.”'
      : r.warning
        ? 'My old job is on the board already. I practise saying “I’m fine” all the way to the lift.'
        : high
          ? 'I get a bigger title. Mum asks if I finally have my own charger. The team wants to know whose name will go on the launch.'
          : 'Same job. New target. Someone asks whether I still think all those late nights were worth it.';
    out.push(
      entry(
        10 + r.number,
        'Review ' + r.number + ' · ' + r.label,
        text,
        high
          ? [
              [
                'Name the people behind the work',
                'May forwards my thank-you note to her parents. They frame it.',
                3,
              ],
              ['Take the night crew out', 'Rue orders dessert first. “In case the pager goes off.”', 0, 2600],
            ]
          : [
              [
                'Call my old study group',
                'Ren digs out my first rejection email. We remember what happened after it.',
                11,
              ],
              [
                'Ask Rue for honest feedback',
                'She brings tea and a list. We start with the smallest fix.',
                0,
              ],
            ],
      ),
    );
  }
  return out;
}
export function decide(a, id, i) {
  if (!Number.isInteger(i) || a.decisions[id] != null) return false;
  const page = pages(a).find((p) => p.id === id),
    reply = page?.answers[i];
  if (!reply) return false;
  const [, text, who, cost = 0, plan] = reply,
    m = a.city,
    w = m.wallet;
  if (w.balance < cost) return false;
  w.bills.outings += cost;
  if (plan !== undefined) w.budget(plan);
  a.decisions[id] = i;
  const p = m.people.roster.get(who);
  const delta = a.trust(p, 1);
  return a.note(text + ' ' + p.first + (delta ? ' · Trust +1.' : ' · Already at full trust.'));
}
