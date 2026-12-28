import { hearingRoom } from './workplace.mjs';
import { ribbon, shockwave, windLines, tracks } from './motion.mjs';
import { skyCourse } from './sky.mjs';
export { SkyRush, flightStage, hoops, sectors, multiplier, scoreTarget } from './flight.mjs';
import { Portrait } from './portrait.mjs';
import { RenderScale, deviceBudget } from './quality.mjs';
export { gameContext } from './quality.mjs';
import { artMap } from './surface.mjs';
import {
  T,
  configureMeshes,
  gradient,
  group,
  ring,
  jewel,
  shadow,
  bake,
  dispose,
  pi,
  tau,
  clamp,
  damp,
  rng,
  angleTo,
} from './mesh.mjs';
import { UNIT as U } from './course.mjs';
import { streetX as centre, streetBend as bend, streetSurface, grade as roadGrade } from './streets.mjs';
import { district } from './city.mjs';
import { palettes, islands, forest, feathers, track } from './environment.mjs';
import { owl, ride } from './actors.mjs';
import { arena, courtZ } from './arena.mjs';
import { trails, worlds } from '../adventure.mjs';
import { FLOOR } from '../boss.mjs';

// One dynamic buffer for sparks, wing trails, dust and ambient fireflies.
class Sparks {
  constructor(g) {
    const max = 520;
    this.geom = new T.BufferGeometry();
    this.p = new T.BufferAttribute(new Float32Array(max * 3), 3);
    this.c = new T.BufferAttribute(new Float32Array(max * 3), 3);
    this.geom.setAttribute('position', this.p);
    this.geom.setAttribute('color', this.c);
    this.points = new T.Points(
      this.geom,
      new T.PointsMaterial({
        vertexColors: true,
        size: 0.114,
        map: gradient([
          [0, '#fff'],
          [0.22, '#ffffffea'],
          [0.62, '#ffffff5a'],
          [1, '#ffffff00'],
        ]),
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    this.points.frustumCulled = false;
    g.add(this.points);
    this.items = [];
    const rand = rng(397);
    this.motes = Array.from({ length: 325 }, () => [rand() * 38 - 19, rand() * 13 - 5, rand() * 45]);
  }
  burst(x, y, z, col, count, power = 1) {
    const tint = new T.Color(col);
    for (let i = 0; i < count; i++) {
      if (this.items.length >= 190) this.items.shift();
      const a = tau * Math.random(),
        speed = (1 + Math.random() * 3) * power;
      this.items.push({
        x,
        y,
        z,
        tint,
        life: 0.29 + 0.38 * Math.random(),
        vx: Math.cos(a) * speed,
        vz: Math.sin(a) * speed,
        vy: Math.random() * 4 * power,
      });
    }
  }
  draw(center, t, dt, reduced) {
    let n = 0;
    if (!reduced)
      for (const [x, y, z] of this.motes) {
        if (Math.abs(x) < 3) continue;
        const u = (z - center.z + 9) % 45,
          light = 0.55 + 0.45 * Math.sin(t * 2 + z);
        this.p.setXYZ(n, center.x + x, y + 0.47 * Math.cos(t + z), center.z + 6 - u);
        this.c.setXYZ(n++, light, light * 0.85, 0.33 * light);
      }
    for (let i = this.items.length - 1; i >= 0; i--) {
      const a = this.items[i];
      if ((a.life -= dt) < 0) {
        this.items.splice(i, 1);
        continue;
      }
      a.vy -= dt * 9;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.z += a.vz * dt;
      this.p.setXYZ(n, a.x, a.y, a.z);
      const bright = Math.min(1, a.life * 6);
      this.c.setXYZ(n++, a.tint.r * bright, a.tint.g * bright, a.tint.b * bright);
    }
    this.geom.setDrawRange(0, n);
    this.p.needsUpdate = this.c.needsUpdate = true;
  }
}

function moonshield(parent) {
  const g = group(parent);
  const shell = new T.Mesh(
    new T.SphereGeometry(1.06, 28, 18),
    new T.MeshPhongMaterial({
      color: 0x48d4ff,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      shininess: 60,
    }),
  );
  ring(g, 0x80ffff, 0, 0, 0, 1.06, 0.027, 'light');
  ring(g, 0x52d9ff, 0, 0, 0, 1.071, 0.019, 'light').rotation.y = pi / 2;
  g.add(shell);
  return bake(g, false, false);
}

function driver(parent, type, role, rival) {
  const model = ride(parent, type, role === 'rival', role === 'ghost', rival);
  const ghost = role === 'ghost';
  const shade = ghost
    ? null
    : shadow(parent, type === 'bike' ? 1.39 : 3.18, type === 'bike' ? 3.78 : 4.9, type !== 'bike');
  if (ghost) {
    const mat = new T.MeshBasicMaterial({
      color: 0x50efff,
      transparent: true,
      opacity: 0.185,
      depthWrite: false,
    });
    model.root.traverse((m) => {
      if (m.isMesh) {
        m.material = mat;
        m.castShadow = m.receiveShadow = false;
      }
      if (m.isSprite) m.visible = false;
    });
  }
  let heading, pitch;
  return (p, t, dt, road) => {
    model.root.visible = !!p;
    if (!p) return;
    const x = (centre(p.x) + p.side) / U,
      z = -p.x / U;
    model.root.position.set(x, road.altitude(p.x, p.y) + (type === 'bike' ? 0.02 : 0.006), z);
    const yaw =
      -bend(p.x) - Math.atan2(p.vs || 0, (p.vx || 0) + 1) * 0.43 - (p.drifting ? 0.32 * (p.steer || 0) : 0);
    heading = dt && p.vx ? damp(heading ?? yaw, yaw, 17, dt) : yaw;
    const grade = Math.tan(p.angle) * roadGrade;
    const target = p.grounded ? Math.atan(grade * Math.cos(heading)) : p.angle;
    pitch = dt && p.vx ? damp(pitch ?? target, target, 38, dt) : target;
    const bank = p.grounded ? Math.atan(-grade * Math.sin(heading)) : 0;
    model.root.rotation.set(-pitch, heading, bank, 'YXZ');
    if (shade) {
      const y = road.height(p.x);
      shade.position.set(x, (309 - y) / U + 0.065, z);
      const slope = Math.atan((road.height(p.x + 8) - road.height(p.x - 8)) / 16);
      shade.rotation.set(-pi / 2 - slope, 0, heading, 'XYZ');
      shade.material.opacity = clamp(0.95 - (y - p.y) * 0.008, 0.08, 0.95);
    }
    model.animate(p, t, dt);
  };
}

export class Scene3D {
  constructor(canvas, profile, context) {
    this.canvas = canvas;
    this.profile = profile;
    this.budget = deviceBudget(context, navigator);
    configureMeshes(this.budget);
    this.renderer = new T.WebGLRenderer({
      canvas,
      context,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.shadowMap.enabled = !!this.budget.shadow;
    this.renderer.capabilities.getMaxAnisotropy();
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.scene = new T.Scene();
    this.lens = new T.PerspectiveCamera(54, 1, 0.13, 125);
    this.scene.add(new T.HemisphereLight(0xdceaff, 0xffbe98, 1.56));
    const sun = (this.sun = new T.DirectionalLight(0xffebbe, 2.36));
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(this.budget.shadow || 512);
    Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 0.1, far: 50 });
    sun.shadow.normalBias = 0.025;
    sun.shadow.bias = -0.00024;
    this.scene.add(sun, sun.target);
    this.rim = new T.DirectionalLight(0x9cdaff, 1.67);
    this.rim.position.set(5, 7, -11);
    this.scene.add(this.rim);
    this.lights = Array.from({ length: 2 }, () => {
      const lamp = new T.PointLight(0xffaa46, 0, 5.6, 2);
      this.scene.add(lamp);
      return lamp;
    });
    this.content = group(this.scene);
    this.focus = new T.Vector3();
    this.clock = 0;
    this.resolution = new RenderScale(this.budget);
    this.scene.fog = new T.FogExp2(palettes[0].fog, 0.034);
    document.addEventListener('visibilitychange', () => this.resolution.reset());
    this.reset();
    let drag, pinch;
    const touches = new Map();
    const span = () => {
      const [a, b] = touches.values();
      return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
    };
    canvas.addEventListener('pointerdown', (e) => {
      if ((!this.inspecting && (this.game?.flight || (this.race && this.game.started))) || e.button !== 0)
        return;
      if (this.inspecting && e.pointerType === 'touch') {
        touches.set(e.pointerId, e);
        if (touches.size === 2) {
          pinch = { initial: span(), zoom: this.zoom };
          drag = null;
          canvas.setPointerCapture(e.pointerId);
          return;
        }
      }
      drag = { x: e.clientX, y: e.clientY, yaw: this.orbit, pitch: this.pitch };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (touches.has(e.pointerId)) touches.set(e.pointerId, e);
      if (pinch && touches.size === 2) {
        this.zoom = clamp((pinch.zoom * pinch.initial) / span(), 0.58, 1.66);
        return;
      }
      if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
      const dx = (e.clientX - drag.x) / canvas.clientWidth;
      if (this.inspecting || this.game?.battle) {
        this.orbit = drag.yaw - dx * tau;
        this.pitch = clamp(drag.pitch + ((e.clientY - drag.y) * 1.65) / canvas.clientHeight, -0.26, 1.026);
      } else this.orbit = clamp(drag.yaw + dx * 3.4, -1.65, 1.65);
    });
    canvas.addEventListener('lostpointercapture', (e) => {
      touches.delete(e.pointerId);
      pinch = null;
      drag = null;
    });
    canvas.addEventListener(
      'wheel',
      (e) => {
        if (!this.inspecting) return;
        e.preventDefault();
        this.zoom = clamp(this.zoom * Math.exp(e.deltaY * 0.001), 0.58, 1.66);
      },
      { passive: false },
    );
    this.dragging = () => !!drag;
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => {
      this.camera = null;
    });
  }
  reset() {
    this.camera = null;
    this.inspecting = this.showOwl = false;
    this.minor = false;
    this.orbit = 0;
    this.pitch = 0;
    this.zoom = 1;
    this.viewYaw = 0;
    this.controlsYaw = 0;
    this.lastDust = this.lastSkid = 0;
    this.kick = this.flare = this.pulse = this.tilt = this.recoil = 0;
    this.resolution.reset();
    this.grounded = true;
    if (this.sparks) this.sparks.items.length = 0;
  }
  effect(type) {
    if (this.profile.settings.reduced) return;
    if (type === 'reflect' || type === 'shield') {
      this.flare = 1;
      this.pulse = type === 'reflect' ? 3.18 : 1.63;
      this.recoil = type === 'reflect' ? 0.112 : 0;
    } else if (type === 'dash' || type === 'flap' || type === 'pass' || type === 'slide' || type === 'pad') {
      this.flare = type === 'flap' ? 0.44 : 1;
    } else if (type === 'bump') this.recoil = 0.083;
  }
  impact(game) {
    if (this.profile.settings.reduced) return;
    const x = game.runnerSide / U,
      z = courtZ(game.runnerX);
    this.sparks.burst(x, 0.134, z, game.id === 'vesper' ? '#ef90ff' : '#ffb54a', 68, 1.81);
    if (this.camera) this.camera.hit = 0.112;
  }
  inspect(active, minor = false, showOwl = false, clip = 'idle') {
    this.inspecting = active;
    this.showOwl = active && showOwl;
    this.clip = clip;
    this.minor = minor;
    this.orbit = this.showOwl ? -0.638 : active ? -0.45 : 0;
    this.pitch = 0;
    this.zoom = 1;
  }
  // Transform camera-relative WASD and thumbstick axes back into the court.
  courtInput(input) {
    const a = this.controlsYaw ?? this.viewYaw,
      c = Math.cos(a),
      s = Math.sin(a);
    const length = Math.max(1, Math.hypot(input.steer, input.forward));
    const steer = input.steer / length,
      forward = input.forward / length;
    input.steer = steer * c - forward * s;
    input.forward = forward * c + steer * s;
  }
  unload() {
    this.sky?.dispose();
    this.sky = null;
    dispose(this.content);
    this.camera = this.game = null;
    this.race = false;
    this.lens.far = 125;
    this.city = this.street = null;
    this.hero = this.skid = this.wind = this.wave = this.sparks = null;
    this.streaks = [];
    this.lanterns = [];
    this.terrain =
      this.forest =
      this.car =
      this.rival =
      this.ghost =
      this.pickups =
      this.aim =
      this.shade =
      this.ball =
        null;
  }
  build(game, stage) {
    this.unload();
    this.game = game;
    this.race = !!stage.vehicle;
    const world = stage.world,
      boss = game.battle,
      race = this.race,
      g = this.content;
    if (!race && !game.flight && !stage.mission)
      this.scene.background = artMap(boss ? 'hall' : worlds[world].art);
    this.scene.fog = new T.FogExp2(
      boss ? 0x333265 : palettes[world].fog,
      boss ? 0.006 : race ? 0.029 : 0.034,
    );
    this.sun.color.set(boss ? 0xffdfab : [0xffedcc, 0xded8ff, 0xffcf96][world]);
    this.rim.color.set(boss ? 0x8accff : [0x87d9ff, 0x6cffff, 0xff9b8a][world]);
    this.sparks = new Sparks(g);
    if (game.flight) {
      this.hero = owl(null);
      g.add(this.hero.root);
      this.sky = skyCourse(this, !!stage.mission);
      return;
    }
    this.wind = windLines(g);
    this.wave = shockwave(g);
    if (!boss && !race) {
      this.forest = forest(g, world, stage.width, false, stage.seed || stage.index + 317);
      this.pickups = feathers(g, stage.feathers);
    }
    if (race) {
      this.street = streetSurface(game.road);
      this.city = district(g, this.scene, this.lens, world, game);
      this.pickups = feathers(g, stage.index >= 0 ? game.road.feathers : [], this.street);
      this.terrain = track(g, game, this.street);
      this.skid = tracks(g, stage.vehicle === 'bike', centre, this.street);
      this.car = driver(g, stage.vehicle, 'player');
      this.rival = driver(
        g,
        stage.vehicle,
        'rival',
        stage.rival ?? (stage.vehicle === 'bike' ? 'Byte' : 'Bramble'),
      );
      this.ghost = game.ghost ? driver(g, stage.vehicle, 'ghost') : null;
      this.hero = null;
    } else {
      this.hero = owl(null);
      g.add(this.hero.root);
      this.hero.root.scale.setScalar(boss ? 0.88 : 0.82);
      this.streaks = this.hero.tips.map((tip) => ribbon(g, tip, 0.19));
      this.ball = moonshield(g);
      this.shade = shadow(g, 1.49, 1.34);
      this.aim = group(g);
      ring(this.aim, 0xfff9b8, 0, 0, 0, 0.57, 0.018, 'light', 48).rotation.x = pi / 2;
      ring(this.aim, 0xf3a327, 0, 0, 0, 0.53, 0.014, 'light', 48).rotation.x = pi / 2;
      for (let i = 0; i < 4; i++) {
        const a = i * pi * 0.5;
        jewel(
          this.aim,
          0xffd746,
          0.64 * Math.sin(a),
          0.006,
          0.64 * Math.cos(a),
          0.057,
          0.034,
          0.124,
          'light',
        ).rotation.y = a;
      }
      bake(this.aim, false, false);
      this.terrain = boss
        ? arena(g, game, stage.mission ? hearingRoom(g, this.scene) : null)
        : islands(g, stage);
    }
    g.updateMatrixWorld();
    g.traverse((object) => {
      if (object.userData.lantern)
        this.lanterns.push({
          position: object.getWorldPosition(new T.Vector3()),
          color: object.material.color,
        });
    });
  }
  fx(x, y, col, num = 14) {
    if (!this.game || this.profile.settings.reduced) return;
    const p = this.game.player;
    const pos = this.game.battle
      ? [p.side / U, (FLOOR - y) / U, courtZ(x)]
      : this.race
        ? [(centre(x) + p.side) / U, this.street.altitude(x, y), -x / U]
        : [p.side / U, (350 - y) / U, -x / U];
    if (pos.every(Number.isFinite)) this.sparks.burst(...pos, col, num);
  }
  actor(game, t, dt, waiting) {
    const p = game.player,
      pos = this.focus;
    if (this.race) {
      this.car(p, t, dt, this.street);
      this.rival(game.rival, t, dt, this.street);
      this.ghost?.(this.profile.settings.ghost ? game.shadow : null, t, dt, this.street);
      pos.set((centre(p.x) + p.side) / U, this.street.altitude(p.x, p.y), -p.x / U);
      this.city(p.x / U, t);
      this.terrain(-pos.z);
    } else {
      const floors = this.terrain(game, t, dt);
      let land = 0;
      if (game.battle) pos.set(p.side / U, (FLOOR - p.y - 32) / U, courtZ(p.x + 13));
      else {
        pos.set(p.side / U, (350 - p.y - 32) / U, -(p.x + 13) / U);
        const b = floors.find(
          (b) => p.x + 13 >= b.x - 6 && p.x + 13 <= b.x + b.w + 6 && Math.abs(p.side - b.side) <= b.half + 4,
        );
        land = b ? (350 - b.y) / U : -Infinity;
      }
      this.hero.root.position.copy(pos);
      const face = game.battle ? Math.atan2(-pos.x, game.bossZ - pos.z) : pi;
      this.hero.animate(p, t, dt, waiting, game.battle, face);
      this.ball.visible = game.shield > 0;
      this.ball.position.copy(pos);
      this.ball.position.y += 0.7;
      this.ball.rotation.y = 2 * t;
      const height = pos.y - land;
      this.shade.visible = Number.isFinite(land) && height > -0.12;
      if (this.shade.visible) {
        this.shade.position.set(pos.x, land + 0.072, pos.z);
        this.shade.material.opacity = clamp(0.87 - 0.19 * height, 0.18, 0.87);
      }
      const hit = !game.battle && game.landing();
      this.aim.visible = !!hit;
      if (hit) {
        this.aim.position.set(hit.side / U, (350 - hit.y) / U + 0.07, -hit.x / U);
        this.aim.scale.setScalar(0.75 + hit.t * 0.51);
        this.aim.rotation.y = this.profile.settings.reduced ? 0 : t;
      }
    }
    if (!this.grounded && p.grounded && !this.profile.settings.reduced) {
      if (!this.race || p.impact > 0.12) {
        this.kick = this.race ? p.impact * 0.133 : 0.105;
        if (!this.race) this.pulse = 1.09;
        this.sparks.burst(pos.x, pos.y + 0.09, pos.z, 0xffd089, 13, 0.57);
      }
    }
    if (this.race && p.drifting && this.clock - this.lastSkid > 0.026 && !this.profile.settings.reduced) {
      this.sparks.burst(pos.x - p.steer * 0.53, pos.y + 0.096, pos.z + 0.84, 0xffab43, 6, 0.59);
      this.lastSkid = this.clock;
    }
    this.grounded = p.grounded;
    // Loose chips kicked up by Biscuit's paws as he brakes.
    if (
      !this.profile.settings.reduced &&
      game.id === 'bramble' &&
      game.phase === 'run' &&
      !game.path.slam &&
      game.clock > game.path.duration * 0.78 &&
      this.clock - this.lastSkid > 0.034
    ) {
      this.sparks.burst(game.runnerSide / U, 0.063, courtZ(game.runnerX), 0xffcc86, 4, 0.64);
      this.lastSkid = this.clock;
    }
    if (!this.profile.settings.reduced && this.clock - this.lastDust > 0.036 && (!p.grounded || p.vx > 90)) {
      const trail = trails[this.profile.trail].color;
      if (!p.grounded || p.turbo || p.flash || this.profile.trail) {
        this.sparks.burst(
          pos.x,
          pos.y + 0.29,
          pos.z + (this.race ? 1.19 : 0.1),
          p.turbo ? '#60f8ff' : trail,
          3,
          0.38,
        );
      } else if (this.race)
        this.sparks.burst(
          pos.x + Math.random() - 0.5,
          pos.y + 0.18,
          pos.z + 0.81,
          p.stuck ? '#a35532' : '#d8c2a2',
          2,
          0.25,
        );
      this.lastDust = this.clock;
    }
  }
  follow(game, dt, waiting) {
    const p = game.player,
      pos = this.focus,
      lens = this.lens,
      ratio = lens.aspect;
    const slim = clamp((1.2 - ratio) * 1.44, 0, 1),
      reduced = this.profile.settings.reduced;
    if (game.battle) {
      const base = (this.camera ??= { yaw: 0, y: 0, preview: waiting && !reduced ? 1 : 0 });
      const byte = game.id === 'byte',
        inspect = this.inspecting;
      this.terrain.inspect(inspect, this.minor);
      this.hero.root.visible = !inspect;
      this.shade.visible = !inspect;
      this.ball.visible = !inspect && game.shield > 0;
      if (inspect) {
        const subject = this.terrain.focus(this.minor);
        const h = this.minor
          ? game.id === 'bramble'
            ? 1.39
            : 1.53
          : byte
            ? 3.31
            : game.id === 'vesper'
              ? 4.47
              : 3.98;
        const a = this.orbit + subject.rotation.y,
          pitch = clamp(this.pitch + 0.212, -0.146, 1.16);
        const dog = this.minor && game.id === 'bramble';
        const range =
          h *
          Math.max(
            this.minor || game.id === 'bramble' ? 1.86 : 1.73,
            (dog ? 1.72 : this.minor ? 1.41 : 1.29) / ratio,
          ) *
          this.zoom;
        // The bulldog's long muzzle puts the centre of his profile ahead of his shoulders.
        const offset = dog ? 0.097 : 0;
        const x = subject.position.x + offset * Math.sin(subject.rotation.y);
        const z = subject.position.z + offset * Math.cos(subject.rotation.y);
        const y = subject.position.y;
        const aim = y + h * 0.466;
        lens.fov = 47;
        lens.position.set(
          x + range * Math.sin(a) * Math.cos(pitch),
          Math.max(0.26, aim + Math.sin(pitch) * range),
          z + range * Math.cos(a) * Math.cos(pitch),
        );
        lens.lookAt(x, aim, z);
      } else {
        const r = Math.hypot(pos.x, pos.z - game.bossZ);
        const bearing = Math.atan2(pos.x, pos.z - game.bossZ);
        // Byte's check-mark puzzle always reads near/far on the four pads.
        // Reaching Byte's plinth engages orbit controls until Miwl returns to the pads.
        if (byte && r < 1.59 && pos.z < -2.56) base.orbitByte = true;
        if (pos.z > -2.1) base.orbitByte = false;
        const wrap = byte && !base.orbitByte ? clamp((-pos.z - 2.65) / 1.51, 0, 1) : 1;
        base.wrap = damp(base.wrap ?? wrap, wrap, 9, dt);
        const desired = bearing * wrap;
        base.yaw += angleTo(base.yaw, desired) * (1 - Math.exp(-dt * 9));
        base.y = damp(base.y, reduced ? 0 : pos.y, 8, dt);
        base.preview = damp(base.preview, waiting && !reduced ? 1 : 0, 5, dt);
        if (!this.dragging() && !waiting) {
          this.orbit = angleTo(0, this.orbit) * Math.exp(-dt * 4);
          this.pitch = damp(this.pitch, 0, 5, dt);
        }
        this.viewYaw = base.yaw + this.orbit;
        this.controlsYaw = desired + this.orbit;
        const a = this.viewYaw + base.preview * (0.255 - 0.156 * slim);
        const blend = (pads, around) => pads + (around - pads) * base.wrap;
        const edge = clamp((r - 4.1) / 2.11, 0, 1) * wrap;
        const range =
          edge * 1.32 + blend(7.86 + 2.05 * slim + pos.z * 0.47, 6.827 + 0.854 * r + slim * 1.742);
        const focusZ = blend(-1.612 + 0.195 * pos.z, game.bossZ + 0.69 * Math.cos(a));
        const focusX = blend(0.409 * pos.x, 0.69 * Math.sin(a));
        base.hit = damp(base.hit || 0, 0, 11, dt);
        const shake = base.hit * Math.cos(this.clock * 81);
        const y = shake + blend(4.53, 4.556 + 0.146 * r) + slim * 1.93 + base.y * 0.265 - base.preview * 0.68;
        lens.fov = byte ? 53 + 15 * slim : 49 + 13 * slim;
        const extra = this.pitch * 0.713;
        lens.position.set(
          focusX + Math.sin(a) * range * Math.cos(extra),
          Math.max(1.43, y + Math.sin(extra) * range),
          focusZ + Math.cos(a) * range * Math.cos(extra) + (1 - base.wrap) * 1.727,
        );
        lens.lookAt(focusX, 1.538 - edge * 0.35 + base.y * 0.227 + 0.146 * base.preview, focusZ);
      }
      this.terrain.pillars(this.clock, lens.position);
      return;
    }
    const race = this.race;
    const intro = waiting && !reduced;
    const base = (this.camera ??= {
      x: pos.x,
      y: pos.y,
      floor: pos.y,
      preview: intro ? 1 : 0,
      speed: 0,
      heading: race ? bend(p.x) : 0,
    });
    base.preview = damp(base.preview, intro ? 1 : 0, race ? 3.5 : 4.6, dt);
    base.speed = damp(base.speed, race && !reduced ? (p.turbo ? 1 : clamp(p.vx / 850, 0, 0.66)) : 0, 5, dt);
    if (p.grounded) base.floor = pos.y;
    const offset = clamp(pos.y - base.floor, -0.7, 5.8);
    base.y = damp(base.y, base.floor + offset * (race ? 0.65 : 0.54), race ? 7 : 10, dt);
    base.x = damp(base.x, pos.x, 12, dt);
    const introPose = base.preview * base.preview * (3 - 2 * base.preview);
    if (!this.dragging()) this.orbit = damp(this.orbit, 0, 5, dt);
    if (race) {
      const bike = game.level.vehicle === 'bike';
      lens.fov = 56 + slim * 14 + base.speed * 9 - (7 - 7 * slim) * introPose;
      const distance = bike ? 3.87 : 4.4;
      const back =
        5.9 +
        slim +
        (Math.max(distance, (bike ? 2.17 : 3.18) / ratio) - 5.9 - slim) * introPose -
        (1 - introPose) * base.speed * 0.41;
      const y = Math.max(
        base.y + 2.71 + 0.46 * slim - introPose * 1.142 - (1 - introPose) * base.speed * 0.33,
        (309 - this.street.height(p.x - back * U)) / U + 1.45,
      );
      base.heading = damp(base.heading, bend(p.x + 34), 8, dt);
      const pose = clamp((bike ? 1.39 : 2.014) - slim * (bike ? 0.25 : 0.12) + this.orbit, -0.34, 3.24);
      const a = base.heading - introPose * pose;
      lens.position.set(base.x - Math.sin(a) * back, y, pos.z + Math.cos(a) * back);
      const aimY = (309 - this.street.height(p.x + 118)) / U;
      const aimX = (centre(p.x + 145) + p.side * (0.64 + slim * 0.26)) / U;
      lens.lookAt(
        aimX + (pos.x - aimX) * introPose,
        base.y +
          0.31 +
          clamp(aimY - base.y, -1.7, 1.5) * 0.26 +
          ((bike ? 0.885 : 0.659) + 0.31 * slim) * introPose,
        pos.z - 4.54 * (1 - introPose),
      );
    } else {
      base.run = damp(base.run ?? 0, reduced ? 0 : clamp(p.vx / 225, 0, 1), 5, dt);
      lens.fov = 53 + slim * 13 + base.run * 2.1;
      const a = this.orbit + (0.24 - 0.163 * slim) * introPose,
        back = 5.31 + slim * 1.36 - 1.83 * introPose;
      const targetY = base.y + 0.42 + 0.17 * introPose;
      lens.position.set(
        base.x + Math.sin(a) * back,
        base.y + 3.49 + 0.51 * slim - 1.35 * introPose,
        pos.z + Math.cos(a) * back,
      );
      lens.lookAt(pos.x * 0.91, targetY, pos.z - (2.84 - 1.08 * introPose) * Math.cos(this.orbit));
    }
  }
  motion(game, dt, waiting) {
    const { player: p } = game;
    const lens = this.lens;
    const reduced = this.profile.settings.reduced;
    const boost = this.race ? (p.turbo ? 1 : p.flash ? 0.71 : p.draft * 0.29) : p.dash;
    const rush = Math.max(boost || 0, this.flare);
    if (this.skid) this.skid(p);
    this.wave(dt, this.focus, reduced ? 0 : this.pulse, this.pulse > 1.5);
    this.pulse = 0;
    if (!reduced && !waiting) {
      const turn = this.race
        ? 0.034 * p.steer + 0.12 * (bend(p.x + 41) - bend(p.x - 30)) + 0.05 * (p.drifting ? p.steer : 0)
        : (p.vs / 245) * 0.038;
      this.tilt = damp(this.tilt, clamp(turn, -0.099, 0.099), 6, dt);
      lens.rotateZ(-this.tilt);
      lens.position.y += this.recoil * Math.sin(this.clock * 67) - this.kick;
      lens.fov += this.flare * (game.battle ? 3.1 : 5.15);
    }
    this.wind(lens, dt, reduced || waiting ? 0 : rush * 0.89);
    for (const wake of this.streaks) {
      const width = !reduced && !waiting && (!p.grounded || p.dash) ? 0.029 + 0.066 * rush : 0;
      wake(this.clock, lens.position, width, p.dash ? 0xffbc34 : trails[this.profile.trail].color);
    }
    this.flare = damp(this.flare, 0, 6, dt);
    this.kick = damp(this.kick, 0, 15, dt);
    this.recoil = damp(this.recoil, 0, 12, dt);
  }
  draw(game, stage, dt, waiting) {
    if (!this.showOwl && game !== this.game) this.build(game, stage);
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight;
    if (!w || !h) return;
    const scale =
      this.resolution.update(dt) *
      Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(this.resolution.fit(this.budget.pixels) / (w * h)));
    const rw = Math.floor(w * scale),
      rh = Math.floor(h * scale);
    if (this.canvas.width !== rw || this.canvas.height !== rh) this.renderer.setSize(rw, rh, false);
    if (this.showOwl) {
      this.portrait ??= new Portrait();
      this.portrait.draw(this.renderer, w / h, dt, this);
      return;
    }
    this.lens.aspect = w / h;
    if (game.flight) {
      this.clock += dt;
      this.sky.update(game, dt, waiting);
      return;
    }
    const sky = this.scene.background;
    const crop = Math.min(1, w / h / 2.25);
    if (sky?.isTexture) {
      sky.repeat.set(crop, Math.min(1, (2.25 * h) / w));
      const pan = game.battle
        ? -Math.sin(this.inspecting ? this.orbit : this.viewYaw)
        : this.race
          ? this.camera?.heading || 0
          : -this.orbit;
      sky.offset.set(
        (1 - crop) * (game.battle ? 0.5 + pan * 0.084 : clamp(0.704 + pan * 0.16, 0, 1)),
        1 - sky.repeat.y,
      );
    }
    this.clock += this.inspecting ? 0 : dt;
    const t = this.clock;
    this.actor(game, t, this.inspecting ? 0 : dt, waiting);
    if (!game.battle) {
      this.pickups(game.feathers, t);
      this.forest?.(-this.focus.z);
    }
    this.follow(game, dt, waiting);
    if (!this.inspecting) this.motion(game, dt, waiting);
    else {
      this.wind(this.lens, 0, 0);
      for (const wake of this.streaks) wake(-1, this.lens.position, 0);
    }
    this.lens.updateProjectionMatrix();
    const target = this.sun.target.position;
    if (game.battle) target.set(0, 0, game.bossZ * 0.48);
    else target.set(this.focus.x, this.focus.y, this.focus.z - 4);
    this.sun.position.set(target.x - 9, target.y + 14, target.z + 7);
    for (const lamp of this.lanterns) lamp.distance = lamp.position.distanceTo(target);
    this.lanterns.sort((a, b) => a.distance - b.distance);
    this.lights.forEach((light, i) => {
      if (game.battle) {
        light.position.set(
          i === 0 ? -2.85 : 2.748,
          i === 0 ? 3.62 : 3.954,
          game.bossZ + (i === 0 ? 1.663 : -1.459),
        );
        light.color.set(i === 0 ? 0xffca85 : game.id === 'vesper' ? 0x84f5ff : 0xff935b);
        light.intensity = i === 0 ? 18 : 27;
        return;
      }
      const nearest = this.lanterns[i];
      light.intensity = nearest ? 8 * clamp((11 - nearest.distance) / 5, 0, 1) : 0;
      if (nearest) {
        light.position.copy(nearest.position);
        light.color.copy(nearest.color);
      }
    });
    this.sparks.points.visible = !this.inspecting;
    this.sparks.draw(this.focus, t, this.inspecting ? 0 : dt, this.profile.settings.reduced);
    this.renderer.render(this.scene, this.lens);
  }
}
