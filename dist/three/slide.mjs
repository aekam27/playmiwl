import { T, group, rounded, pi } from './mesh.mjs';
import { texture, mix, bell } from './surface.mjs';

function print(parent, width, height, paint) {
  const map = texture(512, Math.round((512 * height) / width), paint);
  map.userData.shared = false;
  const sheet = new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
  );
  parent.add(sheet);
  return sheet;
}
function props(scene) {
  const slide = group(scene);
  rounded(slide, 0xffbb23, 0, 0, 0, 1.59, 1.12, 0.072, 0.03);
  const slideFace = print(slide, 1.5, 1.03, (g, w, h) => {
    g.fillStyle = '#fffae7';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#0f2949';
    g.font = '1000 108px Nunito,sans-serif';
    g.fillText('MIWL', 26, 116);
    g.fillStyle = '#13a59f';
    for (let i = 0; i < 5; i++) g.fillRect(32 + i * 64, h - 70 - i * 33, 47, 42 + i * 33);
    g.fillStyle = '#ff9718';
    g.beginPath();
    g.arc(409, 231, 66, 0, 2 * pi);
    g.fill();
    g.fillStyle = '#e93a39';
    g.beginPath();
    g.moveTo(409, 231);
    g.arc(409, 231, 66, -pi / 2, 0);
    g.fill();
  });
  slideFace.position.z = 0.039;
  const sticker = print(scene, 1.36, 0.42, (g, w, h) => {
    g.fillStyle = '#f73334';
    g.fillRect(0, 0, w, h);
    g.font = '1000 105px Nunito,sans-serif';
    g.textAlign = 'center';
    g.fillStyle = 'white';
    g.fillText('VESPER', w / 2, h * 0.74);
  });
  return { slide, sticker };
}
const ease = (x) => T.MathUtils.smoothstep(x, 0, 1);

// Both pieces move through the room. The old name tag flies back to its
// owner, while the chart follows the running player all the way to his bag.
export function slideGag(scene) {
  let kit;
  const label = new T.Vector3();
  return (m, bird, rig, meeting) => {
    if (kit) kit.slide.visible = kit.sticker.visible = false;
    // The same chart reappears at the table. Follow the wing all the
    // way through the reveal, even if the player leaves mid-gesture.
    if (meeting?.present > 0.01) {
      const { slide, sticker } = (kit ??= props(scene));
      sticker.visible = false;
      slide.visible = true;
      const size = meeting.present * 0.78;
      slide.scale.setScalar(size);
      slide.rotation.set(-0.12, 1.88, 0.54 * (1 - meeting.present) - 0.08);
      bird.limbs[1].lift.tip.getWorldPosition(slide.position);
      label.set(0.26, 0.43, 0.05).applyEuler(slide.rotation);
      slide.position.addScaledVector(label, size);
      return;
    }
    const shift = m.firstShift,
      r = m.office;
    if (!shift.street || !r || r.upper || r.ride || r.site !== m.shuttle.site) return;
    const age = m.time - (shift.grabAt ?? -10);
    const caught = shift.resolved;
    if (caught ? age >= 1.46 || m.settings.reduced : !m.plots.sofa?.[1]?.shift) return;
    const { slide, sticker } = (kit ??= props(scene));
    const t = m.settings.reduced ? 0 : caught ? shift.grabAt : m.time;
    const x = r.site.x + 4.28,
      y = 1.54 + 0.1 * Math.sin(t * 3.4),
      z = -r.site.z - 4.42;
    const yaw = -0.52,
      tilt = 0.07 * Math.sin(t * 2.9);
    slide.visible = sticker.visible = true;
    slide.position.set(x, y, z);
    slide.rotation.set(-0.08, yaw, tilt);
    slide.scale.setScalar(1);
    label.set(-0.032, 0.281, 0.052).applyEuler(slide.rotation).add(slide.position);
    sticker.position.copy(label);
    sticker.rotation.set(-0.08, yaw, tilt - 0.044);
    sticker.scale.setScalar(1);
    if (!caught) return;
    const pop = ease(age / 0.23),
      rip = ease((age - 0.09) / 0.53);
    sticker.position.set(
      mix(label.x, r.site.x + 6.64, rip),
      mix(label.y, 1.8, rip) + 1.08 * Math.sin(rip * pi),
      mix(label.z, -r.site.z - 4.78, rip),
    );
    sticker.rotation.set(
      -0.09 + Math.sin(rip * pi) * 1.24,
      yaw - 0.42 * rip,
      tilt - 2 * pi * rip - 0.18 * pop,
    );
    sticker.scale.setScalar((1 + 0.16 * pop) * (1 - ease((age - 0.99) / 0.27)));
    const fly = ease((age - 0.13) / 0.64),
      stash = ease((age - 0.87) / 0.44);
    slide.position.set(
      mix(x, m.p.x + 0.3 * stash, fly),
      mix(y, 2.32, fly) + 0.92 * Math.sin(fly * pi) - 1.45 * stash,
      mix(z, -m.p.z + 0.33, fly),
    );
    slide.rotation.set(
      -0.08 + 0.18 * fly,
      yaw * (1 - fly) + 0.57 * Math.sin(pi * fly),
      tilt + 0.25 * pop - 0.34 * fly + 0.8 * stash,
    );
    slide.scale.setScalar((1 + 0.1 * pop) * (1 - stash));
    const reach = bell(age - 0.55, 0.26),
      impact = bell(age - 0.79, 0.092),
      settle = bell(age - 0.93, 0.09);
    rig.position.y += 0.25 * reach + 0.09 * settle;
    bird.root.rotation.y += Math.sin(fly * pi) * 0.47;
    bird.body.scale.y *= 1 + 0.09 * reach - 0.18 * impact + 0.065 * settle;
    bird.body.rotation.z += 0.18 * reach - 0.14 * settle;
    bird.face.neck.rotation.x -= 0.46 * reach - 0.27 * impact;
    bird.face.frames.position.y += 0.117 * settle;
    bird.face.jaw.rotation.x += 0.48 * reach;
    for (const { s, lift } of bird.limbs) lift.shoulder.rotation.z += (1.4 + 0.44 * s) * reach;
  };
}
