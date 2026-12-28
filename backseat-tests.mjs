import assert from 'node:assert/strict';
import { City, CITY_SAVE, towers } from './dist/roam.mjs';
import { exchanges } from './dist/backseat-lines.mjs';

const pair = [11, 0];
function game(data) {
  const storage = new Map([[CITY_SAVE, JSON.stringify(data)]]);
  return new City({ getItem: (k) => storage.get(k), setItem: (k, v) => storage.set(k, v) });
}
function ride(ids = pair, stage = 'office', day = 1, save) {
  const car = { x: 15.42, z: -8.92, yaw: -1.43 };
  return game({
    ...save,
    inside: null,
    mode: 'car',
    car,
    pos: { ...car, y: 0 },
    clock: { now: ['office', 'pickup'].includes(stage) ? 485 : 1200, locked: 0, day },
    people: save?.people ?? { records: ids.map((id) => ({ id, met: true, assigned: true, trust: 0 })) },
    pool: {
      day,
      trip: { ids, index: 0, stage, site: 0, venue: ['office', 'pickup'].includes(stage) ? null : 14 },
    },
  });
}
function save(m) {
  m.save();
  return JSON.parse(m.storage.getItem(CITY_SAVE));
}
function tick(m, n = 4) {
  for (let i = 0; i < n * 120; i++) m.step(1 / 120, {});
}
function stop(m) {
  const b = m.pool.bay;
  Object.assign(m.car, { x: b.x, z: b.z, yaw: 0 });
  Object.assign(m.p, { x: b.x, z: b.z, y: 0, vx: 0, vz: 0 });
  m.speed = m.yaw = 0;
  assert(m.pool.stop());
  assert.equal(m.rideTalk.backseat.current, null);
  tick(m);
}
const trust = (m, ids = pair) => ids.map((id) => m.people.roster.get(id).trust);

// Both passengers must be seated. A conversation can be ignored, paused,
// replayed and swapped for a private question without making a decision.
{
  const m = ride(pair, 'pickup');
  const talk = m.rideTalk,
    b = talk.backseat;
  assert.equal(talk.conversation, null);
  assert(!b.answer(0));
  stop(m);
  assert(!b.current);
  assert.equal(talk.conversation.p.id, 11);
  stop(m);
  assert.equal(talk.conversation.topic, 'demo');
  assert.match(talk.conversation.line, /Rue/);
  assert.equal(talk.conversation.p.id, 11);
  const now = m.clock.now;
  talk.focus = true;
  tick(m, 7);
  assert(b.tick(7, false));
  assert.equal(talk.conversation.p.id, 0);
  assert.match(talk.conversation.line, /Ren/);
  assert(!b.tick(6, true));
  assert(b.tick(1, false));
  assert.match(talk.conversation.line, /Miwl/);
  assert.equal(m.clock.now, now);
  b.listen(1);
  assert.equal(talk.conversation.p.id, 0);
  b.active.solo = true;
  assert.equal(talk.conversation.topic, 'slides');
  assert(!b.answer(1));
  assert(talk.next());
  assert.equal(talk.conversation.topic, 'overtime');
  b.active.solo = false;
  for (const bad of [3, -1, 0.5, null, '1', undefined]) assert(!b.answer(bad));
  b.tick(22, false);
  b.tick(22, false);
  assert.deepEqual(trust(m), [0, 0]);
  assert.equal(b.history.length, 0);
  talk.focus = false;
  m.pool.cancel();
  assert(!talk.conversation);
  assert(!b.answer(1));
}
assert.equal(ride([0]).rideTalk.backseat.current, null);
assert.equal(ride([0]).rideTalk.conversation.topic, 'overtime');

// All three choices have different dialogue, standings, meeting scenes and
// office gossip. The separate on-time bonus is awarded at the office stop.
for (const [choice, changes, line] of [
  [0, [1, -2], /refuses to brief/],
  [1, [-2, 1], /complaint to Vesper/],
  [2, [0, 0], /split the applause/],
]) {
  let m = ride(),
    b = m.rideTalk.backseat;
  const scene = m.rideTalk.conversation;
  assert.match(scene.options[0], /Ren/);
  assert.match(scene.options[1], /Rue/);
  assert.match(scene.options[2], /silent/);
  assert(b.answer(choice));
  assert(!b.answer(choice));
  assert.equal(b.active.lines.length, 2);
  assert.deepEqual(trust(m), changes);
  assert.equal(b.bond([0, 11]), choice === 2 ? 1 : -1);
  assert.equal(b.bond([0, 16]), 0);
  m = game(save(m));
  b = m.rideTalk.backseat;
  assert(!b.current);
  assert(!b.answer(choice));
  assert.deepEqual(trust(m), changes);
  stop(m);
  assert.deepEqual(
    trust(m),
    changes.map((t) => t + 1),
  );
  assert.equal(m.people.friend?.id, choice === 2 ? undefined : pair[choice]);
  m.enter(towers[1]);
  assert.equal(b.history[0].filed, null);
  m.enter(towers[0]);
  const host = m.clock.host(0);
  assert.equal(b.history[0].filed, 1);
  assert.match(m.rideTalk.atMeeting(host), line);
  assert.match(
    m.people.overheard(host.a, 1, 0),
    choice === 2 ? /talk it out/ : choice ? /backed Rue/ : /backed Ren/,
  );
  assert.match(m.people.overheard(m.clock.host(1).a, 1, 1), choice === 2 ? /chai/ : /separate notes/);
  assert.match(b.recall(11), choice === 0 ? /backing me/ : choice === 1 ? /stung/ : /work that out/);
  assert.equal(m.rideTalk.news.groups.length, 1);
  const previous = save(m);
  m = game(previous);
  m.rideTalk.arrive();
  assert.deepEqual(m.rideTalk.snapshot(), previous.rideTalk);
  assert.deepEqual(m.people.snapshot(), previous.people);
  assert.equal(m.rideTalk.news, undefined);
  m.shuttle.restart();
  assert.equal(m.rideTalk.backseat.history.length, 0);
  assert.equal(m.rideTalk.backseat.pairs.size, 0);
}

