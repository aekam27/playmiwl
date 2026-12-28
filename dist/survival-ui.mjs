import { deskPlay, padsFor, stageCue } from './desk-play.mjs';
import { node } from './office-elements.mjs';
import { careerFacts } from './first-shift.mjs';
import {
  answer,
  originalTime,
  headsUp,
  trustNeeded,
  CURRENT,
  begin,
  CASES,
  challenger,
  FINISH,
  grade,
  MORNING,
  dailyCase,
  timeSpent,
  firstDifference,
  replay,
  scenario,
  scene,
} from './survival.mjs';
import { makeReport, printReport } from './survival-card.mjs';

const $ = (id) => document.getElementById(id);
const page = () => location.pathname + location.search;
const scratch = 'one-more-try.survival.tab.v1';
const actorNames = {
  HR: 'People team',
  Vesper: 'Vesper · Management',
  Miwl: 'Miwl · New hire',
  Byte: 'Byte · Engineering',
  Mum: 'Mum',
  Ren: 'Ren · Operations',
  Rue: 'Rue · Night shift',
  Pip: 'Pip · New hire',
};
const icons = { HR: 'HR', Mum: '♥' };
const pad = (x) => String(x).padStart(2, '0');
function button(text, fn, cls = '') {
  const b = node('button', text, cls);
  b.type = 'button';
  b.addEventListener('click', fn);
  return b;
}
function avatar(who) {
  const wrap = node('div', '', 'shiftActor');
  wrap.dataset.actor = who;
  wrap.setAttribute('aria-hidden', 'true');
  wrap.append(node('i', icons[who] || ''));
  return wrap;
}
function response(s) {
  if (!s.code) return null;
  const before = replay(s.seed, s.code.slice(0, -1), s.v);
  const picked = scene(before).options[Number(s.code.at(-1))];
  const stats = [];
  const contact = (id) => (id === 11 ? 'Ren' : 'Rue');
  if (picked.trust) stats.push(contact(s.ally) + (picked.trust > 0 ? ' +' : ' ') + picked.trust);
  if (picked.peer) stats.push(contact(s.ally === 11 ? 0 : 11) + ' +' + picked.peer);
  if (picked.receipt) stats.push('Screenshot saved');
  if (picked.proof) stats.push('Proof pinned');
  if (s.code.length === 3 && !picked.proof) stats.push('No author ID');
  if (picked.demo) stats.push('Demo ready');
  if (picked.context && s.receipt && !s.proof) stats.push('Proof verified');
  if (picked.minutes) stats.push('+' + timeSpent(picked.minutes) + ' overtime');
  if (picked.credit) stats.push('Credit restored');
  if (s.code.length === 8 && !picked.credit) stats.push('Vesper wins');
  if (!stats.length && picked.visibility) stats.push('Visibility +' + picked.visibility);
  if (!stats.length && picked.rest) stats.push('Wellbeing ' + (picked.rest > 0 ? '+' : '') + picked.rest);
  const box = node('div', '', 'shiftReply');
  box.append(node('span', picked.reply));
  if (stats.length) box.append(node('b', stats.join(' · ')));
  return box;
}
function compare(report, rival) {
  const tie = report.score === rival.score,
    win = report.score > rival.score;
  const box = node('div', '', 'shiftVersus');
  const short = tie ? 'It’s a tie!' : win ? 'You win!' : 'Friend wins!';
  const full = tie
    ? 'A tie. HR wants a tie-break.'
    : win
      ? 'You beat your friend!'
      : 'Your friend wins this round.';
  box.append(
    node('b', report.today ? short : full),
    node('span', 'You ' + report.score + ' · ' + rival.title + ' ' + rival.score),
  );
  return box;
}
function sharing(report) {
  const section = node('div', '', 'shiftSharing');
  const status = node('p', '', 'shiftStatus');
  status.setAttribute('role', 'status');
  const manual = node('input');
  manual.hidden = true;
  manual.type = 'text';
  manual.readOnly = true;
  manual.setAttribute('aria-label', 'Challenge link');
  manual.value = report.url;
  manual.addEventListener('focus', () => manual.select());
  async function copy(withCaption = false) {
    const challenge = withCaption === true;
    const message = challenge ? report.text + '\n' + report.url : report.url;
    try {
      await navigator.clipboard.writeText(message);
      status.textContent = challenge
        ? 'Your result and challenge link are ready to paste.'
        : 'Challenge link copied.';
    } catch {
      manual.value = message.replace(/\n+/g, ' ');
      manual.hidden = false;
      manual.focus();
      manual.select();
      status.textContent = challenge ? 'Select and copy your result and link.' : 'Select and copy this link.';
    }
  }
  const fileName = 'Miwl-Corporate-Survival-Report.png';
  let cached;
  const png = () =>
    (cached ??= printReport(report).catch(() => {
      cached = null;
      return null;
    }));
  // Prepare the image before the click. The share sheet must open while the
  // browser still considers the gesture active, especially on mobile Safari.
  const payload = { title: report.heading, text: report.text, url: report.url };
  if (navigator.share && navigator.canShare && window.File) {
    png().then((image) => {
      if (!image || !section.isConnected) return;
      try {
        const files = [new File([image], fileName, { type: 'image/png' })];
        if (navigator.canShare({ ...payload, files })) payload.files = files;
      } catch {}
    });
  }
  const share = button(
    'Challenge a friend ↗',
    async () => {
      if (!navigator.share) return copy(!!report.stamp || !!report.cityRun);
      try {
        await navigator.share(payload);
        status.textContent = 'Share sheet closed.';
      } catch (e) {
        if (e.name !== 'AbortError') await copy(!!report.stamp || !!report.cityRun);
      }
    },
    'shiftGold',
  );
  const download = button(
    'Save PNG',
    async () => {
      download.disabled = true;
      status.textContent = 'Preparing your report…';
      try {
        const image = await png();
        if (!image) throw new Error('No report');
        const href = URL.createObjectURL(image),
          anchor = node('a');
        anchor.href = href;
        anchor.download = fileName;
        document.body.append(anchor);
        anchor.click();
        anchor.remove();
        setTimeout(() => URL.revokeObjectURL(href), 60000);
        status.textContent = 'Your image includes a scannable challenge.';
      } catch {
        status.textContent = 'Couldn’t make the image. You can still copy the link.';
      } finally {
        download.disabled = false;
      }
    },
    'shiftGhost',
  );
  const actions = node('div', '', 'shiftBtns');
  const copier = button('Copy link', copy, 'shiftGhost');
  if (!navigator.share)
    share.textContent = report.cityRun
      ? 'Copy my report ↗'
      : report.stamp
        ? 'Copy challenge ↗'
        : 'Copy challenge link ↗';
  actions.append(share);
  if (navigator.share || report.stamp || report.cityRun) actions.append(copier);
  actions.append(download);
  status.textContent = report.cityRun
    ? 'The link opens the 3D city. Your save stays private.'
    : report.url.endsWith('#survival')
      ? 'Your link starts a fresh case.'
      : report.stamp
        ? 'Shares your case and moves. Your career stays private.'
        : 'Link includes case and decisions. Your city save stays private.';
  section.append(actions, manual, status);
  return section;
}

