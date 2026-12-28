import assert from 'node:assert/strict';
import { GameEngine, LEVELS, WORLD } from './dist/platformer.mjs';

const DT = 1 / 120;
const idle = {};
const tick = (game, count, input = idle) => {
  for (let frame = 0; frame < count; frame += 1) game.step(DT, input);
};
const test = (name, run) => { run(); console.log(`✓ ${name}`); };

// These routes are actual button inputs. They never teleport the owl, change
// velocities, set grounded, or bypass the collision/goal/checkpoint code.
import {ROUTES,solveLevel} from './test-routes.mjs';

test('initial state, start, idle grounding, and reset are deterministic', () => {
  const game = new GameEngine();
  assert.equal(game.mode, 'ready');
  assert.equal(game.attempts, 1);
  assert.equal(game.checkpointIndex, -1);
  tick(game, 120, { right: true });
  assert.equal(game.player.x, LEVELS[0].start.x);
  assert.equal(game.elapsed, 0);
  assert.equal(game.start(), true);
  assert.equal(game.start(), false);
  tick(game, 120);
  assert.equal(game.player.y, 318);
  assert.equal(game.player.grounded, true);
  tick(game, 30, { right: true });
  assert.ok(game.player.x > LEVELS[0].start.x + 30);
  game.retry();
  assert.equal(game.attempts, 2);
  assert.equal(game.deaths, 0);
  assert.equal(game.player.x, LEVELS[0].start.x);
  game.reset();
  assert.equal(game.mode, 'ready');
  assert.equal(game.attempts, 1);
  assert.equal(game.elapsed, 0);
  assert.equal(game.deaths, 0);
});

test('all nine authored levels can be won using only ordinary inputs at 30 Hz, 60 Hz and 120 Hz', () => {
  for (const dt of [DT, 1 / 60, 1 / 30]) {
    const game = new GameEngine();
    game.start();
    const summaries = [];
    for (let level = 0; level < LEVELS.length; level += 1) {
      if(level===8)for(let i=0;i<2;i++)game.retry();
      const result = solveLevel(game, ROUTES[level], dt);
      assert.equal(game.mode, level === LEVELS.length - 1 ? 'won' : 'cleared');
      assert.ok(result.events.some(event => event.type === 'checkpoint'), `No checkpoint reached in level ${level + 1}`);
      assert.equal(game.checkpointIndex, 0);
      summaries.push(`${level + 1}: ${(result.frames * dt).toFixed(2)}s`);
      if (level < LEVELS.length - 1) {
        assert.equal(game.nextLevel(), true);
        assert.equal(game.checkpointIndex, -1);
      }
    }
    assert.equal(game.attempts, 3);
    assert.equal(game.deaths, 0);
    assert.equal(game.nextLevel(), false);
    console.log(`  ${Math.round(1 / dt)} Hz input routes: ${summaries.join(', ')}`);
  }
});

test('walking into a pit immediately respawns and increments the attempt', () => {
  const game = new GameEngine();
  game.start();
  for (let frame = 0; frame < 400 && !game.deaths; frame += 1) game.step(DT, { right: true });
  assert.equal(game.deaths, 1);
  assert.equal(game.attempts, 2);
  assert.equal(game.player.x, LEVELS[0].start.x);
  assert.equal(game.player.y, LEVELS[0].start.y);
  assert.equal(game.player.vx, 0);
  assert.equal(game.event.type, 'death');
  assert.equal(game.event.cause, 'pit');
});

test('an actually earned checkpoint survives both a manual retry and a later fall', () => {
  const game = new GameEngine();
  game.start();
  solveLevel(game, ROUTES[0]);
  assert.equal(game.checkpointIndex, 0);
  game.retry();
  const spawn = LEVELS[0].checkpoints[0].spawn;
  assert.equal(game.player.x, spawn.x);
  assert.equal(game.player.y, spawn.y);
  for (let frame = 0; frame < 400 && !game.deaths; frame += 1) game.step(DT, { right: true });
  assert.equal(game.deaths, 1);
  assert.equal(game.attempts, 3);
  assert.equal(game.player.x, spawn.x);
  assert.equal(game.player.y, spawn.y);
  assert.equal(game.checkpointIndex, 0);
});

