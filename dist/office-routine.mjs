import { Presentation } from './presentation.mjs';

// Local coordinates on the work floor. Leave the central aisle and both
// evidence trays open, with enough room to pass behind the swivel chair.
export const chairSpot = { x: -5.42, z: 17.69 };
export const coffeeSpot = { x: 5.42, z: 17.59 };
export const counterZ = 18.86;
export const workFurniture = [
  ...[chairSpot, coffeeSpot].map(({ x }) => ({ x, z: counterZ, w: 2.68, d: 0.86 })),
  { ...chairSpot, w: 0.94, d: 0.82 },
];
const near = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) < 1.76;
const times = { sit: 0.46, open: 0.6, stand: 0.42, coffee: 2.85 };
const assignments = {
  shuttle: 'Check night ridership',
  deploy: 'Trace checkout errors',
  demo: 'Test the demo build',
  review: 'Check team targets',
};
const moving = (i) => Math.hypot(i.forward, i.side) > 0.2;

// One assignment and one coffee per workday, shared between sites. A reload
// restores checked rows, never a half-completed pour or a second trust award.
export class OfficeRoutine {
  constructor(clock, data) {
    this.clock = clock;
    this.rows = Number.isInteger(data?.rows) && data.rows >= 0 && data.rows <= 3 ? data.rows : 0;
    this.job =
      this.rows && typeof data?.job === 'string' && Object.hasOwn(assignments, data.job) ? data.job : null;
    if (!this.job) this.rows = 0;
    this.coffee = data?.coffee === true;
    this.show = new Presentation(this, this.rows === 3 ? data?.presentation : null);
    this.phase = null;
    this.elapsed = this.misses = this.feedback = 0;
  }
  snapshot() {
    return { rows: this.rows, job: this.job, coffee: this.coffee, presentation: this.show.snapshot() };
  }
  get city() {
    return this.clock.city;
  }
  get available() {
    const m = this.city,
      r = m.office;
    return !!(
      r?.upper &&
      !r.ride &&
      !r.seated &&
      !r.presenting &&
      !m.job &&
      !m.people.current &&
      !m.story.race &&
      !m.story.floor &&
      !m.story.inHearing &&
      !m.story.hearing
    );
  }
  get active() {
    return !!this.phase && this.room === this.city.office && this.available;
  }
  get station() {
    if (!this.available || this.active) return;
    const r = this.city.office;
    if (r.p.y || r.p.z > 18.81 || this.city.lunch?.here || this.city.plots?.action) return;
    if (near(r.p, chairSpot)) return 'sit';
    if (near(r.p, coffeeSpot) && !this.coffee) return 'coffee';
  }
  get seated() {
    return this.active && this.phase !== 'coffee';
  }
  get progress() {
    return Math.min(1, this.elapsed / (times[this.phase] || 1));
  }
  get seat() {
    if (!this.seated) return 0;
    const p = this.progress;
    const f = p * p * (3 - 2 * p);
    return this.phase === 'sit' ? f : this.phase === 'stand' ? this.fromSeat * (1 - f) : 1;
  }
  get lid() {
    if (!this.seated || !this.opened) return 0;
    const p = this.progress;
    return this.phase === 'open' ? p : this.phase === 'stand' ? this.fromLid * (1 - p) : 1;
  }
  get checking() {
    return this.active && this.phase === 'work';
  }
  get task() {
    return this.job ?? this.assignment;
  }
  get assignment() {
    const m = this.city;
    return m.story === m.shuttle
      ? 'shuttle'
      : m.story === m.stories[1]
        ? 'deploy'
        : m.story === m.stories[2]
          ? 'demo'
          : 'review';
  }
  get target() {
    return [0.34, 0.7, 0.49][this.rows] ?? 0.5;
  }
  get tolerance() {
    return this.city.settings.reduced
      ? 0.5
      : Math.min(0.45, (this.city.settings.gentle ? 0.215 : 0.155) + this.misses * 0.048);
  }
  get cursor() {
    if (this.city.settings.reduced) return this.target;
    const n = this.elapsed / 1.28;
    return 1 - Math.abs(1 - (n % 2));
  }
  get hit() {
    return Math.abs(this.cursor - this.target) <= this.tolerance;
  }
  get action() {
    if (this.active) return { ready: 'Open laptop', work: 'Check', done: 'Stand up' }[this.phase];
    return { sit: 'Sit down', coffee: 'Get coffee' }[this.station];
  }
  // Once the player heads up the centre aisle, give the original office
  // encounters and the meeting directions back their usual priority.
  get guide() {
    const r = this.city.office;
    if (
      !this.available ||
      this.active ||
      r.returning ||
      r.byLift ||
      r.p.z > 19.1 ||
      !this.clock.atOffice ||
      this.city.plots?.instruction ||
      this.clock.off ||
      !this.city.wallet.employed
    )
      return;
    if (this.rows < 3) return 'desk';
    return this.coffee ? 'meeting' : 'coffee';
  }
  hint(touch) {
    if (this.active) {
      switch (this.phase) {
        case 'sit':
          return ['My cubicle', 'Somebody lowered the chair again.'];
        case 'ready':
          return ['Miwl’s desk', touch ? 'Tap Open laptop.' : 'Press E to open the laptop.'];
        case 'open':
          return ['Signing in…', 'Please stop asking for updates.'];
        case 'work':
          return [
            assignments[this.task] + ' · ' + this.rows + '/3',
            this.city.settings.reduced
              ? touch
                ? 'Tap Check for each row.'
                : 'Press E for each row.'
              : this.feedback < 0
                ? 'Missed it. Try the green zone again.'
                : (touch ? 'Tap Check' : 'Press E') + ' in the green zone.',
          ];
        case 'done':
          return ['Report sent ✓', this.result || 'Saved to the team folder.'];
        case 'stand':
          return ['Laptop closed', this.coffee ? 'Time for the meeting.' : 'Coffee is across the aisle.'];
        case 'coffee':
          return [
            'Espresso break',
            this.progress < 0.53 ? 'Single shot. Double workload.' : 'I can hear the Wi-Fi.',
          ];
      }
    }
    const at = this.station;
    if (at === 'sit' && this.rows < 3)
      return ['Miwl’s cubicle', touch ? 'Tap Sit down.' : 'Press E to sit down.'];
    if (at === 'coffee') return ['Office coffee', touch ? 'Tap Get coffee.' : 'Press E to brew a cup.'];
    const guide = this.guide;
    if (guide === 'desk') return ['← Your cubicle', 'Walk left to the gold chair.'];
    if (guide === 'coffee') return ['Coffee →', 'Walk right to the espresso machine.'];
    if (guide === 'meeting' && Math.abs(this.city.office.p.x) > 1.76)
      return [
        (this.city.office.p.x > 0 ? '← ' : '→ ') + this.city.office.site.meeting,
        'Back to the aisle, then straight up.',
      ];
  }
  set(phase) {
    this.phase = phase;
    this.elapsed = this.feedback = 0;
  }
  leave() {
    if (this.seated && this.phase !== 'stand') {
      this.fromSeat = this.seat;
      this.fromLid = this.lid;
      this.set('stand');
    }
  }
  check() {
    if (!this.hit) {
      this.misses = Math.min(6, this.misses + 1);
      this.feedback = -0.38;
      this.city.events.push(['click']);
      return;
    }
    this.job = this.task;
    this.rows++;
    this.misses = 0;
    this.elapsed = 0;
    this.feedback = 0.28;
    const m = this.city;
    m.events.push(['ding']);
    if (this.rows === 3) {
      this.set('done');
      const host = this.clock.host(0);
      this.result =
        this.clock.atOffice && !this.clock.off && m.wallet.employed && m.after.trust(host, 1)
          ? host.first + ' · Trust +1'
          : 'Saved to the team folder.';
    }
    m.save();
  }
  // The standing position remains the collision-safe exit and save point.
  // The live character rig moves from there onto the chair and back.
  step(dt, i) {
    const m = this.city,
      r = m.office;
    if (!this.active) {
      this.phase = null;
      const kind = i.action && this.station;
      if (!kind) return false;
      this.room = r;
      this.result = null;
      this.opened = false;
      this.armed = !moving(i);
      r.p.vx = r.p.vz = 0;
      this.set(kind);
      m.events.push(['click']);
      return true;
    }
    const phase = this.phase;
    this.elapsed += dt;
    this.feedback -= Math.sign(this.feedback) * Math.min(dt, Math.abs(this.feedback));
    if (!moving(i)) this.armed = true;
    if (this.seated && phase !== 'stand' && this.armed && moving(i) && phase !== 'sit') this.leave();
    else if (times[phase]) {
      if (this.progress >= 1) {
        if (phase === 'sit') this.set('ready');
        if (phase === 'open') this.set(this.rows === 3 ? 'done' : 'work');
        if (phase === 'stand') this.set(null);
        if (phase === 'coffee') {
          this.coffee = true;
          this.set(null);
          m.events.push(['ding']);
          m.save();
        }
      }
    } else if (i.action) {
      if (phase === 'ready') {
        this.opened = true;
        this.set('open');
        m.events.push(['click']);
      } else if (phase === 'work') this.check();
      else if (phase === 'done') this.leave();
    }
    return true;
  }
}
