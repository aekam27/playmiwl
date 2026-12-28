import assert from 'node:assert/strict';
import { T, angleTo, dispose, buildStep } from './dist/three/mesh.mjs';
import { owl, grip } from './dist/three/miwl.mjs';
import { transfer, sampleTransfer } from './dist/boarding.mjs';
import { passengerStop, movePassengers } from './dist/passenger-motion.mjs';
import { passenger, posePassenger } from './dist/three/passenger.mjs';
import { Boarding } from './dist/three/boarding.mjs';
import { coupe } from './dist/three/coupe.mjs';
import { Gait } from './dist/three/gait.mjs';
import { MeetingMotion } from './dist/three/meeting-motion.mjs';
import { ride, buildRide } from './dist/three/actors.mjs';
import { Performance, conversation, meetingCast, noticed, cutIn } from './dist/three/acting.mjs';
import { employee } from './dist/three/furniture.mjs';
import { daylight, followShadow } from './dist/three/daylight.mjs';
import { straightenGlasses, Pendulum } from './dist/three/home-motion.mjs';
import { alarmBeat, alarmClock } from './dist/three/alarm.mjs';
import { DeskMotion, tally } from './dist/three/tally.mjs';
import { placeCup, drink, taste } from './dist/three/espresso.mjs';
import { mirror, vanityView } from './dist/three/vanity.mjs';
import { reflections, reflectCity } from './dist/three/reflections.mjs';
import { towers, volumes } from './dist/roam.mjs';
import { landmark, buildLandmark, hasMarquee, approachView } from './dist/three/landmarks.mjs';

// Geometry and joint transforms run in Node. Skip only the canvas paint calls
// used to make the texture maps. No WebGL context or network access is needed.
const gradient = () => ({ addColorStop() {} });
const paint = {
  createLinearGradient: gradient,
  createRadialGradient: gradient,
  fillRect() {},
  strokeRect() {},
  fillText() {},
  translate() {},
  rotate() {},
  beginPath() {},
  arc() {},
  fill() {},
  moveTo() {},
  lineTo() {},
  quadraticCurveTo() {},
  bezierCurveTo() {},
  stroke() {},
};
globalThis.document = {
  createElement(tag) {
    assert.equal(tag, 'canvas');
    return { getContext: () => paint };
  },
};

