// Full round character construction. All parts use local coordinates with
// +Z pointing from the back of a character through its nose.
import {
  T,
  group,
  skin,
  ball,
  ring,
  jewel,
  bake,
  pi,
  tau,
  damp,
  clamp,
  rng,
  compact,
  software,
} from './mesh.mjs';
import { texture, surface, spline, drawMesh } from './surface.mjs';
import { blinkAt } from './acting.mjs';

export const sides = [-1, 1],
  gold = 0xffbd51,
  dark = 0x221521,
  cream = 0xffedcf;
const V = T.Vector3;
const point = (p) => new V(...p);
export const pipe = (g, c, pts, r = 0.014, finish = 'metal', n = 14) => spline(g, c, finish, pts, r, n, 6);
export const hoop = (g, c, x, y, z, r, h = 0.023, f = 'metal') =>
  ring(g, c, x, y, z, r, h, f, 44).rotateX(pi / 2);

// Sweep an oval profile down a spline, parallel-transporting its normal.
// Radius samples define the taper at each joint or feather tip.
export function form(g, c, points, radii, flat = 1, f = 'wood', steps = 14, segments = 12) {
  if (compact) {
    steps = Math.max(points.length + 1, Math.ceil(steps * 0.6));
    segments = Math.max(5, Math.ceil(segments * 0.6));
  }
  const curve = new T.CatmullRomCurve3(points.map(point));
  const frames = curve.computeFrenetFrames(steps, false);
  const centers = curve.getSpacedPoints(steps);
  const geo = surface(segments, steps + 2, (u, t) => {
    if (t === 0 || t === 1) return centers[t * steps].toArray();
    const v = clamp((t * (steps + 2) - 1) / steps, 0, 1);
    const j = Math.round(v * steps),
      k = v * (radii.length - 1),
      i = Math.min(Math.floor(k), radii.length - 2);
    const r = radii[i] + (radii[i + 1] - radii[i]) * (k - i);
    return centers[j]
      .clone()
      .addScaledVector(frames.normals[j], Math.cos(tau * u) * r)
      .addScaledVector(frames.binormals[j], Math.sin(tau * u) * r * flat)
      .toArray();
  });
  return skin(g, geo, c, f);
}
export function lathe(g, c, rows, f = 'wood', n = 40) {
  if (compact) n = Math.max(10, Math.ceil(n * 0.6));
  const geo = new T.LatheGeometry(
    rows.map(([y, r]) => new T.Vector2(r, y)),
    n,
  );
  return skin(g, geo, c, f);
}
export function velvet(g, c, rows, folds = 8, ripple = 0.04, f = 'wood', span = tau, offset = 0) {
  // Horizontal rings of a folded garment. The open side faces the chest.
  const geo = surface(54, rows.length - 1, (u, v) => {
    const [y, w, d, z = 0] = rows[Math.round(v * (rows.length - 1))],
      a = offset + span * u;
    const f = 1 + ripple * Math.cos(folds * a + v * 0.7) * (1.3 - v);
    return [w * f * Math.sin(a), y, z + d * f * Math.cos(a)];
  });
  const mesh = skin(g, geo, c, f);
  if (span < tau) {
    const inside = geo.clone(),
      ix = inside.index;
    for (let i = 0; i < ix.count; i += 3) {
      const n = ix.getX(i);
      ix.setX(i, ix.getX(i + 2));
      ix.setX(i + 2, n);
    }
    inside.computeVertexNormals();
    skin(g, inside, 0x153242, 'wood');
  }
  return mesh;
}

// Fine grain stays attached to each surface. Use different directional
// patterns on fur, felt and the pebbled chameleon skin.
const fibres = new Map();
export function pigment(kind) {
  if (fibres.has(kind)) return fibres.get(kind);
  const map = texture(384, 384, (ctx, w, h) => {
    const random = rng(46);
    ctx.fillStyle = '#dbd3cf';
    ctx.fillRect(0, 0, w, h);
    if (kind === 'scale') {
      for (let j = -1; j <= 32; j++)
        for (let i = -1; i <= 32; i++) {
          const x = 12 * i + (j % 2) * 6,
            y = 12 * j,
            r = 4 + random() * 2;
          const grad = ctx.createRadialGradient(x - 1, y - 2, 0, x, y, r);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.75, '#ddd9d8');
          grad.addColorStop(1, '#938584');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, tau);
          ctx.fill();
        }
      return;
    }
    for (let i = 0; i < 12500; i++) {
      const a = random() * (w + 44) - 22,
        b = random() * (h + 45) - 32,
        l = 5 + random() * 27;
      const drift = 7 * Math.sin((a * tau * 3) / w) + random() * 10 - 5;
      ctx.strokeStyle = i % 3 ? '#ffffff60' : '#351e1d68';
      ctx.lineWidth = 0.38 + random() * 1.3;
      ctx.beginPath();
      ctx.moveTo(a, b);
      ctx.quadraticCurveTo(a + drift, b + l * 0.4, a + drift * 0.76, b + l);
      ctx.stroke();
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  fibres.set(kind, map);
  return map;
}
export function pelt(g, c, x, y, z, w, h, d, kind = 'fur') {
  const map = pigment(kind);
  const geo = new T.SphereGeometry(1, 38, 26),
    uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 1.4);
  // Keep the painted fur, with the same lighting as Miwl on CPU renderers.
  const mat = software
    ? new T.MeshLambertMaterial({ map, color: c })
    : new T.MeshStandardMaterial({
        map,
        color: c,
        bumpMap: map,
        bumpScale: kind === 'scale' ? 0.025 : 0.018,
        roughness: 0.86,
      });
  const a = drawMesh(g, geo, mat);
  a.position.set(x, y, z);
  a.scale.set(w, h, d);
  return a;
}

