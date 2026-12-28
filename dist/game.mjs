import { survivalUI } from './survival-ui.mjs';
import { CITY_SAVE } from './roam.mjs';
import { cityUI } from './roam-ui.mjs';
import { BossBattle, BOSSES, STORY_BOSSES } from './boss.mjs';
import { GameEngine, LEVELS } from './platformer.mjs';
import { RewardSession } from './reward-state.mjs';
import { createRewardUI } from './reward-ui.mjs';
import { GIFT_BY_ID } from './reward-catalog.mjs';
import { STAGES, dailyRace, worlds, trails, count, formatTime } from './adventure.mjs';
import { Race, challengeCode, decodeChallenge } from './race.mjs';
import { ISLANDS } from './three/course.mjs';
import { Profile } from './profile.mjs';
import { Sound } from './audio.mjs';
import { Scene, menuScene, loadArt } from './scene.mjs';

const $ = (id) => document.getElementById(id),
  on = (id, f) => $(id).addEventListener('click', f);
const icon = (name) => '<svg class="icon" aria-hidden="true"><use href="icons.svg#' + name + '"/></svg>';
const pad = (n) => String(n).padStart(2, '0');
const put = (id, t) => {
  if ($(id).textContent !== t) $(id).textContent = t;
};
const keyboardTouch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0;
let storage;
try {
  storage = window.localStorage;
} catch {}
const view = new URLSearchParams(location.search).get('view');
const prefer3D = view === '3d' || (view !== '2d' && !decodeChallenge(location.hash));
const supports3D = typeof WebGL2RenderingContext !== 'undefined';
const spatial =
  prefer3D && supports3D
    ? await import('./three/world.mjs').catch((err) => {
        console.error(err);
        return null;
      })
    : null;
const context =
  spatial &&
  spatial.gameContext(
    $('game'),
    !keyboardTouch && navigator.hardwareConcurrency > 6 && !(navigator.deviceMemory <= 4),
  );
const depth = !!context;
$('cityStart').hidden = !prefer3D;
const illustrated = prefer3D && !depth;
document.body.classList.toggle('spatial', prefer3D);
// Match the browser bar to the paper cover, then restore the dark colour in play.
const theme = document.querySelector('meta[name="theme-color"]');
const coverColor = theme.content;
const syncTheme = () => {
  theme.content = prefer3D && !$('home').hidden ? coverColor : '#03142c';
};
syncTheme();
new MutationObserver(syncTheme).observe($('home'), { attributeFilter: ['hidden'] });
$('edition').hidden =
  $('meet').hidden =
  $('skyRush').hidden =
  $('skyHelp').hidden =
  $('dashHelp').hidden =
    !depth;
$('view').hidden = depth || prefer3D || !supports3D;
if (illustrated) {
  put('cityPlayTitle', 'Play desk challenge');
  put('openingLine', '3D needs WebGL 2. Try the desk challenge on this device.');
  put('kickerText', 'An illustrated office comedy');
  $('map').parentElement.prepend($('play'));
  $('play').classList.remove('primary');
  $('play').title = 'Play the 2D island adventure';
} else if (!depth) {
  $('officeArt').remove();
  $('vista').querySelector('img').alt =
    'Miwl, an orange owl in glasses and a red scarf, watches a golden feather drift over the valley.';
  put('kickerText', 'Miwl’s adventure');
  const title = $('home').querySelector('h1');
  title.removeAttribute('aria-label');
  title.innerHTML = '<span>One More</span> <em>Try</em>';
  $('openingLine').hidden = true;
  if (view === '2d') document.title = 'One More Try · Miwl’s Adventure';
} else {
  $('workLinks').hidden = $('officeHook').hidden = $('officeHelp').hidden = false;
  const nav = $('map').parentElement;
  nav.prepend($('play'), $('skyRush'));
  $('play').classList.remove('primary');
  $('play').title = 'Play the island adventure';
  $('rides').querySelector('[data-vehicle="bike"]').lastChild.textContent = 'Street bike';
  $('play').querySelector('use').setAttribute('href', 'icons.svg#map');
  put(
    'footHelp',
    'Move with WASD, the arrow keys or the thumbstick. Hold Space or Jump for height. Press again in midair for one extra wingbeat. Drag the scene to look around. Press C or tap 360° view to see Miwl up close. Your 2D and 3D adventures save separately.',
  );
  put(
    'rideHelp',
    'Weave past taxis in the express lanes. Tailgating costs speed in the story and daily races. Use turbo over orange roadworks. Drag to look around before the race. Hold W or ↑ to drive. Steer with A and D or ← and →. Press S or ↓ to brake. On a phone, push the stick up to drive and slide sideways to steer. Hold Space or Turbo for a burst of speed. Steer while braking to slide. Straighten up after a long slide or follow your rival closely to refill turbo.',
  );
  put(
    'battleHelp',
    'Use WASD, arrows or the thumbstick. Circle Bramble and Vesper, jump the low attacks and leave the landing circles. Stay low under high sweeps. Ignore Byte and find the teal check mark. C opens the 360° view. Drag to rotate or use arrow keys, and press C again to return.',
  );
  $('bossSays').classList.remove('sr-only');
}
const profile = new Profile(
  storage,
  {
    reduced: matchMedia('(prefers-reduced-motion:reduce)').matches,
    showTouch: keyboardTouch,
  },
  depth,
);
const settings = profile.settings,
  sound = new Sound(profile);
const rewards = new RewardSession({ storage });
if (rewards.award?.revealed) profile.remember(rewards.award.giftId);
const rewardUI = createRewardUI(rewards, (id) => {
  profile.remember(id);
  sound.play('win');
  if ($('collectionDialog').open) renderCollection();
});
const canvas = $('game'),
  scene = depth ? new spatial.Scene3D(canvas, profile, context) : new Scene(canvas, profile),
  menu = menuScene($('fireflies'), profile);
const challenge = decodeChallenge(location.hash);
const keys = new Set(),
  touch = new Map();
let stage,
  game,
  route,
  vehicle = 'rally',
  mode = 'home',
  pending = false,
  dashPressed = false,
  waiting = true,
  transition = 0;
let last = 0,
  noticeTime = 0,
  mask = -1,
  accumulator = 0,
  quipTimeout,
  quipIndex = 0;
const active = () => mode === 'playing';
const modal = () => !!document.querySelector('dialog[open]');
function hasCareer() {
  try {
    return !!storage?.getItem(CITY_SAVE);
  } catch {
    return false;
  }
}
const survival = survivalUI({
  sound,
  canPlayCity: depth,
  stage: depth ? scene : null,
  hasCareer,
  openJobs: (offer) => city?.openOffers(offer),
  enterCity: (run) => city?.start('#city', run),
});
on('more', () => show('more'));
on('jobsShortcut', () => city?.start('#offers'));
// Close the launcher before a menu item opens its own dialog or starts a game.
$('moreDialog').addEventListener('click', (event) => {
  const item = event.target.closest('button, a');
  if (item && !item.matches('[data-close], #sound, #full')) $('moreDialog').close();
}, true);
on('survivalStart', () => survival.standalone());
if (illustrated) on('cityStart', () => survival.standalone());
window.addEventListener('hashchange', () => {
  if (!location.hash.startsWith('#survival')) return;
  if (mode === 'home' && (!modal() || $('survivalDialog').open)) survival.standalone(location.hash);
  else if (mode === 'city') city.invite(location.hash);
});
const city = depth
  ? cityUI({
      survival,
      scene,
      storage,
      sound,
      settings,
      keys,
      open() {
        release();
        if (game) scene.unload();
        mode = 'city';
        game = stage = route = result = null;
        showOverlay(false);
        last = 0;
      },
      close: home,
    })
  : null;
