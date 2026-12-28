import { meetingBallot } from './venture-ui.mjs';
import { pressureAtMeeting } from './pressure-ui.mjs';
import { officeChat } from './alliance-ui.mjs';
import { tenureUI, tenureNotes } from './tenure-ui.mjs';
import { careerUI, chapterNotes } from './career-ui.mjs';
import { progressAtMeeting, reviewNotes } from './appraisal-ui.mjs';
import { labUI, storyNotes } from './story-ui.mjs';
import { meetingVoices } from './colleagues.mjs';
import { people } from './office.mjs';
import { encounters } from './life.mjs';

const $ = (id) => document.getElementById(id);
const on = (id, fn) => $(id).addEventListener('click', fn);
const put = (id, value) => {
  if ($(id).textContent !== value) $(id).textContent = value;
};
const arrow = (dx, dz) =>
  ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][(Math.round((Math.atan2(dx, dz) * 4) / Math.PI) + 8) % 8];

export function objective(m, touch) {
  const s = m.story,
    w = s.week,
    r = m.office,
    a = s.stage;
  if (m.job || w.page === 'won') return;
  const action = touch ? 'Tap' : 'E ·';
  if (s.id && r && s.site === r.site && !r.ride && !r.returning && !r.upstairsGate) {
    if (r.nearFriend)
      return [
        r.site.friend + ' · ' + (s === m.career || s === m.tenure ? r.site.suite : r.site.role),
        w.helped ? s.coworkerHint : action + ' Talk to ' + r.site.friend + ' for a clue.',
      ];
    if (r.byLift) return r.upper ? r.task : ['Take the lift to ' + s.site.suite, s.hint];
    if ((s === m.career || s === m.tenure) && r.upper && !r.atSeat && r.p.z < 26)
      return [
        s.headline,
        w.helped
          ? 'Meet ' + s.hostName + ' in the meeting room.'
          : 'Optional · Talk to ' +
            s.site.friend +
            ' at the ' +
            (s.site.side < 0 ? 'left' : 'right') +
            ' desk.',
      ];
    if (s === m.review && r.upper && !r.atSeat && r.p.z < 26)
      return [
        'Meet the promotion panel',
        w.helped
          ? 'Walk past the cubicles to the meeting room.'
          : 'Optional · Ask Al at the left desk for the signed minutes.',
      ];
    return !r.upper
      ? ['Find the lift', s.hint]
      : [s.headline, r.atSeat ? 'Take the empty chair.' : 'Walk past the cubicles to the meeting room.'];
  }
  if (s.floor) {
    const p = r.p;
    if (w.checkpoint === 0)
      return [
        'Back to the test station',
        touch ? 'Move down and jump over Biscuit.' : 'Hold S · E to jump over Biscuit',
      ];
    if (w.checkpoint === 1)
      return [
        arrow(-p.x, 25.35 - p.z) + '  Send the booking test',
        'Use ' + (touch ? 'Send test' : 'E') + ' at the teal circle between the cubicles.',
      ];
    if (w.checkpoint === 2)
      return ['Let the rumour fade', 'Stand still · ' + Math.round((s.still / 0.92) * 100) + '%'];
    if (!s.gate && w.answers[2] === 0)
      return ['Confront Vesper', 'Walk up to the barrier. ' + action + ' Speak up.'];
    return [
      'Present the fix with Pip',
      r.atSeat ? action + ' Present' : 'Return to the chair in the meeting room.',
    ];
  }
  if (s.inHearing) {
    const p = r.p,
      q = s.pad;
    return [
      'Byte  “' + a.claims[s.claim][0] + '”',
      arrow(q.x - p.x, q.z - p.z) +
        '  Hold the teal check · ' +
        (s.duration - s.timer).toFixed(1) +
        ' s · ' +
        (s.claim + 1) +
        ' / ' +
        a.waves,
    ];
  }
  if (s.hearing) return ['Expose Byte’s lies', 'Walk up to the boardroom and hold the teal check.'];
  if (r) {
    if (r.site !== s.site || !r.upper || r.ride || r.returning || r.nearFriend || r.upstairsGate) return;
    if (w.page === 'board') return ['Bramble wants a decision', 'Take your seat for the final vote.'];
    if (s.collect) return ['Meet the driver', 'Take your seat to collect the signed log.'];
    if (w.page === 'test') return ['Test the booking app', 'Return to your seat to fix the cutoff with Pip.'];
    return;
  }
  if (m.pin) return;
  if (s.race) {
    const race = s.race;
    return [
      a.day === 0
        ? race.scans >= a.need
          ? 'Riders counted · ' + race.scans + ' / 3 stops'
          : 'Beat Bramble or scan ' + race.scans + ' / ' + a.need + ' stops'
        : a.goal,
      (touch ? 'Move sideways' : 'A / D') +
        ' for ' +
        (a.stops ? 'teal stops' : 'blue boosts') +
        ' · ' +
        (touch ? 'Turbo' : 'Shift') +
        ' for speed',
    ];
  }
  const g = s.destination,
    d = Math.round(Math.hypot(g.x - m.p.x, g.z - m.p.z));
  const angle = m.yaw + m.look,
    dx = g.x - m.p.x,
    dz = g.z - m.p.z;
  const direction =
    arrow(dx * Math.cos(angle) - dz * Math.sin(angle), dz * Math.cos(angle) + dx * Math.sin(angle)) + '  ';
  if (s.start) {
    if (s.ready)
      return [
        a.goal,
        (touch ? 'Push up' : 'Hold W') +
          ' to race · Auto turns · ' +
          (touch ? 'Turbo' : 'Shift') +
          ' to boost',
      ];
    const type = s.vehicle === m.bike ? 'bike' : 'roadster';
    if (
      s === m.shuttle &&
      a.day <= 1 &&
      m.firstShift.street &&
      !s.retry &&
      !m.ride &&
      m.mode === 'walk' &&
      !s.recall
    )
      return [
        direction + (a.day === 1 ? 'Beat Byte to the backup' : 'Beat Bramble to the depot'),
        m.near === s.vehicle
          ? (touch ? 'Tap ' + m.action : 'Press E') + ' · Go!'
          : (a.day === 1 ? 'Street bike' : 'Red car') + ' · ' + d + ' m',
      ];
    return [
      direction + '  ' + s.start.building + ' · ' + type + ' · ' + d + ' m',
      m.ride
        ? 'Park and walk to the gold circle.'
        : s.recall
          ? action + ' Call ride'
          : m.near === s.vehicle
            ? action + ' Get on board to race ' + a.rival + '.'
            : 'Find the ' + type + ' in the marked bay.',
    ];
  }
  if (a?.flight && w.confirmations < s.airGoal)
    return [
      direction + '  ' + w.confirmations + (s.id ? '/6 relays · ' : '/12 signed · ') + d + ' m',
      m.mode === 'air'
        ? s.guiding
          ? (touch ? 'Push up' : 'Hold W') + ' to follow the rings. Steer to release.'
          : 'Fly at ' + Math.round(g.y - 1) + ' m · ' + (touch ? 'Tap Guide' : 'E for guidance')
        : (touch ? 'Tap Fly' : 'Press F') +
          (s.id ? ' to send the build through the gold relays.' : ' to reach the riders’ gold rings.'),
    ];
  const name =
    s.hostName ??
    (s.id
      ? s.talk?.actor[0].toUpperCase() + s.talk?.actor.slice(1)
      : w.page === 'board'
        ? 'Bramble'
        : s.collect
          ? 'Driver'
          : g.host);
  return [
    direction + g.building + ' · ' + d + ' m',
    d < 13 && m.ride
      ? 'Park and walk in through the south doors.'
      : d < 13 && m.mode === 'air'
        ? 'Land by the south doors and walk in.'
        : 'Meet ' +
          name +
          ' on L' +
          g.floor +
          ' · ' +
          (d < 13 ? 'Walk through the doors.' : 'Enter from the south.'),
  ];
}

