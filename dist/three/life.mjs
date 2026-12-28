import {
  T,
  group,
  bake,
  block,
  rock,
  shadow,
  damp,
  pi,
  angleTo,
  clamp,
  lean,
  compact,
  software,
  meshCopies,
  buildStep,
} from './mesh.mjs';
import { Performance, conversation } from './acting.mjs';
import { bell } from './surface.mjs';
import { employee } from './furniture.mjs';
import { buildByte } from './byte.mjs';
import { buildBramble } from './bramble.mjs';
import { buildVesper } from './vesper.mjs';

// Sample a single joint hierarchy per wardrobe, then draw the same part
// on every visible pedestrian in one call. No per-frame geometry rebuild.
function instances(parent, capacity, style, distant) {
  const model = group(null);
  let pose;
  if (distant) {
    const suit = [0x384982, 0x8d304f, 0x146563, 0x58395d, 0x425674][style];
    const fur = [0xf19541, 0xc9a192, 0x9085c1, 0xbd7132, 0x8695af][style];
    rock(model, suit, 0, 0.71, 0, 0.339, 0.41, 0.262);
    rock(model, fur, 0, 1.25, 0, 0.411, 0.401, 0.364);
    const legs = [];
    for (const s of [-1, 1]) {
      rock(model, fur, s * 0.243, 1.564, 0, 0.121, 0.166, 0.106);
      rock(model, 0x252337, s * 0.138, 1.26, 0.329, 0.076, 0.092, 0.055);
      const leg = group(model, s * 0.13, 0.55, 0);
      block(leg, 0x232846, 0, -0.25, 0, 0.178, 0.51, 0.191);
      legs.push(bake(leg, false, false));
    }
    bake(model, false, false);
    pose = (t, _, a) => {
      legs[0].rotation.x = -(legs[1].rotation.x = 0.54 * Math.sin(a.steps) * a.motion);
    };
  } else pose = employee(model, 0, 0, style, 0, false, 'walk');
  const parts = [];
  model.traverse((node) => {
    if (!node.isMesh) return;
    if (software) {
      parts.push({ node, copies: meshCopies(parent, node.geometry, node.material) });
      return;
    }
    const mesh = new T.InstancedMesh(node.geometry, node.material, capacity);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.count = 0;
    parent.add(mesh);
    parts.push({ node, mesh });
  });
  let count = 0;
  return {
    add(a, t, x, y, z, yaw, action, performance) {
      pose(t, false, action, performance);
      model.position.set(x, y, -z);
      model.rotation.y = yaw;
      model.scale.setScalar(0.94 + 0.035 * (a.id % 4));
      model.updateMatrixWorld(true);
      for (const part of parts) {
        if (part.copies) part.copies.add(part.node.matrixWorld);
        else part.mesh.setMatrixAt(count, part.node.matrixWorld);
      }
      count++;
    },
    flush() {
      for (const { mesh, copies } of parts) {
        if (copies) {
          copies.flush();
          continue;
        }
        mesh.visible = count > 0;
        mesh.count = count;
        if (count) mesh.instanceMatrix.needsUpdate = true;
      }
      count = 0;
    },
  };
}

