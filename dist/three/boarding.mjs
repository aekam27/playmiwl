import { T, pi, group, post, bake, angleTo } from './mesh.mjs';
import { bell, mix } from './surface.mjs';
import { wingGrip } from './grip.mjs';

const smooth = T.MathUtils.smoothstep;
const pulse = (u, a, b) => Math.sin(pi * smooth(u, a, b));
const down = new T.Vector3(0, -1, 0);

// The walking skeleton has independent wings and boots. At the seat its
// contact points match the cheaper fixed sleeves and boots of the driver.
export class Boarding {
  constructor(owl) {
    this.hold = wingGrip();
    this.point = new T.Vector3();
    this.delta = new T.Vector3();
    this.quat = new T.Quaternion();
    this.headRotation = new T.Quaternion();
    this.origin = new T.Vector3();
    this.coat = owl.face.coat.geometry;
    this.support = group(owl.root);
    this.support.visible = false;
    for (const limb of owl.limbs) {
      const link = group(this.support);
      post(link, 0xf48719, 0, 0, 0, 0.059, 0.094, 1, 8);
      limb.link = bake(link, false);
    }
  }
  // The rider wears the actual helmet from the pillion.
  helmet(actor, occupied, h) {
    const head = actor.pilot.face.head,
      cap = actor.pilot.face.cap;
    if (occupied) {
      if (cap.parent !== head) {
        head.add(cap);
        cap.position.set(0, 0, 0);
        cap.rotation.set(0, 0, 0);
        cap.scale.setScalar(1);
      }
    } else {
      if (cap.parent !== actor.chassis) actor.chassis.add(cap);
      if (!h && !this.parked) {
        cap.position.set(0, 1.034, 0.597);
        cap.rotation.set(-0.14, pi, 0);
        cap.scale.setScalar(0.698);
      }
    }
    this.parked = !occupied && !h;
  }
  prepare(h, velocity, face) {
    const { side, v, bike, seatTime: u, walk } = h;
    if (this.current !== h) {
      this.current = h;
      this.previousX = h.worldX;
      this.previousZ = h.worldZ;
    }
    const dx = h.worldX - this.previousX,
      dz = h.worldZ - this.previousZ;
    this.previousX = h.worldX;
    this.previousZ = h.worldZ;
    const distance = Math.hypot(dx, dz);
    velocity.travel = walk < 1 ? distance : 0;
    const turn = side * (bike ? 0.32 : 0.89) * (1 - smooth(u, bike ? 0.22 : 0.38, bike ? 0.64 : 0.705));
    const target = pi - v.yaw + turn;
    const look = h.board ? face : pi - (h.exitYaw ?? h.yaw);
    const walking = walk < 1 && distance > 0.00001 && h.approach > 0.21 ? Math.atan2(dx, -dz) : look;
    const goal = walking + angleTo(walking, target) * smooth(walk, 0.18, 0.98);
    velocity.heading = h.board ? goal : look + angleTo(look, goal) * smooth(walk, 0, 0.4);
    velocity.align = !h.board || walk > 0.96;
    if (velocity.reduced) return;
    const reaching = pulse(u, 0, bike ? 0.4 : 0.355),
      effort = pulse(u, 0.31, 0.78);
    velocity.attention = side * (0.44 * reaching - 0.33 * effort);
    velocity.expression = {
      side: side * (0.61 * reaching - 0.45 * effort),
      up: -0.89 * reaching,
      squint: 0.58 * effort,
      wide: 0.42 * bell(u - 0.863, 0.071),
    };
  }
  reset(owl) {
    if (!this.current) return;
    this.current = null;
    this.support.visible = false;
    owl.face.tuft.scale.setScalar(1);
    owl.face.tuft.position.set(0, 0.227, 0.264);
    owl.face.coat.geometry = this.coat;
    for (const { leg } of owl.limbs) leg.scale.setScalar(1);
  }
  pose(owl, rig, shade, h, actor, calm) {
    const { bike, side, seatTime: u, walk } = h;
    const settle = smooth(u, 0.22, bike ? 0.75 : 0.674);
    const scale = mix(1, bike ? 0.698 : 0.796, settle);
    rig.scale.setScalar(scale);
    const load = calm ? 0 : bell(u - (bike ? 0.795 : 0.665), 0.075);
    const dip = calm ? 0 : pulse(u, 0.013, bike ? 0.225 : 0.28);
    const exertion = calm ? 0 : pulse(u, 0.29, 0.734);
    rig.position.y = h.height - 0.032 * load;
    shade.position.y = 0.079;
    shade.material.opacity *= 1 - smooth(u, 0.32, 0.69);
    const { body, face } = owl;
    body.rotation.x += 0.073 * settle + 0.3 * dip + (bike ? 0.43 : 0.241) * exertion + 0.092 * load;
    body.position.y -= 0.058 * dip + 0.047 * load;
    body.rotation.z += side * (bike ? -0.19 : 0.21) * exertion;
    face.neck.rotation.x += 0.16 * dip - 0.22 * exertion + 0.104 * load;
    face.neck.rotation.z -= side * 0.16 * exertion;
    face.frames.position.y += 0.029 * load;
    face.tuft.rotation.x += 0.26 * load;
    if (bike) this.putOnHelmet(owl, actor, h, scale, calm);
    this.support.visible = u > 0.005;
    for (const limb of owl.limbs) {
      const { s, lift } = limb;
      const outside = s === -side;
      if (!bike) {
        if (outside) {
          const panel = actor.doors[side].panel;
          const inner = smooth(u, 0.276, 0.625);
          const touch = smooth(walk, 0.4, 1) * smooth(u, 0, 0.109) * (1 - smooth(u, 0.894, 0.992));
          this.hold(
            lift,
            panel,
            side * mix(0.88, 0.49, inner),
            mix(0.532, 0.421, inner),
            touch,
            mix(0.329, -0.22, inner),
          );
        }
        this.hold(
          lift,
          actor.chassis,
          -s * 0.281,
          0.827,
          smooth(u, outside ? 0.9 : 0.367, outside ? 1 : 0.585),
          -0.281,
        );
      } else {
        const take = smooth(walk, 0.35, 1) * smooth(u, 0, 0.054) * (1 - smooth(u, 0.29, 0.436));
        this.hold(lift, actor.pilot.face.cap, s * 0.507, 0.052, take, 0.063);
        this.hold(
          lift,
          actor.chassis,
          -s * 0.376,
          1.177,
          smooth(u, outside ? 0.35 : 0.31, outside ? 0.55 : 0.51),
          -0.446,
        );
      }
      this.foot(owl, actor, limb, h, outside, scale);
    }
  }
  putOnHelmet(owl, actor, h, scale, calm) {
    const cap = actor.pilot.face.cap;
    const u = h.seatTime,
      fit = smooth(u, 0.058, 0.338);
    const lift = pulse(u, 0.054, 0.338);
    const tuck = smooth(u, 0.152, 0.233);
    const at = actor.chassis.worldToLocal(owl.head.getWorldPosition(this.point));
    cap.position.set(
      at.x * fit + h.side * 0.17 * lift,
      mix(1.034, at.y, fit) + (calm ? 0 : 0.59 * lift),
      mix(0.597, at.z, fit) + 0.14 * lift,
    );
    cap.rotation.set(-0.14 * (1 - fit), pi, 0);
    actor.chassis.getWorldQuaternion(this.quat).invert();
    this.quat.multiply(owl.head.getWorldQuaternion(this.headRotation));
    cap.quaternion.slerp(this.quat, fit);
    cap.scale.setScalar(mix(0.698, scale, fit));
    owl.face.coat.geometry = tuck > 0.9 ? actor.pilot.face.coat.geometry : this.coat;
    const tuft = owl.face.tuft;
    tuft.scale.set(1 - 0.29 * tuck, 1 - 0.32 * tuck, 1 - 0.36 * tuck);
    tuft.position.set(0, mix(0.227, 0.407, tuck), mix(0.264, -0.134, tuck));
  }
  // Keep the doorway in profile and continue following the street camera
  // underneath. Controls are live during the return to the chase view.
  frame(m, l, aim, tight, dt, launch, clearance) {
    const hop = m.transition;
    if (m.settings.reduced || m.office || m.atHome || m.mode === 'air') {
      this.shot = null;
      return;
    }
    if (hop) {
      if (this.shot !== hop) {
        this.shot = hop;
        this.amount = 0;
        this.sweep = null;
      }
      this.amount = smooth(hop.t, 0, hop.board ? Math.min(0.68, hop.approach + 0.31) : 0.54);
    } else if (this.shot) {
      this.amount = Math.max(
        0,
        this.amount - dt * (Math.abs(m.speed) > 0.5 ? 1.59 : launch > 0.5 ? 0.02 : 1.21),
      );
      if (!this.amount) this.shot = null;
    }
    if (!this.shot) return;
    const { v, side, bike, seatTime: u } = this.shot;
    const close = hop ? u : m.ride ? 1 : 0;
    const facing = launch && !hop ? smooth(1 - launch, 0, 0.42) : 0;
    const c = Math.cos(v.yaw),
      s = Math.sin(v.yaw);
    const a = hop ? this.amount : smooth(this.amount, 0, 1);
    const offset = side * (bike ? 0.41 : 0.79) * (1 - 0.81 * close);
    const fromX = l.position.x - v.x,
      fromZ = l.position.z + v.z;
    const start = Math.atan2(fromX, fromZ);
    const target =
      -v.yaw +
      side * ((bike ? 2.12 : 2.39) - (bike ? 1.025 : 0.275) * pulse(close, 0.16, 0.967) + 0.08 * facing);
    // Unwrap the sweep as the walking camera follows around the bumper.
    // A change of sign at +/- pi mustn't reverse an in-progress pan.
    const arc = angleTo(start, target);
    this.sweep = this.sweep === null ? arc : this.sweep + angleTo(this.sweep, arc);
    const angle = start + a * this.sweep;
    const radius = mix(
      Math.hypot(fromX, fromZ),
      (bike ? 5.15 : 5.58) + tight * 1.6 - smooth(close, 0.52, 1) * (bike ? 1.57 : 1.45) - 0.41 * facing,
      a,
    );
    const dx = Math.sin(angle),
      dz = Math.cos(angle);
    const height = mix(
      l.position.y,
      (bike ? 2.36 + 0.52 * pulse(close, 0.31, 0.89) : 2.76) + 0.41 * tight - 0.74 * facing,
      a,
    );
    const distance = clearance(this.origin.set(v.x, 0, v.z), -dx, dz, radius, height);
    const short = 1 - distance / radius;
    l.position.set(v.x + dx * distance, height + short * 3.1, -v.z + dz * distance);
    aim.x = mix(aim.x, v.x + c * offset, a);
    aim.y = mix(aim.y, (bike ? 0.931 : 0.711) + close * 0.29 + 0.19 * facing, a);
    aim.z = mix(aim.z, -v.z + s * offset, a);
    l.lookAt(aim);
    l.fov = mix(l.fov, (bike ? 41 : 40) + tight * 21 + short * 14 - 4 * facing, a);
  }
  foot(owl, actor, { leg, s, link }, h, outside, scale) {
    const { side, seatTime: u, bike } = h;
    const weight = smooth(u, 0.007, 0.12);
    if (!weight) return;
    let x, y, z, lift;
    if (bike) {
      const step = outside ? smooth(u, 0.258, 0.495) : smooth(u, 0.459, 0.792);
      lift = outside ? pulse(u, 0.258, 0.495) : pulse(u, 0.41, 0.817);
      x = mix(h.stance + (outside ? 0.132 : -0.132) * side, -s * 0.305, step);
      if (!outside) x += 0.234 * side * pulse(u, 0.39, 0.668);
      // Plant the near boot, swing the other over the saddle, then lower it onto its peg.
      y = outside
        ? mix(0.068, 0.563, step) + 0.08 * lift
        : 0.068 + 1.079 * smooth(u, 0.391, 0.574) - 0.584 * smooth(u, 0.674, 0.835);
      z = mix(0.111, 0.085, step) + (outside ? 0.045 : 0.663) * lift;
    } else {
      const a = outside ? 0.392 : 0.289,
        b = outside ? 0.73 : 0.635;
      const step = smooth(u, a, b);
      lift = pulse(u, a, b);
      x =
        mix(h.stance + (outside ? 0.057 : -0.188) * side, -s * 0.166, step) +
        side * 0.115 * pulse(u, 0.102, 0.439);
      y = mix(0.066, 0.261, step) + 0.227 * lift;
      z = mix(h.along + (outside ? -0.182 : 0.035), -0.276, step);
    }
    const target = this.point.set(x, y, z);
    owl.root.worldToLocal(actor.chassis.localToWorld(target));
    leg.position.lerp(target, weight);
    leg.rotation.x = mix(leg.rotation.x, (outside ? -0.35 : 0.6) * lift, weight);
    leg.rotation.y = mix(leg.rotation.y, side * 0.17 * lift, weight);
    leg.scale.setScalar(mix(1, bike ? 0.813 / scale : 0.91, smooth(u, 0.26, 0.8)));
    const top = this.point.set(s * 0.17, 0.344, 0.035);
    this.delta.subVectors(leg.position, top);
    link.position.lerpVectors(leg.position, top, 0.5);
    link.scale.y = this.delta.length();
    link.quaternion.setFromUnitVectors(down, this.delta.normalize());
  }
}
