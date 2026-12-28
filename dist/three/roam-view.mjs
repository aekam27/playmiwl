import { T, pi, group, shadow, dispose, clamp, damp, angleTo } from './mesh.mjs';
import { mix, bell, artMap } from './surface.mjs';
import { pigment } from './cast.mjs';
import { response } from './response.mjs';
import { slideGag } from './slide.mjs';
import { Boarding } from './boarding.mjs';
import { MeetingMotion } from './meeting-motion.mjs';
import { alarmBeat } from './alarm.mjs';
import { DeskMotion } from './tally.mjs';
import { faceDesk, poseDesk, frameDesk } from './office-routine.mjs';
import { projector, framePresentation } from './presentation.mjs';
import { cafeteria, faceLunch, frameLunch } from './cafeteria.mjs';
import { conversation, meetingCast } from './acting.mjs';
import { commute } from './commute.mjs';
import { buildRide, owl } from './actors.mjs';
import { harbour } from './harbour.mjs';
import { buildCoupe } from './coupe.mjs';
import { homes } from '../carpool.mjs';
import { framePassengers } from './passenger.mjs';
import { frameArrival } from './office-arrival.mjs';
import { GunView } from './out-of-office.mjs';
import { passengers } from './carpool.mjs';
import { buildings } from '../house.mjs';
import { workKit, atStation, onMattress, frameRoom, straightenGlasses } from './home-motion.mjs';
import { upgrades } from './kits.mjs';
import { towers, towerWalls, lots, dist } from '../roam.mjs';
import { approachView } from './landmarks.mjs';

