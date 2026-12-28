import { node } from './office-elements.mjs';
import { money } from './wallet.mjs';
import { positions } from './companies.mjs';
import { clients } from './venture-stories.mjs';
import { controlTerms, isHearing, seats } from './boardroom.mjs';
import { pct } from './venture.mjs';

const paths = {
  vote: 'M6 4Q6 2 8 2H16Q18 2 18 4V13M6 13V4M3 12H6V15H18V12H21V18H3ZM6 18V22M18 18V22',
  health: 'M4 21V5h16v16H4Zm5-9h6m-3-3v6M9 5V2h6v3',
  headset: 'M3 15v-4a9 9 0 0 1 18 0v5a5 5 0 0 1-5 5h-4M3 12h4v6H4l-1-1Zm18 0h-4v6h3',
  flight: 'M12 2q2 0 2 3v4l8 5v2l-8-2v4l2 2v2l-4-1-4 1v-2l2-2v-4l-8 2v-2l8-5V5q0-3 2-3Z',
  film: 'M3 8h18v13H3ZM3 8l-1-4 18-3 1 4ZM7 4l3 3m3-4 3 3m-6 6 5 3-5 3Z',
  port: 'M3 14l9-4 9 4-3 5H6ZM6 12V6h12v6M9 6V3h6v3M2 22l5-1 5 1 5-1 5 1M12 10v6',
  ticket: 'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4Zm12 1v1m0 4v2m0 4v1',
  fund: 'M3 20V4m0 16h18M6 15l5-6 4 3 6-8m-6 0h6v6',
  office: 'M3 21h18M5 21V4l10-2v19m0-12h5v12M9 7h2m-2 4h2m-2 4h2',
  cash: 'M2 5h20v14H2Zm6 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0Zm-3 0h.1m13.9 0h.1',
};
function icon(name) {
  const i = node('i', '', 'ventureIcon');
  i.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  return i;
}
export function ballots(votes) {
  const list = node('ol', '', 'boardVotes');
  list.setAttribute('aria-label', 'CEO votes · 3 of 5 needed');
  for (const [i, vote] of votes.entries()) {
    const seat = node('li', '', vote == null ? 'open' : vote ? 'for' : 'against');
    seat.append(
      node('span', seats[i]),
      icon('vote'),
      node('b', vote == null ? 'Open' : vote ? 'Miwl' : 'Vesper'),
    );
    list.append(seat);
  }
  return list;
}
export function meetingBallot(panel, v) {
  const m = v?.meeting;
  panel.hidden = !(m?.kind === 'board' || m?.kind === 'recall');
  panel.replaceChildren();
  if (!panel.hidden) panel.append(ballots(v.board.strip(v, m)));
}
function card(key, label, text, fn, flag = '→') {
  const row = node(fn ? 'button' : 'div', '', 'jobRow ventureRow');
  const info = node('div', '', 'jobLine');
  info.append(node('strong', label), node('p', text));
  row.append(icon(key), info, node('b', flag));
  if (fn) row.onclick = fn;
  return row;
}
function scoreboard(v) {
  const board = node('div', '', 'ventureBoard');
  const teams = node('div', '', 'ventureTeams');
  teams.append(
    node('b', 'Last Bus · ' + v.count),
    node('span', v.acquired ? 'Combined' : v.rival.name + ' · ' + (clients.length - v.count)),
  );
  const stops = node('div', '', 'ventureStops');
  clients.forEach((c, i) => {
    const stop = node('span', '', v.fees[i] ? 'won' : '');
    stop.append(icon(c.icon));
    stop.title = c.name + ' · ' + (v.fees[i] ? 'Last Bus' : v.rival.name);
    stops.append(stop);
  });
  board.append(teams, stops);
  return board;
}
export function growthPanel(e, { frame, body, facts, line, make, notes, route, back }) {
  const v = e.venture;
  const place = (id) => e.towers[id].building + ' · L' + e.towers[id].floor;
  const rival = v.rival.name;
  function scene(title, previous = home) {
    frame(title, 'growth', true);
    back.onclick = previous;
  }
  function action(title, fn, reason = '') {
    const button = make(title, fn, 'jobPrimary');
    if (reason) {
      body.append(notes(reason));
      button.disabled = true;
    }
    body.append(button);
  }
  function book(kind, id = 0) {
    if (!e.manage(kind, id)) return home();
    route();
  }
  function bookButton(kind, id, what) {
    const where = v.description(kind, id).site;
    const atDesk = e.city.office?.site.id === where && e.city.office.seated;
    action(atDesk ? what + ' now →' : 'Meet at ' + place(where) + ' →', () => book(kind, id), e.blocked);
  }
  const board = v.board;
  function challenge() {
    const slot = board.description(v);
    const allies = e.allies;
    scene(board.ousted ? 'Take back Last Bus' : 'Defend your seat');
    if (slot.kind === 'appeal') {
      body.append(
        line(
          'Pip wants to meet in private',
          'Vesper has the CEO badge. Pip has the original minutes. Go to Harbour Hall to build a case for a return vote.',
        ),
        notes(board.backing(allies, v)),
      );
    } else {
      body.append(
        line(
          board.proof ? 'The return vote' : slot.host + ' · Vesper for CEO',
          board.proof?.note ??
            (board.required(v)
              ? 'The vote is due. Rally coworkers before you sit down.'
              : 'Pip drafted your resignation before anyone voted. Call the vote early or use the time to win over coworkers.'),
        ),
        ballots(board.votes(v, allies)),
        notes(
          'Win 3 of 5. Each ownership threshold you meet secures one seat. Use evidence to win the riders and the chair.',
        ),
        line('Staff vote', board.backing(allies, v)),
      );
    }
    body.append(notes('Witnesses are set when you book. ' + place(slot.site) + '.'));
    bookButton(slot.kind, 0, slot.kind === 'appeal' ? 'Meet Pip' : 'Call the vote');
  }
  function home() {
    frame(board.ousted ? 'Ousted founder' : v.acquired ? 'Group CEO' : v.stage, 'growth');
    facts(['Company cash', money(v.bank)], ['Fees / week', money(v.weekly)], ['My stake', pct(v.stake)]);
    const m = v.meeting;
    if (m) {
      body.append(
        line(
          m.name + ' · ' + place(m.site),
          m.result?.note ?? m.host + ' is waiting. Take the lift and sit at the meeting table.',
        ),
      );
      if (m.result?.ballot && board.ousted) {
        action('Find Pip at Harbour Hall →', () => book('leave'), e.blocked);
        body.append(ballots(m.result.ballot));
        return;
      }
      action(
        e.city.office?.seated && e.city.office.site === e.site
          ? 'Return to the table →'
          : 'Follow the marker →',
        route,
      );
      if (isHearing(m.kind) && m.kind !== 'appeal') body.append(ballots(board.strip(v, m)));
      if (!m.result && isHearing(m.kind) && m.step) {
        body.append(notes('Voting has begun. Return to the table to finish the vote.'));
        return;
      }
      if (!m.result && m.step)
        body.append(notes('Walking away from this pitch delays the next attempt until after a paid week.'));
      const quit = make(m.result ? 'Finish meeting' : 'Cancel meeting', () => book('leave'), 'jobLink');
      quit.disabled = !!e.blocked;
      body.append(quit);
      return;
    }
    if (board.ousted || board.pending) {
      const [ally] = e.allies;
      const call = card(
        'vote',
        board.warning(v),
        board.ousted
          ? (board.proof?.note ?? 'Vesper is CEO. Follow Pip’s lead to win back Last Bus.')
          : ally
            ? ally.name + ' just texted. “Vesper is meeting our investors. They want you out.”'
            : board.description(v).host + ' · Vesper is up for your job.',
        challenge,
      );
      call.classList.add('nextDeal');
      body.append(call);
    }
    if (board.ousted || (board.last && !board.pending)) {
      const { score, staff, votes, won, recall } = board.last;
      body.append(
        line(
          (won ? (recall ? 'Back as CEO' : 'CEO seat defended') : 'Vesper in charge') +
            ' · ' +
            score +
            '–' +
            (5 - score),
          staff + (board.pledge ? ' Driver pledge of ' + money(board.pledge) + ' due next payday.' : ''),
        ),
      );
      if (board.ousted) {
        body.append(
          ballots(votes),
          notes(
            'Your CEO pay and new deals are paused. Your shares, staff and contracts are safe. Win the return vote to resume weekly work.',
          ),
        );
        return;
      }
    }
    if (board.required(v)) {
      body.append(
        notes(
          'The board is waiting. You can still talk to coworkers or hire a friend before calling the vote.',
        ),
      );
      return;
    }
    body.append(scoreboard(v));
    if (v.acquired) {
      body.append(
        line(
          'Last Bus acquired ' + rival,
          'You paid ' +
            money(v.acquired.price) +
            (v.acquired.shares ? ' plus 10% of Last Bus' : ' in cash') +
            '. Your old office is now group HQ.',
        ),
      );
    } else {
      const bidOpen = v.lastBid !== v.weeks && v.count < clients.length;
      const next = v.investor;
      const r = card(
        'ticket',
        bidOpen ? 'Win a client' : v.count === clients.length ? 'All routes signed' : 'Client contracts',
        bidOpen
          ? 'Go up against ' + rival + ' at Southbank.'
          : v.count === clients.length
            ? 'View weekly fees.'
            : 'Next bid opens after a paid week.',
        accounts,
      );
      const p = card(
        'fund',
        next ? 'Pitch for ' + next.name + ' funding' : 'Funding closed',
        next
          ? v.roundBlock || next.fund + ' · Up to ' + money(next.offers[1])
          : money(v.raised) + ' raised across two rounds.',
        funding,
      );
      const buy = card(
        'office',
        'Acquire ' + rival,
        v.buyBlock || 'Meet the board at ' + place(v.rival.site ?? 0) + '.',
        takeover,
      );
      const priority = !v.buyBlock ? buy : !v.roundBlock ? p : bidOpen ? r : null;
      if (priority) priority.classList.add('nextDeal');
      body.append(...new Set([priority, r, p, buy].filter(Boolean)));
    }
    const here = e.city.office?.seated && e.city.office.site === e.site;
    const label = here ? 'Return to weekly work' : 'Work at ' + place(v.home);
    body.append(make(label + ' →', route, 'jobLink'));
    body.append(
      card(
        'cash',
        'Company accounts',
        'Reputation ' + v.rep + '/5 · ' + money(v.retained) + ' retained per week.',
        balance,
      ),
    );
    if (v.acquired)
      body.append(card('ticket', 'Combined routes', 'See the five contracts you now own.', accounts));
    if (v.lastResult && !v.acquired && !v.lastResult.ballot)
      body.append(line(v.lastResult.title, v.lastResult.note));
  }
  function accounts() {
    scene('Client routes');
    body.append(
      notes(
        v.acquired
          ? 'All five routes now belong to the group.'
          : v.lastBid === v.weeks
            ? 'Your bid is in. Complete a paid week at Southbank for another chance.'
            : 'Bid for one route per paid week. Your rival is ' +
              rival +
              '. An invitation lets you hear the client’s brief before you bid.',
      ),
    );
    clients.forEach((c, id) => {
      const fee = v.fees[id],
        block = v.clientBlock(id);
      const label = fee ? money(fee) + '/week · Signed' : (v.misses[id] ? 'Rematch · ' : '') + c.need;
      const row = card(
        c.icon,
        c.name,
        fee ? label : block || label,
        fee || block ? null : () => client(id),
        fee ? '✓' : block ? 'Locked' : '→',
      );
      if (fee) row.classList.add('signed');
      body.append(row);
    });
    body.append(make('Back to growth', home, 'jobLink'));
  }
  function client(id) {
    const c = clients[id],
      duel = v.contest(id, e.team);
    scene(c.name, accounts);
    body.append(
      line(
        c.need,
        c.contact + ' will visit Last Bus at Southbank. Meet them at the table to choose a service plan.',
      ),
    );
    facts(['Target', duel.target + ' pts'], ['Your bonus', '+' + duel.bonus], ['Bank', money(v.bank)]);
    body.append(
      line(
        rival + '’s bid',
        v.opponent.tactic + (duel.defence ? ' Their counter adds ' + duel.defence + ' to the target.' : ''),
      ),
    );
    body.append(
      notes(
        'Reputation +' +
          v.rep +
          ' · Rematches +' +
          v.misses[id] +
          ' · ' +
          positions[c.skill] +
          (duel.lead ? ' lead +2' : ' lead would add 2') +
          '. Meet or beat the target to win.',
      ),
    );
    bookButton('client', id, 'Hear the brief');
  }
  function funding() {
    scene('Investors');
    const r = v.investor;
    facts(['Raised', money(v.raised)], ['Your stake', pct(v.stake)], ['Rounds', v.round + ' / 2']);
    if (!r) {
      body.append(
        line('Both rounds closed', 'Grow through recurring sales or use your reserves to buy ' + rival + '.'),
      );
      return;
    }
    body.append(
      line(
        r.name + ' · ' + r.fund,
        'Convince the fund in two questions at ' +
          place(r.site) +
          '. Use evidence from your routes. Reputation 2 and three signed clients each add one point.',
      ),
    );
    body.append(
      notes(
        'Conviction starts at ' +
          v.pitchBonus +
          ' of ' +
          r.target +
          '. A rejection costs one attempt. You can pitch again after a paid week.',
      ),
    );
    for (const [i, amount] of r.offers.entries()) {
      const stake = i === 0 ? 15 : 25;
      body.append(
        line(money(amount) + ' for ' + stake + '%', 'Keep ' + controlTerms(v.afterSale(stake)) + '.'),
      );
    }
    body.append(
      notes(
        'Investors can call a CEO vote. Keep at least 60% for one seat or 75% for two. You need 3 of 5. You can decline both deals.',
      ),
    );
    if (v.roundBlock) body.append(notes(v.roundBlock));
    else bookButton('pitch', 0, 'Pitch');
  }
  function takeover() {
    scene('Takeover');
    body.append(
      line(
        'Buy ' + rival,
        v.opponent.voice + ' has your old file. Meet the board at ' + place(v.rival.site ?? 0) + ' to sign.',
      ),
    );
    const tasks = [
      [v.count, 3, 'Client routes'],
      [v.weeks, 4, 'Paid weeks'],
      [v.rep, 2, 'Reputation'],
      [v.bank, v.mixedPrice, 'Company cash'],
    ];
    const list = node('ul', '', 'ventureChecklist');
    for (const [have, goal, name] of tasks) {
      const ready = have >= goal;
      const item = node('li', '', ready ? 'ready' : '');
      const fmt = name === 'Company cash' ? money : String;
      item.append(node('b', (ready ? '✓ ' : '○ ') + name), node('span', fmt(have) + ' / ' + fmt(goal)));
      list.append(item);
    }
    body.append(
      list,
      notes(
        'Each route cuts the asking price by ₹25,000. Every reputation point cuts another ₹5,000. Earn reputation by delivering at least 2 and building at least 1 trust in a week.',
      ),
    );
    body.append(
      line(
        money(v.price) + ' cash or ' + money(v.mixedPrice) + ' plus 10%',
        'Take over the remaining routes and earn another ₹30,000 per week from the company. Lead both teams as Group CEO.' +
          (v.round ? ' The share deal leaves you with ' + controlTerms(v.afterSale(10)) + '.' : ''),
      ),
    );
    if (v.buyBlock) body.append(notes(v.buyBlock));
    else bookButton('buy', 0, 'Meet the board');
  }
  function balance() {
    scene('Company accounts');
    facts(['Bank', money(v.bank)], ['Raised', money(v.raised)], ['Stake', pct(v.stake)]);
    body.append(
      line(
        money(v.weekly) + ' each paid week',
        v.acquired
          ? 'Includes ₹30,000 from ' + rival + ' and all five routes.'
          : 'Routes pay when you finish weekly work. A poor review can send your best client back to ' +
              rival +
              '.',
      ),
    );
    body.append(
      line(
        money(v.retained) + ' stays in Last Bus',
        '80% of route income goes to the company. Use this money for setup fees or an acquisition.',
      ),
    );
    body.append(
      line(
        money(v.dividend) + ' goes to Miwl',
        'Shareholders split the other 20%. Your share goes into your wallet alongside your weekly draw. Funding never counts as salary.',
      ),
    );
    body.append(
      line(
        'Reputation ' + v.rep + '/5',
        'Earn a point in a paid week with at least 2 delivery and 1 trust. Zero delivery or negative trust costs a point.',
      ),
    );
    body.append(make('Back to growth', home, 'jobLink'));
  }
  home();
}
