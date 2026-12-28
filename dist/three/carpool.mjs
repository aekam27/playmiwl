import { group, block, ball, post, bake, pi, clamp } from './mesh.mjs';
import { sign, mix } from './surface.mjs';
import { poster } from './prints.mjs';
import { passenger, posePassenger } from './passenger.mjs';
import { arrivingCrew } from './office-arrival.mjs';
import { employee } from './furniture.mjs';
import { homes } from '../carpool.mjs';

const smooth = (n) => {
  const t = clamp(n, 0, 1);
  return t * t * (3 - 2 * t);
};
function apartment(parent, h, index) {
  const g = group(parent, h.x, 0, -h.z);
  const frame = 0x183045,
    stone = 0xe4c5a3,
    gold = 0xffda8f;
  block(g, stone, 0, h.h / 2, 0, h.w, h.h, h.d);
  block(g, h.color, 0, h.h / 2, -2.36, 3.14, h.h, 0.21);
  block(g, frame, 0, h.h - 0.085, 0, 9.98, 0.25, 5.2);
  block(g, frame, 0, 1.23, -2.56, 2, 2.48, 0.12);
  // The end walls look down Quay Road. Replace two bays with a lit
  // enamel advertisement, keeping the original curb and roof clear.
  const adSide = [1, 0, 1, 0, -1, -1, 0, -1][index];
  if (adSide) {
    const wall = group(g, adSide * h.w * 0.5, 0, 0);
    wall.rotation.y = (adSide * pi) / 2;
    block(wall, h.color, 0, 2.923, 0, h.d - 0.34, 5.82, 0.04);
    for (const s of [-1, 1]) {
      block(wall, stone, s * (h.d * 0.5 - 0.23), 2.94, 0.034, 0.186, 5.81, 0.113);
      block(wall, frame, 0, 2.97 + s * 2.744, 0.038, h.d, 0.134, 0.137);
    }
    poster(wall, [0, 1, 3, 2, 1, 2, 0, 3][index], 0, 2.95, 0.129, 3.49);
    bake(wall, false);
  }
  for (const d of [-1, 1]) {
    block(g, 0x284761, d * 0.45, 1.22, -2.65, 0.833, 2.24, 0.08);
    block(g, 0xffb867, d * 0.45, 1.52, -2.697, 0.635, 1.335, 0.03, 'light');
    block(g, stone, d * 0.12, 0.911, -2.745, 0.046, 0.44, 0.082, 'metal');
    const x = d * 1.83;
    post(g, frame, x, 0.29, -2.85, 0.28, 0.39, 0.554, 8);
    ball(g, 0x236252, x, 0.908, -2.85, 0.44, 0.605, 0.44);
    ball(g, 0x549466, x, 0.98, -2.964, 0.38, 0.49, 0.42);
  }
  for (let j = 0; j < Math.round((h.h - 1) / 2.62); j++) {
    const y = 1.73 + j * 2.62;
    // The end walls face the main drive along Quay Road. Recess the
    // glazing, with a sill, roller shade and narrow vertical reveals.
    for (const s of [-1, 1]) {
      if (s === adSide && j < 2) continue;
      const x = (s * h.w) / 2;
      for (const z of [-1.21, 1.21]) {
        const open = (h.x + j + s + Math.sign(z)) % 3 === 0;
        block(g, frame, x, y, z, 0.098, 1.91, 1.54);
        block(
          g,
          open ? 0xffdb96 : 0x426181,
          x + s * 0.051,
          y,
          z,
          0.032,
          1.68,
          1.34,
          open ? 'light' : 'paint',
        );
        block(g, frame, x + s * 0.084, y, z, 0.038, 1.68, 0.069);
        block(g, h.color, x + s * 0.108, y + 0.86, z, 0.31, 0.113, 1.71);
        block(g, stone, x + s * 0.08, y - 0.96, z, 0.25, 0.133, 1.74);
        if (!open) block(g, 0xa7c5c4, x + s * 0.09, y + 0.59, z, 0.048, 0.39, 1.375);
      }
      block(g, frame, x, y + 1.22, 0, 0.14, 0.082, h.d);
    }
    for (const side of [-1, 0, 1]) {
      if (!j && !side) continue;
      const x = side * 3.17;
      block(g, frame, x, y, -2.51, 2.15, 1.95, 0.26);
      for (const d of [-1, 1]) {
        const lit = (Math.abs(h.x) + j + side * 3 + d) % 4 !== 0;
        block(
          g,
          lit ? ((j + side) % 2 ? 0xffc573 : 0xffe6ae) : 0x294457,
          x + d * 0.496,
          y,
          -2.65,
          0.892,
          1.65,
          0.06,
          lit ? 'light' : 'paint',
        );
        block(g, 0xc19077, x + d * 0.851, y, -2.713, 0.16, 1.664, 0.085);
      }
      block(g, h.color, x, y - 0.945, -2.72, 2.39, 0.135, 0.48);
      if (!j) {
        for (let k = -4; k <= 4; k++) {
          const hue = k % 2 ? 0xffeac8 : h.color;
          block(g, hue, x + k * 0.288, y + 0.986, -2.898, 0.29, 0.088, 0.753).rotation.x = -0.347;
          block(g, hue, x + k * 0.288, y + 0.79, -3.23, 0.29, 0.176, 0.05);
        }
      }
      if (j) {
        block(g, frame, x, y - 0.78, -2.98, 2.39, 0.082, 0.068);
        block(g, frame, x, y - 0.31, -2.98, 2.39, 0.07, 0.068);
        for (const dx of [-1, -0.5, 0, 0.5, 1]) block(g, frame, x + dx, y - 0.62, -2.98, 0.04, 0.632, 0.042);
      }
    }
    block(g, stone, 0, y + 1.25, -2.46, 9.7, 0.139, 0.25);
  }
  block(g, frame, 0, 2.73, -2.94, 3.36, 0.7, 1.36);
  block(g, gold, 0, 2.397, -3.45, 3.13, 0.038, 0.148, 'light');
  sign(g, h.building.toUpperCase(), 0, 2.73, -3.635, 3.28, 0.656).rotation.y = pi;
  return bake(g, false);
}