test('routes tolerate earlier/later takeoffs and the optional assist jump', () => {
  for (const offset of [-8, 8]) {
    const game = new GameEngine();
    game.start();
    for (let level = 0; level < LEVELS.length; level += 1) {
      const route = ROUTES[level].map(point => ({ ...point, takeoff: point.takeoff + offset }));
      if(level===8)for(let i=0;i<2;i++)game.retry();
      solveLevel(game, route);
      if (level < LEVELS.length - 1) game.nextLevel();
    }
    assert.equal(game.mode, 'won');
  }
  const game = new GameEngine();
  game.setAssist(true);
  game.start();
  for (let level = 0; level < LEVELS.length; level += 1) {
    if(level===8)for(let i=0;i<2;i++)game.retry();
    solveLevel(game, ROUTES[level]);
    if (level < LEVELS.length - 1) game.nextLevel();
  }
  assert.equal(game.mode, 'won');
});

test('spikes use collision detection and respawn at the earned checkpoint', () => {
  const game = new GameEngine();
  game.levelIndex = 2;
  game.start();
  // Controlled collision setup isolates spike/respawn behavior from route tests.
  game.checkpointIndex = 0;
  game.player.x = LEVELS[2].hazards[1].x - 26;
  game.player.y = 298;
  tick(game, 20, { right: true });
  assert.equal(game.deaths, 1);
  assert.equal(game.attempts, 2);
  assert.equal(game.checkpointIndex, 0);
  assert.equal(game.event.type, 'death');
  assert.equal(game.event.cause, 'spike');
  assert.ok(game.player.x >= LEVELS[2].checkpoints[0].spawn.x);
  assert.equal(game.player.y, LEVELS[2].checkpoints[0].spawn.y);
  game.retry();
  assert.equal(game.player.x, LEVELS[2].checkpoints[0].spawn.x);
  assert.equal(game.attempts, 3);
  assert.equal(game.deaths, 1);
});

test('coyote time accepts a slightly late jump and rejects an expired one', () => {
  for (const delay of [4, 18]) {
    const game = new GameEngine();
    game.start();
    while (game.player.grounded) game.step(DT, { right: true });
    tick(game, delay, { right: true });
    game.step(DT, { right: true, jump: true, jumpPressed: true });
    if (delay === 4) assert.ok(game.player.vy < -400, 'Late edge jump was not accepted');
    else assert.ok(game.player.vy > 0, 'Expired coyote window allowed an airborne jump');
  }
});

test('a buffered press before landing jumps immediately on contact', () => {
  const game = new GameEngine();
  game.start();
  game.step(DT, { jump: true, jumpPressed: true });
  while (!(game.player.vy > 0 && game.player.y > 290)) game.step(DT, { jump: true });
  game.step(DT, { jump: false });
  game.step(DT, { jump: true, jumpPressed: true });
  let jumped = false;
  for (let frame = 0; frame < 20; frame += 1) {
    game.step(DT, { jump: true });
    if (game.player.vy < -400) { jumped = true; break; }
  }
  assert.ok(jumped, 'Landing did not consume the buffered jump');
  assert.equal(game.deaths, 0);
});

test('short taps make lower jumps, holding does not cause automatic repeat jumps', () => {
  const height = holdFrames => {
    const game = new GameEngine();
    game.start();
    let minY = game.player.y;
    for (let frame = 0; frame < 150; frame += 1) {
      game.step(DT, { jump: frame < holdFrames });
      minY = Math.min(minY, game.player.y);
    }
    assert.equal(game.player.grounded, true);
    return 318 - minY;
  };
  assert.ok(height(120) > height(5) + 40);
  const game = new GameEngine();
  game.start();
  tick(game, 240, { jump: true });
  assert.equal(game.player.grounded, true);
  assert.equal(game.player.y, 318);
});

