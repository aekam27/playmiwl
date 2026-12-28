import { growthPanel, ballots } from './venture-ui.mjs';
import { firms, positions, STARTUP } from './companies.mjs';
import { node, photo } from './office-elements.mjs';
import { money, change } from './wallet.mjs';
import { week } from './bills.mjs';

const $ = (id) => document.getElementById(id);
const make = (text, fn, cls = 'jobButton') => {
  const el = node('button', text, cls);
  el.type = 'button';
  el.addEventListener('click', fn);
  return el;
};
const entry = (label, value) => {
  const el = node('div', '', 'jobFact');
  el.append(node('span', label), node('b', String(value)));
  return el;
};
const line = (label, info) => {
  const el = node('div', '', 'jobLine');
  el.append(node('strong', label), node('p', info));
  return el;
};
function companyMark(f) {
  const el = node('i', f.tag, 'jobMark');
  el.style.setProperty('--company', f.tint);
  return el;
}
const routeName = (e) => e.site.building + ' · L' + e.site.floor;
function offerRow(f, label, caption, action) {
  const b = make('', action, 'jobRow');
  b.append(companyMark(f), line(label, caption), node('b', '→'));
  return b;
}
function notes(s) {
  return node('p', s, 'jobNote');
}
export function employmentUI({ getCity, onExit, sound }) {
  const dialog = $('jobDialog'),
    body = $('jobPanel');
  let m, e, changed, preferred;
  function frame(title, tab = 'offers', detail = false) {
    $('jobHeading').textContent = title;
    dialog.classList.toggle('business', tab === 'growth');
    $('jobEmployer').textContent = e.title + ' · ' + (tab === 'growth' ? 'Week ' + (e.turn + 1) : e.role);
    $('jobGrowth').hidden = !e.founder;
    $('jobNav').hidden = detail;
    $('jobBack').hidden = !detail;
    $('jobBack').onclick = tab === 'team' ? team : offers;
    $('jobTeam').hidden = !e.founder;
    $('jobTeam').textContent = e.displaced ? 'Team' : 'Hire friends';
    for (const [id, t] of [
      ['jobGrowth', 'growth'],
      ['jobOpportunities', 'offers'],
      ['jobTeam', 'team'],
      ['jobLedger', 'ledger'],
    ]) {
      $(id).setAttribute('aria-pressed', String(t === tab));
    }
    body.replaceChildren();
    dialog.scrollTop = 0;
    if (dialog.open) body.focus({ preventScroll: true });
  }
  function route() {
    if (!m.job && !m.story.race && !m.pool.trip) {
      m.pin = null;
      if (m.office?.site === m.story.site) m.office.returning = false;
      if (m.routine.inBed) m.routine.start('wake');
      m.save();
    }
    changed = true;
    dialog.close();
  }
  function track() {
    if (e.fired) return;
    const b = m.story.site;
    body.append(
      make(
        (m.routine.inBed ? 'Wake up & follow ' : 'Track ') + b.building + ' · L' + b.floor + ' →',
        route,
        'jobLink',
      ),
    );
  }
  function facts(...items) {
    const section = node('section', '', 'jobFacts');
    for (const [key, val] of items) section.append(entry(key, val));
    body.append(section);
  }
  function growth() {
    if (!e.founder) return offers();
    growthPanel(e, { frame, body, facts, line, make, notes, route, back: $('jobBack') });
  }
  function offers() {
    frame(e.displaced ? 'Ousted founder' : e.founder ? 'Run Last Bus' : 'Your next move');
    if (e.founder) {
      facts(
        [e.displaced ? 'CEO pay' : e.draw == null ? 'Base draw' : 'Last draw', money(e.salary)],
        ['Team wages', money(e.wages)],
        ['Cash now', money(m.wallet.net)],
      );
      body.append(
        notes(
          e.displaced
            ? 'Vesper controls the company. Win the vote to get your job and weekly pay back.'
            : 'Your draw is what’s left after wages, before bills. A new team starts on the base contract.',
        ),
      );
      body.append(
        offerRow(
          e.employer,
          e.displaced ? 'Take back Last Bus' : 'Hire former coworkers',
          e.displaced
            ? e.venture.board.warning(e.venture)
            : e.team.length + ' of 3 roles filled · See who’s ready to join',
          e.displaced ? growth : team,
        ),
      );
    } else {
      facts(
        ['Weekly pay', money(e.salary)],
        ['Next bills', money(m.wallet.bills.forecast(week))],
        ['Leverage', e.leverage + ' / 6'],
      );
      if (!e.fired && e.salary)
        body.append(
          offerRow(
            e.employer,
            'Negotiate my salary',
            'Keep your role at ' + e.title + '. Ask for a raise.',
            () => terms(e.firm),
          ),
        );
    }
    if (e.moveBlock) body.append(notes(e.moveBlock));
    if (e.away && !e.fired && !e.venture?.meeting && !e.venture?.board.required(e.venture)) {
      body.append(
        line(
          e.task.title + ' · ' + routeName(e),
          'Week ' +
            (e.turn + 1) +
            ' · Delivery ' +
            e.points +
            '/6 · Trust ' +
            e.trust +
            '/4 · ' +
            (3 - (e.turn % 3)) +
            ' weeks to review. Take the lift and sit at the table.',
        ),
      );
      track();
    }
    body.append(node('small', e.founder ? 'Leave your startup' : 'Outside offers'));
    const firmsInOrder = [1, 2, 3].filter((i) => i !== e.firm);
    if (firmsInOrder.includes(preferred))
      firmsInOrder.sort((a, b) => Number(b === preferred) - Number(a === preferred));
    for (const i of firmsInOrder) {
      const f = firms[i];
      body.append(
        offerRow(
          f,
          f.name + ' · ' + money(e.terms(i, 0).amount) + '/week',
          m.employment.towers[f.site].building + ' · ' + f.pitch,
          () => terms(i),
        ),
      );
    }
    if (!e.founder)
      body.append(
        offerRow(
          firms[STARTUP],
          'Quit & start Last Bus',
          'Hire friends, pitch investors and compete with ' + e.title + '.',
          () => confirm(STARTUP, 0),
        ),
      );
    if (e.away)
      body.append(
        offerRow(
          firms[0],
          'Return to Nightjar Labs',
          'Resume your previous projects, role and pay terms.',
          () => confirm(0, 0),
        ),
      );
    body.append(
      notes('Your purchases, friends and bills travel with you. Only a signed move changes your employer.'),
    );
  }
  function terms(to) {
    const stay = to === e.firm;
    const f = firms[to],
      current = e.salary;
    frame(stay ? 'Ask for a raise' : f.name, 'offers', true);
    const base = e.terms(to, 0);
    const people = [...m.people.known.values()].filter((p) => p.trust >= 2 && !p.fired).slice(0, 2);
    body.append(
      line(
        stay ? 'A word with payroll' : f.pitch,
        stay
          ? '“Before we talk numbers, can I just say how much we value you?”'
          : e.towers[f.site].building +
              ' · L' +
              e.towers[f.site].floor +
              ' · “We’re a family. A slightly better paid family.”',
      ),
    );
    facts(['Current / week', money(current)], ['Leverage', e.leverage + '/6']);
    body.append(
      notes(
        (people.length ? people.map((p) => p.first).join(' and ') + ' will vouch for you. ' : '') +
          'Earn leverage with proof, friends and completed work. Missed meetings hurt your case.',
      ),
    );
    if (base.blocked) body.append(notes(base.blocked));
    for (let i = 0; i < 3; i++) {
      const t = e.terms(to, i);
      const b = make('', () => confirm(to, i), 'jobRow termRow');
      b.append(
        line(
          t.name + ' · ' + money(t.amount) + '/week',
          t.note +
            ' ' +
            (t.ok
              ? 'Within reach.'
              : 'Requires ' +
                t.need +
                ' leverage. ' +
                (stay ? 'HR will turn it down.' : 'This offer will be withdrawn.')),
        ),
        node('b', change(t.amount - current)),
      );
      b.dataset.risk = String(!t.ok);
      b.disabled = !!t.blocked;
      body.append(b);
    }
    body.append(
      notes(
        'Percentages use the role’s salary band. A negotiation uses this company’s offer until a paid Nightjar milestone or another review. The pay cap is 60% above base.',
      ),
    );
  }
  function confirm(to, i) {
    const stay = to === e.firm,
      launch = to === STARTUP,
      back = to === 0 && !stay,
      f = firms[to];
    const t = launch || back ? null : e.terms(to, i);
    frame(
      launch ? 'Launch Last Bus?' : stay ? 'Send my request?' : 'Sign with ' + f.name + '?',
      'offers',
      true,
    );
    if (t) $('jobBack').onclick = () => terms(to);
    if (launch) {
      body.append(
        line(
          'Southbank · L9',
          'Start with a hospital shuttle contract. The client funds the first route. There’s no joining fee or automatic payout.',
        ),
      );
      facts(
        ['Retainer / week', money(12000)],
        ['Weekly bills', money(m.wallet.bills.forecast(week))],
        [
          'Friends ready',
          e.candidates().filter((a) => a.eligible).length +
            [...m.people.known.values()].filter((p) => !e.alumni.has(p.id) && !p.fired && p.trust >= 2)
              .length,
        ],
      );
      body.append(
        notes(
          'Your salary stops. Project revenue pays the team first. Under Growth, compete with ' +
            e.title +
            ' for clients. One day you could buy it.',
        ),
      );
    } else {
      const next = back ? Math.round(m.wallet.baseSalary * (1 + e.premiums[0] / 100)) : t.amount;
      facts(
        ['Current / week', money(e.salary)],
        ['Proposed / week', money(next)],
        ['After bills', money(next - m.wallet.bills.forecast(week))],
      );
      if (back)
        body.append(
          notes(
            'Your Nightjar assignments resume where you left them. ' +
              (!next ? 'Your dismissal still stands. Open the notebook for a new position.' : ''),
          ),
        );
      if (t)
        body.append(
          notes(
            t.ok
              ? 'The new rate starts with the next paid assignment. Past payslips are final.'
              : 'You don’t have enough leverage. This request will be declined and use the offer.',
          ),
        );
    }
    if (!stay)
      body.append(
        line(
          e.founder
            ? 'Close Last Bus and release the team'
            : (e.salary ? 'Resign from ' : 'Leave ') + e.title,
          e.founder
            ? 'You give up all company cash, routes and ownership' +
                (e.venture.acquired ? ', including ' + e.venture.rival.name : '') +
                '. You keep personal earnings and signed history. Starting again means recruiting again.'
            : 'A signed offer changes your commute, meetings and next payday. Nightjar keeps your old projects on file.',
        ),
      );
    const submit = make(
      launch
        ? 'Resign & start Last Bus'
        : stay
          ? 'Send request'
          : back
            ? 'Rejoin Nightjar Labs'
            : i
              ? 'Send counteroffer'
              : 'Accept & switch jobs',
      () => {
        const signed = e.sign(to, i);
        if (!signed) return offers();
        changed = true;
        sound.play(signed.accepted ? 'win' : 'hit');
        frame(signed.title, 'offers', true);
        body.append(
          line(
            signed.accepted ? e.title : 'Your existing contract is safe',
            signed.accepted
              ? (launch
                  ? 'Your first client needs a hospital shuttle. Use Growth to win more routes. '
                  : e.role + ' · ' + money(e.salary) + ' per week. ') +
                  (e.away ? routeName(e) : 'Your next assignment is in the inbox.')
              : 'Come back after a paid Nightjar milestone or your next company review. Other employers can still make an offer.',
          ),
        );
        if (launch)
          body.append(
            make('Hire my friends →', team, 'jobPrimary'),
            make('Grow Last Bus →', growth, 'jobButton'),
          );
        track();
        body.append(make('See all offers', offers));
      },
      'jobPrimary',
    );
    if (e.moveBlock || t?.blocked) body.append(notes(e.moveBlock || t.blocked));
    submit.disabled = !!(e.moveBlock || t?.blocked);
    body.append(submit, make('Keep my current arrangement', offers));
  }
  function team() {
    if (!e.founder) return offers();
    frame('Your founding team', 'team');
    facts(
      ['Team', e.team.length + ' / 3'],
      ['Wages / week', money(e.wages)],
      ['Next contract', positions[e.task.skill]],
    );
    body.append(
      notes(
        e.displaced
          ? 'Your team is still here. Hiring is paused until you regain the CEO seat.'
          : 'Matching the contract’s role adds ₹12,000 in client fees. Each hire brings ₹6,000 in weekly capacity. Trust of +2 or higher adds ₹1,200 each week.',
      ),
    );
    for (const h of e.team) {
      const p = m.people.roster.get(h.id);
      const row = node('div', '', 'jobRow');
      row.append(
        photo(p),
        line(
          p.name + ' · ' + positions[h.slot],
          firms[h.from].name + ' · Trust ' + p.trust + ' · ' + money(h.pay) + '/week',
        ),
        node('b', 'Hired'),
      );
      body.append(row);
    }
    if (e.displaced) {
      body.append(make('Take back Last Bus →', growth, 'jobLink'));
      return;
    }
    if (e.team.length < 3) {
      body.append(node('small', 'Former coworkers'));
      if (e.moveBlock) body.append(notes(e.moveBlock));
      const contacts = e.candidates();
      if (!contacts.length)
        body.append(
          e.team.length
            ? line(
                'Your crew is on board',
                'You can run Last Bus with this team. Step into the meeting room to win your next contract.',
              )
            : line(
                'No previous coworkers yet',
                'Go solo, or get to know people at Nightjar or another company before starting your next venture.',
              ),
        );
      else
        body.append(
          notes(
            'Build trust to +2 through calls, rides or a night out. The notebook remembers your old coworkers.',
          ),
        );
      for (const { p, from, eligible } of contacts) {
        const b = make('', () => invite(p, from), 'jobRow');
        b.append(
          photo(p),
          line(p.name, firms[from].name + ' · ' + p.role + ' · Trust ' + p.trust),
          node('b', p.fired ? 'Unavailable' : eligible ? 'Invite →' : 'Needs +2'),
        );
        b.disabled = !eligible || !!e.moveBlock;
        body.append(b);
      }
    } else body.append(notes('All three leads are in place. The team will speak in your weekly meetings.'));
    track();
  }
  function invite(p, from) {
    frame('Hire ' + p.first + '?', 'team', true);
    const weekly = p.trust >= 3 ? 8000 : 10000;
    const row = node('div', '', 'jobRow');
    row.append(
      photo(p),
      line(
        p.name + ' · ' + firms[from].name,
        p.trust >= 3
          ? '“You stood up for me. I’m in. Just promise we get weekends.”'
          : '“I know you. I also know what my rent costs. Can you cover my salary?”',
      ),
    );
    body.append(row);
    facts(['Their pay', money(weekly)], ['New payroll', money(e.wages + weekly)]);
    body.append(
      notes('Choose a permanent lead role. Wages start on your next contract and continue every week.'),
    );
    for (let slot = 0; slot < 3; slot++) {
      const used = e.team.some((h) => h.slot === slot);
      const b = make(
        (used ? 'Filled · ' : 'Hire for ') +
          positions[slot] +
          (e.task.skill === slot ? ' · Next contract' : ''),
        () => {
          if (e.hire(p.id, slot)) {
            changed = true;
            sound.play('win');
          }
          team();
        },
        e.task.skill === slot ? 'jobPrimary' : 'jobButton',
      );
      b.disabled = used;
      body.append(b);
    }
    body.append(make('Keep talking later', team, 'jobLink'));
  }
  function ledger() {
    frame('Signed history', 'ledger');
    if (!e.history.length)
      body.append(notes('Your next contract, counteroffer or hire will be recorded here.'));
    for (const r of [...e.history].reverse()) {
      if (r.kind === 'venture') {
        body.append(line('Last Bus · W' + r.week + ' · ' + r.title, r.note));
        if (r.ballot) body.append(ballots(r.ballot));
        continue;
      }
      const work = r.kind === 'work';
      const info = work
        ? (r.receipts ? money(r.receipts) + ' sales − ' + money(r.wages) + ' wages. ' : '') +
          (r.business?.weekly
            ? money(r.business.dividend) + ' dividend · ' + money(r.business.retained) + ' retained. '
            : '') +
          (r.pledge ? 'Driver pledge −' + money(r.pledge) + '. ' : '') +
          (r.label ? r.label + ' · Review ' + change(r.bonus) + '. ' : '') +
          change(r.amount) +
          ' before bills.'
        : r.amount != null
          ? change(r.amount)
          : r.rate != null
            ? money(r.rate) + ' / week'
            : firms[r.company].name;
      body.append(line(firms[r.company].name + (work ? ' · W' + r.week : '') + ' · ' + r.title, info));
    }
  }
  $('jobGrowth').onclick = growth;
  $('jobOpportunities').onclick = offers;
  $('jobLedger').onclick = ledger;
  $('jobTeam').onclick = team;
  dialog.addEventListener('close', () => onExit(changed));
  return function open(wanted) {
    m = getCity();
    if (!m || dialog.open) return;
    e = m.employment;
    changed = false;
    preferred = wanted?.company;
    if (!e.away && wanted?.route === 0) terms(0);
    else if (!e.away && wanted?.route === 1) terms(preferred);
    else if (!e.away && wanted?.route === 2) confirm(STARTUP, 0);
    else if (e.founder) growth();
    else offers();
    dialog.showModal();
    body.focus({ preventScroll: true });
    dialog.scrollTop = 0;
  };
}
