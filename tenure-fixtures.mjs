import assert from 'node:assert/strict';
import { City, CITY_SAVE } from './dist/roam.mjs';
import { OFFICE_SAVE } from './dist/office.mjs';
import { TENURE } from './dist/tenure.mjs';
import { CAREER } from './dist/career.mjs';

export function ready(lead = true, changes = {}) {
  const data = new Map(),
    store = { getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) };
  store.setItem(
    OFFICE_SAVE,
    JSON.stringify({ day: 4, page: 'won', answers: [0, 1, 0, 0, 0], records: [{ seconds: 24, hits: 1 }] }),
  );
  store.setItem(
    CITY_SAVE,
    JSON.stringify({
      activeStory: CAREER,
      cases: [0, 1].map(() => ({ phase: 4, ending: 0, first: 0 })),
      review: { exhibit: 0, reply: lead ? 1 : 0, friends: [], critics: lead ? [] : [11] },
      career: {
        lead,
        plan: [0, 1, 2],
        pins: [1, 2],
        filed: true,
        help: 1,
        decision: 0,
        final: { answer: 0, ally: null, critic: null },
      },
      ...changes,
    }),
  );
  return new City(store);
}
export function start(lead = true, changes = {}) {
  const m = ready(lead, changes);
  assert(m.career.done);
  assert(m.switchStory(TENURE));
  assert.equal(m.tenure.rank, lead ? 2 : 1);
  return m;
}
export function reload(m) {
  m.save();
  const restored = new City(m.storage);
  assert.equal(restored.story, restored.tenure);
  assert.deepEqual(restored.tenure.snapshot(), m.tenure.snapshot());
  assert.deepEqual(restored.tenure.final, m.tenure.final);
  assert.deepEqual(restored.tenure.records, m.tenure.records);
  assert.deepEqual(restored.tenure.score, m.tenure.score);
  return restored;
}
export function sit(m, help = false) {
  assert(m.destination);
  m.enter(m.destination);
  const r = m.office;
  r.upper = r.cleared = r.week.passage = true;
  r.height = 1;
  if (help) m.tenure.coworker(r);
  Object.assign(r.p, { x: 0, z: 34 });
  m.step(1 / 120, { action: true });
  assert(m.tenure.dialogue);
}
export function fill(s, plan) {
  plan.forEach((count, i) => {
    for (let j = 0; j < count; j++) s.adjust(i, 1);
  });
  assert.equal(s.left, 0);
  s.submit();
}
export function review(m, first, plan, last, pitch, help = []) {
  const s = m.tenure;
  assert.equal(s.chapter, 0);
  sit(m, help.includes(0));
  s.respond(first);
  assert.equal(s.chapter, 1);
  sit(m, help.includes(1));
  fill(s, plan);
  assert.equal(s.chapter, 2);
  sit(m, help.includes(2));
  s.respond(last);
  assert.equal(s.chapter, 3);
  sit(m, help.includes(3));
  s.respond(pitch);
  assert(s.done);
  assert.equal(m.destination, null);
  return s.final;
}
