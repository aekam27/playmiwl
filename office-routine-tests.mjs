import assert from 'node:assert/strict';
import { City, CITY_SAVE, towers } from './dist/roam.mjs';

function setup({ site, story = 0, reduced = false } = {}) {
  const data = new Map();
  const store = { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value) };
  const m = new City(store, { reduced });
  if (story) assert(m.switchStory(story));
  m.enter(site ?? m.story.site);
  if (!story) m.firstShift.startCity();
  // Enter the ground floor, then reach the work floor using the public controls.
  const run = {
    m,
    step(n, k = '') {
      for (let i = 0; i < 2 * n; i++)
        this.m.step(1 / 120, {
          side: Number(k.includes('d')) - Number(k.includes('a')),
          forward: Number(k.includes('w')) - Number(k.includes('s')),
          action: i === 0 && k.includes('e'),
        });
    },
    walk(n, k) {
      this.step(n, k);
      this.step(12);
    },
    use(label, n) {
      assert.equal(this.m.action, label);
      this.step(n, 'e');
    },
    reload() {
      this.m.save();
      this.m = new City(store, { reduced });
    },
    row(index) {
      for (let n = 0; n < 200 && !this.m.desk.hit; n++) this.step(1);
      assert(this.m.desk.hit);
      this.use('Check', 2);
      assert.equal(this.m.desk.rows, index);
    },
  };
  m.office.p.x = 0;
  run.walk(100, 'w');
  assert(m.office.byLift);
  run.use('Lift to L' + m.office.site.floor, 240);
  assert(m.office.upper && !m.office.ride && !m.office.seated);
  return run;
}

