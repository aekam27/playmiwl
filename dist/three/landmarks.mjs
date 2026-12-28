import { T, group, block, rounded, bake, buildStep, lean, software } from './mesh.mjs';
import { emblem } from './prints.mjs';
import { brass, gold, navy, lettering, disc } from './sign-shop.mjs';
import { shuttleSign } from './shuttle-sign.mjs';
import { servers, approval } from './mechanical-signs.mjs';
import { relief } from './reliefs.mjs';

const marquees = { 'North Gate': shuttleSign, 'Night Depot': servers, 'The Exchange': approval };
export const hasMarquee = (b) => Object.hasOwn(marquees, b.building);

// Keep the player and the complete canopy in frame on the walk up.
// Don't turn the camera, steer, or fight a manual look around.
export function approachView(city, sites, s, c) {
  if (
    city.office ||
    city.ride ||
    city.roof ||
    city.transition ||
    city.atHome ||
    city.people.talking ||
    city.mode !== 'walk' ||
    city.settings.reduced ||
    c < 0.34
  )
    return 0;
  const { p } = city,
    smooth = T.MathUtils.smoothstep;
  let reveal = 0;
  for (const b of sites) {
    const dz = b.z - p.z;
    if (dz < 4 || dz > 35 || !hasMarquee(b)) continue;
    const offset = Math.abs((b.x - p.x) * c - dz * s);
    const amount = smooth(dz, 4, 10.7) * (1 - smooth(dz, 15, 34)) * (1 - smooth(offset, 2.2, 9));
    reveal = Math.max(reveal, amount);
  }
  return reveal * smooth(c, 0.34, 0.75) * (1 - smooth(Math.abs(city.pitch) + Math.abs(city.look), 0, 0.23));
}

function* canopy(g, b) {
  rounded(g, navy, 0, 6.652, 1.342, 10.57, 1.38, 2.33, 0.15, 'paint');
  for (const s of [-1, 1]) {
    block(g, brass, 0, 6.65 + 0.634 * s, 1.354, 10.68, 0.114, 2.468, 'metal');
    block(g, gold, 0, 6.65 + 0.596 * s, 2.598, 10.48, 0.048, 0.021, 'light');
    for (let i = -1; i <= 1; i++)
      block(g, brass, s * (4.76 + 0.153 * i), 6.65, 2.54, 0.062, 1.112, 0.094, 'metal');
    block(g, navy, s * 2.49, 7.753, 0.36, 0.484, 2.112, 0.44);
    for (const y of [7.5, 8.35]) disc(g, brass, 2.49 * s, y, 0.585, 0.105, 0.042, 'metal');
  }
  lettering(g, b.building.toUpperCase(), 0, 6.65, 2.526, 8.81, 1.118);
  const stage = group(g, 0, 7.29, 0);
  yield;
  const animate = yield* marquees[b.building](stage);
  yield;
  bake(stage, false, false);
  return animate;
}

export function landmark(parent, b) {
  return buildStep(buildLandmark(parent, b), true);
}
export function* buildLandmark(parent, b) {
  const root = group(parent, b.x, 0, -b.z);
  root.visible = false;
  root.name = b.building + ' frontage';
  const big = hasMarquee(b);
  emblem(root, b, -5.89, 3.765, 0.27, 2.018);
  const update = big ? yield* canopy(root, b) : relief(root, b);
  bake(root, false, false);
  const width = big ? 5.6 : 8,
    height = big ? 14.4 : 5.3;
  const clearance = (side, front, y) =>
    Math.max(Math.abs(side) - width, front, y - height, (big ? 6 : 1.8) - y);
  return (m, time, solar, lens) => {
    const z = lens.position.z + b.z,
      x = lens.position.x - b.x;
    const distance = Math.hypot(x, z, lens.position.y - 6);
    root.visible = z > 0 && distance < (software ? 38 : big ? (lean ? 58 : 115) : 60) && m.office?.site !== b;
    if (!root.visible) return;
    // Keep close fly-bys free of camera intersections and leave the
    // original tower collision envelope and all walkable space alone.
    const gap = Math.min(clearance(x, z, lens.position.y), clearance(m.p.x - b.x, b.z - m.p.z, m.p.y + 1));
    root.scale.z = T.MathUtils.smoothstep(gap, 0, big ? 4.1 : 1.3);
    if (root.scale.z < 0.01) {
      root.visible = false;
      return;
    }
    if (!update) return;
    const animate = !m.settings.reduced && distance < 62;
    const audible =
      animate &&
      !m.office &&
      !m.atHome &&
      !m.after.place &&
      b.z > m.p.z &&
      Math.hypot(m.p.x - b.x, m.p.z - b.z, m.p.y - 4) < 19 &&
      lens.matrixWorld.elements[10] > 0.25;
    update(m, animate ? time : 0, solar.moon, audible);
  };
}
