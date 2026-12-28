import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BossBattle, BOSSES, STORY_BOSSES } from './dist/boss.mjs';
import { GameEngine } from './dist/platformer.mjs';
import { Profile } from './dist/profile.mjs';
import { STAGES } from './dist/adventure.mjs';

for (const [index, id] of Object.entries(STORY_BOSSES)) {
  assert.ok(STAGES[index].goal && !STAGES[index].vehicle && BOSSES[id]);
  const saved = { attempts: 4, seconds: 14, feathers: 5, checkpoint: 0 };
  const b = new BossBattle(id, 3, saved);
  for (let n = 0; n < 400 && !b.deaths; n++) b.step(1 / 60);
  assert.equal(b.deaths, 1);
  assert.equal(b.phase, 'ready');
  assert.equal(b.stageAttempts, 5);
  b.retry();
  assert.equal(b.checkpointIndex, 0);
  assert.equal(b.feathers, 5);
  assert.ok(b.elapsed > saved.seconds);
  assert.equal(b.player.x, 122);
  assert.ok(b.raiseShield());
  assert.equal(b.raiseShield(), false);
  for (let n = 0; n < 400 && b.phase !== 'reflect'; n++) b.step(1 / 60);
  assert.equal(b.phase, 'reflect', id);
  while (b.phase === 'reflect') b.step(1 / 60);
  assert.equal(b.done, 1);
  assert.equal(b.recharge, 2);
  assert.equal(b.raiseShield(), false);
  assert.equal(b.deaths, 1);
}
console.log('All three bosses can catch Miwl, restore his checkpoint, and have their attacks reflected.');

for (const id of Object.keys(BOSSES))
  for (const assist of [true, false])
    for (const hz of [30, 60, 120]) {
      for (const reflect of [true, false]) {
        const game = new BossBattle(id);
        game.setAssist(assist);
        if (reflect) assert.ok(game.raiseShield());
        let jumpTime = 0,
          blocked = false;
        for (let n = 0; n < 20 * hz && game.mode === 'playing' && !game.deaths; n++) {
          const s = game.cueText;
          if (s === 'Jump!') jumpTime++;
          else jumpTime = 0;
          if (game.phase === 'order' && game.done === 3 && reflect && !blocked) {
            assert.equal(game.recharge, 0);
            assert.ok(game.raiseShield());
            blocked = true;
          }
          // Simulate a short tap with a modest reaction delay.
          game.step(1 / hz, {
            jump: jumpTime === Math.round(hz * 0.19),
            right: s === 'Go right!',
            left: s === 'Go left!',
          });
        }
        assert.equal(
          game.mode,
          'cleared',
          id + ' ' + hz + ' Hz, assist ' + assist + ' reflect ' + reflect + ' after ' + game.done + ' wins',
        );
        assert.equal(game.done, 5);
        assert.equal(game.deaths, 0);
        assert.equal(blocked, reflect);
      }
    }
console.log(
  'Boss rounds at 30, 60 and 120 Hz with and without assist, Moonshield, and two-dodge recharge passed.',
);

const testStage = {
  ...STAGES[0],
  hazards: [{ x: 100, y: 325, w: 28, h: 26 }],
  feathers: [{ x: 186, y: 332 }],
};
const g = new GameEngine([testStage]);
g.start();
const walk = () => {
  for (let n = 0; n < 35; n++) g.step(1 / 60, { right: true });
};
for (let n = 0; n < 35 && !g.deaths; n++) g.step(1 / 60, { right: true });
assert.equal(g.deaths, 1);
g.retry();
assert.ok(g.raiseShield());
walk();
assert.equal(g.deaths, 1);
assert.equal(g.feathers, 1);
assert.equal(g.recharge, 0);
for (let n = 0; n < 130; n++) g.step(1 / 60);
assert.equal(g.shield, 0);
assert.ok(g.raiseShield());
g.retry();
assert.equal(g.shield, 0);
console.log('Moonshield blocks crystals, expires, recharges on pickup and resets on retry.');

let raw;
const storage = {
  getItem: () => raw,
  setItem: (_, value) => {
    raw = value;
  },
};
const profile = new Profile(storage);
profile.crowns = ['byte', 'bramble', 'byte', 'fake'];
profile.save();
assert.deepEqual(new Profile(storage).crowns, ['bramble', 'byte']);
const html = fs.readFileSync('dist/index.html', 'utf8');
const classic = fs.readFileSync('dist/classic/index.html', 'utf8');
assert.match(html, /href="classic\/"/);
assert.match(classic, /href="\.\.\/"/);
assert.doesNotMatch(classic, /October|November|26 Oct|1 Nov|2 Nov|2026|on the 2nd/i);
for (const src of [html, classic]) assert.match(src, /Try, break it, learn, repeat until it works/);
for (const id of Object.keys(BOSSES)) assert.ok(html.includes('data-boss="' + id + '"'));
console.log('Classic link, return route, original quote, date removal and boss shortcuts passed.');
