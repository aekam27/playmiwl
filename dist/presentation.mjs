// Both screens use the same three checks made at the cubicle.
export const reports = {
  shuttle: {
    title: 'N7   /   NIGHT RIDERS',
    labels: ['Stop 1', 'Stop 2', 'Stop 3'],
    values: ['4 riders', '5 riders', '3 riders'],
  },
  deploy: {
    title: 'CHECKOUT   /   ERRORS',
    labels: ['Payments', 'First fail', 'Pip ships'],
    values: ['51% fail', '5:54', '5:57'],
  },
  demo: {
    title: 'DEMO   /   QA',
    labels: ['Customer', 'Signal', 'Orders'],
    values: ['1 user', 'Offline', '2 orders'],
  },
  review: {
    title: 'TEAM   /   REVIEW',
    labels: ['Scope', 'Owners', 'Handover'],
    values: ['Agreed', 'Assigned', 'Ready'],
  },
};
export const barHeight = (i, k) => 16 + ((i * 37 + k * 19) % 71);
// Same coordinates for the projection, laser, camera and touch targets.
export const board = { x: 0, y: 4.46, z: 42.21, width: 6.45, height: 3.24 };
const size = (mask) => (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1);
const lane = (v) => (v === 1 || v === 2 ? v : 0);
const outcome = (x) => (typeof x === 'boolean' ? x : null);

