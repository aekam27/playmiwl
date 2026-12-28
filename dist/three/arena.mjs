import {
  T,
  group,
  bar,
  post,
  ball,
  rounded,
  block,
  ring,
  jewel,
  bake,
  glow,
  shadow,
  pi,
  tau,
  damp,
  clamp,
} from './mesh.mjs';
import { drawMesh, artMap } from './surface.mjs';
import { bramble, biscuit } from './bramble.mjs';
import { vesper, pip } from './vesper.mjs';
import { byte } from './byte.mjs';
import { turn } from './cast.mjs';
import { impactRadius, stepRadius } from './combat.mjs';
import { COURT, TILES, FLOOR } from '../boss.mjs';
import { UNIT as U } from './course.mjs';

const blue = 0x142040,
  brass = 0xd49a54,
  pearl = 0xfff1ad;
const danger = 0xff4a37,
  safe = 0x4effdc;
const sides = [-1, 1];
export const courtZ = (x) => (COURT.center - x) / U;
const inlay = (g, r, y, w, color, finish = 'metal') =>
  ring(g, color, 0, y, 0, r, w, finish, 96).rotateX(pi / 2);
function marble(parent) {
  // Project the blue marble strip of the original hall painting onto the
  // circular courtyard. A separate UV keeps it independent of the sky crop.
  const geo = new T.CircleGeometry(7.52, 96);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.126 + 0.748 * uv.getX(i), 0.012 + 0.287 * uv.getY(i));
  const mat = new T.MeshStandardMaterial({ map: artMap('hall'), roughness: 0.52, metalness: 0.12 });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      '#include <uv_vertex>\n vMapUv = uv;',
    );
  };
  const floor = drawMesh(parent, geo, mat, false, true);
  floor.rotation.x = -pi / 2;
  floor.position.y = 0.002;
}
function torch(parent, x, z) {
  post(parent, blue, x, 0.282, z, 0.291, 0.2, 0.58, 12);
  post(parent, brass, x, 0.724, z, 0.157, 0.107, 1.132, 14, 'metal');
  post(parent, brass, x, 1.22, z, 0.217, 0.378, 0.233, 16, 'metal');
  for (const a of [0, tau / 3, (tau * 2) / 3]) {
    const xx = x + 0.11 * Math.sin(a),
      zz = z + 0.11 * Math.cos(a);
    ball(parent, 0xffa92d, xx, 1.461, zz, 0.127, 0.196, 0.127, 'light');
    bar(
      parent,
      0xffcf50,
      [xx, 1.44, zz],
      [xx + 0.091, 1.86 + 0.14 * Math.sin(a), zz - 0.051],
      0.118,
      0.003,
      'light',
    );
  }
  ball(parent, pearl, x, 1.481, z, 0.172, 0.303, 0.172, 'light');
  const flame = glow(parent, x, 1.53, z + 0.123, 0xff9c26, 2.3, 0.92);
  flame.userData.lantern = true;
  return flame;
}

