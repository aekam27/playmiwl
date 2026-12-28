import { grade, timeSpent, percent, linkFor, dayMemories, scenario, MORNING, award } from './survival.mjs';
import { money } from './wallet.mjs';

const count = (n, word) => String(n) + ' ' + word + (n === 1 ? '' : 's');

// Keep the same illustration on the report, in the PNG and on a reload.
// The four portraits occupy equal quarters of the printed sheet.
const portraits = { graduate: [0, 0], champion: [1, 0], swamped: [0, 1], presenter: [1, 1] };
function careerPortrait(c) {
  const o = c.opening,
    b = c.business;
  if (o) {
    if (['caught', 'custody', 'stop'].includes(o.incident) || (o.reviewed && !o.proof)) return 'swamped';
    if (!o.proof) return 'graduate';
    if (o.race?.first) return 'champion';
    return 'presenter';
  }
  if (b?.vote) return b.vote.won ? 'champion' : 'swamped';
  if (b) return b.acquired ? 'champion' : 'presenter';
  if (c.cash < 0 || String(c.hike).startsWith('-')) return 'swamped';
  if (c.bonus > 0) return 'champion';
  return c.day === 1 ? 'graduate' : 'presenter';
}
// Keep the caption and the PNG on the same facts. An unfinished route
// must never claim a salary increase, a race result or a signed review.
function openingReport(c, heading, url) {
  const o = c.opening,
    race = o.race,
    verdict = o.reviewed;
  const title =
    o.incident === 'caught' || o.incident === 'custody'
      ? 'Out of Office. In Custody.'
      : o.incident === 'stop'
        ? 'Expense Claim Denied'
        : !o.proof && verdict
          ? 'Vesper’s Ghostwriter'
          : !o.proof
            ? 'Credit Pending'
            : !verdict
              ? 'Chief Undo Officer'
              : race && !race.first
                ? 'Runner-up of the Month'
                : race?.hits === 3
                  ? 'VP of Receipts'
                  : race?.first
                    ? 'Fastest Reply All'
                    : o.attempts
                      ? 'Employee of the Rematch'
                      : 'Head of Version History';
  const credit = verdict ? (o.proof ? 'Miwl' : 'Vesper') : o.proof ? 'Recovered' : 'In dispute';
  const result = race
    ? (race.first ? '1st' : '2nd') + ' · ' + race.seconds.toFixed(2) + ' s'
    : o.attempts
      ? 'Rematch'
      : 'Pending';
  const quote =
    c.commute ||
    (o.reclaimed && 'I worked on the whole deck. Vesper worked on the “By” line. I fixed that too.') ||
    (!verdict
      ? o.proof
        ? 'I peeled off my boss’s name. That’s my first code review.'
        : o.inLobby
          ? 'Found the bug. It’s on the sofa taking credit for my work.'
          : 'I’m still on my way in. My work has already been promoted.'
      : !o.proof
        ? 'I made the slide. Vesper changed the name. Guess who presented our teamwork?'
        : race && !race.first
          ? 'Bramble won the race. I counted the passengers. Guess who had to do both jobs.'
          : race?.hits === 3
            ? 'I found riders at all three stops. Bramble has asked me to stop finding riders.'
            : race?.first
              ? 'I beat my boss to the depot. He’s asked me to slow down so we can arrive as a team.'
              : o.pip === 1
                ? 'I named Pip in a meeting. My lunch table has a vacancy.'
                : o.pip === 0
                  ? 'I kept Pip out of the minutes. He owes me a samosa and a witness statement.'
                  : 'I got ₹1,500 for deleting one word. Vesper.');
  const invitation = race
    ? 'Beat my ' + race.seconds.toFixed(2) + ' s. ' + (o.proof ? 'Keep the credit.' : 'Get my slide back.')
    : 'Can you get your slide back?';
  const line = race
    ? result + ' · ' + race.hits + '/3 stops · ' + money(o.bonus) + ' bonus'
    : verdict
      ? 'Slide credit · ' + credit + ' · ' + money(o.bonus) + ' bonus'
      : 'North Gate · First shift in progress';
  return {
    heading,
    url,
    cityRun: true,
    portrait: careerPortrait(c),
    finished: !!race,
    invitation,
    title,
    quote,
    line,
    tag: c.company + ' · Day one' + (race ? '' : ' so far'),
    stats: [
      ['Slide credit', credit],
      ['Witness', o.witness ?? (verdict ? 'None' : 'Pending')],
      ['Spot bonus', verdict ? money(o.bonus) : 'Pending'],
      ['Pip', o.pip === 0 ? 'Protected' : o.pip === 1 ? 'Named' : 'Pending'],
      ['Depot race', result],
      ['Stops checked', race ? race.hits + ' / 3' : 'Pending'],
    ],
    text: [quote, 'Day one at ' + c.company + ' in Miwl · ' + title, line, invitation].join('\n'),
  };
}
function careerLine(c, r) {
  if (c.commute) return c.commute;
  if (c.cash < 0) return 'My bank app just scheduled a one-on-one.';
  if (c.betrayals > 1) return count(c.betrayals, 'betrayal') + '. I now CC myself on lunch plans.';
  if (c.betrayals && c.friends)
    return 'I lost a friend. I kept the screenshots and ' + count(c.friends, 'friend') + '.';
  if (c.betrayals) return 'I brought two forks. Next time I’m bringing a witness.';
  if (String(c.hike).startsWith('-')) return 'My pay went down. Rent declined to participate.';
  if (c.friends > 1)
    return (
      'I made ' + c.friends + ' friends. We have ' + (c.friends + 1) + ' group chats in case one of us joins.'
    );
  if (r?.friend && c.friends) return 'That lunch with ' + r.friend + ' was my first good investment.';
  if (c.bonus) return 'I got a bonus. My landlord called it a salary hike for him.';
  return c.day === 1
    ? 'First day. Even my coffee has an action item.'
    : 'Day ' + c.day + '. Still waiting for a meeting that ends early.';
}
export function makeReport(base, state, career = null) {
  const r = grade(state);
  const target = career?.cityRun ? '#city/invite' : r ? linkFor(state) : '#survival';
  const url = base + target;
  const heading = 'Corporate Survival Report';
  const today = state?.code?.length === MORNING && !!r;
  const invitation = r
    ? 'Can you beat ' + r.score + '/100' + (today ? ' on day one?' : ' in my office?')
    : 'Can you survive your first day?';
  if (career) {
    const c = career;
    if (c.opening) return openingReport(c, heading, url);
    const b = c.business;
    if (b) {
      const verdict =
        b.vote &&
        (!b.vote.won
          ? 'Vesper took my CEO job'
          : b.vote.recall
            ? 'I won back my company'
            : 'I held on to the CEO seat');
      const claim = b.vote
        ? verdict + ' in a ' + b.vote.score + '–' + (5 - b.vote.score) + ' board vote.'
        : b.acquired
          ? 'I bought my old employer, ' + b.rival + '.'
          : 'I left ' + b.rival + ' and started Last Bus.';
      return {
        heading,
        cityRun: c.cityRun,
        portrait: careerPortrait(c),
        url,
        invitation,
        tag: 'Last Bus · ' + count(b.weeks, 'paid week'),
        title: c.title,
        line: b.vote
          ? verdict + ' · ' + b.vote.score + '–' + (5 - b.vote.score)
          : b.acquired
            ? 'Last Bus acquired ' + b.rival
            : 'Last Bus vs ' + b.rival,
        quote: b.vote
          ? !b.vote.won
            ? 'I own ' + b.stake + ' of the company. My badge opens the lobby.'
            : b.vote.recall
              ? 'Pip kept a paper copy. I got my company back.'
              : 'My investors brought a new CEO. I brought receipts.'
          : b.acquired
            ? 'My exit interview was good. My return as the owner was better.'
            : b.clients
              ? 'They kept my parking spot. I took their clients.'
              : 'I started with a lunchbox. Now I have a payroll.',
        stats: [
          ['Client routes', b.clients],
          ['Weekly revenue', money(b.revenue)],
          ['Funding raised', money(b.funding)],
          ['My stake', b.stake],
          ['Company cash', money(b.cash)],
          ['Friends hired', c.hike],
        ],
        text:
          claim +
          ' ' +
          count(b.clients, 'route') +
          ', ' +
          money(b.revenue) +
          ' a week and ' +
          b.stake +
          ' ownership in Miwl – Survive Corporate Life. ' +
          invitation,
      };
    }
    return {
      heading,
      cityRun: c.cityRun,
      portrait: careerPortrait(c),
      url,
      invitation,
      tag: c.company + ' · Day ' + c.day,
      title: c.title,
      line: c.company + '  ·  ' + money(c.week) + ' / week',
      quote: careerLine(c, r),
      stats: [
        [c.payLabel, c.hike],
        [c.bonusLabel, money(c.bonus)],
        ['Friends now', c.friends],
        ['Betrayers', c.betrayals],
        ['Appraisal', c.appraisal],
        ['Cash after bills', money(c.cash)],
      ],
      text: `${careerLine(c, r)} I made it to day ${c.day} as ${c.title} at ${c.company} in Miwl – Survive Corporate Life. ${c.hike + ' pay change'}, ${count(c.friends, 'friend')}, ${count(c.betrayals, 'betrayer')}. ${c.appraisal === 'Pending' ? 'Appraisal pending' : c.appraisal}. ${invitation}`,
    };
  }
  const moves = r.stamp ? dayMemories(state) : null;
  const facts = today
    ? [
        ['Spot bonus', money(award(state))],
        ['Overtime donated', timeSpent(r.minutes)],
        ['Lunch buddy', r.friend],
        ['Backed me up', state.betrayed ? 'No' : 'Yes'],
        ['Sanity left', r.wellbeing + '%'],
        ['Got the credit', r.credit],
      ]
    : null;
  return {
    heading,
    url,
    invitation,
    today,
    stamp: r.stamp,
    moves,
    credit: !!state.credit,
    friend: r.friend,
    backed: !state.betrayed,
    score: r.score,
    title: r.title,
    quote: r.quote,
    line: r.job + '  ·  ' + r.company,
    tag: scenario(state.seed).title + (today ? ' · Day one' : ' · What if'),
    stats: facts ?? [
      ['Salary hike', percent(r.hike)],
      ['Overtime donated', timeSpent(r.minutes)],
      ['Friends', r.friends],
      ['Betrayals', r.betrayals],
      ['Wellbeing', r.wellbeing + '%'],
      ['Got the credit', r.credit],
    ],
    text: [
      r.quote,
      '',
      r.title + ' · ' + r.score + '/100',
      r.friend + (state.betrayed ? ' sided with him.' : ' backed me up.'),
      ...(moves
        ? [
            today
              ? (state.credit ? '₹1,500 bonus' : 'Vesper got the credit') +
                ' · ' +
                (r.minutes ? timeSpent(r.minutes) + ' overtime' : 'Left on time')
              : moves.at(-1),
          ]
        : []),
      invitation + ' Miwl – Survive Corporate Life',
    ].join('\n'),
  };
}

