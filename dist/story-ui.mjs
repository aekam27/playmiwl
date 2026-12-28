import { threads } from './tech.mjs';

const $ = (id) => document.getElementById(id);
function element(tag, text = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
const art = ['baron', 'byte', 'pip'];
export function inboxUI({ getCity, pause, clear, readDecision }) {
  const dialog = $('storyInbox');
  let showMap = false,
    read = false;
  dialog.addEventListener('close', () => {
    if (read) readDecision();
    else if (!showMap) pause(false);
    read = false;
  });
  function show(map = false) {
    const m = getCity();
    if (!m || dialog.open) return;
    showMap = map;
    clear();
    if (!map) pause(true);
    const busy = m.story.race
      ? 'Park to leave the current race.'
      : m.job
        ? 'Finish the delivery or leave it from the map first.'
        : m.transition || m.office?.ride
          ? 'Finish the ride first.'
          : '';
    const active = m.employment.away;
    $('jobInbox').textContent = active
      ? m.employment.displaced
        ? 'Take back Last Bus →'
        : m.employment.title + (m.employment.founder ? ' · Growth & hiring →' : ' · Manage job & negotiate →')
      : 'Job offers & startup →';
    $('careerCard').hidden = $('storyList').hidden = active;
    if (active) {
      $('tenureRoute').hidden = $('careerRoute').hidden = true;
      $('inboxHint').textContent =
        m.employment.hint + ' Nightjar stories are on hold. Rejoin to continue them.';
      dialog.showModal();
      dialog.scrollTop = 0;
      return;
    }
    const a = m.review;
    const follow = (s) => {
      if (m.story !== s && !m.switchStory(s.id)) return;
      showMap = false;
      if (!busy) {
        m.pin = null;
        if (m.office?.site === s.site && !s.stage) m.office.returning = false;
        m.save();
      }
      read = (s === a && a.done) || ((s === m.career || s === m.tenure) && s.done);
      dialog.close();
    };
    const t = m.tenure,
      button = $('tenureRoute');
    button.hidden = !m.career.done;
    if (!button.hidden) {
      button.disabled = !!busy;
      button.onclick = () => follow(t);
      button.dataset.tone = t.final?.fired || t.warning ? 'risk' : t.role === 'CEO' ? 'gold' : '';
      $('tenureLabel').textContent = 'Career · ' + t.role + ' · ' + t.week.name;
      $('tenureTitle').textContent = t.done ? t.final.label : t.title;
      $('tenureHint').textContent = t.done
        ? 'View decision · ' + t.nextTitle
        : t.headline + ' · ' + t.site.building + ' · L' + t.site.floor;
    }
    const ready = a.ready,
      result = a.result;
    $('careerCard').dataset.stage = a.done
      ? result.promoted
        ? 'promoted'
        : 'passed'
      : ready
        ? 'ready'
        : 'pending';
    $('careerCount').textContent = result ? result.split + ' vote' : a.count + ' / 3 complete';
    $('careerTitle').textContent = result
      ? result.winner + ' · Head of Delivery'
      : ready
        ? 'Your panel is waiting'
        : 'One promotion. Miwl or Vesper?';
    $('careerHint').textContent = m.career.done
      ? 'Original appointment · Review the signed votes.'
      : result
        ? result.promoted
          ? 'The panel chose you to lead the team.'
          : 'Vesper got the job. Read the votes or request a new review.'
        : ready
          ? 'Harbour Hall · L5. Win two votes to become Head of Delivery.'
          : 'Finish three stories, face Vesper for promotion and start your climb to CEO.';
    if (m.career.done) $('careerTitle').textContent = 'First promotion · ' + result.winner;
    const flags = a.completed;
    [...$('careerPath').children].forEach((bar, i) => bar.classList.toggle('filed', flags[i]));
    const route = $('appraisalRoute');
    route.hidden = !ready;
    route.textContent = result
      ? 'Read the decision →'
      : a.exhibit !== null
        ? 'Resume appraisal →'
        : 'Track appraisal →';
    route.disabled = !!busy;
    route.onclick = () => follow(a);
    const career = m.career,
      chapter = $('careerRoute');
    chapter.hidden = !a.done;
    if (a.done) {
      chapter.dataset.team = career.lead ? 'lead' : 'staff';
      chapter.disabled = !!busy;
      $('careerRouteLabel').textContent = 'After the appraisal · ' + career.week.name;
      $('careerRouteTitle').textContent = career.title;
      $('careerRouteHint').textContent = career.done
        ? career.ending.title + ' · See recap'
        : career.headline + ' · ' + career.site.building + ' · L' + career.site.floor;
      chapter.onclick = () => follow(career);
    }
    const list = $('storyList');
    list.replaceChildren();
    for (const info of threads) {
      const s = m.stories[info.id],
        w = s.week;
      const current = s === m.story;
      const button = element('button');
      button.dataset.story = info.id;
      const icon = element('i');
      icon.style.backgroundImage = 'url(art/' + art[info.id] + '.webp)';
      const body = element('section');
      const header = element('header');
      const state = element(
        'em',
        w.page === 'won'
          ? 'Completed'
          : current
            ? 'Following'
            : (s.id ? s.phase : w.day || w.page !== 'choice')
              ? 'Resume'
              : 'Start',
      );
      header.append(element('small', info.from), state);
      const progress = s.id ? s.phase > 0 || s.played : !!w.day || w.page !== 'choice';
      const route = progress
        ? w.page === 'won'
          ? s.id
            ? s.outcome[0] + ' · ' + [1, 2, 4].filter((x) => x & s.played).length + '/3 endings'
            : 'The night shuttle is safe'
          : s.headline +
            ' · ' +
            (s.stage?.flight
              ? s.week.confirmations + '/' + s.airGoal + (s.id ? ' relays' : ' signatures')
              : s.destination?.building)
        : info.route;
      body.append(header, element('strong', info.title), element('span', info.subject), element('b', route));
      button.append(icon, body);
      button.disabled = !!busy && !current;
      button.setAttribute('aria-current', current ? 'true' : 'false');
      button.addEventListener('click', () => follow(s));
      list.append(button);
    }
    $('inboxHint').textContent =
      busy ||
      (m.career.done
        ? 'Every three weeks, the board reviews your career. Open the notebook to see your record.'
        : a.done
          ? 'The chapter follows the signed vote. Reopen the decision for a new appraisal.'
          : 'Play in any order. Open the notebook to see your appraisal file.');
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  return show;
}

export function labUI({ getCity, clear }) {
  const lab = $('techLab');
  let key;
  function perform(i) {
    const m = getCity();
    if (!m || !m.story.id || m.story.phase !== 1 || !m.story.dialogue) return;
    clear();
    m.story.test(i);
    m.save();
    $('city').focus({ preventScroll: true });
  }
  function draw(m) {
    const s = m.story;
    const visible = !!(s.id && s.phase === 1 && s.dialogue);
    lab.hidden = !visible;
    if (!visible) {
      key = null;
      return;
    }
    const id = [s.id, s.network, s.mistakes, s.labHint].join('|');
    if (key === id) return;
    key = id;
    $('incidentChart').hidden = s.demo;
    $('demoPhone').hidden = !s.demo;
    $('demoSignal').textContent = s.network === 0 || s.network === 4 ? '● Online' : '○ Offline';
    $('demoQueue').textContent = [
      'Ready to order',
      'No signal',
      '1 pending',
      '2 pending',
      '2 orders · Duplicate',
    ][s.network];
    $('demoPhone').dataset.state = s.network;
    $('labHint').textContent = s.labHint;
    const actions = !s.demo
      ? ['Undo 5:45 · Search update', 'Undo 5:53 · Payment retries', 'Undo 5:57 · Pip’s receipt font']
      : s.network === 4
        ? ['Reuse the order ID on retry', 'Disable the button for two seconds']
        : [s.network ? 'Reconnect' : 'Go offline', s.network >= 2 ? 'Retry order' : 'Place order'];
    $('labButtons').replaceChildren(
      ...actions.map((label, i) => {
        const b = element('button');
        b.append(element('kbd', i + 1), element('span', label));
        b.addEventListener('click', () => perform(i));
        return b;
      }),
    );
  }
  return { draw, perform };
}

export function storyNotes(m) {
  const s = m.story;
  const notes = [];
  if (s.phase > 0)
    notes.push([
      'Opening decision',
      s.demo
        ? s.first
          ? 'Saved the version history.'
          : 'Asked for a joint demo.'
        : s.first
          ? 'Shared the release history.'
          : 'Kept names out of the incident.',
    ]);
  if (s.phase > 1)
    notes.push([
      s.demo ? 'Retry test' : 'Checkout restored',
      s.demo
        ? 'Two requests shared one order ID. Only one order went through.'
        : 'Undoing the 5:53 retry change brought failures back to 0.2%.',
    ]);
  if (s.phase > 2)
    notes.push([
      s.demo ? 'Build delivered' : 'Archive secured',
      s.demo ? 'All six relays received the build.' : 'You beat Byte to the original log.',
    ]);
  if (s.done) notes.push(s.outcome);
  for (const [title, line] of notes) {
    const entry = element('li');
    entry.append(element('strong', title), line);
    $('logbook').append(entry);
  }
  $('bookTip').textContent = s.hint;
  $('bookCount').textContent =
    s.week.losses + ' setbacks · ' + [1, 2, 4].filter((x) => x & s.played).length + ' of 3 endings';
}
