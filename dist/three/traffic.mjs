import { T, group, bake, block, bar, post, rounded, pi, shadow } from './mesh.mjs';
import { trafficSize } from '../road-contact.mjs';
import { patch } from './surface.mjs';
import { streetBend, streetX } from './streets.mjs';
import { UNIT as U } from './course.mjs';

const sides = [-1, 1];
const ink = 0x101625,
  glass = 0x162740,
  rim = 0xb7c6de;
const finish = { sedan: 0x426096, taxi: 0xffad0c, cab: 0xb53445, van: 0xdddce5, bus: 0x067886 };
export function parkedVehicle(kind, small = false) {
  const car = group(null),
    color = kind === 'patrol' ? 0xe7f1ff : finish[kind];
  const van = kind === 'van',
    bus = kind === 'bus',
    taxi = kind === 'taxi';
  const size = trafficSize(kind);
  const w = size.w / 2,
    half = size.d / 2;
  const roof = bus ? 3.07 : van ? 2.35 : 1.46;
  const tyre = bus ? 0.421 : van ? 0.353 : 0.306;
  if (kind === 'patrol') {
    // Road patrols share the sedan chassis and its collision footprint.
    block(car, ink, 0, 1.488, 0.28, 1.22, 0.096, 0.29, 'metal');
    for (const s of sides) {
      block(car, s < 0 ? 0xff3546 : 0x357cff, s * 0.32, 1.593, 0.28, 0.5, 0.132, 0.245, 'light');
      block(car, 0x113361, s * 0.873, 0.74, 0, 0.022, 0.35, 2.52, 'paint');
      for (let j = 0; j < 5; j++)
        block(car, 0xffcf52, s * 0.888, 0.69, 0.18 + j * 0.215, 0.016, 0.123, 0.126, 'paint');
      block(car, 0x2170ba, s * 0.32, 1.008, -1.61, 0.18, 0.025, 0.73, 'paint');
    }
  }
  if (small) {
    // Seen from 30+ metres overhead, the roof and glazing dominate.
    // Keep the silhouette, lights and lane colours without hidden axles.
    block(car, color, 0, 0.692, 0, w * 2, 0.81, half * 2, 'paint');
    if (bus || van) {
      block(car, glass, 0, roof * 0.5 + 0.41, w * 0.157, w * 1.96, roof - 0.85, half * 2 - 0.38, 'window');
      block(car, color, 0, roof, 0.125, w * 2, 0.186, half * 2 - 0.31, 'paint');
      if (bus) block(car, 0xc1c9cd, 0, roof + 0.112, 0.763, 1.381, 0.135, 3.035, 'paint');
    } else {
      block(car, glass, 0, 1.173, 0.032, 1.55, 0.39, 2.509, 'window');
      block(car, color, 0, 1.401, 0.322, 1.458, 0.083, 1.567, 'paint');
      if (taxi) block(car, 0xffe8a2, 0, 1.501, 0.371, 0.646, 0.136, 0.205, 'light');
    }
    for (const s of sides)
      for (const d of sides)
        block(car, d < 0 ? 0xfff6cb : 0xff4526, s * w * 0.69, 0.927, d * half, 0.464, 0.15, 0.13, 'light');
    return bake(car, false, false);
  }

  rounded(car, color, 0, 0.612, 0, w * 2, 0.75, half * 2, 0.176, 'paint');
  rounded(car, ink, 0, 0.29, 0, w * 2 + 0.015, 0.134, half * 2 - 0.12, 0.052, 'paint');

  if (van || bus) {
    const end = bus ? 0.013 : 0.446;
    rounded(
      car,
      color,
      0,
      roof * 0.5 + 0.394,
      0,
      w * 2 - 0.026,
      roof - 0.81,
      2 * half - end,
      0.145,
      'paint',
    ).position.z = end / 2;
    rounded(
      car,
      glass,
      0,
      roof - 0.72,
      -half + end,
      w * 1.79,
      bus ? 1.01 : 0.77,
      0.099,
      0.043,
      'window',
    ).rotation.x = bus ? -0.031 : -0.176;
    for (const s of sides) {
      if (van) block(car, glass, s * 0.43, roof - 0.62, half - 0.008, 0.72, 0.646, 0.052, 'window');
      block(car, 0xffdc95, w * s, 1.057, 0, 0.021, 0.144, half * 2 - 0.32, 'light');
      const count = bus ? 8 : 1;
      for (let i = 0; i < count; i++) {
        const z = -half + end + 0.67 + i * 1.02;
        block(car, glass, s * w, roof - 0.778, z, 0.022, bus ? 1.01 : 0.78, bus ? 0.94 : 0.98, 'window');
        if (bus) block(car, 0xffdc93, s * (w + 0.014), roof - 0.321, z, 0.024, 0.049, 0.785, 'light');
      }
    }

    for (const s of sides) {
      block(car, rim, s * (w + 0.048), roof - 1.002, -half + 0.455, 0.216, 0.198, 0.172, 'paint');
      block(car, ink, s * (w + 0.189), roof - 0.962, -half + 0.394, 0.173, 0.291, 0.094, 'paint');
      block(car, ink, s * (w + 0.013), 0.42, 0.01, 0.025, 0.117, half * 2 - 0.29, 'paint');
      block(car, 0xffd473, s * (w - 0.202), 1.01, half, 0.12, 0.603, 0.036, 'light');
      for (const d of sides)
        block(car, ink, s * (w - 0.14), 1.622 + d * 0.509, half, 0.14, 0.055, 0.031, 'paint');
    }
    block(car, ink, 0, 1.36, half, 0.019, 1.58, 0.043, 'paint');
    block(car, ink, 0.105, 1.303, half + 0.021, 0.126, 0.034, 0.025, 'paint');
    block(car, ink, 0, 0.31, half, w * 1.91, 0.147, 0.096, 'paint');
    if (!bus) {
      block(car, ink, 0, 0.88, -half + 0.218, 1.57, 0.048, 0.461, 'paint');
      for (const s of sides) block(car, ink, s * (w + 0.01), 1.488, 0.924, 0.022, 0.476, 1.857, 'paint');
      for (const s of sides)
        block(car, 0x51e6ea, s * (w + 0.028), 1.478, 0.886, 0.014, 0.075, 1.217, 'light');
    }

    if (bus) {
      block(car, ink, 0, 2.75, -half, 1.77, 0.288, 0.09, 'paint');
      block(car, 0xffc551, 0, 2.75, -half - 0.05, 1.05, 0.076, 0.023, 'light');
      block(car, glass, 0, 2.179, half, 1.88, 1.09, 0.016, 'window');
      block(car, 0xe5dbcc, 0, roof + 0.067, 1.3, 1.75, 0.171, 2.265, 'paint');
    }
  } else {
    // The greenhouse slopes into a short boot and a longer bonnet.
    for (const s of sides) {
      patch(
        car,
        glass,
        'window',
        5,
        4,
        (u, v) => [s * (0.84 - 0.215 * v), 0.889 + 0.531 * v, -1.236 + 0.759 * v + u * (2.674 - 1.034 * v)],
        s > 0,
      );
      patch(
        car,
        glass,
        'window',
        8,
        4,
        (u, v) => [
          (u - 0.5) * (1.68 - 0.43 * v),
          0.889 + 0.531 * v,
          s < 0 ? -1.236 + 0.759 * v : 1.438 - 0.275 * v,
        ],
        s < 0,
      );

      bar(car, ink, [s * 0.798, 1.005, -1.067], [s * 0.798, 1.005, 1.38], 0.034, 0.034, 'paint', 8);
      bar(car, ink, [s * 0.772, 1.006, 0.15], [s * 0.597, 1.398, 0.155], 0.066, 0.067, 'paint', 8);
      rounded(car, color, s * 0.619, 0.917, -1.492, 0.37, 0.145, 1.033, 0.061, 'paint').rotation.x = -0.049;
      rounded(car, color, s * 0.625, 0.936, 1.588, 0.37, 0.158, 0.909, 0.061, 'paint');
      for (const [z, end] of [
        [-1.236, -0.477],
        [0.17, 0.154],
        [1.438, 1.163],
      ])
        bar(car, color, [s * 0.84, 0.889, z], [s * 0.625, 1.42, end], 0.046, 0.044, 'paint', 6);
      rounded(car, color, s * 0.929, 0.944, -0.719, 0.19, 0.118, 0.164, 0.049, 'paint');
      for (const z of [0.073, 1.085]) block(car, rim, s * 0.871, 0.804, z, 0.014, 0.029, 0.162, 'paint');
      block(car, rim, s * 0.849, 0.978, 0.153, 0.023, 0.03, 2.48, 'paint');
    }
    rounded(car, color, 0, 1.413, 0.342, 1.312, 0.105, 1.703, 0.051, 'paint');

    rounded(car, color, 0, 0.96, -1.514, 1.38, 0.104, 1.072, 0.048, 'paint').rotation.x = -0.057;
    rounded(car, color, 0, 0.988, 1.719, 1.564, 0.068, 0.73, 0.032, 'paint');
    block(car, ink, 0, 0.684, half - 0.002, 1.45, 0.149, 0.051, 'paint');
    for (const s of sides) {
      rounded(car, ink, 0.584 * s, 0.736, -half, 0.512, 0.22, 0.061, 0.028, 'paint');
      bar(car, ink, [s * 0.812, 0.361, -0.84], [s * 0.812, 0.361, 0.842], 0.057, 0.057, 'paint');
      block(car, 0xff301c, s * 0.636, 0.682, half + 0.037, 0.362, 0.036, 0.035, 'light');
    }
    for (let j = 0; j < 4; j++)
      block(car, ink, 0, 0.611 + 0.061 * j, -half - 0.024, 0.742, 0.024, 0.041, 'paint');
    block(car, rim, 0, 0.328, -half, 1.22, 0.048, 0.035, 'paint');
    block(car, rim, 0, 0.334, half, 1.109, 0.037, 0.035, 'paint');
    block(car, ink, 0, 0.535, half, 0.533, 0.198, 0.031, 'paint');
    block(car, rim, 0, 0.825, half, 0.11, 0.051, 0.029, 'paint');
    if (kind === 'cab') {
      block(car, ink, 0, 1.066, 1.987, 1.491, 0.051, 0.245, 'paint');
      for (const s of sides) block(car, ink, s * 0.541, 1.011, 1.947, 0.064, 0.137, 0.127, 'paint');
    }
    if (taxi) {
      rounded(car, ink, 0, 1.55, 0.29, 0.628, 0.235, 0.251, 0.044, 'paint');
      for (const s of sides) block(car, 0xffe58c, 0, 1.559, 0.29 + s * 0.13, 0.548, 0.146, 0.026, 'light');
      for (const s of sides)
        for (let i = 0; i < 12; i++)
          block(car, ink, w * s, 0.68 + (i % 2) * 0.071, -0.548 + i * 0.1, 0.026, 0.075, 0.105, 'paint');
    }
  }
  for (const s of sides) {
    for (const d of sides) {
      const z = (half - (bus ? 1.42 : 0.803)) * d;

      for (const [r, dx, c, len] of [
        [tyre, -0.08, 0x11101c, 0.222],
        [tyre * 0.66, 0.038, 0x9facca, 0.021],
        [tyre * 0.46, 0.05, ink, 0.024],
        [tyre * 0.24, 0.062, 0xb8becb, 0.019],
      ])
        post(car, c, s * (w + dx), tyre, z, r, r, len, 16, 'paint').rotation.z = pi / 2;

      block(
        car,
        d < 0 ? 0xfff9c1 : 0xff3227,
        s * w * 0.694,
        0.749,
        d * (half + 0.044),
        0.415,
        0.081,
        0.028,
        'light',
      );
      block(
        car,
        d < 0 ? 0xeeebff : 0xff734b,
        s * w * 0.75,
        0.823,
        d * (half + 0.041),
        0.247,
        0.029,
        0.026,
        'light',
      );
    }
  }
  block(car, ink, 0, 0.568, -half, 0.719, 0.234, 0.051, 'paint');
  block(car, 0xffdb7b, 0, 0.537, half + 0.03, 0.431, 0.118, 0.044, 'light');
  if (!bus && !van) block(car, 0xff4538, 0, 1.08, 1.36, 0.425, 0.046, 0.043, 'light');
  bake(car, false, true);
  const shade = shadow(car, w * 3.13, half * 2.59, true);
  shade.position.y = 0.06;
  shade.material.opacity = 0.82;
  return car;
}

