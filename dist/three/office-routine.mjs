import { reports, barHeight } from '../presentation.mjs';
import { T, group, pi, block, rounded, ball, bake } from './mesh.mjs';
import { bell, mix, texture, decal } from './surface.mjs';
import { wingGrip } from './grip.mjs';
import { espresso, drink, taste } from './espresso.mjs';
import { tally } from './tally.mjs';
import { artwork, prints, pinnedPhoto } from './prints.mjs';
import { chair, papers, lamp } from './furniture.mjs';
import { chairSpot, coffeeSpot, counterZ } from '../office-routine.mjs';

const ink = 0x132b40,
  teal = 0x13736e,
  gold = 0xffb540,
  paper = 0xfff4dc,
  chrome = 0x99b5c3;
const smooth = T.MathUtils.smoothstep;
const sides = [-1, 1];

function cabinet(g, x, label) {
  const base = group(g, x, 0, -counterZ);
  rounded(base, 0xba6438, 0, 1.06, 0, 2.68, 0.145, 0.86, 0.058);
  block(base, 0xffd191, 0, 1.075, 0.429, 2.59, 0.038, 0.015);
  for (const s of sides) {
    block(base, ink, s * 1.097, 0.516, 0, 0.388, 0.945, 0.74);
    for (let j = 0; j < 3; j++) {
      block(base, 0x255566, s * 1.097, 0.218 + j * 0.296, 0.372, 0.356, 0.257, 0.04);
      block(base, chrome, s * 1.097, 0.261 + j * 0.296, 0.396, 0.154, 0.029, 0.028, 'metal');
    }
    block(base, teal, 1.29 * s, 1.34, -0.006, 0.09, 0.85, 0.88);
    block(base, 0x86c2b4, 1.29 * s, 1.789, -0.006, 0.094, 0.06, 0.88, 'metal');
  }
  block(base, 0x15525c, 0, 1.681, -0.36, 2.56, 1.16, 0.104);
  block(base, chrome, 0, 2.276, -0.36, 2.66, 0.061, 0.125, 'metal');
  if (label === 'COFFEE') {
    block(base, ink, 0, 2.612, -0.257, 2.18, 0.969, 0.135);
    block(base, gold, 0, 2.612, -0.184, 2.114, 0.918, 0.018, 'metal');
    artwork(base, prints.coffee, 0, 2.612, -0.169, 2.047);
  }
  return base;
}
export function notebook(parent, working = false) {
  const keyboard = group(parent);
  rounded(keyboard, chrome, 0, 0.03, 0, 1.47, 0.068, 0.814, 0.03, 'metal');
  block(keyboard, 0x21384c, 0, 0.072, -0.056, 1.32, 0.016, 0.432);
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 4; j++) {
      if (working && j === 3 && i >= 10) continue;
      block(
        keyboard,
        j === 3 && i === 11 ? gold : 0x46697a,
        (i - 5.5) * 0.108,
        0.089,
        j * 0.102 - 0.209,
        0.09,
        0.013,
        0.079,
      );
    }
  block(keyboard, 0x6f879a, 0, 0.068, 0.274, 0.47, 0.01, 0.195, 'metal');
  bake(keyboard);
  let enter;
  if (working) {
    enter = group(keyboard, 0.541, 0.102, 0.097);
    block(enter, 0xffbf40, 0, 0, 0, 0.202, 0.036, 0.095, 'paint');
    block(enter, ink, 0, 0.019, 0, 0.092, 0.004, 0.013);
    bake(enter, false);
  }

  const lid = group(keyboard, 0, 0.14, -0.34);
  rounded(lid, 0x1e3447, 0, 0.399, 0, 1.462, 0.8, 0.058, 0.028, 'metal');
  ball(lid, 0xe6f4fa, 0, 0.427, -0.034, 0.108, 0.108, 0.008, 'light');
  bake(lid, false);
  const screen = texture(512, 272, () => {});
  screen.userData.shared = false;
  decal(lid, screen, 0, 0.397, 0.037, 1.375, 0.725);
  const marker = group(lid);
  block(marker, paper, 0, 0.137, 0.053, 0.029, 0.096, 0.011, 'light');
  bake(marker, false);
  return { keyboard, lid, screen, marker, enter };
}
export function paintReport(screen, d) {
  const ctx = screen.image.getContext('2d');
  ctx.fillStyle = '#0a2135';
  ctx.fillRect(0, 0, 512, 272);
  ctx.fillStyle = '#17435b';
  ctx.fillRect(0, 0, 512, 57);
  ctx.fillStyle = '#fcf4ce';
  ctx.font = 'bold 26px system-ui';
  ctx.fillText(reports[d.task].title, 19, 38, 384);
  ctx.fillStyle = '#63ebbb';
  ctx.fillText(d.rows + ' / 3', 424, 38);
  for (let k = 0; k < 3; k++) {
    const x = 20 + k * 158;
    ctx.fillStyle = '#27465f';
    ctx.fillRect(x, 75, 143, 113);
    for (let j = 0; j < 5; j++) {
      const h = barHeight(j, k);
      ctx.fillStyle = k < d.rows ? '#50ebba' : k === d.rows ? '#ffbc44' : '#59728c';
      ctx.fillRect(x + 11 + j * 25, 177 - h, 18, h);
    }
  }
  ctx.fillStyle = '#354f66';
  ctx.fillRect(20, 209, 472, 26);
  if (d.rows === 3) {
    ctx.fillStyle = '#52e9be';
    ctx.font = 'bold 28px system-ui';
    ctx.fillText('SENT   ✓', 20, 234);
  } else {
    ctx.fillStyle = '#3ee49e';
    const a = Math.max(d.target - d.tolerance, 0),
      b = Math.min(1, d.target + d.tolerance);
    ctx.fillRect(20 + a * 472, 209, (b - a) * 472, 26);
  }
  screen.needsUpdate = true;
}

