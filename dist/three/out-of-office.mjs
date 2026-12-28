import { T, pi, group, rounded, bar, block, ring, ball, bake, clamp } from './mesh.mjs';
import { wingGrip } from './grip.mjs';

const ink = 0x162136,
  enamel = 0x106572,
  steel = 0x81abb9,
  brass = 0xffba3c;
const ease = T.MathUtils.smoothstep;

// A thick enamel slide, brass muzzle and three office stamp marks.
// Only the slide and the wing grip need to move independently.
function sidearm(root) {
  const grip = group(root);
  rounded(grip, ink, 0, 0.027, 0, 0.176, 0.38, 0.177, 0.038).rotation.x = 0.2;
  rounded(grip, enamel, 0, -0.024, -0.013, 0.189, 0.207, 0.14, 0.026).rotation.x = 0.2;
  rounded(grip, ink, 0, -0.155, -0.04, 0.202, 0.053, 0.194, 0.018);
  rounded(grip, ink, 0, 0.14, 0.197, 0.215, 0.158, 0.674, 0.028);
  rounded(grip, steel, 0, 0.073, 0.335, 0.184, 0.052, 0.29, 0.013);
  ring(grip, ink, 0, 0.03, 0.16, 0.083, 0.014, 'metal', 14).rotation.y = pi / 2;
  bar(grip, brass, [0, 0.083, 0.152], [0, 0.016, 0.136], 0.022, 0.016, 'metal');
  bar(grip, ink, [0, 0.208, 0.433], [0, 0.208, 0.661], 0.102, 0.085, 'metal');
  bar(grip, brass, [0, 0.208, 0.55], [0, 0.208, 0.663], 0.106, 0.106, 'metal');
  bar(grip, ink, [0, 0.208, 0.664], [0, 0.208, 0.668], 0.065, 0.065);
  const slide = group(grip);
  rounded(slide, ink, 0, 0.243, 0.18, 0.229, 0.178, 0.737, 0.032);
  rounded(slide, enamel, 0, 0.251, 0.199, 0.241, 0.138, 0.618, 0.024, 'paint');
  for (const s of [-1, 1]) {
    block(slide, brass, s * 0.121, 0.25, 0.318, 0.015, 0.049, 0.282, 'metal');
    for (let i = 0; i < 3; i++)
      block(slide, steel, s * 0.12, 0.247, -0.067 + 0.054 * i, 0.013, 0.094, 0.022).rotation.x = 0.29;
    block(slide, ink, s * 0.076, 0.358, -0.116, 0.05, 0.065, 0.098);
    block(slide, 0xffefaa, s * 0.076, 0.357, -0.168, 0.025, 0.027, 0.007, 'light');
  }
  block(slide, brass, 0, 0.356, 0.461, 0.029, 0.047, 0.085, 'light');
  bake(slide, false);
  bake(grip, false);
  const muzzle = group(grip, 0, 0.208, 0.684);
  const flash = group(muzzle);
  for (let i = 0; i < 7; i++) {
    const a = (i * 2 * pi) / 7;
    bar(flash, brass, [0, 0, 0], [Math.cos(a) * 0.256, Math.sin(a) * 0.256, 0.184], 0.083, 0.001, 'light', 4);
  }
  bar(flash, 0xfff9b7, [0, 0, 0], [0, 0, 0.526], 0.139, 0.004, 'light', 6);
  bake(flash, false);
  return { grip, slide, muzzle, flash };
}

