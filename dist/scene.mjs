import { FLOOR, DIVIDE } from './boss.mjs';
import { worlds, trails } from './adventure.mjs';
const pi = Math.PI,
  tau = pi * 2;
const clamp = (x, l, h) => Math.max(l, Math.min(x, h));
const art = {};
export function loadArt() {
  for (const file of [
    'valley',
    'grotto',
    'summit',
    'ledge',
    'miwl',
    'rally',
    'bike',
    'feather',
    'hall',
    'baron',
    'biscuit',
    'vesper',
    'pip',
    'byte',
  ]) {
    const img = new Image();
    img.src = 'art/' + file + (file === 'feather' ? '.svg' : '.webp');
    art[file] = img;
  }
  return Promise.all(Object.values(art).map((a) => a.decode().catch(() => {})));
}
const path = (c, points, fill, stroke, w = 1) => {
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  if (fill) {
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.lineWidth = w;
    c.strokeStyle = stroke;
    c.stroke();
  }
};
function oval(c, x, y, rx, ry, color) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, tau);
  c.fill();
}
function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
function label(c, text, x, y, color = '#fff6ca', size = 11) {
  c.save();
  c.font = '900 ' + size + 'px Nunito, sans-serif';
  c.textAlign = 'center';
  c.strokeStyle = '#020b24b3';
  c.lineWidth = 3;
  c.strokeText(text, x, y);
  c.fillStyle = color;
  c.fillText(text, x, y);
  c.restore();
}
function resize(canvas, quality = 2) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    d = Math.min(devicePixelRatio || 1, quality, 2400 / w);
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
    canvas.width = Math.round(w * d);
    canvas.height = Math.round(h * d);
  }
  return { w, h, d };
}
const lights = Array.from({ length: 100 }, () => [
  Math.random(),
  Math.random(),
  Math.random() * tau,
  0.45 + Math.random() * 1.5,
]);
function motes(c, w, h, t, scroll = 0, menu = false) {
  c.save();
  for (let i = 0; i < (menu ? 58 : 37); i++) {
    const [u, v, phase, r] = lights[i];
    const x = ((((w * u - scroll * r * 0.38) % w) + w) % w) + Math.sin(t * 0.65 + phase) * 15;
    const y = h * v + Math.cos(t * 0.45 + phase) * 22;
    c.globalAlpha = 0.44 + 0.37 * Math.sin(phase + t * r);
    if (i % 3 === 0) glow(c, x, y, r * 7, '#ffb63290');
    oval(c, x, y, r, r, i % 3 === 0 ? '#ffe398' : '#fffbd0');
  }
  c.restore();
}

export function menuScene(canvas, profile) {
  const c = canvas.getContext('2d'),
    vista = document.getElementById('vista');
  let last = 0,
    bursts = [];
  addEventListener('pointermove', (e) => {
    if (profile.settings.reduced || canvas.parentElement.hidden || e.pointerType !== 'mouse') return;
    vista.style.transform =
      'translate(' +
      (0.5 - e.clientX / innerWidth) * 12 +
      'px,' +
      (0.5 - e.clientY / innerHeight) * 9 +
      'px)';
  });
  return {
    spark(x, y) {
      if (profile.settings.reduced) return;
      for (let i = 0; i < 21; i++)
        bursts.push({ x, y, life: 1, vx: Math.random() * 6 - 3, vy: Math.random() * -5 });
    },
    draw(now) {
      if (profile.settings.reduced) {
        if (last) c.clearRect(0, 0, canvas.width, canvas.height);
        last = 0;
        vista.style.transform = '';
        return;
      }
      if (now - last < 32) return;
      last = now;
      const { w, h, d } = resize(canvas, 1.5);
      c.setTransform(d, 0, 0, d, 0, 0);
      c.clearRect(0, 0, w, h);
      motes(c, w, h, now / 1000, 0, true);
      for (const b of bursts) {
        b.x += b.vx;
        b.y += b.vy;
        b.vy += 0.1;
        b.life -= 0.037;
        c.globalAlpha = Math.max(b.life, 0);
        glow(c, b.x, b.y, 11, '#ffbb4990');
        oval(c, b.x, b.y, 2, 2, '#fff2a0');
      }
      c.globalAlpha = 1;
      bursts = bursts.filter((b) => b.life > 0);
    },
  };
}

