import { T, group, block, rounded, ring, ball, post, bar, bake, pi, tau, skin, angleTo } from './mesh.mjs';
import { bell, patch, spline, mix } from './surface.mjs';
import { wingGrip } from './grip.mjs';

const ink = 0x142c3a,
  red = 0xd63622,
  jade = 0x0f6e70,
  gold = 0xffb643,
  milk = 0xffefc9,
  silver = 0xc6dfe4;
const smooth = T.MathUtils.smoothstep;
const nozzle = 0.121,
  spout = 0.232,
  tray = 1.222;

// The dial follows pressure in the group head, with a brief overshoot
// before the valve opens. Only the needle and lever move on the machine.
function gauge(g) {
  const x = -0.17,
    y = 1.993;
  post(g, ink, x, y, 0.366, 0.187, 0.187, 0.099, 42).rotation.x = pi / 2;
  ring(g, gold, x, y, 0.416, 0.166, 0.019, 'metal', 42);
  post(g, milk, x, y, 0.416, 0.156, 0.156, 0.019, 42, 'light').rotation.x = pi / 2;
  for (let i = -6; i <= 6; i++) {
    const a = i * 0.332;
    block(
      g,
      i > 3 ? red : ink,
      x + Math.sin(a) * 0.12,
      y + Math.cos(a) * 0.12,
      0.429,
      i > 3 ? 0.027 : 0.013,
      i % 2 ? 0.021 : 0.038,
      0.007,
      'light',
    ).rotation.z = -a;
  }
  const hand = group(g, x, y, 0.442);
  bar(hand, red, [0, -0.034, 0], [0, 0.124, 0], 0.016, 0.006, 'light');
  ball(hand, ink, 0, 0, 0.006, 0.025, 0.025, 0.013, 'light');
  bake(hand, false);
  return hand;
}

