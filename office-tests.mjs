import assert from 'node:assert/strict';
import { OfficeRun, OfficeWeek, OFFICE_SAVE, checkpointAt } from './dist/office.mjs';
const store = () => {
  const s = new Map([['one-more-try.adventure.3d', 'untouched']]);
  return { getItem: (key) => s.get(key), setItem: (key, v) => s.set(key, v) };
};
import { Race } from './dist/race.mjs';
import { BossBattle, TILES } from './dist/boss.mjs';
import { SkyRush, hoops } from './dist/three/flight.mjs';
import { assignment, prepareHearing } from './dist/assignments.mjs';

const axis = (delta) => (Math.abs(delta) > 12 ? Math.sign(delta) : 0);
function drive(stage, plan = 'pads') {
  const game = new Race(stage);
  for (let n = 0; n < 60 * 32 && game.mode === 'playing'; n++) {
    const p = game.player;
    const target =
      plan === 'pads'
        ? game.road.pads.find((z) => z.x + z.w > p.x)
        : plan === 'stops'
          ? stage.stops[game.stop]
          : null;
    const steer = target ? Math.max(-1, Math.min(1, (target.side - p.side - p.vs * 0.13) / 25)) : 0;
    game.step(1 / 60, { right: true, steer, jump: plan === 'pads' });
  }
  assert.equal(game.mode, 'cleared');
  return game;
}
function fly(tracking) {
  const game = new SkyRush();
  const aim = (n, v) => (Math.abs(n - v * 0.1) < 0.33 ? 0 : Math.sign(n - v * 0.1));
  while (game.mode === 'playing' && game.elapsed < 70) {
    const p = game.player,
      gate = tracking && hoops[game.next];
    game.step(1 / 60, gate ? { steer: aim(gate.side - p.side, p.vs), forward: aim(gate.y - p.y, p.vy) } : {});
  }
  assert.equal(game.mode, 'cleared');
  return game;
}
function challenge(stage) {
  const game = new BossBattle(stage.boss, stage.waves, {}, true);
  const original = game.passes[0].call;
  prepareHearing(game, stage);
  assert.match(game.pass.call, /bus/);
  assert.equal(new BossBattle('byte', 5, {}, true).pass.call, original);
  for (let i = 0; i < 60 * 32 && game.mode === 'playing'; i++) {
    const p = game.player,
      next = TILES[game.safeTile];
    game.step(1 / 60, { steer: axis(next.side - p.side), forward: axis(next.x - p.x - 13) });
  }
  assert.equal(game.mode, 'cleared');
  assert.equal(game.done, stage.waves);
  return game;
}
function mission(week) {
  const stage = assignment(week);
  const game = stage.flight ? fly(true) : stage.boss ? challenge(stage) : drive(stage);
  if (stage.flight) {
    assert.equal(stage.bank, week.answers[3] === 0 ? 2 : 0);
    assert.ok(game.hits >= 18);
  } else if (stage.boss) {
    assert.equal(stage.waves, week.answers[4] === 0 && (week.timestamp || week.ally) ? 3 : 4);
    assert.ok(stage.grace >= 0.45);
  } else if (stage.vehicle === 'bike') assert.ok(stage.headStart > 0);
  else if (stage.stops) assert.equal(game.scans, 3);
  const result = week.resolve(stage, game);
  assert.ok(result.passed, stage.name);
  assert.equal(week.resolve(stage, game), undefined);
  assert.deepEqual(new OfficeWeek(week.storage).records[stage.day], result.stat);
}
function walk(week, resume = false) {
  const run = new OfficeRun(week);
  const dt = 1 / 120;
  let checkpoint = week.checkpoint;
  for (let i = 0; i < 36 * 120 && week.page === 'floor'; i++) {
    const b = run.obstacle;
    const p = run.p;
    const stop = b?.kind === 'rumour';
    const jump = b && (b.kind === 'gate' || (!stop && b.z - p.z < 2.54 && b.z - p.z > 1.9 && !p.y));
    const delta = run.target.x - p.x - p.vx * 0.055;
    run.step(dt, stop || Math.abs(delta) < 0.27 ? 0 : Math.sign(delta), stop ? 0 : 1, jump);
    if (resume && week.page === 'floor' && checkpoint !== week.checkpoint) {
      const saved = new OfficeWeek(week.storage);
      assert.equal(saved.checkpoint, checkpoint + 1);
      assert.equal(saved.day, week.day);
      assert.deepEqual(saved.answers, week.answers);
      assert.equal(new OfficeRun(saved).p.z, checkpointAt(checkpoint));
      checkpoint = week.checkpoint;
    }
  }
  assert.notEqual(week.page, 'floor', 'Stuck on ' + week.name);
  return run.events.map((e) => e[0]);
}
let appeals = 0;
for (let mask = 0; mask < 64; mask++) {
  const storage = store();
  let week = new OfficeWeek(storage);
  const choices = Array.from({ length: 6 }, (_, i) => (mask >> i) & 1);
  for (let i = 0; i < 5; i++) {
    assert.equal(week.day, i);
    assert.equal(week.page, 'choice');
    assert.equal(week.choose(-1), false);
    assert.equal(week.choose(choices[i]), true);
    assert.equal(week.choose(0), false);
    if (i === 2) {
      assert.equal(week.page, 'test');
      assert.match(week.testCutoff(4), /early/);
      assert.match(week.testCutoff(6), /late/);
      week = new OfficeWeek(storage);
      assert.equal(week.cutoff, 6);
      assert.equal(week.page, 'test');
      assert.equal(week.testCutoff(5), undefined);
    }
    week = new OfficeWeek(storage);
    if (i === 2) {
      assert.equal(week.page, 'floor');
      const events = walk(week, true);
      assert.equal(events.at(-1), 'clear');
      assert.ok(!events.includes('caught'));
      assert.equal(events.includes('reflect'), choices[2] === 0);
      assert.ok(events.includes('dodged'));
    } else {
      assert.equal(week.page, 'mission');
      mission(week);
    }
    if (i === 3) {
      assert.equal(week.ally, !choices[3] || (!choices[0] && !choices[2]));
      assert.match(week.scene.detail, week.ally ? /Pip steps/ : choices[1] ? /timestamp/ : /visitor pass/);
    }
    week = new OfficeWeek(storage);
  }
  assert.equal(week.page, 'board');
  assert.equal(week.count, 5);
  week.choose(choices[5]);
  if (!week.ally && choices[5] === 1) {
    appeals++;
    week = new OfficeWeek(storage);
    assert.equal(week.day, 5);
    assert.equal(week.checkpoint, 0);
    mission(week);
    assert.equal(week.page, 'board');
    assert.equal(week.choose(1), false);
    assert.equal(week.choose(0), true);
  }
  week = new OfficeWeek(storage);
  assert.equal(week.page, 'won');
  assert.equal(week.journal.length, week.day + 1);
  assert.equal(week.count, week.day === 5 ? 6 : 5);
  assert.equal(storage.getItem('one-more-try.adventure.3d'), 'untouched');
}
assert.equal(appeals, 12);
console.log(
  'All 64 office stories are winnable, including 12 appeals. Races, flights, hearings, choices, booking tests and endings persist independently.',
);
const storage = store();
for (const malformed of [
  '[',
  'null',
  '{}',
  JSON.stringify({ page: 'won', answers: [2] }),
  JSON.stringify({ day: 5, page: 'choice', answers: [0, 0, 0, 0, 0] }),
]) {
  storage.setItem(OFFICE_SAVE, malformed);
  assert.equal(new OfficeWeek(storage).day, 0);
}
const blocked = new OfficeWeek({
  getItem() {
    throw Error('denied');
  },
  setItem() {
    throw Error('denied');
  },
});
blocked.choose(0);
assert.equal(blocked.persistent, false);
assert.equal(blocked.resolve(assignment(blocked), drive(assignment(blocked))).passed, true);
function restore(data) {
  const s = store();
  s.setItem(OFFICE_SAVE, JSON.stringify(data));
  return new OfficeWeek(s);
}
for (const defended of [true, false]) {
  const w = restore({ day: 2, page: 'floor', answers: [0, 1, defended ? 0 : 1], files: 1, cutoff: 5 });
  const run = new OfficeRun(w);
  assert.equal(run.p.z, checkpointAt(0));
  run.fail(run.blocks[0]);
  assert.equal(w.checkpoint, 1);
  assert.equal(w.saves, Number(defended));
  assert.equal(w.losses, Number(!defended));
  assert.equal(w.support, null);
  assert.equal(new OfficeWeek(w.storage).support, null);
  assert.equal(run.blocks[0].cleared, defended);
  walk(w);
}
const gossip = restore({ day: 2, page: 'floor', answers: [1, 1, 1], checkpoint: 2, cutoff: 5 });
const run = new OfficeRun(gossip);
for (let i = 0; i < 480 && !run.recovery; i++) run.step(1 / 120, 0, 1, false);
assert.equal(run.events.at(-1)[0], 'caught');
assert.equal(run.started, false);
assert.equal(new OfficeWeek(gossip.storage).checkpoint, 2);
walk(gossip);