// Rectangles in the 4 by 2 atlas, in original pixel coordinates.
// The pivot at the feet keeps the sprite in contact with the collision surface.
const poses = [
  [0, 30, 424, 378, 277, 400],
  [447, 30, 415, 379, 713, 400],
  [882, 28, 420, 378, 1159, 396],
  [1336, 33, 423, 375, 1598, 400],
  [19, 445, 396, 377, 281, 806],
  [432, 470, 432, 350, 696, 805],
  [882, 486, 450, 320, 1147, 794],
  [1334, 517, 425, 335, 1605, 843],
];
function owl(c, game, t, land, waiting) {
  const p = game.player,
    x = p.x + 13,
    y = p.y + 32;
  const floor = game.platforms.find((q) => x >= q.x && x <= q.x + q.w && q.y >= y - 0.01);
  if (floor) oval(c, x, floor.y, Math.max(5, 18 - (floor.y - y) * 0.07), 3, '#03091e8c');
  let pose = 0;
  if (!p.grounded) pose = p.vy < -200 ? 4 : p.vy < 40 ? 5 : 6;
  else if (land > 0 || t % 5.5 > 5.36) pose = 7;
  else if (Math.abs(p.vx) > 5) pose = 1 + [0, 1, 2, 1][Math.floor(t * 14) % 4];
  const [sx, sy, sw, sh, ax, ay] = poses[pose],
    s = 0.127;
  c.save();
  c.translate(x, y);
  c.scale(p.facing, 1);
  if (!p.grounded) c.rotate(0.075 * clamp(p.vy / 500, -1, 1));
  c.drawImage(
    art.miwl,
    (sx * 1080) / 1774,
    (sy * 540) / 887,
    (sw * 1080) / 1774,
    (sh * 540) / 887,
    (sx - ax) * s,
    (sy - ay) * s,
    sw * s,
    sh * s,
  );
  c.restore();
  if (game.shield > 0) moonshield(c, x, y - 19, t, game.shield);
  if (waiting) {
    const cy = y - 65 + Math.sin(t * 4) * 2;
    path(
      c,
      [
        [x - 5, cy],
        [x + 5, cy],
        [x, cy + 5],
      ],
      '#ffda69',
      '#663c03',
      0.7,
    );
  } else if (game.wing) {
    glow(c, x, y + 5, 9, '#ffba3160');
    oval(c, x, y + 4, 2, 2, '#fff7ac');
  }
}
function ledge(c, q, bottom, index) {
  const { x, y, w } = q;
  // Keep a shallow grassy cap and continue the stone face into the mist below.
  const artW = 900,
    fh = q.slide ? 35 : Math.min(205, bottom - y + 30);
  c.save();
  c.translate(index % 2 ? x + w : x, y);
  if (index % 2) c.scale(-1, 1);
  if (!q.slide) {
    c.fillStyle = '#06132c';
    c.fillRect(3, 12, w - 6, bottom - y + 8);
  }
  c.drawImage(art.ledge, 9, 82, 880, 86, -1, -14, w + 2, 23);
  c.drawImage(art.ledge, 10, 163, artW - 20, 230, -1, 7, w + 2, fh);
  if (q.slide) {
    glow(c, w / 2, 36, 29, '#42eeff8a');
    path(
      c,
      [
        [w / 2 - 8, 40],
        [w / 2, 34],
        [w / 2 + 8, 40],
        [w / 2, 46],
      ],
      '#62faff',
      '#e7feff',
    );
  }
  c.restore();
}
function lantern(c, q, on, t) {
  const x = q.x + q.w / 2,
    y = q.y + q.h;
  c.save();
  c.translate(x, y);
  path(
    c,
    [
      [0, 0],
      [0, -56],
    ],
    null,
    '#1a1c20',
    5,
  );
  path(
    c,
    [
      [-1, 0],
      [-1, -56],
    ],
    null,
    '#c48d4b',
    1,
  );
  path(
    c,
    [
      [-11, -53],
      [-7, -30],
      [7, -30],
      [11, -53],
    ],
    on ? '#a6ff8c' : '#1ba982',
    '#422820',
    2,
  );
  path(
    c,
    [
      [-13, -52],
      [0, -66],
      [13, -52],
    ],
    '#103537',
    '#ffe294',
    1.25,
  );
  path(
    c,
    [
      [-9, -31],
      [9, -31],
    ],
    null,
    '#ffcf77',
    3,
  );
  const light = on ? '#93ff5b' : '#4bffac';
  glow(c, 0, -42, 32 + Math.sin(t * 4) * 4, light + 'a0');
  oval(c, 0, -42, 4, 8, '#f3ffc5');
  if (on)
    path(
      c,
      [
        [-5, -76],
        [-1, -72],
        [6, -80],
      ],
      null,
      '#c2ff92',
      2.8,
    );
  c.restore();
}
function flag(c, x, y, t, race = false) {
  c.save();
  c.translate(x, y);
  const h = race ? 112 : 81;
  path(
    c,
    [
      [0, 0],
      [0, -h],
    ],
    null,
    '#42311f',
    5,
  );
  path(
    c,
    [
      [-1, 0],
      [-1, -h],
    ],
    null,
    '#fbe6ac',
    2,
  );
  oval(c, 0, -h - 2, 4, 4, '#ffe598');
  if (race) {
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) {
        c.fillStyle = (i + j) % 2 ? '#161828' : '#fffad9';
        c.fillRect(2 + i * 8, -h + 4 + j * 8, 8.2, 8.2);
      }
    label(c, 'FINISH', 23, -h - 10);
  } else {
    const dy = Math.sin(t * 5) * 4;
    glow(c, 20, -64, 38, '#ffb12c80');
    path(
      c,
      [
        [1, -78],
        [23, -76 + dy],
        [46, -78 + dy],
        [36, -65 + dy],
        [46, -52 + dy],
        [25, -50 + dy],
        [1, -52],
      ],
      '#ff7023',
      '#ffdc7e',
      1.5,
    );
    path(
      c,
      [
        [11, -65],
        [16, -60],
        [24, -69],
      ],
      null,
      '#fff6d9',
      2.7,
    );
  }
  c.restore();
}
function hazard(c, h) {
  const { x, y, w, h: height } = h,
    mid = x + w / 2;
  if (h.timing) {
    const color = h.active ? '#ff4838' : h.warning ? '#ffb13d' : '#56ffba';
    c.fillStyle = color;
    c.fillRect(x - 3, y + height - 4, w + 6, 4);
    c.fillRect(x - 3, y - 2, w + 6, 4);
    if (h.active) {
      const g = c.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, '#fd3e3777');
      g.addColorStop(0.5, '#ffdf97');
      g.addColorStop(1, '#fd3e3777');
      c.fillStyle = g;
      c.fillRect(x, y, w, height);
    } else {
      for (let py = y; py < y + height; py += 11) oval(c, mid, py, 1, 2, color);
    }
    label(c, h.active ? 'WAIT' : h.warning ? '!' : 'GO', mid, y - 9, color);
    c.fillStyle = color;
    c.fillRect(x - 9, y - 6, 36 * clamp(h.untilToggle / 1.75, 0, 1), 2);
  } else {
    if (h.motion)
      path(
        c,
        [
          [x - 24, y + height],
          [x + w + 24, y + height],
        ],
        null,
        '#ff733c',
        1.3,
      );
    glow(c, mid, y + 8, 28, '#ff352699');
    for (let i = 0; i < 3; i++) {
      const x0 = x + 11 * i,
        tip = y + (i === 1 ? -2 : 4);
      path(
        c,
        [
          [x0 - 2, y + height],
          [x0 + 4, tip],
          [x0 + 12, y + height],
        ],
        '#ff382a',
        '#ffab63',
      );
      path(
        c,
        [
          [x0 - 1, y + height],
          [x0 + 4, tip],
          [x0 + 5, y + height],
        ],
        '#ffae71',
      );
    }
  }
}
function feather(c, f, t) {
  const x = f.x,
    y = f.y + Math.sin(t * 3 + x) * 3.1;
  glow(c, x, y, 33, '#ffa100ac');
  c.drawImage(art.feather, x - 16, y - 16, 32, 32);
  const dx = 13 * Math.sin(t * 2 + x),
    dy = 16 * Math.cos(t * 2 + x);
  path(
    c,
    [
      [x + dx, y + dy - 4],
      [x + dx + 1, y + dy - 1],
      [x + dx + 4, y + dy],
      [x + dx + 1, y + dy + 1],
      [x + dx, y + dy + 4],
      [x + dx - 1, y + dy + 1],
      [x + dx - 4, y + dy],
      [x + dx - 1, y + dy - 1],
    ],
    '#fffdd8',
  );
}