// Cache a rig by appearance and seat. We only pose visible people. A
// passenger attached to the chassis shares its suspension, lean and yaw.
export function* passengers(scene, m, car) {
  const blocks = [];
  for (const [i, h] of homes.entries()) {
    blocks.push(apartment(scene, h, i));
    yield;
  }
  const cache = new Map();
  const arrival = arrivingCrew(scene);
  const turns = [0, 0];
  let lastPose = 0;
  const tags = [0, 1].map(() => {
    const marker = sign(scene, '', 0, 0, 0, 1.72, 0.387, '#ffdf8b', '#13223f');
    marker.visible = false;
    return marker;
  });
  const pose = (style, seat, inCar) => {
    const key = style + seat * 5;
    if (!cache.has(key)) cache.set(key, passenger(scene, style));
    const obj = cache.get(key);
    const parent = inCar ? car.chassis : scene;
    if (obj.g.parent !== parent) parent.add(obj.g);
    obj.g.visible = true;
    return obj;
  };
  return (t, lens) => {
    for (const b of blocks) b.visible = Math.abs(m.p.x - b.position.x) < 126 && m.p.z < 110;
    for (const { g } of cache.values()) g.visible = false;
    for (const tag of tags) tag.visible = false;
    const p = m.pool,
      a = p.animation,
      v = m.car,
      game = m.after.game;
    arrival(p.arrival, m, t, pose, lens);
    if (!p.trip || m.office) return;
    if (game) {
      const other = p.atVenue && p.companion;
      if (other && !game.fight && game.origin === p.venue) {
        const style = other.style % 5,
          key = style + (game.seated ? 15 : 10);
        if (!cache.has(key)) {
          const g = group(scene);
          cache.set(key, { g, act: employee(g, 0, 0, style, 0, !!game.seated) });
        }
        const { g, act } = cache.get(key);
        g.visible = true;
        const beat = t * (game.kind === 'party' ? 6.55 : 5.46);
        g.position.set(
          game.origin.x + (game.social ? 0 : 0.245 * Math.sin(beat)),
          0.07,
          -game.origin.z - (game.seated ? 1.35 : 1.5),
        );
        g.rotation.set(0, 0.31 * Math.sin(t * 1.44), 0);
        g.scale.setScalar(1);
        act(
          t + 0.4,
          false,
          game.social
            ? {
                gesture: 0.46,
                turn: 0.26 * Math.cos(t * 1.44),
                listening: true,
                line: Math.floor(game.t / 3.4),
                mood: 0.73,
                laugh: Math.max(0, Math.sin(game.t * 1.83 - 1.95)) ** 6,
                reduced: m.settings.reduced,
              }
            : { dance: true, motion: 0.81, steps: beat + 0.42 },
        );
      }
      return;
    }
    const blend = m.settings.reduced ? 1 : 1 - Math.exp(-Math.max(0, t - lastPose) * 7);
    lastPose = t;
    const first = Math.min(...p.trip.ids);
    const aboard = p.aboard,
      chat = m.rideTalk.conversation,
      groupTalk = chat?.group,
      speaker = groupTalk?.finished ? undefined : chat?.p.id;
    for (const [index, id] of p.trip.ids.entries()) {
      const person = m.people.roster.get(id),
        style = person.style % 5;
      if (p.stage === 'drop' && index < p.trip.index) continue;
      const side = p.seatSide(id);
      const r = a?.[side];
      const seat = id === first ? 0 : 1;
      if (r) {
        const actor = pose(style, seat, true);
        const calm = m.settings.reduced;
        const goodbye = !r.enter && p.stage === 'drop';
        const wave = calm
          ? 0
          : r.enter
            ? 1 - smooth(r.walk * 3)
            : goodbye
              ? smooth((r.walk - 0.16) * 4) * (1 - smooth((r.walk - 0.79) * 6))
              : 0;
        actor.act(t, false, {
          motion: calm ? 0 : r.pace,
          steps: r.stride,
          raise: wave * (1 + 0.126 * Math.sin(t * 8)),
          mood: 0.38 + 0.49 * wave,
          turn: goodbye ? side * wave * 0.57 : 0,
          gaze: goodbye ? side * wave : 0,
          reduced: calm,
        });
        posePassenger(actor, car, side, r, calm);
        continue;
      }
      if (aboard.includes(id)) {
        if (!car.root.visible) continue;
        const actor = pose(style, seat, true);
        const speaking = id === speaker;
        const chatting = m.settings.reduced ? 0 : Math.max(0, Math.cos(t * 2.24 + index * pi));
        const turn = groupTalk
          ? groupTalk.turn === 2 || groupTalk.finished
            ? 0.09
            : 0.214 + (speaking ? 0.062 : 0.047) * chatting
          : speaking
            ? -0.42 - 0.082 * chatting
            : 0.16 + 0.26 * chatting;
        turns[seat] = mix(turns[seat], side * turn, blend);
        const record = chat?.record;
        const change = groupTalk && record ? record.changes?.[groupTalk.ids.indexOf(id)] : record?.sign;
        const toward = groupTalk && groupTalk.turn !== 2 && !groupTalk.finished ? side : -side;
        actor.act(t, false, {
          turn: turns[seat],
          gesture: speaking ? 0.61 * chatting : 0.095 * chatting,
          speaking: speaking && !m.settings.reduced,
          listening: speaker != null && !speaking,
          line: chat?.line,
          mood: change ? Math.sign(change) : groupTalk && !speaking ? -0.58 : clamp(person.trust / 3, -1, 1),
          gaze: chat ? toward * (groupTalk ? 0.42 : 0.54) : 0,
          reduced: m.settings.reduced,
        });
        posePassenger(actor, car, side, null, m.settings.reduced);
        continue;
      }
      const q = p.waiting(id);
      if (Math.hypot(q.x - m.p.x, q.z - m.p.z) > 59) continue;
      const { g, act, rig, shade } = pose(style, seat, false);
      const { x, z } = q;
      g.position.set(x, 0.056, -z);
      g.rotation.set(0, Math.atan2(v.x - x, z - v.z), 0);
      g.scale.setScalar(0.98);
      shade.visible = true;
      shade.position.y = 0.026;
      shade.material.opacity = 0.61;
      for (const { leg } of rig.legs) {
        leg.visible = true;
        leg.rotation.y = leg.rotation.z = 0;
      }
      act(t, !m.settings.reduced, { gesture: 0.24, reduced: m.settings.reduced });
      const tag = tags[index];
      tag.updateLabel(person.first);
      tag.position.set(x, 2.3 + 0.041 * Math.sin(t * 3), -z);
      tag.quaternion.copy(lens.quaternion);
      tag.visible = true;
    }
  };
}
