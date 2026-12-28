import { investigation } from './investigation.mjs';
import { group, bar, block, ring, bake, shadow, pi, buildStep } from './mesh.mjs';
import { employee } from './furniture.mjs';
import { actor } from './workplace.mjs';
import { buildRide } from './actors.mjs';
import { sign } from './surface.mjs';
import { petition } from '../city-week.mjs';

const mint = 0x55ffdb,
  blue = 0x56c5ff,
  red = 0xff577a,
  gold = 0xffd071;
function circle(parent, color, radius, check = false) {
  const g = group(parent);
  ring(g, color, 0, 0.072, 0, radius, 0.045, 'light', 44).rotateX(pi / 2);
  ring(g, color, 0, 0.069, 0, radius + 0.124, 0.014, 'light', 44).rotateX(pi / 2);
  if (check) {
    bar(g, color, [-0.44, 0.08, 0], [-0.12, 0.08, 0.31], 0.068, 0.068, 'light');
    bar(g, color, [-0.12, 0.08, 0.31], [0.44, 0.08, -0.39], 0.068, 0.068, 'light');
  }
  bake(g, false);
  return g;
}
function pad(parent, color) {
  const g = group(parent);
  for (const side of [-1, 1]) {
    block(g, color, side * 1.14, 0.045, 0, 0.097, 0.064, 5.15, 'light');
    for (let i = -1; i <= 1; i++) {
      bar(
        g,
        color,
        [side * 0.92, 0.064, i * 1.43 + 0.42],
        [0, 0.064, i * 1.43 - 0.41],
        0.107,
        0.107,
        'light',
      );
    }
    block(g, color, side * 1.18, 0.41, 2.48, 0.076, 0.82, 0.076, 'light');
  }
  bake(g, false);
  return g;
}
function avenue(parent) {
  const cars = new Map();
  const stops = [pad(parent, mint), pad(parent, blue)];
  const building = new Map();
  function* rival(stage) {
    const holder = group(parent);
    holder.visible = false;
    const car = yield* buildRide(holder, stage.vehicle, true, false, stage.rival);
    car.root.visible = false;
    holder.visible = true;
    return car;
  }
  return (stage, race, t, dt) => {
    const id = stage.vehicle + '/' + stage.rival;
    if (!cars.has(id)) {
      // Prepare the rival during the walk back to the parked vehicle.
      if (!building.has(id)) building.set(id, rival(stage));
      const car = buildStep(building.get(id), !!race);
      if (!car) return;
      building.delete(id);
      shadow(car.root, 2.73, 4.75, true).position.y = 0.02;
      sign(car.root, stage.rival.toUpperCase(), 0, 2.45, 0, 2.2, 0.53, '#ffeaff', '#4a2060');
      cars.set(id, car);
    }
    if (!race) return;
    for (const [name, car] of cars) car.root.visible = name === id;
    const car = cars.get(id),
      a = race.rival;
    car.root.position.set(a.x, 0, -a.z);
    car.root.rotation.y = -a.yaw;
    car.animate(
      {
        x: race.enemy * 32,
        wheel: (race.enemy * 32) / 11,
        vx: race.enemySpeed * 16,
        grounded: true,
        steer: 0,
      },
      t,
      dt,
    );
    const goal = race.markers[race.next];
    for (const [i, mesh] of stops.entries()) {
      mesh.visible = !!goal && i === Number(!race.stage.stops);
      if (mesh.visible) {
        mesh.position.set(goal.x, 0, -goal.z);
        mesh.rotation.y = -goal.yaw;
      }
    }
  };
}
function demo(parent) {
  const dog = group(parent);
  const run = actor(dog, 'biscuit', 0, -28.4);
  const station = circle(parent, mint, 1.31, true);
  station.position.z = -25.35;
  const warning = group(parent);
  for (const s of [-1, 1]) {
    block(warning, red, s * 1.91, 1, 0, 0.083, 2, 0.09, 'light');
    block(warning, red, 0, 1 + s * 0.61, 0, 3.84, 0.049, 0.049, 'light');
  }
  sign(warning, 'SHOW THE TEST', 0, 1, 0.04, 2.62, 0.52, '#fff2cf', '#78243c');
  warning.position.z = -31.75;
  bake(warning, false);
  const pulse = circle(parent, red, 1, false);
  pulse.position.z = -25.35;
  let previous = 0;
  return (s, r, t, dt) => {
    const w = s.week;
    station.visible = w.checkpoint <= 1;
    dog.visible = w.checkpoint === 0;
    if (dog.visible) {
      if (s.city.life.perk === 0) run(t, dt, 'idle', -1.68, 0.64);
      else run(t, dt, 'run', r.dogX, r.dogX >= previous ? pi / 2 : -pi / 2);
      previous = r.dogX;
    }
    pulse.visible = w.checkpoint === 2;
    pulse.scale.setScalar(1.2 + (t % 1) * 2.44);
    warning.visible = w.checkpoint === 3 && w.answers[2] === 0 && !s.gate;
  };
}
function hearing(parent) {
  const check = circle(parent, mint, 0.85, true);
  const wave = circle(parent, red, 1.25);
  const stamp = group(parent);
  bar(stamp, mint, [-0.38, 0, 0], [-0.08, -0.23, 0], 0.074, 0.074, 'light');
  bar(stamp, mint, [-0.08, -0.23, 0], [0.39, 0.29, 0], 0.074, 0.074, 'light');
  bake(stamp, false);
  return (s, t) => {
    const q = s.pad;
    wave.position.set(q.x, 0.04, -q.z);
    wave.scale.setScalar(0.85 + 2.8 * (1 - s.timer / s.duration));
    check.position.set(q.x, 0, -q.z);
    stamp.position.set(q.x, 1.32 + 0.085 * Math.cos(t * 3), -q.z);
    stamp.visible = !s.onPad;
  };
}