import { daylight, followShadow } from './daylight.mjs';
import { vanityView } from './vanity.mjs';
import { closeup } from './eastbank.mjs';
import { districtWalls } from '../after-hours.mjs';
// Include the roof overhang in the camera sweep when backing out.
const obstacles = [
  ...homes,
  ...buildings.map((b) => ({ ...b, w: b.w + 1.8, d: b.d + 1.9 })),
  ...districtWalls,
  ...towerWalls,
  ...lots.filter((o) => o.tree),
];
const ease = (n) => T.MathUtils.smoothstep(n, 0, 1);
// Sweep the lens boom from Miwl to its ideal location. Snap inward to
// protect the near plane but damp the return after clearing a corner.
export function clearance(p, s, c, length, y) {
  let room = length;
  for (const b of obstacles) {
    const x = p.x - b.x,
      z = p.z - b.z,
      w = b.w / 2 + 0.24,
      d = b.d / 2 + 0.24;
    if (p.y + 1 > b.h || Math.abs(x) > w + length || Math.abs(z) > d + length) continue;
    if (Math.abs(x) < w && Math.abs(z) < d) continue;
    let lo = 0,
      hi = length;
    for (const [coord, half, slope] of [
      [x, w, s],
      [z, d, c],
    ]) {
      if (Math.abs(slope) < 0.0001) {
        if (Math.abs(coord) > half) hi = -1;
        continue;
      }
      const a = (coord - half) / slope,
        b = (coord + half) / slope;
      lo = Math.max(lo, Math.min(a, b));
      hi = Math.min(hi, Math.max(a, b));
    }
    if (lo <= hi && p.y + 1 + ((y - 1) * lo) / length < b.h + 0.16) room = Math.min(room, lo);
  }
  return Math.max(0.15, room);
}
export class CityView {
  constructor(host, city) {
    this.host = host;
    this.city = city;
    const scene = (this.scene = new T.Scene());
    this.lens = new T.PerspectiveCamera(56, 1, 0.132, 585);
    const key = (this.key = new T.DirectionalLight(0xffe4bd, 2.01));
    key.castShadow = true;
    key.shadow.mapSize.setScalar(host.budget.shadow || 512);
    Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 0.25, far: 47 });
    key.shadow.normalBias = 0.028;
    key.shadow.bias = -0.00022;
    const rim = new T.DirectionalLight(0x91d8ff, 1.47);
    rim.position.set(6, 8, -11);
    this.warm = new T.PointLight(0xffb365, 9, 7);
    const fill = new T.HemisphereLight(0xe1f0ff, 0xffbfab, 1.46);
    scene.add(key, key.target, rim, this.warm, fill);
    this.solar = daylight(scene, key, rim, fill, this.warm);
    // These sheets are shared by gates, signs, posters and the cafe. Have
    // them decoding while the owl and the first environment are assembled.
    this.sheets = [artMap('wayfinding'), artMap('night-shift')];
    // The portrait enters view partway through getting up. Start its
    // decode now, but never hold the first frame for an optional image.
    if (city.atHome) this.sheets.push(artMap('miwl-portraits'), artMap('harbour-sunrise'));
    this.environment = harbour(group(scene), scene, city, (entry) => {
      if (!this.entryReady && !this.entryWarmup) this.entryWarmup = this.warmGraphics(false, entry);
    });
    this.rig = group(scene);
    this.owl = owl(this.rig);
    this.boarding = new Boarding(this.owl);
    this.owl.deskMotion = new DeskMotion();
    this.kit = workKit(this.owl);
    this.vanity = vanityView(scene, this.rig);
    this.trackStep = false;
    this.footTime = city.time;
    this.previousStep = new T.Vector2();
    this.closeHome = this.homePan = this.homeLead = this.driveway = 0;
    this.cabin = 0;
    this.backseatView = 0;
    this.cabinSide = -1;
    this.shade = shadow(scene, 1.79, 1.28);
    this.commute = commute(scene);
    this.slide = slideGag(scene);
    this.meeting = new MeetingMotion();
    this.vehicles = [];
    this.deferStreet = city.atHome && (!host.budget.software || city.routine.inBed);
    this.pending = this.prepareStreet();
    this.angle = city.yaw;
    this.aim = new T.Vector3();
    this.boardAim = new T.Vector3();
    this.recoil = this.startle = this.checkMirror = 0;
    this.still = this.fidget = this.resting = 0;
    this.lastSpeaker = null;
    this.anchor = new T.Vector3();
    this.lounge = 0;
    this.length = 5.4;
    this.height = 3;
    this.room = 10;
    this.fov = 56;
    this.focus = 1.15;
    this.lead = 2.19;
    this.eavesdrop = this.searching = 0;
    this.socialX = this.socialZ = this.socialTilt = this.socialWidth = 0;
    this.chatShot = this.shoulderView = 0;
    this.chatEye = new T.Vector3();
    this.chatAim = new T.Vector3();
    this.listenTime = this.listenWeight = this.listenSide = 0;
    this.listenRoom = null;
    this.seat = this.wide = this.demo = this.delegation = this.largeGroup = 0;
    this.elapsed = 0;
    this.jump = 0;
    this.face = pi - city.yaw;
    host.resolution.reset();
  }
  *prepareStreet() {
    const { scene, city } = this;
    yield* this.environment.prepare();
    this.previewStreet = city.atHome && this.host.budget.software;
    yield 'district';
    const outside = this.environment.outside;
    for (const v of city.vehicles) {
      const actor = yield* v === city.bike
        ? buildRide(outside, 'bike')
        : buildCoupe(outside, false, false, undefined, true);
      actor.root.visible = false;
      const dark = shadow(actor.root, v.w * 1.55, v.d * 1.26, true);
      dark.position.y = 0.016;
      this.vehicles.push({ actor, v, kit: upgrades(actor, v === city.bike) });
      yield;
    }
    const neighbourhood = group(scene);
    neighbourhood.visible = false;
    const passengersView = yield* passengers(neighbourhood, city, this.vehicles[0].actor);
    this.riders = (t, lens) => {
      neighbourhood.visible = !city.atHome;
      if (neighbourhood.visible) passengersView(t, lens);
    };
    if (city.atHome && this.deferStreet) yield* this.warmGraphics(true);
  }
  // Queue programs while the room is still on screen. Skip the remaining
  // warmup when a player leaves early. Normal rendering fills any gaps.
  *warmGraphics(street, entry = null, samples = null) {
    const { renderer } = this.host;
    const uploadOnly = street && this.host.budget.software;
    const objects = [],
      textures = new Set(),
      programs = new Set();
    let preload = true;
    const collect = (o) => {
      if (!(o.isMesh || o.isSprite)) return;
      const mat = o.material;
      if (!mat || Array.isArray(mat)) return;
      const map = mat.map;
      if (preload && map?.isCanvasTexture && map.image?.width >= 256) textures.add(map);
      if (uploadOnly) return;
      const variant = [
        mat.type,
        mat.customProgramCacheKey(),
        !!map,
        mat.vertexColors,
        mat.side,
        !!o.isInstancedMesh,
        !!o.instanceColor,
        mat.transparent,
        mat.blending,
        !!mat.defines?.DECODE_VIDEO_TEXTURE,
        mat.alphaTest > 0,
      ].join('/');
      if (!programs.has(variant)) {
        programs.add(variant);
        objects.push(o);
      }
    };
    if (entry && (!entry.parent || entry.visible)) return;
    if (entry) entry.traverse(collect);
    else if (street) this.environment.outside.traverse(collect);
    else if (samples) {
      // Daylight hides lamps, and the first street can be entirely empty.
      // Keep one real layout per program for the software driver's first draw.
      if (this.deferStreet) {
        this.scene.traverseVisible(collect);
        preload = false;
      }
      this.scene.traverse(collect);
      for (const object of objects) if (!object.isInstancedMesh) samples.push(object);
    } else {
      this.scene.traverseVisible(collect);
      // Parked traffic and crowd batches may all start outside the camera.
      // Compile their distinct programs before the first close pass.
      if (this.environment.outside.visible) {
        // A parked car can be outside the initial camera on a walking save.
        for (const { actor } of this.vehicles) actor.root.traverse(collect);
        this.environment.outside.traverse((o) => {
          if (o.isInstancedMesh && !o.visible) collect(o);
        });
      }
    }
    const parallel = renderer.extensions.has('KHR_parallel_shader_compile');
    for (const map of textures) {
      yield;
      if (street && !this.city.atHome) return;
      if (entry && (!entry.parent || entry.visible)) return;
      renderer.initTexture(map);
      if (uploadOnly) yield 'upload';
    }
    if (uploadOnly) return;
    const materials = new Set();
    for (const obj of objects) {
      yield;
      if (street && !this.city.atHome) return;
      if (entry && (!entry.parent || entry.visible)) return;
      for (const material of renderer.compile(obj, this.lens, this.scene)) {
        materials.add(material);
        if (entry || this.host.budget.software) {
          // Firefox defers uniform reflection until first use, even after
          // linking. Resolve a ready program before the facade opens.
          const program = renderer.properties.get(material).currentProgram;
          if (program?.isReady?.()) program.getUniforms?.();
        }
      }
    }
    if (street || entry) return;
    // Paint the shared fur once while the driver links the first programs.
    // Drawing thousands of strokes on the approach to reception stalls a drive.
    if (this.city.routine.opening) {
      yield;
      renderer.initTexture(pigment('fur'));
    }
    // The bundled Three renderer exposes KHR_parallel_shader_compile through
    // isReady. Poll between tasks instead of blocking the UI on the first draw.
    // Rendering normally remains the fallback on drivers without the extension.
    if (parallel) {
      const deadline = performance.now() + 4000;
      while (materials.size && performance.now() < deadline) {
        for (const mat of materials) {
          if (renderer.properties.get(mat).currentProgram?.isReady?.() !== false) materials.delete(mat);
        }
        if (materials.size) yield true;
      }
    }
  }
  async load(current) {
    const breathe = () => window.scheduler?.yield?.() ?? new Promise((resolve) => setTimeout(resolve, 0));
    const { software } = this.host.budget;
    const early = software && this.deferStreet;
    // Prepare one of each expensive shader. Keep the rest of the
    // street builder suspended while the bedroom becomes playable.
    if (!this.city.atHome || software) {
      while (!this.prepare(10, early ? 'materials' : null)) {
        await breathe();
        if (!current()) return;
      }
      await this.environment.prepareTiles();
    }
    if (!current()) return;
    this.pose(0);
    if (software) this.vanity.prepare(this.host.renderer, this.owl.mirror);
    await breathe();
    if (!current()) return;
    let start = performance.now();
    const samples = software ? [] : null;
    for (const waiting of this.warmGraphics(false, null, samples)) {
      if (!waiting && performance.now() - start < 8) continue;
      if (waiting) await new Promise((resolve) => setTimeout(resolve, 10));
      else await breathe();
      if (!current()) return;
      start = performance.now();
    }
    // Give image load events a turn even on engines that prioritise
    // scheduler.yield continuations. Don't block play on a slow connection.
    await new Promise((resolve) => setTimeout(resolve, 0));
    for (const sheet of this.sheets) {
      if (!sheet.image) continue;
      if (!current()) return;
      this.host.renderer.initTexture(sheet);
      await breathe();
    }
    if (current() && software) {
      this.primeSoftware(samples);
      await this.waitForGpu(current);
      // A completed fence can still leave the previous canvas waiting
      // for the compositor. Reveal the room on the next paint so it can
      // present before the first step of the wake-up animation.
      if (current() && this.deferStreet && !document.hidden)
        await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  }
  primeSoftware(samples) {
    const { renderer } = this.host;
    // SwiftShader specialises pipelines when pixels actually reach the
    // framebuffer. Draw small copies with the real geometry and materials
    // behind the loading screen, without moving any simulation objects.
    const preview = new T.Group();
    // Fit the samples inside the narrower screen axis, including on phones.
    const columns = Math.ceil(Math.sqrt(samples.length));
    const step = (Math.min(1, this.lens.aspect) * Math.tan((this.lens.fov * pi) / 360) * 0.8) / columns;
    for (const source of samples) {
      const { geometry, material } = source;
      if (!geometry.boundingSphere) geometry.computeBoundingSphere();
      const { center, radius } = geometry.boundingSphere;
      if (!(radius > 0)) continue;
      const copy = source.isSprite ? new T.Sprite(material) : new T.Mesh(geometry, material);
      const i = preview.children.length;
      copy.scale.setScalar((0.45 * step) / radius);
      const offset = (columns - 1) * 0.5;
      copy.position
        .set(((i % columns) - offset) * step, (Math.floor(i / columns) - offset) * step, -0.45)
        .addScaledVector(center, -copy.scale.x);
      preview.add(copy);
    }
    this.lens.updateMatrixWorld();
    preview.matrixAutoUpdate = false;
    preview.matrix.copy(this.lens.matrixWorld);
    this.scene.add(preview);
    // Submit the real road and facade buffers here too. Their first draw
    // would otherwise coincide with the camera crossing the front door.
    const { outside } = this.environment;
    const visible = outside.visible;
    try {
      outside.visible = true;
      renderer.render(this.scene, this.lens);
    } finally {
      outside.visible = visible;
      this.scene.remove(preview);
    }
    renderer.render(this.scene, this.lens);
    // Exercise the backbuffer copy before the mirror enters view.
    this.vanity.prime(renderer);
  }
  async waitForGpu(current) {
    // Software WebGL shares a CPU with the page compositor. Don't force a
    // synchronous flush of the backlog when the first frame asks for uniforms.
    const gl = this.host.renderer.getContext();
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!fence) return;
    gl.flush();
    const until = performance.now() + 3500;
    let district = this.deferStreet;
    try {
      while (
        current() &&
        performance.now() < until &&
        gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED
      ) {
        // Use otherwise idle fence polls for the largest venue meshes.
        // Never extend the wait to finish them.
        if (district && this.prepare(4, 'district')) district = false;
        await new Promise((resolve) => setTimeout(resolve, 16));
      }
    } finally {
      gl.deleteSync(fence);
    }
  }
  prepare(budget, pauseAt = null) {
    if (!this.pending) return true;
    const until = performance.now() + budget;
    do {
      const next = this.pending.next();
      if (pauseAt && next.value === pauseAt) return true;
      if (next.value === 'upload' && Number.isFinite(budget)) return false;
      if (next.done) {
        this.pending = null;
        return true;
      }
    } while (performance.now() < until);
    return false;
  }
  actors(dt) {
    const { city: m, owl, shade, rig } = this;
    const { p, office: r, time: t, transition: hop } = m,
      flight = m.mode === 'air';
    const speed = Math.hypot(p.vx, p.vz);
    const calm = m.settings.reduced;
    // A separate damped reaction on the rider leaves the steering and
    // wheel contact untouched. Check the mirror when the siren comes on.
    const chase = m.patrol.chase;
    const signal = chase && !chase.fleeing ? Math.max(0, 1 - chase.time / 1.45) : 0;
    this.checkMirror = damp(
      this.checkMirror,
      !calm && chase && !this.cabin
        ? 0.18 + 0.82 * Math.max(signal, Math.max(0, Math.sin(t * 2.66)) ** 8)
        : 0,
      10,
      dt,
    );
    this.recoil = damp(
      this.recoil,
      !calm && m.ride
        ? (m.braking ? Math.min(1, speed / 12) : m.turbo ? -0.45 : 0) + Math.max(0, m.bumpTimer) * 0.77
        : 0,
      14,
      dt,
    );
    const speaker = m.life.bubble?.actor ?? null;
    if (speaker && speaker !== this.lastSpeaker && !calm && !m.ride && !m.atHome) this.startle = 1;
    this.lastSpeaker = speaker;
    this.startle = Math.max(0, this.startle - dt / 1.22);
    let transferActor;
    if (!hop) this.boarding.reset(owl);
    const stop = m.pool.animation;
    const rider = stop?.riders[0];
    const welcome = rider && !calm ? Math.min(1, stop.t * 3, (stop.duration - stop.t) * 3) : 0;
    for (const { actor, v, kit } of this.vehicles) {
      const occupied = m.ride === v && !hop;
      actor.root.visible = !m.atHome && !r?.upper && dist(p, v) < 60 && p.y < 62;
      if (!actor.root.visible) continue;
      kit(m.wallet.level[v.type]);
      const transfer = hop?.v === v ? hop : null;
      if (transfer) transferActor = actor;
      // The satchel follows Miwl across the skeleton handoff.
      const bag = this.kit.bag;
      if (occupied && bag.parent !== actor.pilot.body) actor.pilot.body.add(bag);
      if (v === m.bike) this.boarding.helmet(actor, occupied, transfer);
      actor.root.position.set(v.x, 0, -v.z);
      actor.root.rotation.y = -v.yaw;
      actor.animate(
        {
          occupied,
          transfer,
          passengers: v === m.car ? m.pool.animation : null,
          reduced: calm,
          bike: v === m.bike,
          recoil: occupied ? this.recoil + (this.commute.kick || 0) : 0,
          checkMirror: occupied ? this.checkMirror : 0,
          greeting: occupied ? this.launch || 0 : 0,
          driverView: v === m.car && !!this.backseatView,
          tucked: v === m.car && (!!stop || !!m.pool.aboard.length),
          glance:
            occupied && welcome
              ? -rider.side * welcome
              : v === m.car && this.cabin
                ? -this.cabinSide * this.cabin
                : 0,
          grounded: true,
          x: v.roll * 32,
          wheel: (v.roll * 32) / 11,
          vx: occupied ? speed * 16 : 0,
          steer: occupied ? m.steer : 0,
          turbo: occupied && m.turbo,
          braking: occupied && m.braking,
        },
        this.elapsed,
        dt,
      );
    }
    rig.visible = shade.visible = !m.ride || !!hop;
    if (!rig.visible) {
      this.trackStep = false;
      this.still = this.resting = 0;
      return;
    }
    if (this.kit.bag.parent !== owl.body) owl.body.add(this.kit.bag);
    if (m.people.talking) {
      const a = m.people.talking,
        q = m.people.current.area === 'street' && !a.place ? p : r.p;
      this.face = Math.atan2(a.x - q.x, q.z - a.z);
    } else if (m.life.canAnswer && speed < 0.15) {
      const a = m.life.bubble.actor;
      this.face = Math.atan2(a.x - r.p.x, r.p.z - a.z);
    } else if (r?.nearFriend) this.face = Math.atan2(r.tipContact.x - r.p.x, r.p.z - r.tipContact.z);
    else if (speed > 0.25) this.face = Math.atan2(p.vx, -p.vz);
    else if (flight || hop) this.face = pi - m.yaw;
    const ground = r ? r.site.level * r.height : flight ? m.floor : m.roof || 0;
    const walking = !flight && !hop && !r?.seated && !r?.presenting;
    // Measure against the 120 Hz simulation clock. At 90/144 Hz a render
    // may span two physics steps or none, even at constant walking speed.
    const travelTime = this.trackStep && walking ? Math.max(0, m.time - this.footTime) : dt;
    const travel =
      this.trackStep && walking
        ? Math.min(Math.hypot(p.x - this.previousStep.x, p.z - this.previousStep.y), travelTime * 12)
        : 0;
    this.footTime = m.time;
    this.trackStep = walking;
    this.previousStep.set(p.x, p.z);
    const velocity = {
      reduced: calm,
      travel,
      travelTime,
      vx: flight ? speed * 27 : p.vz * 32,
      vs: flight ? m.steer * 228 : p.vx * 32,
      vy: -p.vy * 32,
      altitude: Math.max(0, p.y - ground),
      grounded: !!hop || (!flight && p.y === ground),
      glide: flight,
      glideYaw: m.yaw,
      tired: flight || m.settings.reduced ? 0 : m.clock.tired,
      turbo: flight && m.turbo,
    };
    if (hop) this.boarding.prepare(hop, velocity, this.face);
    // A quick side-eye and a second, slower look towards whoever is
    // whispering. The face settles before the next speaker takes over.
    const armed = m.gun?.armed;
    const notice = !armed && !calm && speaker && !r?.seated && !hop && !m.people.talking && !flight;
    const beat = notice && this.startle ? 1 - this.startle : 0;
    const glance =
      beat < 0.31 ? 0.56 * Math.sin((beat * pi) / 0.31) ** 2 : Math.sin(((beat - 0.31) * pi) / 0.69) ** 2;
    const origin = r?.p ?? p;
    const turnTo = glance
      ? clamp(angleTo(owl.root.rotation.y, Math.atan2(speaker.x - origin.x, origin.z - speaker.z)), -1, 1)
      : 0;
    if (glance) velocity.expression = { doubt: glance, side: turnTo * glance * 0.9, wide: glance * 0.44 };
    if (!calm && r?.upper && r.week.day === 0 && r.p.z > 22 && r.p.z < 31 && !r.returning && !r.ride) {
      const hit = r.grace ? bell(r.grace - 1.51, 0.28) : 0;
      const vault = Math.min(1, r.p.y);
      velocity.expression = { wide: Math.max(hit, vault), side: r.dogX * 0.32, up: -0.55 * vault };
    }
    if (r?.ride && !calm) {
      const a = r.ride.clock;
      velocity.expression = {
        doubt: bell(a - 1.29, 0.22),
        squint: bell(a - 1.67, 0.11),
        wide: bell(a - 2.35, 0.22),
        up: bell(a - 2.1, 0.3),
      };
    }
    // Keep watching the speaker after the double take, within neck range.
    if (
      notice &&
      !glance &&
      !velocity.expression &&
      !r?.presenting &&
      speed < 1.8 &&
      Math.hypot(speaker.x - origin.x, speaker.z - origin.z) < 5
    ) {
      const angle = angleTo(this.face, Math.atan2(speaker.x - origin.x, origin.z - speaker.z));
      if (Math.abs(angle) < 1.7) velocity.attention = clamp(1.4 * angle, -1, 1);
    }
    const idle =
      walking &&
      velocity.grounded &&
      !calm &&
      !m.atHome &&
      !m.desk.active &&
      !m.lunch.active &&
      !m.people.talking &&
      !notice &&
      !r?.ride &&
      !m.after.game &&
      !m.after.place &&
      !velocity.expression;
    this.still = idle && speed < 0.14 ? this.still + dt : 0;
    if (this.still) this.fidget = ((this.still % 14) - 2.15) / 0.95;
    this.resting = idle ? damp(this.resting, this.still ? 1 : 0, 19, dt) : 0;
    this.meeting.prepare(velocity);
    owl.alarm = m.atHome ? alarmBeat(m.routine, t) : null;
    velocity.peek = owl.alarm?.peek;
    this.kit.dress(m.routine, velocity);
    if (armed) {
      const { shot, focus } = m.gun;
      velocity.heading =
        shot?.age < 0.38
          ? shot.heading
          : focus?.actor
            ? Math.atan2(focus.x - p.x, p.z - focus.z)
            : r
              ? this.face
              : pi - m.yaw;
      velocity.expression = { squint: shot?.age < 0.16 ? 0.92 : 0.24, doubt: 0.37 };
    }
    if (r) owl.deskMotion.update(m.desk, dt, calm);
    if (m.desk.active) faceDesk(m.desk, velocity, owl.deskMotion);
    if (m.lunch.active) faceLunch(m.lunch, velocity);
    if (m.atHome) atStation(m, this, velocity);
    owl.animate(velocity, t, dt, this.elapsed === 0, true, this.face);
    this.kit.follow(m.routine, velocity, dt);
    if (glance > 0) {
      owl.face.neck.rotation.y += turnTo * 0.78 * glance;
      owl.body.rotation.y += turnTo * 0.16 * glance;
      owl.face.frames.position.y += 0.072 * glance;
      owl.face.jaw.rotation.x += 0.17 * glance;
      owl.face.neck.rotation.z -= turnTo * 0.17 * glance;
      for (const limb of owl.limbs)
        if (limb.s * turnTo > 0) limb.lift.shoulder.rotation.z += 0.6 * glance * Math.abs(turnTo);
    }
    this.meeting.pose(owl);
    rig.scale.setScalar(1);
    rig.position.set(this.meeting.x, p.y + 0.569 * this.seat + this.meeting.hop, -this.meeting.z);
    shade.position.set(this.meeting.x, ground + 0.034, -this.meeting.z);
    shade.material.opacity = clamp(0.75 - (p.y - ground) * 0.18 - 0.59 * this.seat, 0.015, 0.75);
    if (hop && transferActor) this.boarding.pose(owl, rig, shade, hop, transferActor, calm);
    if (m.atHome) shade.position.y = 0.095;
    onMattress(m, rig, owl, shade);
    if (!armed && this.resting > 0.001) straightenGlasses(owl, this.fidget, this.resting);
    if (m.desk.active) poseDesk(m, rig, owl, shade);
  }
  camera(dt) {
    const { city: m, lens: l } = this,
      { p, office: r } = m;
    const tight = clamp((1.25 - l.aspect) * 1.43, 0, 1),
      air = m.mode === 'air',
      driver = m.ride;
    const q = r?.p,
      b = r?.site,
      clock = r?.ride?.clock;
    const lift = clock && !r.reduced ? Math.min(ease((clock - 0.64) * 1.66), ease((3.51 - clock) * 1.66)) : 0;
    const approach = r ? ease((q.z - 30.5) / 3.23) : 0;
    const speedZoom = clamp(Math.hypot(p.vx, p.vz) / 36, 0, 1);
    const zoom = (this.speedZoom =
      this.elapsed && !m.settings.reduced ? damp(this.speedZoom ?? speedZoom, speedZoom, 7, dt) : speedZoom);
    const inside = r ? ease(q.z / 3) : 0;
    const look = r ? 0 : m.yaw + m.look;
    this.angle += angleTo(this.angle, look) * (1 - Math.exp(-dt * (driver ? 9 : 14)));
    const s = Math.sin(this.angle),
      c = Math.cos(this.angle);
    const pitch = r ? 0 : m.pitch;
    const targetLen = r
      ? mix(5.26 - 0.55 * approach, 3.06, lift)
      : driver
        ? 6.8 + zoom
        : air
          ? 6.05 + zoom
          : 5.37;
    const targetHigh = r
      ? mix(3.48 + 1.19 * ease((q.z - 15.9) / 2.81) - 1.62 * approach, 2.32, lift)
      : driver
        ? 3.87
        : air
          ? 3.06
          : 2.94;
    const follow = (k, t) => (this[k] = this.elapsed ? damp(this[k], t, 10, dt) : t);
    const canopy = follow('canopy', approachView(m, towers, s, c));
    // Show the marked bay while backing out of the lobby. Keep movement
    // axes unchanged so holding down still carries Miwl through the doors.
    const returning = follow(
      'toBay',
      m.firstShift.street &&
        m.story === m.shuttle &&
        m.shuttle.week.day <= 1 &&
        m.story.start &&
        !m.ride &&
        !m.transition &&
        !m.pin &&
        !m.job &&
        !m.story.retry &&
        (!r || (r.returning && !r.upper && !r.ride))
        ? ease((m.shuttle.site.z + 7 - p.z) / 6) * ease((17 - dist(m.story.start, p)) / 6)
        : 0,
    );
    const testimony = follow(
      'testimony',
      r?.seated && r.testifying && !r.debate && !m.settings.reduced ? 1 : 0,
    );
    const driveway = follow('driveway', m.routine.driveway ? 1 : 0);
    // Let both ends of the row come into view as the lift opens.
    const row =
      r?.upper && !r.ride && !r.returning && !m.people.talking
        ? (1 - ease((q.z - 17.6) / 2.84)) * (1 - ease((Math.abs(q.x) - 0.7) / 4))
        : 0;
    const length = follow('length', targetLen + tight * (1.45 - lift + 2.35 * driveway) + 2.05 * row);
    const height = follow('height', targetHigh + tight * (0.88 - lift * 0.5) + driveway * 1.35 + 1.05 * row);
    const lead = follow('lead', r ? 2.22 - 2.13 * lift : air ? 4.61 : driver ? 5.37 : 2.03);
    const floor = r ? r.height * b.level : p.y;
    this.jump = damp(
      this.jump,
      r ? q.y : m.mode === 'walk' && !m.transition ? p.y - (m.roof || 0) : 0,
      15,
      dt,
    );
    // The climb into a seat is actor motion. Keep the camera at street
    // height so the final step into the driver rig never drops the lens.
    const baseY = r
      ? floor + 0.45 * this.jump
      : m.transition || driver
        ? 0
        : air
          ? p.y
          : (m.roof || 0) + 0.44 * this.jump;
    const aimHeight = follow(
      'focus',
      r ? 1.03 + 0.42 * approach : air ? 0.46 - p.vy * 0.053 : driver ? 0.79 : 1.18,
    );
    const wanted = length * Math.cos(pitch) + canopy * 2.74,
      high = height + length * Math.sin(pitch) - canopy * 0.79;
    // Slide the camera over the firing wing while retaining wall clearance.
    const armed = m.gun?.armed;
    const shoulder = follow('shoulderView', armed && !m.settings.reduced ? 1 : 0);
    const offsetAngle = 0.19 * shoulder * (1 - 0.41 * tight);
    const armS = offsetAngle ? Math.sin(this.angle - offsetAngle) : s;
    const armC = offsetAngle ? Math.cos(this.angle - offsetAngle) : c;
    const room = r ? length : clearance(p, armS, armC, wanted, high);
    this.room = Math.min(room, damp(this.room, room, 9, dt));
    const boom = this.room;
    const push = 1 - boom / wanted;
    const targetY = baseY + aimHeight + canopy * (2.93 + tight * 0.26);
    let x = this.meeting.x - armS * boom,
      y = baseY + high + push * 1.51,
      z = -this.meeting.z + armC * boom;
    const aim = this.aim;
    aim.set(this.meeting.x + s * lead * (1 - push), targetY, -this.meeting.z - c * lead * (1 - push));
    const shoulderLead = shoulder * (0.68 - 0.41 * tight);
    aim.x += c * shoulderLead;
    aim.z += s * shoulderLead;
    if (driveway > 0.001) {
      const center = (m.car.x + m.bike.x) / 2;
      aim.x = mix(aim.x, center, driveway * tight * 0.68);
    }
    if (r) {
      x -= inside * q.x * 0.122;
      x += lift * 1.319;
      aim.x -= inside * q.x * 0.159 + lift * (0.8 - 0.76 * tight);
      // Keep the pads on both sides of the boardroom doors in view.
      const h = this.wide;
      x = mix(x, b.x + q.x * 0.32, h);
      y = mix(y, b.level + 5.72, h);
      z = mix(z, -b.z - 26.26, h);
      aim.lerp(this.boardAim.set(b.x + q.x * 0.32, b.level + 0.82, -b.z - 33.99), h);
      y = mix(y, b.level + 5.77, this.demo);
      z = mix(z, -b.z - q.z + 7.78, this.demo);
      aim.z = mix(aim.z, -b.z - q.z + 1.88, this.demo);
      if (this.seat) {
        const group = this.delegation,
          extra = this.largeGroup;
        const distance = mix(6.01 + 2.78 * tight, 7.45 + 2.0 * tight, group) - 0.36 * testimony;
        x = mix(x, b.x + distance + 0.33 * extra, this.seat);
        y = mix(y, b.level + 3.62 + 0.92 * tight + 0.41 * group + 0.86 * extra, this.seat);
        z = mix(z, -b.z - 33.25 - 1.85 * group - 0.37 * extra, this.seat);
        // The witness walks in behind the far chair. Ease toward them
        // while keeping Miwl and the other side of the table in view.
        aim.lerp(
          this.boardAim.set(
            b.x - 0.62 * testimony,
            b.level + 1.08 + 0.18 * testimony,
            -b.z - 37.38 - 0.43 * testimony,
          ),
          this.seat,
        );
      }
    }
    const talking = m.people.talking;
    const offset = m.people.current?.area === 'street' && !talking?.place ? null : b;
    // Frame both participants and leave room for the dialogue below them.
    const cx = talking ? talking.x + (offset?.x ?? 0) - p.x : 0;
    const cz = talking ? talking.z + (offset?.z ?? 0) - p.z : 0;
    const pan = follow('socialX', cx * 0.53),
      pushIn = follow('socialZ', cz * 0.48);
    const tilt = follow('socialTilt', talking ? 1 : 0);
    const widen = follow('socialWidth', talking ? clamp(Math.hypot(cx, cz) - 2.25, 0, 2.3) : 0);
    aim.x += pan - s * lead * tilt * 0.68;
    aim.z -= pushIn - c * lead * tilt * 0.68;
    aim.y -= tilt * (tight ? 1.2 : 0.69);
    if (!r) {
      // A pedestrian on the far side of Miwl can be behind the lens.
      const back = Math.max(0, -pushIn * c - pan * s);
      y += tilt * 0.32 + back * 0.76;
    }
    if (r) {
      x += pan * 0.35;
      y += tilt * 0.39;
    }
    // Look over Miwl’s shoulder when he steps towards the private conversation.
    const listen =
      r && !r.upper && !talking && m.plots.sofa && q.z < 7.75 && q.z > 1.7
        ? clamp((q.x - 0.6) / 2.2, 0, 1)
        : 0;
    const theft = follow(
      'theft',
      r &&
        !r.upper &&
        !r.ride &&
        !r.returning &&
        m.firstShift.street &&
        m.plots.sofa?.[1]?.shift &&
        (!m.firstShift.resolved || m.time - m.firstShift.grabAt < 1.5)
        ? (1 - ease((q.z - 5.5) / 2.7)) * ease((q.z + 0.1) / 1.65) * ease((q.x + 2.3) / 2)
        : 0,
    );
    const huddle = follow('eavesdrop', listen);
    if (theft > 0.001) {
      aim.x += (2.45 - 1.01 * huddle) * theft * tight;
      y += 0.64 * theft;
      z += 0.64 * theft * tight;
    }
    if (r && huddle > 0.001) {
      aim.x += (5.65 - q.x) * 0.55 * huddle;
      x -= 0.86 * huddle;
      y += 0.35 * huddle;
    }
    if (returning > 0.001) {
      aim.x += (m.shuttle.week.day === 1 ? 1 : -1) * returning * 1.74;
      aim.z += returning * 3.14;
      z += returning * 4.2;
      y += returning * 3.57;
    }
    const searching = follow('searching', r?.upper && !r.ride && q.z < 20.1 && m.plots.here ? 1 : 0);
    // Look across the conversation from the open side of the cubicle.
    // Hold the last angle when easing back to the player's camera.
    const framing = m.settings.reduced ? (this.chatShot = +!!talking) : follow('chatShot', talking ? 1 : 0);
    if (talking) {
      const desk = talking.desk || talking.seated;
      const length = Math.max(0.01, Math.hypot(cx, cz));
      const side = talking.side ? -talking.side * Math.sign(cz || 1) : Math.sign(cx || 1);
      const reach =
        Math.max(desk ? 3.94 : 3.1, 2.31 + length * (0.57 + (talking.place?.guest ? 0.81 : 0.49) * tight)) /
        length;
      const center = p.x + cx * 0.49;
      const middle = -p.z - cz * 0.49;
      const weight = framing < 0.52 || m.settings.reduced ? 1 : 1 - Math.exp(-dt * 10);
      const focus = this.chatAim;
      const eye = this.chatEye;
      focus.set(mix(focus.x, center, weight), baseY + (desk ? 1.48 : 1.27), mix(focus.z, middle, weight));
      let ex = center + (side * cz - 0.38 * cx) * reach;
      let ez = middle + (side * cx + 0.38 * cz) * reach;
      if (b) {
        ex = clamp(ex, b.x - 8.5, b.x + 8.5);
        ez = clamp(ez, -b.z - (r.upper ? 42 : 13), -b.z - (r.upper ? 15 : 0.32));
      } else {
        const distance = Math.max(0.01, Math.hypot(ex - p.x, ez + p.z));
        const room = clearance(p, (p.x - ex) / distance, (ez + p.z) / distance, distance, 2.7);
        if (room < distance) {
          ex = mix(p.x, ex, room / distance);
          ez = mix(-p.z, ez, room / distance);
        }
      }
      eye.set(mix(eye.x, ex, weight), baseY + (desk ? 3.42 : 2.36), mix(eye.z, ez, weight));
    }
    if (framing > 0.001) {
      x = mix(x, this.chatEye.x, framing);
      y = mix(y, this.chatEye.y, framing);
      z = mix(z, this.chatEye.z, framing);
      aim.lerp(this.chatAim, framing);
    }
    const roomView = follow('lounge', m.atHome ? 1 : 0);
    if (roomView > 0.001) frameRoom(m, l, aim, follow, roomView, tight, x, y, z);
    else l.position.set(x, Math.max(baseY + 0.92, y), z);
    l.lookAt(aim);
    l.fov = follow(
      'fov',
      (r ? 53 - 5 * lift + 8 * this.wide + 10 * this.demo : air ? 62 : driver ? 58 : 55) +
        tight * (14 + 6 * this.seat + widen * 9.5) +
        tight * (huddle * 5 + searching * 11 + theft * 9) +
        (armed && r && !r.upper ? 21 * clamp((0.86 - l.aspect) * 2.6, 0, 1) : 0) +
        zoom * 6 +
        push * 13,
    );
    l.fov += canopy * (13 - tight * 9);
    const { clientWidth: w, clientHeight: h } = this.host.canvas;
    const beside = w >= 740 && w / h >= 1.2;
    if (framing > 0.001) l.fov = mix(l.fov, beside ? 46 + 12 * widen : 56 + 14 * tight, framing);
    if (r?.seated || r?.presenting) this.talking = !!m.story.dialogue;
    // Orbit the actual seats during a reply. Keep the road simulation
    // frozen, but let the passenger rigs keep talking and blinking.
    const listening = m.rideTalk.focus && !this.backseatView;
    if (listening) {
      const side = m.pool.seatSide(m.rideTalk.current?.p.id);
      this.cabinSide = this.cabin && !m.settings.reduced ? damp(this.cabinSide, side, 9, dt) : side;
    }
    this.cabin = m.settings.reduced
      ? Number(listening)
      : damp(this.cabin, Number(listening), listening ? 8 : 12, dt);
    if (this.cabin < 0.001) this.cabin = 0;
    if (this.backseatView) {
      // Look back from Miwl’s seat. Cutting to this angle keeps the camera
      // out of the driver's head and holds both passengers in the same shot.
      const portrait = w / h < 0.9 || (w <= 740 && h > 535);
      const sx = Math.sin(m.car.yaw),
        cz = Math.cos(m.car.yaw);
      l.position.set(p.x + sx * 0.35, 1.55, -p.z - cz * 0.35);
      aim.set(p.x - sx * 0.87, 1.26, -p.z + cz * 0.87);
      l.lookAt(aim);
      const field = (360 / pi) * Math.atan((portrait ? 0.665 : 1.19) / l.aspect);
      l.fov = Math.max(portrait ? 101 : 61, field) + (1 - this.backseatView) * 6;
      l.setViewOffset(w, h, portrait ? 0 : w * 0.2, portrait ? h * 0.297 : 0, w, h);
    } else if (this.cabin) {
      const f = this.cabin,
        portrait = w / h < 0.9 || (w <= 740 && h > 535);
      const side = m.car.yaw - this.cabinSide * 1.82;
      const angle = this.angle + angleTo(this.angle, side) * f;
      const sx = Math.sin(angle),
        cz = Math.cos(angle);
      const desired = mix(boom, portrait ? 3.4 : 2.68, f);
      const length = clearance(p, sx, cz, desired, 2);
      l.position.set(p.x - sx * length, mix(y, 2.17, f), -p.z + cz * length);
      aim.set(
        mix(aim.x, p.x - 0.36 * Math.sin(m.car.yaw), f),
        mix(aim.y, 1.14, f),
        mix(aim.z, -p.z + 0.36 * Math.cos(m.car.yaw), f),
      );
      l.lookAt(aim);
      l.fov = mix(l.fov, portrait ? 75 : 43, f);
      l.setViewOffset(w, h, portrait ? 0 : w * 0.2 * f, portrait ? h * 0.217 * f : 0, w, h);
    } else if (framing > 0.001) {
      l.setViewOffset(w, h, beside ? w * 0.196 * framing : 0, beside ? 0 : h * 0.225 * framing, w, h);
    } else if (this.seat && this.talking) {
      const narrow = w / h < 0.9 || (w <= 740 && h > 535);
      l.setViewOffset(w, h, narrow ? 0 : w * 0.16 * this.seat, narrow ? h * 0.193 * this.seat : 0, w, h);
    } else if (this.seat && h <= 535 && w / h >= 0.9) l.setViewOffset(w, h, 0.195 * w * this.seat, 0, w, h);
    else if (l.view?.enabled) l.clearViewOffset();
    if (this.launch)
      this.launch = Math.max(0, this.launch - dt * (m.ride && Math.abs(m.speed) < 1 ? 0.67 : 1.62));
    this.boarding.frame(m, l, aim, tight, dt, this.launch || 0, clearance);
    if (m.pool.animation || this.stopView) framePassengers(this, l, aim, tight, clearance, dt);
    // From behind the espresso machine or the laptop, the speakers are
    // hidden. Look down the open side only if the player stops to listen.
    // Never pull the camera away from someone walking through the aisle.
    if (
      !r ||
      r !== this.listenRoom ||
      armed ||
      r.ride ||
      m.settings.reduced ||
      r.seated ||
      r.presenting ||
      m.lunch.here
    ) {
      this.listenTime = this.listenWeight = 0;
      this.listenRoom = r;
    } else {
      const still = Math.abs(q.vx) + Math.abs(q.vz) < 0.18 && !q.y && !m.desk.active && !talking;
      const byDesks = r.upper && r.deskTalk && Math.abs(q.x) > 2.4 && q.z < 19.2;
      const sofa = !r.upper && m.life.bubble?.type === 'gossip' && q.x > 0.3 && q.z > 1.8 && q.z < 6.67;
      this.listenTime = still && (byDesks || sofa) ? this.listenTime + dt : 0;
      if (this.listenTime > 0.24) this.listenSide = byDesks ? r.deskTalk.side : 0;
      this.listenWeight = damp(this.listenWeight, ease((this.listenTime - 0.24) / 0.6), still ? 10 : 18, dt);
      if (this.listenWeight > 0.002) {
        const side = this.listenSide,
          a = this.listenWeight;
        l.position.x = mix(l.position.x, b.x + (side ? side * 4.54 : 3.06), a);
        l.position.y =
          mix(l.position.y, b.level * Number(r.upper) + (side ? 2.71 + tight * 0.75 : 2.15), a) +
          (side ? 1.83 * Math.sin(pi * a) : 0);
        l.position.z = mix(l.position.z, -b.z - (side ? 19.24 - tight * 0.25 : 2.55 - tight * 0.56), a);
        aim.x = mix(aim.x, b.x + (side ? 4.47 * side : 5.68), a);
        aim.y = mix(aim.y, b.level * Number(r.upper) + 1.56, a);
        aim.z = mix(aim.z, -b.z - (side ? 20.54 : 5.86), a);
        l.fov = mix(l.fov, side ? 55 + 38 * tight : 36 + 26 * tight, a);
        l.lookAt(aim);
      }
    }
    if (r?.arrival) frameArrival(r, l, aim);
    if (m.desk.active) frameDesk(m, l, aim, tight);
    if (r?.presenting) framePresentation(m, l, aim, this.seat, tight);
    if (r?.upper && !r.ride) frameLunch(m, l, aim, tight);
    l.updateProjectionMatrix();
    l.updateMatrixWorld();
  }
  speechPoint(line) {
    const r = this.city.office;
    // The same projection drives tap targets, name tags and whispers.
    // A roster record can still describe a street job after moving inside.
    const rider = r?.arrival?.walkers.find(
      (w) => w.id === line.actor.staffId && (r.upper ? w.desk : !r.arrival.upstairs),
    );
    const a = rider ?? line.actor;
    const offset = line.local || rider ? r.site : null;
    const lift = rider?.desk && !line.actor.desk && !line.actor.seated ? 0.39 : 0;
    const height =
      line.height != null ? line.height + lift : a.boss ? 2.71 : a.seated ? 2.81 : a.desk ? 2.31 : 1.99;
    const v = this.anchor
      .set(a.x + (offset?.x ?? 0), height + (offset && r.upper ? offset.level : 0), -a.z - (offset?.z ?? 0))
      .project(this.lens);
    return v.z < 0 || v.z > 1 || Math.abs(v.x) > 1.04 || Math.abs(v.y) > 1.05
      ? null
      : { x: (v.x + 1) / 2, y: (1 - v.y) / 2 };
  }
  pose(dt, frameSeconds = dt) {
    const { host, city, scene, lens, key } = this,
      { renderer, canvas } = host;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    // A quick exit or a restored save can skip the entire morning.
    if (this.pending && !city.atHome) this.prepare(Infinity);
    const ratio =
      host.resolution.update(frameSeconds) *
      Math.min(devicePixelRatio || 1, 1.7, Math.sqrt(host.resolution.fit(host.budget.pixels) / (w * h)));
    const rw = Math.round(ratio * w),
      rh = Math.round(ratio * h);
    if (canvas.width !== rw || canvas.height !== rh) renderer.setSize(rw, rh, false);
    lens.aspect = w / h;
    const { p, time: t } = city;
    const hearing = city.office?.seated && city.office.debate;
    this.delegation = damp(this.delegation, hearing ? 1 : 0, 9, dt);
    this.largeGroup = damp(this.largeGroup, hearing?.size > 4 ? 1 : 0, 9, dt);
    this.wide = damp(this.wide, city.story.inHearing ? 1 : 0, 9, dt);
    this.demo = damp(
      this.demo,
      city.story.floor && city.story.week.checkpoint <= 1 && city.office.p.z > 23 ? 1 : 0,
      9,
      dt,
    );
    if (city.office) {
      const room = city.office;
      room.projecting = city.desk.show.visible;
      room.atLunch = city.lunch.here && room.p.z < 10.9;
      room.cutaway = this.wide > 0.05 || room.projecting;
      if (!room.seated) room.debate = null;
      room.testifying =
        room.debate?.speaker ??
        (!room.seated
          ? null
          : city.story === city.employment
            ? room.staffVoice
            : city.story === city.tenure && city.tenure.dialogue
              ? city.tenure.chapter === 3 && !city.tenure.done
                ? city.tenure.ally
                : null
              : city.story === city.career && city.career.dialogue
                ? city.career.chapter === 2 && !city.career.done
                  ? city.career.ally
                  : null
                : city.story === city.review && city.review.dialogue
                  ? city.review.round === 1 || city.review.record?.reply === 0
                    ? city.review.witness
                    : null
                  : city.people.delivery || (city.story.dialogue && city.people.preview >= 0)
                    ? city.people.friend
                    : null);
    }
    this.meeting.update(city, dt);
    if (city.office) {
      city.office.cast = meetingCast(city.office, this.meeting);
      city.office.chatPose = conversation(city.people);
      city.office.whisperAge = city.life.elapsed % 11;
      if (city.office.whisperAge >= 3.7) city.office.whisperAge -= 3.7;
    }
    this.seat = this.meeting.seat;
    this.rig.rotation.z = 0;
    this.backseatView =
      city.rideTalk.focus && city.rideTalk.conversation?.group
        ? city.settings.reduced
          ? 1
          : Math.max(0.001, damp(this.backseatView, 1, 8, dt))
        : 0;
    if (this.backseatView) this.cabin = 0;
    this.actors(dt);
    if (city.office?.upper && !this.lunchView) this.lunchView = cafeteria(scene);
    this.lunchView?.(city, this.rig, this.owl, this.shade, t, dt);
    if (city.office?.projecting && !this.project) this.project = projector(scene);
    this.project?.(city, this.owl, t, dt, this.seat);
    this.quip = this.commute(city, this.owl, this.rig, dt);
    this.slide(city, this.owl, this.rig, this.meeting);
    this.camera(dt);
    if (city.after.game) this.activity ??= closeup(this);
    this.activity?.(t, dt);
    this.riders?.(this.elapsed, lens);
    if (city.gun?.armed) this.gunView ??= new GunView(this);
    this.gunView?.update(city.gun);
    const skyTime =
      city.routine.motion?.kind === 'sleep' ? { hour: (city.routine.displayTime / 60) % 24 } : city.clock;
    const solar = this.solar(
      skyTime,
      city.office || (city.atHome && !city.routine.sleeping),
      city.after.place || city.after.game,
    );
    this.environment.draw(t, dt, lens, solar, this.owl, host.resolution.pressure, this.previewStreet);
    this.previewStreet = false;
    const anchor = city.after.game?.origin ?? p,
      x = anchor.x,
      z = -anchor.z,
      y = city.after.game ? 0 : p.y;
    followShadow(key, solar.orb, x, y, z);
    if (city.atHome) {
      const d = city.residence;
      this.warm.position.set(d.x - 1.94 * d.direction, 2.51, -d.z - 7.14 * d.direction);
      this.warm.intensity = 6 + solar.moon * 8;
    } else this.warm.position.set(x - 1.91, y + 3.24, z + 1.07);
    this.elapsed += dt;
    if (city.patrol.chase) this.response ??= response(scene);
    this.response?.update(city);
    return true;
  }
  draw(dt, frameSeconds = dt) {
    if (!this.pose(dt, frameSeconds)) return;
    const {
      city,
      scene,
      lens,
      host: { renderer, canvas },
    } = this;
    if (city.atHome)
      this.vanity.draw(renderer, lens, this.owl.mirror, this.elapsed, city.routine.motion?.kind === 'wash');
    renderer.render(scene, lens);
    this.response?.drawMirror(city, renderer, canvas);
    if (this.pending && this.elapsed > 0.18) this.prepare(this.host.budget.software ? 1.5 : 3);
    if (this.entryWarmup && this.entryWarmup.next().done) {
      this.entryWarmup = null;
      this.entryReady = true;
    }
  }
  dispose() {
    this.environment.dispose();
    this.vanity.dispose();
    this.key.shadow.dispose();
    dispose(this.scene);
    this.host.resolution.reset();
  }
}
