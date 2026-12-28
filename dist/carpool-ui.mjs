import { address, nights } from './carpool.mjs';
import { venues } from './after-hours.mjs';

export function planRide(m, { el, button, open, close, body }) {
  const p = m.pool,
    evening = p.evening;
  const route = el('div', null, 'rideRoute');
  const road = (...places) => {
    route.replaceChildren(
      ...places.map((place, i) => {
        const stop = el('span', place);
        stop.classList.toggle('next', !i);
        return stop;
      }),
    );
  };
  if (p.trip) {
    const t = p.trip;
    const homes = (ids) => ids.map((id) => address(id).building);
    const rest = t.ids.slice(t.index);
    if (t.stage === 'pickup' || t.stage === 'office')
      road(...(t.stage === 'pickup' ? homes(rest) : []), p.site.building);
    else
      road(
        ...(t.stage === 'meet' ? [p.site.building] : []),
        ...(t.terrace
          ? [venues[3].building]
          : ['drop', 'return'].includes(t.stage)
            ? []
            : [p.venue.building]),
        ...homes(rest),
        m.residence.building,
      );
    body.append(
      el('h3', p.names(t.stage === 'drop' ? rest : t.ids)),
      route,
      el('p', p.hint?.join(' · '), 'nightTip'),
    );
    if (p.atVenue) {
      body.append(
        button('Visit ' + p.venue.building, () => open('venue'), 'rideVisit', true),
        button(
          m.clock.drinks ? 'Call cabs for everyone' : 'Head back to the car',
          () => {
            p.returnRide();
            close();
          },
          'rideHome',
        ),
      );
    } else body.append(button('Continue trip', close, 'rideContinue', true));
    if (!p.animation)
      body.append(
        button(
          'End trip · Everyone finds a ride',
          () => {
            p.cancel();
            close();
          },
          'rideCancel',
        ),
      );
    return;
  }
  if (p.afterWork) {
    road(m.clock.site.building, 'Dinner or dancing', 'Drop-offs', m.residence.building);
    body.append(
      el(
        'p',
        p.names(p.morning) +
          ' can join you again this evening. Finish your shift and choose a venue, or keep working and come back at 6 PM.',
      ),
      button(
        m.clock.pending ? 'Attend meetings & work until 6 PM' : 'Work until 6 PM',
        () => {
          if (m.clock.evening()) open('pool');
        },
        'rideFinish',
        true,
      ),
      button('Keep working', close),
    );
    return;
  }
  if (!p.available) {
    const done = evening ? p.home : p.morning;
    body.append(
      el(
        'p',
        done.length
          ? p.names(done) + (evening ? ' made it home.' : ' made it to work. Invite them out at 6 PM.')
          : m.clock.drinks
            ? 'Take the shuttle tonight. Carpool opens again tomorrow.'
            : m.clock.off && !evening
              ? 'No shift today. Make evening plans from 6 PM.'
              : 'Finish your current activity and return to your car or go on foot.',
        'afterNote',
      ),
    );
    body.append(
      button('Today’s schedule', () => open('today'), 'rideAgenda', true),
      button('Back to the city', close),
    );
    return;
  }
  const people = p.contacts,
    morning = p.morning.filter((id) => people.some((p) => p.id === id)),
    picks = new Set(evening && morning.length ? morning : people.slice(0, 2).map((a) => a.id));
  const cards = el('div', null, 'ridePeople'),
    choices = el('div', null, 'ridePlaces');
  const status = el('p', null, 'nightTip');
  status.setAttribute('aria-live', 'polite');
  const bond = el('p', null, 'nightTip');
  const count = el('strong');
  const row = el('div', null, 'rideRow');
  row.append(el('b', evening ? 'Who’s coming out?' : 'Who needs a lift?'), count);
  let venue = evening && p.welcomeUsed && m.wallet.balance < 4200 ? venues[0] : venues[1];
  const start = button(
    '',
    () => {
      if (p.start([...picks], venue)) close();
    },
    'rideStart',
    true,
  );
  const update = () => {
    count.textContent = picks.size + ' / 2 seats';
    bond.hidden = picks.size !== 2;
    if (!bond.hidden)
      bond.textContent = m.rideTalk.backseat.label([...picks]) + ' · They may ask you to take sides.';
    for (const [i, card] of [...cards.children].entries()) {
      const checked = picks.has(people[i].id);
      card.setAttribute('aria-pressed', String(checked));
      card.disabled = !checked && picks.size >= 2;
      card.lastChild.textContent = checked ? '✓' : '+';
    }
    for (const b of choices.children) b.setAttribute('aria-pressed', String(b.id === 'ridePlace' + venue.id));
    const fare =
      venue.type === 'Dinner'
        ? p.welcomeUsed
          ? venue === venues[1]
            ? 4200
            : 3200
          : 0
        : venue === venues[3] && !m.after.covered
          ? 1200
          : 0;
    const unaffordable = evening && fare > m.wallet.balance;
    const stops = [...picks].map(address);
    if (evening)
      road((m.office?.site ?? m.clock.site).building, venue.building, 'Drop-offs', m.residence.building);
    else {
      const loc = m.atHome ? m.residence : m.car;
      stops.sort((a, b) => Math.abs(a.x - loc.x) - Math.abs(b.x - loc.x));
      road(
        m.atHome ? m.residence.building : 'My car',
        ...new Set(stops.map((s) => s.building)),
        m.clock.site.building,
      );
    }
    start.disabled = !picks.size || unaffordable;
    start.textContent = !picks.size
      ? 'Pick a coworker'
      : unaffordable
        ? 'Choose a different venue'
        : evening
          ? 'Meet at the car →'
          : 'Start pickups →';
    status.textContent = unaffordable
      ? 'Short on cash? The dance floor at Off the Clock is free.'
      : evening
        ? 'You’re driving. Stick to soft drinks to take everyone home, or call cabs after a highball.'
        : 'Reach the office before 9:30 AM for a trust boost. Invite your passengers out after work at 6 PM.';
  };
  for (const a of people) {
    const b = button(
      '',
      () => {
        picks.has(a.id) ? picks.delete(a.id) : picks.add(a.id);
        update();
      },
      'rideGuest' + a.id,
    );
    const text = el('span');
    text.append(
      el('b', a.name),
      el('small', address(a.id).building + ' · ' + (a.trust >= 0 ? '+' : '') + a.trust + ' trust'),
    );
    const avatar = el('i', a.first[0]);
    avatar.style.backgroundColor = ['#f19c85', '#8fd7ff', '#b2e587', '#f6c76b', '#c2acff'][a.style % 5];
    b.append(avatar, text, el('strong'));
    cards.append(b);
  }
  body.append(route, row, cards);
  if (evening) {
    for (const v of nights) {
      if (v === venues[3] && !m.after.invite) continue;
      const b = button(
        '',
        () => {
          venue = v;
          update();
        },
        'ridePlace' + v.id,
      );
      b.append(
        el('b', v.building),
        el(
          'small',
          v.type === 'Dinner'
            ? !p.welcomeUsed
              ? 'Welcome dinner · Free'
              : v === venues[1]
                ? 'Dinner · ₹4,200'
                : 'Dinner · ₹3,200'
            : v === venues[0]
              ? 'Dancing · Free'
              : m.after.covered
                ? 'Party · Free'
                : 'Party · ₹1,200',
        ),
      );
      choices.append(b);
    }
    body.append(el('b', 'Where to?'), choices);
  }
  body.append(
    bond,
    status,
    start,
    el('p', 'Tap Join in or Reply, or press T to talk while the drive is paused.', 'nightTip'),
  );
  if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
    const voice = button(
      '',
      () => {
        m.rideTalk.voice = !m.rideTalk.voice;
        m.save();
        showVoice();
      },
      'rideVoice',
    );
    const showVoice = () => {
      voice.setAttribute('aria-pressed', String(m.rideTalk.voice));
      voice.textContent = m.rideTalk.voice
        ? 'Passenger voices on · Device audio'
        : 'Passenger voices off · Tap to enable';
    };
    showVoice();
    body.append(voice);
  }
  update();
}