function machine(g) {
  // Rounded enamel, two brass pinstripes and a slotted chrome tray.
  rounded(g, jade, -0.17, 1.632, -0.136, 1.462, 0.977, 0.352, 0.103, 'paint');
  rounded(g, ink, -0.17, 1.516, 0.042, 1.239, 0.635, 0.057, 0.032);
  for (let n = 0; n < 13; n++)
    block(g, 0x325264, -0.695 + n * 0.089, 1.477, 0.076, 0.032, 0.439, 0.016, 'metal');
  rounded(g, ink, -0.17, 1.167, 0.026, 1.48, 0.081, 0.814, 0.039);
  rounded(g, silver, -0.17, 1.201, 0.056, 1.414, 0.041, 0.725, 0.018, 'metal');
  for (let n = 0; n < 16; n++) block(g, ink, -0.762 + n * 0.079, tray, 0.226, 0.04, 0.006, 0.293);
  rounded(g, red, -0.17, 1.991, 0.021, 1.534, 0.375, 0.703, 0.097, 'paint');
  for (const y of [1.874, 2.102]) {
    rounded(g, gold, -0.17, y, 0.018, 1.542, 0.027, 0.72, 0.014, 'metal');
  }
  for (let i = 0; i < 5; i++) {
    block(g, ink, 0.599, 1.984, 0.2 - 0.092 * i, 0.009, 0.138, 0.037);
  }
  for (const [x, color] of [
    [-0.675, gold],
    [-0.488, milk],
    [0.157, 0x70ffcb],
    [0.363, gold],
  ]) {
    ring(g, ink, x, 1.987, 0.382, 0.061, 0.014, 'metal', 20);
    ball(g, color, x, 1.987, 0.379, 0.052, 0.052, 0.034, 'light');
  }
  const hand = gauge(g);
  // Group head, filter handle, milk wand and lever with an enamel knob.
  post(g, silver, nozzle, 1.769, spout, 0.121, 0.149, 0.104, 26, 'metal');
  post(g, ink, nozzle, 1.709, spout, 0.088, 0.122, 0.059, 24);
  post(g, gold, nozzle, 1.655, spout, 0.026, 0.042, 0.068, 16, 'metal');
  bar(g, silver, [nozzle, 1.751, spout], [-0.139, 1.734, 0.292], 0.024, 0.021, 'metal');
  bar(g, ink, [-0.128, 1.734, 0.292], [-0.367, 1.726, 0.342], 0.039, 0.048);
  spline(
    g,
    silver,
    'metal',
    [
      [-0.654, 1.83, 0.186],
      [-0.657, 1.636, 0.228],
      [-0.549, 1.559, 0.262],
      [-0.521, 1.369, 0.32],
    ],
    0.021,
  );
  post(g, ink, -0.527, 1.39, 0.314, 0.035, 0.028, 0.077, 12);
  const lever = group(g, -0.938, 1.857, 0.073);
  bar(lever, silver, [0, 0, 0], [0, 0.418, 0], 0.023, 0.022, 'metal');
  ball(lever, red, 0, 0.424, 0, 0.083, 0.092, 0.083, 'paint');
  ball(lever, gold, 0, 0, 0, 0.069, 0.069, 0.066, 'metal');
  bake(lever, false);
  for (let i = 0; i < 5; i++) {
    const y = 1.277 + i * 0.104;
    post(g, milk, 0.878, y, 0.046, 0.115, 0.151, 0.238, 20);
    post(g, jade, 0.878, y + 0.092, 0.046, 0.152, 0.155, 0.041, 20);
  }
  bake(g);
  return (f, calm) => {
    const pull = smooth(f, 0.012, 0.093) * (1 - smooth(f, 0.312, 0.442));
    const pressure = smooth(f, 0.022, 0.168) * (1 - smooth(f, 0.278, 0.471));
    lever.rotation.x = 0.27 + pull * 1.246 + (calm ? 0 : 0.072 * bell(f - 0.101, 0.016));
    hand.rotation.z =
      1.877 -
      3.345 * pressure -
      (calm ? 0 : 0.42 * bell(f - 0.19, 0.035) + 0.095 * pressure * Math.sin(f * 86));
  };
}

function cup(g) {
  const mug = group(g);
  // Leave the cup open. The crema rises inside the same ceramic wall
  // that the player sees when the cup tips towards the camera.
  for (const inside of [false, true]) {
    patch(
      mug,
      milk,
      'paint',
      32,
      3,
      (u, v) => {
        const radius = 0.129 + 0.024 * v - (inside ? 0.017 : 0);
        return [Math.sin(tau * u) * radius, 0.312 * v - 0.156, Math.cos(tau * u) * radius];
      },
      inside,
    );
  }
  post(mug, milk, 0, -0.148, 0, 0.128, 0.128, 0.015, 32);
  patch(mug, jade, 'paint', 32, 2, (u, v) => {
    const r = 0.14 + v * 0.013;
    return [Math.sin(tau * u) * r, 0.165 * v - 0.1, Math.cos(tau * u) * r];
  });
  for (const y of [-0.099, 0.064, 0.156]) {
    ring(
      mug,
      y === 0.156 ? milk : gold,
      0,
      y,
      0,
      y < 0 ? 0.14 : 0.152,
      y === 0.156 ? 0.013 : 0.006,
      'paint',
    ).rotation.x = pi / 2;
  }
  ring(mug, milk, 0.188, 0.008, 0, 0.085, 0.026, 'paint');
  // A split bean embossed on the front of the cup.
  for (const s of [-1, 1])
    ball(mug, gold, s * 0.024, -0.018, 0.152, 0.018, 0.052, 0.009, 'metal').rotation.z = -0.22;
  bake(mug);
  const crema = group(mug);
  post(crema, 0x75300c, 0, 0, 0, 0.139, 0.139, 0.006, 32);
  ring(crema, 0xd58639, 0, 0.005, 0, 0.114, 0.013).rotation.x = pi / 2;
  for (const s of [-1, 1])
    ball(crema, 0xffd58f, 0.023 * s, 0.005, 0, 0.034, 0.005, 0.059).rotation.y = s * 0.46;
  bake(crema, false);
  return { mug, crema };
}

