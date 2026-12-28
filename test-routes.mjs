import assert from 'node:assert/strict';
const DT=1/120;
export const ROUTES = [
  [{ takeoff: 180, land: 335 }, { takeoff: 440, land: 595 }, { takeoff: 670, land: 835 }],
  [{ takeoff: 145, land: 285 }, { takeoff: 340, land: 480 }, { takeoff: 530, land: 675 }, { takeoff: 715, land: 860 }],
  [{ takeoff: 170, land: 310 }, { takeoff: 320, land: 430 }, { takeoff: 450, land: 595 }, { takeoff: 690, land: 825 }, { takeoff: 830, land: 920 }],
  [{takeoff:130,land:255},{takeoff:280,land:405},{takeoff:430,land:555},{takeoff:590,land:715},{takeoff:740,land:870}],
  [{takeoff:170,land:295},{takeoff:305,land:425},{takeoff:450,land:595},{takeoff:690,land:805},{takeoff:815,land:925}],
  [{takeoff:180,land:305},{takeoff:310,land:420,gate:0},{takeoff:440,land:595},{takeoff:670,land:790},{takeoff:795,land:910,gate:1}],
  [{takeoff:130,land:255},{takeoff:290,land:395},{takeoff:400,land:510},{takeoff:520,land:645},{takeoff:690,land:800},{takeoff:805,land:915}],
  [{takeoff:125,land:245},{takeoff:295,land:405},{takeoff:410,land:530,gate:0},{takeoff:545,land:665},{takeoff:715,land:815},{takeoff:820,land:930}],
  [{takeoff:110,land:235},{takeoff:280,land:395},{takeoff:400,land:520,gate:0},{takeoff:545,land:665},{takeoff:705,land:815},{takeoff:820,land:930}],
];

export function solveLevel(game, route, dt = DT, allowDenied = false) {
  let segment = 0;
  let airborne = false;
  let released = true;
  const events = [];
  const startingDeaths = game.deaths;
  for (let frame = 0; frame < Math.ceil(30 / dt); frame += 1) {
    if (game.mode !== 'playing') return { frames: frame, events };
    const p = game.player;
    const waypoint = route[segment];
    let input = { right: true, jump: false };
    if (waypoint) {
      if (!airborne && p.grounded && p.x >= waypoint.takeoff && released) {
        if (waypoint.gate !== undefined) {
          const h = game.hazards[waypoint.gate];
          if (h.active || h.untilToggle < 1.05) { game.step(dt, {}); continue; }
        }
        airborne = true;
        released = false;
        input = { right: true, jump: true, jumpPressed: true };
      } else if (airborne) {
        if (p.grounded) {
          airborne = false;
          released = true;
          segment += 1;
          input = {};
        } else {
          input = {
            right: p.x < waypoint.land - 3,
            left: p.x > waypoint.land + 3,
            jump: true,
          };
        }
      }
    }
    game.step(dt, input);
    if (game.event) { events.push(game.event); game.event = null; }
    if(allowDenied && events.at(-1)?.type === 'deniedgoal') return {frames:frame,events};
    assert.equal(game.deaths, startingDeaths,
      `Route died in level ${game.levelIndex + 1}, jump ${segment + 1}; last event ${JSON.stringify(events.at(-1))}`);
  }
  assert.fail(`Route timed out in level ${game.levelIndex + 1}: ${JSON.stringify(game.player)}`);
}
