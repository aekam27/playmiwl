// Sight gags follow the existing city controls. Everything in this file
// belongs to the view, so no effects, timers or jokes enter career saves.
import { group, rounded, block, ball, bar, bake, ring, post, pi, damp, clamp, angleTo } from './mesh.mjs';
import { bell } from './surface.mjs';
const ease = (n) => {
  const x = clamp(n, 0, 1);
  return x * x * (3 - 2 * x);
};

// Rigid props share one set of animated wings. Only make the parts for
// a given workday when they are actually seen.
function parcel(parent, prop) {
  const env = group(parent);
  if (prop === 'calendar' || prop === 'invite') {
    rounded(env, 0xfff4db, 0, 0, 0, 0.807, 0.681, 0.095, 0.042);
    rounded(env, 0xe73942, 0, 0.221, 0.036, 0.819, 0.25, 0.098, 0.035);
    for (const s of [-1, 1])
      ring(env, 0xffce66, 0.231 * s, 0.345, 0.029, 0.066, 0.022, 'metal').rotation.y = 0.8;
    if (prop === 'invite') {
      // A calendar invite takes “decline” badly.
      for (const s of [-1, 1]) {
        ball(env, 0x0f203b, 0.159 * s, -0.051, 0.066, 0.05, 0.069, 0.032);
        bar(env, 0x0f203b, [0.047 * s, 0.02, 0.077], [0.279 * s, 0.122, 0.078], 0.026);
      }
      bar(env, 0x802128, [-0.122, -0.239, 0.081], [0, -0.169, 0.081], 0.022);
      bar(env, 0x802128, [0, -0.169, 0.081], [0.122, -0.239, 0.081], 0.022);
      return bake(env, false, false);
    }
    ring(env, 0x14335b, 0, -0.09, 0.071, 0.16, 0.027);
    bar(env, 0x193559, [0, -0.09, 0.095], [-0.122, -0.09, 0.095], 0.02);
    bar(env, 0xce3530, [0, -0.09, 0.096], [0, 0.031, 0.096], 0.019);
    return bake(env, false, false);
  }
  if (prop === 'badge') {
    for (const s of [-1, 1]) bar(env, 0x54eac7, [s * 0.051, 0.315, 0], [s * 0.196, 0.523, -0.126], 0.027);
    rounded(env, 0x087a93, 0, 0, 0, 0.729, 0.711, 0.072, 0.043);
    rounded(env, 0xfff5da, 0, -0.018, 0.037, 0.621, 0.546, 0.032, 0.016);
    block(env, 0xffce62, 0, 0.317, 0.041, 0.216, 0.087, 0.028, 'metal');
    ball(env, 0xf58825, 0, 0.053, 0.093, 0.192, 0.156, 0.079);
    for (const s of [-1, 1]) {
      ring(env, 0x512f27, 0.086 * s, 0.058, 0.176, 0.079, 0.018);
      ball(env, 0x202339, 0.081 * s, 0.062, 0.176, 0.031);
    }
    for (let i = 0; i < 11; i++)
      block(env, 0x102337, (i - 5) * 0.042, -0.194, 0.064, i % 2 ? 0.015 : 0.033, 0.076, 0.009);
    return bake(env, false, false);
  }
  if (prop === 'snack') {
    post(env, 0xf59927, 0, 0.093, 0, 0.424, 0.034, 0.626, 4).rotation.y = pi / 2;
    for (const s of [-1, 1])
      for (let k = 0; k < 7; k++) {
        ball(env, 0xffbe39, s * (0.397 - 0.057 * k), -0.2 + 0.091 * k, 0, 0.066, 0.074, 0.044);
      }
    for (const s of [-1, 1]) {
      ball(env, 0x48242a, 0.108 * s, -0.061, 0.219, 0.034, 0.049, 0.034);
      ball(env, 0xffdd6b, 0.159 * s, -0.093, 0.162, 0.035, 0.02, 0.023);
    }
    bar(env, 0x82361c, [-0.05, -0.096, 0.279], [0.05, -0.096, 0.279], 0.013);
    return bake(env, false, false);
  }
  const white = 0xfff1c6,
    shadow = 0xaa5730;
  rounded(env, white, 0, 0, 0, 0.83, 0.506, 0.068, 0.031);
  for (const s of [-1, 1]) {
    bar(env, shadow, [0, -0.068, 0.045], [s * 0.385, 0.226, 0.045], 0.018);
    bar(env, 0xe3a055, [s * 0.079, -0.024, 0.041], [s * 0.381, -0.22, 0.041], 0.011);
  }
  ball(env, 0xd52c26, 0.348, 0.193, 0.05, 0.178, 0.178, 0.051, 'light');
  block(env, 0xffffff, 0.348, 0.229, 0.108, 0.043, 0.143, 0.007, 'light');
  ball(env, 0xffffff, 0.348, 0.108, 0.11, 0.025, 0.025, 0.012, 'light');
  return bake(env, false, false);
}