const actor = owl(null);
const size = (object) => new T.Box3().setFromObject(object, true).getSize(new T.Vector3());
let time = 0;
function animate(p, frames, rig = actor) {
  for (let i = 0; i < frames; i++) rig.animate(p, (time += 1 / 60), 1 / 60, false);
}
const idle = { vx: 0, vy: 0, vs: 0, grounded: true };
{
  const room = new T.Group(),
    clock = alarmClock(room);
  const morning = { inBed: true, progress: 0, city: { settings: { reduced: false } } };
  const ring = alarmBeat(morning, 0.18),
    peek = alarmBeat(morning, 1.6);
  assert.ok(ring.ring > 0.9 && ring.recoil > 0.9 && !ring.peek);
  assert.ok(peek.peek > 0.9 && !peek.ring);
  clock(450, ring);
  assert.ok(room.children[0].position.y > 1.145);
  assert.equal(alarmBeat({ ...morning, inBed: false }, 0.18), null);
  assert.equal(alarmBeat({ ...morning, progress: 0.2 }, 0.18), null);
  morning.city.settings.reduced = true;
  const quiet = alarmBeat(morning, 0.18);
  assert.equal(quiet, null);
  clock(455, quiet);
  assert.equal(room.children[0].position.y, 1.145);
  dispose(room);
}
{
  const desk = new T.Group(),
    render = tally(desk);
  const motion = new DeskMotion(),
    quarter = Math.PI / 2;
  const d = {
    checking: true,
    seated: true,
    active: true,
    phase: 'work',
    feedback: -0.216,
    rows: 0,
    elapsed: 0.6,
  };
  motion.update(d, 1 / 60, false);
  assert.ok(Math.abs(motion.angle(0, 0) + quarter) < 1e-6);
  d.rows = 1;
  d.feedback = 0.1;
  motion.update(d, 1 / 60, false);
  assert.ok(motion.angle(0, 1) > quarter);
  d.feedback = 0;
  d.rows = 2;
  motion.update(d, 1 / 60, false);
  assert.equal(motion.angle(1, 2), quarter);
  Object.assign(d, { rows: 3, checking: false, phase: 'done' });
  for (let frame = 0; frame <= 33; frame++) {
    d.elapsed = frame / 60;
    motion.update(d, 1 / 60, false);
    render(motion, d.rows);
  }
  assert.ok(motion.glance > 0.9);
  motion.update(d, 1 / 60, true);
  assert.equal(motion.glance, 0);
  assert.equal(motion.angle(2, 3), quarter);
  motion.update({ ...d }, 1 / 60, false);
  assert.equal(motion.glance, 0, 'Restoring a completed report should not replay the wink');
  dispose(desk);
}
{
  const mug = new T.Group(),
    pivot = new T.Vector3(0, 0, 1.27),
    beak = new T.Vector3(0.61, 1.15, 1.47);
  const angles = [];
  for (const hz of [30, 60, 120]) {
    const strap = new Pendulum();
    for (let i = 0; i < hz / 2; i++) strap.step(0.45, 1 / hz);
    angles.push(strap.angle);
    for (let i = 0; i < 2 * hz; i++) {
      strap.step(0, 1 / hz);
      const f = i / (2 * hz - 1);
      placeCup(mug, pivot, beak, f, drink(f), taste(f));
      assert.ok(Number.isFinite(mug.position.length()));
      if (mug.position.z < 0.53) assert.ok(mug.position.y >= 1.378 - 1e-6, 'Mug should clear the tray');
      if (drink(f) === 1) {
        const rim = mug.localToWorld(new T.Vector3(0, 0.156, 0.151));
        assert.ok(rim.distanceTo(beak) < 1e-6, 'Mug should pivot around the beak during both gulps');
      }
    }
    assert.ok(Math.abs(strap.angle) < 1e-6);
  }
  assert.ok(angles[0] > 0.4 && Math.max(...angles) - Math.min(...angles) < 1e-8);
}
{
  const scene = new T.Scene();
  scene.fog = new T.FogExp2(0);
  scene.background = new T.Color();
  const key = new T.DirectionalLight(),
    rim = new T.DirectionalLight(),
    fill = new T.HemisphereLight();
  const cycle = daylight(scene, key, rim, fill, new T.PointLight());
  const reflect = reflections(scene, volumes, {});
  const shader = { uniforms: {}, fragmentShader: '' };
  reflectCity(shader);
  const { cityNight, cityRoofs, citySun, cityAtlas } = shader.uniforms;
  for (const hour of [0, 5.4, 7.5, 12, 15, 17.5, 18.9, 21.2, 24]) {
    const light = cycle({ hour }, false, false);
    reflect(light);
    scene.onBeforeRender();
    for (const b of volumes) assert.ok(Math.abs(cityRoofs.value[b.site.row * 4 + b.site.col] - b.h) < 0.001);
    assert.equal(cityNight.value, light.moon);
    assert.ok(citySun.value.equals(light.orb));
    scene.onAfterRender();
    assert.equal(cityNight.value, -1, 'other worlds retain their own sky');
    assert.equal(cityAtlas.value, null);
    const axis = new T.Vector3().crossVectors(key.up, light.orb).normalize();
    const up = new T.Vector3().crossVectors(light.orb, axis);
    for (const x of [-96.07, -2.35, 18.2, 153.91]) {
      followShadow(key, light.orb, x, 26.5, -15.88);
      const target = key.target.position;
      assert.ok(key.position.clone().sub(target).normalize().distanceTo(light.orb) < 1e-8);
      const { mapSize, camera } = key.shadow;
      for (const dir of [axis, up]) {
        const pixel = (target.dot(dir) * mapSize.x) / (camera.right - camera.left);
        assert.ok(Math.abs(pixel - Math.round(pixel)) < 1e-7, 'shadow texels should stay aligned');
      }
    }
  }
  const camera = new T.PerspectiveCamera(58, 1, 0.1, 100);
  const rig = new T.Group(),
    glass = mirror(scene, 0, 0xffaa00);
  scene.add(rig, key, rim, fill);
  const view = vanityView(scene, rig),
    prior = {},
    background = scene.background;
  let current = prior,
    draws = 0;
  const renderer = {
    shadowMap: { autoUpdate: true },
    getRenderTarget: () => current,
    setRenderTarget: (t) => {
      current = t;
    },
    render: (_, eye) => {
      draws++;
      assert.ok(eye.layers.test(rig.layers) && !eye.layers.test(glass.layers));
      assert.ok(eye.projectionMatrix.elements.every(Number.isFinite));
      assert.equal(current.texture, glass.material.map);
      assert.equal(renderer.shadowMap.autoUpdate, false);
      throw Error('interrupted render');
    },
  };
  camera.position.set(-2, 2.24, -3);
  camera.lookAt(0, 2.24, 10);
  view.draw(renderer, camera, glass, 1, true);
  assert.equal(draws, 0, 'mirror outside the view should be free');
  camera.lookAt(0, 1, -6.12);
  assert.throws(() => view.draw(renderer, camera, glass, 2, true), /interrupted render/);
  assert.equal(current, prior);
  assert.equal(scene.background, background);
  assert.equal(renderer.shadowMap.autoUpdate, true);
  view.dispose();
}
{
  const character = owl(null);
  for (const hz of [30, 60, 120]) {
    let low = 0,
      high = 0;
    for (let i = 0; i <= hz; i++) {
      const f = i / hz;
      character.animate(idle, f, 1 / hz, false);
      straightenGlasses(character, f);
      const frames = character.face.frames;
      low = Math.min(low, frames.position.y);
      high = Math.max(high, frames.position.y);
      if (f > 0.46 && f < 0.64) {
        const rim = frames.localToWorld(new T.Vector3(-0.368, -0.048, 0.506));
        assert.ok(character.tips[0].getWorldPosition(new T.Vector3()).distanceTo(rim) < 0.152);
      }
    }
    assert.ok(low < -0.079 && high > 0.021);
    assert.equal(character.face.frames.position.y, 0);
  }
}
console.log('Harbour lighting, stable shadow grid, mirror isolation and glasses gesture passed.');
animate({ ...idle, vx: -200 }, 60);
animate(idle, 45);
const head = size(actor.head),
  rest = size(actor.root);