// Prebuilt, tapered spirals. The two strokes rise at different speeds
// and contract as they dissipate. No particle allocation or alpha pass.
export function steam(g) {
  const curls = [-1, 1].map((s) => {
    const curl = group(g);
    patch(curl, 0xffedce, 'light', 5, 21, (u, v) => {
      const a = v * tau,
        r = 0.012 * Math.sin(v * pi) ** 0.69;
      return [
        0.042 * s + 0.039 * Math.sin(a + s) + r * Math.sin(u * tau),
        0.366 * v,
        0.023 * Math.cos(a + s) + r * Math.cos(u * tau),
      ];
    });
    return bake(curl, false);
  });
  return (time, x, y, z, amount) => {
    for (let i = 0; i < 2; i++) {
      const curl = curls[i];
      curl.visible = amount > 0.01;
      if (!curl.visible) continue;
      const u = (time * (i ? 0.96 : 1.07) + i * 0.49) % 1;
      const fade = amount * Math.sin(u * pi);
      curl.position.set(x, y + 0.19 * u, z);
      curl.rotation.y = 0.83 * Math.sin(4 * u + i);
      curl.scale.set(fade, (0.52 + 0.6 * u) * fade, fade);
    }
  };
}

// "I can hear the Wi-Fi." Three staggered arcs spring out of the tuft.
// Outline and highlights share the same geometry and stay in world space.
function reception(g) {
  const icon = group(g);
  icon.rotation.y = 0.78;
  const bands = [];
  for (let i = 0; i < 4; i++) {
    const band = group(icon);
    for (const edge of [true, false]) {
      const r = edge ? 0.055 : 0.031,
        color = edge ? ink : gold,
        z = edge ? 0 : 0.045;
      if (!i) ball(band, color, 0, 0, z, r * 1.48, r * 1.48, r, 'light');
      else {
        const radius = 0.154 * i + 0.022;
        const arc = skin(band, new T.TorusGeometry(radius, r, 6, 18, pi / 2), color, 'light');
        arc.rotation.z = pi / 4;
        arc.position.z = z;
        for (const s of [-1, 1])
          ball(band, color, s * radius * Math.SQRT1_2, radius * Math.SQRT1_2, z, r, r, r, 'light');
      }
    }
    bands.push(bake(band, false));
  }
  return (f, owl) => {
    icon.visible = f > 0.695 && f < 0.968;
    if (!icon.visible) return;
    owl.head.localToWorld(icon.position.set(0, 0, 0));
    g.worldToLocal(icon.position);
    icon.position.y += 0.599 + 0.091 * smooth(f, 0.701, 0.938);
    for (let i = 0; i < 4; i++) {
      const u = f - 0.695 - 0.023 * i;
      const size = (smooth(u, 0, 0.038) + 0.108 * bell(u - 0.046, 0.015)) * (1 - smooth(u, 0.158, 0.204));
      bands[i].visible = size > 0.01;
      bands[i].scale.setScalar(size);
    }
  };
}

export const drink = (f) => smooth(f, 0.36, 0.573) * (1 - smooth(f, 0.703, 0.924));
export const taste = (f) => bell(f - 0.597, 0.018) + 0.79 * bell(f - 0.664, 0.017);

