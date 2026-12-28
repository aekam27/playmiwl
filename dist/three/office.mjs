import { workplace } from './workplace.mjs';
import { plant, computer, papers, lamp } from './furniture.mjs';
import {
  T,
  group,
  ball,
  bar,
  block,
  rounded,
  post,
  ring,
  bake,
  pi,
  glow,
  shadow,
  rng,
  clamp,
  damp,
  dispose,
} from './mesh.mjs';
import { texture, spline, sign } from './surface.mjs';
import { owl } from './miwl.mjs';
import { biscuit } from './bramble.mjs';
import { pip } from './vesper.mjs';
import { lift } from '../office.mjs';
import { shockwave } from './motion.mjs';

const brass = 0xd8934c,
  walnut = 0x87492c,
  leather = 0x103447,
  navy = 0x13233b,
  mint = 0x64ffeb,
  warm = 0xffda86,
  ink = 0x1b1727;
const both = [-1, 1];
function canvasMap(w, h, fn) {
  const map = texture(w, h, fn);
  map.userData.shared = false;
  return map;
}
function skyline(root) {
  // Wrap an office building with a band of lighted windows. The shadows
  // and reflections inside the room remain independent of the city lights.
  const map = canvasMap(4096, 1024, (c, w, h) => {
    const r = rng(188);
    const gradient = c.createLinearGradient(0, 0, 0, h);
    for (const [v, t] of [
      [0, '#020e31'],
      [0.23, '#23396f'],
      [0.4, '#945c91'],
      [0.5, '#fa9965'],
      [0.75, '#294675'],
      [1, '#010c28'],
    ])
      gradient.addColorStop(v, t);
    c.fillStyle = gradient;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2900; i++) {
      c.fillStyle = 'rgba(244,244,255,' + r() * 0.68 + ')';
      c.fillRect(r() * w, r() * 460, r() * 2, 1.35);
    }
    for (let layer = 0; layer < 4; layer++) {
      const scale = [0.45, 0.73, 1.32, 2.2][layer];
      for (let x = -25; x < w;) {
        const width = (24 + r() * 55) * scale;
        const y = 380 + layer * 55 + (r() - 0.5) * (195 + layer * 95);
        const shade = ['#725685', '#4f4979', '#25356b', '#0a2149'][layer];
        c.fillStyle = shade;
        c.fillRect(x, y, width, h - y);
        if (r() > 0.65) {
          c.fillRect(x + width * 0.18, y - 12 * scale, width * 0.64, 15 * scale);
          c.fillRect(x + width * 0.4, y - 35 * scale, 1.5 * scale, 40 * scale);
          c.fillStyle = '#ffa7a4';
          c.fillRect(x + width * 0.4, y - 35 * scale, 2 * scale, 2 * scale);
        }
        c.fillStyle = '#060b258c';
        c.fillRect(x, y, width * 0.32, h - y);
        const glass = r() > 0.55 ? '#74c4ff' : '#ffd298';
        for (let a = x + 3 * scale; a < x + width - 4 * scale; a += 6.4 * scale) {
          for (let f = y + 5 * scale; f < h; f += 9 * scale) {
            if (r() < 0.38) continue;
            c.globalAlpha = 0.14 + r() * 0.82;
            c.fillStyle = glass;
            c.fillRect(a, f, 3.5 * scale, 4 * scale);
          }
        }
        c.globalAlpha = 1;
        if (r() > 0.72) {
          c.fillStyle = '#79fff4';
          c.fillRect(x + width * 0.32, y, width * 0.68, scale * 1.3);
        }
        x += width + r() * 17;
      }
    }
  });
  map.wrapS = T.RepeatWrapping;
  map.repeat.x = 3;
  const city = new T.Mesh(
    new T.CylinderGeometry(69, 69, 99, 80, 1, true),
    new T.MeshBasicMaterial({ side: T.BackSide, map, fog: false }),
  );
  root.add(city);
  return city;
}
function table(g, x, z, i) {
  const side = group(g, x, 0, z);
  side.rotation.y = x < 0 ? 1.11 : -1.11;
  block(side, walnut, 0, 0.926, 0, 3.36, 0.137, 1.45);
  block(side, brass, 0, 0.893, 0.727, 3.361, 0.041, 0.01, 'metal');
  for (const sx of both) {
    block(side, navy, 1.446 * sx, 0.47, 0, 0.16, 0.94, 1.16, 'metal');
    for (let j = 0; j < 4; j++)
      block(
        side,
        [0x7faed1, 0xffbf5a, 0xb13557, 0x38689a][j],
        1.063 * sx + j * 0.112,
        1.24,
        -0.29,
        0.1,
        0.48 + j * 0.05,
        0.414,
      );
  }
  computer(side, 0, 1, -0.09, 0);
  if (i % 2) lamp(side, -1.14, 0.38, 1);
  else papers(side, -1.08, 1, 0.25);
  block(side, leather, 0.19, 0.54, 1.06, 0.83, 0.14, 0.68);
  block(side, leather, 0.19, 0.93, 1.36, 0.83, 0.88, 0.12);
  post(side, 0x273852, 0.19, 0.275, 1.05, 0.075, 0.075, 0.51, 12, 'metal');
  block(side, 0x263447, 0.19, 0.092, 1.05, 0.775, 0.065, 0.559);
  bake(side, false, true);
}
function offices(g) {
  const trim = group(g);
  block(trim, 0x113044, 0, -0.142, -19, 22, 0.265, 58);
  block(trim, 0x3e2228, 0, 7.15, -19, 22, 0.22, 59);
  for (let j = 0; j < 16; j++) {
    const z = 7 - j * 3.55;
    block(trim, j % 2 ? 0x28526a : 0x284f67, 0, -0.035, z, 9.62, 0.07, 3.529);
    for (const s of both) {
      block(trim, 0x924727, 7.53 * s, -0.075, z, 5.43, 0.128, 3.521);
      block(trim, brass, 4.64 * s, 0.004, z, 0.079, 0.009, 3.5, 'metal');
      block(trim, 0x89dcdc, 4.54 * s, 0.005, z, 0.016, 0.009, 3.51, 'light');
      block(trim, 0x182f48, 10 * s, 3.51, z, 0.258, 7, 0.126);
      block(trim, brass, 10 * s, 3.51, z + 0.07, 0.26, 7, 0.026, 'metal');
      block(trim, 0x2e6479, 2.26 * s, -0.009, z, 0.025, 0.023, 3.53);
      for (let i = 0; i < 3; i++) block(trim, 0xb9b4a1, 4.19 * s, 0.004, z + i * 0.58, 0.03, 0.009, 0.22);
    }
    block(trim, 0x361d24, 0, 6.853, z, 20, 0.22, 0.21);
    block(trim, 0xefaf66, 0, 6.71, z, 8.44, 0.094, 0.14, 'light');
    if (j % 2) {
      post(trim, brass, 0, 6.651, z, 1.42, 1.42, 0.13, 36, 'metal');
      ring(trim, 0xffedc0, 0, 6.589, z, 1.387, 0.049, 'light', 50).rotateX(pi / 2);
    }
  }
  for (const s of both) {
    for (const y of [0.5, 5.75, 5.95, 6.15, 6.35, 6.55]) block(trim, navy, s * 10, y, -19, 0.137, 0.082, 55);
    for (let i = 0; i < 8; i++) {
      table(g, s * 7.023, 1 - i * 5.96, i);
      plant(g, s * 6.36, 3.65 - i * 5.96, 0.97 + (i % 3) * 0.123);
    }
    for (let i = 0; i < 3; i++) {
      const z = -13 - i * 12;
      block(trim, 0x23273b, s * 5.22, 3.424, z, 0.63, 6.85, 0.55, 'metal');
      block(trim, 0xffb357, s * 5.22, 3.424, z + 0.299, 0.123, 6.85, 0.04, 'light');
      block(trim, 0xeeb562, s * 5.22, 1.13, z + 0.302, 0.456, 0.269, 0.051, 'light');
    }
    block(trim, walnut, s * 6.13, 3.48, -45.3, 7.55, 7, 0.415);
    block(trim, 0x354d62, s * 1.12, 2.3, -45.05, 2.21, 4.6, 0.22, 'metal');
    block(trim, brass, s * 2.364, 2.3, -44.794, 0.185, 4.66, 0.123, 'metal');
    block(trim, mint, s * 2.286, 2.3, -44.745, 0.038, 4.63, 0.037, 'light');
    plant(g, s * 3.84, -43.96, 1.37);
  }
  block(trim, navy, 0, 5.84, -45, 5.06, 2.52, 0.334);
  sign(g, 'DEMO ROOM', 0, 5.14, -44.71, 4.23, 0.83);
  ring(trim, mint, 0, 0.059, -lift, 1.61, 0.048, 'light', 56).rotateX(pi / 2);
  bake(trim, false, true);
}
function trolley(g) {
  for (const a of both) {
    for (const b of both) {
      post(g, ink, a * 0.735, 0.146, b * 0.274, 0.151, 0.15, 0.124, 14).rotation.x = pi / 2;
      block(g, brass, a * 0.793, 0.648, b * 0.315, 0.057, 0.812, 0.057, 'metal');
    }
    block(g, 0xbe3138, 0, 0.647 + 0.324 * a, 0, 1.8, 0.139, 0.812);
    block(g, 0xffca5b, 0, 0.64 + 0.324 * a, 0.407, 1.804, 0.062, 0.015, 'light');
    for (let j = 0; j < 6; j++) {
      block(g, [0xfe933d, 0xc83238, 0xfff4b3][j % 3], a * (0.078 + j * 0.112), 0.637, 0, 0.11, 0.507, 0.53);
    }
  }
  bake(g);
}
function hazard(g, b, reduced) {
  const item = group(g, 0, 0, -b.z);
  let act;
  if (b.kind === 'dog') act = biscuit(item);
  if (b.kind === 'cart') trolley(item);
  const word = b.kind === 'gate' || b.kind === 'rumour';
  const color = b.kind === 'gate' ? 0xff5345 : 0xff669f;
  const trail = group(g, 0, 0.022, -b.z);
  if (word) {
    for (const s of both) block(item, color, 0, 1.16 + s * 0.55, 0, 9.61, 0.043, 0.049, 'light');
    block(item, b.kind === 'gate' ? 0x971732 : 0x792266, 0, 1.15, 0, 9.61, 1.04, 0.128, 'paint');
    for (let i = -4; i <= 4; i++)
      if (Math.abs(i) >= 3) {
        block(item, color, i, 1.15, 0.09, 0.24, 1.13, 0.026, 'light').rotation.z = -0.51;
        glow(item, i, 1.15, 0.08, color, 1.88, 0.234);
      }
    sign(
      item,
      b.kind === 'gate' ? 'ACCESS DENIED' : 'OFFICE GOSSIP',
      0,
      1.15,
      0.107,
      4.28,
      0.826,
      b.kind === 'gate' ? '#ffdbb2' : '#ffe1f8',
      '#441730',
    );
    bake(item, false);
  }
  for (const s of both) block(trail, word ? color : 0xff8557, 0, 0, s * 0.694, 9.238, 0.016, 0.058, 'light');
  for (let i = -8; i <= 8; i++)
    block(trail, word ? color : 0xff8557, i * 0.548, 0, 0, 0.192, 0.023, 0.723, 'light').rotation.y = 0.407;
  bake(trail, false);
  const shade = word ? null : shadow(g, 2.273, 1.77);
  let vanish = 0;
  return (t, dt, started) => {
    if (b.cleared) {
      if (!reduced && word && vanish < 1 && started) {
        vanish = Math.min(1, vanish + dt * 4.7);
        item.position.y = vanish * vanish * 5.6;
        item.scale.y = 1 - 0.9 * vanish;
        trail.visible = false;
        return;
      }
      item.visible = trail.visible = false;
      if (shade) shade.visible = false;
      return;
    }
    if (word) {
      trail.position.z = item.position.z = -b.front;
      if (b.kind === 'rumour' && !reduced) item.position.y = Math.sin(4.34 * t) * 0.074;
    } else {
      item.position.x = b.x;
      if (act) {
        const vel = Math.sign(b.x - (item.userData.prevX ?? b.x));
        if (vel) item.rotation.y = damp(item.rotation.y, vel * pi * 0.5, 19, dt);
        item.userData.prevX = b.x;
        act({ phase: started ? 'run' : 'idle', pass: {} }, t, dt);
      }
      shade.position.set(b.x, 0.033, -b.z);
    }
  };
}