assert.ok(head.x > 0.95 && head.y > 0.8 && head.z > 1, 'head has depth from beak to nape');
assert.ok(rest.y > 1.65 && rest.z > 1, 'standing body');
animate({ ...idle, grounded: false, soaring: true }, 38);
const span = size(actor.root);
assert.ok(span.x > rest.x * 1.35, 'wings spread in flight');
animate(idle, 60);
assert.ok(size(actor.root).x < span.x * 0.86, 'wings fold after landing');

// Heading follows travel around the whole compass, with no camera parameter.
for (const [vx, vs, angle] of [
  [0, 200, Math.PI / 2],
  [200, 0, Math.PI],
  [0, -200, -Math.PI / 2],
  [-200, 0, 0],
]) {
  animate({ ...idle, vx, vs }, 50);
  assert.ok(Math.abs(angleTo(actor.root.rotation.y, angle)) < 0.001);
}
for (const bike of [true, false]) {
  const chassis = new T.Group(),
    pilot = owl(chassis, true);
  grip(chassis, bike);
  animate({ ...idle, vx: 530, steer: -0.8 }, 24, pilot);
  assert.equal(pilot.root.rotation.y, Math.PI);
  assert.ok(size(chassis).z > 1);
}

// A planted foot must not move along the road. Include refresh rates
// where the number of physics steps per displayed frame changes.
for (const speed of [3.7, 6.85, 10.85]) {
  let reference;
  for (const hz of [30, 60, 90, 120, 144]) {
    const gait = new Gait(),
      foot = new T.Group();
    let last,
      samples = 0;
    for (let i = 1; i <= hz * 3; i++) {
      const steps = Math.floor((i * 120) / hz) - Math.floor(((i - 1) * 120) / hz);
      const dt = steps / 120;
      gait.update(speed * dt, dt, true, false);
      gait.foot(foot, -1, 0, 0);
      const worldZ = (speed * Math.floor((i * 120) / hz)) / 120 + foot.position.z;
      if (i > hz && gait.phase < gait.contact) {
        if (steps && last !== undefined) {
          assert.ok(Math.abs(worldZ - last) < 1e-6, 'foot slides during contact');
          samples++;
        }
        last = worldZ;
      } else last = undefined;
    }
    assert.ok(samples > 0);
    reference ??= gait.phase;
    assert.ok(Math.abs(gait.phase - reference) < 1e-8);
  }
}
animate({ ...idle, vx: 215, travel: 0 }, 45);
assert.ok(actor.gait.weight < 1e-5, 'feet stop even with a movement key held against a wall');
animate({ ...idle, grounded: false, glide: true, vy: 320 }, 30);
const wrist = actor.limbs[0].lift.wrist;
assert.ok(Math.abs(wrist.rotation.x) > 0.001, 'outer feathers trail the forearm');
for (let i = 17; i > 0; i--) animate({ ...idle, grounded: false, glide: true, vy: 320, altitude: i / 6 }, 1);
assert.ok(actor.limbs[0].leg.position.z > 0.14, 'feet reach forward before contact');
animate({ ...idle, altitude: 0 }, 3);
assert.equal(actor.limbs[0].leg.position.y, 0.063, 'feet are planted while the wings fold');
assert.ok(actor.body.position.y < -0.04, 'landing absorbs the drop');
animate(idle, 55);
assert.ok(Math.abs(actor.body.position.y) < 0.014 && Math.abs(wrist.rotation.x) < 0.001);