// Use a polar reach around the owl. A straight path from tray to beak
// cuts through his glasses when he turns back to the machine.
export function placeCup(mug, pivot, beak, f, sip, swallow) {
  const slide = smooth(f, 0.337, 0.421) * (1 - smooth(f, 0.83, 0.935));
  const z = spout + 0.158 * slide;
  const tilt = 0.477 * sip + 0.131 * swallow;
  const start = Math.atan2(nozzle - pivot.x, z - pivot.z);
  const end = Math.atan2(beak.x - pivot.x, beak.z - pivot.z);
  const angle = start + angleTo(start, end) * sip;
  // Rotate the lip of the mug about the point touching the beak.
  const rimY = 0.156 * Math.cos(tilt) - 0.151 * Math.sin(tilt);
  const rimZ = 0.156 * Math.sin(tilt) + 0.151 * Math.cos(tilt);
  const radius = mix(
    Math.hypot(nozzle - pivot.x, z - pivot.z),
    Math.hypot(beak.x - pivot.x, beak.z - pivot.z) + rimZ,
    sip,
  );
  const front = pivot.z + radius * Math.cos(angle);
  const high = mix(tray + 0.156, beak.y - rimY, sip) + 0.053 * Math.sin(pi * sip);
  const edge = tray + 0.156 + 0.023 * slide + 0.128 * Math.sin(tilt);
  const height = mix(Math.max(edge, high), high, smooth(front, 0.566, 0.756));
  mug.position.set(pivot.x + radius * Math.sin(angle), height, front);
  mug.rotation.set(tilt, angleTo(pi, start) * slide + angleTo(start, end) * sip, 0, 'YXZ');
}

export function espresso(station) {
  const pump = machine(station);
  const { mug, crema } = cup(station);
  const vapor = steam(station);
  const signal = reception(station);
  const stream = group(station, nozzle, 1.625, spout);
  post(stream, 0xa34c19, 0, -0.5, 0, 0.018, 0.012, 1, 8);
  post(stream, 0xf4a851, 0.007, -0.5, 0.01, 0.005, 0.0035, 1, 6);
  bake(stream, false);
  const beak = new T.Vector3(),
    pivot = new T.Vector3();
  const hold = wingGrip();
  return (city, owl) => {
    const d = city.desk,
      calm = city.settings.reduced;
    const f = d.active && d.phase === 'coffee' ? d.progress : 0;
    const sip = drink(f);
    const gulp = calm ? 0 : taste(f);
    pump(f, calm);
    signal(calm ? 0 : f, owl);
    const fill = smooth(f, 0.117, 0.321) * (1 - smooth(f, 0.578, 0.695));
    crema.visible = fill > 0.01;
    crema.position.y = mix(-0.133, 0.141, fill);
    crema.scale.setScalar(0.84 + 0.16 * fill);
    stream.visible = f > 0.081 && f < 0.353;
    if (stream.visible) {
      const top = smooth(f, 0.318, 0.353),
        bottom = smooth(f, 0.081, 0.117);
      const length = 1.625 - (tray + 0.156 + crema.position.y);
      stream.position.y = 1.625 - top * length;
      stream.scale.y = Math.max(0.001, (bottom - top) * length);
    }
    // Pull forward clear of the spout before lifting. Reverse the same
    // arc to set the mug down on the tray, keeping the grip on the handle.
    mug.position.set(nozzle, tray + 0.156, spout);
    mug.rotation.set(0, 0, 0, 'YXZ');
    if (f > 0.337 && f < 0.935) {
      owl.head.localToWorld(beak.set(0, -0.162, 0.662));
      station.worldToLocal(beak);
      station.worldToLocal(owl.root.getWorldPosition(pivot));
      placeCup(mug, pivot, beak, f, sip, gulp);
    }
    if (f)
      hold(owl.limbs[0].lift, mug, 0.241, 0.008, smooth(f, 0.182, 0.331) * (1 - smooth(f, 0.935, 0.998)));
    vapor(
      city.time,
      mug.position.x,
      mug.position.y + 0.161,
      mug.position.z + 0.092,
      calm ? 0 : smooth(f, 0.163, 0.292) * (1 - smooth(f, 0.419, 0.542)),
    );
  };
}
