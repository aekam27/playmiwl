import { T, tau, rng, clamp, group, ring, bake } from './mesh.mjs';
import { drawMesh } from './surface.mjs';

// Keep world-space wingtip samples. A turn or a flap leaves a curved wake
// that fades by age, independently of the refresh rate.
export function ribbon(g, anchor, life) {
  const n = 52,
    points = Array.from({ length: n }, () => new T.Vector3()),
    time = new Float64Array(n).fill(-2);
  const geo = new T.BufferGeometry(),
    vertices = new T.BufferAttribute(new Float32Array(n * 6), 3);
  const color = new T.BufferAttribute(new Float32Array(n * 8), 4);
  const idx = [];
  for (let i = 0; i < n - 1; i++) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  geo.setAttribute('position', vertices);
  geo.setAttribute('color', color);
  geo.setIndex(idx);
  const mat = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
  });
  mat.forceSinglePass = true;
  const mesh = drawMesh(g, geo, mat, false, false);
  mesh.frustumCulled = false;
  const dir = new T.Vector3(),
    eye = new T.Vector3();
  let head = 0,
    prev = -1;
  return (t, camera, width, tint) => {
    if (prev === t) return;
    if (t < prev || t - prev > life) time.fill(-2);
    prev = t;
    if (!width || !anchor) {
      mesh.visible = false;
      time.fill(-2);
      return;
    }
    mesh.visible = true;
    head = (head + 1) % n;
    time[head] = t;
    anchor.getWorldPosition(points[head]);
    let i = 0;
    for (; i < n; i++) {
      const j = (head + n - i) % n;
      const u = (t - time[j]) / life;
      if (u >= 1) break;
      const p = points[j],
        a = points[(j + 1) % n],
        b = points[(j - 1 + n) % n];
      if (i && p.distanceToSquared(a) > 9) break;
      eye.subVectors(camera, p);
      dir
        .subVectors(i ? a : p, time[(j - 1 + n) % n] < t - life ? p : b)
        .cross(eye)
        .normalize();
      dir.multiplyScalar(width * (1 - u) * (0.35 + Math.sin(u * 2.64)));
      vertices.setXYZ(i * 2, p.x - dir.x, p.y - dir.y, p.z - dir.z);
      vertices.setXYZ(i * 2 + 1, p.x + dir.x, p.y + dir.y, p.z + dir.z);
      for (let k = 0; k < 2; k++) color.setXYZW(i * 2 + k, 1, 1, 1, (1 - u) ** 1.4 * (k ? 0.83 : 0.08));
    }
    geo.setDrawRange(0, Math.max(0, i - 1) * 6);
    mat.color.set(tint);
    vertices.needsUpdate = color.needsUpdate = true;
  };
}