const meeting = new MeetingMotion();
const room = { seated: false, week: { day: 0, page: 'choice' }, p: { z: 35.35 } };
const shift = { reviewed: true, proof: true };
const city = {
  settings: { reduced: false },
  p: { x: 0, z: 33.98 },
  office: room,
  story: room.week,
  shuttle: room.week,
  firstShift: { street: shift },
};
const advance = (frames) => {
  for (let i = 0; i < frames; i++) meeting.update(city, 1 / 60);
};
advance(1);
city.p.z = room.p.z;
room.seated = true;
advance(10);
assert.ok(meeting.z > 33.98 && meeting.z < city.p.z && meeting.hop > 0.2);
const midway = meeting.z;
room.seated = false;
city.p.z = 33.98;
advance(1);
assert.ok(Math.abs(meeting.z - midway) < 0.04, 'standing up mid-hop starts at the rendered position');
advance(24);
assert.equal(meeting.z, 33.98);
room.seated = true;
city.p.z = room.p.z;
advance(60);
assert.ok(meeting.present > 0.95 && meeting.seat === 1);
room.testifying = {};
room.advocatePoint = { x: -3, z: 39.55 };
advance(108);
assert.ok(meeting.turn > 0.5, 'looks toward the witness');
assert.ok(meetingCast(room, meeting).testimony);
advance(144);
assert.ok(meetingCast(room, meeting).speaking, 'the boss picks up after the witness stops');
shift.proof = false;
advance(75);
assert.ok(meeting.slump > 0.9 && meeting.present < 0.01);
room.week.page = 'won';
room.verdict = 'win';
advance(48);
assert.ok(meeting.pride > 0.94 && meeting.slump < 0.01);
city.settings.reduced = true;
advance(1);
assert.equal(meeting.hop + meeting.pride + meeting.present + meeting.turn, 0);
room.reduced = true;
assert.equal(meetingCast(room, meeting), null);

