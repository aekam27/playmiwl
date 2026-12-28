import {
  T,
  pi,
  group,
  meshCopies,
  block,
  post,
  bar,
  rock,
  bake,
  rng,
  dispose,
  ring,
  compact,
  lean,
  software,
  buildStep,
} from './mesh.mjs';
import { roadLight, windowLight, runningLights } from './streetscape.mjs';
import { streetLights } from './daylight.mjs';
import { eastbank } from './eastbank.mjs';
import { mapWidth } from '../after-hours.mjs';
import { waterfront } from './waterfront.mjs';
import { citySky, wallMaterial, interiors } from './glass.mjs';
import { reflections, reflectCity } from './reflections.mjs';
import { Batch } from './city.mjs';
import { sign } from './surface.mjs';
import { curbRepair } from './works.mjs';
import { boulevardTrees } from './trees.mjs';
import { streetAtlas } from './street-atlas.mjs';
import { emblem } from './prints.mjs';
import { buildLandmark, hasMarquee } from './landmarks.mjs';
import { population } from './life.mjs';
import { weekView } from './city-week.mjs';
import { parkedVehicle, pool } from './traffic.mjs';
import { buildLobby, elevator, buildSuite } from './workplace.mjs';
import { workstation } from './office-routine.mjs';
import { chairSpot, coffeeSpot } from '../office-routine.mjs';
import { cafeDoor, cafeAisle, pickup, join } from '../lunch.mjs';
import { towers, volumes, lots, lampPosts, dist, clamp } from '../roam.mjs';

const sides = [-1, 1],
  gold = 0xffcf69,
  ink = 0x16283f,
  silver = 0x92b4c3;

function coast(g, atlas) {
  const [road, map] = atlas.tiles;
  road.repeat.set(mapWidth / 66, 276 / 78);
  road.offset.set(-21 / 66, -21 / 78);
  const slab = new T.Mesh(new T.PlaneGeometry(mapWidth, 276), new T.MeshLambertMaterial({ map: road }));
  slab.rotation.x = -pi / 2;
  const center = mapWidth / 2 - 120;
  slab.position.set(center, -0.026, -117);
  slab.receiveShadow = true;
  const illuminate = roadLight(slab.material, atlas);
  g.add(slab);
  map.repeat.set(46, 46);
  const water = new T.Mesh(new T.PlaneGeometry(1320, 1320), new T.MeshBasicMaterial({ map }));
  water.material.onBeforeCompile = (s) => {
    reflectCity(s, lean);
    const p = 'varying vec3 waterfront;\n';
    s.vertexShader =
      p +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      waterfront=(modelMatrix*vec4(position,1.)).xyz;`,
      );
    s.fragmentShader =
      p +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 view=normalize(waterfront-cameraPosition);
      vec2 crossing=texture2D(map,waterfront.xz*.091-vMapUv*1.28).rg;
      vec2 swell=vec2(diffuseColor.g,crossing.y)-.128;
      vec3 ripple=normalize(vec3(swell.x*.21,1.,swell.y*.46));
      vec3 ray=reflect(view,ripple);
      float edge=pow(1.-clamp(-view.y,0.,1.),3.);
      vec3 deep=diffuseColor.rgb*mix(vec3(.58,1.03,1.13),vec3(.27,.15,.29),cityNight);
      vec3 sky=districtLight(waterfront,ray,2.3);
      float sparkle=pow(max(dot(ray,citySun),0.),360.);
      outgoingLight=mix(deep,sky,.14+.56*edge)+cityKey*sparkle*(1.45-cityNight);
      #include <opaque_fragment>`,
      );
  };
  water.rotation.x = -pi / 2;
  water.position.set(33, -1.49, -117);
  g.add(water);
  const b = new Batch();
  const postSpacing = software ? 7 : 3;
  b.box(center, -1.1, 117, mapWidth - 0.04, 2.01, 275.96, 0x415b77);
  for (const s of sides)
    for (const side of [0, 1]) {
      const l = side ? mapWidth : 276;
      const make = (k, y, len, h, w, c) =>
        side
          ? b.box(center + k, y, 117 + 137.8 * s, len, h, w, c)
          : b.box(center + (mapWidth / 2 - 0.2) * s, y, 117 + k, w, h, len, c);
      make(0, 0.15, l, 0.38, 0.46, ink);
      make(0, 0.98, l, 0.087, 0.093, silver);
      make(0, 0.54, l, 0.06, 0.06, silver);
      for (let k = -l / 2; k <= l / 2; k += postSpacing)
        make(k, 0.57, 0.128, 1.12, 0.128, k % 4 === 0 ? gold : ink);
    }
  b.build(g, new T.MeshBasicMaterial({ vertexColors: true }));
  return (t, solar) => {
    illuminate(solar);
    map.offset.x = t * 0.003;
    map.offset.y = t * 0.006;
  };
}

