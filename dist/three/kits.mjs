import { group, ring, block, bar, rounded, bake, pi } from './mesh.mjs';

// Use the existing wheel and suspension pivots. Only Harbour City's two
// owned vehicles get these parts, never AI traffic or arcade opponents.
export function upgrades(actor, bike) {
  const gold = 0xffb73c,
    carbon = 0x142739;
  const trim = actor.wheels.map((axle) => {
    const g = group(bike ? axle : axle.wheel);
    for (const s of bike ? [-1, 1] : [axle.s]) {
      ring(g, gold, s * (bike ? 0.103 : 0.144), 0, 0, bike ? 0.222 : 0.218, 0.017, 'metal', 36).rotation.y =
        pi / 2;
      ring(g, gold, s * (bike ? 0.108 : 0.158), 0, 0, 0.063, 0.012, 'metal', 18).rotation.y = pi / 2;
    }
    return bake(g);
  });
  const aero = group(actor.chassis);
  if (bike) {
    for (const s of [-1, 1]) {
      rounded(aero, carbon, s * 0.18, 1.0, 0.769, 0.178, 0.184, 0.416, 0.044, 'metal').rotation.x = -0.21;
      bar(aero, gold, [s * 0.25, 1.086, 0.64], [s * 0.249, 1.154, 0.976], 0.024, 0.012, 'metal');
      block(aero, 0xff4236, s * 0.143, 1.038, 0.986, 0.19, 0.04, 0.02, 'light');
      rounded(aero, gold, s * 0.283, 0.805, -0.227, 0.043, 0.062, 0.453, 0.024, 'paint').rotation.x = -0.29;
    }
    rounded(aero, 0x0f535e, 0, 1.116, 0.852, 0.533, 0.064, 0.282, 0.03, 'paint').rotation.x = -0.21;
  } else {
    for (const s of [-1, 1]) {
      bar(aero, carbon, [s * 0.56, 0.952, 1.39], [s * 0.56, 1.22, 1.59], 0.045, 0.053, 'metal');
      rounded(aero, gold, s * 0.902, 1.22, 1.602, 0.033, 0.177, 0.368, 0.02, 'paint').rotation.x = -0.13;
      block(aero, gold, s * 0.904, 0.23, 0, 0.032, 0.055, 1.32, 'metal');
    }
    rounded(aero, carbon, 0, 1.222, 1.605, 1.79, 0.067, 0.305, 0.024, 'metal').rotation.x = -0.12;
    block(aero, gold, 0, 1.241, 1.757, 1.82, 0.027, 0.013, 'metal');
  }
  bake(aero);
  return (level) => {
    for (const piece of trim) piece.visible = level >= 1;
    aero.visible = level >= 2;
  };
}