function mail(parent, i) {
  const env = group(parent);
  const bodies = new Map();
  let previous;
  const tips = [-1, 1].map((s) => {
    const wing = group(env, 0.401 * s, 0.06, 0);
    for (let j = 0; j < 3; j++) {
      const x = (0.192 - j * 0.036) * s;
      ball(
        wing,
        j === 0 ? 0xffce62 : 0xfff9e8,
        x,
        0.038 - 0.084 * j,
        0,
        0.23 - 0.033 * j,
        0.065,
        0.026,
      ).rotation.z = s * (0.29 - j * 0.18);
    }
    return bake(wing, false, false);
  });
  return (t, age, fly, air, speed, drift, prop, braked) => {
    const a = age - i * 0.29;
    // Fly starts on the player's brake or turbo input, even if the props
    // have only just caught up. Otherwise let them fall away on their own.
    const release = Math.max(ease((a - 3.45) / 0.8), ease(fly));
    env.visible = a > 0 && release < 1;
    if (!env.visible) return;
    if (previous !== prop) {
      if (previous) bodies.get(previous).visible = false;
      if (!bodies.has(prop)) bodies.set(prop, parcel(env, prop));
      bodies.get(prop).visible = true;
      previous = prop;
    }
    const s = i % 2 ? 1 : -1;
    const approach = ease(a / 0.62);
    const f = t * 4.3 + i * 1.81;
    const lift = prop === 'snack' ? 0.51 * Math.abs(Math.sin(f * 1.24)) - 0.16 : 0.17 * Math.cos(f);
    const tilt =
      prop === 'badge'
        ? 0.39 * Math.sin(f * 1.4)
        : prop === 'calendar'
          ? 0.14 * Math.tanh(5 * Math.sin(f * 1.5))
          : 0.16 * Math.sin(f);
    const spread = (i === 2 ? 1.33 : 1.06) * (air ? 1.03 : 1.37);
    const x = s * (spread + 0.42 * (1 - approach) + 0.176 * Math.sin(f * 0.8) + release * 1.6);
    env.position.set(
      x - drift * 0.72,
      (air ? 0.38 : 1.16) + 1.13 * Number(i === 2) + lift + 0.26 * speed + release * (braked ? 2.3 : 1.2),
      (air ? 0.46 : 1.65) + i * 0.524 + speed * 0.53 + 0.24 * Math.cos(f) - release * (braked ? 5.3 : -0.84),
    );
    env.rotation.set(
      -0.28 + lift * 0.52 + (braked ? release * 5.7 : 0),
      -s * 0.23 - drift * 0.23,
      s * (0.135 + tilt + release * 6.1),
    );
    env.scale.setScalar((i ? 0.615 : 0.87) * approach * (1 - release));
    if (prop === 'invite') {
      const dive = bell(a - 1.31, 0.3) * (1 - release);
      const recoil = bell(a - 1.68, 0.25) * (1 - release);
      env.position.lerp({ x: 0, y: 1.53, z: 0.58 }, dive);
      env.position.y += 0.93 * recoil;
      env.position.z += 0.38 * recoil;
      env.rotation.z += pi * 2 * ease((a - 1.32) / 0.63);
      env.scale.y *= 1 - 0.45 * bell(a - 1.31, 0.077);
    }
    const flap = Math.sin(t * (16 + i) + i * 0.9) * 0.75 + 0.23;
    tips[0].rotation.z = -flap;
    tips[1].rotation.z = flap;
  };
}

