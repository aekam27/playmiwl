import { buildOwl, grip } from './miwl.mjs';
import {
  T,
  software,
  buildStep,
  rounded,
  group,
  block,
  bar,
  post,
  ring,
  bake,
  glow,
  pi,
  tau,
  damp,
  clamp,
  ball,
} from './mesh.mjs';
import { drawMesh, surface, texture, decal, spline, patch, mix, bell } from './surface.mjs';

const sides = [-1, 1],
  ink = 0x0a0d15,
  carbon = 0x1b1e25,
  aluminium = 0xafb5bf,
  smoke = 0x0d1520;
const wheelbase = 2.02,
  tyreRadius = 0.32,
  trackWidth = 1.51;
const plates = new Map();
function plate(text) {
  if (!plates.has(text))
    plates.set(
      text,
      texture(256, 76, (c, w, h) => {
        c.fillStyle = '#14161d';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#c5c4be';
        c.lineWidth = 4;
        c.strokeRect(3, 3, w - 6, h - 6);
        c.fillStyle = '#fff2cc';
        c.textAlign = 'center';
        c.font = 'bold 61px Arial';
        c.fillText(text, w / 2, 59, w - 48);
        for (const x of [14, w - 14]) {
          c.beginPath();
          c.arc(x, 36, 4, 0, tau);
          c.fill();
        }
      }),
    );
  return plates.get(text);
}

// Longitudinal sections of an original two-door coupe, in metres. Each row
// controls the shoulder width, belt line, crown, roof width and sill.
const sections = [
  [-1.77, 0.765, 0.407, 0.478, 0.602, 0.145],
  [-1.69, 0.819, 0.479, 0.547, 0.612, 0.125],
  [-1.49, 0.867, 0.618, 0.615, 0.622, 0.118],
  [-1.29, 0.894, 0.694, 0.65, 0.64, 0.128],
  [-1.02, 0.903, 0.747, 0.704, 0.656, 0.13],
  [-0.76, 0.873, 0.732, 0.737, 0.66, 0.13],
  [-0.59, 0.847, 0.714, 0.822, 0.645, 0.13],
  [-0.25, 0.831, 0.718, 1.064, 0.593, 0.128],
  [-0.075, 0.83, 0.728, 1.119, 0.58, 0.127],
  [0.29, 0.844, 0.756, 1.142, 0.569, 0.127],
  [0.508, 0.869, 0.78, 1.112, 0.565, 0.13],
  [0.814, 0.901, 0.814, 0.994, 0.581, 0.136],
  [1.135, 0.919, 0.855, 0.859, 0.608, 0.152],
  [1.3, 0.915, 0.839, 0.817, 0.626, 0.152],
  [1.52, 0.888, 0.814, 0.815, 0.644, 0.187],
  [1.667, 0.848, 0.78, 0.797, 0.657, 0.196],
  [1.727, 0.793, 0.735, 0.756, 0.664, 0.208],
];
function section(z, k) {
  let i = 1;
  while (i < sections.length - 1 && z > sections[i][0]) i++;
  const b = sections[i - 1],
    c = sections[i],
    a = sections[Math.max(0, i - 2)],
    d = sections[Math.min(i + 1, sections.length - 1)];
  const h = c[0] - b[0],
    t = clamp((z - b[0]) / h, 0, 1);
  const s0 = (c[k] - a[k]) / (c[0] - a[0]),
    s1 = (d[k] - b[k]) / (d[0] - b[0]);
  return mix(b[k], c[k], t * t * (3 - 2 * t)) + h * t * (1 - t) * ((1 - t) * s0 - t * s1);
}
const cut = (z) => Math.abs(Math.abs(z) - wheelbase / 2);
function opening(z) {
  const r = cut(z);
  if (r > 0.387) return section(z, 5);
  return tyreRadius + Math.sqrt(0.387 ** 2 - r * r);
}
function flank(z, t, s) {
  const y = mix(opening(z), section(z, 2), t);
  const flare = bell(cut(z), 0.42);
  return [
    s *
      (section(z, 1) +
        0.022 * Math.sin(t * pi) -
        0.057 * (1 - t) ** 3 +
        0.024 * flare * (1 - t) -
        0.019 * bell(y - 0.425, 0.119)),
    y,
    z,
  ];
}
function top(x, z) {
  const u = Math.abs(x),
    a = section(z, 4),
    edge = section(z, 1),
    upper = section(z, 3),
    lower = section(z, 2);
  const k = clamp((u - a) / (edge - a), 0, 1);
  const cabin = upper - lower > 0.105;
  const y =
    u < a
      ? upper - 0.044 * (u / a) ** 2
      : mix(upper - 0.044, lower, cabin ? 0.68 * k + 0.32 * k * k : k) + Math.sin(k * pi) * 0.029;
  return [x, y, z];
}

