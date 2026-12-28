import { standing } from './relationships.mjs';

const $ = (id) => document.getElementById(id);
const set = (node, label) => {
  if (node.textContent !== label) node.textContent = label;
};
const legNames = { morning: 'On the way to work', out: 'After work', home: 'On the way home' };
const signed = (n) => (n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0');

export function rideJournal(m, body, el) {
  const talk = m.rideTalk;
  const duo = talk.backseat;
  const history = [...talk.history, ...duo.history].sort(
    (a, b) => a.day - b.day || Object.keys(legNames).indexOf(a.leg) - Object.keys(legNames).indexOf(b.leg),
  );
  if (!history.length) return;
  const reports = history.filter((r) => r.filed === m.clock.day);
  const box = el('details', null, 'rideJournal');
  box.append(
    el(
      'summary',
      reports.length
        ? 'What reached the office · ' + reports.length
        : 'Car conversations · ' + history.length,
    ),
  );
  box.open = !!reports.length && m.clock.atOffice;
  const list = el('div');
  for (const r of history.reverse()) {
    const item = el('section');
    if (r.ids) {
      item.dataset.stance = duo.divided(r) ? 'gossip' : 'friend';
      item.append(
        el('b', duo.story(r).title + ' · Day ' + r.day + ' · ' + legNames[r.leg]),
        el('p', duo.words(r)),
        el('span', duo.changes(r)),
        el('p', duo.summary(r)),
      );
      list.append(item);
      continue;
    }
    const person = m.people.roster.get(r.id);
    item.dataset.stance = r.sign < 0 ? 'gossip' : r.sign > 0 ? 'friend' : 'neutral';
    item.append(
      el('b', person.name + ' · Day ' + r.day + ' · ' + legNames[r.leg]),
      el('p', r.sign ? 'Miwl · “' + talk.words(r) + '”' : 'Miwl listened.'),
      el('span', talk.summary(r)),
    );
    list.append(item);
  }
  box.append(list);
  body.append(box);
}

// Use an installed voice only. The dialogue always works with captions,
// including on devices where the browser has no speech service.
function passengerAudio(sound) {
  const synth = window.speechSynthesis;
  let utterance;
  const stop = () => {
    if (utterance) {
      synth.cancel();
      utterance = null;
    }
  };
  const play = (talk, c) => {
    stop();
    if (!synth || !talk.voice || !c || document.hidden) return;
    if (sound.profile.muted || !sound.profile.settings.sfx) return 'Muted';
    const local = synth.getVoices().filter((v) => v.localService && /^en[-_]/i.test(v.lang));
    const conversational = local.filter((v) =>
      /^(Samantha|Daniel|Karen|Tessa|Rishi|Moira|Alex|Microsoft |Google )/i.test(v.name),
    );
    const voices = conversational.length ? conversational : local;
    if (!voices.length) return 'Captions only';
    const u = (utterance = new SpeechSynthesisUtterance(c.line));
    let index = c.p.id % voices.length;
    if (c.group && c.p.id === c.group.ids[1] && c.group.ids[0] % voices.length === index)
      index = (index + 1) % voices.length;
    u.voice = voices[index];
    u.lang = u.voice.lang;
    u.rate = 1 + ((c.p.id % 3) - 1) * 0.045;
    u.pitch = (c.group ? c.p.id === c.group.ids[0] : c.p.id % 2) ? 1.07 : 0.94;
    u.volume = 0.92;
    u.onend = () => {
      if (utterance === u) utterance = null;
    };
    u.onerror = () => {
      if (utterance === u) {
        utterance = null;
        set($('voiceState'), 'Captions only');
      }
    };
    synth.speak(u);
  };
  if (synth) synth.getVoices();
  return {
    play,
    stop,
    get speaking() {
      return !!utterance;
    },
    available: !!synth && !!window.SpeechSynthesisUtterance,
  };
}

export function rideTalkUI({ getCity, clear, sound, agenda }) {
  const ui = $('city'),
    box = $('rideChat'),
    report = $('rideReport'),
    listen = $('rideListen'),
    other = $('rideOther'),
    switchTalk = $('rideSwitch'),
    thread = $('rideThread');
  const voice = passengerAudio(sound),
    audio = $('rideAudio');
  const buttons = [0, 1, 2].map((i) => $('rideSay' + i));
  let stamp = '',
    lastLine = '',
    reportStamp = null;
  const turns = buttons.map((_, i) => {
    const row = document.createElement('button');
    row.append(document.createElement('b'), document.createElement('span'));
    row.onclick = () => {
      getCity().rideTalk.backseat.listen(i);
      render();
    };
    thread.append(row);
    return row;
  });
  audio.hidden = !voice.available;
  function pause() {
    const m = getCity();
    if (m) m.rideTalk.focus = false;
    voice.stop();
    ui.classList.remove('rideFocus', 'passengerSpeaking', 'officeReport');
    box.hidden = report.hidden = true;
    stamp = lastLine = '';
  }
  function render() {
    const m = getCity(),
      talk = m.rideTalk,
      c = talk.conversation,
      n = talk.news;
    const bulletin =
      n &&
      n.until > m.time &&
      m.clock.atOffice &&
      !m.office.seated &&
      !m.office.ride &&
      !m.people.current &&
      !m.life.canAnswer;
    report.hidden = !bulletin;
    ui.classList.toggle('officeReport', !!bulletin);
    if (bulletin && reportStamp !== n) {
      const r = n.items.find((r) => r.sign < 0) ?? n.items[0];
      const group = n.groups.at(-1);
      const total = n.items.length + n.groups.length;
      reportStamp = n;
      report.dataset.stance = group
        ? talk.backseat.divided(group)
          ? 'gossip'
          : 'friend'
        : r.sign < 0
          ? 'gossip'
          : 'friend';
      set(
        $('rideReportTitle'),
        group
          ? talk.backseat.label(group.ids, group.bond)
          : r.sign < 0
            ? 'Your words got out'
            : 'Someone backed you up',
      );
      set($('rideReportLine'), group ? talk.backseat.summary(group) : talk.summary(r));
      set($('rideReportAction'), 'Open the conversation log' + (total > 1 ? ' · ' + total : '') + ' →');
    }
    box.hidden = !c;
    if (!c) {
      if (lastLine) {
        voice.stop();
        stamp = lastLine = '';
      }
      talk.focus = false;
      ui.classList.remove('rideFocus', 'passengerSpeaking');
      return;
    }
    const { p, record: r, group: g } = c;
    const partner = !g ? talk.riders.find((id) => id !== p.id) : undefined;
    const session = talk.backseat.active;
    const lineKey = [p.id, c.leg, c.topic, r?.answer, talk.voice, g?.play].join('/');
    const key = [lineKey, talk.focus, p.trust, partner, session?.solo, g?.finished].join('/');
    if (key === stamp) return;
    stamp = key;
    ui.classList.toggle('rideFocus', talk.focus);
    ui.classList.add('passengerSpeaking');
    const stance = g && r ? (talk.backseat.divided(r) ? -1 : 1) : r?.sign;
    box.dataset.stance = stance < 0 ? 'gossip' : stance > 0 ? 'friend' : 'neutral';
    box.classList.toggle('together', !!g);
    thread.hidden = !(g && talk.focus);
    $('rideLine').hidden = !thread.hidden;
    $('ridePortrait').style.setProperty('--portrait', (p.style * 100) / 6 + '%');
    set(
      $('rideTopic'),
      g
        ? talk.focus
          ? talk.backseat.label(g.ids)
          : g.story.title
        : talk.focus
          ? p.id % 2
            ? 'Values discretion'
            : 'Values speaking up'
          : legNames[c.leg],
    );
    set(
      $('rideSpeaker'),
      g
        ? talk.focus
          ? g.story.title
          : p.first + ' → ' + (g.turn === 2 ? 'Miwl' : g.names[1 - (g.turn % 2)])
        : p.name + ' · ' + standing(p.trust),
    );
    set($('rideLine'), c.line);
    $('rideChoices').hidden = !!r || (!!g && !talk.focus);
    if (g && talk.focus)
      turns.forEach((row, i) => {
        row.hidden = !g.lines[i];
        if (row.hidden) return;
        row.classList.toggle('now', !g.finished && g.turn === i);
        set(row.firstChild, g.names[i % 2]);
        set(row.lastChild, g.lines[i]);
      });
    $('miwlSaid').hidden = $('rideChange').hidden = !r;
    box.classList.toggle('answered', !!r);
    if (g && r) {
      set($('miwlSaid'), talk.backseat.words(r));
      set($('rideChange'), talk.backseat.changes(r));
    } else if (r) {
      set($('miwlSaid'), r.sign ? 'Miwl · “' + talk.words(r) + '”' : 'Miwl listened without interrupting.');
      set(
        $('rideChange'),
        (r.change ? 'Trust ' + signed(r.change) : 'Trust unchanged') +
          ' · ' +
          (r.sign < 0 ? 'Word may get out' : r.sign > 0 ? 'You have their support' : 'Between you two'),
      );
    } else buttons.forEach((b, i) => set(b.lastElementChild, c.options[i]));
    set(listen.lastElementChild, talk.focus ? 'Continue driving' : r ? 'Look back' : g ? 'Join in' : 'Reply');
    switchTalk.hidden = !session || (!!g && !talk.current);
    if (!switchTalk.hidden) set(switchTalk, g ? 'One-on-one' : 'Both');
    listen.title = talk.focus ? 'Resume the drive (T)' : 'Pause the drive to talk (T)';
    other.hidden = partner === undefined;
    if (!other.hidden) set(other, 'Hear ' + m.people.roster.get(partner).first + ' →');
    if (lastLine !== lineKey) {
      lastLine = lineKey;
      audio.setAttribute('aria-pressed', String(talk.voice));
      const label = voice.play(talk, c);
      set($('voiceState'), label ?? (talk.voice ? 'Voice on' : 'Voice off'));
    }
  }
  function focus() {
    const talk = getCity()?.rideTalk;
    const c = talk?.conversation;
    if (!c) return;
    clear();
    talk.focus = !talk.focus;
    if (!talk.focus && c.record) {
      if (c.group) c.group.done = true;
      else talk.feedback = null;
    }
    ui.focus({ preventScroll: true });
    render();
  }
  function choose(i) {
    const talk = getCity()?.rideTalk;
    if (!talk) return;
    const source = talk.conversation?.group ? talk.backseat : talk;
    if (!source.answer(i)) return;
    box.scrollTop = 0;
    ui.focus({ preventScroll: true });
    render();
  }
  listen.onclick = focus;
  switchTalk.onclick = () => {
    const talk = getCity().rideTalk;
    const s = talk.backseat.active;
    if (!s) return;
    if (s.record) s.done = true;
    else s.solo = !s.solo;
    box.scrollTop = 0;
    ui.focus({ preventScroll: true });
    render();
  };
  other.onclick = () => {
    getCity()?.rideTalk.next();
    ui.focus({ preventScroll: true });
    render();
  };
  report.onclick = () => agenda();
  audio.onclick = () => {
    const m = getCity();
    m.rideTalk.voice = !m.rideTalk.voice;
    m.save();
    ui.focus({ preventScroll: true });
    render();
  };
  buttons.forEach((b, i) => (b.onclick = () => choose(i)));
  function key(e, k) {
    const talk = getCity()?.rideTalk;
    if (!talk?.riding) return false;
    const c = talk.conversation;
    if (!c) return false;
    if (k === 't' || (talk.focus && ['escape', 'e', 'enter'].includes(k))) {
      if (k === 'enter' && e.target.tagName === 'BUTTON') return true;
      e.preventDefault();
      if (!e.repeat) focus();
      return true;
    }
    if (!c.record && ['1', '2', '3'].includes(k) && (talk.focus || $('rideChoices').offsetWidth)) {
      e.preventDefault();
      if (!e.repeat) choose(Number(k) - 1);
      return true;
    }
    if (!talk.focus) return false;
    if (!['tab', ' '].includes(k)) e.preventDefault();
    return true;
  }
  function tick(dt) {
    const talk = getCity().rideTalk;
    if (talk.backseat.tick(dt, voice.speaking) && talk.focus) render();
  }
  return { render, key, pause, tick };
}