function updateSettings() {
  document.body.classList.toggle('reduce', settings.reduced);
  document.body.classList.toggle('using-touch', settings.showTouch);
  for (const k of Object.keys(settings)) $(k).checked = settings[k];
  const off = profile.muted || (!settings.sfx && !settings.music);
  $('sound').innerHTML = icon(off ? 'mute' : 'sound');
  $('sound').setAttribute('aria-label', ($('sound').title = off ? 'Turn on sound' : 'Mute sound'));
  if (game && !stage.vehicle) game.setAssist(settings.gentle);
  sound.sync();
}
function show(dialog) {
  release();
  const d = $(dialog + 'Dialog');
  if (d.open) return;
  d.showModal();
  d.scrollTop = 0;
}
for (const d of document.querySelectorAll('dialog')) {
  d.querySelector('[data-close]')?.addEventListener('click', () => d.close());
  d.addEventListener('click', (event) => {
    if (event.target !== d) return;
    const r = d.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      d.close();
  });
}
for (const key of Object.keys(settings)) {
  $(key).addEventListener('change', () => {
    settings[key] = $(key).checked;
    if (['sfx', 'music'].includes(key) && settings[key]) profile.muted = false;
    updateSettings();
    profile.save();
    hint();
    if (key === 'sfx') sound.play('feather');
  });
}
document.addEventListener(
  'click',
  (e) => {
    if (!e.target.closest('button')) return;
    sound.unlock();
    if (!e.target.closest('#touch')) sound.play('click');
  },
  true,
);
on('sound', () => {
  if (!settings.music && !settings.sfx) {
    settings.sfx = true;
    profile.muted = false;
  } else profile.muted = !profile.muted;
  updateSettings();
  profile.save();
  sound.play('click');
});
on('settings', () => show('settings'));
on('options', () => show('settings'));
on('help', () => show('help'));
on('disclaimer', () => show('disclaimer'));
// Keep the words of the original desk game in the new menu and intermissions.
const notes = [
  'Try, break it, learn, repeat until it works.',
  LEVELS[0].subtitle,
  LEVELS[1].subtitle,
  LEVELS[2].subtitle,
  'Not a straight line. Still counts.',
  'Waiting is also a move.',
  'Same owl. Slightly better information.',
  'The tab can stay open. You can take a break.',
  'Turns out the next attempt was worth it.',
  'Credit is free. Put their name on the slide.',
  'If the whole room is quiet, check on the newest person.',
  'Not always the smartest. Sometimes just the one who tried again.',
  'Climb the ladder. Keep your soul.',
];
let noteIndex = 0;
on('thought', () => {
  noteIndex = (noteIndex + 1) % notes.length;
  put('noteText', '“' + notes[noteIndex] + '”');
});
function bossPicker() {
  for (const b of $('rivals').children) {
    const beaten = profile.crowns.includes(b.dataset.boss);
    b.classList.toggle('beaten', beaten);
    b.querySelector('use').setAttribute('href', 'icons.svg#' + (beaten ? 'crown' : 'play'));
    b.setAttribute('aria-label', b.innerText + (beaten ? ' · Crown earned' : ''));
  }
  put(
    'bossTally',
    profile.crowns.length === 3
      ? 'All three crowns earned! Play again any time.'
      : profile.crowns.length + ' / 3 crowns · Beat five rounds to earn a crown.',
  );
  show('boss');
}
on('bosses', bossPicker);
on('moreBosses', () => {
  home();
  bossPicker();
});
for (const b of $('rivals').children) b.onclick = () => launch(BOSSES[b.dataset.boss], 'boss');
on('fromSettings', () => show('help'));
if (!document.fullscreenEnabled) $('full').hidden = true;
on('full', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $('full').hidden = true;
  }
});
document.addEventListener('fullscreenchange', () => {
  const full = !!document.fullscreenElement;
  $('full').innerHTML = icon(full ? 'compress' : 'expand');
  $('full').setAttribute('aria-label', ($('full').title = full ? 'Exit full screen' : 'Full screen'));
});
on('miwl', (e) => {
  const lines = [
    ...(depth ? ['I’m on mute, aren’t I?', 'That meeting could’ve been a nap.', 'My strengths? Excel. My weaknesses? Also Excel.', 'Mum thinks I run the place.'] : []),
    'I packed a pencil. Just in case.',
    'The scarf makes me faster.',
    'Want to race?',
    'One more try?',
  ];
  put('quip', lines[quipIndex++ % lines.length]);
  $('quip').hidden = false;
  if (!prefer3D) menu.spark(e.clientX, e.clientY);
  sound.play('hello');
  clearTimeout(quipTimeout);
  quipTimeout = setTimeout(() => ($('quip').hidden = true), 2200);
});
function updateHome() {
  if (depth) {
    const returning = hasCareer();
    put('cityPlayTitle', returning ? 'Continue 3D career' : 'Start 3D career');
    if (returning) {
      let save;
      try { save = JSON.parse(storage.getItem(CITY_SAVE)); } catch {}
      const day = save?.clock?.day;
      const shift = save?.firstShift?.street;
      put('openingLine', day === 1 && save.activeStory === 0 && shift && !shift.reviewed
        ? shift.proof ? 'Slide secured. Get to the meeting.' : 'Vesper still has your slide. Catch him in the lobby.'
        : (day > 0 ? 'Day ' + day + '. ' : '') + 'Someone booked another “quick sync”.');
    }
  }
  put('featherCount', profile.gold);
  put(
    'playText',
    depth
      ? profile.run
        ? 'Continue'
        : 'Islands'
      : profile.run
        ? 'Continue'
        : profile.records.at(-1).best
          ? 'Play again'
          : 'Play',
  );
  $('dailyDot').hidden = !!(profile.best(dailyRace('rally')).best || profile.best(dailyRace('bike')).best);
  $('collection').classList.toggle('new', rewards.award?.revealed === false);
  put(
    'storageMessage',
    profile.persistent
      ? 'Progress stays in this browser.'
      : 'Storage is unavailable. Progress stays in this tab only.',
  );
}
$('rewardDialog').addEventListener('close', updateHome);
function renderCollection() {
  put('collectionCount', profile.cards.length + ' of 300 cards');
  put('collectionGold', profile.gold + ' / 27 feathers');
  $('trails').replaceChildren();
  trails.forEach((item, i) => {
    const button = document.createElement('button');
    button.disabled = profile.gold < item.need;
    button.style.setProperty('--trail', item.color);
    button.setAttribute('aria-pressed', String(profile.trail === i));
    button.innerHTML =
      '<b>' +
      (button.disabled ? icon('lock') : i === profile.trail ? icon('check') : '') +
      '</b>' +
      (button.disabled ? item.need + ' feathers' : item.name);
    button.setAttribute('aria-label', item.name + ', ' + item.need + ' feathers');
    button.onclick = () => {
      profile.trail = i;
      profile.save();
      renderCollection();
      $('trails').children[i].focus({ preventScroll: true });
      sound.play('feather');
    };
    $('trails').append(button);
  });
  put(
    'cardText',
    'Finish all nine levels in order for a card. Each of the 300 designs is equally likely, so you may get a repeat.',
  );
  $('album').replaceChildren();
  for (const id of profile.cards) {
    const b = document.createElement('button');
    b.textContent = GIFT_BY_ID.get(id).title;
    b.onclick = () => rewardUI.open(id);
    $('album').append(b);
  }
  rewardUI.update();
}
for (const id of ['collection', 'total'])
  on(id, () => {
    renderCollection();
    show('collection');
  });
