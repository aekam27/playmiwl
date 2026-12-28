import assert from 'node:assert/strict';
import { T, group, dispose, meshCopies, configureMeshes } from './dist/three/mesh.mjs';
import { towers, lots } from './dist/roam.mjs';
import { streetAtlas } from './dist/three/street-atlas.mjs';
import { boulevardTrees } from './dist/three/trees.mjs';
import { curbRepair } from './dist/three/works.mjs';
import { CityView } from './dist/three/roam-view.mjs';
import { streetLights } from './dist/three/daylight.mjs';
import { vanityView } from './dist/three/vanity.mjs';
import { elevator } from './dist/three/workplace.mjs';

// Exercise the data and lifetime contracts without requiring a WebGL context in CI.
const ctx = new Proxy(
  {
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  },
  { get: (obj, k) => obj[k] ?? (() => {}) },
);
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };

const fallback = streetAtlas();
await fallback.prepare();
assert.deepEqual(
  fallback.tiles.map((t) => t.image.width),
  [2048, 512],
);
fallback.shade(0.1, 0.2);
const version = fallback.mask.version;
fallback.shade(0.10001, 0.20001);
assert.equal(fallback.mask.version, version);
fallback.shade(0.2, 0.1);
assert.ok(fallback.mask.version > version);
fallback.dispose();

let active;
globalThis.OffscreenCanvas = class {
  transferToImageBitmap() {}
};
globalThis.Worker = class {
  messages = [];
  constructor() {
    active = this;
  }
  postMessage(msg) {
    this.messages.push(msg);
  }
  terminate() {
    this.stopped = true;
  }
};
const bitmap = () => ({
  closed: 0,
  close() {
    this.closed++;
  },
});
const atlas = streetAtlas();
const images = [bitmap(), bitmap()],
  mask = bitmap();
active.onmessage({ data: { tiles: images } });
await atlas.prepare();
assert.equal(atlas.tiles[0].image, images[0]);
atlas.shade(0.3, 0.3);
atlas.shade(0.7, 0.4);
atlas.shade(0.8, 0.4);
assert.equal(active.messages.length, 2, 'one in-flight shadow plus the initial paint');
active.onmessage({ data: { mask } });
assert.equal(atlas.mask.image, mask);
atlas.shade(0.8, 0.4);
assert.equal(active.messages.length, 3);
atlas.dispose();
for (const map of atlas.tiles) map.dispose();
assert.ok(active.stopped);
for (const image of [...images, mask]) assert.equal(image.closed, 1);
const late = bitmap();
active.onmessage({ data: { mask: late } });
assert.equal(late.closed, 1);
const missed = streetAtlas();
missed.ensure();
const unused = [bitmap(), bitmap()];
active.onmessage({ data: { tiles: unused } });
assert.equal(missed.tiles[0].image.width, 2048);
for (const image of unused) assert.equal(image.closed, 1);
missed.dispose();

const street = group(null);
const lot = lots.find((o) => o.w === 4.28);
const repair = curbRepair(street, lot, towers[0]);
const city = { p: { x: lot.x, y: 0, z: lot.z }, settings: { reduced: false }, clock: { hour: 11 } };
for (let i = 0; i < 12; i++) {
  repair(i * 0.2, city);
  street.updateMatrixWorld(true);
  const { min, max } = new T.Box3().setFromObject(street, true);
  assert.ok(min.x >= lot.x - lot.w / 2 && max.x <= lot.x + lot.w / 2);
  assert.ok(min.z >= -lot.z - lot.d / 2 && max.z <= -lot.z + lot.d / 2);
  assert.ok(max.y <= lot.h + 0.05);
}
city.p.x += 100;
repair(3, city);
assert.equal(street.children[0].visible, false);
const trees = boulevardTrees();
trees.avenue(street, 1, [
  [1, 1],
  [2, 2],
]);
trees.avenue(street, 2, [[3, 3]]);
assert.equal(street.children[1].geometry, street.children[2].geometry);
assert.equal(street.children[1].count, 2);
const shader = {
  uniforms: {},
  vertexShader: '#include <begin_vertex>',
  fragmentShader: '#include <map_fragment>',
};
street.children[1].material.onBeforeCompile(shader);
trees.update(10, false);
assert.equal(shader.uniforms.windTime.value, 10);
trees.update(11, true);
assert.equal(shader.uniforms.windTime.value, 0);
dispose(street);

const parent = group(null);
const lift = elevator(parent, towers[4]);
const panels = [];
parent.traverse((o) => {
  if (o.material?.map?.image?.height === 384) panels.push(o);
});
assert.equal(panels.length, 2);
assert.equal(panels[0].material.map, panels[1].material.map);
const floor = (height) => lift({ p: { z: 10 }, height, carDoor: 0, exitDoor: 0 }, 0);
floor(0);
const uv = panels[0].geometry.attributes.uv,
  ground = uv.array.slice();
const printed = panels[0].material.map.version;
floor(0.5);
assert.notDeepEqual(uv.array, ground);
floor(1);
assert.ok(uv.array.every((v) => v >= 0 && v <= 1));
assert.equal(panels[0].material.map.version, printed);
floor(0);
assert.deepEqual(uv.array, ground);
dispose(parent);