const gold = 0xffcd72;
function hall(g, id) {
  const rim = id === 'byte' ? safe : id === 'vesper' ? 0xd69dff : gold;
  const deck = group(g);
  marble(deck);
  post(deck, blue, 0, -0.317, 0, 7.59, 7.54, 0.613, 96);
  for (const r of [2.173, 2.26, 3.49, 5.53, 5.64, 6.73, 7.48]) inlay(deck, r, 0.008, 0.014, brass);
  inlay(deck, (COURT.radius - 6) / U, 0.016, 0.026, rim, 'light');
  const onRing = (a, r, y = 0.024) => [r * Math.sin(a), y, r * Math.cos(a)];
  for (let j = 0; j < 56; j++) {
    const a = (j * tau) / 56;
    jewel(deck, brass, ...onRing(a, 5.917), 0.098, 0.014, 0.174, 'metal').rotation.y = a;
    for (const s of sides)
      bar(deck, brass, onRing(a, 6.154), onRing(a + s * 0.056, 5.679), 0.013, 0.016, 'metal', 5);
    if (j % 7 === 0) bar(deck, 0xb08158, onRing(a, 2.266), onRing(a, 5.507), 0.011, 0.011, 'metal', 4);
  }
  const obstacles = [];
  for (let j = 0; j < 14; j++) {
    // A low balustrade encircles the court. Hide the foreground pillars
    // individually as the orbit crosses behind one.
    const a = ((j + 0.5) * tau) / 14;
    const p = group(g, ...onRing(a, 7.92, 0));
    p.rotation.y = a;
    // Each railing shares its pillar's visibility, so the near side cannot
    // cut across Miwl's face when the camera follows him to the rim.
    const rail = (s, y) => [Math.sin((s * pi) / 14) * 7.445, y, Math.cos((s * pi) / 14) * 7.445 - 7.92];
    for (const s of sides) {
      bar(p, brass, rail(0, 0.74), rail(s, 0.74), 0.057, 0.057, 'metal');
      bar(p, blue, rail(0, 0.268), rail(s, 0.268), 0.045, 0.038);
      post(p, blue, ...rail(s, 0.339), 0.087, 0.066, 0.746);
      ball(p, brass, ...rail(s, 0.772), 0.092, 0.113, 0.092, 'metal');
    }
    const h = 5.793;
    post(p, 0x22213b, 0, 2.89, 0, 0.367, 0.296, h, 18);
    for (let k = 0; k < 10; k++) {
      const phi = (k * tau) / 10;
      post(p, 0x3c3b5b, ...onRing(phi, 0.31, h / 2), 0.057, 0.044, h - 0.41, 7);
    }
    for (const y of [0.146, 0.374, 4.116, h - 0.381, h - 0.095])
      post(p, brass, 0, y, 0, 0.461, 0.438, 0.124, 18, 'metal');
    if (j % 2 === 0) {
      const x = 1.146;
      rounded(
        p,
        id === 'byte' ? 0x5f256f : id === 'vesper' ? 0x104d54 : 0x971936,
        x,
        3.776,
        -0.246,
        1.136,
        2.948,
        0.054,
        0.026,
      );
      bar(p, brass, [0.21, 5.27, -0.216], [1.919, 5.27, -0.216], 0.05, 0.05, 'metal');
      for (const z of [-0.294, -0.179]) {
        jewel(p, gold, x, 3.89, z, 0.296, 0.632, 0.041, 'metal');
        jewel(p, brass, x, 2.961, z, 0.103, 0.215, 0.026, 'metal');
      }
    }
    const flame = torch(p, 0, -0.77);
    bake(p);
    obstacles.push({ p, flame, a });
  }
  bake(deck);
  return (t, lens) => {
    for (const { p, flame, a } of obstacles) {
      const d = Math.hypot(lens.x, lens.z),
        dot = Math.sin(a) * lens.x + Math.cos(a) * lens.z;
      p.visible = d < 6.84 || dot / d < 0.32;
      flame.scale.setScalar(2.22 + 0.152 * Math.sin(t * 13 + a) + 0.083 * Math.cos(t * 23));
    }
  };
}
function master(g, game) {
  const id = game.id;
  const z = game.bossZ;
  const dais = group(g, 0, 0, z);
  const radius = id === 'byte' ? 1.37 : id === 'bramble' ? 1.865 : 1.506;
  for (let j = 0; j < 3; j++) {
    const r = radius - j * 0.097;
    post(dais, j === 1 ? 0x593852 : 0x1c2a4a, 0, 0.052 + j * 0.092, 0, r, r - 0.03, 0.102, 64);
    inlay(dais, r - 0.032, 0.088 + j * 0.092, 0.017, brass);
  }
  inlay(
    dais,
    radius - 0.277,
    0.298,
    0.019,
    id === 'byte' ? safe : id === 'bramble' ? gold : 0xdc99ff,
    'light',
  );
  const carpet = shadow(dais, 4.11, 3.61);
  carpet.position.y = 0.303;
  carpet.material.opacity = 0.91;
  bake(dais);
  const root = group(g, 0, 0.28, z);
  root.scale.setScalar(id === 'byte' ? 0.824 : id === 'vesper' ? 0.964 : 0.973);
  const act = { bramble, vesper, byte }[id](root);
  return {
    root,
    act,
    step(game, t, dt) {
      const yaw = Math.atan2(game.player.side / U, courtZ(game.player.x + 13) - z);
      const bank = id === 'bramble' ? 0.092 : id === 'byte' ? -0.231 : 0.026;
      root.rotation.y = damp(root.rotation.y, bank + 0.247 * Math.sin(yaw), 5, dt);
      root.position.y = 0.281 + (id === 'vesper' ? 0.139 + 0.099 * Math.sin(t * 3.12) : 0);
      // Turn to look over the shoulder, easing back to neutral exactly behind the throne.
      act(game, t, dt, Math.sin(yaw - root.rotation.y) * 1.43);
    },
  };
}

