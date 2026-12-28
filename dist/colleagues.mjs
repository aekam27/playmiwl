import { openRepair, repairLabel, witnessButton } from './reconcile-ui.mjs';
import { finding } from './plots.mjs';
import { coalitionHearing } from './alliance-ui.mjs';
import { names } from './alliances.mjs';
import { tenureNotes } from './tenure-ui.mjs';
import { chapterNotes } from './career-ui.mjs';
import { reviewNotes } from './appraisal-ui.mjs';
import { standing, side } from './relationships.mjs';

const $ = (id) => document.getElementById(id);
const make = (tag, text) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
};
function portrait(p, element = make('i')) {
  element.className = 'badgePhoto';
  element.setAttribute('aria-hidden', 'true');
  element.style.setProperty('--portrait', (p.style * 100) / 6 + '%');
  return element;
}
const values = (p) => (p.id % 2 ? 'Values discretion' : 'Values speaking up');

export function meetingVoices(m, show) {
  const people = m.people;
  const lines = show
    ? (m.story.voices ?? people.lines(people.preview))
    : people.delivery
      ? people.deliveryLines()
      : [];
  // Keep the person on the floor in sync with the speaking card. Resolve
  // the roster once per change of agenda, outside the animation loop.
  if (m.office) m.office.staffVoice = show && m.story === m.employment ? (lines[0]?.p ?? null) : null;
  const panel = $('meetingVoices');
  panel.hidden = !lines.length;
  panel.replaceChildren();
  const hearing = coalitionHearing(m, panel, lines);
  if (show) witnessButton(m, panel);
  if (hearing) return;
  for (const { p, kind, line, effect, enemy, board } of lines) {
    const entry = make('section');
    const ride = m.rideTalk.testimony(p.id, kind);
    const reaction =
      m.story.pressure?.testimony(p.id, kind === 'friend') ??
      m.people.fallout.testimony(p.id, kind === 'friend');
    entry.dataset.stance = kind;
    const text = make('section');
    text.append(
      make(
        'b',
        p.name +
          (board
            ? ' · Staff witness'
            : kind === 'friend'
              ? '  ·  Speaks up'
              : reaction
                ? ' · Changed sides'
                : ride
                  ? ' · Repeats your words'
                  : '  →  ' + enemy + '  ·  Leaked message'),
      ),
      make('q', board ? line : (reaction ?? ride ?? line)),
      make('strong', effect),
    );
    entry.append(portrait(p), text);
    panel.append(entry);
  }
}