// Use the cover's local artwork and fonts. A missing decorative asset must
// never prevent a player from downloading their result or invitation.
function loadArt(name) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = new URL('./art/' + name, import.meta.url).href;
  });
}

export async function printReport(r) {
  const crop = portraits[r.portrait];
  const [lib, owl, logo, grain] = await Promise.all([
    import('./vendor/qrcode.mjs'),
    loadArt(crop ? 'miwl-portraits.webp' : 'late.webp'),
    loadArt('miwl-wordmark.svg'),
    loadArt('paper.svg'),
    document.fonts?.load('400 100px Anton').catch(() => {}),
    document.fonts?.load('850 38px "DM Sans"').catch(() => {}),
  ]);
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 1350;
  const g = c.getContext('2d');
  const ink = '#171411',
    stock = '#fff5df',
    yellow = '#ffbe24',
    red = '#ac2615';
  const display = 'Anton, Impact, sans-serif',
    sans = '"DM Sans", Arial, sans-serif';
  const block = (fill, x, y, width, height) => {
    g.fillStyle = fill;
    g.fillRect(x, y, width, height);
  };
  function label(text, x, y, width, size, color = ink, face = sans) {
    g.fillStyle = color;
    g.font = (face === display ? '400 ' : '850 ') + size + 'px ' + face;
    g.fillText(String(text), x, y, width);
  }
  // Fit the full wording in a fixed print area even with fallback font metrics.
  function paragraph(text, x, y, width, height, maxSize, face = sans) {
    const words = text.split(/\s+/);
    for (let size = maxSize; size >= 16; size -= 2) {
      g.font = (face === display ? '400 ' : '850 ') + size + 'px ' + face;
      const rows = [];
      for (const word of words) {
        const joined = rows.at(-1) + ' ' + word;
        if (!rows.length || g.measureText(joined).width > width) rows.push(word);
        else rows[rows.length - 1] = joined;
      }
      const step = size * (face === display ? 1.12 : 1.18);
      if (rows.length * step > height && size > 17) continue;
      const first = y + (height - step * rows.length) / 2 + size * 0.91;
      rows.forEach((row, i) => label(row, x, first + i * step, width, size, ink, face));
      break;
    }
  }
  function checkers(x, y, n) {
    for (let i = 0; i < n; i++) block(ink, x + 14 * i, y + 14 * (i % 2), 14, 14);
  }

  block(stock, 0, 0, c.width, c.height);
  if (grain) {
    // Safari taints the export when the filtered SVG itself is used as a
    // CanvasPattern. Rasterize one small tile before repeating it.
    const tile = document.createElement('canvas');
    tile.width = grain.naturalWidth;
    tile.height = grain.naturalHeight;
    tile.getContext('2d').drawImage(grain, 0, 0);
    block(g.createPattern(tile, 'repeat'), 0, 0, c.width, c.height);
  }
  if (logo) g.drawImage(logo, 52, 35, 208, 73);
  else label('MIWL', 56, 100, 205, 72, ink, display);
  label(r.heading.toUpperCase(), 312, 86, 555, 35);
  checkers(882, 59, 10);
  block(ink, 56, 132, 968, 5);

  label(r.tag.toUpperCase(), 57, 195, 610, 30, red);
  paragraph(r.title.toUpperCase(), 51, 208, owl ? 565 : 968, 247, 112, display);
  if (owl && crop) {
    g.save();
    g.translate(850, 305);
    g.rotate(0.046);
    block(ink, -138, -140, 298, 298);
    block(stock, -145, -145, 290, 290);
    g.strokeStyle = ink;
    g.lineWidth = 5;
    g.strokeRect(-145, -145, 290, 290);
    const w = owl.naturalWidth / 2;
    g.drawImage(owl, crop[0] * w + 2, crop[1] * w + 2, w - 4, w - 4, -133, -133, 266, 266);
    g.restore();
  } else if (owl) g.drawImage(owl, 644, 145, 385, 385);
  block(ink, 56, 470, 968, 83);
  block(yellow, 61, 475, 958, 73);
  if (r.score !== undefined) {
    label(r.score + ' / 100', 82, 533, 197, 49, ink, display);
    block(ink, 299, 485, 4, 53);
    label(r.stamp ? r.stamp.toUpperCase() : r.line, 330, 525, 662, 38);
  } else {
    label(r.line, 82, 525, 919, 38);
  }

  block('#ee3825', 56, 586, 11, 117);
  paragraph('“' + r.quote + '”', 95, 565, 925, 157, 45);
  const fields = r.moves
    ? [r.stats[0], r.stats[1], r.stats[4], ['Lunch buddy', r.friend + (r.backed ? ' backed me' : ' folded')]]
    : r.stats;
  const rowHeight = r.moves ? 84 : 92;
  const end = 736 + (fields.length / 2) * rowHeight;
  block(ink, 56, 736, 968, 4);
  block(ink, 538, 736, 3, end - 736);
  for (const [i, [key, value]] of fields.entries()) {
    const x = i % 2 ? 564 : 78;
    const y = 736 + Math.floor(i / 2) * rowHeight;
    if (i % 2 === 0) block(ink, 56, y + rowHeight, 968, i === fields.length - 2 ? 4 : 2);
    label(key.toUpperCase(), x, y + 31, 433, 23, '#594c40');
    label(value, x, y + rowHeight - 14, 433, 39);
  }
  if (r.moves) {
    const step = (1012 - end) / r.moves.length;
    r.moves.forEach((move, i) =>
      label(move, 57, end + (i + 0.84) * step, 966, Math.min(30, step * 0.8), i === 2 ? red : ink),
    );
  }
  // Keep the invitation and all decoration out of the QR quiet zone.
  paragraph(r.invitation, 56, 1044, 658, 122, 45);
  label('PLAYMIWL.COM', 54, 1284, 513, 87, ink, display);
  checkers(588, 1236, 9);
  const qr = lib.default(0, 'M');
  qr.addData(r.url, 'Byte');
  qr.make();
  const count = qr.getModuleCount(),
    size = Math.floor(268 / (count + 8)),
    edge = size * (count + 8),
    left = 1024 - edge,
    top = 1295 - edge;
  block(ink, left - 4, top - 4, edge + 8, edge + 8);
  block('#ffffff', left, top, edge, edge);
  for (let i = 0; i < count; i++)
    for (let j = 0; j < count; j++)
      if (qr.isDark(j, i)) block(ink, left + (i + 4) * size, top + (j + 4) * size, size, size);
  return new Promise((resolve, reject) =>
    c.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No image'))), 'image/png'),
  );
}
