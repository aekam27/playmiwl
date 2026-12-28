import { finishTransfer } from './ride-test-helpers.mjs';
import assert from 'node:assert/strict';
import { City, CITY_SAVE } from './dist/roam.mjs';
import { careerFacts } from './dist/first-shift.mjs';
import { makeReport } from './dist/survival-card.mjs';

const base = 'https://playmiwl.com/';
function run(proof, pip, fast, ride = 'car') {
  const data = new Map();
  const store = { getItem: (key) => data.get(key), setItem: (key, val) => data.set(key, val) };
  let m = new City(store);
  const report = () => makeReport(base, null, careerFacts(m));
  const reload = () => {
    m.save();
    const p = { x: m.p.x, z: m.p.z };
    m = new City(store);
    assert.equal(m.firstShift.startCity(), false);
    assert.ok(Math.hypot(p.x - m.p.x, p.z - m.p.z) < 0.06);
    assert.equal(m.firstShift.state.code, '');
    assert.equal(m.firstShift.due, false);
  };
  const step = (ticks, keys = '') => {
    for (let i = 0; i < 2 * ticks; i++) {
      m.step(1 / 120, {
        forward: +keys.includes('w') - keys.includes('s'),
        side: +keys.includes('d') - keys.includes('a'),
        action: !i && keys.includes('e'),
        boost: keys.includes(' '),
      });
      assert(!m.events.some(([e]) => e === 'inspectFirstDay'));
      m.events.length = 0;
    }
  };
  assert(m.firstShift.startCity());
  assert(m.atHome && m.routine.inBed && m.routine.opening && !m.ride);
  assert.equal(m.routine.closedEyes, 1);
  assert.equal(m.routine.done, 0);
  assert.equal(m.action, 'Get up');
  assert.equal(report().portrait, 'graduate');
  step(1000);
  assert(m.routine.inBed && !m.routine.busy);
  assert.equal(m.clock.now, 450);
  // Steer through the flat using the same axes as the touch stick. Each
  // station requires a fresh interaction, even when the player waits.
  step(125, 'e');
  for (const [kind, frames, dir, done] of [
    ['wash', 33, 'd', 1],
    ['dress', 48, 'd', 3],
    ['eat', 47, 's', 7],
  ]) {
    assert.equal(m.routine.next, kind);
    assert(!m.routine.busy);
    step(frames, dir);
    step(10);
    const before = m.clock.now;
    step(1, 'e');
    assert(m.routine.walk?.align);
    for (let n = 0; n < 200 && m.routine.busy; n++) step(1);
    assert.equal(m.routine.done, done);
    assert(Math.abs(m.clock.now - before - (kind === 'dress' ? 5 : 8)) < 0.05);
    step(60);
  }
  assert.equal(m.action, 'Head out');
  assert(m.atHome && !m.ride);
  step(51, 'a');
  step(10);
  step(70, 's');
  step(10);
  assert.equal(m.routine.next, 'driveway');
  assert.equal(m.routine.opening, false);
  const bike = ride === 'bike';
  step(bike ? 82 : 118, 'd');
  step(10);
  step(bike ? 42 : 20, 'w');
  step(12);
  assert(m.routine.driveway && !m.ride);
  assert.equal(m.near, m[ride]);
  step(88, 'e');
  finishTransfer(m);
  assert.equal(m.ride, m[ride]);
  assert(m.routine.active && m.pin === m.shuttle.site);
  assert.equal(m.firstShift.grab(), false);
  assert.equal(m.clock.report, false);
  assert(!m.firstShift.active);
  assert.equal(m.firstShift.bonus, 0);
  assert.equal(report().finished, false);
  assert.match(report().line, /in progress/);
  reload();
  assert(m.ride === m[ride] && m.routine.active);
  step(90);
  step(241, 'w');
  assert(m.routine.arrival);
  step(71, 'e');
  finishTransfer(m);
  for (let i = 0; i < 380 && (!m.office || m.office.p.z < 2.7); i++) step(1, 'w');
  step(6);
  assert.equal(m.office.site, m.shuttle.site);
  assert(m.plots.sofa?.[1]?.shift);
  const ally = m.firstShift.street.ally;
  const friend = () => m.people.roster.get(ally);
  const balance = m.wallet.balance;
  if (proof) {
    step(33, 'd');
    step(8);
    assert.equal(m.action, 'Grab slide');
    step(45, 'e');
    assert.equal(m.firstShift.grab(), false);
    assert.equal(m.firstShift.bonus, 0);
    assert.equal(m.firstShift.witness, friend());
    const trust = friend().trust;
    reload();
    assert.equal(friend().trust, trust);
    assert.equal(m.firstShift.grab(), false);
    assert.equal(m.wallet.balance, balance);
    step(33, 'a');
  }
  step(65, 'w');
  step(9);
  assert(m.office.byLift);
  step(240, 'e');
  assert(m.office.upper);
  step(91, 'w');
  step(4, 'we');
  step(91, 'w');
  step(7);
  assert(m.office.atSeat);
  step(45, 'e');
  assert.equal(m.story.dialogue.options.length, 2);
  assert(m.firstShift.street.reviewed);
  assert.equal(m.firstShift.bonus, proof ? 1500 : 0);
  const paid = m.wallet.balance;
  assert.equal(paid, balance + (proof ? 1500 : 0));
  reload();
  step(10);
  assert.equal(m.wallet.balance, paid);
  assert.equal(m.firstShift.street.proof, proof);
  assert.equal(report().stats[0][1], proof ? 'Miwl' : 'Vesper');
  assert.equal(report().portrait, proof ? 'presenter' : 'swamped');
  m.story.respond(pip);
  assert.equal(m.story.stage.need, pip === 0 ? 1 : 2);
  step(29);
  step(203, 's');
  step(9);
  step(239, 'e');
  step(113, 's');
  step(7);
  step(29, 'as');
  step(10);
  step(65, 'e');
  finishTransfer(m);
  assert(m.story.ready);
  step(60, fast ? 'w ' : 'w');
  assert(m.story.race);
  for (let i = 0; i < 2000 && m.story.race; i++) {
    const race = m.story.race;
    const dir = race.markers[race.next]?.side === 1 ? 'd' : 'a';
    step(1, (fast ? 'w ' : 'w') + dir);
  }
  step(36);
  finishTransfer(m);
  assert.equal(m.mode, 'walk');
  const record = m.shuttle.week.records[0];
  assert.equal(record.hits, 3);
  assert.equal(record.first, fast);
  const result = report();
  assert(result.finished);
  assert.equal(result.portrait, !proof ? 'swamped' : fast ? 'champion' : 'presenter');
  assert.equal(result.url, base + '#city/invite');
  assert(result.text.includes(record.seconds.toFixed(2)));
  assert(!result.text.includes('overtime'));
  assert.equal(result.stats[3][1], pip === 0 ? 'Protected' : 'Named');
  reload();
  assert.deepEqual(report(), result);
  assert.equal(m.firstShift.state.code, '');
  assert.equal(JSON.parse(store.getItem(CITY_SAVE)).firstShift.street.reviewed, true);
  return result;
}
const a = run(true, 0, true),
  b = run(false, 1, false, 'bike'),
  c = run(true, 1, false, 'bike');