function road(c, race, left, right, bottom) {
  const { height, pads, mud } = race.road;
  const strip = (x0, x1, off, w, color) => {
    const a = Math.max(x0, left - 14),
      b = Math.min(x1, right + 14);
    if (a >= b) return;
    c.beginPath();
    for (let x = a; x <= b; x += 4) c.lineTo(x, height(x) + off);
    c.lineWidth = w;
    c.strokeStyle = color;
    c.stroke();
  };
  c.beginPath();
  c.moveTo(left - 20, bottom);
  for (let x = left - 20; x < right + 24; x += 4) c.lineTo(x, height(x));
  c.lineTo(right + 24, bottom);
  c.closePath();
  const ground = c.createLinearGradient(0, 226, 0, 417);
  ground.addColorStop(0, '#553849');
  ground.addColorStop(0.56, '#302035');
  ground.addColorStop(1, '#061327');
  c.fillStyle = ground;
  c.fill();
  c.save();
  c.clip();
  c.globalAlpha = 0.45;
  for (let x = Math.floor(left / 270) * 270; x < right + 270; x += 270) {
    c.drawImage(art.ledge, 55, 168, 794, 190, x, 212, 272, 222);
  }
  c.restore();
  const track = (y, w, color) => strip(left - 12, right + 12, y, w, color);
  // A second lane, set slightly back in depth, under the competing rider.
  track(-8, 22, '#453856');
  track(-14, 10, '#745448');
  track(-18, 3, '#c59264');
  track(-7, 3, '#5b4848');
  track(14, 12, '#111426');
  track(6, 14, '#6e5248');
  track(11, 4, '#a56949');
  track(0, 7, '#dca36b');
  track(-2, 1.5, '#ffecac');
  for (let x = Math.floor(left / 51) * 51; x < right; x += 51) {
    strip(x, x + 21, -9, 1.3, '#ffdda489');
    if (x % 306 === 0 && x > 0 && Math.abs(x - race.level.length) > 110) {
      const y = height(x);
      path(
        c,
        [
          [x, y - 19],
          [x, y - 42],
        ],
        null,
        '#492c2b',
        4,
      );
      oval(c, x, y - 42, 3, 3, '#ffdaa1');
      glow(c, x, y - 42, 12, '#ffa334aa');
    }
  }
  for (const [i, z] of mud.entries()) {
    if (z.x + z.w < left - 60 || z.x > right + 35) continue;
    strip(z.x, z.x + z.w, 0, 11, '#46192b');
    strip(z.x, z.x + z.w, -4, 2, '#ff8744');
    for (let x = z.x + 3; x < z.x + z.w; x += 12) oval(c, x, height(x) - 1, 4, 3, '#bb542c');
    const x = z.x - 20,
      y = height(x);
    path(
      c,
      [
        [x, y - 18],
        [x, y - 35],
      ],
      null,
      '#772d1f',
      3,
    );
    path(
      c,
      [
        [x, y - 54],
        [x + 13, y - 32],
        [x - 13, y - 32],
      ],
      '#ec642a',
      '#ffdf9a',
      1.5,
    );
    label(c, '!', x, y - 36, '#fff4d1', 14);
    if (i === 0) label(c, 'MUD', x, y - 61, '#ffd48a', 10);
  }
  for (const z of pads) {
    if (z.x + z.w < left || z.x > right) continue;
    strip(z.x, z.x + z.w, -1, 10, '#00697a');
    strip(z.x, z.x + z.w, -5, 2, '#89ffff');
    for (let x = z.x + 6; x < z.x + z.w - 6; x += 19) {
      const y = height(x) - 10;
      glow(c, x, y, 17, '#00ffff6a');
      path(
        c,
        [
          [x - 3, y - 10],
          [x + 3, y - 5],
          [x - 3, y],
        ],
        null,
        '#87ffea',
        3,
      );
    }
  }
  if (race.level.length < right + 60) flag(c, race.level.length, height(race.level.length), 0, true);
}
function vehicle(c, p, type, role) {
  const car = type === 'rally',
    w = car ? 104 : 88,
    h = car ? 58.5 : 58;
  const r = car ? 11.35 : 11.5,
    axle = car ? 29.5 : 24.5;
  c.save();
  c.translate(p.x, p.y - (role === 'rival' ? 17 : 0));
  if (role === 'ghost') {
    c.globalAlpha = 0.33;
    c.filter = 'sepia(1) hue-rotate(157deg) saturate(3) brightness(1.45)';
  } else if (role === 'rival') c.globalAlpha = 0.83;
  const angle = p.angle;
  if (role === 'rival') label(c, 'RIVAL', 0, -h - 12, '#ffceba', 10);
  if (role === 'ghost') label(c, 'BEST', 0, -h - 12, '#a8ecff', 10);
  c.rotate(angle);
  if (p.grounded) oval(c, 0, 0, axle + 10, 3, '#0a0c1ba6');
  if (p.turbo || p.flash > 0) {
    glow(c, -axle - 15, -12, 24, '#00f7ff9b');
    path(
      c,
      [
        [-34, -15],
        [-69 - 6 * Math.sin(p.wheel), -11],
        [-35, -8],
      ],
      '#8afff9',
    );
  }
  if (role !== 'ghost') {
    glow(c, w * 0.43, -h * 0.38, 15, '#ffb63d66');
    path(
      c,
      [
        [w * 0.4, -h * 0.39],
        [w * 0.88, -h * 0.57],
        [w * 0.88, -4],
      ],
      '#fff3aa19',
    );
  }
  c.translate(0, p.impact * 1.4);
  c.drawImage(art[type], -w / 2 + (car ? -2 : 0), -h, w, h);
  // Turn hubs and treads about the two axles, with distance-based angular speed.
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side * axle, -r);
    c.rotate(p.wheel);
    oval(c, 0, 0, r, r, '#161725');
    oval(c, 0, 0, r * 0.66, r * 0.66, '#686573');
    oval(c, 0, 0, r * 0.54, r * 0.54, '#28202d');
    for (let i = 0; i < 8; i++) {
      c.rotate(tau / 8);
      path(
        c,
        [
          [0, 0],
          [0, r * 0.65],
        ],
        null,
        '#dfc4a4',
        car ? 1.38 : 0.83,
      );
      path(
        c,
        [
          [0, r * 0.8],
          [0.7, r * 0.99],
        ],
        null,
        '#56505c',
        1.3,
      );
    }
    oval(c, 0, 0, 2.4, 2.4, '#ffda7b');
    c.restore();
  }
  c.restore();
}

