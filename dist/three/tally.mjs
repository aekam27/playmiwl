import { T, block, ball, pi, damp } from './mesh.mjs';
import { sign, texture, bell } from './surface.mjs';

const smooth = T.MathUtils.smoothstep;

// The report is saved on input. The three drums move afterwards, so
// a rapid second tap or standing up never has to wait for the animation.
export class DeskMotion {
  glance = 0;
  press = 0;
  miss = 0;
  win = 0;
  flip = 1;
  update(d, dt, reduced) {
    const working = d.checking;
    if (this.report !== d || d.phase !== 'done') this.celebrate = false;
    else if (this.rows === 2 && d.rows === 3) this.celebrate = true;
    this.report = d;
    this.rows = d.rows;
    const sent = this.celebrate && d.active;
    const success = sent ? d.elapsed : working && d.feedback > 0 ? 0.28 - d.feedback : 1;
    const fail = working && d.feedback < 0 ? 0.38 + d.feedback : 1;
    // Follow through if the player leaves mid-wink. No extra animation
    // on reduced motion or when a completed report is restored.
    const target = sent ? smooth(d.elapsed, 0.09, 0.345) * (1 - smooth(d.elapsed, 0.81, 1.17)) : 0;
    this.glance = !reduced && d.seated ? damp(this.glance, target, 21, dt) : 0;
    this.press = reduced ? 0 : bell(Math.min(success, fail) - 0.061, 0.042);
    this.win = reduced ? 0 : bell(success - 0.141, 0.067);
    this.miss = reduced ? 0 : bell(fail - 0.164, 0.095);
    this.flip = reduced ? 1 : smooth(success, 0.014, 0.16) + 0.089 * bell(success - 0.179, 0.037);
  }
  angle(index, rows) {
    if (index === rows) return (-pi / 2) * this.miss;
    if (index > rows) return 0;
    return (pi / 2) * (index === rows - 1 ? this.flip : 1);
  }
}

// Print all faces on one strip. Each rotor has a numbered front, a
// checked top and a red underside. Rotation alone changes the readout.
function faces() {
  const map = texture(768, 128, (c) => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '900 86px Arial, sans-serif';
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i === 3 ? '#52e0aa' : i === 4 ? '#ed5436' : '#112738';
      c.fillRect(0, 0, 128, 128);
      if (i < 3) {
        c.fillStyle = '#fff4d2';
        c.fillText(String(i + 1), 64, 70);
      } else if (i !== 5) {
        c.strokeStyle = i === 3 ? '#102939' : '#fff6dd';
        c.lineWidth = 17;
        c.lineJoin = c.lineCap = 'round';
        c.beginPath();
        if (i === 3) {
          c.moveTo(28, 65);
          c.lineTo(53, 90);
          c.lineTo(99, 37);
        } else {
          c.moveTo(35, 35);
          c.lineTo(93, 93);
          c.moveTo(93, 35);
          c.lineTo(35, 93);
        }
        c.stroke();
      }
      c.fillStyle = '#ffffff14';
      c.fillRect(0, 0, 128, 62);
      c.fillStyle = '#07172666';
      c.fillRect(0, 62, 128, 4);
      c.translate(128, 0);
    }
  });
  map.userData.shared = false;
  return new T.MeshBasicMaterial({ map });
}

export function tally(parent) {
  block(parent, 0x102638, 0, 2.359, -0.258, 2.39, 0.545, 0.158);
  block(parent, 0x112638, -0.552, 2.359, -0.019, 1.285, 0.543, 0.361);
  block(parent, 0xffc253, -0.552, 2.359, 0.16, 1.206, 0.447, 0.026, 'metal');
  sign(parent, 'MIWL  /  04', -0.552, 2.359, 0.176, 1.182, 0.414, '#172b3c', '#ffca56');
  for (const s of [-1, 1]) {
    block(parent, 0x112638, 0.64, 2.359 + s * 0.247, -0.022, 1.11, 0.052, 0.543);
    block(parent, 0xf5b957, 0.64, 2.359 + s * 0.208, 0.245, 1.11, 0.054, 0.025, 'metal');
  }
  const material = faces();
  const drums = [];
  for (let n = 0; n < 3; n++) {
    const geometry = new T.BoxGeometry(0.287, 0.318, 0.318);
    const uv = geometry.attributes.uv;
    // BoxGeometry stores +X, -X, +Y, -Y, +Z, -Z in four-vertex groups.
    const panels = [5, 5, 3, 4, n, 5];
    for (let i = 0; i < uv.count; i++) uv.setX(i, (panels[Math.floor(i / 4)] + 0.03 + 0.94 * uv.getX(i)) / 6);
    const drum = new T.Mesh(geometry, material);
    drum.position.set(0.28 + 0.314 * n, 2.359, 0.002);
    parent.add(drum);
    drums.push(drum);
  }
  for (const x of [0.107, 1.104]) {
    block(parent, 0x132838, x, 2.359, -0.015, 0.057, 0.452, 0.408);
    ball(parent, 0xffcc72, x, 2.359, 0.19, 0.018, 0.018, 0.009, 'metal');
  }
  block(parent, 0x112638, 1.161, 2.359, -0.015, 0.067, 0.452, 0.408);
  return (motion, rows) => {
    for (let i = 0; i < 3; i++) drums[i].rotation.x = motion.angle(i, rows);
  };
}
