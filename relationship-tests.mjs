import { finishTransfer } from './ride-test-helpers.mjs';
import assert from 'node:assert/strict';
import { City, CITY_SAVE, towers } from './dist/roam.mjs';
import { OFFICE_SAVE } from './dist/office.mjs';
import { assignment } from './dist/assignments.mjs';
import { standing } from './dist/relationships.mjs';

const memory = new Map();
const storage = { getItem: (k) => memory.get(k), setItem: (k, v) => memory.set(k, v) };
function start(day = 0, page = 'choice', site = day, people) {
  memory.clear();
  storage.setItem(
    OFFICE_SAVE,
    JSON.stringify({ day, page, answers: Array(page === 'choice' ? day : 5).fill(1) }),
  );
  storage.setItem(CITY_SAVE, JSON.stringify({ inside: site, up: true, people }));
  return new City(storage);
}
function reload(m) {
  m.save();
  return new City(storage);
}
function advance(m, n, input = {}) {
  for (let i = 0; i < n; i++) m.step(1 / 120, input);
}
function choose(m, negative) {
  const social = m.people;
  assert.equal(social.exchange.options.length, 2);
  assert(social.answer(social.exchange.flip ^ Number(negative)));
}
function exchange(m, p, bad = false, remote = false) {
  const s = m.people;
  assert(s.begin(p, remote), p.name);
  assert.equal(s.exchange.round, 0);
  assert(!s.answer(-1));
  choose(m, bad);
  assert.equal(s.exchange.round, 1);
  choose(m, bad);
  assert.equal(s.exchange.round, 2);
  assert(!s.answer(0), 'no repeat rewards');
  s.end();
}
function pair(m) {
  const r = m.office;
  Object.assign(r.p, { x: 0, z: 20.7 });
  const [a, b] = [20, 21].map((i) => m.people.roster.get(r.site.id * 32 + i));
  exchange(m, a);
  exchange(m, b, true);
  assert.equal(m.people.friend, a);
  assert.equal(m.people.gossip, b);
  assert.equal(standing(a.trust), 'Friend');
  assert.equal(standing(b.trust), 'Gossip');
  assert.match(m.people.overheard(b.a, 0, 0), /Miwl/);
  return [a.id, b.id];
}
function sit(m) {
  const r = m.office;
  r.cleared = true;
  Object.assign(r.p, { x: 0, z: 33.6 });
  m.step(1 / 120, { action: true });
  assert(m.story.dialogue);
  assert.deepEqual(m.people.nearby(), []);
  assert(!m.people.begin(m.people.friend, true));
}