function contactHistory(m, chatFromBook) {
  const social = m.people,
    week = m.story.week;
  const known = [...social.known.values()].reverse();
  const friends = known.filter((p) => !p.fired && p.trust >= 2).length,
    gossip = known.filter((p) => !p.fired && p.trust <= -2).length;
  $('contactCount').textContent =
    (m.story === m.career && m.career.lead && m.career.filed ? 'Team & coworkers · ' : 'Coworkers · ') +
    friends +
    (friends === 1 ? ' friend' : ' friends') +
    ' · ' +
    gossip +
    ' gossiping';
  $('contactTip').textContent = known.length
    ? 'Trust reaches friendship at +2 and gossip at −2. Your closest friend and strongest critic can both weigh in. ' +
      (social.open
        ? week.page === 'won'
          ? m.story.id
            ? 'Open another story to check in again.'
            : 'Finish a new delivery to check in again.'
          : 'Check in as the story unfolds.'
        : 'Return on foot between meetings to check in.')
    : 'Walk up to a coworker and tap Talk or press T. Each person remembers how you handle their problems and what you say in meetings.';
  const list = $('contactList');
  list.replaceChildren();
  for (const p of known) {
    const row = make('li'),
      details = make('div');
    row.dataset.stance = side(p.trust);
    if (p.fired) {
      row.dataset.stance = 'gossip';
      details.append(
        make('b', p.name + ' · Fired'),
        make('small', p.b.building + ' · Former employee'),
        make('span', 'Left after the HR decision. No longer votes or takes calls.'),
      );
      row.append(portrait(p), details);
      list.append(row);
      continue;
    }
    details.append(
      make('b', p.name + ' · ' + standing(p.trust) + ' (' + (p.trust > 0 ? '+' : '') + p.trust + ')'),
      make('small', p.b.building + ' · ' + p.role),
      make(
        'span',
        p.memory
          ? 'Miwl chose “' + social.remember(p) + '”'
          : p.met
            ? 'Met Miwl outside work.'
            : social.team.includes(p)
              ? 'Assigned to your payroll team.'
              : 'Worked with you on a project.',
      ),
    );
    if (p.demoted)
      details.append(make('em', 'Demoted to a junior role. Can co-sign but has no individual vote.'));
    const t = social.fallout.history.findLast((row) => row.target === p.id);
    if (t)
      details.append(
        make(
          'em',
          !t.reply
            ? 'Waiting for a reply in Office chat.'
            : t.repair
              ? repairLabel(m, t)
              : t.turned
                ? 'Sided with ' + social.roster.get(t.ally).first + ' after the rumour.'
                : t.after < t.before
                  ? 'Lost trust after the rumour.'
                  : 'Stood by Miwl after the rumour.',
        ),
      );
    const circle = social.alliances.circles.find((c) => c.ids.includes(p.id));
    if (circle) {
      const partners = names(
        social.roster,
        circle.ids.filter((id) => id !== p.id),
      );
      const spoke = social.alliances.active?.[circle.sign > 0 ? 'defend' : 'oppose'].includes(p.id);
      details.append(
        make(
          'em',
          (spoke ? (circle.sign > 0 ? 'Defending you with ' : 'Challenging you with ') : 'Sitting out · ') +
            partners,
        ),
      );
    }
    const ride = m.rideTalk.latest(p.id);
    if (ride) {
      details.append(
        make('span', 'In the car · ' + (ride.sign ? '“' + m.rideTalk.words(ride) + '”' : 'Miwl listened.')),
        make('em', m.rideTalk.summary(ride)),
      );
    }
    const pair = m.rideTalk.backseat.latest(p.id);
    if (pair)
      details.append(
        make(
          'span',
          m.rideTalk.backseat.label(pair.ids, pair.bond) + ' · ' + m.rideTalk.backseat.words(pair),
        ),
        make('em', m.rideTalk.backseat.summary(pair)),
      );
    const response = social.reaction(p, week);
    if (response) details.append(make('em', response));
    row.append(portrait(p), details);
    if (social.open) {
      const talk = make(
        'button',
        p.memory?.beat !== social.beat ? 'Check in' : p.memory.last === null ? 'Continue' : 'Read',
      );
      talk.setAttribute('aria-label', talk.textContent + ' · ' + p.name);
      talk.addEventListener('click', () => chatFromBook?.(p));
      row.append(talk);
    }
    list.append(row);
  }
  const history = $('logbook');
  history.querySelectorAll('.voices').forEach((x) => x.remove());
  for (let i = 0; i < social.meetings.length; i++) {
    const remarks = social.lines(i, true);
    if (!remarks.length && !social.alliances.minutes[i]?.exposed) continue;
    const li = make('li');
    li.className = 'voices';
    li.append(
      make(
        'strong',
        [
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Board vote',
          'Appeal',
          'Friday Deploy',
          'Checkout',
          'Postmortem',
          'The Stolen Demo',
          'Test flight',
          'Showtime',
        ][i] + '  ·  In the room',
      ),
    );
    const groups = social.alliances.minutes[i];
    if (groups)
      for (const side of ['defend', 'oppose']) {
        if (!groups[side].length) continue;
        const line = make(
          'span',
          side === 'oppose' && groups.exposed
            ? finding(social.roster, groups.exposed)
            : names(social.roster, groups[side]) +
                (side === 'defend' ? ' defended Miwl together.' : ' objected together.'),
        );
        line.dataset.stance = side === 'defend' ? 'friend' : 'gossip';
        li.append(line);
      }
    for (const { p, kind, effect, enemy } of remarks) {
      const row = make(
        'span',
        p.name +
          (kind === 'friend' ? ' backed Miwl' : ' tipped off ' + enemy) +
          ' · ' +
          (i === 5 && social.spoke && kind === 'friend' ? 'Spoke for Miwl and saved the vote' : effect),
      );
      row.dataset.stance = kind;
      li.append(row);
    }
    history.append(li);
  }
}