// A dark raised rim, a sclera, separate amber iris, pupil, corneal
// reflections and upper lid. Eyelids close from above when blinking.
export function eyes(g, x, y, z, r, style = 'sharp') {
  const pair = group(g, 0, y, z),
    sockets = [],
    lazy = style === 'lazy',
    dog = style === 'dog';
  for (const s of sides) {
    const a = group(pair, s * x, 0, 0);
    a.rotation.y = 0.27 * s;
    a.rotation.z = (lazy ? 0.03 : dog ? 0.28 : 0.34) * s;
    a.scale.setScalar(r);
    const h = lazy ? 0.62 : dog ? 0.74 : 0.72;
    ball(a, 0x2b1323, 0, 0, 0, 1.105, h + 0.11, 0.429);
    ball(a, 0xffebc6, 0, 0, 0.066, 1.018, h, 0.411);
    const iris = -s * (lazy ? 0.241 : 0.21);
    const gaze = group(a, iris, 0, 0);
    ball(gaze, 0x4c1a11, 0, 0.025, 0.405, 0.498, h * 0.946, 0.117);
    ball(gaze, 0xfb8b16, 0, 0.009, 0.436, 0.427, h * 0.827, 0.105);
    ball(gaze, 0xffc32c, 0, -0.152, 0.484, 0.389, h * 0.535, 0.067);
    ball(gaze, 0x160c18, 0, 0.104, 0.484, 0.294, h * 0.716, 0.104);
    ball(gaze, 0xffffff, -0.139, 0.242, 0.58, 0.102, 0.118, 0.049, 'light');
    ball(gaze, 0xffebbb, 0.155, 0.05, 0.587, 0.044, 0.045, 0.017, 'light');
    bake(gaze);
    const lid = group(a);
    if (lazy) {
      ball(lid, 0x4b3540, 0, 0.467, 0.355, 1.034, 0.57, 0.386);
      pipe(
        lid,
        0x221322,
        [
          [-1, 0.025, 0.33],
          [0, 0.015, 0.649],
          [1.029, 0.025, 0.34],
        ],
        0.023,
        'wood',
      );
    } else if (!dog) {
      pipe(
        lid,
        dark,
        [
          [-0.84, 0.59, 0.22],
          [-0.12, 0.79, 0.31],
          [0.84, 0.57, 0.21],
        ],
        0.085,
        'wood',
        9,
      );
    }
    bake(lid);
    bake(a);
    sockets.push({ a, s, gaze, iris, lid, tilt: a.rotation.z });
  }
  return (t, act, surprise = 0) => {
    const wide = Math.max(surprise, act?.shock || 0);
    const doubt = Math.max(0, -(act?.mood || 0));
    const smug = act?.smug || 0,
      lean = act?.lean || 0;
    const smirk = Math.max(act?.amused || 0, 0.75 * smug, 0.56 * lean);
    const glance = act?.check || 0;
    const blink = blinkAt(t, Math.round(r * 100), act?.flinch || 0);
    for (const { a, s, gaze, iris, lid, tilt } of sockets) {
      const lift = s === -1 ? doubt + 0.68 * smug : 0.55 * (act?.gesture || 0) + 0.57 * lean;
      const height = 1 + 0.28 * wide - 0.28 * smirk - (s > 0 ? 0.31 * doubt : 0);
      a.scale.y = r * (1 - 0.958 * blink) * height * (1 - (s === 1 ? 0.29 : 0) * smug);
      a.rotation.z = tilt + s * (0.12 * doubt - 0.22 * wide);
      lid.position.y = (lazy ? 0.53 : 0.18) * wide + 0.26 * lift;
      lid.rotation.z = -s * (0.31 * lift + 0.17 * smirk);
      const side = clamp((act?.eyes || 0) - 0.43 * (act?.neck || 0), -1, 1);
      gaze.position.set(iris + 0.38 * side, -0.15 * wide + 0.09 * lift - 0.21 * glance, -0.035 * side ** 2);
      gaze.scale.set(1 - 0.24 * wide, 1 - 0.3 * wide, 1);
    }
  };
}