// A presentation belongs to one day's report. Keep the interruptions and
// rewards separate from taking a boardroom seat or opening the reply panel.
export class Presentation {
  constructor(desk, data) {
    this.desk = desk;
    this.mask = Number.isInteger(data?.mask) ? data.mask & 7 : 0;
    this.aim = lane(data?.aim);
    this.mic = this.count >= 1 ? outcome(data?.mic) : null;
    this.defended = this.count >= 2 ? outcome(data?.defended) : null;
    this.taps = lane(data?.taps);
    this.startLane = Number.isInteger(data?.startLane) ? lane(data.startLane) : null;
    this.finished = this.mask === 7 && data?.finished === true && this.defended !== null && this.mic !== null;
    this.site = Number.isInteger(data?.site) ? data.site : null;
    this.phase = this.finished ? 'done' : 'plug';
    this.elapsed = this.cooldown = this.pulse = this.turn = 0;
    this.remaining = Number.isFinite(data?.remaining) ? Math.max(0, Math.min(data.remaining, 12)) : null;
  }
  snapshot() {
    if (this.site == null) return;
    const { mask, aim, mic, defended, taps, site, finished, remaining, startLane } = this;
    return { mask, aim, mic, defended, taps, site, finished, remaining, startLane };
  }
  get city() {
    return this.desk.city;
  }
  get count() {
    return size(this.mask);
  }
  get data() {
    return reports[this.desk.task];
  }
  get matches() {
    const m = this.city,
      r = m.office;
    return (
      !!r?.upper &&
      !r.ride &&
      !m.job &&
      !r.sideOffer &&
      r.site === m.story.site &&
      this.desk.rows === 3 &&
      this.desk.job === this.desk.assignment &&
      (this.site === null || r.site.id === this.site)
    );
  }
  get eligible() {
    return (
      this.matches &&
      !this.finished &&
      !this.city.story.done &&
      !this.city.story.floor &&
      !this.city.story.hearing &&
      !!this.city.story.talk
    );
  }
  get active() {
    return this.city.office?.presenting === this;
  }
  get prepared() {
    return this.finished && this.matches;
  }
  get visible() {
    return this.active || (this.prepared && this.city.office.seated && !!this.city.story.dialogue);
  }
  get original() {
    const m = this.city;
    return m.story === m.shuttle && m.shuttle.week.day === 0 && !!m.firstShift.street?.proof;
  }
  get credited() {
    return this.defended || this.original;
  }
  get lead() {
    const { clock, wallet } = this.city;
    if (this.mic && this.credited && clock.atOffice && !clock.off && wallet.employed) return clock.host(1);
  }
  get attacker() {
    if (this.phase === 'mute' || (this.phase === 'react' && this.count === 1)) return 'byte';
    if (this.phase === 'steal' || (this.phase === 'react' && this.count === 2)) return 'vesper';
  }
  get timed() {
    return (this.phase === 'mute' || this.phase === 'steal') && !this.city.settings.reduced;
  }
  get limit() {
    const setting = this.city.settings;
    return (this.phase === 'mute' ? 5 : 7) + (setting.gentle ? 4 : 0);
  }
  get tag() {
    const move =
      this.city.settings.reduced || this.city.settings.gentle
        ? 0
        : Math.floor(Math.max(0, this.limit - this.remaining) / 1.88);
    return (this.startLane + move) % 3;
  }
  get action() {
    switch (this.phase) {
      case 'plug':
        return 'Connect';
      case 'show':
        return 'Present';
      case 'mute':
        return 'Unmute';
      case 'steal':
        return 'Peel off';
    }
  }
  get success() {
    return this.count === 1 ? this.mic : this.defended;
  }
  get hint() {
    const one = this.count === 1;
    switch (this.phase) {
      case 'plug':
        return [this.count ? 'Reconnect your laptop' : 'Connect your laptop'];
      case 'link':
        return ['Sharing screen…', 'Just this window. Definitely just this window.'];
      case 'show':
        return [
          this.mask & (1 << this.aim)
            ? 'Already covered · pick gold'
            : 'Present your report · ' + this.count + '/3',
        ];
      case 'highlight':
        return [this.data.labels[this.aim] + ' · ' + this.data.values[this.aim], this.count + '/3 presented'];
      case 'mute':
        return ['Byte muted you!'];
      case 'steal':
        return ['Vesper claimed your work!'];
      case 'react':
        if (one)
          return this.mic
            ? ['Mic on', '“Thanks, Byte. I was mid-sentence.”']
            : ['Still muted', 'Byte finished your sentence.'];
        if (this.defended) return ['Credit restored', '“You spelled Miwl wrong, Vesper.”'];
        return this.original
          ? ['Original slide saved you', 'Your name is on the lobby copy.']
          : ['Vesper got the credit', 'He changed exactly one word.'];
      case 'finish': {
        const lead = this.lead;
        const note =
          lead?.trust < 4
            ? lead.first + ' · Trust +1'
            : this.mic
              ? 'The room heard your pitch.'
              : 'Byte got the last word.';
        return [this.credited ? 'Presented by Miwl' : 'Credited to Vesper', note];
      }
    }
  }
  instruction(touch) {
    const [line, hint] = this.hint;
    const help = {
      plug: touch ? 'Tap Connect to share your work.' : 'Press E to plug in.',
      show: touch ? 'Tap a gold chart to present it.' : 'A / D to aim · E to present',
      mute: (touch ? 'Tap Unmute' : 'Press E') + ' quickly · ' + this.taps + '/3',
      steal: touch ? 'Tap the red VESPER sticker.' : 'Aim with A / D · E to peel',
    };
    return [line, help[this.phase] ?? hint];
  }
  change(phase) {
    this.phase = phase;
    this.elapsed = this.pulse = this.cooldown = this.turn = 0;
    this.city.dirty = true;
  }
  begin() {
    if (!this.eligible) return false;
    const m = this.city,
      r = m.office;
    r.presenting = this;
    r.seated = false;
    this.site = r.site.id;
    this.change('plug');
    m.life.bubble = null;
    m.dirty = true;
    return true;
  }
  leave() {
    if (!this.active) return;
    const m = this.city,
      r = m.office;
    r.presenting = null;
    r.seated = true;
    r.stand();
    m.syncInside();
    m.save();
  }
  next() {
    const m = this.city;
    if ((this.count === 1 && this.mic === null) || (this.count === 2 && this.defended === null)) {
      if (this.count === 2) this.startLane ??= (this.aim + 1) % 3;
      this.change(this.count === 1 ? 'mute' : 'steal');
      this.remaining ??= this.limit;
      m.events.push(['hit']);
    } else if (this.count === 3) {
      this.change('finish');
      m.events.push(['ding']);
    } else {
      while (this.mask & (1 << this.aim)) this.aim = (this.aim + 1) % 3;
      this.change('show');
    }
  }
  resolve(ok) {
    const m = this.city;
    if (this.phase === 'mute') this.mic = ok;
    else this.defended = ok;
    this.remaining = null;
    this.change('react');
    m.events.push([ok ? 'ding' : 'hit']);
  }
  finish() {
    if (!this.active || this.finished) return;
    const m = this.city,
      r = m.office;
    r.presenting = null;
    r.seated = this.finished = true;
    this.change('done');
    // A clear pitch earns the handover lead's trust only once. The
    // stand-up lead already acknowledged the cubicle work.
    const lead = this.lead;
    if (lead) m.after.trust(lead, 1);
    m.confirmMeeting();
    m.save();
  }
  step(dt, i) {
    this.elapsed += dt;
    this.pulse = Math.max(0, this.pulse - dt);
    this.cooldown = Math.max(0, this.cooldown - dt);
    const phase = this.phase;
    if (phase === 'link' || phase === 'highlight' || phase === 'react' || phase === 'finish') {
      const duration = { link: 1.16, highlight: 0.94, react: 1.54, finish: 1.32 }[phase];
      if (this.elapsed >= duration) {
        if (phase === 'finish') this.finish();
        else this.next();
      }
      return;
    }
    if (phase === 'plug') {
      if (i.action) {
        this.change('link');
        this.city.events.push(['click']);
      }
      return;
    }
    if (phase === 'show' || phase === 'steal') {
      const dir = Math.abs(i.side) > 0.28 ? Math.sign(i.side) : 0;
      if (dir && dir !== this.turn) {
        this.aim = (this.aim + dir + 3) % 3;
        this.city.events.push(['click']);
      }
      this.turn = dir;
      if (i.action && Number.isInteger(i.panel)) this.aim = lane(i.panel);
    }
    if (i.action && !this.cooldown) {
      this.pulse = 0.25;
      this.cooldown = 0.105;
      if (phase === 'show' && !(this.mask & (1 << this.aim))) {
        this.mask |= 1 << this.aim;
        this.change('highlight');
        this.city.events.push(['ding']);
        return;
      }
      if (phase === 'mute') {
        this.taps++;
        if (this.taps === 3) return this.resolve(true);
      }
      if (phase === 'steal' && this.aim === this.tag) return this.resolve(true);
      this.city.events.push(['click']);
    }
    if (this.timed) {
      this.remaining = Math.max(0, this.remaining - dt);
      if (!this.remaining) this.resolve(false);
    }
  }
}
