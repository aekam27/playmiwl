import { clamp, damp, pi, tau } from './mesh.mjs';

// Distances are in model space. Travel from the city is measured after
// wall/kerb resolution, so pushing into a solid surface doesn't run the feet.
export class Gait {
  phase = 0;
  length = 1;
  contact = 0.5;
  support = 0;
  swing = 0;
  bounce = 0;
  weight = 0;
  load = 0;
  speed = 0;

  update(distance, dt, grounded, reduced) {
    if (!dt) return;
    const speed = grounded ? Math.min(12, distance / dt) : 0;
    const run = clamp((speed - 1.6) / 5, 0, 1);
    // At a walk there can be two feet down. At a sprint the same short
    // legs spend most of the stride in recovery, with a brief flight phase.
    this.length = 0.82 + 0.202 * speed + 0.06 * run;
    this.contact = (0.51 + 0.065 * run) / this.length;
    this.phase = (this.phase + (speed * dt) / this.length) % 1;
    const phase = tau * (this.phase - this.contact / 2);
    this.weight = damp(this.weight, clamp(speed / 1.45, 0, 1), 24, dt);
    this.swing = Math.sin(phase) * this.weight;
    this.support = Math.cos(phase) * this.weight;
    this.bounce = (1 - Math.cos(phase * 2)) * this.weight * (0.016 + 0.026 * run);
    const acceleration = (speed - this.speed) / dt;
    this.load = damp(this.load, reduced ? 0 : clamp(acceleration / 26, -1, 1), 12, dt);
    this.speed = speed;
  }

  foot(leg, side, open, landing) {
    const phase = (this.phase + (side === 1 ? 0.5 : 0)) % 1;
    const reach = this.length * this.contact * 0.5;
    let z = reach - phase * this.length;
    let lift = 0,
      curl = 0;
    if (phase > this.contact) {
      // Only the returning foot leaves the floor. Roll off the toes, fold
      // under the belly, then reach forward and slow before contact.
      const u = (phase - this.contact) / (1 - this.contact);
      const arc = Math.sin(pi * u) ** 2;
      const sweep = Math.min(0.112, (this.length - 2 * reach) / tau);
      z = reach * (2 * u * u * (3 - 2 * u) - 1) - sweep * Math.sin(tau * u);
      curl = arc * (0.24 + 0.86 * Math.cos(pi * u));
      lift = arc * 0.164 + 0.19 * Math.max(0, curl);
    }
    const walk = this.weight * (1 - open);
    leg.position.set(
      side * (0.139 + 0.039 * landing),
      0.063 + walk * lift + 0.105 * open,
      0.103 + z * walk - 0.184 * open,
    );
    leg.rotation.x = 1.04 * open + curl * walk;
    leg.rotation.y = 0.132 * side;
  }
}