export function survivalUI({ sound, enterCity, canPlayCity, hasCareer, openJobs, stage }) {
  const dialog = $('survivalDialog'),
    body = $('survivalContent'),
    voice = $('shiftVoice'),
    close = $('shiftClose');
  // Only one canvas is active at a time. Putting it inside the native dialog
  // keeps sizing and focus correct across rotations and browser zoom.
  const studio = $('shiftStudio');
  let play,
    settling,
    shot,
    film,
    FirstDay,
    loading,
    unavailable = false;
  function endShot() {
    play?.dispose();
    play = shot = settling = null;
    body.inert = false;
    studio.classList.remove('filmReady');
    dialog.classList.remove('onAir');
    if (stage && studio.contains(stage.canvas)) $('arcade').prepend(stage.canvas);
    film?.dispose();
    film = null;
  }
  function fallback(error) {
    unavailable = true;
    studio.classList.remove('filmReady');
    dialog.classList.remove('onAir');
    if (stage && studio.contains(stage.canvas)) $('arcade').prepend(stage.canvas);
    film?.dispose();
    film = null;
    console.warn('Using the illustrated dialogue.', error);
  }
  function frameShot(count) {
    if (!stage || unavailable) return;
    if (!loading) sound.prepare();
    if (!loading)
      loading = import('./three/first-day.mjs')
        .then((lib) => {
          FirstDay = lib.FirstDay;
        })
        .catch(fallback);
    const speaker = voiceLine.who;
    const who = speaker === 'Mum' ? 'Miwl' : speaker;
    Object.assign(shot, {
      who,
      shy:
        speaker === 'Mum' ||
        (!gate && count === 6) ||
        (count === 7 && state.betrayed) ||
        (gate && count === MORNING && !state.credit),
    });
    $('shotLabel').textContent = gate
      ? 'Miwl · Day one'
      : shot.kind === 'pressure'
        ? 'Swipe right to protect ' + who + ' →'
        : shot.kind === 'lunch'
          ? 'Ren or Rue?'
          : shot.kind === 'post'
            ? 'Miwl · 23 · First job'
            : speaker === 'Mum'
              ? 'Mum · Voice note'
              : actorNames[who];
    const cue = stageCue(shot);
    if (cue) $('shotLabel').textContent = cue;
    const witness = $('shiftTrust');
    witness.hidden = count < 2 || count > MORNING || (count === MORNING && !gate);
    if (!witness.hidden) {
      const name = state.ally === 11 ? 'Ren' : 'Rue';
      const amount = state.bond[state.ally];
      const needed = trustNeeded(state);
      const backed = count < 7 ? amount >= needed : !state.betrayed;
      witness.classList.toggle('firm', backed);
      witness.textContent =
        name +
        (count >= 7
          ? backed
            ? ' stood up for you'
            : ' switched sides'
          : backed
            ? ' · Loyal +' + amount
            : ' · Trust ' + amount + '/' + needed);
      witness.title = 'At +' + needed + ' trust a friend will speak up for Miwl.';
    }
    dialog.classList.add('onAir');
    if (!studio.contains(stage.canvas)) studio.append(stage.canvas);
  }
  function paint(dt) {
    if (!shot || !dialog.open) return false;
    const reduced = shot.reduced;
    // Let the first shot start on the first displayed frame, including on
    // slower networks. The HTML controls remain usable while meshes load.
    const ready = !stage || unavailable || FirstDay;
    const age = shot.age;
    if (ready) shot.age = reduced ? 3 : age + dt;
    // Fire once when the visible action crosses its sound cue. Closing a
    // scene cancels later cues without timers following the player around.
    if (!reduced && !speaking && FirstDay && !unavailable) {
      if (shot.kind === 'post' && !shot.pull && age < 0.438 && shot.age >= 0.438) sound.play('splutter');
      if (shot.kind === 'verdict' && shot.credit && age < 0.78 && shot.age >= 0.78) sound.play('wifi');
      const cross = (at) => age < at && shot.age >= at;
      if (shot.peeledAt !== undefined && cross(shot.peeledAt + 0.34)) sound.play('slap');
      if (shot.kind === 'verdict' && cross(1.67)) sound.play('reviewStamp');
      if (
        shot.kind === 'phone' &&
        shot.action === 0 &&
        settling &&
        shot.progress < 0.43 &&
        shot.progress + dt / settling >= 0.43
      )
        sound.play('folder');
      if (shot.kind === 'lunch' && settling && shot.progress < 0.54 && shot.progress + dt / settling >= 0.54)
        sound.play('flip');
    }
    if (settling) shot.progress = Math.min(1, shot.progress + dt / settling);
    play?.tick(dt);
    if (settling && shot.progress >= 1) {
      render();
      if (!shot) return false;
    }
    if (!stage || unavailable) return false;
    const cue = stageCue(shot);
    if (shot.kind === 'post' && shot.resolved && shot.action === 0 && cue !== shot.cue) {
      const likes = body.querySelector('.feedReacts');
      if (likes)
        likes.textContent =
          (shot.progress > 0.36 && shot.progress < 0.68 ? '♡ 47' : '♥ 48') + '   ·   ' + cue;
    }
    if (cue && cue !== shot.cue) {
      $('shotLabel').textContent = shot.cue = cue;
    }
    studio.classList.toggle('snapping', shot.kind === 'post' && shot.action === 1 && shot.progress < 0.35);
    if (FirstDay)
      try {
        film ??= new FirstDay();
        film.draw(stage.renderer, shot, dt, stage.profile.settings.reduced);
        if (!studio.classList.contains('filmReady')) studio.classList.add('filmReady');
      } catch (error) {
        fallback(error);
        return false;
      }
    return true;
  }
  const supportsVoice = !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
  let state,
    opponent,
    live,
    host,
    afterClose,
    gate,
    showCareer,
    warning,
    sessionKey,
    mask = 0,
    speaking = false,
    voiceLine,
    shortcuts = [],
    playingVoice;
  const stop = () => {
    if (playingVoice) {
      playingVoice = null;
      window.speechSynthesis.cancel();
    }
  };
  function read() {
    stop();
    if (!speaking || !voiceLine) return;
    const { who, line } = voiceLine;
    const msg = new SpeechSynthesisUtterance(line);
    msg.lang = 'en-IN';
    msg.pitch = { Vesper: 0.73, Byte: 1.27, Miwl: 1.09, Mum: 1.16 }[who] || 1;
    msg.rate = who === 'Vesper' ? 0.91 : 1;
    playingVoice = msg;
    msg.onend = () => {
      if (playingVoice === msg) playingVoice = null;
    };
    msg.onerror = () => {
      if (playingVoice === msg) {
        playingVoice = null;
        speaking = false;
        voice.textContent = 'Voice unavailable';
        voice.setAttribute('aria-pressed', 'false');
      }
    };
    window.speechSynthesis.speak(msg);
  }
  voice.addEventListener('click', () => {
    speaking = !speaking;
    voice.textContent = speaking ? 'Voice on' : 'Voice off';
    voice.setAttribute('aria-pressed', String(speaking));
    read();
  });
  function saveTab() {
    if (!sessionKey) return;
    try {
      sessionStorage.setItem(
        scratch,
        JSON.stringify({ key: sessionKey, seed: state.seed, code: state.code, v: state.v, gate }),
      );
    } catch {}
  }
  function exit() {
    dialog.close();
  }
  close.addEventListener('click', exit);
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    endShot();
    stop();
    if (location.hash.startsWith('#survival')) history.replaceState(null, '', page());
    const done = afterClose;
    live = host = afterClose = voiceLine = sessionKey = opponent = null;
    body.replaceChildren();
    done?.();
  });
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.target === voice || e.target.tagName === 'INPUT')
      return;
    if (settling) return;
    if ((e.target.tagName !== 'BUTTON' || e.key.startsWith('Arrow')) && play?.key(e)) {
      e.preventDefault();
      return;
    }
    const key = Number(e.key) - 1;
    if (shortcuts[key]) {
      e.preventDefault();
      shortcuts[key].click();
    }
  });
  function next(index) {
    if (settling) return;
    const n = live ? live.firstShift.choose(index) : answer(state, index);
    if (!n) return;
    state = n;
    mask = 0;
    warning = '';
    const count = state.code.length;
    gate = count === MORNING || (!!live && [3, 6].includes(count));
    saveTab();
    sound.unlock();
    sound.play(
      count === FINISH || (count === MORNING && state.credit)
        ? 'win'
        : count === MORNING || (count === 7 && state.betrayed)
          ? 'setback'
          : count === 3
            ? 'pin'
            : count === 2 || count === 6
              ? 'hello'
              : 'message',
    );
    if (play && !shot.reduced && FirstDay && stage && !unavailable) {
      const duration = {
        post: index === 0 ? 1.05 : 0.71,
        lunch: 0.78,
        files: 0.56,
        gossip: 0.45,
        phone: 0.53,
        pressure: 0.52,
        vote: 0.66,
        mirror: 0.81,
      }[shot.kind];
      if (shot.kind === 'post') sound.play(['like', 'shutter', 'fanfare'][index]);
      if (duration) {
        Object.assign(shot, {
          action: index,
          won: state.credit,
          caught: state.proof,
          targetMood: index - 1,
          from: shot.slide || 0,
          resolved: true,
          progress: 0,
        });
        settling = duration;
        body.inert = true;
        return;
      }
    }
    render();
  }
  function option(container, control) {
    const key = node('kbd', String(shortcuts.length + 1));
    control.prepend(key);
    shortcuts.push(control);
    container.append(control);
  }
  function calendar(container, beat) {
    const duration = node('strong'),
      confirm = button('', () => next(mask), 'shiftGold');
    const tasks = node('div', '', 'shiftTasks');
    const slots = node('div', '', 'shiftSlots');
    slots.setAttribute('aria-hidden', 'true');
    const blocks = ['15 min', '30 min', '+15 OT', '+30 OT'].map((t) => node('span', t));
    slots.append(...blocks);
    duration.setAttribute('aria-live', 'polite');
    const rows = beat.tasks.map(([label, length], i) => {
      const row = button(
        '',
        () => {
          mask ^= 1 << i;
          sound.unlock();
          sound.play('folder');
          update();
        },
        'shiftOption',
      );
      row.append(node('span', label), node('b', length));
      option(tasks, row);
      return row;
    });
    function update() {
      const total = beat.options[mask].duration;
      shot.targetFolders = 2 + total / 7.5;
      shot.revision++;
      rows.forEach((el, i) => el.setAttribute('aria-pressed', String(!!(mask & (1 << i)))));
      blocks.forEach((el, i) => el.classList.toggle('booked', i < total / 15));
      duration.textContent =
        total > 30
          ? '+' + (total - 30) + ' min overtime'
          : total === 30
            ? '30 min · Full'
            : 30 - total + ' min free';
      duration.classList.toggle('over', total > 30);
      confirm.textContent = mask ? 'Send RSVPs →' : 'Decline all →';
    }
    update();
    const foot = node('div', '', 'shiftCalendar');
    foot.append(duration, confirm);
    container.append(tasks, slots, foot);
    play.agenda(rows, slots, confirm);
  }
  function choices(container, beat) {
    const list = node('div', '', 'shiftOptions');
    list.dataset.kind = beat.kind;
    beat.options.forEach((opt, i) => {
      const b = button('', () => next(i), 'shiftOption');
      const actions = {
        post: ['Speak up', 'Snap proof', 'Flatter'],
        gossip: ['Forward', 'Call ' + (state.ally === 11 ? 'Ren' : 'Rue'), 'Get log'],
        phone: ['Shut laptop', 'Keep typing', 'Invite ' + (state.ally === 11 ? 'Ren' : 'Rue')],
      };
      const text = node('span', actions[beat.kind]?.[i] || opt.title);
      if (actions[beat.kind]) b.title = opt.title;
      if (beat.kind === 'lunch') text.append(node('em', i ? 'Rides the shuttle' : 'Saw you fix it'));
      else if (opt.detail) text.append(node('em', opt.detail));
      const icon = padsFor(beat.kind, i);
      if (icon) {
        list.classList.add('moves');
        b.append(icon, text);
      } else b.append(text, node('b', '↗'));
      option(list, b);
    });
    container.append(list);
    if (list.classList.contains('moves')) play.steer(list);
  }
  function heading(title) {
    return node('h2', title, 'shiftTitle');
  }
  function moment(beat, container) {
    voiceLine = beat;
    const wrap = node('div', '', 'shiftFrame');
    wrap.dataset.kind = beat.kind;
    const words = node('div', '', 'shiftWords');
    words.append(
      node('small', beat.channel),
      heading(beat.headline),
      node('strong', actorNames[beat.who]),
      node('p', beat.kind === 'vote' || beat.line.startsWith('“') ? beat.line : '“' + beat.line + '”'),
    );
    if (beat.kind === 'vote') wrap.dataset.vote = state.betrayed ? 'against' : 'for';
    wrap.append(avatar(beat.who), words);
    const aside = node('p', beat.aside, 'shiftAside');
    container.append(wrap);
    if (!['gossip', 'post', 'lunch', 'files', 'agenda'].includes(beat.kind)) container.append(aside);
    if (beat.kind === 'gossip' || beat.kind === 'agenda' || beat.kind === 'phone')
      words.querySelector('p').hidden = true;
    if (beat.kind === 'post') {
      const likes = node('span', '♥ 47   ·   12 “Well deserved!”   ·   1 actual author', 'feedReacts');
      words.append(likes);
    }
    if (['agenda', 'gossip'].includes(beat.kind) && headsUp(state))
      container.append(node('div', headsUp(state), 'deskIntel'));
    switch (beat.kind) {
      case 'post':
      case 'gossip':
        play.pull(container, beat.kind === 'gossip', state.ally === 11 ? 'Ren' : 'Rue', () => {
          if (beat.kind === 'post') {
            const reactions = words.querySelector('.feedReacts');
            reactions.textContent = 'My edit  ·  ' + shot.time + '  ·  My coffee stain, too.';
            reactions.setAttribute('role', 'status');
            words.querySelector('h2').textContent = 'There’s my name!';
            words.querySelector('p').hidden = true;
          }
          choices(container, beat);
        });
        break;
      case 'lunch':
        play.lunch();
        choices(container, beat);
        break;
      case 'agenda':
        calendar(container, beat);
        break;
      case 'files':
        play.files(container, beat);
        break;
      case 'pressure':
        play.pressure();
        choices(container, beat);
        break;
      default:
        if (beat.kind === 'phone') play.phone(container);
        choices(container, beat);
    }
  }
  function actualJob() {
    const done = afterClose;
    const preferred = state
      ? {
          company: (state.seed % 3) + 1,
          route: !showCareer && state.code.length === FINISH ? state.route : null,
        }
      : null;
    afterClose = () => {
      done?.();
      openJobs(preferred);
    };
    exit();
  }
  function checkpoint(container) {
    const n = state.code.length,
      final = n === MORNING;
    const ally = state.ally === 11 ? 'Ren' : 'Rue';
    const atGate = live && live.office?.site === live.shuttle.site;
    const location = live?.routine.inBed
      ? 'Wake up'
      : live?.atHome
        ? 'Get ready'
        : atGate
          ? 'Back to the office'
          : 'Back to the city';
    if (final && state.v === CURRENT) {
      const r = makeReport(window.location.origin + window.location.pathname, state);
      const preview = node('section', '', 'daySlip');
      const header = node('div', '', 'slipHeadline');
      const title = node('div');
      title.append(node('small', 'DAY ONE  /  SURVIVAL REPORT'), heading(r.title));
      const score = node('strong', String(r.score), 'shiftScore');
      score.append(node('small', '/ 100'));
      header.append(title, score);
      const win = state.credit ? (live ? '₹1,500 paid' : '₹1,500 bonus') : 'Vesper got the credit';
      const detail = response(state).firstChild.textContent;
      const verdict = node(
        'div',
        win + '   ·   ' + (state.minutes ? timeSpent(state.minutes) + ' overtime' : 'Left on time'),
        'slipStats',
      );
      preview.append(header, node('p', '“' + r.quote + '”', 'slipQuote'), verdict);
      voiceLine = { who: 'Miwl', line: r.quote };
      container.append(preview, node('p', detail, 'slipReason'));
      const duel = opponent?.code.length === MORNING;
      if (duel) {
        const versus = compare(r, grade(opponent));
        const split = firstDifference(state, opponent);
        const quote = (move) => (move.startsWith('“') ? move : '“' + move + '”');
        const fork = node(
          'small',
          split
            ? `Move ${split.turn} · You chose ${quote(split.me)} · They chose ${quote(split.friend)}`
            : 'Same eight decisions. Are you on the same team?',
        );
        versus.append(fork);
        container.append(versus);
      }
      container.append(sharing(r));
      if (live)
        container.append(
          button((atGate ? 'Back to the route review' : 'Head to North Gate') + ' →', exit, 'shiftGold'),
        );
      if (duel) container.append(button('Rematch →', () => restart(state.seed, opponent), 'shiftGold'));
      const advance = button(
        duel ? 'My future →' : live ? 'Try the what-if →' : 'Three months later →',
        () => {
          if (duel) {
            opponent = null;
            if (!host) {
              history.replaceState(null, '', page() + '#survival');
              sessionKey = '#survival';
            }
          }
          gate = false;
          live?.firstShift.see();
          saveTab();
          render();
        },
        live || duel ? 'shiftGhost' : 'shiftGold',
      );
      container.append(advance);
      return;
    }
    const main = final
      ? state.credit
        ? 'That’s my name on slide one.'
        : 'Vesper gets the applause.'
      : n === 3
        ? 'All that before my alarm.'
        : ally + ' deleted a message.';
    const note = final
      ? state.betrayed
        ? ally + ' leaves the second fork on my desk. No note.'
        : 'Mum texts, “Did you make a friend?” I send her a photo of ' + ally + '.'
      : n === 3
        ? '9 am stand-up. Mum suggests I stand up first.'
        : '“Can we talk before the meeting?” ' + ally + ' is at the North Gate sofas. So is Vesper.';
    const beat = { who: 'Miwl', line: note };
    voiceLine = beat;
    const wrap = node('div', '', 'shiftFrame shiftCheck');
    const words = node('div', '', 'shiftWords');
    words.append(node('small', 'Nightjar Labs · Day one'), heading(main), node('p', note));
    wrap.append(avatar('Miwl'), words);
    container.append(wrap, response(state));
    if (!live) {
      container.append(
        button(
          'Three months later →',
          () => {
            gate = false;
            render();
          },
          'shiftGold',
        ),
      );
      return;
    }
    const action = final
      ? atGate
        ? live.office.upper
          ? 'Return to the route review'
          : 'Take the lift to the review'
        : 'Head to North Gate'
      : n === 3
        ? location
        : atGate
          ? 'Find ' + ally + ' in the lobby'
          : 'Head to North Gate';
    const resume = button(
      action + ' →',
      () => {
        if (live.routine.inBed) live.routine.start('wake');
        exit();
      },
      'shiftGold',
    );
    const fast = button(
      final ? 'Try a what-if & get my report →' : 'Skip ahead →',
      () => {
        live.firstShift.see();
        gate = false;
        render();
      },
      'shiftGhost',
    );
    const guide = final
      ? (state.credit ? '₹1,500 bonus paid. ' : '') + 'Next up, save the night bus.'
      : n === 3
        ? 'Wash, dress, eat. Tap each stop to walk there.'
        : live.atHome
          ? 'Head out to your car or bike. Follow the lights to North Gate.'
          : 'Look for Vesper. Choose Confront to hear what he’s offering.';
    container.append(node('p', guide, 'shiftAside'), resume, fast);
  }
  function results(container) {
    const data = showCareer ? careerFacts(live) : null;
    const r = makeReport(location.origin + location.pathname, state, data);
    const me = grade(state);
    const card = node('section', '', 'shiftReport');
    if (r.cityRun) card.classList.add('streetReport');
    if (r.portrait) card.dataset.portrait = r.portrait;
    const hero = node('header');
    const info = node('div');
    info.append(node('small', r.heading), heading(r.title), node('span', r.line));
    hero.append(info);
    if (!data) {
      const score = node('strong', String(r.score), 'shiftScore');
      score.append(node('small', '/ 100'));
      hero.append(score);
    }
    const grid = node('dl');
    for (const [key, val] of r.stats) {
      const cell = node('div');
      cell.append(node('dt', key), node('dd', String(val)));
      grid.append(cell);
    }
    card.append(hero, grid, node('p', '“' + r.quote + '”'));
    if (opponent && !data) card.append(compare(r, grade(opponent)));
    container.append(card);
    if (!data) {
      const outcome = node('p', '', 'shiftOutcome');
      outcome.textContent =
        scenario(state.seed).title +
        ' · ' +
        me.friend +
        (state.betrayed ? ' switched sides' : ' stood up for you') +
        ' · ' +
        (state.kind ? 'You broke the cycle.' : 'You stole the credit.');
      container.append(outcome);
      const detail = node('details', '', 'shiftScoreNotes');
      detail.append(node('summary', opponent ? 'How your choices compared' : 'How I got this score'));
      const lastTurn = scene(replay(state.seed, state.code.slice(0, -1), state.v));
      detail.append(node('p', lastTurn.options[Number(state.code.at(-1))].reply, 'shiftExplanation'));
      if (opponent) {
        const friend = grade(opponent);
        const split = firstDifference(state, opponent);
        const pivot = node('div', '', 'shiftFork');
        if (split)
          pivot.append(
            node('b', 'First split · ' + split.turn + ' / ' + FINISH + ' · ' + split.title),
            node('p', 'You · ' + split.me),
            node('p', 'Friend · ' + split.friend),
          );
        else pivot.append(node('b', 'You made all eleven decisions alike. Even the meeting invites.'));
        detail.insertBefore(pivot, detail.children[1]);
        const diff = node('div', '', 'shiftDiff');
        for (const [label, own, theirs] of [
          ['Result', 'You', 'Friend'],
          ['Role', me.job, friend.job],
          ['Hike', me.hike + '%', friend.hike + '%'],
          ['Wellbeing', me.wellbeing + '%', friend.wellbeing + '%'],
          ['Friends', me.friends, friend.friends],
          ['Credit', me.credit, friend.credit],
        ]) {
          diff.append(node('span', label), node('b', String(own)), node('b', String(theirs)));
        }
        detail.append(diff);
      }
      detail.append(
        node(
          'p',
          'Your score balances work, recognition, pay, friendships and wellbeing. Keeping credit, earning a witness and giving others their due earn extra points.',
          'shiftExplanation',
        ),
      );
      container.append(detail);
    } else if (grade(state))
      container.append(
        node(
          'p',
          'The challenge compares your opening score of ' + grade(state).score + '/100.',
          'shiftOutcome',
        ),
      );
    container.append(sharing(r));
    const footer = node('div', '', 'shiftFooter');
    if (live) {
      if (!r.cityRun)
        footer.append(
          button(
            showCareer
              ? !state
                ? 'Play the day one challenge'
                : live.firstShift.active
                  ? 'Finish my challenge'
                  : 'What-if report'
              : 'My career report',
            () => {
              if (!state) {
                standalone('#survival', true);
                return;
              }
              showCareer = !showCareer;
              live.firstShift.see();
              render();
            },
          ),
        );
      const jobLabel = live.employment.displaced
        ? 'Take back Last Bus'
        : live.employment.founder
          ? 'Grow Last Bus'
          : showCareer || live.employment.away
            ? 'Job offers & startup'
            : [
                'Negotiate my salary',
                'See the ' + scenario(state.seed).offer + ' offer',
                'Review my startup plan',
              ][state.route];
      if (!data?.opening) footer.append(button(jobLabel, actualJob));
      footer.append(button('Back to game →', exit));
    } else if (!host && canPlayCity) {
      const continuing = hasCareer();
      footer.append(
        button(continuing ? 'Resume my career →' : 'Take my run into 3D →', () => {
          const newRun = continuing ? null : state;
          afterClose = () => enterCity(newRun);
          exit();
        }),
      );
    } else footer.append(button(host ? 'Back to game →' : 'Close', exit));
    if (!data) {
      if (opponent) footer.prepend(button('Rematch', () => restart(state.seed, opponent)));
      footer.prepend(button('New case', () => restart((state.seed + 1) % CASES, null)));
    }
    container.append(footer);
  }
  function render() {
    stop();
    const count = state?.code.length ?? 0;
    const report = showCareer || count === FINISH;
    const future = !showCareer && count >= MORNING && !gate;
    $('shiftLabel').textContent = showCareer
      ? 'Live career'
      : report
        ? 'What if · ' + (opponent ? 'Head to head' : 'Your result')
        : opponent
          ? 'Beat ' + grade(opponent).score + ' / 100'
          : future
            ? 'What if'
            : live
              ? 'Day one · Nightjar'
              : 'Day one challenge';
    const number = gate ? count : count + 1;
    const quickLong = opponent?.code.length === FINISH || (!live && state?.v === 1);
    $('shiftRound').textContent = report
      ? ''
      : quickLong
        ? pad(number) + ' / ' + FINISH
        : future
          ? pad(number - MORNING) + ' / 3'
          : pad(number) + ' / ' + MORNING;
    $('shiftBar').hidden = report;
    const total = quickLong ? FINISH : future ? FINISH - MORNING : MORNING;
    $('shiftBar').style.setProperty(
      '--fill',
      ((future && !quickLong ? number - MORNING : number) / total) * 100 + '%',
    );
    $('shiftBar').style.setProperty('--steps', total);
    shortcuts = [];
    voiceLine = null;
    voice.hidden = !supportsVoice || report;
    dialog.classList.toggle('showReport', report);
    play?.dispose();
    play = settling = null;
    body.inert = false;
    const beat = report || gate ? null : scene(state);
    const kind = gate ? (count === MORNING ? 'verdict' : 'break') : beat?.kind;
    dialog.dataset.beat = kind || 'report';
    if (!report) {
      const reduced =
        stage?.profile.settings.reduced ?? window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      shot = {
        kind,
        age: reduced ? 3 : 0,
        revision: 0,
        folders: 0,
        time: originalTime(state),
        mood: 0,
        targetMood: 0,
        gazeX: 0,
        gazeY: 0,
        cursorX: 0,
        cursorY: 0,
        credit: state.credit,

        bribe: state.seed < 3,
        reduced,
      };
      if (!gate) play = deskPlay({ studio, shot, reduced, sound, button, next });
    }
    const content = node('div', '', 'shiftScene');
    if (warning) content.append(node('p', warning, 'shiftAlert'));
    if (report) results(content);
    else if (gate) checkpoint(content);
    else {
      live?.firstShift.see();
      if (state.code) {
        if (count === MORNING && live)
          content.append(node('p', 'Preview · Your real job stays safe.', 'shiftAlert'));
        if (count !== MORNING && ![3, 4, 6, 7].includes(count)) content.append(response(state));
      } else if (opponent)
        content.append(
          node('p', 'Your friend got ' + grade(opponent).title + '. Same case, your choices.', 'shiftAlert'),
        );
      moment(beat, content);
    }
    body.replaceChildren(content);
    if (report) endShot();
    else frameShot(count);
    if (!dialog.open) dialog.showModal();
    // A tall live region makes mobile WebKit scroll past the joke on
    // focus. Put keyboard focus on the compact, sticky scene header.
    $('shiftTop').focus({ preventScroll: true });
    $('shiftPaper').scrollTop = 0;
    dialog.scrollTop = 0;
    read();
  }
  function restart(seed, rival) {
    state = begin(seed, rival?.v);
    live = null;
    opponent = rival;
    showCareer = gate = false;
    mask = 0;
    warning = '';
    if (!host) {
      if (!rival) history.replaceState(null, '', page() + '#survival');
      sessionKey = location.hash;
      saveTab();
    }
    render();
  }
  function standalone(hash = '#survival', withinCity = false) {
    if (!withinCity) host = afterClose = null;
    live = null;
    opponent = challenger(hash);
    const bad = hash !== '#survival' && !opponent;
    warning = bad ? 'That challenge link is incomplete. Here’s a fresh case.' : '';
    sessionKey = withinCity ? null : opponent ? hash : '#survival';
    if (sessionKey && location.hash !== sessionKey) history.replaceState(null, '', page() + sessionKey);
    state = null;
    gate = false;
    if (sessionKey && !bad)
      try {
        const last = JSON.parse(sessionStorage.getItem(scratch));
        if (
          last?.key === sessionKey &&
          (!opponent || (last.seed === opponent.seed && (last.v ?? 1) === opponent.v))
        ) {
          state = replay(last.seed, last.code, last.v ?? 1);
          gate = !!(state && state.code.length === MORNING && last.gate);
        }
      } catch {}
    state ??= begin(opponent?.seed ?? dailyCase(), opponent?.v);
    mask = 0;
    showCareer = false;
    saveTab();
    render();
  }
  function career(m, done, report = false) {
    host = live = m;
    afterClose = done;
    sessionKey = opponent = null;
    warning = '';
    // A pending Nightjar introduction stays at Nightjar. A separate challenge
    // can still be played without adding a first-day bonus at another firm.
    state =
      m.firstShift.street || (m.employment.away && m.firstShift.state?.code.length < MORNING)
        ? null
        : m.firstShift.state;
    showCareer = report || !state;
    gate = false;
    mask = 0;
    render();
  }
  function invite(hash, m, done) {
    host = m;
    afterClose = done;
    standalone(hash, true);
  }
  return { standalone, career, invite, paint };
}