export class GunView {
  constructor(view) {
    this.view = view;
    this.weapon = sidearm(view.owl.root);
    this.grab = wingGrip();
    this.wing = view.owl.limbs.find((l) => l.s === -1).lift;
    this.beam = group(view.scene);
    bar(this.beam, 0xffe88d, [0, 0, 0], [0, 0, 1], 0.023, 0.006, 'light', 5);
    bake(this.beam, false);
    this.impact = group(view.scene);
    for (let i = 0; i < 9; i++) {
      const a = (2 * pi * i) / 9,
        dx = Math.cos(a),
        dy = Math.sin(a);
      bar(
        this.impact,
        i % 2 ? 0xffbc27 : 0xfff0a7,
        [dx * 0.12, dy * 0.12, 0],
        [dx * 0.54, dy * 0.54, 0.068],
        0.043,
        0.003,
        'light',
        4,
      );
      ball(this.impact, brass, dx * 0.65, dy * 0.65, 0.052, 0.04, 0.04, 0.04, 'light');
    }
    bake(this.impact, false);
    this.point = new T.Vector3();
    this.end = new T.Vector3();
    this.screen = new T.Vector3();
    this.pending = [];
  }
  // Project real animated actors with the camera used for this frame.
  // A tap must land on the silhouette. Keyboard assist favours the
  // centre of the view, skipping people behind cover.
  aim(gun, u, v) {
    const {
      city: m,
      lens,
      host: { canvas },
    } = this.view;
    const direct = u != null;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const mouseX = u ?? 0.5,
      mouseY = v ?? 0.49;
    const candidates = this.pending;
    candidates.length = 0;
    const point = this.point;
    gun.targets((actor, x, y, z, d2) => {
      point.set(x, y, -z).project(lens);
      if (Math.abs(point.x) > 1.01 || Math.abs(point.y) > 1.02 || point.z < 0 || point.z >= 1) return;
      const sx = 0.5 + 0.5 * point.x,
        sy = 0.5 - 0.5 * point.y;
      const dx = (sx - mouseX) * w,
        dy = (sy - mouseY) * h;
      const size = Math.abs(point.set(x, y + 1, -z).project(lens).y * 0.5 + sy - 0.5) * h;
      const allowance = actor.boss ? 0.85 : 0.51;
      const rx = clamp(size * allowance + 10, 19, w * 0.17),
        ry = clamp(size * (dy < 0 ? 1.16 : 0.78) + 9, 21, h * 0.23);
      const score = direct ? (dx / rx) ** 2 + (dy / ry) ** 2 : Math.hypot(dx, dy) / h + Math.sqrt(d2) * 0.011;
      if (direct && score > 1) return;
      candidates.push({ actor, x, y, z, sx, sy, score });
    });
    candidates.sort((a, b) => a.score - b.score);
    for (const a of candidates) if (gun.trace(a.x, a.y, a.z) >= 0.999) return a;
    const dir = point
      .set(mouseX * 2 - 1, 1 - mouseY * 2, 0.5)
      .unproject(lens)
      .sub(lens.position)
      .normalize();
    const depth = dir.y < -0.001 ? clamp((m.p.y + 0.86 - lens.position.y) / dir.y, 2, 26) : 26;
    point.multiplyScalar(depth).add(lens.position);
    return { sx: mouseX, sy: mouseY, x: point.x, y: Math.max(m.p.y + 0.44, point.y), z: -point.z };
  }
  update(gun) {
    const { grip, slide, muzzle, flash } = this.weapon;
    const { lens, city: m, owl } = this.view;
    this.beam.visible = this.impact.visible = flash.visible = false;
    grip.visible = !!gun?.armed;
    if (!grip.visible) return;
    const shot = gun.shot;
    const t = shot?.age ?? 2;
    const reduced = m.settings.reduced;
    const kick = reduced ? 0 : Math.sin(pi * ease(t, 0, 0.224));
    const reload = !gun.rounds && !reduced ? Math.sin(pi * ease(1.04 - gun.cooldown, 0.22, 1.04)) : 0;
    const sway = reduced ? 0 : 0.022 * Math.sin(m.time * 4);
    if (!gun.focus || gun.focus.actor?.impact || m.time >= this.nextScan || this.lastRoom !== m.office) {
      gun.focus = this.aim(gun);
      this.lastRoom = m.office;
      this.nextScan = m.time + 1 / 30;
    }
    const lock = t < 0.33 ? shot : gun.focus;
    grip.position.set(
      -0.71 + 0.24 * reload,
      0.86 + sway + 0.095 * kick + 0.089 * reload,
      0.54 - 0.183 * kick - 0.17 * reload,
    );
    this.end.set(lock.x, lock.y - 0.206, -lock.z);
    grip.lookAt(this.end);
    grip.rotateX(-0.39 * kick - 0.86 * reload);
    grip.rotateZ(-0.6 * reload);
    slide.position.z = -kick * 0.093;
    this.grab(this.wing, grip, 0, -0.018, 1);
    owl.face.neck.rotation.x += kick * 0.089;
    owl.face.frames.position.y += kick * 0.033;
    owl.body.rotation.x -= kick * 0.073;
    if (!shot) return;
    this.end.set(shot.x, shot.y, -shot.z);
    const projected = this.screen.copy(this.end).project(lens);
    shot.sx = clamp(0.5 + 0.5 * projected.x, 0.12, 0.88);
    shot.sy = clamp(0.5 - 0.5 * projected.y, 0.19, 0.79);
    if (reduced) return;
    flash.visible = t < 0.086;
    if (flash.visible) flash.scale.setScalar(1 - ease(t, 0.033, 0.086));
    if (t < 0.135) {
      const start = muzzle.getWorldPosition(this.point);
      const d = start.distanceTo(this.end);
      this.beam.visible = d > 0.38;
      this.beam.position.copy(start).lerp(this.end, ease(t, 0.035, 0.135));
      this.beam.lookAt(this.end);
      this.beam.scale.z = d * (1 - ease(t, 0.035, 0.135));
    }
    if (t > 0.034 && t < 0.304 && shot.hit) {
      this.impact.visible = true;
      this.impact.position.copy(this.end);
      this.impact.quaternion.copy(lens.quaternion);
      this.impact.rotateZ(0.51 * t);
      this.impact.scale.setScalar(0.143 + Math.sin(pi * ease(t, 0.034, 0.304)) * 1.38);
    }
  }
}
