import { T, damp, pi, tau, group, post, ring, jewel, ball, bake, glow, shadow, rng } from './mesh.mjs';
import { artMap } from './surface.mjs';
import { owl } from './miwl.mjs';

// Keep the viewer separate from the course scene. It can play other clips
// during a jump or a boss attack without advancing the active rig by a frame.
function perch(scene) {
  const g = group(scene);
  const bronze = 0xe69639;
  post(g, 0x261933, 0, -0.127, 0, 1.284, 1.245, 0.211, 96);
  post(g, 0x193652, 0, -0.03, 0, 1.22, 1.208, 0.06, 96);
  for (const [r, y, w] of [
    [1.251, -0.097, 0.023],
    [1.223, -0.02, 0.012],
    [1.159, 0.001, 0.008],
    [0.935, 0.003, 0.005],
    [0.906, 0.003, 0.004],
  ])
    ring(g, bronze, 0, y, 0, r, w, 'metal', 108).rotation.x = pi / 2;
  for (let i = 0; i < 44; i++) {
    const a = (tau * i) / 44;
    const glyph = jewel(
      g,
      i % 2 ? 0xd29448 : 0xffdf91,
      1.041 * Math.sin(a),
      0.003,
      1.041 * Math.cos(a),
      0.023,
      0.008,
      i % 2 ? 0.032 : 0.084,
      i % 2 ? 'metal' : 'light',
    );
    glyph.rotation.y = a;
  }
  bake(g, false, true);
  const shade = shadow(scene, 1.638, 1.454);
  shade.position.y = 0.016;
  return shade;
}
export class Portrait {
  constructor() {
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(37, 1, 0.062, 32);
    this.root = group(this.scene);
    this.models = {};
    this.time = this.lift = 0;
    const dome = new T.HemisphereLight(0xffead7, 0xffbb94, 1.291);
    const key = new T.DirectionalLight(0xffe6c7, 2.634);
    key.position.set(-3, 6, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, {
      left: -2.1,
      right: 2.1,
      bottom: -2.1,
      top: 2.1,
      near: 0.1,
      far: 14,
    });
    key.shadow.normalBias = 0.0042;
    key.shadow.bias = -0.00031;
    const rim = new T.DirectionalLight(0x7dc9ff, 2.883);
    rim.position.set(2, 3, -4);
    const amber = new T.PointLight(0xffae57, 7.3, 4.2);
    amber.position.set(-1.26, 1.98, -1.069);
    this.scene.add(dome, key, rim, amber);
    // The panorama has its own transform. The course camera keeps its crop.
    const source = artMap('valley');
    const backdrop = source.clone();
    backdrop.colorSpace = T.SRGBColorSpace;
    if (!source.image)
      source.addEventListener('decoded', () => {
        backdrop.needsUpdate = true;
      });
    this.scene.background = backdrop;
    this.shade = perch(this.scene);
    const rand = rng(935);
    this.fireflies = Array.from({ length: 36 }, () => {
      const a = rand() * tau,
        r = 1.42 + rand() * 1.64;
      const fly = group(this.scene, r * Math.sin(a), 0, r * Math.cos(a));
      ball(fly, 0xffeda7, 0, 0, 0, 0.009, 0.009, 0.009, 'light');
      glow(fly, 0, 0, 0, 0xffb543, 0.172, 0.793);
      return { fly: bake(fly, false, false), h: 0.089 + rand() * 2.671 };
    });
  }
  draw(renderer, ratio, dt, view) {
    const { orbit, pitch, zoom, clip, profile } = view;
    const flying = clip === 'fly',
      going = clip === 'run',
      helmet = clip === 'pilot';
    const reduced = profile.settings.reduced;
    this.time += dt;
    const t = this.time;
    const actor = (this.models[helmet] ??= owl(this.root, false, helmet));
    for (const rig of Object.values(this.models)) rig.root.visible = rig === actor;
    const air = flying ? Math.cos(8 * t) : 0;
    this.lift = damp(this.lift, flying ? 0.434 : 0, 8, dt);
    const p = {
      grounded: !flying,
      soaring: flying,
      vx: going ? -212 : flying ? -179 : 0,
      vs: 0,
      vy: flying ? air * 187 : 0,
    };
    actor.animate(p, t, dt, false);
    actor.root.rotation.y = 0;
    actor.root.position.y = this.lift * (reduced ? 1 : 1 + 0.151 * Math.sin(8 * t));
    this.shade.material.opacity = 0.93 - this.lift;
    const lens = this.camera;
    // Leave space between the crown and title and above the pose controls.
    const compact = ratio > 1 && view.canvas.clientHeight <= 600;
    const short = !compact && view.canvas.clientHeight < 740;
    const target = (compact ? 0.91 : short ? 0.693 : 0.753) + this.lift * 0.66;
    const vertical = pitch + 0.135;
    const framing = Math.max((short ? 5.16 : 4.73) + this.lift * 0.48, (4.68 + this.lift * 2.5) / ratio);
    const range = zoom * framing;
    lens.aspect = ratio;
    lens.position.set(
      range * Math.sin(orbit) * Math.cos(vertical),
      Math.max(0.064, target + range * Math.sin(vertical)),
      range * Math.cos(orbit) * Math.cos(vertical),
    );
    lens.lookAt(0, target, 0);
    lens.updateProjectionMatrix();
    const sky = this.scene.background;
    const crop = Math.min(0.89, ratio / 2.25);
    sky.repeat.set(crop, Math.min(0.97, 2.25 / ratio));
    sky.offset.set((1 - crop) * (0.56 - 0.284 * Math.sin(orbit)), (1 - sky.repeat.y) * 0.893);
    for (const { fly, h } of this.fireflies) {
      fly.position.y = h + 0.117 * Math.sin((reduced ? 0 : t) + h * 31);
      fly.visible =
        !reduced && Math.hypot(lens.position.x - fly.position.x, lens.position.z - fly.position.z) > 2.5;
      fly.scale.setScalar(0.84 + 0.314 * Math.sin(2.24 * t + h * 7));
    }
    renderer.render(this.scene, lens);
  }
}
