import { pi, block, group, post, bar, bake, rock, ring, rng } from './mesh.mjs';

// A curb repair occupies a single existing 4.28 m planter. No props or
// changes to the walkable surface extend into the approach to an entrance.
const steel = 0x46505a,
  rubber = 0x212935,
  orange = 0xf16c26,
  amber = 0xffb92c,
  stripe = 0xfff2d0;
const sides = [-1, 1];
export function curbRepair(g, lot, site) {
  const root = group(g, lot.x, 0, -lot.z);
  root.name = 'Footpath repair';
  block(root, 0x45372e, 0, 0.02, 0, 4.26, 0.1, 1.86);
  const rnd = rng(233 + site.id);
  for (let i = 0; i < 19; i++) {
    const x = rnd() - 0.5;
    rock(
      root,
      i % 3 ? 0x8e8074 : 0xb68a5d,
      1.12 + x * 0.89,
      0.11 + 0.21 * (0.5 - Math.abs(x)),
      rnd() * 0.71 - 0.65,
      0.17 + rnd() * 0.19,
      0.18 + rnd() * 0.14,
      0.22,
    ).rotation.y = i;
  }
  // Alternating concrete kerbstones, cones and a striped aluminium barricade.
  for (const s of sides) {
    for (let i = 0; i < 5; i++) block(root, 0x92897e, s * (0.44 + i * 0.37), 0.12, 0.51, 0.34, 0.22, 0.19);
    const x = 1.84 * s;
    block(root, rubber, x, 0.085, 0.68, 0.42, 0.107, 0.42);
    post(root, orange, x, 0.42, 0.68, 0.191, 0.052, 0.63, 10);
    post(root, stripe, x, 0.47, 0.68, 0.13, 0.101, 0.125, 10);
    block(root, steel, 1.31 * s, 0.49, 0.76, 0.072, 0.93, 0.068);
    block(root, rubber, 1.31 * s, 0.104, 0.76, 0.39, 0.156, 0.29);
    post(root, orange, 1.31 * s, 0.97, 0.76, 0.081, 0.081, 0.103, 8);
    post(root, amber, 1.31 * s, 1.083, 0.76, 0.092, 0.075, 0.133, 8, 'light');
  }
  for (const y of [0.415, 0.783]) {
    block(root, stripe, 0, y, 0.79, 3.14, 0.214, 0.077);
    for (let j = -4; j <= 4; j++)
      block(root, orange, j * 0.35, y, 0.834, 0.174, 0.225, 0.014).rotation.z = -0.49;
  }
  // A motor and two wheels cradle a tilted, turning cement drum.
  const base = group(root, -0.59, 0, -0.21);
  for (const s of sides) {
    const x = s * 0.41;
    bar(base, steel, [x, 0.2, 0.37], [x, 0.865, 0], 0.044);
    bar(base, steel, [x, 0.2, -0.37], [x, 0.865, 0], 0.044);
    post(base, rubber, x, 0.241, -0.32, 0.166, 0.166, 0.113, 12).rotation.z = pi / 2;
  }
  block(base, steel, 0, 0.24, 0, 0.93, 0.092, 0.81);
  block(base, orange, 0.56, 0.67, -0.14, 0.32, 0.41, 0.38);
  ring(base, steel, -0.57, 0.78, 0, 0.164, 0.021, 'metal', 14).rotation.y = pi / 2;
  const drum = group(base, 0, 0.823, 0);
  drum.rotation.order = 'ZXY';
  drum.rotation.x = 0.93;
  post(drum, amber, 0, -0.2, 0, 0.241, 0.41, 0.35, 13, 'metal');
  post(drum, amber, 0, 0.129, 0, 0.41, 0.267, 0.322, 13, 'metal');
  post(drum, rubber, 0, -0.022, 0, 0.419, 0.412, 0.065, 13);
  post(drum, rubber, 0, 0.296, 0, 0.243, 0.226, 0.024, 13);
  for (let j = 0; j < 3; j++) {
    const angle = (j * 2 * pi) / 3;
    bar(
      drum,
      orange,
      [0.405 * Math.sin(angle), 0, 0.405 * Math.cos(angle)],
      [0.289 * Math.sin(angle), 0.27, 0.289 * Math.cos(angle)],
      0.033,
    );
  }
  bake(drum, false);
  bake(base, false);
  bake(root, false);
  const beacon = group(root, 0, 1.086, 0.764);
  for (const s of sides) block(beacon, 0xffed95, 1.31 * s, 0, 0, 0.177, 0.103, 0.176, 'light');
  bake(beacon, false, false);
  return (t, city) => {
    const d = (city.p.x - lot.x) ** 2 + (city.p.z - lot.z) ** 2 + city.p.y ** 2;
    root.visible = d < 65 * 65;
    if (!root.visible) return;
    const running = !city.settings.reduced && d < 36 * 36 && city.clock.hour > 6 && city.clock.hour < 19;
    if (running) drum.rotation.y = t * 1.53;
    beacon.visible = !city.settings.reduced && Math.sin(t * 4.37 + site.id) > 0.29;
  };
}
