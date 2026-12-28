import assert from 'node:assert/strict';
import { ready, start, reload, sit, fill, review } from './tenure-fixtures.mjs';
import { TENURE, ranks } from './dist/tenure.mjs';
import { CAREER } from './dist/career.mjs';
import { APPRAISAL } from './dist/appraisal.mjs';

// Existing saves without recurring reviews keep both the original vote and payroll.
const blocked = ready(true, { activeStory: TENURE, career: { lead: true } });
assert.notEqual(blocked.story, blocked.tenure);
assert(!blocked.switchStory(TENURE));
assert.equal(blocked.tenure.snapshot(), undefined);
let m = start();
const original = m.review.result;
assert.equal(m.story.role, 'Head of Delivery');
assert.equal(m.tenure.weekNo, 1);
assert(!m.tenure.next());
m.tenure.respond(2);
assert.equal(m.tenure.first, null);
sit(m);
m.tenure.respond(6);
assert.equal(m.tenure.chapter, 0);
m.tenure.respond(0);
sit(m);
m.tenure.adjust(3, 1);
m.tenure.adjust(1, -1);
m.tenure.adjust(2, 1);
m.tenure.adjust(2, 1);
m.tenure.submit();
m = reload(m);
assert.deepEqual(m.tenure.days, [0, 0, 1]);
assert.equal(m.tenure.left, 3);
assert.equal(m.tenure.weekNo, 2);
m.tenure.undo();
fill(m.tenure, [2, 1, 1]);
assert.equal(m.tenure.weekNo, 3);
sit(m);
m.tenure.respond(2);
assert.equal(m.tenure.weekNo, 3);
assert.equal(m.destination.id, 4);
sit(m);
m.tenure.respond(1);
assert(m.tenure.done);
const signed = m.tenure.final;
m.tenure.respond(0);
assert.equal(m.tenure.final, signed);
m = reload(m);
assert.equal(m.tenure.role, 'Director');
assert.deepEqual(m.review.result, original);
assert(m.tenure.next());
assert(!m.tenure.next());
assert.equal(m.tenure.weekNo, 4);
assert.equal(m.tenure.reviewNo, 2);
assert.equal(m.tenure.records.length, 1);
assert(m.switchStory(CAREER));
assert(m.switchStory(TENURE));
assert.equal(reload(m).tenure.role, 'Director');

// Trust is a live input right up to the review. Signing freezes who spoke.
function closeCall(trust, plan = [2, 2, 0], help = []) {
  const people = { records: trust.map((trust, i) => ({ id: 11 + i, beat: 38, first: 0, last: 0, trust })) };
  const m = start(true, { people });
  review(m, 0, plan, 1, 1, help);
  return m;
}
assert.equal(closeCall([]).tenure.final.to, 2);
m = closeCall([3]);
assert.equal(m.tenure.final.to, 3);
assert.equal(m.tenure.final.ally, 11);
assert.equal(closeCall([3, -3]).tenure.final.to, 2);
assert.equal(closeCall([3, -3], [2, 2, 0], [3]).tenure.final.to, 3);
assert.equal(closeCall([3, -3], [2, 1, 1]).tenure.final.to, 3);
m.leaveSeat(false);
const p = m.people.known.get(11);
assert(m.people.begin(p, true));
for (let j = 0; j < 2; j++) assert(m.people.answer(m.people.exchange.flip ^ 1));
m.people.end();
assert.equal(m.people.friend, null);
assert.equal(reload(m).tenure.final.ally, 11);