export function commute(scene) {
  const bag = group(scene);
  const letters = [0, 1, 2].map((i) => mail(bag, i));
  const spill = group(scene);
  const sheets = Array.from({ length: 7 }, (_, i) => {
    const page = group(spill);
    block(page, i % 3 ? 0xfff4ce : 0xffd85a, 0, 0, 0, 0.234, 0.318, 0.008);
    block(page, i % 2 ? 0xd34026 : 0x1c8b96, 0, 0.098, 0.008, 0.17, 0.05, 0.008);
    for (let j = 0; j < 3; j++)
      block(page, 0x596782, -0.01 * j, 0.018 - j * 0.043, 0.008, 0.168 - j * 0.025, 0.01, 0.008);
    return bake(page, false, false);
  });
  let jumped = -20,
    rise = false;
  let current = '',
    start = -100,
    lastDay,
    wind = 0,
    kick = 0,
    release = 0,
    braked = false,
    still = 0;
  const shown = new Set();
  function begin(kind, t) {
    current = kind;
    start = t;
    shown.add(kind);
    release = 0;
    braked = false;
  }
  return function react(m, bird, rig, dt) {
    const { p, office: r, clock, time: t, mode } = m;
    react.kick = 0;
    bag.visible = spill.visible = false;
    if (lastDay !== clock.day) {
      lastDay = clock.day;
      shown.clear();
      current = '';
      still = 0;
    }
    if (
      m.after.game ||
      m.after.place ||
      m.people.current ||
      m.rideTalk.focus ||
      m.story.race ||
      m.patrol.chase ||
      m.pool.animation ||
      m.transition ||
      m.routine.busy ||
      m.routine.inBed ||
      r?.seated
    ) {
      current = '';
      still = 0;
      return '';
    }
    const calm = m.settings.reduced;
    const s = m.firstShift.state;
    const today = clock.today;
    const coldOpen =
      m.firstShift.street && !m.firstShift.street.reviewed && clock.day === 1 && m.story === m.shuttle;
    const prop = today.running ? today.theme.prop : 'mail';
    const go = Math.hypot(p.vx, p.vz);
    if (r?.ride) {
      current = '';
      if (!calm) {
        const a = r.ride.clock;
        const rush = bell(a - 1.69, 0.159),
          brake = bell(a - 2.52, 0.174);
        const hover = bell(a - 2.37, 0.175);
        // Miwl turns to the doors as they close. Lead with the eyes,
        // pivot on one foot, and face the exit again before stepping out.
        if (r.ride.up) {
          const pivot = ease((a - 0.78) / 0.55) * (1 - ease((a - 2.62) / 0.5));
          const peek = ease((a - 0.62) / 0.39) * (1 - ease((a - 2.5) / 0.35));
          bird.root.rotation.y += angleTo(bird.root.rotation.y, 0.32) * pivot;
          bird.face.neck.rotation.y -= 0.86 * (peek - pivot);
          bird.face.jaw.rotation.x += hover * 0.72 + rush * 0.2;
          for (const { leg, s } of bird.limbs)
            leg.position.y += 0.124 * bell(a - (s > 0 ? 1.04 : 2.88), 0.14);
        }
        rig.position.y += 0.245 * hover;
        bird.body.scale.y *= 1 - 0.16 * rush + 0.09 * hover - 0.095 * brake;
        bird.face.frames.position.y += 0.14 * hover - 0.048 * rush;
        bird.face.neck.rotation.x += 0.27 * rush - 0.36 * brake;
        for (const { lift } of bird.limbs) lift.shoulder.rotation.z += 1.35 * hover;
        const windup = ease((a - 0.88) / 0.33) * (1 - ease((a - 1.97) / 0.27));
        if (r.ride.up && windup) {
          if (today.context === 'party') {
            const groove = windup * Math.sin(10 * a);
            bird.body.rotation.z += 0.23 * groove;
            bird.face.neck.rotation.z -= 0.4 * groove;
            bird.body.scale.y *= 1 - 0.075 * Math.abs(groove);
            for (const { lift, s } of bird.limbs)
              lift.shoulder.rotation.z += 0.93 * windup + 0.72 * s * groove;
          } else if (today.context === 'tired') {
            const slump = windup * ease(a - 0.12);
            bird.body.rotation.x += 0.21 * slump;
            bird.face.neck.rotation.x += 0.41 * slump;
            bird.face.frames.position.y -= 0.059 * slump;
          } else if (today.running && (today.route === 'air' || prop === 'badge')) {
            const shake = Math.sin(19 * a) * windup;
            bird.body.rotation.y += 0.15 * shake;
            bird.face.neck.rotation.x += 0.24 * windup;
            for (const { lift } of bird.limbs)
              lift.shoulder.rotation.z += (today.route === 'air' ? 1.1 : 0.51) * windup + 0.28 * shake;
          }
        }
      }
      if (coldOpen && r.ride.clock > 0.74 && r.ride.up)
        return m.firstShift.street.proof ? 'First promotion. Seven floors.' : 'Should’ve watermarked it.';
      if (r.ride.clock > 0.69 && r.ride.up && today.lift) return today.lift;
      return r.ride.clock < 0.69
        ? ''
        : r.ride.up
          ? 'At least the lift promotes me.'
          : 'My appraisal, in motion.';
    }
    const dog = r?.upper && !r.returning && r.week.day === 0 && r.p.z > 22 && r.p.z < 31;
    if (dog && !calm) {
      // Follow Biscuit with a quick glance, tuck the feet on a vault,
      // and recoil backwards if he catches the backpack.
      const vault = Math.min(1, r.p.y);
      const hit = r.grace ? bell(r.grace - 1.54, 0.16) : 0;
      const bounce = r.grace ? bell(r.grace - 1.36, 0.11) : 0;
      const side = Math.tanh(2 * r.dogX);
      bird.face.neck.rotation.y -= r.dogX * 0.28 * ease((r.p.z - 22) / 2) * ease((31 - r.p.z) / 2);
      bird.face.frames.position.y += hit * 0.132;
      bird.face.jaw.rotation.x += hit * 0.66 + vault * 0.37;
      bird.body.rotation.x -= hit * 0.56;
      bird.body.rotation.z += side * 0.13 * hit - 0.21 * vault;
      bird.body.scale.y *= 1 - 0.23 * bounce;
      rig.position.y += hit * 0.28;
      for (const { s, leg, lift } of bird.limbs) {
        leg.position.y += 0.2 * vault;
        lift.shoulder.rotation.z += hit * (1.6 + s * 0.35);
      }
    }
    if ((r && !dog) || m.atHome) {
      current = '';
      still = 0;
      return '';
    }
    const air = mode === 'air',
      ride = !!m.ride;
    const driving = air || ride;
    const age = t - start;
    if (current && ((current === 'idle' ? mode !== 'walk' : current !== mode) || age > 5.1)) current = '';
    if (driving) {
      still = 0;
      if (!current && !shown.has(mode) && go > 4.5) begin(mode, t);
      if (!current) return '';
      const a = t - start;
      const boost = m.turbo || (m.braking && go > 6);
      if (boost && a > 0.48 && !release) {
        braked = !!m.braking;
        release = a;
      }
      const fly = release ? clamp((a - release) * 1.59, 0, 1) : 0;
      if (!calm) {
        bag.visible = fly < 1;
        wind = damp(wind, clamp(go / 18, 0, 1), 6, dt);
        kick = damp(kick, clamp(m.steer, -1, 1), 6, dt);
        bag.position.set(p.x, p.y, -p.z);
        bag.rotation.y = -m.yaw;
        const chase = coldOpen && mode === 'car';
        for (let i = 0; i < letters.length; i++)
          letters[i](
            t,
            a,
            fly,
            air,
            wind,
            kick,
            chase ? (i === 0 ? 'invite' : i === 1 ? 'mail' : 'calendar') : prop,
            braked,
          );
        if (chase && !release) {
          // A short, damped nod as the invite bounces off his glasses.
          const since = a - 1.31;
          if (since > 0 && since < 0.64) react.kick = Math.sin(since * 18) * Math.exp(-5 * since) * 1.65;
        }
      }
      if (a < 0.29 || a > 3.59 || (release && a - release > 1.87)) return '';
      if (coldOpen && mode === 'car')
        return release
          ? braked
            ? 'That was a hard stop.'
            : 'Declined.'
          : ['I declined this meeting!', 'This is why I work from home.', '“Quick sync” found my car.'][
              s.seed % 3
            ];
      if (today.running) {
        if (release && prop === 'snack')
          return braked ? 'My lunch just overtook me.' : 'I knew I should’ve packed a fork.';
        if (release && prop === 'badge')
          return braked ? 'My ID just clocked in before me.' : 'I hope that wasn’t my real badge.';
        if (release && prop === 'calendar')
          return braked ? 'The meeting’s been moved up.' : 'Declined. At speed.';
        if (!release) return today.theme.road;
      }
      if (release) return braked ? 'I stopped. Reply All didn’t.' : 'Outran my inbox. For now.';
      if (air) return 'How is my inbox also flying?';
      if (mode === 'bike') return 'My only pillion is a deadline.';
      if (s?.code[4] === '0') return 'I hit Forward. Everyone replied.';
      if (s?.code[3] === '7') return 'Even my meetings are in pursuit.';
      return ['My inbox has wings. Great.', 'Even my spam commutes.', '“Quick sync” is gaining on me.'][
        clock.day % 3
      ];
    }
    // Let the player keep walking or jumping at all times. The rig only
    // changes pose, never the body used for collisions or navigation.
    const up = dog ? r.grace > 1.56 || r.p.vy > 4.5 : p.vy > 4.5 && p.y > (m.roof || 0);
    if (up && !rise) {
      jumped = t;
      spill.position.set(p.x, p.y + 0.764, -p.z);
      spill.rotation.y = -m.yaw;
    }
    rise = up;
    if (!calm && t - jumped < 1.36) {
      spill.visible = true;
      for (const [i, page] of sheets.entries()) {
        const a = (t - jumped - i * 0.026) / 1.12;
        page.visible = a >= 0 && a < 1;
        if (!page.visible) continue;
        const dir = i % 2 ? 1 : -1;
        page.position.set(
          dir * (0.15 + a * (0.85 + i * 0.179)),
          a * (3.91 + i * 0.284 - 6 * a) - 0.09,
          0.49 + a * (0.77 - 0.29 * i),
        );
        page.rotation.set(a * 5 + i * 0.64, 0.61 * Math.sin(12 * a + i), dir * (a * 4.3 - 0.53));
        page.scale.setScalar(1 - ease((a - 0.6) / 0.38));
      }
    }
    if (dog) return t - jumped < 1.6 ? 'He ate my joining letter.' : '';
    if (t - jumped < 1.78)
      return [
        'There goes my paperwork.',
        'Paperless by Friday. I’m ahead.',
        'Is that my payslip?',
        'My resignation. Still a draft.',
      ][(clock.day - 1) % 4];
    still = go < 0.18 && p.y < 0.1 && !m.life.bubble ? still + dt : 0;
    if (m.routine.arrival && !shown.has('walk')) begin('walk', t);
    if (!current && still > 3.4 && !shown.has('idle')) begin('idle', t);
    if (current === 'idle' && !still) current = '';
    if (!current) return '';
    const a = t - start;
    if (!calm) {
      const glance = ease(a / 0.46) * (1 - ease((a - 1.44) / 0.48));
      const jerk = bell(a - 0.58, 0.17);
      bird.face.neck.rotation.y += 1.04 * glance;
      bird.face.frames.position.y += 0.092 * jerk;
      bird.body.rotation.z -= 0.16 * glance;
      for (const { s, lift } of bird.limbs)
        if (s === 1) lift.shoulder.rotation.z += 1.71 * glance + jerk * 0.34;
    }
    if (a > 2.74 || a < 0.15) return '';
    if (current === 'idle')
      return [
        'If I stand here, is it a stand-up?',
        'Trying to look busy in person.',
        'My status just turned yellow.',
        'Thinking. Please bill the client.',
      ][(clock.day - 1) % 4];
    if (today.incident === 'stop') return 'Do I staple the ticket to my expenses?';
    if (today.incident === 'caught' || today.incident === 'custody')
      return 'Walk in like nobody saw the sirens.';
    if (today.incident === 'escape') return 'If anyone asks, I took the bus.';
    if (today.running) {
      if (today.context === 'party') return 'Nobody mention the dance floor.';
      if (today.context === 'tired') return 'Who turned the sun up?';
      if (today.route === 'pool') return 'We agreed in the car. Back me up.';
      if (prop === 'snack') return 'Follow the smell of free food.';
      if (prop === 'badge') return 'Act like the badge works.';
      if (prop === 'calendar') return 'I can hear the calendar pinging.';
      return 'New rule. No more attachments.';
    }
    if (coldOpen)
      return ['He even kept my typo.', 'He left my name in the footer.', 'He renamed it Vesper_FINAL_final.'][
        s.seed % 3
      ];
    if (s?.proof) return 'Smile. The edit log is in the bag.';
    return 'Walk normal. Hide the panic.';
  };
}