{
  const m = start();
  const roster = [...m.people.roster.values()];
  assert.equal(new Set(roster.map((p) => p.name)).size, roster.length);
  for (const b of towers) {
    m.enter(b);
    const f = m.life.floors[b.id];
    for (const p of [...f.down, ...f.up]) {
      const r = m.office;
      r.upper = p.area === 'office';
      r.height = +r.upper;
      r.cleared = true;
      const a = p.a;
      // Reach from the aisle, outside each solid cubicle, sofa or desk.
      r.p.x = a.x;
      r.p.z = a.panel
        ? 35.1
        : a.rear
          ? 25.2
          : p.role === 'Reception' || a.seated
            ? 3.6
            : a.desk
              ? 16.72 // Walkable aisle behind Miwl's chair and the coffee counter.
              : r.upper
                ? a.z - 0.82
                : 3.5;
      assert(
        !(r.upper ? r.walls : r.plaza).some(
          (o) => Math.abs(o.x - r.p.x) < o.w / 2 + 0.42 && Math.abs(o.z - r.p.z) < o.d / 2 + 0.42,
        ),
        p.name,
      );
      m.syncInside();
      exchange(m, p, p.id % 2 === 0);
    }
    m.office = null;
    for (const a of m.life.blocks[b.id].all) {
      const p = m.people.roster.get(a.staffId);
      if (a === m.life.blocks[b.id].entry && a.z >= b.z) {
        m.enter(b);
        Object.assign(m.office.p, { x: a.x - b.x, z: a.z - b.z });
        m.syncInside();
      } else Object.assign(m.p, { x: a.x, z: a.z, y: 0 });
      exchange(m, p, true);
      m.office = null;
    }
  }
  assert.equal(m.people.known.size, roster.length);
  const restored = reload(m);
  assert.deepEqual(restored.people.snapshot(), m.people.snapshot());
  assert.equal(restored.people.known.size, roster.length);
  console.log(
    'All ' + roster.length + ' workers across twelve towers can talk and have distinct saved identities.',
  );
}
{
  let m = start();
  const s = m.people;
  assert(!s.nearby().some((p) => p.area !== 'office'));
  assert(!s.begin(s.roster.get(0), true));
  const p = s.roster.get(19);
  Object.assign(m.office.p, { x: -5, z: 16.72 });
  assert(s.begin(p));
  const old = { ...m.office.p };
  choose(m, false);
  advance(m, 45, { forward: 1, action: true });
  assert.equal(m.office.p.z, old.z);
  assert.equal(m.life.bubble, null);
  m = reload(m);
  assert(!m.people.current);
  assert(m.people.begin(m.people.known.get(19), true));
  assert.equal(m.people.exchange.round, 1);
  choose(m, true);
  assert.equal(m.people.current.trust, 0);
  m.people.end();
  assert(!m.people.gossip && !m.people.friend);
  m.office.ride = {};
  assert(!m.people.open);
  m.office = null;
  m.mode = 'air';
  assert(!m.people.open);
}
for (let day = 0; day <= 4; day++) {
  let m = start(day);
  const cast = pair(m);
  sit(m);
  assert.equal(m.people.lines(m.people.preview).length, 2);
  m.story.respond(1);
  assert.deepEqual(m.people.meetings[day], cast);
  for (const p of m.people.known.values()) assert(m.people.reaction(p, m.story.week));
  m = reload(m);
  const s = m.story,
    w = s.week;
  assert.deepEqual(m.people.meetings[day], cast);
  if (day < 2) {
    assert(Math.abs(s.stage.pace - assignment(w).pace - 0.045) < 1e-7);
    m.office = null;
    m.board(s.vehicle);
    finishTransfer(m);
    m.step(1 / 120, { forward: 1 });
    assert.equal(s.race.fuel, 3.4);
    m = reload(m);
    assert.equal(m.story.race.fuel, 3.4);
    assert(!m.people.open);
  } else if (day === 2) {
    s.test(5);
    Object.assign(m.office.p, { x: m.office.dogX, z: 28.4 });
    m.step(1 / 120);
    assert.equal(w.saves, 1);
    assert(m.people.coverUsed);
    assert(m.events.some((e) => e[1]?.includes(m.people.cover.name)));
    Object.assign(m.office.p, { x: 0, z: 25.35 });
    m.step(1 / 120, { action: true });
    assert.equal(w.checkpoint, 2);
    advance(m, 250, { side: 1 });
    assert.equal(w.losses, 1, 'leaked post advances the deadline');
    assert(reload(m).people.coverUsed);
  } else if (day === 3) {
    assert.equal(w.confirmations, 1);
    const q = s.nextRing;
    m.office = null;
    m.mode = 'air';
    Object.assign(m.p, { x: q.x + 3.85, z: q.z, y: q.y - 1 });
    s.tick(1 / 120);
    assert.equal(w.confirmations, 1);
    m.p.x = q.x + 3.1;
    s.tick(1 / 120);
    assert.equal(w.confirmations, 2);
    assert.equal(reload(m).story.week.confirmations, 2);
  } else {
    assert(Math.abs(s.stage.grace - assignment(w).grace - 0.3) < 1e-8);
    assert(!m.people.open);
  }
}
{
  let m = start(4, 'board');
  const ids = pair(m);
  sit(m);
  assert(!m.story.week.ally);
  assert(m.story.dialogue.options[1][1].includes(m.people.friend.name));
  m.story.respond(1);
  m = reload(m);
  assert.equal(m.story.week.page, 'won');
  assert(m.people.spoke);
  assert(m.story.dialogue.detail.includes(m.people.voice.name));
  assert.deepEqual(m.people.meetings[5], ids);
  m.leaveSeat(false);
  m.story.restart();
  m = reload(m);
  assert.equal(m.people.known.size, 0);
  assert(!m.people.spoke && !m.people.friend && !m.people.gossip);
  assert(!m.people.meetings.length);
}
{
  const m = start(5, 'mission', 0);
  pair(m);
  sit(m);
  m.story.respond(0);
  assert(m.people.meetings[6]);
  assert(Math.abs(m.story.stage.pace - assignment(m.story.week).pace - 0.045) < 1e-7);
}
{
  let m = start();
  pair(m);
  sit(m);
  m.story.respond(0);
  const person = m.people.known.get(21);
  assert.equal(person.trust, -1);
  const seen = m.people.lines(0, true);
  assert.equal(seen[1].p.id, 21);
  m.story.complete();
  exchange(m, person, false, true);
  assert.equal(person.trust, 1);
  assert.equal(m.people.lines(0, true)[1].p.id, 21);
  m = reload(m);
  assert.equal(m.people.known.get(21).trust, 1);
  assert(!m.people.gossip);
}
{
  let m = start(4, 'won', 6);
  const ids = pair(m);
  const r = m.office;
  r.cleared = true;
  Object.assign(r.p, { x: 0, z: 33.6 });
  m.step(1 / 120, { action: true });
  assert.equal(m.people.deliveryLines().length, 2);
  m.leaveSeat(true);
  m = reload(m);
  assert(m.job.help && m.job.leak);
  assert.equal(m.people.beat, 8);
  m.office = null;
  const point = m.job.route[0];
  Object.assign(m.p, { x: point.x + 5.5, z: point.z, y: 0 });
  m.checkpoint(1 / 120);
  assert.equal(m.job.next, 1);
  m.job.next = m.job.route.length;
  m.enter(m.job.to);
  assert.equal(m.people.beat, 9);
  exchange(m, m.people.known.get(ids[1]), false, true);
  assert.equal(reload(m).people.known.get(ids[1]).trust, 0);
}
{
  const m = start(0, 'choice', 0, {
    records: [
      null,
      { id: 555, trust: 4 },
      { id: 19, trust: 3, first: -1 },
      { id: 20, trust: 200, first: 1, last: null, beat: 0 },
    ],
    meetings: [[555, 777]],
    spoke: true,
  });
  assert.equal(m.people.known.size, 1);
  assert.equal(m.people.known.get(20).trust, 4);
  assert(!m.people.spoke);
  assert(!m.people.lines(0, true).length);
}
console.log(
  'Trust, leaks, support, meeting reactions, repair, week reset, saves and the silent board vote passed.',
);
