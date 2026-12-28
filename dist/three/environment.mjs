import { streetX } from './streets.mjs';
import { interiors } from './glass.mjs';
import { sign } from './surface.mjs';
import {
  T,
  group,
  bar,
  post,
  ball,
  block,
  rounded,
  ring,
  gradient,
  rock,
  jewel,
  bake,
  glow,
  pi,
  tau,
  rng,
} from './mesh.mjs';
import { surface, patch, drawMesh, artMap } from './surface.mjs';
import { obstacle } from './hazards.mjs';
import { BANK, centre, UNIT as U } from './course.mjs';

export const palettes = [
  {
    grass: 0x63ac54,
    lip: 0x33866a,
    sprout: 0xc0e55a,
    pine: [0x154d56, 0x19655c, 0x20856b],
    path: [0xcf985e, 0xe9bc7e, 0xffd69b],
    glint: 0xffdc64,
    fog: 0x285a90,
  },
  {
    grass: 0x487eaa,
    lip: 0x36577a,
    sprout: 0x6ae9ff,
    pine: [0x5355bf, 0x9b62df, 0x57cffc],
    path: [0x7797cc, 0x8eaee3, 0xb6c9f4],
    glint: 0x79fff5,
    fog: 0x453c92,
  },
  {
    grass: 0xe28646,
    lip: 0xad5255,
    sprout: 0xffe483,
    pine: [0x992c55, 0xe14c41, 0xff9028],
    path: [0xe9b369, 0xf7d395, 0xffe4bd],
    glint: 0xffdd84,
    fog: 0xac5b89,
  },
];
const bronze = 0x8b422f,
  gold = 0xffb542,
  stone = [0x424664, 0x554762, 0x68637e];
const signs = [-1, 1];

// Tapered intersecting boughs preserve each fir's silhouette from the
// side as well as straight ahead. One indexed batch per stretch of forest.
export function pine(g, x, y, z, h, world) {
  const b = (g.userData.boughs ??= { pos: [], uv: [], index: [], colors: [] });
  const alt = Number(Math.sin(x * 735 + z * 71) > 0);
  const tint = new T.Color([0xffffff, 0xb9aeff, 0xffbe79][world]);
  if (world === 1) tint.setRGB(0.8, 0.98, 2.17);
  if (world === 2) tint.setRGB(3.3, 1.09, 0.46);
  const spin = Math.sin(z * 4 + x) * 1.35;
  for (let i = 0; i < 3; i++) {
    const n = b.pos.length / 3,
      angle = spin + (i * pi) / 3;
    for (let j = 0; j <= 1; j++)
      for (const s of signs) {
        const offset = s * h * 0.265;
        b.pos.push(x + offset * Math.cos(angle), y + j * h, z + offset * Math.sin(angle));
        b.uv.push(0.25 + 0.5 * alt + s * 0.247, j);
        const value = (j ? 1.24 : 0.47) * (1 - 0.09 * i);
        b.colors.push(tint.r * value, tint.g * value, tint.b * value);
      }
    b.index.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
  }
}
export function finishTrees(part, material) {
  const b = part.userData.boughs;
  if (!b) return;
  const geom = new T.BufferGeometry();
  for (const [name, data, size] of [
    ['position', b.pos, 3],
    ['uv', b.uv, 2],
    ['color', b.colors, 3],
  ])
    geom.setAttribute(name, new T.Float32BufferAttribute(data, size));
  geom.setIndex(b.index);
  drawMesh(part, geom, material, false, false);
  delete part.userData.boughs;
}
export function needles() {
  return new T.MeshBasicMaterial({
    map: artMap('fir'),
    vertexColors: true,
    alphaTest: 0.28,
    side: T.DoubleSide,
    alphaToCoverage: true,
  });
}

