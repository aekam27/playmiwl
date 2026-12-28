import {
  T,
  group,
  bar,
  post,
  ball,
  block,
  rounded,
  ring,
  jewel,
  bake,
  glow,
  pi,
  tau,
  shadow,
} from './mesh.mjs';
import { UNIT as U } from './course.mjs';

const iron = 0x242139,
  brass = 0xe6a249,
  silver = 0xc4dbeb;
const hot = 0xff2346,
  open = 0x4effbd,
  closing = 0xffb32a;
const sides = [-1, 1],
  beams = 8;

// One transparent draw for all eight beams, their falloff, and the pulses
// that travel between the emitters. Each core lines up with a real nozzle.
function curtain(g, w, h) {
  const mat = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 }, count: { value: beams } },
    vertexShader: `varying vec2 st;
     void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `varying vec2 st;
     uniform float clock,count;
     void main(){
       float row=st.y*count;
       float d=abs(fract(row)-.5);
       float dir=2.*mod(floor(row),2.)-1.;
       float u=fract(st.x*1.84-clock*dir*1.37+floor(row)*.41);
       float pulse=exp(-abs(u-.5)*29.);
       float bloom=exp(-d*8.);
       float core=1.-smoothstep(.012,.046,d);
       float source=exp(-min(st.x,1.-st.x)*21.);
       vec3 c=mix(vec3(1.,.004,.049),vec3(1.,.83,.58),core);
       c+=vec3(1.,.41,.25)*bloom*(pulse*2.9+source*2.);
       float aura=(.86+source*.63+pulse*.78)*bloom;
       gl_FragColor=vec4(c,clamp(.069+aura+.5*core,0.,1.));
       #include <colorspace_fragment>
     }`,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const screen = new T.Mesh(new T.PlaneGeometry(2 * w, h), mat);
  screen.position.y = h / 2;
  g.add(screen);
  return (t) => (mat.uniforms.clock.value = t);
}
function gate(g, h) {
  const w = h.half / U,
    height = h.h / U;
  const z = 0.302;
  const active = group(g),
    safe = group(g),
    warn = group(g);
  const animate = curtain(active, w, height);
  // Raised brass end caps with a pair of recessed countdown strips.
  const cells = Array.from({ length: beams }, () => new T.MeshBasicMaterial({ color: hot }));
  const cellGeometry = new T.BoxGeometry(0.163, 0.195, 0.034);
  for (const s of sides) {
    const x = s * (w + 0.104);
    post(g, iron, x, height * 0.5, 0, 0.281, 0.228, height, 10, 'metal');
    for (const y of [0.25, height - 0.25]) {
      post(g, iron, x, y, 0, 0.395, 0.358, 0.59, 8, 'metal');
      for (const dy of [-0.159, 0.198]) post(g, brass, x, y + dy, 0, 0.411, 0.41, 0.065, 8, 'metal');
    }
    for (const side of sides)
      bar(
        g,
        brass,
        [x + side * 0.149, 0.48, 0.228],
        [x + side * 0.149, height - 0.39, 0.228],
        0.029,
        0.029,
        'metal',
      );
    for (let j = 0; j < beams; j++) {
      const y = (height * (j + 0.5)) / beams;
      post(g, brass, x, y, 0, 0.294, 0.294, 0.073, 12, 'metal');
      bar(g, iron, [x, y, 0], [x - s * 0.418, y, 0], 0.178, 0.12, 'metal');
      bar(g, brass, [x - s * 0.32, y, 0], [x - s * 0.42, y, 0], 0.149, 0.146, 'metal');
      for (const [state, c] of [
        [active, hot],
        [safe, open],
        [warn, closing],
      ]) {
        ball(state, c, x - s * 0.442, y, 0, 0.066, 0.113, 0.113, 'light');
      }
      glow(active, x - s * 0.487, y, 0.032, hot, 0.99, 0.92);
      const cell = new T.Mesh(cellGeometry, cells[j]);
      cell.position.set(x, 0.71 + 0.258 * j, z + 0.033);
      g.add(cell);
    }
    rounded(g, iron, x, 1.607, z - 0.025, 0.289, 2.176, 0.104, 0.044, 'metal');
    // A ring and jewel remain readable while the rest of the gate is
    // outside a phone's narrow field of view.
    for (const y of [3.042, height + 0.163]) {
      ball(g, iron, x, y, 0.179, 0.353, 0.43, 0.184, 'metal');
      ring(g, brass, x, y, 0.321, 0.269, 0.047, 'metal');
      for (const [state, c] of [
        [active, hot],
        [safe, open],
        [warn, closing],
      ]) {
        jewel(state, c, x, y, 0.375, 0.148, 0.221, 0.143, 'light');
        glow(state, x, y, 0.477, c, 1.716, 0.69);
      }
    }
    bar(g, brass, [x, height - 0.874, 0], [x - s * 0.84, height + 0.053, 0], 0.079, 0.079, 'metal');
  }
  for (const y of [height + 0.039, height + 0.226]) block(g, brass, 0, y, 0, w * 2, 0.057, 0.344, 'metal');
  block(g, iron, 0, height + 0.121, 0, w * 2, 0.162, 0.343, 'metal');
  for (const [state, c] of [
    [active, hot],
    [safe, open],
    [warn, closing],
  ]) {
    for (const a of sides) block(state, c, 0, 0.054, a * 0.234, 2 * w, 0.033, 0.047, 'light');
    for (const x of [-0.72, -0.36, 0, 0.36, 0.72]) glow(state, x * w, 0.094, 0.092, c, 1.45, 0.36);
  }
  for (const s of sides) {
    for (const x of [-1.64, 0, 1.64]) {
      for (const dz of [-0.562, 0.162, 0.886]) {
        bar(safe, open, [x, 0.062, dz - 0.17], [x + s * 0.35, 0.062, dz + 0.073], 0.056, 0.05, 'light');
      }
      bar(active, hot, [x + s * 0.231, 0.063, 0.467], [x - s * 0.231, 0.063, 0.947], 0.044, 0.044, 'light');
      bar(
        warn,
        closing,
        [x + s * 0.192, 0.063, 0.45],
        [x - s * 0.192, 0.063, 0.986],
        0.054,
        0.054,
        'light',
      );
    }
  }
  bake(g);
  for (const obj of [active, safe, warn]) bake(obj, false, false);
  return (haz, t) => {
    active.visible = haz.active;
    safe.visible = !haz.active && !haz.warning;
    warn.visible = haz.warning;
    const remaining = haz.untilToggle / (haz.active ? h.timing.on : h.timing.period - h.timing.on);
    for (let i = 0; i < cells.length; i++)
      cells[i].color.set(
        i >= remaining * beams ? 0x382d3b : haz.active ? hot : haz.warning ? closing : open,
      );
    if (haz.active) animate(t);
  };
}
function blades(g, h) {
  const extent = h.sweep / U;
  const travel = group(g);
  const rotor = group(travel, 0, 0.028, 0);
  for (const s of sides) {
    block(g, iron, 0, 0.021, 0.217 * s, 2 * extent + 0.374, 0.086, 0.178, 'metal');
    block(g, brass, 0, 0.067, 0.217 * s, 2 * extent + 0.365, 0.022, 0.047, 'metal');
    for (let j = -7; j <= 7; j++) {
      const x = (extent * j) / 7;
      block(g, 0xff852e, x, 0.049, 0.424 * s, 0.068, 0.024, 0.164, 'light').rotation.y = -s * 0.467;
    }
    rounded(g, iron, s * (extent + 0.221), 0.113, 0, 0.26, 0.262, 0.801, 0.062, 'metal');
    block(g, hot, s * (extent + 0.221), 0.248, 0, 0.106, 0.032, 0.623, 'light');
    for (const z of [-0.187, 0.187])
      ball(g, brass, s * (extent + 0.222), 0.252, z, 0.056, 0.029, 0.056, 'metal');
  }
  // A radial saw with hooked teeth and a bearing on both faces.
  bar(rotor, iron, [0, 0, -0.113], [0, 0, 0.113], 0.511, 0.511, 'metal', 40);
  for (let j = 0; j < 16; j++) {
    const a = (tau * j) / 16;
    const x = Math.sin(a),
      y = Math.cos(a);
    const tooth = jewel(
      rotor,
      j % 2 ? silver : 0xffe8bb,
      0.529 * x,
      0.529 * y,
      0,
      0.115,
      0.19,
      0.092,
      'metal',
    );
    tooth.rotation.z = -a - 0.466;
    const gem = jewel(rotor, hot, 0.561 * x, 0.561 * y, 0, 0.061, 0.155, 0.105, 'light');
    gem.rotation.z = tooth.rotation.z;
    for (const s of sides)
      ball(rotor, brass, 0.362 * x, 0.362 * y, s * 0.118, 0.032, 0.033, 0.016, 'metal');
  }
  for (const s of sides) {
    ring(rotor, hot, 0, 0, s * 0.119, 0.451, 0.043, 'light');
    ring(rotor, brass, 0, 0, s * 0.122, 0.276, 0.026, 'metal');
    bar(rotor, brass, [0, 0, 0.119 * s], [0, 0, 0.239 * s], 0.188, 0.113, 'metal');
    ball(rotor, 0xff5928, 0, 0, s * 0.232, 0.105, 0.105, 0.045, 'light');
    glow(travel, 0, 0.221, s * 0.224, hot, 1.83, 0.67);
  }
  const shade = shadow(travel, 1.768, 1.131);
  shade.position.y = 0.091;
  const sparks = group(travel);
  for (let i = 0; i < 18; i++) {
    const s = i % 2 ? 1 : -1;
    const x = 0.41 + 0.047 * i;
    jewel(
      sparks,
      i % 3 ? 0xffac35 : 0xfff5b8,
      s * x,
      0.077 + ((i * 13) % 17) * 0.017,
      0.26 * Math.sin(i),
      0.067,
      0.013,
      0.015,
      'light',
    ).rotation.z = s * x * 0.31;
  }
  bake(g);
  bake(rotor);
  bake(sparks, false, false);
  return (haz, t) => {
    travel.position.x = (haz.side - h.side) / U;
    rotor.rotation.z = -t * 7.63 - travel.position.x * 1.59;
    sparks.scale.x = 0.818 + 0.159 * Math.sin(t * 29);
    sparks.scale.y = 0.753 + 0.327 * Math.sin(t * 27);
  };
}
function crystals(g, h) {
  const half = h.half / U;
  const bed = shadow(g, half * 2.534, 1.389);
  bed.position.y = 0.047;
  rounded(g, iron, 0, 0.044, 0, half * 2, 0.144, 0.833, 0.071, 'metal');
  for (const s of sides) block(g, brass, 0, 0.118, s * 0.391, half * 2, 0.046, 0.043, 'metal');
  for (let i = -2; i <= 2; i++) {
    const y = (h.h / U) * (1 - 0.126 * Math.abs(i)),
      x = i * 0.244;
    for (const s of sides) {
      const a = s < 0 ? 0.87 : 1;
      const spike = post(
        g,
        i % 2 ? 0xda1835 : 0xff472a,
        x,
        y * 0.526 * a,
        s * 0.161,
        0.197,
        0.006,
        y * a,
        5,
        'paint',
      );
      spike.rotation.z = -i * 0.147;
      jewel(g, 0xff782a, x, y * 0.41 * a, s * 0.273, 0.065, 0.222 * a, 0.058, 'light').rotation.z =
        -i * 0.147;
    }
  }
  const halo = glow(g, 0, 0.32, 0.199, hot, 1.97, 0.728);
  bake(g);
  return (_, t) => halo.scale.setScalar(1.876 + 0.213 * Math.sin(t * 5.22));
}
export function obstacle(parent, h) {
  const g = group(parent, h.side / U, (350 - h.y - h.h) / U, -(h.x + h.w / 2) / U);
  const step = (h.timing ? gate : h.sweep ? blades : crystals)(g, h);
  return (haz, t, x) => {
    // Clear the near side after crossing. A relocking gate must never
    // obscure the player or the next jump from the chase camera.
    g.visible = h.x - x < 1620 && x < h.x + h.w + (h.timing ? 6 : 162);
    if (g.visible) step(haz, t);
  };
}