export class Scene {
  constructor(canvas, profile) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d');
    this.profile = profile;
    this.time = 0;
    this.reset();
  }
  reset() {
    this.camera = null;
    this.particles = [];
    this.land = 0;
    this.wasGround = true;
    this.wait = 0;
  }
  fx(x, y, color, n = 14) {
    if (this.profile.settings.reduced) return;
    for (let i = 0; i < n; i++)
      this.particles.push({
        x,
        y,
        color,
        age: 0,
        life: 0.25 + Math.random() * 0.45,
        vx: (Math.random() - 0.5) * 155,
        vy: -Math.random() * 139,
        size: 1 + Math.random() * 2,
      });
  }
  drawParticles(dt) {
    const c = this.c;
    for (const b of this.particles) {
      b.age += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += dt * 204;
      c.globalAlpha = Math.max(0, 1 - b.age / b.life);
      oval(c, b.x, b.y, b.size, b.size, b.color);
    }
    this.particles = this.particles.filter((b) => b.age < b.life);
    c.globalAlpha = 1;
  }
  draw(game, stage, dt, waiting) {
    const { w, h, d } = resize(this.canvas, 1.8);
    if (!w || !h) return;
    const c = this.c,
      p = game.player,
      reduced = this.profile.settings.reduced,
      race = !!stage.vehicle;
    this.time += dt;
    const t = reduced ? 0 : this.time;
    if (game.battle) {
      drawBattle(c, game, w, h, d, t, waiting, this, dt);
      return;
    }
    const scale = Math.min(h / (w / h > 2 ? 417 : 462), w / (race ? 414 : 365));
    const vw = w / scale,
      vh = h / scale;
    const y0 = (vh - 452) * (w < h ? 0.54 : 0.55);
    const extent = race ? stage.length + vw * 0.56 : stage.width;
    const target = clamp(p.x - vw * (race ? 0.264 : 0.32), 0, Math.max(0, extent - vw));
    if (this.camera === null || reduced || Math.abs(target - this.camera) > vw * 0.73) this.camera = target;
    else this.camera += (target - this.camera) * (1 - Math.exp(-dt * 12));
    const cam = this.camera;
    const left = cam,
      right = cam + vw,
      bottom = vh - y0;
    c.setTransform(d, 0, 0, d, 0, 0);
    const bg = art[worlds[stage.world].art];
    const zoom = Math.max((w * 1.08) / 1881, h / 836);
    const bw = zoom * 1881,
      bh = zoom * 836;
    c.fillStyle = '#071c3a';
    c.fillRect(0, 0, w, h);
    if (bg.naturalWidth)
      c.drawImage(bg, -(bw - w) * (0.28 + (0.55 * p.x) / extent), -(bh - h) * 0.34, bw, bh);
    const shade = c.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, '#021127b8');
    shade.addColorStop(0.21, '#02112715');
    shade.addColorStop(0.7, stage.world === 2 ? '#1e0d3a35' : '#02112727');
    shade.addColorStop(1, '#030f23b5');
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
    if (!reduced) motes(c, w, h, t, cam * scale);
    c.save();
    c.scale(scale, scale);
    c.translate(-cam, y0);
    if (!reduced && dt > 0) {
      if (!this.wasGround && p.grounded) {
        this.land = 0.076;
        this.fx(p.x, p.y + (race ? 0 : 32), '#ffe2a1', 7);
      }
      this.land -= dt;
      this.wait -= dt;
      if (this.wait <= 0 && ((!race && !p.grounded) || (race && p.vx > 90))) {
        this.wait = 0.024;
        this.particles.push({
          age: 0,
          life: 0.37,
          x: race ? p.x - 36 : p.x + 10,
          y: race ? p.y - 9 : p.y + 21,
          vx: -30,
          vy: -25 - Math.random() * 32,
          size: 1 + Math.random() * 1.8,
          color: race && p.turbo ? '#5ffaff' : trails[this.profile.trail].color,
        });
      }
    }
    this.wasGround = p.grounded;
    if (race) {
      road(c, game, left, right, bottom);
    } else {
      for (const [i, q] of game.platforms.entries())
        if (q.x + q.w >= left && q.x <= right) ledge(c, q, bottom, i);
      for (const [i, q] of stage.checkpoints.entries()) lantern(c, q, i <= game.checkpointIndex, t);
      for (const q of game.hazards) hazard(c, q);
      flag(c, stage.goal.x + 6, stage.goal.y + stage.goal.h, t);
    }
    if (stage.index >= 0)
      for (const [i, f] of (race ? game.road : stage).feathers.entries()) {
        if (!(game.feathers & (1 << i)) && f.x >= left - 40 && f.x <= right + 40) feather(c, f, t);
      }
    this.drawParticles(dt);
    if (race) {
      const shadow = game.shadow;
      if (
        this.profile.settings.ghost &&
        shadow &&
        Math.abs(shadow.x - p.x) > 12 &&
        shadow.x > left - 70 &&
        shadow.x < right + 70
      )
        vehicle(c, shadow, stage.vehicle, 'ghost');
      const npc = game.rival;
      if (npc.x > left - 70 && npc.x < right + 70)
        vehicle(c, npc, stage.vehicle === 'bike' ? 'rally' : 'bike', 'rival');
      vehicle(c, p, stage.vehicle, 'player');
    } else owl(c, game, reduced && p.grounded && Math.abs(p.vx) < 2 ? 0 : this.time, this.land, waiting);
    c.restore();
    const fadeY = Math.min(h * 0.78, (y0 + 370) * scale);
    const fog = c.createLinearGradient(0, fadeY, 0, Math.min(h, (y0 + 447) * scale));
    fog.addColorStop(0, '#03112600');
    fog.addColorStop(1, '#030c20ee');
    c.fillStyle = fog;
    c.fillRect(0, fadeY, w, h - fadeY);
  }
}