function tower(g, b, glass, metal, lights, skyline) {
  const { x, z, level, roof, colour, id } = b;
  const panes = skyline.panes,
    trim = skyline.trim,
    shaft = new Batch(),
    neon = skyline.neon;
  const tint = [0x86cced, 0xabbed9, 0xf6cab2, 0x78c4cf, 0xc5b5ed][b.day];
  const frame = [0x435a73, 0x55557a, 0x80594f, 0x325571, 0x4b596d][b.day];
  function shell(batch, front, back, lo, hi) {
    const points = [
      [-10.1, front],
      [10.1, front],
      [10.1, back],
      [-10.1, back],
    ];
    points.forEach(([a, c], k) => {
      const [d, f] = points[(k + 1) % 4];
      const width = Math.hypot(d - a, f - c);
      batch.face(
        [x + a, lo, z + c],
        [x + d, lo, z + f],
        [x + d, hi, z + f],
        [x + a, hi, z + c],
        tint,
        k === 0 ? 1 : 0.86,
        Math.round(width / 1.96) / 24,
        (hi - lo) / 56.16,
        (id + k * 2) / 24,
        k * 0.0625,
      );
    });
  }
  shell(panes, 0, 11.2, 6.94, level);
  shell(panes, 15.8, 43, 0, level);
  // Recessed soffits and stone fins in the existing facade batches.
  const stone = [0xc4cbd1, 0xe1ced0, 0xd8aa87, 0x8fb6af, 0xc9baa1][b.day];
  const span = 11.8 + (id % 3) * 1.6;
  trim.box(x, 6.04, z - 0.87, span, 0.35, 2.2, ink);
  trim.box(x, 6.21, z - 1.96, span + 0.18, 0.17, 0.18, stone);
  trim.box(x, 5.85, z - 0.93, span - 0.39, 0.068, 1.74, 0x8f6048);
  neon.box(x, 5.95, z - 1.981, span - 0.28, 0.061, 0.028, 0xffd190);
  for (let i = -3; i <= 3; i++) neon.box(x + (i * span) / 8, 5.81, z - 1.09, 0.09, 0.04, 1.13, 0xffefca);
  for (const s of sides) {
    for (let j = 0; j < 4; j++) {
      const X = x + s * (9.66 - j * 0.43);
      trim.box(X, 3.53, z - 0.22, 0.218, 7.05, 0.53, stone);
      trim.box(X, 3.52, z - 0.494, 0.135, 7.01, 0.021, 0x725a52);
    }
    trim.box(x + s * 6.67, 6.88, z - 0.261, 6.7, 0.43, 0.578, stone);
    neon.box(x + s * 6.69, 6.6, z - 0.359, 6.66, 0.055, 0.094, 0xffcf92);
  }
  // A narrow, glazed light well separates the street entrance and offices.
  // The lift runs through this gap at its actual elevation.
  for (const s of sides) {
    for (const offset of [0, 11.2, 15.8, 43])
      trim.box(x + 10.079 * s, roof * 0.5, z + offset, 0.369, roof, 0.417, frame);
    for (const offset of [11.29, 15.69])
      shaft.box(x + 2.28 * s, roof * 0.5, z + offset, 0.21, roof, 0.18, ink);
    for (let j = 0; j <= (id % 3) + 1; j++) {
      const a = x + s * (9.6 - j * 1.852);
      trim.box(a, (roof + 7) / 2, z - 0.084, 0.206, roof - 7, 0.39, frame);
      if (!j || id % 2) neon.box(a, (roof + 7) / 2, z - 0.303, 0.068, roof - 7, 0.043, colour);
    }
    for (let i = 0; i < 5; i++)
      trim.box(x + s * 10.18, level / 2, z + 16.49 + i * 6.3, 0.252, level, 0.398, frame);
    neon.box(x + s * 10.29, level / 2, z + 42.99, 0.069, level, 0.155, colour);
  }
  for (let y = 7; y < level - 0.2; y += 3.51 * (software ? 6 : 2 + (id % 4))) {
    trim.box(x, y, z - 0.07, 20.38, 0.311, 0.34, frame);
    for (const s of sides) {
      trim.box(x + s * 10.14, y, z + 5.5, 0.246, 0.296, 11.32, frame);
      trim.box(x + s * 10.14, y, z + 29.43, 0.246, 0.296, 27.26, frame);
    }
    trim.box(x, y, z + 43, 20.34, 0.311, 0.34, frame);
  }
  // Keep the structural slab below the carpet and inlaid brass in deck().
  skyline.slabs.box(x, level - 0.28, z + 29.4, 20.44, 0.499, 27.38, frame);
  skyline.slabs.box(x, roof - 0.142, z + 21.5, 20.51, 0.284, 43.41, 0x40546b);
  // Raised eyebrows and inset, double-height bays distinguish the blocks
  // from above. The roof itself remains unobstructed for landing.
  for (const s of sides) {
    const X = x + s * 10.24;
    const detail = id % 4;
    const spacing = [4, 3, 6, 2][detail] * 3.51;
    for (let y = level - 3.51; y > 7; y -= spacing) {
      trim.box(X, y, z + 29.4, 0.51, 0.54, 27.46, frame);
      if (detail !== 1) neon.box(X + s * 0.27, y - 0.18, z + 29.4, 0.031, 0.062, 27.45, colour);
      if (detail === 2) trim.box(x, y, z - 0.16, 20.51, 0.43, 0.76, frame);
    }
    if (detail === 1 || detail === 2) {
      for (let j = 0; j < 3; j++) {
        const Z = z + 24 + j * 5.25;
        trim.box(X, level * 0.5, Z, 0.41, level, 0.49, frame);
        neon.box(X + s * 0.23, level * 0.5, Z, 0.063, level, 0.089, colour);
      }
    }
    if (detail === 3)
      for (let j = 0; j < 9; j++)
        trim.box(x + s * (6 + j * 0.44), roof * 0.5 + 3.6, z - 0.281, 0.118, roof - 7.2, 0.31, 0xbaa28c);
    trim.box(X, roof - 1.04, z + 5.54, 0.34, 1.65, 11.51, ink);
    neon.box(X + s * 0.18, roof - 1.44, z + 5.54, 0.062, 0.115, 11.41, colour);
  }
  for (const off of [0, 43]) neon.box(x, roof - 0.39, z + off, 20.55, 0.122, 0.54, colour);
  for (const s of sides) neon.box(x + 10.25 * s, roof - 0.38, z + 21.5, 0.089, 0.128, 43, colour);
  trim.box(x, roof - 2.59, z - 0.237, 12.85, 2.177, 0.39, ink);
  const name = sign(g, b.building.toUpperCase(), x, roof - 2.59, -z + 0.449, 12.16, 1.967, '#fff4d3');
  name.material.depthWrite = true;
  name.material.transparent = false;
  // Painted rooftop landing pad.
  const pad = group(g, x, roof + 0.024, -z - 21.5);
  for (const s of sides) {
    for (let j = 0; j < 6; j++) {
      block(pad, 0x7a91a7, 0, -0.015, (10.26 + j * 2.1) * s, 18.81, 0.009, 0.031);
      for (const a of sides)
        block(pad, 0xf8d592, 8.76 * a, 0.003, (11.32 + j * 1.71) * s, 0.4, 0.014, 0.79, 'light');
    }
    block(pad, 0xb3bac2, s * 9.39, -0.009, 0, 0.085, 0.013, 40.6);
    for (let j = -2; j <= 2; j++) block(pad, 0x738a9d, j * 3.1, -0.011, s * 15.23, 0.029, 0.016, 10.07);
  }
  const deckSign = sign(pad, b.building.toUpperCase(), 0, 0.015, 8.52, 11.2, 2.24, '#e6eef0', '#455c75');
  deckSign.rotation.x = -pi / 2;
  emblem(pad, b, 0, 0.031, -9.12, 4.68).rotation.x = -pi / 2;
  for (const r of [5.6, 6.23])
    ring(pad, r < 6 ? colour : gold, 0, 0.008, 0, r, 0.079, 'light', 64).rotateX(pi / 2);
  for (const s of sides) block(pad, 0xdfebff, 1.85 * s, 0, 0, 0.721, 0.031, 6.04, 'light');
  block(pad, 0xdfebff, 0, 0, 0, 3.02, 0.03, 0.738, 'light');
  for (const s of sides)
    for (let j = 0; j < 4; j++) {
      const d = 6.25 + j * 0.916;
      block(pad, colour, 7.91 * s, 0, d, 0.516, 0.029, 0.38, 'light');
      block(pad, colour, 7.91 * s, 0, -d, 0.516, 0.029, 0.38, 'light');
    }
  bake(pad, false, false);
  const lower = new Batch(),
    upper = new Batch();
  shell(lower, 0, 11.2, 0, 6.93);
  shell(upper, 0, 11.2, level, level + 6.99);
  shell(upper, 15.8, 43, level, roof - 0.19);
  // The shallow gate stays behind the canopy until the detailed room opens.
  const portal = new Batch();
  portal.box(x, 4.2, z - 0.13, 5.4, 1.08, 0.26, ink);
  portal.box(x, 3.66, z - 0.16, 4.36, 0.085, 0.1, 0xffcd73);
  for (const side of sides) {
    portal.box(x + side * 2.1, 1.85, z - 0.1, 0.21, 3.7, 0.23, ink);
    portal.box(x + side * 1, 1.82, z - 0.08, 1.95, 3.64, 0.1, 0x7bb5c5);
    portal.box(x + side * 0.15, 1.42, z - 0.21, 0.05, 1.42, 0.12, gold);
    portal.box(x + side * 1, 1.1, z - 0.15, 1.96, 0.1, 0.06, colour);
  }
  const lobby = lower.build(g, glass),
    floor = upper.build(g, glass);
  const gate = portal.build(lobby, metal);
  return { pad, name, lobby, gate, floor, shaft: shaft.build(g, metal) };
}

