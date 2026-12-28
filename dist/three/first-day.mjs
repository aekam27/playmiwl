// The office calls use the same renderer, cast, lighting materials and animation
// rigs as the city. No second WebGL context or independent simulation clock.
import { T, group, block, rounded, bake, dispose, rng, ball, pi } from './mesh.mjs';
import { deskProps, arc, smooth, unit } from './desk-props.mjs';
import { sign, bell } from './surface.mjs';
import { citySky } from './glass.mjs';
import { employee, lamp, papers, mug, plant, chair } from './furniture.mjs';
import { actor } from './workplace.mjs';
import { owl } from './miwl.mjs';

function suite(scene) {
  citySky(scene, scene, 2, false);
  const skyline = group(scene),
    rand = rng(7331);
  for (let i = -9; i <= 9; i++) {
    const x = 2.43 * i,
      y = 0.35 + rand() * 5.4,
      z = -9 - rand() * 8;
    const tint = [0x385177, 0x48577c, 0x6a6e8e, 0x63799d][Math.floor(rand() * 4)];
    block(skyline, tint, x, y - 5, z, 2.18, 10, 2);
    block(skyline, 0x293d62, x, y, z, 2.28, 0.12, 2.1);
    block(skyline, tint, x, y + 0.12, z, 1.1, 0.28, 1.1);
    for (let j = 0; j < 15; j++) {
      const row = y - 0.21 - j * 0.41;
      block(skyline, 0x34496b, x, row, z + 1, 2.12, 0.245, 0.03);
      for (let k = 0; k < 5; k++) {
        if (rand() < 0.32)
          block(
            skyline,
            rand() < 0.5 ? 0xffda94 : 0x97c1de,
            x - 0.81 + 0.4 * k,
            row,
            z + 1.023,
            0.32,
            0.197,
            0.02,
            'light',
          );
      }
    }
  }
  bake(skyline, false, false);
  const wall = group(scene);
  for (let i = -5; i <= 5; i++) {
    block(wall, 0x11253b, i * 1.86 + 0.72, 2, -2.4, 0.09, 7, 0.16, 'metal');
    block(wall, 0xb18658, i * 1.86 + 0.68, 2, -2.31, 0.015, 7, 0.02, 'metal');
  }
  for (const y of [0.66, 3.25]) block(wall, 0x1e334c, 0, y, -2.4, 18, 0.087, 0.14, 'metal');
  block(wall, 0x182e47, 0, 0.28, -2.4, 18, 0.79, 0.25);
  block(wall, 0x9e5936, 0, 0.69, -2.4, 18, 0.08, 0.4);
  block(wall, 0x183248, 0, -0.1, 0, 18, 0.2, 12);
  bake(wall, false);
  plant(scene, -1.7, -1.36, 1.32);
  plant(scene, 2.38, -1.83, 1.6);
  const desk = group(scene);
  rounded(desk, 0x79422d, 0, 0.79, 1.6, 6.6, 0.13, 1.85, 0.053);
  rounded(desk, 0xe7a54d, 0, 0.741, 1.6, 6.63, 0.032, 1.89, 0.014, 'metal');
  rounded(desk, 0x155058, 0, 0.87, 1.41, 2.45, 0.028, 1.01, 0.014);
  papers(desk, -1.84, 0.888, 1.46);
  lamp(desk, -2, 1.02, 0.853);
  mug(desk, 1.76, 0.886, 1.23);
  // Thin edge lighting on the meeting console. Use the baked desk mesh
  // for the static details and reserve separate draw calls for moving parts.
  for (const s of [-1, 1]) {
    block(desk, 0x62ffdf, s * 1.143, 0.887, 1.42, 0.013, 0.005, 0.79, 'light');
    block(desk, 0x62ffdf, s * 0.993, 0.887, 1.815, 0.31, 0.005, 0.013, 'light');
    for (let j = 0; j < 6; j++)
      block(
        desk,
        j < 2 ? 0xffce71 : 0x72e9ee,
        s * (0.78 - j * 0.07),
        0.887,
        1.815,
        0.035,
        0.005,
        0.013,
        'light',
      );
  }
  bake(desk);
  const key = new T.DirectionalLight(0xffdea5, 2.4);
  key.position.set(-3, 5.5, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(768, 768);
  Object.assign(key.shadow.camera, { left: -2.9, right: 2.9, bottom: -2.8, top: 3, near: 0.2, far: 14 });
  key.shadow.bias = -0.00034;
  key.shadow.normalBias = 0.009;
  const rim = new T.DirectionalLight(0xffbe7a, 3.15);
  rim.position.set(3, 3, -4.5);
  const practical = new T.PointLight(0xffbb69, 3.2, 4);
  practical.position.set(-1.54, 1.55, 1.16);
  scene.add(key, key.target, rim, practical, new T.HemisphereLight(0xcdeaff, 0xffcba6, 1.75));
  return key;
}

// Time the take to the impact of the sticky note and the second take to
// the player's hand. All poses are relative to the original rig.
function intern(root) {
  chair(root, 0, -0.03);
  const bird = owl(root),
    cup = group(root);
  mug(cup, 0, 0, 0);
  bake(cup);
  const rand = rng(631);
  const drops = Array.from({ length: 15 }, () => {
    const mesh = group(root);
    ball(mesh, 0xb96628, 0, 0, 0, 0.029, 0.024, 0.047);
    bake(mesh, false);
    return {
      mesh,
      delay: rand() * 0.11,
      x: rand() * 1.7 - 0.19,
      y: rand() * 2 + 0.67,
      z: rand() * 1.59 + 1.12,
    };
  });
  let glasses = 0,
    velocity = 0,
    lastImpact = 0;
  return (shot, t, dt, angle) => {
    const { kind, age: a, shy, pull = 0, folders = 0 } = shot;
    const post = kind === 'post',
      typing = kind === 'phone',
      win = kind === 'verdict' && shot.credit;
    const spit = post ? bell(a - 0.59, 0.153) : 0;
    const peek = post ? bell(a - 1.23, 0.225) : 0;
    const sip = post ? 1 - smooth((a - 0.42) / 0.48) : 0;
    const stamp = kind === 'agenda' ? arc(folders % 1) : 0;
    const squash = kind === 'agenda' ? unit((folders - 4) / 6) : 0;
    const pop = arc(pull);
    const typingFury = typing ? 1 - smooth((a - 1.53) / 0.38) : 0;
    const dismay = shy ? 0.34 : 0;
    const mirror = kind === 'mirror' && shot.resolved;
    const steal = mirror && shot.action === 1 ? bell(shot.progress - 0.51, 0.154) : 0;
    const cheer = win
      ? smooth((a - 0.18) / 0.39)
      : mirror && shot.action === 0
        ? smooth(shot.progress * 1.8)
        : 0;
    const after = shot.peeledAt === undefined ? -10 : a - shot.peeledAt;
    const whack = bell(after - 0.34, 0.072);
    const snort = bell(after - 0.79, 0.32);
    const review = kind === 'verdict' ? smooth((a - 1.66) / 0.32) : 0;
    const thump = kind === 'verdict' && !shot.reduced ? bell(a - 1.69, 0.072) : 0;
    const twitch =
      !shot.reduced && (post || kind === 'verdict')
        ? bell(a - (post ? 2.16 : 2.46), 0.21) * (0.5 + 0.5 * Math.sin(57 * a))
        : 0;
    const buried = smooth((squash - 0.51) / 0.45);
    const peekOut = buried * smooth(((shot.fullFor ?? 0) - 0.1) / 0.49);
    const duck = typing ? bell(a - 1.74, 0.186) : 0;
    const gasp = spit + 0.54 * pop + 0.55 * stamp + whack * 0.68 + thump;
    const hop = cheer * arc((a - 0.47) / 0.55);
    const glance = post
      ? 0.43 * peek - 0.47 * pull
      : typing
        ? 0.29 * Math.sin(a * 12) * typingFury
        : 0.14 * Math.sin(2 * t);
    const { gazeX: x = 0, gazeY: y = 0, mood = 0, progress = 0 } = shot;
    const reacts = arc(progress);
    const fakeSmile = post && shot.action === 2 ? reacts : 0;
    const clapBack = post && shot.action === 0 ? reacts : 0;
    const deadpan = post ? (1 - smooth((a - 3.2) / 1.6)) * smooth((a - 1.04) / 0.54) : 0;
    const lensLook = Math.max(deadpan, pull * 0.54, clapBack, review, peekOut, duck);
    const panic = kind === 'files' ? unit(shot.reel * 1.2) * (shot.manual ? 0 : 1) : 0;
    const roll = typing ? bell(a - 1.73, 0.35) : 0;
    const sigh = kind === 'verdict' && !win ? smooth((a - 0.29) / 0.69) : 0;
    const expression = {
      side: 0.61 * x + 0.85 * peek + snort + 0.5 * buried - 0.6 * peekOut - 0.57 * pull + 0.62 * fakeSmile,
      up: y * 0.56 + 0.95 * roll - 0.46 * panic,
      wide: unit(
        spit +
          0.94 * panic +
          0.72 * pop +
          cheer * 0.45 * (1 - review) +
          clapBack +
          whack +
          peekOut +
          duck +
          thump,
      ),
      doubt: unit(review + peekOut + deadpan + 0.4 * pull + 0.46 * typingFury + 0.27 * squash),
      squint: unit(
        bell(a - 1.4, 0.098) * deadpan +
          0.26 * lensLook +
          0.32 * squash * (1 - peekOut) +
          0.47 * review +
          0.55 * snort +
          0.22 * typingFury +
          0.24 * fakeSmile,
      ),
      wink: fakeSmile * bell(progress - 0.48, 0.13) + twitch * 0.78,
    };
    bird.animate(
      {
        grounded: true,
        glance,
        tired: dismay + 0.49 * squash,
        stretch: cheer * (1 - review),
        sip,
        expression,
      },
      t,
      dt,
      true,
    );
    // Integrate a small spring instead of snapping the glasses back to the
    // beak. Bound the step size so late frames do not make it oscillate.
    if (shot.reduced || a < 0.075) {
      glasses = velocity = lastImpact = 0;
    }
    const impact = stamp + spit + pop + reacts;
    velocity += Math.max(impact - lastImpact, 0) * 1.36;
    lastImpact = impact;
    for (let left = dt; left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      velocity -= (213 * glasses + 11.8 * velocity) * h;
      glasses += velocity * h;
    }
    bird.face.neck.rotation.y *= 1 - lensLook * 0.81;
    bird.face.neck.rotation.y += x * 0.21;
    bird.face.neck.rotation.x += -0.14 * y - 0.124 * roll + 0.18 * fakeSmile * Math.sin(progress * 14);
    bird.face.neck.rotation.z += 0.093 * mood + 0.09 * clapBack;
    bird.body.position.y -= 0.137 * sigh + 0.119 * review + 0.092 * duck;
    bird.root.position.x = 0.752 * peekOut;
    bird.face.neck.rotation.z += 0.25 * peekOut + snort * 0.084 * Math.sin(41 * a) - 0.085 * review;
    bird.face.neck.rotation.x += 0.21 * sigh;
    bird.face.neck.rotation.y += 0.18 * sigh * Math.sin(8 * a) * Math.exp(-Math.max(0, a - 1.43) * 1.7);
    if (typing && shot.action === 0) {
      const slam = bell(progress - 0.43, 0.144);
      bird.body.position.y -= 0.105 * slam;
      bird.face.neck.rotation.x += 0.38 * slam;
      bird.face.jaw.rotation.x += 0.19 * slam;
    }
    bird.body.position.z = 0.154 * lensLook + 0.115 * reacts;
    bird.body.scale.y *= 1 + 0.065 * spit - 0.054 * stamp - 0.046 * panic;
    bird.root.rotation.y = angle * (1 - lensLook * 0.86) + peek * 0.29 + 0.11 * x;
    bird.root.position.y = 0.531 + 0.091 * gasp + 0.285 * hop - 0.102 * squash;
    bird.head.rotation.z =
      0.071 * Math.sin(t * 1.87) - 0.22 * peek + 0.14 * pull + 0.073 * typingFury * Math.cos(a * 29);
    bird.body.rotation.x +=
      0.085 * Math.sin(t * 2.25) -
      0.24 * spit +
      0.14 * stamp +
      0.13 * dismay +
      0.15 * typingFury +
      0.244 * steal;
    bird.body.rotation.z += 0.18 * pop + 0.13 * cheer * Math.sin(t * 7) - 0.27 * squash - 0.36 * peekOut;
    bird.face.frames.position.y =
      0.123 * gasp - 0.044 * peek - 0.062 * steal + glasses - 0.054 * deadpan - 0.105 * review - 0.051 * duck;
    bird.face.tuft.rotation.x += 0.47 * gasp;
    bird.face.frames.rotation.z = -0.139 * gasp + 0.063 * peek + 0.088 * review + 0.061 * snort;
    bird.face.jaw.rotation.x +=
      0.64 * gasp +
      0.16 * cheer * (1 - review) +
      0.27 * snort +
      clapBack * (0.4 + 0.24 * Math.sin(progress * 23)) +
      0.34 * fakeSmile +
      panic * 0.29;
    for (const { lift, s } of bird.limbs) {
      lift.shoulder.rotation.z +=
        gasp * 0.92 +
        0.27 * cheer * (1 - review) * Math.cos(t * 11) +
        1.91 * buried +
        0.13 * snort * Math.sin(49 * t);
      if ((fakeSmile || clapBack) && s === -1) {
        lift.shoulder.rotation.z += 2.32 * reacts + 0.2 * fakeSmile * Math.sin(progress * 21);
        lift.hand.rotation.z += 0.83 * reacts * Math.sin(progress * 19);
      }
      if (shot.grip) {
        lift.shoulder.rotation.y -= shot.grip * 1.69;
        lift.shoulder.rotation.z += shot.grip * 0.88;
        lift.hand.rotation.z += shot.grip * 0.69;
      }
      if (steal && s === -1) {
        lift.shoulder.rotation.y -= steal * 1.53;
        lift.shoulder.rotation.z += steal;
      }
      if (typing) {
        lift.shoulder.rotation.y -= 1.55;
        if (s === 1) {
          lift.shoulder.rotation.z += 1.89 * duck;
          lift.hand.rotation.z += 1.6 * duck;
        }
        lift.shoulder.rotation.z += 0.39 + 0.243 * typingFury * Math.sin(t * 25 + s * 1.57);
      }
    }
    cup.visible = post;
    cup.position.set(0.19 + 0.21 * sip, 0.886 + 0.46 * sip, 0.974 - 0.286 * sip);
    cup.rotation.x = -0.41 * sip - 0.48 * spit;
    for (const d of drops) {
      const sec = a - 0.492 - d.delay;
      d.mesh.visible = post && sec > 0 && sec < 0.57;
      if (!d.mesh.visible) continue;
      d.mesh.position.set(0.196 + sec * d.x, 1.68 + sec * (d.y - 6.6 * sec), 0.672 + sec * d.z);
      d.mesh.rotation.x = sec * 6 - 0.87;
      d.mesh.scale.setScalar(1.15 * (1 - smooth((sec - 0.32) / 0.25)));
    }
  };
}

function performer(scene, name) {
  const root = group(scene);
  let move;
  if (name === 'Miwl') move = intern(root);
  else if (['Vesper', 'Byte', 'Pip', 'Bramble'].includes(name)) {
    const speak = actor(root, name.toLowerCase(), 0, 0);
    const reconnect =
      name === 'Vesper'
        ? sign(root, 'Reconnecting…', 0, 1.357, 0.635, 1.21, 0.266, '#ffeab9', '#16384a')
        : null;
    move = (shot, t, dt, angle) => {
      const { kind, age: a, pull = 0, progress = 0 } = shot;
      const lose = kind === 'verdict' && !!shot.credit;
      const duck = lose ? smooth((a - 0.59) / 0.78) : 0;
      const slap = kind === 'post' ? bell(a - 0.35, 0.13) : 0;
      const after = shot.peeledAt === undefined ? -10 : a - shot.peeledAt;
      const whack = bell(after - 0.37, 0.112);
      const shake = bell(after - 0.76, 0.18) * Math.sin(after * 31);
      const shocked = kind === 'post' && shot.action === 0 ? arc(progress) : whack;
      const shock =
        shocked ||
        (lose
          ? bell(a - 0.39, 0.36)
          : kind === 'pressure' && shot.action === 0
            ? arc(progress)
            : kind === 'files'
              ? progress
              : arc(pull) + pull * 0.36);
      const order = slap > 0.15 || (!lose && !pull && t % 4.6 < 1.9);
      speak(t, dt, order ? 'order' : 'idle', 0, angle + 0.34 * duck + 0.26 * shake, {
        shock,
        crownLift: shock,
        look: pull * -0.25 + (shot.gazeX || 0) * 0.25 - 0.286 * shocked,
      });
      root.rotation.x = 0.165 * slap - 0.091 * shock - 0.196 * whack;
      root.rotation.z = -0.116 * slap - 0.12 * shock - 0.188 * duck - 0.064 * shake;
      root.position.y = -0.79 * duck + 0.091 * shocked;
      root.position.x += 0.115 * duck;
      if (name === 'Pip') root.position.y += 0.44 - (shot.action === 1 ? 0.223 * progress : 0);
      if (reconnect) {
        reconnect.visible = lose && duck > 0.26;
        reconnect.position.set(-0.63 * duck, 1.83 + 0.82 * duck, 0.66);
        reconnect.scale.setScalar(0.85);
        reconnect.rotation.z = -root.rotation.z - 0.069;
      }
    };
  } else {
    const style = { Ren: 1, Rue: 0, HR: 4 }[name];
    chair(root, 0, 0);
    const witness = employee(root, 0, 0, style, 0, true, 'witness');
    const label = sign(root, name.toUpperCase(), 0, 1.135, 0.745, 0.731, 0.176);
    move = (shot, t, dt, angle) => {
      const { kind, age: a, slide = 0 } = shot;
      const lunch = kind === 'lunch';
      const chosen = lunch ? unit((name === 'Ren' ? -1 : 1) * slide) : 0;
      const backs = kind === 'vote' && !shot.shy;
      const protesting = kind === 'agenda' ? 0.5 + 0.37 * Math.sin(t * 6) : 0;
      const reach = lunch ? chosen : backs ? smooth(a * 2.2) : protesting;
      label.visible = lunch;
      label.position.y = 1.016 + 0.3 * chosen;
      const surprise = lunch && shot.resolved ? arc(shot.progress) : 0;
      const flinch = lunch && shot.resolved ? bell(shot.progress - 0.6, 0.151) : 0;
      root.rotation.x = 0.158 * chosen - 0.35 * flinch * chosen;
      root.position.x += angle * surprise * (1 - chosen) * 0.52;
      root.rotation.z = chosen * angle * 0.34;
      root.position.y = 0.14 * chosen * arc(shot.progress || 0) + 0.121 * flinch;
      witness(t, false, {
        speaking: !lunch || chosen > 0.3,
        gesture: shot.shy ? 0.21 : 0.9,
        turn: shot.shy ? -0.36 : angle * 1.1,
        raise: Math.max(reach, surprise * 0.93),
      });
    };
  }
  return { root, move };
}

function players(shot) {
  switch (shot.kind) {
    case 'post':
    case 'files':
    case 'verdict':
      return ['Miwl', 'Vesper'];
    case 'mirror':
      return [shot.who, 'Miwl'];
    case 'lunch':
      return ['Ren', 'Rue'];
    case 'pressure':
    case 'vote':
      return [shot.who, 'Vesper'];
    case 'agenda':
    case 'gossip':
      return ['Miwl', shot.who];
    default:
      return [shot.who];
  }
}

export class FirstDay {
  constructor() {
    this.scene = new T.Scene();
    this.lens = new T.PerspectiveCamera(36, 1, 0.04, 72);
    this.key = suite(this.scene);
    this.cast = new Map();
    this.props = deskProps(this.scene);
    this.time = this.accum = 0;
  }
  draw(renderer, shot, dt, reduced) {
    const canvas = renderer.domElement,
      w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const changed = shot !== this.shot;
    this.accum += dt;
    if (
      !changed &&
      w === this.w &&
      h === this.h &&
      this.reduced === reduced &&
      (reduced ? this.revision === shot.revision : this.accum < 1 / 62)
    )
      return;
    dt = reduced ? 0 : Math.min(this.accum, 0.066);
    this.accum = 0;
    this.time += dt;
    if (changed) {
      this.shot = shot;
      for (const { root } of this.cast.values()) root.visible = false;
      this.players = players(shot).map((name) => {
        if (!this.cast.has(name)) this.cast.set(name, performer(this.scene, name));
        const p = this.cast.get(name);
        p.root.visible = true;
        return p;
      });
    }
    this.w = w;
    this.h = h;
    this.reduced = reduced;
    this.revision = shot.revision;
    const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(1000000 / (w * h)));
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio))
      renderer.setSize(Math.round(w * ratio), Math.round(h * ratio), false);
    const t = reduced ? 1.96 : this.time + 0.65;
    const two = this.players.length === 2,
      lunch = shot.kind === 'lunch';
    for (let i = 0; i < this.players.length; i++) {
      const { root, move } = this.players[i],
        side = two ? 2 * i - 1 : 0;
      root.position.set(side * (lunch ? 1.01 : 0.912), 0, 0);
      root.rotation.set(0, 0, 0);
      move(shot, t, dt, side ? -side * 0.284 : 0.113);
    }
    this.props(shot, t);
    const cam = this.lens;
    cam.aspect = w / h;
    const focus = two ? (lunch ? 1.32 : 1.57 - 0.124 * unit((cam.aspect - 1.22) / 0.29)) : 1.49;
    const span = Math.max(two ? 2.62 : 2.26, (two ? 3.78 : 2.66) / cam.aspect);
    // Dolly into the double take, then open the frame for the player's hand.
    const jab = reduced
      ? 0
      : shot.kind === 'post'
        ? 0.093 * bell(shot.age - 0.66, 0.23) + 0.064 * bell(shot.age - 1.82, 0.64)
        : 0;
    const lift = shot.grip || 0;
    const length =
      (span / (2 * Math.tan(pi / 10))) *
      (reduced ? 1 : 1 + 0.042 * Math.exp(-shot.age * 2.36) - jab + 0.077 * lift);
    const impact = !reduced && shot.kind === 'verdict' ? bell(shot.age - 1.69, 0.104) : 0;
    const centre = -jab * 1.57;
    const view = reduced ? 0 : 0.075 * Math.sin(t * 0.64) + 0.112 * (shot.gazeX || 0);
    cam.position.set(centre + view, focus + length * (lunch ? 0.344 : two ? 0.173 : 0.154), length);
    cam.lookAt(centre, focus + 0.17 * lift - 0.056 * impact, 0);
    cam.updateProjectionMatrix();
    renderer.render(this.scene, cam);
  }
  dispose() {
    this.key.shadow.dispose();
    dispose(this.scene);
    this.cast.clear();
  }
}