function moonshield(c, x, y, t, remaining) {
  c.save();
  c.translate(x, y);
  const r = 33 + Math.sin(t * 7);
  glow(c, 0, 0, 56, '#31e6ff88');
  c.strokeStyle = '#8bf8ff';
  c.lineWidth = 1.6;
  c.shadowColor = '#37efff';
  c.shadowBlur = 8;
  c.beginPath();
  c.arc(0, 0, r, 0, tau);
  c.stroke();
  c.strokeStyle = '#fff9c7';
  c.lineWidth = 2.5;
  c.beginPath();
  c.arc(0, 0, r + 3, -pi / 2, -pi / 2 + tau * Math.min(1, remaining / 2));
  c.stroke();
  c.rotate(t * 2);
  for (let i = 0; i < 4; i++) {
    c.rotate(pi / 2);
    path(
      c,
      [
        [-5, r],
        [0, r - 2],
        [2, r - 7],
        [3, r - 2],
        [9, r],
        [3, r + 2],
        [2, r + 7],
        [0, r + 2],
      ],
      '#fffedf',
    );
  }
  c.restore();
}

function sprite(c, artwork, i, x, y, w, h, flip = false) {
  if (!artwork.naturalWidth) return;
  const dog = artwork === art.biscuit;
  const columns = dog ? 3 : 2;
  const sw = artwork.width / columns,
    sh = artwork.height / (dog ? 2 : 1);
  c.save();
  c.translate(x, y);
  if (flip) c.scale(-1, 1);
  c.drawImage(
    artwork,
    (i % columns) * sw,
    Math.floor(i / columns) * sh,
    sw,
    sh,
    -w / 2,
    -h * (dog ? 0.94 : 0.982),
    w,
    h,
  );
  c.restore();
}