function avenue(g, b, canopy) {
  const trees = [];
  let repair;
  const rand = rng(2784 + b.id),
    staticProps = group(g);
  const { x, z, colour } = b;
  const leaves = [0x22685e, 0x409367, 0x659755, 0x88ad66];
  for (const lot of lots.filter((a) => Math.abs(a.x - x) < 25 && a.z >= z - 2 && a.z <= z + 36)) {
    const { x: X, z: Z, w, d, tree } = lot;
    if (!tree && w > 4 && b.id % 3 === 0 && X > x === (b.id % 2 === 0)) {
      repair = curbRepair(staticProps, lot, b);
      continue;
    }
    block(staticProps, ink, X, 0.24, -Z, w, 0.544, d);
    block(staticProps, 0xd2b599, X, 0.54, -Z, w + 0.045, 0.078, d + 0.09, 'metal');
    block(staticProps, 0x354238, X, 0.58, -Z, w - 0.21, 0.097, d - 0.21);
    for (const side of sides)
      block(staticProps, colour, X, 0.33, -Z + side * d * 0.506, w * 0.88, 0.043, 0.034, 'light');
    if (tree) {
      for (const side of sides) {
        const j = Z + side * 3.23;
        post(staticProps, 0x64453c, X, 2.36, -j, 0.229, 0.147, 3.94, 9);
        for (const s of sides)
          bar(staticProps, 0x614638, [X, 2.71, -j], [X + 0.92 * s, 4.29, -j + 0.41 * s], 0.131, 0.065);
        trees.push([X, j]);
      }
    }
    for (let k = 0; k < (tree ? (lean ? 12 : 19) : 8); k++) {
      const f = rand(),
        j = rand(),
        a = X + (f - 0.5) * w * 0.91,
        c = -Z + (j - 0.5) * d * 0.82;
      rock(staticProps, leaves[k % 3], a, 0.81, c, 0.57, 0.31 + 0.19 * rand(), 0.51, 'foliage').rotation.y =
        k * 2.4;
      if (!tree)
        for (let a2 = 0; a2 < 3; a2++)
          rock(
            staticProps,
            [0xe8b771, 0xff725f, 0xffdba4][a2],
            a + 0.14 * a2,
            1.07 + rand() * 0.15,
            c + rand() * 0.19,
            0.118,
            0.095,
            0.104,
          );
    }
  }
  for (const pole of lampPosts) {
    if (pole.site !== b) continue;
    const { end, x: X } = pole,
      Z = -pole.z;
    post(staticProps, ink, X, 3.14, Z, 0.111, 0.057, 6.34, 8, 'metal');
    post(staticProps, silver, X, 0.47, Z, 0.18, 0.16, 0.96, 8, 'metal');
    post(staticProps, gold, X, 0.98, Z, 0.17, 0.17, 0.105, 8, 'light');
    const d = end ? -1 : 1;
    bar(staticProps, ink, [X, 6.14, Z], [X, 6.74, Z + d * 1.86], 0.098, 0.063, 'metal');
    block(staticProps, ink, X, 6.73, Z + d * 2.06, 0.67, 0.195, 1.27);
    block(staticProps, 0xffdea1, X, 6.616, Z + d * 2.06, 0.587, 0.074, 1.19, 'light');
    const side = end ? 1 : -1;
    block(staticProps, ink, X + side * 0.4, 3.925, Z, 0.518, 1.53, 0.446);
    for (let j = 0; j < 3; j++)
      post(
        staticProps,
        [0x532733, 0x66533e, 0x48f4c0][j],
        X + side * 0.4,
        4.38 - j * 0.46,
        Z + 0.237,
        0.146,
        0.146,
        0.1,
        12,
        'light',
      ).rotation.x = pi / 2;
  }
  block(staticProps, ink, x, 0.002, -z + 1.01, 4.289, 0.019, 2);
  for (let j = 0; j < 3; j++)
    for (const s of sides) {
      block(
        staticProps,
        colour,
        x + s * 0.188,
        0.017,
        -z + 2.68 + j * 0.615,
        0.454,
        0.021,
        0.084,
        'light',
      ).rotation.y = -s * 0.487;
    }
  canopy.avenue(staticProps, b.id, trees);
  return { root: bake(staticProps, false), repair };
}
// Dither only the vehicles that intersect the line from the camera to
// Miwl. Every layer uses the same threshold, including the contact shadow.
// Keeping the depth buffer active avoids sorting individual glass panels.
function cutaway(material) {
  const mat = material.clone();
  if (software) mat.userData.coverage = { value: 1 };
  mat.customProgramCacheKey = () => material.customProgramCacheKey() + '-cutaway';
  mat.onBeforeCompile = (s, renderer) => {
    material.onBeforeCompile(s, renderer);
    if (software) s.uniforms.vCoverage = mat.userData.coverage;
    else
      s.vertexShader =
        'attribute float coverage; varying float vCoverage;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCoverage=coverage;');
    s.fragmentShader =
      (software ? 'uniform float vCoverage;\n' : 'varying float vCoverage;\n') +
      s.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
      if (vCoverage < 1.0) {
        float threshold=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        if (vCoverage <= threshold) discard;
      }`,
      );
  };
  return mat;
}
export function visibility(v, p, camera) {
  const sin = Math.sin(v.yaw),
    cos = Math.cos(v.yaw);
  const height = v.kind === 'bus' ? 3.35 : v.kind === 'van' ? 2.6 : 1.67;
  if (p.y > height) return 1;
  let gap = Infinity;
  for (let i = 1; i <= 8; i++) {
    const f = i / 8;
    const x = p.x - v.x + (camera.x - p.x) * f,
      z = p.z - v.z - (camera.z + p.z) * f;
    const y = (1 - f) * (p.y + 0.47) + camera.y * f;
    gap = Math.min(
      gap,
      Math.max(y - height, Math.abs(x * cos - z * sin) - v.w / 2, Math.abs(x * sin + z * cos) - v.d / 2),
    );
  }
  // Keep the silhouette of solid traffic visible through the camera cutaway.
  return 0.32 + 0.68 * T.MathUtils.smoothstep(gap, 0.14, 0.89);
}
// Match distant traffic to the street detail already visible at this
// pressure. The simulation keeps moving cars outside the drawing range.
const detailRange = [Infinity, 210, 138, 92];
function trafficCopies(g, kind, small) {
  const matrix = new T.Matrix4();
  const layers = parkedVehicle(kind, small).children.map((part) => {
    part.updateMatrix();
    const copies = meshCopies(g, part.geometry, part.material, (mesh) => {
      mesh.material = cutaway(mesh.material);
    });
    // Keep the initial slot available to the loading pass even when
    // no traffic is in the starting camera's field of view.
    copies.add(part.matrix).visible = false;
    copies.flush();
    return { copies, local: part.matrix };
  });
  return {
    add(transform, alpha) {
      for (const { copies, local } of layers) {
        const mesh = copies.add(matrix.multiplyMatrices(transform, local));
        mesh.material.userData.coverage.value = alpha;
      }
    },
    flush() {
      for (const { copies } of layers) copies.flush();
    },
  };
}
function commuters(g, city) {
  const kinds = ['bus', 'taxi', 'cab', 'sedan', 'van', 'patrol'];
  const fading = group(g);
  const models = [false, true].map((small) =>
    Object.fromEntries(
      kinds.map((k) => [
        k,
        software
          ? trafficCopies(g, k, small)
          : pool(
              small ? g : fading,
              k,
              small,
              small ? null : new T.InstancedBufferAttribute(new Float32Array(36), 1),
            ),
      ]),
    ),
  );
  for (const m of fading.children) m.material = cutaway(m.material);
  const node = new T.Object3D();
  const frustum = new T.Frustum(),
    clip = new T.Matrix4(),
    bounds = new T.Sphere();
  const detail = software ? 16 : lean ? 24 : compact ? 34 : 49;
  return (lens, pressure) => {
    const nearRange = Math.max(11, detail * (1 - pressure * 0.17));
    // The pursuit mirror also needs the cars behind the driver.
    const mirror = city.patrol.chase;
    const range = software ? detailRange[pressure] : Infinity;
    if (!mirror)
      frustum.setFromProjectionMatrix(clip.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse));
    for (const v of city.traffic) {
      if (!mirror) {
        bounds.center.set(v.x, 1.3, -v.z);
        bounds.radius = v.d * 0.5 + 2;
        if (!frustum.intersectsSphere(bounds)) continue;
      }
      const distance = Math.hypot(v.x - city.p.x, v.z - city.p.z, city.p.y);
      if (distance > range) continue;
      let alpha = distance > 16 ? 1 : visibility(v, city.p, lens.position);
      if (city.story.race) {
        const gap = Math.min(distance, dist(city.story.race.rival, v)) - v.d * 0.5;
        alpha *= T.MathUtils.smoothstep(gap, 1.35, 3.15);
      }
      if (alpha === 0) continue;
      node.position.set(v.x, 0, -v.z);
      node.rotation.y = -v.yaw;
      node.updateMatrix();
      models[distance > nearRange || city.office?.upper ? 1 : 0][v.kind].add(node.matrix, alpha);
    }
    for (const lod of models) for (const m of Object.values(lod)) m.flush();
  };
}
function* officeDistrict(g, city, warmLobby) {
  const glass = wallMaterial(0);
  glass.side = T.FrontSide;
  const metal = new T.MeshLambertMaterial({ vertexColors: true }),
    lights = new T.MeshBasicMaterial({ vertexColors: true });
  const buildings = [];
  const canopy = boulevardTrees();
  // Store trim in street order. Changing the visible index span costs no
  // mesh rebuilds or buffer uploads. The roof and glass stay at all ranges.
  const rows = new Map();
  const slabs = new Batch();
  for (const b of [...towers].sort((a, b) => a.x - b.x)) {
    if (!rows.has(b.row))
      rows.set(b.row, { panes: new Batch(), trim: new Batch(), neon: new Batch(), slabs, spans: [] });
    const row = rows.get(b.row);
    const start = row.trim.index.length,
      glow = row.neon.index.length;
    const walls = tower(g, b, glass, metal, lights, row);
    row.spans.push({ b, start, glow, end: row.trim.index.length, lastGlow: row.neon.index.length });
    yield;
    const street = avenue(g, b, canopy);
    buildings.push({
      b,
      walls,
      street,
      r: city.rooms[b.id],
      signage: buildLandmark(g, b),
      marquee: hasMarquee(b),
    });
    yield;
  }
  slabs.build(g, metal);
  const facades = [];
  for (const { panes, trim, neon, spans } of rows.values()) {
    panes.build(g, glass);
    facades.push({ trim: trim.build(g, metal), neon: neon.build(g, lights), spans });
    yield;
  }
  rows.clear();
  // Keep nearby lobbies warm. A full boardroom is only needed during
  // that visit. Build it while Miwl is downstairs, before the doors open.
  function* lobby(o) {
    const { b } = o;
    o.ground = group(g, b.x, 0, -b.z);
    o.lift = group(o.ground);
    o.updateLift = elevator(o.lift, b);
    yield;
    o.updateLobby = yield* buildLobby(o.ground, b);
    o.downLight = windowLight(o.ground, 0, 11.1);
    // A street save can bypass the warmup that runs during breakfast.
    if (!city.atHome) warmLobby(o.ground);
  }
  function* desks(o) {
    const { b } = o;
    o.suite = group(g, b.x, b.level, -b.z);
    o.updateSuite = yield* buildSuite(o.suite, o.r);
    o.upLight = windowLight(o.suite, 15.9, 43);
  }
  // Quay Flats faces Night Depot. Prepare the visible entrances while
  // the player is still inside, ahead of the doorway camera change.
  // A resumed carpool can start across the street. Include that lobby
  // in the software renderer's first draw, before the facade opens.
  const resume = software && city.pool?.stage === 'office' ? city.pool.site : null;
  for (const o of buildings) {
    if (!city.atHome && !resume) break;
    if (!city.atHome && resume !== o.b) continue;
    const d = Math.hypot(city.p.x - o.b.x, city.p.z - o.b.z - 5.6);
    if (d < (o.marquee ? 118 : 75)) o.sign = yield* o.signage;
    if (d < 45) {
      yield* lobby(o);
      o.ground.visible = false;
    }
  }
  function retire(o, key) {
    const part = o[key];
    g.remove(part);
    dispose(part);
    o[key] = null;
    if (key === 'suite') o.upLight = o.updateSuite = o.furnish = null;
    else o.downLight = o.updateLobby = o.updateLift = o.lift = o.prepare = null;
  }
  return (t, dt, lens, solar, pressure) => {
    canopy.update(t, city.settings.reduced);
    glass.userData.horizon.copy(solar.colors[7]);
    glass.userData.sun.copy(solar.orb);
    glass.userData.phase.value = solar.moon;
    lights.color.setScalar(0.72 + solar.moon * 0.28);
    const { p } = city;
    const range = detailRange[pressure];
    for (const { spans, trim, neon } of facades) {
      let first, last;
      for (const span of spans) {
        const dx = p.x - span.b.x,
          dz = p.z - span.b.z - 21.5;
        if (dx * dx + dz * dz > range * range) continue;
        first ??= span;
        last = span;
      }
      trim.visible = neon.visible = !!first;
      if (!first) continue;
      trim.geometry.setDrawRange(first.start, last.end - first.start);
      neon.geometry.setDrawRange(first.glow, last.lastGlow - first.glow);
    }
    for (const o of buildings) {
      const { b, walls, r } = o,
        active = city.office === r;
      const d = Math.hypot(p.x - b.x, p.y, p.z - b.z - 5.6);
      const upstairs = !!city.office?.upper && !city.office.ride;
      walls.pad.visible = lens.position.y > b.roof - 0.15;
      walls.name.visible = lens.position.z > -b.z && d < Math.min(software ? 68 : compact ? 116 : 205, range);
      o.street.root.visible = !upstairs && d < Math.min(software ? 57 : lean ? 81 : 115, 115 - 19 * pressure);
      if (o.street.root.visible) o.street.repair?.(t, city);
      if (!o.sign && !upstairs && d < (o.marquee ? 134 : 85)) o.sign = buildStep(o.signage, d < 45);
      o.sign?.(city, t, solar, lens);
      const lobbyRange = Math.min(software ? 15 : lean ? 18 : compact ? 23 : 30, 30 - 5 * pressure);
      const drivingPast = city.ride && Math.abs(city.speed) > 6 && Math.abs(p.z - b.z) > 10;
      const dropping = city.pool?.stage === 'office' && city.pool.site === b;
      const preview = !upstairs && !drivingPast && d < lobbyRange + (dropping ? 22 : city.ride ? 8 : 15);
      if (!o.updateLobby && (preview || active)) {
        o.prepare ??= lobby(o);
        buildStep(o.prepare, d < 11 || active);
      }
      // Stage the expensive character geometry behind closed doors.
      if (!o.updateSuite && (active || (r.arrival && d < 21))) {
        o.furnish ??= desks(o);
        buildStep(o.furnish, r.upper || r.height > 0.42);
      }
      if (!active && o.suite && d > 24) retire(o, 'suite');
      if (!active && o.ground && d > 54) retire(o, 'ground');
      if (!active) r.door = clamp((4.92 - dist(p, b)) * 0.724, 0, 1) * (p.y < 2 ? 1 : 0);
      if (r.arrival && !r.arrival.upstairs) r.door = Math.max(r.door, r.arrival.door);
      // From the upper floor the lobby sits below an opaque slab. Use
      // the normal exterior glass for the other towers seen through windows.
      walls.lobby.visible = !o.updateLobby || (d > lobbyRange && !active) || upstairs;
      walls.gate.visible = d < (software ? 46 : 83 - 12 * pressure);
      walls.floor.visible = !(active && r.height > 0.68);
      // Cut away the lift posts once the camera is behind Miwl on the work floor.
      walls.shaft.visible =
        (active || d < Math.min(compact ? 94 : Infinity, range)) && !(active && r.upper && !r.ride);
      if (!o.ground) continue;

      const cam = -lens.position.z - b.z;
      o.ground.visible = !walls.lobby.visible || (city.time === 0 && resume === b && !!o.updateLobby);
      if (o.suite) {
        o.suite.visible = !walls.floor.visible && !!o.updateSuite && !r.atLunch;
        if (o.suite.visible) {
          o.upLight(solar);
          o.updateSuite(t, dt, r.p.z);
        }
      }
      if (o.ground.visible) {
        const entry = city.life.blocks[b.id].entry;
        if (Math.abs(entry.z - b.z) < 3.36 && Math.abs(b.x - entry.x) < 2.4)
          r.door = Math.max(r.door, clamp((3.36 - Math.abs(entry.z - b.z)) * 0.86, 0, 1));
        o.lift.position.y = active ? r.height * b.level : 0;
        o.downLight(solar);
        o.updateLobby(r, t, active ? r.p.z : -1);
        o.updateLift(r, active ? Math.max(cam, r.p.z) : -1);
      }
    }
  };
}

export function harbour(g, scene, city, warmLobby) {
  const atlas = streetAtlas();
  const outside = group(g);
  outside.visible = false;
  const sky = citySky(outside, scene, 0, false);
  const reflect = reflections(scene, volumes, interiors());
  const residence = waterfront(g, city);
  let street;
  return {
    outside,
    dispose: atlas.dispose,
    prepareTiles: atlas.prepare,
    *prepare() {
      street = yield* district(outside, city, warmLobby, atlas);
    },
    draw(t, dt, lens, solar, owl, pressure = 0, previewStreet = false) {
      reflect(solar);
      residence(dt, solar, owl);
      outside.visible = !city.atHome;
      if (!outside.visible && !previewStreet) return;
      atlas.ensure();
      sky(0, solar);
      street(t, dt, lens, solar, owl, pressure);
    },
  };
}

// The bedroom has its own walls and window views. Prepare the streets
// behind them over several frames while the morning routine is playable.
function* district(g, city, warmLobby, atlas) {
  let work;
  const pools = streetLights(g);
  yield;
  const offices = yield* officeDistrict(g, city, warmLobby);
  const water = coast(g, atlas);
  yield;
  const fleet = commuters(g, city);
  yield;
  const headlights = runningLights(g, city);
  // The street, facade, lobby and traffic now have one of each expensive
  // shader. Venues, crowds and the player's vehicles can follow at home.
  yield 'materials';
  const east = yield* eastbank(g, city);
  const week = weekView(g, city);
  const people = yield* population(g, city);
  yield;
  const bay = group(g),
    guide = group(g);
  for (const s of sides) {
    block(bay, gold, 0, 0.077, 1.69 * s, 6.55, 0.021, 0.086, 'light');
    block(bay, gold, 3.23 * s, 0.077, 0, 0.083, 0.021, 3.38, 'light');
    for (const h of sides)
      block(bay, 0xffefb0, 2.65 * s, 0.078, 1.18 * h, 0.76, 0.024, 0.095, 'light').rotation.y = 0.52 * h * s;
  }
  bake(bay, false);
  const lights = [];
  for (let i = 0; i < 10; i++) {
    const marker = group(guide);
    for (const s of sides)
      block(marker, 0xffda75, s * 0.27, 0.081, 0, 0.715, 0.024, 0.126, 'light').rotation.y = -s * 0.6;
    lights.push(bake(marker, false));
  }
  const target = group(g),
    halo = group(g);
  ring(target, gold, 0, 0, 0, 3.31, 0.115, 'light', 64);
  ring(target, 0xfff6da, 0, 0, 0, 3.55, 0.027, 'light', 64);
  for (let a = 0; a < 12; a++) {
    const k = (a * pi) / 6;
    block(
      target,
      0xffefb0,
      3.47 * Math.sin(k),
      3.47 * Math.cos(k),
      0,
      0.219,
      0.44,
      0.144,
      'light',
    ).rotation.z = -k;
  }
  ring(halo, gold, 0, 0.039, 0, 1.094, 0.044, 'light', 56).rotateX(pi / 2);
  bake(halo, false);
  bake(target, false);
  return (t, dt, lens, solar, owl, pressure) => {
    pools(solar.moon);
    water(t, solar);
    east(t, dt);
    fleet(lens, pressure);
    headlights(solar.moon, pressure);
    offices(t, dt, lens, solar, pressure);
    if (city.office && !work) work = workstation(g);
    work?.(city, owl);
    week(t, dt);
    people(t, dt, lens, pressure);
    const path = !city.pool.animation && city.routine.road;
    bay.visible = guide.visible = !!path;
    if (path) {
      const parking = path.at(-1),
        to = path[0];
      bay.position.set(parking.x, 0, -parking.z);
      const p = city.p,
        angle = Math.atan2(to.x - p.x, to.z - p.z),
        range = dist(p, to);
      guide.position.set(p.x, 0, -p.z);
      guide.rotation.y = -angle;
      lights.forEach((o, i) => {
        const at = 4 + i * 4 + (city.settings.reduced ? 0 : (t * 1.83) % 4);
        o.visible = at < range - 2;
        o.position.z = -at;
      });
    }
    const r = city.office,
      goal = city.destination;
    halo.visible = target.visible = false;
    if (city.after.game || city.atHome || city.pool.animation) return;
    if (r && !r.ride && !r.seated && !r.presenting) {
      halo.visible = !city.story.hearing && (!city.story.floor || city.story.week.checkpoint === 3);
      const z = r.returning ? (r.upper ? 16.67 : 0.95) : r.upper ? 34.53 : 9.61;
      const slide =
        city.firstShift.street &&
        !city.firstShift.resolved &&
        !r.returning &&
        !r.byLift &&
        city.plots.sofa?.[1]?.shift;
      halo.position.set(r.site.x + (slide ? 3.6 : 0), r.site.level * r.height, -r.site.z - (slide ? 4.3 : z));
      const next = city.desk.guide;
      if (next === 'coffee' || next === 'desk') {
        const at = next === 'coffee' ? coffeeSpot : chairSpot;
        halo.position.set(r.site.x + at.x, r.site.level, -r.site.z - at.z);
      }
      if (city.desk.active) halo.visible = false;
      if (city.lunch.invited && r.returning && r.p.z <= 20.5 && !r.byLift)
        halo.position.set(r.site.x + cafeAisle, r.site.level, -r.site.z - cafeDoor.z + 0.48);
      if (city.lunch.here) {
        halo.visible = !city.lunch.done && !city.lunch.active && city.lunch.enabled;
        const at = city.lunch.carrying ? join : pickup;
        halo.position.set(r.site.x + at.x, r.site.level, -r.site.z - at.z);
      }
    } else if (!r && goal) {
      if (goal.y !== undefined) {
        target.visible = true;
        const delta = city.job ? (city.job.help ? 1.1 : 0) - (city.job.leak ? 0.8 : 0) : city.story.ringBonus;
        target.scale.setScalar(1 + delta / (city.job ? 5.3 : 4.1));
        target.position.set(goal.x, goal.y, -goal.z);
        target.rotation.y = -Math.atan2(goal.x - city.p.x, goal.z - city.p.z);
      } else {
        halo.position.set(goal.x, 0, -goal.z + (goal.id === undefined ? 0 : 1.29 * (goal.direction ?? 1)));
        halo.visible = true;
      }
    }
    halo.scale.setScalar((!r && goal?.id === undefined ? 1.98 : 1) + 0.046 * Math.sin(3.1 * t));
  };
}
