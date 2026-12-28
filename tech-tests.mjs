import assert from 'node:assert/strict';
import { City, CITY_SAVE, towers } from './dist/roam.mjs';
import { OFFICE_SAVE } from './dist/office.mjs';

const mem = new Map(),
  store = { getItem: (k) => mem.get(k), setItem: (k, v) => mem.set(k, v) };
const reload = (m) => {
  m.save();
  return new City(store);
};
function sit(m) {
  const b = m.story.site;
  m.enter(b);
  const r = m.office;
  r.upper = true;
  r.height = 1;
  r.cleared = true;
  Object.assign(r.p, { x: 0, z: 34 });
  m.step(1 / 120, { action: true });
  assert(m.story.dialogue);
}
function start(id) {
  mem.clear();
  store.setItem(
    OFFICE_SAVE,
    JSON.stringify({ page: 'choice', day: 2, answers: [0, 1], losses: 2, arrival: 'street' }),
  );
  const m = new City(store);
  assert(m.switchStory(id));
  return m;
}
function lab(m, bad) {
  const s = m.story;
  if (s.demo) {
    s.test(1);
    assert.equal(s.network, 0);
    s.test(0);
    s.test(1);
    s.test(1);
    s.test(0);
    assert.equal(s.network, 4);
    if (bad) s.test(1);
    s.test(0);
  } else {
    if (bad) s.test(2);
    s.test(1);
  }
  assert.equal(s.phase, 2);
  assert.equal(s.mistakes, +bad);
}
for (const id of [1, 2]) {
  let m = start(id);
  const original = store.getItem(OFFICE_SAVE);
  for (const ending of [0, 1, 2]) {
    sit(m);
    assert.equal(m.story.phase, 0);
    m.story.respond(ending === 2 ? 1 : 0);
    assert.equal(m.story.phase, 1);
    sit(m);
    lab(m, ending === 1);
    const c = m.story;
    assert(m.switchStory(0));
    assert.equal(m.story.week.day, 2);
    assert.equal(m.story.week.losses, 2);
    assert(m.switchStory(id));
    assert.equal(m.story, c);
    assert(m.story.stage);
    // The movement test covers the full race and relay routes.
    if (id === 1) {
      assert(!c.resolveRace({ first: false }).passed);
      assert(c.resolveRace({ first: true }).passed);
      c.refresh();
    } else {
      m.office = null;
      m.mode = 'air';
      while (c.nextRing) {
        const { x, y, z } = c.nextRing;
        Object.assign(m.p, { x, y: y - 1, z });
        c.tick();
      }
      assert.equal(c.sent, 6);
      m.mode = 'walk';
    }
    assert.equal(c.phase, 3);
    sit(m);
    m.story.respond(ending === 2 ? 1 : 0);
    assert.equal(m.story.ending, ending);
    assert.equal(m.story.week.page, 'won');
    m = reload(m);
    assert.equal(m.activeStory, id);
    assert.equal(m.story.dialogue.title, m.story.outcome[0]);
    assert.equal(m.story.played, (1 << (ending + 1)) - 1);
    m.leaveSeat(false);
    m.story.restart();
    m = reload(m);
    assert.equal(m.story.phase, 0);
    assert.equal(m.story.played, (1 << (ending + 1)) - 1);
    assert.equal(store.getItem(OFFICE_SAVE), original);
  }
}
{
  let m = start(2);
  sit(m);
  m.story.respond(0);
  sit(m);
  m.story.test(0);
  m.story.test(1);
  assert(m.switchStory(1));
  sit(m);
  m.story.respond(1);
  sit(m);
  m.story.test(2);
  m = reload(m);
  assert.equal(m.story.mistakes, 1);
  assert(m.switchStory(2));
  assert.equal(m.story.network, 2);
  assert.match(m.story.labHint, /No response/);
  sit(m);
  m.story.test(1);
  assert.match(m.story.labHint, /Reconnect/);
  m.story.test(0);
  const prompt = m.story.labHint;
  assert.match(prompt, /Which fix/);
  m = reload(m);
  assert.equal(m.story.labHint, prompt);
  m.leaveSeat(false);
  assert(!m.switchStory(88));
  m.startJob(towers[1]);
  assert(!m.switchStory(1));
  m = reload(m);
  assert.equal(m.activeStory, 2);
  assert(m.job);
}
{
  const m = start(1);
  m.enter(towers[0]);
  m.office.upper = true;
  m.office.height = 1;
  m.office.p.z = 17.4;
  for (let n = 0; n < 360; n++) m.step(1 / 120);
  assert(m.life.canAnswer);
  assert(m.life.answer(0));
  assert.equal(m.story.hall[0], 0);
  assert.equal(m.life.answers[0], null);
  for (const [i, slot] of [20, 21].entries()) {
    m.office.p.x = 0;
    m.office.p.z = 20.7;
    const s = m.people;
    assert(s.begin(s.roster.get(slot)));
    for (let k = 0; k < 2; k++) assert(s.answer(i ^ s.exchange.flip));
    s.end();
  }
  assert.equal(m.people.lines(m.people.preview).length, 2);
  sit(m);
  m.story.respond(1);
  assert.deepEqual(m.people.meetings[7], [20, 21]);
  sit(m);
  lab(m, false);
  assert.deepEqual(m.people.meetings[8], [20, 21]);
  assert.equal(m.story.fuelBonus, 1);
  assert(m.story.stage.pace > 1);
  assert(m.switchStory(0));
  assert.equal(m.people.friend.id, 20);
  assert.equal(m.life.perk, null);
}
mem.clear();
store.setItem(CITY_SAVE, JSON.stringify({ activeStory: 2, cases: [null, { phase: 2, first: 1, sent: 6 }] }));
assert.equal(new City(store).story.phase, 3);
console.log(
  'Six technology story endings, saved investigations, shared relationships, story changes and replays passed.',
);