function speech(c, line, x, y, size = 15, bubble = '#fff6de', text = '#27132d') {
  c.save();
  c.font = '950 ' + size + 'px Nunito, sans-serif';
  const w = c.measureText(line).width + size * 1.75,
    h = size * 2.2;
  c.fillStyle = bubble;
  c.shadowColor = '#020920aa';
  c.shadowBlur = 13;
  c.shadowOffsetY = 4;
  c.beginPath();
  c.roundRect(x - w / 2, y - h / 2, w, h, h * 0.47);
  c.fill();
  c.shadowColor = 'transparent';
  const tail = x + w * 0.29;
  path(
    c,
    [
      [tail - 9, y + h * 0.43],
      [tail + 10, y + h * 0.5 + 10],
      [tail + 5, y + h * 0.4],
    ],
    bubble,
  );
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = text;
  c.fillText(line, x, y + 1);
  c.restore();
}

function minion(c, g, t) {
  const x = g.runnerX,
    y = g.runnerY;
  const order = g.phase === 'order',
    run = g.phase === 'run',
    bounced = g.phase === 'reflect';
  const flip = g.direction > 0 !== bounced;
  const bob = run ? Math.sin(g.clock * 31) * 2 : Math.sin(t * 3) * 0.9;
  oval(c, x, FLOOR + 1, 26, 4, '#01041b8c');
  if (run || bounced) {
    const dir = flip ? -1 : 1;
    for (let i = 0; i < 6; i++) {
      const f = (g.clock * 3 + i * 0.67) % 1;
      oval(c, x + dir * (23 + f * 44), y - 6 - i * 4, 9, 1.25, '#fff3bc8a');
    }
  }
  if (g.id === 'bramble') {
    const pose = run
      ? g.pass.lift && y < FLOOR - 11
        ? 5
        : 3 + (Math.floor(g.clock * 12) % 2)
      : bounced
        ? 5
        : order
          ? g.clock < g.warning * 0.52
            ? 2
            : 1
          : 0;
    sprite(c, art.biscuit, pose, x, y + bob, 79, 59, flip);
    return;
  }
  // Vesper lifts his control bar for the high pass. The strings follow Pip's wrists.
  const lifted = g.pass.high && ['order', 'run', 'caught'].includes(g.phase);
  const barY = lifted ? 164 : 202;
  if (g.phase !== 'won' && !bounced) {
    c.save();
    c.lineWidth = 1.1;
    c.strokeStyle = '#ffdf93ed';
    c.shadowBlur = 7;
    c.shadowColor = '#ffc445';
    for (const k of [-1, 1]) {
      c.beginPath();
      c.moveTo(376 + k * 18, barY + k * 5);
      c.quadraticCurveTo((376 + x) / 2, barY + 7 + Math.sin(t * 4) * 3, x + k * 17, y - 22 + bob);
      c.stroke();
      oval(c, x + k * 17, y - 22 + bob, 2.3, 2.3, '#fff2ba');
    }
    c.restore();
  }
  sprite(c, art.pip, run || bounced ? 1 : 0, x, y + bob, 52, 52, flip);
  if (order && g.clock > 0.22) speech(c, 'Yes, master!', x < 100 ? 65 : x - 38, y - 64, 12, '#ffe2a4');
}
function lanes(c, g, t) {
  const reveal = g.phase === 'order' || g.phase === 'caught' || g.phase === 'reflect';
  const ratio = g.phase === 'order' ? Math.min(1, g.clock / g.warning) : 1;
  for (const dir of [-1, 1]) {
    const x = DIVIDE + dir * 65;
    const safe = (dir < 0 ? 'left' : 'right') === g.pass.side;
    const color = !reveal ? '#9cb9df' : safe ? '#70ffdf' : '#ff789d';
    const beam = c.createLinearGradient(0, FLOOR - 79, 0, FLOOR);
    beam.addColorStop(0, color + '00');
    beam.addColorStop(1, color + '94');
    c.fillStyle = beam;
    c.fillRect(x - 63, FLOOR - 79, 126, 79);
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x - 63, FLOOR, 126, 4, 2);
    c.fill();
    if (!reveal) continue;
    if (safe) {
      path(
        c,
        [
          [x - 10, FLOOR + 15],
          [x - 3, FLOOR + 21],
          [x + 10, FLOOR + 10],
        ],
        null,
        color,
        4,
      );
    } else {
      for (const k of [-1, 1])
        path(
          c,
          [
            [x - 6, FLOOR + 16 - k * 6],
            [x + 6, FLOOR + 16 + k * 6],
          ],
          null,
          color,
          3.5,
        );
      for (let i = 0; i < 4; i++) {
        const f = (t * 0.81 + i * 0.25) % 1;
        const bounced = g.phase === 'reflect' ? Math.min(1, g.clock / 0.54) : 0;
        const bx = x + Math.sin(i * 11) * 38 + bounced * (410 - x),
          by = FLOOR - 152 + f * 101 - bounced * 60;
        c.fillStyle = '#c52f70';
        c.beginPath();
        c.roundRect(bx - 16, by - 10, 32, 18, 7);
        c.fill();
        path(
          c,
          [
            [bx + 4, by + 4],
            [bx + 12, by + 13],
            [bx + 10, by + 4],
          ],
          '#c52f70',
        );
        for (const k of [-1, 0, 1]) oval(c, bx + k * 7, by, 1.75, 1.75, '#fff6ed');
      }
    }
  }
  if (reveal) {
    c.fillStyle = '#07132c';
    c.beginPath();
    c.roundRect(DIVIDE - 82, 140, 164, 8, 4);
    c.fill();
    c.fillStyle = ratio > 0.72 ? '#ff8599' : '#ffdc75';
    c.beginPath();
    c.roundRect(DIVIDE - 80, 142, 160 * (1 - ratio), 4, 2);
    c.fill();
  }
}

