import { group, block, bar, ring, bake, pi } from './mesh.mjs';
import { sign } from './surface.mjs';
import { reception, reunion } from '../reconcile.mjs';
import { stations } from '../plot-lines.mjs';

const gold = 0xffcc70,
  mint = 0x66ffe3,
  navy = 0x122637,
  cream = 0xfaf0c8;
// The two stations sit against the front partitions of the first cubicles.
// Use real trays and monitors so the documents belong to the room.
function station(root, p, i) {
  const g = group(root, p.x, 0, -p.z);
  const tone = i ? mint : gold;
  const marker = group(g);
  ring(marker, tone, 0, 0.033, 0, 0.74, 0.034, 'light', 40).rotateX(pi / 2);
  ring(marker, cream, 0, 0.031, 0, 0.82, 0.009, 'light', 40).rotateX(pi / 2);
  bake(marker, false);
  const desk = group(g, 0, 1.22, -0.97);
  block(desk, navy, 0, -0.15, -0.14, 1.29, 0.94, 0.35, 'metal');
  block(desk, tone, 0, -0.57, 0.05, 1.27, 0.035, 0.026, 'light');
  if (!i) {
    block(desk, 0xd5e5ff, 0, 0.12, -0.12, 1.26, 0.38, 0.5);
    block(desk, navy, 0, 0.32, -0.12, 1.18, 0.054, 0.53);
    block(desk, 0x23344a, 0, 0.047, 0.133, 0.97, 0.092, 0.026);
    block(desk, mint, 0.49, 0.202, 0.143, 0.141, 0.057, 0.019, 'light');
    block(desk, 0x33455a, 0, -0.186, 0.187, 1, 0.057, 0.398);
    const paper = group(desk, 0, 0.02, 0.115);
    paper.rotation.x = 0.28;
    block(paper, cream, 0, 0, 0.197, 0.72, 0.016, 0.454);
    for (let k = 0; k < 4; k++)
      block(paper, 0x487381, -0.043, 0.011, 0.086 + k * 0.085, 0.49 - k * 0.062, 0.008, 0.023);
    bake(paper, false);
  } else {
    block(desk, 0x23354b, 0, 0.043, 0.043, 1.17, 0.628, 0.084, 'metal');
    block(desk, 0x0e4d5e, 0, 0.043, 0.094, 1.079, 0.54, 0.019, 'light');
    for (let k = 0; k < 4; k++) {
      block(desk, mint, -0.405, 0.212 - k * 0.112, 0.109, 0.066, 0.068, 0.018, 'light');
      block(
        desk,
        k === 2 ? gold : mint,
        -0.047,
        0.212 - k * 0.112,
        0.109,
        0.644 - k * 0.054,
        0.036,
        0.018,
        'light',
      );
    }
    block(desk, 0x345267, 0, -0.34, 0.068, 1.066, 0.06, 0.351, 'metal');
  }
  bake(desk, false);
  const title = group(g, 0, 2.67, -0.916);
  sign(title, p.label.toUpperCase(), 0, 0, 0, 1.91, 0.44, i ? '#75ffe3' : '#ffdf93');
  for (const s of [-1, 1]) bar(title, tone, [0, -0.53, 0], [s * 0.18, -0.35, 0], 0.059, 0.059, 'light');
  bake(title, false);
  return (mask, t) => {
    const active = !(mask & (1 << i));
    title.visible = marker.visible = active;
    if (active) {
      title.position.y = 2.67 + 0.058 * Math.sin(t * 2.4);
      marker.scale.setScalar(1 + 0.038 * Math.sin(t * 3.7));
    }
  };
}
function lobbyMarker(root, point, label, color) {
  const marker = group(root, point.x, 0, -point.z);
  const halo = group(marker);
  ring(halo, color, 0, 0.034, 0, 0.84, 0.035, 'light', 40).rotateX(pi / 2);
  ring(halo, cream, 0, 0.033, 0, 0.93, 0.009, 'light', 40).rotateX(pi / 2);
  bake(halo, false);
  const title = group(marker, 0, 2.74, -1.55);
  sign(title, label, 0, 0, 0, 2.18, 0.46, color === mint ? '#75ffe3' : '#ffdf93');
  for (const s of [-1, 1]) bar(title, color, [0, -0.51, 0], [s * 0.17, -0.34, 0], 0.055, 0.055, 'light');
  bake(title, false);
  return (active, t, hideLabel) => {
    marker.visible = active;
    if (!active) return;
    title.visible = !hideLabel;
    title.position.y = 2.74 + 0.06 * Math.sin(t * 2.4);
    halo.scale.setScalar(1 + 0.04 * Math.sin(t * 3.7));
  };
}
export function investigation(parent, city) {
  const markers = group(parent);
  const lobby = group(parent);
  let workstations, hints;
  return (r, t) => {
    const e = city.people.fallout.repair.lobby;
    lobby.visible = !!e;
    if (e) {
      lobby.position.set(r.site.x, 0, -r.site.z);
      hints ??= [
        lobbyMarker(lobby, reception, 'ORIGINAL', gold),
        lobbyMarker(lobby, reunion, 'SHOW PROOF', mint),
      ];
      const found = e.repair.stage === 'found';
      hints.forEach((update, i) =>
        update(i === Number(found), city.settings.reduced ? 0 : t, found && r.p.x > 1.45),
      );
    }
    const f = r?.upper && !r.seated && !r.ride && r.p.z < 27 && city.plots.here;
    markers.visible = !!f && !f.exposed && (f.tip !== null || f.heard);
    if (!markers.visible) return;
    markers.position.set(r.site.x, r.site.level, -r.site.z);
    workstations ??= stations.map((p, i) => station(markers, p, i));
    for (const update of workstations) update(f.mask, city.settings.reduced ? 0 : t);
  };
}