function mushroom(g, x, z, h) {
  post(g, 0xeaa968, x, h * 0.38, z, h * 0.17, h * 0.088, h * 0.78, 9);
  post(g, 0xffd96e, x, h * 0.641, z, h * 0.235, h * 0.582, h * 0.102, 14, 'light');
  patch(g, 0xd36918, 'wood', 15, 5, (u, v) => {
    const a = u * tau,
      r = h * (0.592 + 0.022 * Math.sin(a * 3)) * Math.cos(v * pi * 0.5);
    return [x + r * Math.sin(a), h * (0.687 + 0.36 * Math.sin(v * pi * 0.5)), z + r * Math.cos(a)];
  });
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4,
      r = i % 2 ? 0.41 : 0.238;
    rock(
      g,
      0xffcf73,
      x + Math.cos(a) * r * h,
      h * (i % 2 ? 0.943 : 1.014),
      z + Math.sin(a) * r * h,
      h * 0.058,
      h * 0.023,
      h * 0.053,
    );
  }
}

function ground(g, w, d, h, world, index, rand) {
  const trail = artMap('trail'),
    ivy = artMap('ledge');
  const turf = surface(36, Math.ceil(d * 3), (u, v) => {
    const x = (u - 0.5) * w,
      z = (0.5 - v) * d;
    const rim = Math.min(w * 0.5 - Math.abs(x), d * 0.5 - Math.abs(z));
    const low = Math.max(0, 1 - rim / 0.24);
    return [x, 0.023 + 0.012 * (1 - low) * Math.sin(7 * x) * Math.cos(5 * z) - 0.061 * low * low, z];
  });
  const uv = turf.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i);
    uv.setXY(i, u + 0.019 * Math.sin(v * 4 + index), index * 0.52 + (v * d) / w);
  }
  drawMesh(
    g,
    turf,
    new T.MeshStandardMaterial({
      map: trail,
      bumpMap: trail,
      bumpScale: 0.047,
      roughness: 0.97,
      color: [0xffffff, 0x98d4ff, 0xffdaaf][world],
    }),
    false,
    true,
  );

  // Sample the continuous ivy and basalt band from the original ledge art.
  // Both the top and the four faces move in the same local coordinates.
  const wall = surface(64, 8, (u, v) => {
    const edge = Math.min(3, Math.floor(u * 4)),
      along = u * 4 - edge;
    const ripple = Math.sin(along * pi) * Math.sin(v * pi) * Math.sin(22 * along + v * 13) * 0.064;
    const y = -0.038 - h * (1 - v);
    const a = w * 0.5 - 0.25 * (1 - v),
      l = d * 0.5 - 0.25 * (1 - v);
    return [
      [a * (along * 2 - 1), y, l + ripple],
      [a + ripple, y, l * (1 - 2 * along)],
      [a * (1 - along * 2), y, -l - ripple],
      [-a - ripple, y, l * (along * 2 - 1)],
    ][edge];
  });
  const tex = wall.attributes.uv;
  for (let i = 0; i < tex.count; i++) {
    const u = tex.getX(i) * 4;
    tex.setXY(i, 0.036 + 0.926 * (1 - Math.abs(1 - (u % 2))), 0.15 + 0.545 * tex.getY(i));
  }
  drawMesh(
    g,
    wall,
    new T.MeshStandardMaterial({ map: ivy, bumpMap: ivy, bumpScale: 0.087, roughness: 1 }),
    true,
    true,
  );
  // Fine curved blades and clusters of pin-sized wildflowers at the margins.
  const pos = [],
    colors = [],
    idx = [],
    tint = new T.Color();
  for (const s of signs)
    for (let i = 0; i < d * 7; i++) {
      const x = s * (w * 0.5 - 0.1 - rand() * (w * 0.25 - 0.11)),
        z = (rand() - 0.5) * (d - 0.27);
      const h = 0.082 + rand() * 0.19;
      for (let j = 0; j < 8; j++) {
        const a = j * 2.4,
          dx = Math.cos(a),
          dz = Math.sin(a);
        const n = pos.length / 3;
        tint.set([0x4e891d, 0x447c3d, 0x98ca40, 0xbcd547, 0x599431][j % 5]);
        if (world === 1) tint.set(0x63bfa8);
        for (let k = 0; k < 3; k++) {
          const bend = 0.018 + 0.105 * k * k * 0.25,
            span = (2 - k) * 0.007;
          for (const side of signs) {
            pos.push(
              x + bend * dx + side * span * dz,
              0.009 + h * (k === 1 ? 0.6 : k * 0.5) * (0.57 + j * 0.061),
              z + bend * dz - side * span * dx,
            );
            const lit = 0.24 + k * 0.47;
            colors.push(tint.r * lit, tint.g * lit, tint.b * lit);
          }
        }
        idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2, n + 2, n + 3, n + 4);
      }
      if (i % 5 === 0) {
        for (let j = 0; j < 4; j++) {
          const a = j * 2.4;
          rock(
            g,
            world === 1 ? 0xaffaff : 0xffcf4a,
            x + 0.058 * Math.sin(a),
            0.046 + h * (0.7 + j * 0.066),
            z + 0.054 * Math.cos(a),
            0.024,
            0.026,
            0.028,
          );
        }
      }
    }
  const meadow = new T.BufferGeometry();
  for (const [key, data] of [
    ['position', pos],
    ['color', colors],
  ])
    meadow.setAttribute(key, new T.Float32BufferAttribute(data, 3));
  meadow.setIndex(idx);
  drawMesh(g, meadow, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), false, false);
}
export function lantern(g, x, y, z, h = 1.24, c = 0xffcd66) {
  post(g, bronze, x, y + h * 0.5, z, 0.105, 0.084, h, 8);
  post(g, gold, x, y + 0.09, z, 0.17, 0.14, 0.18, 8);
  post(g, 0x543248, x, y + h, z, 0.224, 0.25, 0.101, 8);
  post(g, c, x, y + h + 0.23, z, 0.169, 0.195, 0.39, 8, 'light');
  post(g, bronze, x, y + h + 0.5, z, 0.285, 0.064, 0.204, 8);
  jewel(g, gold, x, y + h + 0.64, z, 0.075, 0.123, 0.075);
  for (const s of signs)
    bar(g, 0xaf6036, [x + s * 0.144, y + h, z + 0.09], [x + s * 0.164, y + h + 0.45, z + 0.102], 0.017);
  const light = glow(g, x, y + h + 0.225, z + 0.19, c, 1.64, 0.78);
  light.userData.lantern = true;
}