// Even when people switch seats, the original winner offers the apology.
// A second split makes rivals. The next check-in costs one point with
// the lead, exactly once. An evening repair can heal the same relationship.
{
  let m = ride();
  m.rideTalk.backseat.answer(1);
  stop(m);
  m.enter(towers[0]);
  const morning = save(m);
  m = ride(pair, 'out', 1, morning);
  let b = m.rideTalk.backseat;
  assert.equal(b.current.topic, 'patch');
  assert.equal(b.current.p.id, 0);
  assert.match(b.current.line, /Ren.*sorry/);
  assert(b.answer(0));
  assert.equal(b.bond(pair), -2);
  assert.equal(m.people.gossip?.id, 11);
  assert(m.review.peers.critics.includes(11));
  const night = save(m);
  m = ride([0, 11], 'out', 1, night);
  assert(!m.rideTalk.backseat.answer(0));
  m.pool.cancel();
  m.mode = 'walk';
  assert(m.clock.sleep());
  m = game(save(m));
  assert.equal(m.clock.day, 2);
  assert.equal(m.rideTalk.backseat.latest(0).filed, null);
  m.enter(m.clock.site);
  assert.equal(m.clock.host(1).trust, -1);
  assert.match(m.rideTalk.atMeeting(m.clock.host(1)), /conflicting reports/);
  m = game(save(m));
  assert.equal(m.clock.host(1).trust, -1);
  m = ride([0, 11], 'out', 1, morning);
  b = m.rideTalk.backseat;
  assert(b.answer(2));
  assert.equal(b.bond(pair), 1);
  m = ride(pair, 'drop', 1, save(m));
  b = m.rideTalk.backseat;
  assert.equal(b.current.topic, 'karaoke');
  assert(b.answer(1));
  assert.equal(b.bond(pair), 2);
  m = ride([0, 11], 'office', 2, save(m));
  b = m.rideTalk.backseat;
  assert.equal(b.current.topic, 'buddy');
  stop(m);
  m.enter(towers[0]);
  assert.equal(m.clock.host(1).trust, 1);
  assert.match(m.rideTalk.atMeeting(m.clock.host(1)), /joint plan/);
  m = game(save(m));
  assert.equal(m.clock.host(1).trust, 1);
}
// One rider getting out ends the joint exchange, even mid-line.
{
  const m = ride(pair, 'drop');
  assert(m.rideTalk.conversation.group);
  stop(m);
  assert(!m.rideTalk.backseat.current);
  assert(!m.rideTalk.backseat.answer(2));
  assert.equal(m.rideTalk.conversation.p.id, 0);
}

// Solo and joint testimony coexist. Neither participant is asked to assess
// their own report. Malformed saves cannot replay a vote.
{
  let m = ride([15, 16]);
  const b = m.rideTalk.backseat;
  assert(b.answer(1));
  assert(m.rideTalk.answer(0));
  stop(m);
  m.enter(towers[0]);
  assert.equal(b.history[0].effect, 0);
  assert.match(m.rideTalk.atMeeting(m.clock.host(0)), /Pip/);
  assert(m.rideTalk.atMeeting(m.clock.host(1)));
  const memory = save(m),
    data = memory.rideTalk.backseat;
  const r = data.history[0];
  data.history = [
    null,
    {},
    { ...r, topic: '__proto__' },
    { ...r, day: 2 },
    { ...r, ids: [15, 15] },
    { ...r, changes: [100, 2] },
    r,
    r,
  ];
  data.pairs.push(null, { ids: [42, 42], bond: -3 }, { ids: [15, 16], bond: 200 });
  m = game(memory);
  assert.deepEqual(m.rideTalk.backseat.history, [r]);
  assert.equal(m.rideTalk.backseat.pairs.size, 1);
}
// A close pair can disagree and still be allies. Their split reports
// should never earn a joint credit. At the lower limit, rivals still object.
for (const score of [3, -3]) {
  const m = ride(pair, 'office', 1, { rideTalk: { backseat: { pairs: [{ ids: pair, bond: score }] } } });
  const b = m.rideTalk.backseat;
  // Resolve the friendship scene first if these two haven't seen it.
  if (b.current.topic === 'buddy') {
    b.answer(1);
    const next = ride(pair, 'office', 2, save(m));
    const again = next.rideTalk.backseat;
    assert.equal(again.current.topic, 'rota');
    again.answer(0);
    stop(next);
    next.enter(towers[0]);
    assert.equal(again.history.at(-1).effect, 0);
    assert.equal(again.bond(pair), 2);
  } else {
    b.answer(0);
    assert(b.divided(b.history[0]));
    stop(m);
    m.enter(towers[0]);
    assert.equal(b.history[0].effect, -1);
  }
}
for (const build of Object.values(exchanges)) {
  const s = build('A', 'B');
  assert.equal(s.lines.length, 3);
  assert.equal(s.sides.length, 2);
  for (const i of [0, 1, 2]) {
    assert.equal(s.replies[i].length, 2);
    assert(s.office[i]);
  }
}
console.log(
  'Backseat conversations, both sides, silence, reconciliation, witnesses, shift leads and reloads passed.',
);