// The same owl moves between the boardroom and the floor. Use the game's
// renderer and adaptive pixel budget. No additional WebGL context is needed.
export class OfficeView {
  constructor(host) {
    this.host = host;
    const scene = (this.scene = new T.Scene());
    this.lens = new T.PerspectiveCamera(47, 1, 0.08, 108);
    this.scene.fog = new T.FogExp2(0x4e6093, 0.017);
    this.cast = group(scene);
    this.floor = group(scene);
    this.course = group(scene);
    const owlRig = (this.owl = host.firstOwl || owl(null));
    host.firstOwl = null;
    scene.add(owlRig.root);
    const tag = group(owlRig.root.children[0]);
    for (const s of both)
      spline(
        tag,
        0x06a896,
        'wood',
        [
          [0.261 * s, 0.825, 0.318],
          [0.186 * s, 0.622, 0.416],
          [0, 0.471, 0.456],
        ],
        0.024,
      );
    rounded(tag, 0xffffea, 0, 0.378, 0.46, 0.186, 0.226, 0.02, 0.016);
    ball(tag, 0xd87323, 0, 0.403, 0.472, 0.053, 0.052, 0.013);
    block(tag, navy, 0, 0.318, 0.475, 0.118, 0.023, 0.007);
    bake(tag);
    this.shade = shadow(scene, 1.78, 1.52);
    this.key = new T.DirectionalLight(0xffebcb, 2.14);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    this.key.shadow.normalBias = 0.013;
    this.key.shadow.bias = -0.00025;
    Object.assign(this.key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.1, far: 37 });
    const rim = (this.rim = new T.DirectionalLight(0x94cfff, 2.63));
    rim.position.set(5, 6, -9);
    this.warm = new T.PointLight(0xffb151, 11, 6.8);
    this.floorLight = new T.PointLight(0x51f8ff, 6, 6);
    scene.add(
      new T.HemisphereLight(0xddeaff, 0xffb998, 1.25),
      this.key,
      this.key.target,
      this.warm,
      this.floorLight,
      rim,
    );
    this.clock = 0;
    this.follower = new T.Vector3();
    this.dot = new T.Vector3();
    this.street = group(scene);
  }
  setup(week, run) {
    const won = week.page === 'won';
    this.street.visible = won;
    if (won && !this.shuttle) this.shuttle = busStop(this.street);
    if (!run?.visit) this.city ??= skyline(this.scene);
    if (this.city) this.city.visible = !run?.visit;
    this.cast.visible = !run;
    if (!run) {
      this.shade.material.opacity = 0.73;
      this.floorLight.color.set(0x51f8ff);
    }
    this.course.visible = !!run;
    this.floor.visible = !!run && !run.visit;
    if (this.last !== run) {
      dispose(this.course);
      this.last = run;
      this.host.resolution.reset();
      this.workplace = null;
      if (run?.visit) {
        this.workplace = workplace(this.course, run, this);
      } else {
        this.scene.fog = new T.FogExp2(0x4e6093, 0.017);
        this.lens.far = 108;
      }
      if (run && !run.visit) {
        if (!this.floor.children.length) offices(this.floor);
        this.hazards = run.blocks
          .filter((b) => b.kind)
          .map((b) => hazard(this.course, b, this.host.profile.settings.reduced));
        this.wave = shockwave(this.course);
        this.rim.color.set([0x94cfff, 0x6dbfff, 0xffb7f9, 0x79fff6, 0xffaf77, 0xffd993][week.day]);
        this.marker = group(this.course);
        for (let i = 0; i < 10; i++) {
          for (const s of both)
            block(this.marker, warm, s * 0.121, 0.042, -i * 0.91, 0.32, 0.018, 0.065, 'light').rotation.y =
              -s * 0.43;
        }
        bake(this.marker, false);
        this.follower.set(run.p.x, 0, run.p.z);
      }
    }
    if (won && !this.act) {
      this.rim.color.set(0x94cfff);
      const npc = group(this.cast, 0.866, 0, -0.145);
      npc.scale.setScalar(1.275);
      npc.rotation.y = -0.51;
      this.act = pip(npc);
    }
  }
  ending(t, dt, w, h, box) {
    const lens = this.lens;
    this.act(
      { phase: t % 5 < 0.85 ? 'order' : 'idle', pass: { dir: 1 }, clock: t % 5, warning: 1.65 },
      t,
      dt,
      -0.35,
    );
    this.owl.animate({ grounded: true }, t, dt, true);
    this.shuttle(dt, this.host.profile.settings.reduced);
    this.owl.root.position.set(
      -0.941,
      !this.host.profile.settings.reduced ? 0.06 * Math.abs(Math.sin(t * 5)) : 0,
      0.404,
    );
    this.owl.root.rotation.y = 0.39 + 0.054 * Math.sin(t * 1.68);
    this.shade.position.set(-0.941, 0.016, 0.41);
    this.key.target.position.set(0, 1, 0);
    this.key.position.set(-4, 6, 7);
    this.warm.position.set(-1.84, 1.98, 1.55);
    this.warm.intensity = 6;
    this.floorLight.position.set(2.23, 2.61, -2.32);
    this.floorLight.intensity = 11;
    // Frame the live cast inside the unobstructed area of the layout.
    const ratio = Math.min(box.width / 5.05, box.height / 3.46);
    const drift = this.host.profile.settings.reduced ? 0 : Math.sin(t * 0.31) * 0.061;
    lens.fov = (2 * Math.atan(h / (2 * ratio * 5.16)) * 180) / pi;
    lens.position.set(drift, 1.56, 5.08);
    lens.lookAt(0, 1.21, 0);
    lens.setViewOffset(w, h, w / 2 - box.left - box.width / 2, h / 2 - box.top - box.height / 2, w, h);
  }
  effect(name, run) {
    if (run.visit || this.host.profile.settings.reduced || this.last !== run) return;
    const { p } = run;
    const record = name === 'checkpoint',
      respond = name === 'reflect' || name === 'shield' || name === 'dodged';
    if (record || respond) this.wave(0, new T.Vector3(p.x, 0.02, -p.z), record ? 1.62 : 4.51, respond);
  }
  aisle(run, t, dt, ratio) {
    const { p, week } = run;
    const lens = this.lens;
    lens.clearViewOffset();
    const tight = clamp((1.16 - ratio) * 1.5, 0, 1);
    const reduced = this.host.profile.settings.reduced;
    const eye = this.follower;
    eye.x = damp(eye.x, p.x, 9, dt);
    eye.z = run.started ? damp(eye.z, p.z, 15, dt) : p.z;
    eye.y = damp(eye.y, p.y, 6, dt);
    lens.fov = 54 + tight * 12;
    lens.position.set(
      eye.x * (0.63 + 0.285 * tight),
      3.55 + tight * 1.8 + (reduced ? 0 : 0.21 * eye.y),
      -eye.z + 5.51 + 1.8 * tight,
    );
    lens.lookAt(
      eye.x * (0.57 + 0.3 * tight) + clamp((run.target.x - eye.x) * 0.14, -0.6, 0.6),
      0.795,
      -eye.z - 3.91,
    );
    this.key.target.position.set(0, 0, -p.z - 3);
    this.key.position.set(-6, 11, -p.z + 4);
    this.warm.position.set(p.x - 1.45, 2.57, -p.z + 1.04);
    this.warm.intensity = 6;
    this.floorLight.position.set(run.target.x, 1.33, -run.target.z);
    this.floorLight.color.set(mint);
    this.floorLight.intensity = 7;
    this.owl.animate(
      { grounded: !p.y, vx: p.vz * 32, vs: p.vx * 32, vy: -p.vy * 32 },
      t,
      dt,
      !run.started,
      true,
    );
    this.owl.root.position.set(p.x, p.y, -p.z);
    this.shade.position.set(p.x, 0.032, -p.z);
    this.shade.material.opacity = 0.78 - p.y * 0.24;
    for (const act of this.hazards) act(t, dt, run.started);
    this.wave(dt);
    const dx = run.target.x - p.x,
      dz = run.target.z - p.z;
    this.marker.position.set(p.x, 0.005, -p.z);
    this.marker.rotation.y = -Math.atan2(dx, dz);
    const distance = Math.hypot(dx, dz);
    this.marker.scale.z = clamp(distance / 10, 0.1, 1);
    this.marker.visible = distance > 1.35;
    lens.updateProjectionMatrix();
    lens.updateMatrixWorld();
    this.dot.set(run.target.x, 2.08, -run.target.z).project(lens);
  }
  draw(week, run, dt, box) {
    const { canvas, renderer, resolution } = this.host;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    this.setup(week, run);
    const scale = resolution.update(dt) * Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(2150000 / (w * h)));
    const rw = Math.floor(w * scale),
      rh = Math.floor(h * scale);
    if (canvas.width !== rw || canvas.height !== rh) renderer.setSize(rw, rh, false);
    this.lens.aspect = w / h;
    this.clock += dt;
    if (run?.visit) this.workplace(this.clock, dt, w, h, box);
    else if (run) this.aisle(run, this.clock, dt, w / h);
    else this.ending(this.clock, dt, w, h, box);
    if (this.city?.visible) {
      this.city.position.z = this.lens.position.z;
      this.city.rotation.y = 0.3 + week.day * 0.46;
      this.city.material.color.set([0xffefd9, 0x97caff, 0xf3a7f4, 0x8eabdd, 0xffdda1, 0xd4c8ff][week.day]);
    }
    renderer.render(this.scene, this.lens);
  }
  destroy() {
    dispose(this.scene);
    this.key.shadow.dispose();
  }
}