// Fine streaks in the outer field of view give boost a speed cue without
// smearing the road, the owl or the target at the centre of the frame.
export function windLines(g) {
  const n = 72,
    geo = new T.BufferGeometry();
  const points = new T.BufferAttribute(new Float32Array(6 * n), 3);
  const color = new T.BufferAttribute(new Float32Array(8 * n), 4);
  geo.setAttribute('position', points);
  geo.setAttribute('color', color);
  const rand = rng(32);
  const pattern = Array.from({ length: n }, (_, i) => {
    const a = rand() * tau;
    color.setXYZW(i * 2, 1, 1, 1, 0.32 + rand() * 0.54);
    color.setXYZW(i * 2 + 1, 1, 1, 1, 0);
    return [Math.cos(a), Math.sin(a), rand(), rand()];
  });
  const m = new T.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const lines = new T.LineSegments(geo, m);
  lines.frustumCulled = false;
  g.add(lines);
  let phase = 0;
  return (lens, dt, speed) => {
    lines.visible = speed > 0.02;
    if (!lines.visible) return;
    lines.position.copy(lens.position);
    lines.quaternion.copy(lens.quaternion);
    phase += dt * (0.94 + speed * 0.89);
    const vf = Math.tan((lens.fov * Math.PI) / 360);
    m.opacity = clamp(speed * 0.66, 0, 0.74);
    for (let i = 0; i < n; i++) {
      const [x, y, start, w] = pattern[i];
      const z = 5.85 - ((phase + start) % 1) * 4.7;
      const r = 3.94 * vf * (0.9 + w * 0.43);
      points.setXYZ(2 * i, x * r * lens.aspect, y * r, -z);
      points.setXYZ(2 * i + 1, x * r * lens.aspect, y * r, -z - 1.12 * speed);
    }
    points.needsUpdate = true;
  };
}
export function shockwave(g) {
  const groupFX = group(g);
  for (const n of [0, 1]) {
    const r = ring(
      groupFX,
      n ? 0xffca60 : 0xfff6ca,
      0,
      0.061 + n * 0.033,
      0,
      n ? 0.86 : 1,
      n ? 0.008 : 0.014,
      'light',
      60,
    );
    r.rotation.x = Math.PI / 2;
  }
  bake(groupFX, false, false);
  const mat = (groupFX.children[0].material = groupFX.children[0].material.clone());
  mat.depthWrite = false;
  mat.transparent = true;
  mat.blending = T.AdditiveBlending;
  groupFX.visible = false;
  let age = 1,
    size = 1;
  return (dt, pos, power = 0, blue = false) => {
    if (power) {
      groupFX.position.copy(pos);
      age = 0;
      size = power;
      mat.color.set(blue ? 0x62ffff : 0xffffff);
    }
    age += dt * 3.15;
    groupFX.visible = age < 1;
    if (groupFX.visible) {
      groupFX.scale.setScalar(size * (0.29 + 1.2 * age - age * age * 0.48));
      mat.opacity = (1 - age) ** 1.42;
    }
  };
}

// Two strips laid directly on the road under the rear axle. Store samples
// by distance to avoid extra geometry or dark spots when the driver stops.
export function tracks(g, bike, centre, road) {
  const n = 116;
  const geo = new T.BufferGeometry(),
    pos = new T.BufferAttribute(new Float32Array(n * 12), 3);
  const tint = new T.BufferAttribute(new Float32Array(n * 16), 4);
  const idx = [];
  for (let i = 0; i < n - 1; i++)
    for (let k = 0; k < 2; k++) {
      const j = i * 4 + k * 2;
      idx.push(j, j + 1, j + 4, j + 4, j + 1, j + 5);
    }
  geo.setAttribute('position', pos);
  geo.setAttribute('color', tint);
  geo.setIndex(idx);
  const mat = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    depthWrite: false,
    transparent: true,
  });
  mat.forceSinglePass = true;
  const mesh = drawMesh(g, geo, mat, false, false);
  mesh.frustumCulled = false;
  let last = -1;
  const marks = Array.from({ length: n }, () => ({ x: 0, side: 0, strength: 0 }));
  return (p) => {
    if (last >= 0 && p.x >= last && p.x - last < 7) return;
    if (last > p.x || p.x - last > 60) for (const m of marks) m.strength = 0;
    last = p.x;
    const m = marks.pop();
    marks.unshift(m);
    m.x = p.x - (bike ? 25 : 35);
    m.side = p.side - (p.steer || 0) * (p.drifting ? 14 : 5);
    m.strength = p.grounded ? (p.drifting ? 0.87 : p.braking ? 0.57 : bike ? 0.24 : 0.048) : 0;
    marks.forEach((q, i) => {
      const x = centre(q.x) + q.side,
        y = (309 - road.height(q.x)) / 32 + 0.047;
      const alpha = q.strength * (1 - i / n);
      for (let k = 0; k < 4; k++) {
        const offset = (k < 2 ? -1 : 1) * (bike ? 2 : 23) + (k % 2 ? 1 : -1) * (bike ? 1.89 : 3.97);
        pos.setXYZ(4 * i + k, (x + offset) / 32, y, -q.x / 32);
        tint.setXYZW(4 * i + k, 0.016, 0.011, 0.014, alpha);
      }
    });
    pos.needsUpdate = tint.needsUpdate = true;
  };
}
