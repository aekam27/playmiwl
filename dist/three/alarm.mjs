import { T, group, bake, bar, ball, post, block, ring, pi, tau } from './mesh.mjs';
import { patch, texture, bell } from './surface.mjs';

const brass = 0xffb634,
  ink = 0x192a39,
  coral = 0xe13729,
  cream = 0xffedb4;
const ease = T.MathUtils.smoothstep;

// The clapper, the bed and Miwl's eyes follow one rhythm. Leave a quiet
// beat for the sideways look. Getting up can interrupt any part of it.
export function alarmBeat(routine, t) {
  if (!routine.inBed || routine.city.settings.reduced) return null;
  const fall = 1 - ease(routine.progress, 0, 0.17);
  if (!fall) return null;
  const cycle = t % 3.6;
  const first = ease(cycle, 0, 0.09) * (1 - ease(cycle, 0.41, 0.62));
  const second = ease(cycle, 0.68, 0.77) * (1 - ease(cycle, 0.99, 1.25));
  const phase = cycle * tau * 5;
  const ring = fall * (first + second);
  return {
    ring,
    swing: Math.sin(phase) * ring,
    kick: Math.sin(phase - 0.94) * ring,
    recoil: (bell(cycle - 0.18, 0.106) + 0.74 * bell(cycle - 0.86, 0.112)) * fall,
    peek: ease(cycle, 1.06, 1.35) * (1 - ease(cycle, 2.05, 2.45)) * fall,
  };
}

function dial(parent) {
  // Print the enamel face once. Only the two hands move as the day
  // advances, even during the accelerated overnight clock.
  const map = texture(256, 256, (ctx) => {
    ctx.fillStyle = '#fff0ca';
    ctx.fillRect(0, 0, 256, 256);
    ctx.translate(128, 128);
    ctx.fillStyle = '#12273a';
    for (let i = 0; i < 60; i++) {
      if (i % 15) {
        if (i % 5) ctx.fillRect(-1, -117, 2, 7);
        else ctx.fillRect(-5, -117, 10, 24);
      }
      ctx.rotate(tau / 60);
    }
    ctx.font = '900 48px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [label, x, y] of [
      ['12', 0, -89],
      ['3', 91, 3],
      ['6', 0, 94],
      ['9', -91, 3],
    ]) {
      ctx.fillText(label, x, y);
    }
    ctx.fillStyle = '#aa3427';
    ctx.font = 'bold 21px Arial, sans-serif';
    ctx.fillText('MIWL', 0, -41);
  });
  map.userData.shared = false;
  const plate = new T.Mesh(new T.CircleGeometry(0.322, 40), new T.MeshBasicMaterial({ map }));
  plate.position.z = 0.158;
  parent.add(plate);
  const hour = group(parent, 0, 0, 0.168);
  const minute = group(parent, 0, 0, 0.181);
  block(hour, ink, 0, 0.069, 0, 0.042, 0.19, 0.011, 'light');
  block(minute, coral, 0, 0.1, 0, 0.026, 0.277, 0.01, 'light');
  ball(minute, ink, 0, 0, 0.009, 0.036, 0.036, 0.01, 'light');
  ball(minute, brass, 0, 0, 0.017, 0.019, 0.019, 0.008, 'light');
  bake(hour, false);
  bake(minute, false);
  return (minutes) => {
    hour.rotation.z = (-tau * (minutes % 720)) / 720;
    minute.rotation.z = (-tau * (minutes % 60)) / 60;
  };
}

export function alarmClock(parent) {
  const base = group(parent, -1.94, 1.145, -7.19);
  base.rotation.y = -0.168;
  const casework = group(base, 0, 0.45, 0);
  casework.rotation.x = -0.25;
  post(casework, coral, 0, 0, -0.015, 0.369, 0.4, 0.285, 56, 'paint').rotation.x = pi / 2;
  ring(casework, coral, 0, 0, 0.088, 0.352, 0.056, 'paint', 48);
  ring(casework, ink, 0, 0, 0.142, 0.329, 0.024, 'paint', 48);
  ring(casework, brass, 0, 0, 0.157, 0.337, 0.014, 'metal', 48);
  const hands = dial(casework);
  const marks = group(casework, 0, 0.29, 0);
  for (const s of [-1, 1]) {
    bar(casework, ink, [s * 0.163, -0.26, 0], [s * 0.266, -0.431, 0.038], 0.039, 0.026, 'metal');
    ball(casework, brass, s * 0.266, -0.426, 0.038, 0.063, 0.035, 0.064, 'metal');
    bar(casework, brass, [s * 0.147, 0.25, 0], [s * 0.32, 0.545, 0], 0.023, 0.026, 'metal');
    // A rolled lip, a dark underside and a bright cap keep each bell
    // legible against the headboard, even from across the apartment.
    const cap = group(casework, s * 0.268, 0.439);
    cap.rotation.z = -s * 0.51;
    patch(cap, coral, 'paint', 36, 9, (u, v) => {
      const radius = 0.19 * Math.cos((v * pi) / 2);
      return [radius * Math.sin(u * tau), 0.151 * Math.sin((v * pi) / 2), radius * Math.cos(u * tau)];
    });
    post(cap, ink, 0, 0, 0, 0.183, 0.183, 0.017, 36);
    ring(cap, brass, 0, 0, 0, 0.189, 0.016, 'metal', 36).rotation.x = pi / 2;
    ball(cap, brass, 0, 0.15, 0, 0.044, 0.039, 0.044, 'metal');
    bake(cap);
    for (let i = 0; i < 3; i++) {
      const a = 0.04 + i * 0.41;
      const x = s * Math.cos(a),
        y = Math.sin(a);
      const r = i === 1 ? 0.847 : 0.712;
      bar(marks, ink, [0.494 * x, 0.097 + 0.494 * y, 0], [r * x, 0.097 + r * y, 0], 0.018, 0.049, 'light', 4);
      bar(
        marks,
        i === 1 ? brass : cream,
        [0.51 * x, 0.097 + 0.51 * y, 0.029],
        [(r - 0.026) * x, 0.097 + (r - 0.026) * y, 0.029],
        0.009,
        0.031,
        'light',
        4,
      );
    }
  }
  bake(marks, false);
  const hammer = group(casework, 0, 0.349);
  post(hammer, ink, 0, 0.086, 0, 0.011, 0.011, 0.166);
  ball(hammer, brass, 0, 0.17, 0, 0.059, 0.039, 0.039, 'metal');
  bake(hammer, false);
  bake(casework);
  return (minutes, beat) => {
    hands(minutes);
    const kick = beat?.kick ?? 0;
    const swing = beat?.swing ?? 0;
    // Pivot around the supporting foot instead of sinking into the table.
    const rock = 0.118 * kick;
    base.position.y = 1.145 + 0.266 * Math.abs(Math.sin(rock)) + 0.042 * (beat?.recoil ?? 0);
    base.rotation.z = rock;
    hammer.rotation.z = -0.53 * swing;
    marks.visible = !!beat && beat.ring > 0.18;
    if (marks.visible) {
      marks.scale.setScalar(0.68 + 0.24 * beat.ring + 0.103 * swing * swing);
      marks.rotation.z = 0.069 * swing;
    }
  };
}