// Different wardrobes share timing rules, not a speech clock. Check the
// eyes lead the head, listeners react later and a line plays only once.
for (const hz of [30, 60, 120]) {
  const actor = new Performance(0),
    listener = new Performance(1);
  const line = { speaking: true, whisper: true, gaze: 0.85, line: 'credit' };
  let stress = 0,
    nod = 0,
    quiet = 0;
  for (let i = 0; i <= 4 * hz; i++) {
    const t = i / hz;
    actor.update(t, line);
    listener.update(t, { line: 'credit', listening: true });
    if (i === 1) assert.ok(actor.eyes > actor.neck);
    if (t < 0.48) stress = Math.max(stress, actor.gesture);
    if (t > 0.5 && t < 1.2) nod = Math.max(nod, listener.nod);
    if (t > 3.6) quiet = Math.max(quiet, actor.syllable, actor.gesture, actor.hush);
    assert.equal(listener.syllable, 0);
  }
  assert.ok(stress > 0.76 && nod > 0.75 && quiet < 0.005);
  const reply = { ...line, line: 'evidence' };
  for (let i = 1; i <= hz / 2; i++) actor.update(4 + i / hz, reply);
  assert.ok(actor.hush > 0.96 && actor.gesture > 0.32, 'new line restarts speech');
  actor.update(5, { ...reply, reduced: true, shock: 1, laugh: 1 });
  assert.equal(actor.hush + actor.shock + actor.amused + actor.syllable, 0);
}
// The listener sees Miwl first. Both turn back to their work without
// leaving the next line or the reduced-motion pose frozen mid-flinch.
assert(noticed(1.04, false) > 0.95 && noticed(1.04, true) < 0.1);
assert.equal(noticed(2.56, false) + noticed(2.56, true), 0);
{
  const actor = new Performance();
  const aside = { aside: -1, speaking: true, whisper: true };
  for (let i = 0; i < 42; i++) actor.update(i / 60, { ...aside, sharedAge: i / 60 });
  assert(actor.hush > 0.95 && actor.lean > 0.98 && actor.side === -1);
  for (let i = 42; i < 92; i++) actor.update(i / 60, { ...aside, sharedAge: i / 60 });
  assert(actor.hush < 0.2 && !actor.lean && actor.catchEye === 1);
  actor.update(1.6, { ...aside, reduced: true });
  assert.equal(actor.lean + actor.catchEye + actor.shock + actor.hush, 0);
  assert(cutIn({ attacker: 'byte', phase: 'mute', elapsed: 0.57 }).press > 0.9);
  const stamp = { attacker: 'vesper', phase: 'react', elapsed: 0.48 };
  assert(cutIn({ ...stamp, success: true }).recoil > 0.95);
  assert(cutIn({ ...stamp, success: false }).smug > 0.9);
  assert.equal(cutIn({ ...stamp, success: false }).recoil, 0);
}
const social = { talking: {}, current: { trust: 2 }, gesture: { kind: 'joke', at: 0 }, city: { time: 0.62 } };
assert.ok(conversation(social).laugh > 0.99);
social.gesture.kind = 'swear';
assert.ok(!conversation(social).speaking && conversation(social).mood < 0);
social.gesture = null;
assert.equal(conversation(social).mood, 1);

const colleague = new T.Group();
const act = employee(colleague, 0, 0, 1, 0, true, 'desk');
const speaker = new Performance(1);
const other = new Performance(2);
for (let i = 0; i < 160; i++) {
  act(
    i / 60,
    false,
    { speaking: true, whisper: true, mood: 1, turn: -0.8, aside: -1, sharedAge: i / 60 },
    speaker,
  );
  act(i / 60, false, { listening: true, mood: -1, turn: 0.7, aside: 1, sharedAge: i / 60 }, other);
}
assert.ok(speaker.turn < -0.7 && other.turn > 0.6 && other.syllable === 0);
colleague.updateMatrixWorld(true);
colleague.traverse((part) => assert.ok(part.matrixWorld.elements.every(Number.isFinite)));