// On all floors, reach both counters without passing through the desk,
// accidentally triggering a meeting or obstructing the route to the lift.
for (const site of towers) {
  const f = setup({ site }),
    m = f.m;
  f.walk(55, 'a');
  assert.equal(m.desk.station, 'sit');
  assert(m.office.p.x > -4.6);
  f.use('Sit down', 38);
  assert(!m.office.seated && !m.story.dialogue);
  assert(!m.people.open && !m.clock.canJoin);
  assert(!m.switchStory(1));
  f.use('Open laptop', 42);
  assert(m.desk.checking);
  f.step(1, 'd');
  f.step(30);
  assert(!m.desk.active);
  f.walk(100, 'd');
  assert.equal(m.desk.station, 'coffee');
  f.use('Get coffee', 181);
  assert(m.desk.coffee && !m.desk.active);
  f.walk(54, 'a');
  f.walk(20, 's');
  assert(m.office.byLift);
  f.use('Go down', 240);
  assert(!m.office.upper);
}
for (const [story, assignment] of ['shuttle', 'deploy', 'demo'].entries()) {
  const f = setup({ story, reduced: story === 2 });
  assert.equal(f.m.desk.guide, 'desk');
  f.walk(48, 'a');
  f.use('Sit down', 36);
  f.use('Open laptop', 38);
  assert.equal(f.m.desk.task, assignment);
  const before = f.m.clock.host(0).trust;
  assert.equal(f.m.clock.attended, 0);
  assert.equal(f.m.desk.rows, 0);
  if (story !== 2) {
    const tolerance = f.m.desk.tolerance;
    f.use('Check', 1);
    assert.equal(f.m.desk.rows, 0);
    assert(f.m.desk.tolerance > tolerance);
  }
  f.row(1);
  f.reload();
  assert.equal(f.m.desk.rows, 1);
  assert(!f.m.desk.active);
  f.use('Sit down', 37);
  f.use('Open laptop', 38);
  f.row(2);
  f.row(3);
  assert.equal(f.m.clock.host(0).trust, before + 1);
  assert.equal(f.m.clock.attended, 0);
  f.use('Stand up', 42);
  f.use('Sit down', 37);
  f.use('Open laptop', 45);
  assert(!f.m.desk.hint(false)[1].includes('+1'));
  f.use('Stand up', 44);
  assert.equal(f.m.clock.host(0).trust, before + 1);
  assert.equal(f.m.desk.guide, 'coffee');
  f.walk(100, 'd');
  f.use('Get coffee', 75);
  f.reload();
  assert(!f.m.desk.coffee);
  f.m.clock.lastDrinks = 2;
  f.m.clock.woke = f.m.clock.now;
  assert(f.m.clock.tired > 0);
  f.use('Get coffee', 184);
  f.reload();
  assert(f.m.desk.coffee && !f.m.desk.station);
  assert.equal(f.m.clock.tired, 0);
  assert.equal(f.m.desk.guide, 'meeting');
  f.walk(54, 'a');
  if (!story) {
    f.step(91, 'w');
    f.step(4, 'we');
    f.walk(91, 'w');
    assert(f.m.office.atSeat);
    f.use('Sit down', 10);
    assert(f.m.office.presenting && !f.m.story.dialogue && !f.m.clock.attended);
    f.use('Connect', 80);
    f.use('Present', 70);
    for (let i = 0; i < 3; i++) f.use('Unmute', 10);
    f.step(96);
    f.use('Present', 70);
    f.step(4, 'd');
    f.step(3);
    f.use('Peel off', 99);
    f.use('Present', 150);
    assert.match(f.m.story.dialogue.detail, /chart/);
    assert.equal(f.m.clock.attended, 3);
    assert.equal(f.m.firstShift.bonus, 1500);
    assert(f.m.firstShift.street.reclaimed && !f.m.firstShift.street.proof);
    f.reload();
    assert(f.m.desk.show.prepared && f.m.firstShift.credited);
    assert.equal(f.m.firstShift.bonus, 1500);
  } else {
    f.m.clock.advance(1080);
    assert(f.m.clock.sleep());
    assert.equal(f.m.desk.rows, 0);
    assert(!f.m.desk.coffee);
  }
}
function withReport(options) {
  const f = setup(options);
  const { office: r, desk } = f.m;
  desk.job = desk.assignment;
  desk.rows = 3;
  r.cleared = true;
  r.p.z = 34;
  f.step(1);
  f.use('Sit down', 25);
  assert(f.m.office.presenting);
  assert(!f.m.story.dialogue && !f.m.clock.canJoin && !f.m.people.open);
  assert(!f.m.switchStory(1));
  f.use('Connect', 78);
  return f;
}
function tap(f, panel) {
  f.m.step(1 / 120, { action: true, panel, side: 0, forward: 0 });
}
// The first chart can be any one of the three. Covering one twice earns
// nothing. A break or a reload preserves both the timer and the counters.
{
  const f = withReport();
  const start = f.m.clock.now;
  tap(f, 2);
  f.step(70);
  f.use('Unmute', 14);
  const left = f.m.desk.show.remaining;
  f.m.desk.show.leave();
  assert(!f.m.office.seated && !f.m.office.presenting && !f.m.firstShift.street.reviewed);
  assert.equal(f.m.clock.attended, 0);
  assert.equal(f.m.clock.now, start);
  f.use('Sit down', 30);
  f.use('Connect', 77);
  assert.equal(f.m.desk.show.taps, 1);
  assert(f.m.desk.show.remaining <= left);
  f.use('Unmute', 16);
  f.reload();
  assert(f.m.office.presenting);
  assert.equal(f.m.desk.show.taps, 2);
  assert.equal(f.m.desk.show.mask, 4);
  f.use('Connect', 80);
  f.use('Unmute', 106);
  tap(f, 2);
  f.step(10);
  assert.equal(f.m.desk.show.mask, 4);
  tap(f, 0);
  f.step(78);
  const s = f.m.desk.show;
  tap(f, s.aim);
  f.step(10);
  assert.equal(s.defended, null);
  const lane = s.tag;
  f.step(114);
  assert.notEqual(s.tag, lane);
  const moved = s.tag;
  s.leave();
  f.use('Sit down', 36);
  f.use('Connect', 75);
  assert.equal(s.tag, moved);
  tap(f, s.tag);
  f.step(104);
  assert.equal(s.defended, true);
  const trust = f.m.clock.host(1).trust;
  f.use('Present', 150);
  assert(!f.m.firstShift.witness && f.m.firstShift.credited);
  const after = f.m.clock.host(1).trust;
  assert(after > trust);
  f.m.leaveSeat(false);
  f.use('Sit down', 42);
  assert(f.m.story.dialogue && !s.active);
  assert.equal(f.m.clock.host(1).trust, after);
}
// Returning to the desk before replying still lets you correct the credit.
{
  const f = setup();
  const m = f.m;
  m.office.cleared = true;
  m.office.p.z = 34;
  f.use('Sit down', 6);
  assert(m.story.dialogue && m.firstShift.street.reviewed && !m.firstShift.credited);
  m.leaveSeat(false);
  m.desk.job = m.desk.assignment;
  m.desk.rows = 3;
  f.use('Sit down', 30);
  f.use('Connect', 77);
  f.use('Present', 520);
  f.use('Present', 85);
  tap(f, m.desk.show.tag);
  f.step(96);
  f.use('Present', 155);
  assert(m.firstShift.street.reclaimed && !m.firstShift.witness);
  assert.equal(m.firstShift.bonus, 1500);
}
// Missing both timed challenges still reaches the story. A lobby witness
// protects the original author's credit without awarding another bonus.
for (const proof of [false, true]) {
  const f = withReport();
  f.m.firstShift.street.proof = proof;
  f.use('Present', 480);
  assert.equal(f.m.desk.show.mic, false);
  f.use('Present', 590);
  assert.equal(f.m.desk.show.defended, false);
  f.use('Present', 155);
  assert(f.m.story.dialogue);
  assert.equal(f.m.firstShift.credited, proof);
  assert.equal(f.m.firstShift.bonus, proof ? 1500 : 0);
  assert.equal(f.m.clock.attended, 3);
  f.reload();
  assert.equal(f.m.firstShift.credited, proof);
}
for (const story of [1, 2]) {
  const reduced = story === 2;
  const f = withReport({ story, reduced });
  const s = f.m.desk.show;
  assert.match(s.data.title, reduced ? /DEMO/ : /CHECKOUT/);
  f.m.settings.gentle = !reduced;
  f.use('Present', reduced ? 930 : 392);
  for (let i = 0; i < 3; i++) f.use('Unmute', 14);
  f.step(98);
  f.use('Present', 75);
  const lane = s.tag;
  f.step(reduced ? 1120 : 447);
  assert.equal(s.tag, lane);
  tap(f, lane);
  f.step(102);
  f.use('Present', 156);
  assert(s.finished && s.mic && s.defended && f.m.story.dialogue);
  if (story === 1) assert.match(f.m.story.dialogue.quote, /Miwl’s chart/);
  else assert.match(f.m.story.dialogue.title, /What about Pip/);
}
// Reach the counter and the booth on foot after a meeting. The table
// never interrupts someone walking straight back to the lift.
function reachLunch(f) {
  // The boardroom no longer connects directly to the lunch table.
  f.walk(206, 's');
  assert(f.m.office.byLift);
  f.walk(45, 'd');
  f.walk(106, 's');
  assert.equal(f.m.label, 'Cafeteria');
  f.use('Get lunch', 66);
  assert(f.m.lunch.carrying);
  f.walk(31, 'd');
  assert.equal(f.m.action, 'Join table');
  f.use('Join table', 39);
  assert(!f.m.people.open && !f.m.clock.canJoin && !f.m.switchStory(1));
}
// The lift and the former dining bay are no longer entrances to the cafe.
{
  const f = setup({ reduced: true });
  f.walk(50, 's');
  assert(f.m.office.byLift && !f.m.lunch.here);
  f.walk(45, 'd');
  f.walk(106, 's');
  assert.equal(f.m.action, 'Get lunch');
  f.reload();
  assert.equal(f.m.action, 'Get lunch');
}
{
  const f = setup();
  f.m.office.cleared = true;
  f.walk(166, 'w');
  f.walk(75, 'a');
  const oldBay = { x: f.m.office.p.x, z: f.m.office.p.z };
  assert(oldBay.x < -4.18 && oldBay.z > 32.3);
  f.reload();
  assert(!f.m.lunch.here && !f.m.lunch.available);
  assert.equal(f.m.office.p.x, oldBay.x);
  f.walk(75, 'd');
  reachLunch(f);
  f.use('Pass samosa', 39);
  f.m.save();
  const store = f.m.storage;
  const old = JSON.parse(store.getItem(CITY_SAVE));
  old.room = oldBay;
  store.setItem(CITY_SAVE, JSON.stringify(old));
  const restored = new City(store);
  assert.equal(restored.lunch.given, 1);
  assert.equal(restored.action, 'Join table');
}
for (const site of towers) {
  const f = setup({ site });
  f.m.office.cleared = true;
  f.walk(166, 'w');
  assert(f.m.office.atSeat);
  reachLunch(f);
  const pair = f.m.lunch.group(),
    before = pair.map((p) => p.trust);
  f.step(6, 'd');
  f.use('Pass samosa', 39);
  assert.equal(f.m.lunch.given, 2);
  assert.equal(pair[1].trust, before[1] + 1);
  f.use('Pass samosa', 40);
  assert(f.m.lunch.done && f.m.lunch.line);
  assert.equal(pair[0].trust, before[0] + 1);
  f.use('Stand up', 33);
  f.walk(31, 'a');
  f.walk(111, 'w');
  f.walk(45, 'a');
  f.walk(18, 's');
  assert(f.m.office.byLift, site.building);
}
{
  const f = setup();
  f.m.office.cleared = true;
  f.walk(166, 'w');
  f.use('Sit down', 22);
  f.m.story.respond(0);
  assert(f.m.lunch.brief.opening);
  reachLunch(f);
  f.use('Pass samosa', 39);
  const a = f.m.lunch.group()[0];
  f.reload();
  assert.equal(f.m.lunch.given, 1);
  assert(f.m.lunch.carrying && !f.m.lunch.active);
  f.use('Join table', 37);
  f.use('Pass samosa', 37);
  assert.equal(f.m.people.roster.get(a.id).trust, a.trust);
  assert.match(f.m.lunch.line.text, /Byte/);
  f.reload();
  assert(f.m.lunch.done && !f.m.lunch.available);
  f.m.clock.advance(1100);
  assert(f.m.clock.sleep());
  assert.equal(f.m.lunch.given, 0);
}
{
  const f = setup();
  const m = f.m;
  m.office.cleared = true;
  assert(m.people.alliances.reply(0));
  const file = m.plots.here;
  f.walk(166, 'w');
  f.use('Sit down', 18);
  m.leaveSeat(false);
  reachLunch(f);
  f.use('Pass samosa', 39);
  f.use('Pass samosa', 39);
  assert.equal(file.heard, true);
  assert.equal(file.mask, 0);
  assert(!file.exposed);
  for (const id of file.ids) assert(m.lunch.line.text.includes(m.people.roster.get(id).first));
  f.reload();
  assert(f.m.plots.here.heard);
}
// A pre-update save left where the chair now stands is moved into the aisle.
{
  const saved = JSON.stringify({ inside: 0, up: true, room: { x: -5.4, z: 17.63 }, clock: { today: {} } });
  const m = new City({ getItem: (k) => (k === CITY_SAVE ? saved : null) });
  assert(m.office.upper && m.office.p.x === 0);
  assert.equal(m.desk.rows, 0);
}
console.log(
  'All twelve floors, cubicle, coffee, live presentations, credit, lunch, gossip and recovery passed.',
);
