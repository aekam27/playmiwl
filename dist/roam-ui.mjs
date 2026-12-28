import { decisionTime, escapeGap, breakTime, catchTime } from './pursuit.mjs';
import { money } from './wallet.mjs';
import { speedLimit, dailyLimit } from './patrol.mjs';
import { employmentUI } from './employment-ui.mjs';
import { openPressure } from './pressure-ui.mjs';
import { openRepair } from './reconcile-ui.mjs';
import { openRevenge } from './fallout-ui.mjs';
import { caseHud, openCase } from './plot-ui.mjs';
import { venues, mapWidth } from './after-hours.mjs';
import { rideTalkUI } from './ride-talk-ui.mjs';
import { homes } from './carpool.mjs';
import { afterUI } from './after-ui.mjs';
import { home, flat, buildings, world, bed, vanity, wardrobe, counter } from './house.mjs';
import { stops } from './routine.mjs';
import { chairSpot, coffeeSpot, counterZ } from './office-routine.mjs';
import { board } from './presentation.mjs';
import { guests } from './lunch.mjs';
import { cityInk } from './ink.mjs';
import { cheatControls } from './cheats-ui.mjs';
import { walletUI } from './wallet-ui.mjs';
import { inboxUI } from './story-ui.mjs';
import { colleagueUI } from './colleagues.mjs';
import { workUI, objective } from './office-ui.mjs';
import { City, towers, east, north, clamp, dist } from './roam.mjs';
const $ = (id) => document.getElementById(id);
const on = (id, fn) => $(id).addEventListener('click', fn);
const put = (id, s) => {
  if ($(id).textContent !== s) $(id).textContent = s;
};
const nearest = (x, list) => list.reduce((k, a, i) => (Math.abs(a - x) < Math.abs(list[k] - x) ? i : k), 0);
function address(m) {
  const { p, office: r } = m;
  if (m.after.place) return m.after.place.building;
  if (m.atHome) return m.residence.building;
  if (m.porch) return m.porchDoor.building;
  if (r) return r.site.building + '  ·  ' + r.level;
  if (m.roof) return m.closest.building + ' roof';
  if (dist(m.closest, p) < 14) return m.closest.building;
  const a = nearest(p.x, east),
    b = nearest(p.z, north);
  return Math.abs(p.x - east[a]) < Math.abs(p.z - north[b])
    ? ['West Pier', 'Orchard Ave', 'Central Ave', 'Market St', 'East Pier', 'Eastbank', 'Sunset Ave'][a]
    : ['Quay Road', 'Union Street', 'Foundry Lane', 'Harbour Walk'][b];
}
function instruction(m, touch) {
  const lunch = m.lunch.hint(touch);
  if (lunch) return lunch;
  if (m.office?.presenting) return m.office.presenting.instruction(touch);
  if (m.office?.atSeat && m.desk.show.eligible)
    return ['Your report is ready', touch ? 'Tap Sit down to present.' : 'Press E to sit and present.'];
  if (
    m.office?.atSeat &&
    m.desk.rows < 3 &&
    !m.job &&
    !m.story.floor &&
    !m.story.hearing &&
    m.office.site === m.story.site &&
    !m.story.done &&
    m.story.talk
  )
    return ['Join the meeting', 'Sit down now or go back to your desk to prepare.'];
  if (m.office?.upper) {
    const task = m.desk.hint(touch);
    if (task) return task;
  }
  if (m.routine.driveway) {
    const kind = m.routine.walk?.kind;
    if (kind === 'car' || kind === 'bike')
      return [kind === 'car' ? 'Getting in the car' : 'Getting on the bike', 'Move to take over'];
    if (!kind && !m.routine.busy)
      return [
        'Car or bike?',
        touch ? 'Tap your ride or walk up to it.' : 'Walk up and press E or click your ride.',
      ];
  }
  const homeHint = m.routine.hint(touch);
  if (homeHint) return homeHint;
  const rideHint = m.pool.hint;
  if (rideHint && !m.transition) {
    const turn = m.routine.road?.[0];
    if (turn && !m.pool.canStop && !m.pool.animation) {
      const a = Math.atan2(turn.x - m.p.x, turn.z - m.p.z) - m.yaw - m.look;
      rideHint[0] =
        ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][(16 + Math.round((a * 4) / Math.PI)) % 8] +
        ' ' +
        rideHint[0];
    }
    return rideHint;
  }
  if (m.routine.active && !m.transition) {
    const b = m.clock.site,
      d = dist(m.p, b);
    if (m.firstShift.street && !m.firstShift.resolved && b === m.shuttle.site && m.ride) {
      const spot = m.routine.parkingSpot,
        delta = dist(m.p, spot);
      const angle = Math.atan2(spot.x - m.p.x, spot.z - m.p.z) - m.yaw - m.look;
      const arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][(16 + Math.round((angle * 4) / Math.PI)) % 8];
      if (m.routine.arrival && delta < 16)
        return [
          'North Gate · Park here',
          m.parking
            ? 'Stopping…'
            : touch
              ? 'Tap ' + m.action + '. Run inside!'
              : 'Press E to park. Run inside!',
        ];
      return [
        'Vesper stole your slide!',
        arrow + ' ' + (touch ? 'Push stick' : 'Hold W') + ' · North Gate · ' + Math.round(delta) + ' m',
      ];
    }
    if (m.routine.arrival && m.mode === 'walk') {
      const a = Math.atan2(b.x - m.p.x, b.z - m.p.z) - m.yaw;
      const arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][(8 + Math.round((a * 4) / Math.PI)) % 8];
      return [
        arrow + '  ' + b.building + ' · ' + Math.round(d) + ' m',
        m.firstShift.street && !m.firstShift.resolved && b === m.shuttle.site
          ? 'Run in. Vesper’s by the sofa.'
          : m.firstShift.state?.code.length === 6 && b === m.shuttle.site
            ? (m.firstShift.state.ally === 11 ? 'Ren' : 'Rue') + ' is inside. Look to your right.'
            : 'Cross when clear. Walk through the glass doors.',
      ];
    }
    if (m.near)
      return [
        m.near === m.car ? 'Scarlet roadster' : 'Street bike',
        (touch ? 'Tap ' + m.action : 'Press E') + ' to drive to ' + b.building + '.',
      ];
    if (m.mode === 'walk' && dist(m.p, m.residence) < 14 && d > 24)
      return ['Your rides are by the front door', 'Walk to the driveway to choose a car or bike.'];
    if (m.ride && (d < 19 || dist(m.p, m.routine.parkingSpot) < 10))
      return [
        'Park at ' + b.building,
        (touch ? 'Tap ' + m.action : 'Press E') + ' and walk through the south doors.',
      ];
  }
  const route = m.routine.road;
  if (route) {
    const g = route[0];
    const a = Math.atan2(g.x - m.p.x, g.z - m.p.z) - m.yaw - m.look;
    const arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][(16 + Math.round((a * 4) / Math.PI)) % 8];
    return [
      arrow + '  ' + m.pin.building + ' · ' + Math.round(dist(m.p, m.pin)) + ' m',
      m.ride &&
      m.routine.active &&
      Math.abs(m.speed) < 1.5 &&
      dist(m.p, m.residence) < 24 &&
      m.clock.day === 1
        ? touch
          ? 'Push the stick up to drive. Follow the lights.'
          : 'Hold W to drive. Steer with A and D.'
        : route.length > 1
          ? 'Follow the lights to the next turn.'
          : 'Park in the gold bay and walk in.',
    ];
  }
  if (m.atHome)
    return [
      'Home office · +1 planning day',
      m.job
        ? 'Walk south to continue your delivery.'
        : (touch ? 'Tap Call rides' : 'Press E') + ' to park both rides outside. Walk south to leave.',
    ];
  if (m.porchDoor === flat)
    return [
      flat.building,
      m.wallet.home ? 'Your new home is on Harbour Walk.' : 'Finish your delivery before going to bed.',
    ];
  if (m.porch)
    return [
      home.building,
      m.wallet.home
        ? 'Walk through the sliding doors.'
        : (touch ? 'Tap View home' : 'Press E') + ' to see the asking price.',
    ];
  if (m.after.place && !m.job)
    return [
      m.after.place.type + ' · ' + m.after.place.building,
      (touch ? 'Tap Visit' : 'Press E') + ' · ' + m.after.place.meeting,
    ];
  if (m.firstShift.street && m.plots.target === 'firstDay')
    return ['That’s your slide!', touch ? 'Tap Grab slide.' : 'Press E to grab it.'];
  const evidence = m.plots.instruction;
  if (evidence) return evidence;
  const task = objective(m, touch);
  if (task) return task;
  const { office: r, job: j, p, destination: g, ride, near } = m;
  if (r) {
    if (
      m.firstShift.street &&
      r.site === m.shuttle.site &&
      m.story === m.shuttle &&
      !m.job &&
      m.shuttle.week.day === 0 &&
      !r.ride
    ) {
      if (r.returning && m.story.start)
        return !r.upper
          ? ['↓ Get to the roadster', touch ? 'Pull down to run outside.' : 'Hold S to run outside.']
          : r.byLift
            ? ['Down to the race', touch ? 'Tap Go down.' : 'Press E to go down.']
            : ['↓ Race Bramble', touch ? 'Pull down to the lift.' : 'Hold S to the lift.'];
      if (!r.returning && m.shuttle.week.page === 'choice') {
        if (!r.upper && r.byLift)
          return ['↑ Route review · L' + r.site.floor, (touch ? 'Tap Lift' : 'Press E') + ' to go up.'];
        if (r.atSeat) return ['Show Bramble the numbers', touch ? 'Tap Sit down.' : 'Press E to sit down.'];
        if (r.upper && !r.nearFriend)
          return !r.cleared
            ? [
                'Bramble sent his dog!',
                (r.p.z < 25 ? '↑ Run up. ' : '') + (touch ? 'Tap Jump' : 'Press E') + ' to dodge Biscuit.',
              ]
            : ['↑ Route review', 'Take the empty chair.'];
      }
    }
    if (r.returning && !r.ride)
      return r.upper
        ? [
            'Back to the lift',
            r.byLift
              ? 'Ride down to street level.'
              : touch
                ? 'Move down past the cubicles to the gold circle.'
                : 'Hold S to walk back past the cubicles.',
          ]
        : [
            'Back to the street',
            touch ? 'Move down through the sliding doors.' : 'Hold S to leave through the sliding doors.',
          ];
    return r.task;
  }
  if (near && !g)
    return [
      near === m.car ? 'Scarlet roadster' : 'Teal street bike',
      touch ? 'Tap to get on board.' : 'Press E to get in. Press it again to park.',
    ];
  if (g) {
    const d = Math.round(dist(g, p)),
      angle = Math.atan2(g.x - p.x, g.z - p.z) - m.yaw - m.look;
    const arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][(8 + (Math.round((angle * 4) / Math.PI) % 8)) % 8];
    const help = g.code
      ? 'Eastbank · Approach on foot and ' + (touch ? 'tap Visit.' : 'press E.')
      : g === flat
        ? 'Quay Road · Enter on foot from the north.'
        : g === home
          ? 'Harbour Walk · Approach the front steps on foot.'
          : g.y === undefined
            ? d < 13
              ? 'Enter on foot through the south doors.'
              : 'Find the gold circle by the south doors.'
            : j.from.sky
              ? m.mode !== 'air'
                ? 'Take off to reach the sky rings.'
                : Math.abs(p.y + 1 - g.y) > 3
                  ? (p.y + 1 > g.y ? 'Descend' : 'Climb') + ' to ' + Math.round(g.y) + ' m.'
                  : 'Fly through the gold ring.'
              : 'Pass the gold marker at street level.';
    const title = g.y === undefined ? g.building : 'Ring ' + (j.next + 1) + ' / ' + j.route.length;
    const clock = j ? '  ·  ' + Math.floor(j.elapsed) + ' s' : '';
    return [arrow + '  ' + title + '  ·  ' + d + ' m' + clock, help];
  }
  if (ride)
    return [
      m.parking ? 'Parking…' : 'Free drive',
      touch
        ? 'Steer with the stick. Hold Turbo for speed.'
        : 'W to drive · S to brake or reverse · A / D to steer',
    ];
  if (m.mode === 'air')
    return [
      m.landing ? 'Landing…' : 'Free flight',
      touch
        ? 'Push up to fly forward. Drag sideways to turn.'
        : 'W to fly · A / D to turn · Space to climb · Q to descend',
    ];
  if (m.roof) return [m.closest.building, 'Take off or walk off the edge to glide.'];
  if (dist(m.closest, p) < 13)
    return [
      'Walk into ' + m.closest.building,
      touch ? 'Or walk up to the car or bike to ride.' : 'Or approach the car or bike and press E.',
    ];
  return ['Explore Harbour City', 'Enter any tower from the south, or pick a destination on the map.'];
}
function map(canvas, m, mini) {
  const c = canvas.getContext('2d'),
    p = m.p,
    span = mini ? 108 : mapWidth;
  c.save();
  c.fillStyle = '#302a26';
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.scale(canvas.width / span, -canvas.width / span);
  c.translate(mini ? span / 2 - p.x : 120, mini ? -span / 2 - p.z : -255);
  const rect = (color, ...a) => {
    c.fillStyle = color;
    c.fillRect(...a);
  };
  rect('#433b32', -120, -21, mapWidth, 276);
  for (const x of east) rect('#93816b', x - 6, -9, 12, 252);
  for (const z of north) rect('#93816b', -107, z - 6, mapWidth - 26, 12);
  for (const x of east) rect('#dcc39e', x - 0.23, -6, 0.46, 246);
  for (const z of north) rect('#dcc39e', -105, z - 0.23, mapWidth - 30, 0.46);
  const dot = (o, r, color) => {
    c.beginPath();
    c.arc(o.x, o.z, r, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
    c.strokeStyle = '#171411';
    c.lineWidth = mini ? 0.85 : 1.54;
    c.stroke();
  };
  for (const b of homes) rect('#b29c7f', b.x - b.w / 2, b.z - b.d / 2, b.w, b.d);
  for (const b of towers) {
    const marked = m.destination === b || m.job?.to === b;
    rect('#171411', b.x - 10.2, b.z, 20.4, 43);
    rect(marked ? '#ffbe24' : m.entries & (1 << b.id) ? '#85d6a6' : '#baab94', b.x - 9, b.z + 1, 18, 41);
    rect('#231e18', b.x - 7.6, b.z + 2.4, 15.2, 38.4);
    rect(marked ? '#ffbe24' : '#fff5df', b.x - 3.6, b.z - 1, 7.2, 3);
    if (mini) {
      c.save();
      c.translate(b.x, b.z + 19);
      c.scale(1, -1);
      c.fillStyle = '#fff5df';
      c.textAlign = 'center';
      c.font = 'bold 8px Arial';
      c.fillText(b.id + 1, 0, 3);
      c.restore();
    }
  }
  for (const b of venues) {
    rect('#171411', b.x - 21, b.z - 9, 42, 30);
    rect('#ec9654', b.x - 19, b.z - 7, 38, 26);
    rect('#32281c', b.x - 16, b.z - 7, 32, 23);
    if (mini) {
      c.save();
      c.translate(b.x, b.z + 5);
      c.scale(1, -1);
      c.fillStyle = '#fff';
      c.textAlign = 'center';
      c.font = 'bold 10px Arial';
      c.fillText(b.code, 0, 3);
      c.restore();
    }
  }
  for (const b of buildings) {
    rect(b.door === m.residence ? '#60edd0' : '#ffbe24', b.x - b.w / 2, b.z - b.d / 2, b.w, b.d);
    rect('#261e17', b.x - 4, b.z - 2.7, 8, 5.4);
  }
  if (m.job) {
    const rest = m.job.route.slice(m.job.next);
    c.strokeStyle = '#ffbe24';
    c.lineWidth = 1.6;
    c.beginPath();
    for (const q of [...rest, m.job.to]) c.lineTo(q.x, q.z);
    c.stroke();
    for (const q of rest) dot(q, 2.14, '#ffcf62');
  }
  const path = m.routine.road;
  if (path) {
    c.beginPath();
    c.moveTo(p.x, p.z);
    for (const node of path) c.lineTo(node.x, node.z);
    c.lineWidth = 1.58;
    c.strokeStyle = '#ffd83c';
    c.stroke();
  }
  const story = m.story;
  if (story.race) {
    c.beginPath();
    c.lineWidth = 1.5;
    c.strokeStyle = '#ffdb7e';
    for (const q of story.race.path) c.lineTo(q.x, q.z);
    c.stroke();
    for (const q of story.race.markers.slice(story.race.next)) dot(q, 2, '#5bffdc');
    dot(story.race.rival, 3.3, '#e296ff');
  }
  if (story.stage?.flight && !m.job) for (const q of story.rings) dot(q, mini ? 1.65 : 2.6, '#6bffe1');
  if (m.destination) dot(m.destination, mini ? 3.4 : 4.65, '#ffce57');
  for (const v of m.vehicles)
    if (v !== m.ride) dot(v, mini ? 2.79 : 3.91, v === m.car ? '#ff6d5b' : '#4effcf');
  if (m.patrol.chase) {
    const { unit, gap } = m.patrol.chase;
    const scale = mini ? Math.min(1, 48 / gap) : 1;
    const at = { x: p.x + (unit.x - p.x) * scale, z: p.z + (unit.z - p.z) * scale };
    dot(at, 4.2, '#f4f8ff');
    dot(at, 3.25, m.settings.reduced || Math.sin(m.time * 10.5) > 0 ? '#157bff' : '#fa254d');
  }
  c.translate(p.x, p.z);
  c.rotate(-m.yaw);
  if (!mini) c.scale(1.41, 1.41);
  c.beginPath();
  c.moveTo(0, 6.23);
  c.lineTo(4.38, -4.27);
  c.lineTo(0, -2.48);
  c.lineTo(-4.38, -4.27);
  c.closePath();
  c.fillStyle = '#fff5df';
  c.lineWidth = 1.1;
  c.strokeStyle = '#171411';
  c.fill();
  c.stroke();
  c.restore();
}
export function cityUI({ scene, storage, sound, settings, keys, open, close, survival }) {
  const ink = cityInk($('cityInk'), $('speedInk'));
  const ui = $('city'),
    atlas = $('cityMap'),
    stick = $('cityStick'),
    touch = () => settings.showTouch;
  let m,
    view,
    paused = false,
    bank = 0,
    toast = 0,
    lastMap = -1,
    lastSave = 0,
    action = false,
    panel,
    guest,
    fly = false,
    jump = false,
    drag,
    thumb;
  let clearedPressure = null;
  const held = new Set();
  const cheats = cheatControls(
    ui,
    () => m,
    () => view,
    pause,
    sound,
    keys,
  );
  function clear() {
    cheats.close();
    keys.clear();
    held.clear();
    drag = thumb = null;
    action = fly = jump = false;
    panel = undefined;
    guest = undefined;
    stick.firstElementChild.style.transform = '';
  }
  // Move the actual shortcuts, preserving their listeners, unread flags
  // and disabled states when the player rotates the phone mid-commute.
  const compact = matchMedia('(max-width: 1024px), (max-height: 540px), (pointer:coarse)');
  const quick = $('cityQuick'),
    more = $('cityMore');
  const shortcuts = ['cityWeek', 'openWallet', 'openInbox', 'openPool', 'openAfter', 'dayClock'].map((id) => {
    const button = $(id),
      home = document.createComment(id);
    button.before(home);
    return { button, home };
  });
  function dismissShortcuts() {
    if (quick.hidden) return;
    quick.hidden = true;
    more.setAttribute('aria-expanded', 'false');
  }
  function arrange() {
    dismissShortcuts();
    ui.classList.toggle('compact', compact.matches);
    more.hidden = !compact.matches;
    for (const { button, home } of shortcuts) {
      if (!compact.matches) home.after(button);
      else if (button.id === 'dayClock') $('cityPlace').after(button);
      else quick.append(button);
    }
  }
  arrange();
  compact.addEventListener('change', arrange);
  more.addEventListener('click', (e) => {
    if (!view || paused) return;
    if (!quick.hidden) return dismissShortcuts();
    clear();
    quick.hidden = false;
    more.setAttribute('aria-expanded', 'true');
    if (!e.detail) {
      const first = [...quick.querySelectorAll('button:enabled')].find(
        (button) => button.getClientRects().length,
      );
      first?.focus({ preventScroll: true });
    }
  });
  ui.addEventListener(
    'pointerdown',
    (e) => {
      if (!quick.hidden && !quick.contains(e.target) && !more.contains(e.target)) dismissShortcuts();
    },
    true,
  );
  quick.addEventListener('click', (e) => {
    if (e.target.closest('button')) dismissShortcuts();
  });
  ui.addEventListener('focusin', (e) => {
    if (!quick.hidden && !quick.contains(e.target) && e.target !== more) dismissShortcuts();
  });
  let showDriver;
  function animateDeparture() {
    // Miwl winks once his hands have settled on the controls.
    if (showDriver && !m.transition && (m.ride || m.office || m.clock.day !== 1)) {
      if (m.ride && m.routine.active && !m.settings.reduced) view.launch = 1;
      showDriver = false;
    }
  }
  function openShift(report = false) {
    if (!m || $('survivalDialog').open) return;
    clear();
    rideChat.pause();
    survival.career(
      m,
      () => {
        if (!m) return;
        clear();
        if (!paused && !document.querySelector('dialog[open]')) {
          ui.focus({ preventScroll: true });
          if (view) hud();
        }
      },
      report,
    );
  }
  on('shiftPing', () => openShift(true));
  for (const id of ['shiftBook', 'shiftMap', 'shiftMeeting']) on(id, () => openShift(true));
  async function start(hash, firstRun) {
    if (m) return;
    open();
    sound.unlock();
    m = new City(storage, settings);
    const invited = hash === '#city/invite';
    if (invited || hash === '#office' || hash === '#firstjob' || (hash === '#career' && !m.review.done))
      hash = '#city';
    const career = !hash || hash === '#city';
    const launch = career && !firstRun && m.firstShift.startCity();
    if (firstRun || ['#home', '#carpool', '#alliances', '#offers'].includes(hash)) m.routine.firstMorning();
    if (firstRun) m.firstShift.continueFrom(firstRun);
    const id =
      hash === '#career' && m.career.done
        ? m.tenure.id
        : ['#shuttle', '#deploy', '#demo', '#appraisal', '#career'].indexOf(hash);
    const requested = id >= 0 && m.activeStory !== id;
    const blocked = requested && !m.switchStory(id);
    showDriver = m.routine.opening || (m.clock.day === 1 && m.routine.driveway);
    clear();
    paused = false;
    bank = lastSave = toast = 0;
    lastMap = -1;
    for (const child of ui.children) child.inert = false;
    ui.hidden = $('arcade').hidden = false;
    $('arcade').classList.add('inOffice');
    $('game').inert = $('home').hidden = true;
    $('cityNotice').hidden = atlas.hidden = true;
    ui.focus({ preventScroll: true });
    history.replaceState(null, '', location.pathname + location.search + '#city');
    put('cityName', 'Harbour City');
    put('cityMode', launch ? 'Waking up at Quay Flats…' : 'Returning to the city…');
    ui.classList.add('building');
    const loading = m;
    let next;
    try {
      const { CityView } = await import('./three/roam-view.mjs');
      if (m !== loading) return;
      next = new CityView(scene, m);
      await next.load(() => m === loading);
      if (m !== loading) {
        next.dispose();
        return;
      }
      view = next;
      pursuitHud();
      if (!$('survivalDialog').open) view.draw(0);
      ui.classList.remove('building');
      hud();
      if (hash === '#offers') openOffers();
      else if (m.clock.report && !m.routine.inBed) return;
      else if (hash === '#alliances') work.notebook(false, true);
      else if (hash === '#carpool') after.open('pool');
      else if (hash === '#today' || (hash === '#home' && !m.atHome)) after.open('today');
      else if (hash === '#inbox' && !m.employment.away && m.after.firstVisit && !m.after.intro)
        after.open('intro', () => inbox(false));
      else if (hash === '#eastbank') after.open('places');
      else if (hash === '#party' || hash === '#dinner') after.go(venues[hash === '#party' ? 0 : 1]);
      else if (hash === '#wallet' || hash === '#bills') wallet.open(hash === '#bills');
      else if (hash === '#inbox' || blocked) inbox();
      else if (
        (hash === '#appraisal' && m.review.done) ||
        (hash === '#career' && m.story === m.tenure && m.tenure.done)
      )
        work.notebook();
    } catch (error) {
      if (next !== view) next?.dispose();
      if (m !== loading) return;
      console.error(error);
      if ($('survivalDialog').open) $('survivalDialog').close();
      quit();
      put('officeHook', 'City view could not start. Reload to try again.');
    }
  }
  function quit() {
    if (!m) return;
    rideChat.pause();
    clear();
    m.save();
    sound.pursuitSound(null);
    dismissShortcuts();
    ui.classList.remove('afterPlaying', 'pursuit', 'armed');
    $('oooPanel').hidden = $('oooAim').hidden = true;
    $('cityPursuit').hidden = true;
    $('afterGame').hidden = true;
    view?.dispose();
    view = m = null;
    atlas.hidden = ui.hidden = true;
    $('arcade').classList.remove('inOffice');
    $('game').inert = false;
    history.replaceState(null, '', location.pathname + location.search);
    close();
    $('cityStart').focus({ preventScroll: true });
  }
  function mark(b) {
    if (!m.job && !m.story.race && !m.pool.trip) m.pin = m.pin === b ? null : b;
    m.save();
    pause(false);
  }
  const markers = [...towers, home, flat, ...venues].map((b) => {
    const item = document.createElement('li');
    const label = document.createElement('button'),
      dot = document.createElement('button');
    dot.textContent = b.code ?? (b === flat ? 'Q' : b === home ? 'H' : b.id + 1);
    dot.title = b.building;
    dot.setAttribute('aria-label', b.building);
    dot.style.left = ((b.x + 120) * 100) / mapWidth + '%';
    dot.style.top =
      (b === flat ? 94 : b === home ? 6 : ((255 - b.z - (b.code ? 5 : 21.5)) * 100) / 276) + '%';
    item.append(label);
    $('cityPlaces').append(item);
    $('cityPlan').append(dot);
    for (const button of [label, dot]) button.addEventListener('click', () => mark(b));
    return { label, dot, b };
  });
  function refresh() {
    map($('cityRoads'), m, false);
    put('jobMap', m.employment.founder ? 'Manage Last Bus →' : 'Job offers & startup →');
    put('cityProgress', m.story.week.name + ' · ' + m.story.title + ' · ' + m.done + '/12 deliveries');
    put(
      'cityRoute',
      m.pool.trip
        ? 'Carpool · ' + m.pool.names()
        : m.job
          ? 'Deliver to ' + m.job.to.building
          : m.pin
            ? 'Heading to ' + m.pin.building
            : m.story.race
              ? m.story.stage.goal
              : m.story.destination
                ? m.story.week.name + ' · ' + m.story.headline
                : 'Choose an office',
    );
    put(
      'cityRouteHint',
      m.pool.trip
        ? m.pool.hint.join(' · ')
        : m.job
          ? m.job.from.brief
          : m.pin
            ? 'Tap the marker again to clear the pin.'
            : m.story.destination
              ? instruction(m, touch()).join(' · ')
              : 'Enter from the south. Take the lift to find a meeting.',
    );
    put('cityTrack', m.story.id ? 'Follow story' : 'Follow the week');
    $('cityTrack').hidden = !m.pin || !m.story.destination || !!m.pool.trip;
    $('cityCancel').hidden = !m.job;
    for (const { label, dot, b } of markers) {
      const selected = (m.job?.to ?? m.destination) === b;
      for (const button of [label, dot]) {
        button.classList.toggle('selected', selected);
        button.disabled = !!m.job || !!m.story.race || !!m.pool.trip;
      }
      if (b.code) {
        putText(label, b.code + '. ' + b.building);
        label.title = b.meeting;
        continue;
      }
      if (b === flat) {
        putText(label, m.wallet.home ? 'Q. Quay Flats' : 'Q. My flat');
        label.title = b.meeting;
        continue;
      }
      if (b === home) {
        putText(label, m.wallet.home ? 'H. My home' : 'H. Harbour House');
        label.title = 'Harbour Walk · ' + b.meeting;
        continue;
      }
      putText(label, b.id + 1 + '. ' + b.building + (m.completed & (1 << b.id) ? ' ✓' : ''));
      label.title = b.meeting + (m.best[b.id] ? ' · Best ' + m.best[b.id] + ' s' : '');
    }
    put(
      'cityHow',
      touch()
        ? 'Drag to look. Tap nearby coworkers to talk.'
        : 'WASD to move · Drag to look · E to interact · T to talk · F to fly',
    );
  }
  function putText(el, s) {
    if (el.textContent !== s) el.textContent = s;
  }
  function pause(value, showMap = true) {
    if (!view) return;
    clear();
    dismissShortcuts();
    paused = value;
    if (value) {
      rideChat.pause();
      sound.pursuitSound(null);
    }
    atlas.hidden = !value || !showMap;
    for (const child of ui.children) if (child !== atlas) child.inert = value;
    if (value) {
      toast = 0;
      m.save();
      if (!showMap) return;
      refresh();
      $('cityResume').focus({ preventScroll: true });
    } else {
      ui.focus({ preventScroll: true });
      hud();
    }
  }
  const after = afterUI({
    sound,
    getCity: () => m,
    pause,
    draw: () => {
      hud();
      view?.draw(0);
    },
  });
  const rideChat = rideTalkUI({ getCity: () => m, clear, sound, agenda: () => after.open('today') });
  on('plotBadge', () => {
    if (!paused && view) {
      clear();
      if ($('plotBadge').dataset.state === 'pressure') openPressure(m);
      else if ($('plotBadge').dataset.state === 'revenge') openRevenge(m);
      else if ($('plotBadge').dataset.state === 'repair') {
        const at = m.plots.target;
        if (at === 'collect' || at === 'reconcile') m.plots.inspect();
        else openRepair(m, m.people.fallout.repair.reminder);
      } else openCase(m);
    }
  });
  on('openPool', () => {
    if (!paused && view) after.open('pool');
  });
  on('dayClock', () => {
    if (!paused && view) after.open('today');
  });
  on('openAfter', () => {
    if (!paused && view) after.open('places');
  });
  const openOffers = employmentUI({
    getCity: () => m,
    sound,
    onExit(changed) {
      if (!m) return;
      clear();
      if (changed) {
        for (const id of ['storyInbox', 'walletDialog', 'weekDialog']) if ($(id).open) $(id).close();
        pause(false);
      } else if (!paused && !document.querySelector('dialog[open]')) ui.focus({ preventScroll: true });
    },
  });
  for (const el of document.querySelectorAll('.openJobs'))
    el.addEventListener('click', () => {
      clear();
      openOffers();
    });
  const wallet = walletUI({ getCity: () => m, pause });
  on('openWallet', () => {
    if (!paused && view) wallet.open();
  });
  const inbox = inboxUI({ getCity: () => m, pause, clear, readDecision: () => work.notebook() });
  on('openInbox', () => inbox(false));
  on('officeHook', () => start('#inbox'));
  const coworkers = colleagueUI({ getCity: () => m, getView: () => view, clear, paused: () => paused });
  const work = workUI({ getCity: () => m, pause, refresh, clear, history: coworkers.history });
  const banter = $('cityBanter'),
    replies = $('hallReplies');
  function reply(index) {
    if (paused || !m?.life.answer(index)) return;
    m.save();
    ui.focus({ preventScroll: true });
    hud();
  }
  on('replyOne', () => reply(0));
  on('replyTwo', () => reply(1));
  function chatter() {
    if (m.desk.active || m.office?.presenting) {
      banter.hidden = replies.hidden = true;
      return false;
    }
    const line = m.lunch.active ? m.lunch.line : m.life.bubble;
    if (!line && view.quip && !paused && toast <= 0 && !m.pool.trip) {
      banter.hidden = false;
      replies.hidden = true;
      if (banter.dataset.kind !== 'miwl') {
        banter.dataset.kind = 'miwl';
        banter.style.removeProperty('transform');
        put('banterName', 'Miwl');
      }
      put('banterLine', view.quip);
      return false;
    }
    const point = line && view.speechPoint(line);
    // On narrow screens the dialogue has its own space above the player.
    const narrow = ui.clientWidth < 741 || ui.clientWidth < ui.clientHeight * 0.9;
    const visible = !!point || (!!line && (m.life.canAnswer || m.lunch.active));
    banter.hidden = !visible;
    const active = visible && m.life.canAnswer;
    replies.hidden = !active;
    if (!visible) return false;
    if (active) {
      put('hallFirst', line.choices[0]);
      put('hallSecond', line.choices[1]);
    }
    put(
      'banterName',
      line.actor.name +
        (line.actor.private ? '  ·  In private' : line.type === 'gossip' ? '  ·  Overheard' : ''),
    );
    put('banterLine', line.text);
    if (banter.dataset.kind !== line.type) banter.dataset.kind = line.type;
    const w = ui.clientWidth,
      h = ui.clientHeight;
    const half = banter.offsetWidth / 2;
    const target = (point?.x ?? 0.5) * w;
    const x = clamp(target, half + 12, w - half - 12);
    const floor = narrow ? h * 0.56 : h * 0.62;
    const y = clamp(
      (point?.y ?? 0.35) * h - 8,
      Math.min(floor, banter.offsetHeight + (narrow ? 75 : 82)),
      floor,
    );
    banter.style.setProperty('--tip', clamp(target - x, -half + 22, half - 22) + 'px');
    banter.style.transform =
      'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0) translate(-50%,-100%)';
    return active;
  }
  // Use the same projected world points for touch, mouse and the ride tags.
  // A tap requests the normal collision-checked walk, never a teleport.
  const rides = { bike: $('rideBike'), car: $('driveCar') };
  const stations = { wash: vanity, dress: wardrobe, eat: counter };
  function choose(kind) {
    if (!m || paused || !quick.hidden || m.routine.busy) return;
    if (rides[kind] ? m.routine.takeRide(kind) : m.routine.start(kind)) {
      ui.focus({ preventScroll: true });
    }
  }
  for (const [kind, button] of Object.entries(rides)) button.addEventListener('click', () => choose(kind));
  function rideTags() {
    const visible = m.routine.driveway && !m.routine.busy;
    ui.classList.toggle('choosingRide', visible);
    for (const [kind, button] of Object.entries(rides)) {
      const point = visible && view.speechPoint({ actor: m[kind], height: kind === 'car' ? 1.64 : 1.7 });
      button.hidden = !point || point.y < 0.14 || point.y > 0.86;
      if (button.hidden) continue;
      const x = clamp(point.x * ui.clientWidth, 47, ui.clientWidth - 47);
      const y = Math.max(point.y * ui.clientHeight, 114);
      button.style.transform =
        'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0) translate(-50%,-100%)';
    }
  }
  function pickMorning(x, y) {
    const a = m.routine;
    if (a.busy || (!m.atHome && !a.driveway)) return false;
    const box = ui.getBoundingClientRect();
    let best = Math.max(38, Math.min(box.width, box.height) * 0.115),
      selected;
    function test(kind, actor, height) {
      const q = view.speechPoint({ actor, height });
      if (!q) return;
      const d = Math.hypot(x - box.left - q.x * box.width, y - box.top - q.y * box.height);
      if (d < best) {
        best = d;
        selected = kind;
      }
    }
    if (m.atHome) {
      if (a.inBed) test('wake', world(a.door, bed.x, bed.z), 1.68);
      for (const kind of a.stations) {
        const spot = stations[kind];
        test(kind, world(a.door, spot.x, spot.z), kind === 'dress' ? 1.9 : 1.29);
        test(kind, world(a.door, ...stops[kind].point), 0.1);
      }
      if (a.next === 'leave') test('leave', world(a.door, ...stops.leave.point), 0.1);
    } else {
      test('car', m.car, 0.83);
      test('bike', m.bike, 0.78);
    }
    if (selected) choose(selected);
    return !!selected;
  }
  function deskControls() {
    const d = m.desk;
    const show = m.office?.presenting;
    const lunch = m.lunch;
    ui.classList.toggle('working', d.active || !!show || lunch.active);
    ui.classList.toggle('cafeteria', lunch.here);
    ui.classList.toggle('presenting', !!show);
    const timer = $('pitchTimer');
    timer.hidden = !show?.timed;
    if (!timer.hidden)
      timer.firstElementChild.style.transform = 'scaleX(' + Math.min(1, show.remaining / show.limit) + ')';
    ui.classList.toggle(
      'atCubicles',
      !!m.office?.upper && !m.office.ride && !lunch.here && m.office.p.z < 19.2,
    );
    $('leaveDesk').hidden = lunch.active
      ? !lunch.sitting || lunch.phase === 'stand' || lunch.phase === 'finish'
      : show
        ? show.phase === 'finish'
        : !d.seated || !['ready', 'open', 'work'].includes(d.phase);
    const track = $('workTrack');
    track.hidden = !d.checking;
    if (track.hidden) return;
    const start = Math.max(0, d.target - d.tolerance);
    $('workZone').style.left = start * 100 + '%';
    $('workZone').style.width = (Math.min(1, d.target + d.tolerance) - start) * 100 + '%';
    $('workCursor').style.left = d.cursor * 100 + '%';
    track.classList.toggle('onTarget', d.hit);
    track.classList.toggle('missed', d.feedback < 0);
  }
  function leaveDesk() {
    if (paused) return;
    if (m.lunch.active) {
      clear();
      m.lunch.leave();
    } else if (m.office?.presenting) {
      if (m.office.presenting.phase === 'finish') return;
      clear();
      m.office.presenting.leave();
    } else if (m.desk.seated) m.desk.leave();
    else return;
    ui.focus({ preventScroll: true });
  }
  on('leaveDesk', leaveDesk);
  function pickLunch(x, y) {
    const lunch = m.lunch;
    if (!lunch.here || paused) return false;
    const rect = ui.getBoundingClientRect();
    const distance = (actor, height) => {
      const p = view.speechPoint({ actor, local: true, height });
      return p ? Math.hypot(x - rect.left - p.x * rect.width, y - rect.top - p.y * rect.height) : Infinity;
    };
    const reach = Math.max(55, Math.min(rect.width, rect.height) * 0.21);
    if (lunch.active && lunch.phase === 'share') {
      const hits = guests.map((p) => distance(p, 1.49));
      const index = hits[0] < hits[1] ? 0 : 1;
      if (hits[index] < reach) {
        guest = index;
        action = true;
      }
    } else if (lunch.available && distance(lunch.station, lunch.carrying ? 0.75 : 1.14) < reach)
      action = true;
    return true;
  }
  function pickShow(x, y) {
    const show = m.office?.presenting;
    if (!show) return false;
    if (paused || !show.action) return true;
    const box = ui.getBoundingClientRect();
    const point = (x, y, z) => view.speechPoint({ actor: { x, z }, local: true, height: y });
    const u = (x - box.left) / box.width,
      v = (y - box.top) / box.height;
    if (show.phase === 'plug') {
      const laptop = point(0.28, 1.36, 36.5);
      if (laptop && Math.abs(u - laptop.x) < 0.3 && Math.abs(v - laptop.y) < 0.29) action = true;
      return true;
    }
    const a = point(-board.width / 2, board.y + board.height / 2, board.z);
    const b = point(board.width / 2, board.y - board.height / 2, board.z);
    if (a && b && u >= a.x - 0.02 && u <= b.x + 0.02 && v >= a.y - 0.018 && v <= b.y + 0.018) {
      panel = clamp(Math.floor((3 * (u - a.x)) / (b.x - a.x)), 0, 2);
      action = true;
    }
    return true;
  }
  function pickDesk(x, y) {
    if (!m.office?.upper || paused) return false;
    const d = m.desk,
      kind = d.station;
    if (!d.active && !kind) return false;
    const target = kind === 'coffee' ? coffeeSpot : chairSpot;
    const box = ui.getBoundingClientRect();
    function close(z, height) {
      const point = view.speechPoint({ actor: { x: target.x, z }, height, local: true });
      return (
        point &&
        Math.hypot(x - box.left - point.x * box.width, y - box.top - point.y * box.height) <
          Math.max(42, Math.min(box.width, box.height) * (d.seated ? 0.24 : 0.12))
      );
    }
    if (close(counterZ, 1.38) || (!d.seated && close(target.z, 0.66))) {
      if (d.action) action = true;
      return true;
    }
    return d.active;
  }
  function key(e) {
    if ($('caseDialog').open) return;
    const k = e.key.toLowerCase();
    if (!view) return;
    if (cheats.key(e, k, paused)) return;
    if (!quick.hidden) {
      if (k === 'tab' || k === 'enter' || k === ' ') return;
      dismissShortcuts();
      if (k === 'escape') {
        e.preventDefault();
        more.focus({ preventScroll: true });
        return;
      }
    }
    if (m.patrol.chase && !paused && ['r', 'g', 'h', 't', 'n', 'i', 'b', 'f'].includes(k)) return;
    if (!paused && (m.desk.active || m.office?.presenting || m.lunch.active)) {
      if (k === 'escape' && (m.desk.seated || m.office?.presenting || m.lunch.active)) {
        e.preventDefault();
        if (!e.repeat) leaveDesk();
        return;
      }
      if (['r', 'g', 'h', 't', 'n', 'i', 'b', 'f'].includes(k)) return;
    }
    if (!paused && !m.patrol.chase && rideChat.key(e, k)) return;
    if (m.after.game && paused && !['m', 'p', 'escape'].includes(k)) return;
    if (!paused && m.after.game) {
      if (['m', 'p'].includes(k)) {
        if (!e.repeat) pause(true);
        return;
      }
      after.key(e, k);
      return;
    }
    if (m.routine.locked && !paused && ['g', 't', 'i', 'b', 'n'].includes(k)) return;
    if (k === 'r' && !paused) {
      e.preventDefault();
      if (!e.repeat) after.open('pool');
      return;
    }
    if (k === 'h' && !paused) {
      e.preventDefault();
      if (!e.repeat) after.open('today');
      return;
    }
    if (k === 'g' && !paused) {
      e.preventDefault();
      if (!e.repeat) after.open('places');
      return;
    }
    if (k === 'b' && !paused) {
      e.preventDefault();
      if (!e.repeat) wallet.open();
      return;
    }
    if (k === 'i') {
      e.preventDefault();
      if (!e.repeat) inbox(paused);
      return;
    }
    if (k === 't' && !paused) {
      e.preventDefault();
      if (!e.repeat) coworkers.prompt();
      return;
    }
    if (k === 'n') {
      e.preventDefault();
      if (!e.repeat) work.notebook(paused);
      return;
    }
    if (!paused && (k === '1' || k === '2') && m.routine.driveway) {
      e.preventDefault();
      if (!e.repeat) choose(k === '1' ? 'bike' : 'car');
      return;
    }
    if (!paused && !m.gun?.armed && m.life.canAnswer && (k === '1' || k === '2')) {
      e.preventDefault();
      if (!e.repeat) reply(Number(k) - 1);
      return;
    }
    if (!paused && m.story.dialogue) {
      if (
        (m.story === m.career || m.story === m.tenure) &&
        m.story.board &&
        (['enter', 'backspace'].includes(k) || /^[1-4]$/.test(k))
      ) {
        if (k === 'enter' && e.target.tagName === 'BUTTON') return;
        e.preventDefault();
        if (!e.repeat) work.boardKey(k, e.shiftKey);
        return;
      }
      if (
        k === '1' ||
        k === '2' ||
        (k === '3' &&
          (m.story === m.employment ||
            m.story === m.tenure ||
            (m.story.id && m.story.phase === 1 && !m.story.demo)))
      ) {
        e.preventDefault();
        if (!e.repeat) work.answer(Number(k) - 1);
        return;
      }
      if (e.target.id === 'cutoff' && !['escape', 'm', 'p'].includes(k)) return;
    }
    if (k === 'escape' && m.office?.seated && !paused) {
      e.preventDefault();
      if (!e.repeat) {
        clear();
        m.leaveSeat(false);
        ui.focus({ preventScroll: true });
      }
      return;
    }
    if (['m', 'p', 'escape'].includes(k)) {
      e.preventDefault();
      if (!e.repeat) pause(!paused);
      return;
    }
    if (paused) return;
    if (
      ![
        'arrowleft',
        'arrowright',
        'arrowup',
        'arrowdown',
        'a',
        's',
        'd',
        'w',
        'shift',
        'q',
        'e',
        'f',
        ' ',
        'enter',
        'j',
        'l',
      ].includes(k)
    )
      return;
    if ((k === 'enter' || k === ' ') && e.target.tagName === 'BUTTON') return;
    e.preventDefault();
    if (e.repeat) return;
    sound.unlock();
    if (k === 'e' || k === 'enter' || (k === ' ' && m.office)) action = true;
    if (k === 'f') fly = true;
    if (k === ' ') jump = true;
    keys.add(k);
  }
  function pursuitHud() {
    const c = m.patrol.chase,
      panel = $('cityPursuit');
    if (c && panel.hidden) rideChat.pause();
    ui.classList.toggle('pursuit', !!c);
    panel.hidden = !c;
    if (!c) return;
    const { label, short, fine } = m.patrol.charge;
    put('patrolCharge', short ?? label);
    put('patrolGap', Math.round(c.gap) + ' m');
    let meter,
      order,
      hint,
      state = 'stop';
    const seconds = (n) => Math.max(0.1, n).toFixed(1) + ' s';
    if (c.pulling) {
      order = 'Pulling over';
      hint = c.fleeing || m.patrol.arrestRisk ? 'Surrendering to police' : 'Paying ' + money(fine);
      meter = Math.min(1, Math.abs(m.speed) / 40);
    } else if (!c.fleeing) {
      const key = touch() ? 'Tap ' : 'E · ';
      order = m.patrol.arrestRisk ? key + 'Surrender · Arrest' : key + 'Pull over · ' + money(fine);
      hint = 'Keep driving to flee · ' + seconds(decisionTime - c.time);
      meter = 1 - c.time / decisionTime;
    } else if (c.lost > 0) {
      state = 'clear';
      order = 'Losing the patrol';
      hint = 'Hold the gap · ' + seconds(breakTime - c.lost);
      meter = c.lost / breakTime;
    } else if (c.close > 0) {
      state = 'danger';
      order = touch() ? 'Hold Turbo to get clear' : 'Hold Shift to get clear';
      hint = 'Arrest in ' + seconds(catchTime - c.close);
      meter = c.close / catchTime;
    } else {
      state = 'pursuit';
      order = 'Police pursuit';
      hint = 'Open a ' + escapeGap + ' m gap to escape';
      meter = Math.min(1, c.gap / escapeGap);
    }
    if (panel.dataset.state !== state) panel.dataset.state = state;
    panel.style.setProperty('--meter', meter);
    put('patrolOrder', order);
    put('patrolHint', hint);
  }
  // A new diagonal arrow can trigger an expensive system font search
  // during a turn. Keep the text and use a rotated shape for direction.
  const directionNames = ['Up', 'Up right', 'Right', 'Down right', 'Down', 'Down left', 'Left', 'Up left'];
  function routeLabel(element) {
    let previous;
    return (value) => {
      if (previous === value) return;
      previous = value;
      const parts = (value ?? '').split(/([↑↗→↘↓↙←↖])/);
      if (parts.length === 1) {
        element.textContent = value;
        return;
      }
      for (let i = 1; i < parts.length; i += 2) {
        const index = '↑↗→↘↓↙←↖'.indexOf(parts[i]);
        const arrow = document.createElement('i');
        arrow.className = 'routeArrow';
        arrow.setAttribute('role', 'img');
        arrow.setAttribute('aria-label', directionNames[index]);
        arrow.style.transform = 'rotate(' + index * 45 + 'deg)';
        parts[i] = arrow;
      }
      element.replaceChildren(...parts);
    };
  }
  const showGoal = routeLabel($('cityGoal'));
  const showHint = routeLabel($('cityHint'));
  function hud() {
    cheats.hud();
    ui.classList.toggle('atHome', !!m.atHome);
    ui.classList.toggle('homeLocked', !!m.routine.locked);
    ui.classList.toggle('firstMorning', m.routine.opening && m.atHome);
    rideTags();
    deskControls();
    if (!paused && !m.patrol.chase) rideChat.render();
    if (after.hud(m)) return;
    $('openPool').hidden =
      !!m.pool.animation ||
      !(m.pool.trip || m.pool.available || m.pool.afterWork) ||
      m.routine.busy ||
      !!m.office?.seated ||
      !!m.office?.presenting ||
      !!m.office?.ride;
    ui.classList.toggle('carpooling', !!m.pool.trip);
    put(
      'poolLabel',
      m.pool.trip
        ? m.pool.aboard.length
          ? 'Riders · ' + m.pool.aboard.length
          : 'My trip'
        : m.pool.afterWork
          ? 'After work'
          : 'Carpool',
    );
    const r = m.office,
      meeting = r?.seated,
      air = m.mode === 'air',
      v = m.ride;
    wallet.draw(m);
    caseHud(m);
    coworkers.hud();
    work.hud(m);
    if (m.pool.trip) {
      put('cityDay', m.pool.venue ? 'Night out' : 'Carpool');
      put('cityStory', m.pool.names(m.pool.stage === 'drop' ? m.pool.aboard : undefined));
    }
    const responding = chatter();
    const guide = m.story.stage?.flight && !m.job && !m.pin && m.story.week.confirmations < m.story.airGoal;
    const inline = !!(m.pool.trip || m.story.inHearing || m.story.floor || guide);
    const witness = !m.firstShift.resolved && m.plots.sofa?.[1]?.shift;
    if (witness || (m.firstShift.street && r?.byLift)) toast = 0;
    const lunchInvite = r?.returning && m.lunch.invited;
    const showNotice =
      toast > 0 &&
      !m.story.race &&
      !m.routine.locked &&
      !m.desk.active &&
      !r?.presenting &&
      !m.lunch.here &&
      !lunchInvite;
    $('cityNotice').classList.toggle('inline', inline);
    const [goal, hint] = instruction(m, touch());
    put('cityName', address(m));
    const compactSpeed = v && compact.matches;
    put(
      'cityMode',
      (compactSpeed
        ? ''
        : !r && !air && !v && m.employment.away
          ? m.employment.role + ' · ' + m.employment.title
          : !r && !air && !v && m.career.done
            ? m.tenure.role
            : m.review.result?.promoted && !r && !air && !v
              ? 'Head of Delivery'
              : m.label) +
        (air
          ? '  ·  ' + Math.round(m.p.y) + ' m'
          : v
            ? (compactSpeed ? '' : '  ·  ') + Math.round(Math.abs(m.speed) * 3.6) + ' km/h'
            : ''),
    );
    const enforcing = !!v && !m.story.race && !m.transition;
    const { warning, notice, elapsed, tickets } = m.patrol;
    const police = $('cityPolice');
    $('cityLimit').hidden = !enforcing;
    put('cityLimit', String(speedLimit));
    police.hidden = !enforcing || !(warning || notice);
    police.classList.toggle('escape', !!notice?.escape && !warning);
    if (!police.hidden) {
      const progress = warning ? elapsed / warning.grace : notice.time / 4;
      police.style.setProperty('--remaining', Math.max(0, warning ? 1 - progress : progress));
      police.classList.toggle('ticket', !warning);
      put('cityViolation', warning?.warning ?? notice.text);
      put(
        'cityPenalty',
        warning
          ? warning.label +
              ' · ' +
              (tickets + 1 >= dailyLimit || m.clock.drinks ? 'Arrest risk' : '₹' + warning.fine + ' fine')
          : notice?.escape
            ? 'No fine · No case filed'
            : 'Ticket ' +
              tickets +
              ' of ' +
              dailyLimit +
              (tickets === dailyLimit - 1 ? ' · Next one means arrest' : ' · Police file updated'),
      );
    }
    showGoal(goal);
    showHint(hint);
    $('cityNotice').hidden = !showNotice || !!meeting || responding;
    $('cityMeeting').hidden = !meeting;
    const shift = m.firstShift;
    const offerReport =
      shift.street &&
      m.shuttle.week.records[0] &&
      m.shuttle.week.day === 1 &&
      m.shuttle.week.page === 'choice' &&
      m.clock.day === 1 &&
      m.story === m.shuttle;
    $('shiftPing').hidden =
      !offerReport ||
      !!(m.office || m.story.race || m.job || m.pool.trip || m.transition || m.ride || air || m.atHome);
    if (!$('shiftPing').hidden) put('shiftPing', 'My survival report ↗');
    $('shiftMeeting').hidden = !(meeting && m.story.done);
    if (meeting) {
      const v = m.employment.venture;
      put(
        'jobMeeting',
        v
          ? v.meeting
            ? 'Growth · Meeting details →'
            : v.board.ousted
              ? 'Take back Last Bus →'
              : v.board.pending
                ? 'Growth · CEO vote →'
                : v.acquired
                  ? 'Manage group →'
                  : 'Grow Last Bus →'
          : 'Job offers & startup →',
      );
    }
    $('jobMeeting').hidden = !(meeting && (m.employment.away || m.story.done));
    $('cityTask').hidden = !!meeting || (showNotice && !inline) || responding;
    $('cityKeys').hidden =
      !!meeting || touch() || !!m.routine.motion || m.desk.active || !!r?.presenting || m.lunch.active;
    $('cityButtons').hidden = !!meeting || !!r?.ride || !!m.transition || !!m.pool.animation;
    $('cityRadar').hidden = !!r || m.atHome;
    stick.hidden =
      !touch() ||
      !!meeting ||
      !!r?.ride ||
      !!m.routine.motion ||
      m.desk.active ||
      !!r?.presenting ||
      m.lunch.active;
    $('cityFly').hidden = !!m.patrol.chase || m.atHome || (!!r && !m.story.inHearing);
    $('cityFly').disabled = !!m.story.inHearing && !!m.story.cool;
    $('cityAct').hidden =
      (air && !guide) ||
      !!m.story.inHearing ||
      m.routine.busy ||
      (m.desk.active && !m.desk.action) ||
      (m.lunch.active && !m.lunch.action) ||
      (!!r?.presenting && (!r.presenting.action || (touch() && r.presenting.phase === 'steal')));
    $('cityBoost').hidden = !touch() || !!r || m.atHome;
    $('cityUp').hidden = $('cityDown').hidden = !air || !touch();
    put('cityBoost', v ? 'Turbo' : air ? 'Boost' : 'Sprint');
    put(
      'cityFlyLabel',
      m.story.inHearing
        ? m.story.cool
          ? 'Shield ' + m.story.cool
          : 'Moonshield'
        : air
          ? m.landing
            ? 'Cancel'
            : 'Land'
          : 'Fly',
    );
    put('cityActLabel', air && guide ? (m.story.guiding ? 'Unlink' : 'Guide') : m.action);
    put('cityMove', r ? 'WASD   Move' : 'WASD   ' + (v ? 'Drive' : air ? 'Fly' : 'Move'));
    put(
      'cityExtra',
      m.story.inHearing
        ? 'F   Moonshield'
        : r || m.atHome
          ? 'E   Interact'
          : air
            ? 'Space / Q   Height      Shift   Boost'
            : v
              ? 'Shift   Turbo'
              : 'Shift   Run      Drag   Look',
    );
    if (!r && m.time - lastMap >= 1 / 30) {
      lastMap = m.time;
      map($('cityCompass'), m, true);
    }
  }
  function tick(dt, dirty, frameSeconds = dt) {
    if (!view) return;
    if (paused || !quick.hidden || $('caseDialog').open || $('survivalDialog').open || $('jobDialog').open) {
      if (dirty) view.draw(0);
      sound.tick(null, null, false);
      return;
    }
    const pressure = m.story.pressure;
    if (
      action &&
      pressure?.pending &&
      !pressure.backed &&
      m.office?.atSeat &&
      !m.office.presenting &&
      !m.office.seated &&
      !m.office.ride &&
      m.office.site === m.story.site &&
      !m.job &&
      clearedPressure !== pressure
    ) {
      clear();
      openPressure(m, {
        enter: () => {
          clearedPressure = pressure;
          action = true;
        },
      });
      return;
    }
    if (!m.patrol.chase) rideChat.tick(dt);
    if (m.rideTalk.focus) {
      sound.tick(null, null, false);
      view.draw(dt, frameSeconds);
      return;
    }
    const pressed = (...a) => a.some((k) => keys.has(k));
    if (keys.has('x')) cheats.fire();
    const axis = (x, y) => clamp(x + y, -1, 1);
    const input = {
      forward: axis(pressed('w', 'arrowup') - pressed('s', 'arrowdown'), thumb?.y || 0),
      side: axis(pressed('d', 'arrowright') - pressed('a', 'arrowleft'), thumb?.x || 0),
      turn: pressed('l') - pressed('j'),
      boost: pressed('shift') || held.has('boost'),
      up: pressed(' ') || held.has('up'),
      down: pressed('q') || held.has('down'),
    };
    bank += dt;
    while (bank >= 1 / 120 - 1e-9) {
      if (!m.office && m.mode !== 'walk') {
        m.look = clamp(m.look + input.turn / 62, -Math.PI, Math.PI);
        if (!drag && !input.turn && Math.abs(input.forward) > 0.13) m.look *= Math.exp(-4.1 / 120);
      }
      m.step(1 / 120, { ...input, action, fly, jump, panel, guest });
      guest = undefined;
      panel = undefined;
      clearedPressure = null;
      jump = action = fly = false;
      bank -= 1 / 120;
    }
    animateDeparture();
    if (m.dirty || m.time - lastSave >= 3) {
      m.save();
      lastSave = m.time;
    }
    toast -= dt;
    for (const [name, msg] of m.events) {
      if (name === 'inspectFirstDay') {
        openShift();
        continue;
      }
      if (name === 'inspectPressure') {
        clear();
        openPressure(m);
        continue;
      }
      if (name === 'inspectRepair') {
        clear();
        openRepair(m, m.people.fallout.repair.active, msg);
        continue;
      }
      if (name === 'inspectRevenge') {
        clear();
        openRevenge(m);
        continue;
      }
      if (name === 'inspectPlot') {
        clear();
        openCase(m);
        continue;
      }
      if (name === 'venue') {
        after.open('venue');
        continue;
      }
      if (name === 'property') {
        wallet.open();
        continue;
      }
      sound.play(name);
      if (msg) {
        put('cityNotice', msg);
        toast =
          m.story.inHearing ||
          m.story.floor ||
          (m.firstShift.street && m.story === m.shuttle && m.shuttle.week.day === 0 && m.office)
            ? 1.85
            : 3.25;
      }
    }
    m.events.length = 0;
    const { p, ride: v } = m,
      air = m.mode === 'air';
    const player = {
      vx: Math.hypot(p.vx, p.vz) * (air ? 1 : v ? 12 : 32),
      vs: 0,
      vy: p.vy * 18,
      turbo: v ? m.turbo : air && input.boost,
      grounded: !air && !p.vy,
    };
    sound.tick(
      { flight: air, player, started: true, stats: { engine: 1 } },
      {
        vehicle: m.transition ? null : v?.type,
        depth: true,
        activity: m.after.game?.kind,
        pursuit: m.patrol.chase || (m.gun?.armed && m.gun.stars >= 2 ? m.gun.siren : null),
      },
      true,
    );
    pursuitHud();
    view.draw(dt, frameSeconds);
    ink(m, dt);
    hud();
  }
  function blur() {
    if (m) {
      clear();
      m.save();
      if (!paused && view && !m.people.current && !$('survivalDialog').open && !$('jobDialog').open)
        pause(true);
    }
  }
  function capture(el, begin, move, end) {
    el.addEventListener('pointerdown', (e) => {
      if (!view || paused) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      sound.unlock();
      begin(e);
    });
    el.addEventListener('pointermove', (e) => {
      if (el.hasPointerCapture(e.pointerId)) move(e);
    });
    for (const name of ['pointercancel', 'pointerup', 'lostpointercapture']) el.addEventListener(name, end);
  }
  capture(
    $('cityLook'),
    (e) => (drag = { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, id: e.pointerId }),
    (e) => {
      if (drag?.id !== e.pointerId) return;
      if (!m.office && !m.atHome && !m.routine.locked) {
        const dx = (drag.x - e.clientX) * 0.009;
        if (m.mode === 'walk' || m.mode === 'air') m.yaw += dx;
        else m.look += dx;
        m.pitch = clamp(m.pitch + (e.clientY - drag.y) * 0.006, -0.31, 0.82);
      }
      drag.x = e.clientX;
      drag.y = e.clientY;
    },
    (e) => {
      if (drag?.id !== e.pointerId) return;
      const tap = e.type === 'pointerup' && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 8;
      drag = null;
      if (tap && cheats.fire(e.clientX, e.clientY)) return;
      if (
        tap &&
        !pickLunch(e.clientX, e.clientY) &&
        !pickShow(e.clientX, e.clientY) &&
        !pickDesk(e.clientX, e.clientY) &&
        !pickMorning(e.clientX, e.clientY)
      )
        coworkers.pick(e.clientX, e.clientY);
    },
  );
  const jog = (e) => {
    if (thumb?.id !== e.pointerId) return;
    const box = stick.getBoundingClientRect(),
      x = (e.clientX - box.left - box.width / 2) / (0.34 * box.width),
      y = (e.clientY - box.top - box.height / 2) / (0.34 * box.height);
    const d = Math.max(1, Math.hypot(x, y));
    thumb.x = Math.abs(x / d) < 0.135 ? 0 : x / d;
    thumb.y = Math.abs(y / d) < 0.135 ? 0 : -y / d;
    stick.firstElementChild.style.transform = 'translate(' + (x / d) * 68 + '%,' + (y / d) * 68 + '%)';
  };
  capture(
    stick,
    (e) => {
      thumb = { id: e.pointerId };
      jog(e);
    },
    jog,
    (e) => {
      if (thumb?.id === e.pointerId) {
        thumb = null;
        stick.firstElementChild.style.transform = '';
      }
    },
  );
  for (const button of $('cityButtons').querySelectorAll('[data-hold]')) {
    const k = button.dataset.hold;
    capture(
      button,
      () => held.add(k),
      () => {},
      () => held.delete(k),
    );
  }
  on('cityAct', () => {
    action = true;
    ui.focus({ preventScroll: true });
  });
  on('cityFly', () => {
    fly = true;
    ui.focus({ preventScroll: true });
  });
  on('cityDecline', () => m.leaveSeat(false));
  on('cityAccept', () => m.leaveSeat(true));
  on('cityStart', () => start('#city'));
  on('cityPause', () => pause(true));
  on('cityRadar', () => pause(true));
  on('cityResume', () => pause(false));
  on('cityHome', quit);
  on('cityCancel', () => {
    m.job = null;
    m.save();
    refresh();
  });
  window.addEventListener('pagehide', () => {
    rideChat.pause();
    m?.save();
  });
  function invite(hash) {
    if (!m) return;
    clear();
    rideChat.pause();
    survival.invite(hash, m, () => {
      history.replaceState(null, '', location.pathname + location.search + '#city');
      clear();
      if (!paused && !document.querySelector('dialog[open]')) ui.focus({ preventScroll: true });
    });
  }
  return { start, tick, key, blur, invite, openOffers };
}
