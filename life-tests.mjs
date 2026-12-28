import { finishTransfer } from './ride-test-helpers.mjs';
import assert from 'node:assert/strict';
import { City, CITY_SAVE, dist, contains, lots, volumes, lampPosts, towers } from './dist/roam.mjs';
import { OFFICE_SAVE } from './dist/office.mjs';
import { encounters } from './dist/life.mjs';
import { assignment } from './dist/assignments.mjs';

const memory = new Map();
const storage = { getItem: (k) => memory.get(k), setItem: (k, v) => memory.set(k, v) };
function visit(day, id = day, choice = 1) {
  memory.clear();
  storage.setItem(CITY_SAVE, JSON.stringify({ inside: id, up: true }));
  storage.setItem(OFFICE_SAVE, JSON.stringify({ day, page: 'choice', answers: Array(day).fill(choice) }));
  return new City(storage);
}
function advance(city, ticks, input = {}) {
  for (let i = 0; i < ticks; i++) city.step(1 / 120, input);
}
const city = new City();
const block = city.life.blocks[0];
assert.equal(city.life.blocks.length, 12);
assert.equal(new Set(block.all.map((a) => a.x + '/' + a.z)).size, block.all.length);
const initial = block.all.map((a) => ({ x: a.x, z: a.z }));
advance(city, 60);
const first = city.life.bubble;
assert.match(first.text, /Miwl/);
advance(city, 430);
assert.notEqual(city.life.bubble.actor, first.actor);
city.board(city.bike);
finishTransfer(city);
assert.equal(city.life.bubble, null);
const solids = [...volumes, ...lots, ...lampPosts];
let crossed = false;
for (let n = 0; n < 30 * 35; n++) {
  city.life.streets(1 / 30);
  crossed ||= block.entry.z > block.b.z + 2;
  for (const a of block.all) {
    if (a !== block.entry) assert(!solids.some((o) => contains(o, a, 0.33)), a.name);
    assert(Number.isFinite(a.yaw) && Number.isFinite(a.steps));
  }
}
assert(crossed);
for (const [i, a] of block.all.entries()) assert(dist(initial[i], a) > 0.25, a.name + ' moved');

for (const b of towers) {
  const m = visit(0, b.id),
    f = m.life.floors[b.id],
    r = m.office;
  const start = { ...f.visitor };
  advance(m, 300);
  assert(f.visitor.boss !== r.week.scene.actor);
  assert(dist(f.visitor, start) > 1.5);
  assert.equal(m.life.bubble.actor, f.visitor);
  assert.equal(m.life.canAnswer, b.id === 0);
  advance(m, 215, { forward: 1 });
  assert(!m.life.canAnswer);
  assert.equal(m.life.bubble, null);
  assert.equal(m.story.week.page, 'choice');
  assert.equal(m.life.perk, null);
  assert(r.p.z > 26);
}
console.log(
  'Street routes, two-speaker gossip, lobby crossings and optional patrols in all twelve towers passed.',
);

for (let day = 0; day < 5; day++) {
  for (const reply of [0, 1]) {
    let m = visit(day);
    advance(m, 312);
    const life = m.life;
    assert.equal(life.bubble.text, encounters[day].line);
    assert(!life.answer(-1));
    assert(life.answer(reply));
    assert(!life.answer(1 - reply));
    assert.equal(life.bubble.text, encounters[day].responses[reply]);
    assert.equal(m.story.week.page, 'choice');
    assert.equal(m.story.week.answers.length, day);
    advance(m, 562);
    assert.equal(life.bubble.text, encounters[day].news[reply]);
    m.save();
    m = new City(storage);
    advance(m, 304);
    assert.equal(m.life.perk, reply);
    assert(!m.life.canAnswer);
    const s = m.story,
      w = s.week;
    // The regular office encounter and meeting must still work.
    advance(m, 178, { forward: 1 });
    if (day === 1) advance(m, 116);
    else advance(m, 1, { action: true });
    advance(m, 215, { forward: 1 });
    advance(m, 1, { action: true });
    assert(s.dialogue, 'Seat on day ' + day);
    assert(!m.life.bubble);
    s.respond(1);
    assert.equal(w.answers[day], 1);
    if (day < 2) {
      const plain = assignment(w);
      assert.equal(s.stage.headStart - plain.headStart, reply === 0 ? 130 : 0);
      m.office = null;
      m.board(s.vehicle);
      finishTransfer(m);
      advance(m, 1, { forward: 1 });
      assert(Math.abs(s.race.fuel - (reply === 1 ? 3.85 : 2.4)) < 1e-8);
    } else if (day === 2) {
      s.test(5);
      Object.assign(m.office.p, { x: m.office.dogX, z: 28.4 });
      advance(m, 1);
      assert.equal(w.losses, 0);
      assert.equal(m.life.coverUsed, reply === 1);
      assert.equal(w.saves, reply);
    } else if (day === 3) {
      assert.equal(w.confirmations, reply === 0 ? 1 : 0);
      m.office = null;
      m.mode = 'air';
      const q = s.nextRing;
      Object.assign(m.p, { x: q.x + 5, y: q.y - 1, z: q.z });
      s.tick(1 / 120);
      assert.equal(s.mask !== 0, reply === 1);
    } else {
      assert(Math.abs(s.stage.grace - assignment(w).grace - (reply === 0 ? 0.9 : 0)) < 1e-8);
      advance(m, 1, { fly: true });
      assert.equal(s.cool, reply === 0 ? 2 : 1);
    }
    s.restart();
    assert(m.life.answers.every((v) => v === null));
    assert.equal(m.life.coverUsed, false);
    assert.equal(new City(storage).life.perk, null);
  }
}
console.log('Both hallway replies on all five days, work benefits, save recovery and week restart passed.');