function ridePicker() {
  for (const b of $('rides').children) b.setAttribute('aria-pressed', String(b.dataset.vehicle === vehicle));
  const best = profile.best(dailyRace(vehicle)).best;
  put(
    'dailyBest',
    best
      ? 'Personal best · ' + formatTime(best)
      : depth
        ? 'Pass traffic and boost over orange roadworks.'
        : 'Hold gas to start. Save turbo for the mud.',
  );
}
for (const b of $('rides').children)
  b.addEventListener('click', () => {
    vehicle = b.dataset.vehicle;
    ridePicker();
  });
on('daily', () => {
  ridePicker();
  show('daily');
});
on('race', () => launch(dailyRace(vehicle), 'daily'));
function levelMap() {
  const list = $('levelList');
  list.replaceChildren();
  for (const [i, s] of (depth ? ISLANDS : STAGES).entries()) {
    const r = profile.records[i],
      b = document.createElement('button');
    const current = profile.run?.index === i || (!profile.run && i === 0);
    b.disabled = !(r.best || current);
    b.setAttribute('aria-current', current ? 'step' : 'false');
    const right = b.disabled ? icon('lock') : r.best ? formatTime(r.best) : 'Play';
    const art = depth && s.vehicle ? 'downtown-' + s.world : worlds[s.world].art;
    b.style.setProperty('--img', 'url(art/' + art + '.webp)');
    b.innerHTML =
      '<span>' +
      pad(i + 1) +
      '</span><div><strong>' +
      s.name +
      '</strong><small>' +
      (s.vehicle === 'bike'
        ? depth
          ? 'Street bike'
          : 'Dirt bike'
        : s.vehicle
          ? 'Rally car'
          : worlds[s.world].name) +
      (STORY_BOSSES[i] ? ' · ' + BOSSES[STORY_BOSSES[i]].name : '') +
      (r.best ? ' · ' + count(r.mask) + '/3 feathers' : '') +
      (r.cup ? ' · Cup' : '') +
      '</small></div><b>' +
      right +
      '</b>';
    b.onclick = () => (current ? adventure() : launch(s, 'practice'));
    list.append(b);
  }
  put('mapNote', 'Choose a cleared level to practice. Your adventure stays saved.');
  $('reset').hidden = !profile.run;
  $('confirm').hidden = true;
  show('map');
}
on('map', levelMap);
on('reset', () => {
  $('reset').hidden = true;
  $('confirm').hidden = false;
  $('cancel').focus();
});
on('cancel', () => {
  $('reset').hidden = false;
  $('confirm').hidden = true;
  $('reset').focus();
});
on('restart', () => {
  profile.run = null;
  adventure();
});
function adventure() {
  rewards.beginRun();
  const index = profile.run?.index ?? 0;
  rewards.nextLevel = index;
  launch(STAGES[index], 'adventure', profile.run);
}
on('play', adventure);
const fly = () => {
  if (depth) launch(spatial.flightStage, 'flight');
};
on('skyRush', fly);
function snapshot() {
  return {
    battle: !!game.battle,
    index: stage.index,
    checkpoint: game.checkpointIndex ?? -1,
    attempts: game.stageAttempts,
    feathers: game.feathers,
    seconds: stage.vehicle ? 0 : game.elapsed,
  };
}
function saveRun() {
  if (route !== 'adventure' || !game || game.mode !== 'playing') return;
  profile.run = snapshot();
  profile.save();
}
function home() {
  if (game?.flight && location.hash.startsWith('#flight'))
    history.replaceState(null, '', location.pathname + location.search);
  saveRun();
  release();
  mode = 'home';
  last = 0;
  game = stage = null;
  route = null;
  result = null;
  $('arcade').hidden = true;
  $('home').hidden = false;
  showOverlay(false);
  updateHome();
  (prefer3D ? $('cityStart') : $('play')).focus({ preventScroll: true });
}
function hint() {
  if (!game) return;
  const race = stage.vehicle,
    touch = settings.showTouch;
  put('tip', race ? (touch ? 'Hold Gas to race' : 'Hold → to race') : stage.tip);
  put(
    'hint',
    route === 'duel'
      ? 'Beat ' + formatTime(challenge.time) + ' on this track'
      : race
        ? depth
          ? 'Boost over roadworks. Blue arrows refill it.'
          : 'Turbo through mud. Blue arrows refill it.'
        : stage.index === 0
          ? touch
            ? 'Hold Jump for height. Tap again to flap.'
            : 'Hold Space to jump. Press again to flap.'
          : stage.requiredRetries
            ? 'Green lanterns save your progress.'
            : 'Collect three golden feathers along the way.',
  );
  if (game.battle) {
    put('tip', game.foe.tip);
    const start =
      game.id === 'byte' ? (touch ? 'Tap an arrow' : 'Press ← or →') : touch ? 'Tap Jump' : 'Press Space';
    put(
      'hint',
      depth
        ? (touch ? 'Use the stick. ' : 'Move with WASD. ') + game.foe.hint
        : game.foe.hint + ' ' + start + ' to start.',
    );
  }
  if (depth && !game.battle) {
    if (race) put('tip', touch ? 'Push the stick up to race' : 'Hold W or ↑ to race');
    if (stage.index === 4) put('tip', 'Dodge the saws or jump over them');
    if (stage.index === 6) put('hint', 'Cross on green. Amber means the lasers are about to fire.');
    else if (route !== 'duel')
      put(
        'hint',
        race
          ? touch
            ? 'Steer with the stick · Pull back and turn to drift'
            : 'A / D to steer · Space for turbo · S + turn to drift'
          : touch
            ? 'Drag to move · Tap Jump twice to flap · Dash to cross a gap'
            : 'WASD or arrows to move · Space to jump · Shift to dash',
      );
  }
  if (game.flight) {
    put(
      'tip',
      game.target ? 'Beat ' + game.target.toLocaleString('en-US') + ' points' : 'Fly through the gold rings',
    );
    put(
      'hint',
      touch ? 'Drag to steer · Hold Boost for extra points' : 'WASD or drag to steer · Hold Space to boost',
    );
  }
  const labels = game.flight
    ? ['Left', 'Right', 'Boost']
    : race
      ? ['Brake', 'Gas', 'Turbo']
      : ['Move left', 'Move right', 'Jump'];
  for (const [i, id] of ['left', 'right', 'jump'].entries()) {
    $(id).setAttribute('aria-label', labels[i]);
    $(id).innerHTML = race || i === 2 ? labels[i] : icon('arrow');
  }
  const shortcuts = game.flight
    ? [
        ['A D', 'Bank'],
        ['W S', 'Climb / dive'],
        ['Space', 'Boost'],
      ]
    : depth
      ? race
        ? [
            ['↑ ↓', 'Gas / brake'],
            ['← →', 'Steer'],
            ['Space', 'Turbo'],
          ]
        : [
            ['WASD', 'Move'],
            ['Space', 'Jump'],
            ['2×', 'Wingbeat'],
          ]
      : race
        ? [
            ['←', 'Brake'],
            ['→', 'Gas'],
            ['Space', 'Turbo'],
          ]
        : [
            ['← →', 'Move'],
            ['Space', 'Jump'],
            ['2×', 'Wingbeat'],
          ];
  $('keys').innerHTML = shortcuts.map(([key, t]) => '<span><kbd>' + key + '</kbd>' + t + '</span>').join('');
}
function launch(s, kind, saved) {
  if (depth && s.index >= 0) s = ISLANDS[s.index];
  else if (depth && s.vehicle) s = { ...s, depth: true };
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  release();
  stage = s;
  route = kind;
  const boss = s.boss || (kind === 'boss' ? s.id : saved?.battle === true && STORY_BOSSES[s.index]);
  if (s.flight) {
    game = new spatial.SkyRush();
    game.target = spatial.scoreTarget(location.hash);
    game.setAssist(settings.gentle);
  } else if (boss) {
    game = new BossBattle(boss, s.waves ?? (kind === 'boss' ? 5 : 3), saved, depth);
    game.setAssist(settings.gentle);
  } else if (stage.vehicle) {
    game = new Race(s, kind === 'duel' ? null : profile.best(s).log);
    if (saved) game.stageAttempts = saved.attempts;
  } else {
    game = new GameEngine(depth ? ISLANDS : STAGES);
    game.setAssist(settings.gentle);
    game.selectLevel(s.index);
    if (saved) game.resume(saved);
  }
  mask = -1;
  waiting = true;
  mode = 'playing';
  last = 0;
  accumulator = 0;
  noticeTime = 0;
  scene.reset();
  $('guide').hidden = false;
  $('notice').hidden = true;
  $('arcade').classList.toggle('racing', !!s.vehicle || !!s.flight);
  $('arcade').classList.toggle('flying', !!s.flight);
  $('pointer').hidden = true;
  $('home').hidden = true;
  $('arcade').hidden = false;
  showOverlay(false);
  $('arcade').classList.toggle('battle', !!boss);
  $('orbit').hidden = !depth;
  $('power').hidden = !!stage.vehicle || !!s.flight;
  $('dash').hidden = !depth || $('power').hidden;
  $('picks').hidden = s.index < 0 || !!boss;
  $('cue').hidden = true;
  put('bossSays', '');
  $('raceStatus').hidden = !s.vehicle && !s.flight;
  put('boostText', s.flight ? 'Boost' : 'Turbo');
  put(
    'world',
    (depth && s.vehicle ? spatial.sectors[s.world] : worlds[s.world].name) +
      '  ·  ' +
      (kind === 'duel'
        ? 'Challenge'
        : kind === 'daily'
          ? 'Time trial'
          : (kind === 'practice' ? 'Practice ' : 'Level ') + pad(s.index + 1)),
  );
  if (boss)
    put(
      'world',
      (s.index < 0 ? 'Bonus' : (kind === 'practice' ? 'Practice ' : 'Level ') + pad(s.index + 1)) +
        ' · Boss battle',
    );
  put('levelLabel', game.foe?.name ?? s.name);
  canvas.setAttribute(
    'aria-label',
    (game.battle ? game.foe.name + '. ' + game.foe.hint : s.name + '.') +
      ' ' +
      (s.flight
        ? $('skyHelp').textContent
        : s.vehicle
          ? depth
            ? $('rideHelp').textContent
            : 'Right arrow for gas, left to brake, Space for turbo.'
          : 'Use the arrows to move. Press Space to jump and again in the air to flap.') +
      ' R retries. P pauses.',
  );
  hint();
  hud();
  saveRun();
  sound.play('start');
  canvas.focus({ preventScroll: true });
}
function skyHud() {
  const p = game.player;
  put('world', 'Sky Rush · ' + spatial.sectors[game.zone]);
  put('levelLabel', game.score.toLocaleString('en-US') + ' pts');
  put('attemptCount', game.hits + ' / ' + spatial.hoops.length + ' rings');
  put(
    'time',
    game.target ? 'Goal ' + game.target : waiting && profile.skyBest ? 'Best ' + profile.skyBest : '',
  );
  put('place', game.chain >= 3 ? spatial.multiplier(game.chain) + '× streak' : '');
  $('route').firstElementChild.style.width = 100 * game.progress + '%';
  $('route').lastElementChild.hidden = true;
  put('speed', waiting ? 0 : Math.round(3.6 * p.vx));
  put('boostText', p.y < 2.1 && !p.turbo ? 'Charging' : 'Boost');
  $('boost').style.transform = 'scaleX(' + p.fuel + ')';
  $('raceStatus').classList.toggle('boosting', p.turbo);
  const a = game.targetX,
    b = game.targetY;
  const visible = game.next < spatial.hoops.length && (Math.abs(a) > 0.82 || Math.abs(b) > 0.76);
  $('pointer').hidden = !visible;
  if (visible) {
    const ratio = Math.max(Math.abs(a) / 0.78, Math.abs(b) / 0.64);
    $('pointer').style.left = 50 + (50 * a) / ratio + '%';
    $('pointer').style.top = 50 - (50 * b) / ratio + '%';
    $('pointer').style.transform =
      'translate(-50%,-50%) rotate(' + Math.atan2(-b * innerHeight, a * innerWidth) + 'rad)';
  }
}
function hud() {
  if (game.flight) return skyHud();
  const race = stage.vehicle,
    p = game.player;
  if (mask !== game.feathers) {
    mask = game.feathers;
    $('picks').innerHTML = [0, 1, 2]
      .map((i) => '<img src="art/feather.svg" alt="" class="' + (mask & (1 << i) ? 'lit' : '') + '">')
      .join('');
    $('picks').setAttribute('aria-label', count(mask) + ' of 3 feathers');
  }
  put('attemptCount', 'Try ' + pad(game.stageAttempts));
  put('time', race ? formatTime(game.elapsed) : '');
  if (!race && depth) {
    $('dash').disabled = game.dashWait > 0 || game.phase === 'caught';
    const fill = game.dashWait ? Math.floor(100 - (100 * game.dashWait) / 1.12) + '%' : '100%';
    if ($('dash').style.getPropertyValue('--dash') !== fill) $('dash').style.setProperty('--dash', fill);
  }
  if (!race) {
    const activeShield = game.shield > 0;
    $('power').classList.toggle('active', activeShield);
    const disabled = !!game.recharge || activeShield || ['caught', 'rest', 'reflect'].includes(game.phase);
    $('power').disabled = disabled;
    const status = activeShield
      ? game.shield.toFixed(1) + 's'
      : game.recharge
        ? game.battle
          ? 2 - game.recharge + '/2'
          : '0/1'
        : '';
    put('charge', status);
    const info = activeShield
      ? 'Moonshield active'
      : game.recharge
        ? game.battle
          ? 'Recharge by dodging two attacks'
          : 'Pick up a feather to recharge'
        : 'Use Moonshield (F)';
    if ($('power').title !== info) {
      $('power').title = info;
      $('power').setAttribute('aria-label', info);
    }
  }
  if (game.battle) {
    const cue = game.cueText;
    if (depth) $('bossSays').hidden = waiting;
    put('bossSays', depth ? '“' + game.line + '”' : game.foe.name + ' says “' + game.line + '”');
    put('place', game.done + ' / ' + game.waves + ' rounds');
    $('cue').hidden = waiting || !cue;
    put('cue', cue);
    $('cue').classList.toggle(
      'go',
      game.cue ||
        game.phase === 'rest' ||
        game.phase === 'won' ||
        cue.startsWith('Go ') ||
        (depth && ['Path clear', 'Hold here!', 'Stay low!', 'Reflected!'].includes(cue)),
    );
    $('route').firstElementChild.style.width = (100 * game.done) / game.waves + '%';
    $('route').lastElementChild.hidden = true;
    return;
  }
  put(
    'place',
    race
      ? waiting
        ? ''
        : game.ahead
          ? '1st'
          : '2nd'
      : stage.requiredRetries
        ? 'Seals ' + Math.min(game.stageRetries, 2) + '/2'
        : '',
  );
  $('route').firstElementChild.style.width =
    100 * (race ? game.progress : Math.min(1, (p.x + 22) / stage.goal.x)) + '%';
  $('route').lastElementChild.hidden = !race;
  if (race) {
    $('route').lastElementChild.style.left = (100 * game.rival.x) / stage.length + '%';
    if (depth) put('boostText', p.drifting ? 'Drift' : p.draft > 0.55 ? 'Draft' : 'Turbo');
    put('speed', Math.round(p.vx * 0.31));
    $('boost').style.transform = 'scaleX(' + p.fuel + ')';
    $('raceStatus').classList.toggle('boosting', p.turbo);
  }
}
function toast(text, duration = 1.25) {
  put('notice', text);
  noticeTime = duration;
  $('notice').hidden = false;
}
function showOverlay(visible) {
  $('overlay').hidden = !visible;
  for (const el of [canvas, $('touch'), $('power'), $('dash'), $('retry'), $('pause')]) el.inert = visible;
}
function overlay(kind, title, description, button, heading) {
  mode = kind;
  release();
  $('notice').hidden = true;
  put('eyebrow', heading);
  put('overlayTitle', title);
  put('summary', description);
  $('score').innerHTML = ['cleared', 'won'].includes(kind)
    ? (stage.index < 0 ? '' : $('picks').innerHTML) + '<span>' + formatTime(game.elapsed) + '</span>'
    : '';
  const line =
    kind === 'paused'
      ? 'Rest is not a failed attempt.'
      : kind === 'denied'
        ? notes[3]
        : (notes[stage.index + 1] ?? notes[8]);
  put('quote', '“' + line + '”');
  $('copyRace').hidden =
    kind !== 'cleared' ||
    (game.flight ? !game.score : route === 'boss' || stage.index >= 0 || game.elapsed > 3600);
  $('raceURL').hidden = true;
  put('copyRace', 'Copy challenge link');
  $('winReward').hidden = kind !== 'won' || !rewards.runAward || route !== 'adventure';
  $('winSocialLinks').hidden = kind !== 'won';
  $('moreBosses').hidden = route !== 'boss' || kind !== 'cleared';
  $('options').hidden = kind !== 'paused';
  $('again').hidden = kind !== 'paused';
  $('primaryAction').innerHTML = (kind === 'paused' ? icon('play') : '') + button;
  showOverlay(true);
  $('primaryAction').focus({ preventScroll: true });
}
function selectPose(clip) {
  scene.clip = clip;
  for (const item of $('poses').children)
    item.setAttribute('aria-pressed', String(item.dataset.pose === clip));
}
function viewModel(open, minor = false, owl = !game?.battle) {
  if (!depth || !(active() || mode === 'portrait' || mode === 'home')) return;
  if (open && mode === 'home') {
    mode = 'portrait';
    $('home').hidden = true;
    $('arcade').hidden = false;
    $('quip').hidden = true;
  }
  release();
  const gallery = mode === 'portrait',
    boss = !!game?.battle;
  scene.inspect(open, minor, owl, stage?.flight ? 'fly' : stage?.vehicle ? 'pilot' : 'idle');
  $('orbit').hidden = open;
  $('arcade').classList.toggle('inspecting', open);
  $('showcase').classList.toggle('owl-view', open && owl);
  $('showcase').hidden = !open;
  if (open) {
    const ally = game?.id === 'bramble' ? 'Biscuit' : 'Pip';
    put('modelName', owl ? 'Miwl' : minor ? ally : game.foe.name);
    put(
      'orbitHint',
      settings.showTouch ? 'Drag to rotate · Pinch to zoom' : 'Drag to rotate · Scroll or use + / − to zoom',
    );
    $('poses').hidden = !owl;
    if (owl) selectPose(scene.clip);
    $('otherModel').hidden = owl || game?.id === 'byte';
    if (!owl) put('otherModel', 'View ' + (minor ? game.foe.name : ally));
    $('switchModel').hidden = !boss && !gallery;
    put('switchModel', gallery ? 'Menu' : owl ? 'Rivals' : 'Miwl');
    put(
      'leaveView',
      gallery
        ? profile.run
          ? 'Continue'
          : 'Play 3D'
        : boss
          ? 'Back to fight'
          : stage.flight
            ? 'Back to flight'
            : stage.vehicle
              ? 'Back to race'
              : 'Back to game',
    );
  } else if (gallery) {
    if (location.hash === '#miwl') history.replaceState(null, '', location.pathname + location.search);
    home();
    return;
  }
  canvas.focus({ preventScroll: true });
  last = 0;
}
on('meet', () => viewModel(true));
on('orbit', () => viewModel(true));
on('otherModel', () => viewModel(true, !scene.minor, false));
on('switchModel', () => (mode === 'portrait' ? viewModel(false) : viewModel(true, false, !scene.showOwl)));
for (const option of $('poses').children) option.onclick = () => selectPose(option.dataset.pose);
on('leaveView', () => {
  const play = mode === 'portrait';
  viewModel(false);
  if (play) adventure();
});
function pause() {
  if (mode === 'portrait') return;
  if (scene.inspecting) viewModel(false);
  if (!active() || modal()) return;
  saveRun();
  overlay(
    'paused',
    'Paused',
    game.flight
      ? 'Fly between towers and chain center hits for up to 5× points. Dive toward the avenue to recharge.'
      : game.battle
        ? game.foe.hint
        : stage.vehicle
          ? depth
            ? 'Boost over the orange grates and hit the blue arrows to refuel.'
            : 'Use turbo on mud and hit the blue arrows to refuel.'
          : stage.index === 8
            ? stage.tip
            : depth
              ? 'Green lanterns save your spot. Use Dash to reach the next island.'
              : 'Green lanterns save your spot. You can try as often as you like.',
    'Resume',
    stage.heading ?? game.foe?.name ?? stage.name,
  );
}
function resume() {
  mode = 'playing';
  last = 0;
  release();
  showOverlay(false);
  canvas.focus({ preventScroll: true });
}
function retry() {
  if (!['playing', 'paused'].includes(mode)) return;
  game.retry();
  scene.reset();
  waiting = true;
  noticeTime = 0;
  $('notice').hidden = true;
  $('guide').hidden = true;
  if (game.flight) $('pointer').hidden = true;
  accumulator = 0;
  if (stage.vehicle || game.battle || game.flight) {
    $('guide').hidden = false;
    hint();
  }
  resume();
  hud();
  saveRun();
  if (!stage.vehicle && !game.battle && !game.flight)
    toast(game.checkpointIndex >= 0 ? 'Back at the lantern' : 'One more try', 0.9);
}
on('again', retry);
function goToMenu() {
  home();
}
on('back', goToMenu);
on('pause', pause);
on('retry', retry);
on('primaryAction', () => {
  if (mode === 'paused' || mode === 'denied') resume();
  else if (stage.index < 0 || route === 'practice') launch(stage, route);
  else if (mode === 'won') adventure();
  else if (mode === 'cleared') launch(STAGES[stage.index + 1], route);
});
function finish() {
  $('orbit').hidden = true;
  release();
  if (game.flight) {
    $('pointer').hidden = true;
    const best = game.score > profile.skyBest;
    if (best) {
      profile.skyBest = game.score;
      profile.save();
    }
    mode = 'finishing';
    transition = settings.reduced ? 0.01 : 0.47;
    sound.play('win');
    result = () => {
      const title = game.target
        ? game.score > game.target
          ? 'Challenge won!'
          : game.score === game.target
            ? 'Perfect tie!'
            : 'One more try?'
        : best
          ? 'New high score!'
          : 'Flight complete';
      overlay(
        'cleared',
        title,
        game.hits + ' rings · ' + game.perfect + ' perfect · ' + game.longest + ' in a row',
        'Fly again',
        game.target
          ? 'Target · ' + game.target.toLocaleString('en-US')
          : 'Sky Rush · Best ' + profile.skyBest.toLocaleString('en-US'),
      );
      $('score').textContent = game.score.toLocaleString('en-US') + ' points';
    };
    return;
  }
  if (route === 'boss') {
    mode = 'finishing';
    transition = settings.reduced ? 0.01 : 1.1;
    if (!profile.crowns.includes(game.id)) {
      profile.crowns.push(game.id);
      profile.save();
    }
    sound.play('win');
    result = () =>
      overlay(
        'cleared',
        'Boss beaten!',
        stage.victory,
        'Play again',
        stage.name + ' · ' + profile.crowns.length + '/3 crowns',
      );
    return;
  }
  const won = stage.index === 8 && route === 'adventure';
  const before = profile.gold,
    pb = route === 'duel' ? false : profile.finish(stage, game);
  if (route === 'adventure') {
    try {
      rewards.completeLevel(stage.index, won ? 'win' : 'clear');
    } catch {
      rewards.runAward = null;
    }
    profile.run = won
      ? null
      : { index: stage.index + 1, checkpoint: -1, attempts: 1, feathers: 0, seconds: 0 };
    rewardUI.update();
  }
  profile.save();
  const trail = trails.find((t) => t.need > before && t.need <= profile.gold);
  sound.play(won ? 'win' : 'clear');
  mode = 'finishing';
  transition = settings.reduced ? 0.01 : game.battle ? 1.1 : 0.44;
  const p = game.player;
  scene.fx(p.x, p.y - 20, '#ffcd44', 60);
  const race = stage.vehicle;
  const title = won
    ? 'You made it!'
    : race
      ? game.ahead
        ? 'First place!'
        : 'Finish line!'
      : count(game.feathers) === 3
        ? 'Perfect flight!'
        : 'Level clear!';
  const desc =
    route === 'daily'
      ? game.ahead
        ? 'You beat your rival.'
        : depth
          ? 'Save some turbo for the orange grates.'
          : 'Try saving turbo for the mud.'
      : won
        ? 'Nine levels, three bosses and one very stubborn flag.'
        : race
          ? game.ahead
            ? 'Gold cup earned.'
            : 'Race again to beat your rival.'
          : route === 'practice'
            ? 'Practice complete. Your adventure is saved.'
            : 'Up next · ' + (depth ? ISLANDS : STAGES)[stage.index + 1]?.name + '.';
  const extra = trail ? ' ' + trail.name + ' trail unlocked.' : pb ? ' New personal best!' : '';
  const action =
    stage.index < 0
      ? 'Race again'
      : route === 'practice'
        ? 'Replay level'
        : won
          ? 'Play again'
          : 'Next level';
  if (route === 'duel') {
    const better = Math.round(game.elapsed * 100) < Math.round(challenge.time * 100);
    result = () =>
      overlay(
        'cleared',
        better ? 'You beat it!' : 'So close!',
        'Time to beat · ' + formatTime(challenge.time),
        action,
        'Race challenge',
      );
    return;
  }
  result = () => overlay(won ? 'won' : 'cleared', title, desc + extra, action, stage.name);
}
let result;
function handle(event) {
  if (!event) return;
  const { type, x, y } = event;
  if (type === 'scan' || type === 'bypass') {
    sound.play(type === 'scan' ? 'checkpoint' : 'bump');
    toast(event.name + (type === 'scan' ? ' · Riders found' : ' · Missed'), 0.98);
    return;
  }
  if (type !== 'clear' && type !== 'win') sound.play(type, game.chain);
  if (game.flight) {
    if (type === 'miss') toast('Ring missed', 0.57);
    if (event.points)
      toast((type === 'bullseye' ? 'Perfect' : event.boost ? 'Boost' : 'Ring') + '  +' + event.points, 0.69);
    return;
  }
  if (depth) scene.effect(type);
  if (type === 'dash') scene.fx(x, y, '#ffc54b', 16);
  if (type === 'pass') toast(stage.rival ? 'You passed ' + stage.rival + '!' : 'Clean pass!', 0.73);
  if (type === 'slide') toast('Drift · Turbo gained', 0.78);
  if (type === 'draft') toast('Slipstream · Charging turbo', 0.75);
  if (type === 'jump' || type === 'flap')
    scene.fx(x + 13, y + 28, type === 'flap' ? '#fffacc' : '#8fdabe', 8);
  if (type === 'checkpoint') {
    toast('Checkpoint saved');
    scene.fx(x, y, '#53ffbe');
    saveRun();
  }
  if (type === 'feather') {
    scene.fx(x, y, '#ffd042', 22);
    saveRun();
    if (count(game.feathers) === 3) toast('All three feathers!', 1);
  }
  if (type === 'death') {
    accumulator = 0;
    scene.fx(x, y, '#ff9562');
    saveRun();
    scene.camera = null;
    waiting = true;
    release();
    if (game.battle) {
      $('guide').hidden = false;
      hint();
      return;
    }
    toast(
      event.cause === 'laser'
        ? 'Cross on green before the lights run out'
        : event.cause === 'saw'
          ? 'Jump the saw or slip behind it'
          : event.cause === 'spike'
            ? 'Watch the red crystals'
            : game.checkpointIndex >= 0
              ? 'Lantern saved you'
              : 'Try a second jump in midair',
    );
  }
  if (type === 'deniedgoal') {
    saveRun();
    waiting = true;
    scene.camera = null;
    overlay(
      'denied',
      'The flag says no.',
      game.retriesRemaining
        ? 'One seal left. Your checkpoint is safe.'
        : 'Both seals are gone. Reach the flag once more to win.',
      'Try again',
      'The stubborn flag',
    );
  }
  if (type === 'brake') toast('Traffic! Change lanes', 0.91);
  if (type === 'mud') toast(depth ? 'Roadworks · Use turbo' : 'Mud! Use turbo here', 0.85);
  if (type === 'pad') {
    toast('Turbo refilled', 0.72);
    scene.fx(x, y, '#49fff1');
  }
  if (type === 'bump') scene.fx(x, y, '#ffc84f', 12);
  if (type === 'slam') scene.impact?.(game);
  if (depth && type === 'reflect') scene.fx(game.player.x + 13, game.player.y + 19, '#65fff8', 48);
  if (type === 'land') scene.fx(x, y, '#ffc675', 9);
}

