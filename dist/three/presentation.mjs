import { T, group, pi, block, rounded, ball, bar, ring, post, bake, damp, buildStep } from './mesh.mjs';
import { mix, bell, texture, decal } from './surface.mjs';
import { buildActor } from './workplace.mjs';
import { Performance } from './acting.mjs';
import { notebook, paintReport } from './office-routine.mjs';
import { wingGrip } from './grip.mjs';
import { board, barHeight } from '../presentation.mjs';

const smooth = T.MathUtils.smoothstep;
const ink = '#0a2135',
  paper = '#fff6da',
  gold = '#ffbf43',
  mint = '#50ebba',
  red = '#d72d3d';

// Paint only when the report changes. The moving pointer is separate geometry.
function paint(map, show) {
  const c = map.image.getContext('2d');
  const { phase, aim, count, mask, data } = show;
  const rect = (x, y, w, h, color, r = 0) => {
    c.fillStyle = color;
    if (!r) c.fillRect(x, y, w, h);
    else {
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      c.fill();
    }
  };
  const label = (s, x, y, size, width, color = paper) => {
    c.fillStyle = color;
    c.font = '900 ' + size + 'px system-ui';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(s, x, y, width);
  };
  rect(0, 0, 1200, 600, ink);
  if (phase === 'plug' || phase === 'link') {
    label('HDMI   /   01', 600, 210, 60, 1020, mint);
    label(phase === 'plug' ? 'NO SIGNAL' : 'CONNECTING…', 600, 356, 108, 1090);
  } else if (phase === 'mute' || (phase === 'react' && count === 1)) {
    const live = show.mic === true;
    const tint = live ? mint : '#ff6571';
    rect(0, 0, 1200, 600, live ? '#07423d' : '#3c1527');
    rect(533, 62, 134, 190, tint, 67);
    c.lineWidth = 23;
    c.strokeStyle = tint;
    c.beginPath();
    c.arc(600, 183, 106, 0, pi);
    c.moveTo(600, 288);
    c.lineTo(600, 329);
    c.stroke();
    if (!live) {
      c.beginPath();
      c.moveTo(454, 56);
      c.lineTo(746, 320);
      c.lineWidth = 50;
      c.strokeStyle = '#3c1527';
      c.stroke();
      c.lineWidth = 26;
      c.strokeStyle = paper;
      c.stroke();
    }
    label(live ? 'MIC ON' : 'MIC OFF', 600, 417, 112, 1000);
    for (let k = 0; k < 3; k++)
      rect(208 + 270 * k, 515, 244, 38, show.taps > k || live ? mint : '#884052', 19);
  } else {
    const stealing = phase === 'steal';
    const lost = stealing || (show.defended === false && !show.original);
    const alert =
      phase === 'react'
        ? show.defended
          ? 'CREDIT RESTORED'
          : show.original
            ? 'ORIGINAL ON FILE'
            : 'CREDIT STOLEN'
        : null;
    rect(0, 0, 1200, 123, '#17435b');
    label(alert || data.title, 435, 60, 61, 798, alert ? (lost ? '#ff8390' : mint) : paper);
    rect(874, 19, 290, 86, stealing ? gold : lost ? red : mint, 17);
    label(
      stealing ? 'EDITING' : lost ? 'VESPER' : 'MIWL',
      1019,
      61,
      60,
      269,
      stealing || !lost ? ink : paper,
    );
    for (let k = 0; k < 3; k++) {
      const done = !!(mask & (1 << k)),
        focus = (phase === 'show' || phase === 'highlight' || stealing) && aim === k;
      const x = 200 + 400 * k;
      const color = done ? mint : gold;
      rect(x - 179, 148, 358, 423, focus ? gold : '#27465f', 18);
      rect(x - 167, 161, 334, 397, focus ? '#2c4253' : '#142f48', 10);
      label(data.labels[k].toUpperCase(), x, 216, 52, 303, focus ? gold : paper);
      for (let j = 0; j < 5; j++) {
        const h = barHeight(j, k) * 2;
        rect(x - 139 + 58 * j, 439 - h, 46, h, color, 6);
      }
      rect(x - 143, 453, 286, 4, '#547086');
      label(done ? data.values[k] : '0' + (k + 1), x, 505, 57, 307, color);
    }
  }
  map.needsUpdate = true;
}
// Vesper's label lands on the chart, then flies back onto him if
// Miwl catches the edit. Move a single prop instead of redrawing the deck.
function sticker(parent) {
  const stamp = group(parent);
  const label = texture(512, 218, (c) => {
    c.fillStyle = red;
    c.fillRect(0, 0, 512, 218);
    c.fillStyle = 'white';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '900 118px system-ui';
    c.fillText('VESPER', 256, 106, 468);
  });
  label.userData.shared = false;
  rounded(stamp, 0xfff6da, 0, 0, 0, 1.96, 0.866, 0.039, 0.038, 'light');
  decal(stamp, label, 0, 0, 0.029, 1.836, 0.744);
  bake(stamp, false, false);
  return (room, show, calm) => {
    const back = show.phase === 'react' && show.count === 2 && show.defended && !calm;
    stamp.visible = show.phase === 'steal' || (back && show.elapsed < 1.12);
    if (!stamp.visible) return;
    const age = show.elapsed;
    const hit = back ? smooth(age, 0, 0.48) : 0;
    const slip = back ? smooth(age, 0.59, 1.09) : 0;
    const lane = back ? show.aim : show.tag;
    const pop = calm || back ? 0 : bell(age - 0.14, 0.092) - 0.9 * bell(age, 0.053);
    const host = (room.speaker || room.week.scene.actor) === 'vesper';
    stamp.position.set(
      mix(((lane - 1) * board.width) / 3, host ? 0 : 2.02, hit),
      mix(board.y - 0.23, 1.86, hit) + Math.sin(hit * pi) * 0.68 - slip * 1.36,
      mix(-board.z + 0.075, host ? -38.76 : -39.03, hit) + slip * 0.2,
    );
    stamp.rotation.set(
      -0.35 * Math.sin(hit * pi),
      -0.33 * hit,
      0.14 + 0.06 * pop + hit * (2 * pi - 0.36) - slip * 0.87,
    );
    stamp.scale.setScalar((1 + pop * 0.12 - 0.41 * hit) * (1 - slip));
  };
}
function port(parent) {
  const plug = group(parent);
  rounded(plug, 0xffb232, 0, 0, 0, 0.234, 0.116, 0.238, 0.033);
  block(plug, 0xabbfcf, -0.157, 0, 0, 0.098, 0.068, 0.154, 'metal');
  block(plug, 0x172c45, 0.122, 0, 0, 0.09, 0.085, 0.125);
  for (let i = -1; i <= 1; i++) block(plug, 0x844021, i * 0.047, 0.057, 0, 0.016, 0.008, 0.112);
  bake(plug);
  const lead = group(parent, 1.89, 1.097, -36.65);
  const points = [
    [0, 0, 0],
    [-0.18, 0, 0.17],
    [-0.38, 0, 0.26],
    [-0.63, 0, 0.3],
    [-1, 0.04, 0.3],
  ];
  for (let j = 1; j < points.length; j++) bar(lead, 0x142640, points[j - 1], points[j], 0.032);
  bake(lead);
  rounded(parent, 0x263646, 1.89, 1.061, -36.65, 0.4, 0.059, 0.28, 0.025);
  return (amount) => {
    plug.position.set(mix(1.37, 0.854, amount), 1.137, -36.35);
    lead.scale.x = 1.89 - plug.position.x - 0.12;
    return plug;
  };
}
function pointer(parent) {
  const spot = group(parent);
  ring(spot, 0xff624a, 0, 0, 0, 0.095, 0.023, 'light');
  ball(spot, 0xffffdf, 0, 0, 0, 0.052, 0.052, 0.052, 'light');
  bake(spot, false);
  const hand = new T.Vector3();
  // A thin beam uses the same unlit material as the dot. Avoid compiling
  // a separate line shader on the first interactive frame of the report.
  const ray = group(parent);
  post(ray, 0xff765c, 0, 0, 0, 0.009, 0.009, 1, 6, 'light');
  bake(ray, false);
  const up = new T.Vector3(0, 1, 0);
  const direction = new T.Vector3();
  let x;
  return (show, arm, dt, calm) => {
    const on = ['show', 'highlight', 'steal'].includes(show.phase);
    ray.visible = spot.visible = on;
    if (!on) {
      x = undefined;
      return;
    }
    const target = ((show.aim - 1) * board.width) / 3;
    x = calm || x === undefined ? target : damp(x, target, 24, dt);
    parent.worldToLocal(arm.tip.getWorldPosition(hand));
    spot.position.set(x, board.y - 0.25, -board.z + 0.064);
    spot.scale.setScalar(calm ? 1 : 1 + show.pulse * 2 + 0.075 * Math.sin(show.elapsed * 10));
    direction.subVectors(spot.position, hand);
    ray.position.lerpVectors(hand, spot.position, 0.5);
    ray.scale.y = direction.length();
    ray.quaternion.setFromUnitVectors(up, direction.normalize());
  };
}
function interrupt(parent) {
  const cast = new Map();
  function prepare(id, urgent) {
    let part = cast.get(id);
    if (!part) {
      const s = id === 'byte' ? -1 : 1;
      const rig = group(parent);
      rig.visible = false;
      part = { rig, acting: new Performance(s + 5), build: buildActor(rig, id, s * 2.16, -39.91, -s * 0.35) };
      cast.set(id, part);
    }
    if (!part.move) part.move = buildStep(part.build, urgent);
    return part;
  }
  return (room, show, t, dt, calm) => {
    const id = show.attacker;
    const host = room.speaker || room.week.scene.actor;
    // The link and chart phases cover the build. A resumed presentation
    // can skip them, so finish the current speaker on demand if necessary.
    if (!id && show.active) {
      const next = show.count === 0 ? 'byte' : 'vesper';
      if (next !== host && show.count < 2) prepare(next, false);
    }
    for (const [key, part] of cast) part.rig.visible = id === key && host !== key;
    if (!id || id === host) return;
    const s = id === 'byte' ? -1 : 1;
    const part = prepare(id, true);
    part.rig.visible = true;
    const react = show.phase === 'react';
    const u = show.elapsed;
    const retreat = calm ? 0 : react ? smooth(u, 0.95, 1.53) : 1 - smooth(u, 0, 0.53);
    const interruption = room.cast?.interruption;
    const shock = interruption?.shock || 0;
    const performance = part.acting.update(t, {
      speaking: !react,
      listening: react,
      line: show.phase,
      shock,
      interruption,
      whisper: id === 'byte',
      gaze: -s * 0.53,
      mood: react && show.success ? -1 : 1,
      reduced: calm,
    });
    const run = retreat > 0.035;
    const pose = calm ? 'idle' : run ? 'run' : shock > 0.16 ? 'reflect' : 'order';
    part.move(t, dt, pose, s * (retreat * 4 + shock * 0.18), s * (run ? (react ? 1.4 : -1.4) : -0.33), {
      path: { duration: 0.55 },
      clock: react ? Math.max(0, u - 0.95) : u,
      motion: run ? Math.sin(retreat * pi) : 0,
      stride: retreat * 19,
      acting: performance,
      look: -s * 0.22,
      tug: shock,
      wobble: shock * 0.1 + performance.check * 0.24,
      crownLift: shock * 0.27,
    });
  };
}
export function projector(scene) {
  const floor = group(scene);
  const { keyboard, lid, screen, marker } = notebook(floor);
  marker.visible = false;
  keyboard.position.set(0, 1.061, -36.55);
  const connect = port(floor),
    point = pointer(floor),
    villain = interrupt(floor),
    hold = wingGrip(),
    peel = sticker(floor);
  const map = texture(1200, 600, () => {});
  map.userData.shared = false;
  rounded(
    floor,
    0x0b1725,
    board.x,
    board.y,
    -board.z - 0.09,
    board.width + 0.17,
    board.height + 0.17,
    0.151,
    0.066,
  );
  decal(floor, map, board.x, board.y, -board.z, board.width, board.height);
  bake(floor, false);
  let previous, report;
  return (city, owl, t, dt, seat) => {
    const room = city.office;
    floor.visible = !!room?.projecting;
    if (!floor.visible) return;
    const show = city.desk.show;
    const { phase, elapsed, desk } = show;
    const b = room.site,
      calm = city.settings.reduced;
    floor.position.set(b.x, b.level, -b.z);
    if (report !== desk.task) {
      paintReport(screen, desk);
      report = desk.task;
    }
    const state = [
      desk.task,
      phase,
      show.mask,
      show.aim,
      show.taps,
      show.defended,
      show.mic,
      show.original,
    ].join('/');
    if (state !== previous) {
      paint(map, show);
      previous = state;
    }
    villain(room, show, t, dt, calm);
    peel(room, show, calm);
    const link = phase === 'link',
      plug = phase === 'plug';
    const open = plug ? 0 : link && !calm ? smooth(elapsed, 0, 0.51) : 1;
    lid.rotation.x = mix(pi / 2, -0.134, open);
    const jack = connect(plug ? 0 : link && !calm ? smooth(elapsed, 0.46, 0.81) : 1);
    for (const { s, lift } of owl.limbs) {
      if (show.active) {
        const hit = calm ? 0 : show.pulse * 0.68;
        const press = phase === 'mute' ? hit : 0;
        if (link && !calm) {
          const reach = bell(elapsed - 0.33, 0.265);
          if (s === 1) hold(lift, lid, -0.41, 0.72, reach);
          else hold(lift, jack, 0, 0.078, smooth(elapsed, 0.18, 0.41) * (1 - smooth(elapsed, 0.84, 1.13)));
        } else if (s === 1 || phase === 'mute' || plug) {
          hold(lift, keyboard, -s * 0.49, 0.216 - press * 0.75, seat, 0.14);
        } else if (!show.attacker || phase === 'steal') {
          const up = phase === 'finish' ? 1 - smooth(elapsed, 0.2, 1) : 1;
          lift.shoulder.rotation.z += (1.76 + hit) * up;
          lift.shoulder.rotation.y -= (1.18 + 0.25 * (1 - show.aim)) * up;
          lift.shoulder.rotation.x -= 0.53 * up;
          lift.hand.rotation.y -= 0.35 * up;
        }
      }
      if (s === -1) point(show, lift, dt, calm);
    }
  };
}