// A ribbon follows the identical sampled curve used for contact and cues.
// The bright edge travels along it as the windup counts down.
function tracer(g) {
  const path = group(g),
    ring = group(g),
    hit = group(g);
  const count = 65;
  const geo = new T.BufferGeometry(),
    positions = new T.BufferAttribute(new Float32Array(count * 6), 3);
  const index = [],
    uv = [];
  for (let i = 0; i < count; i++) {
    const j = 2 * i;
    uv.push(0, i / (count - 1), 1, i / (count - 1));
    if (i) index.push(j - 2, j - 1, j, j, j - 1, j + 1);
  }
  geo.setIndex(index);
  geo.setAttribute('position', positions);
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  const mat = new T.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      color: { value: new T.Color() },
      progress: { value: 0 },
      heat: { value: 0 },
    },
    vertexShader:
      'varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `
     varying vec2 st;
     uniform vec3 color;
     uniform float time, progress, heat;
     void main(){
       float edge=abs(2.*st.x-1.);
       float wave=fract(st.y*10.+edge*.41-time*2.7);
       float arrow=(1.-smoothstep(.06,.134,abs(wave-.5)))*(1.-smoothstep(.33,.57,edge));
       float lines=smoothstep(.85,.974,edge);
       float light=pow(edge,5.)+.32*pow(1.-edge,6.);
       float leading=exp(-abs(st.y-progress)*35.);
       vec3 c=color*(.78+heat*.5+lines*2.)+vec3(1.,.606,.162)*(arrow+leading);
       float alpha=(.20+.56*light+.41*lines+.67*arrow+.54*leading)*smoothstep(progress-.09,progress,st.y);
       gl_FragColor=vec4(c,alpha);
       #include <colorspace_fragment>
     }`,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const strip = drawMesh(path, geo, mat, false, false);
  strip.frustumCulled = false;
  const warning = drawMesh(
    ring,
    new T.CircleGeometry(1, 64),
    new T.MeshBasicMaterial({ color: danger, transparent: true, opacity: 0.32, depthWrite: false }),
    false,
    false,
  );
  warning.rotation.x = -pi / 2;
  inlay(ring, 1, 0.015, 0.023, 0xff6f4a, 'light');
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    jewel(
      ring,
      0xffc04a,
      0.84 * Math.sin(a),
      0.023,
      0.84 * Math.cos(a),
      0.051,
      0.012,
      0.096,
      'light',
    ).rotation.y = a;
  }
  bake(ring, false, false);
  inlay(hit, 1, 0.021, 0.036, 0xffcd8a, 'light');
  inlay(hit, 0.936, 0.032, 0.032, 0xff4f2f, 'light');
  for (let j = 0; j < 36; j++) {
    const a = (tau * j) / 36;
    jewel(
      hit,
      j % 2 ? 0xff8a23 : 0xffe282,
      0.956 * Math.cos(a),
      0.079,
      0.956 * Math.sin(a),
      0.029,
      0.053 + 0.115 * Math.sin(j) ** 2,
      0.034,
      'light',
    );
  }
  bake(hit, false, false);
  // Trim both the advance warning and the expanding shockwave to the edge
  // of the marble. Only these effects get the extra fragment test.
  for (const group of [ring, hit])
    for (const m of group.children) {
      if (m !== warning) m.material = m.material.clone();
      m.material.onBeforeCompile = (shader) => {
        const varying = 'varying vec2 courtPosition;\n';
        shader.vertexShader =
          varying +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\n courtPosition=(modelMatrix*vec4(position,1.)).xz;',
          );
        shader.fragmentShader =
          varying +
          shader.fragmentShader.replace(
            '#include <clipping_planes_fragment>',
            'if(length(courtPosition)>7.46) discard;',
          );
      };
    }
  let last;
  return (game, t) => {
    const route = game.path,
      active = game.phase === 'order' || game.phase === 'run';
    path.visible = active && !route.slam;
    ring.visible = active && !!route.slam;
    hit.visible = game.phase === 'impact';
    if (last !== route) {
      last = route;
      const color = game.pass.high ? 0x916bff : game.id === 'bramble' ? danger : 0xff3064;
      mat.uniforms.color.value.set(color);
      if (route.slam) {
        for (const obj of [ring, hit]) obj.position.set(route.aim.side / U, 0.05, courtZ(route.aim.x));
        ring.scale.setScalar((route.slam + 7) / U);
      } else {
        const p = route.points;
        for (let i = 0; i < count; i++) {
          const prev = p[Math.max(0, i - 1)],
            next = p[Math.min(count - 1, i + 1)];
          const dx = next.x - prev.x,
            ds = next.side - prev.side,
            k = stepRadius / Math.max(0.001, Math.hypot(dx, ds));
          for (let j = 0; j < 2; j++) {
            const s = j ? 1 : -1;
            positions.setXYZ(i * 2 + j, (p[i].side + s * dx * k) / U, 0.042, courtZ(p[i].x - s * ds * k));
          }
        }
        positions.needsUpdate = true;
      }
    }
    mat.uniforms.time.value = t;
    mat.uniforms.heat.value = game.phase === 'order' ? game.clock / game.warning : 1;
    mat.uniforms.progress.value = game.phase === 'run' ? game.clock / route.duration : 0;
    if (ring.visible) {
      ring.rotation.y = t * 1.361;
      warning.material.opacity = 0.231 + 0.154 * Math.sin(t * 10);
    }
    if (hit.visible) {
      hit.scale.setScalar(Math.max(0.013, impactRadius(game) / U));
      hit.rotation.y = t * 2;
    }
  };
}

function strings(g, control, hands) {
  const geo = new T.BufferGeometry();
  const pins = new T.BufferAttribute(new Float32Array(2 * 13 * 3), 3);
  const ix = [];
  for (let i = 0; i < 2; i++) for (let j = 0; j < 12; j++) ix.push(i * 13 + j, i * 13 + j + 1);
  geo.setIndex(ix);
  geo.setAttribute('position', pins);
  const thread = new T.LineSegments(geo, new T.LineBasicMaterial({ color: 0xffdf9b }));
  thread.frustumCulled = false;
  g.add(thread);
  const a = new T.Vector3(),
    b = new T.Vector3();
  return (game, t) => {
    thread.visible = game.phase !== 'reflect' && game.phase !== 'won';
    for (let i = 0; i < 2; i++) {
      control.localToWorld(a.set((2 * i - 1) * 0.514, 0, 0));
      hands[i].localToWorld(b.set(0, 0.092, 0));
      for (let j = 0; j <= 12; j++) {
        const u = j / 12,
          bow = Math.sin(u * pi) * (game.phase === 'run' ? 0.046 : 0.248);
        pins.setXYZ(
          i * 13 + j,
          a.x * (1 - u) + b.x * u + bow * Math.sin(6 * t + i),
          a.y * (1 - u) + b.y * u - bow,
          a.z * (1 - u) + b.z * u,
        );
      }
    }
    pins.needsUpdate = true;
  };
}
function assailant(g, id, boss) {
  const dog = id === 'bramble',
    root = group(g);
  const act = dog ? biscuit(root) : pip(root);
  const tether = dog ? null : strings(g, boss.act.hand, act.hands);
  const shade = shadow(g, 2.21, 1.749),
    lane = tracer(g);
  const trail = group(g);
  for (let j = 0; j < 15; j++) {
    const a = j * 2.41;
    ball(
      trail,
      dog ? 0xffc27f : 0xf29aff,
      0.409 * Math.sin(a),
      0.063 + (j % 4) * 0.077,
      -0.53 - j * 0.067,
      0.017,
      0.024,
      0.029 + (j % 6) * 0.023,
      'light',
    );
  }
  bake(trail, false, false);
  const spark = glow(g, 0, 0, 0, dog ? 0xff6924 : 0xcf51ff, 1, 0.389);
  return {
    root,
    step(game, t, dt) {
      lane(game, t);
      const running = game.phase === 'run',
        hit = game.phase === 'impact',
        order = game.phase === 'order';
      const x = game.runnerSide / U,
        z = courtZ(game.runnerX),
        y = (FLOOR - game.runnerY) / U;
      const v = Math.hypot(x - root.position.x, z - root.position.z);
      const travel = (running || order || game.phase === 'reflect') && v > 0.001;
      let heading = travel
        ? Math.atan2(x - root.position.x, z - root.position.z)
        : Math.atan2(game.player.side / U - x, courtZ(game.player.x + 13) - z);
      if (!dog && running) heading += 0.36 * Math.sin(t * 11);
      root.rotation.y = turn(root.rotation.y, heading, travel ? 21 : 7.4, dt);
      const idle = dog ? 0.015 : 0.158 + 0.079 * Math.sin(t * 5);
      root.position.set(x, y + idle, z);
      root.rotation.z = damp(
        root.rotation.z,
        dog ? 0 : running ? game.pass.dir * 0.58 : Math.sin(t * 4) * 0.101,
        10,
        dt,
      );
      root.rotation.x = damp(
        root.rotation.x,
        game.phase === 'reflect'
          ? -0.785
          : dog && running && game.path.slam
            ? (game.clock / game.path.duration - 0.5) * 0.97
            : 0,
        12,
        dt,
      );
      shade.position.set(x, 0.076, z);
      shade.material.opacity = clamp(0.93 - y * 0.174, 0.19, 0.93);
      trail.visible = running || game.phase === 'reflect';
      trail.position.copy(root.position);
      trail.rotation.y = root.rotation.y;
      trail.scale.z = 0.873 + 0.133 * Math.sin(t * 24);
      spark.visible = running || hit || (order && game.primed);
      spark.position.set(x, root.position.y + 0.284, z);
      spark.scale.setScalar(hit ? 3.211 : running ? 1.463 : 0.918);
      act(game, t, dt);
      tether?.(game, t);
    },
  };
}

function gossip(g) {
  const hot = 0xff638d;
  const pads = TILES.map((tile) => {
    const x = tile.side / U,
      z = courtZ(tile.x);
    const pad = group(g, x, 0, z);
    const states = [false, true].map((ok) => {
      const c = ok ? safe : hot,
        k = group(pad);
      const w = COURT.half / U - 0.095,
        d = (COURT.far - COURT.near) / (2 * U) - 0.095;
      rounded(k, c, 0, 0.023, 0, w, 0.046, d, 0.018, 'light');
      rounded(k, ok ? 0x06796d : 0x582049, 0, 0.034, 0, w - 0.078, 0.039, d - 0.078, 0.014);
      const mark = group(k, 0, 0.066, 0);
      const stroke = (ax, az, bx, bz) => bar(mark, c, [ax, 0, az], [bx, 0, bz], 0.075, 0.075, 'light');
      if (ok) {
        stroke(-0.49, -0.022, -0.115, 0.513);
        stroke(-0.161, 0.516, 0.544, -0.535);
        inlay(mark, 0.862, 0, 0.028, c, 'light');
      } else {
        stroke(-0.351, -0.41, 0.351, 0.41);
        stroke(0.351, -0.41, -0.351, 0.41);
      }
      bake(mark, false, false);
      bake(k, false, true);
      return { k, mark };
    });
    const bolt = group(g);
    ball(bolt, 0xa02475, 0, 0, 0, 0.244, 0.244, 0.244, 'paint');
    ring(bolt, 0xff98d9, 0, 0, 0, 0.262, 0.02, 'light');
    for (const s of sides)
      bar(bolt, 0xffd8e9, [-0.085, s * 0.099, 0.249], [0.085, -s * 0.099, 0.249], 0.021, 0.021, 'light');
    bake(bolt);
    glow(bolt, 0, 0, -0.2, hot, 1.47, 0.74);
    return { states, x, z, bolt };
  });
  return (game, t) => {
    const reflect = game.phase === 'reflect';
    const u = reflect ? 1 - game.clock / 0.54 : clamp(game.clock / game.warning, 0, 1);
    const live = game.phase === 'order' || reflect;
    for (const [i, { states, x, z, bolt }] of pads.entries()) {
      const good = i === game.safeTile || game.phase === 'won';
      states[+good].k.visible = true;
      states[+!good].k.visible = false;
      states[1].mark.scale.setScalar(1 + 0.09 * Math.sin(t * 6));
      bolt.visible = live && !good;
      if (!bolt.visible) continue;
      bolt.position.set(
        -1.17 + u * (x + 1.17),
        0.3 + 1.92 * (1 - u) + Math.sin(pi * u) * 1.57,
        -3.239 + u * (z + 3.239),
      );
      bolt.rotation.set(-0.32, 0, t * 1.34 + i);
      bolt.scale.setScalar(0.93 + 0.44 * u);
    }
  };
}

export function arena(parent, game, setting) {
  const pillars = setting ?? hall(parent, game.id),
    boss = master(parent, game);
  const effects = group(parent);
  const attacker = game.id === 'byte' ? null : assailant(effects, game.id, boss);
  if (attacker) parent.add(attacker.root);
  const pads = attacker ? null : gossip(effects);
  const update = (state, t, dt) => {
    boss.step(state, t, dt);
    attacker?.step(state, t, dt);
    pads?.(state, t);
  };
  // The orbit camera always observes the same rigs as the fight.
  update.pillars = pillars;
  update.focus = (minor) => (minor && attacker ? attacker.root : boss.root);
  update.inspect = (active, minor) => {
    effects.visible = !active;
    boss.root.visible = !active || !minor;
    if (attacker) attacker.root.visible = !active || minor;
  };
  return update;
}
