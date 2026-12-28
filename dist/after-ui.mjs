import { dailyLimit, speedLimit } from './patrol.mjs';
import { planRide } from './carpool-ui.mjs';
import { agendaUI } from './agenda-ui.mjs';
import { timeLabel } from './workday.mjs';
import { venues } from './after-hours.mjs';
import { money } from './wallet.mjs';
import { offer, accept, pages, decide } from './first-job.mjs';
import { standing } from './relationships.mjs';
const $ = (id) => document.getElementById(id);
const put = (id, text) => {
  if ($(id).textContent !== text) $(id).textContent = text;
};
const el = (tag, text, style) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (style) node.className = style;
  return node;
};
function button(text, fn, id, primary = false) {
  const b = el('button', text, primary ? 'nightPrimary' : '');
  if (id) b.id = id;
  b.addEventListener('click', fn);
  return b;
}
const tabNames = ['today', 'places', 'story', 'police'];
const tabIds = ['todayTab', 'nightPlaces', 'nightStory', 'nightPolice'];
const descriptions = [
  'Neon floor · Dance for free',
  'Tasting menus from ₹4,200',
  'Campus chai · Spar for free',
  'DJ set · Invite from the club',
  'Cases & community service',
  'Candlelit dinners from ₹3,200',
];
const hint = 'Step onto the street on foot between jobs to use the free shuttle.';
export function afterUI({ getCity, pause, draw, sound }) {
  const dialog = $('afterDialog'),
    body = $('afterBody'),
    panel = $('afterGame');
  let onReturn,
    lastGame,
    stamp,
    unread = false;
  const close = () => dialog.close();
  const agenda = agendaUI({ el, button, open, body, close, go, draw });
  dialog.addEventListener('close', () => {
    const then = onReturn;
    onReturn = null;
    if (!getCity()) return;
    if (getCity().clock.report && !getCity().routine.locked) {
      getCity().clock.report = false;
      getCity().save();
    }
    pause(false);
    then?.();
  });
  tabIds.forEach((id, i) => $(id).addEventListener('click', () => open(tabNames[i])));
  function go(v) {
    const a = getCity().after;
    if (a.place === v || a.arrive(v)) {
      draw();
      open('venue');
    } else open('places');
  }
  function pin(v) {
    const m = getCity();
    if (m.pool.trip) return open('pool');
    if (m.job || m.story.race) return;
    m.pin = v;
    m.save();
    close();
  }
  function places(m, a) {
    const grid = el('div', null, 'outingGrid');
    if (m.pool.trip)
      body.append(button('Carpool · ' + m.pool.names(), () => open('pool'), 'checkRide', true));
    if (m.clock.canSleep) body.append(agenda.bedButton(m));
    body.append(el('p', a.canTravel ? 'Take the free shuttle or pin a place and get there yourself.' : hint));
    for (const [i, v] of venues.entries()) {
      const tile = el('article', null, 'nightTile');
      tile.style.setProperty('--tone', '#' + v.light.toString(16));
      const here = a.place === v;
      tile.append(
        el('small', v.type + (here ? ' · Here' : '')),
        el('h3', v.building),
        el(
          'p',
          i === 3 && a.invite
            ? a.covered
              ? 'Guest list · Free entry'
              : 'Your name is on the guest list'
            : descriptions[i],
        ),
      );
      const row = el('div', null, 'nightRow');
      const ride = button(
        here ? 'Visit' : i === 3 && !a.invite ? 'Guest list' : 'Go →',
        () => go(v),
        'go' + v.id,
        true,
      );
      ride.disabled = !a.canTravel && !here;
      const mark = button('Pin', () => pin(v), 'pin' + v.id);
      mark.disabled = !!(m.job || m.story.race) || here;
      row.append(ride, mark);
      tile.append(row);
      grid.append(tile);
    }
    body.append(grid);
    const row = el('div', null, 'nightRow');
    const back = button(
      'Shuttle to North Gate',
      () => {
        if (a.goBack()) {
          draw();
          close();
        }
      },
      'nightHome',
    );
    back.disabled = !a.canTravel;
    row.append(back, button('Return to city', close));
    body.append(row);
  }
  function intro(m, a) {
    const note = el('article', null, 'firstNote');
    note.append(
      el('div', null, 'firstPortrait'),
      el('small', 'Nightjar Labs · Offer letter'),
      el('h3', 'Miwl · Analyst'),
      el('strong', '₹12,000 a week · North Gate'),
      el('p', offer.text),
    );
    body.append(note, el('p', offer.second));
    if (!a.intro) {
      body.append(el('strong', 'Who do I sit with?'));
      offer.answers.forEach(([label], i) =>
        body.append(
          button(
            label,
            () => {
              const result = accept(a, i);
              if (result) open('welcome', onReturn, result);
            },
            'join' + i,
            !i,
          ),
        ),
      );
    } else {
      if (a.path) body.append(el('p', offer.answers[a.path - 1][1], 'afterNote'));
      body.append(button('See my story', () => open('story'), null, true));
    }
  }
  function story(m, a) {
    const entries = pages(a);
    const pending = entries.filter((page) => a.decisions[page.id] == null);
    const first = button(
      (a.intro ? 'Revisit' : 'Start') + ' my first day at Nightjar Labs →',
      () => open('intro'),
      'flashback',
    );
    if (!pending.length)
      body.append(
        el(
          'p',
          a.intro
            ? 'More pages open as you finish projects, go dancing and get reviewed.'
            : 'Meet Miwl before his first shift.',
        ),
      );
    if (pending.length) {
      const page = pending[pending.length - 1],
        card = el('article', null, 'lifePage');
      card.append(
        el('small', pending.length + ' unread · Miwl’s diary'),
        el('h3', page.title),
        el('p', page.text),
      );
      page.answers.forEach(([label, , , cost], i) => {
        const b = button(
          label + (cost ? ' · ' + money(cost) : ''),
          () => {
            const result = decide(a, page.id, i);
            if (result) open('story', null, result);
          },
          'life' + i,
          !i,
        );
        b.disabled = !!cost && m.wallet.balance < cost;
        card.append(b);
      });
      body.append(card);
    }
    body.append(first);
    const known = entries.filter((e) => a.decisions[e.id] != null);
    if (known.length) {
      const d = el('details');
      d.append(el('summary', 'Past decisions · ' + known.length));
      for (const page of known.reverse()) {
        const ans = page.answers[a.decisions[page.id]];
        d.append(el('strong', page.title), el('p', ans[0] + ' · ' + ans[1]));
      }
      body.append(d);
    }
    if (a.log.length) {
      const d = el('details');
      d.append(el('summary', 'Recent moments'));
      for (const entry of a.log.slice().reverse()) d.append(el('p', entry));
      body.append(d);
    }
  }
  function police(m, a, at) {
    const count = a.openCases,
      due = m.wallet.deliveries < a.required;
    body.append(
      el('h3', count + ' open · ' + a.cleared + ' closed'),
      el(
        'p',
        'Active tickets ' + m.patrol.tickets + '/' + dailyLimit + ' · Arrests ' + m.patrol.arrests,
        'afterNote',
      ),
      el(
        'p',
        money(m.wallet.bills.fines) +
          ' in fines · ' +
          a.pending +
          ' pending HR findings · ' +
          a.swears +
          ' outbursts',
      ),
    );
    if (count)
      body.append(
        el(
          'p',
          due
            ? 'Complete one office delivery, then report to East Precinct for sign-off.'
            : 'Your community delivery is complete. East Precinct can close your cases.',
          'afterNote',
        ),
      );
    if (at && count) {
      const b = button(
        'Sign off community service',
        () => {
          if (a.service()) open('venue', null, a.log.at(-1));
        },
        'signOff',
        true,
      );
      b.disabled = due;
      body.append(b);
    }
    if (!at) {
      const b = button('Visit East Precinct →', () => go(venues[4]), 'toPrecinct', true);
      b.disabled = !a.canTravel;
      body.append(b);
    }
    body.append(
      el(
        'p',
        'Keep right and stay under ' +
          speedLimit +
          ' km/h. Speeding costs ₹500, driving the wrong way ₹750 and a high-speed rear-end crash ₹1,500. Closed-course races are exempt.',
      ),
      el(
        'p',
        'Press E or tap Pull over to stop and pay. Keep driving to flee. Open a 46 m gap for 1.5 seconds to lose the patrol. Get caught or surrender after fleeing and you face arrest and the original fine.',
      ),
      el(
        'p',
        'Three tickets in a day, driving after drinking (₹3,000), or a street fight (₹8,000) mean arrest and up to an hour in custody. Take a cab after drinks.',
      ),
      el(
        'p',
        'Each fight adds one HR finding. Two mean dismissal at review. Closing a case leaves the report on file.',
      ),
    );
    if (!a.cases.length) body.append(el('p', 'Clean record. Practise at Last Bench to keep it that way.'));
    for (const entry of [...a.cases].reverse()) body.append(el('p', entry, 'caseEntry'));
  }
  function carpoolExit(m) {
    const p = m.pool;
    body.append(
      button(
        m.clock.drinks ? 'Call cabs for everyone' : 'Drive everyone home →',
        () => {
          p.returnRide();
          close();
        },
        'driveHome',
        true,
      ),
    );
    if (m.after.invite && p.venue === venues[0] && !m.clock.drinks)
      body.append(
        button(
          'Drive to Daybreak Terrace →',
          () => {
            p.returnRide(true);
            close();
          },
          'driveParty',
        ),
      );
  }
  function venue(m, a) {
    const v = a.place;
    if (v === venues[4]) return police(m, a, true);
    const group = m.pool.atVenue;
    if (group) body.append(el('p', 'Carpool · ' + m.pool.names(), 'afterNote'));
    const label = el('label', group ? 'Talk to' : 'Bring a coworker');
    const select = el('select');
    select.id = 'nightGuest';
    for (const p of group
      ? m.pool.crew
      : new Set([a.guest, m.people.roster.get(11), ...m.people.known.values()])) {
      if (p.fired) continue;
      const option = el('option', p.name + ' · ' + standing(p.trust) + ' (' + p.trust + ')');
      option.value = p.id;
      select.append(option);
    }
    select.value = a.guestId;
    select.onchange = () => {
      a.chooseGuest(Number(select.value));
      open('venue');
    };
    label.append(select);
    body.append(label);
    if (v === venues[3] && !a.invite) {
      body.append(
        el('p', 'Guest list only. Dance or order a drink at Off the Clock for an invitation.', 'afterNote'),
        button('Go to the club →', () => go(venues[0]), 'toClub', true),
      );
      return;
    }
    if (v === venues[0] || v === venues[3])
      body.append(
        el(
          'p',
          (v === venues[3]
            ? 'Faster set · Tap in green and hit 7 of 12 beats. '
            : 'Tap in green. Hit 7 of 12 beats for free entry to the after-party. ') +
            'Best · ' +
            a.best +
            '/12.',
        ),
      );
    if (v === venues[2])
      body.append(
        el(
          'p',
          'Learn to block high swings and dodge low ones. Jab when there’s an opening. Practice leaves no police record.',
        ),
      );
    if (v.type === 'Dinner')
      body.append(
        el(
          'p',
          v === venues[1]
            ? 'Saffron risotto, smoked paneer and rose kulfi. The chef’s table includes a kitchen tour.'
            : 'A table by the water. Try the truffle ravioli or the five-course menu with a dark chocolate soufflé.',
        ),
      );
    agenda.venuePlan(m);
    a.choices.forEach(([kind, title, cost], i) => {
      const b = button(
        title + ' · ' + (cost ? money(cost) : 'Free'),
        () => {
          const result = a.act(i);
          if (result === true) {
            close();
            return;
          }
          if (result) open('venue', null, result);
        },
        'outing' + i,
        m.pool.welcome ? cost === 0 : !i,
      );
      b.disabled = cost > m.wallet.balance || m.clock.closing;
      body.append(b);
    });
    if (group) {
      carpoolExit(m);
      return;
    }
    if (m.clock.canSleep) body.append(agenda.bedButton(m));
    if (a.invite && v === venues[0])
      body.append(button('Your invite · Daybreak Terrace →', () => go(venues[3]), 'toParty'));
    if (a.choices.some((c) => c[2] > m.wallet.balance))
      body.append(el('p', 'Need more cash? Office deliveries pay ₹6,000 before daily costs.', 'nightTip'));
    body.append(
      el(
        'p',
        a.lastSocial.get(a.guest.id) === m.clock.socialDay
          ? 'You’ve bonded today. Earn more trust after another workday.'
          : 'A good night builds trust once per coworker per workday.',
        'nightTip',
      ),
    );
  }
  function open(page = 'places', then = null, note = '') {
    const m = getCity(),
      a = m?.after;
    if (!m || a.game || m.routine.busy) return;
    if (m.routine.inBed && page === 'today') page = 'wake';
    if (m.routine.inBed && !['wake', 'intro', 'welcome', 'story', 'pool'].includes(page)) return;
    if (page === 'venue' && !a.place) page = 'places';
    if (!dialog.open) {
      pause(true, false);
      onReturn = then;
    }
    const v = page === 'venue' ? a.place : null;
    const titles = {
      pool: m.pool.trip ? 'Your carpool' : m.pool.evening ? 'Team night out' : 'Morning carpool',
      today: 'Today’s schedule',
      wake: m.clock.missedCount ? 'You slept through the alarm' : 'Good morning, Miwl',
      intro: offer.title,
      welcome: 'First day at North Gate',
      places: 'After hours',
      story: 'Life outside work',
      police: 'East Precinct',
      result: 'Back in the city',
      custody: 'You were arrested',
    };
    const first = page === 'intro' || page === 'welcome';
    if (page !== 'wake' && m.clock.report && !m.routine.locked) {
      m.clock.report = false;
      m.save();
    }
    dialog.dataset.page = page;
    dialog.style.setProperty('--tone', v ? '#' + v.light.toString(16) : '#94efd9');
    put(
      'afterKicker',
      first
        ? 'Harbour City · Fresh out of college'
        : (page === 'wake'
            ? 'Day ' + m.clock.day
            : page === 'today'
              ? m.wallet.role
              : m.clock.label + ' · ' + (v ? v.type : m.wallet.role)) +
            '  /  ' +
            money(m.wallet.balance) +
            (m.wallet.overdue ? ' · ' + money(m.wallet.overdue) + ' overdue' : ''),
    );
    put('afterTitle', v ? v.building : titles[page]);
    $('afterTabs').hidden = first || m.routine.inBed || page === 'pool';
    tabIds.forEach((id, i) => $(id).setAttribute('aria-pressed', String(tabNames[i] === page)));
    $('nightStory').classList.toggle(
      'unread',
      pages(a).some((p) => a.decisions[p.id] == null),
    );
    body.replaceChildren();
    if (note) body.append(el('p', note, 'afterNote'));
    if (page === 'pool') planRide(m, { el, button, open, close, body });
    if (page === 'wake') sound.play(m.clock.missed ? 'alarm' : 'ding');
    if (page === 'today' || page === 'wake') agenda.card(m, page === 'wake');
    if (page === 'intro') intro(m, a);
    if (page === 'welcome')
      body.append(
        el(
          'p',
          m.routine.inBed
            ? 'Wake up at Quay Flats. Use the gold button or E to get ready, then drive to North Gate for the 9 AM stand-up. Tap the clock to check your schedule.'
            : 'Walk through North Gate for the 9 AM stand-up. Tap the clock or press H for meetings, evening plans and sleep. Take the lift for your first assignment. After work, press G to meet friends in Eastbank.',
        ),
        button('Start my shift →', close, 'firstShift', true),
      );
    if (page === 'places') places(m, a);
    if (page === 'venue') venue(m, a);
    if (page === 'police') police(m, a, false);
    if (page === 'story') story(m, a);
    if (page === 'custody') {
      body.append(
        el('p', 'Released from East Precinct at ' + m.clock.label + ' · Case ' + a.incidents + ' on file.'),
        button('Leave the precinct →', close, 'leavePrecinct', true),
        button('View police file', () => open('police'), 'readFile'),
      );
    }
    if (page === 'result') {
      if (m.pool.atVenue) carpoolExit(m);
      else if (a.invite && a.place === venues[0])
        body.append(button('Go to the after-party →', () => go(venues[3]), 'toParty', true));
      if (m.clock.canSleep && !m.pool.atVenue) agenda.nightPlan(m, false);
      if (a.place) body.append(button('Back to ' + a.place.building, () => open('venue'), 'again'));
      body.append(button('Return to city', close, 'nightReturn'));
    }
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector('[data-close]').focus({ preventScroll: true });
  }
  function leave() {
    const a = getCity()?.after;
    if (!a?.game) return;
    a.finish('leave');
    $('city').focus({ preventScroll: true });
  }
  $('nightLeave').onclick = leave;
  $('barReturn').onclick = () => {
    leave();
    open('venue');
  };
  $('nightSleep').onclick = () => {
    leave();
    const m = getCity();
    if (m.pool.atVenue) m.pool.returnRide();
    else agenda.sleep(m);
  };
  $('nightInvite').onclick = () => {
    leave();
    const m = getCity();
    if (m.pool.atVenue) m.pool.returnRide(true);
    else go(venues[3]);
  };
  const moves = [0, 1, 2].map((i) => {
    const b = $('night' + i);
    b.onclick = () => {
      getCity()?.after.move(i);
      $('city').focus({ preventScroll: true });
    };
    return b;
  });
  function key(e, k) {
    if (k === 'tab') return;
    if (e.target.tagName === 'BUTTON' && k === 'enter') return;
    e.preventDefault();
    if (e.repeat) return;
    if (k === 'escape') return leave();
    const code = ['1', '2', '3'].indexOf(k);
    getCity().after.move(code >= 0 ? code : ['a', 'd', ' '].indexOf(k));
  }
  function hud(m) {
    const a = m.after,
      g = a.game;
    if (lastGame !== g) {
      panel.hidden = !g;
      $('city').classList.toggle('afterPlaying', !!g);
      lastGame = g;
      if (g) {
        panel.classList.toggle('nightChat', !!g.social);
        const pooled = m.pool.atVenue;
        put('nightInvite', pooled ? 'Drive to the after-party →' : 'Take the shuttle to the after-party →');
        $('nightInvite').hidden =
          !!(pooled && m.clock.drinks) || !(g.social && g.origin === venues[0] && a.invite);
        const place = g.kind === 'fight' ? g.person.b.building : g.origin.building;
        put('nightSpot', m.clock.label + ' · ' + place + ' · ' + (pooled ? m.pool.names() : g.person.name));
        $('lastCall').hidden = !g.social || m.clock.now < 1080;
        $('barReturn').hidden = g.origin !== venues[0] || m.clock.closing;
        put('nightSleep', pooled ? (m.clock.drinks ? 'Call cabs' : 'Drive everyone home') : 'Ride home');
        put('nightLeave', g.social ? 'Done' : 'Leave');
        const names = g.fight ? ['Jab', 'Block', 'Dodge'] : ['Left', 'Right', 'Spin'];
        moves.forEach((b, i) => {
          b.textContent = i + 1 + '  ' + names[i];
        });
        if (g.social) {
          put('nightCue', g.menu);
          put(
            'nightScore',
            money(g.price) +
              ' · ' +
              money(m.wallet.balance) +
              ' left' +
              (g.change ? ' · Trust +' + g.change : ''),
          );
          put('nightFeedback', g.remark);
        }
      }
    }
    if (!g) {
      const c = m.clock;
      if (c.report && !dialog.open && !m.routine.locked) open('wake');
      const clock = $('dayClock');
      clock.hidden = !!m.office?.seated || !!m.story.race || !!m.story.inHearing;
      if (!clock.hidden) {
        put('dayTime', timeLabel(m.routine.displayTime));
        const next = c.next;
        put(
          'dayNext',
          m.routine.motion?.kind === 'sleep'
            ? 'Sleeping'
            : m.routine.inBed
              ? 'Alarm'
              : c.closing
                ? 'Last shuttle'
                : next
                  ? next.at === 540
                    ? '9 AM · Stand-up'
                    : '11 AM · Handover'
                  : c.now >= 1080
                    ? c.wake >= 570
                      ? 'Late alarm'
                      : m.atHome
                        ? 'Sleep'
                        : 'Go home'
                    : c.makeup
                      ? 'Catch up'
                      : 'Schedule',
        );
        const period = c.periodAt(m.routine.displayTime);
        if (clock.dataset.period !== period) clock.dataset.period = period;
        clock.classList.toggle('late', !!c.makeup || (c.now >= 1080 && c.wake >= 570));
      }
      if (a.outcome && !m.routine.locked) {
        const { line, kind } = a.outcome;
        a.outcome = null;
        open(kind === 'custody' ? 'custody' : 'result', null, line);
        return true;
      }
      $('openAfter').hidden = !!m.office?.seated || !!m.story.race || !!m.story.inHearing;
      const current = [
        a.intro,
        m.wallet.milestones,
        m.review.done,
        m.career.done,
        m.tenure.records.length,
        m.tenure.done,
        !!a.nights,
        !!m.wallet.overdue,
        a.log.length,
        a.log.at(-1),
      ].join('/');
      if (current !== stamp) {
        stamp = current;
        unread = !a.intro || pages(a).some((page) => a.decisions[page.id] == null);
        $('openAfter').classList.toggle('unread', unread);
      }
      return false;
    }
    if (g.social) return true;
    const fighting = g.fight,
      counter = fighting && g.t >= 1.35;
    const score = fighting
      ? 'Miwl ' +
        g.hp +
        '  ·  ' +
        g.person.first +
        ' ' +
        g.rival +
        '  /  ' +
        (g.kind === 'spar' ? 'Practice' : 'Fight')
      : 'Beat ' + (g.round + 1) + ' / 12  ·  ' + g.hit + ' on time';
    put('nightScore', score);
    put('nightCue', a.cue);
    put(
      'nightFeedback',
      g.feedback || (fighting ? 'Defend in green, then jab' : 'Tap in green · Hit 7 to win'),
    );
    const beat = $('nightBeat');
    const span = fighting ? 2.72 : 1.15;
    beat.style.setProperty('--beat', (100 * g.t) / span + '%');
    beat.style.setProperty('--from', fighting ? (counter ? '49.6%' : '14%') : '44.35%');
    beat.style.setProperty('--to', fighting ? (counter ? '88.24%' : '49.6%') : '86.08%');
    moves.forEach((b, i) => b.classList.toggle('cue', counter ? !!g.opening && i === 0 : a.target === i));
    return true;
  }
  return { go, open, hud, key };
}
