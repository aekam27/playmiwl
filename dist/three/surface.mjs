import { T, skin, lean, software } from './mesh.mjs';

// Indexed parametric surfaces. Reverse winding for the opposite side when
// mirroring a panel, keeping the normals continuous across sampling rows.
export function surface(nx, ny, sample, flip = false) {
  const positions = [],
    indices = [],
    uv = [];
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const u = i / nx,
        v = j / ny;
      positions.push(...sample(u, v));
      uv.push(u, v);
      if (i === nx || j === ny) continue;
      const a = j * (nx + 1) + i,
        b = a + 1,
        c = a + nx + 1,
        d = c + 1;
      if (flip) indices.push(a, c, b, b, c, d);
      else indices.push(a, b, c, b, d, c);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
export function patch(parent, color, finish, nx, ny, sample, flip) {
  if (software) {
    if (nx >= 10) nx = Math.max(6, Math.ceil(nx / 5) * 2);
    if (ny >= 6) ny = Math.ceil(ny / 5) * 2;
  } else if (lean) {
    if (nx >= 16) nx = Math.ceil(nx / 3) * 2;
    if (ny >= 8) ny = Math.ceil(ny / 3) * 2;
  }
  return skin(parent, surface(nx, ny, sample, flip), color, finish);
}
export function spline(parent, color, finish, points, r = 0.012, segments = 16, sides = 6) {
  if (lean) {
    segments = Math.min(segments, Math.max(5, Math.ceil(segments * (software ? 0.39 : 0.62))));
    sides = Math.min(sides, software ? 3 : 4);
  }
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  return skin(parent, new T.TubeGeometry(curve, segments, r, sides, false), color, finish);
}
export function sign(g, label, x, y, z, w, h, color = '#ffdb8c', bg = '#102033') {
  const paint = (ctx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 640, 128);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.strokeRect(7, 7, 626, 114);
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 77px Arial, sans-serif';
    ctx.fillText(label, 320, 69, 590);
  };
  const map = texture(640, 128, paint);
  map.userData.shared = false;
  const face = decal(g, map, x, y, z, w, h);
  face.updateLabel = (value) => {
    if (value === label) return;
    label = value;
    paint(map.image.getContext('2d'));
    map.needsUpdate = true;
  };
  return face;
}
export function decal(g, texture, x, y, z, w, h) {
  const mat = new T.MeshBasicMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.1,
    depthWrite: false,
  });
  const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z);
  g.add(m);
  return m;
}
export function texture(w, h, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d'), w, h);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.userData.shared = true;
  map.anisotropy = software ? 1 : 4;
  return map;
}
export const mix = (a, b, t) => a + (b - a) * t;
export const bell = (x, width) => Math.exp(-(x * x) / (width * width));

// Material maps are shared across stages. Keep the decoded textures warm for
// retries and track switches while releasing per-stage geometry and uniforms.
const maps = new Map();
export function artMap(name) {
  if (!maps.has(name)) {
    const map = new T.TextureLoader().load('art/' + name + '.webp', (tex) =>
      tex.dispatchEvent({ type: 'decoded' }),
    );
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.MirroredRepeatWrapping;
    map.anisotropy = 4;
    map.userData.shared = true;
    maps.set(name, map);
  }
  return maps.get(name);
}
export function drawMesh(parent, geo, material, cast = true, receive = true) {
  const mesh = new T.Mesh(geo, material);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}