// Stage both delegations together. Keep their places as each coworker
// takes the floor so the other signatories can react to the speaker.
function delegation(parent) {
  const root = group(parent),
    rigs = new Map();
  let current,
    start = 0,
    cast = [];
  return (r, t, dt) => {
    const debate = r?.seated && r.debate;
    root.visible = !!debate;
    if (!debate) {
      current = null;
      return false;
    }
    if (current !== debate) {
      current = debate;
      start = t;
      for (const { holder } of rigs.values()) holder.visible = false;
      cast = [];
      const people = debate.docket.flatMap((party) => party.members);
      const copies = new Map();
      for (const [i, p] of people.entries()) {
        const copy = copies.get(p.style) ?? 0;
        copies.set(p.style, copy + 1);
        const key = p.style + '/' + copy;
        if (!rigs.has(key)) {
          const holder = group(root);
          rigs.set(key, {
            holder,
            pose: employee(holder, 0, 0, p.style, 0, false, copy ? 'cosigner' : 'witness'),
          });
        }
        const rig = rigs.get(key);
        rig.holder.visible = true;
        const z = people.length > 4 ? 40.39 - 1.12 * i : 39.96 - (people.length < 4 ? 1.45 : 1.24) * i;
        const x = -3.25 - Math.sin((Math.PI * i) / people.length) * 1.27;
        cast.push({ p, rig, x, z, weight: 0 });
      }
    }
    for (const [i, member] of cast.entries()) {
      const {
        p,
        x,
        z,
        rig: { holder, pose },
      } = member;
      const speaking = p === debate.speaker && (r.reduced || r.cast?.testimony);
      const ally = debate.docket[debate.active].members.includes(p);
      const source = r.cast?.witness;
      const gaze = source && !speaking ? Math.atan2(z - source.z, Math.max(0.3, source.x - x)) : 0;
      const progress = r.reduced ? 1 : Math.min(1, Math.max(0, (t - start - i * 0.095) / 0.91));
      const walk = progress * progress * (3 - 2 * progress);
      member.weight += (Number(speaking) - member.weight) * (r.reduced ? 1 : 1 - Math.exp(-dt * 7));
      const move = member.weight;
      const px = x - 1.29 * (1 - walk) + 0.3 * move;
      holder.position.set(r.site.x + px, r.site.level, -r.site.z - z);
      holder.rotation.y = 1.51 - (z - 36.2) * 0.17;
      holder.scale.setScalar(debate.size > 4 ? 1.1 : 1.16);
      pose(t + i * 0.35, false, {
        motion: Math.sin(pi * progress),
        steps: walk * 6.4,
        speaking,
        listening: !speaking && !!r.cast,
        line: r.cast?.line,
        mood: ally ? 0.68 : -0.85,
        gaze,
        reduced: r.reduced,
        turn: 0.11 * move,
        gesture: move,
        raise: r.reduced ? 0 : move * walk * (0.57 + 0.21 * Math.sin(t * 3.52)),
      });
      if (speaking) r.advocatePoint = { x: px, z };
    }
    return true;
  };
}