const first = new OfficeWeek(store());
first.choose(1);
const monday = assignment(first);
assert.equal(monday.need, 2);
assert.equal(first.resolve(monday, new Race(monday)), undefined);
const miss = drive(monday, 'coast');
assert.equal(miss.scans, 0);
assert.equal(first.resolve(monday, miss).passed, false);
assert.equal(first.day, 0);
const again = new OfficeWeek(first.storage);
assert.equal(again.retries, 1);
assert.equal(again.losses, 1);
assert.ok(assignment(again).pace < monday.pace);
const scan = drive(monday, 'stops');
assert.equal(scan.scans, 3);
assert.equal(scan.ahead, false);
assert.ok(again.resolve(monday, scan).passed);
again.choose(0);
assert.equal(assignment(again).headStart, 0);
const hard = assignment(again);
assert.equal(again.resolve(hard, drive(hard, 'coast')).passed, false);
assert.equal(again.day, 1);
assert.ok(again.resolve(assignment(again), drive(assignment(again))).passed);

const thu = restore({ day: 3, page: 'mission', answers: [0, 0, 1, 1] });
const failed = fly(false);
assert.ok(failed.hits < 12);
assert.equal(thu.resolve(assignment(thu), failed).passed, false);
assert.equal(thu.page, 'mission');
assert.equal(thu.confirmations, failed.hits);
thu.confirm(10);
thu.confirm(6);
const nextFlight = new OfficeWeek(thu.storage);
assert.equal(assignment(nextFlight).bank, 10);
assert.ok(nextFlight.resolve(assignment(nextFlight), fly(true)).passed);
assert.equal(nextFlight.confirmations, 12);
for (const day of [0, 1, 3, 4, 5]) {
  const w = restore({ page: 'floor', day, files: 2, answers: new Array(Math.min(5, day + 1)).fill(1) });
  assert.equal(w.page, 'mission');
  assert.equal(w.legacy, 2);
  if (day === 3) assert.equal(w.confirmations, 6);
  w.save();
  assert.equal(new OfficeWeek(w.storage).day, day);
}
const oldWin = restore({ day: 4, page: 'won', answers: [0, 1, 0, 0, 1], files: 3, closing: 1 });
assert.equal(oldWin.page, 'won');
assert.equal(oldWin.journal.length, 5);
oldWin.reset();
oldWin.save();
assert.equal(new OfficeWeek(oldWin.storage).count, 0);
console.log(
  'Race alternatives, recovery, signed replies, allies, rumours, legacy weeks and isolated saves passed.',
);
