import { T, pi, software } from './mesh.mjs';
import { texture } from './surface.mjs';
import { lampPosts } from '../roam.mjs';

// Local solar time. Each key supplies zenith, mid-sky, horizon, mist, direct
// light, skylight, ground bounce and the reflection in the office windows.
const stops = [
  [0, 0x030824, 0x14234a, 0x524377, 0x182b52, 0x91acff, 0x829bdd, 0x7c627d, 0x364775],
  [5, 0x0d1741, 0x393c83, 0xdc6d7d, 0x464671, 0xffaf86, 0xc5affe, 0xab626b, 0xb57894],
  [7.5, 0x326eb4, 0x83c9ed, 0xffdeae, 0xa4bfd6, 0xffdeb0, 0xe9f7ff, 0xffbe9d, 0xffdfbb],
  [12, 0x145da4, 0x6fbffd, 0xd4edff, 0x97c0df, 0xfff7e1, 0xe6f6ff, 0xffddbb, 0x8ed4ff],
  [16.5, 0x3277b8, 0x94c8eb, 0xffdfa5, 0xb4b3c9, 0xffdda9, 0xd9f1ff, 0xffc091, 0xffdeab],
  [18, 0x2e3275, 0xbb657a, 0xffb16c, 0xb77980, 0xffac61, 0xb1bfff, 0xff946e, 0xff954a],
  [19, 0x141f51, 0x543572, 0xeb6b83, 0x564773, 0xff9689, 0x99b8ff, 0xc87391, 0xa96488],
  [20.5, 0x060e31, 0x222958, 0x61417b, 0x263675, 0x9fb4ff, 0x8da7ea, 0x7f617c, 0x49598c],
  [24, 0x030824, 0x14234a, 0x524377, 0x182b52, 0x91acff, 0x829bdd, 0x7c627d, 0x364775],
].map(([hour, ...colors]) => ({ hour, colors: colors.map((c) => new T.Color(c)) }));

// These additive pools never move or need depth sorting. One buffer
// lets software WebGL draw the whole street in a single ordinary draw.
function lampGeometry(plane) {
  const vertices = new Float32Array(lampPosts.length * 12);
  const uv = new Float32Array(lampPosts.length * 8);
  const indices = new Uint16Array(lampPosts.length * 6);
  const position = plane.attributes.position;
  lampPosts.forEach(({ x, z, end }, i) => {
    for (let j = 0; j < 4; j++) {
      const p = 12 * i + 3 * j;
      vertices[p] = x + position.getX(j);
      vertices[p + 1] = 0.026;
      vertices[p + 2] = -z + (end ? -2.06 : 2.06) - position.getY(j);
    }
    uv.set(plane.attributes.uv.array, 8 * i);
    for (let j = 0; j < 6; j++) indices[6 * i + j] = 4 * i + plane.index.getX(j);
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
  geometry.setIndex(new T.BufferAttribute(indices, 1));
  return geometry;
}
export function streetLights(parent) {
  const map = texture(96, 96, (c) => {
    const gradient = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    gradient.addColorStop(0, '#ffcb77');
    gradient.addColorStop(0.46, '#ffb45670');
    gradient.addColorStop(1, '#ffb45600');
    c.fillStyle = gradient;
    c.fillRect(0, 0, 96, 96);
  });
  map.userData.shared = false;
  const mat = new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const geometry = new T.PlaneGeometry(8.6, 10.2);
  const lights = software
    ? new T.Mesh(lampGeometry(geometry), mat)
    : new T.InstancedMesh(geometry, mat, lampPosts.length);
  if (!software) {
    const matrix = new T.Matrix4().makeRotationX(-pi / 2);
    lampPosts.forEach(({ x, z, end }, i) =>
      lights.setMatrixAt(i, matrix.setPosition(x, 0.026, -z + (end ? -2.06 : 2.06))),
    );
  }
  parent.add(lights);
  return (darkness) => {
    lights.visible = darkness > 0.015;
    mat.opacity = 0.56 * darkness;
  };
}
export function daylight(scene, key, rim, fill, warm) {
  const state = { colors: stops[0].colors.map((c) => c.clone()), moon: 0, orb: new T.Vector3() };
  const inside = new T.Color(0xffdeae),
    cool = new T.Color(0xd6e1ff),
    edge = new T.Color(0x81c2ff);
  return (clock, interior, site) => {
    const h = clock.hour;
    let index = 1;
    while (stops[index].hour < h) index++;
    const from = stops[index - 1],
      to = stops[index];
    const ratio = T.MathUtils.smoothstep(h, from.hour, to.hour);
    for (let j = 0; j < 8; j++) state.colors[j].lerpColors(from.colors[j], to.colors[j], ratio);
    const moon = 1 - T.MathUtils.smoothstep(h, 5, 7) + T.MathUtils.smoothstep(h, 17.4, 20.35);
    const phase = (pi * (h - 6)) / 12;
    const cos = Math.cos(phase),
      sun = Math.sin(phase);
    state.moon = moon;
    // A single world-space direction for the disc, speculars, the shadow
    // camera and the projected skyline. North is negative Z in the renderer.
    state.dx = 8 * cos * (1 - 1.72 * moon);
    state.dy = 2.52 + Math.abs(sun) * (10.25 - moon * 4.5);
    state.dz = -6.52;
    state.orb.set(state.dx, state.dy, state.dz).normalize();
    scene.fog.density = 0.00392 + moon * 0.00157 + 0.00109 * (1 - Math.abs(sun));
    scene.fog.color.copy(state.colors[3]);
    scene.background.copy(state.colors[3]);
    const sheltered = interior ? 0.62 : site ? 0.34 : 0;
    key.color.copy(state.colors[4]).lerp(inside, sheltered);
    key.intensity = 2.56 - 1.47 * moon + sheltered * (0.68 * moon - 0.14);
    fill.color.copy(state.colors[5]).lerp(cool, sheltered);
    fill.groundColor
      .copy(state.colors[6])
      .lerp(inside, sheltered * 0.7)
      .multiplyScalar(0.78);
    fill.intensity = 1.28 - 0.54 * moon + sheltered * (0.12 + 0.32 * moon);
    rim.color.copy(edge).lerp(state.colors[5], 0.31);
    rim.position.set(-state.dx * 0.9, 5.35, 9.75);
    rim.intensity = 1.05 + 0.51 * moon;
    warm.intensity = 8 + moon * (site ? 14 : 12);
    return state;
  };
}

// Keep the light's film plane on the shadow texel grid as the camera
// tracks a moving subject. Rounding world X/Z still crawls at oblique angles.
const right = new T.Vector3(),
  up = new T.Vector3();
export function followShadow(key, sun, x, y, z) {
  const { camera, mapSize } = key.shadow;
  const target = key.target.position.set(x, y, z);
  right.set(sun.z, 0, -sun.x).normalize();
  up.crossVectors(sun, right);
  const width = (camera.right - camera.left) / mapSize.x;
  const height = (camera.top - camera.bottom) / mapSize.y;
  const u = target.dot(right),
    v = target.dot(up);
  target.addScaledVector(right, Math.round(u / width) * width - u);
  target.addScaledVector(up, Math.round(v / height) * height - v);
  key.position.copy(target).addScaledVector(sun, 21);
}