function shield() {
  if (!active() || modal() || stage.vehicle || game.flight || !game.raiseShield()) return;
  sound.unlock();
  sound.play('shield');
  if (depth) scene.effect('shield');
  waiting = false;
  $('guide').hidden = true;
  canvas.focus({ preventScroll: true });
  hud();
}
$('power').addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  e.preventDefault();
  shield();
});
on('power', (e) => {
  if (e.detail === 0) shield();
});
function dash() {
  if (!active() || modal() || !depth || scene.inspecting || stage.vehicle || game.flight || game.dashWait)
    return;
  sound.unlock();
  dashPressed = true;
  canvas.focus({ preventScroll: true });
}
$('dash').addEventListener('pointerdown', (e) => {
  if (e.button === 0) {
    e.preventDefault();
    dash();
  }
});
on('dash', (e) => {
  if (e.detail === 0) dash();
});
const binds = {
  a: 'left',
  arrowleft: 'left',
  d: 'right',
  arrowright: 'right',
  ' ': 'jump',
  w: 'jump',
  arrowup: 'jump',
};
const directions = { ...binds, w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down' };
const binding = (k) => (depth && game ? directions[k] : binds[k]);
const stick = $('stick');
let thumb = null;
function dropStick() {
  thumb = null;
  stick.firstElementChild.style.transform = '';
}
function steer(e) {
  if (thumb?.id !== e.pointerId) return;
  const x = e.clientX - thumb.x,
    y = e.clientY - thumb.y;
  const radius = Math.max(thumb.r, Math.hypot(x, y));
  const read = (n) => (Math.abs(n) < 0.13 ? 0 : Math.max(-1, Math.min(1, n * 1.38)));
  thumb.side = read(x / radius);
  thumb.forward = read(-y / radius);
  stick.firstElementChild.style.transform =
    'translate(' + (x / radius) * thumb.r + 'px,' + (y / radius) * thumb.r + 'px)';
}
stick.addEventListener('pointerdown', (e) => {
  if (!active() || modal() || thumb) return;
  e.preventDefault();
  sound.unlock();
  stick.setPointerCapture(e.pointerId);
  const box = stick.getBoundingClientRect();
  thumb = {
    id: e.pointerId,
    x: box.left + box.width / 2,
    y: box.top + box.height / 2,
    r: box.width * 0.34,
  };
  steer(e);
  canvas.focus({ preventScroll: true });
});
stick.addEventListener('pointermove', steer);
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
  stick.addEventListener(event, (e) => {
    if (thumb?.id === e.pointerId) dropStick();
  });
function pressed(name) {
  return [...keys].some((k) => binding(k) === name) || [...touch.values()].includes(name);
}
let flightDrag;
canvas.addEventListener('pointerdown', (e) => {
  if (!game?.flight || !active() || scene.inspecting || flightDrag || e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  flightDrag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    side: game.player.side,
    height: game.player.y,
  };
  sound.unlock();
});
canvas.addEventListener('pointermove', (e) => {
  const d = flightDrag;
  if (!d || d.id !== e.pointerId) return;
  const scale = 17 / Math.min(720, canvas.clientWidth, canvas.clientHeight);
  d.targetX = d.side + (e.clientX - d.x) * scale;
  d.targetY = d.height - (e.clientY - d.y) * scale;
});
canvas.addEventListener('lostpointercapture', (e) => {
  if (flightDrag?.id === e.pointerId) flightDrag = null;
});
function release() {
  flightDrag = null;
  dashPressed = false;
  dropStick();
  touch.clear();
  keys.clear();
  pending = false;
  for (const b of document.querySelectorAll('.pressed')) b.classList.remove('pressed');
}
window.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || modal() || rewardUI.isOpen()) return;
  const k = e.key.toLowerCase();
  if (mode === 'city') return city.key(e);
  if (mode === 'home') {
    if (depth && k === 'c' && !e.repeat) {
      e.preventDefault();
      viewModel(true);
      return;
    }
    if ((k === ' ' || k === 'enter') && document.activeElement === document.body && !e.repeat) {
      e.preventDefault();
      sound.unlock();
      if (city) city.start();
      else if (illustrated) survival.standalone();
      else adventure();
    }
    return;
  }
  if (k === 'c' && depth && (active() || mode === 'portrait')) {
    e.preventDefault();
    if (!e.repeat) viewModel(!scene.inspecting);
    return;
  }
  if (scene.inspecting) {
    if (k === 'escape') viewModel(false);
    else if (['a', 'arrowleft', 'd', 'arrowright'].includes(k))
      scene.orbit += k === 'a' || k === 'arrowleft' ? -0.141 : 0.141;
    else if (['w', 'arrowup', 's', 'arrowdown'].includes(k))
      scene.pitch = Math.max(
        -0.26,
        Math.min(1.02, scene.pitch + (k === 'w' || k === 'arrowup' ? 0.077 : -0.077)),
      );
    else if (k === '+' || k === '=' || k === '-')
      scene.zoom = Math.min(1.66, Math.max(0.58, scene.zoom * (k === '-' ? 1.11 : 0.9)));
    else return;
    e.preventDefault();
    return;
  }
  if (k === 'p' || k === 'escape') {
    e.preventDefault();
    if (e.repeat) return;
    if (active()) pause();
    else if (mode === 'paused') resume();
    else if (mode === 'denied') resume();
    else if (['cleared', 'won'].includes(mode)) goToMenu();
    return;
  }
  if (k === 'r') {
    e.preventDefault();
    if (!e.repeat) retry();
    return;
  }
  if (k === 'shift' && !e.repeat && depth && active() && !stage.vehicle && !game.flight) {
    e.preventDefault();
    dash();
    return;
  }
  if (k === 'f' && !e.repeat && active()) {
    e.preventDefault();
    shield();
    return;
  }
  if (!active() || !binding(k)) return;
  if (e.target.matches('button') && k === ' ') return;
  e.preventDefault();
  if (e.repeat) return;
  if (binding(k) === 'jump' && !pressed('jump')) pending = true;
  keys.add(k);
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
for (const name of ['left', 'right', 'jump']) {
  const b = $(name);
  b.addEventListener('pointerdown', (e) => {
    if (!active() || modal()) return;
    e.preventDefault();
    sound.unlock();
    b.setPointerCapture(e.pointerId);
    if (name === 'jump' && !pressed(name)) pending = true;
    touch.set(e.pointerId, name);
    b.classList.add('pressed');
    canvas.focus({ preventScroll: true });
  });
  const clear = (e) => {
    touch.delete(e.pointerId);
    if (!pressed(name)) b.classList.remove('pressed');
  };
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(event, clear);
  b.addEventListener('click', (e) => {
    if (e.detail !== 0 || !active()) return;
    if (name === 'jump') pending = true;
    touch.set(name, name);
    setTimeout(() => touch.delete(name), 200);
    canvas.focus({ preventScroll: true });
  });
}
window.addEventListener('blur', () => {
  if (mode === 'city') city.blur();
  release();
  pause();
});
window.addEventListener('pagehide', saveRun);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (mode === 'city') city.blur();
    release();
    pause();
  }
  sound.sync();
  last = 0;
});
canvas.addEventListener('pointerdown', () => canvas.focus({ preventScroll: true }));
function advance(dt) {
  const input = {
    left: pressed('left'),
    right: pressed('right'),
    jump: pressed('jump'),
    jumpPressed: pending,
    dashPressed,
  };
  if (depth) {
    input.steer = thumb?.side ?? Number(input.right) - Number(input.left);
    input.forward = thumb?.forward ?? Number(pressed('up')) - Number(pressed('down'));
    if (game.flight && flightDrag?.targetX != null) {
      input.steer = (flightDrag.targetX - game.player.side) * 0.61;
      input.forward = (flightDrag.targetY - game.player.y) * 0.75;
    }
    if (game.battle) scene.courtInput(input);
    input.right = input.forward > 0;
    input.left = input.forward < 0;
  }
  if (waiting) {
    if (
      !input.right &&
      !flightDrag &&
      !dashPressed &&
      (stage.vehicle || (!input.left && !input.steer && !input.jump && !input.jumpPressed))
    )
      return;
    waiting = false;
    $('guide').hidden = true;
  }
  accumulator += dt;
  const step = 1 / 120;
  while (accumulator >= step && active() && !waiting) {
    accumulator -= step;
    game.step(step, input);
    input.jumpPressed = false;
    input.dashPressed = dashPressed = false;
    pending = false;
    if (stage.vehicle || game.flight) {
      for (const e of game.events) handle(e);
      game.events.length = 0;
    } else {
      handle(game.event);
      game.event = null;
    }
    if (['won', 'cleared'].includes(game.mode)) {
      if (!game.battle && STORY_BOSSES[stage.index]) {
        launch(stage, route, { ...snapshot(), battle: true });
        return;
      }
      finish();
      break;
    }
  }
}
let ready = depth,
  dirty = true,
  lost = false;