function* paintBody(g, paint, accent) {
  // Side panels stop at the wheel wells. Raised arch lips cast shadows on the tyres.
  for (const s of sides) {
    yield;
    const cuts = [-1.77, -1.397, -0.623, 0.623, 1.397, 1.727];
    for (let k = 0; k < cuts.length - 1; k++) {
      const arch = k === 1 || k === 3;
      patch(
        g,
        paint,
        'paint',
        arch ? 24 : 13,
        7,
        (u, v) => {
          const z = mix(cuts[k], cuts[k + 1], arch ? 0.5 - 0.5 * Math.cos(u * pi) : u);
          return flank(z, v, s);
        },
        s > 0,
      );
    }
    for (const z of [-wheelbase / 2, wheelbase / 2]) {
      const point = (a, r, x) => [s * x, tyreRadius + r * Math.sin(a), z + r * Math.cos(a)];
      const width = (a) => section(z + 0.385 * Math.cos(a), 1) + 0.012;
      patch(g, ink, 'wood', 28, 1, (u, v) => point(pi * u, 0.385, mix(0.48, width(pi * u), v)), s > 0);
      patch(
        g,
        carbon,
        'wood',
        28,
        3,
        (u, v) => point(pi * u, 0.361 + v * 0.038, width(pi * u) + Math.sin(pi * v) * 0.013),
        s < 0,
      );
      for (const d of sides) {
        const flankZ = z + d * 0.386;
        block(g, carbon, width(d > 0 ? 0 : pi) * s, 0.224, flankZ, 0.035, 0.197, 0.024);
      }
    }
    // Full-length contoured side sills, panel shut lines and door handles.
    patch(
      g,
      carbon,
      'metal',
      22,
      3,
      (u, v) => {
        const z = mix(-0.64, 0.64, u);
        return [s * (section(z, 1) - 0.012 + 0.066 * Math.sin(v * pi)), 0.09 + 0.105 * v + 0.048 * u ** 4, z];
      },
      s > 0,
    );
    spline(
      g,
      accent,
      'paint',
      [
        [-0.62, 0.15],
        [-0.19, 0.13],
        [0.41, 0.145],
        [0.61, 0.19],
      ].map(([z, y]) => [s * (section(z, 1) + 0.047), y, z]),
      0.009,
    );
    const edge = (z, t) => {
      const [x, y] = flank(z, t, s);
      return [x + s * 0.002, y, z];
    };
    spline(
      g,
      0x291d24,
      'wood',
      [
        edge(-0.568, 0.99),
        edge(-0.52, 0.61),
        edge(-0.485, 0.164),
        edge(-0.37, 0.094),
        edge(0.226, 0.09),
        edge(0.475, 0.22),
        edge(0.564, 0.58),
        edge(0.577, 0.995),
      ],
      0.005,
      26,
      4,
    );
    bar(g, carbon, edge(0.29, 0.808), edge(0.44, 0.804), 0.012, 0.012, 'metal');
    for (let i = 0; i < 3; i++)
      bar(g, ink, edge(-0.56 + i * 0.058, 0.35), edge(-0.491 + i * 0.058, 0.63), 0.015, 0.006);
  }
  // Seamless upper shell, raked glass inset into the pillars and body-coloured roof.
  const spans = [-1.77, -0.763, -0.09, 0.498, 1.23, 1.727];
  yield;
  for (let i = 0; i < spans.length - 1; i++) {
    const glass = i === 1 || i === 3;
    const pos = (u, v) => {
      const z = mix(spans[i], spans[i + 1], v);
      const extent = section(z, 4) - 0.038;
      return top((u * 2 - 1) * extent, z);
    };
    patch(g, glass ? smoke : paint, glass ? 'window' : 'paint', 22, 14, pos, true);
    if (glass) {
      for (const u of [0, 1]) {
        spline(
          g,
          ink,
          'wood',
          Array.from({ length: 9 }, (_, j) => pos(u, j / 8)),
          0.013,
        );
        spline(
          g,
          ink,
          'wood',
          Array.from({ length: 9 }, (_, j) => pos(j / 8, u)),
          0.012,
        );
      }
      if (i === 3)
        for (let j = 1; j <= 9; j++) {
          const points = Array.from({ length: 7 }, (_, k) => pos(0.023 + (0.954 * k) / 6, j / 10));
          spline(g, 0x36434c, 'metal', points, 0.002, 9, 3);
        }
    } else {
      for (const s of sides) {
        for (const [start, w] of [
          [0.016, 0.103],
          [0.139, 0.013],
        ]) {
          patch(
            g,
            accent,
            'paint',
            2,
            18,
            (u, v) => {
              const q = top(s * (start + u * w), mix(spans[i], spans[i + 1], v));
              q[1] += 0.004;
              return q;
            },
            s > 0,
          );
        }
      }
    }
    for (const s of sides)
      patch(
        g,
        paint,
        'paint',
        10,
        22,
        (u, v) => {
          const z = mix(spans[i], spans[i + 1], v);
          return top(s * mix(section(z, 4) - 0.038, section(z, 1), u), z);
        },
        s > 0,
      );
  }
  for (const s of sides) {
    yield;
    function windowPos(u, v) {
      const z = mix(-0.604 + 0.539 * v, 0.913 - 0.48 * v, u);
      const side = mix(0.825, 0.102, v);
      const point = top(s * mix(section(z, 4), section(z, 1), side), z);
      point[0] += s * 0.013;
      point[1] += 0.013;
      return point;
    }
    patch(g, 0x09131f, 'window', 26, 10, windowPos, s > 0);
    for (const k of [0, 1]) {
      spline(
        g,
        ink,
        'wood',
        Array.from({ length: 12 }, (_, j) => windowPos(k, j / 11)),
        0.012,
      );
      spline(
        g,
        ink,
        'wood',
        Array.from({ length: 15 }, (_, j) => windowPos(j / 14, k)),
        0.012,
      );
    }
    spline(
      g,
      ink,
      'wood',
      Array.from({ length: 6 }, (_, j) => windowPos(0.707, j / 5)),
      0.027,
    );
    bar(g, carbon, [s * 0.77, 0.772, -0.415], [s * 0.931, 0.841, -0.429], 0.027, 0.031);
    ball(g, paint, s * 0.963, 0.849, -0.448, 0.114, 0.053, 0.066, 'paint');
    ball(g, smoke, s * 0.963, 0.847, -0.407, 0.101, 0.045, 0.019, 'window');
    // Front wheel arch vents inset into the hood.
    for (let i = 0; i < 4; i++) {
      const z = -1.173 + i * 0.054;
      spline(
        g,
        ink,
        'wood',
        Array.from({ length: 4 }, (_, j) => {
          const q = top(s * (0.391 + j * 0.05), z);
          q[1] += 0.006;
          return q;
        }),
        0.011,
        5,
        4,
      );
    }
  }
  for (const front of [true, false]) {
    const z = front ? -1.77 : 1.727;
    patch(
      g,
      paint,
      'paint',
      34,
      7,
      (u, v) => {
        const x = (2 * u - 1) * section(z, 1);
        return [x, mix(section(z, 5), top(x, z)[1], v), z + (front ? -1 : 1) * 0.024 * Math.sin(pi * v)];
      },
      front,
    );
  }
  block(g, ink, 0, 0.212, 0, 1.305, 0.172, 3.291);
}

