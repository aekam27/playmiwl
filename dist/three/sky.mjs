import { T, block, group, bake, glow, jewel, ring, bar, pi, tau, clamp, damp, gradient } from './mesh.mjs';
import { drawMesh } from './surface.mjs';
import { hoops, stream } from './flight.mjs';
import { district } from './city.mjs';
import { ribbon, windLines } from './motion.mjs';

function crown(delivery) {
  const g = group(null);
  if (delivery) {
    // The seal sits just above the flight line so Miwl stays visible.
    block(g, 0xfff2cd, 0, 0.42, 0, 0.42, 0.27, 0.05, 'light');
    for (const s of [-1, 1]) {
      bar(g, 0x126864, [s * 0.21, 0.55, 0.035], [0, 0.395, 0.035], 0.022, 0.022, 'light');
      bar(g, 0x14838c, [s * 0.21, 0.29, 0.035], [s * 0.06, 0.44, 0.035], 0.014, 0.014, 'light');
    }
    jewel(g, 0xf26633, 0, 0.405, 0.056, 0.076, 0.074, 0.04, 'light');
  }
  // The brass hoop has a luminous inner bevel and four inset compass points.
  ring(g, 0x9a4b17, 0, 0, 0, 1.037, 0.061, 'metal', 88);
  ring(g, 0xffbc37, 0, 0, 0.038, 1.067, 0.022, 'light', 88);
  ring(g, 0xffde68, 0, 0, 0.059, 1.009, 0.03, 'light', 88);
  ring(g, 0xffffcf, 0, 0, 0.053, 0.985, 0.012, 'light', 88);
  ring(g, 0xffbe34, 0, 0, 0, 1.138, 0.008, 'light', 96);
  for (let i = 0; i < 48; i++) {
    const a = (i * tau) / 48,
      c = Math.cos(a),
      s = Math.sin(a);
    const marker = jewel(
      g,
      i % 3 ? 0xffdf79 : 0xfff4b6,
      c * 1.101,
      s * 1.101,
      0.02,
      i % 3 ? 0.017 : 0.027,
      i % 3 ? 0.012 : 0.02,
      0.02,
      'light',
    );
    marker.rotation.z = a;
    if (i % 12) continue;
    jewel(g, 0xdd7a0f, c * 1.08, s * 1.08, 0.021, 0.216, 0.113, 0.085, 'metal').rotation.z = a;
    jewel(g, 0xfff9bc, c * 1.08, s * 1.08, 0.094, 0.143, 0.064, 0.045, 'light').rotation.z = a;
    glow(g, c * 1.08, s * 1.08, 0.13, 0xffbc31, 0.88, 0.85);
  }
  for (const side of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const a = 0.089 - j * 0.107;
      bar(
        g,
        0xffcf58,
        [side * 1.095, a, 0],
        [side * (1.59 - 0.109 * j), a + 0.145 - 0.052 * j, -0.076],
        0.055,
        0.003,
        'metal',
      );
      bar(
        g,
        0xffefab,
        [side * 1.137, a, 0.057],
        [side * (1.55 - 0.103 * j), a + 0.139 - 0.052 * j, -0.063],
        0.018,
        0.002,
        'light',
      );
    }
  const aura = drawMesh(
    g,
    new T.PlaneGeometry(3.5, 3.5),
    new T.ShaderMaterial({
      vertexShader: `varying vec2 tc;void main(){tc=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 tc;void main(){
      float d=length(tc-.5)*3.5;
      float a=abs(d-1.);
      float l=.36*exp(-8.*a)+.52*exp(-32.*a);
      gl_FragColor=vec4(1.,.61,.073,l);
   }`,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    false,
    false,
  );
  aura.position.z = 0.09;
  bake(g, false, false);
  return g;
}

function gates(g, delivery) {
  const model = crown(delivery);
  const groups = [model, model.clone(), model.clone(), model.clone()];
  g.add(...groups);
  // Flecks of light trace the arc to the next ring.
  const count = 42,
    geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3);
  geo.setAttribute('position', pos);
  const motes = new T.Points(
    geo,
    new T.PointsMaterial({
      map: gradient([
        [0, '#fff'],
        [0.36, '#ffefb6'],
        [0.67, '#ff950483'],
        [1, '#ff690000'],
      ]),
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      size: 0.279,
    }),
  );
  motes.frustumCulled = false;
  g.add(motes);
  return (game, t) => {
    const p = game.player;
    groups.forEach((obj, j) => {
      const i = game.next + j - 1,
        a = hoops[i];
      obj.visible = !!a && a.x - p.x > -5.6 && a.x - p.x < 90;
      if (!obj.visible) return;
      obj.position.set(stream(a.x) + a.side, a.y, -a.x);
      obj.rotation.z = 0.06 * Math.sin(t + i);
      obj.scale.setScalar(a.radius * (1 + Math.max(0, p.x - a.x) * 0.167));
    });
    let n = 0;
    for (let i = game.next; i < game.next + 3; i++) {
      const a = hoops[i - 1] || { x: 0, side: 0, y: 5.8 },
        b = hoops[i];
      if (!b) break;
      for (let j = 0; j < 14; j++) {
        const v = (j + 0.5) / 14,
          x = a.x + v * (b.x - a.x);
        if (x < p.x + 0.3 || x > p.x + 61) continue;
        const u = v * v * (3 - 2 * v);
        pos.setXYZ(
          n++,
          stream(x) + a.side + (b.side - a.side) * u + 0.075 * Math.sin(3 * t + j),
          a.y + (b.y - a.y) * u + 0.104 * Math.cos(3.1 * t + j),
          -x,
        );
      }
    }
    geo.setDrawRange(0, n);
    pos.needsUpdate = true;
  };
}
const moon = new T.Color(0xfff2cb),
  dawn = new T.Color(0xffb96b);
// Sky Rush shares the campaign rig, lighting and drawing buffer.
export function skyCourse(world, delivery) {
  const { content: g, hero, lens, scene, renderer, sparks, sun, rim, lights, profile } = world;
  const avenue = district(g, scene, lens, 0, null),
    rings = gates(g, delivery);
  const trails = hero.tips.map((tip) => ribbon(g, tip, 0.284)),
    wind = windLines(g);
  const point = new T.Vector3(),
    marker = new T.Vector3();
  const pose = { glide: true, grounded: false };
  const backLight = lights[0],
    goldLight = lights[1];

  hero.root.scale.setScalar(0.834);
  function update(game, dt, waiting) {
    const { player: p, result } = game;
    const t = world.clock;
    const reduced = profile.settings.reduced;
    const slim = clamp((1.22 - lens.aspect) * 1.49, 0, 1);
    const rig = (world.camera ??= { side: p.side, y: p.y, roll: 0, boost: 0, hit: null, bob: 0 });
    const fast = p.turbo ? 1 : game.surge * 0.94;
    const bank = p.vs / 11.8;
    rig.boost = damp(rig.boost, fast, 8, dt);
    rig.roll = damp(rig.roll, reduced ? 0 : -0.108 * bank, 6, dt);
    rig.y = damp(rig.y, p.y, 10, dt);
    rig.side = damp(rig.side, p.side, 11, dt);
    const glide = reduced ? 0 : waiting ? 0.186 * Math.sin(3 * t) : 0.043 * Math.sin(t * 8);
    point.set(stream(p.x) + p.side, p.y + glide, -p.x);
    Object.assign(pose, { vx: p.vx * 13, vy: -p.vy * 36, vs: p.vs * 20, turbo: p.turbo });
    hero.animate(pose, t, dt, false);
    hero.root.position.copy(point);
    hero.root.position.y -= 0.681;
    // Follow the avenue but let the owl lead the camera on turns.
    const back = 6.1 + slim * 2.48 - (reduced ? 0 : rig.boost * 0.55);
    const ahead = 12;
    const dy = rig.y - p.y;
    lens.position.set(stream(p.x - back) + rig.side, p.y + 1.98 + 0.33 * slim + dy * 0.82, -p.x + back);
    lens.fov = 55 + slim * 14 + (reduced ? 0 : rig.boost * 11);
    lens.lookAt(stream(p.x + ahead) + p.side * 0.85, p.y + 0.25 + dy * 0.43 + p.vy * 0.062, -p.x - ahead);
    lens.rotateZ(rig.roll);
    lens.updateProjectionMatrix();
    lens.updateMatrixWorld();
    const next = hoops[game.next];
    if (next) {
      marker.set(stream(next.x) + next.side, next.y, -next.x).project(lens);
      game.targetX = marker.x;
      game.targetY = marker.y;
    }
    if (result && rig.hit !== result) {
      rig.hit = result;
      if (result.points && !reduced) {
        const a = hoops[result.index];
        for (let k = 0; k < 15; k++) {
          const b = (k * tau) / 15;
          sparks.burst(
            stream(a.x) + a.side + Math.cos(b) * a.radius,
            a.y + Math.sin(b) * a.radius,
            -a.x - 0.55,
            0xffce42,
            4,
            1.15,
          );
        }
      }
    }
    rings(game, reduced ? 0 : t);
    for (const trail of trails)
      trail(t, lens.position, reduced ? 0 : 0.044 + rig.boost * 0.066, p.turbo ? 0x81fbff : 0xffe8a3);
    wind(lens, dt, reduced || waiting ? 0 : rig.boost + 0.05);
    if (!reduced && p.y < 2.14 && t - rig.bob > 0.031) {
      sparks.burst(point.x, point.y - 0.53, point.z + 0.17, 0x9cefff, 4, 0.75);
      rig.bob = t;
    }
    sparks.draw(point, t, dt, reduced);
    sun.target.position.copy(point);
    sun.position.set(point.x - 6, point.y + 12, point.z - 8);
    sun.color.copy(moon).lerp(dawn, clamp((p.x - 587) / 112, 0, 1));
    rim.position.set(4, 6, 5);
    rim.color.set(0xffdbc0);
    backLight.position.copy(point);
    backLight.position.y += 1.06;
    backLight.position.z += 1.38;
    backLight.color.set(p.turbo ? 0x49efff : 0xffb132);
    backLight.intensity = 2.6 + rig.boost * 3.7;
    if (next) {
      goldLight.position.set(stream(next.x) + next.side, next.y, -next.x);
      goldLight.color.set(0xffc14d);
      goldLight.intensity = 16;
      goldLight.distance = 7;
    } else goldLight.intensity = 0;
    avenue(p.x, t);
    renderer.render(scene, lens);
  }
  return {
    update,
    dispose() {
      rim.position.set(5, 7, -11);
      goldLight.distance = 5.6;
    },
  };
}
