import assert from 'node:assert/strict';
import { OfficeDay } from './dist/office-day.mjs';
import { makeReport } from './dist/survival-card.mjs';
import { careerFacts } from './dist/first-shift.mjs';
import { start, reload, review } from './tenure-fixtures.mjs';

// Each run visits the same ten themes in a different order. The view
// never rolls a different gag when a player resumes mid-commute.
const orders = new Set();
for (let seed = 0; seed < 6; seed++) {
  const clock = { day: 1, city: { firstShift: { state: { seed } } } };
  const day = new OfficeDay(clock);
  assert(!day.running);
  let prior = 'mail';
  for (let block = 0; block < 6; block++) {
    const gags = new Set(),
      props = new Set();
    for (let n = 0; n < 10; n++) {
      clock.day++;
      const { theme } = day;
      assert.notEqual(theme.prop, prior);
      prior = theme.prop;
      props.add(prior);
      gags.add(day.breakfast);
      assert.equal(new OfficeDay(clock, day.snapshot()).theme, theme);
      assert.deepEqual(day.rumour('lobby', 0), theme.chat);
      assert.equal(day.rumour('lobby', 1), undefined);
    }
    assert.equal(gags.size, 10);
    assert.equal(props.size, 4);
    if (!block) orders.add([...gags].join('|'));
  }
}
assert.equal(orders.size, 6);

for (const [night, expected] of [
  ['dance', 'party'],
  ['dinner', 'dinner'],
  ['party', 'party'],
  ['cocktail', 'tired'],
]) {
  const m = start();
  m.enter(m.clock.site);
  m.clock.advance(1080);
  m.clock.outing(night);
  if (night === 'cocktail') m.clock.outing(night);
  assert(m.clock.sleep());
  const next = reload(m).clock;
  assert.equal(next.today.context, expected);
  assert.equal(next.today.incident, null);
  assert.equal(next.today.held, 0);
  assert(next.today.lift && next.today.breakfast);
  assert.equal(next.today.report, makeReport('', null, careerFacts(next.city)).quote);
}

// A ticket after stand-up must not rewrite the morning minutes.
{
  const m = start(true, { clock: { day: 2, now: 510 } });
  assert(m.clock.commute());
  assert.equal(m.clock.today.route, 'shuttle');
  m.enter(m.clock.site);
  assert.match(m.events.at(-1)[1], /shuttle runs/);
  m.clock.advance(540);
  const first = m.clock.today.line(0);
  assert.match(m.events.at(-1)[1], /^Team stand-up/);
  assert(m.events.at(-1)[1].includes(first));
  m.clock.today.incident = 'stop';
  assert(m.clock.attend(1));
  const after = reload(m).clock;
  assert.equal(after.today.line(0), first);
  assert.match(after.today.line(1), /claim form/);
  assert.match(after.today.rumour('desk', 1)[0], /ticket/);
}

for (const follow of [false, true]) {
  let m = start();
  const host = m.clock.host(0),
    trust = host.trust;
  m.clock.advance(532);
  m.patrol.book('Caught fleeing', true);
  m = reload(m);
  const c = m.clock;
  assert.equal(c.missed, 1);
  assert.equal(c.penalty, 1);
  assert.equal(c.today.held, 1);
  assert.equal(c.custody, 1);
  assert.equal(c.host(0).trust, trust - 1);
  assert.match(c.today.rumour('lobby', 0)[0], /cover/);
  assert.match(c.today.report, /police/);
  m.enter(c.site);
  assert.match(m.events.at(-1)[1], /precinct called/);
  if (follow) {
    assert(c.followUp());
    assert(!c.followUp());
    assert.equal(c.host(0).trust, trust);
    assert.match(c.today.line(0), /Notes delivered/);
    assert.match(c.today.rumour('lobby', 0)[0], /notes/);
  }
  assert.equal(c.penalty, follow ? 0 : 1);
  c.advance(1080);
  assert(c.sleep());
  m = reload(m);
  assert.equal(m.clock.today.held, 0);
  assert.equal(m.clock.today.incident, null);
  assert.equal(m.clock.custody, follow ? 2 : 1);
  m.clock.report = false;
  m.routine.done = 7;
  const signed = review(m, 0, [2, 3, 0], 1, 1, [0, 1, 2, 3]);
  assert.equal(signed.custody, follow ? 2 : 1);
  assert.equal(signed.absences, follow ? 0 : 1);
  assert.equal(m.clock.custody, 0);
  assert.deepEqual(reload(m).tenure.final, signed);
}

{
  const m = start();
  m.clock.advance(585);
  m.patrol.book('Street fight');
  assert.equal(m.clock.today.held, 0, 'An earlier absence was not caused by custody');
  assert.equal(m.clock.custody, 0);
  assert.equal(m.clock.today.line(0), '');
  assert.doesNotMatch(m.clock.today.greeting, /precinct called/);
}
console.log('Daily comedy, commute, meeting notes, custody and signed review checks passed.');
