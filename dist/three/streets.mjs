import { centre, UNIT } from './course.mjs';

// The course is measured in 32nds of a metre. Keep forces, wheels, pickups
// and saved ghost paths in their original coordinates. Project the long
// bends and hills onto the gentler grade of a downtown boulevard.
export const streetX = (u) => centre(u) * 0.46;
export const streetBend = (u) => Math.atan((streetX(u + 2) - streetX(u - 2)) / 4);
export const grade = 0.36;
export function streetSurface(road) {
  return {
    height: (u) => 309 + (road.height(u) - 309) * grade,
    altitude(u, y) {
      const ground = road.height(u);
      return ((309 - ground) * grade + ground - y) / UNIT;
    },
  };
}

// Commuters keep right or left and signal before pulling into the
// adjacent service lane. They never turn across the racing line.
export function commute(level) {
  const cars = [];
  for (let i = 0; i * 41 * UNIT < level.length; i++) {
    const lane = i % 2 ? -1 : 1;
    cars.push({
      x: (19 + 41 * i) * UNIT,
      lane,
      side: lane * 99,
      speed: (6.65 + ((level.seed + 7 * i) % 6) * 0.42) * UNIT,
      kind: ['taxi', 'sedan', 'van', 'cab', 'sedan'][i % 5],
      yield: 0,
      turn: 0,
      passed: false,
    });
  }
  return cars;
}
const clamp = (v) => Math.min(1, Math.max(0, v));
function clearance(a, car) {
  const gap = car.x - a.x;
  if (gap > 560 || gap < -285) return 0;
  const overlap = clamp((car.lane * a.side - 35) / 45);
  return overlap * clamp((560 - gap) / 335) * clamp((gap + 285) / 155);
}
export function moveTraffic(game, dt) {
  const p = game.player;
  for (const car of game.traffic) {
    car.x += dt * car.speed;
    const signal = Math.max(clearance(p, car), clearance(game.rival, car));
    car.yield = Math.max(signal, car.yield - dt * 1.55);
    const side = car.lane * (99 + 88 * car.yield);
    const turn = Math.atan2(side - car.side, car.speed * dt);
    car.turn += (Math.max(-0.19, Math.min(0.19, turn)) - car.turn) * Math.min(1, dt * 8);
    car.side = side;
    const dx = car.x - p.x;
    if (!car.passed && dx < (game.level.vehicle === 'bike' ? 96 : 118)) {
      car.passed = true;
      // Campaign feather routes must remain replayable at their recorded
      // times. In the street races, tailgating costs speed before the pass.
      if (game.level.index < 0 && p.side * car.lane > 64 && p.vx > car.speed + 30) {
        p.vx *= 0.81;
        game.events.push({ type: 'brake' });
      }
    }
  }
}