// Pull back from the HDMI connector to a centred view so the three hit
// areas on the screen are equally wide even on a portrait phone.
export function framePresentation(city, lens, aim, seat, tight) {
  const { site: b, presenting: show } = city.office;
  const { phase, elapsed } = show;
  const calm = city.settings.reduced;
  const wide = phase === 'plug' ? 0 : phase === 'link' && !calm ? smooth(elapsed, 0.54, 1.16) : 1;
  const weight = phase === 'finish' && !calm ? 1 - smooth(elapsed, 0.55, 1.32) : seat;
  const z = mix(31.3, 32.6, tight);
  const depth = board.z - z;
  const level = mix(2.82, 3.12, tight);
  const field = Math.max(39, (2 * Math.atan(board.width / (2 * depth * lens.aspect * 0.88)) * 180) / pi);
  const eye = lens.position;
  lens.clearViewOffset();
  eye.x = mix(eye.x, b.x + mix(2.88 + tight * 0.44, 0.49 * (1 - tight), wide), weight);
  eye.y = mix(eye.y, b.level + mix(2.91, mix(3.43, 3.12, tight), wide), weight);
  eye.z = mix(eye.z, -b.z - mix(34.36, z, wide), weight);
  aim.x = mix(aim.x, b.x + mix(0.28 + tight * 0.21, 0, wide), weight);
  aim.y = mix(aim.y, b.level + mix(1.48, level, wide), weight);
  aim.z = mix(aim.z, -b.z - mix(36.04, board.z, wide), weight);
  // A reaction shot fits inside the existing response interval. Return
  // to the centred camera before the next chart becomes interactive.
  if (!calm && phase === 'react' && show.attacker) {
    const byte = show.attacker === 'byte';
    const side = byte ? -1 : 1;
    const host = show.attacker === (city.office.speaker || city.office.week.scene.actor);
    const beat = smooth(elapsed, byte ? 0.01 : 0.09, byte ? 0.39 : 0.58) * (1 - smooth(elapsed, 0.92, 1.48));
    const x = host ? 0 : side * 2.16;
    eye.x = mix(eye.x, b.x + x - side * (host ? 1.34 : 0.66), beat);
    eye.y = mix(eye.y, b.level + 2.22, beat);
    eye.z = mix(eye.z, -b.z - 35.91 + 0.98 * tight, beat);
    aim.x = mix(aim.x, b.x + x - side * 0.07, beat);
    aim.y = mix(aim.y, b.level + (byte ? 1.54 : 1.66), beat);
    aim.z = mix(aim.z, -b.z - 39.81, beat);
    lens.fov = mix(mix(lens.fov, field, weight), 39 + 18 * tight, beat);
    lens.lookAt(aim);
    return;
  }
  lens.lookAt(aim);
  lens.fov = mix(lens.fov, mix(42 + tight * 25, field, wide), weight);
}