const bike = ride(new T.Group(), 'bike', false, true);
const riding = { ...idle, x: 35.2, steer: 1, vx: 320, wheel: 3.2, turbo: true };
animate(riding, 40, bike);
assert.ok(bike.chassis.rotation.z < -0.35 && bike.chassis.rotation.x > 0);
for (const wheel of bike.wheels) assert.equal(wheel.rotation.z, bike.chassis.rotation.z);
bike.animate({ ...riding, grounded: false }, time, 1 / 30);
for (let i = 0; i < 20; i++) bike.animate({ ...idle, wheel: 3.2, impact: 1 }, (time += 0.06), 0.06);
assert.ok(Math.abs(bike.chassis.position.y) < 0.001 && Math.abs(bike.chassis.rotation.z) < 0.001);
console.log('Miwl movement, flight, chair transitions, meeting reactions and bike suspension passed.');
console.log('Speech timing, listener reactions, trust, reduced motion and shared coworker rigs passed.');

// A complete round trip uses the same door and boot contacts at any
// frame rate, even when the vehicle is parked diagonally.
{
  const scene = new T.Group(),
    rig = new T.Group();
  scene.add(rig);
  const walker = owl(rig);
  const movement = new Boarding(walker);
  const shade = { material: {}, position: new T.Vector3() };
  const vehicle = { x: 7, z: -13, yaw: 0.916 };
  const c = Math.cos(vehicle.yaw),
    s = Math.sin(vehicle.yaw);
  const mock = { settings: {}, obstacle: () => null };
  for (const bike of [true, false]) {
    mock.bike = bike ? vehicle : null;
    Object.assign(vehicle, { w: bike ? 1.02 : 1.92, d: bike ? 2.31 : 3.95 });
    const model = bike ? ride(scene, 'bike') : coupe(scene, false, false, undefined, true);
    model.root.position.set(vehicle.x, 0, -vehicle.z);
    model.root.rotation.y = -vehicle.yaw;
    for (const side of [-1, 1]) {
      const curb = { x: vehicle.x + side * c * 2.15, z: vehicle.z - side * s * 2.15, y: 0 };
      const enter = transfer({ ...mock, p: curb, yaw: 0 }, vehicle);
      const exit = transfer({ ...mock, p: vehicle, yaw: vehicle.yaw }, vehicle, curb);
      assert.equal(enter.side, side);
      assert.equal(enter.duration, exit.duration);
      for (const hz of [30, 60, 120]) {
        const dt = 1 / hz;
        for (let i = 0; i <= Math.ceil(enter.duration * hz); i++) {
          enter.t = Math.min(enter.duration, i * dt);
          exit.t = exit.duration - enter.t;
          sampleTransfer(enter);
          sampleTransfer(exit);
          for (const k of ['worldX', 'worldZ', 'open', 'height']) assert(Math.abs(enter[k] - exit[k]) < 1e-7);
          if (!bike) {
            if (enter.seatTime > 0.38 && enter.seatTime < 0.62) assert(enter.open === 1);
            if (enter.seatTime > 0.96 || enter.seatTime < 0.1) assert(!enter.open);
          }
          const p = { ...idle, occupied: false, transfer: enter, wheel: 0, x: 0 };
          if (bike) movement.helmet(model, false, enter);
          model.animate(p, i * dt, dt);
          movement.prepare(enter, p, 0);
          walker.animate(p, i * dt, dt, false, true);
          rig.position.set(enter.worldX, enter.height, -enter.worldZ);
          shade.material.opacity = 1;
          movement.pose(walker, rig, shade, enter, model, false);
          if (!bike) {
            assert.equal(model.doors[-side].pivot.rotation.y, 0);
            assert(Math.abs(model.doors[side].pivot.rotation.y - side * enter.open * enter.swing) < 1e-7);
          }
          if (bike && enter.seatTime > 0.585 && enter.seatTime < 0.65) {
            const boot = walker.limbs.find((a) => a.s === side).leg;
            const over = model.chassis.worldToLocal(boot.getWorldPosition(new T.Vector3()));
            assert(over.y > 1.05 && over.z > 0.62);
          }
        }
        scene.updateMatrixWorld(true);
        scene.traverse((part) => assert(part.matrixWorld.elements.every(Number.isFinite)));
        const seat = model.chassis.worldToLocal(walker.root.getWorldPosition(new T.Vector3()));
        assert(seat.distanceTo(model.pilot.root.position) < 0.0001);
        if (bike) {
          movement.helmet(model, true);
          assert.equal(model.pilot.face.cap.parent, model.pilot.face.head);
        }
        movement.reset(walker);
        assert(!movement.support.visible);
      }
    }
  }
  console.log('Both sides, hinged panels, boots, helmet and seat alignment passed at 30, 60 and 120 Hz.');
}