// A GPU reset can otherwise leave the simulation advancing behind a frozen
// frame. Use the same save and pause path as switching tabs.
canvas.addEventListener('webglcontextlost', () => {
  lost = true;
  if (mode === 'city') city.blur();
  else pause();
  release();
});
canvas.addEventListener('webglcontextrestored', () => {
  lost = false;
  dirty = true;
  last = 0;
});
function frame(now) {
  if (lost) {
    requestAnimationFrame(frame);
    return;
  }
  const frameSeconds = last ? (now - last) / 1000 : 0;
  const dt = Math.min(0.06, frameSeconds);
  last = now;
  if (survival.paint(dt)) {
    sound.tick(null, null, false);
    dirty = true;
    requestAnimationFrame(frame);
    return;
  }
  if (mode === 'city') {
    city.tick(dt, dirty, frameSeconds);
    dirty = false;
    requestAnimationFrame(frame);
    return;
  }
  if (mode === 'home') {
    if (!prefer3D) menu.draw(now);
  } else if (ready) {
    const playing = active(),
      finishing = mode === 'finishing';
    if (playing && !scene.inspecting) {
      if (noticeTime > 0 && (noticeTime -= dt) <= 0) $('notice').hidden = true;
      advance(dt);
      hud();
    }
    if (finishing && (transition -= dt) <= 0) result();
    if (playing || finishing || dirty || mode === 'portrait') {
      scene.draw(game, stage, playing || finishing || mode === 'portrait' ? dt : 0, waiting);
      dirty = false;
    }
  }
  sound.tick(game, stage, active() && !waiting && !scene.inspecting);
  requestAnimationFrame(frame);
}
new ResizeObserver(() => (dirty = true)).observe(canvas);
if (!depth)
  loadArt().then(() => {
    ready = true;
    dirty = true;
  });