function drawBattle(c, g, w, h, d, t, waiting, scene, dt) {
  c.setTransform(d, 0, 0, d, 0, 0);
  const bg = art.hall,
    scale = Math.min(w / 534, h / 398);
  const bw = Math.max(w, (h * 16) / 9),
    bh = (bw * 9) / 16;
  const feet = h * (w / h < 0.88 ? 0.66 : 0.77);
  c.fillStyle = '#0d1b39';
  c.fillRect(0, 0, w, h);
  if (bg.naturalWidth) c.drawImage(bg, (w - bw) / 2, clamp(feet - bh * 0.76, h - bh, 0), bw, bh);
  const vignette = c.createLinearGradient(0, 0, 0, h);
  vignette.addColorStop(0, '#02081de8');
  vignette.addColorStop(0.4, g.id === 'byte' ? '#15124960' : '#0810373a');
  vignette.addColorStop(0.75, '#100f320c');
  vignette.addColorStop(1, '#02091eeb');
  c.fillStyle = vignette;
  c.fillRect(0, 0, w, h);
  if (t) motes(c, w, h, t);
  c.save();
  c.translate((w - 520 * scale) / 2, feet - FLOOR * scale);
  c.scale(scale, scale);
  const order = g.phase === 'order',
    attacking = order || g.phase === 'run';
  const x = 432,
    y = FLOOR - 9;
  const breathe = Math.sin(t * 2.5) * 1.3;
  glow(c, x, 231, 111, g.id === 'byte' ? '#44faff88' : '#ffd2696b');
  oval(c, x, y - 2, 76, 9, '#030824ac');
  if (g.id === 'bramble') {
    sprite(c, art.baron, order ? 1 : 0, x, y, 162, 162 + breathe);
    if (!order)
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.moveTo(x - 27 + i * 4, y - 109);
        c.bezierCurveTo(
          x - 15 + i * 3 + Math.sin(t * 3) * 6,
          y - 115,
          x - 30 + i * 4,
          y - 121,
          x - 27 + i * 5 + Math.cos(t * 4) * 6,
          y - 128,
        );
        c.strokeStyle = '#ffecd775';
        c.lineWidth = 0.8;
        c.stroke();
      }
  } else if (g.id === 'vesper') {
    sprite(
      c,
      art.vesper,
      (attacking || g.phase === 'caught') && g.pass.high ? 1 : 0,
      x,
      y,
      163,
      163 + breathe,
    );
  } else {
    sprite(c, art.byte, order ? 1 : 0, x, y, 142, 142 + breathe);
    lanes(c, g, t);
  }
  if (g.id !== 'byte') minion(c, g, t);
  const size = w < h ? 18 : 15;
  const bubbleY = waiting ? 135 : g.id === 'byte' ? 112 : 117;
  speech(c, g.line, g.id === 'byte' ? 348 : 332, bubbleY, size, g.id === 'byte' ? '#ffd8f2' : '#fff5db');
  scene.drawParticles(dt);
  owl(c, g, t, g.phase === 'caught' ? 1 : 0, waiting);
  if (g.phase === 'reflect' || g.phase === 'caught') {
    const p = g.player;
    const r = 33 + Math.min(1, g.clock * 2) * 38;
    c.globalAlpha = Math.max(0, 1 - g.clock * 2);
    c.lineWidth = 4;
    c.strokeStyle = g.phase === 'reflect' ? '#6cfff9' : '#ff747d';
    c.beginPath();
    c.arc(p.x + 13, p.y + 13, r, 0, tau);
    c.stroke();
  }
  c.restore();
}