test('world edges, solid walls and platform undersides do not permit tunneling', () => {
  const game = new GameEngine();
  game.start();
  tick(game, 120, { left: true });
  assert.equal(game.player.x, 0);
  game.player.x = 249;
  game.player.y = 338;
  game.player.vx = 250;
  game.player.vy = 0;
  tick(game, 4, { right: true });
  assert.equal(game.player.x, 254, 'Player penetrated the side of an elevated solid platform');
  // The authored worlds have deep columns, so isolate the upward collision
  // at a real column underside without substituting a fake collision surface.
  game.player.x = 300;
  game.player.y = 421;
  game.player.vx = 0;
  game.player.vy = -550;
  game.player.grounded = false;
  game.step(DT, { jump: true });
  assert.equal(game.player.y, 420);
  assert.equal(game.player.vy, 0);
  game.player.x = WORLD.width - game.player.w;
  game.player.y = 318;
  game.player.grounded = true;
  tick(game, 30, { right: true });
  assert.equal(game.player.x, WORLD.width - game.player.w);
});

test('paused outcomes ignore input, invalid dt is harmless, and assisted play is optional', () => {
  const game = new GameEngine();
  game.start();
  const before = { ...game.player };
  for (const dt of [NaN, Infinity, -1, 0]) game.step(dt, { right: true });
  assert.deepEqual(game.player, before);
  game.mode = 'cleared';
  tick(game, 120, { jump: true, right: true });
  assert.deepEqual(game.player, before);
  game.reset();
  game.setAssist(true);
  game.start();
  game.step(DT, { jump: true });
  assert.ok(game.player.vy < -550);
  game.setAssist(false);
  assert.equal(game.assist, false);
});

test('late starts remain playable across patrol and gate phases at 30/60/120 Hz', () => {
  for (const dt of [1/30,1/60,1/120]) for (const delay of [.4,1.1,2.2,3.5]) {
    for (const level of [4,5,6,7,8]) {
      const game=new GameEngine();game.selectLevel(level);
      if(level===8)for(let i=0;i<2;i++)game.retry();
      for(let t=0;t<delay;t+=dt)game.step(dt,{});
      solveLevel(game,ROUTES[level],dt);
      assert.equal(game.deaths,0);
    }
  }
});

test('timed gate collision exactly follows active state, warns and restarts on retry', () => {
  const game=new GameEngine();game.selectLevel(5);
  assert.equal(game.hazards[0].active,true);
  game.levelTime=2;
  assert.equal(game.hazards[0].active,false);
  const gate=game.hazards[0];
  game.player.x=gate.x;game.player.y=298;
  game.step(DT,{});assert.equal(game.deaths,0,'Inactive gate must be passable');
  game.levelTime=3.8;assert.equal(game.hazards[0].warning,true);
  game.levelTime=0;game.step(DT,{});assert.equal(game.deaths,1,'Active gate must collide');
  assert.equal(game.levelTime,0);
  game.levelTime=2;game.retry();assert.equal(game.levelTime,0);
});

test('patrol positions drive collision, not their static authored position', () => {
  const game=new GameEngine();game.selectLevel(4);
  game.levelTime=.7;
  const hazard=game.hazards[0];assert.ok(hazard.x>LEVELS[4].hazards[0].x+17);
  game.player.x=hazard.x;game.player.y=293;
  game.step(DT,{});assert.equal(game.deaths,1);
});

test('every checkpoint is safe through a whole obstacle cycle after respawn', () => {
  for(let level=0;level<LEVELS.length;level++){
    const game=new GameEngine();game.selectLevel(level);if(level===8)for(let i=0;i<2;i++)game.retry();solveLevel(game,ROUTES[level]);
    const deaths=game.deaths;if(game.mode==='won')game.mode='playing';game.retry();
    tick(game,120*6);assert.equal(game.deaths,deaths,`Checkpoint unsafe in ${level+1}`);
  }
});