function island(parent, b, world, index, rand) {
  const w = (b.half * 2) / U,
    d = b.w / U,
    a = w / 2,
    l = d / 2;
  const g = group(parent, b.side / U, (350 - b.y) / U, -(b.x + b.w * 0.5) / U),
    p = palettes[world];
  const height = b.slide ? 1.2 : 2.6;
  // Interlocking chunks of basalt taper under each ledge.
  rounded(g, stone[0], 0, -height * 0.5 - 0.25, 0, w - 0.84, height, d - 0.84, 0.42);
  for (let i = 0; i < 12; i++) {
    const sa = Math.sin((i * tau) / 12),
      ca = Math.cos((i * tau) / 12);
    const h = (0.81 + rand() * 0.95) * height;
    rock(
      g,
      stone[i % 3],
      sa * (a - 1.32),
      -0.64 - h * 0.59,
      ca * (l - 1.42),
      0.92,
      h * 0.68,
      1.04,
    ).rotation.y = i;
  }
  ground(g, w, d, height + 0.33, world, index, rand);
  for (const s of signs) {
    for (let i = 0; i < d / 3; i++) {
      const x = s * (a - 0.36 - rand() * 0.47),
        z = (rand() - 0.5) * (d - 0.9),
        h = 0.24 + rand() * 0.19;
      mushroom(g, x, z, h);
      mushroom(g, x + 0.28 * s, z + 0.11, h * 0.59);
      mushroom(g, x - 0.15 * s, z - 0.16, h * 0.37);
    }
    if (!b.slide && index % 2 == 0) lantern(g, s * (a - 0.44), 0, -l + 0.45, 1.04, p.glint);
    if (b.slide) block(g, 0x65fff3, s * (a - 0.05), -0.34, 0, 0.15, 0.074, d - 0.18, 'light');
  }
  return bake(g);
}