// Hinged opening tucked under the existing asymmetric smile or muzzle.
export function mouth(parent, y, z, width, height) {
  const lip = group(parent, 0, y, z);
  ball(lip, 0x3c1525, 0, 0, 0, width, height, width * 0.17);
  ball(lip, 0xd65f72, 0, -height * 0.48, width * 0.107, width * 0.59, height * 0.33, width * 0.083);
  bake(lip, false);
  return (open, smile = 0) => {
    const amount = clamp(open, 0, 1);
    lip.position.y = y - height * amount * 0.54;
    lip.scale.set(0.69 + 0.27 * smile + 0.21 * amount, 0.085 + amount, 1);
  };
}
export function palm(g, c, x, y, z, s, scale = 1) {
  const hand = group(g, x, y, z);
  hand.scale.setScalar(scale);
  ball(hand, c, 0, 0, 0, 0.179, 0.151, 0.16);
  for (let j = -1; j < 3; j++) {
    const dx = (j - 0.5) * 0.078;
    form(
      hand,
      c,
      [
        [dx, 0.019, 0.072],
        [dx, -0.056, 0.163],
        [dx, -0.151 + 0.023 * Math.abs(j), 0.174],
        [dx, -0.19, 0.148],
      ],
      [0.053, 0.051, 0.044, 0.001],
      1,
      'wood',
      8,
      7,
    );
  }
  ball(hand, c, -s * 0.146, -0.034, 0.092, 0.071, 0.113, 0.078).rotation.x = -0.66;
  return bake(hand);
}
export function regalia(head) {
  const crown = group(head, 0.16, 0.708, -0.153);
  crown.rotation.z = -0.212;
  lathe(
    crown,
    0xd18934,
    [
      [0, 0],
      [0, 0.287],
      [0.044, 0.34],
      [0.067, 0.335],
      [0.161, 0.332],
      [0.192, 0.353],
      [0.205, 0.32],
      [0.202, 0],
    ],
    'metal',
  );
  hoop(crown, gold, 0, 0.023, 0, 0.325, 0.026);
  for (let i = 0; i < 7; i++) {
    const p = group(crown);
    p.rotation.y = (tau * i) / 7;
    form(
      p,
      gold,
      [
        [0, 0.136, 0.306],
        [0, 0.258, 0.356],
        [0, 0.431, 0.416],
      ],
      [0.149, 0.069, 0.012],
      0.49,
      'metal',
      8,
      10,
    );
    ball(p, 0xffce62, 0, 0.418, 0.416, 0.051, 0.052, 0.051, 'metal');
    jewel(p, 0xd61039, 0, 0.148, 0.362, 0.063, 0.106, 0.04, 'paint');
    bake(p);
  }
  bake(crown);
}

export const turn = (a, b, k, dt) =>
  a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * (1 - Math.exp(-dt * k));
export function trackHead(head, yaw, t, dt, amount = 0.77) {
  head.rotation.y = damp(head.rotation.y, clamp(yaw, -amount, amount), 5, dt);
  head.rotation.z = 0.043 * Math.sin(t * 2.18);
}
export function stitch(g, pts, rad = 0.021, spacing = 0.102, col = gold) {
  const curve = new T.CatmullRomCurve3(pts.map(point));
  const count = Math.ceil(curve.getLength() / spacing);
  for (let i = 0; i <= count; i++)
    ball(g, col, ...curve.getPointAt(i / count).toArray(), rad, rad, rad, 'metal');
}

// The street poses of characters who normally sit use a hip and knee
// chain. Stride is measured by the distance walked, even while turning.
export function walkingLegs(root, suit, trim) {
  const legs = sides.map((s) => {
    const hip = group(root, s * 0.299, 1.04, 0),
      knee = group(hip, 0, -0.466, 0.023);
    ball(hip, suit, 0, -0.153, 0.022, 0.237, 0.407, 0.233);
    ball(knee, suit, 0, -0.147, -0.023, 0.164, 0.317, 0.157);
    ball(knee, 0x291c2d, 0, -0.397, 0.102, 0.194, 0.158, 0.317);
    ball(knee, 0x150f20, 0, -0.478, 0.102, 0.199, 0.072, 0.324);
    ring(knee, trim, 0, -0.312, -0.009, 0.159, 0.022, 'metal').rotation.x = pi / 2;
    bake(hip);
    bake(knee);
    return { s, hip, knee };
  });
  return ({ stride = 0, motion = 0 }) => {
    for (const { s, hip, knee } of legs) {
      const phase = stride + (s === 1 ? pi : 0);
      const bend = motion * (0.085 + 0.81 * Math.max(0, Math.cos(phase)));
      hip.rotation.x = motion * 0.53 * Math.sin(phase) - bend * 0.48;
      knee.rotation.x = bend;
    }
  };
}