function laptop(parent) {
  const desk = cabinet(parent, chairSpot.x, 'DESK');
  const counter = tally(desk);
  lamp(desk, -1.012, -0.088, 1.14);
  pinnedPhoto(desk, 0.902, 1.915, -0.28, 0.45);
  papers(desk, 0.964, 1.138, 0.01);
  for (const [i, c] of [0xffad64, 0xffd780, 0xfff1c8].entries()) {
    block(
      desk,
      c,
      -1.08 + (i % 2) * 0.224,
      1.96 - 0.222 * Math.floor(i / 2),
      -0.294,
      0.178,
      0.181,
      0.017,
    ).rotation.z = i * 0.16;
  }
  const { keyboard, lid, screen, marker, enter } = notebook(desk, true);
  keyboard.position.set(0, 1.15, 0.08);
  bake(desk);
  const swivel = chair(parent, chairSpot.x, -chairSpot.z, pi, gold);
  let face;
  const hold = wingGrip();
  return (city, owl) => {
    const d = city.desk,
      seat = d.seat,
      angle = d.lid;
    const motion = owl.deskMotion;
    counter(motion, d.rows);
    enter.position.y = 0.102 - 0.021 * motion.press;
    swivel.rotation.y = pi - 0.42 * (1 - seat) - 0.236 * motion.glance;
    lid.rotation.x =
      mix(pi / 2, -0.134, smooth(angle, 0.04, 0.94)) + 0.045 * motion.press - 0.067 * motion.miss;
    marker.visible = d.checking;
    if (marker.visible) marker.position.x = (d.cursor - 0.5) * 1.266;
    if (!seat) return;
    const current = d.task + '/' + d.rows + '/' + d.tolerance;
    if (current !== face) {
      paintReport(screen, d);
      face = current;
    }
    const typing = d.checking && !city.settings.reduced;
    for (const { s, lift } of owl.limbs) {
      const strike = typing ? 0.5 + 0.5 * s * Math.sin(26 * city.time) : 0;
      const reach = seat * smooth(angle, 0.42, 0.98) * (1 - motion.glance);
      const push = s === -1 ? motion.press : 0;
      hold(
        lift,
        keyboard,
        -s * mix(0.31 + 0.102 * strike, 0.54, push),
        mix(0.105 + 0.077 * strike, 0.105, push),
        reach,
        0.06 + 0.037 * push,
      );
      if (s === -1 && d.phase === 'open')
        hold(lift, lid, 0.41, 0.74, smooth(angle, 0, 0.17) * (1 - smooth(angle, 0.47, 0.8)));
    }
  };
}
// Reuse one set of props on whichever floor the open-world camera can see.
export function workstation(g) {
  const floor = group(g);
  const notebook = laptop(floor),
    machine = espresso(cabinet(floor, coffeeSpot.x, 'COFFEE'));
  return (city, owl) => {
    const r = city.office;
    floor.visible = !!r && r.height > 0.68 && !r.atLunch;
    if (!floor.visible) return;
    floor.position.set(r.site.x, r.site.level, -r.site.z);
    notebook(city, owl);
    machine(city, owl);
  };
}

export function faceDesk(d, velocity, motion) {
  const f = d.progress;
  const coffee = d.phase === 'coffee';
  velocity.heading = coffee
    ? pi - 1.97 * smooth(f, 0.31, 0.547) * (1 - smooth(f, 0.709, 0.865))
    : pi - 0.236 * motion.glance;
  if (velocity.reduced) return;
  if (coffee)
    velocity.expression = {
      squint: 0.94 * bell(f - 0.62, 0.065),
      wide: bell(f - 0.768, 0.067),
      up: 0.96 * bell(f - 0.836, 0.072) - 0.51 * bell(f - 0.277, 0.092),
      doubt: 0.63 * bell(f - 0.85, 0.06),
    };
  else
    velocity.expression = {
      up: -0.52 * d.seat + 0.87 * motion.glance + 0.53 * motion.win,
      side: d.checking ? d.cursor - 0.5 : -0.35 * motion.glance,
      doubt: motion.miss + 0.77 * motion.glance,
      wide: 0.57 * motion.win,
      wink: motion.glance * bell(d.elapsed - 0.544, 0.092),
    };
}