on('copyRace', async () => {
  const link =
    location.origin +
    location.pathname +
    (game.flight ? '#flight/' + game.score : (depth ? '?view=3d' : '') + challengeCode(stage, game.elapsed));
  try {
    await navigator.clipboard.writeText(link);
    put('copyRace', 'Link copied!');
  } catch {
    $('raceURL').value = link;
    $('raceURL').hidden = false;
    $('raceURL').select();
    put('copyRace', 'Select link to copy');
  }
});
updateHome();
updateSettings();
requestAnimationFrame(frame);
if (location.hash.startsWith('#survival')) survival.standalone(location.hash);
else if (!city && ['#city', '#firstjob'].includes(location.hash)) survival.standalone();
else if (challenge) {
  const s = dailyRace(challenge.vehicle, challenge.day);
  put('targetTime', 'Beat ' + formatTime(challenge.time));
  $('challengeRide').src = 'art/' + s.vehicle + '.webp';
  put(
    'challengeInfo',
    (depth && s.vehicle ? spatial.sectors[s.world] : worlds[s.world].name) +
      ' · ' +
      (s.vehicle === 'rally' ? 'Rally car' : depth ? 'Street bike' : 'Dirt bike') +
      '. Same track, same ride. Can you set a faster time?',
  );
  on('accept', () => launch(s, 'duel'));
  show('challenge');
} else if (city && ['#city', '#city/invite', '#office', '#offers', '#wallet', '#bills', '#party', '#eastbank', '#firstjob', '#dinner', '#home', '#carpool', '#alliances', '#today', '#inbox', '#deploy', '#demo', '#shuttle', '#appraisal', '#career'].includes(location.hash)) city.start(location.hash);
else if (depth && (location.hash === '#flight' || spatial.scoreTarget(location.hash))) fly();
else if (location.hash === '#miwl' && depth) viewModel(true);
else if (location.hash === '#boss') bossPicker();
else if (location.hash.startsWith('#boss/')) {
  const id = location.hash.slice(6);
  if (Object.hasOwn(BOSSES, id)) launch(BOSSES[id], 'boss');
}