// WebKit can leave CSS backgrounds blank when a reload revalidates the
// same image for each badge. Share one object URL for the page lifetime.
async function loadPortraits() {
  let src = 'art/team.webp';
  try {
    const response = await fetch(src, { priority: 'low' });
    if (response.ok) src = URL.createObjectURL(await response.blob());
  } catch {
    // CSS can retry the original asset if the initial fetch failed.
  }
  document.documentElement.style.setProperty('--team-portraits', 'url("' + src + '")');
}

// The map, notebook and conversation all read the live City instance.
// No secondary frame loop or scene handoff is involved.
export function workUI({ getCity, pause, refresh, clear, history }) {
  let current,
    fromMap = false;
  const book = $('weekDialog');
  loadPortraits();
  $('allianceBook').addEventListener('toggle', (event) => {
    const chat = event.currentTarget.open;
    book.setAttribute('aria-labelledby', chat ? 'allianceLabel' : 'bookTitle');
    // The chat replaces the notebook's longer journal. Start at the motion,
    // even if a player scrolled down the journal to reach the summary.
    if (chat) book.scrollTop = 0;
  });
  const lab = labUI({ getCity, clear });
  const career = careerUI({ getCity, clear });
  const tenure = tenureUI({ getCity, clear });
  const clock = () => {
    const minutes = 630 + 15 * Number($('cutoff').value);
    put(
      'cutoffTime',
      minutes === 720
        ? 'Midnight'
        : Math.floor(minutes / 60) + ':' + String(minutes % 60).padStart(2, '0') + ' pm',
    );
  };
  $('cutoff').addEventListener('input', clock);
  function continueCareer() {
    const m = getCity(),
      t = m.tenure;
    if (!m.career.done) return;
    clear();
    if (m.story === t) {
      if (!t.next()) return;
    } else {
      if (!m.switchStory(t.id)) return;
      if (t.done) return notebook(fromMap);
    }
    track();
    m.message(t.week.name + ' · ' + t.site.building + ' · L' + t.site.floor, 'start');
  }
  on('nextPeriod', continueCareer);
  function followWork() {
    const m = getCity();
    if (m?.story.dialogue && (m.story === m.tenure || m.story === m.career) && m.story.done)
      return continueCareer();
    if (
      !m ||
      !m.story.dialogue ||
      m.story.week.page !== 'won' ||
      m.story === m.career ||
      (m.review.done && (m.story !== m.review || m.career.done))
    )
      return;
    clear();
    const next = m.review.done ? m.career : m.review.next;
    if (m.switchStory(next.id))
      m.message(
        next === m.review
          ? 'Your appraisal is at Harbour Hall · L5.'
          : next.title + ' · ' + next.site.building + ' · L' + next.site.floor,
        'start',
      );
    $('city').focus({ preventScroll: true });
  }
  on('followWork', followWork);
  function answer(i) {
    const m = getCity();
    if (!m) return;
    if (m.story.id && m.story.phase === 1) return lab.perform(i);
    if (!i && m.story.week.page === 'won') return followWork();
    clear();
    m.story.respond(i);
    m.save();
    $('city').focus({ preventScroll: true });
  }
  function meeting(m) {
    const s = m.story,
      w = s.week,
      r = m.office,
      talk = s.dialogue;
    lab.draw(m);
    career.draw(m);
    tenure.draw(m);
    const key = [
      s.id,
      r?.site.id,
      r?.seated,
      r?.sideOffer,
      r?.celebrate,
      m.job?.from.id,
      w.page,
      w.day,
      s.collect,
      s === m.tenure
        ? s.reviewNo
        : s === m.employment
          ? [s.turn, s.awaiting, s.firm, s.team.length, s.venture?.version].join('/')
          : null,
      m.people.alliances.version,
    ].join('|');
    if (current === key) {
      if (talk && r.debate && m.time >= r.debate.due) r.debate.advance();
      if (talk && w.page === 'test') put('testResult', s.feedback || '');
      return;
    }
    current = key;
    if (!r?.seated) return;
    const won = talk && w.page === 'won';
    progressAtMeeting(m, talk);
    let outcome = '';
    if (talk && s === m.review && s.done) outcome = s.result.promoted ? 'win' : 'loss';
    else if (talk && s === m.tenure && s.final)
      outcome = s.final.excellent ? 'win' : s.final.warning || s.final.fired ? 'loss' : '';
    else if (talk && s === m.employment) {
      const verdict = s.venture?.meeting?.result;
      if (verdict) outcome = verdict.ok ? 'win' : 'loss';
      else if (s.awaiting || s.fired) {
        if (s.fired || s.lastPay?.business?.lost) outcome = 'loss';
        else if (s.lastPay?.review) outcome = s.lastPay.review.good ? 'win' : s.warning ? 'loss' : '';
      }
    } else if (won) outcome = 'win';
    r.verdict = outcome;
    r.meetingLine = talk?.title;
    $('cityMeeting').dataset.outcome = outcome;
    $('cityMeeting').classList.toggle('talk', !!talk);
    $('cityMeeting').scrollTop = 0;
    $('speech').hidden = $('replyList').hidden = !talk;
    $('citySide').hidden =
      (m.firstShift.street && s === m.shuttle && w.day <= 3 && w.page === 'choice') ||
      s === m.employment ||
      s === m.review ||
      s === m.career ||
      s === m.tenure ||
      !talk ||
      won ||
      w.page === 'test' ||
      w.page === 'lab' ||
      w.page === 'board';
    $('reviewWeek').hidden = !won;
    put(
      'reviewWeek',
      s === m.tenure
        ? 'Career record'
        : s === m.career
          ? 'Chapter recap'
          : s === m.review
            ? 'Review file'
            : s.id
              ? 'Story recap'
              : 'See your week',
    );
    $('casework').hidden = !talk || w.page !== 'test';
    $('cityAccept').hidden = !!talk || !!m.job;
    put('cityDecline', won ? 'Keep exploring' : 'Stand up');
    put(
      'cityContact',
      talk
        ? (s.id ? s.title : m.firstShift.street ? r.site.building : w.name) +
            '  ·  ' +
            (talk.host ??
              ((s === m.career || (s === m.tenure && s.rank < 2)) && talk.actor === 'vesper'
                ? 'Vesper · Head of Delivery'
                : people[talk.actor] || 'Shuttle driver'))
        : r.site.building + '  ·  Side delivery',
    );
    put('cityTitle', talk?.title ?? r.site.meeting);
    const opening = talk && s !== m.review && (s.id ? s.phase === 0 : w.day === 0 && w.page === 'choice');
    put(
      'cityBrief',
      opening && !(s === m.shuttle && m.firstShift.street)
        ? talk.detail + ' ' + m.review.callback(s.id)
        : (talk?.detail ??
            (m.job
              ? 'Finish the delivery to ' + m.job.to.building + ' before taking another.'
              : r.site.brief)),
    );
    put('cityAccept', r.site.sky ? 'Take sky route' : 'Take delivery');
    meetingBallot($('ceoVotes'), talk && s === m.employment ? s.venture : null);
    meetingVoices(m, !!talk);
    pressureAtMeeting(m, talk);
    if (!talk) return;
    put('speech', '“' + talk.quote + '”');
    if (!m.settings.reduced && $('speech').animate)
      $('speech').animate(
        [
          { opacity: 0.6, transform: 'translateY(4px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 210, easing: 'ease-out' },
      );
    $('replyList').replaceChildren();
    talk.options.forEach(([label, line, disabled], i) => {
      const button = document.createElement('button'),
        b = document.createElement('b'),
        span = document.createElement('span');
      b.textContent = i + 1 + '   ' + label;
      span.textContent = line;
      button.append(b, span);
      button.disabled = s === m.employment && disabled === true;
      button.addEventListener('click', () => answer(i));
      $('replyList').append(button);
    });
    if (w.page === 'test') {
      $('cutoff').value = w.cutoff;
      clock();
      put('testResult', s.feedback || '');
    }
  }
  function hud(m) {
    const s = m.story,
      w = s.week,
      race = s.race;
    put(
      'cityDay',
      s === m.shuttle && (m.firstShift.street || m.clock.day > 1)
        ? 'Day ' + m.clock.day + ' · Shuttle'
        : w.name,
    );
    put(
      'cityStory',
      s === m.shuttle && m.firstShift.street && !m.firstShift.street.reviewed && w.day === 0
        ? 'The stolen slide'
        : s.headline,
    );
    $('cityRace').hidden = !race;
    if (race) {
      const gap = Math.round(race.at - race.enemy);
      put(
        'raceGap',
        race.stage.rival + '  ·  ' + (gap ? Math.abs(gap) + ' m ' + (gap > 0 ? 'behind' : 'ahead') : 'Even'),
      );
      const mark = race.markers[race.next];
      put(
        'raceMarker',
        (mark ? (mark.side < 0 ? '← Left' : 'Right →') + '  ·  ' : '') +
          'Turbo ' +
          race.fuel.toFixed(1) +
          ' s',
      );
      $('raceMeter').value = race.at / race.length;
    }
    meeting(m);
  }
  function notebook(map = false, chat = false) {
    const m = getCity(),
      s = m.story,
      w = s.week;
    fromMap = map;
    if (!map) pause(true);
    put(
      'bookDay',
      s.title +
        ' · ' +
        (s === m.shuttle && m.firstShift.street ? 'Day ' + m.clock.day : w.name) +
        '  ·  ' +
        s.headline,
    );
    put(
      'bookTip',
      w.page === 'won'
        ? 'The night shuttle is running again.'
        : s.collect
          ? 'Collect the signed count at North Gate · L7.'
          : (s.stage?.goal ??
            (w.page === 'floor'
              ? 'Send the booking test, then present it with Pip.'
              : 'Meet ' +
                (s.collect ? 'the driver' : w.page === 'board' ? 'Bramble' : s.site.host) +
                ' at ' +
                s.site.building +
                ' · L' +
                s.site.floor +
                '.')),
    );
    put('bookCount', w.losses + ' setbacks · ' + w.assists + ' assists · ' + m.done + '/12 deliveries');
    put(
      'weekStorage',
      w.persistent ? 'Saved on this browser.' : 'Storage unavailable. Progress lasts for this session.',
    );
    $('logbook').replaceChildren();
    const journal = w.journal ?? [];
    for (const [i, [day, choice, line]] of journal.entries()) {
      const li = document.createElement('li'),
        title = document.createElement('strong');
      title.textContent = day + '  ·  ' + choice;
      li.append(title, line);
      const answer = m.life.answers[i];
      if (answer != null) li.append(' ' + encounters[i].news[answer]);
      $('logbook').append(li);
    }
    if (!s.id && m.life.perk != null && w.day >= journal.length) {
      const encounter = encounters[w.day],
        li = document.createElement('li'),
        title = document.createElement('strong');
      title.textContent = 'In the hallway · ' + encounter.replies[m.life.perk];
      li.append(title, encounter.responses[m.life.perk]);
      $('logbook').append(li);
    }
    if (s.id && s !== m.review && s !== m.career && s !== m.tenure && s !== m.employment) storyNotes(m);
    reviewNotes(m);
    chapterNotes(m);
    tenureNotes(m);
    if (s === m.employment) {
      put('bookTip', s.hint);
      $('nextPeriod').hidden =
        $('nextChapter').hidden =
        $('tenureNotes').hidden =
        $('careerNotes').hidden =
          true;
      for (const row of s.history.slice(-8).reverse()) {
        const item = document.createElement('li');
        item.textContent = row.firmName + ' · ' + row.title + (row.label ? ' · ' + row.label : '');
        $('logbook').append(item);
      }
    }
    put('jobBook', m.employment.founder ? 'Manage Last Bus →' : 'Job offers & startup →');
    put('bookTrack', s.id ? 'Follow story' : 'Follow the week');
    put(
      'newWeek',
      s === m.career
        ? 'Replay chapter'
        : s === m.review
          ? 'New appraisal'
          : s.id
            ? 'Replay story'
            : 'Restart week',
    );
    put(
      'resetHint',
      (s === m.career
        ? 'Replay payroll? This clears all later weeks and appraisals. Your first promotion decision, earlier projects and relationships stay saved.'
        : s === m.review
          ? 'Start a new appraisal? This replaces the decision and clears payroll and all later career progress. Projects and relationships stay saved.'
          : (s.id
              ? 'Restart ' +
                s.title +
                '? Your relationships, other stories and discovered endings stay saved.'
              : 'Restart The Last Shuttle? This resets the week and coworker relationships across stories. Other story progress, deliveries and arcade scores stay saved.') +
            (m.review.ready ? ' This clears all appraisals and career progress.' : '')) +
        ' You keep your savings and purchases.',
    );
    officeChat(m, () => notebook(fromMap, true));
    $('allianceBook').open = chat;
    history(m);
    $('contactBook').open = !s.id && m.people.known.size > 0;
    $('checkWeek').hidden = true;
    $('newWeek').hidden =
      s === m.employment ||
      s === m.tenure ||
      (s === m.review && !s.done && s.exhibit === null && s.hall[0] === null && !s.minutes) ||
      (!s.id && !m.people.known.size && !w.day && w.page === 'choice' && m.life.perk === null);
    $('bookTrack').hidden = !!m.job || !!s.race || w.page === 'won';
    if (!book.open) book.showModal();
    book.scrollTop = 0;
  }
  function track() {
    const m = getCity();
    m.pin = null;
    if (m.office?.site === m.story.site && m.story.talk) m.office.returning = false;
    m.save();
    fromMap = false;
    if (book.open) book.close();
    else pause(false);
  }
  book.addEventListener('close', () => {
    if (fromMap) refresh();
    else pause(false);
  });
  on('nextChapter', () => {
    const m = getCity();
    if (!m.switchStory(m.career.id)) return;
    if (m.career.done) notebook(fromMap);
    else track();
  });
  on('bookTrack', track);
  on('cityTrack', track);
  on('cityBook', () => notebook(true));
  on('cityWeek', () => notebook());
  on('reviewWeek', () => notebook());
  on('closeBook', () => {
    fromMap = false;
    book.close();
  });
  on('newWeek', () => {
    $('checkWeek').hidden = false;
    $('checkWeek').scrollIntoView({ block: 'nearest' });
  });
  on('keepWeek', () => {
    $('checkWeek').hidden = true;
  });
  on('replaceWeek', () => {
    const m = getCity();
    if (m.office?.seated) m.leaveSeat(false);
    if (m.story === m.tenure || m.story === m.employment) return;
    m.story.restart();
    track();
  });
  on('testBooking', () => {
    const m = getCity();
    m.story.test(Number($('cutoff').value));
    m.save();
    $('city').focus({ preventScroll: true });
  });
  on('citySide', () => {
    getCity().office.sideOffer = true;
    clear();
  });
  const boardKey = (k, shift) =>
    getCity().story === getCity().tenure ? tenure.key(k, shift) : career.key(k);
  return { hud, answer, notebook, boardKey };
}