// Walkers use the same door and seat in either direction. Probe the
// articulated hands against actual handles rather than a parallel model.
{
  const scene = new T.Group();
  const model = coupe(scene, false, false, undefined, true);
  const car = { x: 4, z: 5, yaw: -1.31 };
  const city = { car, settings: {}, obstacle: () => null };
  const person = passenger(model.chassis, 1);
  model.root.position.set(car.x, 0, -car.z);
  model.root.rotation.y = -car.yaw;
  for (const side of [-1, 1]) {
    const pool = {
      city,
      trip: { ids: [11] },
      aboard: [],
      seatSide: () => side,
      waiting: () => ({ x: car.x + side * 4 * Math.cos(car.yaw), z: car.z - side * 4 * Math.sin(car.yaw) }),
    };
    for (const rate of [30, 60, 120])
      for (const enter of [true, false]) {
        const a = passengerStop(pool, [11], enter),
          r = a.riders[0];
        const events = [];
        let outside = 0,
          inside = 0;
        for (let k = 0; k <= Math.ceil(a.duration * rate); k++) {
          movePassengers(a, k ? 1 / rate : 0, events);
          model.animate({ ...idle, passengers: a, occupied: true, wheel: 0, x: 0 }, a.t, 1 / rate);
          person.act(a.t, false, { steps: r.stride, motion: r.pace, mood: 0.38 });
          posePassenger(person, model, side, r, false);
          const { panel, pivot } = model.doors[side];
          assert.equal(model.doors[-side].pivot.rotation.y, 0);
          assert.equal(pivot.rotation.y, side * r.open * r.swing);
          const outer = r.u >= 0.124 && r.u <= 0.218,
            inner = r.u >= 0.359 && r.u <= 0.757;
          if (outer || inner) {
            if (outer) outside++;
            else inside++;
            const hand = person.rig.arms.find((j) => j.s === (outer ? side : -side));
            const palm = hand.elbow.localToWorld(new T.Vector3(0, -0.314, 0.038));
            const grip = panel.localToWorld(
              new T.Vector3(side * (outer ? 0.88 : 0.49), outer ? 0.532 : 0.623, outer ? 0.342 : 0.42),
            );
            assert(palm.distanceTo(grip) < 0.093, 'The hand lost the door at ' + r.u);
          }
          if (r.u === 1)
            assert(person.g.position.distanceTo(new T.Vector3(side * 0.344, 0.40255, 0.928)) < 1e-6);
          if (r.walk < 1) assert(r.x * side > 1.32);
        }
        assert(inside && outside);
        assert.equal(r.open, 0);
        assert.deepEqual(events, [['unlatch'], ['shutDoor']]);
      }
  }
  scene.updateMatrixWorld(true);
  scene.traverse((part) => assert(part.matrixWorld.elements.every(Number.isFinite)));
  console.log('Passengers follow both handles and settle into the same seats at 30, 60 and 120 Hz.');
}