test('level selection rejects invalid values and preserves attempt history',()=>{
  const game=new GameEngine();game.start();game.retry();
  assert.equal(game.selectLevel(-1),false);assert.equal(game.selectLevel(9),false);
  assert.equal(game.selectLevel(7),true);assert.equal(game.attempts,2);
  assert.equal(game.checkpointIndex,-1);assert.equal(game.levelTime,0);
});
test('the stubborn flag refuses exactly two goal arrivals, then the third actual route wins',()=>{
  for(const dt of [1/30,1/60,1/120]) for(const assist of [false,true]){
    const game=new GameEngine();game.setAssist(assist);game.selectLevel(8);
    assert.equal(game.stageAttempts,1);assert.equal(game.stageRetries,0);
    for(let attempt=1;attempt<=2;attempt++){
      const result=solveLevel(game,attempt===1?ROUTES[8]:ROUTES[8].slice(3),dt,true);
      const refusal=result.events.at(-1);
      assert.equal(refusal.type,'deniedgoal');assert.equal(refusal.failedAttempt,attempt);
      assert.equal(game.mode,'playing','Premature finish must respawn, never win');
      assert.equal(game.stageAttempts,attempt+1);assert.equal(game.stageRetries,attempt);
      assert.equal(refusal.retriesRemaining,2-attempt);
      assert.equal(game.checkpointIndex,0,'The flag keeps the earned checkpoint');
      assert.equal(game.player.x,LEVELS[8].checkpoints[0].spawn.x);
      assert.equal(game.player.vx,0);assert.equal(game.levelTime,0);
    }
    assert.equal(game.stageAttempts,3);assert.equal(game.deaths,2);
    // Eligibility alone does not win: the player still has to beat the last obstacles.
    tick(game,120);assert.equal(game.mode,'playing');
    solveLevel(game,ROUTES[8].slice(3),dt);assert.equal(game.mode,'won');
    assert.equal(game.stageAttempts,3);assert.equal(game.retry(),false,'Retry cannot turn a win into a checkpoint shortcut');
  }
});

test('final attempt bookkeeping counts deaths and manual retries, never navigation or pause',()=>{
  const game=new GameEngine();game.selectLevel(8);
  for(let frame=0;frame<400&&!game.deaths;frame++)game.step(DT,{right:true});
  assert.equal(game.deaths,1);assert.equal(game.stageAttempts,2);
  game.retry();assert.equal(game.stageAttempts,3);
  const attempts=game.stageAttempts;
  game.mode='paused';tick(game,300,{right:true,jump:true});assert.equal(game.stageAttempts,attempts);
  game.mode='playing';game.start();assert.equal(game.stageAttempts,attempts);
  for(let i=0;i<10;i++){game.selectLevel(7);game.selectLevel(8);}
  assert.equal(game.stageAttempts,1);assert.equal(game.retriesRemaining,2);
  game.retry();game.retry();game.selectLevel(8);assert.equal(game.stageAttempts,1,'Replay starts final challenge afresh');
  for(let i=0;i<2;i++)game.retry();assert.equal(game.retriesRemaining,0);assert.equal(game.mode,'playing');
  // Even two manual retries only make winning possible; they never grant a victory.
  solveLevel(game,ROUTES[8]);assert.equal(game.mode,'won');
  game.reset();assert.equal(game.stageAttempts,1);assert.equal(game.levelIndex,0);
  game.selectLevel(7);solveLevel(game,ROUTES[7]);game.nextLevel();
  assert.equal(game.levelIndex,8);assert.equal(game.stageAttempts,1);assert.equal(game.retriesRemaining,2);
});

console.log('All platformer tests passed.');