// Software rendering must retain every object while reusing its geometry
// and the previous frame's mesh slots, even after a change of direction.
const lampGroup = group(null);
streetLights(lampGroup);
configureMeshes({ compact: true, lean: true, software: true });
const night = streetLights(lampGroup);
const [gpuLamps, cpuLamps] = lampGroup.children;
assert.ok(gpuLamps.isInstancedMesh && !cpuLamps.isInstancedMesh);
assert.equal(cpuLamps.geometry.index.count, gpuLamps.count * 6);
const placement = new T.Matrix4();
for (let i = 0; i < gpuLamps.count; i++) {
  gpuLamps.getMatrixAt(i, placement);
  for (let j = 0; j < 6; j++) {
    const vertex = gpuLamps.geometry.index.getX(j);
    const v = cpuLamps.geometry.index.getX(i * 6 + j);
    const expected = new T.Vector3()
      .fromBufferAttribute(gpuLamps.geometry.attributes.position, vertex)
      .applyMatrix4(placement);
    const actual = new T.Vector3().fromBufferAttribute(cpuLamps.geometry.attributes.position, v);
    assert.ok(expected.distanceTo(actual) < 0.00005);
    assert.deepEqual(
      new T.Vector2().fromBufferAttribute(gpuLamps.geometry.attributes.uv, vertex),
      new T.Vector2().fromBufferAttribute(cpuLamps.geometry.attributes.uv, v),
    );
  }
}
night(0);
assert.ok(!cpuLamps.visible);
night(1);
assert.ok(cpuLamps.visible && cpuLamps.material.opacity === 0.56);
dispose(lampGroup);
const softwareStreet = group(null);
const grove = boulevardTrees();
grove.avenue(softwareStreet, 1, [
  [1, 1],
  [2, 2],
]);
const [first, second] = softwareStreet.children;
assert.ok(first.isMesh && second.isMesh && !first.isInstancedMesh);
assert.equal(first.geometry, second.geometry);
assert.notEqual(first.material.color.getHex(), second.material.color.getHex());
assert.equal(second.matrix.elements[14], -2);
const breeze = {
  vertexShader: '#include <begin_vertex>',
  fragmentShader: '#include <map_fragment>',
  uniforms: {},
};
second.material.onBeforeCompile(breeze);
grove.update(7, false);
assert.equal(breeze.uniforms.windTime.value, 7);
const crowd = group(softwareStreet);
const batch = meshCopies(crowd, first.geometry, first.material);
const position = new T.Matrix4().makeTranslation(1, 0, 3);
const a = batch.add(position);
const b = batch.add(position.makeTranslation(5, 0, -8));
batch.flush();
assert.equal(a.matrix.elements[12], 1);
assert.equal(b.geometry, a.geometry);
assert.equal(batch.add(position), a);
batch.flush();
crowd.updateMatrixWorld();
assert.equal(a.matrixWorld.elements[12], 5);
assert.equal(b.visible, false);
batch.flush();
assert.equal(a.visible, false);
batch.add(position);
assert.equal(batch.add(position), b);
batch.flush();
assert.ok(a.visible && b.visible);
assert.equal(crowd.children.length, 2);
dispose(softwareStreet);

// Software mirrors reuse the main backbuffer. They must never leave
// the viewport cropped, even when a frame is interrupted.
const scene = new T.Scene();
const rig = group(scene, 0, 0, 3);
const mirror = new T.Mesh(new T.CircleGeometry(1), new T.MeshBasicMaterial());
scene.add(mirror);
const reflection = vanityView(scene, rig);
const lens = new T.PerspectiveCamera();
lens.position.z = 3;
const viewport = new T.Vector4(0, 0, 320, 180);
const copies = [];
const renderer = {
  domElement: { width: 320, height: 180 },
  shadowMap: { autoUpdate: true },
  getRenderTarget: () => null,
  getViewport: (out) => out.copy(viewport),
  setViewport: (x, y, w, h) => (x.isVector4 ? viewport.copy(x) : viewport.set(x, y, w, h)),
  copyFramebufferToTexture: (map) => copies.push(map),
  render: () => {
    assert.equal(viewport.z, 180);
    throw new Error('interrupted');
  },
};
reflection.prepare(renderer, mirror);
reflection.prime(renderer);
assert.equal(copies[0].image.width, 180);
assert.equal(copies[0].internalFormat, 'RGB8');
assert.throws(() => reflection.draw(renderer, lens, mirror, 1, true), /interrupted/);
assert.equal(viewport.z, 320);
assert.ok(renderer.shadowMap.autoUpdate && rig.visible);
assert.equal(scene.background, null);
renderer.render = () => {};
reflection.draw(renderer, lens, mirror, 2, true);
assert.equal(copies[1], copies[0]);
let retired = 0;
copies[0].addEventListener('dispose', () => retired++);
renderer.domElement.height = 140;
reflection.draw(renderer, lens, mirror, 3, true);
assert.equal(retired, 1);
assert.equal(copies[2].image.width, 140);
assert.equal(mirror.material.map, copies[2]);
reflection.dispose();
dispose(scene);

// A fresh morning can pause construction at the shared materials.
// A fast exit must finish the actual scene, including across upload yields.
const view = Object.create(CityView.prototype);
const steps = [];
view.pending = (function* () {
  steps.push('base');
  yield 'materials';
  steps.push('venues');
  yield 'district';
  steps.push('vehicle');
  yield 'upload';
  steps.push('sign');
  yield 'upload';
  steps.push('ready');
})();
assert.ok(view.prepare(100, 'materials'));
assert.deepEqual(steps, ['base']);
assert.ok(view.prepare(100, 'district'));
assert.deepEqual(steps, ['base', 'venues']);
assert.ok(!view.prepare(100));
assert.deepEqual(steps, ['base', 'venues', 'vehicle']);
assert.ok(view.prepare(Infinity));
assert.equal(view.pending, null);
assert.deepEqual(steps, ['base', 'venues', 'vehicle', 'sign', 'ready']);
console.log(
  'Street worker lifetime and fallback, shared canopies, software meshes, worksite clearance and lift display passed.',
);