// Keep one texture for all twelve sites, even as the lobby cycles out of range.
{
  const original = T.TextureLoader.prototype.load;
  const labels = new Set();
  const seen = [];
  T.TextureLoader.prototype.load = function (url) {
    seen.push(url);
    return new T.Texture({ width: 1024, height: 768 });
  };
  paint.strokeRect = () => {};
  paint.fillText = (text) => labels.add(text);
  try {
    // A cold ride and a sign should both yield before the next frame.
    // Resuming mid-build must also work when the player arrives early.
    for (const kind of ['bike', 'rally']) {
      const parent = new T.Group();
      const task = buildRide(parent, kind, false, true);
      assert.equal(buildStep(task, false), undefined);
      const model = buildStep(task, true);
      assert.equal(model.wheels.length, kind === 'bike' ? 2 : 4);
      assert.equal(parent.children.length, 1);
      model.animate(riding, time, 1 / 30);
      parent.updateMatrixWorld(true);
      parent.traverse((node) => assert.ok(node.matrixWorld.elements.every(Number.isFinite)));
      dispose(parent);
    }
    for (const site of towers) {
      const parent = new T.Group();
      let update;
      if (hasMarquee(site)) {
        const task = buildLandmark(parent, site);
        let frames = 0;
        while (!update && frames++ < 24) {
          update = buildStep(task, false);
          assert.equal(parent.children[0].visible, false, 'no partial signage');
        }
        assert.ok(frames > 2 && typeof update === 'function');
      } else update = landmark(parent, site);
      const root = parent.children[0],
        lens = new T.PerspectiveCamera();
      lens.position.set(site.x, 3, -site.z + 18);
      lens.updateMatrixWorld();
      const m = {
        mode: 'walk',
        p: { x: site.x, y: 0, z: site.z - 12 },
        look: 0,
        pitch: 0,
        settings: {},
        desk: { show: {} },
        firstShift: {},
        after: {},
        people: {},
        events: [],
      };
      const frame = (t) => update(m, t, { moon: 0 }, lens);
      frame(0);
      const pose = () => {
        root.updateMatrixWorld(true);
        const values = [];
        root.traverseVisible((p) => {
          assert.ok(p.matrixWorld.elements.every(Number.isFinite));
          assert.equal(p.userData.tint, undefined, 'unbatched primitive');
          values.push(...p.matrixWorld.elements);
        });
        return values;
      };
      const start = pose();
      const bounds = new T.Box3().setFromObject(root, true);
      assert.ok(
        bounds.min.y > 1.5 && bounds.max.x < site.x + 8.1 && bounds.min.x > site.x - 8.1,
        site.building,
      );
      assert.ok(bounds.max.z + site.z < 3.6, site.building);
      const big = hasMarquee(site);
      assert.equal(approachView(m, towers, 0, 1), big ? 1 : 0);
      assert.equal(approachView({ ...m, ride: true }, towers, 0, 1), 0);
      assert.equal(approachView({ ...m, look: 0.8 }, towers, 0, 1), 0);
      assert.equal(approachView(m, towers, 1, 0), 0);
      assert.equal(approachView({ ...m, p: { x: site.x, z: site.z - 3 } }, towers, 0, 1), 0);
      assert.equal(approachView({ ...m, mode: 'air' }, towers, 0, 1), 0);
      frame(1.3);
      frame(1.34);
      frame(1.35);
      frame(2);
      if (big) assert.notDeepEqual(pose(), start);
      assert.deepEqual(m.events, site.building === 'The Exchange' ? [['stamp']] : []);
      if (site.building === 'North Gate') {
        assert.ok(labels.has('0 RIDERS'));
        assert.ok(!labels.has('12 RIDERS'));
        m.firstShift = { street: { reviewed: true }, credited: true };
        frame(2);
        assert.ok(labels.has('12 RIDERS'));
      }
      m.events.length = 0;
      m.settings.reduced = true;
      assert.equal(approachView(m, towers, 0, 1), 0);
      frame(1.3);
      frame(1.34);
      assert.deepEqual(pose(), start);
      assert.deepEqual(m.events, []);
      m.settings.reduced = false;
      lens.position.z = -site.z - 1;
      frame(1.3);
      frame(1.34);
      assert.equal(root.visible, false);
      assert.deepEqual(m.events, []);
      dispose(parent);
    }
    assert.deepEqual(seen, ['art/wayfinding.webp']);
  } finally {
    T.TextureLoader.prototype.load = original;
  }
  console.log('Office landmarks, wayfinding, shuttle proof, stamp timing and camera limits passed.');
}