export function colleagueUI({ getCity, getView, clear, paused }) {
  const ui = $('city'),
    dialog = $('coworkerDialog'),
    talk = $('talkNearby'),
    marker = $('talkMarker');
  const buttons = [$('workerFirst'), $('workerSecond')];
  let focus,
    nearby = [],
    remote = false,
    group = [];
  function nextPerson(social) {
    const others = social.nearby();
    group = group.filter((p) => others.includes(p));
    for (const p of others) if (!group.includes(p)) group.push(p);
    return group.length > 1 ? group[(group.indexOf(social.current) + 1) % group.length] : null;
  }
  function render() {
    const social = getCity().people,
      p = social.current,
      exchange = social.exchange,
      done = exchange.round === 2;
    const a = getCity().after;
    const repair = $('workerRepair');
    const incident = social.fallout.history.findLast((e) => e.target === p.id && e.turned);
    repair.hidden =
      !incident || !social.fallout.repair.available(incident) || incident.repair?.stage === 'filed';
    if (!repair.hidden) {
      repair.textContent = repairLabel(getCity(), incident) + '  →';
      repair.onclick = () => openRepair(getCity(), incident, 'read', render);
    }
    $('speakFreely').hidden = remote;
    $('speakFreely').open = false;
    $('speakResult').textContent = '';
    const used = a.lastSocial.get(p.id) === getCity().clock.socialDay;
    $('sayJoke').textContent = used ? 'Joke · Catch up after the next workday' : 'Joke · “' + a.joke + '”';
    $('sayJoke').disabled = used;
    $('saySwear').textContent = 'Swear · “' + a.swear + '” · Trust −2';
    $('startFight').textContent = 'Start a fight · Arrest · ₹8,000 · Trust −3';
    dialog.dataset.stance = side(p.trust);
    dialog.classList.toggle('remote', remote);
    portrait(p, $('workerPhoto'));
    $('workerRole').textContent = (remote ? 'Message · ' : '') + (p.demoted ? 'Junior · ' : '') + p.role;
    $('workerName').textContent = p.name;
    $('trustLabel').textContent = standing(p.trust);
    $('trustMeter').setAttribute('aria-valuenow', p.trust);
    $('trustMeter').setAttribute('aria-valuetext', standing(p.trust) + ', trust ' + p.trust);
    $('trustMeter').style.setProperty('--trust', (p.trust + 4) * 12.5 + '%');
    const memory = !exchange.round && getCity().rideTalk.backseat.recall(p.id);
    $('workerLine').textContent = '“' + (memory ? memory + ' ' : '') + exchange.line + '”';
    $('workerResult').hidden = !done;
    $('workerResult').textContent = exchange.note;
    $('workerReplies').hidden = done;
    $('workerHint').textContent = [social.change, done ? 'In notebook' : values(p)]
      .filter(Boolean)
      .join(' · ');
    $('workerDone').hidden = !done;
    $('workerDone').textContent = remote ? 'Notebook' : 'Back to work';
    const next = $('workerNext');
    const other = !remote && nextPerson(social);
    next.hidden = !other;
    if (other) next.textContent = 'Talk to ' + other.first + ' →';
    if (!done)
      buttons.forEach((button, i) => (button.querySelector('span').textContent = exchange.options[i]));
    if (dialog.open) (done ? $('workerDone') : buttons[0]).focus({ preventScroll: true });
  }
  function begin(p, fromBook = false) {
    const m = getCity();
    if (!m || paused() !== fromBook || !m.people.begin(p, fromBook)) return;
    if (!dialog.open) group = m.people.nearby();
    remote = fromBook;
    clear();
    render();
    if (!fromBook) ui.classList.add('chatting');
    if (!dialog.open) {
      dialog.showModal();
      ($('workerReplies').hidden ? $('workerDone') : buttons[0]).focus({ preventScroll: true });
    }
    dialog.scrollTop = 0;
  }
  const history = (m) => contactHistory(m, (p) => begin(p, true));
  function answer(i) {
    const m = getCity();
    if (!m?.people.answer(i)) return;
    m.save();
    render();
  }
  function next() {
    if (remote) return;
    const social = getCity().people;
    const other = nextPerson(social);
    if (other) begin(other);
  }
  for (const [id, kind] of [
    ['sayJoke', 'joke'],
    ['saySwear', 'swear'],
    ['startFight', 'fight'],
  ]) {
    $(id).addEventListener('click', () => {
      const m = getCity();
      if (!m || remote || !dialog.open) return;
      if (kind === 'fight' && !$(id).textContent.startsWith('Confirm')) {
        $(id).textContent = 'Confirm fight · Arrest, HR +1, ₹8,000 fine';
        $('speakResult').textContent =
          'You’ll lose up to an hour in custody and get a permanent police record. The fine can put you in debt.';
        return;
      }
      const result = m.after.meet(m.people.current, kind);
      if (!result) return;
      if (kind === 'fight') {
        dialog.close();
        clear();
        return;
      }
      m.people.gesture = { kind, at: m.time };
      render();
      $('speakFreely').open = true;
      $('speakResult').textContent = result;
      $('speakFreely').querySelector('summary').focus();
    });
  }
  $('workerNext').addEventListener('click', next);
  $('workerDone').addEventListener('click', () => dialog.close());
  buttons.forEach((b, i) => b.addEventListener('click', () => answer(i)));
  dialog.addEventListener('keydown', (e) => {
    if (!['1', '2', 't', 'arrowright'].includes(e.key.toLowerCase())) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    if (e.key === '1' || e.key === '2') answer(Number(e.key) - 1);
    else next();
  });
  dialog.addEventListener('close', () => {
    const m = getCity();
    m?.people.end();
    ui.classList.remove('chatting');
    marker.hidden = true;
    if (!m) return;
    m.save();
    if (remote) {
      const expanded = $('reviewBook').open;
      reviewNotes(m);
      if (m.story === m.career) {
        $('logbook').replaceChildren();
        chapterNotes(m);
      }
      if (m.story === m.tenure) {
        $('logbook').replaceChildren();
        tenureNotes(m);
      }
      $('reviewBook').open = expanded;
      history(m);
      $('contactCount').focus({ preventScroll: true });
      $('newWeek').hidden = m.story === m.tenure || m.story === m.employment;
    } else if (!paused()) ui.focus({ preventScroll: true });
    remote = false;
  });
  function point(p, height) {
    return getView().speechPoint({ actor: p.a, local: p.area !== 'street', height });
  }
  function hud() {
    const m = getCity(),
      social = m.people;
    const voice = m.office?.seated && m.office.testifying;
    if (social.current || voice) {
      talk.hidden = true;
      const p = social.current || voice;
      const q = voice
        ? getView().speechPoint({ actor: m.office.advocatePoint, local: true, height: 2.52 })
        : point(p, p.a.desk || p.a.seated ? 2.42 : 1.96);
      marker.hidden = !q;
      if (q) {
        const debate = m.office?.debate;
        marker.classList.toggle('opposing', !!(voice && debate && !debate.docket[debate.active].positive));
        marker.textContent =
          voice && (m.office.reduced || m.office.cast?.testimony) ? p.first + ' · Speaking' : p.first;
        marker.style.left = 'clamp(5.2em, ' + q.x * 100 + '%, calc(100% - 5.2em))';
        marker.style.top = Math.max(6, q.y * 100) + '%';
      }
      return;
    }
    marker.hidden = true;
    nearby = social.nearby();
    const selected = nearby[0];
    talk.hidden = !selected;
    if (!selected) {
      focus = null;
      return;
    }
    if (focus !== selected) {
      focus = selected;
      portrait(selected, talk.firstElementChild);
      $('talkName').textContent = 'Talk to ' + selected.first;
      talk.setAttribute('aria-label', 'Talk to ' + selected.name + ' (T)');
    }
    talk.dataset.stance = side(selected.trust);
  }
  const prompt = () => begin(focus);
  talk.addEventListener('click', prompt);
  // Touch browsers can send the click from the street to the modal
  // opened by pointerup, closing it or selecting a reply straight away.
  let openingTap = false;
  dialog.addEventListener('pointerdown', () => (openingTap = false), true);
  dialog.addEventListener('close', () => (openingTap = false));
  dialog.addEventListener(
    'click',
    (event) => {
      if (!openingTap || !event.detail) return;
      openingTap = false;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    true,
  );
  function pick(x, y) {
    if (paused() || !nearby.length || dialog.open) return;
    const box = ui.getBoundingClientRect();
    let target = null,
      best = Math.max(35, Math.min(box.width, box.height) * 0.105);
    for (const p of nearby) {
      const q = point(p, p.a.desk || p.a.seated ? 1.58 : 1.16);
      if (!q) continue;
      const d = Math.hypot(x - box.left - q.x * box.width, y - box.top - q.y * box.height);
      if (d < best) {
        best = d;
        target = p;
      }
    }
    if (target) {
      begin(target);
      openingTap = dialog.open;
    }
  }
  return { hud, prompt, pick, history };
}
