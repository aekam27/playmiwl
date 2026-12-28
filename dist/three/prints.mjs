import { T, block, group, bake } from './mesh.mjs';
import { artMap } from './surface.mjs';

// UVs are local to each print, so every copy shares one texture including
// its mipmaps. Inset the cut line to avoid sampling a neighbouring poster.
const sheets = {
  wayfinding: [1024, 768],
  'night-shift': [1280, 720],
  'miwl-portraits': [640, 640],
  'harbour-sunrise': [850, 340],
};
// Four columns, in the same order as the office sites. The entrance,
// landing pad and lift reuse the same mip chain, including at night.
export function emblem(parent, site, x, y, z, size) {
  const id = site.id;
  const face = artwork(
    parent,
    ['wayfinding', (id % 4) * 256, Math.floor(id / 4) * 256, 256, 256],
    x,
    y,
    z,
    size,
  );
  face.material.alphaTest = 0.45;
  return face;
}
export const prints = {
  harbour: ['harbour-sunrise', 0, 0, 850, 340],
  graduate: ['miwl-portraits', 0, 0, 320, 320],
  tea: ['night-shift', 0, 448, 640, 272],
  coffee: ['night-shift', 640, 448, 640, 272],
  posters: [0, 1, 2, 3].map((i) => ['night-shift', i * 320, 0, 320, 448]),
  coffeeBag: ['night-shift', 340, 116, 280, 280],
};
export function artwork(parent, [name, sx, sy, sw, sh], x, y, z, width, height = (width * sh) / sw) {
  const [w, h] = sheets[name];
  const geo = new T.PlaneGeometry(width, height);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (sx + 3 + uv.getX(i) * (sw - 6)) / w, 1 - (sy + 3 + (1 - uv.getY(i)) * (sh - 6)) / h);
  }
  const map = artMap(name);
  const mat = new T.MeshBasicMaterial({ map, color: 0xfffbf3 });
  const face = new T.Mesh(geo, mat);
  parent.add(face);
  face.position.set(x, y, z);
  // Slow connections can enter the scene before an optional print loads.
  // Its painted backing stays visible until the art is ready.
  if (!map.image) {
    face.visible = false;
    const show = () => {
      face.visible = true;
      map.removeEventListener('decoded', show);
    };
    map.addEventListener('decoded', show);
    mat.addEventListener('dispose', () => map.removeEventListener('decoded', show));
  }
  return face;
}

// A shallow black frame, brass reveal and a narrow picture lamp.
export function poster(g, index, x, y, z, w) {
  const h = w * 1.4;
  block(g, 0x192532, x, y, z, w + 0.17, h + 0.17, 0.144);
  block(g, 0xc69950, x, y, z + 0.072, w + 0.073, h + 0.073, 0.026, 'metal');
  block(g, 0x21374a, x, y + h * 0.5 + 0.125, z + 0.089, w * 0.64, 0.086, 0.245);
  block(g, 0xffdd99, x, y + h * 0.5 + 0.083, z + 0.139, w * 0.6, 0.024, 0.138, 'light');
  return artwork(g, prints.posters[index], x, y, z + 0.092, w);
}
export function pinnedPhoto(g, x, y, z, w) {
  const card = group(g, x, y, z);
  card.rotation.z = -0.104;
  block(card, 0xffefce, 0, -w * 0.07, 0, w * 1.14, w * 1.27, 0.016);
  artwork(card, prints.graduate, 0, 0, 0.011, w);
  block(card, 0xe8b15a, 0, w * 0.57, 0.021, w * 0.37, w * 0.12, 0.016).rotation.z = 0.05;
  return bake(card, false);
}