// One set of geometry per vehicle type. Pack the visible fleet into
// instance buffers rather than rebuilding meshes as blocks go by.
export function pool(g, kind, small, coverage = null) {
  const model = parkedVehicle(kind, small);
  const layers = model.children.map((m) => {
    m.updateMatrix();
    const mesh = new T.InstancedMesh(m.geometry, m.material, 36);
    if (coverage) mesh.geometry.setAttribute('coverage', coverage);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    g.add(mesh);
    return { mesh, local: m.matrix };
  });
  const matrix = new T.Matrix4();
  let count = 0;
  return {
    add(transform, visibility = 1) {
      if (count >= 36) return;
      if (coverage) coverage.setX(count, visibility);
      for (const { mesh, local } of layers)
        mesh.setMatrixAt(count, matrix.multiplyMatrices(transform, local));
      count++;
    },
    flush() {
      if (coverage && count) coverage.needsUpdate = true;
      for (const { mesh } of layers) {
        mesh.count = count;
        if (count) mesh.instanceMatrix.needsUpdate = true;
        mesh.visible = count > 0;
      }
      count = 0;
    },
  };
}

export function traffic(g, route, race) {
  const pools = Object.fromEntries(Object.keys(finish).map((kind) => [kind, pool(g, kind, !race)]));
  const models = Object.values(pools);
  const node = new T.Object3D();
  const stream = ['taxi', 'sedan', 'cab', 'bus', 'sedan', 'van', 'taxi', 'cab'];
  const far = race ? 109 : 159;
  function put(kind, u, side, reverse, turn = 0) {
    const slope = route.y(u + 0.7) - route.y(u - 0.7);
    const yaw = race ? streetBend(u * U) : Math.atan((route.x(u + 0.6) - route.x(u - 0.6)) / 1.2);
    node.position.set(route.x(u) + side, route.y(u) + 0.034, -u);
    node.rotation.set(
      (reverse ? -1 : 1) * Math.atan(slope / 1.4) * Math.cos(yaw),
      (reverse ? pi : 0) - yaw - turn,
      0,
      'YXZ',
    );
    node.updateMatrix();
    pools[kind].add(node.matrix);
  }
  return (at, t) => {
    if (race)
      for (const c of race.traffic) {
        const d = c.x / U;
        if (d > at - 10 && d < at + far) put(c.kind, d, c.side / U, false, c.turn);
      }
    const lanes = race ? 2 : 6;
    for (let j = 0; j < lanes; j++) {
      const direction = j % 2 ? 1 : -1;
      const side = direction * (race ? 8.03 : 1.61 + 3.17 * Math.floor(j / 2));
      const run = (9.2 + j * 0.74) * direction * t + 13.9 * j;
      const spacing = 19.75 + j * 1.52;
      for (let i = Math.floor((at - run - 17) / spacing); ; i++) {
        const u = run + spacing * i;
        if (u > at + far) break;
        if (u < at - 16) continue;
        const kind = stream[(i + 4 * j) & 7];
        put(kind, u, side, direction < 0);
      }
    }
    for (const model of models) model.flush();
  };
}