// Friends step forward to speak beside the chair. Reuse the same
// wardrobe, face and glasses as the employee Miwl met in the city.
function testimony(parent) {
  const groups = delegation(parent);
  const root = group(parent),
    models = new Map();
  root.scale.setScalar(1.18);
  let active,
    start = 0;
  return (r, t, dt) => {
    if (groups(r, t, dt)) {
      root.visible = false;
      active = null;
      return;
    }
    const p = r?.testifying;
    root.visible = !!p;
    if (!p) {
      active = null;
      return;
    }
    if (p !== active) {
      active = p;
      start = t;
      if (!models.has(p.style)) {
        const holder = group(root);
        const pose = employee(holder, 0, 0, p.style, 0, false, 'witness');
        models.set(p.style, { holder, pose });
      }
      for (const [key, m] of models) m.holder.visible = key === p.style;
    }
    const u = r.reduced ? 1 : Math.min(1, (t - start) / 1.55);
    const walk = u * u * (3 - 2 * u);
    const x = -5.54 + 2.49 * walk,
      z = 39.93 - 0.38 * walk;
    root.position.set(r.site.x + x, r.site.level, -r.site.z - z);
    root.rotation.y = 1.47 - 0.64 * walk;
    const raise = r.reduced
      ? 0
      : Math.max(0, Math.min(1, (t - start - 1.09) * 2.8, (3.46 - t + start) * 2.8));
    models.get(p.style).pose(t, false, {
      motion: Math.sin(Math.PI * u),
      steps: walk * 12.2,
      gesture: walk,
      raise,
      speaking: r.cast?.testimony,
      listening: !r.cast?.testimony,
      line: r.cast?.line,
      mood: p.trust < 0 ? -0.9 : 0.8,
      gaze: r.cast?.testimony ? 0.47 : -0.18,
      shock: (r.cast?.shock || 0) * 0.47,
      reduced: r.reduced,
    });
    r.advocatePoint = { x, z };
  };
}

// Build uncommon actors on first use and keep only one set per city.
export function weekView(g, city) {
  const roads = group(g),
    floor = group(g),
    board = group(g),
    sky = group(g);
  const witness = testimony(g);
  const evidence = investigation(g, city);
  let race, trial, test, hoops;
  return (t, dt) => {
    const r = city.office,
      s = city.story;
    witness(r, t, dt);
    evidence(r, t);
    roads.visible = !!s.race;
    const stage = s.race?.stage ?? s.stage;
    if (stage?.vehicle) (race ??= avenue(roads))(stage, s.race, t, dt);
    floor.visible = !!s.floor;
    if (floor.visible) {
      floor.position.set(r.site.x, r.site.level, -r.site.z);
      (test ??= demo(floor))(s, r, t, dt);
    }
    board.visible = !!s.hearing;
    if (board.visible) {
      board.position.set(r.site.x, r.site.level, -r.site.z);
      (trial ??= hearing(board))(s, t);
    }
    sky.visible = !!s.stage?.flight && !r && !city.job;
    if (sky.visible) {
      hoops ??= petition.map((o) => {
        const g = group(sky, o.x, o.y, -o.z);
        ring(g, gold, 0, 0, 0, 3.36, 0.063, 'light', 42);
        ring(g, mint, 0, 0, 0, 3.55, 0.029, 'light', 42);
        bake(g, false);
        return g;
      });
      const target = city.destination;
      for (const o of petition) {
        const mesh = hoops[o.i];
        mesh.scale.setScalar(1 + s.ringBonus / 4.1);
        mesh.visible = o !== target && (s.id ? o.i >= s.sent && o.i < s.airGoal : !(s.mask & (1 << o.i)));
        if (mesh.visible) mesh.rotation.y = -Math.atan2(o.x - city.p.x, o.z - city.p.z);
      }
    }
  };
}
