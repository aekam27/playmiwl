// Enamel, cast edges and painted type shared by the street fixtures.
import { T, pi, skin, post } from './mesh.mjs';
import { decal, texture } from './surface.mjs';

export const navy = 0x122137,
  brass = 0xe39840,
  gold = 0xffcf73,
  ivory = 0xffefce;
const bead = new T.SphereGeometry(1, 10, 7);
export function oval(g, c, x, y, z, rx, ry = rx, rz = rx, finish) {
  const part = skin(g, bead, c, finish);
  part.position.set(x, y, z);
  part.scale.set(rx, ry, rz);
  return part;
}
export function disc(g, c, x, y, z, r, depth, f) {
  return post(g, c, x, y, z, r, r, depth, r > 0.2 ? 24 : 12, f).rotateX(pi / 2);
}
// Bevel a cut metal silhouette in the XY plane. The given depth is the
// centre, so each layer can be recessed into the one behind it.
export function cut(g, c, points, z, depth, bevel = 0.02, f) {
  const outline = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  const part = skin(
    g,
    new T.ExtrudeGeometry(outline, {
      depth,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 1,
    }),
    c,
    f,
  );
  part.position.z = z - depth / 2;
  return part;
}
export function lettering(g, label, x, y, z, w, h, ink = '#ffdf97', paper = '#112031', stamp = false) {
  const width = w > 5 ? 768 : 384,
    height = Math.round((width * h) / w);
  const paint = (ctx) => {
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 ' + Math.round(height * (stamp ? 0.79 : 0.83)) + 'px Arial, sans-serif';
    if (!stamp) {
      ctx.fillStyle = '#703728';
      ctx.fillText(label, width / 2, height * 0.57, width * 0.95);
    }
    ctx.fillStyle = ink;
    ctx.fillText(label, width / 2, height * 0.53, width * 0.95);
    if (stamp) {
      ctx.lineWidth = height * 0.05;
      ctx.strokeStyle = ink;
      ctx.strokeRect(4, 4, width - 8, height - 8);
      ctx.fillStyle = paper;
      for (let i = 0; i < 350; i++) ctx.fillRect((31 * i) % width, (97 * i) % height, 1 + (i % 2), 2);
    }
  };
  const map = texture(width, height, paint);
  map.userData.shared = false;
  const front = decal(g, map, x, y, z, w, h);
  front.material.transparent = false;
  front.material.depthWrite = true;
  front.updateLabel = (text) => {
    if (label === text) return;
    label = text;
    paint(map.image.getContext('2d'));
    map.needsUpdate = true;
  };
  return front;
}