// A weak cycle can be repaired. A second consecutive failure costs the job.
m = start(false);
assert.equal(review(m, 1, [1, 2, 1], 2, 1).to, 0);
assert(m.tenure.final.warning);
m.tenure.next();
m = reload(m);
assert(m.tenure.warning);
assert(review(m, 0, [1, 2, 1], 2, 1).fired);
assert.equal(m.tenure.role, 'Dismissed');
m = reload(m);
assert(m.tenure.next());
assert.equal(m.tenure.role, 'Analyst');
assert.equal(m.tenure.warning, false);
assert.equal(m.tenure.records.length, 2);
assert.equal(review(m, 2, [2, 3, 0], 1, 1, [0, 1, 2]).to, 1);
m = start();
assert.equal(review(m, 1, [1, 2, 1], 2, 1).to, 1);
m.tenure.next();
assert.equal(review(m, 2, [2, 3, 0], 2, 1, [0, 1, 2]).to, 2);
m.tenure.next();
assert.equal(m.tenure.warning, false);
m = start(true);
const scandal = review(m, 2, [2, 1, 1], 0, 1);
assert.equal(scandal.score.risks, 2);
assert(scandal.fired);
assert.equal(reload(m).tenure.final.to, null);
m = start();
const stain = review(m, 2, [2, 3, 0], 2, 1, [0, 1, 2]);
assert.equal(stain.score.risks, 1);
assert.equal(stain.to, 2);
assert(!stain.excellent);

// Reach CEO from both entry grades, carry on after the appointment, and lose it.
for (const promoted of [true, false]) {
  m = start(promoted);
  const titles = new Set();
  for (let i = 0; i < 16; i++) {
    const s = m.tenure;
    const choose = (d) => s.project.weeks[d].options.findIndex((o) => o[0] === 'deliver' || o[0] === 'share');
    const first = choose(0),
      last = choose(2);
    const plan = s.project.weeks[0].options[first][0] === 'share' ? [2, 2, 1] : [2, 3, 0];
    const before = s.rank;
    const result = review(m, first, plan, last, 1, [0, 1, 2, 3]);
    if (before === 6) titles.add(s.title);
    if (!promoted && (i === 4 || i === 5)) {
      assert.equal(result.to, 5);
      assert.equal(result.score.trust, 5);
      assert(!result.excellent);
    } else assert.equal(result.to, Math.min(before + 1, 6), result.title);
    assert.equal(result.decisions.length, 4);
    assert.equal(s.weekNo, (i + 1) * 3);
    m = reload(m);
    assert(m.tenure.next());
    m = reload(m);
    assert.equal(m.tenure.records.length, i + 1);
  }
  assert.equal(m.tenure.role, ranks[6]);
  assert(titles.has('The buyout vote') && titles.has('The executive bonus'));
}
m = start();
for (const [first, days, last] of [
  [0, [2, 3, 0], 1],
  [2, [2, 3, 0], 0],
  [2, [2, 3, 0], 1],
  [0, [2, 2, 1], 2],
]) {
  assert(review(m, first, days, last, 1, [0, 1, 2, 3]).excellent);
  m.tenure.next();
}
assert.equal(m.tenure.role, 'CEO');
assert.equal(review(m, 0, [1, 2, 1], 1, 1).to, 5);
assert.equal(m.tenure.role, 'COO');
m.tenure.next();
assert.equal(m.tenure.warning, true);
assert(m.switchStory(CAREER));
m.career.restart();
assert(!m.switchStory(TENURE));
assert.equal(m.tenure.records.length, 0);
assert(m.review.done);
m = start();
review(m, 0, [2, 1, 1], 2, 0);
assert(m.switchStory(APPRAISAL));
m.review.restart();
assert(!m.switchStory(TENURE));
assert(!m.tenure.done);
assert.equal(m.tenure.snapshot(), undefined);

// Discard stale, malformed and incomplete decisions without losing old saves.
const corrupt = {
  first: 1,
  days: [-1, 4, 1],
  filed: true,
  last: 1,
  help: 15,
  hall: [-1, 1, 1, 1],
  pitch: 1,
  ally: 11,
  critic: 11,
};
m = start(true, { tenure: { lead: true, payroll: 0, current: corrupt, rank: 6 } });
assert.equal(m.tenure.chapter, 1);
assert.equal(m.tenure.help, 3);
assert.deepEqual(m.tenure.days, [0, 0, 0]);
assert.equal(m.tenure.final, null);
m = start(true, { tenure: { lead: false, payroll: 0, current: corrupt } });
assert.equal(m.tenure.first, null);
m = start(true, { tenure: { lead: true, payroll: 0, archive: [corrupt], current: corrupt } });
assert.equal(m.tenure.records.length, 0);
assert.equal(m.tenure.final, null);
console.log(
  'Recurring reviews, prior saves, work plans, trust, promotions, warnings, demotion, dismissal, rehiring and CEO terms passed.',
);