assert.equal(new Set([a.title, b.title, c.title]).size, 3);
assert.equal(new Set([a.quote, b.quote, c.quote]).size, 3);

// Assisted walks are optional. Reloading during an action leaves it up to
// the player to restart it, without a duplicate charge or automatic ride.
for (const reduced of [true, false]) {
  const data = new Map();
  const store = { getItem: (key) => data.get(key), setItem: (key, v) => data.set(key, v) };
  let m = new City(store, { reduced });
  m.firstShift.startCity();
  const wait = () => {
    for (let k = 0; k < 1200 && (m.routine.busy || m.transition); k++) m.step(1 / 120);
    assert(!m.routine.busy && !m.transition);
  };
  for (const stage of ['wake', 'eat', 'wash', 'dress']) {
    assert(m.routine.start(stage));
    for (let i = 0; i < 400 && m.routine.walk; i++) m.step(1 / 120);
    assert.equal(m.routine.motion?.kind, stage);
    const done = m.routine.done;
    m.save();
    m = new City(store, { reduced });
    assert.equal(m.firstShift.startCity(), false);
    assert(m.routine.opening && !m.routine.busy);
    assert.equal(m.routine.done, done);
    assert.equal(m.routine.next, stage);
    assert(m.routine.start());
    wait();
    if (stage !== 'wake') assert(!m.routine.start(stage));
  }
  assert.equal(m.routine.done, 7);
  assert.equal(Math.floor(m.clock.now), 471);
  assert(!m.routine.takeRide('car'));
  assert(m.routine.start('leave'));
  wait();
  m = new City(store, { reduced });
  assert(m.routine.driveway && !m.ride && m.routine.active);
  assert(m.routine.takeRide('bike'));
  m.step(1 / 120, { side: 1 });
  assert(!m.routine.busy && !m.ride);
  const chosen = reduced ? 'car' : 'bike';
  assert(m.routine.takeRide(chosen));
  wait();
  assert(m.ride === m[chosen] && m.routine.active && m.pin === m.shuttle.site);
}

// A player who left during the old desk sequence keeps their position,
// clock and saved answers, including trust already earned.
{
  const data = new Map();
  const store = { getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) };
  const old = new City(store);
  old.routine.firstMorning();
  old.firstShift.choose(0);
  old.firstShift.choose(0);
  old.save();
  const m = new City(store);
  const pos = { ...m.p },
    now = m.clock.now,
    balance = m.wallet.balance;
  assert.equal(m.firstShift.startCity(), false);
  assert.equal(m.firstShift.active, false);
  assert.deepEqual(m.p, pos);
  assert.equal(m.clock.now, now);
  assert.equal(m.wallet.balance, balance);
  assert.equal(m.firstShift.state.code, '00');
  assert.equal(new City(store).firstShift.state.code, '00');
}
console.log(
  'Interactive morning, car and bike commutes, slide recovery and bypass, paid meeting, race outcomes, reloads and reports passed.',
);