// Forest is divided into sections for frustum culling on the longer races.
export function forest(parent, world, length, race, seed) {
  const rand = rng(seed),
    sections = [];
  const boughs = needles();
  const haze = new T.MeshLambertMaterial({ vertexColors: true, transparent: true });
  // Fade the canopy into the distant painted mountains. Distant geometry
  // can then be culled before it reaches the horizon.
  haze.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <fog_fragment>',
      '#include <fog_fragment>\ngl_FragColor.a *= 1.0-smoothstep(12.0,42.0,vFogDepth);',
    );
  };
  for (let z = -14; z < length / U + 38; z += 18) {
    const part = group(parent);
    for (const s of signs) {
      for (let i = 0; i < 14; i++) {
        const u = z + rand() * 18,
          offset = !race ? 0 : centre(u * U) / U;
        const far = i > 6,
          h = far ? 6 + rand() * 10 : 4 + rand() * 6;
        const x = offset + s * (far ? 14 + rand() * 20 : 7.8 + rand() * 4.7);
        const y = race ? -4 - rand() * 2.1 : -9 + rand() * 4;
        rock(part, stone[i % 3], x, y - 3.4, -u, far ? 5 : 2.3, 3 + rand() * 2, far ? 5 : 2.1);
        pine(part, x, y, -u, h, world);
        if (i % 3 === 1) pine(part, x - s * 1.35, y - 0.35, -u + 1.18, h * 0.65, world);
      }
    }
    bake(part, false, false);
    part.children[0].material = haze;
    finishTrees(part, boughs);
    sections.push({ part, z });
  }
  return (distance) => {
    for (const { part, z } of sections) part.visible = z - distance < 46 && z - distance > -42;
  };
}