// The last stop is a real 3D set so that the shuttle can pull in behind
// the cast and its doors can open when the route is reinstated.
function busStop(street) {
  const bus = group(street, -1, 0, -3.51);
  const teal = 0x097780,
    ivory = 0xffeca7,
    black = 0x141729;
  block(street, 0x233150, 0, -0.264, -4, 53, 0.23, 23);
  for (let i = -10; i < 11; i++) {
    block(street, 0x9a7e67, i * 1.25, -0.079, 0.97, 1.242, 0.142, 4.421);
    block(street, 0xf9b360, i * 1.25, -0.055, -1.27, 1.24, 0.119, 0.14);
    block(street, 0xffdb91, i * 3, -0.132, -5, 1.48, 0.02, 0.079);
    for (const s of both) {
      const col = i % 2 ? 0xffce7d : 0x8cdeff;
      bar(street, black, [s * 7, -0.18, i * 5], [s * 7, 4.85, i * 5], 0.109, 0.074);
      post(street, col, s * 7, 4.66, i * 5, 0.279, 0.278, 0.33, 18, 'light');
      glow(street, s * 7, 4.65, i * 5, col, 3.7, 0.67);
    }
  }
  rounded(bus, teal, 0, 1.63, 0, 9.324, 2.85, 2.238, 0.311, 'paint');
  rounded(bus, ivory, 0, 3.018, 0, 9.174, 0.229, 2.253, 0.122, 'paint');
  rounded(bus, black, 0, 2.031, 0, 9.353, 1.676, 2.264, 0.152);
  rounded(bus, 0x081c34, 4.624, 2.075, 0, 0.131, 1.43, 2.07, 0.13, 'window');
  block(bus, 0xffb848, -0.89, 0.954, 1.128, 7.395, 0.125, 0.034, 'light');
  block(bus, ivory, -0.93, 0.826, 1.13, 7.378, 0.069, 0.034, 'light');
  for (let i = 0; i < 6; i++) {
    const x = -3.84 + 1.23 * i;
    rounded(bus, 0x31546a, x, 2.02, 1.153, 1.153, 1.363, 0.044, 0.05, 'window');
    block(bus, 0xffc36e, x, 2.632, 1.188, 1.09, 0.09, 0.035, 'light');
    block(bus, 0x6e4b3e, x, 2.51, 1.175, 1.095, 0.097, 0.036);
    rounded(bus, 0x26425e, x - 0.24, 1.58, 1.18, 0.568, 0.431, 0.043, 0.056);
    if (i % 3) {
      ball(bus, 0x162e46, x, 1.625, 1.209, 0.329, 0.267, 0.031);
      ball(bus, 0x102039, x, 1.883, 1.205, 0.199, 0.207, 0.04);
    }
    block(bus, 0x6993ac, x - 0.25, 2.032, 1.249, 0.058, 1.39, 0.014, 'light').rotation.z = -0.26;
    glow(bus, x, 2.58, 1.231, 0xffaf4a, 1.91, 0.39);
  }
  for (const s of both) {
    const x = s * 3.39;
    for (const [radius, z, c] of [
      [0.566, 1.14, ink],
      [0.365, 1.202, 0x6595ab],
      [0.285, 1.23, 0x193348],
      [0.17, 1.254, brass],
    ]) {
      post(bus, c, x, 0.419, z, radius, radius, 0.1, 40, 'metal').rotation.x = pi / 2;
    }
    ball(bus, warm, 4.659, 0.682, s * 0.763, 0.046, 0.127, 0.168, 'light');
    glow(bus, 4.713, 0.682, s * 0.763, warm, 2, 0.714);
    block(bus, warm, s * 4.16, 2.935, 1.118, 0.258, 0.096, 0.047, 'light');
  }
  const doorX = 3.005;
  block(bus, black, doorX, 1.378, 1.158, 1.597, 2.21, 0.115);
  for (let i = 0; i < 3; i++) {
    block(bus, 0xffba5e, doorX, 0.239 + i * 0.211, 1.287, 1.38, 0.046, 0.072, 'light');
  }
  const doors = both.map((s) => {
    const pane = group(bus, doorX + s * 0.388, 1.343, 1.322);
    block(pane, 0x182332, 0, 0, 0, 0.772, 2.21, 0.051);
    rounded(pane, 0x236273, 0, 0.032, 0.037, 0.651, 2.032, 0.053, 0.065, 'window');
    block(pane, warm, -s * 0.33, 0, 0.09, 0.029, 2.18, 0.028, 'light');
    return bake(pane);
  });
  sign(bus, 'NIGHT SHIFT', 1.965, 2.744, 1.336, 2.387, 0.465, '#ffda88', '#141426');
  bake(bus);
  bake(street, false, true);
  let time = 0;
  return (dt, reduced) => {
    time += dt;
    const inPlace = reduced ? 1 : clamp(time / 1.77, 0, 1);
    bus.position.x = -1.837 - 10 * (1 - inPlace) ** 3;
    const open = reduced ? 1 : clamp((time - 1.72) / 0.63, 0, 1);
    doors.forEach((n, i) => (n.position.x = doorX + both[i] * (0.388 + 0.656 * open)));
  };
}