function* rival(parent, name) {
  const holder = group(parent);
  holder.visible = false;
  const rig = group(holder);
  const scale = { byte: 0.617, bramble: 0.624, vesper: 0.564 }[name];
  rig.scale.setScalar(scale);
  const animate = yield* { byte: buildByte, bramble: buildBramble, vesper: buildVesper }[name](rig, true);
  const performance = new Performance(name.length);
  let swivel = 0;
  shadow(holder, 1.96, 1.63).position.y = 0.034;
  return {
    holder,
    update(a, r, t, dt, line, partner, level = r.site.level) {
      const reply = line?.actor === a;
      const approach = Math.atan2(r.p.x - a.x, a.z - r.p.z);
      const hit = t - (a.stuckAt ?? -100) - 0.6;
      const caught = !r.reduced && hit > -0.38 && hit < 3.8;
      const facing = partner && !caught ? Math.atan2(partner.x - a.x, a.z - partner.z) : approach;
      const watch = reply || partner || caught;
      const attention = angleTo(a.yaw, facing);
      swivel +=
        angleTo(swivel, !r.reduced && watch ? attention * (0.75 - 0.44 * a.motion) : 0) *
        (1 - Math.exp(-dt * 9));
      const yaw = angleTo(a.yaw + swivel, facing);
      holder.position.set(r.site.x + a.x, level, -r.site.z - a.z);
      const jolt = caught && hit > 0 && hit < 0.95 ? Math.sin(hit * 16) * Math.exp(-5 * hit) : 0;
      // Vesper follows the stolen label, recoils on impact and checks
      // whether Miwl saw it. The crown settles after the head does.
      const shock = a.impact?.shock ?? (caught ? bell(hit - 0.12, 0.19) + 0.54 * bell(hit - 0.63, 0.16) : 0);
      const acting = performance.update(t, {
        speaking: reply,
        listening: !!partner && !reply,
        line,
        whisper: !!(partner || a.boss === 'byte'),
        aside: partner && !caught && line?.type === 'gossip' ? -1 : 0,
        shock,
        gaze: watch ? yaw + (caught ? bell(hit - 0.51, 0.19) : 0) : 0,
        mood: caught || line?.type === 'reply' ? -1 : 0,
        reduced: r.reduced,
      });
      acting.flinch = caught ? bell(hit - 0.025, 0.053) : 0;
      rig.rotation.set(-jolt * 0.44, a.yaw + swivel + 0.53 * jolt, jolt * 0.24);
      rig.position.y = 0.024 * a.motion * (1 - Math.cos(a.steps * 2)) + 0.46 * Math.max(0, jolt);
      if (a.impact) {
        const { down, calm } = a.impact;
        acting.flinch = shock;
        rig.rotation.order = 'YXZ';
        rig.rotation.x -= down * (calm ? 0.17 : 1.39);
        rig.position.y += calm ? 0 : 0.49 * down + 0.17 * shock;
      }
      animate(
        {
          phase: reply ? 'order' : 'idle',
          clock: t % 2.07,
          warning: 1.94,
          pass: { dir: 1 },
          motion: a.motion,
          stride: a.steps,
          acting,
          crownLift: caught ? bell(hit - 0.23, 0.139) : 0,
          wobble: caught && hit > 0 ? Math.sin(hit * 22) * Math.exp(-hit * 4) * 0.58 : 0,
        },
        t,
        dt,
        watch ? clamp(yaw, -0.94, 0.94) : Math.abs(yaw) < 1.46 ? yaw : 0,
      );
    },
  };
}
export function* population(parent, city) {
  const life = city.life,
    guests = new Map();
  // The rig is shared by wardrobe, but the timing belongs to
  // the person. Two people in the same suit can have opposite reactions.
  const performances = new WeakMap();
  const capacity = life.blocks.reduce((n, z) => n + z.all.length, 0) + 3;
  const batches = [];
  for (const far of [false, true]) {
    const row = [];
    for (let i = 0; i < 5; i++) {
      row.push(instances(parent, capacity, i, far));
      yield;
    }
    batches.push(row);
  }
  const projected = new T.Vector3(),
    pv = new T.Matrix4();
  const lobby = group(parent);
  // Reuse the sofa for a private huddle. Cache each seated pose per wardrobe.
  const lounge = [0, 1].map((i) => {
    const rigs = new Map();
    let last,
      turn = 0,
      clock = 0;
    return (p, t, chatting, partner) => {
      if (
        p?.fired ||
        p?.vacant ||
        p?.boss ||
        p?.commuting ||
        (city.pool.arrival && city.people.roster.get(p?.staffId)?.a.commuting)
      ) {
        if (last) last.holder.visible = false;
        last = null;
        return;
      }
      const style = p?.style ?? 1 + i;
      if (!rigs.has(style)) {
        const holder = group(lobby);
        rigs.set(style, {
          holder,
          pose: employee(holder, 4.95 + i * 1.42, -5.965, style, i ? -0.56 : 0.56, true, 'witness'),
        });
      }
      const next = rigs.get(style);
      if (last !== next) {
        if (last) last.holder.visible = false;
        next.holder.visible = true;
        last = next;
      }
      const speaking = life.bubble?.actor === p || chatting;
      const listening = !!partner && life.bubble?.actor === partner;
      const hit = t - (partner?.stuckAt ?? -100) - 0.6;
      const caught = hit > -0.36 && hit < 3.8;
      const target =
        (i ? 1 : -1) *
        (p?.attentive || chatting || caught ? 0.61 : p?.whisper || listening || speaking ? -0.23 : 0);
      turn = city.settings.reduced ? target : damp(turn, target, 6, Math.max(0, t - clock));
      clock = t;
      next.pose(t, false, {
        impact: p?.impact,
        speaking,
        listening,
        line: life.bubble,
        whisper: !chatting && !caught,
        aside: !caught && !chatting && life.bubble?.type === 'gossip' ? (i ? -1 : 1) : 0,
        sharedAge: city.office.whisperAge,
        gesture: speaking ? 1 : 0,
        turn,
        gaze: caught ? (hit < 0.44 ? 0.86 : -0.32) : speaking ? 0.26 - i * 0.52 : 0,
        shock: caught ? bell(hit - 0.19, 0.17) : 0,
        laugh: caught ? bell(hit - 0.93, 0.47) : 0,
        mood: caught ? 1 : 0,
        ...(chatting ? city.office.chatPose : null),
        reduced: city.settings.reduced,
      });
    };
  });
  const room = group(parent);
  // On the first commute the player meets Vesper in reception. Assemble
  // him in the same time slices as the city while the player is at home.
  if (city.routine.opening) guests.set('vesper', yield* rival(room, 'vesper'));
  const waiting = new Map();
  function prepare(name, urgent = false) {
    if (guests.has(name)) return;
    if (!waiting.has(name)) waiting.set(name, rival(room, name));
    const ready = buildStep(waiting.get(name), urgent);
    if (ready) {
      waiting.delete(name);
      guests.set(name, ready);
    }
  }
  let previous = -1;
  return (t, dt, lens, pressure = 0) => {
    const { office: r, p } = city;
    const floor = r && life.floors[r.site.id];
    const atGround = !r || r.height < 0.4;
    const whispers = city.plots.sofa;
    const live = city.people.talking;
    const exchange = r?.chatPose ?? conversation(city.people);
    pv.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse);
    const add = (a, x, y, z) => {
      if (
        a.fired ||
        a.commuting ||
        city.pool.away(a.staffId) ||
        whispers?.some((visitor) => visitor.staffId === a.staffId)
      )
        return;
      const activity = city.after.game;
      if (
        activity &&
        (activity.person.a === a ||
          (Math.abs(activity.origin.x - x) < 2.8 && Math.abs(activity.origin.z - z) < 2.5))
      )
        return;
      const distance = Math.hypot(p.x - x, p.y - y, p.z - z);
      if (distance > 90 - pressure * 12) return;
      // Make room for the beak and glasses during a close conversation.
      // Only the rendered rig moves. Navigation and talk range stay put.
      if (a === live && distance < 1.5) {
        const ease = clamp((1.5 - distance) / Math.max(0.25, distance), 0, 0.59);
        x += (x - p.x) * ease;
        z += (z - p.z) * ease;
      }
      projected.set(x, y + 0.9, -z).applyMatrix4(pv);
      if (projected.z > 1 || projected.z < 0 || Math.abs(projected.x) > 1.26 || Math.abs(projected.y) > 1.33)
        return;
      // A walker passing directly under the lens shouldn't hide Miwl.
      if (distance < 7 && Math.hypot(lens.position.x - x, lens.position.z + z) < 1.28) return;
      if (a.frame === previous) {
        a.drawX = damp(a.drawX, x, 33, dt);
        a.drawZ = damp(a.drawZ, z, 33, dt);
        a.turn += angleTo(a.turn, a.yaw) * (1 - Math.exp(-dt * 26));
      } else {
        a.drawX = x;
        a.drawZ = z;
        a.turn = a.yaw;
      }
      a.frame = t;
      const far = !a.impact && distance > Math.min(lean ? 14 : compact ? 19 : 26, 26 - 5 * pressure);
      let performance;
      let action = a;
      if (!far) {
        performance = performances.get(a);
        if (!performance) {
          performance = new Performance(a.id % 17);
          performances.set(a, performance);
        }
        const gossip = !live && !r && life.nearby?.pair.includes(a) && life.bubble;
        const speaking = live === a || gossip?.actor === a;
        const aside = gossip && !speaking ? clamp(angleTo(a.turn, Math.atan2(p.x - x, z - p.z)), -1, 1) : 0;
        action = {
          impact: a.impact,
          shock: a.impact?.shock,
          motion: a.motion,
          steps: a.steps,
          speaking,
          listening: !!gossip && !speaking,
          whisper: !!gossip,
          aside: gossip ? (a === life.nearby.pair[0] ? 1 : -1) : 0,
          line: gossip || null,
          gesture: speaking ? 0.83 : a.gesture,
          gaze: aside * bell((life.elapsed % 3.7) - 1.4, 0.56),
          ...(live === a ? exchange : null),
          reduced: city.settings.reduced,
        };
      }
      const hit = a.impact;
      const yaw = hit && !hit.calm ? a.turn + angleTo(a.turn, hit.heading) * hit.down : a.turn;
      batches[+far][a.style].add(a, t, a.drawX, y, a.drawZ, yaw, action, performance);
    };
    for (const zone of life.blocks) {
      if (Math.abs(zone.b.x - p.x) > 108 || Math.abs(zone.b.z + 21 - p.z) > 123 || p.y > 90) continue;
      for (const a of zone.all) add(a, a.x, 0, a.z);
    }
    lobby.visible = !!r && atGround;
    if (lobby.visible) {
      lobby.position.set(r.site.x, 0.157, -r.site.z);
      for (const a of floor.lobby) add(a, r.site.x + a.x, 0, r.site.z + a.z);
      const pair = whispers ?? floor.colleagues;
      lounge.forEach((pose, i) => pose(pair[i], t, !!r.chat && r.chat === pair[i], pair[1 - i]));
    }
    // Reuse the walking villain rig for the approach in reception.
    const approach = lobby.visible && whispers?.[1]?.boss ? whispers[1] : null;
    const guest = approach ?? (r && !r.atLunch && r.height > 0.76 && r.p.z < 33 ? floor.visitor : null);
    // The player crosses the street before seeing Vesper at the sofa.
    // Prepare the upstairs visitor while the lobby or lift is in view.
    if (!r && city.firstShift.street && !city.firstShift.resolved) {
      const site = city.shuttle.site;
      if (Math.hypot(p.x - site.x, p.z - site.z) < 32) prepare('vesper');
    } else if (r && !r.upper && r.p.z > 3) prepare(floor.visitor.boss);
    // Keep the visitor out of the close-up when standing between
    // the camera and a coworker at a workstation.
    const inShot =
      guest &&
      r?.chat?.place &&
      Math.hypot(lens.position.x - r.site.x - guest.x, lens.position.z + r.site.z + guest.z) <
        (lens.aspect < 0.9 ? 8.3 : 5.3);
    room.visible = !!guest && !inShot;
    if (room.visible) {
      prepare(guest.boss, true);
      for (const [name, c] of guests) c.holder.visible = name === guest.boss;
      guests
        .get(guest.boss)
        .update(guest, r, t, dt, life.bubble, approach && whispers[0], approach ? 0 : r.site.level);
      if (!approach) add(floor.courier, r.site.x + floor.courier.x, r.site.level, r.site.z + floor.courier.z);
    }
    previous = t;
    for (const lod of batches) for (const batch of lod) batch.flush();
  };
}