function fascia(g, paint, label = 'NOVA') {
  // Continuous curved blackout panels. Each set of lamps has an outer lens,
  // dark reveal and a thin hotter core.
  const rear = (x, y, d = 0) => [x, y, 1.763 - 0.021 * (x / 0.8) ** 4 + d];
  const front = (x, y, d = 0) => [x, y, -1.805 + 0.02 * (x / 0.8) ** 4 - d];
  for (const [at, back] of [
    [rear, true],
    [front, false],
  ]) {
    const h = back ? 0.524 : 0.33;
    patch(
      g,
      ink,
      'window',
      28,
      5,
      (u, v) => {
        const x = 1.552 * (u - 0.5);
        return at(
          x,
          h + 0.164 * v + 0.037 * x * x - 0.044 * (1 - v) * Math.abs(x) ** 6,
          0.008 * Math.sin(v * pi),
        );
      },
      !back,
    );
    patch(
      g,
      carbon,
      'wood',
      28,
      4,
      (u, v) => {
        const x = (u - 0.5) * 1.594;
        return at(x, 0.162 + v * (back ? 0.191 : 0.139) + 0.072 * Math.abs(x) ** 2, 0.02 * (1 - v));
      },
      !back,
    );
    patch(
      g,
      carbon,
      'metal',
      28,
      3,
      (u, v) => {
        const x = (2 * u - 1) * 0.831;
        return at(x, 0.124 + 0.043 * Math.abs(x) + v * 0.04, 0.082 * Math.sin(v * pi));
      },
      !back,
    );
    for (let i = -5; i <= 5; i++) {
      const x = i * 0.132;
      block(g, ink, x, back ? 0.236 : 0.226, back ? 1.776 : -1.808, 0.016, back ? 0.151 : 0.097, 0.061);
    }
  }
  for (const s of sides) {
    const lens = (x, y, d) => rear(x * s, y, d);
    const strip = (pts, col, r, depth) =>
      spline(
        g,
        col,
        'light',
        pts.map(([x, y]) => lens(x, y, depth)),
        r,
        17,
        7,
      );
    const path = [
      [0.072, 0.609],
      [0.342, 0.611],
      [0.593, 0.625],
      [0.742, 0.645],
      [0.68, 0.57],
      [0.555, 0.562],
    ];
    strip(path, 0xc70711, 0.023, 0.012);
    strip(path, 0xff5536, 0.01, 0.032);
    for (let i = 0; i < 5; i++) {
      const x = 0.42 + i * 0.055;
      bar(g, 0xff1a11, lens(x, 0.579, 0.016), lens(x + 0.018, 0.6, 0.016), 0.009, 0.008, 'light', 5);
    }
    spline(
      g,
      0xdfefff,
      'light',
      [
        [0.324, 0.459],
        [0.551, 0.461],
        [0.731, 0.436],
        [0.668, 0.373],
      ].map(([x, y]) => front(s * x, y, 0.023)),
      0.016,
      12,
    );
    for (let i = 0; i < 3; i++) {
      ball(g, 0xffffff, s * (0.494 + i * 0.068), 0.411, -1.81, 0.024, 0.024, 0.018, 'light');
    }
    const pipeX = 0.575 * s;
    for (const d of [-1, 1]) {
      const x = pipeX + d * 0.061;
      post(g, aluminium, x, 0.259, 1.76, 0.059, 0.058, 0.18, 20, 'metal').rotation.x = pi / 2;
      post(g, 0x04050a, x, 0.259, 1.853, 0.047, 0.048, 0.008, 20).rotation.x = pi / 2;
    }
    bar(g, 0xe62025, [0.586 * s, 0.436, 1.77], [s * 0.734, 0.447, 1.76], 0.012, 0.016, 'light');
    // Gooseneck rear spoiler mounts leave the rear window unobstructed.
    spline(
      g,
      ink,
      'metal',
      [
        [s * 0.579, 0.808, 1.392],
        [s * 0.58, 0.893, 1.45],
        [s * 0.58, 0.978, 1.596],
      ],
      0.025,
    );
    patch(
      g,
      ink,
      'metal',
      4,
      4,
      (u, v) => [s * 0.889, 0.925 + v * 0.123 + 0.03 * u, 1.421 + u * 0.328],
      s > 0,
    );
  }
  patch(
    g,
    0x171d29,
    'metal',
    24,
    5,
    (u, v) => {
      const x = (2 * u - 1) * 0.899;
      return [
        x,
        0.973 + 0.026 * x * x - 0.02 * Math.sin(v * pi) + 0.024 * v,
        1.478 + 0.229 * v - 0.031 * x * x,
      ];
    },
    true,
  );
  spline(
    g,
    carbon,
    'metal',
    [
      [-0.89, 1.013, 1.682],
      [0, 0.998, 1.707],
      [0.89, 1.013, 1.682],
    ],
    0.012,
  );
  block(g, 0x300610, 0, 0.676, 1.754, 0.354, 0.022, 0.036);
  block(g, ink, 0, 0.44, 1.76, 0.402, 0.136, 0.031);
  decal(g, plate(label.toUpperCase()), 0, 0.44, 1.779, 0.372, 0.113);
  for (const s of sides)
    bar(g, aluminium, [s * 0.051, 0.636, 1.795], [0, 0.594, 1.799], 0.013, 0.007, 'metal');
}
// The open roadster has a lowered cockpit, rolled fenders and a rounded
// bonnet. Use the same wheel track and axle locations as the other car.
function* roadster(g, paint, cream, ghost, carpool, doors) {
  const chrome = 0xe3cfb0,
    leather = 0x672d1f,
    brass = 0xffb857;
  const width = (z) => 0.792 + 0.109 * bell(cut(z), 0.464) - 0.101 * bell(Math.abs(z) - 1.814, 0.272);
  const belt = (z) =>
    0.673 + 0.061 * Math.tanh(-z * 4) + 0.237 * bell(cut(z), 0.404) + 0.08 * bell(z - 1.459, 0.43);
  const cap = (z) =>
    0.81 + 0.064 * bell(z + 1, 0.56) - 0.148 * bell(z + 1.715, 0.211) - 0.124 * bell(z - 1.73, 0.251);
  const tail = carpool ? 1.211 : 0.654;
  const edge = (z) => 0.542 + 0.045 * bell(z, 0.498) + (carpool ? 0.112 * bell(z - 0.77, 0.77) : 0);
  const body = (z, v, s) => {
    const r = cut(z);
    const low = r > 0.387 ? mix(section(z, 5), tyreRadius, Math.max(0, 1 - (r - 0.387) * 28)) : opening(z);
    const y = mix(low, belt(z), v);
    const t = bell(y - 0.442, 0.25) * (1 - v);
    return [
      s * (width(z) + 0.031 * Math.sin(v * pi) - 0.044 * (1 - v) ** 4 + 0.008 * t - 0.046 * v ** 8),
      y,
      z,
    ];
  };
  const top = (x, z) => {
    const t = clamp((Math.abs(x) - edge(z)) / (width(z) - 0.046 - edge(z)), 0, 1);
    const y = cap(z) - 0.064 * (x / 0.61) ** 2;
    return [x, mix(y, belt(z), t) + 0.065 * Math.sin(pi * t), z];
  };
  // Only the player's roadster has hinged panels. Split every surface at
  // the same two stations so the trim, lining and paint travel together.
  const hingeZ = -0.515,
    latchZ = 0.525;
  const sections = (a, b, panel) =>
    panel
      ? [
          [a, hingeZ, g],
          [hingeZ, latchZ, panel],
          [latchZ, b, g],
        ]
      : [[a, b, g]];
  for (const s of sides) {
    yield;
    const pivot = doors ? group(g, s * 0.82, 0, hingeZ) : null;
    const panel = pivot ? group(pivot, -s * 0.82, 0, -hingeZ) : null;
    if (panel) doors[s] = { pivot, panel };
    const skin = (z, v) => {
      if (v <= 0.5) return body(z, 2 * v, s);
      const t = 2 * v - 1;
      const q = top(s * mix(width(z) - 0.046, edge(z), t), z);
      const at = clamp((z + 0.597) / (tail + 0.597), 0, 1);
      q[1] -= 0.171 * Math.sin(at * pi) ** 1.6 * t;
      return q;
    };
    for (const [a, b, parent] of sections(-1.77, 1.727, panel))
      patch(
        parent,
        paint,
        'paint',
        Math.round((144 * (b - a)) / 3.497),
        24,
        (u, v) => skin(mix(a, b, u), v),
        s > 0,
      );
    if (panel) {
      // Return the outer skin into a leather door card. End caps on the
      // body close both jambs when the door is viewed from inside.
      for (const z of [hingeZ, latchZ]) {
        const line = (v) => skin(z, v);
        const atFront = z === hingeZ;
        const rim = line(1);
        for (const part of [panel, g]) {
          patch(
            part,
            part === panel ? paint : carbon,
            'paint',
            2,
            24,
            (u, v) => {
              const [x, y] = line(v);
              return [
                mix(x, rim[0], u),
                mix(y, mix(0.193, rim[1], v), u),
                z + (part === g ? (atFront ? -0.006 : 0.006) : 0),
              ];
            },
            (part === g) !== (atFront === s > 0),
          );
        }
        spline(
          panel,
          ink,
          'wood',
          Array.from({ length: 17 }, (_, i) => line(i / 16)),
          0.009,
          19,
          5,
        );
      }
      const inner = s * 0.558;
      rounded(panel, 0x8d4329, inner, 0.368, 0.013, 0.073, 0.225, 0.857, 0.034);
      bar(
        panel,
        chrome,
        [inner - s * 0.05, 0.406, -0.295],
        [inner - s * 0.065, 0.418, -0.037],
        0.024,
        0.024,
        'metal',
      );
      rounded(panel, brass, s * 0.7, 0.435, latchZ, 0.09, 0.08, 0.021, 0.011, 'metal');
      // The rear rider can pull the trailing edge shut from their seat.
      for (const z of [0.302, 0.485])
        bar(panel, brass, [inner, 0.518, z], [s * 0.49, 0.623, z], 0.026, 0.018, 'metal');
      bar(panel, leather, [s * 0.49, 0.623, 0.302], [s * 0.49, 0.623, 0.485], 0.029);
      post(g, brass, s * 0.8, 0.421, hingeZ, 0.032, 0.032, 0.345, 10, 'metal');
      block(g, leather, s * 0.596, 0.176, 0.005, 0.403, 0.059, 1.086);
    }
    for (const z of [-wheelbase * 0.5, wheelbase * 0.5]) {
      const arch = (u, r, d) => {
        const a = pi * u,
          along = z + r * Math.cos(a);
        return [s * (width(along) + d), tyreRadius + Math.sin(a) * r, along];
      };
      patch(g, carbon, 'wood', 28, 1, (u, v) => arch(u, 0.386, mix(-0.38, 0.056, v)), s > 0);
      patch(
        g,
        paint,
        'paint',
        32,
        6,
        (u, v) => arch(u, 0.372 + v * 0.074, 0.038 + 0.033 * Math.sin(v * pi)),
        s < 0,
      );
      spline(
        g,
        paint,
        'paint',
        Array.from({ length: 22 }, (_, k) => arch(k / 21, 0.434, 0.048)),
        0.024,
        27,
      );
      for (let i = 1; i <= 5; i++) {
        const [x, y, l] = arch(i / 6, 0.412, 0.075);
        post(g, brass, x, y, l, 0.014, 0.014, 0.018, 8, 'metal').rotation.z = pi / 2;
      }
      for (const dir of sides) {
        const along = z + dir * 0.385;
        rounded(g, paint, s * (width(along) + 0.031), 0.249, along, 0.083, 0.21, 0.071, 0.031, 'paint');
      }
    }
    // Sweep two hand-painted cream pinstripes along the door.
    for (const [offset, h] of [
      [0, 0.199],
      [-0.074, 0.032],
    ]) {
      for (const [a, b, parent] of sections(-0.64, 0.635, panel))
        patch(
          parent,
          cream,
          'paint',
          Math.max(3, Math.round((32 * (b - a)) / 1.275)),
          4,
          (u, v) => {
            const z = mix(a, b, u);
            const [x, y] = body(z, 0.48 + 0.115 * Math.cos((pi * (z + 0.64)) / 1.275) + offset + v * h, s);
            return [x + s * 0.005, y, z];
          },
          s > 0,
        );
    }
    const seam = [
      [-0.534, 1],
      [-0.506, 0.554],
      [-0.46, 0.198],
      [-0.39, 0.098],
      [0.339, 0.104],
      [0.438, 0.23],
      [0.524, 0.992],
    ];
    if (!panel)
      spline(
        g,
        0x381621,
        'wood',
        seam.map(([z, v]) => {
          const [x, y] = body(z, v, s);
          return [x + s * 0.008, y, z];
        }),
        0.005,
        23,
        4,
      );
    for (let i = 0; i < 4; i++) {
      const z = -0.591 + 0.062 * i;
      const vent = [0.756, 0.865, 0.927].map((v) => {
        const along = z + 0.16 * (v - 0.9);
        const [x, y] = body(along, v, s);
        return [x + s * 0.009, y, along];
      });
      spline(panel && z > hingeZ ? panel : g, ink, 'wood', vent, 0.011, 5, 6);
    }
    const pipe = s * 0.824;
    bar(g, chrome, [pipe, 0.152, -0.631], [pipe, 0.152, 0.631], 0.064, 0.062, 'metal', 16);
    rounded(g, 0xbb8966, pipe + s * 0.061, 0.143, 0.066, 0.052, 0.109, 0.948, 0.024, 'metal');
    for (let k = 0; k < 6; k++)
      post(g, ink, pipe + s * 0.091, 0.145, -0.256 + 0.13 * k, 0.024, 0.023, 0.007, 9).rotation.z = pi * 0.5;
    if (panel) {
      rounded(panel, 0x571c18, s * 0.837, 0.515, 0.331, 0.025, 0.077, 0.242, 0.012);
      for (const z of [0.231, 0.429])
        bar(panel, brass, [s * 0.817, 0.523, z], [s * 0.882, 0.532, z], 0.022, 0.019, 'metal');
      bar(panel, chrome, [s * 0.88, 0.532, 0.231], [s * 0.88, 0.532, 0.429], 0.022, 0.022, 'metal');
    } else bar(g, chrome, [s * 0.832, 0.537, 0.337], [s * 0.853, 0.572, 0.476], 0.018, 0.018, 'metal');
  }
  // Deck surrounds a real opening into the leather-lined cabin.
  yield;
  for (const [a, b, cabin] of [
    [-1.77, -0.597, false],
    [-0.597, tail, true],
    [tail, 1.727, false],
  ]) {
    yield;
    if (!cabin) {
      patch(
        g,
        paint,
        'paint',
        28,
        24,
        (u, v) => {
          const z = mix(a, b, v);
          return top((2 * u - 1) * edge(z), z);
        },
        true,
      );
      for (const s of sides)
        for (const [x, w] of [
          [0.018, 0.077],
          [0.121, 0.01],
        ]) {
          patch(
            g,
            cream,
            'paint',
            2,
            22,
            (u, v) => {
              const q = top(s * (x + u * w), mix(a, b, v));
              q[1] += 0.003;
              return q;
            },
            s > 0,
          );
        }
    }
    for (const s of sides) {
      if (cabin) {
        const rim = (v) => {
          const z = mix(a, b, v);
          const q = top(s * edge(z), z);
          q[1] -= 0.171 * Math.sin(v * pi) ** 1.6;
          return q;
        };
        const panel = doors?.[s].panel;
        for (const [lo, hi, parent] of sections(a, b, panel)) {
          const segments = Math.max(3, Math.round((22 * (hi - lo)) / (b - a)));
          const line = (v) => rim((mix(lo, hi, v) - a) / (b - a));
          spline(
            parent,
            chrome,
            'metal',
            Array.from({ length: segments + 1 }, (_, k) => line(k / segments)),
            0.017,
            segments,
          );
          patch(
            parent,
            leather,
            'wood',
            2,
            segments,
            (u, v) => {
              const q = line(v);
              q[1] = mix(q[1], panel ? 0.193 : q[1] - 0.397, u);
              return q;
            },
            s < 0,
          );
        }
        if (panel) bake(panel);
      }
    }
  }
  for (const front of [true, false]) {
    yield;
    const z = front ? -1.77 : 1.727,
      sgn = front ? -1 : 1;
    patch(
      g,
      paint,
      'paint',
      48,
      12,
      (u, v) => {
        const r = 2 * u - 1,
          x = r * body(z, v, 1)[0];
        return [
          x,
          mix(section(z, 5), top(r * (width(z) - 0.046), z)[1], v),
          z + sgn * 0.071 * Math.sin(pi * v) * (1 - r ** 6),
        ];
      },
      front,
    );
    spline(
      g,
      chrome,
      'metal',
      [
        [-0.828, 0.258, z - sgn * 0.139],
        [-0.761, 0.258, z + sgn * 0.072],
        [0, 0.258, z + sgn * 0.126],
        [0.761, 0.258, z + sgn * 0.072],
        [0.828, 0.258, z - sgn * 0.139],
      ],
      0.051,
      28,
      9,
    );
  }
  block(g, ink, 0, 0.219, 0, 1.256, 0.163, 3.291);
  yield;
  // Headlight buckets, chrome rings and glass elements.
  rounded(g, ink, 0, 0.432, -1.824, 0.704, 0.289, 0.084, 0.039);
  for (let i = -6; i <= 6; i++)
    bar(g, chrome, [i * 0.05, 0.317, -1.869], [i * 0.05, 0.55, -1.869], 0.008, 0.008, 'metal', 6);
  for (const s of sides) {
    for (const k of [0, 1]) {
      const x = s * (0.581 - 0.075 * k),
        y = 0.635 - k * 0.242,
        z = -1.705 - 0.124 * k,
        r = 0.14 - k * 0.058;
      ball(g, 0x876040, x, y, z, r * 1.091, r * 1.091, 0.163, 'metal');
      ring(g, chrome, x, y, z - 0.091, r * 0.94, 0.021, 'metal');
      ball(g, 0xffc363, x, y, z - 0.092, r * 0.86, r * 0.86, 0.089, 'light');
      ball(g, 0xfff4af, x, y, z - 0.139, r * 0.595, r * 0.595, 0.045, 'light');
      glow(g, x, y, z - 0.19, 0xffc658, 0.518, 0.46);
    }
    const x = s * 0.538;
    ring(g, chrome, x, 0.514, 1.799, 0.126, 0.024, 'metal');
    ball(g, 0xa50405, x, 0.514, 1.797, 0.131, 0.131, 0.06, 'paint');
    ring(g, 0xff3d19, x, 0.514, 1.833, 0.087, 0.018, 'light');
    ball(g, 0xff902a, x, 0.514, 1.846, 0.048, 0.048, 0.023, 'light');
    for (const d of sides) {
      const y = s * 0.575 + 0.061 * d;
      post(g, chrome, y, 0.192, 1.841, 0.058, 0.058, 0.162, 16, 'metal').rotation.x = pi / 2;
      post(g, ink, y, 0.192, 1.925, 0.044, 0.044, 0.007, 16).rotation.x = pi / 2;
    }
    bar(g, 0xaa713f, [s * 0.55, 0.783, 1.174], [s * 0.55, 0.991, 1.33], 0.058, 0.044, 'metal');
  }
  rounded(g, paint, 0, 0.994, 1.353, 1.663, 0.101, 0.257, 0.044, 'paint').rotation.x = -0.082;
  for (const s of sides)
    rounded(g, cream, s * 0.614, 0.997, 1.353, 0.156, 0.106, 0.263, 0.021, 'paint').rotation.x = -0.082;
  rounded(g, chrome, 0, 0.462, 1.808, 0.489, 0.179, 0.038, 0.021, 'metal');
  decal(g, plate('MIWL'), 0, 0.462, 1.831, 0.452, 0.136);
  for (const s of sides) bar(g, brass, [s * 0.103, 0.668, 1.775], [0, 0.594, 1.794], 0.015, 0.008, 'metal');
  if (ghost) return;
  yield;
  // In the city the rear deck opens over two upholstered passenger seats.
  if (carpool)
    for (const side of sides) {
      const x = 0.319 * side;
      rounded(g, leather, x, 0.54, 0.855, 0.61, 0.194, 0.551, 0.086);
      rounded(g, leather, x, 0.804, 1.093, 0.622, 0.626, 0.152, 0.068).rotation.x = 0.14;
      rounded(g, leather, x, 1.125, 1.14, 0.405, 0.174, 0.166, 0.072);
      bar(g, chrome, [x - 0.25, 1.09, 1.169], [x + 0.25, 1.09, 1.169], 0.016, 0.016, 'metal');
      for (let j = -2; j <= 2; j++)
        rounded(
          g,
          j % 2 ? 0x75361e : 0x8b4528,
          x + j * 0.094,
          0.848,
          1.025,
          0.093,
          0.431,
          0.071,
          0.032,
        ).rotation.x = 0.14;
    }
  if (doors) {
    rounded(g, leather, 0, 0.375, 0.074, 0.865, 0.192, 0.65, 0.085);
    block(g, carbon, 0, 0.17, 0, 1.3, 0.079, 1.45);
  }
  // A stitched seat, steering wheel and wraparound windshield.
  rounded(g, leather, 0, 0.631, 0.451, 0.848, 0.654, 0.228, 0.114).rotation.x = 0.243;
  for (let j = -3; j <= 3; j++) {
    rounded(g, j % 2 ? 0x75361e : 0x8b4528, 0.109 * j, 0.672, 0.353, 0.11, 0.542, 0.119, 0.052).rotation.x =
      0.243;
  }
  rounded(g, carbon, 0, 0.555, -0.566, 1.15, 0.406, 0.192, 0.076);
  bar(g, chrome, [0, 0.592, -0.579], [0, 0.795, -0.279], 0.029, 0.036, 'metal');
  const steer = group(g, 0, 0.787, -0.279);
  steer.rotation.x = 0.522;
  ring(steer, 0x481e10, 0, 0, 0, 0.294, 0.029, 'wood');
  for (let j = 0; j < 3; j++) {
    const a = (tau * j) / 3;
    bar(steer, chrome, [0, 0, 0], [0.294 * Math.sin(a), -0.294 * Math.cos(a), 0], 0.022, 0.013, 'metal');
  }
  ball(steer, brass, 0, 0, 0, 0.062, 0.062, 0.033, 'metal');
  bake(steer);
  const glass = (u, v) => [
    (u - 0.5) * (1.207 - 0.181 * v),
    0.778 + 0.298 * v - 0.05 * (2 * u - 1) ** 2,
    -0.61 + 0.138 * v + 0.067 * (2 * u - 1) ** 2,
  ];
  drawMesh(
    g,
    surface(22, 6, glass),
    software
      ? new T.MeshBasicMaterial({
          color: 0xb1e6fe,
          transparent: true,
          opacity: 0.25,
          side: T.DoubleSide,
          forceSinglePass: true,
          depthWrite: false,
        })
      : new T.MeshStandardMaterial({
          color: 0xb1e6fe,
          transparent: true,
          opacity: 0.25,
          roughness: 0.124,
          side: T.DoubleSide,
          depthWrite: false,
        }),
    false,
    false,
  );
  for (const x of [0, 1]) {
    spline(
      g,
      chrome,
      'metal',
      Array.from({ length: 12 }, (_, j) => glass(j / 11, x)),
      0.015,
      14,
    );
    bar(g, chrome, glass(x, 0), glass(x, 1), 0.022, 0.016, 'metal');
  }
  yield;
  const driver = group(g);
  grip(driver, false);
  const pilot = yield* buildOwl(driver, true, !carpool);
  bake(driver);
  pilot.root.scale.setScalar(0.796);
  pilot.root.position.set(0, 0.371, 0.134);
  const animateDriver = (p, t, dt) => {
    steer.rotation.z = damp(steer.rotation.z, -(p.steer || 0) * 0.883, 14, dt);
    driver.visible = p.occupied !== false && !p.driverView;
    if (driver.visible) pilot.animate(p, t, dt, false);
  };
  return { animateDriver, pilot };
}

