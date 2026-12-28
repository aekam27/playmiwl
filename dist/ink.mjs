// Printed action marks are driven by the movement clock. Pausing the city
// also freezes the ink, and resuming can't replay a previous impact.
function streaks(root) {
  const svg = 'http://www.w3.org/2000/svg';
  for (const s of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const y = 24 + i * 42 + ((i * 29) % 17);
      const length = 44 + ((i * 41 + 31 * s) % 98);
      const x = 500 + s * 500;
      const ray = document.createElementNS(svg, 'path');
      ray.setAttribute(
        'd',
        `M${x} ${y} l${-s * length} ${((268 - y) * length) / 500} L${x} ${y + 3 + (i % 6)}Z`,
      );
      ray.setAttribute('fill', i % 4 === 0 ? 'var(--print)' : i % 4 === 1 ? 'var(--sun)' : 'var(--stock)');
      root.appendChild(ray);
    }
  }
}

export function cityInk(stamp, lines) {
  let speed = 0;
  const pop = (text, dt, x, y, angle) => {
    if (dt < 0 || dt > 0.69) {
      stamp.hidden = true;
      return;
    }
    if (stamp.firstElementChild.textContent !== text) stamp.firstElementChild.textContent = text;
    const u = Math.min(1, dt / 0.134),
      v = Math.max(0, (dt - 0.49) / 0.2);
    const scale = (0.33 + 0.67 * u + 0.27 * Math.sin(Math.PI * u)) * (1 - 0.45 * v * v);
    stamp.hidden = false;
    stamp.style.left = x + '%';
    stamp.style.top = y + '%';
    stamp.style.opacity = 1 - v * v;
    stamp.style.transform = `translate(-50%,-50%) rotate(${angle * (2 - u)}deg) scale(${scale})`;
  };
  return (m, dt) => {
    const r = m.office,
      l = m.lunch,
      show = r?.presenting;
    if (m.settings.reduced) {
      stamp.hidden = true;
      lines.toggleAttribute('hidden', true);
      speed = 0;
      return;
    }
    const boost =
      m.turbo && (m.ride || m.mode === 'air')
        ? Math.min(1, Math.max(0, (Math.hypot(m.p.vx, m.p.vz) - 18) / 18))
        : 0;
    speed += (boost - speed) * (1 - Math.exp(-dt * 9));
    lines.toggleAttribute('hidden', speed < 0.025);
    if (speed >= 0.025) {
      if (!lines.childElementCount) streaks(lines);
      lines.style.opacity = 0.54 * speed;
      lines.style.transform = 'scaleX(' + (1.058 + 0.046 * Math.sin(m.time * 10)) + ')';
    }
    const shot = m.gun?.shot;
    if (shot?.sx != null && shot.hit) {
      pop(
        ['BAM!', 'OOF!', 'POW!'][shot.number % 3],
        shot.age * 1.48,
        shot.sx * 100,
        Math.max(16, shot.sy * 100 - 9),
        shot.number % 2 ? 9 : -8,
      );
    } else if (l.active && l.line) {
      const side = l.speaker ? 1 : -1;
      if (l.done) pop('Psst!', l.elapsed - 0.06, 50 + 30 * side, 55, side * 9);
      else pop('Ha!', l.elapsed - 0.53, 50 + 30 * side, 53, side * 12);
    } else if (show?.phase === 'react' && show.success) {
      if (show.count === 1) pop('Click!', show.elapsed - 0.02, 76, 56, 9);
      else pop('Splat!', show.elapsed - 0.44, 78, 53, 12);
    } else if (m.desk.phase === 'coffee') {
      pop('Sip!', m.desk.elapsed - 1.6, 25, 49, -12);
    } else if (r?.grace && !r.cleared) {
      pop('Woof!', 1.8 - r.grace, 73, 43, 9);
    } else stamp.hidden = true;
  };
}