export function poseDesk(city, rig, owl, shade) {
  const d = city.desk,
    r = city.office,
    calm = city.settings.reduced;
  const seat = d.seat,
    f = d.progress;
  const coffee = d.phase === 'coffee';
  const target = coffee ? coffeeSpot : chairSpot;
  const weight = coffee ? smooth(f, 0, 0.19) * (1 - smooth(f, 0.941, 1)) : seat;
  rig.position.x += weight * (target.x - r.p.x);
  rig.position.z -= weight * (target.z - r.p.z);
  if (coffee) rig.position.z -= 0.1 * weight * (1 - drink(f));
  const lift = calm ? 0 : Math.sin(pi * seat);
  rig.position.y += 0.565 * seat + 0.292 * lift;
  shade.position.x = rig.position.x;
  shade.position.z = rig.position.z;
  shade.material.opacity *= 1 - seat * 0.75;
  const sip = coffee ? drink(f) : 0;
  const gulp = coffee && !calm ? taste(f) : 0;
  const reaction = calm
    ? 0
    : coffee
      ? bell(f - 0.76, 0.045)
      : d.phase === 'done' && owl.deskMotion.celebrate
        ? bell(d.elapsed - 0.34, 0.16)
        : 0;
  const stroke = !calm && d.checking ? Math.sin(city.time * 26) : 0;
  const { press, miss, win, glance } = owl.deskMotion;
  // Each keystroke lands through the shoulder first. The owlet takes
  // the credit with a look over his shoulder as the third tile turns.
  owl.body.rotation.x += 0.103 * seat - 0.14 * sip + 0.12 * press - 0.17 * miss - 0.087 * glance;
  owl.body.rotation.y -= 0.365 * glance;
  owl.body.position.y += 0.047 * win - 0.041 * press;
  owl.face.neck.rotation.y -= 1.51 * glance;
  owl.face.neck.rotation.z += 0.197 * glance - 0.254 * miss;
  owl.face.neck.rotation.x += 0.169 * press - 0.237 * win - 0.361 * glance;
  owl.face.tuft.rotation.x -= 0.34 * win + 0.48 * miss;
  owl.face.frames.position.y += 0.048 * win + 0.091 * miss;
  owl.face.jaw.rotation.x += 0.28 * glance + 0.47 * miss;
  owl.body.rotation.z += 0.027 * stroke;
  owl.face.neck.rotation.x += 0.17 * seat - 0.21 * sip - 0.16 * reaction;
  owl.face.neck.rotation.y += 0.22 * reaction;
  owl.face.frames.position.y += 0.076 * reaction;
  owl.face.jaw.rotation.x += 0.34 * sip + 0.38 * reaction;
  if (coffee && !calm) {
    const lag = bell(f - 0.8, 0.035);
    owl.face.neck.rotation.y -= 1.026 * smooth(f, 0.722, 0.845) * (1 - smooth(f, 0.846, 0.971));
    owl.face.neck.rotation.x += 0.101 * gulp - 0.156 * reaction;
    owl.face.neck.rotation.z += 0.16 * lag;
    owl.face.tuft.rotation.x += 0.38 * reaction - 0.32 * lag;
    owl.face.frames.position.y += 0.062 * lag - 0.036 * bell(f - 0.85, 0.023);
    owl.body.position.y -= 0.025 * gulp;
    rig.position.y += 0.125 * reaction;
    owl.limbs[1].lift.shoulder.rotation.z += 1.23 * reaction;
  }
  for (const { leg, lift: wing } of owl.limbs) {
    leg.rotation.x -= 0.57 * seat;
    leg.position.z += 0.27 * seat;
    leg.position.y += 0.064 * lift;
    wing.shoulder.rotation.z += 0.78 * lift + 0.594 * glance;
  }
}

// Pan in from the lift side, without moving the player or changing which
// way the stick points. Keep the display and both wings in the shot.
export function frameDesk(city, lens, aim, tight) {
  const d = city.desk,
    b = city.office.site;
  const coffee = d.phase === 'coffee';
  const amount = city.settings.reduced
    ? 1
    : coffee
      ? smooth(d.progress, 0, 0.18) * (1 - smooth(d.progress, 0.83, 1))
      : d.seat;
  if (!amount) return;
  const target = coffee ? coffeeSpot : chairSpot;
  const x = b.x + target.x,
    z = -b.z - target.z - 0.54,
    y = b.level;
  const distance = 1.105 + 0.32 * tight;
  const eye = lens.position;
  eye.x = mix(eye.x, x + (coffee ? 2.39 : 2.82) * distance, amount);
  eye.y = mix(eye.y, y + (coffee ? 2.34 : 3.02) + 0.41 * tight, amount);
  eye.z = mix(eye.z, z + (coffee ? 2.9 : 1.58) * distance, amount);
  aim.x = mix(aim.x, x + (coffee ? 0 : 0.22 * tight), amount);
  aim.y = mix(aim.y, y + (coffee ? 1.48 : 1.45), amount);
  aim.z = mix(aim.z, z, amount);
  lens.lookAt(aim);
  lens.fov = mix(lens.fov, (coffee ? 43 : 40) + tight * 23, amount);
}