function wheel(parent, s, z, open) {
  const rack = group(parent, s * trackWidth * 0.5, tyreRadius, z),
    wheel = group(rack),
    rim = group(wheel);
  rim.rotation.y = s * pi * 0.5;
  // Rounded tread, recessed sidewall and the outer bead formed as a lathe.
  const profile = [
    [0.21, -0.13],
    [0.282, -0.127],
    [0.309, -0.115],
    [0.32, -0.09],
    [0.32, 0.09],
    [0.311, 0.114],
    [0.275, 0.13],
    [0.246, 0.135],
    [0.216, 0.128],
    [0.208, 0.108],
    [0.211, -0.13],
  ];
  for (let i = 1; i < profile.length; i++) {
    const [a, b] = profile[i - 1],
      [c, d] = profile[i];
    patch(rim, i === 5 ? 0x151719 : 0x202124, 'wood', 32, 1, (u, v) => [
      Math.cos(u * tau) * mix(a, c, v),
      Math.sin(u * tau) * mix(a, c, v),
      mix(b, d, v),
    ]);
  }
  if (software) {
    // Keep the rounded tyre, chrome rim, rotating spokes and hub.
    ring(rim, 0xe3cfb0, 0, 0, 0.129, 0.216, 0.016, 'metal', 36);
    post(rim, carbon, 0, 0, 0.095, 0.206, 0.206, 0.055, 16).rotation.x = pi / 2;
    for (let i = 0; i < 3; i++)
      block(rim, 0xabb0bd, 0, 0, 0.137, 0.403, 0.039, 0.018, 'metal').rotation.z = (pi * i) / 3;
    bake(rim);
    return { rack, wheel, s, z };
  }
  if (open)
    for (let k = 0; k < 30; k++) {
      const a = (k * tau) / 30;
      const grip = block(rim, 0x242328, Math.sin(a) * 0.315, Math.cos(a) * 0.315, 0, 0.044, 0.022, 0.225);
      grip.rotation.z = -a;
    }
  else for (const x of [-0.066, 0, 0.066]) ring(rim, 0x0c0e10, 0, 0, x, 0.318, 0.004, 'wood', 38);
  ring(rim, 0x343538, 0, 0, 0.132, 0.245, 0.003, 'wood', 34);
  ring(rim, 0xa3acba, 0, 0, 0.127, 0.21, 0.013, 'metal', 36);
  post(rim, 0x4a515b, 0, 0, 0.073, 0.178, 0.178, 0.026, 32, 'metal').rotation.x = pi / 2;
  ring(rim, 0x777d80, 0, 0, 0.089, 0.157, 0.005, 'metal', 24);
  for (let i = 0; i < 7; i++) {
    const a = (tau * i) / 7;
    for (const k of sides) {
      const b = a + k * 0.16;
      bar(
        rim,
        0xabb0bd,
        [0.044 * Math.cos(a), 0.044 * Math.sin(a), 0.136],
        [0.211 * Math.cos(b), 0.211 * Math.sin(b), 0.124],
        0.018,
        0.012,
        'metal',
        5,
      );
    }
    ball(rim, ink, 0.04 * Math.cos(a), 0.04 * Math.sin(a), 0.149, 0.008, 0.008, 0.006);
  }
  post(rim, carbon, 0, 0, 0.12, 0.055, 0.055, 0.06, 12, 'metal').rotation.x = pi / 2;
  block(rim, 0xd7852b, 0, 0, 0.153, 0.043, 0.022, 0.007);
  bake(rim);
  return { rack, wheel, s, z };
}
function jets(g, open) {
  const result = [];
  for (const s of sides) {
    const jet = group(g, s * 0.575, open ? 0.192 : 0.261, open ? 1.923 : 1.857);
    for (const d of sides) {
      const x = d * 0.061;
      bar(jet, 0x57c5ff, [x, 0, 0], [x, 0, 0.371], 0.043, 0.002, 'light');
      bar(jet, 0xe8fcff, [x, 0.007, 0.004], [x, 0.007, 0.23], 0.037, 0.002, 'light');
    }
    glow(jet, 0, 0, 0.13, 0x279eff, 0.662, 0.93);
    result.push(bake(jet, false, false));
  }
  return result;
}

