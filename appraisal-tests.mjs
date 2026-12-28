import assert from 'node:assert/strict';
import { City, CITY_SAVE, towers } from './dist/roam.mjs';
import { APPRAISAL } from './dist/appraisal.mjs';
import { OFFICE_SAVE } from './dist/office.mjs';

const memory = new Map();
const store = { getItem: (k) => memory.get(k), setItem: (k, v) => memory.set(k, v) };
const reload = (m) => {
  m.save();
  return new City(store);
};
function legacy({
  scan = 1,
  credit = 0,
  fix = 0,
  demo = 0,
  mistakes = 0,
  trust = [],
  mask = 7,
  extra = {},
} = {}) {
  memory.clear();
  if (mask & 1)
    store.setItem(
      OFFICE_SAVE,
      JSON.stringify({
        day: 4,
        page: 'won',
        answers: [0, 1, credit, 0, 0],
        records: [{ seconds: 20, first: true, hits: scan }],
      }),
    );
  const tech = (id, ending) =>
    mask & id ? { phase: 4, ending, first: 0, played: 1 << ending, mistakes } : null;
  store.setItem(
    CITY_SAVE,
    JSON.stringify({
      cases: [tech(2, fix), tech(4, demo)],
      people: { records: trust.map((trust, i) => ({ id: 11 + i, trust, first: 0, last: 0, beat: 39 })) },
      ...extra,
    }),
  );
  return new City(store);
}
function sit(m) {
  if (!m.office) m.enter(m.review.site);
  const r = m.office;
  r.upper = r.cleared = true;
  r.height = 1;
  Object.assign(r.p, { x: 0, z: 34 });
  m.step(1 / 120, { action: true });
  assert.equal(m.story, m.review);
  assert(m.story.dialogue);
}
function start(props) {
  const m = legacy(props);
  assert(m.switchStory(APPRAISAL));
  assert.equal(m.destination, towers[9]);
  sit(m);
  return m;
}
function resolve(props, exhibit = 0, reply = 0) {
  let m = start(props);
  assert.equal(m.review.talk.actor, 'bramble');
  m.story.respond(exhibit);
  assert.equal(m.review.talk.actor, 'vesper');
  m = reload(m);
  assert.equal(m.review.exhibit, exhibit);
  assert.equal(m.story.dialogue.options.length, 2);
  m.story.respond(reply);
  const verdict = m.review.result;
  assert.equal(m.destination, null);
  assert.equal(m.story.dialogue.options.length, 0);
  assert.equal(verdict.votes.length, 3);
  assert.equal(verdict.total, verdict.votes.filter((v) => v.yes).length);
  assert.equal(verdict.winner, verdict.total >= 2 ? 'Miwl' : 'Vesper');
  m.story.respond(1 - reply);
  assert.deepEqual(reload(m).review.result, verdict);
  return m;
}
// A delayed review must remember why a colleague covered and whether
// Miwl followed up. Filing that context must never change a vote.
{
  const totals = [0, 1, 2].map((custody) => {
    const m = resolve({ extra: { clock: { day: 3, now: 463, custody } } });
    assert.equal(m.clock.custody, 0);
    assert.equal(m.review.record.custody, custody);
    m.clock.custody = 1;
    const result = reload(m).review.result;
    const reason = result.votes[2].reason;
    if (custody === 0) assert.doesNotMatch(reason, /custody/);
    else assert.match(reason, custody === 1 ? /Host covered during custody/ : /Caught up after custody/);
    return result.total;
  });
  assert.equal(new Set(totals).size, 1);
}
// All permutations, including pre-appraisal saves with no new fields.
for (let mask = 0; mask <= 7; mask++) {
  const m = legacy({ mask });
  assert.equal(m.review.count, [1, 2, 4].filter((bit) => bit & mask).length);
  assert.equal(m.review.next.id, mask === 7 ? APPRAISAL : [1, 2, 4].findIndex((bit) => !(bit & mask)));
  assert.equal(m.switchStory(APPRAISAL), mask === 7);
  if (mask !== 7) {
    const bad = legacy({
      mask,
      extra: { activeStory: APPRAISAL, review: { reply: 1, exhibit: 0, friends: [], critics: [] } },
    });
    assert.equal(bad.activeStory, 0);
    assert.equal(bad.review.result, null);
  }
}
assert(!legacy({ extra: { review: { reply: 1, exhibit: 0, friends: [11], critics: [11] } } }).review.done);
assert(!legacy({ extra: { review: { reply: 0, exhibit: 0, friends: [1000], critics: [] } } }).review.done);
assert(!legacy({ extra: { review: { reply: 1, exhibit: 98, friends: [], critics: [] } } }).review.done);
{
  const m = legacy();
  m.startJob(towers[0]);
  assert(!m.switchStory(APPRAISAL));
  m.job = null;
  assert(m.switchStory(APPRAISAL));
  m.review.respond(1);
  assert.equal(m.review.exhibit, null);
  m.enter(towers[0]);
  m.office.seated = true;
  assert.equal(m.review.dialogue, null);
  assert.equal(m.review.coworker(m.office), towers[0].tip);
  assert(!m.review.minutes);
  assert(m.switchStory(2));
}
// Same work and answers. The leaked thread flips the Engineering ballot
// and a critic cancels an endorsement. Calling out Byte restores it.
{
  const close = resolve({ trust: [-3] });
  assert.equal(close.review.result.winner, 'Vesper');
  assert.match(close.review.result.votes[1].reason, /Ren Day/);
  assert.equal(resolve({}).review.result.winner, 'Miwl');
  assert.equal(resolve({ trust: [-3] }, 0, 1).review.result.winner, 'Miwl');
  assert.equal(resolve({ trust: [3, -3] }, 0, 0).review.result.winner, 'Miwl');
  const saved = close.review.result;
  close.leaveSeat(false);
  const p = close.people.roster.get(11);
  p.trust = 4;
  close.people.rank();
  const back = reload(close);
  assert.equal(back.people.friend.name, 'Ren Day');
  assert.deepEqual(back.review.result, saved);
  const jobs = back.stories.map((s) => s.snapshot());
  back.review.restart();
  assert.deepEqual(
    back.stories.map((s) => s.snapshot()),
    jobs,
  );
  assert.equal(back.review.result, null);
  assert.equal(back.people.friend.trust, 4);
  sit(back);
  back.story.respond(0);
  back.story.respond(0);
  assert.equal(back.review.result.winner, 'Miwl');
}
{
  // Work alone can also change the outcome with the same friends and replies.
  const lost = { scan: 0, credit: 1, fix: 2, demo: 2, mistakes: 1 };
  assert.equal(resolve(lost, 1, 1).review.result.total, 0);
  assert.equal(resolve({ trust: [4] }, 0, 1).review.result.total, 3);
  assert.equal(resolve({ scan: 0 }, 1, 1).review.result.total, 1);
  assert.equal(resolve({ scan: 1 }, 1, 1).review.result.total, 2);
  assert.equal(resolve({ mistakes: 1 }, 0, 1).review.result.winner, 'Miwl');
  assert.equal(resolve({ fix: 2, demo: 2, mistakes: 1 }, 0, 1).review.result.winner, 'Vesper');
  assert.equal(resolve({ credit: 0, fix: 1, demo: 2 }, 0, 0).review.result.winner, 'Miwl');
  assert.equal(resolve({ credit: 1, fix: 1, demo: 2 }, 0, 0).review.result.winner, 'Vesper');
}
// A hallway intervention is optional. CC'ing the panel stops a leak.
// Asking Legal for the signed minutes gives a second way to prove the work.
{
  let m = legacy({ scan: 0, trust: [-3] });
  m.switchStory(APPRAISAL);
  m.enter(towers[9]);
  m.office.upper = true;
  m.office.height = 1;
  m.office.p.z = 17.4;
  for (let n = 0; n < 360; n++) m.step(1 / 120);
  assert(m.life.canAnswer);
  assert(m.life.answer(1));
  assert(!m.review.leak);
  assert(!m.review.proof);
  m.review.coworker(m.office);
  assert(m.review.proof);
  m = reload(m);
  assert.equal(m.review.hall[0], 1);
  assert(m.review.minutes);
  sit(m);
  m.review.respond(1);
  assert(m.switchStory(0));
  assert(m.switchStory(APPRAISAL));
  sit(m);
  m.review.respond(0);
  assert.equal(m.review.result.winner, 'Miwl');
}
for (const id of [0, 1, 2]) {
  let m = resolve({});
  assert(m.switchStory(id));
  m.story.restart();
  m = reload(m);
  assert.equal(m.review.count, 2);
  assert(!m.review.done);
  assert(!m.switchStory(APPRAISAL));
  assert.equal(m.review.next.id, id);
}
console.log(
  'Appraisal eligibility, project evidence, votes, leaks, witnesses, audit, saved verdicts and replays passed.',
);