function flag(parent, goal) {
  const g = group(parent, goal.side / U, (350 - goal.y - goal.h) / U, -(goal.x + goal.w * 0.5) / U);
  post(g, bronze, 0, 0.1, 0, 0.63, 0.55, 0.2, 12);
  post(g, gold, 0, 0.23, 0, 0.53, 0.46, 0.11, 12);
  post(g, 0xffdb76, 0, 1.93, 0, 0.074, 0.06, 3.58, 12, 'metal');
  ball(g, gold, 0, 3.79, 0, 0.142);
  const wave = group(g, 0, 3.23, 0);
  for (let j = 0; j < 8; j++)
    block(
      wave,
      j === 0 ? gold : 0xf13113,
      0.092 + j * 0.184,
      0,
      0.075 * Math.sin(j * 0.84),
      0.202,
      0.98 - j * 0.062,
      0.088,
    );
  ring(wave, 0xffea9d, 0.58, 0, 0.117, 0.21, 0.055, 'light');
  bake(wave);
  glow(g, 0, 3.79, 0, 0xff9b37, 1.25);
  ring(g, 0xffca44, 0, 0.07, 0, 1.56, 0.038, 'light').rotation.x = pi / 2;
  bake(g);
  return (t) => {
    wave.rotation.y = Math.sin(t * 3.3) * 0.26;
    wave.rotation.z = 0.06 * Math.sin(t * 4);
  };
}
export function islands(parent, level) {
  const rand = rng(2547 + level.index);
  const land = level.platforms.map((b, i) => island(parent, b, level.world, i, rand));
  // Tiny moving lights arch over each gap, terminating on the surface of
  // the next island. Both ends track the same moving ledges as collision.
  const count = (land.length - 1) * 13;
  const geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3);
  geo.setAttribute('position', pos);
  const motes = new T.Points(
    geo,
    new T.PointsMaterial({
      size: 0.171,
      map: gradient([
        [0, '#fff'],
        [0.22, '#fffbd1ee'],
        [0.46, '#ffd153b3'],
        [1, '#ff950000'],
      ]),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  motes.frustumCulled = false;
  parent.add(motes);
  const gates = level.hazards.map((h) => obstacle(parent, h));
  const end = flag(parent, level.goal);
  const saves = level.checkpoints.map((b) => {
    const g = group(parent, b.side / U, (350 - b.y - b.h) / U, -(b.x + b.w / 2) / U);
    for (const s of signs) lantern(g, s * (b.half / U - 0.45), 0, 0, 1.63, 0x5dffb1);
    block(g, 0x54edb4, 0, 0.054, 0, (b.half * 2) / U - 0.9, 0.028, 0.075, 'light');
    const halo = group(g);
    ring(halo, 0x8effbc, 0, 0.09, 0, 0.69, 0.04, 'light').rotation.x = pi / 2;
    bake(halo);
    bake(g);
    return halo;
  });
  return (game, t) => {
    const floors = game.platforms;
    land.forEach((g, i) => {
      g.position.z = -(floors[i].x + floors[i].w / 2) / U;
      const distance = -g.position.z - game.player.x / U;
      g.visible = distance < 54 && distance > -19;
    });
    let n = 0;
    for (let i = 1; i < floors.length; i++) {
      const a = floors[i - 1],
        b = floors[i];
      const start = a.x + a.w - 56;
      if (start - game.player.x > 620 || b.x - game.player.x < -36) continue;
      for (let k = 0; k < 13; k++) {
        const u = (k + ((t * 1.67) % 1)) / 13;
        const lift = 4 * u * (1 - u) * (54 + Math.abs(b.y - a.y) * 0.54);
        pos.setXYZ(
          n++,
          (a.side + (b.side - a.side) * u) / U,
          (355 - a.y + (a.y - b.y) * u + lift) / U,
          -(start + (b.x + 49 - start) * u) / U,
        );
      }
    }
    geo.setDrawRange(0, n);
    pos.needsUpdate = true;
    game.hazards.forEach((h, i) => gates[i](h, game.levelTime, game.player.x));
    saves.forEach((g, i) => {
      g.visible = i > game.checkpointIndex;
      g.scale.setScalar(0.94 + 0.13 * Math.sin(t * 4));
    });
    end(t);
    return floors;
  };
}

export function feathers(parent, points, street) {
  const objects = points.map((p) => {
    const g = group(
      parent,
      ((street ? streetX(p.x) : 0) + p.side) / U,
      street ? street.altitude(p.x, p.y) : (350 - p.y) / U,
      -p.x / U,
    );
    const f = group(g);
    // A split gold vane on either side of a curved ivory shaft.
    const point = (u) => [
      0.53 * (u - 0.5) + 0.073 * Math.cos(pi * u),
      u * 1.082 - 0.56,
      0.041 * Math.sin(pi * u),
    ];
    for (let i = 0; i < 16; i++) {
      const u = i / 16;
      bar(
        f,
        0xfff5bc,
        point(u),
        point(u + 1 / 16),
        0.021 - 0.013 * u,
        0.021 - 0.013 * (u + 1 / 16),
        'light',
        7,
      );
      if (i < 2) continue;
      for (const s of signs) {
        const a = point(u),
          b = point(u + 0.041);
        const width = (s > 0 ? 0.194 : 0.153) * Math.sin((pi * (u - 0.096)) / 0.89) ** 0.64;
        const tip = [a[0] + s * width + 0.038, a[1] + (0.146 - 0.042 * s) * Math.sin(pi * u), a[2] - 0.039];
        if ((i === 8 && s === 1) || (i === 5 && s === -1)) continue;
        bar(f, i % 3 === 1 ? 0xffbe1d : s < 0 ? 0xff9b04 : 0xffd940, a, tip, 0.044, 0.006, 'light', 6);
        bar(f, 0xffeb76, b, tip, 0.011, 0.004, 'light', 5);
      }
    }
    glow(g, 0, 0, 0.06, 0xffb121, 1.75, 0.53);
    glow(g, 0.21, 0.49, 0.05, 0xffe898, 0.48, 0.82);
    bake(f);
    return f;
  });
  return (score, t) =>
    objects.forEach((f, i) => {
      f.parent.visible = !(score & (1 << i));
      f.position.y = 0.094 * Math.sin(t * 3.4 + i);
      f.rotation.y = 0.72 * Math.sin(t * 2.3 + i);
    });
}

export function track(parent, game, street) {
  const { pads, mud } = game.road,
    { length } = game.level;
  const xyz = (u, offset, y = 0) => [(streetX(u) + offset) / U, (309 - street.height(u)) / U + y, -u / U];
  const gravel = artMap('road');
  const asphalt = new T.MeshStandardMaterial({
    roughness: 0.52,
    vertexColors: true,
    map: gravel,
    bumpMap: gravel,
    bumpScale: 0.025,
  });
  asphalt.onBeforeCompile = (shader) => {
    shader.uniforms.officeWindows = { value: interiors() };
    shader.fragmentShader =
      'uniform sampler2D officeWindows;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
       vec3 grit=texture2D(map,vMapUv).rgb;
       diffuseColor.rgb*=clamp(grit*11.,vec3(.35),vec3(1.74));
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        vec3 dir=inverseTransformDirection(normalize(-vViewPosition),viewMatrix);
        vec2 mirror=vec2(dir.x*.86+.047*vMapUv.y,dir.y*1.96+.135*vMapUv.x);
        vec3 panes=texture2D(officeWindows,mirror+grit.rg*.036,1.).rgb;
        float wet=clamp(.66+grit.r*3.,0.,1.)*smoothstep(0.,.3,-dir.z);
        outgoingLight+=panes*wet*.21*pow(1.-abs(dir.y),3.);
        #include <opaque_fragment>
      `,
        );
  };
  const paint = new T.MeshBasicMaterial({ vertexColors: true });
  const chunks = [];
  for (let start = -384; start < length + U * 161; start += 1024) {
    const end = start + 1024;
    const part = group(parent);
    chunks.push({ part, near: start / U, far: end / U });
    const road = [],
      lit = [];
    // Subdivide a strip at every half metre. Everything including the paint and
    // shoulder samples the very same elevation and curve as the tyres.
    function strip(a, b, l, r, offset, color, bright = false) {
      const dest = bright ? lit : road;
      for (let i = a; i < b; i += 12) {
        const next = Math.min(b, i + 12);
        const v1 = xyz(i, l, offset),
          v2 = xyz(i, r, offset),
          v3 = xyz(next, r, offset),
          v4 = xyz(next, l, offset);
        dest.push([[v1, v2, v3, v1, v3, v4], color]);
      }
    }
    // A three-lane expressway, loading bays and two local lanes.
    strip(start, end, -311, 311, 0, 0x303748);
    for (const side of signs) {
      const edge = side * BANK;
      strip(start, end, edge - 1.62, edge + 1.62, 0.017, 0xf3d989);
      strip(start, end, side * 211 - 1.55, side * 211 + 1.55, 0.015, 0xebe3c9);
      if (side === -1) strip(start, end, -221, -218, 0.016, 0xe4b358);
      for (let u = start; u < end; u += 128) {
        strip(u, u + 63, side * 47 - 1.62, side * 47 + 1.62, 0.024, 0xe2e0cf);
        strip(u, u + 13, edge - 1.88, edge + 1.88, 0.034, 0xffe580, true);
      }
    }
    for (let crossing = 28 * U; crossing < length + 140 * U; crossing += 64 * U) {
      if (crossing < start || crossing >= end) continue;
      strip(crossing - 31, crossing - 23, -306, 306, 0.022, 0xbcc3ce);
      for (let l = -290; l < 302; l += 32) strip(crossing, crossing + 88, l, l + 16, 0.027, 0xc1c9d9);
    }
    for (const z of mud.filter((m) => m.x >= start && m.x < end)) {
      const a = z.side - z.half,
        b = z.side + z.half,
        finish = z.x + z.w;
      strip(z.x, finish, a, b, 0.04, 0x452c28);
      for (const x of [a + 2, b - 2]) {
        strip(z.x, finish, x - 2, x + 2, 0.057, 0xf3a547, true);
        for (let u = z.x; u < finish - 9; u += 19) strip(u, u + 9, x - 2.3, x + 2.3, 0.071, 0x342737);
      }
      for (let x = a + 9; x < b - 7; x += 13) strip(z.x + 7, finish - 7, x, x + 4, 0.054, 0x181821);
      for (let x = a + 9; x < b - 7; x += 26) strip(z.x + 2, z.x + 7, x, x + 12, 0.066, 0xff9445, true);
    }
    for (const z of pads.filter((m) => m.x >= start && m.x < end)) {
      strip(z.x, z.x + z.w, z.side - z.half, z.side + z.half, 0.04, 0x1667a3);
      for (const s of signs) {
        strip(z.x, z.x + z.w, z.side + s * z.half - 1.9, z.side + s * z.half + 1.9, 0.068, 0x5af9ff, true);
        for (let u = z.x + 6; u < z.x + z.w - 15; u += 33)
          bar(
            part,
            0x77ffff,
            xyz(u, z.side + s * 44, 0.089),
            xyz(u + 18, z.side, 0.098),
            0.094,
            0.094,
            'light',
          );
      }
    }
    // The paint and the scan use exactly the same curved lane bounds.
    for (const zone of game.level.stops || []) {
      const { x, side, half, w, name } = zone;
      if (x < start || x >= end) continue;
      strip(x, x + w, side - half, side + half, 0.074, 0x037e77, true);
      for (const s of signs) {
        const edge = side + s * half;
        strip(x, x + w, edge - 2, edge + 2, 0.091, 0x7effdd, true);
        for (let u = x + 5; u < x + w - 10; u += 36)
          strip(u, u + 9, side + s * 26 - 3, side + s * 26 + 3, 0.097, 0xf4ffff, true);
      }
      const curb = Math.sign(side) * 317;
      post(part, 0x48ebcd, ...xyz(x, curb, 2.1), 0.075, 0.075, 4.2, 8, 'light');
      block(
        part,
        0x36ffcf,
        ...xyz(x, (curb + side) / 2, 4.2),
        Math.abs(curb - side) / U + 0.1,
        0.09,
        0.09,
        'light',
      );
      sign(part, name, ...xyz(x, side, 4.64), 4.35, 0.92, '#9fffe4', '#003934');
      for (const s of signs)
        bar(
          part,
          0xfff9be,
          xyz(x + 40, side + s * 29, 0.108),
          xyz(x + 57, side, 0.108),
          0.112,
          0.113,
          'light',
        );
    }
    if (start <= length && end > length) {
      if (game.level.destination) sign(part, game.level.destination, ...xyz(length, 0, 5.52), 6.9, 1.37);
      for (let i = -8; i < 8; i++)
        for (let j = 0; j < 2; j++) {
          strip(
            length + j * 18,
            length + (j + 1) * 18,
            i * 18,
            i * 18 + 18,
            0.046,
            (i + j) % 2 ? 0xfffdee : 0x151725,
          );
          block(
            part,
            (i + j) % 2 ? 0xfffdee : 0x151725,
            ...xyz(length, i * 18 + 9, 4 + j * 0.56),
            0.57,
            0.571,
            0.3,
          );
        }
      for (const s of signs) post(part, gold, ...xyz(length, s * 317, 2.45), 0.15, 0.136, 4.9);
      block(part, 0x142039, ...xyz(length, 0, 4.77), 19.98, 0.18, 0.207);
    }
    bake(part, false, true);
    for (const [batch, material] of [
      [road, asphalt],
      [lit, paint],
    ]) {
      if (!batch.length) continue;
      const positions = [],
        uv = [],
        colors = [],
        c = new T.Color();
      for (const [pts, hex] of batch) {
        c.set(hex);
        for (const v of pts) {
          positions.push(...v);
          const offset = v[0] - streetX(-v[2] * U) / U;
          uv.push(offset / 9 + 0.5, -v[2] / 7.8);
          colors.push(c.r, c.g, c.b);
        }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const m = new T.Mesh(geo, material);
      m.receiveShadow = true;
      part.add(m);
    }
  }
  return (distance) => {
    for (const { part, near, far } of chunks) part.visible = near - distance < 151 && far - distance > -17;
  };
}