export function coupe(parent, rival = false, ghost = false, label, carpool = false) {
  return buildStep(buildCoupe(parent, rival, ghost, label, carpool), true);
}
export function* buildCoupe(parent, rival = false, ghost = false, label, carpool = false) {
  const root = group(parent),
    body = group(root),
    wheels = [];
  const paint = rival ? 0x6823aa : 0xd51717,
    accent = rival ? 0xbec3ee : 0xffdfaa;
  const doors = carpool && !rival && !ghost ? {} : null;
  let pilot;
  if (rival) {
    yield* paintBody(body, paint, accent);
    yield;
    fascia(body, paint, label);
  } else pilot = yield* roadster(body, paint, accent, ghost, carpool, doors);
  yield;
  bake(body);
  for (const z of [-wheelbase / 2, wheelbase / 2]) {
    yield;
    for (const s of sides) wheels.push(wheel(root, s, z, !rival));
  }
  const exhaust = jets(body, !rival);
  const brake = group(body);
  if (rival) block(brake, 0xff2e19, 0, 0.674, 1.777, 0.339, 0.016, 0.01, 'light');
  else for (const s of sides) ball(brake, 0xff4c32, s * 0.538, 0.514, 1.857, 0.097, 0.097, 0.024, 'light');
  const tails = [];
  for (const s of sides)
    tails.push(glow(body, s * (rival ? 0.581 : 0.538), rival ? 0.607 : 0.514, 1.883, 0xff1a09, 0.52, 0.59));
  bake(brake, false, false);
  let ride = 0,
    heave = 0,
    accel = 0,
    last,
    rolled = 0,
    wasGrounded = true;
  function animate(p, t, dt) {
    pilot?.animateDriver(p, t, dt);
    const h = p.transfer;
    if (doors) {
      for (const s of sides) {
        const hinge = doors[s].pivot;
        const rider = p.passengers?.[s];
        const hand = h?.side === s ? h : rider;
        hinge.rotation.y = hand ? s * hand.open * hand.swing : 0;
      }
    }
    const speed = p.vx || 0,
      turn = p.steer || 0;
    // Keep the rebound after a full stop, even across a paused frame.
    const force = dt && last !== undefined ? clamp((speed - last) / dt / 530, -1, 1) : 0;
    last = speed;
    accel = damp(accel, force, 9, dt);
    // Keep the wheels planted. The sprung mass moves independently with
    // damped pitch, lateral load transfer and a short compression on landing.
    if (p.grounded && !wasGrounded) heave -= Math.min(1.5, (p.impact || 0) * 2);
    wasGrounded = p.grounded;
    const travel = p.grounded ? 0.003 * Math.min(1, speed / 300) * Math.sin(p.x * 0.071) : 0.032;
    for (let remaining = dt; remaining > 0; remaining -= 1 / 120) {
      const step = Math.min(remaining, 1 / 120);
      heave += ((travel - ride) * 259 - heave * 18) * step;
      ride += heave * step;
    }
    rolled = damp(rolled, turn * clamp(speed / 320, 0, 1), 7, dt);
    const load = h && !p.reduced ? bell(h.seatTime - 0.659, 0.087) : 0;
    let rear = 0,
      lean = 0;
    if (p.passengers && !p.reduced)
      for (const r of p.passengers.riders) {
        const weight = bell(r.u - 0.72, 0.078);
        rear += weight;
        lean += r.side * weight;
      }
    body.position.y = clamp(ride, -0.05, 0.042) - 0.026 * load - 0.014 * rear;
    body.rotation.z = (p.reduced ? 0.022 : 0.055) * rolled - 0.038 * load * (h?.side || 0) - 0.025 * lean;
    body.rotation.x = (p.reduced ? 0.019 : 0.043) * accel - (p.grounded ? 0 : 0.009) + 0.012 * rear;
    for (const { wheel, rack, s, z } of wheels) {
      rack.rotation.y = z < 0 ? -turn * 0.236 : 0;
      wheel.rotation.x = (-p.wheel * (11 / 32)) / tyreRadius + s * rolled * 0.053;
    }
    const braking = p.braking || force < -0.79;
    brake.visible = braking;
    for (const flare of tails) flare.scale.setScalar(braking ? 0.867 : 0.435);
    for (const jet of exhaust) {
      jet.visible = !!(p.turbo || p.flash);
      jet.scale.z = 0.93 + Math.sin(t * 32) * 0.21 + Math.sin(t * 53) * 0.112;
    }
  }
  return { root, animate, chassis: body, wheels, doors, pilot: pilot?.pilot };
}
